/* ===== 🎒 背包編輯器（背包編輯器.html）=====
   中間嵌一個真的遊戲畫面（iframe：塔防原型.html?bagedit=1，背包一直開著、每種物品都放幾個），
   在上面點東西選取、拖曳移動、拖右下角改大小；右邊調位置、大小、字級、對齊、文字，每一項都有「置中」「恢復預設」。
   設定格式見 data/backpack-layout.js、data/item-texts.js；套用方式見 js/backpack-layout.js（遊戲跟這裡用同一套）。
   Ctrl+Z／Ctrl+Y：上一步／下一步（記在這個頁面裡，重新整理就清掉）。
   暫存：瀏覽器（js/draft-sync.js 三方合併）；存檔：js/project-save.js。
*/
const BAG_DRAFT_KEY = 'tudrc_backpack_layout_draft_v1';
const $b = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));
// 開發工坊（data/workshop.js）裡的名稱、說明：{ 工坊的 key: { name, desc, rot 圖片斜度 } }——跟開發工坊編輯器連通，以工坊為準
//   key：子彈 b:id、裝備 id、武器 w:id（說明在工坊存在哪一格見 js/workshop-file.js 的 workshopDescField）
function wsTextsFromFile() {
  const out = {}, cfg = typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {};
  const keys = [...Object.keys(cfg.items || {}), ...(Array.isArray(cfg.added) ? cfg.added : []).map(a => a && a.id).filter(Boolean)];
  for (const k of keys) {
    if (k.startsWith('m:')) continue;   // 彈匣不在背包裡
    const field = workshopDescField(k), name = workshopTextGet(cfg, k, 'name');
    const desc = workshopTextGet(cfg, k, field) || (field === 'ownedDesc' ? workshopTextGet(cfg, k, 'desc') : '');
    const rot = workshopRotGet(cfg, k);   // 圖片斜度：跟開發工坊共用
    const levels = workshopAddedOf(cfg, k) ? [] : (((cfg.items || {})[k] || {}).levels || []).map(t => typeof t === 'string' ? t : '');   // 每一級的效果說明（「目前效果」）
    while (levels.length && !levels[levels.length - 1]) levels.pop();
    if (name || desc || rot || levels.length) out[k] = { ...(name ? { name } : {}), ...(desc ? { desc } : {}), ...(rot ? { rot } : {}), ...(levels.length ? { levels } : {}) };
  }
  return out;
}
let state = (() => {   // { layout: { elements, texts }, itemTexts, ws }
  const file = { layout: typeof BACKPACK_LAYOUT !== 'undefined' ? BACKPACK_LAYOUT : {}, itemTexts: typeof ITEM_TEXTS !== 'undefined' ? ITEM_TEXTS : {}, ws: wsTextsFromFile() };
  const d = typeof DraftSync !== 'undefined' ? DraftSync.load(BAG_DRAFT_KEY, file, { label: '背包版面' }) : null;
  const out = clone(d && d.layout ? d : file);
  out.layout = out.layout || {}; out.layout.elements = bagMergeGearKeys(out.layout.elements || {});   // 舊的一件一件的裝備圖：併成種類（js/backpack-layout.js） out.layout.texts = out.layout.texts || {}; out.itemTexts = out.itemTexts || {}; out.ws = out.ws || {};
  if (out.wsBullets) {   // 舊的暫存只有子彈（{ 子彈 id: … }）：搬進 ws（key 前面加 b:）
    for (const [bid, w] of Object.entries(out.wsBullets)) if (!out.ws['b:' + bid]) out.ws['b:' + bid] = w;
    delete out.wsBullets;
  }
  return out;
})();
let selKey = null, play = false, dynParts = [];
const info = {};   // 遊戲畫面量到的：info[key] = { visible, count, values: { w, h, font, align }, text, item }
const ALIGN_NAMES = { left: '靠左', center: '置中', right: '靠右' };
function setStatus(msg, err = false) { $b('status').textContent = msg; $b('status').classList.toggle('err', !!err); }
function saveDraft() { try { localStorage.setItem(BAG_DRAFT_KEY, JSON.stringify(state)); } catch (_) {} }
const partOf = key => backpackPart(key) || {};
const labelOf = key => { const d = dynParts.find(p => p.key === key); return d ? d.label : partOf(key).label || key; };
const elOf = key => state.layout.elements[key] || bagInheritSeed(state.layout.elements, key);   // 還沒調過的裝備箱物品說明：照背包的那份（js/backpack-layout.js）
const isImg = key => partOf(key).kind === 'img';
const isFrame = key => /^(box\.|slot:)/.test(key);   // 圖片的框（背包圖示的框、說明欄的圖片框、裝備格的框）：跟圖片一樣鎖長寬比例
const isText = key => { const p = partOf(key); return !isImg(key) && (!!p.text || /^(text|btn|tab|slotText)/.test(key)); };
const isChanged = key => !!state.layout.elements[key] || !!state.layout.texts[key];

