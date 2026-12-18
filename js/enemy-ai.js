/* ===== 怪物 AI =====
   從 game.js 拆出來的「異質體怎麼動、怎麼打」：
   - 尋路：沿流場往營地走、繞過牆、必要時打破建築
   - 感知：18 格內發現哨兵／玩家就追擊，否則在黑暗中遊蕩
   - 攻擊：打建築、打哨兵、撞玩家
   - 史萊姆的跳躍與撲擊
   - stepEnemy：每一幀每隻怪物的行動總入口（由 game.js 的 update() 呼叫）
   想調怪物的種類與數值請改 data/monsters.js；這裡是行為規則。
   必須在 game.js 之前載入。
*/
// ---- 怪物尋路：走向流場更低的相鄰格 ----
function commitNext(e) {
  const [cc, cr] = cellAt(e.x, e.y);
  if (isCamp(cc, cr) && !isWall(cc, cr)) {
    // 有可破壞基地時，走進開放入口的怪物會停下攻擊基地，而不是略過基地 HP。
    const base = G.obstacles.find(o => o.isBase && o.hp > 0);
    if (base) { e.baseTarget = base; }
    else { e.exiting = true; }
    e.hasTarget = true; e.tcell = null; return;
  }
  let best = null, bestd = flowAt(cc, cr);
  for (const [dc, dr] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
    const nc = cc + dc, nr = cr + dr, fd = flowAt(nc, nr);
    if (fd < bestd) { bestd = fd; best = [nc, nr]; }
  }
  if (!best) { e.stuck = true; e.hasTarget = true; e.tcell = null; return; }
  e.tcell = best; [e.tx, e.ty] = cellStandPoint(best[0], best[1]);   // 沒對齊格子的門洞：走門洞正中線（js/pathfinding.js）
  e.hasTarget = true; e.stuck = false; e.exiting = false;
}
function enemyAttackObstacle(e, o, dt) {
  if (o.type === 'camping_lights') { e.attackingObstacle = null; return; }
  e.attackingObstacle = o;
  e.atkCd = (e.atkCd || 0) - dt;
  const ox = OX + (o.c + (o.w || 1) / 2) * CELL + obstacleOff(o)[0], oy = OY + (o.r + (o.h || 1) / 2) * CELL + obstacleOff(o)[1];   // 微調過位置的地圖物件：打在圖上
  monsterSwingCue(e, e.atkCd, ox, oy);
  if (e.atkCd > 0) return;
  e.atkCd = BARRIER.breakInterval * (e.eliteSlow || 1);   // 菁英體攻擊比較慢（js/elite-mob.js）
  monsterSwingHit(e, ox, oy);
  o.lastHitBy = 'monster';   // 油桶被怪物打壞只會漏油、不會爆炸
  o.hp -= e.buildingDamage ?? BARRIER.breakDmg;
  o.hitT = HIT_DUR;
  stoneBlockHitFx(o, e);   // 打的是石頭：噴小石片（js/rocks.js）
  if (o.isBase) warnCampAttack();
  if (e.type === 'slime' && typeof sfxAt === 'function') sfxAt('knock2', e.x, e.y, 0.52, 'slime-building');
  if (o.hp > 0) return;
  removeBarrier(o); e.hasTarget = false; e.baseTarget = null;
  if (o.isBase) {
    flash('基地被摧毀！', OX + (o.c + o.w / 2) * CELL, OY + o.r * CELL - 18, '#ff5b5b');
    if (!G.over) baseLost();   // 等幾秒再跳失敗（js/game.js）
  }
}
// ---- 揮手攻擊動畫（有 frames.attack 的怪物，例如生命體）----
// windup＝前搖：舉手蓄力幾秒（打下去之前就開始舉）、strike＝快速揮下那一下、recover＝收回原本姿勢
const MONSTER_SWING = { windup: .75, strike: .09, recover: .3 };
function monsterSwingCue(e, cd, tx, ty) {   // 攻擊冷卻剩不到 windup 秒時，先把手舉起來
  if (!e.frames || !e.frames.attack || e.swing || !(cd > 0) || cd > MONSTER_SWING.windup) return;
  e.swing = { at: performance.now() / 1000 - (MONSTER_SWING.windup - cd), right: tx >= e.x };
}
function monsterSwingHit(e, tx, ty) {   // 打下去的瞬間：動畫跳到「揮出」，畫一道爪痕
  if (!e.frames || !e.frames.attack) return;
  const now = performance.now() / 1000, right = tx >= e.x;
  if (!e.swing || now - e.swing.at < MONSTER_SWING.windup) e.swing = { at: now - MONSTER_SWING.windup, right };
  else e.swing.right = right;
  // 跟雷德、路德的近戰一樣：半月形斬擊（生命體是暗紅色）＋命中衝擊環＋玩家附近時畫面震一下
  const ang = Math.atan2(ty - e.y, tx - e.x);
  if (typeof spawnMeleeSlash === 'function') spawnMeleeSlash(tx - Math.cos(ang) * 10, ty - 14, ang, true, e.undying ? 'dark' : 'purple');
  if (typeof spawnMeleeImpact === 'function') spawnMeleeImpact(tx, ty - 10, true);
  if (typeof nearbyImpact === 'function') nearbyImpact(tx, ty, 6, .05);
  if (e.undying && typeof sfxAt === 'function') sfxAt('lifeformAttack', e.x, e.y, .68, 'lifeform-attack');
}
// ---- 範圍攻擊（怪物資料有 sweep 的怪物，例如生命體）----
// 目標進到 range 格內就揮手；打下去的瞬間，前方 arc 度扇形、range 格內的溫特和哨兵／嚮導全部受傷（隔牆的不算）。
const sweepReach = e => e.sweep ? e.sweep.range * CELL : 0;
function sweepAttack(e, target, dt) {
  e.sweepCd = (e.sweepCd || 0) - dt;
  if (target) monsterSwingCue(e, e.sweepCd, target.x, target.y);
  if (e.sweepCd > 0 || !target || target.hp <= 0) return;
  e.sweepCd = 1;
  const R = sweepReach(e) + 8, half = e.sweep.arc / 2 * Math.PI / 180;
  const aim = Math.atan2(target.y - e.y, target.x - e.x);
  const inArc = o => {
    if (!sameFloor(e, o)) return false;   // 不同樓層（陸橋上／下）的掃不到
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (o !== target && (d > R || !hasLineOfSight(e.x, e.y, o.x, o.y))) return false;
    let da = Math.abs(Math.atan2(o.y - e.y, o.x - e.x) - aim); if (da > Math.PI) da = 2 * Math.PI - da;
    return o === target || da <= half || d < 18;   // 貼在身上的也打得到
  };
  const p = G.player;
  if (p && p.hp > 0 && inArc(p)) { e.playerTouchCd = 0; enemyAttackPlayer(e, 0); }
  for (const t of G.towers) {
    if (t.hp <= 0 || !inArc(t) || (t !== target && !enemyNoticesSentry(e, t))) continue;   // 沒惹牠的阿瓦倫不會被順便打到
    e.atkCd = 0; enemyAttackSentry(e, t, 0);
  }
  e.atkCd = e.playerTouchCd = e.eliteSlow || 1;   // 一般攻擊的冷卻也重設（菁英體比較久，js/elite-mob.js），不會同一下打兩次
}
// 柯林的被動「劍舞架勢」（data/characters.js 的 combat.parry）：怪物打柯林有 self 的機率打空；
// 溫特在他 guardRange 格內時，怪物打溫特有 guard 的機率打空（柯林暴走時不保護溫特）
function parryMiss(target, isPlayer) {
  for (const t of G.towers) {
    const p = TYPES[t.type] && TYPES[t.type].parry; if (!p || t.hp <= 0) continue;
    const chance = isPlayer ? (!t.berserk && Math.hypot(t.x - target.x, t.y - target.y) <= p.guardRange * CELL ? p.guard : 0) : (t === target ? p.self : 0);
    if (chance > 0 && Math.random() < chance) { flashDmg('MISS', target.x, target.y - 30, '#c6d1dd'); return true; }
  }
  return false;
}
function enemyAttackSentry(e, target, dt) {
  if (target && !sameFloor(e, target)) return;   // 保險：不同樓層（陸橋上／下）的都打不到隊員
  e.atkCd = (e.atkCd || 0) - dt;
  if (target) monsterSwingCue(e, e.atkCd, target.x, target.y);
  if (e.atkCd > 0 || !target || target.hp <= 0) return;
  e.atkCd = e.eliteSlow || 1;   // 1 秒打一下；菁英體比較慢（js/elite-mob.js）
  monsterSwingHit(e, target.x, target.y);
  if (parryMiss(target, false)) return;   // 柯林的劍舞架勢：打空
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(target)) return;   // 剛被打過：短暫無敵（js/combat-feel.js）
  const defense = sentryDefense(target);
  const damage = (e.sentryDamage ?? 14) * (1 - defense);
  target.hp = Math.max(0, target.hp - damage);
  target.hitT = Math.max(target.hitT || 0, .2);   // 受擊閃紅
  // 擊退：被怪物往外推約 0.6 格（撞牆就不推）
  const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy) || 1;
  const nx = target.x + dx / d * CELL * 0.6, ny = target.y + dy / d * CELL * 0.6;
  const [cc, cr] = cellAt(nx, ny);
  if (typeof sentryCellWalkable === 'function' && sentryCellWalkable(cc, cr)) { target.x = nx; target.y = ny; target.navPath = null; target.navGoal = null; }
  flash('-' + Math.round(damage), target.x, target.y - 30, '#ff8f8f');
  if (target.hp <= 0) { target.target = null; sentryStatus(target, '失去戰鬥能力', '#ff5b6e', true, '被' + monsterNameOf(e) + '攻擊'); }
}
function enemyAttackPlayer(e, dt) {
  const p = G.player;
  if (!p || p.hp <= 0) return;
  if (p.rkHeld) return;   // 被老鼠王的手抓著（js/rat-king.js）：其他怪物打不到
  if (!sameFloor(e, p)) return;   // 保險：不管哪一種攻擊，不同樓層（陸橋上／下）的都打不到溫特
  monsterSwingCue(e, e.playerTouchCd || 0, p.x, p.y);
  if ((e.playerTouchCd || 0) > 0) return;
  e.playerTouchCd = e.eliteSlow || 1;   // 1 秒打一下；菁英體比較慢（js/elite-mob.js）
  monsterSwingHit(e, p.x, p.y);
  if (parryMiss(p, true)) return;   // 溫特在柯林身邊：有機會打空
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(p)) return;   // 剛被打過：短暫無敵（js/combat-feel.js）
  const damage = (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(e.playerDamage ?? 12) : e.playerDamage ?? 12);   // 防護背心減傷（js/equipment.js）
  p.hp = Math.max(0, p.hp - damage);
  p.hitT = .45; p.underAttackT = 5; p.lastAttacker = e;
  for (const sentry of G.towers) if (sentry.type === 'red' && sentry.hp > 0 && !sentry.berserk) {
    sentry.cd = Math.min(sentry.cd, .1);
    sentry.navPath = null; sentry.navGoal = null; sentry.navTimer = 0;
  }
  G.damageVignetteT = .45; G.cameraShakeT = .2;
  // 沿史萊姆撞擊方向將玩家推開；若後方是牆或建築，就逐步縮短擊退距離。
  const dx = p.x - e.x, dy = p.y - e.y, distance = Math.hypot(dx, dy) || 1;
  for (let push = 18; push >= 2; push -= 2) {
    const nx = p.x + dx / distance * push, ny = p.y + dy / distance * push;
    if (!playerBlocked(nx, ny)) { p.x = nx; p.y = ny; break; }
    if (!playerBlocked(nx, p.y)) { p.x = nx; break; }
    if (!playerBlocked(p.x, ny)) { p.y = ny; break; }
  }
  flashDmg('-' + damage, p.x, p.y - 46, '#ff6b6b'); addShake(4);   // 玩家被打：彈出傷害＋震動
  playPlayerHit(1, true);   // 溫特被怪物打中：slime-hit＋hit
  if (p.hp <= 0 && !G.over) {
    flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e');
    lose('player', '被' + monsterNameOf(e) + '攻擊');
  }
}
// 史萊姆撲擊：目標（玩家、哨兵或嚮導）在 3 格內就蓄力，朝「蓄力開始當下」目標的位置飛撲。
// 地上會出現落點警示，看到就能閃開；落地時落點附近的玩家、哨兵、嚮導都會受傷。
function trySlimePounce(e, target, distance) {
  if (e.type !== 'slime' || e.variant === 'spitter' || !target || distance > SLIME_POUNCE.range || distance <= 40) return false;   // 吐酸型改用遠程吐酸，不撲擊
  if ((e.playerPounceCd || 0) > 0 || (e.playerPounceT || 0) > 0 || e.slimeClock / SLIME_JUMP.total < SLIME_JUMP.airRatio) return false;
  if (!hasLineOfSight(e.x, e.y, target.x, target.y)) return false;   // 隔著牆不會撲
  const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy) || 1;
  const reach = Math.max(0, Math.min(d, SLIME_POUNCE.maxLeap) - 14);   // 落在目標面前一點，擊退才有方向
  e.playerWindupT = SLIME_POUNCE.windup;
  e.playerPounceCd = SLIME_POUNCE.cooldown;
  e.playerPounceGoal = { x: e.x + dx / d * reach, y: e.y + dy / d * reach };
  e.slimeLift = 0; e.slimeScaleX = 1.18; e.slimeScaleY = .76;
  return true;
}
function enemyPursuePlayer(e, playerDistance, moveDt, dt) {
  if (!G.player || G.player.hp <= 0 || !sameFloor(e, G.player) || playerDistance > ENEMY_SENSE_RANGE * (typeof fogSenseMul === 'function' ? fogSenseMul(e, G.player) : 1)) return false;   // 霧裡看不遠（js/fog.js）
  if (e.sweep ? playerDistance <= sweepReach(e) : playerDistance <= 30) { e.sweep ? sweepAttack(e, G.player, dt) : enemyAttackPlayer(e, dt); return true; }
  if (trySlimePounce(e, G.player, playerDistance)) return true;
  const [gc, gr] = cellAt(G.player.x, G.player.y);
  const nav = enemyNavigate(e, gc, gr, moveDt, 'player:' + gc + ',' + gr, true);
  if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
  return true;
}
// ---- 被哨兵打中會拉仇恨 ----
// 被哨兵／嚮導攻擊後，SENTRY_AGGRO_TIME 秒內會優先追打那位攻擊者（連探照燈都先不管）。
// 優先順序：嘲諷中的哨兵 ＞ 溫特開槍的仇恨 ＞ 打自己的哨兵 ＞ 探照燈 ＞ 最近的哨兵…
const SENTRY_AGGRO_TIME = 5;
// 「不主動吸引仇恨」的哨兵（阿瓦倫，資料裡的 noAggro）：怪物平常當作沒看到他，
// 只有被他打中、正在記仇（sentryAggro）的那一隻才會攻擊他。
function enemyNoticesSentry(e, t) {
  if (t && !sameFloor(e, t)) return false;   // 不同樓層（陸橋上／下）：打不到、也不追（js/pathfinding.js）
  if (t && (t.eatenBy || t.rkHeld)) return false;   // rkHeld：被老鼠王的手抓住（js/rat-king.js）   // 被虱目魚小子吃掉、卡在魚嘴裡（js/milkfish-kid.js）
  if (t && (t.grabbed || t.grabFall)) return false;   // 被溫特抓起來（js/grab.js）：怪物不理他
  if (t && t.vineCap) return false;   // 被藤蔓吊走（js/vines.js）：怪物不理他
  if (!TYPES[t.type] || !TYPES[t.type].noAggro) return true;
  return e.sentryAggro === t && e.sentryAggroT > 0;
}
// 怪物「要不要去找這個人（溫特或隊員）打」：各種怪物挑目標都問這裡。
// 平常就是同一層樓、看得到的人；最終關卡「優先衝營地」的怪物不理遠處的人（js/final-stage.js 的 campRushIgnores）
function enemySeeks(e, a) {
  if (!a || !(a === G.player ? sameFloor(e, a) : enemyNoticesSentry(e, a))) return false;
  return !(e.campRush && campRushIgnores(e, a));
}
function aggroOnSentry(e, t) {
  if (!e || !t || e.dead || !G.enemies.includes(e) || !G.towers.includes(t)) return;
  e.sentryAggro = t; e.sentryAggroT = SENTRY_AGGRO_TIME;
  if (typeof battleMarkHit === 'function') battleMarkHit(e, t.type);   // 隊員打中：戰績記在這位隊員（js/tpad-battle-log.js）
}
// 追擊並攻擊指定的哨兵：貼身就打、3 格內撲擊，否則尋路靠近（路上被建築擋住就先拆）
function enemyChaseSentry(e, target, distance, moveDt, dt) {
  if (e.sweep ? distance <= sweepReach(e) : distance <= 22) { e.sweep ? sweepAttack(e, target, dt) : enemyAttackSentry(e, target, dt); return; }
  if (trySlimePounce(e, target, distance)) return;   // 3 格內：蓄力撲向哨兵／嚮導
  const [gc, gr] = cellAt(target.x, target.y);
  const nav = enemyNavigate(e, gc, gr, moveDt, 'sentry:' + target.type + ':' + gc + ',' + gr, true);
  if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
}
// 怪物眼中的擋路建築：異質礦（js/ore.js）不算，怪物直接穿過去、也不會去打它（哨兵和溫特照樣被礦擋住）
function enemyBarrierAt(c, r) {
  const o = barrierAt(c, r);
  return o && !o.ore ? o : null;
}
// ---- 怪物的身體：走路時不只看中心一個點，身體四個角也不能撞到牆（跟溫特、隊員一樣），身體才不會一半卡進牆裡 ----
// 半徑＝怪物圖寬（drawWidth×sizeMul）的 k 倍，最小 min、最大 max（一格寬的走道 40 像素，16 還走得過去）
// enabled：false＝回到舊的只看中心點
const ENEMY_BODY = { enabled: true, k: .28, min: 6, max: 16 };
function enemyBodyR(e) {
  if (!ENEMY_BODY.enabled || !e || e.behavior === 'moth') return 0;   // 會飛的人面蝶不撞牆
  const w = (e.drawWidth || 42) * (e.sizeMul || 1);
  return Math.max(ENEMY_BODY.min, Math.min(ENEMY_BODY.max, Math.round(w * ENEMY_BODY.k)));
}
function enemyBlocked(x, y, actor = null) {
  const [c, r] = cellAt(x, y);
  if (!inGrid(c, r) || enemyWallPoint(x, y) || !!gridBlockAtPoint(x, y, enemyBarrierAt) ||   // 建築：微調過位置的照微調後的範圍（js/build.js）
      (typeof hangiCapAt === 'function' && hangiCapAt(c, r))) return true;   // 牆吃像素微調（js/pathfinding.js）；順順宮帽也擋路（js/hangi-bao.js）
  if (edgeWallBlocksPoint(x, y)) return true;   // 邊緣碰撞（薄牆，js/pathfinding.js）
  if (actor && typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(actor, c, r)) return true;   // 大型怪物：停著的捷運車廂當成牆（js/mrt-train.js）
  const br = actor ? enemyBodyR(actor) : 0;   // 只有怪物自己在走路時才看身體；找落點、子彈這類只看一個點
  if (br) for (const [sx, sy] of [[-br, -br], [br, -br], [-br, br], [br, br]]) if (enemyWallPoint(x + sx, y + sy) || edgeWallBlocksPoint(x + sx, y + sy)) return true;
  if (typeof deepWaterBlocksCell === 'function' && !(actor && (actor.behavior === 'moth' || (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(actor.x, actor.y)))) && deepWaterBlocksCell(c, r)) return true;   // 深水區：地面怪物進不去，會飛的人面蝶照樣飛（js/swim-ring.js）
  if (typeof escalatorSideBlocks === 'function' && !(actor && actor.behavior === 'moth') && escalatorSideBlocks(x, y + ESCALATOR.enemyFootDy)) return true;   // 側面手扶梯的扶手、外殼（js/escalators.js）
  // 所有怪物（會飛的人面蝶除外）：不走手扶梯，也離它 ESCALATOR.monsterGap 格遠；已經在裡面的可以走出來（js/escalators.js 的 escalatorNoMonsterCell）
  if (actor && actor.behavior !== 'moth' && typeof escalatorNoMonsterCell === 'function' && escalatorNoMonsterCell(c, r) && !escalatorNoMonsterCell(...cellAt(actor.x, actor.y))) return true;
  // 大型怪物（葫蘆猴、菁英體、BOSS…）：側面、正面的手扶梯都不能踩上去（已經站在上面的可以走下來，js/escalators.js 的 escalatorBigBody）
  if (actor && actor.wide && typeof escalatorBigBody === 'function' && escalatorBigBody(x, y + ESCALATOR.enemyFootDy) && !escalatorBigBody(actor.x, actor.y + ESCALATOR.enemyFootDy)) return true;
  return !!(actor && actor.wide && !enemyWideAt(c, r) && enemyWideAt(...cellAt(actor.x, actor.y)));   // 大體型：從寬的地方擠不進一格的窄道（已經在窄道裡就可以走出來）
}
// ---- 大體型（怪物編輯器的「大體型」、巨型史萊姆）：只有一格寬的通道（門口、窄走廊）擠不過去 ----
// 能走的格子＝空地，而且旁邊湊得出一塊 2×2 的空地。建築算空地（可以拆掉），牆、順順宮帽不算。
function enemyWideOpen(c, r) { return inGrid(c, r) && !enemyWallCell(c, r) && !(typeof hangiCapAt === 'function' && hangiCapAt(c, r)) && !(typeof escalatorBigBlockedCell === 'function' && escalatorBigBlockedCell(c, r)); }   // 手扶梯（側面、正面）的格子：大型怪物不走（js/escalators.js）
function enemyWideAt(c, r) {
  if (!enemyWideOpen(c, r)) return false;
  for (const [dc, dr] of [[-1, -1], [0, -1], [-1, 0], [0, 0]])
    if (enemyWideOpen(c + dc, r + dr) && enemyWideOpen(c + dc + 1, r + dr) && enemyWideOpen(c + dc, r + dr + 1) && enemyWideOpen(c + dc + 1, r + dr + 1)) return true;
  return false;
}
// 身體（enemyBodyR 的方塊）站在格子正中間時，四個角離格子邊不到薄牆的厚度：格子邊上有薄牆就會撞到（大隻的怪物才會這樣）
const enemyBodyTouchesEdges = e => !!e && enemyBodyR(e) + (typeof EDGE_WALL !== 'undefined' ? EDGE_WALL.half : 0) >= CELL / 2;
// 這一格的上下左右四條邊，有沒有任何一條是薄牆（地圖編輯器的「📏 邊緣碰撞」、停著的列車）
function cellHasEdgeWall(c, r) {
  return typeof edgeBetween === 'function' && (edgeBetween(c, r, c, r - 1) || edgeBetween(c, r, c, r + 1) || edgeBetween(c, r, c - 1, r) || edgeBetween(c, r, c + 1, r));
}
// 大體型的路線：走得到目標就走過去，走不到（目標躲在窄道裡）就走到離目標最近、走得到的那一格，被擋在門口。
// 剛好卡在窄格裡（例如生在窄道）時，可以先走窄格出去，進到寬的地方之後就不再走窄格。
// canBreakBuildings＝false 時繞過建築；回傳 { path, reached }
function wideEnemyRoute(e, goalC, goalR, canBreakBuildings = true, maxSteps = Infinity) {
  // 這次找路裡，每一格「是不是空地」「夠不夠寬」都只算一次記起來。
  // 不記的話，同一格會被旁邊的格子重複問幾十次；目標走不到時要把整張地圖搜完，一次要幾十毫秒，好幾隻大體型怪一起找就會卡。
  const openMemo = new Map(), wideMemo = new Map();
  const bodyTight = enemyBodyTouchesEdges(e);   // 身體大到站在格子中間就會碰到格子邊上的薄牆（例如月台邊）
  const isOpen = (c, r) => { const k = c + ',' + r; let v = openMemo.get(k); if (v === undefined) { v = enemyWideOpen(c, r) && !(typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(e, c, r)) && !(bodyTight && cellHasEdgeWall(c, r)); openMemo.set(k, v); } return v; };   // 大型怪物：停著的捷運車廂不能走；格子邊上有薄牆的格子也不走（身體會卡在薄牆上，以前虱目魚王會沿著月台邊走、一直撞在月台邊不動）
  const isWide = (c, r) => {   // 跟 enemyWideAt 一樣的判斷，只是用記起來的結果
    const k = c + ',' + r; let v = wideMemo.get(k);
    if (v !== undefined) return v;
    v = false;
    if (isOpen(c, r)) for (const [dc, dr] of [[-1, -1], [0, -1], [-1, 0], [0, 0]])
      if (isOpen(c + dc, r + dr) && isOpen(c + dc + 1, r + dr) && isOpen(c + dc, r + dr + 1) && isOpen(c + dc + 1, r + dr + 1)) { v = true; break; }
    wideMemo.set(k, v); return v;
  };
  const [sc, sr] = cellAt(e.x, e.y), startKey = sc + ',' + sr;
  const came = new Map([[startKey, null]]), queue = [[sc, sr, 0, !isWide(sc, sr)]];
  let best = [sc, sr], bestD = Math.hypot(goalC - sc, goalR - sr), reached = sc === goalC && sr === goalR;
  for (let qi = 0; qi < queue.length && !reached; qi++) {
    const [c, r, steps, narrow] = queue[qi];
    if (steps >= maxSteps) continue;
    for (const [dc, dr] of ENEMY_NEIGHBORS) {
      const nc = c + dc, nr = r + dr, key = nc + ',' + nr;
      if (came.has(key) || edgeBetween(c, r, nc, nr)) continue;   // 兩格中間有薄牆：繞路
      const wide = isWide(nc, nr);
      if (!wide && !(narrow && isOpen(nc, nr))) continue;
      if (!canBreakBuildings && enemyBarrierAt(nc, nr)) continue;
      came.set(key, [c, r]); queue.push([nc, nr, steps + 1, narrow && !wide]);
      if (nc === goalC && nr === goalR) { best = [nc, nr]; reached = true; break; }
      const d = Math.hypot(goalC - nc, goalR - nr);
      if (d < bestD - .01) { bestD = d; best = [nc, nr]; }
    }
  }
  const path = [];
  for (let cur = best; cur && (cur[0] !== sc || cur[1] !== sr); cur = came.get(cur[0] + ',' + cur[1])) path.push(cur);
  return { path: path.reverse(), reached };
}
function resetEnemyNavigation(e) {
  e.hasTarget = false; e.baseTarget = null;
  e.aiPath = null; e.aiGoal = null; e.aiRouteKey = null; e.aiRouteTimer = 0;
  e.wanderCell = null; e.seekStep = null;   // 往基地走的下一步（enemySeekBase）：門開關、建築變了要重算（每格站得下的位置 seekStandPoint 是共用的，門那幾格本來就不記）
}
// 擊退與衝撞要逐小步檢查，避免一次跨進基地、牆壁或建築的阻擋格。
function displaceEnemy(e, dx, dy, distance, resetRoute = true) { return onFloorDo(e, () => displaceEnemyNow(e, dx, dy, distance, resetRoute)); }   // 照被推的怪物那一層（js/pathfinding.js）
function displaceEnemyNow(e, dx, dy, distance, resetRoute) {
  const length = Math.hypot(dx, dy);
  if (!length || distance <= 0) return false;
  const steps = Math.max(1, Math.ceil(distance / 4));
  const sx = dx / length * distance / steps, sy = dy / length * distance / steps;
  let moved = false;
  for (let i = 0; i < steps; i++) {
    const nx = e.x + sx, ny = e.y + sy;
    if (!enemyBlocked(nx, ny, e)) { e.x = nx; e.y = ny; moved = true; continue; }
    if (!enemyBlocked(nx, e.y, e)) { e.x = nx; moved = true; continue; }
    if (!enemyBlocked(e.x, ny, e)) { e.y = ny; moved = true; continue; }
    break;
  }
  if (moved) {
    if (resetRoute) resetEnemyNavigation(e);
    else { e.hasTarget = false; e.baseTarget = null; }
  }
  return moved;
}
function moveEnemyToward(e, target, dt) {
  const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy) || 1;
  const step = e.speed * dt * (typeof slowFactorAt === 'function' ? slowFactorAt(e.x, e.y, 'enemy', e) : 1);   // 走在鐵絲網上、黏膠裡變慢
  const moved = displaceEnemy(e, dx, dy, Math.min(step, d), false);
  if (moved && e.undying && typeof sfxAt === 'function') {
    e.lifeStepT = (e.lifeStepT || 0) - dt;
    if (e.lifeStepT <= 0) { e.lifeStepT = .78; sfxAt('lifeformWalk', e.x, e.y, .9, 'lifeform-walk'); }   // 錄音本身很小聲：原本 .38 會被背景白噪音蓋掉
  }
  return moved;
}

