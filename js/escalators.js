/* ===== 捷運手扶梯：階梯循環動畫＋站在上面會被帶著走 =====
   哪些素材是手扶梯、階梯在圖片的哪裡：下面 ESCALATOR.tiles（數字是「原始圖片」的像素）
     lanes：每一條階梯　x、w＝左邊界、寬度；dir＝-1 往上、1 往下
     y、h：階梯從圖片第幾個像素開始、多高（要是 period 的倍數，循環才接得起來）
   ・畫：js/maploader.js 的 drawMapStampRaw 先畫整張圖，再把階梯那條照時間往上／往下捲（drawEscalatorAnimation）
   ・帶人：game.js 的 update 每幀呼叫 updateEscalators：溫特、隊員、NPC、地上的怪物，腳踩在階梯上就跟著移動（撞到東西就停）
   ・逆向：逆著階梯方向走會變慢（againstSlow）；順向維持原本速度
   ・音效：溫特踩上會動的手扶梯時播廣播，冷卻 rideSoundCd 秒
   ・扶手、中間隔板擋不擋路：物件編輯器（data/prop-collisions.js 的「手扶梯」）設定
   ・不會動的手扶梯：地圖編輯器選手扶梯、取消「手扶梯會動」（stamp.still）：階梯不捲、不帶人
   ・左右翻轉的手扶梯：兩條階梯跟著換邊（方向不變）；上下翻轉：方向也跟著反過來；旋轉過的只有動畫、不帶人
   ===== 側面的手扶梯（斜的那種，tile_mrt_escalator_side）=====
   設定在下面 ESCALATOR.side（數字一樣是「原始圖片」的像素）。圖片分三層：-bottom（後面的扶手和牆）、-middle（階梯）、-cover（前面的扶手和外殼）
   ・畫：整張圖先畫（排在人後面），階梯那一段照時間斜斜地捲；前面的扶手外殼（-cover）另外再畫一次、蓋在站在上面的人身上（escalatorSortables）
   ・走道：人的腳只能踩在前後扶手中間那一條斜斜的範圍（band），只能從兩頭上下；其他地方（扶手、外殼、底下的三角形）整個擋住（escalatorSideBlocks）
   ・在上面左右走會自動跟著斜坡上下；會動的手扶梯在斜坡那一段把人往上（或往下）帶，兩頭的平台不帶
   ・會不會動（stamp.still）、往上還是往下（stamp.escDown）：地圖編輯器選手扶梯之後勾選
   ・底下實心的格子（擋子彈、怪物繞路用）：物件編輯器（data/prop-collisions.js 的「手扶梯（側面）」）
   ・上下翻轉、旋轉、調過大小角度的側面手扶梯：只是一張圖（不動、不擋、不帶人）
   ===== 陷阱手扶梯（正面的，地圖編輯器選手扶梯後勾「陷阱手扶梯」＝stamp.escTrap）=====
   ・溫特或隊員搭往上的那條、或在往下那條逆著走上去，快到頂（離頂端 trap.near 格內）時：手扶梯先卡住、整個畫面震動（trap.warn 秒；手扶梯的圖本身不抖），
     接著兩條階梯一起高速往下捲（trap.speed），站在上面的人全部被送到最下面，再往外甩出 trap.push 像素、暈一下（trap.daze 秒）。
   ・往下衝的時候溫特不能自己走（game.js 看 a.escRush）。人都下來之後手扶梯恢復正常，可以再被騙一次。
   ・數值在下面 ESCALATOR.trap */
const ESCALATOR = {
  speed: 36,     // 階梯移動速度（像素／秒；溫特走路 230、隊員 90 上下）
  againstSlow: .5,   // 逆著階梯走：自己的走路速度少幾成（.5＝只剩一半，再扣掉階梯本身的速度）
  againstMinKeep: .2,   // 逆著走最少還保留走路速度的幾成：走得慢的隊員、怪物才不會永遠爬不上去
  rideSound: 'escalatorRide', rideSoundCd: 10,   // 溫特踩上手扶梯的廣播（音效編輯器可以換）、幾秒內不重播
  period: 10,    // 一階幾個像素（原始圖片）
  footDy: 14,    // 角色的位置往下幾點是腳
  riderTall: 72, // 乘客從腳往上大約多高（像素）：身體碰到手扶梯上半段就改畫在 2 樓地板之上（escalatorRiderHigh）
  enemyFootDy: 10,
  // 陷阱手扶梯（stamp.escTrap）：near＝離頂端幾格觸發、warn＝卡住抖動幾秒、speed＝往下衝的速度（像素／秒，比溫特走路 230 快）、
  // push＝衝到底後再往外甩幾像素、daze＝落地暈幾秒、shake＝畫面搖晃（卡住的那段時間一直搖 shake×warnShake，往下衝的瞬間再搖一下 shake）、cooldown＝恢復後幾秒內不會再觸發；音效是音效編輯器裡的名稱
  trap: { near: 1.6, warn: .45, speed: 520, push: 60, daze: .8, shake: 6, warnShake: .6, cooldown: 1.5, warnSound: 'knock2', rushSound: 'gourdDrag' },
  tiles: {
    tile_mrt_escalator_front: { y: 27, h: 100, lanes: [{ x: 39, w: 43, dir: 1 }, { x: 118, w: 43, dir: -1 }] },
    tile_mrt_escalator_front_high: { y: 26, h: 270, lanes: [{ x: 39, w: 43, dir: 1 }, { x: 118, w: 43, dir: -1 }] },
    tile_mrt_escalator_front_high02: { y: 26, h: 390, lanes: [{ x: 39, w: 43, dir: 1 }, { x: 118, w: 43, dir: -1 }] },
    tile_mrt_escalator_front_high03: { y: 26, h: 270, lanes: [{ x: 39, w: 43, dir: 1 }, { x: 118, w: 43, dir: -1 }] },
    tile_mrt_escalator_front_high04: { y: 26, h: 390, lanes: [{ x: 39, w: 43, dir: 1 }, { x: 118, w: 43, dir: -1 }] },
  },
  // 側面的手扶梯（斜的）
  side: {
    xSpeed: .78,   // 斜著走時，左右方向的速度是 speed 的幾成（階梯每往旁邊 10 像素就升高 8 像素）
    edge: 4,       // 站在上面的人離走道上下邊緣至少幾像素（太貼邊左右走會卡住）
    tiles: {
      tile_mrt_escalator_side: {
        size: 240,                                   // 原始圖片的寬高
        bottom: 'images/捷運車站/mrt-escalator-side-bottom.png',   // 後面的扶手和牆
        middle: 'images/捷運車站/mrt-escalator-side-middle.png',   // 階梯
        cover: 'images/捷運車站/mrt-escalator-side-cover.png',     // 前面的扶手和外殼
        mx: 23, my: 51,                              // 階梯那張圖貼在整張圖的哪裡
        stepX: 10, stepY: 8,                         // 一階寬 10、高 8 像素
        x0: 45, x1: 194,                             // 斜坡（會動的階梯）從第幾個像素到第幾個像素；左邊、右邊是不會動的平台
        yLow: 172, yHigh: 52,                        // 階梯面最上緣：下面平台的高度、上面平台的高度
        band: [18, 54],                              // 腳可以踩的範圍：從階梯面上緣往下第幾～第幾像素（前後扶手中間）
        back: 24,                                    // 後面的扶手：階梯面上緣往上幾像素以內也擋住
      },
    },
  },
};
let escalatorPhase = 0;   // 階梯捲了多遠（世界像素）；遊戲暫停時不動