// ---- 上一步／下一步（Ctrl+Z／Ctrl+Y）：每次修改之前記下整份設定 ----
// 連續的同一種修改（在同一格打字、連按方向鍵）只記一次，按一次 Ctrl+Z 就整段回去
const undoStack = [], redoStack = [];
let lastTag = '', lastTagAt = 0;
function remember(tag = '') {
  const now = Date.now();
  if (tag && tag === lastTag && now - lastTagAt < 1500) { lastTagAt = now; return; }
  lastTag = tag; lastTagAt = now;
  const snap = JSON.stringify(state);
  if (undoStack[undoStack.length - 1] !== snap) { undoStack.push(snap); if (undoStack.length > 300) undoStack.shift(); }
  redoStack.length = 0; renderUndo();
}
function stepHistory(from, to, msg) {
  if (!from.length) { setStatus(msg === 'undo' ? '沒有上一步了' : '沒有下一步了'); return; }
  to.push(JSON.stringify(state)); state = JSON.parse(from.pop()); lastTag = '';
  saveDraft(); sendState(); renderList(); renderProps(); renderUndo();
  setStatus(msg === 'undo' ? '↶ 回到上一步（還沒存到專案）' : '↷ 重做下一步（還沒存到專案）');
}
const undo = () => stepHistory(undoStack, redoStack, 'undo'), redo = () => stepHistory(redoStack, undoStack, 'redo');
function renderUndo() { $b('undoBtn').disabled = !undoStack.length; $b('redoBtn').disabled = !redoStack.length; }
$b('undoBtn').addEventListener('click', undo); $b('redoBtn').addEventListener('click', redo);
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
}, true);

// 改了某個東西的位置／大小：空白、0 的欄位拿掉（檔案比較乾淨），存暫存、更新預覽
function setRot(key, n) {   // 圖片斜度：工坊也有的東西存進工坊那一份（每件一個，到處一起變），其他的存在自己的版面裡
  n = Math.max(-180, Math.min(180, Math.round(+n || 0)));
  const k = bagRotKey(key);
  if (!k) { setEl(key, { rot: n }); return; }
  const w = state.ws[k] || (state.ws[k] = {});
  if (n) w.rot = n; else delete w.rot;   // 空的 {} 留著：存檔時才知道要把檔案裡的斜度拿掉
  saveDraft(); sendState(); renderList(); renderProps(false);
}
const rotOf = key => { const k = bagRotKey(key); return k ? (state.ws[k] || {}).rot || 0 : elOf(key).rot || 0; };
function setEl(key, patch, send = true) {
  const o = { ...elOf(key), ...patch }, clean = {};
  for (const k of ['x', 'y']) if (Math.round(+o[k] || 0)) clean[k] = Math.round(+o[k]);
  for (const k of ['w', 'h', 'size', 'font']) if (+o[k] > 0) clean[k] = Math.round(+o[k]);
  if (Math.round(+o.rot || 0) && !bagRotKey(key)) clean.rot = Math.max(-180, Math.min(180, Math.round(+o.rot)));   // 圖片斜度（度）
  if (o.align) clean.align = o.align;
  if (Object.keys(clean).length) state.layout.elements[key] = clean; else delete state.layout.elements[key];
  saveDraft(); if (send) sendState(); renderList(); renderProps(false);
}
// 改字：存到它該在的地方（介面文字→layout.texts；物品文字→itemTexts）；空白或跟原本一樣＝恢復原本的字
function setText(t, value) {
  const v = value === t.original ? '' : value;
  if (t.store === 'texts') { if (v) state.layout.texts[t.k] = v; else delete state.layout.texts[t.k]; }
  else if (t.store === 'items') {
    const o = state.itemTexts[t.id] || {};
    if (v) o[t.field] = v; else delete o[t.field];
    if (Object.keys(o).length) state.itemTexts[t.id] = o; else delete state.itemTexts[t.id];
    // 開發工坊裡也有的（子彈、裝備、武器）：字改了（不只是換行）就同步到開發工坊——換行各自保留（工坊的換行留在工坊原本的位置）
    if (t.ws && v && (t.field === 'name' || t.field === 'desc') && workshopNoBreaks(v) !== workshopNoBreaks(t.original)) {
      const w = state.ws[t.ws] || (state.ws[t.ws] = {});
      w[t.field] = t.field === 'desc' ? workshopMergeBreaks(v, w.desc || t.wsDesc || t.original) : v;
    }
  }
  else if (t.store === 'wsLevel') {   // 裝備、武器的「目前效果」：開發工坊這一級的效果說明
    const w = state.ws[t.ws] || (state.ws[t.ws] = {}), arr = (w.levels || []).slice();
    while (arr.length <= t.lv) arr.push('');
    arr[t.lv] = v;
    while (arr.length && !arr[arr.length - 1]) arr.pop();
    if (arr.length) w.levels = arr; else delete w.levels;
  }
  t.value = v; saveDraft(); sendState(); renderList();
}

