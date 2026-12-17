// ============================================================
//  捷運的鎖：閘門要刷好遊卡、封鎖的捷運入口要用異質鑰匙解封
//  ・MRT_LOCKS：哪個素材、要什麼道具（item）、用了會不會消耗（consume）、擋路的是哪一排、打開後哪幾格能走。
//  ・閘門（gate）：關著時最下面一排擋路；刷卡後中間那格（門板）打開、紅色門板不畫（這次出勤一直開著）。刷一次用掉一張好遊卡。
//  ・入口（exit）：封鎖時最下面一排擋路；用掉一把異質鑰匙解封，圖換成沒封鎖的出口（解封是永久的，存在 MRT_STORE）。
//    入口裡面如果有出入口（通往捷運地圖），封鎖時不會作用。
//    地圖可以設 "mrtExitKeys": 數字（data/maps.js）：這張地圖的封鎖入口要幾把異質鑰匙才解得開（沒寫＝1 把）。
//    每個入口要什麼才能解封，可以在地圖編輯器選取後用「🚪 門」下拉選單改（stamp.lockItem，選項在 data/doors.js 的 MRT_EXIT_KEYS；
//    'none'＝不用鑰匙、一開始就開著）。沒設＝照下面 MRT_LOCKS 的 item（異質鑰匙）。
//  ・封鎖的入口裡面的出入口通往哪一區，那一區就要「解封這個入口」才會在作戰桌開放（打破核心不算，見 mrtGateOpenTo）。
// ============================================================
const MRT_EXIT_SEALED = { kind: 'exit', item: 'anomaly-key', consume: true, unit: '把', done: '封鎖解開了，可以進去了', sound: 'mrtUnlock' };   // 提示文字照要的道具組（mrtLockedText、mrtLockPrompt）
const MRT_LOCKS = {
  tile_mrt_ticket_gate: { kind: 'gate', item: 'youyou-card', consume: true, unit: '張', open: [1], hole: [26 / 120, 0, 68 / 120, 1],   // 門翼完整範圍：原圖 x=26～94，涵蓋整張高度，避免殘留紅邊。
    locked: '閘門關著（需要好遊卡）', use: '刷好遊卡', done: '嗶！閘門打開了', sound: 'mrtGate' },   // sound：音效編輯器裡的名稱
  tile_mrt_exit_2_sealed: { ...MRT_EXIT_SEALED, openTile: 'tile_mrt_exit_2' },
  tile_mwgnngo0: { ...MRT_EXIT_SEALED, openTile: 'tile_mwgdrgpy' },   // 池核版：Poolcore_mrt-exit-2-sealed.png，解封後換成 Poolcore_mrt-exit-2.png
};
// 這個鎖要什麼道具：封鎖的入口照地圖編輯器的設定（stamp.lockItem），沒設或不認得就用 MRT_LOCKS 的 item
const mrtLockItem = l => l.cfg.kind === 'exit' && l.stamp.lockItem && l.stamp.lockItem !== 'none' && typeof MRT_EXIT_KEYS !== 'undefined' && MRT_EXIT_KEYS[l.stamp.lockItem] ? l.stamp.lockItem : l.cfg.item;
const mrtLockUnit = l => mrtLockItem(l) === l.cfg.item ? (l.cfg.unit || '支') : mrtLockItem(l) === 'youyou-card' ? '張' : '把';
const mrtLockItemName = l => (itemById(mrtLockItem(l)) || {}).name || '鑰匙';
const MRT_GATE_OPEN_SECONDS = .5;
const MRT_STORE = 'tudrc_mrt_unlocked_v1';   // 永久解封的入口（地圖 id → [位置…]）
const MRT_YOUYOU_CHANCE = .3;               // 打開置物櫃找到好遊卡的機率
let mrtUnlocked = {};
try { const d = JSON.parse(localStorage.getItem(MRT_STORE) || '{}'); if (d && typeof d === 'object') mrtUnlocked = d; } catch (_) {}
const mrtToken = s => [s.id, s.c, s.r].join('|');
function mrtSaveUnlocked() { try { localStorage.setItem(MRT_STORE, JSON.stringify(mrtUnlocked)); } catch (_) {} }
// 刷過卡打開的閘門（地圖 id → [位置…]）：離開地圖、搭捷運換站、讀檔再回來都繼續開著，不用再刷一次；
// 重新部署戰場才關回去（js/combat-progress.js 的 resetMapLoot 呼叫 mrtForgetGates）
const MRT_GATE_STORE = 'tudrc_mrt_gates_v1';
let mrtGatesOpen = {};
try { const d = JSON.parse(localStorage.getItem(MRT_GATE_STORE) || '{}'); if (d && typeof d === 'object') mrtGatesOpen = d; } catch (_) {}
function mrtSaveGates() { try { localStorage.setItem(MRT_GATE_STORE, JSON.stringify(mrtGatesOpen)); } catch (_) {} }
function mrtForgetGates(mapId) { if (mrtGatesOpen[mapId]) { delete mrtGatesOpen[mapId]; mrtSaveGates(); } }

