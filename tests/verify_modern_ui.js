// ============================================================================
// tests/verify_modern_ui.js — 方案 A 現代主流 App UI 自動化驗證套件
// ============================================================================
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const rootDir = path.resolve(__dirname, "..");
const webDir = path.join(rootDir, "web");
const stageArg = process.argv.find(a => a.startsWith("--stage="));
const targetStage = stageArg ? parseInt(stageArg.split("=")[1], 10) : 99;

function createMockDomEnv() {
  const elementsById = new Map();
  const expandableEls = [];
  const sheetEls = [];

  function makeEl(id = "", tag = "div", extraAttrs = {}) {
    const classes = new Set();
    const attrs = new Map(Object.entries(extraAttrs));
    let _innerHTML = "";
    let _textContent = "";
    const el = {
      id, tagName: tag.toUpperCase(),
      value: "", src: "", href: "", download: "",
      style: {},
      children: [],
      parentNode: { replaceChild() {} },
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        toggle: (c, f) => {
          const on = f !== undefined ? !!f : !classes.has(c);
          on ? classes.add(c) : classes.delete(c);
          return on;
        },
        contains: c => classes.has(c)
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: k => attrs.has(k) ? attrs.get(k) : null,
      removeAttribute: k => attrs.delete(k),
      appendChild(child) { this.children.push(child); return child; },
      remove() {}, click() {}, focus() {},
      closest: () => null,
      querySelector: () => makeEl("", "input"),
      querySelectorAll: () => [],
      get innerHTML() { return _innerHTML; },
      set innerHTML(v) {
        _innerHTML = String(v);
        _textContent = _innerHTML.replace(/<[^>]+>/g, "");
        registerFromHtml(_innerHTML);
      },
      get textContent() { return _textContent; },
      set textContent(v) { _textContent = String(v); _innerHTML = _textContent; },
      get innerText() { return _textContent; },
      set innerText(v) { _textContent = String(v); }
    };
    return el;
  }

  function registerFromHtml(html) {
    const tagRegex = /<([a-zA-Z0-9]+)([^>]*)>/g;
    let m;
    while ((m = tagRegex.exec(html))) {
      const tag = m[1];
      const attrStr = m[2];
      const idMatch = attrStr.match(/\bid="([^"]+)"/);
      if (!idMatch) continue;
      const id = idMatch[1];
      let el = elementsById.get(id);
      if (!el) {
        el = makeEl(id, tag);
        elementsById.set(id, el);
      }
      const clsMatch = attrStr.match(/\bclass="([^"]+)"/);
      if (clsMatch) clsMatch[1].split(/\s+/).filter(Boolean).forEach(c => el.classList.add(c));
      for (const dm of attrStr.matchAll(/\b(data-[a-z0-9-]+)="([^"]*)"/g)) {
        el.setAttribute(dm[1], dm[2]);
      }
      if (el.getAttribute("data-sheet") === "true" && !sheetEls.includes(el)) sheetEls.push(el);
      if (el.getAttribute("data-expandable") && !expandableEls.includes(el)) expandableEls.push(el);
    }
  }

  const lsStore = new Map();
  lsStore.set("lw_kaga_shared_channel_v1", JSON.stringify({
    crystals: [{ user: "勇者 Yuki (世田谷)", dur: "10s", text: "fake" }],
    chats: [{ user: "Haruka", time: "1m", text: "fake" }]
  }));

  const localStorage = {
    getItem: k => lsStore.has(k) ? lsStore.get(k) : null,
    setItem: (k, v) => lsStore.set(k, String(v)),
    removeItem: k => lsStore.delete(k),
    clear: () => lsStore.clear()
  };

  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Object, Array, Set, Map, Number, String, Boolean, parseInt, parseFloat, encodeURIComponent, URLSearchParams,
    alert: () => {},
    confirm: () => true,
    localStorage,
    SpeechSynthesisUtterance: function(t) { this.text = t; },
    document: {
      body: makeEl("body", "body"),
      getElementById: id => elementsById.get(id) || null,
      createElement: tag => makeEl("", tag),
      querySelectorAll: sel => {
        if (sel.includes("data-sheet")) return sheetEls;
        if (sel.includes("data-expandable")) return expandableEls;
        return [];
      },
      addEventListener: () => {}
    },
    fetch: async relUrl => {
      const raw = fs.readFileSync(path.join(webDir, relUrl), "utf8");
      return { ok: true, status: 200, json: async () => JSON.parse(raw), text: async () => raw };
    }
  };
  sandbox.window = {
    location: { search: "", reload: () => {} },
    scrollTo: () => {},
    addEventListener: () => {},
    speechSynthesis: { getVoices: () => [], cancel: () => {}, speak: () => {} }
  };
  sandbox.self = sandbox.window;
  return { sandbox, elementsById, registerFromHtml, makeEl, sheetEls, expandableEls };
}

