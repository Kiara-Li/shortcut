import AppKit

/// Standard glass keeps some backdrop color while softening distracting detail.
private func makeModeGlassSurface() -> (content: NSView, surface: NSView) {
    let frame = NSRect(x: 0, y: 0, width: 288, height: 256)
    let content = NSView(frame: frame)
    content.autoresizingMask = [.width, .height]
    content.wantsLayer = true
    content.layer?.backgroundColor = NSColor(white: 0.96, alpha: 0.10).cgColor
    // Public macOS 26 API, looked up at runtime for the older build SDK.
    // Regular glass balances translucency and legibility; clear is too thin.
    if #available(macOS 26.0, *), let glassClass = NSClassFromString("NSGlassEffectView") as? NSView.Type {
        let glass = glassClass.init(frame: frame)
        if ["setStyle:", "setCornerRadius:", "setContentView:"].allSatisfy({ glass.responds(to: NSSelectorFromString($0)) }) {
            glass.setValue(NSNumber(value: 0), forKey: "style")
            glass.setValue(NSNumber(value: 12), forKey: "cornerRadius")
            glass.setValue(content, forKey: "contentView")
            glass.appearance = NSAppearance(named: .aqua)
            return (content, glass)
        }
    }
    let surface = NSVisualEffectView(frame: frame)
    surface.material = .popover
    surface.blendingMode = .behindWindow
    surface.state = .active
    surface.appearance = NSAppearance(named: .aqua)
    surface.wantsLayer = true
    surface.layer?.cornerRadius = 12
    surface.layer?.masksToBounds = true
    surface.addSubview(content)
    return (content, surface)
}

private final class ModeSwitch: NSSwitch {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

private final class ModeChoice: NSButton {
    private let selectedMark = NSImageView()
    init(_ label: String) {
        super.init(frame: .zero)
        title = label
        setButtonType(.pushOnPushOff)
        isBordered = false
        font = .systemFont(ofSize: 13, weight: .semibold)
        contentTintColor = NSColor(calibratedRed: 0.19, green: 0.20, blue: 0.25, alpha: 1)
        wantsLayer = true
        layer?.cornerRadius = 10
        selectedMark.image = NSImage(systemSymbolName: "checkmark", accessibilityDescription: nil)
        selectedMark.contentTintColor = contentTintColor
        selectedMark.translatesAutoresizingMaskIntoConstraints = false
        addSubview(selectedMark)
        NSLayoutConstraint.activate([
            selectedMark.topAnchor.constraint(equalTo: topAnchor, constant: 8),
            selectedMark.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -8),
            selectedMark.widthAnchor.constraint(equalToConstant: 12),
            selectedMark.heightAnchor.constraint(equalToConstant: 12),
        ])
        setAccessibilityRole(.radioButton)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    func select(_ selected: Bool) {
        state = selected ? .on : .off
        selectedMark.isHidden = !selected
        layer?.backgroundColor = NSColor(white: selected ? 0.75 : 1, alpha: selected ? 0.18 : 0.10).cgColor
        layer?.borderColor = NSColor(white: selected ? 0.40 : 0.60, alpha: selected ? 0.45 : 0.25).cgColor
        layer?.borderWidth = selected ? 2 : 1
        setAccessibilityValue(selected ? "Selected" : "Not selected")
    }
}

/// Compact menu controls; the underlying modes/preferences remain unchanged.
final class ModePopoverController: NSViewController {
    private let modeSwitch = ModeSwitch()
    private let targetLabel = NSTextField(labelWithString: "")
    private let targetIcon = NSImageView()
    private let shortcutLabel = NSTextField(labelWithString: "")
    private let issueLabel = NSTextField(wrappingLabelWithString: "")
    private let learnButton = ModeChoice("Learning")
    private let remapButton = ModeChoice("Remapping")
    private let onToggle: (Bool) -> Void
    private let onSelect: (InteractionMode) -> Void
    private let onOpen: () -> Void
    private var displayedTarget = ""

    init(onToggle: @escaping (Bool) -> Void, onSelect: @escaping (InteractionMode) -> Void, onOpen: @escaping () -> Void) {
        self.onToggle = onToggle; self.onSelect = onSelect; self.onOpen = onOpen
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }

