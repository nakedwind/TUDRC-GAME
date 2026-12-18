/* ===== 全域遊戲數值 =====
   起始資源、編隊人數、疏導與光照等共通規則放在這裡。
   個別人物的能力、圖片、介紹和台詞請改 data/characters.js。
*/

// ---- 起始資源與嚮導能量 ----
const START = {
  money: 5000,     // 作戰經費（每張戰鬥地圖可以在地圖編輯器的規則裡改）
  guide: 100,      // 嚮導能量（用來疏導哨兵）
  guideMax: 100,   // 嚮導能量上限
  guideRegen: 9,   // 嚮導能量每秒回復（目前停用：SP 只能靠杏仁水恢復，見 js/sanity.js 的 SANITY.autoRegen）
};

// ---- 疏導（點哨兵降汙染）----
const SOOTHE = {
  cost: 30,   // 每次疏導花多少嚮導能量
  heal: 30,   // 每次疏導，範圍內每位哨兵降多少汙染值（11-29 從 55 改 30，因為改成範圍疏導）
  time: 1.5,  // 溫特疏導要幾秒（進度條跑完才算成功；期間溫特不能動，js/channel-actions.js）
  area: 2.5,  // 範圍疏導：以溫特為中心，幾格內需要疏導的哨兵一起降（SP 只扣一次）
  calmBerserk: 59,   // 暴走的哨兵被疏導到：一定解除暴走，負荷最多剩這麼多（暴走要降到 60 以下才解除）
  ashHeal: 55,       // 疏導室的亞許一位一位疏導，每次降多少（js/vitals.js；不跟著範圍疏導變少）
};
// 玩家親自補血、疏導的方式（疏導、急救包都算）：乘在上面的 SOOTHE、data/equipment.js 的 FIRST_AID 上
//   time：花的時間 ×幾倍（小＝比較快）　aidSec：急救包直接用幾秒（沒寫就用 FIRST_AID.time × time）
//   sootheSec：疏導直接用幾秒（沒寫就用 SOOTHE.time × time）　amount：補的血／降的負荷 ×幾倍
//   area：範圍（格）＝身邊這麼多格內需要的人一起補（補血連自己也算）；沒寫＝一對一，只有選的那個人
//   花的 SP、急救包都只算一次
//   （11-29 起急救包、疏導本來就是範圍效果，範圍取 area 和 SOOTHE.area／FIRST_AID.area 比較大的那個）
const CARE_STYLE = {
  winter: { time: 0.75, aidSec: 1.5, sootheSec: 1, amount: 1.3 },   // 溫特：一對一，比較快、補比較多（12-07 急救包固定 1.5 秒；疏導固定 1 秒）
  eldrin: { time: 1.3, amount: 0.7, area: 3 },    // 艾德林帶隊：範圍，比較慢、補比較少
};
const CARE_STYLE_OFF = { time: 1, amount: 1 };   // 兵分兩路關著（data/missions.js 的 TWO_SQUADS_ENABLED）：照原本的速度和量
// 兵分兩路關著時玩家一定是溫特：速度、量照原本，但溫特的急救包秒數（aidSec）、疏導秒數（sootheSec）還是照用
const careStyle = () => typeof TWO_SQUADS_ENABLED !== 'undefined' && !TWO_SQUADS_ENABLED ? { ...CARE_STYLE_OFF, aidSec: CARE_STYLE.winter.aidSec, sootheSec: CARE_STYLE.winter.sootheSec }
  : (typeof PLAYER_CHARACTER !== 'undefined' && CARE_STYLE[PLAYER_CHARACTER]) || CARE_STYLE.winter;

