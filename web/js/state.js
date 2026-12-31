// ============================================================================
// js/state.js — 全域運行狀態、路線與雙民宿起點管理
// ============================================================================
let currentArea = "shimokita";
let currentKagaRoute = "station_back";
let currentKagaStartKey = "hakusandai";
let questStops = [];
let currentViewId = "view-home";
let curTab = "walk";
let curStopIdx = 0;
let curStage = "ready";
let isPlaying = false;
let typeTimer = null;
let curStep = 0;
let totalStepsWalked = 0;
let sound8BitOn = true;
let mirrorMode = "now";
let pubMode = "voice";
let micActive = false;
let recCrystalActive = false;
let inlineEditEnabled = false;
let isCuratorUnlocked = false;
let defaultShimokitaBooksHtml = "";

let legacyVirtualUserSet = new Set();
let routeScopedIdSet = new Set();
let editableButtonIds = [];
let extraEditableIds = [];

function initConfigDerivedState() {
  const ie = APP_CONFIG.inlineEdit || {};
  legacyVirtualUserSet = new Set(APP_CONFIG.discuss?.legacyVirtualUsers || []);
  routeScopedIdSet = new Set(ie.routeScopedIds || []);
  const cardIds = (ie.routeCardKeyPrefixes || []).flatMap(k => [
    `routeCardBadge-${k}`, `routeCardCount-${k}`, `routeCardTitle-${k}`,
    `routeCardStopsLabel-${k}`, `routeCardStopsPreview-${k}`, `routeCardBtn-${k}`
  ]);
  const navIds = (ie.navKeys || []).flatMap(k => [`navLabel-${k}`, `navDesc-${k}`, `navEnter-${k}`]);
  editableButtonIds = [...(ie.editableButtonIds || []), ...cardIds, ...navIds];
  extraEditableIds = [...(ie.extraEditableIds || [])];

  currentArea = APP_CONFIG.app?.defaultArea || "kaga";
  currentKagaRoute = APP_CONFIG.app?.defaultKagaRoute || "station_back";
  currentKagaStartKey = APP_CONFIG.app?.defaultKagaStart || "hakusandai";
  questStops = shimokitaStops;
}

const isKagaStationRoute = rk => rk === "station_back" || rk === "station_front";
const getActiveRouteKeyId = () => currentArea === "shimokita" ? "shimokita" : `kaga_${currentKagaRoute}_${currentKagaStartKey}`;

function stripLegacyVirtualEntries(stopObj) {
  if (!stopObj) return;
  if (Array.isArray(stopObj.crystals)) stopObj.crystals = stopObj.crystals.filter(c => c && !legacyVirtualUserSet.has(c.user));
  if (Array.isArray(stopObj.chats)) stopObj.chats = stopObj.chats.filter(c => c && !legacyVirtualUserSet.has(c.user));
}

function applySavedStopsToRouteArray(rk, target) {
  const prefix = getStorageKey("customStopsPrefix", "lw_custom_stops_v3_");
  const arr = lsGet(prefix + rk);
  if (Array.isArray(arr) && arr.length > 0) {
    const defaults = target.slice();
    arr.forEach((item, idx) => {
      stripLegacyVirtualEntries(item);
      const def = defaults[idx] || {};
      if (!item.seePoint && def.seePoint) item.seePoint = def.seePoint;
      if (!item.standPoint && def.standPoint) item.standPoint = def.standPoint;
      if (!item.walkDirection && def.walkDirection) item.walkDirection = def.walkDirection;
      if (item.bgmUrl === undefined) item.bgmUrl = def.bgmUrl ?? null;
    });
    target.length = 0;
    arr.forEach(item => target.push(item));
  }
}

function rebuildKagaStationStops() {
  const back = kagaRoutesConfig.station_back;
  if (back) {
    back.stops = [back.startVariants[currentKagaStartKey], kagaSecondHomeVariants[currentKagaStartKey], ...kagaBackIndividualStops];
    applySavedStopsToRouteArray("kaga_station_back_" + currentKagaStartKey, back.stops);
  }

  const front = kagaRoutesConfig.station_front;
  if (front) {
    front.stops = [front.startVariants[currentKagaStartKey], ...kagaFrontIndividualStops];
    applySavedStopsToRouteArray("kaga_station_front_" + currentKagaStartKey, front.stops);
  }

  (APP_CONFIG.kagaRouteKeys || []).filter(rk => !isKagaStationRoute(rk)).forEach(rk => {
    if (kagaRoutesConfig[rk]?.stops) applySavedStopsToRouteArray(`kaga_${rk}_${currentKagaStartKey}`, kagaRoutesConfig[rk].stops);
  });
  applySavedStopsToRouteArray("shimokita", shimokitaStops);
}

