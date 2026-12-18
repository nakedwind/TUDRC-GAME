/* ===== 最終 BOSS 戰的地板裂縫：跳上、跳下（越過裂縫） =====
   地板裂開後（js/final-fight.js 的 ffFinishCrack），地圖編輯器「🪨 裂開後擋路」畫的格子（MAP.crackSolid）會變成牆，
   把大廳分成上面的高台（北邊）和下面沉下去的地板（南邊）。這裡讓人可以越過那排牆：
   ・溫特：站在裂縫邊，頭上出現【跳下】（在高台上）或【跳上】（在下面），按空白鍵跳到裂縫另一邊。
   ・隊友：跟著溫特（自由行動、護衛）或「前往」某處時，人在裂縫另一邊、走不過去，就走到裂縫邊跳過去。
   ・怪物：附近（chaseRange 格內）要追的溫特或隊員在裂縫另一邊、走不過去，就走到裂縫邊跳過去追。
     會飛的、自己有特殊走法的 BOSS、蛇王、核心柱不跳。
   跳的動作、聲音、落地都跟捷運軌道的跳一樣（js/mrt-track.js 的 startTrackJump／stepTrackJump）。

   裂縫的格子在地圖編輯器裡有上下微調（每格往上或往下移了幾像素），所以跳點不是照格子算，
   而是每一欄照「微調後實際的牆頂、牆底」算：牆頂再往上一點是高台那邊的跳點、牆底再往下一點是下面的跳點，
   跳點還要確認站得住（不在別的牆裡、找路也算走得到的格子），站不住就再往外挪一點。
   數值都在下面的 CRACK_JUMP。
*/
const CRACK_JUMP = {
  reach: 30,         // 溫特離跳點多近才出現【跳下】【跳上】（像素）
  jumpAt: 8,         // 隊友、怪物走到離跳點多近就跳（像素）
  jumpNear: .9,      // 離跳點幾格內、中間沒被擋住也直接跳（找路系統走到「同一格」就停，可能停在差一點點的地方）
  margin: 6,         // 跳點離牆邊多遠（像素；再加上站得住的檢查）
  chaseRange: 9,     // 怪物：要追的人在幾格內才跳過去追
  crossCheck: 1,     // 隊友、怪物：每幾秒檢查一次「走得過去嗎？要不要跳過裂縫」
  crossNear: 2.5,    // 離要跟（要追）的人幾格內就不跳
  sentrySpeedMul: 1.25,   // 隊友走去跳點時腳步快一點
  promptDown: '跳下', promptUp: '跳上',
};

// ---- 跳點：每一欄一個 { c, x, uy 高台那邊的 y, dy 下面那邊的 y } ----
let crackEdgeCache = { map: null, walls: -1, offs: null, list: [] };
function crackEdges() {
  const list0 = (typeof MAP !== 'undefined' && MAP && MAP.crackSolid) || [];
  if (!list0.length || typeof mapWalls === 'undefined') return [];
  const C = crackEdgeCache;
  if (C.map === MAP && C.walls === mapWalls.size && C.offs === mapSolidOffsets) return C.list;
  // 只算「現在真的是牆」的裂縫格（還沒裂開時不是牆，就沒有跳點）
  const cols = new Map();
  for (const k of list0) {
    if (!mapWalls.has(k)) continue;
    const [c, r] = k.split(',').map(Number), off = (typeof solidOffsetAt === 'function' && solidOffsetAt(c, r)) || [0, 0];
    const top = OY + r * CELL + off[1], bot = top + CELL;   // 微調後這格牆實際的上緣、下緣
    const o = cols.get(c);
    if (!o) cols.set(c, { top, bot }); else { o.top = Math.min(o.top, top); o.bot = Math.max(o.bot, bot); }
  }
  const list = [];
  for (const [c, o] of cols) {
    const x = OX + c * CELL + CELL / 2;
    const uy = crackFreeY(x, o.top - CRACK_JUMP.margin, -1), dy = crackFreeY(x, o.bot + CRACK_JUMP.margin, 1);
    if (uy == null || dy == null) continue;
    list.push({ c, x, uy, dy, mid: (o.top + o.bot) / 2 });
  }
  list.sort((a, b) => a.c - b.c);
  crackEdgeCache = { map: MAP, walls: mapWalls.size, offs: mapSolidOffsets, list };
  return list;
}
// 從 y 開始往 dir（-1＝往上、1＝往下）找第一個站得住的位置；最多找 1.5 格
function crackFreeY(x, y, dir) {
  for (let d = 0; d <= CELL * 1.5; d += 3) {
    const yy = y + dir * d;
    if (crackStandOk(x, yy)) return yy + dir * 4;   // 再多留 4 像素，腳不會貼著牆
  }
  return null;
}
// 這一點站得住嗎：格子找路算走得到，而且腳底和左右兩側都沒被（微調後的）牆擋住
function crackStandOk(x, y) {
  const [c, r] = cellAt(x, y);
  if (!inGrid(c, r) || isWall(c, r)) return false;
  return ![[0, 0], [-10, 0], [10, 0], [0, -6], [0, 6]].some(([dx, dy]) => solidBlocksPoint(x + dx, y + dy));
}
// 這個人在裂縫的哪一邊：'up'（高台）／'down'（下面）；不在裂縫那幾欄的範圍內回傳 null
function crackSide(a) {
  const list = crackEdges(); if (!list.length || !a) return null;
  const c = cellAt(a.x, a.y)[0];
  let e = list.find(o => o.c === c);
  if (!e) {   // 這一欄沒有跳點（例如站不住被略過）：用最近的一欄，但太遠（超過 2 欄）就不算
    let bd = Infinity; for (const o of list) { const d = Math.abs(o.c - c); if (d < bd) { bd = d; e = o; } }
    if (bd > 2) return null;
  }
  return a.y < e.mid ? 'up' : 'down';
}
// 從 side 那一邊跳過去：起跳點、落地點
const crackFrom = (e, side) => side === 'up' ? { x: e.x, y: e.uy } : { x: e.x, y: e.dy };
const crackTo = (e, side) => side === 'up' ? { x: e.x, y: e.dy } : { x: e.x, y: e.uy };
// 跳點裡挑一個：cost(跳點) 越小越好
function crackPickEdge(cost) {
  let best = null, bv = Infinity;
  for (const e of crackEdges()) { const v = cost(e); if (v < bv) { bv = v; best = e; } }
  return best;
}
// 走到跳點了沒：很近，或一格內而且直直過去沒被牆擋住
function crackAtJump(a, f) {
  const d = Math.hypot(a.x - f.x, a.y - f.y);
  if (d <= CRACK_JUMP.jumpAt) return true;
  if (d > CRACK_JUMP.jumpNear * CELL) return false;
  for (let k = 1; k <= 4; k++) if (solidBlocksPoint(a.x + (f.x - a.x) * k / 4, a.y + (f.y - a.y) * k / 4)) return false;
  return true;
}
// 跳過去（借用捷運軌道的跳：動作、聲音、落地都一樣；toTrack＝false，落地不會跑進軌道）
function crackJump(a, e, side) { const t = crackTo(e, side); startTrackJump(a, t.x, t.y, false); }

