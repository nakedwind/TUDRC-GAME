/* ===== 作者介紹頁（關於作者.html）的排版 =====
   照 data/author.js（AUTHOR）把名字、介紹、社群連結、信箱、作品排上去。
   ✍️ 作者頁編輯器的預覽也是打開關於作者.html、呼叫同一支 renderAuthorPage，所以預覽看到的＝實際頁面。 */
function renderAuthorPage(data) {
  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const d = data || AUTHOR;
  document.title = '關於作者 — ' + d.name;
  el('name').textContent = d.name;
  // 頭像：有寫路徑、圖也讀得到才顯示
  const av = el('avatar');
  av.onload = () => { av.hidden = false; }; av.onerror = () => { av.hidden = true; };
  if (!d.avatar) { av.hidden = true; av.removeAttribute('src'); }
  else if (av.getAttribute('src') !== d.avatar) { av.hidden = true; av.src = d.avatar; }   // 換了圖才重讀（編輯器每打一個字都會重排，同一張圖不要一直閃）
  // 上方背景圖：banner.img＝哪張圖，imgX／imgY＝對準哪裡（0～100%），imgZoom＝放大倍數（1＝剛好蓋滿）；沒寫＝遊戲封面、正中偏上
  const bn = Object.assign({ img: 'images/遊戲封面/game-bg.png', imgX: 50, imgY: 36, imgZoom: 1 }, d.banner || {});
  const bimg = el('banner').querySelector('img');
  bimg.hidden = !bn.img;
  if (bn.img && bimg.getAttribute('src') !== bn.img) bimg.src = bn.img;
  bimg.style.objectPosition = bimg.style.transformOrigin = bn.imgX + '% ' + bn.imgY + '%';
  bimg.style.transform = 'scale(' + bn.imgZoom + ')';
  el('intro').innerHTML = (d.intro || []).map(p => '<p>' + esc(p) + '</p>').join('');
  // 社群：有網址就是可以點的按鈕（開新分頁），沒有就灰色「還沒填」
  // 有 LOGO（icon）的只顯示 LOGO（名稱放在滑鼠移上去的提示裡）；沒有 LOGO 的顯示文字
  el('links').innerHTML = (d.links || []).map(l => {
    const tip = esc(l.name) + (l.url ? '' : '（還沒填）');
    const inner = l.icon ? '<img src="' + esc(l.icon) + '" alt="' + esc(l.name) + '">' : tip;
    const cls = l.icon ? ' class="logo"' : '';
    return l.url ? '<a' + cls + ' href="' + esc(l.url) + '" target="_blank" rel="noopener" title="' + tip + '">' + inner + '</a>' : '<span' + cls + ' title="' + tip + '">' + inner + '</span>';
  }).join('');
  el('mail').innerHTML = '✉ 信箱：' + (d.email ? '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>' : '（還沒填）');
  // 作品卡片（遊戲、漫畫共用）：整張卡片可以點；同一個網站裡的頁面在原本的分頁開，外面的網站開新分頁
  // 卡片圖片：外面一個框（.pic，固定比例、超出的裁掉），圖照 imgX／imgY（對準哪裡，0～100%，50＝正中間）和 imgZoom（放大倍數，1＝剛好蓋滿）擺
  // key／i：這張卡片在資料的哪裡，作者頁編輯器的預覽拖圖、滾輪縮放時用
  const pic = (w, key, i) => {
    if (!w.img) return '';
    const x = w.imgX ?? 50, y = w.imgY ?? 50, z = w.imgZoom ?? 1;
    return '<div class="pic" data-key="' + key + '" data-i="' + i + '"><img src="' + esc(w.img) + '" alt="" draggable="false" style="object-position:' + x + '% ' + y + '%;transform-origin:' + x + '% ' + y + '%;transform:scale(' + z + ')"></div>';
  };
  const card = key => (w, i) => {
    const inner = pic(w, key, i) + '<div class="txt"><b>' + esc(w.name) + '</b><small>' + esc(w.text) + '</small><em>' + (w.url ? (key === 'works' ? '前往遊戲' : '閱讀漫畫') : '連結還沒填') + '</em></div>';
    if (!w.url) return '<div class="work empty">' + inner + '</div>';
    const outside = /^https?:/.test(w.url);
    return '<a class="work" href="' + esc(w.url) + '"' + (outside ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>';
  };
  el('works').innerHTML = (d.works || []).map(card('works')).join('');
  el('comics').innerHTML = (d.comics || []).map(card('comics')).join('');
  el('foot').textContent = '© ' + d.name;
}
