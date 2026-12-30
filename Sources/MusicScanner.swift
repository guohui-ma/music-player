import Foundation
import AVFoundation
import AppKit
import CoreMedia

struct TrackInfo: Codable {
    let id: String
    let path: String
    let title: String
    let artist: String
    let album: String
    let year: String
    let trackNumber: Int
    let duration: Double
    let fileSizeBytes: Int64
    let formatLabel: String
    let sampleRateLabel: String
    let lyrics: String?
    let artworkDataUrl: String?
}

struct AlbumInfo: Codable {
    let id: String
    let title: String
    let artist: String
    let year: String
    let artworkDataUrl: String?
    let formatLine1: String
    let formatLine2: String
    let totalSizeLabel: String
    let totalSizeBytes: Int64
    let tracks: [TrackInfo]
}

struct ArtistGroup: Codable {
    let name: String
    let yearRange: String
    let albums: [AlbumInfo]
}

struct LibraryScanResult: Codable {
    let folderPath: String
    let totalSongs: Int
    let totalSizeBytes: Int64
    let artists: [ArtistGroup]
}

private struct FlacMetadata {
    var title: String?
    var artist: String?
    var album: String?
    var albumArtist: String?
    var year: String?
    var trackNumber: Int?
    var lyrics: String?
    var pictureData: Data?
    var sampleRate: Int = 44100
    var bitsPerSample: Int = 16
    var duration: Double = 0
}

final class MusicScanner {
    static let supportedExtensions: Set<String> = [
        "mp3", "m4a", "flac", "wav", "aac", "aiff", "aif", "alac", "caf"
    ]

    typealias ScanProgressHandler = (_ phase: String, _ scanned: Int, _ total: Int, _ currentName: String) -> Void

    static func scanSources(_ sources: [MusicSource], onProgress: ScanProgressHandler? = nil) -> LibraryScanResult {
        let fm = FileManager.default
        var seenPaths = Set<String>()
        var audioURLs: [URL] = []
        var activeNames: [String] = []
        var lastDiscoverReport: CFAbsoluteTime = 0

        for source in sources {
            var isDir: ObjCBool = false
            guard fm.fileExists(atPath: source.path, isDirectory: &isDir), isDir.boolValue else {
                continue
            }
            activeNames.append(source.name)
            let folderURL = URL(fileURLWithPath: source.path)
            if let enumerator = fm.enumerator(
                at: folderURL,
                includingPropertiesForKeys: [.isRegularFileKey, .fileSizeKey],
                options: [.skipsHiddenFiles, .skipsPackageDescendants]
            ) {
                for case let fileURL as URL in enumerator {
                    let ext = fileURL.pathExtension.lowercased()
                    if supportedExtensions.contains(ext) {
                        let p = fileURL.standardizedFileURL.path
                        if seenPaths.insert(p).inserted {
                            audioURLs.append(fileURL)
                            let now = CFAbsoluteTimeGetCurrent()
                            if now - lastDiscoverReport > 0.12 {
                                lastDiscoverReport = now
                                onProgress?("discover", audioURLs.count, 0, source.name)
                            }
                        }
                    }
                }
            }
        }

        onProgress?("discover", audioURLs.count, audioURLs.count, "")
        let summaryPath = activeNames.joined(separator: " + ")
        return buildLibrary(from: audioURLs, folderPath: summaryPath, onProgress: onProgress)
    }

    static func scanFolder(_ folderURL: URL, onProgress: ScanProgressHandler? = nil) -> LibraryScanResult {
        let fm = FileManager.default
        var audioURLs: [URL] = []

        if let enumerator = fm.enumerator(
            at: folderURL,
            includingPropertiesForKeys: [.isRegularFileKey, .fileSizeKey],
            options: [.skipsHiddenFiles, .skipsPackageDescendants]
        ) {
            for case let fileURL as URL in enumerator {
                let ext = fileURL.pathExtension.lowercased()
                if supportedExtensions.contains(ext) {
                    audioURLs.append(fileURL)
                }
            }
        }

        return buildLibrary(from: audioURLs, folderPath: folderURL.path, onProgress: onProgress)
    }

