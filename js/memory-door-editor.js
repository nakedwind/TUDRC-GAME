/* ===== 地圖／劇情地圖／基地編輯器共用：記憶之門的設定 =====
   門的種類選「記憶之門」時，旁邊多兩個選單：🔑 用哪把回憶鑰匙（data/items.js 的 MEMORY_KEYS）、🎬 打開後播哪段劇情（data/story-scenes.js）。
   存在門的圖章上：memoryKey、memoryScene（遊戲端在 js/memory-doors.js）。
   用法：各編輯器的 refreshDoorControl() 最後呼叫 refreshMemoryDoorFields(圖章, (欄位, 值) => { 存檔、重畫 })。 */

// ---- 遊戲和編輯器共用（塔防原型.html 也載入這個檔，要放在 js/memory-doors.js 前面）----
// 回憶之門物件（data/doors.js 的 DOOR_TILES 有寫 chain／mode／memoryKey 的素材）
const memoryDoorTileOf = s => (s && typeof DOOR_TILES !== 'undefined' && DOOR_TILES[s.id]) || null;
// 門現在是哪一種：圖章上有選就照選的，沒選就用素材預設（例如回憶之門預設＝記憶之門），都沒有＝自由開關
const doorModeOf = s => (typeof DOOR_MODES !== 'undefined' && s && DOOR_MODES[s.doorMode]) ? s.doorMode : ((memoryDoorTileOf(s) || {}).mode || 'manual');
// 自帶的鎖鏈圖：圖片只載一次
const memoryChainImgs = {};
function memoryChainImage(s) {
  const src = (memoryDoorTileOf(s) || {}).chain; if (!src) return null;
  return memoryChainImgs[src] || (memoryChainImgs[src] = Object.assign(new Image(), { src }));
}
// 把自帶的鎖鏈圖畫在門圖的位置（x, y, w, h＝門圖在畫面上的範圍；門左右翻轉時鎖鏈也翻）
function drawMemoryChain(ctx, s, x, y, w, h) {
  const img = memoryChainImage(s); if (!(img && img.complete && img.naturalWidth)) return;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(s.fx ? -1 : 1, s.fy ? -1 : 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
}
// 編輯器畫地圖時：回憶之門疊上鎖鏈（跟遊戲裡沒解開時一樣），圖片載好後重畫一次
function drawMemoryChainInEditor(ctx, s, x, y, w, h, redraw) {
  const img = memoryChainImage(s); if (!img) return;
  if (!img.complete) { if (redraw && !img._redraw) { img._redraw = true; img.addEventListener('load', () => redraw(), { once: true }); } return; }
  drawMemoryChain(ctx, s, x, y, w, h);
}
// 選門種類時存檔：跟素材預設一樣就不另外存
function setDoorModeOn(s, value) { if (value === ((memoryDoorTileOf(s) || {}).mode || 'manual')) delete s.doorMode; else s.doorMode = value; }

let memoryDoorOnChange = null;
function refreshMemoryDoorFields(s, onChange) {
  const box = document.getElementById('selDoorControl'); if (!box) return;
  let wrap = document.getElementById('selMemoryDoor');
  if (!wrap) {
    wrap = document.createElement('span'); wrap.id = 'selMemoryDoor';
    wrap.innerHTML = ' 🔑 <select id="selMemoryKey" title="用哪把回憶鑰匙解開鎖鏈"></select> 🎬 <select id="selMemoryScene" title="打開後進入哪段回憶劇情（🎬 劇情編輯器）"></select>';
    box.appendChild(wrap);
    for (const [id, field] of [['selMemoryKey', 'memoryKey'], ['selMemoryScene', 'memoryScene']])
      wrap.querySelector('#' + id).addEventListener('change', e => memoryDoorOnChange && memoryDoorOnChange(field, e.target.value));
  }
  memoryDoorOnChange = onChange;
  const on = !!s && doorModeOf(s) === 'memory';
  wrap.style.display = on ? '' : 'none';
  if (!on) return;
  const items = typeof ITEMS !== 'undefined' ? ITEMS : [];
  const keys = (typeof MEMORY_KEYS !== 'undefined' ? MEMORY_KEYS : []).map(k => [k.key, (items.find(i => i.id === k.key) || {}).name || k.key]);
  const scenes = [...Object.entries(typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {}).map(([id, sc]) => [id, (sc.title || id) + '（' + id + '）']),
    ...Object.entries(typeof STORY_KAI !== 'undefined' ? STORY_KAI : {}).map(([id, sc]) => [id, '【改】' + (sc.title || id) + '（' + id + '）'])];   // 「劇情編輯器（改）」做的劇情（data/story-kai.js）
  const fill = (sel, list, value, empty) => {
    sel.innerHTML = '';
    for (const [v, text] of [['', empty], ...list, ...(value && !list.some(o => o[0] === value) ? [[value, value + '（找不到）']] : [])]) {
      const o = document.createElement('option'); o.value = v; o.textContent = text; sel.appendChild(o);
    }
    sel.value = value || '';
  };
  const defKey = (memoryDoorTileOf(s) || {}).memoryKey, defName = defKey && (keys.find(k => k[0] === defKey) || [, defKey])[1];
  fill(wrap.querySelector('#selMemoryKey'), keys, s.memoryKey, defKey ? '（照門的顏色：' + defName + '）' : '（選鑰匙）');   // 回憶之門沒選＝用那個顏色的鑰匙
  fill(wrap.querySelector('#selMemoryScene'), scenes, s.memoryScene, '（選劇情）');
}
