/* 異質核心掉什麼（遊戲 js/core-clear.js、地圖編輯器都讀這一份）
   ・異質鑰匙：預設不掉。地圖要掉的話，在地圖編輯器「異質核心」那一區設定（存在地圖資料的 coreKeys）：
       { mode: 'all' }                         這張圖每顆核心都掉一把（例：新手教學）
       { mode: 'boss', bosses: ['elite', …] }  只有勾選的 BOSS 守著（或自己帶著）的核心才掉一把
     這張圖的封鎖捷運入口都解封了，就不再掉（解封是永久的，重打不會一直刷到鑰匙）。
   ・沒掉異質鑰匙的核心：掉溫特的「精神的鑰匙」，整個遊戲累計掉滿 spiritMax 把就不再掉（最終關卡的核心不掉）。
   ・每顆核心破掉都會在地上噴出 shards 個異質碎片（再乘遊戲難度的結晶倍率），走過去按空白鍵撿。 */
const CORE_DROPS = { shards: 100, spiritMax: 5 };
// 可以勾選的 BOSS（程式裡的代號 → 編輯器顯示的名字）；代號由 js/boss-core-link.js 標在核心上
const CORE_KEY_BOSSES = {
  elite: '鳥頭大隊長（菁英王）',
  bigSlime: '大史萊姆',
  capKing: '大夯吉寶',
  pearlElder: '珍珠大童',
  fishKing: '魚頭王',
  poolBoss: '池核 BOSS（巨大比基尼小丑魚）',
  mothBoss: '人面蝶后',
  loofahQueen: '絲瓜女王',
  bananaEmperor: '金蕉皇帝',
  milkfishKing: '虱目魚王',
};
