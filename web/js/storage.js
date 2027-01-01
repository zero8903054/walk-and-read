// ============================================================================
// js/storage.js — localStorage 封裝與全站客製化文案持久化（完全相容既有鍵名）
// ============================================================================
const PROTECTED_RUNTIME_IDS = new Set([
  "btnPrevStop", "btnNextStop", "miniPlay", "walkPlayLabel", "storySpeak", "playFinal",
  "cmdStage-ready", "cmdStage-walking", "cmdStage-arrived", "liveRecStopBtn", "voicePreview",
  "walkArrivedNextBtn", "btnLeavePub", "soundBtn", "pubTabVoiceLabel",
  "topVoiceBtn", "startQuestBtnLabel", "walkPlayBtn", "btnForceArrive",
  "walkStartBtn", "btnSpeakOrientation", "walkBgmToggleBtn", "walkProgressLabel",
  "dqMicBtnLabel", "recCrystalBtn", "mirrorNowBtn", "mirrorPastBtn",
  "statOnline", "statStopIdx", "pixelStepReadout", "statTotalSteps",
  "pixelBpmReadout", "customAudioStatusBadge", "mapDirectoryCount", "guideBooksChevron"
]);

function getStorageKey(alias, fallback) {
  return APP_CONFIG.storageKeys?.[alias] || fallback;
}

function lsGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

function lsSet(key, obj) {
  try { localStorage.setItem(key, JSON.stringify(obj)); } catch {}
}

function getHeaderContextKey() {
  if (currentViewId === "view-home") return "home";
  if (currentViewId === "view-departure") return "departure_"+currentArea;
  if (currentViewId === "view-routes") return "routes_" + currentArea;
  return `route_${getActiveRouteKeyId()}_${currentViewId}`;
}

function saveContextSpecificCustomizations() {
  const hdrKey = getStorageKey("customHeaders", "lw_custom_headers_v1");
  const mapH = lsGet(hdrKey, {});
  const subEl = $("headerRegionSub"), titEl = $("headerRegionTitle");
  if (subEl && titEl) {
    mapH[getHeaderContextKey()] = { sub: subEl.innerHTML, title: titEl.innerHTML };
    lsSet(hdrKey, mapH);
  }

  const routeUiKey = getStorageKey("customRouteUi", "lw_custom_route_ui_v1");
  const rk = getActiveRouteKeyId();
  const mapR = lsGet(routeUiKey, {});
  mapR[rk] = mapR[rk] || {};
  if (currentViewId === "view-hub") {
    ["hubRouteRegionSub", "hubRouteTitle", "hubRouteStopsSummary"].forEach(id => {
      const el = $(id); if (el) mapR[rk][id] = el.innerHTML;
    });
  }
  if (currentViewId === "view-map" && $("mapWindowTitleTag")) {
    mapR[rk].mapWindowTitleTag = $("mapWindowTitleTag").innerHTML;
  }
  lsSet(routeUiKey, mapR);
}

function loadContextSpecificCustomizations() {
  const btnMap = lsGet(getStorageKey("customBtnLabels", "lw_custom_btn_labels"));
  if (btnMap) {
    Object.keys(kagaRoutesConfig).forEach(rKey => {
      if (btnMap["routeCardTitle-" + rKey]) {
        const tmp = document.createElement("div");
        tmp.innerHTML = btnMap["routeCardTitle-" + rKey];
        const txt = (tmp.textContent || "").trim();
        if (txt) kagaRoutesConfig[rKey].routeName = txt;
      }
    });
  }

  const rk = getActiveRouteKeyId();
  const routeUi = lsGet(getStorageKey("customRouteUi", "lw_custom_route_ui_v1"), {})[rk];
  if (routeUi) {
    (APP_CONFIG.inlineEdit?.routeScopedIds || ["hubRouteRegionSub", "hubRouteTitle", "hubRouteStopsSummary", "mapWindowTitleTag"])
      .forEach(id => { if (routeUi[id]) setHtml(id, routeUi[id]); });
  }

  const hdr = lsGet(getStorageKey("customHeaders", "lw_custom_headers_v1"), {})[getHeaderContextKey()];
  if (hdr) {
    if (hdr.sub) setHtml("headerRegionSub", hdr.sub);
    if (hdr.title) setHtml("headerRegionTitle", hdr.title);
  } else if (!["view-home","view-routes","view-departure"].includes(currentViewId)) {
    const g = lsGet(getStorageKey("customGuidePrefix", "lw_custom_guide_") + rk);
    if (g?.headerSub) setText("headerRegionSub", g.headerSub);
    if (g?.headerTitle) setText("headerRegionTitle", g.headerTitle);
  }
}

