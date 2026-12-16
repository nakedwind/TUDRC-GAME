// ===== 蛇王（迴圈雙蛇）的招式：大叫震下落石 =====
// 蛇王大叫、畫面大震動 → 天花板一顆一顆掉東西下來（先出現影子，影子越來越深，時間到砸下來）。
// 掉下來的東西：
//   - 一般落石：砸到人會扣血（跟葫蘆猴王的落石一樣，圖大一點）
//   - 異質礦：落地碎掉，噴出異質碎片可以撿
//   - 補給：急救包、杏仁水，比較稀有的是異質急救包（落在地上，走過去撿）
//   - 特殊礦（碎片鑰匙的圖）：
//       橘・熾熱：落地燒 5 秒後爆炸（留一小片火海）
//       綠・力量：旁邊長出絲瓜藤（碰到會被抓起來），8 秒後礦和藤一起消失
//       藍・遺憾：落地碎掉，激起浪花把附近的人推開
//       黑・漆黑：礦留在地上、旁邊冒出一攤腐蝕液，8 秒後腐蝕液消失、礦才碎掉（怪物不會被腐蝕）
//       黃・溫暖：變成臨時光源，亮 8 秒
//       紫・寂靜：礦留在地上、展開時間凍結圈 4 秒，圈裡的我方（溫特、隊員）全部停住（怪物、幻影照常動），時間到礦才碎掉
//   特殊礦、異質礦碎掉時：礦的圖裂成好幾塊往外噴、落地彈一下淡掉（foShatter）
// 數值都在 js/final-fight.js 的 FINAL_FIGHT.rockfall／FINAL_FIGHT.oreFx（怪物編輯器「🐍 最終BOSS戰」可以改）。
// 必須在 js/final-fight.js 之後載入。
const FO_KINDS = ['burn', 'vine', 'wave', 'acid', 'light', 'freeze'];   // 跟 oreFx.weights 的順序一樣
const FO_ART = {   // 特殊礦的圖（碎片鑰匙）、每種的光暈顏色
  burn: { file: 'images/碎片鑰匙/burning-shard.png', glow: '#ff9a3c' },
  vine: { file: 'images/碎片鑰匙/power-shard.png', glow: '#7be36a' },
  wave: { file: 'images/碎片鑰匙/regret-shard.png', glow: '#8fdcff' },
  acid: { file: 'images/碎片鑰匙/black-shard.png', glow: '#a45cff' },
  light: { file: 'images/碎片鑰匙/warm-shard.png', glow: '#ffe27a' },
  freeze: { file: 'images/碎片鑰匙/quiet-shard.png', glow: '#c99bff' },
};
const FO_ORE_ART = 'images/item-obstacle/09-ore-small.png';   // 掉下來的異質礦
const foRand = (a, b) => a + Math.random() * (b - a);

