/* 支線任務：應變中心派發的指令（由「🏅 獎勵編輯器」的「📋 應變中心支線」匯出，也可以直接改這裡）
   ・承接：回到應變中心時，有空的欄位，通訊員（艾德林；兵分兩路時是溫特）頭上會有📋、走過來找溫特；對話最後問要不要聽支線，選「聽取指令」才派發。
   ・同時進行中的指令最多 SIDE_QUEST_RULES.maxActive 個；照下面清單的順序派發，after 那一區控制了才會派。
   ・出擊時自動算進度；做完回到應變中心，一樣選「聽取回報」，通訊員報告完成並直接發獎勵（不用再去作戰桌領）。
   ・作戰桌的「支線」分頁、T-Pad 的「任務」App 只能看進度，也可以「退回指令」（退回的排到最後，之後還會再派）。
   ・回憶任務不用寫在這裡：拿到某人的回憶碎片時，作戰桌會自動多出「○○的回憶」（data/items.js 的 MEMORY_KEYS）。

   每個指令的欄位：
   ・id：英文代號（不要重複，改了之後舊進度會不見）
   ・name：任務名稱；from：派發單位（例如「管理局」「研究組」；圖示和顏色在 SIDE_QUEST_ISSUERS）
   ・after：主線哪一區（data/missions.js 的區域 id）控制之後才派；空白＝一開始就會派
   ・brief：派發時通訊員說的話（一行一句，依序說）；done：完成回報時說的話
       台詞裡可以寫 {name}＝任務名稱、{count}＝目標數量；稱呼溫特的地方寫 {call}（艾德林報告時是「隊長，」；溫特報告時自動換成「艾德林，」）
       沒寫台詞就用預設的一句
   ・goal：目標
       { type: 'kill', monster: 'slime', count: 10 }      打倒怪物（monster 是怪物 id，data/monsters.js；不寫＝任何怪物）
       { type: 'openCap', count: 3 }                       打開順順宮帽
       { type: 'breakOre', count: 2 }                      破壞異質礦
       { type: 'breakCore', count: 2 }                     打碎異質核心
       { type: 'winWith', member: 'theonie', count: 1 }    帶某位隊員出擊並打贏（不寫 member＝打贏任何一張戰鬥地圖）
       { type: 'winWithout', member: 'avaren', count: 2 }  不帶某位隊員出擊並打贏
       { type: 'winAt', mission: 'k56', count: 3 }         在某一區（data/missions.js 的區域 id）打贏
       { type: 'noDown', count: 1 }                        整場沒有隊員倒下並打贏
       { type: 'deliver', item: 'sashimi', count: 5 }      繳交物品（帶在身上回應變中心，回報時從背包扣掉）
       text：清單上顯示的目標文字
   ・reward：獎勵 { money: 經費（存進錢包）, crystals: 異質碎片, items: { 物品id: 數量 } }

   SIDE_QUEST_ISSUERS：派發單位的圖示（emoji）和顏色，作戰桌、T-Pad 的支線前面會顯示；沒列到的單位用📋
*/
const SIDE_QUEST_RULES = { "maxActive": 3 };

const SIDE_QUEST_ISSUERS = {
  "應變中心": { "icon": "📋", "color": "#8fd3ff" },
  "管理局": { "icon": "🏛️", "color": "#e07a7a" },
  "研究組": { "icon": "🔬", "color": "#b48cff" },
  "醫療組": { "icon": "🩺", "color": "#7fe0a0" },
  "後勤組": { "icon": "📦", "color": "#f0b25a" }
};

