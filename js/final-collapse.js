/* ===== 最終 BOSS 倒下 → 台北車站大廳崩塌 → 搭捷運逃出去 =====
   2026-12-06 nakedwind：BOSS 不會死掉、不會消失，演出改成：
   1. 倒下（F.phase 'dying'）：兩條蛇慢慢變暗、閉上眼睛，整隻稍微往下沉；
      接著只有中間的異質核心破掉（核心那張圖不畫了，噴出紫色碎片）。
   2. 崩塌（F.phase 'collapse'）：整個大廳一直震動，天花板不斷掉粉塵、碎石、石塊，
      還會掉下「捷運方柱」（2×8 格，tile_mrt_pillar_a 那張圖）：先出現影子，砸下來地上留一個大破洞，
      柱子插在洞裡、底下兩格擋路（跟障礙物一樣，人和怪物都過不去）。
      BOSS 也會被柱子和落石砸中、慢慢被埋住。
      崩塌開始後 time 秒內要搭上大廳下面的捷運（紫黑色列車）：列車會停在月台、門一直開著等溫特，
      溫特一上車就關門開走 → 畫面黑掉 → 作戰勝利、結算 → 回應變中心。
      時間到還沒上車：大廳整個塌下來，溫特陣亡（可以重來）。
   柱子會不會把路堵死：每根要擋路的柱子落地前先算一次「溫特走得到列車嗎」，
   會堵死的那根就只當裝飾（照樣砸下來、照樣有破洞，只是不擋路）。

   接在：js/final-fight.js 的 updateFinalFight（dying／collapse 兩段）、finalFightSortables、drawFinalFightFx、drawFinalFightScreen；
         js/final-boss.js 的 finalBossSortables（變暗、閉眼、下沉、核心破掉、被埋）；
         js/mrt-train.js（列車停著等溫特 finalEscapeHold、上車開走就結算 finalEscapeRide）。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_COLLAPSE = applyBossSettings('FINAL_COLLAPSE', {
  thumb: 'images/捷運車站/pillar_A.png',   // 怪物編輯器列表用的小圖
  dimTime: 3,        // BOSS 打倒後幾秒內慢慢變暗（同時閉上眼睛）
  dimLevel: .65,     // 變多暗（0～1，1＝全黑）
  sinkAt: 1.6,       // 打倒後第幾秒開始往下墜
  sinkTime: 3.6,     // 往下墜要幾秒
  sinkPx: 80,        // 往下墜多少像素（40＝一格）
  coreBreakAt: 6,    // 打倒後第幾秒中間的核心破掉
  chargeTime: 2.8,   // 核心破掉前幾秒開始發出強光（越來越亮、越來越大，最後白光一閃才碎掉）
  chargeSize: 170,   // 強光最亮時的半徑（像素）
  collapseAt: 10,    // 打倒後第幾秒倒下表演結束（鏡頭滑回溫特之後才開始崩塌、開始倒數）
  camera: {          // 倒下表演的鏡頭：戰場時間停住、溫特不能動，鏡頭固定在蛇王身上，看完變暗下墜和核心破掉才滑回溫特（js/boss-cinema.js 的共用演出）
    focusUp: 4.5,    // 鏡頭對準蛇王腳下（地上的影子）往上幾格；會再加上往下墜的一半，下墜後整條蛇都在畫面中間
    zoom: 1,         // 鏡頭拉遠倍率（1＝不拉遠，.8＝看到的範圍大 25%）
    shake: 1.5,      // 表演中畫面一直微微顫抖的大小（像素；核心發強光時會越抖越大）
    holdAfter: .6,   // 表演演完後多停幾秒才滑回溫特
  },
  time: 90,          // 崩塌開始後幾秒內要搭上捷運，時間到還沒上車＝溫特陣亡
  shake: 1.6,        // 崩塌時畫面一直震動的大小
  dustEvery: .1,     // 平均幾秒從天花板掉一團粉塵／小碎石（只是畫面，不會受傷）
  bigEvery: .7,      // 平均幾秒掉一顆大石塊（只是畫面，不會受傷，落地留碎石）
  rockEvery: 1.2,    // 平均幾秒掉一顆「會砸人」的落石（有影子預告；傷害照「🐍 最終BOSS戰」的落石 rockfall）
  rockAim: .4,       // 會砸人的落石有幾成瞄準溫特或隊員站的地方（其他落在附近）
  rockNear: [1, 7],  // 沒瞄準的落石落在溫特附近幾格內（最近～最遠）
  pillarFirst: 2.5,  // 崩塌開始後第幾秒掉第一根柱子
  pillarEvery: [5, 9],   // 之後每隔幾秒掉一根柱子（隨機，最短～最長）
  pillarWarn: 1.6,   // 柱子落下前，地上的影子預告幾秒
  pillarNear: [2, 8],    // 柱子落在溫特附近幾格內（最近～最遠）
  pillarAim: .25,    // 柱子有幾成直接瞄準溫特站的地方
  pillarTrainGap: 100,   // 柱子底部至少離列車上緣幾像素（越大越往上）
  crushW: 1.1,       // 被柱子正面砸中＝直接死掉：柱子底部中央左右幾格內（柱子 2 格寬，1.1＝兩格再寬一點點）
  crushUp: 1,        // 　　　　　　　　　　　　　　底部往上幾格內（站在柱子影子裡）
  crushDown: .5,     // 　　　　　　　　　　　　　　底部往下幾格內
  flingRadius: 4.5,  // 柱子落地的震波：幾格內的人會被震飛（溫特、隊員）
  flingDist: 3,      // 最靠近的人被震飛幾格（越遠飛越近）
  flingHeight: 60,   // 被震飛時飛多高（像素）
  flingTime: .55,    // 被震飛在空中幾秒
  flingDamage: 8,    // 被震飛扣多少血（溫特、隊員一樣）
  pillarShake: 26,   // 柱子落地畫面震多大（劇烈搖晃）
  quakeTime: .8,     // 落地後繼續劇烈搖晃幾秒
  escapeRecheck: 2,  // 隊員逃去列車：每隔幾秒重新確認一次（被打斷、列車剛到站時重新出發）
  escapeStuck: 2.5,  // 隊員逃去列車：被擋住幾秒走不動，就換車廂裡另一格重新出發
  holeScale: 2.6,    // 柱子砸出的破洞放大幾倍（破洞圖原本 114×89 像素）
  bury: [2, 5, 8.5, 12],   // 崩塌開始後第幾秒有大石塊從天花板砸在 BOSS 身上
  bossPillarAt: [1.5, 3.5, 6, 9],   // 崩塌開始後第幾秒，BOSS 旁邊的 4 根柱子依序掉下來、倒在牠身上（位置在 js/final-collapse.js 的 FC_BOSS_PILLARS）
  fallTilt: 14,      // 柱子從天花板掉下來時斜幾度（每根隨機左斜或右斜）
  toppleChance: .5,  // 其他地方掉下來的柱子有幾成會倒下（倒下的柱子躺在地上擋路，8×2 格；會堵死去列車的路就只當裝飾）
  toppleTime: .9,    // 柱子落地後花幾秒倒下（越倒越快）
  holeSlow: .5,      // 走進柱子砸出的破洞裡，走路速度變成幾倍（溫特、隊員、怪物都一樣）
  holeSlowSize: .7,  // 破洞減速的範圍佔破洞圖的多大（1＝整張圖那麼大）
  buryDim: .75,      // BOSS 被埋住後多暗（0～1）
});

const FC_PILLAR_ART = 'images/捷運車站/pillar_A.png';   // 捷運方柱（2×8 格；地圖上的 tile_mrt_pillar_a）
const FC_HOLE_ART = 'images/破損建築/hole02.png';        // 地上的破洞
const FC_CRATER_ART = 'images/破損建築/floor-crater.png';   // 破洞旁邊翻起來的地板碎塊
const FC_PILE_ART = ['images/破損建築/rubble-pile-large.png', 'images/破損建築/rubble-pile-medium.png', 'images/破損建築/rubble-slab-fragments.png'];   // 埋住 BOSS 的碎石堆
const fcRand = (a, b) => a + Math.random() * (b - a);
const fcImg = f => typeof monsterImage === 'function' ? monsterImage(f) : null;
const fcReady = im => im && im.complete && im.naturalWidth > 0;
window.addEventListener('load', () => {
  (typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => [FC_PILLAR_ART, FC_HOLE_ART, FC_CRATER_ART, ...FC_PILE_ART].forEach(fcImg), 'late');   // 先載好，第一次砸下來才不會閃空白（排在背景隊伍最後面，js/asset-gate.js）
  if (typeof obstacleImgs !== 'undefined') obstacleImgs.fcPillar = { h: fcImg(FC_PILLAR_ART) };   // 落地擋路的柱子：render.js 的 drawObstacle 照 type 找圖，整張畫滿 2×8 格
});

// ---- 倒下表演的鏡頭（js/final-fight.js 的 ffStartDeath 一進入倒下就呼叫）----
// 戰場時間停住、溫特不能動，鏡頭滑到蛇王身上：看完變暗、閉眼、往下墜、核心破掉，鏡頭才滑回溫特；
// 停住的時候只跑倒下表演本身（不會在這裡開始崩塌），鏡頭回到溫特、遊戲繼續的下一幀才跳「大廳要崩塌了」
function finalCollapseDeathCam() {
  if (typeof startBossCinema !== 'function') return;
  if (FC_DEMO.on) { FC_DEMO.on = false; window.NO_BOSS_CINEMA = FC_DEMO.noCine; }   // 測試按鈕跳過的是前面的演出，倒下表演照樣要看
  if (typeof resetBossCinema === 'function' && bossCinemaActive()) resetBossCinema();
  const F = G.finalFight, C = FINAL_COLLAPSE, Cm = C.camera || {}, g = F.pos || finalBossSpotRaw() || ffBodyCenter();   // 蛇王腳下（影子的位置）
  startBossCinema({
    focus: { x: g.x, y: g.y + (C.sinkPx || 0) * .5 - CELL * (Cm.focusUp ?? 4.5) },   // 以腳下為準往上算，跟著下墜的位置一起移：蛇頭到盤起來的身體都在畫面裡
    tick: dt => {
      if (F.deathT < C.collapseAt) finalCollapseDyingStep(dt); else F.deathT += dt;
      finalCollapseFxStep(dt);
      if (typeof addShake === 'function') addShake((Cm.shake ?? 1.5) * (1 + 2 * fcChargeK()) * fcRand(.7, 1));   // 畫面微微顫抖（核心發強光時抖得更大）
    },
    done: () => F.deathT >= C.collapseAt && !(F.fcCoreShards && F.fcCoreShards.some(q => q.life > .6)),   // 核心碎片也差不多落地淡掉了
    holdAfter: Cm.holdAfter ?? .6,
    zoom: Cm.zoom ?? 1, bars: 0,   // 不要上下黑邊（2026-12-07 使用者要拿掉，固定 0，編輯器草稿裡的舊數字也蓋不過來）
    maxTime: C.collapseAt + 6,
  });
}
// ---- 1. 倒下：變暗、閉眼、下墜、核心破掉（js/final-fight.js 的 updateFinalFight 在 dying 階段每幀呼叫；回傳 true＝倒下演完，開始崩塌）----
function finalCollapseDyingStep(dt) {
  const F = G.finalFight, C = FINAL_COLLAPSE;
  F.deathT += dt;
  fcCallTrains();   // BOSS 一倒下，列車就開進來停著等溫特
  if (!F.coreBroken && F.deathT >= C.coreBreakAt) fcBreakCore();
  else if (!F.coreBroken && fcChargeK() > 0) {   // 快碎掉了：核心發強光，照亮周圍
    const c = ffCorePoint(), k = fcChargeK();
    if (!F.fcCharging) { F.fcCharging = true; if (typeof sfxAt === 'function') sfxAt('corrosionImpact', c.x, c.y, .8, 'fc-charge', 'FINAL_BOSS'); }
    if (typeof addLightFlash === 'function' && Math.random() < dt * 12) addLightFlash('core', c.x, c.y, .6 + 1.4 * k);
    if (Math.random() < dt * 8) G.effects.push({ ring: true, x: c.x, y: c.y, r: 90 * (1 - k) + 20, r2: 6, life: .3, life0: .3, color: '#ffffff' });   // 光往核心裡面收
  } else if (!F.coreBroken && Math.random() < dt * 5) {   // 核心快撐不住：身上冒小光圈、輕輕震
    const c = ffCorePoint();
    G.effects.push({ ring: true, x: c.x + fcRand(-20, 20), y: c.y + fcRand(-20, 20), r: 3, r2: 34, life: .35, life0: .35, color: Math.random() < .5 ? '#ffffff' : '#c78bff' });
    if (typeof addShake === 'function') addShake(2);
  }
  return F.deathT >= C.collapseAt;
}
// 核心發強光的進度（0＝還沒開始，1＝快碎掉、最亮）；碎掉後是 0
function fcChargeK() {
  const F = G && G.finalFight, C = FINAL_COLLAPSE; if (!F || F.phase !== 'dying' || F.coreBroken) return 0;
  const t0 = C.coreBreakAt - Math.max(.1, C.chargeTime || 0);
  return Math.max(0, Math.min(1, (F.deathT - t0) / Math.max(.1, C.chargeTime || 0)));
}
// 核心破掉前的強光：白紫色的光暈越來越亮、越來越大，中間一顆刺眼的白點，還有往外射的光芒（畫在黑幕上面）
function fcDrawCoreCharge(ctx) {
  const k = fcChargeK(); if (k <= 0) return;
  const c = ffCorePoint(), now = performance.now() / 1000, e = k * k, R = (FINAL_COLLAPSE.chargeSize || 170) * (.35 + .65 * e) * (1 + .06 * Math.sin(now * 40));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
  g.addColorStop(0, `rgba(255,255,255,${(.95 * e).toFixed(3)})`);
  g.addColorStop(.25, `rgba(235,200,255,${(.75 * e).toFixed(3)})`);
  g.addColorStop(.6, `rgba(180,110,255,${(.35 * e).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,80,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = Math.min(1, e * 1.2); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';   // 往外射的光芒，慢慢轉
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + now * .8, L = R * (.9 + .5 * Math.sin(now * 9 + i * 2.1));
    ctx.lineWidth = 2 + 3 * e; ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * R * .12, c.y + Math.sin(a) * R * .12); ctx.lineTo(c.x + Math.cos(a) * L, c.y + Math.sin(a) * L); ctx.stroke();
  }
  ctx.restore();
}
// 中間的核心破掉：只有核心（兩條蛇還在）
function fcBreakCore() {
  const F = G.finalFight, c = ffCorePoint();
  F.coreBroken = true;
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 260, life: .8, life0: .8, color: '#ffffff' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 6, r2: 160, life: .6, life0: .6, color: '#c78bff' });
  for (let i = 0; i < 46; i++) {   // 紫色碎片噴出來
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 200, L = .6 + Math.random() * .9;
    G.effects.push({ coreMote: true, dark: Math.random() < .3, x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, r: 2 + Math.random() * 3, life: L, life0: L, drag: 2 });
  }
  if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, 3);
  F.fcWhite = .35;   // 碎掉的瞬間：整個畫面白光一閃（drawFinalCollapseFx 畫）
  if (typeof addShake === 'function') addShake(12);
  if (typeof sfxAt === 'function') { sfxAt('glassBreak3', c.x, c.y, 1, 'fc-core'); sfxAt('corrosionImpact', c.x, c.y, .7, 'fc-core2', 'FINAL_BOSS'); sfxAt('oreMine', c.x, c.y, .8, 'fc-core3'); }
  fcCoreShatter();
  if (typeof pushCorrosionMist === 'function') for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2, sp = 10 + Math.random() * 26; pushCorrosionMist(c.x + Math.cos(a) * 16, c.y + Math.sin(a) * 12, Math.cos(a) * sp, Math.sin(a) * sp); }
}
// ---- 蛇王核心碎成好幾塊往外噴飛（照 js/anomalous-core.js 的 breakCore：把核心圖沿著外框切成一圈楔形碎片），落地彈一下後淡出 ----
const FC_CORE_SHARDS = 13;   // 碎成幾塊
let fcCoreBox = null;   // 核心那張圖裡「有畫東西」的範圍（圖片像素；第一次用到時算一次）
function fcCoreLayer() {
  if (typeof FINAL_BOSS === 'undefined' || typeof finalBossImgs === 'undefined') return null;
  const i = FINAL_BOSS.layers.findIndex(l => l.group === 'core'), im = finalBossImgs[i];
  return fcReady(im) ? im : null;
}
function fcCoreBounds(im) {
  if (fcCoreBox) return fcCoreBox;
  const W = im.naturalWidth, H = im.naturalHeight;
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 > x0 && y1 > y0) return (fcCoreBox = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  } catch (e) { /* 讀不到像素（例如直接開檔案）：用整張圖中間一塊 */ }
  return (fcCoreBox = { x: W * .35, y: H * .35, w: W * .3, h: H * .3 });
}
function fcCoreShatter() {
  const F = G.finalFight, im = fcCoreLayer(), spot = typeof finalBossSpot === 'function' ? finalBossSpot() : null;
  if (!im || !spot || typeof finalBossBodyPos !== 'function') return;
  // 核心現在畫在哪（跟 js/final-boss.js 的 drawFinalBossArt 一樣算）
  const t = performance.now() / 1000, look = typeof finalBossLook === 'function' ? finalBossLook() : null;
  const sc = FINAL_BOSS.scale, w = 311 * sc, h = 342 * sc, body = finalBossBodyPos(spot.x, spot.y + (look ? look.sink : 0), t), off = fbGroupOffset('core', t);
  const k = w / im.naturalWidth, left = body.x - w / 2 + off.x, top = body.y - h / 2 + off.y;
  const B = fcCoreBounds(im), cx = B.x + B.w / 2, cy = B.y + B.h * .55;   // 碎裂中心（圖片座標）
  // 外框上平均取幾個點，每片＝中心點＋外框上兩個點（跨過角落就把角落也放進去）
  const rim = [], per = 2 * (B.w + B.h);
  for (let i = 0; i < FC_CORE_SHARDS; i++) {
    let d = (i + Math.random() * .6) / FC_CORE_SHARDS * per;
    if (d < B.w) rim.push([B.x + d, B.y]); else if ((d -= B.w) < B.h) rim.push([B.x + B.w, B.y + d]);
    else if ((d -= B.h) < B.w) rim.push([B.x + B.w - d, B.y + B.h]); else rim.push([B.x, B.y + B.h - (d - B.w)]);
  }
  const corners = [[B.x + B.w, B.y], [B.x + B.w, B.y + B.h], [B.x, B.y + B.h], [B.x, B.y]];
  const side = q => q[1] === B.y && q[0] < B.x + B.w ? 0 : q[0] === B.x + B.w && q[1] < B.y + B.h ? 1 : q[1] === B.y + B.h && q[0] > B.x ? 2 : 3;
  const between = (a, b) => { const out = []; let sd = side(a); for (let n = 0; n < 4 && sd !== side(b); n++) { out.push(corners[sd]); sd = (sd + 1) % 4; } return out; };
  F.fcCoreShards = [];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const jx = cx + (Math.random() * 2 - 1) * 6, jy = cy + (Math.random() * 2 - 1) * 8;   // 中心點稍微錯開，碎片才不會太整齊
    const poly = [[jx, jy], a, ...between(a, b), b];
    const mx = poly.reduce((v, q) => v + q[0], 0) / poly.length, my = poly.reduce((v, q) => v + q[1], 0) / poly.length;
    const ang = Math.atan2(my - cy, mx - cx), sp = 90 + Math.random() * 140;
    F.fcCoreShards.push({ poly, ox: mx, oy: my, k, x: left + mx * k, y: top + my * k, ground: spot.y - 6 + Math.random() * 26,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 120 - Math.random() * 80, rot: 0, spin: (Math.random() * 2 - 1) * 9,
      life: 2 + Math.random() * .8, flash: .14 });
  }
}
function fcCoreShardsStep(dt) {
  const F = G.finalFight, list = F && F.fcCoreShards; if (!list || !list.length) return;
  for (const q of list) {
    q.life -= dt; if (q.flash > 0) q.flash -= dt;
    q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.spin * dt;
    if (q.y > q.ground && q.vy > 0) {   // 落地：彈一下、摩擦、轉速變慢
      q.y = q.ground; q.vy *= -.28; q.vx *= .55; q.spin *= .5;
      if (Math.abs(q.vy) < 25) q.vy = 0;
    }
  }
  F.fcCoreShards = list.filter(q => q.life > 0);
}
function fcDrawCoreShards(ctx) {
  const F = G && G.finalFight, list = F && F.fcCoreShards, im = fcCoreLayer(); if (!list || !list.length || !im) return;
  const white = typeof flashSprite === 'function' ? flashSprite(im, '#ffffff') : null;
  for (const q of list) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, q.life / .5);
    ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.scale(q.k, q.k); ctx.translate(-q.ox, -q.oy);
    ctx.beginPath(); ctx.moveTo(q.poly[0][0], q.poly[0][1]);
    for (let i = 1; i < q.poly.length; i++) ctx.lineTo(q.poly[i][0], q.poly[i][1]);
    ctx.closePath(); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0);
    if (q.flash > 0 && white) { ctx.globalAlpha *= Math.min(1, q.flash / .14); ctx.drawImage(white, 0, 0, im.naturalWidth, im.naturalHeight); }   // 剛碎開時閃白
    ctx.restore();
  }
}
// BOSS 現在的樣子（js/final-boss.js 的 finalBossSortables 問這裡）：null＝照平常畫
//   dim＝多暗（0～1）、sink＝往下沉幾像素、closed＝閉眼、coreGone＝核心破掉不畫、bury＝被埋了幾成（0～1）
function finalBossLook() {
  const F = G && G.finalFight; if (!F || !['dying', 'collapse', 'escaped'].includes(F.phase)) return null;
  const C = FINAL_COLLAPSE, t = F.phase === 'dying' ? F.deathT : 999;
  const bury = Math.min(1, (F.fcBuried || 0) / Math.max(1, (C.bury || []).length + (C.bossPillarAt || []).length));
  const sinkK = Math.max(0, Math.min(1, (t - C.sinkAt) / Math.max(.05, C.sinkTime)));
  return {
    dim: Math.max(C.dimLevel * Math.min(1, t / Math.max(.05, C.dimTime)), C.buryDim * bury),
    sink: C.sinkPx * (sinkK * sinkK * (3 - 2 * sinkK)) + bury * 14,   // 慢慢開始、慢慢停；被砸的時候再往下陷一點
    closed: true,
    coreGone: !!F.coreBroken,
    bury,
  };
}

