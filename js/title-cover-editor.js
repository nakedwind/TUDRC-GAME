/* ===== 🎬 封面編輯器（封面編輯器.html）=====
   調整開始畫面（遊戲封面）LOGO、按鈕的位置大小，存到 data/title-cover.js（遊戲 js/title-cover.js 讀同一份）。
   預覽：把遊戲 塔防原型.html 裡的開始畫面 #overlay 原封不動抓過來，放進一個 iframe，
         載入遊戲的 css/style.css，再用遊戲的 applyTitleCover 排版 → 預覽看到的＝遊戲裡看到的。
   修改先存在這台瀏覽器（TITLE_COVER_DRAFT_KEY），按「💾 存到專案」才寫進檔案。 */
const TITLE_COVER_DRAFT_KEY = 'tudrc_title_cover_draft_v1';
const TITLE_COVER_FILE_PATH = 'data/title-cover.js';

// ---- 欄位：key、名稱、滑桿範圍、存檔時寫在後面的說明 ----
const TC_FIELDS = [
  { group: 'LOGO' },
  { key: 'logoX', label: '左右位置', min: -20, max: 100, step: .5, desc: 'LOGO 左邊離封面左邊多遠（封面寬度的 %）' },
  { key: 'logoY', label: '上下位置', min: -20, max: 100, step: .5, desc: 'LOGO 上面離封面上面多遠（封面高度的 %）' },
  { key: 'logoW', label: '寬度', min: 5, max: 100, step: .5, desc: 'LOGO 多寬（封面寬度的 %）' },
  { group: '故事文字（LOGO 下面那段，也可以在預覽上直接拖、滾輪改字大小）' },
  { key: 'storyText', label: '文字內容', type: 'text', desc: 'LOGO 下面的故事文字（\\n＝換行）' },
  { key: 'storyX', label: '左右位置', min: 0, max: 90, step: .5, desc: '故事文字左邊離封面左邊多遠（封面寬度的 %）' },
  { key: 'storyY', label: '上下位置', min: 0, max: 95, step: .5, desc: '故事文字上面離封面上面多遠（封面高度的 %）' },
  { key: 'storyW', label: '寬度', min: 5, max: 90, step: .5, desc: '故事文字一行多寬（封面寬度的 %，超過就自動換行）' },
  { key: 'storyFont', label: '字大小', min: 8, max: 40, step: 1, desc: '故事文字的字大小（點，以最大畫面 1260 寬為準，畫面小時跟著等比例縮小）' },
  { key: 'storyLine', label: '行高', min: 1, max: 3, step: .05, desc: '故事文字的行高（字大小的幾倍）' },
  { key: 'storyColor', label: '顏色', type: 'color', desc: '故事文字的顏色' },
  { group: '按鈕' },
  { key: 'btnX', label: '左右位置', min: 0, max: 90, step: .5, desc: '按鈕左邊離封面左邊多遠（封面寬度的 %）' },
  { key: 'btnY', label: '離下面多高', min: 0, max: 90, step: .5, desc: '按鈕最下面離封面下面多遠（封面高度的 %）' },
  { key: 'btnW', label: '寬度', min: 80, max: 600, step: 1, desc: '按鈕寬度（點，以最大畫面 1260 寬為準，兩顆一樣寬）' },
  { key: 'btnH1', label: '大按鈕高度', min: 20, max: 120, step: 1, desc: '大按鈕（繼續遊戲／開始遊戲）的高度（點，以最大畫面 1260 寬為準）' },
  { key: 'btnFont1', label: '大按鈕字大小', min: 8, max: 60, step: 1, desc: '大按鈕的字大小（點，以最大畫面 1260 寬為準）' },
  { key: 'btnH2', label: '小按鈕高度', min: 16, max: 120, step: 1, desc: '小按鈕（開始新遊戲）的高度（點，以最大畫面 1260 寬為準）' },
  { key: 'btnFont2', label: '小按鈕字大小', min: 8, max: 60, step: 1, desc: '小按鈕的字大小（點，以最大畫面 1260 寬為準）' },
  { key: 'btnGap', label: '兩顆的間隔', min: 0, max: 80, step: 1, desc: '兩顆按鈕中間隔多少（點，以最大畫面 1260 寬為準）' },
  { group: '背景' },
  { key: 'bgX', label: '對準左右', min: 0, max: 100, step: 1, desc: '背景圖對準哪裡（左右，%：畫面比例跟圖不一樣、被裁掉時，0＝留左邊、100＝留右邊）' },
  { key: 'bgY', label: '對準上下', min: 0, max: 100, step: 1, desc: '背景圖對準哪裡（上下，%：0＝留上面、100＝留下面）' },
  { group: '四邊漸層（上、下、左、右各自調）' },
  { key: 'shadeTopSize', label: '上面：範圍（%）', min: 0, max: 100, step: 1, desc: '上面漸層：從上面往下蓋多寬（封面的 %）' },
  { key: 'shadeTopAlpha', label: '上面：濃度', min: 0, max: 1, step: .01, desc: '上面漸層：最邊邊有多濃（0＝沒有、1＝完全蓋住）' },
  { key: 'shadeTopColor', label: '上面：顏色', type: 'color', desc: '上面漸層：顏色' },
  { key: 'shadeBottomSize', label: '下面：範圍（%）', min: 0, max: 100, step: 1, desc: '下面漸層：從下面往上蓋多寬（封面的 %）' },
  { key: 'shadeBottomAlpha', label: '下面：濃度', min: 0, max: 1, step: .01, desc: '下面漸層：最邊邊有多濃（0＝沒有、1＝完全蓋住）' },
  { key: 'shadeBottomColor', label: '下面：顏色', type: 'color', desc: '下面漸層：顏色' },
  { key: 'shadeLeftSize', label: '左邊：範圍（%）', min: 0, max: 100, step: 1, desc: '左邊漸層：從左邊往右蓋多寬（封面的 %）' },
  { key: 'shadeLeftAlpha', label: '左邊：濃度', min: 0, max: 1, step: .01, desc: '左邊漸層：最邊邊有多濃（0＝沒有、1＝完全蓋住）' },
  { key: 'shadeLeftColor', label: '左邊：顏色', type: 'color', desc: '左邊漸層：顏色' },
  { key: 'shadeRightSize', label: '右邊：範圍（%）', min: 0, max: 100, step: 1, desc: '右邊漸層：從右邊往左蓋多寬（封面的 %）' },
  { key: 'shadeRightAlpha', label: '右邊：濃度', min: 0, max: 1, step: .01, desc: '右邊漸層：最邊邊有多濃（0＝沒有、1＝完全蓋住）' },
  { key: 'shadeRightColor', label: '右邊：顏色', type: 'color', desc: '右邊漸層：顏色' },
  { group: '鏡頭（畫面遠近、左右移動、推近、滑鼠景深）' },
  { key: 'overscan', label: '畫面遠近', min: .7, max: 1.5, step: .01, desc: '畫面遠近（1＝剛好蓋滿 PSD 畫布、小於 1＝拉遠看到更多、大於 1＝拉近；最多拉遠到 PSD 畫布外有畫的範圍）' },
  { key: 'camPan', label: '鏡頭左右移（點）', min: 0, max: 60, step: 1, desc: '鏡頭微微左右移動幾點（0＝不動；最多移到圖的邊緣）' },
  { key: 'camSecs', label: '鏡頭一輪幾秒', min: 4, max: 120, step: 1, desc: '鏡頭左右移動一輪要幾秒' },
  { key: 'zoomAmt', label: '推近幅度', min: 0, max: .2, step: .005, desc: '背景慢慢推近：最多放大多少（0.04＝放大 4%；0＝不推近）' },
  { key: 'zoomSecs', label: '推近一輪幾秒', min: 4, max: 120, step: 1, desc: '推近再拉回來一輪要幾秒' },
  { key: 'parallax', label: '滑鼠景深', min: 0, max: 60, step: 1, desc: '滑鼠景深：最前面的東西最多跟著滑鼠移動幾點（0＝不要景深）' },
  { group: '動畫（會動的封面）' },
  { key: 'animSpeed', label: '整體速度', min: 0, max: 3, step: .05, desc: '動畫整體速度（0＝全部停住、1＝原本、2＝兩倍快）' },
  { key: 'boom', label: '爆炸脈動', min: 0, max: 4, step: .1, desc: '爆炸脈動的強度（0＝不動、1＝原本）' },
  { key: 'spark', label: '火星閃爍', min: 0, max: 3, step: .1, desc: '火星閃爍、往上飄的強度（0＝不動）' },
  { key: 'glow', label: '光一明一暗', min: 0, max: 3, step: .1, desc: '最上層的光一明一暗的強度（0＝不閃）' },
  { key: 'vine', label: '藤蔓晃（度）', min: 0, max: 8, step: .1, desc: '藤蔓左右晃的角度（度）' },
  { key: 'swing', label: '阿瓦倫擺盪（度）', min: 0, max: 8, step: .1, desc: '阿瓦倫倒吊擺盪的角度（度）' },
  { key: 'breathe', label: '角色呼吸（%）', min: 0, max: 3, step: .1, desc: '溫特、艾德林呼吸起伏（%）' },
  { key: 'breatheMob', label: '怪物呼吸（%）', min: 0, max: 5, step: .1, desc: '地上的怪物（雷德、鳥頭人）呼吸起伏（%，以腳為底）' },
  { key: 'float', label: '空中東西飄（點）', min: 0, max: 30, step: .5, desc: '飛在空中的東西上下飄幾點' },
  { group: '角色站位（也可以在預覽上直接拖溫特、艾德林）' },
  { key: 'winterX', label: '溫特左右', min: -600, max: 600, step: 1, desc: '溫特往右挪幾點（負數＝往左；PSD 畫布的點，畫布 2214 寬）' },
  { key: 'winterY', label: '溫特上下', min: -400, max: 400, step: 1, desc: '溫特往下挪幾點（負數＝往上）' },
  { key: 'eldrinX', label: '艾德林左右', min: -600, max: 600, step: 1, desc: '艾德林往右挪幾點（負數＝往左）' },
  { key: 'eldrinY', label: '艾德林上下', min: -400, max: 400, step: 1, desc: '艾德林往下挪幾點（負數＝往上）' },
];
const TC_KEYS = TC_FIELDS.filter(f => f.key);

