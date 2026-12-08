/* ===== 回憶濾鏡的畫法（遊戲和劇情編輯器的預覽共用這一份）=====
   數值在 data/story-filters.js（STORY_FILTERS），由 🎬 劇情編輯器的「🎞️ 濾鏡」分頁調整。
   applyStoryFilterLook(畫面上那一層, 設定)：把設定換成那一層的樣式——
     ・顏色變化（泛黃、變灰、濃淡、亮度、對比、色相、模糊）：透過這一層看到的畫面會被染色
     ・整片色調：整個畫面蓋上一層淡淡的顏色
     ・四周：從畫面中間往四個角漸漸蓋上顏色（選黑色＝四周壓黑，選亮色＝四邊柔光）；寬度用畫面的百分比，畫面大小不同看起來也一樣
     ・老電影的痕跡：污漬黑點、偶爾出現的刮痕（橫的或直的）、畫面微微閃爍
     ・淡入淡出時間
   這一層要蓋在畫面上（position:absolute; inset:0）；對話框不在它下面就不受影響。 */
const STORY_FILTER_DEFAULT = { sepia: 0, grayscale: 0, saturate: 1, brightness: 1, contrast: 1, hue: 0, blur: 0,
  tint: '#ffe2aa', tintAlpha: 0, glow: '#000000', glowAlpha: 0, glowSize: 50, dust: 0, scratch: 0, scratchDir: 'h', flicker: 0, fade: 1 };
