const traveler = (() => {
  let ready=false, draft, preview, lastStop="", lastDate="";
  const log=travelLog, stage=travelStage, gps=travelerGPS;
  const open=()=>$("travelerDialog").hasAttribute("open");
  function message(id,text="") {
    $(id).textContent=text;
    $(id).hidden=!text;
  }
  function scene() {
    if(!ready) return;
    const editing=open(), walk=currentViewId==="view-walk", home=currentViewId==="view-home";
    const profile=editing ? {...draft,gear:{...draft.gear,...preview}} : log.read();
    const canvas=editing ? $("trScene") : walk ? $("trWalkScene") : home ? $("trHomeScene") : null;
    // The animation has its own pause button, independent of narration and GPS.
    const motion=editing || home || walk;
    stage.show(canvas,profile,walk?log.route():"yamanaka",walk?questStops[curStopIdx]?.id:0,motion);
    document.querySelectorAll(".tr-motion").forEach(b=>{
      b.innerHTML=deckMark(stage.motion()?"play":"pause");
      b.setAttribute("aria-label",stage.motion()?"播放角色動畫":"暫停角色動畫");
    });
  }
  function sync(notice="") {
    if(!ready) return;
    gps.check();
    const s=log.read(), now=log.current(s), n=log.level(s.meters), xp=s.meters%1000;
    const left="再走 "+log.label(1000-xp)+" 升級";
    const date=s.date, key=now?.id;
    if(lastStop!==key || lastDate!==date) { lastStop=key;lastDate=date;message("trNotice"); }
    for (const prefix of ["trHome","trWalk","trSheet"]) {
      $(prefix+"Level").textContent="Lv."+n;
      $(prefix+"Bar").style.width=xp/10+"%";
      $(prefix+"Exp").textContent=prefix==="trSheet"?xp+" / 1,000 m　·　"+left+"至 Lv."+(n+1):left;
    }
    $("trName").textContent=s.name || "旅人";
    $("trWalkName").textContent=s.name || "取旅人 ID";
    $("trEdit").textContent=s.name?"換裝・編輯 ›":"編輯個人資訊 ›";
    $("trHomeCount").textContent=log.label(s.meters)+" · "+s.owned.length+" 件收藏";
    $("trKM").textContent="累積 "+log.label(s.meters);
    $("trStamps").textContent="打卡 "+s.visits+" 次";
    $("trBag").textContent="景點收藏 "+s.owned.length+" ›";
    $("trGear").textContent="景點收藏 "+s.owned.length+"/"+log.items.length;
    document.querySelectorAll(".tr-warning").forEach(el=>el.hidden=!log.temporary());
    if(now) {
      const real=log.route()==="yamanaka" && travelerArt.places.some(p=>p.id===questStops[curStopIdx]?.id);
      $("trScenery").textContent=log.regions[log.route()]+(real?" · 散步":" · 示意街景");
      $("trStamp").disabled=now.done;
      setHtml("trStamp",now.done?ico("e_check")+" 今日已打卡":"到站打卡");
      const hint=now.done ? (curStopIdx<questStops.length-1?"抵達下一站後，切換站點再打卡。":"這一站已蓋章，明天可以再來走。")
        : now.measured ? "已用 GPS 計程，打卡只蓋章。"
        : now.add ? "打卡可累積約 "+log.label(now.add)+"。"
        : "先在這站打卡，走到下一站再累積里程。";
      $("trHint").textContent=hint+(now.prize?"可獲得"+now.prize.name+"。":"");
    }
    if(notice) message("trNotice",notice);
    scene();
  }
  function tabs(bag) {
    $("trForm").classList.toggle("tr-fitting",bag);
    $("trRoles").hidden=bag;
    $("trCollection").hidden=!bag;
    $("trChoose").setAttribute("aria-pressed",String(!bag));
    $("trGear").setAttribute("aria-pressed",String(bag));
    if(!bag) preview={};
    refresh();
  }
  function refresh() {
    $("trRoleName").textContent=log.role(draft.role).title;
    for (const button of $("trRoles").children) button.setAttribute("aria-pressed",String(button.dataset.id===draft.role));
    const test=log.item(Object.values(preview)[0]);
    $("trTry").textContent=test?"試戴「"+test.name+"」 · 到"+test.place+"打卡後可保存。":
      "點選穿戴，再點一次卸下。未收集的裝飾可試戴。";
    for(const b of $("trItems").querySelectorAll("button")) {
      const it=log.item(b.dataset.id), locked=!draft.owned.includes(it.id);
      const active=(preview[it.slot] || draft.gear[it.slot])===it.id;
      b.setAttribute("aria-pressed",String(active));
      b.querySelector("em").textContent=locked?(active?"試戴中":"試戴"):(active?"已穿戴":"穿戴");
    }
    scene();
  }
  function choices() {
    const pairs=travelerArt.crew.filter(r=>r.id.endsWith("_f")).concat(travelerArt.crew.filter(r=>r.id.endsWith("_m")));
    if (!$("trRoles").children.length) for(const r of pairs) {
      const b=document.createElement("button");
      b.type="button";b.title=r.title;b.dataset.id=r.id;b.setAttribute("aria-label",r.title);
      b.innerHTML='<canvas width="128" height="128" data-portrait="'+r.id+'"></canvas>';
      b.onclick=()=>{draft.role=r.id;refresh();};
      $("trRoles").appendChild(b);
    }
    $("trItems").replaceChildren();
    const current=log.route();
    const rank=i=>draft.owned.includes(i.id)?0:currentViewId==="view-walk" && i.route===current?1:2;
    for(const it of log.items.slice().sort((a,b)=>rank(a)-rank(b))) {
      const b=document.createElement("button"), locked=!draft.owned.includes(it.id);
      b.type="button";b.dataset.id=it.id;
      b.innerHTML='<img class="always-color" alt=""><span><strong></strong><small></small></span><em></em>';
      b.querySelector("img").src=it.slot==="pin" ? sfcLandmarkUrls[it.icon] : sfcUiUrls["gift_"+it.slot];
      b.querySelector("strong").textContent=it.name;
      b.querySelector("small").textContent=it.place;
      b.onclick=()=>{
        const active=preview[it.slot]===it.id;
        preview={};
        if(locked) { if(!active) preview[it.slot]=it.id; }
        else if(draft.gear[it.slot]===it.id) delete draft.gear[it.slot];
        else draft.gear[it.slot]=it.id;
        refresh();
      };
      $("trItems").appendChild(b);
    }
  }
  function edit(bag=false) {
    draft=log.read();preview={};
    $("trID").value=draft.name;
    $("trID").removeAttribute("aria-invalid");
    message("trErr");
    $("trSave").textContent=draft.name?"儲存變更":"建立旅人";
    showReader("travelerDialog");
    sync(); choices(); tabs(bag);
  }
  function close() {dismissReader("travelerDialog");scene();}
  function save(e) {
    e.preventDefault();
    const name=log.nameOf($("trID").value);
    if (!log.valid(name)) {
      message("trErr","請用文字或數字開頭，輸入 1～12 字的旅人 ID。");
      $("trID").setAttribute("aria-invalid","true");
      $("trID").focus(); $("trID").scrollIntoView?.({block:"center"}); return;
    }
    log.save(name,draft.role,draft.gear);
    close();sync();
  }
  function init() {
    if (ready || !$("trForm")?.addEventListener || !$("trForm")?.tagName || !document.querySelectorAll) return;
    log.init();
    stage.motion(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    for(const id of ["trProfile","trAvatar","trWalkProfile"]) $(id).onclick=()=>edit();
    $("trBag").onclick=()=>edit(true);
    $("trChoose").onclick=()=>tabs(false);
    $("trGear").onclick=()=>tabs(true);
    $("trCancel").onclick=close;
    $("trForm").addEventListener("submit",save);
    $("trID").oninput=()=>{message("trErr");$("trID").removeAttribute("aria-invalid");};
    $("travelerDialog").addEventListener("close",scene);
    $("trGPS").onclick=()=>{gps.toggle(sync);scene();};
    $("trStamp").onclick=()=>sync(log.checkIn());
    for(const b of document.querySelectorAll(".tr-motion")) b.onclick=()=>{stage.motion(!stage.motion());scene();};
    document.addEventListener("visibilitychange",()=>sync());
    window.addEventListener("pagehide",()=>{if(gps.active()) gps.stop("已停止 GPS 計程。");});
    window.addEventListener("pageshow",()=>sync());
    window.addEventListener("storage",e=>{if(e.key===log.key || !e.key) sync();});
    window.setInterval(()=>{if(!document.hidden && lastDate!==japanNow().slice(0,10)) sync();},30000);
    ready=true;
    sync();
  }
  return {init,sync,scene};
})();
