/* ===== 📱 群組聊天編輯器（群組聊天編輯器.html）=====
   資料存在 data/tpad-group.js（格式見那個檔案開頭），遊戲程式在 js/favor-reach.js 的 reachPlanGroup、畫面在 js/tpad-messages.js。
   ・上面：群組名稱、出現機率、回來後幾秒開始、每句隔幾秒。
   ・左邊：聊天段落清單；右邊：這一段什麼時候出現、一句一句的台詞（誰說、說什麼，可以調順序）。
   ・編輯自動存在瀏覽器（tudrc_tpad_group_v1），跟專案檔自動合併（js/draft-sync.js）；「💾 存到專案」寫進 data/tpad-group.js。
*/
const GROUP_STORE = 'tudrc_tpad_group_v1';
const GROUP_WHEN = [['any', '平常（出勤回來都可能）'], ['winterDown', '溫特倒下後（這趟溫特倒下才會出現，優先）']];
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function status(msg, err = false) { const el = $('status'); el.textContent = msg; el.classList.toggle('error', !!err); }
// 可以選的人：所有角色（溫特除外，溫特在群組裡只能看）
const people = Object.values(typeof CHARACTERS !== 'undefined' ? CHARACTERS : {}).filter(c => c && c.kind !== 'player' && c.id !== 'winter');
const personName = id => (people.find(p => p.id === id) || {}).name || id;
const personFace = id => { const p = people.find(x => x.id === id); return p && p.sprite ? 'images/character/' + p.sprite + '/' + p.sprite.replace('_', '') + '_0000_Front.png' : ''; };

// ---- 資料 ----
const FILE_GROUP = () => ({ settings: clone(typeof TPAD_GROUP !== 'undefined' ? TPAD_GROUP : {}), chats: clone(typeof TPAD_GROUP_CHATS !== 'undefined' ? TPAD_GROUP_CHATS : []) });
let data = null, sel = null;
function cleanData(d) {
  const s = d.settings || {}, pair = (v, def) => { const a = Array.isArray(v) ? v : def, lo = Math.max(0, Number(a[0]) || 0); return [lo, Math.max(lo, Number(a[1]) || 0)]; };
  const settings = { name: String(s.name || 'Y102小組'), chance: Math.min(1, Math.max(0, Number(s.chance ?? 0.5) || 0)), delay: pair(s.delay, [10, 50]), gap: pair(s.gap, [2, 6]) };
  const chats = (Array.isArray(d.chats) ? d.chats : []).filter(c => c && c.id).map(c => ({ id: String(c.id), when: c.when === 'winterDown' ? 'winterDown' : 'any', lines: (Array.isArray(c.lines) ? c.lines : []).filter(l => Array.isArray(l)).map(l => [String(l[0] || ''), String(l[1] ?? '')]) }));
  return { settings, chats };
}
function loadData(useFile) {
  let d = null;
  if (!useFile) try { d = DraftSync.load(GROUP_STORE, FILE_GROUP(), { label: '群組聊天' }); } catch (_) {}
  data = cleanData(d || FILE_GROUP());
}
function save() { try { localStorage.setItem(GROUP_STORE, JSON.stringify(data)); status('已自動儲存到這台瀏覽器。'); } catch (e) { status('暫存失敗：' + e.message, true); } }
const chatById = id => data.chats.find(c => c.id === id) || null;
const newId = () => { let n = data.chats.length + 1; while (chatById('g' + String(n).padStart(2, '0'))) n++; return 'g' + String(n).padStart(2, '0'); };