// ---- 資料 ----
const tcFromFile = () => Object.assign({}, TITLE_COVER_DEFAULT, typeof TITLE_COVER !== 'undefined' ? JSON.parse(JSON.stringify(TITLE_COVER)) : {});
let tcFile = tcFromFile();
let tcData = Object.assign({}, tcFile, (typeof DraftSync !== 'undefined' ? DraftSync.load(TITLE_COVER_DRAFT_KEY, tcFile, { label: '封面版面' }) : null) || {});

// ---- 存檔文字（格式跟 data/title-cover.js 一樣，沒改的話存出來一模一樣）----
function tcExport() {
  const lines = TC_KEYS.map((f, i) => '  ' + JSON.stringify(f.key) + ': ' + JSON.stringify(tcData[f.key]) + (i < TC_KEYS.length - 1 ? ',' : '') + '   // ' + f.desc);
  return '/* ===== 開始畫面（遊戲封面）的版面（由「🎬 封面編輯器」存出來）=====\n' +
    '   遊戲（js/title-cover.js）和封面編輯器都讀這一份。\n' +
    '   位置都用「封面的百分比」：0＝最左／最上，100＝最右／最下，畫面大小不同也會在差不多的地方。\n' +
    '   整段貼回 data/title-cover.js 覆蓋即可。 */\n' +
    'const TITLE_COVER = {\n' + lines.join('\n') + '\n};\n';
}

