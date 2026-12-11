/* ===== 🎬 劇情編輯器（劇情編輯器.html）=====
   資料存在 data/story-scenes.js（STORY_SCENES），遊戲的播放器在 js/story-scene.js。
   ・最上面：預覽、下載、💾 存到專案。
   ・版面跟劇情編輯器（改）一樣分三欄，整頁高度固定、各區自己捲動：
   ・左邊：「放到地圖上」的按鈕（人物、怪物、鏡頭與地點、燈光，每區可收起來）、檢查（找不到的人、站在牆裡…）。
   ・中間：劇情地圖預覽窗。點一下選取、按住拖曳移動；選到某一頁對話時，畫出那一頁的走位目標與鏡頭。
   ・右邊：最上面選劇情、改劇情 ID（⚙ 設定裡改標題、副標題、複製、刪除）；中間是場上的人與鏡頭清單；
     下面分頁：每一頁的台詞與演出（新增用「＋ 加演出」）、選取物件的屬性、說話者頭像、劇情設定；最下面 💾 存到專案。
   ・編輯自動存在瀏覽器（tudrc_story_scenes_v1），跟專案檔三方合併（js/draft-sync.js）；
     「▶ 預覽」開遊戲並使用草稿；「💾 存到專案」寫進 data/story-scenes.js。
*/
const STORY_STORE = 'tudrc_story_scenes_v1';   // 遊戲預覽（&storyDraft=1）也讀這個
const C = 40;                                   // 一格幾像素（跟遊戲一樣）
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const r1 = v => Math.round(v * 10) / 10;
function status(msg, err = false) { const el = $('status'); el.textContent = msg; el.classList.toggle('error', !!err); }
// 建 DOM 的小工具：h('button', { class: 'small', onclick: fn }, '文字')
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = !!v;
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
  return e;
}

// ---- 選項 ----
const DIRS = [['left', '朝左'], ['right', '朝右'], ['front', '正面'], ['back', '背面']];
const dirName = d => (DIRS.find(x => x[0] === d) || [d, d])[1];
const storyMaps = typeof STORY_MAPS !== 'undefined' ? STORY_MAPS : [];
const monsterTypes = (typeof MONSTERS_DEFAULT !== 'undefined' ? MONSTERS_DEFAULT : []).map(m => [m.id, m.name || m.id]);
const monsterSpec = id => (typeof MONSTERS_DEFAULT !== 'undefined' ? MONSTERS_DEFAULT : []).find(m => m.id === id);
// 角色圖資料夾：角色資料頁的人（戰鬥服 _B、便服 _A）＋路人（mob_A 嚮導、mob_B 哨兵、mobbab_C 帽子壓很低的哨兵＝熱可可事件的可疑的哨兵）
const SPRITES = [...new Set([...Object.values(typeof CHARACTERS !== 'undefined' ? CHARACTERS : {}).flatMap(c => c.sprite ? [c.sprite, c.sprite.replace(/_[A-Z]$/, '_A')] : []), 'mob_A', 'mob_B', 'mobbab_C',
  'avaren_small', 'avarensmall_C', 'eldrinmoonlake_A', 'avarenmoonlake_A'])].sort();   // 劇情專用的角色圖：小時候的阿瓦倫（avarensmall_C＝夢裡的）、長頭髮的艾德林（月湖・前世）、長大的阿瓦倫（avarenmoonlake_A＝夢裡的，月湖・前世）
document.body.append(h('datalist', { id: 'spriteList' }, SPRITES.map(s => h('option', { value: s }))));
// 每頁的音效：js/sfx.js 的音效名字（音效編輯器裡看得到全部）；選單先列劇情常用的
const STORY_SFX = [['storyDoor', '自動門開關'], ['glassDoorSensor', '感應玻璃門開關'], ['mrtGate', '刷卡（嗶）'], ['door', '關門'], ['storyDoorSlam', '用力關門（關門＋敲打）'], ['backroomDoor', '後室開門'], ['elevator', '電梯'], ['ironGateSlide', '鐵門滑動'], ['stairsDown', '腳步聲（樓梯）'],
  ['soothe', '疏導'], ['itemPickup', '撿東西'], ['knock2', '敲打'], ['glassBreak3', '玻璃破掉'], ['phoneBuzz', '手機震動（來電）'], ['phonePickup', '接起／掛掉電話'], ['storyBeep', '監測器嗶嗶響'], ['storyEdit', '修改紀錄（存檔電子音）'], ['midBoom', '中爆炸'], ['storyPunch', '出拳'], ['storySandbagBreak', '沙包破掉'], ['storyPartyPopper', '拉炮'], ['storyPartyHorn', '生日吹笛'], ['glassKnock', '敲玻璃門'],
  ['kitchenLid', '廚房：蓋鍋子'], ['kitchenDone', '廚房：湯煮好了'], ['kitchenPickup', '廚房：拿起／放下東西'], ['kitchenEat', '廚房：喝湯、吃東西']];
document.body.append(h('datalist', { id: 'sfxList' }, STORY_SFX.map(([v, t]) => h('option', { value: v }, t))));
function testSfx(name, gain) {   // 編輯器沒有載入音效引擎：照 js/sfx.js 的檔名直接播
  const file = (typeof SFX !== 'undefined' && SFX.defaultFiles?.()[name]) || { storyDoor: '環境/門與機關/電梯.mp3', door: '環境/門與機關/關門.mp3', backroomDoor: '環境/門與機關/後室開門.mp3', elevator: '環境/門與機關/電梯.mp3', ironGateSlide: '環境/門與機關/鐵門滑動.mp3', stairsDown: '環境/腳步/footsteps03 (mp3cut.net).mp3',
    kitchenStove: '環境/廚房/火爐.mp3', kitchenBoil: '環境/廚房/沸騰.mp3', kitchenLid: '環境/廚房/蓋鍋子.mp3', kitchenDone: '環境/廚房/煮好.mp3', kitchenPickup: '環境/廚房/拿東西.mp3', kitchenEat: '環境/廚房/吃東西.mp3' }[name];   // 廚房音效（js/sfx.js 同一份檔名）
  if (typeof file !== 'string') { status('這個音效只能在遊戲預覽裡聽：' + name, true); return; }
  const a = new Audio('Sound effects/' + file); a.volume = Math.min(1, .5 * (Number(gain) > 0 ? Number(gain) : 1)); a.play().catch(() => status('播放失敗：' + file, true));
}
// ---- 每頁換音樂：music/ 資料夾裡的音樂清單（含子資料夾，例如 基地音樂/），讓「音樂」那列直接用選的，不用自己打檔名 ----
// 清單是向編輯器小幫手（tools/editor-server.py）要資料夾列表算出來的，新放進 music/ 的音樂重新整理編輯器就會出現
let BGM_FILES = null;   // null＝還在讀（或沒有用小幫手開，讀不到）
async function listMusic(dir, depth) {
  const html = await (await fetch(encodeURI(dir), { cache: 'no-store' })).text();
  const out = [];
  for (const a of new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a[href]')) {
    const name = decodeURIComponent(a.getAttribute('href') || '');
    if (!name || name.startsWith('/') || name.startsWith('?') || name.startsWith('..')) continue;
    if (name.endsWith('/')) { if (depth < 2) out.push(...await listMusic(dir + name, depth + 1)); }
    else if (/\.(mp3|ogg|wav|m4a)$/i.test(name)) out.push(dir + name);
  }
  return out;
}
listMusic('music/', 0).then(list => { BGM_FILES = list; if (typeof renderBeats === 'function' && data) { renderBeats(); renderScenes(); } }).catch(() => {});   // 讀到清單：每頁的音樂選單、劇情設定的選歌都重畫
let pageBgmTest = null;   // 「▶ 試聽」正在播的音樂（再按一次停掉）
function testPageBgm(src) {
  if (pageBgmTest) { pageBgmTest.pause(); const same = pageBgmTest.dataset.src === src; pageBgmTest = null; if (same) { status('停止試聽'); return; } }
  if (!src || src === 'music/') { status('先選一首音樂', true); return; }
  const a = pageBgmTest = new Audio(src); a.dataset.src = src; a.volume = .4;
  a.play().then(() => status('試聽中：' + src + '（再按一次停止）')).catch(() => { pageBgmTest = null; status('播不出來，找不到這個檔案：' + src, true); });
}
const faceSrc = sprite => sprite ? 'images/character/' + sprite + '/' + sprite.replace('_', '') + '_0000_Front.png' : '';

// ---- 資料 ----
let data = null, sceneId = null, sel = null, beatSel = 0, pick = null, tab = 'beats';
function loadData(useFile) {
  let d = null;
  if (!useFile) try { d = DraftSync.load(STORY_STORE, typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {}, { label: '劇情' }); } catch (_) {}
  data = d && typeof d === 'object' ? d : clone(typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {});
  for (const s of Object.values(data)) normalize(s);
  if (!data[sceneId]) sceneId = Object.keys(data)[0] || null;
}
function normalize(s) {   // 缺的欄位補成空的，編輯器才不用到處判斷
  for (const k of ['actors', 'wounded', 'monsters', 'shooters', 'medics', 'beats', 'lights']) if (!Array.isArray(s[k])) s[k] = [];
  for (const k of ['cameras', 'points', 'portraits']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  for (const m of s.medics) if (!Array.isArray(m.route)) m.route = [];
}
let saveTimer = null;
function saveDraft() { try { localStorage.setItem(STORY_STORE, JSON.stringify(data)); status('已自動儲存到這台瀏覽器。'); } catch (e) { status('暫存失敗：' + e.message, true); } }
function commit(rerender = true) { clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 250); drawSoon(); if (rerender) renderPanels(); else renderChecks(); }
const scene = () => data[sceneId];
const curMap = () => storyMaps.find(m => m.id === scene()?.map) || null;
const actorName = id => { const a = scene().actors.find(x => x.id === id); return a ? (a.name || a.id) : id; };

