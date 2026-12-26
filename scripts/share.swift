// From website/ on macOS: swift scripts/share.swift
import AppKit

func color(_ hex: Int, _ alpha: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat(hex >> 16) / 255, green: CGFloat(hex >> 8 & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: alpha)
}
func label(_ text: String, _ x: CGFloat, _ top: CGFloat, _ font: String, _ size: CGFloat, _ ink: NSColor) {
    let attributes: [NSAttributedString.Key: Any] = [.font: NSFont(name: font, size: size)!, .foregroundColor: ink]
    let string = NSAttributedString(string: text, attributes: attributes)
    string.draw(at: CGPoint(x: x, y: 630 - top - string.size().height))
}
func line(_ points: [(CGFloat, CGFloat)], _ ink: NSColor, _ width: CGFloat) {
    let path = NSBezierPath()
    for (i, p) in points.enumerated() {
        let pt = CGPoint(x: p.0, y: 630 - p.1)
        if i == 0 { path.move(to: pt) } else { path.line(to: pt) }
    }
    path.lineWidth = width
    path.lineCapStyle = .round
    path.lineJoinStyle = .round
    ink.setStroke()
    path.stroke()
}
// Match the dark CSLE icon on an IDE editor background.
let editor = color(0x1E1E1E)
let exampleText = color(0xBCDEFC)
let warning = color(0xC59B3C)
let arrow = color(0x3380D0)
let logo = NSImage(contentsOfFile: "public/images/csle-dark.svg")!
for (code, title) in [("zh-cn","中文表达式检查与转换"), ("zh-hant","中文表達式檢查與轉換"), ("en","Chinese wording checks")] {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1200, pixelsHigh: 630,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
        bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let bounds = CGRect(x: 0, y: 0, width: 1200, height: 630)
    editor.setFill()
    bounds.fill()
    // A faint editor grid fades out around the two terms.
    for column in -10...10 {
        for row in -9...9 {
            let radius = hypot(Double(column) / 11, Double(row) / 10)
            guard radius < 1 else { continue }
            exampleText.withAlphaComponent(0.24 * min(1, (1 - radius) * 3)).setFill()
            NSBezierPath(ovalIn: CGRect(x: 890 + column * 28, y: 314 + row * 28,
                                       width: 3, height: 3)).fill()
        }
    }

    logo.draw(in: CGRect(x: 76, y: 368, width: 122, height: 122))
    label("CSLE", 213, 116, "AvenirNext-Bold", 124, .white)
    let english = code == "en"
    let chineseFont = code == "zh-hant" ? "PingFangTC-Semibold" : "PingFangSC-Semibold"
    label(title, 80, 294, english ? "AvenirNext-DemiBold" : chineseFont,
          english ? 46 : 52, color(0xE5E9EE))
    let platform = color(0xB5BDC7)
    label("VS Code", 84, 396, "AvenirNext-Medium", 36, platform)
    line([(261,430),(274,403)], arrow, 4)
    label("JetBrains", 304, 396, "AvenirNext-Medium", 36, platform)

    let (source, target) = code == "zh-hant" ? ("網路", "网络") : ("网络", "網路")
    for (x,y,word,front) in [(660,106,source,false),(818,324,target,true)] {
        let rect = CGRect(x: x, y: 630-y-200, width: 300, height: 200)
        let tile = NSBezierPath(roundedRect: rect, xRadius: 23, yRadius: 23)
        NSGraphicsContext.saveGraphicsState()
        let shadow = NSShadow()
        shadow.shadowColor = color(0x000000, 0.36)
        shadow.shadowBlurRadius = 24
        shadow.shadowOffset = NSSize(width: 0, height: -10)
        shadow.set()
        (front ? color(0x25303C) : color(0x28292C)).setFill()
        tile.fill()
        NSGraphicsContext.restoreGraphicsState()
        (front ? arrow : color(0x505459)).setStroke()
        tile.lineWidth = front ? 3 : 2
        tile.stroke()
        label(word, CGFloat(x + 50), CGFloat(y + (front ? 29 : 19)),
              word == "網路" ? "PingFangTC-Semibold" : "PingFangSC-Semibold", 100, exampleText)
    }
    var wave: [(CGFloat, CGFloat)] = []
    for i in 0...32 { wave.append((CGFloat(714 + i*6), i % 2 == 0 ? 268 : 260)) }
    line(wave, warning, 5)

    let connector = NSBezierPath()
    connector.move(to: CGPoint(x: 728, y: 288))
    connector.line(to: CGPoint(x: 728, y: 238))
    connector.curve(to: CGPoint(x: 760, y: 206), controlPoint1: CGPoint(x: 728, y: 220),
                    controlPoint2: CGPoint(x: 742, y: 206))
    connector.line(to: CGPoint(x: 784, y: 206))
    connector.lineCapStyle = .round
    connector.lineWidth = 9
    arrow.setStroke()
    connector.stroke()
    line([(766,404),(786,424),(766,444)], arrow, 9)
    NSGraphicsContext.current = nil
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"public/images/share-\(code).png"))
}
