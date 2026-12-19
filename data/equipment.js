/* 部隊長（溫特）的裝備
   ・背包左邊的「部隊長裝備」可以換裝：頭部、上身、下身各 1 格，隨身物品 3 格（11/23 拿掉下身2、隨身物品多 1 格）。
     kind（穿在哪裡）：head 頭部裝備（頭盔、帽子類）、body 上身裝備（背心、衣服類）、legs 下身裝備（鞋子類）、acc 隨身物品。
   ・急救包、腎上腺素、杏仁水保溫杯、順順宮平安符已經改成道具（data/supplies.js），不是裝備了。
   ・回基地找諾亞對話 →「🔧 開發工坊」：用異質碎片開發新裝備、把裝備和武器升級（最高 Lv5，見下面的 EQUIP_MAX_LV）。
   ・source：'develop'＝諾亞可以開發；'field'＝只能在戰鬥區域拿到（拿到後可以找諾亞升級），where 是工坊裡「還沒拿到」時顯示的取得方式（整段照寫的顯示，例如「只能在戰鬥區域取得：…」）。
   ・cost：[開發, 升到 Lv2, 升到 Lv3, 升到 Lv4, 升到 Lv5] 要花幾個異質碎片（field 裝備的第一個數字不會用到）。
   ・levels：每一級的效果數值（Lv1～Lv5），意思寫在 stat 的說明裡。Lv4、Lv5 是照 Lv1～Lv3 的趨勢先排的，可以在開發工坊編輯器改。
   ・image：有圖就寫圖片路徑，沒有就用 icon 的表情符號。
   ・ownedDesc：說明（開發工坊下方的說明欄、第一次拿到時的介紹都用這段）。以前分成「還沒拿到時」desc 和「已擁有」兩段，10/22 合併成這一段。 */
// 背包裝備欄中間的溫特立繪：把立繪圖放到 image 這個路徑就會自動顯示（建議直立、背景透明的 PNG，高度 400～800 像素都可以）。
// 還沒有立繪時，先用 fallback（遊戲裡的小人圖）放大代替。
const EQUIP_PORTRAIT = { image: 'images/character/winter_portrait.png', fallback: 'images/character/winter_B/winterB_0000_Front.png' };

const EQUIP_MAX_LV = 5;   // 裝備、武器最高幾級（每件的 levels 要有這麼多筆，cost 也要跟著有）

/* ===== 裝備系統的總開關（2026-11-09）=====
   1＝舊版：溫特的裝備是「解鎖制」（開發一次就永久有、只有一件）；隊員裝備是另一套（data/squad-gear.js，每人 3 格不分部位、沒有等級）。
   2＝新版（溫特和隊員共用同一份裝備清單，就是下面的 EQUIPMENT）：
      ・每一件裝備都是獨立的：在諾亞的開發工坊「開發」一次＝學會做這種裝備（送 1 件 Lv1），之後每「製作一件」就多一件 Lv1；「升級」只升選到的那一件，不會連同種的其他件一起升。
      ・實體物品：開發時送 1 件；之後按「製作」再做（每件花 GEAR_MAKE 算出來的碎片＋經費），做好放進背包。一件只能給一個人穿。
      ・誰能穿（who）：'winter'＝只有部隊長（溫特）能穿（手電筒、防毒面具這類特殊效果）；'all'＝溫特和隊員都能穿；'squad'＝只有隊員能穿。
        沒寫＝'winter'。可以在開發工坊編輯器改。
      ・格子：溫特＝頭部、上身、下身、隨身物品 ×3；隊員＝頭部、上身、隨身物品各 1 格（鞋子這類下身裝備穿在隨身物品格）。
      ・隊員穿上之後，裝備的數值照 GEAR_SQUAD_MODS 換成隊員的數值（例如 guard 減傷 → 隊員的防禦）。
      程式在 js/gear-v2.js；切回 1 時舊版的程式完全照舊（舊版的檔案也備份在 backups/gear-v1-20261109/）。
      注意：從舊版轉成新版時存檔會自動轉換一次；切回舊版時存檔「不會」轉回去。 */
const GEAR_SYSTEM = 2;

const EQUIP_SLOTS = [
  { id: 'head', name: '頭部', kinds: ['head'] },
  { id: 'body', name: '上身', kinds: ['body'] },
  { id: 'legs1', name: '下身', kinds: ['legs'] },   // 代號沿用 legs1（舊存檔才對得上）；以前的「下身2」11/23 拿掉了，舊存檔穿在那格的會搬到下身或放回背包
  { id: 'acc1', name: '隨身物品1', kinds: ['acc'] },
  { id: 'acc2', name: '隨身物品2', kinds: ['acc'] },
  { id: 'acc3', name: '隨身物品3', kinds: ['acc'] },
];

