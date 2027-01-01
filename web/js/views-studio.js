// ============================================================================
// js/views-studio.js — 策展人後台專頁與三大彈窗模板掛載器（現代深色版）
// ============================================================================
function buildStudioViewHtml() {
  const pwdDefault = APP_CONFIG.auth?.defaultPassword || "2026";
  const w = APP_CONFIG.walk || {};
  return `
    <section id="view-studio" class="space-y-3.5 hidden">
      <div class="dq-window-gold p-4 space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-sm font-bold text-[#e6d8a8]">🛠️ 策展人後台管理</span>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button onclick="toggleInlineEditMode()" class="px-2.5 py-1 rounded-full bg-[#a8d5ba]/15 text-[#a8d5ba] text-[11px] font-semibold">✏️ 畫面改字</button>
            <button onclick="downloadQuestJson()" class="px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-[11px]">⬇️ JSON</button>
            <button onclick="resetAllCustomEdits()" class="px-2.5 py-1 rounded-full bg-white/10 text-[#deb3c8] text-[11px]">↺ 重設</button>
            <button onclick="lockCuratorMode()" class="px-2.5 py-1 rounded-full bg-white/10 text-[#e6d8a8] text-[11px]">🔒 上鎖</button>
          </div>
        </div>
        <div class="p-3 rounded-xl bg-[#0e131d] border border-white/10 space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="font-semibold text-[#a8d5ba]">🔑 編輯通行密碼</span>
            <div class="flex items-center gap-1.5">
              <input id="curatorNewPwdInput" type="text" placeholder="新密碼（預設 ${pwdDefault}）" class="bg-[#141923] border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white w-36" />
              <button onclick="saveNewCuratorPassword()" class="pill-primary py-1 px-3 text-xs">更新</button>
            </div>
          </div>
          <div class="text-[11px] text-slate-400">書籤快速解鎖：網址後方加上 <code class="text-[#e6d8a8]">?admin=你的密碼</code></div>
        </div>
      </div>

      <div class="app-card p-4 space-y-3 text-xs">
        <div class="text-xs font-bold text-[#e6d8a8]">A. 編輯手冊與標題文案</div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">頂部副標題</label><input id="edHeaderSub" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-slate-400 mb-1">頂部主標題</label><input id="edHeaderTitle" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          <div><label class="block text-slate-400 mb-1">走讀Tab</label><input id="edNav1" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-lg px-1.5 py-1 text-white text-center" /></div>
          <div><label class="block text-slate-400 mb-1">地圖Tab</label><input id="edNav2" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-lg px-1.5 py-1 text-white text-center" /></div>
          <div><label class="block text-slate-400 mb-1">手冊Tab</label><input id="edNav3" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-lg px-1.5 py-1 text-white text-center" /></div>
          <div><label class="block text-slate-400 mb-1">討論Tab</label><input id="edNav4" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-lg px-1.5 py-1 text-white text-center" /></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">舞台標題</label><input id="edGuideStageTag" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-[#a8d5ba] mb-1">🖼️ 更換主視覺</label><input type="file" accept="image/*" onchange="uploadCustomBannerImg(event)" class="w-full text-[11px]" /></div>
        </div>
        <div><label class="block text-slate-400 mb-1">舞台介紹內文</label><textarea id="edGuideStageDesc" rows="3" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2.5 text-white"></textarea></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">導讀標題</label><input id="edGuideBooksTag" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-slate-400 mb-1">出發按鈕文字</label><input id="edStartBtnLabel" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        </div>
        <div><label class="block text-slate-400 mb-1">導讀內容（支援 HTML）</label><textarea id="edGuideBooksContent" rows="3" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2.5 text-white"></textarea></div>
        <button onclick="saveGuideAndTitlesFromStudio()" class="w-full pill-primary py-2.5 text-center">💾 儲存手冊與標題</button>
      </div>

      <div class="app-card p-4 space-y-3 text-xs">
        <div class="flex items-center justify-between gap-1 flex-wrap">
          <span class="font-bold text-[#e6d8a8]">B. 編輯路線各站點</span>
          <div class="flex items-center gap-1">
            <button onclick="moveStudioStop(-1)" class="px-2 py-1 rounded-lg bg-white/10">↑上移</button>
            <button onclick="moveStudioStop(1)" class="px-2 py-1 rounded-lg bg-white/10">↓下移</button>
            <button onclick="createNewDqStop()" class="px-2.5 py-1 rounded-lg bg-[#a8d5ba]/15 text-[#a8d5ba]">＋新增</button>
            <button onclick="deleteCurrentDqStop()" class="px-2.5 py-1 rounded-lg bg-[#deb3c8]/15 text-[#deb3c8]">🗑️刪除</button>
          </div>
        </div>
        <select id="studioSel" onchange="populateStudioFields(this.value)" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#e6d8a8] font-semibold"></select>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">站點標題</label><input id="stTitle" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-slate-400 mb-1">副標／分類</label><input id="stBookName" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-[#a8c8e0] mb-1">📍 Google 地圖關鍵字</label><input id="stGmapQuery" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-[#a8d5ba] mb-1">🎙️ 上傳真人旁白 MP3</label><input type="file" accept="audio/*" onchange="uploadCustomStopAudio(event)" class="w-full text-[11px]" /></div>
        </div>
        <div class="grid grid-cols-1 gap-2 p-3 rounded-xl bg-[#0e131d] border border-white/10">
          <div><label class="block text-[#e6d8a8] mb-1">👀 出發指引：看到的地點</label><input id="stSeePoint" type="text" class="w-full bg-[#141923] border border-white/15 rounded-lg px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-[#a8c8e0] mb-1">📍 出發指引：站的地點</label><input id="stStandPoint" type="text" class="w-full bg-[#141923] border border-white/15 rounded-lg px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-[#a8d5ba] mb-1">🧭 出發指引：走的方向</label><input id="stWalkDirection" type="text" class="w-full bg-[#141923] border border-white/15 rounded-lg px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-[#deb3c8] mb-1">🎵 本站背景音樂 BGM（選填，之後可直接上傳 MP3）</label><input type="file" accept="audio/*" onchange="uploadCustomStopBgm(event)" class="w-full text-[11px]" /></div>
        </div>
        <select id="stBook" class="hidden"><option value="both">both</option><option value="rock">rock</option><option value="ghost">ghost</option></select>
        <div><label class="block text-slate-400 mb-1">邊走邊聽朗讀文稿</label><textarea id="stIntro" rows="3" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2.5 text-white"></textarea></div>
        <input id="stSteps" type="hidden" /><input id="stBpm" type="hidden" /><input id="stSfx" type="hidden" />
        <div><label class="block text-slate-400 mb-1">抵達提示台詞</label><textarea id="stArrival" rows="2" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2.5 text-white"></textarea></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">🕒 營業時間</label><input id="stHours" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
          <div><label class="block text-slate-400 mb-1">📅 休假日</label><input id="stHoliday" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        </div>
        <div><label class="block text-slate-400 mb-1">🏷️ 營業項目</label><input id="stServices" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-slate-400 mb-1">拉之鏡：實景</label><textarea id="stNow" rows="2" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2 text-white"></textarea></div>
          <div><label class="block text-slate-400 mb-1">拉之鏡：昔日</label><textarea id="stPast" rows="2" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2 text-white"></textarea></div>
        </div>
        <div><label class="block text-slate-400 mb-1">本站金句</label><textarea id="stQuote" rows="2" class="w-full bg-[#0e131d] border border-white/15 rounded-xl p-2 text-white"></textarea></div>
        <div><label class="block text-slate-400 mb-1">共讀思考題</label><input id="stQuestion" type="text" class="w-full bg-[#0e131d] border border-white/15 rounded-xl px-2.5 py-1.5 text-white" /></div>
        <button onclick="saveStudioChanges()" class="w-full pill-primary py-2.5 text-center">💾 儲存站點設定並預覽走讀</button>
      </div>
    </section>
  `;
}

