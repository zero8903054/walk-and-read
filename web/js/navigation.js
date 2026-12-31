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
    setText("headerStartPill", currentKagaStartKey === "hakusandai" ? "白山台出發 ▾" : "松が丘出發 ▾");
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
  syncReaderControls();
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

function buildRouteCardHtml({ key, iconSrc, accent, badge, count, title, story }) {
  const cleanTitle = (title.split("（")[0] || title).trim();
  return `
    <img src="${iconSrc}" class="always-color w-11 h-11 rounded-xl bg-[#0e1420] border border-white/10 p-1.5 shrink-0" alt="" />
    <div class="min-w-0 flex-1">
      <div id="routeCardTitle-${key}" class="route-name text-[13px] font-bold text-white">${cleanTitle}</div>
      ${story ? '<div class="route-story" data-no-inline-edit="true">'+safeText(story.title)+'</div>' : ""}
      <div id="routeCardBadge-${key}" class="route-about text-[11px] mt-0.5" style="--route-accent:${accent}">${badge}</div>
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
  const expanded = container.querySelector?.("details[data-plan][open]")?.dataset?.plan;
  planState.expanded=expanded || "";
  container.innerHTML = "";
  const isKaga = currentArea === "kaga";
  toggleHidden("routesKagaStartBox", !isKaga);
  toggleHidden("plannerControls",!isKaga);
  toggleHidden("sideTrips",!isKaga);

  if (isKaga) {
    setText("routesPageTitleTag", "想走哪條路線？");
    setText("routesPageSubtitle", "先看「交通方式」，到第一站再點路線開始走讀。想先聽完整故事，可選「讀／聽全篇」。");
    rebuildKagaStationStops();

    const at=planState.at || japanNow();
    renderPlanner(at);
    (APP_CONFIG.kagaRouteCards || []).forEach(item => {
      const cfg = kagaRoutesConfig[item.key];
      if (!cfg) return;
      const plan=buildPlan(item.key,at);
      const isSelected = currentKagaRoute === item.key;
      const card = document.createElement("div");
      card.className = `app-card p-3 flex items-center gap-3 cursor-pointer hover:bg-[#1a2130] transition ${isSelected ? "border-[#e6d8a8]/45" : ""}`;
      card.setAttribute("role","button");
      card.tabIndex = 0;
      card.onclick = () => selectRouteAndOpenHub(item.key);
      card.onkeydown = e=>{ if (e.key==="Enter" || e.key===" ") { e.preventDefault(); card.onclick(); } };
      if (!plan.rows.length) {
        card.setAttribute("aria-label",cfg.routeName+" 此時段沒有合適站點，查看原因");
        card.onclick=()=>{const detail=card.nextElementSibling?.querySelector("details");if(detail) detail.open=true;};
      }
      card.innerHTML = buildRouteCardHtml({
        key: item.key,
        iconSrc: sfcLandmarkUrls[item.iconKey] || sfcLandmarkUrls[cfg.stops[0]?.lmKey] || "",
        accent: item.accent,
        badge: plan.rows.length ? `步行 ${plan.walking} 分 · 共 ${plan.elapsed} 分　${item.badge}` : "此時段無合適站點",
        count: plan.rows.length,
        title: cfg.routeName,
        story: kagaStories[item.key]
      });
      container.appendChild(card);
      const preview=document.createElement("div");
      preview.className="plan-preview";
      preview.setAttribute("data-no-inline-edit","true");
      preview.innerHTML=accessButton(item.key,plan)+showPlanRows(plan)+storyButton(item.key);
      container.appendChild(preview);
    });
  } else {
    const rc = shimokitaConfig.routeCard || {};
    setText("routesPageTitleTag", "沿著兩本小說散步");
    setText("routesPageSubtitle", "點路線看第一站的方向，準備好再播放。");
    const card = document.createElement("div");
    card.className = "app-card p-3.5 flex items-center gap-3 cursor-pointer hover:bg-[#1a2130] transition border-[#a8d5ba]/35";
    card.setAttribute("role","button");
    card.tabIndex=0;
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
    const travel=document.createElement("div");
    travel.setAttribute("data-no-inline-edit","true");
    travel.innerHTML=accessButton("shimokita_main");
    container.appendChild(travel);
  }
  loadAllCustomButtonLabels();
  applyInlineEditState();
}

function selectRouteAndOpenHub(routeKey) {
  stopWalkAudio();
  if (currentArea === "kaga" && routeKey !== "shimokita_main") { if (!switchKagaRoute(routeKey)) return; }
  else switchArea("shimokita");
  rememberWalkStop();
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
    prepareKagaEditor();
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
