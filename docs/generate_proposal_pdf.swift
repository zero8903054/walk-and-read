import Cocoa
import CoreGraphics
import PDFKit

// ============================================================================
// 《小說裡的風景》日本文學與在地生活聲音走讀平台 — 專案企劃書 PDF 產生器
// 尺寸：A4 直式 (595.28 x 841.89 pt) ｜ 全 8 頁完整專業提案書
// ============================================================================

let baseDir = "/Users/zero305/.gemini/antigravity/scratch/小說裡的風景"
let outputPath = "\(baseDir)/docs/小說裡的風景_專案企劃書.pdf"
let heroBannerPath = "\(baseDir)/assets/hero_banner.jpg"
let appPreviewPath = "\(baseDir)/assets/app_preview_crop.png"

let pageW: CGFloat = 595.28
let pageH: CGFloat = 841.89
let marginX: CGFloat = 40.0
let contentW: CGFloat = pageW - marginX * 2 // 515.28 pt
let totalPages = 8

var mediaBox = CGRect(x: 0, y: 0, width: pageW, height: pageH)
let pdfURL = URL(fileURLWithPath: outputPath)
guard let ctx = CGContext(pdfURL as CFURL, mediaBox: &mediaBox, nil) else {
    fatalError("無法建立 PDF 繪圖環境")
}

// MARK: - Color Palette
func rgb(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> NSColor {
    return NSColor(calibratedRed: r/255.0, green: g/255.0, blue: b/255.0, alpha: a)
}

let cMidnight    = rgb(6, 9, 20)
let cNavy        = rgb(13, 22, 42)
let cNavyMid     = rgb(24, 38, 68)
let cNavyAccent  = rgb(30, 50, 89)
let cGold        = rgb(230, 216, 168)
let cGoldDeep    = rgb(196, 160, 68)
let cGoldText    = rgb(105, 76, 12)
let cGoldBg      = rgb(253, 250, 241)
let cGoldBorder  = rgb(228, 211, 158)
let cSage        = rgb(168, 213, 186)
let cSageDeep    = rgb(36, 122, 74)
let cSageBg      = rgb(243, 251, 246)
let cSageBorder  = rgb(181, 222, 197)
let cBlue        = rgb(168, 200, 224)
let cBlueDeep    = rgb(30, 92, 148)
let cBlueBg      = rgb(243, 248, 253)
let cBlueBorder  = rgb(186, 213, 235)
let cPink        = rgb(222, 179, 200)
let cPinkDeep    = rgb(148, 52, 98)
let cPinkBg      = rgb(253, 245, 249)
let cPinkBorder  = rgb(230, 194, 212)

let cInk         = rgb(24, 33, 48)
let cInkSoft     = rgb(62, 75, 96)
let cMuted       = rgb(108, 122, 144)
let cBorder      = rgb(210, 219, 232)
let cLightBg     = rgb(246, 248, 252)
let cWhite       = rgb(255, 255, 255)

// MARK: - Typography
func tcFont(_ size: CGFloat, bold: Bool = false) -> NSFont {
    let name = bold ? "PingFangTC-Semibold" : "PingFangTC-Regular"
    return NSFont(name: name, size: size) ?? (bold ? NSFont.boldSystemFont(ofSize: size) : NSFont.systemFont(ofSize: size))
}

func monoFont(_ size: CGFloat, bold: Bool = false) -> NSFont {
    return NSFont(name: bold ? "Menlo-Bold" : "Menlo-Regular", size: size) ?? NSFont.monospacedSystemFont(ofSize: size, weight: bold ? .bold : .regular)
}

// MARK: - Drawing Primitives (Top-left coordinate system)
func beginPage() {
    ctx.beginPDFPage(nil)
    ctx.saveGState()
    ctx.translateBy(x: 0, y: pageH)
    ctx.scaleBy(x: 1.0, y: -1.0)
    let nsCtx = NSGraphicsContext(cgContext: ctx, flipped: true)
    NSGraphicsContext.current = nsCtx
}

func endPage() {
    NSGraphicsContext.current = nil
    ctx.restoreGState()
    ctx.endPDFPage()
}

func fillRect(_ rect: CGRect, color: NSColor, radius: CGFloat = 0) {
    color.setFill()
    if radius > 0 {
        NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius).fill()
    } else {
        NSBezierPath(rect: rect).fill()
    }
}

func strokeRect(_ rect: CGRect, color: NSColor, width: CGFloat = 1.0, radius: CGFloat = 0) {
    color.setStroke()
    let path = radius > 0 ? NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius) : NSBezierPath(rect: rect)
    path.lineWidth = width
    path.stroke()
}

func drawLine(from p1: CGPoint, to p2: CGPoint, color: NSColor, width: CGFloat = 1.0, dashed: Bool = false) {
    color.setStroke()
    let path = NSBezierPath()
    path.move(to: p1)
    path.line(to: p2)
    path.lineWidth = width
    if dashed {
        let pattern: [CGFloat] = [3, 3]
        path.setLineDash(pattern, count: 2, phase: 0)
    }
    path.stroke()
}

func makeAttrs(font: NSFont, color: NSColor, align: NSTextAlignment = .left, lineSpacing: CGFloat = 3.0) -> [NSAttributedString.Key: Any] {
    let style = NSMutableParagraphStyle()
    style.alignment = align
    style.lineSpacing = lineSpacing
    style.lineBreakMode = .byWordWrapping
    return [
        .font: font,
        .foregroundColor: color,
        .paragraphStyle: style
    ]
}

func measureHeight(_ text: String, width: CGFloat, font: NSFont, lineSpacing: CGFloat = 3.0) -> CGFloat {
    let attrs = makeAttrs(font: font, color: cInk, lineSpacing: lineSpacing)
    let rect = (text as NSString).boundingRect(
        with: CGSize(width: width, height: 2000),
        options: [.usesLineFragmentOrigin, .usesFontLeading],
        attributes: attrs
    )
    return ceil(rect.height)
}

@discardableResult
func drawText(_ text: String, rect: CGRect, font: NSFont, color: NSColor = cInk, align: NSTextAlignment = .left, lineSpacing: CGFloat = 3.0) -> CGFloat {
    let attrs = makeAttrs(font: font, color: color, align: align, lineSpacing: lineSpacing)
    (text as NSString).draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: attrs)
    return measureHeight(text, width: rect.width, font: font, lineSpacing: lineSpacing)
}

func drawImageAspectFill(_ imagePath: String, in rect: CGRect, radius: CGFloat = 0, topAligned: Bool = false) {
    guard let img = NSImage(contentsOfFile: imagePath) else { return }
    let imgSize = img.size
    guard imgSize.width > 0 && imgSize.height > 0 else { return }

    NSGraphicsContext.saveGraphicsState()
    let clipPath = radius > 0 ? NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius) : NSBezierPath(rect: rect)
    clipPath.addClip()

    let scaleX = rect.width / imgSize.width
    let scaleY = rect.height / imgSize.height
    let scale = max(scaleX, scaleY)
    let drawW = imgSize.width * scale
    let drawH = imgSize.height * scale
    let drawX = rect.minX + (rect.width - drawW) / 2.0
    let drawY = topAligned ? rect.minY : (rect.minY + (rect.height - drawH) / 2.0)

    img.draw(in: CGRect(x: drawX, y: drawY, width: drawW, height: drawH), from: .zero, operation: .sourceOver, fraction: 1.0, respectFlipped: true, hints: [.interpolation: NSImageInterpolation.high])
    NSGraphicsContext.restoreGraphicsState()
}

func drawPill(_ text: String, x: CGFloat, y: CGFloat, bg: NSColor, fg: NSColor, fontSize: CGFloat = 7.5) -> CGFloat {
    let f = tcFont(fontSize, bold: true)
    let attrs = makeAttrs(font: f, color: fg, align: .center, lineSpacing: 0)
    let size = (text as NSString).size(withAttributes: attrs)
    let w = ceil(size.width) + 12
    let h = ceil(size.height) + 4
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: bg, radius: 4)
    (text as NSString).draw(in: CGRect(x: x, y: y + 1.5, width: w, height: h), withAttributes: attrs)
    return w
}

// MARK: - Standard Page Header & Footer
func drawPageChrome(kicker: String, title: String, pageNum: Int) -> CGFloat {
    // White page background
    fillRect(CGRect(x: 0, y: 0, width: pageW, height: pageH), color: cWhite)

    // Header band
    let headerH: CGFloat = 68
    fillRect(CGRect(x: 0, y: 0, width: pageW, height: headerH), color: cNavy)
    fillRect(CGRect(x: 0, y: headerH, width: pageW, height: 3), color: cGoldDeep)

    drawText(kicker, rect: CGRect(x: marginX, y: 15, width: 380, height: 14), font: monoFont(7.5, bold: true), color: cGold, lineSpacing: 0)
    drawText(title, rect: CGRect(x: marginX, y: 31, width: 410, height: 24), font: tcFont(14.5, bold: true), color: cWhite, lineSpacing: 0)
    drawText("《小說裡的風景》\n專案企劃書", rect: CGRect(x: pageW - marginX - 105, y: 20, width: 105, height: 34), font: tcFont(8.0, bold: false), color: cBlue, align: .right, lineSpacing: 2.5)

    // Footer band
    let footerH: CGFloat = 30
    let footerY = pageH - footerH
    fillRect(CGRect(x: 0, y: footerY, width: pageW, height: footerH), color: cLightBg)
    drawLine(from: CGPoint(x: 0, y: footerY), to: CGPoint(x: pageW, y: footerY), color: cBorder, width: 0.8)
    drawText("小說裡的風景：日本文學與在地生活聲音走讀平台 — 專案企劃書", rect: CGRect(x: marginX, y: footerY + 9, width: 380, height: 14), font: tcFont(7.8), color: cMuted, lineSpacing: 0)
    drawText(String(format: "Page %02d / %02d", pageNum, totalPages), rect: CGRect(x: pageW - marginX - 80, y: footerY + 9, width: 80, height: 14), font: monoFont(7.8, bold: true), color: cInkSoft, align: .right, lineSpacing: 0)

    return headerH + 20 // starting y for content
}

