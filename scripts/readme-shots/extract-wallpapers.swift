// Extracts the macOS Sonoma default wallpapers (light = image 0, dark = image 1) to JPEG in .wallpapers/.
// Run: swift scripts/readme-shots/extract-wallpapers.swift  (skips work when both outputs exist)
import Foundation
import ImageIO
import UniformTypeIdentifiers

let fm = FileManager.default
let outDir = URL(fileURLWithPath: fm.currentDirectoryPath).appendingPathComponent("scripts/readme-shots/.wallpapers", isDirectory: true)
try? fm.createDirectory(at: outDir, withIntermediateDirectories: true)

let targets = [("mac-light.jpg", 0), ("mac-dark.jpg", 1)]
if targets.allSatisfy({ fm.fileExists(atPath: outDir.appendingPathComponent($0.0).path) }) {
    print("wallpapers already extracted")
    exit(0)
}

guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: "/System/Library/Desktop Pictures/Sonoma.heic") as CFURL, nil) else {
    FileHandle.standardError.write("cannot read Sonoma.heic\n".data(using: .utf8)!)
    exit(1)
}
let opts: [CFString: Any] = [
    kCGImageSourceCreateThumbnailFromImageAlways: true,
    kCGImageSourceThumbnailMaxPixelSize: 3200,
    kCGImageSourceCreateThumbnailWithTransform: true,
]
for (name, index) in targets {
    guard let img = CGImageSourceCreateThumbnailAtIndex(src, index, opts as CFDictionary),
          let dest = CGImageDestinationCreateWithURL(outDir.appendingPathComponent(name) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)
    else {
        FileHandle.standardError.write("failed: \(name)\n".data(using: .utf8)!)
        exit(1)
    }
    CGImageDestinationAddImage(dest, img, [kCGImageDestinationLossyCompressionQuality: 0.9] as CFDictionary)
    print(CGImageDestinationFinalize(dest) ? "ok     \(name)" : "FAILED \(name)")
}