    static func scanFiles(_ urls: [URL]) -> LibraryScanResult {
        var expanded: [URL] = []
        let fm = FileManager.default
        for url in urls {
            var isDir: ObjCBool = false
            if fm.fileExists(atPath: url.path, isDirectory: &isDir) {
                if isDir.boolValue {
                    if let enumerator = fm.enumerator(
                        at: url,
                        includingPropertiesForKeys: [.isRegularFileKey],
                        options: [.skipsHiddenFiles, .skipsPackageDescendants]
                    ) {
                        for case let fileURL as URL in enumerator {
                            if supportedExtensions.contains(fileURL.pathExtension.lowercased()) {
                                expanded.append(fileURL)
                            }
                        }
                    }
                } else if supportedExtensions.contains(url.pathExtension.lowercased()) {
                    expanded.append(url)
                }
            }
        }
        let rootPath = urls.first?.deletingLastPathComponent().path ?? ""
        return buildLibrary(from: expanded, folderPath: rootPath)
    }

    private static func buildLibrary(from urls: [URL], folderPath: String, onProgress: ScanProgressHandler? = nil) -> LibraryScanResult {
        struct AlbumKey: Hashable {
            let artist: String
            let album: String
        }

        var albumTracks: [AlbumKey: [TrackInfo]] = [:]
        var albumArtwork: [AlbumKey: String] = [:]
        var albumYears: [AlbumKey: String] = [:]
        var totalSizeBytes: Int64 = 0

        let totalCount = urls.count
        var scannedCount = 0
        var lastProgressReport: CFAbsoluteTime = 0
        let lock = NSLock()
        let semaphore = DispatchSemaphore(value: 6)

        DispatchQueue.concurrentPerform(iterations: totalCount) { idx in
            semaphore.wait()
            defer { semaphore.signal() }

            let url = urls[idx]
            let resourceValues = try? url.resourceValues(forKeys: [.fileSizeKey])
            let fileSize = Int64(resourceValues?.fileSize ?? 0)

            let ext = url.pathExtension.lowercased()
            let fallbackTitle = url.deletingPathExtension().lastPathComponent
            let parentFolder = url.deletingLastPathComponent().lastPathComponent
            let grandParentFolder = url.deletingLastPathComponent().deletingLastPathComponent().lastPathComponent

            var title = fallbackTitle
            var artist = (grandParentFolder.isEmpty || grandParentFolder == "/") ? "Unknown Artist" : grandParentFolder
            var album = (parentFolder.isEmpty || parentFolder == "/") ? "Unknown Album" : parentFolder
            var year = ""
            var trackNumber = 0
            var validDuration: Double = 0
            var formatLabel = ext.uppercased()
            var sampleRateLabel = "44.1 kHz"
            var lyrics: String? = nil
            var rawPictureData: Data? = nil

            if ext == "flac", let flac = parseFlacMetadata(url: url) {
                if let t = flac.title, !t.isEmpty { title = t }
                if let a = flac.albumArtist ?? flac.artist, !a.isEmpty { artist = a }
                if let al = flac.album, !al.isEmpty { album = al }
                if let y = flac.year, !y.isEmpty { year = y }
                if let trk = flac.trackNumber { trackNumber = trk }
                if flac.duration > 0 { validDuration = flac.duration }
                lyrics = flac.lyrics

                let srKhz = Double(flac.sampleRate) / 1000.0
                sampleRateLabel = srKhz.truncatingRemainder(dividingBy: 1) == 0
                    ? String(format: "%.0f kHz", srKhz)
                    : String(format: "%.1f kHz", srKhz)
                formatLabel = "FLAC \(flac.bitsPerSample)-bit /"
                rawPictureData = flac.pictureData
            } else {
                let asset = AVURLAsset(url: url)
                let commonMeta = asset.commonMetadata

                title = stringMeta(commonMeta, key: .commonIdentifierTitle) ?? fallbackTitle
                artist = stringMeta(commonMeta, key: .commonIdentifierArtist) ?? artist
                album = stringMeta(commonMeta, key: .commonIdentifierAlbumName) ?? album
                year = extractYear(from: asset) ?? ""
                trackNumber = extractTrackNumber(from: asset)
                lyrics = extractLyrics(from: asset)

                let duration = CMTimeGetSeconds(asset.duration)
                validDuration = duration.isFinite && duration > 0 ? duration : 0

                let fmt = extractAudioFormat(asset: asset, ext: ext)
                formatLabel = fmt.0
                sampleRateLabel = fmt.1

                let key = AlbumKey(artist: artist, album: album)
                lock.lock()
                let alreadyHasArt = albumArtwork[key] != nil
                lock.unlock()
                if !alreadyHasArt,
                   let artItem = AVMetadataItem.metadataItems(from: commonMeta, filteredByIdentifier: .commonIdentifierArtwork).first {
                    rawPictureData = artItem.dataValue
                }
            }

            let key = AlbumKey(artist: artist, album: album)

            // Only compress artwork ONCE per album (and do not duplicate base64 on every track!)
            lock.lock()
            let needsArt = (albumArtwork[key] == nil)
            lock.unlock()

            var compressedArt: String? = nil
            if needsArt, let picData = rawPictureData {
                compressedArt = compressedArtworkDataURL(from: picData)
            }

            let track = TrackInfo(
                id: url.path,
                path: url.path,
                title: title,
                artist: artist,
                album: album,
                year: year,
                trackNumber: trackNumber,
                duration: validDuration,
                fileSizeBytes: fileSize,
                formatLabel: formatLabel,
                sampleRateLabel: sampleRateLabel,
                lyrics: lyrics,
                artworkDataUrl: nil
            )

            lock.lock()
            totalSizeBytes += fileSize
            albumTracks[key, default: []].append(track)
            if albumYears[key] == nil || albumYears[key]!.isEmpty {
                if !year.isEmpty { albumYears[key] = year }
            }
            if albumArtwork[key] == nil, let art = compressedArt {
                albumArtwork[key] = art
            }
            scannedCount += 1
            let now = CFAbsoluteTimeGetCurrent()
            let shouldReport = (scannedCount == totalCount) || (now - lastProgressReport > 0.12)
            let snapCount = scannedCount
            if shouldReport { lastProgressReport = now }
            lock.unlock()

            if shouldReport {
                onProgress?("scan", snapCount, totalCount, title)
            }
        }

        // Group albums by artist
        var artistAlbums: [String: [AlbumInfo]] = [:]
        for (key, tracks) in albumTracks {
            let sortedTracks = tracks.sorted {
                if $0.trackNumber != $1.trackNumber {
                    return $0.trackNumber < $1.trackNumber
                }
                return $0.title.localizedStandardCompare($1.title) == .orderedAscending
            }

            let albumSize = sortedTracks.reduce(Int64(0)) { $0 + $1.fileSizeBytes }
            let firstTrack = sortedTracks.first
            let year = albumYears[key] ?? ""
            let albumId = "\(key.artist)::\(key.album)"

            let albumInfo = AlbumInfo(
                id: albumId,
                title: key.album,
                artist: key.artist,
                year: year,
                artworkDataUrl: albumArtwork[key] ?? firstTrack?.artworkDataUrl,
                formatLine1: firstTrack?.formatLabel ?? "Audio",
                formatLine2: firstTrack?.sampleRateLabel ?? "",
                totalSizeLabel: formatByteCount(albumSize),
                totalSizeBytes: albumSize,
                tracks: sortedTracks
            )
            artistAlbums[key.artist, default: []].append(albumInfo)
        }

        var artists: [ArtistGroup] = []
        for (artistName, albums) in artistAlbums {
            let sortedAlbums = albums.sorted {
                if $0.year != $1.year {
                    if $0.year.isEmpty { return false }
                    if $1.year.isEmpty { return true }
                    return $0.year < $1.year
                }
                return $0.title.localizedStandardCompare($1.title) == .orderedAscending
            }

            let years = sortedAlbums.compactMap { Int($0.year) }
            let yearRange: String
            if let minY = years.min(), let maxY = years.max() {
                yearRange = minY == maxY ? "\(minY)" : "\(minY)–\(maxY)"
            } else {
                yearRange = ""
            }

            artists.append(ArtistGroup(
                name: artistName,
                yearRange: yearRange,
                albums: sortedAlbums
            ))
        }

        artists.sort { $0.albums.count > $1.albums.count || ($0.albums.count == $1.albums.count && $0.name < $1.name) }

        return LibraryScanResult(
            folderPath: folderPath,
            totalSongs: urls.count,
            totalSizeBytes: totalSizeBytes,
            artists: artists
        )
    }

