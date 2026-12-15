import Cocoa
import CoreGraphics
import PDFKit

// ============================================================================
// 《小說裡的風景》系統設計式樣書（Design Specification v2.0）PDF 產生器
// 尺寸：A4 直式 (595.28 x 841.89 pt) ｜ 全 6 頁完整技術規格書
// ============================================================================

let baseDir = "/Users/zero305/.gemini/antigravity/scratch/小說裡的風景"
let outputPath = "\(baseDir)/docs/小說裡的風景_設計式樣書.pdf"

let pageW: CGFloat = 595.28
let pageH: CGFloat = 841.89
let marginX: CGFloat = 40.0
let contentW: CGFloat = pageW - marginX * 2 // 515.28 pt
let totalPages = 6

var mediaBox = CGRect(x: 0, y: 0, width: pageW, height: pageH)
let pdfURL = URL(fileURLWithPath: outputPath)
guard let ctx = CGContext(pdfURL as CFURL, mediaBox: &mediaBox, nil) else {
    fatalError("無法建立 PDF 繪圖環境")
}

func rgb(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> NSColor {
    NSColor(calibratedRed: r/255.0, green: g/255.0, blue: b/255.0, alpha: a)
}

let cMidnight   = rgb(6, 9, 20)
let cNavy       = rgb(13, 22, 42)
let cNavyMid    = rgb(24, 38, 68)
let cNavyAccent = rgb(30, 50, 89)
let cGold       = rgb(230, 216, 168)
let cGoldDeep   = rgb(196, 160, 68)
let cGoldText   = rgb(105, 76, 12)
let cGoldBg     = rgb(253, 250, 241)
let cGoldBorder = rgb(228, 211, 158)
let cSage       = rgb(168, 213, 186)
let cSageDeep   = rgb(36, 122, 74)
let cSageBg     = rgb(243, 251, 246)
let cSageBorder = rgb(181, 222, 197)
let cBlue       = rgb(168, 200, 224)
let cBlueDeep   = rgb(30, 92, 148)
let cBlueBg     = rgb(243, 248, 253)
let cBlueBorder = rgb(186, 213, 235)
let cPink       = rgb(222, 179, 200)
let cPinkDeep   = rgb(148, 52, 98)
let cPinkBg     = rgb(253, 245, 249)
let cPinkBorder = rgb(230, 194, 212)
let cInk        = rgb(24, 33, 48)
let cInkSoft    = rgb(62, 75, 96)
let cMuted      = rgb(108, 122, 144)
let cBorder     = rgb(210, 219, 232)
let cLightBg    = rgb(246, 248, 252)
let cWhite      = rgb(255, 255, 255)

func tcFont(_ size: CGFloat, bold: Bool = false) -> NSFont {
    let name = bold ? "PingFangTC-Semibold" : "PingFangTC-Regular"
    return NSFont(name: name, size: size) ?? (bold ? NSFont.boldSystemFont(ofSize: size) : NSFont.systemFont(ofSize: size))
}
func monoFont(_ size: CGFloat, bold: Bool = false) -> NSFont {
    NSFont(name: bold ? "Menlo-Bold" : "Menlo-Regular", size: size) ?? NSFont.monospacedSystemFont(ofSize: size, weight: bold ? .bold : .regular)
}

func beginPage() {
    ctx.beginPDFPage(nil)
    ctx.saveGState()
    ctx.translateBy(x: 0, y: pageH)
    ctx.scaleBy(x: 1.0, y: -1.0)
    NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: true)
}
func endPage() {
    NSGraphicsContext.current = nil
    ctx.restoreGState()
    ctx.endPDFPage()
}
func fillRect(_ rect: CGRect, color: NSColor, radius: CGFloat = 0) {
    color.setFill()
    (radius > 0 ? NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius) : NSBezierPath(rect: rect)).fill()
}
func strokeRect(_ rect: CGRect, color: NSColor, width: CGFloat = 1.0, radius: CGFloat = 0) {
    color.setStroke()
    let p = radius > 0 ? NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius) : NSBezierPath(rect: rect)
    p.lineWidth = width
    p.stroke()
}
func drawLine(from p1: CGPoint, to p2: CGPoint, color: NSColor, width: CGFloat = 1.0) {
    color.setStroke()
    let p = NSBezierPath(); p.move(to: p1); p.line(to: p2); p.lineWidth = width; p.stroke()
}
func makeAttrs(font: NSFont, color: NSColor, align: NSTextAlignment = .left, lineSpacing: CGFloat = 2.8) -> [NSAttributedString.Key: Any] {
    let st = NSMutableParagraphStyle()
    st.alignment = align; st.lineSpacing = lineSpacing; st.lineBreakMode = .byWordWrapping
    return [.font: font, .foregroundColor: color, .paragraphStyle: st]
}
func measureHeight(_ text: String, width: CGFloat, font: NSFont, lineSpacing: CGFloat = 2.8) -> CGFloat {
    let r = (text as NSString).boundingRect(with: CGSize(width: width, height: 2000), options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: makeAttrs(font: font, color: cInk, lineSpacing: lineSpacing))
    return ceil(r.height)
}
@discardableResult
func drawText(_ text: String, rect: CGRect, font: NSFont, color: NSColor = cInk, align: NSTextAlignment = .left, lineSpacing: CGFloat = 2.8) -> CGFloat {
    (text as NSString).draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: makeAttrs(font: font, color: color, align: align, lineSpacing: lineSpacing))
    return measureHeight(text, width: rect.width, font: font, lineSpacing: lineSpacing)
}
func drawPill(_ text: String, x: CGFloat, y: CGFloat, bg: NSColor, fg: NSColor, fontSize: CGFloat = 7.4) -> CGFloat {
    let f = tcFont(fontSize, bold: true)
    let sz = (text as NSString).size(withAttributes: [.font: f])
    let w = ceil(sz.width) + 12, h = ceil(sz.height) + 4
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: bg, radius: 4)
    (text as NSString).draw(in: CGRect(x: x, y: y + 1.5, width: w, height: h), withAttributes: makeAttrs(font: f, color: fg, align: .center, lineSpacing: 0))
    return w
}

