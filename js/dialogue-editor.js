// ============================================================
//  對話編輯器：編輯 data/dialogues.js（所有角色的台詞與說話情境）
// ============================================================
const DIALOGUE_DRAFT_KEY = 'tudrc_dialogues_draft_v1';
const $d = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));

// ---- 情境說明：遊戲在什麼時候用這組台詞 ----
// ordered：找他說話時依序一句一句說完；name：可用 {name}；item：可用 {item}。每一格都只用自己的台詞：沒填就不說話（不會借用別格或「通用台詞」）
// 遊戲裡角色說的每一句話都從這裡來（程式裡不寫台詞）
const SITUATIONS = [
  // 找他說話：有填「第一次見面／平常說話／偶爾閒聊」任何一格，就只用這三格；三格都空才用「找他說話（舊）」（js/game.js 的 openDialogue）
  { group: '找他說話', key: 'firstTalk', label: '第一次見面', ordered: true, when: '第一次走到他旁邊按 <b>Space</b>，會<b>依序</b>一句一句說完（只說一次）。' },
  { group: '找他說話', key: 'talk', label: '平常說話（隨機一句）', when: '見過面之後，每次找他說話<b>隨機說一句</b>。大約<b>四次有一次</b>改抽「偶爾閒聊」。' },
  { group: '找他說話', key: 'chat', label: '偶爾閒聊（隨機一句）', warnEmpty: true,
    when: '見過面之後找他說話，大約<b>四次有一次</b>改說這裡的一句。',
    emptyText: '⚠ 還沒有台詞：抽到這一格（大約四次一次）時他不會說話，在基地裡只會回「……」。' },
  { group: '找他說話', key: 'npc', label: '找他說話（舊的一格）', when: '<b>上面三格都沒填</b>才會用這裡：每次找他說話隨機說一句。上面任何一格有填，這裡就<b>不會用到</b>。' },
  { group: '日常（基地裡）', key: 'idle', label: '閒晃時的頭上泡泡', when: '在基地等安全場景閒晃時，每隔 <b>5～13 秒</b>隨機冒出一句。' },
  { group: '日常（基地裡）', key: 'idleMeal', label: '在食堂閒晃', when: '在 <b>食堂</b>（有餐盤架、打飯台、回收區的地圖）閒晃、吃飯時的頭上泡泡：改說這裡的，<b>不說</b>平常的閒晃台詞。沒填就不說話。' },
  { group: '日常（基地裡）', key: 'mealInvite', label: '接受吃飯邀請', when: '在基地跟他對話、選右邊的「🍽️ 邀請吃飯」時，頭上冒出這一句（隨機一句）。沒填就不說話（照樣跟去吃）。' },
  { group: '日常（基地裡）', key: 'idleSoothe', label: '在疏導室閒晃（負荷高被送來）', when: '負荷 <b>30</b> 以上、回基地時被送到 <b>2F疏導室</b>：改說這裡的泡泡，<b>不說</b>平常的閒晃台詞（每隔 5～13 秒隨機一句）。沒填就不說話。' },
  { group: '日常（基地裡）', key: 'idleHospital', label: '住院時的頭上泡泡', when: '受傷住進 <b>1F醫院</b>（躺病床或在醫院走動）：改說這裡的泡泡，<b>不說</b>平常的閒晃台詞。沒填就不說話。' },
  { group: '日常（基地裡）', key: 'talkHospital', label: '住院中找他說話（睡覺）', when: '他受傷<b>住院</b>時找他說話：打開對話框，他在睡覺，<b>隨機說一句</b>（例如 Zzz……），下一句由系統說還要幾分鐘出院。沒填就只顯示系統那一句。' },
  { group: '送禮與委託', key: 'giftLove', label: '收到最愛的禮物', item: true, when: '在基地送他<b>最愛</b>的零食飲料時，隨機說一句。沒填就不說（對話框只顯示「收下了」的系統訊息）。' },
  { group: '送禮與委託', key: 'giftLike', label: '收到喜歡的禮物', item: true, when: '送他<b>喜歡</b>的東西時，隨機說一句。' },
  { group: '送禮與委託', key: 'giftNormal', label: '收到普通的禮物', item: true, when: '送他<b>普通</b>（沒特別喜歡、也不討厭）的東西時，隨機說一句。' },
  { group: '送禮與委託', key: 'giftDislike', label: '收到不喜歡的禮物', item: true, when: '送他<b>不喜歡</b>的東西時（包括不喜歡的服裝），隨機說一句。' },
  { group: '送禮與委託', key: 'giftCostume', label: '收到服裝', item: true, when: '送他扭蛋轉到的<b>服裝</b>時（收進他的衣櫃，不會馬上換上），隨機說一句（不喜歡的服裝改說「收到不喜歡的禮物」）。' },
  { group: '送禮與委託', key: 'giftAfter', label: '收到禮物後會說的台詞', item: true, when: '<b>備用台詞</b>：收到禮物時，如果上面對應的反應（最愛、喜歡、普通、不喜歡、服裝）<b>沒有填台詞</b>，才改說這句（隨機）。有填就不會說，一次送禮只說一句。沒填就不說。' },
  { group: '送禮與委託', key: 'giftRefuse', label: '拒收禮物', item: true, when: '送他<b>不收</b>的東西時（data/gifts.js 喜好裡的 refuse，例如塔納不收熊熊頭套），他說這句拒絕，東西留在你身上、不算送禮次數。沒填就只顯示「不收」的系統訊息。' },
  { group: '送禮與委託', key: 'requestAsk', label: '委託：想吃東西', item: true, when: '回到基地時他想吃某樣東西（頭上冒圖示），找他說話時<b>先說這一句</b>。沒填就不說（禮物選單裡還是會標「想吃！」）。' },
  { group: '送禮與委託', key: 'requestKey', label: '委託：交給你回憶鑰匙', when: '<b>第一次</b>照他想吃的送了之後，把那段回憶的鑰匙交給溫特時說的話（隨機一句）。只有會給鑰匙的人才用得到（希奧妮、雷德、諾亞、阿瓦倫、路德、柯林、亞許、艾德林）；沒填就用「委託：完成時交給你東西」那句。' },
  { group: '送禮與委託', key: 'requestReward', label: '委託：完成時交給你東西', when: '照他想吃的送了之後，交給溫特異質碎片時說的話（隨機一句）。會給鑰匙的人：第一次說「委託：交給你回憶鑰匙」那句，鑰匙拿過之後才說這句。' },
  { group: '戰鬥中', key: 'battle', label: '出勤時的頭上泡泡', when: '戰鬥地圖中，每隔 <b>11～22 秒</b>隨機冒出一句。' },
  { group: '戰鬥中', key: 'lowSp', label: '嚮導 SP 偏低・頭暈', when: '嚮導 SP 低於 <b>40</b> 時說一句；恢復到 45 以上後可再次觸發。' },
  { group: '戰鬥中', key: 'askFirstAid', label: '嚮導：跟部隊長要急救包', when: '嚮導身上的<b>急救包用完</b>、部隊長背包裡有，而且物資箱沒有（或部隊長比較近）時，走到部隊長旁邊說一句；等著的時候每 <b>9 秒</b>再說一次（js/camp-supply.js 的 CAMP_SUPPLY.ask）。<b>克莉思不說這句</b>，她直接拿（見下面）。' },
  { group: '戰鬥中', key: 'askAlmond', label: '嚮導：跟部隊長要杏仁水', when: '同上，要的是<b>杏仁水</b>（SP 少到可以喝一瓶時才會來要）。' },
  { group: '戰鬥中', key: 'askThanks', label: '嚮導：部隊長給了補給', when: '嚮導跑來要東西、部隊長點他的頭像按「給急救包」「給杏仁水」給他時說一句。' },
  { group: '戰鬥中', key: 'grabBag', label: '嚮導：直接從部隊長背包拿東西', when: '<b>只有克莉思會這樣做</b>（CAMP_SUPPLY.grabbers）：急救包或杏仁水用完時，走到部隊長旁邊直接從背包拿走，同時說這句。其他嚮導填了也不會用。' },
  { group: '戰鬥中', key: 'ultimate', label: '放大招時喊的話', when: '大招冷卻好、<b>放大招的瞬間</b>。' },
  { group: '戰鬥中', key: 'bitten', label: '在黑暗中被咬', when: '待在暗處被 Smiler 咬到、還站得住時。' },
  { group: '戰鬥中', key: 'fogThick', label: '霧變濃了', when: '森林的霧<b>變濃</b>時，站在霧裡的其中一位隊友說一句（霧會隨機變濃、變淡；變濃時隊友看不遠、命中率下降、走路變慢）。' },
  { group: '戰鬥中', key: 'guard', label: '衝去保護部隊長', when: '部隊長被怪物攻擊、他衝過去保護時（每 <b>6 秒</b>最多一次）。' },
  { group: '戰鬥中', key: 'drown', label: '溺水', when: '池核的水漲回來時還待在深水區、沒坐救生圈，<b>每秒扣 1 HP</b>，每隔 <b>6～10 秒</b>喊一句（js/pool-tide.js）。' },
  { group: '戰鬥中', key: 'poolFall', label: '掉進水池', when: '走在深水區旁邊太靠近水邊、或硬往深水走，<b>失足搖晃的那一刻</b>說一句，接著掉進水裡掙扎（js/pool-fall.js）。溫特也可以填。' },
  { group: '戰鬥中', key: 'poolStruggle', label: '被噴進水裡（慌張）', when: '被魚頭王的水柱噴飛、<b>直接掉進深水的那一刻</b>喊一句（js/pool-fall.js）。溫特也可以填。' },
  { group: '戰鬥中・被怪物攻擊', key: 'hurt', label: '一般被打', when: '被怪物打到時<b>有時候</b>說一句（大約一半機率，說完至少隔 <b>7 秒</b>）。數值在 js/mate-hurt-talk.js 的 MATE_HURT_TALK。' },
  { group: '戰鬥中・被怪物攻擊', key: 'lowHp', label: '快沒血', when: '血量掉到 <b>3 成</b>以下時說一句；回到 5 成以上後，下次掉下去會再說。' },
  { group: '戰鬥中・被怪物攻擊', key: 'down', label: '倒下（失去戰鬥能力）', when: '血量歸零、倒下的那一刻說一句。' },
  { group: '戰鬥中・被怪物攻擊', key: 'swallowed', label: '被虱目魚小子吞掉', when: '被虱目魚小子一口吞下時說一句（泡泡畫在魚頭上）。' },
  { group: '戰鬥中・被怪物攻擊', key: 'rooted', label: '被絲瓜藤纏住', when: '絲瓜小姐的藤蔓從地下冒出來、把他纏住時。' },
  { group: '戰鬥中・被怪物攻擊', key: 'slammed', label: '被葫蘆猴壓到', when: '被葫蘆猴的泰山壓頂砸到時。' },
  { group: '戰鬥中・被怪物攻擊', key: 'rammed', label: '被鳥頭人撞飛', when: '被鳥頭人（包括鳥頭大隊長）衝撞撞到時（雷德舉盾頂住不算）。' },
  { group: '戰鬥中・被怪物攻擊', key: 'vineGrab', label: '被森林藤蔓抓走', when: '碰到森林裡垂下來的藤蔓、被纏住拉上去時（泡泡留在被抓的地方，人被拉走就消失）。' },
  { group: '戰鬥中・被怪物攻擊', key: 'vineLand', label: '被藤蔓丟下來', when: '被藤蔓從上面丟下來、摔在地上躺著頭暈時。' },
  { group: '戰鬥中・被怪物攻擊', key: 'confusedAttack', label: '混亂時打到自己人', name: '被他打到的人', when: '吸了人面蝶的混亂鱗粉、打到隊友或部隊長時說一句（每 <b>5 秒</b>最多一次）。' },
  { group: '戰鬥中・被怪物攻擊', key: 'confusedHit', label: '被混亂的隊友打到', name: true, when: '被吸了混亂鱗粉的隊友打到時（取代「被暴走的隊友打到」那句，每 <b>4 秒</b>最多一次）。' },
  { group: '汙染與暴走', key: 'taintWarn', label: '瀕臨暴走', when: '汙染超過 <b>85</b> 時說一句，之後沒人疏導，每 <b>8～12 秒</b>再說一句。' },
  { group: '汙染與暴走', key: 'berserk', label: '暴走瞬間', when: '汙染到 <b>100</b>、暴走的那一刻（暗紅色泡泡）。' },
  { group: '汙染與暴走', key: 'relief', label: '瀕臨暴走時被疏導', when: '汙染 70 以上時被疏導、降到 <b>70 以下</b>。' },
  { group: '汙染與暴走', key: 'soothed', label: '從暴走被疏導回來', when: '暴走中被疏導、<b>恢復清醒</b>時。' },
  { group: '汙染與暴走', key: 'friendlyHit', label: '被暴走的隊友打到', name: true, when: '被暴走的隊友攻擊時（每 <b>4 秒</b>最多一次）。' },
  // 玩家（溫特）自己說的話：遊戲裡溫特頭上的泡泡、對話框（艾德林帶隊時先找艾德林自己的，沒填用溫特的；js/dialogue-data.js 的 playerLine）
  { group: '玩家自己說的話', key: 'lockedDoor', label: '門鎖住了', when: '走到<b>鎖住的房門</b>或鎖住的出入口按 Space，下方對話框說一句。地圖編輯器裡那扇門另外寫了台詞的話，改說那扇門自己的。沒填就只說「……」。' },
  { group: '玩家自己說的話', key: 'lockedNeedKey', label: '沒有鑰匙打不開', when: '上鎖的門、記憶之門、捷運閘門、封鎖的捷運入口，<b>身上沒有需要的鑰匙（卡）</b>時，下方對話框說一句。沒填就只說「……」。' },
  { group: '玩家自己說的話', key: 'mealTake', label: '拿起餐盤', when: '在食堂的<b>餐盤架拿餐盤</b>時，下方對話框說一句。沒填就不說。' },
  { group: '玩家自己說的話', key: 'swimRingHint', label: '沒泳圈想下深水', when: '身上<b>沒有泳圈</b>、一直往深水區走時，頭上冒一句提示（有泳圈的話改成腳下出現「進入水中」）。沒填就不顯示。' },
  { group: '玩家自己說的話', key: 'drownStart', label: '開始溺水', when: '池核的水漲回來時溫特還在深水區、沒坐救生圈，<b>開始溺水的那一刻</b>頭上喊一句。沒填就不說。' },
  { group: '玩家自己說的話', key: 'tideSwitch', label: '水又漲回來（自言自語）', when: '池核的水<b>開始漲回來</b>、深水區沒有隊友時，溫特頭上自言自語一句（提示要去找抽水的開關）。沒填就不說。' },
  { group: '玩家自己說的話', key: 'valveNoPower', label: '發電機還沒開就按抽水閥', when: '發電機（抽水機）<b>還沒全部打開</b>就去按抽水閥，溫特頭上說一句（提示要先做什麼）。沒填就不說。' },
  // 報告任務（通訊員）：每個任務一格，任務清單在 data/missions.js
  ...(typeof MISSIONS !== 'undefined' ? MISSIONS : []).map(m => ({
    group: '報告任務（通訊員）', key: 'brief_' + m.id, label: '報告任務：' + m.name, ordered: true,
    when: '「' + m.name + '」開放後，回到應變中心時他會走過來，<b>依序</b>一句一句報告這個任務（只報告一次）。',
  })),
  // 報告 BOSS 特別獎金（通訊員）：每隻 BOSS 一格，名單、經費、異質碎片在 data/rewards.js（🏅 獎勵編輯器）
  ...(typeof BOSS_BOUNTIES !== 'undefined' ? BOSS_BOUNTIES : []).map(b => ({
    group: '報告任務（通訊員）', key: 'bounty_' + b.id, label: '特別獎金：' + b.name, ordered: true,
    when: '討伐' + b.name + '後回到應變中心，他會走過來<b>依序</b>報告（每次討伐都會報告，排在報告任務前面）。<b>{money}</b> 會換成經費（' + b.money + '）、<b>{crystals}</b> 會換成異質碎片（' + (b.crystals || 0) + '）。金額在 🏅 獎勵編輯器改。',
  })),
  // 報告區域控制獎勵（通訊員）：作戰桌上每一區一格＋全區一格，經費、異質碎片在 data/rewards.js（🏅 獎勵編輯器）
  ...(typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map).map(m => ({
    group: '報告任務（通訊員）', key: 'zoneReward_' + m.id, label: '控制獎勵：' + m.name, ordered: true,
    when: '<b>徹底控制</b>「' + m.name + '」（核心全破＋異質體清光）後回到應變中心，他會走過來<b>依序</b>報告（每次徹底控制都會報告，排在特別獎金後面）。<b>{money}</b> 會換成經費、<b>{crystals}</b> 會換成異質碎片（控制好幾次會加總）。金額在 🏅 獎勵編輯器改。沒填就用預設的一句。',
  })),
  { group: '報告任務（通訊員）', key: 'zoneReward_all', label: '全區控制獎勵', ordered: true,
    when: '作戰桌上<b>所有區域都控制</b>後回到應變中心，他會報告全區控制獎勵（第一次全部控制時；之後重新部署、再次徹底控制 🏅 獎勵編輯器選的那一區也會再報告）。<b>{money}</b>、<b>{crystals}</b> 會換成經費、異質碎片。金額在 🏅 獎勵編輯器改。沒填就用預設的一句。' },
  { group: '報告任務（通訊員）', key: 'endingReturn', label: '結局：回到應變中心', ordered: true,
    when: '打倒最終 BOSS、搭列車逃出台北車站大廳、看完工作人員名單後回到應變中心，他會走過來<b>依序</b>說完這幾句（每次看完結局都會說，排在獎金報告前面）。說完後跳出「全部地圖控制成功」成就和感謝視窗（js/final-ending.js）。' },
  // 結局：最終 BOSS 後搭上紅色列車，在車廂裡跑工作人員名單（js/final-ending.js）
  { group: '結局（最後的列車）', key: 'escapeTrain', label: '崩塌時在列車裡等溫特', when: '打倒最終 BOSS、大廳崩塌時，他（有出勤的隊員）自己逃進列車車廂後，會<b>隨機</b>在頭上冒泡泡說一句（催溫特快上車）。還在路上跑的時候不說話。沒填就不說話。' },
  { group: '結局（最後的列車）', key: 'endingTrain', label: '列車車廂裡的閒聊', when: '打倒最終 BOSS、搭上列車後的結局車廂：跑工作人員名單時，他（有出勤的隊員）會<b>隨機</b>在頭上冒泡泡說一句；溫特走到他旁邊按 Space 也會說一句。沒填就不說話。' },
  { group: '保留（遊戲不會用）', key: 'reserve', label: '保留台詞', when: '先收起來的台詞，<b>遊戲不會說</b>。之後要用時，複製到上面的情境就好（例如角色搬到別的地方時）。' },
];
// 每一組的小圖示（右邊最上面的跳轉按鈕、分組標題用）
const GROUP_ICON = { '找他說話': '💬', '日常（基地裡）': '🏠', '送禮與委託': '🎁', '戰鬥中': '⚔️', '戰鬥中・被怪物攻擊': '🩹', '汙染與暴走': '☣️',
  '玩家自己說的話': '🙋', '報告任務（通訊員）': '📋', '結局（最後的列車）': '🚇', '保留（遊戲不會用）': '📦', '狂戰士人格（高汙染時性格大變）': '🔥' };
