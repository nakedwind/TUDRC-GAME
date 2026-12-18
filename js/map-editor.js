/* ===== 🗺️ 戰鬥／劇情地圖編輯器共用核心（圖層 + 可翻轉圖片 + 圖片效果分離）=====
   圖片分兩層：🟫 地板層(floor) 在底、✨ 裝飾層(deco) 疊在上面(透明處透出地板)。
   另有多格大圖(stamps)疊最上面。以上都只是外觀。
   遊戲效果獨立標記：🧱 不可穿透(solid)；可破壞素材沿用自己的血量與碰撞。
   還可標怪物入口、營地，設定規則，Ctrl+Z 回復，自動存檔、可匯出。
   格線設定在 js/config.js。

   地圖編輯器.html 與 劇情地圖編輯器.html 共用這份程式和 css/map-editor.css，
   但透過 MAP_EDITOR_CONFIG 分別儲存到 data/maps.js 與 data/story-maps.js。
   基地地圖則由 基地編輯器.html（js/base-editor*.js）管理。
   三種地圖的清單與瀏覽器暫存互相獨立，素材庫 data/tiles.js（SHARED_TILES）共同使用。
*/

const cv = document.getElementById('cv');
let ctx = cv.getContext('2d');   // let：整層混合時暫時換成另一張畫布（withLayerGroup）
ctx.imageSmoothingEnabled = false;   // 像素圖不要模糊
const EDITOR_SETTINGS = Object.assign({
  editorName: '地圖編輯器',
  mapLabel: '戰鬥地圖',
  sourceMaps: typeof BATTLE_MAPS !== 'undefined' ? BATTLE_MAPS : [],
  sourceDeletedMaps: typeof BATTLE_MAPS_DELETED !== 'undefined' ? BATTLE_MAPS_DELETED : [],
  storageMaps: 'tudrc_battle_maps_v1',
  storageDeletedMaps: 'tudrc_battle_deleted_maps_v1',
  storageSplitDone: 'tudrc_battle_editor_split_v1',
  defaultSafe: false,
  migrateOldShared: true,
  outputPath: 'data/maps.js',
  outputConst: 'BATTLE_MAPS',
  deletedConst: 'BATTLE_MAPS_DELETED',
  exportHeading: '戰鬥地圖（由「🗺️ 地圖編輯器」匯出）',
  exportDescription: '只放戰鬥地圖；基地（安全區域）的地圖在 data/base-maps.js，由「🏠 基地編輯器」管理。',
}, window.MAP_EDITOR_CONFIG || {});
const EDITOR_SOURCE_MAPS = Array.isArray(EDITOR_SETTINGS.sourceMaps) ? EDITOR_SETTINGS.sourceMaps : [];
// 2026-09-24：備份並清除目前的編輯器暫存，載入今天 pull 的 84ae68e 地圖。
const PULL_RESTORE_MARKER = 'tudrc_pull_restore_84ae68e_done';
const PULL_RESTORE_APPLIED = (() => {
  if (localStorage.getItem(PULL_RESTORE_MARKER)) return false;
  const oldKeys = ['tudrc_maps_v4', 'tudrc_tiles_v3', 'tudrc_map_preview_v1', 'tudrc_maps_v3', 'tudrc_tiles_v2', 'tudrc_maps_v2', 'tudrc_tiles_v1'];
  try {
    oldKeys.forEach(key => {
      const value = localStorage.getItem(key);
      const backupKey = key + '_backup_before_84ae68e_20260924';
      if (value && !localStorage.getItem(backupKey)) localStorage.setItem(backupKey, value);
    });
  } catch (error) {
    console.warn('無法備份舊地圖暫存，已保留原資料。', error);
    return false;
  }
  oldKeys.forEach(key => localStorage.removeItem(key));
  localStorage.setItem(PULL_RESTORE_MARKER, '1');
  return true;
})();
// 瀏覽器暫存：每種地圖分類各用自己的 key，彼此不會覆蓋
const STORAGE_MAPS = EDITOR_SETTINGS.storageMaps;
// ---- 刪掉的地圖：記下來，才不會被「檔案裡有、暫存沒有就補回來」又加回去 ----
// ・自己刪的先記在瀏覽器（STORAGE_DELETED_MAPS）；按「存到專案」時寫進 data/maps.js 的 BATTLE_MAPS_DELETED，
//   其他人拉下來打開編輯器，他瀏覽器暫存裡的這張也會跟著刪掉（不然他一存檔又會寫回去）。
// ・刪掉後按「復原」把地圖找回來：記號會自動拿掉。（基地編輯器有自己的一份：js/base-editor.js）
const STORAGE_DELETED_MAPS = EDITOR_SETTINGS.storageDeletedMaps;
const FILE_DELETED_MAPS = Array.isArray(EDITOR_SETTINGS.sourceDeletedMaps) ? EDITOR_SETTINGS.sourceDeletedMaps : [];
let deletedMapIds = new Set(FILE_DELETED_MAPS);
try { for (const id of JSON.parse(localStorage.getItem(STORAGE_DELETED_MAPS) || '[]')) deletedMapIds.add(id); } catch (_) {}
function saveDeletedMaps() {
  // 打開編輯器時，檔案裡的地圖都已經補進來了；之後檔案裡有、清單裡卻沒有的＝自己刪掉的（刪除、復原、重做都照這個算）
  for (const m of EDITOR_SOURCE_MAPS) if (!maps.some(x => x.id === m.id)) deletedMapIds.add(m.id);
  for (const id of [...deletedMapIds]) if (maps.some(m => m.id === id)) deletedMapIds.delete(id);   // 還在清單裡的（復原回來的）就不算刪掉
  try { localStorage.setItem(STORAGE_DELETED_MAPS, JSON.stringify([...deletedMapIds])); } catch (_) {}
}
// 素材庫：三個編輯器共用同一份暫存（地圖暫存仍各自一份）
const STORAGE_TILES = 'tudrc_shared_tiles_v1';
const OWN_OLD_TILES = 'tudrc_battle_tiles_v1', OTHER_OLD_TILES = 'tudrc_base_tiles_v1';   // 素材還沒共用之前，兩個編輯器各自的素材暫存（第一次打開時合併過來，舊暫存不刪）
// 分開之前兩個編輯器共用的暫存：第一次打開時，把裡面的戰鬥地圖搬過來（舊暫存保留不刪，當作備份）
const OLD_SHARED_MAPS = 'tudrc_maps_v4';
const OLD_SHARED_TILES = 'tudrc_tiles_v3';
const STORAGE_SPLIT_DONE = EDITOR_SETTINGS.storageSplitDone;   // 搬過一次就不再搬（之後按「從檔案重設」才不會又搬回舊的）
const STORAGE_PREVIEW = 'tudrc_map_preview_v1';   // 「預覽遊戲」用：把編輯中的地圖交給遊戲畫面
const STORAGE_DECOR_PACK = 'tudrc_asset_pack_item_decorate_v1';
const STORAGE_OBSTACLE_PACK = 'tudrc_asset_pack_item_obstacle_v1';
const STORAGE_NEW_ASSETS_PACK = 'tudrc_asset_pack_new_materials_v6';
const STORAGE_STATION_HALL_PACK = 'tudrc_asset_pack_station_hall_v2';
const STORAGE_EOC_PACK = 'tudrc_asset_pack_eoc_v1';        // 應變中心素材包
const STORAGE_BG_EXTRA_PACK = 'tudrc_asset_pack_bg_extra_v1';   // 後補的背景建材（牆面前緣 2／3）
const STORAGE_DAMAGED_PACK = 'tudrc_asset_pack_damaged_v1';     // 破損建築素材包（含搬過來的裂痕／碎石）
const STORAGE_FIELD_PACK = 'tudrc_asset_pack_field_v1';        // 野營／軍用素材包（帳篷、貨櫃、發電機、彈藥箱、置物櫃）
const STORAGE_FIELD_BASE = 'tudrc_asset_field_base_v5';         // 可破壞臨時基地（v5：預設碰撞形狀更新、深度線改為第 2 格）
const STORAGE_SCENE_PROPS_PACK = 'tudrc_asset_pack_scene_props_v1'; // 場景專用物件（不屬於玩家建築選單）
const STORAGE_PROPS_FURNITURE = 'tudrc_asset_pack_props_furniture_v1'; // 後補家具（工作桌、沙發、層架、電視、床…）
const STORAGE_EOC_HYDRANTS = 'tudrc_asset_eoc_hydrants_v1';            // 後補消防栓箱（紅／白）
const STORAGE_COUNSELING_TISSUE_FIX = 'tudrc_fix_counseling_tissue_v1'; // 疏導室面紙盒改名，避免與應變中心的同檔名
const STORAGE_EOC_NO_ENTRY = 'tudrc_asset_eoc_no_entry_poster_v1';      // 後補的應變中心素材：禁止進入海報
const STORAGE_EOC_STAIRS_DESK = 'tudrc_asset_eoc_stairs_desk_v1'; // 樓梯、雙開門、書和筆
const STORAGE_DORM_PACK = 'tudrc_asset_pack_dorm_v1'; // 宿舍家具與房間設備
const STORAGE_COUNSELING_ROOM_PACK = 'tudrc_asset_pack_counseling_room_v1'; // 疏導室素材包
const STORAGE_RESTAURANT_PACK = 'tudrc_asset_pack_restaurant_v1'; // 餐廳素材包
const STORAGE_HOSPITAL_PACK = 'tudrc_asset_pack_hospital_v1';     // 醫院病房素材包
const STORAGE_CONTAINMENT_PACK = 'tudrc_asset_pack_containment_v1'; // 收容觀察室素材包
const STORAGE_MRT_PACK = 'tudrc_asset_pack_mrt_station_v1';       // 捷運車站素材包
const STORAGE_CVS_PACK = 'tudrc_asset_pack_convenience_store_v1'; // 便利商店素材包
const STORAGE_AMMO_CRATE_OPEN = 'tudrc_asset_ammo_crate_open_v2'; // 後補：彈藥箱（打開）；v2：圖改成 80×80（2×2 格），編輯器裡的素材大小跟著更新
const STORAGE_AMMO_CRATE_EMPTY = 'tudrc_asset_ammo_crate_empty_v1'; // 後補：彈藥箱（空）；指定內容物的彈藥箱開過後換這張（js/flare.js）
const STORAGE_SUPPLY_BOX = 'tudrc_asset_supply_box_v1';           // 後補：物資箱（js/camp-supply.js）
const STORAGE_ORE_TILES = 'tudrc_asset_ore_tiles_v4';              // 後補：異質礦（可炸開採集，js/ore.js）；v2：大型 2×2、稀有 2×3；v3：加煤礦、錫礦、石灰岩、錳礦；v4：這四種圖放大 2 倍（煤礦 4×3、錫礦 6×6、石灰岩／錳礦 4×4）
const STORAGE_STREET_PACK = 'tudrc_asset_pack_street_v1';         // 街道素材包＋後補的捷運出口、路網圖、後室破損牆
const STORAGE_DRINK_SHOP_PACK = 'tudrc_asset_pack_drink_shop_v1'; // 新增的可互動飲料店素材
const STORAGE_POOLCORE_PACK = 'tudrc_asset_pack_poolcore_v6';       // 池核磁磚素材（v3：資料夾改名 images/Poolcore、加地板大中小；v5：柱子；v6：彈藥箱、背包、行軍床）
const STORAGE_HQ_PACK = 'tudrc_asset_pack_command_hq_v1';           // 指揮部素材包
const STORAGE_RESEARCH_LAB_PACK = 'tudrc_asset_pack_research_lab_v1'; // 研究部素材包
const STREET_PACK_IDS = new Set(["tile_street_ubike", "tile_street_scooter_delivery_green", "tile_street_scooter_delivery_pink", "tile_street_capsule_toy_machines", "tile_street_utility_box_painted", "tile_street_utility_box", "tile_street_folding_table", "tile_street_plastic_stool", "tile_street_plastic_stools_stacked", "tile_street_bottle_red", "tile_street_bollard_red", "tile_street_bollard_yellow", "tile_street_sign_no_entry", "tile_street_sign_stop", "tile_street_sign_scooter_lanes", "tile_street_sign_two_stage_turn", "tile_street_sign_turn_right", "tile_street_sign_no_left_turn", "tile_street_sign_speed_limit_50", "tile_street_traffic_light", "tile_street_name_sign_pole", "tile_street_crosswalk", "tile_street_area_map_board", "tile_street_stall_steak", "tile_street_stall_noodles", "tile_street_stall_drinks", "tile_mrt_exit_2", "tile_mrt_exit_2_sealed", "tile_mrt_map_kiosk", "tile_bg_backroom_wall02_dmg_crack", "tile_bg_backroom_wall02_hole2", "tile_street_claw_machine"]);
const STORAGE_BACKROOM_DAMAGE_EXTRA = 'tudrc_asset_backroom_damage_extra_v1'; // 後補：後室地板／牆面破損、看板、日光燈＋破損建築新素材
const STORAGE_BACKROOM_FLOOR_EDGE = 'tudrc_asset_backroom_floor_edge_v1';  // 後補：後室地板左緣／右緣
const STORAGE_BACKROOM_WALL_HALF_HOLE = 'tudrc_asset_backroom_wall_half_hole_v1'; // 後補：後室半牆、後室牆面（門洞）
const STORAGE_BACKROOM_DOOR_WOOD = 'tudrc_asset_backroom_door_wood_v1'; // 後補：後室木門（黃色，配門洞用）
const STORAGE_BACKROOM_CORE_PILLARS = 'tudrc_asset_backroom_core_pillars_v1'; // 後補：異質核心與柱子變化
const BACKROOM_CORE_PILLAR_IDS = new Set(['tile_bg_anomalous_core', 'tile_bg_backroom_pillar3', 'tile_bg_pillar', 'tile_bg_pillar02', 'tile_bg_pillar03', 'tile_bg_pillar04']);
const BACKROOM_DAMAGE_EXTRA_IDS = new Set(["tile_bg_backroom_floor03", "tile_bg_backroom_floor04", "tile_bg_backroom_wall02", "tile_bg_backroom_wall02_dmg_light", "tile_bg_backroom_wall02_dmg_medium", "tile_bg_backroom_wall02_dmg_heavy", "tile_bg_electric_light", "tile_bg_road_signs", "tile_bg_word_y28", "tile_dmg_pillar_damaged", "tile_dmg_floor_crack_cross", "tile_dmg_floor_crack_fork", "tile_dmg_floor_crack_stained", "tile_dmg_floor_stain_seep", "tile_dmg_floor_stain_smudge", "tile_dmg_rubble_brick_chunks", "tile_dmg_rubble_chips_02", "tile_dmg_rubble_scatter_02", "tile_dmg_rubble_slab_fragments", "tile_dmg_rubble_wall_chunks", "tile_dmg_rubble_rebar_chunk"]);
const STORAGE_OIL_TANK = 'tudrc_asset_pack_oil_tank_v2';   // 新增素材：油箱
const STORAGE_GRAFFITI_PENS = 'tudrc_asset_pack_graffiti_pens_v2';   // 新增素材：地上撿的塗鴉筆（js/graffiti.js）；v2＝紅藍黑三個合成一個
// 塗鴉筆以前分紅、藍、黑三種拾取素材，現在合成一個：舊的 id → 新的 id（素材清單、地圖暫存都會換掉）
const OLD_GRAFFITI_PEN_TILES = { tile_interactive_pickup_graffiti_red: 'tile_interactive_pickup_graffiti', tile_interactive_pickup_graffiti_blue: 'tile_interactive_pickup_graffiti', tile_interactive_pickup_graffiti_black: 'tile_interactive_pickup_graffiti' };
const STORAGE_RESTAURANT_CHAIR_FIX = 'tudrc_fix_restaurant_folding_chairs_v1'; // 餐廳「飲水機」其實是折疊椅：改檔名與名稱
const STORAGE_TILE_SIZE_FIX = 'tudrc_fix_tile_sizes_v1';         // 修正登記尺寸與圖片不符的素材
const STORAGE_EOC_POSTER = 'tudrc_asset_eoc_distance_poster_v1'; // 後補的應變中心素材：安全距離海報
const STORAGE_EOC_WALL_ITEMS = 'tudrc_asset_eoc_wall_items_v1';  // 後補的應變中心素材：門（電子鎖）、消防栓箱
const STORAGE_DAMAGE_ASSETS_CLEANUP = 'tudrc_remove_unapproved_damage_assets_v1';

// 地圖畫布的點選音效；按鈕與切換的回饋由 ui-feedback.js 共用處理。
const mapClickSound = new Audio('Sound effects/介面/對話框下一頁音效.mp3');
mapClickSound.preload = 'auto';
mapClickSound.volume = 0.55;

function playMapClickSound() {
  mapClickSound.currentTime = 0;
  mapClickSound.play().catch(() => {});
}

// ---- 小工具 ----
// 戰鬥編輯器預設 safe=false；劇情編輯器預設 safe=true，並可在地圖規則中切換
const EDITOR_MAP_SAFE = !!EDITOR_SETTINGS.defaultSafe;
const clone = (o) => JSON.parse(JSON.stringify(o));
const removeFrom = (arr, key) => { const i = arr.indexOf(key); if (i >= 0) arr.splice(i, 1); };
const toggle = (arr, key) => { const i = arr.indexOf(key); if (i >= 0) arr.splice(i, 1); else arr.push(key); };
const roleLabel = (r) => ({ floor: '地板', wall: '牆', obstacle: '障礙物' })[r] || r;
const tileW = (t) => (t && t.w) || 1;
const tileH = (t) => (t && t.h) || 1;
const stampTurn = s => ((Number(s && s.rot) || 0) % 4 + 4) % 4;
const stampW = (s, t) => stampTurn(s) % 2 ? tileH(t) : tileW(t);
const stampH = (s, t) => stampTurn(s) % 2 ? tileW(t) : tileH(t);
const isBig = (t) => tileW(t) !== 1 || tileH(t) !== 1;
const tilePixelW = (t) => Math.round(tileW(t) * CELL);
const tilePixelH = (t) => Math.round(tileH(t) * CELL);

// ---- 圖層（由底到上）----
// 每張地圖可以有自己的圖層清單：在右邊「🗂️ 圖層」新增／刪除／改名後，存在那張地圖的 layerOrder（[{ id, name }]）。
// 沒改過圖層的地圖不存 layerOrder，就用下面這組預設圖層。
// 圖層 id 決定遊戲裡的畫法（js/maploader.js）：ground…＝地面類（永遠畫在角色下面）、
// object…／overlay＝物件類（跟角色排前後）、top＝永遠畫在角色上面。新增的圖層會取 ground5、object5 這種 id。
const DEFAULT_LAYERS = [
  { id: 'floor', name: '🟫 地板' },
  { id: 'ground', name: '🌿 地面裝飾' },
  { id: 'ground2', name: '🍂 地面裝飾 2' },
  { id: 'ground3', name: '🩹 地面裝飾 3' },
  { id: 'object', name: '📦 物件' },
  { id: 'object2', name: '🧰 物件 2' },
  { id: 'object3', name: '🪑 物件 3' },
  { id: 'object4', name: '🚧 物件 4' },
  { id: 'overlay', name: '🎯 物件裝飾' },
  { id: 'top', name: '☁️ 上層' },
];
const layersOf = m => (m && Array.isArray(m.layerOrder) && m.layerOrder.length) ? m.layerOrder : DEFAULT_LAYERS;
let LAYERS = DEFAULT_LAYERS;   // 目前這張地圖的圖層（換地圖、新增／刪除圖層時由 syncLayers 更新）
function syncLayers() {
  LAYERS = layersOf(curMap());
  if (!LAYERS.some(l => l.id === activeLayer)) activeLayer = LAYERS[0].id;
}
const layerName = (id) => (LAYERS.find(l => l.id === id) || {}).name || id;
const layerBlendOf = (id) => (LAYERS.find(l => l.id === id) || {}).blend || '';   // 整層的混合模式（圖層列的「整層混合」）
const emptyLayers = (list = DEFAULT_LAYERS) => { const o = {}; list.forEach(l => o[l.id] = {}); return o; };

// ---- 內建磚塊（純圖片；牆/障礙先用色塊當佔位圖）----
const BUILTIN_TILES = [
  { id: 'floor', name: '地板', role: 'floor', file: 'images/background/Back-room-floor.png', w: 1, h: 1, builtin: true },
  { id: 'wall', name: '牆(灰)', role: 'wall', file: null, w: 1, h: 1, builtin: true },
  { id: 'obstacle', name: '障礙(棕)', role: 'obstacle', file: null, w: 1, h: 1, builtin: true },
];

// 預設入口＝最上排；預設營地＝最下兩排
function defCamp() { const a = []; for (let c = 0; c < COLS; c++) { a.push(c + ',' + (ROWS - 2)); a.push(c + ',' + (ROWS - 1)); } return a; }
const effCamp = (m) => new Set(m.camp.length ? m.camp : defCamp());

// ================= 資料 =================
let maps, curId, customTiles = [], brush = { mode: 'select', tile: 'floor' }, activeLayer = 'floor';   // 一進來是「選取」：滑鼠上不會黏著一個方塊
let checkResult = null, hoverCell = null, painting = false, lastPaint = '', selection = null, selections = [];
let brushFlip = { fx: false, fy: false };   // 筆刷翻轉（大小圖都可用）
let brushRotation = 0;
let brushScale = 100, brushAngle = 0;   // 筆刷的大小（%）、多轉的角度（js/map-editor-transform.js）
let tempTool = null, savedBrush = null, pickResult = null;   // Alt=臨時吸管 / Ctrl=臨時選取
let pickedBrushPending = false;   // 吸管吸到的圖還沒放進地圖：這時按右鍵＝取消這次複製，回到「選取」
let selectionDrag = null;
// 拉框選取：用「選取」工具在空白的地方按住拖曳，拉出一個框，框裡的物件全部選起來
// （按著 Shift 拉框＝加到原本的選取裡）。marquee＝{ x0, y0, x1, y1（畫布像素）, base（拉框前就選好的） }
let marquee = null, lastSelectHit = false;
let forceMarquee = false;   // 按著 Alt 按下去：就算點在地板上也拉框
// 物件擺放用「四分之一格」對齊（10px），不用整格整格跳；地板類小圖還是整格
const SUB = CELL / 4;
let pointerPx = null;   // 滑鼠目前在畫布上的像素位置
const snapSub = v => Math.floor(v / SUB) * SUB;
// 「只貼在整格」打勾時：物件也整格整格擺（ox、oy 都是 0），不打勾才用四分之一格
const STORAGE_SNAP_WHOLE = 'tudrc_editor_snap_whole_v1';
let snapWhole = false;
try { snapWhole = localStorage.getItem(STORAGE_SNAP_WHOLE) === '1'; } catch (_) {}
// 像素位置 → 擺放位置（格子 c、r＋格內偏移 ox、oy，都是 10px 的倍數）
function subPosAt(x, y) {
  if (snapWhole) return { c: Math.floor((x - OX) / CELL), r: Math.floor((y - OY) / CELL), ox: 0, oy: 0 };
  const gx = snapSub(x - OX), gy = snapSub(y - OY), c = Math.floor(gx / CELL), r = Math.floor(gy / CELL);
  return { c, r, ox: gx - c * CELL, oy: gy - r * CELL };
}
// 物件圖層（會跟角色排前後的那些）＋最上層：1×1 小圖也用四分之一格擺
const isObjectLayer = lid => /^object\d*$/.test(lid) || lid === 'overlay' || lid === 'top';
// 用畫出來的實際位置（含微調）找這個像素點上最上面的物件
// 點選物件：照圖層順序挑，上層的優先（跟右邊圖層面板、畫面上誰蓋誰一樣）；同一層裡比較晚放的優先
// hit(s, t)＝這個物件有沒有被點到。隱藏或鎖定的圖層：選不到／擦不到
function topStampIndex(m, hit) {
  let best = -1, bestRank = -1;
  for (let i = m.stamps.length - 1; i >= 0; i--) {
    const s = m.stamps[i], lid = s.layer || 'top';
    if (hiddenLayers.has(lid) || isLockedLayer(lid)) continue;
    const rank = LAYERS.findIndex(l => l.id === lid);
    if (rank <= bestRank) continue;   // 已經找到更上層的（或同一層、比較晚放的）
    const t = tileById(s.id) || {};
    if (hit(s, t)) { best = i; bestRank = rank; }
  }
  return best;
}
function stampIndexAtPx(m, x, y) {
  return topStampIndex(m, (s, t) => {
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0);
    if (stampHasTransform(s)) return stampHitTest(s, x0, y0, stampW(s, t) * CELL, stampH(s, t) * CELL, x, y);   // 放大、轉過的物件：點畫出來的樣子
    return x >= x0 && x < x0 + stampW(s, t) * CELL && y >= y0 && y < y0 + stampH(s, t) * CELL;
  });
}
const hiddenLayers = new Set();
// 圖層透明度（0～100）：只是蓋地圖時方便看下面的圖層，不存進地圖、遊戲裡也不會變透明
const layerOpacity = new Map();
const layerOpacityOf = lid => layerOpacity.has(lid) ? layerOpacity.get(lid) : 100;
// 鎖定的圖層：看得到、但不能貼圖／擦除／選取／搬動（跟「隱藏」不一樣）
const lockedLayers = new Set();
const isLockedLayer = lid => lockedLayers.has(lid || 'top');
// 選取物件所在的圖層（大圖看 s.layer、小圖看 sel.layer）
function selectionLayer(sel) {
  if (!sel) return null;
  if (sel.type === 'tile') return sel.layer;
  const s = curMap().stamps[sel.index];
  return s ? (s.layer || 'top') : null;
}

const palette = () => BUILTIN_TILES.concat(customTiles);
const tileById = (id) => palette().find(t => t.id === id);
const wallCells = (m) => new Set(m.solid);   // 只有「不可穿透」才擋路

// match：id 前綴字串，或是 (tile) => boolean 的篩選函式（例如依資料夾挑素材）
function mergeDefaultAssetPack(match, storageKey, idOnly = false) {
  if (localStorage.getItem(storageKey)) return false;
  const picks = typeof match === 'function' ? match : (t => String(t.id).startsWith(match));
  const packTiles = SHARED_TILES.filter(picks);
  const baseName = f => String(f || '').replace(/\\/g, '/').split('/').pop().toLowerCase();
  const knownIds = new Set(SHARED_TILES.map(x => x.id));
  packTiles.forEach(t => {
    const filename = baseName(t.file);
    // 先用 id 找；找不到才用檔名找，而且只認「使用者自己加的素材」——
    // 不能拿別的內建素材來改（曾經因為兩張圖都叫 pillar.png，把大廳高柱改壞）。
    const existing = customTiles.find(x => x.id === t.id)
      || (!idOnly && customTiles.find(x => !knownIds.has(x.id) && filename && baseName(x.file) === filename));
    if (existing) {
      existing.file = t.file; existing.w = t.w; existing.h = t.h;
      if (t.flat) existing.flat = true; else delete existing.flat;   // 讓「平貼地面」標記同步到編輯器暫存，匯出才不會掉
      if (t.attach) existing.attach = true; else delete existing.attach;   // 「貼附在後面的東西上」也一樣（js/editor-attach.js）
      if (t.water) existing.water = { ...t.water }; else delete existing.water;   // 「這是水」的設定也一樣
      if (t.pit) existing.pit = { ...t.pit }; else delete existing.pit;   // 「這是坑洞」的設定也一樣
      if (t.baseHp) {
        existing.baseHp = t.baseHp;
        existing.baseDepth = t.baseDepth;
        existing.baseSolid = clone(t.baseSolid || []);
      }
    } else customTiles.push(clone(t));
  });
  localStorage.setItem(storageKey, '1');
  return packTiles.length > 0;
}

// 第一次打開分開後的編輯器：如果舊的共用暫存（分開之前兩個編輯器一起用的）裡有東西，就從那裡接著用，
// 還沒「存到專案」的編輯才不會不見。只搬一次；舊暫存本身不刪。
function oldSharedDraft(key) {
  if (localStorage.getItem(STORAGE_SPLIT_DONE)) return null;
  try { const v = JSON.parse(EditorStore.getItem(key) || 'null'); return Array.isArray(v) && v.length ? v : null; } catch (_) { return null; }
}
// 讀一份素材暫存（沒有或壞掉就回傳空陣列）
function draftTiles(key) { try { const v = JSON.parse(EditorStore.getItem(key) || 'null'); return Array.isArray(v) ? v : []; } catch (_) { return []; } }
function loadTiles() {
  let saved = EditorStore.getItem(STORAGE_TILES);
  // 第一次用共用素材庫：把以前兩個編輯器各自的素材暫存合在一起（同一個素材以這個編輯器的為準），都沒有就用檔案
  let migratedTiles = false;
  if (!saved) {
    const merged = [];
    for (const list of [draftTiles(OWN_OLD_TILES), draftTiles(OTHER_OLD_TILES), oldSharedDraft(OLD_SHARED_TILES) || []])
      for (const tile of list) if (tile && tile.id && !merged.some(x => x.id === tile.id)) merged.push(tile);
    if (merged.length) { saved = JSON.stringify(merged); migratedTiles = true; }
  }
  if (!migratedTiles && typeof DraftSync !== 'undefined') { const merged = DraftSync.load(STORAGE_TILES, SHARED_TILES, { store: EditorStore, label: '素材庫' }); if (merged) saved = JSON.stringify(merged); }   // 三方合併（js/draft-sync.js）
  if (saved) { try { customTiles = JSON.parse(saved); } catch (e) { customTiles = clone(SHARED_TILES); } }
  else customTiles = clone(SHARED_TILES);
  if (!Array.isArray(customTiles)) customTiles = [];
  // 檔案（data/tiles.js）裡有、暫存裡沒有的素材（例如別人新增、你剛 pull 下來的）：補進來
  let filledFromFile = false;
  for (const tile of SHARED_TILES) if (!customTiles.some(x => x.id === tile.id)) { customTiles.push(clone(tile)); filledFromFile = true; }
  if (migratedTiles || filledFromFile) saveTiles();
  if (!Array.isArray(customTiles)) customTiles = [];
  customTiles.forEach(t => { t.w = t.w || 1; t.h = t.h || 1; });

  // 尚未確認的破損建築概念圖不應留在素材清單；只清理先前誤匯入的一批。
  let damageAssetsRemoved = false;
  if (!localStorage.getItem(STORAGE_DAMAGE_ASSETS_CLEANUP)) {
    const before = customTiles.length;
    customTiles = customTiles.filter(t => !String(t.id).startsWith('tile_damage_'));
    damageAssetsRemoved = customTiles.length !== before;
    localStorage.setItem(STORAGE_DAMAGE_ASSETS_CLEANUP, '1');
  }

  // 新素材包各自只自動補入一次；保留使用者原有素材與地圖內容。
  const organizedAssetPaths = {
"images/層級鑰匙.png": "images/items/level-key.png",
"images/手電筒.png": "images/items/flashlight.png",
"images/扭蛋.png": "images/items/gashapon-capsule.png",
"images/杏仁水.png": "images/items/almond-water-large.png",
"images/杏仁水小.png": "images/items/almond-water-small.png",
"images/照明彈.png": "images/items/flare-ammo.png",
"images/置物箱.png": "images/scene-props/storage-locker-closed.png",
"images/置物箱02.png": "images/scene-props/storage-locker-open.png",
"images/置物箱鑰匙.png": "images/items/storage-locker-key.png",
"images/藥罐.png": "images/items/medicine-bottle.png",
"images/醫療箱.png": "images/items/medical-kit.png",
"images/電池.png": "images/items/battery.png",
"images/電源開關-開.png": "images/scene-props/power-switch-on.png",
"images/電源開關-關.png": "images/scene-props/power-switch-off.png",
    'images/書和筆.png': 'images/應變中心/book-and-pen.png',
    'images/樓梯.png': 'images/應變中心/escape-stairs.png',
    'images/雙開門.png': 'images/應變中心/double-door-open.png',
    'images/exec-c68e3f9e-1fbc-46da-a9fe-b0d90fe5f862.png': 'images/宿舍/desk.png',
    'images/exec-e610ecc9-a73b-4d1c-96a0-ed77d8f75795.png': 'images/宿舍/office-chair-back.png',
    'images/圖層 100.png': 'images/宿舍/chair-blue.png',
    'images/圖層 102 拷貝 2.png': 'images/宿舍/shoe-bench.png',
    'images/圖層 105 拷貝.png': 'images/宿舍/desk-lamp.png',
    'images/圖層 111.png': 'images/宿舍/rug-blue.png',
    'images/圖層 113 拷貝.png': 'images/宿舍/wardrobe-lab-coat.png',
    'images/圖層 114 拷貝.png': 'images/宿舍/cabinet-tall.png',
    'images/圖層 114.png': 'images/宿舍/bedside-drawers.png',
    'images/圖層 115.png': 'images/宿舍/computer-monitor.png',
    'images/圖層 116 拷貝.png': 'images/宿舍/bed-horizontal.png',
    'images/圖層 83.png': 'images/宿舍/standing-fan.png',
    'images/圖層 86.png': 'images/宿舍/bed-vertical.png',
    'images/圖層 88.png': 'images/宿舍/air-conditioner.png',
    'images/圖層 90 拷貝.png': 'images/宿舍/window-blinds-wide.png',
    'images/圖層 90.png': 'images/宿舍/window-blinds-narrow.png',
    'images/圖層 98 拷貝 2.png': 'images/宿舍/binder-set.png',
  };
  let organizedPathsChanged = false;
  customTiles.forEach(t => {
    const replacement = organizedAssetPaths[String(t.file || '').replace(/\\/g, '/')];
    if (replacement) { t.file = replacement; organizedPathsChanged = true; }
  });
  const stairsDeskAdded = mergeDefaultAssetPack(t => ['tile_eoc_book_and_pen', 'tile_eoc_escape_stairs', 'tile_eoc_double_door_open'].includes(t.id), STORAGE_EOC_STAIRS_DESK);
  const dormAdded = mergeDefaultAssetPack('tile_dorm_', STORAGE_DORM_PACK);
  if (organizedPathsChanged || stairsDeskAdded || dormAdded) saveTiles();
  const decorAdded = mergeDefaultAssetPack('tile_decor_', STORAGE_DECOR_PACK);
  const obstaclesAdded = mergeDefaultAssetPack('tile_obstacle_', STORAGE_OBSTACLE_PACK);
  const newAssetsAdded = mergeDefaultAssetPack('tile_new_', STORAGE_NEW_ASSETS_PACK);
  const stationHallAdded = mergeDefaultAssetPack('tile_station_hall_', STORAGE_STATION_HALL_PACK);
  const eocAdded = mergeDefaultAssetPack('tile_eoc_', STORAGE_EOC_PACK);
  const bgExtraAdded = mergeDefaultAssetPack(t => String(t.id).startsWith('tile_bg_') && !BACKROOM_CORE_PILLAR_IDS.has(t.id), STORAGE_BG_EXTRA_PACK);
  const fieldAdded = mergeDefaultAssetPack('tile_field_', STORAGE_FIELD_PACK);   // 野營／軍用素材
  const fieldBaseAdded = mergeDefaultAssetPack(t => t.id === 'tile_field_base', STORAGE_FIELD_BASE);
  const scenePropsAdded = mergeDefaultAssetPack(t => String(t.file || '').includes('/scene-props/'), STORAGE_SCENE_PROPS_PACK);
  const propsFurnitureAdded = mergeDefaultAssetPack('tile_prop_', STORAGE_PROPS_FURNITURE);
  const eocHydrantsAdded = mergeDefaultAssetPack(t => t.id === 'tile_eoc_hydrant_red' || t.id === 'tile_eoc_hydrant_white', STORAGE_EOC_HYDRANTS);
  const counselingTissueFixed = mergeDefaultAssetPack(t => t.id === 'tile_counseling_tissue_box', STORAGE_COUNSELING_TISSUE_FIX);
  const noEntryAdded = mergeDefaultAssetPack(t => t.id === 'tile_eoc_no_entry_poster', STORAGE_EOC_NO_ENTRY);
  const counselingRoomAdded = mergeDefaultAssetPack('tile_counseling_', STORAGE_COUNSELING_ROOM_PACK);
  const restaurantAdded = mergeDefaultAssetPack('tile_restaurant_', STORAGE_RESTAURANT_PACK);
  const hospitalAdded = mergeDefaultAssetPack('tile_hospital_', STORAGE_HOSPITAL_PACK);
  const containmentAdded = mergeDefaultAssetPack('tile_containment_', STORAGE_CONTAINMENT_PACK);
  const mrtAdded = mergeDefaultAssetPack('tile_mrt_', STORAGE_MRT_PACK);
  const cvsAdded = mergeDefaultAssetPack('tile_cvs_', STORAGE_CVS_PACK);
  const streetAdded = mergeDefaultAssetPack(t => STREET_PACK_IDS.has(t.id), STORAGE_STREET_PACK);
  const drinkShopAdded = mergeDefaultAssetPack(t => String(t.id).startsWith('tile_street_drink_shop_'), STORAGE_DRINK_SHOP_PACK);
  const ammoCrateOpenAdded = mergeDefaultAssetPack(t => t.id === 'tile_field_ammo_crate_open', STORAGE_AMMO_CRATE_OPEN);
  if (SHARED_TILES.some(t => t.id === 'tile_field_ammo_crate_empty') && mergeDefaultAssetPack(t => t.id === 'tile_field_ammo_crate_empty', STORAGE_AMMO_CRATE_EMPTY)) saveTiles();   // 素材庫裡有了才記「已加過」
  const supplyBoxAdded = mergeDefaultAssetPack(t => t.id === 'tile_field_supply_box', STORAGE_SUPPLY_BOX);
  const oreTilesAdded = mergeDefaultAssetPack(t => String(t.id).startsWith('tile_obstacle_ore_'), STORAGE_ORE_TILES);
  const rockTilesAdded = mergeDefaultAssetPack('tile_obstacle_rock_', 'tudrc_asset_rocks_v2');   // 後補：石頭（小石頭、中石頭 1 格、大石頭 2×2；v2 加中石頭；擋路、虱目魚王會吞來吐人；圖是 tools/draw-falling-rocks.py 畫的）
  const ironGateAdded=mergeDefaultAssetPack('tile_obstacle_irongate','tudrc_irongate_v1');
  const interactiveAdded = mergeDefaultAssetPack('tile_interactive_', 'tudrc_asset_interactive_20261013_v3');
  const poolcoreAdded = mergeDefaultAssetPack('tile_poolcore_', STORAGE_POOLCORE_PACK);
  const poolBaseAdded = mergeDefaultAssetPack(t => t.id === 'tile_mvoe808h', 'tudrc_pool_base_v1', true);   // 池核基地改成可破壞的基地（血量、擋路格）：同步到編輯器暫存，存檔才不會掉
  const hqAdded = mergeDefaultAssetPack('tile_hq_', STORAGE_HQ_PACK);
  const breakableWallAdded = mergeDefaultAssetPack(t => t.id === 'tile_bg_backroom_wall02_breakable', 'tudrc_breakable_wall_v1');   // 後室牆面（可炸開）：js/breakable-walls.js
  const backroomCounterAdded = mergeDefaultAssetPack(t => t.id === 'tile_cvs_checkout_counter_backroom', 'tudrc_backroom_counter_v1');   // 後室商店櫃台（js/shop.js）
  const secretWallAdded = mergeDefaultAssetPack(t => t.id === 'tile_bg_backroom_wall02_secret', 'tudrc_secret_wall_v1');   // 後室牆面（可炸開・隱藏區）
  const mrtHighwallX6Added = mergeDefaultAssetPack('tile_mrt_room_highwallx6', 'tudrc_mrt_highwall_x6_v1');   // 捷運高牆X6：完整／裂縫／破洞／全破＋可炸開、隱藏區版本（js/breakable-walls.js）
  const mrtWallX3Added = mergeDefaultAssetPack('tile_mrt_room_wallx3', 'tudrc_mrt_wall_x3_v1');   // 捷運灰牆X3：完整／裂縫／破洞＋可炸開、隱藏區版本（js/breakable-walls.js）
  const mrtPurpleTrainAdded = mergeDefaultAssetPack('tile_mrt_train_car_', 'tudrc_mrt_purple_train_v1');   // 紫黑色列車（車頭、中段）：已經開過編輯器的人也補進素材清單
  const backgroundExtrasAdded = mergeDefaultAssetPack('tile_bg_extra_', 'tudrc_asset_background_extras_20261018');
  const researchLabAdded = mergeDefaultAssetPack('tile_research_lab_', STORAGE_RESEARCH_LAB_PACK);
  const backroomDamageAdded = mergeDefaultAssetPack(t => BACKROOM_DAMAGE_EXTRA_IDS.has(t.id), STORAGE_BACKROOM_DAMAGE_EXTRA);
  const backroomEdgeAdded = mergeDefaultAssetPack(t => t.id === 'tile_bg_backroom_floor05' || t.id === 'tile_bg_backroom_floor06', STORAGE_BACKROOM_FLOOR_EDGE);
  const backroomWallHalfHoleAdded = mergeDefaultAssetPack(t => t.id === 'tile_bg_backroom_wall02_half' || t.id === 'tile_bg_backroom_wall02_hole', STORAGE_BACKROOM_WALL_HALF_HOLE);
  const backroomDoorWoodAdded = mergeDefaultAssetPack(t => t.id === 'tile_bg_backroom_door_wood', STORAGE_BACKROOM_DOOR_WOOD);
  const oilTankAdded = mergeDefaultAssetPack(t => t.id === 'tile_new_decor_oil_tank', STORAGE_OIL_TANK);
  const oldPenCount = customTiles.length;
  customTiles = customTiles.filter(t => !OLD_GRAFFITI_PEN_TILES[t.id]);   // 拿掉舊的紅／藍／黑塗鴉筆素材
  const graffitiPensAdded = mergeDefaultAssetPack(t => t.id === 'tile_interactive_pickup_graffiti', STORAGE_GRAFFITI_PENS) || customTiles.length !== oldPenCount;
  const trainingRoomAdded = mergeDefaultAssetPack('tile_training_', 'tudrc_asset_pack_training_room_v2');   // 地下訓練室素材包
  const floorSignsAdded = mergeDefaultAssetPack('tile_eoc_floor_sign_', 'tudrc_asset_eoc_floor_signs_v1', true);   // 應變中心：樓層標示 1F～4F、B1～B4
  const ballBedAdded = mergeDefaultAssetPack(t => t.id === 'tile_eoc_ball_bed', 'tudrc_asset_eoc_ball_bed_v1', true);   // 應變中心：球球的床（球球會去睡，js/ball-poses.js）
  const doorKeyAdded = mergeDefaultAssetPack(t => t.id === 'tile_interactive_pickup_backroom_door_key', 'tudrc_asset_pack_door_key_v1');   // 地上撿的後室門鑰匙（js/doors.js）
  const backroomCorePillarsAdded = mergeDefaultAssetPack(t => BACKROOM_CORE_PILLAR_IDS.has(t.id), STORAGE_BACKROOM_CORE_PILLARS, true);
  let restaurantChairsFixed = false;
  if (!localStorage.getItem(STORAGE_RESTAURANT_CHAIR_FIX)) {   // 素材 id 不變，地圖上的擺放不受影響
    for (const id of ['tile_restaurant_water_dispenser_01', 'tile_restaurant_water_dispenser_02']) {
      const src = SHARED_TILES.find(t => t.id === id), own = customTiles.find(t => t.id === id);
      if (src && own) { own.file = src.file; own.name = src.name; restaurantChairsFixed = true; }
    }
    localStorage.setItem(STORAGE_RESTAURANT_CHAIR_FIX, '1');
  }
  // 破損建築：新素材（tile_dmg_）＋從 item-decorate 搬過來的裂痕／碎石（更新路徑與尺寸，地圖上的擺放不變）
  const damagedAdded = mergeDefaultAssetPack(t => String(t.file || '').includes('/破損建築/'), STORAGE_DAMAGED_PACK);
  // 兩個「柱子」曾因同檔名互相覆蓋：大廳高柱改回 2×8、補回應變中心的柱子
  const sizeFixed = mergeDefaultAssetPack(t => t.id === 'tile_station_hall_pillar' || t.id === 'tile_eoc_pillar', STORAGE_TILE_SIZE_FIX);
  const eocPosterAdded = mergeDefaultAssetPack(t => t.id === 'tile_eoc_distance_poster', STORAGE_EOC_POSTER);
  const eocWallAdded = mergeDefaultAssetPack(t => t.id === 'tile_eoc_security_door' || t.id === 'tile_eoc_fire_hydrant', STORAGE_EOC_WALL_ITEMS);
  if (poolBaseAdded || supplyBoxAdded || backgroundExtrasAdded || ironGateAdded || interactiveAdded || decorAdded || obstaclesAdded || newAssetsAdded || stationHallAdded || eocAdded || bgExtraAdded || damageAssetsRemoved || damagedAdded || sizeFixed || eocPosterAdded || eocWallAdded || fieldAdded || fieldBaseAdded || scenePropsAdded || counselingRoomAdded || restaurantAdded || hospitalAdded || containmentAdded || mrtAdded || cvsAdded || streetAdded || drinkShopAdded || ammoCrateOpenAdded || oreTilesAdded || rockTilesAdded || poolcoreAdded || hqAdded || breakableWallAdded || secretWallAdded || mrtWallX3Added || mrtPurpleTrainAdded || mrtHighwallX6Added || backroomCounterAdded || researchLabAdded || backroomDamageAdded || backroomEdgeAdded || backroomWallHalfHoleAdded || backroomDoorWoodAdded || backroomCorePillarsAdded || restaurantChairsFixed || propsFurnitureAdded || eocHydrantsAdded || counselingTissueFixed || noEntryAdded || oilTankAdded || graffitiPensAdded || doorKeyAdded || trainingRoomAdded || floorSignsAdded || ballBedAdded) saveTiles();

  // 一次性遷移：圖片已搬到 images/ 資料夾，把瀏覽器暫存裡的舊路徑自動更新
  let migrated = false;
  customTiles.forEach(t => {
    if (t.file === 'background/roadblocks.png') { t.file = 'images/item-obstacle/04roadblocks.png'; migrated = true; }
    else if (t.file && t.file.startsWith('background/')) { t.file = 'images/' + t.file; migrated = true; }
  });
  if (migrated) saveTiles();
}
// ================= 共用素材庫 =================
// 兩個編輯器的素材（磚塊）是同一份：存在共用暫存 STORAGE_TILES、存到專案時寫進 data/tiles.js。
// 兩個編輯器同時開著時，一邊加／改／刪素材，另一邊馬上收到（BroadcastChannel），不用重新整理。
const tileChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tudrc_shared_tiles') : null;
const foreignTiles = new Map();   // 另一個編輯器加進來的素材（Ctrl+Z 回到更早的步驟時不要把它們弄丟）
function saveTiles() {
  EditorStore.setItem(STORAGE_TILES, JSON.stringify(customTiles)).catch(e => setStatus('⚠️ 素材暫存失敗（' + (e && e.name || e) + '）', '#ff8f8f'));
  if (tileChannel) tileChannel.postMessage({ from: EDITOR_SETTINGS.editorName, tiles: customTiles });
}
if (tileChannel) tileChannel.onmessage = e => {
  const list = e.data && e.data.tiles; if (!Array.isArray(list)) return;
  const added = list.filter(tile => !customTiles.some(x => x.id === tile.id));
  added.forEach(tile => foreignTiles.set(tile.id, tile));
  for (const tile of list) { const old = customTiles.find(x => x.id === tile.id); if (old && old.file !== tile.file) delete tileImgCache[tile.id]; }   // 圖片換了：重新載入
  customTiles = list;
  if (!tileById(brush.tile)) brush = { mode: brush.mode, tile: 'floor' };
  preloadTiles(); renderPalette(); draw(); refreshSelPanel();
  setStatus((e.data.from || '另一個編輯器') + '更新了素材庫' + (added.length ? '：新增「' + added.map(x => x.name).join('、') + '」' : ''), '#8fd3ff');
};

function loadMaps() {
  let saved = EditorStore.getItem(STORAGE_MAPS);
  const shared = !saved && EDITOR_SETTINGS.migrateOldShared ? oldSharedDraft(OLD_SHARED_MAPS) : null;
  const sharedMaps = shared ? shared.filter(m => m && !m.safe) : null;   // 舊共用暫存：只搬戰鬥地圖（基地地圖由基地編輯器自己搬）
  if (sharedMaps && sharedMaps.length) saved = JSON.stringify(sharedMaps);
  localStorage.setItem(STORAGE_SPLIT_DONE, '1');
  // 暫存和專案檔三方合併：朋友推送、你剛拉下來的修改不會被舊暫存蓋掉（js/draft-sync.js）
  if (!(sharedMaps && sharedMaps.length) && typeof DraftSync !== 'undefined') { const merged = DraftSync.load(STORAGE_MAPS, EDITOR_SOURCE_MAPS, { store: EditorStore, label: EDITOR_SETTINGS.mapLabel }); if (merged) saved = JSON.stringify(merged); }
  if (saved) { try { maps = JSON.parse(saved); } catch (e) { maps = clone(EDITOR_SOURCE_MAPS); } }
  else maps = clone(EDITOR_SOURCE_MAPS);
  if (!Array.isArray(maps) || maps.length === 0) maps = clone(EDITOR_SOURCE_MAPS);
  // 專案檔記著已經刪掉的地圖（別人刪的）：瀏覽器暫存裡還有的話也拿掉（至少留一張）
  let restoredDefaults = false;
  const keep = maps.filter(m => !FILE_DELETED_MAPS.includes(m.id));
  if (keep.length && keep.length !== maps.length) { maps = keep; restoredDefaults = true; }
  // 專案資料中若有瀏覽器暫存缺少的地圖，只補上缺少的項目，保留使用者目前的編輯內容。刪掉的地圖不補回來。
  EDITOR_SOURCE_MAPS.forEach(defaultMap => {
    if (deletedMapIds.has(defaultMap.id)) return;
    if (!maps.some(map => map.id === defaultMap.id)) {
      maps.push(clone(defaultMap));
      restoredDefaults = true;
    }
  });
  maps.forEach(fixMap);
  if (restoredDefaults || (sharedMaps && sharedMaps.length)) EditorStore.setItem(STORAGE_MAPS, JSON.stringify(maps));
  curId = maps[0].id;
}
// 補齊欄位；把舊格式一次性遷移（tiles平面→layers.floor；walls→solid）
function fixMap(m) {
  if (!m.layers) { m.layers = {}; if (m.tiles) m.layers.floor = m.tiles; }
  if (m.layers.deco) { m.layers.object = Object.assign({}, m.layers.object || {}, m.layers.deco); delete m.layers.deco; }  // 舊「裝飾層」併入「物件」
  layersOf(m).forEach(l => { m.layers[l.id] = m.layers[l.id] || {}; });
  for (const l in m.layers) for (const k in m.layers[l]) if (OLD_GRAFFITI_PEN_TILES[m.layers[l][k]]) m.layers[l][k] = OLD_GRAFFITI_PEN_TILES[m.layers[l][k]];   // 舊的紅／藍／黑塗鴉筆 → 同一支
  (m.stamps || []).forEach(s => { if (OLD_GRAFFITI_PEN_TILES[s.id]) s.id = OLD_GRAFFITI_PEN_TILES[s.id]; });
  delete m.tiles;
  m.stamps = m.stamps || [];
  m.stamps.forEach(s => { if (!s.layer) s.layer = 'top'; });   // 舊大圖預設在最上層
  if (!m.solid) {
    m.solid = []; m.breakable = [];
    if (Array.isArray(m.walls)) m.walls.forEach(k => m.solid.push(k));
    for (const k in m.layers.floor) {
      const t = tileById(m.layers.floor[k]);
      if (t && t.role === 'wall' && m.solid.indexOf(k) < 0) m.solid.push(k);
      if (t && t.role === 'obstacle' && m.breakable.indexOf(k) < 0) m.breakable.push(k);
    }
  }
  m.breakable = m.breakable || [];
  delete m.walls;
  delete m.entrances;   // 舊的波次入口：已經不用了
  m.camp = m.camp || [];
  m.coreSpots = Array.isArray(m.coreSpots) ? [...new Set(m.coreSpots)] : [];
  if (Array.isArray(m.fogTrees) && m.fogTrees.length) m.fogTrees = [...new Set(m.fogTrees)]; else delete m.fogTrees;
  if (Array.isArray(m.fogArea) && m.fogArea.length) m.fogArea = [...new Set(m.fogArea)]; else delete m.fogArea;   // 🌫️ 起霧範圍：['欄,列'…]，有畫＝只有這一區起霧（js/fog.js）   // 🌲 霧樹：['欄,列'…]（js/fog.js）
  if (Array.isArray(m.vines) && m.vines.length) m.vines = [...new Set(m.vines)]; else delete m.vines;   // 🌿 垂吊藤蔓：['欄,列'…]（js/vines.js）
  if (Array.isArray(m.vinesHang) && m.vinesHang.length) m.vinesHang = [...new Set(m.vinesHang)]; else delete m.vinesHang;
  if (Array.isArray(m.vinesFerry)) m.vinesFerry = m.vinesFerry.filter(f => f && typeof f.at === 'string' && typeof f.to === 'string');   // 🌿➡ 傳送藤蔓：[{ at: '欄,列', to: '落點欄,列' }]（js/vines.js）
  if (!(m.vinesFerry && m.vinesFerry.length)) delete m.vinesFerry;
  if (Array.isArray(m.fkLeaps)) m.fkLeaps = m.fkLeaps.filter(f => f && typeof f.at === 'string' && typeof f.to === 'string' && f.at !== f.to);   // 🐬 魚頭王海豚躍路線：[{ at: '起跳欄,列', to: '落水欄,列' }]（js/fish-king.js）
  if (!(m.fkLeaps && m.fkLeaps.length)) delete m.fkLeaps;   // 🪢 倒吊藤蔓：['欄,列'…]（js/vines.js）
  if (Array.isArray(m.leafPiles) && m.leafPiles.length) m.leafPiles = [...new Set(m.leafPiles)]; else delete m.leafPiles;   // 🍂 樹葉堆：['欄,列'…]（js/leaf-piles.js）
  if (Array.isArray(m.bossDrops) && m.bossDrops.length) m.bossDrops = [...new Set(m.bossDrops)]; else delete m.bossDrops;   // 🦋 BOSS 丟人落點：['欄,列'…]（js/moth-boss.js 人面蝶后抓人後只丟在這些格子）
  m.spawnZone = Array.isArray(m.spawnZone) ? [...new Set(m.spawnZone)] : [];   // 怪物出生區（空的＝照舊：黑暗處都可能生怪）
  if (Array.isArray(m.deck) && m.deck.length) m.deck = [...new Set(m.deck)]; else delete m.deck;   // 🌉 2樓地面：['欄,列'…]（js/pathfinding.js）
  if (typeof MapLevels !== 'undefined' && typeof tileById === 'function') MapLevels.syncDeck(m, tileById);   // 2 樓地面自動從圖層算的地圖：照現在的圖層、牆地板標記重算（js/map-levels.js）
  if (Array.isArray(m.ramps) && m.ramps.length) m.ramps = [...new Set(m.ramps)]; else delete m.ramps;
  if (Array.isArray(m.solid2) && m.solid2.length) m.solid2 = [...new Set(m.solid2)]; else delete m.solid2;
  if (Array.isArray(m.track) && m.track.length) m.track = [...new Set(m.track)]; else delete m.track;   // 🛤️ 軌道（js/mrt-track.js）
  if (typeof MapLevels !== 'undefined') MapLevels.normalize(m);   // 🏢 樓層資料：陸橋（bridge）一定在 2 樓地面上、不是出入口；舊的 only2 換成 bridge（js/map-levels.js）
  // 異質鑰匙規則（data/core-keys.js）：沒設＝不掉；all＝每顆核心都掉；boss＝勾選的 BOSS 守的核心才掉
  if (m.coreKeys && m.coreKeys.mode === 'all') m.coreKeys = { mode: 'all' };
  else if (m.coreKeys && m.coreKeys.mode === 'boss') m.coreKeys = { mode: 'boss', bosses: [...new Set((m.coreKeys.bosses || []).filter(b => typeof CORE_KEY_BOSSES === 'undefined' || CORE_KEY_BOSSES[b]))] };
  else delete m.coreKeys;
  m.coreCount = m.coreCount != null && Number.isFinite(Number(m.coreCount))
    ? Math.max(1, Math.min(20, Math.floor(Number(m.coreCount))))
    : Math.max(1, Math.min(20, Math.floor(Number(m.difficulty) || 1)));
  m.rules = Object.assign({
    money: 5000, guide: 100, guideRegen: 9,
    speed: 44, reward: 8,   // 舊地圖（沒設定怪物組合）的史萊姆速度與獎勵
  }, m.rules || {});
  for (const k of ["waves", "count", "countAdd", "hp", "hpAdd", "speedAdd", "gap", "gapSub", "lives"]) delete m.rules[k];   // 舊的波次規則：已經不用了
  m.name = m.name || '未命名地圖'; m.desc = m.desc || '';
  m.solidOffsets = m.solidOffsets || {};   // 不可穿透格的像素微調：'c,r' → [dx, dy]
  // 沒有紅格就不留微調；但「🪨 裂開後擋路」的格子也有微調（存在同一個 solidOffsets），要留著
  // （以前只看紅格，一打開地圖就把台北車站大廳裂縫的微調全清掉了）
  Object.keys(m.solidOffsets).forEach(k => { if (!nudgeCellOk(m, k)) delete m.solidOffsets[k]; });
  m.safe = !!m.safe;   // 安全場景：遊戲裡不生怪、不套黑幕
  m.npcs = !!m.npcs;   // 場景 NPC：這張地圖會不會出現克莉思、路德等人
  if (!(m.underMap && m.underMap.map)) delete m.underMap;   // 🚇 底下透出的地圖：{ map, dark, blur, dx, dy, aboveDark }（js/under-map.js）
  if (m.story) m.story = true; else delete m.story;   // 劇情地圖（時間暫停）：只有溫特一個人進來看劇情（js/maploader.js 的 MAP_STORY）
  m.portals = Array.isArray(m.portals) ? m.portals : [];   // 出入口：[{c,r,to:目標地圖id, hidden?:隱藏地道（球球找到才出現）, at?:[欄,列]＝同地圖傳送點要送到哪一格}]
  m.hiddenPickups = Array.isArray(m.hiddenPickups) ? m.hiddenPickups : [];   // 隱藏的拾取物（沒有亮點）：['圖層:c,r'…]（大圖用左上角那一格）
  fixCapKing(m);
  m.cols = m.cols || 32; m.rows = m.rows || 18;   // 地圖大小（舊地圖沒存就用預設）
  return m;
}
// 同地圖傳送點：出入口通往自己這張地圖，at 記著要送到哪一格（遊戲裡 js/portals.js 的 teleportInMap）
const isSameMapPortal = (p, m) => !!(p && m && p.to === m.id && Array.isArray(p.at));
let solidSize = 1, solidPaintAdd = true;   // 🧱 不可穿透筆刷大小（1＝1×1、2＝2×2、3＝3×3，按 🧱 跳出選單選）；按下那一格決定這一筆是「畫」還是「擦」
let fkLeapFrom = null;   // 正在畫魚頭王海豚躍路線：已點了起跳那一格、等點落水那一格 { mapId, key }
let ferryFrom = null;   // 正在放傳送藤蔓：已點了藤蔓那一格、等點落點 { mapId, key }
let portalLinkFrom = null;   // 正在設傳送點：已點了第一格、等第二格 { mapId, c, r, oneWay }（oneWay＝單向，不在對面放回程的傳送點）
// ---- 遊戲畫質：畫布用跟遊戲一樣的放大倍率畫（js/config.js 的 VIEW_ZOOM，1.5 倍＝一格 60px）----
// 遊戲裡地圖放大 1.5 倍，60px 的素材剛好 1 個像素對 1 個像素；編輯器原本一格只畫 40px，
// 60px 的素材被縮小，有的 1px 線會不見、有的會變 2px。打開這個就能看到素材在遊戲裡真正的樣子（點擊、擺放都照常）。
const EDITOR_RES_KEY = 'tudrc_map_editor_game_res';
const GAME_PX = 1 / (typeof VIEW_ZOOM !== 'undefined' ? VIEW_ZOOM : 1.5);   // 遊戲畫面上 1 個像素＝地圖座標多少（方向鍵微調一次移這麼多）
let EDITOR_RES = (() => { try { return localStorage.getItem(EDITOR_RES_KEY) === '1' ? (typeof VIEW_ZOOM !== 'undefined' ? VIEW_ZOOM : 1.5) : 1; } catch (_) { return 1; } })();
// 依目前地圖的大小調整格數與畫布（畫布太大時外框會出現捲軸）
function applyMapSize() {
  const m = curMap();
  syncLayers(); renderLayers();   // 每張地圖的圖層可能不一樣
  COLS = m.cols; ROWS = m.rows;
  const w = Math.round(COLS * CELL * EDITOR_RES), h = Math.round(ROWS * CELL * EDITOR_RES);   // 遊戲畫質：畫布的像素變多，顯示大小不變
  if (cv.width !== w || cv.height !== h) {
    cv.width = w; cv.height = h;
    ctx.imageSmoothingEnabled = false;   // 改畫布大小會重置設定，要再關一次模糊
  }
  applyZoom();   // 依目前縮放倍率設定顯示大小
}
// ---- 縮放：只改「顯示大小」，畫布內部解析度不變；點擊座標會自動換算，不受影響 ----
let editorZoom = 0;   // 0＝尚未設定；第一次載入會自動「全覽整張」
function fitZoom() {
  const wrap = document.getElementById('wrap');
  const availW = Math.max(120, wrap.clientWidth - 4);
  const maxHeight = parseFloat(getComputedStyle(wrap).maxHeight);
  const availH = Math.max(120, (Number.isFinite(maxHeight) ? maxHeight : window.innerHeight * 0.88) - 20);
  return Math.max(0.1, Math.min(1, Math.min(availW / (COLS * CELL), availH / (ROWS * CELL))));
}
function applyZoom() {
  if (!editorZoom) editorZoom = fitZoom();
  cv.style.maxWidth = 'none';
  cv.style.width = Math.round(COLS * CELL * editorZoom) + 'px';   // 顯示大小照地圖的格數算（遊戲畫質打開也一樣大）
  cv.style.height = Math.round(ROWS * CELL * editorZoom) + 'px';
  const lbl = document.getElementById('zoomLabel');
  if (lbl) lbl.textContent = Math.round(editorZoom * 100) + '%';
}
function setZoom(z) { editorZoom = Math.max(0.1, Math.min(3, z)); applyZoom(); }
document.getElementById('zoomIn').onclick = () => setZoom(editorZoom * 1.25);
document.getElementById('zoomOut').onclick = () => setZoom(editorZoom / 1.25);
document.getElementById('zoomFit').onclick = () => { editorZoom = fitZoom(); applyZoom(); };
document.getElementById('zoom100').onclick = () => setZoom(1);
// 「🎮 遊戲畫質」按鈕（放在 1:1 旁邊）：打開＝畫布跟遊戲一樣 1.5 倍，並縮放到跟遊戲一樣大（畫面上 1 個像素＝素材 1 個像素）
(() => {
  const z = document.getElementById('zoom100'); if (!z) return;
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'gameRes';
  b.title = '用跟遊戲一樣的放大倍率畫地圖（一格 60px）：素材的細線不會被縮掉或變粗，看到的就是遊戲裡的樣子';
  const label = () => { b.textContent = EDITOR_RES > 1 ? '🎮 遊戲畫質：開' : '🎮 遊戲畫質：關'; b.setAttribute('aria-pressed', String(EDITOR_RES > 1)); };
  b.onclick = () => {
    EDITOR_RES = EDITOR_RES > 1 ? 1 : (typeof VIEW_ZOOM !== 'undefined' ? VIEW_ZOOM : 1.5);
    try { localStorage.setItem(EDITOR_RES_KEY, EDITOR_RES > 1 ? '1' : '0'); } catch (_) {}
    label(); applyMapSize();
    if (EDITOR_RES > 1) setZoom(EDITOR_RES);   // 跟遊戲一樣大
    draw();
  };
  label(); z.after(b);
})();
// Alt＋滑鼠滾輪：在地圖上直接縮放（往上滾＝放大、往下滾＝縮小），以滑鼠所在的位置為中心
document.getElementById('wrap').addEventListener('wheel', e => {
  if (!e.altKey || !e.deltaY) return;
  e.preventDefault();
  const wrap = e.currentTarget, rect = wrap.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;   // 滑鼠在地圖框裡的位置
  const old = editorZoom;
  const wx = (wrap.scrollLeft + mx - cv.offsetLeft) / old, wy = (wrap.scrollTop + my - cv.offsetTop) / old;   // 滑鼠指著地圖的哪一點
  setZoom(editorZoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  wrap.scrollLeft = wx * editorZoom + cv.offsetLeft - mx;   // 縮放後讓同一點還在滑鼠底下
  wrap.scrollTop = wy * editorZoom + cv.offsetTop - my;
}, { passive: false });
document.getElementById('expandEditor')?.addEventListener('click', () => {
  const expanded = document.body.classList.toggle('wide-editor');
  const button = document.getElementById('expandEditor');
  button.textContent = expanded ? '↙ 還原編輯區' : '⛶ 放大編輯區';
  button.setAttribute('aria-pressed', String(expanded));
  // 保留縮放倍率和目前編輯位置，只增加可見空間。
});
// 地圖暫存放在瀏覽器資料庫（js/map-editor-store.js）；寫入失敗要大聲提醒
function saveMaps() {
  auto1FCache = null;   // 地圖改了：1 樓自動擋住的格子下次重算
  if (typeof MapLevels !== 'undefined') { const m = curMap(); if (m && MapLevels.syncDeck(m, tileById) && typeof levelCache !== 'undefined') levelCache = null; }   // 2 樓地面自動模式：搬了圖、改了圖層就重算（js/map-levels.js）
  saveDeletedMaps();   // 刪掉的地圖記下來；復原回來的拿掉記號
  EditorStore.setItem(STORAGE_MAPS, JSON.stringify(maps)).catch(e => setStatus('⚠️ 自動存檔失敗（' + (e && e.name || e) + '）：請馬上按「💾 存到專案」或「下載」保存！', '#ff8f8f'));
  setStatus('已自動存檔 ✓', '#7ee0c0');
  if (typeof refreshStorageInfoSoon === 'function') refreshStorageInfoSoon();
  refreshLayerListSoon();   // 圖層的物件清單、物件數量跟著更新
}
const curMap = () => maps.find(m => m.id === curId) || maps[0];

function setStatus(text, color) { const el = document.getElementById('status'); el.textContent = text; el.style.color = color || '#7ee0c0'; }

// ================= 回復（Undo / Ctrl+Z）=================
let undoStack = [], redoStack = [], redoBaseSnapshot = null;
function snapshot() { return JSON.stringify({ maps, tiles: customTiles, curId }); }
function pushUndo() {
  const current = snapshot();
  if (redoStack.length && current !== redoBaseSnapshot) redoStack = [];
  if (undoStack.length && undoStack[undoStack.length - 1] === current) return;   // 跟上一步一模一樣（只是點選、拉框）就不用多存一筆，不然 Ctrl+Z 會一直退到空步驟
  undoStack.push(current); if (undoStack.length > 60) undoStack.shift();
}
function undo() {
  if (!undoStack.length) { setStatus('沒有可回復的步驟了', '#9aa4b2'); return; }
  if (redoStack.length && snapshot() !== redoBaseSnapshot) redoStack = [];
  redoStack.push(snapshot());
  restoreEditorSnapshot(undoStack.pop());
  redoBaseSnapshot = snapshot();
  setStatus('已回復上一步（還剩 ' + undoStack.length + ' 步可回復）', '#7ee0c0');
}
function redo() {
  if (snapshot() !== redoBaseSnapshot) redoStack = [];
  if (!redoStack.length) { setStatus('沒有可重做的步驟了', '#9aa4b2'); return; }
  undoStack.push(snapshot()); if (undoStack.length > 60) undoStack.shift();
  restoreEditorSnapshot(redoStack.pop());
  redoBaseSnapshot = snapshot();
  setStatus('已重做上一步（還剩 ' + redoStack.length + ' 步可重做）', '#7ee0c0');
}
function restoreEditorSnapshot(value) {
  const s = JSON.parse(value);
  maps = s.maps; customTiles = s.tiles; curId = s.curId;
  for (const [id, tile] of foreignTiles) if (!customTiles.some(x => x.id === id)) customTiles.push(tile);   // 另一個編輯器加的素材留著
  selection = null; selections = [];
  if (typeof refreshStampTransformPanel === 'function') refreshStampTransformPanel();   // 復原後選取清空：面板改回顯示筆刷
  if (!maps.some(m => m.id === curId)) curId = maps[0].id;
  if (!tileById(brush.tile)) brush = { mode: brush.mode, tile: 'floor' };
  saveDeletedMaps();   // 復原／重做刪除地圖：「已刪除」記號跟著更新
  EditorStore.setItem(STORAGE_MAPS, JSON.stringify(maps));
  saveTiles();   // 素材庫共用：回復後的素材也同步給另一個編輯器
  checkResult = null;
  applyMapSize(); refreshMapSelect(); renderPalette(); loadRules(); draw();
}
// ---- 複製／貼上（Ctrl+C／Ctrl+V）：把選取的物件（可以多選）整組複製，貼在滑鼠所在的格子 ----
// ・貼上時整組的形狀不變：整組最左上的那一格對到滑鼠的格子（大圖的格內微調 ox、oy 照抄）；滑鼠不在地圖上就貼在原本那組的右邊
// ・同一層同一格已經有小圖的話會蓋過去（跟貼圖一樣）；貼好的那一組會變成選取狀態，可以直接拖曳、再貼、或刪除
// ・貼上的物件會排在原本那個物件的正上方（圖層物件清單裡就在它上面一格），不會跑到整個圖層的最上層
// ・剪貼簿只存在這個編輯器頁面裡（可以貼到別張地圖）；Ctrl+Z 可以復原
let editorClipboard = null;
function copySelection() {
  const m = curMap(), items = [];
  for (const sel of selections) {
    if (sel.type === 'stamp') { const s = m.stamps[sel.index]; if (s) items.push({ stamp: clone(s), src: s, srcMap: m.id }); }   // src＝原本那個物件：貼上時插在它上面
    else { const id = m.layers[sel.layer] && m.layers[sel.layer][sel.key]; if (!id) continue; const [c, r] = sel.key.split(',').map(Number); items.push({ tile: { layer: sel.layer, c, r, id } }); }
  }
  if (!items.length) return;
  const cs = items.map(it => (it.stamp || it.tile).c), rs = items.map(it => (it.stamp || it.tile).r);
  editorClipboard = { items, c0: Math.min(...cs), r0: Math.min(...rs), w: Math.max(...cs) - Math.min(...cs) + 1, from: [Math.min(...cs), Math.min(...rs)] };
  setStatus('已複製 ' + items.length + ' 個物件（Ctrl+V 貼在滑鼠的位置）', '#7ee0c0');
}
function pasteClipboard() {
  const cb = editorClipboard; if (!cb || !cb.items.length) { setStatus('還沒有複製東西（先選取，再按 Ctrl+C）', '#ffd24a'); return; }
  const m = curMap();
  const [tc, tr] = hoverCell || [cb.from[0] + cb.w, cb.from[1]];   // 滑鼠不在地圖上：貼在原本那組的右邊
  const dc = tc - cb.c0, dr = tr - cb.r0, layerOk = lid => m.layers[lid] ? lid : activeLayer;   // 貼到別張地圖、沒有那個圖層：改放目前圖層
  pushUndo();
  const picked = [], stampsToAdd = []; let skipped = 0;
  for (const it of cb.items) {
    if (it.tile) {
      const c = it.tile.c + dc, r = it.tile.r + dr, lid = layerOk(it.tile.layer);
      if (!inGrid(c, r) || isLockedLayer(lid) || hiddenLayers.has(lid)) { skipped++; continue; }
      (m.layers[lid] = m.layers[lid] || {})[c + ',' + r] = it.tile.id;
      picked.push({ type: 'tile', layer: lid, key: c + ',' + r });
    } else {
      const s = clone(it.stamp); s.c += dc; s.r += dr; s.layer = layerOk(s.layer || 'top');
      if (!inGrid(s.c, s.r) || isLockedLayer(s.layer) || hiddenLayers.has(s.layer)) { skipped++; continue; }
      stampsToAdd.push({ s, it });
    }
  }
  // 物件：插在「原本那個物件」的正上方（物件清單裡緊接在它後面＝畫在它上面），不要一律跑到圖層最上層；
  // 貼到別張地圖、或原本那個已經刪掉了，才放到最上層
  for (const { s, it } of stampsToAdd) {
    let at = it.srcMap === m.id ? m.stamps.indexOf(it.src) : -1;
    if (at < 0 && it.srcMap === m.id) { const want = JSON.stringify(it.stamp); at = m.stamps.findIndex(x => JSON.stringify(x) === want); }   // 復原（Ctrl+Z）過後物件會換成新的一份：用內容找
    if (at >= 0) m.stamps.splice(at + 1, 0, s); else m.stamps.push(s);
  }
  for (const { s } of stampsToAdd) picked.push({ type: 'stamp', index: m.stamps.indexOf(s) });
  if (brush.mode !== 'select') { brush = { mode: 'select', tile: brush.tile }; updateToolUI(); renderPalette(); }
  selections = picked; selection = picked[picked.length - 1] || null;
  saveMaps(); draw(); refreshSelPanel(); refreshLayerListSoon();
  setStatus('已貼上 ' + picked.length + ' 個物件' + (skipped ? '（' + skipped + ' 個超出地圖或圖層鎖住／隱藏，沒貼）' : '') + '，Ctrl+Z 可以復原', '#7ee0c0');
}
window.addEventListener('keydown', e => {
  const inField = /^(input|textarea)$/i.test(e.target.tagName || '');
  if (!inField && e.key === 'Alt' && !tempTool) { e.preventDefault(); enterTemp('pick'); return; }
  if (!inField && (e.key === 'Control' || e.key === 'Meta') && !tempTool) { enterTemp('select'); return; }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) { if (inField) return; e.preventDefault(); undo(); }
  if ((e.ctrlKey || e.metaKey) && !inField && ((e.key.toLowerCase() === 'y') || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); return; }
  if ((e.ctrlKey || e.metaKey) && !inField && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c') { if (selections.length) { e.preventDefault(); copySelection(); } return; }   // 複製選取的物件
  if ((e.ctrlKey || e.metaKey) && !inField && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteClipboard(); return; }   // 貼在滑鼠的位置
  if (e.key === 'Delete' && !inField && selections.length) { e.preventDefault(); deleteSelection(); }
  if (!inField && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); flipAction('x'); }
  // 工具快捷鍵：Q＝選取、E＝清除、I＝吸管（上下翻沒有快捷鍵，請點按鈕）
  const toolKey = { q: 'select', e: 'erase', i: 'pick' }[String(e.key).toLowerCase()];
  if (!inField && toolKey && !e.ctrlKey && !e.metaKey && !e.altKey && !tempTool) {
    e.preventDefault();
    const btn = document.querySelector('.tool[data-mode="' + toolKey + '"]'); if (btn) btn.click();
    return;
  }
  if (!inField && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); rotateAction(); }
  // 方向鍵：微調選取物件的位置（不貼齊格線；按住 Shift 一次移多一點）
  // 1×1 小圖原本存成「格子」，格子只有格座標、沒有像素位移 → 第一次微調時先轉成 1×1 大圖。
  // 碰撞微調：方向鍵移動選中紅格的擋路範圍（可以多選，選中的格子一起移；Shift 一次多移一點，Delete 歸零，Esc 取消選取）
  if (!inField && brush.mode === 'portalnudge' && portalNudgeTarget(curMap())) {   // 出入口微調：方向鍵移動、[ ] 調範圍、Delete 重設、Esc 取消選取
    const p = portalNudgeTarget(curMap()), step = e.shiftKey ? 10 : 1;
    if (e.key === 'Escape') { e.preventDefault(); portalNudgeKey = null; draw(); setStatus('已取消選取', '#9aa4b2'); return; }
    if (portalLandMode) {   // 🦶 調落地點：方向鍵移動落地點、Delete 改回自動
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); setPortalLand(p, null); return; }
      const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) { e.preventDefault(); const cur = portalLandOf(p); setPortalLand(p, [cur[0] + mv[0], cur[1] + mv[1]]); return; }
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); setPortalNudge(p, { ox: 0, oy: 0, radius: PORTAL_RADIUS_DEFAULT }); return; }
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (move) { e.preventDefault(); setPortalNudge(p, { ox: (p.ox || 0) + move[0], oy: (p.oy || 0) + move[1] }); return; }
    const size = { '[': -step, '{': -step, ']': step, '}': step }[e.key];
    if (size) { e.preventDefault(); setPortalNudge(p, { radius: (p.radius || PORTAL_RADIUS_DEFAULT) + size }); return; }
  }
  if (!inField && brush.mode === 'solidnudge' && (solidNudgeCells.size || solidNudgeEdges.size || solidNudgeDeep.size)) {
    const m = curMap();
    for (const k of [...solidNudgeDeep]) if (![...(m.deepWater || []), ...(m.deepWaterKeep || [])].includes(k)) solidNudgeDeep.delete(k);   // 已經不是深水區的不算
    for (const k of [...solidNudgeCells]) if (!nudgeCellOk(m, k)) solidNudgeCells.delete(k);   // 回復（Ctrl+Z）後已經不是紅格的不算
    for (const k of [...solidNudgeEdges]) if (!(m.edges || []).includes(k)) solidNudgeEdges.delete(k);   // 邊緣碰撞線也一樣
    const n = solidNudgeCells.size + solidNudgeEdges.size + solidNudgeDeep.size;
    if (n && e.key === 'Escape') { e.preventDefault(); solidNudgeCells.clear(); solidNudgeEdges.clear(); solidNudgeDeep.clear(); draw(); setStatus('已取消選取', '#9aa4b2'); return; }
    if (n && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault(); pushUndo();
      for (const k of solidNudgeCells) delete m.solidOffsets[k];
      for (const k of solidNudgeEdges) if (m.edgeOffsets) delete m.edgeOffsets[k];
      if (m.edgeOffsets && !Object.keys(m.edgeOffsets).length) delete m.edgeOffsets;
      for (const k of solidNudgeDeep) setDeepOffset(m, k, [0, 0]);   // 🛟 深水區
      saveMaps(); draw(); setStatus((n > 1 ? '選中的 ' + n + ' 個' : '這個') + '碰撞範圍已歸零（回到對齊格線）', '#7ee0c0');
      return;
    }
    if (n && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
      e.preventDefault(); pushUndo();
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const clamp = v => Math.max(-39, Math.min(39, v));      // 最多偏移一格內，避免跳到別格
      for (const k of solidNudgeCells) {   // 每格照自己原本的偏移再加上這次的移動
        const off = m.solidOffsets[k] || [0, 0], next = [clamp(off[0] + dx), clamp(off[1] + dy)];
        if (next[0] === 0 && next[1] === 0) delete m.solidOffsets[k];
        else m.solidOffsets[k] = next;
      }
      const clampEdge = v => Math.max(-EDGE_NUDGE_MAX, Math.min(EDGE_NUDGE_MAX, v));   // 邊緣碰撞最多移將近一格（EDGE_NUDGE_MAX）
      for (const k of solidNudgeEdges) {
        const off = edgeOffsetOf(m, k), next = [clampEdge(off[0] + dx), clampEdge(off[1] + dy)];
        if (next[0] === 0 && next[1] === 0) removeEdgeOffset(m, k), solidNudgeEdges.add(k);   // 歸零就不存（但還是選著）
        else (m.edgeOffsets || (m.edgeOffsets = {}))[k] = next;
      }
      for (const k of solidNudgeDeep) { const off = deepOffsetOf(m, k); setDeepOffset(m, k, [clamp(off[0] + dx), clamp(off[1] + dy)]); }   // 🛟 深水區：跟紅格一樣最多將近一格
      saveMaps(); draw();
      setStatus(solidNudgeStatus(m), '#ffd479');
      return;
    }
  }
  if (!inField && /^Arrow(Left|Right|Up|Down)$/.test(e.key) && selections.length) {
    e.preventDefault();
    if (dropLockedSelections('微調位置')) return;
    // 一次移「1 個遊戲像素」（Shift＝10 個）：遊戲畫面放大 VIEW_ZOOM 倍（1.5），一格 60 像素的素材 1 個像素＝地圖座標的 1/1.5。
    // 原本一次移地圖座標 2（＝遊戲裡 3 個像素），兩張圖差 1 像素時怎麼按都對不齊
    const step = e.shiftKey ? 10 : 1;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    const m = curMap();
    let converted = 0;
    selections = selections.map(sel => {
      if (sel.type !== 'tile') return sel;
      const id = m.layers[sel.layer] && m.layers[sel.layer][sel.key];
      if (!id) return sel;
      const [c, r] = sel.key.split(',').map(Number);
      delete m.layers[sel.layer][sel.key];
      m.stamps.push({ id, c, r, layer: sel.layer });
      converted++;
      return { type: 'stamp', index: m.stamps.length - 1 };
    });
    selections.filter(s => s.type === 'stamp').forEach(sel => {
      const s = m.stamps[sel.index]; if (!s) return;
      // 換算成遊戲像素再加，算完換回地圖座標（只留 6 位小數，存檔不會出現 1.3333333333333333 這種一長串）
      const nudge = (v, d) => { const n = Math.round(Math.round((v || 0) / GAME_PX) * GAME_PX * 1e6 + d * GAME_PX * 1e6) / 1e6; return Math.abs(n) < 1e-6 ? 0 : n; };
      const ox = nudge(s.ox, dx), oy = nudge(s.oy, dy);   // 只動圖片，不可穿透格不跟著動
      if (ox) s.ox = ox; else delete s.ox;
      if (oy) s.oy = oy; else delete s.oy;
    });
    selection = selections.length ? selections[selections.length - 1] : null;
    refreshSelPanel(); saveMaps(); draw();
    const last = selection && selection.type === 'stamp' && m.stamps[selection.index];
    if (last) setStatus('微調位置：偏移 ' + Math.round((last.ox || 0) / GAME_PX) + ', ' + Math.round((last.oy || 0) / GAME_PX) + ' 遊戲像素（方向鍵 1 像素、Shift 10 像素）', '#ffd479');
    if (converted) setStatus('已把 ' + converted + ' 張小圖轉成可微調的物件（想貼回格線按「↺ 回格線」）', '#8fd3ff');
  }
});
window.addEventListener('keyup', e => {
  if (!tempTool) return;
  if (tempTool === 'pick' && !e.altKey) exitTemp();
  else if (tempTool === 'select' && !e.ctrlKey && !e.metaKey) exitTemp();
});
window.addEventListener('blur', () => { if (tempTool) exitTemp(); });

// ================= 磚塊圖片載入 =================
const tileImgCache = {};
const TILE_IMAGE_FOLDERS = [
  'images/background',
  'images/item-decorate',
  'images/item-obstacle',
  'images/01-station-hall',
  'images/應變中心',
  'images/宿舍',
  'images/破損建築',
  'images/餐廳',
  'images/醫院病房',
  'images/收容觀察室',
  'images/捷運車站',
  'images/convenience-store',
  'images/street',
  'images/池核',
  'images/Poolcore',   // 池核素材資料夾改名成英文（舊路徑的素材也找得到）
  'images/指揮部',
  'images/研究部',
  'images/地下訓練室',
  'images/回憶場景',
  'images/field-camp',
  'images/scene-props',
  'images/萬聖節裝飾',
  'images/森林',
  'images/德林小屋',
  'images/bg_kitchen_night',   // 德林小屋的廚房
  'images/森林藍',   // 森林素材疊 #3f6deb 色彩增值的版本（檔名 <原檔名>_blue.png）
];   // 上傳的圖不在這些資料夾裡：會把整張圖嵌進素材庫（data:），之後改圖檔不會更新，所以新資料夾要加在這裡
function tileImageSources(file) {
  if (!file || /^(data:|blob:)/i.test(file)) return file ? [file] : [];
  const clean = file.replace(/\\/g, '/');
  const filename = clean.split('/').pop();
  return [...new Set([clean, ...TILE_IMAGE_FOLDERS.map(folder => folder + '/' + filename)])];
}
function findProjectImagePath(filename) {
  const sources = TILE_IMAGE_FOLDERS.map(folder => folder + '/' + filename);
  return new Promise(resolve => {
    let index = 0;
    const tryNext = () => {
      if (index >= sources.length) { resolve(null); return; }
      const source = sources[index++];
      const probe = new Image();
      probe.onload = () => resolve(source);
      probe.onerror = tryNext;
      probe.src = source;
    };
    tryNext();
  });
}
// 圖片載入完成後要重畫地圖與素材清單。幾百張圖會陸續載入，
// 每張都立刻重畫會讓開啟編輯器卡上好幾十秒，所以合併成「每一幀最多重畫一次」。
let tileRefreshQueued = false;
function queueTileRefresh() {
  if (tileRefreshQueued) return;
  tileRefreshQueued = true;
  requestAnimationFrame(() => { tileRefreshQueued = false; draw(); renderPalette(); });
}
function ensureTileImg(t) {
  if (!t.file) return null;
  if (tileImgCache[t.id]) return tileImgCache[t.id];
  const img = new Image(); const rec = { img, loaded: false, error: false, source: '' };
  const sources = tileImageSources(t.file);
  let sourceIndex = 0;
  const tryNext = () => {
    if (sourceIndex >= sources.length) { rec.error = true; queueTileRefresh(); return; }
    rec.source = sources[sourceIndex++];
    img.src = rec.source;
  };
  img.onload = () => {
    rec.loaded = true; rec.error = false;
    if (t.file !== rec.source) { t.file = rec.source; saveTiles(); }
    queueTileRefresh();
  };
  img.onerror = tryNext;
  tryNext();
  tileImgCache[t.id] = rec; return rec;
}
function preloadTiles() { palette().forEach(t => { if (t.file) ensureTileImg(t); }); }

function roundRect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
let auto1FCache = null;   // 有 2 樓的地圖：1 樓自動擋住的格子（draw 用，saveMaps 時清掉）
// 🚇 底下透出的地圖：用遊戲的同一套程式（js/under-map.js）畫成壓暗、模糊的底圖，貼在黑底上、所有圖層下面
// 換地圖就重畫（底下那張剛被改過也會跟著更新）；圖片還沒下載完會過一下再補畫
const editorUnderCache = {};
let editorUnderFor = null, editorUnderRetry = null;
function drawEditorUnderMap(m) {
  if (typeof underMapSettings !== 'function') return;
  const cfg = underMapSettings(m); if (!cfg) return;
  const under = maps.find(o => o.id === cfg.map); if (!under) return;
  if (editorUnderFor !== curId) { editorUnderFor = curId; editorUnderCache.key = null; }
  const key = m.id + '>' + under.id + '|' + cfg.dark + '|' + cfg.blur + '|' + (under.stamps || []).length;
  const cv = underMapCached(editorUnderCache, key, () => buildUnderMapCanvas(cfg, under, tileById,
    t => { const rec = ensureTileImg(t); return rec && rec.loaded ? rec.img : null; }, CELL));
  if (!editorUnderCache.ready && editorUnderCache.tries < 30 && !editorUnderRetry) editorUnderRetry = setTimeout(() => { editorUnderRetry = null; draw(); }, 600);
  if (!cv) return;
  const { dx, dy, ucols, urows } = underMapOffset(cfg, under, COLS, ROWS);
  ctx.save();
  ctx.beginPath(); ctx.rect(OX, OY, COLS * CELL, ROWS * CELL); ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cv, OX + dx * CELL, OY + dy * CELL, ucols * CELL, urows * CELL);
  ctx.restore();
}
// 格子底：沒放素材的地方＝純黑
function drawCellBase(x, y) {
  ctx.fillStyle = '#000'; ctx.fillRect(x, y, CELL, CELL);
}
// 這些小道具的圖不是正方形：在編輯器裡照原本的比例畫在格子正中間，不拉長、不壓扁（佔地格數不變）
const KEEP_RATIO_TILES = new Set([
  'tile_interactive_storage_locker_key',         // 置物箱鑰匙
  'tile_interactive_pickup_backroom_door_key',   // 後室門鑰匙
  'tile_interactive_pickup_almond_water',        // 杏仁水
  'tile_interactive_pickup_adrenaline',          // 腎上腺素
  'tile_interactive_pickup_battery',             // 電池
]);
// 在 w×h 的框裡，圖片照原比例能畫多大（置中）
function fitInBox(img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || w, ih = img.naturalHeight || img.height || h;
  const k = Math.min(w / iw, h / ih), dw = iw * k, dh = ih * k;
  return [x + (w - dw) / 2, y + (h - dh) / 2, dw, dh];
}
// 道具的亮藍色發光邊：沿著圖案外形描一圈約 2px 的亮藍色（只在編輯器裡顯示，讓人一眼看出這是可以撿的道具）
const ITEM_GLOW_COLOR = '#4fd8ff';
const ITEM_GLOW_PX = 2;
const itemGlowCache = new WeakMap();   // 圖片 → 塗成亮藍色的剪影（只做一次）
function itemSilhouette(img) {
  let sil = itemGlowCache.get(img);
  if (sil) return sil;
  sil = document.createElement('canvas');
  sil.width = img.naturalWidth || img.width; sil.height = img.naturalHeight || img.height;
  const g = sil.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';   // 只留圖案的形狀，整塊塗成亮藍色
  g.fillStyle = ITEM_GLOW_COLOR; g.fillRect(0, 0, sil.width, sil.height);
  itemGlowCache.set(img, sil);
  return sil;
}
// 在圖案底下先畫發光邊（之後再把圖案本身蓋在上面）
function drawItemGlow(img, x, y, w, h) {
  const sil = itemSilhouette(img), d = ITEM_GLOW_PX;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.shadowColor = ITEM_GLOW_COLOR; ctx.shadowBlur = 6;   // 外圍再柔柔地亮一點
  ctx.drawImage(sil, x, y, w, h);
  ctx.shadowBlur = 0;
  for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, -d], [-d, d], [d, d]]) ctx.drawImage(sil, x + dx, y + dy, w, h);
  ctx.restore();
}
// 畫 1×1 小圖（有圖用圖，沒圖用色塊佔位）
function drawTile(id, x, y) {
  const t = tileById(id);
  if (!t) return;
  if (t.color) { ctx.fillStyle = t.color; ctx.fillRect(x, y, CELL, CELL); return; }
  if (t.file) { const rec = ensureTileImg(t); if (rec && rec.loaded) {
    if (KEEP_RATIO_TILES.has(t.id)) { const box = fitInBox(rec.img, x, y, CELL, CELL); drawItemGlow(rec.img, ...box); ctx.drawImage(rec.img, ...box); }
    else ctx.drawImage(rec.img, x, y, CELL, CELL);
    return;
  } }
  if (t.role === 'wall') {
    ctx.fillStyle = '#3f434b'; ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
    ctx.strokeStyle = '#565b64'; ctx.lineWidth = 2; ctx.strokeRect(x + 5, y + 5, CELL - 10, CELL - 10);
  } else if (t.role === 'obstacle') {
    ctx.fillStyle = '#7a5a3a'; roundRect(x + 4, y + 4, CELL - 8, CELL - 8, 5); ctx.fill();
    ctx.strokeStyle = '#5a4128'; ctx.lineWidth = 2; ctx.stroke();
  } else { ctx.fillStyle = '#20262f'; ctx.fillRect(x, y, CELL, CELL); }
}
// 畫圖片（可左右／上下翻轉）
// keepRatio＝照圖片原本的比例畫在框的正中間（不變形），並加上道具的亮藍色發光邊
function drawImageFlipped(img, x, y, w, h, fx, fy, rot = 0, keepRatio = false) {
  if (!fx && !fy && !rot) { if (keepRatio) { const box = fitInBox(img, x, y, w, h); drawItemGlow(img, ...box); ctx.drawImage(img, ...box); } else ctx.drawImage(img, x, y, w, h); return; }
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (rot) ctx.rotate(rot * Math.PI / 2);
  ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
  const iw = rot % 2 ? h : w, ih = rot % 2 ? w : h;
  if (keepRatio) { const [, , dw, dh] = fitInBox(img, 0, 0, iw, ih); drawItemGlow(img, -dw / 2, -dh / 2, dw, dh); ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh); }
  else ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
  ctx.restore();
}
// 畫多格大圖
// 混合模式、不透明度（選物件時設定，存在 stamp 上；遊戲照一樣的方式畫，見 js/maploader.js 的 drawMapStampImg）
function drawStamp(s) {
  const alpha = Number.isFinite(s.alpha) && s.alpha < 100 ? Math.max(0, s.alpha) / 100 : 1;
  if (!s.blend && alpha === 1) drawStampRaw(s);
  else { ctx.save(); if (s.blend) ctx.globalCompositeOperation = s.blend; ctx.globalAlpha *= alpha; drawStampRaw(s); ctx.restore(); }
  if (s.still) drawStillBadge(s);
  if (s.id === 'tile_bg_road_signs' && typeof drawMrtBoardFace === 'function' && !stampHasTransform(s)   // 捷運時間牌：有列車的地圖畫一個範例畫面（跟遊戲同一套畫法，js/mrt-time-board.js）
    && (curMap().stamps || []).some(o => MRT_TRAIN_CAR_IDS.has(o.id))) {
    const t = tileById(s.id) || {};
    drawMrtBoardFace(ctx, OX + s.c * CELL + (s.ox || 0), OY + s.r * CELL + (s.oy || 0), stampW(s, t) * CELL, stampH(s, t) * CELL,
      { badge: { text: '線色', color: '#5f5e5a' }, left: '往 ○○區', right: '2:15' });
  }
  if (s.escTrap && !s.still) {   // 陷阱手扶梯：左上角標「陷阱」（只在編輯器裡看得到）
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    ctx.save(); ctx.fillStyle = 'rgba(150,40,190,.92)'; ctx.fillRect(x, y, 30, 15);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('陷阱', x + 4, y + 8); ctx.restore();
  }
  if (s.rush && STILL_VEHICLE_IDS.has(s.id) && !vehicleDefaultRush(curMap())) {   // K56 以外的地圖：勾了「會暴衝撞人」的車，左上角標「暴衝」
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    ctx.save(); ctx.fillStyle = 'rgba(230,120,20,.92)'; ctx.fillRect(x, y, 30, 15);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('暴衝', x + 4, y + 8); ctx.restore();
  }
  if (s.level === 2 || s.level === 'span') drawDeck2Badge(s);   // 2 樓的圖、跨樓層的圖：左上角標一下
  if (s.cars > 0 && MRT_HEAD_MIDDLE[s.id]) drawMrtExtraCars(s);
  if ((s.bothDoors || s.mrtMonsters || s.mrtFixed || s.mrtStatic) && MRT_TRAIN_CAR_IDS.has(s.id)) drawMrtDoorsBadge(s);
  if (s.glow) {   // 發光：畫一圈淡淡的虛線，標出照亮的範圍（只在編輯器裡看得到）
    const t = tileById(s.id) || {}, cx = OX + s.c * CELL + (s.ox || 0) + stampW(s, t) * CELL / 2, cy = OY + s.r * CELL + (s.oy || 0) + stampH(s, t) * CELL / 2;
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,214,102,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, s.glowR > 0 ? s.glowR : 160, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}
// 關掉會動的機車、手扶梯：左上角標「不動」（只在編輯器裡看得到）
function drawStillBadge(s) {
  const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  ctx.save(); ctx.fillStyle = 'rgba(190,40,50,.9)'; ctx.fillRect(x, y, 30, 15);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('不動', x + 4, y + 8); ctx.restore();
}
// 標了「2樓」的圖（陸橋）：左上角標一下
function drawDeck2Badge(s) {
  const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  const span = s.level === 'span';
  ctx.save(); ctx.fillStyle = span ? 'rgba(150,90,220,.9)' : 'rgba(40,120,220,.9)'; ctx.fillRect(x, y, span ? 46 : 34, 15);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(span ? '↕跨樓層' : '🌉2樓', x + 3, y + 8); ctx.restore();
}
// 捷運車廂設成「兩側車門都開」：左上角標一下（js/mrt-train.js）
// 車廂左上角的小標籤：兩側開門（藍）、會載怪物（紅）、停著不動＝通道（綠）、只是圖片（灰）
function drawMrtDoorsBadge(s) {
  let x = OX + s.c * CELL + (s.ox || 0); const y = OY + s.r * CELL + (s.oy || 0);
  const tags = [[s.bothDoors, '兩側開門', 'rgba(40,110,200,.9)'], [s.mrtMonsters, '載怪物', 'rgba(190,50,50,.9)'], [s.mrtFixed, '通道', 'rgba(40,150,90,.9)'], [s.mrtStatic, '只是圖片' + (s.staticClosed && s.staticClosed.length ? '（第' + s.staticClosed.join('、') + '節關門）' : '') + (s.staticFarClosed && s.staticFarClosed.length ? '（第' + s.staticFarClosed.join('、') + '節關後門）' : ''), 'rgba(120,120,130,.92)']];
  ctx.save(); ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const [on, text, color] of tags) {
    if (!on) continue;
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = color; ctx.fillRect(x, y, w, 15); ctx.fillStyle = '#fff'; ctx.fillText(text, x + 4, y + 8); x += w + 2;
  }
  ctx.restore();
}
// 車頭後面自動接的車廂（stamp.cars）：半透明畫出來，看得出整列多長（遊戲裡才是真的車廂）
function drawMrtExtraCars(s) {
  const t = tileById(MRT_HEAD_MIDDLE[s.id] || 'tile_mrt_train_car_middle'), rec = t && ensureTileImg(t); if (!rec || !rec.loaded) return;   // 紅色車頭後面接紅色車廂
  const w = stampW(s, t) * CELL, h = stampH(s, t) * CELL, head = tileById(s.id), hw = head ? stampW(s, head) * CELL : w;
  const x0 = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  ctx.save(); ctx.globalAlpha *= .45;
  for (let i = 1; i <= Math.min(9, s.cars); i++) {
    const x = s.fx ? x0 + hw + (i - 1) * w : x0 - i * w;
    drawImageFlipped(rec.img, x, y, w, h, s.fx, false, 0, false);
    ctx.strokeStyle = '#7ec8ff'; ctx.setLineDash([6, 4]); ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  ctx.restore();
}
function drawStampRaw(s) {
  let t = tileById(s.id); if (!t) return;
  if (isPowerSwitchTile(t) && stampIsValve(curMap(), s)) t = valveTileInEditor(t);   // 抽水閥：畫紅色的開關圖（跟遊戲一樣）
  const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
  withStampTransform(ctx, s, x, y, stampW(s, t) * CELL, stampH(s, t) * CELL, () => {
    drawStampPlain(s, t, x, y);   // 大小、角度（js/stamp-transform.js）
    if (typeof drawMemoryChainInEditor === 'function') drawMemoryChainInEditor(ctx, s, x, y, stampW(s, t) * CELL, stampH(s, t) * CELL, draw);   // 回憶之門：疊上鎖鏈（js/memory-door-editor.js）
  });
}
function drawStampPlain(s, t, x, y) {
  const drawW = stampW(s, t) * CELL, drawH = stampH(s, t) * CELL;
  if (t.color) { ctx.fillStyle = t.color; ctx.fillRect(x, y, drawW, drawH); return; }
  const rot = stampTurn(s);
  if (t.file) { const rec = ensureTileImg(t); if (rec && rec.loaded) { drawImageFlipped(rec.img, x, y, drawW, drawH, s.fx, s.fy, rot, KEEP_RATIO_TILES.has(t.id)); return; } }
  ctx.fillStyle = t.role === 'wall' ? '#3f434b' : (t.role === 'obstacle' ? '#7a5a3a' : '#2b3446');
  ctx.fillRect(x + 2, y + 2, drawW - 4, drawH - 4);
  ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 1; ctx.strokeRect(x + 2, y + 2, drawW - 4, drawH - 4);
  ctx.fillStyle = '#c3ccd8'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(t.name, x + drawW / 2, y + drawH / 2);
}

// 基地碰撞以「每次擺放的 stamp」為單位保存；舊地圖沒有資料時沿用素材預設。
function baseSolidForStamp(s, t) {
  if (Array.isArray(s.baseSolid)) return s.baseSolid;
  const w = tileW(t), h = tileH(t);
  const cells = rotateBaseCells(clone(t.baseSolid || []), w, h, stampTurn(s));
  return cells.map(([dc, dr]) => [s.fx ? stampW(s, t) - 1 - dc : dc, s.fy ? stampH(s, t) - 1 - dr : dr]);
}
function rotateBaseCells(cells, w, h, rot) {
  return cells.map(([c, r]) => rot === 1 ? [h - 1 - r, c] : rot === 2 ? [w - 1 - c, h - 1 - r] : rot === 3 ? [r, w - 1 - c] : [c, r]);
}

// 順順宮主的大宮帽位置（js/elite-cap-king.js）：{ caps: ['c,r'…] }；一頂都沒有就整個拿掉
function fixCapKing(m) {
  const caps = m.capKing && Array.isArray(m.capKing.caps) ? [...new Set(m.capKing.caps.map(String))] : [];
  if (caps.length) m.capKing = { ...m.capKing, caps }; else delete m.capKing;
}
const capKingCaps = m => (m.capKing && m.capKing.caps) || [];

// ================= 畫布繪製 =================
let showGrid = true;    // 格線開關（可用工具列按鈕切換）
let showSolid = false;       // 不可穿透紅格的顯示開關（只影響顯示，設定本身不變）；載入／重新整理時預設關著
let showTileBox = false;     // 🟧 橘框（素材碰撞方框）自己的顯示開關：跟紅格分開，才選得清楚是紅格還是橘框；用 🟧 橘框工具時一定顯示
// ---- 🎯 出入口微調：點出入口選取，方向鍵移動位置、[ ] 調判定範圍（存在 portal 的 ox、oy、radius；沒調過就不寫，跟原本一樣）----
const PORTAL_RADIUS_DEFAULT = 52;   // 遊戲預設的判定範圍（js/portals.js 的 PORTAL_RADIUS）
const PORTAL_NUDGE_LIMIT = 200;     // 位移最多幾像素
let portalNudgeKey = null;          // 選中的出入口（'c,r'）
const portalNudgeTarget = m => portalNudgeKey ? (m.portals || []).find(p => p.c + ',' + p.r === portalNudgeKey) || null : null;
// 這一下點到哪個出入口：先看畫出來的位置（含微調），再看原本的格子
function portalHitAt(m, c, r) {
  const list = m.portals || [];
  if (pointerPx) for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i], x = OX + p.c * CELL + (p.ox || 0), y = OY + p.r * CELL + (p.oy || 0);
    if (pointerPx.x >= x && pointerPx.x < x + CELL && pointerPx.y >= y && pointerPx.y < y + CELL) return p;
  }
  return list.find(p => p.c === c && p.r === r) || null;
}
function portalNudgeStatus(p) {
  setStatus('出入口微調：位移 ' + (p.ox || 0) + ', ' + (p.oy || 0) + '、範圍 ' + (p.radius || PORTAL_RADIUS_DEFAULT) + ' 像素（方向鍵移動、[ ] 調範圍；按住 Shift 一次 10、Delete 全部重設）', '#ffd479');
}
function setPortalNudge(p, patch) {
  pushUndo();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  if ('ox' in patch) { const v = clamp(patch.ox, -PORTAL_NUDGE_LIMIT, PORTAL_NUDGE_LIMIT); if (v) p.ox = v; else delete p.ox; }
  if ('oy' in patch) { const v = clamp(patch.oy, -PORTAL_NUDGE_LIMIT, PORTAL_NUDGE_LIMIT); if (v) p.oy = v; else delete p.oy; }
  if ('radius' in patch) { const v = clamp(patch.radius || PORTAL_RADIUS_DEFAULT, 10, 300); if (v !== PORTAL_RADIUS_DEFAULT) p.radius = v; else delete p.radius; }
  saveMaps(); draw(); portalNudgeStatus(p);
}
// ---- 🦶 落地點：從別的出入口（別張地圖、同地圖傳送點）來到這個出入口時，溫特站的位置 ----
//   存在 portal 的 land＝[往右, 往下]（從出入口中心算起的像素；沒設＝照舊自動找門前的空位，js/portals.js 的 placePlayerNearPortal）
//   同一張地圖的傳送點（有 at）：land 是「傳送過去站在哪」，從送到的那格（at）中心算起
const PORTAL_LAND_LIMIT = 400;        // 落地點離出入口最多幾像素
const PORTAL_LAND_DEFAULT = [0, 40];  // 還沒設時，從「出入口下面一格」開始調（遊戲自動找位置時也是優先站在門前）
let portalLandMode = false;           // true＝方向鍵、點地圖改的是落地點；false＝改出入口本身
const portalLandOf = p => Array.isArray(p.land) ? p.land : Array.isArray(p.at) ? [0, 0] : PORTAL_LAND_DEFAULT;   // 傳送點沒設＝原本「落地」圓圈的位置（那格中心）
// 落地點從哪裡算起：傳送點＝送到的那格中心；其他出入口＝出入口自己的中心（含微調）
const portalLandOrigin = p => Array.isArray(p.at) ? [OX + (p.at[0] + .5) * CELL, OY + (p.at[1] + .5) * CELL] : [OX + (p.c + .5) * CELL + (p.ox || 0), OY + (p.r + .5) * CELL + (p.oy || 0)];
const PORTAL_LAND_HTML = '<span style="display:flex;align-items:center;gap:6px;padding-left:8px;border-left:1px solid #6a5a2c">' +
  '<button type="button" class="btn" data-pl-mode title="切換方向鍵、點地圖要調的是出入口本身，還是溫特從別處來到這裡時站的位置">🦶 調落地點</button>' +
  '<label style="display:flex;align-items:center;gap:4px">落地 左右<input type="number" data-pl="x" min="-' + PORTAL_LAND_LIMIT + '" max="' + PORTAL_LAND_LIMIT + '" placeholder="自動" style="width:62px"></label>' +
  '<label style="display:flex;align-items:center;gap:4px">上下<input type="number" data-pl="y" min="-' + PORTAL_LAND_LIMIT + '" max="' + PORTAL_LAND_LIMIT + '" placeholder="自動" style="width:62px"></label>' +
  '<button type="button" class="btn" data-pl-reset title="落地點改回自動（照舊站在門前的空位）">↺ 自動</button></span>';
// ↩️ 回到進來的地方：存在 portal 的 back＝true（遊戲：js/maploader.js 的 portalDestination）
//   好幾張地圖的隱藏入口都通到同一個房間（例如時間混亂的房間）時，房間的出口勾這個：從哪張地圖的哪個門口進來，出去就回到那裡
//   沒有記錄（舊存檔、記錄的地圖被刪了）才照「通往」的地圖走；別張地圖走進來、而這裡沒有通回去的門時，人會站在這個出口前面
const PORTAL_BACK_HTML = '<label style="display:flex;align-items:center;gap:4px;padding-left:8px;border-left:1px solid #6a5a2c" title="從哪張地圖的哪個門口進來，走這個出入口就回到那裡；沒有記錄時才去「通往」的地圖">' +
  '<input type="checkbox" data-pn-back>↩️ 回到進來的地方</label>';
const portalToName = p => (maps.find(mm => mm.id === p.to) || {}).name || '（目標已刪除）';
function setPortalLand(p, xy) {
  pushUndo();
  if (!xy) delete p.land;
  else { const cl = v => Math.max(-PORTAL_LAND_LIMIT, Math.min(PORTAL_LAND_LIMIT, Math.round(Number(v) || 0))); p.land = [cl(xy[0]), cl(xy[1])]; }
  saveMaps(); draw();
  setStatus(p.land ? '🦶 落地點：' + (Array.isArray(p.at) ? '傳送到的那格' : '出入口') + '中心往右 ' + p.land[0] + '、往下 ' + p.land[1] + ' 像素（拖曳、方向鍵微調，Shift 一次 10；Delete 改回自動）' : '🦶 落地點改回自動（照舊站在門前的空位）', '#9fe0ff');
}
function togglePortalLandMode() {
  portalLandMode = !portalLandMode; draw();
  setStatus(portalLandMode ? '🦶 調落地點：按住落地記號拖曳，或用方向鍵移動溫特來到這裡時站的位置（Delete 改回自動）' : '🎯 調出入口本身：方向鍵移動、[ ] 調範圍', '#9fe0ff');
}
// 畫面上看得到的落地記號在哪：傳送點＝青色「落地」圓圈（單向，或調過落地位置）；其他出入口＝調過的 🦶（選中時連自動的淡 🦶 也算）
function portalLandMarkerXY(m, p) {
  const shown = Array.isArray(p.at)
    ? Array.isArray(p.land) || !(m.portals || []).some(q => q.c === p.at[0] && q.r === p.at[1])
    : Array.isArray(p.land) || portalNudgeTarget(m) === p;
  if (!shown) return null;
  const [lx, ly] = portalLandOf(p), [bx, by] = portalLandOrigin(p);
  return [bx + lx, by + ly];
}
// 這一下有沒有按在某個落地記號上（後畫的優先）
function portalLandMarkerAt(m) {
  if (!pointerPx) return null;
  const list = m.portals || [];
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i], xy = portalLandMarkerXY(m, p); if (!xy) continue;
    const rad = Array.isArray(p.at) ? CELL * .32 + 4 : 12;
    if (Math.hypot(pointerPx.x - xy[0], pointerPx.y - xy[1]) <= rad) return { p, xy };
  }
  return null;
}
// 按住落地記號拖曳：dx、dy＝按下的地方離記號中心多遠（拖的時候記號不會跳到滑鼠正中間）
let portalLandDrag = null;
function dragPortalLandTo() {
  const d = portalLandDrag; if (!d || !pointerPx) return;
  const [bx, by] = portalLandOrigin(d.p), cl = v => Math.max(-PORTAL_LAND_LIMIT, Math.min(PORTAL_LAND_LIMIT, Math.round(v)));
  d.p.land = [cl(pointerPx.x - d.dx - bx), cl(pointerPx.y - d.dy - by)]; d.moved = true;
  draw();
}
function endPortalLandDrag() {
  const d = portalLandDrag; portalLandDrag = null; if (!d) return;
  if (d.moved) { saveMaps(); setStatus('落地位置：' + (Array.isArray(d.p.at) ? '傳送到的那格' : '出入口') + '中心往右 ' + d.p.land[0] + '、往下 ' + d.p.land[1] + ' 像素（拖曳、方向鍵微調，Shift 一次 10；Delete 改回原本位置）', '#9fe0ff'); }
}
// 工具列下面的數字欄：選到出入口才出現
function syncPortalNudgePanel(m) {
  const tool = document.querySelector('.tool[data-mode="portalnudge"]'); if (!tool) return;
  let box = document.getElementById('portalNudgePanel');
  if (!box) {
    box = document.createElement('div'); box.id = 'portalNudgePanel';
    box.style.cssText = 'flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px;padding:6px 8px;border:1px solid #6a5a2c;border-radius:6px;background:#2a2618;font-size:12px;color:#ffe3a1';
    const num = (id, label, min, max) => '<label style="display:flex;align-items:center;gap:4px">' + label + '<input type="number" data-pn="' + id + '" min="' + min + '" max="' + max + '" style="width:62px"></label>';
    box.innerHTML = '<b data-pn-name></b>' + num('ox', '左右', -PORTAL_NUDGE_LIMIT, PORTAL_NUDGE_LIMIT) + num('oy', '上下', -PORTAL_NUDGE_LIMIT, PORTAL_NUDGE_LIMIT) + num('radius', '範圍', 10, 300) + '<button type="button" class="btn" data-pn-reset>↺ 重設</button>' + PORTAL_LAND_HTML + PORTAL_BACK_HTML;
    tool.parentElement.appendChild(box);
    box.addEventListener('change', e => {   // 🦶 落地點的數字欄
      const d = e.target.dataset || {}, p = portalNudgeTarget(curMap()); if (!p || !d.pl) return;
      const cur = portalLandOf(p); setPortalLand(p, d.pl === 'x' ? [e.target.value, cur[1]] : [cur[0], e.target.value]);
    });
    box.addEventListener('click', e => {
      const p = portalNudgeTarget(curMap()); if (!p) return;
      if (e.target.closest('[data-pl-mode]')) togglePortalLandMode();
      else if (e.target.closest('[data-pl-reset]')) setPortalLand(p, null);
    });
    box.addEventListener('change', e => { const f = e.target.dataset && e.target.dataset.pn, p = portalNudgeTarget(curMap()); if (f && p) setPortalNudge(p, { [f]: e.target.value }); });
    box.addEventListener('change', e => {   // ↩️ 回到進來的地方
      const p = portalNudgeTarget(curMap()); if (!p || !e.target.matches('[data-pn-back]')) return;
      pushUndo(); if (e.target.checked) p.back = true; else delete p.back; saveMaps(); draw();
      setStatus(p.back ? '↩️ 這個出入口會送回「當初從哪張地圖進來」的那個門口；沒有記錄時才去「' + portalToName(p) + '」' : '這個出入口照舊通往「' + portalToName(p) + '」', '#9fe0ff');
    });
    box.addEventListener('click', e => { const p = portalNudgeTarget(curMap()); if (p && e.target.closest('[data-pn-reset]')) setPortalNudge(p, { ox: 0, oy: 0, radius: PORTAL_RADIUS_DEFAULT }); });
  }
  const p = brush.mode === 'portalnudge' ? portalNudgeTarget(m) : null;
  box.hidden = !p; box.style.display = p ? 'flex' : 'none'; if (!p) return;
  box.querySelector('[data-pn-name]').textContent = '🚪 (' + p.c + ',' + p.r + ')';
  const modeBtn = box.querySelector('[data-pl-mode]'); modeBtn.textContent = portalLandMode ? '🦶 調落地點中（再按回出入口）' : '🦶 調落地點';
  modeBtn.style.outline = portalLandMode ? '2px solid #9fe0ff' : '';
  box.querySelectorAll('[data-pl]').forEach(i => { if (document.activeElement !== i) i.value = p.land ? p.land[i.dataset.pl === 'x' ? 0 : 1] : ''; });
  const backBox = box.querySelector('[data-pn-back]'); backBox.checked = !!p.back;
  backBox.closest('label').style.display = isSameMapPortal(p, m) ? 'none' : 'flex';   // 同地圖傳送點用不到
  const vals = { ox: p.ox || 0, oy: p.oy || 0, radius: p.radius || PORTAL_RADIUS_DEFAULT };
  box.querySelectorAll('[data-pn]').forEach(i => { if (document.activeElement !== i) i.value = vals[i.dataset.pn]; });
}
// 微調工具開著時：每個出入口畫出判定範圍（圓圈），選中的亮起來；移動過的用虛線標出原本的格子
function drawPortalNudge(m) {
  if (brush.mode !== 'portalnudge') return;
  for (const p of m.portals || []) {
    const on = portalNudgeTarget(m) === p, cx = OX + (p.c + .5) * CELL + (p.ox || 0), cy = OY + (p.r + .5) * CELL + (p.oy || 0);
    ctx.save();
    if (p.ox || p.oy) { ctx.strokeStyle = 'rgba(255,212,121,.6)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(OX + p.c * CELL + 1, OY + p.r * CELL + 1, CELL - 2, CELL - 2); ctx.setLineDash([]); }
    ctx.fillStyle = on ? 'rgba(255,212,121,.14)' : 'rgba(181,140,255,.07)'; ctx.strokeStyle = on ? '#ffd479' : 'rgba(181,140,255,.55)'; ctx.lineWidth = on ? 2 : 1;
    ctx.beginPath(); ctx.arc(cx, cy, p.radius || PORTAL_RADIUS_DEFAULT, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (on) { ctx.strokeStyle = '#ffd479'; ctx.lineWidth = 3; ctx.strokeRect(cx - CELL / 2 + 1, cy - CELL / 2 + 1, CELL - 2, CELL - 2); }
    // 同地圖傳送點（有 at）：調的就是原本那個青色「落地」圓圈（drawMap 裡畫的），這裡只在調落地點時把它圈亮，不另外畫 🦶
    if (Array.isArray(p.at)) {
      if (on && portalLandMode) { const [lx, ly] = portalLandOf(p), [bx, by] = portalLandOrigin(p);
        ctx.strokeStyle = '#ffd479'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx + lx, by + ly, CELL * .32 + 4, 0, Math.PI * 2); ctx.stroke(); }
    } else if (on || p.land) {   // 其他出入口 🦶 落地點：設過的畫實心；沒設（自動）的只在選中時畫淡淡的大概位置
      const [lx, ly] = portalLandOf(p), [bx, by] = portalLandOrigin(p), x2 = bx + lx, y2 = by + ly;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = p.land ? '#9fe0ff' : 'rgba(159,224,255,.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = p.land ? 'rgba(159,224,255,.85)' : 'rgba(159,224,255,.3)'; ctx.beginPath(); ctx.arc(x2, y2, 10, 0, Math.PI * 2); ctx.fill();
      if (on && portalLandMode) { ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText('🦶', x2, y2 + 1);
    }
    ctx.restore();
  }
}
const solidNudgeCells = new Set();   // 目前用「碰撞微調」選中的紅格（'c,r'，可以多選）
// 可以用碰撞微調的格子：紅格，或「🪨 裂開後擋路」的格子（微調存在同一個 solidOffsets；遊戲裡那格真的變成牆時才照微調後的位置擋）
const nudgeCellOk = (m, k) => m.solid.indexOf(k) >= 0 || (m.crackSolid || []).includes(k);
let solidNudgeAdd = true;            // 這次拖曳是「加選」還是「減選」（按下的那格決定）
// ---- 📏 邊緣碰撞：畫在格線上的薄牆（m.edges = ['c,r,R'＝那格的右邊, 'c,r,B'＝那格的下邊]；遊戲裡 js/pathfinding.js 判斷）----
const edgePaint = { axis: null, add: true };   // 這次拖曳畫的是直線（R）還是橫線（B）、是畫還是擦（按下時決定）
// 滑鼠位置最靠近的那條格線；axis＝只找直線（'R'）或橫線（'B'）。兩邊的格子都要在地圖裡才算
function edgeAtPx(x, y, axis = null) {
  const lx = x - OX, ly = y - OY, c = Math.floor(lx / CELL), r = Math.floor(ly / CELL);
  const fx = lx - c * CELL, fy = ly - r * CELL;
  const cand = [
    { d: fx, c: c - 1, r, axis: 'R' }, { d: CELL - fx, c, r, axis: 'R' },
    { d: fy, c, r: r - 1, axis: 'B' }, { d: CELL - fy, c, r, axis: 'B' },
  ].filter(e => (!axis || e.axis === axis) && inGrid(e.c, e.r) && (e.axis === 'R' ? inGrid(e.c + 1, e.r) : inGrid(e.c, e.r + 1)))
    .sort((a, b) => a.d - b.d);
  const e = cand[0];
  return e ? { key: e.c + ',' + e.r + ',' + e.axis, axis: e.axis, c: e.c, r: e.r } : null;
}
// 邊緣碰撞的微調：m.edgeOffsets = { 'c,r,R': [dx, dy] }＝整條線平移幾像素（最多將近一格）
const EDGE_NUDGE_MAX = 39;   // 跟紅格的微調一樣。注意：怪物、隊員找路還是當成線在原本的格線上，移太遠可能有人卡在牆前（那就改畫到比較近的格線上）
const edgeOffsetOf = (m, k) => (m.edgeOffsets && m.edgeOffsets[k]) || [0, 0];
function removeEdgeOffset(m, k) {
  if (m.edgeOffsets) { delete m.edgeOffsets[k]; if (!Object.keys(m.edgeOffsets).length) delete m.edgeOffsets; }
  solidNudgeEdges.delete(k);
}
// 滑鼠點到哪一條已經畫好的邊緣碰撞（照微調後的位置算，離線 tol 像素內）
function edgeHitAtPx(m, x, y, tol = 8) {
  let best = null, bestD = tol;
  for (const k of m.edges || []) {
    const [c, r, axis] = k.split(','), [dx, dy] = edgeOffsetOf(m, k);
    const lx = x - OX - dx, ly = y - OY - dy;   // 換回沒微調時的位置來量
    const d = axis === 'R'
      ? Math.hypot(lx - (+c + 1) * CELL, Math.max(0, +r * CELL - ly, ly - (+r + 1) * CELL))
      : Math.hypot(ly - (+r + 1) * CELL, Math.max(0, +c * CELL - lx, lx - (+c + 1) * CELL));
    if (d <= bestD) { bestD = d; best = k; }
  }
  return best;
}
// 畫一條邊緣碰撞（格線上的粗線；off＝微調的像素）
function drawEdgeLine(c, r, axis, color, width, off = [0, 0]) {
  const x = OX + (axis === 'R' ? c + 1 : c) * CELL + off[0], y = OY + (axis === 'B' ? r + 1 : r) * CELL + off[1];
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(axis === 'R' ? x : x + CELL, axis === 'R' ? y + CELL : y); ctx.stroke();
  ctx.lineCap = 'butt';
}
const solidNudgeEdges = new Set();   // 目前用「碰撞微調」選中的邊緣碰撞線（'c,r,R'／'c,r,B'）
let nudgeDragKind = 'cell';          // 這次拖曳選的是紅格（cell）、邊緣碰撞線（edge）還是深水區（deep）：按下時點到什麼就是什麼
// 🛟 深水區的微調：m.deepWaterOffsets = { 'c,r': [dx, dy] }＝那格深水整格平移幾像素（最多將近一格；遊戲裡 js/swim-ring.js 的 deepWaterAtPoint 照這個判斷）
const solidNudgeDeep = new Set();    // 目前用「碰撞微調」選中的深水格（'c,r'）
const deepOffsetOf = (m, k) => (m.deepWaterOffsets && m.deepWaterOffsets[k]) || [0, 0];
function setDeepOffset(m, k, off) {
  if (off[0] || off[1]) (m.deepWaterOffsets || (m.deepWaterOffsets = {}))[k] = off;
  else if (m.deepWaterOffsets) { delete m.deepWaterOffsets[k]; if (!Object.keys(m.deepWaterOffsets).length) delete m.deepWaterOffsets; }
}
// 滑鼠點到哪一格深水（照微調後畫出來的位置；沒有微調的格子就是原本那格）
function deepHitAtPx(m, x, y) {
  const list = [...(m.deepWater || []), ...(m.deepWaterKeep || [])]; if (!list.length) return null;   // 🔒 永遠深水也可以微調
  for (const k of list) {
    const [c, r] = k.split(',').map(Number), off = deepOffsetOf(m, k);
    const x0 = OX + c * CELL + off[0], y0 = OY + r * CELL + off[1];
    if (x >= x0 && x < x0 + CELL && y >= y0 && y < y0 + CELL) return k;
  }
  return null;
}
// 狀態列：選了幾格／幾條、目前偏移（偏移不一樣就不列數字）
function solidNudgeStatus(m) {
  const offs = [...[...solidNudgeCells].map(k => m.solidOffsets[k] || [0, 0]), ...[...solidNudgeEdges].map(k => edgeOffsetOf(m, k)), ...[...solidNudgeDeep].map(k => deepOffsetOf(m, k))].map(o => o.join(', '));
  const same = offs.every(o => o === offs[0]), nc = solidNudgeCells.size, ne = solidNudgeEdges.size, nd = solidNudgeDeep.size;
  const ncr = [...solidNudgeCells].filter(k => m.solid.indexOf(k) < 0).length;   // 只是裂開後擋路（不是紅格）的格子
  const what = [nc - ncr ? (nc - ncr) + ' 格紅格' : '', ncr ? ncr + ' 格裂開後擋路' : '', ne ? ne + ' 條邊緣碰撞' : '', nd ? nd + ' 格深水區' : ''].filter(Boolean).join('＋');
  return '已選 ' + what + (same ? '（目前偏移 ' + offs[0] + '）' : '（各自偏移不同，會一起移動）') +
    '：按住選中的拖曳、或用方向鍵移動（Shift 移多一點）、Delete 歸零；Shift＋點／拖曳＝加選或減選，Esc 取消選取' + (ne ? '（邊緣碰撞最多移將近一格）' : '');
}
// ---- 碰撞微調：按住「已選中」的紅格或邊緣碰撞線拖曳＝選中的一起移動（跟方向鍵一樣的範圍限制）----
let nudgeDrag = null;   // { start: 按下時的滑鼠位置, cells: 每格原本的偏移, edges: 每條線原本的偏移, moved }
// 滑鼠按在哪個已選中的東西上（照微調後畫出來的位置判斷）
function nudgeHitSelected(m) {
  if (!pointerPx) return false;
  const line = edgeHitAtPx(m, pointerPx.x, pointerPx.y);
  if (line && solidNudgeEdges.has(line)) return true;
  const deep = deepHitAtPx(m, pointerPx.x, pointerPx.y);
  if (deep && solidNudgeDeep.has(deep)) return true;
  for (const k of solidNudgeCells) {
    const [c, r] = k.split(',').map(Number), off = m.solidOffsets[k] || [0, 0];
    const x = OX + c * CELL + off[0], y = OY + r * CELL + off[1];
    if (pointerPx.x >= x && pointerPx.x < x + CELL && pointerPx.y >= y && pointerPx.y < y + CELL) return true;
  }
  return false;
}
function beginNudgeDrag() {
  const m = curMap();
  for (const k of [...solidNudgeCells]) if (!nudgeCellOk(m, k)) solidNudgeCells.delete(k);   // 已經不是紅格的不算
  for (const k of [...solidNudgeEdges]) if (!(m.edges || []).includes(k)) solidNudgeEdges.delete(k);
  for (const k of [...solidNudgeDeep]) if (![...(m.deepWater || []), ...(m.deepWaterKeep || [])].includes(k)) solidNudgeDeep.delete(k);
  if (!nudgeHitSelected(m)) return false;
  nudgeDrag = { start: { ...pointerPx }, moved: false,
    cells: [...solidNudgeCells].map(k => [k, (m.solidOffsets[k] || [0, 0]).slice()]),
    edges: [...solidNudgeEdges].map(k => [k, edgeOffsetOf(m, k).slice()]),
    deep: [...solidNudgeDeep].map(k => [k, deepOffsetOf(m, k).slice()]) };
  return true;
}
function dragNudgeTo() {
  if (!nudgeDrag || !pointerPx) return;
  const m = curMap(), d = nudgeDrag;
  const dx = Math.round(pointerPx.x - d.start.x), dy = Math.round(pointerPx.y - d.start.y);
  if (d.dx === dx && d.dy === dy) return;
  d.dx = dx; d.dy = dy; d.moved = d.moved || dx !== 0 || dy !== 0;
  const clamp = v => Math.max(-39, Math.min(39, v)), clampEdge = v => Math.max(-EDGE_NUDGE_MAX, Math.min(EDGE_NUDGE_MAX, v));
  for (const [k, o] of d.cells) {   // 每格照「按下時」的偏移再加上拖了多遠
    const next = [clamp(o[0] + dx), clamp(o[1] + dy)];
    if (next[0] === 0 && next[1] === 0) delete m.solidOffsets[k]; else m.solidOffsets[k] = next;
  }
  for (const [k, o] of d.edges) {
    const next = [clampEdge(o[0] + dx), clampEdge(o[1] + dy)];
    if (next[0] === 0 && next[1] === 0) { removeEdgeOffset(m, k); solidNudgeEdges.add(k); }
    else (m.edgeOffsets || (m.edgeOffsets = {}))[k] = next;
  }
  for (const [k, o] of d.deep || []) setDeepOffset(m, k, [clamp(o[0] + dx), clamp(o[1] + dy)]);   // 🛟 深水區
  draw(); setStatus(solidNudgeStatus(m), '#ffd479');
}
// 🌫️ 起霧範圍：選了這個工具才畫出淡白色格子（遊戲裡邊緣會慢慢散開、隨機凹凸，不會像格子這麼整齊）
function drawFogAreaMarks(m) {
  const list = m.fogArea || [];
  if (brush.mode !== 'fogarea' && brush.mode !== 'fogtree') return;
  ctx.fillStyle = 'rgba(225,235,230,.32)';
  for (const k of list) { const [c, r] = k.split(',').map(Number); ctx.fillRect(OX + c * CELL, OY + r * CELL, CELL, CELL); }
  ctx.fillStyle = '#e6efe9'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌫️ 起霧範圍 ' + list.length + ' 格' + (list.length ? '（只有這一區起霧' + (m.fog ? '' : '，沒選濃度＝薄霧') + '）' : '（沒畫＝' + (m.fog ? '整張地圖起霧' : '不起霧') + '）'), OX + 6, OY + 70);
}
// 🌲 霧樹：樹的位置＋（選了霧樹工具時）每棵樹負責的區域
const FOG_ZONE_COLORS = ['#c08bff', '#6fd6ff', '#ffd36b', '#7cf0a0', '#ff8fb1', '#ffa45c', '#9fa8ff', '#e6f07a'];
function drawFogTreeMarks(m) {
  const trees = (m.fogTrees || []).map(k => k.split(',').map(Number));
  if (!trees.length) return;
  if (brush.mode === 'fogtree') {
    ctx.globalAlpha = .16;
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      let best = 0, bd = Infinity;
      trees.forEach(([tc, tr], j) => { const d = (tc - c) ** 2 + (tr - r) ** 2; if (d < bd) { bd = d; best = j; } });
      ctx.fillStyle = FOG_ZONE_COLORS[best % FOG_ZONE_COLORS.length]; ctx.fillRect(OX + c * CELL, OY + r * CELL, CELL, CELL);
    }
    ctx.globalAlpha = 1;
  }
  trees.forEach(([c, r], j) => {
    const x = OX + c * CELL, y = OY + r * CELL;
    ctx.fillStyle = 'rgba(60,30,90,.6)'; ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = FOG_ZONE_COLORS[j % FOG_ZONE_COLORS.length]; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
    ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🌲', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
  });
  ctx.fillStyle = '#c9a8ff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌲 霧樹 ' + trees.length + ' 棵' + (m.fog ? '' : '（這張地圖還沒開起霧）'), OX + 6, OY + 52);
}
// 同一格只能有一種藤蔓：放了一種，就把這格的其他種拿掉
function dropOtherVinesAt(m, key, keep) {
  if (keep !== 'toss' && m.vines) { m.vines = m.vines.filter(k => k !== key); if (!m.vines.length) delete m.vines; }
  if (keep !== 'hang' && m.vinesHang) { m.vinesHang = m.vinesHang.filter(k => k !== key); if (!m.vinesHang.length) delete m.vinesHang; }
  if (keep !== 'ferry' && m.vinesFerry) { m.vinesFerry = m.vinesFerry.filter(f => f.at !== key); if (!m.vinesFerry.length) delete m.vinesFerry; }
}
// 🌿➡ 傳送藤蔓：藤蔓那一格、虛線弧線箭頭指到落點（落點畫一個圈）
function drawFerryVineMarks(m) {
  const list = m.vinesFerry || [], cellXY = k => { const [c, r] = k.split(',').map(Number); return [OX + c * CELL, OY + r * CELL]; };
  ctx.save();
  for (const f of list) {
    const [x, y] = cellXY(f.at), [tx, ty] = cellXY(f.to);
    const ax = x + CELL / 2, ay = y + CELL / 2, bx = tx + CELL / 2, by = ty + CELL / 2, qx = (ax + bx) / 2, qy = Math.min(ay, by) - CELL * 2.5;
    ctx.strokeStyle = 'rgba(127,224,200,.9)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(qx, qy, bx, by); ctx.stroke(); ctx.setLineDash([]);
    const ang = Math.atan2(by - qy, bx - qx);   // 箭頭方向：曲線最後一段
    ctx.fillStyle = '#7fe0c8'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(ang - .45) * 14, by - Math.sin(ang - .45) * 14); ctx.lineTo(bx - Math.cos(ang + .45) * 14, by - Math.sin(ang + .45) * 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7fe0c8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, CELL * .42, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,150,130,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ax, y - CELL * .8); ctx.quadraticCurveTo(x + CELL * .3, y + CELL * .2, ax, y + CELL * .7); ctx.stroke();
    ctx.strokeStyle = '#7fe0c8'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🌿➡', ax, ay);
  }
  if (ferryFrom && ferryFrom.mapId === m.id) {   // 放到一半：藤蔓那一格用黃色虛線框起來，等點落點
    const [x, y] = cellXY(ferryFrom.key);
    ctx.strokeStyle = '#ffe36b'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🌿➡', x + CELL / 2, y + CELL / 2);
  }
  ctx.textBaseline = 'alphabetic';
  if (list.length) { ctx.fillStyle = '#7fe0c8'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('🌿➡ 傳送藤蔓 ' + list.length + ' 條', OX + 6, OY + 124); }
  ctx.restore();
}
// 🐬 魚頭王海豚躍路線：起跳那一格（藍色框＋🐬）→ 拱起來的虛線箭頭 → 落水那一格（圈）
function drawFkLeapMarks(m) {
  const list = m.fkLeaps || [], cellXY = k => { const [c, r] = k.split(',').map(Number); return [OX + c * CELL, OY + r * CELL]; };
  if (!list.length && !(fkLeapFrom && fkLeapFrom.mapId === m.id)) return;
  ctx.save();
  list.forEach((f, i) => {
    const [x, y] = cellXY(f.at), [tx, ty] = cellXY(f.to);
    const ax = x + CELL / 2, ay = y + CELL / 2, bx = tx + CELL / 2, by = ty + CELL / 2, qx = (ax + bx) / 2, qy = Math.min(ay, by) - Math.max(CELL * 2, Math.hypot(bx - ax, by - ay) * .35);
    ctx.strokeStyle = 'rgba(120,190,255,.95)'; ctx.lineWidth = 3; ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(qx, qy, bx, by); ctx.stroke(); ctx.setLineDash([]);
    const ang = Math.atan2(by - qy, bx - qx);   // 箭頭方向：曲線最後一段
    ctx.fillStyle = '#78beff'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(ang - .45) * 16, by - Math.sin(ang - .45) * 16); ctx.lineTo(bx - Math.cos(ang + .45) * 16, by - Math.sin(ang + .45) * 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#78beff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, CELL * .45, 0, Math.PI * 2); ctx.stroke();   // 落水點
    ctx.strokeStyle = '#78beff'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);   // 起跳點
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🐬', ax, ay);
    ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#cfe8ff'; ctx.fillText(String(i + 1), qx, qy + 10);   // 路線編號（畫在弧線頂端）
  });
  if (fkLeapFrom && fkLeapFrom.mapId === m.id) {   // 畫到一半：起跳那一格用黃色虛線框起來，等點落水那一格
    const [x, y] = cellXY(fkLeapFrom.key);
    ctx.strokeStyle = '#ffe36b'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🐬', x + CELL / 2, y + CELL / 2);
  }
  ctx.textBaseline = 'alphabetic';
  if (list.length) { ctx.fillStyle = '#78beff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('🐬 魚頭王海豚躍路線 ' + list.length + ' 條', OX + 6, OY + 142); }
  ctx.restore();
}
// 🌿 垂吊藤蔓：尖端垂到的那一格
function drawVineMarks(m) {
  drawFerryVineMarks(m);
  drawFkLeapMarks(m);
  const hang = (m.vinesHang || []).map(k => k.split(',').map(Number));
  for (const [c, r] of hang) {   // 🪢 倒吊藤蔓
    const x = OX + c * CELL, y = OY + r * CELL;
    ctx.strokeStyle = 'rgba(150,130,40,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + CELL / 2, y - CELL * .8); ctx.quadraticCurveTo(x + CELL * .3, y + CELL * .2, x + CELL / 2, y + CELL * .7); ctx.stroke();
    ctx.strokeStyle = '#e6c84a'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🪢', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
  }
  if (hang.length) { ctx.fillStyle = '#e6c84a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('🪢 倒吊藤蔓 ' + hang.length + ' 條', OX + 6, OY + 106); }
  const vines = (m.vines || []).map(k => k.split(',').map(Number));
  if (!vines.length) return;
  for (const [c, r] of vines) {
    const x = OX + c * CELL, y = OY + r * CELL;
    ctx.strokeStyle = 'rgba(80,140,50,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + CELL / 2, y - CELL * .8); ctx.quadraticCurveTo(x + CELL * .3, y + CELL * .2, x + CELL / 2, y + CELL * .7); ctx.stroke();
    ctx.strokeStyle = '#9fe07a'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🌿', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#9fe07a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌿 藤蔓 ' + vines.length + ' 條', OX + 6, OY + 70);
}
// 🍂 樹葉堆
function drawLeafPileMarks(m) {
  const piles = (m.leafPiles || []).map(k => k.split(',').map(Number));
  if (!piles.length) return;
  for (const [c, r] of piles) {
    const x = OX + c * CELL, y = OY + r * CELL;
    ctx.fillStyle = 'rgba(120,80,30,.45)'; ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🍂', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#ffb36b'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🍂 樹葉堆 ' + piles.length + ' 堆', OX + 6, OY + 88);
}
// 🦋 BOSS 丟人落點：會抓人丟的 BOSS（人面蝶后）只會把人丟在這些格子（js/moth-boss.js 的 mbSafeDrop）
function drawBossDropMarks(m) {
  const list = (m.bossDrops || []).map(k => k.split(',').map(Number));
  if (!list.length && brush.mode !== 'bossdrop') return;
  for (const [c, r] of list) {
    const x = OX + c * CELL, y = OY + r * CELL;
    ctx.fillStyle = 'rgba(255,120,190,.35)'; ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = '#ff9fd0'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🦋', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#ff9fd0'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🦋 BOSS 丟人落點 ' + list.length + ' 個' + (list.length ? '' : '（沒放＝BOSS 自己找站得住的地方丟）'), OX + 6, OY + 106);
}
// ⚡ 地圖底圖快取：棋盤底＋所有圖層的圖（大地圖上千個物件，整張重畫要好幾十毫秒）畫好後存一份。
// 滑鼠只是移動（懸停預覽）時直接貼這份底圖，再畫上面的記號、預覽；其他任何呼叫 draw() 的地方（改地圖、換圖層、選取…）都照常整張重畫並更新底圖。
let editorBaseCv = null, editorBaseFor = null, editorBaseReuse = false, drawHoverFrame = 0;
function drawHover() {   // 懸停用：同一幀只畫一次，而且沿用底圖
  if (drawHoverFrame) return;
  drawHoverFrame = requestAnimationFrame(() => {
    drawHoverFrame = 0; editorBaseReuse = true;
    try { draw(); } finally { editorBaseReuse = false; }
  });
}
function draw() {
  const m = curMap();
  const solid = new Set(m.solid), breakable = new Set(m.breakable);
  const coreSpots = new Set(m.coreSpots), spawnZone = new Set(m.spawnZone || []);
  const deckSet = new Set(m.deck || []), rampSet = new Set(m.ramps || []), solid2Set = new Set(m.solid2 || []);   // 陸橋：2樓地面、樓層出入口
  const deepSet = new Set([...(m.deepWater || []), ...(m.deepWaterKeep || [])]), keepSet = new Set(m.deepWaterKeep || []);
  const trackSet = new Set(m.track || []), crackSet = new Set(m.crackSolid || []);   // 🛤️ 軌道（js/mrt-track.js）；🪨 裂開後擋路（最終 BOSS 戰地板裂開後才變成牆，js/final-fight.js）   // 🛟 深水區、🔒 永遠深水（js/swim-ring.js）

  const baseOk = editorBaseReuse && editorBaseCv && editorBaseFor === curId && editorBaseCv.width === cv.width && editorBaseCv.height === cv.height;
  if (baseOk) {   // 懸停：貼上次存的底圖就好
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(editorBaseCv, 0, 0);
    ctx.setTransform(EDITOR_RES, 0, 0, EDITOR_RES, 0, 0); ctx.imageSmoothingEnabled = false;
  } else {
  ctx.setTransform(EDITOR_RES, 0, 0, EDITOR_RES, 0, 0);   // 遊戲畫質：放大畫（座標照舊用一格 40）
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
  // 每格先鋪棋盤底
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) drawCellBase(OX + c * CELL, OY + r * CELL);
  drawEditorUnderMap(m);   // 🚇 黑色的地方透出底下另一張地圖（跟遊戲同一套畫法，js/under-map.js）
  // 由下往上：每層先畫小圖、再畫「屬於這層」的大圖
  for (const l of LAYERS) {
    if (hiddenLayers.has(l.id)) continue;
    const showCells = typeof levelLayerShown !== 'function' || levelLayerShown(l);   // 🏢 只看 1 樓／2 樓（js/map-editor-levels.js）
    const op = layerOpacityOf(l.id);   // 這層調了透明度（只在編輯器）就整層畫淡一點
    const paint = () => {
      if (showCells) for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const id = m.layers[l.id][c + ',' + r]; if (id) drawTile(id, OX + c * CELL, OY + r * CELL); }
      for (const s of m.stamps) if ((s.layer || 'top') === l.id && (typeof levelStampShown !== 'function' || levelStampShown(s))) drawStamp(s);
    };
    const lb = layerBlendOf(l.id);   // 整層混合：整層當成一張圖再混合
    if (lb) { withLayerGroup(lb, op / 100, paint); continue; }
    if (op < 100) { ctx.save(); ctx.globalAlpha = op / 100; }
    paint();
    if (op < 100) ctx.restore();
  }
  // 存一份底圖給懸停用
  if (!editorBaseCv) editorBaseCv = document.createElement('canvas');
  if (editorBaseCv.width !== cv.width || editorBaseCv.height !== cv.height) { editorBaseCv.width = cv.width; editorBaseCv.height = cv.height; }
  const bctx = editorBaseCv.getContext('2d'); bctx.clearRect(0, 0, cv.width, cv.height); bctx.drawImage(cv, 0, 0);
  editorBaseFor = curId;
  ctx.setTransform(EDITOR_RES, 0, 0, EDITOR_RES, 0, 0); ctx.imageSmoothingEnabled = false;
  }
  // 有 2 樓的地圖：1 樓的人自動擋住的格子（只有 2 樓的格子；js/map-levels.js 的 auto1FWalls）
  // 開著紅格時畫成紅色斜線，跟手畫的紅格分開（不用另外畫，遊戲裡就會擋 1 樓的人）
  let auto1F = null;
  if (showSolid && typeof MapLevels !== 'undefined' && MapLevels.auto1FWalls) {   // 算一次要 20 毫秒：存檔（地圖有改）或換地圖才重算
    if (!auto1FCache || auto1FCache.m !== m) auto1FCache = { m, cells: MapLevels.auto1FWalls(m, tileById) };
    auto1F = auto1FCache.cells;
  }
  if (auto1F && auto1F.size) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,90,90,.45)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (const key of auto1F) {
      if (solid.has(key)) continue;
      const [c, r] = key.split(',').map(Number), x = OX + c * CELL, y = OY + r * CELL;
      ctx.moveTo(x, y + CELL / 2); ctx.lineTo(x + CELL / 2, y);
      ctx.moveTo(x, y + CELL); ctx.lineTo(x + CELL, y);
      ctx.moveTo(x + CELL / 2, y + CELL); ctx.lineTo(x + CELL, y + CELL / 2);
    }
    ctx.stroke(); ctx.restore();
  }
  // 效果層 + 格線（畫在圖片之上）
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const x = OX + c * CELL, y = OY + r * CELL, key = c + ',' + r;
    if (showSolid && solid.has(key)) {
      const off = m.solidOffsets[key] || [0, 0];                 // 像素微調後的實際擋路範圍
      const sx2 = x + off[0], sy2 = y + off[1];
      ctx.fillStyle = 'rgba(200,50,50,.30)'; ctx.fillRect(sx2, sy2, CELL, CELL);
      ctx.strokeStyle = '#ff5b5b'; ctx.lineWidth = 2; ctx.strokeRect(sx2 + 2.5, sy2 + 2.5, CELL - 5, CELL - 5);
      if (off[0] || off[1]) {   // 有微調：用虛線標出原本的格子位置，方便對照
        ctx.strokeStyle = 'rgba(255,140,140,.45)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + .5, y + .5, CELL - 1, CELL - 1); ctx.setLineDash([]);
      }
      if (solidNudgeCells.has(key)) {   // 目前選中的格子
        ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.setLineDash([6, 3]);
        ctx.strokeRect(sx2 + 1, sy2 + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
      }
    }
    if (breakable.has(key)) {
      ctx.fillStyle = 'rgba(230,150,40,.26)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6); ctx.setLineDash([]);
    }
    if ((showSolid || brush.mode === 'crack') && crackSet.has(key)) {   // 🪨 裂開後擋路（橘紅色虛線框＋叉叉）：地板裂開前照常能走，裂開後變成牆；有用 🎯 碰撞微調的話畫在微調後的位置
      const off = m.solidOffsets[key] || [0, 0], cx2 = x + off[0], cy2 = y + off[1];
      ctx.fillStyle = 'rgba(230,90,40,.22)'; ctx.fillRect(cx2, cy2, CELL, CELL);
      ctx.strokeStyle = 'rgba(255,140,80,.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.strokeRect(cx2 + 2.5, cy2 + 2.5, CELL - 5, CELL - 5); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(cx2 + 8, cy2 + 8); ctx.lineTo(cx2 + CELL - 8, cy2 + CELL - 8); ctx.moveTo(cx2 + CELL - 8, cy2 + 8); ctx.lineTo(cx2 + 8, cy2 + CELL - 8); ctx.stroke();
      if ((off[0] || off[1]) && !solid.has(key)) { ctx.strokeStyle = 'rgba(255,170,120,.45)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.strokeRect(x + .5, y + .5, CELL - 1, CELL - 1); ctx.setLineDash([]); }   // 原本的格子位置
      if (solidNudgeCells.has(key) && !solid.has(key)) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.setLineDash([6, 3]); ctx.strokeRect(cx2 + 1, cy2 + 1, CELL - 2, CELL - 2); ctx.setLineDash([]); }   // 目前選中的格子
    }
    if ((showSolid || brush.mode === 'track') && trackSet.has(key)) {   // 🛤️ 軌道（咖啡色斜線框）：月台邊按空白鍵跳下去、靠近月台邊跳上來；列車經過會撞人
      ctx.fillStyle = 'rgba(160,100,40,.28)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = 'rgba(230,170,90,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
      ctx.beginPath(); ctx.moveTo(x + 4, y + CELL / 2); ctx.lineTo(x + CELL - 4, y + CELL / 2); ctx.stroke();
    }
    if ((showSolid || brush.mode === 'deepwater' || brush.mode === 'deepkeep') && deepSet.has(key)) {   // 🛟 深水區（深藍色斜線框）：沒坐救生圈走不進去；有微調就畫在微調後的位置
      const off = deepOffsetOf(m, key), dx2 = x + off[0], dy2 = y + off[1];
      ctx.fillStyle = 'rgba(30,110,230,.30)'; ctx.fillRect(dx2, dy2, CELL, CELL);
      ctx.strokeStyle = 'rgba(110,190,255,.9)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 3]);
      ctx.strokeRect(dx2 + 2.5, dy2 + 2.5, CELL - 5, CELL - 5); ctx.setLineDash([]);
      if (off[0] || off[1]) {   // 有微調：虛線標出原本的格子
        ctx.strokeStyle = 'rgba(140,200,255,.4)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
        ctx.strokeRect(x + .5, y + .5, CELL - 1, CELL - 1); ctx.setLineDash([]);
      }
      if (solidNudgeDeep.has(key)) {   // 目前選中的深水格
        ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.setLineDash([6, 3]);
        ctx.strokeRect(dx2 + 1, dy2 + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
      }
      if (keepSet.has(key)) { ctx.fillStyle = 'rgba(10,40,120,.35)'; ctx.fillRect(dx2, dy2, CELL, CELL); }   // 🔒 永遠深水：再深一點
      ctx.globalAlpha = .7; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(keepSet.has(key) ? '🔒' : '🛟', dx2 + CELL / 2, dy2 + CELL / 2); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }
    if (showSolid && spawnZone.has(key)) {   // 怪物出生區與紅格共用顯示開關
      ctx.fillStyle = 'rgba(80,220,120,.22)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = 'rgba(120,255,160,.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5); ctx.setLineDash([]);
      ctx.globalAlpha = .7; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👾', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }
    if ((showSolid || brush.mode === 'solid2' || brush.mode === 'level') && solid2Set.has(key)) {   // 🚧 2樓碰撞（紫色斜線框）：只擋 2 樓
      ctx.fillStyle = 'rgba(190,90,255,.30)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = 'rgba(220,150,255,.95)'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
      ctx.beginPath(); ctx.moveTo(x + 6, y + CELL - 6); ctx.lineTo(x + CELL - 6, y + 6); ctx.stroke();
    }
    if (typeof drawLevelCell === 'function' && (showSolid || (typeof levelOverlayOn === 'function' && levelOverlayOn()) || brush.mode === 'level' || brush.mode === 'solid2')) { drawLevelCell(x, y, key); }   // 🏢 樓層種類：只有 2 樓（藍）、陸橋（青）、出入口（橘）（js/map-editor-levels.js）
    else if ((showSolid || brush.mode === 'solid2') && (deckSet.has(key) || rampSet.has(key))) {   // 沒有 🏢 樓層功能的編輯器（劇情地圖編輯器）：🌉 2樓地面（藍）、🛗 樓層出入口（橘）
      const isRamp = rampSet.has(key);
      ctx.fillStyle = isRamp ? 'rgba(255,160,40,.32)' : 'rgba(70,150,255,.28)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = isRamp ? 'rgba(255,200,120,.9)' : 'rgba(140,200,255,.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5); ctx.setLineDash([]);
      ctx.globalAlpha = .8; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isRamp ? '🛗' : '🌉', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }
    if (coreSpots.has(key)) {
      ctx.fillStyle = 'rgba(158,83,241,.38)'; ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = '#dab5ff'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('💠', x + CELL / 2, y + CELL / 2); ctx.textBaseline = 'alphabetic';
    }
    if (showGrid) { ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, CELL, CELL); }
  }
  // 📏 邊緣碰撞：紅綠格開著、或正在用這個工具時顯示（跟紅格一樣用紅色半透明的細線，不會蓋住底下的圖）
  if (showSolid || brush.mode === 'edge' || brush.mode === 'solidnudge') {
    for (const k of m.edges || []) {
      const [c, r, axis] = k.split(','), off = edgeOffsetOf(m, k);
      if (off[0] || off[1]) { ctx.setLineDash([3, 3]); drawEdgeLine(+c, +r, axis, 'rgba(255,91,91,.3)', 1); ctx.setLineDash([]); }   // 微調過：虛線標出原本的格線位置
      drawEdgeLine(+c, +r, axis, 'rgba(255,60,60,.6)', 2, off);
      if (solidNudgeEdges.has(k)) { ctx.setLineDash([5, 3]); drawEdgeLine(+c, +r, axis, '#ffe14d', 1.5, off); ctx.setLineDash([]); }   // 目前選中的線
    }
    if (brush.mode === 'edge' && pointerPx && hoverCell) {   // 滑鼠靠近的那條格線：預覽
      const hit = edgeAtPx(pointerPx.x, pointerPx.y, painting ? edgePaint.axis : null);
      if (hit) { ctx.setLineDash([4, 3]); drawEdgeLine(hit.c, hit.r, hit.axis, 'rgba(255,140,140,.85)', 1.5); ctx.setLineDash([]); }
    }
  }
  drawFogTreeMarks(m);
  drawFogAreaMarks(m);
  drawVineMarks(m);
  drawLeafPileMarks(m);
  drawBossDropMarks(m);
  ctx.fillStyle = '#dab5ff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('💠 核心候選點 ' + m.coreSpots.length + ' 個／本局抽 ' + m.coreCount + ' 個', OX + 6, OY + 16);
  // 素材碰撞方框（物件編輯器「🧱 素材碰撞」設定，js/tile-collisions.js）：「🟧 橘框」開關打開時畫成橘色，同一張素材貼幾個都一樣
  if ((showTileBox || brush.mode === 'tilebox') && typeof drawTileCollisionOverlay === 'function') drawTileCollisionOverlay(ctx, m.stamps, tileById, t => [tileW(t) * CELL, tileH(t) * CELL], OX, OY, s => hiddenLayers.has(s.layer || 'top'));
  if (typeof drawTileBoxEditor === 'function') drawTileBoxEditor(ctx);   // 🧱 橘框工具：選中的橘框（js/map-editor-tilebox.js）
  if (showSolid && (brush.mode === 'spawn' || (m.spawnZone || []).length)) {
    ctx.fillStyle = '#8cf5b0';
    ctx.fillText('👾 怪物出生區 ' + (m.spawnZone || []).length + ' 格' + ((m.spawnZone || []).length ? '' : '（沒畫＝黑暗處都可能生怪）'), OX + 6, OY + 34);
  }
  if (brush.mode === 'crack' || (showSolid && (m.crackSolid || []).length)) {
    ctx.fillStyle = '#ff9a6a'; ctx.textAlign = 'left';
    ctx.fillText('🪨 裂開後擋路 ' + (m.crackSolid || []).length + ' 格（最終 BOSS 戰地板裂開後才變成牆：畫在裂縫懸崖那一排，讓上面的高台用走的上不去）', OX + 6, OY + 106);
  }
  if (brush.mode === 'track' || (showSolid && (m.track || []).length)) {
    ctx.fillStyle = '#e6aa5a'; ctx.textAlign = 'left';
    ctx.fillText('🛤️ 軌道 ' + (m.track || []).length + ' 格（月台邊會出現【跳下】、軌道裡靠近月台邊會出現【跳上】；列車經過會撞倒軌道裡的人、怪物、建築，BOSS 除外）', OX + 6, OY + 52);
  }
  if (brush.mode === 'deepwater' || brush.mode === 'deepkeep' || (showSolid && ((m.deepWater || []).length || (m.deepWaterKeep || []).length))) {
    ctx.fillStyle = '#8fd0ff'; ctx.textAlign = 'left';
    ctx.fillText('🛟 深水區 ' + (m.deepWater || []).length + ' 格／🔒 永遠深水 ' + (m.deepWaterKeep || []).length + ' 格（坐救生圈才能進去；永遠深水抽水也不會變淺）', OX + 6, OY + 70);
  }
  if (typeof levelCountText === 'function' && ((m.deck || []).length || (m.ramps || []).length || brush.mode === 'level')) {   // 🏢 樓層統計（js/map-editor-levels.js）
    ctx.fillStyle = '#8fc8ff'; ctx.textAlign = 'left'; ctx.fillText(levelCountText(m), OX + 6, OY + 52);
  } else if (brush.mode === 'solid2' || (m.deck || []).length || (m.ramps || []).length) {
    ctx.fillStyle = '#8fc8ff'; ctx.textAlign = 'left';
    ctx.fillText('🌉 2樓地面 ' + (m.deck || []).length + ' 格／🛗 樓層出入口 ' + (m.ramps || []).length + ' 格／🚧 2樓碰撞 ' + (m.solid2 || []).length + ' 格' + ((m.deck || []).length && (m.ramps || []).length ? '' : '（兩種都要畫，遊戲才會有 2 樓）'), OX + 6, OY + 52);
  }
  // 電路編號（開關、電燈右上角的紅色小圓牌，1～5，沒設定的算 1）：選起來在上方的「電路編號」設定
  for (const s of (m.stamps || [])) {
    const t = tileById(s.id);
    if ((!s.circuit && !isCircuitTile(t)) || stampIsValve(curMap(), s)) continue;   // 抽水閥沒有電路編號
    const x = OX + s.c * CELL + (s.ox || 0) + stampW(s, t || {}) * CELL - 6, y = OY + s.r * CELL + (s.oy || 0) + 6;
    ctx.fillStyle = '#e8312f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(s.circuit || 1), x, y + .5); ctx.textBaseline = 'alphabetic';
  }
  // 出入口記號（紫格＋🚪＋通往哪張地圖）
  // 同地圖傳送點：兩格之間畫一條青色虛線（箭頭指向送到的那格）
  for (const pt of (m.portals || [])) {
    if (!isSameMapPortal(pt, m)) continue;
    const land = Array.isArray(pt.land) ? pt.land : [0, 0];   // 設了 🦶 落地點：箭頭、落地圓圈直接指到真正站的位置
    const ax = OX + (pt.c + .5) * CELL + (pt.ox || 0), ay = OY + (pt.r + .5) * CELL + (pt.oy || 0), bx = OX + (pt.at[0] + .5) * CELL + land[0], by = OY + (pt.at[1] + .5) * CELL + land[1];
    ctx.strokeStyle = 'rgba(90,230,230,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    const ang = Math.atan2(by - ay, bx - ax), hx = bx - Math.cos(ang) * CELL * .5, hy = by - Math.sin(ang) * CELL * .5;
    ctx.fillStyle = 'rgba(90,230,230,.9)'; ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.lineTo(hx - Math.cos(ang - .45) * 12, hy - Math.sin(ang - .45) * 12); ctx.lineTo(hx - Math.cos(ang + .45) * 12, hy - Math.sin(ang + .45) * 12); ctx.fill();
    // 單向傳送（落地那格沒有傳送點）或微調過落地位置：畫一個青色「落地」圓圈標出來（出入口微調的「🦶 調落地點」移動的就是它）
    if (Array.isArray(pt.land) || !m.portals.some(q => q.c === pt.at[0] && q.r === pt.at[1])) {
      ctx.strokeStyle = 'rgba(90,230,230,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, CELL * .32, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#a8f4f4'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText('落地', bx, by); ctx.fillText('落地', bx, by);
    }
  }
  for (const pt of (m.portals || [])) {
    const x = OX + pt.c * CELL + (pt.ox || 0), y = OY + pt.r * CELL + (pt.oy || 0), hid = !!pt.hidden, warp = isSameMapPortal(pt, m);   // 隱藏地道：咖啡色＋🕳️；同地圖傳送點：青色＋🌀
    ctx.fillStyle = hid ? 'rgba(140,100,50,.5)' : warp ? 'rgba(40,170,180,.45)' : 'rgba(150,90,220,.45)'; ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = hid ? '#d9a55a' : warp ? '#5ae6e6' : '#b58cff'; ctx.lineWidth = 2; if (hid) ctx.setLineDash([5, 3]); ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hid ? '🕳️' : warp ? '🌀' : '🚪', x + CELL / 2, y + CELL / 2);
    const target = warp ? '傳送 (' + pt.at[0] + ',' + pt.at[1] + ')' : pt.back ? '↩️回進來的地方（沒記錄：' + portalToName(pt) + '）' : portalToName(pt);
    ctx.font = 'bold 10px sans-serif'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText('→' + target, x + CELL / 2, y + CELL + 1);
    ctx.fillStyle = warp ? '#a8f4f4' : '#d9c6ff'; ctx.fillText('→' + target, x + CELL / 2, y + CELL + 1);
  }
  drawPortalNudge(m); syncPortalNudgePanel(m);   // 🎯 出入口微調：判定範圍的圓圈、數字欄
  if (typeof drawOcclusionCheck === 'function') drawOcclusionCheck();   // 🔍 遮擋檢查：框出遮擋線跟擋路對不起來的圖（js/map-editor-occlusion.js）
  // 正在設傳送點：第一格閃黃框，等著點第二格
  if (portalLinkFrom && portalLinkFrom.mapId === m.id && brush.mode === 'portal') {
    const x = OX + portalLinkFrom.c * CELL, y = OY + portalLinkFrom.r * CELL;
    ctx.strokeStyle = '#ffd479'; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
    if (hoverCell) {
      ctx.strokeStyle = 'rgba(255,212,121,.7)'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(x + CELL / 2, y + CELL / 2); ctx.lineTo(OX + (hoverCell[0] + .5) * CELL, OY + (hoverCell[1] + .5) * CELL); ctx.stroke();
    }
  }
  // 順順宮主的大宮帽：標的那格＋擋路範圍（寬 3、高 2，跟 js/elite-cap-king.js 的 blockW、blockH 一樣）
  capKingCaps(m).forEach((k, i) => {
    const [c, r] = k.split(',').map(Number), x = OX + c * CELL, y = OY + r * CELL;
    ctx.fillStyle = 'rgba(255,196,80,.16)'; ctx.fillRect(x - CELL, y - CELL, CELL * 3, CELL * 2);
    ctx.strokeStyle = 'rgba(255,210,122,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]);
    ctx.strokeRect(x - CELL + 1.5, y - CELL + 1.5, CELL * 3 - 3, CELL * 2 - 3); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,196,80,.45)'; ctx.fillRect(x, y, CELL, CELL);
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🎩', x + CELL / 2, y + CELL / 2);
    ctx.font = 'bold 10px sans-serif'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)';
    ctx.strokeText(String(i + 1), x + CELL - 6, y + 2); ctx.fillStyle = '#ffd27a'; ctx.fillText(String(i + 1), x + CELL - 6, y + 2);
  });
  if (capKingCaps(m).length || brush.mode === 'capking') {
    ctx.fillStyle = '#ffd27a'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('🎩 順順宮主帽子 ' + capKingCaps(m).length + ' 頂（核心會躲在其中一頂；至少要 2 頂）', OX + 6, OY + 52);
  }
  // 隱藏的拾取物：格子角落標 🙈
  for (const k of (m.hiddenPickups || [])) {
    const [c, r] = k.split(':').pop().split(',').map(Number), x = OX + c * CELL, y = OY + r * CELL;
    ctx.fillStyle = 'rgba(20,20,30,.75)'; ctx.fillRect(x + CELL - 19, y + 1, 18, 18);
    ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('🙈', x + CELL - 10, y + 11);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // 懸停：選到磚塊圖時先顯示 40% 半透明預覽（放置前看得到圖與位置），再加外框
  if (hoverCell) {
    const [c, r] = hoverCell;
    const sel = brush.mode === 'tile' ? tileById(brush.tile) : null;
    if (sel) {
      const big = isBig(sel), w = big ? tileW(sel) : 1, h = big ? tileH(sel) : 1;
      const pw = brushRotation % 2 ? h : w, ph = brushRotation % 2 ? w : h;
      const fits = c < COLS && r < ROWS && c + pw > 0 && r + ph > 0;   // 允許超出邊緣（純外觀），只要有一格在地圖內
      // 物件：預覽畫在四分之一格對齊的位置（跟實際放下去的一樣）；地板類小圖照整格
      const brushTurned = brushFlip.fx || brushFlip.fy || brushRotation || brushScale !== 100 || brushAngle;
      const free = big || brushTurned || isObjectLayer(activeLayer);
      const pos = free && pointerPx ? subPosAt(pointerPx.x, pointerPx.y) : { c, r, ox: 0, oy: 0 };
      const px = OX + pos.c * CELL + pos.ox, py = OY + pos.r * CELL + pos.oy;
      // 半透明預覽圖
      ctx.save();
      ctx.globalAlpha = 0.4;
      if (big || brushTurned) drawStamp({ c: pos.c, r: pos.r, ox: pos.ox, oy: pos.oy, id: brush.tile, fx: brushFlip.fx, fy: brushFlip.fy, rot: brushRotation, scale: brushScale, angle: brushAngle });
      else drawTile(brush.tile, px, py);
      ctx.restore();
      // 外框（放不下時變紅）
      if (big) {
        ctx.strokeStyle = fits ? '#8fd3ff' : '#ff5b5b'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        ctx.strokeRect(px + 1, py + 1, pw * CELL - 2, ph * CELL - 2); ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2);
      }
    } else {
      // 非貼圖工具（選取／不可穿透／清除等）維持單格外框；🧱 選了 2×2／3×3 就框出那麼大
      const n = brush.mode === 'solid' ? solidSize : 1;
      ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 2; ctx.strokeRect(OX + c * CELL + 1, OY + r * CELL + 1, n * CELL - 2, n * CELL - 2);
    }
  }
  // 選取高亮（黃色虛線框）
  for (const selected of selections) {
    let rx = null, ry = 0, rw = CELL, rh = CELL;
    if (selected.type === 'stamp') { const s = m.stamps[selected.index]; if (s) { const t = tileById(s.id) || {}; rx = OX + s.c * CELL + (s.ox || 0); ry = OY + s.r * CELL + (s.oy || 0); rw = stampW(s, t) * CELL; rh = stampH(s, t) * CELL; } }
    else { const [c, r] = selected.key.split(',').map(Number); rx = OX + c * CELL; ry = OY + r * CELL; }
    if (rx != null) {
      const shown = selected.type === 'stamp' ? m.stamps[selected.index] : null, k = stampScaleOf(shown);   // 放大、轉過的物件：框照畫出來的樣子
      withStampTransform(ctx, shown, rx, ry, rw, rh, () => { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3 / k; ctx.setLineDash([7 / k, 4 / k]); ctx.strokeRect(rx + 1.5 / k, ry + 1.5 / k, rw - 3 / k, rh - 3 / k); ctx.setLineDash([]); });
    }
  }
  // 選到基地時、或拿著「不可穿透」筆刷時，把基地目前的碰撞格直接疊在基地圖上，所見即所得。
  const baseOverlay = brush.mode === 'solid' ? m.stamps.map((s, i) => i).filter(i => (tileById(m.stamps[i].id) || {}).baseHp)
    : selections.length === 1 && selections[0].type === 'stamp' ? [selections[0].index] : [];
  for (const bi of baseOverlay) {
    const s = m.stamps[bi], t = s && tileById(s.id);
    if (s && t && t.baseHp) {
      // 基地的碰撞格在遊戲裡是「四捨五入到最近的整格」（js/maploader.js 的 seedBaseObstacle），這裡照同樣的位置畫，才不會跟遊戲差幾像素
      const bc = s.c + Math.round((s.ox || 0) / CELL), br = s.r + Math.round((s.oy || 0) / CELL);
      for (const [dc, dr] of baseSolidForStamp(s, t)) {
        const x = OX + (bc + dc) * CELL, y = OY + (br + dr) * CELL;
        ctx.fillStyle = 'rgba(235,55,55,.34)'; ctx.fillRect(x, y, CELL, CELL);
        ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
      }
      const depth = Number.isFinite(s.baseDepth) ? s.baseDepth : (Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, stampH(s, t) - 2));
      const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0) + depth * CELL;
      ctx.strokeStyle = '#55d9ff'; ctx.lineWidth = 3; ctx.setLineDash([9, 5]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + stampW(s, t) * CELL, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#55d9ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('深度線 ' + depth, x + 5, y - 4);
    } else if (s && t && (Number.isFinite(s.sortDepth) || (!t.flat && (s.layer || 'top') !== 'top' && (stampH(s, t) > 1 || /^object\d*$/.test(s.layer || '') || s.layer === 'overlay')))) {
      const autoPx = !Number.isFinite(s.sortDepth) && typeof tileCollisionDepthPx === 'function' ? tileCollisionDepthPx(s, tileW(t) * CELL, tileH(t) * CELL) : null;   // 素材有設人物遮擋線、或有碰撞方框（自動用方框的中間）
      const depth = Number.isFinite(s.sortDepth) ? s.sortDepth : autoPx != null ? Math.round(autoPx / CELL * 100) / 100 : stampH(s, t);
      const x = OX + s.c * CELL + (s.ox || 0), y = stampDepthY(s, OY + s.r * CELL + (s.oy || 0), stampH(s, t) * CELL, depth * CELL);
      ctx.strokeStyle = '#55d9ff'; ctx.lineWidth = 3; ctx.setLineDash([9, 5]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + stampW(s, t) * CELL, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#55d9ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('人物遮擋線 ' + depth + (autoPx != null ? (typeof tileManualDepth === 'function' && tileManualDepth(s.id) != null ? '（素材設定）' : '（碰撞方框自動）') : ''), x + 5, y - 4);
    }
  }
  drawLocateFlash();   // 從圖層物件清單選取時，物件周圍閃一個圈
  drawMarquee();   // 拉框選取的藍色虛線框
}

// ================= 可翻轉圖片放置 / 查詢 =================
function placeStamp(c, r, t, ox = 0, oy = 0) {
  const m = curMap(), w = tileW(t), h = tileH(t), pw = brushRotation % 2 ? h : w, ph = brushRotation % 2 ? w : h;
  if (c >= COLS || r >= ROWS || c + pw <= 0 || r + ph <= 0) { setStatus('放不下：整張圖都在地圖外', '#ff8f8f'); return; }   // 允許超出邊緣（大圖純外觀），只要有一格落在地圖內就能放
  // 新的圖直接疊上去，底下（同一圖層）原本的圖都留著；不要的請用橡皮擦一張一張擦（由上往下）
  const st = { id: t.id, c, r, layer: activeLayer };
  if (ox) st.ox = ox;
  if (oy) st.oy = oy;
  if (brushFlip.fx) st.fx = true;
  if (brushFlip.fy) st.fy = true;
  if (brushRotation) st.rot = brushRotation;
  if (brushScale !== 100) st.scale = brushScale;
  if (brushAngle) st.angle = brushAngle;
  if (t.baseHp) {
    st.baseHp = t.baseHp;
    const defaultDepth = Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, h - 2);
    st.baseDepth = brushFlip.fy ? ph - defaultDepth : defaultDepth;
    st.baseSolid = rotateBaseCells(clone(t.baseSolid || []), w, h, brushRotation).map(([dc, dr]) => [brushFlip.fx ? pw - 1 - dc : dc, brushFlip.fy ? ph - 1 - dr : dr]);
  }
  // 拖曳時同一個位置會一直觸發：一模一樣的圖已經在這裡，就不要重複疊
  const same = s => ['id', 'c', 'r', 'layer', 'ox', 'oy', 'fx', 'fy', 'rot', 'scale', 'angle'].every(k => (s[k] || (k === 'layer' ? 'top' : 0)) === (st[k] || (k === 'layer' ? 'top' : 0)));
  if (m.stamps.some(same)) return;
  m.stamps.push(st);
  checkResult = null; saveMaps(); draw();
}
// 這格有沒有可以拾取的東西（拾取亮點、電池、杏仁水、鑰匙、塗鴉筆…）：回傳 { layer, c, r }（大圖＝左上角那一格）
const editorIsPickupTile = id => { const t = tileById(id) || {}; return /^tile_interactive_(water_)?pickup/.test(id) || id === 'tile_interactive_storage_locker_key' || /拾取亮點|鑰匙|電池|杏仁水|腎上腺素|塗鴉筆/.test(String(t.name || '')); };
function editorPickupAt(m, c, r) {
  const si = stampIndexAt(m, c, r);
  if (si >= 0 && editorIsPickupTile(m.stamps[si].id)) { const s = m.stamps[si]; return { layer: s.layer || 'top', c: s.c, r: s.r }; }
  for (const [lid, cells] of Object.entries(m.layers || {})) { const id = cells[c + ',' + r]; if (id && editorIsPickupTile(id)) return { layer: lid, c, r }; }
  return null;
}
function stampIndexAt(m, c, r) {   // 上層優先（topStampIndex）
  return topStampIndex(m, (s, t) => c >= s.c && c < s.c + stampW(s, t) && r >= s.r && r < s.r + stampH(s, t));
}

// 吸管：偵測某格「最上層可見」的圖片 id（隱藏的圖層跳過）
function pickAt(m, c, r) {
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    const lid = LAYERS[i].id;
    if (hiddenLayers.has(lid)) continue;
    for (let k = m.stamps.length - 1; k >= 0; k--) {
      const s = m.stamps[k]; if ((s.layer || 'top') !== lid) continue;
      const t = tileById(s.id) || {};
      if (c >= s.c && c < s.c + stampW(s, t) && r >= s.r && r < s.r + stampH(s, t)) return s.id;
    }
    const id = m.layers[lid] && m.layers[lid][c + ',' + r];
    if (id) return id;
  }
  return null;
}

// ================= 畫格子（依目前畫筆）=================
let deckPaintAdd = true;   // 2樓碰撞、深水區這類「再畫一次＝擦掉」的筆刷：這一筆是畫上還是擦掉
let spawnPaintAdd = true;
let fogAreaPaintAdd = true;   // 🌫️ 起霧範圍筆刷：這一筆是畫上還是擦掉   // 怪物出生區筆刷：這一筆是畫上還是擦掉
// 這一格在哪個基地（臨時基地）上：回傳 { s, t, dc, dr }（dc、dr＝在基地圖裡的第幾格）；沒有＝null
function baseAtCell(m, c, r) {
  for (let i = m.stamps.length - 1; i >= 0; i--) {
    const s = m.stamps[i], t = tileById(s.id);
    if (!t || !t.baseHp || hiddenLayers.has(s.layer || 'top') || isLockedLayer(s.layer)) continue;
    const c0 = s.c + Math.round((s.ox || 0) / CELL), r0 = s.r + Math.round((s.oy || 0) / CELL);
    const dc = c - c0, dr = r - r0;
    if (dc >= 0 && dr >= 0 && dc < stampW(s, t) && dr < stampH(s, t)) return { s, t, dc, dr };
  }
  return null;
}
function pushBaseSolidToggle(s, t, dc, dr) {   // 基地的這一格：阻擋 ⇄ 可走
  const cells = baseSolidForStamp(s, t).map(cell => cell.slice());
  const index = cells.findIndex(([x, y]) => x === dc && y === dr);
  if (index >= 0) cells.splice(index, 1); else cells.push([dc, dr]);
  s.baseSolid = cells;
  setStatus(index >= 0 ? '基地這格改成可走動' : '基地這格改成阻擋（可受攻擊）', index >= 0 ? '#7ee0c0' : '#ff8f8f');
}
function paintCell(c, r, isDown, additiveSelect = false) {
  if (!inGrid(c, r)) return;
  const m = curMap(), key = c + ',' + r;
  if (brush.mode === 'select') {
    if (isDown) {
      let picked = null;
      const si = pointerPx ? stampIndexAtPx(m, pointerPx.x, pointerPx.y) : stampIndexAt(m, c, r);   // 微調過的物件：點它畫出來的位置
      if (si >= 0) picked = { type: 'stamp', index: si };
      else for (let i = LAYERS.length - 1; i >= 0; i--) { const id = LAYERS[i].id; if (!hiddenLayers.has(id) && !isLockedLayer(id) && m.layers[id][key]) { picked = { type: 'tile', layer: id, key }; break; } }
      if (!additiveSelect) {
        const alreadySelected = picked && selections.some(s => selectionId(s) === selectionId(picked));
        if (!alreadySelected) selections = picked ? [picked] : [];
      }
      else if (picked) {
        const id = selectionId(picked), existing = selections.findIndex(s => selectionId(s) === id);
        if (existing >= 0) selections.splice(existing, 1); else selections.push(picked);
      }
      selection = selections.length ? selections[selections.length - 1] : null;
      lastSelectHit = !!picked && (selectionLayer(picked) !== 'floor' || !forceMarquee);   // 點到空白（或按著 Alt 點地板）：按住拖曳就變成拉框選取；不按 Alt 點到地板＝照常選取、拖曳
      if (!picked) setStatus('這格沒有可選的物件（按住拖曳可以拉框選取）', '#9aa4b2');
      else setStatus('已選取 ' + selections.length + ' 個物件' + (additiveSelect ? '（Shift 多選）' : ''), '#ffd479');
      refreshSelPanel(); draw();
    }
    return;
  }
  if (brush.mode === 'pick') {
    if (isDown) {
      const id = pickAt(m, c, r);
      if (id) {
        pickResult = id; const t = tileById(id) || {};
        if (tempTool === 'pick') { brush = { mode: 'pick', tile: id }; renderPalette(); setStatus('已吸取「' + (t.name || id) + '」（放開 Alt 開始畫）', '#7ee0c0'); }
        else { selectTile(id); pickedBrushPending = true; setStatus('已吸取「' + (t.name || id) + '」，筆刷已切換（按右鍵取消）', '#7ee0c0'); }
      } else setStatus('這格沒有圖片可吸取', '#ffd24a');
    }
    return;
  }
  checkResult = null;
  if (brush.mode === 'tile') {
    if (hiddenLayers.has(activeLayer)) { if (isDown) setStatus('「' + layerName(activeLayer) + '」被隱藏中，請先打開眼睛才能貼圖', '#ffd24a'); return; }
    if (isLockedLayer(activeLayer)) { if (isDown) setStatus('「' + layerName(activeLayer) + '」已鎖定，請先按 🔒 解鎖才能貼圖', '#ffd24a'); return; }
    const t = tileById(brush.tile); if (!t) return;
    const pos = pointerPx ? subPosAt(pointerPx.x, pointerPx.y) : { c, r, ox: 0, oy: 0 };   // 四分之一格對齊的位置
    if (isBig(t)) { if (isDown) placeStamp(pos.c, pos.r, t, pos.ox, pos.oy); return; }   // 大圖：只在按下時放一張
    if (brushFlip.fx || brushFlip.fy || brushRotation || brushScale !== 100 || brushAngle) { placeStamp(pos.c, pos.r, t, pos.ox, pos.oy); return; }   // 轉向小圖：以 1×1 stamp 保存方向
    if (isObjectLayer(activeLayer) && (pos.ox || pos.oy)) { placeStamp(pos.c, pos.r, t, pos.ox, pos.oy); return; }   // 物件圖層的小圖：沒對齊格線就存成可微調的物件
    // 這格這層已經有別的圖：新的圖改成疊在上面的物件，底下原本的圖留著（地板圖層照舊直接換掉，免得整片地板疊好幾層）
    const had = m.layers[activeLayer][key];
    if (had === brush.tile) return;   // 同一張圖已經在這裡
    if (had && activeLayer !== 'floor') { placeStamp(c, r, t, 0, 0); return; }
    m.layers[activeLayer][key] = brush.tile;                      // 小圖：貼到目前圖層
  } else if (brush.mode === 'solid' && solidSize > 1) {
    // 🧱 2×2／3×3 筆刷：滑鼠那格是左上角，一次畫（或擦）整塊；按下的那格本來沒紅格＝畫，有紅格＝擦，拖曳時照同一個動作
    if (isDown) solidPaintAdd = !m.solid.includes(key);
    let skipped = 0;
    for (let dr = 0; dr < solidSize; dr++) for (let dc = 0; dc < solidSize; dc++) {
      const cc = c + dc, rr = r + dr; if (!inGrid(cc, rr)) continue;
      const k = cc + ',' + rr;
      if (solidPaintAdd) {
        if (m.coreSpots.includes(k)) { skipped++; continue; }   // 核心候選點不能變牆
        removeFrom(m.breakable, k); if (!m.solid.includes(k)) m.solid.push(k);
      } else if (m.solid.includes(k)) { removeFrom(m.solid, k); delete m.solidOffsets[k]; solidNudgeCells.delete(k); }
    }
    if (skipped && isDown) setStatus('有 ' + skipped + ' 格是核心候選點，沒有設成不可穿透', '#ffd24a');
  } else if (brush.mode === 'solid' && baseAtCell(m, c, r) && m.solid.indexOf(key) < 0) {
    // 點在基地上：改的是基地自己的碰撞格（跟著基地走、可受攻擊），不是地圖的紅格
    // （但這格本來就有地圖的紅格時，先讓它能被刪掉，不然壓在基地範圍裡的紅格永遠刪不掉）
    const { s, t, dc, dr } = baseAtCell(m, c, r);
    pushBaseSolidToggle(s, t, dc, dr);
    if (selectedBaseStamp()) refreshBaseCollisionPanel();
  } else if (brush.mode === 'solid') {
    if (m.coreSpots.includes(key)) { setStatus('核心候選點不能設不可穿透，請先取消候選點', '#ff8f8f'); return; }
    removeFrom(m.breakable, key); toggle(m.solid, key);
    if (m.solid.indexOf(key) < 0 && !(m.crackSolid || []).includes(key)) { delete m.solidOffsets[key]; solidNudgeCells.delete(key); }   // 取消紅格時一併清掉微調（那格也是裂開後擋路的話留著）
  } else if (brush.mode === 'solidnudge') {
    // 點一下＝只選這格；Shift＋點＝加選／減選；按著拖曳＝把經過的紅格一起選進來（Shift 拖曳從已選的格子開始＝減選）
    // 點在紅色的邊緣碰撞細線上：選的是那條線（拖曳＝把經過的線一起選進來）；按下時點到什麼，這次拖曳就選什麼
    // 🛟 深水區：點在深水格上（照微調後的位置）＝選那格深水；紅格優先
    const lineKey = pointerPx ? edgeHitAtPx(m, pointerPx.x, pointerPx.y) : null;
    const deepKey = !lineKey && m.solid.indexOf(key) < 0 && pointerPx ? deepHitAtPx(m, pointerPx.x, pointerPx.y) : null;
    if (isDown) {
      if (!additiveSelect) { solidNudgeCells.clear(); solidNudgeEdges.clear(); solidNudgeDeep.clear(); }
      nudgeDragKind = lineKey ? 'edge' : deepKey ? 'deep' : 'cell';
      solidNudgeAdd = !(additiveSelect && (lineKey ? solidNudgeEdges.has(lineKey) : deepKey ? solidNudgeDeep.has(deepKey) : solidNudgeCells.has(key)));
    }
    if (nudgeDragKind === 'edge') { if (lineKey) { if (solidNudgeAdd) solidNudgeEdges.add(lineKey); else solidNudgeEdges.delete(lineKey); } }
    else if (nudgeDragKind === 'deep') { if (deepKey) { if (solidNudgeAdd) solidNudgeDeep.add(deepKey); else solidNudgeDeep.delete(deepKey); } }
    else if (nudgeCellOk(m, key)) { if (solidNudgeAdd) solidNudgeCells.add(key); else solidNudgeCells.delete(key); }   // 紅格、裂開後擋路的格子
    else if (isDown && !additiveSelect) { draw(); setStatus('這格不是「不可穿透」，先用 🧱 畫上紅格（或 🪨 裂開後擋路、📏 畫邊緣碰撞、🛟 畫深水區）再微調', '#ffd24a'); return; }
    draw();
    if (solidNudgeCells.size || solidNudgeEdges.size || solidNudgeDeep.size) setStatus(solidNudgeStatus(m), '#ffd479');
    else if (isDown) setStatus('沒有選中的紅格、邊緣碰撞或深水區', '#9aa4b2');
    return;
  } else if (brush.mode === 'edge') {
    // 📏 邊緣碰撞：點格線（靠近哪條邊就是哪條）＝加上／拿掉薄牆；按著沿格線拖曳＝連續畫（或連續擦）
    if (!pointerPx) return;
    const moved = isDown ? edgeHitAtPx(m, pointerPx.x, pointerPx.y, 6) : null;   // 點在微調過的線上：拿掉那條（線已經不在格線上）
    const hit = moved ? { key: moved, axis: moved.split(',')[2] } : edgeAtPx(pointerPx.x, pointerPx.y, isDown ? null : edgePaint.axis);
    if (!hit) return;
    const edges = m.edges || (m.edges = []), has = edges.includes(hit.key);
    if (isDown) { edgePaint.axis = hit.axis; edgePaint.add = !has; }
    if (edgePaint.add && !has) edges.push(hit.key);
    else if (!edgePaint.add && has) { edges.splice(edges.indexOf(hit.key), 1); removeEdgeOffset(m, hit.key); }
    else { if (!edges.length) delete m.edges; return; }
    if (!edges.length) delete m.edges;
    saveMaps(); draw();
    setStatus((edgePaint.add ? '已加上' : '已拿掉') + '邊緣碰撞（這張地圖共 ' + ((m.edges || []).length) + ' 條）：按著沿格線拖曳可以連續' + (edgePaint.add ? '畫' : '擦'), '#ffb347');
    return;
  } else if (brush.mode === 'level') {   // 🏢 樓層種類：照選的種類改這格（js/map-editor-levels.js）
    if (typeof paintLevelCell !== 'function' || !paintLevelCell(m, key, isDown)) return;
  } else if (brush.mode === 'solid2') {   // 🚧 2樓碰撞：拖曳畫一片、再畫一次＝擦掉（2 樓地面、樓層出入口改用 🏢 樓層筆刷）
    const f = 'solid2', list = m[f] || (m[f] = []);
    if (isDown) deckPaintAdd = !list.includes(key);
    if (deckPaintAdd) { if (!list.includes(key)) list.push(key); } else removeFrom(list, key);
    if (!list.length) delete m[f];
  } else if (brush.mode === 'deepkeep') {   // 🔒 永遠深水：拖曳畫一片、再畫一次＝擦掉（跟深水區分開存，MAP.deepWaterKeep）
    const list = m.deepWaterKeep || (m.deepWaterKeep = []);
    if (isDown) deckPaintAdd = !list.includes(key);
    if (deckPaintAdd) { if (!list.includes(key)) list.push(key); } else { removeFrom(list, key); if (!(m.deepWater || []).includes(key)) { setDeepOffset(m, key, [0, 0]); solidNudgeDeep.delete(key); } }
    if (!list.length) delete m.deepWaterKeep;
  } else if (brush.mode === 'crack') {   // 🪨 裂開後擋路：拖曳畫一片、再畫一次＝擦掉（js/final-fight.js：最終 BOSS 戰地板裂開後才變成牆）
    const list = m.crackSolid || (m.crackSolid = []);
    if (isDown) deckPaintAdd = !list.includes(key);
    if (deckPaintAdd) { if (!list.includes(key)) list.push(key); }
    else { removeFrom(list, key); if (m.solid.indexOf(key) < 0) { delete m.solidOffsets[key]; solidNudgeCells.delete(key); } }   // 擦掉時微調一起清（那格也是紅格就留著）
    if (!list.length) delete m.crackSolid;
  } else if (brush.mode === 'track') {   // 🛤️ 軌道：拖曳畫一片、再畫一次＝擦掉（js/mrt-track.js）
    const list = m.track || (m.track = []);
    if (isDown) deckPaintAdd = !list.includes(key);
    if (deckPaintAdd) { if (!list.includes(key)) list.push(key); } else removeFrom(list, key);
    if (!list.length) delete m.track;
  } else if (brush.mode === 'deepwater') {   // 🛟 深水區：拖曳畫一片、再畫一次＝擦掉
    const list = m.deepWater || (m.deepWater = []);
    if (isDown) deckPaintAdd = !list.includes(key);
    if (deckPaintAdd) { if (!list.includes(key)) list.push(key); } else { removeFrom(list, key); setDeepOffset(m, key, [0, 0]); solidNudgeDeep.delete(key); }   // 擦掉時微調一起清
    if (!list.length) delete m.deepWater;
  } else if (brush.mode === 'spawn') {
    m.spawnZone = m.spawnZone || [];
    if (isDown) spawnPaintAdd = !m.spawnZone.includes(key);   // 按下的那格決定這一筆是「畫」還是「擦」
    if (spawnPaintAdd && (m.solid.includes(key) || m.breakable.includes(key))) return;   // 牆、可破壞格不能生怪
    if (spawnPaintAdd) { if (!m.spawnZone.includes(key)) m.spawnZone.push(key); }
    else removeFrom(m.spawnZone, key);
  } else if (brush.mode === 'fogarea') {   // 🌫️ 起霧範圍：按住拖曳畫格子；從已經畫的格子開始拖＝擦掉
    const list = m.fogArea || (m.fogArea = []);
    if (isDown) fogAreaPaintAdd = !list.includes(key);
    if (fogAreaPaintAdd) { if (!list.includes(key)) list.push(key); } else removeFrom(list, key);
    if (!list.length) delete m.fogArea;
  } else if (brush.mode === 'core') {
    if (!isDown) return;
    if (!m.coreSpots.includes(key) && (m.solid.includes(key) || m.breakable.includes(key))) {
      setStatus('請選空格作為核心候選點', '#ff8f8f'); return;
    }
    toggle(m.coreSpots, key);
  } else if (brush.mode === 'fogtree') {   // 🌲 霧樹：點一格放一棵、再點一次拿掉
    if (!isDown) return;
    const trees = m.fogTrees || [], i = trees.indexOf(key);
    if (i >= 0) trees.splice(i, 1); else trees.push(key);
    if (trees.length) m.fogTrees = trees; else delete m.fogTrees;
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這棵霧樹（剩 ' + trees.length + ' 棵）' : '已放上第 ' + trees.length + ' 棵霧樹：色塊是它負責的區域（每一格歸最近的那棵），燒掉它那一區的霧就散了' + (m.fog ? '' : '（記得在地圖設定把「🌫️ 起霧」打開）'), '#c9a8ff');
    return;
  } else if (brush.mode === 'leafpile') {   // 🍂 樹葉堆：點一格放一堆、再點一次拿掉
    if (!isDown) return;
    const piles = m.leafPiles || [], i = piles.indexOf(key);
    if (i < 0 && m.solid.includes(key)) { setStatus('樹葉堆要放在走得到的格子（不能放紅格）', '#ff8f8f'); return; }
    if (i >= 0) piles.splice(i, 1); else piles.push(key);
    if (piles.length) m.leafPiles = piles; else delete m.leafPiles;
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這堆樹葉（剩 ' + piles.length + ' 堆）' : '已放上第 ' + piles.length + ' 堆樹葉：用燃燒彈或油桶的火燒掉，會露出小道具、跳出小史萊姆，或什麼都沒有', '#ffb36b');
    return;
  } else if (brush.mode === 'bossdrop') {   // 🦋 BOSS 丟人落點：點一格放一個、再點一次拿掉
    if (!isDown) return;
    const list = m.bossDrops || [], i = list.indexOf(key);
    if (i < 0 && (m.solid.includes(key) || m.breakable.includes(key) || (m.solid2 || []).includes(key))) { setStatus('落點要放在走得到的空地（不能放紅格、可破壞格、2樓碰撞）', '#ff8f8f'); return; }
    if (i >= 0) list.splice(i, 1); else list.push(key);
    if (list.length) m.bossDrops = list; else delete m.bossDrops;
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這個落點（剩 ' + list.length + ' 個）' : '已放上第 ' + list.length + ' 個 BOSS 丟人落點：人面蝶后抓人後會飛到最近的落點丟下來。請放在空地中間、離牆遠一點', '#ff9fd0');
    return;
  } else if (brush.mode === 'fkleap') {   // 🐬 魚頭王海豚躍路線：先點起跳那一格、再點落水那一格；點已經畫好的起跳點或落水點＝拿掉那條
    if (!isDown) return;
    const list = m.fkLeaps || [];
    if (fkLeapFrom && fkLeapFrom.mapId === m.id) {
      const from = fkLeapFrom.key;
      if (key === from) { fkLeapFrom = null; draw(); setStatus('已取消畫海豚躍路線', '#8fd3ff'); return; }
      if (m.solid.includes(key)) { setStatus('落水點要在深水裡（不能是紅格）', '#ff8f8f'); return; }
      fkLeapFrom = null;
      list.push({ at: from, to: key }); m.fkLeaps = list;
      saveMaps(); draw();
      setStatus('已畫好第 ' + list.length + ' 條海豚躍路線：魚頭王要跳時會先潛水游到起點，再跳到落水點（兩格都要在深水裡）', '#78beff');
      return;
    }
    let i = list.findIndex(f => f.at === key); if (i < 0) i = list.findIndex(f => f.to === key);
    if (i >= 0) { list.splice(i, 1); if (list.length) m.fkLeaps = list; else delete m.fkLeaps; saveMaps(); draw(); setStatus('已拿掉這條海豚躍路線（剩 ' + list.length + ' 條）', '#78beff'); return; }
    if (m.solid.includes(key)) { setStatus('起跳點要在深水裡（不能是紅格）', '#ff8f8f'); return; }
    fkLeapFrom = { mapId: m.id, key }; draw();
    setStatus('起跳點在這一格了，再點一下落水的那一格（點同一格＝取消）', '#78beff');
    return;
  } else if (brush.mode === 'vineferry') {   // 🌿➡ 傳送藤蔓：點一格放藤蔓、再點落點；點已經放好的藤蔓＝拿掉
    if (!isDown) return;
    const list = m.vinesFerry || [];
    if (ferryFrom && ferryFrom.mapId === m.id) {
      const from = ferryFrom.key;
      if (key === from) { ferryFrom = null; draw(); setStatus('已取消放傳送藤蔓', '#8fd3ff'); return; }
      if (m.solid.includes(key)) { setStatus('落點要選走得到的格子（不能是紅格）', '#ff8f8f'); return; }
      ferryFrom = null;
      list.push({ at: from, to: key }); m.vinesFerry = list;
      dropOtherVinesAt(m, from, 'ferry');
      saveMaps(); draw();
      setStatus('已放上傳送藤蔓：碰到的人會被捲走、丟到落點（溫特被抓時，跟在旁邊的隊友也會一起被丟過去）', '#7fe0c8');
      return;
    }
    const i = list.findIndex(f => f.at === key);
    if (i >= 0) { list.splice(i, 1); if (list.length) m.vinesFerry = list; else delete m.vinesFerry; saveMaps(); draw(); setStatus('已拿掉這條傳送藤蔓', '#7fe0c8'); return; }
    if (m.solid.includes(key)) { setStatus('藤蔓要垂在走得到的格子（不能放紅格）', '#ff8f8f'); return; }
    ferryFrom = { mapId: m.id, key }; draw();
    setStatus('藤蔓放在這一格了，再點一下要把人丟過去的落點（點同一格＝取消）', '#7fe0c8');
    return;
  } else if (brush.mode === 'vinehang') {   // 🪢 倒吊藤蔓：點一格放一條、再點一次拿掉
    if (!isDown) return;
    const list = m.vinesHang || [], i = list.indexOf(key);
    if (i < 0 && m.solid.includes(key)) { setStatus('藤蔓要垂在走得到的格子（不能放紅格）', '#ff8f8f'); return; }
    if (i >= 0) list.splice(i, 1); else { list.push(key); if (m.vines) { m.vines = m.vines.filter(k => k !== key); if (!m.vines.length) delete m.vines; } }   // 同一格只能有一種藤蔓
    if (list.length) m.vinesHang = list; else delete m.vinesHang;
    if (i < 0) dropOtherVinesAt(m, key, 'hang');
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這條倒吊藤蔓（剩 ' + list.length + ' 條）' : '已放上第 ' + list.length + ' 條倒吊藤蔓：抓到隊友會把他倒吊在半空中，溫特要開槍打斷藤蔓才救得下來（溫特碰到照樣被捲走）', '#e6c84a');
    return;
  } else if (brush.mode === 'vine') {   // 🌿 垂吊藤蔓：點一格放一條、再點一次拿掉
    if (!isDown) return;
    const vines = m.vines || [], i = vines.indexOf(key);
    if (i < 0 && m.solid.includes(key)) { setStatus('藤蔓要垂在走得到的格子（不能放紅格）', '#ff8f8f'); return; }
    if (i >= 0) vines.splice(i, 1); else { vines.push(key); if (m.vinesHang) { m.vinesHang = m.vinesHang.filter(k => k !== key); if (!m.vinesHang.length) delete m.vinesHang; } }   // 同一格只能有一種藤蔓
    if (vines.length) m.vines = vines; else delete m.vines;
    if (i < 0) dropOtherVinesAt(m, key, 'toss');
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這條藤蔓（剩 ' + vines.length + ' 條）' : '已放上第 ' + vines.length + ' 條藤蔓：從畫面上方垂到這一格，溫特碰到會被拉上去、過一陣子丟回附近地面', '#9fe07a');
    return;
  } else if (brush.mode === 'capking') {   // 🎩 順順宮主帽子：點空格放一頂、再點一次拿掉
    if (!isDown) return;
    const caps = [...capKingCaps(m)], i = caps.indexOf(key);
    if (i < 0 && (m.solid.includes(key) || m.breakable.includes(key))) { setStatus('請選空格放順順宮主的帽子', '#ff8f8f'); return; }
    if (i >= 0) caps.splice(i, 1); else caps.push(key);
    m.capKing = { ...(m.capKing || {}), caps }; fixCapKing(m);
    saveMaps(); draw();
    setStatus(i >= 0 ? '已拿掉這頂帽子（剩 ' + caps.length + ' 頂）' : '已放上第 ' + caps.length + ' 頂順順宮主帽子：虛線框是帽子蓋著時擋住的範圍', '#ffd27a');
    return;
  } else if (brush.mode === 'hidepick') {   // 🙈 隱藏拾取：點地上的拾取物（拾取亮點、鑰匙…）切換「隱藏／一般」
    if (!isDown) return;
    const found = editorPickupAt(m, c, r);
    if (!found) { setStatus('這格沒有可以拾取的東西（拾取亮點、電池、杏仁水、鑰匙…）', '#ff8f8f'); return; }
    const k = found.layer + ':' + found.c + ',' + found.r, i = m.hiddenPickups.indexOf(k);
    if (i >= 0) m.hiddenPickups.splice(i, 1); else m.hiddenPickups.push(k);
    saveMaps(); draw();
    setStatus(i >= 0 ? '已改回一般拾取物（有亮點）' : '已設成隱藏拾取物：沒有亮點，要靠近才有拾取提示；球球學會「尋寶犬」才找得到', '#7ee0c0');
    return;
  } else if (brush.mode === 'tunnel') {   // 🕳️ 隱藏地道：點出入口切換隱藏；點空格新增一個隱藏地道
    if (!isDown) return;
    const pt = m.portals.find(p => p.c === c && p.r === r);
    if (pt) {
      if (pt.hidden) delete pt.hidden; else pt.hidden = true;
      saveMaps(); draw();
      setStatus(pt.hidden ? '已設成隱藏地道：要球球學會「密道搜索」找到才會出現' : '已改回一般出入口', '#7ee0c0');
      return;
    }
    const others = maps.filter(x => x.id !== m.id);
    if (!others.length) { setStatus('只有一張地圖，先新增另一張才能設地道', '#ff8f8f'); return; }
    pickMapDialog('這個隱藏地道要通到哪一張地圖？', others).then(to => {
      if (!to) return;
      m.portals.push({ c, r, to: to.id, hidden: true });
      saveMaps(); draw();
      setStatus('已設隱藏地道 → ' + to.name + '（球球找到之前看不到、進不去）', '#7ee0c0');
    });
    return;
  } else if (brush.mode === 'portalnudge') {   // 🎯 出入口微調：點一下選取
    if (!isDown) return;
    const hit = portalLandMarkerAt(m);
    if (hit) {   // 按在「落地」記號上：直接選這個出入口、切到調落地點，按住就能拖
      portalNudgeKey = hit.p.c + ',' + hit.p.r; portalLandMode = true;
      portalLandDrag = { p: hit.p, dx: pointerPx.x - hit.xy[0], dy: pointerPx.y - hit.xy[1], moved: false };
      draw(); setStatus('調落地位置：按住拖曳，或用方向鍵微調（Shift 一次 10；Delete 改回原本位置）', '#9fe0ff');
      return;
    }
    const pt = portalHitAt(m, c, r);
    if (pt) portalLandMode = false;   // 按在出入口本身：調的是出入口
    portalNudgeKey = pt ? pt.c + ',' + pt.r : null;
    draw();
    if (pt) portalNudgeStatus(pt); else setStatus('點一個出入口來微調', '#9aa4b2');
    return;
  } else if (brush.mode === 'portal') {
    if (!isDown) return;   // 只在按下時處理，避免拖曳一直跳視窗
    // 傳送點第二步：上一步選了「這張地圖」，這一下點的是要送到的那一格
    if (portalLinkFrom && portalLinkFrom.mapId === m.id) {
      const from = portalLinkFrom; portalLinkFrom = null;
      if (from.c === c && from.r === r) { draw(); setStatus('已取消設定傳送點', '#ffd24a'); return; }
      const there = m.portals.find(p => p.c === c && p.r === r);
      if (there && there.to !== m.id) { draw(); setStatus('那一格已經是通往別張地圖的出入口，換一格再試', '#ff8f8f'); return; }
      m.portals.push({ c: from.c, r: from.r, to: m.id, at: [c, r] });
      if (!there && !from.oneWay) m.portals.push({ c, r, to: m.id, at: [from.c, from.r] });   // 雙向：對面也自動放一個，兩邊互通
      saveMaps(); draw();
      setStatus(from.oneWay ? '已設單向傳送點：只能從這裡傳過去，那一格沒有回來的傳送點（青色圓圈＝落地位置）'
        : there ? '已設單向傳送點（對面原本就有傳送點，沒有改它）' : '已設一對傳送點：兩邊都可以按 Space 傳送到對面', '#7ee0c0');
      return;
    }
    const pi = m.portals.indexOf(portalHitAt(m, c, r));   // 微調過的出入口：點它畫出來的位置也算
    if (pi >= 0) {
      const old = m.portals[pi]; m.portals.splice(pi, 1);
      // 同地圖傳送點：對面那個如果是指回這裡的，一起拿掉（不然會留下送到空地的半邊）
      const pair = isSameMapPortal(old, m) ? m.portals.findIndex(p => isSameMapPortal(p, m) && p.c === old.at[0] && p.r === old.at[1] && p.at[0] === old.c && p.at[1] === old.r) : -1;
      if (pair >= 0) m.portals.splice(pair, 1);
      saveMaps(); draw(); setStatus(pair >= 0 ? '已移除這一對傳送點' : '已移除出入口', '#ffd24a'); return;
    }
    // 前兩個選項＝同一張地圖裡的傳送點（假的地圖項目，id 用這張地圖自己的）：雙向（捷徑）／單向（陷阱，回不來）
    const here = { id: m.id, name: '⇄ 這張地圖：雙向傳送（兩邊都能走，像捷徑）', here: true };
    const hereOneWay = { id: m.id, name: '→ 這張地圖：單向傳送（只能從這裡過去、回不來，像陷阱）', here: true, oneWay: true };
    // 頁面上的選單（js/map-picker.js）：地圖多的時候 prompt() 會把清單截斷，後面的地圖選不到
    pickMapDialog('這個出入口要通到哪一張地圖？', [here, hereOneWay, ...maps.filter(x => x.id !== m.id)]).then(to => {
      if (!to) return;
      if (to.here) {
        portalLinkFrom = { mapId: m.id, c, r, oneWay: !!to.oneWay }; draw();
        setStatus((to.oneWay ? '單向' : '雙向') + '傳送點：再點一下地圖上「要送到的那一格」（點同一格＝取消）', '#ffd479');
        return;
      }
      m.portals.push({ c, r, to: to.id });
      saveMaps(); draw();
      setStatus('已設出入口 → ' + to.name, '#7ee0c0');
    });
    return;
  } else if (brush.mode === 'erase') {
    // 由上往下擦：大圖 → 最上面有圖的那層
    const si = pointerPx ? stampIndexAtPx(m, pointerPx.x, pointerPx.y) : stampIndexAt(m, c, r);
    if (si >= 0) m.stamps.splice(si, 1);
    else for (let i = LAYERS.length - 1; i >= 0; i--) { const id = LAYERS[i].id; if (!hiddenLayers.has(id) && !isLockedLayer(id) && m.layers[id][key]) { delete m.layers[id][key]; break; } }
  }
  saveMaps(); draw();
}

// ================= 滑鼠操作 =================
function cellFromEvent(e) {
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (COLS * CELL / rect.width);   // 照地圖的格數換算（遊戲畫質打開時畫布像素比較多）
  const y = (e.clientY - rect.top) * (ROWS * CELL / rect.height);
  pointerPx = { x, y };   // 物件擺放、選取用的像素位置
  return cellAt(x, y);
}
// ---- 拉框選取 ----
// 框住的規則：物件（大圖、小圖）整個都在框裡面才算選到，只碰到邊不算（才不會一拉就把大片的牆、建築一起選走）。
// 「地板」圖層不會被框選（不然整片地板都會選起來）；隱藏或鎖定的圖層也選不到，跟用點的一樣。
function marqueeRect() {
  const d = marquee;
  return { x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) };
}
function itemsInMarquee() {
  const m = curMap(), box = marqueeRect(), picked = [];
  const inside = (x, y, w, h) => x >= box.x - 0.5 && y >= box.y - 0.5 && x + w <= box.x + box.w + 0.5 && y + h <= box.y + box.h + 0.5;
  const withFloor = !!marquee.floor;   // 按著 Alt 拉框＝連地板圖層的圖也框進來（要把整片陸橋地板一次標成 2 樓用）
  const canPick = lid => (withFloor || lid !== 'floor') && !hiddenLayers.has(lid) && !isLockedLayer(lid);
  // 小圖：照圖層由下到上
  for (const l of LAYERS) {
    if (!canPick(l.id)) continue;
    for (const key of Object.keys(m.layers[l.id] || {})) {
      if (!m.layers[l.id][key]) continue;
      const [c, r] = key.split(',').map(Number);
      if (inside(OX + c * CELL, OY + r * CELL, CELL, CELL)) picked.push({ type: 'tile', layer: l.id, key });
    }
  }
  // 大圖（物件）：用畫出來的位置（含微調）
  m.stamps.forEach((s, i) => {
    if (!canPick(s.layer || 'top')) return;
    const t = tileById(s.id) || {};
    if (inside(OX + s.c * CELL + (s.ox || 0), OY + s.r * CELL + (s.oy || 0), stampW(s, t) * CELL, stampH(s, t) * CELL)) picked.push({ type: 'stamp', index: i });
  });
  return picked;
}
function updateMarquee() {
  if (!marquee || !pointerPx) return;
  marquee.x1 = pointerPx.x; marquee.y1 = pointerPx.y;
  const box = marqueeRect();
  if (!marquee.moved && box.w < 4 && box.h < 4) return;   // 只動一點點：還當成「點一下」（點地板＝選那格地板）
  marquee.moved = true;
  const seen = new Set(marquee.base.map(selectionId));
  selections = marquee.base.slice();
  for (const sel of itemsInMarquee()) if (!seen.has(selectionId(sel))) { seen.add(selectionId(sel)); selections.push(sel); }
  selection = selections.length ? selections[selections.length - 1] : null;
  setStatus('拉框選取中：' + selections.length + ' 個物件', '#8fd3ff');
  draw();
}
function drawMarquee() {   // 在 draw() 最後畫出藍色虛線框
  if (!marquee || !marquee.moved) return;
  const b = marqueeRect();
  ctx.save();
  ctx.fillStyle = 'rgba(120,190,255,.15)'; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  ctx.restore();
}
function beginSelectionDrag(c, r) {
  if (brush.mode !== 'select' || !selections.length) { selectionDrag = null; return; }
  if (selections.some(sel => isLockedLayer(selectionLayer(sel)))) {   // 鎖定圖層上的物件不能拖
    selectionDrag = null;
    setStatus('鎖定的圖層不能搬動物件（先按 🔒 解鎖）', '#ffd24a');
    return;
  }
  const m = curMap(), items = [];
  selections.forEach(sel => {
    if (sel.type === 'stamp') {
      const s = m.stamps[sel.index]; if (!s) return;
      const t = tileById(s.id) || {};
      items.push({ type: 'stamp', index: sel.index, c: s.c, r: s.r, w: stampW(s, t), h: stampH(s, t), px: s.c * CELL + (s.ox || 0), py: s.r * CELL + (s.oy || 0) });
    } else {
      const [tc, tr] = sel.key.split(',').map(Number);
      items.push({ type: 'tile', layer: sel.layer, key: sel.key, id: m.layers[sel.layer][sel.key], c: tc, r: tr, w: 1, h: 1 });
    }
  });
  if (!items.length) { selectionDrag = null; return; }
  const minC = Math.min(...items.map(item => item.c)), minR = Math.min(...items.map(item => item.r));
  const maxC = Math.max(...items.map(item => item.c + item.w)), maxR = Math.max(...items.map(item => item.r + item.h));
  selectionDrag = { startC: c, startR: r, startPx: pointerPx ? { ...pointerPx } : null, items, layers: clone(m.layers), stamps: clone(m.stamps), minC, minR, maxC, maxR, dc: 0, dr: 0, dx: 0, dy: 0, moved: false };   // 只搬圖片；不可穿透格、可破壞格留在原地
}
function dragSelectionTo(c, r) {
  if (!selectionDrag) return;
  const d = selectionDrag, m = curMap();
  // 允許拖出地圖邊緣（純外觀），只要選取範圍還有一格留在地圖內
  const dc = Math.max(1 - d.maxC, Math.min(COLS - 1 - d.minC, c - d.startC));
  const dr = Math.max(1 - d.maxR, Math.min(ROWS - 1 - d.minR, r - d.startR));
  // 物件：滑鼠移動多少就搬多少（四分之一格對齊）；限制在跟整格同樣的範圍內
  const clampPx = (v, lo, hi) => Math.max(lo * CELL, Math.min(hi * CELL, v));
  const step = snapWhole ? CELL : SUB;   // 只貼在整格：一次搬一整格
  const dx = d.startPx && pointerPx ? clampPx(Math.round((pointerPx.x - d.startPx.x) / step) * step, 1 - d.maxC, COLS - 1 - d.minC) : dc * CELL;
  const dy = d.startPx && pointerPx ? clampPx(Math.round((pointerPx.y - d.startPx.y) / step) * step, 1 - d.maxR, ROWS - 1 - d.minR) : dr * CELL;
  if (dc === d.dc && dr === d.dr && dx === d.dx && dy === d.dy) return;
  d.dc = dc; d.dr = dr; d.dx = dx; d.dy = dy; d.moved = dc !== 0 || dr !== 0 || dx !== 0 || dy !== 0;
  m.layers = clone(d.layers); m.stamps = clone(d.stamps);
  d.items.filter(item => item.type === 'tile').forEach(item => delete m.layers[item.layer][item.key]);
  selections = d.items.map(item => {
    if (item.type === 'stamp') {
      const s = m.stamps[item.index], whole = v => snapWhole ? Math.round(v / CELL) * CELL : v;   // 原本在半格上的物件，搬動後四捨五入到整格
      const nx = whole(item.px + dx), ny = whole(item.py + dy);
      s.c = Math.floor(nx / CELL); s.r = Math.floor(ny / CELL);
      const ox = nx - s.c * CELL, oy = ny - s.r * CELL;
      if (ox) s.ox = ox; else delete s.ox;
      if (oy) s.oy = oy; else delete s.oy;
      return { type: 'stamp', index: item.index };
    }
    const key = (item.c + dc) + ',' + (item.r + dr);
    m.layers[item.layer][key] = item.id;
    return { type: 'tile', layer: item.layer, key };
  });
  selection = selections[selections.length - 1];
  setStatus('正在移動 ' + selections.length + ' 個物件（' + dc + ', ' + dr + '）', '#8fd3ff');
  draw();
}
cv.addEventListener('pointerdown', e => {
  if (brush.mode === 'tile') pickedBrushPending = false;   // 吸管吸到的圖已經放下去了，右鍵就不再取消它
  playMapClickSound(); painting = true; cv.setPointerCapture(e.pointerId); pushUndo();
  const [c, r] = cellFromEvent(e); lastPaint = c + ',' + r;
  if (brush.mode === 'solidnudge' && !e.shiftKey && beginNudgeDrag()) return;   // 按在已選中的紅格／線上：拖曳移動，不重新選
  lastSelectHit = false; forceMarquee = e.altKey;
  paintCell(c, r, true, e.shiftKey);
  if (brush.mode === 'select' && !lastSelectHit && pointerPx) {   // 按在空白的地方：開始拉框（Shift＝加到原本的選取）
    marquee = { x0: pointerPx.x, y0: pointerPx.y, x1: pointerPx.x, y1: pointerPx.y, base: e.shiftKey ? selections.slice() : [], moved: false, floor: e.altKey };
    selectionDrag = null; return;
  }
  if (!e.shiftKey) beginSelectionDrag(c, r);
});
cv.addEventListener('pointermove', e => {
  const [c, r] = cellFromEvent(e); hoverCell = inGrid(c, r) ? [c, r] : null;
  if (painting) {
    if (nudgeDrag) dragNudgeTo();
    else if (portalLandDrag) dragPortalLandTo();   // 拖曳落地記號
    else if (marquee) updateMarquee();
    else if (selectionDrag) dragSelectionTo(c, r);
    else { const key = c + ',' + r; if (key !== lastPaint) { lastPaint = key; paintCell(c, r, false); } }
  } else drawHover();   // 懸停預覽跟著四分之一格移動（沿用底圖，同一幀只畫一次）
});
cv.addEventListener('pointerup', () => {
  painting = false;
  if (nudgeDrag) { if (nudgeDrag.moved) saveMaps(); nudgeDrag = null; }   // 碰撞微調拖曳放開：存起來
  endPortalLandDrag();   // 落地記號拖曳放開：存起來
  if (selectionDrag && selectionDrag.moved) { saveMaps(); refreshSelPanel(); setStatus('已移動 ' + selections.length + ' 個物件', '#7ee0c0'); }
  selectionDrag = null;
  if (marquee) {   // 拉框放開：告訴使用者選到幾個，右邊面板跟著更新
    const was = marquee; marquee = null;
    if (was.moved) setStatus(selections.length ? '已框選 ' + selections.length + ' 個物件（可以一起拖曳、方向鍵移動、Delete 刪除、Ctrl+C 複製）' : '框裡沒有可選的物件', selections.length ? '#ffd479' : '#9aa4b2');
    refreshSelPanel(); draw();
  }
  if (undoStack.length && undoStack[undoStack.length - 1] === snapshot()) undoStack.pop();
});
cv.addEventListener('pointerleave', () => { hoverCell = null; draw(); });

// ================= 滑鼠右鍵・中鍵拖曳畫面 =================
// 右鍵：不跳出瀏覽器原本的選單（另存圖片、複製圖片…），直接「取消選取物件」；正要蓋物品時＝取消那個物品、回到「選取」。
//      （打字的欄位裡還是保留瀏覽器原本的選單，才能複製、貼上文字）
// 中鍵：按住拖曳＝上下左右移動地圖畫面（不會跳出瀏覽器的自動捲動）。
// 右鍵、中鍵都不會在地圖上畫東西或選物件。
const isTypingField = el => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
document.addEventListener('contextmenu', e => {
  if (isTypingField(e.target)) return;
  if (e.target.closest && e.target.closest('a[href]')) return;   // 連結（例如最上面那排編輯器）：保留瀏覽器的選單，才能「在新分頁中開啟連結」
  e.preventDefault();
  // 吸管吸到的圖還沒放進地圖：取消這次複製，回到「選取」
  if (pickedBrushPending && brush.mode === 'tile') {
    pickedBrushPending = false;
    brush = { mode: 'select', tile: brush.tile }; updateToolUI(); renderPalette(); draw();
    setStatus('已取消吸管複製，回到「選取」', '#9aa4b2'); return;
  }
  // 還按著 Alt、已經吸到圖：放開 Alt 後回到「選取」，不會變成畫這張圖
  if (tempTool === 'pick' && pickResult) {
    pickResult = null; savedBrush = { mode: 'select', tile: (savedBrush || brush).tile };
    setStatus('已取消吸管複製（放開 Alt 回到「選取」）', '#9aa4b2'); return;
  }
  // 選了圖、正要蓋（滑鼠上是半透明預覽）：右鍵＝不蓋了，回到「選取」
  if (brush.mode === 'tile' && brush.tile) {
    brush = { mode: 'select', tile: brush.tile }; updateToolUI(); renderPalette(); draw();
    setStatus('已取消選取的物品，回到「選取」', '#9aa4b2'); return;
  }
  if (!selections.length && !selection) return;
  clearSelection(); setStatus('已取消選取', '#9aa4b2');
});

const panWrap = document.getElementById('wrap');
let middlePan = null;   // 中鍵拖曳中：{ x, y, left, top }＝按下時的滑鼠位置和捲動位置
// 搶在地圖畫布之前攔下右鍵和中鍵（capture＝先處理），畫布就不會把它們當成畫圖
panWrap.addEventListener('pointerdown', e => {
  if (e.button === 0) return;
  e.stopPropagation();
  if (e.button !== 1) return;   // 右鍵：只開選單（上面的 contextmenu 會處理）
  e.preventDefault();
  middlePan = { x: e.clientX, y: e.clientY, left: panWrap.scrollLeft, top: panWrap.scrollTop };
  panWrap.setPointerCapture(e.pointerId);
  panWrap.classList.add('panning');
}, true);
panWrap.addEventListener('pointermove', e => {
  if (!middlePan) return;
  e.stopPropagation();
  panWrap.scrollLeft = middlePan.left - (e.clientX - middlePan.x);
  panWrap.scrollTop = middlePan.top - (e.clientY - middlePan.y);
}, true);
function endMiddlePan(e) {
  if (!middlePan) return;
  e.stopPropagation();
  middlePan = null; panWrap.classList.remove('panning');
}
panWrap.addEventListener('pointerup', endMiddlePan, true);
panWrap.addEventListener('pointercancel', endMiddlePan, true);
// 瀏覽器按中鍵會跳出「自動捲動」的圖示，這裡關掉它
panWrap.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
panWrap.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });

// ================= 圖層面板（依 LAYERS 動態產生按鈕）=================
// ・點圖層＝在這層編輯，並在下面展開這層的物件清單；再點一次收起來。點清單裡的物件＝直接選取它（按住 Shift 可以多選）。
// ・「＋ 新增圖層」加在目前圖層的上面；「✎ 改名」（或雙擊圖層）改名字；「🗑 刪除圖層」連同上面的物件一起刪（Ctrl+Z 可以復原）。
const layerBtnsEl = document.getElementById('layerBtns');
let expandedLayer = null;      // 展開物件清單的圖層
let layerListLimit = 200;      // 清單一次最多列幾個（物件很多時按「再顯示」）
let layerListFilter = '';      // 清單的名稱搜尋
// 改圖層之前：沒改過的地圖先把預設圖層抄一份存進地圖（之後就是這張地圖自己的圖層）
function customizeLayers(m) {
  if (!Array.isArray(m.layerOrder) || !m.layerOrder.length) m.layerOrder = clone(DEFAULT_LAYERS);
  return m.layerOrder;
}
// 某一層上有哪些物件：上面的大圖（最上面的排前面）＋鋪在格子上的小圖（由上往下、由左往右）
function layerContents(m, lid) {
  const items = [];
  for (let i = m.stamps.length - 1; i >= 0; i--) {
    const s = m.stamps[i];
    if ((s.layer || 'top') === lid) items.push({ type: 'stamp', index: i, id: s.id, c: s.c, r: s.r });
  }
  const cells = Object.entries(m.layers[lid] || {}).map(([key, id]) => { const [c, r] = key.split(',').map(Number); return { type: 'tile', layer: lid, key, id, c, r }; });
  cells.sort((a, b) => a.r - b.r || a.c - b.c);
  return items.concat(cells);
}
function addLayer() {
  const m = curMap();
  const name = prompt('新圖層的名稱？', '新圖層'); if (name === null) return;
  const isObject = confirm('這個圖層要放「立體物件」嗎？\n\n【確定】＝物件類：會跟角色排前後（角色走到物件後面會被擋住）。\n【取消】＝地面類：永遠畫在角色下面（地毯、裂痕、地上的痕跡…）。');
  pushUndo();
  const list = customizeLayers(m), prefix = isObject ? 'object' : 'ground';
  let n = isObject ? 5 : 4;
  while (m.layers[prefix + n] || list.some(l => l.id === prefix + n)) n++;
  const id = prefix + n, at = list.findIndex(l => l.id === activeLayer);
  list.splice(at + 1, 0, { id, name: name.trim() || '新圖層' });   // 加在目前圖層的上面
  m.layers[id] = {};
  activeLayer = id; expandedLayer = id;
  syncLayers(); renderLayers(); refreshSelPanel(); saveMaps(); draw();
  setStatus('已新增圖層「' + (name.trim() || '新圖層') + '」（' + (isObject ? '物件類：會跟角色排前後' : '地面類：在角色下面') + '）', '#7ee0c0');
}
function renameLayer(id = activeLayer) {
  const m = curMap(), cur = layersOf(m).find(l => l.id === id); if (!cur) return;
  const name = prompt('圖層的新名稱？', cur.name);
  if (name === null || !name.trim() || name.trim() === cur.name) return;
  pushUndo();
  customizeLayers(m).find(l => l.id === id).name = name.trim();
  syncLayers(); renderLayers(); refreshSelPanel(); saveMaps();
  setStatus('圖層改名為「' + name.trim() + '」', '#7ee0c0');
}
// 隱藏區圖層（layerOrder 那一層的 secret: true）：遊戲裡炸開最近的可炸開牆之前塗黑（js/breakable-walls.js 的 secretLayerAreas）
function toggleSecretLayer(id = activeLayer) {
  const m = curMap();
  pushUndo();
  const cur = customizeLayers(m).find(l => l.id === id); if (!cur) return;
  if (cur.secret) delete cur.secret; else cur.secret = true;
  syncLayers(); renderLayers(); saveMaps();
  const hasWall = (m.stamps || []).some(s => /^(tile_bg_backroom_wall02|tile_mrt_room_wallx3|tile_mrt_room_highwallx6)_(crack_)?(breakable|secret)$/.test(s.id));
  setStatus(cur.secret
    ? '「' + cur.name + '」設成隱藏區：遊戲裡平常全黑，炸開最近的可炸開牆才出現' + (hasWall ? '' : '（這張地圖還沒有可炸開的牆，記得放一面）')
    : '「' + cur.name + '」改回一般圖層', cur.secret && !hasWall ? '#ffd24a' : '#7ee0c0');
}
function deleteLayer(id = activeLayer) {
  const m = curMap(), list = layersOf(m), cur = list.find(l => l.id === id); if (!cur) return;
  if (list.length <= 1) { alert('至少要留一個圖層'); return; }
  const count = layerContents(m, id).length;
  if (!confirm('刪除圖層「' + cur.name + '」？' + (count ? '\n\n這個圖層上有 ' + count + ' 個物件，會一起刪除（可以按 Ctrl+Z 復原）。\n想保留物件的話，先選取物件、用上方的「圖層」選單搬到別層再刪。' : ''))) return;
  pushUndo();
  const order = customizeLayers(m), i = order.findIndex(l => l.id === id);
  order.splice(i, 1);
  delete m.layers[id];
  m.stamps = m.stamps.filter(s => (s.layer || 'top') !== id);
  hiddenLayers.delete(id); lockedLayers.delete(id);
  if (expandedLayer === id) expandedLayer = null;
  activeLayer = order[Math.max(0, i - 1)].id;
  selection = null; selections = [];
  syncLayers(); renderLayers(); refreshSelPanel(); saveMaps(); draw();
  setStatus('已刪除圖層「' + cur.name + '」' + (count ? '（連同 ' + count + ' 個物件）' : ''), '#ffd24a');
}
// 從物件清單選取：跟在畫面上用「👆 選取」點到一樣（之後可以拖曳、翻轉、刪除、換圖層）
// 物件清單點選：直接點＝只選這一個；Ctrl＋點＝加選／取消這一個；Shift＋點＝選取「上一次點的那個」到這一個之間的全部（清單上的順序）
let layerListAnchor = null;   // Shift 範圍選取的起點（上一次直接點或 Ctrl＋點的那一個）
const layerItemPick = item => item.type === 'stamp' ? { type: 'stamp', index: item.index } : { type: 'tile', layer: item.layer, key: item.key };
function selectFromLayerList(item, mode = {}, list = null) {
  if (hiddenLayers.has(item.layer || layerOfItem(item))) { setStatus('這個圖層被隱藏中，請先打開眼睛 👁 才能選取', '#ffd24a'); return; }
  if (isLockedLayer(item.layer || layerOfItem(item))) { setStatus('這個圖層已鎖定，請先按 🔒 解鎖才能選取', '#ffd24a'); return; }
  const picked = layerItemPick(item);
  if (brush.mode !== 'select') { brush = { mode: 'select', tile: brush.tile }; updateToolUI(); renderPalette(); }
  const from = mode.shift && list && layerListAnchor ? list.findIndex(it => selectionId(layerItemPick(it)) === layerListAnchor) : -1;
  if (from >= 0) {   // Shift：起點到這一個之間全部選起來（起點不動，可以再 Shift 點別的改範圍）
    const to = list.indexOf(item), [a, b] = from <= to ? [from, to] : [to, from];
    selections = list.slice(a, b + 1).map(layerItemPick);
    if (from > to) selections.reverse();   // 最後一個＝剛點的那一個（右邊面板顯示它）
  } else {
    if (mode.ctrl) {
      const at = selections.findIndex(s => selectionId(s) === selectionId(picked));
      if (at >= 0) selections.splice(at, 1); else selections.push(picked);
    } else selections = [picked];
    layerListAnchor = selectionId(picked);
  }
  selection = selections.length ? selections[selections.length - 1] : null;
  refreshSelPanel(); scrollToItem(item); flashLocate(item); draw();
  setStatus('已選取「' + ((tileById(item.id) || {}).name || item.id) + '」（' + item.c + ', ' + item.r + '）' + (selections.length > 1 ? '，共 ' + selections.length + ' 個' : ''), '#ffd479');
}
const layerOfItem = item => item.type === 'stamp' ? ((curMap().stamps[item.index] || {}).layer || 'top') : item.layer;
// 物件在畫布上的範圍（像素）
function itemRect(item) {
  const m = curMap();
  if (item.type === 'stamp') {
    const s = m.stamps[item.index], t = (s && tileById(s.id)) || {};
    if (!s) return null;
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0), w = stampW(s, t) * CELL, h = stampH(s, t) * CELL;
    if (stampHasTransform(s)) { const b = stampVisualBox(s, x, y, w, h); return { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }; }
    return { x, y, w, h };
  }
  return { x: OX + item.c * CELL, y: OY + item.r * CELL, w: CELL, h: CELL };
}
// 把畫面捲到選到的物件
function scrollToItem(item) {
  const rect = itemRect(item), wrap = document.getElementById('wrap'); if (!rect || !wrap) return;
  wrap.scrollTo({ left: (rect.x + rect.w / 2) * editorZoom - wrap.clientWidth / 2, top: (rect.y + rect.h / 2) * editorZoom - wrap.clientHeight / 2, behavior: 'smooth' });
}
// 選到之後在物件周圍閃一個圈，很小的物件也看得到在哪
let locateFlash = null;
function flashLocate(item) {
  const rect = itemRect(item); if (!rect) return;
  locateFlash = { ...rect, until: performance.now() + 1400 };
  const tick = () => { draw(); if (locateFlash && performance.now() < locateFlash.until) requestAnimationFrame(tick); else { locateFlash = null; draw(); } };
  requestAnimationFrame(tick);
}
function drawLocateFlash() {
  if (!locateFlash) return;
  const left = (locateFlash.until - performance.now()) / 1400; if (left <= 0) return;
  const cx = locateFlash.x + locateFlash.w / 2, cy = locateFlash.y + locateFlash.h / 2;
  const r = Math.max(locateFlash.w, locateFlash.h) / 2 + 14 + (1 - left) * 40;
  ctx.save();
  ctx.globalAlpha = Math.min(1, left * 1.5); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
// 物件清單裡這一筆是不是目前選取的
const isItemSelected = item => selections.some(s => item.type === 'stamp' ? (s.type === 'stamp' && s.index === item.index) : (s.type === 'tile' && s.layer === item.layer && s.key === item.key));
function renderLayerItems(lid) {
  const m = curMap(), box = document.createElement('div'); box.className = 'layer-objs';
  const all = layerContents(m, lid);
  const filter = document.createElement('input');
  filter.type = 'search'; filter.className = 'layer-filter'; filter.placeholder = '搜尋物件名稱…'; filter.value = layerListFilter;
  filter.addEventListener('input', () => { layerListFilter = filter.value; layerListLimit = 200; renderLayers(); const f = layerBtnsEl.querySelector('.layer-filter'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } });
  box.appendChild(filter);
  const word = layerListFilter.trim().toLowerCase();
  const list = word ? all.filter(it => String((tileById(it.id) || {}).name || it.id).toLowerCase().includes(word)) : all;
  if (!list.length) {
    const empty = document.createElement('div'); empty.className = 'layer-objs-empty';
    empty.textContent = all.length ? '沒有符合的物件' : '這個圖層還沒有物件';
    box.appendChild(empty); return box;
  }
  list.slice(0, layerListLimit).forEach(item => {
    const t = tileById(item.id) || {};
    const row = document.createElement('button'); row.type = 'button'; row.className = 'layer-obj' + (isItemSelected(item) ? ' sel' : '');
    row.title = '點一下選取（Ctrl＋點＝加選／取消；Shift＋點＝選取上一個點的到這一個之間的全部）';
    const rec = t.file ? ensureTileImg(t) : null;
    const thumb = rec && rec.loaded ? '<img src="' + t.file + '" alt="">' : '<span class="layer-obj-swatch"' + (t.color ? ' style="background:' + t.color + '"' : '') + '></span>';
    row.innerHTML = thumb + '<span class="layer-obj-name"></span><small>' + (item.type === 'stamp' ? '物件' : '格子') + '・' + item.c + ',' + item.r + '</small>';
    row.querySelector('.layer-obj-name').textContent = t.name || item.id;
    row.addEventListener('click', e => selectFromLayerList(item, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey }, list.slice(0, layerListLimit)));
    if (item.type === 'stamp') {   // 物件：拖曳排前後（清單越上面＝越前面，蓋在別人上面）
      row.draggable = true; row.dataset.stamp = item.index;
      row.title += '\n拖曳上下移動＝決定前後：越上面的越前面（重疊時蓋在下面那些上面）';
      row.addEventListener('dragstart', e => {
        // 抓的是選取中的物件：選取的物件（多選）整組一起拖；不然只拖這一個
        const picked = isItemSelected(item) ? selections.filter(q => q.type === 'stamp').map(q => q.index) : [];
        layerObjDrag = picked.length > 1 ? picked.sort((a, b) => a - b) : [item.index];
        layerBtnsEl.querySelectorAll('.layer-obj').forEach(el => { if (layerObjDrag.includes(Number(el.dataset.stamp))) el.classList.add('dragging'); }); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(item.index));
      });
      row.addEventListener('dragend', () => { layerObjDrag = null; layerBtnsEl.querySelectorAll('.layer-obj.dragging').forEach(el => el.classList.remove('dragging')); clearLayerObjMarks(); });
      row.addEventListener('dragover', e => {
        if (layerObjDrag == null || layerObjDrag.includes(item.index)) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        const r = row.getBoundingClientRect(), above = e.clientY < r.top + r.height / 2;
        clearLayerObjMarks(); row.classList.add(above ? 'drop-above' : 'drop-below');
      });
      row.addEventListener('drop', e => {
        if (layerObjDrag == null || layerObjDrag.includes(item.index)) return;
        e.preventDefault();
        const r = row.getBoundingClientRect(), above = e.clientY < r.top + r.height / 2;
        moveStampOrder(layerObjDrag, item.index, above);
      });
    }
    box.appendChild(row);
  });
  if (list.length > layerListLimit) {
    const more = document.createElement('button'); more.type = 'button'; more.className = 'btn layer-objs-more';
    more.textContent = '再顯示 200 個（還有 ' + (list.length - layerListLimit) + ' 個）';
    more.addEventListener('click', () => { layerListLimit += 200; renderLayers(); });
    box.appendChild(more);
  }
  return box;
}
// ---- 物件清單拖曳排前後 ----
// 同一個圖層裡的物件照 m.stamps 的順序畫：後面的蓋在前面的上面（清單是反過來列，最上面＝最後畫＝最前面）。
// 遊戲裡同一圖層的物件重疊時也照這個順序蓋（js/maploader.js 的 buildLayerOverdraw）。
let layerObjDrag = null;   // 正在拖的物件（m.stamps 的第幾個；多選時是好幾個）
const clearLayerObjMarks = () => layerBtnsEl.querySelectorAll('.layer-obj.drop-above, .layer-obj.drop-below').forEach(el => el.classList.remove('drop-above', 'drop-below'));
// 把 froms 這些物件（一個或多選的好幾個，彼此的前後順序不變）整組移到 to 的前面（above＝放在清單上方＝蓋在它上面）或後面
function moveStampOrder(froms, to, above) {
  const m = curMap(); froms = [].concat(froms);
  const moving = froms.map(i => m.stamps[i]).filter(Boolean), target = m.stamps[to]; if (!moving.length || !target || moving.includes(target)) return;
  pushUndo();
  m.stamps = m.stamps.filter(x => !moving.includes(x));
  const at = m.stamps.indexOf(target);
  m.stamps.splice(above ? at + 1 : at, 0, ...moving);   // 清單上方＝陣列後面（後畫＝在上面）
  // 位置變了：選取改成剛拖的這幾個（格子的選取不受影響，留著）
  selections = [...selections.filter(q => q.type !== 'stamp'), ...moving.map(x => ({ type: 'stamp', index: m.stamps.indexOf(x) }))];
  selection = selections[selections.length - 1] || null;
  layerObjDrag = null;
  syncLayers(); renderLayers(); refreshSelPanel(); saveMaps(); draw();
  const name = moving.length > 1 ? moving.length + ' 個物件' : '「' + ((tileById(moving[0].id) || {}).name || moving[0].id) + '」', other = (tileById(target.id) || {}).name || target.id;
  setStatus(name + '移到「' + other + '」的' + (above ? '前面（蓋在它上面）' : '後面（被它蓋住）'), '#8fd3ff');
}
// 畫面上的東西變了（貼圖、刪除、選取…）：物件清單晚一點再重畫（避免拖曳時一直重畫）
let layerListTimer = null;
function refreshLayerListSoon() {
  clearTimeout(layerListTimer);
  layerListTimer = setTimeout(() => { if (!document.activeElement || !document.activeElement.classList.contains('layer-filter')) renderLayers(); }, 250);
}
// ---- 圖層混合模式：整個圖層（資料夾）裡的東西先照平常疊成一張，整張再用這個混合模式蓋到下面的圖層上（重疊處不會露出破綻）----
// 存在地圖 layerOrder 那一層的 blend，遊戲也照著畫（js/maploader.js 的 drawMapLayerGroup）。
// 整層混合（資料夾當成一張圖）：這層先在另一張畫布上照平常疊好（重疊的地方不會互相混合），整張再用圖層的混合模式蓋上去（跟 Photoshop 的群組一樣）
let layerGroupCv = null;
function withLayerGroup(blend, alpha, paint) {
  const main = ctx, off = layerGroupCv || (layerGroupCv = document.createElement('canvas'));
  if (off.width !== cv.width || off.height !== cv.height) { off.width = cv.width; off.height = cv.height; }
  const g = off.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, off.width, off.height);
  g.setTransform(main.getTransform()); g.imageSmoothingEnabled = main.imageSmoothingEnabled;
  ctx = g;   // drawTile／drawStamp 畫到 ctx：先暫時換成這張畫布
  try { paint(); } finally { ctx = main; }
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalCompositeOperation = blend; main.globalAlpha = alpha; main.drawImage(off, 0, 0); main.restore();
}
function layerBlendModes() { try { return BLEND_MODES; } catch (_) { return [['', '一般']]; } }   // BLEND_MODES 定義在後面：剛載入就畫圖層清單時先只放「一般」
const layerBlendName = mode => (layerBlendModes().find(b => b[0] === (mode || '')) || [, mode])[1];
function renderLayerBlendRow() {
  const row = document.createElement('div'); row.className = 'layer-blend';
  const name = layerName(activeLayer), cur = layerBlendOf(activeLayer);
  row.title = '目前圖層「' + name + '」整層當成一張圖，用這個混合模式蓋在下面的圖層上（層裡重疊的物件不會互相混合；會存進地圖，遊戲裡也一樣）';
  const label = document.createElement('span'); label.className = 'layer-op-label'; label.textContent = '整層混合';
  const sel = document.createElement('select');
  sel.innerHTML = layerBlendModes().map(([v, n]) => '<option value="' + v + '">' + n + '</option>').join('');
  sel.value = cur;
  sel.addEventListener('change', () => setLayerBlend(activeLayer, sel.value));
  row.append(label, sel);
  return row;
}
// ---- 🏢 圖層在幾樓（存在 layerOrder 那一層的 level／top2，js/map-levels.js）：1 樓／2 樓／2 樓上層 ----
// 圖層名稱不再決定樓層（以前名稱有「2樓」就算 2 樓）；這層裡沒另外設樓層的圖都跟著這層
function renderLayerFloorRow() {
  const row = document.createElement('div'); row.className = 'layer-blend';
  const l = layersOf(curMap()).find(x => x.id === activeLayer) || {};
  row.title = '目前圖層「' + layerName(activeLayer) + '」在幾樓。2 樓：裡面的圖蓋在一樓的人上面、2 樓的人走在它上面；2 樓上層：永遠蓋在 2 樓的人上面（像屋簷）。這層裡沒另外設樓層的圖都跟著這層';
  const label = document.createElement('span'); label.className = 'layer-op-label'; label.textContent = '🏢 樓層';
  const sel = document.createElement('select');
  sel.innerHTML = '<option value="1">1 樓</option><option value="2">2 樓</option><option value="top">2 樓上層</option>';
  sel.value = l.level === 2 ? (l.top2 ? 'top' : '2') : '1';
  sel.addEventListener('change', () => setLayerFloor(activeLayer, sel.value));
  row.append(label, sel);
  return row;
}
function setLayerFloor(id, v) {
  const m = curMap();
  pushUndo();
  const cur = customizeLayers(m).find(l => l.id === id); if (!cur) return;
  if (v === '1') { delete cur.level; delete cur.top2; } else { cur.level = 2; if (v === 'top') cur.top2 = true; else delete cur.top2; }
  if (typeof levelCache !== 'undefined') levelCache = null;
  syncLayers(); renderLayers(); saveMaps(); draw();
  setStatus('「' + cur.name + '」設為' + ({ 1: '1 樓', 2: '2 樓', top: '2 樓上層' }[v]) + '的圖層（這層裡沒另外設樓層的圖都跟著這層）', '#8fc8ff');
}
function setLayerBlend(id, mode) {
  const m = curMap();
  pushUndo();
  const cur = customizeLayers(m).find(l => l.id === id); if (!cur) return;
  if (mode) cur.blend = mode; else delete cur.blend;
  syncLayers(); renderLayers(); saveMaps(); draw();
  setStatus('「' + cur.name + '」整層混合模式：' + layerBlendName(mode) + (mode ? '（整層當成一張圖混合）' : ''), '#7ee0c0');
}
function renderLayers() {
  if (!layerBtnsEl) return;
  const m = curMap();
  if (expandedLayer && !LAYERS.some(l => l.id === expandedLayer)) expandedLayer = null;
  const oldList = layerBtnsEl.querySelector('.layer-objs'), keepScroll = oldList ? oldList.scrollTop : 0;   // 重畫後清單停在原本捲到的地方
  layerBtnsEl.innerHTML = '';
  // 新增／改名／刪除
  const tools = document.createElement('div'); tools.className = 'layer-tools';
  const mk = (text, title, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = text; b.title = title; b.addEventListener('click', fn); return b; };
  tools.append(
    mk('＋ 新增圖層', '在目前圖層的上面加一個新圖層', addLayer),
    mk('✎ 改名', '改目前圖層的名字（也可以雙擊圖層）', () => renameLayer()),
    mk('🗑 刪除圖層', '刪除目前圖層（上面的物件會一起刪掉）', () => deleteLayer(), 'danger'),
    mk('🧱 隱藏區', '把目前圖層設成／取消「隱藏區」：遊戲裡這層的東西平常全黑，炸開最近的可炸開牆才出現', () => toggleSecretLayer()));
  layerBtnsEl.appendChild(tools);
  layerBtnsEl.appendChild(renderLayerOpacityRow());
  layerBtnsEl.appendChild(renderLayerBlendRow());
  if (typeof MapLevels !== 'undefined' && document.getElementById('levelCheck')) layerBtnsEl.appendChild(renderLayerFloorRow());   // 🏢 圖層在幾樓（只有地圖編輯器有 2 樓功能）
  // 顯示順序反轉：上層在最上、地板在最下（不改 LAYERS 本身的疊圖 z 順序）
  [...LAYERS].reverse().forEach(l => {
    const group = document.createElement('span'); group.className = 'layer-group';
    const count = (m.stamps || []).filter(s => (s.layer || 'top') === l.id).length + Object.keys(m.layers[l.id] || {}).length;
    const b = document.createElement('button'); b.className = 'layer' + (l.id === activeLayer ? ' sel' : ''); b.dataset.layer = l.id;
    b.innerHTML = '<span class="layer-arrow">' + (expandedLayer === l.id ? '▾' : '▸') + '</span><span class="layer-label"></span><span class="layer-count">' + count + '</span>';
    b.querySelector('.layer-label').textContent = (l.secret ? '🧱 ' : '') + l.name;
    if (layerOpacityOf(l.id) < 100) {   // 調過透明度的圖層：名字旁標出百分比，免得忘記
      const tag = document.createElement('span'); tag.className = 'layer-op-tag'; tag.textContent = layerOpacityOf(l.id) + '%';
      tag.title = '這層在編輯器裡調成半透明（遊戲裡不會變）'; b.querySelector('.layer-label').after(tag);
    }
    if (l.level === 2) {   // 2 樓的圖層：名字旁標出來（js/map-levels.js）
      const tag = document.createElement('span'); tag.className = 'layer-op-tag layer-floor-tag'; tag.textContent = l.top2 ? '2F上層' : '2F';
      tag.title = l.top2 ? '2 樓上層：永遠蓋在 2 樓的人上面（像屋簷）' : '2 樓的圖層：裡面的圖蓋在一樓的人上面、2 樓的人走在它上面'; b.querySelector('.layer-label').after(tag);
    }
    if (l.blend) {   // 整層設了混合模式：名字旁標出來
      const tag = document.createElement('span'); tag.className = 'layer-op-tag layer-blend-tag'; tag.textContent = layerBlendName(l.blend);
      tag.title = '這個圖層整層用「' + layerBlendName(l.blend) + '」混合模式'; b.querySelector('.layer-label').after(tag);
    }
    b.title = '點一下：在這層編輯並展開物件清單；雙擊：改名';
    b.addEventListener('click', () => {
      const wasActive = activeLayer === l.id;
      activeLayer = l.id;
      expandedLayer = wasActive && expandedLayer === l.id ? null : l.id;   // 再點一次同一層＝收起來
      layerListLimit = 200; layerListFilter = '';
      renderLayers(); setStatus('目前在「' + l.name + '」上編輯', '#b39ddb');
    });
    b.addEventListener('dblclick', e => { e.preventDefault(); renameLayer(l.id); });
    const lock = document.createElement('button'); lock.className = 'layer-lock'; lock.dataset.layer = l.id;
    lock.addEventListener('click', () => {
      if (lockedLayers.has(l.id)) lockedLayers.delete(l.id);
      else {
        lockedLayers.add(l.id);
        const kept = selections.filter(sel => selectionLayer(sel) !== l.id);   // 鎖住的圖層不留在選取裡
        if (kept.length !== selections.length) { selections = kept; selection = selections[selections.length - 1] || null; refreshSelPanel(); }
      }
      updateLayerUI(); draw();
      setStatus((lockedLayers.has(l.id) ? '已鎖定「' + l.name + '」：看得到，但不能貼圖／擦除／選取' : '已解鎖「' + l.name + '」'), '#ffd479');
    });
    const eye = document.createElement('button'); eye.className = 'layer-eye'; eye.dataset.layer = l.id;
    eye.addEventListener('click', () => {
      if (hiddenLayers.has(l.id)) hiddenLayers.delete(l.id); else hiddenLayers.add(l.id);
      updateLayerUI(); draw();
      setStatus((hiddenLayers.has(l.id) ? '已隱藏「' : '已顯示「') + l.name + '」', '#8fd3ff');
    });
    group.append(b, lock, eye); layerBtnsEl.appendChild(group);
    makeLayerDraggable(group, b, l);
    if (expandedLayer === l.id) layerBtnsEl.appendChild(renderLayerItems(l.id));   // 展開：這層的物件清單
  });
  const newList = layerBtnsEl.querySelector('.layer-objs'); if (newList) newList.scrollTop = keepScroll;
  updateLayerUI();
}
// ---- 圖層透明度：拉桿調「目前圖層」，只影響編輯器畫面（不存檔、遊戲不套用）----
function renderLayerOpacityRow() {
  const row = document.createElement('div'); row.className = 'layer-opacity';
  const name = layerName(activeLayer), val = layerOpacityOf(activeLayer);
  row.title = '只是蓋地圖時方便看下面的東西，不會存進地圖，遊戲裡也不會變透明';
  const label = document.createElement('span'); label.className = 'layer-op-label'; label.textContent = '透明度'; label.title = '調的是目前選中的圖層「' + name + '」';
  const slider = document.createElement('input'); slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.step = '5'; slider.value = String(val);
  const num = document.createElement('span'); num.className = 'layer-op-num'; num.textContent = val + '%';
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'btn'; reset.textContent = '全部還原';
  reset.title = '所有圖層都回到 100%（不透明）'; reset.disabled = !layerOpacity.size;
  const apply = v => { if (v >= 100) layerOpacity.delete(activeLayer); else layerOpacity.set(activeLayer, v); num.textContent = v + '%'; draw(); };
  slider.addEventListener('input', () => apply(Number(slider.value)));                 // 拉的時候即時變
  slider.addEventListener('change', () => { renderLayers(); setStatus('「' + name + '」透明度 ' + layerOpacityOf(activeLayer) + '%（只在編輯器裡，遊戲不受影響）', '#8fd3ff'); });   // 放開後更新圖層旁的百分比
  reset.addEventListener('click', () => { layerOpacity.clear(); renderLayers(); draw(); setStatus('所有圖層透明度已還原成 100%', '#8fd3ff'); });
  row.append(label, slider, num, reset);
  return row;
}
// ---- 拖曳圖層改前後：抓住圖層名稱拖到別的圖層上，放在它上面或下面（看放在那一格的上半還是下半）----
// 圖層上的物件跟著圖層走（物件記的是圖層 id，不用搬）；遊戲照 layerOrder 的順序疊圖（js/maploader.js），
// 但圖層的種類看 id：地面類（ground…）永遠在角色下面、物件類跟角色排前後、top 永遠在角色上面，拖過去也不會變
let layerDrag = null;   // 正在拖的圖層 id
function makeLayerDraggable(group, handle, l) {
  handle.draggable = true;
  handle.addEventListener('dragstart', e => {
    layerDrag = l.id; group.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', l.id); } catch (_) {}
  });
  handle.addEventListener('dragend', () => { layerDrag = null; layerBtnsEl.querySelectorAll('.layer-group').forEach(g => g.classList.remove('dragging', 'drop-above', 'drop-below')); });
  const above = e => { const r = group.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; };
  group.addEventListener('dragover', e => {
    if (!layerDrag || layerDrag === l.id) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const up = above(e); group.classList.toggle('drop-above', up); group.classList.toggle('drop-below', !up);
  });
  group.addEventListener('dragleave', e => { if (!group.contains(e.relatedTarget)) group.classList.remove('drop-above', 'drop-below'); });
  group.addEventListener('drop', e => {
    if (!layerDrag || layerDrag === l.id) return;
    e.preventDefault();
    moveLayer(layerDrag, l.id, above(e));
  });
}
// 把 id 這層搬到 target 那層的上面（up）或下面；清單上「上面」＝疊在比較上面（LAYERS 裡排在後面）
function moveLayer(id, target, up) {
  const m = curMap(); pushUndo();
  const list = customizeLayers(m), from = list.findIndex(x => x.id === id); if (from < 0) return;
  const [moved] = list.splice(from, 1);
  let at = list.findIndex(x => x.id === target); if (at < 0) { list.splice(from, 0, moved); return; }
  list.splice(up ? at + 1 : at, 0, moved);
  syncLayers(); renderLayers(); refreshSelPanel(); saveMaps(); draw();
  setStatus('「' + moved.name + '」移到「' + layerName(target) + '」的' + (up ? '上面' : '下面') + '（Ctrl+Z 可以復原）', '#b39ddb');
}
function updateLayerUI() {
  document.querySelectorAll('.layer').forEach(b => b.classList.toggle('sel', b.dataset.layer === activeLayer));
  document.querySelectorAll('.layer-lock').forEach(btn => {
    const locked = lockedLayers.has(btn.dataset.layer);
    const layer = LAYERS.find(l => l.id === btn.dataset.layer);
    btn.textContent = locked ? '🔒' : '🔓';
    btn.classList.toggle('on', locked);
    btn.setAttribute('aria-pressed', String(locked));
    const label = (locked ? '解鎖' : '鎖定') + (layer ? layer.name : '圖層');
    btn.setAttribute('aria-label', label);
    btn.title = locked ? label + '（鎖定中：看得到，但不能編輯）' : label + '（鎖定後看得到，但不能貼圖／擦除／選取）';
  });
  document.querySelectorAll('.layer-eye').forEach(eye => {
    const visible = !hiddenLayers.has(eye.dataset.layer);
    const layer = LAYERS.find(l => l.id === eye.dataset.layer);
    eye.textContent = visible ? '👁' : '◌';
    eye.classList.toggle('off', !visible);
    eye.setAttribute('aria-pressed', String(visible));
    eye.setAttribute('aria-label', (visible ? '隱藏' : '顯示') + (layer ? layer.name : '圖層'));
    eye.title = (visible ? '隱藏' : '顯示') + (layer ? layer.name : '圖層');
  });
}

// ================= 調色盤 =================
const paletteEl = document.getElementById('palette');
const PALETTE_CATEGORIES = [
  { id: 'all', name: '全部' },
  { id: 'color', name: '色塊' },
  { id: 'map', name: '地圖建材' },
  { id: 'decor', name: '裝飾物' },
  { id: 'obstacle', name: '障礙物' },
  { id: 'eoc', name: '應變中心' },
  { id: 'dorm', name: '宿舍' },
  { id: 'damaged', name: '破損建築' },
  { id: 'field', name: '野戰基地' },
  { id: 'scene', name: '場景物件' },
  { id: 'interactive', name: '互動與道具' },
  { id: 'storage', name: '收納' },
  { id: 'plant', name: '植栽' },
  { id: 'chair', name: '椅子' },
  { id: 'lamp', name: '燈' },
  { id: 'restaurant', name: '餐廳' },
  { id: 'hospital', name: '醫院病房' },
  { id: 'containment', name: '收容觀察室' },
  { id: 'mrt', name: '捷運車站' },
  { id: 'cvs', name: '便利商店' },
  { id: 'street', name: '街道' },
  { id: 'poolcore', name: '池核' },
  { id: 'hq', name: '指揮部' },
  { id: 'research', name: '研究部' },
  { id: 'training', name: '地下訓練室' },
  { id: 'memory', name: '回憶場景' },
  { id: 'halloween', name: '萬聖節' },
  { id: 'forest', name: '森林' },
  { id: 'forestblue', name: '森林（藍）' },
  { id: 'delin', name: '德林小屋' },
  { id: 'office', name: '辦公室' },
  { id: 'other', name: '其他' },
];
let activePaletteCategory = 'all';
// ---- 素材搜尋：在分類列的搜尋框打字，只顯示名稱（或檔名）含有這些字的素材；打越多字範圍越小 ----
let paletteSearch = '';
const paletteSearchInput = document.createElement('input');   // 只做一個，每次重畫素材列都放回同一個（打到一半的字不會不見）
paletteSearchInput.type = 'search'; paletteSearchInput.className = 'palette-search';
paletteSearchInput.placeholder = '🔍 搜尋素材'; paletteSearchInput.title = '輸入素材名稱或檔名裡的字（大小寫都可以）';
function applyPaletteSearch() {
  if (paletteSearchInput.value === paletteSearch) return;
  paletteSearch = paletteSearchInput.value;
  const pos = paletteSearchInput.selectionStart;
  renderPalette();
  paletteSearchInput.focus(); try { paletteSearchInput.setSelectionRange(pos, pos); } catch (_) {}
}
paletteSearchInput.addEventListener('input', e => { if (!e.isComposing) applyPaletteSearch(); });   // 注音／中文輸入選字中先不搜尋
paletteSearchInput.addEventListener('compositionend', applyPaletteSearch);
paletteSearchInput.addEventListener('keydown', e => { if (e.key === 'Escape') { paletteSearchInput.value = ''; applyPaletteSearch(); } });   // Esc＝清空搜尋
function tileMatchesSearch(t) {
  const q = paletteSearch.trim().toLowerCase(); if (!q) return true;
  return [t.name, t.id, t.file].some(v => String(v || '').toLowerCase().includes(q));
}
// 收納：箱子系列（紙箱、彈藥箱、物資箱、置物箱…）和櫃子、置物架，不管原本在哪個資料夾都放這一類（新的箱子、櫃子要放進來就加 id）
const STORAGE_TILE_IDS = new Set([
  'tile_mu4yyr9r', 'tile_mu4yzgcg', 'tile_decor_emptybox', 'tile_decor_medicalkit', 'tile_decor_waterboxes', 'tile_new_decor_box_three',
  'tile_new_decor_box_large', 'tile_new_decor_box_small_diagonal', 'tile_new_decor_box_medium', 'tile_new_decor_box_side', 'tile_mrt_cardboard_boxes', 'tile_field_ammo_crate',
  'tile_field_ammo_crate_open', 'tile_field_ammo_crate_empty', 'tile_mvma4ws7', 'tile_poolcore_ammo_crate', 'tile_mvotgy7w', 'tile_mvotwe6t',
  'tile_field_supply_box', 'tile_mvot2yuu', 'tile_mvory18h', 'tile_mvot3dds', 'tile_counseling_medical_kit', 'tile_interactive_storage_locker',
  'tile_interactive_storage_locker_open', 'tile_new_decor_cabinet_tall_metal', 'tile_new_decor_cabinet_tall', 'tile_new_decor_cabinet_low', 'tile_mu8rra80', 'tile_eoc_filing_cabinet',
  'tile_eoc_drawer_unit', 'tile_eoc_locker', 'tile_eoc_wooden_cabinet', 'tile_eoc_binder_cabinet', 'tile_eoc_sideboard', 'tile_eoc_supply_shelf',
  'tile_muu4ow6f', 'tile_muu4p4el', 'tile_muu6050n', 'tile_prop_shelf_locker_unit', 'tile_prop_shelf_locker_unit_02', 'tile_prop_tv_stand',
  'tile_prop_drawer_cabinet', 'tile_counseling_wall_cabinet_counter', 'tile_dorm_wardrobe_lab_coat', 'tile_dorm_cabinet_tall', 'tile_dorm_bedside_drawers', 'tile_mufv6z24',
  'tile_mvfqc6g7', 'tile_restaurant_storage_cabinet', 'tile_hospital_bedside_cabinet', 'tile_hospital_bedside_cabinet_back', 'tile_containment_equipment_cabinets', 'tile_containment_tall_cabinet',
  'tile_research_lab_sample_storage', 'tile_research_lab_specimen_cabinet',
  'tile_mwg0mkxu', 'tile_mwg0mkxx', 'tile_mwg0mky3', 'tile_mwg0mky6', 'tile_mwg0mkye',   // 辦公室裝飾：cozy-bookshelf-narrow、cozy-low-cabinet、office-bookshelf、office-cup-shelf、office-low-shelf
]);
// 植栽：盆栽、植物系列，不管原本在哪個資料夾都放這一類（id／檔名有 plant，或名稱有「盆栽」「植栽」「植物」；新的植物照這樣取名就會自動分進來）
const isPlantTile = t => /plant|flower/i.test(String(t.id || '') + ' ' + String(t.file || '') + ' ' + String(t.name || '')) || /盆栽|植栽|植物|花瓶|花盆/.test(String(t.name || ''));   // flower、花瓶、花盆也算植栽（不用單一個「花」字：天花板會被誤判）
// 可以坐的東西（椅子、沙發、凳子、長椅）：id、檔名或名稱有這些字就算；放在木凳上的盆栽算植栽
const isChairTile = t => /chair|stool|bench|sofa|couch|seat|pouf/i.test(String(t.id || '') + ' ' + (String(t.file || '').startsWith('data:') ? '' : String(t.file || ''))) || /椅|沙發|凳/.test(String(t.name || ''));
// 燈：名稱有「燈」，或 id／檔名是燈（只寫 light 不算，因為樓梯、海報、牆面的檔名也可能有 light，意思是淺色或月光）
const isLampTile = t => /lamp|lantern|lightbox|(search|camping[ _-]|electric[_-]|elevator[_-]|ceiling[_-]|traffic[_-])light/i.test(String(t.id || '') + ' ' + (String(t.file || '').startsWith('data:') ? '' : String(t.file || ''))) || /燈/.test(String(t.name || ''));
// 戰鬥地圖裡可以互動的道具：素材面板一律放「互動與道具」（照遊戲認這些道具的規則）
//  ・販賣機（js/shop.js）：id 或檔名有 vending
//  ・扭蛋機（data/costumes.js 的 GACHA.machineTiles）、夾娃娃機（data/claw-machine.js 的 CLAW_MACHINE.tiles）：遊戲也認「名稱有扭蛋機／夾娃娃機」的素材
//  ・置物櫃（js/storage-cabinet.js 的 STORAGE_CABINETS）、置物箱（js/storage-lockers.js）
//  ・物資箱（js/camp-supply.js 的 CAMP_SUPPLY.box、boxSkins：一般版和池核版）
//  ・彈藥箱（js/flare.js 的 AMMO_CRATE：能打開的；AMMO_REFILL：打開的、補子彈）、裝備箱（js/backpack.js 的 ARMOR_CHEST：ammo-crate02），含池核版；遊戲也照圖檔認，這裡一樣照圖檔。開過後的空箱不能互動，不算
//  （id 開頭是 tile_interactive_ 的素材照原本的規則：沒被分進植栽、椅子、燈、收納的也會放「互動與道具」）
//  遊戲新增可以互動的道具時，把素材 id 加進 INTERACTIVE_PROP_IDS（或照上面的規則取名）
const INTERACTIVE_PROP_IDS = new Set(['tile_street_capsule_toy_machines', 'tile_street_claw_machine', 'tile_prop_shelf_locker_unit_02', 'tile_interactive_storage_locker', 'tile_interactive_storage_locker_open',
  'tile_field_ammo_crate', 'tile_poolcore_ammo_crate', 'tile_field_ammo_crate_open', 'tile_mvotgy7w', 'tile_mvma4ws7', 'tile_mvotwe6t',
  'tile_field_supply_box', 'tile_mvot2yuu']);
const INTERACTIVE_PROP_FILES = /\/(ammo-crate|Poolcore_ammo-crate|ammo-crate-open(-02)?|Poolcore_ammo-crate-open|ammo-crate02|Poolcore_ammo_crate02)\.png$/i;   // 彈藥箱、裝備箱的圖檔（用「加入磚塊」重加一次同一張圖也認得）
const isInteractivePropTile = t => INTERACTIVE_PROP_IDS.has(t.id) || INTERACTIVE_PROP_FILES.test(String(t.file || '').replace(/\\/g, '/'))
  || /vending/.test(String(t.id || '')) || String(t.file || '').toLowerCase().includes('vending-machine') || /扭蛋機|夾娃娃機/.test(String(t.name || ''));
// 池核的素材不分進椅子、燈，一律留在「池核」
const isPoolcoreTile = t => { const f = String(t.file || '').replace(/\\/g, '/').toLowerCase(); return String(t.id || '').startsWith('tile_poolcore_') || f.includes('/池核/') || f.includes('/poolcore/'); };
function tileCategory(t) {
  if (String(t.id || '').startsWith('tile_forestblue_') || String(t.file || '').includes('/森林藍/')) return 'forestblue';   // 森林（藍）：images/森林藍 整個資料夾
  if (String(t.id || '').startsWith('tile_forest_') || String(t.file || '').includes('/森林/')) return 'forest';   // 森林：整個資料夾都放這一類（不管檔名）
  if (String(t.id || '').startsWith('tile_delin_') || String(t.id || '').startsWith('tile_kitchen_') || String(t.file || '').includes('/德林小屋/') || String(t.file || '').includes('/bg_kitchen_night/')) return 'delin';   // 小屋廚房（images/bg_kitchen_night）也是艾德林小屋的一部分
    // 德林小屋：整個資料夾都放這一類（椅子也不分去「椅子」）
  if (isInteractivePropTile(t)) return 'interactive';   // 戰鬥地圖裡可以互動的道具：先分走，不留在收納、街道等類別
  if (STORAGE_TILE_IDS.has(t.id)) return 'storage';
  if (isPlantTile(t)) return 'plant';
  if (isChairTile(t) && !isPoolcoreTile(t)) return 'chair';
  if (isLampTile(t) && !isPoolcoreTile(t)) return 'lamp';
  if (String(t.file || '').includes('/辦公室裝飾/')) return 'office';   // 辦公室裝飾：植栽、椅子、燈、收納分走之後，剩下的都放這一類
  const file = String(t.file || '').replace(/\\/g, '/').toLowerCase();
  if (String(t.id || '').startsWith('tile_interactive_')) return 'interactive';
  if (t.systemColor) return 'color';
  if (t.builtin || file.includes('/background/') || file.includes('/01-station-hall/')) return 'map';
  if (String(t.id || '').startsWith('tile_poolcore_') || file.includes('/池核/') || file.includes('/poolcore/')) return 'poolcore';
  if (String(t.id || '').startsWith('tile_hq_') || file.includes('/指揮部/')) return 'hq';
  if (String(t.id || '').startsWith('tile_research_lab_') || file.includes('/研究部/')) return 'research';
  if (String(t.id || '').startsWith('tile_training_') || file.includes('/地下訓練室/')) return 'training';
  if (file.includes('/回憶場景/')) return 'memory';
  if (file.includes('/萬聖節裝飾/')) return 'halloween';
  if (file.includes('/應變中心/')) return 'eoc';
  if (file.includes('/宿舍/')) return 'dorm';
  if (file.includes('/破損建築/')) return 'damaged';
  if (file.includes('/field-camp/')) return 'field';
  if (file.includes('/scene-props/')) return 'scene';
  if (String(t.id || '').startsWith('tile_restaurant_') || file.includes('/餐廳/')) return 'restaurant';
  if (String(t.id || '').startsWith('tile_hospital_') || file.includes('/醫院病房/')) return 'hospital';
  if (String(t.id || '').startsWith('tile_containment_') || file.includes('/收容觀察室/')) return 'containment';
  if (String(t.id || '').startsWith('tile_mrt_') || file.includes('/捷運車站/')) return 'mrt';
  if (String(t.id || '').startsWith('tile_cvs_') || file.includes('/convenience-store/')) return 'cvs';
  if (String(t.id || '').startsWith('tile_street_') || file.includes('/street/')) return 'street';
  if (file.includes('/item-decorate/')) return 'decor';
  if (file.includes('/item-obstacle/')) return 'obstacle';
  return 'other';
}
function renderPalette() {
  paletteEl.innerHTML = '';
  // 舊地圖仍可讀取內建佔位格，但不再提供灰牆與棕色障礙作為新素材。
  const allTiles = palette().filter(t => t.id !== 'wall' && t.id !== 'obstacle' && tileMatchesSearch(t));   // 有搜尋字時：分類數量也只算搜得到的
  const tabs = document.createElement('div'); tabs.className = 'palette-tabs';
  tabs.appendChild(paletteSearchInput);
  PALETTE_CATEGORIES.forEach(category => {
    const count = category.id === 'all' ? allTiles.length : allTiles.filter(t => tileCategory(t) === category.id).length;
    const tab = document.createElement('button');
    tab.type = 'button'; tab.className = 'palette-tab' + (activePaletteCategory === category.id ? ' sel' : '');
    tab.innerHTML = category.name + '<span class="count">' + count + '</span>';
    tab.addEventListener('click', () => { activePaletteCategory = category.id; renderPalette(); });
    tabs.appendChild(tab);
  });
  paletteEl.appendChild(tabs);

  const grid = document.createElement('div'); grid.className = 'palette-grid';
  const visibleTiles = activePaletteCategory === 'all' ? allTiles : allTiles.filter(t => tileCategory(t) === activePaletteCategory);
  visibleTiles.forEach(t => {
    const b = document.createElement('div'); b.className = 'tile' + (brush.mode === 'tile' && brush.tile === t.id ? ' sel' : '');
    b.dataset.tileId = t.id;   // 右鍵選單（以檔案總管開啟）用
    let thumb;
    const rec = t.file ? ensureTileImg(t) : null;
    if (t.file) b.classList.add('has-image');
    if (t.file && rec && rec.loaded) thumb = '<img class="thumb" src="' + t.file + '" alt="完整圖片預覽">';
    else if (t.color) thumb = '<span class="thumb swatch" style="background:' + t.color + '"></span>';
    else thumb = '<span class="thumb swatch ' + t.role + '"></span>';
    const sizeTxt = t.systemColor ? (' ' + tilePixelW(t) + '×' + tilePixelH(t) + ' px') : (isBig(t) ? (' ' + tileW(t) + '×' + tileH(t)) : '');
    const isObstacleArt = String(t.file || '').replace(/\\/g, '/').includes('/item-obstacle/');
    const typeTxt = isObstacleArt
      ? (t.id === 'tile_obstacle_camping_lights' ? '可擋路・可破壞・小範圍發光' : /-ore-/.test(String(t.file || '')) ? '可擋路・用地雷或瓦斯爐炸開' : '可擋路・可破壞')
      : (String(t.id || '').startsWith('tile_street_drink_shop_') ? '可互動・靠近按 E／Enter 購買飲料' : (t.systemColor ? '系統色塊' : (t.builtin ? roleLabel(t.role) : '圖片')));
    b.innerHTML = thumb + '<span class="tname">' + t.name + '</span><small>' + typeTxt + sizeTxt + '</small>';
    b.addEventListener('click', () => selectTile(t.id));
    if (!t.builtin) {
      const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕'; del.title = '刪除這塊磚塊';
      del.addEventListener('click', ev => { ev.stopPropagation(); deleteTile(t.id); });
      b.appendChild(del);
    }
    grid.appendChild(b);
  });
  if (!visibleTiles.length) {
    const empty = document.createElement('div'); empty.className = 'palette-empty';
    empty.textContent = paletteSearch.trim() ? '這個分類找不到含有「' + paletteSearch.trim() + '」的素材' : '這個分類目前沒有素材';
    grid.appendChild(empty);
  }
  paletteEl.appendChild(grid);
  updateFlatUI();
}

// ================= 素材圖右鍵：以檔案總管開啟 =================
// 對下方素材列的圖片按右鍵 → 「以檔案總管開啟」：打開這張圖所在的資料夾（並選好這張圖）。
// ・用「開啟編輯器.bat」打開編輯器時：真的跳出檔案總管（由 tools/editor-server.py 幫忙開）。
// ・直接雙擊 HTML 打開時：網頁不能自己開檔案總管（瀏覽器的安全限制），改成複製資料夾路徑，貼到檔案總管的網址列就好。
const tileMenu = document.createElement('div');
tileMenu.className = 'tile-ctxmenu'; tileMenu.hidden = true;
tileMenu.innerHTML = '<button type="button" data-tile-act="folder">📂 以檔案總管開啟</button>';
document.body.appendChild(tileMenu);
let tileMenuTarget = null;
const hideTileMenu = () => { tileMenu.hidden = true; tileMenuTarget = null; };
paletteEl.addEventListener('contextmenu', e => {
  const el = e.target.closest('.tile[data-tile-id]'); if (!el) return;
  e.preventDefault(); e.stopPropagation();   // 不跳出瀏覽器的選單，也不觸發「右鍵＝取消選取」
  tileMenuTarget = tileById(el.dataset.tileId);
  tileMenu.hidden = false;
  const w = tileMenu.offsetWidth, h = tileMenu.offsetHeight;
  tileMenu.style.left = Math.min(e.clientX, innerWidth - w - 4) + 'px';
  tileMenu.style.top = Math.min(e.clientY, innerHeight - h - 4) + 'px';
});
document.addEventListener('pointerdown', e => { if (!tileMenu.contains(e.target)) hideTileMenu(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTileMenu(); });
window.addEventListener('blur', hideTileMenu);
tileMenu.addEventListener('click', e => {
  if (!e.target.closest('[data-tile-act="folder"]')) return;
  const t = tileMenuTarget; hideTileMenu();
  if (t) openTileFolder(t);
});
function copyText(text) {   // 複製到剪貼簿（雙擊打開的網頁也能用）
  const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
  ta.remove(); return ok;
}
async function openTileFolder(t) {
  const file = String(t.file || '').split('?')[0];
  if (!file) { setStatus('「' + t.name + '」是系統色塊，沒有圖片檔', '#ffd24a'); return; }
  if (file.startsWith('data:')) { setStatus('「' + t.name + '」是直接上傳到編輯器的圖片（存在資料裡），沒有對應的圖片檔', '#ffd24a'); return; }
  try {   // 用「開啟編輯器.bat」打開時：請本機的小幫手打開檔案總管
    const r = await fetch('/__open-folder?path=' + encodeURIComponent(file), { cache: 'no-store' });
    if (r.ok) { setStatus('📂 已用檔案總管打開：' + file, '#7ee0c0'); return; }
  } catch (_) {}
  // 沒有小幫手：複製資料夾路徑
  const local = location.protocol === 'file:' ? decodeURIComponent(location.pathname).replace(/^\/(?=[A-Za-z]:)/, '').replace(/[^/]*$/, '') : '';
  const folder = (local + file).replace(/\/[^/]*$/, '').replace(/\//g, '\\');
  const copied = copyText(folder);
  setStatus((copied ? '已複製資料夾路徑：' : '資料夾路徑：') + folder + (local ? '' : '（在遊戲資料夾裡）') +
    '　網頁不能自己打開檔案總管；把路徑貼到檔案總管上方的網址列就好。想一鍵打開，請用遊戲資料夾裡的「開啟編輯器.bat」打開編輯器。', '#ffd24a');
}
// ---- 素材屬性列：選到自訂磚塊時出現，可改「寬×高格數」與「平貼地面」----
const tilePropsRow = document.getElementById('tilePropsRow');
const tileFlatCb = document.getElementById('tileFlat');
const tileWInput = document.getElementById('tileW');
const tileHInput = document.getElementById('tileH');
const tileWUnit = document.getElementById('tileWUnit');
const tileHUnit = document.getElementById('tileHUnit');
const tileColorLabel = document.getElementById('tileColorLabel');
const tileColorInput = document.getElementById('tileColor');
const brushTile = () => (brush.mode === 'tile' ? tileById(brush.tile) : null);
function updateFlatUI() {   // 名稱沿用；現在也負責寬高欄位
  const t = brushTile();
  if (t && !t.builtin) {
    tileFlatCb.checked = !!t.flat;
    if (typeof refreshTileAttachUI === 'function') refreshTileAttachUI(t);   // 「貼附」勾選框（js/editor-attach.js；那個檔案比這裡晚載入，開編輯器的第一下還沒有）
    updateWaterUI(t);
    updatePitUI(t);
    if (t.systemColor) {
      tileWInput.value = tilePixelW(t); tileHInput.value = tilePixelH(t);
      tileWInput.min = tileHInput.min = 20; tileWInput.max = tileHInput.max = 2000;
      tileWInput.step = tileHInput.step = 1; tileWUnit.textContent = tileHUnit.textContent = 'px';
      tileColorInput.value = t.color; tileColorLabel.classList.remove('hidden');
    } else {
      tileWInput.value = tileW(t); tileHInput.value = tileH(t);
      tileWInput.min = tileHInput.min = 1; tileWInput.max = tileHInput.max = 20;
      tileWInput.step = tileHInput.step = 1; tileWUnit.textContent = tileHUnit.textContent = '格';
      tileColorLabel.classList.add('hidden');
    }
    tilePropsRow.classList.remove('hidden');
  } else tilePropsRow.classList.add('hidden');
}
if (tileFlatCb) tileFlatCb.addEventListener('change', () => {
  const t = brushTile(); if (!t || t.builtin) return;
  if (tileFlatCb.checked) t.flat = true; else delete t.flat;
  saveTiles(); draw();
  setStatus('「' + t.name + '」' + (t.flat ? '已設為平貼地面（不遮角色）' : '已設為立體物（會遮角色）'), '#8fd3ff');
});
// ---- 水：勾「這是水」→ 角色走進這個素材的範圍會泡在水裡（遊戲裡的效果在 js/water.js）----
// 存在素材的 water：{ depth：水深（角色身高的 %）, speed：水中走路速度（%）, see：水下看得見（%） }
const WATER_EDIT_DEFAULT = { depth: 25, speed: 70, see: 45 };   // 角色是大頭比例：水深 25% 大約到腰
const WATER_EDIT_RANGE = { depth: [5, 95], speed: [10, 100], see: [0, 100] };
const tileWaterCb = document.getElementById('tileWater'), tileWaterOpts = document.getElementById('tileWaterOpts');
const tileWaterInputs = { depth: document.getElementById('tileWaterDepth'), speed: document.getElementById('tileWaterSpeed'), see: document.getElementById('tileWaterSee') };
function updateWaterUI(t) {
  if (!tileWaterCb) return;
  tileWaterCb.checked = !!t.water;
  tileWaterOpts.classList.toggle('hidden', !t.water);
  for (const [k, el] of Object.entries(tileWaterInputs)) if (el && document.activeElement !== el) el.value = t.water ? (t.water[k] ?? WATER_EDIT_DEFAULT[k]) : WATER_EDIT_DEFAULT[k];
}
if (tileWaterCb) tileWaterCb.addEventListener('change', () => {
  const t = brushTile(); if (!t || t.builtin) return;
  pushUndo();
  if (tileWaterCb.checked) t.water = { ...WATER_EDIT_DEFAULT }; else delete t.water;
  updateWaterUI(t); saveTiles(); draw();
  setStatus('「' + t.name + '」' + (t.water ? '設為水：水深 ' + t.water.depth + '%、走路速度 ' + t.water.speed + '%、水下看得見 ' + t.water.see + '%' : '不再是水'), '#8fd3ff');
});
for (const [k, el] of Object.entries(tileWaterInputs)) if (el) el.addEventListener('change', () => {
  const t = brushTile(); if (!t || t.builtin || !t.water) return;
  const [lo, hi] = WATER_EDIT_RANGE[k], v = Math.max(lo, Math.min(hi, Math.round(+el.value || WATER_EDIT_DEFAULT[k])));
  pushUndo(); t.water[k] = v; el.value = v; saveTiles();
  setStatus('「' + t.name + '」水深 ' + t.water.depth + '%、走路速度 ' + t.water.speed + '%、水下看得見 ' + t.water.see + '%', '#8fd3ff');
});
// ---- 坑洞：勾「這是坑洞」→ 角色走過這個素材中間會變慢（遊戲裡的效果在 js/pits.js）----
// 存在素材的 pit：{ ally：溫特和隊員走過去的速度（%）, enemy：怪物走過去的速度（%） }
const PIT_EDIT_DEFAULT = { ally: 20, enemy: 50 };   // 20％＝慢 80％、50％＝慢 50％
const tilePitCb = document.getElementById('tilePit'), tilePitOpts = document.getElementById('tilePitOpts');
const tilePitInputs = { ally: document.getElementById('tilePitAlly'), enemy: document.getElementById('tilePitEnemy') };
function updatePitUI(t) {
  if (!tilePitCb) return;
  tilePitCb.checked = !!t.pit;
  tilePitOpts.classList.toggle('hidden', !t.pit);
  for (const [k, el] of Object.entries(tilePitInputs)) if (el && document.activeElement !== el) el.value = t.pit ? (t.pit[k] ?? PIT_EDIT_DEFAULT[k]) : PIT_EDIT_DEFAULT[k];
}
const pitStatus = t => '「' + t.name + '」' + (t.pit ? '是坑洞：溫特／隊員速度 ' + t.pit.ally + '%、怪物速度 ' + t.pit.enemy + '%' : '不再是坑洞');
if (tilePitCb) tilePitCb.addEventListener('change', () => {
  const t = brushTile(); if (!t || t.builtin) return;
  pushUndo();
  if (tilePitCb.checked) t.pit = { ...PIT_EDIT_DEFAULT }; else delete t.pit;
  updatePitUI(t); saveTiles(); draw();
  setStatus(pitStatus(t), '#8fd3ff');
});
for (const [k, el] of Object.entries(tilePitInputs)) if (el) el.addEventListener('change', () => {
  const t = brushTile(); if (!t || t.builtin || !t.pit) return;
  const v = Math.max(5, Math.min(100, Math.round(+el.value || PIT_EDIT_DEFAULT[k])));
  pushUndo(); t.pit[k] = v; el.value = v; saveTiles();
  setStatus(pitStatus(t), '#8fd3ff');
});
function setTileSize() {
  const t = brushTile(); if (!t || t.builtin) return;
  const isColor = !!t.systemColor;
  const min = isColor ? 20 : 1, max = isColor ? 2000 : 20;
  const shownW = Math.max(min, Math.min(max, parseInt(tileWInput.value, 10) || (isColor ? tilePixelW(t) : tileW(t))));
  const shownH = Math.max(min, Math.min(max, parseInt(tileHInput.value, 10) || (isColor ? tilePixelH(t) : tileH(t))));
  const w = isColor ? shownW / CELL : shownW, h = isColor ? shownH / CELL : shownH;
  tileWInput.value = shownW; tileHInput.value = shownH;
  if (t.w === w && t.h === h) return;
  t.w = w; t.h = h;
  saveTiles(); renderPalette(); draw();
  setStatus('「' + t.name + '」尺寸改為 ' + shownW + '×' + shownH + (isColor ? ' px' : ' 格'), '#7ee0c0');
}
if (tileWInput) tileWInput.addEventListener('change', setTileSize);
if (tileHInput) tileHInput.addEventListener('change', setTileSize);
if (tileColorInput) tileColorInput.addEventListener('input', () => {
  const t = brushTile(); if (!t || !t.systemColor) return;
  t.color = tileColorInput.value; saveTiles(); renderPalette(); draw();
});
function selectTile(id) {
  pickedBrushPending = false;
  const selectedTile = tileById(id);
  if (activePaletteCategory !== 'all' && selectedTile && tileCategory(selectedTile) !== activePaletteCategory) {
    activePaletteCategory = tileCategory(selectedTile);
  }
  brush = { mode: 'tile', tile: id }; clearSelection(); updateToolUI(); renderPalette();
}
// 素材庫三邊共用：其他分類的地圖還在用的素材不能刪（不然那邊的地圖會少東西）
async function otherEditorTileUse(id) {
  const names = new Set(), uses = m => (m.stamps || []).some(s => s.id === id) || Object.values(m.layers || {}).some(layer => Object.values(layer).includes(id));
  const catalogs = [
    { path: 'data/maps.js', constName: 'BATTLE_MAPS', storage: 'tudrc_battle_maps_v1', label: '戰鬥' },
    { path: 'data/base-maps.js', constName: 'BASE_MAPS', storage: 'tudrc_base_maps_v1', label: '基地' },
    { path: 'data/story-maps.js', constName: 'STORY_MAPS', storage: 'tudrc_story_maps_v1', label: '劇情' },
  ].filter(c => c.storage !== STORAGE_MAPS);
  for (const catalog of catalogs) {
    try {
      const source = await (await fetch(catalog.path, { cache: 'no-store' })).text();
      new Function(source + ';return ' + catalog.constName + ';')().forEach(m => { if (uses(m)) names.add(catalog.label + '：' + m.name); });
    } catch (_) {}
    try {
      const draft = JSON.parse(await EditorStore.getRaw(catalog.storage) || 'null');
      if (Array.isArray(draft)) draft.forEach(m => { if (uses(m)) names.add(catalog.label + '：' + m.name); });
    } catch (_) {}
  }
  return [...names];
}
async function deleteTile(id) {
  const t = tileById(id); if (!t || t.builtin) return;
  const usedThere = await otherEditorTileUse(id);
  if (usedThere.length) { alert('「' + t.name + '」是三個編輯器共用的素材，其他分類的地圖還在用：\n' + usedThere.join('、') + '\n\n請先到對應的編輯器把它從那些地圖拿掉，才能刪除。'); return; }
  if (!confirm('刪除磚塊「' + t.name + '」？（已經貼到地圖上的會一起消失）')) return;
  pushUndo();
  customTiles = customTiles.filter(x => x.id !== id); saveTiles();
  maps.forEach(m => {
    Object.values(m.layers).forEach(layer => { for (const k in layer) if (layer[k] === id) delete layer[k]; });
    m.stamps = m.stamps.filter(s => s.id !== id);
  });
  saveMaps();
  if (brush.tile === id) selectTile('floor');
  renderPalette(); draw();
}

// 工具按鈕
function updateToolUI() {
  document.querySelectorAll('.tool').forEach(b => b.classList.toggle('sel', brush.mode === b.dataset.mode));
  const solidBtn = document.querySelector('.tool[data-mode="solid"]');   // 🧱 按鈕上標出目前的大小（1×1 就不標）
  if (solidBtn) solidBtn.textContent = solidBtn.textContent.replace(/^🧱[²³]?/u, '🧱' + ['', '', '²', '³'][solidSize]);   // 只換開頭的磚塊（劇情地圖編輯器的按鈕後面還有字）
  // 收在「⋯ 更多」裡的地圖機關工具：選到時按鈕上直接寫出目前是哪個工具（不用打開選單才知道）
  const more = document.querySelector('#mapbar .tool-more'), picked = more && more.querySelector('.tool.sel');
  document.querySelectorAll('.tool-sub').forEach(sub => sub.classList.toggle('has-sel', !!sub.querySelector('.tool.sel')));   // 子選單裡的工具被選到：子選單的按鈕也標亮
  if (more) { more.classList.toggle('has-sel', !!picked); more.querySelector('summary').textContent = picked ? '⋯ ' + picked.textContent.trim() : '⋯ 更多'; }
}
// 「⋯ 更多」選單太長：打開時照它實際的位置算最多多高，超過就在選單裡捲動（工具列換行變高時也對得上）
document.querySelectorAll('#mapbar .tool-more').forEach(more => {
  const fit = () => { const menu = more.querySelector('.tool-more-menu'); if (!more.open || !menu) return; menu.style.maxHeight = Math.max(160, innerHeight - menu.getBoundingClientRect().top - 12) + 'px'; };
  more.addEventListener('toggle', fit); window.addEventListener('resize', fit);
});
document.querySelectorAll('.tool').forEach(btn => {
  btn.addEventListener('click', () => { pickedBrushPending = false; portalLinkFrom = null; ferryFrom = null; fkLeapFrom = null; brush = { mode: btn.dataset.mode, tile: brush.tile }; if (brush.mode !== 'select') clearSelection(); updateToolUI(); renderPalette(); if (btn.dataset.mode === 'solid') openSolidSizeMenu(btn);
    // 選了要畫紅格、綠格、邊緣碰撞的筆刷，但「紅綠格」顯示關著：自動打開（不然畫上去看不到，像是畫不了）
    if (['solid', 'solidnudge', 'edge', 'spawn', 'crack'].includes(btn.dataset.mode) && !showSolid) document.getElementById('solidToggle')?.click();
  });
});
// ---- 「⋯ 更多」裡的子選單（🌲 森林機關 ＞ 這種，HTML 寫成 .tool-sub）----
// 像一般程式的選單：滑鼠移到按鈕上（或點一下）→ 旁邊展開裡面的工具；「⋯ 更多」不會收起來。選了裡面的工具＝兩層一起收起來
const toolSubTimers = new WeakMap();
function closeToolSub(sub) { clearTimeout(toolSubTimers.get(sub)); sub.classList.remove('open'); }
function closeAllToolSubs() { document.querySelectorAll('.tool-sub.open').forEach(closeToolSub); }
function openToolSub(sub) {
  clearTimeout(toolSubTimers.get(sub));
  if (sub.classList.contains('open')) return;
  closeAllToolSubs();
  if (typeof closeLevelKindMenu === 'function') closeLevelKindMenu();   // 🏢 樓層種類的子選單也收起來
  sub.classList.add('open');
  const head = sub.querySelector('.tool-sub-head'), menu = sub.querySelector('.tool-sub-menu');
  const rc = head.getBoundingClientRect(), mr = menu.getBoundingClientRect();
  let left = rc.right + 2, top = rc.top - 8;                                   // 貼在按鈕右邊，第一項跟按鈕對齊
  if (left + mr.width > window.innerWidth - 4) left = Math.max(4, rc.left - mr.width - 2);   // 右邊放不下：改到左邊
  if (top + mr.height > window.innerHeight - 4) top = Math.max(4, window.innerHeight - 4 - mr.height);   // 下面放不下：往上移
  menu.style.left = left + 'px'; menu.style.top = top + 'px';
}
const closeToolSubSoon = sub => { clearTimeout(toolSubTimers.get(sub)); toolSubTimers.set(sub, setTimeout(() => closeToolSub(sub), 300)); };   // 滑鼠移開一下下才收（斜著移到子選單途中不會不見）
document.querySelectorAll('.tool-sub').forEach(sub => {
  const head = sub.querySelector('.tool-sub-head'), menu = sub.querySelector('.tool-sub-menu');
  if (!head || !menu) return;
  head.addEventListener('mouseenter', () => openToolSub(sub));
  head.addEventListener('mouseleave', () => closeToolSubSoon(sub));
  menu.addEventListener('mouseenter', () => clearTimeout(toolSubTimers.get(sub)));
  menu.addEventListener('mouseleave', () => closeToolSubSoon(sub));
  head.addEventListener('click', e => { e.stopPropagation(); openToolSub(sub); });   // 點按鈕本身：只展開，「⋯ 更多」不收起來
});
document.querySelectorAll('.tool-more').forEach(d => d.addEventListener('toggle', () => { if (!d.open) closeAllToolSubs(); }));   // 「⋯ 更多」收起來：子選單也收
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllToolSubs(); });
// 🧱 不可穿透：按下去在按鈕下面跳出小選單，選筆刷大小 1×1／2×2／3×3（點選單外面或按 Esc 就關掉，大小照舊）
function openSolidSizeMenu(btn) {
  closeSolidSizeMenu();
  const menu = document.createElement('div'); menu.className = 'solid-size-menu'; menu.id = 'solidSizeMenu';
  [1, 2, 3].forEach(n => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (n === solidSize ? ' sel' : '');
    b.textContent = n + '×' + n;
    b.addEventListener('click', () => {
      solidSize = n; closeSolidSizeMenu(); updateToolUI(); draw();
      setStatus('不可穿透筆刷：' + n + '×' + n + (n > 1 ? '（滑鼠那格是左上角；在紅格上按下去拖＝擦掉）' : ''), '#ff8f8f');
    });
    menu.appendChild(b);
  });
  const rc = btn.getBoundingClientRect();
  menu.style.left = rc.left + 'px'; menu.style.top = (rc.bottom + 4) + 'px';
  document.body.appendChild(menu);
}
function closeSolidSizeMenu() { const old = document.getElementById('solidSizeMenu'); if (old) old.remove(); }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#solidSizeMenu, .tool[data-mode="solid"]')) closeSolidSizeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSolidSizeMenu(); });

// Alt=臨時吸管、Ctrl=臨時選取；放開還原（吸到圖則保留新筆刷）
function enterTemp(mode) {
  if (tempTool || brush.mode === mode) return;
  tempTool = mode; savedBrush = { mode: brush.mode, tile: brush.tile }; pickResult = null;
  brush = { mode: mode, tile: brush.tile };
  updateToolUI(); renderPalette();
  setStatus(mode === 'pick' ? '吸管（放開 Alt 還原）' : '選取（放開 Ctrl 還原）', '#8fd3ff');
}
function exitTemp() {
  if (!tempTool) return;
  const keepPick = tempTool === 'pick' && pickResult, picked = pickResult;   // 吸到圖：放開後用該圖進入繪製
  tempTool = null;
  if (keepPick) { brush = { mode: 'tile', tile: picked }; pickedBrushPending = true; }
  else brush = savedBrush || brush;
  savedBrush = null; pickResult = null;
  updateToolUI(); renderPalette();
}

// ================= 選取物件・改圖層 =================
function selectionId(sel) { return sel.type === 'stamp' ? 'stamp:' + sel.index : 'tile:' + sel.layer + ':' + sel.key; }
function clearSelection() { selection = null; selections = []; refreshSelPanel(); draw(); }
function selLayerId() {
  if (!selections.length) return null;
  const layers = selections.map(sel => sel.type === 'stamp' ? ((curMap().stamps[sel.index] || {}).layer || 'top') : sel.layer);
  return layers.every(id => id === layers[0]) ? layers[0] : null;
}
function selectedBaseStamp() {
  if (selections.length !== 1 || selections[0].type !== 'stamp') return null;
  const s = curMap().stamps[selections[0].index];
  const t = s && tileById(s.id);
  return s && t && t.baseHp ? { s, t } : null;
}
function selectedDepthStamp() {
  if (selections.length !== 1 || selections[0].type !== 'stamp') return null;
  const s = curMap().stamps[selections[0].index], t = s && tileById(s.id);
  if (!s || !t || t.baseHp) return null;
  return { s, t };
}
function refreshBaseCollisionPanel() {
  const panel = document.getElementById('baseCollisionPanel');
  const grid = document.getElementById('baseCollisionGrid');
  const picked = selectedBaseStamp();
  if (!picked) { panel.classList.add('hidden'); grid.innerHTML = ''; return; }
  const { s, t } = picked, w = tileW(t), h = tileH(t);
  const solid = baseSolidForStamp(s, t), blocked = new Set(solid.map(([c, r]) => c + ',' + r));
  panel.classList.remove('hidden');
  document.getElementById('baseHpInput').value = s.baseHp || t.baseHp || 2000;
  const depthInput = document.getElementById('baseDepthInput');
  depthInput.max = h;
  depthInput.value = Number.isFinite(s.baseDepth) ? s.baseDepth : (Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, h - 2));
  grid.style.gridTemplateColumns = 'repeat(' + w + ', 23px)';
  grid.innerHTML = '';
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const key = c + ',' + r, b = document.createElement('button');
    b.type = 'button'; b.className = 'base-collision-cell' + (blocked.has(key) ? ' blocked' : '');
    b.title = blocked.has(key) ? '阻擋／可受攻擊（點擊改為可走）' : '可走動（點擊改為阻擋）';
    b.addEventListener('click', () => {
      pushUndo();
      const cells = baseSolidForStamp(s, t).map(cell => cell.slice());
      const index = cells.findIndex(([dc, dr]) => dc === c && dr === r);
      if (index >= 0) cells.splice(index, 1); else cells.push([c, r]);
      s.baseSolid = cells;
      saveMaps(); draw(); refreshBaseCollisionPanel();
      setStatus(index >= 0 ? '已改為可走動格' : '已改為基地碰撞格', index >= 0 ? '#7ee0c0' : '#ff8f8f');
    });
    grid.appendChild(b);
  }
}
// ---- 門：選到一扇門時，可以設定手動門／自動門 ----
// 捷運站的封鎖入口（data/doors.js 的 MRT_EXIT_TILES）也算門：同一個下拉選單改成選「要什麼才能解封」（stamp.lockItem，遊戲在 js/mrt-locks.js）
const isMrtExitStamp = s => !!s && typeof MRT_EXIT_TILES !== 'undefined' && MRT_EXIT_TILES.includes(s.id);
function selectedDoorStamp() {
  if (typeof DOOR_TILES === 'undefined' || selections.length !== 1 || selections[0].type !== 'stamp') return null;
  const s = curMap().stamps[selections[0].index];
  return s && (DOOR_TILES[s.id] || isMrtExitStamp(s)) ? s : null;
}
function refreshDoorControl() {
  const box = document.getElementById('selDoorControl'), select = document.getElementById('selDoorMode');
  const s = selectedDoorStamp();
  box.classList.toggle('hidden', !s);
  // 「打開後門洞全黑」：只有挖空門（data/doors.js 有 cutout 的）才有
  const darkWrap = document.getElementById('selDoorDarkWrap'), darkBox = document.getElementById('selDoorDark');
  const cut = !!(s && typeof DOOR_TILES !== 'undefined' && DOOR_TILES[s.id] && DOOR_TILES[s.id].cutout);
  if (darkWrap) darkWrap.classList.toggle('hidden', !cut);
  if (darkBox && cut) darkBox.checked = !!s.openDark;
  if (!s) return;
  const mrt = isMrtExitStamp(s), kind = mrt ? 'mrt' : 'door';
  if (select.dataset.kind !== kind) {   // 一般的門和捷運入口用不同的選項：換了種類就重排
    select.dataset.kind = kind; select.innerHTML = '';
    for (const [value, label] of Object.entries(mrt ? MRT_EXIT_KEYS : DOOR_MODES)) {
      const o = document.createElement('option'); o.value = value; o.textContent = label; select.appendChild(o);
    }
  }
  if (mrt) select.value = MRT_EXIT_KEYS[s.lockItem] ? s.lockItem : 'anomaly-key';
  else select.value = typeof doorModeOf === 'function' ? doorModeOf(s) : (DOOR_MODES[s.doorMode] ? s.doorMode : 'manual');   // 回憶之門預設＝記憶之門（js/memory-door-editor.js）
  if (typeof refreshMemoryDoorFields === 'function') refreshMemoryDoorFields(s, (field, value) => {   // 記憶之門：鑰匙、劇情（js/memory-door-editor.js）
    pushUndo();
    if (value) s[field] = value; else delete s[field];
    saveMaps(); draw();
    setStatus('記憶之門已更新', '#7ee0c0');
  });
}
document.getElementById('selDoorDark')?.addEventListener('change', e => {   // 挖空門打開後門洞全黑（js/doors.js 的 drawOpenDoorsGround）
  const s = selectedDoorStamp(); if (!s) return;
  pushUndo();
  if (e.target.checked) s.openDark = true; else delete s.openDark;
  saveMaps(); draw();
  setStatus(e.target.checked ? '這扇門打開後門洞全黑' : '這扇門打開後露出地板', '#7ee0c0');
});
document.getElementById('selDoorMode').addEventListener('change', e => {
  const s = selectedDoorStamp(); if (!s) return;
  pushUndo();
  if (isMrtExitStamp(s)) {   // 捷運入口：要什麼才能解封（異質鑰匙是預設，不另外存）
    if (e.target.value !== 'anomaly-key') s.lockItem = e.target.value; else delete s.lockItem;
    saveMaps(); draw(); refreshDoorControl();
    setStatus('捷運入口：' + MRT_EXIT_KEYS[e.target.value], '#7ee0c0');
    return;
  }
  if (typeof setDoorModeOn === 'function') setDoorModeOn(s, e.target.value);   // 跟素材預設一樣就不另外存（一般的門＝自由開關、回憶之門＝記憶之門）
  else if (e.target.value !== 'manual') s.doorMode = e.target.value; else delete s.doorMode;
  saveMaps(); draw(); refreshDoorControl();
  setStatus('已設為「' + DOOR_MODES[e.target.value] + '」', '#7ee0c0');
});
// ---- 混合模式、不透明度、發光：選一個物件時設定（存在這個 stamp 上，素材本身不動；遊戲的畫法見 js/maploader.js）----
// 小圖（格子）設了之後會變成大圖（stamp），位置、圖片都不變
const BLEND_MODES = [['', '一般'], ['overlay', '覆蓋'], ['multiply', '色彩增值'], ['soft-light', '柔光'], ['screen', '濾色'],
  ['lighter', '相加（發光）'], ['color-dodge', '加亮顏色'], ['hard-light', '實光'], ['lighten', '變亮'], ['darken', '變暗'], ['color-burn', '加深顏色'],
  ['difference', '差異化'], ['hue', '色相'], ['saturation', '飽和度'], ['color', '顏色'], ['luminosity', '明度']];
function selectedBlendTarget() {   // 只選一個物件時：{ s（大圖）或 sel（小圖）, id }
  if (selections.length !== 1) return null;
  const sel = selections[0], m = curMap();
  const s = sel.type === 'stamp' ? m.stamps[sel.index] : null, id = s ? s.id : m.layers[sel.layer]?.[sel.key];
  return id ? { sel, s, id } : null;
}
// ---- 會不會動的開關：K56 的機車／腳踏車（js/street-vehicles.js）、手扶梯（js/escalators.js）。關掉＝stamp.still，就只是一張圖 ----
// 可以一次選好幾台一起切換；選到其他物件不受影響
const STILL_VEHICLE_IDS = new Set(['tile_street_scooter_delivery_green', 'tile_street_scooter_delivery_pink', 'tile_street_ubike']);
const STILL_VEHICLE_MAP = 'map_mvvdbiyx';   // K56 區-地下街的車預設會動（STREET_VEHICLES.maps，取消＝stamp.still）；其他地圖預設不動，勾了才動（stamp.rush）
const vehicleDefaultRush = m => m && m.id === STILL_VEHICLE_MAP;
const stampMoves = (m, s) => STILL_VEHICLE_IDS.has(s.id) && !vehicleDefaultRush(m) ? !!s.rush : !s.still;   // 這個物件現在「會動」嗎
const isSideEscalator = id => id === 'tile_mrt_escalator_side';   // 側面（斜的）手扶梯：多一個「往上／往下」可以選（stamp.escDown）
const isFrontEscalator = id => /^tile_mrt_escalator_front/.test(id);   // 正面（直的）手扶梯：多一個「陷阱手扶梯」可以勾（stamp.escTrap）
const isStillEscalator = id => /^tile_mrt_escalator_front/.test(id) || isSideEscalator(id);
function selectedStillTargets() {
  const m = curMap();
  return selections.filter(sel => sel.type === 'stamp').map(sel => m.stamps[sel.index])
    .filter(s => s && (isStillEscalator(s.id) || STILL_VEHICLE_IDS.has(s.id)));
}
function refreshStillControl() {
  let box = document.getElementById('stillControl');
  if (!box) {
    box = document.createElement('div'); box.id = 'stillControl'; box.className = 'blend-control';
    box.innerHTML = '<label><input type="checkbox" id="stillToggle"> <span id="stillToggleText"></span></label>'
      + '<label id="escDownLabel" title="側面的手扶梯：沒勾＝把人往上帶，勾了＝往下帶。要先勾「手扶梯會動」才有差"><input type="checkbox" id="escDownToggle"> 手扶梯往下（沒勾＝往上）</label>'
      + '<label id="escTrapLabel" title="正面的手扶梯：溫特或隊員搭往上那條快到頂時，手扶梯突然卡住、高速往下衝，把人全部送回最下面（js/escalators.js 的 ESCALATOR.trap）。要先勾「手扶梯會動」"><input type="checkbox" id="escTrapToggle"> 陷阱手扶梯（快到頂突然往下衝）</label>';
    document.getElementById('selControls').appendChild(box);
    document.getElementById('escDownToggle').addEventListener('change', e => {
      if (dropLockedSelections('切換手扶梯方向')) return;
      const list = selectedStillTargets().filter(s => isSideEscalator(s.id)); if (!list.length) return;
      pushUndo();
      for (const s of list) { if (e.target.checked) s.escDown = true; else delete s.escDown; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 座手扶梯已設為' + (e.target.checked ? '往下' : '往上'), '#7ee0c0');
    });
    document.getElementById('escTrapToggle').addEventListener('change', e => {
      if (dropLockedSelections('切換陷阱手扶梯')) return;
      const list = selectedStillTargets().filter(s => isFrontEscalator(s.id)); if (!list.length) return;
      pushUndo();
      for (const s of list) { if (e.target.checked) s.escTrap = true; else delete s.escTrap; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 座手扶梯已設為' + (e.target.checked ? '陷阱手扶梯（快到頂會往下衝）' : '一般手扶梯'), '#7ee0c0');
    });
    document.getElementById('stillToggle').addEventListener('change', e => {
      if (dropLockedSelections('切換會不會動')) return;
      const list = selectedStillTargets(); if (!list.length) return;
      pushUndo();
      const m = curMap();
      for (const s of list) {
        if (STILL_VEHICLE_IDS.has(s.id) && !vehicleDefaultRush(m)) { if (e.target.checked) s.rush = true; else delete s.rush; delete s.still; }
        else { if (e.target.checked) delete s.still; else s.still = true; }
      }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 個物件已設為' + (e.target.checked ? '會動' : '不會動'), '#7ee0c0');
    });
  }
  const list = selectedStillTargets(); box.classList.toggle('hidden', !list.length);
  if (!list.length) return;
  const toggle = document.getElementById('stillToggle'), m = curMap(), off = list.filter(s => !stampMoves(m, s)).length;
  toggle.checked = off === 0; toggle.indeterminate = off > 0 && off < list.length;
  const sides = list.filter(s => isSideEscalator(s.id)), downToggle = document.getElementById('escDownToggle'), downN = sides.filter(s => s.escDown).length;
  document.getElementById('escDownLabel').classList.toggle('hidden', !sides.length);
  const fronts = list.filter(s => isFrontEscalator(s.id)), trapToggle = document.getElementById('escTrapToggle'), trapN = fronts.filter(s => s.escTrap).length;
  document.getElementById('escTrapLabel').classList.toggle('hidden', !fronts.length);
  trapToggle.checked = fronts.length > 0 && trapN === fronts.length; trapToggle.indeterminate = trapN > 0 && trapN < fronts.length;
  downToggle.checked = sides.length > 0 && downN === sides.length; downToggle.indeterminate = downN > 0 && downN < sides.length;
  document.getElementById('stillToggleText').textContent = list.every(s => isStillEscalator(s.id)) ? '手扶梯會動' : list.some(s => isStillEscalator(s.id)) ? '會動' : '會暴衝撞人';
}
// ---- 捷運車廂：停靠時兩側車門都開（stamp.bothDoors），沒勾＝只開靠月台那側（js/mrt-train.js）----
// 同一排的車廂算同一班車，其中一節勾了整班都兩側開；可以一次選好幾節一起切換
// 車頭 → 後面自動接的中段車廂（紅色車頭接紅色車廂）
const MRT_HEAD_MIDDLE = { tile_mrt_train_car_head: 'tile_mrt_train_car_middle', tile_mrt_train_car_head_red: 'tile_mrt_train_car_middle_red', tile_mrt_train_car_head_purple: 'tile_mrt_train_car_middle_purple' };
const MRT_TRAIN_CAR_IDS = new Set(['tile_mrt_train_car_head', 'tile_mrt_train_car_middle', 'tile_mrt_train_car_head_red', 'tile_mrt_train_car_middle_red', 'tile_mrt_train_car_head_purple', 'tile_mrt_train_car_middle_purple']);   // _red：O666 的紅色列車；_purple：紫黑色列車
function selectedMrtCars() {
  const m = curMap();
  return selections.filter(sel => sel.type === 'stamp').map(sel => m.stamps[sel.index]).filter(s => s && MRT_TRAIN_CAR_IDS.has(s.id));
}
// ---- 選物件時的「🏢 樓層」選單：這張圖在幾樓（存在 stamp.level，規則在 js/map-levels.js，遊戲照這個畫、照這個擋路）----
// 跟著圖層＝沒寫 level，照所在圖層的「🏢 樓層」；跨樓層＝從一樓立到二樓的柱子、牆（上下兩半各算一層）
function refreshDeck2Control() {
  let box = document.getElementById('deck2Control');
  if (!box) {
    box = document.createElement('div'); box.id = 'deck2Control'; box.className = 'blend-control';
    box.innerHTML = '<label title="這張圖在幾樓。2 樓的圖蓋在一樓的人上面、2 樓的人走在它上面；跨樓層＝從一樓立到二樓的柱子、牆，下半段算 1 樓、上半段算 2 樓。2 樓能不能走要另外用「🏢 樓層種類」畫格子">🏢 樓層 '
      + '<select id="levelStampSel"><option value="auto">跟著圖層</option><option value="1">1 樓</option><option value="2">2 樓</option><option value="span">跨樓層</option></select></label>';
    document.getElementById('selControls').appendChild(box);
    document.getElementById('levelStampSel').addEventListener('change', e => {
      if (dropLockedSelections('切換樓層')) return;
      const m = curMap(), list = selections.filter(sel => sel.type === 'stamp').map(sel => m.stamps[sel.index]).filter(Boolean); if (!list.length) return;
      pushUndo();
      const v = e.target.value;
      for (const s of list) {
        if (v === 'auto') delete s.level;   // 跟著圖層：不寫 level
        else s.level = v === 'span' ? 'span' : Number(v);   // 1 樓、2 樓、跨樓層
      }
      if (typeof levelCache !== 'undefined') levelCache = null;
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 個物件的樓層設為「' + e.target.options[e.target.selectedIndex].text + '」', '#7ee0c0');
    });
  }
  const m = curMap(), list = selections.filter(sel => sel.type === 'stamp').map(sel => m.stamps[sel.index]).filter(Boolean);
  box.classList.toggle('hidden', !list.length || typeof MapLevels === 'undefined');
  if (!list.length || typeof MapLevels === 'undefined') return;
  const sel = document.getElementById('levelStampSel');
  const vals = new Set(list.map(s => s.level == null ? 'auto' : String(s.level)));
  sel.value = vals.size === 1 ? [...vals][0] : 'auto';
  // 自動的：在選項上寫出目前推算成幾樓
  const auto = list.filter(s => s.level == null);
  const guess = auto.length ? new Set(auto.map(s => String(MapLevels.stampLevel(s, m, tileById)))) : null;
  sel.options[0].textContent = guess && guess.size === 1 ? '跟著圖層（' + ({ 1: '1 樓', 2: '2 樓', span: '跨樓層' }[[...guess][0]]) + '）' : '跟著圖層';
  sel.title = vals.size > 1 ? '選了好幾個，樓層不一樣' : '';
}
function refreshMrtDoorsControl() {
  let box = document.getElementById('mrtDoorsControl');
  if (!box) {
    box = document.createElement('div'); box.id = 'mrtDoorsControl'; box.className = 'blend-control';
    box.innerHTML = '<label title="沒勾：只開靠月台這側（外側）的車門；勾了：對面的車門也一起開。同一排的車廂算同一班車"><input type="checkbox" id="mrtDoorsToggle"> 兩側車門都開</label>' +
      '<label title="勾了：這班車每次到站有機率載怪物，門開好怪物就下車（機率、幾隻在物件編輯器「🚇 捷運列車」調；怪物種類照這張地圖的怪物比例）"><input type="checkbox" id="mrtMonstersToggle" data-flag="mrtMonsters"> 會載怪物</label>' +
      '<label title="勾了：這班車一直停在月台不會開走，發電機全部打開後門一直開著，變成可以穿過去的通道"><input type="checkbox" id="mrtFixedToggle" data-flag="mrtFixed"> 停著不動（通道）</label>' +
      '<label id="mrtCarsBox" title="遊戲裡自動在車頭後面接上中段車廂（地圖放不下也沒關係，軌道外的部分不會畫）">車頭後面接 <input type="number" id="mrtCarsInput" min="0" max="9" step="1" style="width:46px"> 節車廂</label>' +
      '<label title="勾了：遊戲裡完全不當列車（不會動、不擋路、不能上車、不算軌道上的車），只照原樣畫成一張圖。車門預設開著，下面可以指定哪幾節關門"><input type="checkbox" id="mrtStaticToggle" data-flag="mrtStatic"> 只是圖片（不當列車）</label>' +
      '<label id="mrtClosedBox" title="只是圖片的列車：哪幾節車廂兩側的門都畫成關著的。1＝車頭那節，往後 2、3…；好幾節用逗號分開，例如 2,3；空白＝全部開著">兩側關門的車廂：第 <input type="text" id="mrtClosedInput" data-field="staticClosed" style="width:54px" placeholder="例如 2"> 節</label>' +
      '<label id="mrtFarClosedBox" title="只是圖片的列車：哪幾節車廂只關後方（對面那側）的門，前方（靠月台這側）照樣開著。1＝車頭那節；好幾節用逗號分開">只關後方門的車廂：第 <input type="text" id="mrtFarClosedInput" data-field="staticFarClosed" style="width:54px" placeholder="例如 2"> 節</label>';
    document.getElementById('selControls').appendChild(box);
    document.getElementById('mrtCarsInput').addEventListener('change', e => {
      if (dropLockedSelections('改車廂節數')) return;
      const heads = selectedMrtCars().filter(s => MRT_HEAD_MIDDLE[s.id]); if (!heads.length) return;
      const n = Math.max(0, Math.min(9, Math.floor(+e.target.value || 0)));
      pushUndo();
      for (const s of heads) { if (n) s.cars = n; else delete s.cars; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus('車頭後面接 ' + n + ' 節車廂', '#7ee0c0');
    });
    // 會載怪物、停著不動（通道）：勾在車廂上（stamp.mrtMonsters／stamp.mrtFixed），同一排的車廂算同一班車
    // 只是圖片（不當列車）：stamp.mrtStatic（js/mrt-train.js 的 mrtMakeStaticTrain）
    for (const id of ['mrtMonstersToggle', 'mrtFixedToggle', 'mrtStaticToggle']) document.getElementById(id).addEventListener('change', e => {
      if (dropLockedSelections('切換列車設定')) return;
      const list = selectedMrtCars(); if (!list.length) return;
      const flag = e.target.dataset.flag, label = { mrtMonsters: '會載怪物', mrtFixed: '停著不動（通道）', mrtStatic: '只是圖片（不當列車）' }[flag];
      pushUndo();
      for (const s of list) { if (e.target.checked) s[flag] = true; else delete s[flag]; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 節車廂' + (e.target.checked ? '設為' : '取消') + '「' + label + '」', '#7ee0c0');
    });
    // 關門的車廂（只是圖片的列車）：stamp.staticClosed＝兩側都關、stamp.staticFarClosed＝只關後方門，[第幾節…]，1＝車頭那節
    for (const id of ['mrtClosedInput', 'mrtFarClosedInput']) document.getElementById(id).addEventListener('change', e => {
      if (dropLockedSelections('改關門的車廂')) return;
      const list = selectedMrtCars(); if (!list.length) return;
      const field = e.target.dataset.field, what = field === 'staticClosed' ? '兩側的門' : '後方的門';
      const nums = [...new Set(String(e.target.value).split(/[^0-9]+/).map(Number).filter(n => n >= 1 && n <= 10))].sort((a, b) => a - b);
      pushUndo();
      for (const s of list) { if (nums.length) s[field] = nums; else delete s[field]; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(nums.length ? '第 ' + nums.join('、') + ' 節車廂' + what + '畫成關著的' : '沒有車廂' + what + '關著', '#7ee0c0');
    });
    document.getElementById('mrtDoorsToggle').addEventListener('change', e => {
      if (dropLockedSelections('切換車門')) return;
      const list = selectedMrtCars(); if (!list.length) return;
      pushUndo();
      for (const s of list) { if (e.target.checked) s.bothDoors = true; else delete s.bothDoors; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus(list.length + ' 節車廂已設為' + (e.target.checked ? '兩側車門都開' : '只開月台這側'), '#7ee0c0');
    });
  }
  const list = selectedMrtCars(); box.classList.toggle('hidden', !list.length);
  if (!list.length) return;
  const toggle = document.getElementById('mrtDoorsToggle'), on = list.filter(s => s.bothDoors).length;
  toggle.checked = on === list.length; toggle.indeterminate = on > 0 && on < list.length;
  for (const id of ['mrtMonstersToggle', 'mrtFixedToggle', 'mrtStaticToggle']) {
    const el = document.getElementById(id), n = list.filter(s => s[el.dataset.flag]).length;
    el.checked = n === list.length; el.indeterminate = n > 0 && n < list.length;
  }
  const statics = list.filter(s => s.mrtStatic);
  for (const id of ['mrtClosedInput', 'mrtFarClosedInput']) {
    const el = document.getElementById(id);
    el.parentElement.classList.toggle('hidden', !statics.length);
    if (statics.length && document.activeElement !== el) el.value = (statics[0][el.dataset.field] || []).join(',');
  }
  const heads = list.filter(s => MRT_HEAD_MIDDLE[s.id]);
  document.getElementById('mrtCarsBox').classList.toggle('hidden', !heads.length);
  if (heads.length) document.getElementById('mrtCarsInput').value = heads[0].cars || 0;
}
function refreshBlendControl() {
  let box = document.getElementById('blendControl');
  if (!box) {
    box = document.createElement('div'); box.id = 'blendControl'; box.className = 'blend-control';
    box.innerHTML = '<label title="混合模式">混合 <select id="blendMode">' + BLEND_MODES.map(([v, n]) => '<option value="' + v + '">' + n + '</option>').join('') + '</select></label>' +
      '<label title="不透明度">不透明 <input type="number" id="blendAlpha" min="0" max="100" step="5" style="width:46px"> %</label>' +
      '<label title="黑幕畫完才畫這個物件（暗處也看得到），並且當成光源照亮周圍（光會被牆擋住）"><input type="checkbox" id="blendGlow"> 發光</label>' +   // 字短一點，混合模式這塊才擠得進選取列同一排（說明在 title）
      '<label id="blendGlowRBox" title="照亮半徑（px）">半徑 <input type="number" id="blendGlowR" min="20" max="800" step="10" style="width:50px"></label>';
    document.getElementById('selControls').appendChild(box);
    const apply = () => {
      const picked = selectedBlendTarget(); if (!picked) return;
      if (dropLockedSelections('設定混合模式')) return;
      pushUndo(); let s = picked.s;
      if (!s) {   // 小圖：變成大圖才能存設定（位置不變）
        const [c, r] = picked.sel.key.split(',').map(Number);
        s = { id: picked.id, c, r, layer: picked.sel.layer };
        delete curMap().layers[picked.sel.layer][picked.sel.key]; curMap().stamps.push(s);
        selections = [{ type: 'stamp', index: curMap().stamps.length - 1 }]; selection = selections[0];
      }
      const mode = document.getElementById('blendMode').value, a = Math.round(Number(document.getElementById('blendAlpha').value));
      if (mode) s.blend = mode; else delete s.blend;
      if (Number.isFinite(a) && a >= 0 && a < 100) s.alpha = a; else delete s.alpha;
      if (document.getElementById('blendGlow').checked) {
        s.glow = true; const gr = Math.round(Number(document.getElementById('blendGlowR').value));
        if (Number.isFinite(gr) && gr > 0 && gr !== 160) s.glowR = gr; else delete s.glowR;
      } else { delete s.glow; delete s.glowR; }
      saveMaps(); draw(); refreshSelPanel();
      setStatus('已設定：' + (BLEND_MODES.find(b => b[0] === (s.blend || '')) || [, '一般'])[1] + '、不透明度 ' + (s.alpha ?? 100) + '%' + (s.glow ? '、發光（半徑 ' + (s.glowR || 160) + 'px）' : ''), '#7ee0c0');
    };
    box.querySelectorAll('select, input').forEach(el => el.addEventListener('change', apply));
  }
  const picked = selectedBlendTarget(); box.classList.toggle('hidden', !picked);
  if (!picked) return;
  const s = picked.s || {};
  document.getElementById('blendMode').value = s.blend || '';
  document.getElementById('blendAlpha').value = Number.isFinite(s.alpha) ? s.alpha : 100;
  document.getElementById('blendGlow').checked = !!s.glow;
  document.getElementById('blendGlowR').value = s.glowR > 0 ? s.glowR : 160;
  document.getElementById('blendGlowRBox').classList.toggle('hidden', !s.glow);
}
// 置物櫃內容跟著擺放的物件保存，避免同素材的所有櫃子共用獎勵。
function selectedLocker() {
  if (selections.length !== 1) return null;
  const sel = selections[0], m = curMap();
  const s = sel.type === 'stamp' ? m.stamps[sel.index] : null;
  const id = s ? s.id : m.layers[sel.layer]?.[sel.key];
  const t = tileById(id);
  if (!t) return null;
  // 照圖檔也認得（用「加入磚塊」再加一次同一張圖會變成新的素材 id）；要跟遊戲的 js/flare.js 的 AMMO_CRATE 一致
  if (id === 'tile_field_ammo_crate' || id === 'tile_poolcore_ammo_crate' || /(^|\/)(Poolcore_ammo-crate|ammo-crate)\.png$/.test(String(t.file || '').replace(/\\/g, '/'))) return { sel, s, id, ammo: true };   // 彈藥箱：不用鑰匙、只能開一次（js/flare.js）；營地的補彈藥箱（打開的）只補彈藥，不能放東西
  if (!(id === 'tile_interactive_storage_locker' || /storage-locker-closed\.png$/.test(String(t.file || '')) || /置物[箱櫃].*關|置物[箱櫃]（上鎖）/.test(t.name || ''))) return null;
  return { sel, s, id };
}
const isStoryLootItem = value => { const [kind, id] = String(value).split(':');
  if (kind !== 'item') return false;
  return id === 'anomaly-key' || /-shard$/.test(id) || (typeof MEMORY_KEYS !== 'undefined' && MEMORY_KEYS.some(k => k.key === id))
    || (typeof SUPPLIES !== 'undefined' && SUPPLIES.some(s => s.id === id && (s.kind === 'snack' || s.kind === 'drink'))); };   // 零食、飲料
function refreshLockerControl() {
  let box = document.getElementById('lockerLootControl');
  if (!box) {
    box = document.createElement('label'); box.id = 'lockerLootControl';
    const title = document.createElement('span'); title.id = 'lockerLootTitle'; box.append(title);
    const select = document.createElement('select'); select.id = 'lockerLootItem';
    const add = (value, name, parent = select) => { const o = document.createElement('option'); o.value = value; o.textContent = name; parent.appendChild(o); };
    add('random', '隨機掉落（原設定）'); add('empty', '空櫃');
    const groups = [
      ['補給', 'item', typeof SUPPLIES === 'undefined' ? [] : SUPPLIES],
      ['素材與重要物品', 'item', typeof ITEMS === 'undefined' ? [] : ITEMS],
      // 1 組子彈（BULLET_SET 發，data/equipment.js）；一般子彈無限，不放
      ['子彈（1 組）', 'bullet', typeof BULLETS === 'undefined' ? [] : Object.entries(BULLETS).filter(([id, b]) => id !== 'pistol' && !b.removed).map(([id, b]) => ({ id, name: b.icon + ' ' + b.name + ' ×' + b.max }))],
    ];
    groups.forEach(([label, kind, entries]) => { const g = document.createElement('optgroup'); g.label = label; entries.forEach(t => add(kind + ':' + t.id, t.name, g)); select.appendChild(g); });
    // 劇情道具（回憶碎片、回憶鑰匙、異質鑰匙）、零食、飲料不放進櫃子、箱子（裝備、武器整組不列）：選單裡藏起來；以前設好的還是會顯示（下面 refresh 時打開）
    [...select.options].forEach(o => { if (isStoryLootItem(o.value)) { o.hidden = true; o.dataset.story = '1'; } });
    const qty = document.createElement('input'); qty.id = 'lockerLootQty'; qty.type = 'number'; qty.min = '1'; qty.max = '999'; qty.step = '1'; qty.style.width = '60px'; qty.setAttribute('aria-label', '置物櫃物品數量');
    box.append(select, ' 數量 ', qty); document.getElementById('selControls').appendChild(box);
    const change = () => {
      const picked = selectedLocker(); if (!picked) return;
      if (dropLockedSelections('設定置物櫃內容')) return;
      pushUndo(); let s = picked.s;
      if (!s) {
        const [c, r] = picked.sel.key.split(',').map(Number);
        s = { id: picked.id, c, r, layer: picked.sel.layer };
        delete curMap().layers[picked.sel.layer][picked.sel.key]; curMap().stamps.push(s);
        selections = [{ type: 'stamp', index: curMap().stamps.length - 1 }]; selection = selections[0];
      }
      const [kind, id] = select.value.split(':');
      if (kind === 'random') delete s.lockerLoot;
      else s.lockerLoot = { kind, ...(id ? { id } : {}), qty: kind === 'item' ? Math.max(1, Math.min(999, Math.floor(Number(qty.value) || 1))) : 1 };
      saveMaps(); refreshSelPanel(); draw(); setStatus('已設定這個' + (picked.ammo ? '彈藥箱' : '置物櫃') + '的內容', '#7ee0c0');
    };
    select.addEventListener('change', change); qty.addEventListener('change', change);
  }
  const picked = selectedLocker(); box.classList.toggle('hidden', !picked);
  if (!picked) return;
  const loot = picked.s?.lockerLoot;
  const select = document.getElementById('lockerLootItem'), qty = document.getElementById('lockerLootQty');
  // 彈藥箱、置物櫃一樣：沒指定內容＝隨機掉落（彈藥箱的特殊子彈機率比較高），「空箱／空櫃」＝什麼都沒有
  document.getElementById('lockerLootTitle').textContent = picked.ammo ? '彈藥箱內容：' : '置物櫃內容：';
  select.options[0].textContent = picked.ammo ? '隨機掉落（原設定，子彈比較多）' : '隨機掉落（原設定）';
  select.options[1].textContent = picked.ammo ? '空箱' : '空櫃';
  select.value = loot ? loot.kind === 'empty' ? 'empty' : loot.kind + ':' + (loot.id === 'medkit' ? 'firstaid' : loot.id) : 'random';   // 以前設成醫療包的：11-29 合併後顯示成急救包（遊戲裡也是給急救包）
  select.querySelectorAll('option[data-story]').forEach(o => { o.hidden = o.value !== select.value; });   // 劇情道具、零食、飲料：只有本來就設成它的櫃子看得到
  qty.value = loot?.qty || 1; qty.disabled = !select.value.startsWith('item:');
}
// 電源開關、電源控制的電燈：設定電路編號（1～5），同編號的開關只控制同編號的燈（js/powered-lights.js）
function isCircuitTile(t) { return !!t && (/power-switch-(on|off)\.png$/.test(String(t.file || '').replace(/\\/g, '/')) || /^tile_interactive_power_switch/.test(t.id)
  || /electric-light-02\.png$/.test(String(t.file || '').replace(/\\/g, '/')) || t.id === 'tile_interactive_electric_light_02'
  || /\/Poolcore_LED\.png$/i.test(String(t.file || '').replace(/\\/g, '/'))   // 池核的 LED 燈條
  || t.poweredLight === true); }   // data/tiles.js 標了 "poweredLight": true 的素材（例如藍光的電源控制燈）也算
function selectedCircuitThing() {
  if (selections.length !== 1) return null;
  const sel = selections[0], m = curMap();
  const s = sel.type === 'stamp' ? m.stamps[sel.index] : null;
  const id = s ? s.id : m.layers[sel.layer]?.[sel.key];
  return isCircuitTile(tileById(id)) ? { sel, s, id } : null;
}
// 應變中心的房門：鎖住時溫特說的話（js/locked-doors.js；門前有出入口的門不會用到）
function selectedLockedDoor() {
  if (typeof LOCKED_DOOR_TILES === 'undefined' || selections.length !== 1 || selections[0].type !== 'stamp') return null;
  const s = curMap().stamps[selections[0].index];
  return s && LOCKED_DOOR_TILES.includes(s.id) ? s : null;
}
function refreshLockTextControl() {
  let box = document.getElementById('lockTextControl');
  if (!box) {
    box = document.createElement('label'); box.id = 'lockTextControl';
    box.append('鎖住時溫特說：');
    const input = document.createElement('input'); input.id = 'lockTextInput'; input.type = 'text'; input.style.width = '220px';
    input.placeholder = '空白＝說對話編輯器裡溫特的「門鎖住了」（\\n 換下一句）';
    box.append(input); document.getElementById('selControls').appendChild(box);
    input.addEventListener('change', () => {
      const s = selectedLockedDoor(); if (!s) return;
      if (dropLockedSelections('設定門的台詞')) return;
      pushUndo();
      const v = input.value.trim().replace(/\\n/g, '\n');
      if (v) s.lockText = v; else delete s.lockText;
      saveMaps(); setStatus(v ? '已設定這扇門的台詞（門前沒有出入口時才會用到）' : '已改回預設台詞', '#7ee0c0');
    });
  }
  const s = selectedLockedDoor(); box.classList.toggle('hidden', !s);
  if (s) document.getElementById('lockTextInput').value = (s.lockText || '').replace(/\n/g, '\\n');
}
function refreshCircuitControl() {
  let box = document.getElementById('circuitControl');
  if (!box) {
    box = document.createElement('label'); box.id = 'circuitControl';
    box.append('電路編號：');
    const select = document.createElement('select'); select.id = 'circuitNumber';
    [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; select.appendChild(o); });
    box.append(select); document.getElementById('selControls').appendChild(box);
    select.addEventListener('change', () => {
      const picked = selectedCircuitThing(); if (!picked) return;
      if (dropLockedSelections('設定電路編號')) return;
      pushUndo(); let s = picked.s;
      if (!s) {   // 鋪在圖層上的：轉成可以存設定的擺放物件
        const [c, r] = picked.sel.key.split(',').map(Number);
        s = { id: picked.id, c, r, layer: picked.sel.layer };
        delete curMap().layers[picked.sel.layer][picked.sel.key]; curMap().stamps.push(s);
        selections = [{ type: 'stamp', index: curMap().stamps.length - 1 }]; selection = selections[0];
      }
      const n = Number(select.value); if (n > 1) s.circuit = n; else delete s.circuit;   // 1 是預設，不另外存
      saveMaps(); refreshSelPanel(); draw(); setStatus('電路編號設為 ' + n + '：只跟同編號的開關／電燈連動', '#7ee0c0');
    });
  }
  const picked = selectedCircuitThing(); box.classList.toggle('hidden', !picked || stampIsValve(curMap(), picked.s));   // 抽水閥沒有電路編號
  if (picked) document.getElementById('circuitNumber').value = String(picked.s?.circuit || 1);
  refreshValveControl();
}
// 電源開關勾「抽水閥」：變成池核的抽水閥（js/pool-tide.js），不再控制電燈、沒有電路編號
const isPowerSwitchTile = t => !!t && (/power-switch-(on|off)\.png$/.test(String(t.file || '').replace(/\\/g, '/')) || /^tile_interactive_power_switch/.test(t.id));
// 抽水閥：勾了「抽水閥」，或放在名稱有「抽水閥」的圖層（遊戲裡的判斷在 js/pool-tide.js 的 poolIsValve，兩邊要一致）
const valveLayerOf = (m, s) => !!s && (m.layerOrder || []).some(l => l.id === (s.layer || 'top') && String(l.name || '').includes('抽水閥'));
const stampIsValve = (m, s) => !!s && (s.valve === true || (s.valve !== false && valveLayerOf(m, s)));
// 抽水閥在編輯器裡畫的圖：同一個資料夾裡紅色的 valve-switch（開／關跟擺的那張一樣）；沒有紅色版就照原本的圖
// （遊戲裡的換圖在 js/storage-lockers.js 的 valveSwitchTileFor，兩邊要一致）
function valveTileInEditor(t) {
  const file = String(t.file || '').replace(/\\/g, '/'), want = file.replace(/power-switch-(on|off)\.png$/, 'valve-switch-$1.png');
  if (want === file) return t;
  return palette().find(x => String(x.file || '').replace(/\\/g, '/') === want) || t;
}
function refreshValveControl() {
  let box = document.getElementById('valveControl');
  if (!box) {
    box = document.createElement('label'); box.id = 'valveControl'; box.style.cursor = 'pointer';
    box.title = '勾起來：這個開關變成抽水閥。抽水機（發電機）都打開過之後，水漲回來時按它就會把深水區抽乾（js/pool-tide.js）。抽水閥不控制電燈，也沒有電路編號';
    const input = document.createElement('input'); input.type = 'checkbox'; input.id = 'valveCheck';
    box.append(input, ' 抽水閥'); document.getElementById('selControls').appendChild(box);
    input.addEventListener('change', () => {
      const picked = selectedCircuitThing(); if (!picked || !isPowerSwitchTile(tileById(picked.id))) return;
      if (dropLockedSelections('設定抽水閥')) return;
      pushUndo(); let s = picked.s;
      if (!s) {   // 鋪在圖層上的：轉成可以存設定的擺放物件
        const [c, r] = picked.sel.key.split(',').map(Number);
        s = { id: picked.id, c, r, layer: picked.sel.layer };
        delete curMap().layers[picked.sel.layer][picked.sel.key]; curMap().stamps.push(s);
        selections = [{ type: 'stamp', index: curMap().stamps.length - 1 }]; selection = selections[0];
      }
      if (input.checked) { s.valve = true; delete s.circuit; } else if (valveLayerOf(curMap(), s)) s.valve = false; else delete s.valve;   // 放在「抽水閥」圖層的：取消勾選要記成 false 才不算
      saveMaps(); refreshSelPanel(); draw(); setStatus(input.checked ? '這個開關是抽水閥了：水漲回來時按它把深水區抽乾（沒有電路編號）' : '改回一般電源開關', '#7ee0c0');
    });
  }
  const picked = selectedCircuitThing(), ok = !!picked && isPowerSwitchTile(tileById(picked.id));
  box.classList.toggle('hidden', !ok);
  if (ok) document.getElementById('valveCheck').checked = stampIsValve(curMap(), picked.s);
}
// 物件名稱太長會截成「…」，好讓選取列擠得進工具那一排；
// 但如果怎麼擠都會換到下一排（例如門、置物箱、電源開關有額外設定），就不截、直接顯示全名。
function fitSelName() {
  const nameEl = document.getElementById('selName'), bar = document.getElementById('selControls');
  const firstTool = document.querySelector('#tools .tool');
  if (!nameEl || !bar || !firstTool) return;
  nameEl.classList.remove('full');   // 先用截短的名字量看看
  const wrapped = bar.getBoundingClientRect().top - firstTool.getBoundingClientRect().top > 10;
  nameEl.classList.toggle('full', wrapped);
}
let fitSelNameFrame = 0;
function fitSelNameSoon() { cancelAnimationFrame(fitSelNameFrame); fitSelNameFrame = requestAnimationFrame(fitSelName); }   // 等選取列的按鈕都更新完再量
window.addEventListener('resize', fitSelNameSoon);
// 選到物件：右邊的圖層面板直接跳到它所在的圖層（亮紫色＝目前圖層），方便找它在哪一層
let lastFollowedSel = null;
function followSelectionLayer() {
  const id = selection ? selectionId(selection) : null;
  if (id === lastFollowedSel) return;   // 選取沒有變（只是重畫）：不要一直把圖層拉回去，自己點別的圖層也不會被搶走
  lastFollowedSel = id;
  if (!selection) return;
  const lid = selectionLayer(selection);
  if (!lid || !LAYERS.some(l => l.id === lid)) return;
  if (lid !== activeLayer) { activeLayer = lid; renderLayers(); }
  const b = layerBtnsEl && layerBtnsEl.querySelector('.layer[data-layer="' + lid + '"]');
  if (b) scrollIntoOwnList(b);   // 圖層很多時：只捲圖層清單本身，讓它看得到（不捲整個頁面）
}
// 只捲「最近的那個有捲軸的框」，不會把整個頁面拉走（scrollIntoView 會連整頁一起捲，選物件時畫面會被拉到下面的素材區）
function scrollIntoOwnList(el) {
  let box = el.parentElement;
  while (box && box !== document.body && box !== document.documentElement) {
    const oy = getComputedStyle(box).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && box.scrollHeight > box.clientHeight) break;
    box = box.parentElement;
  }
  if (!box || box === document.body || box === document.documentElement) return;   // 清單沒有自己的捲軸：不動
  const r = el.getBoundingClientRect(), br = box.getBoundingClientRect();
  if (r.top < br.top) box.scrollTop -= br.top - r.top + 4;
  else if (r.bottom > br.bottom) box.scrollTop += r.bottom - br.bottom + 4;
}
function refreshSelPanel() {
  fitSelNameSoon();
  const layerSelect = document.getElementById('selLayer');
  const depthInput = document.getElementById('selDepthInput');
  const m = curMap();
  selections = selections.filter(sel => sel.type === 'stamp' ? !!m.stamps[sel.index] : !!(m.layers[sel.layer] && m.layers[sel.layer][sel.key] !== undefined));
  selection = selections.length ? selections[selections.length - 1] : null;
  followSelectionLayer();   // 圖層面板跳到選到的物件所在的圖層
  refreshLayerListSoon();   // 圖層物件清單：標出目前選取的物件
  const hasSelection = !!selection;
  refreshLockerControl();
  refreshCircuitControl();
  refreshLockTextControl();
  refreshBlendControl();   // 混合模式、不透明度、發光
  if (typeof refreshStampTransformPanel === 'function') refreshStampTransformPanel();   // 大小、角度（js/map-editor-transform.js）
  refreshStillControl();   // 機車、手扶梯會不會動
  refreshMrtDoorsControl();   // 捷運車廂：兩側車門都開
  refreshDeck2Control();   // 陸橋：2 樓的圖
  layerSelect.disabled = !hasSelection;
  ['selUp', 'selDown', 'selFlipX', 'selFlipY', 'selRotate', 'selReset', 'selDelete'].forEach(id => {
    document.getElementById(id).disabled = !hasSelection;
  });
  depthInput.disabled = true;
  depthInput.value = '';
  if (typeof refreshSelAttachUI === 'function') refreshSelAttachUI();   // 「貼附」選單（js/editor-attach.js；比這裡晚載入）
  if (!selection) {
    refreshDoorControl();
    document.getElementById('selName').textContent = '無'; document.getElementById('selName').title = '';
    layerSelect.innerHTML = '<option value="">選取物件後設定</option>';
    refreshBaseCollisionPanel();
    return;
  }
  if (selections.length > 1) {
    refreshDoorControl();
    document.getElementById('selName').textContent = selections.length + ' 個物件'; document.getElementById('selName').title = '';
    layerSelect.innerHTML = '<option value="">選擇目標圖層</option>';
    [...LAYERS].reverse().forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.name; layerSelect.appendChild(o); });   // 跟右邊圖層面板一樣：上層在最上面
    refreshBaseCollisionPanel(); return;
  }
  let name, curLayer;
  if (selection.type === 'stamp') {
    const s = m.stamps[selection.index]; if (!s) { selections = []; selection = null; refreshSelPanel(); return; }
    const t = tileById(s.id) || {};
    const size = t.systemColor ? (tilePixelW(t) + '×' + tilePixelH(t) + ' px') : (tileW(t) + '×' + tileH(t) + ' 格');
    name = (t.name || '大圖') + '（' + size + '）'; curLayer = s.layer || 'top';
  } else {
    const id = m.layers[selection.layer] ? m.layers[selection.layer][selection.key] : undefined;
    if (id === undefined) { selections = []; selection = null; refreshSelPanel(); return; }
    const t = tileById(id) || {}; name = (t.name || '圖') + '（小圖）'; curLayer = selection.layer;
  }
  document.getElementById('selName').textContent = name;
  document.getElementById('selName').title = name;   // 名字太長會被截成「…」，滑鼠停上去看全名
  layerSelect.innerHTML = '';
  [...LAYERS].reverse().forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.name; if (l.id === curLayer) o.selected = true; layerSelect.appendChild(o); });   // 跟右邊圖層面板一樣：上層在最上面
  refreshDoorControl();
  const depthStamp = selectedDepthStamp();
  if (depthStamp) {
    depthInput.max = stampH(depthStamp.s, depthStamp.t);
    // 這個物件自己設過＝顯示自己的；沒設過＝欄位空白，提示目前照素材設定（物件編輯器）或碰撞方框算出來的、還是圖片最下面
    const own = Number.isFinite(depthStamp.s.sortDepth), autoPx = !own && typeof tileCollisionDepthPx === 'function' ? tileCollisionDepthPx(depthStamp.s, tileW(depthStamp.t) * CELL, tileH(depthStamp.t) * CELL) : null;
    depthInput.value = own ? depthStamp.s.sortDepth : '';
    depthInput.placeholder = own ? '' : autoPx != null ? Math.round(autoPx / CELL * 100) / 100 + '（素材）' : stampH(depthStamp.s, depthStamp.t) + '（預設）';
    depthInput.title = own ? '這個物件自己設的人物遮擋線（優先於物件編輯器的素材設定）。清空＝改回照素材設定' : '沒有自己設：照' + (autoPx != null ? '物件編輯器的素材設定（或碰撞方框）' : '預設（圖片最下面）') + '。填數字＝這個物件自己的，優先於素材設定';
    depthInput.disabled = false;
  }
  refreshBaseCollisionPanel();
}
// 移到別的圖層：目標圖層鎖著也可以移過去（鎖定只擋貼圖、擦除、選取，不擋「把東西放進去」）；
// 移進鎖住圖層的物件會繼續選著，所以可以接著再用上移／下移或圖層選單換到別層
function moveSelectionToLayer(newLayerId) {
  if (!selections.length || !newLayerId) return;
  pushUndo(); const m = curMap();
  selections = selections.map(sel => {
    if (sel.type === 'stamp') { const s = m.stamps[sel.index]; if (s) s.layer = newLayerId; return sel; }
    const id = m.layers[sel.layer][sel.key]; delete m.layers[sel.layer][sel.key]; m.layers[newLayerId][sel.key] = id;
    return { type: 'tile', layer: newLayerId, key: sel.key };
  });
  selection = selections[selections.length - 1];
  saveMaps(); draw(); refreshSelPanel();
  setStatus('已把 ' + selections.length + ' 個物件移到「' + layerName(newLayerId) + '」' + (isLockedLayer(newLayerId) ? '（這個圖層鎖著：取消選取後要先按 🔒 解鎖才選得回來）' : ''), '#7ee0c0');
}
function moveSelBy(d) { const cur = selLayerId(); if (cur == null) { setStatus('不同圖層的多選物件請用圖層選單移動', '#ffd24a'); return; } let i = LAYERS.findIndex(l => l.id === cur); i = Math.max(0, Math.min(LAYERS.length - 1, i + d)); moveSelectionToLayer(LAYERS[i].id); }
function deleteSelection() {
  if (!selections.length) return;
  if (dropLockedSelections('刪除')) return;
  pushUndo(); const m = curMap(), count = selections.length;
  selections.filter(sel => sel.type === 'tile').forEach(sel => delete m.layers[sel.layer][sel.key]);
  selections.filter(sel => sel.type === 'stamp').map(sel => sel.index).sort((a, b) => b - a).forEach(index => { if (m.stamps[index]) m.stamps.splice(index, 1); });
  selection = null; selections = []; saveMaps(); draw(); refreshSelPanel(); setStatus('已刪除 ' + count + ' 個選取物件', '#ffd24a');
}
document.getElementById('selLayer').addEventListener('change', e => moveSelectionToLayer(e.target.value));
document.getElementById('selDepthInput').addEventListener('change', e => {
  const picked = selectedDepthStamp(); if (!picked) return;
  if (String(e.target.value).trim() === '') {   // 清空：拿掉這個物件自己的遮擋線，改回照素材設定（物件編輯器）
    if (!Number.isFinite(picked.s.sortDepth)) return;
    pushUndo(); delete picked.s.sortDepth; saveMaps(); draw(); refreshSelPanel();
    setStatus('已拿掉這個物件自己的人物遮擋線：改回照素材設定（物件編輯器）', '#55d9ff'); return;
  }
  const value = Number(e.target.value);
  if (!Number.isFinite(value)) { refreshSelPanel(); return; }
  const next = Math.max(0, Math.min(stampH(picked.s, picked.t), value));
  pushUndo(); picked.s.sortDepth = next;
  saveMaps(); draw(); refreshSelPanel();
  setStatus('人物遮擋線設在圖片頂端往下 ' + next + ' 格', '#55d9ff');
});
document.getElementById('selUp').addEventListener('click', () => moveSelBy(1));
document.getElementById('selDown').addEventListener('click', () => moveSelBy(-1));
document.getElementById('selDelete').addEventListener('click', deleteSelection);
document.getElementById('baseHpInput').addEventListener('change', e => {
  const picked = selectedBaseStamp(); if (!picked) return;
  pushUndo(); picked.s.baseHp = Math.max(1, parseInt(e.target.value, 10) || picked.t.baseHp || 2000);
  saveMaps(); refreshBaseCollisionPanel(); setStatus('基地 HP 已改為 ' + picked.s.baseHp, '#7ee0c0');
});
document.getElementById('baseDepthInput').addEventListener('change', e => {
  const picked = selectedBaseStamp(); if (!picked) return;
  const h = tileH(picked.t), next = Math.max(0, Math.min(h, parseInt(e.target.value, 10) || 0));
  pushUndo(); picked.s.baseDepth = next;
  saveMaps(); draw(); refreshBaseCollisionPanel();
  setStatus('基地深度線已設在第 ' + next + ' 格', '#55d9ff');
});
document.getElementById('baseCollisionReset').addEventListener('click', () => {
  const picked = selectedBaseStamp(); if (!picked) return;
  const { s, t } = picked, w = tileW(t), h = tileH(t);
  pushUndo();
  s.baseHp = t.baseHp || 2000;
  const defaultDepth = Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, h - 2);
  s.baseDepth = s.fy ? h - defaultDepth : defaultDepth;
  s.baseSolid = rotateBaseCells(clone(t.baseSolid || []), w, h, stampTurn(s)).map(([dc, dr]) => [s.fx ? stampW(s, t) - 1 - dc : dc, s.fy ? stampH(s, t) - 1 - dr : dr]);
  saveMaps(); draw(); refreshBaseCollisionPanel(); setStatus('基地碰撞、HP 與深度線已恢復預設', '#7ee0c0');
});

// ================= 翻轉（大小圖皆可）=================
function updateFlipUI() {
  const bx = document.getElementById('flipX'), by = document.getElementById('flipY');
  if (bx) bx.classList.toggle('on', brushFlip.fx);
  if (by) by.classList.toggle('on', brushFlip.fy);
}
function rotateBrush() {
  brushRotation = (brushRotation + 1) % 4;
  if (typeof refreshStampTransformPanel === 'function') refreshStampTransformPanel();
  draw();
  setStatus('筆刷已旋轉 ' + brushRotation * 90 + '°（R 可連續旋轉）', '#b39ddb');
}
function rotateSelection() {
  if (!selections.length) { setStatus('請先選取要旋轉的圖片', '#ffd24a'); return; }
  if (dropLockedSelections('旋轉')) return;
  pushUndo();
  const m = curMap();
  selections = selections.map(sel => {
    if (sel.type === 'tile') {
      const id = m.layers[sel.layer] && m.layers[sel.layer][sel.key];
      if (!id) return sel;
      const [c, r] = sel.key.split(',').map(Number);
      delete m.layers[sel.layer][sel.key];
      m.stamps.push({ id, c, r, layer: sel.layer, rot: 1 });
      return { type: 'stamp', index: m.stamps.length - 1 };
    }
    const s = m.stamps[sel.index];
    if (!s) return sel;
    const t = tileById(s.id) || {}, h = tileH(t);
    const depthBefore = Number.isFinite(s.baseDepth) ? s.baseDepth : (Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, h - 2));
    if (t.baseHp) {
      const cells = rotateBaseCells(baseSolidForStamp(s, t), stampW(s, t), stampH(s, t), 1);
      s.baseSolid = cells;
      s.baseDepth = h - depthBefore;
    }
    s.rot = (stampTurn(s) + 1) % 4;
    return sel;
  });
  selection = selections[selections.length - 1] || null;
  saveMaps(); draw(); refreshSelPanel();
  setStatus('已旋轉 ' + selections.length + ' 個圖片 90°', '#7ee0c0');
}
function rotateAction() { if (selections.length) rotateSelection(); else rotateBrush(); }
function toggleBrushFlip(axis) {
  if (axis === 'x') brushFlip.fx = !brushFlip.fx; else brushFlip.fy = !brushFlip.fy;
  updateFlipUI(); draw();
  setStatus('筆刷' + (axis === 'x' ? '左右' : '上下') + '翻：' + ((axis === 'x' ? brushFlip.fx : brushFlip.fy) ? '開' : '關') + '（大小圖皆可）', '#b39ddb');
}
// 選取裡若有鎖定圖層的物件就先剔除；全部都被鎖住時回傳 true（呼叫端直接放棄這次操作）
function dropLockedSelections(what) {
  const kept = selections.filter(sel => !isLockedLayer(selectionLayer(sel)));
  if (kept.length === selections.length) return false;
  const removed = selections.length - kept.length;
  selections = kept; selection = selections[selections.length - 1] || null;
  refreshSelPanel(); draw();
  setStatus('有 ' + removed + ' 個物件在鎖定的圖層上，不能' + what + '（先按 🔒 解鎖）', '#ffd24a');
  return !selections.length;
}
function flipSelection(axis) {
  if (!selections.length) { setStatus('請先選取要翻轉的圖片', '#ffd24a'); return; }
  if (dropLockedSelections('翻轉')) return;
  pushUndo(); const m = curMap();
  selections = selections.map(sel => {
    if (sel.type === 'stamp') {
      const s = m.stamps[sel.index];
      if (s) {
        const t = tileById(s.id) || {}, h = tileH(t);
        if (t.baseHp) {
          const cells = baseSolidForStamp(s, t);
          s.baseSolid = cells.map(([dc, dr]) => axis === 'x' ? [stampW(s, t) - 1 - dc, dr] : [dc, stampH(s, t) - 1 - dr]);
          if (axis === 'y') {
      const depth = Number.isFinite(s.baseDepth) ? s.baseDepth : (Number.isFinite(t.baseDepth) ? t.baseDepth : Math.max(1, h - 2));
            s.baseDepth = stampH(s, t) - depth;
          }
        }
        if (axis === 'x') s.fx = !s.fx; else s.fy = !s.fy;
      }
      return sel;
    }
    const id = m.layers[sel.layer] && m.layers[sel.layer][sel.key];
    if (!id) return sel;
    const [c, r] = sel.key.split(',').map(Number);
    delete m.layers[sel.layer][sel.key];
    const stamp = { id, c, r, layer: sel.layer };
    if (axis === 'x') stamp.fx = true; else stamp.fy = true;
    m.stamps.push(stamp);
    return { type: 'stamp', index: m.stamps.length - 1 };
  });
  selection = selections[selections.length - 1];
  saveMaps(); draw(); refreshSelPanel();
  setStatus('已' + (axis === 'x' ? '左右' : '上下') + '翻轉 ' + selections.length + ' 個圖片', '#7ee0c0');
}
// F 快捷鍵（左右翻）：有選取物件就翻選取，否則翻筆刷
function flipAction(axis) { if (selections.length) flipSelection(axis); else toggleBrushFlip(axis); }
document.getElementById('selFlipX').addEventListener('click', () => flipSelection('x'));
document.getElementById('selFlipY').addEventListener('click', () => flipSelection('y'));
document.getElementById('selRotate')?.addEventListener('click', rotateSelection);
document.getElementById('selReset').addEventListener('click', () => {
  const m = curMap(); let n = 0;
  selections.filter(s => s.type === 'stamp').forEach(sel => { const s = m.stamps[sel.index]; if (s && (s.ox || s.oy)) { delete s.ox; delete s.oy; n++; } });
  if (n) { saveMaps(); draw(); setStatus('已把 ' + n + ' 個物件貼回格線', '#7ee0c0'); }
  else setStatus('選取的物件沒有微調位置', '#9aa4b2');
});

// 加入磚塊（純圖片，依圖片大小自動猜佔幾格）
const tileFile = document.getElementById('tileFile');
document.getElementById('undoBtn').addEventListener('click', undo);
document.getElementById('addTile').addEventListener('click', () => tileFile.click());
tileFile.addEventListener('change', () => {
  const f = tileFile.files[0]; if (!f) return;
  const nameDefault = f.name.replace(/\.[^.]+$/, '');
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result, probe = new Image();
    probe.onload = async () => {
      // 猜佔幾格：新素材一格畫 60×60（遊戲放大 1.5 倍後剛好 1 點＝1 像素，線條不會粗細不一）；舊素材一格 40×40
      // 寬、高都能被 60 整除 → 當成新素材（÷60）；不然照舊（÷40）。只影響「建議的數字」，已經加過的素材不會變
      const pw = probe.naturalWidth, ph = probe.naturalHeight, new60 = pw % 60 === 0 && ph % 60 === 0, per = new60 ? 60 : CELL;
      const wS = Math.max(1, Math.round(pw / per));
      const hS = Math.max(1, Math.round(ph / per));
      const also40 = new60 && pw % CELL === 0 && ph % CELL === 0 && (pw / CELL !== wS || ph / CELL !== hS);   // 例如 120×120：新素材 2×2、舊素材 3×3
      const hint = new60 ? '依「60px 一格」的新素材建議' + (also40 ? '；如果是 40px 一格的舊素材，請改成 ' + pw / CELL + '×' + ph / CELL + ' 格' : '') : '依圖片大小建議';
      const projectPath = await findProjectImagePath(f.name);
      finishAddTile(projectPath || dataUrl, nameDefault, wS, hS, hint);
    };
    probe.onerror = () => setStatus('圖片讀取失敗，請確認檔案格式是否正確', '#ff8f8f');
    probe.src = dataUrl;
  };
  reader.onerror = () => setStatus('圖片檔案讀取失敗，請重新選取', '#ff8f8f');
  reader.readAsDataURL(f);
  tileFile.value = '';
});
function finishAddTile(path, nameDefault, wS, hS, hint = '依圖片大小建議') {
  const name = (prompt('磚塊名稱？', nameDefault) || nameDefault).trim();
  const w = Math.max(1, parseInt(prompt('這塊圖佔「幾格寬」？（' + hint + '）', wS), 10) || wS);
  const h = Math.max(1, parseInt(prompt('這塊圖佔「幾格高」？', hS), 10) || hS);
  const flat = confirm('這張圖是「平貼地面」嗎？\n\n【確定】＝平貼地面（地板、裂痕、紅線…）：永遠畫在角色下方，不會遮住角色。\n【取消】＝立體物（牆、柱子、家具…）：角色走到它後面時會被擋住。');
  pushUndo();
  const id = 'tile_' + Date.now().toString(36);
  const tile = { id, name, role: 'floor', file: path, w, h };
  if (flat) tile.flat = true;
  customTiles.push(tile);
  saveTiles(); ensureTileImg(customTiles[customTiles.length - 1]);
  selectTile(id);
  setStatus('已加入磚塊「' + name + '」（' + w + '×' + h + ' 格，圖片： ' + path + '）', '#7ee0c0');
}

// 系統繪製色塊：不建立圖片檔，直接儲存顏色與像素尺寸。
const colorBlockPanel = document.getElementById('colorBlockPanel');
document.getElementById('addColorBlock').addEventListener('click', () => {
  colorBlockPanel.classList.remove('hidden');
  document.getElementById('colorBlockName').focus();
});
document.getElementById('cancelColorBlock').addEventListener('click', () => colorBlockPanel.classList.add('hidden'));
document.getElementById('createColorBlock').addEventListener('click', () => {
  const nameInput = document.getElementById('colorBlockName');
  const color = document.getElementById('colorBlockColor').value;
  const widthInput = document.getElementById('colorBlockW'), heightInput = document.getElementById('colorBlockH');
  const width = Math.max(20, Math.min(2000, parseInt(widthInput.value, 10) || 40));
  const height = Math.max(20, Math.min(2000, parseInt(heightInput.value, 10) || 40));
  const name = nameInput.value.trim() || '色塊';
  widthInput.value = width; heightInput.value = height;
  pushUndo();
  const id = 'color_' + Date.now().toString(36);
  customTiles.push({ id, name, role: 'floor', color, w: width / CELL, h: height / CELL, systemColor: true, flat: true });
  saveTiles(); activePaletteCategory = 'color'; selectTile(id);
  colorBlockPanel.classList.add('hidden');
  setStatus('已建立色塊「' + name + '」（' + width + '×' + height + ' px）', '#7ee0c0');
});

// 全部填滿（只適用 1×1 小圖，填到目前圖層）
document.getElementById('fillAll').addEventListener('click', () => {
  if (brush.mode !== 'tile') { setStatus('請先在上面選一塊磚塊圖', '#ff8f8f'); return; }
  if (hiddenLayers.has(activeLayer)) { setStatus('「' + layerName(activeLayer) + '」被隱藏中，請先打開眼睛才能填滿', '#ffd24a'); return; }
  if (isLockedLayer(activeLayer)) { setStatus('「' + layerName(activeLayer) + '」已鎖定，請先按 🔒 解鎖才能填滿', '#ffd24a'); return; }
  const t = tileById(brush.tile); if (!t) return;
  if (isBig(t)) { setStatus('「全部填滿」只能用 1×1 的小圖', '#ff8f8f'); return; }
  pushUndo();
  const m = curMap();
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) m.layers[activeLayer][c + ',' + r] = brush.tile;
  saveMaps(); draw(); setStatus('已用「' + t.name + '」填滿「' + layerName(activeLayer) + '」', '#7ee0c0');
});

// 格線開關
document.getElementById('gridToggle').addEventListener('click', e => {
  showGrid = !showGrid;
  e.currentTarget.textContent = showGrid ? '🔳 格線：開' : '🔲 格線：關';
  e.currentTarget.classList.toggle('off', !showGrid);
  draw();
  setStatus(showGrid ? '格線已開啟' : '格線已關閉', '#8fd3ff');
});

// 「只貼在整格」勾選框：貼上、拖曳都只落在整格上（記在瀏覽器）
const snapWholeBox = document.getElementById('snapWhole');
if (snapWholeBox) {
  snapWholeBox.checked = snapWhole;
  snapWholeBox.addEventListener('change', () => {
    snapWhole = snapWholeBox.checked;
    try { localStorage.setItem(STORAGE_SNAP_WHOLE, snapWhole ? '1' : '0'); } catch (_) {}
    draw();
    setStatus(snapWhole ? '已改成只貼在整格' : '已恢復四分之一格微調', '#8fd3ff');
  });
}

// 不可穿透紅格的顯示開關（純顯示，不會動到地圖的不可穿透設定）
document.getElementById('solidToggle').addEventListener('click', e => {
  showSolid = !showSolid;
  e.currentTarget.textContent = showSolid ? '🧱 紅綠格：開' : '🧱 紅綠格：關';
  e.currentTarget.classList.toggle('off', !showSolid);
  draw();
  setStatus(showSolid ? '已顯示紅格與怪物出生區綠格' : '已隱藏紅格與怪物出生區綠格（設定保留）', '#8fd3ff');
});
{ const b = document.getElementById('solidToggle'); b.textContent = showSolid ? '🧱 紅綠格：開' : '🧱 紅綠格：關'; b.classList.toggle('off', !showSolid); }   // 按鈕一開始就照預設（關）
// 🟧 橘框的顯示開關（純顯示）：跟紅綠格分開開關
{ const b = document.getElementById('tileBoxToggle'); if (b) {
  const label = () => { b.textContent = showTileBox ? '🟧 橘框：開' : '🟧 橘框：關'; b.classList.toggle('off', !showTileBox); };
  b.addEventListener('click', () => { showTileBox = !showTileBox; label(); draw(); setStatus(showTileBox ? '已顯示橘框（素材碰撞方框）' : '已隱藏橘框（設定保留；用 🟧 橘框工具時還是會顯示）', '#8fd3ff'); });
  label();
} }

// 🧹 刪除全部碰撞：只清這張地圖的紅格、紅格的微調、邊緣碰撞線（圖片、可破壞格、基地自己的碰撞格都不動）
document.getElementById('clearSolid')?.addEventListener('click', () => {
  const m = curMap(), n = (m.solid || []).length + (m.edges || []).length;
  if (!n) { setStatus('這張地圖沒有碰撞可以刪', '#9aa4b2'); return; }
  if (!confirm('確定刪除「' + m.name + '」全部的碰撞？\n（' + (m.solid || []).length + ' 格紅格、' + (m.edges || []).length + ' 條邊緣碰撞，連同微調一起刪；基地自己的碰撞格不動。刪錯可以按 Ctrl+Z 復原）')) return;
  pushUndo();
  m.solid = []; m.solidOffsets = {}; delete m.solid2; delete m.edges; delete m.edgeOffsets; solidNudgeCells.clear(); solidNudgeEdges.clear(); solidNudgeDeep.clear(); checkResult = null;
  saveMaps(); draw(); setStatus('已刪除這張地圖全部的碰撞（Ctrl+Z 可以復原）', '#ffd24a');
});
document.getElementById('clearLayout').addEventListener('click', () => {
  if (!confirm('確定清空這張地圖的所有圖層、大圖、不可穿透、可破壞與核心候選點？（規則數值不變）')) return;
  pushUndo();
  const m = curMap(); m.layers = emptyLayers(layersOf(m)); m.stamps = []; m.solid = []; m.solidOffsets = {}; m.breakable = []; m.camp = []; m.coreSpots = []; m.spawnZone = []; delete m.bossDrops; delete m.solid2; delete m.capKing; delete m.edges; delete m.edgeOffsets; checkResult = null; solidNudgeCells.clear(); solidNudgeEdges.clear(); solidNudgeDeep.clear();
  saveMaps(); draw(); setStatus('已清空這張地圖', '#ffd24a');
});

// ================= 地圖管理 =================
const mapSelect = document.getElementById('mapSelect');
// 選單排序：名稱開頭有數字的照數字排（02 → 02-a → 03，10 排在 9 後面），沒有數字開頭的放最後並維持原本順序。
// 只影響選單顯示，不改地圖存檔裡的順序；新地圖或改名後也會自動照這個規則
function mapNameOrder(m) {
  const x = /^\s*(\d+)(?:-(\w+))?/.exec(String(m.name || ''));
  return x ? [Number(x[1]), x[2] || ''] : [Infinity, ''];
}
function compareMapNames(a, b) {
  const x = mapNameOrder(a), y = mapNameOrder(b);
  if (x[0] !== y[0]) return x[0] < y[0] ? -1 : 1;
  return x[1].localeCompare(y[1], undefined, { numeric: true });
}
function refreshMapSelect() {
  mapSelect.innerHTML = '';
  [...maps].sort(compareMapNames).forEach(m => { const opt = document.createElement('option'); opt.value = m.id; opt.textContent = m.name; if (m.id === curId) opt.selected = true; mapSelect.appendChild(opt); });
}
function newId() { return 'map_' + Date.now().toString(36); }
function blankMap(name) { return fixMap({ id: newId(), name: name || '新地圖', desc: '', layers: emptyLayers(), stamps: [], solid: [], breakable: [], coreSpots: [], spawnZone: [], coreCount: 1, monsterMix: [{ id: 'slime', weight: 100 }], camp: [], rules: {} }); }
function switchTo(id) { curId = id; checkResult = null; selection = null; selections = []; solidNudgeCells.clear(); solidNudgeEdges.clear(); solidNudgeDeep.clear(); applyMapSize(); refreshSelPanel(); refreshMapSelect(); loadRules(); if (typeof occCheckOn !== 'undefined' && occCheckOn) runOcclusionCheck(); draw(); }   // 遮擋檢查開著：換地圖就重新檢查

mapSelect.addEventListener('change', () => switchTo(mapSelect.value));
document.getElementById('newMap').addEventListener('click', () => {
  const name = prompt('新地圖的名稱？', '新地圖 ' + (maps.length + 1)); if (name === null) return;
  pushUndo();
  const m = blankMap(name.trim() || '新地圖'); m.safe = EDITOR_MAP_SAFE; maps.push(m); switchTo(m.id); saveMaps();
});
document.getElementById('dupMap').addEventListener('click', () => {
  MapCopy.open();
});
document.getElementById('renameMap').addEventListener('click', () => {
  const m = curMap(), name = prompt('改名為？', m.name); if (name === null) return;
  pushUndo();
  m.name = name.trim() || m.name; refreshMapSelect(); loadRules(); saveMaps();
});
document.getElementById('delMap').addEventListener('click', () => {
  if (maps.length <= 1) { alert('至少要留一張地圖'); return; }
  const m = curMap(); if (!confirm('確定刪除地圖「' + m.name + '」？')) return;
  pushUndo();
  deletedMapIds.add(m.id);   // 記下來：之後打開編輯器不會又從 data/maps.js 補回來
  maps = maps.filter(x => x !== m); switchTo(maps[0].id); saveMaps();
  setStatus('已刪除地圖「' + m.name + '」；按「💾 存到專案」後，其他人的編輯器也會跟著刪掉', '#ffd24a');
});

// ================= 規則面板 =================
const RULE_FIELDS = ['money', 'guide', 'guideRegen'];
function renderMonsterMix() {
  const panel = document.getElementById('monsterMixList'), map = curMap();
  panel.replaceChildren();
  const catalog = monsterCatalog(true);
  const current = new Map(monsterChoices(map, catalog).map(item => [item.id, item.weight]));
  catalog.forEach(monster => {
    const row = document.createElement('label');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:13px';
    const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.checked = current.has(monster.id); toggle.dataset.monsterId = monster.id;
    const name = document.createElement('span'); name.textContent = monster.name; name.style.flex = '1';
    const weight = document.createElement('input'); weight.type = 'number'; weight.min = '1'; weight.max = '999';
    weight.value = current.get(monster.id) || 100; weight.style.width = '70px'; weight.dataset.monsterWeight = monster.id;
    const unit = document.createElement('small'); unit.textContent = '權重';
    row.append(toggle, name, weight, unit); panel.append(row);
    toggle.addEventListener('change', saveMonsterMix);
    weight.addEventListener('change', saveMonsterMix);
  });
}
function saveMonsterMix() {
  const panel = document.getElementById('monsterMixList');
  const mix = [...panel.querySelectorAll('input[data-monster-id]')].filter(input => input.checked).map(input => ({
    id: input.dataset.monsterId,
    weight: Math.max(1, Math.min(999, Math.floor(Number(panel.querySelector(`input[data-monster-weight="${input.dataset.monsterId}"]`).value) || 1))),
  }));
  if (!mix.length) { setStatus('至少選一種異質體', '#ffd24a'); renderMonsterMix(); return; }
  pushUndo(); curMap().monsterMix = mix; saveMaps(); renderMonsterMix();
}
function loadRules() {
  const m = curMap();
  document.getElementById('f_name').value = m.name;
  document.getElementById('f_desc').value = m.desc;
  document.getElementById('f_cols').value = m.cols;
  document.getElementById('f_rows').value = m.rows;
  document.getElementById('f_npcs').checked = !!m.npcs;
  const seekBaseField = document.getElementById('f_seekBase');   // 👾 去打基地的怪物比例（js/enemy-ai.js 的 mapSeekBaseChance）；劇情地圖編輯器沒有這欄
  if (seekBaseField) seekBaseField.value = Number.isFinite(Number(m.seekBaseChance)) ? m.seekBaseChance : (m.seekBase ? 100 : '');   // 舊資料只有打勾 seekBase:true ＝ 100%
  loadRaidFields(m);   // ⏰ 定時突襲（js/camp-raid.js）
  const storyField = document.getElementById('f_story');
  if (storyField) storyField.checked = !!m.story;
  const safeField = document.getElementById('f_safe');
  if (safeField) safeField.checked = !!m.safe;
  const fogField = document.getElementById('f_fog');
  if (fogField) fogField.value = m.fog || '';
  const gunField = document.getElementById('f_gun'), miasmaField = document.getElementById('f_miasma');   // 🔫 劇情地圖也能開槍（js/maploader.js 的 MAP_GUN）、🌑 飄黑霧（js/map-miasma.js）
  if (gunField) gunField.checked = !!m.gun;
  if (miasmaField) miasmaField.checked = !!m.miasma;
  const noCoresField = document.getElementById('f_noCores'), maxEnemiesField = document.getElementById('f_maxEnemies');   // 不放核心、怪物上限（js/anomalous-core.js 的 updateCorelessSpawns／mapMaxEnemies）
  if (noCoresField) noCoresField.checked = !!m.noCores;
  if (maxEnemiesField) maxEnemiesField.value = m.maxEnemies > 0 ? m.maxEnemies : '';
  for (const [id, key] of [['f_noRespawn', 'noRespawn'], ['f_noDark', 'noDark'], ['f_solo', 'solo'], ['f_lampsFollowDoors', 'lampsFollowDoors']]) {   // 打完不再補、不要黑幕、只有溫特一個人、房間的燈等門解開才亮
    const el = document.getElementById(id); if (el) el.checked = !!m[key];
  }
  fillAmbientField(m);
  const wetField = document.getElementById('f_wetFloor'), wetRangeField = document.getElementById('f_wetRange');   // 💦 濕地板（js/wet-floor.js）：沒設定過的地圖顯示預設
  if (wetField) wetField.checked = typeof wetFloorOn === 'function' ? wetFloorOn(m) : !!m.wetFloor;
  if (wetRangeField) wetRangeField.value = m.wetRange ?? '';
  fillUnderMapField(m);
  const deepSpeedField = document.getElementById('f_deepWaterSpeed');
  if (deepSpeedField) deepSpeedField.value = m.deepWaterSpeed ?? '';
  document.getElementById('f_coreCount').value = m.coreCount;
  fillCoreKeysField(m);
  if (document.getElementById('f_difficulty')) document.getElementById('f_difficulty').value = Math.max(1, Math.min(5, Math.floor(Number(m.difficulty) || 1)));   // 核心難度：沒設定過＝1
  RULE_FIELDS.forEach(k => { document.getElementById('f_' + k).value = m.rules[k]; });
  const fund = typeof REWARDS_DATA !== 'undefined' && REWARDS_DATA.entryFunds ? REWARDS_DATA.entryFunds[m.id] : null;
  if (fund != null) document.getElementById('f_money').value = fund;   // 經費以 🏅 獎勵編輯器（data/rewards.js）為準，這裡只顯示
  renderMonsterMix();
}
window.addEventListener('focus', renderMonsterMix);
// 寬、高旁的方向選單決定從哪一側增加／裁掉。
function bindSizeField(id, key) {
  document.getElementById(id).addEventListener('change', e => {
    const m = curMap();
    const requested = parseInt(e.target.value, 10);
    if (!Number.isFinite(requested)) { e.target.value = m[key]; return; }
    const v = Math.max(8, Math.min(200, requested));
    e.target.value = v;
    if (m[key] !== v) resizeMapSide(document.getElementById(id + 'Side').value, v - m[key]);
  });
}
bindSizeField('f_cols', 'cols');
bindSizeField('f_rows', 'rows');

// ---- 往指定方向增減格子 ----
// 往上／往左增加時，地圖上所有東西（圖層、大圖、不可穿透、入口、營地、出入口…）都要一起位移，
// 否則內容會相對跑掉。往上／往左減少時同理，並且要丟掉被切掉那幾排的內容。
function shiftMapContent(m, dc, dr) {
  const shiftKey = k => { const [c, r] = k.split(',').map(Number); return (c + dc) + ',' + (r + dr); };
  layersOf(m).forEach(l => {
    const src = m.layers[l.id] || {}, out = {};
    for (const k in src) out[shiftKey(k)] = src[k];
    m.layers[l.id] = out;
  });
  (m.stamps || []).forEach(s => { s.c += dc; s.r += dr; });
  ['solid', 'breakable', 'camp', 'coreSpots', 'spawnZone'].forEach(key => { m[key] = (m[key] || []).map(shiftKey); });
  if (m.crackSolid) m.crackSolid = m.crackSolid.map(shiftKey);   // 🪨 裂開後擋路
  if (m.fogTrees) m.fogTrees = m.fogTrees.map(shiftKey);
  if (m.fogArea) m.fogArea = m.fogArea.map(shiftKey);
  if (m.vines) m.vines = m.vines.map(shiftKey);
  if (m.vinesHang) m.vinesHang = m.vinesHang.map(shiftKey);
  if (m.vinesFerry) m.vinesFerry = m.vinesFerry.map(f => ({ ...f, at: shiftKey(f.at), to: shiftKey(f.to) }));
  if (m.fkLeaps) m.fkLeaps = m.fkLeaps.map(f => ({ ...f, at: shiftKey(f.at), to: shiftKey(f.to) }));
  if (m.leafPiles) m.leafPiles = m.leafPiles.map(shiftKey);
  if (m.bossDrops) m.bossDrops = m.bossDrops.map(shiftKey);
  if (m.deck) m.deck = m.deck.map(shiftKey);
  if (m.deckAdd) m.deckAdd = m.deckAdd.map(shiftKey);   // 2 樓地面自動模式的例外
  if (m.deckDel) m.deckDel = m.deckDel.map(shiftKey);
  if (m.ramps) m.ramps = m.ramps.map(shiftKey);
  if (m.solid2) m.solid2 = m.solid2.map(shiftKey);
  if (m.only2) m.only2 = m.only2.map(shiftKey);   // 舊資料
  if (m.bridge) m.bridge = m.bridge.map(shiftKey);   // 🌉 陸橋（筆刷刷的）
  if (m.deepWater) m.deepWater = m.deepWater.map(shiftKey);
  if (m.track) m.track = m.track.map(shiftKey);
  if (m.deepWaterKeep) m.deepWaterKeep = m.deepWaterKeep.map(shiftKey);
  if (m.deepWaterOffsets) { const o = {}; for (const k in m.deepWaterOffsets) o[shiftKey(k)] = m.deepWaterOffsets[k]; m.deepWaterOffsets = o; }
  if (solidNudgeDeep.size) { const moved = [...solidNudgeDeep].map(shiftKey); solidNudgeDeep.clear(); moved.forEach(k => solidNudgeDeep.add(k)); }
  const off = {};
  for (const k in (m.solidOffsets || {})) off[shiftKey(k)] = m.solidOffsets[k];
  m.solidOffsets = off;
  (m.portals || []).forEach(p => { p.c += dc; p.r += dr; if (Array.isArray(p.at)) p.at = [p.at[0] + dc, p.at[1] + dr]; });
  m.hiddenPickups = (m.hiddenPickups || []).map(k => { const i = k.lastIndexOf(':'); return k.slice(0, i + 1) + shiftKey(k.slice(i + 1)); });
  if (m.capKing) m.capKing.caps = capKingCaps(m).map(shiftKey);
  if (solidNudgeCells.size) { const moved = [...solidNudgeCells].map(shiftKey); solidNudgeCells.clear(); moved.forEach(k => solidNudgeCells.add(k)); }
  const shiftEdge = k => { const [c, r, side] = k.split(','); return (+c + dc) + ',' + (+r + dr) + ',' + side; };   // 邊緣碰撞（含微調、選取）
  if (m.edges) m.edges = m.edges.map(shiftEdge);
  if (m.edgeOffsets) { const eo = {}; for (const k in m.edgeOffsets) eo[shiftEdge(k)] = m.edgeOffsets[k]; m.edgeOffsets = eo; }
  if (solidNudgeEdges.size) { const moved = [...solidNudgeEdges].map(shiftEdge); solidNudgeEdges.clear(); moved.forEach(k => solidNudgeEdges.add(k)); }
}
// 把落在地圖外的內容清掉（縮小後用）
function dropOutsideContent(m) {
  const inside = (c, r) => c >= 0 && r >= 0 && c < m.cols && r < m.rows;
  const insideKey = k => { const [c, r] = k.split(',').map(Number); return inside(c, r); };
  let removed = 0;
  layersOf(m).forEach(l => {
    const src = m.layers[l.id] || {}, out = {};
    for (const k in src) { if (insideKey(k)) out[k] = src[k]; else removed++; }
    m.layers[l.id] = out;
  });
  const before = (m.stamps || []).length;
  m.stamps = (m.stamps || []).filter(s => {
    const t = tileById(s.id) || {};
    return s.c + stampW(s, t) > 0 && s.r + stampH(s, t) > 0 && s.c < m.cols && s.r < m.rows;   // 還有一格在地圖內就留著
  });
  removed += before - m.stamps.length;
  if (m.fogTrees) { const n = m.fogTrees.length; m.fogTrees = m.fogTrees.filter(insideKey); removed += n - m.fogTrees.length; if (!m.fogTrees.length) delete m.fogTrees; }
  if (m.fogArea) { m.fogArea = m.fogArea.filter(insideKey); if (!m.fogArea.length) delete m.fogArea; }
  if (m.vines) { const n = m.vines.length; m.vines = m.vines.filter(insideKey); removed += n - m.vines.length; if (!m.vines.length) delete m.vines; }
  if (m.vinesHang) { const n = m.vinesHang.length; m.vinesHang = m.vinesHang.filter(insideKey); removed += n - m.vinesHang.length; if (!m.vinesHang.length) delete m.vinesHang; }
  if (m.vinesFerry) { const n = m.vinesFerry.length; m.vinesFerry = m.vinesFerry.filter(f => insideKey(f.at) && insideKey(f.to)); removed += n - m.vinesFerry.length; if (!m.vinesFerry.length) delete m.vinesFerry; }
  if (m.fkLeaps) { const n = m.fkLeaps.length; m.fkLeaps = m.fkLeaps.filter(f => insideKey(f.at) && insideKey(f.to)); removed += n - m.fkLeaps.length; if (!m.fkLeaps.length) delete m.fkLeaps; }
  if (m.deck) { m.deck = m.deck.filter(insideKey); if (!m.deck.length) delete m.deck; }
  for (const f of ['deckAdd', 'deckDel']) if (m[f]) { m[f] = m[f].filter(insideKey); if (!m[f].length) delete m[f]; }   // 2 樓地面自動模式的例外
  if (m.ramps) { m.ramps = m.ramps.filter(insideKey); if (!m.ramps.length) delete m.ramps; }
  if (m.solid2) { m.solid2 = m.solid2.filter(insideKey); if (!m.solid2.length) delete m.solid2; }
  if (m.only2) m.only2 = m.only2.filter(insideKey);   // 舊資料
  if (m.bridge) { m.bridge = m.bridge.filter(insideKey); if (!m.bridge.length) delete m.bridge; }
  if (m.deepWater) { m.deepWater = m.deepWater.filter(insideKey); if (!m.deepWater.length) delete m.deepWater; }
  if (m.track) { m.track = m.track.filter(insideKey); if (!m.track.length) delete m.track; }
  if (m.deepWaterKeep) { m.deepWaterKeep = m.deepWaterKeep.filter(insideKey); if (!m.deepWaterKeep.length) delete m.deepWaterKeep; }
  if (m.deepWaterOffsets) { for (const k in m.deepWaterOffsets) if (!insideKey(k)) delete m.deepWaterOffsets[k]; if (!Object.keys(m.deepWaterOffsets).length) delete m.deepWaterOffsets; }
  for (const k of [...solidNudgeDeep]) if (!insideKey(k)) solidNudgeDeep.delete(k);
  if (m.leafPiles) { const n = m.leafPiles.length; m.leafPiles = m.leafPiles.filter(insideKey); removed += n - m.leafPiles.length; if (!m.leafPiles.length) delete m.leafPiles; }
  if (m.bossDrops) { const n = m.bossDrops.length; m.bossDrops = m.bossDrops.filter(insideKey); removed += n - m.bossDrops.length; if (!m.bossDrops.length) delete m.bossDrops; }
  ['solid', 'breakable', 'camp', 'coreSpots', 'spawnZone'].forEach(key => {
    const n = (m[key] || []).length;
    m[key] = (m[key] || []).filter(insideKey);
    removed += n - m[key].length;
  });
  if (m.edges) {   // 邊緣碰撞：兩邊的格子都要還在地圖裡
    const n = m.edges.length;
    m.edges = m.edges.filter(k => { const [c, r, side] = k.split(','); return inside(+c, +r) && (side === 'R' ? inside(+c + 1, +r) : inside(+c, +r + 1)); });
    removed += n - m.edges.length;
    if (!m.edges.length) delete m.edges;
  }
  if (m.edgeOffsets) {   // 被清掉的線，微調也一起清
    for (const k in m.edgeOffsets) if (!(m.edges || []).includes(k)) delete m.edgeOffsets[k];
    if (!Object.keys(m.edgeOffsets).length) delete m.edgeOffsets;
  }
  const off = {};
  for (const k in (m.solidOffsets || {})) { if (insideKey(k)) off[k] = m.solidOffsets[k]; }
  m.solidOffsets = off;
  const pn = (m.portals || []).length;
  m.portals = (m.portals || []).filter(p => inside(p.c, p.r) && !(Array.isArray(p.at) && !inside(p.at[0], p.at[1])));   // 傳送點送到的那格被裁掉：這個傳送點也拿掉
  removed += pn - m.portals.length;
  m.hiddenPickups = (m.hiddenPickups || []).filter(k => insideKey(k.slice(k.lastIndexOf(':') + 1)));
  if (m.capKing) { const n = capKingCaps(m).length; m.capKing.caps = capKingCaps(m).filter(insideKey); removed += n - m.capKing.caps.length; fixCapKing(m); }
  for (const k of [...solidNudgeCells]) if (!insideKey(k)) solidNudgeCells.delete(k);
  return removed;
}
const DIR_LABEL = { up: '上', down: '下', left: '左', right: '右' };
function resizeMapSide(dir, amount) {
  const m = curMap();
  const horizontal = (dir === 'left' || dir === 'right');
  const key = horizontal ? 'cols' : 'rows';
  const next = m[key] + amount;
  if (next < 8) { setStatus('地圖最小 8 格，不能再縮了', '#ff8f8f'); return; }
  if (next > 200) { setStatus('地圖最大 200 格', '#ff8f8f'); return; }
  pushUndo();
  m[key] = next;
  // 從上面／左邊增減時，內容要跟著位移（增加是正、減少是負）
  if (dir === 'up') shiftMapContent(m, 0, amount);
  else if (dir === 'left') shiftMapContent(m, amount, 0);
  const dropped = amount < 0 ? dropOutsideContent(m) : 0;
  clearSelection(); checkResult = null;
  applyMapSize(); saveMaps(); refreshSelPanel(); loadRules(); draw();
  const act = amount > 0 ? ('往' + DIR_LABEL[dir] + '加 ' + amount + ' 格') : ('從' + DIR_LABEL[dir] + '刪 ' + (-amount) + ' 格');
  setStatus(act + '：地圖變成 ' + m.cols + '×' + m.rows + (dropped ? '（有 ' + dropped + ' 個超出範圍的內容被刪掉，可用 Ctrl+Z 復原）' : ''), dropped ? '#ffd24a' : '#7ee0c0');
}
document.getElementById('f_name').addEventListener('input', e => { curMap().name = e.target.value; refreshMapSelect(); saveMaps(); });
document.getElementById('f_desc').addEventListener('input', e => { curMap().desc = e.target.value; saveMaps(); });
document.getElementById('f_npcs').addEventListener('change', e => {
  curMap().npcs = e.target.checked; saveMaps();
  setStatus(e.target.checked ? '這張地圖會出現場景 NPC（克莉思、克萊兒、路德、穆恩、艾德林、諾亞、阿瓦倫）' : '這張地圖不會出現場景 NPC', '#8fd3ff');
});
document.getElementById('f_seekBase')?.addEventListener('change', e => {   // 去打基地的怪物比例：存成 seekBaseChance（0～100），舊的打勾 seekBase 一併拿掉
  const p = Math.round(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
  pushUndo(); const m = curMap(); delete m.seekBase; if (p > 0) m.seekBaseChance = p; else delete m.seekBaseChance; saveMaps();
  e.target.value = p > 0 ? p : '';
  setStatus(p > 0 ? '這張地圖有 ' + p + '% 的怪物沒目標時會去打基地（路上會推開手動門）' : '這張地圖的怪物沒目標時照原本在黑暗處遊蕩', '#8fd3ff');
});
// ---- ⏰ 定時突襲營地：這張地圖要不要突襲（raid.on）；數字在怪物編輯器「⏰ 突襲營地」（data/monsters.js 的 CAMP_RAID_SETTINGS_DEFAULT，所有地圖共用）----
// 這裡的數字格子空白＝照共用；填了才存進這張地圖（那張地圖自己的例外）。js/camp-raid.js 讀。
// 劇情地圖編輯器沒有這一區（raidBox），什麼都不做
function loadRaidFields(m) {
  const box = document.getElementById('raidBox'); if (!box) return;
  const on = mapRaidOn(m.raid), r = on ? m.raid : {}, d = campRaidSettings(true);   // true：怪物編輯器在這台瀏覽器改了還沒存檔的數字也看得到
  document.getElementById('f_raidOn').checked = on;
  for (const el of box.querySelectorAll('[data-raid]')) { const k = el.dataset.raid; el.placeholder = d[k] ?? 1; el.value = r[k] != null ? r[k] : ''; el.disabled = !on; }
  const scaled = mapRaidBatch({ batchScale: r.batchScale }, d);   // 淡淡的數字＝怪物編輯器的數字 × 這張地圖的倍率（js/monster-data.js）
  for (const el of box.querySelectorAll('[data-raid-batch]')) {
    const lv = el.dataset.raidBatch, i = Number(el.dataset.i), v = r.batch && r.batch[lv];
    el.placeholder = scaled[lv][i]; el.value = v ? v[i] : ''; el.disabled = !on;
  }
}
function saveRaidFields() {
  const box = document.getElementById('raidBox'); if (!box) return;
  pushUndo(); const m = curMap(), d = campRaidSettings(true);
  delete m.raidEvery; delete m.raidSize;   // 舊版的欄位（2026-12-16 以前）
  if (!document.getElementById('f_raidOn').checked) { delete m.raid; saveMaps(); loadRaidFields(m); setStatus('這張地圖不會定時突襲營地', '#8fd3ff'); return; }
  const raid = { on: true }, own = [];
  const numOf = el => { const v = Number(el.value); return el.value === '' || !Number.isFinite(v) || v < 0 ? null : v; };
  for (const el of box.querySelectorAll('[data-raid]')) { const v = numOf(el); if (v != null) { raid[el.dataset.raid] = v; own.push(el.dataset.raid); } }
  if (raid.batches != null) raid.batches = Math.max(1, Math.floor(raid.batches));
  for (const lv of Object.keys(d.batch)) {
    const ins = [...box.querySelectorAll(`[data-raid-batch="${lv}"]`)].sort((a, b) => a.dataset.i - b.dataset.i);
    const lo0 = numOf(ins[0]), hi0 = numOf(ins[1]);
    if (lo0 == null && hi0 == null) continue;   // 兩格都空白：照共用
    const lo = Math.floor(lo0 ?? d.batch[lv][0]), hi = Math.max(lo, Math.floor(hi0 ?? d.batch[lv][1]));
    (raid.batch = raid.batch || {})[lv] = [lo, hi]; own.push('batch');
  }
  m.raid = raid; saveMaps(); loadRaidFields(m);
  const c = { ...d, ...raid, batch: mapRaidBatch(raid, d) }, n = c.batch.normal;
  setStatus('這張地圖第 ' + c.first + ' 分鐘第一次突襲，之後每 ' + c.every + ' 分鐘；集結 ' + c.warn + ' 秒後分 ' + c.batches + ' 批、每 ' + c.gap + ' 秒一批（普通難度每批 ' + n[0] + '～' + n[1] + ' 隻）'
    + (own.length ? '。這張地圖自己填了 ' + own.length + ' 格，其他照怪物編輯器' : '。全部照怪物編輯器的數字'), '#8fd3ff');
}
document.getElementById('raidBox')?.addEventListener('change', e => { if (e.target.matches('input')) saveRaidFields(); });
const storyField = document.getElementById('f_story');
if (storyField) storyField.addEventListener('change', e => {
  pushUndo(); if (e.target.checked) curMap().story = true; else delete curMap().story; saveMaps();
  setStatus(e.target.checked ? '這張是劇情地圖：不生怪、沒有核心、有黑幕（要自己放燈），只有溫特一個人進來；從戰鬥地圖進來時那邊會時間暫停' : '這張地圖不是劇情地圖了', '#8fd3ff');
});
const safeField = document.getElementById('f_safe');
if (safeField) safeField.addEventListener('change', e => {
  pushUndo(); curMap().safe = e.target.checked; saveMaps();
  setStatus(e.target.checked ? '這張劇情地圖是安全場景：不生怪、不套黑幕' : '這張劇情地圖是戰鬥場景：啟用怪物與黑幕', '#8fd3ff');
});
// 🔊 環境背景音（js/map-ambient.js）：AMBIENT_SOUNDS 每個一個勾選框，可以勾好幾個一起播；沒設定過的地圖顯示預設（池核＝滴水聲＋水滴聲、白噪音 70%）
function fillAmbientField(m) {
  const box = document.getElementById('f_ambient'); if (!box) return;
  const list = typeof AMBIENT_SOUNDS !== 'undefined' ? AMBIENT_SOUNDS : [];
  const cur = typeof mapAmbientOf === 'function' ? mapAmbientOf(m) : [];
  const extra = cur.filter(s => !list.some(a => a.sound === s)).map(s => ({ sound: s, name: s }));   // 清單裡沒有的（之後被拿掉的）也顯示出來，才取消得掉
  box.innerHTML = [...list, ...extra].map(a => '<label style="margin-right:10px;cursor:pointer"><input type="checkbox" value="' + a.sound + '"' + (cur.includes(a.sound) ? ' checked' : '') + '> ' + a.name + '</label>').join('');
  const wn = document.getElementById('f_whiteNoise');
  if (wn) wn.value = Math.round((typeof mapWhiteNoiseOf === 'function' ? mapWhiteNoiseOf(m) : 1) * 100);
}
// 🛟 深水區的划水速度 %（空白＝js/swim-ring.js 的 SWIM_RING.speed）
// 💦 泳池旁的濕地板（js/wet-floor.js）：勾選＝有、取消＝沒有（都會存，蓋過預設）；濕幾格空白＝預設 6 格
const wetFloorInput = document.getElementById('f_wetFloor');
if (wetFloorInput) wetFloorInput.addEventListener('change', e => {
  pushUndo(); curMap().wetFloor = e.target.checked; saveMaps();
  setStatus(e.target.checked ? '這張地圖泳池旁的地板是濕的：走路有機會滑倒' : '這張地圖沒有濕地板了', '#8fd3ff');
});
const wetRangeInput = document.getElementById('f_wetRange');
if (wetRangeInput) wetRangeInput.addEventListener('change', e => {
  const v = parseFloat(e.target.value);
  pushUndo(); if (Number.isFinite(v) && v >= 1) { curMap().wetRange = Math.min(20, Math.round(v)); e.target.value = curMap().wetRange; } else { delete curMap().wetRange; e.target.value = ''; }
  saveMaps(); setStatus('濕地板範圍：離水 ' + (curMap().wetRange || '（預設）6') + ' 格內', '#8fd3ff');
});
// 🚇 底下透出的地圖（js/under-map.js）：選單列出其他地圖；選「沒有」就把整個設定拿掉
function fillUnderMapField(m) {
  const sel = document.getElementById('f_underMap'); if (!sel) return;
  const u = m.underMap || {};
  sel.innerHTML = '<option value="">沒有</option>';
  [...maps].sort(compareMapNames).forEach(o => { if (o.id === m.id) return; const opt = document.createElement('option'); opt.value = o.id; opt.textContent = o.name; sel.appendChild(opt); });
  sel.value = u.map && maps.some(o => o.id === u.map) ? u.map : '';
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
  set('f_underDark', u.dark); set('f_underScale', u.scale); set('f_underBlur', u.blur); set('f_underDx', u.dx); set('f_underDy', u.dy);
  const above = document.getElementById('f_underAboveDark'); if (above) above.checked = u.aboveDark === false;
  const opts = sel.parentNode.parentNode.querySelector('.under-map-opts'); if (opts) opts.style.display = sel.value ? '' : 'none';
}
function onUnderMapField() {
  const m = curMap(), mapId = document.getElementById('f_underMap').value;
  pushUndo();
  if (!mapId) { delete m.underMap; }
  else {
    const num = id => { const v = parseFloat(document.getElementById(id).value); return Number.isFinite(v) ? v : null; };
    const u = { map: mapId };
    const scale = num('f_underScale');
    if (scale != null) u.scale = Math.max(10, Math.min(300, Math.round(scale)));
    const dark = num('f_underDark'), blur = num('f_underBlur'), dx = num('f_underDx'), dy = num('f_underDy');
    if (dark != null) u.dark = Math.max(0, Math.min(100, Math.round(dark)));
    if (blur != null) u.blur = Math.max(0, Math.min(30, blur));
    if (dx != null) u.dx = Math.round(dx);
    if (dy != null) u.dy = Math.round(dy);
    if (document.getElementById('f_underAboveDark').checked) u.aboveDark = false;
    m.underMap = u;
  }
  saveMaps(); fillUnderMapField(m); draw();
  const name = mapId && (maps.find(o => o.id === mapId) || {}).name;
  setStatus(name ? '這張地圖黑色的地方會透出「' + name + '」' : '這張地圖底下沒有透出別的地圖了', '#8fd3ff');
}
['f_underMap', 'f_underDark', 'f_underScale', 'f_underBlur', 'f_underDx', 'f_underDy', 'f_underAboveDark'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', onUnderMapField); });
const deepSpeedInput = document.getElementById('f_deepWaterSpeed');
if (deepSpeedInput) deepSpeedInput.addEventListener('change', e => {
  const v = parseFloat(e.target.value);
  pushUndo(); if (Number.isFinite(v) && v > 0) { curMap().deepWaterSpeed = Math.max(10, Math.min(100, Math.round(v))); e.target.value = curMap().deepWaterSpeed; } else { delete curMap().deepWaterSpeed; e.target.value = ''; }
  saveMaps(); setStatus('深水區划水速度：' + (curMap().deepWaterSpeed ? curMap().deepWaterSpeed + '%' : '預設'), '#8fd3ff');
});
const ambientField = document.getElementById('f_ambient');
if (ambientField) ambientField.addEventListener('change', () => {
  const on = [...ambientField.querySelectorAll('input:checked')];
  pushUndo(); curMap().ambient = on.map(i => i.value); saveMaps();   // 空陣列也存：代表「都不要播」（蓋過預設）
  setStatus(on.length ? '這張地圖會循環播放：' + on.map(i => i.parentNode.textContent.trim()).join('、') : '這張地圖沒有環境背景音了', '#8fd3ff');
});
// Y 區白噪音在這張地圖的音量 %（js/ambience.js；100＝原本的音量、0＝不播）
const whiteNoiseField = document.getElementById('f_whiteNoise');
if (whiteNoiseField) whiteNoiseField.addEventListener('change', e => {
  const v = parseFloat(e.target.value), n = Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 100;
  pushUndo(); curMap().whiteNoise = n; e.target.value = n; saveMaps();
  setStatus('這張地圖的白噪音音量：' + n + '%', '#8fd3ff');
});
// 勾選框類的地圖設定：勾了存 true、沒勾就刪掉欄位
function bindMapFlag(id, key, onText, offText) {
  const el = document.getElementById(id); if (!el) return;   // 有的編輯器沒有這一欄
  el.addEventListener('change', e => { pushUndo(); if (e.target.checked) curMap()[key] = true; else delete curMap()[key]; saveMaps(); setStatus(e.target.checked ? onText : offText, '#8fd3ff'); });
}
bindMapFlag('f_gun', 'gun', '這張劇情地圖溫特可以開槍（要有勾「🎬 劇情地圖」）', '這張劇情地圖不能開槍');
bindMapFlag('f_miasma', 'miasma', '這張地圖整張會飄黑霧', '這張地圖不飄黑霧了');
bindMapFlag('f_noCores', 'noCores', '這張地圖不放異質核心：怪物照「場上怪物上限」慢慢冒（上限空白＝沒有怪物）', '這張地圖照常放異質核心');
bindMapFlag('f_noRespawn', 'noRespawn', '這張地圖的怪物打完就不再補：總共只有「場上怪物上限」那麼多隻', '這張地圖的怪物打掉會再補');
bindMapFlag('f_noDark', 'noDark', '這張地圖不要黑幕：整張都是亮的', '這張地圖照常有黑幕');
bindMapFlag('f_lampsFollowDoors', 'lampsFollowDoors', '這張地圖房間裡的燈要等下面的記憶之門解開才亮', '這張地圖的燈照常一直亮');
bindMapFlag('f_solo', 'solo', '這張地圖只有溫特一個人：隊員、球球、場景 NPC 都不會跟進來', '這張地圖隊員照常跟進來');
document.getElementById('f_maxEnemies')?.addEventListener('change', e => {
  const v = Math.max(0, Math.min(99, Math.floor(Number(e.target.value) || 0)));
  pushUndo(); if (v > 0) curMap().maxEnemies = v; else delete curMap().maxEnemies; saveMaps();
  e.target.value = v > 0 ? v : '';
  setStatus(v > 0 ? '這張地圖場上最多 ' + v + ' 隻怪物' : '這張地圖的怪物上限照預設', '#8fd3ff');
});
const fogField = document.getElementById('f_fog');
if (fogField) fogField.addEventListener('change', e => {
  pushUndo(); if (e.target.value) curMap().fog = e.target.value; else delete curMap().fog; saveMaps();
  setStatus(e.target.value === 'heavy' ? '這張地圖會起濃霧' : e.target.value === 'light' ? '這張地圖會起薄霧' : '這張地圖沒有霧了', '#8fd3ff');
});
RULE_FIELDS.filter(k => k !== 'money').forEach(k => { document.getElementById('f_' + k).addEventListener('input', e => { const v = parseFloat(e.target.value); curMap().rules[k] = isNaN(v) ? 0 : v; saveMaps(); }); });
// ---- 異質鑰匙：這張圖哪些核心會掉（data/core-keys.js）----
function fillCoreKeysField(m) {
  const sel = document.getElementById('f_coreKeys'), box = document.getElementById('f_coreKeyBosses');
  if (!sel || !box) return;
  const r = m.coreKeys || {};
  sel.value = r.mode === 'all' || r.mode === 'boss' ? r.mode : 'none';
  box.replaceChildren();
  box.style.display = sel.value === 'boss' ? '' : 'none';
  for (const [id, name] of Object.entries(typeof CORE_KEY_BOSSES !== 'undefined' ? CORE_KEY_BOSSES : {})) {
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = (r.bosses || []).includes(id);
    cb.addEventListener('change', () => {
      pushUndo(); const cur = curMap(), list = new Set((cur.coreKeys && cur.coreKeys.bosses) || []);
      if (cb.checked) list.add(id); else list.delete(id);
      cur.coreKeys = { mode: 'boss', bosses: [...list] }; saveMaps();
    });
    const lab = document.createElement('label'); lab.className = 'check'; lab.append(cb, ' ' + name); box.append(lab);
  }
}
// 只有地圖編輯器有這個欄位；劇情地圖編輯器沒有，找不到就跳過（不然整個編輯器會當掉打不開）
document.getElementById('f_coreKeys')?.addEventListener('change', e => {
  pushUndo(); const m = curMap(), v = e.target.value;
  if (v === 'all') m.coreKeys = { mode: 'all' };
  else if (v === 'boss') m.coreKeys = { mode: 'boss', bosses: (m.coreKeys && m.coreKeys.bosses) || [] };
  else delete m.coreKeys;
  saveMaps(); fillCoreKeysField(m);
});
document.getElementById('f_coreCount').addEventListener('change', e => {
  const count = Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1)));
  pushUndo(); curMap().coreCount = count; e.target.value = count;
  saveMaps(); draw();
});
// 核心難度（js/anomalous-core.js）：只有核心、菁英王的血量和獎勵乘上這個數字，小怪不變；1＝不寫進地圖資料（跟舊地圖一樣）
const difficultyField = document.getElementById('f_difficulty');   // 劇情地圖編輯器沒有這一格，沒有就跳過，免得整個編輯器停掉
if (difficultyField) difficultyField.addEventListener('change', e => {
  const level = Math.max(1, Math.min(5, Math.floor(Number(e.target.value) || 1)));
  pushUndo(); if (level > 1) curMap().difficulty = level; else delete curMap().difficulty; e.target.value = level;
  saveMaps(); draw();
});

// ================= 預覽遊戲畫面 =================
// 把「目前這張地圖」和自訂磚塊暫存起來，再開遊戲頁（?preview=1）讀它。
// 不用先匯出 maps.js，也不會動到 data/maps.js 或遊戲原本的地圖清單。
// 關掉眼睛（隱藏）的圖層，預覽時也不出現：交給遊戲的那份拿掉這些圖層的小圖和大圖（編輯中的地圖不受影響）
function previewMapCopy(m) {
  const copy = clone(m);
  for (const lid of hiddenLayers) if (copy.layers && copy.layers[lid]) copy.layers[lid] = {};
  copy.stamps = (copy.stamps || []).filter(s => !hiddenLayers.has(s.layer || 'top'));
  return copy;
}
document.getElementById('previewGame').addEventListener('click', () => {
  const m = curMap();
  try {
    localStorage.setItem(STORAGE_PREVIEW, JSON.stringify({ map: previewMapCopy(m), tiles: customTiles, at: Date.now() }));
  } catch (e) {
    setStatus('預覽失敗：暫存空間不足（地圖或圖片太大）', '#ff8f8f');
    return;
  }
  window.open('塔防原型.html?preview=1', 'tudrc_preview');
  setStatus('已用「' + m.name + '」開啟預覽視窗（改完地圖再按一次就會更新）', '#7ee0c0');
});

// ================= 存檔用的文字 / 重設 =================
// 開頭這段說明要一字不差（存到專案時，內容沒變就不會重寫檔案）
function exportText() {
  return '/* ===== ' + EDITOR_SETTINGS.exportHeading + '=====\n' +
    '   ' + EDITOR_SETTINGS.exportDescription + '\n' +
    '   素材（磚塊）在三個編輯器共用的 data/tiles.js。\n' +
    '   整段貼回 ' + EDITOR_SETTINGS.outputPath + ' 覆蓋即可。 */\n' +
    'const ' + EDITOR_SETTINGS.outputConst + ' = ' + JSON.stringify(maps, null, 2) + ';\n' +
    deletedMapsExport();
}
// 刪掉的地圖 id（沒有刪過就不寫，檔案跟以前一樣）
function deletedMapsExport() {
  const ids = [...deletedMapIds].filter(id => !maps.some(m => m.id === id)).sort();
  return ids.length ? '// 刪掉的地圖：別人的編輯器打開時，瀏覽器暫存裡的這幾張也會跟著刪掉，不會再被補回來\nconst ' + EDITOR_SETTINGS.deletedConst + ' = ' + JSON.stringify(ids) + ';\n' : '';
}
// 共用素材庫 data/tiles.js（三個編輯器寫出來的內容一模一樣，開頭說明也要一字不差）
function tilesExportText() {
  return '/* ===== 素材庫：三個地圖編輯器共用的磚塊／素材 =====\n' +
    '   在任一個編輯器「⋯ 更多 → ＋ 加入磚塊」加的素材，三邊都能用；地圖本身依分類分開存\n' +
    '   （戰鬥地圖 data/maps.js、基地地圖 data/base-maps.js、劇情地圖 data/story-maps.js）。\n' +
    '   整段貼回 data/tiles.js 覆蓋即可。 */\n' +
    'const SHARED_TILES = ' + JSON.stringify(customTiles, null, 2) + ';\n';
}
document.getElementById('resetFile').addEventListener('click', () => {
  if (!confirm('確定丟棄瀏覽器暫存，改用 ' + EDITOR_SETTINGS.outputPath + ' 和 data/tiles.js 檔案的內容？還沒存到專案的變更會不見。\n（素材庫三個編輯器共用，其他編輯器的素材也會一起重設成檔案的內容）')) return;
  EditorStore.removeItem(STORAGE_MAPS); EditorStore.removeItem(STORAGE_TILES);
  localStorage.removeItem(STORAGE_DELETED_MAPS); deletedMapIds = new Set(FILE_DELETED_MAPS);   // 自己刪、還沒存到專案的也一起丟掉
  selection = null; selections = [];
  loadTiles(); saveTiles(); loadMaps(); applyMapSize(); preloadTiles();   // saveTiles：重設後的素材庫也告訴另一個編輯器
  renderPalette(); refreshMapSelect(); refreshSelPanel(); loadRules(); draw();
  setStatus('已重設為檔案內容', '#ffd24a');
});

// ================= 啟動 =================
loadTiles();
loadMaps();
applyMapSize();
preloadTiles();
renderPalette();
selectTile('floor'); brush = { mode: 'select', tile: 'floor' }; updateToolUI(); renderPalette();   // 一進來是「選取」：滑鼠上不會黏著一個方塊
renderLayers();
refreshMapSelect();
loadRules();
draw();
if (PULL_RESTORE_APPLIED) setStatus('舊瀏覽器紀錄已備份；目前已載入 Git 地圖版本 ✓', '#7ee0c0');
setStatus('編輯器已就緒。目前有 ' + maps.length + ' 張' + EDITOR_SETTINGS.mapLabel + '、' + palette().length + ' 塊磚塊。', '#7ee0c0');

// 「⋯ 更多」選單太長時：最高只到視窗底部（留 12 像素），超過的在選單裡用滾輪捲（樣式在 css/map-editor.css 的 .tool-more-menu）
function fitToolMoreMenu(menu) {
  if (!menu) return;
  menu.style.maxHeight = Math.max(160, window.innerHeight - menu.getBoundingClientRect().top - 12) + 'px';
}
document.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('tool-more') && d.open) fitToolMoreMenu(d.querySelector('.tool-more-menu')); }, true);
window.addEventListener('resize', () => document.querySelectorAll('.tool-more[open] .tool-more-menu').forEach(fitToolMoreMenu));