// ---- 上方：群組設定（機率用 % 填）----
function renderSettings() {
  const s = data.settings, box = $('settings'); box.replaceChildren();
  const field = (label, value, set, attrs = {}) => {
    const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { value, ...attrs });
    l.append(label, i); i.addEventListener('change', () => { set(i); data = cleanData(data); save(); renderSettings(); }); box.append(l);
  };
  field('群組名稱', s.name, i => { s.name = i.value.trim() || 'Y102小組'; });
  field('出勤回到基地時，有人聊天的機率 %', Math.round(s.chance * 100), i => { s.chance = (Number(i.value) || 0) / 100; }, { type: 'number', min: 0, max: 100, step: 5 });
  field('回來後最快第幾秒開始聊', s.delay[0], i => { s.delay[0] = Number(i.value) || 0; }, { type: 'number', min: 0 });
  field('回來後最慢第幾秒開始聊', s.delay[1], i => { s.delay[1] = Number(i.value) || 0; }, { type: 'number', min: 0 });
  field('每句之間最少隔幾秒', s.gap[0], i => { s.gap[0] = Number(i.value) || 0; }, { type: 'number', min: 0, step: 0.5 });
  field('每句之間最多隔幾秒', s.gap[1], i => { s.gap[1] = Number(i.value) || 0; }, { type: 'number', min: 0, step: 0.5 });
}

// ---- 左邊：段落清單 ----
function renderList() {
  const box = $('chatList');
  box.innerHTML = data.chats.map(c => {
    const first = c.lines.find(l => l[1].trim());
    return '<button type="button" class="item' + (c.id === sel ? ' on' : '') + '" data-id="' + esc(c.id) + '"><b>' + esc(c.id) +
      '<span class="tag' + (c.when === 'winterDown' ? ' down' : '') + '">' + (c.when === 'winterDown' ? '溫特倒下後' : '平常') + '</span></b>' +
      '<small>' + (first ? esc(personName(first[0]) + '：' + first[1]) : '（還沒有台詞）') + '</small><small>' + c.lines.length + ' 句・' + new Set(c.lines.map(l => l[0])).size + ' 人</small></button>';
  }).join('') || '<p class="note">還沒有任何一段。</p>';
  box.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sel = b.dataset.id; renderAll(); });
}

