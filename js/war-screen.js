// ============================================================
//  基地牆上的「作戰螢幕」（素材 tile_hq_monitor_wall）跟著主線進度變
//  ・整塊螢幕仿作戰桌的介面：左邊地圖、右邊任務細節（假字、空的頭像格、灰色按鈕）都畫在素材圖裡，
//    只有左邊的地圖（含左上角的「主線進度」）每次畫的時候照存檔重畫，
//    跟作戰桌的地圖用同一份資料（data/missions.js 的地點位置、js/missions.js 的 missionStatus）
//  ・素材圖 images/指揮部/hq-monitor-wall.png 的地圖區裡已經畫好一張「1/10」的地圖，
//    編輯器（沒有載入這個檔）看到的就是那張；遊戲裡這裡畫的會整塊蓋在上面
//  ・顏色照作戰桌的樣式（css/style.css 的 .mission-node、.mission-map）
//  ・畫圖的時候用「遊戲裡看到的方向」：地圖上的物件有左右翻（fx）也沒關係，地圖永遠是正的
//  ・由 js/maploader.js 的 drawMapStampRaw 呼叫 drawWarScreen
// ============================================================
const WAR_SCREEN = {
  tile: 'tile_hq_monitor_wall',
  imgW: 200,                                  // 素材圖的原始寬度（像素）：用來換算放大倍率
  map: { x: 8, y: 33, w: 129, h: 77 },        // 螢幕裡地圖那一塊（照遊戲裡看到的方向，從圖片左上角算）
  pad: { x: 8, y: 3, label: 3 },              // 地點離地圖邊緣多遠、最下面留給名牌的空間
  pulseSec: 1.8,                              // 目前任務的紅光一明一暗要幾秒（跟作戰桌一樣）
};
// 顏色（[外框, 內部, 圖示, 名牌字色]）
const WS_COLOR = {
  bg: '#0a1018', grid: '#111b26', glow: '255,80,80',
  dash: '#424850', done: '#4674aa',
  locked: ['#464e58', '#181f28', null, '#646c76'],
  cleared: ['#6eb0ff', '#284e80', '#e1f0ff', '#b9dbff'],
  available: ['#ff5a5a', '#7a1f24', '#ffece6', '#ffb3aa'],
  boss: ['#ff6b6b', '#4a1d22', '#ff9d8f', '#ff9d8f'],
  gold: '#ffd479', goldEdge: '#78643a', goldBg: '#282114', goldText: '#9d927d',
};
const WS_RING = ['..XXX..', '.X...X.', 'X.....X', 'X.....X', 'X.....X', '.X...X.', '..XXX..'];
const WS_ICON = {
  cleared: ['.....', '...X.', 'X.X..', '.X...', '.....'],
  available: ['..X..', '..X..', '..X..', '.....', '..X..'],
  boss: ['.....', '..X..', '.XXX.', 'XXXXX', '.....'],
};
const WS_DIGIT = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], '/': ['001', '001', '010', '100', '100'] };

let warScreenCv = null, warScreenKey = '';

// 用 3×5 的小像素字寫數字；right＝靠右對齊。回傳寫了多寬
function wsText(g, str, x, y, color, right = false) {
  const w = str.length * 4 - 1; if (right) x -= w;
  g.fillStyle = color;
  for (const ch of str) {
    (WS_DIGIT[ch] || []).forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') g.fillRect(x + i, y + j, 1, 1); });
    x += 4;
  }
  return w;
}
// 照一個「X 和 .」的小圖案畫像素
function wsPattern(g, rows, x, y, color) {
  g.fillStyle = color;
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') g.fillRect(x + i, y + j, 1, 1); });
}

// 一個地點在螢幕上的樣子：跟作戰桌的 CSS 一樣，BOSS 鎖著時是暗紅、開放後照一般的紅／藍
function wsStyle(m, st) {
  if (st === 'cleared') return { c: WS_COLOR.cleared, icon: m.boss ? 'boss' : 'cleared', alpha: 1 };
  if (st === 'available' || st === 'soon') return { c: WS_COLOR.available, icon: m.boss ? 'boss' : 'available', alpha: st === 'soon' ? .8 : 1, pulse: true };
  if (m.boss) return { c: WS_COLOR.boss, icon: 'boss', alpha: .8 };
  return { c: WS_COLOR.locked, icon: null, alpha: 1 };
}