func drawPageChrome(kicker: String, title: String, pageNum: Int) -> CGFloat {
    fillRect(CGRect(x: 0, y: 0, width: pageW, height: pageH), color: cWhite)
    let headerH: CGFloat = 66
    fillRect(CGRect(x: 0, y: 0, width: pageW, height: headerH), color: cNavy)
    fillRect(CGRect(x: 0, y: headerH, width: pageW, height: 3), color: cBlue)
    drawText(kicker, rect: CGRect(x: marginX, y: 14, width: 380, height: 14), font: monoFont(7.5, bold: true), color: cBlue, lineSpacing: 0)
    drawText(title, rect: CGRect(x: marginX, y: 30, width: 410, height: 24), font: tcFont(14.0, bold: true), color: cWhite, lineSpacing: 0)
    drawText("《小說裡的風景》\n系統設計式樣書 v2.0", rect: CGRect(x: pageW - marginX - 115, y: 19, width: 115, height: 34), font: tcFont(7.8), color: cGold, align: .right, lineSpacing: 2.5)

    let footerH: CGFloat = 28
    let fy = pageH - footerH
    fillRect(CGRect(x: 0, y: fy, width: pageW, height: footerH), color: cLightBg)
    drawLine(from: CGPoint(x: 0, y: fy), to: CGPoint(x: pageW, y: fy), color: cBorder, width: 0.8)
    drawText("小說裡的風景 — 系統設計式樣書（Design Specification v2.0 · 模組化架構版）", rect: CGRect(x: marginX, y: fy + 8, width: 390, height: 14), font: tcFont(7.6), color: cMuted, lineSpacing: 0)
    drawText(String(format: "Page %02d / %02d", pageNum, totalPages), rect: CGRect(x: pageW - marginX - 80, y: fy + 8, width: 80, height: 14), font: monoFont(7.6, bold: true), color: cInkSoft, align: .right, lineSpacing: 0)
    return headerH + 18
}

func drawSectionHeading(_ title: String, badge: String? = nil, badgeBg: NSColor = cNavyAccent, badgeFg: NSColor = cWhite, y: CGFloat) -> CGFloat {
    fillRect(CGRect(x: marginX, y: y + 2, width: 4, height: 14), color: cBlueDeep, radius: 1)
    drawText(title, rect: CGRect(x: marginX + 10, y: y, width: contentW - 120, height: 20), font: tcFont(11.4, bold: true), color: cNavy, lineSpacing: 0)
    if let b = badge {
        let f = tcFont(7.3, bold: true)
        let pw = ceil((b as NSString).size(withAttributes: [.font: f]).width) + 12
        _ = drawPill(b, x: marginX + contentW - pw, y: y + 1, bg: badgeBg, fg: badgeFg, fontSize: 7.3)
    }
    return y + 22
}

func drawTable(headers: [String], colRatios: [CGFloat], rows: [[String]], startY: CGFloat, fontSize: CGFloat = 7.8, cellPadY: CGFloat = 4.2, monoFirst: Bool = false) -> CGFloat {
    var y = startY
    let widths = colRatios.map { $0 * contentW }
    var xs: [CGFloat] = []; var cx = marginX
    for w in widths { xs.append(cx); cx += w }

    let headH: CGFloat = 20
    fillRect(CGRect(x: marginX, y: y, width: contentW, height: headH), color: cNavy)
    for (i, h) in headers.enumerated() {
        drawText(h, rect: CGRect(x: xs[i] + 5, y: y + 4.5, width: widths[i] - 10, height: headH - 5), font: tcFont(fontSize, bold: true), color: cWhite, lineSpacing: 1.5)
    }
    y += headH

    for (rIdx, row) in rows.enumerated() {
        var maxH: CGFloat = 12
        for (cIdx, val) in row.enumerated() {
            let f = (cIdx == 0) ? (monoFirst ? monoFont(fontSize - 0.5, bold: true) : tcFont(fontSize, bold: true)) : tcFont(fontSize)
            let h = measureHeight(val, width: widths[cIdx] - 10, font: f, lineSpacing: 2.0)
            if h > maxH { maxH = h }
        }
        let rh = maxH + cellPadY * 2
        fillRect(CGRect(x: marginX, y: y, width: contentW, height: rh), color: rIdx % 2 == 0 ? cWhite : cLightBg)
        strokeRect(CGRect(x: marginX, y: y, width: contentW, height: rh), color: cBorder, width: 0.5)
        for (cIdx, val) in row.enumerated() {
            if cIdx > 0 { drawLine(from: CGPoint(x: xs[cIdx], y: y), to: CGPoint(x: xs[cIdx], y: y + rh), color: cBorder, width: 0.5) }
            let f = (cIdx == 0) ? (monoFirst ? monoFont(fontSize - 0.5, bold: true) : tcFont(fontSize, bold: true)) : tcFont(fontSize)
            let col = (cIdx == 0) ? cNavyAccent : cInk
            drawText(val, rect: CGRect(x: xs[cIdx] + 5, y: y + cellPadY, width: widths[cIdx] - 10, height: rh - cellPadY + 2), font: f, color: col, lineSpacing: 2.0)
        }
        y += rh
    }
    return y
}

func drawCard(x: CGFloat, y: CGFloat, w: CGFloat, h: CGFloat, title: String, badge: String? = nil, badgeBg: NSColor = cBlue, badgeFg: NSColor = cBlueDeep, body: String, bg: NSColor = cWhite, border: NSColor = cBorder, titleColor: NSColor = cNavyAccent, bodyFontSize: CGFloat = 8.0) {
    fillRect(CGRect(x: x, y: y, width: w, height: h), color: bg, radius: 6)
    strokeRect(CGRect(x: x, y: y, width: w, height: h), color: border, width: 0.9, radius: 6)
    var curY = y + 8
    if let b = badge {
        let f = tcFont(6.9, bold: true)
        let pw = ceil((b as NSString).size(withAttributes: [.font: f]).width) + 10
        _ = drawPill(b, x: x + w - pw - 8, y: curY - 1, bg: badgeBg, fg: badgeFg, fontSize: 6.9)
        drawText(title, rect: CGRect(x: x + 9, y: curY, width: w - pw - 22, height: 16), font: tcFont(9.2, bold: true), color: titleColor, lineSpacing: 1.5)
    } else {
        drawText(title, rect: CGRect(x: x + 9, y: curY, width: w - 18, height: 16), font: tcFont(9.2, bold: true), color: titleColor, lineSpacing: 1.5)
    }
    curY += 18
    drawText(body, rect: CGRect(x: x + 9, y: curY, width: w - 18, height: h - 28), font: tcFont(bodyFontSize), color: cInkSoft, lineSpacing: 2.4)
}