function escalatorSpec(id) { return ESCALATOR.tiles[id] || null; }
// 陷阱手扶梯的狀態（每座一份）：phase＝'idle'｜'warn'（卡住抖動）｜'rush'（往下衝）；roll＝觸發後階梯自己捲到哪（不跟其他手扶梯一起捲）
const escTrapStates = new WeakMap();
function escTrapState(s) {
  let st = escTrapStates.get(s);
  if (!st) { st = { phase: 'idle', t: 0, roll: 0, cd: 0 }; escTrapStates.set(s, st); }
  return st;
}
const escTrapActive = s => !!(s && s.escTrap && !s.still && escTrapStates.has(s) && escTrapStates.get(s).phase !== 'idle');
const escTrapDownDir = s => s.fy ? -1 : 1;   // 「往下」在畫面上是哪個方向（上下翻轉的手扶梯反過來）

// 畫手扶梯：回傳 true＝已經畫好（整張圖＋捲動的階梯）
function drawEscalatorAnimation(ctx, s, img, x, y, w, h) {
  if (escalatorSideSpec(s.id)) return drawSideEscalator(ctx, s, img, x, y, w, h);
  const spec = escalatorSpec(s.id);
  if (!spec || s.still || !img.naturalWidth) return false;   // still：地圖編輯器關掉的手扶梯，當一般圖片畫
  const trap = escTrapActive(s) ? escTrapState(s) : null;   // 陷阱手扶梯觸發中：卡住（畫面震動，圖不動）、或兩條一起往下捲
  ctx.drawImage(img, x, y, w, h);
  const kx = w / img.naturalWidth, ky = h / img.naturalHeight, P = ESCALATOR.period;
  const p = Math.floor((trap ? trap.roll : escalatorPhase) / ky) % P;   // 捲了幾個原始像素（取整數，像素圖才不會糊）
  if (!p) return true;
  for (const lane of spec.lanes) {
    const dx = x + lane.x * kx, dw = lane.w * kx, top = y + spec.y * ky;
    if ((trap ? 1 : lane.dir) < 0) {   // 陷阱往下衝：兩條都往圖片的下方捲（上下翻轉的圖畫出來自然反過來）   // 往上：整條往上移 p，最上面那 p 接到最下面
      ctx.drawImage(img, lane.x, spec.y + p, lane.w, spec.h - p, dx, top, dw, (spec.h - p) * ky);
      ctx.drawImage(img, lane.x, spec.y, lane.w, p, dx, top + (spec.h - p) * ky, dw, p * ky);
    } else {              // 往下：整條往下移 p，最下面那 p 接到最上面
      ctx.drawImage(img, lane.x, spec.y, lane.w, spec.h - p, dx, top + p * ky, dw, (spec.h - p) * ky);
      ctx.drawImage(img, lane.x, spec.y + spec.h - p, lane.w, p, dx, top, dw, p * ky);
    }
  }
  return true;
}

// 會動的手扶梯目前捲到第幾格（js/maploader.js 的 occluderStateSig）：手扶梯疊在牆、柱子上的那一塊是另外補畫、存起來重複用的，
// 階梯每動 1 像素這個值就變，補畫才會跟著重做；不會動的、不是手扶梯的回傳空字串
function escalatorAnimSig(s) {
  if (s.still || !(escalatorSpec(s.id) || escalatorSideUsable(s))) return '';
  if (escTrapActive(s)) return 't' + Math.floor(escTrapState(s).roll);   // 陷阱觸發中：自己捲
  return 'e' + Math.floor(escalatorPhase);
}