const EQUIPMENT = [
  // id 沿用 headlamp（以前叫「頭燈」），舊存檔會直接變成高亮度手電筒
  { id: 'headlamp', name: '高亮度手電筒', kind: 'acc', icon: '🔦', image: 'images/裝備/flashlight.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '朝游標方向照明、耗電後自動換電池。',
    stat: lv => '照明距離 ' + (lv.light / 40).toFixed(1) + ' 格・扇形 ' + lv.spread * 2 + '°・一顆電池撐 ' + lv.battery + ' 秒・黑暗恐懼 −' + Math.round(lv.fear * 100) + '%',
    levels: [{ light: 220, spread: 26, battery: 90, fear: .15 }, { light: 280, spread: 28, battery: 140, fear: .25 }, { light: 340, spread: 36, battery: 200, fear: .35 }, { light: 400, spread: 40, battery: 260, fear: .4 }, { light: 460, spread: 44, battery: 320, fear: .45 }] },
  { id: 'lamphelmet', name: '照明頭盔', kind: 'head', who: 'all',
    squadRange: 80, squadBright: 75,   // 隊員戴的時候比溫特弱一點：照明半徑、亮度是溫特的幾 %（100＝一樣）。開發工坊編輯器可改（存在 data/workshop.js）
    squadBattery: 150,   // 戴的時候要耗電（溫特、隊員都一樣）：一顆電池能用多久＝同等級手電筒一顆電池的秒數的幾 %（150＝1.5 倍；溫特：js/equipment.js 的 helmetBatterySeconds，隊員：js/squad-battery.js）
    icon: '💡', image: 'images/裝備/lamp-helmet.png', source: 'develop', cost: [50, 100, 180, 270, 370],
    ownedDesc: '照亮周圍並減輕黑暗恐懼，要耗電池（比手電筒省電）。',
    stat: lv => '照明半徑 ' + (lv.light / 40).toFixed(1) + ' 格・黑暗恐懼 −' + Math.round(lv.fear * 100) + '%',
    levels: [{ light: 70, fear: .08 }, { light: 85, fear: .12 }, { light: 100, fear: .16 }, { light: 115, fear: .2 }, { light: 130, fear: .24 }] },
  // 防毒面具（12-06 改成全隊可穿）：隊員戴效果一樣，減少他踩到腐蝕池、酸液、毒液池的傷害（js/equipment.js 的 squadAcidMul）
  { id: 'mask', name: '防毒面具', kind: 'head', who: 'all', icon: '😷', image: 'images/裝備/gas-mask.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '減少腐蝕池與酸液傷害。',
    stat: lv => '腐蝕、酸液的傷害 −' + Math.round(lv.filter * 100) + '%', levels: [{ filter: .4 }, { filter: .6 }, { filter: .8 }, { filter: .85 }, { filter: .9 }] },
  { id: 'helmet', name: '防護頭盔', kind: 'head', who: 'all', icon: '🪖', image: 'images/裝備/protective-helmet.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '減少受到的傷害。可與防護背心疊加。',
    stat: lv => '受到的傷害 −' + Math.round(lv.guard * 100) + '%', levels: [{ guard: .08 }, { guard: .12 }, { guard: .16 }, { guard: .2 }, { guard: .24 }] },
  // 降噪耳機（12-06 先停用）：用開發工坊編輯器的「刪除」拿掉了（data/workshop.js 的 removed）；要恢復就在編輯器按「復原」
  { id: 'earmuffs', name: '降噪耳機', kind: 'head', icon: '🎧', image: 'images/裝備/noise-cancelling-earmuffs.png', source: 'develop', cost: [50, 100, 180, 270, 370],
    ownedDesc: '減輕低理智時的視覺與聲音干擾。',
    stat: lv => '理智下降的影響 −' + Math.round(lv.calm * 100) + '%', levels: [{ calm: .3 }, { calm: .5 }, { calm: .7 }, { calm: .78 }, { calm: .85 }] },
  // 防護背心三種（都是上身，一次只能穿一件）：輕型＝跑得快、擋得少；標準＝只減傷；重型＝擋得多、跑得慢（js/equipment.js 的 equipPlayerDamage、equipSpeedMul）
  { id: 'vest_light', name: '輕型防護背心', kind: 'body', who: 'all', icon: '🦺', image: 'images/裝備/protective-vest-light.png', source: 'develop', cost: [50, 100, 170, 250, 350],
    ownedDesc: '比較輕，穿著也跑得快；但擋下的傷害比較少。',
    stat: lv => '受到的傷害 −' + Math.round(lv.guard * 100) + '%・移動速度 +' + Math.round(lv.speed * 100) + '%', levels: [{ guard: .04, speed: .05 }, { guard: .07, speed: .06 }, { guard: .09, speed: .08 }, { guard: .11, speed: .09 }, { guard: .13, speed: .1 }] },
  { id: 'vest', name: '標準防護背心', kind: 'body', who: 'all', icon: '🦺', image: 'images/裝備/protective-vest.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '減少受到的傷害，不影響移動速度。',
    stat: lv => '受到的傷害 −' + Math.round(lv.guard * 100) + '%', levels: [{ guard: .1 }, { guard: .15 }, { guard: .2 }, { guard: .25 }, { guard: .3 }] },
  { id: 'vest_heavy', name: '重型防護背心', kind: 'body', who: 'all', icon: '🦺', image: 'images/裝備/protective-vest-heavy.png', source: 'develop', cost: [80, 150, 240, 340, 460],
    ownedDesc: '厚重的防彈板，擋下很多傷害；但穿著跑不快。',
    stat: lv => '受到的傷害 −' + Math.round(lv.guard * 100) + '%・移動速度 −' + Math.round(-lv.speed * 100) + '%', levels: [{ guard: .15, speed: -.12 }, { guard: .24, speed: -.11 }, { guard: .3, speed: -.1 }, { guard: .34, speed: -.08 }, { guard: .38, speed: -.06 }] },
  // 共感手環（11-23 改）：不再省 SP，改成疏導時哨兵的負荷降得更多。嚮導（溫特、艾德林…）戴：他疏導別人時降更多；
  //   哨兵戴：被疏導時降更多；兩邊都戴就相加（例如各 +20% → 降的負荷 ×1.4）。boost＝多降幾成（js/equipment.js 的 equipSootheMul）
  { id: 'bracelet', name: '共感手環', kind: 'acc', who: 'all', icon: '💠', image: 'images/裝備/empathy-bracelet.png', source: 'develop', cost: [70, 130, 220, 320, 430],
    ownedDesc: '疏導時哨兵的負荷降得更多。嚮導和哨兵都能戴，兩邊都戴效果會疊加。',
    stat: lv => '疏導降的負荷 +' + Math.round(lv.boost * 100) + '%', levels: [{ boost: .15 }, { boost: .2 }, { boost: .25 }, { boost: .3 }, { boost: .4 }] },
  { id: 'sneakers', name: '輕量跑鞋', kind: 'legs', who: 'all', icon: '👟', image: 'images/裝備/lightweight-sneakers.png', source: 'develop', cost: [40, 90, 160, 240, 330],
    ownedDesc: '提高移動速度。',
    stat: lv => '移動速度 +' + Math.round(lv.speed * 100) + '%', levels: [{ speed: .08 }, { speed: .12 }, { speed: .16 }, { speed: .2 }, { speed: .24 }] },
  // 防火鞋、防腐鞋（12-19 改成全隊可穿）：隊員穿效果一樣，減少他的火海燙傷（js/equipment.js 的 squadFireMul）、腐蝕池／酸液／毒液池傷害（squadAcidMul，可跟防毒面具疊加）
  { id: 'fireboots', name: '防火鞋', kind: 'legs', who: 'all', icon: '🥾', image: 'images/裝備/fire-resistant-boots.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '減少火海燙傷，不抵擋爆炸傷害。',
    stat: lv => '火海燙傷 −' + Math.round(lv.fire * 100) + '%', levels: [{ fire: .4 }, { fire: .6 }, { fire: .8 }, { fire: .85 }, { fire: .9 }] },
  { id: 'acidboots', name: '防腐鞋', kind: 'legs', who: 'all', icon: '🥾', image: 'images/裝備/resistant-boots.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '減少踩到腐蝕池、酸液的傷害；可以跟防毒面具疊加。',
    stat: lv => '腐蝕池、酸液傷害 −' + Math.round(lv.corrode * 100) + '%', levels: [{ corrode: .4 }, { corrode: .6 }, { corrode: .8 }, { corrode: .85 }, { corrode: .9 }] },
  { id: 'radio', name: '無線電', kind: 'acc', icon: '📻', image: 'images/裝備/handheld-radio.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '指派隊員時，隊員跑得更快；疏導、急救可以站遠一點。同時帶著慣性導航記錄器：地圖上看得到隊員在哪。',
    stat: lv => '指派時隊員移動 +' + Math.round(lv.rush * 100) + '%・疏導、急救距離 +' + Math.round(lv.reach * 100) + '%・急救包範圍 +' + Math.round(lv.reach * 100) + '%',
    levels: [{ reach: .15, rush: .2 }, { reach: .3, rush: .25 }, { reach: .4, rush: .3 }, { reach: .5, rush: .4 }, { reach: .7, rush: .5 }] },
  { id: 'detector', name: '異質探測器', kind: 'acc', icon: '📡', image: 'images/裝備/anomaly-detector.png', source: 'field', where: '只能在戰鬥區域取得：打碎異質核心時有機會拿到', cost: [0, 120, 200, 290, 390],
    ownedDesc: '看得見附近暗處的怪物（包括底下躲著夯吉寶的順順宮帽）、異質核心、異質礦。和慣性導航記錄器一起帶，右下小地圖和 T-Pad 地圖上看得到附近怪物的位置，T-Pad 地圖還會顯示這一區還剩幾隻異質體。',
    // range＝戰場上標出暗處怪物、核心、礦的範圍（格）；mapRange＝帶著慣性導航記錄器時，小地圖、T-Pad 地圖上標出怪物的範圍（格，以溫特為中心的半徑；js/tpad-map.js 的 tmapFoesNear）
    stat: lv => '暗處偵測範圍 ' + lv.range + ' 格（怪物、異質核心、異質礦）・地圖偵測怪物 ' + lv.mapRange + ' 格（要帶慣性導航記錄器）',
    levels: [{ range: 6, mapRange: 30 }, { range: 8, mapRange: 35 }, { range: 10, mapRange: 40 }, { range: 12, mapRange: 45 }, { range: 14, mapRange: 50 }] },
  // 戰鬥區域沒有訊號：靠計步和方向感應記錄走過的路，T-Pad「地圖」才看得到（js/tpad-map.js）；range＝溫特周圍幾格內會被記下來
  { id: 'navrecorder', name: '慣性導航記錄器', kind: 'acc', icon: '🧭', image: 'images/裝備/inertial-navigation-recorder-concept-v2.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '不靠訊號，自動記錄走過的路線並畫成地圖。裝備後在戰鬥區域也能打開 T-Pad 的「地圖」；把整張地圖走過一遍，就能得到完整的地圖。',
    stat: lv => '記錄範圍 ' + lv.range + ' 格', levels: [{ range: 3 }, { range: 4 }, { range: 5 }, { range: 6 }, { range: 7 }] },
  // ---- 下面三件是新版（GEAR_SYSTEM＝2）才有的：原本的隊員裝備（data/squad-gear.js）；手套、急救腰包溫特也能穿（11-23）、瞄準鏡也能（12-06）----
  //   舊版的「輕量防護背心」併進上面的輕型防護背心、「機動戰術靴」併進輕量跑鞋（舊存檔會自動換過去，見 GEAR_V1_SQUAD_MAP）
  //   atk：攻擊力加成（0.1＝+10%）、accuracy：命中率加成（0.1＝+10%）、atkRange：射程加幾格、hpRegen：每秒回復 HP
  { id: 'gloves', name: '戰術手套', kind: 'acc', who: 'all', v2only: true, icon: '🧤', image: 'images/裝備/隊員裝備/gloves.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '加了護甲片的手套，出手更有力。',
    stat: lv => '攻擊力 +' + Math.round(lv.atk * 100) + '%', levels: [{ atk: .1 }, { atk: .13 }, { atk: .16 }, { atk: .2 }, { atk: .25 }] },
  // 戰術瞄準鏡（12-06 改成全隊可穿）：隊員戴＝命中率＋射程（accuracy、atkRange）；溫特戴＝手槍射程加 winterRange 格（js/equipment.js 的 equipRangeAdd）
  { id: 'scope', name: '戰術瞄準鏡', kind: 'head', who: 'all', v2only: true, icon: '🔭', image: 'images/裝備/隊員裝備/scope.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '戴在頭上的瞄準鏡，看得更遠、更準。',
    stat: lv => '隊員：命中率 +' + Math.round(lv.accuracy * 100) + '%・射程 +' + lv.atkRange + ' 格・部隊長：手槍射程 +' + lv.winterRange + ' 格',
    levels: [{ accuracy: .1, atkRange: .5, winterRange: 1 }, { accuracy: .12, atkRange: .6, winterRange: 1.25 }, { accuracy: .15, atkRange: .75, winterRange: 1.5 }, { accuracy: .18, atkRange: .9, winterRange: 1.75 }, { accuracy: .2, atkRange: 1, winterRange: 2 }] },
  { id: 'pouch', name: '急救腰包', kind: 'acc', who: 'all', v2only: true, icon: '🩹', image: 'images/裝備/隊員裝備/pouch.png', source: 'develop', cost: [60, 120, 200, 290, 390],
    ownedDesc: '隨身的急救用品，受傷時可以自己處理。',
    stat: lv => '每秒回復 HP +' + lv.hpRegen, levels: [{ hpRegen: .2 }, { hpRegen: .3 }, { hpRegen: .4 }, { hpRegen: .5 }, { hpRegen: .6 }] },
];
// 舊版（GEAR_SYSTEM＝1）沒有上面三件新版才有的裝備：從清單拿掉
if (GEAR_SYSTEM !== 2) for (let i = EQUIPMENT.length - 1; i >= 0; i--) if (EQUIPMENT[i].v2only) EQUIPMENT.splice(i, 1);// ---- 新版裝備（GEAR_SYSTEM＝2）用到的設定 ----
// 誰能穿（who）顯示的字
const GEAR_WHO_NAME = { winter: '部隊長專用', all: '全隊可穿', squad: '隊員專用' };
// 隊員穿上時：裝備每一級的數值換成隊員的哪個數值（js/skills.js 的 applySkills 套上去）。
//   左邊＝裝備數值的名稱；path＝隊員的數值（名稱見 js/squad-gear.js 的 STAT_MOD_NAMES）；add＝直接加；mul＝乘（1＋數值）
//   沒列在這裡的裝備數值（照明、防毒、理智…）只對溫特有用，隊員穿了不會有效果
const GEAR_SQUAD_MODS = {
  guard: { path: 'defense', add: true },      // 受到的傷害 −10% → 隊員的防禦（減傷）+10%
  speed: { path: 'walkSpeed', mul: true },    // 移動速度 +5% → 隊員移動速度 ×1.05（重型背心是負的＝變慢）
  atk: { path: 'dmg', mul: true },            // 攻擊力 +10% → 隊員攻擊力 ×1.1
  accuracy: { path: 'accuracy', add: true },  // 命中率 +10%
  atkRange: { path: 'range', add: true },     // 射程 +0.5 格
  hpRegen: { path: 'hpRegen', add: true },    // 每秒回復 HP
};
// 製作一件要花多少：shards＝異質碎片（沒在開發工坊編輯器另外填的話＝開發費的 rate 倍，最少 min 個）；經費照開發工坊的算法（碎片 × 2）
const GEAR_MAKE = { rate: 1 / 3, min: 10 };
// 舊版的隊員裝備 id → 新版的裝備 id（舊存檔轉換用）
const GEAR_V1_SQUAD_MAP = { 'sg-vest': 'vest_light', 'sg-gloves': 'gloves', 'sg-scope': 'scope', 'sg-boots': 'sneakers', 'sg-pouch': 'pouch' };
// 戰鬥區域掉落的機率（裝備：還沒拿到的時候；拿到之後就不會再掉）
const EQUIP_DROPS = { detector: .5 };
// 後室道具掉落的機率（data/supplies.js 的道具，可以重複拿）：平安符＝順順宮帽、保溫杯＝置物櫃、腎上腺素＝置物櫃（打怪不會掉）、異質急救包＝置物櫃
const ITEM_DROPS = { charm: .35, thermos: .4, adrenaline: .2, 'anomaly-firstaid': .15, toolbox: .25, 'almond-water': .35, firstaid: .35, 'eye-drops': .1, battery: .3 };   // charm＝順順宮帽掉的；其他：置物櫃、沒指定內容物的彈藥箱都會抽（一次只開出一樣：先抽子彈，沒中才從這些打亂抽一樣，js/storage-lockers.js）
// 置物箱（沒指定內容物的）也有機會開到烤熟的食物：chance＝在「沒抽到子彈之後」被抽中的機率（跟上面 ITEM_DROPS 一起打亂抽，一次只給一樣），抽中就從 items 隨機挑一種；彈藥箱不會開到（js/storage-lockers.js）
const LOCKER_FOOD = { chance: .3, items: ['grilled-banana', 'grilled-milkfish-belly', 'grilled-fish-slice', 'grilled-loofah', 'roasted-egg'] };
// 工具箱（道具）：走到受損的建築旁邊按 R（或快捷欄、背包使用）。radius＝溫特身邊幾格內的建築才修得到；
// time＝要站著修幾秒；repair＝範圍內每個受損的建築（營地、溫特蓋的）各修好最大 HP 的幾成；修一次用掉一個
// baseAdd／baseMax：營地 HP 已經滿了還用工具箱＝「加固」，HP 上限和 HP 一起 +baseAdd，最多加到 baseMax（js/equipment.js 的 toolboxReinforcable）
// overflow：營地只扣了一點點血時，修理用不完的量有幾成會變成加固（HP 上限和 HP 一起加，一次最多 baseAdd、總共最多到 baseMax）
//   例：營地 2000 HP、一次修 600，只扣了 100 → 補滿 100，剩下 500 × 0.5 ＝ 上限再 +250
const TOOLBOX = { repair: .3, radius: 1.5, time: 1.5, baseAdd: 450, baseMax: 5000, overflow: .5 };
// 腎上腺素（道具；快捷欄或背包使用）：speed 跑速加成、dur 持續秒數、side 藥效退了變慢幾秒、slow 變慢多少
const ADRENALINE = { speed: .45, dur: 8, side: 2, slow: .3 };
// 眼藥水（道具）：dur 秒內黑幕的濃度改成 darkness（原本 data/balance.js 的 LIGHT.darkness＝1 全黑）；只改看起來多黑，照不照得到光（微笑者咬不咬）不變
const EYE_DROPS = { dur: 180, darkness: .85 };
// 急救包（道具，快捷鍵 1）：11-29 跟醫療包合併、改成範圍補血
//   heal：範圍內每個人補多少 HP（溫特自己也算）　area：以溫特為中心幾格內（戴無線電再乘上它的距離加成，js/equipment.js 的 aidArea）　time：要站著不動幾秒
//   reach：異質急救包救倒下的隊員要站多近（格）　guideHeal：跟隊的嚮導用急救包補血，每人補多少（維持原本的 30）
const FIRST_AID = { heal: 25, selfHeal: 30, area: 2.5, time: 2.5, reach: 1.8, reviveHp: .3, guideHeal: 30 };   // heal：隊員每人補多少 HP；selfHeal：溫特自己補多少 HP（12-06 改 30）   // time：急救要幾秒（進度條跑完才算成功）   // reviveHp：異質急救包救回倒下的隊員時，HP 變成幾成

