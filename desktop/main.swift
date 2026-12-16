import AppKit
import ApplicationServices
import Carbon
import WebKit

func jsonString(_ value: Any) -> String {
    guard let data = try? JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed, .sortedKeys]),
          let text = String(data: data, encoding: .utf8) else { return "null" }
    return text
}

/// Serve only bundled files. No local server, remote content, or privileged remote navigation.
final class BundleScheme: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "app" else {
            task.didFailWithError(URLError(.badURL)); return
        }
        let file = root.appendingPathComponent(url.path == "/" ? "index.html" : String(url.path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let mime = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json",
                    "svg": "image/svg+xml", "png": "image/png", "webmanifest": "application/manifest+json"]
        task.didReceive(URLResponse(url: url, mimeType: mime[file.pathExtension] ?? "application/octet-stream",
                                   expectedContentLength: data.count, textEncodingName: "utf-8"))
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class CardPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class ShortcutApp: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let defaults = UserDefaults.standard
    private var state: [String: Any] = ["pair": ["from": "figma", "to": "photoshop"], "saved": [String: Any]()]
    private var paused = false
    private var scope = "target"
    private var lastTrigger = ""
    private var tapError: String?
    private var lastStatus = ""
    private var tap: CFMachPort?
    private var tapSource: CFRunLoopSource?
    private var policy = ShortcutPolicy()
    private var figmaMode = false
    private var interactionMode = InteractionMode.learn
    private lazy var remapper = RemapExecutor(post: { [weak self] event, pid in
        event.postToPid(pid)
        if event.type == .keyDown {
            self?.textEntry.observeKey(code: event.getIntegerValueField(.keyboardEventKeycode),
                flags: event.flags, pid: pid, targetIsDesignApp: true)
        }
    })
    private var remapEpoch = 0
    private var lastRemap = ""
    private var history = RemapHistory()
    private var historyEpoch = 0
    private var nativeModeItem: NSMenuItem!
    private var figmaModeItem: NSMenuItem!
    private var learnModeItem: NSMenuItem!
    private var remapModeItem: NSMenuItem!
    private var switchModeItem: NSMenuItem!
    private var modeStatusItem: NSMenuItem!
    private let modePopover = ModePanel()
    private var modeMenu: NSMenu?
    private lazy var modePopoverContent = ModePopoverController(onToggle: { [weak self] enabled in
        self?.setFigmaMode(enabled)
    }, onSelect: { [weak self] mode in
        self?.setInteractionMode(mode)
    }, onOpen: { [weak self] in
        self?.modePopover.performClose(nil)
        self?.mainWeb?.evaluateJavaScript("location.hash = '/settings'", completionHandler: nil)
        self?.showSettings()
    }, onTarget: { [weak self] target in
        self?.setPair(["from": "figma", "to": target])
    })
    private var hotKeyItems: [NSMenuItem] = []
    private var hotKeyError: String?
    private var requestedHotKey = ModeHotKey.tripleCommand
    private var commandTaps = TripleCommandDetector()
    private var lastDiagnostic = ""
    private lazy var modeHotKey = ModeHotKeyRegistration { [weak self] in
        guard let self = self else { return }
        self.setFigmaMode(!self.figmaMode)
    }
    private let textEntry = TextEntryGuard()
    private var followThrough = CompletionTracker()
    private var modeSourceKeys = Set<ShortcutStep>()
    private var modeSameKeys = Set<ShortcutStep>()
    private var timer: Timer?
    private var activationObserver: NSObjectProtocol?
    private var menuItem: NSStatusItem!
    private var window: NSWindow!
    private var panel: CardPanel!
    private var mainWeb: WKWebView!
    private var cardWeb: WKWebView!
    private var celebrationPanel: CardPanel!
    private var celebrationWeb: WKWebView!
    private var celebrationReady = false
    private var pendingAchievement: [String: Any]?
    private var celebrationTimer: Timer?
    private var learningCardID: String?
    private var learningSession = 0
    private var completion = CompletionTracker()
    private var challenge = ChallengeTracker()
    private var catalog: [LearningCard] = []
    private var originals = OriginalShortcuts(json: nil)
    private var overlayReady = false
    private var pendingCard: [String: Any]?
    private var hintWidth: CGFloat = 392
    private var hintScreen: NSScreen?
    private var target: String { (state["pair"] as? [String: String])?["to"] ?? "photoshop" }

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let iconURL = Bundle.main.url(forResource: "Crosskey", withExtension: "icns"),
           let icon = NSImage(contentsOf: iconURL) {
            NSApplication.shared.applicationIconImage = icon
        }
        if let data = defaults.data(forKey: "state"),
           let stored = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] {
            state = stored
        }
        if !(state["pair"] is [String: String]) { state["pair"] = ["from": "figma", "to": "photoshop"] }
        if state["achievements"] == nil { state["achievements"] = [String: Any]() }
        history = RemapHistory(raw: state["history"], enabled: state["historyEnabled"] as? Bool ?? true)
        state["history"] = history.json
        state["historyEnabled"] = history.isEnabled
        interactionMode = InteractionMode(rawValue: defaults.string(forKey: "interactionMode") ?? "") ?? .learn
        loadCatalog()
        originals = OriginalShortcuts(json: Bundle.main.resourceURL.flatMap { try? Data(contentsOf: $0.appendingPathComponent("decks/originals.json")) })
        updateModeKeys()
        // Test scope deliberately resets on launch.
        makeMenu()
        panel = CardPanel(contentRect: NSRect(x: 0, y: 0, width: 392, height: 220),
                          styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.level = .popUpMenu
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.isFloatingPanel = true
        panel.isReleasedWhenClosed = false
        cardWeb = makeWeb(overlay: true)
        cardWeb.setValue(false, forKey: "drawsBackground")
        panel.contentView = cardWeb

        celebrationPanel = CardPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        celebrationPanel.level = .popUpMenu
        celebrationPanel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        celebrationPanel.isOpaque = false
        celebrationPanel.backgroundColor = .clear
        celebrationPanel.hasShadow = false
        celebrationPanel.hidesOnDeactivate = false
        celebrationPanel.ignoresMouseEvents = true
        celebrationPanel.isReleasedWhenClosed = false
        celebrationWeb = makeWeb(overlay: false, celebration: true)
        celebrationWeb.setValue(false, forKey: "drawsBackground")
        celebrationPanel.contentView = celebrationWeb

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 480, height: 830),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Crosskey"
        window.titleVisibility = .hidden
        window.appearance = NSAppearance(named: .aqua)
        window.minSize = NSSize(width: 480, height: 620)
        window.isReleasedWhenClosed = false
        mainWeb = makeWeb(overlay: false)
        window.contentView = mainWeb
        window.center()
        showSettings()
        refresh()
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in self?.refresh() }
        activationObserver = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] note in
                self?.cancelRemaps()
                self?.textEntry.invalidate()
                let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
                self?.followFrontApp(app?.bundleIdentifier)
            }
        followFrontApp(NSWorkspace.shared.frontmostApplication?.bundleIdentifier)
    }

    private func makeMenu() {
        let appMenu = NSMenu()
        let rootItem = NSMenuItem()
        let commands = NSMenu()
        commands.addItem(withTitle: "About Crosskey", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        let modeControls = commands.addItem(withTitle: "Mode controls", action: #selector(showModeControl), keyEquivalent: "")
        modeControls.target = self
        commands.addItem(.separator())
        commands.addItem(withTitle: "Quit Crosskey", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        rootItem.submenu = commands
        appMenu.addItem(rootItem)
        // Native edit menu gives WKWebView standard copy/paste/select commands.
        let edit = NSMenuItem()
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edit.submenu = editMenu
        appMenu.addItem(edit)
        NSApp.mainMenu = appMenu
        menuItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        menuItem.button?.title = "Off"
        menuItem.button?.font = .monospacedSystemFont(ofSize: 12, weight: .semibold)
        let brandImage = Bundle.main.url(forResource: "CrosskeyMenu", withExtension: "png").flatMap { NSImage(contentsOf: $0) }
        brandImage?.size = NSSize(width: 18, height: 18)
        brandImage?.isTemplate = true
        menuItem.button?.image = brandImage ?? NSImage(systemSymbolName: "keyboard", accessibilityDescription: nil)
        menuItem.button?.imagePosition = .imageLeading
        menuItem.button?.target = self
        menuItem.button?.action = #selector(statusItemClicked)
        menuItem.button?.sendAction(on: [.leftMouseUp, .rightMouseUp])
        let menu = NSMenu()
        nativeModeItem = menu.addItem(withTitle: "", action: #selector(selectNativeMode), keyEquivalent: "")
        nativeModeItem.target = self
        figmaModeItem = menu.addItem(withTitle: "", action: #selector(selectFigmaMode), keyEquivalent: "")
        figmaModeItem.target = self
        learnModeItem = menu.addItem(withTitle: "Learning", action: #selector(selectLearning), keyEquivalent: "")
        learnModeItem.target = self
        remapModeItem = menu.addItem(withTitle: "Remapping", action: #selector(selectRemapping), keyEquivalent: "")
        remapModeItem.target = self
        modeStatusItem = menu.addItem(withTitle: "", action: nil, keyEquivalent: "")
        menu.addItem(.separator())
        switchModeItem = menu.addItem(withTitle: "", action: #selector(toggleMode), keyEquivalent: "")
        switchModeItem.target = self
        let shortcutItem = menu.addItem(withTitle: "Switch shortcut", action: nil, keyEquivalent: "")
        let shortcuts = NSMenu()
        for key in ModeHotKey.allCases {
            let item = shortcuts.addItem(withTitle: key.label, action: #selector(selectModeHotKey(_:)), keyEquivalent: "")
            item.target = self; item.representedObject = key.rawValue
            hotKeyItems.append(item)
        }
        shortcutItem.submenu = shortcuts
        menu.addItem(.separator())
        let show = menu.addItem(withTitle: "Open Crosskey", action: #selector(showSettings), keyEquivalent: "")
        show.target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "Quit Crosskey", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        modeMenu = menu
        modePopover.contentViewController = modePopoverContent
        // New key name: the switch default changed to triple-Command on Nov 19.
        requestedHotKey = ModeHotKey(rawValue: defaults.string(forKey: "modeSwitchKey") ?? "") ?? .tripleCommand
        configureModeHotKey(requestedHotKey)
    }

    private func makeWeb(overlay: Bool, celebration: Bool = false) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleScheme(), forURLScheme: "shortcut")
        config.userContentController.add(self, name: "shortcut")
        let bootstrap: [String: Any] = ["state": state, "status": status(), "overlay": overlay, "celebration": celebration]
        config.userContentController.addUserScript(WKUserScript(
            source: "window.shortcutNative = \(jsonString(bootstrap));",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.load(URLRequest(url: URL(string: "shortcut://app/index.html" + (overlay ? "#/overlay" : celebration ? "#/celebration" : "#/settings"))!))
        return web
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        decisionHandler(url?.scheme == "shortcut" && url?.host == "app" ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        emit(webView, "state", state)
        emit(webView, "status", status())
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView === cardWeb { overlayReady = false; hideCard() }
        if webView === celebrationWeb { celebrationReady = false; celebrationPanel.orderOut(nil) }
        webView.reload()
    }

    private func emit(_ web: WKWebView?, _ type: String, _ value: Any) {
        web?.evaluateJavaScript("window.dispatchEvent(new CustomEvent('shortcut-native', {detail: \(jsonString(["type": type, "value": value]))}));", completionHandler: nil)
    }

    private func broadcast(_ type: String, _ value: Any) {
        emit(mainWeb, type, value)
        emit(cardWeb, type, value)
        emit(celebrationWeb, type, value)
    }

    private func save() {
        defaults.set(try? JSONSerialization.data(withJSONObject: state), forKey: "state")
        broadcast("state", state)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "shortcut",
              let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        let value = body["value"]
        switch action {
        case "setPair":
            guard let pair = value as? [String: String] else { return }
            setPair(pair)
        case "recordLookup":
            guard let id = value as? String, id.count < 100 else { return }
            var saved = state["saved"] as? [String: [String: Any]] ?? [:]
            let now = Date().timeIntervalSince1970 * 1000
            let old = saved[id] ?? [:]
            saved[id] = ["cardId": id, "count": (old["count"] as? Int ?? 0) + 1,
                         "firstSeen": old["firstSeen"] ?? now, "lastSeen": now]
            state["saved"] = saved; save()
        case "clearSaved": state["saved"] = [String: Any](); save()
        case "clearHistory": historyEpoch += 1; history.clear(); state["history"] = history.json; save()
        case "setHistoryEnabled":
            guard let enabled = value as? Bool else { return }
            // Invalidate queued record callbacks without cancelling the actual remap.
            historyEpoch += 1; history.setEnabled(enabled)
            state["historyEnabled"] = enabled; save()
        case "resetAll":
            cancelRemaps(); hideCard(); completion.clear(); followThrough.clear(); figmaMode = false; celebrationPanel.orderOut(nil)
            historyEpoch += 1; history.clear(); history.setEnabled(true)
            state = ["pair": ["from": "figma", "to": "photoshop"], "saved": [String: Any](), "achievements": [String: Any](), "challenges": [String: Any](), "history": history.json, "historyEnabled": true]; save()
            updateModeKeys(); refresh()
        case "saveDemo":
            // The demo starting point: collection and history only, kept on this Mac.
            let demo: [String: Any] = ["achievements": state["achievements"] ?? [String: Any](), "history": history.json,
                                       "historyEnabled": state["historyEnabled"] as? Bool ?? true,
                                       "challenges": state["challenges"] ?? [String: Any]()]
            defaults.set(try? JSONSerialization.data(withJSONObject: demo), forKey: "demoSnapshot")
            Diagnostics.log("demo progress saved: \((demo["achievements"] as? [String: Any])?.count ?? 0) cards")
            refresh()
        case "restoreDemo":
            guard let data = defaults.data(forKey: "demoSnapshot"),
                  let demo = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
                Diagnostics.log("demo progress restore: no readable save"); return
            }
            // Settings (on/off, mode, apps) stay as they are; only progress goes back.
            cancelRemaps(); hideCard(); completion.clear(); followThrough.clear()
            historyEpoch += 1
            history = RemapHistory(raw: demo["history"], enabled: demo["historyEnabled"] as? Bool ?? true)
            state["achievements"] = demo["achievements"] as? [String: Any] ?? [:]
            // Challenges go back too, so a demo can unlock and release them again.
            state["challenges"] = demo["challenges"] as? [String: Any] ?? [:]
            state["history"] = history.json; state["historyEnabled"] = history.isEnabled
            save(); refresh()
            Diagnostics.log("demo progress restored: \((state["achievements"] as? [String: Any])?.count ?? 0) cards")
        case "requestPermission":
            let options = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
            _ = AXIsProcessTrustedWithOptions(options)
            NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")!)
        case "setPaused": paused = value as? Bool ?? false; if paused { cancelRemaps(); hideCard(); completion.clear(); followThrough.clear() }; refresh()
        case "setKeyboardMode": setFigmaMode(value as? String == "figma")
        case "setInteractionMode":
            if let raw = value as? String, let mode = InteractionMode(rawValue: raw) { setInteractionMode(mode) }
        case "showModeControl": showModeControl()
        case "setModeHotKey":
            if let raw = value as? String, let key = ModeHotKey(rawValue: raw) { configureModeHotKey(key); refresh() }
        case "setScope": cancelRemaps(); scope = (value as? String) == "all" ? "all" : "target"; completion.clear(); followThrough.clear(); refresh()
        case "overlayReady":
            overlayReady = true
            if let request = pendingCard { pendingCard = nil; emit(cardWeb, "card", request) }
        case "celebrationReady":
            celebrationReady = true
            if let entry = pendingAchievement { pendingAchievement = nil; emit(celebrationWeb, "achievement", entry) }
        case "hideCard": hideCard()
        case "presentChallenge": presentChallenge()
        case "challengeStart":
            guard let request = value as? [String: Any], let key = request["key"] as? String,
                  let detect = request["detect"] as? [String] else { return }
            if challenge.start(key: key, detect: detect) { recordChallenge(key, status: "released") }
            Diagnostics.log("challenge started: \(key) steps=\(detect.count) active=\(challenge.isActive)")
        case "challengeStop": challenge.stop(); hideCard()
        case "setChallenge":
            guard let request = value as? [String: Any], let key = request["key"] as? String,
                  let status = request["status"] as? String, ["seen", "released", "done"].contains(status) else { return }
            recordChallenge(key, status: status)
        case "releaseChallenge":
            guard let key = value as? String, key.hasPrefix(target + ":") else { return }
            // From the Collection: bring the target app forward, then open the steps over it.
            NSWorkspace.shared.runningApplications.first { ShortcutPolicy.isTarget($0.bundleIdentifier, target: target) }?.activate()
            presentChallenge()
            emit(cardWeb, "challengeRelease", ["key": key])
        case "setHintHeight":
            guard message.webView === cardWeb, let height = value as? Double, height.isFinite,
                  let screen = hintScreen else { return }
            panel.setFrame(HintPlacement.frame(in: screen.visibleFrame, height: CGFloat(height), width: hintWidth), display: true)
        case "showCard":
            guard let request = value as? [String: Any], let source = request["source"] as? String,
                  source == "saved" || source == "search" else { return }
            showCard(request)
        default: break
        }
    }

    /// "App you're using" follows the front app: switching to Illustrator or Photoshop selects it.
    /// Unlike setPair, this keeps the on/off switch and mode as they are; other apps change nothing.
    private func followFrontApp(_ bundleID: String?) {
        guard let next = ShortcutPolicy.supportedTarget(for: bundleID), next != target,
              var pair = state["pair"] as? [String: String] else { return }
        // Pending work and the open Learning card belong to the previous app.
        cancelRemaps(); hideCard(); completion.clear(); followThrough.clear()
        pair["to"] = next
        state["pair"] = pair; updateModeKeys(); save(); refresh()
        Diagnostics.log("target follows front app: \(next)")
    }

    /// Both menu selection and the settings form use the existing pair transition.
    private func setPair(_ pair: [String: String]) {
        guard pair["from"] == "figma", pair["to"] == "illustrator" || pair["to"] == "photoshop" else { return }
        cancelRemaps(); hideCard(); completion.clear(); followThrough.clear(); figmaMode = false
        state["pair"] = pair; updateModeKeys(); save(); refresh()
    }

    private func status() -> [String: Any] {
        let active = NSWorkspace.shared.frontmostApplication
        let targetActive = ShortcutPolicy.isTarget(active?.bundleIdentifier, target: target)
        let protected = figmaMode && !paused && targetActive && AXIsProcessTrusted()
            ? textEntry.isProtected(pid: active!.processIdentifier, now: Date().timeIntervalSince1970) : false
        let listening = !paused && AXIsProcessTrusted() && tap.map { CGEvent.tapIsEnabled(tap: $0) } == true
        return ["accessibility": AXIsProcessTrusted(),
                "listening": listening,
                "paused": paused, "scope": scope, "foregroundApp": active?.localizedName ?? "",
                "targetActive": targetActive,
                "interactionMode": interactionMode.rawValue,
                "remapSupported": catalog.filter { $0.to == target && $0.intercept && RemapResolution.resolve($0) != .unavailable }.count,
                "remapTotal": catalog.filter { $0.to == target }.count,
                "lastRemap": lastRemap,
                "keyboardMode": figmaMode ? "figma" : "native", "modeActive": figmaMode && listening && targetActive && !protected && !IsSecureEventInputEnabled(),
                "inputProtected": protected,
                "modeHotKey": modeHotKey.current?.rawValue ?? requestedHotKey.rawValue,
                "demoSaved": defaults.data(forKey: "demoSnapshot") != nil,
                "modeHotKeyLabel": modeHotKey.current?.label ?? requestedHotKey.label,
                "modeHotKeyRegistered": modeHotKey.current != nil,
                "modeHotKeyError": hotKeyError as Any? ?? NSNull(),
                "secureInput": IsSecureEventInputEnabled(), "lastTrigger": lastTrigger,
                "error": tapError as Any? ?? NSNull()]
    }

    private func refresh() {
        if AXIsProcessTrusted() && tap == nil && !paused { installTap() }
        if !AXIsProcessTrusted(), let current = tap {
            CGEvent.tapEnable(tap: current, enable: false)
            if let source = tapSource { CFRunLoopRemoveSource(CFRunLoopGetMain(), source, .commonModes) }
            CFMachPortInvalidate(current)
            tap = nil; tapSource = nil; policy.reset(); completion.clear(); followThrough.clear(); cancelRemaps()
        }
        let next = status()
        let encoded = jsonString(next)
        if encoded != lastStatus {
            lastStatus = encoded
            broadcast("status", next)
            updateMenu(next)
        }
    }

    private func installTap() {
        let mask = (CGEventMask(1) << CGEventType.keyDown.rawValue) | (CGEventMask(1) << CGEventType.keyUp.rawValue)
            | (CGEventMask(1) << CGEventType.leftMouseDown.rawValue) | (CGEventMask(1) << CGEventType.leftMouseUp.rawValue)
            | (CGEventMask(1) << CGEventType.flagsChanged.rawValue) | (CGEventMask(1) << CGEventType.rightMouseDown.rawValue)
            | (CGEventMask(1) << CGEventType.leftMouseDragged.rawValue)
        tap = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .headInsertEventTap, options: .defaultTap,
                               eventsOfInterest: mask, callback: { _, type, event, context in
            guard let context = context else { return Unmanaged.passUnretained(event) }
            let app = Unmanaged<ShortcutApp>.fromOpaque(context).takeUnretainedValue()
            return app.handle(type, event)
        }, userInfo: Unmanaged.passUnretained(self).toOpaque())
        guard let tap = tap else {
            tapError = "macOS could not start the event filter. Reopen Crosskey after enabling Accessibility."
            return
        }
        tapError = nil
        tapSource = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
        CFRunLoopAddSource(CFRunLoopGetMain(), tapSource, .commonModes)
        CGEvent.tapEnable(tap: tap, enable: true)
    }

    private func handle(_ type: CGEventType, _ event: CGEvent) -> Unmanaged<CGEvent>? {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
            policy.reset(); completion.clear(); followThrough.clear(); cancelRemaps()
            Diagnostics.log("event filter was disabled by macOS (\(type == .tapDisabledByTimeout ? "timeout" : "user input")); re-enabling")
            if let tap = tap, AXIsProcessTrusted() { CGEvent.tapEnable(tap: tap, enable: true) }
            return Unmanaged.passUnretained(event)
        }
        if RemapEvents.isSynthetic(event) { return Unmanaged.passUnretained(event) }
        if modePopover.isShown && (type == .keyDown || type == .keyUp || type == .flagsChanged || modePopover.containsMouse) {
            return Unmanaged.passUnretained(event)
        }
        // Triple-Command mode switch. Modifier events always pass through unchanged.
        if type == .flagsChanged {
            if modeHotKey.current?.usesTapDetector == true,
               commandTaps.observe(flags: event.flags, now: Date().timeIntervalSince1970) {
                DispatchQueue.main.async { self.setFigmaMode(!self.figmaMode) }
            }
            return Unmanaged.passUnretained(event)
        }
        if type == .keyDown || type == .leftMouseDown || type == .rightMouseDown { commandTaps.reset() }
        if type == .rightMouseDown { return Unmanaged.passUnretained(event) }
        let active = NSWorkspace.shared.frontmostApplication
        let inTarget = ShortcutPolicy.isTarget(active?.bundleIdentifier, target: target)
        if type == .leftMouseDragged {
            // Only a released challenge listens to drags: an Option-drag is its copy step.
            if challenge.isActive, inTarget, challenge.observeDrag(flags: event.flags) {
                DispatchQueue.main.async { self.challengeAdvanced() }
            }
            return Unmanaged.passUnretained(event)
        }
        if type == .leftMouseDown {
            // Only refresh the focus cache. Canvas typing is decided on mouse-up,
            // once it is known whether the click hit a tool, a control or the canvas.
            textEntry.invalidate()
            return Unmanaged.passUnretained(event)
        }
        if type == .leftMouseUp {
            // Tool activation and app activation have settled by mouse-up. This
            // also handles the first tool click when returning from another app.
            if inTarget, let pid = active?.processIdentifier {
                textEntry.observeClick(pid: pid, at: event.location)
                Diagnostics.log("click: \(textEntry.lastClick)")
            } else { textEntry.invalidate() }
            return Unmanaged.passUnretained(event)
        }
        let code = event.getIntegerValueField(.keyboardEventKeycode)
        if type == .keyDown && code == 53 &&
            event.flags.intersection([.maskControl, .maskAlternate, .maskCommand, .maskShift]).isEmpty {
            cancelRemaps(); completion.clear(); followThrough.clear()
            // A released challenge stays open: Escape often just ends a move in the target app.
            if !challenge.isActive { DispatchQueue.main.async { self.hideCard(); self.emit(self.cardWeb, "dismiss", NSNull()) } }
            if inTarget { Diagnostics.log("Esc in target app: canvas typing cleared") }
            // Escape must also reach the target app (cancel transform, finish a path, etc.).
        }
        // Let Carbon receive the registered switch even when it resembles a query.
        if modeHotKey.current?.matches(code: code, flags: event.flags) == true { return Unmanaged.passUnretained(event) }
        // While a challenge runs, the target app gets its own keys (⌘D is Transform Again there).
        if challenge.isActive && inTarget {
            if type == .keyDown, let step = ShortcutStep.from(keyCode: code, flags: event.flags),
               challenge.observeKey(step, repeated: event.getIntegerValueField(.keyboardEventAutorepeat) != 0) {
                DispatchQueue.main.async { self.challengeAdvanced() }
            }
            return Unmanaged.passUnretained(event)
        }
        let now = Date().timeIntervalSince1970
        let protected = figmaMode && inTarget && active != nil ? textEntry.isProtected(pid: active!.processIdentifier, now: now) : false
        let eligible = interactionMode == .remap ? inTarget : scope == "all" || inTarget
        let decision = policy.decide(keyCode: event.getIntegerValueField(.keyboardEventKeycode), flags: event.flags,
            keyDown: type == .keyDown, repeated: event.getIntegerValueField(.keyboardEventAutorepeat) != 0,
            enabled: figmaMode && !paused && state["pair"] is [String: Any] && !IsSecureEventInputEnabled(),
            eligible: eligible, cardVisible: panel.isVisible && interactionMode == .learn,
            figmaMode: figmaMode && inTarget, textEntry: protected,
            sourceKeys: modeSourceKeys, sameKeys: modeSameKeys,
            expectedTarget: interactionMode == .learn ? followThrough.expectedStep(now: now) : nil,
            allowPrefixedLookup: interactionMode == .learn)
        if type == .keyDown && inTarget && figmaMode && event.getIntegerValueField(.keyboardEventAutorepeat) == 0 {
            // State-change log only; the pressed key itself is never recorded.
            let kind: String
            switch decision { case .pass: kind = "pass"; case .swallow: kind = "swallow"; case .toggleDetails: kind = "details"; case .show: kind = "convert/hint" }
            let summary = "keys in target: app=\(target) mode=\(interactionMode.rawValue) paused=\(paused) secure=\(IsSecureEventInputEnabled()) protected=\(protected)"
                + (protected ? " reason=\(textEntry.lastReason)" + (textEntry.lastReason == "focus unknown" ? " err=\(textEntry.lastFocusError)" : "") : "") + " last=\(kind)"
            if summary != lastDiagnostic { lastDiagnostic = summary; Diagnostics.log(summary) }
        }
        switch decision {
        case .pass:
            // Shared keys execute unchanged. Record only catalog matches in Direct
            // mode, outside text contexts; synthetic sequence steps returned above.
            if interactionMode == .remap, figmaMode, !paused, inTarget, !protected, AXIsProcessTrusted(),
               !IsSecureEventInputEnabled(), type == .keyDown,
               event.getIntegerValueField(.keyboardEventAutorepeat) == 0,
               (!event.flags.contains(.maskSecondaryFn) || code >= 64),
               let step = ShortcutStep.from(keyCode: code, flags: event.flags) {
                if modeSameKeys.contains(step), let card = catalog.first(where: {
                    $0.to == target && $0.intercept && $0.matches(step)
                }) {
                    let usedAt = now * 1000
                    let epoch = historyEpoch
                    DispatchQueue.main.async {
                        if self.historyEpoch == epoch { self.recordHistory(LearningCard(id: card.id, action: card.action, from: card.from, to: card.to,
                            fromKeys: step.notation, toKeys: card.toKeys), kind: .shared, sent: true, at: usedAt) }
                    }
                }
            }
            // Learning: a same-key shortcut (V → V) has nothing to practise, so its first press in the
            // target app unlocks it with a one-time card. Later presses stay silent.
            if interactionMode == .learn, figmaMode, !paused, inTarget, !protected, AXIsProcessTrusted(),
               !IsSecureEventInputEnabled(), type == .keyDown,
               event.getIntegerValueField(.keyboardEventAutorepeat) == 0,
               let step = ShortcutStep.from(keyCode: code, flags: event.flags), modeSameKeys.contains(step) {
                DispatchQueue.main.async { self.unlockSameKey(step) }
            }
            // Hidden originals: a target-only shortcut pressed in the target app (either mode) is found once.
            if figmaMode, !paused, inTarget, !protected, AXIsProcessTrusted(), !IsSecureEventInputEnabled(), type == .keyDown,
               event.getIntegerValueField(.keyboardEventAutorepeat) == 0,
               let step = ShortcutStep.from(keyCode: code, flags: event.flags),
               let id = originals.match(step, target: target, excluding: modeSourceKeys) {
                DispatchQueue.main.async { self.unlockOriginal(id, step: step) }
            }
            if inTarget, let active = active, type == .keyDown, !protected || code == 53 || code == 36 {
                textEntry.observeKey(code: code, flags: event.flags, pid: active.processIdentifier, targetIsDesignApp: true)
            }
            if interactionMode == .learn && figmaMode && !paused && !protected && !IsSecureEventInputEnabled() {
                _ = followThrough.observe(keyCode: code, flags: event.flags, keyDown: type == .keyDown,
                    repeated: event.getIntegerValueField(.keyboardEventAutorepeat) != 0, eligible: inTarget, now: now)
            }
            if interactionMode == .learn && figmaMode && !paused && !protected && !IsSecureEventInputEnabled() {
                let previousStep = completion.completedSteps
                let learned = completion.observe(keyCode: code, flags: event.flags,
                    keyDown: type == .keyDown, repeated: event.getIntegerValueField(.keyboardEventAutorepeat) != 0,
                    eligible: inTarget, now: now)
                let session = learningSession
                if let learned = learned {
                    DispatchQueue.main.async { self.completeLearning(learned, session: session) }
                } else if completion.completedSteps != previousStep {
                    let step = completion.completedSteps
                    DispatchQueue.main.async {
                        guard self.learningSession == session, let cardID = self.learningCardID else { return }
                        self.emit(self.cardWeb, "learningStep", ["cardId": cardID, "session": session, "step": step])
                    }
                }
            }
            // The target shortcut must still reach Photoshop/Illustrator unchanged.
            return Unmanaged.passUnretained(event)
        case .swallow: return nil
        case .toggleDetails:
            DispatchQueue.main.async { self.emit(self.cardWeb, "details", NSNull()) }
        case .show(let combo):
            if interactionMode == .remap, inTarget, let pid = active?.processIdentifier,
               !combo.prefixed {
                let epoch = remapEpoch
                DispatchQueue.main.async {
                    if self.remapEpoch == epoch { self.executeRemap(combo, pid: pid) }
                }
                return nil
            }
            // Keep the event callback short: rendering and saving run after it returns.
            let appName = active?.localizedName ?? "Unknown"
            let label = combo.prefixed ? combo.label : combo.shortcutLabel
            DispatchQueue.main.async {
                self.lastTrigger = label + " in " + appName
                self.showCard(["pressed": combo.json, "at": NSNull(), "source": "keyboard"])
                self.refresh()
            }
        }
        // Returning nil from an active CGEvent tap deletes the event before delivery.
        return nil
    }

    private func cancelRemaps() { remapEpoch += 1; remapper.cancel() }

    private func executeRemap(_ combo: ShortcutCombo, pid: pid_t) {
        let selectedTarget = target
        let from = (state["pair"] as? [String: String])?["from"] ?? "figma"
        let step = combo.step
        guard figmaMode, interactionMode == .remap, !paused,
              NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else { return }
        guard let card = catalog.first(where: { $0.from == from && $0.to == selectedTarget && $0.intercept && $0.matches(step) }) else { return }
        switch RemapResolution.resolve(card, source: step) {
        case .same: return // Shared shortcuts normally pass before reaching this path.
        case .unavailable:
            showRemapNotice(combo, result: "unavailable")
        case .keys(let steps):
            let recordingEpoch = historyEpoch
            let accepted = remapper.enqueue(steps, pid: pid, allowed: { [weak self] in
                guard let self = self, self.figmaMode, self.interactionMode == .remap, !self.paused,
                      self.target == selectedTarget, AXIsProcessTrusted(), !IsSecureEventInputEnabled(),
                      let active = NSWorkspace.shared.frontmostApplication,
                      active.processIdentifier == pid, ShortcutPolicy.isTarget(active.bundleIdentifier, target: selectedTarget) else { return false }
                self.textEntry.invalidate()
                return !self.textEntry.isProtectedMidSequence(pid: pid, now: Date().timeIntervalSince1970)
            }, finished: { [weak self] sent in
                guard let self = self else { return }
                if self.historyEpoch == recordingEpoch {
                    self.recordHistory(LearningCard(id: card.id, action: card.action, from: card.from, to: card.to,
                        fromKeys: step.notation, toKeys: card.toKeys), kind: .remapped, sent: sent, at: Date().timeIntervalSince1970 * 1000)
                }
                self.lastRemap = "\(combo.shortcutLabel) → \(card.toKeys ?? "") · " + (sent ? "shortcut sent" : "stopped: context changed")
                if self.figmaMode, self.interactionMode == .remap, self.target == selectedTarget,
                   NSWorkspace.shared.frontmostApplication?.processIdentifier == pid {
                    self.showRemapNotice(combo, result: sent ? "sent" : "cancelled")
                }
                self.refresh()
            })
            if !accepted { showRemapNotice(combo, result: "busy") }
        }
    }

    private func recordHistory(_ card: LearningCard, kind: HistoryKind, sent: Bool, at: Double) {
        guard history.record(card, kind: kind, sent: sent, at: at) else { return }
        state["history"] = history.json
        save()
    }

    private func showRemapNotice(_ combo: ShortcutCombo, result: String) {
        if result != "sent" {
            lastRemap = combo.shortcutLabel + " · " + (result == "unavailable" ? "no direct equivalent" : result == "busy" ? "queue busy" : "not sent")
        }
        let screen = screenForHint()
        hintScreen = screen
        panel.ignoresMouseEvents = true
        // Same width as Learning so longer action names fit; the transparent rest ignores the mouse.
        hintWidth = 392
        panel.setFrame(HintPlacement.frame(in: screen.visibleFrame, height: 120, width: hintWidth), display: true)
        let request: [String: Any] = ["pressed": combo.json, "at": NSNull(), "source": "remap", "remapResult": result]
        if overlayReady { emit(cardWeb, "card", request) } else { pendingCard = request }
        panel.orderFrontRegardless()
    }

    private func showCard(_ request: [String: Any], arm: Bool = true) {
        guard state["pair"] is [String: Any] else { return }
        learningSession += 1
        if arm { armAchievement(request) } else { completion.clear(); followThrough.clear(); learningCardID = nil }
        panel.ignoresMouseEvents = false
        let screen = screenForHint()
        hintScreen = screen
        hintWidth = 392
        panel.setFrame(HintPlacement.frame(in: screen.visibleFrame, height: 220, width: hintWidth), display: true)
        // One consistent screen corner. Request pointer positions are deliberately ignored.
        var next = request; next["at"] = NSNull(); next["session"] = learningSession
        if overlayReady { emit(cardWeb, "card", next) } else { pendingCard = next }
        panel.orderFrontRegardless()
        // React owns auto-hide; expanded/hovered/focused hints remain available for reading.
    }

    /// First press of a same-key shortcut in Learning: store the achievement and show the finished card once.
    private func unlockSameKey(_ step: ShortcutStep) {
        guard interactionMode == .learn, figmaMode, !paused else { return }
        let from = (state["pair"] as? [String: String])?["from"] ?? "figma"
        guard let card = catalog.first(where: { $0.from == from && $0.to == target && $0.intercept && $0.matches(step) }) else { return }
        var achievements = state["achievements"] as? [String: Any] ?? [:]
        guard achievements[card.id] == nil else { return }
        achievements[card.id] = ["cardId": card.id, "from": card.from, "to": card.to,
            "unlockedAt": Date().timeIntervalSince1970 * 1000, "method": "shortcut"]
        state["achievements"] = achievements
        save()
        let pressed: [String: Any] = ["cmd": step.cmd, "shift": step.shift, "alt": step.alt, "ctrl": step.ctrl, "key": step.key]
        showCard(["pressed": pressed, "at": NSNull(), "source": "sameKey", "cardId": card.id], arm: false)
    }

    /// First press of a hidden original in the target app: store it and show the found card once.
    private func unlockOriginal(_ id: String, step: ShortcutStep) {
        guard figmaMode, !paused, let pair = state["pair"] as? [String: String] else { return }
        var achievements = state["achievements"] as? [String: Any] ?? [:]
        guard achievements[id] == nil else { return }
        achievements[id] = ["cardId": id, "from": pair["from"] ?? "figma", "to": target,
            "unlockedAt": Date().timeIntervalSince1970 * 1000, "method": "original"]
        state["achievements"] = achievements
        save()
        let pressed: [String: Any] = ["cmd": step.cmd, "shift": step.shift, "alt": step.alt, "ctrl": step.ctrl, "key": step.key]
        showCard(["pressed": pressed, "at": NSNull(), "source": "original", "cardId": id], arm: false)
    }

    private func screenForHint() -> NSScreen {
        let fallback = NSScreen.main ?? NSScreen.screens[0]
        guard let active = NSWorkspace.shared.frontmostApplication,
              active.processIdentifier != ProcessInfo.processInfo.processIdentifier, AXIsProcessTrusted() else {
            return window.screen ?? fallback
        }
        let app = AXUIElementCreateApplication(active.processIdentifier)
        AXUIElementSetMessagingTimeout(app, 0.05)
        var focused: CFTypeRef?
        guard AXUIElementCopyAttributeValue(app, kAXFocusedWindowAttribute as CFString, &focused) == .success,
              let value = focused, CFGetTypeID(value) == AXUIElementGetTypeID() else { return fallback }
        let focusedWindow = value as! AXUIElement
        var positionValue: CFTypeRef?, sizeValue: CFTypeRef?
        guard AXUIElementCopyAttributeValue(focusedWindow, kAXPositionAttribute as CFString, &positionValue) == .success,
              AXUIElementCopyAttributeValue(focusedWindow, kAXSizeAttribute as CFString, &sizeValue) == .success,
              let positionAX = positionValue, let sizeAX = sizeValue,
              CFGetTypeID(positionAX) == AXValueGetTypeID(), CFGetTypeID(sizeAX) == AXValueGetTypeID() else { return fallback }
        var position = CGPoint.zero, size = CGSize.zero
        guard AXValueGetValue(positionAX as! AXValue, .cgPoint, &position),
              AXValueGetValue(sizeAX as! AXValue, .cgSize, &size) else { return fallback }
        let rect = HintPlacement.windowFrame(position: position, size: size, primaryTop: NSScreen.screens[0].frame.maxY)
        return NSScreen.screens.max {
            let a = $0.frame.intersection(rect), b = $1.frame.intersection(rect)
            return (a.isNull ? 0 : a.width * a.height) < (b.isNull ? 0 : b.width * b.height)
        } ?? fallback
    }

    private func loadCatalog() {
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("decks"),
              let files = try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil) else { return }
        for file in files where file.pathExtension == "json" {
            guard let data = try? Data(contentsOf: file),
                  let deck = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                  let from = deck["from"] as? String, let to = deck["to"] as? String,
                  let cards = deck["cards"] as? [[String: Any]] else { continue }
            for card in cards {
                guard let id = card["id"] as? String, let action = card["action"] as? String,
                      let fromKeys = card["fromKeys"] as? String else { continue }
                catalog.append(LearningCard(id: id, action: action, from: from, to: to,
                                            fromKeys: fromKeys, toKeys: card["toKeys"] as? String,
                                            aliases: card["aliases"] as? [String] ?? [], intercept: card["intercept"] as? Bool ?? true))
            }
        }
    }

    private func armAchievement(_ request: [String: Any]) {
        guard let pressed = request["pressed"] as? [String: Any], let key = pressed["key"] as? String else {
            completion.clear(); return
        }
        let step = ShortcutStep(key: key.uppercased(), cmd: pressed["cmd"] as? Bool ?? false, shift: pressed["shift"] as? Bool ?? false,
                                alt: pressed["alt"] as? Bool ?? false, ctrl: pressed["ctrl"] as? Bool ?? false)
        let from = (state["pair"] as? [String: String])?["from"] ?? "figma"
        let card = catalog.first { $0.from == from && $0.to == target && $0.intercept && $0.matches(step) }
        learningCardID = card?.id
        completion.arm(card, now: Date().timeIntervalSince1970, timeout: nil)
        // Keep target keys usable even for already-unlocked cards and source/target collisions.
        followThrough.arm(card, now: Date().timeIntervalSince1970, timeout: nil)
    }

    private func completeLearning(_ card: LearningCard, session: Int) {
        guard card.to == target, learningSession == session, learningCardID == card.id,
              panel.isVisible, interactionMode == .learn, figmaMode, !paused else { return }
        // Every practice gets feedback; only the first completion earns a stored achievement.
        var achievements = state["achievements"] as? [String: Any] ?? [:]
        let firstTime = achievements[card.id] == nil
        if firstTime {
            achievements[card.id] = ["cardId": card.id, "from": card.from, "to": card.to,
                "unlockedAt": Date().timeIntervalSince1970 * 1000, "method": "shortcut"]
            state["achievements"] = achievements
            save()
        }
        // The card shows the full reward and tip only the first time; repeats get a short confirmation.
        emit(cardWeb, "learningComplete", ["cardId": card.id, "session": session, "firstTime": firstTime])
    }

    private func updateModeKeys() {
        let from = (state["pair"] as? [String: String])?["from"] ?? "figma"
        let cards = catalog.filter { $0.from == from && $0.to == target && $0.intercept }
        modeSourceKeys = Set(cards.flatMap { $0.sourceSteps })
        modeSameKeys = Set(cards.flatMap { card -> [ShortcutStep] in
            guard let text = card.toKeys, let steps = ShortcutStep.sequence(text), steps.count == 1 else { return [] }
            return card.sourceSteps.filter { $0 == steps[0] }
        })
    }

    private func setFigmaMode(_ enabled: Bool) {
        cancelRemaps()
        figmaMode = enabled
        paused = false
        completion.clear(); followThrough.clear(); textEntry.invalidate()
        hideCard(); emit(cardWeb, "dismiss", NSNull())
        refresh()
    }

    private func setInteractionMode(_ mode: InteractionMode) {
        interactionMode = mode
        defaults.set(mode.rawValue, forKey: "interactionMode")
        cancelRemaps(); completion.clear(); followThrough.clear(); textEntry.invalidate()
        hideCard(); emit(cardWeb, "dismiss", NSNull()); refresh()
    }

    private func configureModeHotKey(_ key: ModeHotKey) {
        if modeHotKey.register(key) {
            requestedHotKey = key
            defaults.set(key.rawValue, forKey: "modeSwitchKey")
            hotKeyError = nil
        } else {
            hotKeyError = "Could not register \(key.label). It may be in use. Choose another switch shortcut; the previous shortcut stays active."
        }
    }

    private func updateMenu(_ status: [String: Any]) {
        let targetName = target == "photoshop" ? "Photoshop" : "Illustrator"
        let active = status["modeActive"] as? Bool == true
        let allowed = status["accessibility"] as? Bool == true
        let reason: String
        if !figmaMode { reason = "Off · original \(targetName) shortcuts" }
        else if !allowed { reason = "On · Accessibility access needed" }
        else if paused { reason = "On · paused" }
        else if status["secureInput"] as? Bool == true { reason = "On · Secure Input protected" }
        else if status["inputProtected"] as? Bool == true { reason = "On · text input protected" }
        else if !active { reason = "On · waiting for \(targetName)" }
        else { reason = "\(interactionMode.label) on in \(targetName)" }
        // Show when text protection is holding shortcuts back, so a stuck state is visible (Esc clears it).
        menuItem.button?.title = !figmaMode ? "Off" : status["inputProtected"] as? Bool == true ? "On · Text" : "On"
        menuItem.button?.toolTip = reason
        menuItem.button?.setAccessibilityLabel("Crosskey: " + reason)
        nativeModeItem.title = "Off — Original shortcuts"
        figmaModeItem.title = "On — \(interactionMode.label)"
        nativeModeItem.state = figmaMode ? .off : .on
        figmaModeItem.state = figmaMode ? .on : .off
        learnModeItem.state = interactionMode == .learn ? .on : .off
        remapModeItem.state = interactionMode == .remap ? .on : .off
        modeStatusItem.title = hotKeyError ?? reason
        switchModeItem.title = "Turn on / off (\(modeHotKey.current?.label ?? requestedHotKey.label))"
        modePopoverContent.update(enabled: figmaMode, mode: interactionMode, active: active, target: targetName, permission: allowed,
            protected: status["inputProtected"] as? Bool == true || status["secureInput"] as? Bool == true,
            paused: paused, shortcut: modeHotKey.current?.label ?? requestedHotKey.label, error: hotKeyError)
        modePopover.resizeToFitContent()
        for item in hotKeyItems {
            item.state = item.representedObject as? String == modeHotKey.current?.rawValue ? .on : .off
        }
    }

    @objc private func selectNativeMode() { setFigmaMode(false) }
    @objc private func selectLearning() { setInteractionMode(.learn) }
    @objc private func selectRemapping() { setInteractionMode(.remap) }
    @objc private func selectFigmaMode() { setFigmaMode(true) }
    @objc private func toggleMode() { setFigmaMode(!figmaMode) }
    @objc private func showModeControl() {
        guard let button = menuItem.button else { return }
        if modePopover.isShown { modePopover.performClose(nil) }
        else {
            refresh()
            // Let an application-menu action finish tracking before the panel takes focus.
            RunLoop.main.perform(inModes: [.default]) { [weak self, weak button] in
                guard let self = self, let button = button, !self.modePopover.isShown else { return }
                self.modePopover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
            }
        }
    }
    @objc private func statusItemClicked() {
        if NSApp.currentEvent?.type == .rightMouseUp, let menu = modeMenu {
            modePopover.performClose(nil)
            menuItem.menu = menu
            menuItem.button?.performClick(nil)
            menuItem.menu = nil
        } else { showModeControl() }
    }
    @objc private func selectModeHotKey(_ item: NSMenuItem) {
        guard let raw = item.representedObject as? String, let key = ModeHotKey(rawValue: raw) else { return }
        configureModeHotKey(key); refresh()
    }

    /// The challenge notice is interactive (Release, Later) but never takes focus from the target app.
    private func presentChallenge() {
        let screen = screenForHint()
        hintScreen = screen
        hintWidth = 392
        panel.ignoresMouseEvents = false
        panel.setFrame(HintPlacement.frame(in: screen.visibleFrame, height: 220, width: hintWidth), display: true)
        panel.orderFrontRegardless()
    }

    private func recordChallenge(_ key: String, status: String) {
        var challenges = state["challenges"] as? [String: Any] ?? [:]
        // Done is final: replaying a finished challenge never downgrades it.
        if (challenges[key] as? [String: Any])?["status"] as? String == "done" { return }
        challenges[key] = ["status": status, "at": Date().timeIntervalSince1970 * 1000]
        state["challenges"] = challenges
        save()
    }

    private func challengeAdvanced() {
        guard let key = challenge.key else { return }
        if challenge.isDone {
            challenge.stop()
            recordChallenge(key, status: "done")
            emit(cardWeb, "challengeDone", ["key": key])
            Diagnostics.log("challenge done: \(key)")
        } else {
            emit(cardWeb, "challengeStep", ["key": key, "step": challenge.completed])
        }
    }

    private func hideCard() {
        challenge.stop()
        panel?.orderOut(nil); pendingCard = nil
        learningSession += 1; learningCardID = nil
        completion.clear(); followThrough.clear()
    }
    @objc private func showSettings() {
        window.setContentSize(NSSize(width: 480, height: 830))
        window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool { showSettings(); return true }
    func applicationWillTerminate(_ notification: Notification) {
        cancelRemaps(); timer?.invalidate(); celebrationTimer?.invalidate()
        if let observer = activationObserver { NSWorkspace.shared.notificationCenter.removeObserver(observer) }
        if let tap = tap { CGEvent.tapEnable(tap: tap, enable: false); CFMachPortInvalidate(tap) }
    }
}

let application = NSApplication.shared
let delegate = ShortcutApp()
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()