function buildModalsHtml() {
  const v = APP_CONFIG.voice || {};
  const rr = v.rateRange || { min: 0.75, max: 1.25, step: 0.02 };
  const pr = v.pitchRange || { min: 0.80, max: 1.20, step: 0.02 };
  const defRate = (v.defaultRate ?? 0.96).toFixed(2);
  const defPitch = (v.defaultPitch ?? 0.98).toFixed(2);
  return `
    <!-- MODAL 1: 策展人密碼驗證 -->
    <div id="curatorAuthModal" data-no-inline-edit="true" class="fixed inset-0 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center hidden z-50">
      <div class="w-full max-w-[360px] dq-window-gold p-5 space-y-3.5">
        <div class="flex items-center justify-between">
          <span class="text-sm font-bold text-[#e6d8a8]">🔐 策展人驗證</span>
          <button data-no-inline-edit="true" aria-label="關閉" onclick="closeCuratorAuthModal()" class="w-7 h-7 rounded-full bg-white/10 text-xs">${closeMark()}</button>
        </div>
        <p class="text-xs text-slate-300 leading-relaxed">輸入策展人通行密碼以解鎖畫面編輯與後台：</p>
        <div class="space-y-1.5">
          <input id="curatorAuthPwdInput" type="password" placeholder="請輸入通行密碼..." onkeydown="if(event.key==='Enter') confirmCuratorAuth()" class="w-full bg-[#0b0e14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-[#e6d8a8] focus:outline-none" />
          <div id="curatorAuthErrorMsg" class="hidden text-[11px] text-[#deb3c8] font-semibold">⚠️ 密碼不正確，請重新輸入</div>
        </div>
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button data-no-inline-edit="true" onclick="confirmCuratorAuth('inline')" class="pill-primary py-2.5 text-xs text-center">✏️ 直接改字</button>
          <button data-no-inline-edit="true" onclick="confirmCuratorAuth('studio')" class="dq-btn py-2.5 text-xs text-center text-[#a8c8e0] rounded-full">🛠️ 後台表單</button>
        </div>
      </div>
    </div>

    <!-- MODAL 2: 自然人聲＆真人配音設定 -->
    <div role="dialog" aria-label="旁白設定" aria-modal="true" id="voiceModal" class="fixed inset-0 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center hidden z-50">
      <div class="w-full max-w-[385px] dq-window-gold p-5 space-y-4 max-h-[88vh] overflow-y-auto">
        <div class="flex items-center justify-between">
          <span class="text-sm font-bold text-white">旁白設定</span>
          <button aria-label="關閉" onclick="closeVoiceModal()" class="w-7 h-7 rounded-full bg-white/10 text-xs">${closeMark()}</button>
        </div>
        <div class="space-y-2.5 text-xs">
          <p id="soundNote" class="reader-tip"></p>
          <button id="voiceUnmute" class="reader-link hidden" onclick="toggle8BitAudio()">開啟聲音</button>
          <div id="voiceParams" class="space-y-2.5">
          <label for="ttsVoiceSelect" class="font-semibold text-[#a8d5ba]">朗讀聲音</label>
          <select id="ttsVoiceSelect" onchange="changeSelectedVoice(this.value)" class="w-full bg-[#0b0e14] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#e6d8a8]"><option value="">系統預設聲音</option></select>
          <div class="grid grid-cols-2 gap-3 pt-1">
            <div><label for="ttsRateSlider" class="block text-slate-400 mb-1">語速 <span id="rateValLabel" class="text-white font-num">${defRate}</span>x</label><input id="ttsRateSlider" type="range" min="${rr.min}" max="${rr.max}" step="${rr.step}" value="${defRate}" oninput="updateVoiceParams()" class="w-full accent-[#e6d8a8]" /></div>
            <div><label for="ttsPitchSlider" class="block text-slate-400 mb-1">音調 <span id="pitchValLabel" class="text-white font-num">${defPitch}</span></label><input id="ttsPitchSlider" type="range" min="${pr.min}" max="${pr.max}" step="${pr.step}" value="${defPitch}" oninput="updateVoiceParams()" class="w-full accent-[#e6d8a8]" /></div>
          </div>
          </div>
          <button id="voicePreview" onclick="testNaturalVoice()" class="tape-key">試聽旁白</button>
        </div>
        <details class="reader-extra" id="voiceExtras">
          <summary>自己錄旁白或加入背景音樂</summary>
          <p class="reader-note">這些音檔只供本站暫時使用，重開網頁後需重新加入。</p>
          <div class="font-semibold text-[#a8c8e0]">單站真人旁白（目前：<span id="voiceModalStopName" class="text-[#e6d8a8]">第 1 站</span>）</div>
          <div class="grid grid-cols-2 gap-2">
            <button id="liveRecStopBtn" onclick="toggleRecordStopNarration()" class="tape-key">錄製旁白</button>
            <label class="dq-btn py-2 text-center cursor-pointer rounded-full"><span>📂 上傳 MP3</span><input type="file" accept="audio/*" class="hidden" onchange="uploadCustomStopAudio(event)" /></label>
          </div>
          <div id="customAudioClearBox" class="hidden pt-1 flex items-center justify-between text-[#a8d5ba]">
            <span>✅ 已載入真人音軌</span><button onclick="clearCustomStopAudio()" class="underline text-slate-400">恢復系統人聲</button>
          </div>
          <div class="pt-2 border-t border-white/10 space-y-2">
            <div class="font-semibold text-[#deb3c8]">🎵 本站背景音樂 BGM（朗讀時自動降音混音）</div>
            <label class="block dq-btn py-2 text-center cursor-pointer rounded-full text-[#e6d8a8]"><span>📂 上傳本站 BGM 音檔</span><input type="file" accept="audio/*" class="hidden" onchange="uploadCustomStopBgm(event)" /></label>
            <div id="customBgmClearBox" class="hidden flex items-center justify-between text-[#a8d5ba]">
              <span>✅ 已掛載本站 BGM</span><button onclick="clearCustomStopBgm()" class="underline text-slate-400">移除 BGM</button>
            </div>
          </div>
        </details>
        <button onclick="closeVoiceModal()" class="w-full pill-primary py-2.5 text-xs text-center">完成設定</button>
      </div>
    </div>

    <!-- MODAL 3: 畢業紀念書 -->
    <div id="victoryModal" class="fixed inset-0 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center hidden z-50">
      <div class="w-full max-w-[375px] dq-window-gold p-5 space-y-3.5 text-center">
        <div class="text-[11px] font-bold tracking-widest text-[#e6d8a8]">QUEST CLEAR · 畢業紀念書</div>
        <div class="flex justify-center py-1"><img id="victoryTrophyImg" class="always-color w-16 h-16 rounded-2xl bg-[#0e131d] border border-white/10 p-2" alt="" /></div>
        <div id="victoryHeadline" class="text-base font-bold text-white">恭喜完成走讀！</div>
        <div id="victoryStatsBox" class="p-3.5 rounded-2xl bg-[#0e131d] border border-white/10 text-xs text-left space-y-1.5 text-slate-200 font-num"></div>
        <button id="victoryDone" onclick="closeVictoryCard()" class="step-primary">收下紀念書</button>
      </div>
    </div>
  `;
}

function mountAllTemplates() {
  setHtml("viewsRoot", buildPortalViewsHtml() + buildFeatureViewsHtml() + buildStudioViewHtml());
  setHtml("sheetRoot", buildSheetsHtml());
  setHtml("modalRoot", buildModalsHtml());
  setTapeKey("voicePreview","play","試聽旁白");
  setTapeKey("liveRecStopBtn","record","錄製旁白");
}
