/* ===== 🧑‍🚀 Y102隊員裝備／技能編輯器（隊員裝備技能編輯器.html）=====
   中間嵌一個真的遊戲畫面（iframe：塔防原型.html?squadedit=1，T-Pad 一直開在「Y102隊員」），
   在上面點東西選取、拖曳移動、拖右下角改大小；右邊調位置、大小、字級、對齊、介面文字，每一項都有「置中」「恢復預設」。
   左邊三個分頁：版面（所有可以調的東西）、技能內容（每位隊員每一格技能）、裝備清單（隊員裝備：新增、修改、刪除）。
   存檔：data/squad-layout.js（版面）、data/squad-skills.js（技能內容）、data/squad-gear.js（隊員裝備）。遊戲那邊的程式在 js/squad-page.js 最下面。
   Ctrl+Z／Ctrl+Y：上一步／下一步（記在這個頁面裡，重新整理就清掉）。
*/
const SQ_DRAFT_KEY = 'tudrc_squad_editor_draft_v1';
const $q = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let state = (() => {   // { layout: { elements, texts }, skills: { members }, gear: [...] }
  const file = {
    layout: typeof SQUAD_LAYOUT !== 'undefined' ? SQUAD_LAYOUT : {},
    skills: typeof SQUAD_SKILLS !== 'undefined' ? SQUAD_SKILLS : {},
    gear: typeof SQUAD_GEAR !== 'undefined' ? SQUAD_GEAR : [],
  };
  const d = typeof DraftSync !== 'undefined' ? DraftSync.load(SQ_DRAFT_KEY, file, { label: 'Y102隊員頁' }) : null;
  const out = clone(d && d.layout ? d : file);
  out.layout = out.layout || {}; out.layout.elements = out.layout.elements || {}; out.layout.texts = out.layout.texts || {};
  out.skills = out.skills || {}; out.skills.members = out.skills.members || {}; out.gear = Array.isArray(out.gear) ? out.gear : [];
  return out;
})();
let selKey = null, play = false, leftTab = 'parts', parts = [], members = [], nodes = [], skillMember = null, skillNode = null, gearSel = null;
const info = {};   // 遊戲畫面量到的：info[key] = { visible, count, values, text, skill }
const ALIGN_NAMES = { left: '靠左', center: '置中', right: '靠右' };
// 「複製當前數值」記下來的（下面的 copyLayout／pasteLayout）；記在瀏覽器裡，重新整理也還在
const CLIP_STORE = 'tudrc_squad_editor_layout_clip';
let layoutClip = null;   // { from：從哪裡複製的（名稱）, v：{ x, y, w, h, size, font, align } }
try { layoutClip = JSON.parse(localStorage.getItem(CLIP_STORE) || 'null'); } catch (_) {}
function setStatus(msg, err = false) { $q('status').textContent = msg; $q('status').classList.toggle('err', !!err); }
function saveDraft() { try { localStorage.setItem(SQ_DRAFT_KEY, JSON.stringify(state)); } catch (_) {} }
const partOf = key => parts.find(p => p.key === key) || { key, label: key, group: '', kind: /^img\.|Img:|Icon:/.test(key) ? 'img' : /^(roster|g?node|gearSlot|lookSlot|avail):|^box\.(job|skillIcon|lockIcon)$|^btn\.switchG?$/.test(key) ? 'box' : '' };
const labelOf = key => partOf(key).label;
// @隊員/技能格＝只套用在那一格（例如技能效果的字）：還沒調過就照大家共用的那一份
const baseKeyOf = key => {   // 每格各自的（@隊員/格子）沒調時照哪一份：補充說明先看分組的（@trait／@other，有調過的話），再看大家共用的
  if (!key.includes('@')) return null;
  const [b, who] = key.split('@'), id = who.split('/')[1], g = b === 'text.skillNote' && id ? b + '@' + (id === 'trait-1' ? 'trait' : 'other') : null;
  return g && state.layout.elements[g] ? g : b;
};
const elOf = key => state.layout.elements[key] || (baseKeyOf(key) ? state.layout.elements[baseKeyOf(key)] || {} : {});
const isImg = key => partOf(key).kind === 'img';
const isBox = key => partOf(key).kind === 'box';   // 方形的框：大小＝寬＝高
const isText = key => !isImg(key) && !isBox(key) && /^(text|btn|stat(Label|Value)|gearSlotName|lookSlotName)/.test(key);
const isChanged = key => !!state.layout.elements[key] || !!state.layout.texts[key];

// ---- 上一步／下一步（Ctrl+Z／Ctrl+Y）：每次修改之前記下整份設定；連續的同一種修改只記一次 ----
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
  saveDraft(); sendState(); renderLeft(); renderProps(); renderUndo();
  setStatus(msg === 'undo' ? '↶ 回到上一步（還沒存到專案）' : '↷ 重做下一步（還沒存到專案）');
}
const undo = () => stepHistory(undoStack, redoStack, 'undo'), redo = () => stepHistory(redoStack, undoStack, 'redo');
function renderUndo() { $q('undoBtn').disabled = !undoStack.length; $q('redoBtn').disabled = !redoStack.length; }
$q('undoBtn').addEventListener('click', undo); $q('redoBtn').addEventListener('click', redo);
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
}, true);

// ---- 版面：改位置／大小（空白、0 的欄位拿掉，檔案比較乾淨）----
function setEl(key, patch, send = true) {
  const o = { ...elOf(key), ...patch }, clean = {};
  for (const k of ['x', 'y']) if (Math.round(+o[k] || 0)) clean[k] = Math.round(+o[k]);
  for (const k of ['w', 'h', 'size', 'font']) if (+o[k] > 0) clean[k] = Math.round(+o[k]);
  if (o.align) clean.align = o.align;
  const bk = baseKeyOf(key);
  if (bk) {   // 每格各自的：位置 0 也要記（才蓋得過共用的位移）；跟共用的一模一樣＝不用另外記
    clean.x = Math.round(+o.x || 0); clean.y = Math.round(+o.y || 0);
    const b = state.layout.elements[bk] || {}, same = ['x', 'y', 'w', 'h', 'size', 'font', 'align'].every(k => (clean[k] || 0) === (b[k] || 0));
    if (same) delete state.layout.elements[key]; else state.layout.elements[key] = clean;
  } else if (Object.keys(clean).length) state.layout.elements[key] = clean; else delete state.layout.elements[key];
  saveDraft(); if (send) sendState(); if (leftTab === 'parts') renderLeft(); renderProps(false);
}
function setText(t, value) {
  const v = value === t.original ? '' : value;
  if (v) state.layout.texts[t.k] = v; else delete state.layout.texts[t.k];
  t.value = v; saveDraft(); sendState(); if (leftTab === 'parts') renderLeft();
}

// ---- 左邊：版面清單／技能內容／裝備清單 ----
const openGroups = new Set(['面板區域']);
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  leftTab = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); renderLeft(); renderProps();   // 右邊跟著換（技能內容分頁時排版的欄位會收起來）
});
function renderLeft() {
  const box = $q('leftBody'), scroll = box.scrollTop;
  if (leftTab === 'parts') box.innerHTML = partsHtml();
  else if (leftTab === 'skills') box.innerHTML = skillsHtml();
  else box.innerHTML = gearHtml();
  box.scrollTop = scroll;
  if (leftTab === 'skills' || leftTab === 'gear') fillContentFields();
}
function partsHtml() {
  if (!parts.length) return '<p class="empty">等遊戲畫面載入…</p>';
  const groups = new Map();
  for (const p of parts) { if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(p.key); }
  let html = '';
  for (const [group, keys] of groups) {
    const changed = keys.filter(isChanged).length;
    html += '<details data-group="' + esc(group) + '"' + (openGroups.has(group) || keys.includes(selKey) ? ' open' : '') + '><summary>' + esc(group) + (changed ? '（調整過 ' + changed + '）' : '') + '</summary><div class="list">' +
      keys.map(key => '<button type="button" data-key="' + esc(key) + '" class="' + (key === selKey ? 'on' : '') + '">' + esc(labelOf(key)) + (isChanged(key) ? '<em>已調整</em>' : '') + '</button>').join('') + '</div></details>';
  }
  return html;
}
$q('leftBody').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.group) { if (d.open) openGroups.add(d.dataset.group); else openGroups.delete(d.dataset.group); } }, true);