// 這張地圖上每條階梯的範圍（世界座標）和方向；換地圖、物件數量變了才重算
let escalatorCache = { map: null, n: -1, lanes: [] };
function escalatorLanes() {
  if (typeof MAP === 'undefined' || !MAP) return [];
  const n = (MAP.stamps || []).length;
  if (escalatorCache.map === MAP && escalatorCache.n === n) return escalatorCache.lanes;
  const lanes = [];
  for (const s of MAP.stamps || []) {
    const spec = escalatorSpec(s.id); if (!spec || s.still || mapStampTurn(s)) continue;
    const t = mapTileById(s.id), img = t && tileImage(t);
    const w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    const iw = (img && img.naturalWidth) || w, ih = (img && img.naturalHeight) || h, kx = w / iw, ky = h / ih;
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    for (const lane of spec.lanes) {
      const lx = s.fx ? x + w - (lane.x + lane.w) * kx : x + lane.x * kx;
      const ly = s.fy ? y + h - (spec.y + spec.h) * ky : y + spec.y * ky;
      lanes.push({ x0: lx, x1: lx + lane.w * kx, y0: ly, y1: ly + spec.h * ky, dir: s.fy ? -lane.dir : lane.dir, stamp: s });
    }
  }
  // 圖片還沒載好就先不記（尺寸可能不對），下一幀再算
  if (lanes.every(l => l.x1 > l.x0)) escalatorCache = { map: MAP, n, lanes };
  return lanes;
}
// 這格在不在手扶梯上（整張手扶梯圖的範圍，含扶手）：不能蓋建築（js/build.js 的 canPlaceObstacle）
function escalatorCoversCell(c, r) {
  if (typeof MAP === 'undefined' || !MAP) return false;
  for (const s of MAP.stamps || []) {
    if (!escalatorSpec(s.id) && !escalatorSideSpec(s.id)) continue;
    const t = mapTileById(s.id); if (!t) continue;
    const o = stampSolidOrigin(s), side = mapStampTurn(s) % 2;
    const w = side ? mapTileH(t) : mapTileW(t), h = side ? mapTileW(t) : mapTileH(t);
    if (c >= o.c && c < o.c + w && r >= o.r && r < o.r + h) return true;
  }
  return false;
}
// 這一格的手扶梯往哪邊帶（隊員找路用，js/sentry.js 的 buildSentryPath）：回傳 [dc, dr]（-1、0、1），不是會動的手扶梯回傳 null。
// 正面的（直的）：上下帶；側面的（斜的）：斜坡那一段左右帶。停住不動的（still）不算
function escalatorFlowAt(c, r) {
  const x = OX + (c + .5) * CELL, y = OY + (r + .5) * CELL;
  const lane = escalatorLaneAt(x, y);
  if (lane && !(lane.stamp && lane.stamp.still)) return [0, Math.sign(lane.dir) || 0];
  for (const L of escalatorSideLanes()) {
    if (L.stamp.still || x < L.x || x >= L.x + L.w || y < L.y || y >= L.y + L.h) continue;
    const ix = escalatorSideIx(L, x); if (ix < L.spec.x0 || ix > L.spec.x1) continue;   // 兩頭的平台不會動
    return [escalatorSideDir(L), 0];
  }
  return null;
}
function escalatorLaneAt(x, y) {
  for (const l of escalatorLanes()) if (x >= l.x0 && x < l.x1 && y >= l.y0 && y < l.y1) return l;
  return null;
}
// 這一幀自己往階梯反方向走了多遠，要多退回去多少（a.escY＝上一幀帶完之後的位置；被撞飛、瞬移不算走路）
function escalatorAgainstPush(a, lane, carry) {
  const moved = a.escY == null || a.knockT > 0 ? 0 : a.y - a.escY, against = moved * lane.dir < 0 ? Math.abs(moved) : 0;
  if (!against || against > CELL) return 0;
  return Math.max(0, Math.min(against * ESCALATOR.againstSlow, against * (1 - ESCALATOR.againstMinKeep) - carry));
}
// 把一個角色沿著階梯帶著走（逐小步檢查，撞到東西就停）；回傳這一幀有沒有站在階梯上
function carryOnEscalator(a, footDy, dt, blocked) { return onFloorDo(a, () => carryOnEscalatorNow(a, footDy, dt, blocked)); }   // 照站在上面那個人的樓層（js/pathfinding.js）
function carryOnEscalatorNow(a, footDy, dt, blocked) {
  const lane = escalatorLaneAt(a.x, a.y + footDy);
  if (!lane) { a.escY = null; return false; }
  if (escTrapActive(lane.stamp)) return carryOnTrap(a, lane, footDy, dt, blocked);   // 陷阱手扶梯觸發中
  const carry = ESCALATOR.speed * dt;
  let move = carry + escalatorAgainstPush(a, lane, carry);
  while (move > 0) {
    const s = Math.min(4, move); move -= s;
    const ny = a.y + lane.dir * s;
    if (blocked(a.x, ny)) break;
    a.y = ny;
    if (!escalatorLaneAt(a.x, a.y + footDy)) break;   // 已經下了手扶梯
  }
  a.escY = a.y;
  return true;
}
// 陷阱手扶梯觸發中站在上面：卡住時站著不動；往下衝時被高速送到最下面，離開階梯後再往外甩一段（a.escPush）
function carryOnTrap(a, lane, footDy, dt, blocked) {
  const st = escTrapState(lane.stamp), T = ESCALATOR.trap, dir = escTrapDownDir(lane.stamp);
  a.escRush = true; a.escY = null;
  if (st.phase !== 'rush') return true;
  let move = T.speed * dt;
  while (move > 0) {
    const step = Math.min(4, move); move -= step;
    const ny = a.y + dir * step;
    if (blocked(a.x, ny)) break;
    a.y = ny;
    if (!escalatorLaneAt(a.x, a.y + footDy)) { a.escPush = { left: T.push, dir }; break; }   // 衝出底部：再往外甩一段
  }
  return true;
}
// 衝出底部後往外甩，停下來暈一下
function escTrapPushStep(a, dt, blocked) {
  const P = a.escPush; if (!P) return;
  const T = ESCALATOR.trap;
  let move = Math.min(P.left, T.speed * .7 * dt);
  P.left -= move;
  while (move > 0) {
    const step = Math.min(4, move); move -= step;
    const ny = a.y + P.dir * step;
    if (blocked(a.x, ny)) { P.left = 0; break; }
    a.y = ny;
  }
  if (P.left <= 0) {
    a.escPush = null; a.escRush = false;
    if (a.hp > 0) { a.slipDizzyT = Math.max(a.slipDizzyT || 0, T.daze); a.dazeT = Math.max(a.dazeT || 0, T.daze); }
    if (G.effects) G.effects.push({ ring: true, x: a.x, y: a.y + 14, r: 4, r2: 34, life: .3, life0: .3, color: '#d8d0c0' });
  }
}
// 每幀：陷阱手扶梯有沒有人快到頂（觸發）→ 卡住抖動 → 往下衝 → 人都下來了恢復正常
function updateEscalatorTraps(dt) {
  const T = ESCALATOR.trap, mates = [G.player, ...(G.towers || [])].filter(a => a && a.hp > 0);
  const traps = [...new Set(escalatorLanes().filter(l => l.stamp.escTrap).map(l => l.stamp))];
  for (const s of traps) {
    const st = escTrapState(s), lanes = escalatorLanes().filter(l => l.stamp === s), down = escTrapDownDir(s);
    const onIt = a => { const l = escalatorLaneAt(a.x, a.y + ESCALATOR.footDy); return l && l.stamp === s ? l : null; };
    const riders = [G.player, ...(G.towers || []), ...(G.npcs || []), ...(G.enemies || [])].filter(a => a && !a.dead && onIt(a));
    const cx = (Math.min(...lanes.map(l => l.x0)) + Math.max(...lanes.map(l => l.x1))) / 2, cy = (lanes[0].y0 + lanes[0].y1) / 2;
    if (st.phase === 'idle') {
      st.cd = Math.max(0, st.cd - dt);
      if (st.cd > 0) continue;
      // 溫特或隊員腳離頂端不到 near 格 → 觸發。
      // 搭「往上」那條：靠近頂端就觸發；在「往下」那條逆著走上去：這一幀有在往上走才算（從上面正常走下來的不算）
      const near = mates.some(a => {
        const l = onIt(a); if (!l) return false;
        const top = down > 0 ? l.y0 : l.y1;   // 手扶梯頂端在畫面上的位置（上下翻轉的反過來）
        if (Math.abs(a.y + ESCALATOR.footDy - top) > T.near * CELL) return false;
        if (l.dir !== down) return true;
        return a.escY != null && (a.y - a.escY) * down < 0;   // 逆向：比上一幀被帶完的位置更往上
      });
      if (!near) continue;
      st.phase = 'warn'; st.t = T.warn; st.roll = escalatorPhase;
      if (typeof sfxAt === 'function') sfxAt(T.warnSound, cx, cy, 1, 'esc-trap-warn');
      if (typeof addShake === 'function') addShake(T.shake * T.warnShake);
    } else if (st.phase === 'warn') {
      st.t -= dt;
      if (typeof addShake === 'function') addShake(T.shake * T.warnShake);   // 卡住的時候整個畫面一直震（不是手扶梯的圖在抖）
      if (st.t <= 0) {
        st.phase = 'rush'; st.t = 0;
        if (typeof sfxAt === 'function') sfxAt(T.rushSound, cx, cy, 1, 'esc-trap-rush');
        if (typeof addShake === 'function') addShake(T.shake);
        if (G.player && onIt(G.player) && typeof systemNotice === 'function') systemNotice('⚠ 手扶梯突然往下衝！', true);
      }
    } else if (st.phase === 'rush') {
      st.t += dt; st.roll += T.speed * dt;
      if (st.t > .4 && !riders.length) { st.phase = 'idle'; st.cd = T.cooldown; }   // 人都被送下去了：恢復正常
    }
  }
}
let escalatorRideCd = 0;   // 踩上手扶梯音效的冷卻（秒）
// 溫特這一幀才剛踩上階梯：播廣播（冷卻中就不播）
function escalatorRideSound(p, on) {
  if (on && !p.onEscalator && escalatorRideCd <= 0 && typeof sfxAt === 'function') {
    sfxAt(ESCALATOR.rideSound, p.x, p.y, 1, 'escalator-ride');
    escalatorRideCd = ESCALATOR.rideSoundCd;
  }
  p.onEscalator = on;
}
// ---- 每幀（game.js 的 update 呼叫）----
function updateEscalators(dt) {
  escalatorPhase = (escalatorPhase + ESCALATOR.speed * dt) % 100000;
  escalatorRideCd = Math.max(0, escalatorRideCd - dt);
  if (!G || (!escalatorLanes().length && !escalatorSideLanes().length)) return;
  updateEscalatorTraps(dt);   // 陷阱手扶梯（stamp.escTrap）
  const still = a => a.sitting || a.grabbed || a.grabFall || a.eatenBy;
  // 陷阱手扶梯：衝出底部的人往外甩；不在觸發中的手扶梯上、也沒在甩的人，解除「不能自己走」
  for (const a of [G.player, ...(G.towers || []), ...(G.npcs || [])]) {
    if (!a) continue;
    if (a.escPush) escTrapPushStep(a, dt, a === G.player ? playerBlocked : sentryBlocked);
    else if (a.escRush) { const l = escalatorLaneAt(a.x, a.y + ESCALATOR.footDy); if (!l || !escTrapActive(l.stamp)) a.escRush = false; }
  }
  // 正面的（直的）和側面的（斜的）都試：回傳有沒有被會動的階梯帶著
  const ride = (a, footDy, blocked) => { const front = carryOnEscalator(a, footDy, dt, blocked), side = rideSideEscalator(a, footDy, dt, blocked); return front || side; };
  if (G.player && !still(G.player)) escalatorRideSound(G.player, ride(G.player, ESCALATOR.footDy, playerBlocked));
  for (const t of [...(G.towers || []), ...(G.npcs || [])]) if (!still(t)) ride(t, ESCALATOR.footDy, sentryBlocked);
  for (const e of G.enemies || []) {
    if (e.dead || e.hp <= 0 || e.behavior === 'moth' || still(e)) continue;   // 人面蝶飛在空中
    ride(e, ESCALATOR.enemyFootDy, (x, y) => onFloorDo(e, () => enemyBlocked(x, y, e)));   // 照這隻怪物在幾樓查牆（沒指定會照一樓算）
  }
}

