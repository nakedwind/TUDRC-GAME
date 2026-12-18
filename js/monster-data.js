const MONSTER_STORAGE_KEY = 'tudrc_monsters_v1';
const SLIME_SETTINGS_STORAGE_KEY = 'tudrc_slime_variants_v1';
// ---- 史萊姆種類（分裂、自爆、吐酸、巨型、小史萊姆）的機率與倍率 ----
const SLIME_VARIANT_FIELDS = {   // 欄位：[最小值, 最大值]
  chance: [0, 1], unlockAt: [0, 3600], hpMul: [0.05, 50], speedMul: [0.05, 10],
  dmgMul: [0, 50], rewardMul: [0, 50], scale: [0.2, 5], hue: [-180, 180],
};
function validSlimeSettings(raw) {
  const base = typeof SLIME_SETTINGS_DEFAULT !== 'undefined' ? SLIME_SETTINGS_DEFAULT : { variants: [], giant: {} };
  const src = raw && typeof raw === 'object' ? raw : {};
  const clamp = (v, [lo, hi], fallback) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback; };
  const variants = (base.variants || []).map(def => {
    const own = (Array.isArray(src.variants) ? src.variants : []).find(v => v && v.id === def.id) || {};
    const out = { id: def.id, name: String(own.name || def.name || def.id).slice(0, 40) };
    for (const [key, range] of Object.entries(SLIME_VARIANT_FIELDS)) out[key] = clamp(own[key], range, def[key] ?? (key === 'chance' || key === 'unlockAt' || key === 'hue' ? 0 : 1));
    return out;
  });
  const g = src.giant || {}, gd = base.giant || {};
  const giant = { first: clamp(g.first, [0, 3600], gd.first ?? 45), every: clamp(g.every, [5, 3600], gd.every ?? 75) };
  return { variants, giant };
}
function slimeSettings(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try { const saved = (typeof DraftSync !== 'undefined' ? DraftSync.load(SLIME_SETTINGS_STORAGE_KEY, (typeof SLIME_SETTINGS_DEFAULT !== 'undefined' ? SLIME_SETTINGS_DEFAULT : undefined), { label: '史萊姆設定' }) : JSON.parse(localStorage.getItem(SLIME_SETTINGS_STORAGE_KEY) || 'null')); if (saved) return validSlimeSettings(saved); } catch (_) {}
  }
  return validSlimeSettings(null);
}
// ---- BOSS 數值（怪物編輯器「👑 BOSS 數值」）----
// 每隻 BOSS 程式檔裡的設定（ELITE_BIRD、CAP_KING…）寫成 applyBossSettings('名字', {...})：
// 開場時用 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 裡的數字蓋過去（預覽模式用編輯器的暫存）。
// 只認「程式檔裡本來就是數字」的格子，名稱、圖片路徑、地圖位置不會被改到。
const BOSS_SETTINGS_STORAGE_KEY = 'tudrc_boss_settings_v1';
function validBossSettings(raw) {
  const base = typeof BOSS_SETTINGS_DEFAULT !== 'undefined' ? BOSS_SETTINGS_DEFAULT : {};
  const fix = (def, own) => {   // 照檔案的格子一格一格檢查：不是數字就用檔案的；原本不是負數的不能填負數
    if (typeof def === 'number') { const n = Number(own); return Number.isFinite(n) && own !== null && own !== '' ? (def >= 0 ? Math.max(0, n) : n) : def; }
    if (Array.isArray(def)) return def.map((d, i) => fix(d, Array.isArray(own) ? own[i] : undefined));
    if (def && typeof def === 'object') { const o = own && typeof own === 'object' ? own : {}; return Object.fromEntries(Object.keys(def).map(k => [k, fix(def[k], o[k])])); }
    return def;
  };
  return fix(base, raw && typeof raw === 'object' ? raw : {});
}
function bossSettings(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try { const saved = (typeof DraftSync !== 'undefined' ? DraftSync.load(BOSS_SETTINGS_STORAGE_KEY, (typeof BOSS_SETTINGS_DEFAULT !== 'undefined' ? BOSS_SETTINGS_DEFAULT : undefined), { label: 'BOSS 數值' }) : JSON.parse(localStorage.getItem(BOSS_SETTINGS_STORAGE_KEY) || 'null')); if (saved) return validBossSettings(saved); } catch (_) {}
  }
  return validBossSettings(null);
}
// ---- 菁英體（怪物編輯器「⭐ 菁英體」；數值在 data/monsters.js 的 ELITE_SETTINGS_DEFAULT；遊戲裡怎麼用見 js/elite-mob.js）----
// all＝共用倍率，each[怪物id]＝那種怪物自己要改的項目（沒寫的照共用）；each[id].off＝true＝這種怪物不做菁英體
// 史萊姆的菁英體＝巨型史萊姆（js/elite-mob.js），倍率欄位不用，只看 chance、off
const ELITE_STORAGE_KEY = 'tudrc_elite_settings_v1';   // 編輯器的暫存（預覽遊戲也讀這份）
// 有哪些倍率（編輯器表格照這個順序排；step 是按上下鍵一次加減多少；pct＝編輯器用百分比顯示）
const ELITE_FIELDS = [
  { key: 'chance', name: '隨機出現機率', desc: '核心召喚的怪物直接變成菁英體的機率（0＝不會隨機出現；營地突襲的隊長不受影響）', step: .01, max: 1, pct: true, def: .03 },
  { key: 'scale', name: '體型', desc: '畫出來放大幾倍', step: .05, min: .5, def: 1.5 },
  { key: 'slow', name: '動作變慢', desc: '走路變慢、攻擊間隔變長幾倍（1＝跟一般一樣）', step: .05, min: .2, def: 1.3 },
  { key: 'atk', name: '攻擊力', desc: '打溫特、隊員、建築的傷害倍率', step: .05, def: 1.5 },
  { key: 'hp', name: '血量', desc: '血量倍率', step: .1, min: .1, def: 2.5 },
  { key: 'reward', name: '掉落獎勵', desc: '打倒後的經費、結晶碎片倍率', step: .1, def: 2 },
];
function validEliteField(f, v) {
  let n = Number(v);
  if (!Number.isFinite(n) || v === null || v === '') return null;
  n = Math.max(f.min || 0, n); if (f.max != null) n = Math.min(f.max, n);
  return Math.round(n * 1000) / 1000;
}
function validEliteSettings(raw) {
  const base = typeof ELITE_SETTINGS_DEFAULT !== 'undefined' ? ELITE_SETTINGS_DEFAULT : {};
  const src = raw && typeof raw === 'object' ? raw : base;
  const all = {}, each = {};
  for (const f of ELITE_FIELDS) {
    const v = validEliteField(f, (src.all || {})[f.key]) ?? validEliteField(f, (base.all || {})[f.key]);
    all[f.key] = v ?? f.def;
  }
  for (const [id, own] of Object.entries(src.each || {})) {
    if (!own || typeof own !== 'object') continue;
    const row = {};
    for (const f of ELITE_FIELDS) { const v = validEliteField(f, own[f.key]); if (v != null) row[f.key] = v; }
    if (own.off === true) row.off = true;   // 這種怪物不做菁英體
    if (Object.keys(row).length) each[id] = row;
  }
  return { all, each };
}
function eliteSettings(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try { const saved = typeof DraftSync !== 'undefined' ? DraftSync.load(ELITE_STORAGE_KEY, (typeof ELITE_SETTINGS_DEFAULT !== 'undefined' ? ELITE_SETTINGS_DEFAULT : undefined), { label: '菁英體' }) : JSON.parse(localStorage.getItem(ELITE_STORAGE_KEY) || 'null'); if (saved) return validEliteSettings(saved); } catch (_) {}
  }
  return validEliteSettings(null);
}
// 某一種怪物的菁英倍率（共用＋個別覆寫合在一起）；cfg 不給就用遊戲現在讀到的那份
let eliteCache = null;
function eliteFor(id, cfg) {
  if (!cfg) {
    if (!eliteCache) eliteCache = eliteSettings(typeof location !== 'undefined' && /[?&](preview|previewMonsters)=1(&|$)/.test(location.search));
    cfg = eliteCache;
  }
  return { ...cfg.all, ...(cfg.each[id] || {}) };
}

