// Exercise the real single-file UI. No remote services, directions requests or media playback.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const file = process.argv[2] || "WalkRead.html";
const errors = [];
async function run(){
  const vc = new VirtualConsole();
  for (const name of ["error","jsdomError"]) vc.on(name,e=>errors.push(String(e)));
  const {window:w}=new JSDOM(fs.readFileSync(file,"utf8"),{
    url:"https://example.test/walk/", runScripts:"dangerously", virtualConsole:vc,
    beforeParse(win) {
      win.scrollTo=()=>{};
      win.Date.now=()=>Date.parse("2027-01-08T02:00:00Z");
      win.localStorage.setItem("lw_palette_v1",JSON.stringify("night"));
    }
  });
  const d=w.document,$=id=>d.getElementById(id),click=id=>$(id).click();
  const text=()=>$("accessBody").textContent;
  const close=()=>d.querySelector("#accessDialog .reader-close").click();
  const access=(k,container="routesCardsContainer")=>{
    d.querySelector(`#${container} [data-access="${k}"]`).click();
    assert.ok($("accessDialog").open);
    for (const link of d.querySelectorAll("#accessBody a")) {
      assert.ok(link.href.startsWith("https://"));
      assert.doesNotMatch(link.href,/undefined|null|javascript:/);
    }
  };
  try {
    await new Promise(r=>w.addEventListener("load",r,{once:true}));
    await new Promise(r=>setTimeout(r,25));
    assert.deepEqual(errors,[]);
    click("homeCardTitle-kaga");
    const checks={
      station_back:/第一段怎麼走/,station_front:/自由通路/,
      yamanaka:/2 號站牌.*栢野.*菊の湯前/s,
      yamashiro:/2 號站牌.*山代温泉/s,
      katayamazu:/1 號站牌.*愛染寺/s,
      hashitate:/3 號站牌.*前門.*⑤ 北前船の里資料館/s,
      daishoji:/福井方向.*750 公尺/s
    };
    for (const [key,label,stop,minutes] of [["hakusandai","白山台民宿","白山台",10],["matsugaoka","松が丘民宿","松が丘一丁目",16]]) {
      if (key==="matsugaoka") click("tripSettings");
      click("startPointBtn-"+key);
      click("tripDone");
      assert.equal(d.querySelectorAll("#routesCardsContainer [data-access]").length,7);
      for (const [route,re] of Object.entries(checks)) {
        access(route);
        assert.ok(text().includes(label));
        assert.match(text(),re);
        const fare={yamanaka:470,yamashiro:290,katayamazu:290,hashitate:500,daishoji:220}[route];
        if (fare) {
          assert.ok(d.querySelector("#accessBody .access-summary").textContent.includes("成人單程 "+fare+" 日圓"));
          const line=d.querySelector("#accessBody .access-route").textContent;
          assert.ok(line.includes("→") && line.includes(({yamanaka:"菊の湯前",yamashiro:"山代温泉",katayamazu:"片山津温泉",hashitate:"北前船の里資料館",daishoji:"大聖寺"})[route]));
        }
        const map=new URL(d.querySelector("#accessBody a").href);
        assert.equal(map.searchParams.get("origin"),w.WALK_PACK.data["data/kaga-station.json"].station_front.startVariants[key].gmapQuery);
        if (route!=="station_back") assert.ok(text().includes(minutes+" 分鐘"));
        if (!route.startsWith("station_")) assert.ok(text().includes("先走到「"+stop+"」站"));
        close();
        assert.ok(!$("accessDialog").open);
      }
    }
    access("hashitate");
    $("accessArrival").value="2027-01-08T22:25";
    d.querySelector("#accessBody .access-time button").click();
    assert.match(text(),/沒有合適站點/);
    assert.equal($("planDate").value+"T"+$("planTime").value,"2027-01-08T22:25");
    assert.ok($("accessDialog").open);
    $("accessArrival").value="2027-01-08T11:00";
    d.querySelector("#accessBody .access-time button").click();
    assert.doesNotMatch(text(),/沒有合適站點/);
    assert.match(text(),/第一站 · 橋立船主聚落/);
    close();
    w.adjustPlanStop("katayamazu",2);
    access("katayamazu");
    assert.match(text(),/片山津５区/);
    assert.doesNotMatch(text(),/愛染寺/);
    close();
    click("routeCardTitle-katayamazu");
    const code=w.activeStationCode();
    access("katayamazu","walkAccess");
    assert.match(text(),/片山津５区/);
    close();
    click("tabBtn-guide");
    access("katayamazu","guideAccess");
    close();
    assert.equal(w.activeStationCode(),code);
    assert.ok(!$("accessArrival"));
    w.enterAreaRoutes("shimokita");
    access("shimokita_main");
    assert.match(text(),/新宿.*小田急.*東口/s);
    assert.match(text(),/松が丘民宿到北口.*白山台民宿到北口/s);
    close();
    click("routeCardTitle-shimokita_main");
    access("shimokita_main","walkAccess");
    close();
    assert.deepEqual(errors,[]);
    console.log("TRANSPORT_OK 8 routes, both inns, fares, alternative first stops, close, night, manual time and guide");
  } finally { w.close(); }
}
run().catch(e=>{ console.error(e.stack,errors.slice(0,4));process.exitCode=1; });
