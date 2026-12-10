/* ===== 🏅 獎勵編輯器裡的「📋 應變中心支線」=====
   編輯 data/quests.js（SIDE_QUEST_RULES、SIDE_QUESTS），遊戲的 js/quests.js 照這份派發、算進度、發獎勵。
   ・清單順序＝派發順序；「開放條件」那一區控制了才會派
   ・台詞一行一句：派發時、完成回報時通訊員說的話；{call}＝稱呼溫特（「隊長，」）、{name}＝任務名稱、{count}＝目標數量
   改動會自動暫存在這台瀏覽器（跟專案檔自動合併，js/draft-sync.js），按「💾 存到專案」或「下載 quests.js」才會寫進 data/quests.js。
   必須在 js/reward-editor.js 後面載入（借用它的 $、setStatus）。 */
const QUEST_EDIT_KEY = 'tudrc_quest_editor_v1';   // 注意：不是遊戲存檔的 tudrc_quests_v1
const FILE_QUESTS = {
  rules: typeof SIDE_QUEST_RULES !== 'undefined' ? SIDE_QUEST_RULES : { maxActive: 3 },
  issuers: typeof SIDE_QUEST_ISSUERS !== 'undefined' ? SIDE_QUEST_ISSUERS : { '應變中心': { icon: '📋', color: '#8fd3ff' } },
  quests: typeof SIDE_QUESTS !== 'undefined' ? SIDE_QUESTS : [],
};
const QUEST_GOALS = [
  { type: 'kill', label: '打倒怪物' },
  { type: 'openCap', label: '打開順順宮帽' },
  { type: 'breakOre', label: '破壞異質礦' },
  { type: 'breakCore', label: '打碎異質核心' },
  { type: 'winWith', label: '帶隊員出擊並打贏' },
  { type: 'winWithout', label: '不帶某位隊員打贏' },
  { type: 'winAt', label: '在指定區域打贏' },
  { type: 'noDown', label: '整場沒有隊員倒下並打贏' },
  { type: 'deliver', label: '繳交物品（回報時從背包扣）' },
];
const QE_MEMBER_GOALS = ['winWith', 'winWithout'];   // 這幾種要選隊員
const qeMonsters = () => (typeof MONSTERS_DEFAULT !== 'undefined' ? MONSTERS_DEFAULT : []).filter(m => m && m.id);
const qeMembers = () => Object.values(typeof CHARACTERS !== 'undefined' ? CHARACTERS : {}).filter(c => c && (c.kind === 'sentinel' || c.kind === 'guide' || c.id === 'ball'));   // 球球（搜救犬）也能編進隊伍
const qeItems = () => [...(typeof SUPPLIES !== 'undefined' ? SUPPLIES : []), ...(typeof ITEMS !== 'undefined' ? ITEMS : [])].filter(i => i && i.id);
const qeZones = () => typeof MISSIONS !== 'undefined' ? MISSIONS : [];
const qeNum = (v, min = 0) => Math.max(min, Math.floor(Number(v) || 0));