    // MARK: - Native FLAC Parser (STREAMINFO, VORBIS_COMMENT, PICTURE)
    private static func parseFlacMetadata(url: URL) -> FlacMetadata? {
        guard let handle = try? FileHandle(forReadingFrom: url) else { return nil }
        defer { try? handle.close() }

        guard let magic = try? handle.read(upToCount: 4),
              magic == Data([0x66, 0x4C, 0x61, 0x43]) else { // "fLaC"
            return nil
        }

        var result = FlacMetadata()

        while true {
            guard let hdr = try? handle.read(upToCount: 4), hdr.count == 4 else { break }
            let isLast = (hdr[0] & 0x80) != 0
            let blockType = hdr[0] & 0x7F
            let blockLen = (Int(hdr[1]) << 16) | (Int(hdr[2]) << 8) | Int(hdr[3])

            if blockLen <= 0 || blockLen > 32 * 1024 * 1024 {
                break
            }

            if blockType == 0 && blockLen >= 18 {
                // STREAMINFO
                guard let data = try? handle.read(upToCount: blockLen), data.count == blockLen else { break }
                var packed: UInt64 = 0
                for i in 10..<18 {
                    packed = (packed << 8) | UInt64(data[i])
                }
                let sr = Int((packed >> 44) & 0xFFFFF)
                let bps = Int((packed >> 36) & 0x1F) + 1
                let totalSamples = packed & 0xFFFFFFFFF
                if sr > 0 {
                    result.sampleRate = sr
                    result.bitsPerSample = bps
                    result.duration = Double(totalSamples) / Double(sr)
                }
            } else if blockType == 4 {
                // VORBIS_COMMENT
                guard let data = try? handle.read(upToCount: blockLen), data.count == blockLen else { break }
                parseVorbisComment(data, into: &result)
            } else if blockType == 6 {
                // PICTURE
                guard let data = try? handle.read(upToCount: blockLen), data.count == blockLen else { break }
                if let pic = parseFlacPicture(data) {
                    if result.pictureData == nil {
                        result.pictureData = pic
                    }
                }
            } else {
                // Skip other blocks (SEEKTABLE, PADDING, etc.)
                let cur = handle.offsetInFile
                try? handle.seek(toOffset: cur + UInt64(blockLen))
            }

            if isLast { break }
        }

        return result
    }