// 換地圖、重新開始時：哪些格子要擋（js/game.js 在 setupDoors 之後呼叫）
let mrtAddedWalls = new Set();   // 這裡加進固定牆的格子（G 會整個換掉，所以另外記：重開時先全部還原）
// 放在 2 樓的閘門（圖層名稱有「2樓」，js/maploader.js 的 stampOn2F）：擋路格加進「2 樓碰撞」（js/pathfinding.js 的 floor2Solid），
// 只擋 2 樓的人；一般牆只擋 1 樓，放在那裡 2 樓的人會直接走過去、底下 1 樓的人反而被擋
let mrtAdded2F = new Set();
const mrtLockOn2F = l => typeof hasFloors !== 'undefined' && hasFloors && typeof stampOn2F === 'function' && stampOn2F(l.stamp);
// 這張地圖有封鎖的入口，而且全部解封了（解封是永久的）：之後打破核心不再掉異質鑰匙（js/core-clear.js）；MRT_OPEN_CORE_REWARD 現在沒用到了（碎片改成 data/core-keys.js 的 CORE_DROPS.shards）
const MRT_OPEN_CORE_REWARD = 350;
function mrtExitsAllOpen() {
  const exits = ((G && G.mrtLocks) || []).filter(l => l.cfg.kind === 'exit');
  return exits.length > 0 && exits.every(l => l.open);
}
// ---- 下一區要「解封入口」才開放（js/missions.js 的 missionOpen 呼叫）----
// 打破全部核心只算「這一區已控制」，不再自動開放下一區：地圖 fromId 裡如果有「封鎖的入口、裡面的出入口通往 toId」，
// 要用異質鑰匙解封其中一個，toId 那一區才會開放。
// 回傳：null＝fromId 沒有這種入口（照舊：控制了就開放）；true＝解封了；false＝還封著
function mrtGateOpenTo(fromId, toId) {
  const exits = mrtGateExitsTo(fromId, toId);
  if (!exits) return null;
  const perm = mrtUnlocked[exits.mapId] || [];
  return exits.list.some(s => perm.includes(mrtToken(s)));
}
// 任何一張地圖裡通往 toId 的封鎖入口解封過了沒（例如 W118 的入口通往 R89：解封了 R89 也算打通）
function mrtAnyGateOpenTo(toId) {
  return Object.keys(mrtUnlocked).some(id => mrtGateOpenTo(id, toId) === true);
}
// 找出地圖 fromId 裡通往 toId 的封鎖入口（設成「不用鑰匙」的不算）；沒有就回傳 null
const mrtGateExitCache = new Map();   // 地圖資料遊戲中不會變：算過就記住（作戰桌、T-Pad 每次畫都會問）
function mrtGateExitsTo(fromId, toId) {
  if (!fromId || !toId || typeof mapList !== 'function' || typeof mapTileById !== 'function') return null;
  const key = fromId + '>' + toId;
  if (!mrtGateExitCache.has(key)) mrtGateExitCache.set(key, mrtFindGateExits(fromId, toId));
  return mrtGateExitCache.get(key);
}
function mrtFindGateExits(fromId, toId) {
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const map = mapList().find(m => m && same(m.id, fromId)); if (!map) return null;
  const list = (map.stamps || []).filter(s => {
    const cfg = MRT_LOCKS[s.id]; if (!cfg || cfg.kind !== 'exit' || s.lockItem === 'none') return false;
    const t = mapTileById(s.id) || (typeof MAP_DATA_TILES !== 'undefined' && MAP_DATA_TILES.find(x => x.id === s.id));   // 還沒載入任何地圖時，素材表可能是空的：直接查素材清單
    if (!t) return false;
    const w = mapTileW(t), h = mapTileH(t);
    return (map.portals || []).some(p => p.to && same(p.to, toId) && p.c >= s.c && p.c < s.c + w && p.r >= s.r && p.r < s.r + h);
  });
  return list.length ? { mapId: map.id, list } : null;
}
// 這張地圖還封著的入口通往哪些「還沒開放」的區域（結算畫面提示用，js/missions.js 的 missionWinOverlay）
function mrtSealedNextMissions(mapId) {
  if (typeof MISSIONS === 'undefined' || typeof missionOpen !== 'function') return [];
  return MISSIONS.filter(m => m.map && !missionOpen(m) && mrtGateOpenTo(mapId, m.map) === false);
}
function setupMrtLocks() {
  for (const k of mrtAddedWalls) mapWalls.delete(k);
  mrtAddedWalls = new Set();
  if (typeof floor2Solid !== 'undefined') for (const k of mrtAdded2F) floor2Solid.delete(k);
  mrtAdded2F = new Set();
  G.mrtLocks = [];
  if (!MAP) return;
  const perm = mrtUnlocked[MAP.id] || [], gates = mrtGatesOpen[MAP.id] || [];
  for (const s of MAP.stamps || []) {
    const cfg = MRT_LOCKS[s.id]; if (!cfg) continue;
    const t = mapTileById(s.id); if (!t) continue;
    const o = stampSolidOrigin(s), w = mapTileW(t), h = mapTileH(t), row = o.r + h - 1;   // 擋路格照像素微調對齊圖片（js/maploader.js）
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0);
    const open = cfg.kind === 'exit' ? perm.includes(mrtToken(s)) || s.lockItem === 'none' : gates.includes(mrtToken(s));   // 入口：永久解封、或編輯器設成「不用鑰匙」；閘門：這張地圖刷過卡
    const lock = { stamp: s, cfg, open, cells: [], added: [],
      x: x0 + w * CELL / 2, top: y0, bottom: y0 + h * CELL, c0: o.c, c1: o.c + w - 1, r0: o.r, r1: row };
    for (let dc = 0; dc < w; dc++) lock.cells.push({ key: (o.c + dc) + ',' + row, dc, off: o.off });
    G.mrtLocks.push(lock);
    applyMrtLock(lock);
  }
}
// 接續「保留進度」的戰場（js/combat-progress.js，這時不會跑 newGame）：每個鎖自己加的格子（lock.added）跟著 G 存起來了，
// 但總表 mrtAddedWalls 沒有，重新開始時會刪不掉、閘門就再也打不開。照每個鎖重新湊回來
function restoreMrtLocks() {
  mrtAddedWalls = new Set(); mrtAdded2F = new Set();
  if (!G) return;
  if (!G.mrtLocks) G.mrtLocks = [];
  for (const l of G.mrtLocks) {
    for (const k of l.added || []) mrtAddedWalls.add(k);
    for (const k of l.added2 || []) { mrtAdded2F.add(k); if (typeof floor2Solid !== 'undefined') floor2Solid.add(k); }   // 2 樓碰撞沒有跟著存：補回去
  }
}
// 依開關狀態加／拿掉擋路格（只管原本不是牆的格子）
function applyMrtLock(lock) {
  for (const k of lock.added) { mapWalls.delete(k); mrtAddedWalls.delete(k); }
  for (const k of lock.added2 || []) { if (typeof floor2Solid !== 'undefined') floor2Solid.delete(k); mrtAdded2F.delete(k); }
  lock.added = []; lock.added2 = [];
  const on2F = mrtLockOn2F(lock);
  for (const { key, dc, off } of lock.cells) {
    const passable = lock.open && !lock.opening && (lock.cfg.kind === 'exit' || (lock.cfg.open || []).includes(dc));
    if (passable) continue;
    if (on2F) { if (!floor2Solid.has(key)) { floor2Solid.add(key); lock.added2.push(key); mrtAdded2F.add(key); } }   // 2 樓的閘門：只擋 2 樓
    else if (!mapWalls.has(key)) { mapWalls.add(key); lock.added.push(key); mrtAddedWalls.add(key); addStampSolidOffset(key, off); }
  }
  if (typeof computeFlow === 'function') computeFlow();
}
const mrtLockOf = s => (G && G.mrtLocks || []).find(l => l.stamp === s) || null;
// 畫圖：解封的入口換圖（js/maploader.js 的 drawMapStampImg）
function mrtDisplayTile(s, t) {
  const cfg = MRT_LOCKS[s.id]; if (!cfg || !cfg.openTile) return t;
  const lock = mrtLockOf(s);
  return lock && lock.open ? (mapTileById(cfg.openTile) || t) : t;
}
// 畫圖：打開的閘門不畫門板（回傳要挖掉的範圍，圖片比例）
function mrtStampHole(s) {
  const cfg = MRT_LOCKS[s.id]; if (!cfg || !cfg.hole) return null;
  const lock = mrtLockOf(s);
  return lock && lock.open ? cfg.hole : null;
}
// 捷運入口裡面的出入口：走進去播下樓梯的腳步聲（js/portals.js 的 enterPortal）
const MRT_STAIR_TILES = ['tile_mrt_exit_2', 'tile_mrt_exit_2_sealed', 'tile_mwgdrgpy', 'tile_mwgnngo0'];   // 後兩個是池核版
function mrtStairPortal(pt) {
  return !!MAP && (MAP.stamps || []).some(s => {
    if (!MRT_STAIR_TILES.includes(s.id)) return false;
    const t = mapTileById(s.id); if (!t) return false;
    return pt.c >= s.c && pt.c < s.c + mapTileW(t) && pt.r >= s.r && pt.r < s.r + mapTileH(t);
  });
}
// 封鎖中的入口裡面的出入口不作用（js/portals.js 的 portalNearPlayer）
function mrtPortalBlocked(pt) {
  return (G && G.mrtLocks || []).some(l => !l.open && l.cfg.kind === 'exit' && pt.c >= l.c0 && pt.c <= l.c1 && pt.r >= l.r0 && pt.r <= l.r1);
}