// ============================================================================
// PAGE 1: OVERVIEW & MODULAR FILE ARCHITECTURE
// ============================================================================
beginPage()
var y = drawPageChrome(kicker: "SPEC 01 · SYSTEM ARCHITECTURE & MODULARIZATION", title: "一、系統概要與模組化檔案架構規格", pageNum: 1)

// Summary dark banner
let topBoxH: CGFloat = 78
fillRect(CGRect(x: marginX, y: y, width: contentW, height: topBoxH), color: cMidnight, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: topBoxH), color: cBlue, width: 1.3, radius: 7)
drawText("SYSTEM DESIGN SPECIFICATION v2.0  ·  零打包模組化靜態前端架構", rect: CGRect(x: marginX + 12, y: y + 10, width: contentW - 24, height: 15), font: monoFont(8.2, bold: true), color: cGold, lineSpacing: 0)
drawText("本設計式樣書定義《小說裡的風景：日本聲音走讀平台》模組化重構後之完整檔案分工、四階層畫面規格、資料結構（Schema）、核心功能流程、localStorage 持久化鍵值與策展人安全權限規範。系統在保留 100% 既有功能與既有資料相容性的前提下，將原 4,960 行單檔精簡拆分為 15 個單一職責檔案，無需建置工具即可本地執行或部署至 Netlify。", rect: CGRect(x: marginX + 12, y: y + 28, width: contentW - 24, height: 46), font: tcFont(8.0), color: rgb(222, 232, 245), lineSpacing: 2.4)
y += topBoxH + 12

y = drawSectionHeading("1.1 重構精簡效益對比", badge: "Refactor Metrics", badgeBg: cSage, badgeFg: cSageDeep, y: y)
y = drawTable(
    headers: ["衡量項目", "重構前（單檔版）", "重構後（模組化 v2.0）", "工程維護效益"],
    colRatios: [0.22, 0.22, 0.24, 0.32],
    rows: [
        ["入口 HTML 體積", "4,960 行 / 492 KB", "655 行 / 55.8 KB", "主頁精簡 86.8%，僅留純粹四階層結構與 Modal"],
        ["主視覺圖檔管理", "Base64 內嵌 195 KB", "獨立 assets/stage_banner.jpg", "抽離二進位圖片，換圖免改 HTML"],
        ["模組與檔案數量", "1 個巨型單檔", "15 個獨立職責檔案", "每個功能獨立成檔，修改互不干擾"],
        ["建置與部署門檻", "靜態 HTML 拖放", "維持 Zero-Build 靜態載入", "免 Node/Webpack，支援本地與 Netlify 拖放"]
    ],
    startY: y, fontSize: 7.7, cellPadY: 4.0
)
y += 12

y = drawSectionHeading("1.2 檔案目錄與各模組職責明細（web/）", badge: "15 Modular Files", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["檔案路徑", "行數", "層級", "核心職責與負責功能"],
    colRatios: [0.24, 0.08, 0.13, 0.55],
    rows: [
        ["index.html", "655", "視圖骨架", "頂部標題列、4 階層 8 組 <section> 視圖、底部策展管理區、3 組 Modal 與腳本載入入口"],
        ["css/style.css", "109", "樣式系統", "純白視窗框（#fff）、莫蘭迪淡彩字色、未選灰階／選中彩色濾鏡、直接編輯虛線樣式"],
        ["assets/stage_banner.jpg", "143KB", "靜態圖資", "首頁主視覺與走讀手冊預設街景圖（自原本 195KB Base64 抽離）"],
        ["data/icons.js", "296", "資料圖資", "8 款 UI 導覽圖示＋26 款巡禮站點專屬平滑向量 SVG 路徑與 DataURL 建構器"],
        ["data/japan-map.js", "131", "資料圖資", "首頁高精細真實海岸線日本列島 SVG 地圖（高亮石川縣與東京都）"],
        ["data/shimokitazawa.js", "140", "資料圖資", "東京・下北澤雙推理小說聖地巡禮（全 5 站完整導讀、BPM、營業資訊）"],
        ["data/kaga.js", "930", "資料圖資", "石川・加賀溫泉鄉 7 條路線與白山台／松が丘雙民宿出發點變體資料"],
        ["js/state.js", "174", "核心狀態", "全域狀態管理、DOM/Storage 工具函式、地區與雙民宿路線切換重組引擎"],
        ["js/audio.js", "203", "核心音訊", "Web Audio 節拍音效合成器、TTS 自然人聲排序、麥克風錄音與 MP3 上傳"],
        ["js/navigation.js", "210", "導覽層", "四階層獨立頁面切換、動態返回列、路徑選擇頁與四大選單動態渲染"],
        ["js/walk.js", "140", "功能模組", "數拍走讀三階段狀態機（導讀➔數拍➔抵達）、打字機字幕、拉之鏡今昔對照"],
        ["js/map.js", "83", "功能模組", "Google Maps 實景 iframe 定位、雙行站點按鈕、步行導航連結與重點店家圖鑑"],
        ["js/discuss.js", "265", "功能模組", "心得討論（加賀全 7 路線共通頻道／下北澤分站房、零虛擬人、語音／打卡／畢業書）"],
        ["js/curator.js", "404", "權限編輯", "策展人三重驗證、全站點字直接編輯（WYSIWYG）、點擊攔截與 localStorage 保存"],
        ["js/studio.js", "168", "後台管理", "策展人後台表單、站點增刪與上下排序、換首圖、JSON 匯出與重設預設"],
        ["js/main.js", "35", "啟動入口", "DOMContentLoaded 應用程式初始化順序協調與預設狀態啟動"]
    ],
    startY: y, fontSize: 7.4, cellPadY: 3.1, monoFirst: true
)
endPage()