// 玩家（溫特）一定有的格子
const PLAYER_SITUATIONS = SITUATIONS.filter(s => s.group === '玩家自己說的話').map(s => s.key).concat(['poolFall', 'poolStruggle']);
// 狂戰士人格的台詞欄位
const RAGE_FIELDS = [
  { key: 'onset', label: '性格切換的那一刻', when: '汙染<b>剛到門檻</b>時說一句，周圍閃一圈光。沒填就不說。' },
  { key: 'battle', label: '變身後的戰鬥閒聊', when: '變身狀態下的頭上泡泡（比平常多話）。沒填就不說。' },
  { key: 'warn', label: '瀕臨暴走', when: '取代一般的「瀕臨暴走」台詞。沒填就不說。' },
  { key: 'berserk', label: '暴走瞬間', when: '取代一般的「暴走瞬間」台詞。沒填就不說。' },
  { key: 'hit', label: '被暴走的隊友打到', name: true, when: '變身狀態下被隊友打到。沒填就不說。' },
  { key: 'relief', label: '瀕臨暴走時被疏導', when: '變身狀態下被疏導、恢復原本個性時。沒填就不說。' },
  { key: 'soothed', label: '從暴走被疏導回來', when: '從暴走恢復時。沒填就不說。' },
];
// 可以收禮的角色（data/gifts.js 的 GIFT_PREFS）都有「送禮與委託」這幾格
// 被怪物攻擊時的台詞（js/mate-hurt-talk.js）：出勤隊員都有這幾格
const MATE_HURT_SITUATIONS = ['hurt', 'lowHp', 'down', 'swallowed', 'rooted', 'slammed', 'rammed', 'vineGrab', 'vineLand', 'confusedAttack', 'confusedHit', 'drown', 'poolFall', 'poolStruggle'];   // drown：池核溺水（js/pool-tide.js）；poolFall：失足掉進深水、poolStruggle：被噴進深水（js/pool-fall.js）
const GIFT_SITUATIONS = ['giftLove', 'giftLike', 'giftNormal', 'giftDislike', 'giftCostume', 'giftAfter', 'giftRefuse', 'requestAsk', 'requestKey', 'requestReward'];
const SOOTHERS = { winter: '溫特', eldrin: '艾德林', chris: '克莉思' };
const KIND_LABEL = { sentinel: '哨兵', guide: '嚮導', support: '非戰鬥人員', player: '玩家' };
const DEFAULT_ID = '__default';

