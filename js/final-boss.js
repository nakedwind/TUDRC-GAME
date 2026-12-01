/* ===== 最終 BOSS：雙蛇纏繞的異質核心（台北車站大廳中心） =====
   目前這一版只有「外觀」：把拆開的圖層疊回去，讓兩條蛇和核心各自用不同的節奏在空中飄。
   還不能打、不會動手（機制還在討論）。

   圖片在 images/monster/finalboss/，每張圖都是同一張 311×342 的畫布、位置已經排好，
   所以只要照順序疊在同一個點就會組回原圖（BOSS.png 是使用者給的組合樣子，只拿來對照，不會畫）。

   遊戲和「最終BOSS預覽.html」都用這裡的 drawFinalBossArt，兩邊看到的一定一樣。
*/

// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_BOSS = applyBossSettings('FINAL_BOSS', {
  dir: 'images/monster/finalboss/',
  thumb: 'images/monster/finalboss/BOSS.png',   // 怪物編輯器列表用的小圖
  // 出現在哪張地圖的哪一格（格子座標，可以有 .5＝兩格中間）
  maps: { 'map_f839e4e7-8234-4eed-9e74-8816d546689c': { c: 29.5, r: 29 } },   // 「03. 台北車站大廳（裂開2）」上方黑白格子地板區（18～42 欄、15～36 列）的中間偏下；影子在 29 列。地板裂開後改到 FINAL_FIGHT.platform（js/final-fight.js）
  scale: 1,          // 大小（放大倍數；1＝原圖 311×342 像素，大約 8 格寬）
  hover: 56,         // 離地多高（像素）：影子在地上，本體飄在上面
  bob: 6,            // 整隻上下飄的幅度（像素）
  bobSpeed: 0.3,     // 整隻上下飄的速度（每秒幾趟；0.3＝大約 3 秒飄一趟）
  // 三組各自飄：同一條蛇的圖層會一起動，身體才不會斷開。amp＝上下幅度（像素）、speed＝速度（每秒幾趟）、phase＝起始時間差（0～6.28，讓兩條蛇錯開）、sway＝左右晃的幅度（像素）
  groups: {
    core:  { amp: 3, speed: 0.4,  phase: 0,   sway: 0 },     // 核心
    dark:  { amp: 4, speed: 0.22, phase: 1.9, sway: 2 },     // 深色蛇（在最前面纏住核心）
    light: { amp: 4, speed: 0.22, phase: 4.6, sway: 2 },     // 淺色蛇（在後面，跟深色蛇反著飄）
  },
  // 由下往上畫的順序（已經跟 BOSS.png 比對過）
  layers: [
    { file: 'BOSS_0003_A-Snake-02.png',   group: 'dark' },    // 深色蛇繞到核心後面的那一段
    { file: 'BOSS_0004_B-Snake-02.png',   group: 'light' },   // 淺色蛇繞到後面的那一段
    { file: 'BOSS_0005_B-Snake-03.png',   group: 'light' },   // 淺色蛇的尾巴
    { file: 'BOSS_0002_B-A-Snake-01.png', group: 'light' },   // 淺色蛇的頭和身體
    { file: 'BOSS_0001_Core.png',         group: 'core' },    // 異質核心
    { file: 'BOSS_0000_A-Snake-01.png',   group: 'dark' },    // 深色蛇的頭和身體（最前面）
  ],
  shadow: { w: 88, h: 22, alpha: .34 },   // 地上的影子：寬、高（像素，會再乘大小）、深淺（0～1）
  glow: { r: 120, alpha: .32, pulse: 0.5 },   // 核心的紫光：半徑（像素）、亮度（0～1）、一閃一閃的速度（每秒幾次）
  motes: 14,         // 身邊往上飄的紫色光點數量
  moteSpeed: 1,      // 光點往上飄的速度（1＝原本的速度，越大越快）
});

// ---- 圖片 ----
const finalBossImgs = FINAL_BOSS.layers.map(l => { const im = new Image(); im.src = FINAL_BOSS.dir + l.file; return im; });
const fbReady = im => im && im.complete && im.naturalWidth > 0;

// 某一組現在的偏移（像素）
function fbGroupOffset(name, t) {
  const g = FINAL_BOSS.groups[name] || { amp: 0, speed: 0, phase: 0, sway: 0 };
  const a = t * g.speed * Math.PI * 2 + g.phase;
  return { x: Math.sin(a * .5) * g.sway, y: Math.sin(a) * g.amp };
}

// 本體畫在哪（給遊戲判斷位置用）：x、groundY＝影子的中心；回傳圖片中心點
function finalBossBodyPos(x, groundY, t) {
  const s = FINAL_BOSS.scale, bob = Math.sin(t * FINAL_BOSS.bobSpeed * Math.PI * 2) * FINAL_BOSS.bob;
  return { x, y: groundY - FINAL_BOSS.hover - 342 * s * .5 + bob, bob };
}