// ===== ⏰ 營地定時突襲：所有開了突襲的地圖共用的數字（2026-12-17 nakedwind 定：改在怪物編輯器「⏰ 突襲營地」調）=====
// 數字存在 data/monsters.js 的 CAMP_RAID_SETTINGS_DEFAULT；遊戲（js/camp-raid.js）、地圖編輯器、怪物編輯器都讀這一份。
// 地圖編輯器只決定「這張地圖要不要突襲」（地圖的 raid.on）；地圖編輯器的數字格子空白＝照這裡，填了才是那張地圖自己的例外。
const CAMP_RAID_STORAGE_KEY = 'tudrc_camp_raid_settings_v1';   // 編輯器的暫存（預覽遊戲也讀這份）
// 一般數字欄（編輯器照這個順序排）：int＝只能整數
const CAMP_RAID_FIELDS = [
  { key: 'first', name: '第一次突襲', unit: '分鐘', desc: '進地圖後第幾分鐘第一次突襲', step: 1, def: 15 },
  { key: 'every', name: '之後每隔', unit: '分鐘', desc: '每次「擊退」之後，再過幾分鐘下一次突襲', step: 1, min: .1, def: 25 },
  { key: 'warn', name: '集結倒數', unit: '秒', desc: '跳「異質體集結中」之後，幾秒開始突襲（營地血條下面倒數；最後 10 秒變紅、響警報）', step: 5, def: 120 },
  { key: 'batches', name: '分幾批', unit: '批', desc: '怪物分幾批生出來；最後一批裡有一隻菁英隊長', step: 1, min: 1, int: true, def: 6 },
  { key: 'gap', name: '每批間隔', unit: '秒', desc: '每一批隔幾秒（6 批 × 20 秒＝大約 2 分鐘內出完）', step: 1, def: 20 },
  { key: 'trickle', name: '同一批每隻間隔', unit: '秒', desc: '同一批的怪物一隻一隻陸續冒出來，大約隔幾秒一隻（會稍微隨機快慢；0＝整批同時出現）', step: .1, def: .8 },
  { key: 'near', name: '最近生在', unit: '格', desc: '怪物生在離營地幾格以外（走路的步數；太近一出生就貼在營地上）', step: 1, int: true, def: 12 },
  { key: 'far', name: '最遠生在', unit: '格', desc: '最遠幾格（比「最近」小的話當成跟它一樣）', step: 1, int: true, def: 20 },
  { key: 'loot', name: '突襲怪掉落', unit: '倍', desc: '突襲怪掉的結晶碎片乘幾倍', step: .5, def: 2 },
  { key: 'leaderLoot', name: '菁英隊長掉落', unit: '倍', desc: '菁英隊長掉的碎片再乘幾倍（菁英體本身已經掉比較多）', step: .5, def: 5 },
];
const CAMP_RAID_BATCH_DEF = { baby: [2, 4], easy: [3, 6], normal: [4, 8], hard: [6, 10] };   // 每批幾隻（照難度；[最少, 最多]）
const CAMP_RAID_LEADER_DEF = [{ id: 'firstaid', qty: 1 }, { id: 'thermos', qty: 1 }];         // 菁英隊長一定掉一樣（從這幾樣抽；id 見 data/supplies.js）
function validCampRaidNum(f, v) {
  let n = Number(v);
  if (v === null || v === '' || v === undefined || !Number.isFinite(n)) return null;
  n = Math.max(f.min ?? 0, n);
  return f.int ? Math.floor(n) : Math.round(n * 100) / 100;
}
function validCampRaidSettings(raw) {
  const base = typeof CAMP_RAID_SETTINGS_DEFAULT !== 'undefined' ? CAMP_RAID_SETTINGS_DEFAULT : {};
  const src = raw && typeof raw === 'object' ? raw : base, out = {};
  for (const f of CAMP_RAID_FIELDS) out[f.key] = validCampRaidNum(f, src[f.key]) ?? validCampRaidNum(f, base[f.key]) ?? f.def;
  out.far = Math.max(out.near, out.far);
  out.batch = {};
  for (const [lv, def] of Object.entries(CAMP_RAID_BATCH_DEF)) {
    const r = (src.batch && Array.isArray(src.batch[lv]) ? src.batch[lv] : null) || (base.batch && Array.isArray(base.batch[lv]) ? base.batch[lv] : null) || def;
    const lo = Math.max(0, Math.min(60, Math.floor(Number(r[0]) || 0))), hi = Math.max(lo, Math.min(60, Math.floor(Number(r[1]) || 0)));
    out.batch[lv] = [lo, hi];
  }
  const items = Array.isArray(src.leaderItems) ? src.leaderItems : Array.isArray(base.leaderItems) ? base.leaderItems : CAMP_RAID_LEADER_DEF;
  out.leaderItems = items.filter(it => it && typeof it.id === 'string' && it.id).map(it => ({ id: it.id, qty: Math.max(1, Math.floor(Number(it.qty) || 1)) }));
  return out;
}
function campRaidSettings(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try { const saved = typeof DraftSync !== 'undefined' ? DraftSync.load(CAMP_RAID_STORAGE_KEY, (typeof CAMP_RAID_SETTINGS_DEFAULT !== 'undefined' ? CAMP_RAID_SETTINGS_DEFAULT : undefined), { label: '突襲營地' }) : JSON.parse(localStorage.getItem(CAMP_RAID_STORAGE_KEY) || 'null'); if (saved) return validCampRaidSettings(saved); } catch (_) {}
  }
  return validCampRaidSettings(null);
}
// 這張地圖有沒有開突襲（舊格式：raid.every 有數字也算開）
const mapRaidOn = raid => !!raid && typeof raid === 'object' && (raid.on === true || Number(raid.every) > 0);
// 這張地圖的「每批隻數倍率」（地圖的 raid.batchScale；沒填＝1，跟共用數字一樣多）。
// 2026-12-18 nakedwind 定：Y25 填 0.6，共用數字以後怎麼改，Y25 都跟著是 0.6 倍，不會再變成比別張多。
const mapRaidScale = raid => { const v = Number(raid && raid.batchScale); return Number.isFinite(v) && v >= 0 ? v : 1; };
// 這張地圖每個難度每批幾隻 [最少, 最多]：地圖自己填了隻數就用那個（不乘倍率），沒填＝共用數字 × 倍率（四捨五入）
// 遊戲（js/camp-raid.js）和地圖編輯器（js/map-editor.js）都用這一個算，兩邊才會一樣
function mapRaidBatch(raid, shared) {
  const scale = mapRaidScale(raid), out = {};
  for (const id of Object.keys(shared.batch)) {
    const own = raid && raid.batch && Array.isArray(raid.batch[id]) ? raid.batch[id] : null;
    const r = own || shared.batch[id].map(n => Math.round(n * scale));
    const lo = Math.max(0, Math.floor(Number(r[0]) || 0)), hi = Math.max(lo, Math.floor(Number(r[1]) || 0));
    out[id] = [lo, hi];
  }
  return out;
}

