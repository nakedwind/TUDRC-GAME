/* ===== 🖥️ UI編輯器（UI編輯器.html）=====
   左邊是真的遊戲畫面（iframe：塔防原型.html?uiedit=1），直接在上面點選、拖曳、拉大小；右邊只顯示選到的東西的數字。
   分工：點選、量大小、拖曳、對齊都在遊戲那一側算（js/ui-layout.js 最下面），算完把整份版面傳過來；
         這裡負責右邊的面板、復原／重做、暫存和存檔。
   設定格式見 data/ui-layout.js；套用方式見 js/ui-layout.js（遊戲跟這裡用同一套）。
   暫存：瀏覽器（js/draft-sync.js 三方合併，朋友更新的設定不會被舊暫存蓋掉）；存檔：js/project-save.js。
*/
const UI_DRAFT_KEY = 'tudrc_ui_layout_draft_v1';
const $u = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));
const htmlSafe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let layout = (() => {
  const file = typeof UI_LAYOUT !== 'undefined' ? UI_LAYOUT : { items: {} };
  const d = DraftSync.load(UI_DRAFT_KEY, file, { label: 'UI 版面' });
  const out = clone(d && d.items ? d : file); if (!out.items) out.items = {}; return out;
})();
// 「目前任務」的文字（js/mission-text-editor.js，存在 data/mission-hud.js）：改了就更新遊戲畫面
let missionSent = '';   // 現在讓遊戲固定顯示哪個階段的字（沒選到目前任務＝照遊戲的狀況）
const missionText = createMissionTextEditor(() => { sendMission(true); setStatus(missionText.changed() ? '「目前任務」的文字改過了（還沒存到專案）' : ''); });
let info = { items: [], stack: [], bounds: null }, owner = null, scene = 'combat', scenes = [], playing = false;
function setStatus(msg, err = false) { $u('status').textContent = msg; $u('status').classList.toggle('err', !!err); }
function saveDraft() { try { localStorage.setItem(UI_DRAFT_KEY, JSON.stringify(layout)); } catch (_) {} }

// ---- 復原／重做 ----
const past = [], future = [];
let lastEdit = { label: '', at: 0 };
function commit(next, label) {   // 換成新的版面，舊的放進復原紀錄；連續按方向鍵、連續打同一格數字算一步
  if (JSON.stringify(next) === JSON.stringify(layout)) return;
  const now = Date.now(), same = /微調|數字|文字/.test(label) && label === lastEdit.label && now - lastEdit.at < (label === '改文字' ? 2000 : 700);
  if (!same) { past.push(layout); if (past.length > 200) past.shift(); }
  future.length = 0; lastEdit = { label, at: now };
  layout = clone(next); changed();
}
function changed() { if (!layout.items) layout.items = {}; saveDraft(); renderChanged(); $u('undo').disabled = !past.length; $u('redo').disabled = !future.length; }
function travel(from, to, word) { if (!from.length) return; to.push(layout); layout = from.pop(); lastEdit = { label: '', at: 0 }; changed(); sendLayout(); setStatus(word + '（還沒存到專案）'); }
const undo = () => travel(past, future, '已復原'), redo = () => travel(future, past, '已重做');
$u('undo').onclick = undo; $u('redo').onclick = redo;

