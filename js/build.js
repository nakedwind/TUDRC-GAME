/* ===== 建築系統 =====
   建築的放置判定（只看擋路格）、建築選單、放置動畫與塵埃。
   建築種類與數值在 data/objects.js（用「物件編輯器.html」調整）。
*/
window.addEventListener('keydown', e => { if (!e.repeat && e.key.toLowerCase() === 'r') rotateBuild(); });   // R＝建築轉向

// ---- 佈署物件查詢 ----
const buildAt = (c, r) => G.grid[c + ',' + r];
// 這個點有沒有被格子上的東西擋住（pick(c, r)＝那一格算不算擋、回傳擋的東西）：
// 地圖上用方向鍵微調過位置的建築、礦物（o.off＝偏了幾像素，js/maploader.js 的 seedOtherMapObstacles）照微調後的範圍算，不是整格整格對齊
// 加速：哪些格子旁邊（含自己）有微調過位置的東西。不在這裡面的格子，只要看自己那格就好，不用把旁邊 8 格一格一格問
//   （隊員找路一次要問上萬次，W118 光這個就要十幾毫秒）。微調過的東西只有地圖開場擺的（js/maploader.js 擺的時候會叫它重算），
//   玩家蓋的建築都對齊格子；保險起見遊戲時間每半秒也重算一次（用 js/game.js 每幀的時間 last，不呼叫 performance.now：一次找路問上萬次，光呼叫它就很慢）
let gridOffNearCache = { grid: null, at: -1e9, set: null };
function gridOffNearSet() {
  const now = typeof last === 'number' ? last : 0, C = gridOffNearCache;
  if (C.grid === G.grid && now >= C.at && now - C.at < 500) return C.set;
  const set = new Set();
  for (const k in G.grid) {
    const o = G.grid[k]; if (!o || !o.off) continue;
    const i = k.indexOf(','), c = +k.slice(0, i), r = +k.slice(i + 1);
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) set.add((c + dc) + ',' + (r + dr));
  }
  gridOffNearCache = { grid: G.grid, at: now, set };
  return set;
}
function gridBlockAtPoint(x, y, pick) {
  const [c, r] = cellAt(x, y), here = pick(c, r);
  if (here && !here.off) return here;
  const near = gridOffNearSet();
  if (!near.size || !near.has(c + ',' + r)) return here && here.off ? gridBlockOffHit(x, y, c, r, here) : null;   // 附近沒有微調過的東西：結果只看自己那格
  for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
    const o = pick(c + dc, r + dr); if (!o) continue;
    const off = o.off || [0, 0], x0 = OX + (c + dc) * CELL + off[0], y0 = OY + (r + dr) * CELL + off[1];
    if (x >= x0 && x < x0 + CELL && y >= y0 && y < y0 + CELL) return o;
  }
  return null;
}
function gridBlockOffHit(x, y, c, r, o) {   // 保險：微調過的東西自己那格（照理不會走到這裡）
  const off = o.off || [0, 0], x0 = OX + c * CELL + off[0], y0 = OY + r * CELL + off[1];
  return x >= x0 && x < x0 + CELL && y >= y0 && y < y0 + CELL ? o : null;
}
// 溫特、隊員走路用：格子上的東西（建築、礦物、順順宮帽…）只擋同一層的人
const gridAtPointForWalker = (x, y) => gridBlockAtPoint(x, y, (c, r) => { const go = G.grid[c + ',' + r]; return go && (!hasFloors || (go.floor === 2 ? 2 : 1) === floorCtx) ? go : null; });
const barrierAt = (c, r) => { if (!floorScoped) floorUnscoped(); const o = G.grid[c + ',' + r]; return (o && o.kind === 'obstacle' && (!hasFloors || (o.floor === 2 ? 2 : 1) === floorCtx)) ? o : null; };   // 陸橋：建築只擋同一層的（js/pathfinding.js）
function removeBarrier(o) {
  if (o.isBase && o.hp <= 0 && o.baseStamp) {
    if (!G.destroyedBases) G.destroyedBases = new Set();
    G.destroyedBases.add(o.baseStamp);
  }
  obstacleSolidCells(o).forEach(([dc, dr]) => {
    const key = (o.c + dc) + ',' + (o.r + dr);
    if (G.grid[key] === o) delete G.grid[key];
  });
  if (o.mapSource) G.mapDestroyed.add(o.mapSource);
  G.obstacles = G.obstacles.filter(x => x !== o);
  if (typeof onObstacleRemoved === 'function') onObstacleRemoved(o);   // 油桶／油箱：爆炸或漏油（js/oil-barrels.js）
}

// 沒有 solid 的舊資料仍以整張圖片範圍擋路。
function variantSolidCells(v) {
  if (Array.isArray(v.solid)) return v.solid;
  const cells = [];
  for (let dc = 0; dc < (v.w || 1); dc++) for (let dr = 0; dr < (v.h || 1); dr++) cells.push([dc, dr]);
  return cells;
}
function obstacleSolidCells(o) {
  if (Array.isArray(o.solid)) return o.solid;
  return variantSolidCells({ w: o.w || 1, h: o.h || 1 });
}

