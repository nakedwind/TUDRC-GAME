/* ===== 🔍 查看編輯器（查看編輯器.html）=====
   寫遊戲裡「查看」物件時跳出來的文案，存到 data/posters.js（遊戲讀的就是這一份，見 js/posters.js）。
   一種物件圖（素材 id）一筆：title＝標題、text＝內文（一行一句）、art＝大圖（可不填）、
   who＝誰說話（'winter'＝溫特說，不填＝物件說明）、maps＝只在這幾張地圖能查看（地圖 id，不填＝擺這個物件的地圖都能看）。
   預覽是嵌一個真的遊戲畫面（iframe：塔防原型.html?inspectedit=1），用遊戲同一套對話框顯示，
   遊戲那邊的接收程式在 js/posters.js 的最下面。 */

const INSPECT_DRAFT_KEY = 'tudrc_posters_v1';   // 瀏覽器暫存
const INSPECT_FILE_PATH = 'data/posters.js';

// ---- 資料 ----
const copy = v => JSON.parse(JSON.stringify(v));
const fromFile = () => copy(typeof POSTERS !== 'undefined' ? POSTERS : {});
let fileData = fromFile();
let data = (typeof DraftSync !== 'undefined' ? DraftSync.load(INSPECT_DRAFT_KEY, fileData, { label: '查看文案' }) : null) || fromFile();
let selId = Object.keys(data)[0] || null;
let places = {};   // 物件圖 → 擺在哪些地圖的 id（遊戲畫面載好後由 js/posters.js 回報）
let mapNames = {};   // 地圖 id → 地圖名字（一樣由遊戲畫面回報）
const mapName = id => mapNames[id] || id;

// 素材庫裡的物件圖（data/tiles.js）
const TILE_LIST = typeof SHARED_TILES !== 'undefined' ? SHARED_TILES : [];
const tileOf = id => TILE_LIST.find(t => t.id === id) || null;
const tileFile = id => (tileOf(id) || {}).file || '';
const tileName = id => (tileOf(id) || {}).name || id;

// ---- 存檔文字（格式跟 data/posters.js 一樣，沒改的話存出來一模一樣）----
const jsStr = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
const jsKey = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : jsStr(k);
function exportSource() {
  return '/* 可以查看的海報、告示（js/posters.js）——用「🔍 查看編輯器」（查看編輯器.html）編輯\n' +
    '   素材 id → title＝視窗標題、text＝說明文字（\\n＝換行）、art＝原始海報的大圖（查看時從畫面中間滑上來；沒寫就不顯示）。\n' +
    '   走到海報前面按空白鍵 查看，會跳出放大的海報圖和這段文字。\n' +
    '   想讓別的素材也能看，在查看編輯器按「＋ 新增可查看的物件」挑物件圖就好（或照格式加一行；素材 id 在地圖編輯器的素材資訊裡看得到）。\n' +
    '   who: \'winter\'＝改成溫特說話（對話框左邊是溫特頭像，內文就是溫特說的話）；maps＝只在這幾張地圖可以查看（地圖 id），不寫＝擺這個物件圖的地圖都能看。 */\n' +
    'const POSTERS = {\n' +
    Object.keys(data).map(id => {
      const e = data[id], parts = ['title: ' + jsStr(e.title || ''), 'text: ' + jsStr(e.text || '')];
      if (e.art) parts.push('art: ' + jsStr(e.art));
      if (e.who) parts.push('who: ' + jsStr(e.who));
      if (e.maps && e.maps.length) parts.push('maps: [' + e.maps.map(jsStr).join(', ') + ']');
      return '  ' + jsKey(id) + ': { ' + parts.join(', ') + ' },';
    }).join('\n') + '\n' +
    '};\n';
}

// ---- 畫面 ----
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function setStatus(msg, err) { const el = $('status'); el.textContent = msg; el.style.color = err ? '#ff9c8f' : '#8ce0be'; }
function saveDraft() {
  try { localStorage.setItem(INSPECT_DRAFT_KEY, JSON.stringify(data)); }
  catch (e) { setStatus('瀏覽器暫存失敗：' + e.message, true); }
  updateDirty();
}
const sameEntry = (a, b) => !!a && !!b && (a.title || '') === (b.title || '') && (a.text || '') === (b.text || '') && (a.art || '') === (b.art || '') &&
  (a.who || '') === (b.who || '') && (a.maps || []).join() === (b.maps || []).join();
