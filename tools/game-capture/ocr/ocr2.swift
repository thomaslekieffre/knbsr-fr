import Foundation
import Vision
import AppKit
// usage: ocr <image>... ; prints JSON {path: [{text,x,y,w,h}]} (coords in pixels, origin top-left)
var out: [String: [[String: Any]]] = [:]
for path in CommandLine.arguments.dropFirst(2) {
    guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let W = Double(cg.width), H = Double(cg.height)
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = true; req.recognitionLanguages = CommandLine.arguments[1].split(separator: ",").map(String.init)
    try? VNImageRequestHandler(cgImage: cg).perform([req])
    var items: [[String: Any]] = []
    for o in (req.results ?? []) {
        guard let c = o.topCandidates(1).first else { continue }
        let b = o.boundingBox
        items.append(["text": c.string, "x": Int(b.minX*W), "y": Int((1-b.maxY)*H), "w": Int(b.width*W), "h": Int(b.height*H)])
    }
    out[path] = items
}
let d = try! JSONSerialization.data(withJSONObject: out, options: [])
print(String(data: d, encoding: .utf8)!)
