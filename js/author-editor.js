/* ===== ✍️ 作者頁編輯器（作者頁編輯器.html）=====
   改作者介紹頁（關於作者.html）的內容，存到 data/author.js（頁面讀同一份）。
   預覽：iframe 直接打開 關於作者.html，再把編輯中的內容交給它自己的 renderAuthorPage（js/author-page.js）→ 預覽＝實際頁面。
   修改先存在這台瀏覽器（AUTHOR_DRAFT_KEY），按「💾 存到專案」才寫進檔案。 */
const AUTHOR_DRAFT_KEY = 'tudrc_author_draft_v1';
const AUTHOR_FILE_PATH = 'data/author.js';

// ---- 資料 ----
const auFromFile = () => JSON.parse(JSON.stringify(typeof AUTHOR !== 'undefined' ? AUTHOR : { name: '', intro: [], links: [], email: '', works: [], comics: [] }));
let auFile = auFromFile();
let auData = (typeof DraftSync !== 'undefined' ? DraftSync.load(AUTHOR_DRAFT_KEY, auFile, { label: '作者頁' }) : null) || auFromFile();

// ---- 共用小工具 ----
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function setStatus(msg, err) { const el = $('status'); el.textContent = msg; el.style.color = err ? '#ff9c8f' : '#8ce0be'; }

// ---- 存檔文字（格式跟 data/author.js 一樣）----
function auExport() {
  const J = v => JSON.stringify(v);
  const link = l => '    { id: ' + J(l.id || '') + ', name: ' + J(l.name) + ', url: ' + J(l.url) + ', icon: ' + J(l.icon || '') + ' },';
  // 圖片位置、大小（imgX／imgY／imgZoom）：有調過才寫出來，沒調＝正中間、剛好蓋滿
  const fit = (w, key) => ['imgX', 'imgY', 'imgZoom'].filter(k => w[k] != null && w[k] !== auPicDefault(key)[k]).map(k => ', ' + k + ': ' + J(w[k])).join('');
  const work = w => '    { name: ' + J(w.name) + ', text: ' + J(w.text) + ', url: ' + J(w.url) + ', img: ' + J(w.img) + fit(w, 'works') + ' },';
  return '// 作者介紹頁（關於作者.html）的內容（由「✍️ 作者頁編輯器」存出來；也可以直接改這個檔）\n' +
    '// 網址空白（\'\'）的那一項，頁面上會顯示成灰色的「還沒填」，點不下去\n' +
    'const AUTHOR = {\n' +
    '  name: ' + J(auData.name) + ',\n' +
    '  avatar: ' + J(auData.avatar || '') + ',   // 頭像圖片（名字旁邊的圓形；檔案不存在就不顯示）\n' +
    '  banner: { img: ' + J((auData.banner || {}).img || '') + fit(auData.banner || {}, 'banner') + ' },   // 上方背景圖：img＝哪張圖；imgX／imgY＝對準哪裡（0～100，預設 50／36），imgZoom＝放大倍數（預設 1＝剛好蓋滿）\n' +
    '  // 介紹文字：一行一段\n' +
    '  intro: [\n' + auData.intro.map(p => '    ' + J(p) + ',').join('\n') + (auData.intro.length ? '\n' : '') + '  ],\n' +
    '  // 社群連結：名稱、網址、LOGO 圖（icon 空白＝只有字；LOGO 原檔在主資料夾的 images/遊戲封面/連結LOGO/）\n' +
    '  links: [\n' + auData.links.map(link).join('\n') + (auData.links.length ? '\n' : '') + '  ],\n' +
    '  email: ' + J(auData.email) + ',   // 信箱（會顯示在頁面上，點了會開寄信程式）\n' +
    '  // 作品卡片的圖：imgX／imgY＝對準哪裡（0～100，50＝正中間），imgZoom＝放大倍數（1＝剛好蓋滿）；沒寫＝預設\n' +
    '  // 遊戲作品：名稱、說明、網址、圖片（月之湖的封面是從「苦艾與甘露遊戲」資料夾的 Game cover.png 複製過來的）\n' +
    '  works: [\n' + auData.works.map(work).join('\n') + (auData.works.length ? '\n' : '') + '  ],\n' +
    '  // 漫畫作品：名稱、說明、網址、圖片（封面原圖在主資料夾的 images/遊戲封面/<作品名>/，縮小後放在 images/作者頁/漫畫-*.jpg）\n' +
    '  comics: [\n' + (auData.comics || []).map(work).join('\n') + ((auData.comics || []).length ? '\n' : '') + '  ],\n' +
    '};\n';
}

