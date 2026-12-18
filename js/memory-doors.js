/* ===== 記憶之門（地圖編輯器的門種類「記憶之門」，data/doors.js 的 memory）=====
   - 每扇門在編輯器選取後設定：memoryKey＝用哪把回憶鑰匙（data/items.js 的 MEMORY_KEYS）、memoryScene＝播哪段劇情（data/story-scenes.js）。
   - 鎖著：獨立的「回憶之門」物件（data/doors.js 的 DOOR_TILES 有寫 chain 的，例如 tile_memory_door_red）自己就帶鎖鏈圖，蓋在門上；
     舊的做法（一般的門再疊一張鎖鏈圖：素材名稱、檔名或 id 有 chain／鎖鏈）也照樣能用；兩種都沒有就用程式畫的鎖鏈（js/doors.js）。
   - 回憶之門沒另外選鑰匙時，用那個顏色預設的鑰匙（DOOR_TILES 的 memoryKey）。
   - 帶著鑰匙按 Space：鎖鏈碎成一塊一塊掉下來消失、門打開。鑰匙是重要物品，不會用掉。
     解開過的門記在 tudrc_memory_doors_v1（開新遊戲會重設，js/new-game.js）；有設劇情的門用「地圖＋劇情」記，在編輯器搬門的位置不會又鎖起來。
   - 打開後：門後那間房間的中間地板會發出一圈光（跟疏導的法陣同一種光），站上去按 Space 才問要不要進入回憶（下面的 memorySpot）；
     進入就在遊戲裡直接播劇情（js/story-scene.js），看完回到光圈上。
     看過（或按跳過）之後光圈就消失，房間裡的物件照常可以查看；要重看到 T-Pad「回憶」。看過哪些記在 tudrc_memory_seen_v1。門後不是小房間的（找不到中間）照舊在門口問。。
*/
const MEMORY_DOOR_STORE = 'tudrc_memory_doors_v1';
const MEMORY_CHOICE_DELAY = 1100;   // 鎖鏈碎完、門打開之後過多久才問要不要進入（毫秒）
// 記哪扇門解開過：有設劇情的門用「地圖＋劇情」記，門在編輯器裡搬位置也不會忘；沒設劇情的門才用位置記
const memoryDoorKey = d => d.memoryScene ? MAP.id + '#' + d.memoryScene : MAP.id + '@' + d.stamp.c + ',' + d.stamp.r;
const memoryDoorPosKey = d => MAP.id + '@' + d.stamp.c + ',' + d.stamp.r;   // 舊的記法（2026-12-17 以前）
// 舊存檔轉換：時間混亂的房間 2026-12-17 上面多蓋一排房間，整排門往下移了 6 格，
// 舊存檔記的是「移動前」的位置，照這張表換成那扇門的劇情（不然解開過的門會又鎖起來、用掉的鑰匙也拿不回來）
const MEMORY_DOOR_OLD_SPOTS = {
  map_mvnjr2ze: {
    '6,10': 'red_memory_03', '6,16': 'red_memory_02', '6,22': 'red_memory_01', '6,28': 'red_cat_04', '6,34': 'red_chicken_02',
    '12,10': 'eldrin_memory04_1', '12,16': 'eldrin_memory03_1', '12,22': 'eldrin_memory02_1', '12,28': 'eldrin_memory01_1', '12,34': 'eldrin_winter_talk',
    '18,10': 'avaren_dream04_1', '18,16': 'avaren_dream03_1', '18,22': 'avaren_dream14_1', '18,28': 'avaren_dream13_1', '18,34': 'avaren_cafe_16',
    '24,10': 'winter_training_07', '24,16': 'winter_cocoa_05_2', '24,22': 'winter_cocoa_sentinel', '24,28': 'winter_sandbag_01', '24,34': 'winter_poster_old',
    '30,28': 'memory_kai_02', '30,34': 'Col_memory_01',
  },
};
// 舊記法（用位置記的）換成新記法（地圖＋劇情）；不用換的照原樣
function convertOldMemoryDoorKey(k) {
  const [mapId, pos] = String(k).split('@'), scene = pos && MEMORY_DOOR_OLD_SPOTS[mapId] && MEMORY_DOOR_OLD_SPOTS[mapId][pos];
  return scene ? mapId + '#' + scene : String(k);
}
(function convertOldMemoryDoors() {
  let list; try { list = JSON.parse(localStorage.getItem(MEMORY_DOOR_STORE) || '[]'); } catch (_) { return; }
  if (!Array.isArray(list)) return;
  const out = list.map(convertOldMemoryDoorKey);
  if (out.some((k, i) => k !== String(list[i]))) try { localStorage.setItem(MEMORY_DOOR_STORE, JSON.stringify([...new Set(out)])); } catch (_) {}
})();
// 「解開過的門」「看過的回憶」除了自己那一筆，主存檔（js/save.js 的 saveSnapshot：memoryDoors、memorySeen）也另外存一份，跟鑰匙存在一起。
// 瀏覽器存檔空間滿的時候，新的那一筆可能寫不進去（鑰匙扣掉了、門卻沒記住，重開又鎖上、T-Pad 也看不到）；兩邊合起來看，任何一邊有記到就算（2026-12-19）
const memorySavedCopy = field => {
  try { const v = (JSON.parse(localStorage.getItem('tudrc-save-v1') || 'null') || {})[field]; return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (_) { return []; }
};
const memoryStoreList = key => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
const memoryDoorsAdded = new Set(), memorySeenAdded = new Set();   // 這次開遊戲才記的：寫不進瀏覽器時至少這次還記得，下次自動存檔會跟著主存檔存進去
function memoryStoreWrite(key, set) {
  try { localStorage.setItem(key, JSON.stringify([...set])); } catch (e) { console.warn('記憶之門的紀錄寫不進瀏覽器（空間可能滿了），改靠主存檔裡的那一份', e); }
}
function memoryDoorsOpened() {
  return new Set([...memoryStoreList(MEMORY_DOOR_STORE), ...memorySavedCopy('memoryDoors'), ...memoryDoorsAdded].map(convertOldMemoryDoorKey));
}
function rememberMemoryDoor(d) {
  const k = memoryDoorKey(d); memoryDoorsAdded.add(k);
  const set = memoryDoorsOpened(); set.add(k); memoryStoreWrite(MEMORY_DOOR_STORE, set);
}
// 看過的回憶（劇情 id）：看過的那間房間不再亮光圈
const MEMORY_SEEN_STORE = 'tudrc_memory_seen_v1';
function memoriesSeen() {
  return new Set([...memoryStoreList(MEMORY_SEEN_STORE), ...memorySavedCopy('memorySeen'), ...memorySeenAdded].map(String));
}
// ---- 一次性補償（2026-12-19 nakedwind 定）：以前「解開過的門」可能沒存進去（瀏覽器空間滿），鑰匙扣掉了、門卻又鎖上 ----
// 每種回憶鑰匙算：拿過幾把（好感度給的 favorKeysGiven＋核心掉的精神的鑰匙）－ 記得開過幾扇門 － 身上還有幾把 ＝ 不見的，補回背包。
// 門有記住的不補，所以門開著的不會多拿；做過一次就記在主存檔（memoryKeyRefund），之後不再補。背包放不下的下次開遊戲再補
let memoryKeyRefundDone = false;
function refundLostMemoryKeys() {
  if (memoryKeyRefundDone || window.TEST_MODE || window.PREVIEW_UNLOCK) return;
  const opened = memoryDoorsOpened(), doors = memoryDoorList();
  const obtained = { [CORE_CLEAR.spiritKey]: coreKeyState.spirit || 0 };
  for (const [who, keyId] of Object.entries(KEY_GIVERS)) obtained[keyId] = (obtained[keyId] || 0) + (favorKeysGiven[who] || 0);
  const gave = [];
  let short = false;
  for (const [keyId, got] of Object.entries(obtained)) {
    if (!itemById(keyId)) continue;
    const used = new Set(doors.filter(d => d.key === keyId && memoryDoorOpenedIn(opened, d)).map(d => d.map.id + '#' + d.scene)).size;   // 同一張地圖同一段劇情的門算一扇
    const lost = got - used - (supplyInventory.get(keyId) || 0);
    if (lost <= 0) continue;
    const back = supplyGain(keyId, lost, true);
    if (back < lost) short = true;
    if (back > 0) gave.push(itemById(keyId).name + (back > 1 ? ' ×' + back : ''));
  }
  if (!short) memoryKeyRefundDone = true;
  if (gave.length) systemNotice('🔑 補回之前沒記到的記憶之門用掉的鑰匙：' + gave.join('、') + (short ? '（背包滿了，剩下的下次開遊戲再補）' : ''));
  if (gave.length || memoryKeyRefundDone) saveGame();
}
// 看完（或跳過）一段回憶：記下來，這張地圖上播同一段的光圈慢慢熄掉（從門進去看、從 T-Pad 重看都算）
function rememberMemorySeen(scene) {
  memorySeenAdded.add(scene);
  const set = memoriesSeen(); set.add(scene); memoryStoreWrite(MEMORY_SEEN_STORE, set);
  for (const d of mapDoors) if (d.mode === 'memory' && d.memoryScene === scene && !d.seen) { d.seen = true; d.fadeT = 0; }
}
const memoryScene = d => (typeof STORY_SCENES !== 'undefined' && d.memoryScene && STORY_SCENES[d.memoryScene])
  || (typeof STORY_KAI !== 'undefined' && d.memoryScene && STORY_KAI[d.memoryScene]) || null;   // 也可以是「劇情編輯器（改）」做的劇情（data/story-kai.js）
// 自帶鎖鏈圖的畫法 memoryChainImage／drawMemoryChain 在 js/memory-door-editor.js（遊戲和編輯器共用，塔防原型.html 也有載入）
const memoryDoorRect = d => { const s = d.stamp, t = mapTileById(s.id);
  return { x: OX + s.c * CELL + (s.ox || 0), y: OY + s.r * CELL + (s.oy || 0), w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL }; };
function drawMemoryDoorChain(ctx, d) { const r = memoryDoorRect(d); drawMemoryChain(ctx, d.stamp, r.x, r.y, r.w, r.h); }
const isChainArt = t => !!t && /chain|鎖鏈/i.test([String(t.file || '').startsWith('data:') ? '' : t.file, t.name, t.id].join(' '));

// ---- 開局時（js/doors.js 的 setupDoors）：讀設定、找疊在門上的鎖鏈圖、解開過就直接開著 ----
function setupMemoryDoor(d) {
  d.memoryKey = d.stamp.memoryKey || (memoryDoorTileOf(d.stamp) || {}).memoryKey || null; d.memoryScene = d.stamp.memoryScene ? storyChainStart(d.stamp.memoryScene) : null;   // 分好幾段的劇情：設成中間那段也從第一段播（js/memory-door-editor.js）
  const opened = memoryDoorsOpened();
  d.unlocked = opened.has(memoryDoorKey(d));
  // 其他地圖的舊記法（用位置記的）：門沒搬過，位置對得上就算解開過，順便改成新的記法
  if (!d.unlocked && d.memoryScene && opened.has(memoryDoorPosKey(d)) && !MEMORY_DOOR_OLD_SPOTS[MAP.id]) { d.unlocked = true; rememberMemoryDoor(d); }
  d.seen = !!d.memoryScene && memoriesSeen().has(d.memoryScene);   // 看過了：光圈不亮
  if (d.unlocked) { d.open = true; hideChainArt(d); }
}
// 跟門板左右、上下都有重疊的鎖鏈圖章（每種門都會找：門打開時鎖鏈圖一起藏起來，js/doors.js 的 setDoorOpen）
function findChainArt(d) {
  return (MAP.stamps || []).filter(s => {
    if (s === d.stamp) return false;
    const t = mapTileById(s.id); if (!isChainArt(t)) return false;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0);
    return x0 < d.right && x0 + mapStampW(s, t) * CELL > d.left && y0 < d.y && y0 + mapStampH(s, t) * CELL > d.y0;
  });
}
function hideChainArt(d) { if (G && G.mapDestroyed) for (const s of d.chainArt || []) G.mapDestroyed.add(s); }
function showChainArt(d) { if (G && G.mapDestroyed) for (const s of d.chainArt || []) G.mapDestroyed.delete(s); }