// ---- 載入：瀏覽器草稿優先，沒有就用 data/dialogues.js ----
let draft = clone(typeof DIALOGUES !== 'undefined' ? DIALOGUES : { characters: {}, default: {} });
let usingDraft = false;
try {
  const saved = (typeof DraftSync !== 'undefined' ? DraftSync.load(DIALOGUE_DRAFT_KEY, (typeof DIALOGUES !== 'undefined' ? DIALOGUES : undefined), { label: '對話' }) : JSON.parse(localStorage.getItem(DIALOGUE_DRAFT_KEY) || 'null'));   // 暫存和專案檔三方合併（js/draft-sync.js）
  if (saved && saved.characters) { draft = saved; usingDraft = true; }
} catch (_) { /* 草稿損壞就用正式檔案 */ }
// 草稿是舊的時候，把正式檔案裡新加的「報告任務」「送禮與委託」台詞補進草稿（不會蓋掉已經改過的）
if (usingDraft && typeof DIALOGUES !== 'undefined') {
  for (const [id, entry] of Object.entries(DIALOGUES.characters || {})) {
    if (!draft.characters[id]) continue;
    for (const [key, lines] of Object.entries(entry)) if ((key.startsWith('brief_') || key.startsWith('bounty_') || key.startsWith('zoneReward_') || ['lowSp', 'askFirstAid', 'askAlmond', 'askThanks', 'grabBag', 'endingTrain', 'escapeTrain', 'endingReturn'].includes(key) || GIFT_SITUATIONS.includes(key) || MATE_HURT_SITUATIONS.includes(key) || PLAYER_SITUATIONS.includes(key)) && !(key in draft.characters[id])) draft.characters[id][key] = clone(lines);
  }
}
// 通訊員還沒有某個任務的報告格時，補一個空的，編輯器才會顯示（data/missions.js 的 MISSION_BASE.briefer）
// 兵分兩路：艾德林帶隊回來時改由溫特報告（data/missions.js 的 SQUADS 的 briefer），溫特也有這幾格
if (typeof CHARACTERS !== 'undefined' && CHARACTERS.winter && !draft.characters.winter) draft.characters.winter = DIALOGUES.characters && DIALOGUES.characters.winter ? clone(DIALOGUES.characters.winter) : { talk: [] };
const BRIEFERS = typeof MISSION_BASE !== 'undefined' ? [MISSION_BASE.briefer, ...Object.values(typeof SQUADS !== 'undefined' ? SQUADS : {}).map(s => s.briefer).filter(Boolean)] : [];
if (typeof MISSIONS !== 'undefined') for (const who of new Set(BRIEFERS)) {
  const entry = draft.characters[who]; if (!entry) continue;
  for (const m of MISSIONS) if (!(('brief_' + m.id) in entry)) entry['brief_' + m.id] = [];
  for (const b of typeof BOSS_BOUNTIES !== 'undefined' ? BOSS_BOUNTIES : []) if (!(('bounty_' + b.id) in entry)) entry['bounty_' + b.id] = [];
  for (const k of [...MISSIONS.filter(m => m.map).map(m => 'zoneReward_' + m.id), 'zoneReward_all']) if (!(k in entry)) entry[k] = [];   // 區域控制獎勵
  if (who === MISSION_BASE.briefer && !('endingReturn' in entry)) entry.endingReturn = [];   // 結局：回到應變中心（只有通訊員艾德林說）
}
// 還沒有台詞的角色也要列出來（data/characters.js 裡的每個人；玩家溫特除外）：
// 1. 草稿是舊的時候，正式檔案裡新加的角色整組補進草稿；2. 檔案裡也沒有的，照身分給空白的情境格子。
// 空白的角色匯出時會略過（cleaned），檔案不會多一堆空資料。
const EMPTY_SITUATIONS = {
  sentinel: ['idle', 'idleSoothe', 'idleHospital', 'npc', 'battle', 'ultimate', 'friendlyHit', 'taintWarn', 'berserk', 'relief', 'soothed'],
  guide: ['idle', 'idleHospital', 'npc', 'battle', 'friendlyHit', 'lowSp'],
  support: ['idle', 'npc'],
};
if (typeof CHARACTERS !== 'undefined') {   // 原本有的照原本的順序（存檔內容才不會因為順序變了而不同），補上的接在後面
  for (const [id, c] of Object.entries(CHARACTERS)) {
    if (c.kind === 'player' || draft.characters[id]) continue;
    draft.characters[id] = DIALOGUES.characters && DIALOGUES.characters[id] ? clone(DIALOGUES.characters[id])
      : Object.fromEntries((EMPTY_SITUATIONS[c.kind] || EMPTY_SITUATIONS.support).map(k => [k, []]));
  }
}
// 可以編入戰鬥的角色（哨兵、嚮導）一定要有「戰鬥中」「汙染與暴走」的情境格子（例如後來才加入出勤的塔納、柯林，原本只有基地的台詞）。
// 補上的格子沒寫台詞的話，匯出時會拿掉（autoAdded），檔案不會多一堆空資料。
const COMBAT_SITUATIONS = {
  sentinel: ['battle', 'ultimate', 'bitten', ...MATE_HURT_SITUATIONS, 'friendlyHit', 'taintWarn', 'berserk', 'relief', 'soothed'],
  guide: ['battle', 'bitten', ...MATE_HURT_SITUATIONS, 'friendlyHit', 'lowSp', 'askFirstAid', 'askAlmond', 'askThanks'],
};
const NO_ULTIMATE = ['tino'];   // 沒有大招的哨兵（大招數值在 data/characters.js 的 combat.ultimate），不補「放大招時喊的話」
const autoAdded = new Set();
// 哨兵的「狂戰士人格」：還沒有的補一組關著的（勾「啟用」、寫台詞才會在遊戲裡出現；沒動過的匯出時拿掉）
const emptyRage = () => ({ enabled: false, at: 60, talkGap: .5, bubble: { bg: '#3a1012', bd: '#ff4d4d', tx: '#ffd0d0' },
  ...Object.fromEntries(RAGE_FIELDS.map(f => [f.key, []])), reliefBy: {}, soothedBy: {} });