// ---- 2. 崩塌開始（倒下演完時 js/final-fight.js 呼叫）----
function finalCollapseStart() {
  const F = G.finalFight, C = FINAL_COLLAPSE;
  F.phase = 'collapse';
  F.fc = { t: 0, left: C.time, dustT: 0, bigT: 0, rockT: .6, pillarT: C.pillarFirst, buryNext: 0, bossPillarNext: 0, warned: false };
  F.fcPillars = []; F.fcHoles = []; F.fcDeco = []; F.fcPiles = []; F.fcFallen = []; F.fcBuried = 0;
  // 剩下的怪物：被震倒（不用再打，專心逃）
  for (const e of G.enemies || []) {
    if (e.dead || e.finalBoss || e.finalPillar) continue;
    e.dead = true; e.hp = 0;
    if (typeof rockBurstFx === 'function') rockBurstFx(e.x, e.y, { rocks: 3, speed: [30, 90], up: [60, 140], dust: 2, size: .6 });
  }
  G.enemies = (G.enemies || []).filter(e => !e.dead);
  // 躲起來的也一起壓扁：還關著的順順宮帽（裡面的夯吉寶）、鑽在地底的老鼠
  // （不清掉的話「還剩幾隻」一直不是 0，搭列車逃走後就不算徹底控制，拿不到區域／全區控制獎勵）
  for (const cap of G.hangiCaps || []) {
    if (cap.boss || cap.state !== 'closed') continue;
    const key = cap.c + ',' + cap.r;
    if (G.grid[key] && G.grid[key].cap === cap) delete G.grid[key];
    cap.crushed = true;
  }
  if (G.hangiCaps) G.hangiCaps = G.hangiCaps.filter(cap => !cap.crushed);
  if (!G.hangiSeeded) { G.hangiSeeded = true; G.hangiCaps = G.hangiCaps || []; G.hangiRespawnT = 999; }   // 開場還沒放帽子的話也不要再放了（js/hangi-bao.js）
  for (const e of G.burrowLurkers || []) { e.dead = true; e.hp = 0; }
  if (G.burrowLurkers) G.burrowLurkers = [];
  if (typeof addShake === 'function') addShake(18);
  if (typeof sfxAt === 'function' && G.player) sfxAt('bigBoom', G.player.x, G.player.y, 1, 'fc-start');
  if (typeof coreBanner === 'function') coreBanner('大廳要崩塌了', '快逃離台北車站大廳', '#ff8a5a');
  if (typeof systemNotice === 'function') systemNotice('台北車站大廳開始崩塌！' + C.time + ' 秒內搭上下面的捷運！', true);
  fcCallTrains();
}
// 每幀（js/final-fight.js 的 updateFinalFight 在 collapse 階段呼叫）
function finalCollapseStep(dt) {
  const F = G.finalFight, C = FINAL_COLLAPSE, S = F.fc; if (!S) return;
  S.t += dt; S.left -= dt;
  if (typeof addShake === 'function' && Math.random() < dt * 8) addShake(C.shake * fcRand(.6, 1.3));
  if (S.quakeT > 0) { S.quakeT -= dt; if (typeof addShake === 'function') addShake(C.pillarShake * .45 * Math.max(0, S.quakeT / C.quakeTime)); }   // 柱子剛落地：劇烈搖晃
  fcSquadEscape(dt);   // 隊員不跟部隊長了，自己逃進列車
  if (Math.random() < dt / 2.4 && typeof sfxAt === 'function' && G.player) sfxAt('gourdTossLand', G.player.x + fcRand(-200, 200), G.player.y - 120, .35, 'fc-rumble');   // 遠遠的崩落聲
  // 粉塵、小碎石、大石塊（只是畫面）
  S.dustT -= dt;
  while (S.dustT <= 0) { S.dustT += C.dustEvery * fcRand(.5, 1.5); fcDropDust(); }
  S.bigT -= dt;
  while (S.bigT <= 0) { S.bigT += C.bigEvery * fcRand(.5, 1.5); if (typeof ffDropRock === 'function') ffDropRock(Math.random() < .55); }
  // 會砸人的落石
  S.rockT -= dt;
  while (S.rockT <= 0) { S.rockT += C.rockEvery * fcRand(.6, 1.4); fcPlanRock(); }
  // 柱子
  S.pillarT -= dt;
  if (S.pillarT <= 0) { const [lo, hi] = C.pillarEvery; S.pillarT = fcRand(lo, Math.max(lo, hi)); fcPlanPillar(); }
  // 砸向 BOSS
  const bury = C.bury || [];
  if (S.buryNext < bury.length && S.t >= bury[S.buryNext]) { fcBossRock(S.buryNext); S.buryNext++; }
  const bp = C.bossPillarAt || [];
  if (S.bossPillarNext < Math.min(bp.length, FC_BOSS_PILLARS.length) && S.t >= bp[S.bossPillarNext]) { fcBossPillar(S.bossPillarNext); S.bossPillarNext++; }
  fcPillarsStep(dt);
  fcCallTrains();
  // 時間快到了：提示
  if (!S.warned && S.left <= 15) { S.warned = true; if (typeof systemNotice === 'function') systemNotice('快來不及了！趕快上捷運！', true); }
  if (S.left <= 0 && !fcPlayerOnTrain()) fcTimeUp();
}
// 時間到還沒上車：大廳整個塌下來
function fcTimeUp() {
  const F = G.finalFight, p = G.player; F.fc.left = 0;
  if (!p || G.over) return;
  for (let i = 0; i < 6; i++) if (typeof ffDropRock === 'function') ffDropRock(true);
  if (typeof addShake === 'function') addShake(24);
  if (typeof rockBurstFx === 'function') rockBurstFx(p.x, p.y, { rocks: 14, speed: [50, 160], up: [100, 220], dust: 10, dustRise: 3, size: 1.3 });
  p.hp = 0;
  if (typeof lose === 'function') lose('player', '大廳崩塌');
}
// 天花板掉一團粉塵（＋偶爾幾顆小碎石）：鏡頭範圍裡隨機
function fcDropDust() {
  if (typeof cam === 'undefined' || typeof viewW !== 'function' || typeof ffDust !== 'function') return;
  const x = cam.x + Math.random() * viewW(), y = cam.y + Math.random() * viewH();
  ffDust(x, y - fcRand(80, 220), fcRand(18, 42), fcRand(-10, 10), fcRand(30, 70), fcRand(.18, .36), fcRand(1.6, 2.8));
  if (Math.random() < .35 && typeof rockBurstFx === 'function') rockBurstFx(x, y, { rocks: 2, speed: [10, 40], up: [10, 40], dust: 0, size: .45 });
}
// 會砸人的落石：放進 js/final-ores.js 的落石清單（影子預告、落地扣血、留碎石都照那邊）
function fcPlanRock() {
  const F = G.finalFight, C = FINAL_COLLAPSE, R = FINAL_FIGHT.rockfall;
  const foes = [G.player, ...(G.towers || [])].filter(a => a && a.hp > 0 && !a.mrtRide && !finalEscapeSafe(a));   // 躲進車廂的人不瞄準
  if (!foes.length || typeof foSpotOk !== 'function') return;
  for (let k = 0; k < 10; k++) {
    const a = foes[Math.random() < .6 ? 0 : Math.floor(Math.random() * foes.length)];
    let x, y;
    if (Math.random() < C.rockAim) { x = a.x + fcRand(-14, 14); y = a.y + fcRand(-8, 8); }
    else { const ang = Math.random() * Math.PI * 2, d = fcRand(C.rockNear[0], C.rockNear[1]) * CELL; x = a.x + Math.cos(ang) * d; y = a.y + Math.sin(ang) * d * .8; }
    if (!foSpotOk(x, y) || fcOnTrainCell(x, y)) continue;   // 列車車廂裡不會掉（車頂擋著）
    (F.foRocks = F.foRocks || []).push({ x, y, kind: 'rock', t: -fcRand(.1, .5), seed: Math.random() * 9, spin: (Math.random() * 2 - 1) * 4,
      art: ffFallRockPick(), artMul: FF_FALL_ROCK_ART.mul, size: R.size * fcRand(.9, 1.25) });   // 大張的落石圖（js/final-fight.js 的 FF_FALL_ROCK_ART）
    return;
  }
}