const SIDE_QUESTS = [
  {
    "id": "slime-sweep", "name": "史萊姆大掃除", "from": "應變中心", "after": "",
    "brief": ["{call}應變中心派了支線任務下來：地下街的史萊姆越來越多，請順手清掉 {count} 隻。"],
    "done": ["{call}「{name}」完成了，應變中心撥下獎勵。"],
    "goal": { "type": "kill", "monster": "slime", "count": 50, "text": "打倒史萊姆" },
    "reward": { "money": 500, "crystals": 50, "items": { "kuai-kuai": 1 } }
  },
  {
    "id": "cap-hunt", "name": "能得冠軍的帽子", "from": "應變中心", "after": "y1",
    "brief": ["{call}巡邏隊回報，黑暗裡有會發光的帽子。應變中心要我們打開 {count} 頂查清楚。"],
    "done": ["{call}帽子的調查完成了，「{name}」的獎勵撥下來了。"],
    "goal": { "type": "openCap", "count": 10, "text": "打開順順宮帽" },
    "reward": { "money": 500, "crystals": 50, "items": { "water": 1 } }
  },
  {
    "id": "ore-sample", "name": "異質礦的樣本", "from": "研究組", "after": "y1",
    "brief": ["{call}研究組透過應變中心提出需求：想要異質礦的樣本，請弄碎 {count} 顆。"],
    "done": ["{call}研究組收到樣本了，「{name}」的獎勵撥下來了。"],
    "goal": { "type": "breakOre", "count": 10, "text": "破壞異質礦" },
    "reward": { "money": 300, "crystals": 100, "items": {} }
  },
  {
    "id": "containment-watch", "name": "收容觀察", "from": "管理局", "after": "y1",
    "brief": ["{call}管理局來了指令……他們要評估「觀察對象」在實戰中有沒有實際作用。", "請帶阿瓦倫出擊，打贏 {count} 場。……他們到現在還是只叫他「觀察對象」。"],
    "done": ["{call}管理局收到報告了。只回了一句「觀察對象具備作戰價值」。", "……阿瓦倫明明一直都很努力。獎勵倒是撥下來了。"],
    "goal": { "type": "winWith", "member": "avaren", "count": 1, "text": "帶阿瓦倫出擊並獲勝" },
    "reward": { "money": 2000, "crystals": 0, "items": { "anomaly-firstaid": 1 } }
  },
  {
    "id": "nutrition-lunch", "name": "營養午餐", "from": "醫療組", "after": "y1",
    "brief": ["{call}醫療組說，地下街的虱目魚小子掉下來的虱目魚肚似乎很有營養價值，他們希望有幾片樣本來研究看看。", "請取得3片虱目魚肚給醫療組吧！"],
    "done": ["{call}虱目魚肚交給醫療組了，他們很開心，似乎虱目魚肚有特別的療效呢！"],
    "goal": { "type": "deliver", "item": "milkfish-belly", "count": 3, "text": "繳交虱目魚肚" },
    "reward": { "money": 0, "crystals": 0, "items": { "firstaid": 5 } }
  },
  {
    "id": "core-slice", "name": "核心切片", "from": "研究組", "after": "y1",
    "brief": ["{call}研究組想研究異質核心碎掉時的反應，拜託我們再打碎 {count} 顆核心。", "他們說越大顆越好……我覺得他們有點太興奮了。"],
    "done": ["{call}研究組拿到核心的數據了，說這是「劃時代的發現」。", "獎勵是一大包異質碎片。"],
    "goal": { "type": "breakCore", "count": 2, "text": "打碎異質核心" },
    "reward": { "money": 0, "crystals": 250, "items": {} }
  },
  {
    "id": "tool-recovery", "name": "工具回收", "from": "後勤組", "after": "y1",
    "brief": ["{call}後勤組說，異質礦裡常常卡著以前留下的工具零件。", "請破壞 {count} 顆異質礦，順便幫他們把零件回收回來。"],
    "done": ["{call}後勤組把零件修好了，分了兩個工具箱給我們。", "他們說「省下來的都是經費」。"],
    "goal": { "type": "breakOre", "count": 5, "text": "破壞異質礦" },
    "reward": { "money": 0, "crystals": 0, "items": { "toolbox": 5 } }
  },
  {
    "id": "no-heroics", "name": "防止增加更多傷員", "from": "醫療組", "after": "y1",
    "brief": ["{call}醫療組要我轉達：病床不是給你們輪流躺的。", "下一場出擊，請讓所有隊員都平安撐到最後。"],
    "done": ["{call}醫療組很滿意，說「早該這樣了」。", "這些是給大家的獎勵，下次也要這樣。"],
    "goal": { "type": "noDown", "count": 1, "text": "沒有隊員倒下並獲勝" },
    "reward": { "money": 0, "crystals": 0, "items": { "anomaly-firstaid": 1, "firstaid": 5 } }
  },
  {
    "id": "data-shortage", "name": "數據不足", "from": "管理局", "after": "y1",
    "brief": ["{call}管理局說 Z62區的作戰數據不夠，要我們在那裡打贏 {count} 次。", "沒有說明用途。……照做就是了。"],
    "done": ["{call}Z62區的數據交出去了。管理局撥了一筆經費下來。", "至少錢給得很乾脆。"],
    "goal": { "type": "winAt", "mission": "k56", "count": 3, "text": "在 Z62區地下街獲勝" },
    "reward": { "money": 3000, "crystals": 0, "items": {} }
  },
  {
    "id": "prove-it", "name": "實戰評估：雷德", "from": "應變中心", "after": "k56",
    "brief": ["{call}應變中心要做雷德的實戰紀錄評估，請帶他出擊並打贏一場。"],
    "done": ["{call}雷德的成績評估出來了，中心認為雷德做為小隊長非常盡責！「{name}」的獎勵撥下來了。"],
    "goal": { "type": "winWith", "member": "red", "count": 1, "text": "帶希奧妮出擊並獲勝" },
    "reward": { "money": 0, "crystals": 300, "items": { "tea-collection": 1 } }
  },
  {
    "id": "loofah-survey", "name": "絲瓜生態調查", "from": "研究組", "after": "k56",
    "brief": ["{call}研究組在調查 F307 森林的生態，想知道絲瓜小姐是怎麼長出來的。", "請打倒 {count} 隻，他們要樣本。"],
    "done": ["{call}絲瓜小姐的樣本送到研究組了。", "他們還分了一條絲瓜給我們……應該是普通的絲瓜吧？"],
    "goal": { "type": "kill", "monster": "loofah_lady", "count": 10, "text": "打倒絲瓜小姐" },
    "reward": { "money": 0, "crystals": 100, "items": { "loofah": 5 } }
  },
  {
    "id": "zero-casualty", "name": "零傷亡評估", "from": "管理局", "after": "k56",
    "brief": ["{call}管理局要做部隊的考核：一場出擊，必須要零傷亡。", "做到了有一大筆經費。做不到……他們沒說，但我想不會是好事。"],
    "done": ["{call}零傷亡評估通過了。管理局回覆「表現符合預期」。", "經費撥下來了。大家都辛苦了。"],
    "goal": { "type": "noDown", "count": 1, "text": "零傷亡：沒有隊員倒下並獲勝" },
    "reward": { "money": 3000, "crystals": 0, "items": {} }
  },
  {
    "id": "budget-banana", "name": "預算追加", "from": "後勤組", "after": "k56",
    "brief": ["{call}後勤組說，只要交 {count} 根香蕉，他們就能跟上面申請追加預算。", "……我也不知道香蕉跟預算有什麼關係。總之帶回來就對了。"],
    "done": ["{call}香蕉交給後勤組了。預算真的追加下來了。", "……我還是不知道為什麼。"],
    "goal": { "type": "deliver", "item": "banana", "count": 10, "text": "繳交香蕉" },
    "reward": { "money": 1500, "crystals": 0, "items": {} }
  },
  {
    "id": "moth-scales", "name": "人面蝶鱗粉", "from": "研究組", "after": "k56",
    "brief": ["{call}研究組想要人面蝶翅膀上的鱗粉，說可能跟隊員的汙染有關。", "請打倒 {count} 隻人面蝶。小心別吸進太多粉。"],
    "done": ["{call}鱗粉的分析開始了。研究組說有結果會再通知。", "這是先給我們的謝禮。"],
    "goal": { "type": "kill", "monster": "human_face_butterfly", "count": 8, "text": "打倒人面蝶" },
    "reward": { "money": 500, "crystals": 200, "items": {} }
  }
];
