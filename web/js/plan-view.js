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

function renderPlanner(at) {
  const wasOpen = $("plannerControls")?.querySelector?.("details[open]")?.open;
  const meals = ["station_back","station_front"].flatMap(k => kagaRoutesConfig[k].stops
    .filter(s=>s.schedule?.meal).map(s=>[k+"-"+s.id,shortStopName(s)]));
  setHtml("plannerControls",`
    <div class="plan-head"><b><label for="planTime">${planState.at?"指定出發":"現在出發"} · 日本時間</label></b>
      <button id="planNow" onclick="changeDeparture('')">現在重排</button></div>
    <div class="plan-fields">
      <input id="planTime" aria-label="日本出發日期與時間" type="datetime-local" value="${at}" onchange="changeDeparture(this.value)">
      <button id="planMode" aria-pressed="${planState.all}" onclick="planState.all=!planState.all;renderRoutesScreen()">${planState.all?"恢復篩選":"看全部"}</button>
    </div>
    <div class="plan-head"><label for="planMeal">前後站用餐</label>
      <select id="planMeal" onchange="planState.meal=this.value;renderRoutesScreen()">
        <option value="">短暫停留，ほおずき 留 30 分</option>
        ${meals.map(([k,v])=>`<option value="${safeText(k)}" ${k===planState.meal?"selected":""}>${safeText(v)}・40 分</option>`).join("")}
      </select></div>
    <p role="status">${planState.all?"目前列出所有站點，包含店休和未確認營業的店家。":"前、後站填離開民宿的時間。其他路線填抵達第一站的時間，未含交通。來不及逛的店會自動略過。"}${!japanDaysOff[at.slice(0,4)]?" 此年份未套用國定假日。":""}</p>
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

function showPlanRows(plan, guide=false) {
  const {rows,skipped,key,at}=plan;
  const summary=rows.length ? "看行程 · 約 "+(plan.finish<at.slice(11)?"翌日 ":"")+plan.finish+" 結束" : "此時段無合適站點，請調整時間";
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
  const head=guide?dayName(at)+" 出發 · 步行 "+plan.walking+" 分":summary;
  return `<details data-plan="${key}" ${guide||key===planState.expanded?"open":""}>
    <summary>${head}${skipped.length?`<span class="plan-warn"> · 略過 ${skipped.length} 站</span>`:""}</summary>
    ${plan.all?"<p>全部景點，含休息站點，僅供查閱。</p>":""}
    ${rows.length?`<p class="itinerary-tip">${guide?"點站名切換走讀站點，原本的播放會停止。":plan.all?"點站名從該站開始。":"點站名從該站開始。臨時店休可按「略過」重排。"}</p>`:""}
    ${itinerary}${left?'<h4>這次略過</h4>'+left:""}</details>`;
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
  setText("cmdStage-arrived","3. 本站收尾");
  setText("rightFrontAlert","本站收尾");
  setText("stageDoneLabel","聽收尾");
  renderStoryHeading(s);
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
  if (currentViewId!=="view-routes" || currentArea!=="kaga" || planState.at || inlineEditEnabled ||
      $("storyDialog")?.open || $("accessDialog")?.open || document.activeElement?.closest?.("#plannerControls")) return;
  if ($("planTime")?.value!==japanNow()) renderRoutesScreen();
}
window.addEventListener("focus",refreshOpenPlans);
if (typeof window.setInterval==="function") window.setInterval(refreshOpenPlans,15000);
