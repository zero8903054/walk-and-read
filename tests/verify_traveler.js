// Exercise the local passport, all route drops and GPS with no real network, location or user data.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {JSDOM,VirtualConsole}=require("jsdom");
const html=fs.readFileSync(process.argv[2] || require("node:path").resolve(__dirname,"../WalkRead.html"),"utf8");
const key="walkread.traveler.v1";
const errors=[];
async function boot(saved,disabled=false) {
  const vc=new VirtualConsole();
  for(const event of ["error","jsdomError"]) vc.on(event,(...args)=>errors.push(args.map(String).join(" ")));
  let watch,fail,serial=0;
  const {window:w}=new JSDOM(html,{runScripts:"dangerously",url:"https://example.test/walk/",virtualConsole:vc,
    beforeParse(w) {
      w.Date.now=()=>Date.parse("2027-01-08T02:00:00Z");
      w.scrollTo=()=>{};
      w.localStorage.setItem("lw_palette_v1",JSON.stringify("day"));
      if(saved) w.localStorage.setItem(key,saved);
      if(disabled) Object.defineProperty(w,"localStorage",{get(){throw Error("denied");}});
      Object.defineProperty(w.document,"hidden",{value:false,configurable:true});
      w.navigator.geolocation={
        watchPosition(fn,err) {watch=fn;fail=err;return ++serial;},
        clearWatch(handle){assert.equal(handle,serial);watch=null;}
      };
    }});
  await new Promise(resolve=>w.addEventListener("load",resolve,{once:true}));
  await new Promise(resolve=>setTimeout(resolve,15));
  const el=id=>w.document.getElementById(id);
  const click=id=>el(id).click(), role=id=>el("trRoles").querySelector('[data-id="'+id+'"]').click();
  const check=()=>JSON.parse(w.localStorage.getItem(key)), select=idx=>{w.jumpStop(idx);click("trStamp");};
  const fix=(x,ms,accuracy=4)=>watch({coords:{latitude:x,longitude:136.5,accuracy},timestamp:ms});
  const start=r=>{w.switchArea("kaga");w.switchKagaRoute(r,true);w.startQuestFrom(0);};
  return {w,el,click,check,role,select,fix,start,err:()=>fail({code:1}),tracking:()=>!!watch};
}
async function test() {
  let saved;
  {
    const {w,el,click,check,role,select,start,tracking}=await boot();
    try {
      assert.deepEqual(errors,[]);
      assert.equal(tracking(),false);
      assert.equal(check(),null);
      assert.equal(el("trHomeLevel").textContent,"Lv.1");
      click("trProfile");
      assert.equal(el("trRoles").children.length,14);
      assert.equal(w.eval("travelerArt.places.length"),7);
      assert.ok(w.eval("travelerArt.crew.every(r=>r.frames.reduce((sum,f)=>sum+f.durationMs,0)===1370)"));
      const poses=w.eval("travelerArt.crew.map(r=>({id:r.id,ground:r.groundY,...travelStage.layout(r)}))");
      assert.deepEqual(Array.from(poses.filter(p=>p.size>128),p=>p.id),
        ["recorder_f","calculator_f","mercenary_f","mercenary_m"]);
      for (const {id,ground,size,y,heads,crown} of poses) {
        assert.equal(y+Math.round((ground+1)*size/128),185,id+" feet on pavement");
        assert.ok(heads.every(top=>185-top>=119 && 185-top<=128),id+" consistent stature");
        assert.ok(heads.every(top=>top-12>=35 && Number.isInteger(top)),id+" hat fits above hair");
        assert.ok(Math.max(...heads)-Math.min(...heads)<=6,id+" original vertical motion");
        assert.ok(Math.abs(crown-64)<=6,id+" hat centered");
      }
      for(const b of el("trRoles").children) {
        b.click();
        assert.equal(el("trRoleName").textContent,b.title);
      }
      role("recorder_f");
      click("trGear");
      assert.equal(el("trItems").children.length,25);
      el("trItems").querySelector('[data-id="yamanaka-2"]').click();
      assert.match(el("trTry").textContent,/試戴「漆碗帽」/);
      for(const name of ["  ","<img>", "x".repeat(13)]) {
        el("trID").value=name;click("trSave");assert.equal(el("trErr").hidden,false);assert.equal(check(),null);
      }
      el("trID").value=" 春日旅人_07 ";click("trSave");
      assert.equal(el("trName").textContent,"春日旅人_07");
      assert.equal(check().role,"recorder_f");
      assert.deepEqual(check().gear,{});
      start("yamanaka");
      w.jumpStop(4); w.jumpStop(0);
      assert.equal(check().visits,0);
      select(0);select(0);select(1);
      assert.equal(check().visits,2);assert.equal(check().meters,240);
      assert.deepEqual(check().owned,["yamanaka-2"]);
      click("trBag");el("trItems").firstElementChild.click();click("trSave");
      assert.equal(check().gear.hat,"yamanaka-2");
      select(2);select(3);
      assert.match(el("trNotice").textContent,/升級到 Lv.2/);
      assert.equal(el("trWalkLevel").textContent,"Lv.2");
      for(const idx of [4,5,6]) select(idx);
      assert.equal(check().meters,3240);
      assert.equal(check().visits,7);
      assert.deepEqual(check().owned,["yamanaka-2","yamanaka-3","yamanaka-5"]);
      w.goToHomeScreen();
      assert.equal(el("trHomeLevel").textContent,"Lv.4");
      assert.equal(el("trHomeBar").style.width,"24%");
      click("trProfile");role("calculator_f");el("trID").value="星星";click("trCancel");
      assert.equal(check().role,"recorder_f");
      click("trProfile");role("calculator_f");el("trID").value="星星";click("trSave");
      assert.equal(check().meters,3240);
      assert.equal(check().gear.hat,"yamanaka-2");
      saved=w.localStorage.getItem(key);
    } finally {w.close();}
  }
  {
    const {w,el,click,check,select,start,fix,tracking,err}=await boot(saved);
    try {
      assert.equal(el("trName").textContent,"星星");
      assert.equal(el("trHomeLevel").textContent,"Lv.4");
      start("yamanaka");select(1);
      assert.equal(check().meters,3240);
      w.Date.now=()=>Date.parse("2027-01-08T15:00:01Z");
      w.jumpStop(0);click("trStamp");select(1);
      assert.equal(check().meters,3480);
      assert.equal(check().owned.length,3);
      start("yamashiro");select(3);
      assert.equal(check().meters,3480); // Joining in the middle never claims earlier legs.
      select(0);
      click("trGPS");err();assert.ok(!tracking());
      click("trGPS");assert.ok(tracking());
      fix(36,1000);fix(36.00002,3000);fix(36.0005,4000);
      assert.equal(check().meters,3480);
      fix(36.0006,14000);
      assert.equal(check().meters,3491);
      assert.doesNotMatch(w.localStorage.getItem(key),/36\.000|136\.5|longitude|latitude/);
      select(1);assert.equal(check().meters,3491);
      w.goToHomeScreen();assert.ok(!tracking());
      for(const r of ["yamashiro","katayamazu","hashitate","daishoji","station_front","station_back","shimokita"]) {
        if (r==="shimokita") {w.switchArea("shimokita");w.startQuestFrom(0);}
        else start(r);
        for(let i=0;i<w.eval("questStops.length");i++) select(i);
      }
      assert.equal(check().owned.length,25);
      assert.equal(new Set(check().owned).size,25);
      click("trBag");
      for(const b of el("trItems").children) if (b.dataset.id.startsWith("shimokita")) b.click();
      click("trSave");
      assert.equal(check().gear.pin,"shimokita-3");
      assert.equal(check().gear.hat,"yamanaka-2");
    } finally {w.close();}
  }
  {
    const {w,el,click}=await boot(null,true);
    try {
      click("trProfile");el("trID").value="讀者";click("trSave");
      assert.equal(el("trName").textContent,"讀者");
      assert.equal(w.document.querySelector(".tr-warning").hidden,false);
    } finally {w.close();}
  }
  assert.deepEqual(errors,[]);
  console.log("TRAVELER_OK · 14 walkers, 7 panoramas, local ID, all 8 routes, 25 collectibles, JST rollover, GPS, no double credit");
}
test().catch(e=>{console.error(e,errors);process.exitCode=1;});
