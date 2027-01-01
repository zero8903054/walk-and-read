// Reader controls remain separate from the curator's editable labels.
function readerDialogs() {
  const choices = Object.entries(paletteNames()).map(([key,name]) =>
    `<button data-palette-choice="${key}" onclick="choosePalette('${key}')" aria-pressed="false">
      <span class="sample" data-palette="${key}">${skyIcon(key)}</span>
      <span>${name}<small id="${key==="auto"?"autoChoice":"sample-"+key}"></small></span>
    </button>`).join("");
  const dialog = (key,title,content) => `
    <dialog id="${key}" data-no-inline-edit="true" class="reader-dialog" aria-labelledby="${key}Title">
      <div class="reader-head">
        <h2 id="${key}Title">${title}</h2>
        <button class="reader-close" aria-label="關閉" onclick="dismissReader('${key}')">${closeMark()}</button>
      </div>
      <div class="reader-content">${content}</div>
    </dialog>`;
  return dialog("paletteDialog","走讀配色",`
    <p id="skySummary" role="status"></p>
    <p id="skyHours"></p>
    <button class="reader-link hidden" id="skyRetry" onclick="refreshSky(true)">重新取得天氣</button>
    <div class="palette-grid">${choices}</div>
    <p class="reader-note">自動配色依走讀地區現在的天氣和日照變化，不用開定位。點色票即可固定顏色。</p>
    <p id="paletteStorage" class="reader-note hidden">這個瀏覽器無法儲存偏好，配色只在本次開啟時有效。</p>
    <p class="reader-source">天氣資料由 <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a> 提供，約每 15 分鐘更新。</p>
    <button class="reader-done pill-primary" onclick="dismissReader('paletteDialog')">完成</button>`) +
    dialog("helpDialog","走讀說明",'<div id="helpSteps"></div>') +
    dialog("finishDialog","結局與提問",`
      <article id="finishStory"></article>
      <button class="reader-done pill-primary" id="finishReading" onclick="dismissReader('finishDialog');leavePubToNextStop(true)">已讀完，領取紀念書</button>
      <button class="reader-done dq-btn" onclick="dismissReader('finishDialog')">回到原畫面</button>`) +
    dialog("storyDialog","加賀故事",`
      <div id="storyToolbar">
        <button id="storySpeak" class="tape-key" onclick="toggleEdition()">朗讀全篇</button>
        <button class="reader-link" onclick="jumpStoryEnd()">看結尾議題 ↓</button>
        <span id="storyVoiceNote"></span>
      </div>
      <article id="storyPages"></article>`) +
    dialog("accessDialog","交通方式",'<div id="accessBody"></div>') +
    dialog("originDialog","更換出發地",`
      <p id="originInfo"></p>
      <button id="originConfirm" class="reader-done pill-primary" onclick="confirmOrigin()"></button>
      <button class="reader-done dq-btn" onclick="dismissReader('originDialog')">保留目前的行程</button>`);
}

