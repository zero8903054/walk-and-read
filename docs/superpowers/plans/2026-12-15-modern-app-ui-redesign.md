# 《小說裡的風景》現代主流 App UI 改版實作計畫

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 將《小說裡的風景》重構為「方案 A：Spotify × Google Maps × LINE」現代深色極簡手機 App 介面，簡化為三層導覽＋固定底部 4 格 Tab Bar，次要資訊全收進 Bottom Sheet 抽屜與摺疊區塊，同時 100% 保留原有功能、資料與策展人編輯相容性。

**Architecture:** 維持零建置工具純靜態前端架構。新增 `web/js/sheet.js` 統一管理底部抽屜與文字展開收合，將視覺樣式升級為現代深色卡片＋毛玻璃系統（`web/css/style.css`），精簡殼層並加入固定底部 Tab Bar（`web/index.html`），逐頁瘦身模板（`views-portal.js`、`views-features.js`、`views-studio.js`）並更新導覽與互動模組（`navigation.js`、`walk.js`、`map.js`、`discuss.js`、`inline-edit.js`、`data/config.json`）。

**Tech Stack:** HTML5, Vanilla ES2020 JavaScript, Tailwind CSS CDN, Web Audio API, Web Speech API, localStorage, BroadcastChannel, Node VM 自動化測試。

**Spec:** `/Users/zero305/.gemini/antigravity/scratch/小說裡的風景/docs/superpowers/specs/2026-12-15-modern-app-ui-redesign.md`

## Global Constraints

- 每個程式碼檔案（`web/index.html`、`web/css/style.css`、`web/js/*.js`）行數嚴格 **≤ 300 行**。
- 所有可調參數與設定值外置於 `web/data/config.json`，不寫死 magic numbers。
- 10 組既有 `localStorage` 鍵名維持原名不變更：`lw_custom_btn_labels`、`lw_custom_headers_v1`、`lw_custom_route_ui_v1`、`lw_custom_nav`、`lw_custom_guide_<rk>`、`lw_custom_stops_v3_<rk>`、`lw_custom_banner_<area>`、`lw_kaga_shared_channel_v1`、`lw_real_voice_peers_v1`、`lw_curator_password_v1`。
- 維持加賀 7 路線共通頻道、下北澤分站隔離、零虛擬使用者（空頻道在線人數為 `0`）。
- 策展人控制維持在頁面最下方並受密碼驗證保護，不新增頂部編輯按鈕。
- 所有事件處理函式皆宣告為具名 `function`（確保同時掛載於全域與 inline handler）。

## Review Focus

- **切換頁面或切路線時抽屜殘留**：若使用者開啟 `walkDetailSheet` 或 `mapDirectorySheet` 後點擊底部 Tab Bar 切換頁面，抽屜必須自動關閉（`closeAllBottomSheets()`），不得蓋住新分頁。
- **開啟策展人點字編輯模式時被截斷／收合的文字無法編輯**：當 `inlineEditEnabled === true` 時，系統必須自動展開 `line-clamp` 與摺疊區塊（舞台介紹、路線導讀、討論金句），讓策展人直接點選修改，關閉編輯模式後恢復收合。
- **加賀篇地圖誤顯示下北澤小說篩選器**：`#dqMapFilter` 僅於 `currentArea === "shimokita"` 顯示；切換回加賀篇時必須隱藏並重置篩選值為 `"all"`，避免站點被誤濾空。
- **既有呼叫 `goToHubScreen()` 的按鈕與外部相容性**：移除獨立 `view-hub` 畫面後，`goToHubScreen()` 必須導向目前路線預設功能頁（`APP_CONFIG.ui.defaultRouteTab || "walk"`）並顯示 `#bottomTabBar`，不得空白或報錯。
- **加賀前後站雙民宿快捷切換於三層架構中遺失**：在 `view-walk` / 頂部導覽列中，僅當 `currentArea === "kaga" && isKagaStationRoute(currentKagaRoute)` 時顯示起點快捷膠囊，點擊可即時在 `hakusandai` / `matsugaoka` 間切換並同步更新站點與標題。

---

### Task 1: 設計系統 CSS、外置設定 `config.json` 與共用抽屜模組 `js/sheet.js`

**Files:**
- Modify: `web/data/config.json`
- Modify: `web/css/style.css`
- Create: `web/js/sheet.js`
- Create: `tests/verify_modern_ui.js`（置於專案根目錄 `tests/` 或暫存測試檔，於最後驗證用）

