/* ===== 遊戲畫面 UI 的版面調整（UI編輯器.html 編輯、data/ui-layout.js 存檔）=====
   每個 UI 元素可以：移動（x、y px）、放大縮小（scale）、改透明度（opacity）、隱藏（hidden）。
   做法：照設定產生一段 CSS（<style id="uiLayoutCSS">），用 CSS 的 translate／scale 屬性疊在原本的樣式上，
   所以後來才建立的元素（例如左上隊員欄、彈藥顯示）也一樣會套用。
   要讓新的 UI 也能調整：在下面的 UI_ELEMENTS 多加一行（key 不要改，存檔用它對應）。
*/
// 細節（parts）：UI 裡面的零件，可以分開調 寬 w、高 h、文字大小 font、間距 gap、圓角 radius（px；沒填＝原本的大小）
const P = (key, label, sel, props) => ({ key, label, sel, props });
// 效果（fx）：UI 的動態效果設定，例如發光次數、放大比例、顏色（2026-12-16 起）。存在 items[元素].fx，遊戲程式用 uiFx(元素, 代號) 讀。
//   unit：欄位旁邊顯示的單位；css：要變成哪個 CSS 變數（toCss 把數字換成 CSS 寫法）；沒寫 css 的由程式自己讀（例如 js/mission-hud.js）
const FX = (key, label, unit, min, max, step, def, css, toCss) => ({ key, label, unit, min, max, step, def, css, toCss });
const FX_COLOR = (key, label, def, css) => ({ key, label, type: 'color', def, css });
const fxPercent = v => v / 100;   // 「108%」→ 1.08
const UI_ELEMENTS = [
  // group：編輯器裡的分組；sel：CSS 選擇器；origin：放大縮小的中心點；label：顯示名稱；parts：細節
  { key: 'mission',       group: '畫面左上', label: '目前任務文字',     sel: '#missionText',             origin: 'left top', parts: [
      P('text', '主要文字', '#missionText', ['font']), P('sub', '後面的小字（｜破壞異質核心）', '#missionText .mission-secondary', ['font']) ],
    fx: [   // 任務提示的發光、放大（js/mission-hud.js、css/style.css 的 #missionText）
      FX('glowPulses', '提示時亮幾下', '下', 1, 10, 1, 3),
      FX('glowSec', '每亮一下幾秒', '秒', .3, 5, .1, 1.3),
      FX('idleMinutes', '同一個任務停多久再亮一次（暫停不算）', '分鐘', .5, 30, .5, 3),
      FX('glowScale', '提示時放大', '%', 100, 150, 1, 108, '--mh-glow-scale', fxPercent),
      FX('hoverScale', '滑鼠移上去放大', '%', 100, 150, 1, 108, '--mh-hover-scale', fxPercent),
      FX_COLOR('glowColor', '光的顏色', '#ffbe50', '--mh-glow-color'),
      // 找太久時艾德林問要不要幫忙（js/stuck-hint.js）
      FX('stuckAskMinutes', '幾分鐘沒有進展，艾德林就問要不要幫忙（暫停不算）', '分鐘', .5, 60, .5, 20),
      FX('stuckArrowSec', '答應幫忙後，指路的箭頭出現幾秒', '秒', 5, 120, 1, 45) ] },
  // 點任務文字展開的說明卡片（js/mission-hud.js）：放在任務文字裡面，移動任務文字時會一起跟著走；這裡可以再單獨微調。UI 編輯器預覽裡一直開著
  { key: 'missionDetail', group: '畫面左上', label: '目前任務的說明卡片（點任務文字展開）', sel: '#missionDetail', origin: 'left top', parts: [
      P('self', '卡片', '#missionDetail', ['w', 'radius']),
      P('title', '標題（目前任務那一行）', '#missionDetail b', ['font']),
      P('text', '說明文字', '#missionDetail p', ['font']) ],
    fx: [ FX('detailSec', '打開後幾秒自動收起', '秒', 2, 30, 1, 8) ] },
  { key: 'squadButton',   group: '畫面左上', label: 'Y102隊員 按鈕',    sel: '#squadStatusButton',       origin: 'left top', parts: [P('self', '按鈕', '#squadStatusButton', ['w', 'h', 'font', 'radius'])] },
  { key: 'teamButton',    group: '畫面左上', label: '出勤配置 按鈕',    sel: '#teamEditButton',          origin: 'left top', parts: [P('self', '按鈕', '#teamEditButton', ['w', 'h', 'font', 'radius'])] },
  { key: 'achieveButton', group: '畫面左上', label: '成就 按鈕',        sel: '#achievementButton',       origin: 'left top', parts: [P('self', '按鈕', '#achievementButton', ['w', 'h', 'font', 'radius'])] },
  { key: 'fieldSquad',    group: '畫面左上', label: '隊員資訊（戰鬥中）', sel: '#fieldSquadHud',          origin: 'left top', parts: [
      P('avatar', '頭像框', '#fieldSquadHud .field-member-avatar', ['w', 'h', 'radius']),
      P('name', '名字', '#fieldSquadHud .field-member-status > b', ['font']),
      P('status', '名字＋血條那一塊', '#fieldSquadHud .field-member-status', ['w']),
      P('bar', '血條／SP 條', '#fieldSquadHud .field-member-status i', ['h']),
      P('load', '頭像上的精神負荷條（哨兵）', '#fieldSquadHud .field-load', ['h', 'radius']),
      P('num', '條上的數字', '#fieldSquadHud .field-bar-num', ['font']),
      P('list', '每位隊員之間', '#fieldSquadHud .field-squad-list', ['gap']) ] },
  { key: 'notices',       group: '畫面中間', label: '系統訊息',         sel: '#systemNotices',           origin: 'center top', parts: [P('text', '文字', '#systemNotices > *', ['font'])] },
  { key: 'pickups',       group: '畫面中間', label: '拾取提示',         sel: '#itemPickupNotices',       origin: 'center top', parts: [P('text', '文字', '#itemPickupNotices > *', ['font'])] },
  { key: 'fundCard',      group: '畫面右邊', label: '作戰經費提示卡（第一次到達地圖）', sel: '#fundCard', origin: 'right center', parts: [
      P('self', '卡片', '#fundCard', ['w', 'radius']),
      P('title', '標題（作戰經費 +$金額）', '#fundCard .fund-card-title', ['font']),
      P('body', '說明文字', '#fundCard .fund-card-body', ['font']) ] },
  { key: 'cardStack',     group: '畫面右邊', label: '右上角卡片欄（獎勵卡＋任務卡一起移動）', sel: '#rightCardStack', origin: 'right top', parts: [P('self', '整欄', '#rightCardStack', ['w', 'gap'])] },
  { key: 'rewardCard',    group: '畫面右邊', label: '獲得獎勵卡（艾德林報告完獎勵）', sel: '#rewardCard', origin: 'right center', parts: [
      P('self', '卡片', '#rewardCard', ['radius']),
      P('title', '標題（獲得獎勵）', '#rewardCard .reward-card-title', ['font']),
      P('source', '哪一筆獎勵', '#rewardCard .reward-card-source', ['font']),
      P('chip', '經費／碎片／物品標籤', '#rewardCard .reward-card-chips em', ['font']) ] },
  { key: 'skillUnlockCard', group: '畫面右邊', label: '技能已解鎖卡（好感度到了，輔助技能解鎖）', sel: '#skillUnlockCard', origin: 'right center', parts: [
      P('self', '卡片', '#skillUnlockCard', ['radius']),
      P('title', '標題（隊員技能已解鎖）', '#skillUnlockCard .skill-card-title', ['font']),
      P('member', '隊員名字標籤', '#skillUnlockCard .skill-card-member', ['font']),
      P('name', '技能名稱', '#skillUnlockCard .skill-card-name', ['font']),
      P('effect', '技能效果', '#skillUnlockCard .skill-card-effect', ['font']),
      P('note', '最下面的小字', '#skillUnlockCard .skill-card-note', ['font']) ] },
  { key: 'questCard',     group: '畫面右邊', label: '承接任務資訊卡（接到主線任務／支線指令）', sel: '#questCard', origin: 'right center', parts: [
      P('self', '卡片', '#questCard', ['radius']),
      P('title', '標題（承接主線任務／支線指令）', '#questCard .quest-card-title', ['font']),
      P('name', '任務名稱', '#questCard .quest-card-name', ['font']),
      P('goal', '目標文字', '#questCard .quest-card-goal', ['font']),
      P('tag', '主線／支線小標籤', '#questCard .task-tag', ['font']),
      P('note', '最下面的小字', '#questCard .quest-card-note', ['font']) ] },
  { key: 'buildBar',      group: '畫面下方', label: '建造列',           sel: '#buildToolbar',            origin: 'left bottom', parts: [
      P('slot', '物件按鈕框', '#buildQuickSlots .build-quick-slot', ['w', 'h', 'radius']),
      P('icon', '物件圖示', '#buildQuickSlots .build-quick-slot img', ['w', 'h']),
      P('name', '物件名稱', '#buildQuickSlots .build-quick-slot span', ['font']),
      P('gap', '物件按鈕之間', '#buildQuickSlots', ['gap']),
      P('tbtn', '建造／拆除按鈕', '#buildToolbar .tbtn', ['w', 'h', 'font', 'radius']) ] },
  { key: 'ammo',          group: '畫面下方', label: '武器與彈藥',       sel: '#ammoHud',                 origin: 'right bottom', parts: [
      // 代號 gun／stack／name 是舊版（換槍）留下來的，存檔用它對應，不要改；畫面零件已換成現在的子彈區（js/player-attack.js 的 buildAmmoHud）
      P('gun', '子彈的圖', '#ammoHud .bullet-stack img', ['w', 'h']),
      P('stack', '子彈圖的範圍', '#ammoHud .bullet-stack', ['w', 'h']),
      P('count', '子彈數字', '#ammoHud .ammo-text', ['font']),
      P('name', '子彈名稱（一般子彈、照明彈…）', '#ammoHud .ammo-name', ['font']) ] },
  // 切換子彈的滾輪提示：遊戲裡只在新手區、有第二種子彈時出現；UI 編輯器預覽裡一直顯示（js/player-attack.js 的 updateAmmoHud）。放在「武器與彈藥」後面，點到時才會優先選到它
  { key: 'ammoWheel',     group: '畫面下方', label: '切換子彈的滾輪提示（只在新手區出現）', sel: '#ammoHud .ammo-wheel-hint', origin: 'right bottom', parts: [
      P('text', '文字（切換）', '#ammoHud .ammo-wheel-hint', ['font']),
      P('gap', '滑鼠圖和文字之間', '#ammoHud .ammo-wheel-hint', ['gap']) ] },
  { key: 'baseMinimap',   group: '畫面下方', label: '小地圖（基地）',   sel: '#baseMinimap',             origin: 'right bottom', parts: [
      P('title', '標題（樓層・房間）', '#baseMinimap .bmap-title', ['font']),
      P('btn', '右上的按鈕', '#baseMinimap button', ['w', 'h', 'radius']) ] },
  { key: 'baseMinimapShow', group: '畫面下方', label: '小地圖收起後的按鈕', sel: '#baseMinimapShow',      origin: 'right bottom', parts: [P('self', '按鈕', '#baseMinimapShow', ['w', 'h', 'radius'])] },
  { key: 'navMinimap',    group: '畫面下方', label: '小地圖（戰鬥・導航記錄器）', sel: '#navMinimap',      origin: 'right bottom', parts: [
      P('title', '標題（導航記錄器）', '#navMinimap .nmap-title', ['font']),
      P('btn', '右上的按鈕', '#navMinimap button', ['w', 'h', 'radius']) ] },
  { key: 'navMinimapShow', group: '畫面下方', label: '戰鬥小地圖收起後的按鈕', sel: '#navMinimapShow',  origin: 'right bottom', parts: [P('self', '按鈕', '#navMinimapShow', ['w', 'h', 'radius'])] },
  { key: 'hud',           group: '下方資訊條', label: '整條資訊條',     sel: '#hud',                     origin: 'center', parts: [P('self', '資訊條', '#hud', ['h', 'radius'])] },
  { key: 'hudPlayer',     group: '下方資訊條', label: '溫特頭像與 HP／SP', sel: '#hud .hud-player',       origin: 'left center', parts: [
      P('self', '整塊', '#hud .hud-player', ['w']),
      P('avatar', '頭像框', '#hud .hud-player-avatar', ['w', 'h', 'radius']),
      P('name', '名字（溫特・嚮導部隊長）', '#hud .hud-player-status > b', ['font']),
      P('bar', 'HP／SP 條', '#hud .hud-player-bar', ['h']),
      P('num', '條上的數字', '#hud .hud-player-bar .bar-value', ['font']) ] },
  { key: 'quickSlots',    group: '下方資訊條', label: '快捷欄 1～0', sel: '#quickSupplies',         origin: 'center', parts: [
      P('slot', '格子', '#quickSupplies .quick-supply', ['w', 'h', 'radius']),
      P('icon', '道具圖示（高）', '#quickSupplies .quick-supply .qs-icon img', ['h']),
      P('count', '數量', '#quickSupplies .quick-supply .qs-text b', ['font']),
      P('key', '快捷鍵', '#quickSupplies .quick-supply kbd', ['font']),
      P('gap', '格子之間', '#quickSupplies', ['gap']) ] },
  { key: 'backpackBtn',   group: '下方資訊條', label: '背包按鈕',       sel: '#hudBackpackButton',       origin: 'center', parts: [
      P('self', '按鈕框', '#hudBackpackButton', ['w', 'h', 'font', 'radius']),
      P('icon', '背包圖示', '#hudBackpackButton .backpack-button-image', ['w', 'h']),
      P('key', '快捷鍵 B', '#hudBackpackButton kbd', ['font']) ] },
  { key: 'money',         group: '下方資訊條', label: '經費',           sel: '#hud .stat.money',         origin: 'center', parts: [
      P('self', '整塊', '#hud .stat.money', ['w']), P('label', '標題「經費」', '#hud .stat.money small', ['font']), P('num', '數字', '#hud .stat.money b', ['font']) ] },
  { key: 'crystal',       group: '下方資訊條', label: '異質碎片',       sel: '#hud .stat.crystal',       origin: 'center', parts: [
      P('self', '整塊', '#hud .stat.crystal', ['w']), P('icon', '碎片圖示', '#hud .stat.crystal .hud-stat-icon', ['w', 'h']),
      P('label', '標題「異質碎片」', '#hud .stat.crystal small', ['font']), P('num', '數字', '#hud .stat.crystal b', ['font']) ] },
  // 結算畫面（打贏、打輸都是同一張卡片）：在 UI 編輯器按「🏁 結算畫面」才看得到（範例畫面在 js/core-clear.js 的 coreClearUiPreview）
  { key: 'resultCard',    group: '結算畫面', label: '結算畫面（打贏、打輸都套用）', sel: '#overlay.result .overlay-card', origin: 'center top', parts: [
      P('self', '卡片', '#overlay.result .overlay-card', ['w', 'radius']),
      P('title', '標題（○○ 已控制）', '#overlay.result h2', ['font']),
      P('text', '說明文字', '#overlay.result #ov-text', ['font']),
      P('note', '剩幾隻／已徹底控制那一行', '#overlay.result .core-clear-note', ['font']),
      P('favor', '好感度那一行', '#overlay.result .core-favor-note', ['font']),
      P('stat', '數字格（作戰時間…）', '#overlay.result .br-stat', ['h', 'radius']),
      P('statLabel', '數字格的小標', '#overlay.result .br-stat small', ['font']),
      P('statNum', '數字格的數字', '#overlay.result .br-stat b', ['font']),
      P('block', '下面兩欄的框', '#overlay.result .br-block', ['radius']),
      P('blockTitle', '兩欄標題（打倒的異質體／本次取得）', '#overlay.result .br-block h4', ['font']),
      P('chip', '兩欄裡的項目標籤', '#overlay.result .br-chip', ['font']),
      P('btn', '按鈕（返回應變中心／留下來繼續探索）', '#overlay.result .result-actions button', ['font', 'h', 'radius']) ] },
  { key: 'tpadBtn',       group: '下方資訊條', label: 'T-Pad 按鈕',     sel: '#hudTpadButton',           origin: 'center', parts: [
      P('self', '按鈕框', '#hudTpadButton', ['w', 'h', 'font', 'radius']), P('key', '快捷鍵 T', '#hudTpadButton kbd', ['font']) ] },
];
const UI_PROP_NAMES = { w: '寬', h: '高', font: '文字大小', gap: '間距', radius: '圓角' };
// 每種細節數值要寫成哪些 CSS
const UI_PROP_CSS = {
  w: v => 'width:' + v + 'px !important;min-width:' + v + 'px !important;max-width:none !important;flex:none !important',
  h: v => 'height:' + v + 'px !important;min-height:' + v + 'px !important',
  font: v => 'font-size:' + v + 'px !important',
  gap: v => 'gap:' + v + 'px !important',
  radius: v => 'border-radius:' + v + 'px !important',
};
const UI_ITEM_DEFAULT = { x: 0, y: 0, scale: 1, opacity: 1, hidden: false };
let uiLayoutNow = null;   // 現在套用中的版面（遊戲：data/ui-layout.js；UI 編輯器預覽：編輯器傳來的）
// 讀某個 UI 的效果設定：有調過用調過的，沒調過用 UI_ELEMENTS 裡寫的預設值
function uiFx(elKey, fxKey) {
  const el = UI_ELEMENTS.find(e => e.key === elKey), def = el && (el.fx || []).find(f => f.key === fxKey);
  const v = (((uiLayoutNow && uiLayoutNow.items) || {})[elKey] || {}).fx;
  return v && v[fxKey] != null ? v[fxKey] : def ? def.def : undefined;
}
function uiLayoutCss(layout) {
  const items = (layout && layout.items) || {}, rules = [];
  for (const el of UI_ELEMENTS) {
    const it = { ...UI_ITEM_DEFAULT, ...(items[el.key] || {}) }, d = [];
    if (it.x || it.y) d.push('translate:' + (+it.x || 0) + 'px ' + (+it.y || 0) + 'px !important');
    if (+it.scale && +it.scale !== 1) d.push('scale:' + (+it.scale) + ' !important', 'transform-origin:' + el.origin);
    if (it.opacity != null && +it.opacity !== 1) d.push('opacity:' + Math.max(0, Math.min(1, +it.opacity)) + ' !important');
    if (it.hidden) d.push('visibility:hidden !important');
    if (d.length) rules.push(el.sel + '{' + d.join(';') + '}');
    for (const part of el.parts || []) {   // 細節
      const v = (it.parts || {})[part.key]; if (!v) continue;
      const pd = part.props.filter(k => typeof v[k] === 'number' && isFinite(v[k])).map(k => UI_PROP_CSS[k](v[k]));
      if (pd.length) rules.push(part.sel + '{' + pd.join(';') + '}');
    }
    const fd = (el.fx || []).filter(f => f.css && it.fx && it.fx[f.key] != null).map(f => f.css + ':' + (f.toCss ? f.toCss(it.fx[f.key]) : it.fx[f.key]) + ' !important');   // 效果：變成 CSS 變數
    if (fd.length) rules.push(el.sel + '{' + fd.join(';') + '}');
  }
  return rules.join('\n');
}
// 套用版面（遊戲開啟時套用檔案的設定；UI 編輯器預覽時直接呼叫它）
function applyUiLayout(layout) {
  let st = document.getElementById('uiLayoutCSS');
  if (!st) { st = document.createElement('style'); st.id = 'uiLayoutCSS'; document.head.appendChild(st); }
  st.textContent = uiLayoutCss(layout);
  uiLayoutNow = layout;
}
applyUiLayout(typeof UI_LAYOUT !== 'undefined' ? UI_LAYOUT : null);

