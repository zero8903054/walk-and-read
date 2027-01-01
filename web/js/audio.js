// ============================================================================
// js/audio.js — 自然人聲 TTS、真人旁白 MP3、BGM 雙軌混音與提示音效引擎
// ============================================================================
let audioCtx = null;
let availableVoices = [];
let selectedVoiceURI = "";
let voiceRate = 0.96;
let voicePitch = 0.98;
let activeBgmAudio = null;
let bgmEnabled = true;
let mediaRecorder = null;
let recordedChunks = [];
let isRecordingNarration = false;

function initAudioDefaults() {
  const v = APP_CONFIG.voice || {};
  voiceRate = v.defaultRate ?? 0.96;
  voicePitch = v.defaultPitch ?? 0.98;
}

function getAudioCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx?.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playTone(type, freq, dur, vol, startOffset = 0, endFreq = null) {
  if (!sound8BitOn) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const ac = APP_CONFIG.audio || {};
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
  gain.gain.setValueAtTime(vol ?? ac.defaultVol ?? 0.09, now);
  gain.gain.exponentialRampToValueAtTime(ac.minGain ?? 0.001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + (ac.stopPaddingSec ?? 0.01));
}

function playDqTextBlip() {
  const b = APP_CONFIG.audio?.blip || { type: "sine", freq: 640, dur: 0.03, vol: 0.025 };
  playTone(b.type, b.freq, b.dur, b.vol);
}

function playDqFanfare() {
  const f = APP_CONFIG.audio?.fanfare || { type: "square", freqs: [523.25, 659.25, 783.99, 1046.5], dur: 0.18, vol: 0.09, stepOffset: 0.11 };
  f.freqs.forEach((freq, i) => playTone(f.type, freq, f.dur, f.vol, i * f.stepOffset));
}

function play8BitStepBeat() {}

function toggle8BitAudio() {
  sound8BitOn = !sound8BitOn;
  syncSoundButton();
  if (isPlaying) pauseWalk();
  else cancelPlayback();
  if (!sound8BitOn) stopStopBgm();
  if (walkTrack) walkTrack.remaining = null;
}

// ---------- BGM 雙軌背景音樂控制（預留每站獨立配樂 + 朗讀自動降音） ----------
function startStopBgm(stopObj, ducked = true) {
  stopStopBgm();
  const url = stopObj?.bgmUrl;
  if (!url || !bgmEnabled || !sound8BitOn || typeof Audio === "undefined") {
    updateBgmUiBadge();
    return;
  }
  const bc = APP_CONFIG.audio?.bgm || { defaultVolume: 0.22, duckedVolume: 0.12, loop: true };
  try {
    activeBgmAudio = new Audio(url);
    activeBgmAudio.loop = bc.loop !== false;
    activeBgmAudio.volume = ducked ? (bc.duckedVolume ?? 0.12) : (bc.defaultVolume ?? 0.22);
    activeBgmAudio.play?.()?.catch?.(() => {});
  } catch {}
  updateBgmUiBadge();
}

function stopStopBgm() {
  if (activeBgmAudio) {
    try { activeBgmAudio.pause(); activeBgmAudio.currentTime = 0; } catch {}
    activeBgmAudio = null;
  }
  updateBgmUiBadge();
}

function toggleStopBgm() {
  bgmEnabled = !bgmEnabled;
  const s = questStops[curStopIdx];
  if (bgmEnabled && isPlaying && curStage === "walking" && s?.bgmUrl) startStopBgm(s, true);
  else if (!bgmEnabled) stopStopBgm();
  updateBgmUiBadge();
}

function updateBgmUiBadge() {
  const s = questStops[curStopIdx];
  const hasBgm = !!s?.bgmUrl;
  toggleHidden("walkBgmToggleBtn", !hasBgm);
  if (hasBgm) {
    setText("walkBgmToggleBtn", bgmEnabled ? "🎵 BGM 開" : "🔇 BGM 關");
    toggleActive("walkBgmToggleBtn", bgmEnabled);
  }
  toggleHidden("customBgmClearBox", !hasBgm);
}

function uploadCustomStopBgm(e) {
  const file = e.target.files?.[0];
  if (!file || !questStops[curStopIdx]) return;
  stopStopBgm();
  questStops[curStopIdx].bgmUrl = URL.createObjectURL(file);
  updateBgmUiBadge();
  playDqFanfare();
  alert(`已為「${questStops[curStopIdx].title.split("（")[0]}」載入背景音樂 BGM！按開始走讀時將自動與朗讀雙軌混音播放。`);
}

function clearCustomStopBgm() {
  if (!questStops[curStopIdx]) return;
  questStops[curStopIdx].bgmUrl = null;
  stopStopBgm();
  updateBgmUiBadge();
}