// ---- 右邊：選到的東西 ----
// 選到的是 UI_ELEMENTS 裡哪一個（選到它的零件、或它裡面的字也算）
const elementOf = o => { const t = o && uiParseId(o.id); return !t ? null : t.el || UI_ELEMENTS.find(e => e.key === 'mission' && t.sel.startsWith(e.sel)) || null; };
const oneElement = () => info.items.length === 1 ? elementOf(info.items[0]) : null;
function sendMission(force) {   // 選到「目前任務」：遊戲畫面固定顯示右邊選的那個階段
  const e = oneElement(), m = missionText.message(e && !playing ? e.key : null);
  if (!force && missionSent === String(m.stage)) return;
  missionSent = String(m.stage); toGame(m);
}
// 效果：發光次數、放大比例、顏色…（js/ui-layout.js 的 FX），存在 items[元素].fx
const fxNow = (e, f) => ((layout.items[e.key] || {}).fx || {})[f.key];
function fxHtml(e) {
  return '<h3>效果</h3>' + e.fx.map(f => '<div class="fx"><span>' + f.label + (f.unit ? '（' + f.unit + '）' : '') + '</span>' +
    (f.type === 'color' ? '<label class="num"><input type="color" data-fxcolor="' + f.key + '"><button type="button" data-clear="fx:' + f.key + '" title="這一項恢復原本" tabindex="-1">↺</button></label>' : NUM('fx:' + f.key, '', f.label + '：' + f.min + '～' + f.max)) + '</div>').join('') +
    (e.key === 'mission' ? '<button type="button" class="full" id="fxPreview">▶ 預覽效果（播一次發光）</button>' : '');
}
function setFx(key, value) {   // value 給 null＝恢復原本
  const e = oneElement(), f = e && (e.fx || []).find(x => x.key === key); if (!f) return;
  const next = clone(layout), fx = { ...((next.items[e.key] || {}).fx || {}) };
  const v = value == null || f.type === 'color' ? value : Math.round(Math.max(f.min, Math.min(f.max, value)) * 100) / 100;
  if (v == null || v === f.def) delete fx[key]; else fx[key] = v;
  uiWrite(next, 'item:' + e.key, { fx: Object.keys(fx).length ? fx : null });
  commit(next, '效果數字：' + f.label); sendLayout(); setStatus('效果改好了（還沒存到專案）'); renderProps();
}
const ICON = d => '<svg viewBox="0 0 20 20" fill="currentColor"><path d="' + d + '"/></svg>';
const ALIGN = [
  ['left', '靠左', ICON('M2 2h1.6v16H2zM5 4.5h11v4H5zM5 11.5h7v4H5z')], ['centerX', '左右置中', ICON('M9.2 2h1.6v16H9.2zM4 4.5h12v4H4zM6 11.5h8v4H6z')], ['right', '靠右', ICON('M16.4 2H18v16h-1.6zM4 4.5h11v4H4zM8 11.5h7v4H8z')],
  ['top', '靠上', ICON('M2 2h16v1.6H2zM4.5 5h4v11h-4zM11.5 5h4v7h-4z')], ['centerY', '上下置中', ICON('M2 9.2h16v1.6H2zM4.5 4h4v12h-4zM11.5 6h4v8h-4z')], ['bottom', '靠下', ICON('M2 16.4h16V18H2zM4.5 4h4v11h-4zM11.5 8h4v7h-4z')],
];
const NUM = (f, label, title) => '<label class="num" title="' + title + '"><span>' + label + '</span><input type="text" inputmode="decimal" autocomplete="off" data-f="' + f + '"><button type="button" data-clear="' + f + '" title="這一項恢復原本" tabindex="-1">↺</button><span class="spin"><button type="button" data-spin="1" tabindex="-1" aria-label="增加">▲</button><button type="button" data-spin="-1" tabindex="-1" aria-label="減少">▼</button></span></label>';
const fxOf = f => f.startsWith('fx:') && (oneElement().fx || []).find(x => x.key === f.slice(3));
const stepOf = (f, big) => fxOf(f) ? fxOf(f).step * (big ? 10 : 1) : f === 'scale' ? (big ? 1 : .1) : big ? 10 : 1;   // 上下小箭頭、上下鍵一次加減多少（big＝按住 Shift）
const touched = o => Object.keys(o.v).some(k => k !== 'name' && k !== 'scene') || (o.kind === 'item' && !!layout.items[o.id.slice(5)]) || (o.texts || []).some(t => t.now !== t.from);
let shape = '';   // 面板目前畫的是哪一種內容；選到的東西沒換就只更新數字，打字打到一半不會被打斷
function renderProps() {
  const box = $u('props'), L = info.items, one = L[0], multi = L.length > 1;
  const now = playing ? 'play' : owner ? 'owner' + owner.file + owner.name : !L.length ? 'none' : multi ? 'multi' + L.length : [one.id, !!one.rect, one.font != null, one.gap != null, one.kindCount, one.scope, one.same && one.same.name + one.same.count, one.talk, (one.texts || []).length].join('|'), elem = oneElement();
  if (now !== shape) {
    shape = now;
    if (playing) box.innerHTML = '<div class="sel-name">🎮 操作遊戲中</div><p class="sub">現在滑鼠和鍵盤會真的操作遊戲：走到想改的地方、打開想改的面板，再按上面的「✏️ 編輯」。<br>這裡玩的進度不會存檔。</p>';
    else if (owner) box.innerHTML = '<div class="sel-name">這一塊不在這裡改</div><p class="sub">' + (owner.text ? htmlSafe(owner.text) : '它的位置和大小存在別的檔案，請用 <a href="' + owner.file + '">' + htmlSafe(owner.name) + '</a> 改。') + '</p>';
    else if (!L.length) box.innerHTML = '<div class="sel-name">點一下畫面上要改的東西</div><ul class="help"><li>文字：點兩下直接改字</li><li>按住拖曳＝移動；拉四個角＝等比例放大縮小；拉邊＝只改寬或高</li><li><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> 一次 1px，加 <kbd>Shift</kbd> 一次 10px</li><li><kbd>Shift</kbd>＋點＝複選；從空的地方按住拖＝框選</li><li>被擋住的：按右鍵，從清單挑</li><li>想改的面板還沒打開：用左上的選單切換，或按「🎮 操作遊戲」自己打開</li></ul><p class="sub">地圖、角色、怪物、頭上的血條和名字是畫在地圖上的，不能在這裡點。</p>';
    else box.innerHTML = '<div class="sel-name">' + (multi ? '選了 ' + L.length + ' 個東西' : htmlSafe(one.name)) + '</div><div class="sub" id="note"></div>' +
      (!multi && one.texts && one.texts.length ? '<h3>文字（也可以在畫面上點兩下改）</h3>' + one.texts.map((t, i) => '<label class="num text"><textarea rows="1" spellcheck="false" data-text="' + i + '"></textarea><button type="button" data-textclear="' + i + '" title="恢復原本的字" tabindex="-1">↺</button></label>').join('') + '<div class="sub">同一種東西上一樣的字會一起換；數字照樣跟著遊戲變。道具、裝備的名字在這裡只改這一處的顯示，要全部改請到它自己的編輯器。</div>'
        : elem && missionText.for(elem.key) ? missionText.html() : !multi && one.talk ? '<div class="sub">台詞的內容請到 <a href="對話編輯器.html">對話編輯器</a> 或 <a href="劇情編輯器.html">劇情編輯器</a> 改，這裡只改位置和大小。</div>' : '') +
      '<h3>位置和大小（畫面上的 px）</h3><div class="two">' + NUM('X', 'X', '左邊的位置（從遊戲畫面左邊算起）') + NUM('Y', 'Y', '上面的位置（從遊戲畫面上面算起）') + (multi ? '' : NUM('W', '寬', '寬度') + NUM('H', '高', '高度') + (one.font != null ? NUM('font', '字級', '文字大小') : '') + NUM('scale', '縮放%', '整個一起放大縮小（100＝原本；可以打小數，例如 99.9；箭頭一次 0.1，按住 Shift 一次 1）')) + '</div>' +
      (!multi && one.kindCount > 1 ? '<h3>要改哪些</h3><div class="scopes">' +
        (one.same ? '' : '<button type="button" data-scope="one">只改這一個</button>') +
        (one.same ? '<button type="button" data-scope="same">' + '同一種：全部「' + htmlSafe(one.same.name || '同一種') + '」' + (one.same.count > 1 ? '（' + one.same.count + ' 個）' : '') + '</button>' : '') +
        '<button type="button" data-scope="kind">' + (one.same ? '所有格子，不分裝備' : '全部一起改') + '（' + one.kindCount + ' 個）</button></div><div class="sub" id="orderNote"></div>' : '') +
      '<h3>' + (multi ? '對齊（以選到的 ' + L.length + ' 個為準）' : '對齊（以整個遊戲畫面為準）') + '</h3><div class="align">' + ALIGN.map(a => '<button type="button" data-align="' + a[0] + '">' + a[2] + a[1] + '</button>').join('') + '</div>' +
      (multi ? '<div class="seg" style="margin-top:6px"><button type="button" data-align="spreadX"' + (L.length < 3 ? ' disabled title="要選 3 個以上"' : '') + '>左右平均分配</button><button type="button" data-align="spreadY"' + (L.length < 3 ? ' disabled title="要選 3 個以上"' : '') + '>上下平均分配</button></div>' +
        '<h3>整組一起移到畫面中間</h3><div class="seg"><button type="button" data-align="centerX" data-group="1">左右置中</button><button type="button" data-align="centerY" data-group="1">上下置中</button></div>' : '') +
      '<h3>其他</h3><div class="two">' + NUM('opacity', '不透明%', '100＝完全看得到') + (multi ? '' : NUM('radius', '圓角', '邊角的圓弧') + (one.gap != null ? NUM('gap', '間距', '裡面東西之間的距離') : '')) + '</div>' +
      (elem && elem.fx ? fxHtml(elem) : '') +
      '<label class="check"><input type="checkbox" data-hidden> 隱藏（遊戲裡看不到）</label>' +
      '<button type="button" class="full" id="resetOne">↺ ' + (multi ? '這些都' : '') + '恢復原本的樣子</button>';
  }
  if (playing || owner || !L.length) return;
  const v = one.v, r = multi ? info.bounds : one.rect;
  const set = (f, value, on, off) => {
    const el = box.querySelector('[data-f="' + f + '"]'); if (!el) return;
    if (!el.dataset.spinning && (document.activeElement !== el || !el.dataset.typing)) el.value = value == null ? '' : value;
    el.disabled = !!off; el.closest('.num').classList.toggle('set', !!on);
  };
  box.querySelectorAll('[data-text]').forEach(el => {
    const t = one.texts[+el.dataset.text]; if (!t) return;
    if (document.activeElement !== el || !el.dataset.typing) el.value = t.now;
    el.placeholder = t.from; el.closest('.num').classList.toggle('set', t.now !== t.from); fitText(el);
  });
  const moved = L.some(o => o.v.x || o.v.y);
  set('X', r && r.x, moved, !r); set('Y', r && r.y, moved, !r);
  set('W', r ? r.w : v.w, 'w' in v); set('H', r ? r.h : v.h, 'h' in v); set('font', v.font ?? one.font, 'font' in v);
  set('scale', Math.round((v.scale ?? 1) * 10000) / 100, 'scale' in v); set('opacity', Math.round((v.opacity ?? 1) * 100), 'opacity' in v);
  set('radius', v.radius ?? one.radius, 'radius' in v); set('gap', v.gap ?? one.gap, 'gap' in v);
  for (const f of elem && elem.fx || []) {
    const now = fxNow(elem, f), el = box.querySelector('[data-fxcolor="' + f.key + '"]');
    if (el) { if (document.activeElement !== el) el.value = now || f.def; el.closest('.num').classList.toggle('set', now != null); } else set('fx:' + f.key, now ?? f.def, now != null);
  }
  box.querySelector('[data-hidden]').checked = L.every(o => o.v.hidden);
  $u('note').textContent = multi ? '拖曳、方向鍵會一起移動。' : one.visible ? '' : v.hidden ? '已隱藏。' : '現在的畫面上看不到它；可以先切到有它的畫面，或按「🎮 操作遊戲」把它叫出來。';
  box.querySelectorAll('[data-scope]').forEach(b => b.classList.toggle('on', b.dataset.scope === one.scope));
  if ($u('orderNote')) $u('orderNote').textContent = one.byOrder ? '這個是用「第幾個」來記的：如果清單內容會增減，之後排在同一個位置的會套用到。' : '';
  $u('resetOne').disabled = !L.some(touched);
}
const fitText = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
function sendNumber(el) {
  const f = el.dataset.f, n = parseFloat(el.value); if (!isFinite(n)) return;
  if (f.startsWith('fx:')) { setFx(f.slice(3), n); return; }
  toGame({ type: 'set', field: f, value: f === 'scale' ? Math.max(10, Math.min(500, n)) / 100 : f === 'opacity' ? Math.max(0, Math.min(100, n)) / 100 : 'W H font'.split(' ').includes(f) ? Math.max(1, n) : f === 'radius' || f === 'gap' ? Math.max(0, n) : n });
}
$u('props').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f) { el.dataset.typing = '1'; sendNumber(el); }
  else if (el.dataset.text) { el.dataset.typing = '1'; fitText(el); toGame({ type: 'text', index: +el.dataset.text, value: el.value }); }
  else if (el.dataset.fxcolor) setFx(el.dataset.fxcolor, el.value);
  else if ('hidden' in el.dataset) toGame({ type: 'set', field: 'hidden', value: el.checked || null });
});
$u('props').addEventListener('focusin', e => { if (e.target.dataset.f) e.target.select(); });
$u('props').addEventListener('focusout', e => { if (e.target.dataset.f || e.target.dataset.text) { delete e.target.dataset.typing; renderProps(); } });
function stepNumber(el, dir, big) {
  const n = parseFloat(el.value), f = el.dataset.f, fx = fxOf(f), lo = fx ? fx.min : { scale: 10, W: 1, H: 1, font: 1, opacity: 0, radius: 0, gap: 0 }[f] ?? -Infinity, hi = fx ? fx.max : { scale: 500, opacity: 100 }[f] ?? Infinity;
  el.value = Math.max(lo, Math.min(hi, Math.round(((isFinite(n) ? n : 0) + dir * stepOf(f, big)) * 100) / 100)); sendNumber(el);
}
// 數字右邊的上下小箭頭：點一下動一格，按住會一直加減
let spinTimer = 0, spinEnd = 0;
function stopSpin() { clearTimeout(spinTimer); spinTimer = 0; }
$u('props').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-spin]'); if (!b || e.button !== 0) return;
  e.preventDefault(); const el = b.closest('.num').querySelector('input'); if (el.disabled) return;
  stopSpin(); clearTimeout(spinEnd); $u('props').querySelectorAll('[data-spinning]').forEach(x => { if (x !== el) delete x.dataset.spinning; });
  el.dataset.spinning = '1';   // 按的時候以這一格的數字為準，不要被遊戲畫面晚一步傳回來的數字蓋掉
  const go = wait => { if (!el.isConnected) return; stepNumber(el, +b.dataset.spin, e.shiftKey); spinTimer = setTimeout(() => go(60), wait); };
  go(400);
});
for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, () => {
  if (!spinTimer) return; stopSpin();
  spinEnd = setTimeout(() => { $u('props').querySelectorAll('[data-spinning]').forEach(x => { delete x.dataset.spinning; }); renderProps(); }, 600);
});
$u('props').addEventListener('mousedown', e => { if (e.target.closest('[data-spin]')) e.preventDefault(); });   // 不要把游標搶進數字格，方向鍵才能繼續移動東西
$u('props').addEventListener('keydown', e => {   // 數字格：上下鍵一次一格（Shift 大格），Enter 確定
  const el = e.target;
  if (el.dataset.text && !e.isComposing && e.keyCode !== 229 && ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape')) { e.preventDefault(); el.blur(); }   // 文字：Enter 確定、Shift+Enter 換行（注音選字的 Enter 不算）
  if (!el.dataset.f) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault(); el.dataset.typing = '1'; stepNumber(el, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
  } else if (e.key === 'Enter' || e.key === 'Escape') el.blur();
});
$u('props').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.spin) { e.preventDefault(); return; }
  if (b.dataset.textclear) { e.preventDefault(); toGame({ type: 'text', index: +b.dataset.textclear, value: null }); return; }
  if (b.dataset.clear) { e.preventDefault(); const f = b.dataset.clear; if (f.startsWith('fx:')) setFx(f.slice(3), null); else toGame({ type: 'set', field: { X: 'pos', Y: 'pos', W: 'w', H: 'h' }[f] || f, value: null }); }
  else if (b.dataset.align) toGame({ type: 'align', how: b.dataset.align, group: !!b.dataset.group });
  else if (b.dataset.scope) toGame({ type: 'scope', single: { one: true, same: 'same', kind: false }[b.dataset.scope] });
  else if (b.id === 'fxPreview') toGame({ type: 'fxPreview', key: 'mission' });
  else if (b.id === 'resetOne') toGame({ type: 'clear' });
});