// ---- 共用小工具 ----
const $ = id => document.getElementById(id);
const round = (v, step) => { const d = String(step).includes('.') ? String(step).split('.')[1].length : 0; return +(Math.round(v / step) * step).toFixed(d); };
const clampF = (f, v) => Math.max(f.min, Math.min(f.max, v));
function setStatus(msg, err) { const el = $('status'); el.textContent = msg; el.style.color = err ? '#ff9c8f' : '#8ce0be'; }
let tcDraftTimer = 0;
function tcSaveDraft() {
  clearTimeout(tcDraftTimer);
  tcDraftTimer = setTimeout(() => {
    try { localStorage.setItem(TITLE_COVER_DRAFT_KEY, JSON.stringify(tcData)); setStatus('已自動儲存在這台瀏覽器。按「💾 存到專案」後，遊戲重新整理才會套用。'); }
    catch (e) { setStatus('瀏覽器暫存失敗：' + e.message, true); }
  }, 250);
}
const tcChanged = () => TC_KEYS.filter(f => tcData[f.key] !== tcFile[f.key]).length;
function tcUpdateDirty() {
  const n = tcChanged(), el = $('dirty');
  el.textContent = n ? '有 ' + n + ' 個數值跟專案檔不一樣（還沒存到專案）' : '跟專案檔一樣';
  el.className = n ? 'warn' : '';
  for (const f of TC_KEYS) {
    const box = document.querySelector('.field[data-key="' + f.key + '"]'), diff = tcData[f.key] !== tcFile[f.key];
    box.classList.toggle('changed', diff);
    box.querySelector('.was').textContent = diff ? '專案檔：' + tcFile[f.key] : '';
    box.querySelector('.revert').hidden = !diff;
  }
  if (!$('exportOut').hidden) $('exportOut').value = tcExport();
}
// 改了一個數值：套到預覽、存暫存、更新欄位
function tcSet(key, v) {
  const f = TC_KEYS.find(x => x.key === key);
  tcData[key] = f.type === 'color' || f.type === 'text' ? String(v) : round(clampF(f, v), f.step);   // 顏色、文字不用算
  const box = document.querySelector('.field[data-key="' + key + '"]');
  if (box) for (const el of box.querySelectorAll('[data-r],[data-n],[data-c],[data-t]')) if (el !== document.activeElement || el.type === 'range') el.value = tcData[key];   // 正在打字的框不要覆蓋（游標才不會跳）
  tcApply(); tcSaveDraft(); tcUpdateDirty();
}
function tcRenderFields() {
  $('fields').innerHTML = TC_FIELDS.map(f => f.group ? '<div class="group-title">' + f.group + '</div>' :
    '<div class="field" data-key="' + f.key + '"><div class="f-top"><span class="f-label">' + f.label + '</span><span class="was"></span>' +
    '<button class="small revert" hidden>改回專案檔</button></div><div class="f-row">' +
    (f.type === 'text' ? '<textarea data-t rows="5"></textarea>' : f.type === 'color' ? '<input type="color" data-c value="' + tcData[f.key] + '">' :
    '<input type="range" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" data-r value="' + tcData[f.key] + '">' +
    '<input type="number" step="' + f.step + '" data-n value="' + tcData[f.key] + '">') + '</div></div>').join('');
  for (const f of TC_KEYS) {
    const box = document.querySelector('.field[data-key="' + f.key + '"]');
    if (f.type === 'text') { const ta = box.querySelector('[data-t]'); ta.value = tcData[f.key]; ta.addEventListener('input', e => tcSet(f.key, e.target.value)); }   // 打字直接換行就好，存檔時自動變成 \n
    else if (f.type === 'color') box.querySelector('[data-c]').addEventListener('input', e => tcSet(f.key, e.target.value));
    else for (const sel of ['[data-r]', '[data-n]']) box.querySelector(sel).addEventListener('input', e => { const n = parseFloat(e.target.value); if (Number.isFinite(n)) tcSet(f.key, n); });
    box.querySelector('.revert').addEventListener('click', () => tcSet(f.key, tcFile[f.key]));
  }
}

