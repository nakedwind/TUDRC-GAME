// ============================================================
//  地雷：埋在地上、不擋路。怪物踩到 → 閃紅燈「嗶」一聲 → 爆炸。
//  哨兵、嚮導、玩家踩到不會爆，但爆炸時站在旁邊一樣會被炸傷；怪物也不知道地雷在哪，不會特地去拆。
//  （數值集中在最上面，想調整改這裡就好；建造費用在 data/objects.js）
// ============================================================
// trigger：怪物離地雷中心多近算踩到（格）；fuse：踩到後幾秒爆炸
// radius：爆炸半徑（格）；damage：爆炸中心對怪物的傷害；sentry／player：爆炸中心對隊友、玩家的傷害（邊緣都約 6 成）
const LANDMINE = { trigger: .45, fuse: 1, radius: 1.6, damage: 150, sentry: 60, player: 40 };

const isLandmine = o => !!(o && o.trap);
function mineCenter(o) { const [dx, dy] = obstacleOff(o); return { x: OX + (o.c + .5) * CELL + dx + (o.mrtShift || 0), y: OY + (o.r + .5) * CELL + dy }; }   // obstacleOff：地圖上微調過位置的地雷   // mrtShift：放在捷運車廂裡、跟著列車移動（js/mrt-train.js）
function landmineAt(c, r) { return G.obstacles.find(o => isLandmine(o) && o.c === c && o.r === r) || null; }

// ---- 每幀更新（在 update 裡呼叫）----
function updateLandmines(dt) {
  for (const o of [...G.obstacles]) {
    if (!isLandmine(o) || o.hp <= 0) continue;
    if (o.mrtCargo && !o.fuseT) continue;   // 跟著捷運開走中（在隧道裡、車門關著）：怪物踩不到
    const p = mineCenter(o);
    if (o.fuseT > 0) {   // 已經被踩到：倒數爆炸
      o.fuseT -= dt;
      if (o.fuseT <= 0) detonateMine(o);
      continue;
    }
    const stepped = G.enemies.some(e => !e.dead && e.hp > 0 && !e.flying && !e.airborne && !e.mineEater && sameFloor(e, o) && Math.hypot(e.x - p.x, e.y - p.y) <= LANDMINE.trigger * CELL + (e.wide ? (e.drawWidth || 0) * .15 : 0));   // wide：大體型（虱目魚王、葫蘆猴王…）身體壓到就算踩到   // 飄在空中的（珍珠小童）、正在跳的（虱目魚王跳過軌道）踩不到；mineEater＝踩到不會爆（目前沒有怪物用）
    if (stepped) {
      o.fuseT = LANDMINE.fuse;
      if (typeof sfxAt === 'function') sfxAt('mineBeep', p.x, p.y, .8, 'mine-beep');   // 先「嗶嗶」，引信 1 秒後才爆
      flash('喀！', p.x, p.y - 26, '#ff6b5b', .6);
    }
  }
}

