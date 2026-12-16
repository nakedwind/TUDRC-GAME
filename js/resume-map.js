/* 「繼續遊戲」回到上次所在的地圖（2026-12-12）
   以前開始畫面有「選擇地圖」選單，開頁面時一律先載第一張地圖（測試地圖），靠玩家自己選；
   選單拿掉之後，就改成：玩的時候記下現在在哪張地圖、站在哪裡，下次開頁面直接載那張。
   ・記在瀏覽器的 tudrc_last_scene_v1（js/new-game.js 的進度清單裡有它：開新遊戲會清掉、存檔欄位會一起存）
   ・只有真的在玩（按過開始）才記；劇情地圖、劇情播放中、地圖編輯器的預覽都不記，保留上一次的紀錄
   ・戰鬥地圖的現場（怪物、核心、站的位置）本來就由 js/combat-progress.js 存，這裡只負責「回到哪張地圖」；
     站的位置只在基地這類安全地圖才放回去 */
const LAST_SCENE_KEY = 'tudrc_last_scene_v1';
let resumeScenePos = null;   // 開頁面讀到的位置：按「繼續遊戲」進場後才放回去（只用一次）

// 現在的地圖、位置值不值得記
function lastSceneRecordable() {
  if (typeof PREVIEW !== 'undefined' && PREVIEW) return false;
  if (window.STORY_MODE || (typeof MAP_STORY !== 'undefined' && MAP_STORY)) return false;
  if (typeof G === 'undefined' || !G || G.phase !== 'playing' || !G.player || typeof MAP === 'undefined' || !MAP || !MAP.id) return false;
  return true;
}
function rememberLastScene() {
  if (!lastSceneRecordable()) return;
  try { localStorage.setItem(LAST_SCENE_KEY, JSON.stringify({ mapId: MAP.id, x: Math.round(G.player.x), y: Math.round(G.player.y) })); } catch (_) {}
}
setInterval(rememberLastScene, 5000);   // 每 5 秒記一次
addEventListener('pagehide', rememberLastScene);   // 關掉、重新整理網頁前也記一次

// 開頁面時（js/game.js 的「啟動遊戲」之前）呼叫：換到上次所在的地圖
function resumeLastMap() {
  if (typeof PREVIEW !== 'undefined' && PREVIEW) return;
  let rec = null;
  try { rec = JSON.parse(localStorage.getItem(LAST_SCENE_KEY) || 'null'); } catch (_) {}
  if (!rec || !rec.mapId) return;
  const index = mapIndexById(rec.mapId);
  if (index < 0 || index === MAP_INDEX) { if (index >= 0) resumeScenePos = rec; return; }
  if (mapList()[index]?.story) return;   // 劇情地圖不直接回去
  MAP_INDEX = index; initMap();   // 跟劇情播放器換地圖的方式一樣（這時候還沒開始玩，不用結算經費那些）
  resumeScenePos = rec;
}

// 按「繼續遊戲」進場後：在基地這類安全地圖，把溫特放回上次站的地方
function applyResumePos() {
  const rec = resumeScenePos; resumeScenePos = null;
  if (!rec || typeof G === 'undefined' || !G?.player || !MAP || MAP.id !== rec.mapId || !MAP_SAFE) return;
  if (!Number.isFinite(rec.x) || !Number.isFinite(rec.y) || playerBlocked(rec.x, rec.y)) return;
  if (!inReachable(reachableThroughDoors(), rec.x, rec.y)) return;   // 地圖改過大小、搬過位置：舊座標可能在牆的另一邊，就留在出生點
  G.player.x = rec.x; G.player.y = rec.y;
}
