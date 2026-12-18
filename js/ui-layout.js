/* ===== 遊戲畫面 UI 的版面調整（UI編輯器.html 編輯、data/ui-layout.js 存檔）=====
   每個 UI 元素可以：移動（x、y px）、放大縮小（scale）、改透明度（opacity）、隱藏（hidden）、改寬高／字級／間距／圓角。
   做法：照設定產生一段 CSS（<style id="uiLayoutCSS">），用 CSS 的 translate／scale 屬性疊在原本的樣式上，
   所以後來才建立的元素（例如左上隊員欄、彈藥顯示）也一樣會套用。
   畫面上的東西不用登記也能在 UI 編輯器直接點來改（存在設定檔的 free）。
   常用的 UI 可以在下面的 UI_ELEMENTS 多加一行：清單裡才有名字、遊戲改版換了結構也比較認得出來（key 不要改，存檔用它對應）。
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
      FX('stuckAskMinutes', '幾分鐘沒有進展，艾德林就問要不要幫忙（暫停不算）', '分鐘', .5, 60, .5, 15),   // 2026-12-18 nakedwind 定：20 → 15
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
  { key: 'ballPlay',      group: '畫面中間', label: '丟球遊戲的計時（跟球球玩）', sel: '#ballPlayHud', origin: 'center top', parts: [
      P('self', '外框', '#ballPlayHud', ['w', 'radius']),
      P('title', '標題（丟球遊戲）', '#ballPlayHud b', ['font']),
      P('time', '時間', '#ballPlayHud .bp-time', ['font']),
      P('hint', '下面的小字', '#ballPlayHud .bp-hint', ['font']) ] },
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
/* 設定檔裡一個「可以調的東西」有三種，編輯器和遊戲都用同一種代號（id）稱呼：
     item:代號         上面 UI_ELEMENTS 的一整個 UI           → 存在 items[代號]
     part:代號/零件     UI 裡面的零件（頭像框、名字…）           → 存在 items[代號].parts[零件]
     free:CSS 選擇器    表上沒有、直接在畫面上點到的其他東西       → 存在 free[選擇器]（不用事先登記）
   每一種都可以調：x、y（位移 px）、scale、opacity、hidden、w、h、font、gap、radius。
   base＝它原本就有的位移（原本靠 translate 置中的東西，要疊加上去才不會跑掉）；inline＝它原本是行內文字，要變成區塊才搬得動。
   baseScale＝它原本就有的放大倍率（例如開發工坊的圖，每張不一樣）：scale 是在這上面再乘，所以 100% 永遠＝原本的大小。 */
const UI_SIZE_PROPS = ['w', 'h', 'font', 'gap', 'radius'];
const uiElementOf = key => UI_ELEMENTS.find(e => e.key === key);
// 零件的選擇器跟整個 UI 一樣＝就是它自己（例如按鈕的寬高）：選整個 UI 時直接調這一份，不會有兩個地方存同一個寬
const uiSelfPart = e => (e.parts || []).find(p => p.sel === e.sel);
function uiParseId(id) {
  const i = id.indexOf(':'), kind = id.slice(0, i), rest = id.slice(i + 1);
  if (kind === 'free') return { kind, sel: rest };
  const [key, partKey] = rest.split('/'), el = uiElementOf(key); if (!el) return null;
  if (kind === 'item') return { kind, key, el, sel: el.sel };
  const part = (el.parts || []).find(p => p.key === partKey); return part ? { kind: 'part', key, el, part, sel: part.sel } : null;
}
// 讀一個東西目前的設定（沒調過的欄位不會出現）
function uiRead(layout, id) {
  const t = uiParseId(id); if (!t) return {};
  if (t.kind === 'free') return { ...((layout.free || {})[t.sel] || {}) };
  const it = (layout.items || {})[t.key] || {};
  if (t.kind === 'part') return { ...((it.parts || {})[t.part.key] || {}) };
  const self = uiSelfPart(t.el), { parts, ...own } = it;
  return { ...own, ...(self ? (parts || {})[self.key] || {} : {}) };
}
// 改一個東西的設定：patch 的值給 null＝恢復原本；跟原本一樣的欄位不寫進檔案
function uiWrite(layout, id, patch) {
  const t = uiParseId(id); if (!t) return;
  const put = (o, k, v) => { if (v == null || v === UI_ITEM_DEFAULT[k]) delete o[k]; else o[k] = typeof v === 'number' ? (k === 'scale' ? Math.round(v * 10000) / 10000 : Math.round(v * 100) / 100) : v; };   // 縮放多留兩位，才存得下 99.9%、99.95%
  const tidy = o => { if (!o.x && !o.y) delete o.base; if (!('scale' in o)) delete o.baseScale; if (o.inline && !['x', 'y', 'scale', 'w', 'h'].some(k => k in o)) delete o.inline; return o; };
  const blank = o => !Object.keys(o).some(k => k !== 'name' && k !== 'scene');
  if (t.kind === 'free') {
    const free = layout.free = layout.free || {}, o = free[t.sel] = free[t.sel] || {};
    for (const [k, v] of Object.entries(patch)) put(o, k, v);
    if (blank(tidy(o))) delete free[t.sel]; if (!Object.keys(free).length) delete layout.free;
    return;
  }
  const items = layout.items = layout.items || {}, it = items[t.key] = items[t.key] || {}, part = t.part || uiSelfPart(t.el);
  for (const [k, v] of Object.entries(patch)) {
    if (part && (t.kind === 'part' || UI_SIZE_PROPS.includes(k))) { it.parts = it.parts || {}; put(it.parts[part.key] = it.parts[part.key] || {}, k, v); }
    else put(it, k, v);
  }
  for (const [k, o] of Object.entries(it.parts || {})) if (blank(tidy(o))) delete it.parts[k];
  if (it.parts && !Object.keys(it.parts).length) delete it.parts;
  if (blank(tidy(it))) delete items[t.key];
}
// 整個恢復原本：整個 UI 連裡面的零件一起恢復
function uiClear(layout, id) {
  const t = uiParseId(id); if (!t) return;
  if (t.kind === 'item') { if (layout.items) delete layout.items[t.key]; return; }
  uiWrite(layout, id, Object.fromEntries(Object.keys(uiRead(layout, id)).map(k => [k, null])));
}
// 一個東西的設定 → CSS 內容
function uiRuleBody(v, origin) {
  const d = [], num = k => typeof v[k] === 'number' && isFinite(v[k]);
  if (v.inline) d.push('display:inline-block !important');
  if (v.x || v.y) {
    const b = v.base || ['0px', '0px'], plus = (from, n) => /^0(px)?$/.test(from) ? n + 'px' : 'calc(' + from + ' + ' + n + 'px)';
    d.push('translate:' + plus(b[0], +v.x || 0) + ' ' + plus(b[1], +v.y || 0) + ' !important');
  }
  if (+v.scale && +v.scale !== 1) {
    if (v.baseScale) d.push('scale:' + v.baseScale.map(b => 'calc(' + b + ' * ' + (+v.scale) + ')').join(' ') + ' !important');   // 原本就有縮放：中心點也照原本的，不然會整個跳開
    else d.push('scale:' + (+v.scale) + ' !important', 'transform-origin:' + origin);
  }
  if (v.opacity != null && +v.opacity !== 1) d.push('opacity:' + Math.max(0, Math.min(1, +v.opacity)) + ' !important');
  if (v.hidden) d.push('visibility:hidden !important');
  for (const k of UI_SIZE_PROPS) if (num(k)) d.push(UI_PROP_CSS[k](v[k]));
  return d.join(';');
}
/* 裝備的圖：一種裝備只有一份大小、位置。在開發工坊的格子上調（存在 free，選擇器用 uiGearSel 產生），
   「製作」「升級」兩頁的格子直接套用；背包、目前裝備、T-Pad… 其他顯示這張圖的地方，照圖片大小換算後也套用（做法跟 js/squad-gear.js 的 applySquadGearLook 一樣）。
   例外：工坊下方說明欄的大圖，每件有自己的設定（開發工坊編輯器）。 */
