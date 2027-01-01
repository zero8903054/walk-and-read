function travelerViews(part) {
  const meter = prefix => '<span class="tr-meter"><span id="'+prefix+'Bar"></span></span>';
  const level = prefix => '<span class="tr-lv" id="'+prefix+'Level">Lv.1</span>';
  const pause = '<button type="button" class="tr-motion" aria-label="暫停角色動畫">'+deckMark('pause')+'</button>';
  if (part==="home") return [
    '<section class="tr-home tr" data-no-inline-edit="true" aria-label="我的走讀護照">',
      '<div class="tr-picture"><button type="button" id="trAvatar" aria-label="選擇散步角色">',
        '<canvas id="trHomeScene" width="190" height="166"></canvas></button>',pause,'</div>',
      '<button class="tr-profile" id="trProfile" type="button">',
        '<span class="tr-kicker">走讀護照 <span aria-hidden="true">✨</span></span>',
        '<span class="tr-line">',level("trHome"),'<strong id="trName">旅人</strong></span>',
        meter("trHome"),'<span id="trHomeExp"></span><span id="trHomeCount"></span>',
        '<span class="tr-open" id="trEdit">編輯個人資訊 ›</span>',
      '</button><p class="tr-warning" hidden>瀏覽器未開放儲存，進度只保留到關閉或重整本頁。</p>',
    '</section>'
  ].join("");
  if(part==="walk") return [
    '<section class="tr-walk tr" data-no-inline-edit="true" aria-label="旅人等級與到站打卡">',
      '<div class="tr-picture"><canvas id="trWalkScene" width="384" height="166" aria-label="走讀動畫"></canvas>',
        '<span class="tr-location" id="trScenery"></span>',pause,'</div>',
      '<div class="tr-row"><button id="trWalkProfile" type="button">',
        '<span class="tr-line">',level("trWalk"),'<strong id="trWalkName"></strong><span>›</span></span>',
        meter("trWalk"),'<span id="trWalkExp"></span></button>',
        '<button id="trStamp" type="button" class="tr-cta">到站打卡</button></div>',
      '<p id="trNotice" role="status" hidden></p><details class="fold" id="trMore"><summary>打卡說明、收藏與 GPS</summary><p id="trHint"></p>',
      '<div class="tr-tools"><button type="button" id="trBag">我的收藏</button>',
        '<button type="button" id="trGPS" aria-pressed="false">開啟 GPS 計程</button></div></details>',
      '<p id="trSignal" role="status" hidden></p>',
      '<p class="tr-warning" hidden>目前只能暫存，重整後會失去這次的進度。</p>',
    '</section>'
  ].join("");
  return [
    '<dialog id="travelerDialog" class="reader-dialog tr" data-no-inline-edit="true" aria-labelledby="trTitle">',
      '<form id="trForm" novalidate>',
        '<div class="reader-head"><h2 id="trTitle">我的走讀護照</h2>',
          '<button type="button" id="trCancel" class="reader-close" aria-label="取消編輯" autofocus>'+closeMark()+'</button></div>',
        '<div class="tr-picture"><canvas id="trScene" width="384" height="166"></canvas>',
          '<span class="tr-location" id="trRoleName"></span>',pause,'</div>',
        '<div class="tr-main"><div class="tr-line">',level("trSheet"),'<strong id="trKM"></strong>',
          '<span id="trStamps"></span></div>',meter("trSheet"),'<p id="trSheetExp"></p>',
          '<div class="tr-id"><label for="trID">旅人 ID</label>',
          '<input id="trID" name="nickname" type="text" placeholder="替自己取個名字" maxlength="24" ',
          'autocorrect="off" autocapitalize="off" autocomplete="off" spellcheck="false" aria-describedby="trRules trErr"></div>',
          '<p id="trRules">1～12 字，可用中日英文字與數字。只存於此瀏覽器。</p>',
          '<div class="tr-tabs"><button id="trChoose" type="button" aria-controls="trRoles">角色</button>',
            '<button id="trGear" type="button" aria-controls="trCollection">景點收藏</button></div>',
          '<div id="trRoles" aria-label="選擇散步角色"></div>',
          '<div id="trCollection" hidden><p id="trTry" role="status"></p><div id="trItems"></div></div>',
          '<details class="tr-guide"><summary>如何升級、收集裝飾？</summary>',
            '<p>到站時按「到站打卡」，第一次蓋章是起點。當天依序在相鄰兩站打卡就會累積里程。每 1 公里升一級，改名或換角色都會保留進度。</p>',
            '<p>加賀依行程步行時間每分鐘估算 60 公尺，下北澤按兩站座標估算直線距離。同一路線每站每天只蓋一次章，以日本時間換日。</p>',
            '<p>需要實測時，可在走讀頁開啟 GPS 計程。畫面留在走讀頁才會計程，離開或切到背景就會停止。已計程的路段不再加估算里程。只保存距離，不保存定位座標。</p>',
            '<p>指定景點首次打卡可收下紀念品。可同時戴一件頭飾、背飾、徽章，帶一位旅伴。換裝後記得儲存。</p>',
          '</details>',
        '</div>',
        '<div class="tr-actions"><p id="trErr" role="alert" hidden></p>',
          '<p class="tr-warning" hidden>此瀏覽器無法儲存，下次開啟不會保留進度。</p>',
          '<button type="submit" class="tr-cta" id="trSave">儲存旅人</button></div>',
      '</form>',
    '</dialog>'
  ].join("");
}