    private static func readUInt32LE(_ data: Data, offset: Int) -> Int? {
        guard offset + 4 <= data.count else { return nil }
        return Int(data[offset])
            | (Int(data[offset + 1]) << 8)
            | (Int(data[offset + 2]) << 16)
            | (Int(data[offset + 3]) << 24)
    }

    private static func readUInt32BE(_ data: Data, offset: Int) -> Int? {
        guard offset + 4 <= data.count else { return nil }
        return (Int(data[offset]) << 24)
            | (Int(data[offset + 1]) << 16)
            | (Int(data[offset + 2]) << 8)
            | Int(data[offset + 3])
    }

    private static func parseVorbisComment(_ data: Data, into result: inout FlacMetadata) {
        var pos = 0
        guard let vendorLen = readUInt32LE(data, offset: pos) else { return }
        pos += 4 + vendorLen
        guard let count = readUInt32LE(data, offset: pos) else { return }
        pos += 4

        for _ in 0..<count {
            guard let len = readUInt32LE(data, offset: pos) else { break }
            pos += 4
            guard pos + len <= data.count else { break }
            let slice = data.subdata(in: pos..<(pos + len))
            pos += len

            guard let entry = String(data: slice, encoding: .utf8),
                  let eqIdx = entry.firstIndex(of: "=") else { continue }
            let key = entry[..<eqIdx].uppercased()
            let val = String(entry[entry.index(after: eqIdx)...]).trimmingCharacters(in: .whitespacesAndNewlines)
            if val.isEmpty { continue }

            switch key {
            case "TITLE":
                result.title = val
            case "ARTIST":
                result.artist = val
            case "ALBUMARTIST", "ALBUM ARTIST":
                result.albumArtist = val
            case "ALBUM":
                result.album = val
            case "DATE", "YEAR":
                if val.count >= 4, Int(val.prefix(4)) != nil {
                    result.year = String(val.prefix(4))
                }
            case "TRACKNUMBER":
                let first = val.split(separator: "/").first.map(String.init) ?? val
                if let n = Int(first.trimmingCharacters(in: .whitespaces)) {
                    result.trackNumber = n
                }
            case "LYRICS", "UNSYNCEDLYRICS", "SYNCEDLYRICS":
                if result.lyrics == nil || key == "LYRICS" {
                    result.lyrics = val
                }
            default:
                break
            }
        }
    }