// 武器升級（找諾亞）：Lv1 是原本的樣子；cost：[升到 Lv2, 升到 Lv3, 升到 Lv4, 升到 Lv5]
// 測試用：true＝所有槍都解鎖，每次開遊戲彈藥補滿（測完改成 false）
const TEST_UNLOCK_ALL_GUNS = !!window.TEST_MODE;

// 武器的效果說明：每一把都照同一個順序排（有這個數值、而且不是 0 才顯示），持有上限永遠在最後：
//   傷害＝照明＝燃燒 ＞ 彈匣 ＞ 睡眠＝火海半徑＝怪物著火＝麻醉霧半徑 ＞ 裝填 ＞ 持有上限
// 開發工坊編輯器的數值表也照這個順序排。[數值名, 說明裡的名稱, 單位]
const WEAPON_STAT_TERMS = [
  ['dmg', '傷害', ''], ['shine', '照明', '秒'], ['burn', '燃燒', '秒'],
  ['shotRange', '射程', '格'],   // 狙擊槍：打得多遠（手槍沒寫＝角色資料的 8 格）
  ['pierce', '穿透', '隻'],      // 狙擊槍：子彈穿過幾隻怪物、繼續打後面的（路線上的怪物從最近的開始算）
  ['pierceDrop', '穿透遞減', '%'],   // 狙擊槍：穿透時，從離溫特最近的那隻算起，後面每一隻的傷害再乘（1 − 這個 %）：25 → 100／75／56／42／32 %
  ['crit', '爆擊率', '%'],      // 狙擊槍：每發打中怪物時爆擊的機率（傷害 ×2，js/combat-feel.js 的 CRIT.player.mul）；沒寫＝溫特原本的 10 %
  ['mag', '彈匣', '發'],
  ['gap', '每發間隔', '秒'],     // 狙擊槍：拉槍機，兩發至少隔幾秒（手槍沒寫＝一秒 5 發）
  ['sleep', '睡眠', '秒'], ['r', '火海半徑', '格'], ['ignite', '怪物著火', '秒'], ['mist', '麻醉霧半徑', '格'],
  ['reload', '裝填', '秒'],
  ['double', '連發機率', '%'],   // 手槍：開一槍時有機率馬上再開一發（快速射擊）
  ['reserve', '持有上限', '發'],
];
const weaponStat = lv => WEAPON_STAT_TERMS.filter(([k]) => typeof lv[k] === 'number' && lv[k] !== 0)
  .map(([k, name, unit]) => name + ' ' + lv[k] + (unit ? ' ' + unit : '')).join('・');

