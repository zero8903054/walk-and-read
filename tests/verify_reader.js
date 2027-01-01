// Exercise the packaged web app without a network connection or audio hardware.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2] || path.join(__dirname,"../WalkRead.html"), "utf8");
const tick = () => new Promise(resolve=>setTimeout(resolve,10));

function weather(code, watts, time="12:00", date="2026-12-31") {
  return {current:{weather_code:code,temperature_2m:5.3,shortwave_radiation:watts,time:date+"T"+time},
    daily:{sunrise:[date+"T07:00"],sunset:[date+"T17:00"]}};
}
const result = data => ({ok:true,json:async()=>data});
async function run(check, {mode="",hash="",reply=async()=>result(weather(61,48)),storage=true}={}) {
  const errors = [], fetches = [], spoken = [];
  const vc = new VirtualConsole();
  for (const kind of ["jsdomError","error"]) vc.on(kind,e=>errors.push(e.message || String(e)));
  const dom = new JSDOM(html, {url:"https://walk.example/"+hash, runScripts:"dangerously",virtualConsole:vc,
    beforeParse(w) {
      w.Date.now = ()=>Date.parse("2026-12-31T03:01Z");
      w.scrollTo = ()=>{};
      w.fetch = (url,options)=>{fetches.push({url:new URL(url),options}); return reply(fetches.length);};
      w.speechSynthesis = {speak:u=>spoken.push(u),cancel(){},getVoices:()=>[]};
      w.SpeechSynthesisUtterance = class {constructor(text){this.text=text;}};
      if (mode) w.localStorage.setItem("lw_palette_v1",JSON.stringify(mode));
      if (!storage) Object.defineProperty(w,"localStorage",{get(){throw Error("Not available");}});
    }});
  const w = dom.window, d = w.document;
  const $ = id=>d.getElementById(id), click = id=>$(id).click();
  const choose = key=>d.querySelector('[data-palette-choice="'+key+'"]').click();
  try {
    await new Promise(resolve=>w.addEventListener("load",resolve,{once:true}));
    await tick();
    assert.deepEqual(errors,[]);
    await check({w,d,$,fetches,click,choose,spoken,root:d.documentElement});
    assert.deepEqual(errors,[]);
  } finally { w.close(); }
}