// ---- 左邊：清單 ----
function listGroups() {
  const groups = new Map();
  const add = (g, key) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(key); };
  for (const [key, p] of Object.entries(BACKPACK_PARTS)) add(p.group, key);
  for (const p of dynParts) add(p.group, p.key);
  return groups;
}
const openGroups = new Set(['面板區域', '圖片', '文字與按鈕', '彈藥包分頁的文字', '手電筒電量的文字']);
function renderList() {
  let html = '';
  for (const [group, keys] of listGroups()) {
    const changed = keys.filter(isChanged).length;
    html += '<details data-group="' + group + '"' + (openGroups.has(group) || keys.includes(selKey) ? ' open' : '') + '><summary>' + group + (changed ? '（調整過 ' + changed + '）' : '') + '</summary><div class="list">' +
      keys.map(key => '<button type="button" data-key="' + key + '" class="' + (key === selKey ? 'on' : '') + '">' + labelOf(key) + (isChanged(key) ? '<em>已調整</em>' : '') + '</button>').join('') + '</div></details>';
  }
  const box = $b('list'), scroll = box.scrollTop;
  box.innerHTML = html; box.scrollTop = scroll;
}
$b('list').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) select(b.dataset.key); });
$b('list').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.group) { if (d.open) openGroups.add(d.dataset.group); else openGroups.delete(d.dataset.group); } }, true);