// ---- 四段難度：寶寶／簡單／普通／困難（怪物編輯器「🎚️ 難度」；數值在 data/monsters.js 的 DIFFICULTY_SETTINGS_DEFAULT）----
// 玩家開新遊戲時選哪一段，存在存檔 DIFFICULTY_CHOICE_KEY（js/new-game.js 的進度清單裡，每個存檔欄位各自記）。
// 沒選過（舊存檔、第一次玩直接按開始）＝普通。
const DIFFICULTY_STORAGE_KEY = 'tudrc_difficulty_settings_v1';   // 編輯器的暫存（預覽遊戲也讀這份）
const DIFFICULTY_CHOICE_KEY = 'tudrc_difficulty_v1';             // 玩家選的難度：baby／easy／normal／hard
const DIFFICULTY_LEVELS = [
  { id: 'baby', name: '寶寶', icon: '🍼', desc: '最輕鬆：怪物又少又弱，每場倒下好幾次都能原地站起來' },   // 2026-12-13 加的，比簡單更簡單
  { id: 'easy', name: '簡單', icon: '🌱', desc: '怪物比較少、比較弱，每場第一次倒下可以原地站起來' },
  { id: 'normal', name: '普通', icon: '⚖️', desc: '原本設計的難度' },
  { id: 'hard', name: '困難', icon: '🔥', desc: '怪物更多、更硬、更痛，但獎勵也比較多' },
];
// 每一段難度有哪些倍率（編輯器的表格照這個順序排；step 是編輯器按上下鍵一次加減多少）
const DIFFICULTY_FIELDS = [
  { key: 'spawnRate', min: .05, name: '怪物出現量', desc: '核心召喚的速度、場上怪物上限、巨型史萊姆出現的頻率', step: .05 },
  { key: 'monsterHp', min: .05, name: '怪物血量', desc: '一般怪物（不含 BOSS）', step: .05 },
  { key: 'monsterDamage', name: '怪物攻擊力', desc: '一般怪物打溫特、隊員、建築（不含 BOSS）', step: .05 },
  { key: 'bossHp', min: .05, name: 'BOSS 血量', desc: '所有 BOSS 的血量（不吃上面的怪物血量）', step: .05 },
  { key: 'bossDamage', name: 'BOSS 攻擊力', desc: '所有 BOSS 的普通攻擊和招式傷害（不吃上面的怪物攻擊力）', step: .05 },
  { key: 'crystals', name: '結晶', desc: '打怪掉的碎片、打破核心拿到的結晶', step: .05 },
  { key: 'bossBounty', name: 'BOSS 獎金／區域獎勵', desc: '回基地領的 BOSS 特別獎金、控制區域的獎勵（經費和碎片都算）', step: .05 },
  { key: 'hazardDamage', name: '火燒、摔傷', desc: '溫特和隊員被火燒到（燃燒彈、油桶、油箱的火）、被丟出去或從藤蔓上摔下來扣的血（2026-12-13 加）', step: .05 },
  { key: 'dropRate', name: '怪物掉落機率', desc: '怪物死掉掉食物、物品的機率（BOSS 一定會掉的不受影響；機率最高 100%）', step: .05 },
  { key: 'vineHits', min: 1, name: '射斷藤蔓要幾發', desc: '隊員被森林的倒吊藤蔓吊住、被絲瓜藤纏住時，溫特要開槍打中幾發才救得下來（頭上的小圓點就是還要幾發）', step: 1, int: true },
  { key: 'revives', name: '原地復活次數', desc: '每一場溫特倒下時可以原地站起來幾次（0＝不行，照原本撤退；倒在深水裡就在最近的岸邊站起來）', step: 1, int: true },
  { key: 'reviveHp', name: '復活時的血量', desc: '原地站起來時回到最大血量的幾成（0.5＝一半）', step: .05, max: 1 },
  { key: 'reviveInvuln', name: '復活後無敵幾秒', desc: '原地站起來之後幾秒內完全不會扣血（怪物攻擊、爆炸、火、酸液、溺水、被列車撞都不算）（2026-12-17 加）', step: .5, def: 5 },
  // 復活動畫的秒數（2026-12-16 加；畫法在 js/render.js 的 drawPlayerRevive）。def＝檔案裡沒寫時用的數字
  { key: 'reviveWait', name: '復活前躺幾秒', desc: '原地復活動畫：倒地之後躺在地上幾秒才開始發光', step: .1, def: 2 },
  { key: 'reviveGlow', min: .05, name: '復活發光幾秒', desc: '原地復活動畫：躺著全身發光、越來越亮的時間（用異質急救包救隊員也用這個秒數）', step: .05, def: .8 },
  { key: 'reviveRise', min: .05, name: '復活站起來幾秒', desc: '原地復活動畫：在白光中站起來、光慢慢退掉的時間；這段結束才可以動（用異質急救包救隊員也用這個秒數）', step: .05, def: .45 },
];
// ---- 選難度畫面的文字（怪物編輯器「🎚️ 難度」下面的「📝 畫面文字」改；存在 DIFFICULTY_SETTINGS_DEFAULT 的 texts 裡）----
// 每段難度的圖示、名稱、說明（上面 DIFFICULTY_LEVELS 寫的是沒設定時的預設），加上畫面其他地方的字
const DIFFICULTY_LEVEL_DEFAULTS = Object.fromEntries(DIFFICULTY_LEVELS.map(l => [l.id, { icon: l.icon, name: l.name, desc: l.desc }]));
const DIFFICULTY_TEXT_FIELDS = [
  { key: 'title', name: '標題', def: '選擇難度' },
  { key: 'infoFirst', name: '說明（第一次玩）', def: '開始遊戲？會從開場劇情開始。', desc: '還沒有存檔時，按「開始遊戲」' },
  { key: 'infoTitle', name: '說明（從標題畫面開新遊戲）', def: '開始新遊戲？會從開場劇情和新手區重新開始。', desc: '已經有存檔，在標題畫面按「開始新遊戲」' },
  { key: 'infoGame', name: '說明（遊戲中開新遊戲）', def: '開始新遊戲？', desc: '從遊戲裡的設定選單按「開始新遊戲」' },
  { key: 'infoReset', name: '說明後半句', def: '背包、裝備、養成、任務、成就與開櫃紀錄將重設。舊進度會先備份。', desc: '接在上面三種說明後面' },
  { key: 'note', name: '下方提示（黃字）', def: '之後回到基地，可以在設定選單的「🎚️ 難度」分頁隨時換難度。' },
  { key: 'cancel', name: '取消按鈕', def: '取消' },
];
function validDifficultyTexts(raw, base) {
  const src = raw && typeof raw === 'object' ? raw : {}, def = base && typeof base === 'object' ? base : {};
  const pick = (own, fallback, dflt) => typeof own === 'string' && own.trim() ? own : typeof fallback === 'string' && fallback.trim() ? fallback : dflt;
  const out = {};
  for (const f of DIFFICULTY_TEXT_FIELDS) out[f.key] = pick(src[f.key], def[f.key], f.def);
  out.levels = Object.fromEntries(DIFFICULTY_LEVELS.map(({ id }) => {
    const own = (src.levels || {})[id] || {}, fb = (def.levels || {})[id] || {}, d = DIFFICULTY_LEVEL_DEFAULTS[id];
    return [id, { icon: pick(own.icon, fb.icon, d.icon), name: pick(own.name, fb.name, d.name), desc: pick(own.desc, fb.desc, d.desc) }];
  }));
  return out;
}
// 把文字套到 DIFFICULTY_LEVELS 上（遊戲各處顯示難度名稱都讀 DIFFICULTY_LEVELS，所以改一次全部跟著變）
function applyDifficultyTexts(cfg) {
  const t = (cfg && cfg.texts) || validDifficultyTexts(null, null);
  for (const l of DIFFICULTY_LEVELS) Object.assign(l, t.levels[l.id]);
  difficultyTextCache = t;
}
let difficultyTextCache = null;
// 選難度畫面某一段字（js/difficulty.js、js/new-game.js 用）
function difficultyText(key) {
  if (!difficultyTextCache) applyDifficultyTexts(difficultySettings(typeof location !== 'undefined' && /[?&](preview|previewMonsters)=1(&|$)/.test(location.search)));
  return difficultyTextCache[key];
}
function validDifficultySettings(raw) {
  const base = typeof DIFFICULTY_SETTINGS_DEFAULT !== 'undefined' ? DIFFICULTY_SETTINGS_DEFAULT : {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const levels = Object.fromEntries(DIFFICULTY_LEVELS.map(({ id }) => {
    const own = src[id] || {}, def = base[id] || {};
    return [id, Object.fromEntries(DIFFICULTY_FIELDS.map(f => {
      let n = Number(own[f.key]);
      if (!Number.isFinite(n) || own[f.key] === null || own[f.key] === '') n = Number(def[f.key]);
      if (!Number.isFinite(n)) n = f.def != null ? f.def : f.key === 'revives' ? 0 : f.key === 'reviveHp' ? .5 : 1;
      n = Math.max(f.min || 0, n); if (f.max) n = Math.min(f.max, n); if (f.int) n = Math.round(n);
      return [f.key, n];
    }))];
  }));
  levels.texts = validDifficultyTexts(src.texts, base.texts);
  return levels;
}
function difficultySettings(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try { const saved = typeof DraftSync !== 'undefined' ? DraftSync.load(DIFFICULTY_STORAGE_KEY, (typeof DIFFICULTY_SETTINGS_DEFAULT !== 'undefined' ? DIFFICULTY_SETTINGS_DEFAULT : undefined), { label: '難度設定' }) : JSON.parse(localStorage.getItem(DIFFICULTY_STORAGE_KEY) || 'null'); if (saved) return validDifficultySettings(saved); } catch (_) {}
  }
  return validDifficultySettings(null);
}
// 玩家現在選的難度（id）
function currentDifficultyId() {
  try {   // 編輯器的預覽遊戲（網址帶 preview=1 或 previewMonsters=1）可以用 &difficulty=easy 指定難度，不動玩家存檔
    const q = typeof location !== 'undefined' && /[?&](preview|previewMonsters)=1(&|$)/.test(location.search) && new URLSearchParams(location.search).get('difficulty');
    if (q && DIFFICULTY_LEVELS.some(l => l.id === q)) return q;
  } catch (_) {}
  try { const id = localStorage.getItem(DIFFICULTY_CHOICE_KEY); if (DIFFICULTY_LEVELS.some(l => l.id === id)) return id; } catch (_) {}
  return 'normal';
}
try { difficultyText('title'); } catch (_) {}   // 一載入就把編輯器設定的難度名稱、說明套上去
const currentDifficulty = () => DIFFICULTY_LEVELS.find(l => l.id === currentDifficultyId());
// BOSS 的紫藍色專用圖只在困難難度用（2026-12-17 nakedwind 定）；寶寶／簡單／普通難度用原本那隻怪物的圖（原本的顏色）
// dir＝那隻 BOSS 紫藍色專用圖的資料夾；不是困難難度就回傳空字串（＝不換圖）
// 用到的地方：鳥頭大隊長、珍珠大童、絲瓜女王、金蕉大王、葫蘆猴王、人面蝶后、花蓮老鼠王、虱目魚王、順順宮主、最終 BOSS 戰的幻影、怪物圖鑑
const bossPurpleArt = () => currentDifficultyId() === 'hard';
const bossArtDir = dir => bossPurpleArt() ? (dir || '') : '';
let difficultyCache = null;
// 現在這段難度某一個倍率的值（遊戲各處用這個；data/balance.js 的 difficultyOf 也是轉到這裡）
function difficultyValue(key) {
  if (!difficultyCache) difficultyCache = difficultySettings(typeof location !== 'undefined' && /[?&](preview|previewMonsters)=1(&|$)/.test(location.search));
  const id = typeof practiceOn === 'function' && practiceOn() ? 'normal' : currentDifficultyId();   // 練習模式（B-2 訓練室）一律用普通難度的數字
  const v = (difficultyCache[id] || {})[key];
  return Number.isFinite(v) ? v : 1;
}
// 招式自己帶的傷害數字（不是從怪物攻擊力算出來的那些，例如爆炸、酸液、魚卵）乘上難度的攻擊力倍率
// boss＝true 用「BOSS 攻擊力」，不然用「怪物攻擊力」；各怪物、BOSS 的程式在扣血前呼叫
// 火燒、摔傷扣的血 × 這個倍率（js/oil-barrels.js 的火、js/vines.js 的落地）
const difficultyHazardMul = () => typeof difficultyValue === 'function' ? difficultyValue('hazardDamage') : 1;
function difficultyDamage(n, boss) { return n * difficultyValue(boss ? 'bossDamage' : 'monsterDamage'); }
const difficultyDmgMul = boss => typeof difficultyValue === 'function' ? difficultyValue(boss ? 'bossDamage' : 'monsterDamage') : 1;
// BOSS 招式自己帶的傷害數字（applyBossSettings 會乘上 BOSS 攻擊力倍率）
// 只列「直接打溫特、隊員、建築」的數字；BOSS 普通攻擊是從牠的攻擊力算的，在 applyEnemyDifficulty 處理；打怪物、倍率類的不列
const BOSS_DAMAGE_PATHS = {
  LOOFAH_QUEEN: ['stomp.rockDamage', 'vines.ground.wallDamage'],
  PEARL_ELDER: ['rain.smallDmg', 'rain.bigDmg', 'roll.dmg'],
  BIG_SLIME: ['slam.dmg', 'touch.dmg'],
  GOURD_KING: ['rocks.playerDamage', 'rocks.sentryDamage'],
  RAT_KING: ['grab.throw.wallDamage'],
  POOL_BOSS: ['touchDamage'],
  FISH_KING: ['cannon.damage', 'geyser.landDamage'],
};
// 哪些怪物算 BOSS（跟 js/sfx.js 的 isBossVoice 同一份名單；抓人的老鼠手不算）
const isDifficultyBoss = e => !!e && !e.ratKingHand && !!(e.elite || e.capKing || e.pearlBoss || e.bigSlime || e.mothBoss || e.loofahQueen
  || e.bananaEmperor || e.gourdKing || e.ratKing || e.poolBoss || e.fishKing || e.finalBoss || e.behavior === 'milkfishKing');   // finalBoss：最終 BOSS（js/final-fight.js）
