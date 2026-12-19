/* 暫停中的戰場：保存物件之間的參照（格子、敵人目標、基地與門）。 */
const COMBAT_PROGRESS_KEY = 'tudrc-combat-progress-v1';
function combatGraphEncode(value, stamps) {
  const nodes = [], seen = new Map(), external = new Map(stamps.map((s, i) => [s, i]));
  function encode(v) {
    if (v === undefined || typeof v === 'function') return { u: true };
    if (typeof v === 'number' && !Number.isFinite(v)) return { n: String(v) };
    if (v === null || typeof v !== 'object') return v;
    if (external.has(v)) return { s: external.get(v) };
    if (typeof MAP !== 'undefined' && v === MAP) return { m: 1 };   // 指向「這張地圖」的（例如抽水狀態 G.poolTide.map）：只記一個記號，讀回來接回現在的地圖，不然會變成另一份複本、狀態被當成別張地圖而重設
    if (seen.has(v)) return { r: seen.get(v) };
    const i = nodes.length; seen.set(v, i); nodes.push(null);
    const type = v instanceof Set ? 'set' : v instanceof Map ? 'map' : Array.isArray(v) ? 'array' : 'object';
    nodes[i] = { type, data: type === 'set' || type === 'array' ? [...v].map(encode)
      : type === 'map' ? [...v].map(([k, x]) => [encode(k), encode(x)])
      : Object.entries(v).filter(([, x]) => typeof x !== 'function').map(([k, x]) => [k, encode(x)]) };
    return { r: i };
  }
  const root = encode(value); return { nodes, root };
}
function combatGraphDecode(graph, stamps) {
  const values = graph.nodes.map(n => n.type === 'set' ? new Set() : n.type === 'map' ? new Map() : n.type === 'array' ? [] : {});
  const decode = v => v && typeof v === 'object' ? 'r' in v ? values[v.r] : 's' in v ? stamps[v.s] : 'm' in v ? MAP : 'n' in v ? Number(v.n) : undefined : v;
  graph.nodes.forEach((n, i) => {
    if (n.type === 'set') n.data.forEach(v => values[i].add(decode(v)));
    else if (n.type === 'map') n.data.forEach(([k, v]) => values[i].set(decode(k), decode(v)));
    else if (n.type === 'array') n.data.forEach(v => values[i].push(decode(v)));
    else n.data.forEach(([k, v]) => { if (!['__proto__', 'constructor', 'prototype'].includes(k)) values[i][k] = decode(v); });
  });
  return decode(graph.root);
}
function combatMapSignature() {
  return JSON.stringify([MAP.cols, MAP.rows, MAP.solid, (MAP.stamps || []).map(s => [s.id, s.c, s.r, s.ox, s.oy, s.rot, s.fx, s.fy])]);
}
// 戰場存檔的格式版本（保留的作戰進度、存檔欄位的現場共用）。以後改了存進去的內容、舊的讀不懂時，把數字加 1：
// 舊版本的戰場會乾淨地重新部署，不會硬讀壞掉。只影響那一場戰鬥，背包、任務、錢都不受影響。
// 2026-12-17 以前的存檔沒有記版本，一律當成第 1 版。
const COMBAT_SAVE_VERSION = 1;
const combatSaveOutdated = saved => (saved.v || 1) !== COMBAT_SAVE_VERSION;
function readCombatProgress() {
  try { return JSON.parse(localStorage.getItem(COMBAT_PROGRESS_KEY) || '{}'); } catch (error) { warnRestoreFailed('保留的作戰進度', '整份存檔讀不出來', error); return {}; }
}
// 戰場放不回去時，把原因寫進瀏覽器的主控台（F12 → Console），回報問題時才查得到；玩家看到的提示另外用 systemNotice
function warnRestoreFailed(what, why, error) {
  console.warn('[還原戰場失敗] ' + what + '｜地圖：' + (MAP ? MAP.name + '（' + MAP.id + '）' : '還沒載入') + '｜原因：' + why, error || '');
}
function clearCombatProgress(mapId) {
  const all = readCombatProgress(); delete all[mapId]; localStorage.setItem(COMBAT_PROGRESS_KEY, JSON.stringify(all));
}
// 不存進作戰進度的快取：讀檔後會自己重算。flickerLightsMap 指著整張地圖資料（js/flicker-light.js），
// secretOwner 是暗區查詢表（js/breakable-walls.js）；存進去每張地圖多好幾百 KB，存檔欄位又各複製一份，瀏覽器空間會爆
const COMBAT_SKIP_CACHES = ['flickerLightsMap', 'secretOwner'];
function suspendCombatProgress() {
  const all = readCombatProgress(), state = { ...G, effects: [] };
  COMBAT_SKIP_CACHES.forEach(k => delete state[k]);
  all[MAP.id] = { v: COMBAT_SAVE_VERSION, signature: combatMapSignature(), control: !!G.fullControl,   // control＝存的時候已經徹底控制（作戰桌的說明改成「已控制」，js/missions.js）
    cores: (G.cores || []).filter(c => !c.dead).length,   // 還沒打破的異質核心有幾顆（作戰桌說明「還剩幾顆」用，js/missions.js）
    graph: combatGraphEncode({
    state, walls: mapWalls, doors: mapDoors, doorWalls: doorAddedWalls,
    offsets: mapSolidOffsets, activeSupply: sortie.active, power: [...mapPowerOn], elevator: openElevatorStamp,
    dynamos: typeof dynamoSnapshot === 'function' ? dynamoSnapshot() : null,   // 開著的發電機（js/storage-lockers.js）
  }, MAP.stamps || []) };
  localStorage.setItem(COMBAT_PROGRESS_KEY, JSON.stringify(all));
}
// 暫停中的戰場還剩幾顆核心沒打破（作戰桌說明用）。新存的直接記在 cores；
// 以前存的沒有記，就到存好的資料裡找 state.cores，數 dead 不是 true 的。找不到回傳 null
function combatSavedCoresLeft(saved) {
  if (!saved) return null;
  if (typeof saved.cores === 'number') return saved.cores;
  try {
    const g = saved.graph, node = ref => ref && typeof ref === 'object' && 'r' in ref ? g.nodes[ref.r] : null;
    const field = (n, k) => n && n.type === 'object' ? (n.data.find(([x]) => x === k) || [])[1] : undefined;
    const list = node(field(node(field(node(g.root), 'state')), 'cores'));
    if (!list || list.type !== 'array') return null;
    return list.data.filter(ref => { const c = node(ref); return c && field(c, 'dead') !== true; }).length;
  } catch (_) { return null; }
}
// 舊的作戰進度瘦身：從存好的資料裡拿掉上面那些快取，再丟掉沒人用到的節點（其他內容原封不動）
function compactCombatGraph(graph) {
  const rootNode = graph && graph.root && graph.nodes[graph.root.r], stateRef = rootNode && (rootNode.data.find(([k]) => k === 'state') || [])[1];
  const stateNode = stateRef && stateRef.r !== undefined && graph.nodes[stateRef.r];
  if (!stateNode || stateNode.type !== 'object') return false;
  const before = stateNode.data.length;
  stateNode.data = stateNode.data.filter(([k]) => !COMBAT_SKIP_CACHES.includes(k));
  if (stateNode.data.length === before) return false;
  const keep = new Map(), order = [], walk = v => {   // 從 root 走得到的節點才留下，照原本順序重新編號
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    if ('r' in v && !keep.has(v.r)) { keep.set(v.r, -1); order.push(v.r); walk(graph.nodes[v.r].data); }
  };
  walk(graph.root);
  order.sort((a, b) => a - b).forEach((old, i) => keep.set(old, i));
  const remap = v => !v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(remap) : 'r' in v ? { r: keep.get(v.r) } : v;
  graph.nodes = order.map(old => ({ ...graph.nodes[old], data: remap(graph.nodes[old].data) }));
  graph.root = remap(graph.root);
  return true;
}
function compactCombatProgressText(text) {
  let all; try { all = JSON.parse(text || 'null'); } catch (_) { return null; }
  if (!all || typeof all !== 'object') return null;
  let changed = false;
  for (const saved of Object.values(all)) if (saved && saved.graph && compactCombatGraph(saved.graph)) changed = true;
  return changed ? JSON.stringify(all) : null;
}
(() => {   // 開遊戲時整理一次：目前進度、存檔欄位、開新遊戲／測試模式前的備份裡各有一份
  try {
    const now = compactCombatProgressText(localStorage.getItem(COMBAT_PROGRESS_KEY));
    if (now) localStorage.setItem(COMBAT_PROGRESS_KEY, now);
    for (const key of Object.keys(localStorage)) {
      if (!/^tudrc-save-slot-v1-|^tudrc-before-(new-game|test)-v1$/.test(key)) continue;
      const box = JSON.parse(localStorage.getItem(key) || 'null');
      const small = box && box.values && compactCombatProgressText(box.values[COMBAT_PROGRESS_KEY]);
      if (small) { box.values[COMBAT_PROGRESS_KEY] = small; localStorage.setItem(key, JSON.stringify(box)); }
    }
  } catch (_) {}
})();
// 不跑 newGame、直接把 mapWalls 整份換回來的地方（接續「保留進度」、劇情／回憶門看完回原地圖 js/story-scene.js 的 backToGame）都要呼叫：
// 可炸牆、閘門、置物箱各自「加進牆裡的格子」清單是另外記的，不跟著牆一起換；中間換過別張地圖就會變成那張的，
// 照換回來的牆重新認一次，不然打開／炸開時擋路格刪不掉（洞炸開了還是走不過去）
function reclaimAddedWalls() {
  restoreBreakableWalls();   // 可炸開的牆（js/breakable-walls.js）
  restoreMrtLocks();               // 捷運閘門、封鎖的入口（js/mrt-locks.js）
  restoreMrtTrains();             // 停靠的捷運列車（js/mrt-train.js）
  restoreStorageBoxWalls();  // 置物箱（js/storage-lockers.js）
  restorePropCollisions2F();   // 放在 2 樓、有自帶碰撞格的物件（js/prop-collisions.js）
}
// 重新部署＝這張地圖一切重來：開過的箱子、撿過的東西也回到原樣（封鎖的捷運入口除外，解封是永久的，js/mrt-locks.js）
function resetMapLoot(mapId) {
  const here = token => { try { return JSON.parse(token)[0] === mapId; } catch (_) { return false; } };
  for (const set of [unlockedStorageLockers, collectedStorageKeys]) for (const token of [...set]) if (here(token)) set.delete(token);
  for (const token of [...backroomVendingSold.keys()]) if (here(token)) backroomVendingSold.delete(token);   // 紫色後室販賣機補滿（js/shop.js）
  if (typeof clawResetMap === 'function') clawResetMap(mapId);   // 這張地圖的夾娃娃機也重新擺滿（js/claw-machine.js）
  if (typeof mrtForgetGates === 'function') mrtForgetGates(mapId);   // 刷卡打開的捷運閘門關回去（js/mrt-locks.js）
}
function redeployCombat(mapId) {
  clearCombatProgress(mapId); resetMapLoot(mapId);
}
// 同一張地圖直接重新部署（不經過換地圖）：剩下的經費留著，地圖的作戰經費不會再給一次（js/missions.js 的 missionMoneyGiven）
function keepBattleMoney() {
  if (!G || MAP_SAFE || G.moneySettled || window.TEST_MODE || typeof walletSet !== 'function') return;
  G.moneySettled = true; walletSet(Math.max(0, Math.floor(G.money || 0)));
}
// 溫特回到營地站好（跟剛部署時同一套出生點：有營地站營地、有燈照到的優先）。
// 接續作戰、戰敗撤退都用這個；走出入口回來的，之後會再被放到入口旁邊（js/portals.js 的 enterPortal）
function playerBackToCamp() {
  const p = G.player; if (!p) return;
  if (typeof releaseFromCaptors === 'function') releaseFromCaptors(p);   // 被怪物吞著、藤蔓吊著、老鼠王抓著的：先放開（不然又被拉回去）
  const [x, y] = playerSpawnPos(), [c, r] = cellAt(x, y);
  Object.assign(p, { x, y, moving: false, target: null, escSide: null, poolFall: null, drowning: false, trackJump: null, swimRing: false });
  if (typeof hasFloors !== 'undefined' && hasFloors && typeof spawnFloorAt === 'function') p.floor = spawnFloorAt(c, r); else delete p.floor;   // 營地在幾樓就站幾樓
}
// 戰敗撤退：戰場像時間暫停一樣留著。回來時溫特站在營地；營地被打壞的話修回一半，不然一接續又馬上戰敗
const DEFEAT_CAMP_HP = .5;
function suspendDefeatedBattle() {
  G.over = false; G.won = false; G.phase = 'playing'; G.playerDeath = null; G.baseLostT = 0;
  if (G.destroyedBases?.size) campRaidResetAfterCampLost();   // 營地被打爆：突襲怪清掉、突襲倒數重來（js/camp-raid.js）
  for (const s of [...(G.destroyedBases || [])]) {
    const o = seedBaseObstacle(s); if (o) o.hp = Math.ceil(o.maxhp * DEFEAT_CAMP_HP);
    G.destroyedBases.delete(s);
  }
  playerBackToCamp();
  try { suspendCombatProgress(); } catch (_) { systemNotice('無法儲存作戰進度，請確認儲存空間', true); }
}
// 走出入口離開戰鬥地圖（js/portals.js 的 enterPortal）：這張地圖一樣暫停，走回來接著打
function suspendLeavingBattle() {
  if (MAP_SAFE || !MAP || !G || G.over || isNewbieMap() || !missionOfMap(MAP.id)) return;
  try { suspendCombatProgress(); } catch (_) { systemNotice('無法儲存作戰進度，請確認儲存空間', true); }
}
// 存起來的戰場裡，已經不在這次出勤隊伍的隊員拿掉（回傳現在的隊伍名單）。
// 例如上次在這裡受傷、回應變中心住院的人，或在基地被換下來的人：不管是從應變中心出擊、還是搭捷運／走入口過來，都不能跟著戰場一起回來
function dropNonTeamTowers() {
  const team = getTeam();
  G.towers = G.towers.filter(t => {
    if (!TYPES[t.type] || team.includes(t.type)) return true;
    t.hp = 0; return false;   // 怪物還瞄著他的話，當作倒下
  });
  if (!team.includes('ball')) G.npcs = G.npcs.filter(n => n.id !== 'ball');   // 球球在 G.npcs，另外拿掉
  return team;
}
// 接續時從應變中心回來：在基地準備的東西要算數（換了隊員、帶了補給、休息過）。走出入口直接回來的就不用
function resumeSquadFromBase(savedSupply) {
  sortieLastSafe = true; onSortieNewGame();   // 吃掉這次帶的補給、彈匣補滿（js/sortie-supply.js）
  sortie.active = { ...savedSupply, ...sortie.active }; saveSortie();
  const team = dropNonTeamTowers();
  const missing = team.filter(id => !G.towers.some(t => t.type === id));
  if (missing.length) spawnSentries(missing);
  if (typeof regroupSquadAtCamp === 'function') regroupSquadAtCamp();   // 全員回營地重新出現（不留在上次倒下的地方，js/sentry.js）
  // 球球不在 TYPES（是 G.npcs），上面換人管不到：移出了就帶走，新編入就生在要跟的人旁邊
  // （移出的已經在 dropNonTeamTowers 拿掉）
  if (team.includes('ball')) {
    if (!G.npcs.some(n => n.id === 'ball')) spawnWanderers(['ball']);
    const dog = G.npcs.find(n => n.id === 'ball'), who = dogFollowAnchor();   // 球球也回到要跟的人（在營地）旁邊
    if (dog) { dog.x = who.x; dog.y = who.y; dog.target = null; dog.moving = false; }
  }
  for (const t of G.towers) {
    if (!TYPES[t.type]) continue;
    t.maxhp = TYPES[t.type].hp; t.buff = undefined; applySortieBuff(t);
    if (TYPES[t.type].guide && typeof initGuideSP === 'function') { t.sp = undefined; initGuideSP(t); }   // 在基地休息過的 SP
  }
  if (typeof restoreSanitySP === 'function') restoreSanitySP();
}
function restoreCombatProgress() {
  if (MAP_SAFE || !MAP) return false;
  const saved = readCombatProgress()[MAP.id]; if (!saved) return false;
  const lastSafe = sortieLastSafe;
  if (combatSaveOutdated(saved)) { warnRestoreFailed('保留的作戰進度', '戰場存檔是第 ' + (saved.v || 1) + ' 版，現在是第 ' + COMBAT_SAVE_VERSION + ' 版'); clearCombatProgress(MAP.id); systemNotice('遊戲已更新，本次作戰重新部署'); return false; }
  if (saved.signature !== combatMapSignature()) { warnRestoreFailed('保留的作戰進度', '存檔之後地圖改過（大小、擋路格或物件不一樣）'); clearCombatProgress(MAP.id); systemNotice('地圖已更新，本次作戰重新部署'); return false; }
  try {
    const data = combatGraphDecode(saved.graph, MAP.stamps || []);
    if (!data.state?.player || !(data.walls instanceof Set)) throw new Error('戰場資料不完整');
    if (typeof rememberVitals === 'function' && G?.vitalsMapId !== MAP.id) rememberVitals();   // 不會跑 newGame：先記住剛離開那張地圖的 HP、負荷，resumeVitals 才不會套到舊數字
    G = data.state; mapWalls = data.walls; mapDoors = data.doors; doorAddedWalls = data.doorWalls; mapSolidOffsets = data.offsets;
    if (lastSafe !== false) sortie.active = data.activeSupply;   // 走出入口回來的：這趟出勤的補給效果還在
    sortieLastSafe = false; saveSortie();
    if (!window.TEST_MODE && typeof walletGet === 'function') { G.money = walletGet(); G.moneySettled = false; }   // 錢包才是現在的錢：離開時帶回去了，基地裡可能花掉了
    poweredMap = MAP; mapPowerOn = new Set(Array.isArray(data.power) ? data.power : data.power ? [0] : []);   // 舊存檔：true＝沒編號的電路開著
    openElevatorStamp = data.elevator || null;   // 電梯開著還是關著（擋路格已經跟著 mapWalls 一起還原）
    if (typeof dynamoRestore === 'function') dynamoRestore(data.dynamos);   // 開過的發電機維持開著（js/storage-lockers.js）
    reclaimAddedWalls();
    if (typeof setMapObstacleFloor === 'function') for (const o of G.obstacles || []) if (o.floor == null) setMapObstacleFloor(o);   // 舊的保留進度沒記樓層：2 樓的礦物、路障補算成 2 樓（js/maploader.js）
    playerBackToCamp();   // 接續作戰一律從營地出發，不站在上次離開的地方
    if (lastSafe === true) resumeSquadFromBase(data.activeSupply);
    else if (!(typeof practiceOn === 'function' && practiceOn())) dropNonTeamTowers();   // 搭捷運、走入口過來：住院中、沒編入的人不會跟著舊戰場一起出現
    if (lastSafe === true && typeof leaderOnSpawn === 'function') { applyOutfits(); leaderOnSpawn(true); }   // 艾德林帶隊：在基地帶的補給加在玩家身上（js/leader-skills.js）
    if (typeof resumeVitals === 'function') resumeVitals();   // 中間回應變中心治療過：換成現在的 HP、負荷（倒下的隊員治好了就站起來，js/vitals.js）
    applyOutfits(); if (typeof syncSanitySP === 'function') syncSanitySP(); else sanitySP = G.guide; rememberGuideSP(); occCache = null; occCacheFor = null;
    computeFlow(); updateCamera(); updateHUD(); updateBuildToggle();
    // 接續後消耗暫存；下次選「保留進度」才會建立新的暫存。
    clearCombatProgress(MAP.id); systemNotice('已接續上次保留的作戰進度'); return true;
  } catch (error) { warnRestoreFailed('保留的作戰進度', error.message, error); systemNotice('無法接續作戰，將重新部署', true); return false; }
}
// ---- 存檔欄位（設定 → 存檔 1～6）：像時間停止一樣，把「現在這張地圖」整份記下來 ----
// 存的東西跟「保留進度」一樣：溫特在哪、HP、怪物、核心、蓋的建築、隊友位置和狀態、計時、牆、門、電源、電梯…（G 整份）。
// 讀檔時直接把這份放回去，不跑 newGame：不會重新部署、不會再吃一次補給、不會把經費重給一次。
// 地圖後來被編輯器改過（擋路格或物件變了）就放不回去，改成照舊從地圖起點開始。
function snapshotSceneForSlot() {
  if (!MAP || !G || !G.player || G.over || window.STORY_MODE || window.STORY_PREVIEW) return null;   // 戰敗畫面、回憶劇情中：不記現場
  const state = { ...G, effects: [] };   // 爆炸、閃光之類一下就消失的特效不用記
  COMBAT_SKIP_CACHES.forEach(k => delete state[k]);
  return { v: COMBAT_SAVE_VERSION, mapId: MAP.id, signature: combatMapSignature(), graph: combatGraphEncode({
    state, walls: mapWalls, doors: mapDoors, doorWalls: doorAddedWalls,
    offsets: mapSolidOffsets, power: [...mapPowerOn], elevator: openElevatorStamp,
    dynamos: typeof dynamoSnapshot === 'function' ? dynamoSnapshot() : null,
  }, MAP.stamps || []) };
}
// 讀存檔欄位時（js/new-game.js）先把現場放這裡，等 begin 進場時由 restoreSlotScene 放回去
let pendingSlotScene = null;
function queueSlotScene(saved) { pendingSlotScene = saved || null; }
// notice＝放回去之後跳的提示（最終關卡「重新逃跑」也用這個放回蛇王倒下那一刻，js/final-collapse.js）
function restoreSlotScene(notice = '已回到存檔當下的狀態') {
  const saved = pendingSlotScene; pendingSlotScene = null;
  if (!saved || !saved.graph || !MAP || saved.mapId !== MAP.id) return false;
  if (combatSaveOutdated(saved)) { warnRestoreFailed('存檔欄位', '戰場存檔是第 ' + (saved.v || 1) + ' 版，現在是第 ' + COMBAT_SAVE_VERSION + ' 版'); systemNotice('遊戲已更新，存檔當下的現場無法還原，改從地圖起點開始'); return false; }
  if (saved.signature !== combatMapSignature()) { warnRestoreFailed('存檔欄位', '存檔之後地圖改過（大小、擋路格或物件不一樣）'); systemNotice('地圖已更新，存檔當下的現場無法還原，改從地圖起點開始'); return false; }
  try {
    const data = combatGraphDecode(saved.graph, MAP.stamps || []);
    if (!data.state?.player || !(data.walls instanceof Set)) throw new Error('現場資料不完整');
    G = data.state; mapWalls = data.walls; mapDoors = data.doors; doorAddedWalls = data.doorWalls; mapSolidOffsets = data.offsets;
    poweredMap = MAP; mapPowerOn = new Set(Array.isArray(data.power) ? data.power : []);
    openElevatorStamp = data.elevator || null;
    if (typeof dynamoRestore === 'function') dynamoRestore(data.dynamos);
    sortieLastSafe = MAP_SAFE;   // 跟存檔當下一樣：在基地就是在基地、在戰場就是出勤中（補給已經吃過，不會再吃一次）
    reclaimAddedWalls();
    applyOutfits(); if (typeof syncSanitySP === 'function') syncSanitySP(); else sanitySP = G.guide; rememberGuideSP(); occCache = null; occCacheFor = null;
    computeFlow(); updateCamera(); updateHUD(); updateBuildToggle();
    systemNotice(notice);
    return true;
  } catch (error) { warnRestoreFailed('存檔欄位', error.message, error); systemNotice('存檔當下的現場無法還原，改從地圖起點開始', true); return false; }
}
function executeCampPlan(action) {
  if (!['abort', 'preserve'].includes(action)) return false;   // 帳篷作戰計畫的兩個選項（js/camp-interactions.js）
  if (mapIndexOf(MISSION_BASE.map) < 0) { systemNotice('找不到應變中心地圖', true); return; }
  if (mapTransitioning) return;
  try {
    if (action === 'preserve') suspendCombatProgress(); else redeployCombat(MAP.id);
  } catch (_) { systemNotice('無法儲存作戰進度，請確認儲存空間後重試', true); return; }
  closeGroundMenu(); saveGame();
  returnToBase();
  return true;
}

