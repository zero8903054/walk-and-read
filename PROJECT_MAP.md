# PROJECT_MAP — 小說裡的風景：日本文學與在地生活聲音走讀平台

## 1. 專案技術棧與共用資料結構

- **執行環境**：純靜態前端（HTML5 + Vanilla ES2020 JavaScript + Tailwind CSS 預編譯樣式 + Web Audio API + Web Speech API + MediaRecorder + BroadcastChannel + localStorage），免建置工具，直接於 `python3 -m http.server` 或 Netlify 靜態託管執行。
- **視覺規範**：現代深色主流 App 設計系統（Spotify × Google Maps × LINE 風格）：深曜石底色（`#0b0e14`）、圓角微浮層卡片（`#141923`、`1px solid rgba(255,255,255,0.09)`）、毛玻璃頂部與固定底部 4 格 Tab Bar、底部抽屜（Bottom Sheet）漸進式展開、系統無襯線字體、香檳金（`#e6d8a8`）與薄荷綠（`#a8d5ba`）強調色、平滑向量 SVG 圖示（未選中低飽和，選中全彩）。
- **核心 Schema**：
  - `Stop`：`{ id, gmapQuery, gmapLatLng?, title, shortTitle?, hours?, holiday?, services?, bookKey, bookName, coord, mapX?, mapY?, lmKey, steps, bpm, sfx, customAudioUrl, intro, arrival, nowDesc, pastDesc, quote, question, crystals: Crystal[], chats: Chat[] }`
  - `Crystal`：`{ user: string, dur: string, text: string }`
  - `Chat`：`{ user: string, time: string, text: string, img?: string }`
  - `VoicePeer`：`{ id: string, name: string, loc: string, status: string, ts: number }`
  - `RouteConfig`：`{ routeKey, routeName, subTitle, stageDesc, bookSummaryTitle, bookSummaryHtml, startVariants?: { hakusandai: Stop, matsugaoka: Stop }, stops?: Stop[] }`
- **相容 `localStorage` 鍵名（不得隨意變更）**：
  - `lw_custom_btn_labels`、`lw_custom_headers_v1`、`lw_custom_route_ui_v1`、`lw_custom_nav`、`lw_custom_guide_<rk>`、`lw_custom_stops_v3_<rk>`、`lw_custom_banner_<area>`、`lw_kaga_shared_channel_v1`、`lw_real_voice_peers_v1`、`lw_curator_password_v1`。

## 2. 檔案清單與職責

- `web/index.html`：現代 App 精簡殼層（單行毛玻璃頂部列、加賀起點切換膠囊、編輯提示列、底部策展管理區、固定毛玻璃 4 格 Tab Bar、抽屜／彈窗掛載點）。
- `web/css/style.css`：現代深色設計系統（圓角卡片、毛玻璃頂底列、Segmented Control、Spotify 播放圓鈕、Bottom Sheet 滑入動畫、圖示灰階轉彩）。
- `web/js/dom.js`：DOM 查詢與讀寫工具函式。
- `web/js/sheet.js`：共用底部抽屜（Bottom Sheet）開關與漸進式展開／收合（Accordion / line-clamp）控制器。
- `web/js/data-loader.js`：非同步分批載入外部 JSON／SVG 資料（含自動重試），組裝圖示 Data URL 並渲染首頁日本地圖。
- `web/js/views-portal.js`：第 1～2 層（極簡首頁、路徑清單）與走讀手冊（摺疊導覽）模板。
- `web/js/views-features.js`：Spotify 走讀頁、Google Maps 地圖頁、LINE 討論頁與兩組 Bottom Sheet（`walkDetailSheet`、`mapDirectorySheet`）模板。
- `web/js/views-studio.js`：策展人後台專頁與 3 個彈窗（密碼驗證、自然人聲、畢業紀念書）模板與掛載函式。
- `web/js/storage.js`：`localStorage` 讀寫與全站文案、按鈕、手冊、站點客製化持久化。
- `web/js/state.js`：全域運行狀態、雙民宿起點重組、區域與路線切換。
- `web/js/audio.js`：Web Audio 節拍音效合成、自然人聲 TTS 評分排序、真人錄音與 MP3 上傳。
- `web/js/navigation.js`：三層極簡導覽（首頁 ➔ 路徑清單 ➔ 底部 4 Tab 功能工作區）與頂部起點快捷切換。
- `web/js/walk.js` 管理出發指引、邊走邊聽、抵達與字幕。
- `web/js/narration.js` 將走讀、試聽與語音指引分開。取消時先移除當次播放狀態，再終止語音與延遲事件。已失效的回呼不可觸發抵達。
- `web/js/stations.js` 負責站號、加入連結與首頁上次站點。
- `web/css/continuity.css` 與 `web/css/utilities.css` 分別提供播放器樣式與預先編譯好的 Tailwind。
- `web/js/map.js`：Google Maps 橫向滑動站點膠囊、選中浮卡與店家圖鑑抽屜渲染。
- `web/js/discuss.js`：LINE／Discord 風格心得討論（加賀全路線共通頻道／下北澤分站房、零虛擬使用者、BroadcastChannel 同步、拍照打卡、畢業紀念書）。
- `web/js/auth.js`：策展人三重驗證（密碼視窗、`?admin=`/`?edit=` 參數、底部連點手勢）與鎖定／解鎖。
- `web/js/inline-edit.js`：全站點字直接編輯（WYSIWYG）點擊攔截、開啟時自動展開收合區塊與即時雙向同步。
- `web/js/studio.js`：策展人後台表單同步、站點新增／刪除／上下移、更換首圖、匯出 JSON 與重設。
- `web/js/main.js`：應用程式啟動入口，依序載入資料、掛載視圖並初始化各模組。
- `docs/小說裡的風景_專案企劃書.pdf`：正式 A4 8 頁專案企劃書（附 Swift 生成腳本）。
- `docs/小說裡的風景_設計式樣書.md` / `.pdf`：系統設計式樣書（Markdown 與 A4 6 頁 PDF）。

