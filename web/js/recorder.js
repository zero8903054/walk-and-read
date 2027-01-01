// Recorder symbols use the same 24-unit grid, including in the compact player.
// The illustrated pictogram stays legible over the theme-specific button face.
const tapeSymbols = {
  record: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18",
  play: "M6 4.5Q6 2.5 7.9 3.5L20.2 10.9Q22 12 20.2 13.1L7.9 20.5Q6 21.5 6 19.5Z",
  pause: "M5 4Q5 3 6 3H9Q10 3 10 4V20Q10 21 9 21H6Q5 21 5 20ZM14 4Q14 3 15 3H18Q19 3 19 4V20Q19 21 18 21H15Q14 21 14 20Z",
  stop: "M4 6Q4 4 6 4H18Q20 4 20 6V18Q20 20 18 20H6Q4 20 4 18Z",
  previous: "M3 4H6V20H3ZM20 4.8Q20 3 18.5 4L8 11Q6.5 12 8 13L18.5 20Q20 21 20 19.2Z",
  next: "M21 4H18V20H21ZM4 4.8Q4 3 5.5 4L16 11Q17.5 12 16 13L5.5 20Q4 21 4 19.2Z",
  forward: "M2 5.5Q2 4 3.5 5L12 11V5.5Q12 4 13.5 5L22 11Q23.5 12 22 13L13.5 19Q12 20 12 18.5V13L3.5 19Q2 20 2 18.5Z",
  replay: "M12 1L5 6L12 11V7.5A6 6 0 1 1 6 13.5H3A9 9 0 1 0 12 4.5Z",
  finish: "M3 2H6V22H3ZM7.5 3Q11 1 15 3T22 3V15Q19 17 15 15T7.5 15Z",
  book: "M2 4Q7 2 11 5V21Q7 18 2 20ZM13 5Q17 2 22 4V20Q17 18 13 21Z"
};

function tapeFace(icon,label,labelId="") {
  const id=labelId ? ' id="'+labelId+'"' : "";
  return deckMark(icon)+'<span'+id+'>'+safeText(label)+'</span>';
}

function setTapeKey(id,icon,label,description=label) {
  const el=$(id);
  if (!el) return;
  const labelId=id==="walkPlayBtn" ? "walkPlayLabel" : "";
  // Keep the actual button mounted so keyboard and screen reader focus survive pauses.
  if (el.getAttribute("data-key")!==icon || el.textContent!==label) {
    el.setAttribute("data-key",icon);
    el.innerHTML=tapeFace(icon,label,labelId);
  }
  el.setAttribute("aria-label",description);
}

function syncRecorder(last,ending) {
  const finalText=atStoryEnd() && !activePlan.finalHeard;
  const advanceIcon=last ? finalText?"book":"finish" : "next";
  const advanceLabel=last ? finalText?"讀結局\n領紀念書":"領取紀念書" : "下一站";
  const advanceDescription=last ? ending : "前往下一站，"+shortStopName(questStops[curStopIdx+1]);
  const previous=$("btnPrevStop");
  if (previous) previous.disabled=curStopIdx===0;
  if ($("cmdStage-ready")) $("cmdStage-ready").disabled=curStage==="ready";
  setTapeKey("btnPrevStop","previous","上一站",curStopIdx>0 ?
    "上一站，"+shortStopName(questStops[curStopIdx-1]) : "上一站，已在第一站");
  for (const id of ["btnNextStop","walkArrivedNextBtn"]) {
    setTapeKey(id,advanceIcon,advanceLabel,advanceDescription);
  }
  setTapeKey("walkStartBtn","play",sound8BitOn?"開始走讀":"靜音播放",
    sound8BitOn?"開始走讀":"開始走讀，靜音播放字幕");
  const icon=isPlaying ? "pause" : walkTrack ? "play" : "replay";
  const label=isPlaying ? "暫停" : walkTrack ? "繼續" :
    curStage==="arrived" ? (atStoryEnd()?"重聽結局":"重聽收尾") : "重播本站";
  const description=walkTrack ? label+"朗讀" : label;
  setTapeKey("walkPlayBtn",icon,label,description);
  if (walkTrack) setTapeKey("miniPlay",icon,label,description);
  setTapeKey("btnForceArrive","forward",atStoryEnd()?"跳到結局":"跳到收尾");
  setTapeKey("cmdStage-ready","stop","停止播放");
  setTapeKey("cmdStage-walking","replay","重播本站");
  setTapeKey("cmdStage-arrived","forward",atStoryEnd()?"播結局":"播收尾");
}

// Selecting a segment closes the drawer. Keep the new text and its controls in view.
function selectTapeStage(stage) {
  runWalkStage(stage);
  window.scrollTo?.(0,0);
  $(stage==="ready"?"walkStartBtn":"walkPlayBtn")?.focus?.({preventScroll:true});
}

function changeTapeStop(delta) {
  if (delta===1 && curStopIdx===questStops.length-1) {
    leavePubToNextStop();
    return;
  }
  if (curStopIdx+delta<0) return;
  changeStop(delta);
  window.scrollTo?.(0,0);
  $("walkStartBtn")?.focus?.({preventScroll:true});
}
