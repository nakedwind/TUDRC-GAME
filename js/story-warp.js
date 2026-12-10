/* ===== 劇情的「畫面扭曲」（熱可可事件：溫特被抓住手、感到噁心的那一刻）=====
   每頁 warp: true＝慢慢出現、false＝慢慢消失；也可以填 0～1 的數字當濃淡（1＝最濃）。
   跟「漂流」（js/story-drift.js）不一樣：漂流是蓋一張黑幕在上面；扭曲是讓「畫面本身」歪掉，地圖和人都看得到。
   做的事：
   1. 整個畫面切成一條一條橫條，左右慢慢扭（像暈眩、想吐）。
   2. 疊上使用者給的流動紋路（images/回憶場景/warp_texture.png，tools/make-warp-texture.py 從 PSD/warp_texture_source.png 拆出來），
      紋路慢慢飄、很淡，用「疊加」混色，畫面會像油一樣在流。
   3. 整體帶一點病懨懨的灰綠色，每隔幾秒突然晃一下。
   畫在自己的一層畫布（#storyWarp，蓋在遊戲畫面和黑幕上面、對話框下面；黑幕變黑時這層自己跟著變暗，全黑時只剩淡灰色紋路在扭），不直接改遊戲畫面——不然每一幀會疊在上一幀上面，越疊越糊。
   由 js/story-scene.js 在開始、每頁、每幀、畫完畫面、離開時呼叫。 */