## 3. 模組接口契約（Interface）

- `dom.js`：`$(id: string) => HTMLElement|null`、`setText(id, val)`、`setHtml(id, val)`、`getText(id) => string`、`getHtml(id) => string`、`toggleHidden(id, flag)`、`toggleActive(id, flag)`。
- `sheet.js`：`openBottomSheet(sheetId)`、`closeBottomSheet(sheetId)`、`closeAllBottomSheets()`、`toggleExpandBlock(bodyId, btnId, moreLabel?, lessLabel?)`、`setAllExpandBlocksForEdit(expand: boolean)`。
- `data-loader.js`：`async loadAllAppData() => Promise<void>`、`getIconUrl(key) => string`、`ico(key, cls?) => string`、`hasMappedEmoji(str) => boolean`、`replaceEmojisWithIcons(htmlStr) => string`、`hydrateStaticIcons() => void`、`buildAllSfcSprites() => void`、`renderHomeJapanMap() => void`。公開全域資料：`APP_CONFIG`、`ICON_DATA`、`JAPAN_MAP_SVG`、`shimokitaConfig`、`shimokitaStops`、`kagaRoutesConfig`、`kagaSecondHomeVariants`、`kagaBackIndividualStops`、`kagaFrontIndividualStops`、`sfcUiUrls`、`sfcLandmarkUrls`。
- `views-portal.js`：`buildPortalViewsHtml() => string`。
- `views-features.js`：`buildFeatureViewsHtml() => string`、`buildSheetsHtml() => string`。
- `views-studio.js`：`buildStudioViewHtml() => string`、`buildModalsHtml() => string`、`mountAllTemplates() => void`。
- `storage.js`：`getStorageKey(alias, fallback) => string`、`lsGet(key, fallback?) => any`、`lsSet(key, obj) => void`、`getHeaderContextKey() => string`、`saveContextSpecificCustomizations()`、`loadContextSpecificCustomizations()`、`saveSingleCustomLabel(id, htmlVal)`、`saveAllCustomButtonLabels()`、`loadAllCustomButtonLabels()`、`persistCurrentGuideAndTitles()`、`persistCurrentStops()`、`loadSavedCustomizations()`。
- `state.js`：`initConfigDerivedState()`、`isKagaStationRoute(rk) => boolean`、`getActiveRouteKeyId() => string`、`stripLegacyVirtualEntries(stopObj)`、`applySavedStopsToRouteArray(rk, target)`、`rebuildKagaStationStops()`、`syncStopDropdowns()`、`refreshActiveRouteViews()`、`switchArea(areaKey)`、`switchKagaRoute(routeKey)`、`switchKagaStationStart(startKey)`。
- `audio.js`：`initAudioDefaults()`、`playTone(...)`、`playDqTextBlip()`、`playDqFanfare()`、`toggle8BitAudio()`、`startStopBgm(stopObj, ducked?)`、`stopStopBgm()`、`toggleStopBgm()`、`updateBgmUiBadge()`、`uploadCustomStopBgm(e)`、`clearCustomStopBgm()`、`initNaturalVoices()`、`changeSelectedVoice(uri)`、`updateVoiceParams()`、`testNaturalVoice()`、`openVoiceModal()`、`closeVoiceModal()`、`updateCustomAudioBadge()`、`uploadCustomStopAudio(e)`、`clearCustomStopAudio()`、`toggleRecordStopNarration()`。
- `narration.js` 提供 `speakAndThen(text, callback?, onProgress?)`、`createTrack`、`playTrack`、`pauseWalk`、`resumeWalk`、`cancelPlayback`、`syncPlaybackControls`。
- `stations.js` 提供 `indexStationCodes`、`activeStationCode`、`goToStation`、`rememberWalkStop`、`resumeSavedStop`、`forgetWalkStop`、`followStationLink`。
- `navigation.js`：`syncHeaderStartPill()`、`toggleQuickKagaStart()`、`showOnlySection(secId)`、`syncRouteHeaderTitle()`、`handleHierarchyBack()`、`goToHomeScreen()`、`enterAreaRoutes(areaKey)`、`goToRoutesScreen()`、`renderRoutesScreen()`、`selectRouteAndOpenHub(routeKey)`、`goToHubScreen()`（導向預設走讀頁之相容別名）、`renderHubScreen()`、`openFeaturePage(featureKey)`、`switchMainTab(tab)`、`startQuestFrom(idx)`。
- `walk.js`：`updateNarrationProgress(pct, label?)`、`getStopOrientation(stop) => {see, stand, dir}`、`renderWalkView()`、`typeDqDialog(fullText)`、`stopWalkAudio()`、`speakOrientationGuide()`、`startWalkingNarration()`、`toggleWalkPlay()`、`runWalkStage(stage)`（支援 `ready` / `walking` / `arrived`）、`forceArriveNow()`、`syncAfterStopSwitch()`、`changeStop(delta)`、`jumpStop(idx)`、`switchMirror(mode)`、`renderMirrorCard()`。
- `map.js`：`focusGoogleMapOn(queryStr)`、`getTwoLineMapLabel(st, idx) => string`、`selectMapStopFromDirectory(idx)`、`renderPixelMap()`。
- `discuss.js`：`initDiscussSync()`、`loadKagaSharedChannel()`、`saveKagaSharedChannel()`、`getActiveDiscussChannel() => {crystals, chats}`、`persistActiveDiscussChannel()`、`getActiveVoiceRoomKey() => string`、`getRealVoicePeersForCurrentChannel() => VoicePeer[]`、`setMyVoicePresence(isOnline)`、`renderVoicePeers()`、`renderPubView()`、`switchPubMode(mode)`、`toggleDqMic()`、`toggleRecordCrystal()`、`postDqComment()`、`uploadDqPhoto(e)`、`leavePubToNextStop()`、`openVictoryCard()`、`closeVictoryCard()`。跨頁同步事件：`BroadcastChannel("lw_shared_discuss_bus_v1")` 與 `window.storage`。
- `auth.js`：`getCuratorPassword() => string`、`saveNewCuratorPassword()`、`checkUrlCuratorAutoUnlock()`、`handleSecretFooterTap()`、`syncCuratorUiState()`、`openCuratorAuthModal(targetMode?)`、`closeCuratorAuthModal()`、`confirmCuratorAuth(chosenMode?)`、`requestCuratorStudioPage()`、`lockCuratorMode()`。
- `inline-edit.js`：`convertMainButtonsToEditableDivs()`、`updateCurrentStopTitleInline(newTitle)`、`renderInlineAllStopsEditor()`、`syncInlineEditsToState(id, el)`、`applyInlineEditState()`、`toggleInlineEditMode()`。全域事件：capture 階段 `document.click` 攔截。
- `studio.js`：`populateGuideStudioForm()`、`saveGuideAndTitlesFromStudio()`、`uploadCustomBannerImg(e)`、`populateStudioFields(idx)`、`saveStudioChanges()`、`moveStudioStop(dir)`、`deleteCurrentDqStop()`、`createNewDqStop()`、`resetAllCustomEdits()`、`downloadQuestJson()`。
- `main.js`：`async initDqApp() => Promise<void>`（於 `DOMContentLoaded` 觸發）。