// ============================================================================
// PAGE 2: LOAD ORDER, SCREEN TRANSITIONS & UI SPEC
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "SPEC 02 · LOAD DEPENDENCIES & SCREEN SPECIFICATION", title: "二、腳本載入相依與四階層畫面規格", pageNum: 2)

y = drawSectionHeading("2.1 腳本載入相依順序（Zero-Build Script Pipeline）", badge: "Load Order", badgeBg: cBlue, badgeFg: cBlueDeep, y: y)
let pipeH: CGFloat = 104
fillRect(CGRect(x: marginX, y: y, width: contentW, height: pipeH), color: cMidnight, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: pipeH), color: cNavyAccent, width: 1.2, radius: 7)

let layers: [(String, String, NSColor)] = [
    ("Layer 1 · 資料與圖資", "data/icons.js\ndata/japan-map.js\ndata/shimokitazawa.js\ndata/kaga.js", cGold),
    ("Layer 2 · 核心狀態音訊", "js/state.js\njs/audio.js", cSage),
    ("Layer 3 · 四階層功能", "js/navigation.js\njs/walk.js\njs/map.js\njs/discuss.js", cBlue),
    ("Layer 4 · 權限與啟動", "js/curator.js\njs/studio.js\njs/main.js", cPink)
]
let lw = (contentW - 24 - 45) / 4.0
for (i, ly) in layers.enumerated() {
    let lx = marginX + 12 + CGFloat(i) * (lw + 15)
    fillRect(CGRect(x: lx, y: y + 12, width: lw, height: 80), color: cNavyMid, radius: 5)
    strokeRect(CGRect(x: lx, y: y + 12, width: lw, height: 80), color: ly.2, width: 1.2, radius: 5)
    drawText(ly.0, rect: CGRect(x: lx + 4, y: y + 17, width: lw - 8, height: 14), font: tcFont(7.6, bold: true), color: ly.2, align: .center, lineSpacing: 0)
    drawLine(from: CGPoint(x: lx + 6, y: y + 32), to: CGPoint(x: lx + lw - 6, y: y + 32), color: rgb(255, 255, 255, 0.2), width: 0.6)
    drawText(ly.1, rect: CGRect(x: lx + 6, y: y + 36, width: lw - 12, height: 52), font: monoFont(6.8), color: rgb(228, 236, 246), lineSpacing: 2.2)
    if i < 3 {
        let ax = lx + lw + 2
        drawLine(from: CGPoint(x: ax, y: y + 52), to: CGPoint(x: ax + 9, y: y + 52), color: ly.2, width: 1.5)
        let tri = NSBezierPath()
        tri.move(to: CGPoint(x: ax + 7, y: y + 48.5)); tri.line(to: CGPoint(x: ax + 12, y: y + 52)); tri.line(to: CGPoint(x: ax + 7, y: y + 55.5)); tri.close()
        ly.2.setFill(); tri.fill()
    }
}
y += pipeH + 14

y = drawSectionHeading("2.2 視圖（Section）與彈窗（Modal）規格表", badge: "8 Views + 3 Modals", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["DOM ID", "所屬階層", "主控模組", "顯示內容與互動規則"],
    colRatios: [0.22, 0.14, 0.17, 0.47],
    rows: [
        ["#view-home", "第 1 層首頁", "japan-map.js\nnavigation.js", "首圖、概要、高精細日本列島 SVG 地圖、石川／東京可點擊＆可編輯地標卡與雙舞台卡片。"],
        ["#view-routes", "第 2 層選路徑", "navigation.js", "石川篇顯示雙民宿出發點切換器與 7 條路線預覽卡；東京篇顯示下北澤雙小說路線卡。"],
        ["#view-hub", "第 3 層四選單", "navigation.js", "選定路線總覽、雙民宿快切（僅前後站顯示）、4 格狀態列與 2×2 四大功能獨立入口。"],
        ["#view-guide", "第 4 層手冊", "state.js", "舞台街景圖、背景介紹、路線動線或雙小說介紹、一鍵從第 1 站啟動「數拍走讀」。"],
        ["#view-walk", "第 4 層走讀", "walk.js\naudio.js", "站點切換、三階段指令、說書打字字幕、BPM 步數進度、拉之鏡今昔對照與營業資訊。"],
        ["#view-map", "第 4 層地圖", "map.js", "篩選器、三欄雙行專屬插畫按鈕、Google Maps 實景 iframe、步行導航連結與店家圖鑑。"],
        ["#view-discuss", "第 4 層討論", "discuss.js", "本站金句／思考題、即時語音頻道（零虛擬人）、15 秒回音結晶、文字打卡＆畢業書。"],
        ["#view-studio", "策展後台專頁", "studio.js\ncurator.js", "需密碼解鎖；支援修改通行密碼、編輯手冊與各站詳細資料、增刪排序站點與匯出 JSON。"],
        ["#curatorAuthModal", "權限驗證彈窗", "curator.js", "輸入策展人通行密碼（預設 2026），通過後可直達「畫面直接改字」或「後台表單」。"],
        ["#voiceModal", "聲線設定彈窗", "audio.js", "切換系統神經網路中文人聲、調整語速與音調、試聽、麥克風直錄或上傳單站 MP3。"],
        ["#victoryModal", "完走紀念彈窗", "discuss.js", "依目前地區與路線動態統計日期、攻略站數、累計步數與專屬稱號。"]
    ],
    startY: y, fontSize: 7.5, cellPadY: 3.6, monoFirst: true
)
y += 14

