import Foundation
import NetFS
import Security

struct MusicSource: Codable, Equatable {
    let id: String
    let type: String        // "local" | "smb"
    var name: String
    var path: String        // Mounted or local filesystem path
    var smbUrl: String?     // e.g. "smb://192.168.1.10/music"
    var smbSubpath: String? // Optional subfolder inside the share
    var username: String?
    var connected: Bool?    // Computed runtime status when sent to UI
}

enum SourceError: LocalizedError {
    case invalidURL(String)
    case mountFailed(Int32)
    case subpathNotFound(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL(let s): return "Invalid SMB URL: \(s)"
        case .mountFailed(let code): return "Failed to mount SMB share (code \(code)). Check address & credentials."
        case .subpathNotFound(let p): return "Subfolder not found on share: \(p)"
        }
    }
}

final class SourceManager {
    private let sourcesKey = "MusicBridge.Sources.v1"
    private let legacyFolderKey = "MusicBridge.SavedFolderPath"
    private let keychainService = "com.local.musicbridge.smb"

    private(set) var sources: [MusicSource] = []

    init() {
        loadSources()
    }

    private func loadSources() {
        if let data = UserDefaults.standard.data(forKey: sourcesKey),
           let decoded = try? JSONDecoder().decode([MusicSource].self, from: data) {
            sources = decoded
            return
        }

        // Migrate legacy single folder if present
        if let legacy = UserDefaults.standard.string(forKey: legacyFolderKey),
           !legacy.isEmpty,
           FileManager.default.fileExists(atPath: legacy) {
            let url = URL(fileURLWithPath: legacy)
            let src = makeFolderSource(url: url)
            sources = [src]
            saveSources()
        }
    }

    private func saveSources() {
        if let data = try? JSONEncoder().encode(sources) {
            UserDefaults.standard.set(data, forKey: sourcesKey)
        }
    }

    func sourcesWithStatus() -> [MusicSource] {
        let fm = FileManager.default
        return sources.map { src in
            var copy = src
            var isDir: ObjCBool = false
            copy.connected = fm.fileExists(atPath: src.path, isDirectory: &isDir) && isDir.boolValue
            return copy
        }
    }

    func addFolder(_ url: URL) -> MusicSource {
        let standardized = url.standardizedFileURL
        if let existing = sources.first(where: { $0.path == standardized.path }) {
            return existing
        }
        let src = makeFolderSource(url: standardized)
        sources.append(src)
        saveSources()
        return src
    }

    private func makeFolderSource(url: URL) -> MusicSource {
        let vals = try? url.resourceValues(forKeys: [.volumeIsLocalKey])
        let isNetwork = (vals?.volumeIsLocal == false) || url.path.hasPrefix("/Volumes/")
        let type = isNetwork ? "smb" : "local"
        let name = url.lastPathComponent.isEmpty ? url.path : url.lastPathComponent
        return MusicSource(
            id: UUID().uuidString,
            type: type,
            name: name,
            path: url.path,
            smbUrl: nil,
            smbSubpath: nil,
            username: nil,
            connected: true
        )
    }

    func removeSource(id: String) {
        if let target = sources.first(where: { $0.id == id }), target.type == "smb" {
            deletePassword(for: target.id)
        }
        sources.removeAll { $0.id == id }
        saveSources()
    }