func drawSectionHeading(_ title: String, badge: String? = nil, badgeBg: NSColor = cNavyAccent, badgeFg: NSColor = cWhite, y: CGFloat) -> CGFloat {
    fillRect(CGRect(x: marginX, y: y + 2, width: 4, height: 14), color: cGoldDeep, radius: 1)
    drawText(title, rect: CGRect(x: marginX + 10, y: y, width: contentW - 120, height: 20), font: tcFont(11.8, bold: true), color: cNavy, lineSpacing: 0)
    if let b = badge {
        let f = tcFont(7.5, bold: true)
        let sz = (b as NSString).size(withAttributes: [.font: f])
        let pw = ceil(sz.width) + 12
        _ = drawPill(b, x: marginX + contentW - pw, y: y + 1, bg: badgeBg, fg: badgeFg, fontSize: 7.5)
    }
    return y + 24
}

func drawTable(headers: [String], colRatios: [CGFloat], rows: [[String]], startY: CGFloat, fontSize: CGFloat = 8.1, cellPadY: CGFloat = 5.0) -> CGFloat {
    var y = startY
    let widths = colRatios.map { $0 * contentW }
    var xs: [CGFloat] = []
    var cx = marginX
    for w in widths { xs.append(cx); cx += w }

    // Header Row
    let headH: CGFloat = 22
    fillRect(CGRect(x: marginX, y: y, width: contentW, height: headH), color: cNavy)
    for (i, h) in headers.enumerated() {
        drawText(h, rect: CGRect(x: xs[i] + 6, y: y + 5, width: widths[i] - 12, height: headH - 6), font: tcFont(fontSize, bold: true), color: cWhite, lineSpacing: 1.5)
    }
    y += headH

    // Body Rows
    for (rIdx, row) in rows.enumerated() {
        var maxH: CGFloat = 14
        for (cIdx, val) in row.enumerated() {
            let f = (cIdx == 0) ? tcFont(fontSize, bold: true) : tcFont(fontSize, bold: false)
            let h = measureHeight(val, width: widths[cIdx] - 12, font: f, lineSpacing: 2.2)
            if h > maxH { maxH = h }
        }
        let rowH = maxH + cellPadY * 2
        let bg = (rIdx % 2 == 0) ? cWhite : cLightBg
        fillRect(CGRect(x: marginX, y: y, width: contentW, height: rowH), color: bg)
        strokeRect(CGRect(x: marginX, y: y, width: contentW, height: rowH), color: cBorder, width: 0.6)

        for (cIdx, val) in row.enumerated() {
            if cIdx > 0 {
                drawLine(from: CGPoint(x: xs[cIdx], y: y), to: CGPoint(x: xs[cIdx], y: y + rowH), color: cBorder, width: 0.6)
            }
            let f = (cIdx == 0) ? tcFont(fontSize, bold: true) : tcFont(fontSize, bold: false)
            let col = (cIdx == 0) ? cNavy : cInk
            drawText(val, rect: CGRect(x: xs[cIdx] + 6, y: y + cellPadY, width: widths[cIdx] - 12, height: rowH - cellPadY), font: f, color: col, lineSpacing: 2.2)
        }
        y += rowH
    }
    return y
}

func drawCard(x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat, title: String, badge: String? = nil, badgeBg: NSColor = cGold, badgeFg: NSColor = cInk, body: String, bg: NSColor = cWhite, border: NSColor = cBorder, titleColor: NSColor = cNavyAccent, bodyFontSize: CGFloat = 8.4) {
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: bg, radius: 6)
    strokeRect(CGRect(x: x, y: y, width: w, height: h), color: border, width: 1.0, radius: 6)

    var curY = y + 9
    if let b = badge {
        let f = tcFont(7.0, bold: true)
        let sz = (b as NSString).size(withAttributes: [.font: f])
        let pw = ceil(sz.width) + 10
        _ = drawPill(b, x: x + w - pw - 9, y: curY - 1, bg: badgeBg, fg: badgeFg, fontSize: 7.0)
        drawText(title, rect: CGRect(x: x + 10, y: curY, width: w - pw - 24, height: 18), font: tcFont(9.6, bold: true), color: titleColor, lineSpacing: 1.5)
    } else {
        drawText(title, rect: CGRect(x: x + 10, y: curY, width: w - 20, height: 18), font: tcFont(9.6, bold: true), color: titleColor, lineSpacing: 1.5)
    }
    curY += 19
    drawText(body, rect: CGRect(x: x + 10, y: curY, width: w - 20, height: h - 32), font: tcFont(bodyFontSize), color: cInkSoft, lineSpacing: 2.8)
}

// ============================================================================
// PAGE 1: COVER PAGE
// ============================================================================
beginPage()
fillRect(CGRect(x: 0, y: 0, width: pageW, height: pageH), color: cMidnight)

// Subtle architectural grid lines
for gx in stride(from: CGFloat(0), through: pageW, by: 24) {
    drawLine(from: CGPoint(x: gx, y: 0), to: CGPoint(x: gx, y: pageH), color: rgb(168, 200, 224, 0.06), width: 0.6)
}
for gy in stride(from: CGFloat(0), through: pageH, by: 24) {
    drawLine(from: CGPoint(x: 0, y: gy), to: CGPoint(x: pageW, y: gy), color: rgb(168, 200, 224, 0.06), width: 0.6)
}

// Double RPG-style white + warm gold outer frame
let frameOuter = CGRect(x: 30, y: 30, width: pageW - 60, height: pageH - 60)
strokeRect(frameOuter, color: rgb(255, 255, 255, 0.9), width: 2.0, radius: 10)
strokeRect(frameOuter.insetBy(dx: 5, dy: 5), color: rgb(230, 216, 168, 0.55), width: 1.0, radius: 7)

let cx1: CGFloat = 58
let cw1: CGFloat = pageW - 116
var cy: CGFloat = 56

drawText("❖  PROJECT PROPOSAL  ·  專案企劃書  ❖", rect: CGRect(x: cx1, y: cy, width: cw1, height: 18), font: tcFont(9.5, bold: true), color: cGold, lineSpacing: 0)
cy += 24

drawText("小說裡的風景\n日本文學與在地生活聲音走讀平台", rect: CGRect(x: cx1, y: cy, width: cw1, height: 78), font: tcFont(24.5, bold: true), color: cWhite, lineSpacing: 5)
cy += 76

drawText("Literary & Local Sound Walk — 石川・加賀溫泉鄉 × 東京・下北澤", rect: CGRect(x: cx1, y: cy, width: cw1, height: 22), font: tcFont(11.5, bold: true), color: cSage, lineSpacing: 0)
cy += 30

// Visual Row: Left Hero Banner + Description Card, Right Live Mobile App Preview
let leftBoxW: CGFloat = 294
let rightBoxW: CGFloat = cw1 - leftBoxW - 14
let visualH: CGFloat = 316

// Left box
let leftBox = CGRect(x: cx1, y: cy, width: leftBoxW, height: visualH)
fillRect(leftBox, color: cNavy, radius: 8)
strokeRect(leftBox, color: cWhite, width: 1.6, radius: 8)
drawImageAspectFill(heroBannerPath, in: CGRect(x: cx1 + 2, y: cy + 2, width: leftBoxW - 4, height: 174), radius: 6, topAligned: false)
drawLine(from: CGPoint(x: cx1, y: cy + 176), to: CGPoint(x: cx1 + leftBoxW, y: cy + 176), color: rgb(255, 255, 255, 0.5), width: 1.0)

drawText("戴上耳機，跟著節拍走進故事與在地生活現場", rect: CGRect(x: cx1 + 12, y: cy + 186, width: leftBoxW - 24, height: 20), font: tcFont(10.0, bold: true), color: cGold, lineSpacing: 2)
drawText("結合「自然人聲故事導讀」、「BPM 數拍散步導引」、「Google Maps 實景互動地圖」與「跨路線即時語音／文字共讀沙龍」，旅人無須下載安裝 App，手機開啟網頁即可展開沉浸式走讀巡禮。", rect: CGRect(x: cx1 + 12, y: cy + 208, width: leftBoxW - 24, height: 68), font: tcFont(8.8), color: rgb(220, 228, 240), lineSpacing: 3.2)
drawLine(from: CGPoint(x: cx1 + 12, y: cy + 279), to: CGPoint(x: cx1 + leftBoxW - 12, y: cy + 279), color: rgb(255, 255, 255, 0.25), width: 0.7)
drawText("雙核心舞台：石川縣加賀市雙民宿生活圈（7路線）＆ 東京下北澤雙小說場景（5站）", rect: CGRect(x: cx1 + 12, y: cy + 286, width: leftBoxW - 24, height: 26), font: tcFont(7.8, bold: true), color: cBlue, lineSpacing: 2)

