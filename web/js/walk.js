// ============================================================================
// js/walk.js — 邊走邊聽三狀態機（ready 出發定位 ➔ walking 邊走邊聽＋BGM ➔ arrived 抵達）
// ============================================================================
function updateNarrationProgress(pct, label) {
  const bar = $("walkProgressFill");
  if (bar) bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  if (label !== undefined) {
    setText("walkProgressLabel", label);
    if (walkTrack) walkTrack.label = label;
  }
}

function getStopOrientation(s) {
  return {
    see: s?.seePoint || s?.nowDesc || s?.title?.split("（")[0] || "眼前地標",
    stand: s?.standPoint || s?.coord || "目前所在站點",
    dir: (currentArea==="kaga" && activePlan ? onward(activePlan,curStopIdx) : s?.walkDirection) || "面向前方道路緩步前進"
  };
}

function renderWalkView() {
  const s = questStops[curStopIdx];
  if (!s) return;
  const sel = $("questStopSelect");
  if (sel) sel.value = curStopIdx;

  const hero = $("walkHeroIcon");
  const imageUrl = stationPicture(s) || "";
  if (hero && hero.getAttribute("src") !== imageUrl) hero.src = imageUrl;

  const ori = getStopOrientation(s);
  setText("statStopIdx", `${curStopIdx + 1}/${questStops.length}`);
  setText("walkWindowTag", shortStopName(s));
  updateStationButton();
  setText("walkBookTag", s.bookName);
  displayPlanStop(s);
  setText("walkCoordTag", s.coord);
  setText("walkSeePoint", ori.see);
  setText("walkStandPoint", ori.stand);
  setText("walkDirection", ori.dir);
  setText("walkCompactDirText", ori.dir);
  updateCustomAudioBadge();

  ["ready", "walking", "arrived"].forEach(st => toggleActive("cmdStage-" + st, st === curStage));
  const isReady = curStage === "ready";
  const isWalking = curStage === "walking";
  const isArrived = curStage === "arrived";

  const panel = $("walkDirections");
  const identity = currentArea+":"+currentKagaRoute+":"+stopIdentity(s);
  const changed = panel && panel.dataset?.stop !== identity;
  if (panel) {
    panel.open = inlineEditEnabled;
    if (panel.dataset) panel.dataset.stop = identity;
  }
  setText("directionTitle",curStopIdx===0 ? "交通、地標與方向" : currentArea==="kaga" ? "地標、方向與導航" : "地標與方向");
  if (changed && !inlineEditEnabled) {
    for (const id of ["stageSettings","trMore","notesHistory"]) if ($(id)) $(id).open=false;
    if (!$("dqDialogText")?.classList.contains("line-clamp-4")) toggleExpandBlock("dqDialogText","btnExpandDialog");
  }
  toggleHidden("walkOrientationCard", !isReady && !inlineEditEnabled);
  toggleHidden("btnSpeakOrientation", !isReady || !window.speechSynthesis);
  setText("orientationToggle", "看指引 ▾");
  $("walkCompactDirBar")?.setAttribute("aria-expanded","false");
  toggleHidden("walkCompactDirBar", isReady);
  toggleHidden("walkNarrationBox", isReady && !inlineEditEnabled);
  toggleHidden("walkReadyCtaWrap", !isReady);
  toggleHidden("walkActiveControls", isReady);
  toggleHidden("rightFrontAlert", !isArrived);
  toggleHidden("walkArrivedNextBtn", !isArrived);
  toggleHidden("btnForceArrive", !isWalking);
  toggleHidden("btnNextStop", isArrived);
  $("walkPlayBtn")?.classList.toggle("step-primary", !isArrived);
  $("walkPlayBtn")?.classList.toggle("step-secondary", isArrived);

  syncPlaybackControls();
  renderMirrorCard();
  traveler.sync();

  if (!walkTrack) {
    const script=storyScript(s);
    if (isReady) {
      updateNarrationProgress(0, "確認站位與方向後即可出發");
      setText("dialogSpeakerTag", "邊走邊聽朗讀內容");
      setText("dqDialogText", script.intro);
    } else if (isWalking) {
      setText("dialogSpeakerTag", "邊走邊聽朗讀中");
      setText("dqDialogText", script.intro);
    } else {
      updateNarrationProgress(100, "本站朗讀結束");
      setText("dialogSpeakerTag", currentArea==="kaga" ? "回頭想一想" : "抵達定點・右前方場景");
      setText("dqDialogText", script.arrival);
    }
  }
}

function typeDqDialog(fullText) {
  clearInterval(typeTimer);
  const box = $("dqDialogText");
  if (!box) return;
  const wc = APP_CONFIG.walk || {};
  const intervalMs = wc.typewriterIntervalMs ?? 22;
  const blipEvery = wc.blipEveryChars ?? 5;
  box.textContent = "";
  let idx = 0;
  typeTimer = setInterval(() => {
    if (idx < fullText.length) {
      box.textContent += fullText[idx];
      if (idx % blipEvery === 0) playDqTextBlip();
      idx++;
    } else {
      clearInterval(typeTimer);
    }
  }, intervalMs);
}

function stopWalkAudio() {
  isPlaying = false;
  walkTrack = null;
  cancelPlayback();
  clearInterval(typeTimer);
  toggleHidden("miniPlayer", true);
  stopStopBgm();
}

