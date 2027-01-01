// The traveler belongs to this browser. A display name never becomes a storage key.
const travelLog = (() => {
  const key = "walkread.traveler.v1";
  const today = () => japanNow().slice(0,10);
  const route = () => currentArea === "kaga" ? currentKagaRoute : "shimokita";
  const stamp = (r,s) => r + "/" + stopIdentity(s);
  const role = id => travelerArt.crew.find(c=>c.id===id) || travelerArt.crew.find(c=>c.id==="bard_m");
  const level = m => 1 + Math.floor(m/1000);
  const label = m => m >= 1000 ? (m/1000).toLocaleString("zh-TW",{maximumFractionDigits:3})+" km" : m+" m";
  const nameOf = str => String(str || "").normalize("NFC").trim().replace(/\s+/g," ");
  const valid = name => /^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._・\u002d]{0,11}$/u.test(name);
  // Identify keepsakes by the original stop, even if an earlier shop is closed.
  const rewards = {
    yamanaka:[[2,"漆碗帽","hat"],[3,"川床紅傘","shade"],[5,"單車冰淇淋","friend"]],
    yamashiro:[[2,"茶店"],[4,"服部神社"],[5,"九谷燒"]],
    katayamazu:[[3,"足湯"],[0,"湖畔總湯"]],
    hashitate:[[3,"船主聚落"],[1,"橋立漁港"]],
    daishoji:[[3,"全昌寺"],[0,"山之文化館"],[5,"古九谷之杜"]],
    station_front:[[9,"南口廣場"],[2,"百元店"],[6,"金澤咖哩"],[4,"家庭餐廳"],[1,"購物城"]],
    station_back:[[2,"工作室"],[4,"甜點店"],[5,"中央公園"],[6,"燒肉店"],[9,"北口廣場"]],
    shimokita:[[1,"舊平交道"],[3,"一番街"]]
  };
  const regions = {yamanaka:"山中",yamashiro:"山代",katayamazu:"片山津",hashitate:"橋立",
    daishoji:"大聖寺",station_front:"站前",station_back:"站後",shimokita:"下北澤"};
  const items = [];
  const item = id => items.find(i=>i.id===id);
  const init = () => {
    items.length = 0;
    for (const [r,entries] of Object.entries(rewards)) {
      const stops = r==="shimokita" ? shimokitaStops : kagaRoutesConfig[r].stops;
      for (const [idx,title,slot="pin"] of entries) {
        const s=stops.find(s=>s.id===idx && [...stationIndex.values()].some(ref=>ref.route===r && ref.key===stopIdentity(s)));
        if (!s) continue;
        items.push({id:r+"-"+idx, route:r, stamp:stamp(r,s), name:title+(slot==="pin"?"徽章":""),
          slot, icon:stationArt(s,r), place:regions[r]+" · "+shortStopName(s)});
      }
    }
  };
  let memory, temporary = false;
  function read() {
    let raw=memory;
    if (!temporary) {
      try { raw=localStorage.getItem(key); } catch { temporary=true; }
    }
    let s;
    try { s=JSON.parse(raw); } catch {}
    const date=today(), same=s?.date===date;
    const count=n=>Number.isSafeInteger(n) && n>0 ? n : 0;
    const strings=arr=>Array.isArray(arr) ? [...new Set(arr.filter(v=>typeof v==="string"))] : [];
    const owned=strings(s?.owned), gear={};
    for (const id of owned) {
      const it=item(id);
      if (it && s?.gear?.[it.slot]===id) gear[it.slot]=id;
    }
    return {name:typeof s?.name==="string" && valid(s.name)?s.name:"", role:role(s?.role).id,
      meters:count(s?.meters), visits:count(s?.visits), date, stamps:same?strings(s.stamps):[],
      // When GPS already counted this leg, the next stamp must not add an estimate too.
      measured:same?strings(s.measured):[], owned,gear};
  }
  function write(s) {
    memory=JSON.stringify(s);
    if (!temporary) {
      try { localStorage.setItem(key,memory); } catch { temporary=true; }
    }
  }
  function save(name,id,gear) {
    const s=read();
    s.name=name; s.role=role(id).id; s.gear={};
    for (const [slot,k] of Object.entries(gear)) {
      if (s.owned.includes(k) && item(k)?.slot===slot) s.gear[slot]=k;
    }
    write(s);
  }
  function between(prev,stop) {
    if (!prev) return 0;
    if (currentArea==="kaga") {
      const row=activePlan?.rows[curStopIdx];
      const minutes=row?.stop===stop ? row.leg : walkLeg(route(),kagaRoutesConfig[route()],prev,stop);
      return Number.isFinite(minutes) ? Math.max(0,Math.round(minutes*60)) : 0;
    }
    const point=s=>String(s.gmapLatLng).split(",").map(Number);
    const [lat,lon]=point(prev),[lat2,lon2]=point(stop);
    const d=distance(lat,lon,lat2,lon2);
    return Number.isFinite(d) ? 10*Math.round(d/10) : 0;
  }
  function distance(lat,lon,lat2,lon2) {
    const rad=Math.PI/180;
    return 6371000*rad*Math.hypot(lat2-lat,(lon2-lon)*Math.cos(rad*(lat+lat2)/2));
  }
  function current(s) {
    const stop=questStops[curStopIdx], prev=questStops[curStopIdx-1], r=route();
    if (!stop) return null;
    const id=stamp(r,stop), done=s.stamps.includes(id);
    const adjacent=!!prev && s.stamps.includes(stamp(r,prev)), measured=s.measured.includes(r);
    const add=adjacent && !measured && !done ? between(prev,stop) : 0;
    const prize=items.find(i=>i.stamp===id && !s.owned.includes(i.id));
    return {id,done,add,prize,measured,adjacent};
  }
  function checkIn() {
    const s=read(), now=current(s);
    if (!now || now.done) return "";
    const before=level(s.meters), r=route();
    s.visits++; s.stamps.push(now.id);
    s.measured=s.measured.filter(k=>k!==r);
    s.meters+=now.add;
    const message=[now.add ? "里程 +"+label(now.add) : now.measured ? "已記錄 GPS 里程" : "已蓋章，從這站開始累積里程"];
    if (level(s.meters)>before) message.push("升級到 Lv."+level(s.meters)+"！");
    if (now.prize) {
      s.owned.push(now.prize.id);
      message.push("獲得「"+now.prize.name+"」，到收藏穿戴");
    }
    write(s);
    return message.join(" · ");
  }
  function recordGPS(meters) {
    const s=read(), before=level(s.meters);
    s.meters+=meters;
    if (!s.measured.includes(route())) s.measured.push(route());
    write(s);
    return level(s.meters)>before ? "升級到 Lv."+level(s.meters)+"！" : "";
  }
  return {key,init,read,save,checkIn,recordGPS,role,level,label,current,distance,route,items,item,regions,
    nameOf,valid,temporary:()=>temporary};
})();