const UI_GEAR_TILE = 85.2;   // 工坊格子裡圖框的邊長（px）：位移是在這個大小下調的
const UI_GEAR_ELSEWHERE = ':not(.ws-tile-icon img, .ws-info img)';
const uiGearSel = id => '#workshop button.ws-tile:is([data-ws-pick="g\\:' + id + '"],[data-ws-pick^="g\\:' + id + '#"]) > span.ws-tile-icon > img';
const uiGearList = () => typeof EQUIPMENT !== 'undefined' ? EQUIPMENT.filter(d => d.image) : [];   // 編輯器那一頁沒有載入裝備資料
function uiGearCss(free) {
  return uiGearList().map(d => {
    const v = free[uiGearSel(d.id)]; if (!v || !(v.x || v.y || v.scale)) return '';
    const pct = n => Math.round((+n || 0) / UI_GEAR_TILE * 10000) / 100 + '%';
    return 'img[src="' + String(d.image).replace(/["\\]/g, '\\$&') + '"]' + UI_GEAR_ELSEWHERE + '{scale:' + (+v.scale || 1) + ';translate:' + pct(v.x) + ' ' + pct(v.y) + '}';
  }).filter(Boolean);
}
function uiLayoutCss(layout) {
  const items = (layout && layout.items) || {}, free = (layout && layout.free) || {}, rules = [];
  const add = (sel, body) => { if (body) rules.push(sel + '{' + body + '}'); };
  for (const el of UI_ELEMENTS) {
    const it = items[el.key]; if (!it) continue;
    add(el.sel, uiRuleBody(it, el.origin));
    for (const part of el.parts || []) { const v = (it.parts || {})[part.key]; if (v) add(part.sel, uiRuleBody(v, 'left top')); }   // 細節
    add(el.sel, (el.fx || []).filter(f => f.css && it.fx && it.fx[f.key] != null).map(f => f.css + ':' + (f.toCss ? f.toCss(it.fx[f.key]) : it.fx[f.key]) + ' !important').join(';'));   // 效果：變成 CSS 變數
  }
  for (const [sel, v] of Object.entries(free)) add('html:is(html,#uiLayoutCSS)' + ':is(html,#uiLayoutCSS)'.repeat(sel.includes('^=') ? 1 : /\[data-|:nth-child/.test(sel) ? 2 : 0) + ' body ' + sel, uiRuleBody(v, 'left top'));   // 前面那段只是讓這條規則比較「強」，蓋得過遊戲原本的樣式；越指定越強：只改這一個 ＞ 同一種裝備（例如所有戰術手套）＞ 這種格子全部
  return rules.concat(uiGearCss(free)).join('\n');
}
/* 改過的文字（設定檔的 texts）：CSS 選擇器 → { 原文: { to: 新文字, scene: 在哪個畫面（給編輯器看） } }
   畫面上的字是遊戲程式寫上去的，所以在旁邊盯著：一出現原文就換成新的（還沒畫到螢幕上就換好，不會閃）。
   原文裡的數字記成 {n}：「持有 {n}」→「擁有 {n}」，數字照樣跟著遊戲變。只換顯示，遊戲資料（道具名稱…）不會動到。 */
const UI_NUM = /\d+(?:[.,]\d+)*/g;
const uiTextKey = s => s.replace(UI_NUM, '{n}');
const uiTexts = (() => {
  const done = new WeakMap();   // 換過的文字 → 原文
  let rules = new Map(), sig = '{}', watch = null;
  const original = node => { const d = done.get(node); return d && d.to === node.nodeValue ? d.from : node.nodeValue; };
  const ruleFor = (el, text) => { for (const k of [text, uiTextKey(text)]) for (const r of rules.get(k) || []) try { if (el.matches(r.sel)) return r; } catch (_) { /* 選擇器寫壞了：跳過這一條 */ } return null; };
  function fix(node) {
    const el = node.parentElement; if (!el || /^(SCRIPT|STYLE|TEXTAREA)$/.test(el.tagName)) return;
    const from = original(node), text = from.trim(), r = text && ruleFor(el, text), nums = r ? text.match(UI_NUM) || [] : []; let i = 0;
    const to = r ? from.replace(text, () => r.to.replace(/\{n\}/g, () => nums[i++] ?? '')) : from;
    if (node.nodeValue !== to) node.nodeValue = to;
    if (r) done.set(node, { from, to }); else done.delete(node);
  }
  function walk(root) {
    if (root.nodeType === 3) { fix(root); return; } if (root.nodeType !== 1) return;
    for (const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); w.nextNode();) fix(w.currentNode);
  }
  function set(texts) {
    const now = JSON.stringify(texts || {}); if (now === sig) return; sig = now;
    rules = new Map();
    for (const [sel, list] of Object.entries(texts || {})) for (const [from, v] of Object.entries(list)) rules.set(from, [...(rules.get(from) || []), { sel, to: v.to }]);
    if (!watch) {   // 沒有改過文字就完全不用盯
      watch = new MutationObserver(list => {
        for (const m of list) if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk);
        watch.takeRecords();   // 自己換上去的不用再看一次
      });
      watch.observe(document.documentElement, { childList: true, characterData: true, subtree: true });
    }
    walk(document.documentElement); watch.takeRecords();
  }
  return { set, original };
})();
// 套用版面（遊戲開啟時套用檔案的設定；UI 編輯器預覽時直接呼叫它）
function applyUiLayout(layout) {
  let st = document.getElementById('uiLayoutCSS');
  if (!st) { st = document.createElement('style'); st.id = 'uiLayoutCSS'; document.head.appendChild(st); }
  st.textContent = uiLayoutCss(layout);
  uiLayoutNow = layout;
  uiTexts.set(layout && layout.texts);
}
applyUiLayout(typeof UI_LAYOUT !== 'undefined' ? UI_LAYOUT : null);

/* ---- UI 編輯器裡的遊戲畫面（塔防原型.html?uiedit=1）----
   編輯時遊戲上面蓋一層看不見的玻璃（shadow DOM）：所有點擊、按鍵都由這裡處理，不會按到遊戲的按鈕；
   點選、拖曳、縮放、對齊都在這邊算好，改完把整份版面傳給編輯器（編輯器負責復原、暫存、存檔）。
   （直接雙擊 HTML 打開時，瀏覽器不准編輯器直接碰 iframe 裡的畫面，所以一律用 postMessage）
   編輯器 → 遊戲：ping、layout、scene、play、pick、set、text、clear、nudge、align、scope、reveal、revealText、fxPreview、missionText
   遊戲 → 編輯器：ready、layout（改了版面）、sel（目前選到什麼、數字）、scene、key、say */
