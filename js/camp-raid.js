/* ===== 定時突襲營地（2026-12-16 nakedwind 定的新版）=====
   流程（數字在怪物編輯器「⏰ 突襲營地」調，所有地圖共用，存在 data/monsters.js 的 CAMP_RAID_SETTINGS_DEFAULT；
   哪張地圖要突襲在地圖編輯器勾（data/maps.js 那張地圖的 raid.on），地圖編輯器的數字格子填了才是那張地圖自己的例外）：
   1. 等待：進地圖後 first 分鐘第一次突襲；之後每次「擊退」後再過 every 分鐘。
   2. 集結：畫面跳「異質體集結中」，營地血條下面倒數 warn 秒（最後 10 秒變紅、響警報）。
   3. 突襲：在營地附近（走路 near～far 格）分 batches 批生怪，每 gap 秒一批；每批幾隻照難度（batch）。
      同一批不是一口氣冒出來：大約每 trickle 秒冒一隻（快慢稍微隨機），2026-12-18 nakedwind 定。
      怪物從這張地圖的「怪物組合」（monsterMix）抽（大 BOSS 虱目魚王除外），生出來就往營地走（e.raider，js/enemy-ai.js 的 enemyWantsBase），路上碰到人照樣先打人。
      每一批從不同方向來；最後一批裡有一隻「菁英隊長」（js/elite-mob.js）。
      營地血條下面改顯示「突襲中　剩幾隻」。
   4. 擊退：全部生完、也全部打倒，跳「突襲擊退！」，回到 1。
   - 獎勵不是另外給的：突襲怪掉的結晶碎片 ×loot，菁英隊長 ×leaderLoot，而且一定掉一樣 leaderItems 裡的東西。
   - 突襲怪血條左邊有紅色小三角形（drawCampRaidMark），看得出哪些是突襲怪（掉比較多）。
   - 打 BOSS 的時候（campRaidBossFight），等待和集結的倒數都停住（不跳提示）；已經開始生怪就照常進行。
   - 基地（安全區域）、劇情地圖、訓練室不會突襲；營地被打爆就停。
   - 這張地圖的異質核心全部打破之後不再「開始」新的突襲（正在進行的照樣打完）。 */
const RAID_BOSS_RANGE = 12;      // BOSS 離溫特幾格以內，而且「真的在打」（見下面），才算「正在打 BOSS」
const RAID_BOSS_ROOM = 25;       // 醒著的核心離溫特幾格以內，就算「正在打 BOSS」（不用真的打到）；醒著的大 BOSS 不管多遠都算
const RAID_BOSS_ENGAGE = 15;     // BOSS 最後一次掉血後幾秒內，還算「真的在打」（停手超過這麼久就算打完）
const RAID_ALARM_AT = 10;        // 集結倒數剩幾秒時倒數框變紅、響警報
const RAID_AWAY = 6;             // 離溫特、隊員幾格以內不生突襲怪（不要憑空出現在眼前）
const RAID_GIVE_UP = 45;         // 突襲怪連續幾秒沒有更靠近營地（而且附近沒人在跟牠打），就不再算進「剩幾隻」
const RAID_FIGHT_NEAR = 10;      // 溫特、隊員在幾格以內＝可能正在打，不算卡住
// 突襲不會生的怪物種類（照 behavior 認）：本身就是大 BOSS 的（虱目魚王）。
// 2026-12-18 nakedwind 定：其他種類全部可以被突襲派出來（12-07 起鳥頭人、葫蘆猴、鑽地鼠…都會自己走去營地了）。
// 大夯吉寶、金蕉皇帝、葫蘆猴王這些大 BOSS 是核心另外變身出來的，本來就不會從這裡抽到。
const RAID_NO_BEHAVIORS = ['milkfishKing'];

