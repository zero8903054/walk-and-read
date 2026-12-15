// ============================================================================
// js/walk.js — 邊走邊聽三狀態機（ready 出發定位 ➔ walking 邊走邊聽＋BGM ➔ arrived 抵達）
// ============================================================================
function updateNarrationProgress(pct, label) {
  const bar = $("walkProgressFill");
  if (bar) bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  if (label !== undefined) setText("walkProgressLabel", label);
}

function getStopOrientation(s) {
  return {
    see: s?.seePoint || s?.nowDesc || s?.title?.split("（")[0] || "眼前地標",
    stand: s?.standPoint || s?.coord || "目前所在站點",
    dir: s?.walkDirection || "面向前方道路緩步前進"
  };
}

function renderWalkView() {
  const s = questStops[curStopIdx];
  if (!s) return;
  const sel = $("questStopSelect");
  if (sel) sel.value = curStopIdx;

  const hero = $("walkHeroIcon");
  if (hero) hero.src = sfcLandmarkUrls[s.lmKey || "lm0"] || "";

  const ori = getStopOrientation(s);
  setText("statStopIdx", `${curStopIdx + 1}/${questStops.length}`);
  setText("walkWindowTag", s.title.split("（")[0]);
  setText("walkBookTag", s.bookName);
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

  toggleHidden("walkOrientationCard", !isReady && !inlineEditEnabled);
  toggleHidden("walkCompactDirBar", !isWalking);
  toggleHidden("walkNarrationBox", isReady && !inlineEditEnabled);
  toggleHidden("walkReadyCtaWrap", !isReady);
  toggleHidden("walkActiveControls", isReady);
  toggleHidden("rightFrontAlert", !isArrived);
  toggleHidden("walkArrivedNextBtn", !isArrived);

  setText("walkPlayBtn", isPlaying ? "⏸" : "▶");
  renderMirrorCard();

  if (!isPlaying) {
    if (isReady) {
      updateNarrationProgress(0, "確認站位與方向後即可出發");
      setText("dialogSpeakerTag", "邊走邊聽朗讀內容");
      setText("dqDialogText", s.intro);
    } else if (isWalking) {
      setText("dialogSpeakerTag", "邊走邊聽朗讀中");
      setText("dqDialogText", s.intro);
    } else {
      updateNarrationProgress(100, "已抵達本站目的地");
      setText("dialogSpeakerTag", "抵達定點・右前方場景");
      setText("dqDialogText", s.arrival);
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
  clearInterval(stepTimer);
  clearTimeout(stepTimer);
  clearInterval(typeTimer);
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (activeHtmlAudio) { activeHtmlAudio.pause(); activeHtmlAudio = null; }
  stopStopBgm();
  setText("walkPlayBtn", "▶");
}

function speakOrientationGuide() {
  const s = questStops[curStopIdx];
  if (!s) return;
  stopWalkAudio();
  const ori = getStopOrientation(s);
  const script = `出發指引。眼前看到的地點是：${ori.see}。你目前站的地點是：${ori.stand}。前進方向：${ori.dir}。準備好後，請按下開始走讀，邊走邊聽。`;
  speakAndThen(script);
}

function startWalkingNarration() {
  runWalkStage("walking");
}

function toggleWalkPlay() {
  if (isPlaying) { stopWalkAudio(); return; }
  runWalkStage(curStage === "ready" ? "walking" : curStage);
}

function runWalkStage(stage) {
  const normalized = stage === "intro" || stage === "beats" ? "walking" : stage === "arrival" ? "arrived" : stage;
  stopWalkAudio();
  curStage = normalized;
  const s = questStops[curStopIdx];
  if (!s) return;

  if (normalized === "ready") {
    renderWalkView();
    playDqTextBlip();
    return;
  }

  isPlaying = true;
  renderWalkView();

  if (normalized === "walking") {
    setText("dialogSpeakerTag", s.bgmUrl && bgmEnabled ? "🎧 邊走邊聽（朗讀＋BGM）" : "🎧 邊走邊聽朗讀中");
    updateNarrationProgress(5, "開始朗讀，請安心邁步前進");
    startStopBgm(s, true);
    typeDqDialog(s.intro);
    speakAndThen(
      s.intro,
      () => { if (isPlaying) runWalkStage("arrived"); },
      (pct, label) => updateNarrationProgress(pct, label)
    );
  } else {
    updateNarrationProgress(100, "已抵達定點");
    setText("dialogSpeakerTag", "抵達定點・右前方場景");
    playDqFanfare();
    typeDqDialog(s.arrival);
    speakAndThen(s.arrival, () => {
      stopWalkAudio();
      setText("walkPlayBtn", "↻");
    });
  }
}

function forceArriveNow() { runWalkStage("arrived"); }

function syncAfterStopSwitch() {
  const s = questStops[curStopIdx];
  if ($("inlineCurrStopTitleInput") && s) $("inlineCurrStopTitleInput").value = s.title || "";
  renderWalkView();
  if (currentViewId === "view-map") renderPixelMap();
  if (currentViewId === "view-discuss") renderPubView();
}

function changeStop(delta) {
  stopWalkAudio();
  curStopIdx = (curStopIdx + delta + questStops.length) % questStops.length;
  curStage = "ready";
  syncAfterStopSwitch();
}

function jumpStop(idx) {
  stopWalkAudio();
  curStopIdx = parseInt(idx, 10) || 0;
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
  setText("mirrorEraLabel", mirrorMode === "now" ? "【眼前實景與店家介紹】" : "【昔日記憶／作品背景對照】");
  const spriteEl = $("mirrorBigSprite");
  if (spriteEl) spriteEl.src = mirrorMode === "now" ? sfcLandmarkUrls[s.lmKey || "lm0"] : sfcLandmarkUrls.mirror;
  setText("mirrorDescText", mirrorMode === "now" ? s.nowDesc : s.pastDesc);
  setText("walkMetaHours", s.hours || wc.defaultHours || "全天開放（公共街區／外部景觀）");
  setText("walkMetaHoliday", s.holiday || wc.defaultHoliday || "無休");
  setText("walkMetaServices", s.services || s.bookName || wc.defaultServices || "文學走讀巡禮地標");
}
