/* ===== 珍珠小童（飄浮射擊型異質體）=====
   半浮在空中、上下輕輕晃，移動很慢。看到玩家或哨兵（視線沒被牆擋住）就慢慢飄到射程內，
   手上的珍珠閃一下（蓄力），然後朝目標噴出珍珠；目標太近時會往後飄、保持距離。
   珍珠直線飛行：打到人造成傷害、打到建築會損壞建築、碰到牆就碎掉。
   地圖上有異質核心醒著時是「生氣」狀態（紅眼圖），噴得比較快。平時慢慢飄來飄去、偶爾眨眼。
   被打到：閉起貝殼、掉到地上，防禦變高；一段時間沒被打就張開、飄回空中（PEARL_SHELL）。
   死掉：掉到地上、珍珠滾出來，變暗後消失（不套用史萊姆的黏液）。
   資料裡 behavior: "shooter" 的怪物都走這套（data/monsters.js），數值在怪物編輯器調整
   （欄位見 js/monster-data.js 的 SHOOTER_FIELDS）。必須在 enemy-ai.js 之後、game.js 之前載入。
*/
const PEARL_DEFAULT = validShooterCfg(null);
const shooterCfg = e => e.shooterCfg || PEARL_DEFAULT;
const PEARL_ART_W = 80, PEARL_ART_H = 74;      // 原圖大小（珍珠位置用這個比例換算）
const PEARL_HAND = { x: 33, y: 54 };           // 小童手上那顆珍珠在原圖上的位置：珍珠從這裡噴出去
// 珍珠打中人：珍珠的圖（半徑 PEARL_HIT.r）要真的碰到角色圖上不透明的像素才算；
// depth＝珍珠在地上的位置跟角色腳底前後差幾像素以內才算（從角色前面或後面飛過去、圖疊在一起不算）；
// bodyZ＝噴出去的珍珠往下飄到這個高度，剛好飛到目標時在身體中段（大童從高處噴也打得到人）
const PEARL_HIT = { r: 6, depth: 12, bodyZ: 14, minZ: -6 };
// 閉殼：被打到就閉起貝殼掉到地上（不動、不攻擊），閉著的時候受到的傷害變少；多久沒被打就張開
const PEARL_SHELL = {
  reopen: 5,         // 幾秒沒被打就張開
  defense: 0.25,     // 閉殼時受到的傷害 ×0.25（防禦變高）
  fall: 520,         // 掉下去的重力（越大掉越快）
};

// 地圖上有醒著的異質核心 → 生氣
const pearlAngry = () => !!(G.cores && G.cores.some(c => c.awake && !c.dead));
// 手上珍珠在世界中的位置：x、地面 y、離地高度 z（畫的時候 y - z）
function pearlHandPos(e) {
  const dw = e.drawWidth || PEARL_ART_W, dh = e.drawHeight || PEARL_ART_H;
  const fromBottom = (PEARL_ART_H - PEARL_HAND.y) / PEARL_ART_H * dh;
  return { x: e.x - dw / 2 + PEARL_HAND.x / PEARL_ART_W * dw, y: e.y, z: (e.slimeLift || 0) + fromBottom - 13 };
}

function shooterTargets(e) {
  const list = [];
  const p = G.player;
  if (p && p.hp > 0 && sameFloor(e, p)) list.push(p);   // 不同樓層的打不到（js/pathfinding.js）
  for (const t of G.towers) if (t.hp > 0 && !t.berserk && enemyNoticesSentry(e, t)) list.push(t);
  return list;
}
// 選目標：打過自己的（記仇）＞ 注意範圍內、看得到的最近目標
function shooterPickTarget(e) {
  const cfg = shooterCfg(e), dist = t => Math.hypot(t.x - e.x, t.y - e.y);
  const targets = shooterTargets(e);
  if ((e.playerAggroT || 0) > 0 && targets.includes(G.player) && dist(G.player) <= ENEMY_SENSE_RANGE) return G.player;
  if (e.sentryAggroT > 0 && targets.includes(e.sentryAggro) && dist(e.sentryAggro) <= ENEMY_SENSE_RANGE) return e.sentryAggro;
  let best = null, bestD = cfg.noticeRange * CELL;
  for (const t of targets) {
    const d = dist(t);
    if (d <= bestD && hasLineOfSight(e.x, e.y, t.x, t.y)) { best = t; bestD = d; }
  }
  return best;
}
function shooterWanderSpot(e) {
  const r = shooterCfg(e).wanderRadius;
  const o = typeof squadAnchor === 'function' ? squadAnchor(e) : e;   // 金蕉王的隊員：繞著隊長散步（js/golden-banana-king.js）
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2, d = (.6 + Math.random() * (r - .6)) * CELL;
    const x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d;
    if (!enemyBlocked(x, y) && hasLineOfSight(e.x, e.y, x, y)) return { x, y };
  }
  return null;
}

