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

// ---- 分好幾段的回憶劇情（🎬 劇情編輯器裡每段的「next＝接著播哪段」串起來的，例如 阿瓦倫的夢04-1 → 04-2 → … → 04-6）----
// 這種劇情算「一整段」：記憶之門的選單、T-Pad 回憶只列第一段，名字去掉最後的「-1」；播的時候從第一段一路接著播完。
const storySceneOf = id => (typeof STORY_SCENES !== 'undefined' && STORY_SCENES[id]) || (typeof STORY_KAI !== 'undefined' && STORY_KAI[id]) || null;
// 從某一段往後數：這段和後面接著播的所有段（防止不小心串成一圈）
function storyChainParts(id) {
  const out = [];
  for (let cur = id; cur && storySceneOf(cur) && !out.includes(cur); cur = storySceneOf(cur).next) out.push(cur);
  return out;
}
// 被別段接在後面的段落（＝中間的段落，不是一個故事的開頭）
function storyContinuationIds() {
  const set = new Set();
  for (const all of [typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {}, typeof STORY_KAI !== 'undefined' ? STORY_KAI : {}])
    for (const [id, sc] of Object.entries(all)) if (sc && sc.next && sc.next !== id) set.add(sc.next);
  return set;
}
// 中間的段落往前找到第一段（門不小心設成中間那段，也一樣從頭播）
function storyChainStart(id) {
  const seen = new Set([id]);
  for (let cur = id; ;) {
    let prev = null;
    for (const all of [typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {}, typeof STORY_KAI !== 'undefined' ? STORY_KAI : {}])
      for (const [k, sc] of Object.entries(all)) if (sc && sc.next === cur && k !== cur) prev = prev || k;
    if (!prev || seen.has(prev)) return cur;
    seen.add(prev); cur = prev;
  }
}
// 整段劇情的名字：第一段的標題，分好幾段時去掉最後的「-1」（例如「阿瓦倫的夢04-1」→「阿瓦倫的夢04」）
function storyWholeTitle(id) {
  const start = storyChainStart(id), sc = storySceneOf(start) || {}, title = sc.title || start;
  return storyChainParts(start).length > 1 ? title.replace(/\s*[-－]\s*1\s*$/, '') : title;
}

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
  // 分好幾段的劇情只列第一段（名字＝整段的名字、標出共幾段），中間的段落不列，免得選到中間開始播
  const middle = storyContinuationIds();
  const label = id => { const n = storyChainParts(id).length; return storyWholeTitle(id) + (n > 1 ? '（共 ' + n + ' 段）' : '') + '（' + id + '）'; };
  const scenes = [...Object.keys(typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {}).filter(id => !middle.has(id)).map(id => [id, label(id)]),
    ...Object.keys(typeof STORY_KAI !== 'undefined' ? STORY_KAI : {}).filter(id => !middle.has(id)).map(id => [id, '【改】' + label(id)])];   // 「劇情編輯器（改）」做的劇情（data/story-kai.js）
  // 這扇門以前選的是中間的段落：照樣列出來，提醒改選第一段（遊戲裡會自動從第一段播）
  if (s.memoryScene && middle.has(s.memoryScene) && storySceneOf(s.memoryScene))
    scenes.unshift([s.memoryScene, '⚠ 中間的段落：' + (storySceneOf(s.memoryScene).title || s.memoryScene) + '（會從「' + storyWholeTitle(s.memoryScene) + '」第一段播）']);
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