y = drawSectionHeading("2.3 頂部動態返回列與底部策展管理區狀態矩陣", badge: "Navigation Rules", badgeBg: cGold, badgeFg: cGoldText, y: y)
y = drawTable(
    headers: ["當前頁面 / 權限狀態", "#hierarchyNavBar", "左側返回鍵文案", "右側快捷鍵", "底部管理區 / 換首圖"],
    colRatios: [0.20, 0.16, 0.22, 0.18, 0.24],
    rows: [
        ["view-home（首頁）", "隱藏", "—", "隱藏", "依解鎖狀態切換"],
        ["view-routes（路徑頁）", "顯示", "◀ 返回日本地圖首頁", "隱藏", "依解鎖狀態切換"],
        ["view-hub（四選單）", "顯示", "◀ 重新選擇走讀路徑", "隱藏", "依解鎖狀態切換"],
        ["第 4 層專頁 / 後台", "顯示", "◀ 返回四大功能選單", "🗺️換路徑 / ❖四選單", "依解鎖狀態切換"],
        ["未解鎖（一般旅人）", "正常運作", "頂部僅留首頁/人聲/音效", "無任何編輯鈕", "底部僅顯示鎖頭；隱藏換首圖"],
        ["已解鎖（策展人）", "正常運作", "開啟編輯時顯示黃綠提示列", "含快速換頁/換站鈕", "展開底部雙編輯按鈕＋顯示換首圖"]
    ],
    startY: y, fontSize: 7.5, cellPadY: 3.6
)
endPage()

// ============================================================================
// PAGE 3: DATA SCHEMA & ASSET SPECIFICATION
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "SPEC 03 · DATA SCHEMA & VECTOR ASSET SPEC", title: "三、資料結構定義與靜態圖資規格", pageNum: 3)

y = drawSectionHeading("3.1 巡禮站點物件規格（Stop Object Schema）", badge: "data/kaga.js & shimokitazawa.js", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["欄位名稱", "資料型別", "必填", "規格說明與系統使用位置"],
    colRatios: [0.20, 0.14, 0.08, 0.58],
    rows: [
        ["id", "number", "✓", "站點序號識別碼（0 起算），供資料陣列參考。"],
        ["title", "string", "✓", "完整站點名稱（例：第 7 站：米其林必比登燒肉「手塚屋」），顯示於選單、詳情與後台。"],
        ["shortTitle", "string", "選", "地圖三欄按鈕專用簡稱，內含 \\n 強制顯示兩行字，避免手機小螢幕文字擠壓。"],
        ["gmapQuery", "string", "✓", "Google Maps iframe 定位與步行導航 URL 參數，支援日文店名或精確地址。"],
        ["coord", "string", "✓", "顯示於數拍走讀視窗右上角的座標或門牌地址字串。"],
        ["lmKey", "string", "✓", "對應 data/icons.js 內 ILLUST_PATHS 的專屬向量圖示鍵名（如 kaga_tezuka）。"],
        ["bookKey / bookName", "string", "✓", "作品篩選鍵（both / rock / ghost）與站點分類副標文字。"],
        ["hours / holiday", "string", "選", "營業時間與休假日（渲染於數拍走讀拉之鏡與地圖頁站點詳情／店家圖鑑）。"],
        ["services", "string", "選", "營業項目與特色內容摘要，缺省時回退顯示 bookName。"],
        ["steps / bpm / sfx", "num / str", "✓", "階段 2 散步目標步數、節拍速度（40~180 BPM）與音效類型（step / crossing / rock）。"],
        ["intro / arrival", "string", "✓", "階段 1 耳機故事導讀文稿、階段 3 抵達定點之右前方場景揭示台詞。"],
        ["nowDesc / pastDesc", "string", "✓", "拉之鏡「眼前實景」與「昔日記憶／作品背景」雙模式對照敘述。"],
        ["quote / question", "string", "✓", "心得討論頁頂部顯示之金句摘錄與開放式共讀思考題。"],
        ["customAudioUrl", "str | null", "✓", "單站真人錄音或上傳 MP3 之 ObjectURL，有值時於階段 1 取代系統 TTS。"],
        ["crystals / chats", "Array", "✓", "下北澤分站語音回音結晶與文字／照片打卡紀錄（初始皆為空陣列 []，零虛擬人）。"]
    ],
    startY: y, fontSize: 7.5, cellPadY: 3.4, monoFirst: true
)
y += 14

y = drawSectionHeading("3.2 加賀雙民宿起點組裝與向量圖資規格", badge: "Route & SVG Spec", badgeBg: cGold, badgeFg: cGoldText, y: y)
let c3W = (contentW - 12) / 2.0
let c3H: CGFloat = 172
drawCard(x: marginX, y: y, w: c3W, h: c3H, title: "雙民宿動態組裝演算法（rebuildKagaStationStops）",
         body: "• 起點變數：currentKagaStartKey 支援 \"hakusandai\"（白山台8-112）與 \"matsugaoka\"（松ヶ丘1-14-7）。\n• 路線 ① station_back（8站）：\n  [起點民宿(A/B), 第二民宿(B/A), ...kagaBackIndividualStops(6站)]\n• 路線 ② station_front（9站）：\n  [起點民宿(A/B), ...kagaFrontIndividualStops(8站)]\n• 編輯保護：每次重組完畢皆立即呼叫 applySavedStopsToRouteArray()，還原該起點與路線曾編輯的站點內容，確保永不覆蓋。",
         bg: cGoldBg, border: cGoldBorder, titleColor: cGoldText, bodyFontSize: 7.8)

drawCard(x: marginX + c3W + 12, y: y, w: c3W, h: c3H, title: "平滑向量插畫與日本地圖規格",
         body: "• data/icons.js：統一 64×64 viewBox 向量路徑，透過 svgToDataUrl(path, color) 動態轉為 UTF-8 DataURL。\n  - 8 款 UI 導覽圖示（暖金 #e6d8a8）：guide, walk, map, discuss, teleport, mic, crystal, trophy。\n  - 26 款專屬站點圖示（冰川藍 #a8c8e0）：涵蓋下北澤 5 站、加賀前後站 16 站與 5 大溫泉支線。\n• data/japan-map.js：380×315 真實海岸線 SVG（含本州／北海道／四國／九州／離島／沖繩附圖框），由 renderHomeJapanMap() 注入 #homeJapanMapSlot。",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 7.8)
endPage()

// ============================================================================
// PAGE 4: CORE MODULE FUNCTION SPECIFICATIONS
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "SPEC 04 · CORE FUNCTIONAL MODULES", title: "四、核心功能模組詳細設計規格", pageNum: 4)

