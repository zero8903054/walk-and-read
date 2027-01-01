// Transport comes before the first walk stop. No stop IDs, ETA offsets or narration are added.
const accessLinks = {
  station:"https://www.tabimati.net/asset/FAQ/station_map",
  bus:"https://tabimati.net/rosen_bus_new/",
  local:"https://www.hokutetsu.co.jp/route-bus/timetable/",
  can:"https://www.kaga-canbus.jp/",
  canTime:"https://www.kaga-canbus.jp/pdf/timetable_2610.pdf",
  rail:"https://www.ishikawa-railway.jp/station/kaga_onsen/",
  tokyo:"https://timetable.jr-odekake.net/station-timetable/2653006001",
  shimo:"https://theater-festival.honda-geki.com/access/"
};
const transitNames = {
  station_back:"後站・松が丘",station_front:"前站・作見町",yamanaka:"山中溫泉",
  yamashiro:"山代溫泉",katayamazu:"片山津溫泉",hashitate:"橋立",daishoji:"大聖寺",shimokita_main:"下北澤"
};
const accessMap = (from,to,mode="walking") => "https://www.google.com/maps/dir/?api=1&travelmode="+mode+
  "&origin="+encodeURIComponent(from)+"&destination="+encodeURIComponent(to);
const stationNorth = "石川県 加賀温泉駅 北口 日本海口";
const boarding = "出南口左轉。";
const localPayment = "上車抽整理券，快到站時按鈴。依車前螢幕上的票號備好零錢，下車時連同整理券一起投進司機旁的收費箱。不能刷 Suica 或 ICOCA。";
const stationPassage = "進北口「日本海口」，沿閘門外的自由通路走到南口「温泉中央口」，不用買月台票。";

function innAccess(origin=currentKagaStartKey) {
  const a=origin==="hakusandai";
  const home=kagaRoutesConfig.station_front.startVariants[origin];
  const south=kagaFrontIndividualStops.find(s=>s.id===9);
  return {
    name:home.shortTitle,address:home.gmapQuery,minutes:(south?.from||10)+(a?0:6),
    stop:a?"白山台":"松が丘一丁目",
    approach:(a?"從白山台住宅街走到白山台口。":"先沿松が丘通往東，走到白山台口。")+"循「加賀温泉駅 北口」指標下坡。"
  };
}