// ---- 右邊：調整 ----
const num = (f, label) => '<label>' + label + '<input type="number" step="1" data-f="' + f + '"></label>';
function renderProps(rebuild = true) {
  const box = $b('props');
  if (!selKey) { box.innerHTML = '<p class="empty">先在左邊清單或背包畫面上選一個東西</p>'; return; }
  const inf = info[selKey] || {}, t = inf.text;
  const sig = selKey + '|' + (t ? (t.note || t.store + ':' + (t.k || t.id + '.' + t.field)) : '-');   // 換了東西、或文字存的地方變了（換了物品）才重建
  if (rebuild || box.dataset.sig !== sig) {
    box.dataset.sig = sig;
    let html = '<div class="sel-name">' + labelOf(selKey) + '</div><div class="sel-sub" id="selSub"></div>' +
      '<div class="sec"><div class="sec-head">位置（往右／往下為正，px）<span class="sp"></span><button type="button" class="small" data-reset="pos">↺ 恢復預設</button></div>' +
      '<div class="two">' + num('x', 'X') + num('y', 'Y') + '</div>' +
      '<div class="btns"><button type="button" class="small" data-center="both">⊕ 置中</button><button type="button" class="small" data-center="x">↔ 水平置中</button><button type="button" class="small" data-center="y">↕ 垂直置中</button></div>' +
      '<div class="orig">置中＝放到外面那一層框的正中間</div></div>' +
      (isImg(selKey) || isFrame(selKey)
        ? '<div class="sec"><div class="sec-head">大小（px，長寬等比例）<span class="sp"></span><button type="button" class="small" data-reset="size">↺ 恢復預設</button></div>' +
          '<div class="one">' + num('size', '寬（高度照圖片比例，1px 一格）') + '</div></div>'
        : '<div class="sec"><div class="sec-head">大小（px，空白＝原本）<span class="sp"></span><button type="button" class="small" data-reset="size">↺ 恢復預設</button></div>' +
          '<div class="two">' + num('w', '寬') + num('h', '高') + '</div></div>');
    if (isImg(selKey)) html += '<div class="sec"><div class="sec-head">斜度（度，負數＝逆時針、右邊往上翹）<span class="sp"></span><button type="button" class="small" data-reset="rot">↺ 恢復預設</button></div>' +
      '<div class="one">' + num('rot', '角度（0＝不斜，-180～180）') + '</div>' + (bagRotKey(selKey) ? '<div class="orig">這件只有一個斜度：背包、裝備箱、說明欄、開發工坊會一起變</div>' : '') + '</div>';
    if (isText(selKey)) html +=
      '<div class="sec"><div class="sec-head">文字大小與對齊<span class="sp"></span><button type="button" class="small" data-reset="font">↺ 恢復預設</button></div>' +
      '<div class="two">' + num('font', '字級（px，空白＝原本）') + '<label>對齊<span class="btns" style="margin:0">' +
      ['left', 'center', 'right'].map(a => '<button type="button" class="small" data-align="' + a + '">' + ALIGN_NAMES[a] + '</button>').join('') + '</span></label></div></div>';
    if (t) html += '<div class="sec"><div class="sec-head">文字內容<span class="sp"></span>' + (t.note ? '' : '<button type="button" class="small" data-reset="text">↺ 恢復預設</button>') + '</div>' +
      (t.note ? '<div class="note">' + t.note + '</div>' :
        (t.multiline ? '<textarea data-text rows="5"></textarea>' : '<input type="text" data-text>') +
        '<div class="orig" id="textScope"></div><div class="orig" id="textOrig"></div>') + '</div>';
    html += '<div class="actions" style="margin-top:12px"><button type="button" class="danger" id="resetOne">這一個全部恢復預設</button></div>';
    box.innerHTML = html;
  }
  const o = elOf(selKey), v = inf.values || {};
  const set = (f, val, ph) => { const el = box.querySelector('[data-f="' + f + '"]'); if (!el) return; if (document.activeElement !== el) el.value = val; if (ph != null) el.placeholder = ph; };
  set('rot', rotOf(selKey));
  set('x', o.x || 0); set('y', o.y || 0);
  // 沒調整過的欄位直接填目前的大小（例如鑰匙原本 80），按上下箭頭才會從 80 開始加減，不會從 0 開始
  set('w', o.w || v.w || '', v.w != null ? '原本 ' + v.w : '原本'); set('h', o.h || v.h || '', v.h != null ? '原本 ' + v.h : '原本');
  if (isFrame(selKey)) set('size', o.w || v.w || '', v.w != null ? '原本 ' + v.w : '原本');   // 框：寬，高照比例
  else set('size', o.size || v.size || '', v.size != null ? '原本 ' + v.size : '原本');
  set('font', o.font || v.font || '', v.font != null ? '原本 ' + v.font : '原本');
  box.querySelectorAll('[data-align]').forEach(b => b.classList.toggle('on', (o.align || '') === b.dataset.align));
  const sub = $b('selSub');
  if (sub) sub.textContent = [inf.visible === false ? '（現在畫面上看不到，換個分頁或物品）' : '', inf.count > 1 ? '同一組有 ' + inf.count + ' 個，一起調整' : '', inf.item && t && !t.note && t.store === 'items' ? '目前物品：' + inf.item : ''].filter(Boolean).join('　');
  const ta = box.querySelector('[data-text]');
  if (ta && t && !t.note) {
    if (document.activeElement !== ta) ta.value = t.value || t.original || '';   // 沒改過的：直接填目前的預設文字，改幾個字就好，不用整句重打
    ta.placeholder = t.original || '';
    $b('textScope').textContent = t.scope || '';
    $b('textOrig').textContent = '預設：' + (t.original || '（空白）');
  }
}
// 數字欄是空白（＝原本的大小）時按上下小箭頭：先填入原本的數字，再從它開始加減（不是從 0 開始）
function prefillDefault(e) {
  const el = e.target;
  if (!el.matches || !el.matches('input[type=number][data-f]') || el.value !== '') return;
  const m = /(-?\d+(?:\.\d+)?)/.exec(el.placeholder || ''); if (m) el.value = m[1];
}
$b('props').addEventListener('pointerdown', prefillDefault, true);
$b('props').addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') prefillDefault(e); }, true);
$b('props').addEventListener('input', e => {
  if (!selKey) return;
  if (e.target.matches('[data-text]')) { const t = (info[selKey] || {}).text; if (t && !t.note) { remember('text:' + selKey); setText(t, e.target.value === (t.original || '') ? '' : e.target.value); } return; }   // 改回跟預設一樣＝不另外存
  const f = e.target.dataset.f; if (!f) return;
  remember('field:' + selKey + ':' + f);
  const val = e.target.value === '' ? 0 : +e.target.value;
  if (f === 'size' && isFrame(selKey)) {   // 框：改寬，高照目前的長寬比例
    const v = (info[selKey] || {}).values || {}, o = elOf(selKey), w0 = o.w || v.w, h0 = o.h || v.h;
    setEl(selKey, val > 0 && w0 && h0 ? { w: Math.max(0, val), h: Math.max(1, Math.round(val * h0 / w0)) } : { w: 0, h: 0 });
    return;
  }
  if (f === 'rot') { setRot(selKey, val); return; }
  setEl(selKey, { [f]: f === 'x' || f === 'y' ? val : Math.max(0, val) });
});
$b('props').addEventListener('click', e => {
  if (!selKey) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.center || b.dataset.align || b.dataset.reset || b.id === 'resetOne') remember();
  if (b.dataset.center) { toGame({ type: 'center', key: selKey, axis: b.dataset.center }); return; }
  if (b.dataset.align) { const o = elOf(selKey); setEl(selKey, { align: o.align === b.dataset.align ? '' : b.dataset.align }); return; }
  const r = b.dataset.reset;
  if (r === 'pos') setEl(selKey, { x: 0, y: 0 });
  else if (r === 'size') setEl(selKey, { w: 0, h: 0, size: 0 });
  else if (r === 'rot') setRot(selKey, 0);
  else if (r === 'font') setEl(selKey, { font: 0, align: '' });
  else if (r === 'text') { const t = (info[selKey] || {}).text; if (t && !t.note) { setText(t, ''); renderProps(false); } }
  else if (b.id === 'resetOne') {
    delete state.layout.elements[selKey];
    const t = (info[selKey] || {}).text; if (t && !t.note) setText(t, '');
    saveDraft(); sendState(); renderList(); renderProps();
    setStatus('「' + labelOf(selKey) + '」恢復預設（還沒存到專案）');
  }
});
$b('resetAll').addEventListener('click', () => {
  if (!confirm('確定把背包所有的位置、大小、文字（包含物品名稱、說明）都恢復預設？（存到專案後才會套用到遊戲；可以按 Ctrl+Z 回來）')) return;
  remember();
  state = { layout: { elements: {}, texts: {} }, itemTexts: {}, ws: {} };   // ws 也要有（沒有的話存檔時會出錯）
  saveDraft(); sendState(); renderList(); renderProps(); setStatus('全部恢復預設（還沒存到專案）');
});
function select(key) { selKey = key; renderList(); renderProps(); toGame({ type: 'select', key }); }