// ---- 匯出：key 都加引號；短的物件、陣列擠成一行，長的展開 ----
function inline(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(inline).join(', ') + ']';
  const e = Object.entries(v).filter(([, x]) => x !== undefined);
  return e.length ? '{ ' + e.map(([k, x]) => JSON.stringify(k) + ': ' + inline(x)).join(', ') + ' }' : '{}';
}
function fmt(v, ind = '') {
  const one = inline(v);
  if (v === null || typeof v !== 'object' || one.length + ind.length <= 150) return one;
  const ni = ind + '  ';
  if (Array.isArray(v)) return '[\n' + v.map(x => ni + fmt(x, ni)).join(',\n') + '\n' + ind + ']';
  return '{\n' + Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => ni + JSON.stringify(k) + ': ' + fmt(x, ni)).join(',\n') + '\n' + ind + '}';
}
function storyExportText() {
  const out = {};
  for (const [id, s] of Object.entries(data)) {   // 空的分類不寫進檔案
    const o = {};
    for (const [k, v] of Object.entries(s)) if (!(Array.isArray(v) && !v.length) && !(v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) o[k] = v;
    out[id] = o;
  }
  return '/* 劇情資料：由「🎬 劇情編輯器」編輯；地圖編輯器重新匯出不會覆蓋這裡。\n' +
    '   每段劇情用 id 當名字，map＝在哪張劇情地圖演出。座標一律是格子（欄, 列，可填小數）。 */\n' +
    'const STORY_SCENES = ' + fmt(out) + ';\n';
}

// ---- 地圖畫面 ----
const tileMap = new Map((typeof SHARED_TILES !== 'undefined' ? SHARED_TILES : []).map(t => [t.id, t]));
const imgCache = {};
function image(src) {
  if (!src) return null;
  let rec = imgCache[src];
  if (!rec) { const img = new Image(); rec = imgCache[src] = { img, ok: false }; img.onload = () => { rec.ok = true; drawSoon(); }; img.src = src; }
  return rec.ok ? rec.img : null;
}
const LAYER_ORDER = ['floor', 'ground', 'ground2', 'ground3', 'object', 'object2', 'object3', 'object4', 'overlay', 'top'];
const cv = $('map'), ctx = cv.getContext('2d');
let zoom = .7, drawPending = false, handles = [], drag = null;
function drawSoon() { if (drawPending) return; drawPending = true; requestAnimationFrame(() => { drawPending = false; drawMap(); }); }
function drawImg(img, x, y, w, hh, fx, fy, rot) {
  if (!fx && !fy && !rot) { ctx.drawImage(img, x, y, w, hh); return; }
  ctx.save(); ctx.translate(x + w / 2, y + hh / 2); if (rot) ctx.rotate(rot * Math.PI / 2); ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
  const iw = rot % 2 ? hh : w, ih = rot % 2 ? w : hh; ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih); ctx.restore();
}
// 床位／座位：地圖上的床圖章，和椅子編輯器設定過坐姿的椅子（遊戲用 bed: [欄, 列] 找這張床或椅子）
const seatCfg = id => { const c = typeof CHAIRS_DEFAULT !== 'undefined' && CHAIRS_DEFAULT[id]; return c && c.enabled && c.seat ? c : null; };
const bedStamps = m => (m?.stamps || []).filter(s => /bed/i.test(s.id) || seatCfg(s.id));
const seatName = s => (/bed|床/i.test(s.id) ? '床' : (tileMap.get(s.id)?.name || '椅子')) + ' (' + s.c + ', ' + s.r + ')';
function bedCenter(m, bed) {
  const s = bedStamps(m).find(b => b.c === bed[0] && b.r === bed[1]); if (!s) return null;
  const t = tileMap.get(s.id) || {}, rot = ((Number(s.rot) || 0) % 4 + 4) % 4, cfg = seatCfg(s.id);
  const w = rot % 2 ? (t.h || 1) : (t.w || 1), hh = rot % 2 ? (t.w || 1) : (t.h || 1);
  if (cfg && !rot) {   // 椅子：用椅子編輯器設定的坐下位置（跟遊戲一樣，左右／上下翻轉也照算）
    const x = s.fx ? w * C - cfg.seat.x : cfg.seat.x, y = s.fy ? hh * C - cfg.seat.y : cfg.seat.y;
    return [s.c + (x + (s.ox || 0)) / C, s.r + (y + (s.oy || 0)) / C];
  }
  return [s.c + w / 2 + (s.ox || 0) / C, s.r + hh / 2 + (s.oy || 0) / C];
}
// 遊戲畫面看得到幾格（跟 js/maploader.js 的 VIEW_SCALE 算法一樣）
function viewCells(m, zoom) {
  if (zoom > 0) return [1280 / (C * zoom), 720 / (C * zoom)];   // 劇情的 zoom 或鏡頭自己的縮放（第三個數字）
  const fw = 1280 / (m.cols * C), fh = 720 / (m.rows * C);
  let sc = Math.max(1, Math.min(fw, fh));
  if (fw < 1 && fh > 1) sc = fh;
  if (fw < 1 || fh < 1) sc *= 1.5; else sc = Math.max(sc, 1.5);
  return [1280 / (C * sc), 720 / (C * sc)];
}
function camRect(m, p) {   // 鏡頭中心 → 實際拍到的範圍（貼地圖邊時會被擋住，跟遊戲一樣）
  const [vw, vh] = viewCells(m, Number(p[2]) || Number(scene()?.zoom) || 0);
  const x = m.cols <= vw ? (m.cols - vw) / 2 : Math.max(0, Math.min(m.cols - vw, p[0] - vw / 2));
  const y = m.rows <= vh ? (m.rows - vh) / 2 : Math.max(0, Math.min(m.rows - vh, p[1] - vh * .42));
  return [x, y, vw, vh];
}
const isSolid = (m, p) => (m.solid || []).includes(Math.floor(p[0]) + ',' + Math.floor(p[1]));
const selKey = () => sel && sel.key;
function handle(key, p, r, move, info) { handles.push({ key, x: p[0] * C, y: p[1] * C, r, move, info }); }
function label(text, x, y, color) {
  ctx.font = 'bold 12px system-ui, "Microsoft JhengHei"'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function figure(src, p, color, key, text, dim = false) {   // 角色：正面圖＋腳底圓點＋名字
  const x = p[0] * C, y = p[1] * C, img = image(src), on = selKey() === key;
  ctx.globalAlpha = dim ? .45 : 1;
  if (img) ctx.drawImage(img, x - 26, y - 46, 52, 52);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color; ctx.strokeStyle = on ? '#ffd479' : '#000'; ctx.lineWidth = on ? 3 : 1.5;
  ctx.beginPath(); ctx.arc(x, y, on ? 7 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (text) label(text, x, y - 48, on ? '#ffd479' : '#fff');
}
// 走位路線：跟遊戲用同一套找路（js/story-route.js），遇到牆、椅子會繞過去，地圖上畫的就是遊戲裡真的會走的路
const GAME_CELL = 40;   // 遊戲一格幾像素（js/config.js 的 CELL）
let routeWallCache = null;
function routeWalls(m) {
  const elevator = id => typeof ELEVATORS_DEFAULT !== 'undefined' && String(tileMap.get(id)?.file || '').replace(/\\/g, '/').endsWith('/應變中心/elevator.png') ? ELEVATORS_DEFAULT[id] : null;   // 跟遊戲一樣只認電梯圖
  if (routeWallCache?.m !== m) routeWallCache = { m, set: StoryRoute.mapWalls(m, id => { const t = tileMap.get(id) || {}; return [t.w || 1, t.h || 1]; }, seatCfg, GAME_CELL, elevator) };
  return routeWallCache.set;
}
function routePoints(m, a, b) {   // a、b、回傳的點都是「格」為單位
  const walls = routeWalls(m), G = GAME_CELL;
  const open = (c, r) => c >= 0 && c < (m.cols || 0) && r >= 0 && r < (m.rows || 0) && !walls.has(c + ',' + r);
  const cellAt = (x, y) => [Math.floor(x / G), Math.floor(y / G)];
  return StoryRoute.find(a[0] * G, a[1] * G, b[0] * G, b[1] * G, open, cellAt, G).map(p => [p[0] / G, p[1] / G]);
}
function routeArrow(m, a, b, color, straight) {   // 一段走位：中間轉彎的地方畫虛線，最後一段畫箭頭；straight＝直直走（不繞路）
  const pts = [a, ...(straight ? [b] : routePoints(m, a, b))];
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
  for (let i = 1; i < pts.length - 1; i++) { ctx.beginPath(); ctx.moveTo(pts[i - 1][0] * C, pts[i - 1][1] * C); ctx.lineTo(pts[i][0] * C, pts[i][1] * C); ctx.stroke(); }
  ctx.restore();
  const p = pts[pts.length - 2], q = pts[pts.length - 1];
  arrow(p[0] * C, p[1] * C, q[0] * C, q[1] * C, color, true);
}
function arrow(x1, y1, x2, y2, color, dash) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5; if (dash) ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - .45) * 11, y2 - Math.sin(a - .45) * 11); ctx.lineTo(x2 - Math.cos(a + .45) * 11, y2 - Math.sin(a + .45) * 11); ctx.fill(); ctx.restore();
}
const dirVec = d => ({ left: [-1, 0], right: [1, 0], front: [0, 1], back: [0, -1] })[d] || [0, 1];
function drawMap() {
  const m = curMap(), s = scene();
  handles = [];
  if (!m || !s) { cv.width = 400; cv.height = 200; ctx.fillStyle = '#0b1016'; ctx.fillRect(0, 0, 400, 200); $('mapTitle').textContent = s ? '找不到地圖：' + s.map : '沒有劇情'; return; }
  const W = m.cols * C, H = m.rows * C;
  cv.width = W; cv.height = H; cv.style.width = Math.round(W * zoom) + 'px'; cv.style.height = Math.round(H * zoom) + 'px';
  $('zoomText').textContent = Math.round(zoom * 100) + '%'; $('mapTitle').textContent = m.name || m.id;
  ctx.fillStyle = '#0b1016'; ctx.fillRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
  const order = Array.isArray(m.layerOrder) && m.layerOrder.length ? m.layerOrder.map(l => l.id) : LAYER_ORDER;
  for (const lid of order) {
    for (const [k, id] of Object.entries((m.layers || {})[lid] || {})) { const t = tileMap.get(id), img = image(t?.file); if (!img) continue; const [c, r] = k.split(',').map(Number); ctx.drawImage(img, c * C, r * C, C, C); }
    for (const st of m.stamps || []) {
      if ((st.layer || 'top') !== lid) continue;
      const t = tileMap.get(st.id), img = image(t?.file); if (!t) continue;
      const rot = ((Number(st.rot) || 0) % 4 + 4) % 4, w = (rot % 2 ? (t.h || 1) : (t.w || 1)) * C, hh = (rot % 2 ? (t.w || 1) : (t.h || 1)) * C;
      if (img) withStampTransform(ctx, st, st.c * C + (st.ox || 0), st.r * C + (st.oy || 0), w, hh, () => drawImg(img, st.c * C + (st.ox || 0), st.r * C + (st.oy || 0), w, hh, st.fx, st.fy, rot));
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H);   // 壓暗一點，標記比較清楚
  if ($('showSolid').checked) {
    ctx.fillStyle = 'rgba(200,50,50,.22)'; ctx.strokeStyle = 'rgba(255,90,90,.45)'; ctx.lineWidth = 1;
    for (const k of m.solid || []) { const [c, r] = k.split(',').map(Number); ctx.fillRect(c * C, r * C, C, C); ctx.strokeRect(c * C + 1.5, r * C + 1.5, C - 3, C - 3); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let c = 1; c < m.cols; c++) { ctx.moveTo(c * C + .5, 0); ctx.lineTo(c * C + .5, H); }
  for (let r = 1; r < m.rows; r++) { ctx.moveTo(0, r * C + .5); ctx.lineTo(W, r * C + .5); }
  ctx.stroke();
  const beat = s.beats[beatSel];
  // 鏡頭：細框＝全部、粗黃框＝目前這頁的鏡頭
  for (const [name, p] of Object.entries(s.cameras)) {
    const key = 'camera:' + name, cur = beat && beatCamera(beatSel) === name;
    if (!$('showCams').checked && !cur && selKey() !== key) continue;
    const [x, y, w, hh] = camRect(m, p), on = selKey() === key;
    ctx.save(); ctx.strokeStyle = cur ? '#ffd479' : on ? '#fff' : 'rgba(143,211,255,.55)'; ctx.lineWidth = cur || on ? 3 : 1.5; if (!cur && !on) ctx.setLineDash([8, 6]);
    ctx.strokeRect(x * C + 2, y * C + 2, w * C - 4, hh * C - 4); ctx.restore();
    ctx.fillStyle = cur ? '#ffd479' : '#8fd3ff'; ctx.beginPath(); ctx.arc(p[0] * C, p[1] * C, 6, 0, Math.PI * 2); ctx.fill();
    label('🎥 ' + name, p[0] * C, p[1] * C - 10, cur ? '#ffd479' : '#8fd3ff');
    handle(key, p, 12, q => { s.cameras[name] = [...q, ...s.cameras[name].slice(2)]; });   // 拖曳只改位置，縮放保留
  }
  // 地點（轉頭看的目標）
  for (const [name, p] of Object.entries(s.points)) {
    const key = 'point:' + name, on = selKey() === key;
    ctx.fillStyle = '#ffe36e'; ctx.strokeStyle = on ? '#fff' : '#000'; ctx.lineWidth = 2;
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 : 9; ctx.lineTo(p[0] * C + Math.cos(a) * rr, p[1] * C + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
    label('📍 ' + name, p[0] * C, p[1] * C - 12, '#ffe36e');
    handle(key, p, 12, q => { s.points[name] = q; });
  }
  // 嚮導路線
  s.medics.forEach((md, i) => {
    const pts = md.route.map(st => st.at); if (!pts.length) return;
    ctx.save(); ctx.strokeStyle = 'rgba(110,230,150,.75)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0] * C, p[1] * C) : ctx.moveTo(p[0] * C, p[1] * C)); if (pts.length > 2) ctx.closePath(); ctx.stroke(); ctx.restore();
    md.route.forEach((st, j) => {
      const key = 'medic:' + i + ':' + j, on = selKey() === key || selKey() === 'medic:' + i;
      if (j === 0) figure(faceSrc('mob_A'), st.at, '#6ee696', key, '嚮導' + (i + 1));
      ctx.fillStyle = st.heal ? '#6ee696' : '#2f6b45'; ctx.strokeStyle = on ? '#ffd479' : '#000'; ctx.lineWidth = on ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(st.at[0] * C, st.at[1] * C, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(String(j + 1), st.at[0] * C, st.at[1] * C + 3.5);
      handle(key, st.at, 11, q => { st.at = q; });
    });
  });
  // 湖面閃爍（shimmer）：淡藍色橢圓＝會一閃一閃的範圍；左上角拖曳整塊、右下角改大小
  (s.shimmer || []).forEach((sh, i) => {
    if (!Array.isArray(sh.at)) return;
    const [x, y, w, hh] = sh.at;
    ctx.save(); ctx.strokeStyle = sh.color || '#a8dcff'; ctx.fillStyle = 'rgba(168,220,255,.12)'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.ellipse((x + w / 2) * C, (y + hh / 2) * C, w / 2 * C, hh / 2 * C, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    label('✨ 閃爍' + (i + 1), (x + w / 2) * C, (y + hh / 2) * C, '#cfeaff');
    handle('shim:' + i, [x, y], 12, q => { sh.at = [q[0], q[1], w, hh]; });
    handle('shimsize:' + i, [x + w, y + hh], 12, q => { sh.at = [x, y, r1(Math.max(.5, q[0] - x)), r1(Math.max(.5, q[1] - y))]; });
    for (const [px, py] of [[x, y], [x + w, y + hh]]) { ctx.fillStyle = '#cfeaff'; ctx.fillRect(px * C - 5, py * C - 5, 10, 10); }
  });
  // 劇情自己加的燈（lights: [欄, 列, 半徑格數]）：黃色圈＝照亮的範圍
  s.lights.forEach((lt, i) => {
    const key = 'light:' + i, on = selKey() === key, x = lt[0] * C, y = lt[1] * C;
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = lt[3] || (on ? '#ffd479' : 'rgba(255,228,120,.55)'); ctx.globalAlpha = lt[3] && !on ? .7 : 1; ctx.lineWidth = on ? 2.5 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, (lt[2] || 4) * C, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    label('💡 燈' + (i + 1), x, y + 4, on ? '#ffd479' : '#ffe9a0');
    handle(key, lt, 12, q => { s.lights[i] = [q[0], q[1], lt[2] || 4, ...lt.slice(3)]; });
  });
  // 生命體與哨兵
  s.monsters.forEach((mo, i) => {
    const key = 'monster:' + i, spec = monsterSpec(mo.type || 'lifeform'), img = image(spec?.sprite), on = selKey() === key, x = mo.at[0] * C, y = mo.at[1] * C;
    if (img) { const w = (spec.width || 42) * .8, hh = (spec.height || 33) * .8; ctx.save(); ctx.globalAlpha = .9; if (mo.face === 'right') { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); } ctx.drawImage(img, x - w / 2, y + 10 - hh, w, hh); ctx.restore(); }
    ctx.fillStyle = '#ff5b5b'; ctx.strokeStyle = on ? '#ffd479' : '#000'; ctx.lineWidth = on ? 3 : 1.5; ctx.fillRect(x - 6, y - 6, 12, 12); ctx.strokeRect(x - 6, y - 6, 12, 12);
    const d = dirVec(mo.face); arrow(x, y, x + d[0] * 30, y + d[1] * 30, '#ff8a8a');
    label('👾 ' + (mo.id || '生命體'), x, y + 22, on ? '#ffd479' : '#ff9d9d');
    handle(key, mo.at, 14, q => { mo.at = q; });
  });
  s.shooters.forEach((sh, i) => {
    const key = 'shooter:' + i, target = s.monsters.find(mo => mo.id === sh.shoot);
    if (target) { ctx.save(); ctx.strokeStyle = 'rgba(255,231,154,.35)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sh.at[0] * C, sh.at[1] * C - 8); ctx.lineTo(target.at[0] * C, target.at[1] * C - 30); ctx.stroke(); ctx.restore(); }
    figure('images/character/mob_B/mobB_' + (sh.dir === 'right' ? '0006_right-side_gun' : '0003_Leftside_gun') + '.png', sh.at, '#66c8ff', key, '哨兵' + (i + 1));
    handle(key, sh.at, 12, q => { sh.at = q; });
  });
  // 傷員與主要角色（躺床的畫在床上，拖曳時換到最近的床）
  const beds = bedStamps(m);
  const nearestBed = q => { let best = null, bd = Infinity; for (const b of beds) { const c = bedCenter(m, [b.c, b.r]), d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < bd) { bd = d; best = [b.c, b.r]; } } return best; };
  s.wounded.forEach((w, i) => {
    const p = bedCenter(m, w.bed || []); if (!p) return;
    figure('images/character/mob_B/mobB_0012_wounded.png', p, '#c0c0c0', 'wounded:' + i, '傷員' + (i + 1));
    handle('wounded:' + i, p, 14, q => { const b = nearestBed(q); if (b) w.bed = b; });
  });
  s.actors.forEach((a, i) => {
    const key = 'actor:' + i, p = a.bed ? bedCenter(m, a.bed) : a.at; if (!p) return;
    figure(a.image || faceSrc(a.sprite), p, '#ffb38a', key, (a.name || a.id) + (a.hidden ? '（先隱藏）' : ''), !!a.hidden);
    if (!a.bed && a.dir) { const d = dirVec(a.dir); arrow(p[0] * C, p[1] * C, p[0] * C + d[0] * 24, p[1] * C + d[1] * 24, '#ffb38a'); }
    handle(key, p, 14, q => { if (a.bed) { const b = nearestBed(q); if (b) a.bed = b; } else a.at = q; });
  });
  // 目前這一頁：走位目標（紫色箭頭，起點是上一個已知位置）
  // 離場（走過去後淡出，橘色）、瞬移（黑幕轉場時直接換位置，青色、不畫箭頭）
  if (beat) for (const [kind, color, text] of [['move', '#c39bff', '走到這'], ['exit', '#ffab5e', '走到這後消失'], ['place', '#5fe0d0', '瞬移到這']]) for (const [id, q] of Object.entries(beat[kind] || {})) {
    // 同一頁先瞬移再走位：遊戲裡是從瞬移後的位置開始走
    const from = (kind !== 'place' && beat.place?.[id]) || actorPosBefore(beatSel, id), key = kind + ':' + beatSel + ':' + id;
    // 經過點（只有走位、離場有）：起點 → 經過點 1 → 經過點 2 → … → 終點，一段一段畫箭頭
    const via = kind !== 'place' && Array.isArray(beat.via?.[id]) ? beat.via[id] : [];
    let last = from;
    via.forEach((v, k) => {
      if (last) routeArrow(m, last, v, color, beat.straight?.[id]);
      const vk = 'via:' + beatSel + ':' + id + ':' + k;
      ctx.fillStyle = '#10151c'; ctx.strokeStyle = selKey() === vk ? '#ffd479' : color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(v[0] * C, v[1] * C, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(String(k + 1), v[0] * C, v[1] * C + .5); ctx.textBaseline = 'alphabetic';
      handle(vk, v, 12, p => { via[k] = p; });
      last = v;
    });
    if (last && kind !== 'place') routeArrow(m, last, q, color, beat.straight?.[id]);
    ctx.fillStyle = color; ctx.strokeStyle = selKey() === key ? '#ffd479' : '#000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(q[0] * C, q[1] * C, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    label('第' + (beatSel + 1) + '頁：' + actorName(id) + text, q[0] * C, q[1] * C - 12, color);
    handle(key, q, 12, p => { beat[kind][id] = p; });
  }
  if (beat?.play) {   // 自由行動：濃霧範圍（灰框）、出口（綠點）、能開的門（黃點），都可以拖
    const P = beat.play;
    for (const [key, name, arrowText] of PLAY_FOGS) {
      const f = P[key]; if (!f) continue;
      ctx.save(); ctx.fillStyle = 'rgba(184,196,208,.22)'; ctx.strokeStyle = '#b8c4d0'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
      ctx.fillRect(f[0] * C, f[1] * C, f[2] * C, f[3] * C); ctx.strokeRect(f[0] * C, f[1] * C, f[2] * C, f[3] * C); ctx.restore();
      label('🌫️ ' + name + ' ' + arrowText, (f[0] + f[2] / 2) * C, f[1] * C + 16, '#dfe7ef');
      handle('fog:' + beatSel + ':' + key, [f[0], f[1]], 12, q => { P[key] = [q[0], q[1], f[2], f[3]]; });   // 左上角：拖曳整個框
      handle('fogsize:' + beatSel + ':' + key, [f[0] + f[2], f[1] + f[3]], 12, q => { P[key] = [f[0], f[1], r1(Math.max(.5, q[0] - f[0])), r1(Math.max(.5, q[1] - f[1]))]; });   // 右下角：改大小
      for (const [x, y] of [[f[0], f[1]], [f[0] + f[2], f[1] + f[3]]]) { ctx.fillStyle = '#dfe7ef'; ctx.fillRect(x * C - 5, y * C - 5, 10, 10); }
    }
    (P.opens || []).forEach((q, n) => {
      ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0] * C, q[1] * C, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      label('🔓 能開的門' + (n + 1), q[0] * C, q[1] * C - 11, '#ffd27a');
    });
    (P.roamers || []).forEach((r, n) => {   // 來回走的遊蕩怪物（有設位置的）：起點（紅）→ 來回到（淡紅），中間虛線，兩點都能拖
      if (!Array.isArray(r.at)) return;   // 散在整張地圖閒晃的（只有數量）：地圖上不畫
      const name = (r.type === 'lifeform' ? '生命體' : '史萊姆') + (n + 1), to = r.to || r.at;
      ctx.save(); ctx.strokeStyle = '#ff7b7b'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(r.at[0] * C, r.at[1] * C); ctx.lineTo(to[0] * C, to[1] * C); ctx.stroke(); ctx.restore();
      for (const [q, k, t] of [[r.at, 'at', ''], [to, 'to', '（來回到）']]) {
        ctx.fillStyle = k === 'at' ? '#ff5b5b' : '#ffaaaa'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0] * C, q[1] * C, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        label('👾 ' + name + t, q[0] * C, q[1] * C - 11, '#ff9b9b');
        handle('roam:' + beatSel + ':' + n + ':' + k, q, 11, v => { r[k] = v; });
      }
    });
    (P.spots || []).forEach((sp, n) => {   // 走到就觸發：青色圈＝走進這個範圍就觸發；有鏡頭聚焦的話，虛線連到要看的地方（👁）
      if (!Array.isArray(sp.at)) return;
      const r = (Number(sp.r) > 0 ? Number(sp.r) : PLAY_SPOT.r) * C;
      ctx.save(); ctx.strokeStyle = '#6fe3e3'; ctx.fillStyle = 'rgba(111,227,227,.12)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(sp.at[0] * C, sp.at[1] * C, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (Array.isArray(sp.look)) { ctx.beginPath(); ctx.moveTo(sp.at[0] * C, sp.at[1] * C); ctx.lineTo(sp.look[0] * C, sp.look[1] * C); ctx.stroke(); }
      ctx.restore();
      label('💬 走到就觸發' + (n + 1), sp.at[0] * C, sp.at[1] * C - 10, '#9ff0f0');
      handle('spot:' + beatSel + ':' + n, sp.at, 11, q => { sp.at = q; });
      if (Array.isArray(sp.look)) {
        ctx.fillStyle = '#6fe3e3'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sp.look[0] * C, sp.look[1] * C, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        label('👁 鏡頭看這裡（' + (n + 1) + '）', sp.look[0] * C, sp.look[1] * C - 11, '#9ff0f0');
        handle('spotlook:' + beatSel + ':' + n, sp.look, 11, q => { sp.look = q; });
      }
    });
    if (P.callAt) {
      ctx.fillStyle = '#c9a7ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P.callAt[0] * C, P.callAt[1] * C + 9, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      label('📣 開門聽到呼喚', P.callAt[0] * C, P.callAt[1] * C + 26, '#c9a7ff');
    }
    if (P.exit) {
      ctx.fillStyle = '#7fe0a8'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P.exit[0] * C, P.exit[1] * C, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      label('🚪 第' + (beatSel + 1) + '頁：出口', P.exit[0] * C, P.exit[1] * C - 12, '#7fe0a8');
      handle('playexit:' + beatSel, P.exit, 12, q => { P.exit = q; });
    }
  }
  if (pick) { ctx.fillStyle = 'rgba(255,212,121,.08)'; ctx.fillRect(0, 0, W, H); }
}
// 某一頁開始前，這個角色在哪（往前找最近一次走位；沒有就用初始位置）
function actorPosBefore(index, id) {
  const s = scene();
  for (let i = index - 1; i >= 0; i--) { const b = s.beats[i], q = b.move?.[id] || b.exit?.[id] || b.place?.[id]; if (q) return q; }
  const a = s.actors.find(x => x.id === id); if (!a) return null;
  return a.bed ? bedCenter(curMap(), a.bed) : a.at;
}
function beatCamera(index) {   // 這一頁用哪個鏡頭（沒寫就沿用前一頁）
  const s = scene();
  for (let i = index; i >= 0; i--) if (s.beats[i]?.camera) return s.beats[i].camera;
  return Object.keys(s.cameras)[0];
}

// ---- 滑鼠：選取、拖曳、在地圖上點位置 ----
function eventCell(e) {
  const rect = cv.getBoundingClientRect();
  return [(e.clientX - rect.left) * (cv.width / rect.width) / C, (e.clientY - rect.top) * (cv.height / rect.height) / C];
}
cv.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  const p = eventCell(e);
  if (pick) { const fn = pick.fn; setPick(null); fn([r1(p[0]), r1(p[1])]); commit(); return; }
  let best = null, bd = Infinity;
  for (const hd of handles) { const d = Math.hypot(hd.x - p[0] * C, hd.y - p[1] * C); if (d <= hd.r + 4 && d <= bd) { best = hd; bd = d; } }
  if (!best) return;
  select(best.key);
  drag = { h: best, moved: false };
  e.preventDefault();
});
window.addEventListener('mousemove', e => {
  if (!drag) return;
  const p = eventCell(e); drag.moved = true;
  drag.h.move([r1(Math.max(0, p[0])), r1(Math.max(0, p[1]))]); drawSoon();
});
window.addEventListener('mouseup', () => { if (drag?.moved) commit(); drag = null; });
cv.addEventListener('wheel', e => { if (!e.altKey) return; e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
function setZoom(z) { zoom = Math.max(.25, Math.min(3, z)); drawSoon(); }
$('zoomIn').onclick = () => setZoom(zoom * 1.2); $('zoomOut').onclick = () => setZoom(zoom / 1.2);
$('showSolid').onchange = drawSoon; $('showCams').onchange = drawSoon;
function setPick(p) {
  pick = p; cv.classList.toggle('picking', !!p);
  $('pickBar').hidden = !p; if (p) $('pickBar').textContent = '👉 ' + p.label + '（在地圖上點一下；按 Esc 取消）';
  drawSoon();
}
window.addEventListener('keydown', e => { if (e.key === 'Escape' && pick) setPick(null); });
function select(key) {
  sel = key ? { key } : null;
  const [kind, a] = (key || '').split(':');
  if (kind === 'move' || kind === 'exit' || kind === 'place' || kind === 'via' || kind === 'fog' || kind === 'fogsize' || kind === 'playexit' || kind === 'roam' || kind === 'spot' || kind === 'spotlook') { beatSel = Number(a); showTab('beats'); if (kind.startsWith('spot')) jumpSpot = key.split(':')[2]; }
  else if (kind === 'shim' || kind === 'shimsize') { openGroups.add('fx'); showTab('scene'); }
  else if (key) showTab('obj');
  renderPanels(); drawSoon();
  if (jumpSpot != null) {   // 點了地圖上「走到就觸發」的圈：捲到那一個的台詞欄，框框閃一下
    const n = jumpSpot; jumpSpot = null;
    setTimeout(() => { const el = document.querySelector('#paneBeats [data-spot="' + n + '"]'); if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.animate([{ background: 'rgba(111,227,227,.35)' }, { background: 'transparent' }], { duration: 1200 }); el.querySelector('textarea')?.focus({ preventScroll: true }); }, 60);
  }
}
var jumpSpot = null;   // 要捲到哪一個「走到就觸發」的表單

// ---- 共用輸入元件（改了就存）----
function txt(obj, key, opts = {}) {
  return h('input', { type: 'text', value: obj[key] ?? '', placeholder: opts.placeholder || '', list: opts.list, style: opts.style,
    onchange: e => { const v = e.target.value.trim(), old = obj[key]; if (!v && opts.optional) delete obj[key]; else obj[key] = v; opts.after?.(v, old); commit(!!opts.rerender); } });
}
function num(obj, key, opts = {}) {
  return h('input', { type: 'number', step: opts.step || .1, min: opts.min, value: obj[key] ?? '', placeholder: opts.placeholder || '',
    onchange: e => { const v = e.target.value; if (opts.after) { opts.after(v); commit(false); return; }   // after：自己決定怎麼存（例如開場黑幕要存進 opening 裡）
      if (v === '' && opts.optional) delete obj[key]; else obj[key] = Number(v) || 0; commit(false); } });
}
function choose(obj, key, options, opts = {}) {
  const cur = obj[key] ?? '';
  const list = options.some(o => String(o[0]) === String(cur)) || cur === '' ? options : [...options, [cur, cur + '（找不到）']];   // 用字串比，true（繩子）也對得上
  return h('select', { onchange: e => { const v = e.target.value; if (v === '' && opts.optional) delete obj[key]; else obj[key] = opts.parse ? opts.parse(v) : v; commit(opts.rerender !== false); } },
    list.map(([v, t]) => h('option', { value: v, ...(String(v) === String(cur) ? { selected: true } : {}) }, t)));
}
// 開場黑幕的秒數（劇情設定 opening: { black, fade }）：空白＝拿掉那一項，兩項都空白就整個拿掉
function setOpening(s, key, v) {
  const o = s.opening || (s.opening = {});
  if (v === '' || v == null) delete o[key]; else o[key] = Number(v) || 0;
  if (!Object.keys(o).length) delete s.opening;
}
function chk(obj, key, text, opts = {}) {
  return h('label', { class: 'row', style: 'font-size:12px' }, h('input', { type: 'checkbox', checked: !!obj[key], onchange: e => { if (e.target.checked) obj[key] = true; else delete obj[key]; commit(opts.rerender !== false); } }), text);
}
function xy(obj, key, text) {   // 座標：兩個數字＋「⌖ 點地圖」（後面多的數字，例如鏡頭的縮放，原樣保留）
  const p = obj[key] || [0, 0], rest = () => obj[key]?.slice(2) || [];
  const nx = h('input', { type: 'number', step: .1, value: p[0], onchange: e => { obj[key] = [r1(Number(e.target.value) || 0), obj[key]?.[1] ?? 0, ...rest()]; commit(false); } });
  const ny = h('input', { type: 'number', step: .1, value: p[1], onchange: e => { obj[key] = [obj[key]?.[0] ?? 0, r1(Number(e.target.value) || 0), ...rest()]; commit(false); } });
  return h('span', { class: 'row' }, nx, ny, h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: text || '選位置', fn: q => { obj[key] = [...q, ...rest()]; } }) }, '⌖ 點地圖'));
}
const field = (text, ...input) => h('label', { class: 'f' }, text, ...input);
const actorOptions = () => scene().actors.map(a => [a.id, (a.name || a.id)]);
const cameraOptions = () => Object.keys(scene().cameras).map(k => [k, k]);

