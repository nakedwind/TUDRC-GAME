// ============================================================
//  油桶／油箱：可以破壞，被「會點火的人」打爆會爆炸並燃燒；
//  被怪物或其他人打壞則只會漏出一灘油汙，油汙之後被點火的人打到也會燒起來。
//  瓦斯爐（爐具）：被打壞就會爆炸，爆焰可燒死生命體、不留下火海；可以炸開異質礦物。
//  （數值集中在最上面，想調整改這裡就好）
// ============================================================

// 油桶被這些人打爆時會爆炸（其他人打壞只會漏油）；爆炸與火焰本身也會引燃（連鎖）。
// 實際上哨兵不會主動打油桶，只有玩家開槍、或安柏／希奧妮不小心波及（見下方 OIL_ACCIDENT）。
const OIL_IGNITERS = new Set(['player', 'eldrin', 'chris', 'amber', 'theonie', 'explosion', 'fire']);

// blast：爆炸半徑（格）與傷害；fire：爆炸後留下的火海（半徑、秒數、每秒傷害）；slick：沒爆炸時漏出的油汙（半徑、留多久）
// gas：瓦斯類，被誰打壞都會爆炸；breaksOre：爆炸能炸開異質礦物；boom：爆炸音效
const OIL_ITEMS = {
  // 露營燈可被射擊打破，只留下小火，不產生爆風或油汙。
  camping_lights: { name: '露營燈', smallFire: true, fire: { radius: .6, life: 2, dps: 5 } },
  // 三種的強弱：爐具（小爆炸、能炸礦）＜ 油箱 ＜ 油桶（最大最痛）
  deco_oil_drum: { name: '油桶', breaksOre: true, file: 'images/item-decorate/Oil_drum_V2.png',   // 最強：範圍、傷害、火海都最大
    alsoFiles: ['images/item-decorate/oil-drum.png', 'images/background/oil-drum.png'],   // 舊圖的路徑也當成油桶（打得爆）：瀏覽器暫存、舊存檔可能還記著舊路徑
    blast: { radius: 3.5, enemy: 150, sentry: 45, player: 40 },
    fire: { radius: 3.2, life: 6, dps: 18 },   // 打爆後的火海燒 6 秒（原本 12 秒）
    slick: { radius: 2, life: 300 } },   // 油汙留 5 分鐘
  deco_oil_tank: { name: '油箱', breaksOre: true, file: 'images/item-decorate/oil-tank.png',
    blast: { radius: 2, enemy: 60, sentry: 22, player: 20 },
    fire: { radius: 2, life: 4, dps: 10 },   // 打爆後的火海燒 4 秒（原本 8 秒）
    slick: { radius: 1, life: 300 } },   // 油汙留 5 分鐘
  deco_gasstove:  { name: '瓦斯爐', file: 'images/item-decorate/gasstove.png', gas: true, breaksOre: true, boom: 'smallBoom',   // 最弱：小範圍、低傷害，但炸得開礦物
    blast: { radius: 1, enemy: 20, sentry: 6, player: 5 } },
  deco_gasstove2: { name: '瓦斯爐', file: 'images/item-decorate/gasstove02.png', gas: true, breaksOre: true, boom: 'smallBoom',
    blast: { radius: 1, enemy: 20, sentry: 6, player: 5 } },
};
// 油汙被點燃後的火海：半徑是油汙的幾倍、燒幾秒、每秒傷害
const SLICK_FIRE = { radiusMul: 1.15, life: 6, dps: 10 };   // 燒 6 秒（12 秒減半）
const FIRE_TICK = 1;   // 火海每隔幾秒燙一次（同時站在好幾片火裡也只吃最燙的那片）

const oilItem = o => o && OIL_ITEMS[o.type];
function oilItemByFile(file) {
  const f = String(file || '').replace(/\\/g, '/');
  return Object.entries(OIL_ITEMS).find(([, it]) => it.file === f || (it.alsoFiles || []).includes(f)) || null;
}
// 油桶站立的位置（最下面那一格的中心）
function oilCenter(o) {
  const [dx, dy] = obstacleOff(o);   // 地圖上微調過位置的油桶（js/maploader.js）
  return { x: OX + (o.c + (o.w || 1) / 2) * CELL + dx, y: OY + (o.r + (o.h || 1) - .5) * CELL + dy };
}
// 給玩家瞄準用的「假目標」：跟怪物一樣有 x／y／hp，打中時轉成對油桶的傷害
function oilProxy(o) {
  if (!o.proxy) { const p = oilCenter(o); o.proxy = { x: p.x, y: p.y, hp: 1, maxhp: 1, oilRef: o }; }
  return o.proxy;
}