// ---- 柱子 ----
// 排一根柱子：底部那排（2 格）的左邊那格 c、r；落地點＝底部中央
function fcPlanPillar(at) {
  const F = G.finalFight, C = FINAL_COLLAPSE, p = G.player; if (!p) return;
  let spot = at || null;
  for (let k = 0; !spot && k < 16; k++) {
    let x, y;
    if (Math.random() < C.pillarAim) { x = p.x; y = p.y; }
    else { const ang = Math.random() * Math.PI * 2, d = fcRand(C.pillarNear[0], C.pillarNear[1]) * CELL; x = p.x + Math.cos(ang) * d; y = p.y + Math.sin(ang) * d * .8; }
    const [c, r] = cellAt(x - CELL / 2, y);
    if (!inGrid(c, r) || !inGrid(c + 1, r) || isWall(c, r) || isWall(c + 1, r) || fcOnTrainCell(x, y)) continue;
    if (OY + (r + 1) * CELL - 4 > fcTrainTop() - (C.pillarTrainGap ?? 100)) continue;   // 太靠下面（離列車太近）：換一個地方
    if (F.fcPillars.some(q => Math.abs(q.c - c) < 3 && Math.abs(q.r - r) < 2)) continue;
    spot = { c, r };
  }
  if (!spot) return;
  const x = at && at.x != null ? at.x : OX + (spot.c + 1) * CELL, y = at && at.y != null ? at.y : OY + (spot.r + 1) * CELL - 4;
  // 會不會倒下：BOSS 旁邊的柱子由 at.rest 指定倒下的角度；其他地方的柱子 toppleChance 的機率往左或往右倒平（那邊要有 8 格空地）
  let rest = at && at.rest != null ? at.rest : null;
  if (rest == null && !at && Math.random() < C.toppleChance) {
    const dirs = (Math.random() < .5 ? [1, -1] : [-1, 1]).filter(d => fcLyingCells(spot.c, spot.r, d).every(([cc, rr]) => fcCellFree(cc, rr)));
    if (dirs.length) rest = dirs[0] * Math.PI / 2;
  }
  const deg = Math.PI / 180, side = rest ? Math.sign(rest) : (Math.random() < .5 ? -1 : 1);
  const air = side * Math.min((C.fallTilt || 0) * deg * fcRand(.7, 1.2), rest ? Math.abs(rest) * .5 : 9);   // 掉下來時斜一邊（會倒的柱子斜向要倒的那邊）
  F.fcPillars.push({ c: spot.c, r: spot.r, x, y, t: 0, warn: at && at.warn != null ? at.warn : C.pillarWarn, deco: !!(at && at.deco), tilt: fcRand(-.06, .06), air,
    topple: rest ? side : 0, rest, sortAdd: at && at.sortAdd || 0, boss: !!(at && at.boss) });
}
// 倒平的柱子會蓋住的格子：底部那排（r）和下面一排（r+1），從底部往倒下的方向 8 格
//   底部中央在 c 和 c+1 的交界：往右倒＝c+1～c+8，往左倒＝c-7～c
function fcLyingCells(c, r, dir) {
  const out = [];
  for (let i = 0; i < 8; i++) { const cc = dir > 0 ? c + 1 + i : c - i; out.push([cc, r], [cc, r + 1]); }
  return out;
}
const fcCellFree = (c, r) => inGrid(c, r) && !isWall(c, r) && !G.grid[c + ',' + r] && !fcOnTrainCell(OX + (c + .5) * CELL, OY + (r + .5) * CELL);
function fcPillarsStep(dt) {
  const F = G.finalFight;
  for (const q of F.fcPillars) {
    q.t += dt;
    if (!q.landed && q.t >= q.warn) { q.landed = true; fcPillarLand(q); }
  }
  F.fcPillars = F.fcPillars.filter(q => !q.landed || (!q.topple && q.t < q.warn + .5));   // 會倒的柱子落地後交給 fcFallen（下面）
  fcFallenStep(dt);
}
// 倒下中的柱子：以底部為軸，從斜斜的角度越倒越快，倒到停住的角度砸下去，再輕輕彈一下
function fcFallenStep(dt) {
  const F = G.finalFight, C = FINAL_COLLAPSE;
  for (const f of F.fcFallen || []) {
    f.t += dt;
    if (!f.down) {
      const u = Math.min(1, f.t / Math.max(.1, C.toppleTime));
      f.ang = f.a0 + (f.rest - f.a0) * u * u;   // 越倒越快（像真的倒下去）
      if (u < 1 && Math.random() < dt * 6 && typeof addShake === 'function') addShake(2);
      if (u >= 1) { f.down = true; f.bt = 0; fcFallenImpact(f); }
    } else if (f.bt < .45) {   // 砸到之後彈一下再停住
      f.bt += dt;
      f.ang = f.rest - Math.sign(f.rest) * .09 * Math.sin(Math.min(1, f.bt / .45) * Math.PI);
      if (f.bt >= .45) f.ang = f.rest;
    }
  }
}
// 倒下的柱子砸到地上（或 BOSS 身上）：沿著柱子揚起粉塵、碎石從頂端噴出來
//   BOSS 的柱子＝多埋一層；其他地方的柱子＝躺在那裡的人被壓死、旁邊的人被震飛，躺著的地方變成擋路的障礙物
function fcFallenImpact(f) {
  const C = FINAL_COLLAPSE, L = 8 * CELL, dx = Math.sin(f.ang), dy = -Math.cos(f.ang);
  const tx = f.x + dx * L * .85, ty = f.y + dy * L * .85;
  if (f.boss) fcBossHit();
  else {
    fcLyingHits(f);
    if (!f.deco && fcPlaceLying(f)) f.blocking = true;
  }
  if (typeof addShake === 'function') addShake(C.pillarShake * .7);
  const S = G.finalFight.fc; if (S) S.quakeT = Math.max(S.quakeT || 0, C.quakeTime * .7);
  if (typeof sfxAt === 'function') { sfxAt('pillarRockBreak', tx, ty, 1, 'fc-topple'); sfxAt('pillarRockFall', f.x, f.y, .7, 'fc-topple2'); }
  if (typeof rockBurstFx === 'function') rockBurstFx(tx, ty, { rocks: 14, speed: [50, 170], up: [90, 220], dust: 8, dustRise: 3, size: 1.2, spread: 40 });
  if (typeof ffDust === 'function') for (let i = 0; i <= 6; i++) { const k = i / 6; ffDust(f.x + dx * L * k + fcRand(-20, 20), f.y + dy * L * k + fcRand(-10, 20), fcRand(40, 70), fcRand(-25, 25), -fcRand(10, 30), .55, fcRand(1.8, 2.8)); }
}
// 倒平的柱子會壓到的範圍（世界座標的長方形）：從底部往倒下的方向 8 格長、上下各 1 格
function fcLyingRect(f) {
  const dir = Math.sign(f.rest), x0 = f.x, x1 = f.x + dir * 8 * CELL;
  return { x: Math.min(x0, x1), y: f.y - CELL, w: 8 * CELL, h: 2 * CELL };
}
// 倒平的柱子砸到人：躺下去的地方的人直接壓死；旁邊的人被震飛
function fcLyingHits(f) {
  const C = FINAL_COLLAPSE, p = G.player, R = fcLyingRect(f), mid = { x: R.x + R.w / 2, y: f.y };
  for (const a of [p, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || a.mrtRide || a.trackJump || finalEscapeSafe(a)) continue;
    const isP = a === p;
    if (a.x >= R.x - 8 && a.x <= R.x + R.w + 8 && a.y >= R.y - 4 && a.y <= R.y + R.h + 4) {
      a.hp = 0;
      if (typeof flashDmg === 'function') flashDmg('壓死', a.x, a.y - 46, '#ff6b6b');
      if (typeof rockBurstFx === 'function') rockBurstFx(a.x, a.y, { rocks: 8, speed: [40, 120], up: [80, 160], dust: 4, size: .9 });
      if (isP) { if (typeof lose === 'function') lose('player', '被倒下的柱子壓到'); }
      else { a.target = null; if (typeof sentryStatus === 'function') sentryStatus(a, '失去戰鬥能力', '#ff5b6e', true, '被倒下的柱子壓到'); }
      continue;
    }
    const ddx = a.x - Math.max(R.x, Math.min(R.x + R.w, a.x)), ddy = (a.y - f.y) * 1.4, d = Math.hypot(ddx, ddy), FR = C.flingRadius * CELL * .7;
    if (d > FR) continue;
    const k = 1 - d / FR, ang = Math.atan2(a.y - mid.y, ddx || (a.x - mid.x) * .2 || (Math.random() - .5));
    if (typeof knockActor === 'function') knockActor(a, Math.cos(ang), Math.sin(ang), C.flingDist * CELL * (.35 + .65 * k), C.flingTime);
    a.gourdToss = { t: 0, h: C.flingHeight * (.4 + .6 * k), dur: C.flingTime, bounce: .18, spin: 30 * k, side: Math.cos(ang) >= 0 ? 1 : -1, bounced: false };
    if (C.flingDamage > 0) { if (isP) ffHitPlayer(a, C.flingDamage, '柱子的震波'); else ffHitSentry(a, C.flingDamage); }
  }
}
// 倒平的柱子變成擋路的障礙物（8×2 格，看不見，畫面由 fcFallen 畫）；有東西擋著、或會堵死去列車的路 → false（只當裝飾）
function fcPlaceLying(f) {
  const cells = fcLyingCells(f.c, f.r, Math.sign(f.rest)).filter(([c, r]) => fcCellFree(c, r));
  if (cells.length < 8) return false;   // 大半被擋住：就不擋路了
  const p = G.player;
  if (p && fcCanReachTrain(p)) {   // 本來走得到列車：放了以後還要走得到
    for (const [c, r] of cells) G.grid[c + ',' + r] = true;
    const ok = fcCanReachTrain(p);
    for (const [c, r] of cells) delete G.grid[c + ',' + r];
    if (!ok) return false;
  }
  for (const [c, r] of cells) {
    const o = { kind: 'obstacle', type: 'fcPillarLying', c, r, w: 1, h: 1, hp: 1e9, maxhp: 1e9, noDemolish: true, fcPillar: true, noDraw: true };
    G.obstacles.push(o); G.grid[c + ',' + r] = o;
  }
  // 被壓在下面沒死的（剛好在邊上）：推到旁邊空的格子
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || a.mrtRide) continue;
    const [ac, ar] = cellAt(a.x, a.y);
    if (!cells.some(([c, r]) => c === ac && r === ar)) continue;
    for (const dr of [2, -1, 3, -2]) { const rr = f.r + dr; if (inGrid(ac, rr) && !isWall(ac, rr) && !G.grid[ac + ',' + rr]) { a.y = OY + (rr + .5) * CELL; break; } }
  }
  for (const t of G.towers || []) { t.navPath = null; t.navGoal = null; t.navTimer = 0; }
  if (typeof computeFlow === 'function') computeFlow();
  return true;
}
// 破洞減速（js/build.js 的 slowFactorAt 問這裡）：站在柱子砸出的破洞裡，走路變慢
function fcHoleSlowAt(x, y) {
  const F = typeof G !== 'undefined' && G && G.finalFight, C = FINAL_COLLAPSE;
  if (!F || !F.fcHoles || !F.fcHoles.length || !(C.holeSlow < 1)) return 1;
  const im = fcImg(FC_HOLE_ART), iw = fcReady(im) ? im.naturalWidth : 114, ih = fcReady(im) ? im.naturalHeight : 89;
  for (const h of F.fcHoles) {
    const rx = iw * h.sc * .5 * C.holeSlowSize, ry = ih * h.sc * .5 * C.holeSlowSize;
    if (((x - h.x) / rx) ** 2 + ((y - h.y) / ry) ** 2 <= 1) return Math.max(.05, C.holeSlow);
  }
  return 1;
}
// 柱子落地：震動、傷害、破洞；擋得了路就變成障礙物，會堵死去列車的路就只當裝飾
function fcPillarLand(q) {
  const F = G.finalFight, C = FINAL_COLLAPSE;
  if (typeof addShake === 'function') addShake(C.pillarShake);
  F.fc.quakeT = Math.max(F.fc.quakeT || 0, C.quakeTime);   // 落地後繼續劇烈搖晃一下
  if (typeof sfxAt === 'function') { sfxAt('pillarRockFall', q.x, q.y, 1, 'fc-pillar'); sfxAt('pillarRockBreak', q.x, q.y, 1, 'fc-pillar2'); }   // 石塊掉落＋石頭碎裂
  if (typeof rockBurstFx === 'function') rockBurstFx(q.x, q.y, { rocks: 16, speed: [60, 180], up: [100, 240], dust: 12, dustRise: 3, size: 1.3, spread: 30 });
  if (typeof ffDust === 'function') for (let i = 0; i < 6; i++) ffDust(q.x + fcRand(-70, 70), q.y + fcRand(-30, 20), fcRand(40, 70), fcRand(-30, 30), -fcRand(10, 30), .55, fcRand(1.8, 2.8));
  G.effects.push({ ring: true, x: q.x, y: q.y, r: 10, r2: C.flingRadius * CELL, life: .5, life0: .5, color: '#b9a37c' });
  F.fcHoles.push({ x: q.x, y: q.y + 6, sc: C.holeScale, rot: fcRand(-.15, .15), flip: Math.random() < .5 });
  if (q.topple) {   // 會倒的柱子：底部插在地上（底下的人照樣壓死、旁邊震飛），接著倒下去（fcFallenStep）
    if (!q.boss) fcPillarHits(q);
    (F.fcFallen = F.fcFallen || []).push({ x: q.x, y: q.y, c: q.c, r: q.r, a0: q.air, ang: q.air, rest: q.rest, t: 0, down: false, boss: q.boss, deco: q.deco, sortAdd: q.sortAdd });
    return;
  }
  if (q.boss) { fcBossHit(); }
  else {
    fcPillarHits(q);   // 正面砸中＝死掉；旁邊的人被震飛
    if (!q.deco && fcPlacePillar(q)) return;
  }
  F.fcDeco.push({ x: q.x, y: q.y, tilt: q.tilt, boss: q.boss });   // 裝飾：照樣畫，不擋路
}
// 柱子落地打到人：站在柱子底下的直接死掉；震波範圍裡的被震飛（往外飛、扣一點血）
function fcPillarHits(q) {
  const C = FINAL_COLLAPSE, p = G.player;
  const crushed = a => Math.abs(a.x - q.x) <= C.crushW * CELL && a.y >= q.y - C.crushUp * CELL && a.y <= q.y + C.crushDown * CELL;
  for (const a of [p, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || a.mrtRide || a.trackJump || finalEscapeSafe(a)) continue;   // 已經躲進車廂裡：安全
    const isP = a === p;
    if (crushed(a)) {   // 被柱子壓到：直接死掉
      a.hp = 0;
      if (typeof flashDmg === 'function') flashDmg('壓死', a.x, a.y - 46, '#ff6b6b');
      if (typeof rockBurstFx === 'function') rockBurstFx(a.x, a.y, { rocks: 8, speed: [40, 120], up: [80, 160], dust: 4, size: .9 });
      if (isP) { if (typeof lose === 'function') lose('player', '被柱子壓到'); }
      else { a.target = null; if (typeof sentryStatus === 'function') sentryStatus(a, '失去戰鬥能力', '#ff5b6e', true, '被倒下的柱子壓到'); }
      continue;
    }
    const d = Math.hypot(a.x - q.x, (a.y - q.y) * 1.4), R = C.flingRadius * CELL;
    if (d > R) continue;
    const k = 1 - d / R, ang = Math.atan2(a.y - q.y, a.x - q.x || (Math.random() - .5));
    if (typeof knockActor === 'function') knockActor(a, Math.cos(ang), Math.sin(ang), C.flingDist * CELL * (.35 + .65 * k), C.flingTime);
    a.gourdToss = { t: 0, h: C.flingHeight * (.4 + .6 * k), dur: C.flingTime, bounce: .18, spin: 30 * k, side: Math.cos(ang) >= 0 ? 1 : -1, bounced: false };   // 飛起來再落地（js/gourd-monkey.js 的 updateGourdTosses 畫）
    if (C.flingDamage > 0) { if (isP) ffHitPlayer(a, C.flingDamage, '柱子的震波'); else ffHitSentry(a, C.flingDamage); }
  }
}
// 柱子變成擋路的障礙物（底下 2 格）；不能放（有牆、有東西）或會堵死去列車的路 → false
function fcPlacePillar(q) {
  const cells = [[q.c, q.r], [q.c + 1, q.r]];
  if (!cells.every(([c, r]) => inGrid(c, r) && !isWall(c, r) && !G.grid[c + ',' + r])) return false;
  const p = G.player;
  if (p && fcCanReachTrain(p)) {   // 本來走得到列車：放了以後還要走得到
    for (const [c, r] of cells) G.grid[c + ',' + r] = true;
    const ok = fcCanReachTrain(p);
    for (const [c, r] of cells) delete G.grid[c + ',' + r];
    if (!ok) return false;
  }
  const o = { kind: 'obstacle', type: 'fcPillar', c: q.c, r: q.r - 7, w: 2, h: 8, solid: [[0, 7], [1, 7]], hp: 1e9, maxhp: 1e9, noDemolish: true, fcPillar: true };
  G.obstacles.push(o);
  for (const [c, r] of cells) G.grid[c + ',' + r] = o;
  // 站在柱子底下的人：往下推出來（推不出去就往上）
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || a.mrtRide) continue;
    const [ac, ar] = cellAt(a.x, a.y);
    if (ar !== q.r || (ac !== q.c && ac !== q.c + 1)) continue;
    for (const dr of [1, -1, 2, -2]) { if (inGrid(ac, ar + dr) && !isWall(ac, ar + dr) && !G.grid[ac + ',' + (ar + dr)]) { a.y = OY + (ar + dr + .5) * CELL; break; } }
  }
  for (const t of G.towers || []) { t.navPath = null; t.navGoal = null; t.navTimer = 0; }
  if (typeof computeFlow === 'function') computeFlow();
  return true;
}