// 技能內容：選隊員、選格子，下面改名稱、說明、效果、圖示、價格、數值
const MOD_PATHS = () => Object.entries(typeof STAT_MOD_NAMES !== 'undefined' ? STAT_MOD_NAMES : {});
// 每一行：要改哪個數值（整行）／怎麼改＋數字／白話結果（例：雷德 每秒減少的負荷 0.3 → 學這格 0.8 → 全部點滿 0.8）
// member：技能內容分頁才有，用來算「學了之後變多少」；裝備沒有隊員，就只顯示白話的效果
function modsHtml(mods, prefix, member) {
  return '<div class="mods">' + (mods || []).map((m, i) => {
    const known = MOD_PATHS().some(([p]) => p === m.path);
    return '<div class="mod" data-mod="' + i + '"><select class="mod-path" data-' + prefix + '-mod="path">' + MOD_PATHS().map(([p, v]) => '<option value="' + p + '"' + (p === m.path ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') +
      (known ? '' : '<option value="' + esc(m.path) + '" selected>' + esc(m.path) + '（沒有中文名稱）</option>') + '</select>' +
      '<button type="button" class="danger" data-' + prefix + '-mod-del title="拿掉這一行">×</button>' +
      '<select data-' + prefix + '-mod="op"><option value="mul"' + (m.mul != null ? ' selected' : '') + '>按比例（×）</option><option value="add"' + (m.mul == null ? ' selected' : '') + '>直接加（＋）</option></select>' +
      '<input type="number" step="0.01" data-' + prefix + '-mod="val" value="' + (m.mul != null ? m.mul : m.add != null ? m.add : 0) + '">' +
      '<div class="mod-res" data-mod-res></div></div>';
  }).join('') + '<button type="button" class="small" data-' + prefix + '-mod-add>＋ 加一個數值效果</button></div>' +
  '<div class="orig">「按比例」：1.15＝+15%、0.8＝−20%。「直接加」：直接加上去，負數＝減少（防禦、命中、大招用小數：0.05＝+5%）。</div>';
}
// ---- 數值效果的白話結果：用隊員的基礎數值（data/characters.js，跟遊戲同一份）＋技能的 mods 算，算法跟 js/skills.js 的 applyModList 一樣 ----
function nodeOf(member, id) {   // 這位隊員的某一格技能（存過的優先，沒有就用遊戲那邊算出來的）
  const s = savedNode(member, id); if (s) return s;
  const inf = Object.values(info).find(i => i.skill && i.skill.member === member && i.skill.id === id);
  return inf ? inf.skill.node : null;
}
function baseStatOf(member, path) {   // 沒學技能時的數值；隊員資料沒有這欄＝0（大招傷害、大招冷卻這些本來就從 0 開始加）
  let o = ((typeof CHARACTERS !== 'undefined' && CHARACTERS[member]) || {}).combat;
  for (const k of path.split('.')) o = o && typeof o === 'object' ? o[k] : undefined;
  return typeof o === 'number' ? o : 0;
}
function applyPath(v, mods, path) {   // 只算同一個數值的 mods（照順序：乘就乘、加就加）
  for (const m of mods || []) if (m && m.path === path) v = m.mul != null ? v * Number(m.mul) : v + (Number(m.add) || 0);
  if (path === 'defense') v = Math.min(.75, v); if (path === 'accuracy') v = Math.min(1, v);   // 跟遊戲一樣：防禦最多 75%、命中最多 100%
  return v;
}
function statText(path, v) {   // 數值 → 給人看的字（百分比的用 %，其他留兩位小數＋單位）
  const inf = STAT_MOD_NAMES[path] || {};
  return (inf.pct ? Math.round(v * 100) + '%' : (Math.round(v * 100) / 100) + (inf.unit || '')).trim();
}
function modResultHtml(member, nodeId, m) {
  const fx = modsText([m]) || '（沒有效果）';
  if (!member) return '＝ ' + esc(fx);
  const own = (nodeOf(member, nodeId) || {}).mods || [];
  const base = baseStatOf(member, m.path), after = applyPath(base, own, m.path);
  let full = base;
  for (const n of memberNodes(member)) full = applyPath(full, ((nodeOf(member, n.id) || {}).mods) || [], m.path);
  return '＝ ' + esc(fx) + '<br>' + esc(memberOf(member).name || member) + '：沒學 <b>' + esc(statText(m.path, base)) + '</b> → 學這格 <b>' + esc(statText(m.path, after)) +
    '</b> → 全部點滿 <b class="full">' + esc(statText(m.path, full)) + '</b>';
}
// 手寫的「技能效果」文字裡有沒有寫到每一個數字（沒寫到＝數值改過、文字沒跟著改，玩家看到的會跟實際不一樣）
function modNumbers(m) {
  const inf = STAT_MOD_NAMES[m.path] || {};
  if (m.mul != null) return String(Math.abs(Math.round((Number(m.mul) - 1) * 100)));
  const v = Number(m.add) || 0;
  return String(inf.pct ? Math.abs(Math.round(v * 100)) : Math.abs(Math.round(v * 100) / 100));
}
function effectMismatch(text, mods) {
  const nums = (String(text).match(/\d+(?:\.\d+)?/g) || []);
  return (mods || []).filter(m => m && m.path && !nums.includes(modNumbers(m)));
}
function fillModInfo() {   // 技能內容分頁：每一行數值的結果、技能效果文字的提醒（改數字時即時更新，不用整個重畫）
  const box = $q('leftBody'), node = currentNode(); if (!node || leftTab !== 'skills') return;
  box.querySelectorAll('.mod').forEach(row => { const m = (node.mods || [])[Number(row.dataset.mod)], res = row.querySelector('[data-mod-res]'); if (m && res) res.innerHTML = modResultHtml(skillMember, skillNode, m); });
  const hint = $q('skEffHint'); if (!hint) return;
  const auto = node.active ? guideActiveTexts(node.active).effect : modsText(node.mods);
  if (!node.effect) { hint.className = 'eff-hint'; hint.innerHTML = '✓ 空白＝自動照數值顯示：「' + esc(auto || '（沒有數值效果）') + '」，改數值會自動跟著變。'; return; }
  const bad = node.active ? [] : effectMismatch(node.effect, node.mods);
  hint.className = 'eff-hint' + (bad.length ? ' warn' : '');
  hint.innerHTML = bad.length
    ? '⚠ 這段字是手寫的，跟下面的數值對不上（' + esc(modsText(bad)) + ' 沒寫到）。玩家看到的會是手寫的字。<button type="button" class="small" id="skEffAuto">改成自動照數值顯示</button>'
    : '這段字是手寫的：之後改了下面的數值，這裡要自己跟著改。<button type="button" class="small" id="skEffAuto">改成自動照數值顯示</button>';
}
function readMods(container, prefix) {
  return [...container.querySelectorAll('.mod')].map(row => {
    const path = row.querySelector('[data-' + prefix + '-mod="path"]').value, op = row.querySelector('[data-' + prefix + '-mod="op"]').value, val = Number(row.querySelector('[data-' + prefix + '-mod="val"]').value) || 0;
    return op === 'mul' ? { path, mul: val } : { path, add: val };
  });
}
const savedNode = (m, id) => (state.skills.members[m] || {})[id] || null;
function currentNode() {   // 編輯中的那一格：存過的優先，沒有就用遊戲那邊算出來的（舊版換算）
  if (!skillMember || !skillNode) return null;
  const s = savedNode(skillMember, skillNode); if (s) return s;
  const inf = Object.values(info).find(i => i.skill && i.skill.member === skillMember && i.skill.id === skillNode);
  return inf ? inf.skill.node : null;
}
const memberOf = id => members.find(m => m.id === id) || {};
const memberNodes = id => memberOf(id).nodes || nodes;   // 這位隊員的技能樹有哪幾格（嚮導只有 8 格）
const nodeKey = id => (memberOf(skillMember).guide ? 'gnode:' : 'node:') + id;   // 嚮導的技能格在畫面上是 gnode:
// ---- 技能內容分頁：選了隊員就在上面顯示他的基礎數值（只能看；要改到角色資料頁，存在 data/characters.js，跟遊戲讀同一份）----
const BASE_STAT_LABELS = [   // [欄位, 名稱, 單位]；隊員資料裡沒有的欄位不顯示
  ['hp', '生命 HP', ''], ['dmg', '每次傷害', ''], ['rate', '每秒攻擊', '次'], ['range', '射程', '格'], ['aggroRange', '主動索敵', '格'],
  ['accuracy', '命中率', '%'], ['defense', '減傷', '%'], ['walkSpeed', '移動速度', 'px/秒'], ['splash', '範圍半徑', '格'],
  ['taint', '每次攻擊加負荷', ''], ['taintRegen', '每秒減負荷', ''], ['hpRegen', '每秒回 HP', ''], ['taunt', '嘲諷範圍', '格'],
  ['sense', '感知範圍', '格'], ['stun', '暈眩時間', '秒'], ['confuse', '混亂時間', '秒'], ['knockback', '擊退距離', '格'],
];
function baseStatsHtml(id) {
  const c = typeof CHARACTERS !== 'undefined' && CHARACTERS[id], combat = c && c.combat;
  if (!combat) return '';
  const val = (k, unit) => { const v = combat[k]; return unit === '%' ? Math.round(v * 100) + '%' : (Math.round(v * 100) / 100) + (unit ? ' ' + unit : ''); };
  const cells = BASE_STAT_LABELS.filter(([k]) => typeof combat[k] === 'number').map(([k, name, unit]) => '<div><small>' + name + '</small><b>' + esc(val(k, unit)) + '</b></div>').join('');
  return '<div class="sec base-stats"><div class="sec-head">基礎數值（沒學技能時）<span class="sp"></span>' +
    '<a class="small-link" href="角色資料頁.html?char=' + encodeURIComponent(id) + '" target="_blank" rel="noopener">到角色資料頁修改 ↗</a></div>' +
    '<div class="base-grid">' + cells + '</div><div class="orig">只能看；要改請到角色資料頁，存檔後回來重新整理這頁就會更新。技能「實際改的數值」是加在這些數字上面的。</div></div>';
}
function skillsHtml() {
  if (!members.length) return '<p class="empty">等遊戲畫面載入…</p>';
  if (!skillMember) skillMember = members[0].id;
  if (skillNode && !memberNodes(skillMember).some(n => n.id === skillNode)) skillNode = null;   // 換到嚮導：拿掉的格子不能選
  let h = '<label class="field">隊員<select id="skMember">' + members.map(m => '<option value="' + m.id + '"' + (m.id === skillMember ? ' selected' : '') + '>' + esc(m.name) + (state.skills.members[m.id] ? '（改過）' : '') + '</option>').join('') + '</select></label>' + baseStatsHtml(skillMember) +
    '<div class="nodes">' + memberNodes(skillMember).map(n => '<button type="button" data-node="' + n.id + '" class="' + (n.id === skillNode ? 'on ' : '') + (savedNode(skillMember, n.id) ? 'saved' : '') + '"><b>' + esc((nodeOf(skillMember, n.id) || {}).name || n.tag) + '</b><br><small>' + esc(n.tag) + '</small></button>').join('') + '</div>';   // 技能格直接寫技能名字，下面小字是種類
  const node = currentNode();
  if (!skillNode) return h + '<p class="note" style="margin-top:10px">選一格技能來改內容（中間的畫面會跟著顯示）。綠字＝改過。</p>';
  if (!node) return h + '<p class="note" style="margin-top:10px">讀取中…</p>';
  h += '<div class="sec"><div class="sec-head">' + esc((memberNodes(skillMember).find(n => n.id === skillNode) || {}).tag || skillNode) + '<span class="sp"></span>' + (savedNode(skillMember, skillNode) ? '<button type="button" class="small" id="skReset">↺ 恢復預設</button>' : '') + '</div>' +
    '<label class="field">名稱<input type="text" data-sk="name"></label>' +
    '<label class="field">技能描述（滑鼠停在技能圖示上時顯示）<textarea data-sk="desc" rows="3"></textarea></label>' +
    '<label class="field">技能效果（顯示的數值文字；空白＝依下面的數值自動產生）<input type="text" data-sk="effect"></label>' +
    '<div class="eff-hint" id="skEffHint"></div>' +   // 自動產生的字長怎樣、手寫的字跟數值對不對得上（fillModInfo 填）
    '<label class="field">技能效果 2（第二段亮綠色字；空白＝不顯示）<textarea data-sk="effect2" rows="2"></textarea></label>' +
    '<label class="field">補充說明（技能本身的詳細說明，顯示在下方技能說明欄；空白＝不顯示）<textarea data-sk="note" rows="2"></textarea></label>' +
    '<div class="two"><label class="field">圖示（emoji 或圖片路徑）<input type="text" data-sk="icon" placeholder="空白＝預設圖示"></label>' +
    '<label class="field">價格（異質碎片）<input type="number" min="0" step="1" data-sk="cost"' + (skillNode === 'trait-1' ? ' disabled title="Lv1 一開始就會"' : '') + '></label></div>' +
    '<div class="field">實際改的數值（學了這格，數值怎麼變）' + modsHtml(node.mods, 'sk', skillMember) + '</div>' +
    (hasSkillSay(skillMember, skillNode) ? '<label class="field">' + skillSayLabel + '<textarea data-sk-say rows="2"></textarea></label>' : '') +
    (node.active ? activeHtml(node.active) : '') + '</div>';
  return h;
}
// ---- 嚮導發動技能時喊的台詞：一行一句（存成 say 陣列）；這格沒改過台詞就顯示 data/guide-skills.js 的預設 ----
const skillSayLabel = '發動時喊的台詞（一行一句，有好幾句就隨機挑一句；清空＝用預設台詞）';
const hasSkillSay = (member, id) => !!(typeof GUIDE_SKILLS !== 'undefined' && GUIDE_SKILLS[member] && GUIDE_SKILLS[member][id]);
const skillSayOf = (member, id) => { const s = savedNode(member, id); return (s && s.say) || ((GUIDE_SKILL_TEXTS[member] || {})[id] || {}).say || []; };
function setSkillSay(node, text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length) node.say = lines; else delete node.say;
}
function fillSkillSay(el, member, id) { if (el && document.activeElement !== el) el.value = skillSayOf(member, id).join('\n'); }
// ---- 嚮導會自己發動的技能（群體補血、增益、大招…）：技能內容的 active，js/guide-skills.js 照這裡的數字執行 ----
// 畫面上用好懂的單位：HP 條件、增益都用 %（50＝50%），存檔時換回小數（0.5）
const ACT_WHEN = { hpBelow: '有隊友 HP 低於幾 %', taintAbove: '有隊友負荷幾以上', combat: '戰鬥中（8 格內有怪物）定時發動' };
function activeHtml(a) {
  const num = (k, label, v, step = 1) => '<label class="field">' + label + '<input type="number" min="0" step="' + step + '" data-act="' + k + '" value="' + (v != null ? v : 0) + '"></label>';
  const chk = (k, label, v) => '<label class="field chk" style="display:flex;align-items:center;gap:6px"><input type="checkbox" style="width:auto;margin:0" data-act="' + k + '"' + (v ? ' checked' : '') + '> ' + label + '</label>';
  const pct = v => Math.round((v || 0) * 100), b = a.buff || {};
  return '<div class="field" style="margin-top:10px"><b>自動發動的技能（實際功能）</b><div class="orig">改這裡的數字，遊戲裡的效果就跟著變；上面「技能效果」「補充說明」空白的話，文字也會自動跟著變</div></div>' +
    '<label class="field">什麼時候發動<select data-act="when">' + Object.entries(ACT_WHEN).map(([k, v]) => '<option value="' + k + '"' + (a.when === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>' +
    '<div class="two">' + (a.when === 'combat' ? '' : num('at', a.when === 'hpBelow' ? '條件：HP 低於幾 %' : '條件：負荷幾以上（滿 100）', a.when === 'hpBelow' ? pct(a.at) : a.at)) +
      (a.when === 'taintAbove' ? chk('orBerserk', '有人暴走也發動', a.orBerserk) : '') + '</div>' +
    '<div class="two">' + num('heal', '回復 HP', a.heal) + num('soothe', '降低負荷', a.soothe) + '</div>' +
    '<div class="two">' + chk('one', '只幫最需要的一個人（不勾＝全隊）', a.one) + chk('wake', '暴走的隊員立刻清醒', a.wake) + '</div>' +
    '<div class="two">' + num('buff.atk', '增益：攻擊力 +%', pct(b.atk)) + num('buff.def', '增益：防禦率 +%', pct(b.def)) + '</div>' +
    '<div class="two">' + num('buff.spd', '增益：攻擊速度 +%', pct(b.spd)) + num('time', '增益持續幾秒', a.time, .5) + '</div>' +
    '<div class="two">' + num('cast', '詠唱幾秒（0＝馬上放）', a.cast, .5) + num('sp', '花多少 SP', a.sp) + '</div>' +
    '<div class="two">' + num('cd', a.when === 'combat' ? '每幾秒發動一次' : '冷卻幾秒', a.cd, .5) + num('range', '距離幾格（嚮導身邊幾格內吃得到；0＝不限距離）', a.range, .5) + '</div>';
}
function readActive(box) {
  const v = k => { const el = box.querySelector('[data-act="' + k + '"]'); return !el ? 0 : el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Math.max(0, +el.value || 0); };
  const a = { when: v('when') }, put = (k, x) => { if (x) a[k] = x; };
  if (a.when !== 'combat') put('at', a.when === 'hpBelow' ? v('at') / 100 : v('at'));
  if (a.when === 'taintAbove') put('orBerserk', v('orBerserk'));
  put('heal', v('heal')); put('soothe', v('soothe')); put('one', v('one')); put('wake', v('wake'));
  const buff = {}; for (const k of ['atk', 'def', 'spd']) if (v('buff.' + k)) buff[k] = v('buff.' + k) / 100;
  if (Object.keys(buff).length) { a.buff = buff; put('time', v('time')); }
  put('cast', v('cast')); put('sp', v('sp')); put('cd', v('cd')); put('range', v('range'));
  return a;
}
// ---- 新版裝備（data/equipment.js 的 GEAR_SYSTEM＝2）：溫特和隊員共用同一份裝備清單 ----
// 資料只有一份（data/equipment.js＋開發工坊編輯器存的 data/workshop.js），這裡只列出「隊員能穿的」給你看，要改請到開發工坊編輯器，
// 兩個編輯器才不會各存一份、數值對不上。
const GEAR_V2_SQ = typeof GEAR_SYSTEM !== 'undefined' && GEAR_SYSTEM === 2 && typeof EQUIPMENT !== 'undefined';
let gear2Sel = null;
function gearV2Html() {
  const who = d => GEAR_WHO_NAME[d.who] ? d.who : 'winter', parts = { head: '頭部', body: '上身', legs: '下身', acc: '隨身物品' };
  const list = EQUIPMENT.filter(d => who(d) !== 'winter');
  let h = '<p class="note" style="margin-top:0">新版裝備：溫特和隊員共用同一份裝備清單。隊員有頭部、上身、隨身物品 3 格（鞋子穿在隨身物品格）。這裡列出隊員能穿的；要改名稱、說明、圖片、數值、誰能穿、製作費，請到 ' +
    '<a href="開發工坊編輯器.html" target="_blank">🔧 開發工坊編輯器</a>（存在 data/workshop.js，遊戲和兩個編輯器讀同一份）。</p>' +
    '<div class="list" style="margin-top:8px">' + list.map(d => '<button type="button" data-gear2="' + esc(d.id) + '" class="' + (d.id === gear2Sel ? 'on' : '') + '"><img src="' + esc(squadGearImage(d)) + '" alt="">' + esc(d.name) +
      '<em>' + esc(parts[d.kind] || '') + '・' + esc(GEAR_WHO_NAME[who(d)]) + '</em></button>').join('') + '</div>';
  const d = list.find(x => x.id === gear2Sel);
  if (!d) return h + '<p class="note" style="margin-top:10px">選一件裝備看內容。</p>';
  const mk = gearMakeCost(d), squadKeys = Object.keys(d.levels[0] || {}).filter(k => GEAR_SQUAD_MODS[k]);
  h += '<div class="sec"><div class="sec-head">' + esc(d.name) + '</div>' +
    '<div class="orig">部位：' + esc(parts[d.kind] || d.kind) + (d.kind === 'legs' ? '（隊員穿在隨身物品格）' : '') + '　誰能穿：' + esc(GEAR_WHO_NAME[who(d)]) + '　代號：' + esc(d.id) + '</div>' +
    (d.ownedDesc ? '<p class="note">' + esc(d.ownedDesc) + '</p>' : '') +
    '<div class="field">每一級的效果（研發等級）' + d.levels.map((lv, i) => '<div class="orig">Lv' + (i + 1) + '：' + esc(d.stat ? d.stat(lv) : '') + '</div>').join('') + '</div>' +
    '<div class="orig">隊員穿上時有效果的數值：' + esc(squadKeys.map(k => (WORKSHOP_VALUE_INFO[k] || {}).label || k).join('、') || '（沒有）') + '</div>' +
    '<div class="orig">開發：異質碎片 ' + (d.cost[0] || 0) + '　製作一件：異質碎片 ' + mk.shards + '＋$' + mk.money + '</div></div>';
  return h;
}
function gearHtml() {
  if (GEAR_V2_SQ) return gearV2Html();
  let h = '<div class="btns" style="margin-top:0"><button type="button" class="primary" id="gearAdd">＋ 新增裝備</button></div><div class="list" style="margin-top:8px">' +
    state.gear.map(g => '<button type="button" data-gear="' + esc(g.id) + '" class="' + (g.id === gearSel ? 'on' : '') + '"><img src="' + esc(squadGearImage(g)) + '" alt="">' + esc(g.name || g.id) + '<em>$' + (g.price || 0) + '</em></button>').join('') + '</div>';
  const g = state.gear.find(x => x.id === gearSel);
  if (!g) return h + '<p class="note" style="margin-top:10px">選一件裝備來改。溫特在諾亞的開發工坊製作（異質碎片＋這裡的價格當經費）；價格 0＝不能製作。</p>';
  h += '<div class="sec"><div class="sec-head">' + esc(g.name || g.id) + '<span class="sp"></span><button type="button" class="small danger" id="gearDel">刪除這件</button></div>' +
    '<label class="field">名稱<input type="text" data-gf="name"></label>' +
    '<div class="two"><label class="field">圖示 emoji（沒有圖片時用）<input type="text" data-gf="icon"></label><label class="field">價格（經費 $）<input type="number" min="0" step="1" data-gf="price"></label></div>' +
    '<label class="field">圖片路徑（可不填，例：images/items/xxx.png）<input type="text" data-gf="image"></label>' +
    '<label class="field">裝備說明<textarea data-gf="desc" rows="3"></textarea></label>' +
    '<label class="field">裝備數值（顯示的文字；空白＝依下面的數值自動產生）<input type="text" data-gf="effect"></label>' +
    '<div class="field">實際改的數值' + modsHtml(g.mods, 'gf') + '</div>' +
    '<div class="orig">代號：' + esc(g.id) + '（存檔、背包用，建立後不要改）</div></div>';
  return h;
}
function fillContentFields() {
  const box = $q('leftBody');
  if (leftTab === 'skills') {
    const node = currentNode(); if (!node) return;
    for (const f of ['name', 'desc', 'effect', 'effect2', 'note', 'icon', 'cost']) { const el = box.querySelector('[data-sk="' + f + '"]'); if (el && document.activeElement !== el) el.value = node[f] != null ? node[f] : ''; }
    fillSkillSay(box.querySelector('[data-sk-say]'), skillMember, skillNode);
    const auto = node.active ? guideActiveTexts(node.active) : null;   // 嚮導會自己發動的技能：空白時自動產生的字
    const eff = box.querySelector('[data-sk="effect"]'); if (eff) eff.placeholder = (auto ? auto.effect : modsText(node.mods)) || '（沒有數值效果）';
    const note = box.querySelector('[data-sk="note"]'); if (note) note.placeholder = auto ? auto.note : '';
    fillModInfo();
  } else if (leftTab === 'gear') {
    const g = state.gear.find(x => x.id === gearSel); if (!g) return;
    for (const f of ['name', 'icon', 'price', 'image', 'desc', 'effect']) { const el = box.querySelector('[data-gf="' + f + '"]'); if (el && document.activeElement !== el) el.value = g[f] != null ? g[f] : ''; }
    const eff = box.querySelector('[data-gf="effect"]'); if (eff) eff.placeholder = modsText(g.mods) || '（沒有數值效果）';
  }
}
// 技能內容改了：整格存成一份（第一次改時，從遊戲算出來的內容複製一份）
function updateSkill(mutate, tag) {
  const base = currentNode(); if (!base) return;
  remember(tag);
  const m = state.skills.members[skillMember] || (state.skills.members[skillMember] = {});
  const node = clone(m[skillNode] || base); mutate(node);
  if (skillNode === 'trait-1') node.cost = 0;
  m[skillNode] = node;
  saveDraft(); sendState();
}
function updateGear(mutate, tag) {
  const g = state.gear.find(x => x.id === gearSel); if (!g) return;
  remember(tag); mutate(g); saveDraft(); sendState();
}
$q('leftBody').addEventListener('click', e => {
  const t = e.target;
  const k = t.closest('[data-key]'); if (k) { select(k.dataset.key); return; }
  const n = t.closest('[data-node]');
  if (n) { skillNode = n.dataset.node; toGame({ type: 'member', member: skillMember, node: skillNode }); select(nodeKey(skillNode)); renderLeft(); return; }
  if (t.id === 'skReset') { remember(); const m = state.skills.members[skillMember]; if (m) { delete m[skillNode]; if (!Object.keys(m).length) delete state.skills.members[skillMember]; } saveDraft(); sendState(); renderLeft(); setStatus('這格技能恢復預設（還沒存到專案）'); return; }
  if (t.id === 'skEffAuto') { updateSkill(nd => { nd.effect = ''; }); renderLeft(); syncRightSkill(); setStatus('技能效果改成自動照數值顯示（還沒存到專案）'); return; }
  if (t.matches('[data-sk-mod-add]')) { updateSkill(nd => { nd.mods = (nd.mods || []).concat([{ path: 'dmg', mul: 1.1 }]); }); renderLeft(); return; }
  if (t.matches('[data-sk-mod-del]')) { const i = Number(t.closest('.mod').dataset.mod); updateSkill(nd => { nd.mods.splice(i, 1); }); renderLeft(); return; }
  const g2 = t.closest('[data-gear2]'); if (g2) { gear2Sel = g2.dataset.gear2; renderLeft(); return; }   // 新版裝備：只是看內容
  const g = t.closest('[data-gear]'); if (g) { gearSel = g.dataset.gear; renderLeft(); return; }
  if (t.id === 'gearAdd') {
    remember(); let i = 1; while (state.gear.some(x => x.id === 'sg-new' + i)) i++;
    const ng = { id: 'sg-new' + i, name: '新裝備 ' + i, icon: '🎽', image: '', price: 100, desc: '', effect: '', mods: [{ path: 'dmg', mul: 1.05 }] };
    state.gear.push(ng); gearSel = ng.id; saveDraft(); sendState(); renderLeft(); setStatus('新增了一件裝備（還沒存到專案）'); return;
  }
  if (t.id === 'gearDel') {
    const g2 = state.gear.find(x => x.id === gearSel); if (!g2 || !confirm('刪除「' + (g2.name || g2.id) + '」？已經買了、穿著的玩家會失去這件裝備。（可以按 Ctrl+Z 回來）')) return;
    remember(); state.gear = state.gear.filter(x => x.id !== gearSel); gearSel = null; saveDraft(); sendState(); renderLeft(); return;
  }
  if (t.matches('[data-gf-mod-add]')) { updateGear(g2 => { g2.mods = (g2.mods || []).concat([{ path: 'dmg', mul: 1.05 }]); }); renderLeft(); return; }
  if (t.matches('[data-gf-mod-del]')) { const i = Number(t.closest('.mod').dataset.mod); updateGear(g2 => { g2.mods.splice(i, 1); }); renderLeft(); return; }
});
$q('leftBody').addEventListener('input', e => {
  const t = e.target;
  if (t.hasAttribute('data-sk-say')) { updateSkill(nd => setSkillSay(nd, t.value), 'sksay:' + skillMember + skillNode); syncRightSkill(); return; }
  if (t.dataset.sk) { const f = t.dataset.sk; updateSkill(nd => { nd[f] = f === 'cost' ? Math.max(0, Math.round(+t.value || 0)) : t.value; }, 'sk:' + skillMember + skillNode + f); syncRightSkill(); if (f === 'effect') fillModInfo(); return; }
  if (t.matches('[data-sk-mod]')) { const box = t.closest('.mods'); updateSkill(nd => { nd.mods = readMods(box, 'sk'); }, 'skmod:' + skillMember + skillNode); fillContentFields(); return; }
  if (t.dataset.act) {   // 嚮導自動發動的技能：改數字
    const box = t.closest('.sec'); updateSkill(nd => { nd.active = readActive(box); }, 'skact:' + skillMember + skillNode + t.dataset.act);
    if (t.dataset.act === 'when') renderLeft(); else fillContentFields();   // 換發動條件：欄位不一樣，整個重畫
    return;
  }
  if (t.dataset.gf) { const f = t.dataset.gf; updateGear(g => { g[f] = f === 'price' ? Math.max(0, Math.round(+t.value || 0)) : t.value; }, 'gf:' + gearSel + f); return; }
  if (t.matches('[data-gf-mod]')) { const box = t.closest('.mods'); updateGear(g => { g.mods = readMods(box, 'gf'); }, 'gfmod:' + gearSel); fillContentFields(); return; }
});
$q('leftBody').addEventListener('change', e => {
  if (e.target.id === 'skMember') { skillMember = e.target.value; toGame({ type: 'member', member: skillMember, node: skillNode || undefined }); renderLeft(); return; }
  if (e.target.matches('[data-sk-mod], [data-gf-mod]')) { /* 下拉選單用 input 事件已經處理 */ }
  if (leftTab === 'gear' && e.target.dataset.gf) renderLeft();   // 名稱、圖示、價格改完：更新清單
});

// ---- 右邊：版面調整 ----
const num = (f, label) => '<label>' + label + '<input type="number" step="1" data-f="' + f + '"></label>';
function renderProps(rebuild = true) {
  const box = $q('props');
  if (!selKey) { box.innerHTML = '<p class="empty">先在左邊清單或中間的畫面上選一個東西</p>'; return; }
  const inf = info[selKey] || {}, t = inf.text, sk = SKILL_TEXT_KEY.test(selKey) && inf.skill;
  const sig = selKey + '|' + (t ? t.k : '-') + '|' + (sk ? sk.member + sk.id : '-') + '|' + (inf.gearText ? inf.gearText.kind + ':' + inf.gearText.id : '-') + '|' + leftTab;   // 換了技能、換了顯示的裝備：右邊重畫
  if (rebuild || box.dataset.sig !== sig) {
    box.dataset.sig = sig;
    let html = '<div class="sel-name">' + esc(labelOf(selKey)) + '</div><div class="sel-sub" id="selSub"></div>';
    let lay = '<div class="sec"><div class="sec-head">位置（往右／往下為正，px）<span class="sp"></span><button type="button" class="small" data-reset="pos">↺ 恢復預設</button></div>' +
      '<div class="two">' + num('x', 'X') + num('y', 'Y') + '</div>' +
      '<div class="btns"><button type="button" class="small" data-move="ArrowLeft" title="往左 1px（Shift＝10px）">←</button><button type="button" class="small" data-move="ArrowUp" title="往上 1px（Shift＝10px）">↑</button>' +
      '<button type="button" class="small" data-move="ArrowDown" title="往下 1px（Shift＝10px）">↓</button><button type="button" class="small" data-move="ArrowRight" title="往右 1px（Shift＝10px）">→</button><span class="orig" style="margin:0">微調 1px（按住 Shift＝10px）</span></div>' +
      '<div class="btns"><button type="button" class="small" data-center="both">⊕ 置中</button><button type="button" class="small" data-center="x">↔ 水平置中</button><button type="button" class="small" data-center="y">↕ 垂直置中</button></div>' +
      '<div class="btns"><button type="button" class="small" id="copyLayout">📋 複製當前數值</button><button type="button" class="small" id="pasteLayout"' + (layoutClip ? '' : ' disabled') + '>📥 貼上複製數值</button></div>' +
      '<div class="orig" id="clipInfo"></div>' +
      '<div class="orig">置中＝放到外面那一層框的正中間</div></div>' +
      (isImg(selKey) || isBox(selKey)
        ? '<div class="sec"><div class="sec-head">大小（px，長寬等比例）<span class="sp"></span><button type="button" class="small" data-reset="size">↺ 恢復預設</button></div>' +
          '<div class="one">' + num('size', isBox(selKey) ? '寬＝高（長寬一起，1px 一格）' : '寬（高度照圖片比例，1px 一格）') + '</div></div>'
        : '<div class="sec"><div class="sec-head">大小（px，空白＝原本）<span class="sp"></span><button type="button" class="small" data-reset="size">↺ 恢復預設</button></div>' +
          '<div class="two">' + num('w', '寬') + num('h', '高') + '</div></div>');
    // 在「技能內容」分頁選技能格：位置、大小（排版用）先收起來，免得跟改技能數值搞混；要排版再點開
    if (leftTab === 'skills' && (sk || inf.skill || /^g?node:/.test(selKey))) html += '<div class="sec"><div class="note">改技能的名字、說明、數值：用左邊「技能內容」。</div></div>' +
      '<details class="fold"><summary>📐 這格在畫面上的位置、大小（排版才需要）</summary>' + lay + '</details>';
    else html += lay;
    if (isText(selKey)) html +=
      '<div class="sec"><div class="sec-head">文字大小與對齊<span class="sp"></span><button type="button" class="small" data-reset="font">↺ 恢復預設</button></div>' +
      '<div class="two">' + num('font', '字級（px，空白＝原本）') + '<label>對齊<span class="btns" style="margin:0">' +
      ['left', 'center', 'right'].map(a => '<button type="button" class="small" data-align="' + a + '">' + ALIGN_NAMES[a] + '</button>').join('') + '</span></label></div></div>';
    if (t) html += '<div class="sec"><div class="sec-head">文字內容<span class="sp"></span><button type="button" class="small" data-reset="text">↺ 恢復預設</button></div>' +
      '<textarea data-text rows="2"></textarea><div class="orig">' + esc(t.scope || '') + '（按 Enter 換行，畫面上也會跟著換行）</div><div class="orig" id="textOrig"></div></div>';
    else if (sk) html += '<div class="sec"><div class="sec-head">文字內容（' + esc(sk.memberName) + '・' + esc(sk.tag) + '）<span class="sp"></span><button type="button" class="small" data-reset="skill">↺ 恢復預設</button></div>' +
      '<label class="field">名稱<input type="text" data-psk="name"></label>' +
      '<label class="field">技能描述（滑鼠停在技能圖示上時顯示）<textarea data-psk="desc" rows="3"></textarea></label>' +
      '<label class="field">技能效果（空白＝依數值自動產生）<input type="text" data-psk="effect"></label>' +
      '<label class="field">技能效果 2（第二段亮綠色字；空白＝不顯示）<textarea data-psk="effect2" rows="2"></textarea></label>' +
      '<label class="field">補充說明（技能本身的詳細說明，顯示在下方技能說明欄；空白＝不顯示）<textarea data-psk="note" rows="2"></textarea></label>' +
      (hasSkillSay(sk.member, sk.id) ? '<label class="field">' + skillSayLabel + '<textarea data-psk-say rows="2"></textarea></label>' : '') +
      '<div class="orig">只改這位隊員的這一格；跟左邊「技能內容」改的是同一份</div></div>';
    else if (/^text\.(name|intro|role|ability|status)$|^text\.skill|^text\.(desc|stat)$/.test(selKey)) html += '<div class="sec"><div class="note">這段文字每個隊員／每格技能都不一樣：' +
      (/skill/.test(selKey) ? '到左邊「技能內容」改。' : /^text\.(desc|stat)$/.test(selKey) ? '到左邊「裝備清單」改。' : '名字、簡介在「角色資料頁」改。') + '</div></div>';
    if (inf.skill && !sk) html += '<div class="sec"><div class="note">這是「' + esc(inf.skill.memberName) + '」的「' + esc(inf.skill.node.name) + '」。<br><button type="button" class="small" id="goSkill">到「技能內容」改這格技能</button></div></div>';
    if (inf.gearText) html += gearTextHtml(inf.gearText);   // 裝備說明／裝備數值：改現在顯示的那一件
    html += '<div class="actions" style="margin-top:12px"><button type="button" class="danger" id="resetOne">這一個全部恢復預設</button></div>';
    box.innerHTML = html;
  }
  const o = elOf(selKey), v = inf.values || {};
  const set = (f, val, ph) => { const el = box.querySelector('[data-f="' + f + '"]'); if (!el) return; if (document.activeElement !== el) el.value = val; if (ph != null) el.placeholder = ph; };
  set('x', o.x || 0); set('y', o.y || 0);
  set('w', o.w || '', v.w != null ? '原本 ' + v.w : '原本'); set('h', o.h || '', v.h != null ? '原本 ' + v.h : '原本');
  set('size', o.size || '', v.size != null ? '原本 ' + v.size : '原本');
  set('font', o.font || '', v.font != null ? '原本 ' + v.font : '原本');
  box.querySelectorAll('[data-align]').forEach(b => b.classList.toggle('on', (o.align || '') === b.dataset.align));
  const clip = $q('clipInfo'); if (clip) clip.textContent = layoutClip ? '已複製「' + layoutClip.from + '」：' + clipText(layoutClip.v) : '複製後，換到別頁選同一個區塊，按「貼上」就套用一樣的位置、大小、字級';
  const sub = $q('selSub');
  if (sub) sub.textContent = [inf.visible === false ? '（現在畫面上看不到）' : '', inf.count > 1 ? '同名的有 ' + inf.count + ' 個，一起調整' : ''].filter(Boolean).join('　');
  const ta = box.querySelector('[data-text]');
  if (ta && t) { if (document.activeElement !== ta) ta.value = t.value || t.original || ''; /* 沒改過＝先填原本的字，直接在上面改 */ ta.placeholder = t.original || ''; $q('textOrig').textContent = '預設：' + (t.original || '（空白）'); }
  if (inf.gearText) fillGearText(box, inf.gearText);
  if (sk) {
    const node = savedNode(sk.member, sk.id) || sk.node;
    fillSkillSay(box.querySelector('[data-psk-say]'), sk.member, sk.id);
    box.querySelectorAll('[data-psk]').forEach(el => { if (document.activeElement !== el) el.value = node[el.dataset.psk] != null ? node[el.dataset.psk] : ''; });
    const auto = node.active && typeof guideActiveTexts === 'function' ? guideActiveTexts(node.active) : null;   // 跟左邊「技能內容」同一套：空白時自動產生的字
    const eff = box.querySelector('[data-psk="effect"]'); if (eff) eff.placeholder = (auto ? auto.effect : modsText(node.mods)) || '（沒有數值效果）';
    const nt = box.querySelector('[data-psk="note"]'); if (nt) nt.placeholder = auto ? auto.note : '';
  }
}
// 左邊「技能內容」改了字：右邊選著的如果是同一格技能，欄位也跟著更新（反過來右邊改，左邊也會更新）
function syncRightSkill() { const s = (info[selKey] || {}).skill; if (s && s.member === skillMember && s.id === skillNode) renderProps(false); }
// ---- 裝備頁下方的「裝備說明」「裝備數值」：選到那兩塊時，右邊直接改現在顯示的那一件 ----
// 隊員裝備：說明＝裝備清單裡的說明；數值＝實際改的數值（mods），顯示的文字照數值自動產生 → 背包、商店、戰鬥的數值都一起變
// 外觀裝備：說明、數值都是文字（不影響戰鬥），存在 data/squad-layout.js 的 texts（lookDesc:／lookStat:）
function gearTextHtml(g) {
  if (g.kind === 'gear') {
    const item = state.gear.find(x => x.id === g.id); if (!item) return '';
    return '<div class="sec"><div class="sec-head">裝備內容（' + esc(item.name || item.id) + '）</div>' +
      '<label class="field">裝備說明<textarea data-gt="desc" rows="3"></textarea></label>' +
      '<div class="field">裝備數值（實際改的數值；顯示的文字照這裡自動產生）' + modsHtml(item.mods, 'gt') + '</div>' +
      '<div class="orig" id="gtPreview"></div><div class="orig">跟左邊「裝備清單」改的是同一份；背包、商店的說明和戰鬥中的數值都會一起變。</div></div>';
  }
  return '<div class="sec"><div class="sec-head">外觀內容（' + esc(g.name || g.id) + '）<span class="sp"></span><button type="button" class="small" data-gt-reset>↺ 恢復預設</button></div>' +
    '<label class="field">裝備說明<textarea data-gt="lookDesc" rows="2"></textarea></label>' +
    '<label class="field">裝備數值（文字；外觀裝備不影響戰鬥）<textarea data-gt="lookStat" rows="2"></textarea></label>' +
    '<div class="orig">只改這一件外觀（每件分開）</div></div>';
}
function fillGearText(box, g) {
  if (g.kind === 'gear') {
    const item = state.gear.find(x => x.id === g.id); if (!item) return;
    const d = box.querySelector('[data-gt="desc"]'); if (d && document.activeElement !== d) d.value = item.desc || '';
    const pv = $q('gtPreview'); if (pv) pv.textContent = '顯示成：' + ((item.effect || modsText(item.mods)) || '（沒有數值效果）');
    return;
  }
  for (const [f, k] of [['lookDesc', 'desc'], ['lookStat', 'stat']]) { const el = box.querySelector('[data-gt="' + f + '"]'); if (el && document.activeElement !== el) el.value = state.layout.texts[f + ':' + g.id] || g[k] || ''; }
}
// ---- 複製／貼上數值：把一個區塊的位置、大小、字級、對齊記下來，貼到另一個區塊（例如別格技能的同一段字）----
// 記在瀏覽器裡（重新整理也還在）；貼上可以按 Ctrl+Z 回來
const CLIP_KEYS = ['x', 'y', 'w', 'h', 'size', 'font', 'align'];
const clipText = v => ['X ' + (v.x || 0), 'Y ' + (v.y || 0), v.w ? '寬 ' + v.w : '', v.h ? '高 ' + v.h : '', v.size ? '大小 ' + v.size : '', v.font ? '字級 ' + v.font : '', v.align ? ALIGN_NAMES[v.align] : ''].filter(Boolean).join('、');
function copyLayout() {
  const o = elOf(selKey), v = {}; for (const k of CLIP_KEYS) if (o[k]) v[k] = o[k];
  layoutClip = { from: labelOf(selKey), v };
  try { localStorage.setItem(CLIP_STORE, JSON.stringify(layoutClip)); } catch (_) {}
  renderProps(false); const p = $q('pasteLayout'); if (p) p.disabled = false;
  setStatus('已複製「' + layoutClip.from + '」的數值');
}
function pasteLayout() {
  if (!layoutClip) return;
  remember(); const v = layoutClip.v;
  setEl(selKey, { x: v.x || 0, y: v.y || 0, w: v.w || 0, h: v.h || 0, size: v.size || 0, font: v.font || 0, align: v.align || '' });
  setStatus('已把「' + layoutClip.from + '」的數值貼到「' + labelOf(selKey) + '」（還沒存到專案）');
}
// 右邊直接改技能說明的字（名稱、描述、效果）：改的是畫面上那一格，左邊「技能內容」也一起換到那一格
const SKILL_TEXT_KEY = /^text\.(skillName|skillDesc|skillEffect2?|skillNote|lockDesc)(@|$)/;   // @隊員/技能格＝只套用在那一格的位置、大小
// 數字欄是空白（＝原本的大小）時按上下小箭頭：先填入原本的數字，再從它開始加減（不是從 0 開始）
function prefillDefault(e) {
  const el = e.target;
  if (!el.matches || !el.matches('input[type=number][data-f]') || el.value !== '') return;
  const m = /(-?\d+(?:\.\d+)?)/.exec(el.placeholder || ''); if (m) el.value = m[1];
}
$q('props').addEventListener('pointerdown', prefillDefault, true);
$q('props').addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') prefillDefault(e); }, true);
$q('props').addEventListener('input', e => {
  if (!selKey) return;
  const gt = (info[selKey] || {}).gearText;
  if (gt && (e.target.dataset.gt || e.target.matches('[data-gt-mod]'))) {   // 裝備說明／裝備數值
    if (gt.kind === 'gear') {
      const item = state.gear.find(x => x.id === gt.id); if (!item) return;
      remember('gt:' + gt.id + (e.target.dataset.gt || 'mod'));
      if (e.target.dataset.gt === 'desc') item.desc = e.target.value;
      else { item.mods = readMods(e.target.closest('.mods'), 'gt'); item.effect = ''; }   // 改了數值：顯示的文字一律照數值自動產生，才不會跟實際對不上
    } else {
      const k = e.target.dataset.gt + ':' + gt.id, def = gt[e.target.dataset.gt === 'lookDesc' ? 'desc' : 'stat']; remember('gt:' + k);
      if (e.target.value && e.target.value !== def) state.layout.texts[k] = e.target.value; else delete state.layout.texts[k];
    }
    saveDraft(); sendState(); if (leftTab === 'gear') renderLeft(); fillGearText($q('props'), gt); return;
  }
  if (e.target.matches('[data-text]')) { const t = (info[selKey] || {}).text; if (t) { remember('text:' + selKey); setText(t, e.target.value); } return; }
  if (e.target.hasAttribute('data-psk-say')) {
    const s = (info[selKey] || {}).skill; if (!s) return;
    const moved = skillMember !== s.member || skillNode !== s.id;
    skillMember = s.member; skillNode = s.id;
    updateSkill(nd => setSkillSay(nd, e.target.value), 'sksay:' + skillMember + skillNode);
    if (leftTab === 'skills') { if (moved) renderLeft(); else fillContentFields(); }
    return;
  }
  if (e.target.dataset.psk) {
    const s = (info[selKey] || {}).skill, f = e.target.dataset.psk; if (!s) return;
    const moved = skillMember !== s.member || skillNode !== s.id;
    skillMember = s.member; skillNode = s.id;
    updateSkill(nd => { nd[f] = e.target.value; }, 'sk:' + skillMember + skillNode + f);
    if (leftTab === 'skills') { if (moved) renderLeft(); else fillContentFields(); }
    return;
  }
  const f = e.target.dataset.f; if (!f) return;
  remember('field:' + selKey + ':' + f);
  const val = e.target.value === '' ? 0 : +e.target.value;
  setEl(selKey, { [f]: f === 'x' || f === 'y' ? val : Math.max(0, val) });
});
$q('props').addEventListener('click', e => {
  if (!selKey) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'goSkill') { const s = info[selKey].skill; skillMember = s.member; skillNode = s.id; leftTab = 'skills'; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'skills')); renderLeft(); return; }
  if (b.id === 'copyLayout') { copyLayout(); return; }
  if (b.id === 'pasteLayout') { pasteLayout(); return; }
  if (b.dataset.move) { nudge(b.dataset.move, e.shiftKey); return; }
  const gt = (info[selKey] || {}).gearText;
  if (gt && (b.matches('[data-gt-mod-add], [data-gt-mod-del]') || b.hasAttribute('data-gt-reset'))) {
    remember();
    if (b.hasAttribute('data-gt-reset')) { delete state.layout.texts['lookDesc:' + gt.id]; delete state.layout.texts['lookStat:' + gt.id]; }
    else {
      const item = state.gear.find(x => x.id === gt.id); if (!item) return;
      if (b.matches('[data-gt-mod-add]')) item.mods = (item.mods || []).concat([{ path: 'dmg', mul: 1.05 }]); else item.mods.splice(Number(b.closest('.mod').dataset.mod), 1);
      item.effect = '';
    }
    saveDraft(); sendState(); if (leftTab === 'gear') renderLeft(); renderProps(); return;
  }   // ←↑↓→ 微調位置（跟方向鍵一樣）
  if (b.dataset.center || b.dataset.align || b.dataset.reset || b.id === 'resetOne') remember();
  if (b.dataset.center) { toGame({ type: 'center', key: selKey, axis: b.dataset.center }); return; }
  if (b.dataset.align) { const o = elOf(selKey); setEl(selKey, { align: o.align === b.dataset.align ? '' : b.dataset.align }); return; }
  const r = b.dataset.reset, bs = baseKeyOf(selKey) ? state.layout.elements[baseKeyOf(selKey)] || {} : {};   // 每格各自的：恢復成大家共用的那一份
  if (r === 'pos') setEl(selKey, { x: bs.x || 0, y: bs.y || 0 });
  else if (r === 'size') setEl(selKey, { w: bs.w || 0, h: bs.h || 0, size: bs.size || 0 });
  else if (r === 'font') setEl(selKey, { font: bs.font || 0, align: bs.align || '' });
  else if (r === 'text') { const t = (info[selKey] || {}).text; if (t) { setText(t, ''); renderProps(false); } }
  else if (r === 'skill') {   // 這格技能整格恢復預設（跟左邊「技能內容」的恢復預設一樣）
    const s = (info[selKey] || {}).skill, m = s && state.skills.members[s.member]; if (!m || !m[s.id]) return;
    delete m[s.id]; if (!Object.keys(m).length) delete state.skills.members[s.member];
    saveDraft(); sendState(); if (leftTab === 'skills') renderLeft(); setStatus('這格技能恢復預設（還沒存到專案）');
  }
  else if (b.id === 'resetOne') {
    delete state.layout.elements[selKey];
    const t = (info[selKey] || {}).text; if (t) setText(t, '');
    saveDraft(); sendState(); renderLeft(); renderProps();
    setStatus('「' + labelOf(selKey) + '」恢復預設（還沒存到專案）');
  }
});
$q('resetAll').addEventListener('click', () => {
  if (!confirm('確定把版面（位置、大小、介面文字）全部恢復預設？技能內容、裝備清單不會動。（可以按 Ctrl+Z 回來）')) return;
  remember(); state.layout = { elements: {}, texts: {} };
  saveDraft(); sendState(); renderLeft(); renderProps(); setStatus('版面全部恢復預設（還沒存到專案）');
});
function select(key) { selKey = key; if (leftTab === 'parts') renderLeft(); renderProps(); toGame({ type: 'select', key }); }