// ---- 混亂：不理溫特和隊員，去打最近的其他怪物（混亂彈 js/special-guns.js、會混亂的隊員 data/characters.js 的 confuse）----
// 被混亂的怪物打到的那隻會「回手」：brawlT 秒內專打牠（brawlWith），所以兩隻會互打。
// 回傳 true＝這一幀由這裡處理完了；false＝照平常的行為（版權老鼠有自己的混亂處理、暈眩中）
const CONFUSE_AI = { reach: 30, cd: 1, sense: 10 };   // 貼多近才打得到（px）、多久打一下（秒）、找幾格內的怪物
function stepConfusedEnemy(e, dt) {
  if (e.behavior === 'burrow') return false;   // 版權老鼠：js/burrowing-mouse.js 自己處理
  if (e.brawlT > 0) { e.brawlT -= dt; if (!e.brawlWith || e.brawlWith.dead || e.brawlWith.hp <= 0) e.brawlT = 0; }
  if (!(e.confuseT > 0) && !(e.brawlT > 0)) return false;
  if (e.stunT > 0) { e.moving = false; return true; }   // 暈著、睡著：不動
  const alive = o => o && o !== e && !o.dead && o.hp > 0 && !o.dummy && !(typeof burrowUnderground === 'function' && burrowUnderground(o));
  let foe = e.brawlT > 0 && alive(e.brawlWith) ? e.brawlWith : null;
  if (!foe && e.confuseT > 0) {
    let best = CONFUSE_AI.sense * CELL;
    for (const o of G.enemies) { if (!alive(o)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < best) { best = d; foe = o; } }
  }
  if (!foe) { e.moving = false; return e.confuseT > 0; }   // 附近沒有別的怪物：混亂中就原地發呆（不攻擊人）
  const d = Math.hypot(foe.x - e.x, foe.y - e.y);
  const moveDt = e.behavior === 'clownfish' && typeof updateClownfishHop === 'function' ? updateClownfishHop(e, dt) : e.frames ? dt : updateSlimeJump(e, dt);
  if (d > CONFUSE_AI.reach) {
    if (e.behavior === 'moth' || hasLineOfSight(e.x, e.y, foe.x, foe.y)) moveEnemyToward(e, foe, moveDt);
    else { const [gc, gr] = cellAt(foe.x, foe.y), nav = enemyNavigate(e, gc, gr, moveDt, 'brawl:' + gc + ',' + gr, false); if (nav.blocker) e.moving = false; }
    e.dir = foe.x < e.x ? 'left' : 'right';
    return true;
  }
  e.moving = false;
  e.confuseCd = (e.confuseCd || 0) - dt;
  monsterSwingCue(e, e.confuseCd, foe.x, foe.y);
  if (e.confuseCd > 0) return true;
  e.confuseCd = CONFUSE_AI.cd;
  monsterSwingHit(e, foe.x, foe.y);
  const dmg = Math.max(10, e.sentryDamage || e.playerDamage || 0);   // 平常不近戰的怪物（傷害 0）：混亂時至少打 10
  foe.hp -= dmg; foe.hitT = Math.max(foe.hitT || 0, .14); foe.hitColor = '#c98bff';
  flashDmg('-' + Math.round(dmg), foe.x, foe.y - 26, '#d6a0ff');
  if (typeof sfxMonsterHit === 'function') sfxMonsterHit(foe, .4, 'monster');
  if (!(foe.confuseT > 0) && foe.hp > 0 && !(typeof confuseImmune === 'function' && confuseImmune(foe))) { foe.brawlWith = e; foe.brawlT = ((typeof BULLETS !== 'undefined' && BULLETS.confuse && BULLETS.confuse.brawl) || 3) * (typeof BULLET_FOE_MUL !== 'undefined' ? BULLET_FOE_MUL : 1); }   // 被打的回手（不會混亂的 BOSS 不回手，照自己的行為打人）
  return true;
}