if (typeof CHARACTERS !== 'undefined') for (const [id, c] of Object.entries(CHARACTERS)) {
  const keys = COMBAT_SITUATIONS[c.kind], entry = draft.characters[id];
  if (!keys || !entry) continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  for (const k of keys) {
    if (k === 'ultimate' && NO_ULTIMATE.includes(id)) continue;
    if (!(k in entry)) entry[k] = [];
    if (!(k in inFile) && Array.isArray(entry[k]) && !entry[k].length) autoAdded.add(id + '.' + k);   // 檔案裡沒有、又是空的＝自動補上的（暫存裡留下來的也算）
  }
  if (c.kind === 'sentinel') {
    if (!entry.rage) entry.rage = emptyRage();
    if (!inFile.rage && JSON.stringify(entry.rage) === JSON.stringify(emptyRage())) autoAdded.add(id + '.rage');
  }
}
// 可以收禮的角色：補上「送禮與委託」的格子（沒寫台詞的話匯出時拿掉）
if (typeof GIFT_PREFS !== 'undefined') for (const id of Object.keys(GIFT_PREFS)) {
  const entry = draft.characters[id]; if (!entry) continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  for (const k of GIFT_SITUATIONS) {
    if (!(k in entry)) entry[k] = [];
    if (!(k in inFile) && Array.isArray(entry[k]) && !entry[k].length) autoAdded.add(id + '.' + k);
  }
}
// 每個角色都有「第一次見面」「平常說話」「偶爾閒聊」「保留台詞」這幾格（以前只有填過的人才看得到，例如只有塔納有「偶爾閒聊」）；
// 玩家溫特另外有「玩家自己說的話」那幾格。沒寫台詞的話匯出時拿掉，檔案不會多一堆空資料
for (const [id, entry] of Object.entries(draft.characters)) {
  if (!entry) continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  for (const k of ['firstTalk', 'talk', 'chat', 'reserve', ...(charInfo(id).kind === 'player' ? PLAYER_SITUATIONS : [])]) {
    if (k in entry) continue;
    entry[k] = inFile[k] ? clone(inFile[k]) : [];   // 暫存是舊的：用正式檔案裡的台詞
    if (!(k in inFile)) autoAdded.add(id + '.' + k);
  }
}
// 可以邀請一起吃飯的人（球球以外的每個角色）都有「接受吃飯邀請」「在食堂閒晃」這兩格（js/meal-invite.js、js/sentry.js；沒寫台詞的話匯出時拿掉）
if (typeof CHARACTERS !== 'undefined') for (const [id, c] of Object.entries(CHARACTERS)) {
  const entry = draft.characters[id]; if (!entry || id === 'ball') continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  for (const k of ['mealInvite', 'idleMeal']) {
    if (k in entry) continue;
    entry[k] = inFile[k] ? clone(inFile[k]) : [];   // 暫存是舊的：用正式檔案裡的預設台詞
    if (!(k in inFile)) autoAdded.add(id + '.' + k);
  }
}
// 出勤隊員（哨兵、嚮導）都有「在疏導室閒晃」「住院時的頭上泡泡」「住院中找他說話（睡覺）」這幾格：負荷高、受傷被送去時改說這裡的（沒寫台詞的話匯出時拿掉＝那時候不說話）
if (typeof CHARACTERS !== 'undefined') for (const [id, c] of Object.entries(CHARACTERS)) {
  if (c.kind !== 'sentinel' && c.kind !== 'guide') continue;
  const entry = draft.characters[id]; if (!entry) continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  for (const k of c.kind === 'guide' ? ['idleHospital', 'talkHospital', 'escapeTrain', 'endingTrain'] : ['idleSoothe', 'idleHospital', 'talkHospital', 'escapeTrain', 'endingTrain']) {   // 嚮導不會被送去疏導室；escapeTrain＝崩塌時在列車裡等溫特；endingTrain＝結局車廂的閒聊
    if (!(k in entry)) entry[k] = inFile[k] ? clone(inFile[k]) : [];   // 暫存是舊的：用正式檔案裡的台詞
    if (!(k in inFile) && Array.isArray(entry[k]) && !entry[k].length) autoAdded.add(id + '.' + k);
  }
}
// 自動補上、沒動過的格子拿掉（匯出、存暫存都用）：空的情境格子、完全沒動過的狂戰士人格
function stripAuto(d) {
  for (const key of autoAdded) {
    const [id, k] = key.split('.'), e = d.characters[id]; if (!e) continue;
    if (k === 'rage' ? JSON.stringify(e.rage) === JSON.stringify(emptyRage()) : Array.isArray(e[k]) && !e[k].length) delete e[k];
  }
  return d;
}
// 10/22 拿掉「找他說話（出勤中）」（sentry）：遊戲沒有出勤中的對話了。暫存裡還有的話，跟「找他說話（基地）」不一樣的句子收進「保留台詞」
for (const e of Object.values(draft.characters)) {
  if (!e || !('sentry' in e)) continue;
  const flat = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v).flat() : []);
  const npc = flat(e.npc), keep = flat(e.sentry).filter(l => String(l).trim() && !npc.includes(l));
  if (keep.length) e.reserve = [...flat(e.reserve), ...keep.filter(l => !flat(e.reserve).includes(l))];
  delete e.sentry;
}
let selected = Object.keys(draft.characters)[0] || DEFAULT_ID;

