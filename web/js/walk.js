// ============================================================================
// js/walk.js — Spotify 風格數拍走讀播放器、進度條、字幕與拉之鏡抽屜連動
// ============================================================================
function updateWalkProgressBar(step, total) {
  const bar = $("walkProgressFill");
  if (!bar) return;
  const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((step / total) * 100))) : 0;
  bar.style.width = `${pct}%`;
}

function renderWalkView() {
  const s = questStops[curStopIdx];
  if (!s) return;
  const sel = $("questStopSelect");
  if (sel) sel.value = curStopIdx;

  const hero = $("walkHeroIcon");
  if (hero) hero.src = sfcLandmarkUrls[s.lmKey || "lm0"] || "";

  setText("statStopIdx", `${curStopIdx + 1}/${questStops.length}`);
  setText("statBpm", s.bpm);
  setText("walkWindowTag", s.title.split("（")[0]);
  setText("walkBookTag", s.bookName);
  setText("walkCoordTag", s.coord);
  setText("pixelStepReadout", `${curStep} / ${s.steps}`);
  setText("pixelBpmReadout", s.bpm);
  setText("walkPlayBtn", isPlaying ? "⏸" : "▶");
  updateWalkProgressBar(curStep, s.steps);
  updateCustomAudioBadge();

  ["intro", "beats", "arrival"].forEach(st => toggleActive("cmdStage-" + st, st === curStage));
  toggleHidden("rightFrontAlert", curStage !== "arrival");
  renderMirrorCard();

  if (!isPlaying) {
    const txt = curStage === "intro" ? s.intro
      : curStage === "beats" ? `請配合耳機裡的節拍往前走 ${s.steps} 步！`
      : s.arrival;
    setText("dqDialogText", txt);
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

function toggleWalkPlay() { return isPlaying ? stopWalkAudio() : runWalkStage(curStage); }

function stopWalkAudio() {
  isPlaying = false;
  clearInterval(stepTimer);
  clearTimeout(stepTimer);
  clearInterval(typeTimer);
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (activeHtmlAudio) { activeHtmlAudio.pause(); activeHtmlAudio = null; }
  setText("walkPlayBtn", "▶");
}

function runWalkStage(stage) {
  stopWalkAudio();
  curStage = stage;
  isPlaying = true;
  const s = questStops[curStopIdx];
  if (!s) return;
  const wc = APP_CONFIG.walk || {};
  setText("walkPlayBtn", "⏸");
  ["intro", "beats", "arrival"].forEach(st => toggleActive("cmdStage-" + st, st === curStage));

  if (stage === "intro") {
    curStep = 0;
    updateWalkProgressBar(0, s.steps);
    toggleHidden("rightFrontAlert", true);
    setText("dialogSpeakerTag", "1. 小說情境朗讀");
    setText("pixelStepReadout", `0 / ${s.steps}`);
    typeDqDialog(s.intro);
    speakAndThen(s.intro, () => { if (isPlaying) runWalkStage("beats"); });
  } else if (stage === "beats") {
    curStep = 0;
    updateWalkProgressBar(0, s.steps);
    toggleHidden("rightFrontAlert", true);
    setText("dialogSpeakerTag", `2. 散步數拍 (${s.bpm} BPM)`);
    typeDqDialog(`跟著耳機節拍邁出步伐，目標 ${s.steps} 步……`);
    const bpmVal = s.bpm || wc.defaultBpm || 90;
    stepTimer = setInterval(() => {
      curStep++;
      totalStepsWalked++;
      setText("statTotalSteps", totalStepsWalked);
      setText("pixelStepReadout", `${curStep} / ${s.steps}`);
      updateWalkProgressBar(curStep, s.steps);
      setText("dqDialogText", `跟著節奏走…… 第 ${curStep} 步（目標 ${s.steps} 步）`);
      play8BitStepBeat(s.sfx, curStep);
      if (curStep >= s.steps) {
        clearInterval(stepTimer);
        setTimeout(() => { if (isPlaying) runWalkStage("arrival"); }, wc.arrivalDelayMs ?? 550);
      }
    }, Math.round(60000 / bpmVal));
  } else {
    curStep = s.steps;
    updateWalkProgressBar(s.steps, s.steps);
    setText("pixelStepReadout", `${s.steps} / ${s.steps}`);
    toggleHidden("rightFrontAlert", false);
    setText("dialogSpeakerTag", "3. 抵達右前方場景");
    playDqFanfare();
    typeDqDialog(s.arrival);
    speakAndThen(s.arrival, () => {
      stopWalkAudio();
      setText("walkPlayBtn", "↻");
    });
  }
}

function forceArriveNow() { runWalkStage("arrival"); }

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
  curStage = "intro"; curStep = 0;
  syncAfterStopSwitch();
}

function jumpStop(idx) {
  stopWalkAudio();
  curStopIdx = parseInt(idx, 10) || 0;
  curStage = "intro"; curStep = 0;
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
