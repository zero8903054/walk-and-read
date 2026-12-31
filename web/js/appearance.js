// Regional conditions only. The planning date, device time zone and GPS never affect the theme.
const appearance = { mode: "auto", region: "", records: new Map(), pending: null };
const appearanceKey = "lw_palette_v1";
const paletteNames = () => APP_CONFIG.appearance.palettes;

function weatherKind(code) {
  if ([71,73,75,77,85,86].includes(code)) return ["snow","下雪"];
  if ([95,96,97,99].includes(code)) return ["rain","雷雨"];
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return ["rain","下雨"];
  if ([45,48].includes(code)) return ["cloud","有霧"];
  if (code === 3) return ["cloud","陰天"];
  if (code === 2) return ["cloud","多雲"];
  if (code === 0 || code === 1) return ["sun","晴天"];
  return ["",""];
}

// Approximate local sunrise/sunset from seasonal declination and the equation of time.
// Only needed when the matching daily ephemeris cannot be loaded. Minutes after midnight JST.
function estimateDaylight(date, region) {
  const day = 1 + (Date.parse(date+"T00:00Z") - Date.parse(date.slice(0,4)+"-01-01T00:00Z")) / 86400000;
  const rad = Math.PI / 180, g = 2 * Math.PI * (day-1) / 365;
  const lat = region.latitude * rad;
  const decl = .006918 - .399912*Math.cos(g) + .070257*Math.sin(g)
    - .006758*Math.cos(2*g) + .000907*Math.sin(2*g) - .002697*Math.cos(3*g) + .00148*Math.sin(3*g);
  const eq = 229.18 * (.000075 + .001868*Math.cos(g) - .032077*Math.sin(g)
    - .014615*Math.cos(2*g) - .040849*Math.sin(2*g));
  const noon = 720 + 4*(135-region.longitude) - eq;
  const arc = 4 * Math.acos((Math.cos(90.833*rad)-Math.sin(lat)*Math.sin(decl)) /
    (Math.cos(lat)*Math.cos(decl))) / rad;
  return [Math.round(noon-arc), Math.round(noon+arc)];
}

function localSky(at, region, data) {
  const cfg = APP_CONFIG.appearance;
  const date = at.slice(0,10), now = toMinutes(at.slice(11));
  const clock = v => typeof v === "string" && v.startsWith(date+"T") &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(v.slice(11)) ? toMinutes(v.slice(11)) : NaN;
  const daily = data?.daily, c = data?.current;
  let rise = clock(daily?.sunrise?.[0]), set = clock(daily?.sunset?.[0]);
  const estimated = !(rise < set);
  if (estimated) [rise,set] = estimateDaylight(date,region);
  const age = now - clock(c?.time);
  const valid = age >= -5 && age <= cfg.maxAgeMinutes;
  const [kind, description] = weatherKind(valid ? c.weather_code : null);
  const watts = valid && Number.isFinite(c.shortwave_radiation) ? c.shortwave_radiation : null;
  const temperature = valid && Number.isFinite(c.temperature_2m) ? Math.round(c.temperature_2m)+"°C" : "";
  const near = cfg.twilightMinutes;
  const phase = now < rise-near || now >= set+near ? "night" :
    now < rise+near || now >= set-near ? "dusk" : "day";
  let theme = phase;
  if (phase === "day") {
    if (kind === "snow" || kind === "rain") theme = kind;
    else if (watts >= cfg.highSunWatts) theme = "sun";
    else if (kind === "cloud" || (watts !== null && watts < cfg.mutedSunWatts)) theme = "cloud";
  }
  return {phase,theme,rise,set,estimated,kind,description,temperature,watts,
    stamp: valid ? c.time.slice(11) : "", phaseLabel: phase==="night"?"夜間":phase==="day"?"白天":now<720?"清晨":"黃昏"};
}

function skyIcon(theme) {
  const cloud = '<path d="M6 16a4 4 0 0 1-.5-8 6 6 0 0 1 11.7.7A3.7 3.7 0 1 1 18 16Z"/>';
  const icons = {
    day:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    night:'<path d="M20.8 14.5A9 9 0 0 1 9.5 3.2a9 9 0 1 0 11.3 11.3ZM17 3v5m-2.5-2.5h5"/>',
    dusk:'<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3 7l2 2m14 0 2-2"/>',
    cloud, rain:cloud+'<path d="m7 19-1 2m6-2-1 3m6-3-1 2"/>',
    snow:'<path d="M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>'
  };
  return '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[theme] || icons.day)+'</svg>';
}