// ---- 大叫：震動、預告，接著排好要掉的東西 ----
function foRockRoar(who) {
  const F = G.finalFight, R = FINAL_FIGHT.rockfall, c = ffBodyCenter();
  if (typeof finalBossThreat === 'function') finalBossThreat('both', R.roar + .3);   // 兩條蛇一起張嘴大叫
  ffSfx('snakeRoar', 1, 'ff-rock-roar', 'FINAL_BOSS');
  if (typeof sfxAt === 'function') sfxAt('bigBoom', c.x, c.y, .5, 'ff-rock-roar2');
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 520, life: .9, life0: .9, color: '#e0c9a0' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 300, life: .6, life0: .6, color: '#ffffff' });
  if (typeof addShake === 'function') addShake(R.shake);
  ffSfx('floorQuake', .8, 'ff-rock-quake');   // 地震的轟隆聲
  F.foRoar = { t: 0, shook: 0 };
  // 天花板灑下粉塵（預告：快掉東西了）
  if (typeof ffDust === 'function' && typeof cam !== 'undefined' && typeof viewW === 'function')
    for (let i = 0; i < 10; i++) ffDust(cam.x + Math.random() * viewW(), cam.y + Math.random() * viewH() * .6, 30 + Math.random() * 30, (Math.random() - .5) * 20, 40 + Math.random() * 30, .3, 2.4);
  foPlanRocks();
}
// 這一點能不能落東西：在地圖裡、不是牆、不在淹水的深水裡
function foSpotOk(x, y) {
  const [c, r] = cellAt(x, y);
  if (!inGrid(c, r) || isWall(c, r)) return false;
  if (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(x, y)) return false;
  return true;
}
// 排好這次要掉的東西：前 aimed 顆瞄準我方站的地方（一定是一般落石），其他落在我方附近，照機率決定是什麼
function foPlanRocks() {
  const F = G.finalFight, R = FINAL_FIGHT.rockfall, list = F.foRocks || (F.foRocks = []);
  const foes = [G.player, ...(G.towers || [])].filter(a => a && a.hp > 0 && (typeof ffInRange !== 'function' || ffInRange(a)));
  if (!foes.length) return;
  const n = Math.max(1, Math.round(R.count)), aimed = Math.min(Math.round(R.aimed), foes.length), placed = [];
  for (let i = 0; i < n; i++) {
    let x = null, y = null;
    for (let k = 0; k < 12; k++) {
      let tx, ty;
      if (i < aimed) { const a = foes[i]; tx = a.x + foRand(-14, 14); ty = a.y + foRand(-8, 8); }
      else { const a = foes[Math.floor(Math.random() * foes.length)], ang = Math.random() * Math.PI * 2, d = foRand(R.near, R.far) * CELL; tx = a.x + Math.cos(ang) * d; ty = a.y + Math.sin(ang) * d * .8; }
      if (!foSpotOk(tx, ty) || placed.some(p => Math.hypot(p.x - tx, p.y - ty) < CELL * 1.1)) continue;
      x = tx; y = ty; break;
    }
    if (x == null) continue;
    placed.push({ x, y });
    let kind = 'rock';
    if (i >= aimed) {
      const roll = Math.random();
      if (roll < R.ore) kind = 'ore';
      else if (roll < R.ore + R.item) kind = 'item';
      else if (roll < R.ore + R.item + R.special) kind = foPickSpecial();
    }
    const rec = { x, y, kind, t: -(R.roar + foRand(R.delay[0], R.delay[1])), seed: Math.random() * 9, spin: (Math.random() * 2 - 1) * 4 };
    if (kind === 'rock') { rec.art = ffFallRockPick(); rec.artMul = FF_FALL_ROCK_ART.mul; rec.size = R.size * foRand(.9, 1.2); }   // 大張的落石圖（js/final-fight.js 的 FF_FALL_ROCK_ART），artMul 縮回原本大小
    else if (kind === 'item') rec.item = Math.random() < R.rare ? 'anomaly-firstaid' : (Math.random() < .5 ? 'firstaid' : 'almond-water');
    list.push(rec);
  }
}
function foPickSpecial() {
  const W = FINAL_FIGHT.oreFx.weights || [], tot = FO_KINDS.reduce((s, k, i) => s + Math.max(0, W[i] ?? 1), 0);
  let r = Math.random() * (tot || 1);
  for (let i = 0; i < FO_KINDS.length; i++) { r -= Math.max(0, W[i] ?? 1); if (r <= 0) return FO_KINDS[i]; }
  return FO_KINDS[0];
}