// 所有地圖共用的突襲數字（怪物編輯器「⏰ 突襲營地」，data/monsters.js 的 CAMP_RAID_SETTINGS_DEFAULT）；
// 從怪物編輯器按預覽開的遊戲（?previewMonsters=1）讀編輯器暫存的數字
let campRaidShared = null;
const campRaidBase = () => campRaidShared || (campRaidShared = campRaidSettings(/[?&](preview|previewMonsters)=1(&|$)/.test(location.search)));
// 這張地圖的突襲設定（共用數字＋這張地圖自己填的例外）；沒開突襲回傳 null
function campRaidCfg() {
  if (typeof MAP === 'undefined' || !MAP) return null;
  const raw = MAP.raid;
  if (!mapRaidOn(raw)) return null;   // 地圖編輯器沒勾「這張地圖要突襲」
  const d = campRaidBase(), num = (k, min = 0) => { const v = Number(raw[k]); return Number.isFinite(v) && v >= min ? v : d[k]; };
  const batch = mapRaidBatch(raw, d);   // 每批幾隻：地圖自己填的，或共用數字 × 這張地圖的倍率（js/monster-data.js）
  return {
    first: num('first'), every: num('every'), warn: num('warn'), batches: Math.max(1, Math.floor(num('batches', 1))), gap: num('gap'), trickle: num('trickle'),
    batch, near: num('near'), far: Math.max(num('near'), num('far')), loot: num('loot'), leaderLoot: num('leaderLoot'),
    leaderItems: Array.isArray(raw.leaderItems) ? raw.leaderItems : d.leaderItems,
  };
}
// 這張地圖幾分鐘突襲一次（0＝不突襲）；js/enemy-ai.js 的 mapSeekBaseOn 也用（有突襲的地圖，關著的手動門算走得過去）
function campRaidEvery() { const c = campRaidCfg(); return c ? c.every : 0; }
// 現在這個場景能不能突襲
function campRaidActiveHere() {
  if (typeof MAP_SAFE !== 'undefined' && MAP_SAFE) return false;
  if (typeof MAP_STORY !== 'undefined' && MAP_STORY) return false;
  if (isPracticeMap()) return false;
  if (!G || G.over || !G.obstacles || !G.obstacles.some(o => o.isBase && o.hp > 0)) return false;   // 沒有營地（或已經被打爆）就不用派
  return !!campRaidCfg();
}
const campRaidCoresGone = () => !!(G.cores && G.cores.length && G.cores.every(c => c.dead));   // 核心全部打破了

// 現在是不是在打 BOSS：有甦醒中的異質核心（畫面上方有核心血條），或溫特附近有 BOSS「真的在打」
// 「真的在打」＝這隻 BOSS 在 RAID_BOSS_ENGAGE 秒內被打掉過血，或剛剛打到溫特；而且跟溫特在同一層樓、RAID_BOSS_RANGE 格以內。
// （2026-12-14 修正：以前只要站在 BOSS 附近就算，站在沒在打的鳥頭人旁邊，營地就永遠不會被突襲）
function campRaidBossFight() {
  if (!G || G.over) return false;
  const p = G.player;
  if (!p) return false;
  const range = RAID_BOSS_RANGE * CELL, now = G.navClock || 0;   // navClock：遊戲時間（暫停時不會走）
  // 甦醒的核心：溫特在它 RAID_BOSS_RANGE 格內、同一層樓才算正在打。
  // 2026-12-18 修：以前只要地圖上有甦醒的核心就算，可是核心醒了就不會再睡，
  // 所以只要叫醒其中一顆核心，就算走開去打別的地方，突襲倒數也會一直停到核心全部打破；全破之後又不再突襲，
  // 結果 Y25（兩顆核心）碰過核心之後突襲就再也不來。
  // 2026-12-19 nakedwind：12 格太小，R89 叫醒葫蘆猴王和核心後，跟猴王纏鬥時溫特跑出 12 格、猴王又 15 秒沒被打到，突襲就來了。
  // 改成：醒著的核心在溫特 RAID_BOSS_ROOM 格內就算正在打（不管有沒有打到）；
  // 醒著的大 BOSS（eliteAwake，畫面上方有 BOSS 血條）只要還活著，整張地圖都算正在打（nakedwind 定：觸發 BOSS 後整張地圖都不突襲，打倒才恢復）。
  const room = RAID_BOSS_ROOM * CELL, inRoom = o => sameFloor(o, p) && Math.hypot(o.x - p.x, o.y - p.y) <= room;
  if (G.cores && G.cores.some(c => c.awake && !c.dead && inRoom(c))) return true;
  let fight = false;
  for (const e of G.enemies || []) {
    if (!isDifficultyBoss(e)) continue;
    // 每隻 BOSS 都記一下血量：比上一幀少＝剛被打（不管是溫特、隊員、陷阱打的）
    if (e.raidHpSeen !== undefined && e.hp < e.raidHpSeen) e.raidHitAt = now;
    e.raidHpSeen = e.hp;
    if (fight || !(e.hp > 0)) continue;
    if (e.eliteAwake) { fight = true; continue; }   // 醒著的大 BOSS：不管在哪裡、溫特在哪裡（js/gourd-king.js 等設的 eliteAwake）
    if (!sameFloor(e, p)) continue;   // 不同樓層不算
    if (Math.hypot(e.x - p.x, e.y - p.y) > range) continue;
    const hitRecently = e.raidHitAt !== undefined && now - e.raidHitAt < RAID_BOSS_ENGAGE;
    const hitPlayer = p.lastAttacker === e && (p.underAttackT || 0) > 0;   // 剛打到溫特（js/enemy-ai.js 記的）
    if (hitRecently || hitPlayer) fight = true;
  }
  return fight;
}

