// 固定站號只對應隨專案發布的站點。改名、排序和私人站點不會更改同行者收到的目的地。
const stationIndex = new Map();
const lastStopKey = () => getStorageKey("lastWalkStop", "lw_last_walk_stop_v1");
const stopIdentity = s => JSON.stringify([s.id, s.lmKey]);

function shortStopName(s) {
  const name = (s?.title || "").replace(/^第\s*\d+\s*站(?:（[^）]*）)?[：:]\s*/, "");
  return name.replace(/（[^（）]*）/g, "").trim() || s?.shortTitle?.replace(/\n/g, " ") || name;
}

function indexStationCodes() {
  stationIndex.clear();
  for (const [prefix, [route, start]] of Object.entries(APP_CONFIG.stationCodes)) {
    let stops;
    if (route === "shimokita") stops = shimokitaStops;
    else if (route === "station_back") stops = [kagaRoutesConfig[route].startVariants[start],
      kagaSecondHomeVariants[start], ...kagaBackIndividualStops];
    else if (route === "station_front") stops = [kagaRoutesConfig[route].startVariants[start], ...kagaFrontIndividualStops];
    else stops = kagaRoutesConfig[route].stops;
    for (const s of stops) {
      const code = prefix + String(s.id + 1).padStart(2, "0");
      if (stationIndex.has(code) || !/^\d{3}$/.test(code)) throw Error("站號重複或格式有誤：" + code);
      stationIndex.set(code, { route, start, key: stopIdentity(s) });
    }
  }
}

function activeStationCode() {
  const route = currentArea === "kaga" ? currentKagaRoute : "shimokita";
  const key = stopIdentity(questStops[curStopIdx]);
  for (const [code, st] of stationIndex) {
    if (st.route === route && (!st.start || st.start === currentKagaStartKey) && st.key === key) return code;
  }
  return null;
}

function updateStationButton() {
  const code = activeStationCode();
  toggleHidden("stationShare", !code);
  setText("stationCodeLabel", code ? "站號 " + code : "");
}

function rememberWalkStop() {
  if (inlineEditEnabled || !questStops[curStopIdx]) return;
  const route = currentArea === "kaga" ? currentKagaRoute : "shimokita";
  const s = questStops[curStopIdx];
  const p = currentArea==="kaga" ? activePlan : null;
  const heard = p && kagaRoutesConfig[route].stops[p.heardThrough];
  // 只保存識別碼及規劃條件，重開時仍使用最新版的故事與景點資料。
  const itinerary = p && !p.direct ? {
    at:p.at, all:p.all, meal:p.meal,
    manual:p.skipped.filter(r=>r.manual).map(r=>stopIdentity(r.stop)),
    order:p.rows.map(r=>stopIdentity(r.stop))
  } : undefined;
  lsSet(lastStopKey(), { route, start: currentKagaStartKey, key: stopIdentity(s),
    title: shortStopName(s), number: curStopIdx + 1, itinerary,
    heard: heard ? stopIdentity(heard) : undefined, finalHeard: !!p?.finalHeard });
}

function forgetWalkStop() {
  try { localStorage.removeItem(lastStopKey()); } catch {}
  renderResumeCard();
}

function routeLabel(route, start) {
  if (route === "shimokita") return "東京・下北澤";
  const name = kagaRoutesConfig[route].routeName.replace(/^路線[^：]*：/, "").split("（")[0];
  if (!isKagaStationRoute(route)) return name;
  return name + " · " + (start === "matsugaoka" ? "松が丘" : "白山台") + "出發";
}

function renderResumeCard() {
  const st = lsGet(lastStopKey());
  const valid = st && (st.route === "shimokita" || APP_CONFIG.kagaRouteKeys.includes(st.route)) &&
    ["matsugaoka", "hakusandai"].includes(st.start) && typeof st.key === "string";
  toggleHidden("resumeRow", !valid);
  if (!valid) return;
  setText("resumeRoute", "回到上次的站點 · " + routeLabel(st.route, st.start));
  setText("resumeTitle", "第 " + st.number + " 站　" + st.title + " ›");
}

function resumeSavedStop() {
  if (!goToStation(lsGet(lastStopKey()))) {
    forgetWalkStop();
    openStationJoin("上次的行程已變更，請重新選站，或關閉後重排路線。");
  }
}

function goToStation(st) {
  if (!st || (st.route !== "shimokita" && !APP_CONFIG.kagaRouteKeys.includes(st.route))) return false;
  const start = st.start ?? APP_CONFIG.app.defaultKagaStart;
  if (!["hakusandai", "matsugaoka"].includes(start)) return false;
  if (st.route === "shimokita") switchArea("shimokita");
  else {
    currentArea = "kaga";
    currentKagaStartKey = start;
    syncStartSelection();
    const it = st.itinerary;
    if (it && (typeof it.at!=="string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(it.at) ||
        !Number.isFinite(Date.parse(it.at+":00Z")) || typeof it.all!=="boolean" ||
        typeof it.meal!=="string" || !Array.isArray(it.manual) || !Array.isArray(it.order))) return false;
    // 舊書籤與同行站號仍然可以直達全部景點。
    if (!switchKagaRoute(st.route, it ? it.all : true, it ? "" : st.key, it)) {
      goToHomeScreen();
      return false;
    }
    const full = kagaRoutesConfig[st.route].stops;
    activePlan.heardThrough = full.findIndex(s=>stopIdentity(s)===st.heard);
    activePlan.finalHeard = st.finalHeard===true && activePlan.heardThrough>=0;
  }
  const index = questStops.findIndex(s => stopIdentity(s) === st.key);
  if (index < 0) { goToHomeScreen(); return false; }
  startQuestFrom(index);
  closeBottomSheet("stationSheet");
  return true;
}