// ---- 中間：遊戲畫面（iframe）----
const frame = $b('game'), stageWrap = $b('stageWrap');
const GAME_W = 1300, GAME_H = 900;   // iframe 用固定大小（遊戲畫面原本的樣子），再縮放到放得下
function fitFrame() {
  const s = Math.min(1, stageWrap.clientWidth / GAME_W);
  frame.style.width = GAME_W + 'px'; frame.style.height = GAME_H + 'px'; frame.style.transform = 'scale(' + s + ')';
  stageWrap.style.height = Math.round(GAME_H * s) + 'px';
}
window.addEventListener('resize', fitFrame); fitFrame();
// 跟遊戲畫面溝通一律用訊息（postMessage）：直接雙擊 HTML 打開時，瀏覽器不准這邊直接碰 iframe 裡面
// 遊戲那邊的接收程式在 js/backpack-layout.js 的最下面（?bagedit=1 才會啟動）
const toGame = m => { try { frame.contentWindow.postMessage(Object.assign({ src: 'bagedit-editor' }, m), '*'); } catch (_) {} };
function sendState() { toGame({ type: 'state', layout: state.layout, itemTexts: state.itemTexts, ws: state.ws }); }
// data/workshop.js：檔案裡的設定＋這裡改的名稱、說明（開頭說明跟開發工坊編輯器一樣，js/workshop-file.js）
//   只寫跟檔案不一樣的（沒改的照檔案原樣，不會多出欄位）
function workshopText() {
  const c = clone(typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : { items: {}, added: [], removed: [], style: {} }), file = wsTextsFromFile();
  for (const [key, w] of Object.entries(state.ws)) {
    const f = file[key] || {};
    if ((w.name || '') !== (f.name || '')) workshopTextSet(c, key, 'name', w.name || '');
    if ((w.desc || '') !== (f.desc || '')) workshopTextSet(c, key, workshopDescField(key), w.desc || '');
    if ((w.rot || 0) !== (f.rot || 0)) workshopTextSet(c, key, 'iconRot', w.rot || 0);
    if (JSON.stringify(w.levels || []) !== JSON.stringify(f.levels || [])) workshopLevelsSet(c, key, w.levels);   // 「目前效果」改的字
  }
  return workshopConfigText(c);
}
let gameReady = false;
setInterval(() => { if (!gameReady) toGame({ type: 'ping' }); }, 700);
frame.addEventListener('load', () => { gameReady = false; toGame({ type: 'ping' }); });
window.addEventListener('message', e => {
  const m = e.data; if (!m || m.src !== 'bagedit-game' || e.source !== frame.contentWindow) return;
  if (m.type === 'ready') { if (!gameReady) { gameReady = true; toGame({ type: 'setup' }); } }   // 遊戲畫面的程式載好了：打開背包
  else if (m.type === 'opened') { sendState(); toGame({ type: 'mode', play }); toGame({ type: 'screen', chest: chestView }); if (selKey) toGame({ type: 'select', key: selKey }); }
  else if (m.type === 'screen') { chestView = !!m.chest; showScreenButtons(); }   // 遊戲畫面自己換了（例如選到裝備箱才有的東西）
  else if (m.type === 'parts') { dynParts = m.list || []; renderList(); }
  else if (m.type === 'pick') { if (m.key !== selKey) { selKey = m.key; renderList(); renderProps(); } }   // 在背包畫面上點到某個東西
  else if (m.type === 'info') { info[m.key] = m; if (m.key === selKey) renderProps(false); }
  else if (m.type === 'move') setEl(m.key, { x: m.x, y: m.y }, false);   // 拖曳中（遊戲那邊已經先動了）
  else if (m.type === 'resize') setEl(m.key, m.size ? { size: m.size } : { w: m.w, h: m.h }, false);
  else if (m.type === 'dragstart') remember();   // 開始拖：記下拖之前的樣子
  else if (m.type === 'undo') undo();
  else if (m.type === 'redo') redo();
  else if (m.type === 'save') bagSave.save(false);
  else if (m.type === 'moved') setStatus('調整了「' + labelOf(m.key) + '」（還沒存到專案）');
  else if (m.type === 'arrow') nudge(m.key, m.shift);   // 在背包畫面上按方向鍵
});
// 預覽要看哪個畫面：一般的背包，或是在基地打開裝備箱（防具箱）時的畫面。兩個畫面共用同一份版面設定（調一邊另一邊也會變），
// 只有裝備箱才有的東西（左邊的隊員頭像列、分解按鈕、防具的圖）只在裝備箱畫面看得到
let chestView = false;
const showScreenButtons = () => document.querySelectorAll('[data-screen]').forEach(x => x.classList.toggle('on', (x.dataset.screen === 'chest') === chestView));
document.querySelector('.modes').addEventListener('click', e => {
  const s = e.target.closest('[data-screen]');
  if (s) { chestView = s.dataset.screen === 'chest'; showScreenButtons(); toGame({ type: 'screen', chest: chestView }); return; }
  const b = e.target.closest('[data-mode]'); if (!b) return;
  play = b.dataset.mode === 'play';
  document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b));
  $b('modeHint').textContent = play ? '可以照遊戲裡的方式點分頁、選物品、穿脫裝備（不會存檔）；要調整請切回編輯模式' : '點一下選取、拖曳移動；點道具格會順便換下面的說明';
  toGame({ type: 'mode', play });
});
function nudge(key, shift) {   // 方向鍵微調（Shift＝10px）
  if (!selKey) return;
  const n = shift ? 10 : 1, o = elOf(selKey);
  remember('nudge:' + selKey);
  setEl(selKey, { x: (o.x || 0) + (key === 'ArrowLeft' ? -n : key === 'ArrowRight' ? n : 0), y: (o.y || 0) + (key === 'ArrowUp' ? -n : key === 'ArrowDown' ? n : 0) });
}
document.addEventListener('keydown', e => {
  if (!selKey || play || !e.key.startsWith('Arrow') || (e.target && e.target.closest && e.target.closest('input, textarea'))) return;
  e.preventDefault(); nudge(e.key, e.shiftKey);
});

