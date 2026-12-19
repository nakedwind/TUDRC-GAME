/* ===== 技能樹（T-Pad「Y102隊員」的技能樹頁：js/squad-page.js）=====
   每位隊員 12 格（排法在下面的 SKILL_LAYOUT）：
     ① 普通技能 Lv1（trait-1）＝原本的特性，一開始就會
     ② 普通技能 Lv2（trait-2）＝特性更強
     ③ 從 Lv2 往右分三條：A 系列－生存（上排 2 格）、核心技能（中排 3 格）→ 終極核心大招、B 系列－攻擊（下排 2 格）
        核心技能第 1 格：A1、B1 要先學其中一個（技能樹上的兩條斜線）
     ④ 輔助技能 2 個（永久被動，各自獨立）：跟這位隊員的好感度到了才解鎖（data/gifts.js 的 FAVOR_SKILL_UNLOCK），解鎖後右上角跳提示卡
   技能內容：data/squad-skills.js（「Y102隊員裝備／技能編輯器」存的）；那邊沒寫的，從 data/skills.js（舊版技能資料）自動換算。
   學會的技能存在 training.skills（js/progression.js）：{ 隊員: [技能 id…] }。學會後把 mods 套到 TYPES 上；隊員裝備（js/squad-gear.js）的數值也在這裡一起套。
   效果 mods：path＝數值名稱（dmg 攻擊、rate 攻速、hp 血量、range 射程、defense 防禦、accuracy 命中、walkSpeed 移動速度…），mul＝乘、add＝加
*/
// req：要先學哪一格；reqAny：這幾格要先學其中一個；group：trait／a／b／core／ult／aux（畫面分區用）
const SKILL_LAYOUT = [
  { id: 'trait-1', group: 'trait', req: null, tag: '普通技能 Lv1' },
  { id: 'trait-2', group: 'trait', req: 'trait-1', tag: '普通技能 Lv2' },
  { id: 'a-1', group: 'a', req: 'trait-2', tag: 'A 系列－生存' }, { id: 'a-2', group: 'a', req: 'a-1', tag: 'A 系列－生存' },
  // core-1 沒有 req、只有 reqAny：A1、B1 要先學其中一個（技能樹上的兩條斜線）；Lv2 不直接連過來，免得看起來學完 Lv2 就能學
  { id: 'core-1', group: 'core', req: null, reqAny: ['a-1', 'b-1'], tag: '核心技能' }, { id: 'core-2', group: 'core', req: 'core-1', tag: '核心技能' }, { id: 'core-3', group: 'core', req: 'core-2', tag: '核心技能' },
  { id: 'ult', group: 'ult', req: 'core-3', tag: '終極核心大招' },
  { id: 'b-1', group: 'b', req: 'trait-2', tag: 'B 系列－攻擊' }, { id: 'b-2', group: 'b', req: 'b-1', tag: 'B 系列－攻擊' },
  // 輔助技能（右下角兩格）：不用先學別的技能，改成「好感度到了才解鎖」（門檻在 data/gifts.js 的 FAVOR_SKILL_UNLOCK，💗 好感編輯器改）
  { id: 'aux-1', group: 'aux', req: null, tag: '輔助技能（永久被動）' }, { id: 'aux-2', group: 'aux', req: null, tag: '輔助技能（永久被動）' },
];
// 嚮導（艾德林、克莉思、塔納）的技能樹比較小，免得嚮導跟哨兵一樣強：
//   拿掉 A2、B2、核心技能 2、3 → 剩 8 格；大招直接接在核心技能 1 後面
//   A 系列改成「輔助（回復）」、B 系列改成「增益（幫隊友加 BUFF）」；實際的技能效果在 js/guide-skills.js
const GUIDE_SKILL_DROP = ['a-2', 'b-2', 'core-2', 'core-3'];
const GUIDE_SKILL_CHANGE = {
  'a-1': { tag: 'A 系列－輔助（回復）' }, 'b-1': { tag: 'B 系列－增益（幫隊友加 BUFF）' },
  'ult': { req: 'core-1' },
};
const GUIDE_SKILL_LAYOUT = SKILL_LAYOUT.filter(n => !GUIDE_SKILL_DROP.includes(n.id)).map(n => ({ ...n, ...(GUIDE_SKILL_CHANGE[n.id] || {}) }));
const isGuideTree = type => !!(typeof TYPES !== 'undefined' && TYPES[type] && TYPES[type].guide);
// ---- 球球（搜救犬）的技能樹：只有 5 格 ----
//   🐾 嗅覺（一開始就會：找地上的東西叼給溫特）
//   → 🦴 一趟叼好幾樣、🎁 叼回更多（兩條都接在嗅覺後面；2026-12-13 取代原本的「靈敏鼻子：搜尋範圍加大」「飛奔：移動速度加快」）
//   → 🔍 找到隱藏的物品（先學上面其中一個）→ 🕳️ 找到隱藏的地道、隱藏區的牆、裂縫牆
//   效果寫在 js/rescue-dog.js（dogCarryMax、dogBonusQty、dogFindsHidden、dogFindsTunnels）；數字在下面的 DOG_SKILL
const isDogTree = type => type === 'ball';
const DOG_SKILL_LAYOUT = [
  { id: 'trait-1', group: 'trait', req: null, tag: '嗅覺' },
  { id: 'a-1', group: 'a', req: 'trait-1', tag: '多叼' },
  { id: 'b-1', group: 'b', req: 'trait-1', tag: '加量' },
  { id: 'core-1', group: 'core', req: null, reqAny: ['a-1', 'b-1'], tag: '搜救技能' },
  { id: 'ult', group: 'ult', req: 'core-1', tag: '終極搜救技能' },
];
// carryMax：學了「一口叼好幾樣」一趟最多叼幾樣才回來；bonusQty：學了「叼回更多」每樣變成幾個（隨機挑最小～最大之間）
const DOG_SKILL = { carryMax: 3, bonusQty: [2, 3] };
const DOG_SKILL_TEXTS = {
  'trait-1': { name: '嗅覺', icon: 'images/ui/skills/ball/scent.png', cost: 0, desc: '球球會自己找附近地上的東西（異質碎片、拾取亮點、怪物掉的道具），叼回來給隊長。', effect: '初始技能' },
  'a-1': { name: '一口叼好幾樣', icon: 'images/ui/skills/ball/keen-nose.png', cost: 40, desc: '撿到東西不急著跑回來，先把附近的也一起叼著，再一次交給隊長。', effect: '一趟最多叼 ' + DOG_SKILL.carryMax + ' 樣再回來' },
  'b-1': { name: '叼回更多', icon: 'images/ui/skills/ball/sprint.png', cost: 40, desc: '球球很會找，原本只撿到 1 個的地方，總能多翻出幾個一起叼回來。', effect: '叼回來的道具、異質碎片變成 ' + DOG_SKILL.bonusQty.join('～') + ' 倍（裝備不算）' },
  'core-1': { name: '尋寶犬', icon: 'images/ui/skills/ball/treasure-search.png', cost: 80, desc: '找得到沒有光點、藏在地上的隱藏物品，叼回來給隊長。', effect: '可以撿到隱藏的物品' },
  'ult': { name: '密道搜索', icon: 'images/ui/skills/ball/secret-passage.png', cost: 150, desc: '聞得出藏起來的地道、牆後面的隱藏區域、牆上的裂縫：走到那裡坐下汪汪叫，地道就會出現、可以進去；找到的牆會被標出來，用爆炸就能炸開。', effect: '可以找到隱藏的地道、隱藏區的牆、裂縫牆' },
};
const skillLayoutFor = type => isDogTree(type) ? DOG_SKILL_LAYOUT : isGuideTree(type) ? GUIDE_SKILL_LAYOUT : SKILL_LAYOUT;   // 這位隊員的技能樹有哪幾格
const SKILL_TOTAL = SKILL_LAYOUT.length;
const skillTotalFor = type => skillLayoutFor(type).length;
const SKILL_DEFAULT_COST = { 'trait-1': 0, 'trait-2': 40, 'a-1': 40, 'a-2': 150, 'core-1': 80, 'core-2': 150, 'core-3': 200, 'ult': 250, 'b-1': 40, 'b-2': 150, 'aux-1': 80, 'aux-2': 80 };
const SKILL_GROUP_ICON = { trait: '✦', a: '🛡️', b: '⚔️', core: '✨', ult: '🌟', aux: '◎' };
const GUIDE_GROUP_ICON = { ...SKILL_GROUP_ICON, a: '💚', b: '📯' };
const DOG_GROUP_ICON = { trait: '🐾', a: '👃', b: '💨', core: '🔍', ult: '🕳️' };
const skillGroupIcon = (type, group) => (isDogTree(type) ? DOG_GROUP_ICON : isGuideTree(type) ? GUIDE_GROUP_ICON : SKILL_GROUP_ICON)[group];
// type 有給：照這位隊員的技能樹（嚮導的格子少、分類名稱不同）；沒給：哨兵的完整 12 格
const skillLayoutOf = (id, type) => (type ? skillLayoutFor(type) : SKILL_LAYOUT).find(n => n.id === id) || null;
const SKILL_BASE = Object.fromEntries(Object.entries(TYPES).map(([k, s]) => [k, JSON.parse(JSON.stringify(s))]));   // 沒學技能、沒穿裝備時的原始數值
const SKILL_NO_GEAR = {};   // 套完技能、還沒套裝備的數值（隊員頁顯示「裝備加了多少」用）
if (!training.skills) training.skills = {};