// ---- 生怪 ----
// 突襲可以生哪些怪：這張地圖的怪物組合裡，不是大 BOSS 的那些（一種都沒有就用史萊姆）
function campRaidCatalog() {
  const list = ACTIVE_MONSTERS.filter(m => !RAID_NO_BEHAVIORS.includes(m.behavior));
  return list.length ? list : ACTIVE_MONSTERS;
}
function campRaidMix() {
  const ok = new Set(campRaidCatalog().map(m => m.id));
  const mix = (Array.isArray(MAP.monsterMix) ? MAP.monsterMix : []).filter(x => ok.has(x.id) && Number(x.weight) > 0);
  return mix.length ? mix : [{ id: ok.has('slime') ? 'slime' : [...ok][0], weight: 1 }];
}
// 營地附近可以生突襲怪的格子，照方向分成 4 塊（每一批從其中一塊出來）
function campRaidSpawnSectors(cfg) {
  const base = G.obstacles.find(o => o.isBase && o.hp > 0); if (!base) return [];
  const bc = Math.floor(base.c + (base.w || 1) / 2), br = Math.floor(base.r + (base.h || 1) / 2), [bx, by] = center(bc, br);   // 營地正中間那一格（分方向用）
  const floors = mapFloorCells(), people = [G.player, ...G.towers].filter(o => o && o.hp > 0);
  const away = RAID_AWAY * CELL, far = cfg.far, box = far + Math.ceil(Math.max(base.w || 1, base.h || 1) / 2);   // box：從營地中間往外找幾格（營地本身有大小）
  const sectors = [[], [], [], []], dark = [[], [], [], []];
  const turn = G.campRaid.turn;   // 每次突襲把 4 塊的分界轉一個隨機角度，方向才不會每次都一樣
  for (let r = Math.max(0, br - box); r <= Math.min(ROWS - 1, br + box); r++) for (let c = Math.max(0, bc - box); c <= Math.min(COLS - 1, bc + box); c++) {
    const k = c + ',' + r;
    if (!floors.has(k) || G.grid[k] || spawnWallAt(c, r) || spawnInDeepWater(c, r) || escalatorNoMonsterCell(c, r)) continue;
    const f = spawnFloorAt(c, r), steps = onFloorDo(f, () => flowAt(c, r));   // 走到營地要幾步（走不到＝Infinity）
    if (!Number.isFinite(steps) || steps < cfg.near || steps > far) continue;
    const [x, y] = center(c, r);
    if (inHiddenArea(x, y)) continue;   // 還沒炸開的隱藏區
    if (people.some(o => Math.hypot(x - o.x, y - o.y) < away)) continue;
    const a = (Math.atan2(y - by, x - bx) + turn + Math.PI * 4) % (Math.PI * 2), s = Math.floor(a / (Math.PI / 2)) % 4;
    const cell = { c, r, x, y, f };
    sectors[s].push(cell);
    if (!cellLit(c, r) || MAP.noDark) dark[s].push(cell);   // 優先生在暗處
  }
  return sectors.map((all, i) => dark[i].length >= 3 ? dark[i] : all).filter(s => s.length);
}
// 排好一批：先決定從哪個方向、哪些格子出來，怪物之後再一隻一隻冒（campRaidTrickle）；last＝最後一批（裡面有一隻菁英隊長）
// 回傳排了幾隻（找不到位置＝0）
function campRaidSpawnBatch(cfg, count, last) {
  const R = G.campRaid, sectors = campRaidSpawnSectors(cfg);
  if (!sectors.length || count <= 0) return 0;
  const cells = sectors[R.wave % sectors.length].slice();
  const n = Math.min(count, cells.length);
  (R.queue = R.queue || []).push({ cells, left: n, wait: 0, leaderDone: !last });   // wait＝再過幾秒冒下一隻（第一隻馬上）
  return n;
}
// 冒出一隻突襲怪（從這批還沒用過的格子隨便挑一格；挑的時候避開離溫特、隊員太近的格子）
function campRaidSpawnOne(cfg, b) {
  const people = [G.player, ...G.towers].filter(o => o && o.hp > 0), away = RAID_AWAY * CELL;
  const ok = b.cells.filter(c => !people.some(o => Math.hypot(c.x - o.x, c.y - o.y) < away));
  const pool = ok.length ? ok : b.cells;   // 全部都太近了：還是照樣冒（不然這批會永遠生不完）
  if (!pool.length) return false;
  const cell = pool[Math.floor(Math.random() * pool.length)];
  b.cells.splice(b.cells.indexOf(cell), 1);
  const spec = chooseMonster({ monsterMix: campRaidMix() }, campRaidCatalog());
  const m = createMonster(spec, cell.x + (Math.random() - .5) * 10, cell.y + (Math.random() - .5) * 10);
  if (hasFloors) m.floor = cell.f;
  m.raider = true; m.raidSpawn = true;
  if (!b.leaderDone && makeEliteMob(m)) { m.raidLeader = true; b.leaderDone = true; }
  m.crystals = Math.round((m.crystals ?? 3) * (m.raidLeader ? cfg.leaderLoot : cfg.loot));   // 突襲怪掉比較多（死掉時 js/game.js 照 e.crystals 掉碎片）
  G.enemies.push(m);
  // 冒出來的樣子：紫色衝擊環＋一點黑霧
  G.effects.push({ ring: true, x: m.x, y: m.y, r: 6, r2: 34, life: .45, life0: .45, color: m.raidLeader ? '#ff5b4a' : '#ff9a3c' });
  if (m.raidLeader) flash('菁英隊長！', m.x, m.y - (m.drawHeight || 52) / 2, '#ff5b4a', 1.6);
  return true;
}
// 每一幀：排好的批次照時間一隻一隻冒出來（每隻隔 trickle 秒，快慢 ±40% 隨機，看起來比較自然）
function campRaidTrickle(cfg, dt) {
  const R = G.campRaid; if (!R.queue || !R.queue.length) return;
  for (const b of R.queue) {
    b.wait -= dt;
    while (b.left > 0 && b.wait <= 0) {
      if (!campRaidSpawnOne(cfg, b)) { b.left = 0; break; }
      b.left--;
      b.wait += cfg.trickle > 0 ? cfg.trickle * (.6 + Math.random() * .8) : 0;
    }
  }
  R.queue = R.queue.filter(b => b.left > 0);
}
// 菁英隊長倒下：一定掉一樣好東西（從 leaderItems 抽一樣）
function campRaidLeaderDrop(e) {
  const cfg = campRaidCfg() || campRaidBase();
  const list = (cfg.leaderItems || []).filter(it => it && itemById(it.id));
  if (!list.length) return;
  const it = list[Math.floor(Math.random() * list.length)], qty = Math.max(1, it.qty || 1);
  G.groundItems = G.groundItems || [];
  G.groundItems.push({ id: it.id, qty, x: e.x + (Math.random() - .5) * 16, y: e.y + 8, at: performance.now() / 1000, floor: actorFloor(e) });
  flash(itemById(it.id).name + ' ×' + qty, e.x, e.y - 60, '#ffe066');
}
// 怪物死掉時呼叫（js/combat-feel.js 的 onEnemyDeath）
function campRaidEnemyDown(e) {
  if (!e || !e.raidLeader || e.raidLootDone) return;
  e.raidLootDone = true;
  campRaidLeaderDrop(e);
}
// 保險：卡住的突襲怪放掉（2026-12-18，營地被打爆再回來後，有怪物一直不往營地走，突襲「剩 5 隻」結束不了）
// 每隻突襲怪記下「離營地最近走到幾步」（流場步數）；連續 RAID_GIVE_UP 秒沒有更近、附近也沒有溫特和隊員，
// 就變回普通怪物（不再往營地衝、不算進剩幾隻、掉落也照一般），突襲才結束得了。
function campRaidReleaseStuck(dt) {
  const people = [G.player, ...G.towers].filter(o => o && o.hp > 0), near = RAID_FIGHT_NEAR * CELL;
  for (const e of G.enemies) {
    if (!e.raidSpawn || e.dead || !(e.hp > 0)) continue;
    const [c, r] = cellAt(e.x, e.y), d = flowAt(c, r);
    if (Number.isFinite(d) && (e.raidBest === undefined || d < e.raidBest)) { e.raidBest = d; e.raidStuckT = 0; continue; }
    if (people.some(o => Math.hypot(e.x - o.x, e.y - o.y) < near)) { e.raidStuckT = 0; continue; }
    if (e.swing && performance.now() / 1000 - e.swing.at < 2) { e.raidStuckT = 0; continue; }   // 正在打東西（例如擋路的建築）：不算卡住
    e.raidStuckT = (e.raidStuckT || 0) + dt;
    if (e.raidStuckT < RAID_GIVE_UP) continue;
    e.raidSpawn = false; e.raider = false;
    if (!e.raidLeader) e.crystals = Math.round((e.crystals ?? 3) / Math.max(1, campRaidCfg()?.loot || 1));   // 掉落變回一般（菁英隊長照舊）
  }
}
// 突襲怪還有幾隻活著
const campRaidAlive = () => (G.enemies || []).filter(e => e.raidSpawn && e.hp > 0 && !e.dead).length;
// 這次突襲還剩幾隻：活著的＋還沒生出來的
const campRaidLeft = R => campRaidAlive() + (R.queue || []).reduce((a, b) => a + b.left, 0) + R.sizes.slice(R.wave).reduce((a, b) => a + b, 0);   // queue＝排好了還沒冒出來的

