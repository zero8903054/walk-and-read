// ============================================================================
// js/discuss.js — 心得討論（LINE/Discord 現代風格、加賀共通頻道／下北澤分站、零虛擬人）
// ============================================================================
let kagaSharedChannel = { crystals: [], chats: [] };
const myVoicePeerId = "peer_" + Math.random().toString(36).slice(2, 10);
let discussBroadcastBus = null;

function initDiscussSync() {
  const dc = APP_CONFIG.discuss || {};
  const kagaKey = getStorageKey("kagaSharedChannel", "lw_kaga_shared_channel_v1");
  const peerKey = getStorageKey("realVoicePeers", "lw_real_voice_peers_v1");
  const stopPrefix = getStorageKey("customStopsPrefix", "lw_custom_stops_v3_");

  try {
    if (typeof BroadcastChannel !== "undefined") {
      discussBroadcastBus = new BroadcastChannel(dc.broadcastChannel || "lw_shared_discuss_bus_v1");
      discussBroadcastBus.onmessage = () => {
        loadKagaSharedChannel();
        currentViewId === "view-discuss" ? renderPubView() : renderVoicePeers();
      };
    }
  } catch {}

  window.addEventListener?.("storage", ev => {
    if (!ev?.key) return;
    if (ev.key === kagaKey || ev.key === peerKey || ev.key.startsWith(stopPrefix)) {
      loadKagaSharedChannel();
      currentViewId === "view-discuss" ? renderPubView() : renderVoicePeers();
    }
  });
  window.addEventListener?.("beforeunload", () => { if (micActive) setMyVoicePresence(false); });
}

const notifyDiscussBus = () => { try { discussBroadcastBus?.postMessage({ ts: Date.now() }); } catch {} };

function loadKagaSharedChannel() {
  const parsed = lsGet(getStorageKey("kagaSharedChannel", "lw_kaga_shared_channel_v1"));
  if (!parsed) return;
  kagaSharedChannel.crystals = (parsed.crystals || []).filter(c => c && !legacyVirtualUserSet.has(c.user));
  kagaSharedChannel.chats = (parsed.chats || []).filter(ch => ch && !legacyVirtualUserSet.has(ch.user));
}

function saveKagaSharedChannel() {
  lsSet(getStorageKey("kagaSharedChannel", "lw_kaga_shared_channel_v1"), kagaSharedChannel);
  notifyDiscussBus();
}

function getActiveDiscussChannel() {
  if (currentArea === "kaga") return kagaSharedChannel;
  const s = questStops[curStopIdx];
  if (!s.crystals) s.crystals = [];
  if (!s.chats) s.chats = [];
  stripLegacyVirtualEntries(s);
  return s;
}

function persistActiveDiscussChannel() {
  if (currentArea === "kaga") saveKagaSharedChannel();
  else { persistCurrentStops(); notifyDiscussBus(); }
}

function getActiveVoiceRoomKey() {
  const dc = APP_CONFIG.discuss || {};
  return currentArea === "kaga"
    ? (dc.kagaRoomKey || "kaga_shared_all_routes")
    : (dc.shimokitaRoomPrefix || "shimokita_stop_") + curStopIdx;
}

function getCurrentUserLocationBadge() {
  const s = questStops[curStopIdx];
  const stopShort = s ? (s.shortTitle || s.title || "").replace(/\n/g, " ").split("（")[0] : "";
  if (currentArea === "kaga") {
    const routeBadge = kagaRoutesConfig[currentKagaRoute]?.routeName?.split("：")[0] || "加賀路線";
    return `${routeBadge}・${stopShort}`;
  }
  return stopShort || "下北澤";
}

function getRealVoicePeersForCurrentChannel() {
  const ttl = APP_CONFIG.discuss?.presenceTtlMs ?? 60000;
  const roomKey = getActiveVoiceRoomKey();
  const now = Date.now();
  const allMap = lsGet(getStorageKey("realVoicePeers", "lw_real_voice_peers_v1"), {});
  const active = (Array.isArray(allMap[roomKey]) ? allMap[roomKey] : []).filter(p => p?.id && now - (p.ts || 0) < ttl);
  if (micActive) {
    const me = { id: myVoicePeerId, name: "你 (巡禮旅人)", loc: getCurrentUserLocationBadge(), status: "● 通話中", ts: now };
    const idx = active.findIndex(p => p.id === myVoicePeerId);
    idx >= 0 ? (active[idx] = me) : active.push(me);
  }
  return active;
}