// ---- 左邊：劇情清單；右邊「⚙️ 劇情設定」分頁 ----
const openGroups = new Set(['basic']);   // 劇情設定哪幾組展開著（重畫時保留）
function group(id, title, hint, ...kids) {
  const d = h('details', { class: 'group', ontoggle: () => d.open ? openGroups.add(id) : openGroups.delete(id) }, h('summary', {}, title, hint && h('small', {}, hint)), h('div', {}, ...kids));
  d.open = openGroups.has(id);
  return d;
}
// 劇情下拉選單的分類（只影響編輯器怎麼列，不會改劇情檔的內容或順序）：照劇情 ID 開頭分組，由上往下比對，第一個符合的就是它的分類
//   新的系列劇情：在這裡加一行 [分類名稱, ID 開頭]；都不符合的會放在最下面的「其他」
const SCENE_GROUPS = [
  ['序章', /^y25_/],
  ['雷德回憶', /^red_memory_/],
  ['艾德林回憶', /^eldrin_memory/],
  ['阿瓦倫的夢', /^avaren_dream/],
  ['熱可可事件', /^winter_cocoa_/],
  ['塔納的生日', /^tana_birthday_/],
  ['日常短篇', /^(winter_poster|winter_sandbag|winter_training|saku_birthday|red_chicken|red_cat|avaren_cafe|eldrin_winter_talk)/],
];
// 同一組裡的排法：有「演完接著播」的串在一起（第一段在前、後面依序縮排），其餘照標題的數字順序
function sceneGroupList() {
  const ids = Object.keys(data), groups = SCENE_GROUPS.map(([name]) => ({ name, ids: [] })), other = { name: '其他', ids: [] };
  for (const id of ids) (groups[SCENE_GROUPS.findIndex(([, re]) => re.test(id))] || other).ids.push(id);
  const nat = (x, y) => String(data[x].title || x).localeCompare(String(data[y].title || y), 'zh-Hant', { numeric: true }) || x.localeCompare(y, 'en', { numeric: true });
  for (const g of [...groups, other]) {
    const set = new Set(g.ids), isNext = new Set(g.ids.map(id => data[id].next).filter(n => set.has(n)));
    const heads = g.ids.filter(id => !isNext.has(id)).sort(nat), out = [], seen = new Set();
    for (const head of heads) for (let id = head, depth = 0; id && set.has(id) && !seen.has(id); id = data[id].next, depth++) { seen.add(id); out.push([id, depth]); }
    for (const id of g.ids.filter(id => !seen.has(id)).sort(nat)) out.push([id, 0]);   // 串成圈之類的特殊情況：照標題排在後面
    g.items = out;
  }
  return [...groups, other].filter(g => g.items.length);
}
function renderScenes() {
  const ss = $('sceneSel'); ss.innerHTML = '';
  for (const g of sceneGroupList()) ss.append(h('optgroup', { label: g.name + '（' + g.items.length + '）' },
    g.items.map(([id, depth]) => h('option', { value: id, ...(id === sceneId ? { selected: true } : {}) }, (depth ? '　'.repeat(depth - 1) + '└ ' : '') + (data[id].title || id) + '（' + id + '）'))));
  const s = scene(), box = $('paneScene'); box.innerHTML = '';
  // 右上那一格：劇情 ID、標題、副標題（跟下面「劇情設定」分頁是同一份資料）
  $('sceneIdInput').value = s ? sceneId : ''; $('sceneTitle').value = s?.title || ''; $('sceneSub').value = s?.subtitle || '';
  for (const id of ['sceneIdInput', 'sceneTitle', 'sceneSub', 'sceneCopy', 'sceneDel']) $(id).disabled = !s;
  if (!s) { box.append(h('p', { class: 'note' }, '還沒有劇情，按右上的「＋新劇情」。')); return; }
  const idInput = h('input', { type: 'text', value: sceneId, onchange: e => renameScene(e.target.value.trim()) });
  const on = [s.darkness && '黑幕', s.footsteps && (s.footsteps === 'echo' ? '回音腳步聲' : '腳步聲'), Number(s.vignette) > 0 && '壓暗', s.door && '自動門', s.explosions && '爆炸'].filter(Boolean).join('、');
  box.append(
    group('basic', '基本資料', (s.title || '') + '・' + (curMap()?.name || s.map || '沒有地圖'),
      field('劇情 id（英數字，遊戲網址用）', idInput),
      field('演出地圖', choose(s, 'map', storyMaps.map(m => [m.id, m.name || m.id]))),
      field('標題', txt(s, 'title', { rerender: true })),
      field('副標題', txt(s, 'subtitle'))),
    group('mood', '畫面與氣氛', on || '都沒開',
      chk(s, 'darkness', '後室黑幕（只有燈照得到的地方亮）'),
      chk(s, 'lampsOn', '地圖上的壁燈一開始就全部亮著（不用走近才亮；沒勾的話只有自由行動走近時才亮）'),
      // footsteps：true＝一般腳步聲、"echo"＝有回音的腳步聲（池核那種，適合空蕩蕩的地下室）
      h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '主要角色走路時的腳步聲（跑得快播得快）',
        choose(s, 'footsteps', [['', '沒有'], ['true', '一般'], ['echo', '有回音']], { optional: true, parse: v => v === 'true' ? true : v })),
      // footstepVolume：只這段劇情的腳步聲大幾倍（空白＝1 倍；最大聲到瀏覽器上限為止），音效編輯器的音量不變
      s.footsteps ? h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '腳步聲音量（倍）', num(s, 'footstepVolume', { min: .1, step: .1, optional: true, placeholder: '1' }), h('small', { style: 'color:#8c98a6' }, '只影響這段劇情')) : null,
      s.footsteps ? h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '遠近腳步聲（格）', num(s, 'footstepsFar', { min: 1, step: 1, optional: true, placeholder: '不用' }), h('small', { style: 'color:#8c98a6' }, '填了之後：走路的人離主角越遠越小聲，超過這麼多格幾乎聽不到；跑近才變大聲')) : null,
      // opening：劇情一開始先全黑幾秒（black），再花幾秒淡入（fade）；第一頁至少等這兩段演完才出字（js/story-scene.js 的 openingBlack／openingFade）
      h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '開場先全黑', num(s.opening || {}, 'black', { min: 0, step: .1, placeholder: '0', after: v => setOpening(s, 'black', v) }), '秒，再花',
        num(s.opening || {}, 'fade', { min: .1, step: .1, placeholder: '1.5', after: v => setOpening(s, 'fade', v) }), '秒淡入',
        h('small', { style: 'color:#8c98a6;flex-basis:100%' }, '第一頁（含過場字卡）至少會停這兩段加起來的秒數，第一頁的「等待」比它短也不會更早出現')),
      h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '畫面四周壓暗', num(s, 'vignette', { min: 0, step: .05, optional: true, placeholder: '0' }), h('small', { style: 'color:#8c98a6' }, '（0＝不壓暗，1＝最暗）')),
      h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '壓黑的顏色', colorPick(s, 'darkColor', '#000000'), h('small', { style: 'color:#8c98a6' }, '黑幕的暗處、四周壓暗都用這個顏色（例如深藍、深紫）')),
      h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '壓黑怎麼疊上去', choose(s, 'darkBlend', [['', '一般（直接蓋一層顏色）'], ['multiply', '色彩增值（畫面染上那個顏色，暗處還看得到圖案）']], { optional: true }),
        h('small', { style: 'color:#8c98a6' }, '色彩增值要選亮一點的顏色才看得出來（例如 #6a5acd），全黑的話跟一般一樣')),
      s.darkness && h('div', { class: 'row', style: 'font-size:12px;margin:6px 0' }, '黑幕濃度', num(s, 'darkAmount', { min: 0, max: 1, step: .05, optional: true, placeholder: '1' }), h('small', { style: 'color:#8c98a6' }, '（燈照不到的地方多暗：1＝全暗，0.6＝還看得到一點）')),
      doorBox(s),
      explosionBox(s)),
    group('ambient', '♨️ 循環音效、冒蒸氣、換物件圖', ambientHint(s), ambientBox(s)),
    group('fx', '✨ 湖面閃爍、黑霧', [(s.shimmer || []).length && '閃爍 ' + s.shimmer.length + ' 塊', s.miasma && '黑霧'].filter(Boolean).join('、') || '都沒有', fxBox(s)),
    group('bgm', '🎵 背景音樂', s.bgm ? (Array.isArray(s.bgm) ? s.bgm.length + ' 首' : String(s.bgm).split('/').pop()) : '沒有', bgmBox(s)),
    group('end', '結尾', s.next ? '演完接著播「' + (data[s.next]?.title || s.next) + '」' : s.autoExit ? '從遊戲播：看完直接回遊戲' : '出現結束畫面',
      // next：這段演完變黑後，直接接著播下一段（可以在別張地圖）；兩段的 BGM 一樣就不中斷
      field('演完接著播（選了就不出現結束畫面，直接換到那段；兩段音樂一樣會接著播不中斷）', choose(s, 'next', [['', '不接'], ...Object.keys(data).filter(id => id !== sceneId).map(id => [id, (data[id].title || id) + '（' + id + '）'])], { optional: true })),
      chk(s, 'autoExit', '從遊戲裡播的時候，看完直接回遊戲（不出現結束畫面；上面的按鈕變「跳過劇情」）'),
      field('結尾標題', txt(s, 'endTitle', { optional: true, placeholder: '沒填就用標題' })),
      field('結尾說明', txt(s, 'endText', { optional: true }))),
    h('p', { class: 'note' }, '編輯會自動存在這台瀏覽器，預覽直接用。要正式套用、同步其他電腦，請按最上面的「💾 存到專案」（寫進 data/story-scenes.js）。'));
}
// ---- 循環音效（loops）、冒蒸氣（steam）、換物件圖（stampSwap）：播放器在 js/story-ambient.js ----
// 做法參考《苦艾與花蜜》的小屋廚房：柴火一直劈啪、煮湯時鍋子滾＋冒白煙、湯好了換回沒有鍋子的火爐
// 選單先列適合一直循環的音效（也可以直接打音效編輯器裡的名字）
const LOOP_SFX = [['kitchenStove', '廚房：柴火劈啪'], ['kitchenBoil', '廚房：湯在滾'], ['whiteNoise', '白噪音'], ['poolDrip', '滴水聲'], ['dynamoLoop', '發電機運轉聲']];
document.body.append(h('datalist', { id: 'loopSfxList' }, LOOP_SFX.map(([v, t]) => h('option', { value: v }, t))));
const ambientHint = s => [Object.keys(s.loops || {}).length && '循環音效 ' + Object.keys(s.loops).length + ' 個', (s.steam || []).length && '蒸氣 ' + s.steam.length + ' 處', Object.keys(s.stampSwap || {}).length && '換圖 ' + Object.keys(s.stampSwap).length + ' 種'].filter(Boolean).join('、') || '都沒有';
// 循環音效的列表：{ 音效名稱: 音量 }；holder＝放這份資料的物件（劇情設定或某一頁），空了就整個拿掉
function loopRows(holder, zeroText) {
  const map = holder.loops || {};
  const rows = Object.keys(map).map(name => h('span', { class: 'row', style: 'flex-basis:100%' },
    h('input', { type: 'text', value: name, list: 'loopSfxList', style: 'width:130px', onchange: e => { const v = e.target.value.trim(); if (!v || (v !== name && v in map)) { commit(); return; } const n = {}; for (const [k, x] of Object.entries(map)) n[k === name ? v : k] = x; holder.loops = n; commit(); } }),
    h('small', {}, (LOOP_SFX.find(o => o[0] === name) || [])[1] || ''), '音量', num(map, name, { min: 0, step: .1 }), h('small', {}, zeroText),
    h('button', { type: 'button', class: 'small', onclick: () => testSfx(name, map[name]) }, '▶'),
    h('button', { type: 'button', class: 'small danger', onclick: () => { delete map[name]; if (!Object.keys(map).length) delete holder.loops; commit(); } }, '×')));
  const add = h('button', { type: 'button', class: 'small', onclick: () => { const m = holder.loops || (holder.loops = {}); const name = LOOP_SFX.map(o => o[0]).find(k => !(k in m)) || 'kitchenStove'; m[name] = .5; commit(); } }, '＋ 循環音效');
  return [...rows, add];
}
// 換物件圖的列表：{ 原本的素材id: 換成的素材id }（只列地圖上有的物件；換成的選一樣大小的素材）
function swapRows(holder, allowBack) {
  const map = holder.stampSwap || {}, all = curMap()?.stamps || [];
  const name = id => tileMap.get(id)?.name || id;
  const sameSize = id => { const a = tileMap.get(id) || {}; return [...tileMap.values()].filter(t => t.id !== id && (t.w || 1) === (a.w || 1) && (t.h || 1) === (a.h || 1)).map(t => [t.id, t.name || t.id]); };
  const rows = Object.keys(map).map(from => h('span', { class: 'row', style: 'flex-basis:100%' }, '所有「' + name(from) + '」改畫成',
    choose(map, from, [...(allowBack ? [['', '（換回原本的圖）']] : []), ...sameSize(from)]),
    h('button', { type: 'button', class: 'small danger', onclick: () => { delete map[from]; if (!Object.keys(map).length) delete holder.stampSwap; commit(); } }, '×')));
  const pick = { v: '' };
  const ids = [...new Set(all.map(st => st.id))].filter(id => !(id in map));
  return [...rows, h('span', { class: 'row', style: 'flex-basis:100%' }, '＋', choose(pick, 'v', [['', '（選要換圖的物件）'], ...ids.map(id => [id, name(id)])],
    { parse: v => { if (v) (holder.stampSwap || (holder.stampSwap = {}))[v] = allowBack ? '' : (sameSize(v)[0]?.[0] || ''); return ''; } }))];
}
function ambientBox(s) {
  const spots = s.steam || [];
  return h('div', {},
    h('b', {}, '🔁 一開始就在播的循環音效'), h('p', { class: 'note' }, '一直重複播的環境音（例如柴火劈啪、湯在滾）。音量 1＝跟一般音效一樣大；之後某一頁要停掉或改音量，用那頁的「＋加演出 → 循環音效」。'),
    h('div', { class: 'row', style: 'flex-wrap:wrap' }, ...loopRows(s, '')),
    h('b', { style: 'display:block;margin-top:10px' }, '♨️ 冒蒸氣的地方'), h('p', { class: 'note' }, '在地圖上點一個點（例如鍋子），那裡一直冒白煙往上飄。某一頁要停掉，用那頁的「冒蒸氣」。人或東西頭上冒熱氣（例如湯碗）在那個角色的設定裡勾。'),
    ...spots.map((sp, i) => h('div', { style: 'border-left:3px solid #ddd;padding:4px 0 4px 8px;display:grid;gap:4px;margin:4px 0' },
      h('span', { class: 'row' }, '名字', txt(sp, 'id', { style: 'width:80px' }), xy(sp, 'at', '第 ' + (i + 1) + ' 個冒蒸氣的地方'),
        h('button', { type: 'button', class: 'small danger', onclick: () => { spots.splice(i, 1); if (!spots.length) delete s.steam; commit(); } }, '×')),
      h('span', { class: 'row' }, '大小', num(sp, 'size', { optional: true, min: .2, step: .1, placeholder: '1' }), '顏色', colorPick(sp, 'color', '#ffffff'), chk(sp, 'off', '一開始不冒（某一頁再打開）')))),
    h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '冒蒸氣的地方', fn: q => { (s.steam || (s.steam = [])).push({ id: spots.length ? '蒸氣' + (spots.length + 1) : '鍋子', at: q, size: 1 }); } }) }, '＋ 在地圖上點一個冒蒸氣的地方'),
    h('b', { style: 'display:block;margin-top:10px' }, '🔄 一開始就換圖的物件'), h('p', { class: 'note' }, '這段劇情裡，地圖上某種物件改畫成另一張一樣大小的素材（例如火爐換成掛著鍋子的「火爐・煮湯」）。某一頁要換回來，用那頁的「換物件圖」。'),
    h('div', { class: 'row', style: 'flex-wrap:wrap' }, ...swapRows(s, false)));
}
// 湖面閃爍（shimmer）、黑霧（miasma）：畫法在 js/story-fx.js（遊戲和這裡的預覽都用那一份）
function fxBox(s) {
  const list = s.shimmer || [], M = s.miasma;
  return h('div', {},
    h('b', {}, '✨ 湖面閃爍'), h('p', { class: 'note' }, '框一塊範圍（例如月湖），裡面一閃一閃冒小光點、水面反光一條條亮起，整片微微發亮（法陣這類不會跟著亮）。'),
    ...list.map((sh, i) => h('div', { style: 'border-left:3px solid #a8dcff;padding:4px 0 4px 8px;display:grid;gap:4px;margin:4px 0' },
      h('span', { class: 'row' }, (i + 1) + '.', h('small', {}, '欄 ' + sh.at[0] + '、列 ' + sh.at[1] + '、寬 ' + sh.at[2] + '、高 ' + sh.at[3]),
        h('button', { type: 'button', class: 'small', onclick: () => pickBox('閃爍' + (i + 1), v => { sh.at = v; commit(); }) }, '⌖ 重框'),
        h('button', { type: 'button', class: 'small danger', onclick: () => { list.splice(i, 1); if (!list.length) delete s.shimmer; commit(); } }, '×')),
      h('span', { class: 'row' }, '顏色', colorPick(sh, 'color', '#a8dcff'), '多閃', num(sh, 'power', { optional: true, min: .1, step: .1, placeholder: '1' }), h('small', {}, '（1＝預設，2＝光點多一倍）')),
      chk(sh, 'wake', '先暗暗的，等「走到就觸發」的鏡頭看到這裡才慢慢亮起來'))),
    h('button', { type: 'button', class: 'small', onclick: () => pickBox('閃爍的範圍', v => { (s.shimmer || (s.shimmer = [])).push({ at: v, color: '#a8dcff' }); commit(); }) }, '＋ 框一塊閃爍的範圍'),
    h('b', { style: 'display:block;margin-top:10px' }, '🌫 黑霧'), h('p', { class: 'note' }, '畫面裡走得到的地方不時冒出一團黑霧，慢慢長大、往上飄再散掉，像整間屋子被詛咒。'),
    h('label', { class: 'row', style: 'font-size:12px' }, h('input', { type: 'checkbox', checked: !!M, onchange: e => { if (e.target.checked) s.miasma = { rate: .5, size: 2 }; else delete s.miasma; commit(); } }), '這段劇情會冒黑霧'),
    M && h('span', { class: 'row', style: 'font-size:12px' }, '每秒冒', num(M, 'rate', { min: .05, step: .05 }), '團，一團', num(M, 'size', { min: .5, step: .1 }), '格大'));
}
// 自動門：door: [欄, 列]＝地圖上哪張門圖章；對話演出用「門：打開／關上」，兩片門板往左右滑開
function doorBox(s) {
  const stamps = (curMap()?.stamps || []).filter(st => { const t = tileMap.get(st.id); return t && (t.w || 1) * (t.h || 1) <= 16; });
  const holder = { v: Array.isArray(s.door) ? s.door.join(',') : '' };
  const brokenHolder = { v: Array.isArray(s.brokenDoor?.at) ? s.brokenDoor.at.join(',') : '' };
  return h('div', {}, field('會開關的自動門（選地圖上的門圖章）', choose(holder, 'v', [['', '沒有'], ...stamps.map(st => [st.c + ',' + st.r, (tileMap.get(st.id)?.name || st.id) + '（' + st.c + ', ' + st.r + '）'])],
    { parse: v => { if (v) s.door = v.split(',').map(Number); else { delete s.door; delete s.doorAuto; } return v; } })),
    // doorAuto：不用每頁寫「門：打開／關上」，有人走到門前就自己打開、走開就關上（js/story-scene.js 的 DOOR_SENSE）
    s.door ? chk(s, 'doorAuto', '有人經過時自動打開、走開後關上') : null,
    // doorSfx：自動門開、關時播哪個音效（沒選＝自動門開關 storyDoor）
    s.door ? field('自動門開關的音效', choose(s, 'doorSfx', [['', '自動門開關（預設）'], ...STORY_SFX.filter(([k]) => k !== 'storyDoor')], { optional: true })) : null,
    // brokenDoor：壞掉的門，門片固定開在那裡（open 0～1，0.5＝半開），不會自動開關、有人走過也不動
    field('壞掉的門（固定開著，不會自動開關）', choose(brokenHolder, 'v', [['', '沒有'], ...stamps.map(st => [st.c + ',' + st.r, (tileMap.get(st.id)?.name || st.id) + '（' + st.c + ', ' + st.r + '）'])],
      { parse: v => { if (v) s.brokenDoor = { at: v.split(',').map(Number), open: s.brokenDoor?.open ?? .5 }; else delete s.brokenDoor; return v; } })),
    s.brokenDoor ? field('壞掉的門開多少（0＝關著、0.5＝半開、1＝全開）', num(s.brokenDoor, 'open', { min: 0, max: 1, step: .1 })) : null,
    hideStampsBox(s));
}
// hideStamps：這段劇情不顯示的地圖物件；每一項是 "物件id"（這種物件全部不畫，搬位置也不會失效）或 [欄, 列]（只藏那一個）
function hideStampsBox(s) {
  const all = curMap()?.stamps || [];
  const name = id => tileMap.get(id)?.name || id;
  const label = st => name(st.id) + '（' + st.c + ', ' + st.r + '）';
  const list = Array.isArray(s.hideStamps) ? s.hideStamps : [];
  const ids = [...new Set(all.map(st => st.id))].filter(id => !list.includes(id));
  const pick = { v: '' };
  const show = a => {
    if (typeof a === 'string') { const n = all.filter(st => st.id === a).length; return '所有「' + name(a) + '」' + (n ? '（地圖上 ' + n + ' 個）' : '（地圖上找不到）'); }
    const st = all.find(x => x.c === a[0] && x.r === a[1]); return st ? label(st) : '（' + a.join(', ') + '）地圖上找不到，可能搬了位置';
  };
  return h('div', { style: 'margin-top:8px' }, h('b', { style: 'display:block' }, '🙈 這段不顯示的物件'),
    h('p', { class: 'note' }, '地圖上有、但這段劇情還不該出現的東西（例如之後的回憶才搬進來的椅子），選了就不畫。選「所有○○」的話，物件在地圖上搬位置也一樣藏得住。'),
    ...list.map((a, i) => h('div', { class: 'row', style: 'font-size:12px' }, show(a),
      h('button', { type: 'button', class: 'small danger', onclick: () => { list.splice(i, 1); if (!list.length) delete s.hideStamps; commit(); } }, '×'))),
    field('＋ 加一個不顯示的物件', choose(pick, 'v', [['', '（選地圖上的物件）'],
      ...ids.map(id => ['id:' + id, '所有「' + name(id) + '」']),
      ...all.filter(st => !list.some(a => Array.isArray(a) && a[0] === st.c && a[1] === st.r)).map(st => [st.c + ',' + st.r, '只有這個：' + label(st)])],
      { parse: v => { if (v) (s.hideStamps || (s.hideStamps = [])).push(v.startsWith('id:') ? v.slice(3) : v.split(',').map(Number)); return ''; } })));
}
// BGM：bgm＝音樂檔路徑（放在 music/ 資料夾）、bgmVolume＝音量 0～1；劇情開始淡入、整段循環、結尾淡出
let bgmTest = null;
function bgmList(s, stopTest) {   // 一首＝存成字串；好幾首＝存成清單
  const list = Array.isArray(s.bgm) ? s.bgm : s.bgm ? [s.bgm] : [];
  const area = h('textarea', { rows: Math.max(2, list.length), placeholder: 'music/檔名.mp3', onchange: e => {
    const v = e.target.value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!v.length) delete s.bgm; else s.bgm = v.length === 1 ? v[0] : v;
    stopTest(); commit();
  } });
  area.value = list.join('\n');
  return area;
}
// 🎵 選歌：從 music/ 資料夾裡實際有的音樂挑（清單跟每頁「音樂」的選單同一份 BGM_FILES）
// 下拉選一首＝整段換成這首；「＋ 接在後面」＝加到清單最後（照順序播，最後一首一直循環）
function bgmChooser(s, stopTest) {
  const list = Array.isArray(s.bgm) ? s.bgm : s.bgm ? [s.bgm] : [];
  const missing = BGM_FILES ? list.filter(f => !BGM_FILES.includes(f)) : [];
  const warn = missing.length && h('small', { style: 'flex-basis:100%;color:#ff8a80' }, '找不到：' + missing.join('、') + '（請用上面的選單重新選）');
  if (!BGM_FILES) return h('small', { style: 'color:#8c98a6' }, '要用選單挑歌，請用小幫手（本機伺服器）打開編輯器；讀不到資料夾時只能自己打檔名。');
  const pick = { v: list.length === 1 && BGM_FILES.includes(list[0]) ? list[0] : '' };
  const sel = h('select', { style: 'max-width:280px', onchange: e => {
    const v = e.target.value; if (!v) return;
    s.bgm = v; stopTest(); commit();
  } }, [h('option', { value: '' }, list.length > 1 ? '— 換成一首（目前 ' + list.length + ' 首）—' : '— 選一首 —'),
    ...BGM_FILES.map(f => h('option', { value: f, ...(f === pick.v ? { selected: true } : {}) }, f.replace(/^music\//, '')))]);
  const add = h('button', { type: 'button', class: 'small', title: '把選單裡的這首加到清單最後面（播完前一首接著播）', onclick: () => {
    const v = sel.value; if (!v) { status('先在選單選一首。', true); return; }
    s.bgm = list.length ? [...list, v] : v; stopTest(); commit();
  } }, '＋ 接在後面');
  return h('div', { class: 'row', style: 'font-size:12px;margin:4px 0;flex-wrap:wrap;gap:6px' }, '🎵 選歌', sel, add, warn);
}
function bgmBox(s) {
  const stopTest = () => { if (bgmTest) { bgmTest.pause(); bgmTest = null; } };
  const test = h('button', { type: 'button', class: 'small', onclick: e => {
    if (bgmTest) { stopTest(); e.target.textContent = '▶ 試聽'; return; }
    if (!s.bgm) return;
    bgmTest = new Audio(Array.isArray(s.bgm) ? s.bgm[0] : s.bgm);   // 清單：試聽第一首
    bgmTest.volume = Math.max(0, Math.min(1, s.bgmVolume ?? .5)); bgmTest.loop = true;
    bgmTest.play().then(() => { e.target.textContent = '■ 停止'; }).catch(() => { stopTest(); status('播放失敗：找不到音樂檔 ' + s.bgm, true); });
  } }, bgmTest ? '■ 停止' : '▶ 試聽');
  return h('div', {},
    // battleAudio：跟戰鬥地圖一樣播 battleMusic 和環境白噪音（檔案、音量在音效編輯器的 battleMusic、whiteNoise 改，跟遊戲同一份）
    chk(s, 'battleAudio', '播戰鬥地圖的背景音樂和白噪音（檔案、音量在音效編輯器改；下面的 BGM 留空就不會疊兩首）'),
    field('BGM（音樂檔，放在 music/ 資料夾；一行一首，照順序播放，最後一首一直循環；空白＝沒有音樂）', bgmList(s, stopTest)),
    bgmChooser(s, stopTest),
    s.bgm && h('div', { class: 'row', style: 'font-size:12px' }, '音量', num(s, 'bgmVolume', { min: 0, step: .05, optional: true, placeholder: '0.5' }), h('small', { style: 'color:#8c98a6' }, '（0～1）'), test),
    // 整段劇情的淡入淡出：開頭音樂花幾秒淡入（空白＝1.5）、劇情結束時花幾秒淡出（空白＝5；每頁換的音樂結束時也照這個）
    h('div', { class: 'row', style: 'font-size:12px' }, '開頭花', num(s, 'bgmFadeIn', { min: 0, step: .1, optional: true, placeholder: '1.5' }), '秒淡入，劇情結束時花', num(s, 'bgmFadeOut', { min: 0, step: .1, optional: true, placeholder: '5' }), '秒淡出'));
}
function explosionBox(s) {   // 遠處爆炸：explosions: { min, max, gain, shake }，沒有這個欄位＝不會爆炸
  const box = h('div', {}, h('label', { class: 'row', style: 'font-size:12px' }, h('input', { type: 'checkbox', checked: !!s.explosions,
    onchange: e => { if (e.target.checked) s.explosions = { min: 7, max: 16, gain: .5, shake: 8 }; else delete s.explosions; commit(); } }), '遠處偶爾傳來爆炸聲（鏡頭晃動、落灰）'));
  if (s.explosions) box.append(h('div', { class: 'row', style: 'font-size:12px;margin:4px 0 0 20px' },
    '每隔', num(s.explosions, 'min', { min: 1 }), '～', num(s.explosions, 'max', { min: 1 }), '秒', h('span', { style: 'flex-basis:100%' }), '音量', num(s.explosions, 'gain', { min: 0, step: .05 }), h('small', { style: 'color:#8c98a6' }, '（0.5 約為一般爆炸的一半）'),
    h('span', { style: 'flex-basis:100%' }), '鏡頭晃動', num(s.explosions, 'shake', { min: 0, step: 1, optional: true, placeholder: '8' }), h('small', { style: 'color:#8c98a6' }, '（0＝不晃，越大晃越兇也越久）')));
  return box;
}
function renameScene(id) {
  if (!id || id === sceneId) return;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) { status('劇情 id 只能用英文、數字、底線、減號。', true); renderScenes(); return; }
  if (data[id]) { status('已經有叫 ' + id + ' 的劇情了。', true); renderScenes(); return; }
  const next = {}; for (const [k, v] of Object.entries(data)) next[k === sceneId ? id : k] = v;
  for (const v of Object.values(next)) if (v.next === sceneId) v.next = id;   // 別段「演完接著播」指到這段的，跟著改名
  data = next; sceneId = id; commit();
}
$('sceneIdInput').onchange = e => renameScene(e.target.value.trim());
$('sceneTitle').onchange = e => { if (scene()) { scene().title = e.target.value; commit(); } };
$('sceneSub').onchange = e => { if (scene()) { scene().subtitle = e.target.value; commit(); } };
$('sceneMore').onclick = () => { const st = $('sceneSettings'); st.hidden = !st.hidden; $('sceneMore').setAttribute('aria-expanded', String(!st.hidden)); };
$('sceneSel').onchange = e => { sceneId = e.target.value; sel = null; beatSel = 0; renderPanels(); drawSoon(); };
$('sceneNew').onclick = () => {
  let n = Object.keys(data).length + 1; while (data['scene_' + String(n).padStart(2, '0')]) n++;
  const id = 'scene_' + String(n).padStart(2, '0'), m = curMap() || storyMaps[0];
  data[id] = { map: m?.id || '', title: '新劇情', subtitle: '', darkness: true, cameras: { '全景': m ? [r1(m.cols / 2), r1(m.rows / 2)] : [10, 6] },
    points: {}, portraits: {}, actors: [], wounded: [], monsters: [], shooters: [], medics: [], beats: [{ speaker: '', text: '……', wait: 1 }] };
  sceneId = id; sel = null; beatSel = 0; commit(); status('已新增劇情 ' + id + '。');
};
$('sceneCopy').onclick = () => {
  if (!scene()) return;
  let id = sceneId + '_copy', n = 2; while (data[id]) id = sceneId + '_copy' + n++;
  data[id] = clone(scene()); data[id].title = (data[id].title || '') + '（複製）'; sceneId = id; commit();
};
$('sceneDel').onclick = () => {
  if (!scene() || !confirm('刪除劇情「' + (scene().title || sceneId) + '」？（存到專案前都可以用「從檔案重新載入」救回來）')) return;
  delete data[sceneId]; sceneId = Object.keys(data)[0] || null; sel = null; beatSel = 0; commit();
};

// ---- 左邊：放到地圖上的按鈕／右邊：場上的人與鏡頭 ----
// 左邊按鈕分成幾區（跟劇情編輯器（改）一樣可以收起來）；收起來的區會記住，重畫時不會又打開
const ADD_GROUPS = [['人物', ['主要角色', '躺床的傷員', '開槍的哨兵', '走動的嚮導']], ['怪物', ['👾 怪物']], ['鏡頭與地點', ['🎥 鏡頭', '📍 地點']], ['燈光', ['💡 燈']]];
const closedFolds = new Set();
function renderObjects() {
  const s = scene(), box = $('objList'), tools = $('addTools'); box.innerHTML = ''; tools.innerHTML = ''; if (!s) return;
  // 右邊清單只列有東西的分類；要放新的用左邊的按鈕
  const kinds = [];
  const list = (title, items, addText, add) => {
    kinds.push([addText, add]);
    if (!items.length) return;
    box.append(h('div', { class: 'sub', style: 'margin:8px 0 4px;font-size:12px' }, title, h('span', { class: 'grow' }), h('button', { type: 'button', class: 'small', title: '再放一個', onclick: add }, '＋')));
    box.append(h('div', { class: 'list' }, items.map(([key, color, text, note]) =>
      h('button', { type: 'button', class: 'item' + (selKey() === key ? ' on' : ''), onclick: () => select(key) }, h('i', { style: 'background:' + color }), text, note && h('small', {}, note)))));
  };
  const placeNew = (text, make) => () => setPick({ label: '放置' + text, fn: q => { const key = make(q); sel = { key }; showTab('obj'); } });
  list('主要角色', s.actors.map((a, i) => ['actor:' + i, '#ffb38a', a.name || a.id, a.bed ? '躺床' : '']), '主要角色',
    placeNew('主要角色', q => { let n = s.actors.length + 1; while (s.actors.some(a => a.id === 'actor' + n)) n++; s.actors.push({ id: 'actor' + n, name: '新角色', sprite: 'winter_B', at: q, dir: 'front' }); return 'actor:' + (s.actors.length - 1); }));
  list('鏡頭', Object.keys(s.cameras).map(k => ['camera:' + k, '#8fd3ff', '🎥 ' + k]), '🎥 鏡頭',
    placeNew('鏡頭中心', q => { let n = Object.keys(s.cameras).length + 1; while (s.cameras['鏡頭' + n]) n++; s.cameras['鏡頭' + n] = q; return 'camera:鏡頭' + n; }));
  list('地點（轉頭看的目標）', Object.keys(s.points).map(k => ['point:' + k, '#ffe36e', '📍 ' + k]), '📍 地點',
    placeNew('地點', q => { let n = Object.keys(s.points).length + 1; while (s.points['地點' + n]) n++; s.points['地點' + n] = q; return 'point:地點' + n; }));
  list('怪物（生命體會一直揮擊）', s.monsters.map((m, i) => ['monster:' + i, '#ff5b5b', m.id || '生命體', dirName(m.face)]), '👾 怪物',
    placeNew('生命體', q => { let n = s.monsters.length + 1; while (s.monsters.some(m => m.id === '怪物' + n)) n++; s.monsters.push({ id: '怪物' + n, type: 'lifeform', at: q, face: 'left' }); return 'monster:' + (s.monsters.length - 1); }));
  list('受傷躺床的路人', s.wounded.map((w, i) => ['wounded:' + i, '#c0c0c0', '傷員' + (i + 1), (w.bed || []).join(',')]), '躺床的傷員',
    () => { const b = bedStamps(curMap()).find(b => ![...s.wounded, ...s.actors].some(x => x.bed && x.bed[0] === b.c && x.bed[1] === b.r)); if (!b) { status('地圖上沒有空的床了。', true); return; } s.wounded.push({ bed: [b.c, b.r] }); sel = { key: 'wounded:' + (s.wounded.length - 1) }; showTab('obj'); commit(); });
  list('開槍的路人哨兵', s.shooters.map((sh, i) => ['shooter:' + i, '#66c8ff', '哨兵' + (i + 1), '打 ' + (sh.shoot || '？')]), '開槍的哨兵',
    placeNew('哨兵', q => { s.shooters.push({ at: q, dir: 'left', shoot: s.monsters[0]?.id || '' }); return 'shooter:' + (s.shooters.length - 1); }));
  list('走動的路人嚮導', s.medics.map((md, i) => ['medic:' + i, '#6ee696', '嚮導' + (i + 1), md.route.length + ' 個停留點']), '走動的嚮導',
    placeNew('嚮導的第一個停留點', q => { s.medics.push({ route: [{ at: q, wait: 2, face: 'front' }] }); return 'medic:' + (s.medics.length - 1); }));
  list('劇情的燈（黑幕時照亮，不畫燈）', s.lights.map((lt, i) => ['light:' + i, '#ffe36e', '💡 燈' + (i + 1), '半徑 ' + (lt[2] || 4) + ' 格']), '💡 燈',
    placeNew('燈', q => { s.lights.push([q[0], q[1], 4]); return 'light:' + (s.lights.length - 1); }));
  if (!box.children.length) box.append(h('p', { class: 'note' }, '地圖上還沒有東西，用左邊的按鈕放上去。'));
  for (const [name, texts] of ADD_GROUPS) {
    const d = h('details', { class: 'fold', ontoggle: () => d.open ? closedFolds.delete(name) : closedFolds.add(name) }, h('summary', {}, name),
      h('div', { class: 'btns' }, kinds.filter(k => texts.includes(k[0])).map(([text, add]) => h('button', { type: 'button', onclick: add }, h('b', {}, '＋'), text))));
    d.open = !closedFolds.has(name);
    tools.append(d);
  }
}
// 右上「場上的人與鏡頭」那一格可以收起來，讓下面的對話區更大
$('objFold').onclick = () => {
  const list = $('objList'), open = list.hidden;
  list.hidden = !open; $('objFold').textContent = open ? '▴' : '▾'; $('objFold').setAttribute('aria-expanded', String(open));
};

// ---- 右邊：選取物件的屬性 ----
function renameKey(objMap, oldKey, newKey, kind) {   // 鏡頭、地點改名：對話裡用到的地方一起改
  if (!newKey || newKey === oldKey) return;
  if (objMap[newKey]) { status('已經有「' + newKey + '」了。', true); renderPanels(); return; }
  const next = {}; for (const [k, v] of Object.entries(objMap)) next[k === oldKey ? newKey : k] = v;
  for (const k of Object.keys(objMap)) delete objMap[k]; Object.assign(objMap, next);
  for (const b of scene().beats) {
    if (kind === 'camera' && b.camera === oldKey) b.camera = newKey;
    if (kind === 'point') for (const [id, d] of Object.entries(b.face || {})) if (d === oldKey) b.face[id] = newKey;
  }
  sel = { key: kind + ':' + newKey }; commit();
}
// 角色身上的配件（equip: { head, face }）：選單列出服裝資料裡這個欄位的配件（data/costumes.js＋服裝編輯器新增的）
function accessoryList() {
  const base = typeof COSTUME_ACCESSORIES !== 'undefined' ? COSTUME_ACCESSORIES : [];
  const added = typeof COSTUME_PLACEMENT_DEFAULT !== 'undefined' ? COSTUME_PLACEMENT_DEFAULT.added || [] : [];
  return [...base, ...added.filter(x => !base.some(a => a.id === x.id))];
}
function equipField(ac, slot, title) {
  const hd = { v: ac.equip?.[slot] || '' };
  const opts = [['', '不戴'], ...accessoryList().filter(x => x.slot === slot).map(x => [x.id, x.name + '（' + x.id + '）'])];
  return field(title, choose(hd, 'v', opts, { parse: v => {
    const e = { ...(ac.equip || {}) }; if (v) e[slot] = v; else delete e[slot];
    if (Object.keys(e).length) ac.equip = e; else delete ac.equip;
    return v;
  } }));
}
// 選顏色：有設定就顯示「恢復預設」；fallback＝沒設定時顯示的顏色
function colorPick(obj, key, fallback, onSet) {
  const set = v => { if (onSet) onSet(v); else if (v) obj[key] = v; else delete obj[key]; };
  const input = h('input', { type: 'color', value: obj[key] || fallback, oninput: e => { set(e.target.value); commit(false); }, onchange: () => commit() });   // 拖曳時即時存、放開才重畫表單
  return h('span', { class: 'row', style: 'gap:4px' }, input, obj[key] && h('button', { type: 'button', class: 'small', onclick: () => { set(''); commit(); } }, '恢復預設'));
}
function renderObj() {
  const box = $('paneObj'); box.innerHTML = '';
  const s = scene(); if (!s || !sel) { box.append(h('p', { class: 'note' }, '在地圖上或左邊清單點一個人、鏡頭或地點。')); return; }
  const [kind, a, b] = sel.key.split(':'), i = Number(a);
  const del = (text, fn) => h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { type: 'button', class: 'small danger', onclick: () => { if (!confirm('刪除' + text + '？')) return; fn(); sel = null; commit(); } }, '刪除' + text));
  if (kind === 'actor') {
    const ac = s.actors[i]; if (!ac) return;
    const beds = bedStamps(curMap()).map(st => [st.c + ',' + st.r, '躺／坐：' + seatName(st)]);
    const posMode = { mode: ac.bed ? ac.bed.join(',') : '' };
    box.append(h('h2', {}, '主要角色：' + (ac.name || ac.id)),
      field('名字（對話框、清單顯示）', txt(ac, 'name', { rerender: true })),
      field('id（對話演出裡用這個指名）', txt(ac, 'id', { after: (v, old) => renameActor(s, old, v), rerender: true })),
      field('角色圖資料夾', txt(ac, 'sprite', { list: 'spriteList', rerender: true, optional: true })),
      field('單張圖（只有一張圖的路人，例如家屬的背影；填了就不用角色圖資料夾）', txt(ac, 'image', { optional: true, rerender: true, placeholder: 'images/回憶場景/檔名.png' })),
      ac.image && field('單張圖照原圖大小畫（1＝跟角色同一個比例，例如擔架；空白＝跟人一樣高）', num(ac, 'imageScale', { optional: true, min: .1, step: .1, placeholder: '—' })),
      ac.image && field('放在桌面上（桌面會蓋住所有人和東西；勾了才會畫在桌面上面）', chk(ac, 'onTop', '放在桌面上')),
      // float／fly8：會飛的東西（例如妖精的光球）
      field('上下飄（幾像素；空白＝不飄）', num(ac, 'float', { optional: true, min: 0, step: 1, placeholder: '—' })),
      field('倒 8 字飛行（繞著原本的位置畫橫躺的 8：寬幾格、高幾格、繞一圈幾秒；三格都要填）', h('span', { class: 'row' },
        ...[0, 1, 2].map(i => { const inp = h('input', { type: 'number', step: i < 2 ? .1 : .5, min: 0, style: 'width:64px', placeholder: ['寬', '高', '秒'][i],
          oninput: e => { const v = Array.isArray(ac.fly8) ? [...ac.fly8] : ['', '', '']; v[i] = e.target.value === '' ? '' : Number(e.target.value);
            if (v.every(x => x === '' || x === undefined)) delete ac.fly8; else ac.fly8 = v; commit(false); } });
          inp.value = Array.isArray(ac.fly8) && ac.fly8[i] !== '' && ac.fly8[i] != null ? ac.fly8[i] : ''; return inp; }))),
      // steam：頭上冒熱氣（剛端上桌的湯碗這類；js/story-ambient.js），每頁的「冒蒸氣」可以開關
      field('頭上冒熱氣（例如剛煮好的湯；某一頁要開關用「冒蒸氣」）', chk(ac, 'steam', '冒熱氣')),
      ac.steam && field('熱氣往上／往下幾像素（負＝往上）', num(ac, 'steamDy', { optional: true, step: 1, placeholder: '0' })),
      field('一開始手上拿著（圖片，例如遺物箱；空白＝沒拿東西）', txt(ac, 'carry', { optional: true, placeholder: 'images/回憶場景/relics.png' })),
      field('坐著時拿著的東西往左／往右幾像素（負＝往左；站起來就回原位）', num(ac, 'carrySitDx', { optional: true, step: 1, placeholder: '0' })),
      field('拿著的東西上下翻轉', chk(ac, 'carryFlipY', '上下翻轉（例如溫特拿指虎）')),
      field('拿著的東西往上／往下幾像素（負＝往上）', num(ac, 'carryDy', { optional: true, step: 1, placeholder: '0' })),
      field('側面拿東西時往前／往身體幾像素（負＝往身體；面向左右會自動對調）', num(ac, 'carrySideDx', { optional: true, step: 1, placeholder: '0' })),
      field('側面拿東西時往上／往下幾像素（負＝往上）', num(ac, 'carrySideDy', { optional: true, step: 1, placeholder: '0' })),
      field('側面哭的時候，眼淚往臉前面／後面幾像素（負＝往後；面向左右會自動對調）', num(ac, 'tearsSideDx', { optional: true, step: 1, placeholder: '0' })),
      ac.sprite && field('餐盤（坐在餐桌前＝放在面前桌上；站起來走路＝端著一起走）', chk(ac, 'tray', '有餐盤')),
      ac.sprite && equipField(ac, 'head', '頭上戴的配件（服裝的配件，位置用服裝編輯器調的）'),
      ac.sprite && equipField(ac, 'face', '臉上戴的配件'),
      chk(ac, 'popper', '手上拿著拉炮（演出「拉炮」時拉下去）'),
      chk(ac, 'horn', '嘴上咬著生日吹笛（演出「吹生日吹笛」時吹一下；背對鏡頭看不到）'),
      ac.sprite && field('受傷外觀（換成檔名後面加 -○○ 的正面／半閉眼／閉眼圖，例如 redB_0000_Front-Bandaging.png）', choose(ac, 'look', [['', '一般'], ['Bandaging', '包紮（雷德）'], ['hurt', '受傷（小阿瓦倫）'], ['blood', '滿臉是血（雷德、路人哨兵；連側面走路都換，tools/make-blood-look.py 產生）']], { optional: true })),
      ac.sprite && field('一開始就被綁著（面向前面時看得到；演出「綁繩子」可以中途綁／鬆綁）', choose(ac, 'tied', [['', '沒有綁'], ['true', '繩子'], ['strap', '束縛帶（醫療用）']], { optional: true, parse: v => v === 'true' ? true : v })),
      field('位置', choose(posMode, 'mode', [['', '站著（自己選格子）'], ...beds], { parse: v => { if (v) { ac.bed = v.split(',').map(Number); delete ac.at; } else { delete ac.bed; ac.at = ac.at || [r1(curMap().cols / 2), r1(curMap().rows / 2)]; } return v; } })),
      !ac.bed && field('站的格子', xy(ac, 'at', '選' + (ac.name || '角色') + '站的位置')),
      ac.bed && field('坐的位置微調（像素；往右／往下是正數，往左／往上填負數）', h('span', { class: 'row' }, '往右', num(ac, 'seatDx', { optional: true, step: 1, placeholder: '0' }), '往下', num(ac, 'seatDy', { optional: true, step: 1, placeholder: '0' }))),
      field('一開始面向' + (ac.bed ? '（坐著的人空白＝跟椅子的方向）' : ''), choose(ac, 'dir', ac.bed ? [['', '跟椅子一樣'], ...DIRS] : DIRS, { optional: !!ac.bed })),
      field('走路速度（像素／秒，預設 26，溫特用 90）', num(ac, 'speed', { optional: true, step: 1, placeholder: '26' })),
      chk(ac, 'hidden', '一開始先隱藏（第一次走位才出現）'),
      chk(ac, 'gun', '一開始拿著槍預備（持槍圖：希奧妮、安柏、艾德林、克里斯、溫特有）'),
      chk(ac, 'shield', '一開始舉著盾（只有雷德有盾牌圖）'),
      chk(ac, 'flash', '一開始拿著手電筒（朝面向照出扇形光；要開「後室黑幕」才看得出來）'),
      chk(ac, 'breathing', '呼吸起伏（躺著的人）'),
      // 黑霧：true＝人變成暗暗的影子＋紅眼睛（看不清楚是誰）、'aura'＝只有黑霧繞著轉，人照樣看得清楚（js/story-fx.js）
      field('身上的黑霧', choose({ v: ac.miasma === true ? 'shadow' : ac.miasma || '' }, 'v', [['', '沒有'], ['shadow', '全身纏著黑霧（人變成暗暗的影子、紅眼睛，看不清楚是誰）'], ['aura', '黑霧繞著身體轉（人照樣看得清楚）']],
        { parse: v => { if (v === 'shadow') ac.miasma = true; else if (v) ac.miasma = v; else delete ac.miasma; return v; } })),
      ac.miasma && field('黑霧一開始的濃淡（0～1，空白＝1 照常；填 0＝一開始看不到，之後用演出「黑霧濃淡」冒出來）', num(ac, 'miasmaLevel', { optional: true, step: .05, placeholder: '1' })),
      ac.miasma && field('黑霧多寡（0～1，空白＝1 照常；0.5＝霧團少一半）', num(ac, 'miasmaAmount', { optional: true, min: 0, max: 1, step: .1, placeholder: '1' })),
      // corrode：true＝走過留下冒泡的腳印、站著腳底一灘（會一直冒、會淡掉）；'spot'＝只冒出一小塊，固定在同一個地方（js/story-fx.js 的 SPOT）
      field('腐蝕的痕跡', choose({ v: ac.corrode === true ? 'feet' : ac.corrode || '' }, 'v', [['', '沒有'], ['feet', '腳底有腐蝕（走過留下冒泡的腳印，站著時腳底也有一灘，會一直冒）'], ['spot', '只冒出一小塊（固定在同一個地方，不擴散、不消失；黑霧濃到一半以上才冒出來）']],
        { parse: v => { if (v === 'feet') ac.corrode = true; else if (v) ac.corrode = v; else delete ac.corrode; return v; } })),
      ac.corrode === 'spot' && h('span', { class: 'row', style: 'font-size:12px' }, '那一小塊的位置微調：往右', num(ac, 'corrodeDx', { optional: true, step: 1, placeholder: '0' }), '往下', num(ac, 'corrodeDy', { optional: true, step: 1, placeholder: '0' }), '像素'),
      field('跟在別人後面時離多近（格，空白＝1.5 格；用在演出「跟在後面」）', num(ac, 'trailGap', { optional: true, step: .1, placeholder: '1.5' })),
      del('這個角色', () => s.actors.splice(i, 1)));
  } else if (kind === 'wounded') {
    const w = s.wounded[i]; if (!w) return;
    const beds = bedStamps(curMap()).filter(st => /bed/i.test(st.id)).map(st => [st.c + ',' + st.r, '床 (' + st.c + ', ' + st.r + ')']);
    const pos = { bed: (w.bed || []).join(',') };
    box.append(h('h2', {}, '受傷的路人哨兵 ' + (i + 1)), h('p', { class: 'note' }, '用 mob_B 的受傷圖躺在床上。'),
      field('躺哪張床', choose(pos, 'bed', beds, { parse: v => { w.bed = v.split(',').map(Number); return v; } })),
      del('這個傷員', () => s.wounded.splice(i, 1)));
  } else if (kind === 'monster') {
    const mo = s.monsters[i]; if (!mo) return;
    box.append(h('h2', {}, '怪物：' + (mo.id || '')), h('p', { class: 'note' }, '不會受傷。生命體一直做攻擊動作與打擊特效；其他怪物站著不動，用對話演出的「怪物走位／姿勢／吞人」來演。'),
      field('名字（哨兵、對話演出用這個指定是哪一隻）', txt(mo, 'id', { after: (v, old) => renameMonster(s, old, v), rerender: true })),
      field('種類', choose(mo, 'type', monsterTypes)),
      field('位置', xy(mo, 'at', '選怪物的位置')),
      field('朝哪邊（生命體往這邊揮）', choose(mo, 'face', DIRS.filter(d => d[0] === 'left' || d[0] === 'right'))),
      field('走位速度（像素／秒，預設 40）', num(mo, 'speed', { optional: true, step: 1, placeholder: '40' })),
      chk(mo, 'calm', '走位時照遊戲的步伐走（史萊姆一跳一跳、落地有黏黏的聲音；生命體有腳步聲），不會揮擊'),
      chk(mo, 'fried', '一開始就被雷劈過：焦黑倒在地上', { rerender: true }),
      mo.fried && field('往哪邊倒', choose(mo, 'fall', [[1, '往右倒'], [-1, '往左倒']], { parse: Number })),
      field('一開始嘴裡就含著（虱目魚小子）', choose(mo, 'prey', [['', '沒有'], ...actorOptions()], { optional: true })),
      del('這隻怪物', () => s.monsters.splice(i, 1)));
  } else if (kind === 'shooter') {
    const sh = s.shooters[i]; if (!sh) return;
    box.append(h('h2', {}, '開槍的路人哨兵 ' + (i + 1)), h('p', { class: 'note' }, 'mob_B 的持槍圖只有朝左、朝右。'),
      field('位置', xy(sh, 'at', '選哨兵的位置')),
      field('面向', choose(sh, 'dir', DIRS.filter(d => d[0] === 'left' || d[0] === 'right'))),
      field('朝哪隻怪物開槍', choose(sh, 'shoot', s.monsters.map(m => [m.id, m.id]))),
      del('這個哨兵', () => s.shooters.splice(i, 1)));
  } else if (kind === 'medic') {
    const md = s.medics[i]; if (!md) return;
    const stops = h('div', { class: 'acts' });
    md.route.forEach((st, j) => stops.append(h('div', { class: 'act', style: selKey() === 'medic:' + i + ':' + j ? 'outline:1px solid #ffd479;border-radius:6px;padding:2px' : '' },
      h('b', {}, '第' + (j + 1) + '站'), xy(st, 'at', '選嚮導第 ' + (j + 1) + ' 站'),
      '停', num(st, 'wait', { min: 0 }), '秒', choose(st, 'face', DIRS), chk(st, 'heal', '治療光'),
      h('button', { type: 'button', class: 'small danger', onclick: () => { md.route.splice(j, 1); sel = { key: 'medic:' + i }; commit(); } }, '×'))));
    box.append(h('h2', {}, '走動的路人嚮導 ' + (i + 1)), h('p', { class: 'note' }, '用 mob_A，照順序一站一站走、走完回到第 1 站，會自己繞過不可穿透的格子。勾「治療光」的站，停下時會冒綠色光點。'),
      field('一開始先等幾秒才出發（錯開大家的步調）', num(md, 'delay', { optional: true, min: 0, placeholder: '0' })),
      stops, h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '加一個停留點', fn: q => { md.route.push({ at: q, wait: 1.5, face: 'front' }); sel = { key: 'medic:' + i }; } }) }, '＋ 停留點'),
      del('這個嚮導', () => s.medics.splice(i, 1)));
  } else if (kind === 'light') {
    const lt = s.lights[i]; if (!lt) return;
    const holder = { r: lt[2] || 4 };
    box.append(h('h2', {}, '💡 劇情的燈 ' + (i + 1)), h('p', { class: 'note' }, '地圖上沒有燈、但演出要看得到的地方（劇情設定要勾「後室黑幕」）。只照亮，畫面上不會多一盞燈。'),
      field('位置', xy(s.lights, i, '選燈的位置')),
      field('照亮半徑（格）', h('input', { type: 'number', step: .5, min: 1, value: holder.r, onchange: e => { s.lights[i] = [lt[0], lt[1], Math.max(1, Number(e.target.value) || 4), ...lt.slice(3)]; commit(); } })),
      field('光的顏色（空白＝白光，只照亮不上色）', colorPick({ c: lt[3] }, 'c', '#ffffff', v => { const cur = s.lights[i], n = [cur[0], cur[1], cur[2] || 4]; if (v) { n[3] = v; if (cur[4] != null || cur[5]) n[4] = cur[4] ?? .5; if (cur[5]) n[5] = cur[5]; } s.lights[i] = keepPulse(n, cur); })),
      lt[3] && field('光怎麼疊上去（混合方式）', choose({ v: lt[5] || '' }, 'v', [['', '濾色（預設，柔柔地變亮）'], ['overlay', '覆蓋（顏色更飽和、對比更強）'], ['soft-light', '柔光（淡淡地染色）'], ['lighter', '發光（加亮，最亮、會發白）'], ['color-dodge', '加亮顏色（很亮很刺眼）'], ['multiply', '色彩增值（變暗並染色）']],
        { parse: v => { const cur = s.lights[i], n = [cur[0], cur[1], cur[2] || 4, cur[3], cur[4] ?? .5]; if (v) n[5] = v; else if (cur[4] == null) n.length = 4; s.lights[i] = keepPulse(n, cur); return v; } })),
      lt[3] && field('顏色多濃（0～1，空白＝0.5）', h('input', { type: 'number', step: .05, min: 0, max: 1, value: lt[4] ?? '', placeholder: '0.5', onchange: e => { const v = e.target.value, cur = s.lights[i], n = [cur[0], cur[1], cur[2] || 4, cur[3]]; if (v !== '' || cur[5]) n[4] = v !== '' ? Math.max(0, Math.min(1, Number(v))) : .5; if (cur[5]) n[5] = cur[5]; s.lights[i] = keepPulse(n, cur); commit(); } })),
      field('慢慢一明一暗（幾秒一次，空白＝不閃；緊急照明燈用）', h('input', { type: 'number', step: .5, min: 0, value: lt[6] || '', placeholder: '不閃', onchange: e => { const v = Number(e.target.value), cur = s.lights[i];
        s.lights[i] = keepPulse(cur.slice(0, 6), v > 0 ? [, , , , , , v] : []); commit(); } })),
      del('這盞燈', () => s.lights.splice(i, 1)));
  } else if (kind === 'camera' || kind === 'point') {
    const map = kind === 'camera' ? s.cameras : s.points, name = sel.key.slice(kind.length + 1); if (!map[name]) return;
    box.append(h('h2', {}, (kind === 'camera' ? '🎥 鏡頭：' : '📍 地點：') + name),
      h('p', { class: 'note' }, kind === 'camera' ? '點是鏡頭中心，框是遊戲畫面實際拍到的範圍（貼地圖邊時會被擋住）。對話的人會留在對話框上方。' : '對話演出的「轉向」可以選「看向這個地點」。'),
      field('名字', h('input', { type: 'text', value: name, onchange: e => renameKey(map, name, e.target.value.trim(), kind) })),
      field(kind === 'camera' ? '中心' : '位置', xy(map, name, '選' + (kind === 'camera' ? '鏡頭中心' : '地點'))),
      kind === 'camera' && field('縮放（越大拍得越近；空白＝用劇情的 ' + (s.zoom || '預設') + '）', h('input', { type: 'number', step: .05, min: .5, value: map[name][2] ?? '', placeholder: String(s.zoom || ''),
        onchange: e => { const v = Number(e.target.value); map[name] = v > 0 ? [map[name][0], map[name][1], v] : map[name].slice(0, 2); commit(false); } })),
      del(kind === 'camera' ? '這個鏡頭' : '這個地點', () => delete map[name]));
  } else if (kind === 'move' || kind === 'exit' || kind === 'place' || kind === 'via') {
    showTab('beats');
  }
}
function renameMonster(s, old, v) {   // 怪物改名：哨兵要打的、對話演出裡的指名一起改
  if (!old || !v || old === v) return;
  for (const sh of s.shooters) if (sh.shoot === old) sh.shoot = v;
  for (const b of s.beats) for (const k of MONSTER_ACTS) if (b[k] && old in b[k]) { b[k][v] = b[k][old]; delete b[k][old]; }
}
function renameActor(s, old, v) {   // 主要角色改 id：對話演出裡的指名一起改
  if (!old || !v || old === v) return;
  for (const b of s.beats) for (const k of ['swallow', 'monsterWander']) for (const id of Object.keys(b[k] || {})) if (b[k][id] === old) b[k][id] = v;
  for (const b of s.beats) for (const k of ACTOR_ACTS) if (b[k] && old in b[k]) { b[k][v] = b[k][old]; delete b[k][old]; }
  for (const b of s.beats) { if (b.heal) { if (b.heal.from === old) b.heal.from = v; if (b.heal.to === old) b.heal.to = v; } for (const [k, d] of Object.entries(b.face || {})) if (d === old) b.face[k] = v; if (b.play?.who === old) b.play.who = v; }
}