// ---- 溫特：【跳下】【跳上】 ----
function crackJumpSpot() {
  const p = typeof G !== 'undefined' && G && G.player;
  if (!p || p.hp <= 0 || p.trackJump || p.sitting || p.mrtRide || p.grabbed || typeof startTrackJump !== 'function') return null;
  if (!crackEdges().length) return null;
  const side = crackSide(p); if (!side) return null;
  const R = CRACK_JUMP.reach;
  const e = crackPickEdge(e => { const f = crackFrom(e, side), d = Math.hypot(p.x - f.x, p.y - f.y); return d <= R ? d : Infinity; });
  if (!e || Math.hypot(p.x - crackFrom(e, side).x, p.y - crackFrom(e, side).y) > R) return null;
  return { e, side, label: side === 'up' ? CRACK_JUMP.promptDown : CRACK_JUMP.promptUp };
}
function useCrackJump() {
  const s = crackJumpSpot(); if (!s) return false;
  crackJump(G.player, s.e, s.side);
  return true;
}

// ---- 隊友：人在裂縫另一邊、走不過去 → 走到裂縫邊跳過去（js/sentry.js 的 updateSentry 呼叫）----
function crackSentryStep(t, dt) {
  if (!crackEdges().length || t.hp <= 0 || t.trackJump || t.grabbed || t.grabFall || t.mrtRide || t.eatenBy || t.berserk) { if (t) t.crackCross = null; return false; }
  let a = null;
  if (t.id === 'ball') a = dogFollowAnchor();   // 球球：要跟的人（js/rescue-dog.js）
  else if (t.mode === 'goto' && t.target) a = t.target;   // 「前往」巡邏點、部隊長身邊
  else if (t.mode === 'free' || t.mode === 'escort') { const rule = typeof sentryCompanionRule === 'function' ? sentryCompanionRule(t) : null; a = (rule && rule.anchor) || G.player; }
  if (!a || (a.hp != null && a.hp <= 0) || a.trackJump) { t.crackCross = null; return false; }
  const ts = crackSide(t), as = crackSide(a);
  if (!ts || !as || ts === as || Math.hypot(a.x - t.x, a.y - t.y) <= CRACK_JUMP.crossNear * CELL) { t.crackCross = null; return false; }
  if ((t.crackCrossT = (t.crackCrossT || 0) - dt) <= 0) {   // 不要每一幀都找路：隔一下才重新判斷
    t.crackCrossT = CRACK_JUMP.crossCheck;
    t.crackCross = buildSentryPath(t, a.x, a.y, true) === null ? crackSentryPick(t, a, ts) : null;   // 走得過去就照平常走
  }
  const e = t.crackCross; if (!e) return false;
  const f = crackFrom(e, ts);
  if (crackAtJump(t, f)) { t.crackCross = null; crackJump(t, e, ts); return true; }
  const sp = ((TYPES[t.type] && TYPES[t.type].walkSpeed) || 80) * CRACK_JUMP.sentrySpeedMul;
  t.followDark = true; t.navFailed = false;
  moveSentryWithPath(t, f.x, f.y, sp, dt, 1);
  if (t.navFailed) t.crackCross = null;   // 走不到那個跳點：下次再重挑
  return true;
}
// 挑跳點：自己這邊走得到、跳過去離要去的地方近的（自己走過去的路程算重一點）
function crackSentryPick(t, a, side) {
  const list = crackEdges().map(e => { const f = crackFrom(e, side), to = crackTo(e, side); return { e, f, v: Math.hypot(t.x - f.x, t.y - f.y) * 2 + Math.hypot(a.x - to.x, a.y - to.y) }; })
    .sort((x, y) => x.v - y.v);
  for (const { e, f } of list.slice(0, 6)) {   // 最多試 6 個，免得一直找路卡頓
    if (Math.hypot(t.x - f.x, t.y - f.y) <= CELL || buildSentryPath(t, f.x, f.y, true) !== null) return e;
  }
  return null;
}
// 下指令時用（js/sentry-blocked.js）：走不到 (x, y)，但跳過裂縫走得到嗎
function crackSentryCanCross(t, x, y) {
  if (!t || !crackEdges().length) return false;
  const ts = crackSide(t), as = crackSide({ x, y });
  return !!(ts && as && ts !== as && crackSentryPick(t, { x, y }, ts));
}