function changedCount() {
  let n = 0;
  for (const id in data) if (!sameEntry(data[id], fileData[id])) n++;
  for (const id in fileData) if (!data[id]) n++;   // 刪掉的也算
  if (Object.keys(data).join() !== Object.keys(fileData).filter(id => data[id]).join() && !n) n++;   // 只有順序不同
  return n;
}
function updateDirty() {
  const n = changedCount();
  $('dirty').textContent = n ? '還有 ' + n + ' 個物件跟專案檔不一樣（尚未存到專案）' : '跟專案檔一樣';
  $('dirty').classList.toggle('warn', !!n);
  if (!$('exportOut').hidden) $('exportOut').value = exportSource();
}
const thumb = (id, cls = 'thumb') => '<span class="' + cls + '">' + (tileFile(id) ? '<img src="' + esc(tileFile(id)) + '" alt="">' : '❔') + '</span>';
const placeText = id => places[id] ? (places[id].length ? '擺在：' + places[id].map(mapName).join('、') : '') : '';

function renderList() {
  $('list').innerHTML = Object.keys(data).map(id => {
    const e = data[id];
    return '<button type="button" class="item' + (id === selId ? ' sel' : '') + (!sameEntry(e, fileData[id]) ? ' changed' : '') + '" data-id="' + esc(id) + '" title="' + esc(id + (placeText(id) ? '\n' + placeText(id) : '')) + '">' +
      thumb(id) + '<span class="t"><b>' + esc(e.title || '（沒有標題）') + (e.art ? '<span class="art-tag">大圖</span>' : '') + (e.who === 'winter' ? '<span class="art-tag">溫特說</span>' : '') + '</b><small>' + esc(tileName(id)) + '</small></span></button>';
  }).join('') || '<p class="empty">還沒有可以查看的物件</p>';
}
$('list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) select(b.dataset.id); });

// 欄位跟專案檔比：maps 是清單，比的是「哪幾張地圖」；顯示專案檔原本的值時，誰說話、地圖都翻成看得懂的字
const fieldVal = (o, key) => key === 'maps' ? ((o && o.maps) || []).join() : ((o && o[key]) || '');
const fieldShow = (o, key) => key === 'who' ? (o.who === 'winter' ? '溫特說' : '物件說明') : key === 'maps' ? ((o.maps || []).map(mapName).join('、') || '擺這個物件的地圖都能看') : (o[key] || '（空白）');
function field(key, label, hint, html, tag = 'label') {
  const e = data[selId], f = fileData[selId], changed = f ? fieldVal(e, key) !== fieldVal(f, key) : !!fieldVal(e, key);
  return '<' + tag + ' class="field' + (changed ? ' changed' : '') + '" data-field="' + key + '"><span class="f-label">' + label + '<em>' + hint + '</em></span>' + html +
    (changed && f ? '<span class="was">專案檔：' + esc(fieldShow(f, key)) + '</span>' : '') + '</' + tag + '>';
}
// 「只在這些地圖能查看」：列出擺了這個物件圖的地圖（加上已經勾了、但地圖上已經沒擺的），每張一個勾選框
function mapsField(e) {
  const ids = [...new Set((places[selId] || []).concat(e.maps || []))];
  const boxes = ids.map(id => '<label class="map-check"><input type="checkbox" data-map="' + esc(id) + '"' + ((e.maps || []).includes(id) ? ' checked' : '') + '> ' + esc(mapName(id)) +
    (places[selId] && !places[selId].includes(id) ? '<small>（這張地圖已經沒擺這個物件）</small>' : '') + '</label>').join('');
  return field('maps', '只在這些地圖能查看', '都不勾＝擺這個物件圖的地圖都能查看；勾了就只有勾的地圖能看（同一個物件圖別處也有擺時用）',
    '<span class="map-checks">' + (boxes || '<small>' + (Object.keys(places).length ? '目前沒有地圖擺這個物件圖' : '遊戲畫面載入中…') + '</small>') + '</span>', 'div');
}
function renderEditor() {
  const box = $('editor');
  if (!selId || !data[selId]) { box.innerHTML = '<p class="empty">左邊選一個物件，或按「＋ 新增可查看的物件」。</p>'; return; }
  const e = data[selId], where = placeText(selId);
  box.innerHTML =
    '<div class="ed-head">' + thumb(selId, 'big-thumb') + '<div><h2>' + esc(e.title || '（沒有標題）') + '</h2><div class="meta">物件圖：' + esc(tileName(selId)) + '　<code>' + esc(selId) + '</code>' +
      (!fileData[selId] ? '　<b style="color:#f0a05a">（新增的，還沒存到專案）</b>' : '') + '<br>' + esc(where || (Object.keys(places).length ? '⚠ 目前沒有任何地圖擺這個物件圖（遊戲裡看不到）' : '')) + '</div></div>' +
      '<button type="button" class="danger small del" id="delBtn">刪掉這筆（變回不能查看）</button></div>' +
    '<div class="fields">' +
      field('title', '標題', '遊戲裡靠近時顯示「查看＋標題」；物件說明時也是對話框上方的名稱', '<input id="fTitle" value="' + esc(e.title || '') + '">') +
      field('who', '誰說話', '物件說明＝左邊放物件圖；溫特說＝左邊放溫特頭像、名字寫溫特，內文就是溫特說的話',
        '<select id="fWho"><option value=""' + (e.who ? '' : ' selected') + '>物件說明</option><option value="winter"' + (e.who === 'winter' ? ' selected' : '') + '>溫特說</option></select>') +
      field('text', '內文', '每一行＝按一下出現的下一句', '<textarea id="fText" spellcheck="false">' + esc(e.text || '') + '</textarea>') +
      mapsField(e) +
      field('art', '大圖', '可不填；查看時從畫面中間滑上來的大張海報圖', '<span class="art-row"><input id="fArt" list="artList" placeholder="例如 images/posters/xxx.png（不填＝不顯示大圖）" value="' + esc(e.art || '') + '"><button type="button" class="small" id="pickArt">📁 從遊戲資料夾挑圖</button><button type="button" class="small" id="clearArt">清掉</button></span>' +
        (e.art ? '<img class="art-thumb" src="' + esc(e.art) + '" alt="大圖預覽">' : '')) +
    '</div><datalist id="artList">' + [...new Set(Object.values(data).concat(Object.values(fileData)).map(x => x.art).filter(Boolean))].map(a => '<option value="' + esc(a) + '">').join('') + '</datalist>';
}

// 改欄位：存暫存、更新列表和預覽（不整個重畫表單，打字游標才不會跑掉）
function setField(key, value) {
  const e = data[selId]; if (!e) return;
  if (['art', 'who'].includes(key) && !value) delete e[key];
  else if (key === 'maps' && !value.length) delete e.maps;
  else e[key] = value;
  saveDraft(); renderList();
  const f = fileData[selId], lab = document.querySelector('[data-field="' + key + '"]');
  if (lab) lab.classList.toggle('changed', f ? fieldVal(e, key) !== fieldVal(f, key) : !!fieldVal(e, key));
  if (key === 'title') { const h = document.querySelector('.ed-head h2'); if (h) h.textContent = value || '（沒有標題）'; }
  setStatus('已自動儲存在這台瀏覽器（還沒存到專案）');
  previewSoon();
}
$('editor').addEventListener('input', e => {
  if (e.target.id === 'fTitle') setField('title', e.target.value);
  else if (e.target.id === 'fText') setField('text', e.target.value);
  else if (e.target.id === 'fArt') setField('art', e.target.value.trim());
});
$('editor').addEventListener('change', e => {
  if (e.target.id === 'fArt') renderEditor();   // 打完路徑：更新大圖縮圖
  else if (e.target.id === 'fWho') { setField('who', e.target.value); renderEditor(); }
  else if (e.target.dataset.map) setField('maps', [...document.querySelectorAll('[data-map]')].filter(b => b.checked).map(b => b.dataset.map));
});
// 游標移到內文的第幾行，預覽就跳到第幾句
let lastLine = 0;
function caretLine() {
  const t = $('fText'); if (!t || document.activeElement !== t) return lastLine;
  const before = t.value.slice(0, t.selectionStart).split('\n');
  const cur = before.length - 1, all = t.value.split('\n');
  if (!(all[cur] || '').trim()) return lastLine;   // 空白行不算一句
  return all.slice(0, cur).filter(s => s.trim()).length;
}
for (const ev of ['keyup', 'click']) $('editor').addEventListener(ev, e => {
  if (e.target.id !== 'fText') return;
  const n = caretLine(); if (n !== lastLine) { lastLine = n; previewSoon(); }
});
$('editor').addEventListener('click', e => {
  if (e.target.id === 'delBtn') {
    const t = data[selId] && data[selId].title;
    if (!confirm('刪掉「' + (t || selId) + '」的查看文案？\n刪掉之後遊戲裡這個物件就不能查看了（存到專案之前都還可以按「丟掉修改」救回來）。')) return;
    const ids = Object.keys(data), i = ids.indexOf(selId);
    delete data[selId]; saveDraft();
    selId = Object.keys(data)[Math.min(i, Object.keys(data).length - 1)] || null;
    lastLine = 0; renderAll(); preview(); setStatus('已刪掉（還沒存到專案）');
  }
  else if (e.target.id === 'pickArt') pickArt();
  else if (e.target.id === 'clearArt') { setField('art', ''); renderEditor(); }
});

function select(id) { selId = id; lastLine = 0; renderList(); renderEditor(); preview(); }
function renderAll() { renderList(); renderEditor(); updateDirty(); }

// 從遊戲資料夾挑一張大圖：記下它在遊戲資料夾裡的路徑（例如 images/posters/xxx.png）
async function pickArt() {
  if (!window.showOpenFilePicker || typeof ProjectSave === 'undefined') { setStatus('這個瀏覽器不能挑檔案，請用 Chrome 或 Edge，或直接在欄位裡打圖片路徑', true); return; }
  try {
    const root = await ProjectSave.projectDir(false, m => setStatus(m));
    let start = root; try { start = await (await root.getDirectoryHandle('images')).getDirectoryHandle('posters'); } catch (_) {}
    const [fh] = await window.showOpenFilePicker({ startIn: start, types: [{ description: '圖片', accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'] } }] });
    const parts = await root.resolve(fh);
    if (!parts) { setStatus('這張圖片不在遊戲資料夾裡：請先把圖片放進遊戲資料夾（例如 images/posters/），再選一次', true); return; }
    setField('art', parts.join('/')); renderEditor();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    setStatus('選圖片失敗：' + (err && err.message || err), true);
  }
}

// ---- 新增：挑一個物件圖 ----
const dlg = $('pickDlg');
function renderPick() {
  const q = $('pickSearch').value.trim().toLowerCase(), onlyPlaced = $('pickPlaced').checked && Object.keys(places).length;
  const list = TILE_LIST.filter(t => t.file && !data[t.id] && (!onlyPlaced || places[t.id]) && (!q || (t.id + ' ' + (t.name || '') + ' ' + t.file).toLowerCase().includes(q)));
  $('pickGrid').innerHTML = list.slice(0, 300).map(t => '<button type="button" class="pk" data-tile="' + esc(t.id) + '" title="' + esc(t.file + (placeText(t.id) ? '\n' + placeText(t.id) : '')) + '">' + thumb(t.id) +
    '<b>' + esc(t.name || t.id) + '</b><small>' + esc(t.id) + '</small>' + (places[t.id] ? '<small class="placed">擺在 ' + places[t.id].length + ' 張地圖</small>' : '') + '</button>').join('') +
    (list.length > 300 ? '<p class="empty" style="grid-column:1/-1">還有 ' + (list.length - 300) + ' 個，請用搜尋縮小範圍</p>' : '') +
    (!list.length ? '<p class="empty" style="grid-column:1/-1">找不到符合的物件圖' + (onlyPlaced ? '（可以取消勾選「只列地圖上有擺的」）' : '') + '</p>' : '');
}
$('addBtn').addEventListener('click', () => { $('pickSearch').value = ''; renderPick(); dlg.showModal(); $('pickSearch').focus(); });
$('pickSearch').addEventListener('input', renderPick);
$('pickPlaced').addEventListener('change', renderPick);
$('pickCancel').addEventListener('click', () => dlg.close());
$('pickGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-tile]'); if (!b) return;
  const id = b.dataset.tile;
  data[id] = { title: tileName(id), text: '' };
  dlg.close(); saveDraft(); select(id);
  setStatus('已新增「' + tileName(id) + '」：寫好標題和內文後按「💾 存到專案」');
  const t = $('fText'); if (t) t.focus();
});

// ---- 預覽：遊戲畫面（iframe）----
const frame = $('game'), stageWrap = $('stageWrap');
const GAME_W = 1300, GAME_H = 820;   // iframe 用固定大小（遊戲畫面原本的樣子），再縮放到放得下
function fitFrame() {
  const s = Math.min(1, stageWrap.clientWidth / GAME_W);
  frame.style.width = GAME_W + 'px'; frame.style.height = GAME_H + 'px'; frame.style.transform = 'scale(' + s + ')';
  stageWrap.style.height = Math.round(GAME_H * s) + 'px';
}
window.addEventListener('resize', fitFrame); fitFrame();
// 跟遊戲畫面溝通一律用訊息（postMessage）：直接雙擊 HTML 打開時，瀏覽器不准這邊直接碰 iframe 裡面
const toGame = m => { try { frame.contentWindow.postMessage(Object.assign({ src: 'inspectedit-editor' }, m), '*'); } catch (_) {} };
let gameReady = false, pvTimer = 0;
function preview() {
  clearTimeout(pvTimer);
  if (!gameReady) return;
  const e = selId && data[selId];
  if (!e) { toGame({ type: 'close' }); return; }
  toGame({ type: 'show', cfg: copy(e), image: tileFile(selId), id: selId, line: lastLine });   // id：大圖要當場畫的物件（例如餐廳菜單，js/posters.js 的 POSTER_LIVE_ART）預覽也看得到
}
const previewSoon = () => { clearTimeout(pvTimer); pvTimer = setTimeout(preview, 450); };   // 打字停下來一下才更新，不會一直閃
setInterval(() => { if (!gameReady) toGame({ type: 'ping' }); }, 700);   // 每 0.7 秒問一次「好了沒」
frame.addEventListener('load', () => { gameReady = false; toGame({ type: 'ping' }); });
window.addEventListener('message', e => {
  const m = e.data; if (!m || m.src !== 'inspectedit-game' || e.source !== frame.contentWindow) return;
  if (m.type === 'ready') { if (!gameReady) { gameReady = true; toGame({ type: 'setup' }); } }
  else if (m.type === 'places') {
    places = m.places || {}; $('pvLoading').hidden = true;
    mapNames = {}; for (const x of m.maps || []) mapNames[x.id] = x.name;
    renderList(); renderEditor(); setTimeout(preview, 300);
  }
});
$('pvReplay').addEventListener('click', () => { lastLine = 0; preview(); });
$('pvClose').addEventListener('click', () => toGame({ type: 'close' }));

// ---- 下面的按鈕 ----
$('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportSource()], { type: 'text/javascript' }));
  a.download = 'posters.js'; a.click(); URL.revokeObjectURL(a.href);
  setStatus('已下載 posters.js：放進遊戲資料夾的 data/（取代原本的檔案），再重新整理遊戲。');
});
$('showExport').addEventListener('click', () => { const o = $('exportOut'); o.hidden = !o.hidden; if (!o.hidden) o.value = exportSource(); });
$('reset').addEventListener('click', () => {
  if (changedCount() && !confirm('丟掉這台瀏覽器裡還沒存到專案的修改，改回專案檔的文案？')) return;
  data = fromFile();
  try { localStorage.removeItem(INSPECT_DRAFT_KEY); } catch (_) {}
  if (typeof DraftSync !== 'undefined') DraftSync.forget(INSPECT_DRAFT_KEY);
  if (!data[selId]) selId = Object.keys(data)[0] || null;
  renderAll(); preview(); setStatus('已改回專案檔的文案');
});

renderAll();
if (typeof ProjectSave !== 'undefined')
  ProjectSave.attach({ after: ['download'], files: [{ path: INSPECT_FILE_PATH, label: '查看文案', text: () => exportSource() }],
    status: (m, e) => { setStatus(m, e); if (!e && /^已存到專案/.test(m)) { fileData = copy(data); renderAll(); } } });   // 存好了：專案檔＝目前的文案，「不一樣」的標示歸零