function saveSingleCustomLabel(id, htmlVal) {
  if (!id || PROTECTED_RUNTIME_IDS.has(id)) return;
  const k = getStorageKey("customBtnLabels", "lw_custom_btn_labels");
  const map = lsGet(k, {});
  map[id] = htmlVal;
  lsSet(k, map);
}

function saveAllCustomButtonLabels() {
  const k = getStorageKey("customBtnLabels", "lw_custom_btn_labels");
  const map = lsGet(k, {});
  editableButtonIds.forEach(id => {
    if (PROTECTED_RUNTIME_IDS.has(id)) return;
    const el = $(id);
    if (el) map[id] = el.innerHTML;
  });
  lsSet(k, map);
  saveContextSpecificCustomizations();
}

function loadAllCustomButtonLabels() {
  const map = lsGet(getStorageKey("customBtnLabels", "lw_custom_btn_labels"));
  if (!map) return;
  Object.keys(map).forEach(id => {
    if (!routeScopedIdSet.has(id) && !PROTECTED_RUNTIME_IDS.has(id) && map[id]) setHtml(id, map[id]);
  });
}

function persistCurrentGuideAndTitles() {
  const rk = getActiveRouteKeyId();
  lsSet(getStorageKey("customGuidePrefix", "lw_custom_guide_") + rk, {
    headerSub: getText("headerRegionSub"),
    headerTitle: getText("headerRegionTitle"),
    stageTag: getText("guideStageTag"),
    stageDesc: getHtml("guideStageDesc"),
    booksTag: getText("guideBooksTag"),
    booksContent: getHtml("guideBooksContent"),
    startBtnLabel: getText("startQuestBtnLabel")
  });
  lsSet(getStorageKey("customNav", "lw_custom_nav"), {
    n1: getText("navLabel-guide"), n2: getText("navLabel-walk"),
    n3: getText("navLabel-map"), n4: getText("navLabel-discuss")
  });
  saveContextSpecificCustomizations();
}

function persistCurrentStops() {
  if (currentArea==="kaga" && activePlan && !activePlan.all) return;
  if (currentArea==="kaga" && activePlan?.all) {
    kagaRoutesConfig[currentKagaRoute].stops=questStops;
    activePlan=buildPlan(currentKagaRoute,activePlan.at,true);
  }
  lsSet(getStorageKey("customStopsPrefix", "lw_custom_stops_v3_") + getActiveRouteKeyId(), questStops);
}

function loadSavedCustomizations() {
  loadAllCustomButtonLabels();
  const nav = lsGet(getStorageKey("customNav", "lw_custom_nav"));
  if (nav) {
    if (nav.n1) setText("navLabel-guide", nav.n1);
    if (nav.n2) setText("navLabel-walk", nav.n2);
    if (nav.n3) setText("navLabel-map", nav.n3);
    if (nav.n4) setText("navLabel-discuss", nav.n4);
  }
  try {
    const banner = localStorage.getItem(getStorageKey("customBannerPrefix", "lw_custom_banner_") + currentArea);
    if (banner) {
      if ($("guideBannerImg")) $("guideBannerImg").src = banner;
      if ($("homeHeroBannerImg")) $("homeHeroBannerImg").src = banner;
    }
  } catch {}

  const rk = getActiveRouteKeyId();
  const g = lsGet(getStorageKey("customGuidePrefix", "lw_custom_guide_") + rk);
  if (g) {
    if (g.headerSub) setText("headerRegionSub", g.headerSub);
    if (g.headerTitle) setText("headerRegionTitle", g.headerTitle);
    if (g.stageTag) setText("guideStageTag", g.stageTag);
    if (g.stageDesc) setHtml("guideStageDesc", g.stageDesc);
    if (g.booksTag) setText("guideBooksTag", g.booksTag);
    if (g.booksContent) setHtml("guideBooksContent", g.booksContent);
    if (g.startBtnLabel) setText("startQuestBtnLabel", g.startBtnLabel);
  }
  if (currentArea!=="kaga") applySavedStopsToRouteArray(rk, questStops);
  loadContextSpecificCustomizations();
}
