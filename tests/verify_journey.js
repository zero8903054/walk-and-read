// Drive the exported application. Use a fixed JST clock, local storage and controlled speech/media events.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2] || "WalkRead.html", "utf8");
const errors = [];
const tick = (ms=3) => new Promise(resolve=>setTimeout(resolve,ms));
const clean = text => text.replace(/[＊\s]/g,"");

async function boot(saved={}, time="2027-01-10T02:00:00Z") {
  const spoken=[], media=[], vc=new VirtualConsole();
  for (const type of ["error","jsdomError"]) vc.on(type,e=>errors.push(String(e)));
  const {window:w}=new JSDOM(html,{url:"https://walk.test/",runScripts:"dangerously",virtualConsole:vc,
    beforeParse(win) {
      win.scrollTo=()=>{};
      win.Date.now=()=>Date.parse(time);
      win.localStorage.setItem("lw_palette_v1",JSON.stringify("day"));
      for (const [key,value] of Object.entries(saved)) win.localStorage.setItem(key,value);
      win.SpeechSynthesisUtterance=class { constructor(text) {this.text=text;} };
      win.speechSynthesis={getVoices:()=>[],cancel(){},speak:u=>spoken.push(u)};
      win.Audio=class {
        constructor(src) { this.src=src; media.push(this); }
        play() { this.playing=true; return Promise.resolve(); }
        pause() { this.playing=false; }
      };
    }});
  await new Promise(resolve=>w.addEventListener("load",resolve,{once:true}));
  await tick(12);
  const get=src=>w.eval(src), $=id=>w.document.getElementById(id);
  const click=id=>$(id).click(), text=id=>$(id).textContent;
  const select=sel=>w.document.querySelector(sel);
  const join=code=>{ w.goToHomeScreen(); click("joinStation"); $("stationInput").value=code; click("stationSubmit"); };
  const snapshot=()=>({...w.localStorage});
  get("APP_CONFIG.voice.sentencePauseMs=0");
  const play=async()=>{
    const first=spoken.length;
    click("walkStartBtn");
    for (let step=0;step<160 && get("walkTrack");step++) {
      assert.ok(spoken.length>first, "missing first sentence");
      spoken.at(-1).onend();
      await tick();
    }
    assert.equal(get("walkTrack"),null);
    assert.equal(get("curStage"),"arrived");
    return clean(spoken.slice(first).map(u=>u.text).join(""));
  };
  assert.deepEqual(errors,[]);
  return {w,$,get,click,text,select,spoken,media,join,snapshot,play};
}

