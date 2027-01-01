// Exercise the packed version. Only speech events and the clock are simulated.
const fs = require("node:fs");
const {JSDOM, VirtualConsole} = require("jsdom");
const assert = require("node:assert/strict");
const html = fs.readFileSync(process.argv[2] || "WalkRead.html","utf8");
const errors=[],spoken=[];
const consoleLog=new VirtualConsole();
for (const event of ["error","jsdomError"]) consoleLog.on(event,e=>errors.push(String(e)));
const dom=new JSDOM(html,{runScripts:"dangerously",url:"https://walk.test/",virtualConsole:consoleLog,
  beforeParse(w) {
    w.scrollTo=()=>{};
    w.localStorage.setItem("lw_palette_v1",JSON.stringify("day"));
    w.Date.now=()=>Date.parse("2027-01-08T01:00:00Z");
    w.SpeechSynthesisUtterance=class { constructor(text) { this.text=text; } };
    w.speechSynthesis={speak:u=>spoken.push(u), cancel(){},getVoices:()=>[]};
  }});
const w=dom.window;
const $=id=>w.document.getElementById(id);
const click=id=>$(id).click();
const text=id=>$(id).textContent;
const get=source=>w.eval(source);
const tick=()=>new Promise(resolve=>setTimeout(resolve,8));

