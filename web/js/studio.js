// ============================================================================
// js/studio.js — 策展人後台表單、站點增刪排序、更換首圖、匯出 JSON 與重設
// ============================================================================
function populateGuideStudioForm() {
  if (!$("edHeaderSub")) return;
  const pairs = [
    ["edHeaderSub", getText("headerRegionSub")], ["edHeaderTitle", getText("headerRegionTitle")],
    ["edNav1", getText("navLabel-walk")], ["edNav2", getText("navLabel-map")],
    ["edNav3", getText("navLabel-guide")], ["edNav4", getText("navLabel-discuss")],
    ["edGuideStageTag", getText("guideStageTag")], ["edGuideStageDesc", getHtml("guideStageDesc")],
    ["edGuideBooksTag", getText("guideBooksTag")], ["edGuideBooksContent", getHtml("guideBooksContent")],
    ["edStartBtnLabel", getText("startQuestBtnLabel")]
  ];
  pairs.forEach(([id, val]) => { const el = $(id); if (el) el.value = val; });
}

function saveGuideAndTitlesFromStudio() {
  setText("headerRegionSub", $("edHeaderSub").value);
  setText("headerRegionTitle", $("edHeaderTitle").value);
  setText("navLabel-walk", $("edNav1").value);
  setText("navLabel-map", $("edNav2").value);
  setText("navLabel-guide", $("edNav3").value);
  setText("navLabel-discuss", $("edNav4").value);
  setText("guideStageTag", $("edGuideStageTag").value);
  setHtml("guideStageDesc", $("edGuideStageDesc").value);
  setText("guideBooksTag", $("edGuideBooksTag").value);
  setHtml("guideBooksContent", $("edGuideBooksContent").value);
  setText("startQuestBtnLabel", $("edStartBtnLabel").value);

  persistCurrentGuideAndTitles();
  playDqFanfare();
  openFeaturePage("guide");
}

function uploadCustomBannerImg(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = evt => {
    if ($("guideBannerImg")) $("guideBannerImg").src = evt.target.result;
    if ($("homeHeroBannerImg")) $("homeHeroBannerImg").src = evt.target.result;
    const prefix = getStorageKey("customBannerPrefix", "lw_custom_banner_");
    try { localStorage.setItem(prefix + currentArea, evt.target.result); } catch {}
    playDqFanfare();
    alert("已更新首圖／冒險舞台街景圖片！");
  };
  r.readAsDataURL(f);
}

function populateStudioFields(idx) {
  populateGuideStudioForm();
  const i = Math.max(0, Math.min(questStops.length - 1, parseInt(idx, 10) || 0));
  const s = questStops[i];
  if (!s || !$("studioSel")) return;
  const wc = APP_CONFIG.walk || {};
  const fields = {
    studioSel: i, stTitle: s.title || "", stBookName: s.bookName || "",
    stGmapQuery: s.gmapQuery || s.coord || "", stBook: s.bookKey || "both",
    stSeePoint: s.seePoint || "", stStandPoint: s.standPoint || "", stWalkDirection: s.walkDirection || "",
    stIntro: s.intro || "", stSteps: s.steps || wc.defaultSteps || 10, stBpm: s.bpm || wc.defaultBpm || 90,
    stSfx: s.sfx || "step", stArrival: s.arrival || "",
    stHours: s.hours || "", stHoliday: s.holiday || "", stServices: s.services || "",
    stNow: s.nowDesc || "", stPast: s.pastDesc || "", stQuote: s.quote || "", stQuestion: s.question || ""
  };
  Object.entries(fields).forEach(([id, v]) => { const el = $(id); if (el) el.value = v; });
}

