// ============================================================================
// js/dom.js — 精簡 DOM 存取、原創圖示文字渲染與狀態切換工具
// ============================================================================
const $ = id => document.getElementById(id);

function setText(id, val) {
  const el = $(id);
  if (!el) return;
  const str = String(val ?? "");
  if (typeof hasMappedEmoji === "function" && hasMappedEmoji(str)) {
    const escaped = str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    el.innerHTML = replaceEmojisWithIcons(escaped);
  } else {
    el.textContent = str;
  }
}

function setHtml(id, val) {
  const el = $(id);
  if (!el) return;
  const str = String(val ?? "");
  el.innerHTML = typeof replaceEmojisWithIcons === "function" ? replaceEmojisWithIcons(str) : str;
}

const getText = id => { const el = $(id); return el ? el.textContent.trim() : ""; };
const getHtml = id => { const el = $(id); return el ? el.innerHTML.trim() : ""; };
const toggleHidden = (id, flag) => { const el = $(id); if (el) el.classList.toggle("hidden", flag); };
const toggleActive = (id, flag) => { const el = $(id); if (el) el.classList.toggle("active", flag); };