// 整理成存檔的樣子（欄位順序固定、數字是整數、台詞去掉空行）
function cleanQuest(q) {
  const g = q.goal || {}, r = q.reward || {};
  const goal = { type: QUEST_GOALS.some(x => x.type === g.type) ? g.type : 'kill' };
  if (goal.type === 'kill' && g.monster) goal.monster = String(g.monster);
  if (QE_MEMBER_GOALS.includes(goal.type) && g.member) goal.member = String(g.member);
  if (goal.type === 'winAt' && g.mission) goal.mission = String(g.mission);
  if (goal.type === 'deliver') goal.item = String(g.item || (qeItems()[0] || {}).id || '');
  goal.count = qeNum(g.count, 1); goal.text = String(g.text ?? '');
  const items = {};
  for (const [id, n] of Object.entries(r.items || {})) if (id && qeNum(n) > 0) items[id] = qeNum(n);
  const lines = v => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(s => String(s).trim()).filter(Boolean);
  return { id: String(q.id || '').trim(), name: String(q.name ?? ''), from: String(q.from ?? '應變中心'), after: String(q.after ?? ''),
    brief: lines(q.brief), done: lines(q.done), goal, reward: { money: qeNum(r.money), crystals: qeNum(r.crystals), items } };
}
function cleanQuestData(d) {
  const src = d && typeof d === 'object' ? d : {};
  const issuers = {};
  for (const [name, v] of Object.entries(src.issuers && typeof src.issuers === 'object' ? src.issuers : FILE_QUESTS.issuers)) {
    const n = String(name).trim(); if (!n) continue;
    issuers[n] = { icon: String((v && v.icon) || '📋'), color: /^#[0-9a-f]{6}$/i.test(v && v.color) ? v.color.toLowerCase() : '#8fd3ff' };
  }
  return { rules: { maxActive: qeNum(src.rules && src.rules.maxActive, 1) || 3 }, issuers, quests: (Array.isArray(src.quests) ? src.quests : []).map(cleanQuest) };
}
let qdata = cleanQuestData((typeof DraftSync !== 'undefined' && DraftSync.load(QUEST_EDIT_KEY, FILE_QUESTS, { label: '支線' })) || FILE_QUESTS);
let qeOpen = null;   // 正在展開的那一個（id）

function qeSave() {
  qdata = cleanQuestData(qdata);
  try { localStorage.setItem(QUEST_EDIT_KEY, JSON.stringify(qdata)); setStatus('已自動暫存在這台瀏覽器；記得按「💾 存到專案」。'); }
  catch (_) { setStatus('暫存失敗：瀏覽器暫存空間不足。', true); }
}
// 問題清單：id 重複、空白（遊戲會壞掉或進度對不上）
function questProblems() {
  const seen = new Map(), out = [];
  qdata.quests.forEach((q, i) => {
    if (!q.id) out.push('第 ' + (i + 1) + ' 個沒有英文代號');
    else if (!/^[a-z0-9_-]+$/i.test(q.id)) out.push('「' + q.id + '」代號只能用英文、數字、- 和 _');
    else if (seen.has(q.id)) out.push('代號「' + q.id + '」重複了');
    seen.set(q.id, true);
    if (!q.name.trim()) out.push('第 ' + (i + 1) + ' 個沒有名稱');
    if (q.goal.type === 'deliver' && !qeItems().some(it => it.id === q.goal.item)) out.push('「' + (q.name || q.id) + '」要繳交的物品不存在');
    if (q.goal.type === 'winAt' && !q.goal.mission) out.push('「' + (q.name || q.id) + '」沒有選在哪一區打贏');
  });
  return out;
}
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const opt = (value, label, cur) => '<option value="' + esc(value) + '"' + (String(cur) === String(value) ? ' selected' : '') + '>' + esc(label) + '</option>';
const goalSummary = q => {
  const g = q.goal, label = (QUEST_GOALS.find(x => x.type === g.type) || {}).label || g.type;
  const who = g.type === 'kill' ? ((qeMonsters().find(m => m.id === g.monster) || {}).name || (g.monster ? g.monster : '任何怪物'))
    : QE_MEMBER_GOALS.includes(g.type) ? ((typeof CHARACTERS !== 'undefined' && CHARACTERS[g.member] || {}).name || (g.member ? g.member : '任何隊員'))
    : g.type === 'winAt' ? ((qeZones().find(z => z.id === g.mission) || {}).name || g.mission || '未選區域')
    : g.type === 'deliver' ? ((qeItems().find(it => it.id === g.item) || {}).name || g.item) : '';
  return label + (who ? '・' + who : '') + ' ×' + g.count;
};
const afterLabel = id => { if (!id) return '一開始'; const m = qeZones().find(z => z.id === id); return '控制「' + (m ? m.name : id) + '」後'; };

function renderQuests() {
  $('questMax').value = qdata.rules.maxActive;
  renderIssuers();
  const probs = questProblems();
  $('questProblems').innerHTML = probs.length ? '⚠ ' + probs.map(esc).join('<br>⚠ ') : '';
  const box = $('questList');
  box.innerHTML = qdata.quests.map((q, i) => {
    const open = qeOpen === q.id;
    const head = '<div class="q-head" data-i="' + i + '"><span class="q-no">' + (i + 1) + '</span><b>' + issuerBadge(q.from) + ' ' + esc(q.name || '（未命名）') + '</b>' +
      '<small>' + esc(q.from) + '・' + esc(afterLabel(q.after)) + '・' + esc(goalSummary(q)) + '</small>' +
      '<span class="q-tools"><button type="button" data-act="up" title="往前（早一點派）">↑</button><button type="button" data-act="down" title="往後（晚一點派）">↓</button>' +
      '<button type="button" data-act="toggle">' + (open ? '收起' : '編輯') + '</button></span></div>';
    if (!open) return '<div class="q-card">' + head + '</div>';
    const g = q.goal;
    const items = Object.entries(q.reward.items).map(([id, n]) => '<span class="q-item"><select data-item="' + esc(id) + '">' + qeItems().map(it => opt(it.id, it.name, id)).join('') + '</select>' +
      '<input type="number" min="1" data-item-n="' + esc(id) + '" value="' + n + '"><button type="button" data-act="item-del" data-id="' + esc(id) + '" title="拿掉">✕</button></span>').join('');
    return '<div class="q-card open">' + head + '<div class="q-body" data-i="' + i + '">' +
      '<label>名稱<input data-f="name" value="' + esc(q.name) + '"></label>' +
      '<label>英文代號 <small>改了舊進度會不見</small><input data-f="id" value="' + esc(q.id) + '"></label>' +
      '<label>派發單位 <small>可以選或打新的</small><input data-f="from" list="questIssuerNames" value="' + esc(q.from) + '"></label>' +
      '<label>開放條件<select data-f="after">' + opt('', '一開始就會派', q.after) + qeZones().map(z => opt(z.id, '控制「' + z.name + '」後', q.after)).join('') + '</select></label>' +
      '<label>目標<select data-f="goal.type">' + QUEST_GOALS.map(x => opt(x.type, x.label, g.type)).join('') + '</select></label>' +
      (g.type === 'kill' ? '<label>哪種怪物<select data-f="goal.monster">' + opt('', '任何怪物', g.monster || '') + qeMonsters().map(m => opt(m.id, m.name + '（' + m.id + '）', g.monster || '')).join('') + '</select></label>' : '') +
      (QE_MEMBER_GOALS.includes(g.type) ? '<label>' + (g.type === 'winWith' ? '帶哪位隊員' : '不能帶哪位隊員') + '<select data-f="goal.member">' + opt('', '不限（打贏就算）', g.member || '') + qeMembers().map(c => opt(c.id, c.name, g.member || '')).join('') + '</select></label>' : '') +
      (g.type === 'winAt' ? '<label>在哪一區<select data-f="goal.mission">' + opt('', '（請選）', g.mission || '') + qeZones().filter(z => z.map).map(z => opt(z.id, z.name, g.mission || '')).join('') + '</select></label>' : '') +
      (g.type === 'deliver' ? '<label>繳交什麼<select data-f="goal.item">' + qeItems().map(it => opt(it.id, it.name, g.item || '')).join('') + '</select></label>' : '') +
      '<label>數量<input type="number" min="1" data-f="goal.count" value="' + g.count + '"></label>' +
      '<label class="wide">目標文字 <small>清單上顯示</small><input data-f="goal.text" value="' + esc(g.text) + '"></label>' +
      '<label>經費 $<input type="number" min="0" step="100" data-f="reward.money" value="' + q.reward.money + '"></label>' +
      '<label>異質碎片<input type="number" min="0" step="5" data-f="reward.crystals" value="' + q.reward.crystals + '"></label>' +
      '<div class="wide q-items"><span>物品獎勵</span>' + items + '<button type="button" data-act="item-add">＋ 加物品</button></div>' +
      '<label class="wide">派發台詞 <small>一行一句；沒寫就用預設的一句</small><textarea rows="2" data-f="brief">' + esc(q.brief.join('\n')) + '</textarea></label>' +
      '<label class="wide">完成回報台詞 <small>一行一句；沒寫就用預設的一句（會說出獎勵）</small><textarea rows="2" data-f="done">' + esc(q.done.join('\n')) + '</textarea></label>' +
      '<div class="wide q-foot"><button type="button" data-act="del" class="danger">刪掉這個支線</button></div>' +
      '</div></div>';
  }).join('') || '<p class="note">還沒有支線，按下面的「＋ 新增支線」。</p>';
}
function setField(q, path, value) {
  const [a, b] = path.split('.');
  if (b) { q[a] = q[a] || {}; q[a][b] = value; } else q[a] = value;
}
$('questList').addEventListener('change', e => {
  const body = e.target.closest('.q-body'); if (!body) return;
  const q = qdata.quests[+body.dataset.i], el = e.target;
  if (el.dataset.f) {
    const f = el.dataset.f;
    if (f === 'brief' || f === 'done') q[f] = el.value.split('\n');
    else if (el.type === 'number') setField(q, f, qeNum(el.value));
    else setField(q, f, el.value);
    if (f === 'id') qeOpen = el.value.trim();
    if (f === 'goal.type') { delete q.goal.monster; delete q.goal.member; delete q.goal.mission; delete q.goal.item; }
  } else if (el.dataset.item != null) {   // 換物品：保留數量
    const old = el.dataset.item, n = q.reward.items[old] || 1; delete q.reward.items[old]; q.reward.items[el.value] = (q.reward.items[el.value] || 0) + n;
  } else if (el.dataset.itemN != null) q.reward.items[el.dataset.itemN] = qeNum(el.value, 1);
  qeSave(); renderQuests();
});
$('questList').addEventListener('click', e => {
  const btn = e.target.closest('button[data-act]'), head = e.target.closest('.q-head');
  const card = e.target.closest('[data-i]'); if (!card) return;
  const i = +card.dataset.i, q = qdata.quests[i], act = btn ? btn.dataset.act : head ? 'toggle' : null;
  if (!act) return;
  if (act === 'toggle') { qeOpen = qeOpen === q.id ? null : q.id; renderQuests(); return; }
  if (act === 'up' && i > 0) [qdata.quests[i - 1], qdata.quests[i]] = [qdata.quests[i], qdata.quests[i - 1]];
  else if (act === 'down' && i < qdata.quests.length - 1) [qdata.quests[i + 1], qdata.quests[i]] = [qdata.quests[i], qdata.quests[i + 1]];
  else if (act === 'del') { if (!confirm('刪掉支線「' + (q.name || q.id) + '」？')) return; qdata.quests.splice(i, 1); }
  else if (act === 'item-add') { const it = qeItems().find(x => !(x.id in q.reward.items)); if (it) q.reward.items[it.id] = 1; }
  else if (act === 'item-del') delete q.reward.items[btn.dataset.id];
  else return;
  qeSave(); renderQuests();
});
// ---- 派發單位（圖示、顏色）----
const issuerBadge = name => { const s = qdata.issuers[name] || { icon: '📋', color: '#8fd3ff' }; return '<span class="q-badge" style="background:' + s.color + '33;box-shadow:inset 0 0 0 1px ' + s.color + '88">' + esc(s.icon) + '</span>'; };
function renderIssuers() {
  const names = Object.keys(qdata.issuers);
  $('questIssuers').innerHTML = names.map(n => { const s = qdata.issuers[n], used = qdata.quests.filter(q => q.from === n).length;
    return '<div class="q-iss" data-name="' + esc(n) + '">' + issuerBadge(n) + '<input data-k="name" value="' + esc(n) + '"><input data-k="icon" value="' + esc(s.icon) + '" title="圖示（貼一個 emoji）">' +
      '<input data-k="color" type="color" value="' + s.color + '" title="顏色"><small>' + used + ' 個支線</small><button type="button" data-k="del" title="拿掉">✕</button></div>'; }).join('') +
    '<datalist id="questIssuerNames">' + names.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist>';
}
$('questIssuers').addEventListener('change', e => {
  const row = e.target.closest('.q-iss'); if (!row) return;
  const old = row.dataset.name, k = e.target.dataset.k, v = e.target.value.trim();
  if (k === 'name') {   // 改名：用到這個單位的支線一起改
    if (!v || (v !== old && qdata.issuers[v])) { renderQuests(); return; }
    qdata.issuers = Object.fromEntries(Object.entries(qdata.issuers).map(([n, s]) => [n === old ? v : n, s]));
    for (const q of qdata.quests) if (q.from === old) q.from = v;
  } else if (k === 'icon' || k === 'color') qdata.issuers[old][k] = v || (k === 'icon' ? '📋' : '#8fd3ff');
  qeSave(); renderQuests();
});
$('questIssuers').addEventListener('click', e => {
  const b = e.target.closest('button[data-k=del]'); if (!b) return;
  const name = b.closest('.q-iss').dataset.name;
  if (!confirm('拿掉單位「' + name + '」？（用到它的支線會改用📋圖示）')) return;
  delete qdata.issuers[name]; qeSave(); renderQuests();
});
$('questIssuerAdd').onclick = () => { let n = 1; while (qdata.issuers['新單位' + n]) n++; qdata.issuers['新單位' + n] = { icon: '📋', color: '#8fd3ff' }; qeSave(); renderQuests(); };
$('questMax').onchange = () => { qdata.rules.maxActive = qeNum($('questMax').value, 1); qeSave(); renderQuests(); };
$('questAdd').onclick = () => {
  let n = qdata.quests.length + 1; while (qdata.quests.some(q => q.id === 'quest-' + n)) n++;
  const q = cleanQuest({ id: 'quest-' + n, name: '新的支線', from: '應變中心', goal: { type: 'kill', count: 10, text: '打倒怪物' }, reward: { crystals: 20 } });
  qdata.quests.push(q); qeOpen = q.id; qeSave(); renderQuests();
};

// 匯出成 data/quests.js 的內容（遊戲讀這份）
function exportQuestSource() {
  const d = cleanQuestData(qdata), J = v => JSON.stringify(v);
  const head = String.raw`/* 支線任務：應變中心派發的指令（由「🏅 獎勵編輯器」的「📋 應變中心支線」匯出，也可以直接改這裡）
   ・承接：回到應變中心時，有空的欄位，通訊員（艾德林；兵分兩路時是溫特）頭上會有📋、走過來找溫特；對話最後問要不要聽支線，選「聽取指令」才派發。
   ・同時進行中的指令最多 SIDE_QUEST_RULES.maxActive 個；照下面清單的順序派發，after 那一區控制了才會派。
   ・出擊時自動算進度；做完回到應變中心，一樣選「聽取回報」，通訊員報告完成並直接發獎勵（不用再去作戰桌領）。
   ・作戰桌的「支線」分頁、T-Pad 的「任務」App 只能看進度，也可以「退回指令」（退回的排到最後，之後還會再派）。
   ・回憶任務不用寫在這裡：拿到某人的回憶碎片時，作戰桌會自動多出「○○的回憶」（data/items.js 的 MEMORY_KEYS）。

   每個指令的欄位：
   ・id：英文代號（不要重複，改了之後舊進度會不見）
   ・name：任務名稱；from：派發單位（例如「管理局」「研究組」；圖示和顏色在 SIDE_QUEST_ISSUERS）
   ・after：主線哪一區（data/missions.js 的區域 id）控制之後才派；空白＝一開始就會派
   ・brief：派發時通訊員說的話（一行一句，依序說）；done：完成回報時說的話
       台詞裡可以寫 {name}＝任務名稱、{count}＝目標數量；稱呼溫特的地方寫 {call}（艾德林報告時是「隊長，」；溫特報告時自動換成「艾德林，」）
       沒寫台詞就用預設的一句
   ・goal：目標
       { type: 'kill', monster: 'slime', count: 10 }      打倒怪物（monster 是怪物 id，data/monsters.js；不寫＝任何怪物）
       { type: 'openCap', count: 3 }                       打開順順宮帽
       { type: 'breakOre', count: 2 }                      破壞異質礦
       { type: 'breakCore', count: 2 }                     打碎異質核心
       { type: 'winWith', member: 'theonie', count: 1 }    帶某位隊員出擊並打贏（不寫 member＝打贏任何一張戰鬥地圖）
       { type: 'winWithout', member: 'avaren', count: 2 }  不帶某位隊員出擊並打贏
       { type: 'winAt', mission: 'k56', count: 3 }         在某一區（data/missions.js 的區域 id）打贏
       { type: 'noDown', count: 1 }                        整場沒有隊員倒下並打贏
       { type: 'deliver', item: 'sashimi', count: 5 }      繳交物品（帶在身上回應變中心，回報時從背包扣掉）
       text：清單上顯示的目標文字
   ・reward：獎勵 { money: 經費（存進錢包）, crystals: 異質碎片, items: { 物品id: 數量 } }

   SIDE_QUEST_ISSUERS：派發單位的圖示（emoji）和顏色，作戰桌、T-Pad 的支線前面會顯示；沒列到的單位用📋
*/`;
  const list = a => '[' + a.map(J).join(', ') + ']';   // 台詞：句子之間空一格，比較好讀
  const inline = o => '{ ' + Object.entries(o).map(([k, v]) => J(k) + ': ' + J(v)).join(', ') + ' }';
  const quest = q => '  {\n' +
    '    "id": ' + J(q.id) + ', "name": ' + J(q.name) + ', "from": ' + J(q.from) + ', "after": ' + J(q.after) + ',\n' +
    '    "brief": ' + list(q.brief) + ',\n' +
    '    "done": ' + list(q.done) + ',\n' +
    '    "goal": ' + inline(q.goal) + ',\n' +
    '    "reward": { "money": ' + q.reward.money + ', "crystals": ' + q.reward.crystals + ', "items": ' + J(q.reward.items).replace(/^\{(.+)\}$/, '{ $1 }').replace(/":/g, '": ').replace(/,"/g, ', "') + ' }\n' +
    '  }';
  const issuers = '{\n' + Object.entries(d.issuers).map(([n, s]) => '  ' + J(n) + ': ' + inline(s)).join(',\n') + '\n}';
  return [head, 'const SIDE_QUEST_RULES = ' + inline(d.rules) + ';', '', 'const SIDE_QUEST_ISSUERS = ' + issuers + ';', '', 'const SIDE_QUESTS = [', d.quests.map(quest).join(',\n'), '];', ''].join('\n');
}
$('questDownload').onclick = () => {
  const probs = questProblems(); if (probs.length && !confirm('支線有問題：\n' + probs.join('\n') + '\n\n還是要下載嗎？')) return;
  const url = URL.createObjectURL(new Blob([exportQuestSource()], { type: 'text/javascript' })), a = document.createElement('a');
  a.href = url; a.download = 'quests.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 quests.js；放進 data 資料夾覆蓋就會生效。');
};
$('questReload').onclick = () => {
  if (!confirm('丟棄瀏覽器裡還沒存到專案的支線，重新載入 data/quests.js？')) return;
  localStorage.removeItem(QUEST_EDIT_KEY); if (typeof DraftSync !== 'undefined') DraftSync.forget(QUEST_EDIT_KEY);
  qdata = cleanQuestData(FILE_QUESTS); qeOpen = null; renderQuests(); setStatus('已從 data/quests.js 重新載入。');
};
renderQuests();