// ===== 槍的射擊手感（手槍、狙擊槍各一份，寫在下面 WEAPON_UPGRADES 每把槍的 feel；開發工坊編輯器「🎯 射擊手感」可以調）=====
// 沒寫的欄位用 GUN_FEEL_DEFAULT。瞄準範圍（cone）、吸引怪物（aggro）手槍沒寫＝用角色資料頁「玩家槍械」的（data/characters.js）。
// [欄位, 名稱, 單位, 說明, 每次加減多少]
const GUN_FEEL_FIELDS = [
  ['bullet', '子彈飛多久', '秒', '子彈從槍口飛到目標要幾秒，越小越快', .005],
  ['tail', '子彈尾巴長度', '像素', '子彈後面拖的光尾巴多長；0＝一般的短尾巴', 1],
  ['special', '特殊子彈飛行時間', '倍', '拿這把槍打麻醉、擊退、混亂、治療、螢光漆、照明彈時，飛行時間乘幾倍（0.4＝快 2.5 倍；1＝不變）', .05],
  ['recoil', '槍往後頂的動作', '秒', '開槍時槍往後頂的動作，越大頂越多', .01],
  ['push', '溫特往後退', '像素', '開一槍溫特整個人往後退多遠（一格 40 像素；撞牆就不退）；0＝不退', 1],
  ['pushSecs', '往後退花多久', '秒', '退那一段花幾秒', .01],
  ['shake', '畫面震動', '像素', '開槍時畫面震多大；0＝不震', .5],
  ['smoke', '槍口冒煙', '秒', '開完槍槍口冒煙多久；0＝不冒煙', .05],
  ['knock', '打中怪物震退', '格', '打中怪物把牠往後震幾格（撞牆只會停下來，不扣血）；0＝不震退', .05],
  ['knockSecs', '震退花多久', '秒', '震退那一段花幾秒', .01],
  ['killKnock', '打死時屍體滑多遠', '格', '一槍打死怪物時，屍體一邊倒下一邊往後滑幾格；0＝原地倒下', .05],
  ['killSecs', '屍體滑多久', '秒', '屍體滑那一段花幾秒', .01],
  ['markR', '彈孔大小', '像素', '打到地面、牆、障礙物、礦石留下的焦黑彈孔半徑；0＝不留彈孔', .1],
  ['markLife', '彈孔留多久', '秒', '彈孔幾秒後完全消失（最後 3 秒慢慢淡掉）', .5],
  ['markHot', '彈孔紅熱多久', '秒', '剛打到時彈孔邊緣紅熱幾秒', .05],
  ['cone', '瞄準範圍', '', '游標離怪物多遠還算瞄到（越小越要瞄準；手槍沒寫＝角色資料頁的數字）', .01],
  ['aggro', '吸引怪物', '秒', '被打中的怪物盯著溫特幾秒（越小越不容易被盯上；手槍沒寫＝角色資料頁的數字）', .1],
  ['swap', '戰鬥中換槍', '秒', '戰鬥中換成這把要幾秒，這段時間不能開槍（基地裡馬上換好）；0＝馬上換好', .1],
  ['bulletRange', '特殊子彈射程', '倍', '特殊子彈的射程乘幾倍（照明彈、螢光漆彈除外，螢光漆彈照槍的射程）', .05],
  ['muzzle', '槍口火光大小', '倍', '槍口火光和照亮周圍的範圍乘幾倍；1＝跟手槍一樣大', .1],
  ['bolt', '拉槍機', '秒', '開槍後幾秒拉槍機（播拉槍機的聲音、彈殼這時才跳出來）；0＝不用拉，彈殼開槍時就跳出來', .05],
  ['ring', '準心旁的進度圈', '像素', '還不能開下一槍（拉槍機、裝填、換槍）時，準心外面畫一圈進度，轉滿就能開槍；這是圈的半徑，0＝不畫', 1],
  ['hitStop', '打中時畫面停頓', '秒', '打中怪物或核心時戰場停一下，感覺比較有力（最多 .09 秒）；0＝不停', .01],
  ['killStop', '打死、爆擊時停頓', '秒', '打死怪物、或爆擊時停多久（最多 .09 秒）；0＝不停', .01],
  ['hitFx', '打中時的爆閃', '倍', '子彈打進怪物或核心那一刻的閃光、衝擊圈、穿出去的火花多大（打死、爆擊再大一點）；0＝只有小火花', .1],
  ['hitShake', '打中時畫面震動', '像素', '子彈打中怪物或核心時畫面再震一下多大（打死、爆擊再大一點）；0＝不震', .5],
  ['hitSquash', '怪物被打扁', '倍', '怪物被打中瞬間壓扁、閃白的程度乘幾倍；1＝跟手槍一樣', .1],
  ['hitNum', '傷害數字大小', '倍', '傷害數字放大幾倍；1＝跟手槍一樣大', .05],
  ['queue', '提早點也算', '秒', '還不能開槍時先點了一下，幾秒內能開槍了就自動補開這一槍', .05],
  ['specialGap', '特殊子彈最短間隔', '秒', '拿這把槍打特殊子彈，兩發至少隔幾秒（子彈自己的間隔比較長就照子彈的）；0＝照子彈自己的', .05],
  ['specialKick', '特殊子彈的後座力', '倍', '打特殊子彈時，後座力、往後退、畫面震動、冒煙是一般子彈的幾倍；0＝沒有', .05],
];
const GUN_FEEL_DEFAULT = { bullet: .07, tail: 0, special: 1, recoil: .12, push: 0, pushSecs: .12, shake: 0, smoke: 0, knock: 0, knockSecs: .14, killKnock: 0, killSecs: .25,
  markR: 2.6, markLife: 10, markHot: .5, swap: 1.5, bulletRange: 1,
  muzzle: 1, bolt: 0, ring: 0, hitStop: 0, killStop: 0, hitFx: 0, hitShake: 0, hitSquash: 1, hitNum: 1, queue: .3, specialGap: 0, specialKick: 0 };