    private static func parseFlacPicture(_ data: Data) -> Data? {
        var pos = 0
        guard let _ = readUInt32BE(data, offset: pos) else { return nil } // picture type
        pos += 4
        guard let mimeLen = readUInt32BE(data, offset: pos) else { return nil }
        pos += 4 + mimeLen
        guard let descLen = readUInt32BE(data, offset: pos) else { return nil }
        pos += 4 + descLen
        pos += 16 // width, height, depth, indexed colors
        guard let picLen = readUInt32BE(data, offset: pos) else { return nil }
        pos += 4
        guard picLen > 0, pos + picLen <= data.count else { return nil }
        return data.subdata(in: pos..<(pos + picLen))
    }

    // MARK: - AVFoundation Helpers (MP3 / M4A / ALAC / WAV)
    private static func stringMeta(_ items: [AVMetadataItem], key: AVMetadataIdentifier) -> String? {
        let filtered = AVMetadataItem.metadataItems(from: items, filteredByIdentifier: key)
        let val = filtered.first?.stringValue?.trimmingCharacters(in: .whitespacesAndNewlines)
        return (val?.isEmpty == false) ? val : nil
    }

    private static func extractLyrics(from asset: AVURLAsset) -> String? {
        for format in asset.availableMetadataFormats {
            for item in asset.metadata(forFormat: format) {
                if let id = item.identifier?.rawValue.lowercased(),
                   (id.contains("lyr") || id.contains("uslt") || id.contains("lyrics")) {
                    if let s = item.stringValue?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty {
                        return s
                    }
                }
            }
        }
        return nil
    }

    private static func extractYear(from asset: AVURLAsset) -> String? {
        if let dateStr = stringMeta(asset.commonMetadata, key: .commonIdentifierCreationDate) {
            let prefix = String(dateStr.prefix(4))
            if Int(prefix) != nil { return prefix }
        }
        for format in asset.availableMetadataFormats {
            let items = asset.metadata(forFormat: format)
            for item in items {
                if let key = item.commonKey?.rawValue, key == "creationDate" {
                    if let s = item.stringValue, s.count >= 4, Int(s.prefix(4)) != nil {
                        return String(s.prefix(4))
                    }
                }
                if let id = item.identifier?.rawValue.lowercased(),
                   (id.contains("day") || id.contains("year") || id.contains("tyer") || id.contains("tdrc")),
                   let s = item.stringValue?.trimmingCharacters(in: .whitespacesAndNewlines),
                   s.count >= 4, Int(s.prefix(4)) != nil {
                    return String(s.prefix(4))
                }
            }
        }
        return nil
    }

