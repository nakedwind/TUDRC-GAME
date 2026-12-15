// ============================================================
//  塗鴉筆：在牆上、地板、固定的物品上畫記號（永久留在那張地圖上）
//  ・塗鴉筆只有一種（data/supplies.js 的 graffiti），在地上、置物櫃撿到，後室商店也有賣。
//  ・背包按「使用」→ 選顏色（紅、藍、黑）和圖案 → 滑鼠帶著預覽，點溫特附近的牆／地板／物品畫上去（右鍵或 Esc 取消）。畫一個用掉一支筆。
//  ・上次選的顏色會記住（GRAFFITI_COLOR_KEY），下次打開直接是那個顏色。
//  ・不能畫在會動、會壞、會變形的東西上：玩家蓋的建築、油桶、門、可以炸開的牆。
//  ・擦掉：走到塗鴉旁邊按空白鍵「擦掉塗鴉」，站著不動擦一下就消失。
//  ・圖案素材只有紅色一份（images/塗鴉筆/），藍、黑是程式換顏色。
//  ・存檔：localStorage（GRAFFITI_KEY），依地圖分開存。
//  ・自訂圖案：選圖案的視窗按「＋ 自己畫」，在 24×24 的小格子上畫（左鍵畫、右鍵擦），存起來之後跟內建圖案一起列出來。
//    存在 localStorage（GRAFFITI_CUSTOM_KEY），開新遊戲也會留著。畫到地圖上的塗鴉會自己帶一份圖案，刪掉自訂圖案也不會不見。
// ============================================================
const GRAFFITI = {
  dir: 'images/塗鴉筆/',
  symbols: [   // 圖案（順序＝選單排列）
    { id: 'arrow-up', name: '上' }, { id: 'arrow-down', name: '下' }, { id: 'arrow-left', name: '左' }, { id: 'arrow-right', name: '右' },
    { id: 'circle', name: '圈' }, { id: 'cross', name: '叉' }, { id: 'triangle', name: '三角' }, { id: 'exclaim', name: '驚嘆號' },
    { id: 'smile', name: '笑臉' }, { id: 'sad', name: '哭臉' }, { id: 'help', name: 'HELP' },
  ],
  colors: { red: null, blue: '#3f7cff', black: '#1c1e22' },   // 可以選的顏色（順序＝選單排列）；null＝用原圖的紅色
  colorNames: { red: '紅', blue: '藍', black: '黑' },
  scale: 1.5,          // 畫在地圖上放大幾倍（素材很小）
  wallSlack: 10,       // 隔壁那塊牆的前後位置差幾像素以內，算同一面牆（塗鴉畫在接縫上才不會被切掉一半）
  reach: 2.5,          // 離溫特幾格內才畫得到
  eraseReach: 1.8,     // 離塗鴉幾格內可以擦
  eraseTime: 1,        // 擦掉要站著幾秒
  lockerChance: .4,    // 打開置物櫃找到塗鴉筆的機率（沒有指定內容的置物櫃）
  red: '#df0d0d',      // 原圖的紅色（自訂圖案畫紅色時用）
  customSize: 24,      // 自訂圖案的格子數（24×24，跟內建圖案差不多大）
  customMax: 8,        // 最多存幾個自訂圖案
};
const GRAFFITI_KEY = 'tudrc_graffiti_v1';
const GRAFFITI_PEN = 'graffiti';   // 塗鴉筆的物品 id（以前的紅／藍／黑三支筆，讀檔時會換成這一支，js/save.js）
const GRAFFITI_COLOR_KEY = 'tudrc_graffiti_color_v1';
let graffitiColor = 'red';   // 現在選的顏色
try { const c = localStorage.getItem(GRAFFITI_COLOR_KEY); if (c && c in GRAFFITI.colors) graffitiColor = c; } catch (_) {}
const graffitiColorHex = c => GRAFFITI.colors[c] || GRAFFITI.red;
let graffitiData = {};
try { const d = JSON.parse(localStorage.getItem(GRAFFITI_KEY) || '{}'); if (d && typeof d === 'object') graffitiData = d; } catch (_) {}
function saveGraffiti() { try { localStorage.setItem(GRAFFITI_KEY, JSON.stringify(graffitiData)); } catch (_) {} graffitiCache = null; }
const graffitiMapId = () => (MAP && (MAP.id || MAP.name)) || 'map';
const graffitiHere = () => graffitiData[graffitiMapId()] || (graffitiData[graffitiMapId()] = []);