// ---- 異質體行為：18 格感知、尋路與黑暗遊蕩 ----
const ENEMY_SENSE_RANGE = 18 * CELL;
const ENEMY_NEIGHBORS = [[0, -1], [-1, 0], [1, 0], [0, 1]];
// ---- 逃跑地點（魚頭君、金蕉王、太近時往後退的遠程怪共用）----
// 從現在的位置沿著走得到的格子往外找（繞過牆和建築），挑離威脅最遠的一格；路程越遠、死路（只有一個出口）都扣分。
// 不直接往「威脅的反方向」跑：被逼進牆角時反方向就是牆，會一直貼著牆角原地踏步
function enemyFleeCell(e, threats, minSteps = 3, maxSteps = 8) {
  const open = (c, r) => inGrid(c, r) && !enemyWallCell(c, r) && !enemyBarrierAt(c, r) && !(typeof hangiCapAt === 'function' && hangiCapAt(c, r)) && (!e.wide || enemyWideAt(c, r)) && !(typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(e, c, r));
  const [ec, er] = cellAt(e.x, e.y), seen = new Set([ec + ',' + er]), queue = [[ec, er, 0]];
  let best = null, bestScore = -Infinity;
  for (let qi = 0; qi < queue.length; qi++) {
    const [c, r, steps] = queue[qi];
    if (steps >= minSteps) {
      const [x, y] = center(c, r), exits = ENEMY_NEIGHBORS.filter(([dc, dr]) => open(c + dc, r + dr)).length;
      const score = Math.min(...threats.map(t => Math.hypot(t.x - x, t.y - y))) - steps * 2 - (exits <= 1 ? CELL : 0);
      if (score > bestScore) { bestScore = score; best = [c, r]; }
    }
    if (steps >= maxSteps) continue;
    for (const [dc, dr] of ENEMY_NEIGHBORS) {
      const nc = c + dc, nr = r + dr, key = nc + ',' + nr;
      if (seen.has(key) || !open(nc, nr) || edgeBetween(c, r, nc, nr)) continue;
      seen.add(key); queue.push([nc, nr, steps + 1]);
    }
  }
  return best;
}
// 往逃跑地點跑（繞過建築，不停下來拆）；每 re 秒重找一次，到了也馬上重找。回傳 true＝這幀有動
function enemyFleeStep(e, threats, dt, speedMul, re = .6) {
  const s = e.fleeNav || (e.fleeNav = { t: 0, cell: null });
  s.t -= dt;
  if (!s.cell || s.t <= 0) { s.cell = threats.length ? enemyFleeCell(e, threats) : null; s.t = re; }
  if (!s.cell) return false;
  const [c, r] = s.cell, x0 = e.x, y0 = e.y;
  if (enemyNavigate(e, c, r, dt * speedMul, 'flee:' + c + ',' + r, false).reached) s.t = 0;
  return e.x !== x0 || e.y !== y0;
}
// 遠程怪太近時往後退：正後方退得動就直接退；退不動（背後是牆、卡在牆角）就改找逃跑地點繞出去，繞到了再恢復直接退
function enemyBackOff(e, from, dt, speedMul) {
  if (e.fleeNav && e.fleeNav.cell && e.fleeNav.t > 0) { enemyFleeStep(e, [from], dt, speedMul); return; }
  const x0 = e.x, y0 = e.y;
  moveEnemyToward(e, { x: e.x - (from.x - e.x), y: e.y - (from.y - e.y) }, dt * speedMul);
  if (Math.hypot(e.x - x0, e.y - y0) >= e.speed * dt * speedMul * .4) return;
  if (e.fleeNav) e.fleeNav.cell = null;
  enemyFleeStep(e, [from], dt, speedMul);
}
function enemyObstacleDistance(e, o) {
  let best = Infinity;
  for (const [dc, dr] of obstacleSolidCells(o)) {
    const [x, y] = center(o.c + dc, o.r + dr);
    best = Math.min(best, Math.hypot(x - e.x, y - e.y));
  }
  return best;
}
function closestObstacleCell(e, o) {
  let best = [o.c, o.r], bestD = Infinity;
  for (const [dc, dr] of obstacleSolidCells(o)) {
    const c = o.c + dc, r = o.r + dr, [x, y] = center(c, r);
    const d = Math.hypot(x - e.x, y - e.y);
    if (d < bestD) { best = [c, r]; bestD = d; }
  }
  return best;
}
const ENEMY_ROUTE_FAIL_WAIT = 2;   // 找不到路之後，隔幾秒才再找一次（同一個目標）
const ENEMY_ROUTE_FAIL_JITTER = 1.5;   // 再加 0～這麼多秒的隨機：很多隻同時找不到路時（例如核心醒來，全地圖的怪物一起衝回核心），
                                       // 不要每次都擠在同一幀一起重找，畫面會頓一下（F307 出過）
