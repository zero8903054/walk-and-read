# 《小說裡的風景》邊走邊聽＋出發三指引＋BGM 雙軌設計規格書

## 1. 改版目標
將原本「站定聽導讀 → 單純數拍走 → 抵達」的三段切分，重構為貼近真實戶外步行收聽習慣的 **「出發三指引 → 按開始邊走邊聽 → 抵達」** 流程，並預留每站獨立 **BGM 背景音樂雙軌** 架構，完全移除強制 BPM 數拍滴答聲。

## 2. 新狀態機（`curStage`: `ready` → `walking` → `arrived`）
- **`ready`（出發定位）**：顯示三項現場對位提示（`👀 看到的地點 seePoint`、`📍 站的地點 standPoint`、`🧭 走的方向 walkDirection`），附 `🔊 播報指引` 鈕；使用者對好方向後點擊主按鈕 `▶ 開始走讀（邊走邊聽）`。
- **`walking`（邊走邊聽）**：定位卡收合為單行方向提示，同步播放人聲朗讀（系統自然人聲 TTS 或真人 MP3）與該站 BGM 背景音軌（朗讀中自動 ducking 降音），進度條顯示即時朗讀句數或 MP3 時間軸；支援隨時暫停／繼續與按 `✓ 已抵達`。朗讀完畢自動平滑銜接至 `arrived`。
- **`arrived`（抵達定點）**：顯示抵達提示與右前方場景描寫，銜接「🪞 今昔與營業抽屜」、「💬 本站討論」與「前往下一站」。

## 3. 外置資料與相容性
- `web/data/config.json`：新增 `audio.bgm`（`defaultVolume: 0.22`, `duckedVolume: 0.12`, `loop: true`）與 `walk` 朗讀進度參數。
- `web/data/shimokitazawa.json`、`kaga-station.json`、`kaga-onsen.json`：每站新增 `seePoint`、`standPoint`、`walkDirection`、`bgmUrl: null`。
- `localStorage` 向後相容：載入舊版 `lw_custom_stops_v3_*` 時，若缺少上述欄位會自動由預設 JSON 補齊，保留使用者既有修改。
- 策展人點字編輯與後台表單（`view-studio`、`voiceModal`）完整支援修改三指引與上傳 BGM MP3。
