/* ===== 把文字裡的 emoji 換成遊戲自己畫的圖示（圖在 data/game-icons.js）=====
   ・文字照常寫「🎯 開始訓練」，畫面上看到的是我們的圖，不是電腦內建的 emoji（每台電腦長得不一樣）。
   ・網頁上的字：盯著畫面，一出現清單裡的符號就包成 <g-i>（還沒畫到螢幕上就換好，不會閃）。
     原本的符號還留在 <g-i> 裡面（只是看不到），所以讀文字的程式（textContent）、朗讀軟體都照常。
     用 <g-i> 這個自訂的標籤，是為了不要被 CSS 裡「按鈕裡的 span／b／i」這類規則影響到。
   ・畫布上的字（頭上飄的字、大橫幅）：fillText／strokeText／measureText 遇到清單裡的符號，改成畫圖。
   ・2F 電腦桌面（#pcDesktop：踩地雷、新接龍等小遊戲）例外：照原本的 emoji 顯示，只有撲克牌花色 ♠♥♣♦ 還是用我們的圖。
   ・清單上沒有的符號不會動。編輯器的頁面不載入這個檔案。 */
const gameIconKey = s => s.replace(/\uFE0F/g, '');
const GAME_ICON_RE = new RegExp('(?:' + Object.keys(GAME_ICONS).sort((a, b) => b.length - a.length).join('|') + ')\\uFE0F?', 'gu');
const hasGameIcon = s => { GAME_ICON_RE.lastIndex = 0; return GAME_ICON_RE.test(s); };
const gameIconMono = key => GAME_ICONS[key].startsWith('<');   // 我們畫的都是單色、跟著文字顏色；寫圖片路徑的照圖片原本的顏色
const gameIconSrc = {};   // 符號 → 圖的網址
for (const [key, art] of Object.entries(GAME_ICONS)) {
  gameIconSrc[key] = !gameIconMono(key) ? art : 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-.5 -.5 25 25">' +
    '<style>.k{fill:#000}.s,.t{fill:none;stroke:#fff}.t{stroke:#000}.o *{fill:#000;stroke:#000;stroke-width:inherit}</style><mask id="m" maskUnits="userSpaceOnUse" x="-1" y="-1" width="26" height="26">' +
    '<g fill="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' + art + '</g></mask><path fill="#fff" d="M-1-1h26v26H-1z" mask="url(#m)"/></svg>');   // 白的地方留下、黑的地方挖空
}
// 把一段文字拆成 [文字, 符號, 文字, …]：{ t: 文字 } 或 { icon: 符號 }
function splitGameIcons(text) {
  const out = []; let at = 0; GAME_ICON_RE.lastIndex = 0;
  for (const m of text.matchAll(GAME_ICON_RE)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    out.push({ icon: gameIconKey(m[0]), raw: m[0] }); at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ t: text.slice(at) });
  return out;
}

// ---- 網頁上的字 ----
(() => {
  const st = document.createElement('style');
  st.textContent = 'g-i{display:inline-block;box-sizing:border-box;flex:none;width:1.25em;height:1.25em;vertical-align:-.28em;overflow:hidden;text-indent:3em;white-space:nowrap;line-height:1.25em;letter-spacing:0;background:center/contain no-repeat;pointer-events:none}' +
    'g-i.mono{background:currentColor;-webkit-mask:var(--gi) center/contain no-repeat;mask:var(--gi) center/contain no-repeat}';
  document.head.appendChild(st);
  const SKIP = 'g-i, script, style, textarea, title, option, svg, [contenteditable="true"]';
  const PC_SUIT = /[♠♥♣♦]/;   // 2F 電腦桌面裡只換這四個花色（牌面是照我們的圖排的），其他保留 emoji
  function fix(node) {
    if (!node.nodeValue || !hasGameIcon(node.nodeValue)) return;
    const el = node.parentElement; if (!el || el.closest(SKIP)) return;
    const inPc = !!el.closest('#pcDesktop'); if (inPc && !PC_SUIT.test(node.nodeValue)) return;
    const parts = document.createDocumentFragment();
    for (const p of splitGameIcons(node.nodeValue)) {
      if (p.t) { parts.append(p.t); continue; }
      if (inPc && !PC_SUIT.test(p.icon)) { parts.append(p.raw); continue; }
      const i = document.createElement('g-i'), url = 'url("' + gameIconSrc[p.icon] + '")'; i.textContent = p.raw;
      if (gameIconMono(p.icon)) { i.className = 'mono'; i.style.setProperty('--gi', url); } else i.style.backgroundImage = url;
      parts.append(i);
    }
    node.replaceWith(parts);
  }
  function walk(root) {
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1 || !hasGameIcon(root.textContent)) return;
    const list = []; for (const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); w.nextNode();) list.push(w.currentNode);
    list.forEach(fix);
  }
  walk(document.documentElement);
  const watch = new MutationObserver(list => {
    for (const m of list) if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk);
  });
  watch.observe(document.documentElement, { childList: true, characterData: true, subtree: true });
})();

