/* ===== 慶功宴（食堂出餐小遊戲）的設定（程式在 js/party.js）=====
   想調時間、機率，都改這個檔案；台詞用對話編輯器改。目前是試玩版，數字都是暫定。
   ・主餐＝四格餐盤：每個人要 3～4 樣菜，打飯台的菜（名稱在 js/meal.js 的 MEAL_DISHES）加上偶爾要煮的菜。
   ・吃完可能追加：第二盤、四種甜點（冰箱拿，不用裝盤）、一碗湯（要拿碗）。
*/
const PARTY = {
  mapName: '慶功宴餐廳',   // 慶功宴專用的地圖（基地編輯器裡的「慶功宴餐廳」，2026-12-19 從 1F餐廳 複製出來，兩張分開改）
  homeMapName: '1F餐廳',   // 慶功宴結束後回到哪張地圖
  start: { winter: [22, 14], eldrin: [22, 12] },   // 轉場後溫特、艾德林站的格子（格子座標）
  door: [25, 23],                                  // 大家從哪裡走進餐廳（右下角電子門前面那格；這格如果被牆擋住，程式會自動改用最近走得到的格子）
  guestCount: 8,        // 幾個人會點餐（其他人找位子坐著聊天）。來的人比座位多時，多出來的人這場不來（js/party.js 的 partyPickAway），大家都有位子坐
  mustGuests: ['red', 'chris', 'avaren', 'theonie'],   // 優先請這些人坐下點餐（他們有專屬反應）
  timeLimit: 180,       // 一場最多幾秒，時間到就收尾
  arriveGap: 1.6,       // 大家隔幾秒走進來一個
  thinkTime: [2, 7],    // 坐下後想多久才要點餐（秒）
  firstOrderGap: 8,     // 開場第一次點餐，每個人再往後錯開幾秒（第 1 個 +0、第 2 個 +8、第 3 個 +16…），8 份單才不會一下子全部擠進來（2026-12-19）
  againThink: [1, 4],   // 吃完之後想多久才追加（秒）
  idleGap: 3,           // 溫特沒事做超過幾秒，就有人會點餐（還在想的人馬上想好 → 坐著聊天的人也餓了 → 吃飽的人再追加）
  idleStop: 5,          // 時間剩幾秒以內不再找人點餐（這時大家都吃完了就提早結算）；結束前才剛點餐的人不算沒吃到，不會扣分
  orderPatience: 30,    // 個性普通的人，等人來點餐可以等幾秒，超過會抱怨（每個人的耐心在下面的 natures）
  foodPatience: 90,     // 個性普通的人，點完餐可以等幾秒，超過會抱怨
  snackTime: 4,         // 吃甜點、喝湯要幾秒（餐盤的時間在 js/meal.js 的 MEAL.eatTime）
  burnAfter: 9,         // 煮好後再放幾秒會烤焦
  handLimit: 1,         // 手上最多拿幾樣食材
  plates: 8, bowls: 6,  // 餐盤、碗各有幾個（要回收才能再用）
  favorPerGuest: 2,     // 吃到餐的人加多少好感
  // 士氣補助（經費）：每次辦完整一場慶功宴都有（可以重複辦來賺；按「提早結束」中途散場就沒有），看全場平均滿意程度發，直接存進錢包。
  //   金額、門檻、艾德林的台詞都在 data/rewards.js 的 party（用「🏅 獎勵編輯器」改）
  // 克莉思偷吃：隔一段時間自己去開冰箱，要走到她旁邊按互動鍵才能阻止
  sneaker: 'chris',     // 誰會偷吃
  sneakGap: [30, 50],   // 坐回座位後，隔幾秒會再去一次（最短、最長，每次隨機）
  sneakEat: 6,          // 站在冰箱前吃幾秒（來不及阻止就算「被偷吃」）
  // 滿意程度（0～100）：每一餐從 100 分開始扣，最後取平均；結算畫面的粉紅色條就是這個數字
  mood: {
    orderGrace: 10, orderPenalty: 25,   // 等人來點餐（個性普通的人）：超過 10 秒開始扣，再等滿 orderPatience 秒時扣滿 25 分
    foodGrace: 50, foodPenalty: 40,     // 等上菜（個性普通的人）：超過 50 秒開始扣（2026-12-19 從 35 拉長），再等滿 foodPatience 秒時扣滿 40 分
    wrongPenalty: 30,   // 送錯餐扣幾分
    unserved: 15,       // 時間到了還沒吃到的那一餐算幾分
    noMeal: 30,         // 整場一餐都沒吃到（例如提早結束，還沒輪到）算幾分
    min: 5,             // 一餐最低幾分
    high: 75, mid: 45,  // 評語：75 分以上用「很滿意」、45 分以上用「普通」、其他用「不太滿意」（對話編輯器「慶功宴」）
  },
  // 每個人的個性怎麼影響滿意程度（沒寫的欄位用 natureDefault）
  // start＝招待得再好最高幾分；wrong＝多在意送錯餐
  // order／food＝等點餐／等上菜有多急（1 是普通，2 是耐心只有一半，.5 是耐心多一倍）：頭上等待條掉的速度、什麼時候抱怨、什麼時候開始扣分都看這個
  natureDefault: { start: 90, order: 1, food: 1, wrong: 1 },
  natures: {
    red: { start: 100, order: .5, food: .5, wrong: .2 },       // 什麼都吃，很難不開心
    ball: { start: 100, order: .3, food: .3, wrong: .2 },      // 狗狗有吃的就開心
    muomn: { start: 98, order: .7, food: .8, wrong: .7 },      // 不用加班就是天堂
    claire: { start: 96, order: .9, food: 1, wrong: .8 },      // 樂觀，什麼都覺得好吃
    eldrin: { start: 96, order: .5, food: .5, wrong: .6 },     // 溫柔，看大家開心就開心
    colyn: { start: 95, order: 1.2, food: 1.5, wrong: .6 },    // 大胃王：好吃就好，但餓了很急
    rowan: { start: 95, order: .8, food: .8, wrong: .8 },      // 乖巧、會替人著想
    chris: { start: 92, order: 1.2, food: 1.3, wrong: .7 },    // 貪吃，等不及就想開冰箱
    amber: { start: 90, order: 1, food: 1, wrong: 1.6 },       // 認真，很在意有沒有照點單
    salem: { start: 90, order: .7, food: .7, wrong: .7 },      // 不挑食，等餐時都在觀察別人
    noah: { start: 88, order: .8, food: .8, wrong: .8 },       // 隨和，有八卦聽就好
    luther: { start: 88, order: .4, food: .4, wrong: .6 },     // 不急，總叫你先顧別人
    ash: { start: 85, order: .3, food: .3, wrong: .3 },        // 「都可以的」，很少起伏
    avaren: { start: 85, order: .6, food: .6, wrong: 1.5 },    // 只在乎艾德林，其他都還好
    cael: { start: 86, order: 1, food: 1, wrong: .8 },         // 比較在意羅恩有沒有吃飽
    kakuma: { start: 86, order: 1.6, food: 1.8, wrong: 1.3 },  // 好勝，出餐速度就是輸贏
    taana: { start: 84, order: 1.3, food: 1.6, wrong: 1 },     // 只想趕快吃完下班
    saku: { start: 82, order: .6, food: .6, wrong: .9 },       // 冷淡，不討厭也不喜歡
    eden: { start: 80, order: 1.2, food: 1.5, wrong: 1.2 },    // 疑神疑鬼，上菜慢就覺得有人搞鬼
    theonie: { start: 80, order: 1, food: 1.4, wrong: 1.8 },   // 挑剔，對料理很有意見
    tino: { start: 78, order: 1.2, food: 1.4, wrong: 1.2 },    // 嫌人多味道雜，很難討好
  },
  // 點餐內容
  trayDishes: [3, 4],   // 一盤要幾樣菜（最少、最多）
  cookedChance: .45,    // 一盤裡有多少機率要一樣打飯台沒有、要現煮的菜
  againChance: .7,      // 吃完後有多少機率追加
  againMax: 3,          // 一個人最多追加幾次
  againKinds: { tray: 3, applePie: 2, cheesecake: 2, chocolateCake: 2, cake: 2, soup: 2 },   // 追加時選到每一種的比重（tray＝第二盤）
  soupPan: 'tile_mw628w22#2',        // 打飯台上哪一盤是湯，全場只有這裡裝得到湯（不能裝進餐盤，要用碗）
  // 工作站：哪些地圖素材算哪一種
  tiles: {
    fridge: ['tile_restaurant_storage_cabinet', 'tile_new_decor_refrigerator'],
    stove: ['tile_mw5jkg1u', 'tile_restaurant_kitchen_workstation'],
    plate: ['tile_restaurant_tray_stack'],
    bowl: ['tile_restaurant_bowl_stack'],
    trash: ['tile_restaurant_trash_bin_small'],
    waste: ['tile_restaurant_waste_sorting_station'],
  },
  // 可以暫放餐盤、碗的空位（地圖上的像素位置，1 格＝40；慶功宴餐廳的桌子搬位置時要跟著改）
  // 前 4 個在爐台右邊那兩張空的流理台上（2026-12-19 從 [468～561] 往右移，原本有一半壓在爐台上），最後 1 個在打飯台桌面上（打飯台往左下移 1 格，跟著從 [706, 612] 改成 [666, 652]）
  slots: [[552, 516], [582, 516], [612, 516], [642, 516], [666, 652]],
  // 食物：raw＝冰箱拿的生食（cookTo 煮好變什麼，cook 要煮幾秒）；snack＝可以直接拿給人吃
  foods: {
    sashimi: { name: '生魚片', img: 'images/道具/生魚片.png', fridge: true, cookTo: 'grilledFish', cook: 4 },
    loofah: { name: '絲瓜', img: 'images/道具/絲瓜.png', fridge: true, cookTo: 'grilledLoofah', cook: 4 },
    applePie: { name: '蘋果派', img: 'images/餐廳/06_apple_pie_dish.png', fridge: true, snack: true },
    cheesecake: { name: '起司蛋糕', img: 'images/餐廳/23_cheesecake_dish.png', fridge: true, snack: true },
    chocolateCake: { name: '巧克力蛋糕', img: 'images/餐廳/31_chocolatecake_dish.png', fridge: true, snack: true },
    cake: { name: '草莓蛋糕', img: 'images/餐廳/91_strawberrycake_dish.png', fridge: true, snack: true },
    grilledFish: { name: '烤魚片', img: 'images/道具/烤魚片-金黃版.png', from: 'sashimi' },
    grilledLoofah: { name: '烤絲瓜', img: 'images/道具/烤絲瓜.png', from: 'loofah' },
    burnt: { name: '烤焦的菜', img: 'images/餐廳/慶功宴/dish-burnt.png' },
  },
  stoveImg: 'images/餐廳/慶功宴/icon-stove.png',
  // 角色說的話都在 data/dialogues.js（對話編輯器「慶功宴」分頁，party 開頭的格子）；這裡只剩系統提示
  lines: {
    wrongFlash: '裝錯了',   // 送錯餐時，被送餐的人頭上跳的提示
    refuseNotice: '阿瓦倫拒絕你送的餐點',
    sneakNotice: '克莉思跑去開冰箱了！',
  },
};