// ---- 建築放置：圖片須在地圖內，只有 solid 格會擋路／不可重疊 ----
// 黑暗規則：一般建築可以蓋在亮處、或光圈外 LIGHT.buildMargin 像素內（預設 1 格，邊緣有點暗也能蓋）；
// 「會發光的建築」（探照燈等）可蓋得更遠（光圈外 LIGHT.placeMargin 像素內），用來一步步推光。
const emitsLight = ob => !!(LIGHT.buildings && LIGHT.buildings[ob.id]);
const placeExtra = ob => emitsLight(ob) ? LIGHT.placeMargin : (LIGHT.buildMargin ?? 40);
// 放置時要檢查的格子：有擋路格就看擋路格；完全不擋路的（露營燈）就看整個佔地，不然會被放到牆上
function placeCheckCells(v) {
  const solid = variantSolidCells(v);
  if (solid.length) return solid;
  const cells = []; for (let dc = 0; dc < (v.w || 1); dc++) for (let dr = 0; dr < (v.h || 1); dr++) cells.push([dc, dr]);
  return cells;
}
// 這個建築蓋下去算幾樓：平常跟著溫特（站在樓梯上半段也算 2 樓）；
// 但要檢查的格子全都是「只有 2 樓、沒有 1 樓」的地方（js/maploader.js 的 floor2OnlyCells）時一律算 2 樓——
// 不然溫特站在一樓（例如手扶梯底下）往 2 樓的地面放燈，燈會被算成一樓的，照不到 2 樓
function buildFloorAt(v, c, r) {
  if (!hasFloors) return 1;
  if (typeof floor2OnlyCells === 'function') {
    const only = floor2OnlyCells(), cells = placeCheckCells(v);
    if (cells.length && cells.every(([dc, dr]) => only.has((c + dc) + ',' + (r + dr)))) return 2;
  }
  return visualFloor(G && G.player);
}
function canPlaceObstacle(v, c, r, lightExtra = 0) {
  // 陸橋：溫特在幾樓就蓋在幾樓（二樓只能蓋在 2 樓地面上，js/pathfinding.js）；只有 2 樓的地方一律蓋在 2 樓
  return onFloorDo(buildFloorAt(v, c, r), () => canPlaceObstacleNow(v, c, r, lightExtra));   // 照建築要蓋的那一層判斷（js/pathfinding.js）
}
function canPlaceObstacleNow(v, c, r, lightExtra = 0) {
  if (c < 0 || r < 0 || c + v.w > COLS || r + v.h > ROWS) return false;
  if (typeof elevatorCoversCell === 'function')   // 電梯（含門口前面一排）：整個佔地都不能壓到
    for (let dc = 0; dc < (v.w || 1); dc++) for (let dr = 0; dr < (v.h || 1); dr++) if (elevatorCoversCell(c + dc, r + dr)) return false;
  if (typeof escalatorCoversCell === 'function')   // 手扶梯（含扶手）：整個佔地都不能壓到（js/escalators.js）
    for (let dc = 0; dc < (v.w || 1); dc++) for (let dr = 0; dr < (v.h || 1); dr++) if (escalatorCoversCell(c + dc, r + dr)) return false;
  // 只有「擋路格(solid)」才要求空地／不壓牆／不疊其他建築的擋路格／夠亮；
  // 其餘格子只是圖片，可以疊在牆或其他建築的圖片前面。
  for (const [dc, dr] of placeCheckCells(v)) {
    const cc = c + dc, rr = r + dr;
    if (!inGrid(cc, rr)) return false;
    if (typeof tileBoxCoversCell === 'function' && tileBoxCoversCell(cc, rr)) return false;   // 素材碰撞方框蓋住這格（js/tile-collisions.js）
    if (isWall(cc, rr) || isEntrance(cc, rr)) return false;
    if (typeof deepWaterBlocksCell === 'function' && deepWaterBlocksCell(cc, rr)) return false;   // 深水區不能蓋（js/swim-ring.js）
    if (hasFloors && rampCells.has(cc + ',' + rr)) return false;   // 樓層出入口（手扶梯）上不能蓋
    if (G.grid[cc + ',' + rr]) return false;         // 既有建築的擋路格
    if (!cellNearLight(cc, rr, lightExtra)) return false;
    // （蓋在玩家／哨兵身上是允許的：放下去的瞬間，救援機制會自動把人推到旁邊空位）
  }
  return true;
}
// 建築離溫特夠不夠近（BUILD_RANGE 格內，量到建築佔地最近的地方）
function buildInRange(v, c, r) {
  const p = G && G.player; if (!p || typeof BUILD_RANGE === 'undefined') return true;
  const x0 = OX + c * CELL, y0 = OY + r * CELL, x1 = x0 + (v.w || 1) * CELL, y1 = y0 + (v.h || 1) * CELL;
  const dx = Math.max(x0 - p.x, 0, p.x - x1), dy = Math.max(y0 - p.y, 0, p.y - y1);
  return Math.hypot(dx, dy) <= BUILD_RANGE * CELL;
}
function footprintNearLight(v, c, r, extra) {
  // 亮度只看「擋路格」，跟放置判定／預覽框一致
  for (const [dc, dr] of placeCheckCells(v)) if (!cellNearLight(c + dc, r + dr, extra)) return false;
  return true;
}
// 放不了建築：建造位置跳字＋右上角系統提示（同一句 1.5 秒內不重複，連續點擊才不會洗版）
const buildFailNoticeAt = {};
function buildFail(msg, c, r, color = '#ff8f8f') {
  sfx('error');
  flash(msg, ...center(c, r), color);
  const now = performance.now();
  if (now - (buildFailNoticeAt[msg] || 0) > 1500) { buildFailNoticeAt[msg] = now; systemNotice(msg, true); }
  return false;
}
function placeObstacle(ob, c, r) {
  if(!ob||DISABLED_BUILD_IDS.has(ob.id))return false;
  const v = ob[buildOrient], extra = placeExtra(ob);
  if (!buildInRange(v, c, r)) return buildFail('太遠了', c, r);
  // 要蓋的地方有深水格：蓋不了。坐在救生圈上也可以蓋在岸上、救生台上（只看蓋的位置，不看人在哪；js/swim-ring.js）
  if (typeof deepWaterBlocksCell === 'function' && placeCheckCells(v).some(([dc, dr]) => deepWaterBlocksCell(c + dc, r + dr))) return buildFail('水太深了，蓋不了東西', c, r);
  if (!footprintNearLight(v, c, r, extra)) return buildFail('太黑了', c, r, '#ffd24a');
  if (!canPlaceObstacle(v, c, r, extra)) return buildFail('不能放這裡', c, r);
  if (ob.trap && typeof landmineAt === 'function' && landmineAt(c, r)) return buildFail('已經有地雷了', c, r);
  // 不擋路的建築（鐵絲網、露營燈…）不會被擋路格擋住，要另外檢查：同一格不能疊同一種
  const passable = !ob.trap && ((typeof SLOW_BUILDINGS !== 'undefined' && SLOW_BUILDINGS[ob.id]) || !variantSolidCells(v).length);
  if (passable && sameBuildingOverlaps(ob.id, v, c, r)) return buildFail('已經有' + ob.name + '了', c, r);
  if (G.money < ob.cost) return buildFail('經費不足', c, r);
  G.money -= ob.cost; if (G.battle) G.battle.spent += ob.cost; if (typeof achieveOnSpend === 'function') achieveOnSpend('build', ob.cost);   // 結算畫面：本次花掉的經費
  // 地雷（trap）埋在地上、減速建築（鐵絲網）可以走過去：都不登記擋路格
  const slow = typeof SLOW_BUILDINGS !== 'undefined' && SLOW_BUILDINGS[ob.id];
  const solid = ob.trap || slow ? [] : variantSolidCells(v).map(cell => cell.slice());
  const blv = buildLevel(ob.id) || 1, hp = Math.max(1, Math.round(ob.hp * buildBoost({ playerBuilt: true, type: ob.id, blv }, 'hp')));   // 建築等級：血量（開發工坊「開發建築物」升級）
  const o = { kind: 'obstacle', playerBuilt: true, type: ob.id, blv, orient: buildOrient, c, r, w: v.w, h: v.h, solid, hp, maxhp: hp, spawnT: 0, trap: !!ob.trap, slow: slow || null };
  if (buildFloorAt(v, c, r) === 2) o.floor = 2;   // 蓋在陸橋上：只擋 2 樓的人、燈只照 2 樓、畫在 2 樓
  solid.forEach(([dc, dr]) => { G.grid[(c + dc) + ',' + (r + dr)] = o; });
  G.obstacles.push(o);
  if (typeof rememberStoryBuilds === 'function') rememberStoryBuilds();   // 劇情地圖：蓋好就記下來（js/combat-progress.js）
  sfx(LIGHT.buildings && LIGHT.buildings[ob.id] ? 'placeLight' : 'place');   // 放置成功：燈類建築（探照燈、露營燈…，data/balance.js 的 LIGHT.buildings）播放燈聲，其他是落地「叩」聲
  return true;
}