## 4. 外部資料與設定檔

- `web/data/config.json`：全站可調數值與設定（預設地區與路線、10 組 `localStorage` 鍵名、策展密碼預設值 `2026`／連點次數 `5`／時間窗 `1800ms`、Web Audio 各音效頻率與音量、TTS 語速 `0.96`／音調 `0.98`／聲線權重、走讀打字間隔 `22ms`／抵達延遲 `550ms`／預設步數 `10`／BPM `90`、地圖縮放 `17`、討論在線逾時 `60000ms`／舊虛擬使用者過濾名單、加賀 7 路線卡片視覺配色、點字編輯白名單 ID）。
- `web/data/icons.json`：76 款 Nano Banana 原創現代扁平文青插畫 PNG 圖示索引（8 款導覽與功能圖示、32 款下北澤與加賀全站地標圖示、36 款內建 Emoji 全面替換對照表），圖檔位於 `web/assets/icons/*.png`。
- `web/assets/japan-map.svg`：首頁高精細日本列島 SVG 互動地圖（高亮石川縣與東京都）。
- `web/assets/stage_banner.jpg`：預設首頁與走讀手冊舞台視覺圖片。
- `web/data/shimokitazawa.json`：東京・下北澤地區設定、路徑卡設定與雙小說 5 站完整文案、步數、BPM、營業資訊與思考題。
- `web/data/kaga-station.json`：石川・加賀溫泉站後站（8 站）與前站（9 站）設定、雙民宿（白山台 8-112／松が丘 1-14-7）起點變體與獨立站點清單。
- `web/data/kaga-onsen.json`：加賀溫泉鄉其餘 5 條路線（山中溫泉、山代溫泉、片山津溫泉、橋立漁港、大聖寺城下町）完整設定與站點清單。