y = drawSectionHeading("4.1 音訊合成與自然人聲模組（js/audio.js）", badge: "Web Audio + TTS", badgeBg: cBlue, badgeFg: cBlueDeep, y: y)
y = drawTable(
    headers: ["函式 / 元件", "觸發時機", "技術實作參數與規格"],
    colRatios: [0.24, 0.22, 0.54],
    rows: [
        ["playTone() / playDqTextBlip()", "點擊按鈕 / 打字機每 5 字", "透過 Web Audio OscillatorNode 合成 sine 640Hz、時長 30ms、音量 0.025 的柔和提示音。"],
        ["play8BitStepBeat(sfx, n)", "數拍走讀每踏出 1 步", "crossing：880/698.46Hz 方波警鈴；rock：150/300→55Hz 三角波鼓點；step：523/392→180Hz 步伐音。"],
        ["playDqFanfare()", "抵達場景 / 解鎖 / 存檔", "依序播放 C5(523.25)→E5(659.25)→G5(783.99)→C6(1046.50) 四音上行方波號角。"],
        ["initNaturalVoices()", "初始化 / 語音清單變更", "篩選中文語系，依 Neural/Natural(+50)、Xiaoxiao/HsiaoChen(+45)、Siri/Premium(+40)、Google(+30)、zh-TW(+15) 排序。"],
        ["speakAndThen(txt, cb)", "導讀與抵達台詞播報", "階段 1 若有 customAudioUrl 優先播真人音軌；否則依標點斷句逐段播報，播畢觸發回呼自動切換下一階段。"],
        ["toggleRecordStopNarration()", "聲線視窗點擊錄音", "使用 navigator.mediaDevices.getUserMedia + MediaRecorder 錄製 audio/webm 並套用為當前站點音軌。"]
    ],
    startY: y, fontSize: 7.6, cellPadY: 3.8, monoFirst: true
)
y += 14

y = drawSectionHeading("4.2 數拍走讀與地圖定位模組（js/walk.js & js/map.js）", badge: "Walk & Map Engine", badgeBg: cSage, badgeFg: cSageDeep, y: y)
let w2W = (contentW - 12) / 2.0
let w2H: CGFloat = 136
drawCard(x: marginX, y: y, w: w2W, h: w2H, title: "數拍走讀狀態機（js/walk.js）", badge: "3-Stage FSM", badgeBg: cSage, badgeFg: cSageDeep,
         body: "• 狀態流轉：intro（情境導讀）➔ beats（以 60000 / bpm ms 遞增步數並播音效）➔ 延遲 550ms 自動進入 arrival（亮起右前方場景提示＋號角＋抵達台詞）。\n• 安全中止：stopWalkAudio() 同步清除 stepTimer、typeTimer、speechSynthesis 與 activeHtmlAudio，防止多重音訊重疊。\n• 拉之鏡對照：switchMirror('now'|'past') 即時切換現代實景／昔日描寫，並同步渲染營業時間、休假日與營業項目。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 7.9)

drawCard(x: marginX + w2W + 12, y: y, w: w2W, h: w2H, title: "Google 實景地圖模組（js/map.js）", badge: "Maps Embed", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "• 雙行按鈕網格：renderPixelMap() 依篩選條件渲染 grid-cols-3 站點按鈕，每個按鈕包含專屬向量圖示與兩行店名，選中套用 .active 呈現彩色。\n• 實景嵌入定位：focusGoogleMapOn() 更新 iframe 指向 maps.google.com?q=...&z=17&output=embed&hl=zh-TW。\n• 步行導航與圖鑑：提供 Google Maps Walking Deep Link、瞬間移動至該站走讀，並於下方列出全路線店家營業圖鑑。",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 7.9)
y += w2H + 14

y = drawSectionHeading("4.3 社群討論頻道路由與零虛擬使用者規格（js/discuss.js）", badge: "Shared vs Per-Stop", badgeBg: cPink, badgeFg: cPinkDeep, y: y)
y = drawTable(
    headers: ["控制項目", "石川・加賀溫泉鄉（currentArea='kaga'）", "東京・下北澤（currentArea='shimokita'）"],
    colRatios: [0.22, 0.39, 0.39],
    rows: [
        ["討論資料來源", "全域單一物件 kagaSharedChannel（全 7 路線、全站點共享同一個文字／結晶／打卡牆）。", "各站獨立物件 questStops[curStopIdx]（維持原狀，5 站各自獨立不互相劇透）。"],
        ["即時語音房間鍵", "統一房間鍵 \"kaga_shared_all_routes\"，不論在哪條加賀路線開麥皆會進入同一房間。", "分站房間鍵 \"shimokita_stop_\" + curStopIdx，僅與同站旅人連線。"],
        ["發言者位置標籤", "自動附加目前路線與站點（例：你 (路線 ①・手塚屋)），方便跨路線旅人辨識位置。", "顯示「你 (下北澤巡禮者)」或「你 (實景打卡)」。"],
        ["零虛擬使用者規則", "無真實開麥使用者時 statOnline = 0，顯示「目前頻道內尚無在線語音使用者」引導提示。", "自動過濾 LEGACY_VIRTUAL_USERS 舊假帳號；無真實留言時顯示空狀態提示。"],
        ["跨分頁即時同步", "透過 BroadcastChannel('lw_shared_discuss_bus_v1') 與 storage 事件即時刷新。", "透過 60 秒在線心跳 TTL 過濾逾時紀錄，beforeunload 自動離線清除。"]
    ],
    startY: y, fontSize: 7.5, cellPadY: 4.0
)
endPage()

// ============================================================================
// PAGE 5: STORAGE & CURATOR SECURITY SPECIFICATION
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "SPEC 05 · PERSISTENCE & CURATOR ACCESS CONTROL", title: "五、資料持久化（localStorage）與策展權限規格", pageNum: 5)