// ---- 劇情地圖（地圖屬性 story，js/maploader.js 的 MAP_STORY）：時間暫停 ----
// 從戰鬥地圖走出入口進劇情地圖時，把戰場（G：怪物、核心、隊友、計時…）跟牆、門、電源、電梯整份留在記憶體裡；
// 劇情地圖裡的時間是另一份 G，原本的戰場完全不會動。從劇情地圖走回原地圖時把留著的放回去，接著打。
// 從劇情地圖走去別張地圖：這場作戰就算結束了（剩下的經費帶回錢包）。
// 進去時也照「走出入口離開戰鬥地圖」存一份到瀏覽器（js/portals.js 呼叫 suspendLeavingBattle）：在劇情地圖裡重新整理、關掉網頁，
// 記憶體那份沒了，下次回到那張戰鬥地圖照樣接著打（2026-12-19；以前只放記憶體，重新整理就整場重來）。
let pausedBattle = null;
function pauseBattleForStory() {
  pausedBattle = { mapId: MAP.id, G, walls: mapWalls, doors: mapDoors, doorWalls: doorAddedWalls, offsets: mapSolidOffsets,
    power: new Set(mapPowerOn), elevator: openElevatorStamp,
    dynamos: typeof dynamoSnapshot === 'function' ? dynamoSnapshot() : null,
    mrtWalls: typeof mrtAddedWalls !== 'undefined' ? mrtAddedWalls : null,
    breakCells: typeof breakableWallCells !== 'undefined' ? breakableWallCells : null,
    breakSolid: typeof breakableWallSolid !== 'undefined' ? breakableWallSolid : null,
    storageWalls: typeof storageAddedWalls !== 'undefined' ? storageAddedWalls : null };
}
function dropPausedBattle() {   // 不回原地圖了：暫停的戰場作廢，剩下的作戰經費帶回錢包（同 js/progression.js 的 settleSortieMoney）
  const g = pausedBattle && pausedBattle.G;
  if (pausedBattle) clearCombatProgress(pausedBattle.mapId);   // 進劇情地圖時另外存的那一份也一起作廢
  pausedBattle = null;
  if (!g || g.moneySettled || window.TEST_MODE || typeof walletSet !== 'function') return;
  g.moneySettled = true; walletSet(Math.max(0, Math.floor(g.money || 0)));
}
// 從劇情地圖走出入口時呼叫（js/portals.js 的 enterPortal）：要去的正是暫停中的那張地圖，就換過去並把戰場放回去；回傳有沒有接續
function resumePausedBattle(toId) {
  if (!pausedBattle) return false;
  if (!MAP_STORY || toId !== pausedBattle.mapId || mapIndexById(toId) < 0) { dropPausedBattle(); return false; }
  const b = pausedBattle; pausedBattle = null;
  clearCombatProgress(toId);   // 記憶體裡的接上了：進劇情地圖時另外存到瀏覽器的那一份不用了（不然下次來會接到舊的）
  b.G.money = G.money;   // 在劇情地圖蓋燈花掉的經費，算在這場作戰裡
  switchMap(mapIndexById(toId));
  closeElevatorMenu(); closeSupplyShop(true); closeBackpack(true); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); assigning = null; setPaused(false);
  G = b.G; mapWalls = b.walls; mapDoors = b.doors; doorAddedWalls = b.doorWalls; mapSolidOffsets = b.offsets;
  if (b.mrtWalls) mrtAddedWalls = b.mrtWalls;
  if (b.breakCells) { breakableWallCells = b.breakCells; breakableWallSolid = b.breakSolid; }
  if (b.storageWalls) storageAddedWalls = b.storageWalls;
  poweredMap = MAP; mapPowerOn = b.power; openElevatorStamp = b.elevator;
  if (typeof dynamoRestore === 'function') dynamoRestore(b.dynamos);
  // switchMap 重新讀地圖時把「2 樓碰撞」整份換回地圖原本的樣子，2 樓的閘門、2 樓物件自帶的擋路格就不見了（2 樓閘門直接走得過去）。
  // 跟其他接續戰場的地方一樣，照放回來的戰場把這些擋路格重新補回去
  reclaimAddedWalls();
  applyOutfits(); if (typeof syncSanitySP === 'function') syncSanitySP(); else sanitySP = G.guide; rememberGuideSP(); occCache = null; occCacheFor = null;
  computeFlow(); updateCamera(); updateHUD(); updateBuildToggle();
  return true;
}