// 對面的門口是不是被封住了：要去的地圖 toId 裡，通回 fromId 的出入口全部在「還封著的入口」裡面
//   （例如 Z62 的捷運入口沒解封，就從 R89 走過去）。過去會困在封鎖線後面出不來，所以不讓人過去（js/portals.js 的 enterPortal）
function mrtFarSideSealed(fromId, toId) {
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const map = mapList().find(m => m && same(m.id, toId)); if (!map) return false;
  const doors = (map.portals || []).filter(p => p.to && same(p.to, fromId)); if (!doors.length) return false;
  const perm = mrtUnlocked[map.id] || [];
  const sealed = (map.stamps || []).filter(s => { const cfg = MRT_LOCKS[s.id]; return cfg && cfg.kind === 'exit' && s.lockItem !== 'none' && !perm.includes(mrtToken(s)); });
  return doors.every(p => sealed.some(s => {
    const t = mapTileById(s.id) || MAP_DATA_TILES.find(x => x.id === s.id); if (!t) return false;
    return p.c >= s.c && p.c < s.c + mapTileW(t) && p.r >= s.r && p.r < s.r + mapTileH(t);
  }));
}

// ---- 互動 ----
function mrtLockNearPlayer() {
  const p = G && G.player; if (!p || p.sitting || p.hp <= 0) return null;
  let best = null, bd = CELL * 1.6;
  for (const l of G.mrtLocks || []) {
    if (l.open) continue;
    if (typeof hasFloors !== 'undefined' && hasFloors && typeof visualFloor === 'function' && visualFloor(p) !== (mrtLockOn2F(l) ? 2 : 1)) continue;   // 不同樓層的閘門刷不到
    // 閘門可以從上下兩邊刷卡（距離算到擋路那排的上下緣）；入口只能從前面（下方）靠近
    let dy;
    if (l.cfg.kind === 'gate') dy = Math.max(0, p.y - l.bottom, l.bottom - CELL - p.y);
    else { if (p.y < l.bottom - 12) continue; dy = l.bottom - p.y; }
    // 左右只算離素材邊緣多遠：很寬的入口（5 格）站在左右兩側前面也算靠近
    const dx = Math.max(0, Math.abs(l.x - p.x) - (l.c1 - l.c0) * CELL / 2);
    const d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}
// 提示、訊息的高度：最多在擋路那排往上 2 格（很高的入口圖片頂端可能在地圖外面，畫在那裡會看不到）
const mrtLabelY = l => Math.max(l.top, l.bottom - 2 * CELL) - 4;
// 要幾個道具：封鎖的入口照地圖的 mrtExitKeys（沒寫＝1）
const mrtLockNeed = l => l.cfg.kind === 'exit' ? Math.max(1, Math.floor(Number(MAP && MAP.mrtExitKeys) || 1)) : 1;
const mrtLockedText = l => l.cfg.kind !== 'exit' ? l.cfg.locked : '入口被封鎖了（需要' + (mrtLockNeed(l) > 1 ? ' ' + mrtLockNeed(l) + ' ' + mrtLockUnit(l) : '') + mrtLockItemName(l) + '）';
function mrtLockPrompt(l) {
  const n = supplyInventory.get(mrtLockItem(l)) || 0, need = mrtLockNeed(l);
  if (n >= need) return l.cfg.kind !== 'exit' ? l.cfg.use : '用' + (need > 1 ? ' ' + need + ' ' + mrtLockUnit(l) : '') + mrtLockItemName(l) + '解開封鎖';
  return n > 0 ? mrtLockedText(l) + '，還差 ' + (need - n) + ' ' + mrtLockUnit(l) : mrtLockedText(l);
}
function useMrtLockNearPlayer() {
  const l = mrtLockNearPlayer(); if (!l) return false;
  const item = mrtLockItem(l), n = supplyInventory.get(item) || 0, need = mrtLockNeed(l);
  if (n > 0 && n < need) {   // 鑰匙不夠（例如要 2 把只有 1 把）：飄字說還差幾把
    sfx('error'); flash(mrtLockPrompt(l), l.x, mrtLabelY(l), '#ffcf89', 1.8); return true;
  }
  if (n <= 0) {   // 沒有好遊卡／異質鑰匙：溫特在對話框說話（對話編輯器裡溫特的「沒有鑰匙打不開」）
    if (typeof winterSay === 'function' && winterSay(lockedNeedKeyText())) return true;
    sfx('error'); flash(mrtLockedText(l), l.x, mrtLabelY(l), '#ffcf89', 1.8); return true;
  }
  if (l.cfg.consume) { if (n <= need) supplyInventory.delete(item); else supplyInventory.set(item, n - need); }
  l.open = true;
  if(l.cfg.kind==='gate'){l.opening=true;l.openProgress=0;
    const list = mrtGatesOpen[MAP.id] = mrtGatesOpen[MAP.id] || [];   // 記住這個閘門開過了（重新部署前一直開著）
    if (!list.includes(mrtToken(l.stamp))) { list.push(mrtToken(l.stamp)); mrtSaveGates(); }
  }
  applyMrtLock(l);
  if (l.cfg.kind === 'exit') {   // 入口解封：永久記住
    const before = typeof MISSIONS !== 'undefined' && typeof missionOpen === 'function' ? MISSIONS.filter(m => !missionOpen(m)) : [];
    (mrtUnlocked[MAP.id] = mrtUnlocked[MAP.id] || []).push(mrtToken(l.stamp)); mrtSaveUnlocked();
    const opened = before.filter(m => missionOpen(m));   // 解封後開放的區域（作戰桌、T-Pad 上看得到了）
    if (opened.length && !window.TEST_MODE) systemNotice('🗺️ 新區域開放：' + opened.map(missionName).join('、'));
    G.effects.push({ ring: true, x: l.x, y: l.bottom - CELL, r: 10, r2: 110, life: .6, life0: .6, color: '#b56bff' });
  }
  if (typeof sfxAt === 'function') sfxAt(l.cfg.sound, l.x, l.bottom, .7, 'mrt-lock');
  flash(l.cfg.done, l.x, mrtLabelY(l), '#9ff0c0', 2);
  if (l.cfg.consume) systemNotice('消耗 ' + need + ' ' + mrtLockUnit(l) + mrtLockItemName(l));
  for (const a of [...G.towers, ...G.npcs]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
  if (typeof updateHUD === 'function') updateHUD();
  if (typeof saveGame === 'function') saveGame();
  return true;
}
// 置物櫃（沒指定內容的）：有機會找到好遊卡（js/storage-lockers.js 呼叫）
function tryYouyouCardFind() {
  if (Math.random() >= MRT_YOUYOU_CHANCE) return false;
  if (!supplyGain('youyou-card', 1)) return false;
  if (typeof showItemPickupNotice === 'function') showItemPickupNotice('youyou-card', 1);
  return true;   // 真的拿到（置物櫃一次只給一樣）
}

// 門翼向兩側收回，完成後才開放通行。
function updateMrtGateAnimations(dt){
  for(const lock of G?.mrtLocks||[]){
    if(!lock.opening)continue;
    lock.openProgress=Math.min(1,(lock.openProgress||0)+dt/MRT_GATE_OPEN_SECONDS);
    if(lock.openProgress>=1){
      lock.opening=false;applyMrtLock(lock);
      for(const actor of [...G.towers,...G.npcs]){actor.navPath=null;actor.navGoal=null;actor.navFailed=false;}
      for(const enemy of G.enemies)if(typeof resetEnemyNavigation==='function')resetEnemyNavigation(enemy);
    }
  }
}
const MRT_GATE_ART = {
  frame: {id:'__mrt-gate-frame',file:'images/捷運車站/mrt-ticket-gate01.png'},
  wings: {id:'__mrt-gate-wings',file:'images/捷運車站/mrt-ticket-gate02.png'},
};
function drawMrtGateAnimation(ctx,stamp,img,x,y,w,h){
  const cfg=MRT_LOCKS[stamp.id];if(cfg?.kind!=='gate')return false;
  const frame=tileImage(MRT_GATE_ART.frame),wings=tileImage(MRT_GATE_ART.wings);
  if(!frame||!wings){ctx.drawImage(img,x,y,w,h);return true;}
  const lock=mrtLockOf(stamp),raw=lock?.open?(lock.openProgress??1):0;
  const progress=raw*raw*(3-2*raw);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  if(progress<1){
    // 門翼圖的中央是透明間隙，左右各半獨立平移，機台最後覆蓋在前。
    const sw=wings.naturalWidth,sh=wings.naturalHeight,travel=w*.3*progress;
    ctx.drawImage(wings,0,0,sw/2,sh,x-travel,y,w/2,h);
    ctx.drawImage(wings,sw/2,0,sw/2,sh,x+w/2+travel,y,w/2,h);
  }
  ctx.drawImage(frame,x,y,w,h);ctx.restore();return true;
}
