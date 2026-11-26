import Foundation
import Vision
import CoreImage
import AppKit
// usage: cutout2 <in.png> <outHero.png> <outPortrait.png> <cropX> <cropY> <cropW> <cropH> [rects "x,y,w,h;..." (texte à effacer, repère de l'image entière)]
// Isole le joueur (fond transparent) avec Vision (local), retire les fragments d'interface détachés, rogne au sujet,
// puis produit aussi un portrait « buste » (288x370 @1.5x).
func die(_ m: String, _ c: Int32) -> Never { FileHandle.standardError.write((m + "\n").data(using: .utf8)!); exit(c) }
let a = CommandLine.arguments
guard a.count >= 8, let img = NSImage(contentsOfFile: a[1]), let full = img.cgImage(forProposedRect: nil, context: nil, hints: nil),
      let cx = Int(a[4]), let cy = Int(a[5]), let cw = Int(a[6]), let ch = Int(a[7]),
      let cg = full.cropping(to: CGRect(x: cx, y: cy, width: cw, height: ch)) else { die("arguments/entrée invalides", 2) }
let handler = VNImageRequestHandler(cgImage: cg)
let req = VNGenerateForegroundInstanceMaskRequest()
do { try handler.perform([req]) } catch { die("Vision: \(error)", 3) }
guard let obs = req.results?.first, !obs.allInstances.isEmpty else { die("aucun sujet", 4) }
let buf: CVPixelBuffer
do { buf = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: handler, croppedToInstancesExtent: false) } catch { die("masque: \(error)", 5) }
let ci = CIImage(cvPixelBuffer: buf)
guard let masked = CIContext().createCGImage(ci, from: ci.extent) else { die("rendu", 6) }
let W = masked.width, H = masked.height
var px = [UInt8](repeating: 0, count: W * H * 4)
let cs = CGColorSpaceCreateDeviceRGB()
let ctx = CGContext(data: &px, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.draw(masked, in: CGRect(x: 0, y: 0, width: W, height: H))
// efface les rectangles de texte (interface posée sur l'art)
if a.count >= 9 {
    for r in a[8].split(separator: ";") {
        let v = r.split(separator: ",").compactMap { Int($0) }
        if v.count == 4 {
            let x0 = max(0, v[0] - cx - 8), y0 = max(0, v[1] - cy - 8), x1 = min(W, v[0] - cx + v[2] + 8), y1 = min(H, v[1] - cy + v[3] + 8)
            if x1 > x0 && y1 > y0 { for y in y0..<y1 { for x in x0..<x1 {
                let o = (y * W + x) * 4
                let r = Int(px[o]), g = Int(px[o+1]), b = Int(px[o+2])
                let luma = (r * 3 + g * 6 + b) / 10
                if luma < 135 { px[o] = 0; px[o+1] = 0; px[o+2] = 0; px[o+3] = 0 }   // seulement les pixels sombres (le texte), pas la peau
            } } }
        }
    }
}
// zones à effacer entièrement (interface connue : bandeau d'annonce, bandeau de skins, aperçu vidéo)
if a.count >= 10 {
    for r in a[9].split(separator: ";") {
        let v = r.split(separator: ",").compactMap { Int($0) }
        if v.count == 4 {
            let x0 = max(0, v[0] - cx), y0 = max(0, v[1] - cy), x1 = min(W, v[0] - cx + v[2]), y1 = min(H, v[1] - cy + v[3])
            if x1 > x0 && y1 > y0 { for y in y0..<y1 { for x in x0..<x1 { let o = (y * W + x) * 4; px[o] = 0; px[o+1] = 0; px[o+2] = 0; px[o+3] = 0 } } }
        }
    }
}
// ouverture morphologique (rayon R) : coupe les ponts fins qui rattachent des éléments de décor au joueur
let R = 4
var emask = [UInt8](repeating: 0, count: W * H)
do {
    // intégrale du masque (bords = plein, pour ne pas ronger le joueur coupé par le bord du cadre)
    let iw = W + 1
    var integ = [Int32](repeating: 0, count: (W + 1) * (H + 1))
    for y in 0..<H { var row: Int32 = 0; for x in 0..<W { row += px[(y * W + x) * 4 + 3] > 40 ? 1 : 0; integ[(y + 1) * iw + (x + 1)] = integ[y * iw + (x + 1)] + row } }
    func sum(_ x0: Int, _ y0: Int, _ x1: Int, _ y1: Int) -> Int32 { integ[(y1 + 1) * iw + (x1 + 1)] - integ[y0 * iw + (x1 + 1)] - integ[(y1 + 1) * iw + x0] + integ[y0 * iw + x0] }
    for y in 0..<H { for x in 0..<W {
        let x0 = x - R, y0 = y - R, x1 = x + R, y1 = y + R
        // fenêtre pleine ? (les parties hors image comptent comme pleines)
        let cx0 = max(0, x0), cy0 = max(0, y0), cx1 = min(W - 1, x1), cy1 = min(H - 1, y1)
        let full = Int32((cx1 - cx0 + 1) * (cy1 - cy0 + 1))
        if sum(cx0, cy0, cx1, cy1) == full { emask[y * W + x] = 1 }
    } }
}
// composantes connexes sur une grille /4
let gs = 4, gw = (W + gs - 1) / gs, gh = (H + gs - 1) / gs
var label = [Int32](repeating: -1, count: gw * gh)
func on(_ gx: Int, _ gy: Int) -> Bool {
    var n = 0
    for dy in 0..<gs { for dx in 0..<gs { let x = gx * gs + dx, y = gy * gs + dy; if x < W && y < H && emask[y * W + x] == 1 { n += 1 } } }
    return n >= 4
}
var areas: [Int] = []
for gy in 0..<gh { for gx in 0..<gw {
    let i = gy * gw + gx
    if label[i] != -1 || !on(gx, gy) { continue }
    let id = Int32(areas.count); var stack = [(gx, gy)]; label[i] = id; var area = 0
    while let (x, y) = stack.popLast() {
        area += 1
        for (nx, ny) in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)] where nx >= 0 && ny >= 0 && nx < gw && ny < gh {
            let j = ny * gw + nx
            if label[j] == -1 && on(nx, ny) { label[j] = id; stack.append((nx, ny)) }
        }
    }
    areas.append(area)
} }
guard let biggest = areas.max() else { die("sujet vide", 7) }
var keep = Set<Int32>()
for (k, v) in areas.enumerated() where Double(v) >= 0.12 * Double(biggest) { keep.insert(Int32(k)) }
var minX = W, minY = H, maxX = 0, maxY = 0
var keptE = [UInt8](repeating: 0, count: W * H)
for y in 0..<H { for x in 0..<W where emask[y * W + x] == 1 {
    let l = label[(y / gs) * gw + (x / gs)]
    if l != -1 && keep.contains(l) { keptE[y * W + x] = 1 }
} }
var integK = [Int32](repeating: 0, count: (W + 1) * (H + 1))
do {
    let iw = W + 1
    for y in 0..<H { var row: Int32 = 0; for x in 0..<W { row += Int32(keptE[y * W + x]); integK[(y + 1) * iw + (x + 1)] = integK[y * iw + (x + 1)] + row } }
}
func nearKept(_ x: Int, _ y: Int) -> Bool {
    let iw = W + 1
    let x0 = max(0, x - R - 1), y0 = max(0, y - R - 1), x1 = min(W - 1, x + R + 1), y1 = min(H - 1, y + R + 1)
    return integK[(y1 + 1) * iw + (x1 + 1)] - integK[y0 * iw + (x1 + 1)] - integK[(y1 + 1) * iw + x0] + integK[y0 * iw + x0] > 0
}
for y in 0..<H { for x in 0..<W {
    let o = (y * W + x) * 4
    if px[o + 3] <= 40 || !nearKept(x, y) { px[o] = 0; px[o+1] = 0; px[o+2] = 0; px[o+3] = 0; continue }
    if px[o + 3] > 8 { minX = min(minX, x); minY = min(minY, y); maxX = max(maxX, x); maxY = max(maxY, y) }
} }
// érosion de 2 px : retire la frange de couleur du fond autour du contour
do {
    let src = px
    for y in 2..<(H - 2) { for x in 2..<(W - 2) {
        let o = (y * W + x) * 4
        if src[o + 3] == 0 { continue }
        var edge = false
        for dy in -2...2 { for dx in -2...2 { if src[((y + dy) * W + (x + dx)) * 4 + 3] < 40 { edge = true } } }
        if edge { px[o] = 0; px[o+1] = 0; px[o+2] = 0; px[o+3] = 0 }
    } }
}
guard maxX > minX, maxY > minY else { die("rognage impossible", 8) }
let pad = 4
let bx = max(0, minX - pad), by = max(0, minY - pad), bw = min(W - bx, maxX - minX + 2 * pad), bh = min(H - by, maxY - minY + 2 * pad)
// zones à effacer après rognage (repère de l'image rognée) : décor accroché au joueur
if a.count >= 11 {
    for r in a[10].split(separator: ";") {
        let v = r.split(separator: ",").compactMap { Int($0) }
        if v.count == 4 {
            let x0 = max(0, bx + v[0]), y0 = max(0, by + v[1]), x1 = min(W, bx + v[0] + v[2]), y1 = min(H, by + v[1] + v[3])
            if x1 > x0 && y1 > y0 { for y in y0..<y1 { for x in x0..<x1 { let o = (y * W + x) * 4; px[o] = 0; px[o+1] = 0; px[o+2] = 0; px[o+3] = 0 } } }
        }
    }
}
let outCtx = CGContext(data: &px, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
let clean = outCtx.makeImage()!
func save(_ im: CGImage, _ path: String) {
    let rep = NSBitmapImageRep(cgImage: im)
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}
save(clean.cropping(to: CGRect(x: bx, y: by, width: bw, height: bh))!, a[2])
// portrait : buste centré sur la tête (barycentre du haut du sujet)
var sx = 0.0, sn = 0.0
let topLimit = minY + max(20, (maxY - minY) / 5)
for y in minY..<min(H, topLimit) { for x in minX...maxX where px[(y * W + x) * 4 + 3] > 40 { sx += Double(x); sn += 1 } }
let headX = sn > 0 ? Int(sx / sn) : (minX + maxX) / 2
let hc = Int(Double(maxY - minY) * 0.66), wc = Int(Double(hc) * 288.0 / 370.0)
var rx = headX - wc / 2, ry = max(0, minY - pad)
rx = max(0, min(W - wc, rx)); let rh = min(hc, H - ry)
let rect = CGRect(x: rx, y: ry, width: wc, height: rh)
if let bust = clean.cropping(to: rect) {
    let tw = 432, th = 555
    let pc = CGContext(data: nil, width: tw, height: th, bitsPerComponent: 8, bytesPerRow: 0, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    pc.interpolationQuality = .high
    pc.draw(bust, in: CGRect(x: 0, y: 0, width: tw, height: th))
    save(pc.makeImage()!, a[3])
}
print("ok \(areas.count) composante(s), \(keep.count) gardée(s), sujet \(bw)x\(bh)")
