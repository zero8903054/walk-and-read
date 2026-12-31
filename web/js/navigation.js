// ============================================================================
// js/navigation.js — 三層極簡導覽（首頁 ➔ 路徑清單 ➔ 底部 4 Tab 功能工作區）
// ============================================================================
const VIEW_IDS = ["view-home", "view-routes", "view-guide", "view-walk", "view-map", "view-discuss", "view-studio"];
const FEATURE_TABS = ["walk", "map", "guide", "discuss"];

function syncHeaderStartPill() {
  const inRoute = FEATURE_TABS.includes(currentViewId.replace("view-", ""));
  const showStart = inRoute && currentArea === "kaga" && isKagaStationRoute(currentKagaRoute);
  toggleHidden("headerStartPill", !showStart);
  if (showStart) {
    setText("headerStartPill", currentKagaStartKey === "hakusandai" ? "🏠 白山台 ▾" : "🏠 松が丘 ▾");
  }
}

function toggleQuickKagaStart() {
  if (currentArea !== "kaga" || !isKagaStationRoute(currentKagaRoute)) return;
  switchKagaStationStart(currentKagaStartKey === "hakusandai" ? "matsugaoka" : "hakusandai");
}

function showOnlySection(secId) {
  closeAllBottomSheets();
  currentViewId = secId;
  if (secId === "view-home") renderResumeCard();
  syncPlaybackControls();
  VIEW_IDS.forEach(id => toggleHidden(id, id !== secId));

  const app = APP_CONFIG.app || {};
  const isHome = secId === "view-home";
  const isRoutes = secId === "view-routes";
  const isStudio = secId === "view-studio";
  const inFeature = !isHome && !isRoutes && !isStudio;

  toggleHidden("btnBackHierarchy", isHome);
  toggleHidden("bottomTabBar", !inFeature);

  FEATURE_TABS.forEach(tab => toggleActive("tabBtn-" + tab, secId === "view-" + tab));

  if (isHome) {
    setText("headerRegionSub", app.homeHeaderSub || "JAPAN LITERARY SOUND WALK");
    setText("headerRegionTitle", "小說裡的風景");
  } else if (isRoutes) {
    setText("headerRegionSub", currentArea === "kaga" ? app.kagaRoutesHeaderSub : app.shimokitaRoutesHeaderSub);
    setText("headerRegionTitle", currentArea === "kaga" ? "石川・加賀溫泉" : "東京・下北澤");
  } else if (isStudio) {
    setText("headerRegionSub", "CURATOR STUDIO");
    setText("headerRegionTitle", "策展人管理後台");
  } else {
    syncRouteHeaderTitle();
  }

  syncHeaderStartPill();
  window.scrollTo?.(0, 0);
  loadAllCustomButtonLabels();
  loadContextSpecificCustomizations();
  applyInlineEditState();
}

function syncRouteHeaderTitle() {
  if (currentArea === "kaga") {
    const cfg = kagaRoutesConfig[currentKagaRoute] || kagaRoutesConfig.station_back;
    if (!cfg) return;
    const shortTitle = (cfg.routeName.split("：")[1] || cfg.routeName).split("（")[0].trim();
    setText("headerRegionSub", cfg.subTitle);
    setText("headerRegionTitle", shortTitle);
  } else {
    setText("headerRegionSub", shimokitaConfig.regionSub || "TOKYO · SHIMOKITAZAWA");
    setText("headerRegionTitle", "東京・下北澤巡禮");
  }
}

function handleHierarchyBack() {
  if (currentViewId === "view-routes") goToHomeScreen();
  else if (currentViewId === "view-studio") goToHubScreen();
  else goToRoutesScreen();
}

function goToHomeScreen() { stopWalkAudio(); showOnlySection("view-home"); playDqTextBlip(); }

function enterAreaRoutes(areaKey) {
  stopWalkAudio();
  switchArea(areaKey);
  renderRoutesScreen();
  showOnlySection("view-routes");
  playDqTextBlip();
}

function goToRoutesScreen() {
  stopWalkAudio();
  renderRoutesScreen();
  showOnlySection("view-routes");
  playDqTextBlip();
}