// ---- 技能內容：data/squad-skills.js 優先，沒有就用舊版 data/skills.js 換算 ----
function legacySkillNodes(type) {
  const spec = SKILL_BASE[type] || TYPES[type] || {}, tree = typeof SKILL_TREES !== 'undefined' ? SKILL_TREES[type] : null;
  const C = typeof SKILL_COMMON !== 'undefined' ? SKILL_COMMON : { atk: [], def: [] };
  const n = (name, desc, effect, mods) => ({ name, desc, effect: effect || '', mods: JSON.parse(JSON.stringify(mods || [])) });
  const abl = (tree && tree.abl) || [];
  return {
    'trait-1': n('特性', spec.trait || '', '初始技能'),
    'trait-2': abl[0] ? n(abl[0].name, '原本的特性更強。', abl[0].desc, abl[0].mods) : n('特性強化', '原本的特性更強。', '（尚未設計）'),
    'a-1': C.def[0] ? n(C.def[0].name, '鍛鍊體能，撐得更久。', C.def[0].desc, C.def[0].mods) : n('體能訓練', '', ''),
    'a-2': tree && tree.def3 ? n(tree.def3.name, '生存系列的專長。', tree.def3.desc, tree.def3.mods) : n('生存專長', '', '（尚未設計）'),
    'core-1': abl[1] ? n(abl[1].name, '以角色特性為核心的技能。', abl[1].desc, abl[1].mods) : n('核心技能 1', '', '（尚未設計）'),
    'core-2': abl[2] ? n(abl[2].name, '以角色特性為核心的技能。', abl[2].desc, abl[2].mods) : n('核心技能 2', '', '（尚未設計）'),
    'core-3': abl[0] ? n(abl[0].name + '・精通', '以角色特性為核心的技能。', abl[0].desc, abl[0].mods) : n('核心技能 3', '', '（尚未設計）'),
    'ult': abl[3] ? n(abl[3].name, '以角色特性為核心的終極大招：用前面的技能強化大招，不是另外一招。', abl[3].desc, abl[3].mods) : n('終極核心大招', '', '（尚未設計）'),
    'b-1': C.atk[0] ? n(C.atk[0].name, '鍛鍊攻擊技巧。', C.atk[0].desc, C.atk[0].mods) : n('鍛鍊', '', ''),
    'b-2': tree && tree.atk3 ? n(tree.atk3.name, '攻擊系列的專長。', tree.atk3.desc, tree.atk3.mods) : n('攻擊專長', '', '（尚未設計）'),
    'aux-1': C.def[1] ? n(C.def[1].name, '永久被動技能。', C.def[1].desc, C.def[1].mods) : n('輔助技能 1', '永久被動技能。', ''),
    'aux-2': C.atk[1] ? n(C.atk[1].name, '永久被動技能。', C.atk[1].desc, C.atk[1].mods) : n('輔助技能 2', '永久被動技能。', ''),
  };
}
// 某位隊員某一格的技能：{ name, desc, effect, icon, cost, mods }
function skillNodeOf(type, id) {
  const lay = skillLayoutOf(id, type); if (!lay || (!TYPES[type] && !isDogTree(type))) return null;
  const saved = typeof SQUAD_SKILLS !== 'undefined' && SQUAD_SKILLS.members && SQUAD_SKILLS.members[type] && SQUAD_SKILLS.members[type][id];
  // 嚮導沒存過的格子：用 data/guide-skills.js 寫好的預設內容
  const guideDefault = isGuideTree(type) && typeof GUIDE_SKILL_TEXTS !== 'undefined' && GUIDE_SKILL_TEXTS[type] && GUIDE_SKILL_TEXTS[type][id];
  const dogDefault = isDogTree(type) && DOG_SKILL_TEXTS[id];
  const base = saved || dogDefault || guideDefault || legacySkillNodes(type)[id] || { name: lay.tag, desc: '', effect: '', mods: [] };
  // active：嚮導會自己發動的技能（群體補血、增益、大招…）的設定；編輯器存過的優先，沒有就用 data/guide-skills.js 的 GUIDE_SKILLS
  const activeDefault = isGuideTree(type) && typeof GUIDE_SKILLS !== 'undefined' && GUIDE_SKILLS[type] && GUIDE_SKILLS[type][id];
  const active = (saved && saved.active) || activeDefault || null;
  return {
    name: base.name || lay.tag, desc: base.desc || '', effect: base.effect || '', effect2: base.effect2 || '', note: base.note || '', icon: base.icon || '', mods: base.mods || [],
    ...(active ? { active: JSON.parse(JSON.stringify(active)) } : {}),
    cost: id === 'trait-1' ? 0 : base.cost != null ? Number(base.cost) || 0 : SKILL_DEFAULT_COST[id] || 0,
  };
}
const skillCost = (type, id) => (skillNodeOf(type, id) || {}).cost || 0;
const skillTreeOpen = type => !!TYPES[type] || isDogTree(type);
const hasSkill = (type, id) => id === 'trait-1' || (training.skills[type] || []).includes(id);
function skillStateOf(type, id) {
  if (hasSkill(type, id)) return 'owned';
  const lay = skillLayoutOf(id, type); if (!lay) return 'locked';
  if (lay.req && !hasSkill(type, lay.req)) return 'locked';   // 前面那一格還沒學
  if (lay.reqAny && !lay.reqAny.some(id => hasSkill(type, id))) return 'locked';   // 斜線的那幾格一個都還沒學
  if (!favorSkillReady(type, id)) return 'locked';   // 好感度還不夠（輔助技能）
  return 'open';
}
// ---- 好感度解鎖的技能格（data/gifts.js 的 FAVOR_SKILL_UNLOCK：技能格 id → 好感度要幾點）----
// 回傳這格要幾點好感度；null＝這格不看好感度
function favorSkillNeed(type, id) {
  const map = typeof FAVOR_SKILL_UNLOCK !== 'undefined' ? FAVOR_SKILL_UNLOCK : null;
  if (!map || map[id] == null || isDogTree(type)) return null;
  return Math.max(0, Number(map[id]) || 0);
}
// 好感度夠了沒（沒設門檻的格子一律算夠）
function favorSkillReady(type, id) {
  const need = favorSkillNeed(type, id); if (need == null) return true;
  if (SQ_SKILL_TREE_HIDDEN.includes(type)) return false;   // 技能樹還沒開放的隊員（js/squad-page.js，例如負傷中的提諾）：好感度再高也不解鎖
  return (typeof favorPoints !== 'undefined' ? favorPoints[type] || 0 : 0) >= need;
}
// 好感度從 before 點變成 after 點時，這位隊員剛好解鎖了哪幾格（右上角提示卡用，js/task-card.js）
function favorSkillsUnlockedBetween(type, before, after) {
  if (!skillTreeOpen(type) || SQ_SKILL_TREE_HIDDEN.includes(type)) return [];   // 技能樹還沒開放的隊員（例如提諾）：不跳「技能已解鎖」卡
  return skillLayoutFor(type).filter(n => { const need = favorSkillNeed(type, n.id); return need != null && need > 0 && before < need && after >= need; }).map(n => n.id);
}
const skillLearnedCount = type => skillLayoutFor(type).filter(n => hasSkill(type, n.id)).length;