// ---- 角色資料相容入口 ----
// 哨兵與嚮導的原始數值集中在 data/characters.js；這裡建立遊戲既有的 TYPES 介面。
// range=射程(格) dmg=傷害 rate=每秒攻擊次數 taint=每次攻擊累積的汙染
// splash=範圍傷害半徑(格,0=單體) accuracy=命中率(1=必中) taintRegen=汙染每秒自動下降
// walkSpeed=走路速度(像素/秒) hp=生命值
// sprite=角色造型資料夾（images/character/ 底下，例如 'red_B'）；沒填就畫成色塊
const TYPES = Object.fromEntries(Object.values(CHARACTERS)
  .filter(character => character.combat)
  .map(character => [character.id, { ...character.combat, name: character.name, sprite: character.sprite }]));

// ---- 出勤隊伍 ----
// 每次任務可帶 TEAM_SIZE 位；ROSTER＝可選角色 id（含非戰鬥搜救犬）；DEFAULT_TEAM＝預設隊伍。
const TEAM_SIZE = 4;
const ROSTER = ['theonie', 'amber', 'red', 'avaren', 'luther', 'colyn', 'eldrin', 'chris', 'taana', 'tino', 'ball'];
const DEFAULT_TEAM = ['eldrin', 'avaren', 'theonie', 'red'];   // 艾德林、阿瓦倫、希奧妮、雷德
// 暴走、混亂（人面蝶的混亂鱗粉）時也不會攻擊的人：{ 誰: [不打誰…] }（js/ground-menu.js 的 updateChaosSentry、js/human-face-butterfly.js 的 mothConfusedSentry 都讀這裡）
const CHAOS_SPARE = { avaren: ['eldrin'] };   // 阿瓦倫暴走、混亂時都不打艾德林
const chaosSpares = (t, o) => !!(t && o && (CHAOS_SPARE[t.type] || []).includes(o.type));
const RESCUE_DOG_HANDLERS = ['eldrin', 'avaren'];