function luminance(hex) {
  const bytes = hex.replace("#","").replace(/^(.)(.)(.)$/,"$1$1$2$2$3$3").match(/../g);
  const c = bytes.map(b=>parseInt(b,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  return c[0]*.2126+c[1]*.7152+c[2]*.0722;
}
function contrast(w,root) {
  const style = w.getComputedStyle(root);
  const color = name => {
    const s = style.getPropertyValue("--"+name).trim();
    return s.startsWith("var(") ? color(s.slice(6,-1)) : luminance(s);
  };
  function verify(fg,bg) {
    const a=color(fg), b=color(bg);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    assert.ok(ratio>=4.5,root.dataset.palette+" "+fg+" / "+bg+" "+ratio);
  }
  verify("on-action","action");
  for (const bg of ["bg-card","bg-canvas","wash"]) {
    for (const fg of ["text-primary","text-secondary","text-muted","action","accent-mint","accent-sky","accent-gold","accent-rose","warning"]) verify(fg,bg);
  }
}

async function palettes({w,d,$,fetches,click,choose,root}) {
  assert.equal(fetches.length,1);
  const {url,options}=fetches[0];
  assert.equal(url.searchParams.get("latitude"),"36.32");
  assert.equal(url.searchParams.get("timezone"),"Asia/Tokyo");
  assert.equal(options.referrerPolicy,"no-referrer");
  assert.equal(options.credentials,"omit");
  assert.equal(root.dataset.palette,"rain");
  assert.match($("skyLabel").textContent,/加賀.*下雨.*5°C/);
  const region=w.WALK_PACK.data["data/config.json"].appearance.regions.kaga;
  const check=(time,code,watts)=>w.localSky("2026-12-31T"+time,region,weather(code,watts,time));
  for (const [code,watts,theme] of [[0,720,"sun"],[0,200,"day"],[1,90,"cloud"],[2,330,"cloud"],
    [45,80,"cloud"],[51,100,"rain"],[81,710,"rain"],[95,32,"rain"],[73,28,"snow"],[85,93,"snow"]]) {
    assert.equal(check("12:00",code,watts).theme,theme);
  }
  for (const [at,key] of [["05:50","night"],["06:55","dusk"],["16:30","dusk"],["17:36","night"]]) {
    assert.equal(check(at,71,0).theme,key);
  }
  const noData=w.localSky("2026-12-31T12:00",region);
  assert.ok(noData.estimated && noData.rise>390 && noData.rise<450 && noData.set>960 && noData.set<1050);
  assert.equal(w.localSky("2026-12-31T12:00",region,weather(65,5,"09:45")).description,"");
  click("skyControl");
  assert.ok($("paletteDialog").open);
  for(const key of ["sun","day","cloud","rain","snow","dusk","night"]) {
    choose(key);
    assert.equal(root.dataset.palette,key);
    assert.match($("skyLabel").textContent,/固定/);
    assert.equal(d.querySelector('[data-palette-choice][aria-pressed=true]').dataset.paletteChoice,key);
    assert.equal(JSON.parse(w.localStorage.getItem("lw_palette_v1")),key);
    contrast(w,root);
  }
  choose("auto");
  assert.equal(root.dataset.palette,"rain");
  assert.equal(fetches.length,1);
  d.querySelector("#paletteDialog .reader-done").click();
  assert.ok(!$("paletteDialog").open);
  w.enterAreaRoutes("kaga");
  w.changeDeparture("2027-01-15T23:00");
  assert.equal(root.dataset.palette,"rain");
  w.Date.now=()=>Date.parse("2026-12-31T11:00Z");
  await w.refreshSky();
  assert.equal(root.dataset.palette,"night");
  assert.equal(root.dataset.sky,"");
  assert.equal(fetches.length,2);
  for (const kind of ["rain","snow","cloud"]) {
    root.dataset.sky=kind;
    contrast(w,root);
  }
  console.log("PALETTE_OK JST, automatic, seven overrides, contrast, fallback, stale weather, independent planning clock");
}

async function actions({w,d,$,click,spoken,root,choose}) {
  click("beginHelp");
  assert.ok($("helpDialog").open);
  assert.match($("helpSteps").textContent,/不用站號/);
  d.querySelector("#helpDialog .reader-close").click();
  click("homeCardTitle-kaga");
  click("readerHelp");
  assert.match($("helpSteps").textContent,/日本時間/);
  d.querySelector("#helpDialog .reader-done").click();
  click("tripDone");
  click("readerHelp");
  assert.match($("helpSteps").textContent,/略過/);
  d.querySelector("#helpDialog .reader-done").click();
  click("routeCardTitle-station_back");
  click("headerStartPill");
  assert.ok($("originDialog").open);
  assert.equal(w.activeStationCode(),"101");
  d.querySelector("#originDialog .dq-btn").click();
  assert.ok(!$("originDialog").open);
  assert.equal(w.activeStationCode(),"101");
  click("headerStartPill");
  click("originConfirm");
  assert.equal(w.activeStationCode(),"201");
  click("soundBtn");
  assert.match($("walkStartBtn").textContent,/靜音/);
  click("topVoiceBtn");
  click("voiceUnmute");
  w.closeVoiceModal();
  click("walkStartBtn");
  const first=spoken.at(-1);
  click("skyControl"); choose("night"); w.dismissReader("paletteDialog");
  assert.equal(root.dataset.palette,"night");
  assert.equal(first,spoken.at(-1));
  assert.equal($("walkPlayLabel").textContent,"暫停");
  click("walkPlayBtn");
  assert.match($("walkHint").textContent,/接著聽/);
  for (const [page,words] of [["walk",/指引/],["map",/左右滑動/],["guide",/導讀/],["discuss",/瀏覽器/]]) {
    click("tabBtn-"+page); click("readerHelp");
    assert.match($("helpSteps").textContent,words);
    assert.equal($("tabBtn-"+page).getAttribute("aria-current"),"page");
    w.dismissReader("helpDialog");
  }
  assert.ok(!$("pubTextBox").classList.contains("hidden"));
  click("pubTabVoiceBtn");
  assert.match($("pubVoiceRoomDesc").textContent,/示範|不會開啟/);
  click("tabBtn-walk");
  w.jumpStop(w.eval("questStops.length-1"));
  assert.match($("walkArrivedNextBtn").textContent,/紀念書/);
  console.log("HELP_OK onboarding, origin choice, silent captions, contextual help, playback unaffected by theme");
}

(async()=>{
  await run(palettes);
  await run(actions);
  await run(async({root,fetches,choose})=>{
    assert.equal(root.dataset.palette,"snow");
    assert.equal(fetches.length,0);
    choose("auto");
    await tick();
    assert.equal(fetches[0].url.searchParams.get("longitude"),"139.67");
    assert.equal(root.dataset.palette,"rain");
  },{hash:"#walk=002",mode:"snow"});
  await run(async({root,$,choose})=>{
    assert.equal(root.dataset.palette,"day");
    assert.match($("skySummary").textContent,/未取得天氣/);
    assert.ok(!$("skyRetry").classList.contains("hidden"));
    choose("night");
    assert.equal(root.dataset.palette,"night");
  },{storage:false,reply:async()=>{throw Error("offline");}});
  let complete;
  await run(async({w,root,fetches,$})=>{
    w.enterAreaRoutes("shimokita");
    await tick();
    assert.ok(fetches[0].options.signal.aborted);
    complete(result(weather(61,30)));
    await tick();
    assert.match($("skyLabel").textContent,/下北澤.*下雪/);
    assert.equal(root.dataset.palette,"snow");
  },{reply:n=>n===1?new Promise(resolve=>complete=resolve):Promise.resolve(result(weather(71,30)))});
  console.log("REGION_OK saved override, deep link, denied storage, offline, out-of-order weather replies");
})().catch(e=>{console.error(e); process.exitCode=1;});