const WARP = {
  image: 'images/回憶場景/warp_texture.png',
  fade: 1.2,            // 出現／消失要幾秒
  strips: 40,           // 畫面切成幾條橫條
  wave: 6,              // 每條橫條左右扭多少像素（以 1280 寬的畫面來算）
  waveSpeed: 1.8,       // 扭得多快
  breathe: .012,        // 整個畫面微微放大縮小的幅度
  texAlpha: .22,        // 流動紋路的濃度（最濃時）
  texMode: 'soft-light',   // 紋路的混色方式（soft-light＝柔光，暗的地方不會被洗亮；換成 'overlay' 會更明顯）
  texDrift: 18,         // 紋路飄動的距離（像素，以 1280 寬來算）
  tint: 'rgba(70, 92, 52, .18)',   // 灰綠色（噁心的感覺），用「色彩增值」疊上去；最濃時的顏色
  shakeEvery: [1.6, 3.4],   // 每隔幾秒（最少、最多）晃一下
  shakeTime: .3,        // 晃一下持續幾秒
  shakePx: 10,          // 晃多大（像素，以 1280 寬來算）
  joltPx: 9,            // 劇情那頁有「鏡頭晃一下」時，紋路也猛晃：晃動數字每 1 點晃幾像素（全黑時靠這個表現打中的瞬間）
  texDark: .12,
  redFlash: { time: .7, edge: 'rgba(170, 0, 0, .85)', fill: .35 },   // 閃紅暈（每頁 redFlash）：幾秒淡掉、四周的紅、整片紅的濃度
  glitch: { time: .45, px: 46 },   // 錯位（跟閃紅暈一起）：幾秒、橫條最多錯開幾像素（以 1280 寬來算）
  splat: { hold: .35, fade: 2.4, color: [96, 10, 8] },   // 畫面上的一攤血（每頁 bloodSplat）：先停幾秒、再幾秒淡掉、顏色          // 全黑時（黑幕蓋住畫面）紋路變成淡淡的灰色浮在黑幕上，這是最濃時的濃度
};
const StoryWarp = (() => {
  let img = null, level = 0, target = 0, t = 0, nextShake = 2, shakeT = 0, shakeDir = [0, 0], layerCv = null, joltPx = 0, texCv = null, flashT = 0, glitchT = 0, glitchOff = [], splats = [];
  const layer = () => (layerCv && layerCv.isConnected ? layerCv : (layerCv = document.getElementById('storyWarp')));
  const rnd = (a, b) => a + Math.random() * (b - a);
  function picture() {
    if (!img) { img = new Image(); img.src = WARP.image; }
    return img.complete && img.naturalWidth ? img : null;
  }
  function reset() { level = target = 0; t = 0; shakeT = 0; flashT = glitchT = 0; splats = []; nextShake = rnd(...WARP.shakeEvery); const c = layer(); if (c) c.style.display = 'none'; }
  function set(v) {   // true／false／0～1
    target = v === true ? 1 : v === false || v == null || v === '' ? 0 : Math.max(0, Math.min(1, Number(v) || 0));
    picture();
  }
  function jolt(n) {   // 猛晃一下（跟著劇情的「鏡頭晃一下」）
    if (level <= .001 && target <= 0) return;
    shakeT = WARP.shakeTime; joltPx = Math.max(joltPx, n * WARP.joltPx);
    const a = Math.random() * Math.PI * 2; shakeDir = [Math.cos(a), Math.sin(a)];
  }
  // 打中的瞬間：閃紅暈＋畫面橫條亂錯開一下
  function redFlash() {
    flashT = WARP.redFlash.time; glitchT = WARP.glitch.time;
    glitchOff = Array.from({ length: WARP.strips }, () => (Math.random() < .45 ? (Math.random() * 2 - 1) : 0));   // 只有一部分橫條錯開，比較像畫面壞掉
  }
  // 畫面上濺一攤血（位置、形狀隨機），停一下再慢慢淡掉
  function bloodSplat() {
    const r = () => Math.random();
    const cx = .2 + r() * .6, cy = .15 + r() * .55, size = .7 + r() * .6, blobs = [], drops = [], streaks = [];
    for (let i = 0, n = 6 + Math.floor(r() * 5); i < n; i++) blobs.push([(r() - .5) * 70, (r() - .5) * 55, 18 + r() * 34]);   // 中間一大攤（幾個圓疊起來）
    for (let i = 0, n = 14 + Math.floor(r() * 12); i < n; i++) { const a = r() * Math.PI * 2, d = 60 + r() * 120; drops.push([Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 7]); }   // 往外濺的血點
    for (let i = 0, n = 4 + Math.floor(r() * 4); i < n; i++) { const a = r() * Math.PI * 2; streaks.push([a, 50 + r() * 70, 5 + r() * 6]); }   // 噴出去的長條
    splats.push({ cx, cy, size, blobs, drops, streaks, t: 0 });
  }
  function tick(dt) {
    if (flashT > 0) flashT -= dt;
    if (glitchT > 0) glitchT -= dt;
    for (const sp of splats) sp.t += dt;
    splats = splats.filter(sp => sp.t < WARP.splat.hold + WARP.splat.fade);
    const step = dt / WARP.fade;
    level = level < target ? Math.min(target, level + step) : Math.max(target, level - step);
    if (level <= 0) return;
    t += dt;
    if (shakeT > 0) { if ((shakeT -= dt) <= 0) joltPx = 0; }
    else if ((nextShake -= dt) <= 0) {   // 突然晃一下
      shakeT = WARP.shakeTime; nextShake = rnd(...WARP.shakeEvery);
      const a = Math.random() * Math.PI * 2; shakeDir = [Math.cos(a), Math.sin(a)];
    }
  }
  // 畫面畫完之後呼叫：把遊戲畫面（cv）複製到扭曲層，扭一扭、再疊紋路和顏色；遊戲畫面本身不動
  function apply(_gameCtx, cv) {
    const out = layer(); if (!out) return;
    if ((level <= .001 && flashT <= 0 && !splats.length) || !cv.width) { if (out.style.display !== 'none') out.style.display = 'none'; return; }
    out.style.display = 'block';
    const w = cv.width, h = cv.height, k = w / 1280, L = level, tmp = cv;
    if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
    const ctx = out.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const sk = shakeT > 0 ? Math.sin(shakeT / WARP.shakeTime * Math.PI) : 0;   // 晃一下：快速出去再回來
    const px = joltPx || WARP.shakePx * L, sx = shakeDir[0] * px * k * sk, sy = shakeDir[1] * px * k * sk;
    const fadeEl = document.getElementById('storyFade'), fo = fadeEl ? Math.max(0, Math.min(1, parseFloat(fadeEl.style.opacity) || 0)) : 0;   // 黑幕有多黑（扭曲層蓋在黑幕上面，所以要自己照黑幕的濃度變暗）
    const sc = 1 + Math.sin(t * .9) * WARP.breathe * L;   // 微微放大縮小（暈）
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    // 1. 橫條波浪：每一條左右錯開，上下相鄰的扭法連續，看起來像水波
    const n = WARP.strips, bh = Math.ceil(h / n), amp = WARP.wave * k * L;
    ctx.translate(w / 2 + sx, h / 2 + sy); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
    const gk = glitchT > 0 ? glitchT / WARP.glitch.time : 0;   // 錯位還剩多少（打中瞬間最大，很快消失）
    const waveDx = i => Math.sin(t * WARP.waveSpeed + i * .42) * amp + Math.sin(t * .8 + i * .17) * amp * .6 + (glitchOff[i] || 0) * WARP.glitch.px * k * gk;
    ctx.globalAlpha = 1 - fo;   // 黑幕越黑，遊戲畫面越看不到
    if (fo < .999) for (let i = 0; i < n; i++) ctx.drawImage(tmp, 0, i * bh, w, bh + 1, waveDx(i), i * bh, w, bh + 1);   // 多 1 像素蓋住接縫
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 2. 流動紋路：兩層往不同方向慢慢飄，畫得比畫面大一點，飄的時候四邊才不會露出來
    const src = picture();
    if (src) {
      ctx.globalCompositeOperation = WARP.texMode;
      const cover = Math.max(w / src.naturalWidth, h / src.naturalHeight) * 1.25, tw = src.naturalWidth * cover, th = src.naturalHeight * cover, d = WARP.texDrift * k;
      for (const [ph, sp, a] of [[0, 1, 1], [2.1, -.7, .55]]) {
        ctx.save(); ctx.globalAlpha = WARP.texAlpha * a * L;
        ctx.translate(w / 2 + Math.sin(t * .23 * sp + ph) * d + sx, h / 2 + Math.cos(t * .19 * sp + ph) * d + sy);
        ctx.rotate(Math.sin(t * .11 + ph) * .04);
        ctx.drawImage(src, -tw / 2, -th / 2, tw, th); ctx.restore();
      }
    }
    // 2b. 全黑時：紋路變成淡灰色浮在黑幕上，一樣橫條波浪扭動（只剩黑幕＋扭曲感）
    if (src && fo > .001) {
      if (!texCv) texCv = document.createElement('canvas');
      if (texCv.width !== w || texCv.height !== h) { texCv.width = w; texCv.height = h; }
      const tc = texCv.getContext('2d'), cover = Math.max(w / src.naturalWidth, h / src.naturalHeight) * 1.25, tw = src.naturalWidth * cover, th = src.naturalHeight * cover, d = WARP.texDrift * k;
      tc.clearRect(0, 0, w, h);
      for (const [ph, sp, a] of [[0, 1, 1], [2.1, -.7, .6]]) {
        tc.save(); tc.globalAlpha = a;
        tc.translate(w / 2 + Math.sin(t * .23 * sp + ph) * d, h / 2 + Math.cos(t * .19 * sp + ph) * d);
        tc.rotate(Math.sin(t * .11 + ph) * .04); tc.drawImage(src, -tw / 2, -th / 2, tw, th); tc.restore();
      }
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = WARP.texDark * fo * L;
      ctx.translate(w / 2 + sx, h / 2 + sy); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
      for (let i = 0; i < n; i++) ctx.drawImage(texCv, 0, i * bh, w, bh + 1, waveDx(i) * 2.5, i * bh, w, bh + 1);   // 黑底上看得到的只有紋路，扭大一點才感覺得到
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    // 3. 灰綠色：噁心、不舒服的感覺
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = L; ctx.fillStyle = WARP.tint; ctx.fillRect(0, 0, w, h);
    // 4. 閃紅暈：四周一圈紅、整片也帶紅，很快淡掉
    if (flashT > 0) {
      const f = flashT / WARP.redFlash.time;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = f;
      const g = ctx.createRadialGradient(w / 2, h / 2, h * .2, w / 2, h / 2, Math.hypot(w, h) * .55);
      g.addColorStop(0, 'rgba(170, 0, 0, ' + WARP.redFlash.fill + ')'); g.addColorStop(1, WARP.redFlash.edge);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    // 5. 畫面上的血：一攤一攤，停一下再淡掉
    if (splats.length) {
      const [cr, cg, cb] = WARP.splat.color;
      ctx.globalCompositeOperation = 'source-over';
      for (const sp of splats) {
        const a = sp.t < WARP.splat.hold ? 1 : Math.max(0, 1 - (sp.t - WARP.splat.hold) / WARP.splat.fade), sc = sp.size * k;
        ctx.save(); ctx.translate(sp.cx * w, sp.cy * h); ctx.scale(sc, sc); ctx.globalAlpha = a * .92;
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.beginPath(); for (const [x, y, r] of sp.blobs) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); } ctx.fill();
        for (const [ang, len, wd] of sp.streaks) { ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.ellipse(len * .6, 0, len * .55, wd, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        ctx.beginPath(); for (const [x, y, r] of sp.drops) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); } ctx.fill();
        ctx.fillStyle = `rgba(${Math.min(255, cr + 60)},${cg + 10},${cb + 8},.5)`;   // 中間比較濕、亮一點
        ctx.beginPath(); for (const [x, y, r] of sp.blobs.slice(0, 3)) { ctx.moveTo(x + r * .5, y - r * .2); ctx.arc(x, y - r * .2, r * .5, 0, Math.PI * 2); } ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  return { reset, set, tick, apply, jolt, redFlash, bloodSplat, get level() { return level; } };
})();