// 新手區專用開場配置，不覆蓋其他地圖的玩家編隊。
const NEWBIE_START = {
  mapId: 'map_a46c5e1a-9802-4db5-a3b9-486b4649c206',
  team: ['avaren', 'eldrin', 'colyn'],
  box: { firstaid: 10, 'almond-water': 7 },   // 11-29 醫療包合併進急救包
  guideKit: { firstaid: 3, 'almond-water': 3 },
  flares: 10,         // 溫特身上的照明彈（已裝進彈匣）
  bag: { firstaid: 3, 'almond-water': 2 },   // 溫特背包一開始就有的補品（只在第一次進新手區時給一次，js/tutorial.js 的 tutorialStartBag）
  gear: ['helmet'],    // 已經擁有、放在裝備箱裡（不穿上）的防具（data/equipment.js 的 id）
  monsterHp: .5,       // 怪物血量倍率（.5＝一半；異質核心不算）
  builds: ['searchlight', 'landmine', 'roadblocks', 'deco_oil_tank'],   // 能蓋的建築（探照燈、地雷、路障、油箱；js/build.js 的 buildAllowedHere）
  maxEnemies: 20,     // 場上異質體上限（其他地圖是 CORE.maxEnemies × 難度，現在是 30；js/anomalous-core.js 的 coreMaxEnemies）
};
const isNewbieMap = () => typeof MAP !== 'undefined' && MAP?.id === NEWBIE_START.mapId;
// ---- 建築的開發：一開始只能蓋 NEWBIE_START.builds 那幾種；其他的要到諾亞的開發工坊開發（js/build.js 的 buildWorkshopEntries）----
// shards＝要花幾個異質碎片；money＝經費（不寫＝照碎片自動算，跟裝備一樣）；沒列到的建築（物件編輯器新增的）用 default
const DISABLED_BUILD_IDS = new Set(['redroadblocks','barricades','deco_gasstove','wirefence','rock_small_01','rock_small_02','rock_small_03','rock_medium_01','rock_medium_02','rock_big_01','rock_big_02']);   // rock_*：地圖上擺的石頭（地圖編輯器的「小石頭／大石頭」，物件編輯器調碰撞、血量），只能擺、不能蓋   // 暫時不能蓋的建築（鐵圍籬先停用）；遊戲和開發工坊編輯器都讀這裡
const BUILD_DEV = {
  default: { shards: 50 },
  camping_lights: { shards: 30 },   // 露營燈
  wirecloth: { shards: 50 },        // 鐵絲網
  deco_gasstove2: { shards: 30 },   // 爐具
  deco_oil_drum: { shards: 50 },    // 油桶
  irongate: { shards: 80 },         // 滑動鐵門
};
// ---- 建築升級（諾亞的開發工坊「開發建築物」）：開發好（或一開始就能蓋的）＝Lv1，最高 Lv5 ----
// 只影響溫特之後蓋的建築（已經蓋好的、地圖上原本就擺著的不變）
// hp：每一級的血量是原本（物件編輯器填的 HP）的幾 %；dmg：攻擊力是原本的幾 %（地雷、油桶、油箱炸怪物的傷害）；cook：煮飯速度是原本的幾 %（爐具）
// light：亮度範圍（光圈半徑）是原本（下面 LIGHT.buildings 的半徑）的幾 %（露營燈）
// cost：升到 Lv2、Lv3、Lv4、Lv5 各要幾個異質碎片（經費照碎片自動算）
// 沒列到的建築用 default；開發工坊編輯器可以每種建築分開改（存在 data/workshop.js 的 items['bld:建築id']）
const BUILD_UPGRADE = {
  default: { hp: [100, 125, 150, 175, 200], cost: [60, 100, 160, 240] },
  searchlight: { hp: [100, 150, 200, 260, 320] },    // 探照燈：升級後血量加得比別的建築多（原本 HP 250 → 375 → 500 → 650 → 800；2026-12-13，數字是預設待試玩）
  camping_lights: { light: [100, 120, 140, 160, 180] },   // 露營燈：越升級照得越遠（2026-12-13，數字是預設待試玩）
  landmine: { dmg: [100, 120, 140, 160, 180] },        // 地雷
  deco_oil_drum: { dmg: [100, 120, 140, 160, 180] },   // 油桶
  deco_oil_tank: { dmg: [100, 120, 140, 160, 180] },   // 油箱
  deco_gasstove: { cook: [100, 115, 130, 145, 160] },  // 爐具（舊的那張，目前停用）
  deco_gasstove2: { cook: [100, 115, 130, 145, 160] }, // 爐具
};
// ---- 下方建築快捷欄：格數玩家可以自己調（建築選單裡的 − ＋），每格放哪個也能自己拖 ----
const BUILD_QUICK = { min: 1, max: 8, start: 4 };   // start＝一開始幾格
// Y102隊員裝備：在諾亞的開發工坊「製作」（每按一次做一件放進背包）。shards＝異質碎片；經費＝裝備清單的價錢（data/squad-gear.js 的 price）
const SQUAD_GEAR_DEV = { default: { shards: 20 } };   // 想個別調：加一行，例如 'sg-scope': { shards: 30 }

// ---- 場景 NPC ----
// 只有外觀與自由走動，不參與攻擊、污染、疏導或哨兵指派。
// ---- 基地裡每個人平時在哪張地圖、哪一區（可依章節不同）：在 data/npc-locations.js ----
// ---- 放建築的範圍：只能蓋在溫特幾格以內（量到建築最近的那一格）----
const BUILD_RANGE = 6;
// ---- 減速建築（不擋路，走在上面會變慢）----
// 建築 id → 速度倍率：enemy＝怪物、ally＝溫特和隊員（0.1＝剩 10%，也就是 −90%）
// wear＝怪物踩在上面時，每 every 秒磨掉 dmg HP（每隻怪各算一次；磨到 0 就壞掉）
// 放這裡不會被物件編輯器匯出洗掉
const SLOW_BUILDINGS = {
  wirecloth: { enemy: .1, ally: .5, wear: { every: 2, dmg: 10 } },   // 鐵絲網：怪物 −90%、我軍 −50%；一隻怪每 2 秒磨掉 10，500 HP 約 100 秒壞掉
};
// 打太久還有異質核心沒找到：作戰時間到 first 分鐘時溫特提醒一次，之後每 every 分鐘再提醒；secs＝泡泡停幾秒（js/core-clear.js 的 coreHurryTick；台詞在對話編輯器：溫特「玩家自己說的話」）
const CORE_HURRY = { first: 25, every: 5, secs: 5 };
// 出勤（戰鬥地圖）穿哪一套：沒寫的人穿 B；圖在 images/character/<角色>_<字母>/（js/game.js 的 outfitSet、衣櫃的預設服裝都看這裡）
const BATTLE_OUTFITS = { colyn: 'A' };
// 每次見到時隨機穿 A 或 B 造型（各 50%）的非戰鬥人員；其他人照舊：安全區穿 A、戰鬥區穿 B（或上面 BATTLE_OUTFITS 寫的那套）
const RANDOM_OUTFITS = ['ash'];