// ---- 存檔 ----
function layoutText() {
  return '/* ===== 背包版面（由「🎒 背包編輯器」匯出，整段覆蓋即可）=====\n' +
    '   elements：每個可以調整的區域／圖片／文字 → { x, y：位移（像素）, w, h：寬高（像素）, size：圖片大小（寬）, rot：圖片斜度（度，負數＝逆時針）, font：字級, align：文字對齊 }\n' +
    '   texts：改過的介面文字（分頁、標題、按鈕…）\n' +
    '   沒寫在這裡的就照原本的樣子。套用的程式在 js/backpack-layout.js。 */\n' +
    'const BACKPACK_LAYOUT = ' + JSON.stringify({ elements: state.layout.elements, texts: state.layout.texts }, null, 2) + ';\n';
}
function itemTextsText() {
  return '/* ===== 物品文字（由「🎒 背包編輯器」匯出，整段覆蓋即可）=====\n' +
    '   在背包編輯器改過的物品名稱、說明、效果標籤：物品 id → { name, desc, effect }。\n' +
    '   遊戲載入時會蓋過 data/items.js、data/supplies.js 裡的文字（那兩個檔本身不會被改），商店等其他地方也會跟著變。\n' +
    '   套用的程式在 js/backpack-layout.js。 */\n' +
    'const ITEM_TEXTS = ' + JSON.stringify(state.itemTexts, null, 2) + ';\n';
}
// ---- 存檔前檢查：這次存檔會不會把專案檔裡原本有的設定刪掉？ ----
// 2026-11-30 出過事：瀏覽器裡留著一份很久以前「全部恢復預設」過、一直沒存的暫存，打開編輯器時看起來跟預設一樣，
// 一按存檔就把專案檔裡 34 段物品說明、60 幾個版面設定一起清掉。所以存檔前先比對，有要刪掉的就先問。
const BAG_FILE_AT_LOAD = clone({ layout: typeof BACKPACK_LAYOUT !== 'undefined' ? BACKPACK_LAYOUT : {}, itemTexts: typeof ITEM_TEXTS !== 'undefined' ? ITEM_TEXTS : {} });
function bagRemovedFromFile() {   // 專案檔有、這次存檔卻沒有的：[{ where, key, sub?, label }]
  const out = [], F = BAG_FILE_AT_LOAD, L = F.layout || {};
  const itemName = id => { const d = dynParts.find(p => p.key === 'item:' + id); return d ? d.label : id.startsWith('bullet:') ? '子彈 ' + id.slice(7) : id; };
  const FIELD = { name: '名稱', desc: '說明', effect: '效果標籤' };
  for (const [id, o] of Object.entries(F.itemTexts || {}))
    for (const f of Object.keys(o || {})) if (!(state.itemTexts[id] && f in state.itemTexts[id])) out.push({ where: 'itemTexts', key: id, sub: f, label: itemName(id) + '的' + (FIELD[f] || f) });
  for (const k of Object.keys(L.elements || {})) if (!state.layout.elements[k]) out.push({ where: 'elements', key: k, label: labelOf(k) + '的位置／大小' });
  for (const k of Object.keys(L.texts || {})) if (!(k in state.layout.texts)) out.push({ where: 'texts', key: k, label: labelOf(k) + '的文字' });
  return out;
}
function bagBeforeSave() {
  const gone = bagRemovedFromFile(); if (!gone.length) return true;
  const list = gone.slice(0, 10).map(g => '・' + g.label).join('\n') + (gone.length > 10 ? '\n……還有 ' + (gone.length - 10) + ' 個' : '');
  if (confirm('⚠️ 這次存檔會把專案檔裡原本有的 ' + gone.length + ' 個設定刪掉（變回預設）：\n' + list +
    '\n\n如果你是故意按「恢復預設」的，按「確定」照樣存。\n如果你沒有要刪掉這些，按「取消」。')) return true;
  if (confirm('要把這 ' + gone.length + ' 個設定從專案檔找回來嗎？\n（你這次改過的東西不會動，找回來之後再按一次「存到專案」就好）')) {
    remember();
    const F = BAG_FILE_AT_LOAD;
    for (const g of gone) {
      if (g.where === 'itemTexts') (state.itemTexts[g.key] = state.itemTexts[g.key] || {})[g.sub] = F.itemTexts[g.key][g.sub];
      else if (g.where === 'elements') state.layout.elements[g.key] = clone(F.layout.elements[g.key]);
      else state.layout.texts[g.key] = F.layout.texts[g.key];
    }
    saveDraft(); sendState(); renderList(); renderProps();
    setTimeout(() => setStatus('已從專案檔找回 ' + gone.length + ' 個設定（還沒存到專案）'), 0);
  }
  return false;
}
const bagSave = ProjectSave.attach({ beforeSave: bagBeforeSave, after: [], files: [
  { path: 'data/backpack-layout.js', label: '背包版面', text: layoutText },
  { path: 'data/item-texts.js', label: '物品文字', text: itemTextsText },
  { path: 'data/workshop.js', label: '開發工坊（子彈、裝備、武器的名稱、說明、圖片斜度）', text: workshopText },
], status: (m, err) => setStatus(m, err) });
$b('saveBtn').addEventListener('click', e => bagSave.save(e.shiftKey));
$b('downloadBtn').addEventListener('click', () => {
  for (const [name, text] of [['backpack-layout.js', layoutText()], ['item-texts.js', itemTextsText()]]) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); a.download = name; a.click();
  }
  setStatus('已下載 backpack-layout.js、item-texts.js，請覆蓋到 data/ 資料夾');
});

