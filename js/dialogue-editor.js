// ============================================================
//  對話編輯器：編輯 data/dialogues.js（所有角色的台詞與說話情境）
// ============================================================
const DIALOGUE_DRAFT_KEY = 'tudrc_dialogues_draft_v1';
const $d = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));

// ---- 情境說明：遊戲在什麼時候用這組台詞 ----
// ordered：找他說話時依序一句一句說完；name：可用 {name}；item：可用 {item}。每一格都只用自己的台詞：沒填就不說話（不會借用別格或「通用台詞」）
// 遊戲裡角色說的每一句話都從這裡來（程式裡不寫台詞）
// 對話第二、三階段的好感度門檻（data/gifts.js 的 FAVOR_TALK_TIERS，好感編輯器改）
const favorTalkTier = k => (typeof FAVOR_TALK_TIERS !== 'undefined' && FAVOR_TALK_TIERS[k] != null) ? FAVOR_TALK_TIERS[k] : (k === 'talk2' ? 35 : 75);
// 某些格子只有特定的人有（SITUATIONS 的 who）：通訊員（艾德林；艾德林帶隊時是溫特）、慶功宴會點餐的人（艾德林、諾亞是幫手，球球不點餐）、慶功宴每個來的人
const REPORTERS = ['eldrin', 'winter'];
const HELPERS = ['eldrin', 'noah'];   // 卡太久時幫忙指路的人（js/stuck-hint.js）：艾德林，住院或倒下時換諾亞
const PARTY_ALL = Object.keys(CHARACTERS).filter(id => CHARACTERS[id].kind !== 'player');
const PARTY_GUESTS = PARTY_ALL.filter(id => !['eldrin', 'noah', 'ball'].includes(id));
const SITUATIONS = [
  // 找他說話：有填「第一次見面／平常說話／偶爾閒聊」任何一格，就只用這三格；三格都空才用「找他說話（舊）」（js/dialogue.js 的 openDialogue）
  { group: '找他說話', key: 'firstTalk', label: '第一次見面', ordered: true, when: '第一次走到他旁邊按 <b>Space</b>，會<b>依序</b>一句一句說完（只說一次）。' },
  { group: '找他說話', key: 'talk', label: '平常說話（隨機一句）', when: '見過面之後，每次找他說話<b>隨機說一句</b>。大約<b>四次有一次</b>改抽「偶爾閒聊」。' },
  { group: '找他說話', key: 'talk2', label: '平常說話・第二階段（好感度 ' + favorTalkTier('talk2') + ' 以上）', when: '好感度到 <b>' + favorTalkTier('talk2') + '</b> 以上，「平常說話」<b>大部分</b>從這裡抽，偶爾也會說以前階段的台詞（門檻、比例在好感編輯器改）。<b>沒填</b>就照舊說「平常說話」。' },
  { group: '找他說話', key: 'talk3', label: '平常說話・第三階段（好感度 ' + favorTalkTier('talk3') + ' 以上）', when: '好感度到 <b>' + favorTalkTier('talk3') + '</b> 以上，「平常說話」<b>大部分</b>從這裡抽，偶爾也會說第一、二階段的台詞（門檻、比例在好感編輯器改）。<b>沒填</b>就跳過這一格。' },
  { group: '找他說話', key: 'talk4', label: '平常說話・第四階段（角色專屬等級）', when: '只有在好感編輯器「⭐ 角色專屬等級」設了多一級的角色才有這格（例如雷德的「特別」）。升到那一級後，「平常說話」<b>大部分</b>從這裡抽，偶爾也會說以前階段的台詞；<b>沒填</b>就跳過這一格。' },
  { group: '找他說話', key: 'chat', label: '偶爾閒聊（隨機一句）', warnEmpty: true,
    when: '見過面之後找他說話，大約<b>四次有一次</b>改說這裡的一句。',
    emptyText: '⚠ 還沒有台詞：抽到這一格（大約四次一次）時他不會說話，在基地裡只會回「……」。' },
  { group: '找他說話', key: 'talkWinterOffice', who: 'red', sub: '🚪 溫特辦公室・寢室專屬', label: '在溫特辦公室找他說話', when: '只在 <b>2F溫特辦公室</b>：找他說話時隨機說一句，<b>不說</b>平常說話、偶爾閒聊。<b>沒填</b>就照原本的。', short: '雷德跟進溫特辦公室時，找他說話只說這裡的。' },
  { group: '找他說話', key: 'talkWinterBedroom', who: 'red', sub: '🚪 溫特辦公室・寢室專屬', label: '在溫特寢室找他說話', when: '只在 <b>2F溫特寢室</b>：找他說話時隨機說一句，<b>不說</b>平常說話、偶爾閒聊。<b>沒填</b>就照原本的。', short: '雷德跟進溫特寢室時，找他說話只說這裡的。' },
  { group: '找他說話', key: 'npc', label: '找他說話（舊的一格）', when: '<b>上面三格都沒填</b>才會用這裡：每次找他說話隨機說一句。上面任何一格有填，這裡就<b>不會用到</b>。' },
  { group: '日常（基地裡）', key: 'idle', label: '閒晃時的頭上泡泡', when: '在基地等安全場景閒晃時，每隔 <b>13～18 秒</b>隨機冒出一句。' },
  { group: '日常（基地裡）', key: 'idleMeal', label: '在食堂閒晃', when: '在 <b>食堂</b>（有餐盤架、打飯台、回收區的地圖）閒晃、吃飯時的頭上泡泡：改說這裡的，<b>不說</b>平常的閒晃台詞。沒填就不說話。' },
  { group: '日常（基地裡）', key: 'idleWinterOffice', who: 'red', sub: '🚪 溫特辦公室・寢室專屬', label: '在溫特辦公室的頭上泡泡', when: '只在 <b>2F溫特辦公室</b>：走進去約 2 秒先冒一句，之後每隔 <b>13～18 秒</b>隨機一句，<b>不說</b>平常的閒晃台詞。<b>沒填</b>就照原本的。', short: '雷德跟進溫特辦公室時，頭上冒的話。' },
  { group: '日常（基地裡）', key: 'idleWinterBedroom', who: 'red', sub: '🚪 溫特辦公室・寢室專屬', label: '在溫特寢室的頭上泡泡', when: '只在 <b>2F溫特寢室</b>：走進去約 2 秒先冒一句，之後每隔 <b>13～18 秒</b>隨機一句，<b>不說</b>平常的閒晃台詞。<b>沒填</b>就照原本的。', short: '雷德跟進溫特寢室時，頭上冒的話。' },
  { group: '日常（基地裡）', key: 'mealInvite', label: '接受吃飯邀請', when: '在基地跟他對話、選右邊的「🍽️ 邀請吃飯」時，頭上冒出這一句（隨機一句）。沒填就不說話（照樣跟去吃）。' },
  { group: '日常（基地裡）', key: 'idleSoothe', label: '在疏導室閒晃（負荷高被送來）', when: '負荷 <b>30</b> 以上、回基地時被送到 <b>2F疏導室</b>：改說這裡的泡泡，<b>不說</b>平常的閒晃台詞（每隔 13～18 秒隨機一句）。沒填就不說話。' },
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
  { group: '送禮與委託', key: 'requestKey', label: '委託：交給你回憶鑰匙', when: '好感度跨過門檻（好感編輯器「🔑 回憶鑰匙」，例如 15、30、45、60、75），把回憶鑰匙交給溫特時說的話（隨機一句）。只有好感編輯器裡設定會給鑰匙的人才用得到；沒填就用「委託：完成時交給你東西」那句。' },
  { group: '送禮與委託', key: 'requestReward', label: '委託：完成時交給你東西', when: '照他想吃的送了之後，交給溫特禮物或異質碎片時說的話（隨機一句）。給什麼在好感編輯器「🍙 今日想吃委託」設定。' },
  // 隊員跑來打招呼（js/favor-reach.js）：打招呼名單的人才有這兩格；名單、次數、機率在好感編輯器「📱 隊員主動找溫特」
  // T-Pad「訊息」（RINE）的訊息內容 2026-12-18 起搬到 📱 RINE編輯器（data/rine.js），不在這裡
  ...(() => {
    const WG = ((typeof FAVOR_REACH !== 'undefined' ? FAVOR_REACH : {}).greet || {}).who || [];   // 名單在好感編輯器「📱 隊員主動找溫特」勾選
    return [
      { group: '跑來打招呼', who: WG, key: 'greet', label: '跑來打招呼（頭上泡泡）', when: '在基地時，好感度夠高的他偶爾會自己跑到溫特旁邊，到了之後頭上冒這一句（隨機一句）。沒填就不說話（照樣會跑來）。' },
      { group: '跑來打招呼', who: WG, key: 'greetGift', label: '打招呼時給溫特小禮物', item: true, when: '他跑來打招呼時找他說話，先說這一句、再把小禮物（零食飲料或異質碎片）交給溫特（隨機一句）。沒填就只顯示「○○給了你……」的系統訊息。' },
    ];
  })(),
  { group: '戰鬥中', key: 'battle', label: '出勤時的頭上泡泡', when: '戰鬥地圖中，每隔 <b>13～18 秒</b>隨機冒出一句。' },
  { group: '戰鬥中', key: 'lowSp', label: '嚮導 SP 偏低・頭暈', when: '嚮導 SP 低於 <b>40</b> 時說一句；恢復到 45 以上後可再次觸發。' },
  { group: '戰鬥中', key: 'askFirstAid', label: '嚮導：跟部隊長要急救包', when: '嚮導身上的<b>急救包用完</b>、部隊長背包裡有，而且物資箱沒有（或部隊長比較近）時，走到部隊長旁邊說一句；等著的時候每 <b>9 秒</b>再說一次（js/camp-supply.js 的 CAMP_SUPPLY.ask）。<b>克莉思不說這句</b>，她直接拿（見下面）。' },
  { group: '戰鬥中', key: 'askAlmond', label: '嚮導：跟部隊長要杏仁水', when: '同上，要的是<b>杏仁水</b>（SP 少到可以喝一瓶時才會來要）。' },
  { group: '戰鬥中', key: 'askThanks', label: '嚮導：部隊長給了補給', when: '嚮導跑來要東西、部隊長點他的頭像按「給急救包」「給杏仁水」給他時說一句。' },
  { group: '戰鬥中', key: 'grabBag', label: '嚮導：直接從部隊長背包拿東西', when: '<b>只有克莉思會這樣做</b>（CAMP_SUPPLY.grabbers）：急救包或杏仁水用完時，走到部隊長旁邊直接從背包拿走，同時說這句。其他嚮導填了也不會用。' },
  // 嚮導自動發動技能時喊的話：技能格 id → 名字（標題會換成角色自己的技能名稱；js/guide-skills.js 讀）
  ...[['a-1', '上排技能（A 系列）'], ['b-1', '下排技能（B 系列）'], ['ult', '終極核心大招']].map(([id, name]) => ({
    group: '戰鬥中', key: 'skill_' + id, label: '發動技能時喊的話：' + name, skill: id,
    when: '嚮導學會這一招後，戰鬥中<b>自動發動的瞬間</b>頭上喊一句（隨機一句）。沒填就不喊。技能的名稱、效果、條件在 🧑‍🚀 Y102隊員裝備／技能編輯器改。',
  })),
  { group: '戰鬥中', key: 'ultimate', label: '放大招時喊的話', when: '大招冷卻好、<b>放大招的瞬間</b>。' },
  { group: '戰鬥中', key: 'bitten', label: '在黑暗中被咬', when: '待在暗處被 Smiler 咬到、還站得住時。' },
  { group: '戰鬥中', key: 'fogThick', label: '霧變濃了', when: '森林的霧<b>變濃</b>時，站在霧裡的其中一位隊友說一句（霧會隨機變濃、變淡；變濃時隊友看不遠、命中率下降、走路變慢）。' },
  { group: '戰鬥中', key: 'guard', label: '衝去保護部隊長', when: '部隊長被怪物攻擊、他衝過去保護時（每 <b>6 秒</b>最多一次）。' },
  { group: '戰鬥中', key: 'drown', label: '溺水', when: '池核的水漲回來時還待在深水區、沒坐救生圈，<b>每秒扣 1 HP</b>，每隔 <b>6～10 秒</b>喊一句（js/pool-tide.js）。' },
  { group: '戰鬥中', key: 'poolFall', label: '掉進水池', when: '走在深水區旁邊太靠近水邊、或硬往深水走，<b>失足搖晃的那一刻</b>說一句，接著掉進水裡掙扎（js/pool-fall.js）。溫特也可以填。' },
  { group: '戰鬥中', key: 'poolStruggle', label: '被噴進水裡（慌張）', when: '被魚頭王的水柱噴飛、<b>直接掉進深水的那一刻</b>喊一句（js/pool-fall.js）。溫特也可以填。' },
  { group: '戰鬥中', key: 'wantRing', label: '沒有游泳圈，只能在池邊看', when: '溫特坐游泳圈下水、他跟到池邊，但<b>身上沒有游泳圈</b>、只能留在岸上時說一句（隔一陣子才會再說；js/swim-ring.js）。沒填就不說。' },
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
  { group: '玩家自己說的話', key: 'farSideSealed', label: '另一邊被封住', when: '走進捷運出入口，但<b>對面地圖的入口還封著</b>（例如 Z62 的捷運入口沒解封就從 R89 過去）時，人留在原地，下方對話框說一句。沒填就只說「……」。' },
  { group: '玩家自己說的話', key: 'mealTake', label: '拿起餐盤', when: '在食堂的<b>餐盤架拿餐盤</b>時，下方對話框說一句。沒填就不說。' },
  { group: '玩家自己說的話', key: 'swimRingHint', label: '沒泳圈想下深水', when: '身上<b>沒有泳圈</b>、一直往深水區走時，頭上冒一句提示（有泳圈的話改成腳下出現「進入水中」）。沒填就不顯示。' },
  { group: '玩家自己說的話', key: 'drownStart', label: '開始溺水', when: '池核的水漲回來時溫特還在深水區、沒坐救生圈，<b>開始溺水的那一刻</b>頭上喊一句。沒填就不說。' },
  { group: '玩家自己說的話', key: 'tideSwitch', label: '水又漲回來（自言自語）', when: '池核的水<b>開始漲回來</b>、深水區沒有隊友時，溫特頭上自言自語一句（提示要去找抽水的開關）。溫特旁邊最近的水是<b>永遠深水</b>（例如 W118 右邊的超深水區，抽不乾）時不說。沒填就不說。' },
  { group: '玩家自己說的話', key: 'valveNoPower', label: '發電機還沒開就按抽水閥', when: '發電機（抽水機）<b>還沒全部打開</b>就去按抽水閥，溫特頭上說一句（提示要先做什麼）。沒填就不說。' },
  { group: '玩家自己說的話', key: 'coreHurry', label: '打太久，還沒找到核心', when: '一場作戰打到 <b>25 分鐘</b>、之後<b>每 5 分鐘</b>，地圖上還有沒找到的異質核心時，溫特頭上提醒一句（時間在 data/balance.js 的 CORE_HURRY 調）。沒填就不說。' },
  // 報告任務（通訊員）：每個任務一格，任務清單在 data/missions.js
  ...(typeof MISSIONS !== 'undefined' ? MISSIONS : []).map(m => ({
    group: '報告任務（通訊員）', key: 'brief_' + m.id, label: '報告任務：' + m.name, ordered: true,
    when: '「' + m.name + '」開放後，回到應變中心時他會走過來，先問要不要聽，玩家按「聽取主要任務」才<b>依序</b>一句一句報告這個任務（只報告一次；一次只報告一件事）。',
  })),
  // 入口還封著的提醒（通訊員）：js/missions.js 的 sealedBriefPending
  { group: '報告任務（通訊員）', key: 'brief_sealed', label: '提醒：捷運入口還封著', ordered: true,
    when: '打完一區回到應變中心，<b>沒有新區域可以出擊</b>、而且下一區被那一區<b>還封著的捷運入口</b>擋住時（要用異質鑰匙解封才會開放），他會走過來先問要不要聽，玩家按「聽取主要任務」才<b>依序</b>說完（每個被擋住的地方只提醒一次）。<b>{from}</b> 會換成有封鎖入口的那一區、<b>{area}</b> 會換成被擋住的下一區。沒填就不提醒。' },
  // 報告 BOSS 特別獎金（通訊員）：每隻 BOSS 一格，名單、經費、異質碎片在 data/rewards.js（🏅 獎勵編輯器）
  ...(typeof BOSS_BOUNTIES !== 'undefined' ? BOSS_BOUNTIES : []).map(b => ({
    group: '報告任務（通訊員）', key: 'bounty_' + b.id, label: '特別獎金：' + b.name, ordered: true,
    when: '討伐' + b.name + '後回到應變中心，他會走過來先問要不要領，玩家按「領取獎勵」才<b>依序</b>報告（每次討伐都會報告，一筆一筆問，排在報告任務前面）。<b>{money}</b> 會換成經費（' + b.money + '）、<b>{crystals}</b> 會換成異質碎片（' + (b.crystals || 0) + '）。金額在 🏅 獎勵編輯器改。',
  })),
  // 報告區域控制獎勵（通訊員）：作戰桌上每一區一格＋全區一格，經費、異質碎片在 data/rewards.js（🏅 獎勵編輯器）
  ...(typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map).map(m => ({
    group: '報告任務（通訊員）', key: 'zoneReward_' + m.id, label: '控制獎勵：' + m.name, ordered: true,
    when: '<b>徹底控制</b>「' + m.name + '」（核心全破＋異質體清光）後回到應變中心，他會走過來先問要不要領，玩家按「領取獎勵」才<b>依序</b>報告（每次徹底控制都會報告，一區一區問，排在特別獎金後面）。<b>{money}</b> 會換成經費、<b>{crystals}</b> 會換成異質碎片（控制好幾次會加總）。金額在 🏅 獎勵編輯器改。沒填就用預設的一句。',
  })),
  { group: '報告任務（通訊員）', key: 'zoneReward_all', label: '台北車站大廳過關獎勵', ordered: true,
    when: '每次<b>打完台北車站大廳</b>（🏅 獎勵編輯器選的最後一區）回到應變中心，他會報告過關獎勵（固定金額，每次都給）。<b>{money}</b>、<b>{crystals}</b> 會換成經費、異質碎片。金額在 🏅 獎勵編輯器改。沒填就用預設的一句。' },
  // 通訊員共用的問話、預設台詞（js/missions.js 的 brieferLine、js/quests.js）；沒填會說「……」
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askBounty', label: '問：領取 BOSS 特別獎金', sub: '❓ 先問要不要聽', vars: {name: 'BOSS 的名字'}, short: '有 BOSS 特別獎金可以領時，先問的一句。', when: '有 BOSS 特別獎金可以領時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askZone', label: '問：領取區域控制獎勵', sub: '❓ 先問要不要聽', vars: {name: '區域的名字'}, short: '有區域控制獎勵可以領時，先問的一句。', when: '有區域控制獎勵可以領時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askZoneAll', label: '問：領取最後一區的過關獎勵', sub: '❓ 先問要不要聽', vars: {name: '最後一區的名字'}, short: '有台北車站大廳的過關獎勵可以領時，先問的一句。', when: '有台北車站大廳的過關獎勵可以領時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askMain', label: '問：聽主要任務', sub: '❓ 先問要不要聽', short: '有新的主要任務要報告時，先問的一句。', when: '有新的主要任務要報告時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askSealed', label: '問：聽捷運入口的提醒', sub: '❓ 先問要不要聽', short: '要提醒捷運入口還封著時，先問的一句。', when: '要提醒捷運入口還封著時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askSideDone', label: '問：聽支線回報', sub: '❓ 先問要不要聽', vars: {name: '支線的名字'}, short: '支線完成、可以回報時，先問的一句。', when: '支線完成、可以回報時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'askSideNew', label: '問：聽新的支線', sub: '❓ 先問要不要聽', vars: {name: '支線的名字'}, short: '有新的支線指令時，先問的一句。', when: '有新的支線指令時，先問的一句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'anyBounty', label: 'BOSS 特別獎金（共用）', sub: '📄 沒寫專屬台詞時說的', vars: {name: 'BOSS 的名字', reward: '獎勵內容（經費、碎片…）'}, short: '某隻 BOSS 的「特別獎金」格子沒填時，改說這句。', when: '某隻 BOSS 的「特別獎金」格子沒填時，改說這句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'anyZone', label: '區域控制獎勵（共用）', sub: '📄 沒寫專屬台詞時說的', vars: {name: '區域的名字', reward: '獎勵內容（經費、碎片…）'}, short: '某一區的「控制獎勵」格子沒填時，改說這句。', when: '某一區的「控制獎勵」格子沒填時，改說這句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'anyZoneAll', label: '最後一區的過關獎勵（共用）', sub: '📄 沒寫專屬台詞時說的', vars: {name: '最後一區的名字', reward: '獎勵內容（經費、碎片…）'}, short: '「台北車站大廳過關獎勵」格子沒填時，改說這句。', when: '「台北車站大廳過關獎勵」格子沒填時，改說這句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'anySideDone', label: '支線完成（共用）', sub: '📄 沒寫專屬台詞時說的', vars: {name: '支線的名字', reward: '獎勵內容（經費、碎片…）'}, short: '那條支線在獎勵編輯器沒寫完成台詞時，改說這句。', when: '那條支線在獎勵編輯器沒寫完成台詞時，改說這句。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: REPORTERS, key: 'anySideNew', label: '新的支線（共用）', sub: '📄 沒寫專屬台詞時說的', vars: {name: '支線的名字', goal: '目標', count: '目標數量'}, short: '那條支線在獎勵編輯器沒寫派發台詞時，改說這句。', when: '那條支線在獎勵編輯器沒寫派發台詞時，改說這句。 有好幾句就隨機說一句。' },
  // 卡太久沒有進展：問要不要幫忙指路（js/stuck-hint.js）
  { group: '報告任務（通訊員）', who: HELPERS, key: 'askStuck', label: '卡太久：問要不要幫忙（無線電）', sub: '🧭 卡太久時幫忙指路', short: '戰鬥地圖裡太久沒有進展時，用無線電問要不要幫忙。', when: '戰鬥地圖裡<b>一直沒有進展</b>（幾分鐘在 UI 編輯器「目前任務文字」調）時，用無線電問的一句。沒填就不會問。艾德林住院或倒下時由諾亞問。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: HELPERS, key: 'askStuckNear', label: '卡太久：問要不要幫忙（就在旁邊）', sub: '🧭 卡太久時幫忙指路', short: '同上，但他就在隊伍裡、站在溫特附近時說的。', when: '跟上一格一樣，但他<b>就在隊伍裡、站在溫特附近</b>時說的。沒填就用上一格。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: HELPERS, key: 'askStuckCore', label: '答應幫忙：指向異質核心', sub: '🧭 卡太久時幫忙指路', short: '玩家按「麻煩你了」，箭頭指向最近的異質核心時。', when: '玩家按「麻煩你了」、箭頭指向最近的<b>異質核心</b>時說的。沒填就只出現箭頭。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: HELPERS, key: 'askStuckExit', label: '答應幫忙：指向捷運入口', sub: '🧭 卡太久時幫忙指路', short: '玩家按「麻煩你了」，箭頭指向封住的捷運入口時。', when: '玩家按「麻煩你了」、箭頭指向<b>還封著的捷運入口</b>時說的（核心全部打破之後）。沒填就只出現箭頭。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', who: HELPERS, key: 'askStuckNo', label: '拒絕幫忙', sub: '🧭 卡太久時幫忙指路', short: '玩家按「不用，我再找找」時。', when: '玩家按「不用，我再找找」時說的。沒填就直接收起來。 有好幾句就隨機說一句。' },
  { group: '報告任務（通訊員）', key: 'endingReturn', label: '結局：回到應變中心', ordered: true,
    when: '打倒最終 BOSS、搭列車逃出台北車站大廳、看完工作人員名單後回到應變中心，他會走過來<b>依序</b>說完這幾句（每次看完結局都會說，排在獎金報告前面）。說完後跳出「全部地圖控制成功」成就和感謝視窗（js/final-ending.js）。' },
  // 結局：最終 BOSS 後搭上紫黑色列車，在車廂裡跑工作人員名單（js/final-ending.js）
  { group: '結局（最後的列車）', key: 'escapeTrain', label: '崩塌時在列車裡等溫特', when: '打倒最終 BOSS、大廳崩塌時，他（有出勤的隊員）自己逃進列車車廂後，會<b>隨機</b>在頭上冒泡泡說一句（催溫特快上車）。還在路上跑的時候不說話。沒填就不說話。' },
  { group: '結局（最後的列車）', key: 'endingTrain', label: '列車車廂裡的閒聊', when: '打倒最終 BOSS、搭上列車後的結局車廂：跑工作人員名單時，他（有出勤的隊員）會<b>隨機</b>在頭上冒泡泡說一句；溫特走到他旁邊按 Space 也會說一句。沒填就不說話。' },
  // 慶功宴（js/party.js）
  { group: '慶功宴', who: ['eldrin'], key: 'partyAsk', label: '問要不要辦', sub: '🎤 主持慶功宴', short: '在作戰桌旁選「🎉 慶功宴」時，問溫特要不要辦。', when: '在作戰桌旁選「🎉 慶功宴」時，問溫特要不要辦。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyFundAsk', label: '提醒有士氣補助', sub: '🎤 主持慶功宴', short: '接在「問要不要辦」後面的一句（測試模式不說）。', when: '接在「問要不要辦」後面的一句（測試模式不說）。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyYes', label: '決定要辦', sub: '🎤 主持慶功宴', short: '選「辦慶功宴」之後說，說完就去餐廳。', when: '選「辦慶功宴」之後說，說完就去餐廳。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyNo', label: '決定不辦', sub: '🎤 主持慶功宴', short: '選「不辦」之後說。', when: '選「不辦」之後說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyReady', label: '開始前的說明', sub: '🎤 主持慶功宴', short: '到餐廳後、按「開始！」之前的說明。', when: '到餐廳後、按「開始！」之前的說明。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyAway', label: '有人沒來', sub: '🎤 主持慶功宴', vars: {names: '沒來的人（用「、」隔開）'}, short: '座位不夠、有人這場沒來時，接在「開始前的說明」後面說。', when: '座位不夠、有人這場沒來時，接在「開始前的說明」後面說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyEnd', label: '結束（結算畫面）', sub: '🎤 主持慶功宴', short: '結算畫面最上面的一句。拿到補助時多說的話在 🏅 獎勵編輯器「慶功宴士氣補助」改。', when: '結算畫面最上面的一句。拿到補助時多說的話在 🏅 獎勵編輯器「慶功宴士氣補助」改。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyNoFund', label: '沒有補助', sub: '🎤 主持慶功宴', short: '大家不太開心、補助是 $0 時，結算多說的一句。', when: '大家不太開心、補助是 $0 時，結算多說的一句。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['eldrin'], key: 'partyEarlyNoFund', label: '提早結束、沒有補助', sub: '🎤 主持慶功宴', short: '按「提早結束」散場時，結算多說的一句。', when: '按「提早結束」散場時，結算多說的一句。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['noah'], key: 'partyHelp', label: '起身幫忙端餐', sub: '🎤 主持慶功宴', short: '艾德林忙不過來、諾亞起身幫忙端餐時說。', when: '艾德林忙不過來、諾亞起身幫忙端餐時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyOrder', label: '點餐', sub: '🍽️ 點餐和吃飯', vars: {dish: '菜名'}, short: '溫特來點餐時說。', when: '溫特來點餐時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyWaitOrder', label: '等太久：還沒人來點餐', sub: '🍽️ 點餐和吃飯', short: '等人來點餐等太久時抱怨。', when: '等人來點餐等太久時抱怨。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyWaitFood', label: '等太久：餐還沒來', sub: '🍽️ 點餐和吃飯', short: '點完餐等太久時抱怨。', when: '點完餐等太久時抱怨。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyThanks', label: '餐送到了', sub: '🍽️ 點餐和吃飯', short: '送對餐點時道謝。', when: '送對餐點時道謝。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['red'], key: 'partyBurnt', label: '吃到烤焦的菜', sub: '🍽️ 點餐和吃飯', short: '收到烤焦的菜時說（只有雷德連烤焦的也吃，其他人會跳「裝錯了」）。', when: '收到烤焦的菜時說（只有雷德連烤焦的也吃，其他人會跳「裝錯了」）。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyAgainTray', label: '追加：第二盤', sub: '🍽️ 點餐和吃飯', short: '吃完想再吃一盤時說。', when: '吃完想再吃一盤時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyAgainSweet', label: '追加：甜點', sub: '🍽️ 點餐和吃飯', vars: {dish: '甜點的名字'}, short: '吃完想吃甜點時說。', when: '吃完想吃甜點時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_GUESTS, key: 'partyAgainSoup', label: '追加：湯', sub: '🍽️ 點餐和吃飯', short: '吃完想喝湯時說。', when: '吃完想喝湯時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['avaren'], key: 'partyRefuse', label: '拒絕不是艾德林拿來的餐', sub: '🍽️ 點餐和吃飯', short: '不是艾德林送來的餐，阿瓦倫都不收，會說這句。', when: '不是艾德林送來的餐，阿瓦倫都不收，會說這句。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['taana'], key: 'partyWontEat', label: '絕對不吃的菜', sub: '🍽️ 點餐和吃飯', vars: {dish: '菜名'}, short: '餐盤裡有絕對不吃的菜（三色豆）時拒絕。', when: '餐盤裡有絕對不吃的菜（三色豆）時拒絕。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['chris'], key: 'partySneakGo', label: '起身去偷吃', sub: '🧀 偷吃', short: '離開座位、走去開冰箱時說。', when: '離開座位、走去開冰箱時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['chris'], key: 'partySneakEat', label: '正在偷吃', sub: '🧀 偷吃', short: '站在冰箱前開始偷吃時說。', when: '站在冰箱前開始偷吃時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['chris'], key: 'partySneakDone', label: '偷吃完了', sub: '🧀 偷吃', short: '沒人阻止、偷吃完時說。', when: '沒人阻止、偷吃完時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['chris'], key: 'partySneakReply', label: '被阻止後的回話', sub: '🧀 偷吃', short: '被溫特阻止之後回的話。', when: '被溫特阻止之後回的話。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: ['winter'], key: 'partyStop', label: '阻止克莉思偷吃', sub: '🧀 偷吃', short: '走到偷吃的克莉思旁邊按互動鍵時說。', when: '走到偷吃的克莉思旁邊按互動鍵時說。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_ALL, key: 'partyHigh', label: '評語：很滿意', sub: '💬 結算的評語', short: '結算按「看評語」、滿意程度 75 以上。', when: '結算按「看評語」、滿意程度 75 以上。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_ALL, key: 'partyMid', label: '評語：普通', sub: '💬 結算的評語', short: '結算按「看評語」、滿意程度 45～74。', when: '結算按「看評語」、滿意程度 45～74。 有好幾句就隨機說一句。' },
  { group: '慶功宴', who: PARTY_ALL, key: 'partyLow', label: '評語：不太滿意', sub: '💬 結算的評語', short: '結算按「看評語」、滿意程度不到 45。', when: '結算按「看評語」、滿意程度不到 45。 有好幾句就隨機說一句。' },
  // 新手教學（新手區戰鬥地圖，js/tutorial.js）：who＝這一格是誰說的，只有那個人會有
  { group: '新手教學', who: 'winter', key: 'tutBoom', label: '開場：聽到爆炸聲', ordered: true, when: '第一次進新手區，遠處傳來爆炸聲、畫面搖晃後，溫特說的話。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tutRadio', label: '開場：無線電響了', ordered: true, when: '爆炸後無線電接起來時，提醒溫特。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'theonie', key: 'tutRescue', label: '開場：無線電求救', ordered: true, when: '希奧妮從無線電求救（名字後面會加「（無線電）」）。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tutGo', label: '開場：出發救人', ordered: true, when: '無線電掛斷後，回應並催溫特出發。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_intro', label: '出發前準備', ordered: true, when: '開場演完、選了「看教學」之後的第一段提示。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_wave', label: '史萊姆突襲', ordered: true, when: '路障北邊冒出史萊姆時提醒，順便教移動和開槍。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_supply', label: '物資箱', ordered: true, when: '第一次走到物資箱旁邊。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_armor', label: '裝備箱', ordered: true, when: '第一次走到裝備箱旁邊。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_refill', label: '彈藥箱', ordered: true, when: '第一次走到彈藥箱旁邊。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_hp', label: '溫特受傷', ordered: true, when: '溫特 HP 偏低、沒有隊員受傷時，教他用急救包。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_aid', label: '隊員受傷', ordered: true, name: '那位隊員', when: '隊員 HP 偏低時，帶溫特走過去用急救包。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_almond', label: '杏仁水', ordered: true, when: '第一次疏導完、SP 有少時，教他喝杏仁水。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_spLow', label: 'SP 偏低（有杏仁水）', ordered: true, when: '溫特 SP 偏低、身上有杏仁水。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_spLowNone', label: 'SP 偏低（沒有杏仁水）', ordered: true, when: '溫特 SP 偏低、身上沒有杏仁水。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_dark', label: '站在暗處', ordered: true, when: '溫特在暗處站一下時，教他用照明彈。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_light', label: '蓋探照燈', ordered: true, when: '照明彈教完後，教他蓋探照燈。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_enemy', label: '看到怪物', ordered: true, when: '第一次看到怪物，教他指派隊員巡邏。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_taint', label: '隊員汙染升高', ordered: true, name: '那位隊員', when: '隊員汙染升高時，教他疏導。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_core', label: '異質核心', ordered: true, when: '第一次看到異質核心。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_exit', label: '出口', ordered: true, when: '走到出口附近。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '新手教學', who: 'eldrin', key: 'tut_key', label: '拿到異質鑰匙', ordered: true, when: '打破核心、拿到異質鑰匙後（跳過教學也會說）。<b>依序</b>說完（只說一次）。沒填就跳過。' },
  { group: '保留（遊戲不會用）', key: 'reserve', label: '保留台詞', when: '先收起來的台詞，<b>遊戲不會說</b>。之後要用時，複製到上面的情境就好（例如角色搬到別的地方時）。' },
];
// 每一組的小圖示（右邊最上面的跳轉按鈕、分組標題用）
const GROUP_ICON = { '找他說話': '💬', '日常（基地裡）': '🏠', '送禮與委託': '🎁', '跑來打招呼': '👋', '戰鬥中': '⚔️', '戰鬥中・被怪物攻擊': '🩹', '汙染與暴走': '☣️',
  '玩家自己說的話': '🙋', '報告任務（通訊員）': '📋', '結局（最後的列車）': '🚇', '新手教學': '🎓', '慶功宴': '🎉', '保留（遊戲不會用）': '📦', '狂戰士人格（高汙染時性格大變）': '🔥' };
// ---- 右邊的分頁：一次只顯示一組情境（分頁只是畫面怎麼排，不影響存檔內容） ----
// groups＝這個分頁放哪些 SITUATIONS 的 group；rage＝狂戰士人格那一頁
const TABS = [
  { id: 'talk', icon: '💬', name: '找他說話', groups: ['找他說話'], intro: '走到他旁邊按 Space 時說的話。' },
  { id: 'daily', icon: '🏠', name: '基地日常', groups: ['日常（基地裡）'], intro: '在基地裡閒晃、吃飯、住院時說的話。' },
  { id: 'gift', icon: '🎁', name: '送禮委託', groups: ['送禮與委託'], intro: '送他東西、完成「今日想吃」委託時說的話。' },
  { id: 'reach', icon: '👋', name: '打招呼', groups: ['跑來打招呼'], intro: '隊員在基地主動跑來溫特旁邊打招呼時說的話。只有好感編輯器「📱 隊員主動找溫特」勾選的人有這頁。T-Pad「訊息」（RINE）的私訊、群組聊天在「📱 RINE編輯器」。' },
  { id: 'battle', icon: '⚔️', name: '戰鬥中', groups: ['戰鬥中'], intro: '出勤地圖裡說的話。' },
  { id: 'hurt', icon: '🩹', name: '被攻擊', groups: ['戰鬥中・被怪物攻擊'], intro: '被怪物打到、被特殊招式抓住時說的話。' },
  { id: 'taint', icon: '☣️', name: '汙染暴走', groups: ['汙染與暴走'], intro: '汙染太高、暴走、被疏導時說的話。' },
  { id: 'rage', icon: '🔥', name: '狂戰士', rage: true },
  { id: 'player', icon: '🙋', name: '自己說的話', groups: ['玩家自己說的話'], intro: '溫特（玩家）自己碰到狀況時說的話。艾德林帶隊時先用艾德林自己填的，沒填才用溫特的。' },
  { id: 'report', icon: '📋', name: '通訊員報告', groups: ['報告任務（通訊員）'], intro: '回到應變中心時，通訊員走過來依序報告的內容。' },
  { id: 'party', icon: '🎉', name: '慶功宴', groups: ['慶功宴'], intro: '辦慶功宴（食堂出餐小遊戲）時說的話。' },
  { id: 'tutorial', icon: '🎓', name: '新手教學', groups: ['新手教學'], intro: '新手區的開場和教學時說的話。動畫卡片上的操作說明（例如「按 C 疏導」）不是角色說的，在 js/tutorial.js 的 TUTORIAL.cards。' },
  { id: 'ending', icon: '🚇', name: '結局', groups: ['結局（最後的列車）'], intro: '打倒最終 BOSS 後，在最後的列車上說的話。' },
  { id: 'reserve', icon: '📦', name: '保留', groups: ['保留（遊戲不會用）'], intro: '先收起來的台詞，遊戲不會說。要用的時候複製到其他格子。' },
];
// 分頁裡再分小段（沒寫的放在最前面、不加小標題）
function subOf(s) {
  const k = s.key;
  if (s.sub) return s.sub;
  if (s.skill) return '🧰 嚮導專用';
  if (['lowSp', 'askFirstAid', 'askAlmond', 'askThanks', 'grabBag'].includes(k)) return '🧰 嚮導專用';
  if (['drown', 'poolFall', 'poolStruggle', 'wantRing'].includes(k)) return '🌊 掉進水裡';
  if (k.startsWith('gift')) return '🎁 收到禮物';
  if (k.startsWith('request')) return '🍙 今日想吃委託';
  if (k.startsWith('brief_')) return '📋 任務簡報';
  if (k.startsWith('bounty_')) return '💰 BOSS 特別獎金';
  if (k.startsWith('zoneReward_')) return '🏅 區域控制獎勵';
  if (k === 'endingReturn') return '🎬 看完結局';
  return '';
}
// 每一格的一句話短說明（長的說明收在「詳細說明」裡，就是上面 SITUATIONS 的 when）
const SHORT = {
  firstTalk: '第一次找他說話時，依序說完（只說一次）。', talk: '平常找他說話，隨機說一句（第一階段：好感度還不高時）。',
  talk4: '升到專屬等級後，平常說話大部分說這裡的（偶爾說以前的）。', talk2: '好感度 ' + favorTalkTier('talk2') + ' 以上時，平常說話大部分說這裡的（偶爾說以前的）。', talk3: '好感度 ' + favorTalkTier('talk3') + ' 以上時，平常說話大部分說這裡的（偶爾說以前的）。', chat: '找他說話時，偶爾（大約四次一次）改說這裡的。',
  npc: '舊的格子：上面三格都沒填才會用到。',
  idle: '在基地閒晃時，頭上偶爾冒一句。', idleMeal: '在食堂閒晃、吃飯時頭上冒的話。', mealInvite: '答應一起去吃飯時說的話。',
  idleSoothe: '負荷太高、被送到疏導室時頭上冒的話。', idleHospital: '受傷住院時頭上冒的話。', talkHospital: '住院時找他說話（他在睡覺）。',
  giftLove: '送他最愛的東西時說。', giftLike: '送他喜歡的東西時說。', giftNormal: '送他普通的東西時說。', giftDislike: '送他不喜歡的東西時說。',
  giftCostume: '送他扭蛋轉到的服裝時說。', giftAfter: '備用：上面的反應沒填時才說這裡的。', giftRefuse: '送他不收的東西時，拒絕的話。',
  requestAsk: '他想吃東西時，找他說話先說這句。', requestKey: '好感度到門檻、交出回憶鑰匙時說。', requestReward: '完成委託、交出禮物或異質碎片時說。',
  battle: '出勤時頭上偶爾冒一句。', lowSp: '嚮導 SP 太低、頭暈時說。', askFirstAid: '急救包用完，跑來跟部隊長要。', askAlmond: '杏仁水用完，跑來跟部隊長要。',
  askThanks: '部隊長給了補給時道謝。', grabBag: '只有克莉思會用：直接從部隊長背包拿東西。', ultimate: '放大招的那一刻喊的話。',
  bitten: '在黑暗中被 Smiler 咬到時。', fogThick: '森林的霧變濃時。', guard: '衝過去保護部隊長時。',
  wantRing: '沒有游泳圈、只能留在池邊看時說。',
  drown: '在深水區溺水時，每隔幾秒喊一句。', poolFall: '太靠近水邊、失足掉進水池的那一刻。', poolStruggle: '被魚頭王的水柱噴進深水的那一刻。',
  hurt: '被怪物打到時偶爾說一句。', lowHp: '血量掉到 3 成以下時。', down: '血量歸零、倒下的那一刻。', swallowed: '被虱目魚小子吞掉時。',
  rooted: '被絲瓜小姐的藤蔓纏住時。', slammed: '被葫蘆猴壓到時。', rammed: '被鳥頭人撞飛時。', vineGrab: '被森林藤蔓抓走時。', vineLand: '被藤蔓丟下來、摔在地上時。',
  confusedAttack: '中了混亂鱗粉、打到自己人時。', confusedHit: '被混亂的隊友打到時。',
  taintWarn: '汙染超過 85、快要暴走時。', berserk: '汙染到 100、暴走的那一刻。', relief: '快暴走時被疏導、降回 70 以下。', soothed: '從暴走被疏導、恢復清醒時。', friendlyHit: '被暴走的隊友打到時。',
  lockedDoor: '按鎖住的門時（下方對話框）。', lockedNeedKey: '身上沒有需要的鑰匙（卡）時。', farSideSealed: '對面地圖的捷運入口還封著、過不去時。', mealTake: '在食堂拿餐盤時。', swimRingHint: '沒有泳圈還一直往深水走時。',
  drownStart: '開始溺水的那一刻。', tideSwitch: '水開始漲回來時自言自語。', valveNoPower: '發電機還沒開就按抽水閥時。',
  brief_sealed: '下一區的入口還封著時，回基地提醒要用異質鑰匙解封（每處只提醒一次）。',
  zoneReward_all: '打完台北車站大廳，回基地報告過關獎勵。', endingReturn: '看完結局回到基地時，依序說完。',
  escapeTrain: '大廳崩塌時，在列車裡催溫特上車。', endingTrain: '結局車廂裡隨機閒聊。', reserve: '先收起來的台詞，遊戲不會用。',
};
function shortOf(s) {
  if (SHORT[s.key]) return SHORT[s.key];
  if (s.short) return s.short;
  if (s.skill) return '戰鬥中自動發動這一招時，頭上喊的話。';
  if (s.who) return s.when.replace(/<b>依序<\/b>.*$/, '');
  if (s.key.startsWith('brief_')) return '任務開放後回基地，依序報告這個任務（只報告一次）。';
  if (s.key.startsWith('bounty_')) return '打倒這隻 BOSS 後回基地，報告特別獎金。';
  if (s.key.startsWith('zoneReward_')) return '徹底控制這一區後回基地，報告控制獎勵。';
  return '';
}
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
const MATE_HURT_SITUATIONS = ['hurt', 'lowHp', 'down', 'swallowed', 'rooted', 'slammed', 'rammed', 'vineGrab', 'vineLand', 'confusedAttack', 'confusedHit', 'drown', 'poolFall', 'poolStruggle', 'wantRing'];   // drown：池核溺水（js/pool-tide.js）；poolFall：失足掉進深水、poolStruggle：被噴進深水（js/pool-fall.js）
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
    for (const [key, lines] of Object.entries(entry)) if ((key.startsWith('brief_') || key.startsWith('bounty_') || key.startsWith('zoneReward_') || key.startsWith('skill_') || key.startsWith('tut') || key.startsWith('party') || /^(ask|any)[A-Z]/.test(key) || ['lowSp', 'askFirstAid', 'askAlmond', 'askThanks', 'grabBag', 'endingTrain', 'escapeTrain', 'endingReturn'].includes(key) || GIFT_SITUATIONS.includes(key) || MATE_HURT_SITUATIONS.includes(key) || PLAYER_SITUATIONS.includes(key)) && !(key in draft.characters[id])) draft.characters[id][key] = clone(lines);
  }
}
// 通訊員還沒有某個任務的報告格時，補一個空的，編輯器才會顯示（data/missions.js 的 MISSION_BASE.briefer）
// 兵分兩路：艾德林帶隊回來時改由溫特報告（data/missions.js 的 SQUADS 的 briefer），溫特也有這幾格
if (typeof CHARACTERS !== 'undefined' && CHARACTERS.winter && !draft.characters.winter) draft.characters.winter = DIALOGUES.characters && DIALOGUES.characters.winter ? clone(DIALOGUES.characters.winter) : { talk: [] };
const BRIEFERS = typeof MISSION_BASE !== 'undefined' ? [MISSION_BASE.briefer, ...Object.values(typeof SQUADS !== 'undefined' ? SQUADS : {}).map(s => s.briefer).filter(Boolean)] : [];
if (typeof MISSIONS !== 'undefined') for (const who of new Set(BRIEFERS)) {
  const entry = draft.characters[who]; if (!entry) continue;
  for (const m of MISSIONS) if (!(('brief_' + m.id) in entry)) entry['brief_' + m.id] = [];
  if (!('brief_sealed' in entry)) entry.brief_sealed = [];   // 入口還封著的提醒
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
  guide: ['battle', 'bitten', ...MATE_HURT_SITUATIONS, 'friendlyHit', 'lowSp', 'askFirstAid', 'askAlmond', 'askThanks', 'skill_a-1', 'skill_b-1', 'skill_ult'],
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
  for (const k of ['firstTalk', 'talk', ...(charInfo(id).kind === 'player' ? [] : ['talk2', 'talk3']), ...(typeof FAVOR_EXTRA_LEVELS !== 'undefined' && (FAVOR_EXTRA_LEVELS[id] || []).length ? ['talk4'] : []), 'chat', 'reserve', ...(charInfo(id).kind === 'player' ? PLAYER_SITUATIONS : [])]) {   // talk2、talk3：好感度對話（溫特是玩家，沒有好感度）；talk4：有角色專屬等級的人才有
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
// 新手教學、慶功宴、通訊員的問話：只有台詞表上寫的人（SITUATIONS 的 who，一個或好幾個）有這幾格
for (const s of SITUATIONS) for (const id of s.who ? [].concat(s.who) : []) {
  const entry = draft.characters[id]; if (!entry) continue;
  const inFile = (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters && DIALOGUES.characters[id]) || {};
  if (!(s.key in entry)) entry[s.key] = inFile[s.key] ? clone(inFile[s.key]) : [];   // 暫存是舊的：用正式檔案裡的台詞
  if (!(s.key in inFile) && Array.isArray(entry[s.key]) && !entry[s.key].length) autoAdded.add(id + '.' + s.key);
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
                  ['非戰鬥人員', ids.filter(id => !['sentinel', 'guide', 'player'].includes(kindOf(id)))]];   // 通用台詞（已停用）移到右上「更多」選單
  let total = 0;
  for (const [title, members] of groups) {
    if (!members.length) continue;
    const h = document.createElement('div'); h.className = 'list-group'; h.textContent = title; list.appendChild(h);
    for (const id of members) {
      const info = charInfo(id), n = countLines(entryOf(id)); total += n;
      const b = document.createElement('button');
      b.className = 'character-item' + (id === selected ? ' selected' : '') + (entryMatches(id) ? '' : ' dim');
      const empty = emptyWarnCount(entryOf(id));   // 「偶爾閒聊」這種沒填會回「……」的格子
      b.innerHTML = portraitHtml(info, '') + '<span><b>' + esc(info.name) + '</b><small>' +
        (KIND_LABEL[info.kind] || '') + (empty ? ' ・<i class="warn">⚠ 偶爾閒聊沒填</i>' : '') +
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
      if (opt.ordered) {   // 只有「依序說完」的格子需要排順序；隨機挑一句的格子順序沒差，不放 ↑↓
        mk('↑', '往上移', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; changed(); redraw(); }).disabled = i === 0;
        mk('↓', '往下移', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; changed(); redraw(); }).disabled = i === arr.length - 1;
      }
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
      const b = document.createElement('button'); b.className = 'small'; b.textContent = '改成依章節分組（不同章節說不同的話）';
      b.title = '不同章節說不同的話（例如劇情推進後改變台詞）';
      b.addEventListener('click', () => { obj[key] = { 1: value }; changed(); renderEditor(); });
      (opt.menu || actions).appendChild(b);   // 不常用：放進格子右上角的「⋯」選單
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

// 每一格右上角的「⋯」選單（不常用的功能收在這裡，例如改成依章節分組）；回傳放按鈕的地方
function boxMenu(head) {
  const d = document.createElement('details'); d.className = 'box-menu';
  d.innerHTML = '<summary title="其他選項">⋯</summary><div></div>';
  head.appendChild(d);
  return d.querySelector('div');
}
// 選單裡沒有任何按鈕時，整個「⋯」拿掉
function dropEmptyMenu(menu) { if (menu && !menu.children.length) menu.parentElement.remove(); }
// 有幾個「沒填會回『……』」的格子（目前只有偶爾閒聊：有填平常說話、偶爾閒聊卻空著）
function emptyWarnCount(entry) {
  if (!entry) return 0;
  return SITUATIONS.filter(s => s.warnEmpty && s.key in entry && !allLines(entry[s.key]).length && allLines(entry.talk).length).length;
}
// 畫面設定（目前在哪個分頁、只看未填）：記在這台瀏覽器（壞掉就用預設）
const VIEW_KEY = 'tudrc_dialogue_editor_view_v1';
let view = { tab: 'talk', blankOnly: false };
try { view = Object.assign(view, JSON.parse(localStorage.getItem(VIEW_KEY) || '{}')); } catch (_) {}
const saveView = () => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch (_) {} };

// 嚮導技能那幾格：標題顯示這個角色的技能名稱（讀技能資料，跟遊戲一樣：編輯器存過的優先）
const situationLabel = s => {
  if (!s.skill) return s.label;
  const saved = ((SQUAD_SKILLS.members || {})[selected] || {})[s.skill], def = (GUIDE_SKILL_TEXTS[selected] || {})[s.skill];
  const name = (saved || def || {}).name;
  return name ? '發動「' + name + '」時喊的話' : s.label;
};
// 一格情境：標題、句數、可以用的代號、短說明、詳細說明、台詞
function renderSituation(parent, entry, s, q, prefix = '') {
  const lines = allLines(entry[s.key]);
  const hit = q && lines.some(l => l.toLowerCase().includes(q));
  const warn = s.warnEmpty && !lines.length && allLines(entry.talk).length;   // 有平常說話、偶爾閒聊卻空著：會回「……」
  const box = document.createElement('div');
  box.className = 'situation' + (lines.length ? '' : ' blank') + (hit ? ' match' : '') + (warn ? ' warn-box' : '');
  const chips = [];
  if (s.ordered) chips.push('依序說完');
  if (s.name) chips.push('可用 {name}');
  if (s.item) chips.push('可用 {item}');
  if (s.vars) chips.push('可用 ' + Object.keys(s.vars).map(k => '{' + k + '}').join(' '));
  if (/^(bounty_|zoneReward_)/.test(s.key)) chips.push('可用 {money} {crystals}');
  if (s.key === 'brief_sealed') chips.push('可用 {from} {area}');
  const head = document.createElement('div'); head.className = 'sit-head';
  head.innerHTML = '<h3>' + esc(prefix + situationLabel(s)) + '</h3><span class="count' + (lines.length ? '' : ' none') + '">' + (lines.length ? lines.length + ' 句' : '未填') + '</span>' +
    chips.map(c => '<span class="hint-chip">' + esc(c) + '</span>').join('');
  box.appendChild(head);
  const menu = boxMenu(head);
  // 詳細說明：原本的完整說明，加上代號的意思
  let when = s.when;
  if (s.name) when += ' <code>{name}</code> 會換成' + (typeof s.name === 'string' ? s.name : '攻擊他的人') + '的名字。';   // name 寫文字＝{name} 代表誰
  for (const [k, v] of Object.entries(s.vars || {})) when += ' <code>{' + k + '}</code> 會換成' + v + '。';
  if (s.item) when += ' <code>{item}</code> 會換成東西的名稱。';
  if (s.ordered) when += ' 用每句右邊的 ↑↓ 調整順序。';
  const short = shortOf(s);
  box.insertAdjacentHTML('beforeend', (short ? '<p class="short">' + esc(short) + '</p>' : '') +
    '<details class="more-info"><summary>詳細說明</summary><p>' + when + '</p></details>');
  fieldEditor(box, entry, s.key, { ordered: s.ordered, emptyText: s.emptyText || '還沒有台詞，這個情境不會說話。', menu });
  dropEmptyMenu(menu);
  parent.appendChild(box);
}

// ---- 右側：選中角色的情境（分頁） ----
function renderEditor() {
  const info = charInfo(selected), entry = entryOf(selected) || {};
  const q = query();
  const shown = SITUATIONS.filter(s => s.key in entry);   // 這個角色有的情境
  const isBlank = s => !allLines(entry[s.key]).length;
  const blanks = shown.filter(isBlank).length;
  // 最上面：頭像、名字、統計
  $d('hero').innerHTML = portraitHtml(info, '') +
    '<div><span class="tag">' + (selected === DEFAULT_ID ? '已停用' : (KIND_LABEL[info.kind] || '')) + '</span><h2>' + esc(info.name) + '</h2><p>' +
    (selected === DEFAULT_ID ? '遊戲不會再用這裡的台詞（角色沒填的格子就不說話）。要用的話，請複製到角色自己的格子。點左邊的角色回去。'
      : '共 ' + countLines(entry) + ' 句台詞・' + (blanks ? '<b class="warn">' + blanks + ' 格還沒填</b>' : '每一格都有台詞')) + '</p></div>';
  // 分頁：這個角色有的才顯示
  const tabs = TABS.filter(t => t.rage ? entry.rage : shown.some(s => t.groups.includes(s.group)));
  if (!tabs.some(t => t.id === view.tab) && tabs.length) view.tab = tabs[0].id;   // 換到沒有這一頁的角色：顯示第一頁（記住的分頁不改，換回來還在）
  const curTab = tabs.find(t => t.id === view.tab) || tabs[0];
  const matches = q ? shown.filter(s => allLines(entry[s.key]).some(l => l.toLowerCase().includes(q))) : [];
  const searching = matches.length > 0;
  const tabBar = $d('tabs'); tabBar.innerHTML = '';
  for (const t of tabs) {
    const n = t.rage ? 0 : shown.filter(s => t.groups.includes(s.group) && isBlank(s)).length;
    const b = document.createElement('button');
    b.className = 'tab' + (t === curTab && !searching ? ' active' : ''); b.setAttribute('role', 'tab');
    b.innerHTML = '<span>' + t.icon + ' ' + esc(t.name) + '</span>' + (n ? '<span class="badge" title="' + n + ' 格還沒填">' + n + ' 未填</span>' : '') +
      (t.rage ? '<span class="hint-chip">' + (entry.rage.enabled ? '已啟用' : '沒啟用') + '</span>' : '');
    b.addEventListener('click', () => {
      view.tab = t.id; saveView();
      if (query()) { $d('search').value = ''; renderList(); }   // 搜尋中點分頁：清掉搜尋，回到一般畫面
      renderEditor();
    });
    tabBar.appendChild(b);
  }
  const ed = $d('editor'); ed.innerHTML = '';
  // 搜尋中：不分頁，直接列出有這段文字的格子
  if (searching) {
    ed.insertAdjacentHTML('beforeend', '<p class="search-title">🔍 找到 ' + matches.length + ' 格有「' + esc($d('search').value.trim()) + '」（清掉搜尋框就回到分頁）</p>');
    for (const s of matches) { const t = TABS.find(x => x.groups && x.groups.includes(s.group)); renderSituation(ed, entry, s, q, t ? t.icon + ' ' + t.name + '・' : ''); }
    return;
  }
  if (!curTab) return;
  if (curTab.rage) { renderRage(ed, entry.rage); return; }
  ed.insertAdjacentHTML('beforeend', '<p class="tab-intro">' + esc(curTab.intro) + '</p>');
  const list = shown.filter(s => curTab.groups.includes(s.group));
  const subs = [];   // 小段：沒寫小段的放最前面，其他照第一次出現的順序
  for (const s of list) { const k = subOf(s); if (!subs.includes(k)) subs.push(k); }
  subs.sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0));
  let drawn = 0;
  for (const sub of subs) {
    const items = list.filter(s => subOf(s) === sub && (!view.blankOnly || isBlank(s)));   // 只看還沒填的
    if (!items.length) continue;
    if (sub && subs.length > 1) ed.insertAdjacentHTML('beforeend', '<h3 class="sub-title">' + esc(sub) + '</h3>');
    for (const s of items) { renderSituation(ed, entry, s, q); drawn++; }
  }
  if (view.blankOnly && !drawn) ed.insertAdjacentHTML('beforeend', '<p class="all-done">🎉 這一頁每一格都有台詞了。</p>');
}