// ---- 傷害油桶（source：'player'、哨兵種類、'monster'、'explosion'、'fire'…）----
function damageOil(o, amount, source) {
  if (!o || o.hp <= 0 || !G.obstacles.includes(o)) return;
  o.lastHitBy = source;
  o.hp -= amount; o.hitT = HIT_DUR;
  if (o.proxy) o.proxy.hp = 1;   // 假目標的血量不會真的減少
  // 連鎖引爆（別的爆炸、地雷、安柏／希奧妮波及）會打 9999 讓油桶一下就爆：這種不飄數字，免得看起來像攻擊力 9999
  if (amount < 9999) flashDmg('-' + Math.round(amount), oilCenter(o).x, oilCenter(o).y - 30, '#ffb070');
  if (o.hp <= 0) destroyObstacleNow(o);
}
function destroyObstacleNow(o) {
  removeBarrier(o);   // removeBarrier 會呼叫 onObstacleRemoved → 決定爆炸或漏油
  for (const t of G.towers) { t.navPath = null; t.navGoal = null; t.navTimer = 0; }
  for (const e of G.enemies) { e.aiPath = null; e.aiGoal = null; e.aiRouteTimer = 0; }
  if (typeof computeFlow === 'function') computeFlow();
}
// build.js 的 removeBarrier 拆掉任何障礙物時都會呼叫這裡
function onObstacleRemoved(o) {
  const it = oilItem(o);
  if (!it) return;
  withBlastFloor(actorFloor(o), () => oilRemovedNow(o, it));   // 油桶在幾樓，爆炸、火海、油汙就在幾樓（js/pathfinding.js）
}
function oilRemovedNow(o, it) {
  if (o.proxy) { o.proxy.dead = true; o.proxy.hp = 0; }
  if (o.lastHitBy === 'demolish' || o.lastHitBy === 'eaten') return;   // 自己拆除、被虱目魚小子吃掉：安全移除，什麼都不會發生
  const p = oilCenter(o);
  if (it.smallFire) {
    addOilFire(p.x, p.y, it.fire.radius * CELL, it.fire.life, it.fire.dps);
    if (typeof burnLifePilesNear === 'function') burnLifePilesNear(p.x, p.y, it.fire.radius * CELL);
    return;
  }
  const boost = typeof buildBoost === 'function' ? buildBoost(o, 'dmg') : 1;   // 溫特蓋的油桶、油箱：建築等級越高，炸怪物越痛（js/build.js；只加怪物的傷害）
  if (it.gas || OIL_IGNITERS.has(o.lastHitBy)) oilExplode(p.x, p.y, boost === 1 ? it : { ...it, blast: { ...it.blast, enemy: it.blast.enemy * boost } });   // 瓦斯爐被誰打壞都會爆
  else addOilSlick(p.x, p.y, it.slick.radius * CELL, it.slick.life);
}