function openStationJoin(message = "") {
  if (typeof message !== "string") message = "";
  toggleHidden("stationInvite", true);
  toggleHidden("stationEntry", false);
  setText("stationSheetHeading", "跟上同行的人");
  setText("joinMessage", message);
  $("stationInput").value = "";
  openBottomSheet("stationSheet");
  $("stationInput").focus();
}

function joinStation() {
  const code = $("stationInput").value.trim().normalize("NFKC");
  if (!stationIndex.has(code)) {
    setText("joinMessage", "找不到這個站號，請確認三位數字。");
    return;
  }
  if (!goToStation(stationIndex.get(code))) openStationJoin("這台裝置已移除該站，請重新選站。");
}

function followStationLink() {
  const hash = window.location?.hash || "";
  if (!hash.startsWith("#walk=")) return;
  const st = stationIndex.get(hash.slice(6));
  try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch {}
  if (!goToStation(st)) openStationJoin("連結中的站號無效，請重新輸入。");
}

function stationLink(code) {
  const loc = window.location;
  if (!stationIndex.has(code) || !/^https?:$/.test(loc.protocol) ||
    ["127.0.0.1", "localhost", "[::1]"].includes(loc.hostname)) return "";
  // 不沿用管理者參數、密碼、追蹤碼或原網址片段。
  return loc.origin + loc.pathname + "#walk=" + code;
}

function showStationCode() {
  const code = activeStationCode();
  const st = stationIndex.get(code);
  if (!st) return;
  toggleHidden("stationEntry", true);
  toggleHidden("stationInvite", false);
  setText("stationSheetHeading", "邀請同行者到這一站");
  setText("stationDigits", code);
  setText("stationLocation", routeLabel(st.route, st.start) + " · " + shortStopName(questStops[curStopIdx]));
  // 單檔預覽可能在暫時的檢視器網址內執行。只提供站號，不複製該網址。
  const link = window.WALK_PACK ? "" : stationLink(code);
  setText("copyStation", link ? "複製本站連結" : "複製站號");
  $("stationCopyValue").value = link || code;
  toggleHidden("stationCopyValue", true);
  setText("copyResult", "");
  openBottomSheet("stationSheet");
}

async function copyStation() {
  const field = $("stationCopyValue");
  try {
    await navigator.clipboard.writeText(field.value);
    setText("copyResult", "已複製，可貼到群組裡。");
  } catch {
    toggleHidden("stationCopyValue", false);
    field.focus();
    field.select();
    setText("copyResult", "請長按選取的文字複製。");
  }
}

function stationSheetHtml() {
  return `
    <div id="stationSheet" data-no-inline-edit="true" data-sheet="true" class="sheet-backdrop hidden" onclick="if(event.target===this) closeBottomSheet('stationSheet')">
      <div role="dialog" aria-labelledby="stationSheetHeading" class="sheet-panel station-panel">
        <div class="sheet-handle"></div>
        <div class="flex items-center justify-between pl-5 pr-3">
          <h2 id="stationSheetHeading" class="text-sm font-bold"></h2>
          <button data-sheet-close="true" aria-label="關閉" class="w-10 h-10" onclick="closeBottomSheet('stationSheet')">✕</button>
        </div>
        <div id="stationEntry" class="px-5 pt-2 space-y-3">
          <label for="stationInput" class="text-[13px] text-slate-300">輸入同行者走讀畫面上的三位數站號。自己散步不用站號，關閉後選地區就好。</label>
          <input id="stationInput" onkeydown="if(event.key==='Enter') joinStation()" class="station-field" inputmode="numeric" maxlength="3" placeholder="000" autocomplete="off" />
          <p id="joinMessage" role="status" class="text-sm text-[#deb3c8]"></p>
          <button id="stationSubmit" onclick="joinStation()" class="pill-primary py-3 text-sm w-full">前往這一站</button>
        </div>
        <div id="stationInvite" class="px-5 text-center space-y-3">
          <div class="station-ticket">
            <div class="text-xs text-[#a8d5ba]">本站站號</div>
            <div id="stationDigits" class="font-num"></div>
            <p id="stationLocation" class="text-[13px] text-slate-200"></p>
          </div>
          <p class="text-[13px] text-slate-300">請同行者在首頁點「輸入站號加入」，輸入上面的數字。每個人都能自己決定何時開始聽。</p>
          <input id="stationCopyValue" class="w-full bg-transparent text-xs text-slate-300 hidden" aria-label="複製內容" readonly />
          <button id="copyStation" onclick="copyStation()" class="pill-primary py-3 text-sm w-full">複製站號</button>
          <p id="copyResult" role="status" class="text-xs text-[#a8d5ba]"></p>
        </div>
      </div>
    </div>`;
}