// Right box (App Live Screenshot)
let rightX = cx1 + leftBoxW + 14
let rightBox = CGRect(x: rightX, y: cy, width: rightBoxW, height: visualH)
fillRect(rightBox, color: cMidnight, radius: 10)
strokeRect(rightBox, color: cGold, width: 1.8, radius: 10)
drawImageAspectFill(appPreviewPath, in: CGRect(x: rightX + 6, y: cy + 6, width: rightBoxW - 12, height: visualH - 28), radius: 6, topAligned: true)
drawText("LIVE MOBILE WEB APP", rect: CGRect(x: rightX, y: cy + visualH - 18, width: rightBoxW, height: 14), font: monoFont(7.2, bold: true), color: cGold, align: .center, lineSpacing: 0)

cy += visualH + 20

// 4 Key Metric Cards
let stats: [(String, String, NSColor)] = [
    ("2 大舞台", "石川加賀溫泉鄉\n× 東京下北澤", cGold),
    ("8 條路線", "加賀 7 路線（含前後站）\n＋下北澤雙小說線", cSage),
    ("32 個站點", "26 款專屬向量插畫\n完整營業與導覽資訊", cBlue),
    ("4 階層專頁", "獨立功能頁面架構\n＋密碼鎖定策展後台", cPink)
]
let statW = (cw1 - 30) / 4.0
for (idx, st) in stats.enumerated() {
    let sx = cx1 + CGFloat(idx) * (statW + 10)
    let sRect = CGRect(x: sx, y: cy, width: statW, height: 66)
    fillRect(sRect, color: cNavyMid, radius: 7)
    strokeRect(sRect, color: rgb(255, 255, 255, 0.72), width: 1.2, radius: 7)
    drawText(st.0, rect: CGRect(x: sx + 4, y: cy + 10, width: statW - 8, height: 22), font: tcFont(14.0, bold: true), color: st.2, align: .center, lineSpacing: 0)
    drawText(st.1, rect: CGRect(x: sx + 4, y: cy + 34, width: statW - 8, height: 28), font: tcFont(7.6), color: rgb(214, 224, 238), align: .center, lineSpacing: 2.2)
}

cy += 84

// Cover Metadata Footer
drawLine(from: CGPoint(x: cx1, y: cy), to: CGPoint(x: cx1 + cw1, y: cy), color: rgb(255, 255, 255, 0.38), width: 1.0)
cy += 14

let metaLeft = [
    ("專案名稱：", "小說裡的風景（日本文學與在地生活聲音走讀）"),
    ("線上公開網址：", "https://superb-bienenstitch-f783e2.netlify.app/"),
    ("產品形態：", "行動優先互動式單頁網頁應用（Mobile-First Web App）")
]
let metaRight = [
    ("企劃日期：", "2026 年 12 月"),
    ("目前狀態：", "MVP 公開上線版（Netlify 託管）"),
    ("專案工作區：", "scratch/literary-sound-walk/")
]

for i in 0..<3 {
    let my = cy + CGFloat(i) * 24
    drawText(metaLeft[i].0, rect: CGRect(x: cx1, y: my, width: 72, height: 18), font: tcFont(8.5, bold: true), color: cGold, lineSpacing: 0)
    drawText(metaLeft[i].1, rect: CGRect(x: cx1 + 66, y: my, width: 225, height: 18), font: tcFont(8.5), color: rgb(230, 236, 245), lineSpacing: 0)

    let rx = cx1 + 296
    drawText(metaRight[i].0, rect: CGRect(x: rx, y: my, width: 60, height: 18), font: tcFont(8.5, bold: true), color: cGold, lineSpacing: 0)
    drawText(metaRight[i].1, rect: CGRect(x: rx + 54, y: my, width: 145, height: 18), font: tcFont(8.5), color: rgb(230, 236, 245), lineSpacing: 0)
}
endPage()

// ============================================================================
// PAGE 2: VISION, DUAL-REGION STRATEGY & TARGET AUDIENCE
// ============================================================================
beginPage()
var y = drawPageChrome(kicker: "CHAPTER 01 – 02 · VISION & AUDIENCE", title: "專案緣起、核心願景與目標受眾分析", pageNum: 2)

y = drawSectionHeading("一、專案緣起與解決痛點", badge: "Executive Summary", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)

let leadText = "傳統的旅遊地圖與語音導覽往往停留在「制式景點介紹」，缺乏故事共鳴；而喜愛文學作品或入住在地民宿的旅人，也常面臨「知道地名卻不知從何走起、走過門前卻錯過故事細節、獨自旅行卻無人即時分享感動」三大斷層。本專案以「聲音引路、節拍同行、實景對照、社群共鳴」四大支柱，打造一套專為手機步行體驗而生的沉浸式聲音走讀平台。"
let leadH = measureHeight(leadText, width: contentW - 26, font: tcFont(9.0), lineSpacing: 3.2) + 18
fillRect(CGRect(x: marginX, y: y, width: contentW, height: leadH), color: cLightBg, radius: 6)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: leadH), color: cBorder, width: 0.9, radius: 6)
fillRect(CGRect(x: marginX, y: y, width: 4, height: leadH), color: cNavyAccent, radius: 2)
drawText(leadText, rect: CGRect(x: marginX + 14, y: y + 9, width: contentW - 26, height: leadH - 12), font: tcFont(9.0), color: cInk, lineSpacing: 3.2)
y += leadH + 12

// 3 Pain Point Cards
let pCardW = (contentW - 20) / 3.0
let pCardH: CGFloat = 92
drawCard(x: marginX, y: y, w: pCardW, h: pCardH, title: "痛點 1：步行與閱讀脫節",
         body: "旅人邊走邊盯著手機長文既不安全又破壞旅行節奏。透過「自然人聲說書＋BPM 節拍數步」，把雙眼留給真實街景，讓耳朵接收故事與步伐引導。")
drawCard(x: marginX + pCardW + 10, y: y, w: pCardW, h: pCardH, title: "痛點 2：民宿周邊探索不易",
         body: "入住石川加賀白山台、松が丘民宿的住客常不熟悉前後站生活機能與名店。本平台直接以「雙民宿為起點」，串聯工作室、必比登燒肉、商場與五大溫泉。")
drawCard(x: marginX + (pCardW + 10) * 2, y: y, w: pCardW, h: pCardH, title: "痛點 3：文案維護門檻過高",
         body: "傳統靜態網站改字須動用工程師改碼。本系統內建「密碼保護的策展人即時編輯模式」與表單後台，策展人可隨時修改標題、台詞、營業資訊與真人配音。")
y += pCardH + 12

y = drawSectionHeading("二、雙核心舞台定位策略", badge: "Dual-Region Strategy", badgeBg: cGold, badgeFg: cInk, y: y)
let dCardW = (contentW - 12) / 2.0
let dCardH: CGFloat = 108
drawCard(x: marginX, y: y, w: dCardW, h: dCardH,
         title: "♨️ 舞台一：石川縣・加賀溫泉鄉篇",
         badge: "在地生活 × 旅居營運", badgeBg: cGold, badgeFg: cGoldText,
         body: "以「白山台民宿（白山台8-112）」與「松が丘民宿（松ヶ丘1-14-7）」為雙起點核心，將加賀溫泉站周邊拆分為「後站生活與工作室圈（8站）」與「前站商場美食圈（9站）」，並延伸至山中、山代、片山津、橋立漁港與大聖寺共 7 條深度路線。",
         bg: cGoldBg, border: cGoldBorder, titleColor: cGoldText, bodyFontSize: 8.1)

