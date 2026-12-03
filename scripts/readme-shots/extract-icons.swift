// Renders the app icons used by the README screenshot scenes to PNG (256x256) in .icons/.
// Run: swift scripts/readme-shots/extract-icons.swift
import AppKit

let side = 256
let fm = FileManager.default
let outDir = URL(fileURLWithPath: fm.currentDirectoryPath)
    .appendingPathComponent("scripts/readme-shots/.icons", isDirectory: true)
try? fm.createDirectory(at: outDir, withIntermediateDirectories: true)

let apps: [(name: String, path: String)] = [
    ("claude", "/Applications/Claude.app"),
    ("opencode", "/Applications/OpenCode.app"),
    ("finder", "/System/Library/CoreServices/Finder.app"),
    // /Applications/Safari.app is an alias on recent macOS (its icon gets an arrow badge); use the real bundle.
    ("safari", "/System/Cryptexes/App/System/Applications/Safari.app"),
    ("messages", "/System/Applications/Messages.app"),
    ("mail", "/System/Applications/Mail.app"),
    ("calendar", "/System/Applications/Calendar.app"),
    ("notes", "/System/Applications/Notes.app"),
    ("music", "/System/Applications/Music.app"),
    ("settings", "/System/Applications/System Settings.app"),
]

func writePng(_ image: NSImage, to url: URL) -> Bool {
    guard let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: side, pixelsHigh: side, bitsPerSample: 8,
        samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
        bytesPerRow: 0, bitsPerPixel: 0)
    else { return false }
    rep.size = NSSize(width: side, height: side)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    NSColor.clear.set()
    NSRect(x: 0, y: 0, width: side, height: side).fill()
    image.draw(in: NSRect(x: 0, y: 0, width: side, height: side), from: .zero, operation: .sourceOver, fraction: 1)
    NSGraphicsContext.restoreGraphicsState()
    guard let data = rep.representation(using: .png, properties: [:]) else { return false }
    do { try data.write(to: url) } catch { return false }
    return true
}

var failed = false
for app in apps {
    guard fm.fileExists(atPath: app.path) else {
        FileHandle.standardError.write("missing: \(app.path)\n".data(using: .utf8)!)
        failed = true
        continue
    }
    let icon = NSWorkspace.shared.icon(forFile: app.path)
    icon.size = NSSize(width: side, height: side)
    let ok = writePng(icon, to: outDir.appendingPathComponent("\(app.name).png"))
    print("\(ok ? "ok     " : "FAILED ") \(app.name)")
    if !ok { failed = true }
}

// Trash: the Dock's own artwork (optional; skipped when the file is not there).
let dockRes = "/System/Library/CoreServices/Dock.app/Contents/Resources"
for file in ["trashempty2@2x.png", "trashempty@2x.png", "trashempty.png"] {
    if let image = NSImage(contentsOfFile: "\(dockRes)/\(file)") {
        let ok = writePng(image, to: outDir.appendingPathComponent("trash.png"))
        print("\(ok ? "ok     " : "FAILED ") trash (\(file))")
        break
    }
}

exit(failed ? 1 : 0)