// ---- 📝 全部物品說明：所有物品的名稱、說明、效果標籤列成一張表，直接改 ----
// 物品清單和「原本的字」由遊戲畫面那邊算好送來（js/backpack-layout.js 的 itemTextList），改字用上面同一個 setText，
// 所以存的地方（data/item-texts.js；子彈、裝備、武器同步到 data/workshop.js）跟在背包畫面上點物品改完全一樣。
let tvItems = [], tvOn = false, tvSig = '';
const tvSlots = new Map();   // 'id|欄位' → 最新的文字資料（遊戲那邊每次改完字會重送，換成新的）
const tvEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TV_FIELD = { name_: '名稱', desc: '說明', effect: '效果標籤' };
const tvChanged = it => Object.keys(TV_FIELD).some(f => it[f] && it[f].value);
function tvMatches(it) {
  const q = $b('tvSearch').value.trim().toLowerCase(), g = $b('tvGroup').value;
  if (g && it.group !== g) return false;
  if ($b('tvChanged').checked && !tvChanged(it)) return false;
  if (!q) return true;
  return [it.name, it.id, ...Object.keys(TV_FIELD).map(f => it[f] ? (it[f].value || it[f].original) : '')].some(s => String(s || '').toLowerCase().includes(q));
}
function tvFieldHtml(it, f) {
  const t = it[f]; if (!t) return '';
  const k = tvEsc(it.id + '|' + t.field);
  return '<div class="tv-field" data-tv="' + k + '"><div class="tv-head">' + TV_FIELD[f] + '<em class="tv-mark"></em><span class="sp"></span>' +
    '<button type="button" class="small" data-tv-reset="' + k + '">↺ 恢復預設</button></div>' +
    (t.multiline ? '<textarea rows="2" data-tv-input="' + k + '"></textarea>' : '<input type="text" data-tv-input="' + k + '">') +
    '<div class="orig tv-orig"></div></div>';
}
// 整張表重畫（物品清單、篩選條件變了才重畫；只是字變了用 tvFill 填值，打字中的那格不會跳掉）
function tvRender() {
  const groups = [...new Set(tvItems.map(it => it.group))], sel = $b('tvGroup'), cur = sel.value;
  sel.innerHTML = '<option value="">全部分類</option>' + groups.map(g => '<option' + (g === cur ? ' selected' : '') + '>' + tvEsc(g) + '</option>').join('');
  const shown = tvItems.filter(tvMatches);
  let html = '', last = null;
  for (const it of shown) {
    if (it.group !== last) { html += '<div class="tv-group">' + tvEsc(it.group) + '</div>'; last = it.group; }
    html += '<div class="tv-row" data-tv-row="' + tvEsc(it.id) + '">' +
      (it.image ? '<img class="tv-img" src="' + tvEsc(it.image) + '" alt="">' : '<div class="tv-img"></div>') +
      '<div class="tv-name"><b>' + tvEsc(it.name) + '</b>' + tvEsc(it.id) + (it.name_ ? '' : '<span>' + tvEsc(it.nameNote || '名稱請到開發工坊編輯器改') + '</span>') + '</div>' +
      '<div class="tv-fields">' + Object.keys(TV_FIELD).map(f => tvFieldHtml(it, f)).join('') + '</div></div>';
  }
  const box = $b('tvList'), scroll = box.scrollTop;
  box.innerHTML = html || '<p class="empty">' + (tvItems.length ? '沒有符合的物品' : '讀取物品中…') + '</p>';
  box.scrollTop = scroll;
  tvFill(); tvUpdateCount();
}
// 把目前的字填進表格（打字中的那一格不動）
function tvFill() {
  const box = $b('tvList');
  for (const it of tvItems) {
    const row = box.querySelector('[data-tv-row="' + CSS.escape(it.id) + '"]'); if (!row) continue;
    row.classList.toggle('changed', tvChanged(it));
    for (const f of Object.keys(TV_FIELD)) {
      const t = it[f]; if (!t) continue;
      const wrap = row.querySelector('[data-tv="' + CSS.escape(it.id + '|' + t.field) + '"]'); if (!wrap) continue;
      const inp = wrap.querySelector('[data-tv-input]');
      if (document.activeElement !== inp) inp.value = t.value || t.original || '';   // 沒改過的：直接填預設文字，改幾個字就好
      inp.placeholder = t.original || '';
      if (t.multiline) inp.rows = Math.max(2, Math.min(8, Math.ceil(String(inp.value).length / 42) + (String(inp.value).match(/\n/g) || []).length));
      wrap.querySelector('.tv-mark').textContent = t.value ? '已改' : '';
      wrap.querySelector('.tv-orig').textContent = t.value ? '預設：' + (t.original || '（空白）') : '';
    }
  }
}
function tvUpdateCount() { $b('tvCount').textContent = tvItems.length ? '顯示 ' + tvItems.filter(tvMatches).length + '／' + tvItems.length + ' 個，改過 ' + tvItems.filter(tvChanged).length + ' 個' : ''; }
function tvGotList(list) {
  tvItems = list || [];
  tvSlots.clear();
  for (const it of tvItems) for (const f of Object.keys(TV_FIELD)) if (it[f]) tvSlots.set(it.id + '|' + it[f].field, it[f]);
  const sig = tvItems.map(it => it.id + ':' + it.name).join('|');
  if (sig !== tvSig) { tvSig = sig; tvRender(); } else { tvFill(); tvUpdateCount(); }
}
$b('tvList').addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.tvInput; if (!k) return;
  const t = tvSlots.get(k); if (!t) return;
  remember('tv:' + k);
  setText(t, e.target.value === (t.original || '') ? '' : e.target.value);   // 改回跟預設一樣＝不另外存
  setStatus('改了物品文字（還沒存到專案）');
});
$b('tvList').addEventListener('click', e => {
  const k = e.target.dataset && e.target.dataset.tvReset; if (!k) return;
  const t = tvSlots.get(k); if (!t) return;
  remember(); setText(t, '');
  const inp = $b('tvList').querySelector('[data-tv-input="' + CSS.escape(k) + '"]'); if (inp) inp.value = t.original || '';
  tvFill(); tvUpdateCount(); setStatus('恢復預設（還沒存到專案）');
});
for (const id of ['tvSearch', 'tvGroup', 'tvChanged']) $b(id).addEventListener(id === 'tvSearch' ? 'input' : 'change', tvRender);
function setView(v) {
  tvOn = v === 'texts';
  document.body.classList.toggle('tv-on', tvOn);
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  stageWrap.hidden = tvOn; $b('textsView').hidden = !tvOn;
  if (tvOn && play) document.querySelector('[data-mode="edit"]').click();   // 回到編輯模式（試玩模式在表格頁用不到）
  toGame({ type: 'itemList', on: tvOn });
  if (!tvOn) fitFrame();
}
document.querySelector('.views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
window.addEventListener('message', e => {
  const m = e.data; if (!m || m.src !== 'bagedit-game' || e.source !== frame.contentWindow) return;
  if (m.type === 'itemList') tvGotList(m.list);
  else if (m.type === 'opened' && tvOn) toGame({ type: 'itemList', on: true });   // 遊戲畫面重新載入：再要一次
});

renderList(); renderProps(); renderUndo();