// ---------- 自然人聲 TTS 與單站真人旁白 ----------
function initNaturalVoices() {
  if (!("speechSynthesis" in window)) return;
  const all = window.speechSynthesis.getVoices();
  if (!all?.length) return;
  const w = APP_CONFIG.voice?.scoreWeights || { neural: 50, namedZh: 45, premium: 40, google: 30, zhTW: 15 };
  const zh = all.filter(v => /zh|cmn|Chinese|Taiwan/i.test(v.lang + " " + v.name));
  const pool = zh.length ? zh : all;
  const score = v => {
    const n = v.name.toLowerCase();
    return (/natural|neural|online/.test(n) ? w.neural : 0) +
      (/xiaoxiao|hsiaochen|yunjhe/.test(n) ? w.namedZh : 0) +
      (/siri|premium|enhanced/.test(n) ? w.premium : 0) +
      (n.includes("google") ? w.google : 0) + (v.lang === "zh-TW" ? w.zhTW : 0);
  };
  pool.sort((a, b) => score(b) - score(a));
  availableVoices = pool;

  const sel = $("ttsVoiceSelect");
  if (!sel) return;
  sel.innerHTML = "";
  pool.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v.voiceURI;
    const isHigh = /natural|neural|siri|premium|enhanced|google|xiaoxiao|hsiaochen/i.test(v.name);
    opt.textContent = `${isHigh ? "[高自然人聲] " : ""}${v.name} (${v.lang})`;
    sel.appendChild(opt);
  });
  if (pool.length && !pool.some(v=>v.voiceURI===selectedVoiceURI)) selectedVoiceURI=pool[0].voiceURI;
  sel.value = selectedVoiceURI;
}

function changeSelectedVoice(uri) { selectedVoiceURI = uri; }

function updateVoiceParams() {
  const v = APP_CONFIG.voice || {};
  voiceRate = parseFloat($("ttsRateSlider")?.value || String(v.defaultRate ?? 0.96));
  voicePitch = parseFloat($("ttsPitchSlider")?.value || String(v.defaultPitch ?? 0.98));
  setText("rateValLabel", voiceRate.toFixed(2));
  setText("pitchValLabel", voicePitch.toFixed(2));
}

function testNaturalVoice() {
  if (!sound8BitOn) return;
  speakAndThen(APP_CONFIG.voice?.sampleText || "這是一段文學走讀的自然人聲試聽。");
}

function openVoiceModal() {
  pauseWalk();
  initNaturalVoices();
  toggleHidden("voiceExtras", !FEATURE_TABS.includes(currentViewId.replace("view-","")));
  syncSoundButton();
  const s = questStops[curStopIdx];
  if (s) {
    setText("voiceModalStopName", s.title.split("（")[0]);
    toggleHidden("customAudioClearBox", !s.customAudioUrl);
    toggleHidden("customBgmClearBox", !s.bgmUrl);
  }
  toggleHidden("voiceModal", false);
}

function closeVoiceModal() { if (!isPlaying) cancelPlayback(); toggleHidden("voiceModal", true); }

function updateCustomAudioBadge() {
  const s = questStops[curStopIdx];
  const badge = $("customAudioStatusBadge");
  if (!badge || !s) return;
  const kind = s.customAudioUrl ? "recording" : "synthesis";
  if (badge.getAttribute("data-voice") !== kind || !badge.querySelector?.("img")) {
    badge.setAttribute("data-voice",kind);
    badge.innerHTML = replaceEmojisWithIcons(s.customAudioUrl ? "<span>🎤 真人旁白</span>" : "<span>🎙️ 自然人聲</span>");
  }
  badge.className = (s.customAudioUrl ? "text-[#e6d8a8] font-bold" : "text-[#a8d5ba]") + " shrink-0 ml-2";
  updateBgmUiBadge();
}

function replaceNarrationAudio(stop, url) {
  if (stop === questStops[curStopIdx] && curStage === "walking" && walkTrack) {
    stopWalkAudio();
    curStage = "ready";
    renderWalkView();
  }
  stop.customAudioUrl = url;
}

function uploadCustomStopAudio(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  replaceNarrationAudio(questStops[curStopIdx], URL.createObjectURL(file));
  toggleHidden("customAudioClearBox", false);
  updateCustomAudioBadge();
  playDqFanfare();
  alert(`已為「${questStops[curStopIdx].title.split("（")[0]}」載入真人語音檔！`);
}

function clearCustomStopAudio() {
  replaceNarrationAudio(questStops[curStopIdx], null);
  toggleHidden("customAudioClearBox", true);
  updateCustomAudioBadge();
}

async function toggleRecordStopNarration() {
  if (!isRecordingNarration) {
    try {
      const stop = questStops[curStopIdx];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = ev => { if (ev.data.size > 0) recordedChunks.push(ev.data); };
      mediaRecorder.onstop = () => {
        replaceNarrationAudio(stop, URL.createObjectURL(new Blob(recordedChunks, { type: mediaRecorder.mimeType || "audio/webm" })));
        stream.getTracks().forEach(t => t.stop());
        toggleHidden("customAudioClearBox", false);
        updateCustomAudioBadge();
        playDqFanfare();
      };
      mediaRecorder.start();
      isRecordingNarration = true;
      setTapeKey("liveRecStopBtn","stop","結束錄音");
    } catch {
      alert("無法開啟麥克風，請確認瀏覽器已允許麥克風權限，或改用「上傳 MP3」。");
    }
  } else {
    isRecordingNarration = false;
    if (mediaRecorder?.state !== "inactive") mediaRecorder.stop();
    setTapeKey("liveRecStopBtn","record","錄製旁白");
  }
}
