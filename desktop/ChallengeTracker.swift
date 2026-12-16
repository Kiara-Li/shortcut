import CoreGraphics
import Foundation

/// A released hidden challenge: its steps advance only on real input in the target app.
/// "alt-drag" is an Option-held mouse drag; every other step is a shortcut such as "Cmd+D".
/// Steps must happen in order; a shortcut pressed before the drag does not count.
struct ChallengeTracker {
    enum Step: Equatable { case altDrag, key(ShortcutStep) }
    private(set) var key: String?
    private(set) var steps: [Step] = []
    private(set) var completed = 0
    var isActive: Bool { key != nil }
    var isDone: Bool { !steps.isEmpty && completed >= steps.count }

    static func parse(_ text: String) -> Step? {
        text == "alt-drag" ? .altDrag : ShortcutStep.parse(text).map(Step.key)
    }

    mutating func start(key: String, detect: [String]) -> Bool {
        let parsed = detect.compactMap(Self.parse)
        guard !parsed.isEmpty, parsed.count == detect.count else { stop(); return false }
        self.key = key; steps = parsed; completed = 0
        return true
    }

    mutating func stop() { key = nil; steps = []; completed = 0 }

    /// Returns true when this drag finished the current step.
    mutating func observeDrag(flags: CGEventFlags) -> Bool {
        guard isActive, !isDone, steps[completed] == .altDrag, flags.contains(.maskAlternate) else { return false }
        completed += 1
        return true
    }

    /// Returns true when this key press finished the current step. Repeats never count.
    mutating func observeKey(_ step: ShortcutStep, repeated: Bool) -> Bool {
        guard isActive, !isDone, !repeated, steps[completed] == .key(step) else { return false }
        completed += 1
        return true
    }
}