function readerHelp() {
  const kaga = currentArea === "kaga";
  const steps = {
    "view-home":["第一次走讀",[
      ["先選地區","在加賀先選出發地和時間，在下北澤可直接選路線。自己散步不用站號。"],
      ["挑一條想走的路","按「去第一站」看起點。到現場再開始播放。"],
      ["到了再按「開始走讀」","戴上耳機，確認眼前的景物和畫面相符，再按播放。"],
      ["建立旅人","點首頁的走讀護照，取一個 ID、選散步角色。每走 1 公里升一級。暫時不取名也可以先走。"],
      ["跟同行者會合","請對方點走讀頁的「站號」，把三位數告訴你。回首頁輸入後，每個人各自播放。"]
    ]],
    "view-departure":["怎麼設定出發？",[
      ["選民宿","點選白山台或松が丘。看到勾選符號，就代表選好了。"],
      ["用日本時間規劃","現在要走就按「現在出發」。想先排行程，分別點日期和時間修改，再按「查看走讀路線」。"],
      ["留時間吃飯","展開「用餐與店休設定」可預留 40 分鐘。預設會略過趕不上的店家。"]
    ]],
    "view-routes":kaga ? ["怎麼安排行程？",[
      ["從第一站開始","按「去第一站」查看站位。想從中途開始，展開路線下的「看行程」再點站名。"],
      ["想先聽一個故事","展開「交通方式・看行程・故事」，選「讀／聽全篇」可直接看整條路線、聽完整故事或跳到結尾議題。走讀時若略過站點，會補上前情。"],
      ["選出發地","按上方「修改出發設定」選擇民宿，再展開路線按「交通方式」看站牌、車資和下車後的步行指引。"],
      ["選出發時間","按「修改出發設定」修改時間。前、後站填離開民宿的時間，其他路線填抵達第一站的時間。點「現在出發」可切回現在。"],
      ["看哪些店趕得上","系統用預計抵達和停留時間篩選。到出發設定展開「用餐與店休設定」，按「看全部」也會列出休息中的店。臨時店休請以現場為準。"],
      ["臨時遇到店休","在行程中按「略過」可重算，想加回來就到下方按「恢復」。"]
    ]] : ["下北澤怎麼走？",[
      ["先看交通方式","從新宿或澀谷搭車，在下北澤站小田急東口廣場集合。"],
      ["只想看其中一本書","進入「地圖」，用右上角的選單篩選作品，再點想去的站。"]
    ]],
    "view-walk":["怎麼邊走邊聽？",[
      ["先確認方向","先看「站在這裡」，展開下方的地標和方向。「聽指引」只會念出出發提示，按「開始走讀」才會播放故事。"],
      ["到站打卡","每到一站就蓋章。當天相鄰兩站都打卡，可獲得預估里程。GPS 計程需自行開啟，已記錄的路段不再加預估里程。指定景點會送裝飾。"],
      ["中途停下來","按中間的「暫停」保留播放位置，再按「繼續」接著聽。想從頭聽，展開「停止、重播與選段」，按「重播本站」。"],
      ["下一站要自己切換","按右邊的「下一站」換站，按左邊的「上一站」往回走。只想聽本站最後一段，請按進度條旁的「跳到收尾」。"],
      ["邀朋友一起聽","點本站右上角的站號，讓對方從首頁輸入。兩邊的播放時間各自控制。"]
    ]],
    "view-map":["怎麼看地圖？",[
      ["左右滑動站名","點一站就能預覽，正在播的故事會繼續。也能從下方的站點清單選。"],
      ["想走過去","點「步行導航」會另開 Google 地圖，需要網路。"],
      ["想改聽這一站","按「從這站走讀」會換站並停止原本的旁白。要接著聽原來的故事，點頂端的小播放器。"]
    ]],
    "view-guide":["怎麼讀手冊？",[
      ["邊看邊聽","開手冊時旁白會繼續，按「回到本站走讀」就能回播放器。"],
      ["打開導讀","點「展開閱讀」看全文，點下方導讀標題展開背景故事。"],
      ["更換站點",kaga?"點行程裡的站名會切到該站，並停止原本的旁白。":"想換站，請到「走讀」頁最上方選站。"]
    ]],
    "view-discuss":["怎麼留下散步紀錄？",[
      ["文字與照片","在「文字與打卡」輸入心得後按送出。點相機選照片，選好就會直接加到紀錄。"],
      ["誰看得到？","只在同一瀏覽器內顯示。加賀各路線共用，下北澤按站點分開。語音區提供操作示範。"],
      ["回到故事","進討論會暫停旁白。回「走讀」按播放，就能接著聽。"]
    ]],
    "view-studio":["策展人操作",[
      ["修改前先備份","先匯出 JSON 再調整站點。編輯會儲存在目前的瀏覽器。"],
      ["回到走讀","完成後按「上鎖」，就能用旅客的畫面檢查結果。"]
    ]]
  };
  const [title,items] = steps[currentViewId] || steps["view-home"];
  setText("helpDialogTitle",title);
  setHtml("helpSteps",`${items.map(([heading,body],i)=>
    `<details class="fold" name="help-topic" ${i===0?"open":""}><summary>${heading}</summary><p>${body}</p></details>`).join("")}
    <details><summary>聽不到聲音？</summary>
      <p>確認上方顯示「有聲」，再用「旁白」試聽，檢查手機音量和耳機。切換聲音後請再按播放。若裝置無法朗讀，仍可以看字幕。</p>
    </details>
    <details><summary>畫面太亮或太暗？</summary>
      <p>點頂部的配色列，白天戶外可選「強光」，暗處可選「夜讀」。點「自動配色」就會恢復跟著天氣變化。</p>
    </details>
    <button class="reader-done pill-primary" onclick="dismissReader('helpDialog')">回到目前畫面</button>`);
}

function showReader(id) {
  if (id==="helpDialog") readerHelp();
  if (id==="paletteDialog") refreshSky();
  if (id==="originDialog") {
    const other = currentKagaStartKey === "hakusandai" ? "松が丘" : "白山台";
    setText("originInfo","改從"+other+"民宿出發後，會停止播放、重排行程，並從第一站開始。");
    setText("originConfirm","改從"+other+"出發");
  }
  const dialog = $(id);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open","");
  dialog.scrollTop = 0;
  dialog.onclick = e => { if (e.target === dialog) dismissReader(id); };
}

