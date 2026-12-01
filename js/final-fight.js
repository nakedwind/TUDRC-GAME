/* ===== 最終 BOSS 戰：蛇王本體、登場表演、地板裂開（企劃：docs/最終關卡企劃.md 的階段 B）=====
   流程（塔防波次結束 → js/final-stage.js 的 fsWake 呼叫 finalFightWake）：
   ① 登場表演（整個戰場停住，js/boss-cinema.js）：
      大廳的燈一盞一盞熄滅 → 黑暗中亮起兩雙蛇眼 → 燈一盞盞亮回來 →
      畫面變灰、中間時鐘倒轉，還在的核心碎掉、所有核心碎片倒飛回蛇王身上 → 蛇王大吼，震波把場上的小怪全部震散 → 名字大橫幅
   ② 開打：蛇王變成打得到的目標（在怪物清單裡，畫面還是 js/final-boss.js 畫的那隻飄在空中的雙蛇）
      招式：紫晶彈幕（扇形射出紫水晶）、蛇尾砸地（地上紅圈預告後砸下來）
   ③ 血量剩 crackAt 以下：地板裂開表演（戰場停住）——震動越來越大、天花板落石、灰塵，
      裂縫從中間往兩邊長出來，下半塊地板往下沉，蛇王飄到裂縫上方的高台。
      之後地圖換成「裂開後地板」那層，地圖編輯器「🪨 裂開後擋路」畫的格子變成牆（高台用走的上不去）。
   ④ 打倒：碎裂表演 → 照一般地圖結算（核心在登場時已經全部碎掉）
   地圖要有兩個圖層（地圖編輯器的圖層名稱）：「原本地板」＝裂開前、「裂開後地板」＝裂開後（兩張圖：上半塊高台 crack01、下半塊 crack02）。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_FIGHT = applyBossSettings('FINAL_FIGHT', {
  thumb: 'images/monster/finalboss/BOSS.png',   // 怪物編輯器列表用的小圖
  name: '輪迴雙蛇',   // 暫定名字（登場橫幅、血條）
  hp: 6000,          // 血量（再乘難度的 BOSS 血量倍率）
  crystals: 60,      // 打倒掉幾顆異質碎片
  crackAt: 0.8,      // 血量剩幾成時地板裂開（0.8＝打掉 1/5）
  platform: [30, 21],   // 裂開後蛇王移到哪一格（影子的位置：[欄, 列]，可以有 .5）
  hitBox: { w: 190, h: 250, up: 40 },   // 被打到的範圍：寬、高（像素，再乘外觀大小）；up＝身體中心比圖片中心高多少
  attackEvery: [2.4, 4],   // 每隔幾秒出一招（最短～最長）
  volley: { warn: .9, count: 7, spread: .9, speed: 240, damage: 12, r: 12, life: 3.5 },   // 紫晶彈幕：預告秒數、幾顆、扇形張開多寬（弧度）、飛行速度、傷害（再乘難度）、碰撞半徑、飛幾秒消失
  slam: { warn: 1.3, radius: 72, damage: 22, chance: .45 },   // 蛇尾砸地：紅圈預告秒數、範圍半徑（像素）、傷害（再乘難度）、出這招的機率（其他時候出紫晶彈幕）
  intro: { dark: 2.4, eyes: 1.6, back: 1.4, gather: 3, roar: 1.4 },   // 登場表演各段秒數：熄燈、蛇眼、燈亮回來、碎片倒飛聚合、大吼
  eyeDark: [182, 81],   // 深色蛇的眼睛在原圖上的位置（像素，311×342 的圖）
  eyeLight: [203, 271],   // 淺色蛇的眼睛在原圖上的位置
  crack: { build: 2.6, sink: 1.4, rise: 1.8, settle: .9, sinkPx: 16, line: .56 },   // 地板裂開各段秒數：裂縫長出來、下半塊下沉、蛇王飄上高台、收尾；下沉幾像素；裂縫在圖片高度的幾成
  quake: { shake: 9, rocks: 22, bigRocks: .25, dust: 10 },   // 裂開時：最大震動、每秒掉幾顆天花板落石、大石頭的比例（0～1）、沿著裂縫每秒冒幾團灰塵
  death: 3,          // 打倒後碎裂表演幾秒
  // 裂開後上高台的兩個方法（輪流出現）：大廳下方淹水 → 坐泳圈划到懸崖邊上岸；傳送藤蔓垂下來 → 抓到人丟上高台
  ascent: { first: 5, every: [22, 30] },   // 裂開後幾秒第一次、之後每隔幾秒（最短～最長）換下一個
  flood: { hold: 16 },   // 淹水後維持幾秒才退（漲水、退水的秒數和提示照池核的 POOL_TIDE）
  water: { alpha: .5, ripple: .25 },   // 淹水的畫面：水的濃度（0～1；地圖上有畫「深水時顯現」圖層的話可以設 0）、波紋亮度
  ferry: { count: 3, stay: 18, below: [2, 8], land: [3, 6], side: 6 },   // 傳送藤蔓：一次幾條、留幾秒、垂在裂縫下方第幾～幾列、丟到蛇王下方第幾～幾列、左右幾格內
});
const FF_LAYER = { before: '原本地板', after: '裂開後地板' };   // 地圖編輯器的圖層名稱有這幾個字就是那一層
const ffOn = () => typeof FINAL_STAGE !== 'undefined' && typeof fsOn === 'function' && fsOn();
const ffEase = k => k * k * (3 - 2 * k);
let ffAddedWalls = new Set();   // 裂開後加上去的牆（重新開始時要拿掉）

// ---- 開局（js/game.js 在 seedFinalStage 之後呼叫）----
function seedFinalFight() {
  // 上一場加上去的牆拿掉（重新部署不會重新讀地圖）
  if (ffAddedWalls.size && typeof mapWalls !== 'undefined') { const drawn = new Set((MAP && MAP.solid) || []); for (const k of ffAddedWalls) if (!drawn.has(k)) mapWalls.delete(k); if (typeof computeFlow === 'function') computeFlow(); }
  ffAddedWalls = new Set();
  G.finalFight = null;
  if (!ffOn()) return;
  const p = finalBossSpotRaw();
  G.finalFight = { phase: 'wait', t: 0, pos: p ? { ...p } : null, cracked: false, crackK: 0, sinkK: 0, boss: null, atkT: 2,
    shots: [], warns: [], slams: [], falls: [], rubble: [], dust: [], ascentT: 0, ascentNext: 'flood', floodHoldT: 0, cliffOpen: false, gather: [], gray: 0, dark: 0, eyes: 0, clock: 0, deathT: 0 };
}

// ---- 甦醒（js/final-stage.js 的 fsWake 呼叫）----
function finalFightWake() {
  const F = G.finalFight; if (!F || F.phase !== 'wait') return false;
  F.phase = 'intro'; F.t = 0;
  G.coreBanner = null;   // 塔防波次留下來的橫幅先收掉
  const focus = ffBodyCenter();
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus, tick: ffIntroTick, done: () => F.phase !== 'intro', holdAfter: .5, maxTime: 16, bars: .1, zoom: 1 });
  if (!ok) { ffShatterCores(true); ffStartFight(); }   // 演出被關掉（自動測試）：直接開打
  return true;
}
const ffIntroLen = () => { const I = FINAL_FIGHT.intro; return I.dark + I.eyes + I.back + I.gather + I.roar; };
function ffIntroTick(dt) {
  const F = G.finalFight; if (!F) return;
  F.t += dt;
  const I = FINAL_FIGHT.intro, t = F.t;
  const a1 = I.dark, a2 = a1 + I.eyes, a3 = a2 + I.back, a4 = a3 + I.gather, a5 = a4 + I.roar;
  // ① 熄燈：一盞一盞（一格一格變暗），偶爾閃一下
  if (t < a1) { const steps = 6, k = Math.floor(t / a1 * steps + .001) / steps; F.dark = k * .94 * (Math.random() < .05 ? .6 : 1); if (!F.offSfx && typeof sfx === 'function') { F.offSfx = true; } }
  // ② 黑暗中亮起蛇眼
  else if (t < a2) { F.dark = .95; F.eyes = Math.min(1, (t - a1) / .5); if (!F.eyeSfx) { F.eyeSfx = true; if (typeof sfxAt === 'function' && F.pos) sfxAt('corrosionImpact', F.pos.x, F.pos.y, .6, 'ff-eyes'); } }
  // ③ 燈一盞盞亮回來
  else if (t < a3) { const steps = 5, k = Math.floor((t - a2) / I.back * steps + .001) / steps; F.dark = .95 * (1 - k); F.eyes = 1 - k * .7; }
  // ④ 畫面變灰、時鐘倒轉、碎片倒飛聚合
  else if (t < a4) {
    F.dark = 0; F.eyes = Math.max(0, F.eyes - dt * 2);
    const k = (t - a3) / I.gather;
    F.gray = Math.min(.85, k * 3); F.clock = Math.min(1, k * 4);
    if (!F.gatherStarted) { F.gatherStarted = true; ffShatterCores(false); ffStartGather(); }
    ffGatherStep(dt);
    if (typeof addShake === 'function') addShake(2 + 4 * k);
  }
  // ⑤ 大吼：震波、小怪震散、名字橫幅
  else if (t < a5) {
    ffGatherStep(dt);
    F.clock = Math.max(0, F.clock - dt * 3); F.gray = Math.max(0, F.gray - dt * 1.5);
    if (!F.roared) { F.roared = true; ffRoar(); }
  } else { F.gray = 0; F.clock = 0; F.eyes = 0; F.dark = 0; F.gather = []; ffStartFight(); }
  ffFallsStep(dt);
}

// 還在的核心直接碎掉（不給獎勵、不掉鑰匙）；quiet＝不要碎裂特效
function ffShatterCores(quiet) {
  for (const c of G.cores || []) {
    if (c.dead) continue;
    c.dead = true; c.fsRegrowAt = null; c.fsClock = 0;
    if (c.pool) c.pool.t = 1.5;
    if (!quiet) G.effects.push({ ring: true, x: c.x, y: c.y - 30, r: 6, r2: 90, life: .5, life0: .5, color: '#c78bff' });
  }
}
// 所有核心的位置（含之前打破的）噴出碎片，沿弧線飛回蛇王的核心
function ffStartGather() {
  const F = G.finalFight, to = ffBodyCenter(); F.gather = [];
  for (const c of G.cores || []) for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2;
    F.gather.push({ x0: c.x + Math.cos(a) * 20, y0: c.y - 40 + Math.sin(a) * 14, tx: to.x, ty: to.y, bend: (Math.random() * 2 - 1) * 160,
      t: -Math.random() * .8, dur: 1.4 + Math.random() * .8, s: 3 + Math.random() * 4, rot: Math.random() * 6 });
  }
}
function ffGatherStep(dt) {
  const F = G.finalFight;
  for (const g of F.gather) {
    const before = g.t; g.t += dt;
    if (before < g.dur && g.t >= g.dur) { G.effects.push({ ring: true, x: g.tx, y: g.ty, r: 4, r2: 26, life: .25, life0: .25, color: '#e3b8ff' }); if (typeof addShake === 'function') addShake(2); }
  }
  F.gather = F.gather.filter(g => g.t < g.dur + .05);
}
function ffRoar() {
  const F = G.finalFight, c = ffBodyCenter();
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 520, life: .9, life0: .9, color: '#d69bff' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 300, life: .6, life0: .6, color: '#ffffff' });
  if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, 2);
  if (typeof addShake === 'function') addShake(14);
  if (typeof sfxAt === 'function') { sfxAt('corrosionImpact', c.x, c.y, 1, 'ff-roar', true); sfxAt('bigBoom', c.x, c.y, .7, 'ff-roar2'); }
  // 場上的小怪全部震散（不掉東西）
  for (const e of G.enemies || []) {
    if (e.dead || e.finalBoss) continue;
    e.dead = true; e.hp = 0;
    if (typeof pushCorrosionMist === 'function') pushCorrosionMist(e.x, e.y - 10, (Math.random() * 2 - 1) * 20, -20);
    G.effects.push({ ring: true, x: e.x, y: e.y, r: 4, r2: 30, life: .35, life0: .35, color: '#b56bff' });
  }
  G.enemies = (G.enemies || []).filter(e => !e.dead);
  if (typeof coreBanner === 'function') coreBanner(FINAL_FIGHT.name, '輪迴的盡頭——', '#d69bff');
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 現身了！', true);
}

// 變成打得到的目標
function ffStartFight() {
  const F = G.finalFight; if (!F || F.boss) { if (F) F.phase = 'fight'; return; }
  F.phase = 'fight'; F.atkT = 1.5;
  const p = F.pos || finalBossSpotRaw(), hp = Math.round(FINAL_FIGHT.hp * (typeof difficultyValue === 'function' ? difficultyValue('bossHp') : 1));
  const e = { type: 'final_boss', finalBoss: true, eliteName: FINAL_FIGHT.name, x: p.x, y: p.y, hp, maxhp: hp, speed: 0, reward: 0, crystals: FINAL_FIGHT.crystals,
    playerDamage: 0, sentryDamage: 0, buildingDamage: 0, drawWidth: 160, drawHeight: 200, sprite: FINAL_FIGHT.thumb, frames: null, behavior: null,
    noStun: true, knockMul: 0, noHitSquash: true, shockResist: 1, hasTarget: false, difficultyDone: true, flying: true, wanderWait: 0, slimeClock: 0, hitT: 0 };
  F.boss = e; G.enemies.push(e);
}

// ---- 每幀（js/game.js 在 updateFinalStage 之後呼叫）----
function updateFinalFight(dt) {
  const F = G.finalFight; if (!F || G.over) return;
  const e = F.boss;
  // 保險：演出被提早收掉（例如超過最長秒數）時，不要卡在一半
  if (F.phase === 'intro' && !(typeof bossCinemaActive === 'function' && bossCinemaActive())) { F.dark = 0; F.eyes = 0; F.gray = 0; F.clock = 0; F.gather = []; ffShatterCores(true); if (!F.roared) ffRoar(); ffStartFight(); }
  if (F.phase === 'crack' && !(typeof bossCinemaActive === 'function' && bossCinemaActive())) ffFinishCrack();
  if (F.phase === 'fight') {
    if (!e || e.dead || e.hp <= 0) { ffStartDeath(); return; }
    if (!F.cracked && e.hp <= e.maxhp * FINAL_FIGHT.crackAt) { ffStartCrack(); return; }
    F.atkT -= dt;
    if (F.atkT <= 0) { ffAttack(); const [lo, hi] = FINAL_FIGHT.attackEvery; F.atkT = lo + Math.random() * Math.max(0, hi - lo); }
  } else if (F.phase === 'dying') {
    F.deathT += dt;
    if (Math.random() < dt * 8) { const c = ffBodyCenter(); G.effects.push({ ring: true, x: c.x + (Math.random() * 2 - 1) * 80, y: c.y + (Math.random() * 2 - 1) * 90, r: 4, r2: 50, life: .4, life0: .4, color: Math.random() < .5 ? '#ffffff' : '#c78bff' }); if (typeof addShake === 'function') addShake(4); }
    if (F.deathT >= FINAL_FIGHT.death) { F.phase = 'dead'; ffDeathBurst(); }
  }
  ffVinesStep(dt);
  ffShotsStep(dt); ffSlamsStep(dt); ffFallsStep(dt);
  if (F.cracked && F.phase === 'fight') ffAscentStep(dt);
  ffCliffStep();
  F.rubble = F.rubble.filter(r => (r.life -= dt) > 0);
}

// ---- 招式 ----
function ffTargets() {
  const list = [];
  if (G.player && G.player.hp > 0) list.push(G.player, G.player);   // 溫特被瞄準的機會比較大
  for (const t of G.towers || []) if (t.hp > 0) list.push(t);
  return list;
}
function ffAttack() {
  const tg = ffTargets(); if (!tg.length) return;
  const who = tg[Math.floor(Math.random() * tg.length)], F = G.finalFight;
  if (Math.random() < FINAL_FIGHT.slam.chance) {
    F.slams.push({ x: who.x, y: who.y, t: 0, warn: FINAL_FIGHT.slam.warn });
  } else {
    const c = ffCorePoint(), ang = Math.atan2(who.y - c.y, who.x - c.x);
    F.warns.push({ ang, t: 0, warn: FINAL_FIGHT.volley.warn });
  }
}
function ffCorePoint() { const b = ffBodyCenter(); return { x: b.x, y: b.y + 20 }; }
function ffShotsStep(dt) {
  const F = G.finalFight, V = FINAL_FIGHT.volley;
  for (const w of F.warns) {
    w.t += dt;
    if (w.t >= w.warn && !w.fired) {
      w.fired = true;
      const c = ffCorePoint(), n = Math.max(1, Math.round(V.count));
      for (let i = 0; i < n; i++) {
        const a = w.ang + (n === 1 ? 0 : (i / (n - 1) - .5) * V.spread);
        F.shots.push({ x: c.x, y: c.y, vx: Math.cos(a) * V.speed, vy: Math.sin(a) * V.speed, life: V.life, rot: a });
      }
      if (typeof sfxAt === 'function') sfxAt('corrosionImpact', c.x, c.y, .45, 'ff-volley');
    }
  }
  F.warns = F.warns.filter(w => !w.fired);
  const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(V.damage, true) : V.damage;
  for (const s of F.shots) {
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const p = G.player;
    if (p && p.hp > 0 && Math.hypot(p.x - s.x, p.y - 20 - s.y) <= V.r + 10) { ffHitPlayer(p, dmg, '紫晶彈幕'); s.life = 0; continue; }
    for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - s.x, t.y - 16 - s.y) <= V.r + 10) { ffHitSentry(t, dmg); s.life = 0; break; }
  }
  F.shots = F.shots.filter(s => s.life > 0);
}
function ffSlamsStep(dt) {
  const F = G.finalFight, S = FINAL_FIGHT.slam;
  for (const s of F.slams) {
    s.t += dt;
    if (s.t >= s.warn && !s.done) {
      s.done = true;
      const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(S.damage, true) : S.damage, p = G.player;
      if (p && p.hp > 0 && Math.hypot(p.x - s.x, p.y - s.y) <= S.radius) ffHitPlayer(p, dmg, '蛇尾砸地');
      for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - s.x, t.y - s.y) <= S.radius) ffHitSentry(t, dmg);
      if (typeof gourdImpactFx === 'function') gourdImpactFx(s.x, s.y, 1.2);
      if (typeof nearbyImpact === 'function') nearbyImpact(s.x, s.y, 9, .05);
      if (typeof sfxAt === 'function') sfxAt('bigBoom', s.x, s.y, .5, 'ff-slam');
    }
  }
  F.slams = F.slams.filter(s => !s.done);
}
function ffHitPlayer(p, dmg, how) {
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(p)) return;
  const d = Math.round(typeof equipPlayerDamage === 'function' ? equipPlayerDamage(dmg) : dmg);
  p.hp = Math.max(0, p.hp - d); p.hitT = .35; p.underAttackT = 5; G.damageVignetteT = .35;
  if (typeof flashDmg === 'function') flashDmg('-' + d, p.x, p.y - 46, '#ff6b6b');
  if (typeof addShake === 'function') addShake(3);
  if (typeof playPlayerHit === 'function') playPlayerHit(1, true);
  if (p.hp <= 0 && !G.over) { if (typeof flash === 'function') flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被' + FINAL_FIGHT.name + '的' + how + '打中'); }
}
function ffHitSentry(t, dmg) {
  if (typeof parryMiss === 'function' && parryMiss(t, false)) return;
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(t)) return;
  const d = dmg * (1 - (typeof sentryDefense === 'function' ? sentryDefense(t) : 0));
  t.hp = Math.max(0, t.hp - d); t.hitT = Math.max(t.hitT || 0, .2);
  if (typeof flash === 'function') flash('-' + Math.round(d), t.x, t.y - 30, '#ff8f8f');
  if (t.hp <= 0) { t.target = null; if (typeof sentryStatus === 'function') sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true); }
}

// ---- 地板裂開 ----
function ffStartCrack() {
  const F = G.finalFight; F.phase = 'crack'; F.t = 0; F.warns = []; F.slams = []; F.shots = [];
  F.from = { ...F.pos }; const [c, r] = FINAL_FIGHT.platform; const [x, y] = center(c, r); F.to = { x, y };
  const L = ffCrackLayers();
  const focus = L.upper ? { x: L.upper.x + L.upper.w / 2, y: L.upper.y + L.upper.h * FINAL_FIGHT.crack.line - 60 } : ffBodyCenter();
  if (typeof coreBanner === 'function') coreBanner('地面崩裂了！', '', '#ff7a5a');
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus, tick: ffCrackTick, done: () => F.phase !== 'crack', holdAfter: .4, maxTime: 14, zoom: .8, bars: .1 });
  if (!ok) { F.crackK = 1; F.sinkK = 1; ffFinishCrack(); }
}
const ffCrackLen = () => { const C = FINAL_FIGHT.crack; return C.build + C.sink + C.rise + C.settle; };
function ffCrackTick(dt) {
  const F = G.finalFight; if (!F) return;
  F.t += dt;
  const C = FINAL_FIGHT.crack, Q = FINAL_FIGHT.quake, t = F.t, b1 = C.build, b2 = b1 + C.sink, b3 = b2 + C.rise, b4 = b3 + C.settle;
  const L = ffCrackLayers();
  // 震動：裂縫長出來時越來越大，下沉那一下最大，之後慢慢變小
  const shake = t < b1 ? Q.shake * (.3 + .7 * t / b1) : t < b2 ? Q.shake * 1.25 : Q.shake * Math.max(.15, 1 - (t - b2) / (b4 - b2));
  if (typeof addShake === 'function') addShake(shake);
  if (t < b1) F.crackK = ffEase(Math.min(1, t / b1));
  else { F.crackK = 1; F.sinkK = ffEase(Math.min(1, (t - b1) / C.sink)); }
  if (t >= b1 && !F.sinkBoom) { F.sinkBoom = true; if (typeof sfxAt === 'function' && F.pos) { sfxAt('bigBoom', F.pos.x, F.pos.y, 1, 'ff-sink', true); } ffCrackDustWall(L, 2); if (typeof addLightFlash === 'function' && F.pos) addLightFlash('core', F.pos.x, F.pos.y, 1.5); }
  if (!F.rumble && typeof sfxAt === 'function' && F.pos) { F.rumble = true; sfxAt('bigBoom', F.pos.x, F.pos.y, .5, 'ff-rumble'); }
  // 天花板落石、沿著裂縫冒灰塵（越後面越少）
  const rate = t < b2 ? 1 : Math.max(0, 1 - (t - b2) / (b4 - b2));
  F.rockAcc = (F.rockAcc || 0) + Q.rocks * rate * dt;
  for (; F.rockAcc >= 1; F.rockAcc--) ffDropRock(Math.random() < Q.bigRocks);
  F.dustAcc = (F.dustAcc || 0) + Q.dust * (t < b2 ? 1 : rate * .5) * dt;
  for (; F.dustAcc >= 1; F.dustAcc--) ffCrackDustWall(L, 0);
  // 蛇王飄上高台
  if (t >= b2 && F.from && F.to) {
    const k = ffEase(Math.min(1, (t - b2) / C.rise));
    F.pos = { x: F.from.x + (F.to.x - F.from.x) * k, y: F.from.y + (F.to.y - F.from.y) * k };
    if (F.boss) { F.boss.x = F.pos.x; F.boss.y = F.pos.y; }
  }
  ffFallsStep(dt);
  if (t >= b4) ffFinishCrack();
}
function ffFinishCrack() {
  const F = G.finalFight; F.cracked = true; F.crackK = 1; F.sinkK = 1; F.phase = 'fight'; F.atkT = 2;
  if (F.to) { F.pos = { ...F.to }; if (F.boss) { F.boss.x = F.pos.x; F.boss.y = F.pos.y; } }
  // 地圖編輯器「🪨 裂開後擋路」畫的格子變成牆
  if (typeof mapWalls !== 'undefined') {
    for (const k of (MAP && MAP.crackSolid) || []) if (!mapWalls.has(k)) { mapWalls.add(k); ffAddedWalls.add(k); }
    if (typeof computeFlow === 'function') computeFlow();
    for (const a of [...(G.towers || []), ...(G.npcs || [])]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
    for (const e of G.enemies || []) if (typeof resetEnemyNavigation === 'function') resetEnemyNavigation(e);
  }
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 退到裂縫上方的高台了！', true);
  F.ascentT = FINAL_FIGHT.ascent.first;
}
// 天花板落石：從上面掉到地上某一點（大廳裡、鏡頭附近），落地碎開、噴石礫灰塵，留一塊碎石在地上
function ffDropRock(big) {
  const F = G.finalFight, c = (typeof cam !== 'undefined' && typeof viewW === 'function') ? { x: cam.x + viewW() / 2, y: cam.y + viewH() / 2 } : ffBodyCenter();
  const vw = typeof viewW === 'function' ? viewW() : 800, vh = typeof viewH === 'function' ? viewH() : 600;
  const x = c.x + (Math.random() - .5) * vw * 1.1, y = c.y + (Math.random() - .5) * vh * 1.1;
  const [cc, rr] = cellAt(x, y); if (!inGrid(cc, rr) || isWall(cc, rr)) return;
  const s = big ? 14 + Math.random() * 12 : 6 + Math.random() * 5, n = 5 + Math.floor(Math.random() * 3), pts = [];
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; pts.push([Math.cos(a) * s * (.7 + Math.random() * .4), Math.sin(a) * s * (.6 + Math.random() * .4)]); }
  const shade = 70 + Math.floor(Math.random() * 60);
  F.falls.push({ x, y, z: 380 + Math.random() * 260, vz: 0, s, pts, shade, rot: Math.random() * 6, spin: (Math.random() * 2 - 1) * 5, big });
  if (Math.random() < .5) ffDust(x + (Math.random() - .5) * 60, y - 300 - Math.random() * 120, 30 + Math.random() * 30, (Math.random() - .5) * 20, 30 + Math.random() * 30, .35, 2.2);   // 跟著落石從天花板飄下來的粉塵
}
function ffFallsStep(dt) {
  const F = G.finalFight; if (!F) return;
  for (const d of F.dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.grow * dt; d.vx *= 1 - dt * .6; d.vy *= 1 - dt * .4; }
  F.dust = F.dust.filter(d => d.t < d.life);
  for (const r of F.falls) {
    r.vz += 1100 * dt; r.z -= r.vz * dt; r.rot += r.spin * dt;
    if (r.z <= 0 && !r.landed) {
      r.landed = true;
      if (typeof rockBurstFx === 'function') rockBurstFx(r.x, r.y, { rocks: r.big ? 10 : 4, speed: [40, 130], up: [90, 200], dust: r.big ? 6 : 2, dustRise: r.big ? 2 : 0, size: r.big ? 1.1 : .6 });
      if (r.big && typeof nearbyImpact === 'function') nearbyImpact(r.x, r.y, 4, 0);
      ffDust(r.x, r.y - 6, r.big ? 38 : 20, 0, -12, r.big ? .55 : .35, r.big ? 1.6 : 1);   // 落地揚起的灰
      F.rubble.push({ x: r.x, y: r.y, pts: r.pts.map(([a, b]) => [a * .8, b * .5]), shade: r.shade - 15, life: 40, life0: 40 });
      if (F.rubble.length > 160) F.rubble.shift();
    }
  }
  F.falls = F.falls.filter(r => !r.landed);
}
// 一團灰塵：x、y 起點，r 大小（像素），vx、vy 飄的速度，a 濃度（0～1），life 幾秒
function ffDust(x, y, r, vx, vy, a, life) {
  const F = G.finalFight; if (!F) return;
  F.dust.push({ x, y, r: r * .6, grow: r * .5, vx, vy, a, life, t: 0 });
  if (F.dust.length > 220) F.dust.shift();
}
// 沿著裂縫噴灰塵：n＝0 一團、其他＝整排（下沉那一下）
function ffCrackDustWall(L, n) {
  if (!L.upper || typeof rockBurstFx !== 'function') return;
  const y = L.upper.y + L.upper.h * FINAL_FIGHT.crack.line, w = L.upper.w, x0 = L.upper.x;
  const count = n ? 14 : 1;
  for (let i = 0; i < count; i++) {
    const x = n ? x0 + w * (i + .5) / count : x0 + w * (.5 + (Math.random() - .5) * FINAL_FIGHT_CRACK_SPREAD());
    rockBurstFx(x, y + (Math.random() - .5) * 20, { rocks: n ? 6 : 2, speed: [30, 110], up: [120, 260], dust: n ? 5 : 2, dustRise: n ? 3 : 1, size: n ? 1.3 : .9, spread: 20 });
    ffDust(x, y - 10, n ? 80 + Math.random() * 40 : 50 + Math.random() * 25, (Math.random() - .5) * 30, -(25 + Math.random() * 30), n ? .7 : .5, n ? 3 : 2.4);   // 沿著裂縫往上冒的大團灰塵
  }
}
const FINAL_FIGHT_CRACK_SPREAD = () => Math.max(.1, G.finalFight ? G.finalFight.crackK : 1);   // 裂縫長到哪，灰塵就冒到哪

// 「裂開後地板」那層的兩張圖：上半塊（高台＋裂縫）、下半塊；「原本地板」那層的圖（世界座標）
let ffLayerCache = { map: null, n: -1, v: null };
function ffCrackLayers() {
  if (typeof MAP === 'undefined' || !MAP) return {};
  const n = (MAP.stamps || []).length;
  if (ffLayerCache.map === MAP && ffLayerCache.n === n) return ffLayerCache.v;
  const ids = name => new Set((MAP.layerOrder || []).filter(l => typeof l === 'object' && String(l.name || '').includes(name)).map(l => l.id));
  const before = ids(FF_LAYER.before), after = ids(FF_LAYER.after);
  const rect = s => { const t = mapTileById(s.id); if (!t) return null; return { s, t, x: OX + s.c * CELL + (s.ox || 0), y: OY + s.r * CELL + (s.oy || 0), w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL }; };
  const afterList = (MAP.stamps || []).filter(s => after.has(s.layer)).map(rect).filter(Boolean);
  const isLower = r => /crack02|下半|lower/i.test(String(r.t.file || '') + ' ' + String(r.t.name || ''));
  const lower = afterList.find(isLower) || afterList[1] || null, upper = afterList.find(r => r !== lower) || null;
  const orig = (MAP.stamps || []).filter(s => before.has(s.layer)).map(rect).filter(Boolean)[0] || null;
  const v = { before, after, upper, lower, orig };
  ffLayerCache = { map: MAP, n, v };
  return v;
}
// 圖層透明度（js/pool-tide.js 的 poolLayerAlpha 先問這裡）：null＝不是這兩層
function finalLayerAlpha(lid) {
  const F = G && G.finalFight; if (!F) return null;
  const L = ffCrackLayers(); if (!L.before) return null;
  if (L.before.has(lid)) return F.cracked || F.sinkK > 0 ? 0 : 1;   // 下沉開始後：由下面的 ffDrawCrackAnim 自己畫
  if (L.after.has(lid)) return F.cracked ? 1 : 0;
  return null;
}
// 裂開表演中的地板（跟地板一起畫，在人物下面）
const ffImg = t => typeof tileImage === 'function' ? tileImage(t) : null;
let ffMaskCache = null;   // 原本地板只留下半塊那一塊（下沉時一起往下沉、慢慢淡掉）
function ffLowerOrigMask(L) {
  if (ffMaskCache && ffMaskCache.key === L) return ffMaskCache.cv;
  const a = ffImg(L.lower.t), b = L.orig && ffImg(L.orig.t);
  if (!a || !a.complete || !a.naturalWidth || !b || !b.complete || !b.naturalWidth) return null;
  const cv = document.createElement('canvas'); cv.width = a.naturalWidth; cv.height = a.naturalHeight;
  const g = cv.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(b, 0, 0, cv.width, cv.height);
  ffMaskCache = { key: L, cv };
  return cv;
}
function ffDrawCrackAnim(ctx) {
  const F = G.finalFight; if (!F || F.cracked || !(F.crackK > 0)) return;
  const L = ffCrackLayers(); if (!L.upper || !L.lower) return;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const up = ffImg(L.upper.t), lo = ffImg(L.lower.t);
  if (F.sinkK <= 0) {   // 裂縫從中間往兩邊長出來：上半塊（有裂縫的那張）只畫中間那一段
    const U = L.upper, half = U.w / 2 * F.crackK, cx = U.x + U.w / 2;
    ctx.beginPath(); ctx.rect(cx - half, U.y, half * 2, U.h); ctx.clip();
    if (up && up.complete) ctx.drawImage(up, U.x, U.y, U.w, U.h);
  } else {   // 下半塊往下沉：先畫下半塊（一開始往上偏、跟上面一樣高），原本的地板蓋在上面慢慢淡掉，最後蓋上高台那張
    const D = L.lower, off = -FINAL_FIGHT.crack.sinkPx * (1 - F.sinkK);
    if (lo && lo.complete) ctx.drawImage(lo, D.x, D.y + off, D.w, D.h);
    const m = ffLowerOrigMask(L);
    if (m) { ctx.globalAlpha = 1 - F.sinkK; ctx.drawImage(m, D.x, D.y + off, D.w, D.h); ctx.globalAlpha = 1; }
    if (up && up.complete) ctx.drawImage(up, L.upper.x, L.upper.y, L.upper.w, L.upper.h);
  }
  ctx.restore();
}

// ---- 上高台：淹水、傳送藤蔓（裂開後輪流出現）----
const ffTideOn = () => typeof poolTideActive === 'function' && poolTideActive() && typeof poolTide === 'function';
// 最終關卡的水位一開始是乾的（js/pool-tide.js 的 poolTide 建立時問這裡）；地圖要用「🛟 深水區」筆刷畫出會淹水的範圍
function finalTideInit() {
  if (!ffOn()) return null;
  return { deep: 0, shallow: 0, phase: 'low', riseAt: Infinity, drained: true, ffTide: true };
}
function ffAscentStep(dt) {
  const F = G.finalFight;
  if (ffTideOn()) {
    const s = poolTide();
    // 淹水中：維持 hold 秒後開始退水（池核那套會先跳「水位即將下降……」）
    if (s.phase === 'high' && F.floodHoldT > 0) { F.floodHoldT -= dt; if (F.floodHoldT <= 0) { s.phase = 'drainSoon'; s.drainFromRise = false; s.drainAt = s.t + POOL_TIDE.notice.secs; } }
    if (s.phase === 'low' && !F.floodPlanned) s.riseAt = Infinity;   // 池核原本會自己定時漲水：這裡改由蛇王決定
    if (s.phase === 'high' && F.floodPlanned) F.floodPlanned = false;
  }
  F.ascentT -= dt;
  if (F.ascentT > 0) return;
  const [lo, hi] = FINAL_FIGHT.ascent.every;
  F.ascentT = lo + Math.random() * Math.max(0, hi - lo);
  const want = F.ascentNext;
  F.ascentNext = want === 'flood' ? 'ferry' : 'flood';
  if (want === 'flood' && ffTideOn() && ffStartFlood()) return;
  ffDropFerryVines();   // 沒畫深水區（不能淹水）或還在淹水中：改垂藤蔓
}
function ffStartFlood() {
  const F = G.finalFight, s = poolTide();
  if (s.phase !== 'low') return false;
  s.riseAt = s.t + POOL_TIDE.notice.secs;   // 先跳「水位即將上升……」，時間到池核那套照常漲水
  F.floodPlanned = true; F.floodHoldT = FINAL_FIGHT.flood.hold;
  if (typeof coreBanner === 'function') coreBanner(FINAL_FIGHT.name + ' 召來了大水', '坐泳圈划到懸崖邊就能上高台！', '#7cc8ff');
  return true;
}
// 懸崖：淹成深水時，「🪨 裂開後擋路」那排不再是牆（水漲到跟高台一樣高，划得過去）；退水時恢復，站在上面的人推到旁邊
function ffCliffStep() {
  const F = G.finalFight; if (!F || !F.cracked || typeof mapWalls === 'undefined') return;
  const deep = ffTideOn() && poolTide().deep >= .5;
  if (deep === F.cliffOpen) return;
  F.cliffOpen = deep;
  if (deep) { for (const k of ffAddedWalls) mapWalls.delete(k); }
  else {
    for (const k of ffAddedWalls) mapWalls.add(k);
    for (const a of [G.player, ...(G.towers || []), ...(G.enemies || [])]) {
      if (!a || a.finalBoss) continue;
      const k = cellAt(a.x, a.y).join(',');
      if (ffAddedWalls.has(k)) { const p = ffNearestFree(a.x, a.y); if (p) { a.x = p.x; a.y = p.y; a.navPath = null; } }
    }
  }
  if (typeof computeFlow === 'function') computeFlow();
  for (const a of [...(G.towers || []), ...(G.npcs || [])]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
}
function ffNearestFree(x, y) {
  const [c0, r0] = cellAt(x, y);
  for (let d = 1; d <= 4; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
    if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
    const c = c0 + dc, r = r0 + dr;
    if (inGrid(c, r) && !isWall(c, r)) { const [cx, cy] = center(c, r); return { x: cx, y: cy }; }
  }
  return null;
}
// 傳送藤蔓：從天上垂到裂縫下方的地板，抓到人丟到蛇王下方的高台（藤蔓抓人、丟人照 js/vines.js 的傳送藤蔓；跟著溫特的隊員也會一起被送上去）
function ffDropFerryVines() {
  const L = ffCrackLayers(); if (!L.upper || !G.vines) return;
  const P = FINAL_FIGHT.ferry, crackRow = Math.floor((L.upper.y + L.upper.h * FINAL_FIGHT.crack.line) / CELL);
  const c0 = Math.ceil(L.upper.x / CELL) + 2, c1 = Math.floor((L.upper.x + L.upper.w) / CELL) - 3;
  const [pc, pr] = FINAL_FIGHT.platform;
  const pick = (cLo, cHi, rLo, rHi, ok) => { for (let n = 0; n < 40; n++) { const c = cLo + Math.floor(Math.random() * (cHi - cLo + 1)), r = rLo + Math.floor(Math.random() * (rHi - rLo + 1)); if (inGrid(c, r) && !isWall(c, r) && ok(c, r)) return [c, r]; } return null; };
  const used = [];
  for (let i = 0; i < Math.max(1, Math.round(P.count)); i++) {
    const at = pick(c0, c1, crackRow + P.below[0], crackRow + P.below[1], (c, r) => used.every(([a, b]) => Math.abs(a - c) + Math.abs(b - r) > 4));
    const to = pick(Math.round(pc) - P.side, Math.round(pc) + P.side, Math.round(pr) + P.land[0], Math.round(pr) + P.land[1], () => true);
    if (!at || !to) continue;
    used.push(at);
    const [x, cy] = center(at[0], at[1]);
    G.vines.push({ c: at[0], r: at[1], x, y: cy + 6, kind: 'ferry', to, state: 'descend', t: 0, len: 0, seed: Math.random() * 10, twitch: 0, ffTemp: true, ffLeft: P.stay });
  }
  if (used.length && typeof coreBanner === 'function') coreBanner('紅色的藤蔓垂下來了', '碰到藤蔓就會被送上高台！', '#ff8a7a');
}
// 暫時的藤蔓：時間到縮回去，縮完就拿掉
function ffVinesStep(dt) {
  if (!G || !G.vines) return;
  for (const v of G.vines) if (v.ffTemp && v.ffLeft > 0) { v.ffLeft -= dt; if (v.ffLeft <= 0) { v.regrowAfter = 1e9; if (v.state === 'hang' || v.state === 'descend') v.state = 'retract'; } }
  if (G.vines.some(v => v.ffTemp && v.ffLeft <= 0 && v.state === 'gone')) G.vines = G.vines.filter(v => !(v.ffTemp && v.ffLeft <= 0 && v.state === 'gone'));
}
// 淹水的畫面（跟地板一起畫，在人物下面）：
// 水只畫在「深水區的格子」和「下半塊地板圖（crack02）有畫到的地方」重疊的部分，
// 所以靠裂縫那一邊會照圖片彎彎曲曲，不會是一格一格的鋸齒；沒有 crack02 的圖就照格子畫
let ffWaterCache = null;   // { key, x, y, mask }：mask＝水的形狀（已經塗好水的顏色）
function ffWaterMask() {
  const L = ffCrackLayers(), list = MAP.deepWater || [];
  const D = L.lower, img = D && ffImg(D.t);
  if (!D || !img || !img.complete || !img.naturalWidth) return null;
  if (ffWaterCache && ffWaterCache.list === list && ffWaterCache.D === D) return ffWaterCache;
  const cv = document.createElement('canvas'); cv.width = Math.round(D.w); cv.height = Math.round(D.h);
  const g = cv.getContext('2d');
  g.fillStyle = '#1f5d86';
  for (const key of list) { const [c, r] = key.split(',').map(Number); g.fillRect(OX + c * CELL - D.x, OY + r * CELL - D.y, CELL, CELL); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0, cv.width, cv.height);   // 只留下半塊地板圖有畫到的地方
  ffWaterCache = { list, D, x: D.x, y: D.y, mask: cv, tmp: null };
  return ffWaterCache;
}
function ffDrawWater(ctx) {
  if (!ffTideOn() || !(FINAL_FIGHT.water.alpha > 0)) return;
  const k = poolTide().deep; if (!(k > .01)) return;
  const list = MAP.deepWater || [], now = performance.now() / 1000, W = ffWaterMask();
  ctx.save();
  if (W) {
    ctx.globalAlpha = FINAL_FIGHT.water.alpha * k; ctx.drawImage(W.mask, W.x, W.y);
    // 波光：先畫在暫存畫布上，再用水的形狀裁掉外面
    const t = W.tmp || (W.tmp = document.createElement('canvas'));
    if (t.width !== W.mask.width || t.height !== W.mask.height) { t.width = W.mask.width; t.height = W.mask.height; }
    const g = t.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, t.width, t.height); g.fillStyle = '#bfe6ff';
    for (const key of list) {
      const [c, r] = key.split(',').map(Number), w = Math.sin(now * 1.6 + c * .7 + r * 1.3);
      if (w > .55) { g.globalAlpha = (w - .55) / .45; g.fillRect(OX + c * CELL - W.x + 8 + (c * 7 % 14), OY + r * CELL - W.y + 12 + (r * 5 % 12), 12, 2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(W.mask, 0, 0);
    ctx.globalAlpha = FINAL_FIGHT.water.ripple * k; ctx.drawImage(t, W.x, W.y);
  } else {
    for (const key of list) {
      const [c, r] = key.split(',').map(Number), x = OX + c * CELL, y = OY + r * CELL;
      ctx.globalAlpha = FINAL_FIGHT.water.alpha * k; ctx.fillStyle = '#1f5d86'; ctx.fillRect(x, y, CELL, CELL);
      const w = Math.sin(now * 1.6 + c * .7 + r * 1.3);
      if (w > .55) { ctx.globalAlpha = FINAL_FIGHT.water.ripple * k * (w - .55) / .45; ctx.fillStyle = '#bfe6ff'; ctx.fillRect(x + 8 + (c * 7 % 14), y + 12 + (r * 5 % 12), 12, 2); }
    }
  }
  ctx.restore();
}

// ---- 打倒 ----
function ffStartDeath() {
  const F = G.finalFight; if (F.phase === 'dying' || F.phase === 'dead') return;
  F.phase = 'dying'; F.deathT = 0; F.warns = []; F.slams = []; F.shots = [];
  if (typeof coreBanner === 'function') coreBanner(FINAL_FIGHT.name + ' 崩解了', '輪迴，結束了。', '#ffe08a');
}
function ffDeathBurst() {
  const c = ffBodyCenter();
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 600, life: 1, life0: 1, color: '#ffffff' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 380, life: .8, life0: .8, color: '#c78bff' });
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 260, L = .7 + Math.random() * 1;
    G.effects.push({ coreMote: true, dark: Math.random() < .35, x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2 + Math.random() * 3.5, life: L, life0: L, drag: 2 });
  }
  if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, 2.5);
  if (typeof addShake === 'function') addShake(16);
  if (typeof sfxAt === 'function') { sfxAt('bigBoom', c.x, c.y, 1, 'ff-death', true); sfxAt('glassBreak3', c.x, c.y, 1, 'ff-death2'); }
}

// ---- 給其他程式問的 ----
// 擋住結算：BOSS 還沒打倒前，核心全破也不算過關（js/final-stage.js 的 finalStageHoldsClear 一起看）
function finalFightHoldsClear() { const F = G && G.finalFight; return !!F && F.phase !== 'dead'; }
// 本體畫在哪（影子的位置）；打倒後消失
function finalFightPos() { const F = G && G.finalFight; if (!F) return undefined; if (F.phase === 'dead') return null; return F.pos || undefined; }
// 身體中心（世界座標）
function ffBodyCenter() {
  const F = G && G.finalFight, p = (F && F.pos) || finalBossSpotRaw() || { x: 0, y: 0 };
  const b = finalBossBodyPos(p.x, p.y, performance.now() / 1000);
  return { x: b.x, y: b.y - FINAL_FIGHT.hitBox.up * FINAL_BOSS.scale };
}
// 被打到的範圍（js/game.js 的 targetBodyBox 先問這裡）
function finalBossBox(e) {
  const c = ffBodyCenter(), w = FINAL_FIGHT.hitBox.w * FINAL_BOSS.scale, h = FINAL_FIGHT.hitBox.h * FINAL_BOSS.scale;
  return { x0: c.x - w / 2, y0: c.y - h / 2, x1: c.x + w / 2, y1: c.y + h / 2, cx: c.x, cy: c.y };
}
// 蛇王身上的紫光（js/lighting.js 的 visualLights）：大廳很暗，讓玩家看得到牠
function finalFightLights() {
  const F = G && G.finalFight; if (!F || !F.pos || F.phase === 'dead' || F.phase === 'wait') return [];
  const c = ffBodyCenter();
  return [{ x: c.x, y: c.y, r: 260, life: 1, life0: 1, power: .55, color: [190, 120, 255] }];
}

// ---- 畫面 ----
// 跟地板、人物一起排前後：裂開表演的地板（最底下）、地上的碎石
function finalFightSortables(list) {
  const F = G && G.finalFight; if (!F) return;
  if (F.crackK > 0 && !F.cracked) list.push({ y: -1e9, draw: () => ffDrawCrackAnim(ctx) });
  if (F.cracked && ffTideOn()) list.push({ y: -1e9 + 2, draw: () => ffDrawWater(ctx) });   // 淹水
  if (F.rubble.length) list.push({ y: -1e9 + 1, draw: () => {
    for (const r of F.rubble) {
      ctx.save(); ctx.globalAlpha = Math.min(1, r.life / 3); ctx.translate(r.x, r.y);
      ctx.fillStyle = `rgb(${r.shade},${r.shade - 6},${r.shade - 16})`; ctx.strokeStyle = 'rgba(20,16,12,.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); r.pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  } });
}
// 黑幕上面（世界座標）：招式預告、紫晶、落石、登場的熄燈和蛇眼、碎片
function drawFinalFightFx(ctx) {
  const F = G && G.finalFight; if (!F) return;
  const now = performance.now() / 1000;
  ctx.save();
  // 蛇尾砸地的紅圈
  for (const s of F.slams) {
    const k = Math.min(1, s.t / s.warn), R = FINAL_FIGHT.slam.radius;
    ctx.globalAlpha = .18 + .25 * k; ctx.fillStyle = '#ff3a5a'; ctx.beginPath(); ctx.ellipse(s.x, s.y, R * k, R * .5 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .7; ctx.strokeStyle = '#ff8aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, R, R * .5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // 紫晶彈幕的預告線
  if (F.warns.length) {
    const c = ffCorePoint(), V = FINAL_FIGHT.volley, n = Math.max(1, Math.round(V.count));
    for (const w of F.warns) {
      const k = Math.min(1, w.t / w.warn);
      ctx.globalAlpha = .25 + .45 * k; ctx.strokeStyle = '#d06bff'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      for (let i = 0; i < n; i++) { const a = w.ang + (n === 1 ? 0 : (i / (n - 1) - .5) * V.spread); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(a) * 260, c.y + Math.sin(a) * 260); ctx.stroke(); }
      ctx.setLineDash([]);
    }
  }
  // 紫晶
  for (const s of F.shots) {
    ctx.globalAlpha = Math.min(1, s.life * 3); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    ctx.fillStyle = '#b06bff'; ctx.strokeStyle = '#f1ddff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(0, -4); ctx.lineTo(-8, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // 大團灰塵（裂縫冒出來、天花板飄下來、落石揚起來的）
  for (const d of F.dust) {
    const k = d.t / d.life, a = d.a * Math.min(1, d.t / .3) * (1 - k);
    if (a <= .005) continue;
    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
    g.addColorStop(0, `rgba(118,104,88,${a.toFixed(3)})`); g.addColorStop(.6, `rgba(104,92,78,${(a * .55).toFixed(3)})`); g.addColorStop(1, 'rgba(104,92,78,0)');   // 深一點的灰褐色：米白色地板上才看得出來
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  // 天花板落石（還在空中的）：地上的影子越來越清楚
  for (const r of F.falls) {
    const near = Math.max(0, 1 - r.z / 600);
    ctx.globalAlpha = .15 + near * .4; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.s * (.5 + near), r.s * (.2 + near * .4), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(r.x, r.y - r.z); ctx.rotate(r.rot);
    ctx.fillStyle = `rgb(${r.shade},${r.shade - 6},${r.shade - 16})`; ctx.strokeStyle = 'rgba(20,16,12,.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); r.pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // 登場：熄燈（整個畫面蓋黑）＋黑暗中的蛇眼
  if (F.dark > 0 || F.eyes > 0) {
    const vw = typeof viewW === 'function' ? viewW() : 2000, vh = typeof viewH === 'function' ? viewH() : 2000;
    if (F.dark > 0) { ctx.globalAlpha = F.dark; ctx.fillStyle = '#000'; ctx.fillRect(cam.x - 50, cam.y - 50, vw + 100, vh + 100); }
    if (F.eyes > 0 && F.pos) {
      const s = FINAL_BOSS.scale, body = finalBossBodyPos(F.pos.x, F.pos.y, now), left = body.x - 311 * s / 2, top = body.y - 342 * s / 2;
      const blink = Math.sin(now * 1.7) > .97 ? .2 : 1;
      const eye = (pt, group, col) => {
        const o = fbGroupOffset(group, now), x = left + pt[0] * s + o.x, y = top + pt[1] * s + o.y;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = F.eyes * blink;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 2), Math.round(y - 1), 4, 2);
        ctx.globalCompositeOperation = 'source-over';
      };
      eye(FINAL_FIGHT.eyeDark, 'dark', 'rgba(235,240,255,.9)');
      eye(FINAL_FIGHT.eyeLight, 'light', 'rgba(255,70,90,.95)');
    }
  }
  // 登場：碎片倒飛（弧線）
  for (const g of F.gather) {
    if (g.t < 0) continue;
    const k = ffEase(Math.min(1, g.t / g.dur)), x = g.x0 + (g.tx - g.x0) * k, y = g.y0 + (g.ty - g.y0) * k - Math.sin(k * Math.PI) * g.bend;
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(g.rot + k * 8);
    ctx.fillStyle = '#9b5cff'; ctx.strokeStyle = '#efdcff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -g.s * 1.4); ctx.lineTo(g.s * .7, 0); ctx.lineTo(0, g.s * 1.4); ctx.lineTo(-g.s * .7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
// 畫面上方（螢幕座標）：變灰、中間的時鐘、BOSS 血條
function drawFinalFightScreen(ctx, cv) {
  const F = G && G.finalFight; if (!F) return;
  if (F.gray > .005) {   // 變灰（跟 SP 低的變灰同一種做法，js/sanity.js）
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = F.gray; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; const v = Math.round(255 * (1 - F.gray * .25)); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.restore();
  }
  if (F.clock > .01) ffDrawBigClock(ctx, cv.width / 2, cv.height * .42, Math.min(cv.width, cv.height) * .16, F.clock, performance.now() / 1000);
  const e = F.boss;
  if (e && (F.phase === 'fight' || F.phase === 'crack')) {
    const w = Math.min(560, cv.width * .5), h = 14, x = (cv.width - w) / 2, y = 62, ratio = Math.max(0, e.hp / e.maxhp);
    ctx.save();
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(FINAL_FIGHT.name, cv.width / 2, y - 3); ctx.fillStyle = '#e3b8ff'; ctx.fillText(FINAL_FIGHT.name, cv.width / 2, y - 3);
    ctx.fillStyle = 'rgba(10,6,16,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeStyle = '#a970ff'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0); grad.addColorStop(0, '#5a2bd8'); grad.addColorStop(1, '#d08bff');
    ctx.fillStyle = e.hitT > 0 ? '#ffffff' : grad; ctx.fillRect(x, y, w * ratio, h);
    if (!F.cracked) { ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + w * FINAL_FIGHT.crackAt - 1, y - 3, 2, h + 6); }   // 地板裂開的血量位置
    ctx.restore();
  }
}
// 畫面中間的大時鐘：指針倒著轉
function ffDrawBigClock(ctx, x, y, R, a, now) {
  ctx.save(); ctx.globalAlpha = a;   // 跟其他畫面介面一樣照目前的縮放畫（不要重設座標，高解析度螢幕會畫歪）
  ctx.fillStyle = 'rgba(20,8,36,.55)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e3c8ff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * R * .8, y + Math.sin(t) * R * .8); ctx.lineTo(x + Math.cos(t) * R * .93, y + Math.sin(t) * R * .93); ctx.stroke(); }
  const m = -now * 9, h2 = -now * .75;   // 長針、短針倒著轉
  ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(m - Math.PI / 2) * R * .75, y + Math.sin(m - Math.PI / 2) * R * .75); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(h2 - Math.PI / 2) * R * .45, y + Math.sin(h2 - Math.PI / 2) * R * .45); ctx.stroke();
  ctx.restore();
}