// ---- 中間：遊戲畫面（iframe）----
const frame = $q('game'), stageWrap = $q('stageWrap');
const GAME_W = 960, GAME_H = 700;   // iframe 用固定大小（T-Pad 剛好是最大的 888 寬），再縮放到剛好貼合框框寬度
function fitFrame() {
  const s = stageWrap.clientWidth / GAME_W;   // 框框比較寬時也會放大，T-Pad 看得比較清楚
  frame.style.width = GAME_W + 'px'; frame.style.height = GAME_H + 'px'; frame.style.transform = 'scale(' + s + ')';
  stageWrap.style.height = Math.round(GAME_H * s) + 'px';
}
window.addEventListener('resize', fitFrame); fitFrame();
if (window.ResizeObserver) new ResizeObserver(fitFrame).observe(stageWrap);   // 框框寬度一變（例如右邊出現捲軸）就重算，才不會被切到
// 跟遊戲畫面溝通一律用訊息（postMessage）：直接雙擊 HTML 打開時，瀏覽器不准這邊直接碰 iframe 裡面
const toGame = m => { try { frame.contentWindow.postMessage(Object.assign({ src: 'squadedit-editor' }, m), '*'); } catch (_) {} };
function sendState() { toGame({ type: 'state', layout: state.layout, skills: state.skills, gear: state.gear }); }
let gameReady = false;
setInterval(() => { if (!gameReady) toGame({ type: 'ping' }); }, 700);
frame.addEventListener('load', () => { gameReady = false; toGame({ type: 'ping' }); });
window.addEventListener('message', e => {
  const m = e.data; if (!m || m.src !== 'squadedit-game' || e.source !== frame.contentWindow) return;
  if (m.type === 'ready') { if (!gameReady) { gameReady = true; toGame({ type: 'setup' }); } }
  else if (m.type === 'opened') { sendState(); toGame({ type: 'mode', play }); if (selKey) toGame({ type: 'select', key: selKey }); }
  else if (m.type === 'parts') { parts = m.list || []; members = m.members || members; nodes = m.nodes || nodes; renderLeft(); }
  else if (m.type === 'pick') { if (m.key !== selKey) { selKey = m.key; if (leftTab === 'parts') renderLeft(); renderProps(); } }
  else if (m.type === 'info') {
    info[m.key] = m;
    if (m.skill && m.key === selKey && (m.skill.member !== skillMember || m.skill.id !== skillNode)) {   // 預覽點到技能：左邊「技能內容」也換到同一位隊員、同一格（兩邊改的是同一份）
      skillMember = m.skill.member; skillNode = m.skill.id; if (leftTab === 'skills') renderLeft();
    }
    if (m.part && !parts.some(p => p.key === m.key)) parts.push(m.part);   // 每格技能各自的（@）不在清單裡：記下名字，右邊才顯示得出來
    if (m.skill && leftTab === 'skills' && m.skill.member === skillMember && m.skill.id === skillNode && !savedNode(skillMember, skillNode)) renderLeft();
    if (m.key === selKey) renderProps(false);
  }
  else if (m.type === 'move') setEl(m.key, { x: m.x, y: m.y }, false);   // 拖曳中（遊戲那邊已經先動了）
  else if (m.type === 'resize') setEl(m.key, m.size ? { size: m.size } : { w: m.w, h: m.h }, false);
  else if (m.type === 'dragstart') remember();
  else if (m.type === 'moved') setStatus('調整了「' + labelOf(m.key) + '」（還沒存到專案）');
  else if (m.type === 'arrow') nudge(m.key, m.shift);
  else if (m.type === 'undo') undo();
  else if (m.type === 'redo') redo();
  else if (m.type === 'save') sqSave.save(false);
});
document.querySelector('.modes').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b) return;
  play = b.dataset.mode === 'play';
  document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b));
  $q('modeHint').textContent = play ? '照遊戲裡的方式點：學技能、換裝備都可以試（不會存檔）；要調整請切回編輯模式' : '點一下選取、拖曳移動；點隊員、技能、裝備格會順便換畫面';
  toGame({ type: 'mode', play });
});
function nudge(key, shift) {   // 方向鍵微調（Shift＝10px）
  if (!selKey) return;
  const n = shift ? 10 : 1, o = elOf(selKey);
  remember('nudge:' + selKey);
  setEl(selKey, { x: (o.x || 0) + (key === 'ArrowLeft' ? -n : key === 'ArrowRight' ? n : 0), y: (o.y || 0) + (key === 'ArrowUp' ? -n : key === 'ArrowDown' ? n : 0) });
}
document.addEventListener('keydown', e => {
  if (!selKey || play || !e.key.startsWith('Arrow') || (e.target && e.target.closest && e.target.closest('input, textarea, select'))) return;
  e.preventDefault(); nudge(e.key, e.shiftKey);
});

