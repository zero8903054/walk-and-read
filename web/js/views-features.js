// ============================================================================
// js/views-features.js — Spotify 走讀頁、Google Maps 地圖頁、LINE 討論頁與抽屜
// ============================================================================
function buildFeatureViewsHtml() {
  const ui = APP_CONFIG.ui || {};
  return `
    <!-- 【Tab 1：數拍走讀 view-walk — Spotify 沉浸播放頁】 -->
    <section id="view-walk" class="space-y-3 hidden">
      <!-- 頂部精簡站點切換列 -->
      <div class="flex items-center gap-1.5">
        <button id="btnPrevStop" aria-label="上一站" onclick="changeStop(-1)" class="w-9 h-9 rounded-full bg-[#141923] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0">‹</button>
        <select id="questStopSelect" aria-label="選擇走讀站點" onchange="jumpStop(this.value)" class="min-w-0 flex-1 bg-[#141923] text-[#e6d8a8] text-xs font-semibold py-2 px-3 border border-white/10 rounded-full focus:outline-none truncate"></select>
        <input id="inlineCurrStopTitleInput" type="text" oninput="updateCurrentStopTitleInline(this.value)" class="hidden min-w-0 flex-1 bg-[#1d2432] text-[#e6d8a8] text-xs font-semibold py-2 px-3 border border-[#a8d5ba] rounded-full focus:outline-none" placeholder="直接輸入本站名稱..." />
        <button id="btnNextStop" aria-label="下一站" onclick="changeStop(1)" class="w-9 h-9 rounded-full bg-[#141923] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0">›</button>
      </div>
      <div id="inlineAllStopsEditorBox" class="hidden app-card p-3 space-y-1.5 text-xs">
        <div class="text-[#a8d5ba] font-semibold">✏️ 快速修改各站名稱（自動儲存）</div>
        <div id="inlineAllStopsInputsList" class="space-y-1 max-h-[160px] overflow-y-auto pr-1"></div>
      </div>

      <!-- 主角播放器卡 -->
      <div class="app-card p-4 space-y-4">
        <div class="flex items-center gap-3">
          <img id="walkHeroIcon" class="always-color w-14 h-14 rounded-2xl bg-[#0e1420] border border-white/10 p-2 shrink-0" alt="" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span id="walkBookTag" class="text-[11px] font-semibold text-[#a8c8e0] truncate"></span>
              <button id="stationShare" data-no-inline-edit="true" onclick="showStationCode()" class="station-chip shrink-0" title="讓同行者加入本站">
                <span id="stationCodeLabel"></span><span aria-hidden="true"> ↗</span>
              </button>
            </div>
            <div id="walkWindowTag" class="text-base font-bold text-white leading-snug truncate mt-0.5">第 1 站</div>
            <div class="flex items-center justify-between text-[11px] text-slate-400 mt-0.5">
              <span id="statStopIdx" class="font-num shrink-0 mr-1.5">1/8</span>
              <span id="walkCoordTag" class="truncate flex-1"></span>
              <span id="customAudioStatusBadge" class="text-[#a8d5ba] shrink-0 ml-2">🎙️ 自然人聲</span>
            </div>
          </div>
        </div>

        <div id="walkAccess" data-no-inline-edit="true" class="hidden"></div>
        <div id="storyHeading" data-no-inline-edit="true" class="hidden">
          <span id="storyName"></span><b id="storyChapter"></b>
        </div>
        <!-- 三階段 Segmented Pills：出發定位 ➔ 邊走邊聽 ➔ 抵達 -->
        <div class="seg-ctrl grid grid-cols-3 gap-1 text-center">
          <button id="cmdStage-ready" data-no-inline-edit="true" onclick="runWalkStage('ready')" class="seg-btn active truncate">1. 出發指引</button>
          <button id="cmdStage-walking" data-no-inline-edit="true" onclick="runWalkStage('walking')" class="seg-btn truncate">2. 邊走邊聽</button>
          <button id="cmdStage-arrived" data-no-inline-edit="true" onclick="runWalkStage('arrived')" class="seg-btn truncate">3. 抵達</button>
        </div>

        <p id="walkHint" role="status" class="reader-tip" data-no-inline-edit="true"></p>
        <!-- 出發前定位三指引（看到的地點 / 站的地點 / 走的方向） -->
        <div id="walkOrientationCard" class="rounded-2xl bg-[#0e131d] border border-[#e6d8a8]/25 p-3.5 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-[#e6d8a8]">對照眼前的風景</span>
            <button id="btnSpeakOrientation" data-no-inline-edit="true" onclick="speakOrientationGuide()" class="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-[#a8d5ba]">🔊 聽指引</button>
          </div>
          <div id="walkPlan" class="hidden" data-no-inline-edit="true"></div>
          <div class="space-y-2 text-xs">
            <div class="flex items-start gap-2"><span class="text-[#e6d8a8] font-semibold shrink-0">👀 看到</span><span id="walkSeePoint" class="text-slate-100 leading-relaxed flex-1"></span></div>
            <div class="flex items-start gap-2"><span class="text-[#a8c8e0] font-semibold shrink-0">📍 站位</span><span id="walkStandPoint" class="text-slate-200 leading-relaxed flex-1"></span></div>
            <div class="flex items-start gap-2"><span class="text-[#a8d5ba] font-semibold shrink-0">🧭 方向</span><span id="walkDirection" class="text-slate-100 font-medium leading-relaxed flex-1"></span></div>
          </div>
        </div>

        <!-- 邊走邊聽時的單行方向備忘 -->
        <div id="walkCompactDirBar" role="button" tabindex="0" aria-controls="walkOrientationCard" aria-expanded="false" data-no-inline-edit="true" onclick="toggleOrientationDetails()" class="hidden px-3 py-2 rounded-xl bg-[#0e131d] border border-white/10 text-[11px] text-[#a8d5ba] flex items-center justify-between gap-2 cursor-pointer">
          <span class="truncate">🧭 <span id="walkCompactDirText"></span></span>
          <span id="orientationToggle" class="text-slate-300 shrink-0">看定位</span>
        </div>

        <!-- 邊走邊聽字幕與朗讀進度 -->
        <div id="walkNarrationBox" class="hidden space-y-3">
          <div class="rounded-2xl bg-[#0e131d] border border-white/5 p-3.5 space-y-1.5">
            <div class="flex items-center justify-between text-[11px] gap-2">
              <span id="dialogSpeakerTag" class="font-semibold text-[#e6d8a8]">🎧 邊走邊聽朗讀中</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <button id="walkBgmToggleBtn" data-no-inline-edit="true" onclick="toggleStopBgm()" class="hidden px-2 py-0.5 rounded-full bg-[#a8d5ba]/15 border border-[#a8d5ba]/40 text-[10px] font-semibold text-[#a8d5ba]">🎵 BGM 開</button>
                <span id="rightFrontAlert" class="hidden px-2 py-0.5 rounded-full bg-[#e6d8a8] text-[#0b0e14] font-bold text-[10px]">✓ 已抵達</span>
              </div>
            </div>
            <div id="storySentence" data-no-inline-edit="true"></div>
            <div id="dqDialogText" data-expandable="clamp" data-clamp-class="line-clamp-4" data-toggle-btn="btnExpandDialog" class="text-[13px] leading-relaxed text-slate-100 whitespace-pre-line line-clamp-4"></div>
            <button id="btnExpandDialog" data-no-inline-edit="true" onclick="toggleExpandBlock('dqDialogText','btnExpandDialog')" class="text-[11px] font-semibold text-slate-400 hover:text-[#e6d8a8]">${ui.expandMoreText || "展開閱讀 ▾"}</button>
          </div>
          <div class="space-y-1">
            <div class="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div id="walkProgressFill" class="h-full rounded-full bg-gradient-to-r from-[#a8d5ba] to-[#e6d8a8] transition-all duration-200" style="width: 0%;"></div>
            </div>
            <div id="walkProgressLabel" class="text-[11px] text-slate-400 text-right font-num">準備就緒</div>
          </div>
        </div>

        <!-- 出發前主行動按鈕 -->
        <div id="walkReadyCtaWrap" class="pt-1">
          <button id="walkStartBtn" data-no-inline-edit="true" onclick="startWalkingNarration()" class="w-full pill-primary py-3.5 px-4 text-sm text-center">▶ 開始走讀・邊走邊聽</button>
        </div>

        <!-- 邊走邊聽／抵達控制列 -->
        <div id="walkActiveControls" class="hidden space-y-3 pt-1">
          <div class="flex items-center justify-center gap-6">
            <button data-no-inline-edit="true" onclick="openVoiceModal()" class="flex flex-col items-center gap-1 text-[11px] text-slate-400 hover:text-white">
              <span class="w-11 h-11 rounded-full bg-[#1d2432] border border-white/10 flex items-center justify-center text-base">🎙️</span>
              <span>旁白設定</span>
            </button>
            <div class="play-label"><button id="walkPlayBtn" data-no-inline-edit="true" onclick="toggleWalkPlay()" aria-label="播放或暫停" class="play-hero-btn">▶</button><span id="walkPlayLabel"></span></div>
            <button id="btnForceArrive" data-no-inline-edit="true" onclick="forceArriveNow()" class="flex flex-col items-center gap-1 text-[11px] text-slate-400 hover:text-[#e6d8a8]">
              <span class="w-11 h-11 rounded-full bg-[#1d2432] border border-white/10 flex items-center justify-center text-base">✓</span>
              <span id="stageDoneLabel">已抵達</span>
            </button>
          </div>
          <button id="walkArrivedNextBtn" data-no-inline-edit="true" onclick="leavePubToNextStop()" class="hidden w-full pill-primary py-2.5 px-4 text-xs text-center">▶ 前往下一站走讀</button>
        </div>
      </div>

      <!-- 底部次要資訊抽屜膠囊（取代原本 2 大塊堆疊卡片） -->
      <div class="grid grid-cols-2 gap-2.5">
        <button data-no-inline-edit="true" onclick="openBottomSheet('walkDetailSheet')" class="dq-btn py-3 px-3 text-xs text-center text-[#e6d8a8] flex items-center justify-center gap-1.5 rounded-2xl">
          <span>🪞 今昔與營業</span>
        </button>
        <button onclick="openFeaturePage('discuss')" class="dq-btn py-3 px-3 text-xs text-center text-[#a8d5ba] flex items-center justify-center gap-1.5 rounded-2xl">
          <img id="discussJumpIcon" class="hidden" alt="" />
          <span id="btnJumpDiscussLabel">💬 本站討論 →</span>
        </button>
      </div>
    </section>

    <!-- 【Tab 2：實景地圖 view-map — Google Maps 橫向膠囊＋底卡】 -->
    <section id="view-map" class="space-y-3 hidden">
      <div class="flex items-center justify-between gap-2 px-0.5">
        <span id="mapWindowTitleTag" class="text-xs font-bold text-slate-200 truncate">實景巡禮地圖</span>
        <div id="dqMapFilterWrap" class="hidden shrink-0">
          <select id="dqMapFilter" onchange="renderPixelMap()" class="bg-[#141923] border border-white/15 rounded-full px-2.5 py-1 text-[11px] text-[#e6d8a8] focus:outline-none">
            <option value="all">全部站點</option>
            <option value="rock">搖滾推理</option>
            <option value="ghost">平交道幽靈</option>
          </select>
        </div>
      </div>

      <p class="reader-tip">左右滑動站名，點一下預覽。按「從這站走讀」才會換站。</p>
      <!-- 橫向滑動站點膠囊列 -->
      <div id="dqMapPins" class="flex gap-2 overflow-x-auto no-scrollbar pb-0.5"></div>

      <!-- 大面積圓角 Google Maps -->
      <div class="w-full rounded-2xl border border-white/10 bg-[#0b1020] overflow-hidden shadow-lg" style="height: 300px;">
        <iframe id="googleMapIframe" title="本站 Google 地圖" class="w-full h-full border-0" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>
      </div>

      <!-- 目前選中站點精簡浮卡 -->
      <div id="dqMapDetailBox" class="app-card p-3.5 space-y-2.5"></div>

      <!-- 完整店家圖鑑改由底部抽屜開啟 -->
      <button data-no-inline-edit="true" onclick="openBottomSheet('mapDirectorySheet')" class="w-full dq-btn py-3 px-4 text-xs text-center text-[#a8c8e0] rounded-2xl flex items-center justify-center gap-1.5">
        <span>📋 查看全部 <span id="mapDirectoryCount" class="font-num font-bold">8</span> 站與營業資訊</span>
      </button>
    </section>

    <!-- 【Tab 4：心得討論 view-discuss — LINE / Discord 風格】 -->
    <section id="view-discuss" class="space-y-3 hidden">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span id="pubChannelScopeBadge" class="px-2.5 py-1 rounded-full bg-[#e6d8a8]/15 border border-[#e6d8a8]/35 text-[11px] font-bold text-[#e6d8a8] truncate">共通頻道</span>
          <span class="px-2 py-1 rounded-full bg-white/5 text-[11px] text-[#a8d5ba] font-num shrink-0">● <span id="statOnline">0</span> 人</span>
        </div>
        <button onclick="openVictoryCard()" title="畢業紀念書" class="px-2.5 py-1 rounded-full bg-[#1d2432] border border-white/10 text-[11px] text-[#e6d8a8] shrink-0 flex items-center gap-1">
          <img id="trophyBtnIcon" class="hidden" alt="" />
          <span id="btnTrophyLabel">🏆 紀念書</span>
        </button>
      </div>

      <p class="reader-tip">紀錄只留在這個瀏覽器。進入討論會暫停旁白，回「走讀」可繼續。</p>
      <!-- 精簡思考題卡（金句收合） -->
      <div class="app-card p-3.5 space-y-2">
        <div id="pubStopName" class="text-[11px] font-semibold text-slate-400 truncate"></div>
        <p id="pubQuestionText" class="text-[13px] font-medium leading-relaxed text-white"></p>
        <div id="pubQuoteWrap" data-expandable="hidden" data-toggle-btn="btnExpandQuote" data-more-text="${ui.quoteMoreText || "查看本站金句 ▾"}" data-less-text="${ui.quoteLessText || "收合金句 ▴"}" class="hidden pt-1">
          <blockquote id="pubQuoteText" class="p-2.5 rounded-xl bg-[#0e131d] border-l-2 border-[#e6d8a8] text-xs italic text-slate-300 leading-relaxed"></blockquote>
        </div>
        <button id="btnExpandQuote" data-no-inline-edit="true" onclick="toggleExpandBlock('pubQuoteWrap','btnExpandQuote')" class="text-[11px] font-semibold text-[#e6d8a8]">${ui.quoteMoreText || "查看本站金句 ▾"}</button>
      </div>

      <!-- 雙頁籤 Segmented Control -->
      <div class="seg-ctrl grid grid-cols-2 gap-1">
        <button id="pubTabVoiceBtn" aria-pressed="false" onclick="switchPubMode('voice')" class="seg-btn flex items-center justify-center gap-1">
          <img id="pubIcon-mic" class="hidden" alt="" /><span id="pubTabVoiceLabel">🎙️ 語音示範</span>
        </button>
        <button id="pubTabTextBtn" aria-pressed="true" onclick="switchPubMode('text')" class="seg-btn active flex items-center justify-center gap-1">
          <img id="pubIcon-book" class="hidden" alt="" /><span id="pubTabTextLabel">💬 文字與打卡</span>
        </button>
      </div>

      <div id="pubVoiceBox" class="space-y-3 hidden">
        <div class="app-card p-3.5 space-y-2.5">
          <div id="pubVoiceRoomTag" class="text-xs font-bold text-white">即時語音頻道</div>
          <p id="pubVoiceRoomDesc" class="text-[11px] text-slate-400 leading-relaxed"></p>
          <div id="voicePeersContainer" class="space-y-2 text-xs"></div>
          <div id="dqMicBtn" role="button" onclick="toggleDqMic()" class="w-full pill-primary py-2.5 px-4 text-xs text-center flex items-center justify-center gap-1.5 cursor-pointer">
            <img id="micCallIcon" class="hidden" alt="" /><span id="dqMicBtnLabel">加入示範頻道</span>
          </div>
        </div>
        <div class="app-card p-3.5 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span id="pubCrystalRoomTag" class="text-xs font-bold text-white">回音示範</span>
            <div id="recCrystalBtn" role="button" onclick="toggleRecordCrystal()" class="px-2.5 py-1 rounded-full bg-[#deb3c8]/15 border border-[#deb3c8]/40 text-[11px] font-semibold text-[#deb3c8] cursor-pointer">建立範例</div>
          </div>
          <span id="pubCrystalRoomDesc" class="hidden"></span><img id="crystalHeaderIcon" class="hidden" alt="" />
          <div id="crystalVoiceList" class="space-y-2"></div>
        </div>
      </div>

      <div id="pubTextBox" class="space-y-3">
        <div class="app-card p-3.5 space-y-3">
          <div id="pubTextRoomTag" class="text-xs font-bold text-white">旅人留言與實景打卡</div>
          <div id="dqTextChatList" class="space-y-2.5 max-h-[240px] overflow-y-auto pr-1"></div>
          <div class="flex items-center gap-1.5 pt-2 border-t border-white/10">
            <label title="拍照打卡" class="w-9 h-9 rounded-full bg-[#1d2432] border border-white/10 flex items-center justify-center cursor-pointer shrink-0 text-sm">
              <span id="btnUploadPhotoLabel">📷</span>
              <input type="file" accept="image/*" class="hidden" onchange="uploadDqPhoto(event)" />
            </label>
            <input id="dqChatInput" aria-label="散步心得" type="text" placeholder="寫下眼前的風景…" onkeydown="if(event.key==='Enter') postDqComment()" class="flex-1 bg-[#0e131d] border border-white/10 rounded-full px-3.5 py-2 text-xs text-white focus:border-[#e6d8a8]/60 focus:outline-none" />
            <button id="btnSendChat" onclick="postDqComment()" class="pill-primary px-3.5 py-2 text-xs shrink-0">送出</button>
          </div>
        </div>
      </div>

      <button id="btnLeavePub" data-no-inline-edit="true" onclick="leavePubToNextStop()" class="w-full dq-btn py-2.5 px-4 text-xs text-center text-[#a8d5ba] rounded-2xl">前往下一站繼續走讀 →</button>
    </section>
  `;
}

