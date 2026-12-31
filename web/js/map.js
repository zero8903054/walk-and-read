// ============================================================================
// js/map.js — Google Maps 橫向滑動站點膠囊、精簡浮卡與店家圖鑑抽屜
// ============================================================================
// 預覽任何地點時不改變播放器的站點。只有「從這站走讀」會換站。
let mapStopIdx = 0;

function focusGoogleMapOn(queryStr) {
  const mc = APP_CONFIG.map || {};
  const iframe = $("googleMapIframe");
  if (iframe && iframe.getAttribute("data-query") !== queryStr) {
    iframe.setAttribute("data-query", queryStr);
    iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(queryStr)}&t=m&z=${mc.zoom || 17}&output=embed&hl=${mc.lang || "zh-TW"}`;
  }
}

function getTwoLineMapLabel(st, idx) {
  const clean = st.shortTitle
    ? st.shortTitle.replace(/\n/g, " ")
    : (st.title.split("：")[1] || st.title).split("（")[0].trim();
  return `<span class="text-[#e6d8a8] font-num text-[10px] block">第 ${idx + 1} 站</span><span class="block text-[11px] font-semibold leading-tight truncate max-w-[92px]">${clean}</span>`;
}

function selectMapStopFromDirectory(idx) {
  if (!questStops[idx]) return;
  const filter = $("dqMapFilter"), key = questStops[idx].bookKey;
  if (filter && filter.value!=="all" && key!=="both" && key!==filter.value) filter.value="all";
  mapStopIdx = idx;
  playDqTextBlip();
  renderPixelMap();
  closeBottomSheet("mapDirectorySheet");
}

function renderPixelMap() {
  const isShimokita = currentArea === "shimokita";
  toggleHidden("dqMapFilterWrap", !isShimokita);
  const filterSel = $("dqMapFilter");
  if (!isShimokita && filterSel) filterSel.value = "all";
  const filter = isShimokita ? (filterSel?.value || "all") : "all";

  const visible = s => s && (filter === "all" || s.bookKey === "both" || filter === s.bookKey);
  if (!visible(questStops[mapStopIdx])) mapStopIdx = Math.max(0, questStops.findIndex(visible));

  const box = $("dqMapPins");
  if (!box) return;
  box.innerHTML = "";

  questStops.forEach((s, idx) => {
    if (!visible(s)) return;
    const isAct = idx === mapStopIdx;
    const pin = document.createElement("button");
    pin.setAttribute("aria-pressed",String(isAct));
    pin.setAttribute("data-no-inline-edit","true");
    pin.setAttribute("role", "button");
    pin.className = `map-chip shrink-0 flex items-center gap-2 px-3 py-2 rounded-2xl border cursor-pointer transition ${isAct ? "active bg-[#e6d8a8]/15 border-[#e6d8a8]/60 text-white" : "bg-[#141923] border-white/10 text-slate-300 hover:bg-[#1d2432]"}`;
    pin.innerHTML = `
      <img src="${sfcLandmarkUrls[s.lmKey || "lm0"]}" class="w-6 h-6 shrink-0" alt="" />
      <div class="text-left min-w-0">${getTwoLineMapLabel(s, idx)}</div>
    `;
    pin.onclick = () => selectMapStopFromDirectory(idx);
    box.appendChild(pin);
  });

  setText("mapDirectoryCount", String(questStops.length));
  const curr = questStops[mapStopIdx];
  if (!curr) return;

  const mc = APP_CONFIG.map || {};
  const gQuery = (currentArea==='kaga' && curr.gmapLatLng) || curr.gmapQuery || mc.defaultQuery || "加賀温泉駅";
  if (currentViewId === "view-map") focusGoogleMapOn(gQuery);
  const activePin = box.querySelector?.(".active");
  if (activePin) box.scrollLeft = Math.max(0, activePin.offsetLeft - box.clientWidth / 2 + activePin.offsetWidth / 2);
  const sameTrack = !!walkTrack && mapStopIdx === curStopIdx;

  const walkNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(gQuery)}&travelmode=walking`;
  const hoursTxt = (currentArea==="kaga" && activePlan && planStatus(activePlan.rows[mapStopIdx] || {})) || curr.hours || mc.fallbackStopHours || "全天開放";

  setHtml("dqMapDetailBox", `
    <div class="flex items-start gap-3">
      <img src="${sfcLandmarkUrls[curr.lmKey || "lm0"]}" class="always-color w-11 h-11 rounded-xl bg-[#0e1420] border border-white/10 p-1.5 shrink-0" alt="" />
      <div class="min-w-0 flex-1 space-y-0.5">
        <div class="text-[13px] font-bold text-white leading-snug truncate">${shortStopName(curr)}</div>
        <div class="text-[11px] text-slate-400">🕒 ${hoursTxt}</div>
      </div>
    </div>
    ${isShimokita?"":`<p class="text-xs text-slate-300">${safeText(curr.nowDesc)} ${planLink(curr.source,"查公告")}</p>`}
    <div class="grid grid-cols-2 gap-2 pt-0.5">
      <a href="${walkNavUrl}" target="_blank" rel="noopener" class="dq-btn py-2 px-3 text-xs text-center text-[#a8c8e0] rounded-full">🚶 步行導航 ↗</a>
      <button role="button" data-no-inline-edit="true" onclick="startQuestFrom(${mapStopIdx})" class="pill-primary py-2 px-3 text-xs text-center cursor-pointer">${sameTrack ? "返回播放器" : "從這站走讀"}</button>
    </div>
  `);

  setHtml("mapSpotDirectoryList", questStops.map((st, i) => `
    <div role="button" tabindex="0" onclick="selectMapStopFromDirectory(${i})" class="p-3 rounded-2xl border ${i === mapStopIdx ? "bg-[#1d2432] border-[#e6d8a8]/45" : "bg-[#0e131d] border-white/10"} flex items-start gap-3 cursor-pointer hover:bg-[#1d2432] transition">
      <img src="${sfcLandmarkUrls[st.lmKey || "lm0"]}" class="always-color w-10 h-10 rounded-xl bg-[#141923] border border-white/10 p-1.5 shrink-0" alt="" />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="font-bold text-white flex items-center justify-between gap-2">
          <span class="truncate">${shortStopName(st)}</span>
          <span class="text-[11px] text-[#a8c8e0] shrink-0">預覽 ›</span>
        </div>
        <p class="text-[11px] text-slate-300 leading-relaxed">${st.nowDesc}</p>
        <div class="pt-1 border-t border-white/10 text-[11px] text-slate-400 space-y-0.5">
          <div>🕒 ${st.hours || mc.fallbackStopHours || "全天開放"}</div>
          <div>📅 休假：${st.holiday || mc.fallbackStopHoliday || "無休"} ｜ 🏷️ ${st.services === st.nowDesc ? planLink(st.source,"查公告") : st.services || st.bookName || "巡禮地標"}</div>
        </div>
      </div>
    </div>
  `).join(""));

  applyInlineEditState();
}