// ---- 建築選單（障礙物 = data/objects.js；裝飾 = data/decorations.js）----
const buildBar = document.getElementById('buildbar');
const buildToggle = document.getElementById('buildToggle');
const buildQuickSlots = document.getElementById('buildQuickSlots');
const demolishToggle = document.getElementById('demolishToggle');
let buildOrient = 'h';         // 目前方向：h 橫版 / v 直版（按 R 切換）
let buildCat = 'obstacle';     // 全部可建造物件統一歸為障礙物
let buildTargetCell = null;    // 從地面情境選單指定的建築格
const BUILD_CATS = [['obstacle', '🧱 障礙物']];
const DECOS = (typeof DECORATIONS !== 'undefined') ? DECORATIONS : [];
// 能不能蓋：一開始只有 NEWBIE_START.builds 那幾種（data/balance.js），其他的要到諾亞的開發工坊開發（下面的 buildWorkshopEntries）
// 新手區照樣只能蓋那幾種（開發好的也不行）
const buildStarter = id => !NEWBIE_START.builds || NEWBIE_START.builds.includes(id);
const buildUnlocked = id => buildStarter(id) || !!(typeof equipState !== 'undefined' && equipState.builds && equipState.builds[id]);
const buildAllowedHere = id => (typeof isNewbieMap === 'function' && isNewbieMap()) ? buildStarter(id) : buildUnlocked(id);
const buildAll = () => [...OBSTACLES, ...DECOS].filter(o => !DISABLED_BUILD_IDS.has(o.id));   // 遊戲裡有的全部建築（不管開發了沒）
const buildList = () => buildAll().filter(o => buildAllowedHere(o.id));
// 依 id 找建築（跨兩類），放置時用
const buildableById = id => DISABLED_BUILD_IDS.has(id) || !buildAllowedHere(id) ? null : (OBSTACLES.find(o => o.id === id) || DECOS.find(o => o.id === id));
// 排列：先照 BUILD_ORDER，其他的接在後面（物件編輯器新增的建築會自動出現在最後）
const BUILD_ORDER = ['camping_lights', 'searchlight', 'wirecloth', 'roadblocks', 'wirefence', 'landmine'];
const buildQuickIds = () => [...BUILD_ORDER.filter(id => buildableById(id)), ...buildList().map(o => o.id).filter(id => !BUILD_ORDER.includes(id))];

