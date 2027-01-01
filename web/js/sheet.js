// ============================================================================
// js/sheet.js — 共用底部抽屜（Bottom Sheet）與漸進式展開收合控制器
// ============================================================================
function openBottomSheet(sheetId) {
  closeAllBottomSheets();
  const el = $(sheetId);
  if (!el) return;
  el.classList.remove("hidden");
  el.classList.add("sheet-open");
}

function closeBottomSheet(sheetId) {
  const el = $(sheetId);
  if (!el) return;
  el.classList.add("hidden");
  el.classList.remove("sheet-open");
}

function closeAllBottomSheets() {
  document.querySelectorAll?.("[data-sheet='true']").forEach(el => {
    el.classList.add("hidden");
    el.classList.remove("sheet-open");
  });
}

function toggleExpandBlock(bodyId, btnId, moreLabel, lessLabel) {
  const body = $(bodyId);
  if (!body) return;
  const ui = APP_CONFIG.ui || {};
  const mode = body.getAttribute("data-expandable") || "hidden";
  const more = moreLabel || body.getAttribute("data-more-text") || ui.expandMoreText || "展開閱讀 ▾";
  const less = lessLabel || body.getAttribute("data-less-text") || ui.expandLessText || "收合 ▴";

  let isExpanded = false;
  if (mode === "clamp") {
    const clampCls = body.getAttribute("data-clamp-class") || "line-clamp-3";
    const stillClamped = body.classList.toggle(clampCls);
    isExpanded = !stillClamped;
  } else {
    const nowHidden = body.classList.toggle("hidden");
    isExpanded = !nowHidden;
  }
  if (btnId) {
    setText(btnId, isExpanded ? less : more);
    const trigger = $(btnId)?.closest?.("button") || $(btnId);
    trigger?.setAttribute("aria-controls",bodyId);
    trigger?.setAttribute("aria-expanded",String(isExpanded));
  }
}

function setAllExpandBlocksForEdit(expand) {
  document.querySelectorAll?.("[data-expandable]").forEach(body => {
    const mode = body.getAttribute("data-expandable") || "hidden";
    const btnId = body.getAttribute("data-toggle-btn");
    const ui = APP_CONFIG.ui || {};
    const more = body.getAttribute("data-more-text") || ui.expandMoreText || "展開閱讀 ▾";
    const less = body.getAttribute("data-less-text") || ui.expandLessText || "收合 ▴";

    if (mode === "clamp") {
      const clampCls = body.getAttribute("data-clamp-class") || "line-clamp-3";
      body.classList.toggle(clampCls, !expand);
    } else {
      body.classList.toggle("hidden", !expand);
    }
    if (btnId) {
      setText(btnId, expand ? less : more);
      const trigger = $(btnId)?.closest?.("button") || $(btnId);
      trigger?.setAttribute("aria-controls",body.id);
      trigger?.setAttribute("aria-expanded",String(expand));
    }
  });
}
