/* 送禮與好感度資料（用「💗 好感編輯器」改，按「💾 存到專案」會整份重寫；手動改也可以，但註解會被編輯器蓋掉）
   ・在基地裡找角色說話（Space），對話框會出現「🎁 送禮」，把背包裡的零食、飲料送給他。
   ・送一次禮之後，同一個人要等 GIFT_COOLDOWN 秒才能再收（現實時間，關遊戲也會倒數）。
   ・收到禮物、委託時說的話在「對話編輯器」的「送禮與委託」（data/dialogues.js）。
   ・商品 id 對照（data/supplies.js）：
     補給（不能送）：firstaid 急救包、almond-water 杏仁水
     零食：little-noodles 小學麵、cadina 卡迪這、corn-snack 可喜果、kuai-kuai 好乖、oyster-omelet 阿子煎、
           fish-snack 南海鱈魚香絲、cream-puff 美美小泡芙、spicy-snack 真有味、shrimp-snack 蝦未生、cola 口客
     飲料：water 少喝水、papaya-milk 木瓜牛奶、tea 玉茶元、sarsaparilla 白松沙士、
           tea-collection 吃冰室茶集、asparagus-juice 聿聿蘆筍汁、vegetable-juice 波蜜果菜汁、
           pure-tea 純喫茶、milk-tea MY香奶茶、tomato-soda 番茄西打 */

