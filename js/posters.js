// ============================================================
//  查看海報：走到海報前面按空白鍵，跳出放大的海報和說明（說明文字在 data/posters.js，用「🔍 查看編輯器」改）
//  外觀跟 NPC 對話一樣（js/dialogue.js 的 openTextDialogue）：左邊是海報圖，說明一句一句顯示。
//  who: 'winter' 的物件改成溫特說話（左邊是溫特頭像）；maps 有填的只在那幾張地圖能查看（例如時間混亂的房間裡的代表物品）。
// ============================================================
const POSTER_REACH = 1.4;   // 站在海報前幾格內可以看
// 掛在比較高、前面有東西擋著的海報：可以站遠一點看（格數）。例如餐廳菜單掛在廚房牆上，前面隔著工作台
const POSTER_REACH_BY_ID = { tile_restaurant_menu_board: 1.4 };   // 2026-12-13 nakedwind 說 2.8 格太大，改成 1.4 格
// 有填 maps（只在這幾張地圖能查看）的物件：別張地圖擺同一個物件圖就不能查看（例如慶功宴的炸雞不會被查看）
const posterOnThisMap = cfg => !cfg.maps || !cfg.maps.length || (MAP && cfg.maps.includes(MAP.id));
function posterSpots() {
  if (typeof POSTERS === 'undefined' || !MAP) return [];
  const spots = [];
  const add = (id, c, r, s) => {
    const cfg = POSTERS[id], t = cfg && mapTileById(id); if (!t || !posterOnThisMap(cfg)) return;
    const x0 = OX + c * CELL + (s?.ox || 0), y0 = OY + r * CELL + (s?.oy || 0), w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    spots.push({ id, cfg, tile: t, x: x0 + w / 2, bottom: y0 + h, top: y0, left: x0, right: x0 + w, unit: w / 2 });
  };
  for (const s of MAP.stamps || []) add(s.id, s.c, s.r, s);
  for (const layer of Object.values(MAP.layers || {})) for (const [key, id] of Object.entries(layer)) { if (!POSTERS[id]) continue; const [c, r] = key.split(',').map(Number); add(id, c, r, null); }
  // 同一種物件左右緊貼（或有點重疊）擺著（例：餐廳兩台冰箱並排）＝看起來是一整組：合成一個，「查看○○」的泡泡和站的位置都以整組的中間為準
  spots.sort((a, b) => a.left - b.left);
  const merged = [];
  for (const s of spots) {
    const g = merged.find(m => m.id === s.id && Math.abs(m.top - s.top) < 1 && Math.abs(m.bottom - s.bottom) < 1 && s.left <= m.right + 2);   // 貼著或有一點重疊（物件圖比格子寬）都算一組
    if (g) { g.right = Math.max(g.right, s.right); g.x = (g.left + g.right) / 2; } else merged.push(s);
  }
  return merged;
}
function posterNearPlayer() {
  const p = G && G.player; if (!p || p.sitting || p.hp <= 0) return null;
  let best = null, bd = Infinity;
  for (const s of posterSpots()) {
    if (p.y < s.bottom - 10) continue;   // 要站在海報下面（前面）
    const dx = Math.max(0, Math.abs(s.x - p.x) - ((s.right - s.left) / 2 - s.unit));   // 合成一組的物件：站在哪一台前面都跟以前站在單一台前面一樣近（單一個的話＝原本的距離）
    const d = Math.hypot(dx, s.bottom - p.y);
    if (d < bd && d < (POSTER_REACH_BY_ID[s.id] || POSTER_REACH) * CELL) { bd = d; best = s; }
  }
  return best;
}
// 跟 NPC 對話一樣的對話框：左邊放海報圖、名稱欄寫海報名稱，說明照 \n 分成一句一句
// 大圖要當場照資料畫的物件（物件 id → 畫圖的程式）：例如餐廳菜單照 js/meal.js 的 MEAL_DISHES 畫，改了菜色加成會自動跟著變
// 在查看編輯器幫它填了大圖（art）的話，就改用填的那張
const POSTER_LIVE_ART = {
  tile_restaurant_menu_board: done => typeof mealMenuArt === 'function' && mealMenuArt(done),
};
// 對話框左邊不放小圖的物件：餐廳菜單上面已經有大圖了；冰箱不需要圖
const POSTER_NO_ICON = ['tile_restaurant_menu_board', 'tile_restaurant_storage_cabinet', 'tile_restaurant_waste_sorting_station'];   // 菜單板、冰箱、餐盤回收區
function viewPoster(spot) {
  if (!spot || !showPosterDialogue(spot.cfg, spot.tile.file, spot.id)) return false;
  if (typeof achieveRemember === 'function') achieveRemember('posters', spot.id, 'allPosters');   // 成就：看過每一張宣導海報
  return true;
}
// 真正把查看畫面打開的地方：遊戲裡查看、查看編輯器的預覽都用這一個（cfg＝data/posters.js 的一筆，image＝物件圖，id＝物件 id）
function showPosterDialogue(cfg, image, id) {
  if (!cfg || typeof openTextDialogue !== 'function') return false;
  const lines = String(cfg.text || '').split('\n').filter(Boolean);
  if (cfg.who === 'winter') {   // 溫特說話：對話框左邊放溫特（艾德林帶隊時是艾德林）的頭像、名稱欄寫他的名字，內文就是他說的話
    const face = typeof playerSprites !== 'undefined' && playerSprites.front && playerSprites.front[0];
    openTextDialogue({ name: typeof playerName === 'function' ? playerName() : '溫特', image: face ? face.src : '', lines,
      kind: typeof PLAYER_CHARACTER !== 'undefined' ? PLAYER_CHARACTER : 'winter' });
  } else openTextDialogue({ name: cfg.title, image: POSTER_NO_ICON.includes(id) ? '' : String(image || ''), lines, kind: 'poster' });
  if (cfg.art) showPosterArt(cfg.art);
  else if (POSTER_LIVE_ART[id]) {   // 當場畫的大圖：第一次畫好就滑上來，之後（圖片載入完重畫）只換圖
    let shown = false;
    POSTER_LIVE_ART[id](src => { if (!shown) { shown = true; showPosterArt(src); } else if (posterArtEl && !posterArtEl.hidden) posterArtEl.src = src; });
  }
  else if (posterArtEl) { cancelAnimationFrame(posterArtRaf); posterArtEl.hidden = true; }   // 這一張沒有大圖：上一張的大圖要收起來
  return true;
}
// ---- 原始海報的大圖（data/posters.js 的 art）：畫面左右置中，從低一點的位置在 POSTER_ART.time 秒內滑到最終位置（easeOutCubic）----
// 位置、大小都是「遊戲畫面高度的幾 %」：h＝海報高度、from＝剛出現時的上緣、to＝最後停住的上緣（照示意圖量的）
// gap＝海報下緣和說明對話框之間至少留幾 px：視窗比較矮、會被對話框擋到時，海報自動縮小（從剛出現的最低點就不會被擋）
const POSTER_ART = { time: 1, h: 51.7, from: 23.8, to: 18.9, gap: 12 };
let posterArtEl = null, posterArtRaf = 0;
function posterArtHeight(wrap) {
  const H = wrap.clientHeight, box = document.getElementById('dialogueBox');
  let h = H * POSTER_ART.h / 100;
  if (box && !box.classList.contains('hidden')) {
    const room = (box.getBoundingClientRect().top - wrap.getBoundingClientRect().top) - POSTER_ART.gap - H * POSTER_ART.from / 100;
    h = Math.min(h, room);
  }
  return Math.max(80, h);
}
function showPosterArt(src) {
  const wrap = document.getElementById('wrap'); if (!wrap) return;
  if (!posterArtEl) { posterArtEl = document.createElement('img'); posterArtEl.id = 'posterArt'; posterArtEl.alt = ''; wrap.appendChild(posterArtEl); }
  const el = posterArtEl, t0 = performance.now();
  el.src = src; el.style.height = posterArtHeight(wrap) + 'px'; el.style.top = POSTER_ART.from + '%'; el.hidden = false;
  cancelAnimationFrame(posterArtRaf);
  const step = now => {
    if (typeof dialogueState === 'undefined' || !dialogueState) { el.hidden = true; return; }   // 對話框關掉：海報一起收起來
    const k = Math.min(1, (now - t0) / (POSTER_ART.time * 1000)), ease = 1 - Math.pow(1 - k, 3);   // easeOutCubic
    el.style.top = (POSTER_ART.from + (POSTER_ART.to - POSTER_ART.from) * ease) + '%';
    posterArtRaf = requestAnimationFrame(step);
  };
  posterArtRaf = requestAnimationFrame(step);
}
const usePosterNearPlayer = () => viewPoster(posterNearPlayer());