function charInfo(id) {
  if (id === DEFAULT_ID) return { name: '通用台詞', kind: 'default' };
  return (typeof CHARACTERS !== 'undefined' && CHARACTERS[id]) || { name: id, kind: '' };
}
function portraitPath(info) {
  if (!info.sprite) return '';
  return 'images/character/' + info.sprite + '/' + info.sprite.replace('_', '') + '_0000_Front.png';
}
function portraitHtml(info, cls) {
  const src = portraitPath(info);
  return src ? '<img class="' + cls + '" src="' + src + '" alt="" onerror="this.outerHTML=\'<div class=&quot;ph ' + cls + '&quot;>💬</div>\'">'
             : '<div class="ph ' + cls + '">' + (info.kind === 'default' ? '📋' : '💬') + '</div>';
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function entryOf(id) { return id === DEFAULT_ID ? (draft.default = draft.default || {}) : draft.characters[id]; }

// 一個台詞欄位可能是陣列，或依章節分組的 { 章節: 陣列 }
const allLines = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v).flat() : []);
function countLines(entry) {
  if (!entry) return 0;
  let n = 0;
  for (const [k, v] of Object.entries(entry)) {
    if (k === 'rage') {
      if (v && v.enabled) for (const f of RAGE_FIELDS) n += allLines(v[f.key]).length;
      continue;
    }
    n += allLines(v).length;
  }
  return n;
}
const query = () => $d('search').value.trim().toLowerCase();
function entryMatches(id) {
  const q = query(); if (!q) return true;
  if (charInfo(id).name.toLowerCase().includes(q)) return true;
  return JSON.stringify(entryOf(id) || {}).toLowerCase().includes(q);
}