const WEAPON_UPGRADES = {
  pistol: { name: '手槍', icon: '🔫', image: 'images/weapon/Pistol.png', cost: [80, 160, 250, 350],
    stat: weaponStat,
    feel: { bullet: .07, tail: 0, special: 1, recoil: .12, push: 0, pushSecs: .12, shake: 0, smoke: 0, knock: 0, knockSecs: .14, killKnock: 0, killSecs: .25, markR: 2.6, markLife: 10, markHot: .5, swap: 1.5, bulletRange: 1, hitFx: .25 },   // 射擊手感（見上面 GUN_FEEL_FIELDS）
    levels: [{ dmg: 5, mag: 6, reload: 2 }, { dmg: 6, mag: 8, reload: 1.7 }, { dmg: 8, mag: 10, reload: 1.4, double: 20 }, { dmg: 10, mag: 12, reload: 1.2, double: 35 }, { dmg: 12, mag: 14, reload: 1, double: 50 }] },   // double：連發機率（%，Lv3 起；快速射擊）
  flare: { name: '照明彈槍', icon: '🔥', image: 'images/weapon/winter-flare-gun-design.png', cost: [70, 150, 240, 340],
    stat: weaponStat,
    levels: [{ shine: 24, reserve: 30 }, { shine: 32, reserve: 40 }, { shine: 40, reserve: 50 }, { shine: 48, reserve: 60 }, { shine: 56, reserve: 70 }] },   // shine：照明彈落地後亮幾秒（只照明，不會燒傷）；reserve：持有上限
  // 狙擊槍（2026-12-17）：要在開發工坊「製作裝備」開發（develop），開發好到裝備箱換上；一次只拿一把槍（手槍或狙擊槍）。
  //   跟手槍的差別：射程遠、一發很痛、彈匣小、射得慢、要瞄準（cone 小）、不太會把怪物引過來（aggro 小）、子彈會穿透、爆擊率隨等級提高。
  //   develop 的槍 cost 跟裝備一樣：[開發, 升到 Lv2, 升到 Lv3, 升到 Lv4, 升到 Lv5]（手槍是 [升到 Lv2…Lv5]）
  //   bullets：這把槍能用哪幾種特殊子彈（一般子彈一定能用；開發工坊編輯器可以勾）
  //   feel：射擊手感（子彈速度、後座力、震退、彈孔、瞄準範圍、吸引怪物、換槍時間…，見上面 GUN_FEEL_FIELDS）
  sniper: { name: '狙擊槍', icon: '🎯', image: 'images/weapon/Sniper_Rifle.png', develop: true, cost: [250, 180, 320, 500, 800],
    ownedDesc: '應變中心配發的狙擊槍，你的強力夥伴！',
    bullets: ['tranq', 'knock', 'confuse', 'heal', 'paint', 'flare'],
    feel: { bullet: .045, tail: 44, special: .4, recoil: .26, push: 12, pushSecs: .12, shake: 3, smoke: .9, knock: .7, knockSecs: .14, killKnock: .9, killSecs: .25,
      markR: 4.2, markLife: 10, markHot: .5, cone: .15, aggro: 2, swap: 1.5, bulletRange: 1.5,
      muzzle: 1.8, bolt: .35, ring: 17, hitStop: .07, killStop: .09, hitFx: .8, hitShake: 5, hitSquash: 1.5, hitNum: 1.35, queue: .5, specialGap: 1, specialKick: .6 },   // 射擊手感（見上面 GUN_FEEL_FIELDS）
    stat: weaponStat,
    levels: [{ dmg: 50, shotRange: 14, pierce: 1, pierceDrop: 25, crit: 10, mag: 3, gap: 1.8, reload: 3 }, { dmg: 60, shotRange: 14, pierce: 1, pierceDrop: 25, crit: 20, mag: 3, gap: 1.7, reload: 2.7 }, { dmg: 75, shotRange: 14, pierce: 2, pierceDrop: 25, crit: 30, mag: 4, gap: 1.5, reload: 2.4 },
      { dmg: 100, shotRange: 14, pierce: 3, pierceDrop: 25, crit: 40, mag: 4, gap: 1.3, reload: 2.1 }, { dmg: 120, shotRange: 14, pierce: 4, pierceDrop: 25, crit: 50, mag: 5, gap: 1.2, reload: 1.8 }] },
  // 下面兩把只能在後室（戰鬥區域）撿到（field），撿到後才能升級；彈藥以後在後室的商店、轉蛋機取得（js/special-guns.js）
  // 燃燒彈槍：r 火海半徑（格）、burn 火海燒幾秒、reload 每發裝填秒數、reserve 持有上限（備用彈最多帶幾發）、ignite 被燒到的怪物身上著火幾秒（Lv3 起）
  incendiary: { name: '燃燒彈槍', icon: '🧨', image: 'images/weapon/incendiary_launcher.png', field: true, where: '只能在戰鬥區域取得：有機會在上鎖的置物箱裡找到', cost: [100, 180, 270, 370],
    ownedDesc: '落地形成火海，可點燃油桶、油汙並焚毀怪物「生命體」；也會傷及友軍。',
    stat: weaponStat,
    levels: [{ r: 1.1, burn: 6, reload: 2.2, reserve: 6 }, { r: 1.4, burn: 7, reload: 1.9, reserve: 8 }, { r: 1.6, burn: 9, reload: 1.6, reserve: 10, ignite: 4 }, { r: 1.8, burn: 10, reload: 1.4, reserve: 12, ignite: 5 }, { r: 2, burn: 12, reload: 1.2, reserve: 14, ignite: 6 }] },
  // 麻醉槍：sleep 睡幾秒、mag 彈匣、reload 裝填秒數、reserve 持有上限（備用彈最多帶幾發）、mist 麻醉霧半徑（格，Lv3 起）
  tranq: { name: '麻醉槍', icon: '💤', image: 'images/weapon/tranquilizer_gun.png', field: true, where: '只能在戰鬥區域取得：有機會在上鎖的置物箱裡找到', cost: [100, 180, 270, 370],
    ownedDesc: '使怪物睡眠或使暴走隊員冷靜下來；大型怪物效果較短，對怪物「生命體」無效。',
    stat: weaponStat,
    levels: [{ sleep: 3, mag: 2, reload: 2, reserve: 8 }, { sleep: 4, mag: 2, reload: 1.5, reserve: 10 }, { sleep: 5, mag: 3, reload: 1.5, reserve: 12, mist: 1.2 }, { sleep: 6, mag: 3, reload: 1.3, reserve: 14, mist: 1.4 }, { sleep: 7, mag: 4, reload: 1.1, reserve: 16, mist: 1.6 }] },
};
// 會拿在手上開的槍（在裝備箱選一把用；其他的槍改成子彈了）
const PLAYER_GUNS = ['pistol', 'sniper'];
// ===== 手槍的子彈：一般子彈和特殊子彈，滾輪換（js/flare.js）；拿狙擊槍時只能用它 bullets 裡的那幾種 =====
// 一般子彈無限（彈匣、裝填、傷害看手槍等級）；特殊子彈有數量，打完會停在空的（扣扳機只會「喀」一聲），要自己滾回別的子彈。
// 特殊子彈的效果固定、不會升級（只有手槍能找諾亞升級）。上面照明彈槍、燃燒彈槍、麻醉槍的等級表已經不用了。
// 要先裝進彈匣（背包「武器」分頁）才換得到（js/magazine.js；只有一般子彈不佔彈匣）。
// 一組子彈＝BULLET_SET 發：彈藥包每一格放一組，同一種超過一組就再佔一格（js/flare.js 的 bulletStacks），營地的彈藥箱也是一組一組放（js/camp-supply.js 的彈藥箱）
const BULLET_SET = 20;
// image：子彈的圖（images/weapon/bullet/，統一 48×16）；max：一組幾發（彈藥包一格放這麼多）；gap：兩發至少隔幾秒；color：右下角、切換時的顏色
// source：怎麼拿到——develop＝諾亞的開發工坊開發（cost 碎片，每次出勤在營地的彈藥箱放一組）；field＝只能在後室（戰鬥區域）的置物櫃找到（打完就沒了）；supply＝補給箱、彈藥箱補
// 特殊子彈對「怪物」的效果倍率：傷害、睡／暈／麻痺／混亂的秒數、擊退距離、黏膠的減速、燃燒彈火海燒怪物的傷害都乘上這個數。
// 對溫特和隊員的效果不變（麻醉彈、閃光彈讓隊員睡／暈的秒數，雷電彈電到隊員、火海燙到隊員的傷害，黏膠讓隊員變慢都照下面原本的數字）。
// 照明彈、螢光漆彈、治療彈不受影響（治療彈打到怪物不會補兩倍）。下面 BULLETS 寫的都是「原本的數字」。
const BULLET_FOE_MUL = BULLET_TUNING.foeMul;   // 數字在 data/bullet-tuning.js（🔫 彈藥編輯器）
// 諾亞的開發工坊「彈藥」頁：子彈一發多少經費（$）。可以自己選要買幾發。
// 只能在後室（戰鬥區域）找到的子彈（source: 'field'）不賣；開發工坊編輯器可以改價錢（data/workshop.js 的 items['b:子彈id'].price）
const BULLET_PRICE = { flare: 5, tranq: 15, paint: 10, split: 20, knock: 12, confuse: 15, default: 10 };
// 子彈的名字、圖、顏色、說明、一組幾發、怎麼拿到；數值另外放在 data/bullet-tuning.js（見下面）
const BULLETS = {
  pistol:     { name: '一般子彈', icon: '•', image: 'images/weapon/bullet/Ordinarybullets.png', color: '#ffe79a' },
  flare:      { name: '照明彈', icon: '🔥', image: 'images/weapon/bullet/Flare.png', color: '#ff8a5c', max: BULLET_SET, source: 'supply',
    desc: '打出去落地後燃燒、照亮周圍一大片；照亮的地方隊員看得到怪物、也能蓋建築。每次出勤會在營地的彈藥箱放一組，打完到彈藥箱補。' },
  incendiary: { name: '燃燒彈', icon: '🧨', image: 'images/weapon/bullet/Incendiary bomb.png', color: '#ff9a3c', max: BULLET_SET, source: 'field',
    desc: '拋物線飛過怪物頭上，落地燒出一片火海；會點燃油桶、油汙，燒掉怪物「生命體」碎掉的那堆。火海敵我都會燙。' },
  tranq:      { name: '麻醉彈', icon: '💤', image: 'images/weapon/bullet/tranquilizerdarts.png', color: '#b9a7ff', max: BULLET_SET, source: 'develop', cost: 120,
    desc: '打中的怪物睡著（不動、不攻擊）；打中暴走的隊員會睡一下，醒來恢復正常。對怪物「生命體」沒有效果。' },
  paint:      { name: '螢光漆彈', icon: '🎨', image: 'images/weapon/bullet/Paintball.png', color: '#39ff14', max: BULLET_SET, source: 'develop', cost: 100,
    desc: '打中的怪物沾上螢光漆：隊員會優先集火牠，躲進黑暗也看得到。同時只能標一隻，打新的舊的就消失；怪物死掉漆就跟著消失。' },
  split:      { name: '分裂彈', icon: '✳️', image: 'images/weapon/bullet/SplitBullet.png', color: '#9fe3ff', max: BULLET_SET, source: 'develop', cost: 150,
    desc: '像散彈槍一樣一次噴出一大把小子彈。貼得越近，打中的顆數越多、每顆也越痛；離遠了子彈散開，只會擦到幾顆。' },
  flash:      { name: '閃光彈', icon: '💥', image: 'images/weapon/bullet/Flashbang.png', color: '#fff6a8', max: BULLET_SET, source: 'field',
    desc: '丟出去爆出強光，範圍內的怪物暈眩幾秒。範圍內的隊員也會被閃到、暈一下。對怪物「生命體」沒有效果。' },
  shock:      { name: '雷電彈', icon: '⚡', image: 'images/weapon/bullet/ElectronBomb.png', color: '#8fd8ff', max: BULLET_SET, source: 'field',
    desc: '打中的怪物觸電受傷、短暫麻痺，電流再跳到附近幾隻怪物。旁邊有隊員也會被電到。' },
  heal:       { name: '治療彈', icon: '💚', image: 'images/weapon/bullet/TreatmentBullet.png', color: '#7ee0a0', max: BULLET_SET, source: 'field',
    desc: '打中誰就補誰的 HP：瞄準線上有隊員就優先補隊員，被怪物圍住也補得到；線上只有怪物，就會幫怪物補血。' },
  sticky:     { name: '黏著彈', icon: '🟢', image: 'images/weapon/bullet/StickyBullet.png', color: '#7ed957', max: BULLET_SET, source: 'field',
    desc: '打出去落地噴出一灘黏膠（打中怪物就黏在牠腳下），黏膠會留在地上 30 秒。踩進去的怪物會變很慢；溫特和隊員踩到也一樣會被黏住，小心打的位置。飛在空中、鑽在地底的怪物不受影響。' },
  knock:      { name: '擊退彈', icon: '💨', image: 'images/weapon/bullet/KnockbackBullet.png', color: '#6f9bff', max: BULLET_SET, source: 'develop', cost: 130,
    desc: '打中的怪物被往後推開；推去撞到牆壁或建築會暈一下、再受一點傷。很重的怪物推不動，在空中飛的人面蝶推得開但不會撞牆。' },
  confuse:    { name: '混亂彈', icon: '🌀', image: 'images/weapon/bullet/ConfusionBullet.png', color: '#c98bff', max: BULLET_SET, source: 'develop', cost: 150,
    desc: '打中的怪物陷入混亂幾秒：不理溫特和隊員，跑去攻擊身邊的其他怪物；被打的怪物也會回頭打牠，讓牠們自相殘殺。大型怪物混亂的時間減半；頭目、怪物「生命體」沒有效果。打不中隊員（會穿過去）。' },
};
// 每種子彈的數值（射擊間隔、傷害、範圍、秒數…）在 data/bullet-tuning.js（🔫 彈藥編輯器改），這裡蓋進上面的 BULLETS
for (const id in BULLET_TUNING.bullets) if (BULLETS[id]) Object.assign(BULLETS[id], BULLET_TUNING.bullets[id]);
// 停用的子彈（彈藥編輯器勾「停用」的，例如黏著彈）：標成 removed，遊戲裡各處都當作沒有這種子彈（背包、商店、置物櫃、彈藥箱、彈匣…都會跳過）
for (const id of Array.isArray(BULLET_TUNING.off) ? BULLET_TUNING.off : []) if (BULLETS[id] && id !== 'pistol') BULLETS[id].removed = true;
// 在置物箱裡找到特殊子彈（只有後室才找得到的 field 子彈）：ammo 找到子彈的機率；kinds 會找到哪幾種；ammoFind 一次給幾發；start 第一次拿到（設定好的置物櫃）給幾發
// 沒指定內容物的彈藥箱（js/flare.js）：empty＝整箱是空的機率；ammo＝開出特殊子彈的機率（比置物櫃的 GUN_FINDS.ammo 高）；ammoCount＝開到特殊子彈時給幾發（一組＝BULLET_SET 發；置物櫃照下面 GUN_FINDS.ammoFind）；其他物品跟置物櫃一樣照 ITEM_DROPS
const AMMO_CRATE_LOOT = { empty: .05, ammo: .8, ammoCount: BULLET_SET };
// ammo＝置物櫃（沒指定內容物）開出特殊子彈的機率
// ammoFind、start 都是一組（BULLET_SET＝20 發）：置物櫃不管是隨機開到、還是地圖上指定的內容物，開到子彈都給一整組
const GUN_FINDS = { ammo: .5, kinds: ['incendiary', 'flash', 'shock', 'heal', 'sticky'],
  ammoFind: { incendiary: BULLET_SET, flash: BULLET_SET, shock: BULLET_SET, heal: BULLET_SET, tranq: BULLET_SET, paint: BULLET_SET, sticky: BULLET_SET, knock: BULLET_SET, confuse: BULLET_SET },
  start: { incendiary: BULLET_SET, flash: BULLET_SET, shock: BULLET_SET, heal: BULLET_SET, tranq: BULLET_SET, paint: BULLET_SET, sticky: BULLET_SET, knock: BULLET_SET, confuse: BULLET_SET } };
