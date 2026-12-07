/* ===== 🏅 獎勵編輯器：BOSS 特別獎金、區域控制獎勵、全區控制獎勵 =====
   每一項都可以填「經費」（錢，$）和「異質碎片」，0＝不給。
   資料存在 data/rewards.js（REWARDS_DATA），遊戲的 js/missions.js 照這份發獎勵：
     ・BOSS：在任務地圖討伐後，回應變中心由通訊員報告並入帳（每次討伐都給）
     ・區域：每次徹底控制（核心全破＋異質體清光）都給，回應變中心由通訊員報告並存進錢包
     ・全區：作戰桌上所有區域都控制了，再多給一次
     ・慶功宴士氣補助：每次辦完整一場慶功宴都有（提早結束就沒有），看全場平均滿意程度分段發經費（js/party.js 讀）
   改動會自動暫存在這台瀏覽器（跟專案檔自動合併，js/draft-sync.js），按「💾 存到專案」或「下載」才會寫進 data/rewards.js。 */
const REWARD_KEY = 'tudrc_rewards_v1';
const FILE_REWARDS = typeof REWARDS_DATA !== 'undefined' ? REWARDS_DATA : { bosses: [], zones: {}, allZones: { money: 0, crystals: 0 } };
const $ = id => document.getElementById(id);
// 戰鬥地圖（data/maps.js 的 BATTLE_MAPS；基地、劇情地圖不算）
const battleMaps = () => (typeof BATTLE_MAPS !== 'undefined' ? BATTLE_MAPS : []).filter(m => m && m.id && !m.safe && !m.story);
const num = v => Math.max(0, Math.floor(Number(v) || 0));
// 慶功宴士氣補助：固定三段（很滿意／普通／不太滿意），檔案裡沒有時用這份當起始值
const PARTY_TIER_NAMES = ['很滿意', '普通', '不太滿意'];
const PARTY_DEFAULT = { tiers: [
  { min: 75, money: 1000, line: '大家的士氣很好，上面撥了一筆士氣補助下來，{money} 元已經存進經費了。' },
  { min: 45, money: 500, line: '上面撥了士氣補助下來，{money} 元已經存進經費了。' },
  { min: 0, money: 200, line: '上面還是撥了一點士氣補助，{money} 元已經存進經費了。' },
] };
// 門檻 0～100；三段照門檻由高到低排（遊戲由上往下找第一個符合的）
function cleanParty(p) {
  const base = (FILE_REWARDS.party && FILE_REWARDS.party.tiers) || PARTY_DEFAULT.tiers, src = (p && Array.isArray(p.tiers)) ? p.tiers : base;
  const tiers = PARTY_TIER_NAMES.map((_, i) => { const t = src[i] || base[i] || PARTY_DEFAULT.tiers[i]; return { min: Math.min(100, num(t.min)), money: num(t.money), line: String(t.line ?? '') }; });
  return { tiers: tiers.sort((a, b) => b.min - a.min) };
}
// 整理成存檔的樣子：每個數字都是 0 以上的整數；區域只留作戰桌上有的、不是 0 的
function cleanRewards(d) {
  const src = d && typeof d === 'object' ? d : {};
  const fileBoss = new Map((FILE_REWARDS.bosses || []).map(b => [b.id, b]));
  const bosses = (FILE_REWARDS.bosses || []).map(b => {   // BOSS 名單、標記照檔案的（程式用）；只有經費、碎片從暫存來
    const mine = (src.bosses || []).find(x => x && x.id === b.id) || b;
    return { id: b.id, name: b.name, flag: b.flag, money: num(mine.money), crystals: num(mine.crystals) };
  });
  for (const x of src.bosses || []) if (x && x.id && !fileBoss.has(x.id) && x.flag) bosses.push({ id: x.id, name: x.name || x.id, flag: x.flag, money: num(x.money), crystals: num(x.crystals) });
  const zones = {};
  for (const [id, r] of Object.entries(src.zones || {})) { const money = num(r && r.money), crystals = num(r && r.crystals); if (money || crystals) zones[id] = { money, crystals }; }
  const a = src.allZones || {};
  // 第一次進入的作戰經費：每張戰鬥地圖都存（沒填過的用地圖規則裡的舊經費當起始值）
  const entryFunds = {};
  for (const m of battleMaps()) { const v = (src.entryFunds || {})[m.id] ?? (FILE_REWARDS.entryFunds || {})[m.id] ?? (m.rules && m.rules.money); entryFunds[m.id] = num(v); }
  const zoneIds = new Set((typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map).map(m => m.id));
  const z = a.zone || a.againZone, zone = typeof z === 'string' && zoneIds.has(z) ? z : 'deep';   // 哪一區有過關獎勵（舊存檔叫 againZone）
  return { bosses, zones, allZones: { money: num(a.money), crystals: num(a.crystals), zone }, entryFunds, party: cleanParty(src.party || FILE_REWARDS.party) };
}
let data = cleanRewards((typeof DraftSync !== 'undefined' && DraftSync.load(REWARD_KEY, FILE_REWARDS, { label: '獎勵' })) || FILE_REWARDS);