// ---- 左側角色清單 ----
function renderList() {
  const list = $d('characterList'); list.innerHTML = '';
  const ids = Object.keys(draft.characters);
  const kindOf = id => charInfo(id).kind;
  const groups = [['玩家', ids.filter(id => kindOf(id) === 'player')],
                  ['戰鬥人員', ids.filter(id => ['sentinel', 'guide'].includes(kindOf(id)))],
                  ['非戰鬥人員', ids.filter(id => !['sentinel', 'guide', 'player'].includes(kindOf(id)))],
                  ['已停用', [DEFAULT_ID]]];
  let total = 0;
  for (const [title, members] of groups) {
    if (!members.length) continue;
    const h = document.createElement('div'); h.className = 'list-group'; h.textContent = title; list.appendChild(h);
    for (const id of members) {
      const info = charInfo(id), n = countLines(entryOf(id)); total += n;
      const b = document.createElement('button');
      b.className = 'character-item' + (id === selected ? ' selected' : '') + (entryMatches(id) ? '' : ' dim');
      const empty = id === DEFAULT_ID ? 0 : emptyWarnCount(entryOf(id));   // 「偶爾閒聊」這種沒填會回「……」的格子
      b.innerHTML = portraitHtml(info, '') + '<span><b>' + esc(info.name) + '</b><small>' +
        (id === DEFAULT_ID ? '遊戲不會用' : (KIND_LABEL[info.kind] || '')) + (empty ? ' ・<i class="warn">⚠ 偶爾閒聊沒填</i>' : '') +
        '</small></span><em class="count">' + n + ' 句</em>';
      b.addEventListener('click', () => { selected = id; renderAll(); });
      list.appendChild(b);
    }
  }
  $d('total').textContent = '共 ' + total + ' 句';
}

// ---- 台詞清單（一個陣列）----
function linesEditor(container, arr, opt = {}) {
  const box = document.createElement('div'); box.className = 'lines';
  const q = query();
  const redraw = () => { box.innerHTML = ''; build(); };
  function build() {
    if (!arr.length) {
      const e = document.createElement('div'); e.className = 'empty';
      e.textContent = opt.emptyText || '還沒有台詞。';
      box.appendChild(e);
    }
    arr.forEach((text, i) => {
      const row = document.createElement('div'); row.className = 'line';
      row.innerHTML = '<span class="num">' + (opt.ordered ? (i + 1) + '.' : '•') + '</span>';
      const input = document.createElement('input');
      input.value = text; input.placeholder = '輸入台詞…';
      if (q && text.toLowerCase().includes(q)) input.classList.add('hit');
      input.addEventListener('input', () => { arr[i] = input.value; changed(false); });
      row.appendChild(input);
      const mk = (label, title, fn, cls = '') => {
        const b = document.createElement('button'); b.className = 'icon ' + cls; b.textContent = label; b.title = title;
        b.addEventListener('click', fn); row.appendChild(b); return b;
      };
      mk('↑', '往上移', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; changed(); redraw(); }).disabled = i === 0;
      mk('↓', '往下移', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; changed(); redraw(); }).disabled = i === arr.length - 1;
      mk('✕', '刪除這句', () => { arr.splice(i, 1); changed(); redraw(); }, 'del');
      box.appendChild(row);
    });
  }
  build();
  container.appendChild(box);
  const actions = document.createElement('div'); actions.className = 'row-actions';
  const add = document.createElement('button'); add.className = 'small'; add.textContent = '＋ 新增一句';
  add.addEventListener('click', () => {
    arr.push(''); changed(); redraw();
    const inputs = box.querySelectorAll('input'); inputs[inputs.length - 1]?.focus();
  });
  actions.appendChild(add);
  container.appendChild(actions);
  return actions;
}

// 一個情境欄位：支援「不分章節的陣列」與「依章節分組」
function fieldEditor(container, obj, key, opt) {
  if (!Array.isArray(obj[key]) && !(obj[key] && typeof obj[key] === 'object')) obj[key] = [];
  const value = obj[key];
  if (Array.isArray(value)) {
    const actions = linesEditor(container, value, opt);
    if (opt.chapters !== false) {
      const b = document.createElement('button'); b.className = 'small'; b.textContent = '改成依章節分組';
      b.title = '不同章節說不同的話（例如劇情推進後改變台詞）';
      b.addEventListener('click', () => { obj[key] = { 1: value }; changed(); renderEditor(); });
      actions.appendChild(b);
    }
    return;
  }
  // 依章節分組：{ 章節: 陣列 }
  const keys = Object.keys(value).sort((a, b) => a - b);
  for (const ch of keys) {
    const wrap = document.createElement('div'); wrap.className = 'chapter';
    const head = document.createElement('div'); head.className = 'chapter-head';
    head.innerHTML = '從第 ';
    const n = document.createElement('input'); n.type = 'number'; n.min = 1; n.value = ch;
    n.addEventListener('change', () => {
      const to = String(Math.max(1, parseInt(n.value) || 1));
      if (to !== ch && !value[to]) { value[to] = value[ch]; delete value[ch]; changed(); renderEditor(); } else n.value = ch;
    });
    head.appendChild(n);
    head.insertAdjacentHTML('beforeend', ' 章開始使用');
    const del = document.createElement('button'); del.className = 'small danger'; del.textContent = '刪除這個章節';
    del.addEventListener('click', () => {
      if (!confirm('確定刪除第 ' + ch + ' 章起的這組台詞嗎？')) return;
      delete value[ch];
      if (!Object.keys(value).length) obj[key] = [];
      changed(); renderEditor();
    });
    head.appendChild(del);
    wrap.appendChild(head);
    linesEditor(wrap, value[ch], opt);
    container.appendChild(wrap);
  }
  const actions = document.createElement('div'); actions.className = 'row-actions';
  const add = document.createElement('button'); add.className = 'small'; add.textContent = '＋ 新增章節';
  add.addEventListener('click', () => {
    const next = Math.max(...Object.keys(value).map(Number), 0) + 1;
    value[next] = []; changed(); renderEditor();
  });
  actions.appendChild(add);
  if (keys.length === 1) {
    const flat = document.createElement('button'); flat.className = 'small'; flat.textContent = '改回不分章節';
    flat.addEventListener('click', () => { obj[key] = value[keys[0]]; changed(); renderEditor(); });
    actions.appendChild(flat);
  }
  container.appendChild(actions);
}

