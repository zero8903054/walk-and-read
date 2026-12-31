# 小說裡的風景：日本文學與在地生活聲音走讀平台
**Literary & Local Sound Walk Workspace（嚴格模組化＋外置 JSON 版）**

本資料夾為「《小說裡的風景》日本文學與在地生活聲音走讀平台」專屬工作區，包含嚴格遵循模組化規範（單檔 ≤ 300 行、數值與資料全外置 JSON/SVG）的行動網頁應用程式、`PROJECT_MAP.md` 接口契約、專案企劃書（PDF）、系統設計式樣書（Markdown + PDF）與視覺素材。

## 這一版怎麼試

1. 在首頁選「輸入站號加入」，輸入 `002` 會到下北澤的舊東北澤 3 號平交道遺址。使用 `103` 或 `203` 可以從不同民宿的後站路線加入工作室這一站。
2. 核對站位與方向後按「開始走讀」。切到地圖或手冊，頂端可以暫停、繼續或回播放器。地圖上可以先查看別站，按「從這站走讀」才會換站。切往討論會暫停。
3. 點走讀卡片右上角的站號，請同行者輸入相同的三位數字。單檔版提供站號，部署版可複製本站連結。兩位參加者各自控制播放時間。
4. 重新開啟首頁，選「回到上次的站點」就能再看出發指引。按旁邊的 × 可清除。紀錄只在允許儲存的同一瀏覽器、同一網站或檔案生效。

同頁暫停時，系統朗讀從當句開始，已載入的真人錄音從暫停秒數接續。重新開啟網頁只保留站點。自訂錄音和背景音樂使用瀏覽器暫存網址，重開需重新選檔。Google 地圖及步行導航需網路。原有討論功能限同一瀏覽器，站號僅用來對應地點，不提供跨裝置通話或同步播放。

## 資料夾結構

```text
小說裡的風景/
├── PROJECT_MAP.md                            # 模組架構、Schema、接口契約與外置設定總覽
├── README.md                                 # 工作區總覽與部署說明
├── web/                                      # 模組化行動網頁應用程式（由 GitHub Pages 發布）
│   ├── index.html                            # 主畫面與跨頁播放器
│   ├── css/
│   │   ├── utilities.css                     # 已編譯的 Tailwind 樣式
│   │   ├── continuity.css                    # 站號、上次站點與播放器
│   │   └── style.css                         # 視覺樣式系統（純白框線、灰階轉彩、編輯樣式）
│   ├── assets/
│   │   ├── stage_banner.jpg                  # 首頁與舞台預設主視覺圖片
│   │   └── japan-map.svg                     # 首頁精細日本列島 SVG 互動地圖
│   ├── data/
│   │   ├── config.json                       # 全站可調參數（密碼、音效、語音、步數、地圖、頻道）
│   │   ├── icons.json                        # 76 款原創 PNG 圖示與替換對照
│   │   ├── shimokitazawa.json                # 東京・下北澤雙小說 5 站完整資料
│   │   ├── kaga-station.json                 # 石川・加賀溫泉站前後站與雙民宿起點資料
│   │   └── kaga-onsen.json                   # 山中、山代、片山津、橋立、大聖寺 5 條路線資料
│   └── js/
│       ├── dom.js                            # DOM 讀寫工具
│       ├── data-loader.js                    # 外部 JSON/SVG 載入與圖示渲染
│       ├── views-portal.js                   # 第 1～3 層與手冊頁面模板
│       ├── views-features.js                 # 走讀、地圖、討論頁面模板
│       ├── views-studio.js                   # 策展後台與三大彈窗模板掛載
│       ├── storage.js                        # localStorage 與全站自訂內容持久化
│       ├── state.js                          # 全域狀態、雙民宿重組與路線切換
│       ├── audio.js                          # Web Audio 節拍音效、自然人聲 TTS、錄音＆MP3
│       ├── narration.js                      # 分句朗讀、MP3、背景音樂暫停與接續
│       ├── stations.js                       # 同行站號、連結與上次站點
│       ├── navigation.js                     # 三階層頁面導覽與路徑卡片渲染
│       ├── walk.js                           # 邊走邊聽三階段播放器與拉之鏡今昔對照
│       ├── map.js                            # Google Maps 定位、雙行站點圖示與店家圖鑑
│       ├── discuss.js                        # 心得討論（加賀共通頻道／下北澤分站、零虛擬人）
│       ├── auth.js                           # 策展人三重權限驗證（密碼 / ?admin= / 連點手勢）
│       ├── inline-edit.js                    # 全站點字直接編輯（WYSIWYG）
│       ├── studio.js                         # 策展人後台表單、站點增刪排序與 JSON 匯出
│       └── main.js                           # 應用程式啟動入口
├── docs/
│   ├── 小說裡的風景_設計式樣書.md              # 系統設計式樣書（Markdown 技術規格檔）
│   ├── 小說裡的風景_設計式樣書.pdf             # 系統設計式樣書（正式 A4 排版 PDF）
│   ├── 小說裡的風景_專案企劃書.pdf             # 專案企劃書（正式 A4 排版 PDF，全 8 頁）
│   └── 小說裡的風景_專案企劃書.html            # 企劃書 HTML 原始檔
└── assets/
    ├── hero_banner.jpg                       # 企劃書封面高解析街景主圖
    └── app_preview_crop.png                  # 線上實機介面截圖
```

## 本機開發與驗證

第一次開發使用 Node.js 24，在專案根目錄執行 `npm ci --ignore-scripts`。已安裝依賴的工作區可以直接測試。

| 指令 | 用途 |
| --- | --- |
| `npm test` | 建立暫存單檔，檢查網站載入及所有 `tests/verify_*.js`，結束後清除暫存檔 |
| `npm run test:watch` | 啟動後先跑一次，監測網頁、素材、資料、工具、測試、套件設定與工作流程。修正後自動重測，Ctrl+C 停止 |
| `npm run preview` | 全部通過後才輸出 `WalkRead.html`。要自訂檔名可用 `node scripts/preview.js 檔名.html` |

預覽會嵌入圖片、樣式和路線資料。超過 3,500,000 位元組、測試失敗或測試期間原始檔改變時，保留原本的預覽。若有錯誤，依終端機顯示的測試名稱查找原因，修正後再跑全套。測試會模擬時間、朗讀和媒體事件，無法評估手機喇叭、實地導航精度或現場的網路品質。

每次推送分支與建立或更新合併請求，GitHub Actions 會自動檢查該版本。測試失敗會阻止這次 Pages 部署，修正並推送後會再驗證。僅在 `main` 的網站變更或手動要求發布時部署。其他分支須包含這份工作流程才能在推送時執行。

修改工具樣式類別後，先重建 CSS 再產生預覽。

```sh
npm install --no-save --package-lock=false tailwindcss@4.2.2 @tailwindcss/oxide@4.2.2 lightningcss@1.32.0
node scripts/build-css.js
npm run preview
```

## 網頁版

- 電腦允許啟動服務時，可執行 `python3 -m http.server 8090 --bind 127.0.0.1 --directory web`，並在同一台電腦開啟 [本機預覽](http://127.0.0.1:8090/)。關閉伺服器後網址即失效。
- [GitHub Pages](https://zero8903054.github.io/walk-and-read/) 透過 `.github/workflows/pages.yml` 發布 `main` 的 `web/` 目錄。開發分支不會自動更新公開頁面。
- 策展設定只保存在本機。網址包含管理參數時，請使用站號按鈕產生分享連結，避免直接複製網址列。