const WANDERERS = Object.values(CHARACTERS)
  .filter(character => character.kind === 'support')
  .map(({ id, name, sprite }) => ({ id, name, sprite }));

// ===== 章節 =====
// 目前進行到第幾章。下面三張對話表（泡泡／NPC 對話／哨兵對話）都可依章節不同。
// 想切章節：改這個數字，或在遊戲中呼叫 setChapter(n)（日後可由劇情自動推進）。
let CHAPTER = 1;
function setChapter(n) { CHAPTER = Math.max(1, n | 0); }
// 從一個「台詞項目」取出目前章節該用的台詞：
//   陣列          → 直接用（不分章節，現有寫法照舊）
//   { 章節: 陣列 } → 取「≤ 目前章節」的最大章節（中間沒寫的章節自動沿用前一次）
function chapterPick(entry) {
  if (Array.isArray(entry)) return entry;
  if (!entry || typeof entry !== 'object') return null;
  let best = null, bestCh = -Infinity;
  for (const k in entry) { const ch = +k; if (!isNaN(ch) && ch <= CHAPTER && ch > bestCh) { bestCh = ch; best = entry[k]; } }
  if (best) return best;
  bestCh = Infinity;   // 目前章節比所有定義都早 → 退而用最小章節那組
  for (const k in entry) { const ch = +k; if (!isNaN(ch) && ch < bestCh) { bestCh = ch; best = entry[k]; } }
  return best;
}

// ---- 場景 NPC 平時會冒出的對話（頭上泡泡框）----
// 想改台詞就編輯這裡：每個角色一組句子，系統會隨機挑一句、每隔幾秒說一次。
// 沒列在這裡的角色就不會說話。
// 台詞都在 data/dialogues.js（用「對話編輯器.html」編輯）；舊的角色檔若還有 dialogues 也能讀
const dialogueEntry = (character, key) =>
  (typeof DIALOGUES !== 'undefined' && DIALOGUES.characters?.[character.id]?.[key]) || character.dialogues?.[key] || [];
const hasDialogue = v => Array.isArray(v) ? v.length > 0 : !!(v && typeof v === 'object');
const dialogueTable = key => Object.fromEntries(Object.values(CHARACTERS)
  .map(character => [character.id, dialogueEntry(character, key)]).filter(([, v]) => hasDialogue(v)));
