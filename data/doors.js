/* 可開關的門：素材 id → 門板在圖片裡的左右範圍（像素）、開關門音效（js/sfx.js 的音效名稱，沒寫就用「關門」）。
   門關著時，門板正下方那一格（圖片最底下一排）會擋路；打開時門的圖片消失、可以通過。
   每扇門在地圖編輯器選取後可設定：manual＝手動門（玩家按 Space 開關）／auto＝自動門（觸發條件達成時自動打開）。
   cutout：打開時挖空門洞（門可以直接放在任何牆上，不用另外畫「牆＋門框」的素材；js/doors.js 的 drawOpenDoorCutout）
     打開時門板範圍裡的牆不畫、露出最底下那層地板；frame＝留門圖最外圈幾像素當門框（地圖上的像素，預設 2）；
     frameFile＝另外畫的門框圖（跟門一樣大、中間透明），有給就用它當門框。門要放在牆的上層、門底下要有鋪地板。
   knock：溫特走近關著的門時，有這個機率聽到門後傳來敲門聲（0.2＝20%；有沒有上鎖都一樣，音效「敲門」）。
   tryOpen：門設成「只是圖片」時，溫特在門前按 Space 播這個音效（音效編輯器的名稱；沒寫就沒聲音）。
   hug：門關著時，擋路的下緣在門圖下緣往上幾像素，角色可以走到貼著門（沒寫＝js/doors.js 的 DOOR.hug，所有門都適用）。 */