function situationBox(parent, title, whenHtml, count, extraCls = '') {
  const box = document.createElement('div'); box.className = 'situation ' + extraCls + (count ? '' : ' blank');
  box.innerHTML = '<div class="sit-head"><h3>' + esc(title) + '</h3><span class="count' + (count ? '' : ' none') + '">' + (count ? count + ' 句' : '未填') + '</span></div><p class="when">' + whenHtml + '</p>';
  parent.appendChild(box);
  return box;
}
// 有幾個「沒填會回『……』」的格子（目前只有偶爾閒聊：有填平常說話、偶爾閒聊卻空著）
function emptyWarnCount(entry) {
  if (!entry) return 0;
  return SITUATIONS.filter(s => s.warnEmpty && s.key in entry && !allLines(entry[s.key]).length && allLines(entry.talk).length).length;
}
// 分組收起來／只看未填：記在這台瀏覽器（壞掉就用預設）
const VIEW_KEY = 'tudrc_dialogue_editor_view_v1';
let view = { closed: {}, blankOnly: false };
try { view = Object.assign(view, JSON.parse(localStorage.getItem(VIEW_KEY) || '{}')); } catch (_) {}
const saveView = () => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch (_) {} };
// 一個分組：可以點標題收起來
function groupSection(ed, title, filled, total) {
  const sec = document.createElement('details'); sec.className = 'group'; sec.open = !view.closed[title];
  sec.id = 'grp-' + encodeURIComponent(title);
  sec.innerHTML = '<summary class="group-title"><span>' + (GROUP_ICON[title] || '•') + ' ' + esc(title) + '</span><span class="group-count">' + filled + ' / ' + total + ' 格有台詞</span></summary>';
  sec.addEventListener('toggle', () => { if (sec.open) delete view.closed[title]; else view.closed[title] = 1; saveView(); });
  ed.appendChild(sec);
  return sec;
}

