// ============================================================================
// js/auth.js — 策展人三重權限驗證（密碼視窗 / ?admin= 書籤 / 底部連點手勢）
// ============================================================================
let pendingCuratorTarget = "inline";
let secretTapCount = 0;
let secretTapTimer = null;

function getCuratorPassword() {
  const key = getStorageKey("curatorPassword", "lw_curator_password_v1");
  try {
    const p = localStorage.getItem(key);
    if (p?.trim()) return p.trim();
  } catch {}
  return APP_CONFIG.auth?.defaultPassword || "2026";
}

function saveNewCuratorPassword() {
  const inp = $("curatorNewPwdInput");
  const val = inp?.value.trim();
  if (!val) { alert("請輸入要設定的新通行密碼！"); return; }
  const key = getStorageKey("curatorPassword", "lw_curator_password_v1");
  try { localStorage.setItem(key, val); } catch {}
  inp.value = "";
  playDqFanfare();
  alert(`✅ 已將策展人通行密碼更新為：「${val}」！\n專屬書籤網址：?admin=${val}`);
}

function checkUrlCuratorAutoUnlock() {
  try {
    if (!window.location?.search) return;
    const p = new URLSearchParams(window.location.search);
    const paramNames = APP_CONFIG.auth?.urlParams || ["admin", "edit"];
    const tok = paramNames.map(k => p.get(k)).find(Boolean);
    if (tok && tok.trim() === getCuratorPassword()) isCuratorUnlocked = true;
  } catch {}
}

function handleSecretFooterTap() {
  const ac = APP_CONFIG.auth || {};
  const needed = ac.secretTapCount ?? 5;
  const windowMs = ac.secretTapWindowMs ?? 1800;
  secretTapCount++;
  clearTimeout(secretTapTimer);
  if (secretTapCount >= needed) {
    secretTapCount = 0;
    openCuratorAuthModal("inline");
    return;
  }
  secretTapTimer = setTimeout(() => { secretTapCount = 0; }, windowMs);
}

function syncCuratorUiState() {
  toggleHidden("curatorLockedBar", isCuratorUnlocked);
  toggleHidden("curatorUnlockedBar", !isCuratorUnlocked);
  toggleHidden("homeBannerUploadLabel", !isCuratorUnlocked);
  toggleHidden("inlineEditHintBar", !inlineEditEnabled);
  toggleActive("inlineEditToggleBtn", inlineEditEnabled);
  setText("inlineEditToggleBtn", inlineEditEnabled ? "✓ 完成「畫面直接編輯」" : "✏️ 開啟「畫面直接編輯」");
}

function openCuratorAuthModal(targetMode = "inline") {
  pendingCuratorTarget = targetMode;
  if (isCuratorUnlocked) {
    targetMode === "studio" ? openFeaturePage("studio") : toggleInlineEditMode();
    return;
  }
  toggleHidden("curatorAuthErrorMsg", true);
  if ($("curatorAuthPwdInput")) $("curatorAuthPwdInput").value = "";
  toggleHidden("curatorAuthModal", false);
  setTimeout(() => $("curatorAuthPwdInput")?.focus?.(), APP_CONFIG.auth?.focusDelayMs ?? 60);
}

function closeCuratorAuthModal() { toggleHidden("curatorAuthModal", true); }

function confirmCuratorAuth(chosenMode) {
  const mode = chosenMode || pendingCuratorTarget || "inline";
  const entered = $("curatorAuthPwdInput")?.value.trim() || "";
  if (entered !== getCuratorPassword()) { toggleHidden("curatorAuthErrorMsg", false); return; }

  isCuratorUnlocked = true;
  closeCuratorAuthModal();
  playDqFanfare();
  syncCuratorUiState();

  if (mode === "studio") {
    inlineEditEnabled = false;
    document.body.classList.remove("inline-edit-mode");
    applyInlineEditState();
    syncCuratorUiState();
    openFeaturePage("studio");
  } else if (!inlineEditEnabled) {
    toggleInlineEditMode();
  }
}

function requestCuratorStudioPage() {
  if (!isCuratorUnlocked) { openCuratorAuthModal("studio"); return; }
  if (inlineEditEnabled) {
    inlineEditEnabled = false;
    document.body.classList.remove("inline-edit-mode");
    applyInlineEditState();
    syncCuratorUiState();
  }
  openFeaturePage("studio");
}

function lockCuratorMode() {
  inlineEditEnabled = false;
  isCuratorUnlocked = false;
  document.body.classList.remove("inline-edit-mode");
  applyInlineEditState();
  syncCuratorUiState();
  if (currentViewId === "view-studio") goToHubScreen();
  playDqTextBlip();
}
