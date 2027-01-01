// Verify the actual single-file export with DOM events, controlled audio and no network.
// Requires jsdom 27.4 (development only).
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const input = process.argv[2] || path.resolve(__dirname, "../WalkRead.html");
const html = fs.readFileSync(input, "utf8");
assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"/);
const errors = [];
const base = "https://example.test/walk-and-read/";
const tick = () => new Promise(resolve => setTimeout(resolve, 12));

async function boot(url, saved = {}) {
  const spoken = [], media = [];
  const vc = new VirtualConsole();
  for (const kind of ["jsdomError", "error"]) vc.on(kind, (...err) => errors.push(err.map(String).join(" ").slice(0, 300)));
  const { window: w } = new JSDOM(html, { url, runScripts: "dangerously", virtualConsole: vc,
    beforeParse(window) {
      window.scrollTo = () => {};
      window.speechSynthesis = { speak: utterance => spoken.push(utterance), cancel() {}, getVoices: () => [] };
      window.SpeechSynthesisUtterance = class { constructor(s) { this.text = s; } };
      window.Audio = class {
        constructor(src) { Object.assign(this, {src, duration: 90, currentTime: 0, plays: 0}); media.push(this); }
        play() { this.paused = false; this.plays++; return Promise.resolve(); }
        pause() { this.paused = true; }
      };
      for (const [key, value] of Object.entries(saved)) window.localStorage.setItem(key, value);
    }
  });
  await new Promise(resolve => w.addEventListener("load", resolve, {once: true}));
  await tick();
  assert.deepEqual(errors, []);
  const select = sel => w.document.querySelector(sel);
  const byId = id => w.document.getElementById(id);
  const click = id => byId(id).click();
  const visible = id => !byId(id).closest(".hidden");
  const txt = id => byId(id).textContent;
  assert.equal(w.document.querySelectorAll("[id]").length, new Set([...w.document.querySelectorAll("[id]")].map(el => el.id)).size);
  assert.equal(Object.keys(w.WALK_PACK.icons).length, 103);
  assert.equal(w.document.querySelectorAll("img:not([src^='data:image/'])").length, 0);
  assert.ok(select("#homeJapanMapSlot svg"));
  const linkedStyles = fs.readFileSync(path.join(__dirname,"../web/index.html"),"utf8").match(/<link rel="stylesheet"/g);
  assert.equal(w.document.styleSheets.length, linkedStyles.length);
  assert.ok([...w.document.styleSheets].every(s=>s.cssRules.length));
  return {w, select, byId, click, visible, txt, spoken, media};
}

