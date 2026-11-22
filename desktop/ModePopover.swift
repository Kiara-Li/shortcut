import AppKit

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
        font = .systemFont(ofSize: 15, weight: .semibold)
        contentTintColor = NSColor(calibratedRed: 0.19, green: 0.20, blue: 0.25, alpha: 1)
        wantsLayer = true
        layer?.cornerRadius = 12
        selectedMark.image = NSImage(systemSymbolName: "checkmark", accessibilityDescription: nil)
        selectedMark.contentTintColor = contentTintColor
        selectedMark.translatesAutoresizingMaskIntoConstraints = false
        addSubview(selectedMark)
        NSLayoutConstraint.activate([
            selectedMark.topAnchor.constraint(equalTo: topAnchor, constant: 10),
            selectedMark.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -10),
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
        layer?.backgroundColor = NSColor(white: selected ? 0.93 : 1, alpha: 1).cgColor
        layer?.borderColor = NSColor(white: selected ? 0.55 : 0.84, alpha: 1).cgColor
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
        let root = NSView(frame: NSRect(x: 0, y: 0, width: 480, height: 320))
        root.appearance = NSAppearance(named: .aqua)
        root.wantsLayer = true
        root.layer?.backgroundColor = NSColor.white.cgColor
        root.layer?.cornerRadius = 20
        root.layer?.borderColor = NSColor(white: 0.88, alpha: 1).cgColor
        root.layer?.borderWidth = 1
        let title = NSTextField(labelWithString: "Figma Mode")
        title.font = .systemFont(ofSize: 20, weight: .semibold)
        modeSwitch.target = self; modeSwitch.action = #selector(changed)
        modeSwitch.setAccessibilityLabel("Figma Mode")
        let spacer = NSView()
        spacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        let header = NSStackView(views: [title, spacer, modeSwitch])
        header.orientation = .horizontal; header.alignment = .centerY

        targetIcon.imageScaling = .scaleProportionallyUpOrDown
        targetIcon.setAccessibilityElement(false)
        targetLabel.font = .systemFont(ofSize: 16, weight: .medium)
        let appRow = NSStackView(views: [targetIcon, targetLabel])
        appRow.orientation = .horizontal; appRow.alignment = .centerY; appRow.spacing = 10
        targetIcon.widthAnchor.constraint(equalToConstant: 28).isActive = true
        targetIcon.heightAnchor.constraint(equalToConstant: 28).isActive = true
        appRow.heightAnchor.constraint(equalToConstant: 32).isActive = true

        learnButton.target = self; learnButton.action = #selector(selectedMode(_:)); learnButton.tag = 0
        remapButton.target = self; remapButton.action = #selector(selectedMode(_:)); remapButton.tag = 1
        let modes = NSStackView(views: [learnButton, remapButton])
        modes.orientation = .horizontal; modes.distribution = .fillEqually; modes.spacing = 12
        modes.heightAnchor.constraint(equalToConstant: 80).isActive = true
        learnButton.heightAnchor.constraint(equalToConstant: 80).isActive = true
        remapButton.heightAnchor.constraint(equalToConstant: 80).isActive = true

        let keyboard = NSImageView(image: NSImage(systemSymbolName: "keyboard", accessibilityDescription: nil)!)
        keyboard.contentTintColor = .secondaryLabelColor
        let shortcutTitle = NSTextField(labelWithString: "Toggle")
        shortcutTitle.font = .systemFont(ofSize: 12)
        shortcutTitle.textColor = .secondaryLabelColor
        shortcutLabel.font = .monospacedSystemFont(ofSize: 12, weight: .medium)
        let shortcutRow = NSStackView(views: [keyboard, shortcutTitle, shortcutLabel])
        shortcutRow.orientation = .horizontal; shortcutRow.alignment = .centerY; shortcutRow.spacing = 10
        shortcutRow.heightAnchor.constraint(equalToConstant: 32).isActive = true
        keyboard.widthAnchor.constraint(equalToConstant: 18).isActive = true

        let open = NSButton(title: "Open Shortcut", target: self, action: #selector(openApp))
        open.isBordered = false; open.wantsLayer = true
        open.layer?.backgroundColor = NSColor(calibratedRed: 0.376, green: 0.361, blue: 0.91, alpha: 1).cgColor
        open.layer?.cornerRadius = 12
        open.contentTintColor = .white
        open.font = .systemFont(ofSize: 15, weight: .semibold)
        open.heightAnchor.constraint(equalToConstant: 44).isActive = true
        issueLabel.font = .systemFont(ofSize: 12)
        issueLabel.textColor = .secondaryLabelColor
        issueLabel.isHidden = true
        let stack = NSStackView(views: [header, appRow, modes, issueLabel, shortcutRow, open])
        stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 16
        stack.detachesHiddenViews = true
        stack.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 24),
            stack.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -24),
            stack.topAnchor.constraint(equalTo: root.topAnchor, constant: 20),
            stack.bottomAnchor.constraint(lessThanOrEqualTo: root.bottomAnchor, constant: -20),
            header.widthAnchor.constraint(equalTo: stack.widthAnchor),
            modes.widthAnchor.constraint(equalTo: stack.widthAnchor),
            open.widthAnchor.constraint(equalTo: stack.widthAnchor),
            issueLabel.widthAnchor.constraint(equalTo: stack.widthAnchor),
        ])
        view = root
        preferredContentSize = NSSize(width: 480, height: 320)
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
        preferredContentSize = NSSize(width: 480, height: issue == nil ? 320 : 352)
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
        panel.title = "Shortcut modes"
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
        let width = min(size.width, bounds.width - 16)
        let height = min(size.height, bounds.height - 16)
        let frame = NSRect(x: min(max(bounds.minX + 8, anchor.maxX - width), bounds.maxX - width - 8),
                           y: max(bounds.minY + 8, anchor.minY - height - 8), width: width, height: height)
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
