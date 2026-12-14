/* ===== 開始畫面（遊戲封面）的版面 =====
   把 data/title-cover.js 的數值（LOGO、按鈕位置大小、背景對準哪裡）套到開始畫面 #overlay 上。
   做法：把數值寫成 #overlay 身上的 CSS 變數（--tc-…），真正的排法在 css/style.css 的「#overlay.title-screen」。
   🎬 封面編輯器的預覽也是呼叫這一支 applyTitleCover，所以編輯器看到的＝遊戲裡看到的。 */
const TITLE_COVER_DEFAULT = { logoX: 3, logoY: 4, logoW: 36, btnX: 5, btnY: 6, btnW: 260, btnH1: 52, btnFont1: 18, btnH2: 40, btnFont2: 15, btnGap: 12, bgX: 50, bgY: 50, shade: 1 };
// el：開始畫面那個框（預設＝遊戲的 #overlay）；cfg：數值（預設＝data/title-cover.js）
function applyTitleCover(el, cfg) {
  el = el || document.getElementById('overlay'); if (!el) return;
  const c = Object.assign({}, TITLE_COVER_DEFAULT, cfg || (typeof TITLE_COVER !== 'undefined' ? TITLE_COVER : {}));
  const set = (name, v) => el.style.setProperty('--tc-' + name, String(v));
  set('logo-x', c.logoX + '%'); set('logo-y', c.logoY + '%'); set('logo-w', c.logoW + '%');
  set('btn-x', c.btnX + '%'); set('btn-y', c.btnY + '%'); set('btn-w', c.btnW + 'px'); set('btn-h1', c.btnH1 + 'px'); set('btn-font1', c.btnFont1 + 'px'); set('btn-h2', c.btnH2 + 'px'); set('btn-font2', c.btnFont2 + 'px'); set('btn-gap', c.btnGap + 'px');
  set('bg-pos', c.bgX + '% ' + c.bgY + '%'); set('shade', c.shade);
}
applyTitleCover();
