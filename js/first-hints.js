/* ===== 基地裡的提示：基地裡的東西頭上飄名字 =====
   ・2F應變中心（FIRST_HINT_STYLE.alwaysMaps）的提示一直都在；餐廳的「拿餐盤吃飯」（alwaysIds）也一直在
   ・其他地方（例如寢室的衣櫃）：用過一次就不再飄。用過是「哪張地圖＋哪一項」分開記，
     所以在 A 地圖用過衣櫃，B 地圖的衣櫃還是會飄
   ・目前有：諾亞（開發工坊）、置物櫃、衣櫃、裝備箱、電腦、射擊練習桌、販賣機、飲料店、商店、餐廳的餐盤架、醫院病床
   ・後室（戰鬥地圖）裡的商店、販賣機不飄：只在基地畫，紫色的後室販賣機也排除
   ・只在基地（安全區 MAP_SAFE）畫；溫特走到旁邊、已經出現「按空白鍵」的互動提示時先藏起來，免得兩個框疊在一起
   ・persistent 改成 true＝全部地方都常駐；記錄「用過」的地方（firstHintDone）：
       開發工坊＝js/equipment.js 的 openWorkshop、置物櫃＝js/storage-cabinet.js 的 openCabinet、
       衣櫃＝js/costumes.js 的 openWardrobe（溫特自己的衣櫃）、裝備箱＝js/backpack.js 的 openArmorPanel、
       電腦＝js/bestiary.js 的 useBestiaryNearPlayer、射擊練習＝js/target-practice.js 的 useTargetTableNearPlayer、
       販賣機／飲料店／商店＝js/shop.js 的 openVendingMachine／openDrinkShop／openSupplyShop（三個各自分開記）、
       餐廳＝js/meal.js 從餐盤架拿餐盤、病床＝溫特在醫院躺上病床（這個檔的 drawFirstHints 自己檢查）
   ・記在瀏覽器存檔 tudrc_first_hints_v1（js/new-game.js 的 progressKeys 有它：開新遊戲會重設、存檔欄位會一起存）
   ・提示的位置跟著物件／諾亞走，所以在基地編輯器搬動物件、改 NPC 站位，提示也會跟著過去
   ・提示固定在物件頭上，不會跟著鏡頭（溫特走動）移來移去；物件在畫面外，提示也就在畫面外
   ・溫特走到旁邊換成「按空白鍵」的互動提示時，互動提示也畫在同一個位置（firstHintPromptAt，js/render.js 的 drawInteractPrompt 呼叫）
   ・物件的提示對準「圖片上真的有畫東西的地方」：素材圖四周常有透明空白（例如櫃子只畫在圖的左下角），
     照整張圖的框放會偏一邊、飄太高，所以第一次用到時讀一次圖片的透明度，找出看得到的範圍（hintArtFrac）
   ・戰鬥地圖的營地（帳篷、物資箱、彈藥箱、裝備箱）：只在 FIRST_HINT_STYLE.campMaps 列出的地圖飄（現在有 01. Y25區入口-新手教學、02. Y25區-地下街），
     打開過一次就不再飄（一樣每張地圖分開記、記進存檔）。要別張地圖也開：把那張地圖的 id 或名稱加進 campMaps。
     記錄「用過」：帳篷＝js/camp-interactions.js 的 openCampPlanDialog、物資箱／彈藥箱＝js/camp-supply.js 的 openCampSupply、裝備箱同上
   ・要新增一個提示：在 FIRST_HINTS 加一項（label＝顯示的字、spots＝回傳要畫在哪些位置），再在「打開它」的函式裡呼叫 firstHintDone('那一項的名字')
*/
const FIRST_HINT_KEY = 'tudrc_first_hints_v1';
const FIRST_HINT_STYLE = {
  color: null,          // 泡泡顏色：null＝跟隊友頭上的對話泡泡一樣（js/render.js 的 BUBBLE_DEFAULT）；要換色就寫 { bg: 底色, bd: 邊框和小三角形, tx: 字 }
  hideNear: 64,         // 溫特離物件幾像素內就先不畫（那時候會出現互動提示）
  merge: 60,           // 同一種東西靠得很近（例如並排的 3 個衣櫃）：左右幾像素內合成一個提示，不要擠成一排
  persistent: false,    // true＝所有地方的提示都常駐；false＝只有下面兩種常駐，其他用過一次就不再飄
  alwaysMaps: ['2F應變中心'],   // 這些地圖（地圖名稱）的提示一直都在
  alwaysIds: ['meal', 'partyFridge'],   // 這些提示不管在哪都一直在（meal＝餐廳的拿餐盤、partyFridge＝慶功宴的冰箱）
  campMaps: ['map_a46c5e1a-9802-4db5-a3b9-486b4649c206', 'map_mvtnqrs7'],   // 戰鬥地圖裡，營地的帳篷、物資箱、彈藥箱、裝備箱也飄提示的地圖（地圖 id 或名稱；前面＝01. Y25區入口-新手教學、後面＝02. Y25區-地下街）
  campIds: ['tent', 'supply', 'refill', 'armor'],   // 上面那些地圖要飄的是哪幾項（FIRST_HINTS 的名字）
  campRow: [320, 70],   // 營地的提示左右、上下差幾像素以內算同一排：排成一樣高、一起飄（alignCampHints）
  gap: 2,               // 泡泡下面小三角形的尖端離物件（看得到的部分）頂端幾像素
  apart: 6,             // 兩個提示靠太近時，框和框之間至少留幾像素（會往左右推開）
};
let firstHintSeen = {};
try { firstHintSeen = JSON.parse(localStorage.getItem(FIRST_HINT_KEY) || '{}') || {}; } catch (_) { firstHintSeen = {}; }
// 記錄的名字：「地圖名稱|提示名字」，每張地圖分開記
const firstHintKeyOf = id => ((typeof MAP !== 'undefined' && MAP && MAP.name) || '') + '|' + id;
// 這一項在目前的地圖要不要常駐
const firstHintAlways = id => FIRST_HINT_STYLE.persistent || FIRST_HINT_STYLE.alwaysIds.includes(id)
  || (typeof MAP !== 'undefined' && MAP && FIRST_HINT_STYLE.alwaysMaps.includes(MAP.name));
