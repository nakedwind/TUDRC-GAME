/* ===== 最終關卡：大廳的「核心柱」（蛇王出現之前的最後一關）=====
   流程（數字在怪物編輯器「🐍 最終BOSS戰」的 pillar）：
   1. 一進地圖核心柱就在大廳裡（地圖編輯器擺的 pillar_core01 物件圖），外面罩著紫色防護罩，打不動。
   2. 塔防波次結束（js/final-stage.js 的 fsWake → js/final-fight.js 的 finalFightWake）→ 防護罩碎掉、剩下的核心碎掉，核心柱變成打得到的目標。
   3. 打核心柱：血掉到某一階段（crackAt）就瞬間：柱子上的核心露出更多（pillar_core01 → 02 → 03）、畫面大震＋白閃＋出現裂痕圖（Crack01～03，像畫面是一片玻璃）、變灰變紫加深一級。
   4. 打破：畫面錯位（橫條亂跳、紅藍色分離）→ 整個畫面像玻璃一樣碎掉、碎片飛走 → 閃黑幾下 → 蛇王出現、大吼 → 才亮 BOSS 橫幅、開打。
   地圖上沒有擺核心柱的話，照舊用原本的登場表演（js/final-fight.js 的 ffIntroTick）。
*/
// 核心柱的物件圖：第一張是地圖上擺的那張，後面兩張是血變少時換上去的（data/tiles.js）
const FP_TILES = { tile_mx5vbbzy: ['tile_mx5vbbzy', 'tile_pillar_core02', 'tile_pillar_core03'] };
const FP_NAME = '異質核心柱';   // 血條上的名字
// 畫面裂痕圖（透明底 1920×1080，跟遊戲畫面一樣 16:9，蓋滿整個畫面）：裂開第 1、2、3 階段
const FP_CRACK_ART = (typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => ['images/01-station-hall/Crack01.png', 'images/01-station-hall/Crack02.png', 'images/01-station-hall/Crack03.png'].map(f => { const im = new Image(); im.src = f + '?v=1920'; return im; }), 'late');   // 排在背景隊伍最後面（js/asset-gate.js）   // ?v＝換過圖就改這個，瀏覽器才不會用舊圖

// ---- 換地圖、開新局（js/final-fight.js 的 seedFinalFight 呼叫）：找地圖上的核心柱 ----
function seedFinalPillar() {
  G.finalPillar = null;
  if (!G.finalFight || typeof MAP === 'undefined' || !MAP) return;
  const s = (MAP.stamps || []).find(x => FP_TILES[x.id]); if (!s) return;
  const t = mapTileById(s.id); if (!t) return;
  const w0 = mapTileW(t) * CELL, h0 = mapTileH(t) * CELL, k = typeof stampScaleOf === 'function' ? stampScaleOf(s) : 1;
  const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0);
  const rect = { x: x0 + w0 / 2 - w0 * k / 2, y: y0 + h0 - h0 * k, w: w0 * k, h: h0 * k };   // 放大以圖片底部中央為準（js/stamp-transform.js）
  G.finalPillar = { s, rect, cx: rect.x + rect.w / 2, cy: rect.y + rect.h * .52, stage: 0, cstage: 0, flashT: 0, e: null, broken: false, glitchT: 0, glitchAmt: 0, shieldBreakT: 0, sh: null, appeared: false };
}
const fpCfg = () => FINAL_FIGHT.pillar;

// ---- 防護罩消失（js/final-fight.js 的 finalFightWake 先問這裡）：回傳 true＝改走核心柱的流程 ----
function finalPillarWake() {
  const P = G.finalPillar, F = G.finalFight; if (!P || !F) return false;
  F.phase = 'pillar'; F.t = 0;
  G.coreBanner = null;
  if (typeof ffShatterCores === 'function') ffShatterCores(false);   // 剩下的核心碎掉：不再冒怪
  P.shieldBreakT = .7;
  for (let i = 0; i < 26; i++) {   // 防護罩碎片
    const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 160;
    G.effects.push({ ember: true, spark: true, x: P.cx + Math.cos(a) * P.rect.w * .6, y: P.cy + Math.sin(a) * P.rect.h * .45, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 50,
      r: 1.5 + Math.random() * 2, life: .6 + Math.random() * .4, life0: 1, color: i % 3 ? '#c47dff' : '#f2e6ff' });
  }
  G.effects.push({ ring: true, x: P.cx, y: P.cy, r: 30, r2: 260, life: .7, life0: .7, color: '#d69bff' });
  if (typeof addShake === 'function') addShake(8);
  if (typeof sfxAt === 'function') { sfxAt('glassBreak4', P.cx, P.cy, 1, 'fp-shield'); sfxAt('corrosionImpact', P.cx, P.cy, .7, 'fp-shield2', 'FINAL_BOSS'); }
  // 變成打得到的目標（跟蛇王一樣放進怪物名單：子彈、隊員、爆炸都打得到；不會動、不會打人）
  const C = fpCfg(), hp = Math.round(C.hp * (typeof difficultyValue === 'function' ? difficultyValue('bossHp') : 1));
  const e = { type: 'final_pillar', finalPillar: true, eliteName: FP_NAME, x: P.cx, y: P.rect.y + P.rect.h - 6, hp, maxhp: hp, speed: 0, reward: 0, crystals: 0,
    playerDamage: 0, sentryDamage: 0, buildingDamage: 0, drawWidth: P.rect.w, drawHeight: P.rect.h, frames: null, behavior: null,
    noStun: true, knockMul: 0, noHitSquash: true, shockResist: 1, hasTarget: false, difficultyDone: true, wanderWait: 0, slimeClock: 0, hitT: 0 };
  P.e = e; P.lastHp = hp; G.enemies.push(e);
  if (typeof coreBanner === 'function') coreBanner('防護罩消失了', '打破大廳中央的核心柱！', '#c78bff');
  if (typeof systemNotice === 'function') systemNotice('核心柱的防護罩消失了，打破它！', true);
  return true;
}