// ---- 砸向 BOSS：4 根柱子倒在牠身上、大石塊從天花板砸下來，慢慢埋住 ----
// BOSS 旁邊 4 根柱子的位置（2026-12-06 nakedwind 在截圖上畫的）：
//   dx、dy＝柱子底部離 BOSS 腳下（F.pos）幾像素（40＝一格）；ang＝倒下後停住的角度（0＝直立，正＝往右倒、負＝往左倒，90＝躺平）；
//   sort＝前後順序（越大畫在越前面）。照 bossPillarAt 的秒數依序掉下來。
const FC_BOSS_PILLARS = [
  { dx: -234, dy: -50, ang: 63, sort: 42 },    // 左下 → 斜斜往右上壓在 BOSS 身上
  { dx: 241, dy: 62, ang: -58, sort: 44 },     // 右下 → 往左上倒
  { dx: -393, dy: -156, ang: 77, sort: 40 },   // 最左邊 → 幾乎躺平，往右壓到 BOSS
  { dx: 238, dy: -87, ang: -29, sort: 41 },    // 右邊 → 只斜一點，靠在 BOSS 身上
];
function fcBossPillar(i) {
  const F = G.finalFight, b = F.pos, P = FC_BOSS_PILLARS[i]; if (!b || !P) return;
  const x = b.x + P.dx, y = b.y + P.dy, [c, r] = cellAt(x - CELL / 2, y);
  fcPlanPillar({ c, r, x, y, deco: true, boss: true, warn: 1, rest: P.ang * Math.PI / 180, sortAdd: P.sort });
}
function fcBossRock(i) {
  const F = G.finalFight, b = F.pos; if (!b) return;
  const side = i % 2 ? 1 : -1;
  if (typeof ffDust === 'function') ffDust(b.x, b.y - 260, 60, 0, 60, .5, 2.2);
  F.fcBossRocks = F.fcBossRocks || [];
  F.fcBossRocks.push({ x: b.x + side * fcRand(10, 60), y: b.y + fcRand(-6, 10), z: 520, vz: 0, file: FF_ROCK_ART.big[Math.floor(Math.random() * 2)], sc: .9 + Math.random() * .3, rot: fcRand(-.3, .3) });
}
// 有東西砸中 BOSS：多埋一層、堆一堆碎石在牠前面
function fcBossHit() {
  const F = G.finalFight, b = F.pos; if (!b) return;
  F.fcBuried = (F.fcBuried || 0) + 1;
  const n = F.fcBuried;
  for (let k = 0; k < 2; k++) F.fcPiles.push({ x: b.x + fcRand(-90, 90), y: b.y + fcRand(-4, 18), file: FC_PILE_ART[Math.floor(Math.random() * FC_PILE_ART.length)], sc: 1.3 + Math.min(n, 6) * .2 + Math.random() * .4, flip: Math.random() < .5 });
  if (n === 5 || n === 7) {   // 埋到一半以上：BOSS 身體上方再堆一大堆土石（排在 BOSS 前面，蓋住上半身）
    // 第二堆（n＝7）：再往上 100 像素，而且排在蛇後面（從蛇的身體後方露出來）
    const up = n === 7 ? 100 : 0, sortY = n === 7 ? b.y - 60 : null;
    F.fcPiles.push({ x: b.x + fcRand(-40, 40), y: b.y - (n === 5 ? 150 : 110) - up, sortY: sortY != null ? sortY : b.y + 60, file: FC_PILE_ART[0], sc: n === 5 ? 2.3 : 1.8, flip: Math.random() < .5 });
    F.fcPiles.push({ x: b.x + fcRand(-120, 120), y: b.y - fcRand(80, 130) - up, sortY: sortY != null ? sortY : b.y + 58, file: FC_PILE_ART[1 + Math.floor(Math.random() * 2)], sc: 1.5, flip: Math.random() < .5 });
  }
  if (typeof rockBurstFx === 'function') rockBurstFx(b.x, b.y - 40, { rocks: 14, speed: [50, 170], up: [100, 220], dust: 10, dustRise: 3, size: 1.2, spread: 60 });
  if (typeof ffDust === 'function') for (let i = 0; i < 5; i++) ffDust(b.x + fcRand(-120, 120), b.y - fcRand(0, 120), fcRand(50, 80), fcRand(-20, 20), -fcRand(10, 30), .6, 2.6);
  if (typeof addShake === 'function') addShake(10);
}
function fcBossRocksStep(dt) {
  const F = G.finalFight; if (!F.fcBossRocks) return;
  for (const r of F.fcBossRocks) {
    r.vz += 1100 * dt; r.z -= r.vz * dt;
    if (r.z <= 0 && !r.landed) {
      r.landed = true; fcBossHit();
      if (typeof sfxAt === 'function') sfxAt('gourdTossLand', r.x, r.y, 1, 'fc-bossrock');
      F.fcPiles.push({ x: r.x, y: r.y + 8, file: r.file, rock: true, sc: r.sc * 1.2, flip: Math.random() < .5, rot: r.rot });
    }
  }
  F.fcBossRocks = F.fcBossRocks.filter(r => !r.landed);
}