// ---- 爆炸 ----
function detonateMine(o) {
  if (!G.obstacles.includes(o)) return;
  withBlastFloor(actorFloor(o), () => detonateMineNow(o));   // 地雷在幾樓就只炸那一層（js/pathfinding.js）
}
function detonateMineNow(o) {
  const { x, y } = mineCenter(o);
  o.lastHitBy = 'demolish';   // 從清單移除時不要觸發其他效果
  removeBarrier(o);
  const R = LANDMINE.radius * CELL, power = LANDMINE.damage * (typeof buildBoost === 'function' ? buildBoost(o, 'dmg') : 1);   // 炸怪物的傷害：建築等級越高越痛（js/build.js）
  damageCoresInBlast(x, y, R, power);
  if (typeof hitHangiCapsAt === 'function') hitHangiCapsAt(x, y, R);   // 爆炸波及順順宮帽：打開帽子
  for (const e of G.enemies) {   // 怪物
    if (e.dead || e.hp <= 0 || !blastHits(e)) continue;   // blastHits：不同樓層炸不到
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > R || !hasLineOfSight(x, y, e.x, e.y)) continue;
    const dmg = power * (1 - .4 * d / R) * (typeof elementHitMul === 'function' ? elementHitMul(e, 'blast') : 1);   // 水系怪物爆炸傷害 ×0.75（data/balance.js 的 ELEMENT_RULES）
    e.hp -= dmg; e.hitT = .2; e.hitColor = '#ff9a3c';
    flashDmg('-' + Math.round(dmg), e.x, e.y - 26, '#ff9a3c');
    enemyHitReact(e, x, y, true);
  }
  if (typeof burrowMouseBlast === 'function') burrowMouseBlast(x, y, R, power);   // 地底的版權老鼠被炸出地面（js/burrowing-mouse.js）
  for (const t of G.towers) {   // 隊友也會被炸傷（依防禦減免）
    if (t.hp <= 0 || !blastHits(t)) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d > R || !hasLineOfSight(x, y, t.x, t.y)) continue;
    const def = Math.max(0, Math.min(.75, TYPES[t.type]?.defense || 0));
    const hurt = LANDMINE.sentry * (1 - .4 * d / R) * (1 - def);
    t.hp = Math.max(0, t.hp - hurt);
    blastPush(t, x, y, hurt, 30);
    if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被地雷炸到'); }
  }
  const pl = G.player;   // 玩家
  if (pl && pl.hp > 0 && blastHits(pl)) {
    const d = Math.hypot(pl.x - x, pl.y - y);
    if (d <= R && hasLineOfSight(x, y, pl.x, pl.y)) {
      const hurt = (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(LANDMINE.player * (1 - .4 * d / R)) : LANDMINE.player * (1 - .4 * d / R));
      pl.hp = Math.max(0, pl.hp - hurt); G.damageVignetteT = .5;
      if (typeof playPlayerHit === 'function') playPlayerHit();   // 溫特被地雷炸到：統一用溫特被打中的音效
      blastPush(pl, x, y, hurt, 46);
      if (pl.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', pl.x, pl.y - 58, '#ff5b6e'); lose('player', '被地雷的爆炸波及'); }
    }
  }
  // 連鎖：引爆附近的油桶、點燃油汙、引爆附近的其他地雷
  for (const other of [...G.obstacles]) {
    if (other === o || other.hp <= 0 || !blastHits(other)) continue;   // 只連鎖同一層的油桶、地雷
    if (typeof oilItem === 'function' && oilItem(other)) {
      const c = oilCenter(other);
      if (Math.hypot(c.x - x, c.y - y) <= R) damageOil(other, 9999, 'explosion');
    } else if (isLandmine(other) && !(other.fuseT > 0)) {
      const c = mineCenter(other);
      if (Math.hypot(c.x - x, c.y - y) <= R) other.fuseT = .15 + Math.random() * .1;
    }
  }
  if (typeof igniteSlicksNear === 'function') igniteSlicksNear(x, y, R);
  if (typeof blastOres === 'function') blastOres(x, y, R);   // 炸開附近的異質礦物（js/ore.js）
  if (typeof blastWalls === 'function') blastWalls(x, y, R);   // 可炸開的牆（js/breakable-walls.js）
  if (typeof pearlBossBlast === 'function') pearlBossBlast(x, y, R);   // 炸開珍珠大童的貝殼（js/pearl-elder.js）
  // 畫面：爆閃、衝擊環、火星、碎石、黑煙、焦痕
  if (typeof addLightFlash === 'function') addLightFlash('explosion', x, y);
  const fxV2 = typeof BLAST_FX_VERSION !== 'undefined' && BLAST_FX_VERSION === 2;
  if (fxV2) blastFxV2(x, y, 'mine');   // 特效 V2：火少、泥土色的煙多、火星多（js/blast-fx-v2.js）
  else {   // 原本畫法（V1）
  G.effects.push({ fglow: true, x, y: y - 6, r0: 16, r1: R, life: .35, life0: .35 });
  G.effects.push({ ring: true, x, y, r: 8, r2: R, life: .4, life0: .4, color: '#ffb060' });
  G.effects.push({ ring: true, x, y, r: 4, r2: R * .55, life: .26, life0: .26, color: '#fff0c8' });
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 150;
    G.effects.push({ ember: true, spark: true, x, y: y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 50,
      r: 1.5 + Math.random() * 2.5, life: .35 + Math.random() * .3, life0: .65 });
  }
  }
  if (typeof spawnGoo === 'function') spawnGoo(x, y - 4, '#6d6458', 10, 1.3);   // 炸飛的泥土碎石
  if (typeof rockBurstFx === 'function') rockBurstFx(x, y, 'mine');   // 石礫、灰塵噴飛（js/gourd-monkey.js）
  if (!fxV2) for (let i = 0; i < 4; i++) pushBlackSmoke(x + (Math.random() * 2 - 1) * 12, y - 8, true);
  addScorchMark(x, y + 4, R * .55, null, 'flame');
  nearbyImpact(x, y, 11, .07);
  if (typeof sfxAt === 'function') sfxAt('smallBoom', x, y, .9, 'mine-boom');
}

// ---- 繪製（地面層，在角色腳下）----
function drawLandmines(ctx) {
  for (const o of G.obstacles) {
    if (!isLandmine(o) || fxSkip(hasFloors ? actorFloor(o) : 0)) continue;   // 陸橋補畫時跳過橋下的地雷
    if (typeof mrtMineOnTrain === 'function' && mrtMineOnTrain(o)) continue;   // 放在捷運車廂裡的：跟著列車畫在車廂地板上（js/mrt-train.js 的 mrtTrainSortables），不然會被車廂蓋住
    drawLandmine(ctx, o);
  }
}
// 畫一顆地雷（車廂裡的地雷也用這個，js/mrt-train.js）
function drawLandmine(ctx, o) {
  if (o.mrtHidden) return;   // 跟著捷運開進隧道了
  const now = performance.now() / 1000;
  {
    const img = obstacleImgs[o.type] && obstacleImgs[o.type].h;
    const slide = typeof obstacleSurgeOffset === 'function' ? obstacleSurgeOffset(o) : null;   // 被溢出來的水推走：從原位置滑過去（js/pool-surge.js）
    const x = OX + o.c * CELL + (o.mrtShift || 0) + (slide ? slide[0] : 0), y = OY + o.r * CELL + (slide ? slide[1] : 0);
    if (img && img.complete && img.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x, y, CELL, CELL);
    } else {
      ctx.fillStyle = '#5a5e3a'; ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, CELL * .32, 0, Math.PI * 2); ctx.fill();
    }
    // 中間的小指示燈：平常慢慢閃綠光；被踩到後快速閃紅光
    const armed = o.fuseT > 0;
    const on = armed ? Math.sin(now * 40) > 0 : (now * 1.2 + o.c * .37) % 1 < .12;
    if (on) {
      const cx = x + CELL / 2, cy = y + CELL / 2;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, armed ? 14 : 6);
      g.addColorStop(0, armed ? 'rgba(255,70,50,.95)' : 'rgba(120,255,120,.8)');
      g.addColorStop(1, armed ? 'rgba(255,40,30,0)' : 'rgba(80,220,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, armed ? 14 : 6, 0, Math.PI * 2); ctx.fill();
    }
  }
}