async function runStage1() {
  const cfg = JSON.parse(fs.readFileSync(path.join(webDir, "data/config.json"), "utf8"));
  assert(cfg.ui && cfg.ui.defaultRouteTab === "walk", "config.json missing ui.defaultRouteTab='walk'");
  assert(fs.existsSync(path.join(webDir, "js/sheet.js")), "web/js/sheet.js missing");
  const css = fs.readFileSync(path.join(webDir, "css/style.css"), "utf8");
  assert(css.includes(".bottom-tab-bar") && css.includes(".sheet-panel") && css.includes(".play-hero-btn"), "CSS missing modern design system classes");

  const env = createMockDomEnv();
  const ctx = vm.createContext(env.sandbox);
  env.sandbox.APP_CONFIG = cfg;
  vm.runInContext(fs.readFileSync(path.join(webDir, "js/dom.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(webDir, "js/sheet.js"), "utf8"), ctx);

  env.registerFromHtml(`
    <div id="walkDetailSheet" data-sheet="true" class="hidden"></div>
    <div id="mapDirectorySheet" data-sheet="true" class="hidden"></div>
    <div id="guideStageDesc" data-expandable="clamp" data-clamp-class="line-clamp-3" class="line-clamp-3"></div>
    <button id="btnExpandStageDesc">展開閱讀 ▾</button>
    <div id="guideBooksBody" data-expandable="hidden" class="hidden"></div>
  `);

  vm.runInContext('openBottomSheet("walkDetailSheet")', ctx);
  assert(!env.elementsById.get("walkDetailSheet").classList.contains("hidden"), "openBottomSheet failed to unhide");
  assert(env.elementsById.get("walkDetailSheet").classList.contains("sheet-open"), "openBottomSheet missing sheet-open");
  vm.runInContext('closeAllBottomSheets()', ctx);
  assert(env.elementsById.get("walkDetailSheet").classList.contains("hidden"), "closeAllBottomSheets failed");

  vm.runInContext('toggleExpandBlock("guideStageDesc", "btnExpandStageDesc")', ctx);
  assert(!env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "toggleExpandBlock failed to expand clamp");
  vm.runInContext('toggleExpandBlock("guideStageDesc", "btnExpandStageDesc")', ctx);
  assert(env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "toggleExpandBlock failed to re-clamp");

  vm.runInContext('setAllExpandBlocksForEdit(true)', ctx);
  assert(!env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "setAllExpandBlocksForEdit(true) failed on clamp");
  assert(!env.elementsById.get("guideBooksBody").classList.contains("hidden"), "setAllExpandBlocksForEdit(true) failed on hidden");
  vm.runInContext('setAllExpandBlocksForEdit(false)', ctx);
  assert(env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "setAllExpandBlocksForEdit(false) failed to restore clamp");
  assert(env.elementsById.get("guideBooksBody").classList.contains("hidden"), "setAllExpandBlocksForEdit(false) failed to restore hidden");

  console.log("STAGE_1_OK");
}

async function runFullSuite() {
  // Line count audit (all code files <= 300 lines)
  const codeFiles = [
    "index.html",
    "css/style.css",
    ...fs.readdirSync(path.join(webDir, "js")).filter(f => f.endsWith(".js")).map(f => "js/" + f)
  ];
  let maxLines = 0;
  for (const rel of codeFiles) {
    const lines = fs.readFileSync(path.join(webDir, rel), "utf8").split("\n").length;
    if (lines > maxLines) maxLines = lines;
    assert(lines <= 300, `Line limit exceeded: ${rel} has ${lines} lines`);
  }
  console.log("LINE_AUDIT_OK", `files=${codeFiles.length}`, `maxLines=${maxLines}`);

  const jsonFiles = fs.readdirSync(path.join(webDir, "data")).filter(f => f.endsWith(".json"));
  for (const jf of jsonFiles) JSON.parse(fs.readFileSync(path.join(webDir, "data", jf), "utf8"));
  console.log("JSON_AUDIT_OK", jsonFiles.join(","));

  const indexHtml = fs.readFileSync(path.join(webDir, "index.html"), "utf8");
  const scriptOrder = [...indexHtml.matchAll(/<script src="(js\/[^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m => m[1]);
  assert.deepStrictEqual([...scriptOrder].sort(), codeFiles.filter(f => f.startsWith("js/")).sort(),
    "Each JS module must be loaded exactly once in index.html");

  const env = createMockDomEnv();
  env.registerFromHtml(indexHtml);
  const ctx = vm.createContext(env.sandbox);
  for (const rel of scriptOrder) {
    vm.runInContext(fs.readFileSync(path.join(webDir, rel), "utf8"), ctx, { filename: rel });
  }
  await vm.runInContext("initDqApp()", ctx);

  // Stage 2: templates + sheets + handlers
  assert(env.elementsById.get("bottomTabBar"), "Missing #bottomTabBar");
  assert(env.elementsById.get("sheetRoot"), "Missing #sheetRoot");
  assert(env.elementsById.get("walkDetailSheet"), "Missing #walkDetailSheet");
  assert(env.elementsById.get("mapDirectorySheet"), "Missing #mapDirectorySheet");
  if (targetStage === 2) { console.log("STAGE_2_OK"); return; }

  // Verify every inline handler exists
  const allHtml = indexHtml + "\n" + env.elementsById.get("viewsRoot").innerHTML + "\n" + env.elementsById.get("sheetRoot").innerHTML + "\n" + env.elementsById.get("modalRoot").innerHTML;
  const handlers = new Set();
  for (const m of allHtml.matchAll(/on(?:click|change|input|keydown)="([^"]+)"/g)) {
    for (const fn of m[1].matchAll(/\b([a-zA-Z_]\w*)\s*\(/g)) {
      if (fn[1] !== "if") handlers.add(fn[1]);
    }
  }
  for (const h of handlers) {
    assert(typeof ctx[h] === "function", `Missing handler function: ${h}`);
  }
  console.log("HANDLERS_OK", `verified=${handlers.size}`);

  // Stage 3: 3-layer navigation + bottomTabBar + Kaga quick start pill + sheet auto-close
  assert(env.elementsById.get("bottomTabBar").classList.contains("hidden"), "Home must hide bottomTabBar");
  vm.runInContext('enterAreaRoutes("kaga")', ctx);
  assert.strictEqual(vm.runInContext("currentViewId",ctx),"view-departure");
  assert(env.elementsById.get("bottomTabBar").classList.contains("hidden"));
  vm.runInContext("finishDeparture()",ctx);
  assert.strictEqual(vm.runInContext("currentViewId",ctx),"view-routes");
  // Exercise both route headers during opening hours, even when CI runs overnight in Japan.
  vm.runInContext('changeDeparture("2027-01-08T11:00")', ctx);
  assert(env.elementsById.get("bottomTabBar").classList.contains("hidden"), "Routes must hide bottomTabBar");
  assert(!env.elementsById.get("routesCardsContainer").innerHTML.includes("途經站點："), "Route card must NOT dump long stop list");

  vm.runInContext('selectRouteAndOpenHub("station_back")', ctx);
  assert.strictEqual(vm.runInContext("currentViewId", ctx), "view-walk", "Selecting route must land directly on view-walk");
  assert(!env.elementsById.get("bottomTabBar").classList.contains("hidden"), "Feature views must show bottomTabBar");
  assert(env.elementsById.get("tabBtn-walk").classList.contains("active"), "tabBtn-walk must be active");
  assert(!env.elementsById.get("headerStartPill").classList.contains("hidden"), "Kaga station route must show #headerStartPill");

  vm.runInContext("toggleQuickKagaStart()", ctx);
  assert(vm.runInContext("questStops[0].title", ctx).includes("松が丘"), "toggleQuickKagaStart failed to switch to matsugaoka");
  vm.runInContext("toggleQuickKagaStart()", ctx);
  assert(vm.runInContext("questStops[0].title", ctx).includes("白山台"), "toggleQuickKagaStart failed to switch back to hakusandai");

  vm.runInContext('openBottomSheet("walkDetailSheet")', ctx);
  assert(!env.elementsById.get("walkDetailSheet").classList.contains("hidden"));
  vm.runInContext('openFeaturePage("map")', ctx);
  assert(env.elementsById.get("walkDetailSheet").classList.contains("hidden"), "Switching tabs must close open bottom sheets");

  vm.runInContext('selectRouteAndOpenHub("yamanaka")', ctx);
  assert(env.elementsById.get("headerStartPill").classList.contains("hidden"), "Non-station Kaga route must hide #headerStartPill");
  if (targetStage === 3) { console.log("STAGE_3_OK"); return; }

  // Stage 4: Walk-While-Listening (ready -> walking + BGM -> arrived), Map, Discuss, Curator
  vm.runInContext('selectRouteAndOpenHub("station_back")', ctx);
  assert.strictEqual(vm.runInContext("curStage", ctx), "ready", "Selecting route must start in ready orientation state");
  assert(!env.elementsById.get("walkOrientationCard").classList.contains("hidden"), "ready state must show walkOrientationCard");
  assert(env.elementsById.get("walkNarrationBox").classList.contains("hidden"), "ready state must hide narration box until start");
  assert(env.elementsById.get("walkSeePoint").textContent.length > 0, "walkSeePoint must be populated");
  assert(env.elementsById.get("walkStandPoint").textContent.length > 0, "walkStandPoint must be populated");
  assert(env.elementsById.get("walkDirection").textContent.length > 0, "walkDirection must be populated");

  // Start walking narration + BGM toggle test
  vm.runInContext('questStops[0].bgmUrl = "assets/bgm/test.mp3"; startWalkingNarration();', ctx);
  assert.strictEqual(vm.runInContext("curStage", ctx), "walking");
  assert(env.elementsById.get("walkOrientationCard").classList.contains("hidden"), "walking state must collapse full orientation card");
  assert(!env.elementsById.get("walkCompactDirBar").classList.contains("hidden"), "walking state must show 1-line direction bar");
  assert(!env.elementsById.get("walkNarrationBox").classList.contains("hidden"), "walking state must show narration box");
  assert(!env.elementsById.get("walkBgmToggleBtn").classList.contains("hidden"), "BGM toggle must show when stop has bgmUrl");
  vm.runInContext("toggleStopBgm(); toggleStopBgm();", ctx);

  vm.runInContext('forceArriveNow(); switchMirror("past");', ctx);
  assert.strictEqual(vm.runInContext("curStage", ctx), "arrived");
  assert.strictEqual(env.elementsById.get("walkProgressFill").style.width, "100%");
  assert(!env.elementsById.get("rightFrontAlert").classList.contains("hidden"));
  assert(!env.elementsById.get("walkArrivedNextBtn").classList.contains("hidden"));

  vm.runInContext('openFeaturePage("map")', ctx);
  assert(env.elementsById.get("dqMapFilterWrap").classList.contains("hidden"), "Kaga map must hide Shimokita book filter");
  assert(env.elementsById.get("googleMapIframe").src.includes("z=17"));

  // Discuss: Kaga unified shared channel + zero virtual users
  vm.runInContext('openFeaturePage("discuss")', ctx);
  assert.strictEqual(env.elementsById.get("statOnline").textContent, "0");
  env.elementsById.get("dqChatInput").value = "現代版加賀共通留言";
  vm.runInContext("postDqComment()", ctx);
  vm.runInContext("toggleDqMic()", ctx);
  assert.strictEqual(env.elementsById.get("statOnline").textContent, "1");
  vm.runInContext('switchKagaRoute("yamanaka"); openFeaturePage("discuss");', ctx);
  assert(env.elementsById.get("dqTextChatList").innerHTML.includes("現代版加賀共通留言"));
  vm.runInContext("toggleDqMic()", ctx);
  assert.strictEqual(env.elementsById.get("statOnline").textContent, "0");

  // Shimokita 5 stops + filter visible + per-station isolation
  vm.runInContext('enterAreaRoutes("shimokita"); selectRouteAndOpenHub("shimokita_main");', ctx);
  assert.strictEqual(vm.runInContext("questStops.length", ctx), 5);
  vm.runInContext('openFeaturePage("map")', ctx);
  assert(!env.elementsById.get("dqMapFilterWrap").classList.contains("hidden"), "Shimokita map must show book filter");
  vm.runInContext('openFeaturePage("discuss")', ctx);
  env.elementsById.get("dqChatInput").value = "下北澤第一站現代留言";
  vm.runInContext("postDqComment()", ctx);
  assert(env.elementsById.get("dqTextChatList").innerHTML.includes("下北澤第一站現代留言"));
  vm.runInContext("changeStop(1); renderPubView()", ctx);
  assert(!env.elementsById.get("dqTextChatList").innerHTML.includes("下北澤第一站現代留言"));

  // Curator auth + auto-expand + studio CRUD + goToHubScreen alias
  vm.runInContext('openCuratorAuthModal("studio")', ctx);
  env.elementsById.get("curatorAuthPwdInput").value = "2026";
  vm.runInContext('confirmCuratorAuth("studio")', ctx);
  assert.strictEqual(vm.runInContext("isCuratorUnlocked", ctx), true);
  vm.runInContext("goToHubScreen()", ctx);
  assert.strictEqual(vm.runInContext("currentViewId", ctx), "view-walk", "goToHubScreen alias must land on view-walk");
  vm.runInContext("toggleInlineEditMode()", ctx);
  assert.strictEqual(vm.runInContext("inlineEditEnabled", ctx), true);
  assert(!env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "Inline edit must auto-expand clamped blocks");
  vm.runInContext("lockCuratorMode()", ctx);
  assert.strictEqual(vm.runInContext("isCuratorUnlocked", ctx), false);
  assert(env.elementsById.get("guideStageDesc").classList.contains("line-clamp-3"), "Locking must restore clamped blocks");

  // Regression tests for Pro Review findings (Critical #1-#2, Important #1-#5)
  // C1: guideBooksTag must survive boot & setAllExpandBlocksForEdit (btnExpandGuideBooks never overwritten)
  const guideBtn = env.elementsById.get("btnExpandGuideBooks");
  assert(guideBtn && guideBtn.textContent === "", "C1: setText overwrote btnExpandGuideBooks");
  assert(env.elementsById.get("guideBooksChevron")?.textContent === "▾", "C1: guideBooksChevron not updated");
  assert(env.elementsById.get("guideBooksTag")?.textContent.length > 0, "C1: guideBooksTag empty");

  // C2: legacy lw_custom_btn_labels must NEVER overwrite runtime/stateful controls
  env.sandbox.localStorage.setItem("lw_custom_btn_labels", JSON.stringify({
    dqMicBtnLabel: "🔴 通話連線中（舊殘留）",
    walkPlayBtn: "⏸",
    btnForceArrive: "已抵達目的",
    startQuestBtnLabel: "錯誤路線起點"
  }));
  vm.runInContext("loadAllCustomButtonLabels()", ctx);
  assert(!env.elementsById.get("dqMicBtnLabel").textContent.includes("舊殘留"), "C2: loadAllCustomButtonLabels corrupted dqMicBtnLabel");
  assert(env.elementsById.get("walkPlayBtn").textContent !== "⏸", "C2: loadAllCustomButtonLabels corrupted walkPlayBtn");

  // I1: .app-shell must NOT use overflow-hidden (breaks sticky header)
  assert(!indexHtml.includes("app-shell sm:rounded-[28px] overflow-hidden"), "I1: .app-shell overflow-hidden breaks sticky header");

  // I2: switching to Shimokitazawa restores guideIcon-rock & guideIcon-ghost src cleanly
  vm.runInContext('switchArea("shimokita")', ctx);
  assert(env.elementsById.get("guideIcon-rock").src.startsWith("assets/icons/"), "I2: guideIcon-rock src missing after switching to shimokita");
  assert(env.elementsById.get("guideIcon-ghost").src.startsWith("assets/icons/"), "I2: guideIcon-ghost src missing after switching to shimokita");

  // Illustration suite check: all 103 PNG files exist + emoji replacement works in UI & chat
  const iconPngs = fs.readdirSync(path.join(webDir, "assets/icons")).filter(f => f.endsWith(".png"));
  assert.strictEqual(iconPngs.length, 103, `Expected 103 hand-drawn icon PNGs, found ${iconPngs.length}`);
  const replaced = vm.runInContext('replaceEmojisWithIcons("🎙️ 聊天測試 💬 📷 ♨️")', ctx);
  assert(replaced.includes("assets/icons/e_mic.png") && replaced.includes("assets/icons/e_chat.png") && replaced.includes("assets/icons/e_camera.png") && replaced.includes("assets/icons/e_onsen.png"), "replaceEmojisWithIcons failed");
  assert(!/[🎙💬📷♨]/.test(replaced), "Raw emoji remained after replaceEmojisWithIcons");
  assert(env.elementsById.get("viewsRoot").innerHTML.includes("assets/icons/e_eye.png"), "Walk orientation icons not hydrated");
  console.log("INK_ICONS_OK", `pngs=${iconPngs.length}`);

  // I3: header controls & walkPlayBtn & mirror switches must carry data-no-inline-edit="true"
  ["btnBackHierarchy", "topVoiceBtn", "walkPlayBtn", "btnForceArrive", "mirrorNowBtn", "mirrorPastBtn"].forEach(id => {
    assert.strictEqual(env.elementsById.get(id)?.getAttribute("data-no-inline-edit"), "true", `I3: ${id} missing data-no-inline-edit="true"`);
  });

  // I4: changeStop updates #inlineCurrStopTitleInput and active map/discuss views
  vm.runInContext('openFeaturePage("discuss"); changeStop(1);', ctx);
  assert.strictEqual(env.elementsById.get("inlineCurrStopTitleInput").value, vm.runInContext("questStops[curStopIdx].title", ctx), "I4: changeStop did not sync inlineCurrStopTitleInput");

  // I5: Studio header edits persist across openFeaturePage("guide")
  env.elementsById.get("edHeaderTitle").value = "自訂標題測試";
  env.elementsById.get("edHeaderSub").value = "CUSTOM SUB";
  vm.runInContext("saveGuideAndTitlesFromStudio()", ctx);
  assert.strictEqual(env.elementsById.get("headerRegionTitle").textContent, "自訂標題測試", "I5: Studio header title overwritten by openFeaturePage");

  console.log("ALL_MODERN_UI_E2E_TESTS_PASSED");
}

(async () => {
  if (targetStage === 1) await runStage1();
  else {
    await runStage1();
    await runFullSuite();
  }
})().catch(err => {
  console.error("TEST_FAILED", err.message || err);
  process.exit(1);
});