// ---- 捷運：崩塌時列車開進來停著、門一直開著等溫特 ----
const fcActive = () => { const F = G && G.finalFight; return !!(F && (F.phase === 'dying' || F.phase === 'collapse')); };   // BOSS 倒下後到搭上車之前：列車停著等
function fcCallTrains() {
  for (const tr of G.mrtTrains || []) {
    if (tr.state === 'idle' || (tr.state === 'away' && tr.t > MRT_TRAIN.arriveSoundLead)) { tr.state = 'away'; tr.t = Math.min(tr.t, .01); tr.powerDelay = null; }   // 在隧道裡的馬上開進來
    else if (['departWarn', 'warn', 'closing', 'closed'].includes(tr.state) && !fcPlayerOnTrain()) { tr.state = 'opening'; tr.t = MRT_TRAIN.doorTime * (1 - (tr.door || 0)); }   // 要關門開走了：重新開門
  }
}
// 隊員逃去列車：改成「前往」列車車廂「裡面」的一格（跳裂縫、穿過黑暗都照前往指令的走法，js/crack-jump.js、js/sentry.js），到了就站在車裡等
//   車門那幾格（車廂上緣開口）不算車廂裡面：站在那裡看起來像站在車外，也會擋住溫特上車
//   卡住走不動（被別人擋住）一陣子就換一格重新出發
function fcSquadEscape(dt) {
  const F = G.finalFight, C = FINAL_COLLAPSE, S = F.fc;
  for (const t of G.towers || []) if (t.fcEscape && t.mode === 'goto' && !fcSquadWaiting(t)) {   // 記錄有沒有在動：一直沒動＝卡住
    const moved = !t.fcLast || Math.hypot(t.x - t.fcLast.x, t.y - t.fcLast.y) > 2;
    t.fcLast = { x: t.x, y: t.y }; t.fcStuck = moved ? 0 : (t.fcStuck || 0) + dt;
  }
  if ((S.escT = (S.escT || 0) - dt) > 0) return;
  S.escT = C.escapeRecheck;
  const tr = G.player ? fcNearestTrain(G.player) : null;
  if (!tr || !tr.floor || !tr.floor.length || !tr.solidKey) return;   // 列車還沒停好
  const inside = fcTrainInside(tr).filter(k => !G.grid[k]);
  if (!inside.length) return;
  // 每個人分到不同格，平均散開在車廂裡（避開車門正下方那一格，不擋溫特上車）
  const doorCols = new Set(tr.floor.filter(k => !fcTrainInside(tr).includes(k)).map(k => +k.split(',')[0]));
  const pref = inside.filter(k => !doorCols.has(+k.split(',')[0])), pool = pref.length >= (G.towers || []).length ? pref : inside;
  const squad = (G.towers || []).filter(t => t.hp > 0 && !t.mrtRide && !t.berserk);
  squad.forEach((t, i) => {
    if (fcSquadWaiting(t)) return;   // 已經在車廂裡：站著等
    const stuck = (t.fcStuck || 0) >= C.escapeStuck;
    if (t.mode === 'goto' && t.fcEscape && !stuck) return;   // 正在逃
    const pick = (Math.floor((i + .5) * pool.length / Math.max(1, squad.length)) + (stuck ? (t.fcTry = (t.fcTry || 0) + 1) * 3 : 0)) % pool.length;
    const [c, r] = pool[pick].split(',').map(Number), [x, y] = center(c, r);
    t.fcEscape = true; t.fcSpot = { x, y }; t.fcStuck = 0; t.mode = 'goto'; t.target = { x, y }; t.summonDark = true; t.guardSummoned = false; t.guardBase = null; t.leftBehind = false;
    t.navPath = null; t.navGoal = null; t.navTimer = 0; t.anchor = null;
    if (!S.squadSaid && typeof sentryStatus === 'function') sentryStatus(t, '逃往列車', '#ffd36b');
  });
  if (!S.squadSaid) { S.squadSaid = true; if (typeof systemNotice === 'function') systemNotice('隊員們先往下逃進列車了！', true); }
}
// 車廂「裡面」的格子：車廂地板裡、整排都是地板的那幾排（車門開口那幾排只有門的地方是地板，不算）
function fcTrainInside(tr) {
  const rows = {};
  for (const k of tr.floor || []) { const r = +k.split(',')[1]; rows[r] = (rows[r] || 0) + 1; }
  const most = Math.max(0, ...Object.values(rows));
  return (tr.floor || []).filter(k => rows[+k.split(',')[1]] > most / 2);
}
// 這個人在停著等溫特的列車車廂裡面嗎（崩塌中）：在裡面＝安全，落石、柱子、震波都打不到（js/final-ores.js 的 foHitArea 也問這裡）
function finalEscapeSafe(a) {
  if (!a || !fcActive()) return false;
  const k = cellAt(a.x, a.y).join(',');
  return (G.mrtTrains || []).some(t => t.solidKey && t.floor && fcTrainInside(t).includes(k));
}
// 隊員逃到列車裡（js/sentry.js 的前往指令到達時問）：true＝安靜地站著等，不說「開始巡邏」
function finalEscapeArrived(t) {
  if (!t.fcEscape) return false;
  t.mode = 'hold'; t.summonDark = false; t.anchor = { x: t.x, y: t.y };
  return true;
}
// 隊員已經走進車廂裡了嗎（崩塌中）：到了自己的位置、或已經在車廂裡而且離位置不遠（被別人擋住就站在旁邊）→ 站著不動，不會亂逛走出車外
const fcSquadWaiting = t => !!(t.fcEscape && t.fcSpot && fcActive() && (Math.hypot(t.x - t.fcSpot.x, t.y - t.fcSpot.y) <= CELL * .8
  || (finalEscapeSafe(t) && Math.hypot(t.x - t.fcSpot.x, t.y - t.fcSpot.y) <= CELL * 3)));
