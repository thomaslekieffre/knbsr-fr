import Foundation
import Vision
import CoreImage
import AppKit
// usage: cutout <in.png> <out.png>  — isole le sujet (fond transparent) avec Vision, 100 % local.
let args = CommandLine.arguments
guard args.count >= 3, let img = NSImage(contentsOfFile: args[1]), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { FileHandle.standardError.write("entrée illisible\n".data(using: .utf8)!); exit(2) }
let handler = VNImageRequestHandler(cgImage: cg)
let req = VNGenerateForegroundInstanceMaskRequest()
do { try handler.perform([req]) } catch { FileHandle.standardError.write("échec Vision: \(error)\n".data(using: .utf8)!); exit(3) }
guard let obs = req.results?.first, !obs.allInstances.isEmpty else { FileHandle.standardError.write("aucun sujet\n".data(using: .utf8)!); exit(4) }
do {
    let buf = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: handler, croppedToInstancesExtent: false)
    let ci = CIImage(cvPixelBuffer: buf)
    let ctx = CIContext()
    guard let out = ctx.createCGImage(ci, from: ci.extent) else { exit(5) }
    let rep = NSBitmapImageRep(cgImage: out)
    try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
    print("ok \(obs.allInstances.count) instance(s)")
} catch { FileHandle.standardError.write("échec masque: \(error)\n".data(using: .utf8)!); exit(6) }