function buildSheetsHtml() {
  return `
    ${stationSheetHtml()}
    ${readerDialogs()}
    <!-- Bottom Sheet 1: 拉之鏡今昔對照與店家營業資訊 -->
    <div id="walkDetailSheet" data-sheet="true" class="sheet-backdrop hidden" onclick="if(event.target===this) closeBottomSheet('walkDetailSheet')">
      <div class="sheet-panel">
        <div class="sheet-handle"></div>
        <div class="px-4 py-2 flex items-center justify-between border-b border-white/10">
          <span class="text-sm font-bold text-white">🪞 今昔風景與營業資訊</span>
          <button data-sheet-close="true" data-no-inline-edit="true" onclick="closeBottomSheet('walkDetailSheet')" aria-label="關閉" class="w-7 h-7 rounded-full bg-white/10 text-xs text-slate-300">✕</button>
        </div>
        <div class="p-4 space-y-3.5 overflow-y-auto">
          <div class="seg-ctrl grid grid-cols-2 gap-1">
            <button id="mirrorNowBtn" data-no-inline-edit="true" onclick="switchMirror('now')" class="seg-btn active">2026 眼前實景</button>
            <button id="mirrorPastBtn" data-no-inline-edit="true" onclick="switchMirror('past')" class="seg-btn">昔日／小說對照</button>
          </div>
          <div class="p-3.5 rounded-2xl bg-[#0e131d] border border-white/5 space-y-2.5">
            <div id="mirrorEraLabel" class="text-xs font-bold text-[#e6d8a8]">【眼前實景與店家介紹】</div>
            <div class="flex items-start gap-3">
              <img id="mirrorBigSprite" class="always-color w-12 h-12 rounded-xl bg-[#141923] border border-white/10 p-1.5 shrink-0" alt="" />
              <p id="mirrorDescText" class="text-xs leading-relaxed text-slate-200 flex-1"></p>
            </div>
          </div>
          <div id="walkStoreMetaBox" class="p-3.5 rounded-2xl bg-[#0e131d] border border-white/5 text-xs space-y-1.5 text-slate-200">
            <div>🕒 <b class="text-[#e6d8a8]">營業時間：</b><span id="walkMetaHours"></span></div>
            <div>📅 <b class="text-[#deb3c8]">休假日：</b><span id="walkMetaHoliday"></span></div>
            <div>🏷️ <b class="text-[#a8d5ba]">營業項目：</b><span id="walkMetaServices"></span></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Sheet 2: 本路線完整店家與據點圖鑑 -->
    <div id="mapDirectorySheet" data-sheet="true" class="sheet-backdrop hidden" onclick="if(event.target===this) closeBottomSheet('mapDirectorySheet')">
      <div class="sheet-panel">
        <div class="sheet-handle"></div>
        <div class="px-4 py-2 flex items-center justify-between border-b border-white/10">
          <span id="mapSpotDirectoryTag" class="text-sm font-bold text-white">📋 本路線站點與店家圖鑑</span>
          <button data-sheet-close="true" data-no-inline-edit="true" onclick="closeBottomSheet('mapDirectorySheet')" aria-label="關閉" class="w-7 h-7 rounded-full bg-white/10 text-xs text-slate-300">✕</button>
        </div>
        <div id="mapSpotDirectoryList" class="p-4 space-y-2.5 text-xs overflow-y-auto"></div>
      </div>
    </div>
  `;
}
