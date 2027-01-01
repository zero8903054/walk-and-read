// ============================================================================
// js/views-portal.js — 極簡現代首頁、路徑選擇頁與走讀手冊模板
// ============================================================================
function buildPortalViewsHtml() {
  const banner = APP_CONFIG.app?.defaultBannerPath || "assets/stage_banner.jpg";
  const ui = APP_CONFIG.ui || {};
  return `
    <!-- 【第 1 層：首頁 view-home — 極簡探索】 -->
    <section id="view-home" class="space-y-4">
      <div class="reader-hero relative rounded-2xl overflow-hidden border border-white/10 bg-[#141923] shadow-lg">
        <img id="homeHeroBannerImg" src="${banner}" alt="首頁走讀主視覺" class="w-full object-cover" style="height: 152px;" />
        <div class="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-[#0b0e14]/35 to-transparent"></div>
        <div class="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
          <div>
            <div id="homeHeroBadge" class="text-[10px] font-semibold text-[#e6d8a8] tracking-widest uppercase">日本聲音走讀</div>
            <div id="homeHeroMainHeading" class="text-base font-bold text-white leading-snug">戴上耳機，走進故事現場</div>
            <button id="beginHelp" data-no-inline-edit="true" onclick="showReader('helpDialog')">第一次走讀？看操作說明 <span>›</span></button>
          </div>
          <label id="homeBannerUploadLabel" data-no-inline-edit="true" class="hidden px-2.5 py-1 rounded-full bg-black/70 border border-[#a8d5ba]/50 text-[11px] text-[#a8d5ba] cursor-pointer shrink-0">
            🖼️ 換首圖
            <input type="file" accept="image/*" class="hidden" onchange="uploadCustomBannerImg(event)" />
          </label>
        </div>
      </div>

      <div id="resumeRow" class="hidden resume-row" data-no-inline-edit="true">
        <button class="resume-open" onclick="resumeSavedStop()"><span class="min-w-0">
          <span id="resumeRoute" class="block text-[11px] text-[#a8d5ba] truncate"></span>
          <span id="resumeTitle" class="block mt-0.5 text-sm font-semibold truncate"></span></span>
          <span class="step-chip">繼續走讀</span>
        </button>
        <button onclick="forgetWalkStop()" class="shrink-0 w-10 h-10 text-slate-400" aria-label="清除上次站點">${closeMark()}</button>
      </div>

      <div class="area-heading">
        <h2>想去哪裡散步？</h2>
        <button id="joinStation" data-no-inline-edit="true" class="station-chip" onclick="openStationJoin()">輸入站號加入 ›</button>
      </div>
      <!-- 2 張精簡地區列表卡 -->
      <div class="area-list">
        <div role="button" tabindex="0" onclick="enterAreaRoutes('kaga')" class="app-card p-3.5 cursor-pointer flex items-center gap-3.5">
          <img id="homeCardIcon-kaga" class="always-color w-12 h-12 rounded-xl bg-[#0e1420] border border-white/10 p-1.5 shrink-0" alt="石川加賀" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <div id="homeCardTitle-kaga" class="text-sm font-bold text-white truncate">石川・加賀溫泉鄉</div>
            </div>
            <span id="homeCardBadge-kaga" class="px-2 py-0.5 rounded-full bg-[#e6d8a8]/15 text-[#e6d8a8] font-semibold text-[10px] shrink-0">7 條路線</span>
          </div>
          <span class="step-chip" data-no-inline-edit="true">設定出發</span>
        </div>

        <div role="button" tabindex="0" onclick="enterAreaRoutes('shimokita')" class="app-card p-3.5 cursor-pointer flex items-center gap-3.5">
          <img id="homeCardIcon-shimokita" class="always-color w-12 h-12 rounded-xl bg-[#161124] border border-white/10 p-1.5 shrink-0" alt="東京下北澤" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <div id="homeCardTitle-shimokita" class="text-sm font-bold text-white truncate">東京・下北澤</div>
            </div>
            <span id="homeCardBadge-shimokita" class="px-2 py-0.5 rounded-full bg-[#a8d5ba]/15 text-[#a8d5ba] font-semibold text-[10px] shrink-0">5 站</span>
          </div>
          <span class="step-chip" data-no-inline-edit="true">選路線</span>
        </div>
      </div>
      <!-- 日本列島互動地圖 -->
      <details class="atlas fold app-card">
        <summary id="homeJapanMapTag">從地圖選地區</summary>
        <div id="homeCardSub-kaga" class="text-xs text-slate-400 truncate mt-0.5">跟著東京裏物語，走一條路聽一個故事</div>
        <div id="homeCardSub-shimokita" class="text-xs text-slate-400 truncate mt-0.5">跟著兩本推理小說，尋找消失的平交道</div>
        <div class="relative w-full rounded-xl bg-[#060d1c] border border-white/5 overflow-hidden">
          <div id="homeJapanMapSlot"></div>
          <div role="button" tabindex="0" id="mapPinCard-kaga" onclick="enterAreaRoutes('kaga')" style="left: 32%; top: 41%; transform: translate(-100%, -50%);" class="absolute rounded-full bg-[#0b0e14]/95 border border-[#e6d8a8]/80 px-2.5 py-1 cursor-pointer shadow-lg whitespace-nowrap">
            <span id="mapPinTitle-kaga" class="text-[11px] font-bold text-[#e6d8a8]">♨️ 石川加賀</span>
          </div>
          <div role="button" tabindex="0" id="mapPinCard-shimokita" onclick="enterAreaRoutes('shimokita')" style="left: 69%; top: 75%; transform: translate(0, -50%);" class="absolute rounded-full bg-[#0b0e14]/95 border border-[#a8d5ba]/80 px-2.5 py-1 cursor-pointer shadow-lg whitespace-nowrap">
            <span id="mapPinTitle-shimokita" class="text-[11px] font-bold text-[#a8d5ba]">📍 東京下北澤</span>
          </div>
        </div>
      </details>
      ${travelerViews("home")}
    </section>

    <section id="view-departure" class="hidden" aria-labelledby="departureTitle">
      <h2 id="departureTitle" tabindex="-1">出發設定</h2>
      <div id="routesKagaStartBox" role="group" aria-labelledby="routesKagaStartPrompt">
        <h3 id="routesKagaStartPrompt">從哪裡出發？</h3>
        <div class="inn-pair">
          <button type="button" id="startPointBtn-hakusandai" aria-pressed="true" onclick="switchKagaStationStart('hakusandai')" class="inn-choice active">
            ${ico("kaga_home_a","inn-art")}<span>白山台民宿</span>
          </button>
          <button type="button" id="startPointBtn-matsugaoka" aria-pressed="false" onclick="switchKagaStationStart('matsugaoka')" class="inn-choice">
            ${ico("kaga_home_b","inn-art")}<span>松が丘民宿</span>
          </button>
        </div>
      </div>
      <div class="depart-time">
        <div class="depart-head">
          <h3 id="departWhen">幾點出發？</h3>
          <button id="planNow" onclick="changeDeparture('')">現在出發</button>
        </div>
        <div class="depart-fields" oninput="markDepartureEdit()" role="group" aria-labelledby="departWhen">
          <label>
            ${ico("e_calendar")}
            <input id="planDate" aria-label="出發日期（日本時間）" aria-describedby="timeHint" required min="0001-01-01" max="9999-12-31" type="date" onchange="pickDeparture()">
          </label>
          <label>
            ${ico("e_clock")}
            <input id="planTime" aria-label="出發時刻（日本時間）" aria-describedby="timeHint" required type="time" onchange="pickDeparture()">
          </label>
        </div>
        <p id="timeHint">採日本時間。前站、後站請填離開民宿的時間，其他路線請填抵達第一站的時間。</p>
      </div>
      <details class="fold" id="departExtras">
        <summary>用餐與店休設定</summary>
        <div id="plannerControls" class="hidden plan-panel" data-no-inline-edit="true"></div>
      </details>
      <div class="depart-action"><button id="tripDone" class="step-primary step-forward" data-no-inline-edit="true" onclick="finishDeparture()">查看走讀路線</button></div>
    </section>

    <!-- 【第 2 層：路徑選擇頁 view-routes — 精簡清單】 -->
    <section id="view-routes" class="space-y-3.5 hidden">
      <div class="space-y-2.5">
        <div class="px-0.5">
          <div id="routesPageTitleTag" class="text-sm font-bold text-white">選擇走讀路線</div>
          <p id="routesPageSubtitle" class="text-xs text-slate-400 mt-0.5">選好路線，抵達第一站再按播放。</p>
        </div>
      </div>
      <button id="tripSettings" data-no-inline-edit="true" onclick="editDeparture()">
        <span id="tripSummary"></span><strong>修改出發設定</strong>
      </button>
      <div id="routesCardsContainer" class="space-y-2.5"></div>
      <div id="sideTrips" class="hidden"></div>
    </section>

    <!-- 【第 3 層 — Tab 3：走讀手冊 view-guide（精簡導覽＋摺疊）】 -->
    <section id="view-guide" class="space-y-3.5 hidden">
      <div class="reader-hero relative rounded-2xl overflow-hidden border border-white/10 bg-[#141923]">
        <img id="guideBannerImg" src="${banner}" alt="舞台街景主視覺" class="w-full object-cover" style="height: 150px;" />
        <div class="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-[#0b0e14]/25 to-transparent"></div>
        <div class="absolute bottom-3 left-3.5 right-3.5">
          <span id="guideStageTag" class="text-sm font-bold text-[#e6d8a8] drop-shadow">冒險舞台</span>
        </div>
      </div>

      <button id="guideReturn" data-no-inline-edit="true" class="step-primary step-forward" onclick="openFeaturePage('walk')">回到本站走讀</button>
      <div id="guideAccess" data-no-inline-edit="true"></div>
      <p class="reader-tip" id="guideTip">點下方標題展開導讀，播放時也可以閱讀。</p>
      <div id="guidePlan" class="hidden app-card plan-panel" data-no-inline-edit="true"></div>
      <div class="app-card p-4 space-y-2">
        <p id="guideStageDesc" data-expandable="clamp" data-clamp-class="line-clamp-3" data-toggle-btn="btnExpandStageDesc" class="text-xs leading-relaxed text-slate-200 line-clamp-3"></p>
        <button id="btnExpandStageDesc" data-no-inline-edit="true" onclick="toggleExpandBlock('guideStageDesc','btnExpandStageDesc')" class="text-xs font-semibold text-[#e6d8a8]">${ui.expandMoreText || "展開閱讀 ▾"}</button>
      </div>

      <div class="app-card overflow-hidden">
        <button id="btnExpandGuideBooks" data-no-inline-edit="true" onclick="toggleExpandBlock('guideBooksBody','guideBooksChevron','▾','▴')" class="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 hover:bg-white/5">
          <span id="guideBooksTag" class="text-left truncate">📖 本路線／小說作品導讀</span>
          <span id="guideBooksChevron" class="text-[#e6d8a8] shrink-0">▾</span>
        </button>
        <div id="guideBooksBody" data-expandable="hidden" data-toggle-btn="guideBooksChevron" data-more-text="▾" data-less-text="▴" class="hidden px-4 pb-4 pt-1 border-t border-white/5">
          <div id="guideBooksContent" class="space-y-2.5">
            <div class="p-3 rounded-xl bg-[#0e1420] border border-white/10 space-y-1.5">
              <div class="flex items-center gap-2.5">
                <img id="guideIcon-rock" class="always-color w-10 h-10 rounded-lg bg-[#0b0e14] p-1" alt="" />
                <div class="flex-1">
                  <div class="flex items-center justify-between text-[11px]"><span class="font-semibold text-[#a8c8e0]">青春搖滾推理</span><span class="text-[#e6d8a8]">岡崎琢磨</span></div>
                  <div class="text-sm font-bold text-white">《下北澤搖滾推理事件簿》</div>
                </div>
              </div>
              <p class="text-xs leading-relaxed text-slate-300">菜鳥編輯音無多摩子與 Live House 店長五味淵，在下北澤地下展演空間解開五道搖滾日常謎題。</p>
            </div>
            <div class="p-3 rounded-xl bg-[#181022] border border-white/10 space-y-1.5">
              <div class="flex items-center gap-2.5">
                <img id="guideIcon-ghost" class="always-color w-10 h-10 rounded-lg bg-[#0b0e14] p-1" alt="" />
                <div class="flex-1">
                  <div class="flex items-center justify-between text-[11px]"><span class="font-semibold text-[#deb3c8]">1994 靈異推理</span><span class="text-[#e6d8a8]">高野和明</span></div>
                  <div class="text-sm font-bold text-white">《平交道的幽靈》</div>
                </div>
              </div>
              <p class="text-xs leading-relaxed text-slate-300">記者松田追查 1994 年無人平交道靈異底片，揭開城市暗面與無名女子真相。</p>
            </div>
          </div>
        </div>
      </div>

      <button onclick="startQuestFrom(0)" class="step-secondary w-full">
        <img id="startBtnIcon" class="hidden" alt="" />
        <span id="startQuestBtnLabel">從第 1 站重新開始</span>
      </button>
    </section>
  `;
}