// 各怪物記「上一幀血量」用的欄位（用來算這一幀被打了多少）：game.js 的 prevHp、珍珠大童 peHp、珍珠小童 pkHp、人面蝶后 mbHp、
// 花蓮老鼠王 rkHp／rkIntroHp、魚頭君 fhHp、BOSS 守核心 bclHp、葫蘆猴王 gkIntroHp。新增這種欄位時也加進來
const DIFFICULTY_HP_TRACKERS = ['prevHp', 'peHp', 'pkHp', 'mbHp', 'rkHp', 'rkIntroHp', 'fhHp', 'bclHp', 'gkIntroHp'];
// 怪物出生時（createMonster）血量、攻擊力乘的是「怪物」倍率；BOSS 出場後第一次經過這裡，換成「BOSS」倍率（js/game.js 每一幀呼叫）
function applyEnemyDifficulty(e) {
  if (!e || e.difficultyDone) return;
  e.difficultyDone = true;
  if (!isDifficultyBoss(e)) return;
  const hpMul = difficultyValue('bossHp') / (difficultyValue('monsterHp') || 1);
  const dmgMul = difficultyValue('bossDamage') / (difficultyValue('monsterDamage') || 1);
  if (hpMul !== 1 && e.maxhp > 0) {
    const oldHp = e.hp, oldMax = e.maxhp;
    const ratio = e.hp / e.maxhp; e.maxhp = Math.max(1, Math.round(e.maxhp * hpMul)); if (e.hp > 0) e.hp = Math.max(1, Math.round(e.maxhp * ratio));
    // 很多 BOSS 是看「這一幀血比上一幀少了多少」來判斷有沒有被打（被打就甦醒、閉殼、減傷…）。
    // 這裡換倍率讓血變少（例如寶寶難度：BOSS 4 成、一般怪物 5 成）不是受傷：把牠們記的「上一幀血量」一起改成現在的血。
    // 以前是照名單一個一個改（DIFFICULTY_HP_TRACKERS），新的 BOSS 用了名單外的欄位就漏掉：
    // 珍珠大童（2026-12-16）、大史萊姆（2026-12-17）都因為這樣，寶寶難度一進地圖就醒來。
    // 現在改成通用的做法：怪物身上（還有牠底下一層的小資料夾，例如大史萊姆的 bs）凡是記著「舊的血量／舊的最大血量」的數字，
    // 全部換成新的，以後新增 BOSS 不用再記得加名單（2026-12-17 nakedwind 要求找根本原因）
    const sync = o => { for (const k of Object.keys(o)) { if (k === 'hp' || k === 'maxhp') continue; if (o[k] === oldHp) o[k] = e.hp; else if (o[k] === oldMax) o[k] = e.maxhp; } };
    sync(e);
    for (const k of Object.keys(e)) { const v = e[k]; if (v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype && !('hp' in v) && !('x' in v && 'y' in v)) sync(v); }   // 有自己血量或位置的（瞄準的溫特、隊員、核心…）是別人，不動
    for (const k of DIFFICULTY_HP_TRACKERS) if (typeof e[k] === 'number') e[k] = e.hp;   // 名單照樣留著（保險）
  }
  if (dmgMul !== 1) for (const k of ['playerDamage', 'sentryDamage', 'buildingDamage']) if (typeof e[k] === 'number') e[k] = Math.round(e[k] * dmgMul);
}
let bossSettingsCache = null;
function applyBossSettings(key, cfg) {
  if (!bossSettingsCache) bossSettingsCache = bossSettings(typeof location !== 'undefined' && /[?&](preview|previewMonsters)=1(&|$)/.test(location.search));
  const put = (dst, src) => {
    for (const [k, v] of Object.entries(src || {})) {
      if (!(k in dst)) continue;
      if (typeof v === 'number' && typeof dst[k] === 'number') dst[k] = v;
      else if (Array.isArray(v) && Array.isArray(dst[k]) && v.length === dst[k].length && dst[k].every(x => typeof x === 'number')) dst[k] = v.slice();
      else if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) put(dst[k], v);
    }
  };
  put(cfg, bossSettingsCache[key]);
  // 難度：BOSS 招式自己的傷害數字（不是從牠的攻擊力算出來的那些）乘上「BOSS 攻擊力」倍率
  // 原本的數字記在 bossDamageBase，設定選單中途換難度時（js/difficulty.js）用 rescaleBossDamage 重新乘一次
  for (const path of BOSS_DAMAGE_PATHS[key] || []) {
    const keys = path.split('.'), last = keys.pop();
    const box = keys.reduce((o, k) => o && o[k], cfg);
    if (box && typeof box[last] === 'number') {
      bossDamageBase.push({ box, last, base: box[last] });
      box[last] = Math.round(box[last] * difficultyValue('bossDamage') * 100) / 100;
    }
  }
  return cfg;
}
const bossDamageBase = [];   // BOSS 招式傷害還沒乘難度前的數字（applyBossSettings 記下來的）
// 換了難度之後，把 BOSS 招式傷害照新難度的「BOSS 攻擊力」倍率重算（從原本的數字算，不會越乘越大）
function rescaleBossDamage() {
  const mul = difficultyValue('bossDamage');
  for (const r of bossDamageBase) r.box[r.last] = Math.round(r.base * mul * 100) / 100;
}
function validMonsterCatalog(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  return list.filter(monster => {
    if (!monster || !/^[a-z][a-z0-9_]*$/.test(monster.id) || ids.has(monster.id)) return false;
    ids.add(monster.id);
    return true;
  }).map(monster => ({
    id: monster.id,
    name: String(monster.name || monster.id),
    sprite: String(monster.sprite || 'images/monster/Monster_Slime.png'),
    hp: Math.max(1, Number(monster.hp) || 40),
    speed: Math.max(1, Number(monster.speed) || 44),
    playerDamage: Math.max(0, Number(monster.playerDamage) || 0),
    sentryDamage: Math.max(0, Number(monster.sentryDamage) || 0),
    buildingDamage: Math.max(0, Number(monster.buildingDamage) || 0),
    reward: Math.max(0, Number(monster.reward) || 0),
    crystals: Math.max(0, Number(monster.crystals) || 0),
    width: Math.max(8, Number(monster.width) || 42),
    height: Math.max(8, Number(monster.height) || 33),
    ...(validMonsterFrames(monster.frames) ? { frames: validMonsterFrames(monster.frames) } : {}),
    ...(monster.behavior === 'charger' ? { behavior: 'charger', charger: validChargerCfg(monster.charger) } : {}),   // 行為模式：charger＝鳥頭人的發呆／衝撞（js/bird-head.js）
    ...(monster.behavior === 'shooter' ? { behavior: 'shooter', shooter: validShooterCfg(monster.shooter) } : {}),   // shooter＝珍珠小童的飄浮／噴珍珠（js/pearl-kid.js）
    ...(monster.behavior === 'boomerang' ? { behavior: 'boomerang', boomerang: validBoomerangCfg(monster.boomerang) } : {}),
    ...(monster.behavior === 'fishhead' ? { behavior: 'fishhead' } : {}),
    ...(monster.behavior === 'burrow' ? { behavior: 'burrow', burrow: validBurrowCfg(monster.burrow) } : {}),
    ...(monster.behavior === 'milkfish' || monster.behavior === 'milkfishSmall' ? { behavior: monster.behavior } : {}),
    ...(monster.behavior === 'milkfishKing' ? { behavior: 'milkfishKing', mfKing: validMilkfishKingCfg(monster.mfKing) } : {}),   // milkfishKing＝虱目魚王：吞核心、吃建築和隊友再吐出來砸人（js/milkfish-king.js）   // milkfish＝虱目魚小子：吃隊友、吃一格的物品；milkfishSmall＝小虱目魚小子：只吃物品（js/milkfish-kid.js，數值在 MILKFISH）
    ...(monster.behavior === 'vine' ? { behavior: 'vine' } : {}),
    ...(monster.behavior === 'clownfish' ? { behavior: 'clownfish' } : {}),
    ...(monster.behavior === 'gourd' ? { behavior: 'gourd' } : {}),   // gourd＝葫蘆猴：慢慢拖行、升空泰山壓頂、一格的窄道過不去（js/gourd-monkey.js，數值在 GOURD）
    ...(monster.behavior === 'moth' ? { behavior: 'moth' } : {}),   // moth＝人面蝶：在空中慢慢飛、撒三色鱗粉（毒／混亂／睡眠）、趨光（js/human-face-butterfly.js，數值在 MOTH）
    ...(monster.behavior === 'healer' ? { behavior: 'healer' } : {}),   // healer＝金蕉王：幫附近的怪物補血、看到人就逃（js/golden-banana-king.js，數值在 BANANA_KING）   // vine＝絲瓜小姐：重踏放藤蔓纏人（js/loofah-lady.js，數值在 LOOFAH）   // fishhead＝魚頭君：噴水、去滅火、留水漬（js/fish-head.js，數值在 FISH_HEAD）   // boomerang＝夯吉寶丟迴力鏢帽子（js/hangi-bao.js）
    ...(validMonsterArt(monster.art) ? { art: validMonsterArt(monster.art) } : {}),   // 狀態圖（一般／眨眼／生氣、子彈），給 shooter 用
    // 專屬音效（js/sfx.js 裡的名稱）：hitSound 被打中、deathSound 死掉；沒填就用通用的
    ...(typeof monster.hitSound === 'string' && monster.hitSound ? { hitSound: monster.hitSound } : {}),
    ...(typeof monster.deathSound === 'string' && monster.deathSound ? { deathSound: monster.deathSound } : {}),
    ...(monster.undying ? { undying: true } : {}),
    ...(monster.wide ? { wide: true } : {}),   // 大體型：一格寬的通道（門口）擠不過去（js/enemy-ai.js 的 enemyWideAt）
    ...(monster.element === 'water' || monster.element === 'grass' ? { element: monster.element } : {}),   // 屬性：water＝水系、grass＝草系（相剋倍率在 data/balance.js 的 ELEMENT_RULES）
    ...(monster.noHitSquash ? { noHitSquash: true } : {}),   // 被打中時不要壓扁回彈
    ...(Number.isFinite(+monster.stagger) ? { stagger: Math.max(0, Math.min(2, +monster.stagger)) } : {}),
    ...(monster.noStun ? { noStun: true } : {}),
    ...(Number.isFinite(+monster.shockResist) ? { shockResist: Math.max(0, Math.min(2, +monster.shockResist)) } : {}),   // 不怕電：雷電傷害的倍率（0.6＝只吃 6 成），而且不會被電到麻痺（安柏的雷擊、雷電彈）
    // sweep：範圍攻擊（揮一下打到前方扇形內所有人）。range＝攻擊距離（格）、arc＝扇形角度（度）
    ...(monster.sweep && typeof monster.sweep === 'object' ? { sweep: { range: Math.max(.3, Math.min(5, Number(monster.sweep.range) || 1.5)), arc: Math.max(20, Math.min(360, Number(monster.sweep.arc) || 140)) } } : {}),   // 不會被隊員的攻擊停住（安柏的雷電麻痺、路德的拳頭和大招）
    ...(Number.isFinite(+monster.knockMul) ? { knockMul: Math.max(0, Math.min(2, +monster.knockMul)) } : {}),   // 被打時擊退距離的倍率（1＝一般；0.4＝只微微後退；0＝不退）   // 被重擊時硬直幾秒（沒填用通用值 0.3）   // 不死：HP 歸零只會碎掉，30 秒後復活；要用火燒才會真的死（js/lifeform.js）
  }));
}
// 走路動畫（選填）：front 站著、walkFront 走路（沒有 side 時，往任何方向走都用這組）、
// side 側面走路（選填；sideFacing＝原圖朝哪邊，另一邊自動左右翻）
// 沒有 frames 的怪物（例如史萊姆）維持單張圖＋跳躍。
// ---- 衝撞型（鳥頭人）的行為數值：怪物編輯器與遊戲共用這份欄位表 ----
// [欄位, 編輯器標籤, 最小, 最大, 間距, 預設]；pct＝編輯器以 % 顯示
const CHARGER_FIELDS = [
  { key: 'noticeRange',     label: '注意範圍（格）',         min: 1,   max: 30,   step: .5,  def: 6 },
  { key: 'loseRange',       label: '放棄追擊距離（格）',     min: 2,   max: 40,   step: .5,  def: 12 },
  { key: 'idleMin',         label: '發呆最短（秒）',         min: .2,  max: 60,   step: .5,  def: 2.5 },
  { key: 'idleMax',         label: '發呆最長（秒）',         min: .2,  max: 60,   step: .5,  def: 5 },
  { key: 'wanderChance',    label: '發呆完去散步的機率 %',   min: 0,   max: 1,    step: .05, def: .4, pct: true },
  { key: 'wanderRadius',    label: '散步最遠（格）',         min: .5,  max: 15,   step: .5,  def: 3 },
  { key: 'wanderSpeedMul',  label: '散步速度 ×',             min: .05, max: 3,    step: .05, def: .45 },
  { key: 'noticeTime',      label: '發現後愣住（秒）',       min: 0,   max: 5,    step: .05, def: .45 },
  { key: 'chargeRange',     label: '幾格內才衝撞',           min: 1,   max: 20,   step: .5,  def: 7 },
  { key: 'chargeSpeed',     label: '衝撞速度（像素／秒）',   min: 20,  max: 800,  step: 10,  def: 210 },
  { key: 'chargeOvershoot', label: '衝過頭多衝（格）',       min: 0,   max: 10,   step: .1,  def: 1.2 },
  { key: 'huntSpeedMul',    label: '繞路追擊速度 ×',         min: .1,  max: 5,    step: .1,  def: 1.5 },
  { key: 'recoverHit',      label: '撞到人後喘氣（秒）',     min: 0,   max: 10,   step: .1,  def: .9 },
  { key: 'recoverMiss',     label: '沒撞到停頓（秒）',       min: 0,   max: 10,   step: .1,  def: .5 },
  { key: 'recoverWall',     label: '撞牆暈眩（秒）',         min: 0,   max: 10,   step: .1,  def: 1.2 },
  { key: 'knockback',       label: '撞飛距離（像素）',       min: 0,   max: 300,  step: 5,   def: 80 },
];
// 鑽地型：本體從洞口探出；手鎖定地面位置，出手前保留可閃避的預警。
const BURROW_FIELDS = [
  { key: 'noticeRange', label: '注意範圍（格）', min: 1, max: 30, step: .5, def: 14 },
  { key: 'hitRadius', label: '地底手命中半徑（格）', min: .3, max: 3, step: .1, def: 1.2 },
  { key: 'tunnelSpeed', label: '地底鑽行速度（格／秒）', min: .5, max: 10, step: .05, def: 1.75 },
  { key: 'windup', label: '地洞預警（秒）', min: .2, max: 4, step: .05, def: .8 },
  { key: 'handRise', label: '手鑽出到命中（秒）', min: .1, max: 1, step: .05, def: .2 },
  { key: 'handHold', label: '手停留（秒）', min: .1, max: 2, step: .05, def: .4 },
  { key: 'cooldown', label: '攻擊間隔（秒）', min: .5, max: 15, step: .1, def: 2.6 },
  { key: 'emergeTime', label: '本體出土／入土（秒）', min: .3, max: 3, step: .05, def: .75 },
];
// 虱目魚王（js/milkfish-king.js）：吃建築、吞隊友、吐東西砸人、吐核心
const MILKFISH_KING_FIELDS = [
  { key: 'noticeRange',    label: '甦醒距離（格）',               min: 2,   max: 30,  step: .5,  def: 8 },
  { key: 'leash',          label: '守備範圍（格，離原位）',       min: 3,   max: 40,  step: 1,   def: 14 },
  { key: 'eatSense',       label: '找建築吃的範圍（格）',         min: 1,   max: 20,  step: .5,  def: 7 },
  { key: 'chewTime',       label: '吃一個建築要嚼多久（秒）',     min: .2,  max: 5,   step: .1,  def: 1 },
  { key: 'bellyMax',       label: '肚子最多裝幾個建築',           min: 1,   max: 20,  step: 1,   def: 6 },
  { key: 'maxPrey',        label: '最多同時吞幾個隊友',           min: 0,   max: 4,   step: 1,   def: 2 },
  { key: 'holdTime',       label: '隊友含多久才吐出來（秒）',     min: 1,   max: 60,  step: .5,  def: 8 },
  { key: 'mateLandDamage', label: '隊友被吐出來摔傷（不會摔死）', min: 0,   max: 300, step: 1,   def: 25 },
  { key: 'mateStun',       label: '隊友摔暈幾秒',                 min: 0,   max: 10,  step: .1,  def: 2.5 },
  { key: 'spitRange',      label: '吐東西的距離（格）',           min: 2,   max: 20,  step: .5,  def: 9 },
  { key: 'spitWindup',     label: '吐之前鼓起來（秒）',           min: .2,  max: 3,   step: .05, def: .8 },
  { key: 'spitFlight',     label: '吐出去在空中飛（秒）',         min: .3,  max: 3,   step: .05, def: .9 },
  { key: 'spitCooldown',   label: '吐建築的間隔（秒）',           min: .5,  max: 20,  step: .5,  def: 3.5 },
  { key: 'spitRadius',     label: '砸到地上的範圍（格）',         min: .3,  max: 4,   step: .1,  def: 1.2 },
  { key: 'spitDamage',     label: '砸到人的傷害',                 min: 0,   max: 300, step: 1,   def: 30 },
  { key: 'coreSpitHp',     label: '每掉幾 % 血吐一次核心',        min: .05, max: 1,   step: .05, def: .33, pct: true },
  { key: 'coreOutTime',    label: '吐完核心喘氣幾秒',             min: .5,  max: 15,  step: .5,  def: 4 },
  { key: 'rushSpeedMul',   label: '衝回去吞核心的速度 ×',         min: .5,  max: 5,   step: .1,  def: 2.2 },
  { key: 'stepShake',      label: '腳步震動大小',                 min: 0,   max: 20,  step: .5,  def: 6 },
  { key: 'coreAtkMul',     label: '核心在肚子裡時攻擊力 ×',       min: 1,   max: 5,   step: .05, def: 1.5 },
  { key: 'acidPoolR',      label: '核心在肚子裡：腳下腐蝕池大小（格）', min: .3, max: 4, step: .1, def: 1.1 },
  { key: 'acidPoolLife',   label: '腐蝕池留在地上幾秒',           min: .5,  max: 30,  step: .5,  def: 5 },
  { key: 'acidPoolDps',    label: '腐蝕池每秒傷害（溫特、隊友）', min: 0,   max: 100, step: 1,   def: 8 },
  // 從水池登場（地圖有開才會用到，見 js/milkfish-king.js 的 MILKFISH_KING_MAPS）：溫特開槍打核心 → 震動 → 從水池竄出 → 落地
  { key: 'enrageHp',       label: '血量剩幾 % 以下暴怒',          min: 0,   max: 1,   step: .05, def: .5, pct: true },
  { key: 'enrageSpitCooldown', label: '暴怒時吐東西的間隔（秒）', min: .2,  max: 20,  step: .1,  def: 1 },
  { key: 'chargeCooldown', label: '衝撞：兩輪衝撞的間隔（秒）',  min: 1,   max: 60,  step: .5,  def: 7 },
  { key: 'chargeChain',    label: '衝撞：一輪連續衝幾次',         min: 1,   max: 6,   step: 1,   def: 2 },
  { key: 'chargeWindup',   label: '衝撞：衝之前蓄力（秒）',       min: .1,  max: 3,   step: .05, def: .6 },
  { key: 'chargeSpeed',    label: '衝撞：速度（像素／秒）',       min: 60,  max: 900, step: 10,  def: 320 },
  { key: 'chargeDist',     label: '衝撞：一次衝幾格',             min: 2,   max: 30,  step: .5,  def: 10 },
  { key: 'chargeDamage',   label: '衝撞：撞到人的傷害',           min: 0,   max: 300, step: 1,   def: 35 },
  { key: 'chargeKnock',    label: '衝撞：撞飛幾格',               min: 0,   max: 10,  step: .5,  def: 3 },
  // 追人（地圖設了 chase 才用，見 js/milkfish-king.js 的 MILKFISH_KING_MAPS）：以水池為中心幾格內的人都追；走不到就走到月台邊跳過去
  { key: 'chaseRadius',    label: '追擊：離水池幾格內的人都追',   min: 5,   max: 120, step: 1,   def: 50 },
  { key: 'jumpRange',      label: '追擊：最遠跳幾格',             min: 2,   max: 20,  step: .5,  def: 8 },
  { key: 'jumpWindup',     label: '追擊：起跳前蓄力（秒）',       min: .1,  max: 3,   step: .05, def: .5 },
  { key: 'jumpTime',       label: '追擊：跳在空中幾秒',           min: .3,  max: 4,   step: .05, def: 1 },
  { key: 'jumpHeight',     label: '追擊：跳多高（像素）',         min: 20,  max: 600, step: 10,  def: 150 },
  { key: 'jumpDamage',     label: '追擊：落地砸到人的傷害',       min: 0,   max: 300, step: 1,   def: 35 },
  { key: 'jumpSlamR',      label: '追擊：落地砸人的範圍（格）',   min: .3,  max: 6,   step: .1,  def: 1.8 },
  { key: 'jumpKnock',      label: '追擊：落地撞開幾格',           min: 0,   max: 10,  step: .5,  def: 2 },
  { key: 'coreHp',         label: '牠守的核心血量（地圖難度 1，越難照比例加）', min: 100, max: 20000, step: 100, def: 2000 },
  { key: 'coreShield',     label: '核心護盾：牠活著時核心少受幾 % 傷害', min: 0, max: 1, step: .05, def: .85, pct: true },
  { key: 'introRumble',    label: '登場：竄出前震動幾秒',         min: 0,   max: 8,   step: .1,  def: 2.2 },
  { key: 'introShake',     label: '登場：竄出前震動大小',         min: 0,   max: 16,  step: .5,  def: 7 },
  { key: 'introLeapTime',  label: '登場：竄出後在空中幾秒',       min: .3,  max: 4,   step: .05, def: 1.2 },
  { key: 'introLeapHeight',label: '登場：跳多高（像素）',         min: 20,  max: 600, step: 10,  def: 180 },
  { key: 'introLandShake', label: '登場：落地震動大小',           min: 0,   max: 16,  step: .5,  def: 12 },
];
function validMilkfishKingCfg(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const f of MILKFISH_KING_FIELDS) {
    const n = Number(src[f.key]); out[f.key] = Number.isFinite(n) ? Math.max(f.min, Math.min(f.max, n)) : f.def;
  }
  out.bellyMax = Math.round(out.bellyMax); out.maxPrey = Math.round(out.maxPrey);
  return out;
}
function validBurrowCfg(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const f of BURROW_FIELDS) {
    const n = Number(src[f.key]); out[f.key] = Number.isFinite(n) ? Math.max(f.min, Math.min(f.max, n)) : f.def;
  }
  return out;
}
function validChargerCfg(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const f of CHARGER_FIELDS) {
    const n = Number(src[f.key]);
    out[f.key] = Number.isFinite(n) ? Math.max(f.min, Math.min(f.max, n)) : f.def;
  }
  if (out.idleMax < out.idleMin) out.idleMax = out.idleMin;
  return out;
}
// ---- 飄浮射擊型（珍珠小童）的行為數值 ----
const SHOOTER_FIELDS = [
  { key: 'noticeRange',      label: '注意範圍（格）',         min: 1,   max: 30,  step: .5,  def: 7 },
  { key: 'loseRange',        label: '放棄追擊距離（格）',     min: 2,   max: 40,  step: .5,  def: 12 },
  { key: 'shootRange',       label: '射程（格）',             min: 1,   max: 15,  step: .5,  def: 5 },
  { key: 'keepDistance',     label: '太近就後退（格）',       min: 0,   max: 10,  step: .5,  def: 2.5 },
  { key: 'retreatSpeedMul',  label: '後退速度 ×',             min: 0,   max: 3,   step: .1,  def: .8 },
  { key: 'hover',            label: '浮空高度（像素）',       min: 0,   max: 60,  step: 2,   def: 16 },
  { key: 'windup',           label: '噴之前蓄力（秒）',       min: 0,   max: 3,   step: .05, def: .5 },
  { key: 'cooldown',         label: '每次噴的間隔（秒）',     min: .2,  max: 15,  step: .1,  def: 2.4 },
  { key: 'angryCooldownMul', label: '生氣時間隔 ×',           min: .1,  max: 2,   step: .05, def: .75 },
  { key: 'pearlSpeed',       label: '珍珠速度（像素／秒）',   min: 40,  max: 900, step: 10,  def: 240 },
  { key: 'pearlCount',       label: '一次噴幾顆',             min: 1,   max: 7,   step: 1,   def: 1 },
  { key: 'pearlSpread',      label: '多顆時散開角度（度）',   min: 0,   max: 90,  step: 2,   def: 14 },
  { key: 'wanderRadius',     label: '閒晃最遠（格）',         min: .5,  max: 10,  step: .5,  def: 2.5 },
  { key: 'wanderSpeedMul',   label: '閒晃速度 ×',             min: .05, max: 3,   step: .05, def: .7 },
  { key: 'idleMin',          label: '發呆最短（秒）',         min: .2,  max: 30,  step: .5,  def: 1.5 },
  { key: 'idleMax',          label: '發呆最長（秒）',         min: .2,  max: 30,  step: .5,  def: 3.5 },
];
// ---- 迴力鏢型（夯吉寶）：丟出小順順宮帽，飛到盡頭再飛回自己身上（js/hangi-bao.js）----
const BOOMERANG_FIELDS = [
  { key: 'noticeRange',     label: '注意範圍（格）',         min: 1,   max: 30,  step: .5,  def: 7 },
  { key: 'loseRange',       label: '放棄追擊距離（格）',     min: 2,   max: 40,  step: .5,  def: 12 },
  { key: 'throwRange',      label: '丟帽子的距離（格）',     min: 1,   max: 15,  step: .5,  def: 4.5 },
  { key: 'keepDistance',    label: '太近就後退（格）',       min: 0,   max: 10,  step: .5,  def: 2 },
  { key: 'retreatSpeedMul', label: '後退速度 ×',             min: 0,   max: 3,   step: .1,  def: .8 },
  { key: 'windup',          label: '丟之前的準備（秒）',     min: 0,   max: 3,   step: .05, def: .35 },
  { key: 'cooldown',        label: '帽子回來後再丟的間隔（秒）', min: .2, max: 10, step: .1, def: 1.6 },
  { key: 'capSpeed',        label: '帽子飛行速度',           min: 40,  max: 800, step: 10,  def: 260 },
  { key: 'returnSpeedMul',  label: '飛回來的速度 ×',         min: .3,  max: 3,   step: .05, def: 1.15 },
  { key: 'wanderRadius',    label: '閒晃範圍（格）',         min: .5,  max: 10,  step: .5,  def: 2.5 },
  { key: 'wanderSpeedMul',  label: '閒晃速度 ×',             min: .1,  max: 2,   step: .1,  def: .6 },
  { key: 'idleMin',         label: '發呆最短（秒）',         min: .2,  max: 30,  step: .5,  def: 1 },
  { key: 'idleMax',         label: '發呆最長（秒）',         min: .2,  max: 30,  step: .5,  def: 3 },
];
function validBoomerangCfg(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const f of BOOMERANG_FIELDS) {
    const n = Number(src[f.key]);
    out[f.key] = Number.isFinite(n) ? Math.max(f.min, Math.min(f.max, n)) : f.def;
  }
  if (out.idleMax < out.idleMin) out.idleMax = out.idleMin;
  return out;
}
function validShooterCfg(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = {};
  for (const f of SHOOTER_FIELDS) {
    const n = Number(src[f.key]);
    out[f.key] = Number.isFinite(n) ? Math.max(f.min, Math.min(f.max, n)) : f.def;
  }
  if (out.idleMax < out.idleMin) out.idleMax = out.idleMin;
  out.pearlCount = Math.round(out.pearlCount);
  return out;
}
// 狀態圖：normal／half／closed（眨眼）、angry／angryHalf（生氣）、pearl（子彈）等，值都是圖片路徑
function validMonsterArt(art) {
  if (!art || typeof art !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(art)) if (typeof v === 'string' && v) out[k] = v;
  return Object.keys(out).length ? out : null;
}
function validMonsterFrames(frames) {
  if (!frames || typeof frames !== 'object') return null;
  const list = v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && x);
  const front = typeof frames.front === 'string' ? frames.front : '';
  const walkFront = list(frames.walkFront), walkBack = list(frames.walkBack), side = list(frames.side), idle = list(frames.idle), attack = list(frames.attack), blink = list(frames.blink);
  const points = v => (Array.isArray(v) ? v : []).filter(q => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map(q => [+q[0], +q[1]]);
  const eyes = points(frames.eyes), idleEyes = points(frames.idleEyes);
  if (!front && !walkFront.length && !side.length) return null;
  return { front: front || walkFront[0] || side[0], walkFront: walkFront.length ? walkFront : [front || side[0]],
    // walkFacing：站姿／走路圖本身朝哪邊（例如生命體朝左）；往另一邊走時左右翻。沒填＝正面圖，不翻
    ...(frames.walkFacing === 'left' || frames.walkFacing === 'right' ? { walkFacing: frames.walkFacing } : {}),
    ...(side.length ? { side, sideFacing: frames.sideFacing === 'right' ? 'right' : 'left' } : {}),
    // back／walkBack：背面（斜後）站姿與走路圖（例如魚頭君往上走時露出魚肉）；backFacing＝原圖朝哪邊
    ...(walkBack.length ? { back: typeof frames.back === 'string' && frames.back ? frames.back : walkBack[0], walkBack, backFacing: frames.backFacing === 'left' ? 'left' : 'right' } : {}),
    // idle 站著不動時的動畫（例如鳥頭人轉眼睛）；idleFacing＝原圖朝哪邊；idleFps＝每秒幾張
    ...(idle.length ? { idle, idleFacing: frames.idleFacing === 'right' ? 'right' : 'left', idleFps: Math.max(.5, Math.min(24, Number(frames.idleFps) || 4)) } : {}),
    // eyes／idleEyes：眼睛在原圖上的像素座標（正面圖／發呆圖），鎖定目標時眼睛閃光用
    ...(eyes.length ? { eyes } : {}), ...(idleEyes.length ? { idleEyes } : {}),
    // blink：站著不動時每隔幾秒眨一次眼（2 張：半閉、全閉）
    ...(blink.length ? { blink } : {}),
    // attack：揮手攻擊動畫（3 張：舉手、揮出、收手；4 張：半舉、高舉蓄力、揮下、收回）
    // attackFacing＝原圖往哪邊揮，目標在另一邊時左右翻；圖可以比站姿大（以腳底中央對齊）
    ...(attack.length ? { attack, attackFacing: frames.attackFacing === 'left' ? 'left' : 'right' } : {}),
    // attackRig：揮手時「即時轉動手臂」，比換圖流暢。body＝沒有那隻手的身體、arm＝只有那隻手（兩張跟站姿圖同尺寸）
    // pivot＝肩膀在圖上的位置、rest＝手臂平常的角度、angles＝[半舉, 高舉, 揮下] 的角度（0＝往右、90＝往下、180＝往左、270＝往上）
    ...(validAttackRig(frames.attackRig) ? { attackRig: validAttackRig(frames.attackRig) } : {}) };
}
function validAttackRig(r) {
  if (!r || typeof r.body !== 'string' || typeof r.arm !== 'string') return null;
  const n = (v, d) => Number.isFinite(+v) ? +v : d;
  const pivot = Array.isArray(r.pivot) ? [n(r.pivot[0], 0), n(r.pivot[1], 0)] : [0, 0];
  const angles = Array.isArray(r.angles) && r.angles.length >= 3 ? r.angles.slice(0, 3).map(a => n(a, 0)) : null;
  if (!angles) return null;
  return { body: r.body, arm: r.arm, pivot, rest: n(r.rest, 90), angles, facing: r.facing === 'left' ? 'left' : 'right' };
}
function monsterFrameFiles(monster) {
  const f = monster.frames; if (!f) return [];
  return [...new Set([f.front, ...f.walkFront, ...(f.back ? [f.back] : []), ...(f.walkBack || []), ...(f.side || []), ...(f.idle || []), ...(f.attack || []), ...(f.blink || []), ...(f.attackRig ? [f.attackRig.body, f.attackRig.arm] : [])])];
}
function monsterCatalog(useBrowserDraft = false) {
  if (useBrowserDraft) {
    try {
      const saved = validMonsterCatalog((typeof DraftSync !== 'undefined' ? DraftSync.load(MONSTER_STORAGE_KEY, MONSTERS_DEFAULT, { label: '怪物' }) : JSON.parse(localStorage.getItem(MONSTER_STORAGE_KEY) || 'null')));   // 編輯器裡：暫存和專案檔三方合併（js/draft-sync.js）
      if (saved.length) {
        for (const monster of validMonsterCatalog(MONSTERS_DEFAULT)) {
          const own = saved.find(m => m.id === monster.id);
          if (!own) saved.push(monster);
          else {
            if (monster.frames) own.frames = monster.frames;   // 走路動畫、行為模式不在編輯器裡改，一律用檔案的設定
            if (monster.behavior) own.behavior = monster.behavior;
            if (monster.art) own.art = monster.art;   // 狀態圖不在編輯器裡改
            if (monster.shooter && !own.shooter) own.shooter = monster.shooter;
            if (monster.boomerang && !own.boomerang) own.boomerang = monster.boomerang;
            if (monster.hitSound) own.hitSound = monster.hitSound;     // 音效不在編輯器裡改，一律用檔案的設定
            if (monster.deathSound) own.deathSound = monster.deathSound;
            if (monster.charger && !own.charger) own.charger = monster.charger;   // 舊暫存還沒有行為數值
            if (monster.burrow && !own.burrow) own.burrow = monster.burrow;
            if (String(own.sprite).startsWith('images/monster/鳥頭人/')) own.sprite = monster.sprite;   // 2026-10-11 圖片改成英文檔名
          }
        }
        return saved;
      }
    } catch (_) {}
  }
  return validMonsterCatalog(MONSTERS_DEFAULT);
}
function monsterChoices(map, catalog) {
  const available = new Set(catalog.map(monster => monster.id));
  const mix = Array.isArray(map && map.monsterMix) ? map.monsterMix : [];
  const choices = mix.filter(item => available.has(item.id) && Number(item.weight) > 0)
    .map(item => ({ id: item.id, weight: Number(item.weight) }));
  if (choices.length) return choices;
  const fallback = available.has('slime') ? 'slime' : catalog[0]?.id;
  return fallback ? [{ id: fallback, weight: 1 }] : [];
}
function chooseMonster(map, catalog, random = Math.random()) {
  const choices = monsterChoices(map, catalog);
  let roll = random * choices.reduce((sum, item) => sum + item.weight, 0);
  for (const item of choices) {
    roll -= item.weight;
    if (roll < 0) return catalog.find(monster => monster.id === item.id) || catalog[0];
  }
  return catalog[0];
}