**Interfaces:**
- Consumes: `dom.js`（`$`、`setText`、`toggleHidden`）與 `APP_CONFIG.ui`
- Produces:
  - `openBottomSheet(sheetId: string) => void`
  - `closeBottomSheet(sheetId: string) => void`
  - `closeAllBottomSheets() => void`
  - `toggleExpandBlock(bodyId: string, btnId: string, moreLabel?: string, lessLabel?: string) => void`
  - `setAllExpandBlocksForEdit(expand: boolean) => void`

- [ ] **Step 1: 建立驗證腳本 `tests/verify_modern_ui.js`（先涵蓋 Task 1 抽屜與設定斷言）**

撰寫 Node VM 測試腳本，斷言：
1. `config.json` 含 `ui.defaultRouteTab === "walk"` 與展開／收合預設文案。
2. `openBottomSheet("walkDetailSheet")` 會移除 `hidden` 並加上 `sheet-open`；`closeAllBottomSheets()` 會關閉全部抽屜。
3. `toggleExpandBlock("guideStageDesc", "btnExpandStageDesc")` 會正確切換 `line-clamp-3` 與按鈕文字；`setAllExpandBlocksForEdit(true)` 會一次展開所有標記 `[data-expandable]` 的區塊。

- [ ] **Step 2: 執行測試確認尚未實作前失敗**

Run: `/opt/homebrew/bin/node tests/verify_modern_ui.js`
Expected: FAIL（`js/sheet.js` 不存在或函式未定義）

- [ ] **Step 3: 更新 `web/data/config.json` 新增 `ui` 區塊**

加入 `ui: { defaultRouteTab: "walk", expandMoreText: "展開閱讀 ▾", expandLessText: "收合 ▴", quoteMoreText: "查看本站金句 ▾", quoteLessText: "收合金句 ▴", booksMoreText: "📖 查看本路線／小說導讀 ▾", booksLessText: "📖 收合路線／小說導讀 ▴" }`，並確認 JSON 格式合法。

- [ ] **Step 4: 重寫 `web/css/style.css`（≤ 220 行）為現代深色設計系統**

實作現代深色層級（`#0b0e14` 畫布、`#141923` 卡片、`#1d2432` 膠囊、`1px solid rgba(255,255,255,0.08)` 細框、圓角 `16px` / `9999px`、無襯線字體系統）、毛玻璃頂列 `.glass-bar`、固定底部導覽列 `.bottom-tab-bar`、Spotify 主播放圓鈕 `.play-hero-btn`、Segmented Control `.seg-ctrl`、Bottom Sheet 遮罩與面板 `.sheet-backdrop` / `.sheet-panel`、圖示灰階轉彩規則與編輯模式樣式，保留既有 `.dq-window` / `.dq-btn` 類別向後相容樣式。

- [ ] **Step 5: 建立 `web/js/sheet.js`（≤ 80 行）**

實作 `openBottomSheet`、`closeBottomSheet`、`closeAllBottomSheets`、`toggleExpandBlock`、`setAllExpandBlocksForEdit`。

- [ ] **Step 6: 執行測試確認 Task 1 通過**

Run: `/opt/homebrew/bin/node tests/verify_modern_ui.js --stage=1`
Expected: `STAGE_1_OK`

---

### Task 2: 現代殼層 `index.html` 與精簡視圖模板（`views-portal.js`、`views-features.js`、`views-studio.js`）

**Files:**
- Modify: `web/index.html`
- Modify: `web/js/views-portal.js`
- Modify: `web/js/views-features.js`
- Modify: `web/js/views-studio.js`

**Interfaces:**
- Consumes: `APP_CONFIG`, `sheet.js` (`openBottomSheet`, `closeBottomSheet`, `toggleExpandBlock`), 各模組公開事件函式
- Produces:
  - `buildPortalViewsHtml() => string`（精簡首頁、路徑頁、手冊頁）
  - `buildFeatureViewsHtml() => string`（Spotify 走讀頁、Google Maps 地圖頁、LINE 討論頁）
  - `buildSheetsHtml() => string`（`walkDetailSheet` 含拉之鏡＋營業資訊；`mapDirectorySheet` 含完整店家圖鑑）
  - `buildStudioViewHtml() => string`、`buildModalsHtml() => string`、`mountAllTemplates() => void`
  - DOM 結構新增 `#bottomTabBar`（4 格 Tab：`tabBtn-walk`, `tabBtn-map`, `tabBtn-guide`, `tabBtn-discuss`）、`#headerStartPill`、`#sheetRoot`