    override func loadView() {
        let (root, surface) = makeModeGlassSurface()
        let title = NSTextField(labelWithString: "Figma Mode")
        title.font = .systemFont(ofSize: 17, weight: .semibold)
        modeSwitch.target = self; modeSwitch.action = #selector(changed)
        modeSwitch.setAccessibilityLabel("Figma Mode")
        modeSwitch.controlSize = .small
        let spacer = NSView()
        spacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        let header = NSStackView(views: [title, spacer, modeSwitch])
        header.orientation = .horizontal; header.alignment = .centerY

        targetIcon.imageScaling = .scaleProportionallyUpOrDown
        targetIcon.setAccessibilityElement(false)
        targetLabel.font = .systemFont(ofSize: 14, weight: .medium)
        let appRow = NSStackView(views: [targetIcon, targetLabel])
        appRow.orientation = .horizontal; appRow.alignment = .centerY; appRow.spacing = 10
        targetIcon.widthAnchor.constraint(equalToConstant: 24).isActive = true
        targetIcon.heightAnchor.constraint(equalToConstant: 24).isActive = true
        appRow.heightAnchor.constraint(equalToConstant: 24).isActive = true

        learnButton.target = self; learnButton.action = #selector(selectedMode(_:)); learnButton.tag = 0
        remapButton.target = self; remapButton.action = #selector(selectedMode(_:)); remapButton.tag = 1
        let modes = NSStackView(views: [learnButton, remapButton])
        modes.orientation = .horizontal; modes.distribution = .fillEqually; modes.spacing = 12
        modes.heightAnchor.constraint(equalToConstant: 60).isActive = true
        learnButton.heightAnchor.constraint(equalToConstant: 60).isActive = true
        remapButton.heightAnchor.constraint(equalToConstant: 60).isActive = true

        let keyboard = NSImageView(image: NSImage(systemSymbolName: "keyboard", accessibilityDescription: nil)!)
        keyboard.contentTintColor = .secondaryLabelColor
        let shortcutTitle = NSTextField(labelWithString: "Toggle")
        shortcutTitle.font = .systemFont(ofSize: 12)
        shortcutTitle.textColor = .secondaryLabelColor
        shortcutLabel.font = .monospacedSystemFont(ofSize: 12, weight: .medium)
        let shortcutRow = NSStackView(views: [keyboard, shortcutTitle, shortcutLabel])
        shortcutRow.orientation = .horizontal; shortcutRow.alignment = .centerY; shortcutRow.spacing = 10
        shortcutRow.heightAnchor.constraint(equalToConstant: 24).isActive = true
        keyboard.widthAnchor.constraint(equalToConstant: 18).isActive = true

        let open = NSButton(title: "Open Crosskey", target: self, action: #selector(openApp))
        open.isBordered = false; open.wantsLayer = true
        open.layer?.backgroundColor = NSColor(white: 1, alpha: 0.12).cgColor
        open.layer?.borderColor = NSColor(white: 0.55, alpha: 0.25).cgColor
        open.layer?.borderWidth = 1
        open.layer?.cornerRadius = 10
        open.contentTintColor = NSColor(white: 0.18, alpha: 1)
        open.font = .systemFont(ofSize: 13, weight: .semibold)
        open.heightAnchor.constraint(equalToConstant: 36).isActive = true
        issueLabel.font = .systemFont(ofSize: 12)
        issueLabel.textColor = .secondaryLabelColor
        issueLabel.isHidden = true
        let stack = NSStackView(views: [header, appRow, modes, issueLabel, shortcutRow, open])
        stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 12
        stack.detachesHiddenViews = true
        stack.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -16),
            stack.topAnchor.constraint(equalTo: root.topAnchor, constant: 16),
            stack.bottomAnchor.constraint(lessThanOrEqualTo: root.bottomAnchor, constant: -16),
            header.widthAnchor.constraint(equalTo: stack.widthAnchor),
            modes.widthAnchor.constraint(equalTo: stack.widthAnchor),
            open.widthAnchor.constraint(equalTo: stack.widthAnchor),
            issueLabel.widthAnchor.constraint(equalTo: stack.widthAnchor),
        ])
        view = surface
        preferredContentSize = NSSize(width: 288, height: 256)
    }

    func update(enabled: Bool, mode: InteractionMode, active: Bool, target: String, permission: Bool,
                protected: Bool, paused: Bool, shortcut: String, error: String?) {
        _ = view
        modeSwitch.state = enabled ? .on : .off
        modeSwitch.setAccessibilityValue(enabled ? "On" : "Off")
        learnButton.select(mode == .learn); remapButton.select(mode == .remap)
        targetLabel.stringValue = target
        if displayedTarget != target {
            displayedTarget = target
            let bundleID = target == "Illustrator" ? "com.adobe.illustrator" : "com.adobe.Photoshop"
            targetIcon.image = NSWorkspace.shared.urlForApplication(withBundleIdentifier: bundleID)
                .map { NSWorkspace.shared.icon(forFile: $0.path) }
                ?? NSImage(systemSymbolName: "app", accessibilityDescription: nil)
        }
        shortcutLabel.stringValue = shortcut
        shortcutLabel.setAccessibilityLabel("Figma Mode shortcut: " + shortcut)
        let issue = error ?? (enabled && !permission ? "Accessibility access needed" : paused ? "Listening paused" : nil)
        issueLabel.stringValue = issue ?? ""
        issueLabel.isHidden = issue == nil
        preferredContentSize = NSSize(width: 288, height: issue == nil ? 256 : 288)
    }
    @objc private func changed() { onToggle(modeSwitch.state == .on) }
    @objc private func selectedMode(_ sender: NSButton) { onSelect(sender.tag == 0 ? .learn : .remap) }
    @objc private func openApp() { onOpen() }
}