function toggleOrientationDetails() {
  const collapsed = $("walkOrientationCard").classList.toggle("hidden");
  $("walkDirections").open=!collapsed;
  setText("orientationToggle", collapsed ? "看指引 ▾" : "收合 ▴");
  $("walkCompactDirBar")?.setAttribute("aria-expanded",String(!collapsed));
}

function speakOrientationGuide() {
  if (!sound8BitOn) toggle8BitAudio();
  const s = questStops[curStopIdx];
  if (!s) return;
  stopWalkAudio();
  const ori = getStopOrientation(s);
  const script = `出發指引。眼前看到的地點是：${ori.see}。你目前站的地點是：${ori.stand}。前進方向：${ori.dir}。準備好後，請按下開始走讀，邊走邊聽。`;
  speakAndThen(script);
}

function startWalkingNarration() {
  runWalkStage("walking");
  window.scrollTo?.(0,0);
  $("walkPlayBtn")?.focus?.({preventScroll:true});
}

function toggleWalkPlay() {
  if (isPlaying) { pauseWalk(); return; }
  if (walkTrack) { resumeWalk(); return; }
  runWalkStage(curStage === "ready" ? "walking" : curStage);
}

function runWalkStage(stage) {
  const normalized = stage === "intro" || stage === "beats" ? "walking" : stage === "arrival" ? "arrived" : stage;
  stopWalkAudio();
  curStage = normalized;
  if ($("stageSettings")?.open) $("stageSettings").open=false;
  const s = questStops[curStopIdx];
  if (!s) return;

  if (normalized === "ready") {
    renderWalkView();
    playDqTextBlip();
    return;
  }

  rememberWalkStop();
  const walking = normalized === "walking";
  const script=storyScript(s);
  const text = walking ? script.intro : script.arrival;
  walkTrack = createTrack(text, () => {
    if (walking) {
      // 補述已播完；此時切站或關閉頁面，只需補上本站尚未完成的章節。
      if (script.before) finishStorySection({pos:script.pos-1});
      runWalkStage("arrived");
      return;
    }
    finishStorySection(script);
    stopWalkAudio();
    renderWalkView();
  }, walking ? updateNarrationProgress : storyAtStop() ? (_,label)=>updateNarrationProgress(100,label) : undefined,
    walking ? s.customAudioUrl : null);
  // 真人錄音只取代本站導覽，跳站補述仍由系統朗讀或顯示字幕。
  if (walkTrack.url && script.before) walkTrack.leadCount=createTrack(script.before).lines.length;
  walkTrack.text=text;
  isPlaying = true;
  renderWalkView();
  if (walking) {
    updateNarrationProgress(0, "準備朗讀");
    startStopBgm(s, true);
  } else {
    updateNarrationProgress(100, atStoryEnd() ? "結局與提問" : "本站收尾");
    if (!storyAtStop()) playDqFanfare();
  }
  if (storyAtStop()) setText("dqDialogText",text);
  else typeDqDialog(text);
  playTrack(walkTrack);
}

function forceArriveNow() { selectTapeStage("arrived"); }

function syncAfterStopSwitch() {
  rememberWalkStop();
  mapStopIdx = curStopIdx;
  const s = questStops[curStopIdx];
  if ($("inlineCurrStopTitleInput") && s) $("inlineCurrStopTitleInput").value = s.title || "";
  renderWalkView();
  if (currentViewId === "view-map") renderPixelMap();
  if (currentViewId === "view-discuss") renderPubView();
}

function changeStop(delta) {
  if (delta===1 && curStopIdx===questStops.length-1) { leavePubToNextStop(); return; }
  stopWalkAudio();
  curStopIdx = (curStopIdx + delta + questStops.length) % questStops.length;
  curStage = "ready";
  syncAfterStopSwitch();
}

function jumpStop(idx) {
  idx = Number(idx);
  if (!Number.isInteger(idx) || !questStops[idx]) return;
  stopWalkAudio();
  curStopIdx = idx;
  curStage = "ready";
  syncAfterStopSwitch();
}

function switchMirror(mode) {
  mirrorMode = mode;
  toggleActive("mirrorNowBtn", mode === "now");
  toggleActive("mirrorPastBtn", mode === "past");
  renderMirrorCard();
}

function renderMirrorCard() {
  const s = questStops[curStopIdx];
  if (!s) return;
  const wc = APP_CONFIG.walk || {};
  setText("mirrorPastBtn",storyAtStop() ? "故事回顧" : "昔日／小說對照");
  setText("mirrorEraLabel",mirrorMode==="now" ? "【眼前實景與店家介紹】" :
    storyAtStop() ? s.chapter || "故事回顧" : "【昔日記憶／作品背景對照】");
  const spriteEl = $("mirrorBigSprite");
  const art = mirrorMode === "now" ? stationPicture(s) : sfcLandmarkUrls.mirror;
  if (spriteEl && spriteEl.getAttribute("src") !== art) spriteEl.src = art;
  setText("mirrorDescText", mirrorMode === "now" ? s.nowDesc : s.pastDesc);
  setText("walkMetaHours", s.hours || wc.defaultHours || "全天開放（公共街區／外部景觀）");
  setText("walkMetaHoliday", s.holiday || wc.defaultHoliday || "無休");
  setText("walkMetaServices", s.services || s.bookName || wc.defaultServices || "文學走讀巡禮地標");
}