// 顏色＋濃度 → rgba(…)
function storyFilterRgba(hex, alpha) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  const n = m ? parseInt(m[1], 16) : 0xffffff;
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, Number(alpha) || 0)) + ')';
}
// 設定 → 樣式（沒寫的欄位用 STORY_FILTER_DEFAULT，也就是「不變」）
function storyFilterCss(f) {
  const v = { ...STORY_FILTER_DEFAULT, ...(f || {}) }, num = (x, d) => Number.isFinite(Number(x)) ? Number(x) : d;
  const filter = 'sepia(' + num(v.sepia, 0) + ') grayscale(' + num(v.grayscale, 0) + ') saturate(' + num(v.saturate, 1) + ') brightness(' + num(v.brightness, 1) +
    ') contrast(' + num(v.contrast, 1) + ') hue-rotate(' + num(v.hue, 0) + 'deg)' + (num(v.blur, 0) > 0 ? ' blur(' + num(v.blur, 0) + 'px)' : '');
  const size = Math.max(0, Math.min(100, num(v.glowSize, 50))), edge = num(v.glowAlpha, 0) > 0 && size > 0;
  const tint = storyFilterRgba(v.tint, v.tintAlpha);
  // 四周：中間透明，從 (100－寬度)% 的地方開始慢慢變成那個顏色，到四個角最濃
  const layers = (edge ? ['radial-gradient(ellipse at center, transparent ' + (100 - size) + '%, ' + storyFilterRgba(v.glow, v.glowAlpha) + ' 100%)'] : [])
    .concat('linear-gradient(' + tint + ', ' + tint + ')');
  return {
    backdropFilter: filter, webkitBackdropFilter: filter, boxShadow: 'none',
    backgroundImage: layers.join(', '), backgroundColor: 'transparent',
    transitionDuration: Math.max(0, num(v.fade, 1)) + 's',
  };
}
// ---- 老電影的痕跡：污漬黑點、刮痕、閃爍 ----
// 在濾鏡那一層裡放一張透明畫布，大約一秒畫 12 次（像老電影一格一格的感覺），每次隨機畫：
//   dust（污漬黑點）：小黑點、白白的灰塵點、像頭髮的細線，一閃就不見
//   scratch（刮痕）：偶爾出現一條細線，留一下下、微微晃動再消失；scratchDir 'h'＝橫的、'v'＝直的
//   flicker（閃爍）：整個畫面亮度微微跳動，像老放映機
// 線條粗細照畫面寬度縮放（以 960 寬為準），編輯器的小預覽和遊戲大畫面看起來比例一樣。
const STORY_FILM_FPS = 12;
const storyFilmRnd = (a, b) => a + Math.random() * (b - a);
function storyFilmFrame(el, st) {
  const cv = st.canvas, w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d'), f = st.f, k = w / 960;
  ctx.clearRect(0, 0, w, h);
  if (getComputedStyle(el).opacity === '0') { st.scratches.length = 0; return; }   // 濾鏡收掉了：不用畫
  const dust = Math.max(0, Math.min(1, Number(f.dust) || 0)), scratch = Math.max(0, Math.min(1, Number(f.scratch) || 0)), flicker = Math.max(0, Math.min(1, Number(f.flicker) || 0));
  // 閃爍：整片蓋一層忽深忽淺的黑
  if (flicker > 0) { ctx.fillStyle = 'rgba(0,0,0,' + (Math.random() * .12 * flicker) + ')'; ctx.fillRect(0, 0, w, h); }
  // 污漬黑點：這一格出現幾個（越大越多）
  const n = Math.random() < dust ? Math.round(storyFilmRnd(0, 1 + dust * 4)) : 0;
  for (let i = 0; i < n; i++) {
    const x = storyFilmRnd(0, w), y = storyFilmRnd(0, h), a = storyFilmRnd(.55, .9);
    // 大多是黑點；約四成是白白的灰塵點（老膠卷上的灰塵），畫面很暗時才看得到
    const col = Math.random() < .4 ? '255,246,224' : '18,12,6';
    ctx.fillStyle = ctx.strokeStyle = 'rgba(' + col + ',' + a + ')';
    if (Math.random() < .25) {   // 像頭髮、纖維的彎彎細線
      ctx.lineWidth = Math.max(1, 1.6 * k); ctx.beginPath(); ctx.moveTo(x, y);
      const len = storyFilmRnd(14, 50) * k, ang = storyFilmRnd(0, Math.PI * 2);
      ctx.quadraticCurveTo(x + Math.cos(ang + 1) * len * .6, y + Math.sin(ang + 1) * len * .6, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    } else if (Math.random() < .12) {   // 偶爾一大塊淡淡的污漬（邊緣糊糊的）
      const r = storyFilmRnd(8, 16) * k, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + col + ',' + a * .6 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    } else {   // 不規則的小污點：幾個圓疊在一起
      const r = storyFilmRnd(2, 6) * k;
      for (let j = 0, m = 1 + (Math.random() * 3 | 0); j < m; j++) { ctx.beginPath(); ctx.arc(x + storyFilmRnd(-r, r), y + storyFilmRnd(-r, r), r * storyFilmRnd(.5, 1), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  // 刮痕：偶爾冒出一條，活幾格
  if (Math.random() < scratch * .18) {
    const horiz = f.scratchDir !== 'v';
    st.scratches.push({ pos: Math.random() * (horiz ? h : w), life: 2 + (Math.random() * 10 | 0), dark: Math.random() < .5, a: storyFilmRnd(.25, .6), from: storyFilmRnd(0, .4), to: storyFilmRnd(.6, 1) });
  }
  for (const s of st.scratches) {
    s.pos += storyFilmRnd(-1.5, 1.5) * k; s.life--;
    const horiz = f.scratchDir !== 'v', len = horiz ? w : h;
    ctx.strokeStyle = s.dark ? 'rgba(20,14,8,' + s.a + ')' : 'rgba(255,248,230,' + s.a * .7 + ')';
    ctx.lineWidth = Math.max(.7, storyFilmRnd(.8, 1.6) * k);
    ctx.beginPath();
    if (horiz) { ctx.moveTo(len * s.from, s.pos); ctx.lineTo(len * s.to, s.pos + storyFilmRnd(-1, 1) * k); }
    else { ctx.moveTo(s.pos, len * s.from); ctx.lineTo(s.pos + storyFilmRnd(-1, 1) * k, len * s.to); }
    ctx.stroke();
  }
  st.scratches = st.scratches.filter(s => s.life > 0);
}
function storyFilmStart(el, f) {
  const on = (Number(f.dust) || 0) > 0 || (Number(f.scratch) || 0) > 0 || (Number(f.flicker) || 0) > 0;
  let st = el._storyFilm;
  if (!on) { if (st) { clearInterval(st.timer); st.canvas.remove(); el._storyFilm = null; } return; }
  if (!st) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;background:transparent;border:0;box-shadow:none';   // 遊戲的樣式表會幫所有畫布加底色，這裡要蓋掉
    el.appendChild(canvas);
    st = el._storyFilm = { canvas, scratches: [], f };
    st.timer = setInterval(() => {
      if (!el.isConnected) { clearInterval(st.timer); return; }   // 畫面被拿掉了（例如編輯器重畫）：停下來
      storyFilmFrame(el, st);
    }, 1000 / STORY_FILM_FPS);
  }
  st.f = f;
}
function applyStoryFilterLook(el, f) {
  if (!el) return;
  const css = storyFilterCss(f);
  for (const k in css) el.style[k] = css[k];
  el.style.overflow = 'hidden';
  storyFilmStart(el, f || {});
}