// 作品卡片圖片的預設：正中間、剛好蓋滿
const AU_PIC_DEFAULT = { imgX: 50, imgY: 50, imgZoom: 1 };
const AU_PIC_RANGE = { imgX: [0, 100, 1], imgY: [0, 100, 1], imgZoom: [0.5, 3, 0.01] };
const AU_BANNER_DEFAULT = { imgX: 50, imgY: 36, imgZoom: 1 };   // 上方背景圖的預設：正中、往下 36%、剛好蓋滿（跟 js/author-page.js 一樣）
const auPicDefault = key => key === 'banner' ? AU_BANNER_DEFAULT : AU_PIC_DEFAULT;
// 圖片的位置、大小存在哪裡：作品卡片＝auData[key][i]，上方背景圖＝auData.banner
const auPicObj = (key, i) => key === 'banner' ? (auData.banner = auData.banner || {}) : auData[key][i];
const auPicFile = (key, i) => key === 'banner' ? auFile.banner : auFile[key]?.[i];
const auSliders = {};   // 'works.0.imgX' → 更新滑桿顯示的函式（在預覽上拖圖時，右邊滑桿跟著動）

// ---- 預覽：交給頁面自己的排版程式 ----
function auPreview() {
  const w = $('pv').contentWindow;
  if (w && typeof w.renderAuthorPage === 'function') w.renderAuthorPage(auData);
}
$('pv').addEventListener('load', () => { auPreview(); auBindPreview(); });

// 在預覽上直接調卡片圖片：拖曳＝移動位置、滾輪＝放大縮小；預覽裡的連結不會真的打開
function auSetPic(key, i, k, v) {
  const [min, max, step] = AU_PIC_RANGE[k];
  v = Math.max(min, Math.min(max, Math.round(v / step) * step));
  auPicObj(key, i)[k] = +v.toFixed(2);
  const f = auSliders[key + '.' + i + '.' + k]; if (f) f();
  auChanged();
}
function auBindPreview() {
  const doc = $('pv').contentDocument; if (!doc) return;
  doc.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }, true);
  // 按在哪裡：作品卡片的圖，或標題區的空白處（＝上方背景圖；按在連結、頭像上不算）
  const target = e => e.target.closest('.pic') || (e.target.closest('header') && !e.target.closest('a, #avatar') ? doc.getElementById('banner') : null);
  doc.addEventListener('pointerdown', e => {
    const box = target(e); if (!box) return;
    e.preventDefault();
    const key = box.dataset.key, i = +box.dataset.i || 0, w = auPicObj(key, i), def = auPicDefault(key);
    const sx = e.clientX, sy = e.clientY, x0 = w.imgX ?? def.imgX, y0 = w.imgY ?? def.imgY, bw = box.clientWidth, bh = box.clientHeight;
    // 往右拖＝圖往右移＝對準點往左（數字變小）
    const move = ev => { auSetPic(key, i, 'imgX', x0 - (ev.clientX - sx) / bw * 100); auSetPic(key, i, 'imgY', y0 - (ev.clientY - sy) / bh * 100); };
    const up = () => { doc.removeEventListener('pointermove', move); doc.removeEventListener('pointerup', up); };
    doc.addEventListener('pointermove', move); doc.addEventListener('pointerup', up);
  });
  doc.addEventListener('wheel', e => {
    const box = target(e); if (!box) return;
    e.preventDefault();
    const key = box.dataset.key, i = +box.dataset.i || 0, w = auPicObj(key, i);
    auSetPic(key, i, 'imgZoom', (w.imgZoom ?? 1) * (e.deltaY < 0 ? 1.05 : 1 / 1.05));
  }, { passive: false });
  const st = doc.createElement('style'); st.textContent = '.pic, header { cursor: grab; } .pic:active, header:active { cursor: grabbing; } header a, #avatar { cursor: pointer; }'; doc.head.appendChild(st);   // 只有編輯器預覽有手形游標
}

