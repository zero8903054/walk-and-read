// ============================================================================
// js/dom.js — 精簡 DOM 存取與狀態切換工具
// ============================================================================
const $ = id => document.getElementById(id);
const setText = (id, val) => { const el = $(id); if (el) el.textContent = val; };
const setHtml = (id, val) => { const el = $(id); if (el) el.innerHTML = val; };
const getText = id => { const el = $(id); return el ? el.textContent.trim() : ""; };
const getHtml = id => { const el = $(id); return el ? el.innerHTML.trim() : ""; };
const toggleHidden = (id, flag) => { const el = $(id); if (el) el.classList.toggle("hidden", flag); };
const toggleActive = (id, flag) => { const el = $(id); if (el) el.classList.toggle("active", flag); };
