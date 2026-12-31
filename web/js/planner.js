// All wall times are Japan time. Use UTC accessors on a shifted clock even on overseas phones.
const minuteMs = 60000;
const japanNow = () => new Date(Date.now() + 540 * minuteMs).toISOString().slice(0,16);
const clockAt = date => date.toISOString().slice(11,16);
const wallDay = date => date.toISOString().slice(0,10);
const toMinutes = str => Number(str.slice(0,2))*60 + Number(str.slice(3,5));
const japanDaysOff = { // https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html
  2026: "0101 0112 0211 0223 0320 0429 0503 0504 0505 0506 0720 0811 0921 0922 0923 1012 1103 1123",
  2027: "0101 0111 0211 0223 0321 0322 0429 0503 0504 0505 0719 0811 0920 0923 1011 1103 1123"
};
const manualSkips = new Set();
const planState = { at:"", all:false, meal:"", expanded:"" };
let activePlan = null;

function calendarFor(s, date) {
  const rule = s.schedule || {}, ymd = wallDay(date), md = ymd.slice(5);
  const month = date.getUTCMonth()+1, wd = date.getUTCDay(), week = Math.ceil(date.getUTCDate()/7);
  const holiday = japanDaysOff[date.getUTCFullYear()]?.split(" ").includes(md.replace("-",""));
  const exception = rule.dates?.[ymd];
  if (rule.since && ymd < rule.since) return {reason:"開幕前"};
  if (exception === "休") return {reason:"公告店休／休館"};
  if (exception === "?" || rule.confirm || rule.uncertainMonths?.includes(month)) return {reason:"營業待確認"};
  if (exception) return {hours:exception, special:true, last:rule.lastOn?.[ymd] || (exception === rule.hours ? rule.last : undefined)};
  if (rule.openYearEnd && (md >= "12-29" || md <= "01-03")) return {hours:rule.hours,last:rule.last};
  if (rule.yearEnd && (md >= rule.yearEnd[0] || md <= rule.yearEnd[1])) return {reason:"年末年初休館"};
  if (rule.months && !rule.months.includes(month)) return {reason:"本季未開放"};
  if (rule.off?.includes(wd) && (!rule.offMonths || rule.offMonths.includes(month)) &&
      !(holiday && rule.exceptHoliday)) return {reason:"週"+"日一二三四五六"[wd]+"公休"};
  if (rule.bath) {
    const yesterday = new Date(+date - 1440 * minuteMs);
    const shifted = wd === 3 && [2,4].includes(Math.ceil(yesterday.getUTCDate()/7)) &&
      japanDaysOff[yesterday.getUTCFullYear()]?.includes(wallDay(yesterday).slice(5).replace("-",""));
    if ((wd === 2 && [2,4].includes(week) && !holiday) || shifted) return {reason:"浴場休息日"};
  }
  let hours = rule.byMonth?.[month] || rule.hours;
  if (rule.cleaning && wd === 3 && week === 4) hours = "12:00-"+hours.split("-")[1];
  if (rule.daylight) {
    const winter = [11,12,1,2].includes(month);
    return {hours:winter?"07:00-16:30":"07:00-17:30", day:true};
  }
  if (rule.outdoor) return {outdoor:true};
  return hours ? {hours,last:rule.last} : {reason:"營業待確認"};
}

function availability(s, date, stay) {
  const h = calendarFor(s,date);
  if (h.outdoor || h.reason) return h;
  if (h.hours === "00:00-24:00" && !s.schedule?.dates) return h;
  const arrival = toMinutes(clockAt(date));
  const spans = h.hours.split(",").map(pair=>pair.split("-").map(toMinutes));
  const span = spans.find(([start,end])=>arrival >= start && arrival < end);
  if (!span) {
    const next = spans.find(([start])=>start > arrival);
    h.reason = next ? (arrival < spans[0][0] ? "尚未開門" : "午休中") : "已結束營業";
  } else if (h.last && arrival > toMinutes(h.last)) h.reason = "已過最後入場或點餐";
  else if (arrival + stay > span[1]) h.reason = "打烊前時間不足";
  if (h.day && h.reason) h.reason = "建議改在白天走";
  return h;
}

// Back route turns around at the westernmost included stop. Front route loops
// along opposite sides of 292. A skipped side trip adds neither time nor distance.
function walkLeg(route, cfg, prev, s) {
  if (!prev) return 0;
  const pos = p => route === "station_back" ? cfg.west[currentKagaStartKey][p.id] ?? p.from : p.from;
  let minutes = Math.abs(pos(prev) - pos(s));
  if (route === "station_front") {
    if (prev.id===0 && currentKagaStartKey === "matsugaoka") minutes += 6;
    if (prev.id===9) {
      const directMinutes={1:3,2:12,3:4,4:6,5:8,6:15,7:18,8:12,10:4};
      if (directMinutes[s.id]) return directMinutes[s.id];
    }
    if (prev.id === 5 && [1,3,4,10].includes(s.id)) return ({1:9,3:10,4:5,10:7})[s.id];
    if (prev.id === 2 && [6,8,4,10,1,3].includes(s.id)) minutes -= 3;
  }
  return Math.max(1, (minutes || 1) + (prev.spur || 0) + (s.spur || 0));
}