// ---- 改了一個地方：存暫存、刷新預覽和「改了幾處」 ----
let auDraftTimer = 0;
function auChanged() {
  auPreview(); auUpdateDirty();
  clearTimeout(auDraftTimer);
  auDraftTimer = setTimeout(() => {
    try { localStorage.setItem(AUTHOR_DRAFT_KEY, JSON.stringify(auData)); setStatus('已自動儲存在這台瀏覽器。按「💾 存到專案」後，頁面重新整理才會套用。'); }
    catch (e) { setStatus('瀏覽器暫存失敗：' + e.message, true); }
  }, 250);
}
function auUpdateDirty() {
  const el = $('dirty'), changed = !same(auData, auFile);
  el.textContent = changed ? '● 有修改還沒存到專案' : '✓ 跟專案檔一樣';
  el.className = changed ? 'warn' : '';
}

// ---- 表單 ----
// 一個文字框：path＝改 auData 的哪裡（例：['links', 0, 'url']）
function auInput(label, path, opts = {}) {
  const get = (o, p) => p.reduce((v, k) => (v == null ? v : v[k]), o);
  const wrap = document.createElement('label'); wrap.className = 'f';
  const tag = opts.area ? 'textarea' : 'input';
  wrap.innerHTML = '<span>' + esc(label) + '</span><' + tag + (opts.area ? '' : ' type="text"') + ' placeholder="' + esc(opts.placeholder || '') + '">' + (opts.area ? '</textarea>' : '');
  const box = wrap.querySelector(tag);
  const read = () => { const v = get(auData, path); return opts.area ? (v || []).join('\n') : (v || ''); };
  const was = () => { const v = get(auFile, path); return opts.area ? (v || []).join('\n') : (v || ''); };
  box.value = read();
  const mark = () => box.classList.toggle('changed', box.value !== was());
  mark();
  box.addEventListener('input', () => {
    const parent = get(auData, path.slice(0, -1)), key = path[path.length - 1];
    parent[key] = opts.area ? box.value.split('\n').map(s => s.trim()).filter(Boolean) : box.value.trim();   // 介紹：一行一段，空行不算
    mark(); auChanged();
    if (opts.onInput) opts.onInput(box.value);
  });
  return wrap;
}
// 一個滑桿＋數字：作品卡片圖片的位置、大小
function auSlider(label, key, i, k) {
  const [min, max, step] = AU_PIC_RANGE[k];
  const wrap = document.createElement('label'); wrap.className = 'f slider';
  wrap.innerHTML = '<span>' + esc(label) + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '"><input type="number" min="' + min + '" max="' + max + '" step="' + step + '">';
  const [range, num] = wrap.querySelectorAll('input');
  const show = () => { const def = auPicDefault(key), v = auPicObj(key, i)[k] ?? def[k]; range.value = v; num.value = v; const was = auPicFile(key, i)?.[k] ?? def[k]; wrap.classList.toggle('changed', v !== was); };
  show(); auSliders[key + '.' + i + '.' + k] = show;
  range.addEventListener('input', () => auSetPic(key, i, k, +range.value));
  num.addEventListener('change', () => auSetPic(key, i, k, +num.value));
  return wrap;
}
function auGroup(title, addLabel, onAdd) {
  const g = document.createElement('div'); g.className = 'group-title'; g.textContent = title;
  if (addLabel) { const b = document.createElement('button'); b.className = 'small'; b.textContent = addLabel; b.addEventListener('click', onAdd); g.appendChild(b); }
  return g;
}
// 一張卡片的標題列：第幾個、上移、下移、刪除
function auItemHead(list, i, what) {
  const head = document.createElement('div'); head.className = 'item-head';
  head.innerHTML = '<span class="grow">' + what + ' ' + (i + 1) + '</span>';
  const btn = (text, title, fn, cls) => { const b = document.createElement('button'); b.className = 'small' + (cls ? ' ' + cls : ''); b.textContent = text; b.title = title; b.addEventListener('click', fn); head.appendChild(b); };
  const move = d => { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; auRender(); auChanged(); };
  btn('↑', '往前移', () => move(-1)); btn('↓', '往後移', () => move(1));
  btn('刪除', '刪掉這個' + what, () => { if (!confirm('刪掉' + what + ' ' + (i + 1) + '？')) return; list.splice(i, 1); auRender(); auChanged(); }, 'danger');
  return head;
}
// 一區作品（遊戲作品、漫畫作品共用）：key＝auData 裡的哪一份
function auWorkList(f, key, title, what, urlExample) {
  if (!auData[key]) auData[key] = [];
  f.appendChild(auGroup(title, '＋ 加一部' + what, () => { auData[key].push({ name: '新' + what, text: '', url: '', img: '' }); auRender(); auChanged(); }));
  auData[key].forEach((w, i) => {
    const card = document.createElement('div'); card.className = 'item';
    card.appendChild(auItemHead(auData[key], i, what));
    card.appendChild(auInput('名稱', [key, i, 'name']));
    card.appendChild(auInput('一句話說明', [key, i, 'text']));
    card.appendChild(auInput('網址（例：' + urlExample + '；同一個資料夾的頁面直接寫檔名）', [key, i, 'url'], { placeholder: 'https://…（空白＝還沒填）' }));
    card.appendChild(auInput('卡片圖片（專案裡的路徑，例：images/作者頁/月之湖封面.png）', [key, i, 'img'], { onInput: auPreview }));
    // 圖片的位置、大小（也可以在左邊預覽上直接拖圖、滾滾輪）
    const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '圖片位置、大小：也可以在左邊預覽上直接拖圖、滾滾輪';
    card.appendChild(tip);
    card.appendChild(auSlider('左右（0＝對準左邊、100＝對準右邊）', key, i, 'imgX'));
    card.appendChild(auSlider('上下（0＝對準上面、100＝對準下面）', key, i, 'imgY'));
    card.appendChild(auSlider('大小（1＝剛好蓋滿，小於 1 會露出底色）', key, i, 'imgZoom'));
    const rs = document.createElement('button'); rs.className = 'small'; rs.textContent = '圖片位置、大小改回預設';
    rs.addEventListener('click', () => { for (const k in AU_PIC_DEFAULT) delete auData[key][i][k]; for (const k in AU_PIC_DEFAULT) auSliders[key + '.' + i + '.' + k](); auChanged(); });
    card.appendChild(rs);
    f.appendChild(card);
  });
}
function auRender() {
  const f = $('fields'); f.innerHTML = '';
  f.appendChild(auGroup('名字'));
  f.appendChild(auInput('作者名字（頁面最上面的大字）', ['name']));
  f.appendChild(auGroup('頭像'));
  const avThumb = document.createElement('img'); avThumb.className = 'thumb'; avThumb.alt = '';
  const showAv = v => { avThumb.hidden = !v; if (v) avThumb.src = v; };
  avThumb.onerror = () => { avThumb.hidden = true; };
  f.appendChild(auInput('頭像圖片（專案裡的路徑；圖要先放進專案資料夾）', ['avatar'], { placeholder: 'images/遊戲封面/NW.png', onInput: showAv }));
  showAv(auData.avatar); f.appendChild(avThumb);
  // 上方背景圖：圖片路徑＋位置、大小（也可以在左邊預覽的標題區直接拖、滾滾輪）
  f.appendChild(auGroup('上方背景圖'));
  auPicObj('banner');
  f.appendChild(auInput('背景圖片（專案裡的路徑）', ['banner', 'img'], { placeholder: 'images/遊戲封面/game-bg.png', onInput: auPreview }));
  const btip = document.createElement('div'); btip.className = 'tip'; btip.textContent = '位置、大小：也可以在左邊預覽的標題區（名字、介紹那一塊的空白處）直接拖、滾滾輪';
  f.appendChild(btip);
  f.appendChild(auSlider('左右（0＝對準左邊、100＝對準右邊）', 'banner', 0, 'imgX'));
  f.appendChild(auSlider('上下（0＝對準上面、100＝對準下面）', 'banner', 0, 'imgY'));
  f.appendChild(auSlider('大小（1＝剛好蓋滿，小於 1 會露出底色）', 'banner', 0, 'imgZoom'));
  const brs = document.createElement('button'); brs.className = 'small'; brs.textContent = '背景圖位置、大小改回預設';
  brs.addEventListener('click', () => { for (const k in AU_BANNER_DEFAULT) delete auData.banner[k]; for (const k in AU_BANNER_DEFAULT) auSliders['banner.0.' + k](); auChanged(); });
  f.appendChild(brs);
  f.appendChild(auGroup('自我介紹'));
  f.appendChild(auInput('一行一段（按 Enter 換段）', ['intro'], { area: true }));
  f.appendChild(auGroup('社群連結', '＋ 加一個連結', () => { auData.links.push({ id: 'link' + Date.now(), name: '新連結', url: '', icon: '' }); auRender(); auChanged(); }));
  auData.links.forEach((l, i) => {
    const card = document.createElement('div'); card.className = 'item';
    card.appendChild(auItemHead(auData.links, i, '連結'));
    const row = document.createElement('div'); row.className = 'row2';
    row.appendChild(auInput('按鈕上的字', ['links', i, 'name']));
    row.appendChild(auInput('網址', ['links', i, 'url'], { placeholder: 'https://…（空白＝還沒填）' }));
    card.appendChild(row);
    card.appendChild(auInput('LOGO 圖（專案裡的路徑，空白＝只有字）', ['links', i, 'icon'], { placeholder: 'images/作者頁/社群/…' }));
    f.appendChild(card);
  });
  f.appendChild(auGroup('信箱'));
  f.appendChild(auInput('信箱（空白＝還沒填）', ['email']));
  auWorkList(f, 'works', '遊戲作品', '遊戲', '塔防原型.html');
  auWorkList(f, 'comics', '漫畫作品', '漫畫', 'https://cxc.today/…');
}

