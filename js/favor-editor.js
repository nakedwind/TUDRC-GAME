/* ===== 💗 好感編輯器 =====
   改 data/gifts.js（遊戲的送禮、好感度都讀這一份）：
     ・好感度等級：叫什麼、要幾點、到這一級一起出勤時有什麼加成（加成怎麼算在 js/favor-bonus.js，遊戲和這裡共用）
     ・送禮加幾點、送禮冷卻（同一個人隔多久才能再送）
     ・今日想吃委託：幾個人想吃、好感度加幾倍、給幾個異質碎片
     ・每個角色喜歡／不喜歡什麼
   收禮時說的話不在這裡，在「對話編輯器」的「送禮與委託」。
   改動會自動暫存在這台瀏覽器（跟專案檔自動合併，js/draft-sync.js），按「💾 存到專案」或「下載」才會寫進 data/gifts.js。 */
const FAVOR_EDIT_KEY = 'tudrc_favor_v1';
const $ = id => document.getElementById(id);
const PREF_KINDS = [   // 喜好的幾種名單
  { key: 'love', label: '💖 最愛' }, { key: 'like', label: '😊 喜歡' }, { key: 'dislike', label: '😣 不喜歡' },
  { key: 'refuse', label: '🙅 不收（會退回）' }, { key: 'only', label: '🔒 只收這幾樣零食飲料（空白＝什麼都收）' },
];
const BONUS_COLS = [   // 加成欄位（跟出勤補給同一套：data/supplies.js 的 SORTIE_BUFF_KINDS）
  { key: 'atk', label: '⚔️ 攻擊 +%' }, { key: 'spd', label: '⚡ 攻速 +%' }, { key: 'def', label: '🛡️ 防禦 +%' },
  { key: 'hp', label: '❤️ 生命上限 +%' }, { key: 'calm', label: '🍃 負荷累積 −%（嚮導：疏導量 +%）' },
];

// ---- 檔案裡現在的資料（data/gifts.js）----
const FILE_FAVOR = {
  levels: FAVOR_LEVELS, cooldown: typeof GIFT_COOLDOWN !== 'undefined' ? GIFT_COOLDOWN : 300, points: GIFT_POINTS, request: REQUEST_RULES, prefs: GIFT_PREFS,
  extra: typeof FAVOR_EXTRA_LEVELS !== 'undefined' ? FAVOR_EXTRA_LEVELS : {},
  talkTiers: typeof FAVOR_TALK_TIERS !== 'undefined' ? FAVOR_TALK_TIERS : { talk2: 35, talk3: 75 },
  skillUnlock: typeof FAVOR_SKILL_UNLOCK !== 'undefined' ? FAVOR_SKILL_UNLOCK : { 'aux-1': 50, 'aux-2': 100 },   // 好感度解鎖技能（技能樹右下角兩格）
  reach: typeof FAVOR_REACH !== 'undefined' ? FAVOR_REACH : {},   // 隊員主動找溫特：T-Pad 訊息、跑來打招呼（js/favor-reach.js）
  battle: typeof FAVOR_BATTLE !== 'undefined' ? FAVOR_BATTLE : { revive: 3, calm: 2, zone: 2, full: 3, meal: 2, ballPlay: 2 },   // 戰鬥裡的互動加好感（js/gifts.js 的 battleFavor）
  keySteps: typeof KEY_FAVOR_STEPS !== 'undefined' ? KEY_FAVOR_STEPS : [15, 30, 45, 60, 75],
  keyStepsBy: typeof KEY_FAVOR_STEPS_BY !== 'undefined' ? KEY_FAVOR_STEPS_BY : {},   // 個人門檻（例如艾德林 6 把）
  keyGivers: typeof KEY_GIVERS !== 'undefined' ? KEY_GIVERS : {},
  requestGifts: typeof REQUEST_GIFTS !== 'undefined' ? REQUEST_GIFTS : {},
  giftPool: typeof REQUEST_GIFT_POOL !== 'undefined' ? REQUEST_GIFT_POOL : [],
};
const int = (v, min = 0) => Math.max(min, Math.floor(Number(v) || 0));
const pct = v => Math.max(0, Math.round((Number(v) || 0) * 1000) / 1000);   // 小數（0.05＝5%），最多到 0.1%
const ids = list => Array.isArray(list) ? [...new Set(list.filter(x => typeof x === 'string' && x))] : [];