// js/sentry.js 每幀問：true＝這一幀站著等（不走、不逛）
function finalEscapeWait(t) {
  if (!fcSquadWaiting(t)) return false;
  t.target = null; t.moving = false; t.navPath = null;
  return true;
}
// js/mrt-train.js 的 dwell 階段問：0＝照平常、1＝門開著繼續等、2＝溫特上車了，馬上關門
function finalEscapeHold(tr) {
  if (!fcActive()) return 0;
  return fcPlayerOnTrain(tr) ? 2 : 1;
}
// js/mrt-train.js：載著溫特開進隧道、畫面黑掉時問這裡；true＝逃出去了（結算），列車不用再照平常開
function finalEscapeRide(tr) {
  if (!fcActive()) return false;
  const F = G.finalFight;
  F.phase = 'escaped';
  tr.state = 'tunnel'; tr.t = 1e9; tr.fadeT = 0;
  if (typeof mrtRideFade === 'function') mrtRideFade(true);
  // 結算：照打破全部核心的流程（js/core-clear.js 的 checkCoreClear；finalFightHoldsClear 在 escaped 時放行）；
  // win 之後不跳結算畫面，改演結局車廂（js/final-ending.js）
  G.coreClearWait = Math.max(G.coreClearWait || 0, (typeof CORE_CLEAR !== 'undefined' ? CORE_CLEAR.resultDelay : 2) - .8);
  return true;
}
// ---- 逃跑時陣亡：回到蛇王剛倒下那一刻重新逃（2026-12-18 nakedwind 定）----
// 被柱子砸死、被落石打死、時間到被埋…只要是蛇王倒下之後（倒下表演、大廳崩塌）陣亡，
// 結算畫面的按鈕就不是「送回醫院」，而是「重新逃跑」：整個戰場放回蛇王剛倒下的那一刻（溫特、隊員的位置和血量也一樣），
// 重新看倒下表演、重新倒數逃跑，才接得上結局。寶寶／簡單難度的原地復活照樣先用（js/difficulty.js）。
// 記錄只放在記憶體：重新整理網頁就沒了（那時照舊送回醫院）。用的是存檔欄位同一套整份記下／放回的做法（js/combat-progress.js）。
let fcEscapeSnap = null;
function finalEscapeSnapshot() { fcEscapeSnap = snapshotSceneForSlot(); }   // js/final-fight.js 的 ffStartDeath 呼叫（蛇王剛倒下、還沒開始倒下表演）
function finalEscapeForget() { fcEscapeSnap = null; }
// 現在陣亡的話能不能重新逃跑：在大廳、蛇王已經倒下（倒下表演或崩塌中）、而且有記下那一刻
function finalEscapeRetryReady() {
  const F = G && G.finalFight;
  return !!(F && (F.phase === 'dying' || F.phase === 'collapse') && fcEscapeSnap && MAP && fcEscapeSnap.mapId === MAP.id);
}
// 結算畫面按「重新逃跑」（js/missions.js 的 onOverlayButton）
function finalEscapeRetry() {
  const snap = fcEscapeSnap;
  resetBossCinema();   // 陣亡前如果還在演出，先收掉
  if (typeof mrtStopArriveMusic === 'function') mrtStopArriveMusic();   // 列車的到站音樂（js/mrt-train.js）
  document.getElementById('screenShade').classList.remove('player-dying');
  queueSlotScene(snap);
  if (!restoreSlotScene('回到蛇王倒下的那一刻，重新逃跑')) return false;   // 放不回去（例如地圖被編輯器改過）：照舊流程
  hideOverlay(); setPaused(false);
  G.over = false; G.won = false; G.running = true; G.phase = 'playing'; G.playerDeath = null;
  return true;   // 下一幀 updateFinalFight 看到蛇王血量 0，會重新開始倒下表演（ffStartDeath）
}
function fcPlayerOnTrain(tr) {
  const p = G.player; if (!p || typeof mrtOnTrain !== 'function') return false;
  // 要整個走進車廂裡面才算上車：站在車門那一格就算的話，門一關那格變成牆、溫特被推回月台，門又重新打開，永遠上不了車
  const k = cellAt(p.x, p.y).join(',');
  return (tr ? [tr] : G.mrtTrains || []).some(t => t.solidKey && mrtOnTrain(t, p) && fcTrainInside(t).includes(k));
}
// 列車最上緣的 y（柱子不能掉得太靠近列車）；地圖上沒有列車＝不限制
function fcTrainTop() {
  const tops = (G.mrtTrains || []).map(t => t.top).filter(v => Number.isFinite(v));
  return tops.length ? Math.min(...tops) : Infinity;
}
// 這一點在停著的列車車廂裡嗎（落石、柱子不掉進車廂）
function fcOnTrainCell(x, y) {
  const k = cellAt(x, y).join(',');
  return (G.mrtTrains || []).some(t => t.floor && t.floor.includes(k));
}
// 溫特走得到列車嗎：從溫特那格往外找（裂縫懸崖那排看成走得過，因為可以跳上跳下；列車車廂、軌道看成走得過）
function fcCanReachTrain(a) {
  const goal = new Set();
  for (const t of G.mrtTrains || []) {
    for (const k of t.floor || []) goal.add(k);
    if (t.clipL != null) for (let x = t.clipL; x <= t.clipR; x += CELL) for (const y of [t.top - CELL / 2, t.bottom + CELL / 2]) goal.add(cellAt(x, y).join(','));
  }
  if (!goal.size) return true;   // 地圖上沒有列車：不檢查
  const crack = new Set((MAP && MAP.crackSolid) || []), track = new Set((MAP && MAP.track) || []);
  const pass = (c, r) => { const k = c + ',' + r; return inGrid(c, r) && !(G.grid[k] && G.grid[k].fcPillar || G.grid[k] === true) && (!isWall(c, r) || crack.has(k) || track.has(k) || goal.has(k)); };
  const [c0, r0] = cellAt(a.x, a.y), seen = new Set([c0 + ',' + r0]), q = [[c0, r0]];
  while (q.length) {
    const [c, r] = q.shift(), k = c + ',' + r;
    if (goal.has(k)) return true;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr, nk = nc + ',' + nr;
      if (seen.has(nk) || !pass(nc, nr)) continue;
      seen.add(nk); q.push([nc, nr]);
    }
  }
  return false;
}