function buildPlan(key, at = planState.at || japanNow(), all = planState.all, direct = "", saved = null) {
  const cfg = kagaRoutesConfig[key], rows=[], skipped=[];
  const depart = new Date(at+":00Z");
  const meal = saved?.meal ?? planState.meal;
  const pickingMeal = meal.startsWith(key+"-");
  let elapsed=0, walking=0;
  for (const s of cfg.stops) {
    const prev = rows[rows.length-1]?.stop;
    const leg = walkLeg(key,cfg,prev,s);
    const eta = new Date(+depart + (elapsed+leg)*minuteMs);
    const stay = s.schedule?.meal && pickingMeal ? (meal===key+"-"+s.id ? 40 : 5) : s.visit ?? 5;
    const status = availability(s, direct && stopIdentity(s) === direct ? depart : eta, stay);
    const row = {stop:s,leg,stay,eta:clockAt(eta),date:wallDay(eta),...status};
    if (!all && (saved ? saved.manual.includes(stopIdentity(s)) : manualSkips.has(at.slice(0,10)+key+s.id))) {
      row.reason="本次手動略過";
      row.manual=true;
    }
    if (row.reason && !all) { skipped.push(row); continue; }
    rows.push(row);
    elapsed += leg+stay;
    walking += leg;
  }
  return {key,at,all,meal,rows,skipped,elapsed,walking,finish:clockAt(new Date(+depart + elapsed*minuteMs)),direct};
}

function onward(plan, i) {
  const {key,rows}=plan, s=rows[i]?.stop, dest=rows[i+1], n=dest?.stop;
  if (!s) return "";
  if (s.walkDirection && s.walkDirection !== s.approach) return s.walkDirection;
  if (!n) {
    if (key==="station_front" && [2,6,7,8].includes(s.id)) return "本段在此結束。沿縣道 292 往西走，循加賀温泉駅指標回南口。";
    if (key==="station_front" && s.id===9) return "已到南口廣場。搭車請看站內時刻表。";
    const cfg=kagaRoutesConfig[key];
    if (stopIdentity(s)!==stopIdentity(cfg.stops.at(-1))) {
      return "本次在「"+shortStopName(s)+"」結束。請依目前位置確認回程路線與班次。";
    }
    return cfg.finish;
  }
  let text = n.approach || "沿公共人行道走，依地圖確認入口。";
  if (key==="station_back") {
    const toEast = [7,6,9].includes(n.id) || currentKagaStartKey==="matsugaoka" && [1,2].includes(n.id);
    if (s.id===8) text = "沿來路往南回松が丘通，"+(toEast?"左轉向東。"+text:"右轉往西，沿人行道直走到中央公園口，循入口指標進入步道。");
    if (toEast && [0,1,3,4,5,8].includes(s.id)) {
      const turn = "沿松が丘通東行，往白山台口方向走。";
      text = s.id===8 ? text.replace("左轉向東。","左轉。"+turn) : turn+text;
    }
    if (s.id===2 && n.id===1) text="從工作室回到住宅區道路，往松が丘一丁目走，到 14-7 門前公道。";
    if (s.id===1 && n.id===2) text="沿白山台住宅街的公道，依門牌往 87-92 工作室走。";
    if (n.id===8 && s.id!==4) text="沿松が丘通往中央公園方向西行，進入二丁目後循地圖右轉北上約 200 公尺，店在左側。";
  }
  if (key==="station_front") {
    if (s.id===0 && currentKagaStartKey==="matsugaoka") text="先沿松が丘通往東到白山台口。"+text;
    if (s.id===9 && n.id===2) text="走到站前路口，循行穿線到縣道 292 南側。"+text;
    if (s.id===9 && n.id===8) text="從南口走到縣道 292，留在靠車站的北側，往東走過水路，找 Frespo 對面的 Welcia。";
    if (s.id===9 && n.id===6) text="到站前路口後沿縣道 292 北側往東，接近加賀温泉駅東口時找 Champion 咖哩。";
    if (s.id===9 && n.id===4) text="沿南口廣場外側往縣道 292 走，在站前路口北側找 COCO’S。";
    if (s.id===5 && n.id===4) text="往東回站前路口，循行穿線到北側的 COCO’S。";
    if (s.id===5 && [7,6,8].includes(n.id)) text="出店後沿南側人行道往東。"+text;
    if (s.id===9 && n.id===10) text="出南口，沿巴士廣場行人通道走，循加賀市美術館指標到正門。";
    if (s.id===9 && n.id===7) text="在站前路口過到縣道 292 南側，沿路往東。"+n.approach;
    if (s.id===7) text="沿縣道 147 向北回東口路口。"+text;
    if (s.id===7 && n.id===6) text="沿縣道 147 向北回到加賀温泉駅東口，依行人號誌往作見町ニ46-1 的 Champion 咖哩走。";
    if (s.id===6 && n.id===8) text="沿縣道 292 北側往西，找 Frespo 對面的藍色 Welcia 招牌。";
    if (s.id===2 && n.id===8) text="回縣道 292，沿路到行穿線過到北側，找 Frespo 對面的 Welcia。";
    if ([2,7,6,8].includes(s.id) && [1,3,10].includes(n.id)) text="回縣道 292 北側，往西走到加賀温泉駅前路口。"+text;
    if (s.id===1 && n.id===3) text="留在 ABIO 一樓，往行李寄放櫃檯走，找「T・Beans」。";
  }
  // 略過中間站後，原先的指引可能從未造訪的地點起步。
  if (!isKagaStationRoute(key)) {
    const route=kagaRoutesConfig[key].stops;
    const prev=route[route.findIndex(t=>stopIdentity(t)===stopIdentity(n))-1];
    if (!prev || stopIdentity(prev)!==stopIdentity(s)) text="已略過中間站，請用「導航到下一站」確認從這裡出發的路線。";
  }
  if (key==="yamanaka" && s.id===1 && n.id===4) text="從蟋蟀橋下到鶴仙溪遊步道，沿溪往下游走到綾取橋。";
  if (key==="yamashiro" && s.id===0 && n.id===1) text="沿湯之曲輪旁的街道往「いろは草庵」，從木造寓所外的入口進館。";
  return shortStopName(n)+"・約 "+dest.leg+" 分鐘。"+text;
}