// ===== 彈匣（js/magazine.js）：在背包「武器」分頁把子彈拖進彈匣格，戰鬥中滾輪只換得到彈匣裡的 =====
// free：不佔彈匣、一定帶著；跟裝備一樣最高 Lv5（slots 要有 5 筆、cost 有 4 筆）；slots[等級-1]＝彈匣裝得下幾種；cost[i]＝從第 i+1 級升到下一級花幾個異質碎片（開發工坊）
const MAGAZINE = { free: ['pistol'], slots: [2, 3, 4, 5, 6], cost: [150, 250, 380, 520], name: '彈匣', icon: '🧰', image: 'images/裝備/magazine.png' };   // image：開發工坊的圖（沒有就用 icon）
// ===== 背包格數（js/backpack.js）：開發工坊升級，跟裝備一樣最高 Lv5（slots 要有 5 筆、cost 有 4 筆）；slots[等級-1]＝幾格，cost[i]＝從第 i+1 級升到下一級花幾個異質碎片 =====
// items＝「物品」分頁，ammo＝「彈藥包」分頁（一種子彈一格）。重要物品、隊員物資沒有格數上限。
const BAG_UPGRADES = {
  items: { name: '背包擴充', icon: '🎒', image: 'images/裝備/Backpack.png', tab: '物品', slots: [12, 18, 24, 30, 36], cost: [150, 250, 380, 520] },   // image：開發工坊的圖（檔名大寫 B，要跟檔案一樣，網頁上大小寫有差）
  ammo: { name: '彈藥包擴充', icon: '🧰', image: 'images/裝備/ammo-pouch-V2.png', tab: '彈藥包', slots: [12, 18, 24, 30, 36], cost: [150, 250, 380, 520] },   // image：開發工坊的圖（沒有就用 icon）
};
