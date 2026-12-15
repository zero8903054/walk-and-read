// ============================================================================
// js/data-loader.js — 外部 JSON 設定、路線資料、圖示與日本 SVG 地圖載入器
// ============================================================================
let APP_CONFIG = {};
let ICON_DATA = { uiColor: "#e6d8a8", landmarkColor: "#a8c8e0", uiKeys: [], bindings: {}, paths: {} };
let JAPAN_MAP_SVG = "";
let shimokitaConfig = {};
let shimokitaStops = [];
let kagaRoutesConfig = {};
let kagaSecondHomeVariants = {};
let kagaBackIndividualStops = [];
let kagaFrontIndividualStops = [];

const sfcUiUrls = {};
const sfcLandmarkUrls = {};

function svgToDataUrl(svgContent, color) {
  const fill = color || ICON_DATA.uiColor || "#e6d8a8";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">${svgContent.replace(/CURRENT_COLOR/g, fill)}</svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

async function fetchWithRetry(url, mode = "json", retries = 2) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url);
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
  const [kagaStation, kagaOnsen, mapSvg] = await Promise.all([
    fetchWithRetry("data/kaga-station.json", "json"),
    fetchWithRetry("data/kaga-onsen.json", "json"),
    fetchWithRetry("assets/japan-map.svg", "text")
  ]);

  APP_CONFIG = cfg;
  ICON_DATA = icons;
  JAPAN_MAP_SVG = mapSvg;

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
  const paths = ICON_DATA.paths || {};
  const uiKeys = ICON_DATA.uiKeys || [];
  const uiColor = ICON_DATA.uiColor || "#e6d8a8";
  const lmColor = ICON_DATA.landmarkColor || "#a8c8e0";

  uiKeys.forEach(k => {
    if (paths[k]) sfcUiUrls[k] = svgToDataUrl(paths[k], uiColor);
  });
  Object.keys(paths).forEach(k => {
    if (!sfcUiUrls[k]) sfcLandmarkUrls[k] = svgToDataUrl(paths[k], lmColor);
  });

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