// ---- 圖片：原圖＋換色後的版本 ----
const graffitiImgs = {}, graffitiTinted = {};
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => { for (const s of GRAFFITI.symbols) { const img = new Image(); img.src = GRAFFITI.dir + s.id + '.png'; graffitiImgs[s.id] = img; } });   // 排進背景隊伍，不擋開場（js/asset-gate.js）
function graffitiImage(sym, color) {
  const img = graffitiImgs[sym]; if (img && !img.naturalWidth && typeof AssetGate !== 'undefined') AssetGate.need(img); if (!img || !img.complete || !img.naturalWidth) return null;
  const tint = GRAFFITI.colors[color]; if (!tint) return img;
  const key = sym + ':' + color; if (graffitiTinted[key]) return graffitiTinted[key];
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height);
  return (graffitiTinted[key] = c);
}
// ---- 自訂圖案：每格 1 個位元，存成 16 進位字串（24×24＝144 個字）----
const GRAFFITI_CUSTOM_KEY = 'tudrc_graffiti_custom_v1';
let graffitiCustom = [];   // [{ id, p }]
try { const d = JSON.parse(localStorage.getItem(GRAFFITI_CUSTOM_KEY) || '[]'); if (Array.isArray(d)) graffitiCustom = d.filter(c => c && typeof c.p === 'string'); } catch (_) {}
function saveGraffitiCustom() { try { localStorage.setItem(GRAFFITI_CUSTOM_KEY, JSON.stringify(graffitiCustom)); } catch (_) {} }
function graffitiBitsToHex(bits) {
  let s = '';
  for (let i = 0; i < bits.length; i += 4) s += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | (bits[i + 3] | 0)).toString(16);
  return s;
}
function graffitiHexToBits(hex) {
  const n = GRAFFITI.customSize * GRAFFITI.customSize, bits = new Uint8Array(n);
  for (let i = 0; i < n; i++) bits[i] = (parseInt(hex[i >> 2] || '0', 16) >> (3 - (i & 3))) & 1;
  return bits;
}
const graffitiCustomImgs = {};
function graffitiCustomImage(hex, color) {
  const key = hex + ':' + color; if (graffitiCustomImgs[key]) return graffitiCustomImgs[key];
  const n = GRAFFITI.customSize, bits = graffitiHexToBits(hex);
  let x0 = n, y0 = n, x1 = -1, y1 = -1;   // 只留有畫的範圍（位置才會對準滑鼠）
  for (let i = 0; i < bits.length; i++) if (bits[i]) { const x = i % n, y = (i / n) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
  const x = c.getContext('2d'); x.fillStyle = GRAFFITI.colors[color] || GRAFFITI.red;
  for (let i = 0; i < bits.length; i++) if (bits[i]) x.fillRect(i % n - x0, ((i / n) | 0) - y0, 1, 1);
  return (graffitiCustomImgs[key] = c);
}
// 塗鴉用的圖：自訂的（g.p）或內建的（g.s）
const graffitiMarkImage = g => g.p ? graffitiCustomImage(g.p, g.c) : graffitiImage(g.s, g.c);

function drawGraffitiMark(ctx, g, alpha = 1) {
  const img = graffitiMarkImage(g); if (!img) return;
  const w = img.width * GRAFFITI.scale, h = img.height * GRAFFITI.scale;
  ctx.save(); ctx.globalAlpha = alpha * .92; ctx.imageSmoothingEnabled = false;   // 稍微透一點，像漆在表面上
  ctx.drawImage(img, Math.round(g.x - w / 2), Math.round(g.y - h / 2), Math.round(w), Math.round(h));
  ctx.restore();
}

// ---- 畫在什麼東西上：找滑鼠點的位置最上面的立體物（牆、櫃子…），沒有就是地板 ----
const stampToken = s => [s.id, s.c, s.r, s.ox || 0, s.oy || 0].join('|');
const occToken = it => it.kind === 'stamp' ? 's:' + stampToken(it.stamp) : 'c:' + MAP_LAYER_ORDER[it.li] + ':' + it.c + ',' + it.r;
function graffitiSurfaceAt(x, y) {
  // 玩家蓋的建築、地圖上的障礙物（油桶等）：不能畫
  for (const o of G.obstacles || []) {
    if (o.isBase) continue;   // 營地：當地板畫
    const x0 = o.c * CELL, y0 = o.r * CELL, x1 = x0 + (o.w || 1) * CELL, y1 = y0 + (o.h || 1) * CELL;
    if (x >= x0 && x < x1 && y >= y0 && y < y1) return { bad: '這個東西會被破壞，不能畫' };
  }
  let best = null, bestRank = -Infinity;
  for (const it of typeof mapOccluders === 'function' ? mapOccluders() : []) {
    if (x < it.x0 || x >= it.x1 || y < it.y0 || y >= it.y1) continue;
    if (it.kind === 'cell' && G.mapDestroyed.has(MAP_LAYER_ORDER[it.li] + ':' + it.c + ',' + it.r)) continue;
    if (it.kind === 'stamp' && G.mapDestroyed && G.mapDestroyed.has(it.stamp)) continue;
    const rank = it.y * 100 + it.li;   // 最後畫的那個（最前面）
    if (rank > bestRank) { best = it; bestRank = rank; }
  }
  if (best && best.kind === 'stamp') {
    const s = best.stamp, t = mapTileById(s.id) || {};
    if (t.baseHp) return { on: null };   // 營地：當地板畫（營地範圍很大，跟著它排前後會蓋到營地裡的人）
    if (typeof breakableWallSpec === 'function' && breakableWallSpec(s)) return { bad: '這面牆好像會塌，不能畫' };   // 可炸開的牆（含裂縫牆，js/breakable-walls.js）
    if (typeof mapDoors !== 'undefined' && mapDoors.some(d => d.stamp === s)) return { bad: '門會打開，不能畫' };
    if (typeof isElevatorStamp === 'function' && isElevatorStamp(s)) return { bad: '這裡不能畫' };
  }
  if (best) return { on: occToken(best) };
  const [c, r] = cellAt(x, y);
  if (!inGrid(c, r) || !hasImageAt(c, r)) return { bad: '這裡沒有地方可以畫' };
  if (typeof inHiddenArea === 'function' && inHiddenArea(x, y)) return { bad: '這裡沒有地方可以畫' };
  return { on: null };   // 地板
}

// ---- 每幀：把塗鴉分成「地板」和「跟著物品排前後」兩種 ----
let graffitiCache = null;
function graffitiLists() {
  if (graffitiCache && graffitiCache.map === MAP) return graffitiCache;
  const ground = [], onOcc = new Map(), byToken = new Map();
  for (const it of typeof mapOccluders === 'function' ? mapOccluders() : []) byToken.set(occToken(it), it);
  for (const g of graffitiData[graffitiMapId()] || []) {
    const it = g.on && byToken.get(g.on);
    if (!it) { ground.push(g); continue; }   // 地板（物品被編輯器移走了也當地板畫）
    if (!onOcc.has(it)) onOcc.set(it, []);
    onOcc.get(it).push(g);
  }
  return (graffitiCache = { map: MAP, ground, onOcc, sortY: new Map() });   // sortY：每個塗鴉排在哪裡（graffitiSortY）
}
// render.js：地板塗鴉畫在地面層之後、角色之前
// 地板塗鴉在幾樓：畫的時候記下的（舊的沒記：那格只有 2 樓＝2）
const graffitiFloor = g => g.floor || (hasFloors ? spawnFloorAt(...cellAt(g.x, g.y)) : 1);
function drawGraffitiGround(ctx) { for (const g of graffitiLists().ground) if (!fxSkip(graffitiFloor(g))) drawGraffitiMark(ctx, g); }
// 塗鴉要排在哪裡：一面牆是好幾塊圖拼起來的，塗鴉跨到隔壁那塊時，要等那幾塊都畫完再畫，不然會被隔壁蓋掉一半。
// 「同一面牆」＝同一個圖層、同一樓，而且前後位置只差 GRAFFITI.wallSlack 像素以內；差更多的是前面的別的東西，照樣會擋住塗鴉。門不算（會打開）
// 算一次就記在 graffitiCache 裡（換地圖、畫新的、擦掉時會重算），不用每一幀找
function graffitiSortY(it, g) {
  const cache = graffitiLists().sortY, old = cache.get(g); if (old !== undefined) return old;
  const img = graffitiMarkImage(g); if (!img) return it.y;   // 圖還沒下載好：先照原本的，下一幀再算
  const w = img.width * GRAFFITI.scale / 2, h = img.height * GRAFFITI.scale / 2;
  let y = it.y;
  for (const o of mapOccluders()) {
    if (o.li !== it.li || o.floor !== it.floor || o.band !== it.band || o.y <= y || o.y - it.y > GRAFFITI.wallSlack) continue;
    if (o.x0 >= g.x + w || o.x1 <= g.x - w || o.y0 >= g.y + h || o.y1 <= g.y - h) continue;   // 沒碰到塗鴉
    if (o.kind === 'stamp' && isDoorStamp(o.stamp)) continue;
    y = o.y;
  }
  cache.set(g, y);
  return y;
}
// render.js：畫在物品上的塗鴉，緊接在那個物品之後畫（人走到物品後面時一起被擋住）
function graffitiSortables(out) {
  for (const [it, list] of graffitiLists().onOcc) {
    if (it.kind === 'cell' && G.mapDestroyed.has(MAP_LAYER_ORDER[it.li] + ':' + it.c + ',' + it.r)) continue;
    for (const g of list) out.push({ floor: it.floor, band: it.band, y: graffitiSortY(it, g) + .01, draw: () => drawGraffitiMark(ctx, g) });   // 跟著那張圖的樓層、層
  }
}

// ---- 選圖案 ----
let graffitiPalette = null, graffitiPlace = null, graffitiMouse = null;
function openGraffitiPalette(penId) {
  if (penId !== GRAFFITI_PEN) return;
  if (!(supplyInventory.get(penId) > 0)) { sfx('error'); return; }
  if (!G || !G.running || G.over || !G.player) return;
  if (!graffitiPalette) {
    graffitiPalette = document.createElement('div'); graffitiPalette.id = 'graffitiPalette'; graffitiPalette.className = 'hidden';
    graffitiPalette.addEventListener('click', e => {
      const pen = graffitiPalette.dataset.pen;
      // 畫板的按鈕也用 .graffiti-cancel 的樣式，要先判斷
      if (e.target.closest('.graffiti-back')) { renderGraffitiPick(pen); sfx('switch'); return; }
      if (e.target.closest('.graffiti-clear')) { graffitiPad.bits.fill(0); drawGraffitiPad(); sfx('switch'); return; }
      if (e.target.closest('.graffiti-save')) { saveGraffitiPad(pen); return; }
      if (e.target === graffitiPalette || e.target.closest('.graffiti-cancel')) { closeGraffitiPalette(); sfx('switch'); return; }
      const del = e.target.closest('[data-graffiti-del]');
      if (del) {   // 刪掉自訂圖案（已經畫在地圖上的不受影響）
        graffitiCustom = graffitiCustom.filter(c => c.id !== del.dataset.graffitiDel); saveGraffitiCustom();
        sfx('switch'); renderGraffitiPick(pen); return;
      }
      const cs = e.target.closest('[data-graffiti-color]');
      if (cs) {   // 換顏色：圖案的預覽、畫板的顏色一起換
        graffitiColor = cs.dataset.graffitiColor; try { localStorage.setItem(GRAFFITI_COLOR_KEY, graffitiColor); } catch (_) {}
        sfx('switch');
        if (graffitiPad && graffitiPalette.querySelector('.graffiti-pad')) { graffitiPad.color = graffitiColorHex(graffitiColor); drawGraffitiPad(); graffitiMarkColorButtons(); }
        else renderGraffitiPick(pen);
        return;
      }
      if (e.target.closest('[data-graffiti-new]')) { renderGraffitiDraw(pen); sfx('button'); return; }
      const cb = e.target.closest('[data-graffiti-custom]');
      if (cb) { const c = graffitiCustom.find(c => c.id === cb.dataset.graffitiCustom); if (c) startGraffitiPlace(pen, null, c.p); return; }
      const b = e.target.closest('[data-graffiti-sym]'); if (!b) return;
      startGraffitiPlace(pen, b.dataset.graffitiSym);
    });
    graffitiPalette.addEventListener('contextmenu', e => { if (e.target.closest('.graffiti-pad')) e.preventDefault(); });
    (document.getElementById('wrap') || document.body).appendChild(graffitiPalette);
  }
  graffitiPalette.dataset.pen = penId;
  renderGraffitiPick(penId);
  graffitiPalette.classList.remove('hidden'); sfx('menu');
}
// 圖案放進按鈕：直接複製到小畫布上顯示（雙擊開啟遊戲時不能用 toDataURL，換色的圖會讀不到）
function graffitiButtonCanvas(b, img, k) {
  if (!img) return;
  const c = document.createElement('canvas'); c.width = img.width || img.naturalWidth; c.height = img.height || img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  c.style.width = Math.round(c.width * k) + 'px'; c.style.height = Math.round(c.height * k) + 'px';
  b.insertBefore(c, b.firstChild);
}
// 選顏色的那一排按鈕
function graffitiColorRow() {
  return '<div class="graffiti-colors"><span>顏色</span>' + Object.keys(GRAFFITI.colors).map(c =>
    '<button type="button" data-graffiti-color="' + c + '" title="' + GRAFFITI.colorNames[c] + '" aria-label="' + GRAFFITI.colorNames[c] + '色"><i style="background:' + graffitiColorHex(c) + '"></i>' + GRAFFITI.colorNames[c] + '</button>').join('') + '</div>';
}
// 標出現在選的是哪個顏色
function graffitiMarkColorButtons() {
  graffitiPalette.querySelectorAll('[data-graffiti-color]').forEach(b => {
    const on = b.dataset.graffitiColor === graffitiColor;
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
  });
}
// 選圖案：選顏色＋內建圖案＋自訂圖案＋「自己畫」
function renderGraffitiPick(penId) {
  const color = graffitiColor, item = itemById(penId);
  const full = graffitiCustom.length >= GRAFFITI.customMax;
  graffitiPalette.innerHTML = '<section class="graffiti-card" role="dialog" aria-label="選擇塗鴉圖案">' +
    '<header><img src="' + item.image + '" alt=""><div><small>GRAFFITI</small><h3>要畫什麼？</h3><p>' + item.name + '・畫一個會用掉一支</p></div></header>' +
    graffitiColorRow() +
    '<div class="graffiti-grid">' + GRAFFITI.symbols.map(s => {
      return '<button type="button" data-graffiti-sym="' + s.id + '" title="' + s.name + '" aria-label="' + s.name + '"></button>';
    }).join('') + '</div>' +
    '<h4 class="graffiti-sub">自訂圖案 <span>' + graffitiCustom.length + '／' + GRAFFITI.customMax + '</span></h4>' +
    '<div class="graffiti-grid">' + graffitiCustom.map(c => {
      return '<button type="button" class="graffiti-custom" data-graffiti-custom="' + c.id + '" title="自訂圖案" aria-label="自訂圖案"><span class="graffiti-del" data-graffiti-del="' + c.id + '" title="刪掉這個圖案">×</span></button>';
    }).join('') +
    (full ? '' : '<button type="button" class="graffiti-new" data-graffiti-new title="自己畫一個圖案">＋<small>自己畫</small></button>') + '</div>' +
    '<footer><span>選好之後，點' + playerName() + '附近的牆、地板或物品畫上去</span><button type="button" class="graffiti-cancel">取消</button></footer></section>';
  graffitiPalette.querySelectorAll('[data-graffiti-sym]').forEach(b => {
    graffitiButtonCanvas(b, graffitiImage(b.dataset.graffitiSym, color), b.dataset.graffitiSym === 'help' ? 1 : 1.6);   // 按鈕裡顯示的大小（HELP 比較寬，不放大）
  });
  graffitiPalette.querySelectorAll('[data-graffiti-custom]').forEach(b => {
    const c = graffitiCustom.find(c => c.id === b.dataset.graffitiCustom);
    graffitiButtonCanvas(b, c && graffitiCustomImage(c.p, color), 1.6);
  });
  graffitiMarkColorButtons();
}

// ---- 自己畫：24×24 的格子，左鍵畫、右鍵擦 ----
const GRAFFITI_PAD_PX = 12;   // 畫板上每一格幾個像素
let graffitiPad = null;   // { bits, canvas, color, mode }
function renderGraffitiDraw(penId) {
  const n = GRAFFITI.customSize;
  graffitiPalette.innerHTML = '<section class="graffiti-card" role="dialog" aria-label="自己畫塗鴉圖案">' +
    '<header><div><small>GRAFFITI</small><h3>自己畫一個圖案</h3><p>左鍵畫、右鍵擦。畫好按「存起來」（顏色只是看看，畫到牆上時再選）</p></div></header>' +
    graffitiColorRow() +
    '<div class="graffiti-pad-wrap"><canvas class="graffiti-pad" width="' + n * GRAFFITI_PAD_PX + '" height="' + n * GRAFFITI_PAD_PX + '"></canvas></div>' +
    '<footer><span><button type="button" class="graffiti-cancel graffiti-back">← 返回</button> <button type="button" class="graffiti-cancel graffiti-clear">全部清掉</button></span>' +
    '<button type="button" class="graffiti-cancel graffiti-save">存起來</button></footer></section>';
  const cvs = graffitiPalette.querySelector('.graffiti-pad');
  graffitiPad = { bits: new Uint8Array(n * n), canvas: cvs, color: graffitiColorHex(graffitiColor), mode: 0 };
  const cellOf = e => {
    const r = cvs.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)];
  };
  const paint = e => {
    const [x, y] = cellOf(e); if (x < 0 || y < 0 || x >= n || y >= n) return;
    if (graffitiPad.bits[y * n + x] === graffitiPad.mode) return;
    graffitiPad.bits[y * n + x] = graffitiPad.mode; drawGraffitiPad();
  };
  cvs.addEventListener('pointerdown', e => {
    e.preventDefault(); try { cvs.setPointerCapture(e.pointerId); } catch (_) {}   // 拖到畫板外面也繼續畫
    graffitiPad.mode = e.button === 2 ? 0 : 1;
    graffitiPad.drawing = true; paint(e);
  });
  cvs.addEventListener('pointermove', e => { if (graffitiPad.drawing) paint(e); });
  const stop = () => { graffitiPad.drawing = false; };
  cvs.addEventListener('pointerup', stop); cvs.addEventListener('pointercancel', stop);
  drawGraffitiPad(); graffitiMarkColorButtons();
}
function drawGraffitiPad() {
  const p = graffitiPad, n = GRAFFITI.customSize, s = GRAFFITI_PAD_PX, x = p.canvas.getContext('2d');
  x.fillStyle = '#d9d4c4'; x.fillRect(0, 0, n * s, n * s);   // 跟選圖案按鈕同樣的牆色
  x.fillStyle = p.color;
  for (let i = 0; i < p.bits.length; i++) if (p.bits[i]) x.fillRect((i % n) * s, ((i / n) | 0) * s, s, s);
  x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 1; x.beginPath();
  for (let i = 1; i < n; i++) { x.moveTo(i * s + .5, 0); x.lineTo(i * s + .5, n * s); x.moveTo(0, i * s + .5); x.lineTo(n * s, i * s + .5); }
  x.stroke();
  x.strokeStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.moveTo(n * s / 2 + .5, 0); x.lineTo(n * s / 2 + .5, n * s); x.moveTo(0, n * s / 2 + .5); x.lineTo(n * s, n * s / 2 + .5); x.stroke();   // 中線
}
function saveGraffitiPad(penId) {
  if (!graffitiPad.bits.some(b => b)) { sfx('error'); return; }
  if (graffitiCustom.length >= GRAFFITI.customMax) { sfx('error'); return; }
  graffitiCustom.push({ id: 'c' + Date.now().toString(36), p: graffitiBitsToHex(graffitiPad.bits) });
  saveGraffitiCustom(); sfx('place');
  renderGraffitiPick(penId);
}
function closeGraffitiPalette() { if (graffitiPalette) graffitiPalette.classList.add('hidden'); }
const graffitiPaletteOpen = () => !!(graffitiPalette && !graffitiPalette.classList.contains('hidden'));
function startGraffitiPlace(penId, sym, custom) {
  closeGraffitiPalette();
  graffitiPlace = { pen: penId, color: graffitiColor, sym, custom };   // custom＝自訂圖案的資料（sym 就是 null）
  cv.classList.add('graffiti-placing');
  systemNotice('🖍️ 點' + playerName() + '附近的牆、地板或物品畫上去（右鍵或 Esc 取消）');
}
function cancelGraffitiPlace(silent) {
  if (!graffitiPlace) return;
  graffitiPlace = null; cv.classList.remove('graffiti-placing');
  if (!silent) sfx('switch');
}
function graffitiPointer(e) {
  const rect = cv.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (cv.width / rect.width) / VIEW_SCALE + cam.x, y: (e.clientY - rect.top) * (cv.height / rect.height) / VIEW_SCALE + cam.y };
}
const graffitiPlayerPoint = () => ({ x: G.player.x, y: G.player.y - 20 });
function graffitiCheck(x, y) {
  const p = graffitiPlayerPoint();
  if (Math.hypot(x - p.x, y - p.y) > GRAFFITI.reach * CELL) return { bad: '太遠了，走近一點' };
  return graffitiSurfaceAt(x, y);
}
function placeGraffiti(x, y) {
  const pl = graffitiPlace; if (!pl || !G.player) return;
  if (!(supplyInventory.get(pl.pen) > 0)) { cancelGraffitiPlace(true); sfx('error'); return; }
  const chk = graffitiCheck(x, y);
  if (chk.bad) { sfx('error'); flash(chk.bad, x, y - 20, '#ff8f8f', 1.4); return; }
  const mark = { s: pl.sym, c: pl.color, x: Math.round(x), y: Math.round(y), on: chk.on };
  if (hasFloors && visualFloor(G.player) === 2) mark.floor = 2;   // 在 2 樓畫的
  if (pl.custom) { delete mark.s; mark.p = pl.custom; }   // 自訂圖案：塗鴉自己帶一份圖
  graffitiHere().push(mark);
  saveGraffiti();
  const n = supplyInventory.get(pl.pen); if (n <= 1) supplyInventory.delete(pl.pen); else supplyInventory.set(pl.pen, n - 1);
  sfx('place'); cancelGraffitiPlace(true);
  if (typeof addStat === 'function') addStat('graffitis');   // 成就：畫塗鴉
  if (typeof updateHUD === 'function') updateHUD();
  if (typeof saveGame === 'function') saveGame();
}
// 滑鼠：放置模式時搶在遊戲之前處理（左鍵畫、右鍵取消），不會開槍或開選單
cv.addEventListener('mousemove', e => { graffitiMouse = graffitiPointer(e); });
cv.addEventListener('mouseleave', () => { graffitiMouse = null; });
cv.addEventListener('mousedown', e => {
  if (!graffitiPlace) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.button === 0) { const pt = graffitiPointer(e); placeGraffiti(pt.x, pt.y); }
}, true);
cv.addEventListener('contextmenu', e => {
  if (!graffitiPlace) return;
  e.preventDefault(); e.stopImmediatePropagation(); cancelGraffitiPlace();
  if (typeof rcMark === 'function') rcMark();   // 右鍵＝取消塗鴉，不是被擋（js/game.js 的右鍵原因提示）
}, true);
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (graffitiPaletteOpen()) { e.preventDefault(); e.stopImmediatePropagation(); closeGraffitiPalette(); sfx('switch'); }
  else if (graffitiPlace) { e.preventDefault(); e.stopImmediatePropagation(); cancelGraffitiPlace(); }
}, true);
// 放置預覽（畫在黑幕上面，暗處也看得到要畫在哪）：可以畫＝半透明圖案；不行＝紅色
function drawGraffitiPreview(ctx) {
  if (!graffitiPlace || !graffitiMouse || !G.player) return;
  const { x, y } = graffitiMouse, ok = !graffitiCheck(x, y).bad, p = graffitiPlayerPoint();
  ctx.save();
  ctx.strokeStyle = 'rgba(143,211,255,.9)'; ctx.setLineDash([10, 6]); ctx.lineWidth = 1.3;   // 畫得到的範圍（跟放建築的範圍圈同樣式，render.js 的 drawBuildRange）
  ctx.beginPath(); ctx.arc(p.x, p.y, GRAFFITI.reach * CELL, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  drawGraffitiMark(ctx, { s: graffitiPlace.sym, p: graffitiPlace.custom, c: graffitiPlace.color, x, y }, ok ? .7 : .35);
  if (!ok) { ctx.save(); ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9); ctx.moveTo(x + 9, y - 9); ctx.lineTo(x - 9, y + 9); ctx.stroke(); ctx.restore(); }
}