    func connectSMB(
        rawUrl: String,
        username: String?,
        password: String?,
        subpath: String?
    ) -> Result<MusicSource, Error> {
        var cleaned = rawUrl.trimmingCharacters(in: .whitespacesAndNewlines)
        if !cleaned.lowercased().hasPrefix("smb://") {
            cleaned = "smb://" + cleaned
        }

        // Parse manually so non-ASCII (e.g. Chinese folder names like smb://10.10.10.1/F/音乐) and spaces work reliably
        let withoutScheme = String(cleaned.dropFirst("smb://".count))
        let rawParts = withoutScheme.split(separator: "/", omittingEmptySubsequences: true).map(String.init)
        guard rawParts.count >= 2 else {
            return .failure(SourceError.invalidURL("Please include host and share name, e.g. smb://10.10.10.1/F"))
        }

        let host = rawParts[0]
        let shareName = rawParts[1].removingPercentEncoding ?? rawParts[1]
        let extraPathFromUrl = rawParts.dropFirst(2)
            .map { $0.removingPercentEncoding ?? $0 }
            .joined(separator: "/")

        guard let encodedShare = shareName.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed),
              let shareURL = URL(string: "smb://\(host)/\(encodedShare)") else {
            return .failure(SourceError.invalidURL(rawUrl))
        }
        let shareUrlString = "smb://\(host)/\(shareName)"

        let trimmedSub = (subpath ?? "").trimmingCharacters(in: CharacterSet(charactersIn: "/ "))
        let combinedSubpath = [extraPathFromUrl, trimmedSub].filter { !$0.isEmpty }.joined(separator: "/")

        let userStr = username?.trimmingCharacters(in: .whitespacesAndNewlines)
        let passStr = password

        let mountResult = mountNetFS(
            shareURL: shareURL,
            username: (userStr?.isEmpty == false) ? userStr : nil,
            password: (passStr?.isEmpty == false) ? passStr : nil
        )

