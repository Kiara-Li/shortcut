import AppKit

/// Standard glass keeps some backdrop color while softening distracting detail.
private func makeModeGlassSurface() -> (content: NSView, surface: NSView) {
    let frame = NSRect(x: 0, y: 0, width: 288, height: 256)
    let content = NSView(frame: frame)
    content.autoresizingMask = [.width, .height]
    content.wantsLayer = true
    // A mostly white tint keeps dark windows behind the panel from showing through as a dark band.
    // It is clipped to the same 16pt corners: an unclipped tint made the window shadow square.
    content.layer?.backgroundColor = NSColor(white: 0.98, alpha: 0.72).cgColor
    content.layer?.cornerRadius = 16
    content.layer?.cornerCurve = .continuous
    content.layer?.masksToBounds = true
    // Public macOS 26 API, looked up at runtime for the older build SDK.
    // Regular glass balances translucency and legibility; clear is too thin.
    if #available(macOS 26.0, *), let glassClass = NSClassFromString("NSGlassEffectView") as? NSView.Type {
        let glass = glassClass.init(frame: frame)
        if ["setStyle:", "setCornerRadius:", "setContentView:"].allSatisfy({ glass.responds(to: NSSelectorFromString($0)) }) {
            glass.setValue(NSNumber(value: 0), forKey: "style")
            glass.setValue(NSNumber(value: 16), forKey: "cornerRadius")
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
    surface.layer?.cornerRadius = 16
    surface.layer?.masksToBounds = true
    surface.addSubview(content)
    return (content, surface)
}

/// Native button behavior and accessibility, with the approved enabled-state accent.
private final class ModeSwitch: NSButton {
    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        setButtonType(.switch); isBordered = false; title = ""
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }
    override var intrinsicContentSize: NSSize { NSSize(width: 36, height: 22) }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func draw(_ dirtyRect: NSRect) {
        let enabled = state == .on
        let track = NSBezierPath(roundedRect: bounds.insetBy(dx: 0.5, dy: 1.5), xRadius: 10, yRadius: 10)
        (enabled ? NSColor(calibratedRed: 0.78, green: 0.83, blue: 0.13, alpha: 1) : NSColor(white: 0.82, alpha: 1)).setFill()
        track.fill()
        NSColor(white: 0.3, alpha: 0.18).setStroke(); track.lineWidth = 1; track.stroke()
        NSColor.white.setFill()
        NSBezierPath(ovalIn: NSRect(x: enabled ? bounds.width - 19 : 2, y: (bounds.height - 17) / 2, width: 17, height: 17)).fill()
        if cell?.showsFirstResponder == true {
            NSColor.keyboardFocusIndicatorColor.setStroke()
            let ring = NSBezierPath(roundedRect: bounds.insetBy(dx: 0.5, dy: 0.5), xRadius: 11, yRadius: 11)
            ring.lineWidth = 2; ring.stroke()
        }
    }
}

private final class ModeChoice: NSButton {
    init(_ label: String) {
        super.init(frame: .zero)
        title = label
        setButtonType(.pushOnPushOff)
        isBordered = false
        font = .systemFont(ofSize: 13, weight: .semibold)
        contentTintColor = NSColor(calibratedRed: 0.19, green: 0.20, blue: 0.25, alpha: 1)
        wantsLayer = true
        layer?.cornerRadius = 12
        setAccessibilityRole(.radioButton)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    func select(_ selected: Bool) {
        state = selected ? .on : .off
        layer?.backgroundColor = (selected
            ? NSColor(calibratedRed: 0.914, green: 0.871, blue: 0.969, alpha: 0.88)
            : NSColor(white: 1, alpha: 0.18)).cgColor
        layer?.borderColor = (selected
            ? NSColor(calibratedRed: 0.70, green: 0.60, blue: 0.84, alpha: 1)
            : NSColor(white: 0.65, alpha: 0.55)).cgColor
        layer?.borderWidth = selected ? 2 : 1
        setAccessibilityValue(selected ? "Selected" : "Not selected")
    }
}

private final class ModeAppPicker: NSPopUpButton {
    // AppKit's default alignment insets extend popup frames outside the shared grid.
    override var alignmentRectInsets: NSEdgeInsets { NSEdgeInsetsZero }
}

private final class ModePickerChevron: NSImageView {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}

/// Compact menu controls; the underlying modes/preferences remain unchanged.
final class ModePopoverController: NSViewController {
    private let modeSwitch = ModeSwitch()
    private let targetPicker = ModeAppPicker(frame: .zero, pullsDown: false)
    private let shortcutLabel = NSTextField(labelWithString: "")
    private let issueLabel = NSTextField(wrappingLabelWithString: "")
    private let learnButton = ModeChoice("Learning")
    private let remapButton = ModeChoice("Remapping")
    private let onToggle: (Bool) -> Void
    private let onSelect: (InteractionMode) -> Void
    private let onOpen: () -> Void
    private let onTarget: (String) -> Void