async function testCodes() {
  const {w, select, byId, click, visible, txt, spoken} = await boot(base + "?admin=example&test=123");
  try {
    assert.ok(visible("view-home") && !visible("resumeRow"));
    click("joinStation");
    byId("stationInput").value = "999";
    click("stationSubmit");
    assert.match(txt("joinMessage"), /找不到/);
    assert.ok(visible("view-home"));
    byId("stationInput").value = "００２";
    byId("stationInput").dispatchEvent(new w.KeyboardEvent("keydown", {key:"Enter",bubbles:true}));
    assert.ok(visible("view-walk") && !visible("stationSheet"));
    assert.match(txt("walkWindowTag"), /舊東北澤3號/);
    click("stationShare");
    assert.equal(txt("stationDigits"), "002");
    assert.equal(w.stationLink("002"), base + "#walk=002");
    assert.equal(byId("stationCopyValue").value, "002"); // never share a preview viewer URL
    click("copyStation");
    await tick();
    assert.ok(visible("stationCopyValue")); // no Clipboard API in this environment
    select("#stationSheet [data-sheet-close]").click();
    const expected = ["lm0","kaga_home_a","kaga_home_b","kaga_home_a","kaga_home_b","kaga_yamanaka_yu",
      "kaga_kosoyu","glass_onsen","kaga_kitamaebune","kaga_hyakumeizan"];
    const counts = [5,10,10,11,11,7,6,5,5,6];
    let visited = 0;
    for (const [prefix, count] of counts.entries()) {
      for (let i = 1; i <= count; i++) {
        const code = String(prefix) + String(i).padStart(2, "0");
        w.goToHomeScreen();
        click("joinStation");
        byId("stationInput").value = code;
        click("stationSubmit");
        assert.equal(w.activeStationCode(),code);
        const pos = Number(byId("questStopSelect").value);
        assert.equal(txt("statStopIdx"), (pos+1) + "/" + count);
        assert.equal(w.eval("questStops[curStopIdx].id"),i-1);
        if (!prefix) assert.equal(pos,i-1);
        assert.ok(visible("walkOrientationCard") && visible("walkReadyCtaWrap"));
        assert.ok(!visible("walkActiveControls") && !visible("miniPlayer"));
        assert.ok(txt("walkWindowTag").length > 0 && txt("walkDirection").length > 0);
        const stop=w.eval("questStops[curStopIdx]"),route=w.eval('currentArea==="kaga"?currentKagaRoute:"shimokita"');
        const key=w.WALK_PACK.data["data/icons.json"].placeIcons[route]?.[stop.id] || stop.lmKey;
        assert.ok(w.WALK_PACK.icons[key],"Missing illustration for station "+code);
        assert.equal(byId("walkHeroIcon").src,w.WALK_PACK.icons[key]);
        if (prefix===7 && i===5) assert.equal(key,"kaga_ukimido");
        if (i === 1) assert.equal(byId("walkHeroIcon").src,w.WALK_PACK.icons[expected[prefix]]);
        if (prefix >= 1 && prefix <= 4) assert.match(txt("headerStartPill"),prefix%2 ? /白山台/ : /松が丘/);
        visited++;
      }
    }
    assert.equal(visited, 76);
    const custom = [...w.WALK_PACK.data["data/shimokitazawa.json"].stops].reverse();
    custom[3] = {...custom[3], title:"我改過的站名"};
    w.localStorage.setItem("lw_custom_stops_v3_shimokita", JSON.stringify(custom));
    w.goToHomeScreen();
    click("joinStation"); byId("stationInput").value = "002"; click("stationSubmit");
    assert.equal(txt("walkWindowTag"),"我改過的站名");
    assert.equal(byId("questStopSelect").value,"3");
    assert.equal(w.activeStationCode(),"002");
    custom.splice(3,1);
    w.localStorage.setItem("lw_custom_stops_v3_shimokita", JSON.stringify(custom));
    w.goToHomeScreen();
    click("joinStation"); byId("stationInput").value = "002"; click("stationSubmit");
    assert.ok(visible("view-home") && visible("stationEntry"));
    assert.match(txt("joinMessage"),/移除/);
    assert.equal(spoken.length, 0);
    assert.deepEqual(errors, []);
    console.log("JOIN_OK 76 station codes, 8 routes, 2 origins, invalid and full-width input, safe link");
  } finally { w.close(); }
}