// ---- 按 Space（js/doors.js 的 toggleDoorNearPlayer）----
function memoryDoorInteract(d) {
  if (d.unlocked) { openMemoryChoice(d); return; }
  const key = d.memoryKey && itemById(d.memoryKey);
  const say = text => lockedNeedKey(d.x, d.y, text, d.top);   // 溫特在對話框說「需要特定的鑰匙」（js/doors.js）
  if (!key) { say('被鎖鏈鎖住了，打不開'); return; }
  if (!((supplyInventory.get(key.id) || 0) > 0)) { say('被鎖鏈鎖住了，需要' + key.name); return; }
  // 開一扇門用掉一把鑰匙（鑰匙靠好感度拿：data/gifts.js 的 KEY_FAVOR_STEPS）
  const left = (supplyInventory.get(key.id) || 0) - 1;
  if (left > 0) supplyInventory.set(key.id, left); else supplyInventory.delete(key.id);
  d.unlocked = true; rememberMemoryDoor(d);
  shatterDoorChains(d);
  setDoorOpen(d, true, true);
  if (typeof sfxAt === 'function') { sfxAt('chainUnlock', d.x, d.y, .6, 'door-unlock'); sfxAt(d.sound, d.x, d.y, .6, 'door'); }
  const spot = memorySpot(d); if (spot) spot.t = 0;   // 光圈從現在開始慢慢亮起來
  systemNotice('用掉一把' + key.name + '，解開了記憶之門的鎖鏈' + (left > 0 ? '（還剩 ' + left + ' 把）' : '') + (spot ? '。房間中間亮起了一圈光' : ''));
  if (typeof saveGame === 'function') saveGame();
  if (!spot) setTimeout(() => { if (typeof doorNearPlayer === 'function' && doorNearPlayer() === d) openMemoryChoice(d); }, MEMORY_CHOICE_DELAY);
}