// 營地被打爆、戰敗撤退時呼叫（js/combat-progress.js 的 suspendDefeatedBattle）。2026-12-18 nakedwind 定：
// 突襲派來的怪物全部清掉，接續戰場一進地圖就重新集結（12-19 nakedwind 定：照樣先倒數 warn 秒（100）才開始生怪，
// 給玩家時間擺建築；記在 R.again），
// 不然接續戰場時，那群怪物就在剛修好一半的營地旁邊，一回來營地馬上又被打爆。
// 不是突襲派來的普通怪物（自己晃去打營地的）照舊留著。
// 12-19 nakedwind：突襲怪生出來、分裂出來的怪物（珍珠小童、分裂史萊姆、小丑魚寶寶…）沒有突襲的標記，
// 以前會留在營地旁邊，接續後營地一樣馬上被打爆；現在突襲中新冒出來的怪物都記成 raidKin，一起清掉。
function campRaidResetAfterCampLost() {
  const R0 = G.campRaid, no = R0 && R0.no;
  // 突襲中冒出來的只清營地附近的（RAID_KIN_NEAR 格內）：遠處的是地圖本來就會補的怪，不是突襲生的
  const [cx, cy] = playerSpawnPos(), kinNear = RAID_KIN_NEAR * CELL;
  const isKin = e => no && e.raidKin === no && Math.hypot(e.x - cx, e.y - cy) <= kinNear;
  // 12-19 nakedwind（F307 接續後營地裡還是一堆怪）：營地 RAID_CAMP_CLEAR 格內的怪物不管是不是突襲來的，一律清掉（大 BOSS 除外），
  // 不再只靠「是不是突襲標記」判斷：突襲前就在的、生命體碎塊復活的、舊存檔沒標記的，都不會再留在營地旁邊
  const campClear = RAID_CAMP_CLEAR * CELL;
  const atCamp = e => !isDifficultyBoss(e) && Math.hypot(e.x - cx, e.y - cy) <= campClear;
  const isRaid = e => e && (e.raidSpawn || e.raidLeader || isKin(e) || atCamp(e));
  for (const e of G.enemies || []) if (isRaid(e)) { e.dead = true; e.hp = 0; }   // 先標成死掉：還抓著人、被瞄準的，各自的程式看到 dead 就會放開
  if (G.enemies) G.enemies = G.enemies.filter(e => !isRaid(e));
  if (G.burrowLurkers) G.burrowLurkers = G.burrowLurkers.filter(e => !isRaid(e));   // 鑽在地底的鑽地鼠不在 G.enemies 裡（js/burrowing-mouse.js）
  if (G.fishEggs) G.fishEggs = G.fishEggs.filter(egg => !isRaid(egg));   // 突襲中小丑魚下的蛋（js/clownfish.js）
  if (G.lifePiles) G.lifePiles = G.lifePiles.filter(pile => !isRaid(pile));   // 生命體碎掉的那堆：過一陣子會復活（js/lifeform.js）
  const R = G.campRaid;
  if (R) Object.assign(R, { phase: 'wait', t: 0, queue: [], sizes: [], wave: 0, alarmed: false, again: true, half: true });   // done（擋下來過幾次）不動；again：下一幀就跳「異質體集結中」；half：這一波每批隻數減半
}

