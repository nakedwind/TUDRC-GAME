/* ===== 開始畫面（遊戲封面）的版面＋會動的封面 =====
   1. 版面：把 data/title-cover.js 的數值（LOGO、按鈕位置大小）寫成 #overlay 身上的 CSS 變數（--tc-…），
      真正的排法在 css/style.css 的「#overlay.title-screen」。
   2. 會動的封面：照 data/title-cover-layers.js（tools/cover-layers.py 從 PSD/封面拆圖.psd 拆出來的分層圖）
      在 #overlay 裡疊一層一層的圖，每一幀算每張圖怎麼動：爆炸脈動、火星閃、藤蔓晃、阿瓦倫擺盪、角色呼吸、
      滑鼠景深、整張慢慢推近。動畫強弱、速度也在 data/title-cover.js。
   🎬 封面編輯器的預覽也是呼叫這一支（applyTitleCover、titleCoverAttach），所以編輯器看到的＝遊戲裡看到的。 */
const TITLE_COVER_DEFAULT = {
  logoX: 3, logoY: 4, logoW: 36, btnX: 5, btnY: 6, btnW: 260, btnH1: 52, btnFont1: 18, btnH2: 40, btnFont2: 15, btnGap: 12,
  bgX: 50, bgY: 50,
  storyText: '', storyX: 4.5, storyY: 26, storyW: 24, storyFont: 13, storyLine: 1.75, storyColor: '#e8eef5',
  shadeTopSize: 25, shadeTopAlpha: 0, shadeTopColor: '#04060a', shadeBottomSize: 38, shadeBottomAlpha: .35, shadeBottomColor: '#04060a',
  shadeLeftSize: 50, shadeLeftAlpha: .3, shadeLeftColor: '#04060a', shadeRightSize: 25, shadeRightAlpha: 0, shadeRightColor: '#04060a',
  animSpeed: 1, parallax: 14, zoomAmt: .04, zoomSecs: 24, overscan: 1.04, boom: 1, spark: 1, glow: 1, vine: 1.2, swing: 1.5, breathe: .6, breatheMob: 1, float: 6,
  camPan: 10, camSecs: 30, winterX: 0, winterY: 0, eldrinX: 0, eldrinY: 0,
};
const titleCoverCfg = cfg => Object.assign({}, TITLE_COVER_DEFAULT, cfg || (typeof TITLE_COVER !== 'undefined' ? TITLE_COVER : {}));
// el：開始畫面那個框（預設＝遊戲的 #overlay）；cfg：數值（預設＝data/title-cover.js）
function applyTitleCover(el, cfg) {
  el = el || document.getElementById('overlay'); if (!el) return;
  const c = titleCoverCfg(cfg);
  const set = (name, v) => el.style.setProperty('--tc-' + name, String(v));
  set('logo-x', c.logoX + '%'); set('logo-y', c.logoY + '%'); set('logo-w', c.logoW + '%');
  set('story-x', c.storyX + '%'); set('story-y', c.storyY + '%'); set('story-w', c.storyW + '%'); set('story-font', c.storyFont); set('story-line', c.storyLine); set('story-color', c.storyColor);
  const story = el.querySelector('.title-story'); if (story && story.textContent !== c.storyText) story.textContent = c.storyText;   // 故事文字（換行靠 CSS 的 pre-line）
  set('btn-x', c.btnX + '%'); set('btn-y', c.btnY + '%'); // 按鈕的寬、高、字大小、間隔：以最大畫面（封面 1260 寬）為準，畫面小時跟著等比例縮小（css 裡乘上 100cqw / 1260）
  const k = v => 'calc(' + v + ' * 100cqw / 1260)';
  set('btn-w', k(c.btnW)); set('btn-h1', k(c.btnH1)); set('btn-font1', k(c.btnFont1)); set('btn-h2', k(c.btnH2)); set('btn-font2', k(c.btnFont2)); set('btn-gap', k(c.btnGap));
  // 四邊的漸層（上、下、左、右各自的範圍、濃度、顏色）→ 一整串 CSS 背景，給 .cov-stage::after 用
  const rgba = (hex, a) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex || '') ? RegExp.$1 : '04060a'; return 'rgba(' + [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + Math.max(0, Math.min(1, +a || 0)) + ')'; };
  const side = (name, dir) => 'linear-gradient(' + dir + ',' + rgba(c['shade' + name + 'Color'], c['shade' + name + 'Alpha']) + ',' + rgba(c['shade' + name + 'Color'], 0) + ' ' + Math.max(0, +c['shade' + name + 'Size'] || 0) + '%)';
  set('shade-bg', [side('Top', 'to bottom'), side('Bottom', 'to top'), side('Left', 'to right'), side('Right', 'to left')].join(','));
}