## 5. 站號與播放狀態

`config.json` 的 `stationCodes` 決定首碼，後兩碼為原始站點 `id + 1`，左側補零。更版時保留已發行的首碼、站點 ID 和地標鍵。系統在載入本機編輯前建立索引，依 ID 及 `lmKey` 在當前路線定位。自訂新增站使用獨立的本機 ID。

| 站號 | 路線 | 起點 |
| --- | --- | --- |
| 001–005 | 下北澤 | 車站前 |
| 101–108 | 加賀溫泉站後站 | 白山台 |
| 201–208 | 加賀溫泉站後站 | 松が丘 |
| 301–309 | 加賀溫泉站前站 | 白山台 |
| 401–409 | 加賀溫泉站前站 | 松が丘 |
| 501–502 | 山中 | 菊之湯 |
| 601–602 | 山代 | 古總湯 |
| 701–702 | 片山津 | 總湯與湖畔 |
| 801–802 | 橋立 | 北前船之里資料館 |
| 901–902 | 大聖寺 | 山之文化館 |

- 首頁接收三位數字，部署版也支援 `#walk=002`。開啟後停在出發指引，網址不帶管理參數給同行者。單檔版只複製站號。
- `lw_last_walk_stop_v1` 記錄一筆本機路線、起點、站點身分、顯示名稱與站序。返回該站時重新核對身分。清除站點不會清除策展內容。
- `curStopIdx` 是耳機裡正在聽的站。`mapStopIdx` 是地圖預覽的站。按下「從這站走讀」才會切換站點並停止舊播放。
- 同一頁面暫停時，`walkTrack` 保存句子索引或音訊物件。背景音樂跟隨暫停。離開路線、主動換站、進入管理或停止會清空播放狀態。
- `scripts/preview.js` 產生單檔版，與網站共用頁面、播放器、站號、JSON 和圖片。驗證方式請見 README。

## 6. 發布與後續驗證

GitHub Pages 工作流程只在推送到 main 或手動啟動時執行。原 Netlify 連結與舊版 PDF 保留為歷史資料。實機驗證重點為 iPhone 與 Android 的中文語音、真人錄音接續、切頁操作與戶外網路下的地圖載入。討論頁仍使用本機儲存與 BroadcastChannel，跨裝置即時語音尚未串接。