function dismissReader(id) {
  if (id==="storyDialog") stopEdition();
  const dialog = $(id);
  if (dialog.close) dialog.close();
  else dialog.removeAttribute("open");
}

function confirmOrigin() {
  dismissReader("originDialog");
  toggleQuickKagaStart();
}

// Existing editable controls are non-native. Keep keyboard access after dynamic re-rendering.
function enableReaderKeys() {
  document.addEventListener("keydown",e=>{
    if (e.key === "Escape") {
      const dialog = document.querySelector("dialog[open]");
      if (dialog) {
        if (!dialog.close) dismissReader(dialog.id);
        return;
      }
      if (!$("voiceModal").classList.contains("hidden")) closeVoiceModal();
      else closeAllBottomSheets();
      return;
    }
    if (e.key!==" " && e.key!=="Enter") return;
    if (e.target.matches?.('div[role="button"]') && !e.target.isContentEditable && !e.target.onkeydown) {
      e.preventDefault();
      e.target.click();
    }
  });
}

function syncReaderControls() {
  document.querySelectorAll('div[role="button"]').forEach(el=>{el.tabIndex=0;});
  const home = currentViewId === "view-home", routes = currentViewId === "view-routes";
  const departure = currentViewId==="view-departure";
  $("btnBackHierarchy")?.setAttribute("aria-label",routes || (departure && departureFromHome) ? "返回首頁" :
    currentViewId==="view-studio" ? "返回走讀" : "返回路線清單");
  $("topBar")?.setAttribute("data-level",home ? "home" : routes || departure ? "routes" : "feature");
  FEATURE_TABS.forEach(key=>{
    const el = $("tabBtn-"+key);
    if (currentViewId==="view-"+key) el?.setAttribute("aria-current","page");
    else el?.removeAttribute("aria-current");
  });
  refreshSky();
}

function updateWalkHints() {
  const last = curStopIdx === questStops.length-1;
  const muted = !sound8BitOn;
  const captions = muted || (!walkTrack?.url && (walkTrack?.captions || !window.speechSynthesis));
  const ending = atStoryEnd() && !activePlan.finalHeard ? "讀完結局，領取紀念書" : "完成走讀，領取紀念書";
  syncRecorder(last,ending);
  const next = last ? ending : "前往下一站";
  setText("btnLeavePub",next);
  $("btnLeavePub")?.setAttribute("aria-label",last ? ending : next+"，"+shortStopName(questStops[curStopIdx+1]));
  const prompt = curStage==="ready" ? (muted?"確認站位後，按「靜音播放」看字幕。":"確認站位後，按中間的「開始走讀」。") :
    curStage==="arrived" ? (last?"這是最後一站，聽完可領取紀念書。":"下一站 · "+shortStopName(questStops[curStopIdx+1])) :
    !isPlaying ? "已暫停。按「繼續」接著聽。" :
    "看地圖或手冊時，旁白會繼續播放。";
  const captionHint = muted ? "靜音中，正在顯示字幕。想聽旁白，點上方「靜音」再按「繼續」。" :
    "裝置無法朗讀，已改用字幕。點「展開閱讀」看全文。";
  setText("walkHint",captions && isPlaying && curStage==="walking" ? captionHint : prompt);
}

function syncSoundButton() {
  setHtml("soundBtn",(sound8BitOn?"🔊":"🔇")+"<span>"+(sound8BitOn?"有聲":"靜音")+"</span>");
  $("soundBtn")?.setAttribute("aria-pressed",String(sound8BitOn));
  $("soundBtn")?.setAttribute("aria-label",sound8BitOn?"目前有聲，點此靜音":"目前靜音，點此開啟聲音");
  const tts = !!window.speechSynthesis;
  setText("soundNote", !tts ? "這個瀏覽器無法朗讀，可用字幕走讀或在站點加入錄音。" :
    sound8BitOn ? "選聲音、調整語速後，按下方試聽。":"目前靜音，請先開啟聲音再試聽。");
  toggleHidden("voicePreview",!tts || !sound8BitOn);
  toggleHidden("voiceParams",!tts);
  toggleHidden("voiceUnmute",sound8BitOn);
  toggleHidden("btnSpeakOrientation",!tts || curStage!=="ready");
  setTapeKey("btnSpeakOrientation","play",sound8BitOn?"聽指引":"開聲試聽",sound8BitOn?"聽指引":"開啟聲音聽指引");
  updateWalkHints();
}