// 用過某樣東西：記下來，之後這張地圖的它不再飄
function firstHintDone(id) {
  const key = firstHintKeyOf(id);
  if (firstHintSeen[key]) return;
  firstHintSeen[key] = true;
  try { localStorage.setItem(FIRST_HINT_KEY, JSON.stringify(firstHintSeen)); } catch (_) {}
}
// 每一項：label＝框裡的字；spots()＝要畫在哪些位置 [{ x, y（框的中心）, near（溫特靠近判定用的範圍） }]
const FIRST_HINTS = {
  workshop: { label: '開發工坊', spots: () => {   // 諾亞頭上（名字的上方），跟他對話就能打開開發工坊
    const n = (G.npcs || []).find(a => a && a.id === 'noah');
    if (!n || n.hp <= 0) return [];
    if (typeof party !== 'undefined' && party && party.stage) return [];   // 慶功宴（js/party.js）進行中：諾亞是來吃飯的，不飄「開發工坊」
    return [{ x: n.x, y: n.y - 80 + (NPC_LABEL_DY[n.id] || 0), near: { left: n.x, right: n.x, top: n.y, bottom: n.y } }];
  } },
  cabinet: { label: '置物櫃', spots: () => boxHintSpots('cabinet') },
  armor: { label: '裝備箱', spots: () => boxHintSpots('armor') },
  // 下面三個只在戰鬥地圖的營地（campMaps）飄，基地不飄（campOnly）
  tent: { label: '帳篷', campOnly: true, spots: () => typeof campInteractionSpots === 'function'   // 帳篷＝作戰計畫（js/camp-interactions.js）
    ? campInteractionSpots().filter(c => c.kind === 'retreat').map(c => rectHintSpot({ x: c.x, top: c.top, x0: c.left, x1: c.right, y0: c.top, y1: c.bottom })) : [] },
  supply: { label: '物資箱', campOnly: true, spots: () => boxHintSpots('supply') },
  refill: { label: '彈藥箱', campOnly: true, spots: () => boxHintSpots('refill') },   // 營地的補彈藥箱（不是地圖上隨機開出東西的彈藥箱）
  wardrobe: { label: '衣櫃', spots: () => typeof wardrobeSpots === 'function' ? wardrobeSpots().map(rectHintSpot) : [] },
  computer: { label: '電腦', spots: () => typeof bestiarySpots === 'function' ? bestiarySpots().map(rectHintSpot) : [] },   // 電腦桌面：怪物圖鑑、音樂、小遊戲
  target: { label: '射擊練習', spots: () => typeof targetTableSpots === 'function' ? targetTableSpots().map(rectHintSpot) : [] },
  vending: { label: '販賣機', spots: () => typeof VENDING !== 'undefined' ? shopHintSpots(VENDING, id => vendingColorOf(id) !== 'purple').map(s => Object.assign(s, { label: vendingLabelOf(s.stamp.id) })) : [] },   // 紫色＝後室販賣機，不飄；每台各自的名字（2F應變中心：零食販賣機、飲料販賣機，js/shop.js 的 vendingLabelOf）
  drinkshop: { label: '飲料店', spots: () => typeof DRINK_SHOP !== 'undefined' ? shopHintSpots(DRINK_SHOP) : [] },
  shop: { label: '商店', spots: () => typeof SHOP_COUNTER !== 'undefined' ? shopHintSpots(SHOP_COUNTER) : [] },   // HOME Mart 結帳櫃台
  meal: { label: '拿餐盤吃飯', spots: () => typeof mealMapReady === 'function' && mealMapReady() && !(G.player && G.player.tray)   // 餐廳：從餐盤架開始；手上已經拿著餐盤就不飄（不然會蓋到打飯台的菜卡片）
    ? MAP.stamps.filter(s => MEAL.trayTiles.includes(s.id) && mapTileById(s.id)).map(s => { const r = mealStampRect(s);
      return rectHintSpot({ x: r.x, top: r.top, x0: r.x0, x1: r.x0 + r.w, y0: r.y0, y1: r.bottom, stamp: s }); }) : [] },
  partyFridge: { label: '食材', merge: 90, icons: () => Object.values(PARTY.foods).filter(f => f.fridge).map(f => f.img),   // icons：泡泡裡不寫字，改排冰箱裡食材的圖（data/party.js 的 foods 裡 fridge: true 的，2026-12-19）
    spots: () => party.stage === 'play'   // 慶功宴進行中：冰箱上面飄，每場都飄（js/party.js）；並排的兩台合成一個
    ? (party.stations.fridge || []).map(r => rectHintSpot({ x: r.x, top: r.y0, x0: r.x0, x1: r.x0 + r.w, y0: r.y0, y1: r.bottom, stamp: r.s })) : [] },
  hospital: { label: '病床', spots: () => {   // 醫院：只在第一張沒人躺的病床上飄一個（5 張都飄太擠）
    if (typeof onHospitalMap !== 'function' || !onHospitalMap() || typeof mapSeats !== 'function') return [];
    const s = mapSeats().find(b => b.bed && !(typeof seatTaken === 'function' && seatTaken(b, G.player)));
    return s ? [rectHintSpot({ x: s.x0 + s.w / 2, top: s.y0 + 40, x0: s.x0, x1: s.x0 + s.w, y0: s.y0, y1: s.y0 + s.h })] : [];   // 飄在床頭上（貼牆的病床上方常常在畫面外）
  } },
};
// 一般物件（有 x、top 和外框 x0～x1、y0～y1）：提示放在物件上方
//   有 stamp（地圖上擺的那個物件）就對準圖片上看得到的部分；y＝泡泡中間，尖端在 y+17
const rectHintSpot = w => {
  const near = { left: w.x0, right: w.x1, top: w.y0, bottom: w.y1 };
  const a = w.stamp && stampArtBox(w.stamp);
  return a ? { x: (a.x0 + a.x1) / 2, y: a.y0 - FIRST_HINT_STYLE.gap - 17, artBottom: a.y1, near, stamp: w.stamp, obj: true }
    : { x: w.x, y: w.top - 16, near, stamp: w.stamp, obj: true };   // obj：是地圖上的物件（不是 NPC），互動提示可以對齊這個位置
};
// 素材圖上真的有畫東西的範圍（比例 0～1：[左, 上, 右, 下]）；圖還沒載好回傳 null（先用整張圖的框）
const hintArtCache = {};
function hintArtFrac(t) {
  if (hintArtCache[t.id]) return hintArtCache[t.id];
  const img = typeof tileImage === 'function' ? tileImage(t) : null;
  if (!img || !img.naturalWidth) return null;
  let f = [0, 0, 1, 1];
  try {
    const k = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight));   // 縮小到最多 256 像素再讀，夠準也比較快
    const W = Math.max(1, Math.round(img.naturalWidth * k)), H = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= 0) f = [x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H];
  } catch (_) {}   // 讀不到像素（例如用 file:// 開）：照整張圖
  hintArtCache[t.id] = f;
  return f;
}
// 地圖上某個物件「看得到的部分」在世界座標的範圍：照 js/maploader.js 畫物件的方式算（左右／上下翻轉、90 度轉向、大小、角度）
function stampArtBox(s) {
  const t = mapTileById(s.id); if (!t) return null;
  const f = hintArtFrac(t) || [0, 0, 1, 1];
  const w = mapTileW(t) * CELL, h = mapTileH(t) * CELL, rot = mapStampTurn(s);
  const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  const dw = rot % 2 ? h : w, dh = rot % 2 ? w : h;   // 轉向後佔的寬高
  const k = typeof stampScaleOf === 'function' ? stampScaleOf(s) : 1, ang = (typeof stampAngleOf === 'function' ? stampAngleOf(s) : 0) * Math.PI / 180;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const pts = [[f[0], f[1]], [f[2], f[1]], [f[0], f[3]], [f[2], f[3]]].map(([u, v]) => {
    let px = (u - .5) * w * (s.fx ? -1 : 1), py = (v - .5) * h * (s.fy ? -1 : 1);   // 圖片中心為原點，先翻轉
    for (let i = 0; i < rot; i++) [px, py] = [-py, px];   // 每次順時針轉 90 度
    // 大小、角度：以圖片底部中央為準放大、繞放大後的中心轉（js/stamp-transform.js 的 applyStampTransform）
    const qx = px * k, qy = py * k;
    return [x + dw / 2 + qx * cos - qy * sin, y + dh - dh * k / 2 + qx * sin + qy * cos];
  });
  return { x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) };
}
// 販賣機、飲料店、商店櫃台：跟 js/shop.js 的 shopStampNearPlayer 用同一套素材判定；keep＝再多篩掉哪些
function shopHintSpots(cfg, keep = () => true) {
  const out = [];
  for (const s of (MAP && MAP.stamps) || []) {
    const t = mapTileById(s.id); if (!t || !cfg.match(s.id, t) || !keep(s.id)) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0), x1 = x0 + mapTileW(t) * CELL, y1 = y0 + mapTileH(t) * CELL;
    out.push(rectHintSpot({ x: (x0 + x1) / 2, top: y0, x0, x1, y0, y1, stamp: s }));
  }
  return out;
}
// 置物櫃、裝備箱：用 js/camp-interactions.js 的 mapBoxes 找位置（跟靠近判定同一套範圍）
function boxHintSpots(kind) {
  if (typeof mapBoxes !== 'function') return [];
  const boxes = mapBoxes();   // 兩個箱子疊在同一個位置（例如 01. 新手教學的物資箱、彈藥箱各疊了一份）：只算後擺的、看得到的那一個
  const covered = (b, i) => boxes.some((o, j) => j > i && Math.abs(o.x - b.x) < 8 && Math.abs(o.top - b.top) < 8);
  return boxes.filter((b, i) => b.kind === kind && !covered(b, i)).map(b => Object.assign(rectHintSpot({ x: b.x, top: b.top, x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, stamp: b.stamp }), { near: b }));
}
// 並排的同一種東西合成一個：中間放一個提示，靠近判定用整排的範圍
function mergeHintSpots(spots, gap = FIRST_HINT_STYLE.merge) {
  const out = [];
  for (const s of spots.slice().sort((a, b) => a.x - b.x)) {
    const g = out.find(o => o.label === s.label && Math.abs(o.y - s.y) < 20 && s.x - o.xr < gap);   // 名字不一樣的（零食販賣機、飲料販賣機）不合併
    if (!g) { out.push({ xl: s.x, xr: s.x, y: s.y, artBottom: s.artBottom, near: Object.assign({}, s.near), label: s.label, obj: s.obj }); continue; }
    g.xr = s.x; g.y = Math.min(g.y, s.y); if (s.artBottom != null) g.artBottom = Math.max(g.artBottom ?? -Infinity, s.artBottom);
    g.near = { left: Math.min(g.near.left, s.near.left), right: Math.max(g.near.right, s.near.right), top: Math.min(g.near.top, s.near.top), bottom: Math.max(g.near.bottom, s.near.bottom) };
  }
  return out.map(g => ({ x: (g.xl + g.xr) / 2, y: g.y, artBottom: g.artBottom, near: g.near, label: g.label, obj: g.obj }));
}
// 這一幀畫了（或因為溫特在旁邊先藏起來）的物件提示位置：互動提示要對齊它們（firstHintPromptAt）
let firstHintPlaced = [];
// 互動提示要畫在 (cx, topY) 時：如果那個物件頭上本來就有飄名字，改畫在名字那個位置（互動提示框的底邊＝泡泡本體的底邊）
function firstHintPromptAt(cx, topY) {
  let best = null, bestD = Infinity;
  for (const s of firstHintPlaced) {
    const b = s.near;
    if (cx < b.left - 8 || cx > b.right + 8 || topY < b.top - 80 || topY > b.bottom + 10) continue;   // 互動提示不是這個物件的
    const d = Math.abs(s.x - cx); if (d < bestD) { bestD = d; best = s; }
  }
  return best && { x: best.x, topY: best.y + 17 - 4 };
}
// 目前這張是不是要飄營地提示的戰鬥地圖（FIRST_HINT_STYLE.campMaps）
const firstHintCampMap = () => typeof MAP !== 'undefined' && MAP && !MAP_SAFE
  && (FIRST_HINT_STYLE.campMaps.includes(MAP.id) || FIRST_HINT_STYLE.campMaps.includes(MAP.name));