y = drawSectionHeading("5.1 localStorage 鍵值規格總表（100% 向下相容既有編輯）", badge: "10 Storage Keys", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["Storage Key", "格式", "維護模組", "資料內容與還原時機"],
    colRatios: [0.27, 0.11, 0.14, 0.48],
    rows: [
        ["lw_custom_btn_labels", "JSON Map", "curator.js", "儲存所有靜態標題、按鈕、首頁與路線卡片自訂 HTML；於每次畫面切換時還原。"],
        ["lw_custom_headers_v1", "JSON Map", "curator.js", "依階層情境鍵（home / routes_* / route_*）獨立保存頂部主副標題，避免互蓋。"],
        ["lw_custom_route_ui_v1", "JSON Map", "curator.js", "依路線鍵（rk）保存四大選單標題、起點摘要與地圖視窗標題。"],
        ["lw_custom_nav", "JSON Obj", "curator.js\nstudio.js", "儲存四大核心功能名稱（n1~n4：手冊／走讀／地圖／討論）。"],
        ["lw_custom_guide_<rk>", "JSON Obj", "curator.js\nstudio.js", "儲存各路線走讀手冊舞台說明、路線導讀 HTML 與底部出發按鈕文案。"],
        ["lw_custom_stops_v3_<rk>", "JSON Arr", "state.js\nstudio.js", "儲存各路線完整站點陣列（標題、台詞、營業資訊、下北澤分站留言）。"],
        ["lw_custom_banner_<area>", "DataURL", "studio.js", "儲存策展人上傳的自訂首頁／舞台街景圖片 Base64 DataURL。"],
        ["lw_kaga_shared_channel_v1", "JSON Obj", "discuss.js", "保存加賀全 7 條路線共通頻道的 { crystals: [], chats: [] } 真實紀錄。"],
        ["lw_real_voice_peers_v1", "JSON Map", "discuss.js", "保存各語音房間真實開麥連線者陣列，前端讀取時過濾超過 60 秒之過期節點。"],
        ["lw_curator_password_v1", "String", "curator.js", "保存策展人於後台自訂的新通行密碼；未設定時系統回退預設密碼 \"2026\"。"]
    ],
    startY: y, fontSize: 7.4, cellPadY: 3.6, monoFirst: true
)
y += 14

y = drawSectionHeading("5.2 策展人三重權限驗證流程（js/curator.js）", badge: "3-Way Auth", badgeBg: cGold, badgeFg: cGoldText, y: y)
let authW = (contentW - 20) / 3.0
let authH: CGFloat = 114
drawCard(x: marginX, y: y, w: authW, h: authH, title: "路徑 1：底部密碼視窗", badge: "預設 2026", badgeBg: cGold, badgeFg: cGoldText,
         body: "點擊 #curatorLockedBar 內鎖頭按鈕 ➔ openCuratorAuthModal() ➔ 比對 getCuratorPassword() ➔ 通過後將 isCuratorUnlocked 設為 true 並可選擇進入「直接改字」或「後台表單」。",
         bg: cGoldBg, border: cGoldBorder, titleColor: cGoldText, bodyFontSize: 7.8)

drawCard(x: marginX + authW + 10, y: y, w: authW, h: authH, title: "路徑 2：書籤網址", badge: "?admin=密碼", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "啟動時 checkUrlCuratorAutoUnlock() 解析 URLSearchParams，若 ?admin= 或 ?edit= 等於當前通行密碼，自動解鎖底部管理面板並顯示「🖼️ 換首圖」。",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 7.8)

drawCard(x: marginX + (authW + 10) * 2, y: y, w: authW, h: authH, title: "路徑 3：隱藏手勢", badge: "5-Tap 喚醒", badgeBg: cSage, badgeFg: cSageDeep,
         body: "handleSecretFooterTap() 監聽底部品牌字樣點擊，1.8 秒內累計 5 次即喚出密碼驗證視窗；編輯完成後呼叫 lockCuratorMode() 立即上鎖並關閉編輯態。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 7.8)
y += authH + 12

y = drawSectionHeading("5.3 全站點字直接編輯（WYSIWYG）防跳轉與防覆蓋機制", badge: "DOM Interception", badgeBg: cSage, badgeFg: cSageDeep, y: y)
let wyH: CGFloat = 136
fillRect(CGRect(x: marginX, y: y, width: contentW, height: wyH), color: cLightBg, radius: 6)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: wyH), color: cBorder, width: 0.9, radius: 6)
fillRect(CGRect(x: marginX, y: y, width: 4, height: wyH), color: cSageDeep, radius: 2)
drawText("1. Capture 階段點擊攔截：document.addEventListener('click', ..., true) 在 inlineEditEnabled 為 true 時，攔截所有非 [data-no-inline-edit='true'] 與 #inlineEditHintBar 區域的點擊事件（stopImmediatePropagation + stopPropagation），確保點擊整張地區卡、路線卡、日本地圖標記或按鈕都不會觸發跳頁。\n2. 原生按鈕轉換：convertMainButtonsToEditableDivs() 將 #mainViewport 內原生 <button> 轉換為 <div role='button'>，解決 WebKit/Blink 原生 button 吞噬游標與空白鍵導致無法打字的問題。\n3. 雙事件即時持久化：所有編輯節點皆同時綁定 oninput 與 onblur，每鍵入一個字即同步回寫 questStops / kagaRoutesConfig 與 localStorage；且於 initDqApp()、renderRoutesScreen()、renderHubScreen()、renderPubView() 與 showOnlySection() 結尾自動還原自訂文案。", rect: CGRect(x: marginX + 14, y: y + 9, width: contentW - 26, height: wyH - 14), font: tcFont(7.9), color: cInk, lineSpacing: 2.6)
endPage()

// ============================================================================
// PAGE 6: MAINTENANCE RUNBOOK & DEPLOYMENT GUIDE
// ============================================================================
beginPage()
y = drawPageChrome(kicker: "SPEC 06 · MAINTENANCE & DEPLOYMENT RUNBOOK", title: "六、維護修改速查指南與部署作業規格", pageNum: 6)