- [ ] **Step 1: 在 `tests/verify_modern_ui.js` 新增 Task 2 斷言**

驗證：
1. `index.html` 包含 `#bottomTabBar`、`#sheetRoot` 並依序載入 `js/sheet.js`（共 17 支腳本）。
2. `mountAllTemplates()` 後，`#viewsRoot` 包含 `view-home`、`view-routes`、`view-guide`、`view-walk`、`view-map`、`view-discuss`、`view-studio`，`#sheetRoot` 包含 `walkDetailSheet`、`mapDirectorySheet`，`#modalRoot` 包含 3 個 Modal。
3. 所有 4 個核心檔案行數皆 ≤ 300 行。

- [ ] **Step 2: 更新 `web/index.html`（≤ 130 行）**

改為現代單行毛玻璃頂部列（左：`#btnBackHierarchy` 返回鈕；中：`#headerRegionTitle`＋`#headerRegionSub`＋加賀前後站起點切換小膠囊 `#headerStartPill`；右：`#topVoiceBtn` 圓鈕與 `#soundBtn` 圓鈕）、策展編輯提示列、`<main>` 掛載點、底部策展管理列、固定毛玻璃 `#bottomTabBar`（預設 `hidden`，進入路線後顯示）、`#sheetRoot`、`#modalRoot`，並於 `dom.js` 後載入 `js/sheet.js`。

- [ ] **Step 3: 重寫 `web/js/views-portal.js`（≤ 180 行）**

- `view-home`：16:9 圓角主圖疊標題＋日本 SVG 地圖＋2 張精簡橫向地區列卡（圖示＋標題＋精簡副標＋路線數膠囊＋`›`），移除長段說明與雙重按鈕，保留所有 `homeCard*` / `mapPin*` 可編輯 ID。
- `view-routes`：iOS Segmented Control 雙民宿切換（保留 `startPointBtn-hakusandai` / `startPointBtn-matsugaoka`）＋路線卡容器 `#routesCardsContainer`。
- `view-guide`：圓角舞台圖卡＋預設 3 行截斷 `guideStageDesc` 附展開按鈕＋預設收合的 `guideBooksBody` 摺疊區＋單一主 CTA「從第 1 站開始聲音走讀」。

- [ ] **Step 4: 重寫 `web/js/views-features.js`（≤ 230 行）**

- `view-walk`：頂部精簡站點切換列（含編輯模式站點名輸入框）＋Spotify 風格置中播放主卡（地標圖示、站名、三段膠囊、精簡可展開字幕區、步數進度條 `#walkProgressFill`、中央 56px 圓形播放主鈕 `#walkPlayBtn` 搭左右 `🎙️` / `✓` 輔鈕）＋底部 2 顆抽屜／討論膠囊。
- `view-map`：頂部橫向滑動站點膠囊列 `#dqMapPins`（附 `#dqMapFilterWrap` 包住 `#dqMapFilter`）＋大面積圓角 Google Maps iframe（310px）＋底部選中站點浮卡 `#dqMapDetailBox`＋開啟全部店家圖鑑的抽屜按鈕（顯示站數 `#mapDirectoryCount`）。
- `view-discuss`：頂部頻道範圍膠囊＋在線人數膠囊 `#statOnline`＋右上 `🏆` 畢業紀念書圓鈕＋精簡思考題卡（金句收合可點開）＋語音／文字 Segmented Control＋精簡語音區＆LINE 風格對話氣泡與底部輸入列。
- 匯出 `buildSheetsHtml()`：`walkDetailSheet`（內含拉之鏡今昔切換＋`mirrorBigSprite`＋`mirrorDescText`＋`walkMetaHours`／`Holiday`／`Services`）與 `mapDirectorySheet`（內含 `#mapSpotDirectoryList`）。

- [ ] **Step 5: 更新 `web/js/views-studio.js`（≤ 200 行）**

將 `view-studio` 與 3 個 Modal 套用新圓角深色現代樣式，並在 `mountAllTemplates()` 同時掛載 `setHtml("sheetRoot", buildSheetsHtml())`。

- [ ] **Step 6: 執行測試確認 Task 2 通過**