drawCard(x: marginX + dCardW + 12, y: y, w: dCardW, h: dCardH,
         title: "📍 舞台二：東京都・下北澤篇",
         badge: "文學巡禮 × 推理體驗", badgeBg: cSage, badgeFg: cSageDeep,
         body: "以岡崎琢磨《下北澤搖滾推理事件簿》與高野和明《平交道的幽靈》兩部風格迥異卻共享同一街區的推理小說為骨幹，串聯東口廣場、1994 年舊東北澤 3 號平交道遺址、地下 Live House 與昭和名曲喫茶，建構橫跨 30 年時空的 5 站聖地巡禮。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 8.1)
y += dCardH + 10

y = drawSectionHeading("三、目標受眾畫像（Target Personas）", badge: "Target Audience", badgeBg: cBlue, badgeFg: cBlueDeep, y: y)
y = drawTable(
    headers: ["受眾類別", "典型需求與動機", "本平台提供的關鍵價值"],
    colRatios: [0.22, 0.32, 0.46],
    rows: [
        ["1. 加賀民宿住客與旅居者", "入住白山台／松が丘民宿後，想快速認識前後站餐飲、藥妝、超商、工作室與溫泉景點。", "一鍵切換所住民宿作為第 1 站起點，查看各站營業時間、休假日與營業項目，並直接啟動 Google Maps 步行導航。"],
        ["2. 日本文學與推理小說讀者", "渴望親臨書中舞台「聖地巡禮」，對照小說場景與當今都市變遷（如小田急線地下化）。", "透過「拉之鏡」切換 2026 實景與 1994／小說描寫，搭配站點金句與共讀思考題深化文學共鳴。"],
        ["3. 慢旅與聲音體驗愛好者", "不喜歡走馬看花或團體趕行程，偏好戴耳機依個人步調散步探索街區故事。", "三階段「故事導讀 ➔ BPM 數拍散步 ➔ 抵達右前方場景提示」，遇紅綠燈可隨時暫停或一鍵「已抵達目的」。"],
        ["4. 策展人與地方創生團隊", "需要低維護成本、可即時調整文案與路線資訊、且不被一般訪客誤改的數位導覽工具。", "提供頁面最底部密碼驗證解鎖的策展管理區，支援全站直接點字編輯、表單後台、真人旁白錄製與 JSON 匯出。"]
    ],
    startY: y, fontSize: 8.0, cellPadY: 4.2
)
y += 10

y = drawSectionHeading("四、核心旅人體驗旅程（End-to-End User Journey）", badge: "5-Step Flow", badgeBg: cPink, badgeFg: cPinkDeep, y: y)
let stepW = (contentW - 24) / 5.0
let stepH: CGFloat = 96
let journeyData = [
    ("STEP 01", "地圖選區", "開啟首頁主視覺與日本列島互動地圖，點選「石川加賀」或「東京下北澤」。"),
    ("STEP 02", "選起點與路徑", "加賀站區先選「白山台」或「松が丘」民宿起點，再選定欲走的路線。"),
    ("STEP 03", "耳機數拍走讀", "聽自然人聲故事導讀，跟隨 BPM 節拍邁步移動，到點驗證右前方實景。"),
    ("STEP 04", "地圖店家探索", "透過 26 款專屬插畫站點按鈕切換 Google 定位，查詢營業與休假資訊。"),
    ("STEP 05", "社群打卡完走", "進入共通頻道或本站房語音聊天、封印回音結晶、拍照打卡並領畢業證書。")
]
for (i, st) in journeyData.enumerated() {
    let sx = marginX + CGFloat(i) * (stepW + 6)
    fillRect(CGRect(x: sx, y: y, width: stepW, height: stepH), color: cLightBg, radius: 6)
    strokeRect(CGRect(x: sx, y: y, width: stepW, height: stepH), color: cBorder, width: 0.9, radius: 6)
    fillRect(CGRect(x: sx, y: y, width: stepW, height: 3.5), color: cNavyAccent, radius: 1.5)
    drawText(st.0, rect: CGRect(x: sx + 7, y: y + 8, width: stepW - 14, height: 12), font: monoFont(7.2, bold: true), color: cGoldDeep, lineSpacing: 0)
    drawText(st.1, rect: CGRect(x: sx + 7, y: y + 21, width: stepW - 14, height: 16), font: tcFont(8.8, bold: true), color: cNavy, lineSpacing: 0)
    drawText(st.2, rect: CGRect(x: sx + 7, y: y + 39, width: stepW - 14, height: 60), font: tcFont(7.6), color: cInkSoft, lineSpacing: 2.2)
}
endPage()

// ============================================================================
// PAGE 3: 4-LEVEL IA & CORE MODULES
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 03 · INFORMATION ARCHITECTURE", title: "四階層獨立頁面架構與四大核心功能設計", pageNum: 3)

y = drawSectionHeading("一、四階層清晰導覽架構（4-Level Page Hierarchy）", badge: "UX Architecture", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
let iaIntro = "為避免行動裝置畫面資訊過載，本系統採用「四階層獨立頁面架構」：每一階層與四大核心功能皆擁有獨立專頁，搭配頂部動態階層返回導覽列（返回上一層／換路徑／四大選單），讓旅人在戶外步行時單手即可直覺操作。"
let iaH = measureHeight(iaIntro, width: contentW, font: tcFont(8.8), lineSpacing: 3.0)
drawText(iaIntro, rect: CGRect(x: marginX, y: y, width: contentW, height: iaH + 4), font: tcFont(8.8), color: cInkSoft, lineSpacing: 3.0)
y += iaH + 10

// Vector 4-Level Flow Diagram Box
let diagH: CGFloat = 178
fillRect(CGRect(x: marginX, y: y, width: contentW, height: diagH), color: cMidnight, radius: 8)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: diagH), color: cNavyAccent, width: 1.5, radius: 8)

let bx1 = marginX + 12
let bw1: CGFloat = 108
let bx2 = bx1 + bw1 + 20
let bw2: CGFloat = 112
let bx3 = bx2 + bw2 + 20
let bw3: CGFloat = 108
let bx4 = bx3 + bw3 + 20
let bw4 = (marginX + contentW - 12) - bx4
let by0 = y + 14
let bh: CGFloat = 136

func drawDiagBox(x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat, strokeCol: NSColor, title: String, sub: String, bullets: [String]) {
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: cNavyMid, radius: 6)
    strokeRect(CGRect(x: x, y: y, width: w, height: h), color: strokeCol, width: 1.4, radius: 6)
    drawText(title, rect: CGRect(x: x + 4, y: y + 7, width: w - 8, height: 15), font: tcFont(8.5, bold: true), color: strokeCol, align: .center, lineSpacing: 0)
    drawText(sub, rect: CGRect(x: x + 4, y: y + 21, width: w - 8, height: 12), font: monoFont(6.8), color: cMuted, align: .center, lineSpacing: 0)
    drawLine(from: CGPoint(x: x + 8, y: y + 35), to: CGPoint(x: x + w - 8, y: y + 35), color: rgb(255, 255, 255, 0.2), width: 0.7)
    var ty = y + 42
    for b in bullets {
        let th = drawText(b, rect: CGRect(x: x + 7, y: ty, width: w - 14, height: 30), font: tcFont(7.4), color: rgb(228, 236, 246), lineSpacing: 1.8)
        ty += th + 5
    }
}

func drawArrow(x1: CGFloat, x2: CGFloat, ay: CGFloat, color: NSColor) {
    drawLine(from: CGPoint(x: x1, y: ay), to: CGPoint(x: x2 - 5, y: ay), color: color, width: 1.8)
    let tri = NSBezierPath()
    tri.move(to: CGPoint(x: x2 - 6, y: ay - 4))
    tri.line(to: CGPoint(x: x2, y: ay))
    tri.line(to: CGPoint(x: x2 - 6, y: ay + 4))
    tri.close()
    color.setFill()
    tri.fill()
}

drawDiagBox(x: bx1, y: by0, w: bw1, h: bh, strokeCol: cGold, title: "第 1 層：首頁", sub: "view-home",
            bullets: ["• 首圖視覺＆概要", "• 精細日本列島地圖", "• 高亮石川／東京", "• 雙舞台入口卡片"])
drawArrow(x1: bx1 + bw1 + 2, x2: bx2 - 2, ay: by0 + bh/2, color: cGold)

drawDiagBox(x: bx2, y: by0, w: bw2, h: bh, strokeCol: cBlue, title: "第 2 層：路徑選擇", sub: "view-routes",
            bullets: ["• 加賀雙民宿起點切換", "• 石川 7 條路徑預覽", "• 下北澤雙小說路線", "• 顯示完整站序總數"])
drawArrow(x1: bx2 + bw2 + 2, x2: bx3 - 2, ay: by0 + bh/2, color: cBlue)

drawDiagBox(x: bx3, y: by0, w: bw3, h: bh, strokeCol: cSage, title: "第 3 層：四大選單", sub: "view-hub",
            bullets: ["• 選定路徑與起點總覽", "• 在線/BPM/步數列", "• 2×2 四大功能入口", "• 隨時快切出發民宿"])
drawArrow(x1: bx3 + bw3 + 2, x2: bx4 - 2, ay: by0 + bh/2, color: cSage)

// Level 4 stacked 4 boxes
let l4Items: [(String, NSColor)] = [
    ("① 走讀手冊 (guide)", cGold),
    ("② 數拍走讀 (walk)", cSage),
    ("③ 實景地圖 (map)", cBlue),
    ("④ 心得討論 (discuss)", cPink)
]
let l4H: CGFloat = 28
for (idx, it) in l4Items.enumerated() {
    let ly = by0 + CGFloat(idx) * (l4H + 8)
    fillRect(CGRect(x: bx4, y: ly, width: bw4, height: l4H), color: cNavyAccent, radius: 5)
    strokeRect(CGRect(x: bx4, y: ly, width: bw4, height: l4H), color: it.1, width: 1.3, radius: 5)
    drawText(it.0, rect: CGRect(x: bx4 + 4, y: ly + 8, width: bw4 - 8, height: 14), font: tcFont(8.0, bold: true), color: it.1, align: .center, lineSpacing: 0)
}

drawText("※ 頁面最底部另設有「策展人密碼鎖定管理區」，驗證後可開啟全站直接改字或進入「⑤ 策展人後台 (view-studio)」。", rect: CGRect(x: marginX + 12, y: y + diagH - 19, width: contentW - 24, height: 14), font: tcFont(7.5), color: rgb(168, 200, 224), align: .right, lineSpacing: 0)
y += diagH + 12

y = drawSectionHeading("二、四大核心獨立功能模組詳解", badge: "Core Modules", badgeBg: cSage, badgeFg: cSageDeep, y: y)

let fW = (contentW - 12) / 2.0
let fH: CGFloat = 146
drawCard(x: marginX, y: y, w: fW, h: fH, title: "① 走讀手冊（view-guide）", badge: "行前導覽", badgeBg: cGold, badgeFg: cGoldText,
         body: "• 舞台背景導讀：呈現所選路線的地理文化脈絡、起點介紹與街景主視覺插畫。\n• 路線／小說導覽：加賀篇顯示完整動線精華；下北澤篇裝備兩冊推理小說魔導書介紹。\n• 一鍵展開巡禮：底部大型啟動按鈕直接從第 1 站進入「數拍走讀」自動朗讀。",
         bodyFontSize: 8.2)

drawCard(x: marginX + fW + 12, y: y, w: fW, h: fH, title: "② 數拍走讀（view-walk）", badge: "核心體驗", badgeBg: cSage, badgeFg: cSageDeep,
         body: "• 三階段聲景流程：「1.故事導讀」➔「2.BPM 散步導引（腳步聲／平交道警鈴／搖滾鼓點）」➔「3.抵達右前方場景提示」。\n• 自然人聲＆真人錄音：優選神經網路中文人聲，支援調語速／音調與錄製／上傳單站 MP3。\n• 拉之鏡＆營業資訊：切換 2026 實景與昔日背景，同步列出營業時間、休假日與營業項目。",
         bodyFontSize: 8.2)