// ---- 房間中間的光圈：門解開後亮起來，溫特站上去按 Space 就能看回憶 ----
const MEMORY_SPOT = {
  roomMax: 60,             // 門後走得到的地板最多幾格才算「一間房間」（走廊、大廳不算）
  near: 34,                // 溫特離「光圈前面站得下的地方」多近可以按 Space（像素）；站在光圈裡面也可以
  up: 40,                  // 光圈畫在站的地方往上幾像素（2026-12-16 nakedwind 調）
  delay: .9, grow: .6,     // 解開門之後過幾秒開始亮、花幾秒亮到最亮
  col: [60, 170, 255],    // 光的顏色（疏導那種淡藍，稍微濃一點，在黃色牆壁的房間裡才看得清楚）
  size: 1.55,              // 光圈比疏導法陣大幾倍（疏導法陣剛好在腳下一圈，站上去會被人擋住）
  pulse: 2.2,              // 一明一暗的速度
  fade: 1.6,               // 看完回憶回到房間後，光圈花幾秒熄掉
  prompt: '觀看回憶',
};
// 門後的房間正中間站得下人的地方 { x, y }（角色站的位置）；中間被桌子、礦物擋住就挪到最近的空地。沒有劇情、不是小房間＝null
function memorySpot(d) {
  if (d.spot === undefined) d.spot = memoryScene(d) ? findMemorySpot(d) : null;
  return d.spot;
}
function findMemorySpot(d) {
  const doorCells = new Set();   // 每扇記憶之門都當成牆，打開的門才不會讓兩間房間連成一間
  for (const o of mapDoors) if (o.mode === 'memory') for (const k of [...o.cells, ...o.own]) doorCells.add(k);
  const floor = (c, r) => inGrid(c, r) && !doorCells.has(c + ',' + r) && !isWall(c, r) && !G.grid[c + ',' + r];
  const rows = d.cells.map(k => Number(k.split(',')[1])), [dc] = cellAt(d.x, d.y);
  for (const r0 of [Math.min(...rows) - 1, Math.max(...rows) + 1]) {   // 先看門的上面，再看下面
    if (!floor(dc, r0)) continue;
    const seen = new Set([dc + ',' + r0]), queue = [[dc, r0]];
    for (let i = 0; i < queue.length && queue.length <= MEMORY_SPOT.roomMax; i++) for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const c = queue[i][0] + a, r = queue[i][1] + b, k = c + ',' + r;
      if (!seen.has(k) && floor(c, r)) { seen.add(k); queue.push([c, r]); }
    }
    if (queue.length > MEMORY_SPOT.roomMax) continue;
    const cs = queue.map(q => q[0]), rs = queue.map(q => q[1]);
    const [mx, my] = center((Math.min(...cs) + Math.max(...cs)) / 2, (Math.min(...rs) + Math.max(...rs)) / 2);
    let best = null, bestScore = Infinity;
    for (const [c, r] of queue) {
      const [x, y] = center(c, r); let score = Math.hypot(x - mx, y - my);
      for (const s of [-1, 1]) if (!seen.has((c + s) + ',' + r)) score += CELL * .6;   // 旁邊被擋住：光圈會被家具遮掉一邊，能不選就不選
      if (score < bestScore) { bestScore = score; best = { x, y, t: 99 }; }
    }
    return best;
  }
  return null;
}
// 溫特站在哪個亮著的光圈上（js/interact.js）
function memorySpotNearPlayer() {
  const p = G.player; if (!p || p.sitting) return null;
  return mapDoors.find(d => {
    const s = d.mode === 'memory' && d.unlocked && !d.seen && memorySpot(d);
    if (!s || s.t <= MEMORY_SPOT.delay) return false;
    const inRing = Math.hypot(s.x - p.x, (s.y - MEMORY_SPOT.up - p.y) / .45) <= 30 * MEMORY_SPOT.size;   // 光圈是壓扁的橢圓
    return inRing || Math.hypot(s.x - p.x, s.y - p.y) <= MEMORY_SPOT.near;   // 光圈中間擺了櫃子時，站在櫃子前面也按得到
  }) || null;
}
function updateMemorySpots(dt) {
  for (const d of mapDoors) if (d.unlocked && d.spot) { d.spot.t += dt; if (d.fadeT != null) d.fadeT += dt; }
}
// 正在亮的光圈：x、y＝光圈中心（地板上），on＝亮起來的進度 0～1，glow＝現在多亮（一明一暗）
function litMemorySpots() {
  if (window.STORY_MODE) return [];   // 劇情播放中：不畫（劇情和戰場共用特效的畫法）
  const now = performance.now() / 1000, out = [];
  for (const d of mapDoors) {
    const s = d.mode === 'memory' && d.unlocked && memorySpot(d); if (!s) continue;
    const left = !d.seen ? 1 : d.fadeT == null ? 0 : 1 - d.fadeT / MEMORY_SPOT.fade;   // 看過了：從 1 慢慢降到 0
    const on = Math.min(left, (s.t - MEMORY_SPOT.delay) / MEMORY_SPOT.grow, 1); if (on <= 0) continue;
    if (!s.shafts) {
      s.shafts = Array.from({ length: 14 }, (_, i) => ({ a: (i + .5) / 14 * Math.PI * 2, h: sv2r(38, 68), ph: Math.random() * 6.28, w: sv2r(9, 15) }));
      s.motes = Array.from({ length: 12 }, () => ({ a: Math.random() * 6.28, k: sv2r(.2, .95), ph: Math.random(), v: sv2r(.22, .4), h: sv2r(50, 85) }));
    }
    out.push({ s, x: s.x, y: s.y - MEMORY_SPOT.up + 14, on, now, glow: on * (.85 + .15 * Math.sin(now * MEMORY_SPOT.pulse)), R: 30 * MEMORY_SPOT.size * (.55 + .45 * on) });
  }
  return out;
}
// 地板上的光圈（人和家具的後面，js/render.js）。用一般的顏色直接塗，不用疊加發光：
// 黃色地板加上藍光會變成灰白色，塗上去才看得出是藍的
function drawMemorySpots(ctx) {
  if (fxSkip(1)) return;
  const col = MEMORY_SPOT.col, lite = sv2Lite(col);
  for (const { x, y, glow, R } of litMemorySpots()) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .45);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.5);   // 整片藍光，往外淡掉
    g.addColorStop(0, sv2rgba(col, .6 * glow)); g.addColorStop(.62, sv2rgba(col, .45 * glow)); g.addColorStop(1, sv2rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, 6.283); ctx.fill();
    const ring = (r, w, c, a) => { ctx.strokeStyle = sv2rgba(c, a * glow); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); };
    ring(R, 11, col, .45); ring(R, 4.5, lite, 1);   // 只有一圈：外面一層藍暈、裡面一條亮線（中間的細圈、往外擴散的光波 2026-12-16 nakedwind 拿掉）
    ctx.restore();
  }
}
// 往上的光柱和光點（畫在黑幕上面、人和家具的前面）：暗處、被櫃子擋住時也看得到
function drawMemorySpotLights(ctx) {
  const col = MEMORY_SPOT.col;
  for (const { s, x, y, glow, R, on, now } of litMemorySpots()) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .6);   // 照在周圍的柔光
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.1);
    g.addColorStop(0, sv2rgba(col, .3 * glow)); g.addColorStop(1, sv2rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 2.1, 0, 6.283); ctx.fill(); ctx.restore();
    for (const b of s.shafts) {
      const bx = x + Math.cos(b.a) * R, by = y + Math.sin(b.a) * R * .45, breathe = .65 + .35 * Math.sin(now * 2 + b.ph), h = b.h * on * (.8 + .2 * breathe);
      const lg = ctx.createLinearGradient(bx, by, bx, by - h); lg.addColorStop(0, sv2rgba(col, .5 * breathe * glow)); lg.addColorStop(1, sv2rgba(col, 0));
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(bx - b.w / 2, by); ctx.lineTo(bx - b.w * .35, by - h); ctx.lineTo(bx + b.w * .35, by - h); ctx.lineTo(bx + b.w / 2, by); ctx.closePath(); ctx.fill();
    }
    for (const m of s.motes) {   // 慢慢往上飄的小光點
      const k = (now * m.v + m.ph) % 1;
      sv2Twinkle(ctx, x + Math.cos(m.a) * R * m.k + Math.sin(now * 1.5 + m.a) * 3, y + Math.sin(m.a) * R * m.k * .45 - k * m.h, 6, col, Math.sin(k * Math.PI) * glow);
    }
    ctx.restore();
  }
}