// ---- 右邊：對話與演出 ----
// 每頁可以指名角色的演出（同一個人一頁只能有一筆）
const ACTOR_ACTS = ['look', 'move', 'exit', 'place', 'via', 'straight', 'backstep', 'hide', 'show', 'trail', 'pace', 'sit', 'knock', 'miasmaLevel', 'corrodeFade', 'holdAt', 'face', 'eyes', 'speed', 'moveDelay', 'tremble', 'fist', 'cough', 'punch', 'leak', 'pop', 'blow', 'shout', 'hop', 'carry', 'gun', 'shield', 'down', 'charge', 'fight', 'emote', 'bubble', 'tug', 'tie', 'flash'];
// 每頁指名怪物的演出（monsterMove 走位、monsterPose 姿勢、swallow 吞掉哪個角色）
const MONSTER_ACTS = ['monsterMove', 'monsterPose', 'swallow', 'monsterWander', 'preyKick', 'spit'];
const MONSTER_POSES = [['', '站好（一般站姿、走路圖）'], ['smile', '笑（笑臉圖交替）'], ['attack', '張嘴（朝最近的人）']];
const beatTags = b => [b.camera && '🎥', b.move && '🚶', b.exit && '🚪', b.place && '⤴', b.hide && '👻', b.show && '✨', b.trail && '👣', b.pace && '↔', b.knock && '✊', b.moveDelay && '⏱', b.holdAt && '⏳', b.face && '↻', b.eyes && '👁', b.tremble && '〰', b.cough && '😷', b.punch && '👊', b.leak && '⏳', b.pop && '🎉', b.blow && '🎺', b.shout && '❗', b.hop && '⤒', b.carry && '📦',
  b.gun && '🔫', b.shield && '🛡', b.down && '⤓', b.charge && '✦', b.fight && '⚔', b.tie && '🪢', b.flash && '🔦', b.play && '🕹', b.radio && '📻', b.phone && '📞', b.foreign && '🔣', b.sit && '🪑', b.miasmaLevel && '🌫', b.corrodeFade && '🫧', 'picture' in b && '🖼', 'paper' in b && '✍', b.emote && '💢', b.bubble && '💭', b.tug && '✊', b.monsterMove && '🐟', b.monsterPose && '🐟', b.monsterWander && '🐟', b.swallow && '🍽', b.preyKick && '🦵', b.spit && '💦', b.choices && '🔀', b.label && '🏷', b.stop && '⏹', b.card && '🃏', b.thunder && '⚡', b.sweat && '💧', (b.gloom || b.portraitFlip || b.portraitDark) && '😶',
  b.bgmLevel && '🔉', 'confetti' in b && '🎊', 'drift' in b && '🌀', 'warp' in b && '〰', 'blood' in b && '🩸', b.redFlash && '🟥', b.bloodSplat && '💥', b.spell && '🔮', 'circle' in b && '⭕', b.banner && '🅰', b.caption && '🎬', 'meter' in b && '📊', 'records' in b && '📋', 'filter' in b && '🎞', 'heal' in b && '✚', 'hush' in b && '🔇', b.door && '⇆', b.sfx && '🔊', Number(b.textSize) > 0 && '🔠', 'bgm' in b && '🎵', b.screen && '⬛', Number(b.shake) > 0 && '📳', b.elevator && '🛗', 'follow' in b && '🎯', 'auto' in b && '⏩', Number.isFinite(b.end) && '⏹'].filter(Boolean).join('');