// 畫螢幕上的地圖（照遊戲裡看到的方向）到一張小畫布上；進度沒變就不重畫
function warScreenCanvas() {
  if (typeof MISSIONS === 'undefined' || typeof missionStatus !== 'function') return null;
  const st = MISSIONS.map(m => missionStatus(m));
  const pulse = st.some(s => s === 'available' || s === 'soon') ? Math.round((Math.sin(performance.now() / 1000 / WAR_SCREEN.pulseSec * Math.PI * 2) + 1) * 3) : 0;   // 紅光亮度分 7 段，一明一暗
  const key = st.join(',') + '|' + pulse;
  if (warScreenCv && key === warScreenKey) return warScreenCv;
  const { w: W, h: H } = WAR_SCREEN.map, P = WAR_SCREEN.pad;
  const cv = warScreenCv || (warScreenCv = document.createElement('canvas'));
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // 底色＋網格
  g.fillStyle = WS_COLOR.bg; g.fillRect(0, 0, W, H);
  const gap = Math.max(5, Math.floor(W / 15));
  g.fillStyle = WS_COLOR.grid;
  for (let x = Math.floor(gap / 2); x < W; x += gap) g.fillRect(x, 0, 1, H);
  for (let y = Math.floor(gap / 2); y < H; y += gap) g.fillRect(0, y, W, 1);
  // 右上角（最終目標那一帶）的紅色光暈
  const glow = g.createRadialGradient(W * .88, H * .12, 0, W * .88, H * .12, W * .34);
  glow.addColorStop(0, `rgba(${WS_COLOR.glow},.22)`); glow.addColorStop(1, `rgba(${WS_COLOR.glow},0)`);
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  const pos = m => [P.x + Math.round(m.x / 100 * (W - 2 * P.x)), P.y + Math.round(m.y / 100 * (H - 2 * P.y - P.label))];
  // 連線：前一區控制了＝藍色實線，不然灰色虛線
  for (const m of MISSIONS) for (const id of m.after) {
    const a = MISSIONS.find(x => x.id === id); if (!a) continue;
    const done = missionStatus(a) === 'cleared';
    const [x0, y0] = pos(a), [x1, y1] = pos(m), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    g.fillStyle = done ? WS_COLOR.done : WS_COLOR.dash;
    for (let i = 0; i <= n; i++) if (done || (i >> 1) % 2 === 0) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  }
  // 地點
  MISSIONS.forEach((m, k) => {
    const s = wsStyle(m, st[k]), [cx, cy] = pos(m), [edge, fill, icon, label] = s.c;
    g.globalAlpha = s.alpha;
    if (s.pulse) {   // 目前的任務：外圍一圈紅光，一明一暗
      const r = g.createRadialGradient(cx + .5, cy + .5, 3, cx + .5, cy + .5, 7);
      r.addColorStop(0, `rgba(255,70,70,${.35 + pulse * .07})`); r.addColorStop(1, 'rgba(255,70,70,0)');
      g.fillStyle = r; g.fillRect(cx - 7, cy - 7, 15, 15);
    }
    WS_RING.forEach((row, j) => {   // 圓圈：外框＋內部
      const a = row.indexOf('X'), b = row.lastIndexOf('X');
      g.fillStyle = fill; if (b - a > 1) g.fillRect(cx - 3 + a + 1, cy - 3 + j, b - a - 1, 1);
    });
    wsPattern(g, WS_RING, cx - 3, cy - 3, edge);
    if (s.icon) wsPattern(g, WS_ICON[s.icon], cx - 2, cy - 2, icon);
    // 名牌：小黑底＋一排字色像素（字太小，用色塊代表；長度跟著名字長短）
    const lw = Math.min(7, Math.max(4, String(m.name || '').length - 1));
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(cx - (lw >> 1) - 1, cy + 5, lw + 2, 2);
    g.fillStyle = label;
    for (let i = 0; i < lw; i++) if ((i + 100 - (lw >> 1)) % 3 !== 2) g.fillRect(cx - (lw >> 1) + i, cy + 6, 1, 1);
    g.globalAlpha = 1;
  });
  // 左上角「主線進度」金框
  const done = st.filter(s => s === 'cleared').length, text = done + '/' + MISSIONS.length;
  const bw = text.length * 4 + 5;
  g.fillStyle = WS_COLOR.goldEdge; g.fillRect(2, 2, bw, 11);
  g.fillStyle = WS_COLOR.goldBg; g.fillRect(3, 3, bw - 2, 9);
  g.fillStyle = WS_COLOR.goldText; for (let x = 6; x < 2 + bw - 4; x += 2) g.fillRect(x, 4, 1, 1);   // 小字「主線進度」用一排淡色點代表
  wsText(g, text, 5, 6, WS_COLOR.gold);
  warScreenKey = key;
  return cv;
}

// 地圖物件畫完後呼叫：是作戰螢幕就把即時的地圖蓋上去
function drawWarScreen(ctx, s) {
  if (!s || s.id !== WAR_SCREEN.tile) return;
  if (typeof G !== 'undefined' && G && G.mapDestroyed && G.mapDestroyed.has(s)) return;
  const t = mapTileById(s.id); if (!t || mapStampTurn(s) || s.fy) return;   // 轉過方向、上下翻的不畫（目前地圖上沒有這種擺法）
  const cv = warScreenCanvas(); if (!cv) return;
  const w = mapTileW(t) * CELL, k = w / WAR_SCREEN.imgW;
  const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  const M = WAR_SCREEN.map;
  // 遊戲裡看到的位置 gx → 畫面上的 x：有左右翻（fx）時圖片翻過來，看到的方向就是設計的方向；沒翻時要反過來算
  const sx = (gx, gw) => x + (s.fx ? gx : WAR_SCREEN.imgW - gx - gw) * k;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, sx(M.x, M.w), y + M.y * k, M.w * k, M.h * k);   // 沒翻的擺法：地圖區在另一邊，地圖照樣是正的（右邊的假字反過來也看不出來；目前地圖上都有翻）
  ctx.restore();
}