missionText.bind($u('props'));

// 疊在一起的東西：點名字就選到
function renderStack() {
  const L = playing || owner ? [] : info.stack; $u('stackBox').hidden = L.length < 2;
  const html = L.map((o, i) => '<button type="button" data-i="' + i + '" class="' + (o.on ? 'on' : '') + '">' + htmlSafe(o.name) + '</button>').join('');
  if ($u('stack').dataset.html !== html) { $u('stack').dataset.html = html; $u('stack').innerHTML = html; }
}
$u('stack').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) toGame({ type: 'pick', index: +b.dataset.i, add: e.shiftKey || e.ctrlKey }); });
$u('stack').addEventListener('mouseover', e => { const b = e.target.closest('[data-i]'); if (b) toGame({ type: 'hover', index: +b.dataset.i }); });
$u('stack').addEventListener('mouseleave', () => toGame({ type: 'hover', index: -1 }));

// 已調整的東西：點名字＝選到它（會自動切到看得到它的畫面），✕＝恢復原本
function nameOfId(id) {
  const t = uiParseId(id);
  return t.kind === 'item' ? t.el.label : t.kind === 'part' ? t.el.label.replace(/（.*/, '') + '：' + t.part.label : layout.free[t.sel].name || t.sel;
}
let changedTexts = [];   // 清單上「改過的文字」那幾列
function renderChanged() {
  const L = [];
  for (const e of UI_ELEMENTS) {
    const it = layout.items[e.key]; if (!it) continue;
    const self = uiSelfPart(e), parts = it.parts || {};
    if (Object.keys(it).some(k => k !== 'parts') || (self && parts[self.key])) L.push('item:' + e.key);
    for (const p of e.parts || []) if (p !== self && parts[p.key]) L.push('part:' + e.key + '/' + p.key);
  }
  for (const sel of Object.keys(layout.free || {})) L.push('free:' + sel);
  const T = Object.entries(layout.texts || {}).flatMap(([sel, list]) => Object.entries(list).map(([from, v]) => ({ sel, from, to: v.to, scene: v.scene }))); changedTexts = T;
  $u('changedTitle').textContent = '已調整的東西（' + (L.length + T.length) + '）';
  $u('changed').innerHTML = L.map(id => {
    const n = htmlSafe(nameOfId(id)), i = htmlSafe(id);
    return '<div class="row"><button type="button" data-id="' + i + '" title="' + n + '">' + (uiRead(layout, id).hidden ? '🚫 ' : '') + n + '</button><button type="button" class="x" data-x="' + i + '" title="恢復原本">✕</button></div>';
  }).join('') + T.map((t, i) => {
    const n = htmlSafe('文字「' + t.from + '」→「' + t.to + '」').replace(/\{n\}/g, '#');
    return '<div class="row"><button type="button" data-t="' + i + '" title="' + n + '">' + n + '</button><button type="button" class="x" data-tx="' + i + '" title="恢復原本">✕</button></div>';
  }).join('') || '<p class="sub">還沒有調整過任何東西</p>';
}
$u('changed').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t) { const t = changedTexts[+b.dataset.t]; setPlay(false); owner = null; toGame({ type: 'revealText', sel: t.sel, from: t.from, scene: t.scene }); return; }
  if (b.dataset.tx) {
    const t = changedTexts[+b.dataset.tx], next = clone(layout); delete next.texts[t.sel][t.from];
    if (!Object.keys(next.texts[t.sel]).length) delete next.texts[t.sel]; if (!Object.keys(next.texts).length) delete next.texts;
    commit(next, '恢復原本'); sendLayout(); setStatus('恢復原本的字（還沒存到專案）'); return;
  }
  if (!b.dataset.x) { pickFromList(b.dataset.id); return; }
  const id = b.dataset.x, next = clone(layout);   // 只恢復這一列：整個 UI 那列不會把零件那幾列一起清掉
  uiWrite(next, id, Object.fromEntries(Object.keys(uiRead(next, id)).map(k => [k, null])));
  commit(next, '恢復原本'); sendLayout(); setStatus('恢復原本的樣子（還沒存到專案）');
});
$u('all').innerHTML = (() => {
  let html = '', group = '';
  for (const e of UI_ELEMENTS) {
    if (e.group !== group) { group = e.group; html += '<h3>' + group + '</h3>'; }
    html += '<button type="button" data-id="item:' + e.key + '" title="' + e.label + '">' + e.label + '</button>';
    for (const p of e.parts || []) if (p !== uiSelfPart(e)) html += '<button type="button" data-id="part:' + e.key + '/' + p.key + '" style="margin-left:16px">' + p.label + '</button>';
  }
  return html;
})();
$u('all').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) pickFromList(b.dataset.id); });
function pickFromList(id) { setPlay(false); owner = null; toGame({ type: 'reveal', id }); document.querySelector('.panel').scrollTop = 0; }

