import Cocoa
import WebKit
import AVFoundation

final class TransparentWebView: WKWebView {
    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        return .copy
    }
    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        if let urls = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [
            .urlReadingFileURLsOnly: true
        ]) as? [URL], !urls.isEmpty {
            NotificationCenter.default.post(name: .init("DroppedAudioURLs"), object: urls)
            return true
        }
        return false
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, AudioEngineDelegate {
    private var window: NSWindow!
    private var webView: TransparentWebView!
    private let audioEngine = AudioEngine()
    private let savedFolderKey = "MusicBridge.SavedFolderPath"

    func applicationDidFinishLaunching(_ notification: Notification) {
        audioEngine.delegate = self
        setupMainMenu()
        setupWindow()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleDroppedURLs(_:)),
            name: .init("DroppedAudioURLs"),
            object: nil
        )
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return true
    }

    private func setupMainMenu() {
        let mainMenu = NSMenu()

        // App Menu
        let appMenuItem = NSMenuItem()
        mainMenu.addItem(appMenuItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "About Music Bridge", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(NSMenuItem.separator())
        appMenu.addItem(withTitle: "Quit Music Bridge", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appMenuItem.submenu = appMenu

        // File Menu
        let fileMenuItem = NSMenuItem()
        mainMenu.addItem(fileMenuItem)
        let fileMenu = NSMenu(title: "File")
        fileMenu.addItem(withTitle: "Open Music Folder...", action: #selector(openFolderMenuAction), keyEquivalent: "o")
        fileMenuItem.submenu = fileMenu

        // Edit Menu (enables Cmd+C, Cmd+V, Cmd+A in search input)
        let editMenuItem = NSMenuItem()
        mainMenu.addItem(editMenuItem)
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editMenuItem.submenu = editMenu

        // Window Menu
        let windowMenuItem = NSMenuItem()
        mainMenu.addItem(windowMenuItem)
        let windowMenu = NSMenu(title: "Window")
        windowMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windowMenu.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        windowMenuItem.submenu = windowMenu

        NSApplication.shared.mainMenu = mainMenu
    }

    private func setupWindow() {
        let contentRect = NSRect(x: 0, y: 0, width: 1220, height: 760)
        window = NSWindow(
            contentRect: contentRect,
            styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        window.title = "Music Bridge"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.isOpaque = false
        window.backgroundColor = .clear
        window.minSize = NSSize(width: 980, height: 620)
        window.isMovableByWindowBackground = true
        window.center()

        // Frosted glass container
        let visualEffect = NSVisualEffectView(frame: contentRect)
        visualEffect.autoresizingMask = [.width, .height]
        visualEffect.blendingMode = .behindWindow
        visualEffect.material = .sidebar
        visualEffect.state = .active
        visualEffect.wantsLayer = true
        visualEffect.layer?.cornerRadius = 16
        visualEffect.layer?.masksToBounds = true

        window.contentView = visualEffect

        // WKWebView setup
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "bridge")
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")

        webView = TransparentWebView(frame: visualEffect.bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        webView.registerForDraggedTypes([.fileURL])

        visualEffect.addSubview(webView)

        if let htmlURL = Bundle.main.url(forResource: "index", withExtension: "html") {
            webView.loadFileURL(htmlURL, allowingReadAccessTo: htmlURL.deletingLastPathComponent())
        } else {
            // Fallback for direct execution
            let fallbackURL = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
                .appendingPathComponent("Resources/index.html")
            webView.loadFileURL(fallbackURL, allowingReadAccessTo: fallbackURL.deletingLastPathComponent())
        }

        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    @objc private func openFolderMenuAction() {
        openFolderPicker()
    }

    @objc private func handleDroppedURLs(_ notification: Notification) {
        guard let urls = notification.object as? [URL], !urls.isEmpty else { return }
        if urls.count == 1 {
            var isDir: ObjCBool = false
            if FileManager.default.fileExists(atPath: urls[0].path, isDirectory: &isDir), isDir.boolValue {
                scanAndSendFolder(urls[0])
                return
            }
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let result = MusicScanner.scanFiles(urls)
            DispatchQueue.main.async {
                self.sendLibraryToJS(result)
            }
        }
    }

    private func openFolderPicker() {
        let panel = NSOpenPanel()
        panel.title = "Choose Local Music Folder or Audio Files"
        panel.canChooseDirectories = true
        panel.canChooseFiles = true
        panel.allowsMultipleSelection = true
        panel.allowedContentTypes = [.folder, .mp3, .mpeg4Audio, .wav, .aiff, .audio]

        panel.beginSheetModal(for: window) { [weak self] response in
            guard let self = self, response == .OK, !panel.urls.isEmpty else { return }
            if panel.urls.count == 1 {
                var isDir: ObjCBool = false
                if FileManager.default.fileExists(atPath: panel.urls[0].path, isDirectory: &isDir), isDir.boolValue {
                    UserDefaults.standard.set(panel.urls[0].path, forKey: self.savedFolderKey)
                    self.scanAndSendFolder(panel.urls[0])
                    return
                }
            }
            DispatchQueue.global(qos: .userInitiated).async {
                let result = MusicScanner.scanFiles(panel.urls)
                DispatchQueue.main.async {
                    self.sendLibraryToJS(result)
                }
            }
        }
    }

    private func scanAndSendFolder(_ url: URL) {
        emitToJS(event: "scanStarted", payload: ["folderPath": url.path])
        DispatchQueue.global(qos: .userInitiated).async {
            let result = MusicScanner.scanFolder(url)
            DispatchQueue.main.async {
                self.sendLibraryToJS(result)
            }
        }
    }

    private func sendLibraryToJS(_ result: LibraryScanResult) {
        let encoder = JSONEncoder()
        if let data = try? encoder.encode(result),
           let json = String(data: data, encoding: .utf8) {
            let js = "window.onNativeEvent && window.onNativeEvent('libraryLoaded', \(json));"
            webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    private func emitToJS(event: String, payload: [String: Any]) {
        if let data = try? JSONSerialization.data(withJSONObject: payload),
           let json = String(data: data, encoding: .utf8) {
            let js = "window.onNativeEvent && window.onNativeEvent('\(event)', \(json));"
            webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    // MARK: - WKScriptMessageHandler
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        switch action {
        case "ready":
            if let savedPath = UserDefaults.standard.string(forKey: savedFolderKey),
               FileManager.default.fileExists(atPath: savedPath) {
                scanAndSendFolder(URL(fileURLWithPath: savedPath))
            } else {
                let musicDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Music")
                DispatchQueue.global(qos: .userInitiated).async {
                    let result = MusicScanner.scanFolder(musicDir)
                    DispatchQueue.main.async {
                        if result.totalSongs > 0 {
                            self.sendLibraryToJS(result)
                        } else {
                            self.emitToJS(event: "noLocalMusicYet", payload: [:])
                        }
                    }
                }
            }
        case "openFolder":
            openFolderPicker()
        case "rescanFolder":
            if let path = body["path"] as? String, !path.isEmpty {
                scanAndSendFolder(URL(fileURLWithPath: path))
            } else if let savedPath = UserDefaults.standard.string(forKey: savedFolderKey) {
                scanAndSendFolder(URL(fileURLWithPath: savedPath))
            } else {
                openFolderPicker()
            }
        case "playTrack":
            if let path = body["path"] as? String,
               let trackId = body["trackId"] as? String {
                let duration = body["duration"] as? Double ?? 0
                audioEngine.play(path: path, trackId: trackId, knownDuration: duration)
            }
        case "togglePlayPause":
            audioEngine.togglePlayPause()
        case "pause":
            audioEngine.pause()
        case "resume":
            audioEngine.resume()
        case "seek":
            if let time = body["time"] as? Double {
                audioEngine.seek(to: time)
            }
        case "setVolume":
            if let vol = body["volume"] as? Double {
                audioEngine.setVolume(Float(vol))
            }
        case "startWindowDrag":
            if let event = NSApp.currentEvent {
                window.performDrag(with: event)
            }
        default:
            break
        }
    }

    // MARK: - AudioEngineDelegate
    func audioEngineDidUpdateTime(currentTime: Double, duration: Double) {
        emitToJS(event: "playbackTime", payload: [
            "currentTime": currentTime,
            "duration": duration
        ])
    }

    func audioEngineDidChangeState(isPlaying: Bool) {
        emitToJS(event: "playbackState", payload: [
            "isPlaying": isPlaying
        ])
    }

    func audioEngineDidFinishTrack() {
        emitToJS(event: "trackFinished", payload: [:])
    }

    func audioEngineDidUpdateSpectrum(_ bands: [Double]) {
        emitToJS(event: "audioSpectrum", payload: ["bands": bands])
    }

    func audioEngineDidError(_ message: String) {
        emitToJS(event: "playbackError", payload: ["message": message])
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