y += fH + 10

let fH2: CGFloat = 132
drawCard(x: marginX, y: y, w: fW, h: fH2, title: "③ 實景地圖（view-map）", badge: "空間導航", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "• 專屬向量插畫圖示：26 款客製平滑向量插畫，選中彩色／未選灰階，每個按鈕清晰顯示兩行站點名稱。\n• Google Maps 實景定位：點擊站點按鈕或店家圖鑑，嵌入式地圖立即飛往該地點並提供步行導航連結。\n• 瞬間移動跳站：可直接由地圖詳情卡跳轉至該站開始聽導讀，或進入討論區。",
         bodyFontSize: 8.2)

drawCard(x: marginX + fW + 12, y: y, w: fW, h: fH2, title: "④ 心得討論（view-discuss）", badge: "社群共讀", badgeBg: cPink, badgeFg: cPinkDeep,
         body: "• 本站金句與思考題：每站附帶精選文學／文化金句與開放式共讀思考題。\n• 即時語音＆回音結晶：支援線上即時語音聊天，或封印 15 秒現場語音留言供跨時空聆聽。\n• 文字打卡＆畢業紀念書：支援文字留言與實景拍照打卡；完走後可領取專屬畢業紀念書。",
         bodyFontSize: 8.2)
y += fH2 + 12

// Audio Engine Callout
let audioH: CGFloat = 90
fillRect(CGRect(x: marginX, y: y, width: contentW, height: audioH), color: cBlueBg, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: audioH), color: cBlueBorder, width: 1.0, radius: 7)
drawText("🎙️ 聲景與人聲系統技術亮點（Web Audio API + Web Speech API + MediaRecorder）", rect: CGRect(x: marginX + 12, y: y + 10, width: contentW - 24, height: 18), font: tcFont(9.5, bold: true), color: cBlueDeep, lineSpacing: 0)
drawText("系統內建無需外部音檔即可即時運作的 Web Audio API 節拍合成器（依各站氛圍自動切換「行軍腳步音」、「1994 平交道警鈴叮噹音」、「106 BPM 搖滾鼓點音」），並整合高自然度中文神經網路語音（Neural / Siri / Premium）自動排序演算法；同時開放策展人直接透過麥克風錄製或上傳 MP3 覆寫單站真人旁白，兼顧「零成本立即上線」與「高質感真人配音」雙重彈性。", rect: CGRect(x: marginX + 12, y: y + 31, width: contentW - 24, height: 56), font: tcFont(8.4), color: cInkSoft, lineSpacing: 2.9)
endPage()

// ============================================================================
// PAGE 4: ISHIKAWA KAGA ONSEN 7 ROUTES
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 04 (PART 1) · ISHIKAWA KAGA ONSEN", title: "舞台一：石川縣・加賀溫泉鄉 7 大走讀路線規劃", pageNum: 4)

// Dual B&B Callout
let bbH: CGFloat = 80
fillRect(CGRect(x: marginX, y: y, width: contentW, height: bbH), color: cGoldBg, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: bbH), color: cGoldBorder, width: 1.1, radius: 7)
drawText("🏠 雙民宿自由出發機制（加賀溫泉站「後站」與「前站」兩條路線皆適用）", rect: CGRect(x: marginX + 12, y: y + 9, width: contentW - 110, height: 16), font: tcFont(9.4, bold: true), color: cGoldText, lineSpacing: 0)
_ = drawPill("獨家旅居設計", x: marginX + contentW - 76, y: y + 8, bg: cGold, fg: cGoldText, fontSize: 7.2)
drawText("旅人可在「路徑選擇頁」或「四大選單頁」隨時切換出發地點：【A】白山台民宿（石川県加賀市白山台8-112）或【B】松が丘民宿（石川県加賀市松ヶ丘1-14-7）。系統將自動重組站點順序、導覽台詞與 Google Maps 步行起點，為兩棟民宿住客提供量身打造的散步動線。", rect: CGRect(x: marginX + 12, y: y + 29, width: contentW - 24, height: 48), font: tcFont(8.2), color: cInkSoft, lineSpacing: 2.5)
y += bbH + 12

y = drawSectionHeading("一、加賀溫泉站周邊雙主線：後站（全 8 站）＆ 前站（全 9 站）", badge: "核心生活圈", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)

// Two side-by-side compact tables
let halfW = (contentW - 10) / 2.0
func drawMiniTable(x: CGFloat, startY: CGFloat, w: CGFloat, title: String, rows: [(String, String, String)]) -> CGFloat {
    var ty = startY
    drawText(title, rect: CGRect(x: x, y: ty, width: w, height: 16), font: tcFont(8.8, bold: true), color: cNavyAccent, lineSpacing: 0)
    ty += 17
    let c1: CGFloat = 30
    let c2: CGFloat = 94
    let c3: CGFloat = w - c1 - c2
    let headH: CGFloat = 19
    fillRect(CGRect(x: x, y: ty, width: w, height: headH), color: cNavy)
    drawText("站序", rect: CGRect(x: x + 4, y: ty + 4, width: c1 - 4, height: 13), font: tcFont(7.4, bold: true), color: cWhite, lineSpacing: 0)
    drawText("站點名稱", rect: CGRect(x: x + c1 + 4, y: ty + 4, width: c2 - 6, height: 13), font: tcFont(7.4, bold: true), color: cWhite, lineSpacing: 0)
    drawText("營業特色與定位", rect: CGRect(x: x + c1 + c2 + 4, y: ty + 4, width: c3 - 6, height: 13), font: tcFont(7.4, bold: true), color: cWhite, lineSpacing: 0)
    ty += headH

    for (idx, r) in rows.enumerated() {
        let h2 = measureHeight(r.1, width: c2 - 8, font: tcFont(7.4, bold: true), lineSpacing: 1.6)
        let h3 = measureHeight(r.2, width: c3 - 8, font: tcFont(7.3), lineSpacing: 1.6)
        let rh = max(h2, h3, 13) + 8
        fillRect(CGRect(x: x, y: ty, width: w, height: rh), color: idx % 2 == 0 ? cWhite : cLightBg)
        strokeRect(CGRect(x: x, y: ty, width: w, height: rh), color: cBorder, width: 0.5)
        drawLine(from: CGPoint(x: x + c1, y: ty), to: CGPoint(x: x + c1, y: ty + rh), color: cBorder, width: 0.5)
        drawLine(from: CGPoint(x: x + c1 + c2, y: ty), to: CGPoint(x: x + c1 + c2, y: ty + rh), color: cBorder, width: 0.5)

        drawText(r.0, rect: CGRect(x: x + 4, y: ty + 4, width: c1 - 6, height: rh - 4), font: monoFont(7.2, bold: true), color: cMuted, lineSpacing: 0)
        drawText(r.1, rect: CGRect(x: x + c1 + 4, y: ty + 4, width: c2 - 8, height: rh - 4), font: tcFont(7.4, bold: true), color: cNavy, lineSpacing: 1.6)
        drawText(r.2, rect: CGRect(x: x + c1 + c2 + 4, y: ty + 4, width: c3 - 8, height: rh - 4), font: tcFont(7.3), color: cInkSoft, lineSpacing: 1.6)
        ty += rh
    }
    return ty
}

let backRows: [(String, String, String)] = [
    ("01", "起點民宿 (A或B)", "白山台 8-112 / 松が丘 1-14-7 旅居據點"),
    ("02", "第二民宿 (B或A)", "串聯另一棟民宿與丘陵社區街景"),
    ("03", "創作工作室", "白山台 87-92 創作、策展與交流基地"),
    ("04", "和食「善平」", "松が丘口碑在地和食・北陸旬魚料理"),
    ("05", "スイートム", "松が丘社區卡拉OK＆懷舊輕食喫茶"),
    ("06", "加賀市中央公園", "高台綠地景觀、散步休憩大公園"),
    ("07", "燒肉「手塚屋」", "北口米其林必比登推薦黑毛和牛燒肉"),
    ("08", "LAWSON 北口店", "加賀溫泉站後站 24 小時便利補給站")
]

let frontRows: [(String, String, String)] = [
    ("01", "起點民宿 (A或B)", "白山台 8-112 / 松が丘 1-14-7 出發"),
    ("02", "ABIO CITY 加賀", "站前共構商場、大型生鮮超市與伴手禮"),
    ("03", "百元店 Seria", "高質感日系百元雜貨、旅居日用品採買"),
    ("04", "站前咖啡廳", "新幹線旅人休憩與書寫筆記咖啡空間"),
    ("05", "COCO'S 餐廳", "全日餐點、深夜友善的家庭式西餐廳"),
    ("06", "CoCo 壹番屋", "國民日式咖哩・自由客製辣度與配料"),
    ("07", "チャンピオンカレー", "石川靈魂美食「元祖金澤黑咖哩」加賀店"),
    ("08", "JA 農產「元氣村」", "加賀野菜、在地鮮果與農家直送特產"),
    ("09", "Welcia 藥妝店", "大型藥妝、日用品與常備藥採買終點")
]

let yLeftEnd = drawMiniTable(x: marginX, startY: y, w: halfW, title: "路線 ①：加賀溫泉站・後站（北口 8 站）", rows: backRows)
let yRightEnd = drawMiniTable(x: marginX + halfW + 10, startY: y, w: halfW, title: "路線 ②：加賀溫泉站・前站（南口 9 站）", rows: frontRows)
y = max(yLeftEnd, yRightEnd) + 16