async function persistence() {
  let saved,manual,rows;
  const a=await boot();
  try {
    a.click("homeCardTitle-kaga"); a.click("tripDone");
    a.click("routeCardTitle-station_back");
    assert.equal(a.text("statStopIdx"),"1/7");
    assert.equal(a.get("lsGet(lastStopKey()).number"),1);
    for (let i=0;i<3;i++) {
      await a.play();
      a.click("walkArrivedNextBtn");
    }
    assert.equal(a.w.activeStationCode(),"106");
    a.click("tabBtn-discuss");
    assert.match(a.text("pubStopName"),/第 4 站.*中央公園/);
    saved=a.snapshot();
    a.w.goToRoutesScreen();
    a.click("tripSettings"); a.w.changeDeparture("2027-01-08T10:55");
    a.click("startPointBtn-matsugaoka");
    a.$("departExtras").open=true;
    a.$("planMeal").value="station_back-8";
    a.$("planMeal").dispatchEvent(new a.w.Event("change"));
    a.click("tripDone");
    a.select('[data-plan="station_back"] [onclick*="adjustPlanStop"][onclick*=",8)"]').click();
    a.click("routeCardTitle-station_back");
    a.click("btnNextStop");
    assert.equal(a.get("activePlan.meal"),"station_back-8");
    assert.ok(a.get("activePlan.skipped.some(r=>r.manual && r.stop.id===8)"));
    rows=a.get("activePlan.rows.map(r=>r.stop.id+'@'+r.eta).join()");
    manual=a.snapshot();
  } finally { a.w.close(); }

  const b=await boot(saved,"2027-01-12T02:00:00Z");
  try {
    b.select("#resumeRow button").click();
    assert.equal(b.w.activeStationCode(),"106");
    assert.equal(b.text("statStopIdx"),"4/7");
    assert.equal(b.get("questStops.map(s=>s.id).join()"),"0,2,1,5,7,6,9");
    assert.equal(b.get("activePlan.heardThrough"),2);
    assert.equal(b.get("storyScript(questStops[3]).before"),
      b.get("kagaRoutesConfig.station_back.stops.slice(3,6).map(s=>s.pastDesc).join('')"));
    assert.match(b.text("walkBookTag"),/原行程 2027-01-10/);
    assert.match(b.text("walkPlan"),/今天出發請點/);
    assert.equal(b.spoken.length,0);
    await b.play();
    b.w.jumpStop(1);
    await b.play();
    b.w.jumpStop(4);
    assert.equal(b.get("storyScript(questStops[4]).before"),"");
    b.w.goToHomeScreen();
    b.w.resumeSavedStop();
    assert.equal(b.get("activePlan.heardThrough"),6);
    assert.equal(b.get("storyScript(questStops[4]).before"),"");
  } finally { b.w.close(); }

  const c=await boot(manual);
  try {
    c.select("#resumeRow button").click();
    assert.equal(c.get("currentKagaStartKey"),"matsugaoka");
    assert.equal(c.get("activePlan.rows.map(r=>r.stop.id+'@'+r.eta).join()"),rows);
    assert.equal(c.get("activePlan.meal"),"station_back-8");
    assert.equal(c.get("planState.meal"),"");
    assert.ok(c.get("activePlan.skipped.some(r=>r.manual && r.stop.id===8)"));
    c.w.goToHomeScreen();
    c.get("const stale=lsGet(lastStopKey()); stale.itinerary.order.pop(); lsSet(lastStopKey(),stale)");
    c.w.resumeSavedStop();
    assert.match(c.text("joinMessage"),/行程已變更/);
    assert.equal(c.get("currentViewId"),"view-home");
  } finally { c.w.close(); }
  console.log("JOURNEY_RESUME_OK Sunday 4/7, cross-day, rewind, changed route, meal, manual skip, both origins");
}

async function endings() {
  const {w,$,get,click,text,spoken,media,join}=await boot();
  try {
    join("702");
    const book=w.storyAtStop();
    click("tabBtn-discuss");
    click("btnLeavePub");
    assert.ok($("finishDialog").open && $("victoryModal").classList.contains("hidden"));
    assert.ok(text("finishStory").endsWith(book.question));
    assert.ok(text("finishStory").includes(book.body));
    assert.ok(text("finishStory").includes(get("storyScript(questStops[curStopIdx]).before")));
    w.dismissReader("finishDialog");
    click("tabBtn-walk");
    click("btnNextStop");
    assert.ok($("finishDialog").open);
    assert.equal(w.activeStationCode(),"702");
    click("finishReading");
    assert.ok(!$("finishDialog").open && !$("victoryModal").classList.contains("hidden"));
    assert.ok(text("victoryStatsBox").includes(book.question));
    w.closeVictoryCard();
    w.goToHomeScreen();
    assert.ok($("resumeRow").classList.contains("hidden"));

    for (const fail of [false,true]) {
      join("702");
      const start=spoken.length;
      const expected=get("kagaRoutesConfig.katayamazu.stops.slice(0,-1).map(s=>s.pastDesc).join('')");
      const intro=get("questStops[curStopIdx].intro");
      get("questStops[curStopIdx].customAudioUrl='mock-intro'");
      const count=media.filter(t=>t.src==="mock-intro").length;
      click("walkStartBtn");
      assert.equal(media.filter(t=>t.src==="mock-intro").length,count);
      for (let n=0;n<60 && !get("walkTrack.audio");n++) {
        spoken.at(-1).onend();
        await tick();
      }
      const mp3=get("walkTrack.audio");
      assert.ok(mp3?.playing && mp3.src==="mock-intro");
      assert.equal(clean(spoken.slice(start).map(s=>s.text).join("")),clean(expected));
      if (fail) {
        mp3.onerror();
        assert.equal(spoken.at(-1).text,w.createTrack(intro).lines[0]);
        assert.ok($("walkNarrationBox").classList.contains("story-live"));
      } else {
        mp3.onended();
        assert.equal(get("curStage"),"arrived");
        assert.equal(get("activePlan.heardThrough"),get("questStops.length-2"));
        assert.ok(!get("activePlan.finalHeard"));
        click("walkArrivedNextBtn");
        assert.ok($("finishDialog").open && !get("isPlaying"));
        w.dismissReader("finishDialog");
        click("walkPlayBtn");
        assert.ok(get("isPlaying"));
      }
    }
    console.log("JOURNEY_END_OK last-stop join, early finish, text, pause, audio recording and fallback");
  } finally { w.close(); }
}