// 好感度等級：達到 need 點就升到這一級
// color：這一級在遊戲裡顯示的顏色（對話框的好感度名稱、進度條）
// bonus：到這一級，這位隊員一起出勤時的加成（0.05＝5%；不是一級一級疊加，寫多少就是多少）
//   atk 攻擊、spd 攻速、def 防禦、hp 生命上限、calm 負荷累積變慢（嚮導是疏導量增加）；怎麼算在 js/favor-bonus.js
const FAVOR_LEVELS = [
  { need: 0, name: "陌生", color: "#a9b6c6", bonus: {} },
  { need: 20, name: "熟悉", color: "#7fd6a0", bonus: { atk: 0.03, hp: 0.05 } },
  { need: 50, name: "信任", color: "#6fb8ff", bonus: { atk: 0.05, spd: 0.03, def: 0.03, hp: 0.1 } },
  { need: 75, name: "親近", color: "#c79bff", bonus: { atk: 0.08, spd: 0.05, def: 0.05, hp: 0.15, calm: 0.05 } },
  { need: 100, name: "羈絆", color: "#ffcf5a", bonus: { atk: 0.1, spd: 0.1, def: 0.1, hp: 0.15, calm: 0.1 } },
];
// 角色專屬等級：這些角色比別人多幾級（接在上面共用等級的後面），寫法跟上面一樣；例如雷德多一級「特別」
// 升到專屬等級後，找他說話改說對話編輯器的「平常說話・第四階段」
const FAVOR_EXTRA_LEVELS = {
  red: [{ need: 120, name: "特別", color: "#ff7ab8", bonus: { atk: 0.2, spd: 0.15, def: 0.15, hp: 0.15, calm: 0.15 } }],
};
const GIFT_COOLDOWN = 300;   // 送一次禮後，要等幾秒才能再送給同一個人（300＝5 分鐘；0＝不用等）
// 找他說話的「平常說話」分階段：好感度 talk2 以上說「平常說話・第二階段」、talk3 以上說「第三階段」（台詞在對話編輯器）
//   newChance：升階後有多少機率說「目前這一階段」的台詞（0.7＝70%），其他時候混著說以前階段的；沒寫台詞的階段會跳過
const FAVOR_TALK_TIERS = { talk2: 35, talk3: 75, newChance: 0.6 };
// 好感度解鎖技能：技能樹右下角的兩格輔助技能，好感度到這個點數才解鎖（解鎖後一樣要花異質碎片培養）；解鎖時右上角跳提示卡
//   aux-1＝輔助技能 1、aux-2＝輔助技能 2
const FAVOR_SKILL_UNLOCK = {"aux-1":50,"aux-2":80};
// 戰鬥裡的互動加好感（到上限就不再增加）：revive＝用異質急救包救回倒下的隊員、calm＝溫特疏導讓暴走的隊員恢復
//   zone＝區域控制（打破核心）跳結算畫面時、full＝異質體全部清光（徹底控制）跳結算畫面時：這次出勤的隊員都加（一次清光就兩項一起加）；只算任務地圖
//   救人、疏導加到時右上角跳「○○ 對你的好感度 +N」，結算的寫在結算畫面上；0＝這一項不加
//   meal＝邀請一起去餐廳吃飯，對方吃完那一盤時加（頭上冒「💗 +N」）
//   ballPlay＝跟球球玩丟球，一次玩滿 1 分鐘時加（js/ball-play.js）
const FAVOR_BATTLE = { revive: 3, calm: 2, zone: 3, full: 5, meal: 2, ballPlay: 2 };
// 隊員主動找溫特（js/favor-reach.js）：誰傳私訊、傳什麼、群組聊天在 data/rine.js（📱 RINE編輯器）；打招呼的人寫在 greet.who，台詞在對話編輯器「👋 打招呼」
//   msg＝T-Pad「訊息」私聊：出勤回到基地時，有私訊聊天室、好感度 minFavor 以上的人可能傳訊息來。剛發生的事（救了他、疏導他、溫特倒下、送過禮、一起出勤）有 event 的機率傳那件事的訊息；
//        沒事時有 daily ×（好感度 ÷ 100）的機率傳日常訊息；一次回基地最多 max 則，回來後 delay 秒（最少、最多）之間陸續收到
//   greet＝在基地主動跑來溫特旁邊打招呼、送小禮物：who 名單裡、好感度 minFavor 以上的人，每 every 秒抽一次、chance 的機率有人來；兩次打招呼至少隔 gap 秒、同一個人至少隔 cooldown 分鐘；
//        跑到溫特旁邊等 wait 秒，這段時間找他說話就收到小禮物：giftChance 的機率給一樣零食飲料（多半是他自己喜歡的），其他時候給 crystals 個異質碎片
const FAVOR_REACH = { msg: { minFavor: 50, event: 0.8, daily: 0.5, max: 2, delay: [4,40] }, greet: { who: ["red","amber","claire","muomn","eldrin","noah","luther","chris","colyn"], minFavor: 35, every: 8, chance: 0.15, gap: 120, cooldown: 20, wait: 15, giftChance: 0.6, crystals: 10 } };
// 每種反應加幾點好感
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
// 只收某幾樣的人（GIFT_PREFS 的 only）只會想要那幾樣。
// 照他說的送：好感度 ×favorMul，再給一樣獎勵：giftChance 的機率給禮物（下面的 REQUEST_GIFTS／REQUEST_GIFT_POOL），其他時候給 crystals 個異質碎片。
// 背包放不下禮物時改給異質碎片。
const REQUEST_RULES = { min: 3, max: 8, favorMul: 2, crystals: 30, giftChance: 0.5 };
// 完成委託給的禮物：寫在這裡的人固定給這一樣（物品 id，data/items.js、data/supplies.js）；沒寫的人從 REQUEST_GIFT_POOL 隨機抽一樣
const REQUEST_GIFTS = { eldrin: "firstaid", noah: "toolbox", avaren: "storage-locker-key", red: "battery", taana: "almond-water", colyn: "adrenaline" };
const REQUEST_GIFT_POOL = ["eye-drops","graffiti","grilled-milkfish-belly","grilled-fish-slice","grilled-banana","grilled-loofah","roasted-egg","battery","youyou-card","toolbox","almond-water","firstaid","adrenaline"];
// 想吃的時候說的話、完成委託交給溫特東西時說的話：在「對話編輯器」的「送禮與委託」（requestAsk、requestReward）