Run: `/opt/homebrew/bin/node tests/verify_modern_ui.js --stage=2`
Expected: `STAGE_2_OK`

---

### Task 3: 三層導覽與 Bottom Tab Bar 控制（`navigation.js`、`state.js`）

**Files:**
- Modify: `web/js/navigation.js`
- Modify: `web/js/state.js`

**Interfaces:**
- Consumes: `sheet.js` (`closeAllBottomSheets`), `APP_CONFIG.ui`
- Produces:
  - `showOnlySection(secId: string) => void`（自動關閉全部抽屜、控制 `#bottomTabBar` 與頂部返回鈕／起點膠囊顯示狀態）
  - `toggleQuickKagaStart() => void`（頂部小膠囊快速切換白山台／松が丘民宿）
  - `selectRouteAndOpenHub(routeKey: string) => void`（選路徑後直接進入 `view-walk`）
  - `goToHubScreen() => void`（向後相容別名，導向目前路線預設功能頁 `walk`）

- [ ] **Step 1: 在 `tests/verify_modern_ui.js` 新增 Task 3 斷言**

驗證：
1. `view-home` 與 `view-routes` 時 `#bottomTabBar` 為 `hidden`。
2. 點選路線呼叫 `selectRouteAndOpenHub("station_back")` 直接進入 `view-walk`、`#bottomTabBar` 顯示、`tabBtn-walk` 為 `active`，且 `#headerStartPill` 顯示白山台起點；呼叫 `toggleQuickKagaStart()` 後切換為松が丘且 `questStops[0]` 更新。
3. 進入非前後站（如 `yamanaka`）或下北澤時，`#headerStartPill` 隱藏。
4. 切換頁面時會呼叫 `closeAllBottomSheets()`，不殘留已開啟的抽屜。
5. 路徑選擇頁卡片不再輸出長串 `途經站點：` 堆疊文字。

- [ ] **Step 2: 更新 `web/js/navigation.js`（≤ 210 行）**

- 移除 `view-hub` 畫面清單，更新 `VIEW_IDS` 為 7 個有效 section。
- 精簡 `buildRouteCardHtml()` 為單卡 2 行（圖示＋標題＋主題標籤＋`全 X 站 ›`）。
- 在 `showOnlySection()` 呼叫 `closeAllBottomSheets()`，依頁面同步 `#bottomTabBar` 顯示與 4 個 Tab `active` 狀態、頂部返回按鈕標籤與 `#headerStartPill` 狀態。
- 新增 `toggleQuickKagaStart()`；將 `selectRouteAndOpenHub()` 與 `goToHubScreen()` 改導向 `openFeaturePage(APP_CONFIG.ui?.defaultRouteTab || "walk")`。

- [ ] **Step 3: 微調 `web/js/state.js`（≤ 185 行）**

確保 `switchKagaStationStart()` 同步更新 `#headerStartPill` 文字，且移除對不存在 `hubRoute*` 的強制依賴（安全空值保護保留，不影響相容性）。

- [ ] **Step 4: 執行測試確認 Task 3 通過**

Run: `/opt/homebrew/bin/node tests/verify_modern_ui.js --stage=3`
Expected: `STAGE_3_OK`

---

### Task 4: 走讀、地圖、討論與點字編輯適配（`walk.js`、`map.js`、`discuss.js`、`inline-edit.js`、`main.js`）

**Files:**
- Modify: `web/js/walk.js`
- Modify: `web/js/map.js`
- Modify: `web/js/discuss.js`
- Modify: `web/js/inline-edit.js`
- Modify: `web/js/main.js`

**Interfaces:**
- Consumes: `sheet.js` (`closeBottomSheet`, `setAllExpandBlocksForEdit`)
- Produces:
  - `walk.js` 更新 `#walkProgressFill` 寬度、`#walkHeroIcon` 站點圖示、`#walkPlayBtn` 圓形播放／暫停圖示
  - `map.js` 渲染橫向滑動膠囊 `#dqMapPins`、依地區顯示/隱藏 `#dqMapFilterWrap`、點選抽屜內店家時自動 `closeBottomSheet("mapDirectorySheet")`
  - `inline-edit.js` 切換編輯模式時同步呼叫 `setAllExpandBlocksForEdit(inlineEditEnabled)`

- [ ] **Step 1: 在 `tests/verify_modern_ui.js` 新增 Task 4 完整端對端斷言**