y = drawSectionHeading("二、加賀溫泉鄉五大文化與自然支線（路線 ③ ～ ⑦）", badge: "深度觀光延伸", badgeBg: cSage, badgeFg: cSageDeep, y: y)
y = drawTable(
    headers: ["路線名稱與主題", "包含站點", "文化敘事與深度體驗主軸"],
    colRatios: [0.22, 0.35, 0.43],
    rows: [
        ["路線 ③：山中溫泉\n（鶴仙溪谷與總湯）", "1. 山中溫泉總湯「菊之湯」＆山中座\n2. 鶴仙溪・蟋蟀橋（こおろぎ橋）", "1300 年歷史溪谷溫泉鄉，串聯松尾芭蕉《奧之細道》足跡、全檜木造蟋蟀橋與溪畔森林步道。"],
        ["路線 ④：山代溫泉\n（古總湯與魯山人）", "1. 山代溫泉「古總湯」＆湯之曲輪\n2. 魯山人寓居跡「伊呂波草庵」", "重現明治時期彩繪玻璃浴場建築，探訪美食陶藝大師北大路魯山人青年時期啟蒙地與九谷燒文化。"],
        ["路線 ⑤：片山津溫泉\n（柴山潟與雪科學）", "1. 片山津溫泉總湯＆柴山潟浮御堂\n2. 中谷宇吉郎 雪之科學館", "谷口吉生設計的現代玻璃總湯、一日七色湖景柴山潟，以及世界首位人工造雪科學家的詩意展館。"],
        ["路線 ⑥：橋立漁港\n（北前船與日本海）", "1. 加賀橋立・北前船之里資料館\n2. 橋立漁港＆日本海潮風岸邊", "走進江戶至明治「日本第一富豪村」紅磚瓦船主宅邸，聆聽北前船海運傳奇並漫步日本海漁港。"],
        ["路線 ⑦：大聖寺\n（城下町與百名山）", "1. 深田久彌 山之文化館\n2. 江沼神社・長流亭＆大聖寺川畔", "致敬《日本百名山》作者深田久彌故鄉，漫步加賀藩支藩古雅城下町與重要文化財江戶茶亭。"]
    ],
    startY: y, fontSize: 7.9, cellPadY: 4.5
)
endPage()

// ============================================================================
// PAGE 5: TOKYO SHIMOKITAZAWA ROUTE
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 04 (PART 2) · TOKYO SHIMOKITAZAWA", title: "舞台二：東京都・下北澤雙推理小說聖地巡禮（全 5 站）", pageNum: 5)

y = drawSectionHeading("一、雙作品時空交織策展架構", badge: "Literary Curation", badgeBg: cPink, badgeFg: cPinkDeep, y: y)
let bCardW = (contentW - 12) / 2.0
let bCardH: CGFloat = 114
drawCard(x: marginX, y: y, w: bCardW, h: bCardH,
         title: "🎸《下北澤搖滾推理事件簿》",
         badge: "岡崎琢磨 著", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "日文原名《下北沢インディーズ》。菜鳥音樂雜誌編輯「音無多摩子」與毒舌卻耳力超群的 Live House 店長「五味淵」，在現代下北澤的地下展演空間、練團室與古著街角，解開〈被切斷的效果器〉、〈貝斯大逃亡〉、〈鼓手的失控〉等充滿青春汗水與自尊的日常推理之謎。",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep)

drawCard(x: marginX + bCardW + 12, y: y, w: bCardW, h: bCardH,
         title: "🚃《平交道的幽靈》",
         badge: "高野和明 著", badgeBg: cPink, badgeFg: cPinkDeep,
         body: "日文原名《踏切の幽霊》。時空回溯至 1994 年寒冬，前政治線記者「松田」收到一張無人平交道的靈異底片照片，追查一年前遇害的無名女屍真名。透過 2013 年小田急線地下化前後的劇烈地景反差，帶領讀者凝視都市更新背後差點被遺忘的靈魂與記憶。",
         bg: cPinkBg, border: cPinkBorder, titleColor: cPinkDeep)
y += bCardH + 16

y = drawSectionHeading("二、下北澤全 5 站聲音走讀內容矩陣", badge: "5-Stop Matrix", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["站點名稱與位置", "對應作品", "步數／BPM／音效", "右前方實景與拉之鏡對照", "開放／營業資訊"],
    colRatios: [0.20, 0.14, 0.15, 0.30, 0.21],
    rows: [
        ["第 1 站：下北澤車站前\n（東口改札廣場）", "雙作品交會\n起點", "10 步 · 92 BPM\n行軍腳步音", "2026 寬敞廣場與 Mikan 下北，對照 1994 年「打不開的平交道」擁擠地面鐵道口。", "全天開放（首班～末班車）｜全年無休"],
        ["第 2 站：舊東北澤 3 號平交道遺址\n（下北線路街）", "《平交道的幽靈》核心舞台", "12 步 · 82 BPM\n平交道警鈴音", "綠意盎然的線路街碎石廊道與舊鐵道界樁，重現 1994 深夜一點無人軌道記憶。", "24 小時開放戶外散步綠道｜全年無休"],
        ["第 3 站：地下 Live House 階梯前\n（SHELTER 前）", "《下北澤搖滾推理事件簿》", "10 步 · 106 BPM\n搖滾鼓點音", "貼滿獨立樂團海報的地下一樓窄梯與隔音鐵門，呼應五味淵店長的推理吧台。", "演出日 18:00～23:00｜依各公演日程"],
        ["第 4 站：一番街練團室與古著巷弄\n（一番街通り）", "《下北澤搖滾推理事件簿》", "8 步 · 90 BPM\n行軍腳步音", "古著搖滾 T-shirt 衣架、黑膠唱片行與二樓練團室，再現〈貝斯大逃亡〉街角。", "店鋪約 12:00～20:00｜練團室多 24H"],
        ["第 5 站（終點）：昭和名曲喫茶＆湯咖哩街角", "雙作品終點\n共讀沙龍", "10 步 · 88 BPM\n行軍腳步音", "暖黃燈籠湯咖哩與二樓復古黑膠喫茶，收束兩部小說羈絆並頒發畢業紀念書。", "約 11:30～22:00｜不定休（依各店）"]
    ],
    startY: y, fontSize: 7.9, cellPadY: 5.5
)
y += 18

y = drawSectionHeading("三、三階段沉浸式導覽腳本設計範式", badge: "Audio Script Formula", badgeBg: cSage, badgeFg: cSageDeep, y: y)
let s3W = (contentW - 20) / 3.0
let s3H: CGFloat = 122
drawCard(x: marginX, y: y, w: s3W, h: s3H, title: "階段 1 · 小說情境導讀", badge: "聽覺劇場", badgeBg: cNavyAccent, badgeFg: cWhite,
         body: "旅人先在起點站定，由說書人自然語調鋪陳情節背景與角色心境（例如多摩子踏出改札口的悸動，或松田手握底片照片的寒意），建立身歷其境的劇場沉浸感。")

drawCard(x: marginX + s3W + 10, y: y, w: s3W, h: s3H, title: "階段 2 · BPM 數拍散步", badge: "節拍同行", badgeBg: cSage, badgeFg: cSageDeep,
         body: "語音播畢後自動進入節拍器模式，依該站情緒給予不同速度（82～106 BPM）與情境音效（平交道警鈴、搖滾鼓點），引導旅人平穩邁出指定步數，遇紅綠燈可隨時暫停。")

drawCard(x: marginX + (s3W + 10) * 2, y: y, w: s3W, h: s3H, title: "階段 3 · 右前方場景", badge: "虛實重合", badgeBg: cGold, badgeFg: cGoldText,
         body: "步數達成時響起勝利號角音效，螢幕亮起「❗ 已抵達右前方場景」，導覽詞以「你有看到在你右前方的……」引導視線抬頭對焦真實地景，完成文本與街景的重疊瞬間。")
endPage()

// ============================================================================
// PAGE 6: SOCIAL CHANNELS & VISUAL DESIGN SYSTEM
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 05 · COMMUNITY & VISUAL IDENTITY", title: "差異化社群聊天頻道與視覺設計規範", pageNum: 6)

y = drawSectionHeading("一、因地制宜的社群聊天房間策略", badge: "Social Architecture", badgeBg: cPink, badgeFg: cPinkDeep, y: y)
let c2W = (contentW - 12) / 2.0
let c2H: CGFloat = 152
drawCard(x: marginX, y: y, w: c2W, h: c2H,
         title: "♨️ 加賀溫泉鄉：全 7 條路線共通頻道",
         badge: "跨路線大廳", badgeBg: cGold, badgeFg: cGoldText,
         body: "• 設計洞察：加賀 7 條路線橫跨前後站生活圈與五大溫泉鄉，若逐站切分房間將導致旅人分散、難以即時交流。\n• 運作方式：無論旅人在哪一條加賀路線或哪一個站點，進入「心得討論」皆連線至同一個「♨️ 加賀全 7 條路線共通頻道」。\n• 位置標籤：即時語音卡片、15 秒回音結晶與文字／實景打卡留言皆自動標註發言者所在路線與站點，促進跨路線旅居情報共享。",
         bg: cGoldBg, border: cGoldBorder, titleColor: cGoldText, bodyFontSize: 8.2)