// ---- 鎖鏈碎掉：把鎖鏈圖切成小塊，往外彈、受重力掉到地上彈一下，再淡出 ----
function shatterDoorChains(d) {
  const arts = (d.chainArt || []).map(s => { const t = mapTileById(s.id);
    return { s, img: tileImage(t), x: OX + s.c * CELL + (s.ox || 0), y: OY + s.r * CELL + (s.oy || 0), w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL }; });
  if (memoryChainImage(d.stamp)) arts.push({ s: d.stamp, img: memoryChainImage(d.stamp), ...memoryDoorRect(d) });   // 回憶之門自帶的鎖鏈圖也一起碎
  let x0 = d.left, y0 = d.y0, x1 = d.right, y1 = d.y;
  for (const a of arts) { x0 = Math.min(x0, a.x); y0 = Math.min(y0, a.y); x1 = Math.max(x1, a.x + a.w); y1 = Math.max(y1, a.y + a.h); }
  const W = Math.ceil(x1 - x0), H = Math.ceil(y1 - y0), src = document.createElement('canvas');
  src.width = W; src.height = H;
  const g = src.getContext('2d'); g.imageSmoothingEnabled = false;
  if (arts.length) for (const a of arts) {
    if (!(a.img && a.img.complete && a.img.naturalWidth)) continue;
    g.save(); g.translate(a.x - x0 + a.w / 2, a.y - y0 + a.h / 2); g.scale(a.s.fx ? -1 : 1, a.s.fy ? -1 : 1);
    g.drawImage(a.img, -a.w / 2, -a.h / 2, a.w, a.h); g.restore();
  } else {   // 沒有鎖鏈圖：碎掉的是程式畫的鎖鏈
    const h = d.y - d.y0; g.translate(-x0, -y0);
    drawChainX(g, d.left + 2, d.y0 + h * .2, d.right - 2, d.y - 6, 0);
  }
  hideChainArt(d);
  let alpha = null; try { alpha = g.getImageData(0, 0, W, H).data; } catch (_) {}   // file:// 開啟時讀不到像素：每一塊都留
  const P = 7, rnd = (a, b) => a + Math.random() * (b - a), cy = (d.y0 + d.y) / 2, list = G.memoryShards || (G.memoryShards = []);
  for (let py = 0; py < H; py += P) for (let px = 0; px < W; px += P) {
    if (alpha) {   // 只留有畫到東西的小塊
      let hit = 0;
      for (let yy = py; yy < Math.min(H, py + P); yy += 2) for (let xx = px; xx < Math.min(W, px + P); xx += 2) if (alpha[(yy * W + xx) * 4 + 3] > 40) hit++;
      if (hit < 2) continue;
    }
    const x = x0 + px + P / 2, y = y0 + py + P / 2, away = Math.sign(x - d.x) || (Math.random() < .5 ? -1 : 1);
    list.push({ src, sx: px, sy: py, x, y, vx: away * rnd(20, 110) + (x - d.x) * 1.5, vy: rnd(-170, -40) + (y - cy) * .8,
      rot: 0, vr: rnd(-9, 9), t: 0, life: rnd(1, 1.6), floor: d.y + rnd(-2, 10) });
  }
  // 碎掉的瞬間：紫色閃光、衝擊環、小火花、鏡頭輕震
  if (typeof addLightFlash === 'function') addLightFlash('lightning', d.x, cy, .9);
  G.effects.push({ ring: true, x: d.x, y: cy, r: 6, r2: 52, life: .35, life0: .35, color: '#d6c2ff' });
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, sp = rnd(70, 170);
    G.effects.push({ particle: true, kind: 'spark', x: d.x, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(1.6, 2.8), life: rnd(.25, .45), life0: .45, color: '#e5d8ff' });
  }
  if (typeof addShake === 'function') addShake(3);
}
function updateMemoryShards(dt) {
  if (!G.memoryShards || !G.memoryShards.length) return;
  for (const p of G.memoryShards) {
    p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -.3; p.vx *= .55; p.vr *= .5; }   // 掉到地上彈一下
  }
  G.memoryShards = G.memoryShards.filter(p => p.t < p.life);
}
function drawMemoryShards(ctx) {
  for (const p of G.memoryShards || []) {
    const k = p.t / p.life, P = 7;
    ctx.save(); ctx.globalAlpha = k < .55 ? 1 : 1 - (k - .55) / .45; ctx.imageSmoothingEnabled = false;
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.drawImage(p.src, p.sx, p.sy, P, P, -P / 2, -P / 2, P, P);
    ctx.restore();
  }
}

