// ============================================================================
// js/audio.js — Web Audio 節拍音效合成器、自然人聲 TTS、真人錄音與 MP3 上傳
// ============================================================================
let audioCtx = null;
let availableVoices = [];
let selectedVoiceURI = "";
let voiceRate = 0.96;
let voicePitch = 0.98;
let activeHtmlAudio = null;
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
  const gainVol = vol ?? ac.defaultVol ?? 0.09;
  const minGain = ac.minGain ?? 0.001;
  const padSec = ac.stopPaddingSec ?? 0.01;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
  gain.gain.setValueAtTime(gainVol, now);
  gain.gain.exponentialRampToValueAtTime(minGain, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + padSec);
}

function playDqTextBlip() {
  const b = APP_CONFIG.audio?.blip || { type: "sine", freq: 640, dur: 0.03, vol: 0.025 };
  playTone(b.type, b.freq, b.dur, b.vol);
}

function playDqFanfare() {
  const f = APP_CONFIG.audio?.fanfare || { type: "square", freqs: [523.25, 659.25, 783.99, 1046.5], dur: 0.18, vol: 0.09, stepOffset: 0.11 };
  f.freqs.forEach((freq, i) => playTone(f.type, freq, f.dur, f.vol, i * f.stepOffset));
}

function play8BitStepBeat(sfxType, stepNum) {
  const beats = APP_CONFIG.audio?.stepBeats || {};
  if (sfxType === "crossing") {
    const c = beats.crossing || { type: "square", oddFreq: 880, evenFreq: 698.46, dur: 0.22, vol: 0.11, endFreq: null };
    playTone(c.type, stepNum % 2 === 1 ? c.oddFreq : c.evenFreq, c.dur, c.vol, 0, c.endFreq);
  } else if (sfxType === "rock") {
    const r = beats.rock || { type: "triangle", oddFreq: 150, evenFreq: 300, dur: 0.11, vol: 0.16, endFreq: 55 };
    playTone(r.type, stepNum % 2 === 1 ? r.oddFreq : r.evenFreq, r.dur, r.vol, 0, r.endFreq);
  } else {
    const s = beats.step || { type: "sine", firstFreq: 523.25, otherFreq: 392.0, dur: 0.08, vol: 0.14, endFreq: 180 };
    playTone(s.type, stepNum === 1 ? s.firstFreq : s.otherFreq, s.dur, s.vol, 0, s.endFreq);
  }
}

function toggle8BitAudio() {
  sound8BitOn = !sound8BitOn;
  setText("soundBtn", sound8BitOn ? "🔊" : "🔇");
  if (!sound8BitOn) {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (activeHtmlAudio) activeHtmlAudio.pause();
  }
}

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
  }
  toggleHidden("voiceModal", false);
}

function closeVoiceModal() { toggleHidden("voiceModal", true); }

function updateCustomAudioBadge() {
  const s = questStops[curStopIdx];
  const badge = $("customAudioStatusBadge");
  if (!badge || !s) return;
  badge.innerHTML = s.customAudioUrl ? "<span>🎤 本站使用：真人實錄語音音軌</span>" : "<span>🎙️ 自然人聲說書模式</span>";
  badge.className = (s.customAudioUrl ? "text-[#e6d8a8] font-bold" : "text-[#a8d5ba]") + " flex items-center gap-1";
}

function uploadCustomStopAudio(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  questStops[curStopIdx].customAudioUrl = URL.createObjectURL(file);
  toggleHidden("customAudioClearBox", false);
  updateCustomAudioBadge();
  playDqFanfare();
  alert(`已成功為「${questStops[curStopIdx].title.split("（")[0]}」載入真人語音檔！播放本站時將直接播放該音檔。`);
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
      if (btn) btn.textContent = "⏹ 錄音中... 點擊完成並套用";
    } catch {
      alert("無法開啟麥克風，請確認瀏覽器已允許麥克風權限，或直接使用右側「📂 上傳MP3」載入音檔。");
    }
  } else {
    isRecordingNarration = false;
    if (mediaRecorder?.state !== "inactive") mediaRecorder.stop();
    if (btn) btn.textContent = "🎤 錄製本站真人旁白";
  }
}

function speakAndThen(text, callback) {
  if (activeHtmlAudio) { activeHtmlAudio.pause(); activeHtmlAudio = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();

  const v = APP_CONFIG.voice || {};
  const s = questStops[curStopIdx];
  if (curStage === "intro" && s?.customAudioUrl && sound8BitOn) {
    activeHtmlAudio = new Audio(s.customAudioUrl);
    activeHtmlAudio.onended = () => callback?.();
    activeHtmlAudio.onerror = () => callback?.();
    activeHtmlAudio.play();
    return;
  }

  if ("speechSynthesis" in window && sound8BitOn) {
    const sentences = text.replace(/[＊]/g, "").trim().split(/(?<=[。！？\n])/).map(x => x.trim()).filter(Boolean);
    let idx = 0;
    const next = () => {
      if (!isPlaying && curTab === "walk" && sentences.length > 1) return;
      if (idx >= sentences.length) { callback?.(); return; }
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
  stepTimer = setTimeout(() => callback?.(), v.fallbackDurationMs ?? 3200);
}