function renderBeats() {
  const box = $('paneBeats'), s = scene(); box.innerHTML = ''; if (!s) return;
  s.beats.forEach((b, i) => {
    const on = i === beatSel;
    const head = h('div', { class: 'beat-head', onclick: () => { beatSel = on ? -1 : i; renderBeats(); drawSoon(); } },
      h('span', { class: 'n' }, String(i + 1)), h('b', {}, b.speaker || '旁白'), h('span', {}, b.text || '（空白）'), h('span', { class: 'tags' }, beatTags(b)));
    const card = h('div', { class: 'beat' + (on ? ' on' : '') }, head);
    if (on) card.append(beatBody(s, b, i));
    box.append(card);
  });
  box.append(h('button', { type: 'button', class: 'small', onclick: () => { s.beats.push({ speaker: '', text: '', wait: .3 }); beatSel = s.beats.length - 1; commit(); } }, '＋ 加一頁'));
}
// 每頁的演出：只列出這頁有用到的；要加新的從「＋ 加演出」選單挑（照類別分好，順序也是畫面上列出來的順序）
const ACT_MENU = [
  ['走位', [['move', '走位'], ['exit', '離場'], ['place', '瞬移'], ['hide', '消失'], ['show', '出現'], ['trail', '跟在後面'], ['pace', '來回走'], ['sit', '走過去坐下'], ['holdAt', '等他走到才能翻頁'], ['speed', '速度'], ['moveDelay', '晚幾秒才走']]],
  ['角色動作', [['face', '轉向'], ['eyes', '眼睛'], ['shout', '大喊'], ['hop', '小跳'], ['tremble', '顫抖'], ['fist', '舉拳'], ['look', '換外觀'], ['cough', '咳嗽'], ['knock', '敲玻璃'], ['miasmaLevel', '黑霧濃淡'], ['corrodeFade', '腐蝕消失'], ['punch', '出拳'], ['leak', '沙包破掉漏沙'], ['pop', '拉炮'], ['blow', '吹生日吹笛'], ['emote', '情緒符號'], ['bubble', '泡泡框'], ['tug', '扯呆毛'], ['carry', '拿著'], ['gun', '持槍'], ['shield', '盾牌'], ['down', '倒地'], ['charge', '集氣'], ['fight', '打架'], ['tie', '綁繩子'], ['flash', '手電筒']]],
  ['怪物', [['monsterMove', '怪物走位'], ['monsterPose', '怪物姿勢'], ['monsterWander', '繞著人走'], ['swallow', '吞人'], ['preyKick', '嘴裡的人抽一下'], ['spit', '吐出來'], ['thunder', '巨雷']]],
  ['畫面', [['camera', '換鏡頭'], ['follow', '鏡頭跟著人'], ['screen', '黑幕'], ['shake', '鏡頭晃一下'], ['card', '介紹卡'], ['door', '自動門'], ['elevator', '電梯門'], ['heal', '治療光'], ['confetti', '彩帶飄落'], ['warp', '畫面扭曲（噁心、暈眩）'], ['blood', '地上的血滴'], ['redFlash', '閃紅暈＋畫面錯位'], ['bloodSplat', '畫面濺血'], ['drift', '漂流（灰色漩渦）'], ['spell', '黑幕上的咒語'], ['circle', '黑幕上的魔法陣'], ['banner', '中間壓大字'], ['caption', '過場字卡（同一時間）'], ['meter', '數值條（負荷率）'], ['records', '紀錄表'], ['filter', '回想濾鏡'], ['picture', '放大顯示一張圖'], ['paper', '寫字的紙'], ['steam', '冒蒸氣（開／關）'], ['stampSwap', '換物件圖']]],
  ['聲音', [['sfx', '音效'], ['loops', '循環音效（柴火、湯在滾…）'], ['exitSfx', '離場音效（走進門那一刻）'],['bgm', '音樂'], ['bgmLevel', '音樂音量'], ['hush', '槍聲']]],
  ['對話框', [['portrait', '頭像情緒'], ['radio', '無線電'], ['phone', '電話'], ['foreign', '另一種語言（拉丁文）']]],
  ['流程', [['play', '自由行動（玩家操控角色走）'], ['label', '分支名字'], ['choices', '選項'], ['auto', '自動翻頁（點了也不翻）'], ['end', '自動結束']]],
];
// 新增時的預設值（走位類要先在地圖上點位置，見 PICK_ACTS）
const ACT_DEFAULT = { knock: 3, miasmaLevel: .2, corrodeFade: 0, face: 'front', eyes: 'open', hide: true, show: true, trail: '', speed: 60, moveDelay: 1, tremble: true, fist: true, look: 'blood', cough: 4, punch: true, leak: true, pop: true, blow: true, shout: true, hop: true, carry: '', gun: true, shield: true, down: true, charge: true, fight: true, tie: true, flash: true, emote: 'anger', bubble: '……', tug: '',
  monsterPose: 'smile', preyKick: true, spit: true };
