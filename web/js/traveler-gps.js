// Explicit foreground tracking. The last accepted fix is held only while tracking.
const travelerGPS = (() => {
  let watch=null, session=0, path="", baseline, total=0;
  const active=()=>watch!==null;
  function status(text) {
    const el=$("trSignal");
    el.hidden=!text;
    el.textContent=text;
    $("trGPS").textContent=active()?"停止 GPS":"開啟 GPS 計程";
    $("trGPS").setAttribute("aria-pressed",String(active()));
  }
  function stop(message="") {
    session++;
    if (active()) navigator.geolocation?.clearWatch(watch);
    watch=null; baseline=null;
    status(message);
  }
  function check() {
    if (active() && (currentViewId!=="view-walk" || document.hidden || path!==travelLog.route())) {
      stop("已停止 GPS 計程。本次記錄 "+travelLog.label(total)+"。");
    }
  }
  function toggle(update) {
    if (active()) return stop("已停止 GPS 計程。本次記錄 "+travelLog.label(total)+"。");
    const denied="目前無法定位，可改用到站打卡估算里程。";
    if (!navigator.geolocation?.watchPosition) return status(denied);
    const token=++session;
    path=travelLog.route();
    total=0;
    try {
      watch=navigator.geolocation.watchPosition(pos=>{
        if(token!==session) return;
        check();
        if(!active()) return;
        const {latitude:x,longitude:y,accuracy:acc,speed}=pos.coords, time=pos.timestamp;
        if (![x,y,acc,time].every(Number.isFinite) || acc>30 || acc<=0 || speed>3.2) {
          baseline=null;
          return status("訊號不穩或移動太快，暫停累積。");
        }
        const next={x,y,time,acc};
        if (!baseline || time-baseline.time>120000) {
          baseline=next;
          return status("GPS 已定位，請保持走讀頁在前景。只記距離，不存座標。");
        }
        const dt=(time-baseline.time)/1000;
        if (dt<=0) return;
        const meters=travelLog.distance(baseline.x,baseline.y,x,y);
        if (meters<Math.max(6,acc,baseline.acc)) return;
        baseline=next;
        if (meters/dt>3.2) return status("這段移動太快，未計入步行里程。");
        total+=Math.round(meters);
        const notice=travelLog.recordGPS(Math.round(meters));
        status("GPS 計程中 · 本次 "+travelLog.label(total)+"，切到背景會停止。");
        update(notice);
      },err=>{
        if(token!==session) return;
        if (err.code===1) stop(denied);
        else status("正在等待定位，可先使用到站打卡。");
      },{enableHighAccuracy:true,maximumAge:0,timeout:20000});
      status("等待 GPS 定位，只記距離，不存座標。");
    } catch { stop(denied); }
  }
  return {check,active,toggle,stop};
})();
