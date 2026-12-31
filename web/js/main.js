// ============================================================================
// js/main.js — 應用程式啟動入口（載入外部 JSON/SVG ➔ 掛載視圖 ➔ 初始化模組）
// ============================================================================
async function initDqApp() {
  await loadAllAppData();
  initConfigDerivedState();
  indexStationCodes();
  initAudioDefaults();
  mountAllTemplates();
  hydrateStaticIcons();

  rebuildKagaStationStops();
  questStops = kagaRoutesConfig[currentKagaRoute]?.stops || shimokitaStops;
  renderHomeJapanMap();
  buildAllSfcSprites();
  const gbc = $("guideBooksContent");
  if (gbc && !defaultShimokitaBooksHtml) defaultShimokitaBooksHtml = gbc.innerHTML;
  initDiscussSync();
  initNaturalVoices();
  if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = initNaturalVoices;

  loadKagaSharedChannel();
  loadSavedCustomizations();
  checkUrlCuratorAutoUnlock();
  syncCuratorUiState();

  syncStopDropdowns();
  renderWalkView();
  renderPixelMap();
  renderPubView();
  populateStudioFields(0);
  renderRoutesScreen();
  syncHeaderStartPill();

  switchArea(APP_CONFIG.app?.defaultArea || "kaga");
  switchKagaRoute(APP_CONFIG.app?.defaultKagaRoute || "station_back");
  goToHomeScreen();
  followStationLink();
  initAppearance();
  enableReaderKeys();
  syncSoundButton();
  window.addEventListener("hashchange", followStationLink);
}

window.addEventListener("DOMContentLoaded", () => {
  initDqApp().catch(err => {
    console.error("App initialization failed:", err);
    const root = $("viewsRoot");
    if (root) {
      root.innerHTML = `<div class="dq-window p-4 text-xs text-[#deb3c8] space-y-2">
        <div class="font-bold">⚠️ 外部資料檔載入失敗</div>
        <p class="text-gray-200">請透過本機伺服器或靜態網站網址開啟本頁，以載入 <code>data/*.json</code>。</p>
        <p class="text-[11px] text-gray-400 font-mono">${String(err?.message || err)}</p>
      </div>`;
    }
  });
});