// 整理成存檔的樣子（數字都合理、名單沒有重複）
function cleanFavor(d) {
  const src = d && typeof d === 'object' ? d : {};
  const cleanLevel = l => {
    const bonus = {};
    for (const c of BONUS_COLS) { const v = pct(l && l.bonus && l.bonus[c.key]); if (v) bonus[c.key] = v; }
    const color = l && /^#[0-9a-f]{6}$/i.test(l.color || '') ? l.color.toLowerCase() : FAVOR_DEFAULT_COLOR;   // 這一級的顏色（遊戲對話框的好感度用）
    return { need: int(l && l.need), name: String((l && l.name) || '').trim() || '未命名', color, bonus };
  };
  let levels = (Array.isArray(src.levels) && src.levels.length ? src.levels : FILE_FAVOR.levels).map(cleanLevel).sort((a, b) => a.need - b.need);
  // 角色專屬等級：角色 id → 多出來的等級（排在共用等級後面）
  const extra = {};
  for (const [id, list] of Object.entries(src.extra || {})) if (Array.isArray(list) && list.length) extra[id] = list.map(cleanLevel).sort((a, b) => a.need - b.need);
  levels[0].need = 0;   // 第一級一定從 0 點開始
  const p = src.points || {}, r = src.request || {};
  const points = { love: int(p.love, -99), like: int(p.like, -99), normal: int(p.normal, -99), dislike: Math.floor(Number(p.dislike) || 0) };
  const request = { min: int(r.min), max: Math.max(int(r.min), int(r.max)), favorMul: Math.max(0, Number(r.favorMul) || 0), crystals: int(r.crystals), giftChance: Math.min(1, Math.max(0, Math.round((Number(r.giftChance ?? 0.5) || 0) * 100) / 100)) };   // giftChance：完成委託給禮物的機率（其他時候給異質碎片）
  const prefs = {};
  for (const [id, pr] of Object.entries(src.prefs || {})) {
    if (!pr || typeof pr !== 'object') continue;
    const o = {};
    if (ids(pr.only).length) o.only = ids(pr.only);
    o.love = ids(pr.love); o.like = ids(pr.like); o.dislike = ids(pr.dislike);
    if (ids(pr.refuse).length) o.refuse = ids(pr.refuse);
    if (typeof pr.note === 'string' && pr.note.trim()) o.note = pr.note.trim();
    prefs[id] = o;
  }
  const tt = src.talkTiers || FILE_FAVOR.talkTiers || {}, talk2 = int(tt.talk2 ?? 35), talkTiers = { talk2, talk3: Math.max(talk2, int(tt.talk3 ?? 75)), newChance: Math.min(1, Math.max(0, Math.round((Number(tt.newChance ?? 0.7) || 0) * 100) / 100)) };   // newChance：升階後說新階段台詞的機率（其他時候說以前的）   // 對話第二、三階段的門檻（第三階段不能比第二階段低）
  // 回憶鑰匙：好感度門檻（由小到大、不重複）、誰給哪把鑰匙；委託禮物：每個人固定給什麼、其他人隨機抽的清單
  const cleanSteps = list => [...new Set(list.map(n => int(n)).filter(n => n > 0))].sort((a, b) => a - b);
  const keySteps = cleanSteps(Array.isArray(src.keySteps) ? src.keySteps : FILE_FAVOR.keySteps);
  // 個人門檻：空的就拿掉（＝照共用的）
  const keyStepsBy = Object.fromEntries(Object.entries(src.keyStepsBy || FILE_FAVOR.keyStepsBy || {}).map(([k, v]) => [k, cleanSteps(Array.isArray(v) ? v : [])]).filter(([k, v]) => k && v.length));
  // 好感度解鎖技能：輔助技能 1、2 各要幾點
  const su = src.skillUnlock || FILE_FAVOR.skillUnlock || {}, skillUnlock = { 'aux-1': int(su['aux-1'] ?? 50), 'aux-2': int(su['aux-2'] ?? 100) };
  // 戰鬥裡的互動加好感：救回倒下、疏導解除暴走、區域控制、徹底控制各加幾點（0＝不加）
  const bt = src.battle || FILE_FAVOR.battle || {}, battle = { revive: int(bt.revive ?? 3), calm: int(bt.calm ?? 2), zone: int(bt.zone ?? 2), full: int(bt.full ?? 3), meal: int(bt.meal ?? 2), ballPlay: int(bt.ballPlay ?? 2) };
  // 隊員主動找溫特：T-Pad 訊息（msg）、跑來打招呼（greet）；沒寫的用預設值
  const num = (v, def, lo = 0, hi = Infinity) => Math.min(hi, Math.max(lo, Math.round((Number(v ?? def) || 0) * 100) / 100));
  const rc = src.reach || FILE_FAVOR.reach || {}, m = rc.msg || {}, g = rc.greet || {};
  const whoList = (v, def) => [...new Set((Array.isArray(v) ? v : def).filter(x => typeof x === 'string' && x && x !== 'winter'))];   // 名單：沒寫＝預設那幾個人
  const dl = Array.isArray(m.delay) ? m.delay : [4, 40], d0 = num(dl[0], 4), d1 = Math.max(d0, num(dl[1], 40));
  const reach = {
    msg: { minFavor: int(m.minFavor ?? 10), event: num(m.event, 0.8, 0, 1), daily: num(m.daily, 0.5, 0, 1), max: int(m.max ?? 2), delay: [d0, d1] },
    greet: { who: whoList(g.who, ['red', 'amber', 'claire', 'muomn', 'eldrin', 'noah', 'luther', 'chris', 'colyn']), minFavor: int(g.minFavor ?? 35), every: num(g.every, 8, 1), chance: num(g.chance, 0.15, 0, 1), gap: int(g.gap ?? 120), cooldown: num(g.cooldown, 20), wait: num(g.wait, 15, 3), giftChance: num(g.giftChance, 0.6, 0, 1), crystals: int(g.crystals ?? 10) },
  };
  const strMap = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => k && typeof v === 'string' && v));
  return { levels, extra, cooldown: int(src.cooldown, 0), points, request, prefs, talkTiers, skillUnlock, battle, reach, keySteps, keyStepsBy, keyGivers: strMap(src.keyGivers), requestGifts: strMap(src.requestGifts), giftPool: ids(src.giftPool) };
}