// ---- 開發工坊：開發新的建築（js/equipment.js 的 workshopEntries／workshopBuy 會呼叫）----
const buildDevCost = id => {
  const d = (typeof BUILD_DEV !== 'undefined' && (BUILD_DEV[id] || BUILD_DEV.default)) || { shards: 50 };
  const shards = d.shards | 0;
  return { shards, money: Number.isFinite(d.money) ? d.money : wsMoney('bld:' + id, 0, shards) };
};
// ---- 建築等級（開發工坊「開發建築物」頁升級；每一級的數值在 data/balance.js 的 BUILD_UPGRADE，js/workshop-config.js 的 buildUpgradeData）----
// 等級存在 equipState.buildLv（跟裝備一起存檔）；開發好、或一開始就能蓋的＝Lv1；還沒開發＝0
const buildLevel = id => buildUnlocked(id) ? Math.max(1, Math.min(buildUpgradeData(id).max, ((typeof equipState !== 'undefined' && equipState.buildLv) || {})[id] | 0 || 1)) : 0;
// 溫特蓋的這個建築：k（hp 血量、dmg 攻擊力、cook 煮飯速度）是原本的幾倍。蓋下去時的等級記在 o.blv；地圖上原本擺的＝1 倍
function buildBoost(o, k) {
  if (!o || !o.playerBuilt) return 1;
  const arr = buildUpgradeData(o.type)[k]; if (!arr) return 1;
  return (arr[Math.max(1, Math.min(arr.length, o.blv || 1)) - 1] ?? 100) / 100;
}
function buildWorkshopEntries() {
  return buildAll().map(o => {
    const lv = buildLevel(o.id), u = buildUpgradeData(o.id), cost = buildDevCost(o.id), look = workshopExtraLook('bld:' + o.id);   // 圖片大小、位移（開發工坊編輯器）
    const up = lv && lv < u.max ? u.cost[lv - 1] || 0 : 0;
    return { key: 'bld:' + o.id, kind: 'build', def: { ...o, ...look }, name: o.name, lv, max: u.max, icon: wsAmmoIcon('<img src="' + o.h.file + '" alt="">', look), image: o.h.file, emoji: '🧱',
      tag: '建築', worn: false, about: workshopBuildAbout(lv > 0, 'bld:' + o.id),   // 說明：開發工坊編輯器可以改（js/workshop-config.js）
     
      stat: n => workshopBuildStat(o, n), canDev: !lv, where: '', devCost: cost.shards, upCost: up, devMoney: cost.money,
      upMoney: up ? wsMoney('bld:' + o.id, lv, up) : 0, buy: lv ? 'bu:' + o.id : 'bld:' + o.id };
  });
}
function buildWorkshopBuy(kind, id) {
  if (kind === 'bu') {   // 升級建築
    const o = buildAll().find(x => x.id === id), lv = buildLevel(id), u = buildUpgradeData(id); if (!o || !lv || lv >= u.max) return true;
    const shards = u.cost[lv - 1] || 0;
    if (!spendWorkshop(shards, wsMoney('bld:' + id, lv, shards))) return true;
    (equipState.buildLv || (equipState.buildLv = {}))[id] = lv + 1;
    saveEquipment(); workshopLevelFx('up', o.name + '　Lv' + lv + ' → Lv' + (lv + 1), lv + 1 >= u.max);
    showWorkshopToast('🧱 「' + o.name + '」升到 Lv' + (lv + 1) + '（之後蓋的才會變強）');
    return true;
  }
  if (kind !== 'bld') return false;
  const o = buildAll().find(x => x.id === id); if (!o || buildUnlocked(id)) return true;
  const cost = buildDevCost(id);
  if (!spendWorkshop(cost.shards, cost.money)) return true;
  equipState.builds[id] = true;
  const q = buildQuickState(), free = q.ids.indexOf(null);   // 快捷欄有空格：自動放進去
  if (free >= 0) q.ids[free] = id;
  saveEquipment(); workshopLevelFx('dev', o.name);   // 升級特效（js/equipment.js）
  showWorkshopToast('🧱 諾亞開發好了「' + o.name + '」' + (free >= 0 ? '，已經放進建築快捷欄' : '，可以從「🧱 建築」拖到快捷欄'));
  renderBuildQuickSlots(); renderBuildBar();
  return true;
}