// ---- 狂戰士人格 ----
function renderRage(ed, rage) {
  const box = document.createElement('div'); box.className = 'situation rage'; ed.appendChild(box);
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
    const menu = boxMenu(sub.querySelector('h4'));
    fieldEditor(sub, rage, f.key, { emptyText: '沒填，會沿用一般台詞。', menu });
    dropEmptyMenu(menu);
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
    setStatus('已自動暫存在這台瀏覽器（還沒寫進遊戲：按「💾 存到專案」才會）。');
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
  for (const entry of Object.values(out.characters)) for (const k of Object.keys(entry)) if (/^msg[A-Z]/.test(k)) delete entry[k];   // T-Pad 訊息（msgDaily…）2026-12-18 搬到 data/rine.js：瀏覽器暫存裡留著的舊格子不寫回來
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
  $d('moreMenu').open = false;
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 dialogues.js。請取代遊戲的 data/dialogues.js，再重新整理遊戲。');
});
$d('showExport').addEventListener('click', () => {
  const area = $d('exportOut'); area.classList.toggle('visible');
  $d('moreMenu').open = false;
  if (area.classList.contains('visible')) { area.value = exportSource(); area.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
$d('reset').addEventListener('click', () => {
  $d('moreMenu').open = false;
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
// 通用台詞（已停用）：從「更多」選單打開
$d('openDefault').addEventListener('click', () => { $d('moreMenu').open = false; selected = DEFAULT_ID; renderAll(); window.scrollTo({ top: 0 }); });
// 只看還沒填的
$d('blankOnly').checked = !!view.blankOnly;
$d('blankOnly').addEventListener('change', e => { view.blankOnly = e.target.checked; saveView(); renderEditor(); });
// 點選單外面的地方：把打開的「更多」「⋯」選單關起來
document.addEventListener('click', e => {
  for (const d of document.querySelectorAll('details.more[open], details.box-menu[open]')) if (!d.contains(e.target)) d.open = false;
});
// ---- ⏱ 頭上說話頻率：角色在應變中心、戰鬥地圖頭上隨機說話（idle、battle 台詞）多久說一次、泡泡顯示多久 ----
// 存在 draft.talkTiming（匯出到 data/dialogues.js），遊戲在 data/balance.js 的 wanderTalkTiming 讀
const TALK_TIMING_DEFAULT = { base: { minGap: 13, maxGap: 18, duration: 3.4 }, battle: { minGap: 13, maxGap: 18, duration: 3.2 } };
const TALK_TIMING_KINDS = [['base', '應變中心（日常 idle 台詞）'], ['battle', '戰鬥地圖（battle 台詞）']];
const TALK_TIMING_FIELDS = [['minGap', '說完後最少等幾秒', 1], ['maxGap', '最多等幾秒', 1], ['duration', '泡泡顯示幾秒', .5]];
function talkTiming() {   // 草稿是舊的（還沒有這一項）：用檔案裡的，再沒有就用預設
  if (!draft.talkTiming) draft.talkTiming = clone((typeof DIALOGUES !== 'undefined' && DIALOGUES.talkTiming) || TALK_TIMING_DEFAULT);
  for (const [k] of TALK_TIMING_KINDS) draft.talkTiming[k] = { ...TALK_TIMING_DEFAULT[k], ...(draft.talkTiming[k] || {}) };
  return draft.talkTiming;
}
function renderTalkTiming() {
  const T = talkTiming(), box = $d('talkTimingBox');
  box.innerHTML = TALK_TIMING_KINDS.map(([k, name]) => '<h3>' + name + '</h3>' + TALK_TIMING_FIELDS.map(([f, label, min]) =>
    '<label class="talk-row">' + label + '<input type="number" step="0.1" min="' + min + '" data-talk="' + k + '.' + f + '" value="' + T[k][f] + '"></label>').join('')).join('') +
    '<small>每個角色說完一句後，在「最少」和「最多」之間隨機等一段時間才說下一句；數字越大越少說話。狂戰士人格的隊員會比較多話（另外縮短）。改完按「💾 存到專案」遊戲才會變。</small>';
}
$d('talkTimingBox').addEventListener('change', e => {
  const inp = e.target.closest('[data-talk]'); if (!inp) return;
  const [k, f] = inp.dataset.talk.split('.'), T = talkTiming(), min = TALK_TIMING_FIELDS.find(x => x[0] === f)[2];
  let v = Number(inp.value); if (!Number.isFinite(v) || inp.value === '') v = TALK_TIMING_DEFAULT[k][f];
  T[k][f] = Math.max(min, Math.round(v * 10) / 10);
  if (T[k].maxGap < T[k].minGap) { if (f === 'minGap') T[k].maxGap = T[k].minGap; else T[k].minGap = T[k].maxGap; }   // 最多不能比最少小
  renderTalkTiming(); changed(false);
  setStatus('說話頻率已改（' + TALK_TIMING_KINDS.find(x => x[0] === k)[1] + '）；按「💾 存到專案」遊戲才會變。');
});
function renderAll() { renderList(); renderEditor(); renderTalkTiming(); }
renderAll();
if (usingDraft) setStatus('已載入這台瀏覽器裡的暫存（如果還沒存到專案，記得按「💾 存到專案」）。');