drawCard(x: marginX + c2W + 12, y: y, w: c2W, h: c2H,
         title: "📍 東京下北澤：各站獨立專屬房間",
         badge: "章節防雷", badgeBg: cSage, badgeFg: cSageDeep,
         body: "• 設計洞察：下北澤篇圍繞兩部推理小說展開，每一站皆對應特定章節的謎題與情感轉折，需避免跨站劇透。\n• 運作方式：維持「📍 下北澤本站專屬頻道」架構，全 5 站各自擁有獨立的語音通話房、回音結晶清單與留言打卡牆。\n• 共讀價值：讓此刻同樣站在舊平交道遺址或 SHELTER 階梯口的讀者，能聚焦於當下場景展開深度推理與情感共鳴。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 8.2)
y += c2H + 10

// Zero Virtual Users Policy Box
let zvText = "🛡️「零虛擬使用者」真實互動原則：系統已徹底移除所有預設 NPC 語音隊友與虛構留言（並自動過濾舊快取中的虛擬帳號）。當頻道內尚無真實使用者上線時，頂部狀態列誠實顯示「在線 0 人」，語音區呈現清楚引導「目前頻道內尚無在線語音使用者（點擊下方『語音聊天』即可進入頻道開啟即時通話）」，並支援透過 BroadcastChannel 與 storage 事件在多分頁間即時同步真實發言與在線狀態。"
let zvH = measureHeight(zvText, width: contentW - 26, font: tcFont(8.5), lineSpacing: 3.0) + 18
fillRect(CGRect(x: marginX, y: y, width: contentW, height: zvH), color: cPinkBg, radius: 6)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: zvH), color: cPinkBorder, width: 1.0, radius: 6)
fillRect(CGRect(x: marginX, y: y, width: 4, height: zvH), color: cPinkDeep, radius: 2)
drawText(zvText, rect: CGRect(x: marginX + 14, y: y + 9, width: contentW - 26, height: zvH - 12), font: tcFont(8.5), color: cInk, lineSpacing: 3.0)
y += zvH + 18