// 同一個營地的提示（帳篷、物資箱、彈藥箱、裝備箱）排成一樣高：都對齊最高的那一個。離太遠的（地圖上另一個營地）分開算
function alignCampHints(list) {
  const left = list.slice();
  while (left.length) {
    const group = [left.pop()];
    for (let i = 0; i < group.length; i++) for (let j = left.length - 1; j >= 0; j--)
      if (Math.abs(left[j].s.x - group[i].s.x) < FIRST_HINT_STYLE.campRow[0] && Math.abs(left[j].baseY - group[i].baseY) < FIRST_HINT_STYLE.campRow[1]) group.push(...left.splice(j, 1));
    const y = Math.min(...group.map(h => h.baseY)); group.forEach(h => { h.baseY = y; });
  }
}
// 圖示泡泡：外框、小三角形跟文字泡泡（js/render.js 的 drawSpeechBubble）一樣，裡面改成一排小圖
const ICON_BUBBLE = { size: 24, gap: 3, pad: 6 };   // 每張圖多大、圖之間的距離、圖和框邊的距離（px）
const iconBubbleImgs = {};
const iconBubbleWidth = n => Math.ceil((n * ICON_BUBBLE.size + (n - 1) * ICON_BUBBLE.gap + ICON_BUBBLE.pad * 2) / 2) * 2;
function drawIconBubble(cx, bottomY, srcs, col, tailX) {
  const c = !col ? BUBBLE_DEFAULT : typeof col === 'string' ? { ...BUBBLE_DEFAULT, bd: col } : col, tail = 6, rad = 9, { size: S, gap, pad } = ICON_BUBBLE;
  cx = Math.round(cx);
  const w = iconBubbleWidth(srcs.length), h = S + pad, x = cx - w / 2, y = Math.round(bottomY - tail - h);
  ctx.fillStyle = c.bg; roundRect(x, y, w, h, rad); ctx.fill();
  ctx.strokeStyle = c.bd; ctx.lineWidth = 1.2; roundRect(x, y, w, h, rad); ctx.stroke();
  ctx.fillStyle = c.bd;
  const tx = tailX == null ? cx : Math.round(Math.max(x + rad + 5, Math.min(x + w - rad - 5, tailX)));
  ctx.beginPath(); ctx.moveTo(tx - 5, y + h); ctx.lineTo(tx + 5, y + h); ctx.lineTo(tx, y + h + tail); ctx.closePath(); ctx.fill();
  ctx.imageSmoothingEnabled = false;   // 像素圖放大不要糊掉
  srcs.forEach((src, i) => {
    let im = iconBubbleImgs[src]; if (!im) { im = iconBubbleImgs[src] = new Image(); im.src = src; }
    if (!im.complete || !im.naturalWidth) return;
    const k = S / Math.max(im.naturalWidth, im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
    ctx.drawImage(im, x + pad + i * (S + gap) + (S - iw) / 2, y + pad / 2 + (S - ih) / 2, iw, ih);
  });
}
function drawFirstHints(ctx) {
  firstHintPlaced = [];
  if (typeof MAP_SAFE === 'undefined' || !G || !G.player || G.over) return;
  const camp = firstHintCampMap();
  if (!MAP_SAFE && !camp) return;   // 戰鬥地圖：只有 campMaps 列出的地圖飄營地的提示
  // 醫院病床：溫特在醫院躺上病床就算用過（躺床是 js/sit.js 的 toggleSit，這裡每幀看一下就好）
  if (!firstHintSeen[firstHintKeyOf('hospital')] && G.player.sitting && G.player.sitting.bed && typeof onHospitalMap === 'function' && onHospitalMap()) firstHintDone('hospital');
  const showing = id => firstHintAlways(id) || !firstHintSeen[firstHintKeyOf(id)];
  let ids = Object.keys(FIRST_HINTS).filter(id => camp ? FIRST_HINT_STYLE.campIds.includes(id) : !FIRST_HINTS[id].campOnly);
  if (!ids.some(showing)) return;
  if (!camp) ids = ids.filter(showing);   // 營地：用過的也先排進來一起對齊高度（下面再拿掉），用掉一個，其他的才不會忽然變高低
  const p = G.player, now = performance.now() / 1000;
  ctx.save();
  // 先排好每個提示的位置（溫特在旁邊、暫時藏起來的也算進去，這樣靠不靠近位置都一樣）
  let list = [];
  ids.forEach((id, i) => {
    const k = camp ? 0 : i;   // 飄動錯開多少：營地的一起上下，不錯開
    const hint = FIRST_HINTS[id];
    for (const s of mergeHintSpots(hint.spots(), hint.merge)) {
      const b = s.near, label = s.label || hint.label;
      const baseY = Math.min(s.y, (s.artBottom ?? b.bottom) - 14);   // 固定在物件頭上（圖很矮時不要飄到物件下面去）；不跟著鏡頭移動
      ctx.font = 'bold 14px sans-serif';
      const icons = hint.icons ? hint.icons() : null;
      const w = icons ? iconBubbleWidth(icons.length) : Math.ceil((ctx.measureText(label).width + 24) / 2) * 2;   // 泡泡寬度（跟 js/render.js 的 drawSpeechBubble 同一個算法）
      const d = Math.hypot(Math.max(b.left - p.x, 0, p.x - b.right), Math.max(b.top - p.y, 0, p.y - b.bottom));
      list.push({ id, s, k, label, icons, baseY, w, bx: s.x, near: d < FIRST_HINT_STYLE.hideNear });   // near：溫特已經在旁邊，讓位給互動提示
    }
  });
  if (camp) { alignCampHints(list); list = list.filter(h => showing(h.id)); }
  // 兩個提示太近、框會疊在一起（例如並排的零食販賣機、飲料販賣機）：框往左右推開，下面的小三角形還是指著原本的物件
  // 溫特在旁邊的那一個（換成互動提示）不推，固定在物件正中間；要讓位就由另一個自己讓
  for (let pass = 0; pass < 4; pass++) {
    list.sort((a, b) => a.bx - b.bx);
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], c = list[i];
      if (Math.abs(a.baseY - c.baseY) > 26) continue;   // 高度差很多就不會疊到
      const over = (a.w + c.w) / 2 + FIRST_HINT_STYLE.apart - (c.bx - a.bx);
      if (over <= 0 || (a.near && c.near)) continue;
      a.bx -= a.near ? 0 : c.near ? over : over / 2; c.bx += c.near ? 0 : a.near ? over : over / 2;
    }
  }
  for (const { s, k, label, icons, baseY, bx, near } of list) {
    if (s.obj) firstHintPlaced.push({ x: bx, y: baseY, near: s.near });
    if (near) continue;   // 溫特已經在旁邊：讓位給互動提示（互動提示會畫在同一個位置）
    const y = Math.round(baseY + Math.sin(now * 3 + k) * 2.5);   // 上下輕輕飄（每一項錯開一點；營地的四個同步）
    if (icons) drawIconBubble(bx, y + 17, icons, FIRST_HINT_STYLE.color, s.x);   // 圖示泡泡（慶功宴冰箱）：一樣的框，裡面排圖
    else drawSpeechBubble(bx, y + 17, label, FIRST_HINT_STYLE.color, s.x);   // 跟隊友的對話泡泡同一個畫法；y＝泡泡中間，y+17＝下面小三角形的尖端（指著物件 s.x）
  }
  ctx.restore();
}