function syncStopDropdowns() {
  ["questStopSelect", "studioSel"].forEach(id => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = "";
    questStops.forEach((s, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = s.title;
      sel.appendChild(opt);
    });
  });
  const qSel = $("questStopSelect");
  if (qSel) qSel.value = curStopIdx;
  setText("statStopIdx", `${curStopIdx + 1}/${questStops.length}`);
}

function refreshActiveRouteViews() {
  mapStopIdx = curStopIdx;
  loadSavedCustomizations();
  syncStopDropdowns();
  renderWalkView();
  renderPixelMap();
  renderPubView();
  populateStudioFields(0);
}

function switchArea(areaKey) {
  stopWalkAudio();
  currentArea = areaKey;
  if (areaKey === "kaga") {
    switchKagaRoute(currentKagaRoute);
    return;
  }
  questStops = shimokitaStops;
  setText("headerRegionSub", shimokitaConfig.regionSub || "TOKYO · SHIMOKITAZAWA");
  setText("headerRegionTitle", "東京・下北澤巡禮");
  setText("guideStageTag", shimokitaConfig.stageTag || "冒險舞台：下北澤");
  setHtml("guideStageDesc", shimokitaConfig.stageDesc || "");
  setText("guideBooksTag", shimokitaConfig.booksTag || "📖 雙小說作品導讀");
  if (defaultShimokitaBooksHtml) {
    setHtml("guideBooksContent", defaultShimokitaBooksHtml);
    buildAllSfcSprites();
  }
  setText("startQuestBtnLabel", shimokitaConfig.startBtnLabel || "▶ 從「下北澤車站前」展開巡禮");
  setText("mapWindowTitleTag", shimokitaConfig.mapWindowTitle || "下北澤巡禮地圖");
  curStopIdx = 0; curStage = "ready"; curStep = 0;
  refreshActiveRouteViews();
  syncHeaderStartPill();
  playDqTextBlip();
}

function switchKagaRoute(routeKey) {
  stopWalkAudio();
  currentKagaRoute = kagaRoutesConfig[routeKey] ? routeKey : "station_back";
  rebuildKagaStationStops();
  const cfg = kagaRoutesConfig[currentKagaRoute];
  const shortRoute = (cfg.routeName.split("：")[1] || cfg.routeName).split("（")[0].trim();
  questStops = cfg.stops;

  setText("headerRegionSub", cfg.subTitle);
  setText("headerRegionTitle", shortRoute);
  setText("guideStageTag", cfg.routeName.split("（")[0]);
  setHtml("guideStageDesc", cfg.stageDesc);
  setText("guideBooksTag", cfg.bookSummaryTitle || "📖 本路線導讀");
  setHtml("guideBooksContent", cfg.bookSummaryHtml);
  setText("startQuestBtnLabel", `▶ 從「${cfg.stops[0].title.split("：")[1] || cfg.stops[0].title}」展開巡禮`);
  setText("mapWindowTitleTag", `加賀・${shortRoute} 地圖`);

  curStopIdx = 0; curStage = "ready"; curStep = 0;
  refreshActiveRouteViews();
  syncHeaderStartPill();
  playDqTextBlip();
}

function switchKagaStationStart(startKey) {
  stopWalkAudio();
  currentKagaStartKey = startKey;
  syncStartSelection();
  rebuildKagaStationStops();

  if (currentArea === "kaga" && isKagaStationRoute(currentKagaRoute)) {
    questStops = kagaRoutesConfig[currentKagaRoute].stops;
    curStopIdx = 0; curStage = "ready"; curStep = 0;
    const first = questStops[0].title.split("：")[1] || questStops[0].title;
    setText("startQuestBtnLabel", `▶ 從「${first}」展開巡禮`);
    refreshActiveRouteViews();
  }
  renderRoutesScreen();
  if (FEATURE_TABS.includes(curTab) && currentViewId === "view-" + curTab && isKagaStationRoute(currentKagaRoute)) {
    rememberWalkStop();
  }
  syncHeaderStartPill();
  playDqTextBlip();
}

function syncStartSelection() {
  const startKey = currentKagaStartKey;
  ["startPointBtn-hakusandai", "hubStartBtn-hakusandai"].forEach(id => toggleActive(id, startKey === "hakusandai"));
  ["startPointBtn-matsugaoka", "hubStartBtn-matsugaoka"].forEach(id => toggleActive(id, startKey === "matsugaoka"));
}