function setStatus(text, error = false) { const el = $('status'); el.textContent = text; el.style.color = error ? '#ffb4b4' : '#84ddbd'; }
function save() {
  data = cleanRewards(data);
  try { localStorage.setItem(REWARD_KEY, JSON.stringify(data)); setStatus('已自動暫存在這台瀏覽器；記得按「💾 存到專案」。'); }
  catch (_) { setStatus('暫存失敗：瀏覽器暫存空間不足。', true); }
  renderTotals();
}
// 一列：名稱＋經費＋碎片兩個輸入框
function row(label, sub, get, set, keys = ['money', 'crystals']) {
  const tr = document.createElement('tr');
  const name = document.createElement('td'); name.innerHTML = '<b></b><small></small>'; name.querySelector('b').textContent = label; name.querySelector('small').textContent = sub || '';
  tr.append(name);
  for (const key of keys) {
    const td = document.createElement('td'), inp = document.createElement('input');
    inp.type = 'number'; inp.min = 0; inp.step = key === 'money' ? 500 : 10; inp.value = get()[key] || 0;
    inp.setAttribute('aria-label', label + (key === 'money' ? ' 經費' : ' 異質碎片'));
    inp.onchange = () => { set(key, num(inp.value)); inp.value = num(inp.value); tr.classList.toggle('zero', !(get().money || get().crystals)); save(); };
    td.append(inp); tr.append(td);
  }
  tr.classList.toggle('zero', !(get().money || get().crystals));
  if (keys.length < 2) tr.append(document.createElement('td'));
  return tr;
}
function render() {
  const boss = $('bossRows'); boss.replaceChildren();
  for (const b of data.bosses) boss.append(row(b.name, b.id, () => b, (k, v) => { b[k] = v; }));
  const zone = $('zoneRows'); zone.replaceChildren();
  for (const m of (typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map && m.id !== data.allZones.zone)) {   // 有過關獎勵的那一區不列（只有過關獎勵）
    const get = () => data.zones[m.id] || { money: 0, crystals: 0 };
    zone.append(row(m.name, m.id + (m.metroOnly ? '・搭捷運' : ''), get, (k, v) => { data.zones[m.id] = { ...get(), [k]: v }; }));
  }
  const fund = $('fundRows'); fund.replaceChildren();
  const zoneOf = id => (typeof MISSIONS !== 'undefined' ? MISSIONS : []).find(m => m.map === id);
  for (const m of battleMaps()) {
    const z = zoneOf(m.id);
    fund.append(row(z ? z.name : m.name, z ? '作戰桌：' + z.name + '（' + m.name + '）' : m.name + '（不在作戰桌上）', () => ({ money: data.entryFunds[m.id] || 0 }), (k, v) => { data.entryFunds[m.id] = v; }, ['money']));
  }
  const all = $('allRows'); all.replaceChildren();
  const zoneName = id => ((typeof MISSIONS !== 'undefined' ? MISSIONS : []).find(m => m.id === id) || {}).name || id;
  all.append(row('過關獎勵', '每次打完「' + zoneName(data.allZones.zone) + '」都給', () => data.allZones, (k, v) => { data.allZones[k] = v; }));
  // 哪一區用這個過關獎勵（這一區就沒有一般的區域控制獎勵）
  const sel = $('allAgain'); sel.replaceChildren();
  for (const m of (typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map)) sel.add(new Option(m.name, m.id));
  sel.value = data.allZones.zone;
  sel.onchange = () => { data.allZones.zone = sel.value; save(); render(); };
  renderParty();
  renderTotals();
}
// 慶功宴士氣補助：每段一列（門檻 %、經費 $、艾德林的台詞）
function renderParty() {
  const body = $('partyRows'); body.replaceChildren();
  data.party.tiers.forEach((t, i) => {
    const tr = document.createElement('tr');
    const name = document.createElement('td'); name.innerHTML = '<b></b><small></small>'; name.querySelector('b').textContent = PARTY_TIER_NAMES[i];
    name.querySelector('small').textContent = i === data.party.tiers.length - 1 ? '平均滿意程度低於所有門檻：不發' : '';
    const cell = (inp, label) => { inp.setAttribute('aria-label', PARTY_TIER_NAMES[i] + ' ' + label); const td = document.createElement('td'); td.append(inp); return td; };
    const min = Object.assign(document.createElement('input'), { type: 'number', min: 0, max: 100, step: 5, value: t.min, className: 'pct' });
    const money = Object.assign(document.createElement('input'), { type: 'number', min: 0, step: 100, value: t.money });
    const line = Object.assign(document.createElement('input'), { type: 'text', value: t.line, className: 'line', placeholder: '艾德林在結算說的話，{money}＝金額' });
    min.onchange = () => { t.min = Math.min(100, num(min.value)); save(); renderParty(); };   // 改門檻可能換順序，重畫
    money.onchange = () => { t.money = num(money.value); money.value = t.money; tr.classList.toggle('zero', !t.money); save(); };
    line.onchange = () => { t.line = line.value; save(); };
    tr.append(name, cell(min, '門檻'), cell(money, '經費'), cell(line, '台詞'));
    tr.classList.toggle('zero', !t.money);
    body.append(tr);
  });
}
// 下面的合計：照現在填的數字，全部打完能拿多少（BOSS 各打一次）
function renderTotals() {
  const sum = (list, k) => list.reduce((s, r) => s + num(r[k]), 0);
  const zones = Object.values(data.zones), b = data.bosses, a = [data.allZones];
  const zoneMaps = new Set((typeof MISSIONS !== 'undefined' ? MISSIONS : []).map(m => m.map).filter(Boolean));
  const entry = Object.entries(data.entryFunds).filter(([id]) => zoneMaps.has(id)).reduce((s, [, v]) => s + num(v), 0);
  $('totals').textContent = '合計（作戰桌各區第一次進入＋BOSS 各打一次＋所有區域＋最後一區過關各一次）：經費 $' + (entry + sum(b, 'money') + sum(zones, 'money') + sum(a, 'money')).toLocaleString()
    + '、異質碎片 ' + (sum(b, 'crystals') + sum(zones, 'crystals') + sum(a, 'crystals')).toLocaleString();
}
// 匯出成 data/rewards.js 的內容（遊戲、對話編輯器都讀這份）
function exportSource() {
  const d = cleanRewards(data);
  // 一筆資料排成一行：{ "a": 1, "b": 2 }（只動鍵名旁邊的符號，不會改到台詞裡的字）
  const inline = o => '{ ' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + ' }';
  const lines = ['/* 獎勵設定（由「🏅 獎勵編輯器」匯出）：經費＝錢（$）、碎片＝異質碎片。0＝不給。',
    '   ・bosses：BOSS 特別獎金。在任務地圖討伐後，回應變中心由通訊員報告並入帳（每次討伐都給，重新出擊再打倒可以再領；js/missions.js）',
    '       flag＝怪物身上用來認出這隻 BOSS 的標記（程式用，不要改）；台詞在對話編輯器「報告任務」的 bounty_id（{money}＝經費、{crystals}＝碎片）',
    '   ・zones：區域控制獎勵。每次徹底控制都給（核心全破＋異質體全部清光；只打破核心不給；新手區看完救援劇情那次也算），重新出擊再徹底控制一次可以再領；回應變中心由通訊員報告並存進錢包，台詞在對話編輯器「報告任務」的 zoneReward_區域id',
    '   ・allZones：最後一區的過關獎勵（zone＝哪一區，預設台北車站大廳 deep）。這一區只有這一個獎勵：每次打完都給固定的金額（不乘難度、不用先控制其他區域），由通訊員報告，台詞 zoneReward_all',
    '   ・entryFunds：第一次進入的作戰經費（地圖 id → 經費）。每張戰鬥地圖第一次進去時撥一次（js/maploader.js 讀；沒寫的地圖才用地圖編輯器「規則」裡舊的經費）',
    '   ・party：慶功宴士氣補助。每次辦完整一場都有（提早結束就沒有），看全場平均滿意程度：由上往下找，到 min（%）以上就發 money，艾德林在結算說 line（{money}＝金額）；js/party.js */',
    'const REWARDS_DATA = {',
    '  "bosses": [',
    d.bosses.map(b => '    ' + inline(b)).join(',\n'),
    '  ],',
    '  "zones": ' + JSON.stringify(d.zones, null, 2).replace(/\n/g, '\n  ') + ',',
    '  "entryFunds": ' + JSON.stringify(d.entryFunds, null, 2).replace(/\n/g, '\n  ') + ',',
    '  "allZones": ' + inline(d.allZones) + ',',
    '  "party": { "tiers": [',
    d.party.tiers.map(t => '    ' + inline(t)).join(',\n'),
    '  ] }',
    '};',
    '// 遊戲和對話編輯器讀這個名字（js/missions.js、js/dialogue-editor.js）',
    'const BOSS_BOUNTIES = REWARDS_DATA.bosses;', ''];
  return lines.join('\r\n');
}
$('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([exportSource()], { type: 'text/javascript' })), a = document.createElement('a');
  a.href = url; a.download = 'rewards.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 rewards.js；放進 data 資料夾覆蓋就會生效。');
};
$('reload').onclick = () => {
  if (!confirm('丟棄瀏覽器裡還沒存到專案的獎勵，重新載入 data/rewards.js？')) return;
  localStorage.removeItem(REWARD_KEY); data = cleanRewards(FILE_REWARDS); render(); setStatus('已從 data/rewards.js 重新載入。');
};
render();