// ---- 每幀（js/final-fight.js 的 updateFinalFight 呼叫）----
function finalOresStep(dt) {
  const F = G.finalFight; if (!F) return;
  const R = FINAL_FIGHT.rockfall;
  if (F.foRoar) {   // 大叫之後到最後一顆落地：畫面一直搖（地震），快結束時慢慢停
    F.foRoar.t += dt;
    const left = (F.foRocks || []).filter(k => !k.hit).length, q = R.quake ?? 9;
    const k = F.foRoar.t < R.roar ? .6 + .4 * F.foRoar.t / R.roar : left ? 1 : Math.max(0, 1 - (F.foRoar.fadeT = (F.foRoar.fadeT || 0) + dt) / .8);
    if (typeof addShake === 'function' && k > 0) addShake(q * k * (.8 + .2 * Math.random()));
    if (!left && F.foRoar.t > R.roar && k <= 0) F.foRoar = null;
  }
  for (const k of F.foRocks || []) {
    k.t += dt * (typeof timeScaleAt === 'function' ? timeScaleAt(k.x, k.y) : 1);   // 時間泥沼裡的落石慢慢掉
    if (k.hit || k.t < R.fall) continue;
    k.hit = true;
    foLand(k);
  }
  if (F.foRocks) F.foRocks = F.foRocks.filter(k => !k.hit);
  foGroundStep(dt);
}
// 落地：一般落石、異質礦、特殊礦都會砸人；補給不會
function foLand(k) {
  const R = FINAL_FIGHT.rockfall, F = G.finalFight;
  const sz = k.kind === 'rock' ? k.size : 1;
  if (typeof rockBurstFx === 'function') rockBurstFx(k.x, k.y, { rocks: k.kind === 'item' ? 2 : 8, speed: [40, 130], up: [90, 190], dust: 5, dustRise: 1, size: .85 * sz, spread: 14 });
  if (typeof ffDust === 'function') ffDust(k.x, k.y - 6, 26, 0, -12, .4, 1.1);
  if (k.kind !== 'item') {
    G.effects.push({ ring: true, x: k.x, y: k.y, r: 4, r2: R.radius * 1.3, life: .3, life0: .3, color: '#a8936c' });
    if (typeof bossImpact === 'function') bossImpact(k.x, k.y, 4, 0);
    if (typeof addShake === 'function') addShake(R.landShake ?? 6);   // 每顆砸到地上再震一下
    if (typeof sfxAt === 'function') sfxAt('gourdTossLand', k.x, k.y, .5, 'ff-rock');
    foHitArea(k.x, k.y, R.radius, R.playerDamage, R.sentryDamage, R.monsterDamage, '落石');
    // 一般落石落地：有 rockfall.block 那幾成變成擋路的大石頭（跟葫蘆猴王的同一套：2×2 格、怪物會去打、爆炸一炸就碎、留幾秒照葫蘆猴王 rocks.big.life）；
    // 落點有人、有東西放不下，或沒抽到的，才照 rubbleKeep 的機率留一塊不擋路的碎石
    const blocked = k.kind === 'rock' && Math.random() < (R.block ?? 0) && gkPlaceBoulder({ x: k.x, y: k.y, floor: gkRockFloor(k.x, k.y), art: ROCK_ART.big[Math.floor(Math.random() * ROCK_ART.big.length)] });
    if (k.kind === 'rock' && !blocked && Math.random() < (FINAL_FIGHT.rubbleKeep ?? 1)) { F.rubble.push({ x: k.x, y: k.y, file: k.art, sc: k.size * .75 * (k.artMul || 1), flip: Math.random() < .5, rot: 0, life: 30, life0: 30 }); if (F.rubble.length > 160) F.rubble.shift(); }
  } else if (typeof sfxAt === 'function') sfxAt('knock2', k.x, k.y, .5, 'ff-item-drop');
  if (k.kind === 'ore') {   // 異質礦：碎掉噴出碎片
    foShatter(FO_ORE_ART, k.x, k.y, '#c78bff', k.seed);
    if (typeof addLightFlash === 'function') addLightFlash('core', k.x, k.y, .6);
    if (typeof dropShard === 'function') for (let i = 0; i < Math.max(1, Math.round(R.oreShards)); i++) dropShard(k.x, k.y - 4, 1, 0);
  } else if (k.kind === 'item') {
    (G.groundItems = G.groundItems || []).push({ id: k.item, qty: 1, x: k.x, y: k.y, at: performance.now() / 1000, floor: 0 });
  } else if (FO_ART[k.kind]) foSpecialLand(k);
}
// 砸到一圈：溫特、隊員、怪物（不分敵我；蛇王本人、核心柱不會）
function foHitArea(x, y, r, pDmg, sDmg, mDmg, how) {
  const p = G.player, hits = a => (typeof blastHits !== 'function' || blastHits(a)) && !(typeof finalEscapeSafe === 'function' && finalEscapeSafe(a));   // 崩塌時躲進列車車廂裡的人：落石打不到（js/final-collapse.js）
  const dm = v => typeof difficultyDamage === 'function' ? difficultyDamage(v, true) : v;
  if (p && p.hp > 0 && hits(p) && Math.hypot(p.x - x, p.y - y) <= r + 10) ffHitPlayer(p, dm(pDmg), how);
  for (const t of G.towers || []) if (t.hp > 0 && hits(t) && Math.hypot(t.x - x, t.y - y) <= r + 8) ffHitSentry(t, dm(sDmg));
  for (const m of G.enemies || []) {
    if (m.dead || m.hp <= 0 || m.finalBoss || m.finalPillar || !hits(m) || Math.hypot(m.x - x, m.y - y) > r + (m.drawWidth || 40) * .25) continue;
    m.hp -= mDmg; m.hitT = .2; m.hitColor = '#c8b590';
    if (typeof flashDmg === 'function') flashDmg('-' + mDmg, m.x, m.y - 26, '#e0c890');
    if (typeof enemyHitReact === 'function') enemyHitReact(m, x, y, true);
  }
}

