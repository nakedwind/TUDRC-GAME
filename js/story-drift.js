/* ===== 劇情的「漂流」畫面（阿瓦倫的夢04：在痛苦與黑暗中漂流）=====
   每頁 drift: true＝慢慢浮現、false＝慢慢消失；也可以填 0～1 的數字當濃淡（1＝最濃）。
   畫在黑幕（#storyFade）上面、對話框下面：黑幕全黑時照樣看得到。
   樣子：灰色漩渦圖（DRIFT.image）慢慢轉、上下一條一條波浪扭曲，上面再疊一層反方向轉的淡淡分身（重疊）；
   每隔幾秒會突然晃一下，晃的時候多出一個錯開的殘影（錯影）。
   由 js/story-scene.js 在開始、每頁、每幀、離開時呼叫。 */
const DRIFT = {
  image: 'images/回憶場景/drift_swirl.png',
  fade: 1.6,            // 浮現／消失要幾秒
  spin: .035,           // 漩渦轉多快（每秒轉幾圈的弧度：越大越快）
  breathe: .06,         // 放大縮小的幅度（像呼吸一樣一脹一縮）
  strips: 28,           // 波浪扭曲：畫面切成幾條橫條
  wave: 9,              // 每條橫條左右扭多少像素（以 1280 寬的畫面來算）
  ghost: .22,           // 重疊的分身有多濃
  shakeEvery: [2.2, 4.5],   // 每隔幾秒（最少、最多）晃一下
  shakeTime: .38,       // 晃一下持續幾秒
  shakePx: 14,          // 晃多大（像素，以 1280 寬來算）
  echoPx: 18,           // 晃的時候殘影錯開多遠
  dim: .4,              // 整體再壓暗一點，對話框上的字才看得清楚（0＝不壓）
};
const StoryDrift = (() => {
  let cv = null, img = null, level = 0, target = 0, t = 0, nextShake = 3, shakeT = 0, shakeDir = [0, 0];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function canvas() {
    if (cv && cv.isConnected) return cv;
    cv = document.getElementById('storyDrift');
    return cv;
  }
  function picture() {
    if (!img) { img = new Image(); img.src = DRIFT.image; }
    return img.complete && img.naturalWidth ? img : null;
  }
  function reset() { level = target = 0; t = 0; shakeT = 0; nextShake = rnd(...DRIFT.shakeEvery); const c = canvas(); if (c) { c.style.opacity = '0'; c.getContext('2d').clearRect(0, 0, c.width, c.height); } }
  function set(v) {   // true／false／0～1
    target = v === true ? 1 : v === false || v == null || v === '' ? 0 : Math.max(0, Math.min(1, Number(v) || 0));
    picture();
  }
  // 畫一層漩渦：轉 angle、放大 scale、往 (ox, oy) 偏移；wavy＝要不要做橫條波浪扭曲
  function layer(ctx, w, h, src, angle, scale, ox, oy, wavy) {
    const size = Math.hypot(w, h) * scale;   // 夠大，轉起來四個角才不會露出黑邊
    const k = size / Math.max(src.naturalWidth, src.naturalHeight), sw = src.naturalWidth * k, sh = src.naturalHeight * k;
    if (!wavy) {
      ctx.save(); ctx.translate(w / 2 + ox, h / 2 + oy); ctx.rotate(angle); ctx.drawImage(src, -sw / 2, -sh / 2, sw, sh); ctx.restore();
      return;
    }
    // 波浪扭曲：先把轉好的漩渦畫到暫存畫布，再一條一條橫條左右錯開貼上來
    const tmp = layer.tmp || (layer.tmp = document.createElement('canvas'));
    if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; }
    const tc = tmp.getContext('2d');
    tc.clearRect(0, 0, w, h); tc.save(); tc.translate(w / 2, h / 2); tc.rotate(angle); tc.drawImage(src, -sw / 2, -sh / 2, sw, sh); tc.restore();
    const n = DRIFT.strips, sh2 = Math.ceil(h / n), amp = DRIFT.wave * w / 1280;
    for (let i = 0; i < n; i++) {
      const dx = Math.sin(t * 1.3 + i * .55) * amp + Math.sin(t * .7 + i * .21) * amp * .5;
      ctx.drawImage(tmp, 0, i * sh2, w, sh2, dx + ox, i * sh2 + oy, w, sh2);
    }
  }
  function tick(dt) {
    const c = canvas(); if (!c) return;
    const step = dt / DRIFT.fade;
    level = level < target ? Math.min(target, level + step) : Math.max(target, level - step);
    c.style.opacity = String(level);
    if (level <= 0) return;
    t += dt;
    // 偶爾晃一下
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    else if ((nextShake -= dt) <= 0) { shakeT = DRIFT.shakeTime; nextShake = rnd(...DRIFT.shakeEvery); const a = rnd(0, Math.PI * 2); shakeDir = [Math.cos(a), Math.sin(a)]; }
    const r = c.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d'), src = picture();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    if (!src) return;
    const px = w / 1280, sk = shakeT > 0 ? Math.sin((1 - shakeT / DRIFT.shakeTime) * Math.PI) : 0;
    const jx = shakeDir[0] * DRIFT.shakePx * px * sk * Math.sin(t * 90), jy = shakeDir[1] * DRIFT.shakePx * px * sk * Math.cos(t * 80);
    const breathe = 1.05 + Math.sin(t * .5) * DRIFT.breathe;
    layer(ctx, w, h, src, t * DRIFT.spin, breathe, jx, jy, true);   // 主要的漩渦
    ctx.save(); ctx.globalAlpha = DRIFT.ghost; ctx.globalCompositeOperation = 'lighter';   // 重疊：反方向轉、大一點的淡淡分身
    layer(ctx, w, h, src, -t * DRIFT.spin * 1.6 + 1.3, breathe * 1.25, -jx * .5, -jy * .5, false);
    ctx.restore();
    if (sk > 0) {   // 錯影：晃的時候多一個錯開的殘影
      ctx.save(); ctx.globalAlpha = .45 * sk; ctx.globalCompositeOperation = 'lighter';
      layer(ctx, w, h, src, t * DRIFT.spin, breathe, jx + shakeDir[0] * DRIFT.echoPx * px, jy + shakeDir[1] * DRIFT.echoPx * px, false);
      ctx.restore();
    }
    if (DRIFT.dim > 0) { ctx.fillStyle = 'rgba(0,0,0,' + DRIFT.dim + ')'; ctx.fillRect(0, 0, w, h); }
  }
  return { set, tick, reset, get on() { return level > 0 || target > 0; } };
})();