// ---- 爆炸 ----
// 被爆風震退（隊友、玩家）：閃紅、往外滑、跳傷害數字（滑行由 berserk-fx.js 的 updateKnockSlide 處理）
function blastPush(o, x, y, hurt, numY) {
  const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, dist = CELL * .9, T = .18;
  o.knockT = T; o.knockVX = dx / d * dist / T; o.knockVY = dy / d * dist / T;
  o.hitT = Math.max(o.hitT || 0, .32); o.hitColor = '#ff8a3a';
  flashDmg('-' + Math.round(hurt), o.x, o.y - numY, '#ff9a3c');
}
// 一口氣炸好幾個油桶／油箱（瓦斯爐不算）：畫面像電路不穩一樣閃黑（js/flicker-light.js 的 powerFlicker）
// 連鎖爆炸在 window 秒內接連發生都算同一波；這一波炸完才數：flicker 由多到少比對，炸幾個以上就閃幾下
// 只有溫特被震得夠大力才閃：這一波裡溫特感受到最大的搖晃要到 minShake 以上
//（爆炸的搖晃：shake＝正中心的強度，離溫特 SHAKE_FEEL.range〔6〕格內才會搖，越遠越小，6 格外完全不搖；畫面搖晃最大 16）
// 搖晃 13、門檻 8 ≈ 離爆炸約 3.5 格以內才會閃黑（剛好是油桶的爆炸範圍）
const OIL_POWER_FLICKER = { window: .25, flicker: [[5, 2], [3, 1]], shake: 13, minShake: 8 };
function oilShakeFelt(x, y) {   // 跟 js/combat-feel.js 的 nearbyImpact 同一套算法
  if (!G.player) return 0;
  const range = typeof SHAKE_FEEL !== 'undefined' ? SHAKE_FEEL.range : 6, d = Math.hypot(G.player.x - x, G.player.y - y) / CELL;
  return d > range ? 0 : OIL_POWER_FLICKER.shake * (.35 + .65 * (1 - d / range));
}
function countOilBurst(x, y, it) {
  if (it.gas) return;
  const W = OIL_POWER_FLICKER, wave = G.oilBurst || (G.oilBurst = { n: 0, shake: 0, timer: 0 });
  wave.n++; wave.shake = Math.max(wave.shake, oilShakeFelt(x, y));
  clearTimeout(wave.timer);
  wave.timer = setTimeout(() => {
    const hit = wave.shake >= W.minShake && W.flicker.find(([n]) => wave.n >= n);
    wave.n = 0; wave.shake = 0;
    if (hit && typeof powerFlicker === 'function') powerFlicker(hit[1]);
  }, W.window * 1000);
}
function oilExplode(x, y, it) {
  const B = it.blast, R = B.radius * CELL;
  countOilBurst(x, y, it);
  // 先播放，且每次爆炸使用獨立來源，避免連鎖爆炸被 70ms 去重吞音。
  G.oilExplosionSerial = (G.oilExplosionSerial || 0) + 1;
  if (typeof sfxAt === 'function') sfxAt(it.boom || (it === OIL_ITEMS.deco_oil_tank ? 'midBoom' : 'bigBoom'), x, y, .9, 'oil-boom-' + G.oilExplosionSerial);
  if (typeof rockBurstFx === 'function')   // 石礫、灰塵噴飛（js/gourd-monkey.js）；瓦斯爐威力小，噴一半
    rockBurstFx(x, y, it.gas ? { ...ROCK_BURST.oil, rocks: 10, dust: 6, dustRise: 2, size: .8 } : 'oil');
  damageCoresInBlast(x, y, R, B.enemy);
  if (typeof hitHangiCapsAt === 'function') hitHangiCapsAt(x, y, R);   // 爆炸波及順順宮帽：打開帽子
  for (const e of G.enemies) {
    if (e.dead || e.hp <= 0 || !blastHits(e)) continue;   // blastHits：不同樓層炸不到
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > R || !hasLineOfSight(x, y, e.x, e.y)) continue;
    const k = (1 - .4 * d / R) * (typeof elementHitMul === 'function' ? elementHitMul(e, 'blast') : 1);   // 越靠近中心越痛；水系怪物爆炸傷害 ×0.75（data/balance.js 的 ELEMENT_RULES）
    e.hp -= B.enemy * k; e.hitT = .2; e.hitColor = '#ff9a3c';
    if (it.fire || it.gas) e.fireHitAt = performance.now() / 1000;   // 油桶、油箱與爐具的爆焰都能燒死生命體
    flashDmg('-' + Math.round(B.enemy * k), e.x, e.y - 26, '#ff9a3c');
    enemyHitReact(e, x, y, true);
  }
  if (typeof burrowMouseBlast === 'function') burrowMouseBlast(x, y, R, B.enemy);   // 地底的版權老鼠被炸出地面（js/burrowing-mouse.js）
  for (const t of G.towers) {
    if (t.hp <= 0 || !blastHits(t)) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d > R || !hasLineOfSight(x, y, t.x, t.y)) continue;
    const def = Math.max(0, Math.min(.75, TYPES[t.type]?.defense || 0));
    const hurt = B.sentry * (1 - .4 * d / R) * (1 - def);
    t.hp = Math.max(0, t.hp - hurt);
    blastPush(t, x, y, hurt, 30);
    if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被爆炸波及'); }
  }
  const p = G.player;
  if (p && p.hp > 0 && blastHits(p)) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= R && hasLineOfSight(x, y, p.x, p.y)) {
      const hurt = (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(B.player * (1 - .4 * d / R)) : B.player * (1 - .4 * d / R));
      p.hp = Math.max(0, p.hp - hurt); G.damageVignetteT = .5;
      if (typeof playPlayerHit === 'function') playPlayerHit();   // 溫特被油桶／油箱／瓦斯爐的爆炸炸到：統一用溫特被打中的音效
      blastPush(p, x, y, hurt, 46);
      if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被' + ((it && it.name) || '油桶') + '的爆炸波及'); }
    }
  }
  // 連鎖：範圍內的其他油桶也被炸爆、油汙被點燃
  for (const o of [...G.obstacles]) {
    if (!oilItem(o) || o.hp <= 0 || !blastHits(o)) continue;
    const c = oilCenter(o);
    if (Math.hypot(c.x - x, c.y - y) <= R) damageOil(o, 9999, 'explosion');
  }
  for (const o of G.obstacles) {   // 地雷也會被引爆（油桶炸不開礦物，但可以引爆旁邊的地雷去炸）
    if (!o.trap || o.hp <= 0 || o.fuseT > 0 || !blastHits(o)) continue;
    const c = mineCenter(o); if (Math.hypot(c.x - x, c.y - y) <= R) o.fuseT = .15 + Math.random() * .1;
  }
  igniteSlicksNear(x, y, R);
  if (it.breaksOre && typeof blastOres === 'function') blastOres(x, y, R);   // 油桶、油箱、瓦斯爐爆炸皆可炸開附近異質礦物（js/ore.js）
  if (typeof blastWalls === 'function') blastWalls(x, y, R);   // 油桶、油箱、瓦斯爐都炸得開可炸開的牆（js/breakable-walls.js）
  if (typeof pearlBossBlast === 'function') pearlBossBlast(x, y, R);   // 也炸得開珍珠大童的貝殼（js/pearl-elder.js）
  if (it.fire) addOilFire(x, y, it.fire.radius * CELL, it.fire.life, it.fire.dps);
  if ((it.fire || it.gas) && typeof burnLifePilesNear === 'function') burnLifePilesNear(x, y, R);   // 爆焰燒掉生命體碎塊
  if ((it.fire || it.gas) && typeof cookFoodNear === 'function') cookFoodNear(x, y, R);   // 地上的食物烤熟（js/food.js）
  // 畫面：爆閃、雙層衝擊環、火星、碎片、黑煙、焦痕
  if (typeof addLightFlash === 'function') addLightFlash('explosion', x, y);
  if (typeof BLAST_FX_VERSION !== 'undefined' && BLAST_FX_VERSION === 2) {   // 特效 V2：瓦斯爐＜油箱＜油桶（js/blast-fx-v2.js）
    blastFxV2(x, y, it.gas ? 'stove' : it === OIL_ITEMS.deco_oil_tank ? 'tank' : 'drum');
  } else {   // 原本畫法（V1）
  G.effects.push({ fglow: true, x, y: y - 8, r0: 20, r1: R * 1.15, life: .45, life0: .45 });
  G.effects.push({ ring: true, x, y, r: 12, r2: R, life: .45, life0: .45, color: '#ff8a3a' });
  G.effects.push({ ring: true, x, y, r: 6, r2: R * .6, life: .3, life0: .3, color: '#fff0c0' });
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, sp = 100 + Math.random() * 170;
    G.effects.push({ ember: true, spark: true, x, y: y - 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 40,
      r: 1.5 + Math.random() * 3, life: .4 + Math.random() * .4, life0: .8 });
  }
  for (let i = 0; i < 6; i++) pushBlackSmoke(x + (Math.random() * 2 - 1) * R * .4, y - 10 - Math.random() * 10, true);
  for (let i = 0; i < 4; i++) spawnFlameBurst(x + (Math.random() * 2 - 1) * R * .35, y + (Math.random() * 2 - 1) * R * .2, 1.3);
  }
  addScorchMark(x, y + 6, R * .75, null, 'flame');
  nearbyImpact(x, y, OIL_POWER_FLICKER.shake, .08);
}
function damageCoresInBlast(x, y, radius, damage) {
  if (typeof damageFogCrystalsInBlast === 'function') damageFogCrystalsInBlast(x, y, radius, damage);   // 爆炸也會震碎霧樹的水晶（js/fog.js）
  for (const core of G.cores || []) {
    if (core.dead || core.hp <= 0 || core.hidden || core.carried || !blastHits(core) || (typeof poolCoreSubmerged === 'function' && poolCoreSubmerged(core))) continue;   // 泡在深水裡的核心：炸不到（js/pool-tide.js）   // 躲在順順宮帽裡、抱在珍珠大童身上：炸不到、燒不到（js/elite-cap-king.js、js/pearl-elder.js）；不同樓層炸不到
    const d = Math.hypot(core.x - x, core.y - y);
    if (d > radius || !hasLineOfSight(x, y, core.x, core.y)) continue;
    const hurt = damage * (1 - .4 * d / radius);
    wakeCore(core); core.lastHp = core.hp; core.hp = Math.max(0, core.hp - hurt);
    core.hitT = .2; flashDmg('-' + Math.round(hurt), core.x, core.y - 56, '#ff9a3c');
  }
}