// 每一幀「怪物找路」最多花幾毫秒：超過了，還沒輪到的怪物下一幀再找（原本有路的先照舊路走）。
// 核心醒來、開關門、蓋建築時，全部怪物會在同一幀一起重新找路，一次算完會頓一下；分到接下來幾幀就不會。
const ENEMY_ROUTE_BUDGET_MS = 6;
let enemyRouteBudget = { frame: null, spent: 0 };
function buildEnemyRoute(e, goalC, goalR, canBreakBuildings) {
  const [startC, startR] = cellAt(e.x, e.y);
  if (!inGrid(goalC, goalR) || enemyWallCell(goalC, goalR)) return null;
  const startKey = startC + ',' + startR, goalKey = goalC + ',' + goalR;
  const queue = [[startC, startR]], cameFrom = new Map([[startKey, null]]);
  const wallMemo = new Map(), wall = (c, r, key) => { let v = wallMemo.get(key); if (v === undefined) { v = enemyWallCell(c, r) || (typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(e, c, r)); wallMemo.set(key, v); } return v; };   // 這次找路裡，每一格是不是牆只算一次（同一格會被旁邊四格問）
  for (let qi = 0; qi < queue.length; qi++) {
    const [c, r] = queue[qi];
    if (c === goalC && r === goalR) break;
    for (const [dc, dr] of ENEMY_NEIGHBORS) {
      const nc = c + dc, nr = r + dr, key = nc + ',' + nr;
      if (cameFrom.has(key) || !inGrid(nc, nr) || wall(nc, nr, key) || edgeBetween(c, r, nc, nr)) continue;   // edgeBetween：兩格中間有薄牆就繞路
      if (enemyBarrierAt(nc, nr) && !canBreakBuildings) continue;
      if (typeof hangiCapAt === 'function' && hangiCapAt(nc, nr)) continue;   // 繞過順順宮帽
      cameFrom.set(key, [c, r]); queue.push([nc, nr]);
    }
  }
  if (!cameFrom.has(goalKey)) return null;
  const path = [];
  for (let cur = [goalC, goalR]; cur && (cur[0] !== startC || cur[1] !== startR); ) {
    path.push(cur); cur = cameFrom.get(cur[0] + ',' + cur[1]);
  }
  path.reverse();
  return path;
}
// canBreakBuildings：true＝可以直接打穿建築走過去；'detour'＝先找繞得過去的路，真的過不去才打穿（鳥頭人，js/bird-head.js）
function enemyNavigate(e, goalC, goalR, moveDt, routeKey, canBreakBuildings) {
  e.aiRouteTimer = (e.aiRouteTimer || 0) - moveDt;
  const goal = goalC + ',' + goalR;
  // 剛剛才找過、同一個目標走不到：等 aiRouteTimer 到了再找，不要每一幀都重找
  // （大體型走不到時會先走到離目標最近的地方，走完那段路後一樣要等，不然會停在門口每一幀都重找）
  const failedHere = (!e.aiPath || !e.aiPath.length) && e.aiRouteFailed && e.aiRouteKey === routeKey && e.aiGoal === goal;
  const needRoute = e.aiRouteKey !== routeKey || e.aiGoal !== goal || e.aiRouteTimer <= 0 || (!failedHere && (!e.aiPath || !e.aiPath.length));
  // 這一幀找路的時間用完了：先不找。手上還有路就照舊路走，沒有就原地等一幀（下一幀一定輪得到）
  // 這一幀的記號：last＝畫面這一幀的時間（js/game.js 的 frame 每幀更新）、G.navClock＝遊戲時間（每次 update 都會加）。
  // 兩個一起看：BOSS 出場演出時 update 不跑但畫面照跑；自動測試一直呼叫 update 時畫面不跑——兩種情況都會換新的一幀
  const frameId = (typeof last !== 'undefined' ? last : 0) + ':' + ((G && G.navClock) || 0);
  if (enemyRouteBudget.frame !== frameId) enemyRouteBudget = { frame: frameId, spent: 0 };
  if (needRoute && enemyRouteBudget.spent >= ENEMY_ROUTE_BUDGET_MS && !(e.aiPath && e.aiPath.length)) return {};
  if (needRoute && enemyRouteBudget.spent < ENEMY_ROUTE_BUDGET_MS) {
    const routeT0 = performance.now();
    let reached = true;
    if (e.wide) {   // 大體型：只走寬的路，過不去就停在離目標最近的地方
      const around = canBreakBuildings === 'detour' ? wideEnemyRoute(e, goalC, goalR, false) : null;
      const route = around && around.reached ? around : wideEnemyRoute(e, goalC, goalR, !!canBreakBuildings);
      e.aiPath = route.path; reached = route.reached;
    } else e.aiPath = (canBreakBuildings === 'detour' && buildEnemyRoute(e, goalC, goalR, false)) || buildEnemyRoute(e, goalC, goalR, !!canBreakBuildings);
    e.aiRouteKey = routeKey; e.aiGoal = goal; e.aiRouteTimer = .65 + Math.random() * .35;
    // 走不到（例如目標在深水區裡、大體型被窄門擋住）：找一次要把整張地圖搜完，很花時間，晚一點再找（ENEMY_ROUTE_FAIL_WAIT 秒）
    e.aiRouteFailed = !e.aiPath || !reached;
    if (e.aiRouteFailed) e.aiRouteTimer = ENEMY_ROUTE_FAIL_WAIT + Math.random() * ENEMY_ROUTE_FAIL_JITTER;
    enemyRouteBudget.spent += performance.now() - routeT0;
  }
  if (!e.aiPath || !e.aiPath.length) return { reached: true };
  const [nc, nr] = e.aiPath[0], blocker = enemyBarrierAt(nc, nr);
  if (blocker) return { blocker };
  const [tx, ty] = cellStandPoint(nc, nr), d = Math.hypot(tx - e.x, ty - e.y);   // 沒對齊格子的門洞：走門洞正中線（js/pathfinding.js）
  if (d <= Math.max(2, e.speed * moveDt)) {
    e.x = tx; e.y = ty; e.aiPath.shift();
    return { reached: !e.aiPath.length };
  }
  moveEnemyToward(e, { x: tx, y: ty }, moveDt);
  return {};
}
// ---- 這張地圖有幾成怪物會「沒目標時去打基地」（地圖編輯器「👾 去打基地的怪物比例」，存在 MAP.seekBaseChance）----
// 0＝都不會（照原本在暗處遊蕩）、100＝全部都會。舊的地圖資料只有打勾 seekBase:true，當成 100。
function mapSeekBaseChance() {
  if (typeof MAP === 'undefined' || !MAP) return 0;
  const p = Number(MAP.seekBaseChance);
  if (Number.isFinite(p)) return Math.max(0, Math.min(100, p));
  return MAP.seekBase ? 100 : 0;
}
// 這張地圖會不會有怪物去打基地（有比例、或開了定時突襲）：算路線時關著的手動門要當成走得過去（js/pathfinding.js）
function mapSeekBaseOn() { return mapSeekBaseChance() > 0 || (typeof campRaidEvery === 'function' && campRaidEvery() > 0); }
// 這隻怪物沒目標時會不會去打基地：被定時突襲派去的一定會；其他的每隻第一次問時照比例抽一次，抽到就一直是
function enemyWantsBase(e) {
  if (!e) return false;
  if (e.raider) return true;   // 定時突襲（js/camp-raid.js）
  const p = mapSeekBaseChance();
  if (p >= 100) return true;
  if (p <= 0) return false;
  if (G.bossFightNow) return false;   // 打 BOSS 的時候，閒晃的怪物先不去打營地（js/camp-raid.js 的 campRaidBossFight）
  if (e.seekBaseRoll === undefined) e.seekBaseRoll = Math.random() * 100 < p;
  return e.seekBaseRoll;
}
// ---- 往基地走（地圖設定 MAP.seekBaseChance、定時突襲）----
// 流場（js/pathfinding.js 的 computeFlow）告訴怪物「每一格離基地幾步」，但它只看格子正中間能不能站；
// 怪物身體有寬度，被微調過的牆擠窄的地方，正中間站不下、往旁邊挪一點才過得去，有的地方大隻的根本過不去。
// 所以：在附近（最多 SEEK_LOOK 格）找「身體站得下」的格子，挑離基地最近的那格，走它的第一步；到了新的格子再重算。
// 卡住超過 SEEK_STUCK 秒：那一格先避開 SEEK_BAN 秒，改走別條路。開關門時 resetEnemyNavigation 會把這些記錄清掉重算。
const SEEK_LOOK = 60, SEEK_STUCK = 1.5, SEEK_BAN = 6, SEEK_REST = 5, SEEK_MS = 6;
const SEEK_WAIT = { wait: true };   // seekBaseNext 回傳這個＝這一幀還沒輪到算
let seekBudget = { at: 0, spent: 0 };
const ENEMY_DOOR_PUSH = .6;   // 怪物在關著的門前推幾秒才打開
// 試站的位置：格子正中間（門洞是門洞正中線）先試，再一點一點往外挪（最多 18 像素，不會挪到隔壁格）
const SEEK_SHIFTS = (() => { const out = [], seen = new Set(), add = (dx, dy) => { const k = dx + ',' + dy; if (!seen.has(k)) { seen.add(k); out.push([dx, dy]); } }; for (let d = -18; d <= 18; d += 2) { add(d, 0); add(0, d); } for (const dy of [-18, -12, -6, 6, 12, 18]) for (const dx of [-18, -12, -6, 0, 6, 12, 18]) add(dx, dy); return out.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - Math.abs(b[0]) - Math.abs(b[1])); })();   // 左右、上下每 2 像素試一次（窄道常常要挪到剛好的位置），斜的粗一點
// 這格裡面身體站得下、而且四周還留 2 像素的位置（剛好貼牆的點差一點點就卡住）；沒有就回傳 null。
// 同一張地圖上、同樣體型的怪物共用一份（換地圖才重算；門的格子會開會關，不記）
let seekPtCache = { map: null, byBody: new Map() };
function seekStandPoint(e, c, r) {
  if (seekPtCache.map !== MAP) seekPtCache = { map: MAP, byBody: new Map() };
  const body = enemyBodyR(e) + (e.wide ? 'w' : '') + (e.behavior === 'moth' ? 'f' : '');
  if (!seekPtCache.byBody.has(body)) seekPtCache.byBody.set(body, new Map());
  const cache = seekPtCache.byBody.get(body), k = c + ',' + r;
  if (cache.has(k)) return cache.get(k);
  const [x, y] = cellStandPoint(c, r);
  const roomy = (px, py) => !enemyBlocked(px, py, e) && !enemyBlocked(px - 2, py, e) && !enemyBlocked(px + 2, py, e) && !enemyBlocked(px, py - 2, e) && !enemyBlocked(px, py + 2, e);
  let pt = null;
  const inCell = (px, py) => { const [pc, pr] = cellAt(px, py); return pc === c && pr === r; };   // 挪過的點還要在這一格裡（門洞正中線可能偏一點）
  for (const [dx, dy] of SEEK_SHIFTS) if (inCell(x + dx, y + dy) && roomy(x + dx, y + dy)) { pt = [x + dx, y + dy]; break; }
  if (!(typeof mapDoors !== 'undefined' && mapDoors.some(d => d.cells.includes(k)))) cache.set(k, pt);   // 門的格子會開會關：不記
  return pt;
}
// 從現在的位置走到 (x1, y1) 的小路：以 4 像素為一格找身體過得去的路（直線走過去可能擦到窄道的牆角）
// 回傳要依序走過的點（只留轉彎的地方）；找不到回傳 null
const SEEK_PX = 4;
function seekPixelPath(e, x1, y1) {
  const x0 = e.x, y0 = e.y, pad = 16;
  const ox = Math.min(x0, x1) - pad, oy = Math.min(y0, y1) - pad;
  const W = Math.ceil((Math.abs(x1 - x0) + pad * 2) / SEEK_PX) + 1, H = Math.ceil((Math.abs(y1 - y0) + pad * 2) / SEEK_PX) + 1;
  const ptOf = i => [ox + (i % W) * SEEK_PX, oy + Math.floor(i / W) * SEEK_PX];
  const idx = (x, y) => Math.round((y - oy) / SEEK_PX) * W + Math.round((x - ox) / SEEK_PX);
  const start = idx(x0, y0), goal = idx(x1, y1), prev = new Int32Array(W * H).fill(-2), q = [start];
  prev[start] = -1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h]; if (i === goal) break;
    const gx = i % W, gy = Math.floor(i / W);
    for (const [dx, dy] of ENEMY_NEIGHBORS) {
      const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx; if (prev[n] !== -2) continue;
      const [px, py] = ptOf(n);
      if (n !== goal && enemyBlocked(px, py, e)) { prev[n] = -3; continue; }
      prev[n] = i; q.push(n);
    }
  }
  if (prev[goal] < -1) return null;
  const pts = [[x1, y1]];
  let dir = null;
  for (let i = prev[goal], last = goal; i >= 0 && i !== start; last = i, i = prev[i]) {   // 倒著走回起點，方向變了才記一個點
    const d = i - last;
    if (d !== dir) { if (dir !== null) pts.push(ptOf(last)); dir = d; }
  }
  return pts.reverse();
}
const seekClosedDoor = k => typeof mapDoors !== 'undefined' ? mapDoors.find(d => !d.open && d.own.includes(k)) || null : null;
// 下一步：回傳 { next: [欄, 列], pt: 要走到的點 } 或 null（附近沒有更靠近基地、身體過得去的格子）
// 「先避開這格／先遊蕩一下」的倒數一律用遊戲時間 G.navClock（會跟著戰場一起存檔）。
// 2026-12-18 修正：以前用網頁開了多久（performance.now），戰場存起來、重新整理網頁再接續時時鐘歸零，
// 怪物會以為「還要遊蕩很久」，一直不往營地走（突襲剩幾隻卡著結束不了）
const seekClock = () => (G && G.navClock) || 0;
function seekBaseNext(e, c, r, here) {
  const from = c + ',' + r, now = seekClock();
  if (e.seekStep && e.seekStep.from === from) return e.seekStep.step;
  // 每一幀最多花 SEEK_MS 毫秒幫怪物算下一步（開局、開門時一大群一起算會頓一下）：
  // 時間用完了就先站著，下一幀再接著算（算到一半的「站得下的位置」都存起來了，下次很快）
  const t0 = performance.now();
  if (t0 - seekBudget.at > 10) seekBudget = { at: t0, spent: 0 };
  if (seekBudget.spent >= SEEK_MS) return SEEK_WAIT;
  const overtime = () => performance.now() - t0 + seekBudget.spent > SEEK_MS;
  const banned = k => { const t = e.seekBan && e.seekBan.get(k); return t > now && t - now <= SEEK_BAN; };   // 舊存檔記的是網頁時鐘，太大的當作沒有
  const fits = (cc, rr, k) => {
    if (!inGrid(cc, rr) || !Number.isFinite(flowAt(cc, rr)) || banned(k)) return false;
    if (typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(e, cc, rr)) return false;   // 大型怪物：不穿過停著的捷運車廂
    const d = seekClosedDoor(k); if (d) return monsterOpensDoor(d);   // 關著的手動門：會推開，算走得過去
    return !!enemyBarrierAt(cc, rr) || !!seekStandPoint(e, cc, rr);   // 建築會打掉；其他要身體站得下
  };
  const prev = new Map([[from, null]]), q = [[c, r]];
  let goal = null, goalF = here;
  for (let h = 0; h < q.length && prev.size < SEEK_LOOK; h++) {
    if (overtime()) { seekBudget.spent += performance.now() - t0; return SEEK_WAIT; }
    const [qc, qr] = q[h], qk = qc + ',' + qr;
    if (qk !== from && (seekClosedDoor(qk) || enemyBarrierAt(qc, qr))) continue;   // 門要先推開、建築要先打掉：不從那邊再往下搜
    for (const [dc, dr] of ENEMY_NEIGHBORS) {
      const nc = qc + dc, nr = qr + dr, k = nc + ',' + nr;
      if (prev.has(k) || edgeBetween(qc, qr, nc, nr) || !fits(nc, nr, k)) continue;
      prev.set(k, qk); q.push([nc, nr]);
      const f = flowAt(nc, nr); if (f < goalF) { goalF = f; goal = k; }
    }
  }
  let step = null;
  if (goal) {
    let k = goal; while (prev.get(k) !== from) k = prev.get(k);
    const next = k.split(',').map(Number), pt = seekStandPoint(e, next[0], next[1]) || cellStandPoint(next[0], next[1]);
    // 門、建築那格不用走進去（站在前面推門、打建築）；其他照小路走，找不到小路就先避開那格、下次重算
    const special = seekClosedDoor(k) || enemyBarrierAt(next[0], next[1]);
    const path = special ? [pt] : seekPixelPath(e, pt[0], pt[1]);
    if (path) step = { next, pt, path };
    else (e.seekBan = e.seekBan || new Map()).set(k, now + SEEK_BAN);
  }
  e.seekStep = { from, step }; e.seekStill = 0;
  seekBudget.spent += performance.now() - t0;
  return step;
}
// 回傳 true＝這一幀有在往基地走；false＝這裡走不到基地（照舊在黑暗處遊蕩）
function enemySeekBase(e, moveDt, dt) {
  const base = G.obstacles.find(o => o.isBase && o.hp > 0); if (!base) return false;
  let [c, r] = cellAt(e.x, e.y), here = flowAt(c, r);
  // 站在格子交界上（小路的轉角常常剛好在格線上）：算到的那格正中間可能是牆，改看旁邊 1 像素的那格
  if (!Number.isFinite(here)) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const [cc, rr] = cellAt(e.x + dx, e.y + dy), f = flowAt(cc, rr);
    if (Number.isFinite(f)) { c = cc; r = rr; here = f; break; }
  }
  if (!Number.isFinite(here)) return false;   // 這裡走不到基地
  // 已經到營地附近（流場最低的地方）：直接走到基地旁邊打它
  if (here <= 2) {
    const [gc, gr] = closestObstacleCell(e, base);
    const nav = enemyNavigate(e, gc, gr, moveDt, 'base:' + gc + ',' + gr, true);
    if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
    else if (nav.reached) enemyAttackObstacle(e, base, dt);
    return true;
  }
  if (e.seekRestUntil > seekClock() && e.seekRestUntil - seekClock() <= SEEK_REST) return false;   // 第二個條件：舊存檔記的是網頁時鐘，太大的當作沒有   // 剛剛發現過不去：先遊蕩一下
  const step = seekBaseNext(e, c, r, here);
  // 附近沒有身體過得去的路（例如大體型擠不進一格寬的窄道）：先照舊遊蕩 SEEK_REST 秒再試，不然會在窄道口來回抖
  if (step === SEEK_WAIT) return true;   // 還沒輪到算：這一幀先站著
  if (!step) { e.seekRestUntil = seekClock() + SEEK_REST; e.seekStep = null; return false; }
  e.aiPath = null;   // 沿流場走，不用找路的路線
  const [nc, nr] = step.next, k = nc + ',' + nr;
  const door = seekClosedDoor(k);   // 下一格是關著的門：站在門前推一下就打開
  if (door) {
    e.doorPushT = (e.doorPushT || 0) + dt;
    if (e.doorPushT >= ENEMY_DOOR_PUSH) { e.doorPushT = 0; setDoorOpen(door, true); }
    return true;
  }
  e.doorPushT = 0;
  const blocker = enemyBarrierAt(nc, nr);   // 路上有建築擋著：打掉
  if (blocker) { enemyAttackObstacle(e, blocker, dt); return true; }
  // 照小路一段一段走（每一段都是直的，不會擦到牆角）
  while (step.path.length && Math.hypot(step.path[0][0] - e.x, step.path[0][1] - e.y) < 1) step.path.shift();
  if (!step.path.length) { e.seekStep = null; return true; }   // 走到了（挪過的位置可能還在原本那格）：重算下一步
  const [tx, ty] = step.path[0], x0 = e.x, y0 = e.y;
  moveEnemyToward(e, { x: tx, y: ty }, moveDt);
  // 卡住：一直沒動就把那一格先避開，改走別條路
  if (Math.hypot(e.x - x0, e.y - y0) < .05 && moveDt > 0) {
    e.seekStill = (e.seekStill || 0) + moveDt;
    if (e.seekStill > SEEK_STUCK) { (e.seekBan = e.seekBan || new Map()).set(k, seekClock() + SEEK_BAN); e.seekStep = null; e.seekStill = 0; }
  } else e.seekStill = 0;
  return true;
}
// ---- 有自己行為的怪物（鳥頭人、珍珠小童、夯吉寶、絲瓜小姐、葫蘆猴、人面蝶、金蕉王）閒下來時呼叫 ----
// 這張地圖要怪物去打基地（地圖編輯器「👾 去打基地的怪物比例」、定時突襲）就往基地走，不在原地閒晃。
// 回傳 true＝這一幀有在往基地走（呼叫的地方就不要再閒晃）
function enemyIdleSeekBase(e, moveDt, dt = moveDt) {
  return enemyWantsBase(e) && enemySeekBase(e, moveDt, dt);
}
// 鑽地鼠用：基地離牠最近的那一格（正中間的座標）；這張地圖不用去打基地就回傳 null
function enemyBaseSpot(e) {
  if (!enemyWantsBase(e)) return null;
  const base = G.obstacles.find(o => o.isBase && o.hp > 0); if (!base) return null;
  const [c, r] = closestObstacleCell(e, base), [x, y] = center(c, r);
  return { x, y, isBaseSpot: true };
}
function chooseDarkWanderCell(e) {
  if (e.squadLeader && typeof squadWanderCell === 'function') { const near = squadWanderCell(e); if (near) return near; }   // 金蕉王的隊員：待在隊長附近（js/golden-banana-king.js）
  const [ec, er] = cellAt(e.x, e.y), choices = [];
  for (let r = Math.max(0, er - 7); r <= Math.min(ROWS - 1, er + 7); r++) {
    for (let c = Math.max(0, ec - 7); c <= Math.min(COLS - 1, ec + 7); c++) {
      const distance = Math.abs(c - ec) + Math.abs(r - er);
      if (distance < 2 || distance > 9 || enemyWallCell(c, r) || enemyBarrierAt(c, r) || cellLit(c, r) || (e.wide && !enemyWideAt(c, r)) || (typeof mrtBigBlockedCell === 'function' && mrtBigBlockedCell(e, c, r))) continue;
      choices.push([c, r]);
    }
  }
  if (!choices.length) return null;
  return choices[Math.floor(Math.random() * choices.length)];
}
function updateEnemyEffects(e, dt) {
  if (e.hitT > 0) e.hitT -= dt;
  if (e.playerAggroT > 0) e.playerAggroT -= dt;   // 玩家射擊造成的仇恨計時
  if (e.alertT > 0) e.alertT -= dt;                 // 頭上「！」的顯示計時
  if (e.sentryAggroT > 0) e.sentryAggroT -= dt;     // 被哨兵打中造成的仇恨計時
  e.playerTouchCd = Math.max(0, (e.playerTouchCd || 0) - dt);
  e.playerPounceCd = Math.max(0, (e.playerPounceCd || 0) - dt);
  e.playerPounceT = Math.max(0, (e.playerPounceT || 0) - dt);
  if (e.burnT > 0 && typeof monsterElement === 'function' && monsterElement(e) === 'water') e.burnT = 0;   // 水系怪物（魚頭君、虱目魚小子、小丑魚…）不會燒傷（data/monsters.js 的 element）
  if (e.burnT > 0) {
    e.burnT -= dt; e.burnTick = (e.burnTick || 0) - dt;
    if (e.burnTick <= 0) { e.burnTick += 1; e.hp -= e.burnDmg || 5; e.fireDmg = (e.fireDmg || 0) + (e.burnDmg || 5); flashDmg('-' + (e.burnDmg || 5), e.x + 12, e.y - 18, '#ff8a42', { small: true }); }   // 燒傷：小字、不搶眼
  }
  if (e.stunT > 0) e.stunT -= dt;
  if (e.shockT > 0) e.shockT = e.stunT > 0 ? e.shockT - dt : 0;   // 麻痺跟著停住一起結束
  if (e.confuseT > 0) e.confuseT -= dt;
}

