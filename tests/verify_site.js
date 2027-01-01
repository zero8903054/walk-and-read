// Test the separate scripts, data, image and stylesheet paths as deployed under a Pages subdirectory.
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"../web");
const base = new URL("https://example.test/walk-and-read/");
const errors = [];
const resources = new Set();
function read(url) {
  const u = new URL(url,base);
  assert.ok(u.href.startsWith(base.href),"Unexpected resource " + u.href);
  const name = decodeURIComponent(u.pathname.slice(base.pathname.length));
  const file = path.resolve(root, name);
  assert.ok(file.startsWith(root + path.sep), "Invalid path " + name);
  const data = fs.readFileSync(file);
  assert.ok(data.length, "Empty file " + name);
  resources.add(name);
  return data;
}

class OfflineSite extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith(base.origin)) return null;
    return Promise.resolve(read(url));
  }
}
async function run() {
  const vc = new VirtualConsole();
  for (const kind of ["error","jsdomError"]) vc.on(kind, (...args)=>errors.push(args.map(String).join(" ")));
  const dom = new JSDOM(read("index.html"), {
    url:base.href+"?test=1", resources:new OfflineSite(), runScripts:"dangerously", virtualConsole:vc,
    beforeParse(w) {
      w.scrollTo = ()=>{};
      w.Date.now = ()=>Date.parse("2027-01-08T02:00:00Z");
      w.fetch = async url=>{
        const bytes = read(url);
        return {ok:true, status:200, text:async()=>bytes.toString(),json:async()=>JSON.parse(bytes)};
      };
      w.localStorage.setItem("lw_palette_v1", JSON.stringify("day"));
    }
  });
  const w = dom.window, doc = w.document;
  const el = id=>doc.getElementById(id);
  const click = id=>el(id).click();
  const visible = id=>!!el(id) && !el(id).closest(".hidden");
  function checkImages() {
    for (const img of doc.querySelectorAll("img[src]")) {
      if (!img.src.startsWith("data:")) read(img.src);
    }
  }
  try {
    await new Promise(resolve=>w.addEventListener("load",resolve,{once:true}));
    for(let i=0;i<100 && !visible("view-home") && !errors.length;i++) {
      await new Promise(resolve=>setTimeout(resolve,20));
    }
    assert.deepEqual(errors,[]);
    assert.ok(visible("view-home"), "Site did not finish loading");
    assert.ok(!w.WALK_PACK);
    assert.equal(doc.styleSheets.length,doc.querySelectorAll("link[rel=stylesheet]").length);
    for(const node of doc.querySelectorAll("script[src],link[rel=stylesheet]")) {
      const name = new URL(node.src || node.href).pathname.slice(base.pathname.length);
      assert.ok(resources.has(name),"Resource was not loaded: "+name);
    }
    assert.ok(doc.querySelector("#homeJapanMapSlot svg"));
    checkImages();
    click("homeCardTitle-kaga");
    assert.ok(visible("view-departure") && !visible("view-routes"));
    click("startPointBtn-matsugaoka");
    click("tripDone");
    assert.ok(visible("view-routes"));
    click("routeCardTitle-station_back");
    assert.ok(visible("walkStartBtn"));
    assert.equal(w.activeStationCode(),"201");
    assert.equal(el("dqMapPins").children.length,0,"defer hidden map icons");
    assert.match(el("walkHeroIcon").src,/kaga_home_b\.png/);
    assert.match(doc.querySelector("#pubChannelScopeBadge img").src,/e_onsen\.png/);
    click("stationShare");
    assert.equal(el("stationCopyValue").value,base.href+"#walk=201");
    doc.querySelector("#stationSheet [data-sheet-close]").click();
    click("walkStartBtn");
    assert.ok(visible("walkPlayBtn"));
    assert.equal(el("walkPlayBtn").getAttribute("aria-label"),"暫停朗讀");
    assert.match(el("walkProgressLabel").textContent,/字幕/);
    click("walkPlayBtn");
    assert.equal(el("walkPlayBtn").getAttribute("aria-label"),"繼續朗讀");
    click("tabBtn-map");
    assert.ok(visible("miniPlayer"));
    assert.equal(el("miniPlay").textContent,"繼續");
    assert.ok(el("dqMapPins").children.length>0);
    for(const id of ["dqMapPins","dqMapDetailBox","mapSpotDirectoryList"]) {
      assert.equal(el(id).querySelector("img").src,el("walkHeroIcon").src, id+" first stop matches reader");
    }
    const map = new URL(el("googleMapIframe").src);
    const nav = new URL(doc.querySelector("#dqMapDetailBox a[href*='travelmode=walking']").href);
    assert.ok(map.searchParams.get("q"));
    assert.equal(map.searchParams.get("q"),nav.searchParams.get("destination"));
    click("miniPlay");
    assert.equal(el("miniPlay").textContent,"暫停");
    click("tabBtn-walk");
    assert.equal(el("walkPlayBtn").getAttribute("aria-label"),"暫停朗讀");
    click("btnNextStop");
    assert.ok(visible("walkOrientationCard"));
    assert.notEqual(w.activeStationCode(),"201");
    checkImages();
    click("btnBackHierarchy");
    click("btnBackHierarchy");
    assert.ok(visible("resumeRow"));
    click("homeCardTitle-shimokita");
    doc.querySelector("#routesCardsContainer [id^=routeCardTitle-]").click();
    assert.equal(w.activeStationCode(),"001");
    checkImages();
    assert.deepEqual(errors,[]);
    console.log("SITE_OK",resources.size,"resources, share URL, captions, map, next stop, both regions");
  } finally {w.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
