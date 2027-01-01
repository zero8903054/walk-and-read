// ============================================================================
// js/inline-edit.js — 全站點字直接編輯（WYSIWYG）點擊攔截與自動展開收合區
// ============================================================================
document.addEventListener("click", e => {
  if (!inlineEditEnabled) return;
  if (e.target.getAttribute?.("data-sheet") === "true") return;
  if (e.target.closest?.("[data-no-inline-edit='true'], #inlineEditHintBar, #bottomTabBar, [data-sheet-close='true']")) return;
  e.stopImmediatePropagation();
  e.stopPropagation();
  if (e.target.closest?.("a, label, svg")) e.preventDefault();
}, true);

function convertMainButtonsToEditableDivs() {
  document.querySelectorAll?.("#mainViewport button:not([data-no-inline-edit='true'])").forEach(btn => {
    if (btn.closest("#view-studio, #bottomTabBar, [data-no-inline-edit='true']")) return;
    const div = document.createElement("div");
    div.setAttribute("role", "button");
    div.tabIndex=0;
    ["id", "class", "style", "title", "onclick", "aria-label", "aria-pressed"].forEach(a => {
      const v = btn.getAttribute?.(a);
      if (v) div.setAttribute(a, v);
    });
    div.onclick = btn.onclick;
    div.innerHTML = btn.innerHTML;
    btn.parentNode?.replaceChild(div, btn);
  });
}

function updateCurrentStopTitleInline(newTitle) {
  const s = questStops[curStopIdx];
  if (!s) return;
  s.title = newTitle;
  setText("walkWindowTag", shortStopName(s));
  setText("pubStopName", `📍 ${s.title.split("（")[0]}`);
  syncStopDropdowns();
  persistCurrentStops();
  renderInlineAllStopsEditor();
}

function renderInlineAllStopsEditor() {
  const listEl = $("inlineAllStopsInputsList");
  if (!listEl) return;
  listEl.innerHTML = "";
  questStops.forEach((st, idx) => {
    const row = document.createElement("div");
    row.className = "flex items-center gap-1.5";
    row.innerHTML = `
      <span class="text-[#e6d8a8] font-num w-10 shrink-0">第${idx + 1}站</span>
      <input type="text" value="${(st.title || "").replace(/"/g, "&quot;")}"
        class="flex-1 bg-[#0e131d] border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:border-[#a8d5ba] focus:outline-none" />
    `;
    row.querySelector("input").oninput = ev => {
      const val = ev.target.value;
      questStops[idx].title = val;
      if (idx === curStopIdx) {
        if ($("inlineCurrStopTitleInput")) $("inlineCurrStopTitleInput").value = val;
        setText("walkWindowTag", shortStopName(questStops[idx]));
        setText("pubStopName", `📍 ${val.split("（")[0]}`);
      }
      syncStopDropdowns();
      persistCurrentStops();
    };
    listEl.appendChild(row);
  });
}

function syncInlineEditsToState(id, el) {
  const s = questStops[curStopIdx];
  if (s) {
    const txt = el.textContent.trim();
    if (id === "walkWindowTag") { const t = txt.replace(/[❖]/g, "").trim(); if (t) { s.title = t; syncStopDropdowns(); renderInlineAllStopsEditor(); } }
    if (id === "pubStopName" && currentArea === "shimokita") { const t = txt.replace("📍", "").trim(); if (t) { s.title = t; syncStopDropdowns(); renderInlineAllStopsEditor(); } }
    if (id === "walkBookTag") s.bookName = txt;
    if (id === "walkCoordTag") s.coord = txt;
    if (id === "walkSeePoint") s.seePoint = txt;
    if (id === "walkStandPoint") s.standPoint = txt;
    if (id === "walkDirection") { s.walkDirection = txt; setText("walkCompactDirText", txt); }
    if (id === "walkMetaHours") s.hours = txt;
    if (id === "walkMetaHoliday") s.holiday = txt;
    if (id === "walkMetaServices") s.services = txt;
    if (id === "dqDialogText") { if (curStage === "arrived") s.arrival = el.innerText; else s.intro = el.innerText; }
    if (id === "mirrorDescText") { mirrorMode === "now" ? (s.nowDesc = txt) : (s.pastDesc = txt); }
    if (id === "pubQuoteText") s.quote = txt;
    if (id === "pubQuestionText") s.question = txt.replace(/^💡\s*/, "");
    persistCurrentStops();
  }
  persistCurrentGuideAndTitles();
  saveAllCustomButtonLabels();
  populateGuideStudioForm();
  populateStudioFields(curStopIdx);
}