async function testNarration() {
  const {w, select, byId, click, visible, txt, spoken, media} = await boot(base + "#walk=002");
  try {
    assert.equal(w.activeStationCode(),"002");
    assert.equal(w.location.hash,"");
    const s = w.WALK_PACK.data["data/shimokitazawa.json"].stops[1];
    s.intro = "第一句。第二句。第三句。";
    s.arrival = "到站。";
    s.bgmUrl = "mock-bg";
    w.WALK_PACK.data["data/config.json"].voice.sentencePauseMs = 0;
    click("walkStartBtn");
    assert.equal(spoken.at(-1).text,"第一句。");
    const bg = media.at(-1);
    bg.currentTime = 8;
    spoken.at(-1).onend();
    await tick();
    const second = spoken.at(-1);
    assert.equal(second.text,"第二句。");
    click("walkCompactDirBar");
    assert.ok(visible("walkOrientationCard") && visible("walkActiveControls"));
    click("tabBtn-map");
    assert.ok(visible("miniPlayer") && !bg.paused);
    select("#dqMapPins").children[3].click();
    assert.equal(w.activeStationCode(),"002");
    assert.match(txt("dqMapDetailBox"),/一番街/);
    assert.match(txt("miniTitle"),/平交道/);
    assert.match(byId("googleMapIframe").src,/maps.google.com/);
    click("miniPlay");
    assert.ok(bg.paused);
    assert.match(txt("miniStatus"),/已暫停/);
    click("tabBtn-guide");
    click("miniPlay");
    assert.equal(bg.currentTime,8);
    assert.ok(!bg.paused);
    assert.equal(spoken.at(-1).text,"第二句。");
    const resumed = spoken.at(-1);
    second.onerror(); second.onend(); // stale callbacks after cancellation
    await tick();
    assert.equal(spoken.at(-1),resumed);
    click("tabBtn-walk");
    assert.ok(!visible("miniPlayer"));
    assert.match(txt("walkProgressLabel"),/2 \/ 3/);
    click("tabBtn-discuss");
    assert.ok(bg.paused);
    click("tabBtn-walk"); click("walkPlayBtn");
    assert.equal(spoken.at(-1).text,"第二句。");
    spoken.at(-1).onend(); await tick();
    assert.equal(spoken.at(-1).text,"第三句。");
    spoken.at(-1).onend(); await tick();
    assert.equal(spoken.at(-1).text,"到站。");
    assert.ok(visible("rightFrontAlert") && bg.paused);
    spoken.at(-1).onend(); await tick();
    assert.equal(txt("dqDialogText"),"到站。");
    click("walkArrivedNextBtn");
    assert.equal(w.activeStationCode(),"003");
    w.WALK_PACK.data["data/shimokitazawa.json"].stops[2].customAudioUrl = "mock-voice";
    click("walkStartBtn");
    const voice = media.at(-1);
    assert.equal(voice.src,"mock-voice");
    voice.currentTime = 37.25;
    voice.ontimeupdate();
    assert.match(txt("walkProgressLabel"),/0:37/);
    const oldEnd = voice.onended;
    click("walkPlayBtn");
    assert.ok(voice.paused);
    click("walkPlayBtn");
    assert.equal(voice.plays,2);
    assert.equal(voice.currentTime,37.25);
    oldEnd();
    assert.ok(!visible("rightFrontAlert"));
    click("tabBtn-map");
    select("#dqMapPins").children[3].click();
    select("#dqMapDetailBox [role=button]").click();
    assert.ok(voice.paused && visible("walkOrientationCard"));
    assert.equal(w.activeStationCode(),"004");
    click("btnPrevStop"); click("walkStartBtn");
    const failed = media.at(-1);
    failed.onerror();
    assert.match(txt("customAudioStatusBadge"),/系統/);
    assert.ok(!visible("rightFrontAlert"));
    spoken.at(-1).onerror();
    assert.match(txt("walkProgressLabel"),/字幕/);
    click("walkPlayBtn"); click("walkPlayBtn");
    click("btnNextStop");
    assert.equal(w.activeStationCode(),"004");
    assert.deepEqual(errors, []);
    console.log("PLAYER_OK sentence, MP3, BGM, map, guide, discussion, callbacks, captions, arrival, station change");
  } finally { w.close(); }
}