// ---- 油汙 ----
function addOilSlick(x, y, r, life) {
  (G.oilSlicks = G.oilSlicks || []).push({ x, y: y + 6, floor: blastFloor, r, t: life, t0: life, shape: scorchShape(r, 20), ph: Math.random() * 6.28 });
  if (typeof sfxAt === 'function') sfxAt('knock2', x, y, .5, 'oil-leak');
}
function slickContains(s, x, y) { const dx = x - s.x, dy = (y - s.y) / .6; return dx * dx + dy * dy <= s.r * s.r; }
// 在 (x, y) 半徑 r 內碰到的油汙全部點燃
function igniteSlicksNear(x, y, r = 0) {
  if (typeof mothIgniteNear === 'function') mothIgniteNear(x, y, r);   // 人面蝶的鱗粉霧也會被點燃：粉塵爆炸（js/human-face-butterfly.js）
  if (!G.oilSlicks) return;
  for (const s of G.oilSlicks) {
    if (s.lit || s.t <= 0 || (blastFloor && s.floor && s.floor !== blastFloor)) continue;   // 不同樓層的油汙點不著
    if (Math.hypot(s.x - x, s.y - y) <= s.r + r) igniteSlick(s);
  }
}
function igniteSlick(s) {
  if (!s || s.lit) return;
  s.lit = true; s.t = 0;
  if (s.proxy) { s.proxy.dead = true; s.proxy.hp = 0; }
  withBlastFloor(s.floor, () => addOilFire(s.x, s.y, s.r * SLICK_FIRE.radiusMul, SLICK_FIRE.life, SLICK_FIRE.dps));   // 油汙在幾樓，火就在幾樓
  for (let i = 0; i < 3; i++) spawnFlameBurst(s.x + (Math.random() * 2 - 1) * s.r * .5, s.y + (Math.random() * 2 - 1) * s.r * .3, 1.1);
  if (typeof addLightFlash === 'function') addLightFlash('flame', s.x, s.y);
  if (typeof sfxAt === 'function') sfxAt('fireImpact', s.x, s.y, .7, 'oil-ignite');
  flash('起火了！', s.x, s.y - 30, '#ff9a3c');
}
// 玩家開槍：子彈飛行的線段穿過油汙就點燃
function igniteSlicksOnLine(x0, y0, x1, y1) {
  if (!G.oilSlicks) return;
  for (const s of G.oilSlicks) {
    if (s.lit || s.t <= 0) continue;
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((s.x - x0) * dx + (s.y - y0) * dy) / L2));
    if (Math.hypot(x0 + dx * k - s.x, y0 + dy * k - s.y) <= s.r * .9) igniteSlick(s);
  }
}

