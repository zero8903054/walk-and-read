# 小說裡的風景：日本文學與在地生活聲音走讀平台
**Literary & Local Sound Walk Workspace（嚴格模組化＋外置 JSON 版）**

本資料夾為「《小說裡的風景》日本文學與在地生活聲音走讀平台」專屬工作區，包含嚴格遵循模組化規範（單檔 ≤ 300 行、數值與資料全外置 JSON/SVG）的行動網頁應用程式、`PROJECT_MAP.md` 接口契約、專案企劃書（PDF）、系統設計式樣書（Markdown + PDF）與視覺素材。

## 資料夾結構

```text
小說裡的風景/
├── PROJECT_MAP.md                            # 模組架構、Schema、接口契約與外置設定總覽
├── README.md                                 # 工作區總覽與部署說明
├── web/                                      # 模組化行動網頁應用程式（整包可部署至 Netlify）
│   ├── index.html                            # 主畫面殼層（112 行）
│   ├── css/
│   │   └── style.css                         # 視覺樣式系統（純白框線、灰階轉彩、編輯樣式）
│   ├── assets/
│   │   ├── stage_banner.jpg                  # 首頁與舞台預設主視覺圖片
│   │   └── japan-map.svg                     # 首頁精細日本列島 SVG 互動地圖
│   ├── data/
│   │   ├── config.json                       # 全站可調參數（密碼、音效、語音、步數、地圖、頻道）
│   │   ├── icons.json                        # 8 款 UI 圖示 + 32 款站點與物件向量插畫定義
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
│       ├── navigation.js                     # 四階層頁面導覽與路徑卡片渲染
│       ├── walk.js                           # 數拍走讀三階段播放器與拉之鏡今昔對照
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

## 快速啟動與部署

- **本地預覽**：`cd web && python3 -m http.server 8088` ➔ 開啟 `http://localhost:8088/`
- **線上公開網址**：https://superb-bienenstitch-f783e2.netlify.app/
- **策展人快速解鎖網址**：https://superb-bienenstitch-f783e2.netlify.app/?admin=2026 （預設密碼 `2026`）
- **部署更新至 Netlify**：將整個 `web/` 資料夾拖放至 Netlify Overview 的 Drop 區域即可完成發佈。