// 被打到的範圍：柱子上核心那一塊（js/game.js 的 targetBodyBox 先問這裡）
function finalPillarBox() {
  const P = G.finalPillar, R = P.rect;
  return { x0: R.x + R.w * .12, y0: R.y + R.h * .2, x1: R.x + R.w * .88, y1: R.y + R.h * .86, cx: P.cx, cy: P.cy };
}
// 隊員打核心柱時「瞄哪一點」：柱子身體上離這個隊員最近的那一點（柱子又高又寬，量到底部正中間的話，站在旁邊明明貼著柱子也算太遠）
// 底部用柱子圖的最下緣（擋路格就在最下面那幾格，站在柱子前面打要算得到）
function finalPillarNear(a) {
  const P = G && G.finalPillar; if (!P) return a;
  const b = finalPillarBox(), y1 = P.rect.y + P.rect.h - 4;
  return { x: Math.max(b.x0, Math.min(b.x1, a.x)), y: Math.max(b.y0, Math.min(y1, a.y)) };
}
// 隊員要走過去的地方：最近那一點再往隊員那邊退半格（最近那一點常常在柱子的擋路格裡，直接走過去會找不到路）
function finalPillarApproach(a) {
  const n = finalPillarNear(a), dx = a.x - n.x, dy = a.y - n.y, d = Math.hypot(dx, dy);
  if (d < 1) return n;
  return { x: n.x + dx / d * CELL * .5, y: n.y + dy / d * CELL * .5 };
}
// 打掉了幾成（0～1）
const fpDamageK = () => { const P = G.finalPillar; return P && P.e ? Math.max(0, Math.min(1, 1 - P.e.hp / P.e.maxhp)) : 0; };

// ---- 每幀（js/final-fight.js 的 updateFinalFight 在 pillar 階段呼叫）----
function finalPillarStep(dt) {
  const P = G.finalPillar, F = G.finalFight, C = fpCfg(); if (!P || !P.e) return;
  if (P.shieldBreakT > 0) P.shieldBreakT -= dt;
  if (P.glitchT > 0) P.glitchT -= dt;
  if (P.flashT > 0) P.flashT -= dt;
  const e = P.e, k = fpDamageK();
  if (e.hp < P.lastHp) {   // 被打到：小碎屑；打得越凶偶爾閃一下錯位
    P.squad = true;   // 溫特開始打柱子了 → 隊員也一起打（js/game.js 的 pickSentryTarget、js/sentry.js 的 hasAggroTarget 會問 finalPillarSquadOn）
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 80;
      G.effects.push({ ember: true, spark: true, x: P.cx + (Math.random() - .5) * 30, y: P.cy + (Math.random() - .5) * 40, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 40,
        r: 1.2 + Math.random() * 1.4, life: .35 + Math.random() * .2, life0: .55, color: '#c47dff' });
    }
    if (k > .4 && Math.random() < C.hitGlitch * k) fpGlitchStart(.1 + .1 * k, .25 + .35 * k);
  }
  P.lastHp = e.hp;
  // 畫面裂開：血掉到 crackAt 的某一階段，就「瞬間」出現那一階段的裂痕、變灰變紫，同時畫面大震一下（不是慢慢變）
  // 核心柱的圖也在同一刻換：第 1 階段換 pillar_core02、第 2 階段之後換 pillar_core03
  const cs = C.crackAt.filter(th => 1 - k <= th).length;
  if (cs > P.cstage) {
    P.cstage = cs; P.flashT = C.crackFlash;
    P.stage = Math.min(cs, FP_TILES[P.s.id].length - 1);
    G.effects.push({ ring: true, x: P.cx, y: P.cy, r: 10, r2: 140, life: .5, life0: .5, color: '#d69bff' });   // 柱子冒出一圈紫光
    if (typeof addShake === 'function') addShake(C.crackShake);
    if (typeof sfxAt === 'function') { sfxAt('glassBreak4', P.cx, P.cy, 1, 'fp-crack'); sfxAt('knock2', P.cx, P.cy, 1, 'fp-crack2'); }
  }
  F.gray = fpLv(C.grayLv, P.cstage);   // 畫面變灰（js/final-fight.js 的 drawFinalFightScreen 畫）
  if (e.hp <= 0 || e.dead) fpBreak();
}
// 隊員可以打核心柱了嗎：溫特打到柱子一下之後就是（之前隊員不主動打，免得還沒準備好就開打）
function finalPillarSquadOn() {
  const P = G && G.finalPillar, F = G && G.finalFight;
  return !!(P && P.squad && P.e && !P.broken && F && F.phase === 'pillar');
}
const fpLv = (list, lv) => lv > 0 ? (list[Math.min(lv, list.length) - 1] || 0) : 0;   // 第 lv 階段的數值（0＝還沒裂）
function fpGlitchStart(t, amt) { const P = G.finalPillar; if (!P) return; P.glitchAmt = P.glitchT > 0 ? Math.max(P.glitchAmt, amt) : amt; P.glitchT = Math.max(P.glitchT, t); }