// ---- 中間：遊戲畫面（iframe）----
const frame = $u('game'), stage = $u('stage');
function fitFrame() {   // 遊戲用固定的視窗大小，再縮放到整個看得到
  const [w, h] = $u('viewSize').value.split('x').map(Number), s = Math.min(1.5, stage.clientWidth / w, stage.clientHeight / h);
  Object.assign(frame.style, { width: w + 'px', height: h + 'px', transform: 'scale(' + s + ')', left: Math.max(0, (stage.clientWidth - w * s) / 2) + 'px', top: Math.max(0, (stage.clientHeight - h * s) / 2) + 'px' });
}
new ResizeObserver(fitFrame).observe(stage); $u('viewSize').onchange = fitFrame; fitFrame();
// 跟遊戲畫面溝通一律用訊息（postMessage）：直接雙擊 HTML 打開時，瀏覽器不准這邊直接碰 iframe 裡面
const toGame = m => { try { frame.contentWindow.postMessage(Object.assign({ src: 'uiedit-editor' }, m), '*'); } catch (_) {} };
const sendLayout = () => toGame({ type: 'layout', layout });
// 每秒問遊戲畫面一次「好了沒」，回答之後才切到戰鬥區
let gameReady = false;
setInterval(() => { if (!gameReady) toGame({ type: 'ping' }); }, 700);
window.addEventListener('message', e => {
  const m = e.data; if (!m || m.src !== 'uiedit-game' || e.source !== frame.contentWindow) return;
  if (m.type === 'ready') { if (gameReady) return; gameReady = true; scenes = m.scenes; $u('loading').hidden = true; renderScenes(); sendLayout(); toGame({ type: 'scene', id: scene }); sendMission(true); }
  else if (m.type === 'sel') { info = m; if (m.items.length) owner = null; renderProps(); renderStack(); sendMission(); }
  else if (m.type === 'owner') { owner = m.owner; renderProps(); renderStack(); }
  else if (m.type === 'layout') { commit(m.layout, m.label); setStatus(m.label + '（還沒存到專案）'); }   // 在遊戲畫面上改好了
  else if (m.type === 'scene') { scene = m.scene; owner = null; markScene(); }
  else if (m.type === 'key') hotkey(m.key, m.shift, m.ctrl);
  else if (m.type === 'say') setStatus(m.text, m.err);
});
// 前三個常用的畫面放按鈕，其他放選單
const QUICK = ['combat', 'base', 'result'];
function renderScenes() {
  const rest = scenes.filter(s => !QUICK.includes(s.id)), groups = [...new Set(rest.map(s => s.group))];
  $u('worlds').innerHTML = scenes.filter(s => QUICK.includes(s.id)).map(s => '<button type="button" data-scene="' + s.id + '">' + s.name.replace('（範例）', '') + '</button>').join('');
  $u('scenes').innerHTML = '<option value="">其他畫面、面板…</option>' + groups.map(g => '<optgroup label="' + g + '">' + rest.filter(s => s.group === g).map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('') + '</optgroup>').join('');
  markScene();
}
function markScene() { $u('worlds').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.scene === scene)); $u('scenes').value = QUICK.includes(scene) ? '' : scene; }
function goScene(id) { if (!id) { markScene(); return; } setPlay(false); owner = null; toGame({ type: 'scene', id }); }
$u('worlds').addEventListener('click', e => { const b = e.target.closest('[data-scene]'); if (b) goScene(b.dataset.scene); });
$u('scenes').addEventListener('change', e => { goScene(e.target.value); e.target.blur(); });
function setPlay(on) {
  if (playing === on) return;
  playing = on; owner = null; $u('modePlay').classList.toggle('on', on); $u('modeEdit').classList.toggle('on', !on); stage.classList.toggle('playing', on);
  toGame({ type: 'play', on }); if (on) frame.focus(); sendMission(); renderProps(); renderStack();
}
$u('modePlay').onclick = () => setPlay(true); $u('modeEdit').onclick = () => setPlay(false);