// ---- 查看編輯器裡的預覽（?inspectedit=1，查看編輯器.html）：編輯器傳正在寫的文案過來，用上面同一套畫面顯示 ----
// （直接雙擊 HTML 打開時，瀏覽器不准編輯器直接碰 iframe 裡的畫面，所以一律用 postMessage；做法跟 UI 編輯器一樣）
if (/[?&]inspectedit=1(&|$)/.test(location.search)) (() => {
  const post = m => parent.postMessage(Object.assign({ src: 'inspectedit-game' }, m), '*');
  function setup() {   // 停在基地（應變中心），不開標題畫面、不跑劇情
    try {
      const list = mapList(), idx = list.findIndex(m => /應變中心/.test(m.name));
      switchMap(Math.max(0, idx)); newGame();
      const ov = document.getElementById('overlay'); if (ov) ov.style.display = 'none';
      G.running = true;
      const editors = document.getElementById('editors'); if (editors) editors.style.display = 'none';
    } catch (e) { console.warn('查看編輯器預覽：準備畫面失敗', e); }
    post({ type: 'places', places: posterPlaces(), maps: (typeof mapList === 'function' ? mapList() : []).map(m => ({ id: m.id, name: m.name || m.id })) });
  }
  // 每種物件圖擺在哪些地圖（編輯器列表上顯示「擺在：…」，方便知道去哪裡看）：回傳地圖 id 的清單，名字另外用 maps 傳
  function posterPlaces() {
    const out = {};
    const note = (id, name) => { const l = out[id] = out[id] || []; if (!l.includes(name)) l.push(name); };
    for (const m of (typeof mapList === 'function' ? mapList() : [])) {
      const name = m.id;
      for (const s of m.stamps || []) note(s.id, name);
      for (const layer of Object.values(m.layers || {})) for (const id of Object.values(layer)) note(id, name);
    }
    return out;
  }
  window.addEventListener('message', e => {
    const m = e.data; if (!m || m.src !== 'inspectedit-editor') return;
    if (m.type === 'ping' && document.readyState !== 'loading') post({ type: 'ready' });   // 編輯器在問「好了沒」
    else if (m.type === 'setup') setup();
    else if (m.type === 'show') {   // 顯示編輯器傳來的這一筆（先把正在開的關掉，從第一句重新開始）
      if (typeof dialogueState !== 'undefined' && dialogueState && typeof closeDialogue === 'function') closeDialogue(true);
      if (m.cfg) showPosterDialogue(m.cfg, m.image, m.id);
      // 編輯器游標停在內文第幾句：直接跳到那一句
      if (m.line > 0 && typeof dialogueState !== 'undefined' && dialogueState && typeof renderDialogueLine === 'function') {
        dialogueState.index = Math.min(m.line, dialogueState.lines.length - 1); renderDialogueLine();
      }
    }
    else if (m.type === 'close' && typeof dialogueState !== 'undefined' && dialogueState && typeof closeDialogue === 'function') closeDialogue(true);
  });
})();
