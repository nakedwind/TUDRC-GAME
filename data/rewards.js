/* 獎勵設定（由「🏅 獎勵編輯器」匯出）：經費＝錢（$）、碎片＝異質碎片。0＝不給。
   ・bosses：BOSS 特別獎金。在任務地圖討伐後，回應變中心由通訊員報告並入帳（每次討伐都給，重新出擊再打倒可以再領；js/missions.js）
       flag＝怪物身上用來認出這隻 BOSS 的標記（程式用，不要改）；台詞在對話編輯器「報告任務」的 bounty_id（{money}＝經費、{crystals}＝碎片）
   ・zones：區域控制獎勵。每次徹底控制都給（核心全破＋異質體全部清光；只打破核心不給；新手區看完救援劇情那次也算），重新出擊再徹底控制一次可以再領；回應變中心由通訊員報告並存進錢包，台詞在對話編輯器「報告任務」的 zoneReward_區域id
   ・allZones：全區控制獎勵。作戰桌上所有區域都控制了，再多給一次（一樣由通訊員報告，台詞 zoneReward_all）；againZone＝之後重新部署、再次徹底控制這一區也再給一次（沒寫＝只給第一次）
   ・entryFunds：第一次進入的作戰經費（地圖 id → 經費）。每張戰鬥地圖第一次進去時撥一次（js/maploader.js 讀；沒寫的地圖才用地圖編輯器「規則」裡舊的經費）
   ・party：慶功宴士氣補助。每次辦完整一場都有（提早結束就沒有），看全場平均滿意程度：由上往下找，到 min（%）以上就發 money，艾德林在結算說 line（{money}＝金額）；js/party.js */
const REWARDS_DATA = {
  "bosses": [
    { "id": "bird", "name": "鳥頭大隊長", "flag": "elite", "money": 2500, "crystals": 0 },
    { "id": "capKing", "name": "順順宮主", "flag": "capKingLord", "money": 3000, "crystals": 0 },
    { "id": "pearl", "name": "珍珠大童", "flag": "pearlBoss", "money": 3000, "crystals": 0 },
    { "id": "bigSlime", "name": "大史萊姆", "flag": "bigSlime", "money": 1000, "crystals": 0 },
    { "id": "loofahQueen", "name": "絲瓜女王", "flag": "loofahQueen", "money": 4000, "crystals": 0 },
    { "id": "bananaEmperor", "name": "金蕉皇帝", "flag": "bananaEmperor", "money": 4000, "crystals": 0 },
    { "id": "gourdKing", "name": "葫蘆猴王", "flag": "gourdKing", "money": 4000, "crystals": 0 },
    { "id": "mothBoss", "name": "人面蝶后", "flag": "mothBoss", "money": 5000, "crystals": 0 },
    { "id": "milkfishKing", "name": "虱目魚王", "flag": "milkfishKing", "money": 5000, "crystals": 0 },
    { "id": "ratKing", "name": "花蓮老鼠王", "flag": "ratKing", "money": 5000, "crystals": 0 },
    { "id": "poolBoss", "name": "巨大比基尼小丑魚", "flag": "poolBoss", "money": 4000, "crystals": 0 },
    { "id": "fishKing", "name": "魚頭王", "flag": "fishKing", "money": 4000, "crystals": 0 }
  ],
  "zones": {
    "y25_entry": {
      "money": 300,
      "crystals": 100
    },
    "y1": {
      "money": 500,
      "crystals": 200
    },
    "k56": {
      "money": 1000,
      "crystals": 300
    },
    "f307": {
      "money": 2000,
      "crystals": 400
    },
    "r89": {
      "money": 2000,
      "crystals": 400
    },
    "pool": {
      "money": 2000,
      "crystals": 400
    },
    "b56": {
      "money": 1000,
      "crystals": 300
    },
    "g11": {
      "money": 1000,
      "crystals": 300
    },
    "o666": {
      "money": 1000,
      "crystals": 300
    }
  },
  "entryFunds": {
    "y1": 5000,
    "map_mr4mbd88": 5000,
    "map_mv1bzur4": 5000,
    "map_a46c5e1a-9802-4db5-a3b9-486b4649c206": 4000,
    "map_mvtnqrs7": 4000,
    "map_mvvdbiyx": 4000,
    "map_mvxz356e": 4000,
    "map_mw2dn6re": 5000,
    "map_mwizzi7s": 3000,
    "map_mwm655e8": 3000,
    "map_691cf40a-884b-423d-b1df-beef88b16f00": 3000,
    "map_89aacb92-4b89-47ec-a76b-0908972d3fdf": 5000,
    "map_w118_deep_test": 5000,
    "map_f839e4e7-8234-4eed-9e74-8816d546689c": 5000,
    "map_0de3ea19-d433-46e1-a33f-1660d34da1de": 5000
  },
  "allZones": { "money": 10000, "crystals": 1000, "againZone": "deep" },
  "party": { "tiers": [
    { "min": 75, "money": 1500, "line": "大家的士氣很好，上面撥了一筆士氣補助下來，{money} 元已經存進經費了。" },
    { "min": 45, "money": 500, "line": "上面撥了士氣補助下來，{money} 元已經存進經費了。下次大家再開心一點，說不定會更多喔。" },
    { "min": 0, "money": 200, "line": "上面還是撥了一點士氣補助，{money} 元已經存進經費了。下次我們再多準備一點吧。" }
  ] }
};
// 遊戲和對話編輯器讀這個名字（js/missions.js、js/dialogue-editor.js）
const BOSS_BOUNTIES = REWARDS_DATA.bosses;