    private static func extractTrackNumber(from asset: AVURLAsset) -> Int {
        for format in asset.availableMetadataFormats {
            let items = asset.metadata(forFormat: format)
            for item in items {
                if let id = item.identifier?.rawValue.lowercased(),
                   (id.contains("trkn") || id.contains("trck") || id.contains("tracknumber")) {
                    if let num = item.numberValue {
                        return num.intValue
                    }
                    if let str = item.stringValue {
                        let firstPart = str.split(separator: "/").first.map(String.init) ?? str
                        if let n = Int(firstPart.trimmingCharacters(in: .whitespaces)) {
                            return n
                        }
                    }
                    if let data = item.dataValue, data.count >= 4 {
                        let val = Int(data[2]) << 8 | Int(data[3])
                        if val > 0 { return val }
                    }
                }
            }
        }
        return 0
    }

    private static func extractAudioFormat(asset: AVURLAsset, ext: String) -> (String, String) {
        let codecName: String
        switch ext {
        case "flac": codecName = "FLAC"
        case "m4a": codecName = "AAC"
        case "alac": codecName = "ALAC"
        case "mp3": codecName = "MP3"
        case "wav": codecName = "WAV"
        case "aiff", "aif": codecName = "AIFF"
        default: codecName = ext.uppercased()
        }

        if let track = asset.tracks(withMediaType: .audio).first,
           let desc = track.formatDescriptions.first {
            let fmtDesc = desc as! CMAudioFormatDescription
            let subType = CMFormatDescriptionGetMediaSubType(fmtDesc)
            let asbdPtr = CMAudioFormatDescriptionGetStreamBasicDescription(fmtDesc)

            var actualCodec = codecName
            if subType == kAudioFormatAppleLossless { actualCodec = "ALAC" }
            else if subType == kAudioFormatFLAC { actualCodec = "FLAC" }
            else if subType == kAudioFormatMPEGLayer3 { actualCodec = "MP3" }
            else if subType == kAudioFormatMPEG4AAC { actualCodec = "AAC" }
            else if subType == kAudioFormatLinearPCM { actualCodec = ext == "wav" ? "WAV" : "PCM" }

            if let asbd = asbdPtr?.pointee {
                let sampleRateKhz = asbd.mSampleRate / 1000.0
                let srString = sampleRateKhz.truncatingRemainder(dividingBy: 1) == 0
                    ? String(format: "%.0f kHz", sampleRateKhz)
                    : String(format: "%.1f kHz", sampleRateKhz)

                let bits = asbd.mBitsPerChannel > 0 ? "\(asbd.mBitsPerChannel)-bit" : "16-bit"
                if actualCodec == "ALAC" || actualCodec == "FLAC" || actualCodec == "WAV" || actualCodec == "PCM" || actualCodec == "AIFF" {
                    return ("\(actualCodec) \(bits) /", srString)
                } else {
                    let bitrate = Int(track.estimatedDataRate / 1000)
                    if bitrate > 0 {
                        return ("\(actualCodec) \(bitrate) kbps /", srString)
                    }
                    return ("\(actualCodec) /", srString)
                }
            }
        }
        return (codecName, "44.1 kHz")
    }

    private static func compressedArtworkDataURL(from data: Data) -> String? {
        guard let image = NSImage(data: data) else { return nil }
        let maxDim: CGFloat = 280
        let size = image.size
        guard size.width > 0 && size.height > 0 else { return nil }

        let scale = min(1.0, maxDim / max(size.width, size.height))
        let targetSize = NSSize(width: round(size.width * scale), height: round(size.height * scale))

        let resized = NSImage(size: targetSize)
        resized.lockFocus()
        image.draw(in: NSRect(origin: .zero, size: targetSize),
                   from: NSRect(origin: .zero, size: size),
                   operation: .copy,
                   fraction: 1.0)
        resized.unlockFocus()

        guard let tiff = resized.tiffRepresentation,
              let bitmap = NSBitmapImageRep(data: tiff),
              let jpeg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.78]) else {
            return nil
        }
        return "data:image/jpeg;base64," + jpeg.base64EncodedString()
    }

    static func formatByteCount(_ bytes: Int64) -> String {
        let mb = Double(bytes) / (1024.0 * 1024.0)
        if mb >= 1024.0 {
            return String(format: "%.1f GB", mb / 1024.0)
        }
        return String(format: "%.0f MB", max(1, mb))
    }
}