// ---- 劇情地圖裡蓋的建築會留著（例如在時間混亂的房間放的燈）----
// 劇情地圖每次走進來都是新的一份 G，蓋過的建築本來會不見。這裡把溫特蓋的建築（playerBuilt）依地圖記在存檔裡：
// 蓋好、拆掉、離開這張地圖時記下來；下次走進來（js/game.js 的 newGame）照原樣擺回去，不用再花錢。
// 「開始新遊戲」會清掉（js/new-game.js 的 progressKeys）。
const STORY_BUILDS_KEY = 'tudrc_story_builds_v1';
function readStoryBuilds() { try { return JSON.parse(localStorage.getItem(STORY_BUILDS_KEY) || '{}') || {}; } catch (_) { return {}; } }
function rememberStoryBuilds() {
  if (!MAP_STORY || !MAP || !G || !Array.isArray(G.obstacles) || window.STORY_MODE) return;
  const all = readStoryBuilds();
  all[MAP.id] = G.obstacles.filter(o => o.playerBuilt && !(o.hp <= 0)).map(o => ({
    type: o.type, orient: o.orient, c: o.c, r: o.r, w: o.w, h: o.h, solid: o.solid || [], hp: o.hp, maxhp: o.maxhp, blv: o.blv || 1, trap: !!o.trap, slow: o.slow || null, floor: o.floor === 2 ? 2 : undefined }));   // blv：蓋的時候的建築等級（js/build.js）；floor：蓋在 2 樓
  if (!all[MAP.id].length) delete all[MAP.id];
  try { localStorage.setItem(STORY_BUILDS_KEY, JSON.stringify(all)); } catch (_) {}
}
function restoreStoryBuilds() {
  if (!MAP_STORY || !MAP || window.STORY_MODE) return;
  for (const b of readStoryBuilds()[MAP.id] || []) {
    const cells = (b.solid || []).map(([dc, dr]) => (b.c + dc) + ',' + (b.r + dr));
    if (cells.some(k => G.grid[k] || (b.floor === 2 ? wallOnFloor(2, ...k.split(',').map(Number)) : mapWalls.has(k)))) continue;   // 地圖改過、那裡被擋住了：這個就不放（2 樓的照 2 樓的牆看）
    const o = { kind: 'obstacle', playerBuilt: true, type: b.type, orient: b.orient, c: b.c, r: b.r, w: b.w, h: b.h,
      solid: (b.solid || []).map(x => x.slice()), hp: b.hp, maxhp: b.maxhp, blv: b.blv || 1, trap: !!b.trap, slow: b.slow || null };
    if (b.floor === 2) o.floor = 2;   // 蓋在 2 樓的照樣算 2 樓
    for (const k of cells) G.grid[k] = o;
    G.obstacles.push(o);
  }
}
addEventListener('pagehide', rememberStoryBuilds);   // 關掉、重新整理網頁前也記一次