// ---- 存檔 ----
function layoutText() {
  return '/* ===== T-Pad「Y102隊員」頁的版面（由「🧑‍🚀 Y102隊員裝備／技能編輯器」匯出，整段覆蓋即可）=====\n' +
    '   elements：每個可以調整的區域／圖片／文字 → { x, y：位移（像素）, w, h：寬高（像素）, size：圖片大小（寬，高度照比例）, font：字級, align：文字對齊 }\n' +
    '   texts：改過的介面文字（標題、按鈕…）\n' +
    '   沒寫在這裡的就照原本的樣子。套用的程式在 js/squad-page.js。 */\n' +
    'const SQUAD_LAYOUT = ' + JSON.stringify({ elements: state.layout.elements, texts: state.layout.texts }, null, 2) + ';\n';
}
function skillsText() {
  return '/* ===== Y102隊員技能樹的內容（由「🧑‍🚀 Y102隊員裝備／技能編輯器」匯出，整段覆蓋即可）=====\n' +
    '   members：隊員 id → 技能格 id → { name：名稱, desc：技能描述, effect：技能效果（顯示的數值文字）, effect2：技能效果 2（第二段亮綠色字）, note：補充說明（顯示在效果下面）, icon：圖示（emoji 或圖片路徑）, cost：要花幾個異質碎片, mods：實際改的數值, active：嚮導會自己發動的技能（數字說明見 data/guide-skills.js）, say：嚮導發動時喊的台詞（好幾句就隨機挑一句） }\n' +
    '   技能格 id：trait-1（普通技能 Lv1＝原本的特性）、trait-2（Lv2）、a-1／a-2（A 系列－生存）、core-1～3（核心技能）、ult（終極核心大招）、b-1／b-2（B 系列－攻擊）、aux-1／aux-2（輔助技能）\n' +
    '   mods：{ path: 數值名稱, mul: 乘多少 } 或 { path, add: 加多少 }（數值名稱見 js/skills.js 開頭）\n' +
    '   這裡沒寫的隊員／格子，會從 data/skills.js（舊版技能資料）自動換算。 */\n' +
    'const SQUAD_SKILLS = ' + JSON.stringify({ members: state.skills.members }, null, 2) + ';\n';
}
function gearText() { return squadGearFileText(state.gear); }   // js/squad-gear.js（開發工坊編輯器也用同一段）
const sqSave = ProjectSave.attach({ after: [], files: [
  { path: 'data/squad-layout.js', label: 'Y102隊員頁版面', text: layoutText },
  { path: 'data/squad-skills.js', label: '技能內容', text: skillsText },
  { path: 'data/squad-gear.js', label: '隊員裝備', text: gearText },
], status: (m, err) => setStatus(m, err) });
$q('saveBtn').addEventListener('click', e => sqSave.save(e.shiftKey));
$q('downloadBtn').addEventListener('click', () => {
  for (const [name, text] of [['squad-layout.js', layoutText()], ['squad-skills.js', skillsText()], ['squad-gear.js', gearText()]]) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); a.download = name; a.click();
  }
  setStatus('已下載三個檔案，請覆蓋到 data/ 資料夾');
});

renderLeft(); renderProps(); renderUndo();