    init(onToggle: @escaping (Bool) -> Void, onSelect: @escaping (InteractionMode) -> Void,
         onOpen: @escaping () -> Void, onTarget: @escaping (String) -> Void) {
        self.onToggle = onToggle; self.onSelect = onSelect; self.onOpen = onOpen; self.onTarget = onTarget
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }

    override func loadView() {
        let (root, surface) = makeModeGlassSurface()
        let title = NSTextField(labelWithString: "Crosskey")
        title.font = .systemFont(ofSize: 18, weight: .semibold)
        modeSwitch.target = self; modeSwitch.action = #selector(changed)
        modeSwitch.setAccessibilityLabel("Crosskey shortcuts")
        modeSwitch.controlSize = .small
        let settings = NSButton(image: NSImage(systemSymbolName: "slider.horizontal.3", accessibilityDescription: nil)!, target: self, action: #selector(openApp))
        settings.isBordered = false
        settings.contentTintColor = .secondaryLabelColor
        settings.setAccessibilityLabel("Open Crosskey settings")
        settings.toolTip = "Settings"
        let spacer = NSView()
        spacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        let header = NSStackView(views: [title, spacer, modeSwitch, settings])
        header.orientation = .horizontal; header.alignment = .centerY
        header.spacing = 8
        settings.widthAnchor.constraint(equalToConstant: 24).isActive = true
        settings.heightAnchor.constraint(equalToConstant: 24).isActive = true

        // Only offer catalog pairs the existing remapping engine actually supports.
        let sourcePicker = ModeAppPicker(frame: .zero, pullsDown: false)
        sourcePicker.addItem(withTitle: "Figma")
        sourcePicker.setAccessibilityLabel("From: source shortcuts")
        targetPicker.addItem(withTitle: "Illustrator"); targetPicker.lastItem?.representedObject = "illustrator"
        targetPicker.addItem(withTitle: "Photoshop"); targetPicker.lastItem?.representedObject = "photoshop"
        targetPicker.setAccessibilityLabel("To: app you’re using")
        targetPicker.target = self; targetPicker.action = #selector(selectedTarget)
        func field(_ name: String, picker: NSPopUpButton) -> NSView {
            let label = NSTextField(labelWithString: name)
            label.font = .systemFont(ofSize: 11)
            label.textColor = .secondaryLabelColor
            picker.font = .systemFont(ofSize: 13)
            (picker.cell as? NSPopUpButtonCell)?.arrowPosition = .noArrow
            picker.isBordered = false; picker.wantsLayer = true
            picker.layer?.cornerRadius = 9
            picker.layer?.backgroundColor = NSColor(white: 1, alpha: 0.55).cgColor
            picker.layer?.borderColor = NSColor(white: 0.65, alpha: 0.55).cgColor
            picker.layer?.borderWidth = 1
            let field = NSView()
            label.translatesAutoresizingMaskIntoConstraints = false
            picker.translatesAutoresizingMaskIntoConstraints = false
            field.addSubview(label); field.addSubview(picker)
            let chevron = ModePickerChevron(image: NSImage(systemSymbolName: "chevron.down", accessibilityDescription: nil)!)
            chevron.contentTintColor = .secondaryLabelColor
            chevron.setAccessibilityElement(false)
            chevron.translatesAutoresizingMaskIntoConstraints = false
            field.addSubview(chevron)
            NSLayoutConstraint.activate([
                label.leadingAnchor.constraint(equalTo: field.leadingAnchor, constant: 10),
                label.topAnchor.constraint(equalTo: field.topAnchor),
                label.heightAnchor.constraint(equalToConstant: 16),
                picker.leadingAnchor.constraint(equalTo: field.leadingAnchor),
                picker.trailingAnchor.constraint(equalTo: field.trailingAnchor),
                picker.topAnchor.constraint(equalTo: label.bottomAnchor, constant: 6),
                picker.heightAnchor.constraint(equalToConstant: 38),
                picker.bottomAnchor.constraint(equalTo: field.bottomAnchor),
                chevron.trailingAnchor.constraint(equalTo: picker.trailingAnchor, constant: -10),
                chevron.centerYAnchor.constraint(equalTo: picker.centerYAnchor),
                chevron.widthAnchor.constraint(equalToConstant: 10),
                chevron.heightAnchor.constraint(equalToConstant: 10),
            ])
            return field
        }
        let route = NSStackView(views: [field("From", picker: sourcePicker), field("To", picker: targetPicker)])
        route.orientation = .horizontal; route.distribution = .fillEqually; route.spacing = 12
        let conversion = NSImageView(image: NSImage(systemSymbolName: "arrow.right", accessibilityDescription: nil)!)
        conversion.contentTintColor = NSColor(calibratedRed: 0.58, green: 0.46, blue: 0.70, alpha: 1)
        conversion.translatesAutoresizingMaskIntoConstraints = false
        route.addSubview(conversion)
        NSLayoutConstraint.activate([
            conversion.centerXAnchor.constraint(equalTo: route.centerXAnchor),
            conversion.topAnchor.constraint(equalTo: route.topAnchor),
            conversion.widthAnchor.constraint(equalToConstant: 12),
            conversion.heightAnchor.constraint(equalToConstant: 16),
        ])

        learnButton.target = self; learnButton.action = #selector(selectedMode(_:)); learnButton.tag = 0
        remapButton.target = self; remapButton.action = #selector(selectedMode(_:)); remapButton.tag = 1
        let modes = NSStackView(views: [learnButton, remapButton])
        modes.orientation = .horizontal; modes.distribution = .fillEqually; modes.spacing = 12
        modes.heightAnchor.constraint(equalToConstant: 64).isActive = true
        learnButton.heightAnchor.constraint(equalToConstant: 64).isActive = true
        remapButton.heightAnchor.constraint(equalToConstant: 64).isActive = true

        let keyboard = NSImageView(image: NSImage(systemSymbolName: "keyboard", accessibilityDescription: nil)!)
        keyboard.contentTintColor = .secondaryLabelColor
        let shortcutTitle = NSTextField(labelWithString: "Turn on / off")
        shortcutTitle.font = .systemFont(ofSize: 11)
        shortcutTitle.textColor = .secondaryLabelColor
        shortcutLabel.font = .monospacedSystemFont(ofSize: 11, weight: .medium)
        let shortcutSpace = NSView()
        shortcutSpace.setContentHuggingPriority(.defaultLow, for: .horizontal)
        let shortcutRow = NSStackView(views: [keyboard, shortcutTitle, shortcutSpace, shortcutLabel])
        shortcutRow.orientation = .horizontal; shortcutRow.alignment = .centerY; shortcutRow.spacing = 8
        shortcutRow.heightAnchor.constraint(equalToConstant: 24).isActive = true
        keyboard.widthAnchor.constraint(equalToConstant: 18).isActive = true

        let divider = NSBox(); divider.boxType = .separator
        issueLabel.font = .systemFont(ofSize: 12)
        issueLabel.textColor = .secondaryLabelColor
        issueLabel.isHidden = true
        let stack = NSStackView(views: [header, route, modes, issueLabel, divider, shortcutRow])
        stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 12
        stack.setCustomSpacing(16, after: header)
        stack.setCustomSpacing(16, after: modes)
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
            route.widthAnchor.constraint(equalTo: stack.widthAnchor),
            divider.widthAnchor.constraint(equalTo: stack.widthAnchor),
            shortcutRow.widthAnchor.constraint(equalTo: stack.widthAnchor),
            issueLabel.widthAnchor.constraint(equalTo: stack.widthAnchor),
        ])
        view = surface
        preferredContentSize = NSSize(width: 288, height: 264)
    }

