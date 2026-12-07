/* 支線任務：應變中心派發的指令（由「🏅 獎勵編輯器」的「📋 應變中心支線」匯出，也可以直接改這裡）
   ・不用自己承接：回到應變中心時，有空的欄位就由通訊員（艾德林；兵分兩路時是溫特）走過來報告新指令。
   ・同時進行中的指令最多 SIDE_QUEST_RULES.maxActive 個；照下面清單的順序派發，after 那一區控制了才會派。
   ・出擊時自動算進度；做完回到應變中心，通訊員報告完成並直接發獎勵（不用再去作戰桌領）。
   ・作戰桌的「支線」分頁、T-Pad 的「任務」App 只能看進度，也可以「退回指令」（退回的排到最後，之後還會再派）。
   ・回憶任務不用寫在這裡：拿到某人的回憶碎片時，作戰桌會自動多出「○○的回憶」（data/items.js 的 MEMORY_KEYS）。

   每個指令的欄位：
   ・id：英文代號（不要重複，改了之後舊進度會不見）
   ・name：任務名稱；from：派發單位（顯示用，例如「應變中心」「研究組」）
   ・after：主線哪一區（data/missions.js 的區域 id）控制之後才派；空白＝一開始就會派
   ・brief：派發時通訊員說的話（一行一句，依序說）；done：完成回報時說的話
       台詞裡可以寫 {name}＝任務名稱、{count}＝目標數量；稱呼部隊長的地方寫 {call}（溫特報告時自動換成「艾德林」）
       沒寫台詞就用預設的一句
   ・goal：目標
       { type: 'kill', monster: 'slime', count: 10 }      打倒怪物（monster 是怪物 id，data/monsters.js；不寫＝任何怪物）
       { type: 'openCap', count: 3 }                       打開順順宮帽
       { type: 'breakOre', count: 2 }                      破壞異質礦
       { type: 'breakCore', count: 2 }                     打碎異質核心
       { type: 'winWith', member: 'theonie', count: 1 }    帶某位隊員出擊並打贏（不寫 member＝打贏任何一張戰鬥地圖）
       text：清單上顯示的目標文字
   ・reward：獎勵 { money: 經費（存進錢包）, crystals: 異質碎片, items: { 物品id: 數量 } }
*/
const SIDE_QUEST_RULES = { "maxActive": 3 };

const SIDE_QUESTS = [
  {
    "id": "slime-sweep", "name": "史萊姆大掃除", "from": "應變中心", "after": "",
    "brief": ["{call}應變中心派了支線任務下來：地下街的史萊姆越來越多，請順手清掉 {count} 隻。"],
    "done": ["{call}「{name}」完成了，應變中心撥下獎勵。"],
    "goal": { "type": "kill", "monster": "slime", "count": 10, "text": "打倒史萊姆" },
    "reward": { "money": 0, "crystals": 20, "items": { "kuai-kuai": 1 } }
  },
  {
    "id": "cap-hunt", "name": "黑暗裡的帽子", "from": "應變中心", "after": "y1",
    "brief": ["{call}巡邏隊回報，黑暗裡有會發光的帽子。應變中心要我們打開 {count} 頂查清楚。"],
    "done": ["{call}帽子的調查完成了，「{name}」的獎勵撥下來了。"],
    "goal": { "type": "openCap", "count": 3, "text": "打開順順宮帽" },
    "reward": { "money": 0, "crystals": 25, "items": { "water": 1 } }
  },
  {
    "id": "ore-sample", "name": "異質礦的樣本", "from": "研究組", "after": "y1",
    "brief": ["{call}研究組透過應變中心提出需求：想要異質礦的樣本，請弄碎 {count} 顆。"],
    "done": ["{call}研究組收到樣本了，「{name}」的獎勵撥下來了。"],
    "goal": { "type": "breakOre", "count": 2, "text": "破壞異質礦" },
    "reward": { "money": 0, "crystals": 30, "items": {} }
  },
  {
    "id": "prove-it", "name": "實戰評估：希奧妮", "from": "應變中心", "after": "k56",
    "brief": ["{call}應變中心要做希奧妮的實戰評估，請帶她出擊並打贏一場。"],
    "done": ["{call}希奧妮的實戰評估通過了，「{name}」的獎勵撥下來了。"],
    "goal": { "type": "winWith", "member": "theonie", "count": 1, "text": "帶希奧妮出擊並獲勝" },
    "reward": { "money": 0, "crystals": 20, "items": { "tea-collection": 1 } }
  }
];
