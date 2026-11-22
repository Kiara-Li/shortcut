import AppKit
import Foundation

// The glass app tile already includes its outer transparent inset. The menu
// bar keeps the original silhouette, with a separate 10% transparent inset.
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
guard let appArtwork = NSImage(contentsOf: root.appendingPathComponent("src/assets/crosskey-glass.png")),
      let menuArtwork = NSImage(contentsOf: root.appendingPathComponent("src/assets/crosskey.png")) else {
    fatalError("Missing Crosskey artwork")
}
let manager = FileManager.default
let iconset = manager.temporaryDirectory.appendingPathComponent("Crosskey-\(UUID().uuidString).iconset")
try manager.createDirectory(at: iconset, withIntermediateDirectories: true)
defer { try? manager.removeItem(at: iconset) }

func export(_ size: Int, to url: URL, source: NSImage? = nil, scale: CGFloat = 1) throws {
    let source = source ?? appArtwork
    guard let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
        let context = NSGraphicsContext(bitmapImageRep: bitmap) else { fatalError("Cannot allocate icon") }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    context.imageInterpolation = .high
    let canvas = NSRect(x: 0, y: 0, width: size, height: size)
    NSColor.clear.setFill()
    canvas.fill(using: .copy)
    let side = CGFloat(size) * scale
    let ratio = min(side / source.size.width, side / source.size.height)
    let imageSize = NSSize(width: source.size.width * ratio, height: source.size.height * ratio)
    source.draw(in: NSRect(x: (CGFloat(size) - imageSize.width) / 2,
        y: (CGFloat(size) - imageSize.height) / 2, width: imageSize.width, height: imageSize.height),
        from: .zero, operation: .sourceOver, fraction: 1)
    NSGraphicsContext.restoreGraphicsState()
    guard let data = bitmap.representation(using: .png, properties: [:]) else { fatalError("Cannot encode icon") }
    try data.write(to: url)
}
for (size, name) in [(32, "crosskey-icon-32.png"),
                     (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")] {
    try export(size, to: root.appendingPathComponent("public/\(name)"))
}
try export(64, to: root.appendingPathComponent("public/crosskey-menu.png"), source: menuArtwork, scale: 0.8)
try export(128, to: root.appendingPathComponent("src/assets/crosskey-glass-ui.png"))
// ICNS is a big-endian container of typed image representations. Keeping the
// PNG payloads avoids depending on iconutil's host-specific encoder.
func lengthBytes(_ value: Int) -> Data {
    var number = UInt32(value).bigEndian
    return withUnsafeBytes(of: &number) { Data($0) }
}
var representations = Data()
for (tag, pixels) in [("icp4", 16), ("ic11", 32), ("icp5", 32), ("ic12", 64),
                       ("ic07", 128), ("ic13", 256), ("ic08", 256), ("ic14", 512),
                       ("ic09", 512), ("ic10", 1024)] {
    let file = iconset.appendingPathComponent("\(tag).png")
    try export(pixels, to: file)
    let png = try Data(contentsOf: file)
    representations.append(Data(tag.utf8))
    representations.append(lengthBytes(png.count + 8))
    representations.append(png)
}
var nativeIcon = Data("icns".utf8)
nativeIcon.append(lengthBytes(representations.count + 8))
nativeIcon.append(representations)
try nativeIcon.write(to: root.appendingPathComponent("desktop/Resources/Crosskey.icns"))
print("Exported Crosskey web and native icons with transparent margins.")
