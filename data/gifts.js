/* 送禮與好感度資料
   ・在基地裡找角色說話（Space），對話框會出現「🎁 送禮」，把背包裡的零食、飲料送給他。
   ・每次回到基地，每個人最多收 GIFTS_PER_VISIT 次禮物。
   ・想改誰喜歡什麼，改這個檔案；收到禮物、委託時說的話在「對話編輯器」的「送禮與委託」（data/dialogues.js）。
   ・商品 id 對照（data/supplies.js）：
     補給（不能送）：firstaid 急救包、almond-water 杏仁水
     零食：little-noodles 小學麵、cadina 卡迪這、corn-snack 可喜果、kuai-kuai 好乖、oyster-omelet 阿子煎、
           fish-snack 南海鱈魚香絲、cream-puff 美美小泡芙、spicy-snack 真有味、shrimp-snack 蝦未生、cola 口客
     飲料：water 少喝水、papaya-milk 木瓜牛奶、tea 玉茶元、sarsaparilla 白松沙士、
           tea-collection 吃冰室茶集、asparagus-juice 聿聿蘆筍汁、vegetable-juice 波蜜果菜汁、
           pure-tea 純喫茶、milk-tea MY香奶茶、tomato-soda 番茄西打 */

// 好感度等級：達到 need 點就升到這一級
const FAVOR_LEVELS = [
  { need: 0,   name: '陌生' },
  { need: 20,  name: '熟悉' },
  { need: 50,  name: '信任' },
  { need: 100, name: '羈絆' },
];
// 每種反應加幾點好感
const GIFTS_PER_VISIT = 3;   // 每次回到基地，每個人能收幾次禮物
const GIFT_POINTS = { love: 10, like: 6, normal: 3, dislike: -2 };
const GIFT_REACTION = {
  love:    { label: '最愛',   icon: '💖' },
  like:    { label: '喜歡',   icon: '😊' },
  normal:  { label: '普通',   icon: '🙂' },
  dislike: { label: '不喜歡', icon: '😣' },
  refuse:  { label: '不收',   icon: '🙅' },   // GIFT_PREFS 的 refuse：拒收，東西退回
};

// ---- 今日想吃委託 ----
// 每次從戰鬥回到基地，從整個基地（每一層樓）的人裡隨機 min～max 位，說想吃某樣零食飲料（頭上冒出圖示）。
// 只收某幾樣的人（GIFT_PREFS 的 only）只會想要那幾樣：塔納＝少喝水、柯林＝好乖。
// 照他說的送：好感度 ×favorMul，還會給那段回憶的鑰匙（REQUEST_SHARDS 裡的人，第一次）或異質碎片（其他人、或鑰匙已經拿過了，數量 crystals）。
const REQUEST_RULES = { min: 1, max: 3, favorMul: 2, crystals: 15 };
// 誰給哪一段回憶（寫的是碎片 id，對應的鑰匙在 data/items.js 的 MEMORY_KEYS）：完成委託直接給鑰匙；鑰匙已經有了就改給異質碎片
const REQUEST_SHARDS = {
  theonie: 'burning-shard', red: 'pure-shard', noah: 'warm-shard', avaren: 'black-shard', luther: 'power-shard',
  colyn: 'devotion-shard', ash: 'quiet-shard', eldrin: 'regret-shard',
  // 克莉思不給回憶碎片，完成委託給異質碎片
  // 溫特（精神的鑰匙）是玩家自己，不會透過委託拿到：捷運入口都解封後打破異質核心才會掉（js/core-clear.js）
};
// 想吃的時候說的話、完成委託把鑰匙交給溫特時說的話：在「對話編輯器」的「送禮與委託」（requestAsk、requestReward）

// 每個角色的喜好。沒列在 love／like／dislike 裡的東西都算「普通」。
// only：零食飲料只收這幾樣（禮物選單只列出這些；沒寫＝什麼都收；服飾不受影響）。
// refuse：不收的東西（服飾也可以）：送了他會拒收（說「對話編輯器」的「拒收禮物」台詞），東西留在你身上、不算次數。沒列在這裡的角色也能送禮（全部算普通），溫特（玩家）除外。
// 收到禮物時說的話在「對話編輯器」的「送禮與委託」（giftLove／giftLike／giftNormal／giftDislike／giftCostume）；沒寫就不說。
const GIFT_PREFS = {
  red: {
    love: ['kuai-kuai', 'cola', 'spicy-snack'], like: ['little-noodles', 'corn-snack', 'tomato-soda', 'cadina'], dislike: ['asparagus-juice'],
  },
  theonie: {
    love: ['tea-collection', 'papaya-milk'], like: ['pure-tea', 'cream-puff', 'tea'], dislike: ['little-noodles', 'kuai-kuai'],
  },
  amber: {
    love: ['water'], like: ['pure-tea', 'vegetable-juice', 'corn-snack'], dislike: ['cola', 'spicy-snack'],
  },
  avaren: {
    love: ['cream-puff', 'papaya-milk'], like: ['kuai-kuai', 'milk-tea'], dislike: ['sarsaparilla', 'tomato-soda'],
  },
  luther: {
    love: ['spicy-snack', 'oyster-omelet'], like: ['shrimp-snack', 'cola'], dislike: ['cream-puff'],
  },
  eldrin: {
    love: ['vegetable-juice', 'asparagus-juice'], like: ['water', 'pure-tea'], dislike: ['cola', 'spicy-snack'],
  },
  chris: {
    love: ['milk-tea', 'cadina'], like: ['cola', 'corn-snack', 'shrimp-snack'], dislike: ['water', 'asparagus-juice'],
  },
  tino: {
    love: ['fish-snack'], like: ['milk-tea', 'papaya-milk', 'shrimp-snack'], dislike: ['sarsaparilla', 'tomato-soda'],
  },
  claire: {
    love: ['cream-puff', 'tea-collection'], like: ['milk-tea', 'papaya-milk', 'kuai-kuai'], dislike: ['sarsaparilla'],
  },
  muomn: {   // 2026-11-27 問卷選「Claude 決定」：忙到沒空吃飯的文書＋疏導，愛甜的奶茶、方便吃的點心
    love: ['milk-tea', 'cream-puff'], like: ['papaya-milk', 'corn-snack', 'tea'], dislike: ['spicy-snack'],
  },
  noah: {
    love: ['pure-tea', 'tea'], like: ['oyster-omelet'], dislike: ['spicy-snack'],
  },
  ash: {
    // 亞許總是說「都可以」，其實偷偷喜歡木瓜牛奶（連他自己都沒發現）
    love: ['papaya-milk'], like: [], dislike: [],
  },
  taana: {
    only: ['water'], love: ['water'], like: [], dislike: [], refuse: ['bear-hood', 'minnie-ribbon'],   // 塔納只收少喝水；服飾都收，除了熊熊頭套、鼠耳蝴蝶結
  },
  colyn: {
    only: ['kuai-kuai'], love: ['kuai-kuai'], like: [], dislike: [],   // 柯林只收好乖
  },
  // 以下還沒設定喜好（全部算普通）
  eden: { love: [], like: [], dislike: [] },
  salem: { love: [], like: [], dislike: [] },
  ball: { love: [], like: [], dislike: [] },
  rowan: { love: [], like: [], dislike: [] },
  cael: { love: [], like: [], dislike: [] },
  saku: { love: [], like: [], dislike: [] },
  kakuma: { love: [], like: [], dislike: [] },
};