// 地上的影子：飄高一點影子就小一點、淡一點
function drawFinalBossShadow(ctx, x, groundY, t) {
  const { bob } = finalBossBodyPos(x, groundY, t), k = 1 + bob / 60;   // bob 往上是負的
  ctx.save();
  const sh = FINAL_BOSS.shadow;
  ctx.fillStyle = `rgba(20,0,30,${sh.alpha * k})`;
  ctx.beginPath(); ctx.ellipse(x, groundY, sh.w * FINAL_BOSS.scale * k, sh.h * FINAL_BOSS.scale * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 核心的紫光（暗處也看得到；遊戲裡畫在黑幕上面）
function drawFinalBossGlowAt(ctx, x, groundY, t) {
  const body = finalBossBodyPos(x, groundY, t), off = fbGroupOffset('core', t), G0 = FINAL_BOSS.glow;
  const cx = body.x + off.x, cy = body.y + off.y + 20 * FINAL_BOSS.scale;   // 核心的中間比圖片中心低一點
  const p = .75 + .25 * Math.sin(t * G0.pulse * Math.PI * 2), r = G0.r * FINAL_BOSS.scale * (0.9 + .1 * p);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  gr.addColorStop(0, `rgba(190,110,255,${G0.alpha * p})`);
  gr.addColorStop(.45, `rgba(120,50,200,${G0.alpha * .45 * p})`);
  gr.addColorStop(1, 'rgba(60,0,120,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  // 往上飄的光點：每顆有自己的起點和速度，飄到頂再從底下重來
  for (let i = 0; i < FINAL_BOSS.motes; i++) {
    const sd = i * 12.9898, life = (3 + (i % 5) * .6) / Math.max(.05, FINAL_BOSS.moteSpeed), k = ((t + (sd % 7)) / life) % 1;
    const mx = cx + Math.sin(sd) * 70 * FINAL_BOSS.scale + Math.sin(t * .6 + i) * 6;
    const my = cy + 90 * FINAL_BOSS.scale - k * 200 * FINAL_BOSS.scale;
    const a = Math.sin(k * Math.PI) * .8, sz = 1.5 + (i % 3) * .7;
    ctx.fillStyle = `rgba(215,160,255,${a})`;
    ctx.fillRect(Math.round(mx - sz / 2), Math.round(my - sz / 2), Math.ceil(sz), Math.ceil(sz));
  }
  ctx.restore();
}

// 本體：六張圖照順序疊上去，每組各自飄
function drawFinalBossArt(ctx, x, groundY, t, hit = 0) {   // hit：被打中時閃白（0～1）
  const s = FINAL_BOSS.scale, body = finalBossBodyPos(x, groundY, t), w = 311 * s, h = 342 * s;
  ctx.save();
  ctx.imageSmoothingEnabled = false;   // 像素圖不要糊掉
  FINAL_BOSS.layers.forEach((l, i) => {
    const im = finalBossImgs[i]; if (!fbReady(im)) return;
    const off = fbGroupOffset(l.group, t);
    const dx = Math.round(body.x - w / 2 + off.x), dy = Math.round(body.y - h / 2 + off.y);
    ctx.drawImage(im, dx, dy, w, h);
    if (hit > 0 && typeof flashSprite === 'function') { const f = flashSprite(im, '#ffffff'); if (f) { ctx.save(); ctx.globalAlpha *= hit * .7; ctx.drawImage(f, dx, dy, w, h); ctx.restore(); } }
  });
  ctx.restore();
}

// 預覽頁和遊戲都可以直接叫這個：影子＋本體＋光
function drawFinalBossFull(ctx, x, groundY, t) {
  drawFinalBossShadow(ctx, x, groundY, t);
  drawFinalBossArt(ctx, x, groundY, t);
  drawFinalBossGlowAt(ctx, x, groundY, t);
}

// ---- 遊戲裡 ----
// 這張地圖有沒有最終 BOSS；有的話回傳影子中心的世界座標
function finalBossSpotRaw() {
  if (typeof MAP === 'undefined' || !MAP || typeof center !== 'function') return null;
  const s = FINAL_BOSS.maps[MAP.id]; if (!s) return null;
  const [x, y] = center(s.c, s.r);
  return { x, y };
}
// 現在畫在哪：開打後由 js/final-fight.js 決定（地板裂開會飄到高台；打倒後消失）
function finalBossSpot() {
  const p = typeof finalFightPos === 'function' ? finalFightPos() : undefined;
  if (p === null) return null;
  return p || finalBossSpotRaw();
}

// js/render.js：跟人物、物件一起排前後（用影子的位置排；飄在上面，所以站在牠後面的人會被蓋住）
function finalBossSortables(list) {
  const p = finalBossSpot(); if (!p) return;
  const t = performance.now() / 1000;
  const F = G && G.finalFight, e = F && F.boss, hit = e && e.hitT > 0 ? Math.min(1, e.hitT / .14) : 0;
  const fade = F && F.phase === 'dying' && typeof FINAL_FIGHT !== 'undefined' ? Math.max(0, 1 - F.deathT / FINAL_FIGHT.death) : 1;   // 打倒：慢慢消失
  list.push({ y: p.y, draw: () => { ctx.save(); ctx.globalAlpha *= fade; drawFinalBossShadow(ctx, p.x, p.y, t); drawFinalBossArt(ctx, p.x, p.y, t, hit); ctx.restore(); } });
}

// js/render.js：黑幕上面再畫核心的光，暗處也看得到牠
function drawFinalBossGlow(ctx) {
  const p = finalBossSpot(); if (!p) return;
  const F = G && G.finalFight, dark = F ? Math.max(F.dark || 0, F.phase === 'dying' ? Math.min(1, F.deathT / 1.5) : 0) : 0;   // 登場熄燈、打倒時：紫光跟著暗掉
  if (dark >= .98) return;
  ctx.save(); ctx.globalAlpha *= 1 - dark;
  drawFinalBossGlowAt(ctx, p.x, p.y, performance.now() / 1000);
  ctx.restore();
}