// ---- 會動的封面 ----
// 在 el（#overlay）裡放好分層圖：.cov-stage > .cov-art > 整張合成圖（full）＋每一層的 img
// getCfg：每一幀拿最新的數值（編輯器拖滑桿馬上看得到）
function titleCoverAttach(el, getCfg) {
  const L = typeof TITLE_COVER_LAYERS !== 'undefined' ? TITLE_COVER_LAYERS : null;
  if (!el || !L || el.covAttached) return;
  el.covAttached = true;
  const doc = el.ownerDocument, win = doc.defaultView;
  const mk = (tag, cls) => { const n = doc.createElement(tag); n.className = cls; return n; };
  const stage = mk('div', 'cov-stage'), art = mk('div', 'cov-art');
  stage.setAttribute('aria-hidden', 'true');
  art.style.width = L.w + 'px'; art.style.height = L.h + 'px';
  // 整張合成圖：分層圖還沒全部下載好之前先顯示這張，下載好就藏起來（不然會跟動起來的圖疊出殘影）
  // 每張圖真的下載成功才加 cov-ok 顯示出來（css/style.css）：還在下載、下載失敗的不會變成空白方框＋破圖小圖示
  const ok = img => img.addEventListener('load', () => img.classList.add('cov-ok'), { once: true });
  const full = mk('img', 'cov-full'); ok(full); full.src = L.full; full.alt = ''; full.draggable = false;
  const [fx, fy, fw, fh] = L.fullBox;   // 整張圖放在畫布的哪裡（大小要跟圖檔一樣，人物才會跟分層圖對齊；萬一不一樣，css 的 object-fit 會裁切、不會把圖拉扁）
  full.style.left = fx + 'px'; full.style.top = fy + 'px'; full.style.width = fw + 'px'; full.style.height = fh + 'px';
  art.appendChild(full);
  // 每一層：外面一層 div 管位置和景深，裡面的 img 管動畫（旋轉、呼吸的支點不一樣）
  const ORIGIN = { sway: '50% 0', swing: '50% 0', breathe: '50% 100%', breatheMob: '50% 100%', boom: '50% 60%' };   // 呼吸＝以腳（圖的最下面）為底
  let waiting = L.layers.length, failed = 0;
  const done = e => { if (e.type === 'error') failed++; if (--waiting <= 0 && !failed) art.classList.add('cov-ready'); };   // 有一層下載失敗：不換成會動的分層圖，繼續顯示整張合成圖（不然會缺一塊）
  const items = L.layers.map(ly => {
    const box = mk('div', 'cov-layer cov-' + ly.id), img = mk('img', '');
    box.style.left = ly.x + 'px'; box.style.top = ly.y + 'px'; box.style.width = ly.w + 'px'; box.style.height = ly.h + 'px';
    if (ly.blend) box.style.mixBlendMode = ly.blend;   // 火星＝實光、最上層的光＝覆蓋（跟 PSD 一樣）
    img.alt = ''; img.draggable = false; img.style.transformOrigin = ORIGIN[ly.anim] || '50% 50%';
    ok(img); img.onload = img.onerror = done; img.src = ly.src;
    box.appendChild(img); art.appendChild(box);
    return { ly, box, img };
  });
  stage.appendChild(art);
  el.insertBefore(stage, el.firstChild);

  // 滑鼠位置（-1～1，畫面中間＝0），慢慢跟過去才不會一頓一頓
  const mouse = { tx: 0, ty: 0, x: 0, y: 0 };
  el.addEventListener('mousemove', e => {
    if (el.covHold) return;   // 封面編輯器正在拖角色：景深先別跟著滑鼠
    const r = el.getBoundingClientRect(); if (!r.width) return;
    mouse.tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    mouse.ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
  });
  el.addEventListener('mouseleave', () => { mouse.tx = 0; mouse.ty = 0; });

  // 一明一暗的「雜訊」：幾個不同速度的 sin 加起來，看起來不規則（-1～1）
  const wobble = (t, k) => .55 * Math.sin(t * 3.1 + k) + .3 * Math.sin(t * 7.3 + k * 2.1) + .15 * Math.sin(t * 13.7 + k * 4.3);
  let clock = 0, last = 0;
  const frame = now => {
    if (!el.isConnected) return;   // 編輯器換預覽時舊的框被拿掉了：停下來
    win.requestAnimationFrame(frame);
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    // 只有開始畫面、載入中、而且看得到的時候才算（進遊戲後什麼都不做）
    if (el.classList.contains('hidden') || !(el.classList.contains('title-screen') || el.classList.contains('booting'))) return;
    const c = titleCoverCfg(getCfg ? getCfg() : null);
    clock += dt * c.animSpeed; const t = clock;
    const k = 1 - Math.pow(.002, dt); mouse.x += (mouse.tx - mouse.x) * k; mouse.y += (mouse.ty - mouse.y) * k;
    // 鏡頭：overscan＝畫面遠近（1＝剛好蓋滿 PSD 畫布、小於 1＝拉遠看到更多、大於 1＝拉近）；bgX、bgY＝畫面對準畫布的哪裡
    // 拉遠、推近、鏡頭左右移動都不會超出 safe（PSD 畫布外面也有畫的範圍，tools/cover-layers.py 定的），不會露出空白
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const safe = L.safe || [0, 0, L.w, L.h], sw = safe[2] - safe[0], sh = safe[3] - safe[1];
    const minS = Math.max(W / sw, H / sh);   // 再拉遠就會超出安全範圍
    const S0 = Math.max(minS, Math.max(W / L.w, H / L.h) * c.overscan);
    // 畫面中心在圖上的哪裡（照 bgX、bgY 對準畫布）
    const cxA = (L.w - W / S0) * c.bgX / 100 + W / S0 / 2, cyA = (L.h - H / S0) * c.bgY / 100 + H / S0 / 2;
    // 慢慢推近：以畫面中間為中心放大 z 倍
    const z = 1 + c.zoomAmt * (.5 - .5 * Math.cos(t * Math.PI * 2 / Math.max(1, c.zoomSecs)));
    const Sz = Math.max(minS, S0 * z);
    // 鏡頭微微左右移動（camPan 點、camSecs 秒一輪），最後夾在安全範圍裡（要移多一點就把畫面拉近一點）
    let vx = cxA - W / Sz / 2 + c.camPan * Math.sin(t * Math.PI * 2 / Math.max(1, c.camSecs)) / Sz, vy = cyA - H / Sz / 2;
    vx = Math.max(safe[0], Math.min(safe[2] - W / Sz, vx)); vy = Math.max(safe[1], Math.min(safe[3] - H / Sz, vy));
    art.style.transform = 'translate(' + (-vx * Sz).toFixed(2) + 'px,' + (-vy * Sz).toFixed(2) + 'px) scale(' + Sz.toFixed(5) + ')';
    const S = Sz / z;   // 下面景深、飄動換算用
    const px = 1 / (S * z);   // 畫面上 1 點＝圖上幾點
    el.covScale = S * z;      // 封面編輯器拖角色時用：畫面上的點換算成圖上的點
    for (const { ly, box, img } of items) {
      const d = ly.depth * c.parallax * px;
      // 溫特、艾德林的站位（winterX／winterY、eldrinX／eldrinY：圖上的點，PSD 畫布 2214 寬）
      const ox = ly.id === 'winter' ? c.winterX : ly.id === 'eldrin' ? c.eldrinX : 0, oy = ly.id === 'winter' ? c.winterY : ly.id === 'eldrin' ? c.eldrinY : 0;
      box.style.transform = 'translate(' + (ox - mouse.x * d).toFixed(2) + 'px,' + (oy - mouse.y * d).toFixed(2) + 'px)';
      const ph = ly.phase || 0;
      let tf = '', op = '', fl = '';
      if (ly.anim === 'boom') { tf = 'scale(' + (1 + .012 * c.boom * Math.sin(t * 2.2)).toFixed(4) + ')'; fl = 'brightness(' + (1 + .1 * c.boom * (.5 + .5 * wobble(t, 0))).toFixed(3) + ')'; }
      else if (ly.anim === 'float') {   // 上下飄＋一點點左右晃、轉；拆成一塊一塊的碎片各有自己的速度 speed、幅度 amp（tools/cover-layers.py 給的），才不會一起動
        const sp = ly.speed || 1, am = (ly.amp || 1) * c.float * px;
        tf = 'translate(' + (am * .35 * Math.sin(t * .53 * sp + ph * 1.7)).toFixed(2) + 'px,' + (am * Math.sin(t * .9 * sp + ph)).toFixed(2) + 'px) rotate(' + ((ly.amp || 1) * .8 * Math.sin(t * .6 * sp + ph * 2.3)).toFixed(3) + 'deg)';
      }
      else if (ly.anim === 'sway') tf = 'rotate(' + (c.vine * Math.sin(t * .7 + ph)).toFixed(3) + 'deg)';
      else if (ly.anim === 'swing') tf = 'rotate(' + (c.swing * Math.sin(t * .55 + ph)).toFixed(3) + 'deg)';
      else if (ly.anim === 'breathe' || ly.anim === 'breatheMob') { const b = (ly.anim === 'breathe' ? c.breathe : c.breatheMob) / 100 * Math.sin(t * (ly.anim === 'breathe' ? 1.6 : 1.9) + ph); tf = 'scale(' + (1 - b * .3).toFixed(5) + ',' + (1 + b).toFixed(5) + ')'; }
      else if (ly.anim === 'spark') { tf = 'translateY(' + (-8 * c.spark * px * (.5 + .5 * Math.sin(t * .8))).toFixed(2) + 'px)'; op = Math.max(0, Math.min(1, 1 - .35 * c.spark * (.5 + .5 * wobble(t, 1.3)))).toFixed(3); }
      else if (ly.anim === 'glow') op = Math.max(0, Math.min(1, .8 + .2 * c.glow * wobble(t * .5, 2.7))).toFixed(3);
      img.style.transform = tf; img.style.opacity = op; img.style.filter = fl;
    }
  };
  win.requestAnimationFrame(frame);
}

applyTitleCover();
titleCoverAttach(document.getElementById('overlay'));
