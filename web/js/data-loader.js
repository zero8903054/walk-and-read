// ============================================================================
// js/data-loader.js — 外部 JSON 設定、路線資料、旅宿手繪圖示與日本地圖載入器
// ============================================================================
let APP_CONFIG = {};
let ICON_DATA = { basePath: "assets/icons/", ext: ".png", uiKeys: [], landmarkKeys: [], bindings: {}, emojiMap: {} };
let JAPAN_MAP_SVG = "";
let shimokitaConfig = {};
let shimokitaStops = [];
let kagaRoutesConfig = {};
let kagaSecondHomeVariants = {};
let kagaBackIndividualStops = [];
let kagaFrontIndividualStops = [];

const sfcUiUrls = {};
const sfcLandmarkUrls = {};
let emojiRegex = null;

function buildEmojiRegex() {
  const keys = Object.keys(ICON_DATA.emojiMap || {}).sort((a, b) => b.length - a.length);
  if (!keys.length) { emojiRegex = null; return; }
  const escaped = keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  emojiRegex = new RegExp(escaped.join("|"), "g");
}

function getIconUrl(key) {
  if (window.WALK_PACK?.icons[key]) return window.WALK_PACK.icons[key];
  return (ICON_DATA.basePath || "assets/icons/") + key + (ICON_DATA.ext || ".png") + "?v=ink10";
}

function ico(key, cls = "ui-ico") {
  return `<img src="${getIconUrl(key)}" class="${cls} always-color" alt="" aria-hidden="true" />`;
}

function hasMappedEmoji(str) {
  if (!emojiRegex || !str) return false;
  emojiRegex.lastIndex = 0;
  return emojiRegex.test(str);
}

function replaceEmojisWithIcons(htmlStr) {
  if (!emojiRegex || !htmlStr) return htmlStr;
  return htmlStr.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, text) => {
    if (tag) return tag;
    return text.replace(emojiRegex, em => {
      const key = ICON_DATA.emojiMap[em];
      return key ? ico(key) : em;
    });
  });
}

function hydrateStaticIcons() {
  setHtml("btnBackHierarchy",wayMark("back"));
  setHtml("readerHelp",ico("help")+"<span>說明</span>");
  setHtml("skyMenuMark",wayMark("down"));
  ["topVoiceBtn", "soundBtn", "curatorBottomSection", "inlineEditHintBar"].forEach(id => {
    const el = $(id);
    if (el && hasMappedEmoji(el.innerHTML)) el.innerHTML = replaceEmojisWithIcons(el.innerHTML);
  });
}

async function fetchWithRetry(url, mode = "json", retries = 2) {
  if (window.WALK_PACK) return window.WALK_PACK.data[url];
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
      return mode === "text" ? await res.text() : await res.json();
    } catch (err) {
      lastErr = err;
      if (i < retries) await new Promise(r => setTimeout(r, 150));
    }
  }
  throw lastErr;
}

async function loadAllAppData() {
  const [cfg, icons, shimo] = await Promise.all([
    fetchWithRetry("data/config.json", "json"),
    fetchWithRetry("data/icons.json", "json"),
    fetchWithRetry("data/shimokitazawa.json", "json")
  ]);
  const [kagaStation, kagaOnsen, mapSvg, stories] = await Promise.all([
    fetchWithRetry("data/kaga-station.json", "json"),
    fetchWithRetry("data/kaga-onsen.json", "json"),
    fetchWithRetry("assets/japan-map.svg", "text"),
    fetchWithRetry("data/kaga-stories.json", "json")
  ]);

  APP_CONFIG = cfg;
  kagaStories = stories;
  ICON_DATA = icons;
  JAPAN_MAP_SVG = mapSvg;
  buildEmojiRegex();

  shimokitaConfig = shimo;
  shimokitaStops = Array.isArray(shimo.stops) ? shimo.stops : [];

  kagaSecondHomeVariants = kagaStation.secondHomeVariants || {};
  kagaBackIndividualStops = kagaStation.backIndividualStops || [];
  kagaFrontIndividualStops = kagaStation.frontIndividualStops || [];
  kagaRoutesConfig = {
    station_back: kagaStation.station_back,
    station_front: kagaStation.station_front,
    ...kagaOnsen
  };
}

function buildAllSfcSprites() {
  (ICON_DATA.uiKeys || []).forEach(k => { sfcUiUrls[k] = getIconUrl(k); });
  (ICON_DATA.landmarkKeys || []).forEach(k => { sfcLandmarkUrls[k] = getIconUrl(k); });

  Object.entries(ICON_DATA.bindings || {}).forEach(([elId, ref]) => {
    const [kind, key] = ref.split(":");
    const url = kind === "ui" ? sfcUiUrls[key] : sfcLandmarkUrls[key];
    const el = $(elId);
    if (el && url) el.src = url;
  });
}

function renderHomeJapanMap() {
  const slot = $("homeJapanMapSlot");
  if (slot && JAPAN_MAP_SVG) slot.innerHTML = JAPAN_MAP_SVG;
}
