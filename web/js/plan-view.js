// Keep the current walk fixed while the visitor reads or listens.
const safeText = x => String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const walkingUrl = q => "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination="+encodeURIComponent(q);
const planLink = (url,label) => /^https:\/\//.test(url||"") ?
  `<a href="${safeText(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>` : "";
function dayName(at) {
  const d=new Date(at+":00Z");
  return at.slice(5,10).replace("-","/")+"（"+"日一二三四五六"[d.getUTCDay()]+"）"+at.slice(11);
}

function changeDeparture(value) {
  if (value && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) || isNaN(Date.parse(value+":00Z")))) return;
  planState.at=value;
  planState.all=false;
  renderRoutesScreen();
}

function collapseTripPanel(button) {
  const panel=button.closest("details");
  panel.open=false;
  panel.querySelector("summary").focus({preventScroll:true});
  const context=panel.dataset.plan ? panel.parentElement.previousElementSibling : panel;
  (context || panel).scrollIntoView?.({block:"start"});
}

let departureFromHome=false;

function editDeparture(fromHome=false) {
  departureFromHome=fromHome;
  syncStartSelection();
  $("departExtras").open=false;
  renderRoutesScreen();
  showOnlySection("view-departure");
  $("departureTitle")?.focus?.({preventScroll:true});
}

function departureValue() {
  return $("planDate")?.value+"T"+$("planTime")?.value;
}

function markDepartureEdit() {
  $("planNow")?.setAttribute("aria-pressed","false");
}

function pickDeparture() {
  const fields=[$("planDate"),$("planTime")];
  if (fields.every(el=>el.value && el.validity.valid)) changeDeparture(departureValue());
  else markDepartureEdit();
}

function finishDeparture() {
  for (const id of ["planDate","planTime"]) {
    if ($(id)?.reportValidity?.()===false) return;
  }
  // Commit native date/time edits even if a picker defers its change event.
  if ($("planNow")?.getAttribute("aria-pressed")==="false" && departureValue()!==planState.at) pickDeparture();
  goToRoutesScreen();
  $("tripSettings")?.focus?.({preventScroll:true});
}