// 每幀由 stepEnemy（js/enemy-ai.js）呼叫
function stepShooterEnemy(e, dt) {
  const cfg = shooterCfg(e);
  if (!e.pk) e.pk = { cd: .8 + Math.random() * 1.2, wait: Math.random() * 2, bob: Math.random() * 10 };
  const pk = e.pk;
  // 閉殼：掉到地上、不動也不攻擊，時間到就張開（張開後下面的飄浮會讓它慢慢飄回空中）
  if (pk.shellT > 0) {
    pk.shellT -= dt; pk.windup = 0;
    pk.vz = (pk.vz || 0) - PEARL_SHELL.fall * dt;
    e.slimeLift = Math.max(0, (e.slimeLift || 0) + pk.vz * dt);
    if (e.slimeLift <= 0 && !pk.landed) {   // 落地：揚起一圈灰塵
      pk.landed = true; pk.vz = 0;
      G.effects.push({ ring: true, x: e.x, y: e.y + 12, r: 6, r2: 30, life: .25, life0: .25, color: '#d8d0c0' });
      if (typeof sfxAt === 'function') sfxAt('pearlHit', e.x, e.y, .5, 'pearl-shell-land');
    }
    if (pk.shellT <= 0) {   // 張開
      pk.landed = false; pk.vz = 0; pk.cd = Math.max(pk.cd, .6);
      G.effects.push({ ring: true, x: e.x, y: e.y - 10, r: 6, r2: 26, life: .22, life0: .22, color: '#ffffff' });
    }
    return;
  }
  // 飄浮：慢慢升到浮空高度，上下輕晃（被暈住會掉到接近地面）
  pk.bob += dt;
  const want = e.stunT > 0 ? 4 : cfg.hover + Math.sin(pk.bob * 2.1) * 3;
  e.slimeLift = (e.slimeLift || 0) + (want - (e.slimeLift || 0)) * Math.min(1, dt * 3);
  if (e.stunT > 0) { pk.windup = 0; return; }
  pk.cd -= dt * (pearlAngry() ? 1 / cfg.angryCooldownMul : 1);

  // 蓄力中：站定，時間到就噴
  if (pk.windup > 0) {
    pk.windup -= dt;
    if (pk.windup <= 0) {
      const t = pk.target;
      if (t && t.hp > 0 && hasLineOfSight(e.x, e.y, t.x, t.y)) firePearls(e, t);
      pk.cd = cfg.cooldown;
    }
    return;
  }

  let target = shooterPickTarget(e);
  if (!target && pk.target && pk.target.hp > 0 && Math.hypot(pk.target.x - e.x, pk.target.y - e.y) <= cfg.loseRange * CELL) target = pk.target;   // 還在追的目標先不放
  pk.target = target;
  if (target) {
    const d = Math.hypot(target.x - e.x, target.y - e.y), see = hasLineOfSight(e.x, e.y, target.x, target.y);
    if (see && d <= cfg.shootRange * CELL) {
      if (d < cfg.keepDistance * CELL) enemyBackOff(e, target, dt, cfg.retreatSpeedMul);   // 太近：往後飄（背後是牆就繞出去，js/enemy-ai.js）
      if (pk.cd <= 0) { pk.windup = cfg.windup; pk.shotTarget = { x: target.x, y: target.y }; }   // 開始蓄力（手上的珍珠會閃光）
      return;
    }
    // 看不到或太遠：慢慢飄過去
    const [gc, gr] = cellAt(target.x, target.y);
    const nav = enemyNavigate(e, gc, gr, dt, 'pearl:' + gc + ',' + gr, true);
    if (nav.blocker) enemyAttackObstacle(e, nav.blocker, dt);
    return;
  }
  // 沒有目標：地圖要怪物去打基地就往基地飄（js/enemy-ai.js），不然發呆一下、慢慢飄到附近
  if (typeof enemyIdleSeekBase === 'function' && enemyIdleSeekBase(e, dt)) { pk.spot = null; return; }
  if (pk.spot) {
    const moved = moveEnemyToward(e, pk.spot, dt * cfg.wanderSpeedMul);
    if (!moved || Math.hypot(pk.spot.x - e.x, pk.spot.y - e.y) <= 3) { pk.spot = null; pk.wait = cfg.idleMin + Math.random() * (cfg.idleMax - cfg.idleMin); }
    return;
  }
  pk.wait -= dt;
  if (pk.wait <= 0) { pk.spot = shooterWanderSpot(e); pk.wait = cfg.idleMin + Math.random() * (cfg.idleMax - cfg.idleMin); }
}