驗證：
1. 全部 inline 事件函式（`onclick` / `onchange` / `oninput` / `onkeydown`）於執行期皆存在。
2. 走讀三階段切換時 `#walkProgressFill` 更新、抵達提示顯示、抽屜內拉之鏡今昔對照與營業資訊正確渲染。
3. 地圖頁於加賀篇隱藏 `#dqMapFilterWrap` 並重置為 `"all"`；於下北澤篇顯示篩選器並正常過濾；`#mapDirectoryCount` 顯示正確站數。
4. 討論頁維持加賀 7 路線共通頻道、下北澤分站隔離、零虛擬使用者（`statOnline === "0"`）。
5. 策展人三重權限（密碼 `2026` 解鎖、錯誤密碼拒絶、`toggleInlineEditMode()` 自動展開收合區塊、後台站點 CRUD、`lockCuratorMode()` 上鎖）。

- [ ] **Step 2: 更新 `web/js/walk.js`（≤ 160 行）**

於 `renderWalkView()` 與 `runWalkStage()` 同步更新 `#walkHeroIcon.src`、`#walkProgressFill.style.width`（百分比），以及 `#walkPlayBtn` 圓形圖示（`▶` / `⏸`）。

- [ ] **Step 3: 更新 `web/js/map.js`（≤ 105 行）**

於 `renderPixelMap()`：
- 依 `currentArea === "shimokita"` 顯示或隱藏 `#dqMapFilterWrap`，加賀篇強制 `filter = "all"`。
- 將 `#dqMapPins` 渲染為橫向滑動膠囊（`shrink-0` 單行排列）。
- 更新 `#mapDirectoryCount`，並於 `#dqMapDetailBox` 輸出精簡浮卡（圖示＋站名＋單行營業時間＋步行導航＋從這站走讀），完整店家列表渲染至 `#mapSpotDirectoryList`（點擊項目後定位並 `closeBottomSheet("mapDirectorySheet")`）。

- [ ] **Step 4: 更新 `web/js/discuss.js`（≤ 285 行）**

將語音在線卡、回音結晶與文字氣泡調整為現代圓角 LINE 風格樣式，100% 維持既有加賀共通頻道、下北澤分站、BroadcastChannel 同步、拍照打卡與畢業紀念書邏輯。

- [ ] **Step 5: 更新 `web/js/inline-edit.js`（≤ 165 行）與 `web/js/main.js`（≤ 55 行）**

- `inline-edit.js`：點擊攔截清單加入 `#bottomTabBar` 與 `[data-sheet-close='true']`，`applyInlineEditState()` 呼叫 `setAllExpandBlocksForEdit(inlineEditEnabled)`，且在 `toggleInlineEditMode()` 保持順暢切換。
- `main.js`：確保啟動流程移除對不存在 `renderHubScreen()` 的無效依賴（改為僅於有需要時呼叫），直接穩定落於首頁。

- [ ] **Step 6: 執行完整 E2E 驗證與 300 行稽核**

Run: `/opt/homebrew/bin/node tests/verify_modern_ui.js`
Expected: `LINE_AUDIT_OK`、`JSON_AUDIT_OK`、`HANDLERS_OK`、`ALL_MODERN_UI_E2E_TESTS_PASSED`

---

### Task 5: 同步文件 `PROJECT_MAP.md`、`README.md` 與重新打包 `site.zip`

**Files:**
- Modify: `PROJECT_MAP.md`
- Modify: `README.md`
- Output: `/Users/zero305/.gemini/antigravity/brain/a9791611-1b9a-489b-b555-cb78607ea328/scratch/site.zip`

**Interfaces:**
- Consumes: Task 1–4 實際檔案行數與最終公開函式簽章
- Produces: 最新版 `PROJECT_MAP.md`、`README.md` 與可立即部署之 `site.zip`

- [ ] **Step 1: 更新 `PROJECT_MAP.md` 與 `README.md`**

新增 `web/js/sheet.js` 接口契約與三層導覽／Bottom Tab Bar／Bottom Sheet 規格說明，並更新尾端已完成進度。

- [ ] **Step 2: 打包最新版 `site.zip` 並驗證最終行數與所有測試**

Run: `wc -l web/index.html web/css/style.css web/js/*.js && /opt/homebrew/bin/node tests/verify_modern_ui.js`
Expected: 全數檔案 ≤ 300 行且 E2E 測試全數通過；打包 `site.zip` 成功。