// ---- 火海 ----
// 這個點有沒有在燒著的火海裡（pad＝範圍外再多算幾像素）。火海是扁的橢圓：上下只有左右的 0.7 倍
// who：問的是誰（隊員、怪物、地上的食物…有 floor 的都行）；給了就只看同一層的火（陸橋上的火燒不到橋下）
function oilFireAt(x, y, pad = 0, who = null) {
  if (!G.oilFires) return null;
  for (const f of G.oilFires) if (f.t > 0 && (!who || fieldHits(f.floor, who)) && Math.hypot(x - f.x, (y - f.y) / .7) <= f.r + pad) return f;
  return null;
}
// ---- 希奧妮的火焰攻擊：打中的地方短暫算「有火」----
// 絲瓜藤（女王吊核心的藤、農田藤蔓）、森林垂吊藤蔓怕火時，除了火海也看這個（js/loofah-queen.js、js/vines.js）
// life：打中後幾秒內還算有火；minR：最小範圍（像素）；splashK：有範圍攻擊時，範圍的幾成算燒到
const FLAME_MARK = { life: .6, minR: 24, splashK: .6 };
function addFlameMark(x, y, splashPx = 0) {
  (G.flameMarks = G.flameMarks || []).push({ x, y, r: Math.max(FLAME_MARK.minR, splashPx * FLAME_MARK.splashK), until: performance.now() / 1000 + FLAME_MARK.life });
}
// 這個點有沒有火：火海，或是希奧妮剛燒過的地方（pad＝範圍外再多算幾像素）
function anyFireAt(x, y, pad = 0) {
  const f = oilFireAt(x, y, pad);
  if (f || !G.flameMarks || !G.flameMarks.length) return f;
  const now = performance.now() / 1000;
  G.flameMarks = G.flameMarks.filter(m => m.until > now);
  for (const m of G.flameMarks) if (Math.hypot(x - m.x, (y - m.y) / .7) <= m.r + pad) return m;
  return null;
}
function addOilFire(x, y, r, life, dps, foeDps = dps) {   // foeDps：燒怪物、核心的每秒傷害（燃燒彈比較燙，js/special-guns.js；沒給＝跟 dps 一樣）
  (G.oilFires = G.oilFires || []).push({ x, y, floor: blastFloor, r, t: life, t0: life, dps,   // floor：在幾樓燒（0＝不分）
    foeDps, flameT: 0, smokeT: 0 });
  for (const t of G.towers) { t.navPath = null; t.navGoal = null; t.navTimer = 0; }   // 哨兵重新找路，繞開剛燒起來的火
}