    func update(enabled: Bool, mode: InteractionMode, active: Bool, target: String, permission: Bool,
                protected: Bool, paused: Bool, shortcut: String, error: String?) {
        _ = view
        modeSwitch.state = enabled ? .on : .off
        modeSwitch.needsDisplay = true
        modeSwitch.setAccessibilityValue(enabled ? "On" : "Off")
        learnButton.select(mode == .learn); remapButton.select(mode == .remap)
        targetPicker.selectItem(withTitle: target)
        shortcutLabel.stringValue = shortcut
        shortcutLabel.setAccessibilityLabel("Turn on or off shortcut: " + (shortcut == "⌘ ×3" ? "press Command three times" : shortcut))
        let issue = error ?? (enabled && !permission ? "Accessibility access needed" : paused ? "Listening paused" : nil)
        issueLabel.stringValue = issue ?? ""
        issueLabel.isHidden = issue == nil
        preferredContentSize = NSSize(width: 288, height: issue == nil ? 264 : 296)
    }
    @objc private func changed() { onToggle(modeSwitch.state == .on) }
    @objc private func selectedMode(_ sender: NSButton) { onSelect(sender.tag == 0 ? .learn : .remap) }
    /// Left / right arrow keys move between the two side-by-side mode choices.
    func selectMode(_ mode: InteractionMode) { onSelect(mode) }
    @objc private func selectedTarget() {
        if let target = targetPicker.selectedItem?.representedObject as? String { onTarget(target) }
    }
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
    private var menuObservers: [NSObjectProtocol] = []
    private var trackingMenu = false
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
        panel.invalidateShadow()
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
        // Recompute the shadow from the rounded content once it has drawn.
        DispatchQueue.main.async { [weak self] in self?.panel.invalidateShadow() }
        // A native picker extends beyond the panel; let it finish selection before dismissing.
        menuObservers = [
            NotificationCenter.default.addObserver(forName: NSMenu.didBeginTrackingNotification, object: nil, queue: .main) { [weak self] _ in self?.trackingMenu = true },
            NotificationCenter.default.addObserver(forName: NSMenu.didEndTrackingNotification, object: nil, queue: .main) { [weak self] _ in self?.trackingMenu = false },
        ]
        globalClickMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] _ in
            guard let self = self, !self.trackingMenu, !self.panel.frame.contains(NSEvent.mouseLocation),
                  !self.anchorFrame.contains(NSEvent.mouseLocation) else { return }
            self.performClose(nil)
        }
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .keyDown]) { [weak self] event in
            guard let self = self else { return event }
            if self.trackingMenu { return event }
            if event.type == .keyDown, event.keyCode == 53 { self.performClose(nil); return nil }
            if event.type == .keyDown, event.window === self.panel, event.keyCode == 123 || event.keyCode == 124,
               event.modifierFlags.intersection([.command, .option, .control, .shift]).isEmpty,
               let controller = self.contentViewController as? ModePopoverController {
                controller.selectMode(event.keyCode == 123 ? .learn : .remap); return nil
            }
            if event.window === self.panel { return event }
            if event.type != .keyDown && !self.panel.frame.contains(NSEvent.mouseLocation) && !self.anchorFrame.contains(NSEvent.mouseLocation) { self.performClose(nil) }
            return event
        }
        resignObserver = NotificationCenter.default.addObserver(forName: NSApplication.didResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self = self, !self.trackingMenu else { return }
            self.performClose(nil)
        }
    }
    func performClose(_ sender: Any?) {
        panel.orderOut(nil)
        if let monitor = globalClickMonitor { NSEvent.removeMonitor(monitor) }
        if let monitor = localMonitor { NSEvent.removeMonitor(monitor) }
        if let observer = resignObserver { NotificationCenter.default.removeObserver(observer) }
        menuObservers.forEach { NotificationCenter.default.removeObserver($0) }
        menuObservers = []; trackingMenu = false
        globalClickMonitor = nil; localMonitor = nil; resignObserver = nil
    }
}
