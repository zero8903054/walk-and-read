// 走讀與試聽分開保留進度。以每次播放的物件身分隔離延遲送抵的事件。
let walkTrack = null;
let activeRun = null;

function createTrack(text, done, progress, url = null) {
  const lines = (text || "").replace(/＊/g, "").split(/(?<=[。！？\n])/).map(s => s.trim()).filter(Boolean);
  return { lines, done, progress, url, audio: null, index: 0, remaining: null, captions: false };
}

function cancelPlayback() {
  const old = activeRun;
  activeRun = null;
  if (!old) return;
  clearTimeout(old.timer);
  const t = old.track;
  if (old.deadline) t.remaining = Math.max(0, old.deadline - Date.now());
  if (t.audio) {
    t.audio.onended = t.audio.ontimeupdate = t.audio.onerror = null;
    t.audio.pause();
  }
  if (old.utterance) window.speechSynthesis?.cancel();
}

function playTrack(t) {
  cancelPlayback();
  const run = activeRun = { track: t };
  const voice = APP_CONFIG.voice || {};
  function finish() {
    if (activeRun !== run) return;
    activeRun = null;
    t.progress?.(100, "朗讀完成");
    t.done?.();
  }
  function next() {
    if (activeRun !== run) return;
    if (t.url && typeof Audio!=="undefined" && t.index>=(t.leadCount || 0)) {
      playMedia();
      return;
    }
    const total = t.lines.length;
    if (t.index >= total) { finish(); return; }
    const line = t.lines[t.index];
    if (t===walkTrack && storyAtStop()) setText("storySentence",line);
    const pct = Math.round(100 * t.index / total);
    const counter = (t.index + 1) + " / " + total + " 句";
    if (!sound8BitOn || !window.speechSynthesis || t.captions) {
      if (t !== walkTrack) { finish(); return; }
      const duration = t.remaining ?? Math.max(1500, line.length * 190);
      t.progress?.(pct, (sound8BitOn ? "無法朗讀，顯示字幕 " : "靜音字幕 ") + counter);
      run.deadline = Date.now() + duration;
      run.timer = setTimeout(() => {
        if (activeRun !== run) return;
        t.remaining = run.deadline = null;
        t.index++;
        next();
      }, duration);
      return;
    }

    t.progress?.(pct, "朗讀中 " + counter);
    const u = run.utterance = new SpeechSynthesisUtterance(line);
    const matched = availableVoices.find(v => v.voiceURI === selectedVoiceURI);
    if (matched) u.voice = matched;
    u.lang = matched?.lang || voice.defaultLang || "zh-TW";
    u.rate = voiceRate;
    u.pitch = voicePitch;
    u.onend = () => {
      if (activeRun !== run || run.utterance !== u) return;
      run.utterance = null;
      t.index++;
      run.timer = setTimeout(next, voice.sentencePauseMs ?? 220);
    };
    u.onerror = () => {
      if (activeRun !== run || run.utterance !== u) return;
      run.utterance = null;
      t.captions = true;
      if (t===walkTrack) updateWalkHints();
      next();
    };
    try { window.speechSynthesis.speak(u); } catch { u.onerror(); }
  }

  next();
  function fallback() {
    if (activeRun !== run || !t.url) return;
    cancelPlayback();
    t.audio = t.url = null;
    if (t===walkTrack) syncPlaybackControls();
    setText("customAudioStatusBadge", "改用系統朗讀");
    playTrack(t);
  }
  function playMedia() {
    if (t.leadCount && t===walkTrack) syncPlaybackControls();
    try {
      const media = t.audio ||= new Audio(t.url);
      media.muted = !sound8BitOn;
      media.ontimeupdate = () => {
        if (activeRun !== run || !Number.isFinite(media.duration) || !media.duration) return;
        const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
        t.progress?.(100 * media.currentTime / media.duration, clock(media.currentTime) + " / " + clock(media.duration));
      };
      media.onended = finish;
      media.onerror = fallback;
      media.play()?.catch(fallback);
    } catch { fallback(); }
  }
}

function pauseWalk() {
  if (!isPlaying || !walkTrack) return;
  isPlaying = false;
  cancelPlayback();
  activeBgmAudio?.pause();
  clearInterval(typeTimer);
  // 暫停時可讀完整段落，不受打字動畫限制。
  setText("dqDialogText", walkTrack.text ?? questStops[curStopIdx][curStage === "walking" ? "intro" : "arrival"]);
  syncPlaybackControls();
}

function resumeWalk() {
  if (isPlaying || !walkTrack) return;
  isPlaying = true;
  if (curStage === "walking" && bgmEnabled && sound8BitOn) {
    if (activeBgmAudio) activeBgmAudio.play()?.catch(() => {});
    else startStopBgm(questStops[curStopIdx]);
  }
  syncPlaybackControls();
  playTrack(walkTrack);
}

function syncPlaybackControls() {
  updateWalkHints();
  const paused = !!walkTrack && !isPlaying;
  const story = storyAtStop();
  const live = story && isPlaying && walkTrack && (!walkTrack.url || typeof Audio==="undefined" || walkTrack.index<walkTrack.leadCount);
  $("walkNarrationBox")?.classList.toggle("story-live",!!live);
  $("walkNarrationBox")?.classList.toggle("story-full",!!story && !live);
  if (live) setText("storySentence",walkTrack.lines[walkTrack.index]||"");
  const label = isPlaying ? "暫停" : paused ? "繼續" : "重播";
  setText("walkPlayBtn", isPlaying ? "⏸" : paused ? "▶" : "↻");
  $("walkPlayBtn")?.setAttribute("aria-label", label + "朗讀");
  const onMapOrGuide = ["view-map", "view-guide"].includes(currentViewId);
  toggleHidden("miniPlayer", !onMapOrGuide || !walkTrack);
  if (!walkTrack) return;
  const stage = curStage === "walking" ? "邊走邊聽" : atStoryEnd() ? "結局與提問" : "本站收尾";
  const status = paused ? "已暫停" : stage;
  setText("miniPlay", label);
  setText("miniStatus", status + " · 第 " + (curStopIdx + 1) + " 站");
  setText("miniTitle", shortStopName(questStops[curStopIdx]));
  setText("dialogSpeakerTag", paused ? stage + "・已暫停" : stage);
  setText("walkProgressLabel", paused ? (walkTrack.audio ? "已暫停，按播放繼續" :
    "已暫停，從第 " + Math.min(walkTrack.lines.length, walkTrack.index + 1) + " 句繼續") : walkTrack.label);
}

// 試聽、指引與留言一律使用自己的文字，不借用本站的 MP3 或完播事件。
function speakAndThen(text, callback, onProgress) {
  pauseWalk();
  playTrack(createTrack(text, callback, onProgress));
}