const WANDER_LINES = dialogueTable('idle');
// 戰鬥區專用泡泡台詞。安全區仍使用上面的日常內容。
const BATTLE_WANDER_LINES = dialogueTable('battle');
// 角色頭上隨機說話的頻率：在「對話編輯器」工具列的「⏱ 頭上說話頻率」調（存在 data/dialogues.js 的 talkTiming）
// minGap～maxGap＝說完一句後隨機等幾秒才說下一句；duration＝泡泡顯示幾秒。下面是對話資料沒寫時用的預設
const WANDER_TALK_DEFAULT = { base: { minGap: 13, maxGap: 18, duration: 3.4 }, battle: { minGap: 13, maxGap: 18, duration: 3.2 } };
const wanderTalkTiming = kind => {
  const own = (typeof DIALOGUES !== 'undefined' && DIALOGUES.talkTiming && DIALOGUES.talkTiming[kind]) || {}, d = WANDER_TALK_DEFAULT[kind];
  const num = (v, def, min) => Number.isFinite(Number(v)) && v !== '' && v !== null ? Math.max(min, Number(v)) : def;
  const minGap = num(own.minGap, d.minGap, 1), maxGap = Math.max(minGap, num(own.maxGap, d.maxGap, 1));
  return { minGap, maxGap, duration: num(own.duration, d.duration, .5) };
};
const WANDER_TALK = wanderTalkTiming('base');   // 應變中心（不用戰鬥的地圖）
const BATTLE_WANDER_TALK = wanderTalkTiming('battle');   // 戰鬥地圖

// ---- 玩家主動與 NPC 對話 ----
// 玩家走近角色後按 Space 開始對話；陣列中的每一項就是一句台詞。
// 之後要改劇情，只需修改這裡，不必動遊戲主程式。
const NPC_TALK = {
  radius: 66,
  typeSpeed: 24,   // 打字機每個字出現的毫秒數；數字越小越快
};
const NPC_DIALOGUES = dialogueTable('npc');


// ---- 跟隨行為 ----
// radiusCells＝可自由活動的護衛圈半徑（格）；超出後才會追上對方。
const FOLLOW = Object.fromEntries(Object.values(CHARACTERS)
  .filter(character => character.follow)
  .map(character => [character.id, character.follow]));

// ---- 原地巡邏 ----
// 哨兵設成「在原地巡邏」時，只追崗位周圍 holdChaseCells 格內的怪物；怪物跑遠就回崗位。
const PATROL = {
  holdChaseCells: 6,
};

// ---- 跟隨護衛（點左上角隊員頭像 →「跟隨護衛部隊長」）----
// radiusCells＝離部隊長多遠以內算「在身邊」（格），超過就追上來；
// chaseCells＝看到怪物時，最多離開部隊長幾格去追打，怪跑遠就回到身邊。
const ESCORT = {
  radiusCells: 2.5,
  chaseCells: 5,
};

// ---- 坐下互動的共通操作 ----
// 每張椅子的深度、碰撞與坐下位置改在 data/chairs.js 設定。
const SIT = {
  key: 'e',        // 互動鍵
  reach: 24,       // 溫特離椅子／床「擋路的那幾格」多近才會出現「坐」「躺」（像素）；貼著站大約 14～18，小於 22 有些椅子會坐不到
  radius: 28,      // 劇情播放器（改）、劇情編輯器（改）找附近的椅子用：離圖片外框多近（像素）；改了會影響已經做好的劇情
};

// ---- 障礙物（可被打破的牆）----
const BARRIER = {
  cost: 20,           // 放置花多少資源（地圖內建的可破壞格用這組）
  hp: 150,            // 障礙物血量
  breakInterval: 3,   // 怪物每隔幾秒攻擊建築一次
  breakDmg: 60,       // 每次攻擊對建築造成多少傷害
};

// 玩家可放置的障礙物資料已移到 data/objects.js，可用「物件編輯器.html」調整。