function paintSky() {
  const {mode,region,records,pending} = appearance;
  const regionData = APP_CONFIG.appearance.regions[region];
  const sky = localSky(japanNow(),regionData,records.get(region)?.data);
  const auto = mode === "auto", choice = auto ? sky.theme : mode;
  const root = document.documentElement;
  root.dataset.palette = choice;
  root.dataset.sky = auto ? sky.kind : "";
  root.dataset.light = auto ? sky.phase : choice;
  const meta = $("themeColor");
  if (meta && window.getComputedStyle) {
    const color = window.getComputedStyle(root).getPropertyValue("--bg-card").trim();
    if (color) meta.content = color;
  }
  const place = regionData.label;
  const condition = sky.description ? [sky.description,sky.temperature].filter(Boolean).join(" ") : sky.phaseLabel;
  const icon = sky.kind === "sun" && sky.phase !== "day" ? sky.phase : sky.kind || sky.phase;
  setHtml("skyIcon",skyIcon(auto ? icon : choice));
  setText("skyLabel",auto ? place+" · "+condition : "固定 · "+paletteNames()[choice]);
  setText("skyAction",auto ? "自動配色" : "更換配色");
  const time = n => String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const detail = sky.description ? condition+" · "+sky.stamp+" 日本時間" : pending ? "正在取得天氣…" : "未取得天氣，依日出日落配色";
  setText("skySummary", auto ? place+" · "+detail : "已固定為「"+paletteNames()[choice]+"」，暫停查詢天氣。");
  setText("skyHours",place+" · "+(sky.estimated?"約 ":"")+"日出 "+time(sky.rise)+"　日落 "+time(sky.set));
  setText("autoChoice","目前為"+paletteNames()[sky.theme]+(sky.watts===null?"":" · 日照 "+Math.round(sky.watts)+" W/m²"));
  toggleHidden("autoChoice",!auto);
  toggleHidden("skyRetry",!auto || !!sky.description || !!pending || !APP_CONFIG.appearance.endpoint || !window.fetch);
  document.querySelectorAll("[data-palette-choice]").forEach(el=>{
    el.setAttribute("aria-pressed",String(el.dataset.paletteChoice===mode));
  });
}

async function refreshSky(force = false) {
  if (!appearance.region) return;
  const cfg = APP_CONFIG.appearance, region = currentArea;
  const record = appearance.records.get(region) || {};
  if (appearance.region !== region || appearance.mode !== "auto") {
    appearance.pending?.abort();
    appearance.pending = null;
    appearance.region = region;
  }
  const now = Date.now();
  if (appearance.mode !== "auto" || appearance.pending || !window.fetch || !cfg.endpoint ||
    (!force && record.next > now && record.date === japanNow().slice(0,10))) {
    paintSky();
    return;
  }
  const {latitude,longitude} = cfg.regions[region];
  const controller = appearance.pending = new AbortController();
  const timer = setTimeout(()=>controller.abort(),cfg.timeoutMs);
  const query = new URLSearchParams({latitude,longitude,timezone:"Asia/Tokyo",forecast_days:1,
    current:"weather_code,temperature_2m,shortwave_radiation",daily:"sunrise,sunset"});
  paintSky();
  let ok = false;
  try {
    const res = await window.fetch(cfg.endpoint+"?"+query, {signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if (!res.ok) throw Error("Weather unavailable");
    const data = await res.json();
    if (appearance.pending !== controller || controller.signal.aborted) return;
    if (localSky(japanNow(),cfg.regions[region],data).description) {
      record.data = data;
      ok = true;
    }
  } catch { /* Keep only time-valid cached conditions. Daylight works offline. */ }
  finally {
    clearTimeout(timer);
    if (appearance.pending === controller) {
      appearance.pending = null;
      record.next = now + minuteMs*(ok ? cfg.refreshMinutes : cfg.retryMinutes);
      record.date = japanNow().slice(0,10);
      appearance.records.set(region,record);
      paintSky();
    }
  }
}

function choosePalette(mode) {
  if (typeof mode!=="string" || !Object.hasOwn(paletteNames(), mode)) return;
  appearance.mode = mode;
  lsSet(appearanceKey,mode);
  toggleHidden("paletteStorage",lsGet(appearanceKey)===mode);
  refreshSky();
}

function initAppearance() {
  if (!document.documentElement) return;
  const mode = lsGet(appearanceKey);
  appearance.mode = typeof mode==="string" && Object.hasOwn(paletteNames(),mode) ? mode : "auto";
  appearance.region = currentArea;
  refreshSky();
  const visible = () => { if (!document.hidden) refreshSky(); };
  window.setInterval(visible,minuteMs);
  document.addEventListener("visibilitychange",visible);
  window.addEventListener("pageshow",visible);
  window.addEventListener("online",()=>refreshSky(true));
}
