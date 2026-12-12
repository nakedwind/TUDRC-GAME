/* ===== 坐椅子：找附近的椅子、坐下、站起來 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 坐椅子 ----
// 座位＝地圖上「可以坐的磚塊」，位置含編輯器的微調位移；
// sortY 沿用那張圖在深度排序裡的值，坐上去時 +0.5 就會畫在椅子上面。
let seatCache = null, seatCacheFor = null;
function mapSeats() {
  if (seatCache && seatCacheFor === MAP) return seatCache;
  const occByStamp = new Map(), occByCell = new Map();
  for (const it of mapOccluders()) {
    if (it.kind === 'stamp') occByStamp.set(it.stamp, it);
    else if (it.kind === 'cell') occByCell.set(MAP_LAYER_ORDER[it.li] + ':' + it.c + ',' + it.r, it);
  }
  const seats = [];
  function addSeat(s, occ) {
    const cfg = chairConfig(s.id); if (!cfg) return;
    if (typeof BALL_BED_ID !== 'undefined' && s.id === BALL_BED_ID) return;   // 球球的床只給球球睡（js/ball-poses.js），溫特和其他人都不能躺
    const t = mapTileById(s.id) || {};
    const x0 = s.c * CELL + (s.ox || 0), y0 = s.r * CELL + (s.oy || 0);
    const w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    const extra = (typeof CHAIR_EXTRA_SEATS !== 'undefined' && CHAIR_EXTRA_SEATS[s.id]) || [];
    const spots = [cfg.seat, ...extra.map(e => ({ ...cfg.seat, ...e }))], multi = spots.length > 1;   // 長椅：一張坐好幾個人
    for (const spot of spots) {
    let dir = spot.dir || 'front';
    if (s.fx && (dir === 'left' || dir === 'right')) dir = dir === 'left' ? 'right' : 'left';   // 椅子翻面→人也跟著翻
    if (s.fy && (dir === 'front' || dir === 'back')) dir = dir === 'front' ? 'back' : 'front';
    const sy = y0 + (s.fy ? h - spot.y : spot.y);
    seats.push({
      floor: typeof stampDrawFloor === 'function' ? stampDrawFloor(s) : 1,   // 椅子在幾樓：照那張圖的樓層（js/maploader.js）
      x: x0 + (s.fx ? w - spot.x : spot.x),
      y: sy,
      top: multi ? sy - 50 : y0, dir, x0, y0, w, h, multi,
      rotation: (Number(cfg.seat.rotation) || 0) * (s.fx ? -1 : 1),   // 床左右翻轉：躺的方向也跟著翻
      prompt: /bed|床/i.test(s.id) ? '躺' : '坐',
      bed: /bed|床/i.test(s.id),
      // 背面的椅子：人背對鏡頭坐著，椅背擋在人前面 → 椅子要畫在人物上面（床不算）
      chairInFront: dir === 'back' && !/bed|床/i.test(s.id),
      sortY: occ ? occ.y : y0 + cfg.depth,
      key: s.id + '@' + s.c + ',' + s.r,   // 這張椅子的編號（成就「坐過每張椅子」，js/achievements.js）
    });
    }
  }
  for (const [lid, layer] of Object.entries((MAP && MAP.layers) || {})) {
    for (const [key, id] of Object.entries(layer)) {
      if (!chairConfig(id)) continue;
      const [c, r] = key.split(',').map(Number);
      addSeat({ id, c, r }, occByCell.get(lid + ':' + key));
    }
  }
  for (const s of (MAP && MAP.stamps) || []) addSeat(s, occByStamp.get(s));
  seatCache = seats; seatCacheFor = MAP;
  return seats;
}
function seatNearPlayer() {
  const p = G.player; if (!p) return null;
  let best = null, bd = SIT.radius, bSeat = Infinity;
  for (const s of mapSeats()) {
    if (typeof seatTaken === 'function' && seatTaken(s, G.player)) continue;   // NPC 坐著的位子
    // 大床中央可能被碰撞格包住；互動距離要從家具外緣算，不能只量床中央。
    const dx = Math.max(s.x0 - p.x, 0, p.x - (s.x0 + s.w));
    const dy = Math.max(s.y0 - p.y, 0, p.y - (s.y0 + s.h));
    const d = Math.hypot(dx, dy), seatD = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bd || (d === bd && seatD < bSeat)) { bd = d; bSeat = seatD; best = s; }   // 長椅：同一張椅子外緣一樣近，挑離自己最近的位子
  }
  return best;
}
function toggleSit() {
  const p = G.player; if (!p) return;
  if (p.sitting) { standUp(); return; }
  const seat = seatNearPlayer(); if (!seat) return;
  p.sitFrom = { x: p.x, y: p.y };      // 記住原本站的位置，起身時回到那裡
  p.sitting = seat;
  p.x = seat.x; p.y = seat.y; p.dir = seat.dir;
  p.moving = false; p.anim = 0; p.blinkTime = -1;
  sfx('button');
  if (typeof achieveOnSit === 'function') achieveOnSit(seat);   // 成就：坐過的椅子、躺過的床
}
function standUp() {
  const p = G.player; if (!p || !p.sitting) return;
  const from = p.sitFrom || { x: p.x, y: p.y + CELL };
  p.x = from.x; p.y = from.y;
  p.sitting = null; p.sitFrom = null;
  sfx('switch');
}