// ---- 打破：停住畫面放表演（js/boss-cinema.js）----
function fpBreak() {
  const P = G.finalPillar, F = G.finalFight; if (!P || P.broken) return;
  P.broken = true;
  fpClearWalls();   // 柱子不見了：擋路格也拿掉
  if (P.e) { P.e.dead = true; P.e.hp = 0; G.enemies = G.enemies.filter(x => x !== P.e); }
  F.phase = 'shatter'; P.cstage = fpCfg().crackAt.length; F.gray = fpLv(fpCfg().grayLv, P.cstage);
  P.sh = { t: 0, snap: null, shards: null, roared: false, blinkSfx: 0 };
  if (typeof sfxAt === 'function') { sfxAt('glassBreak', P.cx, P.cy, 1, 'fp-break'); sfxAt('glassBreak3', P.cx, P.cy, 1, 'fp-break2'); sfxAt('glassBreak4', P.cx, P.cy, 1, 'fp-break3'); }   // 打破：三種玻璃破掉的聲音疊在一起
  if (typeof sfx === 'function') sfx('pillarNoise');   // 接著畫面錯位、碎掉的雜音（不分遠近，整個畫面都在壞）
  if (typeof addShake === 'function') addShake(14);
  for (let i = 0; i < 30; i++) {   // 柱子碎片
    const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 220;
    G.effects.push({ coreMote: true, dark: Math.random() < .4, x: P.cx, y: P.cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + Math.random() * 3.5, life: 1, life0: 1, drag: 2 });
  }
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus: { x: P.cx, y: P.cy }, tick: fpShatterTick, done: () => F.phase !== 'shatter', holdAfter: .2, maxTime: fpTotal() + 4, bars: 0, zoom: 1 });
  if (!ok) { fpAppear(); fpStartFight(); }   // 演出被關掉（自動測試）：直接開打
}
// 表演各段的時間點：①錯位 ②碎掉 ③閃黑 ④蛇王出現大吼
function fpTimes() {
  const C = fpCfg(), a1 = C.glitch, a2 = a1 + C.shatter, a3 = a2 + C.blinkTime, a4 = a3 + FINAL_FIGHT.intro.roar;
  return { a1, a2, a3, a4 };
}
const fpTotal = () => fpTimes().a4;
function fpShatterTick(dt) {
  const P = G.finalPillar, F = G.finalFight; if (!P || !P.sh || F.phase !== 'shatter') return;
  const S = P.sh, T = fpTimes(), before = S.t; S.t += dt;
  if (S.t < T.a1 && typeof addShake === 'function') addShake(3);
  if (before < T.a1 && S.t >= T.a1 && typeof sfxAt === 'function') sfxAt('glassBreak3', P.cx, P.cy, 1, 'fp-shatter');   // 畫面碎掉
  if (S.t >= T.a2) F.gray = 0;   // 碎片飛走之後：畫面恢復顏色（柱子已經不見了）
  // 閃黑：每次亮起來時「喀」一聲
  if (S.t >= T.a2 && S.t < T.a3) {
    const n = Math.floor(fpBlinkPhase(S.t - T.a2).idx);
    if (n > S.blinkSfx && typeof sfxAt === 'function') { S.blinkSfx = n; sfxAt('knock2', P.cx, P.cy, .5, 'fp-blink'); }
  }
  if (S.t >= T.a3 && !S.roared) { S.roared = true; fpAppear(); }
  if (S.t >= T.a4) fpStartFight();
}
// 蛇王出現：大吼、震散小怪（js/final-fight.js 的 ffRoar）
function fpAppear() {
  const P = G.finalPillar; if (P) P.appeared = true;
  G.finalFight.gray = 0;
  if (typeof ffRoar === 'function') ffRoar();
}
function fpStartFight() {
  const F = G.finalFight;
  if (typeof ffStartFight === 'function') ffStartFight();
  if (typeof coreBanner === 'function') coreBanner(FINAL_FIGHT.name, '', '#c78bff');   // 最後才亮 BOSS 橫幅（只有大標，不要下面的紅色小字）
  if (F) F.gray = 0;
}
// 閃黑的節奏：blinks 次「黑一下 → 亮一下」；回傳 { idx: 第幾次, dark: 現在是不是黑的 }
function fpBlinkPhase(t) {
  const C = fpCfg(), n = Math.max(1, Math.round(C.blinks)), seg = C.blinkTime / n, idx = t / seg, f = idx % 1;
  return { idx, dark: f < .62 };
}

// ---- 地圖上的核心柱換圖（js/maploader.js 的 stampShownTile 呼叫）：血少換 02、03；打破了就不畫 ----
function finalPillarDisplayTile(s, t) {
  const P = G && G.finalPillar; if (!P || P.s !== s) return t;
  if (P.broken) return null;
  const ids = FP_TILES[s.id]; return (ids && P.stage > 0 && mapTileById(ids[P.stage])) || t;
}
const finalPillarStampSig = s => { const P = G && G.finalPillar; return P && P.s === s ? 'p' + (P.broken ? 'x' : P.stage) : ''; };
// 蛇王什麼時候畫出來：塔防波次還沒出現；有核心柱的地圖，柱子打破、閃黑完才出現（js/final-fight.js 的 finalFightPos 問這裡）
function finalPillarHidesBoss() {
  const F = G && G.finalFight; if (!F) return false;
  if (F.phase === 'wait') return true;
  if (!G.finalPillar) return false;
  return F.phase === 'pillar' || (F.phase === 'shatter' && !G.finalPillar.appeared);
}