// ---- 預覽 ----
let pvDoc = null, pvOverlay = null, pvOverlayHtml = '';
const pvW = () => parseInt($('pvSize').value, 10) || 960;
const pvH = () => Math.round(pvW() * 9 / 16);   // 遊戲畫面固定 16:9（1280×720）
function tcApply() { if (pvOverlay) applyTitleCover(pvOverlay, tcData); }   // 遊戲的排版程式（js/title-cover.js）
// iframe 照遊戲的真正大小排，再縮小塞進預覽框
function pvFit() {
  const pv = $('pv'), stage = $('stage');
  // 遊戲裡開始畫面＝#wrap（外框 10px）裡面再往內縮 10px；這裡 iframe 就是 #wrap 的大小
  const W = pvW() + 20, H = pvH() + 20, k = stage.clientWidth / W;
  pv.style.width = W + 'px'; pv.style.height = H + 'px'; pv.style.transform = 'scale(' + k + ')';
  stage.style.height = Math.round(H * k) + 'px';
}
// 按鈕狀態：照 js/new-game.js 開頁面時做的一樣切換
function pvState() {
  if (!pvDoc) return;
  pvDoc.getElementById('wrap').innerHTML = pvOverlayHtml;
  pvOverlay = pvDoc.getElementById('overlay');
  const st = $('pvState').value, ok = pvDoc.getElementById('ov-btn'), fresh = pvOverlay.querySelector('[data-new-game-from-start]');
  pvOverlay.className = st === 'boot' ? 'booting' : 'title-screen';
  pvDoc.getElementById('ov-title').textContent = st === 'boot' ? '載入中……' : '台北地下災害應變中心';
  ok.textContent = '繼續遊戲';
  if (st === 'first') { ok.hidden = true; fresh.textContent = '開始遊戲'; fresh.classList.remove('ov-secondary'); fresh.dataset.firstRun = '1'; }
  tcApply(); pvBindDrag();
  // 會動的封面：用遊戲同一支 titleCoverAttach，每一幀拿編輯器裡最新的數值；勾「預覽時停住」＝動畫和景深先停
  titleCoverAttach(pvOverlay, () => $('pvStill').checked ? Object.assign({}, tcData, { animSpeed: 0, parallax: 0 }) : tcData);
  pvBindChars();
}
function pvLoad() {
  // 抓遊戲裡真正的開始畫面（HTML 一字不改），預覽才不會跟遊戲長得不一樣
  fetch('塔防原型.html', { cache: 'no-store' }).then(r => r.text()).then(html => {
    const ov = new DOMParser().parseFromString(html, 'text/html').getElementById('overlay');
    if (!ov) throw new Error('塔防原型.html 裡找不到 #overlay');
    pvOverlayHtml = ov.outerHTML;
    const pv = $('pv');
    pv.onload = () => { pvDoc = pv.contentDocument; pvState(); };
    pv.srcdoc = '<!doctype html><html><head><meta charset="UTF-8"><base href="' + location.href.replace(/[^/]*$/, '') + '">' +
      '<link rel="stylesheet" href="css/style.css">' +
      '<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#0b0f16;display:block}' +
      '#wrap{position:relative;width:100%;height:100%;max-width:none;margin:0;box-sizing:border-box}' +
      /* 編輯器專用：LOGO、按鈕可以抓著拖（遊戲裡 LOGO 不接滑鼠） */
      '#overlay .title-logo,#overlay .title-story,#overlay button{pointer-events:auto!important;cursor:move!important;transition:none!important}' +
      '#overlay .cov-winter,#overlay .cov-eldrin{pointer-events:auto;cursor:move}#overlay .cov-winter:hover,#overlay .cov-eldrin:hover{outline:3px dashed #ffd27a;outline-offset:-3px}' +
      '#overlay .title-logo:hover,#overlay .title-story:hover,#overlay button:hover{outline:2px dashed #5ac8f0;outline-offset:3px}' +
      '#overlay .title-logo,#overlay button{-webkit-user-drag:none}</style></head><body><div id="wrap"></div></body></html>';
    pvFit();
  }).catch(e => setStatus('預覽載入失敗：' + e.message + '（要用編輯器小幫手開，不能直接雙擊檔案）', true));
}
// 拖曳：LOGO 改 logoX/logoY；按鈕（兩顆一起）改 btnX/btnY；滾輪＝放大縮小
function pvBindDrag() {
  const drag = (el, kind) => {
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const W = pvOverlay.clientWidth, H = pvOverlay.clientHeight, cbW = pvDoc.getElementById('wrap').clientWidth;
      const sx = e.clientX, sy = e.clientY, a = kind === 'logo' ? [tcData.logoX, tcData.logoY] : kind === 'story' ? [tcData.storyX, tcData.storyY] : [tcData.btnX, tcData.btnY];
      const move = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;   // iframe 裡的座標＝遊戲大小的點數（縮放不影響）
        if (kind === 'logo') { tcSet('logoX', a[0] + dx / W * 100); tcSet('logoY', a[1] + dy / H * 100); }
        else if (kind === 'story') { tcSet('storyX', a[0] + dx / W * 100); tcSet('storyY', a[1] + dy / H * 100); }
        else { tcSet('btnX', a[0] + dx / cbW * 100); tcSet('btnY', a[1] - dy / H * 100); }   // 按鈕左邊距的 % 是照外框寬度算的
      };
      const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });   // 預覽裡按鈕不要真的有反應
    el.addEventListener('wheel', e => {
      e.preventDefault();
      if (kind === 'logo') tcSet('logoW', tcData.logoW * (e.deltaY < 0 ? 1.03 : 1 / 1.03));
      else if (kind === 'story') tcSet('storyFont', tcData.storyFont + (e.deltaY < 0 ? 1 : -1));   // 故事文字：滾輪改字大小
      else tcSet('btnW', tcData.btnW + (e.deltaY < 0 ? 10 : -10));   // 按鈕：滾輪改寬度
    }, { passive: false });
  };
  drag(pvOverlay.querySelector('.title-logo'), 'logo');
  drag(pvOverlay.querySelector('.title-story'), 'story');
  for (const b of pvOverlay.querySelectorAll('button')) drag(b, 'btn');
}