// ---- 按鈕 ----
$('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([auExport()], { type: 'text/javascript' }));
  a.download = 'author.js'; a.click(); URL.revokeObjectURL(a.href);
  setStatus('已下載 author.js：放進遊戲資料夾的 data/（取代原本的檔案），再重新整理頁面。');
});
$('showExport').addEventListener('click', () => { const o = $('exportOut'); o.hidden = !o.hidden; if (!o.hidden) o.value = auExport(); });
$('reset').addEventListener('click', () => {
  if (!same(auData, auFile) && !confirm('丟掉這台瀏覽器裡還沒存到專案的修改，改回專案檔的內容？')) return;
  auData = auFromFile();
  try { localStorage.removeItem(AUTHOR_DRAFT_KEY); } catch (_) {}
  if (typeof DraftSync !== 'undefined') DraftSync.forget(AUTHOR_DRAFT_KEY);
  auRender(); auPreview(); auUpdateDirty(); setStatus('已改回專案檔的內容');
});

auRender();
auUpdateDirty();
auPreview();
if (typeof ProjectSave !== 'undefined')
  ProjectSave.attach({ after: ['download'], files: [{ path: AUTHOR_FILE_PATH, label: '作者頁', text: () => auExport() }],
    status: (m, e) => { setStatus(m, e); if (!e && /^已存到專案/.test(m)) { auFile = JSON.parse(JSON.stringify(auData)); auRender(); auUpdateDirty(); } } });   // 存好了：專案檔＝目前的內容