// ---- 舊存檔（舊的 10 格技能樹）：學過的全部退回碎片，改用新的技能樹 ----
(() => {
  const ids = new Set(SKILL_LAYOUT.map(n => n.id)), old = typeof SKILL_NODE_COST !== 'undefined' ? SKILL_NODE_COST : {};
  let refund = 0;
  for (const [type, list] of Object.entries(training.skills || {})) {
    if (!Array.isArray(list) || list.every(id => ids.has(id))) continue;
    refund += list.filter(id => !ids.has(id)).reduce((sum, id) => sum + (old[id] || 0), 0);
    training.skills[type] = list.filter(id => ids.has(id));
  }
  if (refund > 0) {
    training.crystals += refund;
    if (typeof saveTraining === 'function') saveTraining();
    setTimeout(() => { if (typeof systemNotice === 'function') systemNotice('技能樹改版：舊的技能已重置，退回異質碎片 ◆ ' + refund); }, 1500);
  }
})();
// ---- 嚮導技能樹改小（拿掉 A2、B2、核心 2、3）：嚮導的技能全部重置、退回碎片（大招的前置條件也變了，整個重學比較乾淨）----
(() => {
  let refund = 0;
  for (const [type, list] of Object.entries(training.skills || {})) {
    if (!isGuideTree(type) || !Array.isArray(list) || !list.some(id => GUIDE_SKILL_DROP.includes(id))) continue;
    refund += list.reduce((sum, id) => sum + (GUIDE_SKILL_DROP.includes(id) ? SKILL_DEFAULT_COST[id] || 0 : skillCost(type, id)), 0);
    training.skills[type] = [];
  }
  if (refund > 0) {
    training.crystals += refund;
    if (typeof saveTraining === 'function') saveTraining();
    setTimeout(() => { if (typeof systemNotice === 'function') systemNotice('嚮導技能樹改版：嚮導的技能已重置，退回異質碎片 ◆ ' + refund); }, 1800);
  }
})();

