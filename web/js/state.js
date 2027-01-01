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
let pubMode = "text";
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
    if (rk.startsWith("kaga_")) {
      // Old snapshots contain whole routes, including unedited old defaults.
      // Migrate by permanent identity, never by today's position.
      if (arr.some(s=>s.schedule)) target.splice(0,target.length,...arr);
      else {
        const old = new Map(arr.map(s=>[stopIdentity(s),s]));
        target.forEach(s=>{
          const prior=old.get(stopIdentity(s));
          if (!prior) return;
          for (const field of ["customAudioUrl","bgmUrl","chats","crystals","bpm","sfx"]) {
            if (prior[field]!=null) s[field]=prior[field];
          }
          const original=APP_CONFIG.kagaLegacy?.[rk.split("_").slice(1,-1).join("_")]?.[stopIdentity(s)];
          if (original) for (const [field,stamp] of Object.entries(original)) {
            if (prior[field] && legacyStamp(prior[field])!==stamp) s[field]=prior[field];
          }
        });
        target.push(...arr.filter(s=>typeof s.id==="string"));
      }
      target.forEach(stripLegacyVirtualEntries);
      return;
    }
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

const legacyStamp = value => Array.from(String(value)).reduce((a,c)=>(31*a+c.codePointAt(0))>>>0,0);
const publishedRoutes = new Map();
function rebuildKagaStationStops() {
  for (const rk of APP_CONFIG.kagaRouteKeys) {
    const cfg=kagaRoutesConfig[rk], start=currentKagaStartKey;
    if (!publishedRoutes.has(rk)) publishedRoutes.set(rk,cfg.stops);
    let base=publishedRoutes.get(rk);
    if (rk==="station_back") {
      const source=[cfg.startVariants[start],kagaSecondHomeVariants[start],...kagaBackIndividualStops];
      base=cfg.order[start].map(id=>source.find(s=>s.id===id));
    }
    if (rk==="station_front") base=[cfg.startVariants[start],...kagaFrontIndividualStops];
    cfg.stops=base.map(s=>({...s}));
    applySavedStopsToRouteArray(`kaga_${rk}_${start}`,cfg.stops);
    attachKagaStories(rk,base,cfg.stops);
  }
  applySavedStopsToRouteArray("shimokita", shimokitaStops);
}

function prepareKagaEditor() {
  if (currentArea!=="kaga" || !activePlan) return;
  const keep=stopIdentity(questStops[curStopIdx]);
  switchKagaRoute(currentKagaRoute,true);
  curStopIdx=Math.max(0,questStops.findIndex(s=>stopIdentity(s)===keep));
  syncStopDropdowns();
  renderWalkView();
}

function syncStopDropdowns() {
  ["questStopSelect", "studioSel"].forEach(id => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = "";
    questStops.forEach((s, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = currentArea==="kaga" ? `第 ${i+1} 站：${shortStopName(s)}` : s.title;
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
  // The map tab renders pins and the directory when opened. A station link only needs the reader.
  if (currentViewId === "view-map") renderPixelMap();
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
  activePlan = null;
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

function switchKagaRoute(routeKey, all=planState.all || inlineEditEnabled, direct="", saved=null) {
  stopWalkAudio();
  const selected = kagaRoutesConfig[routeKey] ? routeKey : "station_back";
  rebuildKagaStationStops();
  const plan=buildPlan(selected,saved?.at || (direct ? japanNow() : planState.at || japanNow()),all,direct,saved);
  if (saved) {
    if (saved.order.length!==plan.rows.length ||
        plan.rows.some((row,i)=>stopIdentity(row.stop)!==saved.order[i])) return false;
    plan.restored=true;
  }
  if (!plan.rows.length) {
    planState.expanded=selected;
    renderRoutesScreen();
    return false;
  }
  currentKagaRoute=selected;
  activePlan=plan;
  const cfg=kagaRoutesConfig[selected];
  const shortRoute = (cfg.routeName.split("：")[1] || cfg.routeName).split("（")[0].trim();
  questStops = plan.rows.map(r=>r.stop);

  setText("headerRegionSub", cfg.subTitle);
  setText("headerRegionTitle", shortRoute);
  setText("guideStageTag", cfg.routeName.split("（")[0]);
  setHtml("guideStageDesc", cfg.stageDesc);
  setText("guideBooksTag", cfg.bookSummaryTitle || "📖 本路線導讀");
  setHtml("guideBooksContent", cfg.bookSummaryHtml);
  setText("startQuestBtnLabel", `▶ 從「${shortStopName(questStops[0])}」展開巡禮`);
  setText("mapWindowTitleTag", `加賀・${shortRoute} 地圖`);

  curStopIdx = 0; curStage = "ready"; curStep = 0;
  refreshActiveRouteViews();
  syncHeaderStartPill();
  playDqTextBlip();
  return true;
}

function switchKagaStationStart(startKey) {
  stopWalkAudio();
  currentKagaStartKey = startKey;
  syncStartSelection();
  rebuildKagaStationStops();

  if (currentViewId !== "view-departure" && currentArea === "kaga" && isKagaStationRoute(currentKagaRoute)) {
    switchKagaRoute(currentKagaRoute);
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
  for (const key of ["hakusandai","matsugaoka"]) $("startPointBtn-"+key)?.setAttribute("aria-pressed",String(startKey===key));
  ["startPointBtn-hakusandai", "hubStartBtn-hakusandai"].forEach(id => toggleActive(id, startKey === "hakusandai"));
  ["startPointBtn-matsugaoka", "hubStartBtn-matsugaoka"].forEach(id => toggleActive(id, startKey === "matsugaoka"));
}