// ---- 閉殼：每幀檢查這幀有沒有被打（game.js 在結算死亡前呼叫）----
// 被打到：閉起來（第一下照常受傷）；已經閉著：受到的傷害 × PEARL_SHELL.defense；每被打一下就重新計時
function pearlShellArmor() {
  for (const e of G.enemies) {
    if (e.behavior !== 'shooter' || e.dead || !e.art || !e.art.shell) continue;
    if (e.pearlBoss) { pearlBossArmor(e); continue; }   // 珍珠大童：自己的閉殼規則（js/pearl-elder.js）
    if (e.pkHp == null || e.hp > e.pkHp) { e.pkHp = e.hp; continue; }
    const lost = e.pkHp - e.hp;
    if (lost > 0) {
      if (!e.pk) e.pk = { cd: 1, wait: 0, bob: 0 };
      if (e.pk.shellT > 0) e.hp = e.pkHp - lost * PEARL_SHELL.defense;   // 閉著：很硬
      else {   // 剛被打到：閉起來
        e.pk.vz = 0; e.pk.landed = false;
        G.effects.push({ ring: true, x: e.x, y: e.y - (e.slimeLift || 0) - 20, r: 4, r2: 22, life: .18, life0: .18, color: '#f4eef8' });
        if (typeof sfxAt === 'function') sfxAt('knock2', e.x, e.y, .45, 'pearl-shell-close');
      }
      e.pk.shellT = PEARL_SHELL.reopen;
    }
    e.pkHp = e.hp;
  }
}