// ---- 要不要進入回憶：跟遊戲對話框同風格的小視窗 ----
let memoryChoice = null;
const canAskMemory = () => !window.STORY_MODE && G && G.running && !G.over && !(typeof paused !== 'undefined' && paused) && G.player && G.player.hp > 0;
function openMemoryChoice(d) {
  if (!canAskMemory()) return;   // 倒下、結算、暫停中、已經在回憶裡：不問
  const scene = memoryScene(d);
  if (!scene) { flash('門後還什麼都沒有……', d.x, d.top, '#c9b5ff', 1.6); return; }   // 劇情還沒做好
  closeMemoryChoice(true);
  MOVE_KEYS.forEach(k => { keys[k] = false; });
  const box = document.createElement('section');
  box.id = 'memoryChoice'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'memoryChoiceTitle');
  box.innerHTML = '<small>記憶之門</small><h2 id="memoryChoiceTitle"></h2><p class="sub"></p><p>要進入這段回憶嗎？</p>' +
    '<div><button type="button" data-memory="cancel">取消</button><button type="button" data-memory="enter" class="go">進入</button></div>';
  box.querySelector('h2').textContent = storyWholeTitle(d.memoryScene);   // 分好幾段的劇情顯示整段的名字（不寫 -1）
  box.querySelector('.sub').textContent = scene.subtitle || '';
  document.getElementById('wrap').appendChild(box);
  memoryChoice = { box, door: d };
  box.querySelector('[data-memory="enter"]').focus();
  sfx('menu');
}
function closeMemoryChoice(silent = false) {
  if (!memoryChoice) return;
  memoryChoice.box.remove(); memoryChoice = null;
  if (!silent) sfx('switch');
}
function enterMemory() {
  const d = memoryChoice && memoryChoice.door; if (!d) return;
  closeMemoryChoice(true);
  if (typeof saveGame === 'function') saveGame();   // 劇情播放中不存檔：進去前先存
  if (!StoryScene.playFromGame(d.memoryScene, () => { rememberMemorySeen(d.memoryScene); systemNotice('……回到了現實。這段回憶之後可以在 T-Pad 的「回憶」重看'); })) flash('這段回憶打不開', d.x, d.top, '#ff8f8f', 1.6);
}
function memoryChoiceAction(name) { if (name === 'enter') enterMemory(); else closeMemoryChoice(); }
// 視窗開著時：擋住遊戲的按鍵和滑鼠，只處理視窗自己的按鈕
window.addEventListener('keydown', e => {
  if (!memoryChoice) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat) return;
  const buttons = [...memoryChoice.box.querySelectorAll('button')], i = buttons.indexOf(document.activeElement);
  if (e.key === 'Escape') closeMemoryChoice();
  else if (['ArrowLeft', 'ArrowRight', 'Tab', 'a', 'd', 'A', 'D'].includes(e.key)) buttons[(i + 1 + buttons.length) % buttons.length].focus();
  else if (e.key === ' ' || e.key === 'Enter') memoryChoiceAction(document.activeElement?.dataset.memory || 'enter');
}, true);
window.addEventListener('keyup', e => { if (memoryChoice) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
for (const type of ['pointerdown', 'mousedown', 'mouseup', 'contextmenu', 'wheel']) {
  window.addEventListener(type, e => { if (memoryChoice && !memoryChoice.box.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
}
window.addEventListener('click', e => {
  if (!memoryChoice) return;
  const b = e.target.closest('[data-memory]');
  if (b && memoryChoice.box.contains(b)) { e.preventDefault(); e.stopImmediatePropagation(); memoryChoiceAction(b.dataset.memory); }
  else if (!memoryChoice.box.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

// ---- 💡 房間的燈要等記憶之門解開才亮（地圖設定勾「💡 房間的燈要等門解開才亮」MAP.lampsFollowDoors，例如時間混亂的房間）----
// 每盞會亮的燈具（js/lighting.js 的 MAP_LAMP_TILES，例如森林吊燈）自動找「正下方最近的那扇記憶之門」＝走進這間房要開的門：
//   門在燈的下面（至少低 2 格）、左右差不到 3 格，挑最近的一扇。
// 那扇門還鎖著：燈先不亮；用鑰匙解開門的那一刻燈就亮起來（解開過的門記在存檔，下次進來燈也是亮的）。
// 燈下面沒有記憶之門的（例如最下面走廊的燈）：照常一直亮。
let lampDoorCache = null, lampDoorCacheFor = null;
function lampDoorOf(s) {
  if (lampDoorCacheFor !== mapDoors || !lampDoorCache) { lampDoorCache = new Map(); lampDoorCacheFor = mapDoors; }
  if (lampDoorCache.has(s)) return lampDoorCache.get(s);
  const t = mapTileById(s.id), lx = OX + s.c * CELL + (s.ox || 0) + (t ? mapStampW(s, t) * CELL / 2 : CELL / 2);
  let best = null;
  for (const d of mapDoors) {
    if (d.mode !== 'memory' || !d.stamp || d.stamp.r < s.r + 2) continue;
    const dt = mapTileById(d.stamp.id), dx = OX + d.stamp.c * CELL + (d.stamp.ox || 0) + (dt ? mapStampW(d.stamp, dt) * CELL / 2 : CELL / 2);
    if (Math.abs(dx - lx) > CELL * 3) continue;
    if (!best || d.stamp.r < best.stamp.r) best = d;
  }
  lampDoorCache.set(s, best);
  return best;
}
// js/lighting.js 的 getLights 問：這盞燈現在要不要先暗著
function lampWaitsForDoor(s) {
  if (typeof MAP === 'undefined' || !MAP || !MAP.lampsFollowDoors || typeof mapDoors === 'undefined') return false;
  const d = lampDoorOf(s);
  return !!d && !d.unlocked;
}