// ---- 匯出成 data/gifts.js（說明文字固定，數字和名單照編輯器）----
function exportGiftsSource(raw) {
  const d = cleanFavor(raw);
  const J = v => JSON.stringify(v);
  const inline = o => '{ ' + Object.entries(o).map(([k, v]) => k + ': ' + (v && typeof v === 'object' && !Array.isArray(v) ? (Object.keys(v).length ? inline(v) : '{}') : J(v))).join(', ') + ' }';
  const key = k => /^[a-zA-Z_$][\w$]*$/.test(k) ? k : J(k);
  const L = [
    '/* 送禮與好感度資料（用「💗 好感編輯器」改，按「💾 存到專案」會整份重寫；手動改也可以，但註解會被編輯器蓋掉）',
    '   ・在基地裡找角色說話（Space），對話框會出現「🎁 送禮」，把背包裡的零食、飲料送給他。',
    '   ・送一次禮之後，同一個人要等 GIFT_COOLDOWN 秒才能再收（現實時間，關遊戲也會倒數）。',
    '   ・收到禮物、委託時說的話在「對話編輯器」的「送禮與委託」（data/dialogues.js）。',
    '   ・商品 id 對照（data/supplies.js）：',
    '     補給（不能送）：firstaid 急救包、almond-water 杏仁水',
    '     零食：little-noodles 小學麵、cadina 卡迪這、corn-snack 可喜果、kuai-kuai 好乖、oyster-omelet 阿子煎、',
    '           fish-snack 南海鱈魚香絲、cream-puff 美美小泡芙、spicy-snack 真有味、shrimp-snack 蝦未生、cola 口客',
    '     飲料：water 少喝水、papaya-milk 木瓜牛奶、tea 玉茶元、sarsaparilla 白松沙士、',
    '           tea-collection 吃冰室茶集、asparagus-juice 聿聿蘆筍汁、vegetable-juice 波蜜果菜汁、',
    '           pure-tea 純喫茶、milk-tea MY香奶茶、tomato-soda 番茄西打 */',
    '',
    '// 好感度等級：達到 need 點就升到這一級',
    '// color：這一級在遊戲裡顯示的顏色（對話框的好感度名稱、進度條）',
    '// bonus：到這一級，這位隊員一起出勤時的加成（0.05＝5%；不是一級一級疊加，寫多少就是多少）',
    '//   atk 攻擊、spd 攻速、def 防禦、hp 生命上限、calm 負荷累積變慢（嚮導是疏導量增加）；怎麼算在 js/favor-bonus.js',
    'const FAVOR_LEVELS = [',
    d.levels.map(l => '  ' + inline(l) + ',').join('\r\n'),
    '];',
    '// 角色專屬等級：這些角色比別人多幾級（接在上面共用等級的後面），寫法跟上面一樣；例如雷德多一級「特別」',
    '// 升到專屬等級後，找他說話改說對話編輯器的「平常說話・第四階段」',
    'const FAVOR_EXTRA_LEVELS = {',
    Object.entries(d.extra).map(([id, list]) => '  ' + key(id) + ': [' + list.map(inline).join(', ') + '],').join('\r\n'),
    '};',
    'const GIFT_COOLDOWN = ' + d.cooldown + ';   // 送一次禮後，要等幾秒才能再送給同一個人（300＝5 分鐘；0＝不用等）',
    '// 找他說話的「平常說話」分階段：好感度 talk2 以上說「平常說話・第二階段」、talk3 以上說「第三階段」（台詞在對話編輯器）',
    '//   newChance：升階後有多少機率說「目前這一階段」的台詞（0.7＝70%），其他時候混著說以前階段的；沒寫台詞的階段會跳過',
    'const FAVOR_TALK_TIERS = ' + inline(d.talkTiers) + ';',
    '// 好感度解鎖技能：技能樹右下角的兩格輔助技能，好感度到這個點數才解鎖（解鎖後一樣要花異質碎片培養）；解鎖時右上角跳提示卡',
    '//   aux-1＝輔助技能 1、aux-2＝輔助技能 2',
    'const FAVOR_SKILL_UNLOCK = ' + J(d.skillUnlock) + ';',
    '// 戰鬥裡的互動加好感（到上限就不再增加）：revive＝用異質急救包救回倒下的隊員、calm＝溫特疏導讓暴走的隊員恢復',
    '//   zone＝區域控制（打破核心）跳結算畫面時、full＝異質體全部清光（徹底控制）跳結算畫面時：這次出勤的隊員都加（一次清光就兩項一起加）；只算任務地圖',
    '//   救人、疏導加到時右上角跳「○○ 對你的好感度 +N」，結算的寫在結算畫面上；0＝這一項不加',
    '//   meal＝邀請一起去餐廳吃飯，對方吃完那一盤時加（頭上冒「💗 +N」）',
    '//   ballPlay＝跟球球玩丟球，一次玩滿 1 分鐘時加（js/ball-play.js）',
    'const FAVOR_BATTLE = ' + inline(d.battle) + ';',
    '// 隊員主動找溫特（js/favor-reach.js）：誰傳私訊、傳什麼、群組聊天在 data/rine.js（📱 RINE編輯器）；打招呼的人寫在 greet.who，台詞在對話編輯器「👋 打招呼」',
    '//   msg＝T-Pad「訊息」私聊：出勤回到基地時，有私訊聊天室、好感度 minFavor 以上的人可能傳訊息來。剛發生的事（救了他、疏導他、溫特倒下、送過禮、一起出勤）有 event 的機率傳那件事的訊息；',
    '//        沒事時有 daily ×（好感度 ÷ 100）的機率傳日常訊息；一次回基地最多 max 則，回來後 delay 秒（最少、最多）之間陸續收到',
    '//   greet＝在基地主動跑來溫特旁邊打招呼、送小禮物：who 名單裡、好感度 minFavor 以上的人，每 every 秒抽一次、chance 的機率有人來；兩次打招呼至少隔 gap 秒、同一個人至少隔 cooldown 分鐘；',
    '//        跑到溫特旁邊等 wait 秒，這段時間找他說話就收到小禮物：giftChance 的機率給一樣零食飲料（多半是他自己喜歡的），其他時候給 crystals 個異質碎片',
    'const FAVOR_REACH = ' + inline(d.reach) + ';',
    '// 每種反應加幾點好感',
    'const GIFT_POINTS = ' + inline(d.points) + ';',
    'const GIFT_REACTION = {',
    "  love:    { label: '最愛',   icon: '💖' },",
    "  like:    { label: '喜歡',   icon: '😊' },",
    "  normal:  { label: '普通',   icon: '🙂' },",
    "  dislike: { label: '不喜歡', icon: '😣' },",
    "  refuse:  { label: '不收',   icon: '🙅' },   // GIFT_PREFS 的 refuse：拒收，東西退回",
    '};',
    '',
    '// ---- 今日想吃委託 ----',
    '// 每次從戰鬥回到基地，從整個基地（每一層樓）的人裡隨機 min～max 位，說想吃某樣零食飲料（頭上冒出圖示）。',
    '// 只收某幾樣的人（GIFT_PREFS 的 only）只會想要那幾樣。',
    '// 照他說的送：好感度 ×favorMul，再給一樣獎勵：giftChance 的機率給禮物（下面的 REQUEST_GIFTS／REQUEST_GIFT_POOL），其他時候給 crystals 個異質碎片。',
    '// 背包放不下禮物時改給異質碎片。',
    'const REQUEST_RULES = ' + inline(d.request) + ';',
    '// 完成委託給的禮物：寫在這裡的人固定給這一樣（物品 id，data/items.js、data/supplies.js）；沒寫的人從 REQUEST_GIFT_POOL 隨機抽一樣',
    'const REQUEST_GIFTS = ' + inline(d.requestGifts) + ';',
    'const REQUEST_GIFT_POOL = ' + J(d.giftPool) + ';',
    '// 想吃的時候說的話、完成委託交給溫特東西時說的話：在「對話編輯器」的「送禮與委託」（requestAsk、requestReward）',
    '',
    '// ---- 回憶鑰匙 ----',
    '// 好感度每跨過一個門檻，那個人就交給溫特一把他的回憶鑰匙（送禮、委託都算；每個門檻只給一次）。開一扇記憶之門會用掉一把鑰匙。',
    '// 鑰匙交出時說的話：對話編輯器「送禮與委託」的 requestKey。溫特是玩家自己，不在這裡（精神的鑰匙另外拿，見 js/core-clear.js）。',
    'const KEY_FAVOR_STEPS = ' + J(d.keySteps) + ';',
    '// 個人門檻：記憶之門比較多的人自己一組（有列在這裡的人用這組，沒列的照上面那組）',
    'const KEY_FAVOR_STEPS_BY = ' + inline(d.keyStepsBy) + ';',
    '// 誰給哪一把鑰匙（鑰匙 id 在 data/items.js 的 MEMORY_KEYS）',
    'const KEY_GIVERS = ' + inline(d.keyGivers) + ';',
    '',
    '// 每個角色的喜好。沒列在 love／like／dislike 裡的東西都算「普通」。',
    '// only：零食飲料只收這幾樣（禮物選單只列出這些；沒寫＝什麼都收；服飾不受影響）。',
    '// refuse：不收的東西（服飾也可以）：送了他會拒收（說「對話編輯器」的「拒收禮物」台詞），東西留在你身上、不算次數。沒列在這裡的角色也能送禮（全部算普通），溫特（玩家）除外。',
    '// note：給開發者看的備註（遊戲不會用到）。',
    'const GIFT_PREFS = {',
    Object.entries(d.prefs).map(([id, pr]) => '  ' + key(id) + ': ' + inline(pr) + ',').join('\r\n'),
    '};',
    '',
  ];
  return L.join('\r\n');
}