function setMyVoicePresence(isOnline) {
  const ttl = APP_CONFIG.discuss?.presenceTtlMs ?? 60000;
  const peerKey = getStorageKey("realVoicePeers", "lw_real_voice_peers_v1");
  const allMap = lsGet(peerKey, {});
  const now = Date.now();
  Object.keys(allMap).forEach(k => {
    if (Array.isArray(allMap[k])) allMap[k] = allMap[k].filter(p => p?.id !== myVoicePeerId && now - (p.ts || 0) < ttl);
  });
  if (isOnline) {
    const rk = getActiveVoiceRoomKey();
    (allMap[rk] = allMap[rk] || []).push({ id: myVoicePeerId, name: "旅人連線中", loc: getCurrentUserLocationBadge(), status: "● 通話中", ts: now });
  }
  lsSet(peerKey, allMap);
  notifyDiscussBus();
}

function renderVoicePeers() {
  const peers = getRealVoicePeersForCurrentChannel();
  setText("statOnline", String(peers.length));
  const box = $("voicePeersContainer");
  if (!box) return;
  if (peers.length === 0) {
    box.innerHTML = `<div class="p-3 rounded-xl bg-[#0e131d] border border-white/5 text-center text-xs text-slate-400">目前尚無在線語音旅人，點擊下方即可開麥進入頻道</div>`;
    return;
  }
  box.innerHTML = `<div class="space-y-2">${peers.map(p => `
    <div class="p-2.5 rounded-xl bg-[#102418] border border-[#a8d5ba]/35 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="font-semibold text-white truncate">${p.id === myVoicePeerId ? "🎙️ 你（已進入語音）" : "🎙️ " + p.name}</div>
        <div class="text-[11px] text-[#e6d8a8] truncate">${p.loc || getCurrentUserLocationBadge()}</div>
      </div>
      <span class="text-[11px] text-[#a8d5ba] font-semibold shrink-0">${p.status || "● 通話中"}</span>
    </div>
  `).join("")}</div>`;
}

function renderPubView() {
  const s = questStops[curStopIdx];
  if (!s) return;
  const isKaga = currentArea === "kaga";
  const badge = $("pubChannelScopeBadge");

  setText("pubStopName", isKaga ? `目前站點：${s.title.split("（")[0]}` : `📍 ${s.title.split("（")[0]}`);
  if (badge) {
    badge.textContent = isKaga ? "♨️ 加賀全7路線共通頻道" : "📍 下北澤本站頻道";
    badge.className = isKaga
      ? "px-2.5 py-1 rounded-full bg-[#e6d8a8]/15 border border-[#e6d8a8]/35 text-[11px] text-[#e6d8a8] font-bold truncate"
      : "px-2.5 py-1 rounded-full bg-[#a8d5ba]/15 border border-[#a8d5ba]/35 text-[11px] text-[#a8d5ba] font-bold truncate";
  }
  setText("pubVoiceRoomTag", isKaga ? "加賀全路線共通語音" : "本站即時語音");
  setText("pubVoiceRoomDesc", isKaga ? "不管在加賀哪一條路線，都能進入同一個語音頻道聊天。" : "與此刻同在本站的線上讀者語音交流。");
  setText("pubCrystalRoomTag", isKaga ? "加賀共通回音結晶" : "本站語音回音結晶");
  setText("pubTextRoomTag", isKaga ? "加賀全路線共通聊天與打卡" : "本站聊天與實景打卡");
  setText("pubQuoteText", s.quote);
  setText("pubQuestionText", "💡 " + s.question);

  renderVoicePeers();
  const ch = getActiveDiscussChannel();
  const crystals = ch.crystals || [];
  const chats = ch.chats || [];

  setHtml("crystalVoiceList", crystals.length === 0
    ? `<div class="text-xs text-slate-500 text-center py-2">尚無語音回音，按右上角錄下第一段吧</div>`
    : crystals.map(c => `
      <div class="p-2.5 rounded-xl bg-[#0e131d] border border-white/5 flex items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-[11px] font-semibold text-[#a8c8e0] truncate">${c.user} <span class="font-num text-slate-500">(${c.dur})</span></div>
          <p class="text-xs text-slate-200 leading-snug">「${c.text}」</p>
        </div>
        <div role="button" onclick="speakAndThen('${(c.text || "").replace(/'/g, "")}')" class="px-2.5 py-1 rounded-full bg-[#e6d8a8]/15 text-[#e6d8a8] text-[11px] font-semibold shrink-0 cursor-pointer">▶ 聽</div>
      </div>`).join(""));

  setHtml("dqTextChatList", chats.length === 0
    ? `<div class="text-xs text-slate-500 text-center py-4">尚無留言，寫下你的第一則發現或拍照打卡吧</div>`
    : chats.map(c => `
      <div class="p-3 rounded-2xl bg-[#0e131d] border border-white/5 space-y-1">
        <div class="flex justify-between text-[11px]"><span class="font-semibold text-[#e6d8a8]">${c.user}</span><span class="text-slate-500">${c.time}</span></div>
        <p class="text-xs text-slate-100 leading-relaxed">${c.text}</p>
        ${c.img ? `<img src="${c.img}" class="w-full h-32 object-cover rounded-xl border border-white/10 mt-1.5" alt="" />` : ""}
      </div>`).join(""));

  loadAllCustomButtonLabels();
  loadContextSpecificCustomizations();
  applyInlineEditState();
}

