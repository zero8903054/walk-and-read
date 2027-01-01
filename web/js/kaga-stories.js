// 故事按永久站點配對。兩條站區路線的編號 0、1 會隨出發地換房子。
let kagaStories = {};
const storySceneId = s => String(s.id) + ({kaga_home_a:"a",kaga_home_b:"b"}[s.lmKey] || "");
const storyJoin = (...parts) => parts.filter(Boolean).join("\n");

function attachKagaStories(key, published, stops) {
  const book = kagaStories[key];
  if (!book) return;
  const originals = new Map(published.map(s=>[stopIdentity(s),s]));
  for (const s of stops) {
    const base = originals.get(stopIdentity(s));
    const scene = book.scenes[storySceneId(s)];
    if (!scene || !base) continue;
    // Existing curator snapshots may include old defaults alongside custom copy.
    // A later edit to the story itself always wins, even if intentionally cleared.
    if (!s.chapter) {
      const fields = {intro:scene.intro,arrival:scene.arrival,question:scene.question,
        pastDesc:scene.recap,quote:scene.arrival};
      for (const [name,value] of Object.entries(fields)) {
        if (s[name]==null || s[name]===base[name]) s[name]=value;
      }
    }
    s.chapter=scene.chapter;
  }
}

function storyAtStop() {
  if (currentArea!=="kaga" || !activePlan || inlineEditEnabled) return null;
  return kagaStories[activePlan.key] || null;
}
const atStoryEnd = () => !!storyAtStop() && curStopIdx===questStops.length-1;
const storyClose = book => storyJoin(book.body,book.question);

// Keep recap text out of stored and exported stop fields. Use walking order, never
// the numeric station code: the return leg differs between the two origins.
function storyScript(s, plan=activePlan, index=curStopIdx) {
  const book = storyAtStop();
  if (!book || !s) return {intro:s?.intro,arrival:s?.arrival};
  const full = kagaRoutesConfig[plan.key].stops;
  const pos = full.findIndex(stop=>stopIdentity(stop)===stopIdentity(s));
  const last = index===plan.rows.length-1;
  if (pos<0) return {intro:s.intro,arrival:s.arrival};
  const first = (plan.heardThrough ?? -1)+1;
  const recap = list => list.filter(t=>t.chapter).map(t=>t.pastDesc).join("");
  const before = recap(full.slice(first,pos));
  const after = last ? recap(full.slice(pos+1)) : "";
  return {
    intro:storyJoin(before,s.intro),
    arrival:storyJoin(s.arrival,after,last ? storyClose(book) : s.chapter ? s.question : ""),
    before,after,pos,last
  };
}

function finishStorySection(script) {
  if (!activePlan || script.pos==null) return;
  activePlan.heardThrough=Math.max(activePlan.heardThrough ?? -1,script.pos);
  if (script.last) activePlan.finalHeard=true;
  rememberWalkStop();
}

function storyTranscript(s) {
  const book=storyAtStop();
  if (!book) return '<details class="stop-caption"><summary>本站介紹</summary><p>'+safeText(s.nowDesc)+'</p></details>';
  const part=storyScript(s);
  const text = (t,cls="") => t ? '<p class="'+cls+'">'+safeText(t)+'</p>' : "";
  return '<details class="stop-caption story-excerpt"><summary>讀本站全文'+
    (part.before?" · 含前情":"")+'</summary>'+
    text(part.before,"story-catchup")+text(s.intro)+text(s.arrival)+text(part.after)+
    (part.last ? storyFinalHtml(book) : text(s.question,"story-question"))+
    '<details><summary>景點小檔案</summary>'+text(s.nowDesc)+'</details></details>';
}

function storyFinalHtml(book) {
  return '<section class="story-finale"><small>中產階級自救會・走到最後</small><h3>'+
    safeText(book.issue)+'</h3><p>'+safeText(book.body)+'</p><p class="story-question">'+
    safeText(book.question)+'</p></section>';
}

function renderStoryHeading(s) {
  const book=storyAtStop(), end=atStoryEnd();
  toggleHidden("storyHeading",!book);
  if (!book) return;
  setText("storyName",book.title);
  setText("storyChapter",curStage==="arrived" && end ? book.issue : s.chapter||shortStopName(s));
  setText("rightFrontAlert",end?"中產階級自救會":"留給你的問題");
}

function storyButton(key,guide=false) {
  const book=kagaStories[key];
  if (!book) return "";
  return '<button type="button" data-story="'+key+'" class="story-open" onclick="openStory(\''+key+'\')">'+
    (guide ? safeText(book.title)+" · " : "")+'讀／聽全篇<span aria-hidden="true"> ↗</span></button>';
}