function saveStudioChanges() {
  const idx = parseInt($("studioSel")?.value, 10) || 0;
  const s = questStops[idx];
  if (!s) return;
  const wc = APP_CONFIG.walk || {};
  s.title = $("stTitle").value;
  s.bookName = $("stBookName").value || "走讀站點";
  if (s.gmapQuery !== $("stGmapQuery").value) delete s.gmapLatLng;
  s.gmapQuery = $("stGmapQuery").value;
  s.coord = s.gmapQuery;
  s.seePoint = $("stSeePoint")?.value || "";
  s.standPoint = $("stStandPoint")?.value || "";
  s.walkDirection = $("stWalkDirection")?.value || "";
  s.intro = $("stIntro").value;
  s.steps = parseInt($("stSteps").value, 10) || wc.defaultSteps || 10;
  s.bpm = parseInt($("stBpm").value, 10) || wc.defaultBpm || 90;
  s.sfx = $("stSfx").value;
  s.arrival = $("stArrival").value;
  s.hours = $("stHours")?.value || "";
  s.holiday = $("stHoliday")?.value || "";
  s.services = $("stServices")?.value || "";
  s.nowDesc = $("stNow").value;
  s.pastDesc = $("stPast").value;
  s.quote = $("stQuote").value;
  s.question = $("stQuestion").value;

  persistCurrentStops();
  syncStopDropdowns();
  curStopIdx = idx;
  playDqFanfare();
  openFeaturePage("walk");
}

function moveStudioStop(dir) {
  const idx = parseInt($("studioSel")?.value, 10) || 0;
  const target = idx + dir;
  if (target < 0 || target >= questStops.length) return;
  [questStops[idx], questStops[target]] = [questStops[target], questStops[idx]];
  persistCurrentStops();
  syncStopDropdowns();
  populateStudioFields(target);
  playDqTextBlip();
}

function deleteCurrentDqStop() {
  if (questStops.length <= 1) { alert("每條路線至少需保留 1 個站點！"); return; }
  const idx = parseInt($("studioSel")?.value, 10) || 0;
  if (!confirm(`確定要刪除「${questStops[idx].title}」嗎？`)) return;
  questStops.splice(idx, 1);
  curStopIdx = Math.max(0, idx - 1);
  persistCurrentStops();
  syncStopDropdowns();
  populateStudioFields(curStopIdx);
}

function createNewDqStop() {
  const wc = APP_CONFIG.walk || {};
  const nIdx = questStops.length;
  const defSteps = wc.defaultSteps || 10;
  const defBpm = wc.defaultBpm || 90;
  questStops.push({
    id: "local-" + Date.now(),
    gmapQuery: currentArea === "kaga" ? (APP_CONFIG.map?.defaultQuery || "加賀温泉駅") : "下北沢駅",
    title: `第 ${nIdx + 1} 站：新巡禮站點`,
    bookKey: "both",
    bookName: "自訂巡禮點",
    coord: currentArea === "kaga" ? "石川県加賀市" : "東京都世田谷区下北沢",
    lmKey: "lm0",
    seePoint: "請輸入眼前看到的顯著地標",
    standPoint: "請輸入出發時站的地點",
    walkDirection: "請輸入前進的方向與目標",
    bgmUrl: null,
    steps: defSteps, bpm: defBpm, sfx: "step", customAudioUrl: null,
    intro: "請輸入本站耳機朗讀的故事內容。",
    arrival: `${defSteps} 步抵達！你有看到你右前方的地標嗎？`,
    nowDesc: "請輸入眼前現代實景的描述。",
    pastDesc: "請輸入昔日或背景故事的對照描述。",
    quote: "「請輸入本站搭配的金句。」",
    question: "請輸入想讓讀者們討論的題目？",
    crystals: [], chats: []
  });
  persistCurrentStops();
  syncStopDropdowns();
  populateStudioFields(nIdx);
  playDqFanfare();
}

function resetAllCustomEdits() {
  if (!confirm("確定要清除瀏覽器中暫存的自訂修改，恢復為系統預設內容嗎？")) return;
  Object.keys(localStorage).forEach(k => { if (k.startsWith("lw_custom_")) localStorage.removeItem(k); });
  window.location.reload();
}

function downloadQuestJson() {
  const payload = {
    area: currentArea,
    kagaRoute: currentKagaRoute,
    kagaStart: currentKagaStartKey,
    guideAndTitles: {
      headerSub: getText("headerRegionSub"),
      headerTitle: getText("headerRegionTitle"),
      stageTag: getText("guideStageTag"),
      stageDesc: getHtml("guideStageDesc"),
      booksTag: getText("guideBooksTag"),
      booksContent: getHtml("guideBooksContent"),
      startBtnLabel: getText("startQuestBtnLabel")
    },
    stops: questStops
  };
  const a = document.createElement("a");
  a.href = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
  a.download = `literary_walk_${getActiveRouteKeyId()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