y = drawSectionHeading("6.1 常見維護修改定位速查表（「想改什麼 ➔ 開哪個檔」）", badge: "Developer Runbook", badgeBg: cNavyAccent, badgeFg: cWhite, y: y)
y = drawTable(
    headers: ["維護與擴充需求", "目標修改檔案", "具體修改位置與操作指引"],
    colRatios: [0.27, 0.23, 0.50],
    rows: [
        ["修改配色、純白邊框或灰階規則", "web/css/style.css", "調整 .dq-window、.dq-btn、.dq-btn img 濾鏡與 body.inline-edit-mode 樣式。"],
        ["更換預設首頁與走讀手冊主圖", "web/assets/stage_banner.jpg", "直接替換同名 JPG 圖檔即可生效，完全無須修改任何 HTML 或 JS。"],
        ["新增或微調專屬向量插畫圖示", "web/data/icons.js", "於 ILLUST_PATHS 物件新增鍵值與 SVG 路徑，並在站點設定相同 lmKey。"],
        ["調整首頁日本地圖輪廓或座標", "web/data/japan-map.js", "編輯 JAPAN_MAP_SVG 內的高亮區塊與座標點；地標文字卡片位於 index.html。"],
        ["更新加賀 7 條路線與營業資訊", "web/data/kaga.js", "編輯 kagaRoutesConfig、kagaBackIndividualStops 或 kagaFrontIndividualStops。"],
        ["更新下北澤 5 站導讀與小說台詞", "web/data/shimokitazawa.js", "直接編輯 shimokitaStops 陣列各站物件之 intro / arrival / hours / quote 等欄位。"],
        ["調整節拍音效音高或語音排序", "web/js/audio.js", "修改 play8BitStepBeat() 頻率波形，或調整 initNaturalVoices() 評分權重。"],
        ["調整四階層切換或路線卡片 UI", "web/js/navigation.js", "修改 KAGA_ROUTE_CARDS、buildRouteCardHtml() 或 showOnlySection() 規則。"],
        ["調整數拍計時或拉之鏡文字邏輯", "web/js/walk.js", "修改 runWalkStage() 三階段切換延遲（預設 550ms）或 renderMirrorCard()。"],
        ["調整地圖縮放比例或店家圖鑑", "web/js/map.js", "修改 focusGoogleMapOn() 之 z=17 縮放參數，或調整 mapSpotDirectoryList 模板。"],
        ["調整加賀共通頻道或語音超時", "web/js/discuss.js", "修改 getActiveDiscussChannel() 路由規則與 60000ms 真實連線逾時門檻。"],
        ["更改策展人預設密碼或解鎖手勢", "web/js/curator.js", "修改 getCuratorPassword() 預設值（\"2026\"）或 handleSecretFooterTap() 次數。"],
        ["擴充策展人後台欄位或匯出格式", "web/js/studio.js", "於 populateStudioFields()、saveStudioChanges() 與 downloadQuestJson() 同步增補欄位。"]
    ],
    startY: y, fontSize: 7.4, cellPadY: 3.4
)
y += 14

y = drawSectionHeading("6.2 後台功能與測試／部署作業程序", badge: "QA & Deployment", badgeBg: cSage, badgeFg: cSageDeep, y: y)
let d2W = (contentW - 12) / 2.0
let d2H: CGFloat = 134
drawCard(x: marginX, y: y, w: d2W, h: d2H, title: "本地開發與自動化驗證程序", badge: "Local QA", badgeBg: cSage, badgeFg: cSageDeep,
         body: "1. 本地啟動預覽伺服器：\n   cd /Users/zero305/.gemini/antigravity/scratch/literary-sound-walk/web\n   python3 -m http.server 8088\n2. 瀏覽器開啟 http://localhost:8088/（策展人快速解鎖：http://localhost:8088/?admin=2026）。\n3. 修改任何模組檔案後，重新整理頁面即可立即驗證，無須編譯或重新打包。",
         bg: cSageBg, border: cSageBorder, titleColor: cSageDeep, bodyFontSize: 7.8)

drawCard(x: marginX + d2W + 12, y: y, w: d2W, h: d2H, title: "Netlify 線上靜態部署注意事項", badge: "Production", badgeBg: cBlue, badgeFg: cBlueDeep,
         body: "1. 因已拆分為多檔架構，部署至 Netlify 時請上傳「整個 web/ 資料夾」（包含 index.html、css/、assets/、data/、js/），不可僅上傳單一 index.html。\n2. 若使用 Netlify Overview 拖放部署，可將 web/ 目錄內容打包為 ZIP 或直接拖放 web/ 資料夾至 Drop 區域。\n3. 線上公開網址：https://superb-bienenstitch-f783e2.netlify.app/",
         bg: cBlueBg, border: cBlueBorder, titleColor: cBlueDeep, bodyFontSize: 7.8)
y += d2H + 14

// Verification status footer box
let vBoxH: CGFloat = 76
fillRect(CGRect(x: marginX, y: y, width: contentW, height: vBoxH), color: cNavy, radius: 7)
strokeRect(CGRect(x: marginX, y: y, width: contentW, height: vBoxH), color: cGoldDeep, width: 1.2, radius: 7)
drawText("✅ 模組化重構自動化驗證紀錄（JavaScriptCore E2E Verification）", rect: CGRect(x: marginX + 12, y: y + 9, width: contentW - 24, height: 15), font: tcFont(8.8, bold: true), color: cGold, lineSpacing: 0)
drawText("已通過全部 50 個 HTML 事件處理函式存在性檢查、首頁日本地圖注入、加賀雙民宿前後站（8站／9站）切換、加賀跨路線共通頻道同步、下北澤分站零虛擬人驗證、數拍走讀三階段切換、Google 地圖渲染、策展人密碼鎖定／解鎖／後台增刪排序／JSON 匯出全流程驗證（ALL_MODULAR_TESTS_PASSED）。", rect: CGRect(x: marginX + 12, y: y + 27, width: contentW - 24, height: 46), font: tcFont(7.8), color: rgb(224, 234, 246), lineSpacing: 2.2)
endPage()

ctx.closePDF()
print("SPEC_PDF_OK:", outputPath)

let previewDir = "/tmp/spec_pdf_pages"
try? FileManager.default.removeItem(atPath: previewDir)
try? FileManager.default.createDirectory(atPath: previewDir, withIntermediateDirectories: true)
if let doc = PDFDocument(url: pdfURL) {
    print("SPEC_PAGE_COUNT:", doc.pageCount)
    for i in 0..<doc.pageCount {
        if let p = doc.page(at: i) {
            let thumb = p.thumbnail(of: NSSize(width: 900, height: 1273), for: .mediaBox)
            if let rep = NSBitmapImageRep(data: thumb.tiffRepresentation!),
               let png = rep.representation(using: .png, properties: [:]) {
                try? png.write(to: URL(fileURLWithPath: "\(previewDir)/page_\(i+1).png"))
            }
        }
    }
    print("SPEC_PREVIEWS_OK")
}