async function main() {
  await new Promise(resolve=>w.addEventListener("load",resolve,{once:true}));
  await tick();
  assert.deepEqual(errors,[]);
  click("homeCardTitle-kaga"); click("tripDone");
  const books=w.WALK_PACK.data["data/kaga-stories.json"];
  assert.equal(Object.keys(books).length,7);
  const encountered=new Set();
  for(const origin of ["hakusandai","matsugaoka"]) {
    w.switchKagaStationStart(origin);
    for(const [key,story] of Object.entries(books)) {
      const all=w.buildPlan(key,"2027-01-08T10:00",true);
      assert.ok(story.body.includes("中產"));
      assert.ok(story.question.endsWith("？"));
      const edition=w.document.querySelector('#routesCardsContainer [data-story="'+key+'"]');
      edition.click();
      assert.equal(text("storyDialogTitle"),story.title);
      assert.ok($("storyDialog").open);
      const sections=$("storyPages").querySelectorAll(".story-section");
      assert.equal(sections.length,all.rows.length);
      for (const [i,{stop:s}] of all.rows.entries()) {
        const id=get("storySceneId")(s);
        encountered.add(key+"-"+id);
        assert.equal(s.intro,story.scenes[id].intro);
        assert.ok(s.intro.length>50 && s.question.endsWith("？") && s.pastDesc && s.chapter);
        assert.ok(sections[i].textContent.includes(w.shortStopName(s)));
        assert.ok(sections[i].textContent.includes(s.arrival));
      }
      assert.ok(text("storyPages").includes(story.body));
      assert.equal($("storyPages").querySelector(".story-finale .story-question").textContent,story.question);
      $("storyToolbar").querySelector(".reader-link").click();
      click("storySpeak");
      assert.ok(spoken.at(-1).text.includes(w.shortStopName(all.rows[0].stop)));
      assert.ok(get("activeRun.track.lines").join("").includes(all.rows[0].stop.intro));
      assert.ok(get("activeRun.track.lines").join("").endsWith(story.question));
      click("storySpeak");
      assert.equal(text("storySpeak"),"繼續朗讀");
      click("storySpeak");
      click("playFinal");
      assert.equal(get("activeRun.track.lines").join(""),(story.body+story.question).replaceAll("\n",""));
      w.dismissReader("storyDialog");
      assert.equal(get("activeRun"),null);
      await tick();
    }
  }
  assert.equal(encountered.size,53);
  console.log("EDITIONS_OK 7 complete texts, 53 scene variants, 2 origins, speech pause/resume and close");
  // Verify every possible contiguous gap including closed final stops.
  let cases=0;
  for(const origin of ["hakusandai","matsugaoka"]) {
    w.switchKagaStationStart(origin);
    for(const [key,story] of Object.entries(books)) {
      w.switchKagaRoute(key,true);
      const full=get("questStops");
      const original=get("activePlan");
      for (let idx=0;idx<full.length;idx++) {
        for(let heard=-1;heard<idx;heard++) {
          const plan={...original,heardThrough:heard};
          let part=w.storyScript(full[idx],plan,idx);
          assert.equal(part.before,full.slice(heard+1,idx).map(s=>s.pastDesc).join(""));
          assert.equal(part.arrival.includes(story.body),idx===full.length-1);
          plan.rows=original.rows.slice(idx,idx+1);
          part=w.storyScript(full[idx],plan,0);
          assert.equal(part.after,full.slice(idx+1).map(s=>s.pastDesc).join(""));
          assert.ok(part.arrival.endsWith(story.question));
          assert.equal(part.arrival.split(story.body).length,2);
          cases++;
        }
      }
    }
  }
  console.log("BRIDGES_OK", cases, "gaps and shortened endings");
  // Start at a late stop via station code, follow actual callbacks into the closing essay.
  w.goToHomeScreen();
  click("joinStation");
  $("stationInput").value="702";
  click("stationSubmit");
  assert.equal(w.activeStationCode(),"702");
  assert.match(text("walkPlan"),/含前情/);
  const end=books.katayamazu;
  const first=spoken.length;
  get("APP_CONFIG.voice.sentencePauseMs=0");
  click("walkStartBtn");
  assert.equal(text("storySentence"),spoken.at(-1).text);
  click("walkPlayBtn");
  assert.match(text("dqDialogText"),/阿公/);
  click("walkPlayBtn");
  const before=spoken.length-1;
  for(let n=0;n<110 && get("walkTrack");n++) {
    spoken.at(-1).onend();
    await tick();
  }
  assert.equal(get("walkTrack"),null);
  assert.equal(get("curStage"),"arrived");
  assert.ok(spoken.length>first+10);
  const said=spoken.slice(before).map(t=>t.text).join("");
  assert.ok(said.includes("浮球") && said.includes(end.body.replaceAll("\n","")) && said.endsWith(end.question));
  assert.ok(text("dqDialogText").endsWith(end.question));
  click("tabBtn-discuss");
  assert.ok(text("pubQuestionText").includes(end.question));
  click("btnLeavePub");
  assert.ok(text("victoryStatsBox").includes(end.question));
  w.closeVictoryCard();
  w.enterAreaRoutes("shimokita");
  assert.equal(w.document.querySelectorAll("#routesCardsContainer [data-story]").length,0);
  w.selectRouteAndOpenHub("shimokita_main");
  assert.ok($("storyHeading").classList.contains("hidden"));
  assert.equal(w.storyAtStop(),null);
  // Legacy local snapshots may contain a mix of author copy and old defaults.
  const old=w.WALK_PACK.data["data/kaga-onsen.json"].yamanaka.stops.map(s=>({...s}));
  old[1].intro="這是策展人自己改過的內容。";
  old[2].question="原本的自訂提問？";
  w.localStorage.setItem("lw_custom_stops_v3_kaga_yamanaka_matsugaoka",JSON.stringify(old));
  w.enterAreaRoutes("kaga"); click("tripDone");
  w.switchKagaStationStart("matsugaoka");
  w.switchKagaRoute("yamanaka",true);
  assert.equal(get("questStops[0].intro"),books.yamanaka.scenes[0].intro);
  assert.equal(get("questStops[1].intro"),old[1].intro);
  assert.equal(get("questStops[2].question"),old[2].question);
  assert.deepEqual(errors,[]);
  console.log("STORY_AUDIO_OK 702 late join through the last spoken question, discussion, keepsake, custom edits");
}
main().catch(e=>{console.error(e,errors);process.exitCode=1;}).finally(()=>w.close());
