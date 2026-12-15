// ============================================================================
// js/audio.js — 自然人聲 TTS、真人旁白 MP3、BGM 雙軌混音與提示音效引擎
// ============================================================================
let audioCtx = null;
let availableVoices = [];
let selectedVoiceURI = "";
let voiceRate = 0.96;
let voicePitch = 0.98;
let activeHtmlAudio = null;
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
  setText("soundBtn", sound8BitOn ? "🔊" : "🔇");
  if (!sound8BitOn) {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (activeHtmlAudio) activeHtmlAudio.pause();
    stopStopBgm();
  }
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
  if (bgmEnabled && isPlaying && s?.bgmUrl) startStopBgm(s, true);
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
    opt.textContent = `${isHigh ? "✨ [高自然人聲] " : "🎙️ "}${v.name} (${v.lang})`;
    sel.appendChild(opt);
  });
  if (!selectedVoiceURI && pool.length) {
    selectedVoiceURI = pool[0].voiceURI;
    sel.value = selectedVoiceURI;
  }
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
  speakAndThen(APP_CONFIG.voice?.sampleText || "這是一段文學走讀的自然人聲試聽。");
}

function openVoiceModal() {
  initNaturalVoices();
  const s = questStops[curStopIdx];
  if (s) {
    setText("voiceModalStopName", s.title.split("（")[0]);
    toggleHidden("customAudioClearBox", !s.customAudioUrl);
    toggleHidden("customBgmClearBox", !s.bgmUrl);
  }
  toggleHidden("voiceModal", false);
}

function closeVoiceModal() { toggleHidden("voiceModal", true); }

function updateCustomAudioBadge() {
  const s = questStops[curStopIdx];
  const badge = $("customAudioStatusBadge");
  if (!badge || !s) return;
  badge.innerHTML = replaceEmojisWithIcons(s.customAudioUrl ? "<span>🎤 真人旁白</span>" : "<span>🎙️ 自然人聲</span>");
  badge.className = (s.customAudioUrl ? "text-[#e6d8a8] font-bold" : "text-[#a8d5ba]") + " shrink-0 ml-2";
  updateBgmUiBadge();
}

function uploadCustomStopAudio(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  questStops[curStopIdx].customAudioUrl = URL.createObjectURL(file);
  toggleHidden("customAudioClearBox", false);
  updateCustomAudioBadge();
  playDqFanfare();
  alert(`已為「${questStops[curStopIdx].title.split("（")[0]}」載入真人語音檔！`);
}

function clearCustomStopAudio() {
  questStops[curStopIdx].customAudioUrl = null;
  toggleHidden("customAudioClearBox", true);
  updateCustomAudioBadge();
}

async function toggleRecordStopNarration() {
  const btn = $("liveRecStopBtn");
  if (!isRecordingNarration) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = ev => { if (ev.data.size > 0) recordedChunks.push(ev.data); };
      mediaRecorder.onstop = () => {
        questStops[curStopIdx].customAudioUrl = URL.createObjectURL(new Blob(recordedChunks, { type: "audio/webm" }));
        stream.getTracks().forEach(t => t.stop());
        toggleHidden("customAudioClearBox", false);
        updateCustomAudioBadge();
        playDqFanfare();
      };
      mediaRecorder.start();
      isRecordingNarration = true;
      if (btn) btn.textContent = "⏹ 錄音中...點擊完成";
    } catch {
      alert("無法開啟麥克風，請確認瀏覽器已允許麥克風權限，或改用「📂 上傳 MP3」。");
    }
  } else {
    isRecordingNarration = false;
    if (mediaRecorder?.state !== "inactive") mediaRecorder.stop();
    if (btn) btn.textContent = "🎤 錄製旁白";
  }
}

function speakAndThen(text, callback, onProgress) {
  if (activeHtmlAudio) { activeHtmlAudio.pause(); activeHtmlAudio = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();

  const v = APP_CONFIG.voice || {};
  const s = questStops[curStopIdx];
  if (curStage === "walking" && s?.customAudioUrl && sound8BitOn) {
    activeHtmlAudio = new Audio(s.customAudioUrl);
    activeHtmlAudio.ontimeupdate = () => {
      if (activeHtmlAudio?.duration) {
        const pct = Math.round((activeHtmlAudio.currentTime / activeHtmlAudio.duration) * 100);
        onProgress?.(pct, `${Math.floor(activeHtmlAudio.currentTime)}s / ${Math.floor(activeHtmlAudio.duration)}s`);
      }
    };
    activeHtmlAudio.onended = () => { onProgress?.(100, "朗讀完成"); callback?.(); };
    activeHtmlAudio.onerror = () => callback?.();
    activeHtmlAudio.play();
    return;
  }

  if ("speechSynthesis" in window && sound8BitOn) {
    const sentences = text.replace(/[＊]/g, "").trim().split(/(?<=[。！？\n])/).map(x => x.trim()).filter(Boolean);
    const total = Math.max(1, sentences.length);
    let idx = 0;
    const next = () => {
      if (!isPlaying && curTab === "walk" && curStage === "walking" && total > 1) return;
      if (idx >= sentences.length) { onProgress?.(100, "朗讀完成"); callback?.(); return; }
      onProgress?.(Math.round((idx / total) * 100), `朗讀中 ${idx + 1} / ${total} 句`);
      const u = new SpeechSynthesisUtterance(sentences[idx]);
      const matched = availableVoices.find(item => item.voiceURI === selectedVoiceURI);
      if (matched) { u.voice = matched; u.lang = matched.lang; } else { u.lang = v.defaultLang || "zh-TW"; }
      u.rate = voiceRate;
      u.pitch = voicePitch;
      u.onend = () => { idx++; setTimeout(next, v.sentencePauseMs ?? 220); };
      u.onerror = () => { idx++; next(); };
      window.speechSynthesis.speak(u);
    };
    next();
    return;
  }

  clearTimeout(stepTimer);
  onProgress?.(50, "靜音字幕播放中");
  stepTimer = setTimeout(() => { onProgress?.(100, "朗讀完成"); callback?.(); }, v.fallbackDurationMs ?? 3200);
}