// 自由行動的四個濃霧範圍：[欄位, 名字, 往哪邊走到底會從對面出來]（播放器在 js/story-walk.js）
const PLAY_FOGS = [['fogL', '左邊的霧', '←'], ['fogR', '右邊的霧', '→'], ['fogU', '上面的霧', '↑'], ['fogD', '下面的霧', '↓']];
// 走到就觸發的預設（跟播放器 js/story-walk.js 的 SPOT 同一份）
const PLAY_SPOT = typeof StoryWalk !== 'undefined' && StoryWalk.SPOT ? StoryWalk.SPOT : { r: 2, hold: 2.2 };
const PLAY_LINES = { lock: '這扇門被鎖住了……剛剛還打得開的……', lockAgain: '……還是打不開。', loop: '……這裡，剛剛是不是走過了？' };
// 地圖上的門（data/doors.js 的後室木門這類）：門的中心（格）
function doorSpots(m) {
  if (!m || typeof DOOR_TILES === 'undefined') return [];
  return (m.stamps || []).filter(st => DOOR_TILES[st.id]).map(st => { const t = tileMap.get(st.id) || {}; return { st, at: [r1(st.c + (t.w || 1) / 2 + (st.ox || 0) / C), r1(st.r + (t.h || 1) / 2 + (st.oy || 0) / C)] }; });
}
function nearDoor(m, q) { let best = null, bd = 3; for (const d of doorSpots(m)) { const dd = Math.hypot(d.at[0] - q[0], d.at[1] - q[1]); if (dd < bd) { bd = dd; best = d; } } return best; }
// 框範圍：在地圖上點兩下（左上角、右下角）
function pickBox(label, done) {
  setPick({ label: label + '：先點左上角', fn: a => setTimeout(() => setPick({ label: label + '：再點右下角', fn: b => {
    const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); done([r1(x), r1(y), r1(Math.max(.5, Math.abs(b[0] - a[0]))), r1(Math.max(.5, Math.abs(b[1] - a[1])))]);
  } }), 0) });
}
const PICK_ACTS = { holdAt: '走到哪才能翻頁', move: '走到哪', exit: '走到哪後消失', place: '瞬移到哪', monsterMove: '走到哪' };
// 這頁有沒有這個演出（大部分看欄位在不在；頭像情緒、分支是好幾個欄位合成一列）
function beatHas(b, key) {
  if (ACTOR_ACTS.includes(key) || MONSTER_ACTS.includes(key)) return !!b[key] && Object.keys(b[key]).length > 0;
  if (key === 'portrait') return !!(b.sweat || b.gloom || b.portraitFlip || 'portraitDark' in b);
  if (key === 'label') return 'label' in b || !!b.stop;
  return key in b;
}
function beatBody(s, b, i) {
  const speakers = [...new Set([...Object.keys(s.portraits), ...s.actors.map(a => a.name).filter(Boolean)])];
  const dl = h('datalist', { id: 'speakerList' }, speakers.map(n => h('option', { value: n })));
  const text = h('textarea', { rows: 2, oninput: e => { b.text = e.target.value; commit(false); } }); text.value = b.text || '';
  const acts = h('div', { class: 'acts' });
  const xBtn = fn => h('button', { type: 'button', class: 'small danger', title: '拿掉這個演出', onclick: () => { fn(); commit(); } }, '×');
  // 一列只有一筆的演出：keys＝按 × 時要一起刪掉的欄位
  const one = (title, keys, ...kids) => acts.append(h('div', { class: 'act' }, h('b', {}, title), ...kids, xBtn(() => keys.forEach(k => delete b[k]))));
  // 指名角色／怪物的演出：每列一個人（或一隻），左邊的選單可以換成別人（那個人在這頁還沒有同一種演出才行）
  const swap = (map, id, v, name) => { if (map[v] !== undefined) { status(name + '這頁已經有了。', true); return false; } const n = {}; for (const [k, x] of Object.entries(map)) n[k === id ? v : k] = x; for (const k of Object.keys(map)) delete map[k]; Object.assign(map, n); commit(); return true; };
  const whoSelect = (map, id) => h('select', { onchange: e => { const v = e.target.value; const hasVia = (map === b.move || map === b.exit) && b.via?.[id];
      if (!swap(map, id, v, actorName(v))) { e.target.value = id; return; }
      if (hasVia && !b.via[v]) { b.via[v] = b.via[id]; delete b.via[id]; commit(); }
      if ((map === b.move || map === b.exit) && b.straight?.[id] && !b.straight[v]) { b.straight[v] = true; delete b.straight[id]; commit(); }
      if (map === b.move && b.backstep?.[id] && !b.backstep[v]) { b.backstep[v] = true; delete b.backstep[id]; commit(); } } },
    s.actors.map(a => h('option', { value: a.id, ...(a.id === id ? { selected: true } : {}) }, a.name || a.id)));
  const monSelect = (map, id) => h('select', { onchange: e => { if (!swap(map, id, e.target.value, e.target.value)) e.target.value = id; } },
    s.monsters.map(m => h('option', { value: m.id, ...(m.id === id ? { selected: true } : {}) }, m.id)));
  const many = (key, title, make, sel = whoSelect) => { for (const id of Object.keys(b[key] || {})) acts.append(h('div', { class: 'act' }, h('b', {}, title), sel(b[key], id), make(id),
    xBtn(() => { delete b[key][id]; if (!Object.keys(b[key]).length) delete b[key];
      if ((key === 'move' || key === 'exit') && b.via?.[id] && !b.move?.[id] && !b.exit?.[id]) { delete b.via[id]; if (!Object.keys(b.via).length) delete b.via; }
      if ((key === 'move' || key === 'exit') && b.straight?.[id] && !b.move?.[id] && !b.exit?.[id]) { delete b.straight[id]; if (!Object.keys(b.straight).length) delete b.straight; }
      if (key === 'move' && b.backstep?.[id]) { delete b.backstep[id]; if (!Object.keys(b.backstep).length) delete b.backstep; } }))); };
  // 走位／離場的經過點：角色會先依序走過這些點，最後才到終點（不是只能兩點一線）
  const viaRows = (id, kind) => {
    const list = b.via?.[id] || [], out = [];
    list.forEach((v, k) => out.push(h('span', { class: 'row', style: 'flex-basis:100%;padding-left:62px;order:1' }, h('small', { style: 'color:#c39bff;width:52px' }, '經過 ' + (k + 1)),
      xy(list, k, actorName(id) + '在第 ' + (i + 1) + ' 頁經過的第 ' + (k + 1) + ' 個點'),
      h('button', { type: 'button', class: 'small', disabled: k === 0, title: '往前移', onclick: () => { [list[k - 1], list[k]] = [list[k], list[k - 1]]; commit(); } }, '↑'),
      h('button', { type: 'button', class: 'small danger', title: '拿掉這個經過點', onclick: () => { list.splice(k, 1); if (!list.length) { delete b.via[id]; if (!Object.keys(b.via).length) delete b.via; } commit(); } }, '×'))));
    out.push(h('span', { class: 'row', style: 'flex-basis:100%;padding-left:62px;order:1' },
      h('button', { type: 'button', class: 'small', title: '在終點前面多加一個要先經過的點（到地圖上點）',
        onclick: () => setPick({ label: actorName(id) + '在第 ' + (i + 1) + ' 頁' + (kind === 'exit' ? '離場' : '走位') + '途中經過的第 ' + (list.length + 1) + ' 個點',
          fn: q => { ((b.via = b.via || {})[id] = b.via[id] || []).push(q); } }) }, '＋ 加經過點'),
      h('small', {}, list.length ? '依序走過 ' + list.length + ' 個點後才到終點' : '加了就不是直直走過去，會照順序繞過去')),
      // 直直走：照經過點走直線，不自動繞開不可穿透的格子（要鑽過桌子、櫃子之間時用）
      h('label', { class: 'row', style: 'flex-basis:100%;padding-left:62px;order:1;font-size:12px' }, h('input', { type: 'checkbox', checked: !!b.straight?.[id],
        onchange: e => { if (e.target.checked) (b.straight = b.straight || {})[id] = true; else if (b.straight) { delete b.straight[id]; if (!Object.keys(b.straight).length) delete b.straight; } commit(); } }),
        '直直走（照經過點走直線，不自動繞開擋路的東西）'));
    // 倒退走：走位時不轉身，維持原本面向的方向往後退（例如面對走進來的人一步步後退）；只有「走位」有
    if (kind !== 'exit') out.push(h('label', { class: 'row', style: 'flex-basis:100%;padding-left:62px;order:1;font-size:12px' }, h('input', { type: 'checkbox', checked: !!b.backstep?.[id],
      onchange: e => { if (e.target.checked) (b.backstep = b.backstep || {})[id] = true; else if (b.backstep) { delete b.backstep[id]; if (!Object.keys(b.backstep).length) delete b.backstep; } commit(); } }),
      '倒退走（不轉身，面向原本的方向往後退；會停下敲玻璃）'));
    return out;
  };
  const mon = (key, title, make) => many(key, title, make, monSelect);
  const onOff = (map, id, on, off) => { const hd = { v: map[id] ? 'on' : 'off' }; return choose(hd, 'v', [['on', on], ['off', off]], { parse: v => { map[id] = v === 'on'; return v; } }); };
  const faceOptions = [...DIRS, ...Object.keys(s.points).map(k => [k, '看向📍' + k]), ...s.actors.map(a => [a.id, '看向' + (a.name || a.id)])];
  const labels = s.beats.map(x => x.label).filter(Boolean);
  const ROW = {
    move: () => many('move', '走位', id => [h('small', {}, '終點'), xy(b.move, id, actorName(id) + '在第 ' + (i + 1) + ' 頁走到哪'), ...viaRows(id, 'move')]),
    exit: () => many('exit', '離場', id => [h('span', { class: 'row' }, h('small', {}, '終點'), xy(b.exit, id, actorName(id) + '在第 ' + (i + 1) + ' 頁走到哪後消失'), h('small', {}, '走到後淡出')), ...viaRows(id, 'exit')]),
    place: () => many('place', '瞬移', id => h('span', { class: 'row' }, xy(b.place, id, actorName(id) + '在第 ' + (i + 1) + ' 頁瞬移到哪'), h('small', {}, '直接換位置（黑幕時用）'))),
    hide: () => many('hide', '消失', () => h('small', {}, '這頁一開始就不見')),
    // 跟在後面：先用自己的速度追上去，追到身後就配合對方的速度一路跟著（邊走邊講話用）；選「不跟了」或對方離場就停下來
    trail: () => many('trail', '跟在後面', id => h('span', { class: 'row' }, '跟著', choose(b.trail, id, [['', '（不跟了）'], ...actorOptions().filter(o => o[0] !== id)]), h('small', {}, '先追上去，再配合對方的速度跟在身後；對方走進門就停下來。跟的途中用「速度」改他的速度，對方加速時他就會被甩開'))),
    // 等他走到才能翻頁：這個人走到（經過）這個位置之前，這一頁不能翻（邊走邊講話時，讓下一頁的演出等人走到定點才開始）
    holdAt: () => many('holdAt', '等他走到', id => h('span', { class: 'row' }, xy(b.holdAt, id, actorName(id) + '走到哪，第 ' + (i + 1) + ' 頁才能翻頁'), h('small', {}, '走到（經過）這裡之前這頁不能翻；他沒在走路就不等'))),
    // 出現：先隱藏的人在原地淡入出現（坐在椅子上的照樣坐著；用走位／瞬移讓人出現的話會變成站著）
    show: () => many('show', '出現', () => h('small', {}, '先隱藏的人在這頁原地淡入出現（坐著的照樣坐著）')),
    moveDelay: () => many('moveDelay', '晚幾秒才走', id => h('span', { class: 'row' }, num(b.moveDelay, id, { min: 0, step: .1 }), h('small', {}, '秒；這頁的走位／離場先站著等這麼久才起步'))),
    speed: () => many('speed', '速度', id => h('span', { class: 'row' }, num(b.speed, id, { min: 1, step: 1 }), h('small', {}, '像素／秒（之後都用這個速度）'))),
    face: () => many('face', '轉向', id => choose(b.face, id, faceOptions.filter(o => o[0] !== id))),
    eyes: () => many('eyes', '眼睛', id => choose(b.eyes, id, [['open', '睜開'], ['half', '半閉（沒精神）'], ['closed', '閉上']])),
    shout: () => many('shout', '大喊', () => h('small', {}, '台詞出現時這個人頓一下，對話框也震一下')),
    // 來回走：在兩點之間走來走去、到了停一下又折回（焦急等人的樣子）；之後這個人有走位就不走了，或選「停下來」
    pace: () => many('pace', '來回走', id => b.pace[id] ? [h('small', {}, '從'), xy(b.pace[id], 0, actorName(id) + '來回走的一端'), h('small', {}, '到'), xy(b.pace[id], 1, actorName(id) + '來回走的另一端'),
      h('button', { type: 'button', class: 'small', onclick: () => { b.pace[id] = null; commit(); } }, '改成停下來')]
      : [h('small', {}, '停下來（不再來回走）'), h('button', { type: 'button', class: 'small', onclick: () => { b.pace[id] = pacePoints(s, id); commit(); } }, '改成來回走')]),
    // 敲玻璃：往面向的方向輕輕碰幾下，每下播一次「敲玻璃門」音效（glassKnock）；同一頁有走位的話走到了才敲
    // 走過去坐下：選地圖上的椅子（角色先走到椅子後面再坐上去）；「站起來」＝原地站起來
    sit: () => many('sit', '走過去坐下', id => { const hd = { v: Array.isArray(b.sit[id]) ? b.sit[id].join(',') : '' };
      // sitFrom：從椅子哪一邊走過去再坐上去（沒選＝照椅子的方向）
      const from = { v: b.sitFrom?.[id] || '' };
      return h('span', { class: 'row' }, choose(hd, 'v', [...chairOptions(), ['', '站起來']], { parse: v => { b.sit[id] = v ? v.split(',').map(Number) : ''; return v; } }),
        b.sit[id] ? [h('small', {}, '從'), choose(from, 'v', [['', '照椅子方向'], ['below', '椅子下面'], ['above', '椅子上面'], ['left', '椅子左邊'], ['right', '椅子右邊'], ['warp', '瞬移（走到這頁走位的終點，或原地，直接坐上去）']],
          { parse: v => { if (v) (b.sitFrom || (b.sitFrom = {}))[id] = v; else if (b.sitFrom) { delete b.sitFrom[id]; if (!Object.keys(b.sitFrom).length) delete b.sitFrom; } return v; } }), h('small', {}, '走過去')] : null); }),
    // 黑霧濃淡：1＝照常、0＝完全散掉；慢慢變過去，低於 0.5 就不再留新的腐蝕（js/story-fx.js 的 CORRODE.calm）
    // 腐蝕消失：角色欄位「只冒出一小塊」的那塊腐蝕，等幾秒後慢慢淡掉不見（例如疏導完）；0＝這頁一開始就淡掉
    corrodeFade: () => many('corrodeFade', '腐蝕消失', id => h('span', { class: 'row' }, '等', num(b.corrodeFade, id, { min: 0, step: .5 }), h('small', {}, '秒後，那一小塊腐蝕慢慢淡掉不見'))),
    miasmaLevel: () => many('miasmaLevel', '黑霧濃淡', id => h('span', { class: 'row' }, num(b.miasmaLevel, id, { min: 0, step: .1 }), h('small', {}, '1＝照常、0＝完全散掉，慢慢變過去'))),
    knock: () => many('knock', '敲玻璃', id => h('span', { class: 'row' }, num(b.knock, id, { min: 1, step: 1 }), h('small', {}, '下（同一頁有走位的話，走到了才開始敲）'))),
    hop: () => many('hop', '小跳', () => h('small', {}, '台詞出現時驚訝地輕輕跳一下（對話框不震）')),
    tremble: () => many('tremble', '顫抖', id => onOff(b.tremble, id, '開始顫抖', '停止顫抖')),
    look: () => many('look', '換外觀', id => choose(b.look, id, [['', '一般'], ['Bandaging', '包紮（雷德）'], ['hurt', '受傷（小阿瓦倫）'], ['blood', '滿臉是血（雷德、路人哨兵）']])),   // 這頁開始換外觀，頭像也跟著換（例如被揍了才變有血）
    fist: () => many('fist', '舉拳', id => { const hd = { v: b.fist[id] === 'hit' ? 'hit' : b.fist[id] ? 'on' : 'off' }; return choose(hd, 'v', [['on', '舉起拳頭（停在出拳的預備姿勢，可以跟顫抖一起用）'], ['hit', '停在打出去的樣子'], ['off', '放下']], { parse: v => { b.fist[id] = v === 'hit' ? 'hit' : v === 'on'; return v; } }); }),
    // 咳嗽：台詞出現時照「咳、咳……咳咳」的節奏咳一輪（往前頓、往下沉），咳完自己停；節奏在 js/story-scene.js 的 COUGH
    cough: () => many('cough', '咳嗽', id => h('span', { class: 'row' }, '咳', num(b.cough, id, { min: 1, step: 1 }), h('small', {}, '下（4＝完整一輪「咳、咳……咳咳」；2＝「咳、咳……」），台詞出現時開始，咳完自己停'))),
    tie: () => many('tie', '綁繩子', id => onOff(b.tie, id, '綁起來（沿用角色設定的繩子／束縛帶；面向前面時看得到）', '鬆綁')),
    flash: () => many('flash', '手電筒', id => onOff(b.flash, id, '打開（朝面向照出扇形光；要開「後室黑幕」才看得出來）', '關掉')),
    // 自由行動：這頁停下來讓玩家用 WASD／方向鍵操控一個角色，走進出口的門才翻下一頁（js/story-walk.js）
    play: () => {
      const P = b.play, m = curMap();
      const box = h('div', { class: 'act', style: 'flex-direction:column;align-items:stretch;gap:5px' }, h('b', {}, '🕹 自由行動'),
        h('span', { class: 'row' }, '操控', choose(P, 'who', actorOptions()), h('small', {}, 'WASD／方向鍵走路、滑鼠控制手電筒方向；這頁不會跳對話框')),
        h('span', { class: 'row' }, '出口', xy(P, 'exit', '第 ' + (i + 1) + ' 頁自由行動的出口（點在出口那扇門的正前方）'), h('small', {}, '走近會出現提示，按 Space 就進去、翻下一頁')),
        h('span', { class: 'row' }, '出口提示字', txt(P, 'exitLabel', { optional: true, placeholder: '開門', style: 'width:90px' }), h('small', {}, '例如「進去」「上樓」；空白＝開門')));
      // 走到就觸發：第一次走進範圍就自言自語；可以先讓鏡頭移過去看某個地方（看幾秒才說話，講完鏡頭回來）、或在某處冒一大團黑霧
      const spots = P.spots || [];
      box.append(h('b', { style: 'margin-top:6px' }, '💬 走到就觸發的台詞（地圖上的青色圈；點地圖上的圈會跳到這裡）'),
        ...spots.map((sp, n) => h('div', { 'data-spot': n, class: 'spot-form', style: 'border-left:3px solid #6fe3e3;padding:4px 0 4px 8px;display:grid;gap:4px' },
          h('span', { class: 'row' }, (n + 1) + '. 位置', xy(sp, 'at', '觸發' + (n + 1) + '的位置'), '範圍', num(sp, 'r', { optional: true, min: .5, step: .5, placeholder: String(PLAY_SPOT.r) }), '格',
            h('button', { type: 'button', class: 'small danger', onclick: () => { spots.splice(n, 1); if (!spots.length) delete P.spots; commit(); } }, '×')),
          h('span', { class: 'row' }, '👁 鏡頭先看', sp.look ? xy(sp, 'look', '觸發' + (n + 1) + '時鏡頭要看哪裡') : h('small', {}, '（不移動鏡頭）'),
            sp.look ? h('button', { type: 'button', class: 'small', onclick: () => { delete sp.look; delete sp.hold; delete sp.zoom; commit(); } }, '不看了')
              : h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '觸發' + (n + 1) + '：點鏡頭要看的地方（例如湖中間）', fn: q => { sp.look = q; } }) }, '＋ 點地圖')),
          sp.look && h('span', { class: 'row' }, '看', num(sp, 'hold', { optional: true, min: 0, step: .5, placeholder: String(PLAY_SPOT.hold) }), '秒才開始說話，鏡頭縮放', num(sp, 'zoom', { optional: true, min: .5, step: .1, placeholder: '不變' })),
          h('span', { class: 'row' }, '頭上', choose(sp, 'emote', [['', '不冒符號'], ['question', '❓ 疑惑'], ['shade', '｜｜ 陰影線'], ['sweat', '💧 慌張冒汗'], ['drop', '💧 一顆汗滴'], ['sparkle', '✨ 閃亮亮']], { optional: true }),
            '🌫 冒黑霧', sp.puff ? xy(sp, 'puff', '觸發' + (n + 1) + '時在哪裡冒一大團黑霧') : h('small', {}, '（沒有）'),
            sp.puff ? h('button', { type: 'button', class: 'small', onclick: () => { delete sp.puff; commit(); } }, '×')
              : h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '觸發' + (n + 1) + '：點冒出黑霧的地方', fn: q => { sp.puff = q; } }) }, '＋ 點地圖')),
          h('small', {}, '台詞（一行一句，按 Space 一句一句看；寫「名字：台詞」是別人說的）'),
          h('textarea', { rows: 3, placeholder: '台詞：一行一句；「名字：台詞」＝別人說的', value: (Array.isArray(sp.lines) ? sp.lines : []).join('\n'),
            onchange: e => { const v = e.target.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean); if (v.length) sp.lines = v; else delete sp.lines; commit(false); } }))),
        h('span', { class: 'row' }, h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '第 ' + (i + 1) + ' 頁：點走到哪裡會觸發', fn: q => { (P.spots || (P.spots = [])).push({ at: q, lines: [] }); } }) }, '＋ 一個走到就觸發的地方'),
          h('small', {}, '每個地方只觸發一次；有「鏡頭先看」的話，那段時間角色不能走')));
      // 能打開的門：按 Space 打開、可以走過去；沒點到的門都是鎖住的（自言自語）
      const opens = P.opens || [];
      box.append(h('span', { class: 'row' }, '能開的門', ...opens.map((q, n) => h('button', { type: 'button', class: 'small', title: '(' + q.join(', ') + ')：點一下拿掉', onclick: () => { opens.splice(n, 1); if (!opens.length) delete P.opens; commit(); } }, '🔓' + (n + 1) + ' ×')),
        h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '第 ' + (i + 1) + ' 頁：點一扇門，自由行動時按 Space 就打得開', fn: q => { const d = nearDoor(m, q); if (!d) { status('3 格內找不到門（後室木門這類）', true); return; } const list = P.opens || (P.opens = []); if (!list.some(x => x[0] === d.at[0] && x[1] === d.at[1])) list.push(d.at); } }) }, '＋ 點一扇門'),
        h('small', {}, '沒點到的門都鎖著，試著開會自言自語')));
      for (const [key, name, arrowText] of PLAY_FOGS) {
        const f = P[key];
        box.append(h('span', { class: 'row' }, arrowText + ' ' + name,
          f ? h('small', {}, '欄 ' + f[0] + '、列 ' + f[1] + '、寬 ' + f[2] + '、高 ' + f[3]) : h('small', {}, '（沒有）'),
          h('button', { type: 'button', class: 'small', onclick: () => pickBox('第 ' + (i + 1) + ' 頁' + name, v => { P[key] = v; commit(); }) }, '⌖ 框範圍'),
          f && h('button', { type: 'button', class: 'small danger', onclick: () => { delete P[key]; commit(); } }, '×')));
      }
      box.append(h('small', {}, '濃霧要成對（左＋右、上＋下）：往那邊一直走，走到霧的最外側就從對面的霧出來'),
        chk(P, 'lamps', '壁燈（森林的木柱吊燈）走近才亮，亮了不會熄', { rerender: false }));
      const line = (key, text) => h('span', { class: 'row' }, text, txt(P, key, { optional: true, placeholder: PLAY_LINES[key], style: 'flex:1' }));
      box.append(line('lock', '第一次開鎖住的門'), line('lockAgain', '同一扇門再開'), line('loop', '第一次被霧送回來'),
        h('small', {}, '自言自語的台詞（空白＝灰字的預設），說話的人是被操控的角色'));
      // 遊蕩怪物：自由行動開始幾秒後出現，在兩點之間來回走、不會攻擊
      const roamers = P.roamers || [];
      box.append(h('b', { style: 'margin-top:6px' }, '👾 遊蕩的怪物（看不見被操控的角色）'),
        h('span', { class: 'row' }, '開始自由行動', num(P, 'roamAfter', { min: 0, step: .5 }), h('small', {}, '秒後出現')),
        ...roamers.map((r, n) => h('span', { class: 'row' }, (n + 1) + '.', choose(r, 'type', [['slime', '史萊姆'], ['lifeform', '生命體']]),
          ...(Array.isArray(r.at) ? ['從', xy(r, 'at', '怪物' + (n + 1) + '出現的位置'), '來回走到', xy(r, 'to', '怪物' + (n + 1) + '來回走到哪')]
            : [num(r, 'count', { min: 1, step: 1 }), h('small', {}, '隻，散在整張地圖閒晃')]),
          h('button', { type: 'button', class: 'small danger', onclick: () => { roamers.splice(n, 1); if (!roamers.length) delete P.roamers; commit(); } }, '×'))),
        h('span', { class: 'row' }, h('button', { type: 'button', class: 'small', onclick: () => { (P.roamers || (P.roamers = [])).push({ type: 'slime', count: 5 }); if (P.roamAfter == null) P.roamAfter = 5; commit(); } }, '＋ 一種散在地圖上的怪物'),
          h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '第 ' + (i + 1) + ' 頁：點怪物出現的位置（之後可以在地圖上拖起點、終點）', fn: q => { (P.roamers || (P.roamers = [])).push({ type: 'slime', at: q, to: [r1(q[0] + 6), q[1]] }); if (P.roamAfter == null) P.roamAfter = 5; } }) }, '＋ 一隻來回走的怪物'),
          h('small', {}, '怪物第一次靠近 ' + (typeof StoryWalk !== 'undefined' ? StoryWalk.PLAY.scareAt : '?') + ' 格內會嚇到；講完再靠近 ' + (typeof StoryWalk !== 'undefined' ? StoryWalk.PLAY.blindAt : '?') + ' 格內會發現牠們看不見自己')));
      // 好幾句的台詞：一行一句；「名字：台詞」＝別人說的
      const lines = (key, text) => h('label', { class: 'row', style: 'align-items:flex-start' }, h('span', { style: 'min-width:120px' }, text),
        h('textarea', { rows: 3, style: 'flex:1', value: (P[key] || []).join('\n'), onchange: e => { const v = e.target.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean); if (v.length) P[key] = v; else delete P[key]; commit(); } }));
      box.append(lines('scare', '怪物靠近：嚇到'),
        h('span', { class: 'row' }, '嚇到時頭上', choose({ v: P.scareEmote ?? 'shade' }, 'v', [['shade', '｜｜ 陰影線（預設）'], ['', '不冒符號（已經知道怪物看不見自己）'], ['question', '❓ 問號'], ['drop', '💧 一顆汗滴']],
          { parse: v => { if (v === 'shade') delete P.scareEmote; else P.scareEmote = v; return v; } })),
        lines('blind', '發現看不見自己'));
      box.append(h('span', { class: 'row' }, '📣 打開這扇門時聽到呼喚', P.callAt ? h('button', { type: 'button', class: 'small', title: '點一下拿掉', onclick: () => { delete P.callAt; commit(); } }, '(' + P.callAt.join(', ') + ') ×') : h('small', {}, '（沒有）'),
        h('button', { type: 'button', class: 'small', onclick: () => setPick({ label: '第 ' + (i + 1) + ' 頁：點一扇門，第一次打開它時會聽到呼喚', fn: q => { const d = nearDoor(m, q); if (!d) { status('3 格內找不到門（後室木門這類）', true); return; } P.callAt = d.at; } }) }, '＋ 點一扇門')),
        lines('call', '開門後的台詞'),
        h('small', {}, '一行一句、按 Space 一句一句看；寫「名字：台詞」是別人說的（例如「？？？：……艾德林……」），沒寫名字就是被操控的角色。嚇到時頭上冒陰影線、發現看不見時冒問號'));
      acts.append(box);
    },
    // 無線電：對話框名字後面加「（無線電）」；換人接起無線電時有「嗶—沙沙」一聲（音效 radio）
    radio: () => one('📻 無線電', ['radio'], h('small', {}, '名字後面加「（無線電）」，換人說話時有無線電聲')),
    // 電話：名字後面加「（電話）」；鈴聲／震動、接起來、掛掉的聲音用「音效」放（phoneBuzz、phonePickup）
    phone: () => one('📞 電話', ['phone'], h('small', {}, '名字後面加「（電話）」；震動、接起、掛掉的聲音用「音效」放')),
    // 另一種語言：台詞改成斜體的西洋字體（阿瓦倫原本的語言＝拉丁文，css/story-scene.css 的 story-foreign）
    foreign: () => one('🔣 另一種語言', ['foreign'], h('small', {}, '台詞改成斜體的西洋字體（拉丁文）')),
    // 出拳：一直揮拳直到「停止出拳」；要有 xxx_0007_right-side-punch.png／punch02.png 的角色才看得到（目前只有溫特）
    punch: () => many('punch', '出拳', id => onOff(b.punch, id, '開始出拳', '停止出拳')),
    // 沙包破掉漏沙：只對沙包圖有用（js/story-scene.js 的 BAGS）；換成破掉的圖、破口一直漏沙
    leak: () => many('leak', '漏沙', id => onOff(b.leak, id, '破掉漏沙', '恢復原狀')),
    // 拉炮、吹笛：道具的圖、位置在 js/story-scene.js 的 PARTY；沒勾「手上拿著拉炮」「咬著吹笛」的人，這頁也會自動拿出來
    pop: () => many('pop', '拉炮', () => h('small', {}, '拉下去：碰一聲，彩帶從開口往上噴（拉過就變成空的拉炮）')),
    blow: () => many('blow', '吹笛', () => h('small', {}, '吹一下：吹笛伸直、嗶一聲（約 1 秒後捲回來）')),
    emote: () => many('emote', '情緒符號', id => choose(b.emote, id, [['anger', '💢 生氣（紅色青筋一跳一跳）'], ['sweat', '💧 慌張冒汗（汗滴往下滑）'], ['shade', '｜｜ 陰影線（嚇到、背脊發涼）'], ['drop', '💧 一顆汗滴（慢慢往下滴）'], ['beads', '💦 做夢冒的小汗珠（2～3 顆）'], ['shade+drop', '｜｜💧 陰影線＋一顆汗滴'], ['flower', '🌸 小花（開心、得意）'], ['sparkle', '✨ 閃亮亮'], ['flower+sparkle', '🌸✨ 小花＋閃亮亮'], ['smoke', '💨 頭頂冒煙（焦掉）'], ['question', '❓ 疑惑（頭上冒問號）'], ['tears', '😢 哭泣（眼淚沿著臉頰流下來）'], ['', '收掉']])),
    bubble: () => many('bubble', '泡泡框', id => txt(b.bubble, id, { placeholder: '頭上泡泡裡的心裡話；空白＝收掉（不清空會一直留著）', style: 'flex:1' })),
    tug: () => many('tug', '扯呆毛', id => h('span', { class: 'row' }, '被', choose(b.tug, id, [['', '（放手）'], ...actorOptions().filter(o => o[0] !== id)]), h('small', {}, '扯著呆毛，一下一下往上拉；選「放手」就停'))),
    carry: () => many('carry', '拿著', id => txt(b.carry, id, { placeholder: '圖片路徑；空白＝放下', style: 'flex:1' })),
    gun: () => many('gun', '持槍', id => onOff(b.gun, id, '拿槍預備', '放下槍')),
    shield: () => many('shield', '盾牌', id => onOff(b.shield, id, '舉盾（只有雷德）', '放下盾')),
    down: () => many('down', '倒地', id => onOff(b.down, id, '倒在地上', '爬起來')),
    charge: () => many('charge', '集氣', id => onOff(b.charge, id, '開始集氣（光圈、電火花）', '停止')),
    fight: () => many('fight', '打架', id => onOff(b.fight, id, '開始打（走到怪物旁第一下是衝撞，之後一直揮擊）', '停手')),
    monsterMove: () => mon('monsterMove', '怪物走位', id => xy(b.monsterMove, id, id + '在第 ' + (i + 1) + ' 頁走到哪')),
    monsterPose: () => mon('monsterPose', '怪物姿勢', id => choose(b.monsterPose, id, MONSTER_POSES)),
    monsterWander: () => mon('monsterWander', '繞著人走', id => h('span', { class: 'row' }, '在', choose(b.monsterWander, id, actorOptions()), h('small', {}, '身邊 1～1.5 格走來走去（換走位、姿勢或那個人被吞就停）'))),
    swallow: () => mon('swallow', '吞人', id => h('span', { class: 'row' }, '吞掉', choose(b.swallow, id, actorOptions()), h('small', {}, '撲過去一口吞進魚嘴（虱目魚小子）'))),
    preyKick: () => mon('preyKick', '嘴裡抽一下', () => h('small', {}, '被吞的人腳踢幾下、魚嘴冒一縷煙（還活著）')),
    spit: () => mon('spit', '吐出來', () => h('small', {}, '抖一下，把嘴裡的人吐在魚嘴前面（倒在地上）')),
    thunder: () => one('巨雷', ['thunder', 'thunderHold', 'thunderFade'], h('small', { style: 'flex-basis:100%' }, '雷劈在所有怪物身上＋大爆炸：畫面白黑閃、劇烈搖晃、掉碎石，怪物焦黑倒地（被吞的人還在嘴裡）'),
      '全白停', num(b, 'thunderHold', { min: .1, optional: true, placeholder: '0.35' }), '秒，再花', num(b, 'thunderFade', { min: .3, optional: true, placeholder: '3' }), '秒慢慢退掉'),
    camera: () => one('鏡頭', ['camera'], choose(b, 'camera', cameraOptions()), h('small', {}, '之後的頁也沿用')),
    screen: () => {
      const hd = { v: b.screen };
      one('黑幕', ['screen', 'screenFade', 'screenFree'], choose(hd, 'v', [['black', '畫面漸漸變黑'], ['clear', '從黑幕亮回來']], { parse: v => { b.screen = v; return v; } }),
        '花', num(b, 'screenFade', { min: .1, optional: true, placeholder: '2' }), '秒', chk(b, 'screenFree', '變暗途中也能翻頁', { rerender: false }));
    },
    card: () => one('介紹卡', ['card'], h('small', {}, '從右邊滑出一張介紹卡（翻下一頁收起來）'), h('div', { style: 'display:grid;gap:4px;width:100%' },
      txt(b.card, 'image', { placeholder: '圖片，例如 images/monster/milkfish-kid/milkfish-kid-front.png' }), txt(b.card, 'subtitle', { placeholder: '小標（例如 A級異質體 NO.727）' }),
      txt(b.card, 'title', { placeholder: '名字（大字）' }), txt(b.card, 'text', { placeholder: '說明' }))),
    // 數值條：右上角的小面板（例如負荷率），數字從現在的值慢慢跳到這頁的值；收掉＝meter: false
    meter: () => {
      const hd = { v: b.meter ? 'show' : 'hide' };
      one('數值條', ['meter'], choose(hd, 'v', [['show', '顯示／改數字'], ['hide', '收掉']], { parse: v => { b.meter = v === 'show' ? (b.meter || { label: '負荷率', value: 50, line: 80 }) : false; return v; } }),
        b.meter && h('span', { class: 'row', style: 'flex-basis:100%' }, '名稱', txt(b.meter, 'label', { placeholder: '負荷率', style: 'width:80px' }), '數字', num(b.meter, 'value', { min: 0, step: 1 }), '%，警戒線', num(b.meter, 'line', { min: 0, step: 1, optional: true, placeholder: '不畫' }),
          '%，花', num(b.meter, 'secs', { min: .05, step: .1, optional: true, placeholder: '1.2' }), '秒跳過去'),
        h('small', { style: 'flex-basis:100%' }, '一直留到某頁選「收掉」；疏導時填比較小的數字、比較長的秒數，就會慢慢往下降'));
    },
    // 紀錄表：一行一行跳出來；每行用「｜」分欄（例如「11 月｜名額轉讓｜→ 路德」，第二欄是紅字）
    records: () => {
      const hd = { v: b.records ? 'show' : 'hide' };
      const area = b.records && h('textarea', { rows: 4, placeholder: '一行一筆紀錄，用「｜」分欄，例如：11 月｜名額轉讓｜→ 路德', style: 'flex:1;min-width:220px',
        oninput: e => { b.records.rows = e.target.value.split('\n').filter(x => x.trim()); commit(false); } });
      if (area) area.value = (b.records.rows || []).join('\n');
      one('紀錄表', ['records'], choose(hd, 'v', [['show', '顯示'], ['hide', '收掉']], { parse: v => { b.records = v === 'show' ? (b.records || { title: '', rows: [] }) : false; return v; } }),
        b.records && h('span', { class: 'row', style: 'flex-basis:100%' }, '標題', txt(b.records, 'title', { placeholder: '例如 雷德・疏導紀錄', style: 'flex:1' }), '小字', txt(b.records, 'sub', { optional: true, placeholder: '例如 近六個月', style: 'width:110px' })), area,
        h('small', { style: 'flex-basis:100%' }, '每一行隔 0.35 秒跳出來，一直留到某頁選「收掉」'));
    },
    // 過場字卡：黑底，中間一行小字＋一行大字慢慢浮出（跟新手區開場的「同一時間」一樣），翻到下一頁就淡出
    caption: () => one('過場字卡', ['caption'], h('span', { class: 'row', style: 'flex-basis:100%' }, '小字', txt(b.caption, 0, { placeholder: '例如 同一時間', style: 'width:110px' }), '大字', txt(b.caption, 1, { placeholder: '例如 Y25區入口', style: 'flex:1' })),
      h('small', { style: 'flex-basis:100%' }, '黑底蓋住整個畫面，翻到下一頁就淡出；這頁沒台詞時不會跳出對話框；下一頁換鏡頭會直接切過去')),
    // 放大顯示一張圖（例如注音符號表）、寫字的紙（一個字一個字寫出來）：都會一直留著，直到某一頁清空
    circle: () => one('⭕ 黑幕上的魔法陣', ['circle'], txt(b, 'circle', { placeholder: 'images/德林小屋/time_circle_drift.png（空白＝收掉）', style: 'flex:1;min-width:240px' }),
      h('small', {}, '淡淡地疊在黑幕、漂流漩渦上面，慢慢倒著轉；一直留著，直到某一頁清空。圖要先去白底（線條變成淡色、背景透明）')),
    spell: () => one('🔮 黑幕上的咒語', ['spell'], txt(b, 'spell', { placeholder: '例如 Memoriae evanescant sicut nubes in vento,', style: 'flex:1;min-width:260px' }),
      h('small', {}, '不用對話框，字浮在黑幕中間，後面淡淡的魔法陣慢慢轉；下一頁沒有咒語就收掉。通常先用「黑幕」變黑，再配「自動翻頁」')),
    picture: () => one('🖼 放大顯示一張圖', ['picture'], txt(b, 'picture', { placeholder: 'images/回憶場景/檔名.png（空白＝收掉）', style: 'flex:1;min-width:220px' }), h('small', {}, '一直留著，直到某一頁清空')),
    paper: () => one('✍ 寫字的紙', ['paper', 'paperInstant'], txt(b, 'paper', { placeholder: '要寫的字或圖片路徑（空白＝收掉）', style: 'width:220px' }), choose(b, 'paperInstant', [['', '一個字一個字寫'], ['true', '整段一次出現（手寫紙條圖用這個，tools/make-handwriting.py 產生）']], { optional: true, parse: v => v === 'true' }), h('small', {}, '一個字一個字寫出來；填圖片路徑（.png）就把那張圖貼在紙上慢慢寫出來；一直留著，直到某一頁清空')),
    filter: () => one('回想濾鏡', ['filter'], choose(b, 'filter', [...(typeof StoryFilterEditor !== 'undefined' ? StoryFilterEditor.options() : [['memory', '泛黃回想（四邊亮邊）']]), ['', '收掉']]), h('small', {}, '慢慢淡入淡出，一直留到收掉；對話框不受影響。顏色和效果在「🎞️ 濾鏡」分頁調')),
    door: () => one('自動門', ['door'], choose(b, 'door', [['open', '打開'], ['close', '關上'], ['lock', '上鎖（關上，有人經過也不開）'], ['unlock', '解鎖（恢復有人經過自動開，例如刷卡後）']])),
    // 電梯門：離現在鏡頭最近的那台電梯，跟遊戲裡一樣的開關門動畫
    elevator: () => one('電梯門', ['elevator'], choose(b, 'elevator', [['open', '打開'], ['close', '關上']]), h('small', {}, '離現在鏡頭最近的那台電梯')),
    // 鏡頭跟著人：鏡頭一路跟著這個人走（遠近照目前的鏡頭）；之後再「換鏡頭」就不跟了
    follow: () => one('鏡頭跟著人', ['follow'], choose(b, 'follow', [['', '（不跟了）'], ...actorOptions()]), h('small', {}, '一路跟著走；之後再「換鏡頭」就不跟了')),
    redFlash: () => one('閃紅暈＋畫面錯位', ['redFlash'], h('small', {}, '這頁一開始畫面四周閃紅、橫條亂錯開一下，很快消失（打中人的瞬間用；數字在 js/story-warp.js 的 WARP.redFlash／glitch）')),
    bloodSplat: () => one('畫面濺血', ['bloodSplat'], num(b, 'bloodSplat', { min: 1, step: 1 }), h('small', {}, '畫面上隨機位置濺幾攤血，停一下再慢慢淡掉（WARP.splat）；全黑時也看得到')),
    blood: () => {   // 地上的血滴（js/story-scene.js 的 makeFloorBlood）：每攤「欄,列,大小」，用分號隔開
      const hd = { v: Array.isArray(b.blood) ? b.blood.map(p => p.join(',')).join('; ') : '' };
      one('地上的血滴', ['blood'], txt(hd, 'v', { placeholder: '52.5,12,1.3; 51.7,11.7,0.6（空白＝擦掉）', style: 'flex:1;min-width:260px', after: v => {
        const list = v.split(/[;；]/).map(t => t.split(/[,，\s]+/).filter(Boolean).map(Number)).filter(p => p.length >= 2 && p.every(Number.isFinite));
        b.blood = list.length ? list : false;
      } }), h('small', {}, '每攤：欄,列,大小（1 左右＝一小攤，旁邊會濺幾滴），畫在地上、人的下面；顏色跟柯林回憶一樣'));
    },
    warp: () => {   // 畫面扭曲（js/story-warp.js）：畫面本身歪掉＋流動紋路＋灰綠色＋偶爾晃一下
      const hd = { v: b.warp === false || b.warp === 0 ? 'off' : 'on' };
      one('畫面扭曲', ['warp'], choose(hd, 'v', [['on', '畫面慢慢扭曲（波浪、流動紋路、偶爾晃一下）'], ['off', '扭曲慢慢消失']], { parse: v => { b.warp = v === 'on'; return v; } }),
        h('small', {}, '用在角色感到噁心、暈眩的時候；樣子的數字在 js/story-warp.js 的 WARP'));
    },
    drift: () => {
      const hd = { v: b.drift === false || b.drift === 0 ? 'off' : 'on' };
      one('漂流', ['drift'], choose(hd, 'v', [['on', '黑幕上浮現灰色漩渦（慢慢轉、扭曲、偶爾晃一下出現錯影）'], ['off', '漩渦慢慢消失']], { parse: v => { b.drift = v === 'on'; return v; } }),
        h('small', {}, '通常先用「黑幕」讓畫面變黑，再打開漂流；樣子的數字在 js/story-drift.js 的 DRIFT'));
    },
    confetti: () => {
      const hd = { v: b.confetti ? 'on' : 'off' };
      one('彩帶', ['confetti'], choose(hd, 'v', [['on', '天上開始飄彩帶'], ['off', '停止（已經在飄的會飄完）']], { parse: v => { b.confetti = v === 'on'; return v; } }));
    },
    banner: () => {
      const area = h('textarea', { rows: 2, placeholder: '畫面中間的大字；可以換行，最後一行最大（空白＝收掉）', style: 'flex:1;min-width:200px', oninput: e => { b.banner = e.target.value; commit(false); } });
      area.value = b.banner || '';
      one('大字', ['banner', 'bannerDelay', 'bannerStyle'], area, h('span', { class: 'row' }, '翻到這頁', num(b, 'bannerDelay', { min: 0, step: .1, optional: true, placeholder: '0' }), '秒後才壓出來（例如先等黑幕變黑）'),
        h('span', { class: 'row' }, '字的樣式', choose(b, 'bannerStyle', [['', '一般（黃字粉紅影子）'], ['rainbow', '🌈 彩虹字（很俗的文字藝術風）']], { optional: true, rerender: false })),
        h('small', { style: 'flex-basis:100%' }, '像蓋章一樣壓在畫面正中間，蓋在黑幕上面，劇情結束後也一直留著（結束畫面只留按鈕）；某頁清空就收掉；這頁沒台詞時不會跳出對話框'));
    },
    heal: () => {
      const hd = { v: b.heal === false ? 'stop' : 'start' };
      one('治療光', ['heal'], choose(hd, 'v', [['start', '開始'], ['stop', '停止']], { parse: v => { b.heal = v === 'start' ? healPair(s) : false; return v; } }),
        b.heal && h('span', { class: 'row' }, choose(b.heal, 'from', actorOptions()), '替', choose(b.heal, 'to', actorOptions()), '治療（光點）'));
    },
    // 鏡頭晃一下：關門「砰」、撞到東西的那一下；數字＝晃多大（像素）
    // 離場音效：這頁「離場」的人真的走到、開始消失的那一刻才播（例如關門聲）；人還在路上就翻頁也不會先響
    exitSfx: () => one('離場音效', ['exitSfx'], txt(b, 'exitSfx', { list: 'sfxList', placeholder: '例如 door', style: 'width:150px' }), h('small', {}, '這頁離場的人走進門那一刻才播')),
    shake: () => one('鏡頭晃一下', ['shake'], num(b, 'shake', { min: 1, step: 1 }), h('small', {}, '晃多大（像素；關門大約 4、爆炸大約 8）')),
    // 循環音效：翻到這頁時改成這個音量（0＝慢慢停掉；還沒在播的會開始播），js/story-ambient.js
    loops: () => one('循環音效', ['loops'], h('span', { class: 'row', style: 'flex-wrap:wrap;flex:1' }, ...loopRows(b, '（0＝慢慢停掉）'))),
    // 冒蒸氣：劇情設定裡冒蒸氣的地方、或頭上冒熱氣的人／東西，這頁開始冒或停
    steam: () => {
      const opts = [...(s.steam || []).map(sp => [sp.id ?? sp.at.join(','), '♨️ ' + (sp.id ?? sp.at.join(','))]), ...s.actors.map(a => [a.id, a.name || a.id])];
      const map = b.steam;
      one('冒蒸氣', ['steam'], h('span', { class: 'row', style: 'flex-wrap:wrap;flex:1' },
        ...Object.keys(map).map(id => h('span', { class: 'row', style: 'flex-basis:100%' },
          h('select', { onchange: e => { const v = e.target.value; if (v in map) { commit(); return; } const n = {}; for (const [k, x] of Object.entries(map)) n[k === id ? v : k] = x; b.steam = n; commit(); } }, opts.map(([v, t]) => h('option', { value: v, ...(v === id ? { selected: true } : {}) }, t))),
          onOff(map, id, '開始冒', '停'),
          h('button', { type: 'button', class: 'small danger', onclick: () => { delete map[id]; if (!Object.keys(map).length) delete b.steam; commit(); } }, '×'))),
        h('button', { type: 'button', class: 'small', onclick: () => { const id = opts.map(o => o[0]).find(k => !(k in map)); if (id == null) { status('每個都已經有了', true); return; } map[id] = true; commit(); } }, '＋'),
        h('small', { style: 'flex-basis:100%' }, '冒蒸氣的地方在「⚙️ 劇情設定 → ♨️」點；人／東西頭上冒熱氣在角色設定勾')));
    },
    // 換物件圖：地圖上某種物件改畫成另一張（例如湯煮好了，火爐換回沒有鍋子的）；選「換回原本的圖」＝恢復
    stampSwap: () => one('換物件圖', ['stampSwap'], h('span', { class: 'row', style: 'flex-wrap:wrap;flex:1' }, ...swapRows(b, true))),
    sfx: () => one('音效', ['sfx', 'sfxVolume'], txt(b, 'sfx', { list: 'sfxList', placeholder: '翻到這頁時播', style: 'width:150px' }),
      '音量', num(b, 'sfxVolume', { min: 0, step: .1, optional: true, placeholder: '1' }), h('button', { type: 'button', class: 'small', onclick: () => testSfx(b.sfx, b.sfxVolume) }, '▶ 試聽')),
    bgm: () => {
      const hd = { v: b.bgm ? 'change' : 'stop' };
      one('音樂', ['bgm', 'bgmDelay', 'bgmFadeOut', 'bgmFadeIn', 'bgmVol'], choose(hd, 'v', [['change', '換成別首'], ['stop', '停掉']], { parse: v => { b.bgm = v === 'stop' ? '' : (b.bgm || 'music/'); return v; } }),
        b.bgm !== '' && bgmPicker(b),
        // 淡出／淡入秒數：空白＝預設（舊的 0.4 秒淡出、新的 1.5 秒淡入）；填 0＝直接切掉／直接全音量
        h('span', { class: 'row', style: 'flex-basis:100%' }, '現在的音樂花', num(b, 'bgmFadeOut', { min: 0, step: .1, optional: true, placeholder: '0.4' }), '秒淡出，',
          num(b, 'bgmDelay', { min: 0, optional: true, placeholder: '0' }), '秒後' + (b.bgm ? '播新的，花' : '（不放音樂）'),
          b.bgm ? num(b, 'bgmFadeIn', { min: 0, step: .1, optional: true, placeholder: '1.5' }) : null, b.bgm ? '秒淡入，音量' : null,
          // 新的音樂音量：空白＝劇情設定的音量（⚙️ 劇情設定 → 背景音樂）
          b.bgm ? num(b, 'bgmVol', { min: 0, step: .05, optional: true, placeholder: String(s.bgmVolume ?? .5) }) : null, b.bgm ? h('small', {}, '（0～1，空白＝劇情設定的音量）') : null));
    },
    // 音樂音量：不換歌，只把正在播的音樂調大／調小（花幾秒慢慢變過去），之後一直保持
    bgmLevel: () => {
      one('音樂音量', ['bgmLevel'], '現在的音樂音量改成', num(b.bgmLevel, 'vol', { min: 0, step: .05 }), h('small', {}, '（0～1）'), '，花', num(b.bgmLevel, 'secs', { min: 0, step: .1, optional: true, placeholder: '1' }), '秒慢慢變過去',
        h('small', { style: 'flex-basis:100%' }, '不換歌；之後每頁都保持這個音量，直到再換歌或再調一次'));
    },
    hush: () => {
      const hd = { v: b.hush ? 'on' : 'off' };
      one('槍聲', ['hush'], choose(hd, 'v', [['on', '變稀疏（安靜下來）'], ['off', '恢復']], { parse: v => { b.hush = v === 'on'; return v; } }));
    },
    portrait: () => one('頭像情緒', ['sweat', 'gloom', 'portraitFlip', 'portraitDark'], chk(b, 'sweat', '流汗', { rerender: false }), chk(b, 'gloom', '陰沉線條', { rerender: false }), chk(b, 'portraitFlip', '上下顛倒', { rerender: false }),
      h('span', { class: 'row', style: 'font-size:12px' }, '壓黑', num(b, 'portraitDark', { min: 0, step: .05, optional: true, placeholder: '0' }), h('small', {}, '（0～1）'))),
    // 分支：label＝這頁的名字（選項跳過來用）；stop＝這頁之後就結束（分支的最後一頁）
    label: () => one('分支', ['label', 'stop'], '這頁的名字', txt(b, 'label', { placeholder: '例如 stay', style: 'width:110px' }), chk(b, 'stop', '這頁之後就結束劇情（分支的最後一頁）', { rerender: false })),
    choices: () => {
      const box = h('div', { class: 'act' }, h('b', {}, '選項'));
      b.choices.forEach((c, j) => box.append(h('span', { class: 'row', style: 'width:100%' }, (j + 1) + '.', txt(c, 'text', { placeholder: '按鈕上的字', style: 'flex:1' }),
        '跳到', choose(c, 'goto', [['', '下一頁'], ...labels.map(l => [l, l])], { optional: true }), '結果', txt(c, 'outcome', { optional: true, placeholder: '例如 stay', style: 'width:80px' }),
        h('button', { type: 'button', class: 'small danger', onclick: () => { b.choices.splice(j, 1); if (!b.choices.length) delete b.choices; commit(); } }, '×'),
        h('span', { style: 'flex-basis:100%;display:flex;gap:6px;padding-left:18px;font-size:12px' }, '說明', txt(c, 'note', { optional: true, placeholder: '按鈕下面的小字：選了會怎樣（空白＝不寫）', style: 'flex:1' })))));
      box.append(h('button', { type: 'button', class: 'small', onclick: () => { b.choices.push({ text: '' }); commit(); } }, '＋ 選項'),
        h('small', {}, '台詞打完字後出現按鈕，選了才往下；「結果」交給遊戲決定接下來怎麼走（js/story-triggers.js）'));
      acts.append(box);
    },
    auto: () => one('自動翻頁', ['auto'], '台詞出完後再停', num(b, 'auto', { min: 0 }), '秒，自己翻到下一頁', h('small', {}, '這頁玩家點了也不會翻頁；有「等他走到」會先等人走到才開始數')),
    end: () => one('自動結束', ['end'], '這頁', num(b, 'end', { min: 0 }), '秒後自動結束劇情'),
  };
  for (const [, items] of ACT_MENU) for (const [key] of items) if (beatHas(b, key)) ROW[key]();
  return h('div', { class: 'beat-body' },
    dl, h('div', { class: 'row' }, h('label', { class: 'f', style: 'flex:1', title: '空白＝旁白' }, '說話者', txt(b, 'speaker', { list: 'speakerList', rerender: true, placeholder: '旁白' })),
      h('label', { class: 'f', title: '翻到這頁後，先讓畫面演幾秒才出現文字（不會自動翻頁）' }, '等幾秒', num(b, 'wait', { min: 0 })),
      h('label', { class: 'f', title: '空白＝預設：一般台詞 17、大喊 23' }, '字體大小', num(b, 'textSize', { min: 8, step: 1, optional: true, placeholder: b.shout && Object.values(b.shout).some(Boolean) ? '23' : '17' }))),
    h('label', { class: 'f' }, '台詞', text),
    acts,
    addActMenu(s, b, i),
    h('div', { class: 'row', style: 'margin-top:6px' },
      h('button', { type: 'button', class: 'small', title: '上移', disabled: i === 0, onclick: () => { [s.beats[i - 1], s.beats[i]] = [s.beats[i], s.beats[i - 1]]; beatSel = i - 1; commit(); } }, '↑'),
      h('button', { type: 'button', class: 'small', title: '下移', disabled: i === s.beats.length - 1, onclick: () => { [s.beats[i + 1], s.beats[i]] = [s.beats[i], s.beats[i + 1]]; beatSel = i + 1; commit(); } }, '↓'),
      h('button', { type: 'button', class: 'small', title: '在這頁下面插入一頁', onclick: () => { s.beats.splice(i + 1, 0, { speaker: b.speaker || '', text: '', wait: .3 }); beatSel = i + 1; commit(); } }, '＋ 插入'),
      h('button', { type: 'button', class: 'small danger', disabled: s.beats.length <= 1, onclick: () => { s.beats.splice(i, 1); beatSel = Math.min(i, s.beats.length - 1); commit(); } }, '刪除這頁'),
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'small primary', onclick: () => preview(i + 1) }, '▶ 從這頁預覽')));
}
// 音樂選單：有清單就用下拉選單選（顯示 music/ 後面的路徑）；讀不到清單才退回手打；不在清單裡的檔名會標「找不到」
function bgmPicker(b) {
  const test = h('button', { type: 'button', class: 'small', onclick: () => testPageBgm(b.bgm) }, '▶ 試聽');
  if (!BGM_FILES) return h('span', { class: 'row' }, txt(b, 'bgm', { placeholder: 'music/資料夾/檔名.mp3', style: 'width:220px' }), test);
  const opts = [['music/', '— 選一首 —'], ...BGM_FILES.map(f => [f, f.replace(/^music\//, '')])];
  const sel = choose(b, 'bgm', opts, { rerender: true }); sel.style.maxWidth = '260px';
  const missing = b.bgm && b.bgm !== 'music/' && !BGM_FILES.includes(b.bgm);
  return h('span', { class: 'row' }, sel, test, missing && h('small', { style: 'color:#ff8a80' }, '找不到這個檔案，請重新選一首'));
}
const healPair = s => ({ from: s.actors[1]?.id || s.actors[0]?.id || '', to: s.actors[0]?.id || '' });
// 「＋ 加演出」選單：按類別列出全部演出；不能加的（沒有角色、每個人都加過、這頁已經有了）變灰並說明原因
// 來回走的預設兩端：這個人一開始站的位置左右各 1.5 格
// 地圖上能坐的椅子（不含床）：[ '欄,列', 名字 ]
// 劇情的燈：[欄, 列, 半徑, 顏色, 多濃, 混合方式, 一明一暗秒數]。改其他欄位時，把「一明一暗」留著（前面空的欄位補預設值）
function keepPulse(n, cur) {
  if (!(Number(cur[6]) > 0)) { while (n.length > 3 && (n[n.length - 1] == null || n[n.length - 1] === '')) n.length--; return n; }
  n = n.slice(); n[3] = n[3] || ''; n[4] = n[4] ?? .5; n[5] = n[5] || ''; n[6] = Number(cur[6]); return n;
}
function chairOptions() { return bedStamps(curMap()).filter(st => !/bed/i.test(st.id)).map(st => [st.c + ',' + st.r, seatName(st)]); }
function firstChair() { const o = chairOptions()[0]; return o ? o[0].split(',').map(Number) : ''; }
function pacePoints(s, id) { const a = s.actors.find(x => x.id === id), p = a?.at || [5, 5]; return [[r1(p[0] - 1.5), p[1]], [r1(p[0] + 1.5), p[1]]]; }
function addActMenu(s, b, i) {
  const menu = h('details', { class: 'addmenu' }, h('summary', { title: '同一個人一頁只能有一筆同類的演出；從選單加會先給還沒有的人，再用左邊的選單換人。' }, '＋ 加演出'));
  const add = key => {
    menu.open = false;
    if (key in PICK_ACTS) {
      const isMon = key === 'monsterMove', id = (isMon ? s.monsters.map(m => m.id) : s.actors.map(a => a.id)).find(x => !(b[key] && x in b[key]));
      setPick({ label: (isMon ? id : actorName(id)) + '在第 ' + (i + 1) + ' 頁' + PICK_ACTS[key] + '（加好後可以換' + (isMon ? '別隻' : '人') + '）', fn: q => { (b[key] = b[key] || {})[id] = q; } });
      return;
    }
    if (ACTOR_ACTS.includes(key)) { const id = s.actors.find(a => !(b[key] && a.id in b[key])).id; (b[key] = b[key] || {})[id] = key === 'tug' ? (s.actors.find(a => a.id !== id)?.id || '') : key === 'pace' ? pacePoints(s, id) : key === 'sit' ? firstChair() : ACT_DEFAULT[key]; }   // 扯呆毛：先給另一個人當扯的人
    else if (MONSTER_ACTS.includes(key)) { const id = s.monsters.find(m => !(b[key] && m.id in b[key])).id; (b[key] = b[key] || {})[id] = key in ACT_DEFAULT ? ACT_DEFAULT[key] : s.actors[0]?.id || ''; }
    else ({
      thunder: () => { b.thunder = true; }, camera: () => { b.camera = beatCamera(i); }, screen: () => { b.screen = 'black'; }, shake: () => { b.shake = 4; },
      card: () => { b.card = { image: '', subtitle: '', title: '', text: '' }; }, door: () => { b.door = 'open'; }, elevator: () => { b.elevator = 'open'; }, follow: () => { b.follow = s.actors[0]?.id || ''; }, confetti: () => { b.confetti = true; }, warp: () => { b.warp = true; }, redFlash: () => { b.redFlash = true; }, bloodSplat: () => { b.bloodSplat = 1; }, blood: () => { b.blood = [[10, 10, 1]]; }, drift: () => { b.drift = true; }, spell: () => { b.spell = ''; }, circle: () => { b.circle = 'images/德林小屋/time_circle_drift.png'; }, banner: () => { b.banner = ''; }, caption: () => { b.caption = ['同一時間', '']; }, meter: () => { b.meter = { label: '負荷率', value: 50, line: 80 }; }, records: () => { b.records = { title: '', rows: [] }; }, filter: () => { b.filter = 'memory'; }, heal: () => { b.heal = healPair(s); },
      loops: () => { b.loops = { [Object.keys(s.loops || {})[0] || 'kitchenStove']: 0 }; }, steam: () => { const sp = (s.steam || [])[0]; b.steam = { [sp ? (sp.id ?? sp.at.join(',')) : (s.actors[0]?.id || '')]: false }; }, stampSwap: () => { b.stampSwap = {}; },
      sfx: () => { b.sfx = ''; }, exitSfx: () => { b.exitSfx = 'door'; }, bgm: () => { b.bgm = 'music/'; }, bgmLevel: () => { b.bgmLevel = { vol: .3, secs: 1 }; }, hush: () => { b.hush = true; }, portrait: () => { b.sweat = true; }, radio: () => { b.radio = true; }, phone: () => { b.phone = true; }, foreign: () => { b.foreign = true; }, picture: () => { b.picture = 'images/回憶場景/'; }, paper: () => { b.paper = ''; },
      play: () => { b.play = { who: s.actors[0]?.id || '', lamps: true }; b.text = b.text || ''; }, label: () => { b.label = ''; }, choices: () => { b.choices = [{ text: '' }]; }, auto: () => { b.auto = 1.5; }, end: () => { b.end = 2; },
    })[key]();
    commit();
  };
  const why = key => {   // 不能加的原因；可以加就回傳空字串
    if (ACTOR_ACTS.includes(key)) return !s.actors.length ? '還沒有主要角色' : s.actors.every(a => b[key] && a.id in b[key]) ? '每個人這頁都有了' : '';
    if (MONSTER_ACTS.includes(key)) return (key === 'swallow' || key === 'monsterWander') && !s.actors.length ? '還沒有主要角色' : s.monsters.every(m => b[key] && m.id in b[key]) ? '每隻怪物這頁都有了' : '';
    if (key === 'camera' && !Object.keys(s.cameras).length) return '還沒有鏡頭';
    if (key === 'play' && !s.actors.length) return '還沒有主要角色';
    if (key === 'door' && !s.door) return '先在「⚙️ 劇情設定」選會開關的自動門';
    return beatHas(b, key) ? '這頁已經有了' : '';
  };
  const body = h('div', { class: 'addmenu-body' });
  for (const [group, items] of ACT_MENU) {
    if (group === '怪物' && !s.monsters.length) continue;   // 這段劇情沒有怪物就不列
    body.append(h('div', { class: 'mgroup' }, h('small', {}, group), items.map(([key, name]) => { const w = why(key); return h('button', { type: 'button', class: 'small', disabled: !!w, title: w, onclick: () => add(key) }, name); })));
  }
  if (!s.monsters.length) body.append(h('p', { class: 'note', style: 'margin:4px 0 0' }, '怪物的演出要先在左邊放一隻怪物。'));
  menu.append(body);
  return menu;
}

// ---- 右邊：頭像 ----
function renderFaces() {
  const box = $('paneFaces'), s = scene(); box.innerHTML = ''; if (!s) return;
  box.append(h('p', { class: 'note' }, '說話者名字 → 對話框左邊用哪個角色圖的正面頭像。沒列出的名字和旁白不放頭像。'));
  for (const name of Object.keys(s.portraits)) {
    const img = h('img', { src: faceSrc(s.portraits[name]), style: 'width:36px;height:36px;image-rendering:pixelated;background:#0b1016;border-radius:6px' });
    box.append(h('div', { class: 'act', style: 'margin:4px 0' }, img,
      h('input', { type: 'text', value: name, style: 'width:90px', onchange: e => { const v = e.target.value.trim(); if (!v || s.portraits[v]) { renderFaces(); return; } const n = {}; for (const [k, x] of Object.entries(s.portraits)) n[k === name ? v : k] = x; s.portraits = n; commit(); } }),
      '→', txt(s.portraits, name, { list: 'spriteList', rerender: true }),
      h('button', { type: 'button', class: 'small danger', onclick: () => { delete s.portraits[name]; commit(); } }, '×')));
  }
  box.append(h('button', { type: 'button', class: 'small', onclick: () => { let n = 1; while (s.portraits['說話者' + n]) n++; s.portraits['說話者' + n] = 'mob_B'; commit(); } }, '＋ 頭像'));
}

// ---- 檢查：找不到的東西、站在不可穿透格裡 ----
function problems() {
  const s = scene(), m = curMap(), out = [];
  if (!s) return out;
  if (!m) { out.push(['找不到演出地圖「' + s.map + '」', null]); return out; }
  const ids = new Set(s.actors.map(a => a.id)), mons = new Set(s.monsters.map(x => x.id));
  const inWall = (p, text, key) => { if (p && isSolid(m, p)) out.push([text + '站在不可穿透的格子裡', key]); };
  const beds = bedStamps(m);
  const hasBed = bed => bed && beds.some(b => b.c === bed[0] && b.r === bed[1]);
  s.actors.forEach((a, i) => { if (a.bed) { if (!hasBed(a.bed)) out.push([(a.name || a.id) + '的床不在地圖上', 'actor:' + i]); } else inWall(a.at, a.name || a.id, 'actor:' + i); });
  if (ids.size !== s.actors.length) out.push(['有兩個主要角色的 id 一樣', null]);
  s.wounded.forEach((w, i) => { if (!hasBed(w.bed)) out.push(['傷員' + (i + 1) + '的床不在地圖上', 'wounded:' + i]); });
  s.monsters.forEach((x, i) => inWall(x.at, '怪物「' + x.id + '」', 'monster:' + i));
  s.shooters.forEach((x, i) => { inWall(x.at, '哨兵' + (i + 1), 'shooter:' + i); if (!mons.has(x.shoot)) out.push(['哨兵' + (i + 1) + '要打的怪物「' + (x.shoot || '') + '」不存在', 'shooter:' + i]); });
  s.medics.forEach((md, i) => { if (!md.route.length) out.push(['嚮導' + (i + 1) + '沒有停留點', 'medic:' + i]); md.route.forEach((st, j) => inWall(st.at, '嚮導' + (i + 1) + '第' + (j + 1) + '站', 'medic:' + i + ':' + j)); });
  if (!Object.keys(s.cameras).length) out.push(['至少要有一個鏡頭', null]);
  if (s.door && !(m.stamps || []).some(st => st.c === s.door[0] && st.r === s.door[1])) out.push(['自動門（' + s.door.join(', ') + '）不在地圖上', null]);
  s.actors.forEach((a, i) => { if (!a.bed && !a.sprite && !a.image) out.push([(a.name || a.id) + '沒有角色圖資料夾，也沒有單張圖', 'actor:' + i]); });
  if (s.explosions && !(s.explosions.max >= s.explosions.min)) out.push(['遠處爆炸的秒數：後面的數字要比前面大', null]);
  if (!s.beats.length) out.push(['至少要有一頁對話', null]);
  if (s.next && !data[s.next]) out.push(['演完要接著播的「' + s.next + '」不存在', null]);
  s.beats.forEach((b, i) => {
    const at = '第' + (i + 1) + '頁：', key = 'beat:' + i;
    if (b.camera && !s.cameras[b.camera]) out.push([at + '鏡頭「' + b.camera + '」不存在', key]);
    for (const c of b.choices || []) if (c.goto && !s.beats.some(x => x.label === c.goto)) out.push([at + '選項要跳到的「' + c.goto + '」沒有這頁', key]);
    if (b.choices?.some(c => !c.text)) out.push([at + '有選項沒寫按鈕上的字', key]);
    for (const k of ACTOR_ACTS) for (const id of Object.keys(b[k] || {})) if (!ids.has(id)) out.push([at + '找不到角色「' + id + '」', key]);
    for (const k of ['move', 'exit', 'place']) for (const [id, q] of Object.entries(b[k] || {})) if (isSolid(m, q)) out.push([at + actorName(id) + '的目標位置在不可穿透的格子裡', key]);
    for (const [id, list] of Object.entries(b.via || {})) (list || []).forEach((q, k) => { if (isSolid(m, q)) out.push([at + actorName(id) + '的第 ' + (k + 1) + ' 個經過點在不可穿透的格子裡', key]); });
    for (const k of MONSTER_ACTS) for (const id of Object.keys(b[k] || {})) if (!mons.has(id)) out.push([at + '找不到怪物「' + id + '」', key]);
    for (const [id, q] of Object.entries(b.monsterMove || {})) if (isSolid(m, q)) out.push([at + id + '的目標位置在不可穿透的格子裡', key]);
    for (const [id, who] of Object.entries(b.swallow || {})) if (!ids.has(who)) out.push([at + id + '要吞的角色「' + who + '」不存在', key]);
    for (const [id, who] of Object.entries(b.monsterWander || {})) if (!ids.has(who)) out.push([at + id + '要繞著走的角色「' + who + '」不存在', key]);
    if (b.door && !s.door) out.push([at + '要開關自動門，但劇情設定裡還沒選門', key]);
    if (b.play) {
      if (!ids.has(b.play.who)) out.push([at + '自由行動要操控的角色不存在', key]);
      if (!b.play.exit) out.push([at + '自由行動還沒設出口（走不出去）', key]);
      for (const [a1, a2] of [['fogL', 'fogR'], ['fogU', 'fogD']]) if (!!b.play[a1] !== !!b.play[a2]) out.push([at + '自由行動的濃霧要成對（左右、上下各一個），不然走不回來', key]);
      if (b.text) out.push([at + '自由行動的頁不會顯示台詞（台詞請放到前一頁）', key]);
    }
    for (const d of Object.values(b.face || {})) if (!DIRS.some(x => x[0] === d) && !s.points[d] && !ids.has(d)) out.push([at + '轉向的目標「' + d + '」不存在', key]);
    if (b.heal && (!ids.has(b.heal.from) || !ids.has(b.heal.to))) out.push([at + '治療的人不存在', key]);
    // 單張圖的路人（家屬背影）本來就沒有正面頭像，不用提醒
    if (b.speaker && b.speaker !== '？？？' && !s.portraits[b.speaker] && !s.actors.some(a => a.image && a.name === b.speaker)) out.push([at + '「' + b.speaker + '」沒有設定頭像（會不放頭像）', key]);
  });
  return out;
}
function renderChecks() {
  const box = $('checkList'); box.innerHTML = '';
  const list = problems();
  $('checkTitle').textContent = list.length ? '檢查（⚠ ' + list.length + ' 個問題）' : '檢查';
  if (!list.length) { box.append(h('div', { class: 'item ok' }, '✔ 沒有發現問題')); return; }
  for (const [text, key] of list) box.append(h('button', { type: 'button', class: 'item warn', onclick: () => {
    if (!key) return;
    if (key.startsWith('beat:')) { beatSel = Number(key.slice(5)); showTab('beats'); renderPanels(); drawSoon(); } else select(key);
  } }, '⚠ ' + text));
}

// ---- 分頁、預覽、存檔 ----
function showTab(t) {
  tab = t;
  for (const [id, name] of [['Beats', 'beats'], ['Obj', 'obj'], ['Faces', 'faces'], ['Scene', 'scene'], ['Filter', 'filter']]) { $('tab' + id).classList.toggle('on', name === t); $('pane' + id).hidden = name !== t; }
}
$('tabBeats').onclick = () => showTab('beats'); $('tabObj').onclick = () => { showTab('obj'); renderObj(); }; $('tabFaces').onclick = () => showTab('faces'); $('tabScene').onclick = () => showTab('scene');
$('tabFilter').onclick = () => { showTab('filter'); StoryFilterEditor.render($('paneFilter')); };   // 🎞️ 濾鏡：回憶濾鏡的顏色和效果（js/story-filter-editor.js）
function renderPanels() {
  renderScenes(); renderObjects(); renderObj(); renderBeats(); renderFaces(); renderChecks();
}
// ---- 專案檔在編輯器開著的時候被別人（例如 Claude）改過了 ----
// 這時編輯器記憶體裡還是舊資料：直接預覽或存檔會把舊的蓋回去（例如新加的 BGM 不見）。
// 重新整理頁面就會跟暫存自動合併（js/draft-sync.js），所以偵測到就提醒重新整理。
// fileKnown＝這頁知道的專案檔內容：打開時讀到的；按「💾 存到專案」存好後換成剛存的那份
// （以前一直拿打開時的那份比，存完再繼續改、切回這頁，就會誤以為檔案被別人改了而跳出提醒）
const parseScenesText = text => JSON.stringify(new Function(text.replace('const STORY_SCENES =', 'return ').replace(/;\s*$/, ''))());
let fileKnown = JSON.stringify(typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {});
function markStorySaved() { try { fileKnown = parseScenesText(storyExportText()); } catch (_) {} }   // 劇情編輯器.html 的 ProjectSave.attach（onSaved）存好後呼叫
async function fileChangedOnDisk() {
  try {   // 雙擊開啟（file://）讀不到檔案：當作沒變
    const now = parseScenesText(await (await fetch('data/story-scenes.js?t=' + Date.now(), { cache: 'no-store' })).text());
    if (now === fileKnown) return false;
    // 檔案跟這頁現在的內容一樣（例如剛按 💾 存到專案，或別的分頁存了一樣的東西）：不是別人改的，不用重新整理
    try { if (now === parseScenesText(storyExportText())) return false; } catch (_) {}
    return true;
  } catch (_) { return false; }
}
async function askReloadIfStale() {
  if (!(await fileChangedOnDisk())) return false;
  status('專案檔 data/story-scenes.js 有新的內容，請重新整理這頁（你的修改會自動合併保留）。', true);
  if (!confirm('專案檔 data/story-scenes.js 在這頁開著時被更新了（例如新加的 BGM 或演出）。\n\n現在重新整理編輯器嗎？你在這裡的修改會先存好，再跟新內容自動合併。')) return false;
  saveDraft(); location.reload(); return true;
}
window.addEventListener('focus', () => { askReloadIfStale(); });
async function preview(from = 1) {
  if (!scene()) return;
  const win = window.open('', 'story_preview');   // 先開視窗（點擊當下才不會被擋），確認檔案沒過期再載入預覽
  if (await askReloadIfStale()) { win?.close(); return; }
  saveDraft();
  const url = '塔防原型.html?storyPreview=' + encodeURIComponent(sceneId) + '&storyDraft=1' + (from > 1 ? '&storyFrom=' + from : '');
  if (win) win.location.href = url; else window.open(url, 'story_preview');
}
$('previewGame').onclick = () => preview(1);
$('exportFile').onclick = () => {
  const url = URL.createObjectURL(new Blob([storyExportText()], { type: 'text/javascript' }));
  const a = document.createElement('a'); a.href = url; a.download = 'story-scenes.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  status('已下載 story-scenes.js，放到 data/ 取代舊檔。');
};
$('resetFile').onclick = () => {
  if (!confirm('丟掉瀏覽器裡還沒存到專案的修改，改回 data/story-scenes.js 的內容？')) return;
  localStorage.removeItem(STORY_STORE); DraftSync.forget(STORY_STORE); loadData(true); sel = null; beatSel = 0; renderPanels(); drawSoon(); status('已從檔案重新載入。');
};

// ---- 啟動 ----
loadData(false);
renderPanels(); drawSoon();