// ---- 右側：選中角色的所有情境 ----
function renderEditor() {
  const info = charInfo(selected), entry = entryOf(selected) || {};
  $d('hero').innerHTML = portraitHtml(info, '') +
    '<div><span class="tag">' + (selected === DEFAULT_ID ? '備用' : (KIND_LABEL[info.kind] || '')) + '</span><h2>' + esc(info.name) + '</h2><p>' +
    (selected === DEFAULT_ID ? '已停用：遊戲不會再用這裡的台詞（角色沒填的欄位就不說話）。要用的話，請複製到角色自己的欄位。'
                              : '共 ' + countLines(entry) + ' 句台詞。') + '</p></div>';
  const ed = $d('editor'); ed.innerHTML = '';
  const q = query();
  // 這個角色有的情境，照分組排好
  const shown = SITUATIONS.filter(s => s.key in entry), groups = [];
  for (const s of shown) { let g = groups.find(x => x.name === s.group); if (!g) groups.push(g = { name: s.group, list: [] }); g.list.push(s); }
  const blanks = shown.filter(s => !allLines(entry[s.key]).length).length;
  if (selected !== DEFAULT_ID) $d('hero').querySelector('p').innerHTML = '共 ' + countLines(entry) + ' 句台詞・' + shown.length + ' 個情境，' +
    (blanks ? '<b class="warn">' + blanks + ' 個還沒填</b>（沒填的情境遊戲裡就不說話）' : '全部都有台詞') + '。';
  // 最上面：跳到某一組的按鈕＋只看還沒填的
  const bar = document.createElement('div'); bar.className = 'jump-bar';
  for (const g of groups) {
    const filled = g.list.filter(s => allLines(entry[s.key]).length).length;
    const b = document.createElement('button'); b.className = 'small chip' + (filled < g.list.length ? ' has-blank' : '');
    b.textContent = (GROUP_ICON[g.name] || '') + ' ' + g.name.replace(/（.*）/, '') + ' ' + filled + '/' + g.list.length;
    b.title = '跳到「' + g.name + '」';
    b.addEventListener('click', () => { const sec = document.getElementById('grp-' + encodeURIComponent(g.name)); if (sec) { sec.open = true; sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    bar.appendChild(b);
  }
  if (entry.rage) {
    const b = document.createElement('button'); b.className = 'small chip'; b.textContent = '🔥 狂戰士人格';
    b.addEventListener('click', () => { const sec = document.getElementById('grp-rage'); if (sec) { sec.open = true; sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    bar.appendChild(b);
  }
  const only = document.createElement('label'); only.className = 'blank-only';
  only.innerHTML = '<input type="checkbox"' + (view.blankOnly ? ' checked' : '') + '> 只看還沒填的';
  only.querySelector('input').addEventListener('change', e => { view.blankOnly = e.target.checked; saveView(); renderEditor(); });
  bar.appendChild(only);
  ed.appendChild(bar);
  let sec = null, lastGroup = '';
  for (const s of shown) {
    const lines = allLines(entry[s.key]);
    if (view.blankOnly && lines.length && !q) continue;   // 只看還沒填的（搜尋時照樣全部顯示）
    if (s.group !== lastGroup) {
      lastGroup = s.group;
      const g = groups.find(x => x.name === s.group);
      sec = groupSection(ed, s.group, g.list.filter(x => allLines(entry[x.key]).length).length, g.list.length);
    }
    const hit = q && lines.some(l => l.toLowerCase().includes(q));
    let when = s.when;
    if (s.name) when += ' 可以用 <code>{name}</code> 代表' + (typeof s.name === 'string' ? s.name : '攻擊他的人') + '的名字。';   // name 寫文字＝{name} 代表誰
    if (s.item) when += ' 可以用 <code>{item}</code> 代表東西的名稱。';
    if (s.ordered) when += ' 可以用 ↑↓ 調整順序。';
    const warn = s.warnEmpty && !lines.length && allLines(entry.talk).length;   // 有平常說話、偶爾閒聊卻空著：會回「……」
    const box = situationBox(sec, s.label, when, lines.length, (hit ? 'match ' : '') + (warn ? 'warn-box' : ''));
    fieldEditor(box, entry, s.key, {
      ordered: s.ordered,
      emptyText: s.emptyText || '還沒有台詞，這個情境不會說話。',
    });
  }
  if (view.blankOnly && !q && !ed.querySelector('.situation')) ed.insertAdjacentHTML('beforeend', '<p class="all-done">🎉 這個角色每個情境都有台詞了。</p>');
  if (entry.rage && !(view.blankOnly && !q)) renderRage(ed, entry.rage);
}

// ---- 狂戰士人格 ----
function renderRage(ed, rage) {
  const title = '狂戰士人格（高汙染時性格大變）';
  const sec = groupSection(ed, title, rage.enabled ? 1 : 0, 1); sec.id = 'grp-rage';
  sec.querySelector('.group-count').textContent = rage.enabled ? '已啟用' : '沒啟用';
  const box = document.createElement('div'); box.className = 'situation rage'; sec.appendChild(box);
  box.innerHTML = '<p class="when">汙染到<b>門檻</b>以上時，說話方式完全改變；被疏導後恢復原本的個性。啟用後只說這裡的台詞，<b>沒填的欄位就不說話</b>。</p>';
  const toggle = document.createElement('label'); toggle.className = 'rage-toggle';
  toggle.innerHTML = '<input type="checkbox"' + (rage.enabled ? ' checked' : '') + '> 啟用狂戰士人格';
  toggle.querySelector('input').addEventListener('change', e => { rage.enabled = e.target.checked; changed(); renderEditor(); });
  box.appendChild(toggle);
  const body = document.createElement('div'); body.className = 'rage-body' + (rage.enabled ? '' : ' off'); box.appendChild(body);
  rage.bubble = rage.bubble || { bg: '#3a1012', bd: '#ff4d4d', tx: '#ffd0d0' };
  const settings = document.createElement('div'); settings.className = 'rage-settings'; body.appendChild(settings);
  const num = (label, key, min, max, step) => {
    const l = document.createElement('label'); l.innerHTML = label;
    const i = document.createElement('input'); i.type = 'number'; i.min = min; i.max = max; i.step = step; i.value = rage[key];
    i.addEventListener('change', () => { rage[key] = Math.max(min, Math.min(max, parseFloat(i.value) || min)); i.value = rage[key]; changed(false); });
    l.appendChild(i); settings.appendChild(l);
  };
  num('變身門檻（汙染值）', 'at', 1, 99, 1);
  num('多話程度（越小越多話）', 'talkGap', .1, 1, .05);
  const preview = document.createElement('div');
  const paint = () => {
    const sample = allLines(rage.battle)[0] || allLines(rage.onset)[0] || '哈哈！再來！';
    preview.innerHTML = '<span class="bubble" style="background:' + rage.bubble.bg + ';border-color:' + rage.bubble.bd + ';color:' + rage.bubble.tx + '">' + esc(sample) + '</span>';
  };
  for (const [k, label] of [['bg', '泡泡底色'], ['bd', '框線'], ['tx', '文字']]) {
    const l = document.createElement('label'); l.innerHTML = label;
    const i = document.createElement('input'); i.type = 'color'; i.value = rage.bubble[k];
    i.addEventListener('input', () => { rage.bubble[k] = i.value; paint(); changed(false); });
    l.appendChild(i); settings.appendChild(l);
  }
  const pl = document.createElement('label'); pl.textContent = '泡泡預覽'; pl.appendChild(preview); settings.appendChild(pl);
  paint();
  for (const f of RAGE_FIELDS) {
    const sub = document.createElement('div'); sub.className = 'sub';
    const n = allLines(rage[f.key]).length;
    sub.innerHTML = '<h4>' + esc(f.label) + ' <span class="count">' + n + ' 句</span></h4><p class="when">' + f.when +
      (f.name ? ' 可以用 <code>{name}</code> 代表攻擊他的人。' : '') + '</p>';
    fieldEditor(sub, rage, f.key, { emptyText: '沒填，會沿用一般台詞。' });
    // 依疏導者的專屬台詞（被疏導後的兩種情境）
    if (f.key === 'relief' || f.key === 'soothed') {
      const byKey = f.key + 'By';
      rage[byKey] = rage[byKey] || {};
      for (const [sid, sname] of Object.entries(SOOTHERS)) {
        const has = Array.isArray(rage[byKey][sid]);
        const wrap = document.createElement('div'); wrap.className = 'chapter';
        wrap.innerHTML = '<div class="chapter-head">被<b style="color:#ffd7a0">' + sname + '</b>疏導時的專屬台詞' + (has ? '' : '（沒有，用上面那組）') + '</div>';
        if (has) {
          linesEditor(wrap, rage[byKey][sid], { emptyText: '沒填，用上面那組。' });
          const del = document.createElement('button'); del.className = 'small danger'; del.textContent = '移除' + sname + '專屬台詞';
          del.addEventListener('click', () => { delete rage[byKey][sid]; changed(); renderEditor(); });
          wrap.lastChild.appendChild(del);
        } else {
          const add = document.createElement('button'); add.className = 'small'; add.textContent = '＋ 加入' + sname + '專屬台詞';
          add.addEventListener('click', () => { rage[byKey][sid] = ['']; changed(); renderEditor(); });
          wrap.appendChild(add);
        }
        sub.appendChild(wrap);
      }
    }
    body.appendChild(sub);
  }
}

// ---- 存檔／匯出 ----
let saveTimer = null;
function changed(rerenderList = true) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDraft, 300);
  if (rerenderList) renderList();
  else clearTimeout(changed.listTimer), changed.listTimer = setTimeout(renderList, 400);
}
function saveDraft() {
  try {
    localStorage.setItem(DIALOGUE_DRAFT_KEY, JSON.stringify(stripAuto(clone(draft))));   // 自動補上、沒動過的格子不存
    setStatus('已自動儲存在這台瀏覽器。下載 dialogues.js 並取代檔案後，遊戲才會套用。');
  } catch (_) { setStatus('瀏覽器草稿儲存失敗；請先下載檔案。', true); }
  if ($d('exportOut').classList.contains('visible')) $d('exportOut').value = exportSource();
}
function setStatus(msg, error = false) { const s = $d('status'); s.textContent = msg; s.style.color = error ? '#ffb2ad' : '#8ce0be'; }
// 匯出時把空白台詞清掉
function cleaned() {
  const out = clone(draft);
  const clean = v => Array.isArray(v) ? v.map(s => String(s).trim()).filter(Boolean)
    : (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v);
  for (const entry of [...Object.values(out.characters), out.default || {}]) {
    for (const [k, v] of Object.entries(entry)) {
      if (k !== 'rage') { entry[k] = clean(v); continue; }
      for (const f of RAGE_FIELDS) if (v[f.key] != null) v[f.key] = clean(v[f.key]);
      for (const byKey of ['reliefBy', 'soothedBy']) if (v[byKey]) v[byKey] = clean(v[byKey]);
    }
  }
  stripAuto(out);   // 自動補上、沒寫台詞（狂戰士人格：完全沒動過）的格子不寫進檔案
  for (const [id, entry] of Object.entries(out.characters)) if (!countLines(entry) && !entry.rage) delete out.characters[id];   // 一句台詞都沒有的角色不寫進檔案
  return out;
}
function exportSource() {
  return '/* 對話資料：所有角色的台詞與說話情境。請用「對話編輯器.html」編輯，下載後取代這個檔案。 */\n' +
    'const DIALOGUES = ' + JSON.stringify(cleaned(), null, 2) + ';\n';
}
$d('download').addEventListener('click', () => {
  const blob = new Blob([exportSource()], { type: 'text/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'dialogues.js'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 dialogues.js。請取代遊戲的 data/dialogues.js，再重新整理遊戲。');
});
$d('showExport').addEventListener('click', () => {
  const area = $d('exportOut'); area.classList.toggle('visible');
  if (area.classList.contains('visible')) area.value = exportSource();
});
$d('reset').addEventListener('click', () => {
  if (!confirm('確定丟棄這台瀏覽器裡的對話草稿，從目前的 data/dialogues.js 重新載入嗎？')) return;
  draft = clone(DIALOGUES); localStorage.removeItem(DIALOGUE_DRAFT_KEY);
  if (!draft.characters[selected] && selected !== DEFAULT_ID) selected = Object.keys(draft.characters)[0];
  renderAll(); setStatus('已從目前的對話檔重新載入。');
});
$d('search').addEventListener('input', () => {
  renderList();
  const q = query();
  if (q && !entryMatches(selected)) {   // 目前角色沒有符合的台詞，就跳到第一個有的
    const first = [...Object.keys(draft.characters), DEFAULT_ID].find(entryMatches);
    if (first) { selected = first; renderAll(); return; }
  }
  renderEditor();
});
function renderAll() { renderList(); renderEditor(); }
renderAll();
if (usingDraft) setStatus('已載入這台瀏覽器裡尚未下載的草稿。');