async function routes() {
  const {w,get,click,play,text,$}=await boot();
  try {
    click("homeCardTitle-kaga"); click("tripDone");
    let shortened=0, stops=0, trips=0;
    for (const [key,book] of Object.entries(w.WALK_PACK.data["data/kaga-stories.json"])) {
      const full=w.buildPlan(key,"2027-01-08T10:00",true);
      for (const date of ["2026-12-31","2027-01-01","2027-01-08","2027-01-10","2027-04-12","2027-05-04"]) {
        for (let hour=0;hour<24;hour++) {
          const plan=w.buildPlan(key,date+"T"+String(hour).padStart(2,"0")+":15",false);
          const last=plan.rows.at(-1)?.stop;
          if (!last || last.id===full.rows.at(-1).stop.id) continue;
          const direction=w.onward(plan,plan.rows.length-1);
          assert.notEqual(direction,get("kagaRoutesConfig."+key+".finish"));
          if (key!=="station_front") assert.ok(direction.includes(w.shortStopName(last)),direction);
          shortened++;
        }
      }
      assert.ok(w.switchKagaRoute(key,true));
      w.startQuestFrom(0);
      let said="";
      for (const [index,{stop}] of full.rows.entries()) {
        assert.equal(get("curStopIdx"),index);
        const actual=await play();
        const last=index===full.rows.length-1;
        const expected=stop.intro+stop.arrival+(last?book.body+book.question:stop.question);
        assert.equal(actual,clean(expected),key+" station "+stop.id);
        if (last) {
          click("tabBtn-discuss");
          assert.ok(text("pubQuestionText").endsWith(book.question));
          click("tabBtn-walk");
        }
        said+=actual;
        stops++;
        click("walkArrivedNextBtn");
      }
      assert.equal(said.split(clean(book.body)).length,2);
      assert.ok(said.endsWith(clean(book.question)));
      assert.ok(!$("victoryModal").classList.contains("hidden"));
      assert.ok(text("victoryStatsBox").includes(book.question));
      w.closeVictoryCard();
      trips++;
    }
    assert.ok(shortened>0);
    // Finish by the lake after the science museum closes. Check the real spoken transition.
    w.changeDeparture("2027-01-10T17:15");
    assert.ok(w.switchKagaRoute("katayamazu",false));
    w.startQuestFrom(get("questStops.length-1"));
    assert.equal(get("questStops[curStopIdx].id"),0);
    assert.doesNotMatch(text("walkDirection"),/科學館|科学館/);
    const end=w.storyAtStop();
    const last=await play();
    assert.ok(last.endsWith(clean(end.scenes["1"].recap+end.body+end.question)));
    assert.equal(last.split(clean(end.body)).length,2);
    click("walkArrivedNextBtn");
    assert.ok(!$("victoryModal").classList.contains("hidden"));
    w.closeVictoryCard();
    w.switchKagaStationStart("matsugaoka");
    const back=w.buildPlan("station_back","2027-01-08T11:00",true).rows;
    const before=back.slice(0,back.findIndex(r=>r.stop.id===8));
    assert.ok(before.some(r=>r.stop.arrival.includes("紙條")));
    assert.ok(before.some(r=>r.stop.pastDesc.includes("紙條")));
    const lake=w.buildPlan("katayamazu","2027-01-08T10:00",true);
    lake.rows=lake.rows.filter(r=>r.stop.id!==4);
    assert.doesNotMatch(w.onward(lake,lake.rows.findIndex(r=>r.stop.id===3)),/回到陸地/);
    console.log("JOURNEY_STORIES_OK",trips,"spoken journeys,",stops,"stops,",shortened,"shortened return directions");
  } finally { w.close(); }
}
(async()=>{
  await persistence();
  await endings();
  await routes();
  assert.deepEqual(errors,[]);
})().catch(e=>{ console.error(e,errors); process.exitCode=1; });