function renderPlanner(at) {
  const start=currentKagaStartKey==="hakusandai"?"白山台":"松が丘";
  const when=planState.at ? dayName(at) : "現在 "+at.slice(11);
  setText("tripSummary",start+" · "+when+(planState.all?" · 含店休":planState.meal?" · 含用餐":""));
  const wasOpen = $("plannerControls")?.querySelector?.("details[open]")?.open;
  const meals = ["station_back","station_front"].flatMap(k => kagaRoutesConfig[k].stops
    .filter(s=>s.schedule?.meal).map(s=>[k+"-"+s.id,shortStopName(s)]));
  const [date,time]=at.split("T");
  if ($("planDate") && $("planDate").value!==date) $("planDate").value=date;
  if ($("planTime") && $("planTime").value!==time) $("planTime").value=time;
  $("planNow")?.setAttribute("aria-pressed",String(!planState.at));
  setHtml("plannerControls",`
    <div class="plan-head"><label for="planMeal">前後站用餐</label>
      <select id="planMeal" onchange="planState.meal=this.value;renderRoutesScreen()">
        <option value="">短暫停留，ほおずき 留 30 分</option>
        ${meals.map(([k,v])=>`<option value="${safeText(k)}" ${k===planState.meal?"selected":""}>${safeText(v)}・40 分</option>`).join("")}
      </select></div>
    <div class="plan-head"><span>列出休息中的店家</span>
      <button id="planMode" aria-pressed="${planState.all}" onclick="planState.all=!planState.all;renderRoutesScreen()">${planState.all?"恢復篩選":"看全部"}</button>
    </div>
    <p role="status">${planState.all?"目前列出所有站點，包含店休和未確認營業的店家。":"依照預計抵達的時間，自動略過趕不上的店家。"}${!japanDaysOff[at.slice(0,4)]?" 此年份未套用國定假日。":""}</p>
    <details ${wasOpen?"open":""}><summary>時間怎麼算？遇到店休怎麼辦？</summary>
      <p>包含步行和短暫參觀，不含排隊和泡湯。前後站可指定一家店用餐 40 分鐘。點「看全部」也能查看休息中的店。</p>
      依 2026/12/31 整理的時段與部分年末年初公告試算。未同步臨休、滿席、天候或封路。臨時休店可展開行程按「略過」，重開上次的行程也會保留略過的站點。步行時間為估計，請配合現場標誌。點路線出發後保留順序，回到這裡可重排。
      ${planLink("https://www.tabimati.net/news/detail_724.html","加賀年末公告")}
    </details>`);
  setHtml("sideTrips",`<details class="app-card plan-panel"><summary>另外安排交通的 5 處景點</summary>
    ${APP_CONFIG.kagaExcursions.map(([name,place,desc,source])=>`<div class="plan-item"><strong>${name}</strong>　${planLink(source,"公告")}　${planLink("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("石川県加賀市 "+place),"地圖")}<p>${desc}</p></div>`).join("")}
    </details>`);
}

function planStatus(row) {
  const hours = row.hours?.replaceAll("-","–").replace(",","、") || "";
  const last = row.last ? " · 最後受理 "+row.last : "";
  return [row.reason, row.day?"建議時段":row.special?"公告時段":"",hours+last].filter(Boolean).join(" · ");
}

function adjustPlanStop(key,id) {
  const token=(planState.at || japanNow()).slice(0,10)+key+id;
  if (manualSkips.has(token)) manualSkips.delete(token);
  else manualSkips.add(token);
  renderRoutesScreen();
}

function showPlanRows(plan, guide=false, actions="") {
  const {rows,skipped,key,at}=plan;
  const summary=rows.length ? "約 "+(plan.finish<at.slice(11)?"翌日 ":"")+plan.finish+" 結束" : "此時段無合適站點，請調整時間";
  const itinerary = rows.map((r,i)=>{
    const action=guide ? `startQuestFrom(${i})` : `openPlannedStop('${key}',${i},'${encodeURIComponent(String(r.stop.id)).replaceAll("'","%27")}')`;
    const day=r.date!==at.slice(0,10)?"翌日 ":"";
    return `<div class="plan-item">
      ${!guide && !plan.all && !r.stop.schedule?.outdoor && typeof r.stop.id==="number" ? `<button class="plan-skip" onclick="adjustPlanStop('${key}',${r.stop.id})">略過</button>`:""}
      <button onclick="${action}"><time>${day}${r.eta}</time> ${safeText(shortStopName(r.stop))} ›</button>
      <p>${r.leg?"步行 "+r.leg+" 分 · ":""}停留 ${r.stay} 分　<span class="${r.reason?"plan-warn":""}">${planStatus(r)}</span></p>
      ${!i && !isKagaStationRoute(key)?`<p>從本站開始計時 · ${planLink(walkingUrl(r.stop.gmapQuery),"前往起點")}</p>`:""}
      ${guide?`<p>${safeText(onward(plan,i))}</p>`:""}
      </div>`;
  }).join("");
  const left = skipped.map(r=>`<div class="plan-item">
    ${!guide && r.manual?`<button class="plan-skip" onclick="adjustPlanStop('${key}',${r.stop.id})">恢復</button>`:""}
    <b>${safeText(shortStopName(r.stop))}</b>　${planLink((r.special||r.reason?.startsWith("公告")) && r.stop.schedule?.notice||r.stop.source,"查詢")}
    <p><time>${r.date!==at.slice(0,10)?"翌日 ":""}${r.eta}</time> 試算抵達 · ${planStatus(r)}</p>
    </div>`).join("");
  const nextAction=guide ? "openFeaturePage('walk')" : rows.length ? `selectRouteAndOpenHub('${key}')` : "editDeparture()";
  const nextLabel=guide ? "回到本站走讀" : rows.length ? "去第一站" : "調整出發時間";
  const head=guide?"看行程 · "+dayName(at)+" 出發":"交通方式・看行程・故事";
  return `<details data-plan="${key}" class="fold" name="${guide?"guide":"route"}-plans" ${!guide && key===planState.expanded?"open":""}>
    <summary>${head}${skipped.length?`<span class="plan-warn"> · 略過 ${skipped.length} 站</span>`:""}</summary>
    ${actions}
    ${rows.length?`<p>步行 ${plan.walking} 分鐘 · ${summary}</p>`:
      '<p>此時段沒有可走的站點，請調整出發時間或查看略過原因。</p><button class="step-secondary" onclick="editDeparture()">調整出發時間</button>'}
    ${plan.all?"<p>全部景點，含休息站點，僅供查閱。</p>":""}
    ${rows.length?`<p class="itinerary-tip">${guide?"點站名切換走讀站點，原本的播放會停止。":plan.all?"點站名從該站開始。":"點站名從該站開始。臨時店休可按「略過」重排。"}</p>`:""}
    ${itinerary}${left?'<h4>這次略過</h4>'+left:""}
    <div class="plan-end">
      <button class="step-secondary" onclick="collapseTripPanel(this)">收合行程</button>
      <button class="step-primary step-forward" onclick="${nextAction}">${nextLabel}</button>
    </div></details>`;
}

function openPlannedStop(key,position,encoded) {
  if (!switchKagaRoute(key)) return;
  const id=decodeURIComponent(encoded);
  const idx=String(questStops[position]?.id)===id ? position : questStops.findIndex(s=>String(s.id)===id);
  if (idx>=0) startQuestFrom(idx);
  else renderRoutesScreen();
}

function displayPlanStop(s) {
  const p = currentArea==="kaga" ? activePlan : null;
  const access=accessButton(p?.key||"shimokita_main",p);
  setHtml("guideAccess",access);
  const offer=curStopIdx===0 && curStage==="ready" && !inlineEditEnabled;
  toggleHidden("walkAccess",!offer);
  setHtml("walkAccess",offer ? access : "");
  toggleHidden("guideTip",!!p);
  const row=p?.rows[curStopIdx], n=p?.rows[curStopIdx+1]?.stop;
  toggleHidden("walkPlan",!row);
  toggleHidden("guidePlan",!row);
  setText("rightFrontAlert","本站收尾");
  renderStoryHeading(s);
  const old=p?.restored && row?.date!==japanNow().slice(0,10);
  setText("walkAlert", [old?"沿用上次行程，今天出發請重排路線。":"",row?.reason].filter(Boolean).join(" "));
  toggleHidden("walkAlert",!old && !row?.reason);
  if (!row) return;
  const eta=p.direct?"站號查閱 · 全部景點":(p.all?"全部景點 · ":"")+row.eta+" 預計抵達 · 停留 "+row.stay+" 分";
  setText("walkBookTag",p.restored ? "原行程 "+row.date+" · "+eta : eta);
  setHtml("walkPlan",`${p.restored && row.date!==japanNow().slice(0,10) ?
    '<div class="plan-warn">沿用上次的行程與營業時段。今天出發請點「重排路線」。</div>' : ""}${storyTranscript(s)}
    <div class="${row.reason?"plan-warn":"plan-note"}">${planStatus(row)} ${row.outdoor||row.day?"":safeText(s.holiday)}
    ${planLink((row.special||row.reason?.startsWith("公告")) && s.schedule?.notice||s.source,"查公告")}</div>
    <div class="plan-links">${planLink(walkingUrl(s.gmapLatLng || s.gmapQuery),"導航到本站") || ""}
      ${n?planLink(walkingUrl(n.gmapLatLng || n.gmapQuery),"導航到下一站"):""}
      <button onclick="goToRoutesScreen()">重排路線</button></div>`);
  setHtml("guidePlan",storyButton(p.key,true)+showPlanRows(p,true));
}

function refreshOpenPlans() {
  if (!["view-routes","view-departure"].includes(currentViewId) || currentArea!=="kaga" || planState.at || inlineEditEnabled ||
      $("storyDialog")?.open || $("accessDialog")?.open || document.activeElement?.closest?.("#plannerControls, .depart-fields") ||
      ["planDate","planTime"].some(id=>$(id)?.validity?.valid===false)) return;
  if (departureValue()!==japanNow()) renderRoutesScreen();
}
window.addEventListener("focus",refreshOpenPlans);
if (typeof window.setInterval==="function") window.setInterval(refreshOpenPlans,15000);