// ---- 畫布上的字 ----
(() => {
  const P = CanvasRenderingContext2D.prototype, raw = { fillText: P.fillText, strokeText: P.strokeText, measureText: P.measureText };
  const imgs = {}, cache = new Map();
  for (const key in gameIconSrc) { imgs[key] = new Image(); imgs[key].src = gameIconSrc[key]; }   // 先載好，第一次飄字就看得到
  const fontPx = ctx => { const m = /([\d.]+)px/.exec(ctx.font); return m ? +m[1] : 16; };
  const advance = px => px * 1.3, artSize = px => px * 1.25;
  // 縮好的小圖（照實際像素大小做一張，不用每一格畫面都重新縮）；單色的照文字顏色塗
  function art(key, size, color) {
    const img = imgs[key]; if (!img.complete || !img.naturalWidth) return null;
    const px = Math.max(8, Math.min(512, Math.ceil(size))), id = key + '|' + px + '|' + (color || '');
    let c = cache.get(id); if (c) return c;
    if (cache.size > 400) cache.clear();
    c = document.createElement('canvas'); c.width = c.height = px;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, px, px);
    if (color) { x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, px, px); }
    cache.set(id, c); return c;
  }
  const width = (ctx, parts, px) => parts.reduce((w, p) => w + (p.t ? raw.measureText.call(ctx, p.t).width : advance(px)), 0);
  function draw(ctx, stroke, text, x, y) {
    const parts = splitGameIcons(text), px = fontPx(ctx), align = ctx.textAlign, base = ctx.textBaseline, w = width(ctx, parts, px);
    const cy = y + (base === 'middle' ? 0 : base === 'top' || base === 'hanging' ? px * .5 : base === 'bottom' || base === 'ideographic' ? -px * .5 : -px * .36);   // 圖的中心＝文字的中間
    const tf = ctx.getTransform(), zoom = Math.hypot(tf.a, tf.b) || 1, S = artSize(px);
    let at = align === 'center' ? x - w / 2 : align === 'right' || align === 'end' ? x - w : x;
    ctx.textAlign = 'left';
    for (const p of parts) {
      if (p.t) { raw[stroke ? 'strokeText' : 'fillText'].call(ctx, p.t, at, y); at += raw.measureText.call(ctx, p.t).width; continue; }
      const mono = gameIconMono(p.icon), style = stroke ? ctx.strokeStyle : ctx.fillStyle, left = at + (advance(px) - S) / 2, top = cy - S / 2;
      if (mono || !stroke) {   // 有顏色的圖自己有外框，描邊時不用畫
        const c = art(p.icon, S * zoom, mono ? (typeof style === 'string' ? style : '#fff') : '');
        if (c && stroke) { const r = ctx.lineWidth / 2; for (let k = 0; k < 8; k++) ctx.drawImage(c, left + Math.cos(k * Math.PI / 4) * r, top + Math.sin(k * Math.PI / 4) * r, S, S); }
        else if (c) { const smooth = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(c, left, top, S, S); ctx.imageSmoothingEnabled = smooth; }
      }
      at += advance(px);
    }
    ctx.textAlign = align;
  }
  P.fillText = function (text, x, y, max) { const s = String(text); if (!hasGameIcon(s)) return max === undefined ? raw.fillText.call(this, s, x, y) : raw.fillText.call(this, s, x, y, max); draw(this, false, s, x, y); };
  P.strokeText = function (text, x, y, max) { const s = String(text); if (!hasGameIcon(s)) return max === undefined ? raw.strokeText.call(this, s, x, y) : raw.strokeText.call(this, s, x, y, max); draw(this, true, s, x, y); };
  P.measureText = function (text) {
    const s = String(text), m = raw.measureText.call(this, s); if (!hasGameIcon(s)) return m;
    const w = width(this, splitGameIcons(s), fontPx(this)), o = { width: w };
    for (const k of ['actualBoundingBoxAscent', 'actualBoundingBoxDescent', 'fontBoundingBoxAscent', 'fontBoundingBoxDescent']) o[k] = m[k];
    o.actualBoundingBoxLeft = this.textAlign === 'center' ? w / 2 : 0; o.actualBoundingBoxRight = w - o.actualBoundingBoxLeft;
    return o;
  };
})();