// ---- 下方建築快捷欄：幾格、每格放哪個，玩家自己決定（存在 equipState.buildQuick，跟裝備一起存檔）----
// ・建築選單裡的 − ＋ 調格數；把選單裡的建築拖到某一格＝放進那一格；快捷欄的格子互相拖＝交換位置；右鍵＝清空那一格
function buildQuickState() {
  const B = typeof BUILD_QUICK !== 'undefined' ? BUILD_QUICK : { min: 1, max: 8, start: 4 };
  if (typeof equipState === 'undefined') return { n: B.start, ids: buildQuickIds().slice(0, B.start) };   // 裝備還沒讀進來（載入中）：先照預設
  let q = equipState.buildQuick;
  if (!q || !Array.isArray(q.ids)) {   // 第一次：照預設順序把能蓋的放進去
    const ids = buildAll().filter(o => buildUnlocked(o.id)).map(o => o.id);
    const n = Math.max(B.start, Math.min(B.max, ids.length));
    const order = [...BUILD_ORDER.filter(id => ids.includes(id)), ...ids.filter(id => !BUILD_ORDER.includes(id))];
    q = equipState.buildQuick = { n, ids: order.slice(0, n) };
  }
  q.n = Math.max(B.min, Math.min(B.max, q.n | 0 || B.start));
  q.ids = q.ids.slice(0, q.n).map(id => id && buildAll().some(o => o.id === id) && buildUnlocked(id) ? id : null);
  while (q.ids.length < q.n) q.ids.push(null);
  q.ids = q.ids.map((id, i) => id && q.ids.indexOf(id) === i ? id : null);   // 同一個建築只放一格
  return q;
}
function setBuildQuickSlot(index, id, fromIndex) {
  const q = buildQuickState(); if (index < 0 || index >= q.n) return;
  if (fromIndex != null && fromIndex >= 0) [q.ids[index], q.ids[fromIndex]] = [q.ids[fromIndex], q.ids[index]];   // 快捷欄裡互換
  else {
    const was = id ? q.ids.indexOf(id) : -1;
    if (was >= 0) q.ids[was] = q.ids[index];   // 已經在別格：兩格交換
    q.ids[index] = id;
  }
  saveEquipment(); sfx('switch'); renderBuildQuickSlots(); renderBuildBar();
}
function changeBuildQuickCount(d) {
  const q = buildQuickState(), B = BUILD_QUICK, n = Math.max(B.min, Math.min(B.max, q.n + d));
  if (n === q.n) { sfx('error'); return; }
  q.n = n; buildQuickState(); saveEquipment(); sfx('switch'); renderBuildQuickSlots(); renderBuildBar();
}
function renderBuildQuickSlots() {
  buildQuickSlots.innerHTML = '';
  const q = buildQuickState();
  q.ids.forEach((id, index) => {
    const ob = id && buildableById(id);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'build-quick-slot' + (ob ? '' : ' empty');
    button.dataset.slot = index;
    if (!ob) {   // 空格（或這張地圖不能蓋的，例如新手區）：點了打開建築選單
      button.dataset.tip = '空的快捷格：打開「🧱 建築」，把建築拖到這裡'; button.dataset.tipKey = 'build-empty';
      button.setAttribute('aria-label', '空的建築快捷格');
      button.innerHTML = '<i class="bq-art" aria-hidden="true">＋</i><span>空</span>';
      button.addEventListener('click', () => { if (buildBar.classList.contains('hidden')) buildToggle.click(); });
      buildQuickSlots.appendChild(button);
      return;
    }
    button.dataset.buildId = id;
    button.dataset.tip = '經費 $' + ob.cost + '・HP ' + ob.hp + '（右鍵清空這格）'; button.dataset.tipKey = 'build-' + id;   // 懸停提示（js/hover-tip.js）；名稱本來就寫在圖示下面
    button.setAttribute('aria-label', '建造' + ob.name);
    button.innerHTML = '<i class="bq-art" aria-hidden="true"><img src="' + ob[buildOrient].file + '" alt=""></i><span>' + ob.name + '</span>';   // bq-art：只把圖片裁在框裡，名稱不會被切掉（css/style.css）
    button.addEventListener('click', () => selectBuildType(id));
    button.addEventListener('contextmenu', e => { e.preventDefault(); if (G && G.selType === 'build:' + id) G.selType = null; setBuildQuickSlot(index, null); updateBuildToggle(); });
    button.draggable = true;   // 也可以直接拖到地圖上蓋（下面的 buildDrag）；拖到別格＝交換位置
    buildQuickSlots.appendChild(button);
  });
  if (typeof refreshHoverTip === 'function') refreshHoverTip();
}
// 拖到快捷欄的格子上：選單裡的建築＝放進這格；快捷欄的格子＝交換
buildQuickSlots.addEventListener('dragover', e => {
  const slot = e.target.closest && e.target.closest('.build-quick-slot');
  if (!slot || !(buildDrag || [...e.dataTransfer.types].includes('application/x-tudrc-build'))) return;
  e.preventDefault(); e.dataTransfer.dropEffect = buildDrag ? 'move' : 'copy';
  buildQuickSlots.querySelectorAll('.drag-over').forEach(b => b !== slot && b.classList.remove('drag-over'));
  slot.classList.add('drag-over');
});
buildQuickSlots.addEventListener('dragleave', e => { const slot = e.target.closest && e.target.closest('.build-quick-slot'); if (slot && !slot.contains(e.relatedTarget)) slot.classList.remove('drag-over'); });
buildQuickSlots.addEventListener('drop', e => {
  const slot = e.target.closest && e.target.closest('.build-quick-slot'); if (!slot) return;
  e.preventDefault(); e.stopPropagation();
  const index = +slot.dataset.slot, id = buildDrag ? buildDrag.id : e.dataTransfer.getData('application/x-tudrc-build');
  const from = buildDrag ? buildDrag.from : null;
  if (buildDrag) endBuildDrag();
  if (id && buildableById(id)) setBuildQuickSlot(index, id, from); else renderBuildQuickSlots();
});
// ---- 從建築選單拖到快捷欄：按住選單裡的建築、移動超過幾個像素就算開始拖，一張小圖跟著滑鼠；在快捷格上放開＝放進那格 ----
// 只是點一下（沒移動）照常是「選這個建築」。用滑鼠事件自己做，在一般瀏覽器和 Claude 的預覽視窗都能拖。
const BUILD_MENU_DRAG_START = 6;   // 滑鼠按住後移動超過幾個像素才算在拖（太小會把手抖的點擊當成拖）
let buildMenuDrag = null;          // { id, img, x0, y0, ghost }：拖的是哪種建築、它的圖、按下去的位置、跟著滑鼠的小圖
function startBuildMenuDrag(e, id, img) {
  if (e.button !== 0) return;
  buildMenuDrag = { id, img, x0: e.clientX, y0: e.clientY, ghost: null };
}
function buildMenuDragSlot(e) {    // 滑鼠底下是哪一個快捷格（小圖設了不擋滑鼠，所以找得到底下的格子）
  const el = document.elementFromPoint(e.clientX, e.clientY);
  return el && el.closest && el.closest('#buildQuickSlots .build-quick-slot');
}
function clearBuildMenuDrag() {
  if (buildMenuDrag && buildMenuDrag.ghost) buildMenuDrag.ghost.remove();
  buildMenuDrag = null;
  buildQuickSlots.querySelectorAll('.drag-over').forEach(b => b.classList.remove('drag-over'));
}
window.addEventListener('pointermove', e => {
  const d = buildMenuDrag; if (!d) return;
  if (!d.ghost) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < BUILD_MENU_DRAG_START) return;
    d.ghost = document.createElement('img');   // 開始拖：做一張跟著滑鼠的半透明小圖
    d.ghost.src = d.img; d.ghost.alt = '';
    d.ghost.style.cssText = 'position:fixed;width:44px;height:44px;object-fit:contain;image-rendering:pixelated;opacity:.85;pointer-events:none;z-index:99999;transform:translate(-50%,-50%)';
    document.body.appendChild(d.ghost);
  }
  d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px';
  const slot = buildMenuDragSlot(e);   // 經過的快捷格亮起來
  buildQuickSlots.querySelectorAll('.drag-over').forEach(b => b !== slot && b.classList.remove('drag-over'));
  if (slot) slot.classList.add('drag-over');
});
window.addEventListener('pointerup', e => {
  const d = buildMenuDrag; if (!d) return;
  const dragged = !!d.ghost, slot = dragged && buildMenuDragSlot(e);
  clearBuildMenuDrag();
  if (!dragged) return;   // 沒拖：當成一般點擊，讓按鈕自己處理
  // 拖過了：放開後瀏覽器還會送一次「點擊」，把它吃掉，免得被當成點了選單外面（關選單）或點了建築
  const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
  window.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
  if (slot && buildableById(d.id)) setBuildQuickSlot(+slot.dataset.slot, d.id);
});
window.addEventListener('pointercancel', clearBuildMenuDrag);
window.addEventListener('blur', clearBuildMenuDrag);
function selectBuildType(id) {
  if (!G || !G.running || !MAP_FIELD || !buildableById(id)) return;   // 劇情地圖也能蓋（自己放燈照亮）
  if (buildTargetCell) {
    const [c, r] = buildTargetCell;
    const placed = placeObstacle(buildableById(id), c, r);
    if (placed) { buildTargetCell = null; buildBar.classList.add('hidden'); }
    renderBuildBar(); updateBuildToggle(); updateHUD();
    return;
  }
  G.selType = G.selType === 'build:' + id ? null : 'build:' + id;
  buildBar.classList.add('hidden');
  closeGroundMenu(); sfx('button'); renderBuildBar(); updateBuildToggle();
}

