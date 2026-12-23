import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers
let a = CommandLine.arguments
let out = URL(fileURLWithPath: a[1])
let ctx = CIContext()
for f in a.dropFirst(2) {
  let u = URL(fileURLWithPath: f)
  let h = VNImageRequestHandler(url: u)
  let r = VNGenerateForegroundInstanceMaskRequest()
  do {
    try h.perform([r])
    guard let o = r.results?.first else { print("none", u.lastPathComponent); continue }
    let m = try o.generateScaledMaskForImage(forInstances: o.allInstances, from: h)
    let ci = CIImage(cvPixelBuffer: m)
    try ctx.writePNGRepresentation(of: ci, to: out.appendingPathComponent(u.lastPathComponent), format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
    print(u.lastPathComponent, o.allInstances.count)
  } catch { print("err", u.lastPathComponent, error) }
}