// Keys correspond to permanent stop IDs, including alternative starts after closures.
function rideToFirst(key,id) {
  if (key==="yamanaka") {
    const [stop,near,price]=({
      1:["こおろぎ橋","往木橋入口約 350 公尺。",510],
      2:["ゆげ街道","往商店街約 150 公尺。"],
      6:["菊の湯前","沿街往「芭蕉の館」約 100 公尺。"],
      0:["菊の湯前","往山中座廣場走約 50 公尺。"]
    })[id] || ["菊の湯前","從山中座一側依步行導航進入街區，溪谷步道封閉時勿進入。"];
    return {stop,near,summary:"2 號站牌 · 栢野方向",heading:"2 號站牌｜温泉山中線",
      board:boarding+"選車頭寫「栢野」的班次，才會繼續開進溫泉街。",
      fare:price || (stop==="菊の湯前"?470:null),duration:stop==="菊の湯前"?"約 34 分":"約 35 分",
      extra:id===0?"若只到「山中温泉バスターミナル」，在終點下車，步行約 500 公尺到菊之湯。":"只到「山中温泉バスターミナル」的車不會到這一站。"};
  }
  if (key==="yamashiro") {
    const kiln=id===5;
    return {stop:kiln?"山代温泉東口":"山代温泉",summary:"2 號站牌 · 山代溫泉",heading:"2 號站牌｜温泉山中線",
      board:boarding+"搭往「山中温泉」或「栢野」的車，兩種都經過山代。",
      near:kiln?"循窯跡展示館指標走約 400 公尺。":id===0?"往湯之曲輪走約 250 公尺，找兩層木造的「古総湯」。":
        id===1?"往「いろは草庵」走約 400 公尺。":"往湯之曲輪方向，依下方導航找到第一站。",
      extra:kiln?"窯跡展示館在東口一帶。":"「山代温泉東口」會先到。繼續坐到「山代温泉」再下車。",duration:kiln?"約 10 分":"約 13 分",fare:290};
  }
  if (key==="katayamazu") {
    const [stop,near,min]=({
      2:["片山津温泉","往愛染寺參道走約 200 公尺，最後一段上坡。",11],
      3:["片山津５区","往砂走公園足湯走約 50 公尺。",13],
      4:["片山津５区","往湯の元公園走約 450 公尺，再看浮橋是否開放。",13],
      0:["総湯前","往湖邊玻璃外牆的總湯走約 50 公尺。",12],
      1:["雪の科学館前","循科學館指標走約 150 公尺。",16]
    })[id]||["片山津温泉","下車後按下方導航步行。",11];
    return {stop,near,summary:"1 號站牌 · 片山津溫泉",heading:"1 號站牌｜温泉片山津線",
      board:boarding+"選往「片山津温泉」的車。1 號也有其他路線，先看車頭。",duration:"約 "+min+" 分",fare:290,
      extra:id===2?"「片山津町」之後才是「片山津温泉」，請留意多一個「温泉」。":"這是循環線，回車站前先確認班次與方向。"};
  }
  if (key==="hashitate") {
    const [stop,near]=({
      2:["④ 北前船主屋敷 蔵六園","走約 50 公尺到門前，先確認當日是否開園。"],
      1:["⑥ 橋立漁港","沿港邊公道走，避開拍賣與作業區。"],
      4:["⑦ 尼御前岬","由一般道路步行約 500 公尺到岬角。"]
    })[id]||["⑤ 北前船の里資料館",id===0?"走約 100 公尺到資料館。":"往老街走約 100 公尺，找紅瓦與石牆。"];
    return {stop,near,summary:"3 號 CANBUS · 海線",heading:"3 號站牌｜CANBUS 海まわり",
      board:"出南口左轉，往 ABIO 商場走約 50 公尺。搭「海まわり」線，從前門上車，單次票上車時直接投幣，快到站時按鈴。",
      duration:"依班次不同",fare:500,extra:"上車站牌是 3 號，圈圈裡是下車站編號。時刻表 S1 要由下往上讀，S2～S5 由上往下讀。上車前也先查回程。"};
  }
  return {stop:"大聖寺",summary:"IR 普通列車 · 1 站",heading:"IR いしかわ鉄道｜福井方向",
    board:"在站內找「IRいしかわ鉄道」售票機，買到「大聖寺」的票。從在來線閘門進站，看電子看板搭福井方向的普通列車。",
    near:id===2?"出站往山ノ下寺院群走約 750 公尺，約 10 分鐘到實性院。":id===3?"往山ノ下寺院群走約 650 公尺到全昌寺。":"出站後按下方導航，直接走到這次的第一站。",
    duration:"約 4 分",fare:220,extra:"只坐一站。回程搭金澤方向、停靠「加賀温泉」的普通列車。"};
}

function accessButton(key,plan) {
  const start=plan?.rows[0]?.stop;
  const summary=key==="shimokita_main"?"新宿轉小田急 · 下北澤東口":
    isKagaStationRoute(key)?(key==="station_front"?"步行穿過車站到南口":"民宿門口直接起走"):
    rideToFirst(key,start?.id).summary;
  return `<button class="access-open" type="button" data-access="${key}" aria-haspopup="dialog"
    aria-controls="accessDialog" aria-label="${transitNames[key]}交通方式，${summary}" onclick="openAccess('${key}')">
    <b>交通方式</b><span>${summary}</span><i aria-hidden="true">›</i></button>`;
}

function accessStep(title,description,links="") {
  return `<li><div><h3>${safeText(title)}</h3><p>${safeText(description)}</p>
    ${links?`<div class="access-links">${links}</div>`:""}</div></li>`;
}
function accessExtra(title,content) {
  return `<details><summary>${safeText(title)}</summary>${content}</details>`;
}
function innToStation(home,rail=false) {
  return accessStep("從"+home.name+"到加賀溫泉站",home.approach+(rail?"進北口「日本海口」，沿自由通路找在來線閘門。":stationPassage)+
    "到"+(rail?"站內":"南口")+"預留約 "+home.minutes+" 分鐘，另留候車時間。",
    planLink(accessMap(home.address,stationNorth),"民宿走到北口")+planLink(accessLinks.station,"車站平面圖"));
}