        switch mountResult {
        case .failure(let err):
            return .failure(err)
        case .success(let mountPoint):
            var finalURL = URL(fileURLWithPath: mountPoint)
            if !combinedSubpath.isEmpty {
                finalURL = finalURL.appendingPathComponent(combinedSubpath)
            }
            var isDir: ObjCBool = false
            guard FileManager.default.fileExists(atPath: finalURL.path, isDirectory: &isDir), isDir.boolValue else {
                return .failure(SourceError.subpathNotFound(finalURL.path))
            }

            // Avoid duplicate path
            if let idx = sources.firstIndex(where: { $0.path == finalURL.path }) {
                sources[idx].smbUrl = shareUrlString
                sources[idx].smbSubpath = combinedSubpath.isEmpty ? nil : combinedSubpath
                sources[idx].username = (userStr?.isEmpty == false) ? userStr : sources[idx].username
                if let p = passStr, !p.isEmpty {
                    savePassword(p, for: sources[idx].id)
                }
                saveSources()
                return .success(sources[idx])
            }

            let displayName = combinedSubpath.isEmpty
                ? "\(shareName) (\(host))"
                : "\(finalURL.lastPathComponent) (\(host))"

            let newSource = MusicSource(
                id: UUID().uuidString,
                type: "smb",
                name: displayName,
                path: finalURL.path,
                smbUrl: shareUrlString,
                smbSubpath: combinedSubpath.isEmpty ? nil : combinedSubpath,
                username: (userStr?.isEmpty == false) ? userStr : nil,
                connected: true
            )
            sources.append(newSource)
            if let p = passStr, !p.isEmpty {
                savePassword(p, for: newSource.id)
            }
            saveSources()
            return .success(newSource)
        }
    }

    /// Attempts to reconnect any disconnected SMB sources that have a saved smbUrl.
    func reconnectDisconnectedSMBSources() {
        let fm = FileManager.default
        for idx in sources.indices {
            let src = sources[idx]
            guard src.type == "smb",
                  let smbUrlStr = src.smbUrl,
                  let encoded = smbUrlStr.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
                  let shareURL = URL(string: encoded) else { continue }

            var isDir: ObjCBool = false
            if fm.fileExists(atPath: src.path, isDirectory: &isDir), isDir.boolValue {
                continue
            }

            let savedPass = loadPassword(for: src.id)
            if case .success(let mountPoint) = mountNetFS(
                shareURL: shareURL,
                username: src.username,
                password: savedPass
            ) {
                var newPath = URL(fileURLWithPath: mountPoint)
                if let sub = src.smbSubpath, !sub.isEmpty {
                    newPath = newPath.appendingPathComponent(sub)
                }
                sources[idx].path = newPath.path
                saveSources()
            }
        }
    }

    private func findExistingSMBMount(host: String, shareName: String) -> String? {
        var mntPtr: UnsafeMutablePointer<statfs>?
        let count = Int(getmntinfo(&mntPtr, MNT_NOWAIT))
        guard count > 0, let base = mntPtr else { return nil }

        let targetHost = host.lowercased()
        let targetShare = shareName.lowercased()

        for i in 0..<count {
            var entry = base[i]
            let fsType = withUnsafePointer(to: &entry.f_fstypename) {
                $0.withMemoryRebound(to: CChar.self, capacity: Int(MFSTYPENAMELEN)) { String(cString: $0) }
            }
            guard fsType.lowercased() == "smbfs" else { continue }

            let fromName = withUnsafePointer(to: &entry.f_mntfromname) {
                $0.withMemoryRebound(to: CChar.self, capacity: Int(MAXPATHLEN)) { String(cString: $0) }
            }
            let onName = withUnsafePointer(to: &entry.f_mntonname) {
                $0.withMemoryRebound(to: CChar.self, capacity: Int(MAXPATHLEN)) { String(cString: $0) }
            }

            // Typical format: "//user@10.10.10.1/F" or "//10.10.10.1/F"
            let stripped = fromName.hasPrefix("//") ? String(fromName.dropFirst(2)) : fromName
            let afterAt = stripped.contains("@") ? String(stripped.split(separator: "@", maxSplits: 1).last ?? "") : stripped
            let parts = afterAt.split(separator: "/", omittingEmptySubsequences: true).map(String.init)
            if parts.count >= 2 {
                let mntHost = parts[0].lowercased()
                let mntShare = (parts[1].removingPercentEncoding ?? parts[1]).lowercased()
                if mntHost == targetHost && mntShare == targetShare {
                    return onName
                }
            }
        }
        return nil
    }

    private func mountNetFS(shareURL: URL, username: String?, password: String?) -> Result<String, Error> {
        let host = shareURL.host ?? ""
        let shareName = shareURL.lastPathComponent.removingPercentEncoding ?? shareURL.lastPathComponent

        // Reuse existing mountpoint if macOS already mounted this share (avoids EEXIST / code 17)
        if !host.isEmpty, !shareName.isEmpty,
           let existingMount = findExistingSMBMount(host: host, shareName: shareName) {
            return .success(existingMount)
        }

        let openOptions: NSMutableDictionary = [
            kNAUIOptionKey: kNAUIOptionNoUI,
            kNetFSUseGuestKey: (username == nil) as NSNumber
        ]
        let mountOptions: NSMutableDictionary = [
            kNetFSSoftMountKey: true as NSNumber
        ]

        var mountpoints: Unmanaged<CFArray>?
        let status = NetFSMountURLSync(
            shareURL as CFURL,
            nil,
            username as CFString?,
            password as CFString?,
            openOptions as CFMutableDictionary,
            mountOptions as CFMutableDictionary,
            &mountpoints
        )

        if status == 0,
           let cfArray = mountpoints?.takeRetainedValue() as? [String],
           let firstMount = cfArray.first {
            return .success(firstMount)
        }

        // If EEXIST (17) or already mounted during race, re-check mounted SMB table
        if !host.isEmpty, !shareName.isEmpty,
           let existingMount = findExistingSMBMount(host: host, shareName: shareName) {
            return .success(existingMount)
        }

        return .failure(SourceError.mountFailed(status))
    }

    // MARK: - Keychain Password Helpers
    private func savePassword(_ password: String, for sourceId: String) {
        let data = Data(password.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: sourceId
        ]
        SecItemDelete(query as CFDictionary)
        var addQuery = query
        addQuery[kSecValueData as String] = data
        SecItemAdd(addQuery as CFDictionary, nil)
    }

    private func loadPassword(for sourceId: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: sourceId,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        guard status == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private func deletePassword(for sourceId: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: sourceId
        ]
        SecItemDelete(query as CFDictionary)
    }
}
