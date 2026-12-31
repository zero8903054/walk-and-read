// Verify the actual single-file export with DOM events, controlled audio and no network.
// Requires jsdom 27.4 (development only).
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const input = process.argv[2] || path.resolve(__dirname, "../WalkRead.html");
const html = fs.readFileSync(input, "utf8");
assert.ok(Buffer.byteLength(html) <= 3500000);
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
  assert.equal(Object.keys(w.WALK_PACK.icons).length, 76);
  assert.equal(w.document.querySelectorAll("img:not([src^='data:image/'])").length, 0);
  assert.ok(select("#homeJapanMapSlot svg"));
  assert.equal(w.document.styleSheets.length, 3);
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
      "kaga_kosoyu","kaga_ukimido","kaga_kitamaebune","kaga_hyakumeizan"];
    const counts = [5,8,8,9,9,2,2,2,2,2];
    let visited = 0;
    for (const [prefix, count] of counts.entries()) {
      for (let i = 1; i <= count; i++) {
        const code = String(prefix) + String(i).padStart(2, "0");
        w.goToHomeScreen();
        click("joinStation");
        byId("stationInput").value = code;
        click("stationSubmit");
        assert.equal(w.activeStationCode(),code);
        assert.equal(txt("statStopIdx"), i + "/" + count);
        assert.equal(byId("questStopSelect").value,String(i-1));
        assert.ok(visible("walkOrientationCard") && visible("walkReadyCtaWrap"));
        assert.ok(!visible("walkActiveControls") && !visible("miniPlayer"));
        assert.ok(txt("walkWindowTag").length > 0 && txt("walkDirection").length > 0);
        if (i === 1) assert.equal(byId("walkHeroIcon").src,w.WALK_PACK.icons[expected[prefix]]);
        if (prefix >= 1 && prefix <= 4) assert.match(txt("headerStartPill"),prefix%2 ? /白山台/ : /松が丘/);
        visited++;
      }
    }
    assert.equal(visited, 49);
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
    console.log("JOIN_OK 49 station codes, 8 routes, 2 origins, invalid and full-width input, safe link");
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

(async () => {
  await testCodes();
  await testNarration();
  await testResume();
})().catch(e => {
  console.error(String(e.stack).slice(0, 1100),errors.slice(0,5)); process.exitCode = 1;
});