function localWalkSteps(key,plan,home) {
  const front=key==="station_front", next=plan.rows[1]?.stop;
  const steps=accessStep("在民宿門口開始","第一站就在"+home.name+"（"+home.address+"）。在門前公道確認站位，再按「開始走讀」。")+
    (front?accessStep("走到車站北口",home.approach,planLink(accessMap(home.address,stationNorth),"步行到北口"))+
      accessStep("從北口穿到南口",stationPassage+"從民宿到南口步行約 "+home.minutes+" 分鐘。到廣場再切換下一站。",planLink(accessLinks.station,"車站平面圖")):
      accessStep("第一段怎麼走",onward(plan,0),next?planLink(accessMap(home.address,next.gmapQuery),"步行到下一站"):"")+
      accessStep("走到北口後怎麼回來","終點是日本海口。回民宿可沿白山台口方向上坡，想搭計程車就走自由通路，出南口右轉。",planLink(accessMap(stationNorth,home.address),"步行回民宿")));
  return `<ol>${steps}</ol>`;
}

function tokyoSteps(home) {
  const other=innAccess(currentKagaStartKey==="hakusandai"?"matsugaoka":"hakusandai");
  return "<ol>"+accessStep("從加賀出發，先到東京",home.approach+"進北口後找北陸新幹線閘門，請選終點為「東京」的直達班次。已在東京可從下一步開始。",
    planLink(accessMap(home.address,stationNorth),home.name+"到北口")+planLink(accessMap(other.address,stationNorth),other.name+"到北口")+planLink(accessLinks.tokyo,"新幹線時刻表"))+
    accessStep("東京站轉 JR 中央線快速","搭往新宿方向的快速列車。在「新宿」下車，循小田急線指標換車。")+
    accessStep("新宿搭小田急線到下北沢","選有停「下北沢」的列車，約 11 分鐘後，下車往「東口」閘門外的廣場。從澀谷出發也可搭京王井之頭線，出「京王中央口」後步行到小田急東口廣場。",
      planLink(accessLinks.shimo,"交通與出口")+planLink(walkingUrl("下北沢駅 小田急 東口"),"找東口廣場"))+"</ol>";
}

function accessOptions(key,first,ride,home) {
  const train=key==="daishoji",can=key==="hashitate";
  const sign=train?"IR 大聖寺駅":ride.stop.replace(/^[④⑤⑥⑦] /,"");
  const change=can?planLink(accessLinks.can,"CANBUS 官網")+planLink(accessLinks.canTime,"海線班次表"):
    train?planLink(accessLinks.rail,"IR 車站與時刻表"):planLink(accessLinks.bus,"公車班次與車資");
  const near=train?"大聖寺駅":sign+" バス停 石川県加賀市";
  const steps=innToStation(home,train)+
    accessStep(ride.heading,ride.board+(train||can?"":"現金搭車，先抽整理券，下車投幣。不收 Suica、ICOCA。"),change)+
    accessStep("在「"+ride.stop+"」下車",ride.near+(ride.extra?" "+ride.extra:""),
      planLink(accessMap(near,first.gmapQuery),"下車走到第一站")+planLink(walkingUrl(first.gmapQuery),"從現在位置走"));
  let options="<ol>"+steps+"</ol>";
  if (!train && !can) options+=accessExtra("第一次搭？怎麼付車資、問司機？",
    "<p>"+localPayment+"</p><p>上車前，可以指著這句問司機是否停靠。</p>"+
    `<p lang="ja" class="access-jp">このバスは「${safeText(sign)}」に停まりますか？</p>`);
  const busDirection=train?"大聖寺駅前":"加賀温泉駅";
  const busText=train?"搭往「かが交流プラザさくら」方向的温泉大聖寺線，在「大聖寺駅前」下車，再照第 3 步走。":
    "搭温泉大聖寺線往「加賀温泉駅」，在終點下車，再照第 2 步轉車。";
  options+=accessExtra(train?"從民宿附近搭公車直達大聖寺站":"不想走到車站？可從附近搭公車",
    `<p>先走到「${home.stop}」站。${busText}班次較少，週末、假日和年末年初先核對當天班表。${train||can?localPayment:""}</p>
    <div class="access-links">${planLink(accessMap(home.address,home.stop+" バス停 石川県加賀市"),"找附近站牌")}
    ${planLink(accessLinks.local,"北鐵時刻表")}</div>
    <p class="access-jp" lang="ja">このバスは${busDirection}に行きますか？</p>`);
  options+=accessExtra("計程車或自駕，直接到第一站",
    `<p>可預約計程車到民宿接人，或出加賀溫泉站南口右轉搭車。把這句給司機看。</p>
     <p class="access-jp" lang="ja">${safeText(first.coord)}の近くまでお願いします。</p>
     <p>開車請找合法停車場，最後一段改步行。</p>
     <div class="access-links">${planLink(accessMap(home.address,first.gmapQuery,"driving"),"查開車路線")}
     ${planLink("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(first.gmapQuery+" 周辺 駐車場"),"附近停車場")}</div>`);
  return options;
}