// ---- 回憶鑰匙 ----
// 好感度每跨過一個門檻，那個人就交給溫特一把他的回憶鑰匙（送禮、委託都算；每個門檻只給一次）。開一扇記憶之門會用掉一把鑰匙。
// 鑰匙交出時說的話：對話編輯器「送禮與委託」的 requestKey。溫特是玩家自己，不在這裡（精神的鑰匙另外拿，見 js/core-clear.js）。
const KEY_FAVOR_STEPS = [15,30,45,60,75];
// 個人門檻：記憶之門比較多的人自己一組（有列在這裡的人用這組，沒列的照上面那組）
const KEY_FAVOR_STEPS_BY = { eldrin: [15,30,45,60,75,90], colyn: [30,60] };
// 誰給哪一把鑰匙（鑰匙 id 在 data/items.js 的 MEMORY_KEYS）
const KEY_GIVERS = { eldrin: "regret-key", red: "pure-key", avaren: "black-key", colyn: "devotion-key" };

// 每個角色的喜好。沒列在 love／like／dislike 裡的東西都算「普通」。
// only：零食飲料只收這幾樣（禮物選單只列出這些；沒寫＝什麼都收；服飾不受影響）。
// refuse：不收的東西（服飾也可以）：送了他會拒收（說「對話編輯器」的「拒收禮物」台詞），東西留在你身上、不算次數。沒列在這裡的角色也能送禮（全部算普通），溫特（玩家）除外。
// note：給開發者看的備註（遊戲不會用到）。
const GIFT_PREFS = {
  red: { love: ["kuai-kuai","cola","spicy-snack","oyster-omelet","tomato-soda"], like: ["little-noodles","corn-snack","cadina"], dislike: ["asparagus-juice"] },
  theonie: { love: ["tea-collection","papaya-milk","tea"], like: ["pure-tea","cream-puff"], dislike: ["little-noodles","kuai-kuai","tomato-soda"] },
  amber: { love: ["water","tea-collection","milk-tea"], like: ["pure-tea","vegetable-juice","corn-snack"], dislike: ["cola","spicy-snack"] },
  avaren: { love: ["cream-puff","papaya-milk","little-noodles"], like: ["kuai-kuai","milk-tea"], dislike: ["sarsaparilla","tomato-soda"] },
  luther: { love: ["spicy-snack","oyster-omelet"], like: ["shrimp-snack","cola"], dislike: ["cream-puff"] },
  eldrin: { love: ["asparagus-juice","water","tea"], like: ["pure-tea","kuai-kuai"], dislike: ["cola","spicy-snack","tomato-soda"] },
  chris: { love: ["milk-tea","cadina"], like: ["cola","corn-snack","shrimp-snack"], dislike: ["water","asparagus-juice"] },
  tino: { love: ["fish-snack"], like: ["milk-tea","papaya-milk","shrimp-snack"], dislike: ["sarsaparilla","tomato-soda"] },
  claire: { love: ["cream-puff","tea-collection"], like: ["milk-tea","papaya-milk","kuai-kuai"], dislike: ["sarsaparilla"] },
  muomn: { love: ["milk-tea","cream-puff"], like: ["papaya-milk","corn-snack","tea"], dislike: ["spicy-snack"], note: "2026-11-27 問卷選「Claude 決定」：忙到沒空吃飯的文書＋疏導，愛甜的奶茶、方便吃的點心" },
  noah: { love: ["pure-tea","tea"], like: ["oyster-omelet"], dislike: ["spicy-snack"] },
  ash: { love: ["papaya-milk"], like: [], dislike: [], note: "亞許總是說「都可以」，其實偷偷喜歡木瓜牛奶（連他自己都沒發現）" },
  taana: { love: ["water"], like: ["kuai-kuai"], dislike: ["asparagus-juice"], refuse: ["bear-hood","minnie-ribbon","wolf-ears","wolf-tail"], note: "塔納只收少喝水；服飾都收，除了熊熊頭套、鼠耳蝴蝶結" },
  colyn: { love: ["kuai-kuai"], like: ["water"], dislike: ["eldrin-maid"] },
  eden: { love: [], like: [], dislike: [] },
  salem: { love: [], like: [], dislike: [] },
  ball: { only: ["water"], love: [], like: [], dislike: [] },
  rowan: { love: [], like: [], dislike: [] },
  cael: { love: [], like: [], dislike: [] },
  saku: { love: [], like: [], dislike: [] },
  kakuma: { love: [], like: [], dislike: [] },
};