// 把學會的技能、穿的隊員裝備套到 TYPES：從原始數值開始，依序乘／加
function applyModList(spec, mods) {
  for (const m of mods || []) {
    if (!m || !m.path) continue;
    const keys = m.path.split('.'), last = keys.pop();
    let obj = spec; for (const k of keys) { if (!obj[k] || typeof obj[k] !== 'object') obj[k] = {}; obj = obj[k]; }
    const cur = Number(obj[last]) || 0;
    obj[last] = m.mul != null ? cur * Number(m.mul) : cur + (Number(m.add) || 0);
  }
}
function finishSpec(spec) {
  spec.hp = Math.round(spec.hp); spec.dmg = Math.round(spec.dmg);
  spec.defense = Math.min(.75, spec.defense || 0); spec.accuracy = Math.min(1, spec.accuracy || 0);
}
function applySkills() {
  for (const [type, base] of Object.entries(SKILL_BASE)) {
    const spec = TYPES[type]; if (!spec) continue;
    for (const k of Object.keys(spec)) if (!(k in base)) delete spec[k];   // 技能、裝備加出來的數值（例如 hpRegen）拿掉了要跟著消失
    for (const [k, v] of Object.entries(JSON.parse(JSON.stringify(base)))) spec[k] = v;
    for (const n of skillLayoutFor(type)) if (hasSkill(type, n.id)) applyModList(spec, (skillNodeOf(type, n.id) || {}).mods);
    const noGear = JSON.parse(JSON.stringify(spec)); finishSpec(noGear); SKILL_NO_GEAR[type] = noGear;
    if (typeof squadGearMods === 'function') applyModList(spec, squadGearMods(type));
    finishSpec(spec);
  }
}
// 學技能：在基地裡、碎片夠、前一格學過
function learnSkill(type, id) {
  if (typeof MAP_SAFE === 'undefined' || !MAP_SAFE) return false;
  if (skillStateOf(type, id) !== 'open') return false;
  const cost = skillCost(type, id);
  if (training.crystals < cost) return false;
  training.crystals -= cost;
  if (typeof addStat === 'function') addStat('crystalsSpent', cost);   // 成就：花掉的異質碎片
  (training.skills[type] = training.skills[type] || []).push(id);
  applySkills(); saveTraining(); refreshLiveSentries(type); if (typeof updateHUD === "function") updateHUD();   // 右下角的異質碎片馬上跟著變
  checkAchievements('squadMaxed');   // 成就「富國強兵」：Y102 全員技能點滿、裝備穿滿（js/achievements.js）
  return true;
}
// 重置技能：退回這位隊員學技能花掉的全部碎片
function resetSkills(type) {
  const list = training.skills[type] || []; if (!list.length) return 0;
  const refund = list.reduce((sum, id) => sum + skillCost(type, id), 0);
  training.crystals += refund; training.skills[type] = [];
  applySkills(); saveTraining(); refreshLiveSentries(type); if (typeof updateHUD === "function") updateHUD();   // 右下角的異質碎片馬上跟著變
  return refund;
}
// 場上的這位隊員：血量上限跟著變（照比例保留目前血量）
function refreshLiveSentries(type) {
  if (typeof G === 'undefined' || !G || !G.towers) return;
  for (const t of G.towers) if (t.type === type) {
    const ratio = t.maxhp > 0 ? t.hp / t.maxhp : 1;
    t.maxhp = TYPES[type].hp; t.hp = Math.max(0, ratio * t.maxhp);
  }
}
applySkills();

// 舊的「技能樹」按鈕（js/team.js）：改成打開 T-Pad 的 Y102隊員 → 技能樹頁
function openSkillTree(type) {
  if (typeof openTPad !== 'function') return;
  if (typeof squadPageState !== 'undefined') { squadPageState.member = type; squadPageState.page = 'skills'; }
  if (!tpadOpen) openTPad();
  if (tpadOpen && typeof launchTPadApp === 'function') launchTPadApp('squad');
}
function closeSkillTree() {}