y = drawSectionHeading("二、品牌視覺與介面美學系統（Visual Design System）", badge: "UI / UX Spec", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
let visIntro = "整體介面融合「經典日式掌機 RPG 對話窗」的敘事儀式感與「現代極簡高對比純白框線」的辨識度：捨棄刺眼純白內文與粗糙鋸齒像素，採用深夜星藍底色搭配柔和莫蘭迪淡彩字色與平滑向量插畫，確保日間與夜間戶外走讀皆清晰護眼。"
let visH = measureHeight(visIntro, width: contentW, font: tcFont(8.6), lineSpacing: 3.0)
drawText(visIntro, rect: CGRect(x: marginX, y: y, width: contentW, height: visH + 4), font: tcFont(8.6), color: cInkSoft, lineSpacing: 3.0)
y += visH + 10

// 5 Color Swatches
let swatches: [(String, String, NSColor)] = [
    ("深夜星藍底", "#06060C", cMidnight),
    ("純白視窗框", "#FFFFFF", cWhite),
    ("柔和暖金", "#E6D8A8", cGold),
    ("鼠尾草淡綠", "#A8D5BA", cSage),
    ("冰川淡藍", "#A8C8E0", cBlue)
]
let swW = (contentW - 32) / 5.0
let swH: CGFloat = 62
for (i, sw) in swatches.enumerated() {
    let sx = marginX + CGFloat(i) * (swW + 8)
    fillRect(CGRect(x: sx, y: y, width: swW, height: swH), color: cWhite, radius: 6)
    strokeRect(CGRect(x: sx, y: y, width: swW, height: swH), color: cBorder, width: 0.9, radius: 6)
    fillRect(CGRect(x: sx + 1, y: y + 1, width: swW - 2, height: 28), color: sw.2, radius: 5)
    drawLine(from: CGPoint(x: sx, y: y + 29), to: CGPoint(x: sx + swW, y: y + 29), color: cBorder, width: 0.6)
    drawText(sw.0, rect: CGRect(x: sx + 3, y: y + 33, width: swW - 6, height: 13), font: tcFont(8.0, bold: true), color: cNavy, align: .center, lineSpacing: 0)
    drawText(sw.1, rect: CGRect(x: sx + 3, y: y + 47, width: swW - 6, height: 12), font: monoFont(7.2, bold: true), color: cMuted, align: .center, lineSpacing: 0)
}
y += swH + 14

// 3 Visual Design Cards
let v3W = (contentW - 20) / 3.0
let v3H: CGFloat = 132
drawCard(x: marginX, y: y, w: v3W, h: v3H, title: "26 款專屬平滑向量插畫",
         body: "為每個據點量身繪製專屬 SVG 插畫圖示（民宿、工作室、和食屋、必比登燒肉、商場、咖哩、溫泉總湯、蟋蟀橋、雪結晶、北前船、吉他、平交道等），並實作「選中彩色、未選自動黑白灰階」的直覺狀態回饋。",
         bodyFontSize: 8.1)

drawCard(x: marginX + v3W + 10, y: y, w: v3W, h: v3H, title: "精細日本列島 SVG 地圖",
         body: "首頁內嵌高精細真實海岸線日本列島全圖（涵蓋北海道、本州、四國、九州、佐渡島與沖繩附圖框），暖金高亮石川縣、鼠尾草綠高亮東京都，搭配虛線新幹線連線與可點選／可編輯的 HTML 地標卡。",
         bodyFontSize: 8.1)

drawCard(x: marginX + (v3W + 10) * 2, y: y, w: v3W, h: v3H, title: "雙行大字地圖站點按鈕",
         body: "針對手機戶外操作最佳化地圖頁面的站點按鈕尺寸，採三欄大格排版，確保每個專屬插畫圖示下方皆可完整清晰顯示至少兩行站點／店家名稱，大幅提升點擊準確度與閱讀性。",
         bodyFontSize: 8.1)
endPage()

// ============================================================================
// PAGE 7: CURATOR CMS & PERMISSION SECURITY
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 06 · CURATOR CMS & ACCESS CONTROL", title: "策展人編輯權限管理與零程式碼後台系統", pageNum: 7)

y = drawSectionHeading("一、讀者與策展人介面分離原則", badge: "Clean UX", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
let cmsIntro = "為兼顧「一般旅人的純粹閱讀體驗」與「策展人隨時維護文案的高效率」，系統已將所有編輯與後台入口移出頂部與選單上方，統一收斂至頁面最底部的專屬管理區（#curatorBottomSection）。一般讀者瀏覽時，頂部僅保留「🏠首頁」、「人聲」、「🔊開」，首頁主視覺上的「🖼️ 換首圖」按鈕亦自動隱藏，徹底杜絕誤觸風險。"
let cmsIntroH = measureHeight(cmsIntro, width: contentW, font: tcFont(8.7), lineSpacing: 3.0)
drawText(cmsIntro, rect: CGRect(x: marginX, y: y, width: contentW, height: cmsIntroH + 4), font: tcFont(8.7), color: cInkSoft, lineSpacing: 3.0)
y += cmsIntroH + 12

y = drawSectionHeading("二、三重策展人權限驗證機制", badge: "Access Control", badgeBg: cGold, badgeFg: cGoldText, y: y)
let a3W = (contentW - 20) / 3.0
let a3H: CGFloat = 122
drawCard(x: marginX, y: y, w: a3W, h: a3H, title: "1. 底部密碼驗證", badge: "預設密碼 2026", badgeBg: cGold, badgeFg: cGoldText,
         body: "捲動至頁面最底部點擊「🔒 策展人編輯／後台管理」，彈出密碼驗證視窗。輸入正確密碼後可直接選擇解鎖「畫面直接改字」或「策展人後台表單」，且密碼可於後台隨時自行更改。",
         bg: cGoldBg, border: cGoldBorder, titleColor: cGoldText, bodyFontSize: 8.1)

drawCard(x: marginX + a3W + 10, y: y, w: a3W, h: a3H, title: "2. 專屬書籤解鎖", badge: "?admin=密碼", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "策展人只需在網址後方加上 ?admin=你的密碼 並存成個人瀏覽器書籤，使用該書籤開啟頁面即自動通過驗證並顯示底部編輯面板；一般訪客使用正常公開網址則維持完全鎖定。",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 8.1)

drawCard(x: marginX + (a3W + 10) * 2, y: y, w: a3W, h: a3H, title: "3. 隱藏手勢喚醒", badge: "連點 5 下", badgeBg: cSage, badgeFg: cSageDeep,
         body: "連點頁面最下方左側的「❖ 小說裡的風景・聲音走讀系統」文字 5 下，亦可低調喚出密碼驗證視窗；完成編修後隨時可點擊「🔒 鎖定並退出編輯」立即重新上鎖。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 8.1)
y += a3H + 16

y = drawSectionHeading("三、全站「所見即所得」編輯與資料持久化架構", badge: "WYSIWYG Persistence", badgeBg: cSage, badgeFg: cSageDeep, y: y)
y = drawTable(
    headers: ["功能模組", "運作機制與可編輯範圍", "資料持久化鍵值（localStorage）"],
    colRatios: [0.22, 0.48, 0.30],
    rows: [
        ["1. 畫面直接編輯模式\n（點字即改、免切換）", "開啟後於 capture 階段攔截所有卡片與按鈕點擊跳轉，並將原生按鈕轉為可編輯節點。從首頁標題、日本地圖地標卡、地區卡、7 條加賀路線卡、四大選單到站點台詞與營業資訊皆可直接打字，每輸入一字透過 oninput / onblur 即時存檔。", "lw_custom_btn_labels\nlw_custom_headers_v1\nlw_custom_route_ui_v1\nlw_custom_nav"],
        ["2. 策展人後台表單\n（結構化批量管理）", "支援針對每條路線編輯走讀手冊 HTML 內容、更換首圖、新增／刪除／上移下移站點順序、修改 Google Maps 定位地址、調整步數 BPM、切換音效類型及上傳單站真人 MP3。", "lw_custom_guide_*\nlw_custom_stops_v3_*\nlw_custom_banner_*"],
        ["3. 跨頁防覆蓋還原\n（100% 保留改字）", "於應用程式啟動 initDqApp()、切換路線與出發民宿、進入四大選單及所有階層切換時，自動重新載入所有已編輯的文字內容，絕不被系統預設文字覆蓋。", "後台提供「⬇️ 匯出 JSON」備份完整路線腳本，與「↺ 重設預設」還原鍵。"],
        ["4. 頻道與金鑰保存\n（社群與管理安全）", "加賀全路線共通頻道留言與回音結晶獨立保存並跨分頁同步；策展人更新後的通行密碼安全儲存於本機供下次驗證使用。", "lw_kaga_shared_channel_v1\nlw_real_voice_peers_v1\nlw_curator_password_v1"]
    ],
    startY: y, fontSize: 7.9, cellPadY: 5.5
)
y += 18

// Best Practice Dark Callout
let bpH: CGFloat = 92
fillRect(CGRect(x: marginX, y: y, width: contentW, height: bpH), color: cNavy, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: bpH), color: cGoldDeep, width: 1.2, radius: 7)
drawText("💡 策展人內容發佈工作流建議", rect: CGRect(x: marginX + 14, y: y + 11, width: contentW - 28, height: 16), font: tcFont(9.5, bold: true), color: cGold, lineSpacing: 0)
drawText("在目前的輕量純前端版本（Phase 1）中，策展人直接於瀏覽器修改的文字會 100% 永久保存於該裝置的 localStorage，重整或切換路線皆不遺失。若要將最新修訂文案同步發佈給全球所有新訪客共用，只需在後台點擊「⬇️ 匯出 JSON」交由開發流程寫入新版 index.html 並更新至 Netlify；或在 Phase 2 導入雲端資料庫（Netlify DB / Supabase）實現「線上修改即全球即時生效」。", rect: CGRect(x: marginX + 14, y: y + 31, width: contentW - 28, height: 54), font: tcFont(8.3), color: rgb(224, 232, 245), lineSpacing: 2.8)
endPage()

// ============================================================================
// PAGE 8: TECH STACK, DEPLOYMENT & ROADMAP
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "CHAPTER 07 · ARCHITECTURE & ROADMAP", title: "系統技術架構、上線現況與三階段發展藍圖", pageNum: 8)

y = drawSectionHeading("一、系統技術堆疊與部署現況", badge: "Tech Stack & Live URL", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
let t2W = (contentW - 12) / 2.0
let t2H: CGFloat = 146
drawCard(x: marginX, y: y, w: t2W, h: t2H, title: "輕量零打包單檔架構（Zero-Build SPA）",
         body: "• 前端核心：原生 HTML5 + ES6 JavaScript + Tailwind CSS，單檔封裝無需繁瑣建置環境，任何靜態伺服器拖放即可上線。\n• 音訊與語音：Web Audio API（即時節拍合成）、Web Speech API（自然人聲排序）、MediaRecorder（瀏覽器錄音）。\n• 地理與圖資：Google Maps Embed 實景定位、步行導航連結與純向量內嵌 SVG 繪圖引擎。",
         bodyFontSize: 8.1)

drawCard(x: marginX + t2W + 12, y: y, w: t2W, h: t2H, title: "目前已上線部署資訊（Live Status）",
         body: "• 託管平台：Netlify 全球 CDN（HTTPS 加密連線，手機掃碼免裝 App 立即開啟）。\n• 線上公開網址：\n  https://superb-bienenstitch-f783e2.netlify.app/\n• 策展人快速解鎖網址：\n  ...netlify.app/?admin=2026\n• 工作區路徑：scratch/literary-sound-walk/",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 8.0)
y += t2H + 14

y = drawSectionHeading("二、三階段產品演進藍圖（Product Roadmap）", badge: "Phased Evolution", badgeBg: cSage, badgeFg: cSageDeep, y: y)
let r3W = (contentW - 20) / 3.0
let r3H: CGFloat = 186
func drawRoadmapCard(x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat, topCol: NSColor, bgCol: NSColor, title: String, badge: String, badgeBg: NSColor, badgeFg: NSColor, items: [String]) {
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: bgCol, radius: 6)
    strokeRect(CGRect(x: x, y: y, width: w, height: h), color: cBorder, width: 0.9, radius: 6)
    fillRect(CGRect(x: x, y: y, width: w, height: 4.5), color: topCol, radius: 2)
    drawText(title, rect: CGRect(x: x + 9, y: y + 11, width: w - 18, height: 16), font: tcFont(9.2, bold: true), color: topCol, lineSpacing: 0)
    _ = drawPill(badge, x: x + 9, y: y + 29, bg: badgeBg, fg: badgeFg, fontSize: 7.0)
    var iy = y + 48
    for it in items {
        let th = drawText("• " + it, rect: CGRect(x: x + 9, y: iy, width: w - 18, height: 44), font: tcFont(7.8), color: cInkSoft, lineSpacing: 2.0)
        iy += th + 5
    }
}

drawRoadmapCard(x: marginX, y: y, w: r3W, h: r3H, topCol: cSageDeep, bgCol: cSageBg,
                title: "Phase 1 · MVP 公開版", badge: "已完成上線", badgeBg: cSage, badgeFg: cSageDeep,
                items: [
                    "四階層獨立頁面與精細日本列島首頁地圖",
                    "加賀 7 路線（雙民宿起點＋前後站分離）與下北澤 5 站完整導覽",
                    "26 款專屬平滑插畫與 BPM 數拍語音導讀",
                    "加賀共通頻道／下北澤分站房＆零虛擬人",
                    "底部密碼保護策展編輯區與 Netlify 上線"
                ])

drawRoadmapCard(x: marginX + r3W + 10, y: y, w: r3W, h: r3H, topCol: cBlueDeep, bgCol: cBlueBg,
                title: "Phase 2 · 雲端即時同步", badge: "建議下一階段", badgeBg: cBlue, badgeFg: cBlueDeep,
                items: [
                    "串接 Netlify DB (Postgres) 或 Supabase，策展人改字即時同步全球訪客",
                    "整合 WebRTC / LiveKit，讓加賀 7 條路線真實旅人跨手機即時語音通話",
                    "使用雲端儲存保存旅人實景打卡照與 15 秒回音結晶音檔",
                    "後端驗證升級為 Netlify Identity 帳號權限管理"
                ])

drawRoadmapCard(x: marginX + (r3W + 10) * 2, y: y, w: r3W, h: r3H, topCol: cGoldText, bgCol: cGoldBg,
                title: "Phase 3 · 商業營運擴展", badge: "中長期願景", badgeBg: cGold, badgeFg: cGoldText,
                items: [
                    "於白山台與松が丘民宿擺放專屬 QR Code 立牌，掃碼自動帶入起點",
                    "擴充繁中／日文／英文三語介面與對應語系自然人聲導讀",
                    "與手塚屋、善平、元氣村等在地店家合作打卡數位集章與優惠",
                    "將四階層走讀框架模組化複製至金澤、京都、鎌倉等日本城市"
                ])
y += r3H + 16

y = drawSectionHeading("三、預期效益與營運 KPI 衡量指標", badge: "Expected Impact", badgeBg: cGold, badgeFg: cGoldText, y: y)
y = drawTable(
    headers: ["衡量面向", "具體價值與效益說明", "建議追蹤營運指標（KPI）"],
    colRatios: [0.22, 0.42, 0.36],
    rows: [
        ["民宿旅居體驗加值", "將白山台與松が丘民宿由單純「住宿空間」升級為具備在地敘事與深度生活探索機能的「加賀旅居據點」。", "住客掃碼啟用率、單次入住平均探索站點數、民宿評論提及度。"],
        ["在地商圈與工作室導流", "透過前後站雙路線與完整營業／公休資訊，自然導流旅人造訪白山台創作工作室與周邊在地名店。", "Google Maps 步行導航點擊數、工作室及合作店家實景打卡次數。"],
        ["文學走讀社群擴散力", "藉由 15 秒回音結晶、加賀全路線共通頻道與畢業紀念書分享機制，建立自然口碑傳播與再訪循環。", "路線完走率（領取畢業證書比例）、共通頻道留言與打卡留存率。"]
    ],
    startY: y, fontSize: 8.0, cellPadY: 5.5
)
endPage()

// Finalize PDF
ctx.closePDF()
print("PDF_GENERATED_SUCCESS:", outputPath)

// Render every page to PNG for automated visual QA inspection
let previewDir = "/tmp/proposal_pdf_pages"
try? FileManager.default.createDirectory(atPath: previewDir, withIntermediateDirectories: true)
if let pdfDoc = PDFDocument(url: pdfURL) {
    print("PAGE_COUNT:", pdfDoc.pageCount)
    for i in 0..<pdfDoc.pageCount {
        if let page = pdfDoc.page(at: i) {
            let thumb = page.thumbnail(of: NSSize(width: 900, height: 1273), for: .mediaBox)
            if let tiff = thumb.tiffRepresentation,
               let rep = NSBitmapImageRep(data: tiff),
               let png = rep.representation(using: .png, properties: [:]) {
                let p = "\(previewDir)/page_\(i + 1).png"
                try? png.write(to: URL(fileURLWithPath: p))
            }
        }
    }
    print("PREVIEWS_EXPORTED")
}