// ---- 黑暗與光源（後室一片漆黑，要靠光源照亮）----
// 規則：黑暗中的怪物「看不到」（哨兵仍打得到）；建築與哨兵「只能放在亮處」。
// 想暫時關掉黑暗系統：把 enabled 改成 false。
const LIGHT = {
  enabled: true,
  darkness: 1,       // 黑暗濃度（1＝全黑；光照區仍會正常顯示）
  playerLightOn: false,   // 玩家身上的光暈：先關閉（之後要啟用改成 true）
  playerR: 140,      // 玩家（嚮導）身上的光圈半徑（像素；playerLightOn 為 true 時生效）
  poweredLampR: 250, // 電源控制日光燈：比探照燈 300 像素小
  poweredLampIntensity: .85, // 相對亮度
  shotSeeMin: .03,   // 溫特開槍：目標身上任何一點的畫面亮度超過這個就打得到（0～1；越小越容易打到。隊員、畫怪物用的是 .08）
  shotDarkCells: 1,  // 溫特開槍：目標離最近的亮格幾格以內也算打得到（光圈邊緣稍微暗一點的怪物、礦石、石頭）
  campR: 120,        // 營地每一格的光圈半徑
  baseR: 300,        // 基地本體的常亮範圍
  baseLampR: 190,    // 基地四角燈的獨立光圈半徑
  buildings: {       // 會發光的建築：物件id → 光圈半徑（放這裡不會被物件編輯器匯出洗掉）
    searchlight: 300,
    camping_lights: 120,
  },
  placeMargin: 150,  // 發光建築（探照燈）可以蓋在「光圈邊緣往外再多這麼多像素」的範圍內
  buildMargin: 40,   // 一般建築可以蓋在光圈外多遠（像素；40＝1 格）。0＝每個擋路格都要亮
};

// ---- 起霧（js/fog.js）----
// 地圖編輯器「🌫️ 起霧」選了薄霧／濃霧的地圖才會起霧。
// 霧會蓋住遠處：溫特身邊 clear 像素內幾乎看得清楚，越往外越白，到 far 像素外就是 haze 那麼濃（40 像素＝1 格）。
// 另外有一團團慢慢飄的霧（puffs 團、puffAlpha 濃度、size 大小、wind 每秒飄幾像素）。
const FOG = {
  color: [206, 214, 208],   // 霧的顏色（紅、綠、藍）：偏灰綠，適合森林
  light: { clear: 150, far: 420, haze: .45, puffs: 10, puffAlpha: .28, size: 340, wind: 14 },   // 薄霧
  heavy: { clear: 90,  far: 260, haze: .78, puffs: 16, puffAlpha: .42, size: 400, wind: 10 },   // 濃霧
  campClear: 4,      // 營地周圍幾格內不起霧（再往外 2 格慢慢變濃）
  area: { inner: 1.5, outer: 4, wobble: 1.2 },   // 🌫️ 起霧範圍（地圖編輯器畫的）的邊緣：範圍裡離邊 inner 格開始變淡、範圍外 outer 格內慢慢散光；wobble＝邊緣隨機凹凸幾格（不會切得很整齊）
  zoneFade: 3,       // 霧樹燒光後，這一區的霧幾秒內散光
  fireClear: { extra: 2.5, fadeIn: .8, linger: 5, fadeOut: 3 },   // 火海（燃燒彈、油桶）周圍再多 extra 格的霧暫時散開；火熄了 linger 秒後，霧花 fadeOut 秒慢慢回來
  // 霧會隨機變濃、變淡（js/fog.js 的 updateFogWeather）：mul＝濃度倍率（看得清楚的範圍變小、白茫茫變濃），weight＝被抽到的機率
  weather: {
    levels: { thin: { mul: .55, weight: 1 }, normal: { mul: 1, weight: 2 }, thick: { mul: 1.5, weight: 1.3 } },
    hold: [15, 35],    // 每一種濃度維持幾秒（隨機）
    change: 5,         // 換濃度要花幾秒慢慢變
    omen: 5,           // 霧要變濃之前，先起風幾秒（風聲、落葉變多往旁邊吹、霧團飄得快、霧慢慢聚過來），讓玩家有時間準備
    omenWind: 4,       // 起風時霧團飄的速度變成幾倍
    omenGather: .15,   // 起風時霧先變濃一點點（濃度倍率多加多少）
  },
};
// 霧擋住隊友的視線（js/fog.js 的 fogSightAt）：站在越濃的霧裡影響越大；營地、燒掉霧樹那一區、火海周圍沒有影響
// 數字＝在最濃的霧裡最多少掉幾成：range 鎖敵距離、miss 命中率、slow 走路速度
// monster：怪物發現溫特、隊友的距離（站在霧裡的不管是怪物還是被看的人，都算看不清楚）
const FOG_SIGHT = { range: .5, miss: .4, slow: .3, monster: .6 };
// ---- 霧樹（js/fog.js）：樹幹上嵌著紫水晶的變異樹 ----
// 兩種擺法：地圖編輯器直接擺 tiles 列的「有水晶的樹」物件圖（自動變成霧樹），或用「🌲 霧樹」點一格。
// 地圖會自動分區：每一格歸給離它最近的那棵霧樹。把樹幹上的紫水晶打破，它那一區的霧就散了。
// 打得到水晶：溫特開槍、爆炸（地雷、油桶…）、火海燒到樹根（慢慢扣）。
const FOG_TREE = {
  // 地圖上擺了這些物件圖，就自動變成霧樹：左邊＝有水晶的樹，右邊＝水晶破掉後換成的圖
  tiles: {
    tile_forest_twisted_tree_dark_crystal: 'tile_forest_twisted_tree_dark',
    tile_forestblue_twisted_tree_dark_crystal: 'tile_forestblue_twisted_tree_dark',
  },
  // 下面三個只給「🌲 霧樹」點的樹用
  image: 'images/森林/forest_twisted_tree_dark_crystal.png',   // 有水晶的霧樹；空的＝用程式畫的佔位圖
  burntImage: 'images/森林/forest_twisted_tree_dark.png',      // 水晶破掉之後的樹；空的＝用佔位圖
  w: 320, h: 440,     // 圖畫多大（像素，樹根在擺放那一格的正下方中間；跟物件圖原尺寸一樣）
  crystalHp: 60,      // 水晶的血量（溫特手槍一發 5 點，約 12 槍；地雷、油桶爆炸一下就碎）
  crystalX: .37,      // 水晶在圖上的位置：從圖片左邊算起「幾成圖寬」
  crystalY: .64,      // 水晶在圖上的位置：從圖片上面算起「幾成圖高」
  crystalR: 34,       // 游標離水晶多近算「直接瞄準水晶」（像素，原尺寸的樹；放大縮小的樹會跟著變）
  fireDps: 8,         // 火海燒到樹根時，水晶每秒扣多少血（0＝火燒不動）
  hitR: 34,           // 火海邊緣離樹根多近算燒到（像素）
  glowR: 120,         // 水晶在黑暗中淡淡的紫光半徑（讓玩家在暗處也找得到；0＝不發光）
  crystalGlow: 1.35,  // 水晶亮度：水晶本身的紫光和照到周圍的光都乘這個倍數（1＝原本的亮度，越大越亮）
};