// ---- 擦掉 ----
let graffitiErase = null;
function graffitiNearPlayer() {
  const p = G && G.player; if (!p || p.sitting || graffitiPlace) return null;
  const q = graffitiPlayerPoint();
  let best = null, bd = GRAFFITI.eraseReach * CELL;
  for (const g of graffitiData[graffitiMapId()] || []) {
    const d = Math.hypot(g.x - q.x, g.y - q.y);
    if (d < bd) { best = g; bd = d; }
  }
  return best;
}
function startGraffitiErase(g) {
  if (!g || graffitiErase) return;
  graffitiErase = { g, t: 0, x: G.player.x, y: G.player.y };
  sfx('button');
}
function updateGraffiti(dt) {
  if (graffitiPlace && (!G.player || G.player.hp <= 0 || !(supplyInventory.get(graffitiPlace.pen) > 0))) cancelGraffitiPlace(true);
  const er = graffitiErase; if (!er) return;
  if (!G.player || Math.hypot(G.player.x - er.x, G.player.y - er.y) > 4) { graffitiErase = null; return; }   // 走開就取消
  er.t += dt;
  if (er.t >= GRAFFITI.eraseTime) {
    const list = graffitiHere(), i = list.indexOf(er.g);
    if (i >= 0) list.splice(i, 1);
    saveGraffiti(); graffitiErase = null; sfx('switch');
    flash('塗鴉擦掉了', er.g.x, er.g.y - 16, '#dce6ed', 1.2);
  }
}
// 擦的進度：塗鴉上方一條小進度條，圖案慢慢變淡
function drawGraffitiErase(ctx) {
  const er = graffitiErase; if (!er) return;
  const k = Math.min(1, er.t / GRAFFITI.eraseTime), w = 40, x = er.g.x - w / 2, y = er.g.y - 30;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,.85)'; ctx.fillRect(x - 1, y - 1, w + 2, 6);
  ctx.fillStyle = '#dce6ed'; ctx.fillRect(x, y, w * k, 4);
  ctx.restore();
}
const graffitiErasing = () => !!graffitiErase;

// ---- 置物櫃：有機會找到塗鴉筆（js/storage-lockers.js 呼叫）----
function tryGraffitiPenFind(x, y) {
  if (Math.random() >= GRAFFITI.lockerChance) return false;
  const id = GRAFFITI_PEN;
  if (!supplyGain(id, 1)) return false;   // 持有上限
  if (typeof showItemPickupNotice === 'function') showItemPickupNotice(id, 1);
  if (typeof updateHUD === 'function') updateHUD();
  return true;   // 真的拿到（置物櫃一次只給一樣）
}