const RAID_CAMP_CLEAR = 15;   // 營地被打爆時，營地幾格內的怪物不管是不是突襲來的都清掉（大 BOSS 除外）
const RAID_KIN_NEAR = 30;   // 營地被打爆時，突襲期間冒出來的怪物離營地幾格內才一起清掉（突襲怪生在 12～20 格，生出來的小怪多半在這附近）
// 每生一隻怪物都會呼叫（js/game.js 的 createMonster；小丑魚下蛋 js/clownfish.js 也用）：突襲正在進行的話，記下牠是這次突襲期間冒出來的
function campRaidTagKin(m) {
  const R = G && G.campRaid;
  if (R && R.phase === 'raid' && R.no) m.raidKin = R.no;
}

// ---- 每一幀呼叫（js/game.js 的 update）----
// G.campRaid：phase＝'wait'（等下一次）／'warn'（集結倒數）／'raid'（生怪、打怪中）
function updateCampRaid(dt) {
  // 先記下「現在是不是在打 BOSS」，閒晃的怪物要不要去打營地也看這個（js/enemy-ai.js 的 enemyWantsBase）
  const bossNow = campRaidBossFight();
  G.bossFightNow = bossNow;
  if (!campRaidActiveHere()) return;
  const cfg = campRaidCfg();
  const R = G.campRaid = G.campRaid || { phase: 'wait', t: 0, done: 0 };
  if (R.phase === 'wait') {
    if (bossNow || campRaidCoresGone()) return;   // BOSS 戰中：倒數停住（不跳提示，2026-12-16 nakedwind 定）；核心全破：不再突襲
    R.t += dt;
    if (R.again || R.t >= (R.done ? cfg.every : cfg.first) * 60) {   // again：營地被打爆後接續，馬上重新集結；擋下來過：等 every 分鐘；還沒：等 first 分鐘
      Object.assign(R, { phase: 'warn', t: cfg.warn, alarmed: false, again: false });
      coreBanner('異質體集結中', Math.round(cfg.warn) + ' 秒後突襲營地，快回防、擺好建築！', '#ff9a3c');
      systemNotice('⚠ 異質體正在集結，' + Math.round(cfg.warn) + ' 秒後突襲營地', true);
      sfx('campWarning');
    }
    return;
  }
  if (R.phase === 'warn') {
    if (bossNow) return;   // BOSS 戰中：集結倒數也停住
    R.t -= dt;
    if (!R.alarmed && R.t <= RAID_ALARM_AT) { R.alarmed = true; sfx('campWarning'); }
    if (R.t > 0) return;
    // 開始突襲：先決定每一批幾隻（剩幾隻才算得出來）
    const [lo, hi] = cfg.batch[currentDifficultyId()] || cfg.batch.normal;
    let sizes = Array.from({ length: cfg.batches }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
    // 營地被打爆後接續的那一波：每批隻數減半（12-19 nakedwind 定，營地只修回一半血，完整一波太難）
    if (R.half) { sizes = sizes.map(n => Math.max(1, Math.round(n / 2))); R.half = false; }
    Object.assign(R, { phase: 'raid', t: 0, wave: 0, sizes, queue: [], turn: Math.random() * Math.PI * 2, no: (R.no || 0) + 1 });   // no＝第幾次突襲（突襲中冒出來的怪物記這個號碼，campRaidTagKin）
    coreBanner('異質體突襲營地！', '守住營地！', '#ff5b4a');
    sfx('campWarning');
  }
  if (R.phase === 'raid') {
    R.t -= dt;
    while (R.wave < R.sizes.length && R.t <= 0) {
      const last = R.wave === R.sizes.length - 1;
      campRaidSpawnBatch(cfg, R.sizes[R.wave], last);
      R.wave++; R.t += cfg.gap;
    }
    campRaidTrickle(cfg, dt);
    campRaidReleaseStuck(dt);
    if (R.wave >= R.sizes.length && !(R.queue && R.queue.length) && !campRaidAlive()) {
      Object.assign(R, { phase: 'wait', t: 0, done: R.done + 1, queue: [] });
      coreBanner('突襲擊退！', '營地守住了，去撿掉下來的結晶碎片吧', '#59d26f');
      systemNotice('突襲擊退！營地守住了');
      sfx('itemPickup');
    }
  }
}

// ---- 營地血條下面的倒數框（js/render.js 在基地血條後面呼叫；樣式跟台北車站大廳的倒數一樣）----
const RAID_HUD_Y = 31;   // 倒數框中心離畫面上緣幾像素（基地血條在 2～20）
function drawCampRaidHud(ctx, cv) {
  const R = G && G.campRaid;
  if (!R || R.phase === 'wait' || MAP_SAFE || !campRaidActiveHere()) return;
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const left = R.phase === 'raid' ? campRaidLeft(R) : 0;
  const text = R.phase === 'warn' ? '異質體集結中　｜　突襲倒數 ' + mmss(R.t) + (G.bossFightNow ? '　⏸' : '')
    : '⚠ 異質體突襲中　｜　剩 ' + left + ' 隻';
  const hot = R.phase === 'raid' || R.t <= RAID_ALARM_AT;
  const blink = R.phase === 'warn' && R.t <= RAID_ALARM_AT && Math.floor(performance.now() / 300) % 2 === 0;
  ctx.save();
  ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 24, x = cv.width / 2, y = RAID_HUD_Y;
  ctx.fillStyle = blink ? 'rgba(90,10,10,.9)' : 'rgba(22,10,8,.85)'; roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
  ctx.strokeStyle = hot ? '#ff5a4a' : '#ff9a3c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffe9dc'; ctx.fillText(text, x, y + 1);
  ctx.restore();
}
// 突襲怪血條左邊的紅色小三角形（js/render.js 畫怪物血條時呼叫；x、y＝血條左端）
function drawCampRaidMark(ctx, e, x, y) {
  if (!e.raidSpawn || !(e.hp > 0)) return;
  const s = e.raidLeader ? 5 : 3.5, cx = x - s - 3, cy = y + 1.5;
  ctx.save();
  ctx.fillStyle = e.raidLeader ? '#ff3b2e' : '#ff7a3c'; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx, cy + s); ctx.lineTo(cx - s, cy - s * .7); ctx.lineTo(cx + s, cy - s * .7); ctx.closePath();   // 朝下的小三角形
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