// ---- 噴珍珠：直線飛，打到人／建築／牆就停 ----
function firePearls(e, target) {
  const cfg = shooterCfg(e), hand = pearlHandPos(e);
  const base = Math.atan2(target.y - hand.y, target.x - hand.x);
  const flyT = Math.max(.15, Math.hypot(target.x - hand.x, target.y - hand.y) / cfg.pearlSpeed);
  const vz = (PEARL_HIT.bodyZ - hand.z) / flyT;   // 每秒往下（或往上）飄多少，飛到目標時剛好在身體中段
  const n = Math.max(1, Math.round(cfg.pearlCount));
  for (let i = 0; i < n; i++) {
    const a = base + (n > 1 ? (i / (n - 1) - .5) * cfg.pearlSpread * Math.PI / 180 : 0);
    (G.pearls = G.pearls || []).push({ x: hand.x, y: hand.y, z: hand.z, vx: Math.cos(a) * cfg.pearlSpeed, vy: Math.sin(a) * cfg.pearlSpeed, vz,
      left: (cfg.shootRange + 2) * CELL, owner: e, floor: actorFloor(e), spin: Math.random() * 6, trail: [] });
  }
  G.effects.push({ ring: true, x: hand.x, y: hand.y - hand.z, r: 3, r2: 14, life: .16, life0: .16, color: '#ffffff' });   // 噴出的白光
  if (typeof sfxAt === 'function') sfxAt('pearlShot', e.x, e.y, .8, 'pearl-shot');
}
function pearlBurst(x, y, z, color = '#f4f1ff') {   // 珍珠碎掉：小白圈＋幾顆亮點
  G.effects.push({ ring: true, x, y: y - z, r: 2, r2: 16, life: .2, life0: .2, color });
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 80;
    G.effects.push({ particle: true, kind: 'spark', x, y: y - z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.5 + Math.random() * 1.6, life: .18 + Math.random() * .12, life0: .3, color: i % 2 ? '#ffffff' : '#e6dcff' });
  }
}
function pearlHitPlayer(pearl) {
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(G.player)) return;   // 剛被打過：短暫無敵（js/combat-feel.js）
  const p = G.player, e = pearl.owner, dmg = Math.round((typeof equipPlayerDamage === 'function' ? equipPlayerDamage(e.playerDamage ?? 8) : e.playerDamage ?? 8));
  p.hp = Math.max(0, p.hp - dmg);
  p.hitT = .35; p.underAttackT = 5; p.lastAttacker = e;
  G.damageVignetteT = .35;
  flashDmg('-' + dmg, p.x, p.y - 46, '#ff6b6b'); addShake(2);
  if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被' + monsterNameOf(e) + '的珍珠打中'); }
}
// 角色圖的透明度表（每張圖算一次）；file:// 開的頁面讀不到像素 → 用身體中間的方框代替
const pearlAlphaCache = new WeakMap();
function pearlSpriteAlpha(img) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  if (pearlAlphaCache.has(img)) return pearlAlphaCache.get(img);
  let a = null;
  try {
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    a = { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
  } catch (_) { a = null; }
  pearlAlphaCache.set(img, a);
  return a;
}
function pearlTowerFrame(t) {
  let set = typeof sentrySprites !== 'undefined' && sentrySprites[t.type];
  if (t.type === 'red' && t.shieldMode && !MAP_SAFE && !t.berserk && typeof redShieldSprites !== 'undefined' && redShieldSprites.front) set = redShieldSprites;
  return set ? pickCharacterFrame(set, t) : null;
}
// 珍珠的圖有沒有碰到角色的圖（角色圖的位置跟 js/render.js 的 drawPlayer／drawTower 一樣：寬高 drawSize、底邊在腳底下 18 像素）
function pearlTouches(pl, a, img) {
  if (Math.abs(pl.y - a.y) > PEARL_HIT.depth) return false;
  const size = PLAYER.drawSize, left = a.x - size / 2, top = a.y - size + 18;
  const px = pl.x, py = pl.y - pl.z, R = PEARL_HIT.r;
  if (px + R < left || px - R > left + size || py + R < top || py - R > top + size) return false;
  const al = pearlSpriteAlpha(img);
  for (const [ox, oy] of PEARL_PROBE) {
    const x = px + ox * R, y = py + oy * R;
    if (x < left || x >= left + size || y < top || y >= top + size) continue;
    if (!al) { if (Math.abs(x - a.x) < size * .22 && y > top + size * .2) return true; continue; }
    const ix = Math.floor((x - left) / size * al.w), iy = Math.floor((y - top) / size * al.h);
    if (al.data[(iy * al.w + ix) * 4 + 3] > 80) return true;
  }
  return false;
}
const PEARL_PROBE = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), ...Array.from({ length: 4 }, (_, i) => [Math.cos(i * Math.PI / 2 + Math.PI / 4) * .5, Math.sin(i * Math.PI / 2 + Math.PI / 4) * .5])];
function updatePearls(dt) {
  if (!G.pearls || !G.pearls.length) { if (G.pearlBits) updatePearlBits(dt); return; }
  for (const pl of G.pearls) {
    setFloorCtxTo(pl.floor);   // 珍珠照丟出來時在幾樓判斷牆、建築（js/pathfinding.js）
    pl.spin += dt * 9;
    pl.trail.push({ x: pl.x, y: pl.y - pl.z }); if (pl.trail.length > 5) pl.trail.shift();
    let move = Math.hypot(pl.vx, pl.vy) * dt;
    const ux = pl.vx / Math.hypot(pl.vx, pl.vy), uy = pl.vy / Math.hypot(pl.vx, pl.vy);
    while (move > 0 && !pl.done) {
      const s = Math.min(5, move); move -= s; pl.left -= s;
      pl.x += ux * s; pl.y += uy * s;
      if (pl.vz) pl.z = Math.max(PEARL_HIT.minZ, pl.z + pl.vz * s / Math.hypot(pl.vx, pl.vy));
      const [c, r] = cellAt(pl.x, pl.y);
      if (!inGrid(c, r) || isWall(c, r)) { pl.done = true; pearlBurst(pl.x, pl.y, pl.z); break; }
      if (typeof bigPearlCatch === 'function' && bigPearlCatch(pl)) { pl.done = true; pearlBurst(pl.x, pl.y, pl.z); break; }   // 打到珍珠大童的大珍珠：被擋下來（js/pearl-elder.js）
      const blocker = enemyBarrierAt(c, r);
      if (blocker) {
        pl.done = true; pearlBurst(pl.x, pl.y, pl.z);
        if (G.enemies.includes(pl.owner)) { pl.owner.atkCd = 0; enemyAttackObstacle(pl.owner, blocker, 0); }
        break;
      }
      const p = G.player;
      if (p && p.hp > 0 && !p.sitting && onFloor(pl.floor, p) && pearlTouches(pl, p, pickCharacterFrame(playerSprites, p))) {
        pl.done = true; pearlBurst(pl.x, pl.y, pl.z); pearlHitPlayer(pl);
        playPlayerHit(1, true);   // 溫特被珍珠打中
        break;
      }
      for (const t of G.towers) {
        if (t.hp <= 0 || t.berserk || t.eatenBy || !onFloor(pl.floor, t) || !pearlTouches(pl, t, pearlTowerFrame(t))) continue;
        pl.done = true; pearlBurst(pl.x, pl.y, pl.z);
        pl.owner.atkCd = 0; enemyAttackSentry(pl.owner, t, 0);
        if (typeof sfxAt === 'function') sfxAt('pearlHit', pl.x, pl.y, .9, 'pearl-hit');
        break;
      }
      if (!pl.done && pl.left <= 0) { pl.done = true; pearlBurst(pl.x, pl.y, pl.z); }   // 飛到盡頭碎掉
    }
  }
  clearFloorCtx();
  G.pearls = G.pearls.filter(pl => !pl.done);
  if (G.pearlBits) updatePearlBits(dt);
}