private final class ModeControlPanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
}

/// Public NSPanel APIs give this menu a rectangular outline without a popover arrow.
final class ModePanel {
    private let panel = ModeControlPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
    var contentViewController: NSViewController? {
        didSet { panel.contentViewController = contentViewController }
    }
    private var globalClickMonitor: Any?
    private var localMonitor: Any?
    private var resignObserver: NSObjectProtocol?
    private var anchorFrame = NSRect.zero
    var isShown: Bool { panel.isVisible }
    var containsMouse: Bool { panel.frame.contains(NSEvent.mouseLocation) }

    init() {
        panel.title = "Crosskey modes"
        panel.level = .popUpMenu
        panel.isOpaque = false; panel.backgroundColor = .clear; panel.hasShadow = true
        panel.hidesOnDeactivate = false; panel.isReleasedWhenClosed = false
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
    }
    func resizeToFitContent() {
        guard isShown, let size = contentViewController?.preferredContentSize else { return }
        var frame = panel.frame
        frame.origin.y += frame.height - size.height
        frame.size.height = size.height
        panel.setFrame(frame, display: true)
    }
    func show(relativeTo rect: NSRect, of view: NSView, preferredEdge: NSRectEdge) {
        guard let owner = view.window, let controller = contentViewController else { return }
        let anchor = owner.convertToScreen(view.convert(rect, to: nil))
        anchorFrame = anchor
        let bounds = owner.screen?.visibleFrame ?? NSScreen.main!.visibleFrame
        let size = controller.preferredContentSize
        let frame = HintPlacement.menuFrame(anchor: anchor, in: bounds, size: size)
        panel.setFrame(frame, display: true)
        panel.makeKeyAndOrderFront(nil)
        globalClickMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] _ in
            guard let self = self, !self.panel.frame.contains(NSEvent.mouseLocation),
                  !self.anchorFrame.contains(NSEvent.mouseLocation) else { return }
            self.performClose(nil)
        }
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .keyDown]) { [weak self] event in
            guard let self = self else { return event }
            if event.type == .keyDown, event.keyCode == 53 { self.performClose(nil); return nil }
            if event.type != .keyDown && !self.panel.frame.contains(NSEvent.mouseLocation) && !self.anchorFrame.contains(NSEvent.mouseLocation) { self.performClose(nil) }
            return event
        }
        resignObserver = NotificationCenter.default.addObserver(forName: NSApplication.didResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.performClose(nil)
        }
    }
    func performClose(_ sender: Any?) {
        panel.orderOut(nil)
        if let monitor = globalClickMonitor { NSEvent.removeMonitor(monitor) }
        if let monitor = localMonitor { NSEvent.removeMonitor(monitor) }
        if let observer = resignObserver { NotificationCenter.default.removeObserver(observer) }
        globalClickMonitor = nil; localMonitor = nil; resignObserver = nil
    }
}