// 回憶之門：每個人一種顏色的獨立物件（圖＝tools/recolor-memory-door.py 把後室木門換色，放在 images/background/memory-doors/）。
//   擺上去就是「記憶之門」（mode）、預設用那個人的回憶鑰匙（memoryKey，編輯器裡還是可以改）；
//   chain＝自動蓋在門上的鎖鏈圖（不用另外擺鎖鏈圖），解開時碎掉（js/memory-doors.js）。
const MEMORY_DOOR_CHAIN = 'images/background/Back-room-door-chained.png';
const DOOR_TILES = {
  tile_memory_door_red: { panel: [19, 61], sound: 'backroomDoor', mode: 'memory', memoryKey: 'pure-key', chain: MEMORY_DOOR_CHAIN },   // 雷德（淡紅）
  tile_memory_door_winter: { panel: [19, 61], sound: 'backroomDoor', mode: 'memory', memoryKey: 'spirit-key', chain: MEMORY_DOOR_CHAIN },   // 溫特（藍）
  tile_memory_door_eldrin: { panel: [19, 61], sound: 'backroomDoor', mode: 'memory', memoryKey: 'regret-key', chain: MEMORY_DOOR_CHAIN },   // 艾德林（淡黃綠）
  tile_memory_door_avaren: { panel: [19, 61], sound: 'backroomDoor', mode: 'memory', memoryKey: 'black-key', chain: MEMORY_DOOR_CHAIN },   // 阿瓦倫（灰黑）
  tile_memory_door_col: { panel: [19, 61], sound: 'backroomDoor', mode: 'memory', memoryKey: 'devotion-key', chain: MEMORY_DOOR_CHAIN },   // 柯林（米黃）
  tile_bg_backroom_door_wood: { panel: [19, 61], sound: 'backroomDoor', knock: 0.2 },
  tile_mvfonrdd: { panel: [0, 80], mode: 'practice' },
  tile_mvobex5o: { panel: [0, 40], tryOpen: 'TryingToOpenDoor', cutout: { frame: 2, frameFile: 'images/Poolcore/Poolcore_door_frame.png' } },   // 池核的門（Poolcore_door.png，1×2 格，整片都是門板）：打開時挖空門洞、留外框
  tile_mvobzfro: { panel: [0, 40], tryOpen: 'TryingToOpenDoor', cutout: { frame: 2, frameFile: 'images/Poolcore/Poolcore_door_frame.png' } },   // 池核的門（Poolcore_door_2.png）：同上；想用另外畫的門框就加 frameFile: 'images/Poolcore/xxx.png'   // B-2 訓練室的玻璃門（2×3 格，整片都是門板）：平常關著，訓練時從選單結束（js/practice.js）   // 後室木門（黃色），80×80，門板在 x 19～60；開關門音效「後室開門」
};
const DOOR_MODES = {
  manual: '自由開關（玩家按 Space 開關）',
  random: '隨機開關（不定時自己開、自己關）',
  key: '要後室門鑰匙（用掉一把，開鎖後變成自由開關）',
  chain: '鎖鏈神秘門（要異質鑰匙）',
  memory: '記憶之門（要回憶鑰匙；打開後可以進入回憶劇情）',   // 用哪把鑰匙、播哪段劇情：選取門後在旁邊設定（js/memory-doors.js）
  auto: '自動門（異質核心醒來時打開）',
  practice: '訓練室的門（關著；跟塔納對話開始訓練，在門邊結束訓練）',
  picture: '只是圖片（永遠關著、不能開，沒有互動提示和開關門音效；有寫 tryOpen 的門按 Space 會播「打不開」音效）',   // 照樣擋住門板下方那一格（js/doors.js）
};
// 上鎖的門要什麼鑰匙（物品 id，data/items.js）；random：隨機開關的門每隔幾秒（最短～最長）動一次
const DOOR_LOCKS = { key: 'backroom-door-key', chain: 'anomaly-key' };
// 捷運站的封鎖入口也算門：地圖編輯器選取後，「🚪 門」下拉選單改成選「要什麼才能解封」（存在 stamp.lockItem；遊戲在 js/mrt-locks.js）
// MRT_EXIT_TILES＝哪些素材是封鎖入口；MRT_EXIT_KEYS＝可以選的道具（物品 id → 選單文字），解封時用掉；none＝不用鑰匙、一開始就開著
const MRT_EXIT_TILES = ['tile_mrt_exit_2_sealed', 'tile_mwgnngo0'];   // 原版、池核版（Poolcore_mrt-exit-2-sealed）
const MRT_EXIT_KEYS = {
  'anomaly-key': '要異質鑰匙（預設，用掉一把）',
  'backroom-door-key': '要後室門鑰匙（用掉一把）',
  'storage-locker-key': '要置物櫃鑰匙（用掉一把）',
  'youyou-card': '要好遊卡（用掉一張）',
  none: '不用鑰匙（一開始就開著）',
};
const DOOR_RANDOM = { every: [10, 30] };
// 應變中心的房門（只是圖，不會開關）：門前沒有出入口的＝鎖住，按空白鍵時溫特會說一句話（js/locked-doors.js）
// 每扇門的台詞可以在地圖編輯器另外寫；沒寫就說對話編輯器裡溫特的「門鎖住了」（lockedDoor）
const LOCKED_DOOR_TILES = ['tile_eoc_door', 'tile_eoc_security_door', 'tile_containment_glass_door'];
// 出入口旁邊有這些門圖的：「進入 ○○」的提示框放在門的上方（js/portals.js 的 portalPromptSpot）；最後一個是月湖的藍色木門（只是圖）
const PORTAL_DOOR_TILES = new Set([...LOCKED_DOOR_TILES, ...Object.keys(DOOR_TILES), 'tile_forestblue_backroom_door']);
// 「進入／開門／關門」泡泡要對準的門：素材 id → [門的正中間 x, 門的上緣 y]（圖上的像素，從圖的左上角算；左右翻轉的會自己翻）
// 沒寫的照原本：門板（或整張圖）的中間、圖的上緣。門只畫在圖的一部分時才要寫（2026-12-18 泡泡歪掉）：
//   後室木門、回憶之門、藍色後室門：圖 2 格寬，門只畫在左邊 0～42 像素
//   大樹的門：門在 12×11 格的大樹圖裡面（211～254 像素、上緣 334），四種大樹同一個位置
//   森林中的小屋：門在 9×9 格的房子圖裡面（165～198 像素、上緣 293），藍色、一般兩種同一個位置
const DOOR_PROMPT_SPOTS = {
  tile_bg_backroom_door_wood: [21, 2], tile_forestblue_backroom_door: [21, 2],
  tile_memory_door_red: [21, 2], tile_memory_door_winter: [21, 2], tile_memory_door_eldrin: [21, 2], tile_memory_door_avaren: [21, 2], tile_memory_door_col: [21, 2],
  tile_forest_tree_door: [232, 334], tile_forest_tree_door_crimson: [232, 334], tile_forestblue_tree_door: [232, 334], tile_forestblue_tree_door_crimson: [232, 334],
  tile_forest_bg_outside_house: [181, 293], tile_forestblue_bg_outside_house: [181, 293],
};
// 上鎖的門、記憶之門、捷運閘門、封鎖的捷運入口：沒有需要的鑰匙（卡）時溫特說的話＝對話編輯器裡溫特的「沒有鑰匙打不開」（lockedNeedKey）