// ---- 拖曳蓋建築：把下方建築欄的按鈕拖到地圖上放開，就在那一格蓋（跟快捷欄拖道具一樣，js/quick-slots.js）----
// 拖曳中地圖上照常畫半透明預覽（放不下是紅框）；放不下就照點擊蓋的規則提示（太遠了、太黑了、經費不足…）
let buildDrag = null;   // { id, prevSel, from }：拖的是哪種建築、拖之前選的是什麼、從快捷欄第幾格拖出來
const buildCanvas = document.getElementById('cv');
function buildDragCell(e) {
  const rect = buildCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (buildCanvas.width / rect.width) / VIEW_SCALE + cam.x;
  const y = (e.clientY - rect.top) * (buildCanvas.height / rect.height) / VIEW_SCALE + cam.y;
  const [c, r] = cellAt(x, y);
  return inGrid(c, r) ? [c, r] : null;
}
function endBuildDrag() {   // 放開後建築欄會重畫，被拖的按鈕不在畫面上、收不到 dragend：放開時也收尾
  if (!buildDrag) return;
  if (typeof releaseMoveKeys === 'function') releaseMoveKeys();   // 拖曳中瀏覽器收不到放開按鍵：全部放開，不然溫特會一直走
  if (G && G.selType === 'build:' + buildDrag.id) G.selType = buildDrag.prevSel;
  buildDrag = null; renderBuildBar(); updateBuildToggle();
}
buildQuickSlots.addEventListener('dragstart', e => {
  const button = e.target.closest && e.target.closest('.build-quick-slot');
  if (!button || !G || !G.running || G.over || !MAP_FIELD || !buildableById(button.dataset.buildId)) { e.preventDefault(); return; }
  buildDrag = { id: button.dataset.buildId, prevSel: G.selType, from: +button.dataset.slot };
  G.selType = 'build:' + buildDrag.id; buildTargetCell = null; closeGroundMenu();
  e.dataTransfer.setData('application/x-tudrc-build', buildDrag.id); e.dataTransfer.effectAllowed = 'copy';
  const ghost = document.createElement('div');   // 拖著的小圖不要畫（地圖上已經有預覽）：給一個透明的
  ghost.style.cssText = 'position:fixed;left:-50px;top:-50px;width:1px;height:1px;';
  document.body.appendChild(ghost); e.dataTransfer.setDragImage(ghost, 0, 0); setTimeout(() => ghost.remove());
});
buildCanvas.addEventListener('dragover', e => {
  if (!buildDrag) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
  hoverCell = buildDragCell(e);   // 拖曳中沒有 mousemove：預覽跟著游標要自己更新（js/game.js 的 hoverCell）
});
buildCanvas.addEventListener('drop', e => {
  if (!buildDrag) return;
  e.preventDefault();
  const cell = buildDragCell(e), ob = buildableById(buildDrag.id);
  if (cell && ob) { spawnGroundRipple(e.clientX, e.clientY); placeObstacle(ob, cell[0], cell[1]); updateHUD(); }
  endBuildDrag();
});
document.addEventListener('dragend', endBuildDrag);
document.addEventListener('drop', () => setTimeout(endBuildDrag));