// ---- 畫面 ----
// 地板上（人物下面）：破洞；跟人物一起排前後：裝飾柱、埋住 BOSS 的碎石堆（js/final-fight.js 的 finalFightSortables 呼叫）
function finalCollapseSortables(list) {
  const F = G && G.finalFight; if (!F || !F.fcHoles) return;
  if (F.fcHoles.length) list.push({ y: -1e9 + 1.5, draw: () => { for (const h of F.fcHoles) fcDrawHole(ctx, h); } });
  for (const d of F.fcDeco) list.push({ y: d.y, draw: () => fcDrawPillar(ctx, d.x, d.y, d.tilt, 1) });
  const by = F.pos ? F.pos.y + 40 : 0;
  for (const f of F.fcFallen || []) list.push({ y: f.boss ? by - 40 + (f.sortAdd || 40) : f.y + (Math.abs(f.ang) > .8 ? CELL : 0), draw: () => fcDrawPillar(ctx, f.x, f.y, f.ang, 1) });   // BOSS 的柱子蓋在 BOSS 前面；倒平的柱子照躺著的下緣排
  for (const p of F.fcPiles) list.push({ y: p.sortY != null ? p.sortY : p.y + 30, draw: () => fcDrawPile(ctx, p) });   // 排在 BOSS 前面（BOSS 照影子的位置排）
}
function fcDrawHole(ctx, h) {
  const hole = fcImg(FC_HOLE_ART), cr = fcImg(FC_CRATER_ART);
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot); if (h.flip) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = false;
  if (fcReady(cr)) { const w = cr.naturalWidth * h.sc * .8, hh = cr.naturalHeight * h.sc * .8; ctx.drawImage(cr, -w / 2, -hh / 2, w, hh); }
  if (fcReady(hole)) { const w = hole.naturalWidth * h.sc, hh = hole.naturalHeight * h.sc; ctx.drawImage(hole, -w / 2, -hh / 2, w, hh); }
  ctx.restore();
}
// 柱子（x, y＝底部中央；sq＝落地壓扁的程度）
function fcDrawPillar(ctx, x, y, tilt, sq = 1) {
  const im = fcImg(FC_PILLAR_ART); if (!fcReady(im)) return;
  const w = 2 * CELL, h = 8 * CELL;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt || 0); ctx.scale(2 - sq, sq); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore();
}
function fcDrawPile(ctx, p) {
  if (p.rock) { if (typeof ffDrawRock === 'function') ffDrawRock(ctx, p, p.x, p.y, p.sc); return; }
  const im = fcImg(p.file); if (!fcReady(im)) return;
  const w = im.naturalWidth * p.sc, h = im.naturalHeight * p.sc;
  ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore();
}
// 黑幕上面（世界座標）：柱子的影子預告、掉下來中的柱子和砸 BOSS 的大石塊、指向列車的箭頭（js/final-fight.js 的 drawFinalFightFx 呼叫）
function drawFinalCollapseFx(ctx) {
  const F = G && G.finalFight; if (!F) return;
  fcDrawCoreCharge(ctx);   // 核心破掉前的強光
  fcDrawCoreShards(ctx);   // 核心碎片（倒下階段就開始飛）
  if (F.fcWhite > 0 && typeof cam !== 'undefined') { ctx.save(); ctx.globalAlpha = Math.min(1, F.fcWhite / .35) * .85; ctx.fillStyle = '#ffffff'; ctx.fillRect(cam.x - 50, cam.y - 50, viewW() + 100, viewH() + 100); ctx.restore(); }   // 核心碎掉的白光一閃
  if (!F.fcPillars) return;
  const now = performance.now() / 1000;
  ctx.save();
  for (const q of F.fcPillars) {
    const k = Math.min(1, q.t / q.warn);
    if (!q.landed) {   // 影子：越來越大、越來越深；外圈紅色警示
      ctx.globalAlpha = .2 + .45 * k; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(q.x, q.y, CELL * (.6 + .9 * k), CELL * (.25 + .35 * k), 0, 0, Math.PI * 2); ctx.fill();
      if (!q.boss) {   // 紅色＝會被壓死的範圍（越來越紅、閃）；外圈淡淡的＝會被震飛的範圍
        const C = FINAL_COLLAPSE, bl = .35 + .4 * Math.abs(Math.sin(now * 10));
        ctx.globalAlpha = (.12 + .25 * k) * bl * 1.6; ctx.fillStyle = '#ff3a2a';
        ctx.fillRect(q.x - C.crushW * CELL, q.y - C.crushUp * CELL, C.crushW * 2 * CELL, (C.crushUp + C.crushDown) * CELL);
        ctx.globalAlpha = bl; ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 2; ctx.strokeRect(q.x - C.crushW * CELL, q.y - C.crushUp * CELL, C.crushW * 2 * CELL, (C.crushUp + C.crushDown) * CELL);
        ctx.globalAlpha = .18 + .2 * k; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.ellipse(q.x, q.y, C.flingRadius * CELL, C.flingRadius * CELL / 1.4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      if (q.topple && !q.boss) fcDrawLyingWarn(ctx, { x: q.x, y: q.y, rest: q.rest }, .5 + .5 * k, now);   // 會倒下：倒下去的地方也會壓死人
      const u = Math.max(0, (q.t - q.warn * .45) / (q.warn * .55));   // 後半段才看得到柱子從上面掉下來
      if (u > 0) { ctx.globalAlpha = 1; fcDrawPillar(ctx, q.x, q.y - 700 * (1 - u * u), q.air != null ? q.air : q.tilt, 1); }   // 斜斜地掉下來
    } else if (!q.topple) {   // 剛落地：壓扁一下再彈回來；斜斜的角度很快插正
      const s = q.t - q.warn, sq = 1 - .12 * Math.sin(Math.min(1, s / .35) * Math.PI), k2 = Math.min(1, s / .15);
      ctx.globalAlpha = 1; fcDrawPillar(ctx, q.x, q.y, (q.air != null ? q.air : q.tilt) * (1 - k2) + q.tilt * k2, sq);
    }
  }
  for (const f of F.fcFallen || []) if (!f.boss && !f.down) fcDrawLyingWarn(ctx, f, 1, now);   // 正在倒：紅色範圍閃得更兇
  for (const r of F.fcBossRocks || []) {
    ctx.globalAlpha = .4; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; if (typeof ffDrawRock === 'function') ffDrawRock(ctx, r, r.x, r.y - r.z, r.sc);
  }
  // 指向列車的箭頭（溫特身邊、還沒上車時）
  const p = G.player, tr = fcActive() && p && !fcPlayerOnTrain() ? fcNearestTrain(p) : null;
  if (tr) {
    const tx = Math.max(tr.clipL, Math.min(tr.clipR, p.x)), ty = (tr.top + tr.bottom) / 2, d = Math.hypot(tx - p.x, ty - p.y);
    if (d > CELL * 4) {
      const a = Math.atan2(ty - p.y, tx - p.x), R = 46 + Math.sin(now * 6) * 4;
      ctx.translate(p.x + Math.cos(a) * R, p.y - 20 + Math.sin(a) * R); ctx.rotate(a);
      ctx.globalAlpha = .9; ctx.fillStyle = '#ffd36b'; ctx.strokeStyle = 'rgba(30,10,0,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
// 倒下去會壓到的範圍：紅色閃爍的長方形（跟柱子本身的紅框一樣的意思：站在裡面會被壓死）
function fcDrawLyingWarn(ctx, f, k, now) {
  const R = fcLyingRect(f), bl = .35 + .4 * Math.abs(Math.sin(now * 10));
  ctx.save();
  ctx.globalAlpha = (.1 + .22 * k) * bl * 1.6; ctx.fillStyle = '#ff3a2a'; ctx.fillRect(R.x, R.y, R.w, R.h);
  ctx.globalAlpha = bl * k; ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.strokeRect(R.x, R.y, R.w, R.h); ctx.setLineDash([]);
  ctx.restore();
}
function fcNearestTrain(p) {
  let best = null, bd = Infinity;
  for (const t of G.mrtTrains || []) {
    if (t.clipL == null) continue;
    const d = Math.hypot(Math.max(t.clipL, Math.min(t.clipR, p.x)) - p.x, (t.top + t.bottom) / 2 - p.y);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
// 畫面上方（螢幕座標）：倒數（js/final-fight.js 的 drawFinalFightScreen 呼叫）
function drawFinalCollapseHud(ctx, cv) {
  const F = G && G.finalFight; if (!F || F.phase !== 'collapse' || !F.fc) return;
  const s = Math.max(0, Math.ceil(F.fc.left)), mm = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const onTrain = fcPlayerOnTrain(), urgent = s <= 15, blink = urgent && Math.sin(performance.now() / 120) > 0;
  const text = onTrain ? '已經上車了！' : '⚠ 大廳崩塌中！搭上下面的捷運　' + mm;
  ctx.save();
  ctx.font = 'bold 16px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 30, x = cv.width / 2, y = 34;
  ctx.fillStyle = 'rgba(24,8,4,.88)'; roundRect(x - w / 2, y - 13, w, 26, 13); ctx.fill();
  ctx.strokeStyle = blink ? '#ffffff' : '#ff6a4a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = urgent ? '#ffb0a0' : '#ffe2c8'; ctx.fillText(text, x, y + 1);
  ctx.restore();
}
// ---- 逃走階段的時鐘聲：大廳崩塌、倒數搭捷運的那段，時鐘滴答（escapeTick）和鐘聲（escapeBell）一起一直循環 ----
// 搭上列車開走（畫面黑掉）、時間到被壓死、遊戲結束就在 1 秒內淡掉；音檔和音量在音效編輯器換
(() => {
  if (typeof document === 'undefined') return;
  let unlocked = false;
  ['pointerdown', 'keydown'].forEach(n => window.addEventListener(n, () => { unlocked = true; }, true));
  const tracks = { escapeTick: { audio: null, file: '' }, escapeBell: { audio: null, file: '' } };
  setInterval(() => {
    if (!unlocked || typeof SFX === 'undefined') return;
    const F = typeof G !== 'undefined' && G && G.finalFight, p = G && G.player;
    const on = !!(F && F.phase === 'collapse' && G.running && !G.over && p && p.hp > 0 && SFX.enabled);
    for (const [name, T] of Object.entries(tracks)) {
      const it = SFX.list().find(x => x.name === name), file = it && typeof it.file === 'string' ? it.file : '';
      const want = on && file ? Math.min(1, SFX.volume * (SFX.gainOf(name) ?? 1)) : 0;
      if (want > 0 && (!T.audio || T.file !== file)) {   // 第一次播，或音效編輯器換了音檔
        if (T.audio) T.audio.pause();
        T.audio = new Audio('Sound effects/' + file); T.audio.loop = true; T.audio.volume = 0; T.file = file;
      }
      const a = T.audio; if (!a) continue;
      a.volume = Math.max(0, Math.min(1, a.volume + Math.max(-.1, Math.min(.1, want - a.volume))));   // 每 0.1 秒最多變 0.1：約 1 秒淡入淡出
      if (want > 0 && a.paused) a.play().catch(() => {});
      else if (want <= 0 && a.volume <= 0 && !a.paused) { a.pause(); a.currentTime = 0; }
    }
  }, 100);
})();
// 每幀都要跑的小東西（砸 BOSS 的大石塊；倒下、崩塌、逃出去都會跑）
function finalCollapseFxStep(dt) {
  const F = G && G.finalFight; if (!F) return;
  fcCoreShardsStep(dt);   // 核心碎片（倒下階段就開始飛）
  if (F.fcWhite > 0) F.fcWhite -= dt;   // 核心碎掉的白光一閃慢慢退掉
  if (!F.fcPillars) return;
  fcBossRocksStep(dt);
}

// ---- 測試用：直接跳到「最終 BOSS 已經打倒」----
// 在台北車站大廳（測試模式、或地圖編輯器的 ▶ 預覽遊戲）按畫面下方的「💀 測試：BOSS 已打倒」，
// 或網址加 bossDown=1（例如「塔防原型.html?preview=1&bossDown=1」）：
// 跳過波次 → 核心柱直接破 → 蛇王直接倒下（演出全部跳過）→ 接著照正式流程：變暗閉眼、核心破掉 → 大廳崩塌 → 90 秒搭列車 → 結局車廂。
// 另一顆「🚇 測試：直接看結局」按鈕：連逃跑都跳過，直接進列車車廂跑名單（js/final-ending.js）。
const FC_DEMO = { on: false, noCine: false };
function finalBossDownDemo() {
  const F = typeof G !== 'undefined' && G && G.finalFight; if (!F || !G.running || G.over) return false;
  if (['dying', 'collapse', 'escaped', 'dead'].includes(F.phase)) return false;   // 已經倒了
  FC_DEMO.on = true; FC_DEMO.noCine = !!window.NO_BOSS_CINEMA;
  window.NO_BOSS_CINEMA = true;   // 這段期間的出場演出都跳過，直接開打
  if (typeof resetBossCinema === 'function') resetBossCinema();   // 正在演的也收掉
  const P = G.finalPillar, p = G.player;
  if (p && P) { p.x = P.cx + 120; p.y = P.cy + 60; }   // 站在 BOSS 旁邊（跟真的打倒時差不多的位置）
  return true;
}
function finalEndingDemo() {
  const F = typeof G !== 'undefined' && G && G.finalFight; if (!F || !G.running || G.over || typeof win !== 'function') return false;
  FC_DEMO.on = false; if (typeof resetBossCinema === 'function') resetBossCinema();
  F.phase = 'escaped';   // 當作已經搭上列車逃出去了：win 之後 js/final-ending.js 就會接著演車廂
  win();
  return true;
}
// 每 0.1 秒推一步，直到 BOSS 倒下
setInterval(() => {
  if (!FC_DEMO.on) return;
  const F = typeof G !== 'undefined' && G && G.finalFight;
  const stop = () => { FC_DEMO.on = false; window.NO_BOSS_CINEMA = FC_DEMO.noCine; };
  if (!F || G.over) { stop(); return; }
  if (G.player) G.player.hp = G.player.maxhp;   // 還沒倒下前不會被打死
  if (typeof resetBossCinema === 'function' && typeof bossCinemaActive === 'function' && bossCinemaActive()) resetBossCinema();
  if (F.phase === 'wait') { if (typeof finalStageSkipWaves === 'function' && G.finalStage) finalStageSkipWaves(); else if (typeof finalFightWake === 'function') finalFightWake(); }
  else if (F.phase === 'pillar') { const P = G.finalPillar; if (P && P.e) P.e.hp = 0; }   // 核心柱直接破（下一幀 finalPillarStep 會接著處理）
  else if (F.phase === 'fight' && F.boss) F.boss.hp = 0;   // 蛇王直接倒下（下一幀 updateFinalFight 會進入倒下演出）
  else if (['dying', 'collapse', 'escaped', 'dead'].includes(F.phase)) stop();
}, 100);
// 畫面下方編輯器那一排的按鈕：只有測試模式、▶ 預覽遊戲，而且在最終關卡時才出現
(() => {
  if (typeof document === 'undefined') return;
  if (/[?&]bossDown=1(&|$)/.test(location.search)) {   // 網址指定：一進地圖就跳
    const t = setInterval(() => { const F = typeof G !== 'undefined' && G && G.finalFight; if (F && G.running && G.player) { clearInterval(t); setTimeout(finalBossDownDemo, 1500); } }, 300);
  }
  setInterval(() => {
    const bar = document.getElementById('editors'); if (!bar) return;
    const F = typeof G !== 'undefined' && G && G.finalFight;
    const show = !!F && (window.TEST_MODE || /[?&]preview=1(&|$)/.test(location.search));
    for (const [id, label, tip, fn, color] of [
      ['fcEndingDemoBtn', '🚇 測試：直接看結局', '跳過逃跑，直接進列車車廂跑工作人員名單（之後回應變中心、艾德林說話、成就、感謝視窗）', finalEndingDemo, '#7fd8a8'],
      ['fcBossDownBtn', '💀 測試：BOSS 已打倒', '跳過波次和戰鬥，蛇王直接倒下：接著看大廳崩塌、90 秒內搭上列車逃出去', finalBossDownDemo, '#ff9a7a'],
    ]) {
      let a = document.getElementById(id);
      if (!show) { if (a) a.remove(); continue; }
      if (a) continue;
      a = document.createElement('a');
      a.id = id; a.href = '#'; a.textContent = label; a.title = tip;
      a.style.cssText = 'border-color:' + color + ';color:' + color;
      a.addEventListener('click', ev => { ev.preventDefault(); a.blur(); if (!fn()) { if (typeof systemNotice === 'function') systemNotice('現在不能用（BOSS 已經倒下，或不在戰鬥中）'); } });
      bar.prepend(a);
    }
  }, 500);
})();