async function testResume() {
  const app = await boot(base + "#walk=203");
  let saved;
  try {
    app.click("walkStartBtn");
    app.click("btnBackHierarchy"); app.click("btnBackHierarchy");
    assert.ok(app.visible("resumeRow"));
    assert.match(app.txt("resumeRoute"),/後站.*松が丘/);
    assert.match(app.txt("resumeTitle"),/工作室/);
    saved = {...app.w.localStorage};
  } finally { app.w.close(); }
  const local = await boot(base, saved);
  try {
    local.select("#resumeRow button").click();
    assert.equal(local.w.activeStationCode(), "203");
    assert.ok(local.visible("walkOrientationCard"));
    assert.equal(local.spoken.length,0);
    local.w.goToHomeScreen();
    local.select("#resumeRow button:last-child").click();
    assert.ok(!local.visible("resumeRow"));
  } finally {local.w.close();}
  const file = await boot("file:///WalkRead.html#walk=409");
  try {
    assert.equal(file.w.activeStationCode(), "409");
    file.click("stationShare");
    assert.equal(file.byId("stationCopyValue").value,"409");
    assert.equal(file.txt("copyStation"),"複製站號");
    assert.deepEqual(errors, []);
    console.log("RESUME_OK stored station, reload, clear, local file with storage unavailable");
  } finally {file.w.close();}
}