// Unfiltered edition, available even if every attraction has closed for the day.
// Its own speech track never advances the route, alters the itinerary or awards a stop.
let storyEdition=null;
function stopEdition() {
  if (storyEdition?.track && activeRun?.track===storyEdition.track) cancelPlayback();
  storyEdition=null;
}

function openStory(key) {
  stopEdition();
  const book=kagaStories[key], cfg=kagaRoutesConfig[key];
  if (!book || !cfg) return;
  const stops=cfg.stops.filter(t=>t.chapter);
  // Keep the full reading continuous. The optional discussion prompts stay on the page.
  const sections=stops.map((s,i)=>storyJoin("第"+(i+1)+"站，"+shortStopName(s)+"。",s.intro,s.arrival));
  storyEdition={sections,book,track:null};
  setText("storyDialogTitle",book.title);
  const chapters=stops.map((s,i)=>
    '<section class="story-section"><small>'+String(i+1).padStart(2,"0")+'　'+safeText(shortStopName(s))+'</small>'+
    '<h3>'+safeText(s.chapter)+'</h3><p>'+safeText(s.intro)+'</p><p>'+safeText(s.arrival)+'</p>'+
    (i===stops.length-1?"":'<p class="story-question">'+safeText(s.question)+'</p>')+'</section>').join("");
  setHtml("storyPages",'<p class="story-byline">東京裏物語　／　'+safeText(cfg.routeName.split("：").pop())+
    '</p><p class="story-hook">'+safeText(book.hook)+'</p>'+
    '<p class="story-context">收錄全部站點，含本次略過的景點。故事依親身經歷改寫，部分地點借景敘事。</p>'+
    chapters+storyFinalHtml(book)+
    '<button class="tape-key" id="playFinal" onclick="playStoryFinal()">只聽結尾議題</button>'+
    '<footer class="story-references"><h3>故事出處與延伸閱讀</h3><p>'+
    safeText(book.basis)+'</p>'+book.readings.map(r=>planLink(r.url,safeText(r.label))).join("")+
    '</footer><button class="reader-done pill-primary" onclick="dismissReader(\'storyDialog\')">回到走讀</button>');
  $("storyDialog").onclose=()=>{ if (!$("storyDialog").open) stopEdition(); };
  const available=!!window.speechSynthesis;
  toggleHidden("storySpeak",!available);
  toggleHidden("playFinal",!available);
  setTapeKey("storySpeak","play",sound8BitOn?"朗讀全篇":"開聲朗讀");
  setTapeKey("playFinal","forward","聽結尾","只聽結尾議題");
  setText("storyVoiceNote",available?"":"此裝置未提供語音，可直接閱讀全文。");
  showReader("storyDialog");
}

function playStoryFinal() {
  const ed=storyEdition;
  if (!ed) return;
  if (ed.track && ed.track===activeRun?.track) cancelPlayback();
  ed.track=null;
  ed.finalOnly=true;
  toggleEdition();
}

function toggleEdition() {
  const ed=storyEdition;
  if (!ed) return;
  if (ed.track && ed.track===activeRun?.track) {
    cancelPlayback();
    setTapeKey("storySpeak","play","繼續朗讀");
    setText("storyVoiceNote","已暫停");
    return;
  }
  pauseWalk();
  if (!sound8BitOn) toggle8BitAudio();
  if (!ed.track) {
    const finale=storyClose(ed.book);
    const text=ed.finalOnly ? finale : storyJoin(...ed.sections,finale);
    const track=ed.track=createTrack(text,()=>{
      if (storyEdition!==ed) return;
      setTapeKey("storySpeak",ed.finalOnly?"play":"replay",ed.finalOnly?"朗讀全篇":track.captions?"重試朗讀":"再聽一次");
      setText("storyVoiceNote",track.captions?"無法朗讀，請閱讀下方全文。":ed.finalOnly?"結尾朗讀結束":"全篇朗讀結束");
      ed.finalOnly=false;
      ed.track=null;
    },(pct,label)=>setText("storyVoiceNote",label));
  }
  setTapeKey("storySpeak","pause","暫停朗讀");
  playTrack(ed.track);
}

function jumpStoryEnd() {
  const page=$("storyDialog");
  const end=page.querySelector(".story-finale");
  const top=end.getBoundingClientRect().top-page.getBoundingClientRect().top;
  page.scrollTop+=top-page.querySelector(".reader-head").offsetHeight-$("storyToolbar").offsetHeight-10;
}