// ---- 火會照亮周圍（燃燒彈、油桶爆炸、油汙被點燃的火海都算）----
// 跟照明彈一樣算光源：火的周圍算「亮處」，隊員看得到、打得到那裡的怪物，怕黑的隊員也敢走進去。
// 照亮的半徑＝火海半徑 × scale ＋ extra（像素）；最後 1.5 秒火勢變小，光也跟著縮，最小剩 min 倍。
const FIRE_LIGHT = { scale: 1.5, extra: 90, min: .3 };
function oilFireLightSources() {   // 給 js/lighting.js 的 buildLights
  if (!G || !G.oilFires || !G.oilFires.length) return [];
  return G.oilFires.filter(f => f.t > 0).map(f => {
    const k = Math.max(FIRE_LIGHT.min, Math.min(1, f.t / 1.5, (f.t0 - f.t) / .2 + .5));   // 剛點著很快亮起來、快熄時變暗
    const l = { x: f.x, y: f.y, r: (f.r * FIRE_LIGHT.scale + FIRE_LIGHT.extra) * k };
    if (f.floor) l.floor = f.floor;   // 陸橋：火在幾樓就照幾樓（0＝不分，交給 lighting.js 看位置）
    return l;
  });
}

// ---- 哨兵不會主動打油桶或油汙（要不要射爆由玩家決定）----
// 但安柏、希奧妮攻擊怪物時，攻擊落點附近的油桶會被波及而立刻爆炸、油汙會被點燃（不小心的）。
// accidentRadius：落點周圍多少格內的油桶算被波及（有範圍攻擊時取範圍和這個值較大的那個）
const OIL_ACCIDENT = { types: new Set(['amber', 'theonie']), accidentRadius: 1.5 };
function onSentryHitOil(t, target, dmg, impact, splashR) {
  if (!OIL_ACCIDENT.types.has(t.type) || !impact) return;
  const R = Math.max(splashR || 0, OIL_ACCIDENT.accidentRadius * CELL);
  for (const o of [...G.obstacles]) {
    if (!oilItem(o) || o.hp <= 0) continue;
    const c = oilCenter(o);
    if (Math.hypot(c.x - impact.x, c.y - impact.y) <= R) damageOil(o, 9999, t.type);   // 火焰、雷電濺到油桶：一下就點著引爆
  }
  igniteSlicksNear(impact.x, impact.y, R);
}