const obstacleImgs = {};       // 預先載入每種物件的兩張圖（障礙物＋裝飾共用）
[...OBSTACLES, ...DECOS].forEach(o => {
  obstacleImgs[o.id] = {};
  ['h', 'v'].forEach(k => { const im = new Image(); im.src = o[k].file; obstacleImgs[o.id][k] = im; });
});
function renderBuildBar() {
  buildBar.innerHTML = '';
  const quickHint = document.createElement('div');
  quickHint.className = 'build-quick-hint';
  quickHint.textContent = '把建築拖到下方快捷欄的格子（右鍵清空那格）';
  buildBar.appendChild(quickHint);
  // 快捷欄要幾格：− ＋（BUILD_QUICK.min～max，data/balance.js）
  const q = buildQuickState(), count = document.createElement('div');
  count.className = 'build-quick-count';
  count.innerHTML = '<span>快捷欄格數</span><button type="button" data-d="-1" aria-label="少一格"' + (q.n <= BUILD_QUICK.min ? ' disabled' : '') + '>−</button><b>' + q.n + '</b><button type="button" data-d="1" aria-label="多一格"' + (q.n >= BUILD_QUICK.max ? ' disabled' : '') + '>＋</button>';
  count.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b) changeBuildQuickCount(+b.dataset.d); });
  buildBar.appendChild(count);
  if (buildTargetCell) {
    const note = document.createElement('div'); note.className = 'build-target';
    note.textContent = '選擇要建造的物件';
    buildBar.appendChild(note);
  }
  // 目前分類的項目
  buildList(buildCat).forEach(o => {
    const v = o[buildOrient];
    const b = document.createElement('button');
    b.className = 'tbtn build' + (G && G.selType === 'build:' + o.id ? ' sel' : '');
    b.title = '點擊建造，或拖到下方快捷欄替換';
    // 拖到快捷欄：自己追滑鼠（下面的 startBuildMenuDrag），不用瀏覽器內建的拖放——內建拖放在 Claude 的預覽視窗裡拖不動
    b.addEventListener('pointerdown', e => startBuildMenuDrag(e, o.id, v.file));
    b.addEventListener('dragstart', e => e.preventDefault());
    const image=document.createElement('img');image.src=v.file;image.alt='';image.draggable=false;
    const info=document.createElement('span');info.className='build-option-info';
    const name=document.createElement('span');name.className='build-option-name';name.textContent=o.name;
    const stats=document.createElement('span');stats.className='build-option-stats';stats.textContent='$'+o.cost+'　HP '+o.hp;
    info.append(name,stats);b.append(image,info);
    b.addEventListener('click', () => {
      if (buildTargetCell) {
        const [targetC, targetR] = buildTargetCell;
        G.selType = 'build:' + o.id;
        const placed = placeObstacle(o, targetC, targetR);
        G.selType = null;
        if (placed) { buildTargetCell = null; buildBar.classList.add('hidden'); }
        sfx('button'); renderBuildBar(); updateBuildToggle(); updateHUD();
        return;
      }
      selectBuildType(o.id);
    });
    buildBar.appendChild(b);
  });
  const newbie = typeof isNewbieMap === 'function' && isNewbieMap();
  buildAll().filter(o => !buildAllowedHere(o.id)).forEach(o => {   // 不能蓋的：灰色、不能點也不能拖
    const b = document.createElement('div'); b.className = 'tbtn build locked';
    b.innerHTML = '<img src="' + o[buildOrient].file + '" alt=""><span class="build-option-info"><span class="build-option-name">🔒 ' + o.name + '</span><span class="build-option-stats">' +
      (newbie && buildUnlocked(o.id) ? '新手區不能蓋' : '找諾亞的開發工坊開發') + '</span></span>';
    buildBar.appendChild(b);
  });
  const rot = document.createElement('button');
  rot.className = 'tbtn rotate';
  rot.innerHTML = '↻ 轉向 (R)<small>目前：' + (buildOrient === 'h' ? '橫版' : '直版') + '</small>';
  rot.addEventListener('click', rotateBuild);
  buildBar.appendChild(rot);
}
function rotateBuild() { buildOrient = buildOrient === 'h' ? 'v' : 'h'; sfx('switch'); renderBuildBar(); renderBuildQuickSlots(); updateBuildToggle(); }
// 「🧱 建築」按鈕高亮＝選單開著或已選好建築
function updateBuildToggle() {
  const placing = !!(G && G.selType && (G.selType.startsWith('build:') || G.selType === 'demolish'));
  const active = !buildBar.classList.contains('hidden') || !!(G && G.selType && G.selType.startsWith('build:'));
  buildToggle.classList.toggle('sel', !!active);
  demolishToggle.classList.toggle('sel', !!(G && G.selType === 'demolish'));
  buildQuickSlots.querySelectorAll('.build-quick-slot').forEach((button, index) =>
    button.classList.toggle('sel', !!(G && G.selType === 'build:' + button.dataset.buildId)));
  document.getElementById('wrap').classList.toggle('placing-building', placing);
  document.getElementById('wrap').classList.toggle('demolishing', !!(G && G.selType === 'demolish'));   // 拆除模式：游標變槌子（css/style.css）
  if (placing && typeof closeFieldCommandMenu === 'function') closeFieldCommandMenu();
}
demolishToggle.addEventListener('click', () => {
  if (!G || !G.running || !MAP_FIELD) return;
  const wasActive = G.selType === 'demolish';
  closeBuildMenu(); closeGroundMenu();
  G.selType = wasActive ? null : 'demolish';
  if (!wasActive && G.player) flash('點選要拆的建築', G.player.x, G.player.y - 28, '#ffd479');
  sfx('button'); updateBuildToggle();
});
buildToggle.addEventListener('click', () => {
  const hadTarget = !!buildTargetCell;
  buildTargetCell = null;
  if (hadTarget) renderBuildBar();
  const opening = buildBar.classList.contains('hidden');
  buildBar.classList.toggle('hidden', !opening);
  if (G.selType === 'demolish') G.selType = null;
  sfx(opening ? 'menu' : 'switch');
  if (!opening && G.selType && G.selType.startsWith('build:')) { G.selType = null; renderBuildBar(); }   // 手動收起＝取消選取
  updateBuildToggle();
});
// 關閉建築選單並取消選取（Esc 或程式呼叫）
function closeBuildMenu() {
  // 載入編隊的收合設定時，game.js 還沒建立 G；先收起選單即可。
  const gameReady = typeof G !== 'undefined' && !!G;
  const hadTarget = !!buildTargetCell;
  buildTargetCell = null;
  if (hadTarget && gameReady) renderBuildBar();
  buildBar.classList.add('hidden');
  if (!gameReady) return;
  if (G.selType && (G.selType.startsWith('build:') || G.selType === 'demolish')) { G.selType = null; renderBuildBar(); }
  updateBuildToggle();
}
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && (!buildBar.classList.contains('hidden') || (G && G.selType && (G.selType.startsWith('build:') || G.selType === 'demolish')))) {
    e.preventDefault(); closeBuildMenu(); return;   // preventDefault：這次 Esc 用掉了（js/save.js 的 Esc 層級）
  }
  // 數字鍵不再選建築：1／2 留給切換槍枝（js/flare.js）；建築請點下方快捷欄
});
renderBuildQuickSlots();

// ---- 建築放置動畫：從上方掉下 → 落地壓扁 → 回彈，落地瞬間揚起塵埃 ----
const DROP = {
  fall: 0.16,      // 掉落時間（秒）
  squash: 0.10,    // 壓扁時間
  rebound: 0.18,   // 回彈時間
  height: 70,      // 從多高掉下來（像素）
};
const DROP_TOTAL = DROP.fall + DROP.squash + DROP.rebound;
// 依動畫進行到第 t 秒，回傳目前的位移與縮放（null＝動畫結束，正常畫）
function dropAnim(t) {
  if (t === undefined || t >= DROP_TOTAL) return null;
  if (t < DROP.fall) {                       // 掉落：加速往下
    const p = t / DROP.fall;
    return { dy: -DROP.height * (1 - p * p), sx: 1, sy: 1 };
  }
  if (t < DROP.fall + DROP.squash) {         // 壓扁：變矮變寬
    const p = (t - DROP.fall) / DROP.squash;
    return { dy: 0, sx: 1 + 0.18 * Math.sin(p * Math.PI), sy: 1 - 0.22 * Math.sin(p * Math.PI) };
  }
  const p = (t - DROP.fall - DROP.squash) / DROP.rebound;   // 回彈：微微拉高再回正
  const k = 0.06 * Math.sin(p * Math.PI);
  return { dy: 0, sx: 1 - k, sy: 1 + k };
}
// 落地瞬間在建築底部揚起塵埃
function spawnDust(o) {
  const w = (o.w || 1) * CELL, x0 = OX + o.c * CELL, yb = OY + (o.r + (o.h || 1)) * CELL;
  for (let i = 0; i < 10; i++) {
    const px = x0 + Math.random() * w;
    const side = px < x0 + w / 2 ? -1 : 1;   // 往左右兩側飄
    const life = 0.45 + Math.random() * 0.3;
    G.effects.push({
      dust: true, x: px, y: yb - 2 - Math.random() * 5,
      vx: side * (20 + Math.random() * 55), vy: -(12 + Math.random() * 28),
      r: 2.5 + Math.random() * 3.5, life, life0: life,
    });
  }
}