function switchPubMode(mode) {
  pubMode = mode;
  toggleActive("pubTabVoiceBtn", mode === "voice");
  toggleActive("pubTabTextBtn", mode === "text");
  toggleHidden("pubVoiceBox", mode !== "voice");
  toggleHidden("pubTextBox", mode !== "text");
}

function toggleDqMic() {
  micActive = !micActive;
  setMyVoicePresence(micActive);
  setText("dqMicBtnLabel", micActive ? "🔴 通話連線中（點擊離開語音）" : "🎙️ 語音聊天（點擊進入頻道開麥）");
  if (micActive) playDqFanfare();
  renderVoicePeers();
}

function toggleRecordCrystal() {
  if (!recCrystalActive) {
    recCrystalActive = true;
    setText("recCrystalBtn", "⏹ 完成封印");
    return;
  }
  recCrystalActive = false;
  setText("recCrystalBtn", "● 錄15秒");
  const s = questStops[curStopIdx];
  getActiveDiscussChannel().crystals.unshift({
    user: currentArea === "kaga" ? `你 (${getCurrentUserLocationBadge()})` : "你 (下北澤巡禮者)",
    dur: APP_CONFIG.discuss?.defaultCrystalDur || "12s",
    text: `我在「${s.title.split("（")[0]}」留下的現場語音回音結晶！`
  });
  persistActiveDiscussChannel();
  playDqFanfare();
  renderPubView();
}

function postDqComment() {
  const inp = $("dqChatInput");
  const val = inp?.value.trim();
  if (!val) return;
  getActiveDiscussChannel().chats.unshift({
    user: currentArea === "kaga" ? `你 (${getCurrentUserLocationBadge()})` : "你 (下北澤巡禮者)",
    time: "剛剛",
    text: val
  });
  inp.value = "";
  persistActiveDiscussChannel();
  playDqTextBlip();
  renderPubView();
}

function uploadDqPhoto(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = evt => {
    const s = questStops[curStopIdx];
    getActiveDiscussChannel().chats.unshift({
      user: currentArea === "kaga" ? `你 (打卡・${getCurrentUserLocationBadge()})` : "你 (實景打卡)",
      time: "剛剛",
      text: `📷 在「${s.title.split("（")[0]}」拍下了眼前的風景！`,
      img: evt.target.result
    });
    persistActiveDiscussChannel();
    playDqFanfare();
    renderPubView();
  };
  r.readAsDataURL(f);
}

function leavePubToNextStop() {
  if (curStopIdx < questStops.length - 1) {
    curStopIdx++; curStage = "intro"; curStep = 0;
    switchMainTab("walk");
    runWalkStage("intro");
  } else {
    openVictoryCard();
  }
}

function openVictoryCard() {
  playDqFanfare();
  const dateStr = new Date().toLocaleDateString("zh-TW");
  const totalRuleSteps = questStops.reduce((a, b) => a + Number(b.steps || 0), 0);
  const areaLabel = currentArea === "kaga"
    ? `石川・${kagaRoutesConfig[currentKagaRoute]?.routeName?.split("：")[1] || "加賀溫泉鄉"} 全 ${questStops.length} 站`
    : `東京・下北澤（下北沢）全 ${questStops.length} 站`;
  const titleLabel = currentArea === "kaga" ? "【加賀溫泉鄉聲音走讀旅人】" : "【下北澤時空巡禮讀者】";
  setText("victoryHeadline", `恭喜完成「${areaLabel.split("全")[0].trim()}」走讀！`);
  setHtml("victoryStatsBox", `
    <div>▶ 冒險日期：${dateStr}</div>
    <div>▶ 攻略區域：${areaLabel}</div>
    <div>▶ 節拍總步數：${Math.max(totalStepsWalked, totalRuleSteps)} STEP</div>
    <div>▶ 獲得稱號：${titleLabel}</div>
  `);
  toggleHidden("victoryModal", false);
}

function closeVictoryCard() { toggleHidden("victoryModal", true); }