if (/[?&]uiedit=1(&|$)/.test(location.search)) (() => {
  let layout = { items: {} }, sels = [], stack = [], hover = null, drag = null, marquee = null, play = false, scene = '', world = '', lastInfo = '';
  const post = m => parent.postMessage(Object.assign({ src: 'uiedit-game' }, m), '*');
  const $ = id => document.getElementById(id);

  // ---- 可以切換的遊戲畫面 ----
  // world：要先待在哪裡（combat 戰鬥區／base 基地／result 結算）；open：怎麼打開這個面板（都用遊戲自己的功能）
  const talkTo = type => openDialogue(G.towers.find(t => t.type === type) || G.towers[0]);
  const app = id => () => { openTPad(); launchTPadApp(id); };
  const keepSample = (box, make) => { box.replaceChildren(); make(); const copies = [...box.children].map(c => c.cloneNode(true)); box.replaceChildren(...copies); };   // 訊息幾秒後會自己消失：換成不會消失的複本
  const SCENES = [
    { id: 'combat', name: '⚔️ 戰鬥區', group: '遊戲畫面', world: 'combat' },
    { id: 'base', name: '🏠 基地', group: '遊戲畫面', world: 'base' },
    { id: 'result', name: '🏁 結算畫面（範例）', group: '遊戲畫面', world: 'result' },
    { id: 'title', name: '🎬 開始畫面', group: '遊戲畫面', world: 'base', open: () => showTitleScreen() },
    { id: 'notices', name: '系統訊息、撿到東西（範例）', group: '提示', world: 'combat', open: () => {
      keepSample($('systemNotices'), () => { systemNotice('艾德林：範例訊息'); systemNotice('營地遭到攻擊（範例）', true); });
      keepSample($('itemPickupNotices'), () => { const it = allItems()[0]; showItemPickupNotice(it, 2, false); showItemPickupNotice(allItems()[1] || it, 1, false); }); } },
    { id: 'fund', name: '作戰經費提示卡', group: '提示', world: 'combat' },
    { id: 'cards', name: '獎勵卡、任務卡、技能解鎖卡', group: '提示', world: 'combat' },
    { id: 'dialogue', name: '💬 對話框', group: '對話、選單', world: 'base', open: () => { talkTo('red'); finishDialogueTyping(); } },
    { id: 'ballPlay', name: '🎾 丟球遊戲', group: '對話、選單', world: 'base', open: () => startBallPlay(G.npcs.find(n => n.id === 'ball')) },
    { id: 'gift', name: '🎁 送禮選單', group: '對話、選單', world: 'base', open: () => { talkTo('red'); openGiftPicker(); } },
    { id: 'elevator', name: '🛗 電梯選單', group: '對話、選單', world: 'base', open: () => openElevatorMenu() },
    { id: 'settings', name: '⚙ 設定視窗', group: '對話、選單', world: 'base', open: () => openSettings() },
    { id: 'tpad', name: '📱 T-Pad 主畫面', group: 'T-Pad', world: 'base', open: () => openTPad() },
    ...TPAD_SCENES().map(([id, name]) => ({ id: 'app-' + id, name: 'T-Pad：' + name, group: 'T-Pad', world: 'base', open: app(id) })),
    { id: 'board', name: '📋 作戰桌（任務板）', group: '面板', world: 'base', open: () => openMissionBoard() },
    { id: 'team', name: '出勤配置', group: '面板', world: 'base', open: () => openTeamPanel() },
    { id: 'workshop', name: '🔧 開發工坊', group: '面板', world: 'base', open: () => openWorkshop('make') },
    { id: 'shop', name: '🏪 商店', group: '面板', world: 'base', open: () => openSupplyShop() },
    { id: 'wardrobe', name: '👗 衣櫃', group: '面板', world: 'base', open: () => openWardrobe() },
    { id: 'gacha', name: '扭蛋機', group: '面板', world: 'base', open: () => openGacha() },
    { id: 'practice', name: '🎯 訓練設定', group: '面板', world: 'base', open: () => openPracticePanel() },
    { id: 'target', name: '打靶場', group: '面板', world: 'base', open: () => openTargetPractice() },
    { id: 'pc', name: '💻 電腦桌面', group: '面板', world: 'base', open: () => openPcDesktop() },
    { id: 'supply', name: '📦 營地物資箱', group: '面板', world: 'base', open: () => openCampSupply('supply') },
  ];
  function TPAD_SCENES() { return [['squad', 'Y102隊員'], ['mission', '任務'], ['achieve', '成就'], ['bestiary', '怪物圖鑑'], ['settings', '設定'], ['save', '存檔'], ['map', '地圖'], ['memory', '回憶'], ['battlelog', '作戰紀錄']]; }
  // 表上的 UI 在哪個畫面才看得到（沒寫＝戰鬥區、基地都看得到）
  const SCENE_OF = { ballPlay: 'ballPlay', fieldSquad: 'combat', buildBar: 'combat', ammo: 'combat', navMinimap: 'combat', baseMinimap: 'base', resultCard: 'result',
    notices: 'notices', pickups: 'notices', fundCard: 'fund', cardStack: 'cards', rewardCard: 'cards', skillUnlockCard: 'cards', questCard: 'cards' };
  // 這些區塊已經有自己的編輯器（位置、大小存在別的檔案）：這裡不能改，免得同一個位置有兩個地方在存
  const OWNERS = [
    { sel: '#backpack', name: '🎒 背包編輯器', file: '背包編輯器.html' },
    { sel: '#tpad .sq-app', name: '🧑‍🚀 Y102隊員裝備／技能編輯器', file: '隊員裝備技能編輯器.html' },
    { sel: '#bestiary, #tpad .bst-app', name: '📕 怪物圖鑑編輯器', file: '怪物圖鑑編輯器.html' },
    { sel: '#overlay .title-story, #overlay .cov-stage', name: '🎬 封面編輯器', file: '封面編輯器.html' },
  ];
  function closePanels() {   // 換畫面前把開著的面板都關掉
    for (const close of [() => stopBallPlay(), () => closeGiftPicker(true), () => closeDialogue(true), () => closeTPad(true), () => closeElevatorMenu(), () => closeSettings(true), () => closeMissionBoard(true), () => closeTeamPanel(),
      () => closeWorkshop(true), () => closeSupplyShop(true), () => closeBackpack(true), () => closeWardrobe(), () => closeGacha(), () => closePracticePanel(true), () => closeTargetPractice(), () => closePcDesktop(),
      () => closeCampSupply(), () => closeBestiary(), () => closeAchievementPanel(), () => closeSquadPanel(), () => closeCaptainImpression(), () => closeClawMachine(), () => closeSentryMenu(), () => closeGroundMenu()])
      try { close(); } catch (_) { /* 這個面板還沒建立過，不用關 */ }
    $('systemNotices').replaceChildren(); $('itemPickupNotices').replaceChildren();
  }
  function goWorld(w) {   // 停在看得到 UI 的地方：戰鬥區（暫停）、基地，或結算畫面（範例）
    const list = mapList(), mission = m => !m.safe && !/新手/.test(m.name || '') && missionOfMap(m.id);   // 結算畫面用任務地圖（才有「返回應變中心」）；新手區的結算長得不一樣，跳過
    let idx = w === 'base' ? list.findIndex(m => /應變中心/.test(m.name)) : list.findIndex(m => !m.safe);
    if (w === 'result' && list.some(mission)) idx = list.findIndex(mission);
    switchMap(Math.max(0, idx)); newGame();
    G.running = true;
    if (w !== 'base') { ammoHudKey = ''; updateAmmoHud(); setPaused(true); }   // 暫停後遊戲不會自己畫彈藥：先叫它畫一次
    else for (const it of allItems()) Map.prototype.set.call(supplyInventory, it.id, 3);   // 基地：每種物品都放 3 個，商店（賣出）、背包、送禮這些面板才看得到、調得到所有物品；用原生 set 跳過背包容量限制（js/backpack.js），不然後面的物品放不進去（預覽不會存檔，不會留下來）
    world = w;
  }
  let sceneRun = 0;
  function setScene(id, then) {
    const s = SCENES.find(x => x.id === id) || SCENES[0], run = ++sceneRun; closeType(false);
    sels = []; stack = []; hover = null; menu.style.display = 'none'; scene = s.id; document.documentElement.dataset.uiscene = s.id;
    try {
      closePanels();
      const fresh = world !== s.world || world === 'result';
      if (fresh) goWorld(s.world);
      hideOverlay(); overlay.classList.remove('title-screen', 'booting');   // 真的關掉開始畫面（只藏起來的話，下方資訊條、建造列也會跟著不見）
      document.querySelectorAll('#itemIntro, #pauseBadge').forEach(el => el.classList.add('hidden'));
      $('editors').style.display = 'none';
      setTimeout(() => {   // 等地圖載完的提示跑完再畫，才不會被蓋掉
        if (run !== sceneRun) return;
        try {
          if (s.world === 'result') coreClearUiPreview();   // 用遊戲真的結算程式畫一張範例
          if (s.open) s.open();
        } catch (e) { console.warn('UI編輯器：打不開', s.name, e); post({ type: 'say', text: '「' + s.name + '」打不開，可以改按「🎮 操作遊戲」自己打開', err: true }); }
        if (then) setTimeout(then, 60);
        tell();
      }, fresh ? (s.world === 'result' ? 600 : 250) : 30);
    } catch (e) { console.warn('UI編輯器預覽：準備畫面失敗', e); }
    post({ type: 'scene', scene: s.id }); tell();
  }

  // ---- 認出點到的是什麼 ----
  const SKIP = 'html, body, canvas, #wrap, #screenShade, #mapTransition, #editors, #uiEditHost, script, style';
  const STATE_CLASS = /^(on|off|active|selected|sel|hidden|show|open|opening|closing|hover|current|leaving|disabled|locked|done|new|empty|full|known|known-.*|is-.*|has-.*|ui-.*|pre-.*|settled|returning|owned|unowned|tier-\d+)$/;   // 狀態用的 class 會變來變去，不能拿來認東西
  const esc = s => CSS.escape(s);
  const rootOf = el => { for (let p = el; p && p !== document.body; p = p.parentElement) if (p.id && !/\d{2,}/.test(p.id)) return p; return null; };
  const rootSel = r => '#' + esc(r.id) + (r.id === 'overlay' ? r.classList.contains('title-screen') ? '.title-screen' : r.classList.contains('result') ? '.result' : '' : '');   // 開始畫面、結算畫面共用同一個框，要分開記
  const classesOf = el => [...el.classList].filter(c => !STATE_CLASS.test(c));
  const stepOf = el => el.tagName.toLowerCase() + classesOf(el).map(c => '.' + esc(c)).join('');
  const idLike = a => a.name.startsWith('data-') && a.value && a.value.length < 40 && !/^(true|false)$|#\d/.test(a.value);
  function idAttr(el) {   // 有「這是哪一個」的記號（例如 data-app="map"）就用它認，內容重畫、順序變了都還認得
    const same = [...el.parentElement.children].filter(x => x !== el && x.tagName === el.tagName);
    for (const a of el.attributes) if (idLike(a) && same.length && !same.some(x => x.getAttribute(a.name) === a.value)) return '[' + a.name + '="' + esc(a.value) + '"]';
    return '';
  }
  function freeSel(el, single) {   // 幫沒登記的東西產生選擇器；single＝只有這一個，否則＝同一種全部
    const root = rootOf(el); if (!root) return null;
    if (root === el || !root.contains(el)) return rootSel(root);
    const steps = [];
    for (let p = el; p !== root; p = p.parentElement) {
      let st = stepOf(p);
      if (single && [...p.parentElement.children].some(x => x !== p && x.matches(st))) { const a = idAttr(p); st += a || ':nth-child(' + ([...p.parentElement.children].indexOf(p) + 1) + ')'; }
      steps.unshift(st);
    }
    const full = rootSel(root) + ' > ' + steps.join(' > ');
    if (single && full.includes(':nth-child')) {   // 上層要靠「第幾個」才分得出來（例如工坊的「未開發」「已開發」兩區）：從有記號的那一層開始寫，換區、換順序都還認得
      let tail = '';
      for (let p = el; p !== root; p = p.parentElement) {
        for (const a of p.attributes) if (idLike(a)) { const s = rootSel(root) + ' ' + stepOf(p) + '[' + a.name + '="' + esc(a.value) + '"]' + tail; if (document.querySelectorAll(s).length === 1) return s; }
        tail = ' > ' + stepOf(p) + tail;
      }
    }
    if (!single && classesOf(el).length) {   // 同一種：選到的東西一樣就用短的寫法
      const short = rootSel(root) + ' ' + stepOf(el), a = document.querySelectorAll(full), b = document.querySelectorAll(short);
      if (a.length === b.length) return short;
    }
    return full;
  }
  // 「同一種裝備／道具」：記號像 g:gloves#12（#後面是第幾件）的，# 前面一樣就是同一種；製作頁的 g:gloves 也算
  function goodsOf(el) {
    const root = rootOf(el); let tail = '';
    for (let p = el; p && p !== root && root; p = p.parentElement) {
      const a = [...p.attributes].find(x => x.name.startsWith('data-') && /^\w+:[^#]{1,40}(#\d+)?$/.test(x.value));
      if (a) { const key = esc(a.value.replace(/#\d+$/, '')), b = p.querySelector('b, strong'); return { sel: rootSel(root) + ' ' + stepOf(p) + ':is([' + a.name + '="' + key + '"],[' + a.name + '^="' + key + '#"])' + tail, name: b ? b.textContent.trim() : '' }; }
      tail = ' > ' + stepOf(p) + tail;
    }
    return null;
  }
  // single：true＝只有這一個、'same'＝同一種裝備、false＝這種格子全部、不寫＝自動挑（改過的優先，再來同一種裝備、這一個、全部）
  function idOf(el, single) {
    // 同一種裝備永遠一起改（換分頁、換地方都一樣）：「只改這一個」也是改這一種
    const goods = single !== false && goodsOf(el), goodsId = () => { const one = freeSel(el, true); return 'free:' + (one && !/:nth-child/.test(one) && (layout.free || {})[one] ? one : goods.sel); };
    if (single === 'same') return goods ? goodsId() : null;
    if (!single) {
      for (const e of UI_ELEMENTS) if (el.matches(e.sel)) return 'item:' + e.key;
      for (const e of UI_ELEMENTS) for (const p of e.parts || []) if (el.matches(p.sel)) return 'part:' + e.key + '/' + p.key;
    }
    if (goods) return goodsId();
    let sel = freeSel(el, !!single);
    if (single == null && sel && document.querySelectorAll(sel).length > 1) {   // 同一種有好幾個：認得出是哪一個的（T-Pad 的 App、商品卡…），預設只動點到的這一個；只能用「第幾個」認的，預設整種一起
      const one = freeSel(el, true); if (!/:nth-child/.test(one)) sel = one;
    }
    return sel ? 'free:' + sel : null;
  }
  const allOf = id => { const t = uiParseId(id); try { return t ? [...document.querySelectorAll(t.sel)] : []; } catch (_) { return []; } };
  const shown = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; return el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : getComputedStyle(el).visibility !== 'hidden'; };
  const ownText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  // 台詞有自己的編輯器：位置、大小可以在這裡改，內容不行
  const TALK = '#dialogueText, #dialogueName', MISSION_TEXT = '#missionText, #missionText *';   // 「目前任務」的字有自己的檔案（data/mission-hud.js），在編輯器右邊的「文字」改
  function textNodes(el) {   // 這個東西裡面可以改的文字（一段一段分開）；裡面太多段（整個面板）就只算直接寫在它上面的
    if (!el || el.closest(TALK) || el.querySelector(TALK) || el.matches(MISSION_TEXT)) return [];
    const ok = n => { const t = uiTexts.original(n).trim(), p = n.parentElement; return t && !/^[\d.,]+$/.test(t) && p && !p.closest('script, style, svg, textarea, g-i') && rootOf(p); }, out = [];
    for (const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); w.nextNode() && out.length < 7;) if (ok(w.currentNode)) out.push(w.currentNode);
    return out.length < 7 ? out : [...el.childNodes].filter(n => n.nodeType === 3 && ok(n));
  }
  // 工坊格子以外的裝備圖：大小、位置跟格子共用一份，要到格子上調
  const gearElsewhere = el => el.tagName === 'IMG' && el.matches(UI_GEAR_ELSEWHERE) ? uiGearList().find(d => d.image === el.getAttribute('src')) : null;
  const ownerOf = el => { const o = OWNERS.find(x => el.closest(x.sel)), d = !o && gearElsewhere(el); return o || (d ? { shared: true, name: '開發工坊的「' + d.name + '」格子', text: '「' + d.name + '」的圖只有一份大小和位置。請到「開發工坊」的「製作裝備」或「升級裝備」點它的格子調，這裡會一起變。' } : null); };
  // 舊的存法是「第幾格」（換分頁、裝備變多就對不到）：看當時記的名字，換成以裝備為準
  function tidyGear() {
    const free = layout.free || {}; let moved = 0;
    for (const sel of Object.keys(free)) {
      const key = /button\.ws-tile[^ ]* > span\.ws-tile-icon > img$/.test(sel) && !sel.includes('^=') && (/\[data-ws-pick="g\\:(\w+)"\]/.exec(sel) || /:nth-child/.test(sel)); if (!key) continue;
      const said = ((/「(.+?)…?」/.exec(free[sel].name || '') || [])[1] || '').trim(), d = uiGearList().find(x => key[1] ? x.id === key[1] : said && (x.name === said || x.image.split('/').pop().startsWith(said))); if (!d) continue;
      const to = uiGearSel(d.id); if (!free[to]) free[to] = { ...free[sel], name: '圖片「' + d.name + '」（同一種裝備全部）' };
      delete free[sel]; moved++;
    }
    return moved;
  }
  const frameRect = () => $('cv').getBoundingClientRect();   // 「整個畫面」＝遊戲畫面（不含下方資訊條）
  function solid(el) {   // 看得到東西的才選得到：登記過的、圖、文字、有底色或外框的；純粹排版用的透明框、鋪滿整個畫面的暗底跳過
    if (el.matches(SKIP) || !shown(el)) return false;
    const r = el.getBoundingClientRect(), f = frameRect();
    if (r.width >= f.width * .97 && r.height >= f.height * .97 && !ownText(el)) return false;
    if (UI_ELEMENTS.some(e => el.matches(e.sel) || (e.parts || []).some(p => el.matches(p.sel)))) return true;
    if (el.matches('img, svg, button, input, select, kbd, video') || ownText(el)) return true;
    const cs = getComputedStyle(el), clear = c => c === 'transparent' || /, 0\)$/.test(c);
    return !clear(cs.backgroundColor) || cs.backgroundImage !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && !clear(cs.borderTopColor)) || cs.boxShadow !== 'none';
  }
  const atom = el => el.closest('svg') || el;   // 向量圖示裡面的線條不分開選
  function under(x, y, all) {   // 這個位置疊了哪些東西（最上面的在前面）
    const out = [], ids = new Set();
    for (const raw of document.elementsFromPoint(x, y)) {
      const el = atom(raw); if (el === host || out.some(o => o.el === el)) continue;
      const owner = ownerOf(el); if (owner) { if (!out.length && !(all && owner.shared)) return [{ owner, el: owner.shared ? el : el.closest(owner.sel) }]; continue; }
      if (!solid(el)) continue;
      const id = idOf(el); if (id && !ids.has(id)) { ids.add(id); out.push({ id, el }); }
    }
    return out;
  }
  const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  function nameOf(id, el) {
    const t = uiParseId(id); if (!t) return id;
    if (t.kind === 'item') return t.el.label;
    if (t.kind === 'part') return t.el.label.replace(/（.*/, '') + '：' + t.part.label;
    const saved = (layout.free || {})[t.sel]; if (saved && saved.name) return saved.name;
    if (!el) return t.sel;
    const goods = el.tagName === 'IMG' && goodsOf(el);
    if (el.tagName === 'IMG') return '圖片「' + cut(el.alt || (goods && goods.name) || decodeURIComponent(el.src.startsWith('data:') ? '' : el.src.split('?')[0].split('/').pop()), 14) + '」';
    const btn = el.parentElement && el.parentElement.closest('button'), of = btn ? '（按鈕「' + cut(btn.innerText || btn.getAttribute('aria-label') || btn.title, 10) + '」）' : '';
    if (el.tagName.toLowerCase() === 'svg') return '圖示' + of;
    const text = cut(el.innerText, 12);
    if (el.matches('button')) return '按鈕「' + cut(text || el.getAttribute('aria-label') || el.title || '沒有字', 12) + '」';
    if (ownText(el)) return '文字「' + text + '」';
    const say = cut(el.getAttribute('aria-label') || text, 12);
    return say ? '區塊「' + say + '」' : '底框' + (of || '（' + (classesOf(el)[0] || el.id || el.tagName.toLowerCase()) + '）');
  }

  // ---- 量大小、改設定 ----
  const refresh = s => { if (s.el && s.el.isConnected) return s.el; const list = allOf(s.id); return s.el = list[s.idx] || list[0] || null; };   // 內容重畫過：重新找到它
  const apply = () => applyUiLayout(layout);
  const border = el => { const cs = getComputedStyle(el), n = k => parseFloat(cs[k]) || 0, box = cs.boxSizing !== 'border-box';   // 設定裡的寬高 → 看得到的外框
    const w = parseFloat(cs.width) || 0, h = parseFloat(cs.height) || 0;
    return { w, h, bw: w + (box ? n('paddingLeft') + n('paddingRight') + n('borderLeftWidth') + n('borderRightWidth') : 0), bh: h + (box ? n('paddingTop') + n('paddingBottom') + n('borderTopWidth') + n('borderBottomWidth') : 0) }; };
  // 這個東西「原本」的 translate／scale（不含這裡調過的）。寫法裡有變數的（例如開發工坊每張圖各自的大小、位移）留著變數，「同一種全部一起改」時每個才會照自己的
  const splitCss = s => s.trim().split(/\s+(?![^(]*\))/);
  function native(el, prop) {
    const sheet = $('uiLayoutCSS').sheet, st = el.style, old = [st.getPropertyValue(prop), st.getPropertyPriority(prop)];
    sheet.disabled = true;
    const now = getComputedStyle(el)[prop], found = [];
    const look = rules => { for (const r of rules) { if (r.media && !matchMedia(r.media.mediaText).matches) continue; if (r.cssRules && r.cssRules.length) look(r.cssRules); const v = r.style && r.style.getPropertyValue(prop); if (v && v.includes('var(') && el.matches(r.selectorText)) found.unshift(v); } };
    for (const s of document.styleSheets) if (s !== sheet) try { look(s.cssRules); } catch (_) { /* 直接雙擊打開時，瀏覽器不准讀樣式檔：用算好的數字就好 */ }
    const expr = found.find(v => { st.setProperty(prop, v, 'important'); return getComputedStyle(el)[prop] === now; });
    if (old[0]) st.setProperty(prop, ...old); else st.removeProperty(prop);
    sheet.disabled = false;
    return expr ? splitCss(expr) : now && now !== 'none' ? splitCss(now) : null;
  }
  // 動手改之前的準備。資訊條本身放大 1.2 倍、有些面板會縮放，「畫面上 1px」不一定等於「設定裡 1px」：先推推看，量出倍率
  function ready(s) {
    const el = refresh(s); if (!el) return false;
    const v = uiRead(layout, s.id), st = el.style, keep = ['translate', 'display', 'transition'].map(k => [k, st.getPropertyValue(k), st.getPropertyPriority(k)]);
    s.inline = v.inline || (el instanceof HTMLElement && getComputedStyle(el).display === 'inline' && !el.matches('img, input, button, video')) || null;   // 行內文字：要變成區塊才搬得動
    const tr = native(el, 'translate'); s.base = v.base || null; s.baseScale = native(el, 'scale');
    if (tr && (tr[0].includes('var(') || (!v.x && !v.y && !v.base))) s.base = [tr[0], tr[1] || '0px'];   // 原本就靠位移置中的：記下來，之後疊加上去
    st.setProperty('transition', 'none', 'important'); if (s.inline) st.setProperty('display', 'inline-block', 'important');
    st.setProperty('translate', '0px 0px', 'important'); const a = el.getBoundingClientRect();
    st.setProperty('translate', '-100px -100px', 'important'); const b = el.getBoundingClientRect();
    for (const [k, val, pri] of keep) if (val) st.setProperty(k, val, pri); else st.removeProperty(k);
    s.fx = (a.left - b.left) / 100 || 1; s.fy = (a.top - b.top) / 100 || 1;   // 往左上推：往右下推可能讓頁面冒出捲軸，量出來就不準
    return true;
  }
  function write(s, patch) {
    const t = uiParseId(s.id), v = uiRead(layout, s.id);
    if (t.kind === 'free' && !v.name) patch = { name: nameOf(s.id, s.el) + (s.id.includes('^=') ? '（同一種裝備全部）' : allOf(s.id).length > 1 ? '（這種格子全部）' : ''), scene, ...patch };   // 記下名字和所在畫面，「已調整的東西」清單才看得懂、點了才找得到
    uiWrite(layout, s.id, { ...(s.inline ? { inline: true } : {}), ...(s.base ? { base: s.base } : {}), ...(s.baseScale ? { baseScale: s.baseScale } : {}), ...patch }); apply();
  }
  const rectOf = s => { const el = refresh(s); return el ? el.getBoundingClientRect() : null; };
  function shift(s, dx, dy) {   // 在畫面上移動幾 px
    if (Math.abs(dx) < .01 && Math.abs(dy) < .01) return;
    const v = uiRead(layout, s.id); write(s, { x: (v.x || 0) + dx / s.fx, y: (v.y || 0) + dy / s.fy });
  }
  // 改大小之後，把 anchor（例如左上角）拉回原本的位置，才不會邊改邊跑掉
  function pin(s, ax, ay, from) { const r = rectOf(s); shift(s, from.left + from.width * ax - r.left - r.width * ax, from.top + from.height * ay - r.top - r.height * ay); }
  const isGear = el => el.tagName === 'IMG' && !!el.closest('[data-ws-pick^="g:"] > .ws-tile-icon');
  function sizeTo(s, w, h) {   // 改成畫面上看到的寬、高（px）；null＝不改
    const el = refresh(s), r = el.getBoundingClientRect(), b = border(el), patch = {};
    if (isGear(el)) { const v = uiRead(layout, s.id); patch.scale = Math.max(.1, (v.scale || 1) * (w != null ? w / r.width : h / r.height)); write(s, patch); return; }   // 裝備圖：大小只記縮放，其他地方才換算得過去
    if (w != null && b.bw) patch.w = Math.max(1, b.w + (Math.max(2, w) - r.width) / (r.width / b.bw));
    if (h != null && b.bh) patch.h = Math.max(1, b.h + (Math.max(2, h) - r.height) / (r.height / b.bh));
    write(s, patch);
  }
  function writeText(node, value) {   // 改一段文字；跟原文一樣＝恢復原本
    const el = node.parentElement, from = uiTexts.original(node).trim(), key = uiTextKey(from), nums = from.match(UI_NUM) || [], now = value.match(UI_NUM) || [], same = nums.join() === now.join();
    if (!same && !/\p{L}/u.test(from)) { post({ type: 'say', text: '這個數字是遊戲算出來的，不能改；可以改它前後的字', err: true }); return false; }
    const id = idOf(el, false), root = rootOf(el), up = el.parentElement; if (!id) return false;
    // 認「在哪個面板、哪一種按鈕／格子」就好，不管分類和狀態（只看第一個 class）：每個商品的「加入」會一起換
    const kind = x => x.tagName.toLowerCase() + classesOf(x).slice(0, 1).map(c => '.' + esc(c)).join('');
    const at = !id.startsWith('free:') || el === root || up === root ? uiParseId(id).sel : rootSel(root) + ' ' + kind(up) + ' > ' + kind(el);
    const texts = layout.texts = layout.texts || {};
    for (const [sel, list] of Object.entries(texts)) if (el.matches(sel)) { delete list[from]; delete list[key]; if (!Object.keys(list).length) delete texts[sel]; }
    if (value !== from) {
      const sel = at, any = same || !now.length;   // 數字沒動（或整個拿掉）：不管數字是多少都換；數字被改掉：只有剛好是這個數字時才換
      (texts[sel] = texts[sel] || {})[any ? key : from] = { to: any ? uiTextKey(value) : value, scene };
    }
    if (!Object.keys(texts).length) delete layout.texts;
    apply(); return true;
  }
  function setText(index, value) { const node = sels.length === 1 && textNodes(refresh(sels[0]))[index]; if (node && writeText(node, value == null ? uiTexts.original(node).trim() : value.trim())) done('改文字'); }
  const outer = list => list.filter(s => !list.some(o => o !== s && (o.el !== s.el && o.el && s.el && o.el.contains(s.el))));   // 框和框裡的字一起選時，移動框就好（字會跟著動）
  const uniq = list => list.filter((s, i) => list.findIndex(o => o.id === s.id) === i);   // 「同一種一起改」的只要改一次
  const live = () => sels.filter(s => refresh(s) && shown(s.el));
  function done(label) { post({ type: 'layout', layout, done: true, label }); place(); tell(); }
  let sendT = 0; const progress = () => { if (sendT) return; sendT = setTimeout(() => { sendT = 0; tell(); }, 40); };   // 拖曳中：數字跟著跑

  function nudge(dx, dy) { const list = outer(uniq(live())); if (!list.length) return; for (const s of list) if (ready(s)) shift(s, dx, dy); done('微調位置'); }
  const bounds = list => { const rs = list.map(rectOf), l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)), r = Math.max(...rs.map(x => x.right)), b = Math.max(...rs.map(x => x.bottom)); return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; };
  // 對齊、置中：選一個＝對整個遊戲畫面；選好幾個＝對「這幾個合起來的範圍」；group＝整組不散開、一起對整個畫面
  function align(how, group) {
    const list = uniq(live()); if (!list.length) return;
    list.sort((a, b) => a.el.contains(b.el) ? -1 : b.el.contains(a.el) ? 1 : 0);   // 外面的框先動
    if (how === 'spreadX' || how === 'spreadY') {   // 平均分配：頭尾不動，中間的間隔一樣
      if (list.length < 3) return;
      const X = how === 'spreadX', a = X ? 'left' : 'top', z = X ? 'width' : 'height', L = list.map(s => ({ s, r: rectOf(s) })).sort((p, q) => p.r[a] + p.r[z] / 2 - q.r[a] - q.r[z] / 2), box = bounds(list);
      const gap = (box[z] - L.reduce((n, o) => n + o.r[z], 0)) / (L.length - 1); let at = box[a];
      for (const o of L) { if (ready(o.s)) { const d = at - rectOf(o.s)[a]; shift(o.s, X ? d : 0, X ? 0 : d); } at += o.r[z] + gap; }
      done('平均分配'); return;
    }
    const multi = list.length > 1, box = multi && !group ? bounds(list) : frameRect();
    const delta = r => how === 'left' ? [box.left - r.left, 0] : how === 'right' ? [box.right - r.right, 0] : how === 'centerX' ? [box.left + box.width / 2 - r.left - r.width / 2, 0]
      : how === 'top' ? [0, box.top - r.top] : how === 'bottom' ? [0, box.bottom - r.bottom] : [0, box.top + box.height / 2 - r.top - r.height / 2];
    if (multi && group) { const d = delta(bounds(list)); for (const s of outer(list)) if (ready(s)) shift(s, d[0], d[1]); }
    else for (const s of list) if (ready(s)) { const d = delta(rectOf(s)); shift(s, d[0], d[1]); }
    done(/center/.test(how) ? '置中' : '對齊');
  }
  // 右邊面板打的數字：X、Y、W、H 是「畫面上看到的」位置和大小；其他照設定直接寫
  function setField(field, value) {
    const list = uniq(sels); if (!list.length) return;
    if (field === 'X' || field === 'Y') {   // 複選＝整組一起搬
      const l = outer(uniq(live())); if (!l.length) return; const b = bounds(live()), f = frameRect(), d = value - (field === 'X' ? b.left - f.left : b.top - f.top);
      for (const s of l) if (ready(s)) shift(s, field === 'X' ? d : 0, field === 'X' ? 0 : d);
    } else for (const s of list) {
      const el = refresh(s), vis = el && shown(el);
      if (field === 'W' || field === 'H') {
        if (!vis) { uiWrite(layout, s.id, { [field.toLowerCase()]: value }); apply(); continue; }
        ready(s); sizeTo(s, field === 'W' ? value : null, field === 'H' ? value : null);   // 打數字不順便搬位置：原本置中的卡片改寬之後還是置中
      } else if (field === 'pos') uiWrite(layout, s.id, { x: null, y: null });
      else if (vis) { ready(s); write(s, { [field]: value }); }
      else uiWrite(layout, s.id, { [field]: value });
    }
    apply(); done('改數字');
  }

  // ---- 選取 ----
  const mk = (id, el) => ({ id, el: el || null, idx: el ? Math.max(0, allOf(id).indexOf(el)) : 0 });
  function pick(item, add) {
    if (!item) { if (!add) sels = []; }
    else if (!add) sels = [mk(item.id, item.el)];
    else {
      const same = sels.find(s => s.el === item.el);
      if (same) sels = sels.filter(s => s !== same);
      else {
        sels.push(mk(item.id, item.el));
        if (sels.length > 1) sels = sels.map(s => s.el && allOf(s.id).length > 1 ? mk(idOf(s.el, true) || s.id, s.el) : s);   // 「同一種一起改」的（例如建築格）：複選時改成各選各的，才能互相對齊
      }
    }
    place(); tell();
  }
  function scope(single) {   // 只改這一個（true）／同一種裝備（'same'）／這種格子全部（false）
    const s = sels[0]; if (sels.length !== 1 || !refresh(s)) return;
    const id = idOf(s.el, single); if (id) { sels = [mk(id, s.el)]; place(); tell(); }
  }
  function reveal(id) {   // 從清單選：看不到的話，切到看得到它的畫面
    const t = uiParseId(id); if (!t) return;
    const find = () => { const el = allOf(id).find(shown); sels = [mk(id, el)]; stack = []; place(); tell(); if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    const clear = el => { const r = el.getBoundingClientRect(), top = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find(x => x !== host); return !!top && (el.contains(top) || top.contains(el)); };   // 沒有被別的面板蓋住
    const want = t.kind === 'free' ? ((layout.free || {})[t.sel] || {}).scene : SCENE_OF[t.key];
    if (want && want !== scene && !allOf(id).some(el => shown(el) && clear(el))) setScene(want, find); else find();
  }

  function revealText(sel, from, where) {   // 從清單選改過的文字
    const look = () => { try { return [...document.querySelectorAll(sel)].find(el => shown(el) && [...el.childNodes].some(n => n.nodeType === 3 && [uiTexts.original(n).trim(), uiTextKey(uiTexts.original(n).trim())].includes(from))); } catch (_) { return null; } };
    const find = () => { const el = look(); if (!el) { post({ type: 'say', text: '現在的畫面上沒有這段文字', err: true }); return; } el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); pick({ id: idOf(el), el }); };
    if (where && where !== scene && !look()) setScene(where, find); else find();
  }

  // ---- 告訴編輯器現在選到什麼 ----
  function tell(force) {
    const f = frameRect(), round = n => Math.round(n * 10) / 10, L = live();
    const info = { type: 'sel', scene, items: sels.map(s => {
      const el = refresh(s), vis = !!(el && shown(el)), t = uiParseId(s.id), o = { id: s.id, kind: t.kind, name: nameOf(s.id, el), v: uiRead(layout, s.id), visible: vis };
      if (!el) return o;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), n = allOf(s.id).filter(shown).length;
      o.rect = { x: round(r.left - f.left), y: round(r.top - f.top), w: round(r.width), h: round(r.height) };
      const props = t.kind === 'item' ? (uiSelfPart(t.el) || { props: [] }).props : t.kind === 'part' ? t.part.props : [];
      o.font = ownText(el) || props.includes('font') ? round(parseFloat(cs.fontSize)) : null;
      o.radius = round(parseFloat(cs.borderTopLeftRadius) || 0);
      o.gap = /flex|grid/.test(cs.display) ? round(parseFloat(cs.columnGap) || 0) : null;
      if (sels.length === 1) { o.texts = textNodes(el).map(x => ({ from: uiTexts.original(x).trim(), now: x.nodeValue.trim() })); o.talk = el.matches(TALK); }
      o.count = n; o.single = t.kind === 'free' && n < 2;
      if (t.kind !== 'item' && el.parentElement) { const all = idOf(el, false); o.kindCount = all ? allOf(all).filter(shown).length : 1; o.byOrder = /:nth-child/.test(s.id);
        const g = goodsOf(el); if (g) o.same = { name: g.name, count: allOf('free:' + g.sel).filter(shown).length };
        o.scope = s.id === all ? 'kind' : g ? 'same' : 'one'; }
      return o;
    }), bounds: L.length > 1 ? (b => ({ x: round(b.left - f.left), y: round(b.top - f.top), w: round(b.width), h: round(b.height) }))(bounds(L)) : null,
      stack: stack.filter(refresh).map(o => ({ id: o.id, name: nameOf(o.id, o.el), on: sels.some(s => s.el === o.el) })) };
    const key = JSON.stringify(info); if (key === lastInfo && !force) return; lastInfo = key; post(info);
  }

  // ---- 玻璃、外框、控制點（放在 shadow DOM 裡，遊戲的樣式影響不到它）----
  const host = document.createElement('div'); host.id = 'uiEditHost';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:auto;display:block';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>*{box-sizing:border-box}.b{position:fixed;pointer-events:none;display:none}.hov{border:1.5px solid #ffd479;background:rgba(255,212,121,.10)}.hov.own{border:1.5px dashed #c79bff;background:rgba(160,110,255,.12)}'
    + '.tag{position:absolute;left:-1px;bottom:100%;margin-bottom:3px;padding:2px 7px;border-radius:5px;background:#ffd479;color:#1c1608;font:700 13px/1.4 system-ui,"Microsoft JhengHei",sans-serif;white-space:nowrap}.tag.in{bottom:auto;top:2px;left:2px;margin:0}.own .tag{background:#c79bff}'
    + '.sel{border:2px solid #36e0d0}.twin{border:1px dashed rgba(54,224,208,.75)}.sel .tag{background:#36e0d0;color:#04211e}.mar{border:1px solid #8fd3ff;background:rgba(143,211,255,.15)}'
    + '.h{position:absolute;width:13px;height:13px;margin:-6.5px;background:#fff;border:2px solid #0b9c90;border-radius:3px;pointer-events:auto}.h[data-h=n],.h[data-h=s]{width:22px;margin-left:-11px;height:9px;margin-top:-4.5px;cursor:ns-resize}.h[data-h=e],.h[data-h=w]{height:22px;margin-top:-11px;width:9px;margin-left:-4.5px;cursor:ew-resize}'
    + '.h[data-h=nw],.h[data-h=se]{cursor:nwse-resize}.h[data-h=ne],.h[data-h=sw]{cursor:nesw-resize}.tiny .h[data-h=n],.tiny .h[data-h=s],.tiny .h[data-h=e],.tiny .h[data-h=w],.tiny .h[data-h=nw],.tiny .h[data-h=ne],.tiny .h[data-h=sw]{display:none}.tiny .h[data-h=se]{left:calc(100% + 7px)!important;top:calc(100% + 7px)!important}'
    + '.menu{position:fixed;display:none;min-width:190px;max-width:340px;max-height:60vh;overflow:auto;padding:6px;border:1px solid #57718b;border-radius:10px;background:#16202b;box-shadow:0 10px 30px #000a;font:14px/1.5 system-ui,"Microsoft JhengHei",sans-serif;color:#e8edf5}.menu small{display:block;padding:2px 8px 5px;color:#9fb1c2}.menu button{display:block;width:100%;padding:6px 9px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.menu button:hover,.menu button.on{background:#28506b}.type{position:fixed;display:none;padding:2px 5px;border:2px solid #ffd479;border-radius:6px;background:#101923;color:#fff;font-family:inherit;line-height:1.35;resize:none;overflow:hidden;outline:0;box-shadow:0 6px 24px #000a}</style>'
    + '<div id="twins"></div><div class="b hov"><span class="tag"></span></div><div id="sels"></div><div class="b mar"></div><div class="menu"></div><textarea class="type" rows="1" spellcheck="false"></textarea>';
  const hovEl = sh.querySelector('.hov'), selBox = sh.querySelector('#sels'), twinBox = sh.querySelector('#twins'), marEl = sh.querySelector('.mar'), menu = sh.querySelector('.menu');
  const still = document.createElement('style');   // 編輯時：動畫過場關掉才不會拖起來黏黏的；提示卡只在它自己的畫面出現，平常不會擋住戰鬥畫面
  still.textContent = 'html:not([data-uiscene=fund]) #fundCard,html:not([data-uiscene=cards]) #rightCardStack{display:none !important}html[data-uiedit=on] body *{transition:none !important;pointer-events:auto !important}';
  const box = (el, r) => { el.style.display = 'block'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; };
  const kids = (parent, n, html) => { while (parent.children.length < n) parent.insertAdjacentHTML('beforeend', html); while (parent.children.length > n) parent.lastElementChild.remove(); return parent.children; };
  const HANDLES = [['nw', 0, 0], ['n', 50, 0], ['ne', 100, 0], ['e', 100, 50], ['se', 100, 100], ['s', 50, 100], ['sw', 0, 100], ['w', 0, 50]].map(([h, x, y]) => '<i class="h" data-h="' + h + '" style="left:' + x + '%;top:' + y + '%"></i>').join('');
  function place() {   // 把外框擺到正確的位置
    if (play) { host.style.display = 'none'; return; } host.style.display = 'block';
    const L = live(), one = L.length === 1 && sels.length === 1;
    const els = kids(selBox, L.length, '<div class="b sel"><span class="tag"></span>' + HANDLES + '</div>');
    L.forEach((s, i) => { const r = rectOf(s), e = els[i], tag = e.firstChild; box(e, r); e.classList.toggle('tiny', r.width < 46 || r.height < 30);
      e.querySelectorAll('.h').forEach(h => { h.style.display = one ? '' : 'none'; });
      tag.style.display = one ? '' : 'none'; tag.classList.toggle('in', r.top < 24); const f = frameRect(), t = nameOf(s.id, s.el) + (drag && drag.moved ? '　' + Math.round(r.left - f.left) + ', ' + Math.round(r.top - f.top) + '　' + Math.round(r.width) + '×' + Math.round(r.height) : ''); if (tag.textContent !== t) tag.textContent = t; });
    const twins = one ? allOf(L[0].id).filter(el => el !== L[0].el && shown(el)).slice(0, 60) : [], te = kids(twinBox, twins.length, '<div class="b twin"></div>');   // 同一種、會一起改的
    twins.forEach((el, i) => box(te[i], el.getBoundingClientRect()));
    if (hover && hover.el.isConnected && !drag && !marquee && !sels.some(s => s.el === hover.el)) { const r = hover.el.getBoundingClientRect(); box(hovEl, r); hovEl.classList.toggle('own', !!hover.owner); const tag = hovEl.firstChild; tag.classList.toggle('in', r.top < 24); tag.textContent = hover.owner ? '這裡要用「' + hover.owner.name + '」改' : nameOf(hover.id, hover.el); }
    else hovEl.style.display = 'none';
    if (marquee) box(marEl, marquee.r); else marEl.style.display = 'none';
  }
  function loop() { if (!play) { place(); if (!drag) tell(); } requestAnimationFrame(loop); }   // 遊戲會自己重畫內容：外框、數字跟著更新

  // ---- 雙擊文字：直接在畫面上打字 ----
  const typeEl = sh.querySelector('.type'); let typing = null;
  function openType(ev) {
    const top = under(ev.clientX, ev.clientY)[0]; if (!top || top.owner) return;
    const el = top.el, nodes = textNodes(el), spot = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
    if (!nodes.length) { post({ type: 'say', text: el.matches(MISSION_TEXT) ? '「目前任務」的字請在右邊的「文字」改：先選階段，再改字' : el.closest(TALK) ? '台詞的內容請到「對話編輯器」或「劇情編輯器」改；這裡可以改它的位置和大小' : '這裡沒有可以改的文字（單純的數字是遊戲算出來的）', err: true }); return; }
    if (!sels.some(s => s.el === el)) pick(top);
    const node = nodes.find(n => inside(spot(n), ev.clientX, ev.clientY)) || nodes[0], r = spot(node), p = node.parentElement, cs = getComputedStyle(p), zoom = p.offsetHeight ? p.getBoundingClientRect().height / p.offsetHeight : 1;
    typing = { index: nodes.indexOf(node) }; typeEl.value = node.nodeValue.trim();
    Object.assign(typeEl.style, { display: 'block', fontSize: Math.max(13, parseFloat(cs.fontSize) * zoom) + 'px', fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, width: Math.min(innerWidth - 20, Math.max(180, r.width + 60)) + 'px' });
    typeEl.style.height = 'auto'; typeEl.style.height = Math.max(r.height + 8, typeEl.scrollHeight + 4) + 'px';
    const b = typeEl.getBoundingClientRect(); typeEl.style.left = Math.max(4, Math.min(innerWidth - b.width - 4, r.left - 7)) + 'px'; typeEl.style.top = Math.max(4, Math.min(innerHeight - b.height - 4, r.top - 4)) + 'px';
    window.focus(); typeEl.focus(); typeEl.select();
  }
  function closeType(save) { if (!typing) return; const t = typing; typing = null; typeEl.style.display = 'none'; if (save) setText(t.index, typeEl.value); }
  typeEl.addEventListener('blur', () => closeType(true));   // 點別的地方＝確定

  // ---- 滑鼠 ----
  const stop = ev => { ev.stopImmediatePropagation(); };
  const inside = (r, x, y) => r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  function down(ev) {
    window.focus(); if (menu.style.display === 'block') { if (ev.composedPath().includes(menu)) return; menu.style.display = 'none'; }
    if (ev.button !== 0) return; ev.preventDefault();
    const x = ev.clientX, y = ev.clientY, h = ev.composedPath()[0].dataset && ev.composedPath()[0].dataset.h;
    host.setPointerCapture(ev.pointerId);
    if (h && sels.length === 1 && ready(sels[0])) {   // 拉控制點
      const s = sels[0], el = s.el, v = uiRead(layout, s.id), text = ownText(el) && !el.querySelector('img, svg') && !el.matches('button') && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)';
      drag = { kind: 'size', h, x, y, r: el.getBoundingClientRect(), scale: v.scale || 1, font: parseFloat(getComputedStyle(el).fontSize), how: text ? 'font' : el.children.length && !el.matches('svg') ? 'scale' : 'size' }; return;
    }
    const add = ev.shiftKey || ev.ctrlKey || ev.metaKey, here = under(x, y), top = here[0];
    stack = top && !top.owner ? here.map(o => mk(o.id, o.el)) : [];
    if (top && top.owner) { sels = []; place(); tell(); post({ type: 'owner', owner: top.owner }); return; }
    if (add) { if (top) pick(top, true); else marquee = { x, y, r: { left: x, top: y, width: 0, height: 0 }, add: true }; return; }
    const onSel = live().find(s => inside(s.el.getBoundingClientRect(), x, y) && here.some(o => o.el === s.el));   // 按在已經選到的東西上：拖的是它（放開沒移動，才改選最上面的）
    if (!onSel) { if (!top) { pick(null); marquee = { x, y, r: { left: x, top: y, width: 0, height: 0 } }; return; } pick(top); }
    const list = outer(uniq(live())).filter(ready);
    drag = { kind: 'move', x, y, click: onSel && top.el !== onSel.el ? top : null, list: list.map(s => ({ s, v: uiRead(layout, s.id) })) }; tell(true);
  }
  function move(ev) {
    const x = ev.clientX, y = ev.clientY;
    if (marquee) { marquee.r = { left: Math.min(x, marquee.x), top: Math.min(y, marquee.y), width: Math.abs(x - marquee.x), height: Math.abs(y - marquee.y) }; place(); return; }
    if (!drag) { hover = ev.composedPath()[0] === host ? under(x, y)[0] || null : null; host.style.cursor = hover ? 'pointer' : 'default'; place(); return; }
    let dx = x - drag.x, dy = y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return; drag.moved = true;
    if (drag.kind === 'move') {
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }   // Shift＝只走水平或垂直
      for (const { s, v } of drag.list) write(s, { x: (v.x || 0) + dx / s.fx, y: (v.y || 0) + dy / s.fy });
    } else {
      const s = sels[0], r = drag.r, h = drag.h, W = h.includes('e'), N = h.includes('n'), w = r.width + (W ? dx : h.includes('w') ? -dx : 0), hh = r.height + (h.includes('s') ? dy : N ? -dy : 0);
      if (h.length === 1) sizeTo(s, /[ew]/.test(h) ? w : null, /[ns]/.test(h) ? hh : null);   // 邊＝只改寬或高
      else {   // 角＝等比例
        const k = Math.max(.1, Math.abs(w / r.width - 1) > Math.abs(hh / r.height - 1) ? w / r.width : hh / r.height);
        if (drag.how === 'font') write(s, { font: Math.max(6, Math.round(drag.font * k * 2) / 2) });
        else if (drag.how === 'scale') write(s, { scale: Math.max(.2, Math.min(5, drag.scale * k)) });
        else sizeTo(s, r.width * k, r.height * k);
      }
      pin(s, h.includes('w') ? 1 : 0, N ? 1 : 0, r);   // 對面那一邊不動
    }
    place(); progress();
  }
  function up() {
    if (marquee) {   // 框選：整個在框裡面的、最外層的東西
      const m = marquee; marquee = null;
      if (m.r.width > 4 || m.r.height > 4) {
        const R = m.r, list = []; let n = 0;
        const walk = p => { for (const el of p.children) { if (n++ > 6000) return; if (el.matches('canvas, script, style, #uiEditHost, #editors') || ownerOf(el)) continue; const r = el.getBoundingClientRect();
          if (solid(el) && r.left >= R.left && r.top >= R.top && r.right <= R.left + R.width && r.bottom <= R.top + R.height) { const c = [r.left + r.width / 2, r.top + r.height / 2], top = under(c[0], c[1])[0]; if (top && el.contains(top.el)) list.push(el); } else walk(el); } };
        walk(document.body); if (!m.add) sels = [];
        for (const el of list) { const id = idOf(el); if (id) pick({ id, el }, true); }
      }
      place(); tell(); return;
    }
    if (!drag) return; const d = drag; drag = null;
    if (d.moved) done(d.kind === 'move' ? '移動' : '改大小'); else { if (d.click) pick(d.click); place(); tell(); }
  }
  function context(ev) {   // 右鍵：列出這個位置疊在一起的所有東西
    ev.preventDefault(); const here = under(ev.clientX, ev.clientY, true); if (!here.length || here[0].owner) return; stack = here.map(o => mk(o.id, o.el));
    menu.replaceChildren(Object.assign(document.createElement('small'), { textContent: '這個位置有（上面的在前）' }), ...here.map(o => { const b = document.createElement('button'); b.textContent = nameOf(o.id, o.el); b.className = sels.some(s => s.el === o.el) ? 'on' : '';
      b.onmouseenter = () => { hover = o; place(); }; b.onclick = e => { menu.style.display = 'none'; pick(o, e.shiftKey || e.ctrlKey); }; return b; }));
    menu.style.display = 'block'; const r = menu.getBoundingClientRect(); menu.style.left = Math.min(ev.clientX + 4, innerWidth - r.width - 6) + 'px'; menu.style.top = Math.min(ev.clientY + 4, innerHeight - r.height - 6) + 'px'; tell();
  }
  for (const [type, fn] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['contextmenu', context]]) window.addEventListener(type, ev => { if (play) return; stop2(ev); if (ev.composedPath().includes(typeEl)) return; if (type === 'pointerdown') closeType(true); if (!typing) fn(ev); }, true);
  function stop2(ev) { if (!ev.composedPath().includes(menu)) stop(ev); }
  for (const t of ['mousedown', 'mouseup', 'mousemove', 'mouseover', 'mouseout', 'pointerover', 'pointerout', 'click', 'dblclick', 'auxclick', 'dragstart']) window.addEventListener(t, ev => { if (play) return; stop2(ev); if (t === 'dblclick' && !ev.shiftKey && !ev.ctrlKey && !ev.composedPath().includes(typeEl) && !ev.composedPath().includes(menu)) openType(ev); }, true);   // 不讓遊戲收到
  window.addEventListener('wheel', ev => {   // 滾輪：捲動滑鼠下面的清單（不是換子彈）
    if (play) return; stop2(ev);
    for (const raw of document.elementsFromPoint(ev.clientX, ev.clientY)) for (let p = raw; p && p !== document.body && p !== host; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { p.scrollTop += ev.deltaY; return; }
  }, { capture: true, passive: true });
  for (const t of ['keydown', 'keyup', 'keypress']) window.addEventListener(t, ev => {   // 按鍵交給編輯器處理（方向鍵、復原、存檔…）
    if (play) return; stop(ev); if (t !== 'keydown') return;
    if (typing) {   // 正在打字：Enter 確定、Shift+Enter 換行、Esc 不改（注音還在選字時的 Enter 不算）
      if (ev.isComposing || ev.keyCode === 229) return;
      if ((ev.key === 'Enter' && !ev.shiftKey) || ev.key === 'Escape') { ev.preventDefault(); closeType(ev.key === 'Enter'); }
      return;
    }
    if (/^Arrow|^Escape$|^Tab$|^ $/.test(ev.key) || ((ev.ctrlKey || ev.metaKey) && /^[zys]$/i.test(ev.key))) ev.preventDefault();
    if (ev.key === 'Escape') menu.style.display = 'none';
    post({ type: 'key', key: ev.key, shift: ev.shiftKey, ctrl: ev.ctrlKey || ev.metaKey });
  }, true);

  // ---- 編輯器傳來的指令 ----
  window.addEventListener('message', ev => {
    const m = ev.data; if (!m || m.src !== 'uiedit-editor') return;
    if (m.type === 'layout') { layout = m.layout || { items: {} }; if (tidyGear()) post({ type: 'layout', layout, done: true, label: '舊設定改成以裝備為準' }); apply(); place(); tell(true); }
    else if (m.type === 'ping') { if (document.readyState !== 'loading') post({ type: 'ready', scenes: SCENES.map(({ id, name, group }) => ({ id, name, group })) }); }   // 程式都載完就回答（不用等圖片下載完）
    else if (m.type === 'scene') setScene(m.id);
    else if (m.type === 'play') { play = !!m.on; sels = []; hover = null; document.documentElement.dataset.uiedit = play ? 'off' : 'on'; setPaused(!play && !MAP_SAFE); place(); tell(); window.focus(); }
    else if (m.type === 'pick') { const o = stack[m.index]; if (o && refresh(o)) pick(o, m.add); }
    else if (m.type === 'hover') { const o = stack[m.index]; hover = o && refresh(o) ? o : null; place(); }
    else if (m.type === 'unpick') { pick(null); }
    else if (m.type === 'set') setField(m.field, m.value);
    else if (m.type === 'text') setText(m.index, m.value);
    else if (m.type === 'fxPreview') window.dispatchEvent(new CustomEvent('uiFxPreview', { detail: m.key }));   // 「▶ 預覽效果」：交給那個 UI 自己的程式播一次（例如 js/mission-hud.js）
    else if (m.type === 'missionText') missionHudPreviewText(m.data, m.stage);   // 正在改「目前任務」的文字（js/mission-hud.js）
    else if (m.type === 'revealText') revealText(m.sel, m.from, m.scene);
    else if (m.type === 'clear') { for (const s of sels) for (const n of textNodes(refresh(s))) if (n.nodeValue !== uiTexts.original(n)) writeText(n, uiTexts.original(n).trim()); const ids = m.ids || uniq(sels).map(s => s.id); for (const id of ids) uiClear(layout, id); apply(); done('恢復原本'); }
    else if (m.type === 'nudge') nudge(m.dx, m.dy);
    else if (m.type === 'align') align(m.how, m.group);
    else if (m.type === 'scope') scope(m.single);
    else if (m.type === 'reveal') reveal(m.id);
  });
  const start = () => { document.documentElement.dataset.uiedit = 'on'; document.head.appendChild(still); document.documentElement.appendChild(host); requestAnimationFrame(loop); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