/* ===================== 側面的手扶梯（斜的） ===================== */
function escalatorSideSpec(id) { return ESCALATOR.side.tiles[id] || null; }
// 這個手扶梯能不能當「真的手扶梯」用：上下翻轉、旋轉、調過大小角度的只當一張圖
function escalatorSideUsable(s) {
  return !!escalatorSideSpec(s.id) && !s.fy && !mapStampTurn(s) && !(typeof stampHasTransform === 'function' && stampHasTransform(s));
}
// 三層圖片（第一次用到才下載）
const escalatorSideImgs = {};
function escalatorSideImg(file) {
  let rec = escalatorSideImgs[file];
  if (!rec) { rec = escalatorSideImgs[file] = { img: new Image(), ok: false }; rec.img.onload = () => { rec.ok = true; }; rec.img.src = file; }
  return rec.ok ? rec.img : null;
}
// 階梯面上緣在圖片的第幾個像素高（ix＝圖片的 x）：左邊平台 → 斜坡 → 右邊平台
function escalatorSideTopPx(spec, ix) {
  const t = Math.max(0, Math.min(1, (ix - spec.x0) / (spec.x1 + 1 - spec.x0)));
  return spec.yLow + (spec.yHigh - spec.yLow) * t;
}
// 這張地圖上每座側面手扶梯的位置（世界座標）；換地圖、物件數量變了才重算
let escalatorSideCache = { map: null, n: -1, lanes: [] };
function escalatorSideLanes() {
  if (typeof MAP === 'undefined' || !MAP) return [];
  const n = (MAP.stamps || []).length;
  if (escalatorSideCache.map === MAP && escalatorSideCache.n === n) return escalatorSideCache.lanes;
  const lanes = [];
  for (const s of MAP.stamps || []) {
    if (!escalatorSideUsable(s)) continue;
    const spec = escalatorSideSpec(s.id), t = mapTileById(s.id); if (!t) continue;
    const w = mapTileW(t) * CELL, h = mapTileH(t) * CELL, x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    // k＝圖片 1 像素在地圖上多大；sortY＝站在上面的人排前後用的值（整張圖之後、前面外殼之前）
    lanes.push({ map: MAP, stamp: s, spec, x, y, w, h, k: w / spec.size, fx: !!s.fx, sortY: s.r * CELL + (s.oy || 0) + h - 1.5 });
  }
  escalatorSideCache = { map: MAP, n, lanes };
  return lanes;
}
const escalatorSideIx = (L, x) => { const ix = (x - L.x) / L.k; return L.fx ? L.spec.size - ix : ix; };   // 世界 x → 圖片 x（左右翻轉的反過來算）
const escalatorSideTopY = (L, x) => L.y + escalatorSideTopPx(L.spec, escalatorSideIx(L, x)) * L.k;        // 這個 x 的階梯面上緣（世界 y）
// 這個點（腳）踩在哪一座側面手扶梯的走道上
function escalatorSideAt(x, y) {
  for (const L of escalatorSideLanes()) {
    if (x < L.x || x >= L.x + L.w) continue;
    const rel = (y - escalatorSideTopY(L, x)) / L.k;
    if (rel >= L.spec.band[0] && rel <= L.spec.band[1]) return L;
  }
  return null;
}
// 腳踩在側面手扶梯走道上的人：身體方框碰到手扶梯「整張圖範圍內」的紅格（地圖畫的實心格，用來擋子彈、讓怪物繞路）不算撞牆。
// 斜坡底下那一階一階的紅格是一格一格畫的，斜坡中段常常有一格的角伸進走道下半部，人走到那裡就卡住
// （G11：隊員走到一半停住）。走道能不能走交給上面的 escalatorSideBlocks（照像素擋扶手、外殼）。
// x、y＝角色位置（不是腳），px、py＝要檢查的那個點；回傳 true＝這個點的紅格不用管
function escalatorSideSolidIgnored(x, y, px, py) {
  const L = escalatorSideAt(x, y + ESCALATOR.footDy);
  return !!L && px >= L.x && px < L.x + L.w && py >= L.y && py < L.y + L.h;
}
// 這個點（腳）是不是踩進側面手扶梯不能走的地方：後面的扶手以下、整張圖的底部以上，扣掉中間那條走道
function escalatorSideBlocks(x, y) {
  for (const L of escalatorSideLanes()) {
    if (x < L.x || x >= L.x + L.w || y >= L.y + L.h) continue;
    const rel = (y - escalatorSideTopY(L, x)) / L.k;
    if (rel >= -L.spec.back && (rel < L.spec.band[0] || rel > L.spec.band[1])) return true;
  }
  return false;
}
// ---- 大型怪物（e.wide：怪物編輯器勾「大體型」、巨型史萊姆、菁英體、各 BOSS）不能搭手扶梯：側面的、正面的都一樣 ----
// 側面的：整張手扶梯圖的範圍都算擋住（走道、扶手，連手扶梯後面跟牆之間那塊空地也算，不然大隻的站在那裡看起來還是在手扶梯上）；
// 2 樓地面的格子（手扶梯頂端接的平台）不擋。已經站在上面的（例如剛好生在上面）可以走下來
function escalatorSideBody(x, y) {
  for (const L of escalatorSideLanes()) {
    if (x < L.x || x >= L.x + L.w || y < L.y || y >= L.y + L.h) continue;
    const [c, r] = cellAt(x, y);
    if (typeof deckCells !== 'undefined' && deckCells.has(c + ',' + r)) continue;
    return true;
  }
  return false;
}
// 正面的（直的）手扶梯：兩條階梯的範圍。不會動的（stamp.still，當樓梯用的）也算，大隻的一樣不能走上去；旋轉過的只是一張圖，不算
let escalatorFrontBigCache = { map: null, n: -1, rects: [] };
function escalatorFrontBigRects() {
  if (typeof MAP === 'undefined' || !MAP) return [];
  const n = (MAP.stamps || []).length;
  if (escalatorFrontBigCache.map === MAP && escalatorFrontBigCache.n === n) return escalatorFrontBigCache.rects;
  const rects = [];
  for (const s of MAP.stamps || []) {
    const spec = escalatorSpec(s.id); if (!spec || mapStampTurn(s)) continue;
    const t = mapTileById(s.id), img = t && tileImage(t); if (!t) continue;
    const w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    const iw = (img && img.naturalWidth) || w, ih = (img && img.naturalHeight) || h, kx = w / iw, ky = h / ih;
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    for (const lane of spec.lanes) {
      const lx = s.fx ? x + w - (lane.x + lane.w) * kx : x + lane.x * kx;
      const ly = s.fy ? y + h - (spec.y + spec.h) * ky : y + spec.y * ky;
      rects.push({ x0: lx, x1: lx + lane.w * kx, y0: ly, y1: ly + spec.h * ky });
    }
  }
  if (rects.every(q => q.x1 > q.x0)) escalatorFrontBigCache = { map: MAP, n, rects };   // 圖片還沒載好先不記，下一幀再算
  return rects;
}
// 這一點是不是大型怪物不能踩的手扶梯（js/enemy-ai.js 的 enemyBlocked 用）
function escalatorBigBody(x, y) {
  if (escalatorSideBody(x, y)) return true;
  for (const q of escalatorFrontBigRects()) {
    if (x < q.x0 || x >= q.x1 || y < q.y0 || y >= q.y1) continue;
    const [c, r] = cellAt(x, y);
    if (typeof deckCells !== 'undefined' && deckCells.has(c + ',' + r)) continue;   // 2 樓地面的格子不擋
    return true;
  }
  return false;
}
// 大型怪物找路時不能走的格子（格子正中間落在手扶梯上）：js/enemy-ai.js 的 enemyWideOpen 用，換地圖、手扶梯變了才重算
let escalatorBigCellCache = { lanes: null, front: null, cells: new Set() };
function escalatorBigBlockedCell(c, r) {
  const lanes = escalatorSideLanes(), front = escalatorFrontBigRects();
  if (escalatorBigCellCache.lanes !== lanes || escalatorBigCellCache.front !== front) {
    const cells = new Set();
    const boxes = [...lanes.map(L => [L.x, L.y, L.x + L.w, L.y + L.h]), ...front.map(q => [q.x0, q.y0, q.x1, q.y1])];
    for (const [x0, y0, x1, y1] of boxes) {
      for (let cc = Math.floor((x0 - OX) / CELL); (cc * CELL + OX) < x1; cc++)
        for (let rr = Math.floor((y0 - OY) / CELL); (rr * CELL + OY) < y1; rr++) {
          const [x, y] = center(cc, rr);
          if (escalatorBigBody(x, y)) cells.add(cc + ',' + rr);
        }
    }
    escalatorBigCellCache = { lanes, front, cells };
  }
  return escalatorBigCellCache.cells.has(c + ',' + r);
}
// ---- 所有怪物都不走手扶梯（2026-12-12 決定：怪物在手扶梯上太常出問題）----
// 手扶梯的格子（跟上面大型怪物的同一份：側面的整張圖、正面的兩條階梯，不會動的也算），再往外 ESCALATOR.monsterGap 格（斜的也算），
// 怪物都不能走進去、找路會繞開、也不會生在那裡（js/pathfinding.js 的 enemyWallCell、js/enemy-ai.js 的 enemyBlocked、js/anomalous-core.js 的出生點）。
// 會飛的人面蝶不受影響。已經站在裡面的（例如被撞飛進去）可以走出來。
ESCALATOR.monsterGap = 1;
let escalatorNoMonsterCache = { map: null, n: -1, gap: -1, cells: new Set() };
function escalatorNoMonsterCell(c, r) {
  if (typeof MAP === 'undefined' || !MAP) return false;
  const n = (MAP.stamps || []).length, gap = ESCALATOR.monsterGap | 0, C = escalatorNoMonsterCache;
  if (C.map !== MAP || C.n !== n || C.gap !== gap) {
    const lanes = escalatorSideLanes(), front = escalatorFrontBigRects(), cells = new Set();
    escalatorBigBlockedCell(0, 0);   // 先把手扶梯本身的格子算好
    for (const k of escalatorBigCellCache.cells) {
      const [kc, kr] = k.split(',').map(Number);
      for (let dc = -gap; dc <= gap; dc++) for (let dr = -gap; dr <= gap; dr++) cells.add((kc + dc) + ',' + (kr + dr));
    }
    // 正面手扶梯的圖片還沒載好（範圍還不準）就先不記，下一次再算
    const ready = escalatorFrontBigCache.map === MAP || !front.length;
    if (ready) escalatorNoMonsterCache = { map: MAP, n, gap, cells };
    if (!lanes.length && !front.length) escalatorNoMonsterCache = { map: MAP, n, gap, cells };
    return cells.has(c + ',' + r);
  }
  return C.cells.has(c + ',' + r);
}
// 階梯往哪邊帶（世界 x 的方向）：沒翻轉的圖右邊高，往上＝往右；左右翻轉、勾了「往下」各反一次
const escalatorSideDir = L => (L.fx ? -1 : 1) * (L.stamp.escDown ? -1 : 1);
// 站在側面手扶梯上的角色：左右走跟著斜坡上下、被階梯帶著走、不能超出扶手。回傳這一幀有沒有被會動的階梯帶著
function rideSideEscalator(a, footDy, dt, blocked) {
  const L = escalatorSideAt(a.x, a.y + footDy);
  if (!L) { a.escSide = null; return false; }
  const top = x => escalatorSideTopY(L, x), S = ESCALATOR.side;
  // 1. 這一幀自己左右走了多遠：高度跟著斜坡變（被撞飛、瞬移不算）
  const walked = a.escSide === L && a.escSX != null && !(a.knockT > 0) && Math.abs(a.x - a.escSX) < CELL ? a.x - a.escSX : 0;
  if (walked) a.y += top(a.x) - top(a.escSX);
  // 2. 會動的手扶梯：在斜坡那一段把人帶著走（逐小步檢查，撞到東西就停）；逆著走會變慢
  let carried = false;
  const onSlope = () => { const ix = escalatorSideIx(L, a.x); return ix >= L.spec.x0 && ix <= L.spec.x1; };
  if (!L.stamp.still && onSlope()) {
    const dir = escalatorSideDir(L), carry = ESCALATOR.speed * S.xSpeed * dt, against = walked * dir < 0 ? Math.abs(walked) : 0;
    let move = carry + (against ? Math.max(0, Math.min(against * ESCALATOR.againstSlow, against * (1 - ESCALATOR.againstMinKeep) - carry)) : 0);
    carried = true;
    while (move > 0) {
      const s = Math.min(4, move); move -= s;
      const nx = a.x + dir * s, ny = a.y + top(nx) - top(a.x);
      if (blocked(nx, ny)) break;
      a.x = nx; a.y = ny;
      if (!onSlope()) break;   // 到平台了
    }
  }
  // 3. 不能貼到扶手：腳離走道上下邊緣至少 edge 像素
  const rel = (a.y + footDy - top(a.x)) / L.k, keep = Math.max(L.spec.band[0] + S.edge, Math.min(L.spec.band[1] - S.edge, rel));
  if (keep !== rel) a.y += (keep - rel) * L.k;
  a.escSide = L; a.escSX = a.x;
  return carried;
}
// 站在側面手扶梯上的人排前後用的值（js/render.js）：排在整張手扶梯之後、前面的扶手外殼之前；不在上面就用原本的 y
// 乘客要畫在哪（js/render.js）：回傳 { floor, band, y }（js/pathfinding.js 的 drawOrder）
function escalatorRiderKey(a, y) {
  const L = a && a.escSide;
  if (!L || L.map !== MAP) return { floor: visualFloor(a), band: DRAW_BAND.obj, y: escalatorBesideSortY(a, y) };
  // 快到 2 樓：畫在 2 樓地板之上，跟 2 樓的牆、人一樣照腳底 Y 排前後。
  // （以前一律排在 2 樓的牆底下：手扶梯頂端貼著 2 樓的牆時，頭超過牆底那條線就會被牆切掉）
  // noEdgeClip：畫 2 樓時會把「平台邊緣牆的下半段」挖掉不讓東西畫上去（js/render.js、js/maploader.js 的 clipOutEdgeWallFaces），
  // 但手扶梯就靠在那面牆前面，乘客本來就在牆前面；大隻的（葫蘆猴）頭會伸進挖掉的範圍，看起來像頭躲到牆後面，所以乘客不挖
  if (escalatorRiderHigh(a, L)) return { floor: 2, band: DRAW_BAND.obj, y: escalatorRiderSortY(a, L, y), noEdgeClip: true };
  return { floor: visualFloor(a), band: DRAW_BAND.obj, y: L.sortY + a.y * 1e-4 };
}
// 快到 2 樓的乘客排前後用的 Y：至少算到「走道前緣」（前面扶手那條線）。
// 手扶梯頂端常常緊貼著 2 樓的牆、柱子，牆底那條線會比走道後半段還低幾個像素；
// 只看腳的位置的話，站在走道後半段的人會被當成「在牆後面」，整個人被牆蓋掉
function escalatorRiderSortY(a, L, y) {
  return Math.max(y, escalatorSideTopY(L, a.x) + L.spec.band[1] * L.k);
}
// 站在側面手扶梯「旁邊」（左右兩頭外面，不是在手扶梯上）的人排前後用的 Y。
// 整張手扶梯（和前面的外殼）是照圖的最下緣排的，旁邊的人腳比那條線高，就會被整片外殼、出口的柱子蓋住
// （G11：怪物站在手扶梯頂端出口旁邊，身體一半被手扶梯蓋掉）。
// 腳在那一頭平台的前緣（前面扶手那條線）以下、圖的最下緣以上：算站在手扶梯旁邊，排在整座手扶梯之後（畫在前面）。
// 接到 2 樓的手扶梯不改（那種頂端貼著 2 樓平台的牆，旁邊的規則交給樓層去排）
const ESC_BESIDE_GAP = 30;   // 腳離手扶梯左右兩邊多遠以內算「旁邊」（像素）
function escalatorBesideSortY(a, y) {
  if (!a || (typeof visualFloor === 'function' && visualFloor(a) === 2)) return y;
  for (const L of escalatorSideLanes()) {
    const left = a.x < L.x && a.x > L.x - ESC_BESIDE_GAP, right = a.x >= L.x + L.w && a.x < L.x + L.w + ESC_BESIDE_GAP;
    if (!left && !right || escalatorSideTo2F(L)) continue;
    const front = escalatorSideTopY(L, left ? L.x : L.x + L.w - .01) + L.spec.band[1] * L.k;   // 那一頭平台的前緣
    if (y > front && y < L.y + L.h) return L.sortY + 1.5 + y * 1e-4;   // 外殼排在 sortY + 1，這裡再晚一點（好幾個人站旁邊時照原本的前後）
  }
  return y;
}
// ---- 接到 2 樓的側面手扶梯：人走到上半段（靠 2 樓那頭）時，畫面上改排在 2 樓地板的圖之上 ----
// 不然還沒踩到 2 樓出入口的格子前，人都算一樓、會被 2 樓地板的圖蓋住。
// 這座手扶梯高的那頭有沒有接到 2 樓（平台那格或旁邊一格是樓層出入口／2 樓地面）
function escalatorSideTo2F(L) {
  if (L.to2F !== undefined && L.to2FMap === MAP) return L.to2F;
  L.to2FMap = MAP; L.to2F = false;
  if (typeof hasFloors === 'undefined' || !hasFloors) return false;
  const ix = (L.spec.x1 + L.spec.size) / 2, wx = L.fx ? L.x + (L.spec.size - ix) * L.k : L.x + ix * L.k;
  const wy = L.y + (L.spec.yHigh + (L.spec.band[0] + L.spec.band[1]) / 2) * L.k;
  const [c, r] = cellAt(wx, wy);
  for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const k = (c + dc) + ',' + (r + dr); if (rampCells.has(k) || deckCells.has(k)) return (L.to2F = true); }
  return false;
}
// 站在接到 2 樓的手扶梯上半段（還沒被算成 2 樓的人）
// 手扶梯的圖從一半高度切成上下兩段（上半段算 2 樓、在 2 樓地板那一批畫，js/maploader.js 的 stampConnects）：
// 乘客的身體只要碰到上半段（腳往上 ESCALATOR.riderTall 像素，超過切開的那條線），就要畫在 2 樓地板之上，不然會被上半段的階梯蓋掉
function escalatorRiderHigh(a, L) {
  if (!escalatorSideTo2F(L) || visualFloor(a) === 2) return false;
  return a.y + ESCALATOR.footDy - ESCALATOR.riderTall < L.y + L.h / 2 || escalatorSideIx(L, a.x) > (L.spec.x0 + L.spec.x1) / 2;
}
// 整張側面手扶梯排前後用的值（js/maploader.js 的 mapOccluders）：比站在上面的人早一點；不是側面手扶梯回傳 null
function escalatorSideSortY(s, bottomY) { return escalatorSideUsable(s) ? bottomY - 2 : null; }
// 畫整張側面手扶梯（已經在翻轉好的座標裡）：回傳 true＝已經畫好
function drawSideEscalator(ctx, s, img, x, y, w, h) {
  const spec = escalatorSideSpec(s.id);
  if (s.still || !escalatorSideUsable(s) || !img.naturalWidth) return false;   // 不會動的：當一般圖片畫
  const bottom = escalatorSideImg(spec.bottom), middle = escalatorSideImg(spec.middle), cover = escalatorSideImg(spec.cover);
  if (!bottom || !middle || !cover) return false;
  ctx.drawImage(img, x, y, w, h);
  const k = w / spec.size, P = spec.stepX;
  let p = Math.floor(escalatorPhase * ESCALATOR.side.xSpeed / k) % P;   // 階梯往旁邊捲了幾個原始像素（取整數，像素圖才不會糊）
  if (s.escDown) p = (P - p) % P;
  if (!p) return true;
  // 只拿階梯圖裡「階梯」那一段來捲（sx 起、寬 sw），兩頭平台的部分不要跟著跑
  const up = Math.round(p * spec.stepY / P), sx = spec.x0 - spec.mx, sw = spec.x1 - spec.x0, sh = middle.naturalHeight;
  const steps = (dx, dy) => ctx.drawImage(middle, sx, 0, sw, sh, x + (spec.x0 + dx) * k, y + (spec.my + dy) * k, sw * k, sh * k);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + spec.x0 * k, y, (spec.x1 - spec.x0) * k, h); ctx.clip();   // 只重畫斜坡那一段，兩頭的平台不動
  ctx.drawImage(bottom, x, y, w, h);   // 先用後面的牆把原本的階梯蓋掉
  steps(p, -up);                       // 整排階梯斜斜地往上移
  steps(p - P, -up + spec.stepY);      // 後面再接一排，補上最下面空出來的那一階
  ctx.restore();
  ctx.drawImage(cover, x, y, w, h);
  return true;
}
// 前面的扶手和外殼：跟角色一起排前後，蓋在站在手扶梯上的人身上（js/render.js）
function escalatorSortables(out) {
  for (const L of escalatorSideLanes()) {
    const cover = escalatorSideImg(L.spec.cover); if (!cover) continue;
    if (typeof stampInDrawRect === 'function' && !stampInDrawRect(L.stamp)) continue;   // 不在畫面上
    const drawCover = () => {
      if (L.fx) { ctx.save(); ctx.translate(L.x + L.w, L.y); ctx.scale(-1, 1); ctx.drawImage(cover, 0, 0, L.w, L.h); ctx.restore(); }
      else ctx.drawImage(cover, L.x, L.y, L.w, L.h);
    };
    out.push({ floor: 1, y: L.sortY + 1, draw: drawCover });   // 側面手扶梯的外殼：從一樓立起來（快到 2 樓的乘客另外在下面補畫）
    // 有乘客排到 2 樓地板之上時：扶手外殼再畫一次，蓋在他身上（外殼圖只有全透明和不透明，重畫不會變深）。
    // 只畫「前面扶手那條線」以上（沿著斜坡）：站在手扶梯前面的一樓的人不會被蓋到
    // 排在最靠前（腳底 Y 最大）的那個乘客後面一點點，才蓋得到所有乘客
    const riders = [G.player, ...(G.towers || []), ...(G.npcs || []), ...(G.enemies || [])].filter(a => a && a.escSide === L && escalatorRiderHigh(a, L));
    if (riders.length) out.push({ floor: 2, band: DRAW_BAND.obj, y: Math.max(...riders.map(a => escalatorRiderSortY(a, L, a.y + 17))) + .01, draw: () => {
      ctx.save(); ctx.beginPath(); ctx.moveTo(L.x, L.y);
      for (let x = L.x; x <= L.x + L.w + .1; x += 4) ctx.lineTo(x, escalatorSideTopY(L, Math.min(x, L.x + L.w - .01)) + (L.spec.band[1] + 16) * L.k);   // 前面扶手下緣
      ctx.lineTo(L.x + L.w, L.y); ctx.closePath(); ctx.clip(); drawCover(); ctx.restore();
    } });
  }
}