// 與《苦艾與甘露》一致：完整週期約 1.83 秒，前 62% 騰空移動，落地後壓扁並停住。
const SLIME_JUMP = { total: 1.83, airRatio: .62, height: 14 };
// 撲擊：蓄力（地上出現落點警示）→ 高高拋物線飛撲 → 重重落地（震動＋衝擊波，落點附近的玩家受傷）
// windup 蓄力秒數、lunge 飛行秒數、range 觸發距離、maxLeap 最遠撲擊距離、height 飛撲高度、hitRadius 落地傷害半徑
const SLIME_POUNCE = { windup: .95, lunge: .7, range: CELL * 3, maxLeap: CELL * 3.2, height: 46, hitRadius: 38, cooldown: 3.2 };
function updateSlimePounce(e, dt) {
  e.playerPounceT = Math.max(0, e.playerPounceT - dt);
  const p = 1 - e.playerPounceT / SLIME_POUNCE.lunge;
  const goal = e.playerPounceGoal, start = e.playerPounceStart;
  // 沿直線逐小步移動（撞牆或建築就停在牆前），高度用拋物線
  const tx = start.x + (goal.x - start.x) * p, ty = start.y + (goal.y - start.y) * p;
  displaceEnemy(e, tx - e.x, ty - e.y, Math.hypot(tx - e.x, ty - e.y), true);
  e.slimeLift = 4 * SLIME_POUNCE.height * p * (1 - p);
  e.slimeScaleX = .8; e.slimeScaleY = 1.28;   // 空中拉長
  if (e.playerPounceT > 0) return;
  // 落地：大幅壓扁、震動、衝擊波；之後停在原地喘一下（玩家的反擊時機）
  e.slimeLift = 0; e.slimeScaleX = 1.4; e.slimeScaleY = .6;
  e.slimeClock = SLIME_JUMP.total * SLIME_JUMP.airRatio;
  e.playerPounceGoal = null;
  G.effects.push({ ring: true, x: e.x, y: e.y + 10, r: 8, r2: SLIME_POUNCE.hitRadius + 14, life: .32, life0: .32, color: '#ff8665' });
  G.effects.push({ ring: true, x: e.x, y: e.y + 10, r: 4, r2: SLIME_POUNCE.hitRadius, life: .22, life0: .22, color: '#ffe0c8' });
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 2 * i / 10 + Math.random() * .4, sp = 60 + Math.random() * 70;
    G.effects.push({ particle: true, kind: 'spark', x: e.x, y: e.y + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .45,
      r: 2 + Math.random() * 2, life: .35, life0: .35, color: '#9fe7ef' });
  }
  playSlimeAudio('land', e);
  const playerD = G.player ? Math.hypot(G.player.x - e.x, G.player.y - e.y) : Infinity;
  const hitRadius = SLIME_POUNCE.hitRadius * (e.sizeMul || 1);
  if (playerD <= hitRadius) addShake(9);          // 被撲中：重震
  else nearbyImpact(e.x, e.y, 3, 0);              // 沒撲中：附近才輕震
  if (G.player && G.player.hp > 0 && sameFloor(e, G.player) && playerD <= hitRadius) {
    e.playerTouchCd = 0;
    enemyAttackPlayer(e, dt);
    addHitstop(.06);
  }
  for (const t of G.towers) {   // 落點附近的哨兵、嚮導也會被撲中
    if (t.hp <= 0 || Math.hypot(t.x - e.x, t.y - e.y) > hitRadius + 6 || !enemyNoticesSentry(e, t)) continue;   // 撲擊落地也不會順便打到沒惹牠的阿瓦倫
    e.atkCd = 0;   // 撲擊落地不受普通攻擊冷卻限制（每位被撲中的人各算一次）
    enemyAttackSentry(e, t, dt);
  }
}
function slimeLerp(a, b, p) { return a + (b - a) * Math.max(0, Math.min(1, p)); }
function updateSlimeJump(e, dt) {
  if (e.slimeClock == null) e.slimeClock = Math.random() * SLIME_JUMP.total;
  const previous = e.slimeClock / SLIME_JUMP.total;
  e.slimeClock = (e.slimeClock + dt) % SLIME_JUMP.total;
  const phase = e.slimeClock / SLIME_JUMP.total;
  if (previous < SLIME_JUMP.airRatio && phase >= SLIME_JUMP.airRatio) {
    playSlimeAudio('land', e);
    if (e.variant === 'giant') onGiantLand(e);
  }
  if (phase < .35) {
    const p = phase / .35;
    e.slimeLift = slimeLerp(0, 14, p); e.slimeScaleX = slimeLerp(1, .96, p); e.slimeScaleY = slimeLerp(1, 1.07, p);
  } else if (phase < .62) {
    const p = (phase - .35) / .27;
    e.slimeLift = slimeLerp(14, 0, p); e.slimeScaleX = slimeLerp(.96, 1.08, p); e.slimeScaleY = slimeLerp(1.07, .88, p);
  } else if (phase < .78) {
    const p = (phase - .62) / .16;
    e.slimeLift = slimeLerp(0, 1, p); e.slimeScaleX = slimeLerp(1.08, .98, p); e.slimeScaleY = slimeLerp(.88, 1.02, p);
  } else {
    const p = (phase - .78) / .22;
    e.slimeLift = slimeLerp(1, 0, p); e.slimeScaleX = slimeLerp(.98, 1, p); e.slimeScaleY = slimeLerp(1.02, 1, p);
  }
  return phase < SLIME_JUMP.airRatio ? dt / SLIME_JUMP.airRatio : 0;
}