// ---- UI 編輯器裡的預覽（?uiedit=1）：在遊戲畫面這邊處理選取、拖曳，用訊息跟編輯器溝通 ----
// （直接雙擊 HTML 打開時，瀏覽器不准編輯器直接碰 iframe 裡的畫面，所以一律用 postMessage）
if (/[?&]uiedit=1(&|$)/.test(location.search)) (() => {
  let layout = { items: {} }, selKey = null, drag = null, outline = null, curMode = null;
  const post = m => parent.postMessage(Object.assign({ src: 'uiedit-game' }, m), '*');
  const itemOf = key => Object.assign({}, UI_ITEM_DEFAULT, (layout.items || {})[key] || {});
  const elDef = key => UI_ELEMENTS.find(e => e.key === key);
  function hit(target) {   // 點到的東西屬於哪個 UI（越裡面的優先：資訊條裡的小區塊比整條資訊條優先）
    if (!target || !target.closest) return null;
    for (let i = UI_ELEMENTS.length - 1; i >= 0; i--) { const e = UI_ELEMENTS[i]; if (e.key !== 'hud' && target.closest(e.sel)) return e.key; }
    return target.closest('#hud') ? 'hud' : null;
  }
  function setup(mode) {   // 停在看得到所有 UI 的畫面：戰鬥區（暫停）、基地，或結算畫面（範例）
    try {
      curMode = mode;
      const list = mapList(), combat = mode !== 'base', result = mode === 'result';
      const mission = m => !m.safe && !/新手/.test(m.name || '') && typeof missionOfMap === 'function' && missionOfMap(m.id);   // 結算畫面用任務地圖（才有「返回應變中心」）；新手區的結算長得不一樣，跳過
      let idx = combat ? list.findIndex(m => !m.safe) : list.findIndex(m => /應變中心/.test(m.name));
      if (result && list.some(mission)) idx = list.findIndex(mission);
      switchMap(Math.max(0, idx)); newGame();
      const ov = document.getElementById('overlay'); if (ov) ov.style.display = 'none';
      G.running = true;
      if (combat && typeof setPaused === 'function') setPaused(true);
      if (combat && G.player) { ammoHudKey = ''; updateAmmoHud(); }   // 一開就暫停、遊戲迴圈還沒畫過右下角子彈區：先畫一次，「武器與彈藥」「切換子彈的滾輪提示」才看得到（js/player-attack.js）
      document.querySelectorAll('#itemIntro, #pauseBadge').forEach(el => el.classList.add('hidden'));
      const editors = document.getElementById('editors'); if (editors) editors.style.display = 'none';
      if (result && typeof coreClearUiPreview === 'function') setTimeout(() => { if (curMode !== 'result') return; coreClearUiPreview(); if (ov) ov.style.display = ''; }, 600);   // 用遊戲真的結算程式畫一張範例（等地圖載完的提示跑完再畫，才不會被蓋掉）
    } catch (e) { console.warn('UI編輯器預覽：準備畫面失敗', e); }
  }
  window.addEventListener('message', e => {
    const m = e.data; if (!m || m.src !== 'uiedit-editor') return;
    if (m.type === 'layout') { layout = m.layout || { items: {} }; applyUiLayout(layout); }
    else if (m.type === 'select') { selKey = m.key; measure(m.key); }
    else if (m.type === 'fxPreview') window.dispatchEvent(new CustomEvent('uiFxPreview', { detail: m.key }));   // 「▶ 預覽效果」：交給那個 UI 自己的程式播一次（例如 js/mission-hud.js）
    else if (m.type === 'missionText') missionHudPreviewText(m.data, m.stage);   // 正在改「目前任務」的文字（js/mission-hud.js）
    else if (m.type === 'setup') setup(m.mode);
    else if (m.type === 'ping' && document.readyState !== 'loading') post({ type: 'ready' });   // 編輯器在問「好了沒」：程式都載完就回答（不用等圖片下載完）
  });
  function measure(key) {   // 選到的 UI：量每個細節現在的大小，給編輯器當「原本」的參考
    const d = elDef(key); if (!d) return;
    const values = {};
    for (const part of d.parts || []) {
      const el = document.querySelector(part.sel); if (!el) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), v = {};
      for (const k of part.props) v[k] = Math.round(k === 'w' ? el.offsetWidth || r.width : k === 'h' ? el.offsetHeight || r.height : k === 'font' ? parseFloat(cs.fontSize) : k === 'gap' ? parseFloat(cs.columnGap || cs.gap) || 0 : parseFloat(cs.borderTopLeftRadius) || 0);
      values[part.key] = v;
    }
    post({ type: 'measure', key, values });
  }
  const block = ev => { if (hit(ev.target)) { ev.preventDefault(); ev.stopPropagation(); } };
  document.addEventListener('pointerdown', ev => {
    const key = hit(ev.target); if (!key) return;
    ev.preventDefault(); ev.stopPropagation();
    selKey = key; post({ type: 'pick', key }); measure(key);
    const it = itemOf(key); drag = { key, sx: ev.clientX, sy: ev.clientY, x: it.x, y: it.y };
  }, true);
  document.addEventListener('pointermove', ev => {
    if (!drag) return; ev.preventDefault();
    const x = Math.round(drag.x + ev.clientX - drag.sx), y = Math.round(drag.y + ev.clientY - drag.sy);
    layout.items = layout.items || {}; layout.items[drag.key] = Object.assign({}, layout.items[drag.key] || {}, { x, y }); applyUiLayout(layout);   // 先在這邊動，拖起來比較順
    post({ type: 'move', key: drag.key, x, y });
  }, true);
  document.addEventListener('pointerup', () => { if (drag) { post({ type: 'moved', key: drag.key }); drag = null; } }, true);
  for (const t of ['click', 'mousedown', 'mouseup', 'contextmenu', 'dblclick']) document.addEventListener(t, block, true);
  document.addEventListener('keydown', ev => {   // 方向鍵交給編輯器微調
    if (!selKey || !ev.key.startsWith('Arrow')) return;
    ev.preventDefault(); ev.stopPropagation(); post({ type: 'arrow', key: ev.key, shift: ev.shiftKey });
  }, true);
  function loop() {   // 選到的 UI 外面畫一圈虛線
    if (!outline && document.body) { outline = document.createElement('div'); outline.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;border:2px dashed #7fd7da;border-radius:6px;box-shadow:0 0 0 9999px rgba(0,0,0,.18);display:none'; document.body.appendChild(outline); }
    if (outline) {
      const d = elDef(selKey), el = d && document.querySelector(d.sel);
      if (el && el.getClientRects().length) { const r = el.getBoundingClientRect(); Object.assign(outline.style, { display: 'block', left: (r.left - 3) + 'px', top: (r.top - 3) + 'px', width: (r.width + 6) + 'px', height: (r.height + 6) + 'px' }); }
      else outline.style.display = 'none';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

})();