// ---- 特殊礦：落地之後 ----
// G.finalFight.foGround：留在地上的特殊礦 { kind, x, y, t, life, ... }
function foSpecialLand(k) {
  const F = G.finalFight, O = FINAL_FIGHT.oreFx, list = F.foGround || (F.foGround = []);
  const g = { kind: k.kind, x: k.x, y: k.y, t: 0, seed: k.seed };
  G.effects.push({ ring: true, x: k.x, y: k.y, r: 4, r2: 60, life: .45, life0: .45, color: FO_ART[k.kind].glow });
  if (k.kind === 'burn') { g.life = O.burn; }
  else if (k.kind === 'vine') { g.life = O.vineLife; foGrowVines(g); }
  else if (k.kind === 'wave') { g.life = .01; g.shattered = true; foWave(g); foShatter(FO_ART.wave.file, g.x, g.y, FO_ART.wave.glow, g.seed); }   // 落地就碎掉激起浪花
  else if (k.kind === 'acid') { g.life = O.acidLife; foAcid(g); }   // 礦留在地上，腐蝕液消失時才碎掉
  else if (k.kind === 'light') { g.life = O.light; }
  else if (k.kind === 'freeze') { g.life = O.freeze; g.r = O.freezeR * CELL; if (typeof sfxAt === 'function') sfxAt('timeTickSlow', g.x, g.y, .6, 'fo-freeze'); }
  list.push(g);
}
function foGroundStep(dt) {
  const F = G.finalFight, O = FINAL_FIGHT.oreFx, list = F.foGround;
  foShardsStep(dt);
  foFreezeNotice();
  if (!list || !list.length) { foVinesStep(dt); return; }
  for (const g of list) {
    g.t += dt;
    if (g.kind === 'burn') {   // 燒著：一直冒火，時間到爆炸
      g.flameT = (g.flameT || 0) - dt;
      if (g.flameT <= 0 && typeof spawnFlameBurst === 'function') { g.flameT = Math.max(.06, .22 - g.t / g.life * .16); spawnFlameBurst(g.x + foRand(-8, 8), g.y - 8, .5 + g.t / g.life * .5); }
      if (g.t >= g.life && !g.done) { g.done = true; foBurnBlast(g); }
    }
    if (g.t >= g.life) g.done = true;
    if (g.done && !g.shattered) { g.shattered = true; foShatter(FO_ART[g.kind].file, g.x, g.y, FO_ART[g.kind].glow, g.seed); }   // 效果結束：礦碎掉
  }
  F.foGround = list.filter(g => !g.done);
  foVinesStep(dt);
}
// 橘・熾熱：爆炸＋小火海（用油桶的爆炸）
function foBurnBlast(g) {
  const O = FINAL_FIGHT.oreFx;
  const it = { name: '熾熱的礦石', blast: { radius: O.blast, enemy: O.blastEnemy, sentry: O.blastSentry, player: O.blastPlayer }, fire: O.fire > 0 ? { radius: O.fire, life: O.fireLife, dps: O.fireDps } : null };
  if (typeof oilExplode === 'function') oilExplode(g.x, g.y, it);
  else foHitArea(g.x, g.y, O.blast * CELL, O.blastPlayer, O.blastSentry, O.blastEnemy, '爆炸');
}
// 綠・力量：旁邊長出絲瓜藤（用絲瓜女王從地面鑽出來的藤蔓：碰到會被抓起來）
function foGrowVines(g) {
  const O = FINAL_FIGHT.oreFx, ground = (G.lqGround = G.lqGround || []);
  if (typeof lqUpdateGroundVines !== 'function') return;
  const made = [];
  for (let i = 0, k = 0; i < Math.max(1, Math.round(O.vines)) && k < 40; k++) {
    const a = Math.random() * Math.PI * 2, d = foRand(.8, O.vineNear) * CELL, x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d * .8;
    if (!foSpotOk(x, y) || made.some(m => Math.hypot(m.x - x, m.y - y) < CELL * .8)) continue;
    const v = { x, y: y + 12, t: .6 + Math.random() * .3, puff: 0, owner: null, foOre: g };
    ground.push(v); made.push({ x, y }); i++;
  }
}
// 綠礦的藤：絲瓜女王不在場時，自己算藤蔓（女王在場時她的程式會算）；藤留在地上的時間跟著礦，礦消失就縮回去
function foVinesStep(dt) {
  if (!G.lqGround || !G.lqGround.length) return;
  let mine = false;
  for (const v of G.lqGround) {
    if (!v.foOre) continue;
    mine = true;
    const left = v.foOre.life - v.foOre.t;
    if (v.state === 'up') { v.life = left; if (left <= 0) { v.state = 'retract'; v.rt = 0; } }   // 礦還在就一直留著；礦消失一起縮回去
    else if (!v.state && left <= 0) v.state = 'gone';
  }
  if (mine && !(G.loofahQueens && G.loofahQueens.length) && typeof lqUpdateGroundVines === 'function') lqUpdateGroundVines(dt);
}
// 藍・遺憾：碎掉激起浪花，把附近的人推開
function foWave(g) {
  const O = FINAL_FIGHT.oreFx, R = O.wave * CELL;
  for (let i = 0; i < 3; i++) G.effects.push({ ring: true, x: g.x, y: g.y, r: 6 + i * 10, r2: R * (1 - i * .15), life: .55 + i * .12, life0: .55 + i * .12, color: i ? '#c9f1ff' : '#7fd3ff' });
  if (typeof rockBurstFx === 'function') rockBurstFx(g.x, g.y, { rocks: 6, speed: [60, 160], up: [120, 220], dust: 0, size: .6 });
  if (typeof sfxAt === 'function') sfxAt('poolFallSplash', g.x, g.y, .8, 'fo-wave');
  const away = (a, dist) => { const dx = a.x - g.x, dy = a.y - g.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d, dist]; };
  const p = G.player;
  if (p && p.hp > 0 && Math.hypot(p.x - g.x, p.y - g.y) <= R) { const [ux, uy, d] = away(p, O.wavePush * CELL); if (typeof knockActor === 'function') knockActor(p, ux, uy, d, .4); if (O.waveDamage > 0) ffHitPlayer(p, O.waveDamage, '浪花', true); }
  for (const t of G.towers || []) {
    if (t.hp <= 0 || Math.hypot(t.x - g.x, t.y - g.y) > R) continue;
    const [ux, uy, d] = away(t, O.wavePush * CELL);
    if (typeof knockActor === 'function') knockActor(t, ux, uy, d, .4);
    if (O.waveDamage > 0) ffHitSentry(t, O.waveDamage, true);
  }
  for (const m of G.enemies || []) {
    if (m.dead || m.hp <= 0 || m.finalBoss || m.finalPillar || m.knockMul === 0 || Math.hypot(m.x - g.x, m.y - g.y) > R) continue;
    const [ux, uy, d] = away(m, O.wavePush * CELL * (m.wide ? .4 : 1)), T = .35;   // 大型怪物推得比較近
    m.knockT = T; m.knockVX = ux * d / T; m.knockVY = uy * d / T;
  }
}
// 黑・漆黑：碎掉變成一攤腐蝕液（js/game.js 統一算扣血，怪物不會被腐蝕）
function foAcid(g) {
  const O = FINAL_FIGHT.oreFx, R = O.acid * CELL, blobs = [];
  for (let i = 0; i < 6; i++) blobs.push({ dx: (Math.random() * 2 - 1) * R * .5, dy: (Math.random() * 2 - 1) * R * .35, rr: R * (.45 + Math.random() * .45) });
  const dps = O.acidDps * (typeof difficultyDmgMul === 'function' ? difficultyDmgMul(true) : 1);
  const pool = { x: g.x, y: g.y, floor: 0, r: R, t: O.acidLife, t0: O.acidLife, dps, blobs, fizz: 0, noEnemy: true };
  (G.acidPools = G.acidPools || []).push(pool);
  if (typeof addScorchMark === 'function') addScorchMark(g.x, g.y, R, pool, 'corrosion');
  if (typeof pushCorrosionMist === 'function') for (let i = 0; i < 4; i++) pushCorrosionMist(g.x + (Math.random() * 2 - 1) * R * .4, g.y - 6, (Math.random() * 2 - 1) * 14, -10 - Math.random() * 12);
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', g.x, g.y, .6, 'fo-acid');
}
// 紫・寂靜：這一點在不在時間凍結圈裡（js/final-fight.js 的 timeScaleAt 問：在圈裡的溫特、隊員停住；怪物、幻影照常動）
function foFrozenAt(x, y) {
  const F = G && G.finalFight, list = F && F.foGround; if (!list || !list.length) return false;
  for (const g of list) if (g.kind === 'freeze' && !g.done && g.t > .3 && Math.hypot(x - g.x, (y - g.y) / .6) <= g.r) return true;
  return false;
}
// 溫特剛被凍住時跳一次字（隊員被凍住頭上也跳）
function foFreezeNotice() {
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a || a.hp <= 0) continue;
    const now = foFrozenAt(a.x, a.y);
    if (now && !a.foFrozen && typeof flash === 'function') flash(a === G.player ? '被時間凍結了！' : '隊友被時間凍結了！', a.x, a.y - 56, '#d9b8ff', .9);
    a.foFrozen = now;
  }
}
// 礦碎掉的動畫：礦的圖切成 3×3 塊，往外噴、往上拋，落地彈一下、轉著淡掉；再加一圈光、亮晶晶的火花和玻璃碎掉的聲音
// G.finalFight.foShards：{ file, sx, sy（這塊在原圖的哪裡，0～1）, x, y, z（離地高度）, vx, vy, vz, rot, vr, t, T }
function foShatter(file, x, y, glow, seed = 0) {
  const F = G.finalFight; if (!F) return;
  const list = F.foShards || (F.foShards = []), oh = foOreH(), N = 3;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const ox = (c - (N - 1) / 2) * oh / N * .7, z = oh - (r + .5) * oh / N;   // 這一塊原本在礦的哪裡（左右、離地多高）
    const a = Math.atan2((Math.random() * 2 - 1) * .6, ox || (Math.random() - .5)), sp = 60 + Math.random() * 120;
    list.push({ file, sx: c / N, sy: r / N, x: x + ox, y: y + (Math.random() * 2 - 1) * 6, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5,
      vz: 120 + Math.random() * 160 - r * 25, rot: Math.sin(seed) * .25, vr: (Math.random() * 2 - 1) * 10, t: 0, T: .9 + Math.random() * .5, bounce: 0 });
  }
  while (list.length > 180) list.shift();
  const k = oh / 56;
  G.effects.push({ ring: true, x, y: y - oh * .4, r: 6 * k, r2: 70 * k, life: .4, life0: .4, color: glow });
  for (let i = 0; i < 12; i++) G.effects.push({ particle: true, kind: 'spark', x: x + (Math.random() * 2 - 1) * oh * .3, y: y - Math.random() * oh * .8, vx: (Math.random() * 2 - 1) * 140, vy: -40 - Math.random() * 120, r: 1.5 + Math.random() * 2, life: .5 + Math.random() * .3, life0: .8, color: glow });
  if (typeof addLightFlash === 'function') addLightFlash('core', x, y, .5);
  if (typeof sfxAt === 'function') { sfxAt('glassBreak', x, y, .45, 'fo-shatter'); sfxAt('oreMine', x, y, .4, 'fo-shatter2'); }
}
function foShardsStep(dt) {
  const F = G.finalFight, list = F && F.foShards; if (!list || !list.length) return;
  for (const s of list) {
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
    s.vz -= 700 * dt; s.z += s.vz * dt;
    if (s.z <= 0) {   // 落地：彈一下，之後在地上滑一點就停
      s.z = 0;
      if (s.bounce < 1 && s.vz < -60) { s.vz = -s.vz * .35; s.bounce++; } else s.vz = 0;
      s.vx *= .6; s.vy *= .6; s.vr *= .5;
    }
  }
  F.foShards = list.filter(s => s.t < s.T);
}
function foDrawShards(ctx) {
  const F = G.finalFight, list = F && F.foShards; if (!list || !list.length || typeof monsterImage !== 'function') return;
  const oh = foOreH();
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (const s of list) {
    const img = monsterImage(s.file); if (!img.complete || !img.naturalWidth) continue;
    const iw = img.naturalWidth / 3, ih = img.naturalHeight / 3, h = oh / 3, w = iw / ih * h;
    ctx.globalAlpha = Math.max(0, Math.min(1, (s.T - s.t) / .35));
    ctx.save(); ctx.translate(s.x, s.y - s.z); ctx.rotate(s.rot);
    ctx.drawImage(img, s.sx * img.naturalWidth, s.sy * img.naturalHeight, iw, ih, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.restore();
}
// 黃・溫暖：臨時光源（js/lighting.js 的 buildLights 呼叫）
function finalOreLightSources() {
  const F = G && G.finalFight, list = F && F.foGround; if (!list || !list.length) return [];
  const O = FINAL_FIGHT.oreFx, out = [];
  for (const g of list) {
    if (g.done) continue;
    if (g.kind === 'light') { const k = Math.min(1, g.t / .4, (g.life - g.t) / 1); out.push({ x: g.x, y: g.y - 10, r: O.lightR * CELL * Math.max(.1, k) }); }
    else if (g.kind === 'burn') out.push({ x: g.x, y: g.y - 10, r: CELL * (1.5 + g.t / g.life * 1.5) });   // 燒著的橘礦也照亮一點
  }
  return out;
}

// ---- 畫面 ----
// 地板上：落石的影子、凍結圈；跟人物一起排前後：落地的特殊礦
function finalOresSortables(list) {
  const F = G && G.finalFight; if (!F) return;
  if ((F.foRocks && F.foRocks.length) || (F.foGround && F.foGround.some(g => g.kind === 'freeze'))) list.push({ y: -1e9 + 5, draw: () => foDrawFloor(ctx) });
  for (const g of F.foGround || []) if (g.kind !== 'wave') list.push({ y: g.y, draw: () => foDrawGroundOre(ctx, g) });
}
function foDrawFloor(ctx) {
  const F = G.finalFight, R = FINAL_FIGHT.rockfall, now = performance.now() / 1000;
  ctx.save();
  for (const g of F.foGround || []) {   // 紫色時間凍結圈
    if (g.kind !== 'freeze') continue;
    const k = Math.min(1, g.t / .3, (g.life - g.t) / .4), rr = g.r * Math.min(1, g.t / .3);
    ctx.globalAlpha = .22 * k; ctx.fillStyle = '#7a3dd6';
    ctx.beginPath(); ctx.ellipse(g.x, g.y, rr, rr * .6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .8 * k; ctx.strokeStyle = '#d9b8ff'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now * 12;
    ctx.beginPath(); ctx.ellipse(g.x, g.y, rr, rr * .6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = .5 * k; ctx.beginPath(); ctx.ellipse(g.x, g.y, rr * .7, rr * .42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const k of F.foRocks || []) {   // 影子：越來越大、越來越深
    if (k.t < 0 || (typeof isVisible === 'function' && !isVisible(k.x, k.y))) continue;
    const u = Math.min(1, k.t / R.fall), RR = R.radius * (k.kind === 'rock' ? k.size / R.size : .8), r = RR * (.45 + .55 * u);
    ctx.globalAlpha = .15 + .45 * u; ctx.fillStyle = '#120c08';
    ctx.beginPath(); ctx.ellipse(k.x, k.y, r, r * .45, 0, 0, Math.PI * 2); ctx.fill();
    if (k.kind === 'item') continue;   // 補給不會砸人：不畫紅圈
    ctx.globalAlpha = .35 + .4 * u; ctx.strokeStyle = u > .75 && Math.sin(k.t * 40) > 0 ? '#ffd2c4' : '#ff8665'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(k.x, k.y, RR, RR * .45, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
const foOreH = () => FINAL_FIGHT.rockfall.oreSize || 56;   // 異質礦、特殊礦畫多高（像素；怪物編輯器 rockfall 的 oreSize）
// 圖片（點陣圖照原本像素畫）：x, y＝底部中央、h＝要畫多高
function foDrawImg(ctx, file, x, y, h, rot = 0, alpha = 1) {
  if (typeof monsterImage !== 'function') return false;
  const img = monsterImage(file); if (!img.complete || !img.naturalWidth) return false;
  const w = img.naturalWidth / img.naturalHeight * h;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha;
  ctx.translate(x, y - h / 2); ctx.rotate(rot); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  return true;
}
function foGlow(ctx, x, y, r, col, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// 落在地上的特殊礦：發光、快消失時閃爍
function foDrawGroundOre(ctx, g) {
  if (typeof isVisible === 'function' && !isVisible(g.x, g.y)) return;
  const A = FO_ART[g.kind], now = performance.now() / 1000, left = g.life - g.t;
  const blink = left < 1.5 && Math.sin(now * 20) < 0 ? .45 : 1, pulse = .75 + .25 * Math.sin(now * 5 + g.seed);
  let glowA = .45 * pulse, glowR = 34;
  if (g.kind === 'burn') { const u = g.t / g.life; glowA = .5 + .4 * u * (.5 + .5 * Math.sin(now * (8 + u * 20))); glowR = 30 + u * 26; }   // 越燒越亮、閃越快
  if (g.kind === 'light') { glowA = .7 * pulse; glowR = 50; }
  const oh = foOreH(), ok = oh / 30;   // 礦畫多大（光暈、影子跟著放大）
  foGlow(ctx, g.x, g.y - 12 * ok, glowR * ok, A.glow, glowA * blink);
  ctx.save(); ctx.globalAlpha = .4; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 12 * ok, 4 * ok, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const shake = g.kind === 'burn' ? Math.sin(now * 40) * (g.t / g.life) * 2.5 : 0;
  foDrawImg(ctx, A.file, g.x + shake, g.y + 2, oh, Math.sin(g.seed) * .25, blink);
}
// 正在掉下來的東西（黑幕上面）
function drawFinalOresFx(ctx) {
  const F = G.finalFight, R = FINAL_FIGHT.rockfall; if (!F) return;
  foDrawShards(ctx);   // 礦碎掉噴出來的碎塊
  if (!F.foRocks || !F.foRocks.length) return;
  ctx.save();
  for (const k of F.foRocks) {
    if (k.t < 0) continue;
    if (k.kind !== 'item' && typeof isVisible === 'function' && !isVisible(k.x, k.y)) {   // 暗處：地上的紅圈被黑幕蓋住了，在黑幕上面再畫一次預告
      const u0 = Math.min(1, k.t / R.fall), RR = R.radius * (k.kind === 'rock' ? k.size / R.size : .8);
      ctx.globalAlpha = .35 + .4 * u0; ctx.strokeStyle = u0 > .75 && Math.sin(k.t * 40) > 0 ? '#ffd2c4' : '#ff8665'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(k.x, k.y, RR, RR * .45, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (k.t < R.fall * .35) continue;   // 掉下來的東西：暗處也畫（天花板掉下來的石頭、礦一定要看得到）
    const u = (k.t - R.fall * .35) / (R.fall * .65), z = R.height * (1 - u * u), rot = k.seed + k.t * k.spin;
    if (k.kind === 'rock') { if (typeof drawRockArt === 'function') drawRockArt(ctx, k.art, k.x, k.y - z, k.size * (k.artMul || 1), rot); continue; }
    if (k.kind === 'ore') { foDrawImg(ctx, FO_ORE_ART, k.x, k.y - z, foOreH(), rot * .3); continue; }
    if (k.kind === 'item') {
      const it = typeof itemById === 'function' ? itemById(k.item) : null;
      if (it && it.image) foDrawImg(ctx, it.image, k.x, k.y - z, 26, Math.sin(rot) * .4);
      continue;
    }
    const A = FO_ART[k.kind]; if (!A) continue;
    const oh = foOreH();
    foGlow(ctx, k.x, k.y - z - oh * .45, oh, A.glow, .55);
    foDrawImg(ctx, A.file, k.x, k.y - z, oh, rot * .3);
  }
  ctx.restore();
}
// 先載好圖
window.addEventListener('load', () => { if (typeof monsterImage === 'function') (typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => [FO_ORE_ART, ...Object.values(FO_ART).map(a => a.file)].forEach(f => monsterImage(f)), 'late'); });   // 排在背景隊伍最後面（js/asset-gate.js）