// ---- 繪圖 ----
// 選圖：閉殼時用閉起來的貝殼；生氣用紅眼圖；每隔幾秒眨一次眼（半閉→閉→半閉）
function shooterFrame(e) {
  const art = e.art || {}, angry = pearlAngry() || !!(e.pearlBoss && e.eliteAwake);   // 珍珠大童：BOSS 戰中用生氣的圖
  if (e.pk && e.pk.shellT > 0 && art.shell) return art.shell;
  const now = performance.now() / 1000;
  if (e.blinkAt == null) e.blinkAt = now + 1 + Math.random() * 3;
  let t = now - e.blinkAt;
  if (t > .3) { e.blinkAt = now + 2 + Math.random() * 3.5; t = -1; }
  const open = angry ? art.angry || art.normal : art.normal;
  const half = angry ? art.angryHalf || art.half : art.half;
  if (t < 0) return open || e.sprite;
  if (t < .07 || t > .23) return half || open || e.sprite;
  return art.closed || half || open || e.sprite;
}
const pearlImg = file => monsterImage(file || 'images/monster/pearl-kid/pearl.png');
// 角色上層：飛行中的珍珠＋蓄力時手上珍珠的閃光
function drawPearls(ctx) {
  for (const e of G.enemies) {   // 蓄力：手上的珍珠亮起十字閃光
    if (!(e.pk && e.pk.windup > 0) || e.hp <= 0 || !isVisible(e.x, e.y)) continue;
    const hand = pearlHandPos(e), cfg = shooterCfg(e);
    const k = 1 - e.pk.windup / cfg.windup, x = hand.x, y = hand.y - hand.z;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const R = 6 + 10 * k, g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(255,255,255,${(.5 + .5 * k).toFixed(2)})`); g.addColorStop(1, 'rgba(220,210,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${(.6 + .4 * k).toFixed(2)})`;
    ctx.fillRect(x - 10 * k, y - .75, 20 * k, 1.5); ctx.fillRect(x - .75, y - 10 * k, 1.5, 20 * k);
    ctx.restore();
  }
  for (const pl of G.pearls || []) {
    if (!isVisible(pl.x, pl.y)) continue;
    const img = pearlImg(pl.owner && pl.owner.art && pl.owner.art.pearl);
    ctx.save();
    ctx.globalAlpha = .28; ctx.fillStyle = '#071015';   // 地上的影子
    ctx.beginPath(); ctx.ellipse(pl.x, pl.y + 8, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';           // 白色拖尾
    pl.trail.forEach((q, i) => { ctx.globalAlpha = (i + 1) / pl.trail.length * .35; ctx.fillStyle = '#e8e2ff'; ctx.beginPath(); ctx.arc(q.x, q.y, 2 + i * .6, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (img.complete && img.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      ctx.translate(pl.x, pl.y - pl.z); ctx.rotate(pl.spin);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    }
    ctx.restore();
  }
  for (const b of G.pearlBits || []) {   // 死掉時滾出來的珍珠
    if (!isVisible(b.x, b.y)) continue;
    const img = pearlImg(b.file);
    ctx.save(); ctx.globalAlpha = Math.min(1, b.life / .6);
    if (img.complete && img.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.translate(b.x, b.y - b.z); ctx.rotate(b.spin); ctx.scale(.8, .8); ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2); }
    ctx.restore();
  }
}

// ---- 死亡：掉到地上、珍珠滾出來、變暗淡出 ----
function pushDropCorpse(e) {
  const img = monsterImage((e.art && e.art.closed) || shooterFrame(e));   // 死掉時閉上眼睛
  (G.fxCorpses = G.fxCorpses || []).push({ floor: actorFloor(e), drop: true, img, x: e.x, y: e.y, z: e.slimeLift || 0, vz: 0,
    w: e.drawWidth || PEARL_ART_W, h: e.drawHeight || PEARL_ART_H, t: 0, life: DISSOLVE.start + DISSOLVE.spread + DISSOLVE.life + .05, pearl: e.art && e.art.pearl });
}
function updateDropCorpse(c, dt) {   // 由 combat-feel.js 的屍體更新呼叫
  if (c.z > 0) { c.vz -= 600 * dt; c.z = Math.max(0, c.z + c.vz * dt); }
  if (!c.landed && c.z <= 0) {
    c.landed = true; c.landT = c.t;
    if (c.noBits) return;   // 葫蘆猴：沒有珍珠滾出來（js/gourd-monkey.js）
    G.effects.push({ ring: true, x: c.x, y: c.y + 10, r: 6, r2: 32, life: .3, life0: .3, color: '#c9c2b0' });
    G.pearlBits = G.pearlBits || [];
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 60;
      G.pearlBits.push({ x: c.x, y: c.y + 4, floor: c.floor || 1, z: 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, vz: 70 + Math.random() * 60, spin: 0, life: 2.2, file: c.pearl });
    }
    if (typeof sfxAt === 'function') sfxAt('pearlHit', c.x, c.y, .7, 'pearl-drop');
  }
}
function updatePearlBits(dt) {
  for (const b of G.pearlBits) {
    b.life -= dt; b.spin += (Math.hypot(b.vx, b.vy) / 6) * dt;
    if (b.z > 0 || b.vz > 0) { b.vz -= 420 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.z === 0 && b.vz < 0) b.vz = Math.abs(b.vz) > 60 ? -b.vz * .35 : 0; }
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    if (!onFloorDo(b.floor || 1, () => enemyBlocked(nx, ny))) { b.x = nx; b.y = ny; } else { b.vx *= -.4; b.vy *= -.4; }   // 照珍珠滾在那一層的牆（js/pathfinding.js）
    b.vx *= Math.pow(.25, dt); b.vy *= Math.pow(.25, dt);   // 在地上滾慢下來
  }
  G.pearlBits = G.pearlBits.filter(b => b.life > 0);
}
// ---- 瓦解：變黑之後，從頭頂開始碎成小方塊，往下崩落、在腳邊堆成一攤灰再淡掉，腳下揚起灰塵（珍珠小童、葫蘆猴共用）----
// start：死後幾秒開始瓦解；spread：從頭頂碎到底部要幾秒；life：每一塊從碎開到消失最多幾秒（掉下去＋在地上淡掉）
// block：碎塊大小（原圖像素）；gravity：碎塊往下掉的重力；fade：落地後幾秒淡掉；pile：落地時往前後散開幾像素
const DISSOLVE = { start: 1.15, spread: .8, life: 1.4, block: 3, dark: .9, gravity: 700, fade: .5, pile: 6 };
// 碎塊往下掉：算出落到地上的時間（y 往下為正，腳底＝0）
function dissolveFall(ch) {
  const g = DISSOLVE.gravity, dy = ch.gy - ch.y;
  ch.tl = dy <= 0 ? 0 : (-ch.vy + Math.sqrt(ch.vy * ch.vy + 2 * g * dy)) / g;
  return ch;
}
const dissolveChunk = (x, y, color, h, c) => dissolveFall({ x, y, color, h,
  delay: h * DISSOLVE.spread + Math.random() * .18, vx: (Math.random() * 2 - 1) * 18, vy: Math.random() * 25, rot: Math.random(),
  gy: -DISSOLVE.block + (Math.random() * 2 - 1) * DISSOLVE.pile });
const dissolveCache = new Map();
function dissolveChunks(c) {   // 把這張圖切成小方塊（同一張圖只算一次）
  const key = c.img.src + '|' + c.w + 'x' + c.h;
  if (dissolveCache.has(key)) return dissolveCache.get(key);
  const cv = document.createElement('canvas'); cv.width = c.w; cv.height = c.h;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c.img, 0, 0, c.w, c.h);
  const B = DISSOLVE.block, out = [];
  let d;
  try { d = g.getImageData(0, 0, c.w, c.h).data; }
  catch (_) {
    // 直接雙擊 HTML（file://）開啟時，瀏覽器不准讀圖片像素：改成在橢圓範圍內撒碎塊，
    // 還沒碎掉的部分直接畫原圖（見 drawDissolve），外形一樣正確。
    out.approx = true;
    for (let by = 0; by < c.h; by += B) for (let bx = 0; bx < c.w; bx += B) {
      const nx = (bx + B / 2 - c.w / 2) / (c.w / 2), ny = (by + B / 2 - c.h * .55) / (c.h * .5);
      if (nx * nx + ny * ny > 1 || Math.random() < .35) continue;
      const v = 14 + Math.floor(Math.random() * 14);
      out.push(dissolveChunk(bx - c.w / 2, by - c.h, `rgb(${v},${v - 2},${v + 6})`, by / c.h, c));
    }
    dissolveCache.set(key, out);
    return out;
  }
  for (let by = 0; by < c.h; by += B) for (let bx = 0; bx < c.w; bx += B) {
    const cx = Math.min(c.w - 1, bx + 1), cy = Math.min(c.h - 1, by + 1), i = (cy * c.w + cx) * 4;
    if (d[i + 3] < 90) continue;
    const mix = v => Math.round(v * (1 - DISSOLVE.dark) + 9 * DISSOLVE.dark);   // 跟變黑後的顏色一致
    out.push(dissolveChunk(bx - c.w / 2, by - c.h, `rgb(${mix(d[i])},${mix(d[i + 1])},${mix(d[i + 2])})`, by / c.h, c));
  }
  dissolveCache.set(key, out);
  return out;
}
function drawDissolve(ctx, c) {
  const B = DISSOLVE.block, T = c.t - DISSOLVE.start, chunks = dissolveChunks(c);
  if (chunks.approx) {   // 備用做法：還沒碎掉的部分＝原圖＋變黑，從碎裂線以下照畫
    const line = Math.max(0, Math.min(1, T / DISSOLVE.spread)) * c.h;
    if (line < c.h) {
      ctx.save(); ctx.beginPath(); ctx.rect(-c.w / 2, -c.h + line, c.w, c.h - line); ctx.clip();
      ctx.globalAlpha = 1; ctx.drawImage(c.img, -c.w / 2, -c.h, c.w, c.h);
      const black = flashSprite(c.img, '#07090c');
      if (black) { ctx.globalAlpha = DISSOLVE.dark; ctx.drawImage(black, -c.w / 2, -c.h, c.w, c.h); }
      ctx.restore();
    }
  }
  for (const ch of chunks) {
    const age = T - ch.delay;
    if (age < 0) { if (chunks.approx) continue; ctx.globalAlpha = 1; ctx.fillStyle = ch.color; ctx.fillRect(ch.x, ch.y, B, B); continue; }   // 還沒碎到這裡
    // 往下掉（越掉越快）→ 落地後停在腳邊、慢慢淡掉
    const fallT = Math.min(age, ch.tl), onGround = age >= ch.tl;
    const fade = onGround ? (age - ch.tl) / DISSOLVE.fade : 0;
    if (fade >= 1) continue;
    const x = ch.x + ch.vx * fallT + (onGround ? ch.vx * .15 * Math.min(.3, age - ch.tl) : 0);
    const y = onGround ? ch.gy : ch.y + ch.vy * fallT + .5 * DISSOLVE.gravity * fallT * fallT;
    const s = onGround ? B * (1 - fade * .5) : B;
    ctx.globalAlpha = 1 - fade;
    ctx.fillStyle = age < .06 ? '#5e574d' : ch.color;   // 剛碎開時閃一下灰
    ctx.fillRect(x, y, s, s);
  }
  drawDissolveDust(ctx, c, T);
}
// 崩落時腳下揚起的灰塵：沿著身體寬度排幾團，慢慢變大、變淡
function drawDissolveDust(ctx, c, T) {
  const k = (T - .15) / (DISSOLVE.spread + DISSOLVE.life - .15);
  if (k <= 0 || k >= 1) return;
  const n = Math.max(3, Math.round(c.w / 18)), alpha = (k < .2 ? k / .2 : (1 - k) / .8) * .3;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - .5 : 0, px = u * c.w * .9 + Math.sin(i * 7.3) * 4, py = -4 - Math.abs(Math.sin(i * 3.1)) * 6 - k * 10;
    const r = (6 + c.w * .12) * (.5 + k * .9) * (.8 + Math.abs(Math.sin(i * 5.7)) * .4);
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(128,120,108,${alpha.toFixed(3)})`); g.addColorStop(1, 'rgba(128,120,108,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
}
function drawDropCorpse(ctx, c) {   // 由 combat-feel.js 的地面層呼叫
  ctx.translate(c.x, c.y + 13 - c.z);
  if (c.t >= DISSOLVE.start && c.img.width) { drawDissolve(ctx, c); return; }
  const squash = c.landed ? Math.max(0, 1 - (c.t - c.landT) / .15) * .15 : 0;   // 落地時壓扁一下
  ctx.scale(1 + squash, 1 - squash);
  if (c.img.width) {
    ctx.drawImage(c.img, -c.w / 2, -c.h, c.w, c.h);
    const black = flashSprite(c.img, '#07090c');
    if (black) { ctx.globalAlpha = Math.min(DISSOLVE.dark, Math.max(0, c.t - .2) / .9); ctx.drawImage(black, -c.w / 2, -c.h, c.w, c.h); }
  }
}