function stepEnemy(e, dt) {
  if (e.mrtRide) return;   // 搭捷運：跟著列車動（js/mrt-train.js）
  e.attackingObstacle = null;
  if (e.dummy) { updateEnemyEffects(e, dt); return; }   // 訓練室的沙包：不會動、不會打人（js/practice.js）
  updateEnemyEffects(e, dt);
  if (e.hp <= 0) return;
  if (e.campRush) campRushTick(e, dt);   // 最終關卡優先衝營地的怪物：被打中追幾秒、放掉太遠的人（js/final-stage.js）
  if (e.finalBoss || e.finalPillar) { e.moving = false; e.knockT = 0; e.target = null; return; }   // 最終 BOSS：不走路、不被擊退，出招由 js/final-fight.js 管
  if (e.trackJump && typeof stepTrackJump === 'function' && stepTrackJump(e, dt)) return;   // 跳進跳出捷運軌道、被列車撞飛在空中（js/mrt-track.js）：不受擊退、硬直影響
  if (e.ratKing) { stepRatKing(e, dt); return; }   // 花蓮老鼠王：卡在鐵軌上、手由 updateRatKing 出（js/rat-king.js）
  if (e.ratKingHand) { e.moving = false; e.target = null; e.knockT = 0; return; }   // 老鼠王抓人的手：不動，打掉就放人
  if (e.bigSlime) { stepBigSlime(e, dt); return; }   // 大史萊姆：待在原地不動、不被擊退，自己管震地、吐酸（js/big-slime.js）
  if (updateEnemyFeel(e, dt)) return;   // 擊退滑行、重擊硬直、自爆引信
  if (e.aqua && typeof stepAquaMonster === 'function' && stepAquaMonster(e, dt)) return;   // 生在深水裡的怪物：在水裡游泳、攻擊（js/water-monsters.js；被推上岸就照陸地的行為）
  if (e.mrtExit && typeof mrtStepExit === 'function' && mrtStepExit(e, dt)) return;
  if (typeof crackEnemyStep === 'function' && crackEnemyStep(e, dt)) return;   // 要追的人在地板裂縫另一邊：跳過去追（js/crack-jump.js）
  if (typeof trackEnemyStep === 'function' && trackEnemyStep(e, dt)) return;   // 跳進、跳出捷運軌道追人（js/mrt-track.js）   // 剛從捷運下車：先直直走到月台上（js/mrt-train.js）
  if (e.fishKing) { stepFishKing(e, dt); return; }   // 魚頭王：游泳、潛水、擱淺都由 js/fish-king.js 自己管（擊退照樣會推動牠，被推上岸就擱淺）
  if (e.poolBoss) { stepPoolBoss(e, dt); return; }   // 池核的巨大比基尼小丑魚：游泳、潛水、擱淺都由 js/pool-boss.js 自己管
  if ((e.confuseT > 0 || e.brawlT > 0) && stepConfusedEnemy(e, dt)) return;   // 混亂（混亂彈、會混亂的隊員）：改打其他怪物；被混亂的怪物打到：回手打牠
  if (e.mothBoss) { stepMothBoss(e, dt); return; }   // 人面蝶后：抱著核心在幾個區域之間飛、築巢（js/moth-boss.js）
  if (e.behavior === 'moth') { stepMothEnemy(e, dt); return; }   // 人面蝶：在空中飛（飛得過牆，不用下面的卡牆檢查）、撒鱗粉、趨光（js/human-face-butterfly.js）
  const blocked = (x, y) => enemyBlocked(x, y, e);
  if (blocked(e.x, e.y) && !e.airborne) {   // airborne：跳在空中（例如虱目魚王跳過軌道，js/milkfish-king.js），飛過牆上方不算卡住
    const safeX = e.lastSafeX, safeY = e.lastSafeY;
    if (Number.isFinite(safeX) && Number.isFinite(safeY) && !blocked(safeX, safeY)) {
      e.x = safeX; e.y = safeY;
    } else if (!rescueStuck(e, blocked)) return;
    resetEnemyNavigation(e);
  }
  e.lastSafeX = e.x; e.lastSafeY = e.y;
  if (e.behavior === 'burrow') { stepBurrowingMouse(e, dt); return; }
  if (e.gourdKing) { stepGourdKing(e, dt); return; }   // 葫蘆猴王：撞破 BOSS 牆跳出來、巨型壓頂、暴怒連跳（js/gourd-king.js）
  if (e.behavior === 'gourd') { stepGourdEnemy(e, dt); return; }   // 葫蘆猴：拖行、泰山壓頂，自己找寬的路回核心（js/gourd-monkey.js）
  if (e.bananaEmperor) { stepBananaEmperor(e, dt); return; }   // 金蕉大王：守在核心旁邊敲地施法（js/banana-emperor.js）
  if (e.behavior === 'healer') { stepHealerEnemy(e, dt); return; }   // 金蕉王：補血、逃跑，核心醒著也不回去守（js/golden-banana-king.js）   // 地底追蹤不用史萊姆跳躍；自身處理核心守衛
  // 飛撲途中已經騰空，不受接觸判定或暈眩打斷，落地時才結算傷害。
  if (e.playerPounceT > 0 && e.playerPounceGoal) { updateSlimePounce(e, dt); return; }
  if (e.squadLeader && typeof stepSquadLeash === 'function' && stepSquadLeash(e, dt)) return;   // 金蕉王的隊員：離隊長太遠就走回去（js/golden-banana-king.js）
  if (e.elite) { stepEliteBird(e, dt); return; }   // 菁英鳥頭人：守在核心旁、自己管走回原位（js/elite-bird-head.js）
  if (e.loofahQueen) { stepLoofahQueen(e, dt); return; }   // 絲瓜女王：踏地垂下藤蔓、不離開農田房（js/loofah-queen.js）
  if (e.behavior === 'milkfishKing') { stepMilkfishKing(e, dt); return; }   // 虱目魚王：吞核心、吃建築和隊友再吐出來砸人（js/milkfish-king.js）
  if (e.pearlBoss) { stepPearlBoss(e, dt); return; }   // 珍珠大童：抱著核心閒晃、閉殼降珍珠，自己管回原位（js/pearl-elder.js）
  if (e.guardPose && stepEliteGuardPose(e, dt)) return;   // 大隊長身邊的手下：背對玩家站崗，大隊長大叫才轉身
  // 核心醒著：狂暴的異質體離核心太遠就衝回去守著（js/core-frenzy.js）；溫特貼在旁邊時照樣先打溫特
  const guardCore = typeof frenzyCoreGoal === 'function' ? frenzyCoreGoal(e) : null;
  // 鳥頭人：看得到人（或正在蓄力、衝撞、追人）就先打人，不回核心、也不一路拆建築回去
  const chargerBusy = e.behavior === 'charger' && (chargerPickTarget(e)
    || (e.ch && ['notice', 'charge', 'recover', 'hunt'].includes(e.ch.state) && e.ch.target && e.ch.target.hp > 0));
  if (guardCore && !chargerBusy && !(G.player && G.player.hp > 0 && Math.hypot(G.player.x - e.x, G.player.y - e.y) <= CELL * 2.25)) {
    const [gc, gr] = cellAt(guardCore.x, guardCore.y);
    // 比基尼小丑魚：回核心也要一跳一跳（只有騰空那段前進），不然會卡在跳起來的姿勢一路滑過去（js/clownfish.js）
    const moveDt = e.behavior === 'clownfish' && typeof updateClownfishHop === 'function' ? updateClownfishHop(e, dt) : e.frames ? dt : updateSlimeJump(e, dt);
    const nav = enemyNavigate(e, gc, gr, moveDt, 'core:' + gc + ',' + gr, e.behavior === 'charger' ? 'detour' : true);   // 鳥頭人回核心：繞得過去就繞，不先拆建築
    if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
    else if (nav.reached && Math.hypot(guardCore.x - e.x, guardCore.y - e.y) > CELL * 2) { e.coreReturning = false; e.coreGiveUpT = 4 + Math.random() * 2; }   // 走不到核心：先放棄，過一下再試（多等 0～2 秒隨機：大家錯開，不會同一幀一起重找）
    return;
  }
  if (e.behavior === 'charger') { stepChargerEnemy(e, dt); return; }   // 鳥頭人：發呆、散步、看到人就衝撞（js/bird-head.js）
  if (e.behavior === 'shooter') { stepShooterEnemy(e, dt); return; }   // 珍珠小童：飄浮、保持距離噴珍珠（js/pearl-kid.js）
  if (e.behavior === 'boomerang') { stepBoomerangEnemy(e, dt); return; }
  if (e.behavior === 'fishhead') { stepFishHeadEnemy(e, dt); return; }
  if (e.behavior === 'milkfish' || e.behavior === 'milkfishSmall') { stepMilkfishEnemy(e, dt); return; }   // 虱目魚小子：吃隊友、吃一格的物品（js/milkfish-kid.js）
  if (e.behavior === 'clownfish') { stepClownfishEnemy(e, dt); return; }   // 比基尼小丑魚：彈跳移動、落地生魚卵（js/clownfish.js）
  if (e.behavior === 'vine') { stepVineEnemy(e, dt); return; }   // 絲瓜小姐：重踏、放藤蔓（js/loofah-lady.js）   // 魚頭君：噴水、去滅火（js/fish-head.js）   // 夯吉寶：丟迴力鏢帽子（js/hangi-bao.js）
  // 玩家碰到史萊姆本體就會受傷，與史萊姆目前鎖定誰或正在做什麼無關。
  // 每隻史萊姆各自有 1 秒碰撞冷卻；哨兵仍沿用原本的主動攻擊規則。
  if (G.player && G.player.hp > 0 && sameFloor(e, G.player) && Math.hypot(G.player.x - e.x, G.player.y - e.y) <= (e.sweep ? sweepReach(e) : 30)) {
    if (e.sweep) sweepAttack(e, G.player, dt); else enemyAttackPlayer(e, dt);   // 生命體：範圍攻擊
    return;
  }
  if (e.stunT > 0) { e.playerWindupT = 0; e.playerPounceT = 0; e.slimeLift = 0; if (!e.frames) { e.slimeScaleX = 1.08; e.slimeScaleY = .92; } return; }
  if (e.playerWindupT > 0) {
    e.playerWindupT = Math.max(0, e.playerWindupT - dt);
    const charge = 1 - e.playerWindupT / SLIME_POUNCE.windup;
    e.slimeLift = 0;
    e.slimeScaleX = 1.1 + .25 * charge;   // 越壓越扁
    e.slimeScaleY = .86 - .26 * charge;
    if (e.playerWindupT === 0) {
      e.playerPounceT = SLIME_POUNCE.lunge;
      e.playerPounceStart = { x: e.x, y: e.y };
    }
    return;
  }
  const moveDt = e.frames ? dt : updateSlimeJump(e, dt);   // 有走路動畫的怪物（鳥頭人）一路走，不像史萊姆一跳一跳
  const playerDistance = G.player && G.player.hp > 0 && enemySeeks(e, G.player) ? Math.hypot(G.player.x - e.x, G.player.y - e.y) : Infinity;
  // 玩家進入撲擊距離（3 格內）時，比探照燈更優先——否則燈附近的史萊姆永遠不會撲向玩家。
  if (playerDistance <= SLIME_POUNCE.range && enemyPursuePlayer(e, playerDistance, moveDt, dt)) return;
  const living = G.towers.filter(t => t.hp > 0 && !t.berserk && enemySeeks(e, t));   // 沒打過牠的阿瓦倫不算目標
  const sensedSentries = living
    .map(t => ({ t, d: Math.hypot(t.x - e.x, t.y - e.y) }))
    .filter(item => item.d <= ENEMY_SENSE_RANGE * (typeof fogSenseMul === 'function' ? fogSenseMul(e, item.t) : 1))   // 霧裡看不遠（js/fog.js）
    .sort((a, b) => a.d - b.d);
  // 具有嘲諷能力的哨兵若在嘲諷範圍內，會把怪物的注意力拉到自己身上。
  const taunter = sensedSentries.find(item => {
    const taunt = TYPES[item.t.type].taunt || 0;
    return taunt && item.d <= taunt * CELL;
  });
  // 被溫特開槍打中（仇恨中）：優先追溫特，連探照燈都先不管（嘲諷中的哨兵仍可搶走注意力）。
  const playerAggro = !taunter && (e.playerAggroT || 0) > 0 && playerDistance <= ENEMY_SENSE_RANGE;
  if (playerAggro && enemyPursuePlayer(e, playerDistance, moveDt, dt)) return;
  // 被哨兵打中（仇恨中）：改追那位攻擊者，探照燈先不管。
  const attacker = !taunter && e.sentryAggroT > 0 ? e.sentryAggro : null;
  if (attacker && attacker.hp > 0 && !attacker.berserk && G.towers.includes(attacker) && enemySeeks(e, attacker)) {   // 打牠的隊員在另一層（陸橋上／下）：追不到，不理
    const d = Math.hypot(attacker.x - e.x, attacker.y - e.y);
    if (d <= ENEMY_SENSE_RANGE) { enemyChaseSentry(e, attacker, d, moveDt, dt); return; }
  }
  const buildRange = e.campRush && campRushOn(e) ? FINAL_STAGE.campRushNear * CELL : ENEMY_SENSE_RANGE;   // 優先衝營地的怪物：只順手打靠得很近的燈和建築
  // 發光建築是異質體的最高優先目標：先破壞探照燈，讓周圍重新陷入黑暗。
  const lightChoice = G.obstacles
    .filter(o => o.hp > 0 && o.type !== 'camping_lights' && o.type && LIGHT.buildings && LIGHT.buildings[o.type] && sameFloor(e, o))   // 另一層（陸橋上／下）的燈打不到，不去
    .map(o => ({ o, d: enemyObstacleDistance(e, o) }))
    .filter(item => item.d <= buildRange)
    .sort((a, b) => a.d - b.d)[0];
  // 生命體：隊友或溫特比探照燈近，就先打人（不會從隊友身邊路過、直接去拆燈）
  const personD = Math.min(sensedSentries.length ? sensedSentries[0].d : Infinity, playerDistance);
  const lightFirst = lightChoice && !(e.undying && personD < lightChoice.d);
  if (lightFirst) {
    const [gc, gr] = closestObstacleCell(e, lightChoice.o);
    const nav = enemyNavigate(e, gc, gr, moveDt, 'light:' + gc + ',' + gr, true);
    if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
    return;
  }
  // 哨兵是第一優先；具有嘲諷能力者若在嘲諷範圍內，會覆蓋最近目標。
  let sentryChoice = sensedSentries[0] || null;
  if (taunter) sentryChoice = taunter;
  // 玩家貼近怪物時一定會引起攻擊；距離明顯比哨兵近時也會成為目標。
  // 嘲諷中的哨兵仍能把遠處怪物的注意力拉回自己身上。
  const playerIsImmediate = playerDistance <= CELL * 2.25;
  const playerIsMuchCloser = !taunter && playerDistance <= ENEMY_SENSE_RANGE &&
    (!sentryChoice || playerDistance + CELL * 1.5 < sentryChoice.d);
  if ((playerIsImmediate || playerIsMuchCloser) && enemyPursuePlayer(e, playerDistance, moveDt, dt)) return;
  if (sentryChoice) {
    enemyChaseSentry(e, sentryChoice.t, sentryChoice.d, moveDt, dt);
    return;
  }

  // 沒有哨兵攔截時，異質體會主動追擊 18 格內的玩家。
  if (enemyPursuePlayer(e, playerDistance, moveDt, dt)) return;

  // 沒有哨兵時，才搜尋 18 格內由玩家建造的設施。
  const buildingChoice = G.obstacles
    .filter(o => o.playerBuilt && o.hp > 0 && o.type !== 'camping_lights' && !o.trap && !o.slow && sameFloor(e, o))   // 另一層的建築打不到，不去   // 露營燈、地雷、鐵絲網不會被主動攻擊
    .map(o => ({ o, d: enemyObstacleDistance(e, o) }))
    .filter(item => item.d <= buildRange)
    .sort((a, b) => a.d - b.d)[0];
  if (buildingChoice) {
    const [gc, gr] = closestObstacleCell(e, buildingChoice.o);
    const nav = enemyNavigate(e, gc, gr, moveDt, 'building:' + gc + ',' + gr, true);
    if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
    return;
  }

  // 這隻怪物會去打基地（地圖設的比例抽中了、或被定時突襲派去）：沿著流場往基地走，路上關著的手動門推開、擋路的建築打掉
  if (enemyWantsBase(e) && enemySeekBase(e, moveDt, dt)) return;
  // 沒有感知到目標時不再直衝營地，而是在附近黑暗處走走停停。
  e.wanderWait = Math.max(0, (e.wanderWait || 0) - dt);
  if (!e.wanderCell && e.wanderWait <= 0) e.wanderCell = chooseDarkWanderCell(e);
  if (e.wanderCell) {
    const [wc, wr] = e.wanderCell;
    const nav = enemyNavigate(e, wc, wr, moveDt, 'wander:' + wc + ',' + wr, false);
    if (nav.reached) {
      e.wanderCell = null; e.aiPath = null;
      e.wanderWait = .35 + Math.random() * 1.35;
    }
  } else if (e.wanderWait <= 0) {
    e.wanderWait = .5 + Math.random();
  }
}