function applyInlineEditState() {
  if (inlineEditEnabled) convertMainButtonsToEditableDivs();
  setAllExpandBlocksForEdit(inlineEditEnabled);
  toggleHidden("questStopSelect", inlineEditEnabled);
  toggleHidden("inlineCurrStopTitleInput", !inlineEditEnabled);
  toggleHidden("inlineAllStopsEditorBox", !inlineEditEnabled);
  if (inlineEditEnabled && questStops[curStopIdx]) {
    if ($("inlineCurrStopTitleInput")) $("inlineCurrStopTitleInput").value = questStops[curStopIdx].title;
    renderInlineAllStopsEditor();
  }

  [...extraEditableIds, ...editableButtonIds].forEach(id => {
    if (PROTECTED_RUNTIME_IDS.has(id)) return;
    const el = $(id);
    if (!el || el.getAttribute?.("data-no-inline-edit") === "true") return;
    if (inlineEditEnabled) {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("data-editable", "true");
      const onSave = () => {
        if (id.startsWith("routeCardTitle-")) {
          const rk = id.replace("routeCardTitle-", "");
          if (kagaRoutesConfig[rk]) kagaRoutesConfig[rk].routeName = el.textContent.trim();
        }
        if (editableButtonIds.includes(id)) saveSingleCustomLabel(id, el.innerHTML);
        syncInlineEditsToState(id, el);
      };
      el.oninput = onSave;
      el.onblur = onSave;
    } else {
      el.removeAttribute("contenteditable");
      el.removeAttribute("data-editable");
    }
  });

  // A visitor never needs the editor's tree walk. On leaving edit mode clear its own markers.
  if (!inlineEditEnabled) {
    document.querySelectorAll?.('[data-editable="true"]').forEach(tag => {
      tag.removeAttribute("contenteditable");
      tag.removeAttribute("data-editable");
    });
    return;
  }
  document.querySelectorAll?.(".dq-title-tag, #mainViewport div, #mainViewport span, #mainViewport p, #mainViewport blockquote, #mainViewport a, #mainViewport b").forEach(tag => {
    if (!tag?.getAttribute) return;
    if (tag.id && PROTECTED_RUNTIME_IDS.has(tag.id)) return;
    if (tag.closest?.("#inlineEditHintBar, #view-studio, #bottomTabBar, [data-no-inline-edit='true'], svg, select")) return;
    if (tag.children?.length > 0 && tag.querySelector?.("div, img, p, blockquote, select, input, iframe, svg")) return;
    if (tag.parentElement?.closest?.("[contenteditable='true']")) return;
    if (!(tag.textContent || "").trim()) return;
    tag.setAttribute("contenteditable", "true");
    tag.setAttribute("data-editable", "true");
    if (!tag.onblur) {
      const saveNode = () => {
        if (tag.id) saveSingleCustomLabel(tag.id, tag.innerHTML);
        persistCurrentGuideAndTitles();
        saveAllCustomButtonLabels();
      };
      tag.oninput = saveNode;
      tag.onblur = saveNode;
    }
  });
}

function toggleInlineEditMode() {
  if (!isCuratorUnlocked) { openCuratorAuthModal("inline"); return; }
  if (!inlineEditEnabled) {
    stopWalkAudio();
    curStage = "ready";
    prepareKagaEditor();
  }
  inlineEditEnabled = !inlineEditEnabled;
  document.body.classList.toggle("inline-edit-mode", inlineEditEnabled);
  if (inlineEditEnabled && currentViewId === "view-studio") goToHubScreen();
  syncCuratorUiState();
  applyInlineEditState();
  if (currentViewId === "view-walk") renderWalkView();
}