function buildRouteCardHtml({ key, iconSrc, accent, badge, count, title }) {
  const cleanTitle = (title.split("（")[0] || title).trim();
  return `
    <img src="${iconSrc}" class="always-color w-11 h-11 rounded-xl bg-[#0e1420] border border-white/10 p-1.5 shrink-0" alt="" />
    <div class="min-w-0 flex-1">
      <div id="routeCardTitle-${key}" class="text-[13px] font-bold text-white truncate">${cleanTitle}</div>
      <div id="routeCardBadge-${key}" class="text-[11px] truncate mt-0.5" style="color:${accent}">${badge}</div>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
      <span id="routeCardCount-${key}" class="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-slate-200 font-num">${count} 站</span>
      <span class="text-slate-500 text-base leading-none">›</span>
    </div>
  `;
}

function renderRoutesScreen() {
  const container = $("routesCardsContainer");
  if (!container) return;
  container.innerHTML = "";
  const isKaga = currentArea === "kaga";
  toggleHidden("routesKagaStartBox", !isKaga);

  if (isKaga) {
    setText("routesPageTitleTag", "石川・加賀溫泉路線");
    setText("routesPageSubtitle", "全 7 條走讀路線，選定後直接進入聲音走讀");
    rebuildKagaStationStops();

    (APP_CONFIG.kagaRouteCards || []).forEach(item => {
      const cfg = kagaRoutesConfig[item.key];
      if (!cfg) return;
      const isSelected = currentKagaRoute === item.key;
      const card = document.createElement("div");
      card.className = `app-card p-3 flex items-center gap-3 cursor-pointer hover:bg-[#1a2130] transition ${isSelected ? "border-[#e6d8a8]/45" : ""}`;
      card.onclick = () => selectRouteAndOpenHub(item.key);
      card.innerHTML = buildRouteCardHtml({
        key: item.key,
        iconSrc: sfcLandmarkUrls[item.iconKey] || sfcLandmarkUrls[cfg.stops[0]?.lmKey] || "",
        accent: item.accent,
        badge: item.badge,
        count: cfg.stops.length,
        title: cfg.routeName
      });
      container.appendChild(card);
    });
  } else {
    const rc = shimokitaConfig.routeCard || {};
    setText("routesPageTitleTag", "東京・下北澤路線");
    setText("routesPageSubtitle", "雙推理小說聖地巡禮，選定後直接開始");
    const card = document.createElement("div");
    card.className = "app-card p-3.5 flex items-center gap-3 cursor-pointer hover:bg-[#1a2130] transition border-[#a8d5ba]/35";
    card.onclick = () => selectRouteAndOpenHub(rc.key || "shimokita_main");
    card.innerHTML = buildRouteCardHtml({
      key: rc.key || "shimokita_main",
      iconSrc: sfcLandmarkUrls[rc.iconKey || "lm2"] || sfcLandmarkUrls.lm0 || "",
      accent: rc.accent || "#a8d5ba",
      badge: rc.badge || "雙小說經典路線",
      count: shimokitaStops.length,
      title: rc.title || "下北澤雙重奏"
    });
    container.appendChild(card);
  }
  loadAllCustomButtonLabels();
  applyInlineEditState();
}

function selectRouteAndOpenHub(routeKey) {
  stopWalkAudio();
  if (currentArea === "kaga" && routeKey !== "shimokita_main") switchKagaRoute(routeKey);
  else switchArea("shimokita");
  openFeaturePage(APP_CONFIG.ui?.defaultRouteTab || "walk");
}

function goToHubScreen() {
  openFeaturePage(APP_CONFIG.ui?.defaultRouteTab || "walk");
}

function renderHubScreen() {
  syncRouteHeaderTitle();
  syncHeaderStartPill();
  setText("statStopIdx", `${curStopIdx + 1}/${questStops.length}`);
}

function openFeaturePage(featureKey) {
  if (featureKey === "studio") {
    stopWalkAudio();
    curStage = "ready";
    if (!isCuratorUnlocked) { openCuratorAuthModal("studio"); return; }
    populateStudioFields(curStopIdx);
    showOnlySection("view-studio");
    playDqTextBlip();
    return;
  }
  switchMainTab(featureKey);
  playDqTextBlip();
}

function switchMainTab(tab) {
  if (tab === "discuss") pauseWalk();
  if (!isPlaying) cancelPlayback();
  if (tab === "map" && currentViewId !== "view-map") {
    mapStopIdx = curStopIdx;
    if ($("dqMapFilter")) $("dqMapFilter").value = "all";
  }
  curTab = tab;
  showOnlySection("view-" + tab);
  if (tab === "walk") renderWalkView();
  if (tab === "map") renderPixelMap();
  if (tab === "discuss") renderPubView();
}

function startQuestFrom(idx) {
  if (idx !== curStopIdx || !walkTrack) {
    jumpStop(idx);
    curStep = 0;
  }
  openFeaturePage("walk");
}