function openAccess(key) {
  if (!Object.hasOwn(transitNames,key)) return;
  const list=currentViewId==="view-routes", tokyo=key==="shimokita_main";
  const home=innAccess(), local=isKagaStationRoute(key);
  const plan=tokyo ? null : list ? buildPlan(key) : activePlan;
  if (!tokyo && plan?.key!==key) return;
  const route=kagaRoutesConfig[key];
  const first=tokyo?shimokitaStops[0]:plan.rows[0]?.stop || route.stops[0];
  const ride=!tokyo && !local ? rideToFirst(key,first.id) : null;
  const noStops=!!plan && !plan.rows.length;
  const heading=tokyo?"下北澤站東口廣場":local?transitNames[key]:shortStopName(first);
  const duration=ride ? "車程"+ride.duration+" · "+(ride.fare?"成人單程 "+ride.fare+" 日圓":"車資見車內運價表"):
    tokyo?"跨縣長途，請另外安排移動時間。":"全程步行，不必搭車。";
  const warning=noStops?"此時段沒有合適站點。下方先列原定起點的交通，請另選時間。":
    plan?.all?"目前列出全部景點，含未開放站點。出發前請確認營業時間。":"";
  const content=tokyo?tokyoSteps(home):local?localWalkSteps(key,plan,home):accessOptions(key,first,ride,home);
  const timeHint=ride && list ? `<div class="access-time">
    <label for="accessArrival">預計幾點到第一站？（日本時間）</label>
    <p>填抵達景點的時間，記得算進候車和下車後步行的時間。套用後，路線清單會依這個時間重排。</p>
    <div><input id="accessArrival" type="datetime-local" value="${plan.at}" required>
    <button type="button" onclick="applyAccessTime('${key}')">套用時間</button></div>
    </div>`:"";
  setText("accessDialogTitle",transitNames[key]+"・交通方式");
  setHtml("accessBody",`<div class="access-summary">
      <small>${safeText(home.name)}出發　${duration}</small>
      ${ride?`<div class="access-route">${safeText(ride.heading.split("｜")[0])} → <span lang="ja">${safeText(ride.stop)}</span></div>`:""}
      <h3>${local?"步行路線":noStops?"原定起點":"第一站"} · ${safeText(heading)}</h3>
      ${warning?`<p class="access-warning">${warning}</p>`:""}
    </div><p id="accessFeedback" role="status"></p>${content}${timeHint}
    <p class="access-foot">交通資料核對至 2026/12/31，步行時間為估算。班次和車資以當日公告為準，地圖需連網。</p>
    <div class="access-next">
      ${list?`<button id="accessContinue" class="step-primary step-forward" onclick="dismissReader('accessDialog');${noStops?"editDeparture()":`selectRouteAndOpenHub('${key}')`}">${noStops?"調整出發時間":"去第一站"}</button>`:""}
      <button class="${list?"step-secondary":"step-primary"}" type="button" onclick="dismissReader('accessDialog')">${list?"回清單":"回到原頁"}</button>
    </div>`);
  if (!$("accessDialog").open) showReader("accessDialog");
  else $("accessDialog").scrollTop=0;
}

function applyAccessTime(key) {
  const input=$("accessArrival");
  if (!input?.value || !input.reportValidity()) return;
  changeDeparture(input.value);
  openAccess(key);
  setText("accessFeedback","已套用 "+dayName(planState.at)+"，請確認更新後的第一站。");
  $("accessDialog").querySelector(".reader-close").focus({preventScroll:true});
}