// ---- 右邊：編輯一段 ----
function renderEdit() {
  const c = sel && chatById(sel), box = $('editBox');
  $('editTitle').textContent = c ? '編輯：' + c.id : '編輯';
  if (!c) { box.innerHTML = '<p class="note">左邊選一段，或按「＋ 新增一段」。</p>'; return; }
  const opts = id => people.map(p => '<option value="' + p.id + '"' + (p.id === id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  box.innerHTML =
    '<div class="row"><label class="row">什麼時候出現 <select id="whenSel">' + GROUP_WHEN.map(([v, t]) => '<option value="' + v + '"' + (c.when === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
    '<span style="flex:1"></span><button type="button" class="danger small" id="chatDel">刪除這一段</button></div>' +
    '<p class="note">一句一句照順序傳進群組。台詞裡用全形「｜」隔開，會變成同一個人連傳好幾個對話框。</p>' +
    '<div class="lines">' + c.lines.map((l, i) => {
      const face = personFace(l[0]);
      return '<div class="line"><span class="face">' + (face ? '<img src="' + face + '" alt="">' : '') + '</span><select data-who="' + i + '">' + opts(l[0]) + '</select>' +
        '<input data-text="' + i + '" value="' + esc(l[1]) + '" placeholder="台詞">' +
        '<button type="button" class="small" data-up="' + i + '" title="往上移"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" class="small" data-down="' + i + '" title="往下移"' + (i < c.lines.length - 1 ? '' : ' disabled') + '>↓</button>' +
        '<button type="button" class="small danger" data-del="' + i + '" title="刪掉這句">✕</button></div>';
    }).join('') + '</div>' +
    '<button type="button" id="lineAdd">＋ 加一句</button>';
  $('whenSel').onchange = e => { c.when = e.target.value; save(); renderList(); };
  $('chatDel').onclick = () => { if (!confirm('刪除「' + c.id + '」這一段？')) return; data.chats = data.chats.filter(x => x !== c); sel = null; save(); renderAll(); };
  $('lineAdd').onclick = () => { const last = c.lines[c.lines.length - 1], prev = c.lines[c.lines.length - 2]; c.lines.push([(prev && prev[0]) || (last && last[0]) || (people[0] || {}).id || '', '']); save(); renderAll(); box.querySelector('[data-text="' + (c.lines.length - 1) + '"]').focus(); };
  box.querySelectorAll('[data-who]').forEach(s => s.onchange = () => { c.lines[+s.dataset.who][0] = s.value; save(); renderAll(); });
  box.querySelectorAll('[data-text]').forEach(i => i.oninput = () => { c.lines[+i.dataset.text][1] = i.value; save(); renderList(); });
  const swap = (a, b) => { [c.lines[a], c.lines[b]] = [c.lines[b], c.lines[a]]; save(); renderAll(); };
  box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
  box.querySelectorAll('[data-down]').forEach(b => b.onclick = () => swap(+b.dataset.down, +b.dataset.down + 1));
  box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { c.lines.splice(+b.dataset.del, 1); save(); renderAll(); });
}
function renderAll() { renderList(); renderEdit(); }
$('chatNew').onclick = () => { const c = { id: newId(), when: 'any', lines: [['red', ''], ['eldrin', '']] }; data.chats.push(c); sel = c.id; save(); renderAll(); };

// ---- 匯出 data/tpad-group.js ----
function groupExportText() {
  const d = cleanData(data), s = d.settings;
  const chats = d.chats.map(c => '  { id: ' + JSON.stringify(c.id) + ', when: ' + JSON.stringify(c.when) + ', lines: [\n' +
    c.lines.filter(l => l[0] && l[1].trim()).map(l => '    [' + JSON.stringify(l[0]) + ', ' + JSON.stringify(l[1]) + '],').join('\n') + '\n  ] },').join('\n');
  return `/* ===== T-Pad「訊息」的 Y102小組群組聊天（程式在 js/favor-reach.js 的 reachPlanGroup，畫面在 js/tpad-messages.js）=====
   出勤回到基地時，有 chance 的機率在群組裡來一段聊天，大家一句一句傳進來；溫特只能看。
   ・建議用「📱 群組聊天編輯器」（群組聊天編輯器.html）改，按「💾 存到專案」會整份重寫這個檔案。
   ・每一段：
       id：名字（不重複就好）
       when：什麼時候會出現——'any'＝出勤回來都可能、'winterDown'＝這趟溫特倒下了才會出現（優先挑這種）
       lines：一句一句，每句是 [誰（角色 id）, 台詞]；台詞裡用全形「｜」隔開＝同一個人連傳好幾個對話框
   ・還沒看過的段落優先，全部看過了再重新輪。
*/
const TPAD_GROUP = {
  name: ${JSON.stringify(s.name)},   // 群組名稱
  chance: ${s.chance},   // 出勤回到基地時，群組裡有人聊天的機率（0.5＝50%）
  delay: ${JSON.stringify(s.delay).replace(',', ', ')},   // 回來後第幾秒開始聊（最少、最多）
  gap: ${JSON.stringify(s.gap).replace(',', ', ')},   // 每句之間隔幾秒（最少、最多）
};
const TPAD_GROUP_CHATS = [${chats ? '\n' + chats + '\n' : ''}];
`;
}
$('exportFile').onclick = () => {
  const url = URL.createObjectURL(new Blob([groupExportText()], { type: 'text/javascript' }));
  const a = document.createElement('a'); a.href = url; a.download = 'tpad-group.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  status('已下載 tpad-group.js，放到 data/ 取代舊檔。');
};
$('resetFile').onclick = () => {
  if (!confirm('丟掉瀏覽器裡的編輯，改用 data/tpad-group.js 的內容？')) return;
  try { localStorage.removeItem(GROUP_STORE); } catch (_) {}
  DraftSync.forget(GROUP_STORE); loadData(true); sel = null; renderSettings(); renderAll(); status('已從檔案重新載入。');
};

// ---- 啟動 ----
loadData(false);
sel = (data.chats[0] || {}).id || null;
renderSettings(); renderAll();
