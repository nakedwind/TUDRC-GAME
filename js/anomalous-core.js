/* ===== 異質核心 =====
   - 沉睡：立在地上，慢慢召喚異質體（跟以前一樣）。
   - 甦醒：只有溫特開槍打中、或阿瓦倫靠近才會醒來（哨兵不會去打沉睡的核心）——浮到空中載浮載沉、發光、
           飄出黑色與紫色粒子，腳下出現腐蝕痕跡（溫特和哨兵站上去會扣血；阿瓦倫、異質體免疫）。
   - 第一階段：甦醒後召喚更多異質體。
   - 第二階段：血量剩一半以下，召喚得更多、更快，召喚出來的異質體也跑得更快。
   - 被打破：核心碎裂成好幾塊飛散（碎片、閃光、衝擊波、紫黑粒子）。
   數值都在下面的 CORE 表格。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const CORE = applyBossSettings('CORE', {
  image: 'images/background/Anomalous-Core.png',
  w: 80, h: 120,                 // 圖片大小（像素）
  hp: 600,                       // 每一級難度的血量
  reward: 100,                   // 每一級難度的結晶獎勵
  wakeAvarenCells: 0,            // 阿瓦倫走到幾格內，核心就會醒來；0＝關掉（現在只有溫特開槍打核心才會叫醒它）
  float: { height: 18, bob: 5, rise: .9 },   // 甦醒後浮起的高度、上下飄動幅度、浮起需要幾秒
  pool: { r: 46, dps: 8 },       // 腳下腐蝕痕跡：半徑（像素）、每秒傷害
  phase2At: .5,                  // 血量比例低於多少進入第二階段
  maxEnemies: 60,                // 場上異質體上限
  spawn: {                       // every＝每隔幾秒召喚一批（最短～最長）；group＝一批幾隻；speed＝召喚出的怪物速度倍率
    dormant: { every: [2.6, 6.8], group: [1, 3], speed: 1 },
    phase1:  { every: [1.8, 3.6], group: [2, 4], speed: 1 },
    phase2:  { every: [1.1, 2.4], group: [3, 5], speed: 1.35 },
  },
  shards: 11,                    // 打破時碎成幾塊
});
const coreImg = new Image(); coreImg.src = CORE.image;
const randRange = ([lo, hi]) => lo + Math.random() * (hi - lo);

function seedCores() {
  G.cores = []; G.coreShards = [];
  if (MAP_SAFE || (typeof practiceOn === 'function' && practiceOn())) return;   // 訓練室沒有異質核心
  const map = typeof MAP !== 'undefined' ? MAP : {};
  if (map.noCores) return;   // 地圖設定「不放異質核心」：怪物改由 updateCorelessSpawns 慢慢冒（沒設怪物上限＝不生怪）
  const difficulty = Math.max(1, Math.min(5, Number(map.difficulty) || 1));
  const count = Math.max(1, Math.min(20, Math.floor(Number(map.coreCount) || difficulty)));
  // 從地圖編輯器指定的候選點抽取；沒畫候選點就從會生怪的黑暗處隨機挑
  const marked = Array.isArray(map.coreSpots) && map.coreSpots.length
    ? map.coreSpots.map(key => key.split(',').map(Number)) : darkMonsterSpawnCells();
  const seen = new Set();
  const cells = marked.filter(([c, r]) => {
    const key = c + ',' + r;
    if (seen.has(key) || !inGrid(c, r) || spawnWallAt(c, r) || G.grid[key]) return false;   // spawnWallAt：2 樓的點看 2 樓碰撞（js/pathfinding.js）
    seen.add(key); return true;
  });
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  // 一定要出現的候選點（地圖的 "coreFixed": ["欄,列", …]，要同時是 coreSpots 裡的點）排最前面，其餘的照抽
  const fixed = new Set(Array.isArray(map.coreFixed) ? map.coreFixed : []);
  if (fixed.size) cells.sort((a, b) => fixed.has(b.join(',')) - fixed.has(a.join(',')));
  for (let i = 0; i < Math.min(count, cells.length); i++) {
    const [c, r] = cells[i];
    const [x, y] = center(c, r);
    const hp = CORE.hp * difficulty;
    G.cores.push({ x, y, floor: spawnFloorAt(c, r), hp, maxhp: hp, lastHp: hp, dead: false,   // floor：在幾樓（js/pathfinding.js）
      awake: false, phase: 0, awakeT: 0,
      timer: 1.8 + i * .7 + Math.random() * 2.4, reward: CORE.reward * difficulty, moteT: 0, hitT: 0, seed: Math.random() * 10 });
  }
}
// 這一格有沒有「地板」：地圖編輯器的任何一層有畫東西，或被素材蓋到。沒鋪東西的黑色空白區不算（換地圖才重算）
let floorCellsCache = { map: null, set: null };
function mapFloorCells() {
  if (floorCellsCache.map === MAP && floorCellsCache.set) return floorCellsCache.set;
  const set = new Set();
  for (const layer of Object.values((MAP && MAP.layers) || {})) if (layer) for (const k of Object.keys(layer)) if (layer[k]) set.add(k);
  for (const st of (MAP && MAP.stamps) || []) {
    const t = mapTileById(st.id); if (!t) continue;
    const c0 = st.c + Math.round((st.ox || 0) / CELL), r0 = st.r + Math.round((st.oy || 0) / CELL);   // 微調過的物件：照圖實際蓋到的格子
    for (let dc = 0; dc < mapStampW(st, t); dc++) for (let dr = 0; dr < mapStampH(st, t); dr++) set.add((c0 + dc) + ',' + (r0 + dr));
  }
  floorCellsCache = { map: MAP, set };
  return set;
}
// 生怪用的「走得到營地」：跟流場一樣從營地往外走，但門不管開關都當成走得過去（門後的房間也會生怪，等門打開再衝出來）
function spawnReachCells() {
  const doorCells = new Set();
  if (typeof mapDoors !== 'undefined') for (const d of mapDoors) for (const k of d.own || []) doorCells.add(k);
  const blocked = (c, r) => isWall(c, r) && !doorCells.has(c + ',' + r);
  const seen = new Set(), q = [];
  const seed = (c, r) => { const k = c + ',' + r; if (inGrid(c, r) && !blocked(c, r) && !seen.has(k)) { seen.add(k); q.push([c, r]); } };
  if (campCells.size) campCells.forEach(k => seed(...k.split(',').map(Number)));
  else {   // 沒有營地（例如新手區）：從溫特、隊員站的地方往外走；最下面一排也照舊當起點
    for (const o of [G.player, ...G.towers]) if (o) seed(Math.floor(o.x / CELL), Math.floor(o.y / CELL));
    for (let c = 0; c < COLS; c++) seed(c, ROWS - 1);
  }
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    for (const [dc, dr] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) seed(c + dc, r + dr);
  }
  return seen;
}
// 深水裡不生怪：地面怪物生在水裡會在水中走來走去（已經在深水裡的怪物不受深水擋路，js/enemy-ai.js 的 enemyBlocked）。
// 照「現在」的水位：抽水抽成淺水時一般深水區照樣能生，永遠深水不行（js/swim-ring.js 的 deepWaterBlocksCell）
const spawnInDeepWater = (c, r) => typeof deepWaterBlocksCell === 'function' && deepWaterBlocksCell(c, r);
function darkMonsterSpawnCells() {
  // 地圖編輯器畫了「👾 怪物出生區」：只從那些格子生（優先挑暗的，全部都被照亮就照樣從那裡生）
  const zone = MAP && Array.isArray(MAP.spawnZone) && MAP.spawnZone.length ? MAP.spawnZone : null;
  if (zone) return zoneSpawnCells(zone);
  const floor = mapFloorCells(), reach = spawnReachCells();
  const recent = new Set((G.recentMonsterSpawns || []).slice(-12));
  const candidates = [], fallback = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const key = c + ',' + r;
    if (isWall(c, r) || G.grid[key] || spawnInDeepWater(c, r) || (typeof escalatorNoMonsterCell === 'function' && escalatorNoMonsterCell(c, r))) continue;   // 手扶梯和旁邊 1 格不生怪（js/escalators.js）
    // 要走得到營地才生怪：被牆圍死的區塊不生；門（開著關著都一樣）、鐵門、可打破的牆、障礙物都算走得過去
    if (!reach.has(key)) continue;
    if (!floor.has(key)) continue;   // 沒鋪地板的黑色空白區（地圖邊緣）不生怪
    const [x, y] = center(c, r);
    if (typeof inHiddenArea === 'function' && inHiddenArea(x, y)) continue;   // 還沒炸開的隱藏區不生怪（js/breakable-walls.js）
    if (G.player && Math.hypot(x - G.player.x, y - G.player.y) < CELL * 4) continue;
    if (G.towers.some(t => t.hp > 0 && Math.hypot(x - t.x, y - t.y) < CELL * 3)) continue;
    if (!cellLit(c, r) || MAP.noDark) {   // 不要黑幕的地圖（MAP.noDark）：整張都是亮的，哪裡都可以生
      fallback.push([c, r]);
      if (!recent.has(key) && !G.enemies.some(e => Math.hypot(x - e.x, y - e.y) < CELL * 1.5)) candidates.push([c, r]);
    }
  }
  return candidates.length ? candidates : fallback;
}
function coreSpawnRule(core) {
  const rule = !core.awake ? CORE.spawn.dormant : core.phase === 2 ? CORE.spawn.phase2 : CORE.spawn.phase1;
  const rate = difficultyOf('spawnRate');   // 難度的怪物出現量（怪物編輯器 🎚️ 難度）：召喚間隔跟著拉長
  return { ...rule, every: [rule.every[0] / rate, rule.every[1] / rate] };
}
// 地圖設定的「場上怪物上限」（MAP.maxEnemies，地圖編輯器填）：有填就照這張地圖的，不乘難度
const mapMaxEnemies = () => (typeof MAP !== 'undefined' && MAP && Number(MAP.maxEnemies) > 0 ? Math.floor(Number(MAP.maxEnemies)) : 0);
const coreMaxEnemies = () => (typeof finalStageMaxEnemies === 'function' && finalStageMaxEnemies()) || mapMaxEnemies() || (isNewbieMap() && NEWBIE_START.maxEnemies ? NEWBIE_START.maxEnemies : Math.max(4, Math.round(CORE.maxEnemies * difficultyOf('spawnRate'))));   // 最終關卡另外設上限（js/final-stage.js）   // 場上異質體上限（新手區另外設，data/balance.js 的 NEWBIE_START）
function spawnCoreGroup(core, cap = Infinity) {   // cap：這次最多再生幾隻（打完不再補的地圖用）
  const cells = (typeof finalStageSpawnCells === 'function' && finalStageSpawnCells(core)) || darkMonsterSpawnCells();   // 最終關卡：怪物從核心旁邊冒出來（js/final-stage.js）
  if (!cells.length) return;
  const rule = coreSpawnRule(core);
  const want = Math.round(randRange([rule.group[0], rule.group[1] + .99]) - .49);
  const count = Math.min(want, cap, coreMaxEnemies() - G.enemies.length - (typeof burrowLurkerCount === 'function' ? burrowLurkerCount() : 0), cells.length);
  for (let i = 0; i < count; i++) {
    const index = Math.floor(Math.random() * cells.length), [c, r] = cells.splice(index, 1)[0];
    const [x, y] = center(c, r);
    let spec = chooseMonster(MAP, typeof finalStageCatalog === 'function' ? finalStageCatalog(ACTIVE_MONSTERS) : ACTIVE_MONSTERS);   // 最終關卡的塔防波次：不出 BOSS（js/final-stage.js）
    if (typeof poolBossSpawnSpec === 'function') spec = poolBossSpawnSpec(spec, x, y);   // 池核 BOSS 開戰後：牠附近 8 成生小丑魚幼體（js/pool-boss.js）
    const wet = typeof aquaSpawnSpot === 'function' ? aquaSpawnSpot(spec) : null;   // 魚頭君、虱目魚小子、小虱目魚小子、比基尼小丑魚：有機會改生在深水裡、在水裡游（js/water-monsters.js）
    if (wet) { const m = createMonster(spec, wet.x, wet.y); aquaSpawned(m); if (typeof rollEliteMob === 'function') rollEliteMob(m); G.enemies.push(m); continue; }   // rollEliteMob：有機率是菁英體（js/elite-mob.js）
    const spot = spec.behavior === 'burrow' ? burrowMouseSpawnPosition(x, y) : { x, y };
    if (!spot) continue;
    const m = createMonster(spec, spot.x, spot.y);
    if (hasFloors) m.floor = spawnFloorAt(c, r);   // 從出生區生的：照那一格的樓層（不看旁邊的人）
    m.speed *= rule.speed;   // 第二階段：召喚出的異質體跑得更快
    if (typeof finalStageBuff === 'function') finalStageBuff(m);   // 最終關卡：體型、攻擊力加強（js/final-stage.js）
    if (typeof rollEliteMob === 'function') rollEliteMob(m);   // 有機率是菁英體：更大、更慢、更痛、更耐打（js/elite-mob.js）
    G.enemies.push(m);
    G.recentMonsterSpawns = G.recentMonsterSpawns || [];
    G.recentMonsterSpawns.push(c + ',' + r);
    if (G.recentMonsterSpawns.length > 18) G.recentMonsterSpawns.shift();
  }
}

// ---- 甦醒與階段 ----
function wakeCore(core, quiet = false) {   // quiet：不跳「核心甦醒」的提示和橫幅（最終關卡點亮核心時自己會跳，js/final-stage.js）
  if (core.awake || core.dead) return;
  if (typeof finalStageCoreLocked === 'function' && finalStageCoreLocked(core)) return;   // 最終關卡還沒輪到的暗核心：叫不醒（js/final-stage.js）
  core.awake = true; core.phase = 1; core.awakeT = 0;
  core.timer = Math.min(core.timer, .8);   // 醒來後很快就召喚第一批
  // 腳下的腐蝕痕跡：沿用阿瓦倫腐蝕池（扣溫特與哨兵的血、哨兵會避開、冒黑霧），但不傷異質體
  const blobs = [];
  for (let i = 0; i < 4; i++) blobs.push({ dx: (Math.random() * 2 - 1) * CORE.pool.r * .5, dy: (Math.random() * 2 - 1) * CORE.pool.r * .35, rr: CORE.pool.r * (.55 + Math.random() * .5) });
  core.pool = { x: core.x, y: core.y + 8, floor: core.floor || 0, r: CORE.pool.r, t: 999, t0: 999, dps: CORE.pool.dps, blobs, fizz: 0, noEnemy: true, fromCore: true };
  (G.acidPools = G.acidPools || []).push(core.pool);
  core.scorch = null; keepCoreScorch(core);
  // 甦醒表演：紫色衝擊波、黑紫霧、附近震動
  G.effects.push({ ring: true, x: core.x, y: core.y, r: 8, r2: 90, life: .5, life0: .5, color: '#b56bff' });
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.6, sp = 8 + Math.random() * 16;
    pushCorrosionMist(core.x + (Math.random() * 2 - 1) * 14, core.y + (Math.random() * 2 - 1) * 6, Math.cos(a) * sp, Math.sin(a) * sp);
  }
  nearbyImpact(core.x, core.y, 5, 0);
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', core.x, core.y, .7, 'core-wake');
  if (!quiet) {
    flash('異質核心甦醒了！', core.x, core.y - CORE.h, '#d69bff');
    systemNotice('異質核心甦醒了！異質體開始大量湧出', true);
    if (typeof coreBanner === 'function') coreBanner('異質核心甦醒了', '異質體狂暴化，正衝回核心身邊！');
  }   // 畫面中間的大橫幅（js/core-frenzy.js）
  if (typeof openAutoDoors === 'function') openAutoDoors('core-awake');   // 地圖上的自動門跟著打開
}
function enterPhase2(core) {
  core.phase = 2;
  G.effects.push({ ring: true, x: core.x, y: core.y, r: 10, r2: 130, life: .6, life0: .6, color: '#ff5fd2' });
  G.effects.push({ ring: true, x: core.x, y: core.y, r: 6, r2: 80, life: .4, life0: .4, color: '#ffffff' });
  addLightFlash('core', core.x, core.y - 40, .6);
  nearbyImpact(core.x, core.y, 7, .05);
  flash('核心狂暴化！', core.x, core.y - CORE.h, '#ff7ae0');
  if (G.finalStage) return;   // 最終關卡：每一波都會遇到，只閃字、不跳提示和橫幅
  systemNotice('異質核心進入第二階段！異質體更多、更快', true);
  if (typeof coreBanner === 'function') coreBanner('核心進入第二階段', '異質體更多、更快', '#ff7ae0');
}
// 腐蝕痕跡的焦痕要一直留著（焦痕本身會倒數消失，這裡持續補時間；被擠出清單就重新加回）
function keepCoreScorch(core) {
  const st = SCORCH.styles.corrosion;
  if (!core.scorch || !(G.scorchMarks || []).includes(core.scorch)) {
    addScorchMark(core.pool.x, core.pool.y, CORE.pool.r, core.pool, 'corrosion');
    core.scorch = G.scorchMarks[G.scorchMarks.length - 1];
  }
  core.scorch.t = Math.max(core.scorch.t, st.life - .3);
}

// 不放異質核心的地圖（地圖設定「不放異質核心」MAP.noCores，例如 F307 的月湖）：
// 有填怪物上限（MAP.maxEnemies）就照「還沒醒的核心」的速度從暗處慢慢冒怪（種類照這張地圖的怪物組合），最多那麼多隻、打掉了會再補；
// 沒填上限＝完全不生怪。沒有核心，所以不會打完就結算。
function updateCorelessSpawns(dt) {
  if (MAP_SAFE || !MAP || !MAP.noCores || !mapMaxEnemies() || (typeof practiceOn === 'function' && practiceOn())) return;
  const ghost = { awake: false, phase: 0 };   // 當成一顆沒醒的核心：用它的召喚間隔、一批幾隻
  if (G.corelessT == null) G.corelessT = 1.5;   // 進地圖 1.5 秒後冒第一批
  if ((G.corelessT -= dt) > 0) return;
  if (G.enemies.length + (typeof burrowLurkerCount === 'function' ? burrowLurkerCount() : 0) < coreMaxEnemies()) {
    if (MAP.noRespawn) {   // 打完不再補：總共只有「怪物上限」那麼多隻，打掉幾隻就少幾隻（離開再回來也一樣）
      const before = G.enemies.length, left = corelessLeft() - G.enemies.filter(e => e.corelessMap === MAP.id && !e.dead).length;
      if (left > 0) spawnCoreGroup(ghost, left);
      for (const e of G.enemies.slice(before)) e.corelessMap = MAP.id;   // 記下是這張地圖「限量」生的，打倒時才扣數量（js/combat-feel.js 的 onEnemyDeath）
    } else spawnCoreGroup(ghost);
  }
  G.corelessT = randRange(coreSpawnRule(ghost).every);
}
// ---- 打完不再補的地圖（地圖設定「怪物打完不再補」MAP.noRespawn）：每張地圖打倒過幾隻，記在存檔裡 ----
// 「開始新遊戲」會清掉（js/new-game.js 的 progressKeys）
const CORELESS_KILLED_KEY = 'tudrc_coreless_killed_v1';
function readCorelessKilled() { try { return JSON.parse(localStorage.getItem(CORELESS_KILLED_KEY) || '{}') || {}; } catch (_) { return {}; } }
// 這張地圖還剩幾隻沒打倒（包括場上活著的）
function corelessLeft() { return Math.max(0, mapMaxEnemies() - (Number(readCorelessKilled()[MAP.id]) || 0)); }
// 限量生的怪物被打倒：這張地圖的「打倒過幾隻」加 1
function corelessEnemyKilled(e) {
  if (!e || !e.corelessMap || e.corelessCounted || PREVIEW) return;
  e.corelessCounted = true;
  const all = readCorelessKilled(); all[e.corelessMap] = (Number(all[e.corelessMap]) || 0) + 1;
  try { localStorage.setItem(CORELESS_KILLED_KEY, JSON.stringify(all)); } catch (_) {}
}
function updateCores(dt) {
  updateCorelessSpawns(dt);
  if (typeof eliteShieldCores === 'function') eliteShieldCores();   // 菁英怪活著：核心少受傷（js/elite-bird-head.js）
  if (typeof capKingShieldCore === 'function') capKingShieldCore();   // 大夯吉寶活著：核心少受傷（js/elite-cap-king.js）
  if (typeof lqShieldCore === 'function') lqShieldCore();   // 絲瓜女王活著：掉在地上的核心少受傷（js/loofah-queen.js）
  if (typeof mkShieldCore === 'function') mkShieldCore();   // 虱目魚王活著：吐出來的核心少受傷（js/milkfish-king.js）
  if (typeof bossCoreShieldCores === 'function') bossCoreShieldCores();   // 有 BOSS 守的核心：補護盾、BOSS 活著就打不破（js/boss-core-link.js）
  for (const core of G.cores) {
    if (core.dead) continue;
    if (core.hitT > 0) core.hitT -= dt;
    if (core.hp < core.lastHp) {
      core.struck = true;   // 被打過（泡在水裡、沉睡中沒扣到血也算）：魚頭王看這個決定要不要登場（js/fish-king.js）
      if (core.awake && !core.hidden && !core.carried && !(typeof poolCoreSubmerged === 'function' && poolCoreSubmerged(core))) core.hitT = .16;   // 泡在深水裡（js/pool-tide.js）：也不會受傷
      else core.hp = core.lastHp;   // 沉睡中不會受傷（只有溫特的槍能叫醒它，見 game.js）；躲在順順宮帽裡、抱在珍珠大童身上也不會（js/elite-cap-king.js、js/pearl-elder.js 自己扣）
    }
    core.lastHp = core.hp;
    if (CORE.wakeAvarenCells > 0 && !core.awake && !core.hidden && !core.carried && G.towers.some(t => t.type === 'avaren' && t.hp > 0 && Math.hypot(t.x - core.x, t.y - core.y) <= CORE.wakeAvarenCells * CELL)) wakeCore(core);   // carried：抱在珍珠大童身上（js/pearl-elder.js）
    if (core.awake && !core.hidden && !core.carried) {   // 躲在順順宮帽裡、抱在珍珠大童身上：不冒粒子、沒有腐蝕痕跡（js/elite-cap-king.js、js/pearl-elder.js）
      core.awakeT += dt;
      if (core.phase === 1 && core.hp > 0 && core.hp <= core.maxhp * CORE.phase2At) enterPhase2(core);   // 一擊打破時不再跳第二階段
      keepCoreScorch(core);
      core.pool.t = 999;
      core.moteT -= dt;
      while (core.moteT <= 0) {   // 黑色、紫色粒子從核心周圍飄出
        core.moteT += core.phase === 2 ? .05 : .09;
        const lift = coreLift(core), a = Math.random() * Math.PI * 2, rr = 10 + Math.random() * 26;
        const dark = Math.random() < .45, L = .9 + Math.random() * .9;
        G.effects.push({ coreMote: true, dark, x: core.x + Math.cos(a) * rr, y: core.y - 50 - lift + Math.sin(a) * rr * 1.3,
          vx: Math.cos(a) * (6 + Math.random() * 14), vy: -(10 + Math.random() * 22), r: 1.4 + Math.random() * 2.4, life: L, life0: L });
      }
    }
    if (typeof tutorialHoldsSpawns === 'function' && tutorialHoldsSpawns()) continue;
    if (typeof finalStageHoldsSpawns === 'function' && finalStageHoldsSpawns()) continue;
    if (typeof finalStageCoreQuiet === 'function' && finalStageCoreQuiet(core)) continue;   // 最終關卡：只有這一波亮著的核心會冒怪（js/final-stage.js）   // 最終關卡的準備時間：先不冒怪（js/final-stage.js）   // 新手區開場的 3 隻史萊姆打完之前不召喚（js/tutorial.js）
    core.timer -= dt;
    if (core.timer <= 0) {
      const room = G.enemies.length + (typeof burrowLurkerCount === 'function' ? burrowLurkerCount() : 0) < coreMaxEnemies();
      if (room) spawnCoreGroup(core);
      // 重新計時：有空位、召喚了一批之後才重算。
      // 最終關卡例外：場上滿了也照樣重新計時。不然 7 顆核心會一直「排隊等空位」，打死一隻馬上被補一隻，怎麼清都清不完；
      // 改成這樣以後，清出來的空位照正常的冒怪速度慢慢補回來，玩家有喘口氣的時間（js/final-stage.js）
      if (room || G.finalStage) core.timer = randRange(coreSpawnRule(core).every) * (typeof finalStageSpawnScale === 'function' ? finalStageSpawnScale() : 1);   // 最終關卡：越後面冒得越快
    }
  }
  updateCoreShards(dt);
}
// 浮起高度：甦醒後慢慢升起，之後上下飄動
function coreLift(core) {
  if (!core.awake) return 0;
  const p = Math.min(1, core.awakeT / CORE.float.rise), ease = 1 - (1 - p) * (1 - p);
  return CORE.float.height * ease + Math.sin(core.awakeT * 2.1 + core.seed) * CORE.float.bob * ease;
}
// 甦醒的核心會照亮周圍（只影響畫面，跟攻擊閃光同一套；js/lighting.js 會讀這裡）
function coreGlowLights() {
  if (!G || !G.cores) return [];
  const now = performance.now() / 1000;
  return G.cores.filter(c => c.awake && !c.dead && !c.hidden).map(c => { const lit = typeof finalStageLitLight === 'function' ? finalStageLitLight(c) : 1; return {   // lit：最終關卡亮著的那顆照得更遠更亮（js/final-stage.js 的 FINAL_STAGE.litLight）
    x: c.x, y: c.y - 30 - (c.lqHangH || 0), r: (c.phase === 2 ? 190 : 150) * lit, life: 1, life0: 1,   // lqHangH：被絲瓜女王的藤吊在半空中多高（js/loofah-queen.js），光跟著核心
    power: Math.min(1, ((c.phase === 2 ? .7 : .55) + .1 * Math.sin(now * (c.phase === 2 ? 5 : 2.5) + c.seed)) * (lit > 1 ? 1 + (lit - 1) * .4 : 1)),
    color: c.phase === 2 ? [230, 110, 255] : [180, 110, 255],
  }; });
}

function drawCore(core) {
  if (core.dead) return;
  const lift = coreLift(core), now = performance.now() / 1000;
  const dx = Math.round(core.x - CORE.w / 2), bottom = core.y + 20, dy = Math.round(bottom - CORE.h - lift);
  ctx.save();
  // 地上影子：浮得越高越小越淡
  ctx.fillStyle = `rgba(0,0,0,${(.38 - lift * .008).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(core.x, bottom - 4, 26 - lift * .3, 8 - lift * .1, 0, 0, Math.PI * 2); ctx.fill();
  if (core.awake) {   // 背後的紫色光暈（第二階段更亮、脈動更快）
    const pulse = .7 + .3 * Math.sin(now * (core.phase === 2 ? 6 : 3) + core.seed);
    const cy = dy + CORE.h * .45, R = (core.phase === 2 ? 78 : 62) * (0.9 + .1 * pulse);
    const g = ctx.createRadialGradient(core.x, cy, 0, core.x, cy, R);
    const col = core.phase === 2 ? '235,110,255' : '170,100,255';
    g.addColorStop(0, `rgba(${col},${(.55 * pulse).toFixed(3)})`); g.addColorStop(.5, `rgba(${col},${(.2 * pulse).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(core.x, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  const rise=core.awake?Math.min(1,(core.awakeT||0)/CORE.float.rise):0;
  const resting=Math.pow(1-rise,2),tilt=-.38*resting,squash=1-.18*resting;
  const pivotY=bottom-lift+4*resting;
  if (coreImg.complete && coreImg.naturalWidth) {
    ctx.save();ctx.translate(core.x,pivotY);ctx.rotate(tilt);ctx.scale(1,squash);ctx.translate(-core.x,-(bottom-lift));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(coreImg, dx, dy, CORE.w, CORE.h);
    if (core.awake) {   // 本體發光：疊一層紫色剪影，一明一暗
      const glow = flashSprite(coreImg, core.phase === 2 ? '#ff9cf0' : '#c99bff');
      if (glow) {
        ctx.globalAlpha = .12 + .16 * (.5 + .5 * Math.sin(now * (core.phase === 2 ? 6 : 3) + core.seed));
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow, dx, dy, CORE.w, CORE.h);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
    }
    if (core.hitT > 0) drawHitFlash(coreImg, Math.min(1, core.hitT / .16), '#d69bff', dx, dy, CORE.w, CORE.h);
    ctx.restore();
    ctx.imageSmoothingEnabled = true;
  }
  // 頭上只有血條（第二階段變粉紅色）
  const poseHeight=CORE.h*squash*Math.cos(tilt)+CORE.w*.5*Math.abs(Math.sin(tilt));
  const barY = pivotY-poseHeight-10;
  ctx.fillStyle = '#25202b'; ctx.fillRect(core.x - 30, barY, 60, 6);
  ctx.fillStyle = core.phase === 2 ? '#ff7ae0' : '#d69bff'; ctx.fillRect(core.x - 30, barY, 60 * Math.max(0, core.hp / core.maxhp), 6);
  ctx.restore();
}

// ---- 打破：碎成好幾塊往外噴飛，落地彈一下後淡出 ----
function breakCore(core) {
  if (typeof coreKeyDrop === 'function' && !G.finalStage) coreKeyDrop(core);   // 掉一把異質鑰匙（js/core-clear.js）；最終關卡的核心不掉
  if (typeof finalStageCoreBroken === 'function') finalStageCoreBroken(core);   // 最終關卡：能量耗盡、休息一下點亮下一顆（js/final-stage.js）
  if (typeof questEvent === 'function') questEvent('breakCore');   // 支線進度（js/quests.js）
  if (typeof tryEquipDrop === 'function' && !G.finalStage) tryEquipDrop('detector', core.x, core.y);   // 最終關卡不掉（拿到會跳提示）   // 有機會拿到異質探測器（js/equipment.js）
  const lift = coreLift(core), bottom = core.y + 20, top = bottom - CORE.h - lift, left = core.x - CORE.w / 2;
  const cx = CORE.w / 2, cy = CORE.h * .55;   // 碎裂中心（圖片座標）
  // 把圖片沿著外框切成一圈楔形碎片（每片＝中心點＋外框上兩個點）
  const rim = [];
  const per = 2 * (CORE.w + CORE.h);
  for (let i = 0; i < CORE.shards; i++) {
    let d = (i + Math.random() * .6) / CORE.shards * per;
    if (d < CORE.w) rim.push([d, 0]); else if ((d -= CORE.w) < CORE.h) rim.push([CORE.w, d]);
    else if ((d -= CORE.h) < CORE.w) rim.push([CORE.w - d, CORE.h]); else rim.push([0, CORE.h - (d - CORE.w)]);
  }
  G.coreShards = G.coreShards || [];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const jx = cx + (Math.random() * 2 - 1) * 6, jy = cy + (Math.random() * 2 - 1) * 8;   // 中心點稍微錯開，碎片才不會太整齊
    const poly = [[jx, jy], a, ...(cornerBetween(a, b)), b];
    const mx = poly.reduce((s, p) => s + p[0], 0) / poly.length, my = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const ang = Math.atan2(my - cy, mx - cx), sp = 70 + Math.random() * 110;
    G.coreShards.push({ poly, ox: mx, oy: my, x: left + mx, y: top + my, ground: bottom - 2 + Math.random() * 10,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 90 - Math.random() * 60, rot: 0, spin: (Math.random() * 2 - 1) * 9,
      life: 1.6 + Math.random() * .6, life0: 2.2, flash: .12 });
  }
  // 閃光、衝擊波、紫黑粒子、腐蝕霧、震動與頓格、音效
  G.effects.push({ ring: true, x: core.x, y: core.y - 30, r: 10, r2: 150, life: .55, life0: .55, color: '#c77bff' });
  G.effects.push({ ring: true, x: core.x, y: core.y - 30, r: 4, r2: 90, life: .35, life0: .35, color: '#ffffff' });
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 180, L = .5 + Math.random() * .8;
    G.effects.push({ coreMote: true, dark: Math.random() < .4, x: core.x, y: core.y - 50 - lift, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 1.6 + Math.random() * 3, life: L, life0: L, drag: 2.6 });
  }
  for (let i = 0; i < 4; i++) {   // 少量紫黑霧（太多會蓋住碎片）
    const a = Math.random() * Math.PI * 2, sp = 10 + Math.random() * 22;
    pushCorrosionMist(core.x + Math.cos(a) * 12, core.y + 4 + Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp);
  }
  addLightFlash('core', core.x, core.y - 30);
  nearbyImpact(core.x, core.y, 12, .09);
  if (typeof sfxAt === 'function') { sfxAt('corrosionImpact', core.x, core.y, .9, 'core-break'); sfxAt('monsterDown', core.x, core.y, .8, 'core-break2'); sfxAt('oreMine', core.x, core.y, .8, 'core-mine'); }   // 核心碎掉：再加挖礦聲
  if (core.pool) core.pool.t = 1.5;   // 腳下腐蝕痕跡慢慢退去
  if (typeof LOOT_FX_VERSION !== 'undefined' && LOOT_FX_VERSION === 2) lootV2CoreBreak(core.x, core.y - 30 - lift, bottom);   // V2：更多水晶碎片、貼地衝擊環、光柱（js/loot-fx-v2.js）
}
// 兩個外框點之間如果跨過圖片角落，要把角落也放進碎片的多邊形裡
function cornerBetween(a, b) {
  const corners = [[CORE.w, 0], [CORE.w, CORE.h], [0, CORE.h], [0, 0]];
  const side = p => p[1] === 0 && p[0] < CORE.w ? 0 : p[0] === CORE.w && p[1] < CORE.h ? 1 : p[1] === CORE.h && p[0] > 0 ? 2 : 3;
  const out = []; let s = side(a);
  for (let k = 0; k < 4 && s !== side(b); k++) { out.push(corners[s]); s = (s + 1) % 4; }
  return out;
}
function updateCoreShards(dt) {
  if (!G.coreShards || !G.coreShards.length) return;
  for (const s of G.coreShards) {
    s.life -= dt; if (s.flash > 0) s.flash -= dt;
    s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.spin * dt;
    if (s.y > s.ground && s.vy > 0) {   // 落地：彈一下、摩擦、轉速變慢
      s.y = s.ground; s.vy *= -.28; s.vx *= .55; s.spin *= .5;
      if (Math.abs(s.vy) < 25) s.vy = 0;
    }
  }
  G.coreShards = G.coreShards.filter(s => s.life > 0);
}
function drawCoreShards(ctx) {
  if (!G.coreShards || !G.coreShards.length || !coreImg.complete) return;
  const white = flashSprite(coreImg, '#ffffff');
  for (const s of G.coreShards) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.life / .5);
    ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.translate(-s.ox, -s.oy);
    ctx.beginPath(); ctx.moveTo(s.poly[0][0], s.poly[0][1]);
    for (let i = 1; i < s.poly.length; i++) ctx.lineTo(s.poly[i][0], s.poly[i][1]);
    ctx.closePath(); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(coreImg, 0, 0, CORE.w, CORE.h);
    if (s.flash > 0 && white) { ctx.globalAlpha *= Math.min(1, s.flash / .12); ctx.drawImage(white, 0, 0, CORE.w, CORE.h); }   // 剛碎開時閃白
    ctx.restore();
  }
}
// 黑紫粒子的移動（在 game.js 的特效更新裡呼叫）
function updateCoreMote(f, dt) {
  f.x += f.vx * dt; f.y += f.vy * dt;
  const drag = f.drag || 1.2;
  f.vx *= (1 - drag * dt); f.vy *= (1 - drag * dt); f.vy -= 6 * dt;
}
function drawCoreMote(ctx, f) {
  const p = Math.max(0, f.life / f.life0), a = Math.sin(p * Math.PI);
  ctx.globalAlpha = a * (f.dark ? .8 : 1);
  if (!f.dark) ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = f.dark ? '#140a1c' : '#b06bff';
  ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(.5, f.r * (.4 + .6 * p)), 0, Math.PI * 2); ctx.fill();
  if (!f.dark) { ctx.globalAlpha = a * .6; ctx.fillStyle = '#f1ddff'; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(.3, f.r * .35 * p), 0, Math.PI * 2); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

// 怪物出生區（地圖編輯器的 👾 筆刷）：挑可以站的格子；離溫特、隊員太近的不要；暗的優先
function zoneSpawnCells(zone) {
  const recent = new Set((G.recentMonsterSpawns || []).slice(-12));
  const dark = [], lit = [], any = [];
  for (const key of zone) {
    const [c, r] = key.split(',').map(Number);
    if (!inGrid(c, r) || spawnWallAt(c, r) || G.grid[key] || spawnInDeepWater(c, r) || (typeof escalatorNoMonsterCell === 'function' && escalatorNoMonsterCell(c, r))) continue;   // 手扶梯和旁邊 1 格不生怪（js/escalators.js）；出生區畫在 2 樓的格子：照 2 樓的牆判斷，不是一律看一樓（js/pathfinding.js）
    const [x, y] = center(c, r);
    if (typeof inHiddenArea === 'function' && inHiddenArea(x, y)) continue;   // 出生區畫到隱藏區裡也不生，免得露餡；炸開後才算（js/breakable-walls.js）
    any.push([c, r]);
    if (G.player && Math.hypot(x - G.player.x, y - G.player.y) < CELL * 4) continue;
    if (G.towers.some(t => t.hp > 0 && Math.hypot(x - t.x, y - t.y) < CELL * 3)) continue;
    if (recent.has(key) || G.enemies.some(e => Math.hypot(x - e.x, y - e.y) < CELL * 1.5)) continue;
    (cellLit(c, r) ? lit : dark).push([c, r]);
  }
  return dark.length ? dark : lit.length ? lit : any;
}