// ---- 鍵盤：方向鍵 1px（Shift 10px）、Ctrl+Z／Y、Esc ----
function hotkey(key, shift, ctrl) {
  const n = shift ? 10 : 1, d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[key], k = key.toLowerCase();
  if (d) { if (info.items.length) toGame({ type: 'nudge', dx: d[0], dy: d[1] }); return true; }
  if (ctrl && k === 'z') { if (shift) redo(); else undo(); return true; }
  if (ctrl && k === 'y') { redo(); return true; }
  if (ctrl && k === 's') { uiSave.save(); return true; }
  if (key === 'Escape') { owner = null; toGame({ type: 'unpick' }); renderProps(); return true; }
  return false;
}
document.addEventListener('keydown', e => {
  if (playing || e.target.closest('input[type=text], textarea, select')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') return;   // 這一頁的 Ctrl+S 由 js/project-save.js 處理
  if (hotkey(e.key, e.shiftKey, e.ctrlKey || e.metaKey)) e.preventDefault();
});

// ---- 存檔 ----
function exportText() {
  const items = {}; for (const e of UI_ELEMENTS) if (layout.items[e.key]) items[e.key] = layout.items[e.key];
  const out = { items }, free = layout.free && Object.keys(layout.free).length; if (free) out.free = layout.free;
  if (layout.texts && Object.keys(layout.texts).length) out.texts = layout.texts;
  return '/* 遊戲畫面 UI 的版面調整：由「UI編輯器.html」匯出，整份覆蓋即可。\n' +
    '   items：UI 元素代號（js/ui-layout.js 的 UI_ELEMENTS）→ { x, y：位移（px）, scale：大小（1＝原本）, opacity：透明度（1＝不透明）, hidden：是否隱藏, parts：細節, fx：效果（發光、放大…） }\n' +
    (free ? '   free：直接在畫面上點來改的其他東西（CSS 選擇器 → 一樣的欄位，加上 w 寬、h 高、font 字級…；name、scene 只給編輯器看：名字、在哪個畫面）\n' : '') +
    (out.texts ? '   texts：改過的文字（CSS 選擇器 → { 原文: { to：新文字 } }；{n}＝數字，跟著遊戲變）。只換顯示，不會動到遊戲資料\n' : '') +
    '   沒寫到的元素＝維持原本的樣子。 */\n' +
    'const UI_LAYOUT = ' + JSON.stringify(out, null, 2) + ';\n';
}
const uiSave = ProjectSave.attach({ after: [], files: [{ path: 'data/ui-layout.js', label: 'UI 版面', text: exportText }, { path: 'data/mission-hud.js', label: '目前任務文字', text: missionText.text }],
  status: (m, err) => setStatus(m, err), onSaved: () => missionText.saved() });
$u('saveBtn').addEventListener('click', e => uiSave.save(e.shiftKey));
$u('downloadBtn').addEventListener('click', () => {
  const down = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); a.download = name; a.click(); };
  down('ui-layout.js', exportText());
  if (missionText.changed()) { down('mission-hud.js', missionText.text()); setStatus('已下載 ui-layout.js 和 mission-hud.js，請覆蓋到 data 資料夾'); }
  else setStatus('已下載 ui-layout.js，請覆蓋到 data/ui-layout.js');
});
$u('resetAll').addEventListener('click', () => {
  if (!confirm('確定把所有 UI 恢復成原本的樣子？「目前任務」每個階段的字不會動。（存到專案後才會套用到遊戲；按「復原」可以救回來）')) return;
  commit({ items: {} }, '全部恢復'); sendLayout(); setStatus('全部恢復原本的樣子（還沒存到專案）');
});

changed(); renderProps();