// ---- 怪物：要追的人在裂縫另一邊、走不過去 → 走到裂縫邊跳過去追（js/enemy-ai.js 的 stepEnemy 呼叫）----
function crackEnemyStep(e, dt) {
  if (!crackEdges().length || e.dead || e.hp <= 0 || e.dummy || e.finalBoss || e.finalPillar || e.mrtRide || e.carried || e.stunT > 0 || e.trackJump) return false;
  if ((typeof trackFlying === 'function' && trackFlying(e)) || (typeof trackBossCustom === 'function' && trackBossCustom(e))) return false;
  const es = crackSide(e); if (!es) { e.crackCross = null; return false; }
  // 要追的人：附近、還站著、在裂縫另一邊的溫特或隊員（最近的那個；隔著裂縫的牆看不到，所以不看視線）
  const R = CRACK_JUMP.chaseRange * CELL;
  let target = null, bd = Infinity;
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || a.grabbed || a.mrtRide || a.trackJump) continue;
    const d = Math.hypot(a.x - e.x, a.y - e.y), s = crackSide(a);
    if (d < bd && d <= R && s && s !== es) { bd = d; target = a; }
  }
  if (!target) { e.crackCross = null; return false; }
  if ((e.crackCrossT = (e.crackCrossT == null ? Math.random() * CRACK_JUMP.crossCheck : e.crackCrossT) - dt) <= 0) {   // 一開始錯開，免得一群怪同一幀一起找路
    e.crackCrossT = CRACK_JUMP.crossCheck;
    const [gc, gr] = cellAt(target.x, target.y);
    e.crackCross = buildEnemyRoute(e, gc, gr, true) === null ? crackEnemyPick(e, target, es) : null;   // 走得過去就照平常追
  }
  const ed = e.crackCross; if (!ed) return false;
  const f = crackFrom(ed, es);
  if (crackAtJump(e, f)) {
    e.crackCross = null;
    // 落地點照這隻怪物自己的身體大小找：跳點是照一般人的小身體算的，身體大的（例如菁英金蕉王）落在那裡會卡進懸崖牆，
    // 一落地就被當成卡住、拉回跳之前的位置，然後又跳，看起來就是上下閃現（2026-12-07 修）
    const to = crackTo(ed, es), dir = es === 'up' ? 1 : -1;
    let ly = null;
    for (let d = 0; d <= CELL * 2.5; d += 3) if (!enemyBlocked(to.x, to.y + dir * d, e)) { ly = to.y + dir * d; break; }
    if (ly == null) { e.crackCrossT = CRACK_JUMP.crossCheck * 3; return false; }   // 這隻太大、對面站不下：先不跳，照平常走
    startTrackJump(e, to.x, ly, false);
    return true;
  }
  if (typeof trackEnemyGo === 'function') trackEnemyGo(e, f.x, f.y, dt); else moveEnemyToward(e, f, dt);
  return true;
}
function crackEnemyPick(e, target, side) {
  const list = crackEdges().map(ed => { const f = crackFrom(ed, side), to = crackTo(ed, side); return { ed, f, v: Math.hypot(e.x - f.x, e.y - f.y) * 2 + Math.hypot(target.x - to.x, target.y - to.y) }; })
    .sort((a, b) => a.v - b.v);
  for (const { ed, f } of list.slice(0, 6)) {
    if (Math.hypot(e.x - f.x, e.y - f.y) <= CELL || buildEnemyRoute(e, ...cellAt(f.x, f.y), true) !== null) return ed;
  }
  return null;
}