// ===== 整體難度：改成簡單／普通／困難三段（2026-11-27）=====
// 數值搬到 data/monsters.js 的 DIFFICULTY_SETTINGS_DEFAULT，用「怪物編輯器 → 🎚️ 難度」調；這裡只是轉過去讀玩家選的那一段。
// 例如 difficultyOf('spawnRate')：怪物出現量（0.5＝核心召喚間隔變兩倍、場上怪物上限減半、巨型史萊姆登場間隔變兩倍）
const difficultyOf = key => typeof difficultyValue === 'function' ? difficultyValue(key) : 1;

// ---- 屬性相剋 ----
// 火系角色（異能力是「火焰」的，例如希奧妮）打水系怪物或 BOSS：攻擊力 ×fireVsWater（0.8＝−20%）
// 一般攻擊、大招、範圍波及、燃燒每秒的傷害都算
// 哪些怪物是水系：在「怪物編輯器」每隻怪物的「屬性」選（存在 data/monsters.js 的 element: 'water'）
//   目前是魚頭君、虱目魚小子（大、小）、比基尼小丑魚（大、小）；池核 BOSS 巨大比基尼小丑魚是用小丑魚做的，也算
// 怪物屬性相剋（怪物編輯器「屬性」）
// 草系（絲瓜小姐／絲瓜女王、金蕉王／金蕉大王…）：怕火，火焰傷害 ×fireVsGrass
// 水系怪物（魚頭君、虱目魚小子、虱目魚王、比基尼小丑魚、珍珠小童…）的相剋：
//   火焰（希奧妮的火、燒傷、燃燒彈、油火）、爆炸（油桶、油箱、地雷）比較不痛；雷電（安柏、雷電彈）比較痛，而且會被麻痺打斷正在出的招
//   例外：怪物編輯器設了「不怕電」（shockResist，例如比基尼小丑魚、池核的巨大小丑魚）的照自己的設定，不吃雷電加成、不會被麻痺；
//         魚頭君有自己的抗火、怕電倍率（js/fish-head.js 的 FISH_HEAD.fireMul／shockMul），傷害照牠自己的，只多了被雷電麻痺
const ELEMENT_RULES = {
  fireVsWater: 0.75,      // 火焰打水系：傷害 ×
  blastVsWater: 0.75,     // 爆炸打水系：傷害 ×
  shockVsWater: 1.25,     // 雷電打水系：傷害 ×
  shockStunWater: 1.5,    // 雷電打到水系：麻痺幾秒（BOSS 正在出的招也會被打斷）
  fireVsGrass: 1.25,      // 火焰打草系：傷害 ×
};
// 這隻怪物的屬性（怪物編輯器設定的；沒設＝null）
const monsterElement = e => { const m = e && typeof ACTIVE_MONSTERS !== 'undefined' && ACTIVE_MONSTERS.find(x => x.id === e.type); return (m && m.element) || null; };
// 這個角色打這隻怪物，攻擊力要乘多少（沒有相剋＝1）
const elementDamageMul = (spec, e) => !spec ? 1 : spec.ability === '火焰' ? elementHitMul(e, 'fire') : spec.ability === '雷電' ? elementHitMul(e, 'shock') : 1;
// 這隻怪物吃這種傷害要乘多少（kind：'fire' 火焰、'blast' 爆炸、'shock' 雷電）；沒有相剋＝1
function elementHitMul(e, kind) {
  if (kind === 'blast' && e && e.blastMul != null) return e.blastMul * elementHitMulBase(e, kind);   // 比較耐炸的怪物（例如葫蘆猴王 GOURD_KING.blastMul）：爆炸傷害再乘上自己的倍率
  return elementHitMulBase(e, kind);
}
function elementHitMulBase(e, kind) {
  const el = e && monsterElement(e);
  if (el === 'grass') return kind === 'fire' ? ELEMENT_RULES.fireVsGrass : 1;   // 草系：怕火
  if (el !== 'water' || e.behavior === 'fishhead') return 1;   // 魚頭君：照 js/fish-head.js 自己的倍率
  if (kind === 'fire') return ELEMENT_RULES.fireVsWater;
  if (kind === 'blast') return ELEMENT_RULES.blastVsWater;
  if (kind === 'shock') return e.shockResist != null ? 1 : ELEMENT_RULES.shockVsWater;   // 設了不怕電的：照自己的 shockResist
  return 1;
}
// 雷電打到水系怪物：麻痺 shockStunWater 秒（shockStunT：BOSS 的程式看到會打斷正在出的招，例如 js/milkfish-king.js）
function waterShockStun(e) {
  if (typeof fishKingShocked === 'function') fishKingShocked(e);   // 魚頭王泡在水裡被電：電流傳遍整池水（js/fish-king.js）
  if (!e || monsterElement(e) !== 'water' || e.noStun || e.shockResist != null || e.dead || e.hp <= 0) return;
  const s = ELEMENT_RULES.shockStunWater;
  e.stunT = Math.max(e.stunT || 0, s); e.shockT = Math.max(e.shockT || 0, s); e.shockStunT = s;
}