// ---- 每幀更新（在 update 裡呼叫）----
function updateOil(dt) {
  if (G.oilSlicks) {
    for (const s of G.oilSlicks) if (!s.lit) s.t -= dt;
    G.oilSlicks = G.oilSlicks.filter(s => !s.lit && s.t > 0);
  }
  if (!G.oilFires || !G.oilFires.length) return;
  const fireDps = (o, foe) => {   // 站在哪幾片火裡 → 取最燙的那片；foe＝怪物、核心（用 foeDps）
    let best = 0;
    for (const f of G.oilFires) if (f.t > 0 && fieldHits(f.floor, o) && Math.hypot(o.x - f.x, (o.y - f.y) / .7) <= f.r) best =   // 不同樓層的火燒不到
      Math.max(best, foe ? (f.foeDps ?? f.dps) : f.dps);
    return best;
  };
  const fireTick = (o, foe) => {
    const dps = fireDps(o, foe);
    if (!dps) { o.fireT = FIRE_TICK * .5; return 0; }   // 踩進火裡 0.5 秒就開始燙
    o.fireT = (o.fireT ?? FIRE_TICK * .5) - dt;
    if (o.fireT > 0) return 0;
    o.fireT += FIRE_TICK;
    return dps * FIRE_TICK;
  };
  for (const core of G.cores || []) {
    if (core.dead || core.hp <= 0 || core.hidden || core.carried || (typeof poolCoreSubmerged === 'function' && poolCoreSubmerged(core))) continue;   // 泡在深水裡的核心：燒不到（js/pool-tide.js）   // 躲在順順宮帽裡、抱在珍珠大童身上：炸不到、燒不到（js/elite-cap-king.js、js/pearl-elder.js）
    const damage = fireTick(core, true); if (!damage) continue;
    wakeCore(core); core.lastHp = core.hp; core.hp = Math.max(0, core.hp - damage); core.hitT = .16;
    flashDmg('-' + Math.round(damage), core.x, core.y - 56, '#ff9a3c');
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d0 = fireTick(e, true); if (!d0) continue;
    const d = d0 * (typeof elementHitMul === 'function' ? elementHitMul(e, 'fire') : 1);   // 屬性相剋：水系火焰傷害 ×0.75、草系 ×1.25（data/balance.js 的 ELEMENT_RULES）
    e.hp -= d; e.fireDmg = (e.fireDmg || 0) + d; e.hitT = Math.max(e.hitT || 0, .16); e.hitColor = '#ff8a3a'; e.fireHitAt = performance.now() / 1000;   // 被火燒到（生命體會被燒死）
    flashDmg('-' + Math.round(d), e.x, e.y - 26, '#ff9a3c');
  }
  for (const t of G.towers) {
    if (t.hp <= 0) continue;
    if (typeof sentryFireTrait === 'function' && sentryFireTrait(t) === 'immune') continue;   // 希奧妮不怕火
    const d = fireTick(t); if (!d) continue;
    const def = Math.max(0, Math.min(.75, TYPES[t.type]?.defense || 0)), hurt = d * (1 - def) * squadFireMul(t) * (typeof difficultyHazardMul === 'function' ? difficultyHazardMul() : 1);   // 隊員穿防火鞋也減傷（js/equipment.js）；× 難度的「火燒、摔傷」
    t.hp = Math.max(0, t.hp - hurt); t.hitT = Math.max(t.hitT || 0, .2); t.hitColor = '#ff8a3a';
    flashDmg('-' + Math.round(hurt), t.x, t.y - 30, '#ff9a3c');
    if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被火燒傷'); }
  }
  const p = G.player;
  if (p && p.hp > 0) {
    const d = fireTick(p);
    if (d) {
      const hurt = (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(d) : d) * (typeof equipFireMul === 'function' ? equipFireMul() : 1) * (typeof difficultyHazardMul === 'function' ? difficultyHazardMul() : 1);   // 防火鞋（js/equipment.js）；× 難度的「火燒、摔傷」
      p.hp = Math.max(0, p.hp - hurt); p.hitT = Math.max(p.hitT || 0, .3); G.damageVignetteT = Math.max(G.damageVignetteT || 0, .35);
      if (typeof playPlayerHit === 'function') playPlayerHit(.55);   // 站在火裡被燙：每燙一次小聲響一下
      flashDmg('-' + Math.round(hurt), p.x, p.y - 46, '#ff9a3c');
      if (p.hp <= 0 && !G.over) { flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被火燒傷'); }
    }
  }
  for (const f of G.oilFires) {
    f.t -= dt;
    // 火會延燒：碰到的油汙被點燃、碰到的油桶被燒爆（只延燒同一層）
    withBlastFloor(f.floor, () => {
      igniteSlicksNear(f.x, f.y, f.r * .6);
      if (typeof burnLifePilesNear === 'function') burnLifePilesNear(f.x, f.y, f.r * .8);   // 生命體碎掉的那堆在火裡：燒成灰
      for (const o of [...G.obstacles]) {
        if (!oilItem(o) || o.hp <= 0 || !blastHits(o)) continue;
        const c = oilCenter(o);
        if (Math.hypot(c.x - f.x, c.y - f.y) <= f.r) damageOil(o, 30 * dt, 'fire');
      }
    });
    // 火焰、黑煙
    const k = Math.min(1, f.t / 1.5);   // 最後 1.5 秒火勢變小
    if (typeof FIRE_FX_VERSION !== 'undefined' && FIRE_FX_VERSION === 2) {   // 火焰 V2：一片營火畫法的火海（js/fire-fx-v2.js）
      if (!f.v2) f.v2 = fireV2Pool(f.x, f.y, f.r);
      f.v2.power = f.t > .3 ? (.35 + .65 * k) : 0;
      if (f.t <= 0) f.v2.life = f.v2.t;   // 火熄了：不再冒新的火，剩下的煙、火屑自己散掉
    } else {   // 原本畫法（V1）
    f.flameT -= dt;
    if (f.flameT <= 0 && f.t > .3) {
      f.flameT = (.1 + Math.random() * .12) / Math.max(.4, k);
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * f.r * .85;
      spawnFlameBurst(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * .6, .55 + .45 * k);
    }
    f.smokeT -= dt;
    if (f.smokeT <= 0 && f.t > .3) {
      f.smokeT = .25 + Math.random() * .25;
      pushBlackSmoke(f.x + (Math.random() * 2 - 1) * f.r * .6, f.y - 8, false);
    }
    }
    if (f.t <= 0 && !f.scorched) { f.scorched = true; addScorchMark(f.x, f.y, f.r * .9, null, 'flame'); }
  }
  G.oilFires = G.oilFires.filter(f => f.t > 0);
}

// ---- 繪製（地面層：油汙、火海底下的橘光）----
function drawOilGround(ctx) {
  if (G.oilSlicks) for (const s of G.oilSlicks) {
    if (fxSkip(s.floor)) continue;   // 陸橋補畫時跳過橋下的
    const a = Math.min(1, s.t / 5) * Math.min(1, (s.t0 - s.t) / .4 + .2);   // 漏出時擴散、最後 5 秒淡掉
    const grow = Math.min(1, (s.t0 - s.t) / .6 + .3);
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, .6);
    const g = ctx.createRadialGradient(-s.r * .2, -s.r * .2, 0, 0, 0, s.r);
    // 半透明的藍色油汙（跟焦痕的深色分開，一眼就看得出是油）
    g.addColorStop(0, `rgba(60,150,255,${(.5 * a).toFixed(3)})`);
    g.addColorStop(.7, `rgba(35,115,245,${(.46 * a).toFixed(3)})`);
    g.addColorStop(1, `rgba(25,85,220,${(.36 * a).toFixed(3)})`);
    ctx.fillStyle = g; scorchPath(ctx, s.shape, grow); ctx.fill();
    ctx.strokeStyle = `rgba(170,215,255,${(.35 * a).toFixed(3)})`; ctx.lineWidth = 1.5; ctx.stroke();   // 淡淡的亮邊
    // 油膜的彩虹反光（緩慢流動），提醒玩家這灘油可以點燃
    const sh = performance.now() / 1400 + s.ph;
    const sg = ctx.createLinearGradient(-s.r, -s.r * .5, s.r, s.r * .5);
    sg.addColorStop(0, 'rgba(120,60,200,0)');
    sg.addColorStop(.5 + .3 * Math.sin(sh), `rgba(210,240,255,${(.3 * a).toFixed(3)})`);   // 流動的反光
    sg.addColorStop(1, 'rgba(230,150,60,0)');
    ctx.fillStyle = sg; scorchPath(ctx, s.shape, grow * .75); ctx.fill();
    ctx.restore();
  }
  if (G.oilFires) for (const f of G.oilFires) {
    if (fxSkip(f.floor)) continue;
    const k = Math.min(1, f.t / 1.5, (f.t0 - f.t) / .2);
    const flick = .85 + .15 * Math.sin(performance.now() / 70 + f.x);
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, .7);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.r);
    g.addColorStop(0, `rgba(255,180,70,${(.45 * k * flick).toFixed(3)})`);
    g.addColorStop(.6, `rgba(230,90,30,${(.3 * k * flick).toFixed(3)})`);
    g.addColorStop(1, 'rgba(120,30,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, f.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