// 拖溫特、艾德林：改 winterX／winterY、eldrinX／eldrinY（圖上的點）；拖的時候景深先停，角色才不會跟著滑鼠跑
function pvBindChars() {
  for (const who of ['winter', 'eldrin']) {
    const box = pvOverlay.querySelector('.cov-' + who); if (!box) continue;
    box.addEventListener('pointerdown', e => {
      e.preventDefault(); box.setPointerCapture(e.pointerId); pvOverlay.covHold = true;
      const sx = e.clientX, sy = e.clientY, a = [tcData[who + 'X'], tcData[who + 'Y']], k = pvOverlay.covScale || 1;
      const move = ev => { tcSet(who + 'X', a[0] + (ev.clientX - sx) / k); tcSet(who + 'Y', a[1] + (ev.clientY - sy) / k); };
      const up = () => { pvOverlay.covHold = false; box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); };
      box.addEventListener('pointermove', move); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    });
  }
}

// ---- 按鈕 ----
$('pvSize').addEventListener('change', pvFit);
$('pvState').addEventListener('change', pvState);
window.addEventListener('resize', pvFit);
$('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([tcExport()], { type: 'text/javascript' }));
  a.download = 'title-cover.js'; a.click(); URL.revokeObjectURL(a.href);
  setStatus('已下載 title-cover.js：放進遊戲資料夾的 data/（取代原本的檔案），再重新整理遊戲。');
});
$('showExport').addEventListener('click', () => { const o = $('exportOut'); o.hidden = !o.hidden; if (!o.hidden) o.value = tcExport(); });
$('reset').addEventListener('click', () => {
  if (tcChanged() && !confirm('丟掉這台瀏覽器裡還沒存到專案的修改，改回專案檔的數值？')) return;
  tcData = tcFromFile();
  try { localStorage.removeItem(TITLE_COVER_DRAFT_KEY); } catch (_) {}
  if (typeof DraftSync !== 'undefined') DraftSync.forget(TITLE_COVER_DRAFT_KEY);
  tcRenderFields(); tcApply(); tcUpdateDirty(); setStatus('已改回專案檔的數值');
});

tcRenderFields();
tcUpdateDirty();
pvLoad();
if (typeof ProjectSave !== 'undefined')
  ProjectSave.attach({ after: ['download'], files: [{ path: TITLE_COVER_FILE_PATH, label: '封面版面', text: () => tcExport() }],
    status: (m, e) => { setStatus(m, e); if (!e && /^已存到專案/.test(m)) { tcFile = JSON.parse(JSON.stringify(tcData)); tcUpdateDirty(); } } });   // 存好了：專案檔＝目前的數值