// ---- 塔防波次中的防護罩：平常看不到，溫特開槍打中才閃一下；打得到但不扣血、不跳傷害數字 ----
const FP_SHIELD_FLASH = .6;          // 被打中後防護罩亮幾秒
const FP_SHIELD_TIP = '受其他異質核心保護';
const FP_SHIELD_TIP_GAP = 1.2;       // 提示字最快幾秒冒一次（連射時才不會疊一堆）
// 防護罩現在有沒有開著：波次中（還沒到打柱子的階段）
function finalPillarShielded() {
  const P = G && G.finalPillar, F = G && G.finalFight;
  return !!(P && F && !P.broken && F.phase === 'wait');
}
// 防護罩的範圍（跟畫出來的蛋殼一樣大）
function fpShieldEllipse() {
  const R = G.finalPillar.rect;
  return { cx: G.finalPillar.cx, cy: R.y + R.h * .55, rx: R.w * .8, ry: R.h * .56 };
}
// 溫特開槍：能不能打到防護罩（js/game.js 的 updatePlayerGun 問這裡，跟打大珍珠一樣的做法）
// 回傳 { x, y 子彈停在哪, fpShieldRef, d 距離, onBody 游標是不是點在柱子上 }；打不到回傳 null
function finalPillarShieldShotTarget(p, aim, aimAng, range, bestD, bestOnBody) {
  if (!finalPillarShielded() || !p) return null;
  const box = finalPillarBox(), S = fpShieldEllipse();
  const d = Math.hypot(box.cx - p.x, box.cy - p.y);
  if (d > range) return null;
  const onBody = aim.x >= box.x0 && aim.x <= box.x1 && aim.y >= box.y0 && aim.y <= box.y1;
  let da = Math.abs(Math.atan2(box.cy - p.y, box.cx - p.x) - aimAng); if (da > Math.PI) da = 2 * Math.PI - da;
  const better = onBody ? (!bestOnBody || d < bestD) : (!bestOnBody && da <= playerGun().cone && d < bestD);
  if (!better) return null;
  if (![[box.cx, box.cy], [box.cx, box.y0 + 10], [box.x0 + 6, box.cy], [box.x1 - 6, box.cy]].some(([x, y]) => hasLineOfSight(p.x, p.y, x, y))) return null;   // 整根被牆擋住
  // 子彈停在防護罩表面（蛋殼上朝溫特那一側）；溫特站在防護罩裡面的話就打在柱子上
  const dx = p.x - S.cx, dy = p.y - S.cy, n = Math.hypot(dx / S.rx, dy / S.ry);
  const hit = n > 1 ? { x: S.cx + dx / n, y: S.cy + dy / n } : { x: Math.max(box.x0, Math.min(box.x1, aim.x)), y: Math.max(box.y0, Math.min(box.y1, aim.y)) };
  return { x: hit.x, y: hit.y, fpShieldRef: true, d, onBody };
}
// 特殊子彈（分裂彈、雷電彈…）用的假目標：hitBox＝柱子身上打得到的範圍、hitPt＝子彈停在防護罩表面朝溫特那一點（js/special-guns.js 的 bulletShotTargets）
function finalPillarShieldProxy(p) {
  if (!finalPillarShielded() || !p) return null;
  const P = G.finalPillar, box = finalPillarBox(), S = fpShieldEllipse();
  const dx = p.x - S.cx, dy = p.y - S.cy, n = Math.hypot(dx / S.rx, dy / S.ry);
  const hit = n > 1 ? { x: S.cx + dx / n, y: S.cy + dy / n } : { x: box.cx, y: box.cy };   // 溫特站在防護罩裡面：打在柱子上
  if (!P.shotProxy) P.shotProxy = { fpShieldRef: true };
  return Object.assign(P.shotProxy, { x: box.cx, y: box.y1, hitPt: hit, hitBox: box });
}
// 打中防護罩：閃一下、冒光點、提示「受其他異質核心保護」（不扣血、不跳數字）
function finalPillarShieldHit(x, y) {
  const P = G.finalPillar; if (!P) return;
  P.shieldFlashT = FP_SHIELD_FLASH; P.shieldHit = { x, y };
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 70;
    G.effects.push({ ember: true, spark: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 30, r: 1.2 + Math.random() * 1.3, life: .3 + Math.random() * .2, life0: .5, color: i % 2 ? '#c47dff' : '#f2e6ff' });
  }
  const now = performance.now() / 1000;
  if (!(now - (P.shieldTipAt || -99) < FP_SHIELD_TIP_GAP)) {
    P.shieldTipAt = now;
    const left = typeof fsLeftCores === 'function' && G.finalStage ? fsLeftCores() : 0;   // 還沒耗盡的核心（js/final-stage.js）
    if (typeof flash === 'function') flash(FP_SHIELD_TIP + (left ? '（還有 ' + left + ' 顆）' : ''), P.cx, P.rect.y + P.rect.h * .3, '#e3c8ff', 1.2);
  }
  if (typeof sfxAt === 'function') sfxAt('glassKnock', x, y, .5, 'fp-shield-hit');   // 先借敲玻璃的聲音
}
// 每幀：防護罩閃光倒數（js/final-fight.js 的 updateFinalFight 在波次中呼叫）
function finalPillarShieldStep(dt) { const P = G && G.finalPillar; if (P && P.shieldFlashT > 0) P.shieldFlashT -= dt; }
// 柱子的擋路格（物件編輯器設的自帶碰撞格，data/prop-collisions.js）：看得穿、子彈打得過去，
// 不然站在柱子下面那一側就打不到柱子（js/maploader.js 的 lineOfSightRaw 問這裡；算光照時照舊擋光）
function finalPillarSeeThroughCell(c, r) {
  const P = G && G.finalPillar; if (!P || P.broken) return false;
  if (!P.cells) P.cells = new Set(typeof propCellsOfStamp === 'function' ? propCellsOfStamp(P.s, P.s.id) : []);
  return P.cells.has(c + ',' + r);
}
// 柱子打破：擋路格拿掉（地圖編輯器自己畫的紅格不動），怪物、隊員重新找路
function fpClearWalls() {
  const P = G.finalPillar; if (!P || typeof propCellsOfStamp !== 'function') return;
  const drawn = new Set((MAP && MAP.solid) || []);
  for (const k of propCellsOfStamp(P.s, P.s.id)) if (!drawn.has(k)) {
    mapWalls.delete(k);
    if (typeof mapSolidOffsets !== 'undefined' && typeof propAddedOffsets !== 'undefined' && propAddedOffsets.has(k)) delete mapSolidOffsets[k];
  }
  if (typeof computeFlow === 'function') computeFlow();
  for (const a of [...(G.towers || []), ...(G.npcs || [])]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
  for (const e of G.enemies || []) if (typeof resetEnemyNavigation === 'function') resetEnemyNavigation(e);
}

// 能量線：每顆還沒耗盡的異質核心都有一條淡紫色的線連到柱子（防護罩靠它們撐，js/final-stage.js）
// 亮著（這一波）的那顆比較亮、有光點流向柱子；柱子被打中、防護罩閃一下時，線也跟著亮
function fpDrawEnergyLines(ctx, now) {
  const P = G.finalPillar; if (!P || !G.finalStage || !G.cores) return;
  const fl = Math.max(0, P.shieldFlashT || 0) / FP_SHIELD_FLASH, tx = P.cx, ty = P.rect.y + P.rect.h * .5;
  ctx.save(); ctx.lineCap = 'round';
  for (const c of G.cores) {
    if (c.dead || c.fsState === 'done') continue;
    const lit = c.fsState === 'lit', lift = typeof coreLift === 'function' ? coreLift(c) : 0;
    const sx = c.x, sy = c.y - 40 - lift, mx = (sx + tx) / 2, my = Math.min(sy, ty) - 60;   // 往上拱一點的弧線
    const base = lit ? .32 + .12 * Math.sin(now * 4 + c.seed) : .13;
    ctx.globalAlpha = Math.min(1, base + .55 * fl);
    ctx.strokeStyle = lit ? '#d69bff' : '#a77bff'; ctx.lineWidth = lit ? 2.2 : 1.4; ctx.shadowColor = '#b57bff'; ctx.shadowBlur = lit ? 10 : 6;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    if (lit) {   // 光點沿著線流向柱子
      ctx.shadowBlur = 8; ctx.fillStyle = '#f2e6ff';
      for (let i = 0; i < 4; i++) {
        const u = (now * .35 + i / 4 + c.seed) % 1, a = 1 - u;
        const x = a * a * sx + 2 * a * u * mx + u * u * tx, y = a * a * sy + 2 * a * u * my + u * u * ty;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ---- 柱子上露出來的紫色礦會發光 ----
// 做法：把柱子目前那張圖裡「偏紫色」的像素挑出來，做成一張只有礦的發光圖（每張圖只算一次、存起來），
// 畫在黑幕上面，用「加亮」的方式疊上去，一明一暗地呼吸，外面再暈一圈紫光。
// 柱子的圖換成 02、03（核心露出更多）時，發光的範圍也跟著變大。
// 亮度、呼吸幅度、外暈大小、照亮半徑都在怪物編輯器「🐍 最終BOSS戰」的 pillar（oreGlow、oreGlowPulse、oreGlowBlur、oreGlowLight）
const fpGlowCfg = () => { const C = fpCfg() || {}; return { strength: C.oreGlow ?? .85, pulse: C.oreGlowPulse ?? .35, blur: C.oreGlowBlur ?? 14, light: C.oreGlowLight ?? 110 }; };
const fpOreMasks = {};
function fpOreMask(t) {
  if (!t) return null;
  const hit = fpOreMasks[t.id]; if (hit !== undefined) return hit;
  const img = typeof tileImage === 'function' ? tileImage(t) : null; if (!img || !img.naturalWidth) return null;   // 圖還沒載好：下一幀再試
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  let d; try { d = x.getImageData(0, 0, W, H); } catch (err) { return (fpOreMasks[t.id] = null); }
  const a = d.data; let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], g = a[i + 1], b = a[i + 2], al = a[i + 3];
    const purple = Math.min(b - g, (r - g) * 2) - 20;   // 越紫越大；灰色的柱子本體是 0 以下
    if (al < 10 || purple <= 0) { a[i + 3] = 0; continue; }
    const k = Math.min(1, purple / 60);
    a[i] = 215; a[i + 1] = 160; a[i + 2] = 255; a[i + 3] = Math.round(al * k);   // 換成亮一點的淡紫色
    const p = i / 4; n++; sx += p % W; sy += (p / W) | 0;
  }
  x.putImageData(d, 0, 0);
  return (fpOreMasks[t.id] = n ? { c, W, H, mx: sx / n / W, my: sy / n / H } : null);   // mx、my＝礦的中心在圖上的位置（0～1），放光源用
}
function fpOreMaskNow() {
  const P = G && G.finalPillar; if (!P || P.broken) return null;
  return fpOreMask(finalPillarDisplayTile(P.s, mapTileById(P.s.id)));
}
function fpDrawOreGlow(ctx, now) {
  const P = G.finalPillar, m = fpOreMaskNow(); if (!m) return;
  const R = P.rect, G0 = fpGlowCfg(); if (!(G0.strength > 0)) return;
  const k = G0.strength * (1 - G0.pulse + G0.pulse * (.5 + .5 * Math.sin(now * 2.4)));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = k * .9; ctx.shadowColor = '#b46cff'; ctx.shadowBlur = G0.blur;   // 外暈
  ctx.drawImage(m.c, R.x, R.y, R.w, R.h);
  ctx.shadowBlur = 0; ctx.globalAlpha = k * .6; ctx.drawImage(m.c, R.x, R.y, R.w, R.h);   // 礦本身再亮一層
  ctx.restore();
}
// 礦發出的紫光也會照亮柱子周圍（js/lighting.js 的 visualLights 收集）
function finalPillarLights() {
  const P = G && G.finalPillar, F = G && G.finalFight; if (!P || !F || P.broken) return [];
  const m = fpOreMaskNow(), G0 = fpGlowCfg(); if (!m || !(G0.light > 0) || !(G0.strength > 0)) return [];
  const now = performance.now() / 1000, R = P.rect, sk = Math.min(1, G0.strength / .85);   // 發光調暗，照到周圍的光也跟著變弱
  return [{ x: R.x + R.w * m.mx, y: R.y + R.h * m.my, r: G0.light * (1 + .25 * P.stage), life: 1, life0: 1,
    power: sk * (.55 + .1 * P.stage + .12 * G0.pulse / .35 * Math.sin(now * 2.4)), color: [190, 110, 255] }];
}

// ---- 世界裡：防護罩（js/render.js 在 drawFinalFightFx 後面呼叫）----
function drawFinalPillarFx(ctx) {
  const P = G && G.finalPillar, F = G && G.finalFight; if (!P || !F || P.broken) return;
  const now = performance.now() / 1000, R = P.rect, cx = P.cx, cy = R.y + R.h * .55, rx = R.w * .8, ry = R.h * .56;
  fpDrawOreGlow(ctx, now);   // 露出來的礦發光（畫在黑幕上面，暗處也看得到）
  ctx.save();
  if (F.phase === 'wait') {   // 防護罩：平常看不到，被打中才閃一下（半透明紫色的蛋殼，表面有流動的光紋）
    fpDrawEnergyLines(ctx, now);   // 還沒耗盡的核心連到柱子的能量線
    const fl = P.shieldFlashT || 0; if (fl <= 0) { ctx.restore(); return; }
    const age = FP_SHIELD_FLASH - fl, vis = Math.min(1, age / .06) * Math.min(1, fl / (FP_SHIELD_FLASH * .7));   // 一打到馬上亮、再慢慢淡掉
    ctx.globalAlpha = vis;
    if (P.shieldHit) {   // 打中的那一點：一圈亮光往外擴散
      const k = Math.min(1, age / .35);
      ctx.save(); ctx.globalAlpha = vis * (1 - k); ctx.strokeStyle = '#f4ecff'; ctx.lineWidth = 2.5; ctx.shadowColor = '#c08bff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(P.shieldHit.x, P.shieldHit.y, 4 + 26 * k, 3 + 18 * k, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    const pulse = .5 + .5 * Math.sin(now * 2.2);
    const g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * .3, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(150,90,255,0)'); g.addColorStop(.8, `rgba(160,100,255,${.1 + .05 * pulse})`); g.addColorStop(1, `rgba(210,170,255,${.28 + .1 * pulse})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(220,190,255,${.45 + .25 * pulse})`; ctx.lineWidth = 2; ctx.shadowColor = '#b57bff'; ctx.shadowBlur = 12; ctx.stroke();
    ctx.lineWidth = 1.2; ctx.shadowBlur = 0;
    for (let i = 0; i < 4; i++) {   // 繞著轉的光紋
      const a = now * (.6 + i * .15) + i * 1.6, len = .5 + .2 * Math.sin(now + i);
      ctx.strokeStyle = `rgba(235,215,255,${.25 + .15 * Math.sin(now * 3 + i)})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx * (.94 - i * .1), ry * (.94 - i * .08), 0, a, a + len); ctx.stroke();
    }
  } else if (P.shieldBreakT > 0) {   // 防護罩碎掉的一瞬間：外圈往外散、淡掉
    const k = 1 - P.shieldBreakT / .7;
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#efe0ff'; ctx.lineWidth = 3; ctx.shadowColor = '#b57bff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * (1 + k * .5), ry * (1 + k * .5), 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// ---- 畫面上（螢幕座標；js/final-fight.js 的 drawFinalFightScreen 呼叫）：變紫、裂痕、錯位、碎掉、閃黑、核心柱血條 ----
function drawFinalPillarScreen(ctx, cv) {
  const P = G && G.finalPillar, F = G && G.finalFight; if (!P || !F) return;
  if (F.phase !== 'pillar' && F.phase !== 'shatter') return;
  const pc = ctx.canvas, W = pc.width, H = pc.height, C = fpCfg(), S = P.sh, T = fpTimes();   // 遊戲先畫在比較大的畫布上再縮放：照實際畫布的像素畫，才會蓋滿整個畫面
  const t = S ? S.t : 0, lv = P.cstage;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const before = F.phase === 'pillar' || t < T.a2;   // 還沒碎掉：畫變紫和裂痕
  if (before && lv > 0) {
    ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = fpLv(C.purpleLv, lv); ctx.fillStyle = '#7a3cff'; ctx.fillRect(0, 0, W, H);   // 畫面變紫（保留亮暗，只換顏色）
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const im = FP_CRACK_ART[Math.min(lv, FP_CRACK_ART.length) - 1];   // 裂痕圖：照比例放大蓋滿畫面（超出的部分切掉）
    if (im && im.complete && im.naturalWidth) { const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * sc, h = im.naturalHeight * sc; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
    if (F.phase === 'pillar' && P.flashT > 0) { ctx.globalAlpha = .7 * P.flashT / Math.max(.01, C.crackFlash); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }   // 裂開那一下白閃
  }
  // 打的時候偶爾錯位一下
  if (F.phase === 'pillar' && P.glitchT > 0) fpGlitch(ctx, pc, P.glitchAmt);
  if (F.phase === 'shatter' && S) {
    if (t < T.a1) {   // ① 錯位：越來越亂，最後一刻白閃
      const g = t / C.glitch;
      fpGlitch(ctx, pc, .5 + .9 * g);
      if (g > .85) { ctx.globalAlpha = (g - .85) / .15 * .8; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    } else if (t < T.a2) {   // ② 畫面碎成玻璃碎片飛走，後面是黑的
      if (!S.snap) { S.snap = fpCopy(pc, 'snap'); S.shards = fpMakeShards(W, H); }   // 碎掉的那一刻把畫面拍下來（含裂痕）
      fpDrawShards(ctx, W, H, S, (t - T.a1) / C.shatter);
    } else if (t < T.a3) {   // ③ 閃黑幾下（亮的時候畫面錯位）
      const b = fpBlinkPhase(t - T.a2);
      if (b.dark) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
      else fpGlitch(ctx, pc, .6);
    } else {   // ④ 蛇王出現：白光慢慢退掉
      const r = (t - T.a3) / .5;
      if (r < 1) { ctx.globalAlpha = .7 * (1 - r); ctx.fillStyle = '#f3e6ff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }
  }
  ctx.restore();
  // 核心柱血條（跟蛇王的血條同一個樣子、同一個位置；黃線＝畫面裂開的血量位置）
  const e = P.e;
  if (F.phase === 'pillar' && e) {
    const w = Math.min(560, cv.width * .5), h = 14, x = (cv.width - w) / 2, y = 62, ratio = Math.max(0, e.hp / e.maxhp);
    ctx.save();
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(FP_NAME, cv.width / 2, y - 3); ctx.fillStyle = '#e3b8ff'; ctx.fillText(FP_NAME, cv.width / 2, y - 3);
    ctx.fillStyle = 'rgba(10,6,16,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeStyle = '#a970ff'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0); grad.addColorStop(0, '#5a2bd8'); grad.addColorStop(1, '#d08bff');
    ctx.fillStyle = e.hitT > 0 ? '#ffffff' : grad; ctx.fillRect(x, y, w * ratio, h);
    ctx.fillStyle = '#ffd36b'; for (const m of fpCfg().crackAt) ctx.fillRect(x + w * m - 1, y - 3, 2, h + 6);   // 核心露出更多的血量位置
    ctx.restore();
  }
}

// 拷一份目前的畫面（暫存的畫布重複使用；snap＝碎掉那一刻拍的照片，每次重拍）
const fpCanvases = {};
function fpCopy(cv, key) {
  let c = fpCanvases[key];
  if (key === 'snap' || !c) c = fpCanvases[key] = document.createElement('canvas');
  if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
// 只留一種顏色的拷貝（紅色、青色），用來做紅藍分離
function fpTint(src, key, col) {
  let c = fpCanvases[key]; if (!c) c = fpCanvases[key] = document.createElement('canvas');
  if (c.width !== src.width || c.height !== src.height) { c.width = src.width; c.height = src.height; }
  const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
  return c;
}
// 畫面錯位：一條條橫的畫面左右亂跳、紅藍色分開；amt＝多亂（0～1.5）
function fpGlitch(ctx, cv, amt) {
  if (!(amt > 0)) return;
  const W = cv.width, H = cv.height, src = fpCopy(cv, 'glitch');
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // 紅藍分離：畫面整個換成「紅色往一邊、青色往另一邊」疊起來
  if (Math.random() < .5 + .4 * Math.min(1, amt)) {
    const d = Math.round((4 + 14 * amt) * (Math.random() < .5 ? -1 : 1)), red = fpTint(src, 'red', '#ff0000'), cyan = fpTint(src, 'cyan', '#00ffff');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(red, d, 0); ctx.drawImage(cyan, -d, 0); ctx.globalCompositeOperation = 'source-over';
  }
  // 橫條亂跳
  const n = Math.round(4 + 10 * amt);
  for (let i = 0; i < n; i++) {
    const y = Math.random() * H, h = Math.max(2, Math.random() * H * (.02 + .07 * Math.min(1, amt))), dx = (Math.random() * 2 - 1) * W * .07 * amt;
    ctx.drawImage(src, 0, y, W, h, dx, y, W, h);
  }
  // 幾條細細的雜訊線
  ctx.globalAlpha = Math.min(.5, .25 * amt);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.random() < .5 ? '#ffffff' : '#c78bff'; ctx.fillRect(0, Math.random() * H, W, 1 + Math.random() * 2); }
  ctx.restore();
}
// 玻璃碎片：把畫面切成歪歪的三角形，每片從中間往外飛、邊轉邊掉
function fpMakeShards(W, H) {
  const cols = 8, rows = 6, pts = [];
  for (let r = 0; r <= rows; r++) { pts.push([]); for (let c = 0; c <= cols; c++) {
    const edge = r === 0 || c === 0 || r === rows || c === cols, j = edge ? 0 : .35;
    pts[r].push([(c + (Math.random() - .5) * j * 2) / cols * W, (r + (Math.random() - .5) * j * 2) / rows * H]);
  } }
  const out = [], ox = W / 2, oy = H * .45;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
    const tris = Math.random() < .5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
    for (const poly of tris) {
      const cx = (poly[0][0] + poly[1][0] + poly[2][0]) / 3, cy = (poly[0][1] + poly[1][1] + poly[2][1]) / 3;
      const dx = cx - ox, dy = cy - oy, L = Math.hypot(dx, dy) || 1, sp = (.35 + Math.random() * .5) * W;
      out.push({ poly, cx, cy, vx: dx / L * sp, vy: dy / L * sp - H * (.2 + Math.random() * .3), spin: (Math.random() * 2 - 1) * 5, delay: L / W * .25 + Math.random() * .08 });
    }
  }
  return out;
}
function fpDrawShards(ctx, W, H, S, k) {
  const dur = fpCfg().shatter, dpr = Math.max(1, W / (ctx.canvas.clientWidth || W));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (const s of S.shards) {
    const t = Math.max(0, k * dur - s.delay), g = H * 2.2;
    const x = s.vx * t, y = s.vy * t + .5 * g * t * t, rot = s.spin * t, sc = Math.max(.2, 1 - t * .35);
    if (s.cy + y > H * 1.6) continue;
    ctx.save();
    ctx.translate(s.cx + x, s.cy + y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-s.cx, -s.cy);
    ctx.beginPath(); ctx.moveTo(s.poly[0][0], s.poly[0][1]); ctx.lineTo(s.poly[1][0], s.poly[1][1]); ctx.lineTo(s.poly[2][0], s.poly[2][1]); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(S.snap, 0, 0); ctx.restore();
    ctx.strokeStyle = 'rgba(240,225,255,.7)'; ctx.lineWidth = 1.2 * dpr; ctx.stroke();   // 碎片的亮邊
    if (t > 0) { ctx.globalAlpha = Math.min(.35, t); ctx.fillStyle = '#ffffff'; ctx.fill(); }   // 飛起來時反光
    ctx.restore();
  }
}

// ---- 只看表演（測試用）：網址加 pillarDemo=1，例如「塔防原型.html?preview=1&pillarDemo=1」（地圖預覽台北車站大廳）----
// 一進地圖先看 3 秒防護罩，然後跳過波次 → 防護罩消失 → 核心柱自己慢慢掉血（看換圖、變色、裂痕）→ 打破的表演 → 蛇王出現；溫特一直滿血
(() => {
  if (typeof location === 'undefined' || !/[?&]pillarDemo=1(&|$)/.test(location.search)) return;
  let placed = false, wait = 0, pre = 0;
  setInterval(() => {
    const P = typeof G !== 'undefined' && G && G.finalPillar, F = G && G.finalFight; if (!P || !F || !G.running || G.over) return;
    const p = G.player; if (p) p.hp = p.maxhp;
    if (!placed && p) { placed = true; p.x = P.cx + 120; p.y = P.cy + 60; }   // 站在柱子旁邊，鏡頭才看得到
    if (F.phase === 'wait' && G.finalStage && (pre += .1) > 3 && typeof finalStageSkipWaves === 'function') finalStageSkipWaves();   // 跳過全部波次
    if (F.phase === 'pillar' && P.e && P.e.hp > 0) {
      wait += .1; if (wait < 2) return;   // 先看 2 秒防護罩碎掉
      P.e.hp = Math.max(0, P.e.hp - P.e.maxhp / 80); P.e.hitT = .1;   // 大約 8 秒掉完
    }
  }, 100);
})();

// ---- 「▶ 跳過波次，打核心柱」按鈕（測試用）：地圖預覽台北車站大廳時，出現在畫面下方編輯器那一排的最前面 ----
// 按了不重新載入：直接把塔防波次全部結束 → 防護罩消失 → 溫特被移到柱子旁邊，自己打核心柱，打破後接著測蛇王的階段
// 只有還在塔防波次（防護罩還在）時才出現；按過之後按鈕就消失，想再測一次就重新整理
(() => {
  if (typeof document === 'undefined' || !/[?&]preview=1(&|$)/.test(location.search)) return;   // 只有「▶ 預覽遊戲」打開的視窗才有
  setInterval(() => {
    const bar = document.getElementById('editors'); if (!bar) return;
    let a = document.getElementById('pillarDemoBtn');
    const F = typeof G !== 'undefined' && G && G.finalFight;
    const show = !!(F && G.finalPillar && G.finalStage && F.phase === 'wait' && !G.finalStage.woke);
    if (!show) { if (a) a.remove(); return; }
    if (a) return;
    a = document.createElement('a');
    a.id = 'pillarDemoBtn'; a.href = '#';
    a.textContent = '▶ 跳過波次，打核心柱';
    a.title = '直接結束全部塔防波次：防護罩消失，溫特移到核心柱旁邊，自己打破柱子後測試蛇王的階段';
    a.style.cssText = 'border-color:#a970ff;color:#e3c8ff';
    a.onclick = ev => {
      ev.preventDefault();
      if (!G.running || G.over || typeof finalStageSkipWaves !== 'function') return;
      finalStageSkipWaves();   // 塔防波次全部結束（js/final-stage.js）→ 防護罩碎掉、核心柱變成打得到
      const P = G.finalPillar, p = G.player;
      if (P && p) { p.x = P.cx + 120; p.y = P.cy + 60; }   // 站到柱子旁邊，馬上就能打
      a.remove();
    };
    bar.prepend(a);
  }, 500);
})();
