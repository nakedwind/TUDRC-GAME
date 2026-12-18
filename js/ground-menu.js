/* ===== 地面情境選單（右鍵）：指定格子召喚哨兵、建築物選單（拆除）、叫哨兵回營地休息、閃避酸液 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 地面情境選單：指定格子召喚哨兵 ----
const groundMenu = document.getElementById('groundMenu');
let groundTarget = null;
function closeGroundMenu() {
  groundTarget = null;
  groundMenu.classList.add('hidden');
}
function positionGroundMenu(clientX, clientY) {
  const wrapRect = document.getElementById('wrap').getBoundingClientRect();
  const menuW = groundMenu.offsetWidth, menuH = groundMenu.offsetHeight;
  const left = Math.max(8, Math.min(clientX - wrapRect.left + 10, wrapRect.width - menuW - 8));
  const top = Math.max(8, Math.min(clientY - wrapRect.top + 10, wrapRect.height - menuH - 8));
  groundMenu.style.left = Math.round(left) + 'px';
  groundMenu.style.top = Math.round(top) + 'px';
}
function addGroundCloseButton() {
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'gm-close'; close.textContent = '×'; close.title = '關閉';
  close.setAttribute('aria-label', '關閉選單');
  close.addEventListener('click', () => { sfx('switch'); closeGroundMenu(); });
  groundMenu.appendChild(close);
}
function assignSentryToGround(t, guard = false) {
  if (!groundTarget) return;
  const { c, r, floor = 1 } = groundTarget, [x, y] = center(c, r);   // floor：點的地方在幾樓
  if (t.berserk) { sfx('error'); flash(TYPES[t.type].name + '暴走中', x, y, '#ff8f8f'); return; }
  if (!isLit(x, y)) { sfx('error'); flash('太黑了', x, y, '#ffd24a'); return; }
  if (onFloorDo(floor, () => isWall(c, r)) || isEntrance(c, r) || G.grid[c + ',' + r]) { sfx('error'); flash('不能巡邏', x, y, '#ff8f8f'); return; }
  const blocked = sentryBlockReason(t, x, y, { dark: true, floor, where: '巡邏點' });   // 走不到：說原因，不要寫「正前往」（js/sentry-blocked.js）
  if (blocked) { sfx('error'); sayBlocked(t, '巡邏點', blocked); return; }
  leaveCampBed(t);   // 正在走去／躺在行軍床上：先下床（js/camp-beds.js）
  t.mode = 'goto'; t.target = { x, y, floor }; t.anchor = null; t.waitT = 0; t.navPath = null; t.navGoal = null;
  t.summonDark = true;   // 召喚：途中遇到黑暗也照走（js/sentry.js 的 escapeDarkness）
  t.guardSummoned = guard;
  t.guardBase = null;
  sfx('button'); flash(TYPES[t.type].name + '：前往巡邏點', t.x, t.y - 24, '#8fd3ff', 3);
  systemNotice(TYPES[t.type].name + '正前往巡邏點');
  closeGroundMenu();
}
// 「🛡️ 全員跟隨護衛」（點空地的彈窗）：全部改成跟隨護衛部隊長（js/sentry.js 的 setSentryEscort），不是叫到點的那格去巡邏
function summonAllSentriesToGround() {
  if (!groundTarget) return;
  let count = 0;
  for (const t of G.towers) {
    if (t.hp <= 0 || t.berserk) continue;   // 嚮導也一起
    leaveCampBed(t);   // 躺在行軍床上：先下床（js/camp-beds.js）
    setSentryEscort(t);
    count++;
  }
  sfx(count ? 'button' : 'error');
  systemNotice(count ? count + ' 位隊員跟隨護衛部隊長' : '沒有能跟隨的隊員');
  if (count) closeGroundMenu();
}
function summonNearestSentryToGround() {
  if (!groundTarget) return;
  const { c, r } = groundTarget, [x, y] = center(c, r);
  const floor = groundTarget.floor || 1;
  if (!onFloorDo(floor, () => sentryCellWalkable(c, r))) {
    sfx('error'); flash('不能駐守', x, y, '#ff8f8f'); return;
  }
  const choices = G.towers.filter(t => t.hp > 0 && !t.berserk && !TYPES[t.type].guide)
    .map(t => ({ t, path: buildSentryPath(t, x, y, true, floor) }))   // 召喚：可以穿過黑暗
    .filter(choice => choice.path !== null)
    .sort((a, b) => a.path.length - b.path.length ||
      Math.hypot(a.t.x - x, a.t.y - y) - Math.hypot(b.t.x - x, b.t.y - y));
  if (!choices.length) {
    sfx('error'); flash('沒人到得了', x, y, '#ff8f8f'); return;
  }
  assignSentryToGround(choices[0].t, true);
}
// 可以拆除的：自己蓋的建築，以及地圖編輯器擺的障礙物（拒馬、油桶、地雷、滑動鐵門…）。
// 不能拆：基地（營地帳篷）、異質礦（要用爆炸炸開）
const canDemolish = o => !!o && !o.isBase && !o.ore
  && (o.playerBuilt || o.mapSource || o.mapMoved || (o.kind === 'obstacle' && !o.type));   // mapMoved＝被右鍵搬過的地圖物件（js/grab.js）
function playerBuildingAt(c, r) {
  return [...G.obstacles].reverse().find(o =>
    canDemolish(o) && c >= o.c && r >= o.r && c < o.c + (o.w || 1) && r < o.r + (o.h || 1)
  ) || null;
}
// 拆除退錢：自己蓋的才退，依剩下的血量比例退（全滿退全部、剩一半退一半，無條件捨去）；地圖編輯器擺的不退
function demolishRefund(o) {
  const spec = o && o.playerBuilt && typeof buildableById === 'function' ? buildableById(o.type) : null;
  return spec ? Math.floor((spec.cost || 0) * Math.max(0, Math.min(1, o.hp / (o.maxhp || 1)))) : 0;
}
function demolishPlayerBuilding(o) {
  if (!canDemolish(o) || !G.obstacles.includes(o)) return false;
  const [fx, fy] = center(o.c + ((o.w || 1) - 1) / 2, o.r + ((o.h || 1) - 1) / 2);
  o.lastHitBy = 'demolish';   // 自己拆除的油桶不會爆炸也不會漏油
  removeBarrier(o);
  for (const t of G.towers) { t.navPath = null; t.navGoal = null; t.navTimer = 0; }
  for (const enemy of G.enemies) { enemy.aiPath = null; enemy.aiGoal = null; enemy.aiRouteTimer = 0; }
  computeFlow();
  const refund = demolishRefund(o);
  if (refund) G.money += refund;
  if (o.playerBuilt && achieveNotPractice()) addStat('demolishes');   // 成就：拆除自己蓋的建築
  sfx('demolish'); flash(refund ? '已拆除 +$' + refund : '已拆除', fx, fy - 20, '#ffd479');
  spawnHammerHit(fx, fy, o);   // 槌子敲下去＋碎片＋煙塵（js/attack-fx.js）
  closeGroundMenu(); updateHUD();
  rememberStoryBuilds();   // 劇情地圖：拆掉的也記下來
  return true;
}
function renderBuildingActions(o) {
  if (!groundTarget || !o || !G.obstacles.includes(o)) { closeGroundMenu(); return; }
  const data = buildableById(o.type);
  groundMenu.innerHTML = '<div class="gm-title">' + (data?.name || '建築') + '</div>';
  addGroundCloseButton();
  const demolish = document.createElement('button');
  demolish.className = 'gm-demolish';
  demolish.innerHTML = '<img class="gm-demolish-icon" src="images/weapon/icon-hammer.png" alt=""> 拆除';   // 跟建築欄的拆除按鈕同一支槌子
  demolish.addEventListener('click', () => {
    if (!demolishPlayerBuilding(o)) closeGroundMenu();
  });
  groundMenu.appendChild(demolish);
}
function openBuildingMenu(o, c, r, clientX, clientY) {
  closeBuildMenu(); closeSentryMenu();
  groundTarget = { c, r, obstacle: o };
  renderBuildingActions(o);
  groundMenu.classList.remove('hidden');
  positionGroundMenu(clientX, clientY);
  groundMenu.style.animation = 'none'; void groundMenu.offsetWidth; groundMenu.style.animation = '';
  sfx('menu');
}
function campBaseAt(x, y) {
  return G.obstacles.find(o => {
    if (!o.isBase || o.hp <= 0) return false;
    const left = o.artX ?? OX + o.c * CELL;
    const top = o.artY ?? OY + o.r * CELL;
    return x >= left && x < left + o.w * CELL && y >= top && y < top + o.h * CELL;
  }) || null;
}
function recallSentriesToCamp(base) {
  const centerC = base.c + (base.w - 1) / 2, centerR = base.r + (base.h - 1) / 2;
  const spots = [];
  for (let r = Math.max(0, base.r - 2); r < Math.min(ROWS, base.r + base.h + 2); r++) {
    for (let c = Math.max(0, base.c - 2); c < Math.min(COLS, base.c + base.w + 2); c++) {
      if (sentryCellWalkable(c, r)) spots.push({ c, r });
    }
  }
  const reserved = [];
  let recalled = 0;
  for (const t of G.towers) {
    if (t.hp <= 0 || t.berserk) continue;
    const choices = spots.filter(p => !reserved.some(q => q.c === p.c && q.r === p.r));
    choices.sort((a, b) => {
      const score = p => Math.hypot(p.c - centerC, p.r - centerR) +
        reserved.reduce((penalty, q) => penalty + (Math.hypot(p.c - q.c, p.r - q.r) < 2 ? 8 : 0), 0);
      return score(a) - score(b);
    });
    const spot = choices.find(p => {
      const [x, y] = center(p.c, p.r);
      return buildSentryPath(t, x, y) !== null;
    });
    if (!spot) continue;
    reserved.push(spot);
    const [x, y] = center(spot.c, spot.r);
    t.mode = 'goto'; t.target = { x, y }; t.anchor = null; t.waitT = 0;
    t.guardSummoned = true;
    t.guardBase = base;
    t.navPath = null; t.navGoal = null; t.navTimer = 0; t.navFailed = false;
    recalled++;
  }
  return recalled;
}
// 哨兵是否正待在營地範圍（含周邊 1 格）
function sentryAtBase(t) {
  for (const o of G.obstacles) {
    if (!o.isBase || o.hp <= 0) continue;
    const left = (o.artX ?? OX + o.c * CELL) - CELL, top = (o.artY ?? OY + o.r * CELL) - CELL;
    if (t.x >= left && t.x < left + (o.w + 2) * CELL && t.y >= top && t.y < top + (o.h + 2) * CELL) return o;
  }
  return null;
}
// 污染>85：自動退守營地（找最近可到達的營地旁空格）
function sendSentryRest(t) {
  const base = G.obstacles.find(o => o.isBase && o.hp > 0);
  if (!base) return;
  const centerC = base.c + (base.w - 1) / 2, centerR = base.r + (base.h - 1) / 2;
  let bestSpot = null, bestScore = Infinity;
  for (let r = Math.max(0, base.r - 2); r < Math.min(ROWS, base.r + base.h + 2); r++)
    for (let c = Math.max(0, base.c - 2); c < Math.min(COLS, base.c + base.w + 2); c++) {
      if (!sentryCellWalkable(c, r)) continue;
      const sc = Math.hypot(c - centerC, r - centerR);
      if (sc < bestScore) { const [x, y] = center(c, r); if (buildSentryPath(t, x, y)) { bestScore = sc; bestSpot = { x, y }; } }
    }
  if (!bestSpot) return;
  t.mode = 'goto'; t.target = { x: bestSpot.x, y: bestSpot.y }; t.anchor = null; t.waitT = 0;
  t.guardSummoned = true; t.guardBase = base; t.navPath = null; t.navGoal = null; t.navTimer = 0; t.navFailed = false;
  sentryStatus(t, '瀕臨暴走', '#ffb24d', true);
}
// 暴走（污染 100）：無差別攻擊最近的任意目標——敵人、其他哨兵、玩家、基地、核心
// 腐蝕池是貼地的橢圓：橫向半徑 pool.r、縱向 pool.r × ACID_SQUASH（跟地上焦痕、警示光暈一樣扁）
const ACID_SQUASH = .6;
const acidPoolDist = (pool, x, y) => Math.hypot(x - pool.x, (y - pool.y) / ACID_SQUASH);   // 換算成「橫向像素」的距離，跟 pool.r 比
// 隊友會怕的地上酸液：阿瓦倫的腐蝕池、異質核心腳下的腐蝕（阿瓦倫本人免疫）＋吐酸史萊姆的酸液（js/combat-feel.js 的 G.spitPools，阿瓦倫也會被燙）
// t＝哪位隊友（null 或暴走中＝不怕）；pad＝往外多留幾像素
function acidHazardAt(t, x, y, pad = 0) {
  if (!t || t.berserk) return false;
  if (t.type !== 'avaren') for (const pool of G.acidPools || []) if (pool.t > 0 && fieldHits(pool.floor, t) && acidPoolDist(pool, x, y) < pool.r + pad) return true;
  for (const pool of G.spitPools || []) if (pool.t > 0 && fieldHits(pool.floor, t) && acidPoolDist(pool, x, y) < pool.r + pad) return true;
  if (ffVenomAt(x, y, pad)) return true;   // 最終 BOSS 的毒液池（js/final-fight.js）
  return false;
}
// 隊友避開酸液：站在裡面／貼邊時，照 sentryFireExit 找最近走得出去的格子走出去（跟火海一樣；暴走中不避）
// 找路時也會繞開酸液（js/sentry.js 的 sentryCellWalkable）
function avoidAcidPools(t, dt) {
  if (MAP_SAFE || t.berserk || t.hp <= 0) { t.acidExit = null; return; }
  const hot = (x, y) => acidHazardAt(t, x, y, 10);
  if (!hot(t.x, t.y)) { t.acidExit = null; return; }
  t.acidExitT = (t.acidExitT || 0) - dt;
  if (!t.acidExit || t.acidExitT <= 0) { t.acidExit = sentryFireExit(t, hot); t.acidExitT = .4; }   // 池子會消失、新的會出現：每 0.4 秒重找
  const path = t.acidExit;
  while (path && path.length && Math.hypot(path[0][0] - t.x, path[0][1] - t.y) < 2) path.shift();
  if (!path || !path.length) return;
  const [tx, ty] = path[0], dx = tx - t.x, dy = ty - t.y, d = Math.hypot(dx, dy), step = Math.min(d, 150 * dt);
  const ox = t.x, oy = t.y, nx = t.x + dx / d * step, ny = t.y + dy / d * step;
  if (personnelStepAllowed(t.x, t.y, nx, t.y, true)) t.x = nx;
  if (personnelStepAllowed(t.x, t.y, t.x, ny, true)) t.y = ny;
  if (t.x !== ox || t.y !== oy) t.navPath = null;
  else t.acidExitT = 0;   // 被擋住：下一幀重找
}
// 各哨兵對火海的反應：
//   immune（希奧妮）＝火燙不到、不躲；brave（雷德）＝找路不繞開火、直接穿過去；
//   只有站著不動、停在火中心附近時才慢慢走出來（還是會被燙）
const SENTRY_FIRE_TRAITS = { theonie: 'immune', red: 'brave' };
const SENTRY_FIRE_BRAVE = { core: .55, speed: 60 };   // 雷德：火海半徑幾成以內才走出來、走出來的速度（像素／秒）
const sentryFireTrait = t => (t && SENTRY_FIRE_TRAITS[t.type]) || null;
let sentryFireWalker = null;   // 目前正在找路的哨兵（js/sentry.js 的 sentryCellWalkable 依他的特性決定火能不能走）
// 在火裡：沿著走得到的格子找最近一格不在火裡的地方，回傳走過去的路線（格子中心）。
// 只往火的反方向推的話，反方向剛好是牆或建築就會一直卡在火裡
function sentryFireExit(t, hot) {
  const [sc, sr] = cellAt(t.x, t.y), startKey = sc + ',' + sr, queue = [[sc, sr]], cameFrom = new Map([[startKey, null]]);
  for (let head = 0; head < queue.length && head < 400; head++) {
    const [c, r] = queue[head], key = c + ',' + r;
    if (!hot(...center(c, r))) {
      const path = [];
      for (let k = key; k; k = cameFrom.get(k)) { const [pc, pr] = k.split(',').map(Number); path.push(center(pc, pr)); }
      return path.reverse();   // 包含現在這一格的中心：先走回格子中間再出去，才不會切角卡牆
    }
    for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nc = c + dc, nr = r + dr, nk = nc + ',' + nr;
      if (cameFrom.has(nk) || !sentryCellWalkable(nc, nr, true)) continue;
      cameFrom.set(nk, key); queue.push([nc, nr]);
    }
  }
  return null;
}
// 隊友避開火海（油桶、油汙燒起來的火）：在火裡／貼邊時照 sentryFireExit 的路線走出去，比腐蝕池推得快（暴走中不避）
function avoidOilFires(t, dt, moved = false) {
  if (MAP_SAFE || t.berserk || t.hp <= 0 || !G.oilFires || !G.oilFires.length) { t.fireExit = null; return; }
  const trait = sentryFireTrait(t);
  if (trait === 'immune') return;   // 希奧妮：不怕火
  if (trait === 'brave' && moved) return;   // 雷德正在走（例如穿過火海）：不推他，讓他一口氣走過去
  const brave = trait === 'brave';
  const hot = (x, y) => G.oilFires.some(f => f.t > 0 && fieldHits(f.floor, t) && Math.hypot(x - f.x, (y - f.y) / .7) < (brave ? f.r * SENTRY_FIRE_BRAVE.core : f.r + 12));   // 雷德：只有在火中心附近才走
  if (!hot(t.x, t.y)) { t.fireExit = null; return; }
  t.fireExitT = (t.fireExitT || 0) - dt;
  if (!t.fireExit || t.fireExitT <= 0) { t.fireExit = sentryFireExit(t, hot); t.fireExitT = .4; }   // 火會變大變小：每 0.4 秒重找
  const path = t.fireExit;
  while (path && path.length && Math.hypot(path[0][0] - t.x, path[0][1] - t.y) < 2) path.shift();
  if (path && path.length) {
    const [tx, ty] = path[0], dx = tx - t.x, dy = ty - t.y, d = Math.hypot(dx, dy);
    const step = Math.min(d, (brave ? SENTRY_FIRE_BRAVE.speed : 170) * dt), nx = t.x + dx / d * step, ny = t.y + dy / d * step;
    const ox = t.x, oy = t.y;
    if (personnelStepAllowed(t.x, t.y, nx, t.y, true)) t.x = nx;
    if (personnelStepAllowed(t.x, t.y, t.x, ny, true)) t.y = ny;
    if (t.x !== ox || t.y !== oy) { t.navPath = null; return; }
    t.fireExitT = 0;   // 被擋住：下一幀重找
  }
  // 找不到出去的路：照舊往火的反方向推
  for (const f of G.oilFires) {
    if (f.t <= 0) continue;
    let dx = t.x - f.x, dy = (t.y - f.y) / .7;
    if (Math.hypot(dx, dy) < 1) { const a = t.fireEscapeAng ??= Math.random() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }   // 正好站在火中心：隨便挑一個方向逃
    const brave = trait === 'brave';
    const d = Math.hypot(dx, dy), margin = brave ? f.r * SENTRY_FIRE_BRAVE.core : f.r + 12;   // 雷德：只有在火中心附近才走
    if (d >= margin) continue;
    const ux = dx / d, uy = dy / d * .7, ul = Math.hypot(ux, uy) || 1;   // 橢圓往外的方向
    const step = Math.min(margin - d, (brave ? SENTRY_FIRE_BRAVE.speed : 170) * dt), nx = t.x + ux / ul * step, ny = t.y + uy / ul * step;
    const [cc, cr] = cellAt(nx, ny), [hc, hr] = cellAt(t.x, t.y);
    if (sentryCellWalkable(cc, cr, true)) { t.x = nx; t.y = ny; }
    else if (sentryCellWalkable(cellAt(nx, t.y)[0], hr, true)) t.x = nx;
    else if (sentryCellWalkable(hc, cellAt(t.x, ny)[1], true)) t.y = ny;
    t.navPath = null;
  }
}
// ---- 暴走：無差別攻擊（怪物、隊友、溫特、營地、醒著的核心）----
// 1. 打得到的（射程內、沒隔牆）先打，挑最近的
// 2. 都打不到：照隊員平常的找路（js/sentry.js 的 moveSentryWithPath）走去最近的目標，會繞過牆
// 3. 走不到、或走到了還是打不到（隔牆、在暗處）：CHAOS_SKIP 秒內先不管它，換下一個
// 2026-12-18 修正：以前只認直線距離最近的那一個、只會直直走，隔著牆有怪物時就卡在牆邊，自己人和營地都不打
const CHAOS_SKIP = 6;
const CHAOS_KEEP = 3;   // 走向同一個目標最多幾秒，就重新挑一次最近的（目標會動）
// 營地很大：瞄準離他最近的那一邊，不是正中間（不然近戰永遠靠不到）
function chaosBasePoint(t, o) {
  let best = null, bestD = Infinity;
  for (const [dc, dr] of obstacleSolidCells(o)) {
    const x0 = OX + (o.c + dc) * CELL, y0 = OY + (o.r + dr) * CELL;
    const x = Math.max(x0, Math.min(x0 + CELL, t.x)), y = Math.max(y0, Math.min(y0 + CELL, t.y)), d = Math.hypot(x - t.x, y - t.y);
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return best || { x: (o.artX ?? OX + o.c * CELL) + o.w * CELL / 2, y: (o.artY ?? OY + o.r * CELL) + o.h * CELL / 2 };
}
function chaosTargets(t) {
  const list = [], add = (o, x, y) => list.push({ o, x, y, d: Math.hypot(x - t.x, y - t.y) });
  for (const e of G.enemies) if (!e.dead && e.hp > 0) add(e, e.x, e.y);
  for (const o of G.towers) if (o !== t && o.hp > 0 && !o.eatenBy && !chaosSpares(t, o)) add(o, o.x, o.y);   // chaosSpares：暴走時也不打的人（data/balance.js 的 CHAOS_SPARE，例如阿瓦倫不打艾德林）
  if (G.player && G.player.hp > 0) add(G.player, G.player.x, G.player.y);
  for (const o of G.obstacles) if (o.isBase && o.hp > 0) { const p = chaosBasePoint(t, o); add(o, p.x, p.y); }
  for (const c of G.cores) if (!c.dead && c.awake && !c.hidden && !c.carried && !(poolCoreSubmerged(c))) add(c, c.x, c.y);   // carried：抱在珍珠大童身上（js/pearl-elder.js）
  return list.sort((a, b) => a.d - b.d);
}
function updateChaosSentry(t, spec, dt) {   // t.cd 已在呼叫前扣過
  const list = chaosTargets(t), reach = spec.range * CELL * .9, now = G.navClock || 0;
  const hit = list.find(a => a.d <= reach && hasLineOfSight(t.x, t.y, a.x, a.y));
  if (hit) {
    t.chaosGoal = null; t.navPath = null; t.chaosAnim = 0;
    const dx = hit.x - t.x, dy = hit.y - t.y;
    t.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
    if (t.cd <= 0) {
      t.cd = 1 / (spec.rate * (1 + sortieBuff(t, 'spd')));
      applyChaosDamage(t, hit, spec);
    }
    return;
  }
  // 走過去：先跳過剛剛發現走不到的
  t.chaosSkip = (t.chaosSkip || []).filter(s => s.until > now && s.until - now <= CHAOS_SKIP);
  const open = list.filter(a => !t.chaosSkip.some(s => s.o === a.o));
  let goal = t.chaosGoal && now < t.chaosGoal.until && open.find(a => a.o === t.chaosGoal.o);
  if (!goal) {
    goal = open[0];
    if (!goal) { t.chaosGoal = null; return; }   // 全部都走不到：站著，等 CHAOS_SKIP 秒後再試
    if (!t.chaosGoal || t.chaosGoal.o !== goal.o) t.navPath = null;
    t.chaosGoal = { o: goal.o, until: now + CHAOS_KEEP };
  }
  const ox = t.x, oy = t.y; let arrived = false;
  t.navFailed = false; sentryFireWalker = t;
  onFloorDo(t, () => { arrived = moveSentryWithPath(t, goal.x, goal.y, spec.walkSpeed || 80, dt); });   // 照自己那一層的牆走
  sentryFireWalker = null;
  if (arrived || t.navFailed) { t.chaosSkip.push({ o: goal.o, until: now + CHAOS_SKIP }); t.chaosGoal = null; t.navPath = null; }
  t.anim = t.chaosAnim || 0;   // game.js 前面的 animateSentry 每幀會把走路動畫歸零（那時還沒走），所以自己記著
  animateSentry(t, t.x - ox, t.y - oy, dt);
  t.chaosAnim = t.moving ? t.anim : 0;
}
function applyChaosDamage(t, best, spec) {
  const rageMul = sentryDamageMul(t), o = best.o, dmg = spec.dmg * rageMul;   // 暴走時汙染 100：路德的亂打也是最痛的
  const heavy = spec.ability === '怪力' || spec.ability === '自癒' || spec.ability === '雷電';   // 近戰、雷電＝重擊，震退比較遠
  spawnAttackVisual(t, { x: best.x, y: best.y, hp: 1, maxhp: 1 }, rageMul > 1 ? { ...spec, dmg, rage: rageMul } : spec, [], { x: best.x, y: best.y });
  sentryHitOre(t, { x: best.x, y: best.y }, (spec.splash || 0) * CELL);   // 暴走亂打也可能波及礦物
  if (G.enemies.includes(o)) { o.hp -= dmg; enemyHitReact(o, t.x, t.y, heavy); }
  else if (G.cores.includes(o)) { o.hp -= dmg; }
  else if (o === G.player) {
    o.hp = Math.max(0, o.hp - (equipPlayerDamage(dmg))); o.hitT = .3; G.damageVignetteT = Math.max(G.damageVignetteT, .3);
    playPlayerHit();   // 被暴走的隊員打到
    friendlyHitReact(o, t.x, t.y, dmg, heavy, t);   // 閃紅、震退、傷害數字
    if (o.hp <= 0 && !G.over) { if (typeof addStat === 'function' && achieveNotPractice()) addStat('downedBy:' + t.type); flash('部隊長失去戰鬥能力', o.x, o.y - 58, '#ff5b6e'); lose('player', '被暴走的' + (TYPES[t.type]?.name || '隊員') + '攻擊'); }
  } else if (o.isBase) {
    o.hp -= dmg; o.hitT = HIT_DUR;
    warnCampAttack();
    if (o.hp <= 0) { removeBarrier(o); flash('基地被摧毀！', OX + (o.c + o.w / 2) * CELL, OY + o.r * CELL - 18, '#ff5b5b'); if (!G.over) baseLost(); }
  } else if (G.towers.includes(o)) {   // 攻擊隊友
    const def = sentryDefense(o);
    o.hp = Math.max(0, o.hp - dmg * (1 - def));
    friendlyHitReact(o, t.x, t.y, dmg * (1 - def), heavy, t);   // 閃紅、震退、被打斷一下、喊話、傷害數字
    if (o.hp <= 0) { o.target = null; o.meleeSwing = null; sentryStatus(o, '失去戰鬥能力', '#ff5b6e', true, '被暴走的' + (TYPES[t.type]?.name || '隊員') + '攻擊'); }
  }
}
function openCampMenu(base, clientX, clientY) {
  closeBuildMenu(); closeSentryMenu();
  groundTarget = null;
  groundMenu.innerHTML = '<div class="gm-title gm-camp-title">營地</div>';
  addGroundCloseButton();
  const recall = document.createElement('button');
  recall.textContent = '📣 召回所有哨兵';
  recall.disabled = !G.towers.some(t => t.hp > 0 && !t.berserk);
  recall.addEventListener('click', () => {
    const count = recallSentriesToCamp(base);
    closeGroundMenu();
    const x = (base.artX ?? OX + base.c * CELL) + base.w * CELL / 2;
    const y = (base.artY ?? OY + base.r * CELL) + base.h * CELL / 2;
    sfx(count ? 'button' : 'error');
    flash(count ? `召回 ${count} 人` : '沒有守衛位置',
      x, y - 24, count ? '#7ee0c0' : '#ff8f8f');
  });
  groundMenu.appendChild(recall);
  groundMenu.classList.remove('hidden');
  positionGroundMenu(clientX, clientY);
  groundMenu.style.animation = 'none'; void groundMenu.offsetWidth; groundMenu.style.animation = '';
  sfx('menu');
}
// 點空地的彈窗：一打開就列出「召喚最近的哨兵」和每位隊員，點誰就召喚誰到這格
function renderGroundActions() {
  if (!groundTarget) return;
  groundMenu.innerHTML = '<div class="gm-title">召喚至此</div>';
  addGroundCloseButton();
  const nearest = document.createElement('button');
  nearest.className = 'gm-nearest';
  nearest.textContent = '🛡️ 全員跟隨護衛';
  nearest.addEventListener('click', summonAllSentriesToGround);
  groundMenu.appendChild(nearest);
  for (const t of G.towers) {
    const b = document.createElement('button');
    b.className = 'gm-sentry';
    const avatar = document.createElement('span'); avatar.className = 'gm-avatar';
    const portrait = sentrySprites[t.type]?.front?.[0];
    if (portrait) { const img = document.createElement('img'); img.src = portrait.src; img.alt = ''; avatar.appendChild(img); }
    const info = document.createElement('span'); info.className = 'gm-sentry-info';
    const name = document.createElement('strong'); name.textContent = TYPES[t.type].name;
    info.append(name); b.append(avatar, info);
    b.disabled = !!t.berserk;
    b.addEventListener('click', () => assignSentryToGround(t));
    groundMenu.appendChild(b);
  }
  if (!groundMenu.classList.contains('hidden')) positionGroundMenu(groundTarget.clientX, groundTarget.clientY);
}
function openGroundMenu(c, r, clientX, clientY, floor = 1) {   // floor：點的地方在幾樓
  closeBuildMenu();
  groundTarget = { c, r, clientX, clientY, floor };
  closeSentryMenu();
  renderGroundActions();
  groundMenu.classList.remove('hidden');
  positionGroundMenu(clientX, clientY);
  // 彈窗已開著時換位置，也強制重新播放展開動畫。
  groundMenu.style.animation = 'none'; void groundMenu.offsetWidth; groundMenu.style.animation = '';
  sfx('menu');
}