// ---- 建築欄可以收起來（收合狀態跟隊員欄一起記在瀏覽器，js/team.js 的 hudCollapsed）----
function applyBuildCollapse() {
  const bar = document.getElementById('buildToolbar'), btn = document.getElementById('buildCollapse');
  if (!bar || !btn || typeof hudCollapsed === 'undefined') return;
  const folded = !!hudCollapsed.build;
  bar.classList.toggle('collapsed', folded);
  btn.textContent = '';   // 收起來也一樣是細長的按鈕，只換箭頭方向
  btn.title = folded ? '展開建築欄' : '收起建築欄';
  btn.setAttribute('aria-expanded', !folded);
  if (folded && typeof closeBuildMenu === 'function') closeBuildMenu();   // 收起來時順便關掉建築清單
}
document.getElementById('buildCollapse')?.addEventListener('click', e => {
  e.stopPropagation();
  setHudCollapsed('build', !hudCollapsed.build); applyBuildCollapse();
});
applyBuildCollapse();
// 建築太多、欄位放不下時：滑鼠滾輪可以左右捲
document.querySelector('#buildToolbar .build-fold')?.addEventListener('wheel', e => {
  const f = e.currentTarget; if (f.scrollWidth <= f.clientWidth) return;
  e.preventDefault(); f.scrollLeft += e.deltaY || e.deltaX;
}, { passive: false });

// ---- 減速建築（鐵絲網）：站在上面的速度倍率（data/balance.js 的 SLOW_BUILDINGS）----
// who：'enemy' 怪物、'ally' 溫特和隊員。疊好幾個也只算最慢的那個
function slowFactorAt(x, y, who, actor) {   // actor：誰在走（黏著彈的黏膠要知道是不是飛在空中；坑洞、土堆、黏膠、鐵絲網都只影響同一樓層的人；沒給＝當成在地上、不分樓層）
  if (!G || !G.obstacles) return 1;
  const [c, r] = cellAt(x, y);
  let k = 1;
  for (const o of G.obstacles) {
    if (!o.slow || o.hp <= 0) continue;
    if (actor && !fieldHits(o.floor || 1, actor)) continue;   // 陸橋上／下：別層的鐵絲網踩不到
    if (c >= o.c && r >= o.r && c < o.c + (o.w || 1) && r < o.r + (o.h || 1)) k = Math.min(k, o.slow[who] ?? 1);
  }
  if (typeof burrowMouseSlowAt === 'function') k = Math.min(k, burrowMouseSlowAt(x, y, actor));   // 版權老鼠死後的洞（js/burrowing-mouse.js）
  const swim = typeof swimRingSpeedAt === 'function' ? swimRingSpeedAt(x, y) : 1;   // 坐救生圈在深水區划水：用地圖設定的划水速度（js/swim-ring.js），不再算水素材的速度
  if (swim < 1) k = Math.min(k, swim);
  else if (typeof waterSlowAt === 'function') k = Math.min(k, waterSlowAt(x, y));   // 走在水裡（js/water.js：素材勾了「這是水」，速度 % 在編輯器填）
  if (typeof glueSlowAt === 'function') k = Math.min(k, glueSlowAt(x, y, actor));   // 黏著彈的黏膠（js/special-guns.js）
  if (typeof pitSlowAt === 'function') k = Math.min(k, pitSlowAt(x, y, who, actor));   // 地上的坑洞（js/pits.js：素材勾了「這是坑洞」，速度 % 在編輯器填）
  return k;
}
// 這個位置是不是已經有同一種建築（不擋路的建築一格只能放一個）
function sameBuildingOverlaps(id, v, c, r) {
  const w = v.w || 1, h = v.h || 1;
  return G.obstacles.some(o => o.type === id && o.hp > 0 && c < o.c + (o.w || 1) && o.c < c + w && r < o.r + (o.h || 1) && o.r < r + h);
}
// 怪物踩在減速建築上會慢慢把它磨壞（SLOW_BUILDINGS[id].wear：每 every 秒、每隻怪磨掉 dmg）；game.js 的 update 每幀呼叫
function updateSlowBuildingWear(dt) {
  for (const o of [...G.obstacles]) {
    if (!o.slow || !o.slow.wear || o.hp <= 0) continue;
    const n = G.enemies.filter(e => !e.dead && e.hp > 0 && !e.flying && (() => { const [c, r] = cellAt(e.x, e.y); return c >= o.c && r >= o.r && c < o.c + (o.w || 1) && r < o.r + (o.h || 1); })()).length;
    if (!n) { o.wearT = 0; continue; }   // 沒人踩：重新計時
    o.wearT = (o.wearT || 0) + dt;
    if (o.wearT < o.slow.wear.every) continue;
    o.wearT -= o.slow.wear.every;
    o.hp -= o.slow.wear.dmg * n; o.hitT = .15;   // 每隻踩著的怪各磨一次，閃一下紅
    if (o.hp <= 0) { o.lastHitBy = 'enemy'; removeBarrier(o); computeFlow(); }
  }
}