async function testPlanner() {
  const {w,byId,click,select,visible,txt}=await boot(base);
  try {
    const at="2027-01-08T11:00";
    const setDate=v=>{
      [byId("planDate").value,byId("planTime").value]=v.split("T");
      byId("planTime").dispatchEvent(new w.Event("change",{bubbles:true}));
    };
    const back=()=>w.buildPlan("station_back");
    const front=()=>w.buildPlan("station_front");
    const ids=p=>Array.from(p.rows,r=>r.stop.id);
    const find=(p,id)=>p.rows.find(r=>r.stop.id===id);
    const reason=(p,id)=>p.skipped.find(r=>r.stop.id===id)?.reason;
    const check=(s,ymd,stay=5)=>w.availability(s,new w.Date(ymd+":00Z"),stay);
    w.Date.now=()=>Date.parse("2026-12-31T03:15:00Z");
    w.enterAreaRoutes("kaga");
    assert.equal(byId("planDate").value+"T"+byId("planTime").value,"2026-12-31T12:15");
    assert.match(reason(back(),8),/公告/);
    assert.match(reason(front(),6),/公告/);
    assert.match(reason(front(),7),/結束/);
    assert.match(reason(front(),10),/年末/);
    assert.equal(find(front(),4).last,"15:00");
    assert.ok(find(w.buildPlan("yamanaka"),6));
    assert.equal(w.buildPlan("hashitate","2027-01-16T22:30").rows.length,0);
    setDate("2027-01-01T12:00");
    assert.match(reason(front(),8),/公告/);
    assert.match(reason(back(),8),/待確認/);
    setDate(at);
    assert.ok(find(back(),8));
    const shop=find(back(),8).stop;
    assert.equal(check(shop,"2027-01-08T11:00",30).reason,undefined);
    assert.equal(check(shop,"2027-01-08T16:30",30).reason,undefined);
    assert.match(check(shop,"2027-01-08T16:31",30).reason,/不足/);
    assert.match(check(shop,"2027-01-08T17:00",30).reason,/結束/);
    assert.match(check(shop,"2027-01-10T12:00").reason,/週日/);
    assert.match(check(shop,"2027-01-11T12:00").reason,/週一/);
    const meals=w.buildPlan("station_back",at,true);
    assert.ok(!check(find(meals,7).stop,"2027-01-08T23:59").reason);
    assert.match(check(find(meals,6).stop,"2027-01-08T15:00").reason,/午休/);
    const museum=find(w.buildPlan("station_front",at,true),10).stop;
    assert.match(check(museum,"2027-01-12T11:00").reason,/公休/);
    assert.ok(!check(museum,"2027-02-23T11:00").reason);
    assert.match(check(museum,"2027-02-23T17:31").reason,/最後/);
    assert.ok(find(w.buildPlan("station_back","2027-01-08T10:55"),8));
    assert.match(reason(w.buildPlan("station_back","2027-01-08T16:25"),8),/不足/);
    assert.deepEqual(ids(meals),[0,2,1,3,4,8,5,7,6,9]);
    assert.deepEqual(ids(w.buildPlan("station_front",at,true)),[0,9,5,2,7,6,8,4,10,1,3]);
    const time=front().elapsed;
    byId("departExtras").open=true;
    byId("planMeal").value="station_front-5";
    byId("planMeal").dispatchEvent(new w.Event("change"));
    assert.ok(front().elapsed>time);
    click("startPointBtn-matsugaoka"); click("tripDone");
    assert.deepEqual(ids(w.buildPlan("station_back",at,true)),[0,3,4,8,5,1,2,7,6,9]);
    const detail='details[data-plan="station_back"]';
    select(detail+" summary").click();
    const before=back();
    select(detail+' [onclick*="adjustPlanStop"][onclick*=",8)"]').click();
    assert.ok(!find(back(),8));
    assert.match(reason(back(),8),/手動/);
    assert.equal(before.elapsed-back().elapsed,36);
    assert.ok(select(detail).open);
    select(detail+' [onclick*="adjustPlanStop"][onclick*=",8)"]').click();
    Array.from(w.document.querySelectorAll(detail+" .plan-item button")).find(b=>b.textContent.includes("ほおずき")).click();
    assert.equal(w.activeStationCode(),"209");
    assert.match(txt("walkPlan"),/山ん中/);
    assert.match(txt("walkDirection"),/中央公園/);
    assert.match(select("#walkPlan .plan-links a:last-of-type").href,/travelmode=walking/);
    w.openFeaturePage("guide");
    assert.match(txt("guidePlan"),/ほおずき/);
    w.goToRoutesScreen();
    setDate("2027-01-10T11:00");
    w.selectRouteAndOpenHub("station_back");
    assert.doesNotMatch(txt("questStopSelect"),/ほおずき/);
    assert.doesNotMatch(txt("walkDirection"),/ほおずき/);
    assert.match(txt("guidePlan"),/週日公休/);
    w.goToRoutesScreen();
    click("tripSettings"); byId("departExtras").open=true;
    click("planMode");
    assert.equal(ids(back()).length,10);
    click("planNow");
    assert.equal(byId("planDate").value+"T"+byId("planTime").value,"2026-12-31T12:15");
    w.Date.now=()=>Date.parse("2026-12-31T15:15:00Z");
    w.refreshOpenPlans();
    assert.equal(byId("planDate").value+"T"+byId("planTime").value,"2027-01-01T00:15");
    w.enterAreaRoutes("shimokita");
    assert.equal(visible("plannerControls"),false);
    w.enterAreaRoutes("kaga");
    for (const key of w.WALK_PACK.data["data/config.json"].kagaRouteKeys) {
      for (const day of ["2026-12-31","2027-01-01","2027-01-08","2027-01-10","2027-04-12","2027-05-04"]) {
        for(let hour=0;hour<24;hour++) {
          const stamp=day+"T"+String(hour).padStart(2,"0")+":15";
          const plan=w.buildPlan(key,stamp,false);
          for (const [i,r] of plan.rows.entries()) {
            assert(!r.reason && !isNaN(r.leg) && r.stop.nowDesc && r.stop.standPoint);
            const next=plan.rows[i+1];
            if(next) assert(w.onward(plan,i).includes(w.shortStopName(next.stop)));
          }
          assert.equal(plan.elapsed,plan.rows.reduce((t,r)=>t+r.leg+r.stay,0));
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log("PLANNER_OK JST, special dates, meals, last entry, skipped detours, manual overrides, origins, 1008 route/time combinations");
  } finally { w.close(); }
}


(async () => {
  await testPlanner();
  await testCodes();
  await testNarration();
  await testResume();
})().catch(e => {
  console.error(String(e.stack).slice(0, 1100),errors.slice(0,5)); process.exitCode = 1;
});