// ==== 下面是編輯器畫面 ====
let data = cleanFavor((typeof DraftSync !== 'undefined' && DraftSync.load(FAVOR_EDIT_KEY, FILE_FAVOR, { label: '好感度' })) || FILE_FAVOR);
function setStatus(text, error = false) { const el = $('status'); el.textContent = text; el.style.color = error ? '#ffb4b4' : '#84ddbd'; }
function save() {
  data = cleanFavor(data);
  try { localStorage.setItem(FAVOR_EDIT_KEY, JSON.stringify(data)); setStatus('已自動暫存在這台瀏覽器；記得按「💾 存到專案」。'); }
  catch (_) { setStatus('暫存失敗：瀏覽器暫存空間不足。', true); }
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const numInput = (value, onchange, step = 1, extra = {}) => { const i = el('input', { type: 'number', value, step, ...extra }); i.onchange = () => onchange(i); return i; };

// 可以送的東西：零食飲料（data/supplies.js）＋服裝（data/costumes.js）
const SNACKS = (typeof SUPPLIES !== 'undefined' ? SUPPLIES : []).filter(s => s.kind === 'snack' || s.kind === 'drink');
const COSTUMES = [...(typeof COSTUME_ACCESSORIES !== 'undefined' ? COSTUME_ACCESSORIES : []), ...(typeof COSTUME_SKINS !== 'undefined' ? COSTUME_SKINS : [])].filter(c => c && c.id && c.name);
const thingName = id => { const t = SNACKS.find(s => s.id === id) || COSTUMES.find(c => c.id === id); return t ? t.name : id + '（找不到）'; };
const charName = id => (typeof CHARACTERS !== 'undefined' && CHARACTERS[id] && CHARACTERS[id].name) || id;

// ---- 等級與加成 ----
// 顏色格：選顏色＋旁邊用這個顏色寫出等級名稱，看起來跟遊戲對話框一樣
function colorInput(l, rerender) {
  const inp = el('input', { type: 'color', value: favorColorOf(l), title: '「' + l.name + '」在遊戲裡的顏色' });
  const tag = el('span', { className: 'favor-tag', textContent: '♥ ' + l.name });
  const paint = () => tag.style.setProperty('--favor-color', inp.value);
  paint();
  inp.oninput = paint;
  inp.onchange = () => { l.color = inp.value; save(); rerender(); };
  return el('span', { className: 'color-cell' }, inp, tag);
}
function renderLevels() {
  const body = $('levelRows'); body.replaceChildren();
  data.levels.forEach((l, i) => {
    const tr = el('tr');
    const name = el('input', { type: 'text', value: l.name, className: 'name' }); name.onchange = () => { l.name = name.value; save(); renderAll(); };
    const need = numInput(l.need, inp => { l.need = int(inp.value); save(); renderAll(); }, 5, { min: 0, disabled: i === 0, title: i === 0 ? '第一級一定從 0 點開始' : '' });
    tr.append(el('td', {}, name), el('td', {}, need), el('td', {}, colorInput(l, renderAll)));
    for (const c of BONUS_COLS) {
      const inp = numInput(Math.round((l.bonus[c.key] || 0) * 1000) / 10, x => { l.bonus[c.key] = pct(Number(x.value) / 100); save(); renderAll(); }, 1, { min: 0, className: 'pct' });
      inp.setAttribute('aria-label', l.name + ' ' + c.label);
      tr.append(el('td', {}, inp));
    }
    const del = el('button', { type: 'button', textContent: '刪除', className: 'small danger', disabled: data.levels.length <= 1 });
    del.onclick = () => { if (!confirm('刪除「' + l.name + '」這一級？')) return; data.levels.splice(i, 1); save(); renderAll(); };
    // 插入：在這一級和下一級中間加一級（點數、加成都先取兩級的中間值，再自己改）
    const next = data.levels[i + 1], ins = el('button', { type: 'button', textContent: '＋ 插入', className: 'small', title: next ? '在「' + l.name + '」和「' + next.name + '」中間加一級' : '' });
    ins.hidden = !next;
    ins.onclick = () => {
      const mid = (a, b) => Math.round((a + b) / 2), bonus = {};
      for (const c of BONUS_COLS) { const v = pct(((l.bonus[c.key] || 0) + (next.bonus[c.key] || 0)) / 2); if (v) bonus[c.key] = v; }
      data.levels.splice(i + 1, 0, { need: Math.max(l.need + 1, mid(l.need, next.need)), name: '新等級', bonus });
      save(); renderAll();
      const box = document.querySelectorAll('#levelRows input.name')[i + 1]; if (box) { box.focus(); box.select(); }   // 直接打新等級的名字
    };
    tr.append(el('td', { className: 'preview' }, favorBonusText(l.bonus, false) || '（沒有加成）'), el('td', { className: 'tools' }, ins, del));
    body.append(tr);
  });
  renderTry();
}
// 試算：好感點數 → 第幾級、加成（用遊戲同一套 favorLevel／favorBonusText）
function renderTry() {
  const pts = int($('tryPoints').value), lv = withLevels(() => favorLevel(pts));
  const l = data.levels[lv], next = data.levels[lv + 1];
  $('tryResult').textContent = '→「' + l.name + '」' + (next ? '（再 ' + (next.need - pts) + ' 點升到「' + next.name + '」）' : '（最高等級）') + '：' + (favorBonusText(l.bonus, false) || '沒有加成');
}
// 用編輯器裡正在改的等級跑遊戲的函式（js/favor-bonus.js 讀的是 FAVOR_LEVELS）
function withLevels(fn) { const old = FAVOR_LEVELS.slice(); FAVOR_LEVELS.splice(0, FAVOR_LEVELS.length, ...data.levels); try { return fn(); } finally { FAVOR_LEVELS.splice(0, FAVOR_LEVELS.length, ...old); } }

// ---- 送禮點數、委託 ----
function renderRules() {
  const box = $('pointRows'); box.replaceChildren();
  const field = (label, value, set, step = 1, extra = {}) => el('label', {}, el('span', { textContent: label }), numInput(value, i => { set(i); save(); renderRules(); }, step, extra));
  box.append(
    field('💖 最愛 +', data.points.love, i => { data.points.love = int(i.value, -99); }),
    field('😊 喜歡 +', data.points.like, i => { data.points.like = int(i.value, -99); }),
    field('🙂 普通 +', data.points.normal, i => { data.points.normal = int(i.value, -99); }),
    field('😣 不喜歡（負數＝扣）', data.points.dislike, i => { data.points.dislike = Math.floor(Number(i.value) || 0); }),
    field('送一次後要等幾分鐘才能再送（同一個人）', Math.round(data.cooldown / 6) / 10, i => { data.cooldown = Math.max(0, Math.round((Number(i.value) || 0) * 60)); }, 0.5, { min: 0 }),
  );
  const talk = $('talkRows'); talk.replaceChildren();
  talk.append(
    field('第二階段：好感度幾點以上', data.talkTiers.talk2, i => { data.talkTiers.talk2 = int(i.value); }, 5, { min: 0 }),
    field('第三階段：好感度幾點以上', data.talkTiers.talk3, i => { data.talkTiers.talk3 = int(i.value); }, 5, { min: 0 }),
    field('升階後說「新階段」台詞的機率 %（其他時候說以前的）', Math.round(data.talkTiers.newChance * 100), i => { data.talkTiers.newChance = Math.min(100, int(i.value)) / 100; }, 5, { min: 0, max: 100 }),
  );
  // 好感度解鎖技能：輔助技能 1、2（後面顯示那個點數是哪一級）
  const lvName = n => { const L = data.levels.filter(l => l.need <= n).pop(); return L ? '（' + L.name + '）' : ''; };
  const sk = $('skillUnlockRows'); sk.replaceChildren();
  sk.append(
    field('輔助技能 1：好感度幾點解鎖' + lvName(data.skillUnlock['aux-1']), data.skillUnlock['aux-1'], i => { data.skillUnlock['aux-1'] = int(i.value); }, 5, { min: 0 }),
    field('輔助技能 2：好感度幾點解鎖' + lvName(data.skillUnlock['aux-2']), data.skillUnlock['aux-2'], i => { data.skillUnlock['aux-2'] = int(i.value); }, 5, { min: 0 }),
  );
  // 隊員主動找溫特（js/favor-reach.js）：T-Pad 訊息、跑來打招呼；機率用 %（0～100）填，存檔時換成小數
  const pctField = (label, obj, k) => field(label, Math.round(obj[k] * 100), i => { obj[k] = Math.min(1, Math.max(0, (Number(i.value) || 0) / 100)); }, 5, { min: 0, max: 100 });
  const rm = data.reach.msg, rg = data.reach.greet, rr = $('reachRows'); rr.replaceChildren();
  // 名單：勾選誰會這樣做（全部角色都列出來，溫特除外）
  const whoPick = (label, obj) => {
    const box = el('div', { className: 'who-pick' }, el('span', { textContent: label }));
    for (const id of prefIds()) {
      const cb = el('input', { type: 'checkbox', checked: obj.who.includes(id) });
      cb.onchange = () => { obj.who = cb.checked ? [...obj.who, id] : obj.who.filter(x => x !== id); save(); };
      box.append(el('label', {}, cb, document.createTextNode(charName(id))));
    }
    return box;
  };
  rr.append(
    whoPick('👋 誰會跑來打招呼、送小禮物', rg),
    field('📱 訊息：好感度幾點以上才會傳', rm.minFavor, i => { rm.minFavor = int(i.value); }, 5, { min: 0 }),
    pctField('📱 剛發生的事（救人、疏導、溫特倒下、送禮、一起出勤）傳訊息的機率 %', rm, 'event'),
    pctField('📱 沒事時傳日常訊息的機率 %（再乘上好感度 ÷ 100）', rm, 'daily'),
    field('📱 一次回基地最多收到幾則', rm.max, i => { rm.max = int(i.value); }, 1, { min: 0 }),
    field('📱 回基地後最快幾秒收到', rm.delay[0], i => { rm.delay[0] = Math.max(0, Number(i.value) || 0); rm.delay[1] = Math.max(rm.delay[0], rm.delay[1]); }, 1, { min: 0 }),
    field('📱 回基地後最慢幾秒收到', rm.delay[1], i => { rm.delay[1] = Math.max(rm.delay[0], Number(i.value) || 0); }, 1, { min: 0 }),
    field('👋 打招呼：好感度幾點以上才會跑來', rg.minFavor, i => { rg.minFavor = int(i.value); }, 5, { min: 0 }),
    field('👋 每幾秒抽一次', rg.every, i => { rg.every = Math.max(1, Number(i.value) || 1); }, 1, { min: 1 }),
    pctField('👋 每次抽到有人跑來的機率 %', rg, 'chance'),
    field('👋 兩次打招呼至少隔幾秒', rg.gap, i => { rg.gap = int(i.value); }, 10, { min: 0 }),
    field('👋 同一個人至少隔幾分鐘', rg.cooldown, i => { rg.cooldown = Math.max(0, Number(i.value) || 0); }, 1, { min: 0 }),
    field('👋 跑到旁邊後等幾秒（沒找他說話就走掉）', rg.wait, i => { rg.wait = Math.max(3, Number(i.value) || 3); }, 1, { min: 3 }),
    pctField('👋 小禮物是零食飲料的機率 %（其他時候給異質碎片）', rg, 'giftChance'),
    field('👋 給異質碎片時給幾個', rg.crystals, i => { rg.crystals = int(i.value); }, 1, { min: 0 }),
  );
  // 戰鬥裡的互動加好感
  const bt = $('battleRows'); bt.replaceChildren();
  bt.append(
    field('🩹 用異質急救包救回倒下的隊員 +', data.battle.revive, i => { data.battle.revive = int(i.value); }, 1, { min: 0 }),
    field('🌀 溫特疏導讓暴走的隊員恢復 +', data.battle.calm, i => { data.battle.calm = int(i.value); }, 1, { min: 0 }),
    field('🚩 區域控制（打破核心）結算時，出勤每人 +', data.battle.zone, i => { data.battle.zone = int(i.value); }, 1, { min: 0 }),
    field('✅ 徹底控制（異質體清光）結算時，出勤每人 +', data.battle.full, i => { data.battle.full = int(i.value); }, 1, { min: 0 }),
    field('🍽️ 邀請一起吃飯，對方吃完時 +', data.battle.meal, i => { data.battle.meal = int(i.value); }, 1, { min: 0 }),
    field('🎾 跟球球玩丟球，玩滿 1 分鐘時 +', data.battle.ballPlay, i => { data.battle.ballPlay = int(i.value); }, 1, { min: 0 }),
  );
  const req = $('requestRows'); req.replaceChildren();
  req.append(
    field('最少幾個人想吃', data.request.min, i => { data.request.min = int(i.value); }, 1, { min: 0 }),
    field('最多幾個人想吃', data.request.max, i => { data.request.max = int(i.value); }, 1, { min: 0 }),
    field('照著送：好感度 ×', data.request.favorMul, i => { data.request.favorMul = Math.max(0, Number(i.value) || 0); }, 0.5, { min: 0 }),
    field('給禮物的機率 %（其他時候給異質碎片）', Math.round(data.request.giftChance * 100), i => { data.request.giftChance = Math.min(100, int(i.value)) / 100; }, 5, { min: 0, max: 100 }),
    field('給異質碎片：幾個', data.request.crystals, i => { data.request.crystals = int(i.value); }, 5, { min: 0 }),
  );
  renderRewards();
}

// ---- 委託禮物、回憶鑰匙 ----
const EDITOR_ITEMS = [...(typeof SUPPLIES !== 'undefined' ? SUPPLIES : []), ...(typeof ITEMS !== 'undefined' ? ITEMS : [])];   // 補給＋零食飲料＋物品（data/supplies.js、data/items.js）
const itemOpts = filter => EDITOR_ITEMS.filter(filter).map(it => [it.id, it.name]);
const isMemoryKey = it => (typeof MEMORY_KEYS !== 'undefined' ? MEMORY_KEYS : []).some(m => m.key === it.id || m.shard === it.id);   // 回憶鑰匙和舊碎片不能拿來當委託禮物
const itemName = id => { const it = EDITOR_ITEMS.find(x => x.id === id); return it ? it.name : id; };
// 一張「角色 → 東西」的對照表：每列一個角色＋下拉選單，最下面可以加一列
function mapRows(box, map, options, emptyText, addLabel) {
  box.replaceChildren();
  const used = Object.keys(map);
  for (const [id, val] of Object.entries(map)) {
    const who = el('select'); for (const cid of prefIds()) if (cid === id || !used.includes(cid)) who.add(new Option(charName(cid), cid)); who.value = id;
    who.onchange = () => { delete map[id]; map[who.value] = val; save(); renderRewards(); };
    const what = el('select'); for (const [v, n] of options) what.add(new Option(n, v)); what.value = val;
    what.onchange = () => { map[id] = what.value; save(); renderRewards(); };
    const del = el('button', { type: 'button', className: 'small danger', textContent: '刪除' });
    del.onclick = () => { delete map[id]; save(); renderRewards(); };
    box.append(el('div', { className: 'map-row' }, who, el('span', { textContent: '→' }), what, del));
  }
  if (!used.length) box.append(el('div', { className: 'empty', textContent: emptyText }));
  const free = prefIds().filter(cid => !used.includes(cid));
  if (free.length && options.length) {
    const add = el('button', { type: 'button', textContent: addLabel });
    add.onclick = () => { map[free[0]] = options[0][0]; save(); renderRewards(); };
    box.append(el('div', { className: 'toolbar' }, add));
  }
}
function renderRewards() {
  mapRows($('requestGiftRows'), data.requestGifts, itemOpts(it => !isMemoryKey(it)), '還沒設定，每個人都從下面的隨機清單抽。', '＋ 加一個人');
  // 隨機清單：一顆一顆的標籤，點一下拿掉
  const pool = $('giftPoolRows'); pool.replaceChildren();
  const chips = el('div', { className: 'chips' });
  for (const id of data.giftPool) { const c = el('button', { type: 'button', className: 'chip', title: '點一下拿掉', textContent: itemName(id) + ' ✕' }); c.onclick = () => { data.giftPool = data.giftPool.filter(x => x !== id); save(); renderRewards(); }; chips.append(c); }
  const sel = el('select', {}, el('option', { value: '', textContent: '＋ 加一樣…' }));
  for (const [v, n] of itemOpts(it => !isMemoryKey(it) && !data.giftPool.includes(it.id))) sel.add(new Option(n, v));
  sel.onchange = () => { if (sel.value) { data.giftPool.push(sel.value); save(); renderRewards(); } };
  chips.append(sel); pool.append(chips);
  // 鑰匙門檻：用逗號隔開的數字
  const steps = $('keyStepInput'); steps.value = data.keySteps.join(', ');
  steps.onchange = () => { data.keySteps = steps.value.split(/[,，、\s]+/).map(Number); data = cleanFavor(data); save(); renderRewards(); };
  $('keyStepNote').textContent = '沒有個人門檻的人最多拿到 ' + data.keySteps.length + ' 把鑰匙。';
  // 個人門檻：每個給鑰匙的人一格，空白＝照上面共用的
  const byBox = $('keyStepByRows'); byBox.replaceChildren();
  for (const id of Object.keys(data.keyGivers)) {
    const inp = el('input', { type: 'text', placeholder: '空白＝照共用的（' + data.keySteps.join(', ') + '）', value: (data.keyStepsBy[id] || []).join(', ') });
    inp.onchange = () => { const v = inp.value.trim(); if (v) data.keyStepsBy[id] = v.split(/[,，、\s]+/).map(Number); else delete data.keyStepsBy[id]; data = cleanFavor(data); save(); renderRewards(); };
    const n = (data.keyStepsBy[id] || data.keySteps).length;
    byBox.append(el('div', { className: 'fields' }, el('label', {}, el('span', { textContent: charName(id) + '（' + n + ' 把）' }), inp)));
  }
  mapRows($('keyGiverRows'), data.keyGivers, (typeof MEMORY_KEYS !== 'undefined' ? MEMORY_KEYS : []).map(m => [m.key, itemName(m.key)]), '還沒有人會給鑰匙。', '＋ 加一個給鑰匙的人');
}

// ---- 角色喜好 ----
let openChar = null;
function prefIds() {   // GIFT_PREFS 裡的人＋其他角色（溫特除外）
  const list = Object.keys(data.prefs);
  for (const [id, ch] of Object.entries(typeof CHARACTERS !== 'undefined' ? CHARACTERS : {})) if (ch && ch.kind !== 'player' && id !== 'winter' && !list.includes(id)) list.push(id);
  return list;
}
function renderPrefs() {
  const box = $('prefList'); box.replaceChildren();
  for (const id of prefIds()) {
    const pr = data.prefs[id] || {}, isOpen = openChar === id;
    const sum = ['love', 'like', 'dislike'].map(k => (pr[k] || []).length).join('／');
    const head = el('button', { type: 'button', className: 'pref-head' },
      el('b', { textContent: charName(id) }), el('small', { textContent: data.prefs[id] ? '最愛／喜歡／不喜歡：' + sum + (pr.only ? '・只收 ' + pr.only.map(thingName).join('、') : '') : '還沒設定（全部算普通）' }));
    head.onclick = () => { openChar = isOpen ? null : id; renderPrefs(); };
    const card = el('div', { className: 'pref-card' + (isOpen ? ' open' : '') }, head);
    if (isOpen) card.append(prefBody(id));
    box.append(card);
  }
}
function prefBody(id) {
  const pr = data.prefs[id] = data.prefs[id] || { love: [], like: [], dislike: [] };
  const body = el('div', { className: 'pref-body' });
  for (const k of PREF_KINDS) {
    const list = pr[k.key] = pr[k.key] || [];
    const chips = el('div', { className: 'chips' });
    for (const thing of list) {
      const chip = el('button', { type: 'button', className: 'chip', title: '點一下拿掉', textContent: thingName(thing) + ' ✕' });
      chip.onclick = () => { pr[k.key] = list.filter(x => x !== thing); save(); renderPrefs(); };
      chips.append(chip);
    }
    const sel = el('select', {}, el('option', { value: '', textContent: '＋ 加一樣…' }));
    const pool = k.key === 'only' ? SNACKS : [...SNACKS, ...COSTUMES];
    const group = (label, arr) => { const g = el('optgroup', { label }); for (const t of arr) if (!list.includes(t.id)) g.append(el('option', { value: t.id, textContent: t.name })); if (g.children.length) sel.append(g); };
    group('零食飲料', pool.filter(t => SNACKS.includes(t)));
    if (k.key !== 'only') group('服裝', pool.filter(t => COSTUMES.includes(t)));
    sel.onchange = () => {
      if (!sel.value) return;
      for (const other of ['love', 'like', 'dislike']) if (other !== k.key && ['love', 'like', 'dislike'].includes(k.key)) pr[other] = (pr[other] || []).filter(x => x !== sel.value);   // 同一樣東西只能在最愛／喜歡／不喜歡其中一個
      list.push(sel.value); save(); renderPrefs();
    };
    chips.append(sel);
    body.append(el('div', { className: 'pref-row' }, el('span', { textContent: k.label }), chips));
  }
  const note = el('textarea', { rows: 2, value: pr.note || '', placeholder: '給開發者看的備註（遊戲不會用到），例如：亞許總是說「都可以」，其實偷偷喜歡木瓜牛奶' });
  note.onchange = () => { pr.note = note.value; save(); };
  body.append(el('div', { className: 'pref-row' }, el('span', { textContent: '📝 備註' }), note));
  return body;
}

// ---- 角色專屬等級（例如雷德的「特別」）：一列一級 ----
function renderExtra() {
  const body = $('extraRows'); body.replaceChildren();
  const top = data.levels[data.levels.length - 1];
  for (const [id, list] of Object.entries(data.extra)) list.forEach((l, i) => {
    const tr = el('tr');
    const who = el('select'); for (const cid of prefIds()) who.add(new Option(charName(cid), cid)); who.value = id;
    who.onchange = () => { list.splice(i, 1); if (!list.length) delete data.extra[id]; (data.extra[who.value] = data.extra[who.value] || []).push(l); save(); renderExtra(); };
    const name = el('input', { type: 'text', value: l.name, className: 'name' }); name.onchange = () => { l.name = name.value; save(); renderExtra(); };
    const need = numInput(l.need, inp => { l.need = int(inp.value); save(); renderExtra(); }, 5, { min: 0 });
    tr.append(el('td', {}, who), el('td', {}, name), el('td', {}, need), el('td', {}, colorInput(l, renderExtra)));
    for (const c of BONUS_COLS) {
      const inp = numInput(Math.round((l.bonus[c.key] || 0) * 1000) / 10, x => { l.bonus[c.key] = pct(Number(x.value) / 100); save(); renderExtra(); }, 1, { min: 0, className: 'pct' });
      inp.setAttribute('aria-label', charName(id) + ' ' + l.name + ' ' + c.label);
      tr.append(el('td', {}, inp));
    }
    // 提醒：專屬等級要比共用的最高一級高（點數更多、加成不能比較少，因為加成不疊加）
    const warn = [];
    if (top && l.need <= top.need) warn.push('點數要比「' + top.name + '」的 ' + top.need + ' 高');
    if (top) for (const c of BONUS_COLS) if ((l.bonus[c.key] || 0) < (top.bonus[c.key] || 0)) { warn.push('有加成比「' + top.name + '」低（加成不疊加，升級反而變弱）'); break; }
    const del = el('button', { type: 'button', textContent: '刪除', className: 'small danger' });
    del.onclick = () => { if (!confirm('刪除' + charName(id) + '的「' + l.name + '」？')) return; list.splice(i, 1); if (!list.length) delete data.extra[id]; save(); renderExtra(); };
    tr.append(el('td', { className: 'preview' }, favorBonusText(l.bonus, false) || '（沒有加成）', ...(warn.length ? [el('div', { className: 'warn', textContent: '⚠ ' + warn.join('；') })] : [])), el('td', { className: 'tools' }, del));
    body.append(tr);
  });
  if (!body.children.length) body.append(el('tr', {}, el('td', { colSpan: 11, className: 'empty', textContent: '還沒有角色專屬等級。' })));
}
$('addExtra').onclick = () => {
  const top = data.levels[data.levels.length - 1], id = prefIds()[0];
  (data.extra[id] = data.extra[id] || []).push({ need: top.need + 20, name: '新等級', bonus: { ...top.bonus } });
  save(); renderExtra();
};
function renderAll() { renderLevels(); renderExtra(); renderRules(); renderPrefs(); }
$('addLevel').onclick = () => { const last = data.levels[data.levels.length - 1]; data.levels.push({ need: last.need + 50, name: '新等級', bonus: { ...last.bonus } }); save(); renderAll(); };
$('tryPoints').oninput = renderTry;
$('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([exportGiftsSource(data)], { type: 'text/javascript' })), a = document.createElement('a');
  a.href = url; a.download = 'gifts.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 gifts.js；放進 data 資料夾覆蓋就會生效。');
};
$('reload').onclick = () => {
  if (!confirm('丟棄瀏覽器裡還沒存到專案的好感度設定，重新載入 data/gifts.js？')) return;
  localStorage.removeItem(FAVOR_EDIT_KEY); data = cleanFavor(FILE_FAVOR); renderAll(); setStatus('已從 data/gifts.js 重新載入。');
};
renderAll();
