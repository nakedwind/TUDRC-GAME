/* ===== 最終 BOSS 戰：蛇王本體、登場表演、地板裂開（企劃：docs/最終關卡企劃.md 的階段 B）=====
   流程（塔防波次結束 → js/final-stage.js 的 fsWake 呼叫 finalFightWake）：
   ① 登場表演（整個戰場停住，js/boss-cinema.js）：
      大廳的燈一盞一盞熄滅 → 黑暗中亮起兩雙蛇眼 → 燈一盞盞亮回來 →
      畫面變灰、中間時鐘倒轉，還在的核心碎掉、所有核心碎片倒飛回蛇王身上 → 蛇王大吼，震波把場上的小怪全部震散 → 名字大橫幅
   ② 開打：蛇王變成打得到的目標（在怪物清單裡，畫面還是 js/final-boss.js 畫的那隻飄在空中的雙蛇）
      招式：紫晶彈幕（扇形射出紫水晶）（蛇尾砸地 2026-12-07 拔掉了）
   ③ 血量剩 crackAt 以下：地板裂開表演（戰場停住）——震動越來越大、天花板落石、灰塵，
      先小搖晃一陣子 → 裂痕「瞬間」出現（劇烈晃一下、沿著裂縫噴塵煙和碎石；這時下半塊 crack02 往上推一格，蓋住懸崖、只看到一條細縫）
      → 下半塊小震一陣子 → 突然整塊往下掉一格 → 落地劇烈晃一下、揚起塵煙；站在下半塊上的人晚一點點才跟著掉、落地摔倒，
      蛇王飄到裂縫上方的高台。
      之後地圖換成「裂開後地板」那層，地圖編輯器「🪨 裂開後擋路」畫的格子變成牆（高台用走的上不去）。
   ④ 打倒：碎裂表演 → 照一般地圖結算（核心在登場時已經全部碎掉）
   地圖要有兩個圖層（地圖編輯器的圖層名稱）：「原本地板」＝裂開前、「裂開後地板」＝裂開後（兩張圖：上半塊高台 crack01、下半塊 crack02）。
*/
// 數字以 data/monsters.js 的 BOSS_SETTINGS_DEFAULT 為準（怪物編輯器「👑 BOSS 數值」）；這裡的數字只在那邊沒有這一格時才用。
// 新增或刪掉數字欄位、改了註解之後，要跑一次 tools/build-boss-fields.py（編輯器的欄位和說明才會跟著更新）
const FINAL_FIGHT = applyBossSettings('FINAL_FIGHT', {
  thumb: 'images/monster/finalboss/BOSS.png',   // 怪物編輯器列表用的小圖
  name: 'SS級未知異質體',   // 血條、提示訊息用的名字：玩家第一次在這裡遇到牠，還不知道是什麼（之後劇情查明原因後正式命名為「迴圈雙蛇」）
  hp: 6000,          // 血量（再乘難度的 BOSS 血量倍率）
  crystals: 60,      // 打倒掉幾顆異質碎片
  crackAt: 0.8,      // 血量剩幾成時地板裂開（0.8＝打掉 1/5）
  platform: [30, 25],   // 裂開後蛇王移到哪一格（影子的位置：[欄, 列]，可以有 .5）
  wander: { r: 5, speed: 26, rest: [.5, 2] },   // 蛇王平時在原地附近隨機慢慢飄：離原本位置最遠幾格（0＝不動）、飄多快（像素／秒，40＝一格）、每飄到一個地方停幾秒（最短～最長）；裂開後只在高台這一側飄，不會自己越過懸崖
  hitBox: { w: 190, h: 250, up: 40 },   // 被打到的範圍：寬、高（像素，再乘外觀大小）；up＝身體中心比圖片中心高多少
  range: 20,   // 攻擊範圍（格）：離蛇王（影子的位置）超過這麼遠的人不會被當成目標（蛇王自己的招、幻影 BOSS、叫菁英都照這個）
  attackEvery: [9, 14],   // 蛇王自己（紫晶彈幕、毒液池、時間泥沼、落石）每隔幾秒出一招（最短～最長）；主要的攻擊是叫幻影 BOSS（phantom）
  volley: { warn: .9, count: 7, spread: .9, speed: 240, damage: 12, r: 12, life: 3.5, size: .6 },   // 紫晶彈幕：預告秒數、幾顆、扇形張開多寬（弧度）、飛行速度、傷害（再乘難度）、碰撞半徑、飛幾秒消失、紫晶圖放大幾倍（圖是 images/碎片鑰匙/ 的紫色碎片，每顆隨機挑一張；1＝原圖大小）
  venom: { chance: .3, roar: 1.2, count: 6, r: 100, spread: 10, grow: .8, life: 9, tick: .5, damage: 6, mobDamage: 10 },   // 毒液池：蛇王自己出招時選這招的機率（0～1，其他時候出紫晶彈幕）、大叫幾秒後毒液才冒出來、一次幾灘（全部隨機散在蛇王附近）、每灘多大（橫向半徑像素，上下是一半多）、散在蛇王幾格內、冒出來要幾秒（這段只是預告不扣血）、毒液留幾秒、站在裡面每隔幾秒扣一次血、每次扣溫特和隊員多少（再乘難度）、每次扣怪物多少（怪物自己人也會被毒到，蛇王本人不會）
  slow: { chance: .25, roar: 1, count: 4, r: 312, spread: 4.8, grow: 1, life: 10, scale: .4, fast: .4, fastScale: 1.6, mobs: 1, trail: .12, tickSlowRate: .55, tickFade: .25 },   // 時間泥沼（藍色＝變慢、紫色＝變快）：蛇王自己出招時選這招的機率（0～1，先抽這招、沒抽到才抽毒液池和其他招）、叫完幾秒後泥沼才出現、一次幾圈（第一圈在目標腳下，其他散在附近）、每圈多大（橫向半徑像素，上下是一半多）、散在目標幾格內、浮現要幾秒（這段只是預告還不會變慢）、留幾秒、藍色泥沼裡時間變成幾倍速（.4＝剩四成速度：走路、攻擊、特效、子彈、落石都變慢）、每次出招是紫色快速泥沼的機率（0～1）、紫色泥沼裡時間變成幾倍速（1.6＝快六成：大家都變快，落石也掉得更快）、怪物也會變慢嗎（1＝會、0＝只有溫特和隊員變慢）、溫特在裡面每隔幾秒留一個殘影、溫特站在藍色泥沼裡的滴答聲放慢成幾倍速（.55＝拉慢、聲音也低一點；紫色泥沼照原速播）、走進走出時滴答聲淡入淡出幾秒（音檔、音量在音效編輯器的 timeTickSlow／timeTickFast）
  rockfall: { chance: .45, roar: 1.2, shake: 16, count: 24, aimed: 5, near: 1.5, far: 7, delay: [.1, 2.4], fall: 1.25, height: 480, size: 5, radius: 100, playerDamage: 16, sentryDamage: 20, monsterDamage: 60, ore: .15, item: .12, rare: .15, special: .3, oreShards: 3, oreSize: 112, quake: 9, landShake: 6, block: .5 },   // 落石大叫（js/final-ores.js）：蛇王自己出招時選這招的機率（0～1，最先抽）、大叫幾秒後才開始掉、畫面震多大、一次掉幾顆、其中幾顆瞄準我方站的地方、其他落在我方附近幾～幾格、每顆再晚幾秒掉（最短～最長，錯開）、影子出現到砸下來幾秒、從多高掉（像素）、石頭圖放大幾倍（葫蘆猴王的落石是 1 左右）、砸到的範圍（像素）、砸到溫特扣多少、砸到隊員扣多少、砸到怪物扣多少（不分敵我，蛇王本人不會）；沒瞄準人的那幾顆：有幾成是異質礦（落地碎掉、噴出碎片可以撿）、幾成是補給（急救包、杏仁水）、補給裡有幾成是稀有的異質急救包、幾成是特殊礦（種類和效果在下面 oreFx）、異質礦碎掉噴出幾顆碎片、異質礦和特殊礦的圖畫多高（像素）、落石掉下來的整段時間畫面一直搖多大（地震感，最大 16）、每顆砸到地上再震一下多大、一般落石落地後有幾成變成擋路的大石頭（0～1；跟葫蘆猴王的大石頭同一套，留幾秒、多硬照葫蘆猴王 rocks.big 的 life、hp；落點有人放不下就不擋路）
  oreFx: { weights: [1, 1, 1, 1, 1, 1], burn: 5, blast: 5, blastEnemy: 120, blastSentry: 30, blastPlayer: 25, fire: 4, fireLife: 3, fireDps: 10, vineLife: 8, vines: 4, vineNear: 4, vineHold: 2, vineThrowAfter: 1.5, wave: 12, wavePush: 2.5, waveDamage: 5, acid: 6, acidLife: 8, acidDps: 8, light: 8, lightR: 10, freeze: 4, freezeR: 6 },   // 特殊礦（碎片的圖）：抽到哪一種的比重（橘・熾熱、綠・力量、藍・遺憾、黑・漆黑、黃・溫暖、紫・寂靜）；橘：落地燒幾秒後爆炸、爆炸範圍（格）、炸怪物／隊員／溫特各扣多少、爆炸後的火海多大（格）、燒幾秒、每秒燙多少；綠：礦和絲瓜藤留幾秒、旁邊長出幾條藤、長在幾格內（碰到藤會被抓起來，跟絲瓜女王的一樣）、被抓到半空中最久吊幾秒、甩人的藤吊幾秒後甩出去（這兩格只管綠礦的藤，絲瓜女王本人照她自己那頁；落地後躺著暈的秒數照垂吊藤蔓）；藍：碎掉激起浪花推多遠的人（格）、把人推開幾格、浪花打到扣多少；黑：礦留在地上、旁邊的腐蝕液多大（半徑幾格，3＝寬 6 格）、留幾秒（時間到礦才碎掉）、站在裡面每秒扣多少（怪物不會被腐蝕）；黃：變成光源亮幾秒、照多大（格）；紫：時間凍結圈留幾秒（時間到礦才碎掉）、多大（半徑幾格），圈裡的我方（溫特、隊員）全部停住（怪物、幻影 BOSS 照常動）
  intro: { dark: 2.4, eyes: 1.6, back: 1.4, gather: 3, roar: 1.4 },
  pillar: { hp: 5000, crackAt: [.8, .55, .3], grayLv: [.2, .32, .45], purpleLv: [.08, .13, .18], crackShake: 18, crackFlash: .12, hitGlitch: .12, glitch: 1, shatter: 1.6, blinks: 3, blinkTime: 1.3, oreGlow: .85, oreGlowPulse: .35, oreGlowBlur: 14, oreGlowLight: 110 },   // 大廳的核心柱（js/final-pillar.js；地圖上擺了 pillar_core01 才有）：血量（再乘難度的 BOSS 血量倍率）、血剩幾成時畫面裂開第 1／2／3 階段（一到就瞬間出現裂痕 Crack01～03＋震動，核心柱也同時換圖：第 1 階段 pillar_core02、第 2 階段起 pillar_core03）、每一階段畫面變灰多少（0～1）、每一階段變紫多少（0～1）、裂開那一下畫面震多大、裂開那一下白閃幾秒、被打到時閃一下錯位的機率（再乘打掉幾成）、打破時畫面錯位幾秒、畫面碎成玻璃飛走幾秒、閃黑幾次、閃黑總共幾秒（之後蛇王出現大吼，秒數照 intro 的 roar）、柱子上露出來的紫色礦發光多亮（0＝不發光，1＝最亮）、一明一暗呼吸的幅度（0＝不閃，1＝會暗到全黑）、礦外面那圈紫光暈多大（像素）、紫光照亮周圍多遠（半徑像素，核心露越多照越遠）   // 登場表演各段秒數：熄燈、蛇眼、燈亮回來、碎片倒飛聚合、大吼
  eyeDark: [182, 81],   // 深色蛇的眼睛在原圖上的位置（像素，311×342 的圖）
  eyeLight: [203, 271],   // 淺色蛇的眼睛在原圖上的位置
  crack: { build: 2.6, sink: 2.3, rise: 1.8, settle: .9, sinkPx: 40, line: .56, jitter: 3, lag: .15 },   // 地板裂開各段秒數：裂開前小搖晃、裂開後地板小震＋突然掉下去（掉下去固定 0.3 秒，其他都是小震）、蛇王飄上高台、收尾；下沉幾像素（40＝一格）；裂縫在圖片高度的幾成；下沉時地板抖幾像素；站在下半塊的人比地板晚幾秒才往下掉
  quake: { shake: 9, rocks: 22, bigRocks: .25, dust: 10 },   // 裂開時：最大震動、每秒掉幾顆天花板落石、大石頭的比例（0～1）、沿著裂縫每秒冒幾團灰塵
  rubbleKeep: .5,   // 不擋路的碎石（只是畫在地上）：落石掉到地上後有幾成會留一塊（0～1，1＝每顆都留、.5＝留一半）；地板裂開時的天花板落石、蛇王大叫的落石裡沒變成擋路大石頭的那些都照這個
  death: 3,          // 打倒後碎裂表演幾秒
  // 裂開後上高台的方法：大廳下方淹水 → 坐泳圈划到懸崖邊上岸（傳送藤蔓 2026-12-07 拔掉了）
  ascent: { first: 5, every: [28, 38] },   // 裂開後幾秒第一次淹水、之後每隔幾秒（最短～最長）再淹一次（還在淹水中就跳過這次）
  flood: { hold: 16, bossDown: 2.5 },   // 淹水後維持幾秒才退（漲水、退水要幾秒看下面的 riseSecs、drainSecs）、水漲起來時蛇王跟著往下移幾格（水退了再回到高台；0＝不移動）
  water: { alpha: .5, ripple: .25, cover: .5, riseSecs: 6, drainSecs: 4.5, drop: 27, line: 40, lineAlpha: .7, shine: .6 },   // 淹水的畫面：程式畫的水的濃度（0～1；地圖有「淹水區」圖層時不畫，改用那張圖）、波光亮度、「淹水區」圖一格裡有幾成有顏色才算那格會淹水（0～1）、漲水要幾秒、退水要幾秒、水位最低時比地圖編輯器擺的位置低幾像素（地圖上擺的位置＝最滿；漲水從低處一邊淡入一邊往上升，退水一邊往下降一邊淡出）、水滿時牆和柱子下方染藍幾像素、染藍的濃度（1＝最藍，.7＝減弱三成）、水線上那條淡藍色反光線的濃度（0＝不畫）
  phantom: { first: 10, every: [11, 18], lowAt: .5, few: [1, 2], many: [2, 4], alpha: .62, fade: .6, near: 10, stay: 15, rest: [1.5, 2.8], max: 2, byBoss: [2.5, 4], walkEvery: 40, walkShake: 4, waterSee: .4 },   // 幻影 BOSS：開打後幾秒第一次、之後每隔幾秒（最短～最長）、血量剩幾成以下算「血少」、血多時一次幾隻（最少～最多）、血少時一次幾隻、幻影的不透明度、出現和消失各幾秒、幻影只會出現在蛇王幾格內（目標比較遠時，出現在範圍內最靠近目標的地方）、每隻幻影復活幾秒（這段時間一直輪流出招，時間快到時會閃爍，到了就碎掉消失）、放完一招後至少隔幾秒（最短～最長；走路的時間也算在內）再出下一招、場上最多同時幾隻幻影、金蕉大王和絲瓜女王站在蛇王左右幾格的地方（最近～最遠；牠們的招範圍很大，不用走到目標旁邊）。幻影的大小、走路速度、走路圖、腳步聲和震動都照原本那隻 BOSS；walkEvery／walkShake＝原本那隻 BOSS 走路不會震的（葫蘆猴王、絲瓜女王）幻影走路時每走幾像素踩一步、每一步畫面震多大（貼身時；鳥頭大隊長、順順宮主、金蕉大王、虱目魚王照原本那隻 BOSS 的走路震動）；waterSee＝水中幻影泡在水裡時，水面下的身體看得多清楚（0～1）
  pBird: { aim: 1.3, speed: 260, dist: 6, lane: 46, damage: 20, knock: 2.5 },   // 幻影鳥頭大隊長：衝撞前預告幾秒、衝撞速度（像素／秒）、從目標幾格外衝過來、衝撞路線寬（像素）、傷害（再乘難度）、撞飛幾格
  pPearl: { time: 3.5, every: .35, bigEvery: 1.4, spread: 2.5 },   // 幻影珍珠大童（用珍珠大童原本的降珍珠：傷害、範圍、大珍珠留多久照「珍珠大童」那頁）：砸幾秒、每隔幾秒一顆小的、每隔幾秒一顆大的、落在目標幾格內
  pLoofah: { stomp: .8, count: 4, aimed: 2, hangChance: .35, near: 3, stay: 2.5, vineLife: 8 },   // 幻影絲瓜女王（用絲瓜女王原本的垂吊藤蔓）：出現後幾秒踏地、一次垂幾條、其中幾條瞄準我方、每條是倒吊藤蔓的機率（0～1）、其他落在她幾格內、幻影留幾秒才消失、藤蔓留幾秒才縮回去
  pCap: { count: 3, spread: .38, range: 6, speed: 300, r: 30, damage: 14, size: 1 },   // 幻影順順宮主：一次丟幾頂宮帽、張開多寬（弧度）、飛出去幾格再回來、飛行速度、打中範圍（像素）、傷害（再乘難度）、帽子大小（1＝跟順順宮主丟的帽子一樣大：小宮帽 × 順順宮主的 capSpread.scale）
  pBanana: { warn: 1.4, peels: 6, bossHeal: 300, bossHealChance: .4 },   // 幻影金蕉大王（用金蕉大王原本的法術，效果照「金蕉大王」那頁；魔法陣大小也照那頁）：舉杖後幾秒敲下去生效、香蕉皮雨灑幾片、補血時幫蛇王補多少 HP（不管蛇王離多遠）、蛇王受傷時每次施法選補血的機率（0～1）
  pGourd: { rise: .5, follow: 1.4, lock: .5, fall: .35, chase: 150, radius: 80, damage: 24 },   // 幻影葫蘆猴王：跳上天幾秒、影子跟著目標跑幾秒、鎖定後停幾秒、砸下來幾秒、影子追人的速度、壓到的範圍（像素）、傷害（再乘難度）
  pMoth: { orbit: 2.5, orbitSpeed: .7, hoverSpeed: 150, fly: 1.2, warn: 1.6, time: 1.2, puffs: 16, radius: 5 },   // 幻影人面蝶后（跟人面蝶后本體一樣不衝刺：在蛇王旁邊繞圈飛，張開翅膀預告後大範圍撒鱗粉；鱗粉吸滿會中毒、混亂、睡著）：繞圈半徑（格）、繞圈多快（每秒轉幾弧度）、飛行速度（像素／秒）、出現後先飛幾秒才撒、張開翅膀預告幾秒、撒完要幾秒、撒幾團、撒粉範圍半徑（格）
  pRat: { warn: .9, stay: .7, r: 36, damage: 16, each: 2, gap: .35, fly: [2, 3.5], up: 260, wallDamage: 6 },   // 幻影花蓮老鼠王：地面隆起幾秒後拳頭衝出來、拳頭停幾秒、範圍（像素）、傷害（再乘難度）、每個目標幾拳、間隔幾秒、被揍飛幾格（最近～最遠）、往上拋多高、撞牆扣多少
  sigil: { size: 360, time: 2, spin: 0, flat: .5, alpha: .9, glow: 1 },   // 召喚時地上的時間魔法陣（images/森林/forest_time_circle.png）：寬幾像素、留幾秒、每秒轉幾圈（0＝不轉）、壓扁成幾成高（貼在地板上）、最亮時的不透明度、發光強度（0＝不發光；也會照亮附近的地板）
  waterChance: .6,   // 大廳淹水時，召喚的幻影有幾成機會是水中幻影（巨大比基尼小丑魚、魚頭王；只在淹水時出現）
  pMilk: { warn: 1.2, count: 3, r: 40, damage: 16, chain: 2, wind: .6, speed: 340, dist: 8, hitDamage: 20, knock: 2.5 },   // 幻影虱目魚王（在陸地上，跟其他陸地幻影一起輪流出現）：先連續衝撞，再吐東西。吐的東西落點紅圈幾秒後砸下來、一次吐幾個、範圍（像素）、傷害（再乘難度）；衝撞：一次連衝幾下、每下衝之前蓄力幾秒、衝的速度（像素／秒）、一下衝幾格、撞到人的傷害（再乘難度）、撞飛幾格；走路的震動照「虱目魚王」的 stepShake
  pClown: { hops: 3, crouch: .35, air: .75, height: 170, gap: .9, radius: 110, damage: 18, eggs: [1, 2], eggPush: 170, surgePush: .5 },   // 幻影巨大比基尼小丑魚（只在水裡、不會離開原地）：原地連跳幾下、每下先蹲幾秒、在空中幾秒、跳多高（像素）、落水後停幾秒再跳、落水砸到的範圍（像素）、傷害（再乘難度）、每次落水生幾顆大顆魚卵（最少～最多；魚卵的爆炸照「巨大比基尼小丑魚」那頁的 bigEgg）、魚卵被水花沖開的速度（像素／秒）、落水的大水花推人和拉人的力道是巨大比基尼小丑魚的幾倍（.5＝一半；溢上岸的範圍照「巨大比基尼小丑魚」那頁 surge 的 dive）
  pFishK: { hops: 2, hopSecs: .9, hopHeight: 130, hopDist: [3, 6], reach: 7, shore: 2, jumpSecs: .8, jumpHeight: 160, aim: 1, beam: .8, sweep: .9, width: 40, len: 12, damage: 18, knock: 3, toWater: 70, stay: .5 },   // 幻影魚頭王：先在水裡海豚跳幾下、每下幾秒、跳多高（像素）、每下跳多遠（最少～最多格）；再跳上岸（高台）：最遠跳幾格、落腳處離水幾格內、跳上去幾秒、跳多高；扇形預警幾秒、水柱掃過去要幾秒、掃多寬（弧度）、水柱寬（像素）、最遠幾格、傷害（再乘難度）、把人沖開幾格、沖的方向最多往水池那邊偏幾度（把人沖下水）、噴完在岸上停幾秒才跳回水裡；落水的溢水大小照「魚頭王」那頁的 surge
  floodMobs: { count: 4 },   // 淹水時從水裡生出幾隻水中怪物（魚頭君、虱目魚小子、比基尼小丑魚…；退水時沒打完的消失）   // 幻影花蓮老鼠王：地面隆起幾秒後拳頭衝出來、拳頭停幾秒、範圍（像素）、傷害（再乘難度）、每個目標幾拳、一拳接一拳間隔幾秒   // 幻影絲瓜女王：出現後幾秒踏地、藤蔓預告幾秒、藤蔓範圍（像素）、傷害（再乘難度）、留幾秒才消失（地板裂開後改成垂下傳送藤蔓）
  hissEvery: [8, 15],   // 打蛇王時每隔幾秒叫一聲（最短～最長；音檔在音效編輯器的「打蛇王時偶爾叫」）
  elites: { first: 19, every: [22, 32], few: [1, 1], many: [1, 2], max: 2, near: [4, 8] },   // 打蛇王時從時間裂縫叫菁英體：開打後幾秒第一次、之後每隔幾秒、蛇王血多時一次幾隻、血少時一次幾隻、場上最多幾隻菁英、出現在目標幾格外（最近～最遠）
  rewind: { first: 38, every: [50, 70], record: 10, warn: 3, play: 5.5, minLoss: .03, slowTo: .12, hold: .7 },   // 時間倒帶：開打後幾秒才可能第一次、之後每隔幾秒（最短～最長）、記住並退回幾秒前、預告幾秒（這段時間全場慢慢變慢）、倒著播幾秒（一開始慢慢倒、中間快、最後慢下來，看得清楚）、最近這段要被打掉幾成血才發動（.03＝3%）、預告結束時全場剩幾倍速（.12＝快停住了）、變慢之後停住幾秒才開始倒帶
});
const FF_LAYER = { before: '原本地板', after: '裂開後地板', water: '淹水' };   // 地圖編輯器的圖層名稱有這幾個字就是那一層（淹水＝「淹水區」：淹水時才顯示，也決定哪些格子會淹水）
const ffOn = () => typeof FINAL_STAGE !== 'undefined' && typeof fsOn === 'function' && fsOn();
const ffEase = k => k * k * (3 - 2 * k);
// 最終戰的重要音效：照溫特的位置播，不會因為離蛇王遠就聽不到（音檔、音量在音效編輯器改）
function ffSfx(name, gain = 1, id = '', voice = false) { const p = G && G.player; if (typeof sfxAt === 'function' && p) sfxAt(name, p.x, p.y, gain, id || ('ff-' + name), voice); }   // voice＝用哪隻 BOSS 的嗓音（'FINAL_BOSS'＝蛇王，音效編輯器可調回音）
let ffAddedWalls = new Set();   // 裂開後加上去的牆（重新開始時要拿掉）
// 視線、子彈能不能穿過這格（js/maploader.js 的 lineOfSightRaw 呼叫）：裂開後加上去的擋路格是懸崖（高低差），
// 只擋走路、不擋射擊——站在裂縫下方也打得到高台上的蛇王，隊員也一樣
function ffSeeThroughCell(c, r) { return ffAddedWalls.size > 0 && ffAddedWalls.has(c + ',' + r); }

// ---- 開局（js/game.js 在 seedFinalStage 之後呼叫）----
function seedFinalFight() {
  // 上一場加上去的牆拿掉（重新部署不會重新讀地圖）
  if (ffAddedWalls.size && typeof mapWalls !== 'undefined') { const drawn = new Set((MAP && MAP.solid) || []); for (const k of ffAddedWalls) if (!drawn.has(k)) mapWalls.delete(k); if (typeof computeFlow === 'function') computeFlow(); }
  ffAddedWalls = new Set();
  G.finalFight = null; G.finalPillar = null;
  finalEscapeForget();   // 重新開打：上一場「蛇王倒下那一刻」的記錄作廢（js/final-collapse.js）
  if (!ffOn()) return;
  // 最終戰的圖平常排在背景隊伍最後面：進到這張地圖就叫它們插隊，載入畫面會等它們（js/asset-gate.js）
  if (typeof AssetGate !== 'undefined') AssetGate.need([typeof finalBossImgs !== 'undefined' ? finalBossImgs : null, typeof fbFaceImgs !== 'undefined' ? fbFaceImgs : null,
    typeof FP_CRACK_ART !== 'undefined' ? FP_CRACK_ART : null, ffTimeImgs, ffPhImgs, typeof monsterImageCache !== 'undefined' ? [...monsterImageCache.values()] : null]);
  const p = finalBossSpotRaw();
  G.finalFight = { floodCellsDone: false, phase: 'wait', t: 0, pos: p ? { ...p } : null, cracked: false, crackK: 0, sinkK: 0, boss: null, atkT: 2,
    shots: [], warns: [], falls: [], rubble: [], dust: [], ascentT: 0, floodHoldT: 0, cliffOpen: false, rwHist: [], rwT: 0, rw: null, phantoms: [], pearls: [], roots: [], hats: [], circles: [], dustz: [], fists: [], lobs: [], floodMobsDone: false, phT: 0, elT: 0, gather: [], gray: 0, dark: 0, eyes: 0, clock: 0, deathT: 0 };
  if (typeof seedFinalPillar === 'function') seedFinalPillar();   // 大廳的核心柱（js/final-pillar.js）
}

// ---- 甦醒（js/final-stage.js 的 fsWake 呼叫）----
function finalFightWake() {
  const F = G.finalFight; if (!F || F.phase !== 'wait') return false;
  if (typeof finalPillarWake === 'function' && finalPillarWake()) return true;   // 地圖上有核心柱：先打核心柱，打破才出現蛇王（js/final-pillar.js）
  F.phase = 'intro'; F.t = 0;
  G.coreBanner = null;   // 塔防波次留下來的橫幅先收掉
  const focus = ffBodyCenter();
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus, tick: ffIntroTick, done: () => F.phase !== 'intro', holdAfter: .5, maxTime: 16, bars: 0, zoom: 1 });
  if (!ok) { ffShatterCores(true); ffStartFight(); }   // 演出被關掉（自動測試）：直接開打
  return true;
}
const ffIntroLen = () => { const I = FINAL_FIGHT.intro; return I.dark + I.eyes + I.back + I.gather + I.roar; };
function ffIntroTick(dt) {
  const F = G.finalFight; if (!F) return;
  F.t += dt;
  const I = FINAL_FIGHT.intro, t = F.t;
  const a1 = I.dark, a2 = a1 + I.eyes, a3 = a2 + I.back, a4 = a3 + I.gather, a5 = a4 + I.roar;
  // ① 熄燈：一盞一盞（一格一格變暗），偶爾閃一下
  if (t < a1) { const steps = 6, k = Math.floor(t / a1 * steps + .001) / steps; F.dark = k * .94 * (Math.random() < .05 ? .6 : 1); if (!F.offSfx && typeof sfx === 'function') { F.offSfx = true; } }
  // ② 黑暗中亮起蛇眼
  else if (t < a2) { F.dark = .95; F.eyes = Math.min(1, (t - a1) / .5); if (!F.eyeSfx) { F.eyeSfx = true; ffSfx('snakeEntrance', 1, '', 'FINAL_BOSS'); if (typeof sfxAt === 'function' && F.pos) sfxAt('corrosionImpact', F.pos.x, F.pos.y, .6, 'ff-eyes'); } }
  // ③ 燈一盞盞亮回來
  else if (t < a3) { const steps = 5, k = Math.floor((t - a2) / I.back * steps + .001) / steps; F.dark = .95 * (1 - k); F.eyes = 1 - k * .7; }
  // ④ 畫面變灰、時鐘倒轉、碎片倒飛聚合
  else if (t < a4) {
    F.dark = 0; F.eyes = Math.max(0, F.eyes - dt * 2);
    const k = (t - a3) / I.gather;
    F.gray = Math.min(.85, k * 3); F.clock = Math.min(1, k * 4);
    if (!F.gatherStarted) { F.gatherStarted = true; ffShatterCores(false); ffStartGather(); }
    ffGatherStep(dt);
    if (typeof addShake === 'function') addShake(2 + 4 * k);
  }
  // ⑤ 大吼：震波、小怪震散、名字橫幅
  else if (t < a5) {
    ffGatherStep(dt);
    F.clock = Math.max(0, F.clock - dt * 3); F.gray = Math.max(0, F.gray - dt * 1.5);
    if (!F.roared) { F.roared = true; ffRoar(); }
  } else { F.gray = 0; F.clock = 0; F.eyes = 0; F.dark = 0; F.gather = []; ffStartFight(); }
  ffFallsStep(dt);
}

// 還在的核心直接碎掉（不給獎勵、不掉鑰匙）；quiet＝不要碎裂特效
function ffShatterCores(quiet) {
  for (const c of G.cores || []) {
    if (c.dead) continue;
    c.dead = true;
    if (c.pool) c.pool.t = 1.5;
    if (!quiet) G.effects.push({ ring: true, x: c.x, y: c.y - 30, r: 6, r2: 90, life: .5, life0: .5, color: '#c78bff' });
  }
}
// 所有核心的位置（含之前打破的）噴出碎片，沿弧線飛回蛇王的核心
function ffStartGather() {
  const F = G.finalFight, to = ffBodyCenter(); F.gather = [];
  for (const c of G.cores || []) for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2;
    F.gather.push({ x0: c.x + Math.cos(a) * 20, y0: c.y - 40 + Math.sin(a) * 14, tx: to.x, ty: to.y, bend: (Math.random() * 2 - 1) * 160,
      t: -Math.random() * .8, dur: 1.4 + Math.random() * .8, s: 3 + Math.random() * 4, rot: Math.random() * 6 });
  }
}
function ffGatherStep(dt) {
  const F = G.finalFight;
  for (const g of F.gather) {
    const before = g.t; g.t += dt;
    if (before < g.dur && g.t >= g.dur) { G.effects.push({ ring: true, x: g.tx, y: g.ty, r: 4, r2: 26, life: .25, life0: .25, color: '#e3b8ff' }); if (typeof addShake === 'function') addShake(2); }
  }
  F.gather = F.gather.filter(g => g.t < g.dur + .05);
}
function ffRoar() {
  const F = G.finalFight, c = ffBodyCenter();
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 520, life: .9, life0: .9, color: '#d69bff' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 300, life: .6, life0: .6, color: '#ffffff' });
  if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, 2);
  if (typeof addShake === 'function') addShake(14);
  if (typeof sfxAt === 'function') { sfxAt('corrosionImpact', c.x, c.y, 1, 'ff-roar', 'FINAL_BOSS'); sfxAt('bigBoom', c.x, c.y, .7, 'ff-roar2'); }
  ffSfx('snakeRoar', 1, '', 'FINAL_BOSS');   // 迴圈雙蛇大叫（有回音）
  if (typeof finalBossThreat === 'function') finalBossThreat('both', FINAL_FIGHT.intro.roar);   // 兩條蛇一起張嘴大吼
  // 場上的小怪全部震散（不掉東西）；菁英體留下來
  for (const e of G.enemies || []) {
    if (e.dead || e.finalBoss || e.eliteMob) continue;   // 菁英體不會被震散
    e.dead = true; e.hp = 0;
    if (typeof pushCorrosionMist === 'function') pushCorrosionMist(e.x, e.y - 10, (Math.random() * 2 - 1) * 20, -20);
    G.effects.push({ ring: true, x: e.x, y: e.y, r: 4, r2: 30, life: .35, life0: .35, color: '#b56bff' });
  }
  G.enemies = (G.enemies || []).filter(e => !e.dead);
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 現身了！', true);
}

// 變成打得到的目標
function ffStartFight() {
  const F = G.finalFight; if (!F || F.boss) { if (F) F.phase = 'fight'; return; }
  F.phase = 'fight'; F.atkT = 1.5; F.rwT = FINAL_FIGHT.rewind.first; F.rwHist = []; F.rwTime = 0; F.phT = FINAL_FIGHT.phantom.first; F.elT = FINAL_FIGHT.elites.first;
  const p = F.pos || finalBossSpotRaw(), hp = Math.round(FINAL_FIGHT.hp * (typeof difficultyValue === 'function' ? difficultyValue('bossHp') : 1));
  const e = { type: 'final_boss', finalBoss: true, eliteName: FINAL_FIGHT.name, x: p.x, y: p.y, hp, maxhp: hp, speed: 0, reward: 0, crystals: FINAL_FIGHT.crystals,
    playerDamage: 0, sentryDamage: 0, buildingDamage: 0, drawWidth: 160, drawHeight: 200, sprite: FINAL_FIGHT.thumb, frames: null, behavior: null,
    noStun: true, knockMul: 0, noHitSquash: true, shockResist: 1, hasTarget: false, difficultyDone: true, flying: true, wanderWait: 0, slimeClock: 0, hitT: 0 };
  F.boss = e; G.enemies.push(e);
}

// ---- 每幀（js/game.js 在 updateFinalStage 之後呼叫）----
function updateFinalFight(dt) {
  const F = G.finalFight; if (!F || G.over) return;
  ffEnsureFloodCells();   // 從「淹水區」圖算出會淹水的格子（圖載入好之前每幀試一次）
  if (['dying', 'dead', 'collapse', 'escaped'].includes(F.phase)) ffDeathDrain();   // 蛇王倒下（之後的大廳崩塌、逃出去也算，js/final-collapse.js）：水直接退掉、不再淹水
  if (F.phase === 'wait' && typeof finalPillarShieldStep === 'function') finalPillarShieldStep(dt);   // 波次中：核心柱防護罩被打中的閃光（js/final-pillar.js）
  if (F.phase === 'pillar') { if (typeof finalPillarStep === 'function') finalPillarStep(dt); return; }   // 打核心柱（js/final-pillar.js）
  if (F.phase === 'shatter' && !(typeof bossCinemaActive === 'function' && bossCinemaActive())) { if (typeof fpStartFight === 'function') fpStartFight(); }   // 保險：碎掉的表演被提早收掉
  const e = F.boss;
  // 保險：演出被提早收掉（例如超過最長秒數）時，不要卡在一半
  if (F.phase === 'intro' && !(typeof bossCinemaActive === 'function' && bossCinemaActive())) { F.dark = 0; F.eyes = 0; F.gray = 0; F.clock = 0; F.gather = []; ffShatterCores(true); if (!F.roared) ffRoar(); ffStartFight(); }
  if (F.phase === 'crack' && !(typeof bossCinemaActive === 'function' && bossCinemaActive())) ffFinishCrack();
  if (F.phase === 'fight') {
    if (!e || e.dead || e.hp <= 0) { ffStartDeath(); return; }
    if (!F.cracked && e.hp <= e.maxhp * FINAL_FIGHT.crackAt) { ffStartCrack(); return; }
    ffRwStep(dt);
    ffPhantomStep(dt);   // 幻影 BOSS
    ffEliteStep(dt);     // 從時間裂縫叫菁英體
    F.hissT = (F.hissT ?? 6) - dt;
    if (F.hissT <= 0) { const [lo, hi] = FINAL_FIGHT.hissEvery; F.hissT = lo + Math.random() * Math.max(0, hi - lo); ffSfx('snakeHiss', .8, '', 'FINAL_BOSS'); }   // 偶爾叫一聲
    if (F.rw) { /* 倒帶預告中：不出招 */ } else F.atkT -= dt;
    if (F.atkT <= 0) { ffAttack(); const [lo, hi] = FINAL_FIGHT.attackEvery; F.atkT = lo + Math.random() * Math.max(0, hi - lo); }
  } else if (F.phase === 'dying') {   // 打倒：變暗、閉眼、下沉、只有核心破掉（js/final-collapse.js），演完開始崩塌
    if (typeof finalCollapseDyingStep !== 'function') { F.deathT += dt; if (F.deathT >= FINAL_FIGHT.death) { F.phase = 'dead'; ffDeathBurst(); } }
    else if (finalCollapseDyingStep(dt)) finalCollapseStart();
  } else if (F.phase === 'collapse' && typeof finalCollapseStep === 'function') finalCollapseStep(dt);   // 大廳崩塌、倒數搭捷運（js/final-collapse.js）
  if (typeof finalCollapseFxStep === 'function') finalCollapseFxStep(dt);
  ffVinesStep(dt); ffRwOutStep(dt);
  if (!G.ratKing && typeof updateRkThrows === 'function') { updateRkThrows(dt); if (typeof rkMuteHitFx === 'function') rkMuteHitFx(); }   // 被幻影老鼠王揍飛的人（js/rat-king.js）
  ffShotsStep(dt); ffFallsStep(dt); ffVenomStep(dt); ffSlowStep(dt);
  if (typeof finalOresStep === 'function') finalOresStep(dt);   // 落石大叫的落石、特殊礦（js/final-ores.js）
  if (F.sigils) { for (const s of F.sigils) s.t += dt; F.sigils = F.sigils.filter(s => s.t < s.life); }   // 召喚魔法陣
  if (F.cracked && F.phase === 'fight') ffAscentStep(dt);
  ffCliffStep();
  ffBossMoveStep(dt);   // 蛇王平時慢慢飄、跟著水位往下移，退水時回高台
  F.rubble = F.rubble.filter(r => (r.life -= dt) > 0);
}

// ---- 招式 ----
// 這個人在不在蛇王的攻擊範圍內（range 格以內，從蛇王影子的位置算）
function ffInRange(a) {
  const F = G.finalFight, c = F && F.pos; if (!c) return true;
  return Math.hypot(a.x - c.x, a.y - c.y) <= (FINAL_FIGHT.range || 999) * CELL;
}
function ffTargets() {
  const list = [];
  if (G.player && G.player.hp > 0 && ffInRange(G.player)) list.push(G.player, G.player);   // 溫特被瞄準的機會比較大
  for (const t of G.towers || []) if (t.hp > 0 && ffInRange(t)) list.push(t);
  return list;   // 範圍內都沒人：蛇王這次不出招、不叫幻影和菁英
}
function ffAttack() {
  const tg = ffTargets(); if (!tg.length) return;
  const who = tg[Math.floor(Math.random() * tg.length)], F = G.finalFight;
  if (FINAL_FIGHT.rockfall && Math.random() < FINAL_FIGHT.rockfall.chance && typeof foRockRoar === 'function') { foRockRoar(who); return; }   // 大叫震下落石、異質礦、補給、特殊礦（js/final-ores.js）
  if (Math.random() < FINAL_FIGHT.slow.chance) { ffSlowRoar(who); return; }   // 時間泥沼：地上浮現時鐘魔法陣，站在裡面時間變慢
  if (Math.random() < FINAL_FIGHT.venom.chance) { ffVenomRoar(who); return; }   // 大叫後地上冒出毒液池
  // 其他時候：紫晶彈幕（蛇尾砸地 2026-12-07 拔掉了）
  const c = ffCorePoint(), ang = Math.atan2(who.y - c.y, who.x - c.x);
  F.warns.push({ ang, t: 0, warn: FINAL_FIGHT.volley.warn });
  if (typeof finalBossThreat === 'function') finalBossThreat('dark', FINAL_FIGHT.volley.warn + .2);   // 紫晶彈幕：深色蛇張嘴
}
function ffCorePoint() { const b = ffBodyCenter(); return { x: b.x, y: b.y + 20 }; }
function ffShotsStep(dt) {
  const F = G.finalFight, V = FINAL_FIGHT.volley;
  for (const w of F.warns) {
    w.t += dt;
    if (w.t >= w.warn && !w.fired) {
      w.fired = true;
      const c = ffCorePoint(), n = Math.max(1, Math.round(V.count));
      for (let i = 0; i < n; i++) {
        const a = w.ang + (n === 1 ? 0 : (i / (n - 1) - .5) * V.spread);
        F.shots.push({ x: c.x, y: c.y, vx: Math.cos(a) * V.speed, vy: Math.sin(a) * V.speed, life: V.life, rot: a, art: FF_VOLLEY_ART[Math.floor(Math.random() * FF_VOLLEY_ART.length)] });
      }
      if (typeof sfxAt === 'function') sfxAt('corrosionImpact', c.x, c.y, .45, 'ff-volley');
    }
  }
  F.warns = F.warns.filter(w => !w.fired);
  const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(V.damage, true) : V.damage;
  for (const s of F.shots) {
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const p = G.player;
    if (p && p.hp > 0 && Math.hypot(p.x - s.x, p.y - 20 - s.y) <= V.r + 10) { ffHitPlayer(p, dmg, '紫晶彈幕'); s.life = 0; continue; }
    for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - s.x, t.y - 16 - s.y) <= V.r + 10) { ffHitSentry(t, dmg); s.life = 0; break; }
  }
  F.shots = F.shots.filter(s => s.life > 0);
}
// ---- 召喚時地上的時間魔法陣 ----
const FF_SIGIL_IMG = 'images/森林/forest_time_circle.png';
let ffSigilTinted = null;   // 染成紫色的魔法陣（第一次用到時做一張）
function ffSigilArt() {
  if (ffSigilTinted) return ffSigilTinted;
  const im = ffPhImg(FF_SIGIL_IMG); if (!im || !im.complete || !im.naturalWidth) return null;
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = '#b98bff'; g.fillRect(0, 0, cv.width, cv.height);   // 只染有圖的地方
  ffSigilTinted = cv; return cv;
}
function ffSigil(x, y) {
  const F = G.finalFight; if (!F) return;
  ffSigilArt();   // 先載入圖
  (F.sigils || (F.sigils = [])).push({ x, y, t: 0, life: FINAL_FIGHT.sigil.time, rot: 0 });
}
function ffDrawSigils(ctx) {
  const F = G.finalFight, S = FINAL_FIGHT.sigil, art = ffSigilArt(); if (!art) return;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  for (const s of F.sigils) {
    const k = s.t / s.life;
    const a = S.alpha * Math.min(1, s.t / .25) * Math.min(1, (s.life - s.t) / .6);   // 0.25 秒浮現、最後 0.6 秒淡掉
    const grow = .6 + .4 * ffEase(Math.min(1, s.t / .35)), w = S.size * grow;   // 一出現從小撐開
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, S.flat); ctx.rotate(s.rot - s.t * S.spin * Math.PI * 2);   // spin 不是 0 時倒著轉（時間倒流）
    ctx.globalAlpha = a; ctx.drawImage(art, -w / 2, -w / 2, w, w);
    const gl = (S.glow ?? 1) * (.75 + .25 * Math.sin(k * Math.PI));   // 發光：疊兩層「加亮」，外面那層帶紫色光暈
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = '#c27bff'; ctx.shadowBlur = 24 * gl; ctx.globalAlpha = Math.min(1, a * .7 * gl); ctx.drawImage(art, -w / 2, -w / 2, w, w);
    ctx.shadowBlur = 0; ctx.globalAlpha = Math.min(1, a * .5 * gl); ctx.drawImage(art, -w / 2, -w / 2, w, w);
    ctx.restore();
  }
  ctx.restore();
}
// ---- 毒液池：蛇王大叫 → 幾秒後目標腳下和附近冒出大灘毒液，站在裡面會一直扣血（溫特、隊員、怪物都會被毒到） ----
const FF_VENOM_SQUASH = .55;   // 貼地的橢圓：上下半徑＝橫向半徑 × 這個數
const ffVenomDist = (v, x, y) => Math.hypot(x - v.x, (y - v.y) / FF_VENOM_SQUASH);   // 換算成「橫向像素」的距離，跟 v.r 比
function ffVenomRoar(who) {
  const F = G.finalFight, V = FINAL_FIGHT.venom, c = ffBodyCenter();
  const b = F.boss || ffBodyCenter();
  F.venomRoar = { t: 0, x: b.x, y: b.y };   // 毒液冒在蛇王附近 spread 格內的隨機位置（2026-12-07 改：不再對準目標腳下）
  if (typeof finalBossThreat === 'function') finalBossThreat('both', V.roar + .2);   // 兩條蛇一起張嘴大叫
  ffSfx('snakeRoar', .85, 'ff-venom-roar', 'FINAL_BOSS');
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 360, life: .8, life0: .8, color: '#c27bff' });
  if (typeof addShake === 'function') addShake(7);
}
// 這一點能不能冒毒液：要在地圖裡、不是牆、不在淹水的水裡
function ffVenomSpotOk(x, y) {
  const [c, r] = cellAt(x, y);
  if (!inGrid(c, r) || isWall(c, r)) return false;
  if (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(x, y)) return false;
  return true;
}
function ffVenomSpawn(x0, y0) {
  const F = G.finalFight, V = FINAL_FIGHT.venom, n = Math.max(1, Math.round(V.count)), list = F.venoms || (F.venoms = []);
  const R = V.r, placed = [];
  for (let i = 0; i < n; i++) {
    // 每一灘都在蛇王附近 spread 格內隨便找個地方，盡量不要跟前面的疊太多
    let x = x0, y = y0, ok = false;
    for (let k = 0; k < 40 && !ok; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * V.spread * CELL;   // sqrt：整個圓裡平均分布，不會都擠在中間
      x = x0 + Math.cos(a) * d; y = y0 + Math.sin(a) * d;
      ok = ffVenomSpotOk(x, y) && placed.every(p => Math.hypot(p.x - x, (p.y - y) / FF_VENOM_SQUASH) > R * 1.1);
    }
    if (!ok) continue;
    placed.push({ x, y });
    // 邊緣不規則：繞一圈 14 個點，每點半徑不一樣（看起來才像潑出來的一灘）
    const edge = []; for (let k = 0; k < 14; k++) edge.push(.82 + Math.random() * .3);
    const blobs = []; for (let k = 0; k < 3; k++) { const a = Math.random() * Math.PI * 2, d = R * (.7 + Math.random() * .4); blobs.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d * FF_VENOM_SQUASH, rr: R * (.18 + Math.random() * .14) }); }
    list.push({ x, y, r: R, t: 0, grow: V.grow, life: V.life, edge, blobs, bub: [], bubT: 0, seed: Math.random() * 10 });
    if (typeof sfxAt === 'function') sfxAt('corrosionImpact', x, y, .5, 'ff-venom' + i);
    if (typeof pushCorrosionMist === 'function') for (let k = 0; k < 4; k++) pushCorrosionMist(x + (Math.random() * 2 - 1) * R * .5, y + (Math.random() * 2 - 1) * R * .25, (Math.random() * 2 - 1) * 12, -10 - Math.random() * 10);
  }
}
// 站在哪一灘「已經冒好」的毒液裡（給隊員找路避開用：js/ground-menu.js 的 acidHazardAt）
function ffVenomAt(x, y, pad = 0) {
  const F = G && G.finalFight; if (!F || !F.venoms) return false;
  for (const v of F.venoms) if (v.t >= v.grow * .5 && v.t < v.grow + v.life && ffVenomDist(v, x, y) < v.r + pad) return true;
  return false;
}
function ffVenomStep(dt) {
  const F = G.finalFight, V = FINAL_FIGHT.venom;
  if (F.venomRoar) { F.venomRoar.t += dt; if (F.venomRoar.t >= V.roar) { const r = F.venomRoar; F.venomRoar = null; ffVenomSpawn(r.x, r.y); } }
  const list = F.venoms; if (!list || !list.length) return;
  for (const v of list) {
    const vdt = dt * timeScaleAt(v.x, v.y);   // 在時間泥沼裡：毒液冒出來、留著的時間也變慢
    v.t += vdt;
    v.bubT -= vdt;   // 冒泡泡
    if (v.bubT <= 0 && v.t < v.grow + v.life - .5) { v.bubT = .08 + Math.random() * .12; const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * v.r * .8; v.bub.push({ x: v.x + Math.cos(a) * d, y: v.y + Math.sin(a) * d * FF_VENOM_SQUASH, t: 0, life: .5 + Math.random() * .5, s: 2 + Math.random() * 3 }); }
    for (const b of v.bub) b.t += dt;
    v.bub = v.bub.filter(b => b.t < b.life);
  }
  F.venoms = list.filter(v => v.t < v.grow + v.life);
  // 誰站在毒液裡（只算已經冒好的；同時踩好幾灘也只算一次）
  const inside = o => F.venoms.some(v => v.t >= v.grow && ffVenomDist(v, o.x, o.y) <= v.r && (typeof fieldHits !== 'function' || fieldHits(0, o)));
  const tick = o => {   // 回傳這一刻要不要扣血：剛踩進去馬上扣第一次，之後每 tick 秒扣一次
    if (!inside(o)) { o.ffVenomT = 0; return false; }
    o.ffVenomT = (o.ffVenomT || 0) - dt;
    if (o.ffVenomT > 0) return false;
    o.ffVenomT = V.tick; return true;
  };
  const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(V.damage, true) : V.damage;
  const p = G.player;
  if (p && p.hp > 0 && !p.swimRing && tick(p)) ffHitPlayer(p, dmg * (typeof equipAcidMul === 'function' ? equipAcidMul() : 1), '毒液池', true);   // 防毒面具會減傷
  for (const t of G.towers || []) if (t.hp > 0 && !t.berserk && !t.eatenBy && !t.vineCap && tick(t)) ffHitSentry(t, dmg * (typeof squadAcidMul === 'function' ? squadAcidMul(t) : 1), true);   // 隊員戴防毒面具也減傷
  for (const e of G.enemies || []) {   // 怪物自己人也會被毒到（蛇王本人、會飛的、幻影不會）
    if (e.dead || e.finalBoss || e.flying || e.hp <= 0 || !tick(e)) continue;
    e.hp -= V.mobDamage; e.hitT = Math.max(e.hitT || 0, .16); e.hitColor = '#b060ff';
    if (typeof flashDmg === 'function') flashDmg('-' + Math.round(V.mobDamage), e.x, e.y - 26, '#c58aff');
  }
}
// 一灘毒液的不規則邊緣路徑（k＝大小 0～1）
function ffVenomPath(ctx, v, k, now) {
  const n = v.edge.length;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i % n) / n * Math.PI * 2, w = v.edge[i % n] + Math.sin(now * 2 + i * 1.7 + v.seed) * .025;
    const x = v.x + Math.cos(a) * v.r * w * k, y = v.y + Math.sin(a) * v.r * w * k * FF_VENOM_SQUASH;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function ffDrawVenoms(ctx) {
  const F = G.finalFight, now = performance.now() / 1000;
  ctx.save();
  for (const v of F.venoms) {
    const grow = Math.min(1, v.t / v.grow), left = v.grow + v.life - v.t;
    const a = Math.min(1, left / .8);   // 最後 0.8 秒淡掉
    const k = .25 + .75 * ffEase(grow);
    if (grow < 1) {   // 冒出來的預告：外圈虛線先畫好完整大小，提醒快跑
      ctx.globalAlpha = .5 + .4 * Math.sin(now * 14); ctx.strokeStyle = '#e0a8ff'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(v.x, v.y, v.r, v.r * FF_VENOM_SQUASH, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    // 毒液本體：深紫底，靠邊緣亮紫（漸層在壓扁的座標裡做，才會是貼地的橢圓）
    ctx.globalAlpha = a * (.55 + .4 * grow);
    ctx.save(); ctx.translate(v.x, v.y); ctx.scale(1, FF_VENOM_SQUASH); ctx.translate(-v.x, -v.y);
    const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r * k);
    g.addColorStop(0, 'rgba(58,16,104,.88)'); g.addColorStop(.7, 'rgba(110,36,180,.88)'); g.addColorStop(1, 'rgba(206,120,255,.95)');
    ctx.restore();
    ctx.fillStyle = g;
    ffVenomPath(ctx, v, k, now); ctx.fill();
    for (const b of v.blobs) { ctx.beginPath(); ctx.ellipse(v.x + b.dx * k, v.y + b.dy * k, b.rr * k, b.rr * k * FF_VENOM_SQUASH, 0, 0, Math.PI * 2); ctx.fill(); }
    // 亮紫色外圈（脈動）
    const pulse = .5 + .5 * Math.sin(now * 5 + v.seed);
    ctx.globalAlpha = a * (.6 + .3 * pulse); ctx.strokeStyle = '#d58cff'; ctx.lineWidth = 3; ctx.shadowColor = '#b04dff'; ctx.shadowBlur = 10 + 6 * pulse;
    ffVenomPath(ctx, v, k, now); ctx.stroke(); ctx.shadowBlur = 0;
    // 泡泡
    for (const b of v.bub) {
      const q = b.t / b.life, s = b.s * (.4 + q);
      ctx.globalAlpha = a * (1 - q) * .9; ctx.strokeStyle = '#efd2ff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(b.x, b.y - q * 4, s, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}
// ---- 時間泥沼：蛇王叫一聲 → 目標腳下和附近浮現時鐘魔法陣，站在裡面的人時間變慢 ----
// 變慢的範圍：溫特（走路、衝刺、開槍）、隊員（走路、攻擊）、怪物（走路、攻擊；設定 mobs）、
// 一般特效和子彈（火花、碎屑、灰塵……飛進泥沼就慢下來）、蛇王的落石、幻影的落石和珍珠、毒液池
// 別的程式要問「這一點的時間是幾倍速」就呼叫 timeScaleAt(x, y, mob, ally)：沒有泥沼＝1；mob＝怪物、ally＝溫特或隊員（寂靜礦凍結圈只停我方）
function timeScaleAt(x, y, mob, ally) {
  if (ally && typeof foFrozenAt === 'function' && foFrozenAt(x, y)) return 0;   // 紫色寂靜礦的時間凍結圈：我方（溫特、隊員；呼叫時 ally＝true）完全停住，怪物照常動（js/final-ores.js）
  const F = G && G.finalFight, rw = F && F.rw && F.rw.slowK != null ? F.rw.slowK : 1;   // 時間倒帶發動前：全場（溫特、隊員、怪物、特效）慢慢變慢
  const list = F && F.slows; if (!list || !list.length) return rw;
  const S = FINAL_FIGHT.slow; if (mob && !S.mobs) return rw;
  let k = rw;
  for (const v of list) {
    if (v.t < v.grow) continue;   // 還在浮現：還沒開始變慢／變快
    if (ffVenomDist(v, x, y) > v.r) continue;
    const fade = Math.min(1, (v.t - v.grow) / .3, (v.grow + v.life - v.t) / .5);   // 剛出現、快消失時慢慢過渡，不會突然一頓
    k *= 1 + ((v.fast ? S.fastScale : S.scale) - 1) * Math.max(0, fade);   // 藍色＝變慢、紫色＝變快；同時踩到好幾圈就相乘
  }
  return k;
}
// 時間泥沼的圖：中間一個羅馬數字時鐘（向量圖，原檔在 素材/向量圖/齒輪/，遊戲用的複製在 images/Attack effects/time-gears/）
// 素材是黑色的，地板很暗看不到，所以畫之前先上色：慢速泥沼是藍色、快速泥沼是紫色（FF_TIME_PAL）
const FF_TIME_DIR = 'images/Attack effects/time-gears/';
const FF_TIME_ART = {
  face: 'clock05_拆件1_錶面.svg', hour: 'clock05_拆件2_時針.svg', minute: 'clock05_拆件3_分針.svg', hub: 'clock05_拆件4_中心軸.svg',
};
// 兩種泥沼的顏色：line＝時鐘的線、gear＝齒輪（RGB）、glow＝發光、ring＝外圈和漣漪、base＝地上的光（中間→外圈）、under＝錶面底下墊的顏色、motes＝往上飄的碎片、roar＝蛇王叫時縮進去的光圈
const FF_TIME_PAL = {
  slow: { line: [205, 245, 255], gear: [120, 205, 245], glow: '#7fe0ff', ring: '#bff4ff', base: ['rgba(40,90,140,.25)', 'rgba(70,170,230,.35)', 'rgba(170,240,255,.6)'], under: 'rgba(12,30,52,.85)', motes: ['#bff4ff', '#7fd6ff'], roar: '#9fe8ff' },
  fast: { line: [242, 226, 255], gear: [186, 140, 255], glow: '#c27bff', ring: '#e8cdff', base: ['rgba(80,30,130,.25)', 'rgba(150,70,230,.35)', 'rgba(228,186,255,.6)'], under: 'rgba(34,12,58,.85)', motes: ['#ecd4ff', '#b98bff'], roar: '#d6a8ff' },
};
const ffTimeImgs = {}, ffTimeTinted = {};
function ffTimeImg(f) { if (!ffTimeImgs[f]) { const im = new Image(); im.src = FF_TIME_DIR + f; ffTimeImgs[f] = im; } else if (!ffTimeImgs[f].naturalWidth && typeof AssetGate !== 'undefined') AssetGate.need(ffTimeImgs[f]); return ffTimeImgs[f]; }
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => [FF_TIME_ART.face, FF_TIME_ART.hour, FF_TIME_ART.minute, FF_TIME_ART.hub].forEach(ffTimeImg), 'late');   // 先載好（排在背景隊伍最後面，js/asset-gate.js）
// 上好色的圖（第一次要用時才做，做好就存起來）；col＝黑色部分要變的顏色
function ffTimeTint(f, col) {
  const key = f + col.join(',');
  if (ffTimeTinted[key]) return ffTimeTinted[key];
  const im = ffTimeImg(f); if (!im.complete || !im.naturalWidth) return null;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, n, n);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${col.join(',')})`; x.fillRect(0, 0, n, n);   // 有畫到的地方整片換成這個顏色
  return (ffTimeTinted[key] = c);
}
const FF_SLOW_CLOCK = .82;   // 時鐘半徑（泥沼半徑的幾成；大一點才看得清楚）
function ffSlowRoar(who) {
  const F = G.finalFight, S = FINAL_FIGHT.slow, c = ffBodyCenter();
  F.slowRoar = { t: 0, x: who.x, y: who.y, fast: Math.random() < S.fast };   // 記住叫的當下目標站在哪；fast＝這次是紫色快速泥沼
  if (typeof finalBossThreat === 'function') finalBossThreat('dark', S.roar + .2);   // 深色蛇張嘴
  ffSfx('snakeHiss', .9, 'ff-slow-roar', 'FINAL_BOSS');
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 360, r2: 20, life: .8, life0: .8, color: FF_TIME_PAL[F.slowRoar.fast ? 'fast' : 'slow'].roar });   // 往內縮的光圈（藍＝變慢、紫＝變快）
}
function ffSlowSpawn(x0, y0, fast) {
  const F = G.finalFight, S = FINAL_FIGHT.slow, n = Math.max(1, Math.round(S.count)), list = F.slows || (F.slows = []);
  const R = S.r, placed = [];
  for (let i = 0; i < n; i++) {
    let x = x0, y = y0;
    if (i > 0) {   // 其他幾圈：散在附近，盡量不要跟前面的疊太多
      let ok = false;
      for (let k = 0; k < 24 && !ok; k++) {
        const a = Math.random() * Math.PI * 2, d = (.9 + Math.random() * .8) * R + Math.random() * Math.max(0, S.spread * CELL - R);
        x = x0 + Math.cos(a) * d; y = y0 + Math.sin(a) * d * .7;
        ok = ffVenomSpotOk(x, y) && placed.every(p => Math.hypot(p.x - x, (p.y - y) / FF_VENOM_SQUASH) > R * 1.2);
      }
      if (!ok) continue;
    } else if (!ffVenomSpotOk(x, y)) continue;
    if (!placed.length && typeof sfxAt === 'function') sfxAt('timeSwamp', x, y, 1, 'ff-swamp', 'FINAL_BOSS');   // 泥沼出現的聲音（一次出好幾圈也只播一聲）
    placed.push({ x, y });
    list.push({ x, y, r: R, t: 0, grow: S.grow, life: S.life, seed: Math.random() * 10, rot: Math.random() * Math.PI * 2, moteT: 0, fast: !!fast });
  }
}
function ffSlowStep(dt) {
  const F = G.finalFight, S = FINAL_FIGHT.slow;
  if (F.slowRoar) { F.slowRoar.t += dt; if (F.slowRoar.t >= S.roar) { const r = F.slowRoar; F.slowRoar = null; ffSlowSpawn(r.x, r.y, r.fast); } }
  const list = F.slows; if (!list || !list.length) return;
  for (const v of list) {
    v.t += dt;
    // 泥沼裡慢慢往上飄的時鐘碎片（一般特效：飄在泥沼裡本身就會被放慢）
    v.moteT -= dt;
    if (v.moteT <= 0 && v.t < v.grow + v.life - .5) {
      v.moteT = .07 + Math.random() * .08;
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * v.r * .9;
      G.effects.push({ particle: true, x: v.x + Math.cos(a) * d, y: v.y + Math.sin(a) * d * FF_VENOM_SQUASH, vx: (Math.random() * 2 - 1) * 10, vy: -(25 + Math.random() * 35), r: 1.2 + Math.random() * 1.8, life: 1.2, life0: 1.2, color: FF_TIME_PAL[v.fast ? 'fast' : 'slow'].motes[Math.random() < .5 ? 0 : 1] });
    }
  }
  F.slows = list.filter(v => v.t < v.grow + v.life);
  // 誰站在泥沼裡；溫特在裡面時身後留殘影（借用衝刺的殘影）；滴答聲在下面「時間泥沼的滴答聲」那段
  const now = performance.now() / 1000;
  const enter = (o, mob) => {
    const inside = Math.abs(timeScaleAt(o.x, o.y, mob) - 1) > .01;   // 在藍色或紫色泥沼裡
    o.ffSlowIn = inside; return inside;
  };
  const p = G.player;
  if (p && p.hp > 0 && enter(p, false)) {
    const tr = p.dashTrail || (p.dashTrail = []);
    if (!tr.length || now - tr[tr.length - 1].t >= S.trail) tr.push({ x: p.x, y: p.y, t: now });
  }
  for (const t of G.towers || []) if (t.hp > 0) enter(t, false);
}
// 時間泥沼的畫面：地上一圈藍白色的時鐘魔法陣（外圈刻度、羅馬數字般的短線、兩根指針慢慢轉、中間淡淡的漣漪）
function ffDrawSlows(ctx) {
  const F = G.finalFight, now = performance.now() / 1000, sq = FF_VENOM_SQUASH;
  ctx.save();
  for (const v of F.slows) {
    const grow = Math.min(1, v.t / v.grow), left = v.grow + v.life - v.t;
    const a = Math.min(1, left / .6), k = .3 + .7 * ffEase(grow), R = v.r * k, Pl = FF_TIME_PAL[v.fast ? 'fast' : 'slow'];
    ctx.save(); ctx.translate(v.x, v.y); ctx.scale(1, sq);   // 壓扁成貼在地上的橢圓
    // 底：淡藍色的光（越往外越亮）
    ctx.globalAlpha = a * (.25 + .35 * grow);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, Pl.base[0]); g.addColorStop(.75, Pl.base[1]); g.addColorStop(1, Pl.base[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    // 中間往外擴散的慢速漣漪
    ctx.strokeStyle = Pl.ring; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const q = ((now * .25 + i / 3 + v.seed) % 1); ctx.globalAlpha = a * grow * (1 - q) * .45; ctx.beginPath(); ctx.arc(0, 0, R * q, 0, Math.PI * 2); ctx.stroke(); }
    // 外圈：雙線＋發光
    ctx.globalAlpha = a * (.5 + .4 * grow); ctx.shadowColor = Pl.glow; ctx.shadowBlur = 12;
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * .86, 0, Math.PI * 2); ctx.stroke();
    // 時鐘（素材圖；還沒載好就先不畫）。慢速：指針剛浮現時轉很快，慢慢降到慢速＝時間被拉慢；快速：越轉越快
    const C = Pl, rush = v.fast ? 2 + 3 * grow : 1 + 4 * (1 - grow), cr = R * FF_SLOW_CLOCK, dirH = v.fast ? 1 : -1;   // dirH：指針往前轉（快）或倒轉（慢）
    ctx.shadowColor = Pl.glow; ctx.shadowBlur = 10;
    const face = ffTimeTint(FF_TIME_ART.face, C.line);
    if (face) {
      ctx.globalAlpha = a * grow * .75; ctx.shadowBlur = 0; ctx.fillStyle = Pl.under;   // 錶面底下墊深色，數字才看得清楚
      ctx.beginPath(); ctx.arc(0, 0, cr * .97, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 12; ctx.globalAlpha = a * grow; ctx.drawImage(face, -cr, -cr, cr * 2, cr * 2);
      // 指針：素材圖的中心＝錶面中心，轉的時候繞中心轉；分針一直慢慢倒轉、時針更慢
      const hm = v.rot + dirH * (now - v.seed) * .5 * rush, hh = v.rot * .3 + dirH * (now - v.seed) * .06 * rush;
      for (const [f, an] of [[FF_TIME_ART.hour, hh], [FF_TIME_ART.minute, hm], [FF_TIME_ART.hub, 0]]) {
        const img = ffTimeTint(f, C.line); if (!img) continue;
        ctx.save(); ctx.rotate(an); ctx.drawImage(img, -cr, -cr, cr * 2, cr * 2); ctx.restore();
      }
    }
    // 浮現中：外面先畫一圈閃爍的虛線，提醒快離開
    if (grow < 1) { ctx.shadowBlur = 0; ctx.globalAlpha = .5 + .4 * Math.sin(now * 14); ctx.setLineDash([10, 7]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, v.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  ctx.restore();
}
// ---- 時間泥沼的滴答聲：溫特站在泥沼裡時一直循環（藍色＝慢滴答、紫色＝快滴答），走出來就淡掉 ----
// 慢的預設跟快的用同一個音檔（快速滴答），播放速度放慢成 tickSlowRate 倍；音效編輯器可以把 timeTickSlow 換成別的音檔
(() => {
  if (typeof document === 'undefined') return;
  let unlocked = false, audio = null, audioKey = '';
  ['pointerdown', 'keydown'].forEach(n => window.addEventListener(n, () => { unlocked = true; }, true));
  const fileOf = name => { const it = typeof SFX !== 'undefined' && SFX.list().find(x => x.name === name); return it && typeof it.file === 'string' ? it.file : null; };
  setInterval(() => {
    if (!unlocked || typeof SFX === 'undefined') return;
    const p = typeof G !== 'undefined' && G && G.player, S = FINAL_FIGHT.slow;
    const live = !!(p && G.running && !G.over && p.hp > 0 && G.finalFight && G.finalFight.slows && G.finalFight.slows.length);
    const k = live ? timeScaleAt(p.x, p.y) : 1;
    const kind = k < .99 ? 'timeTickSlow' : k > 1.01 ? 'timeTickFast' : '';   // 站在哪一種泥沼裡（都沒有＝不播）
    const name = kind || (audioKey ? audioKey.split('|')[0] : ''), file = name && fileOf(name);
    const want = kind && file && SFX.enabled ? Math.min(1, SFX.volume * (SFX.gainOf(kind) ?? 1)) : 0;
    const key = name + '|' + file;
    if (kind && file && (!audio || audioKey !== key)) {   // 換了一種泥沼：換音檔／速度
      if (audio) audio.pause();
      audio = new Audio('Sound effects/' + file); audio.loop = true; audio.volume = 0; audioKey = key;
      audio.preservesPitch = false;   // 放慢時聲音也跟著變低，像時間被拉長
      audio.playbackRate = kind === 'timeTickSlow' ? S.tickSlowRate : 1;
    }
    if (!audio) return;
    const step = .1 / Math.max(.05, S.tickFade);
    audio.volume = Math.max(0, Math.min(1, audio.volume + Math.max(-step, Math.min(step, want - audio.volume))));
    if (want > 0 && audio.paused) audio.play().catch(() => {});
    else if (want <= 0 && audio.volume <= 0 && !audio.paused) { audio.pause(); audio.currentTime = 0; }
  }, 100);
})();
// ---- 時間倒帶倒著播的那 1～2 秒：循環播慢滴答（timeRewindTick），播完就淡掉 ----
(() => {
  if (typeof document === 'undefined') return;
  let unlocked = false, audio = null, audioFile = '';
  ['pointerdown', 'keydown'].forEach(n => window.addEventListener(n, () => { unlocked = true; }, true));
  setInterval(() => {
    if (!unlocked || typeof SFX === 'undefined') return;
    const F = typeof G !== 'undefined' && G && G.finalFight;
    const it = SFX.list().find(x => x.name === 'timeRewindTick'), file = it && typeof it.file === 'string' ? it.file : '';
    const on = !!(F && F.rw && F.rw.phase === 'play' && file && SFX.enabled);
    const want = on ? Math.min(1, SFX.volume * (SFX.gainOf('timeRewindTick') ?? 1)) : 0;
    if (on && (!audio || audioFile !== file)) {
      if (audio) audio.pause();
      audio = new Audio('Sound effects/' + file); audio.loop = true; audio.volume = 0; audioFile = file;
    }
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, audio.volume + Math.max(-.5, Math.min(.5, want - audio.volume))));   // 0.2 秒內淡入淡出
    if (want > 0 && audio.paused) audio.play().catch(() => {});
    else if (want <= 0 && audio.volume <= 0 && !audio.paused) { audio.pause(); audio.currentTime = 0; }
  }, 100);
})();
function ffHitPlayer(p, dmg, how, soft) {
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(p)) return;
  const d = Math.round(typeof equipPlayerDamage === 'function' ? equipPlayerDamage(dmg) : dmg);
  p.hp = Math.max(0, p.hp - d); p.hitT = .35; p.underAttackT = 5; G.damageVignetteT = .35;
  if (typeof flashDmg === 'function') flashDmg('-' + d, p.x, p.y - 46, '#ff6b6b');
  if (!soft && typeof addShake === 'function') addShake(3);
  if (typeof playPlayerHit === 'function') { if (soft) playPlayerHit(.55); else playPlayerHit(1, true); }   // soft＝毒液這種持續扣血：小聲、不震
  if (p.hp <= 0 && !G.over) { if (typeof flash === 'function') flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被' + FINAL_FIGHT.name + '的' + how + '打中'); }
}
function ffHitSentry(t, dmg, soft) {
  if (!soft && typeof parryMiss === 'function' && parryMiss(t, false)) return;   // 毒液池（soft）不能格擋
  if (typeof hurtGraceBlocked === 'function' && hurtGraceBlocked(t)) return;
  const d = dmg * (1 - (typeof sentryDefense === 'function' ? sentryDefense(t) : 0));
  t.hp = Math.max(0, t.hp - d); t.hitT = Math.max(t.hitT || 0, .2);
  if (typeof flash === 'function') flash('-' + Math.round(d), t.x, t.y - 30, '#ff8f8f');
  if (t.hp <= 0) { t.target = null; if (typeof sentryStatus === 'function') sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被' + FINAL_FIGHT.name + '打中'); }
}

// ---- 地板裂開 ----
function ffStartCrack() {
  const F = G.finalFight; F.phase = 'crack'; F.t = 0; F.foRocks = []; F.foRoar = null; F.warns = []; F.shots = []; F.rw = null; F.gray = 0; F.clock = 0; F.rwHist = []; F.rwTime = 0; F.phantoms = []; F.pearls = []; F.roots = []; F.hats = []; F.circles = []; F.dustz = []; F.fists = []; F.lobs = []; F.venoms = []; F.venomRoar = null; F.slows = []; F.slowRoar = null;
  F.from = { ...F.pos }; const [c, r] = FINAL_FIGHT.platform; const [x, y] = center(c, r); F.to = { x, y };
  const L = ffCrackLayers();
  const focus = L.upper ? { x: L.upper.x + L.upper.w / 2, y: L.upper.y + L.upper.h * FINAL_FIGHT.crack.line - 60 } : ffBodyCenter();
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus, tick: ffCrackTick, done: () => F.phase !== 'crack', holdAfter: .4, maxTime: 14, zoom: .8, bars: 0 });
  if (!ok) { F.crackK = 1; F.sinkK = 1; ffFinishCrack(); }
}
const ffCrackLen = () => { const C = FINAL_FIGHT.crack; return C.build + C.sink + C.rise + C.settle; };
function ffCrackTick(dt) {
  const F = G.finalFight; if (!F) return;
  F.t += dt;
  const C = FINAL_FIGHT.crack, Q = FINAL_FIGHT.quake, t = F.t, b1 = C.build, b2 = b1 + C.sink, b3 = b2 + C.rise, b4 = b3 + C.settle;
  const L = ffCrackLayers();
  const tDrop = b1 + C.sink * ffSinkMain();   // 地板突然往下掉的那一刻
  // 平常的震動：裂開前小搖晃 → 裂開後地板小震 → 掉下去時大一點 → 落地後慢慢停
  const shake = t < b1 ? Q.shake * (.2 + .15 * t / b1) : t < tDrop ? Q.shake * .45 : t < b2 ? Q.shake * .7 : Q.shake * Math.max(.1, .5 * (1 - (t - b2) / (b4 - b2)));
  if (typeof addShake === 'function') addShake(shake);
  if (t < b1) F.crackK = 0;   // 還沒裂：只有搖晃
  else { F.crackK = 1; F.sinkK = ffSinkDrop(Math.min(1, (t - b1) / C.sink)); }
  // 裂痕瞬間出現：劇烈晃一下、沿著裂縫噴塵煙和碎石、天花板掉一陣石頭
  if (t >= b1 && !F.sinkStart) {
    F.sinkStart = true; ffSinkGrab(L);
    if (typeof addShake === 'function') addShake(FF_BIG_SHAKE);
    if (typeof sfxAt === 'function' && F.pos) sfxAt('bigBoom', F.pos.x, F.pos.y, 1, 'ff-crack', 'FINAL_BOSS');
    ffSfx('snakeRoar', 1, 'ff-crack-roar', 'FINAL_BOSS');   // 蛇王吼（有回音）
    ffSfx('floorCrack', 1);   // 地板裂開的聲音
    ffSfx('pillarRockFall', .9, 'ff-crack-rockfall'); ffSfx('pillarRockBreak', 1, 'ff-crack-rockbreak');   // 再加石塊掉落＋石頭碎裂（跟大廳崩塌的柱子同一組聲音）
    ffCrackDustWall(L, 2); ffCrackDustWall(L, 2);
    for (let i = 0; i < 6; i++) ffDropRock(Math.random() < .5);
  }
  // 下沉中地板抖動（掉到底就停）
  const sinking = t >= b1 && F.sinkK < 1, J = (C.jitter || 0) * (sinking ? 1 : 0);
  F.jx = (Math.random() * 2 - 1) * J; F.jy = (Math.random() * 2 - 1) * J * .6;
  if (t >= b1) ffSinkActorsStep(dt, t - b1);
  // 掉到底：劇烈晃一下、整片揚起塵煙
  if (t >= b1 && F.sinkK >= 1 && !F.sinkBoom) { F.sinkBoom = true; if (typeof sfxAt === 'function' && F.pos) { sfxAt('bigBoom', F.pos.x, F.pos.y, 1, 'ff-sink', 'FINAL_BOSS'); } ffCrackDustWall(L, 2); ffLandDust(L); if (typeof addShake === 'function') addShake(FF_BIG_SHAKE); if (typeof addLightFlash === 'function' && F.pos) addLightFlash('core', F.pos.x, F.pos.y, 1.5); }
  if (!F.rumble && typeof sfxAt === 'function' && F.pos) { F.rumble = true; sfxAt('bigBoom', F.pos.x, F.pos.y, .5, 'ff-rumble'); ffSfx('floorQuake', 1); }   // 地震的轟隆聲
  if (t >= tDrop && !F.dropSfx) { F.dropSfx = true; ffSfx('floorDrop', 1); ffSfx('pillarRockBreak', .8, 'ff-drop-rockbreak'); ffSfx('pillarRockFall', .7, 'ff-drop-rockfall'); }   // 地板突然掉下去：也有石頭碎裂、石塊掉落
  // 天花板落石、沿著裂縫冒灰塵（裂開前只有零星落石、還沒有裂縫灰塵；落地後越來越少）
  const rate = t < b1 ? .25 : t < b2 ? 1 : Math.max(0, 1 - (t - b2) / (b4 - b2));
  F.rockAcc = (F.rockAcc || 0) + Q.rocks * rate * dt;
  for (; F.rockAcc >= 1; F.rockAcc--) ffDropRock(Math.random() < Q.bigRocks);
  F.dustAcc = (F.dustAcc || 0) + Q.dust * (t < b1 ? 0 : t < b2 ? 1 : rate * .5) * dt;
  for (; F.dustAcc >= 1; F.dustAcc--) ffCrackDustWall(L, 0);
  // 蛇王飄上高台
  if (t >= b2 && F.from && F.to) {
    const k = ffEase(Math.min(1, (t - b2) / C.rise));
    F.pos = { x: F.from.x + (F.to.x - F.from.x) * k, y: F.from.y + (F.to.y - F.from.y) * k };
    if (F.boss) { F.boss.x = F.pos.x; F.boss.y = F.pos.y; }
  }
  ffFallsStep(dt);
  if (t >= b4) ffFinishCrack();
}
// 下半塊往下掉的進度（u＝下沉這段的 0～1 → 掉了幾成）：前面只在原地小震、完全不往下，之後突然整塊越掉越快掉到底
const FF_DROP_TIME = .3;   // 突然掉下去那一下要幾秒（crack.sink 扣掉這段，前面都是原地小震）
const ffSinkMain = () => Math.max(0, 1 - FF_DROP_TIME / Math.max(FF_DROP_TIME, FINAL_FIGHT.crack.sink));   // 下沉這段的前幾成是「原地小震」
const FF_BIG_SHAKE = 16;   // 裂痕出現、地板落地那一下的劇烈搖晃（16＝畫面震動的上限）
function ffSinkDrop(u) {
  const m = ffSinkMain();
  if (u < m) return 0;
  const q = (u - m) / Math.max(1e-6, 1 - m);
  return q * q;
}
// 這個位置是不是站在下半塊上（看 crack02 往上推一格時，這一點有沒有畫到）
let ffLowerAlpha = null;
function ffOnLower(L, x, y) {
  const D = L.lower, im = D && ffImg(D.t);
  if (!im || !im.complete || !im.naturalWidth) return false;
  const top = D.y - FINAL_FIGHT.crack.sinkPx;
  if (x < D.x || x >= D.x + D.w || y < top || y >= top + D.h) return false;
  try {
    if (!ffLowerAlpha || ffLowerAlpha.im !== im) {
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      ffLowerAlpha = { im, g, w: cv.width, h: cv.height };
    }
    const ix = Math.floor((x - D.x) / D.w * ffLowerAlpha.w), iy = Math.floor((y - top) / D.h * ffLowerAlpha.h);
    return ffLowerAlpha.g.getImageData(ix, iy, 1, 1).data[3] > 128;
  } catch (e) { return y > top + D.h * .6; }   // 讀不到圖（本機直接開檔案）：用高度粗估
}
// 下沉開始時：找出站在下半塊上的人（溫特、隊員）和怪物，記下要往下掉多少（掉到的地方被擋住就少掉一點）
function ffSinkGrab(L) {
  const F = G.finalFight; F.sinkActors = [];
  if (!L || !L.lower) return;
  const P = FINAL_FIGHT.crack.sinkPx, solid = new Set((MAP && MAP.crackSolid) || []);
  const free = (a, y) => { const [c, r] = cellAt(a.x, y); return inGrid(c, r) && !isWall(c, r) && !solid.has(c + ',' + r); };
  const add = (a, person) => {
    if (!a || a.hp <= 0 || a.finalBoss || a.flying || a.airborne || !ffOnLower(L, a.x, a.y)) return;
    let d = P; while (d > 0 && !free(a, a.y + d)) d -= 4;
    F.sinkActors.push({ a, person, y0: a.y, max: Math.max(0, d), drop: 0, v: 0, landed: false });
  };
  if (G.player && !G.playerDeath) add(G.player, true);
  for (const t of G.towers || []) add(t, true);
  for (const e of G.enemies || []) add(e, false);
}
// 每幀：人跟著地板往下（地板開始整塊掉之後，人晚 lag 秒才掉，掉的時候比地板快、追上就踩在地板上）；地板落地時人摔倒
// el＝下沉開始後幾秒；finish＝表演結束，直接放到最後的位置
function ffSinkActorsStep(dt, el, finish) {
  const F = G.finalFight, list = F.sinkActors; if (!list) return;
  const C = FINAL_FIGHT.crack, P = C.sinkPx, tMain = C.sink * ffSinkMain(), floor = P * F.sinkK;
  for (const s of list) {
    const a = s.a;
    if (finish) { if (!s.landed) a.y = s.y0 + s.max; s.landed = true; continue; }
    if (s.landed) { if (s.person && a.vineDazeT > 0) a.vineDazeT = Math.max(0, a.vineDazeT - dt); continue; }   // 演出中戰場停住：倒在地上的時間這裡自己算
    const ground = Math.min(s.max, floor);
    if (el < tMain) s.drop = ground;   // 原地小震：還沒往下
    else if (el >= tMain + (C.lag || 0)) { s.v += 1800 * dt; s.drop = Math.min(ground, s.drop + s.v * dt); }   // 地板先掉，人晚一點點才掉
    a.y = s.y0 + s.drop;
    if (F.sinkK >= 1 && s.drop >= s.max - .5) {   // 落地：摔倒
      s.landed = true; a.y = s.y0 + s.max;
      if (typeof nearbyImpact === 'function') nearbyImpact(a.x, a.y, 3, 0);
      G.effects.push({ ring: true, x: a.x, y: a.y + 14, r: 4, r2: 26, life: .3, life0: .3, color: '#d9d2c0' });   // 揚起一圈灰塵
      if (!s.person) continue;
      a.vineDazeT = typeof VINES !== 'undefined' ? VINES.dazeTime : 2;   // 借用藤蔓摔下來的躺地暈眩（js/vines.js 的 drawVineLying）：倒下 → 星星 → 爬起來
      a.vineLieSide = Math.random() < .5 ? -1 : 1; a.vineLieInstant = false; a.vineBounced = false;
      a.moving = false; a.navPath = null; a.navGoal = null;
      if (typeof flash === 'function') flash('摔倒！', a.x, a.y - 50, '#ffe36e');
      if (typeof sfxAt === 'function') sfxAt('knock2', a.x, a.y, .6, 'ff-fall');
      if (a === G.player && typeof playPlayerHit === 'function') playPlayerHit();
    }
  }
}
function ffFinishCrack() {
  const F = G.finalFight;
  if (!F.sinkActors) ffSinkGrab(ffCrackLayers());   // 沒演出（或被提早收掉）：下半塊上的人也要往下挪一格
  ffSinkActorsStep(0, 1e9, true);
  F.wander = null;   // 到高台後從新的位置重新開始飄
  F.cracked = true; F.crackK = 1; F.sinkK = 1; F.phase = 'fight'; F.atkT = 2; F.jx = 0; F.jy = 0;
  if (F.to) { F.pos = { ...F.to }; if (F.boss) { F.boss.x = F.pos.x; F.boss.y = F.pos.y; } }
  // 地圖編輯器「🪨 裂開後擋路」畫的格子變成牆
  if (typeof mapWalls !== 'undefined') {
    for (const k of (MAP && MAP.crackSolid) || []) if (!mapWalls.has(k)) { mapWalls.add(k); ffAddedWalls.add(k); }
    if (typeof computeFlow === 'function') computeFlow();
    for (const a of [...(G.towers || []), ...(G.npcs || [])]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
    for (const e of G.enemies || []) if (typeof resetEnemyNavigation === 'function') resetEnemyNavigation(e);
  }
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 退到裂縫上方的高台了！', true);
  F.ascentT = FINAL_FIGHT.ascent.first;
}
// 天花板落石的圖：images/item-obstacle/ 的 rock 系列（大顆用 big／medium、小顆用 medium／small）
const FF_ROCK_ART = {
  big: ['rock-big-01', 'rock-big-02', 'rock-medium-01', 'rock-medium-02'].map(n => 'images/item-obstacle/' + n + '.png'),
  small: ['rock-medium-01', 'rock-small-01', 'rock-small-02', 'rock-small-03'].map(n => 'images/item-obstacle/' + n + '.png'),
};
// 蛇王落石大叫（js/final-ores.js）、崩塌逃脫（js/final-collapse.js）砸人的落石：專用的大張圖（images/破損建築/snake-rock-01～03.png）
// 原本用 24×18 的小碎石圖放大 5 倍，像素顆粒太粗；這組直接畫成大約 5 倍解析度，畫的時候乘 mul 縮回原本的大小（落石大小照舊由 rockfall.size 決定）
// 圖是 tools/make-snake-rocks.py 產生的，要改樣子就改那支再跑一次
const FF_FALL_ROCK_ART = { files: [1, 2, 3].map(i => 'images/破損建築/snake-rock-0' + i + '.png'), mul: .18 }   // mul：原本小碎石實際有畫的寬度 ÷ 新圖的寬度;
const ffFallRockPick = () => FF_FALL_ROCK_ART.files[Math.floor(Math.random() * FF_FALL_ROCK_ART.files.length)];
// 紫晶彈幕的圖：images/碎片鑰匙/ 的紫色碎片（每顆隨機挑一張）
const FF_VOLLEY_ART = ['black', 'burning', 'power', 'pure', 'warm'].map(n => 'images/碎片鑰匙/' + n + '-shard-purple.png');
// 畫一顆落石／地上的碎石（x, y＝石頭底部中央）
function ffDrawRock(ctx, r, x, y, sc, alpha = 1) {
  if (typeof drawRockArt !== 'function') return;
  if (!r.flip) { drawRockArt(ctx, r.file, x, y, sc, r.rot, alpha); return; }
  ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); drawRockArt(ctx, r.file, 0, y, sc, -r.rot, alpha); ctx.restore();   // 左右翻轉，看起來比較多種
}
// 天花板落石：從上面掉到地上某一點（大廳裡、鏡頭附近），落地碎開、噴石礫灰塵，留一塊碎石在地上
function ffDropRock(big) {
  const F = G.finalFight, c = (typeof cam !== 'undefined' && typeof viewW === 'function') ? { x: cam.x + viewW() / 2, y: cam.y + viewH() / 2 } : ffBodyCenter();
  const vw = typeof viewW === 'function' ? viewW() : 800, vh = typeof viewH === 'function' ? viewH() : 600;
  const x = c.x + (Math.random() - .5) * vw * 1.1, y = c.y + (Math.random() - .5) * vh * 1.1;
  const [cc, rr] = cellAt(x, y); if (!inGrid(cc, rr) || isWall(cc, rr)) return;
  const list = big ? FF_ROCK_ART.big : FF_ROCK_ART.small, file = list[Math.floor(Math.random() * list.length)];
  const sc = big ? .45 + Math.random() * .3 : .7 + Math.random() * .4;   // 圖放大倍率（大顆 80×80、小顆 40×40 的圖）
  const s = (big ? 30 : 12) * sc / (big ? .6 : .85);   // 影子大小（像素）
  F.falls.push({ x, y, z: 380 + Math.random() * 260, vz: 0, s, file, sc, flip: Math.random() < .5, rot: (Math.random() * 2 - 1) * .3, spin: (Math.random() * 2 - 1) * 1.5, big });
  if (Math.random() < .5) ffDust(x + (Math.random() - .5) * 60, y - 300 - Math.random() * 120, 30 + Math.random() * 30, (Math.random() - .5) * 20, 30 + Math.random() * 30, .35, 2.2);   // 跟著落石從天花板飄下來的粉塵
}
function ffFallsStep(dt) {
  const F = G.finalFight; if (!F) return;
  for (const d of F.dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.grow * dt; d.vx *= 1 - dt * .6; d.vy *= 1 - dt * .4; }
  F.dust = F.dust.filter(d => d.t < d.life);
  for (const r of F.falls) {
    const rdt = dt * timeScaleAt(r.x, r.y);   // 掉進時間泥沼的落石：慢慢掉
    r.vz += 1100 * rdt; r.z -= r.vz * rdt; r.rot = Math.max(-.5, Math.min(.5, r.rot + r.spin * rdt));
    if (r.z <= 0 && !r.landed) {
      r.landed = true;
      if (typeof rockBurstFx === 'function') rockBurstFx(r.x, r.y, { rocks: r.big ? 10 : 4, speed: [40, 130], up: [90, 200], dust: r.big ? 6 : 2, dustRise: r.big ? 2 : 0, size: r.big ? 1.1 : .6 });
      if (r.big && typeof nearbyImpact === 'function') nearbyImpact(r.x, r.y, 4, 0);
      ffDust(r.x, r.y - 6, r.big ? 38 : 20, 0, -12, r.big ? .55 : .35, r.big ? 1.6 : 1);   // 落地揚起的灰
      if (Math.random() < (FINAL_FIGHT.rubbleKeep ?? 1)) F.rubble.push({ x: r.x, y: r.y, file: r.file, sc: r.sc * .85, flip: r.flip, rot: r.rot, life: 40, life0: 40 });   // 落地後留在地上（小一點；只留 rubbleKeep 那幾成）
      if (F.rubble.length > 160) F.rubble.shift();
    }
  }
  F.falls = F.falls.filter(r => !r.landed);
}
// 一團灰塵：x、y 起點，r 大小（像素），vx、vy 飄的速度，a 濃度（0～1），life 幾秒
function ffDust(x, y, r, vx, vy, a, life) {
  const F = G.finalFight; if (!F) return;
  F.dust.push({ x, y, r: r * .6, grow: r * .5, vx, vy, a, life, t: 0 });
  if (F.dust.length > 220) F.dust.shift();
}
// 沿著裂縫噴灰塵：n＝0 一團、其他＝整排（下沉那一下）
function ffCrackDustWall(L, n) {
  if (!L.upper || typeof rockBurstFx !== 'function') return;
  const y = L.upper.y + L.upper.h * FINAL_FIGHT.crack.line, w = L.upper.w, x0 = L.upper.x;
  const count = n ? 14 : 1;
  for (let i = 0; i < count; i++) {
    const x = n ? x0 + w * (i + .5) / count : x0 + w * (.5 + (Math.random() - .5) * FINAL_FIGHT_CRACK_SPREAD());
    rockBurstFx(x, y + (Math.random() - .5) * 20, { rocks: n ? 6 : 2, speed: [30, 110], up: [120, 260], dust: n ? 5 : 2, dustRise: n ? 3 : 1, size: n ? 1.3 : .9, spread: 20 });
    ffDust(x, y - 10, n ? 80 + Math.random() * 40 : 50 + Math.random() * 25, (Math.random() - .5) * 30, -(25 + Math.random() * 30), n ? .7 : .5, n ? 3 : 2.4);   // 沿著裂縫往上冒的大團灰塵
  }
}
// 地板掉到底：下半塊靠裂縫那一帶整片揚起塵煙
function ffLandDust(L) {
  if (!L.upper) return;
  const y = L.upper.y + L.upper.h * FINAL_FIGHT.crack.line, w = L.upper.w, x0 = L.upper.x;
  for (let i = 0; i < 26; i++) {
    const x = x0 + w * (i + Math.random()) / 26, yy = y + 10 + Math.random() * 140;
    ffDust(x, yy, 60 + Math.random() * 50, (Math.random() - .5) * 60, -(10 + Math.random() * 25), .6, 2.6 + Math.random());
  }
}
const FINAL_FIGHT_CRACK_SPREAD = () => Math.max(.1, G.finalFight ? G.finalFight.crackK : 1);   // 裂縫長到哪，灰塵就冒到哪

// 「裂開後地板」那層的兩張圖：上半塊（高台＋裂縫）、下半塊；「原本地板」那層的圖（世界座標）
let ffLayerCache = { map: null, n: -1, v: null };
function ffCrackLayers() {
  if (typeof MAP === 'undefined' || !MAP) return {};
  const n = (MAP.stamps || []).length;
  if (ffLayerCache.map === MAP && ffLayerCache.n === n) return ffLayerCache.v;
  const ids = name => new Set((MAP.layerOrder || []).filter(l => typeof l === 'object' && String(l.name || '').includes(name)).map(l => l.id));
  const before = ids(FF_LAYER.before), after = ids(FF_LAYER.after);
  const rect = s => { const t = mapTileById(s.id); if (!t) return null; return { s, t, x: OX + s.c * CELL + (s.ox || 0), y: OY + s.r * CELL + (s.oy || 0), w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL }; };
  const afterList = (MAP.stamps || []).filter(s => after.has(s.layer)).map(rect).filter(Boolean);
  const isLower = r => /crack02|下半|lower/i.test(String(r.t.file || '') + ' ' + String(r.t.name || ''));
  const lower = afterList.find(isLower) || afterList[1] || null, upper = afterList.find(r => r !== lower) || null;
  const orig = (MAP.stamps || []).filter(s => before.has(s.layer)).map(rect).filter(Boolean)[0] || null;
  const waterIds = ids(FF_LAYER.water), water = (MAP.stamps || []).filter(s => waterIds.has(s.layer)).map(rect).filter(Boolean)[0] || null;
  const v = { before, after, upper, lower, orig, waterIds, water };
  ffLayerCache = { map: MAP, n, v };
  return v;
}
// 圖層透明度（js/pool-tide.js 的 poolLayerAlpha 先問這裡）：null＝不是這兩層
function finalLayerAlpha(lid) {
  const F = G && G.finalFight; if (!F) return null;
  const L = ffCrackLayers(); if (!L.before) return null;
  if (L.before.has(lid)) return F.cracked ? 0 : 1;   // 表演中原本地板還在底下（下半塊往下掉時，最下面空出來的那條由它補）；上面由 ffDrawCrackAnim 蓋上裂開後的圖
  if (L.after.has(lid)) return F.cracked ? 1 : 0;
  if (L.waterIds && L.waterIds.has(lid)) return ffTideOn() && poolTide().deep > 0 ? 1 : 0;   // 淹水區：平常看不到；有水時整張不透明，漫過來／抬高的形狀由 finalStampDraw 畫
  return null;
}
// 裂開表演中的地板（跟地板一起畫，在人物下面）
const ffImg = t => typeof tileImage === 'function' ? tileImage(t) : null;
function ffDrawCrackAnim(ctx) {
  const F = G.finalFight; if (!F || F.cracked || !(F.crackK > 0)) return;
  const L = ffCrackLayers(); if (!L.upper || !L.lower) return;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const up = ffImg(L.upper.t), lo = ffImg(L.lower.t), U = L.upper, D = L.lower, P = FINAL_FIGHT.crack.sinkPx;
  // 先畫上半塊（高台＋懸崖），再畫下半塊蓋在上面（跟地圖上的圖層順序一樣）：
  // 下半塊一開始往上推一格，剛好蓋住懸崖、只剩一條細縫；往下掉的時候懸崖慢慢露出來
  if (up && up.complete) ctx.drawImage(up, U.x, U.y, U.w, U.h);
  const off = -P * (1 - F.sinkK);
  if (lo && lo.complete) ctx.drawImage(lo, D.x + (F.jx || 0), D.y + off + (F.jy || 0), D.w, D.h);
  ctx.restore();
}

// ---- 上高台：淹水（裂開後定時出現）----
const ffTideOn = () => typeof poolTideActive === 'function' && poolTideActive() && typeof poolTide === 'function';
// 「淹水區」圖層 → 會淹水的格子：一格裡有 cover 成以上有顏色就算（牆不算）。
// 遊戲裡直接換掉這張地圖的深水區（MAP.deepWater，只在記憶體裡，不會存回地圖檔），
// 所以擋路、要坐泳圈、溺水、水中怪物、水中幻影都照這張圖；沒有這個圖層就照地圖編輯器畫的「🛟 深水區」
// 注意：算好的格子和懸崖牆清單都只放在記憶體裡，戰場「保留進度」不會存到。
// 重新開網頁、接回保留的戰場時，地圖是從檔案重讀的（沒有這些格子），所以要記住「是替哪一張地圖算的」，換了就重算，
// 不然會以為算過了、深水區一直是空的，蛇王就永遠淹不了水（2026-12-07 修）
let ffFloodCellsMap = null, ffCliffWallsMap = null;
function ffEnsureFloodCells() {
  const F = G.finalFight; if (!F) return;
  // 接回保留的戰場時地板已經裂開：把「裂開後加上去的懸崖牆」清單從地圖找回來，淹水時懸崖才打得開
  if (F.cracked && ffCliffWallsMap !== MAP && typeof MAP !== 'undefined' && MAP) {
    ffCliffWallsMap = MAP;
    if (!ffAddedWalls.size) { const drawn = new Set(MAP.solid || []); for (const k of MAP.crackSolid || []) if (!drawn.has(k)) ffAddedWalls.add(k); }
  }
  if (F.floodCellsDone && ffFloodCellsMap === MAP) return;
  const L = ffCrackLayers(); if (!L.water) { F.floodCellsDone = true; ffFloodCellsMap = MAP; return; }
  const W = L.water, im = ffImg(W.t); if (!im || !im.complete || !im.naturalWidth) return;
  const cols = Math.round(W.w / CELL), rows = Math.round(W.h / CELL), N = 8;   // 每格縮成 8×8 個點來算
  const cv = document.createElement('canvas'); cv.width = cols * N; cv.height = rows * N;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
  const d = g.getImageData(0, 0, cv.width, cv.height).data, out = [];
  const c0 = Math.round((W.x - OX) / CELL), r0 = Math.round((W.y - OY) / CELL);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let n = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[((r * N + y) * cv.width + c * N + x) * 4 + 3] > 16) n++;
    const cc = c0 + c, rr = r0 + r;
    if (n / (N * N) >= FINAL_FIGHT.water.cover && inGrid(cc, rr) && (!isWall(cc, rr) || ffAddedWalls.has(cc + ',' + rr))) out.push(cc + ',' + rr);   // 懸崖石壁那排算水（淹水時要划得過去）
  }
  MAP.deepWater = out; F.floodCellsDone = true; ffFloodCellsMap = MAP;
  if (typeof computeFlow === 'function') computeFlow();
}
// 最終關卡的水位一開始是乾的（js/pool-tide.js 的 poolTide 建立時問這裡）；地圖要用「🛟 深水區」筆刷畫出會淹水的範圍
function finalTideInit() {
  if (!ffOn()) return null;
  return { deep: 0, shallow: 0, phase: 'low', riseAt: Infinity, drained: true, ffTide: true };
}
function ffAscentStep(dt) {
  const F = G.finalFight;
  if (ffTideOn()) {
    const s = poolTide();
    // 淹水中：維持 hold 秒後開始退水（池核那套會先跳「水位即將下降……」）
    if (s.phase === 'high' && F.floodHoldT > 0) { F.floodHoldT -= dt; if (F.floodHoldT <= 0) { s.phase = 'drainSoon'; s.drainFromRise = false; s.drainAt = s.t + POOL_TIDE.notice.secs; } }
    if (s.phase === 'low' && !F.floodPlanned) s.riseAt = Infinity;   // 池核原本會自己定時漲水：這裡改由蛇王決定
    if (s.phase === 'high' && F.floodPlanned) F.floodPlanned = false;
  }
  F.ascentT -= dt;
  if (F.ascentT > 0) return;
  const [lo, hi] = FINAL_FIGHT.ascent.every;
  F.ascentT = lo + Math.random() * Math.max(0, hi - lo);
  if (ffTideOn()) ffStartFlood();   // 淹水讓大家划上高台（傳送藤蔓 2026-12-07 拔掉了；還在淹水中就等下一次）
}
function ffStartFlood() {
  const F = G.finalFight, s = poolTide();
  if (s.phase !== 'low') return false;
  s.riseAt = s.t + POOL_TIDE.notice.secs;   // 先跳「水位即將上升……」，時間到池核那套照常漲水
  F.floodPlanned = true; F.floodHoldT = FINAL_FIGHT.flood.hold;
  if (typeof finalBossThreat === 'function') finalBossThreat('both', 1.4);   // 召來大水：兩條蛇一起張嘴
  return true;
}
// 懸崖：淹成深水時，「🪨 裂開後擋路」那排不再是牆（水漲到跟高台一樣高，划得過去）；退水時恢復，站在上面的人推到旁邊
function ffCliffStep() {
  const F = G.finalFight; if (!F || !F.cracked || typeof mapWalls === 'undefined') return;
  const deep = ffTideOn() && poolTide().deep >= .5;
  if (deep === F.cliffOpen) return;
  F.cliffOpen = deep;
  if (deep) { for (const k of ffAddedWalls) mapWalls.delete(k); }
  else {
    for (const k of ffAddedWalls) mapWalls.add(k);
    for (const a of [G.player, ...(G.towers || []), ...(G.enemies || [])]) {
      if (!a || a.finalBoss) continue;
      const k = cellAt(a.x, a.y).join(',');
      if (ffAddedWalls.has(k)) { const p = ffNearestFree(a.x, a.y); if (p) { a.x = p.x; a.y = p.y; a.navPath = null; } }
    }
  }
  if (typeof computeFlow === 'function') computeFlow();
  for (const a of [...(G.towers || []), ...(G.npcs || [])]) { a.navPath = null; a.navGoal = null; a.navFailed = false; }
}
// 蛇王的位置＝原本的位置（裂開前在大廳中間、裂開後在高台）＋ 平時慢慢飄的偏移 ＋ 淹水時往下移的距離
// 淹水：水漲起來往下移 flood.bossDown 格，水退了再移回去（直接照水位算，所以跟漲水、退水同時開始、同時停）
// 只有戰鬥中才移：打倒後停在倒下的地方，免得埋住牠的柱子、石頭對不上
function ffBossMoveStep(dt) {
  const F = G.finalFight; if (F.phase !== 'fight' || !F.boss) return;
  const base = F.cracked ? F.to : finalBossSpotRaw(); if (!base) return;
  const w = ffWanderStep(dt, base);
  const k = F.cracked && ffTideOn() ? ffEase(Math.max(0, Math.min(1, poolTide().deep))) : 0;
  F.pos = { x: base.x + w.x, y: base.y + w.y + (FINAL_FIGHT.flood.bossDown || 0) * CELL * k };
  F.boss.x = F.pos.x; F.boss.y = F.pos.y;   // 被打的範圍、攻擊範圍都跟著走
}
// 平時慢慢飄：在 wander.r 格內隨機挑一個地方，慢慢加速、慢慢停下，停一下再挑下一個。回傳現在離原本位置幾像素
function ffWanderStep(dt, base) {
  const F = G.finalFight, C = FINAL_FIGHT.wander, R = (C.r || 0) * CELL;
  const w = F.wander || (F.wander = { x: 0, y: 0, from: null, to: null, t: 0, rest: 0 });
  if (w.to) {
    w.t += dt;
    const k = Math.min(1, w.t * Math.max(1, C.speed) / Math.max(1, Math.hypot(w.to.x - w.from.x, w.to.y - w.from.y))), e = ffEase(k);
    w.x = w.from.x + (w.to.x - w.from.x) * e; w.y = w.from.y + (w.to.y - w.from.y) * e;
    if (k >= 1) { const [lo, hi] = C.rest; w.to = null; w.rest = lo + Math.random() * Math.max(0, hi - lo); }
    return w;
  }
  if ((w.rest -= dt) > 0 || R <= 0) return w;
  for (let i = 0; i < 12; i++) {   // 挑到牆裡、地圖外就重挑；都不行就下一幀再試
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * R;
    const x = Math.cos(a) * d, y = F.cracked ? -Math.abs(Math.sin(a) * d) : Math.sin(a) * d;   // 裂開後只往高台那一側（上面）飄
    const [c, r] = cellAt(base.x + x, base.y + y);
    if (!inGrid(c, r) || isWall(c, r)) continue;
    w.from = { x: w.x, y: w.y }; w.to = { x, y }; w.t = 0; break;
  }
  return w;
}
// 水滿溢出來（js/pool-surge.js）碰到裂縫懸崖：「🪨 裂開後擋路」那排有時候算牆（例如水正在退、懸崖又變回牆），
// 原本溢水碰到牆就整格不畫，石壁那一段會是乾的、水的邊緣被切成直角，看起來像破圖；
// 這裡說「懸崖石壁的格子就算是牆，水也流得過去、也要畫上水」，水照樣一路溢上高台推開上面的人
function poolSurgePassCell(c, r) {
  const F = G && G.finalFight; if (!F || !F.cracked) return false;
  return ffAddedWalls.has(c + ',' + r);
}
function ffNearestFree(x, y) {
  const [c0, r0] = cellAt(x, y);
  for (let d = 1; d <= 4; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
    if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
    const c = c0 + dc, r = r0 + dr;
    if (inGrid(c, r) && !isWall(c, r)) { const [cx, cy] = center(c, r); return { x: cx, y: cy }; }
  }
  return null;
}
// 暫時的藤蔓：時間到縮回去，縮完就拿掉
function ffVinesStep(dt) {
  if (!G || !G.vines) return;
  for (const v of G.vines) if (v.ffTemp && v.ffLeft > 0) { v.ffLeft -= dt; if (v.ffLeft <= 0) { v.regrowAfter = 1e9; if (v.state === 'hang' || v.state === 'descend') v.state = 'retract'; } }
  if (G.vines.some(v => v.ffTemp && v.ffLeft <= 0 && v.state === 'gone')) G.vines = G.vines.filter(v => !(v.ffTemp && v.ffLeft <= 0 && v.state === 'gone'));
}
// 淹水的畫面（跟地板一起畫，在人物下面）：
// 水只畫在「深水區的格子」和「下半塊地板圖（crack02）有畫到的地方」重疊的部分，
// 所以靠裂縫那一邊會照圖片彎彎曲曲，不會是一格一格的鋸齒；沒有 crack02 的圖就照格子畫
let ffWaterCache = null;   // { key, x, y, mask }：mask＝水的形狀（已經塗好水的顏色）
function ffWaterMask() {
  const L = ffCrackLayers(), list = MAP.deepWater || [];
  if (L.water) {   // 地圖有「淹水區」圖層：水的樣子由那張圖負責（圖層本身跟著水位顯示），這裡只用它的形狀裁波光
    const im = ffImg(L.water.t); if (!im || !im.complete || !im.naturalWidth) return null;
    if (ffWaterCache && ffWaterCache.D === L.water) return ffWaterCache;
    const cv = document.createElement('canvas'); cv.width = Math.round(L.water.w); cv.height = Math.round(L.water.h);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    ffWaterCache = { list, D: L.water, x: L.water.x, y: L.water.y, mask: cv, tmp: null, fromLayer: true };
    return ffWaterCache;
  }
  const D = L.lower, img = D && ffImg(D.t);
  if (!D || !img || !img.complete || !img.naturalWidth) return null;
  if (ffWaterCache && ffWaterCache.list === list && ffWaterCache.D === D) return ffWaterCache;
  const cv = document.createElement('canvas'); cv.width = Math.round(D.w); cv.height = Math.round(D.h);
  const g = cv.getContext('2d');
  g.fillStyle = '#1f5d86';
  for (const key of list) { const [c, r] = key.split(',').map(Number); g.fillRect(OX + c * CELL - D.x, OY + r * CELL - D.y, CELL, CELL); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0, cv.width, cv.height);   // 只留下半塊地板圖有畫到的地方
  ffWaterCache = { list, D, x: D.x, y: D.y, mask: cv, tmp: null };
  return ffWaterCache;
}
function ffDrawWater(ctx) {
  if (!ffTideOn() || !(FINAL_FIGHT.water.alpha > 0 || ffCrackLayers().water)) return;
  const k = poolTide().deep; if (!(k > .01)) return;
  const list = MAP.deepWater || [], now = performance.now() / 1000, W = ffWaterMask();
  ctx.save();
  if (W) {
    if (!W.fromLayer) { ctx.globalAlpha = FINAL_FIGHT.water.alpha * k; ctx.drawImage(W.mask, W.x, W.y); }   // 有淹水區圖層：水由圖層畫，這裡只加波光
    const st = ffFloodStage(k);
    // 波光：先畫在暫存畫布上，再用水的形狀裁掉外面
    const t = W.tmp || (W.tmp = document.createElement('canvas'));
    if (t.width !== W.mask.width || t.height !== W.mask.height) { t.width = W.mask.width; t.height = W.mask.height; }
    const g = t.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, t.width, t.height); g.fillStyle = '#bfe6ff';
    for (const key of list) {
      const [c, r] = key.split(',').map(Number), w = Math.sin(now * 1.6 + c * .7 + r * 1.3);
      if (w > .55) { g.globalAlpha = (w - .55) / .45; g.fillRect(OX + c * CELL - W.x + 8 + (c * 7 % 14), OY + r * CELL - W.y + 12 + (r * 5 % 12), 12, 2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(W.mask, 0, 0);
    ctx.globalAlpha = FINAL_FIGHT.water.ripple * k; ctx.drawImage(t, W.x, W.y + (W.fromLayer ? st.off : 0));
  } else {
    for (const key of list) {
      const [c, r] = key.split(',').map(Number), x = OX + c * CELL, y = OY + r * CELL;
      ctx.globalAlpha = FINAL_FIGHT.water.alpha * k; ctx.fillStyle = '#1f5d86'; ctx.fillRect(x, y, CELL, CELL);
      const w = Math.sin(now * 1.6 + c * .7 + r * 1.3);
      if (w > .55) { ctx.globalAlpha = FINAL_FIGHT.water.ripple * k * (w - .55) / .45; ctx.fillStyle = '#bfe6ff'; ctx.fillRect(x + 8 + (c * 7 % 14), y + 12 + (r * 5 % 12), 12, 2); }
    }
  }
  ctx.restore();
}

// ---- 淹水的動畫：地圖編輯器擺「淹水區」圖的位置＝水最滿；水位越低圖越往下（最多 drop 像素）、越淡 ----
// 水位 deep（0～1）→ 往下偏幾像素、多不透明
function ffFloodStage(k) {
  const q = Math.max(0, Math.min(1, k)), e = q * q * (3 - 2 * q);
  return { off: (FINAL_FIGHT.water.drop || 0) * (1 - e), alpha: q };
}
// 畫「淹水區」那張圖（js/maploader.js 的 drawMapStampImg 先問這裡）：回傳 true＝已經畫好了
function finalStampDraw(ctx, s) {
  const F = G && G.finalFight; if (!F || !F.cracked) return false;
  const L = ffCrackLayers(); if (!L.water || L.water.s !== s) return false;
  if (!ffTideOn()) return true;
  const k = poolTide().deep; if (!(k > 0)) return true;
  const W = L.water, im = ffImg(W.t); if (!im || !im.complete || !im.naturalWidth) return true;
  const st = ffFloodStage(k);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= st.alpha;
  ctx.drawImage(im, W.x, W.y + st.off, W.w, W.h);
  ctx.restore(); return true;
}
// 淹水時，水裡的牆和柱子：下方 line 像素染上水的藍色（色彩增值），跟著水位長高（js/maploader.js 的 drawMapStampImg 畫完每張圖後呼叫）
const FF_WATERLINE = { color: '#4f8fd6', shineColor: '#c4ecff', shinePx: 2 };   // 染的顏色；水線反光線的顏色、粗細（像素）
let ffWaterlineCache = { map: null, n: -1, set: null };
const ffWaterlineArt = new Map();   // 每張圖染好藍色的剪影
function ffWaterlineStamps() {
  const n = (MAP.stamps || []).length;
  if (ffWaterlineCache.map === MAP && ffWaterlineCache.n === n && ffWaterlineCache.deepN === (MAP.deepWater || []).length) return ffWaterlineCache.set;
  const L = ffCrackLayers(), deep = new Set(MAP.deepWater || []), set = new Map();
  const skip = new Set(['floor', ...(L.before || []), ...(L.after || []), ...(L.waterIds || [])]);
  for (const s of MAP.stamps || []) {
    const lid = s.layer || 'top', t = mapTileById(s.id); if (!t || skip.has(lid)) continue;
    const name = String(t.name || '') + ' ' + String(t.file || '');
    const wallish = /柱|牆|wall|pillar/i.test(name);
    if (!wallish && (!/^(object|overlay|top)/.test(lid) || t.flat)) continue;   // 牆、柱子，或站在地上的物件
    if (/electric-light|控制燈|吊燈|壁燈|燈泡/i.test(name)) continue;   // 掛在牆上、柱子上的燈不染（站在地上的燈箱照樣染）
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0), w = mapStampW(s, t) * CELL, h = mapStampH(s, t) * CELL;
    const [c, r] = cellAt(x + w / 2, y + h - 4);
    let near = false;
    for (let dc = -1; dc <= 1 && !near; dc++) for (let dr = -1; dr <= 1; dr++) if (deep.has((c + dc) + ',' + (r + dr))) { near = true; break; }
    if (near) set.set(s, { x, y, w, h });
  }
  ffWaterlineCache = { map: MAP, n, deepN: (MAP.deepWater || []).length, set };
  return set;
}
function ffWaterlineSilhouette(s, R) {
  const old = ffWaterlineArt.get(s); if (old) return old;
  const t = stampShownTile(s), im = t && ffImg(t);
  if (!im || !im.complete || !im.naturalWidth) return null;   // 圖還沒載好：下次再做
  const w = Math.ceil(R.w), h = Math.ceil(R.h), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(-R.x, -R.y); drawMapStampRaw(g, s); g.setTransform(1, 0, 0, 1, 0, 0);
  // 找圖最下面有顏色的那一列（圖下方常有透明的空白）
  const d = g.getImageData(0, 0, w, h).data; let bottom = 0;
  for (let y = h - 1; y >= 0 && !bottom; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { bottom = y + 1; break; }
  // 反光線用的淡藍色剪影（深色的物件染藍看不太出來，靠這條線看出水淹到哪）
  const sh = document.createElement('canvas'); sh.width = w; sh.height = h;
  const sg = sh.getContext('2d'); sg.drawImage(cv, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = FF_WATERLINE.shineColor; sg.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = FF_WATERLINE.color; g.fillRect(0, 0, w, h);
  const v = { cv, shine: sh, bottom: bottom || h };
  ffWaterlineArt.set(s, v);
  return v;
}
function finalStampWaterline(ctx, s) {
  const F = G && G.finalFight; if (!F || !F.cracked || !ffTideOn()) return;
  const k = poolTide().deep; if (!(k > 0)) return;
  const R = ffWaterlineStamps().get(s); if (!R) return;
  const art = ffWaterlineSilhouette(s, R); if (!art) return;
  const hpx = Math.min(art.bottom, (FINAL_FIGHT.water.line || 0) * k);   // 跟著水位長高、退水時變矮
  if (hpx <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= Math.max(0, Math.min(1, FINAL_FIGHT.water.lineAlpha ?? 1));
  ctx.drawImage(art.cv, 0, art.bottom - hpx, art.cv.width, hpx, R.x, R.y + art.bottom - hpx, art.cv.width, hpx);
  const sa = FINAL_FIGHT.water.shine ?? 0, lw = Math.min(FF_WATERLINE.shinePx, hpx);
  if (sa > 0 && lw > 0) {   // 水線：在染藍那段的最上緣畫一條淡藍色的線
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, sa) * Math.min(1, k * 1.5);
    ctx.drawImage(art.shine, 0, art.bottom - hpx, art.cv.width, lw, R.x, R.y + art.bottom - hpx, art.cv.width, lw);
  }
  ctx.restore();
}

// ---- 時間倒帶（階段 C）----
// 蛇王一直記住最近 record 秒的狀態（每 0.1 秒記一筆）。最近這段時間被打掉夠多血（minLoss）就發動：
//   ① 預告 warn 秒：畫面慢慢變灰、中間的時鐘浮現，全場的人和怪越走越慢（剩 slowTo 倍速）、時鐘的指針也越轉越慢
//   ② 戰場停住 hold 秒（指針停下來），然後這段時間倒著播 play 秒給玩家看（人、怪、蛇王的血條都倒著跑；慢慢開始、中間快、最後慢下來）
//   ③ 全部退回 record 秒前：
//      會退回＝蛇王的血、怪物（死掉的會回來、這段時間才出生的消失）、溫特和隊員的位置和血、泳圈
//      不會退回＝營地的血、被打壞的建築、彈藥、補給品、錢；這段時間蓋的建築會消失（錢不還）
const ffRwOk = () => { const F = G && G.finalFight; return !!F && F.phase === 'fight' && F.boss && !F.boss.dead; };
function ffRwRecord(dt) {
  const F = G.finalFight, R = FINAL_FIGHT.rewind;
  F.rwClock = (F.rwClock || 0) + dt;
  if (F.rwClock < .1) return;
  F.rwClock = 0;
  const now = (F.rwTime = (F.rwTime || 0) + .1);
  const p = G.player;
  F.rwHist.push({
    t: now, boss: F.boss.hp,
    player: p ? { x: p.x, y: p.y, hp: p.hp, ring: !!p.swimRing, dir: p.dir } : null,   // dir：那一刻面向哪邊（倒帶時照這個方向倒退走）
    towers: (G.towers || []).map(t => ({ ref: t, x: t.x, y: t.y, hp: t.hp, ring: !!t.swimRing, dir: t.dir })),
    enemies: (G.enemies || []).filter(e => !e.dead && !e.finalBoss).map(e => ({ ref: e, x: e.x, y: e.y, hp: e.hp, face: { faceRight: e.faceRight, animSide: e.animSide, showBack: e.showBack } })),
    obstacles: new Set(G.obstacles || []), corpses: new Set(G.fxCorpses || []),
  });
  while (F.rwHist.length && now - F.rwHist[0].t > R.record + .05) F.rwHist.shift();
}
function ffRwStep(dt) {
  const F = G.finalFight, R = FINAL_FIGHT.rewind;
  if (F.rw) { ffRwWarnStep(dt); return; }
  ffRwRecord(dt);
  F.rwT -= dt;
  if (F.rwT > 0) return;
  const old = F.rwHist[0];
  const full = old && F.rwTime - old.t >= R.record - .15;   // 已經記滿一整段
  const lost = old ? (old.boss - F.boss.hp) / F.boss.maxhp : 0;
  if (!full || lost < R.minLoss) { F.rwT = 3; return; }   // 還不夠：過幾秒再看一次
  F.rw = { phase: 'warn', t: 0 };
  F.rwFreezeNotice = { at: performance.now() };   // 畫面中上方的小橫幅「時間被凝結了」（跟水位即將上升同一種，drawFinalFightScreen 畫）
  if (typeof finalBossThreat === 'function') finalBossThreat('both', R.warn);   // 時間倒帶的預告：兩條蛇一起張嘴
  if (typeof sfxAt === 'function' && F.pos) sfxAt('timeRewind', F.pos.x, F.pos.y, 1, 'ff-rw-warn', 'FINAL_BOSS');   // 時間倒帶發招的聲音
}
// ① 預告：慢慢變灰、時鐘出現
function ffRwWarnStep(dt) {
  const F = G.finalFight, R = FINAL_FIGHT.rewind, W = F.rw;
  // 倒著快轉這段是 BOSS 演出（js/boss-cinema.js）在推進，演出不會存進戰場進度；
  // 在倒帶中存檔、讀檔接回來時，演出已經不在了，這裡直接退回，不然會一直卡在時間凝結（變慢、變灰）消不掉（2026-12-07 修）
  if (W.phase === 'play') {
    if (!(typeof bossCinemaActive === 'function' && bossCinemaActive())) {
      const s = W.snaps && W.snaps[0];
      if (s && s.towers && s.enemies) ffRwApply(s);
      else { const [lo, hi] = R.every; F.rwT = lo + Math.random() * Math.max(0, hi - lo); F.rwHist = []; F.rwTime = 0; F.rw = { phase: 'out', t: 0, slowK: R.slowTo }; ffRwWalkEnd(); }
    }
    return;
  }
  W.t += dt;
  const k = Math.min(1, W.t / R.warn);
  F.gray = Math.max(F.gray, .75 * k); F.clock = Math.max(F.clock, Math.min(1, k * 2));
  W.slowK = 1 - (1 - R.slowTo) * ffEase(k);   // 全場越來越慢（timeScaleAt 會乘上這個）
  F.clockAng = (F.clockAng || 0) + dt * 2.5 * W.slowK;   // 時鐘指針往前走，跟著越走越慢
  ffRwRecord(dt);   // 預告的這段也記（退回的是「現在」往前算 record 秒）
  if (W.t < R.warn || W.phase !== 'warn') return;
  W.phase = 'play'; W.t = 0;
  W.snaps = F.rwHist.slice();   // 從新到舊倒著播
  const p = G.player;
  const ok = typeof startBossCinema === 'function' && startBossCinema({ focus: p ? { x: p.x, y: p.y } : ffBodyCenter(), tick: ffRwPlayTick, bars: 0, done: () => !F.rw || F.rw.phase !== 'play', holdAfter: .2, maxTime: R.play + (R.hold || 0) + 3, zoom: 1, bars: 0 });
  if (!ok) ffRwApply(W.snaps[0]);
}
// ② 倒著快轉：照紀錄把每個人放回那一刻的位置
function ffRwPlayTick(dt) {
  const F = G.finalFight, W = F && F.rw; if (!W || W.phase !== 'play') return;
  const R = FINAL_FIGHT.rewind;
  W.t += dt; W.slowK = R.slowTo;
  const hold = R.hold || 0, n = W.snaps.length;
  F.gray = .75; F.clock = 1;
  if (W.t < hold) { ffRwShow(W.snaps[n - 1]); ffRwWalk(0); return; }   // 先停住一下：指針停下來
  if (!W.noise) { W.noise = true; if (typeof sfx === 'function') sfx('pillarNoise'); }   // 開始倒帶的那一刻：播跟核心柱破掉一樣的雜音（音效編輯器的 pillarNoise）
  const u = Math.min(1, (W.t - hold) / R.play), k = ffEase(u);   // 慢慢開始倒、中間快、最後慢下來
  const at = Math.max(0, (n - 1) * (1 - k)), i0 = Math.floor(at), i1 = Math.min(n - 1, i0 + 1);   // 落在兩筆紀錄中間：位置照比例算，才會一路滑過去，不會一格一格跳
  ffRwShow(W.snaps[i0], W.snaps[i1], at - i0);
  ffRwWalk(dt);
  F.clockAng = (F.clockAng || 0) - dt * (2 + 16 * Math.sin(u * Math.PI));   // 指針倒轉，中間轉最快
  if (typeof addShake === 'function') addShake(.6 + 1.2 * Math.sin(u * Math.PI));
  if (u >= 1) ffRwApply(W.snaps[0]);
}
// 把畫面上的人、怪放到某一筆紀錄的樣子（倒帶表演用，也用在最後退回）
// s2、f：倒帶表演時，位置在 s 和下一筆（比較舊的）s2 中間的 f（0～1）處；面向照 s 那一刻
function ffRwShow(s, s2, f) {
  const F = G.finalFight; if (!s) return;
  F.boss.hp = s.boss;
  const lerp = (a, b, k) => b == null ? a : a + (b - a) * k;
  const near = (list, ref) => s2 && s2 !== s ? list.find(o => o.ref === ref) : null;   // 同一個人在比較舊那一筆的位置
  const p = G.player, play = !!s2;
  if (p && s.player) {
    const q = s2 && s2.player;
    p.x = lerp(s.player.x, q && q.x, f); p.y = lerp(s.player.y, q && q.y, f); p.hp = Math.max(1, s.player.hp);
    if (play && s.player.dir) p.dir = s.player.dir;
  }
  for (const r of s.towers) { const q = near(s2 ? s2.towers : [], r.ref); r.ref.x = lerp(r.x, q && q.x, f); r.ref.y = lerp(r.y, q && q.y, f); r.ref.hp = r.hp; if (play && r.dir) r.ref.dir = r.dir; }
  for (const r of s.enemies) {
    const e = r.ref, q = near(s2 ? s2.enemies : [], e);
    e.x = lerp(r.x, q && q.x, f); e.y = lerp(r.y, q && q.y, f); e.hp = r.hp; if (e.dead) { e.dead = false; e.hitT = 0; }
    e.rwPose = play ? r.face : null;   // 倒帶時怪物照那一刻的面向畫（js/render.js 的 monsterWalkFrame），倒著移動就像倒退走
  }
  G.enemies = [F.boss, ...s.enemies.map(r => r.ref)];   // 那一刻還不存在的怪物先拿掉；死掉的放回來
}
// 倒帶表演時：溫特、隊員有在移動就播走路動畫（面向是那一刻的方向，所以看起來是倒退走）
// 怪物的走路動畫由 js/render.js 照移動距離自己播，這裡不用管
function ffRwWalk(dt) {
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a) continue;
    const moved = a.rwLastX == null ? 0 : Math.hypot(a.x - a.rwLastX, a.y - a.rwLastY);
    a.rwLastX = a.x; a.rwLastY = a.y;
    a.gunT = 0; a.blinkTime = -1;   // 倒帶中不畫舉槍、不眨眼
    a.moving = dt > 0 && moved > .2;
    a.anim = a.moving ? (a.anim || 0) + dt : 0;
  }
}
// 倒帶結束：清掉倒退走用的暫存
function ffRwWalkEnd() {
  for (const a of [G.player, ...(G.towers || [])]) if (a) { a.rwLastX = a.rwLastY = null; a.moving = false; a.anim = 0; }
  for (const e of G.enemies || []) e.rwPose = null;
}
// ③ 退回：用最舊那一筆，再把不會退回的東西照規則處理
function ffRwApply(s) {
  const F = G.finalFight;
  ffRwShow(s);
  ffRwWalkEnd();
  const p = G.player;
  if (p && s.player) { p.swimRing = s.player.ring; p.navPath = null; p.moving = false; ffRwUnstick(p); }
  for (const r of s.towers) { const t = r.ref; t.swimRing = r.ring; t.navPath = null; t.navGoal = null; t.target = null; ffRwUnstick(t); }
  for (const r of s.enemies) { const e = r.ref; e.aiPath = null; e.aiGoal = null; e.target = null; e.knockT = 0; ffRwUnstick(e); }
  // 這段時間蓋的建築：拿掉，錢不還
  const removed = [];
  for (const o of [...(G.obstacles || [])]) if (o.playerBuilt && !o.isBase && !s.obstacles.has(o)) { o.lastHitBy = 'demolish'; if (typeof removeBarrier === 'function') removeBarrier(o); removed.push(o); }
  if (removed.length && typeof computeFlow === 'function') computeFlow();
  // 這段時間才倒下的屍體拿掉（怪物已經活回來了）
  if (G.fxCorpses) G.fxCorpses = G.fxCorpses.filter(c => s.corpses.has(c));
  F.shots = []; F.warns = []; F.phantoms = []; F.pearls = []; F.roots = []; F.hats = []; F.circles = []; F.dustz = []; F.fists = []; F.lobs = []; F.venoms = []; F.venomRoar = null; F.slows = []; F.slowRoar = null;   // 倒帶：幻影和還沒砸下來的東西都消失
  F.rwHist = []; F.rwTime = 0; F.rwClock = 0;
  const [lo, hi] = FINAL_FIGHT.rewind.every; F.rwT = lo + Math.random() * Math.max(0, hi - lo);
  F.rw = { phase: 'out', t: 0, slowK: FINAL_FIGHT.rewind.slowTo };   // 退回之後時間慢慢恢復正常
  if (typeof addShake === 'function') addShake(8);
  if (typeof sfxAt === 'function' && F.pos) sfxAt('bigBoom', F.pos.x, F.pos.y, .6, 'ff-rw-done');
  F.rwNotice = { at: performance.now() };   // 畫面中上方的小橫幅「時間被倒回了10秒前」（跟水位即將上升同一種，drawFinalFightScreen 畫）
  if (typeof updateHUD === 'function') updateHUD();
}
const FF_RW_NOTICE = { stay: 2.5, y: .2, freeze: '時間被凝結了', clock: .26 };   // freeze＝發動時的小橫幅字；clock＝倒帶時中間時鐘多大（畫面短邊的幾成，開場表演是 .16）   // 「時間被倒回了10秒前」小橫幅：顯示幾秒、在畫面高度的哪裡（.2＝從上面算 20%）
// 退回之後站在牆裡（例如懸崖已經變回牆）：推到旁邊站得住的地方
function ffRwUnstick(a) {
  if (!a) return;
  const [c, r] = cellAt(a.x, a.y);
  if (inGrid(c, r) && isWall(c, r)) { const q = ffNearestFree(a.x, a.y); if (q) { a.x = q.x; a.y = q.y; } }
}
// 收尾：灰色、時鐘慢慢退掉（每幀跑）
function ffRwOutStep(dt) {
  const F = G.finalFight, W = F && F.rw; if (!W || W.phase !== 'out') return;
  W.t += dt;
  F.gray = Math.max(0, .75 * (1 - W.t / .8)); F.clock = Math.max(0, 1 - W.t / .5);
  W.slowK = FINAL_FIGHT.rewind.slowTo + (1 - FINAL_FIGHT.rewind.slowTo) * Math.min(1, W.t / .8);
  if (W.t >= .8) { F.rw = null; F.gray = 0; F.clock = 0; F.clockAng = 0; }
}

// ---- 幻影 BOSS（階段 D）----
// 蛇王召喚以前打倒過的 BOSS 的幻影（半透明紫色），各放一招招牌招式，放完就消散：
//   鳥頭大隊長：地上畫出衝撞路線 → 直線衝過去，撞到的人扣血
//   珍珠大童：飄在空中，一直往目標附近砸珍珠（地上先出現影子圈）
//   絲瓜女王：踏地 → 地板裂開前＝目標腳下冒出藤蔓扎人；裂開後＝從天上垂下捲走／倒吊藤蔓（傳送藤蔓已拔掉）
// 一次幾隻：蛇王血多（lowAt 以上）隨機 few 隻、血少隨機 many 隻
const FF_PHANTOM_ART = {
  bird:   { img: 'images/monster/bird-head-elite/bird-head-side-BOSS.png', w: 150, h: 200, name: '鳥頭大隊長' },
  pearl:  { img: 'images/monster/pearl-elder/pearl-kid-angry.png', w: 208, h: 192, name: '珍珠大童', hover: 40 },
  loofah: { img: 'images/monster/loofah-queen/loofah-lady.png', stomp: 'images/monster/loofah-queen/loofah-lady-stomp.png', w: 200, h: 268, name: '絲瓜女王' },
};
const FF_PEARL_IMG = 'images/monster/pearl-elder/pearl.png';
const ffPhImgs = {};
// 幻影的圖：上面寫的是各 BOSS 的紫藍專用圖；不是困難難度就換回原本那隻怪物同檔名的圖（跟 BOSS 本人一樣，js/monster-data.js 的 bossArtDir）
const FF_BOSS_ORIGINAL_DIR = {
  'images/monster/bird-head-elite/': 'images/monster/bird-head/', 'images/monster/pearl-elder/': 'images/monster/pearl-kid/',
  'images/monster/loofah-queen/': 'images/monster/loofah-lady/', 'images/monster/banana-emperor/': 'images/monster/golden-banana-king/',
  'images/monster/gourd-king/': 'images/monster/gourd-monkey/', 'images/monster/moth-queen/': 'images/monster/人面蝶/',
  'images/monster/rat-king/': 'images/monster/burrowing-mouse/', 'images/monster/milkfish-king/': 'images/monster/milkfish-kid/',
  'images/monster/hangi-bao-big/': 'images/monster/Hangi-Bao/', 'images/monster/fish-king/': 'images/monster/fish-head/',
};
const ffBossArt = src => {
  if (typeof src !== 'string' || bossPurpleArt()) return src;
  const dir = Object.keys(FF_BOSS_ORIGINAL_DIR).find(d => src.startsWith(d));
  return dir ? FF_BOSS_ORIGINAL_DIR[dir] + src.slice(dir.length) : src;
};
function ffPhImg(src) { src = ffBossArt(src); if (!ffPhImgs[src]) { const im = new Image(); im.src = src; ffPhImgs[src] = im; } else if (!ffPhImgs[src].naturalWidth && typeof AssetGate !== 'undefined') AssetGate.need(ffPhImgs[src]); return ffPhImgs[src]; }   // 還在排隊：要畫了，插隊
// 紫色半透明的剪影（每張圖做一次存起來）
const ffGhostCache = new Map();
function ffGhost(src) {
  src = ffBossArt(src);   // 換成這個難度要用的圖（快取也照換過的路徑分開存）
  const im = ffPhImg(src); if (!im.complete || !im.naturalWidth) return null;
  if (ffGhostCache.has(src)) return ffGhostCache.get(src);
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .62; g.fillStyle = '#9a5cff'; g.fillRect(0, 0, cv.width, cv.height);
  ffGhostCache.set(src, cv);
  return cv;
}
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => { Object.values(FF_PHANTOM_ART).forEach(a => { ffPhImg(a.img); if (a.stomp) ffPhImg(a.stomp); }); ffPhImg(FF_PEARL_IMG); }, 'late');

// 幻影放招時播原本那隻 BOSS 的音效（音檔、音量在音效編輯器；叫聲用那隻 BOSS 的嗓音）
function phSfx(ph, name, gain = 1, voice = false, x = ph.x, y = ph.y) { if (typeof sfxAt === 'function') sfxAt(name, x, y, gain, 'ff-ph-' + name + '-' + Math.round(ph.seed * 100), voice); }
function ffPhantomStep(dt) {
  const F = G.finalFight, P = FINAL_FIGHT.phantom;
  if (!F.rw) {   // 倒帶預告中不召喚
    F.phT -= dt;
    if (F.phT <= 0) {
      const [lo, hi] = P.every; F.phT = lo + Math.random() * Math.max(0, hi - lo);
      const many = F.boss.hp / F.boss.maxhp < P.lowAt, [a, b] = many ? P.many : P.few;
      const alive = F.phantoms.filter(ph => !ph.ferry && ph.state !== 'out').length;   // 場上還在的幻影（上高台用的絲瓜女王不算）
      const n = Math.min(Math.round(a + Math.random() * Math.max(0, b - a)), Math.max(0, (P.max ?? 99) - alive));
      const kinds = ['bird', 'pearl', 'loofah', 'cap', 'banana', 'gourd', 'moth', 'rat', 'mk'];
      // 不連續叫到同一隻：剛剛叫過的、場上還在的都先排除（全部被排除時才放寬，只避開剛剛那隻）
      const pick = list => {
        const busy = F.phantoms.filter(ph => ph.state !== 'out').map(ph => ph.kind);
        let ok = list.filter(k => k !== F.lastPhKind && !busy.includes(k));
        if (!ok.length) ok = list.filter(k => k !== F.lastPhKind);
        if (!ok.length) ok = list;
        return ok[Math.floor(Math.random() * ok.length)];
      };
      for (let i = 0; i < n; i++) {
        const k = ffFlooded() && Math.random() < FINAL_FIGHT.waterChance ? pick(FF_WATER_KINDS) : pick(kinds);   // 淹水時：有機會叫水中幻影
        if (!ffSummon(k) && FF_WATER_KINDS.includes(k)) ffSummon(pick(kinds));   // 附近沒有深水：改叫陸地的
      }
    }
  }
  for (const ph of F.phantoms) ffPhantomTick(ph, dt);   // 幻影不受紫色寂靜礦的凍結圈影響（凍結圈只停我方）
  F.phantoms = F.phantoms.filter(ph => !ph.gone);
  ffPearlsStep(dt);
  ffRootsStep(dt);
  ffPhantomFx2Step(dt);   // 第二批的宮帽、魔法陣、鱗粉、拳頭
  ffLobsStep(dt);         // 虱目魚王吐的東西
  ffFloodMobsStep();      // 淹水時的水中怪物
}
// 召喚一隻：kind＝bird／pearl／loofah；opt.ferry＝舊的傳送藤蔓用（已拔掉，現在不會再傳）
function ffSummon(kind, opt = {}) {
  const F = G.finalFight, tg = ffTargets(); if (!tg.length) return null;
  const who = tg[Math.floor(Math.random() * tg.length)];
  const ph = { kind, t: 0, age: 0, state: 'in', x: who.x, y: who.y, who, flip: false, ferry: !!opt.ferry, seed: Math.random() * 10 };
  if (!ffPhantomPlace(ph, who)) return null;
  F.phantoms.push(ph);
  if (!ph.ferry) F.lastPhKind = kind;   // 記住剛剛叫的是哪一隻，下次不要再叫同一隻
  ffSigil(ph.x, ph.y);   // 地上出現時間魔法陣
  G.effects.push({ ring: true, x: ph.x, y: ph.y, r: 60, r2: 6, life: .45, life0: .45, color: '#b98bff' });   // 往內縮的光圈：從時間的縫隙裡被拉出來
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', ph.x, ph.y, .5, 'ff-ph-' + kind);
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 召喚了幻影' + FF_PHANTOM_ART[kind].name + '！', true);
  if (typeof finalBossThreat === 'function') finalBossThreat('random');   // 召喚幻影：其中一條蛇張嘴
  return ph;
}
// 幻影要站在哪裡（照種類）：算好放進 ph.x、ph.y；找不到地方回傳 false
function ffPhantomPlace(ph, who) {
  const kind = ph.kind;
  if (FF_BY_BOSS.includes(kind)) { if (!ffPlaceByBoss(ph)) return false; }   // 金蕉大王、絲瓜女王、人面蝶后：在蛇王旁邊放大範圍的招
  else if (FF_WATER_KINDS.includes(kind)) { if (!ffSummonPlace3(ph, who)) return false; }   // 水中幻影：從目標附近的深水冒出來
  else if (['cap', 'banana', 'gourd', 'rat'].includes(kind)) { if (!ffSummonPlace2(ph, who)) return false; }   // 第二批：各自的出現位置
  else if (kind === 'bird') {   // 從目標旁邊 dist 格外面衝過來：找一個中間沒有牆的方向
    const B = FINAL_FIGHT.pBird; let best = null;
    for (let k = 0; k < 16; k++) {
      const a = Math.random() * Math.PI * 2, sx = who.x + Math.cos(a) * B.dist * CELL, sy = who.y + Math.sin(a) * B.dist * CELL;
      if (ffLineClear(sx, sy, who.x, who.y)) { best = { sx, sy }; break; }
    }
    if (!best) return false;
    ph.x = best.sx; ph.y = best.sy;
  } else if (kind === 'mk') {   // 虱目魚王：站在目標 4～6 格外、看得到目標的陸地上（才有距離衝撞）
    let best = null;
    for (let k = 0; k < 24 && !best; k++) {
      const a = Math.random() * Math.PI * 2, d = (4 + Math.random() * 2) * CELL, x = who.x + Math.cos(a) * d, y = who.y + Math.sin(a) * d * .7, [cc, rr] = cellAt(x, y);
      if (!inGrid(cc, rr) || isWall(cc, rr) || (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(x, y)) || !ffLineClear(x, y, who.x, who.y)) continue;
      best = { x, y };
    }
    if (!best) return false;
    ph.x = best.x; ph.y = best.y;
  } else if (kind === 'pearl') {   // 飄在目標附近
    const a = Math.random() * Math.PI * 2; ph.x = who.x + Math.cos(a) * 3 * CELL; ph.y = who.y + Math.sin(a) * 2 * CELL;
  } else {   // 絲瓜女王：站在目標附近
    const a = Math.random() * Math.PI * 2; ph.x = who.x + Math.cos(a) * 2.5 * CELL; ph.y = who.y + Math.sin(a) * 1.5 * CELL;
  }
  if (!FF_WATER_KINDS.includes(kind)) ffPullNearBoss(ph, who);   // 太遠就拉回蛇王 near 格內（水中幻影在 ffSummonPlace3 就只找蛇王附近的水）
  const [c, r] = cellAt(ph.x, ph.y);
  if (kind !== 'pearl' && kind !== 'moth' && (!inGrid(c, r) || isWall(c, r))) { const q = ffNearestFree(ph.x, ph.y); if (!q) return false; ph.x = q.x; ph.y = q.y; }
  if (kind === 'mk' && typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(ph.x, ph.y)) return false;   // 虱目魚王只站在陸地上
  if (kind !== 'moth') ph.flip = who.x > ph.x;
  return true;
}
// ---- 金蕉大王、絲瓜女王：站在蛇王旁邊放招 ----
// 金蕉大王的魔法陣（半徑 BANANA_EMPEROR.circle 格）、絲瓜女王的藤蔓本來就是大範圍的招，不用走到目標旁邊，跟在蛇王左右就好
const FF_BY_BOSS = ['banana', 'loofah', 'moth'];   // 人面蝶后：在蛇王旁邊飛、大範圍撒粉（跟本體一樣，不衝向目標）
function ffPlaceByBoss(ph) {
  const F = G.finalFight, c = F && F.pos; if (!c) return false;
  const [d0, d1] = FINAL_FIGHT.phantom.byBoss || [2.5, 4];
  const now = Math.hypot(ph.x - c.x, ph.y - c.y);
  if (ph.stayPut && now >= d0 * CELL * .8 && now <= d1 * CELL * 1.2) return true;   // 已經站在蛇王旁邊：原地不動
  for (let k = 0; k < 24; k++) {
    const side = Math.random() < .5 ? -1 : 1, d = (d0 + Math.random() * (d1 - d0)) * CELL, a = (Math.random() * 2 - 1) * .8;   // 蛇王的左邊或右邊（不擋在蛇王正前方）
    const x = c.x + side * Math.cos(a) * d, y = c.y + Math.sin(a) * d * .6, [cc, rr] = cellAt(x, y);
    if (!inGrid(cc, rr) || isWall(cc, rr) || (typeof spawnInDeepWater === 'function' && spawnInDeepWater(cc, rr))) continue;
    ph.x = x; ph.y = y; return true;
  }
  return false;
}
// ---- 幻影走路的腳步聲、震動、揚灰：直接用原本那隻 BOSS 的腳步程式 ----
// 牠們不是假的影子，是從過去被拉過來的 BOSS，所以腳步是真的（音檔、音量、震動大小都在原本那隻 BOSS 的設定改）
//   鳥頭大隊長：沉重腳步＋震動＋揚灰（js/elite-bird-head.js）；順順宮主：大夯吉寶的腳步（js/elite-cap-king.js）；金蕉大王：沉重腳步（js/banana-emperor.js）
//   葫蘆猴王：拖行聲＋地上刮痕（js/gourd-monkey.js）；絲瓜女王：絲瓜女王的腳步聲（js/loofah-queen.js）；人面蝶后：拍翅膀聲；珍珠大童用飄的，沒有腳步
function ffPhFootstep(ph, moved, dt) {
  const f = ph.stepper || (ph.stepper = { x: ph.x, y: ph.y, ch: {}, be: {}, gm: {}, ckX: ph.x, ckY: ph.y, ckStep: 0 });   // 借原本腳步程式用的替身：只用到位置和計步
  f.x = ph.x; f.y = ph.y;
  // 原本那隻 BOSS 走路不會震的（葫蘆猴王、絲瓜女王）：每走 walkEvery 像素震一下（phantom.walkShake）
  if (ph.kind === 'gourd' || ph.kind === 'loofah') { const P = FINAL_FIGHT.phantom; f.wsD = (f.wsD || 0) + moved; if (f.wsD >= P.walkEvery) { f.wsD %= P.walkEvery; ffPhShake(ph, P.walkShake); G.effects.push({ ring: true, x: ph.x, y: ph.y + 12, r: 6, r2: 30, life: .28, life0: .28, color: '#b9b2a2' }); } }
  if (ph.kind === 'mk') { ffMkFootstep(ph, f, moved); return; }
  try {
    if (ph.kind === 'bird' && typeof eliteBirdFootsteps === 'function') eliteBirdFootsteps(f, moved, false);
    else if (ph.kind === 'cap' && typeof capKingBigSteps === 'function') capKingBigSteps(f);
    else if (ph.kind === 'banana' && typeof beFootsteps === 'function') beFootsteps(f, moved);
    else if (ph.kind === 'gourd' && typeof gourdDragTrail === 'function') gourdDragTrail(f, moved);
    else if (ph.kind === 'loofah' && typeof LOOFAH !== 'undefined' && typeof LOOFAH_QUEEN !== 'undefined') {   // 跟 stepLoofahQueen 一樣：體型大，步子跨得遠
      f.ls = (f.ls || 0) + moved;
      if (f.ls >= LOOFAH.stepEvery * LOOFAH_QUEEN.scale * .6) { f.ls = 0; if (typeof sfxAt === 'function') sfxAt('loofahStep', ph.x, ph.y, .8, 'loofah-queen-step'); }
    } else if (ph.kind === 'moth' && typeof MOTH_BOSS !== 'undefined') {   // 跟人面蝶后一樣：一頓一頓地拍翅膀
      if ((f.flapT = (f.flapT || 0) - dt) <= 0) {
        const E = MOTH_BOSS.flight.flapEvery; f.flapT = E[0] + Math.random() * (E[1] - E[0]);
        if (typeof sfxAt === 'function') sfxAt('mothFlap', ph.x, ph.y, MOTH_BOSS.sound.flap, 'moth-boss-flap');
      }
    }
  } catch (err) { console.warn('幻影腳步失敗', ph.kind, err); }
}
// 幻影踩一步的畫面震動：離溫特越近越大（跟所有 BOSS 共用的震動距離，js/combat-feel.js 的 BOSS_SHAKE）
function ffPhShake(ph, amt) {
  const p = G.player; if (!p || !(amt > 0) || typeof addShake !== 'function') return;
  const d = Math.hypot(p.x - ph.x, p.y - ph.y) / CELL, R = typeof bossShakeRange === 'function' ? bossShakeRange() : 18, k = 1 - d / R;
  if (d < R) addShake(amt * (.2 + .8 * k * k));
}
// 虱目魚王的腳步（跟 js/milkfish-king.js 的 mkFootsteps 一樣：每 stepEvery 像素踩一步，震動照怪物編輯器「虱目魚王」的 stepShake、地上小裂痕、揚灰、腳步聲）
function ffMkFootstep(ph, f, moved) {
  if (typeof MILKFISH_KING_FX === 'undefined' || !(moved > 0)) return;
  const F = MILKFISH_KING_FX; f.mkD = (f.mkD || 0) + moved;
  if (f.mkD < F.stepEvery) return;
  f.mkD %= F.stepEvery;
  const m = typeof ACTIVE_MONSTERS !== 'undefined' && ACTIVE_MONSTERS.find(x => x.id === 'milkfish_king');
  ffPhShake(ph, (m && m.mfKing && m.mfKing.stepShake) || 6);
  G.effects.push({ ring: true, x: ph.x, y: ph.y + 14, r: 6, r2: 48, life: .32, life0: .32, color: '#b9b2a2' });
  if (typeof rockBurstFx === 'function' && typeof ELITE_BIRD !== 'undefined') rockBurstFx(ph.x, ph.y + 14, ELITE_BIRD.runDust);
  (G.eliteCracks = G.eliteCracks || []).push({ size: .42, x: ph.x + (Math.random() * 2 - 1) * 8, y: ph.y + 14, at: performance.now() / 1000, rot: (Math.random() * 2 - 1) * .5, flip: Math.random() < .5 });
  if (G.eliteCracks.length > 40) G.eliteCracks.shift();
  if (typeof sfxAt === 'function') sfxAt('milkfishKingStep', ph.x, ph.y, 1.2, 'ff-mk-step');
}
// 幻影出現的位置離蛇王超過 phantom.near 格：沿著「蛇王 → 那個位置」的線拉回到 near 格的地方
function ffPullNearBoss(ph, who) {
  const F = G.finalFight, c = F && F.pos; if (!c) return;
  const R = (FINAL_FIGHT.phantom.near || 999) * CELL, dx = ph.x - c.x, dy = ph.y - c.y, d = Math.hypot(dx, dy);
  if (d <= R) return;
  ph.x = c.x + dx / d * R; ph.y = c.y + dy / d * R;
}
function ffLineClear(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (CELL / 2));
  for (let i = 0; i <= n; i++) { const [c, r] = cellAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (!inGrid(c, r) || isWall(c, r)) return false; }
  return true;
}
function ffPhantomTick(ph, dt) {
  const P = FINAL_FIGHT.phantom; ph.t += dt; ph.age = (ph.age || 0) + dt;
  if (ph.state === 'in') { if (ph.t >= P.fade) { ph.state = 'act'; ph.t = 0; ffPhantomStart(ph); } return; }
  if (ph.state === 'out') { if (ph.t >= P.fade) ph.gone = true; return; }
  if (ph.state === 'rest') { ffPhRestTick(ph, dt); return; }   // 放完一招：移動到新位置
  if (!ph.ferry && ph.age > (P.stay || 0) + 4) { ffPhVanish(ph); return; }   // 保險：招式卡住也一定會消失
  if (ph.kind === 'bird') ffBirdTick(ph, dt);
  else if (ph.kind === 'pearl') ffPearlTick(ph, dt);
  else if (ph.kind === 'loofah') ffLoofahTick(ph, dt);
  else if (FF_WATER_KINDS.includes(ph.kind)) ffPhantomTick3(ph, dt);   // 水中幻影
  else ffPhantomTick2(ph, dt);   // 第二批
}
// 一招放完：復活時間還夠就休息一下、換個位置再出招；時間到了就碎掉消失
const ffPhOut = ph => {
  const P = FINAL_FIGHT.phantom;
  if (!ph.ferry && ph.state === 'act' && (ph.age || 0) < (P.stay || 0) - 1.5) { ffPhRest(ph); return; }
  ffPhVanish(ph);
};
function ffPhVanish(ph) {
  if (ph.state === 'out') return;
  ph.state = 'out'; ph.t = 0;
  if (ph.ferry) return;
  // 復活的時間用完：像時間碎掉一樣，光圈往外散開、冒出紫色碎霧
  const y = ph.y - (ffPhArt(ph.kind)?.h || 120) * .45;
  G.effects.push({ ring: true, x: ph.x, y, r: 8, r2: 110, life: .55, life0: .55, color: '#c9a2ff' });
  G.effects.push({ ring: true, x: ph.x, y, r: 4, r2: 60, life: .35, life0: .35, color: '#ffffff' });
  if (typeof pushCorrosionMist === 'function') for (let i = 0; i < 6; i++) pushCorrosionMist(ph.x + (Math.random() * 2 - 1) * 30, y + (Math.random() * 2 - 1) * 40, (Math.random() * 2 - 1) * 30, -15 - Math.random() * 20);
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', ph.x, ph.y, .35, 'ff-ph-out');
}
function ffPhRest(ph) {
  const [lo, hi] = FINAL_FIGHT.phantom.rest || [1.2, 2.2];
  ph.state = 'rest'; ph.t = 0; ph.restT = lo + Math.random() * Math.max(0, hi - lo); ph.next = null; ph.retry = 0;
}
// 決定下一招的目標和位置（還沒移動過去）
function ffPhPlanNext(ph) {
  const tg = ffTargets(); if (!tg.length) return;
  const who = tg[Math.floor(Math.random() * tg.length)];
  const nx = { kind: ph.kind, t: 0, age: ph.age, state: 'act', x: who.x, y: who.y, who, flip: ph.flip, ferry: false, seed: ph.seed };
  if (FF_BY_BOSS.includes(ph.kind)) { nx.x = ph.x; nx.y = ph.y; nx.stayPut = true; }   // 金蕉大王、絲瓜女王：已經站在蛇王旁邊就原地再放一招
  if (ffPhantomPlace(nx, who)) { ph.next = nx; ph.from = { x: ph.x, y: ph.y }; ph.t = 0; }
}
function ffPhRestTick(ph, dt) {
  const P = FINAL_FIGHT.phantom, F = G.finalFight;
  if (FF_WATER_KINDS.includes(ph.kind) && !ffFlooded()) { ffPhVanish(ph); return; }   // 水退了：水中幻影跟著消失
  if (ph.age >= (P.stay || 0) - .5) { ffPhVanish(ph); return; }
  if (ph.kind === 'moth') ffMothHover(ph, dt);   // 人面蝶后：休息時也一直在飛
  if (!ph.next) {   // 還沒找到下一個目標（範圍內沒人）：每 0.5 秒再找一次
    if ((ph.retry -= dt) <= 0) { ph.retry = .5; ffPhPlanNext(ph); }
    return;
  }
  const n = ph.next, S = ffPhSpec(ph.kind);
  if (ph.kind === 'moth') {   // 人面蝶后：新的位置當成繞圈的中心，從現在的位置飛過去（ffMothHover）
    if (ph.t < ph.restT) return;
    n.cx = n.x; n.cy = n.y; n.x = ph.x; n.y = ph.y; n.orb = ph.orb; n.stepper = ph.stepper;
  } else if (S) {   // 有原本那隻 BOSS 的資料：用一樣的走路速度走過去（走路圖在畫的時候照走過的距離換）
    const dx = n.x - ph.x, dy = n.y - ph.y, d = Math.hypot(dx, dy), step = S.speed * dt;
    if (d > step) {   // 一步一步走過去（走多久都照原本的速度，不會閃現）
      ph.x += dx / d * step; ph.y += dy / d * step; ph.walkDist = (ph.walkDist || 0) + step; ph.walking = true;
      ph.walkUp = dy < -Math.abs(dx) * .3 ? true : dy > Math.abs(dx) * .3 ? false : !!ph.walkUp;   // 往畫面上方走：有背面走路圖的（鳥頭大隊長）露出背面
      if (Math.abs(dx) > 1 && ph.kind !== 'moth') ph.flip = dx > 0;
      ffPhFootstep(ph, step, dt);   // 原本那隻 BOSS 的腳步聲、震動、揚灰
      return;
    }
    ph.x = n.x; ph.y = n.y; ph.walking = false;
    if (ph.t < ph.restT) return;   // 很近的話：站一下，湊滿 rest 秒再出招
  } else {   // 沒有原本的走路資料（老鼠王的拳頭、水中幻影）：照舊慢慢飄過去
    const k = Math.min(1, ph.t / ph.restT), e = ffEase(k);
    ph.x = ph.from.x + (n.x - ph.from.x) * e; ph.y = ph.from.y + (n.y - ph.from.y) * e;
    if (Math.abs(n.x - ph.from.x) > 4 && ph.kind !== 'moth') ph.flip = n.x > ph.from.x;
    if (k < 1) return;
  }
  // 到了：換成新的一招（招式用到的計時、狀態都重新開始）
  n.age = ph.age; n.t = 0; n.state = 'act';
  if (ph.kind !== 'moth' && n.who) n.flip = n.who.x > n.x;
  const i = F.phantoms.indexOf(ph); if (i < 0) return;
  F.phantoms[i] = n;
  ffPhantomStart(n);
}
// 幻影現在多不透明：出現、消失時淡入淡出；復活時間剩 2 秒時一閃一閃（快消失了）
function ffPhFade(ph) {
  const P = FINAL_FIGHT.phantom;
  if (ph.state === 'in') return Math.min(1, ph.t / P.fade);
  if (ph.state === 'out') return Math.max(0, 1 - ph.t / P.fade);
  if (!ph.ferry && (P.stay || 0) - (ph.age || 0) < 2) return .35 + .65 * Math.abs(Math.sin(performance.now() / 1000 * 9));
  return 1;
}
function ffPhantomStart(ph) {
  if (ph.kind === 'bird') {   // 衝撞路線：從自己這邊穿過目標，再往前延伸到撞牆或最遠 len 格
    const B = FINAL_FIGHT.pBird, tx = ph.who.x, ty = ph.who.y, a = Math.atan2(ty - ph.y, tx - ph.x);
    let len = Math.hypot(tx - ph.x, ty - ph.y);
    while (len < B.dist * CELL * 2 && ffLineClear(ph.x, ph.y, ph.x + Math.cos(a) * (len + CELL / 2), ph.y + Math.sin(a) * (len + CELL / 2))) len += CELL / 2;
    ph.a = a; ph.len = len; ph.x0 = ph.x; ph.y0 = ph.y; ph.hit = new Set(); ph.flip = Math.cos(a) > 0;
    phSfx(ph, 'eliteScream', 1.6, 'ELITE_BIRD');   // 跟鳥頭大隊長一樣：衝撞前尖叫
  } else if (ph.kind === 'pearl') { ph.dropT = 0; ph.bigT = .6; }
  else if (FF_WATER_KINDS.includes(ph.kind)) ffPhantomStart3(ph);   // 水中幻影
  else if (ph.kind !== 'loofah') ffPhantomStart2(ph);   // 第二批
}
function ffBirdTick(ph, dt) {
  const B = FINAL_FIGHT.pBird;
  if (ph.t < B.aim) return;   // 預告：路線紅色、身體發抖（畫的時候處理）
  const k = Math.min(1, (ph.t - B.aim) * B.speed / ph.len);
  const px = ph.x, py = ph.y;
  ph.x = ph.x0 + Math.cos(ph.a) * ph.len * k; ph.y = ph.y0 + Math.sin(ph.a) * ph.len * k;
  ph.walkDist = (ph.walkDist || 0) + Math.hypot(ph.x - px, ph.y - py); ph.charging = k < 1;   // 衝撞是用跑的：照跑過的距離換跑步圖（ffPhWalkFrame）
  ph.walkUp = Math.sin(ph.a) < -Math.abs(Math.cos(ph.a)) * .3;   // 往畫面上方衝：露出背面（跟鳥頭大隊長本尊一樣）
  const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(B.damage, true) : B.damage, R = B.lane / 2;
  const near = a => { const t = Math.max(0, Math.min(1, ((a.x - px) * (ph.x - px) + (a.y - py) * (ph.y - py)) / (Math.hypot(ph.x - px, ph.y - py) ** 2 || 1))); return Math.hypot(a.x - (px + (ph.x - px) * t), a.y - (py + (ph.y - py) * t)) <= R; };
  // 跟鳥頭大隊長一樣：穿過路線上的每一個人，各撞一次、往衝的方向撞飛（js/bird-head.js 的 knockActor）
  const hit = a => { ph.hit.add(a); if (typeof knockActor === 'function') knockActor(a, Math.cos(ph.a), Math.sin(ph.a), B.knock * CELL);
    if (typeof spawnChargeImpact === 'function') spawnChargeImpact({ x: ph.x, y: ph.y, ch: { dir: { x: Math.cos(ph.a), y: Math.sin(ph.a) } } }, a); else phSfx(ph, 'knock2', 1, false, a.x, a.y); };   // 跟鳥頭大隊長一樣的撞擊特效（js/bird-head.js，含撞擊聲）
  ph.stepT = (ph.stepT || 0) - dt; if (ph.stepT <= 0) { ph.stepT = 2 * 20 / Math.max(1, FINAL_FIGHT.pBird.speed); phSfx(ph, 'eliteStep', .9); }   /* 腳步聲跟跑步圖對齊：每跑兩張圖（40 像素）踩一步，衝得慢腳步也慢 */   // 衝撞中沉重的腳步聲
  const p = G.player;
  if (p && p.hp > 0 && !ph.hit.has(p) && near(p)) { hit(p); ffHitPlayer(p, dmg, '幻影鳥頭大隊長的衝撞'); }
  for (const t of G.towers || []) if (t.hp > 0 && !ph.hit.has(t) && near(t)) { hit(t); ffHitSentry(t, dmg); }
  if (Math.random() < dt * 20 && typeof rockBurstFx === 'function') rockBurstFx(ph.x, ph.y, { rocks: 1, speed: [30, 80], up: [60, 120], dust: 1, size: .6 });
  if (k >= 1) { if (typeof nearbyImpact === 'function') nearbyImpact(ph.x, ph.y, 6, .04); ffPhOut(ph); }
}
function ffPearlTick(ph, dt) {
  // 跟珍珠大童閉殼時一樣：從天上降大小珍珠（js/pearl-elder.js 的 pushPearlFall：地上先出現陰影圈；
  // 大珍珠會留在場上當掩體、擋子彈，可以推；小珍珠砸下來散出小滾珠，踩到會滑倒）
  const Q = FINAL_FIGHT.pPearl;
  if (ph.t >= Q.time) { ffPhOut(ph); return; }
  const tg = ffTargets(), pick = () => tg.length ? tg[Math.floor(Math.random() * tg.length)] : ph;
  ph.dropT -= dt; ph.bigT -= dt;
  const drop = big => {
    const w = pick(), s = typeof pearlFallSpot === 'function' ? pearlFallSpot(w, 0, Q.spread, big) : null;
    if (typeof pushPearlFall === 'function') pushPearlFall(s ? s.x : w.x, s ? s.y : w.y, big);
  };
  if (ph.dropT <= 0) { ph.dropT = Q.every; drop(false); }
  if (ph.bigT <= 0) { ph.bigT = Q.bigEvery; drop(true); }
}
function ffPearlsStep(dt) { /* 珍珠改用珍珠大童原本那套（js/pearl-elder.js 的 G.pearlFalls），這裡不用再算 */ }
function ffLoofahTick(ph, dt) {
  const L = FINAL_FIGHT.pLoofah, F = G.finalFight;
  if (!ph.stomped && ph.t >= L.stomp) {
    ph.stomped = true; phSfx(ph, 'loofahStomp', 1.4); phSfx(ph, 'loofahVine', .9);   // 跟絲瓜女王一樣：踏地、藤蔓垂下來
    if (typeof lqStompFx === 'function') lqStompFx({ x: ph.x, y: ph.y }); else if (typeof rockBurstFx === 'function') rockBurstFx(ph.x, ph.y, { rocks: 8, speed: [50, 140], up: [100, 200], dust: 6, dustRise: 2, size: 1 });   // 跟絲瓜女王一樣的重踏特效（js/loofah-queen.js）
    ffDropLoofahVines(ph);   // 跟絲瓜女王一樣，踏地從天上垂下捲走藤蔓、倒吊藤蔓
  }
  if (ph.t >= L.stay) ffPhOut(ph);
}
// 跟絲瓜女王踏地一樣：從天上垂下藤蔓（js/vines.js）——幾條瞄準我方站的地方，其他落在她身邊
//   捲走藤蔓：碰到的人被捲上去，過一會兒丟回附近地面（摔一下、暈一下）
//   倒吊藤蔓：隊友碰到會被倒吊在半空中，溫特要開槍打斷才救得下來
function ffDropLoofahVines(ph) {
  const L = FINAL_FIGHT.pLoofah; if (!G.vines) return;
  const tg = [G.player, ...(G.towers || [])].filter(a => a && a.hp > 0), used = [];
  const free = (c, r) => inGrid(c, r) && !isWall(c, r) && !(typeof spawnInDeepWater === 'function' && spawnInDeepWater(c, r)) && used.every(([a, b]) => Math.abs(a - c) + Math.abs(b - r) > 1);
  for (let i = 0; i < Math.max(1, Math.round(L.count)); i++) {
    let cell = null;
    if (i < L.aimed && tg.length) { const w = tg[i % tg.length]; cell = cellAt(w.x, w.y); if (!free(...cell)) cell = null; }
    for (let n = 0; !cell && n < 20; n++) { const a = Math.random() * Math.PI * 2, d = (1 + Math.random() * (L.near - 1)) * CELL, c2 = cellAt(ph.x + Math.cos(a) * d, ph.y + Math.sin(a) * d); if (free(...c2)) cell = c2; }
    if (!cell) continue;
    used.push(cell);
    const [x, cy] = center(cell[0], cell[1]);
    G.vines.push({ c: cell[0], r: cell[1], x, y: cy + 6, kind: Math.random() < L.hangChance ? 'hang' : 'toss', state: 'descend', t: 0, len: 0, seed: Math.random() * 10, twitch: 0, ffTemp: true, ffLeft: L.vineLife });
  }
}
function ffRootsStep(dt) { /* 絲瓜女王改用原本的垂吊藤蔓（ffDropLoofahVines），這裡不用再算 */ }
// 畫幻影和它們的招式（黑幕上面，暗處也看得到）
function ffDrawPhantoms(ctx) {
  const F = G.finalFight, P = FINAL_FIGHT.phantom, now = performance.now() / 1000;
  // 珍珠：影子圈越來越大，最後看得到珍珠掉下來
  for (const pl of F.pearls) {
    const k = Math.min(1, pl.t / pl.warn), R = pl.big ? FINAL_FIGHT.pPearl.bigR : FINAL_FIGHT.pPearl.r;
    ctx.globalAlpha = .2 + .3 * k; ctx.fillStyle = '#2a0c40'; ctx.beginPath(); ctx.ellipse(pl.x, pl.y, R * k, R * .5 * k, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .6; ctx.strokeStyle = '#c99bff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(pl.x, pl.y, R, R * .5, 0, 0, Math.PI * 2); ctx.stroke();
    const fall = .45, ft = pl.warn - pl.t;
    if (ft < fall) { const im = ffGhost(FF_PEARL_IMG), s = pl.big ? 36 : 22, z = ft / fall * 260; if (im) { ctx.globalAlpha = .9; ctx.drawImage(im, pl.x - s / 2, pl.y - s - z, s, s); } }
  }
  // 絲瓜女王的藤蔓：地上綠色圈預告 → 冒出來
  for (const r of F.roots) {
    const L = FINAL_FIGHT.pLoofah, k = Math.min(1, r.t / L.warn);
    if (!r.hit) { ctx.globalAlpha = .25 + .3 * k; ctx.strokeStyle = '#7bd35a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, L.r * k, L.r * .5 * k, 0, 0, Math.PI * 2); ctx.stroke(); }
    else { const h = Math.min(1, (r.t - L.warn) / .15) * (1 - Math.max(0, (r.t - L.warn - .4) / .3)); ctx.globalAlpha = .85; ctx.strokeStyle = '#4f9a34'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .35, x = r.x + (i - 2) * 8; ctx.beginPath(); ctx.moveTo(x, r.y); ctx.lineTo(x + Math.cos(a) * 34 * h, r.y + Math.sin(a) * 34 * h); ctx.stroke(); } }
  }
  for (const ph of F.phantoms) {
    if (!['bird', 'pearl', 'loofah'].includes(ph.kind)) continue;   // 第二批由 ffDrawPhantoms2 畫
    const art = ffPhArt(ph.kind), a = ffPhFade(ph);   // 大小＝原本那隻 BOSS 的大小
    // 鳥頭大隊長的衝撞路線
    if (ph.kind === 'bird' && ph.state === 'act' && ph.t < FINAL_FIGHT.pBird.aim && ph.len) {
      const k = ph.t / FINAL_FIGHT.pBird.aim, W = FINAL_FIGHT.pBird.lane;
      ctx.save(); ctx.translate(ph.x0, ph.y0); ctx.rotate(ph.a);
      ctx.globalAlpha = .15 + .25 * k; ctx.fillStyle = '#ff3a5a'; ctx.fillRect(0, -W / 2, ph.len, W);
      ctx.globalAlpha = .7; ctx.fillStyle = '#ff8aa0'; ctx.fillRect(0, -W / 2, ph.len * k, 2); ctx.fillRect(0, W / 2 - 2, ph.len * k, 2);
      ctx.restore();
    }
    let src = ph.kind === 'loofah' && ph.state === 'act' && ph.t > FINAL_FIGHT.pLoofah.stomp * .6 && ph.t < FINAL_FIGHT.pLoofah.stomp + .4 ? art.stomp : art.img;
    let flip = ph.flip;
    const wf = ffPhWalkFrame(ph); if (wf) { src = wf.src; flip = wf.flip; }   // 走路中：換原本那隻 BOSS 的走路圖
    const im = ffGhost(src); if (!im) continue;
    const dw = wf && wf.natural && im.height ? art.h * im.width / im.height : art.w;   // 背面圖照原圖比例（不要被撐寬）
    const shake = ph.kind === 'bird' && ph.state === 'act' && ph.t < FINAL_FIGHT.pBird.aim ? (Math.random() * 2 - 1) * 2.5 : 0;
    const lift = art.hover ? art.hover + Math.sin(now * 2 + ph.seed) * 6 : 0;
    const flick = .85 + .15 * Math.sin(now * 13 + ph.seed);   // 幻影一閃一閃
    ctx.globalAlpha = .25 * a; ctx.fillStyle = '#1a0828'; ctx.beginPath(); ctx.ellipse(ph.x, ph.y + 4, art.w * .3, art.w * .08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(ph.x + shake, ph.y - lift); if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = P.alpha * a * flick; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -dw / 2, -art.h, dw, art.h);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .18 * a * flick; ctx.drawImage(im, -dw / 2, -art.h, dw, art.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---- 幻影 BOSS 第二批：順順宮主、金蕉大王、葫蘆猴王、人面蝶后、花蓮老鼠王 ----
//   順順宮主：朝目標丟出一排大宮帽（迴力鏢），飛出去再飛回來，來回都會打到人
//   金蕉大王：施法，目標腳下出現紅色魔法陣，時間到爆開；同時從天上灑香蕉皮（踩到會滑倒，用金蕉王那套）
//   葫蘆猴王：跳到天上看不見，地上的影子跟著目標跑，鎖定後泰山壓頂砸下來
//   人面蝶后：從一邊飛到另一邊，沿路灑下紫色鱗粉，站在鱗粉裡會一直扣血
//   花蓮老鼠王：目標腳下的地面隆起（預告），大拳頭從地底衝出來
Object.assign(FF_PHANTOM_ART, {
  cap:    { img: 'images/monster/hangi-bao-big/hangi-bao.png', w: 208, h: 208, name: '順順宮主' },
  banana: { img: 'images/monster/banana-emperor/golden-banana-king-front.png', cast: 'images/monster/banana-emperor/golden-banana-king-cast-02.png', w: 138, h: 253, name: '金蕉大王' },
  gourd:  { img: 'images/monster/gourd-king/gourd-monkey-front.png', squash: 'images/monster/gourd-king/gourd-monkey-squash.png', w: 140, h: 220, name: '葫蘆猴王' },
  moth:   { img: 'images/monster/moth-queen/怪物 人面蝶01.png', flap: ['images/monster/moth-queen/怪物 人面蝶01.png', 'images/monster/moth-queen/怪物 人面蝶02.png'], w: 352, h: 270, name: '人面蝶后', hover: 70 },   // flap：翅膀兩張圖輪流換（蝶后的圖）
  rat:    { img: 'images/monster/rat-king/left-fist.png', w: 165, h: 135, name: '花蓮老鼠王', noBody: true },
});
const FF_CAP_IMG = 'images/monster/Hangi-Bao/shunshun-cap-small.png';   // 跟順順宮主丟的帽子同一張（小宮帽，再放大 capSpread.scale 倍）
// 幻影宮帽放大幾倍＝順順宮主丟帽子的放大倍率（js/elite-cap-king.js 的 CAP_KING.big.capSpread.scale）× pCap.size
function ffCapScale() {
  const sp = typeof CAP_KING !== 'undefined' && CAP_KING.big && CAP_KING.big.capSpread;
  return (sp ? sp.scale : 1.8) * (FINAL_FIGHT.pCap.size || 1);
}
// ---- 幻影的大小、走路速度、走路圖：直接照原本那隻 BOSS（改原本 BOSS 的設定，幻影也跟著變）----
//   大小＝原型怪物的寬高 × BOSS 的放大倍率；速度＝原型怪物的速度 × BOSS 的速度倍率；走路圖＝原型怪物的走路圖換到 BOSS 的圖資料夾
//   id：原型怪物（data/monsters.js）；boss：BOSS 的設定；speed：速度倍率怎麼算（跟那隻 BOSS 的程式一樣）；stride：走幾像素換一張走路圖
//   noWalk：沒有走路圖（珍珠大童用飄的、人面蝶后照舊拍翅膀）
const FF_PH_ORIGIN = {
  bird:   { id: 'bird_head',            boss: () => typeof ELITE_BIRD !== 'undefined' && ELITE_BIRD,         speed: B => B.speedMul },
  cap:    { id: 'hangi_bao',            boss: () => typeof CAP_KING !== 'undefined' && CAP_KING.big,         speed: B => B.speedMul, stride: B => B.walkStride },
  loofah: { id: 'loofah_lady',          boss: () => typeof LOOFAH_QUEEN !== 'undefined' && LOOFAH_QUEEN,     speed: B => 1 / (B.slow || 1) },
  banana: { id: 'golden_banana_king',   boss: () => typeof BANANA_EMPEROR !== 'undefined' && BANANA_EMPEROR, speed: B => B.wander.speed, stride: B => B.step.every / 2 },
  gourd:  { id: 'gourd_monkey',         boss: () => typeof GOURD_KING !== 'undefined' && GOURD_KING,         speed: B => B.speedMul },
  pearl:  { id: 'pearl_kid',            boss: () => typeof PEARL_ELDER !== 'undefined' && PEARL_ELDER,       speed: B => B.speedMul, noWalk: true },
  moth:   { id: 'human_face_butterfly', boss: () => typeof MOTH_BOSS !== 'undefined' && MOTH_BOSS,           speed: B => B.speedMul, noWalk: true },
  mk:     { id: 'milkfish_king',        boss: () => typeof MILKFISH_KING_FX !== 'undefined' && { scale: 1 },  speed: () => 1, stride: () => MILKFISH_KING_FX.stepEvery },   // 虱目魚王本來就是自己一隻怪物（不是放大的）
};
function ffPhSpec(kind) {
  const O = FF_PH_ORIGIN[kind]; if (!O) return null;
  const m = typeof ACTIVE_MONSTERS !== 'undefined' && ACTIVE_MONSTERS.find(x => x.id === O.id), B = O.boss();
  if (!m || !B) return null;
  const artDir = bossArtDir(B.artDir);   // 走路圖只有困難難度換成紫藍專用圖
  const swap = f => artDir && typeof f === 'string' ? artDir + f.split('/').pop() : f;
  const walk = O.noWalk ? null : ((m.frames && m.frames.walkFront) || []).map(swap);
  const walkBack = O.noWalk || !(m.frames && m.frames.walkBack) ? null : m.frames.walkBack.map(swap);   // 背面走路圖（鳥頭大隊長往上走時用）
  if (walk) walk.forEach(ffPhImg);   // 先載好
  if (walkBack) walkBack.forEach(ffPhImg);
  return { w: Math.round(m.width * B.scale), h: Math.round(m.height * B.scale), speed: m.speed * O.speed(B), stride: (O.stride && O.stride(B)) || 10, walk, walkBack, backFacing: m.frames && m.frames.backFacing, walkFacing: (m.frames && m.frames.walkFacing) || m.walkFacing };
}
// 畫幻影用的圖片資料：大小換成原本那隻 BOSS 的大小（沒有原本資料的照 FF_PHANTOM_ART）
function ffPhArt(kind) {
  const art = FF_PHANTOM_ART[kind], S = art && ffPhSpec(kind);
  return S ? Object.assign({}, art, { w: S.w, h: S.h }) : art;
}
// 走路中要畫哪一張走路圖：照走過的距離換（跟原本那隻 BOSS 一樣）；圖還沒載好、不是走路中就回傳 null
function ffPhWalkFrame(ph) {
  const charge = ph.kind === 'bird' && ph.state === 'act' && ph.charging;   // 鳥頭大隊長衝撞：用跑的
  if (!(ph.state === 'rest' && ph.walking) && !charge && !(ph.kind === 'mk' && ph.mk && ph.mk.step === 'run')) return null;   // 虱目魚王衝撞時也是跑步（走路圖）
  const S = ffPhSpec(ph.kind); if (!S || !S.walk || !S.walk.length) return null;
  const back = ph.walkUp && S.walkBack && S.walkBack.length, list = back ? S.walkBack : S.walk;
  const stride = charge ? 20 : S.stride;   // 衝刺時步伐大一點（跟鳥頭大隊長本尊一樣，js/render.js）
  const src = list[Math.floor((ph.walkDist || 0) / stride) % list.length];
  if (!ffGhost(src)) return null;
  if (back) return { src, flip: ph.flip === (S.backFacing === 'left'), natural: true };   // 背面圖比正面窄：照原圖比例畫
  return { src, flip: S.walkFacing ? ph.flip === (S.walkFacing === 'left') : false };   // 走路圖朝左的（金蕉大王）往右走才翻；正面走路圖不翻
}
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => { Object.values(FF_PHANTOM_ART).forEach(a => { ffPhImg(a.img); if (a.cast) ffPhImg(a.cast); if (a.squash) ffPhImg(a.squash); (a.flap || []).forEach(ffPhImg); }); ffPhImg(FF_CAP_IMG); }, 'late');
const FF_RAT_ART = { crack: 'images/monster/burrowing-mouse/hole-appear.png', hole: 'images/monster/burrowing-mouse/hole.png' };   // 老鼠王的土堆裂開、地洞（跟花蓮老鼠一樣的圖）
Object.values(FF_RAT_ART).forEach(ffPhImg);

// 出現的位置（ffSummon 呼叫）：回傳 false＝這次叫不出來
function ffSummonPlace2(ph, who) {
  const away = (d, dy = .6) => { const a = Math.random() * Math.PI * 2; ph.x = who.x + Math.cos(a) * d * CELL; ph.y = who.y + Math.sin(a) * d * CELL * dy; };
  if (ph.kind === 'cap') away(4.5);
  else if (ph.kind === 'banana') away(3.5);
  else if (ph.kind === 'gourd') { ph.x = who.x; ph.y = who.y - CELL * 2; }
  else if (ph.kind === 'rat') { ph.x = who.x; ph.y = who.y; }
  return true;
}
function ffPhantomStart2(ph) {
  const F = G.finalFight;
  if (ph.kind === 'mk') { ffMkStart(ph); return; }
  if (ph.kind === 'cap') {   // 朝目標丟出一排帽子
    const C = FINAL_FIGHT.pCap, a0 = Math.atan2(ph.who.y - ph.y, ph.who.x - ph.x), n = Math.max(1, Math.round(C.count));
    for (let i = 0; i < n; i++) { const a = a0 + (n === 1 ? 0 : (i / (n - 1) - .5) * C.spread); F.hats.push({ ph, a, d: 0, back: false, x: ph.x, y: ph.y - 60, spin: 0 }); }
    ph.hitOut = new Set(); ph.hitBack = new Set();   // 同一批帽子：去程只算打中一次、回程再算一次
    phSfx(ph, 'swordSwing', .7);   // 跟夯吉寶一樣：丟帽子的揮動聲
  } else if (ph.kind === 'banana') {   // 跟金蕉大王一樣：舉杖時自己腳下畫魔法陣，顏色代表這次的法術，敲下去才生效
    ph.spell = ffBananaPick(ph); phSfx(ph, 'bananaHeal', .7);   // 跟金蕉大王一樣：舉起權杖
  } else if (ph.kind === 'gourd') { ph.z = 0; ph.sx = ph.who.x; ph.sy = ph.who.y; }
  else if (ph.kind === 'rat') {   // 每個目標腳下隆起，一個接一個
    const R = FINAL_FIGHT.pRat; let i = 0;
    for (const w of ffTargets()) { if (F.fists.some(f => Math.hypot(f.x - w.x, f.y - w.y) < 30)) continue; for (let k = 0; k < R.each; k++) F.fists.push({ x: w.x + (Math.random() - .5) * 30, y: w.y + (Math.random() - .5) * 18, t: -(i++) * R.gap, follow: k === 0 ? w : null }); }
  } else if (ph.kind === 'moth') { if (ph.cx == null) { ph.cx = ph.x; ph.cy = ph.y; } ph.burst = null; ph.dust = typeof mothPick === 'function' && typeof MOTH_KINDS !== 'undefined' ? mothPick(MOTH_KINDS) : 'poison'; }   // 這一輪撒哪一種鱗粉（中毒／混亂／睡眠）
}
function ffPhantomTick2(ph, dt) {
  const F = G.finalFight;
  if (ph.kind === 'mk') { ffMkTick(ph, dt); return; }
  if (ph.kind === 'cap') { if (!F.hats.some(h => h.ph === ph)) ffPhOut(ph); return; }
  if (ph.kind === 'banana') { if (ph.t >= FINAL_FIGHT.pBanana.warn && !ph.cast) { ph.cast = true; ffBananaCast(ph); } if (ph.t >= FINAL_FIGHT.pBanana.warn + .8) ffPhOut(ph); return; }
  if (ph.kind === 'rat') { if (!F.fists.length || ph.t > 6) ffPhOut(ph); return; }
  if (ph.kind === 'gourd') {
    const K = FINAL_FIGHT.pGourd;
    if (ph.t < K.rise) { ph.z = (ph.t / K.rise) * 600; }   // 跳上天
    else if (ph.t < K.rise + K.follow) {   // 影子跟著目標跑
      const sp = K.chase * dt; ph.sx += Math.max(-sp, Math.min(sp, ph.who.x - ph.sx)); ph.sy += Math.max(-sp, Math.min(sp, ph.who.y - ph.sy)); ph.z = 600;
    } else if (ph.t < K.rise + K.follow + K.lock) { ph.z = 600; }   // 鎖定：影子停住、變紅
    else if (!ph.landed) {
      const k = Math.min(1, (ph.t - K.rise - K.follow - K.lock) / K.fall); ph.z = 600 * (1 - k * k); ph.x = ph.sx; ph.y = ph.sy;
      if (k >= 1) {
        ph.landed = true; ph.landT = ph.t; ph.z = 0;
        const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(K.damage, true) : K.damage, p = G.player;
        if (p && p.hp > 0 && Math.hypot(p.x - ph.x, p.y - ph.y) <= K.radius) ffHitPlayer(p, dmg, '幻影葫蘆猴王的泰山壓頂');
        for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - ph.x, t.y - ph.y) <= K.radius) ffHitSentry(t, dmg);
        if (typeof gourdImpactFx === 'function') gourdImpactFx(ph.x, ph.y, 1.6);
        if (typeof nearbyImpact === 'function') nearbyImpact(ph.x, ph.y, 12, .08);
        if (typeof sfxAt === 'function') sfxAt('bigBoom', ph.x, ph.y, .7, 'ff-gourd');
        phSfx(ph, 'gourdSlam', 1.2); phSfx(ph, 'gourdLandCry', 1, 'GOURD_KING');   // 跟葫蘆猴王一樣：砸地聲＋落地吼叫
        if (typeof gkDropRocks === 'function' && typeof GOURD_KING !== 'undefined') { G.gkRocks = G.gkRocks || []; try { gkDropRocks({ x: ph.x, y: ph.y }, GOURD_KING.rocks.count); } catch (_) {} }   // 跟葫蘆猴王一樣：震下天花板的落石（js/gourd-king.js）
      }
    } else if (ph.t - ph.landT > .9) ffPhOut(ph);
    if (!ph.landed) { ph.x = ph.sx; ph.y = ph.sy; }
    return;
  }
  if (ph.kind === 'moth') ffMothTick(ph, dt);
}
// ---- 幻影人面蝶后：跟本體一樣不衝刺，在蛇王旁邊繞圈飛，張開翅膀預告後大範圍撒鱗粉（js/moth-boss.js 的 mbBurst）----
// 繞圈飛：繞著 ph.cx、ph.cy（蛇王旁邊的位置）轉，往繞圈的點慢慢飛過去（換位置時也是飛過去，不會閃現）
function ffMothHover(ph, dt) {
  const M = FINAL_FIGHT.pMoth;
  if (ph.cx == null) { ph.cx = ph.x; ph.cy = ph.y; }
  if (ph.orb == null) ph.orb = Math.random() * Math.PI * 2;
  ph.orb += dt * M.orbitSpeed;
  const R = M.orbit * CELL, gx = ph.cx + Math.cos(ph.orb) * R, gy = ph.cy + Math.sin(ph.orb) * R * .6;
  const dx = gx - ph.x, dy = gy - ph.y, d = Math.hypot(dx, dy), step = M.hoverSpeed * dt;
  if (d > step) { ph.x += dx / d * step; ph.y += dy / d * step; } else { ph.x = gx; ph.y = gy; }
  ffPhFootstep(ph, Math.min(d, step), dt);   // 跟人面蝶后一樣：一頓一頓地拍翅膀
}
function ffMothTick(ph, dt) {
  const M = FINAL_FIGHT.pMoth;
  ffMothHover(ph, dt);
  if (ph.t < M.fly) return;   // 先在蛇王旁邊飛一下
  const col = typeof MOTH_COLORS !== 'undefined' && MOTH_COLORS[ph.dust];
  if (!ph.burst) {   // 開始預告：地上一圈圈往外擴的光圈（顏色＝這次的鱗粉），翅膀張開
    const home = { x: ph.cx, y: ph.cy }, R = M.radius * CELL;
    const spots = typeof mbBurstSpots === 'function' ? mbBurstSpots(home, R, M.puffs) : Array.from({ length: M.puffs }, () => { const a = Math.random() * Math.PI * 2, d = R * Math.sqrt(Math.random()); return { x: home.x + Math.cos(a) * d, y: home.y + Math.sin(a) * d * .75 }; });
    ph.burst = { t: 0, done: 0, home, R, spots, sprayed: false };
    const ring = col ? `rgb(${col.rgb.join(',')})` : '#c98bff';
    for (let i = 0; i < 3; i++) { const life = Math.max(.3, M.warn - i * .3); G.effects.push({ ring: true, x: home.x, y: home.y, r: R * (.15 + i * .25), r2: R, life, life0: life, color: ring }); }
    if (typeof flash === 'function') flash('幻影人面蝶后張開翅膀……', ph.x, ph.y - 200, col ? col.glow : '#c98bff');
    phSfx(ph, 'mothHurt', .6);   // 跟人面蝶后一樣：撒粉前叫一聲
    return;
  }
  const b = ph.burst; b.t += dt;
  if (b.t < M.warn) return;
  if (!b.sprayed) { b.sprayed = true; G.effects.push({ ring: true, x: b.home.x, y: b.home.y, r: 20, r2: b.R, life: .5, life0: .5, color: col ? col.glow : '#c98bff' }); phSfx(ph, 'mothSpray', 1); }
  const want = Math.min(b.spots.length, Math.ceil((b.t - M.warn) / Math.max(.05, M.time) * b.spots.length));
  for (; b.done < want; b.done++) { const q = b.spots[b.done]; if (typeof mothPuff === 'function') mothPuff(q.x, q.y, ph.dust, true, 0, true); }   // 跟人面蝶后一樣的大團鱗粉霧（js/human-face-butterfly.js：吸滿會中毒、混亂、睡著，碰到火會粉塵爆炸）
  if (b.done >= b.spots.length && b.t >= M.warn + M.time + .5) ffPhOut(ph);   // 撒完：休息一下再來一輪（換個位置、繼續繞著飛）
}
// 金蕉大王：從天上灑香蕉皮（js/golden-banana-king.js 的香蕉皮：踩到會滑倒）
function ffPeelRain(ph) {
  if (typeof BANANA_KING === 'undefined') return;
  const B = FINAL_FIGHT.pBanana, C = BANANA_KING, peels = (G.bananaPeels = G.bananaPeels || []), tg = ffTargets();
  for (let i = 0; i < B.peels; i++) {
    const w = tg.length ? tg[i % tg.length] : ph, a = Math.random() * Math.PI * 2, d = CELL * (.6 + Math.random() * 2.2);
    const x = w.x + Math.cos(a) * d, y = w.y + Math.sin(a) * d * .7, [c, r] = cellAt(x, y);
    if (!inGrid(c, r) || isWall(c, r)) continue;
    peels.push({ sky: true, sx: x, sy: y - 260, x, y, fly: .7 * (.85 + Math.random() * .3), t: 0, life: C.peelLife, rot: Math.random() * Math.PI * 2, spin: (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 5) });
  }
  while (peels.length > (C.peelMax || 20) * 2) peels.shift();
}
// 金蕉大王挑法術（跟 js/banana-emperor.js 的 bePickSpell 同樣的想法）：陣裡有受傷的怪物先補血；有人站在陣裡比較常叫狂風；有看到人比較常下香蕉皮雨
function ffBananaPick(ph) {
  const R = (typeof BANANA_EMPEROR !== 'undefined' ? BANANA_EMPEROR.circle : 3.5) * CELL;
  const allies = (G.enemies || []).filter(o => !o.dead && o.hp > 0 && !o.finalBoss && Math.hypot(o.x - ph.x, o.y - ph.y) <= R);
  const inside = [G.player, ...(G.towers || [])].some(a => a && a.hp > 0 && Math.hypot(a.x - ph.x, a.y - ph.y) <= R);
  if (allies.some(o => o.hp < o.maxhp * .7)) return 'heal';
  const boss = G.finalFight && G.finalFight.boss;   // 蛇王受傷了：有機會幫蛇王補血
  if (boss && !boss.dead && boss.hp > 0 && boss.hp < boss.maxhp && Math.random() < (FINAL_FIGHT.pBanana.bossHealChance ?? 0)) return 'heal';
  const pool = ['peels', 'peels'];
  if (allies.length) pool.push('atk', 'def', 'spd');
  if (inside) pool.push('wind', 'wind', 'wind');
  return pool[Math.floor(Math.random() * pool.length)];
}
// 敲地施法：用金蕉大王原本的法術（陣裡的怪物 BUFF、陣裡的我方 DEBUFF；狂風把人吹走；香蕉皮雨）
function ffBananaCast(ph) {
  const id = ph.spell, art = FF_PHANTOM_ART.banana;
  const S0 = typeof BANANA_EMPEROR !== 'undefined' && BANANA_EMPEROR.spells[id];
  if (S0 && typeof beTapFx === 'function') beTapFx({ x: ph.x, y: ph.y, drawWidth: art.w, drawHeight: art.h, faceRight: ph.flip }, S0.color, false);   // 跟金蕉大王一樣的敲地特效（js/banana-emperor.js，含敲地聲）
  else { phSfx(ph, 'loofahStomp', 1.1); if (typeof nearbyImpact === 'function') nearbyImpact(ph.x, ph.y, 5, .03); }
  if (id === 'peels' || typeof beCast !== 'function') { ffPeelRain(ph); return; }
  const fake = { x: ph.x, y: ph.y, drawHeight: art.h, drawWidth: art.w, be: { last: null } };   // 借金蕉大王的施法程式：只用到位置和身高
  const boss = G.finalFight && G.finalFight.boss, wasDummy = boss && boss.dummy;
  if (boss) boss.dummy = true;   // 金蕉大王原本的補血不算蛇王（蛇王另外補，見下面）
  try { beCast(fake, null, id, null); } catch (err) { console.warn('幻影金蕉大王施法失敗', err); ffPeelRain(ph); }
  if (boss) boss.dummy = wasDummy;
  if (id === 'heal') ffBananaHealBoss(ph, S0);
}
// 幻影金蕉大王幫蛇王補血：從幻影飛一道綠光到蛇王身上，蛇王補 pBanana.bossHeal 的血
function ffBananaHealBoss(ph, S) {
  const F = G.finalFight, boss = F && F.boss; if (!boss || boss.dead || boss.hp <= 0 || boss.hp >= boss.maxhp) return;
  const add = Math.min(FINAL_FIGHT.pBanana.bossHeal || 0, boss.maxhp - boss.hp); if (add <= 0) return;
  boss.hp += add; if (boss.lastHp != null) boss.lastHp = boss.hp;
  const c = ffBodyCenter(), col = S && typeof beHex === 'function' ? beHex(S.color) : '#7dff8a';
  if (typeof flashDmg === 'function') flashDmg('+' + Math.round(add), c.x, c.y - 40, col);
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 140, life: .7, life0: .7, color: col });
  for (let i = 0; i < 14; i++) {   // 綠色光點從金蕉大王飛向蛇王
    const k = i / 13, x = ph.x + (c.x - ph.x) * k, y = ph.y - 60 + (c.y - ph.y + 60) * k;
    G.effects.push({ particle: true, x: x + (Math.random() - .5) * 20, y: y + (Math.random() - .5) * 20, vx: (Math.random() - .5) * 20, vy: -40 - Math.random() * 40, r: 2 + Math.random() * 2, life: .6 + k * .5, life0: .6 + k * .5, color: col });
  }
  if (typeof systemNotice === 'function') systemNotice('幻影金蕉大王幫' + FINAL_FIGHT.name + '補血了！', true);
}
// 花蓮老鼠王的拳頭衝出來：範圍裡的人扣血，再跟老鼠王一樣被揍飛（飛出去、彈兩下、躺著暈；js/rat-king.js 的 rkLaunch）
function ffRatPunch(f) {
  const R = FINAL_FIGHT.pRat, dmg = typeof difficultyDamage === 'function' ? difficultyDamage(R.damage, true) : R.damage;
  for (const a of [G.player, ...(G.towers || [])]) {
    if (!a || a.hp <= 0 || Math.hypot(a.x - f.x, a.y - f.y) > R.r) continue;
    if (a === G.player) ffHitPlayer(a, dmg, '幻影花蓮老鼠王的拳頭'); else ffHitSentry(a, dmg);
    if (a.hp > 0 && typeof rkLaunch === 'function') rkLaunch(a, { x: f.x, y: f.y + 30 }, { dist: R.fly, up: R.up, wallDamage: R.wallDamage, spread: .6 }, 0);
  }
}
// 第二批的飛行物、地上的東西（每幀）
function ffPhantomFx2Step(dt) {
  const F = G.finalFight, p = G.player;
  const hitAll = (x, y, R, base, how, once) => {
    const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(base, true) : base;
    if (p && p.hp > 0 && Math.hypot(p.x - x, p.y - y) <= R && (!once || !once.has(p))) { once && once.add(p); ffHitPlayer(p, dmg, how); }
    for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - x, t.y - y) <= R && (!once || !once.has(t))) { once && once.add(t); ffHitSentry(t, dmg); }
  };
  // 宮帽：飛出去 range 格再飛回來（回程換一批可以打的人）
  const C = FINAL_FIGHT.pCap;
  for (const h of F.hats) {
    h.spin += dt * 14;
    if (!h.back) { h.d += C.speed * dt; if (h.d >= C.range * CELL) h.back = true; h.x = h.ph.x + Math.cos(h.a) * h.d; h.y = h.ph.y - 40 + Math.sin(h.a) * h.d; }
    else { const dx = h.ph.x - h.x, dy = h.ph.y - 40 - h.y, d = Math.hypot(dx, dy), sp = C.speed * 1.15 * dt; if (d <= sp) h.done = true; else { h.x += dx / d * sp; h.y += dy / d * sp; } }
    const hs = h.back ? h.ph.hitBack : h.ph.hitOut, n0 = hs.size;
    hitAll(h.x, h.y + 30, C.r, C.damage, '幻影順順宮主的宮帽', hs);
    if (hs.size > n0) phSfx(h.ph, 'knock2', .6, false, h.x, h.y);   // 跟夯吉寶一樣：帽子打到人
  }
  F.hats = F.hats.filter(h => !h.done);
  // 金蕉大王的魔法陣
  const B = FINAL_FIGHT.pBanana;
  for (const c of F.circles) { c.t += dt; if (c.t >= B.warn && !c.boom) { c.boom = true; hitAll(c.x, c.y, B.r, B.damage, '幻影金蕉大王的魔法陣'); G.effects.push({ ring: true, x: c.x, y: c.y, r: 6, r2: B.r + 10, life: .35, life0: .35, color: '#ff6a4a' }); if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, .7); } }
  F.circles = F.circles.filter(c => c.t < B.warn + .4);
  // 人面蝶后的鱗粉：站在裡面每秒扣血
  const M = FINAL_FIGHT.pMoth;
  for (const d of F.dustz) d.t += dt;
  F.dustz = F.dustz.filter(d => d.t < M.stay);
  F.dustTick = (F.dustTick || 0) + dt;
  if (F.dustTick >= .5) {
    F.dustTick = 0;
    const inDust = a => F.dustz.some(d => d.t > .3 && Math.hypot(a.x - d.x, a.y - d.y) <= M.r);
    const dmg = (typeof difficultyDamage === 'function' ? difficultyDamage(M.dps, true) : M.dps) * .5;
    if (p && p.hp > 0 && inDust(p)) ffHitPlayer(p, dmg, '幻影人面蝶后的鱗粉');
    for (const t of G.towers || []) if (t.hp > 0 && inDust(t)) ffHitSentry(t, dmg);
  }
  // 花蓮老鼠王的拳頭：地面隆起（第一個會跟著目標跑）→ 衝出來
  const R = FINAL_FIGHT.pRat;
  for (const f of F.fists) {
    f.t += dt;
    if (f.t < 0) continue;
    if (!f.dug) { f.dug = true; if (typeof sfxAt === 'function') sfxAt('mouseDig', f.x, f.y, .6, 'ff-rat-dig'); }   // 跟花蓮老鼠王一樣：地底挖土聲
    if (f.follow && f.t < R.warn * .6) { const sp = 90 * dt; f.x += Math.max(-sp, Math.min(sp, f.follow.x - f.x)); f.y += Math.max(-sp, Math.min(sp, f.follow.y - f.y)); }
    if (f.t >= R.warn && !f.up) { f.up = true; ffRatPunch(f); if (typeof sfxAt === 'function') { sfxAt('mouseOut', f.x, f.y, .9, 'ff-rat-out'); sfxAt('mouseAttack', f.x, f.y, 1, 'ff-rat-punch'); } if (typeof rockBurstFx === 'function') rockBurstFx(f.x, f.y, { rocks: 8, speed: [40, 120], up: [120, 220], dust: 5, dustRise: 2, size: .9 }); if (typeof nearbyImpact === 'function') nearbyImpact(f.x, f.y, 5, .03); }
  }
  F.fists = F.fists.filter(f => f.t < R.warn + R.stay);
}
function ffDrawPhantoms2(ctx) {
  const F = G.finalFight, now = performance.now() / 1000;
  const ghost = (src, x, y, w, h, a = 1, flip = false) => { const im = ffGhost(src); if (!im) return; ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.globalAlpha = FINAL_FIGHT.phantom.alpha * a; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -w / 2, -h, w, h); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .18 * a; ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); };
  // 金蕉大王的魔法陣：畫在幻影自己腳下，顏色＝這次的法術（綠補血、紅攻擊、藍防禦、紫速度、黃香蕉皮雨、白狂風）
  for (const ph of F.phantoms) {
    if (ph.kind !== 'banana' || ph.state === 'out' || !ph.spell) continue;
    const B = FINAL_FIGHT.pBanana, k = Math.min(1, ph.t / B.warn), R = (typeof BANANA_EMPEROR !== 'undefined' ? BANANA_EMPEROR.circle : 3.5) * CELL;
    const S = typeof BANANA_EMPEROR !== 'undefined' && BANANA_EMPEROR.spells[ph.spell], col = S && typeof beHex === 'function' ? beHex(S.color) : '#ff4a3a';
    ctx.save(); ctx.translate(ph.x, ph.y); ctx.scale(1, .5);
    ctx.globalAlpha = .25 + .4 * k; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(now * 1.5); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .82, Math.sin(a) * R * .82); } ctx.closePath(); ctx.stroke();
    ctx.globalAlpha = .12 * k; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, R * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (S && ph.t < B.warn) { ctx.globalAlpha = .9; ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(S.name, ph.x, ph.y - 270); ctx.fillStyle = col; ctx.fillText(S.name, ph.x, ph.y - 270); }
  }
  // 人面蝶后的鱗粉
  for (const d of F.dustz) {
    const M = FINAL_FIGHT.pMoth, a = Math.min(1, d.t / .3) * (1 - Math.max(0, (d.t - M.stay + .8) / .8));
    const g = ctx.createRadialGradient(d.x, d.y - 10, 0, d.x, d.y - 10, M.r * 1.2); g.addColorStop(0, `rgba(190,110,255,${(.4 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(190,110,255,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y - 10, M.r * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .6 * a; ctx.fillStyle = '#f0dcff'; for (let i = 0; i < 4; i++) { const t = now * 1.5 + i * 1.7 + d.x; ctx.fillRect(d.x + Math.sin(t) * M.r * .7, d.y - 10 + Math.cos(t * 1.3) * M.r * .4, 2, 2); }
  }
  // 花蓮老鼠王：地面隆起（土色圈＋小石子）→ 拳頭衝出來
  for (const f of F.fists) {
    if (f.t < 0) continue;
    const R = FINAL_FIGHT.pRat;
    const crackImg = ffPhImg(FF_RAT_ART.crack), holeImg = ffPhImg(FF_RAT_ART.hole), hw = 110 * .9, hh = 90 * .9;
    if (!f.up) {   // 跟花蓮老鼠王一樣：地面隆起、裂開（土堆裂開的圖越來越大、會抖）
      const k = f.t / R.warn, sc = .5 + .5 * k, j = Math.sin(now * 30) * 1.5 * k;
      if (crackImg.complete && crackImg.naturalWidth) { ctx.globalAlpha = .5 + .5 * k; ctx.imageSmoothingEnabled = false; ctx.drawImage(crackImg, f.x - hw * sc / 2 + j, f.y - hh * sc * .7, hw * sc, hh * sc); }
      else { ctx.globalAlpha = .3 + .4 * k; ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.ellipse(f.x, f.y, R.r * sc, R.r * .45 * sc, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    else if (holeImg.complete && holeImg.naturalWidth) { ctx.globalAlpha = Math.max(0, 1 - Math.max(0, f.t - R.warn - R.stay + .3) / .3); ctx.imageSmoothingEnabled = false; ctx.drawImage(holeImg, f.x - hw / 2, f.y - hh * .7, hw, hh); }   // 拳頭衝出來的地洞
    else { const u = Math.min(1, (f.t - R.warn) / .12), s = 1 - Math.max(0, (f.t - R.warn - R.stay + .3) / .3), art = FF_PHANTOM_ART.rat; ghost(art.img, f.x, f.y + (1 - u * s) * art.h * .6, art.w, art.h * u * s || 1, 1); }
  }
  // 宮帽
  for (const h of F.hats) { const im = ffGhost(FF_CAP_IMG); if (!im) continue; const s = ffCapScale(), w = im.width * s, hh = im.height * s; ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.sin(h.spin) * .25); ctx.globalAlpha = FINAL_FIGHT.phantom.alpha; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -w / 2, -hh / 2, w, hh); ctx.restore(); }
  for (const ph of F.phantoms) {
    const art = ffPhArt(ph.kind); if (!art || art.noBody || art.water || ['bird', 'pearl', 'loofah'].includes(ph.kind)) continue;   // 大小＝原本那隻 BOSS 的大小
    const P = FINAL_FIGHT.phantom, a = ffPhFade(ph), flick = .85 + .15 * Math.sin(now * 13 + ph.seed);
    if (ph.kind === 'gourd' && ph.state === 'act') {   // 影子（鎖定後變紅）＋從天上掉下來的身體
      const K = FINAL_FIGHT.pGourd, locked = ph.t >= K.rise + K.follow, R = K.radius;
      if (!ph.landed) { ctx.globalAlpha = .3; ctx.fillStyle = locked ? '#ff3a5a' : '#2a0c40'; ctx.beginPath(); ctx.ellipse(ph.sx, ph.sy, R, R * .5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .7; ctx.strokeStyle = locked ? '#ff8aa0' : '#c99bff'; ctx.lineWidth = 2; ctx.stroke(); }
      if (ph.z < 590) ghost(ph.landed && ph.t - ph.landT < .25 ? art.squash : art.img, ph.x, ph.y - ph.z, art.w, art.h, flick);
      continue;
    }
    const lift = art.hover ? art.hover + Math.sin(now * 3 + ph.seed) * 8 : 0;
    ctx.globalAlpha = .25 * a; ctx.fillStyle = '#1a0828'; ctx.beginPath(); ctx.ellipse(ph.x, ph.y + 4, art.w * .25, art.w * .07, 0, 0, Math.PI * 2); ctx.fill();
    let src = ph.kind === 'banana' && ph.state === 'act' && ph.t < FINAL_FIGHT.pBanana.warn ? art.cast : art.flap ? art.flap[Math.floor(now * 7 + ph.seed) % art.flap.length] : art.img;   // 人面蝶后：翅膀一拍一拍
    if (ph.kind === 'mk' && ph.state === 'act' && ph.mk && (ph.mk.step === 'spit' ? ph.mk.t < .6 : ph.mk.step === 'run' && ph.mk.togo < FINAL_FIGHT.pMilk.dist * CELL * .25)) src = art.attack;   // 吐東西、快衝到底：張嘴
    let flip = ph.flip;
    const wf = ffPhWalkFrame(ph); if (wf) { src = wf.src; flip = wf.flip; }   // 走路中：換原本那隻 BOSS 的走路圖
    let gw = art.w, gh = art.h;
    if (src === art.attack) {   // 虱目魚王的攻擊圖：尺寸跟站姿圖不同（橫的），照原圖比例換算、腳底中央對齊，不要塞進站姿圖的框被左右壓扁（跟本尊一樣，js/render.js 的 forceAttack）
      const im = ffGhost(src), base = ffGhost(art.img);
      if (im && base && base.width) { gw = im.width * art.w / base.width; gh = im.height * art.h / base.height; }   // ffGhost 給的是染色後的畫布，大小跟原圖一樣
    }
    ghost(src, ph.x + (ph.jx || 0), ph.y - lift, gw, gh, a * flick, flip);   // jx：虱目魚王蓄力時發抖
  }
  ctx.globalAlpha = 1;
}

// ---- 水中幻影（階段 E）：大廳淹水時才會出現，從水裡冒出來 ----
//   虱目魚王：從水裡探出身體，朝目標吐東西（拋物線），落點先出現紅圈
//   巨大比基尼小丑魚：潛下去，從水裡躍出撲向目標，落點先出現藍色影子，砸下來濺起大水花
//   魚頭王：瞄準目標（地上一條藍色水柱路線），噴出水砲，路線上的人都會被打到
// 淹水時另外從水裡生出水中怪物（魚頭君、虱目魚小子、比基尼小丑魚…），退水時沒打完的會消失
Object.assign(FF_PHANTOM_ART, {
  mk: { img: 'images/monster/milkfish-king/milkfish-kid-front.png', attack: 'images/monster/milkfish-king/milkfish-kid-attack.png', w: 200, h: 240, name: '虱目魚王' },   // 在陸地上（大小、走路圖照怪物編輯器的「虱目魚王」）
  pb: { img: 'images/monster/clownfish/clownfish-front.png', air: 'images/monster/clownfish/clownfish-hop-air.png', w: 198, h: 242, name: '巨大比基尼小丑魚', water: true },
  fk: { img: 'images/monster/fish-king/fish-head-front.png', w: 232, h: 232, name: '魚頭王', water: true },
});
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => Object.values(FF_PHANTOM_ART).forEach(a => { ffPhImg(a.img); if (a.attack) ffPhImg(a.attack); if (a.air) ffPhImg(a.air); }), 'late');
const FF_WATER_KINDS = ['pb', 'fk'];   // 虱目魚王改在陸地上（ffMkTick）
const FF_FLOOD_MOBS = ['fish_head', 'milkfish_kid', 'milkfish_kid_small', 'clownfish'];
const ffFlooded = () => ffTideOn() && poolTide().deep >= .5;
// 目標附近的深水格（水中幻影從這裡冒出來）
function ffWaterSpotNear(x, y, minD, maxD) {
  const out = ffWaterSpotsAll(x, y, minD, maxD);
  return out.length ? out[Math.floor(Math.random() * out.length)] : null;
}
// (x, y) 附近 minD～maxD 格內、現在有水的深水格子（中心點）全部列出來
function ffWaterSpotsAll(x, y, minD, maxD) {
  const list = (MAP && MAP.deepWater) || [], out = [];
  for (const k of list) {
    const [c, r] = k.split(',').map(Number), [cx, cy] = center(c, r), d = Math.hypot(cx - x, cy - y) / CELL;
    if (d < minD || d > maxD || isWall(c, r)) continue;
    if (typeof deepWaterAtPoint === 'function' && !deepWaterAtPoint(cx, cy)) continue;
    out.push({ x: cx, y: cy });
  }
  return out;
}
function ffSummonPlace3(ph, who) {
  // 先看原本挑到的目標，附近沒水就換一個附近有水的目標（溫特優先）
  const list = [who, G.player, ...(G.towers || [])].filter(a => a && a.hp > 0 && ffInRange(a));
  const c = G.finalFight.pos, near = FINAL_FIGHT.phantom.near || 999;
  const okSpot = s => !c || Math.hypot(s.x - c.x, s.y - c.y) <= near * CELL;   // 只出現在蛇王 near 格內
  for (const w of list) {
    let spot = ffWaterSpotNear(w.x, w.y, ph.kind === 'pb' ? 3 : 2.5, ph.kind === 'fk' ? 8 : 6);
    if (spot && !okSpot(spot)) spot = null;
    if (!spot && c) {   // 目標附近沒有（或太遠）：在蛇王附近的深水裡挑最靠近目標的幾格之一
      const all = ffWaterSpotsAll(c.x, c.y, 0, near).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y));
      spot = all.length ? all[Math.floor(Math.random() * Math.min(5, all.length))] : null;
    }
    if (spot) { ph.x = spot.x; ph.y = spot.y; ph.who = w; return true; }
  }
  return false;
}
function ffPhantomStart3(ph) {
  const F = G.finalFight;
  if (ph.kind === 'pb') { ph.pb = { hop: 0, step: 'crouch', t: 0 }; ph.z = 0; }   // 小丑魚：在原地連跳（ffPbTick）
  else if (ph.kind === 'fk') { ph.fk = { step: 'hop', hopsLeft: Math.max(0, Math.round(FINAL_FIGHT.pFishK.hops)), t: 0 }; ph.z = 0; ffFkNextHop(ph); }   // 魚頭王：先海豚跳，再跳上岸噴水砲（ffFkTick）
}
function ffPhantomTick3(ph, dt) {
  const F = G.finalFight, p = G.player;
  const dmgOf = base => typeof difficultyDamage === 'function' ? difficultyDamage(base, true) : base;
  if (!ffFlooded() && ph.state === 'act') { ffPhOut(ph); return; }   // 水退了：跟著沉下去
  if (ph.kind === 'pb') { ffPbTick(ph, dt); return; }
  if (ph.kind === 'fk') { ffFkTick(ph, dt); return; }
}
const ffDmgOf = base => typeof difficultyDamage === 'function' ? difficultyDamage(base, true) : base;
const ffPhArtOf = ph => FF_PHANTOM_ART[ph.kind] || { w: 200, h: 200 };

// ---- 幻影虱目魚王（陸地）：對準目標蓄力（鼓起來發抖）→ 用跑的快速衝過去，撞到的人受傷、被撞飛（跟虱目魚王的衝撞一樣，js/milkfish-king.js 的 mkChargeStep）
//      一輪連衝 chain 下（每下重新瞄準），衝完再朝目標吐東西（紅圈預告後砸下來）----
function ffMkStart(ph) {
  ph.mk = { step: 'wind', t: 0, left: Math.max(1, Math.round(FINAL_FIGHT.pMilk.chain)), hit: new Set() };
  if (!ffMkAim(ph)) ffMkSpit(ph);
}
// 挑一個要衝的目標（範圍內、看得到、2 格外），對準它開始蓄力；找不到回傳 false
function ffMkAim(ph) {
  const M = FINAL_FIGHT.pMilk, S = ph.mk;
  const list = ffTargets().filter(a => a && a.hp > 0 && !a.vineCap && Math.hypot(a.x - ph.x, a.y - ph.y) >= 2 * CELL && Math.hypot(a.x - ph.x, a.y - ph.y) <= (M.dist + 4) * CELL && ffLineClear(ph.x, ph.y, a.x, a.y));
  const t = list.includes(ph.who) ? ph.who : list.includes(G.player) ? G.player : list[0];
  if (!t) return false;
  const dx = t.x - ph.x, dy = t.y - ph.y, d = Math.hypot(dx, dy) || 1;
  S.step = 'wind'; S.t = 0; S.dir = { x: dx / d, y: dy / d }; S.togo = M.dist * CELL; S.hit = new Set();
  ph.flip = dx > 0;
  G.effects.push({ ring: true, x: ph.x, y: ph.y + 12, r: 6, r2: 40, life: .3, life0: .3, color: '#d9d2c0' });
  phSfx(ph, 'milkfishKingRoar', .5, true);
  return true;
}
// 衝完：朝目標吐東西（每個目標身邊一個落點紅圈；跟虱目魚王吐建築一樣）
function ffMkSpit(ph) {
  const F = G.finalFight, M = FINAL_FIGHT.pMilk, S = ph.mk, tg = ffTargets(); let i = 0;
  for (let n = 0; n < M.count; n++) { const w = tg.length ? tg[n % tg.length] : ph, a = Math.random() * Math.PI * 2, d = n < tg.length ? 0 : CELL * (.5 + Math.random()); F.lobs.push({ x0: ph.x, y0: ph.y - 140, x: w.x + Math.cos(a) * d, y: w.y + Math.sin(a) * d * .6, t: -(i++) * .25, warn: M.warn, o: ffLobItem(), spin: 0, spinV: (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 4) }); }
  phSfx(ph, 'milkfishKingSpit', 1.3);   // 跟虱目魚王一樣：吐東西的聲音
  S.step = 'spit'; S.t = 0;
}
function ffMkTick(ph, dt) {
  const M = FINAL_FIGHT.pMilk, S = ph.mk, p = G.player; S.t += dt;
  if (S.step === 'wind') {   // 蓄力：原地發抖
    ph.jx = Math.sin(S.t * 60) * 2.5;
    if (S.t >= M.wind) { S.step = 'run'; S.t = 0; ph.jx = 0; }
    return;
  }
  if (S.step === 'run') {   // 用跑的衝過去：一點一點往前推（4 像素一步），碰到牆、深水就停
    let move = Math.min(S.togo, M.speed * dt), stop = false, moved = 0;
    S.togo -= move;
    const R = (ffPhArt('mk') || ffPhArtOf(ph)).w * .22, dmg = ffDmgOf(M.hitDamage);
    while (move > 0 && !stop) {
      const st = Math.min(4, move); move -= st;
      const nx = ph.x + S.dir.x * st, ny = ph.y + S.dir.y * st, [cc, rr] = cellAt(nx, ny);
      if (!inGrid(cc, rr) || solidBlocksPoint(nx, ny) || (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(nx, ny))) { stop = true; break; }
      ph.x = nx; ph.y = ny; moved += st;
      const hitOne = (a, hurt) => { S.hit.add(a); hurt(); if (typeof knockActor === 'function') knockActor(a, S.dir.x, S.dir.y, M.knock * CELL, .36); if (a !== G.player) { a.navPath = null; a.navGoal = null; }
        G.effects.push({ ring: true, x: a.x, y: a.y - 10, r: 6, r2: 40, life: .25, life0: .25, color: '#ffd27a' });
        if (typeof bossImpact === 'function') bossImpact(a.x, a.y, 7, .06); if (typeof sfxAt === 'function') sfxAt('knock2', a.x, a.y, 1, 'ff-mk-charge-hit'); };
      if (p && p.hp > 0 && !S.hit.has(p) && !p.vineCap && Math.hypot(p.x - ph.x, p.y - ph.y) <= R) hitOne(p, () => ffHitPlayer(p, dmg, '幻影虱目魚王的衝撞'));
      for (const t of G.towers || []) if (t.hp > 0 && !S.hit.has(t) && !t.vineCap && Math.hypot(t.x - ph.x, t.y - ph.y) <= R) hitOne(t, () => ffHitSentry(t, dmg));
    }
    ph.walkDist = (ph.walkDist || 0) + moved;
    ffPhFootstep(ph, moved, dt);   // 跑步的腳步：震動、腳步聲、揚灰
    if (Math.random() < .5) G.effects.push({ particle: true, kind: 'spark', x: ph.x - S.dir.x * 20 + (Math.random() * 2 - 1) * 14, y: ph.y + 12, vx: -S.dir.x * 70 + (Math.random() * 2 - 1) * 30, vy: -S.dir.y * 70 - 15, r: 2 + Math.random() * 2.5, life: .35, life0: .35, color: '#b9b2a2' });   // 腳下揚起的塵土
    if (!stop && S.togo > 0) return;
    if (stop) { if (typeof bossImpact === 'function') bossImpact(ph.x, ph.y, 6, .04); G.effects.push({ ring: true, x: ph.x + S.dir.x * 30, y: ph.y + 6, r: 6, r2: 44, life: .3, life0: .3, color: '#c9c2b0' }); }   // 撞到牆：停下來震一下
    S.left--;
    if (S.left > 0 && ffMkAim(ph)) { S.t = M.wind * .4; return; }   // 連衝：下一下蓄力短一點
    ffMkSpit(ph);
    return;
  }
  if (S.step === 'spit') { if (S.t > M.warn + M.count * .25 + .8) ffPhOut(ph); }
}

// ---- 幻影巨大比基尼小丑魚：只待在水裡、不離開原地，連跳幾下 ----
// 每次落水：大水花溢上岸（高台）把人推開（js/pool-surge.js，大小照巨大比基尼小丑魚的 surge.dive；懸崖石壁也畫水、水流得過去，見 poolSurgePassCell）、
// 砸到附近的人、在水面生大顆魚卵，魚卵跟著水花往外漂（漂到岸邊的人旁邊就會爆炸；js/clownfish.js 的大顆魚卵）
function ffPbTick(ph, dt) {
  const C = FINAL_FIGHT.pClown, S = ph.pb, p = G.player; S.t += dt;
  if (S.step === 'crouch') {   // 蹲低蓄力：身體往下沉一點
    ph.z = 0; ph.squash = Math.min(1, S.t / Math.max(.01, C.crouch));
    if (S.t >= C.crouch) { S.step = 'air'; S.t = 0; ph.squash = 0; ffSplash(ph.x, ph.y, .8); phSfx(ph, 'poolBossSplash', .7); }   // 跳起來：小水花
    return;
  }
  if (S.step === 'air') {
    const k = Math.min(1, S.t / Math.max(.01, C.air)); ph.z = Math.sin(k * Math.PI) * C.height;
    if (k < 1) return;
    ph.z = 0; S.step = 'gap'; S.t = 0; S.hop++;
    ffPbLand(ph);
    return;
  }
  if (S.step === 'gap' && S.hop >= Math.max(1, Math.round(C.hops))) {   // 連跳完一輪：不換位置，原地休息一下再跳下一輪；復活時間快到就消失
    const P = FINAL_FIGHT.phantom, [lo, hi] = P.rest || [1.2, 2.2];
    if ((ph.age || 0) > (P.stay || 0) - 1.5 - C.hops * (C.crouch + C.air + C.gap)) { ffPhVanish(ph); return; }
    S.step = 'rest'; S.t = 0; S.restT = lo + Math.random() * Math.max(0, hi - lo); S.hop = 0;
    return;
  }
  if (S.t < (S.step === 'rest' ? S.restT : C.gap)) return;
  S.step = 'crouch'; S.t = 0;
}
function ffPbLand(ph) {
  const C = FINAL_FIGHT.pClown, p = G.player, art = ffPhArtOf(ph), dmg = ffDmgOf(C.damage);
  if (p && p.hp > 0 && Math.hypot(p.x - ph.x, p.y - ph.y) <= C.radius) ffHitPlayer(p, dmg, '幻影巨大比基尼小丑魚砸下來的水');
  for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - ph.x, t.y - ph.y) <= C.radius) ffHitSentry(t, dmg);
  // 跟巨大比基尼小丑魚一頭栽進水裡一樣的大水花：皇冠水花＋水滿溢出來（溢上岸推人、推建築），畫面搖晃、水花聲
  const fake = { x: ph.x, y: ph.y, drawWidth: art.w * 1.2, surgeMul: C.surgePush ?? 1 };   // surgeMul：溢上岸的水推人、拉人的力道倍率
  if (typeof poolBossSplash === 'function') { try { poolBossSplash(fake, 'dive'); } catch (err) { console.warn('幻影小丑魚水花失敗', err); ffSplash(ph.x, ph.y, 1.6); } }
  else ffSplash(ph.x, ph.y, 1.6);
  if (typeof nearbyImpact === 'function') nearbyImpact(ph.x, ph.y, 10, .06);
  ffLayBigEggs(ph.x, ph.y, art.w, C.eggs);
  ffScatterBigEggs(ph.x, ph.y, C.eggPush);
}
// 在水面生大顆魚卵（跟巨大比基尼小丑魚的 poolBossLayBigEggs 一樣的魚卵：不孵化、爆炸比較痛、幾秒後自己爆；數值照 POOL_BOSS.bigEgg）
function ffLayBigEggs(x, y, w, count) {
  if (typeof POOL_BOSS === 'undefined' || typeof CLOWNFISH === 'undefined') return;
  const B = POOL_BOSS.bigEgg, Cf = CLOWNFISH, eggs = (G.fishEggs = G.fishEggs || []);
  const [lo, hi] = count || [1, 2], n = Math.min(B.max - eggs.filter(g => g.big).length, Math.round(lo + Math.random() * Math.max(0, hi - lo)));
  if (n <= 0) return;
  const base = Math.random() * Math.PI * 2; let laid = 0;
  for (let i = 0; laid < n && i < n * 6; i++) {
    const a = base + i / n * Math.PI * 2 + (Math.random() - .5) * .6, r = w * (.35 + Math.random() * .25);
    const ex = x + Math.cos(a) * r, ey = y + 6 + Math.sin(a) * r * .55;
    if (!deepWaterAtPoint(ex, ey)) continue;   // 只生在水面上
    eggs.push({ x: ex, y: ey, floor: 1, vx: 0, vy: 0, arm: Cf.eggArm, life: Cf.eggLife, age: 0, fuse: 0, seed: Math.random() * 9,
      hatch: false, water: true, big: { size: B.size, damage: B.damage, radius: B.radius, timer: B.timer, warn: B.warn } });
    laid++;
  }
  if (laid && typeof sfxAt === 'function') sfxAt('pop', x, y, .8, 'ff-pb-egg');
}
// 水花把附近浮在水上的大顆魚卵往外沖（之後怎麼漂、撞到岸停下：js/clownfish.js 的 pushFishEggAside）
function ffScatterBigEggs(x, y, speed) {
  const S = typeof POOL_BOSS !== 'undefined' ? POOL_BOSS.eggScatter : { range: 7, waterDrag: .8 }, R = (S.range || 7) * CELL;
  for (const egg of G.fishEggs || []) {
    if (!egg.big || !egg.water || egg.fuse > 0) continue;
    const dx = egg.x - x, dy = egg.y - y, d = Math.hypot(dx, dy); if (d > R) continue;
    const a = d > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2, v = speed * (1 - .5 * d / R) * (.85 + Math.random() * .3);
    egg.vx = (egg.vx || 0) + Math.cos(a) * v; egg.vy = (egg.vy || 0) + Math.sin(a) * v; egg.drag = S.waterDrag ?? .8;
  }
}

// ---- 幻影魚頭王：在水裡海豚跳幾下（激起水花、溢水）→ 跳上岸（高台）→ 水柱橫掃，把人往水裡沖 → 跳回水裡 ----
// 下一下海豚跳跳到哪：附近 hopDist 格內的深水，偏向靠近目標的地方（只挑蛇王 near 格內）
function ffFkNextHop(ph) {
  const K = FINAL_FIGHT.pFishK, S = ph.fk, w = ph.who && ph.who.hp > 0 ? ph.who : G.player || ph;
  if (S.hopsLeft <= 0) return false;
  const c = G.finalFight.pos, near = (FINAL_FIGHT.phantom.near || 999) * CELL;
  const list = ffWaterSpotsAll(ph.x, ph.y, K.hopDist[0], K.hopDist[1]).filter(q => !c || Math.hypot(q.x - c.x, q.y - c.y) <= near)
    .sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y));
  if (!list.length) { S.hopsLeft = 0; return false; }
  const to = list[Math.floor(Math.random() * Math.min(3, list.length))];
  S.hopsLeft--; S.step = 'hop'; S.t = 0; S.from = { x: ph.x, y: ph.y }; S.to = to;
  if (Math.abs(to.x - ph.x) > 4) ph.flip = to.x < ph.x;
  ffSplash(ph.x, ph.y, .9); phSfx(ph, 'poolBossSplash', .7);   // 起跳的水花
  return true;
}
// 岸上（高台）的落腳處：離牠 reach 格內、整個身體站在地上（不是水、不是牆）、離水 shore 格內、看得到目標、目標在水柱射程內
// 跳過去是用跳的，中間隔著懸崖、牆也跳得過去（跟魚頭王的 fkLandSpot 差在這裡）
function ffFkLandSpot(ph, t) {
  const K = FINAL_FIGHT.pFishK, art = ffPhArtOf(ph), bw = art.w * .28, [c0, r0] = cellAt(ph.x, ph.y), R = Math.ceil(K.reach), out = [];
  const nearWater = (x, y) => { for (let d = CELL * .5; d <= K.shore * CELL; d += CELL * .5) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (deepWaterAtPoint(x + Math.cos(a) * d, y + Math.sin(a) * d)) return true; } return false; };
  for (let r = r0 - R; r <= r0 + R; r++) for (let c = c0 - R; c <= c0 + R; c++) {
    if (!inGrid(c, r) || isWall(c, r)) continue;
    const [x, y] = center(c, r), d = Math.hypot(x - ph.x, y - ph.y);
    if (d > K.reach * CELL || d < CELL) continue;
    if ([[0, 0], [-bw, 0], [bw, 0], [0, -14], [0, 10], [-bw, -14], [bw, -14]].some(([dx, dy]) => deepWaterAtPoint(x + dx, y + dy) || solidBlocksPoint(x + dx, y + dy))) continue;
    if (!nearWater(x, y)) continue;
    const td = Math.hypot(t.x - x, t.y - y);
    if (td > K.len * CELL * .85 || td < 1.5 * CELL || !hasLineOfSight(x, y, t.x, t.y)) continue;
    out.push({ x, y, d });
  }
  if (!out.length) return null;
  out.sort((a, b) => a.d - b.d);
  return out[Math.floor(Math.random() * Math.min(4, out.length))];
}
const ffFkMouth = ph => ({ x: ph.x, y: ph.y - 30 - (ph.onLand ? 20 : 0) });
// 對準目標，開始畫扇形預警
function ffFkAim(ph, t) {
  const K = FINAL_FIGHT.pFishK, S = ph.fk, m = ffFkMouth(ph), mid = Math.atan2(t.y - m.y, t.x - m.x), dir = Math.random() < .5 ? 1 : -1;
  S.step = 'aim'; S.t = 0; ph.flip = t.x < ph.x;
  ph.dir = dir; ph.a0 = mid - dir * K.sweep / 2; ph.a = ph.a0; ph.hit = new Set();
  ph.len = Math.min(K.len * CELL, Math.hypot(t.x - m.x, t.y - m.y) + 3 * CELL);
  phSfx(ph, 'fishSpray', .5);
}
// 水柱從嘴巴往 ang 方向噴，碰到牆就停
function ffFkBeamEnd(ph, ang) {
  const m = ffFkMouth(ph), ux = Math.cos(ang), uy = Math.sin(ang);
  for (let d = 8; d <= ph.len; d += 8) if (solidBlocksPoint(m.x + ux * d, m.y + uy * d)) return { x: m.x + ux * (d - 8), y: m.y + uy * (d - 8) };
  return { x: m.x + ux * ph.len, y: m.y + uy * ph.len };
}
function ffFkTick(ph, dt) {
  const K = FINAL_FIGHT.pFishK, S = ph.fk, p = G.player, art = ffPhArtOf(ph); S.t += dt;
  const fly = (secs, h) => {   // 拋物線飛過去；回傳 true＝落地了
    const k = Math.min(1, S.t / Math.max(.01, secs));
    ph.x = S.from.x + (S.to.x - S.from.x) * k; ph.y = S.from.y + (S.to.y - S.from.y) * k;
    ph.z = Math.sin(k * Math.PI) * h; ph.tilt = (ph.flip ? 1 : -1) * -.45 * (1 - 2 * k);   // 起跳頭朝上、落下頭朝下
    if (k < 1) return false;
    ph.z = 0; ph.tilt = 0; return true;
  };
  const fake = () => ({ x: ph.x, y: ph.y, drawWidth: art.w });
  const waterLand = () => {   // 落水：大水花、溢水推人（大小照魚頭王的 surge）、畫面搖晃
    if (typeof fkSplash === 'function' && typeof FISH_KING !== 'undefined') { try { fkSplash(fake(), FISH_KING.splashSize, true); } catch (_) { ffSplash(ph.x, ph.y, 1.3); } }
    else ffSplash(ph.x, ph.y, 1.3);
    if (typeof fkWaterImpact === 'function') { try { fkWaterImpact(fake()); } catch (_) {} }
  };
  if (S.step === 'hop') {
    if (!fly(K.hopSecs, K.hopHeight)) return;
    waterLand();
    if (ffFkNextHop(ph)) return;
    const t = ph.who && ph.who.hp > 0 && ffInRange(ph.who) ? ph.who : ffTargets()[0];
    if (!t) { ffPhOut(ph); return; }
    S.target = t;
    const spot = ffFkLandSpot(ph, t);
    if (spot) { S.step = 'jump'; S.t = 0; S.from = { x: ph.x, y: ph.y }; S.to = spot; ph.flip = spot.x < ph.x; ffSplash(ph.x, ph.y, 1); phSfx(ph, 'fishSpray', .5); }
    else ffFkAim(ph, t);   // 附近找不到能跳上去的岸：從水裡噴
    return;
  }
  if (S.step === 'jump') {   // 跳上岸（高台）：重重落地
    if (!fly(K.jumpSecs, K.jumpHeight)) return;
    ph.onLand = true;
    if (typeof fkLandImpact === 'function') { try { fkLandImpact(fake()); } catch (_) {} }
    const t = S.target && S.target.hp > 0 ? S.target : ffTargets()[0];
    if (t) ffFkAim(ph, t); else { S.step = 'stay'; S.t = 0; }
    return;
  }
  if (S.step === 'aim') { if (S.t >= K.aim) { S.step = 'fire'; S.t = 0; ph.boomed = false; } return; }
  if (S.step === 'fire') {   // 水柱橫掃：掃到的人扣血、往遠離牠的方向沖開，旁邊有水的話往水裡沖（沖下高台掉進水裡）
    const k = Math.min(1, S.t / K.beam); ph.a = ph.a0 + ph.dir * K.sweep * k;
    const m = ffFkMouth(ph), end = ffFkBeamEnd(ph, ph.a); ph.end = end;
    const ux = Math.cos(ph.a), uy = Math.sin(ph.a), L = Math.hypot(end.x - m.x, end.y - m.y), R = K.width / 2, dmg = ffDmgOf(K.damage);
    const hitBy = a => { const along = (a.x - m.x) * ux + (a.y - m.y) * uy; if (along < 0 || along > L + 10) return false; return Math.abs((a.x - m.x) * uy - (a.y - m.y) * ux) <= R + 12; };
    const push = a => {
      const [px, py] = typeof fkPushToWater === 'function' ? fkPushToWater(a, ux, uy, K.knock * CELL, K.toWater) : [ux, uy];
      if (typeof knockActor === 'function') knockActor(a, px, py, K.knock * CELL, .4);
      if (a !== G.player) { a.navPath = null; a.navGoal = null; }
    };
    if (p && p.hp > 0 && !ph.hit.has(p) && !p.vineCap && hitBy(p)) { ph.hit.add(p); ffHitPlayer(p, dmg, '幻影魚頭王的水砲'); push(p); }
    for (const t of G.towers || []) if (t.hp > 0 && !ph.hit.has(t) && !t.vineCap && hitBy(t)) { ph.hit.add(t); ffHitSentry(t, dmg); push(t); }
    if (!ph.boomed) { ph.boomed = true; if (typeof addShake === 'function') addShake(5); phSfx(ph, 'fishSpray', 1); }   // 跟魚頭王一樣：噴水砲的聲音
    if (typeof fkCannonDrops === 'function' && typeof FISH_KING !== 'undefined') fkCannonDrops({}, { x: m.x, y: m.y, z: 50 }, end, dt); else if (Math.random() < dt * 10) ffSplash(end.x, end.y, .6);
    if (k < 1) return;
    S.step = 'stay'; S.t = 0;
    return;
  }
  if (S.step === 'stay') {   // 噴完待一下；在岸上的話跳回最近的水裡
    if (S.t < K.stay) return;
    if (!ph.onLand) { ffPhOut(ph); return; }
    const back = ffWaterSpotsAll(ph.x, ph.y, 0, K.reach + 2).sort((a, b) => Math.hypot(a.x - ph.x, a.y - ph.y) - Math.hypot(b.x - ph.x, b.y - ph.y))[0];
    if (!back) { ffPhVanish(ph); return; }   // 水退了：直接消失
    S.step = 'back'; S.t = 0; S.from = { x: ph.x, y: ph.y }; S.to = back; ph.flip = back.x < ph.x;
    return;
  }
  if (S.step === 'back') {
    if (!fly(K.jumpSecs * .85, K.jumpHeight * .8)) return;
    ph.onLand = false; waterLand(); ffPhOut(ph);
  }
}
// 水花（共用池核的皇冠水花就用它，沒有的話用光圈）
function ffSplash(x, y, big) {
  if (typeof poolCrownSplash === 'function') { try { poolCrownSplash(G.poolSplash || (G.poolSplash = []), x, y, 1.2 * big); return; } catch (_) {} }   // 池核那套皇冠水花（魚頭王也用這個）
  G.effects.push({ ring: true, x, y, r: 6, r2: 60 * big, life: .45, life0: .45, color: '#bfe6ff' });
  G.effects.push({ ring: true, x, y, r: 4, r2: 36 * big, life: .3, life0: .3, color: '#ffffff' });
}
// 虱目魚王幻影吐的東西：隨機挑一種玩家蓋的建築的圖（js/build.js 的 BUILD_ORDER，地雷除外）
function ffLobItem() {
  const ids = typeof BUILD_ORDER !== 'undefined' ? BUILD_ORDER : [];
  const list = typeof OBSTACLES !== 'undefined' ? OBSTACLES.filter(o => ids.includes(o.id) && !o.trap && o.id !== 'landmine' && typeof obstacleImgs !== 'undefined' && obstacleImgs[o.id]) : [];
  const o = list.length ? list[Math.floor(Math.random() * list.length)] : null;
  if (!o) return { type: '', w: 1, h: 1 };
  const orient = 'h', d = o.h || {};   // 建築一律用正面的圖（跟蓋建築一樣）
  return { type: o.id, orient, w: d.w || 1, h: d.h || 1 };
}
// 落地：跟虱目魚王一樣（js/milkfish-king.js 的 mkItemLand）：灰塵圈、碎屑、震動、撞擊聲，建築碎成好幾塊噴開
function ffLobLand(l) {
  const M = FINAL_FIGHT.pMilk, x = l.x, y = l.y;
  if (typeof deepWaterAtPoint === 'function' && deepWaterAtPoint(x, y)) { ffSplash(x, y, .8); return; }   // 掉進水裡：濺水花
  G.effects.push({ ring: true, x, y: y + 6, r: 6, r2: M.r, life: .35, life0: .35, color: '#d9d2c0' });
  for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 120; G.effects.push({ particle: true, kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 40, r: 2 + Math.random() * 2.5, life: .45, life0: .45, color: '#9a9283' }); }
  if (typeof bossImpact === 'function') bossImpact(x, y, 6, .05); else if (typeof addShake === 'function') addShake(4);
  if (typeof sfxAt === 'function') sfxAt('knock2', x, y, 1.1, 'ff-mk-land');
  if (l.o && l.o.type && typeof mkShatter === 'function') { try { mkShatter(l.o, x, y); } catch (_) {} }
}
function ffLobsStep(dt) {
  const F = G.finalFight, M = FINAL_FIGHT.pMilk, p = G.player;
  for (const l of F.lobs) {
    l.t += dt;
    if (l.t >= l.warn && !l.done) {
      l.done = true;
      const dmg = typeof difficultyDamage === 'function' ? difficultyDamage(M.damage, true) : M.damage;
      if (p && p.hp > 0 && Math.hypot(p.x - l.x, p.y - l.y) <= M.r) ffHitPlayer(p, dmg, '幻影虱目魚王吐的東西');
      for (const t of G.towers || []) if (t.hp > 0 && Math.hypot(t.x - l.x, t.y - l.y) <= M.r) ffHitSentry(t, dmg);
      ffLobLand(l);
    }
    else l.spin += l.spinV * dt;   // 飛在空中邊轉
  }
  F.lobs = F.lobs.filter(l => !l.done);
}
// 淹水時從水裡生出水中怪物；水退時沒打完的消失
function ffFloodMobsStep() {
  const F = G.finalFight, flooded = ffFlooded();
  if (flooded && !F.floodMobsDone) {
    F.floodMobsDone = true;
    const n = Math.max(0, Math.round(FINAL_FIGHT.floodMobs.count)), list = (typeof ACTIVE_MONSTERS !== 'undefined' ? ACTIVE_MONSTERS : []).filter(m => FF_FLOOD_MOBS.includes(m.id));
    for (let i = 0; i < n && list.length; i++) {
      const spec = list[Math.floor(Math.random() * list.length)], p = G.player || ffBodyCenter();
      const spot = ffWaterSpotNear(p.x, p.y, 3, 12) || ffWaterSpotNear(p.x, p.y, 3, 999); if (!spot) break;   // 溫特附近沒有水：整片水裡隨便挑
      const m = createMonster(spec, spot.x, spot.y);
      if (typeof aquaSpawned === 'function') aquaSpawned(m);
      if (typeof finalStageBuff === 'function') finalStageBuff(m);
      m.ffFlood = true; G.enemies.push(m);
      ffSplash(spot.x, spot.y, .7);
    }
  }
  if (!flooded && F.floodMobsDone) {
    F.floodMobsDone = false;
    for (const e of G.enemies) if (e.ffFlood && !e.dead) { e.dead = true; e.hp = 0; ffSplash(e.x, e.y, .6); }
    G.enemies = G.enemies.filter(e => !e.dead || e.finalBoss);
  }
}
function ffDrawPhantoms3(ctx) {
  const F = G.finalFight, now = performance.now() / 1000, P = FINAL_FIGHT.phantom;
  // 虱目魚王吐的東西：紅圈＋拋物線飛過去
  for (const l of F.lobs) {
    if (l.t < 0) continue;
    const M = FINAL_FIGHT.pMilk, k = Math.min(1, l.t / l.warn);
    if (typeof mkDrawTarget === 'function') { ctx.save(); ctx.globalAlpha = 1; try { mkDrawTarget(ctx, l.x, l.y, M.r, k, k > .5); } catch (_) {} ctx.restore(); }   // 跟虱目魚王一樣的落點紅圈（js/milkfish-king.js）
    else { ctx.globalAlpha = .2 + .3 * k; ctx.fillStyle = '#ff3a5a'; ctx.beginPath(); ctx.ellipse(l.x, l.y, M.r * k, M.r * .5 * k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .7; ctx.strokeStyle = '#ff8aa0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(l.x, l.y, M.r, M.r * .5, 0, 0, Math.PI * 2); ctx.stroke(); }
    // 飛在空中的建築：跟虱目魚王一樣（地上的影子＋邊轉邊飛的建築圖）
    const x = l.x0 + (l.x - l.x0) * k, gy = l.y0 + (l.y - l.y0) * k, h = Math.sin(k * Math.PI) * 160;
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(0,0,0,${.15 + .2 * k})`; ctx.beginPath(); ctx.ellipse(x, l.y0 + 140 + (l.y - l.y0 - 140) * k + 8, 16 + 8 * k, 6, 0, 0, Math.PI * 2); ctx.fill();
    const img = l.o && typeof mkItemImage === 'function' ? mkItemImage(l.o) : null, w = (l.o ? l.o.w : 1) * CELL * .9, hh = (l.o ? l.o.h : 1) * CELL * .9;
    ctx.save(); ctx.translate(x, gy - h); ctx.rotate(l.spin || 0);
    if (img) { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -w / 2, -hh / 2, w, hh); }
    else { ctx.globalAlpha = .9; ctx.fillStyle = '#a86bff'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  for (const ph of F.phantoms) {
    const art = FF_PHANTOM_ART[ph.kind]; if (!art || !art.water) continue;
    const a = ffPhFade(ph), flick = .85 + .15 * Math.sin(now * 13 + ph.seed);
    // 魚頭王：瞄準時地上畫出扇形預警，噴的時候一道水柱橫掃過去
    const fkS = ph.kind === 'fk' && ph.state === 'act' ? ph.fk : null;
    if (fkS && ph.len && (fkS.step === 'aim' || fkS.step === 'fire')) {
      const K = FINAL_FIGHT.pFishK, m = ffFkMouth(ph), lo = Math.min(ph.a0, ph.a0 + ph.dir * K.sweep), hi = Math.max(ph.a0, ph.a0 + ph.dir * K.sweep);
      if (fkS.step === 'aim') {
        const aimK = Math.min(1, fkS.t / K.aim);
        ctx.save(); ctx.globalAlpha = .12 + .25 * aimK; ctx.fillStyle = '#3aa8ff';
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, ph.len, lo, hi); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .7; ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      } else if (ph.end) {
        const ex = ph.end.x, ey = ph.end.y;
        if (typeof fkDrawCannon === 'function' && typeof FISH_KING !== 'undefined') {   // 跟魚頭王一樣的水柱（js/fish-king.js：嘴巴細、越往前越粗、白色水流線、氣泡反光）
          const sw = FISH_KING.cannon.sweep, t = fkS.t / K.beam * sw;
          try { fkDrawCannon(ctx, { cannon: { t, end: { x: ex, y: ey }, seed: ph.seed } }, { x: m.x, y: m.y, z: 50 }, now); } catch (_) {}
        } else {
          ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(ph.a);
          ctx.globalAlpha = .85; const g = ctx.createLinearGradient(0, -K.width / 2, 0, K.width / 2); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(.5, 'rgba(230,248,255,.95)'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, -K.width / 2, Math.hypot(ex - m.x, ey - m.y), K.width);
          ctx.restore();
        }
      }
    }
    // 小丑魚跳在空中：落水會砸到的範圍（藍圈）
    if (ph.kind === 'pb' && ph.state === 'act' && ph.z > 0) {
      const C = FINAL_FIGHT.pClown, k = Math.min(1, ph.z / Math.max(1, C.height));
      ctx.globalAlpha = .15 + .2 * k; ctx.fillStyle = '#1f6ab0'; ctx.beginPath(); ctx.ellipse(ph.x, ph.y, C.radius, C.radius * .5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .7; ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ph.x, ph.y, C.radius, C.radius * .5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const src = ph.kind === 'mk' && ph.state === 'act' && ph.t < .6 ? art.attack : ph.kind === 'pb' && ph.z > 0 && art.air ? art.air : art.img;
    const im = ffGhost(src); if (!im) continue;
    // 身體泡在水裡：跟原本泡在水裡的怪物一樣（js/water.js 的 drawWaded）——水面以上照常、水面以下半透明（phantom.waterSee），
    // 水面一圈一圈往外擴散的波紋；飛在空中、站在岸上時整隻畫
    const z = ph.z || 0, whole = z > 0 || ph.onLand, bob = whole ? 0 : Math.sin(now * 2 + ph.seed) * 3, squash = ph.squash || 0;
    if (whole) { ctx.globalAlpha = .25 * a; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ph.x, ph.y + 4, art.w * .3 * (1 - Math.min(.5, z / 600)), art.w * .08, 0, 0, Math.PI * 2); ctx.fill(); }   // 地上／水面的影子
    const show = .62 - .18 * squash;   // 露出水面的部分（蹲低蓄力時往下沉一點）
    const body = () => {
      ctx.save(); ctx.translate(ph.x, ph.y - z + bob);
      if (ph.tilt) ctx.rotate(ph.tilt);
      if (ph.flip) ctx.scale(-1, 1);
      ctx.globalAlpha = P.alpha * a * flick; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -art.w / 2, whole ? -art.h : -art.h * show, art.w, art.h);
      ctx.restore();
    };
    if (whole || typeof drawWaded !== 'function') { body(); continue; }
    const wade = { w: { depth: 1 - show, see: P.waterSee ?? .4 }, bottom: ph.y + art.h * (1 - show), height: art.h, width: art.w * .62, noBase: true,
      ripple: { speed: .45, rings: 3, grow: 1.2, alpha: .5 * a, noBase: true, phase: ph.seed % 1 } };
    const wa = ph.wadeProxy || (ph.wadeProxy = {});
    wa.x = ph.x; wa.y = ph.y; wa.floatPose = { rot: 0, pivot: 0, dy: 0, wade };
    drawWaded(wa, 'float', body);   // 水面線（ph.y）以上照常、以下半透明，前後兩半圈波紋
  }
  ctx.globalAlpha = 1;
}

// ---- 打蛇王時的菁英體 ----
// 蛇王大吼時把小怪震散，但菁英體留下來（ffRoar）；之後每隔一段時間從「時間裂縫」叫出幾隻菁英體
// （菁英體＝一般怪物的加強版，js/elite-mob.js；這裡叫出來的也有最終關卡的體型、攻擊加強）
function ffEliteStep(dt) {
  const F = G.finalFight, E = FINAL_FIGHT.elites;
  if (F.rw) return;   // 倒帶預告中不叫
  F.elT -= dt;
  if (F.elT > 0) return;
  const [lo, hi] = E.every; F.elT = lo + Math.random() * Math.max(0, hi - lo);
  const alive = (G.enemies || []).filter(e => e.eliteMob && !e.dead && e.hp > 0).length;
  const many = F.boss && F.boss.hp / F.boss.maxhp < FINAL_FIGHT.phantom.lowAt, [a, b] = many ? E.many : E.few;
  const n = Math.min(Math.max(0, E.max - alive), Math.round(a + Math.random() * Math.max(0, b - a)));
  for (let i = 0; i < n; i++) ffSummonElite();
}
function ffSummonElite() {
  const E = FINAL_FIGHT.elites, tg = ffTargets(); if (!tg.length) return null;
  const who = tg[Math.floor(Math.random() * tg.length)];
  // 可以當菁英的一般怪物：不出 BOSS、不出水中怪物、編輯器勾掉的不出
  const list = (typeof finalStageCatalog === 'function' ? finalStageCatalog(ACTIVE_MONSTERS) : ACTIVE_MONSTERS)
    .filter(m => !(typeof eliteFor === 'function' && eliteFor(m.id).off) && !(typeof FS_NO_EARLY !== 'undefined' && FS_NO_EARLY.includes(m.id)));
  if (!list.length) return null;
  let spot = null;
  for (let k = 0; k < 24 && !spot; k++) {   // 目標周圍 near 格內、站得住的地方
    const a = Math.random() * Math.PI * 2, d = (E.near[0] + Math.random() * (E.near[1] - E.near[0])) * CELL;
    const x = who.x + Math.cos(a) * d, y = who.y + Math.sin(a) * d * .7, [c, r] = cellAt(x, y);
    if (!inGrid(c, r) || isWall(c, r) || G.grid[c + ',' + r]) continue;
    if (typeof spawnInDeepWater === 'function' && spawnInDeepWater(c, r)) continue;
    spot = center(c, r);
  }
  if (!spot) return null;
  const spec = list[Math.floor(Math.random() * list.length)];
  const m = createMonster(spec, spot[0], spot[1]);
  if (typeof finalStageBuff === 'function') finalStageBuff(m, true);   // 最終關卡的加強（不再另外抽菁英）
  if (typeof makeEliteMob === 'function') makeEliteMob(m);
  m.ffElite = true;
  G.enemies.push(m);
  // 時間裂縫：地上的時間魔法陣＋往內縮的紫色光圈＋紫黑霧
  ffSigil(spot[0], spot[1]);
  G.effects.push({ ring: true, x: spot[0], y: spot[1], r: 70, r2: 6, life: .5, life0: .5, color: '#b98bff' });
  G.effects.push({ ring: true, x: spot[0], y: spot[1], r: 4, r2: 50, life: .4, life0: .4, color: '#ffffff' });
  if (typeof pushCorrosionMist === 'function') for (let i = 0; i < 4; i++) pushCorrosionMist(spot[0] + (Math.random() - .5) * 30, spot[1] + (Math.random() - .5) * 16, (Math.random() - .5) * 20, -15);
  if (typeof sfxAt === 'function') sfxAt('corrosionImpact', spot[0], spot[1], .55, 'ff-elite');
  if (typeof systemNotice === 'function') systemNotice(FINAL_FIGHT.name + ' 從時間的裂縫叫出了菁英' + (spec.name || '異質體') + '！', true);
  if (typeof finalBossThreat === 'function') finalBossThreat('random');   // 叫出菁英：其中一條蛇張嘴
  return m;
}

// ---- 打倒 ----
// 蛇王倒下後：還在淹水（漲水中、淹著、快要退）就直接開始退水，不跳「水位即將下降……」；退乾之後不會再漲
function ffDeathDrain() {
  if (!ffTideOn()) return;
  const F = G.finalFight, s = poolTide(); if (!s) return;
  F.floodPlanned = false; F.floodHoldT = 0;
  if (s.phase === 'rising' || s.phase === 'high' || s.phase === 'drainSoon') { s.phase = 'draining'; s.drainFromRise = false; s.notice = null; }
  if (s.phase === 'low') s.riseAt = Infinity;
}
function ffStartDeath() {
  const F = G.finalFight; if (F.phase === 'dying' || F.phase === 'dead') return;
  if (!F.deathCredited) {   // 只記一次：逃跑時陣亡、回到這一刻重新逃跑時不會再記
    F.deathCredited = true;
    if (F.boss && typeof bestiaryRecordKill === 'function') bestiaryRecordKill(F.boss);   // 怪物圖鑑的消滅次數（js/bestiary.js；牠不走 onEnemyDeath，要自己記）
    if (F.boss && typeof battleKillCredit === 'function') battleKillCredit(F.boss);   // T-Pad 作戰紀錄的戰績（js/tpad-battle-log.js）
  }
  finalEscapeSnapshot();   // 記下蛇王剛倒下這一刻的整個戰場：逃跑時陣亡就回到這裡重新逃（js/final-collapse.js）
  F.phase = 'dying'; F.deathT = 0; F.foRocks = []; F.foRoar = null; F.warns = []; F.shots = []; F.rw = null; F.gray = 0; F.clock = 0; F.phantoms = []; F.pearls = []; F.roots = []; F.hats = []; F.circles = []; F.dustz = []; F.fists = []; F.lobs = []; F.venoms = []; F.venomRoar = null; F.slows = []; F.slowRoar = null;
  if (typeof finalCollapseDeathCam === 'function') finalCollapseDeathCam();   // 鏡頭聚焦蛇王看完倒下表演，再接大廳崩塌（js/final-collapse.js）
}
function ffDeathBurst() {
  const c = ffBodyCenter();
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 20, r2: 600, life: 1, life0: 1, color: '#ffffff' });
  G.effects.push({ ring: true, x: c.x, y: c.y, r: 10, r2: 380, life: .8, life0: .8, color: '#c78bff' });
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 260, L = .7 + Math.random() * 1;
    G.effects.push({ coreMote: true, dark: Math.random() < .35, x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2 + Math.random() * 3.5, life: L, life0: L, drag: 2 });
  }
  if (typeof addLightFlash === 'function') addLightFlash('core', c.x, c.y, 2.5);
  if (typeof addShake === 'function') addShake(16);
  if (typeof sfxAt === 'function') { sfxAt('bigBoom', c.x, c.y, 1, 'ff-death', 'FINAL_BOSS'); sfxAt('glassBreak3', c.x, c.y, 1, 'ff-death2'); }
}

// ---- 給其他程式問的 ----
// 擋住結算：BOSS 還沒打倒前，核心全破也不算過關（js/final-stage.js 的 finalStageHoldsClear 一起看）
function finalFightHoldsClear() { const F = G && G.finalFight; return !!F && F.phase !== 'dead' && F.phase !== 'escaped'; }   // escaped＝崩塌時搭上捷運逃出去了（js/final-collapse.js）
// 本體畫在哪（影子的位置）；打倒後消失
function finalFightPos() { const F = G && G.finalFight; if (!F) return undefined; if (F.phase === 'dead') return null; if (typeof finalPillarHidesBoss === 'function' && finalPillarHidesBoss()) return null;   // 還沒出現（js/final-pillar.js）
  return F.pos || undefined; }
// 身體中心（世界座標）
function ffBodyCenter() {
  const F = G && G.finalFight, p = (F && F.pos) || finalBossSpotRaw() || { x: 0, y: 0 };
  const b = finalBossBodyPos(p.x, p.y, performance.now() / 1000);
  return { x: b.x, y: b.y - FINAL_FIGHT.hitBox.up * FINAL_BOSS.scale };
}
// 被打到的範圍（js/game.js 的 targetBodyBox 先問這裡）
function finalBossBox(e) {
  const c = ffBodyCenter(), w = FINAL_FIGHT.hitBox.w * FINAL_BOSS.scale, h = FINAL_FIGHT.hitBox.h * FINAL_BOSS.scale;
  return { x0: c.x - w / 2, y0: c.y - h / 2, x1: c.x + w / 2, y1: c.y + h / 2, cx: c.x, cy: c.y };
}
// 蛇王身上的紫光（js/lighting.js 的 visualLights）：大廳很暗，讓玩家看得到牠
function finalFightLights() {
  const F = G && G.finalFight; if (F && F.pos && F.coreBroken) { const c = ffBodyCenter(); return [{ x: c.x, y: c.y, r: 260, life: 1, life0: 1, power: .5, color: [160, 150, 180] }]; }   // 核心破掉後：只留一點灰光，看得到變暗的 BOSS 被埋（js/final-collapse.js）
  if (!F || !F.pos || F.phase === 'dead' || F.phase === 'wait' || (typeof finalPillarHidesBoss === 'function' && finalPillarHidesBoss())) return [];
  const c = ffBodyCenter();
  const out = [{ x: c.x, y: c.y, r: 260, life: 1, life0: 1, power: .55, color: [190, 120, 255] }];
  const S = FINAL_FIGHT.sigil;   // 召喚魔法陣也會照亮附近（大廳很暗）
  if (S.glow > 0) for (const s of F.sigils || []) { const a = Math.min(1, s.t / .25) * Math.min(1, (s.life - s.t) / .6); out.push({ x: s.x, y: s.y, r: S.size * .75, life: a, life0: 1, power: .6 * S.glow, color: [200, 140, 255] }); }
  return out;
}

// ---- 畫面 ----
// 跟地板、人物一起排前後：裂開表演的地板（最底下）、地上的碎石
function finalFightSortables(list) {
  const F = G && G.finalFight; if (!F) return;
  if (F.crackK > 0 && !F.cracked) list.push({ y: -1e9, draw: () => ffDrawCrackAnim(ctx) });
  if (F.cracked && ffTideOn()) list.push({ y: -1e9 + 2, draw: () => ffDrawWater(ctx) });   // 淹水
  if (F.venoms && F.venoms.length) list.push({ y: -1e9 + 3, draw: () => ffDrawVenoms(ctx) });
  if (F.slows && F.slows.length) list.push({ y: -1e9 + 3.5, draw: () => ffDrawSlows(ctx) });   // 時間泥沼（貼在地板上）
  if (F.sigils && F.sigils.length) list.push({ y: -1e9 + 4, draw: () => ffDrawSigils(ctx) });   // 召喚魔法陣（貼在地板上）   // 毒液池（貼在地板上，人物踩在上面）
  if (typeof finalOresSortables === 'function') finalOresSortables(list);
  if (typeof finalCollapseSortables === 'function') finalCollapseSortables(list);   // 崩塌：破洞、裝飾柱、埋住 BOSS 的碎石（js/final-collapse.js）   // 落石影子、落地的特殊礦（js/final-ores.js）
  if (F.rubble.length) list.push({ y: -1e9 + 1, draw: () => {
    for (const r of F.rubble) {
      if (r.file) ffDrawRock(ctx, r, r.x, r.y + 4, r.sc, Math.min(1, r.life / 3));
    }
  } });
}
// 黑幕上面（世界座標）：招式預告、紫晶、落石、登場的熄燈和蛇眼、碎片
function drawFinalFightFx(ctx) {
  const F = G && G.finalFight; if (!F) return;
  const now = performance.now() / 1000;
  ctx.save();
  ffDrawPhantoms(ctx); ffDrawPhantoms2(ctx); ffDrawPhantoms3(ctx);
  if (typeof drawFinalOresFx === 'function') drawFinalOresFx(ctx);
  if (typeof drawFinalCollapseFx === 'function') drawFinalCollapseFx(ctx);   // 崩塌：柱子影子、掉下來的柱子、指向列車的箭頭（js/final-collapse.js）   // 正在掉下來的落石、礦、補給（js/final-ores.js）   // 幻影 BOSS 和它們的招式（第三組＝水中幻影）
  // 紫晶彈幕的預告線
  if (F.warns.length) {
    const c = ffCorePoint(), V = FINAL_FIGHT.volley, n = Math.max(1, Math.round(V.count));
    for (const w of F.warns) {
      const k = Math.min(1, w.t / w.warn);
      ctx.globalAlpha = .25 + .45 * k; ctx.strokeStyle = '#d06bff'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      for (let i = 0; i < n; i++) { const a = w.ang + (n === 1 ? 0 : (i / (n - 1) - .5) * V.spread); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(a) * 260, c.y + Math.sin(a) * 260); ctx.stroke(); }
      ctx.setLineDash([]);
    }
  }
  // 紫晶
  for (const s of F.shots) {
    const a = Math.min(1, s.life * 3), img = s.art && typeof monsterImage === 'function' ? monsterImage(s.art) : null;
    ctx.save(); ctx.translate(s.x, s.y);
    // 後面淡淡的紫光
    ctx.globalAlpha = .45 * a; ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 18); g.addColorStop(0, 'rgba(190,120,255,.9)'); g.addColorStop(1, 'rgba(190,120,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a;
    if (img && img.complete && img.naturalWidth) {   // 紫色碎片圖：圖的尖端朝上，轉成朝飛行方向
      const k = FINAL_FIGHT.volley.size || .6, w = img.naturalWidth * k, h = img.naturalHeight * k, prev = ctx.imageSmoothingEnabled;
      ctx.rotate(s.rot + Math.PI / 2); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.imageSmoothingEnabled = prev;
    } else {   // 圖還沒載好：先畫原本的菱形
      ctx.rotate(s.rot); ctx.fillStyle = '#b06bff'; ctx.strokeStyle = '#f1ddff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(0, -4); ctx.lineTo(-8, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // 大團灰塵（裂縫冒出來、天花板飄下來、落石揚起來的）
  for (const d of F.dust) {
    const k = d.t / d.life, a = d.a * Math.min(1, d.t / .3) * (1 - k);
    if (a <= .005) continue;
    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
    g.addColorStop(0, `rgba(118,104,88,${a.toFixed(3)})`); g.addColorStop(.6, `rgba(104,92,78,${(a * .55).toFixed(3)})`); g.addColorStop(1, 'rgba(104,92,78,0)');   // 深一點的灰褐色：米白色地板上才看得出來
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  // 天花板落石（還在空中的）：地上的影子越來越清楚
  for (const r of F.falls) {
    const near = Math.max(0, 1 - r.z / 600);
    ctx.globalAlpha = .15 + near * .4; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.s * (.5 + near), r.s * (.2 + near * .4), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ffDrawRock(ctx, r, r.x, r.y + 4 - r.z, r.sc);
  }
  // 登場：熄燈（整個畫面蓋黑）＋黑暗中的蛇眼
  if (F.dark > 0 || F.eyes > 0) {
    const vw = typeof viewW === 'function' ? viewW() : 2000, vh = typeof viewH === 'function' ? viewH() : 2000;
    if (F.dark > 0) { ctx.globalAlpha = F.dark; ctx.fillStyle = '#000'; ctx.fillRect(cam.x - 50, cam.y - 50, vw + 100, vh + 100); }
    if (F.eyes > 0 && F.pos) {
      const s = FINAL_BOSS.scale, body = finalBossBodyPos(F.pos.x, F.pos.y, now), left = body.x - 311 * s / 2, top = body.y - 342 * s / 2;
      const blink = Math.sin(now * 1.7) > .97 ? .2 : 1;
      const eye = (pt, group, col) => {
        const o = fbGroupOffset(group, now), x = left + pt[0] * s + o.x, y = top + pt[1] * s + o.y;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = F.eyes * blink;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 2), Math.round(y - 1), 4, 2);
        ctx.globalCompositeOperation = 'source-over';
      };
      eye(FINAL_FIGHT.eyeDark, 'dark', 'rgba(235,240,255,.9)');
      eye(FINAL_FIGHT.eyeLight, 'light', 'rgba(255,70,90,.95)');
    }
  }
  // 登場：碎片倒飛（弧線）
  for (const g of F.gather) {
    if (g.t < 0) continue;
    const k = ffEase(Math.min(1, g.t / g.dur)), x = g.x0 + (g.tx - g.x0) * k, y = g.y0 + (g.ty - g.y0) * k - Math.sin(k * Math.PI) * g.bend;
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(g.rot + k * 8);
    ctx.fillStyle = '#9b5cff'; ctx.strokeStyle = '#efdcff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -g.s * 1.4); ctx.lineTo(g.s * .7, 0); ctx.lineTo(0, g.s * 1.4); ctx.lineTo(-g.s * .7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
// 畫面上方（螢幕座標）：變灰、中間的時鐘、BOSS 血條
function drawFinalFightScreen(ctx, cv) {
  const F = G && G.finalFight; if (!F) return;
  if (F.gray > .005) {   // 變灰（跟 SP 低的變灰同一種做法，js/sanity.js）
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const gw = ctx.canvas.width, gh = ctx.canvas.height;   // 照實際畫布的像素（遊戲先畫在比較大的畫布上），才會蓋滿整個畫面
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = F.gray; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, gw, gh);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; const v = Math.round(255 * (1 - F.gray * .25)); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, 0, gw, gh);
    ctx.restore();
  }
  if (typeof drawFinalPillarScreen === 'function') drawFinalPillarScreen(ctx, cv);
  if (typeof drawFinalCollapseHud === 'function') drawFinalCollapseHud(ctx, cv);   // 崩塌倒數（js/final-collapse.js）   // 核心柱：變紫、裂痕、錯位、碎掉、閃黑、血條（js/final-pillar.js）
  if (F.rwNotice) {   // 時間倒帶完：小橫幅（js/pool-tide.js 的 drawSmallBanner），顯示 FF_RW_NOTICE.stay 秒後淡出
    const t = (performance.now() - F.rwNotice.at) / 1000, out = t > FF_RW_NOTICE.stay ? t - FF_RW_NOTICE.stay : 0;
    if (out > .35) F.rwNotice = null;
    else if (typeof drawSmallBanner === 'function') drawSmallBanner(ctx, cv, '時間被倒回了' + FINAL_FIGHT.rewind.record + '秒前', t, out, FF_RW_NOTICE.y);
  }
  if (F.clock > .01) ffDrawBigClock(ctx, cv.width / 2, cv.height * .42, Math.min(cv.width, cv.height) * (F.rw ? FF_RW_NOTICE.clock : .16), F.clock, performance.now() / 1000);   // 時間倒帶時的時鐘比開場表演的大
  if (F.rwFreezeNotice) {   // 時間倒帶發動：小橫幅「時間被凝結了」（畫在時鐘後面才不會被時鐘蓋住）
    const t = (performance.now() - F.rwFreezeNotice.at) / 1000, out = t > FF_RW_NOTICE.stay ? t - FF_RW_NOTICE.stay : 0;
    if (out > .35) F.rwFreezeNotice = null;
    else if (typeof drawSmallBanner === 'function') drawSmallBanner(ctx, cv, FF_RW_NOTICE.freeze, t, out, FF_RW_NOTICE.y);
  }

  const e = F.boss;
  if (e && (F.phase === 'fight' || F.phase === 'crack')) {
    const w = Math.min(560, cv.width * .5), h = 14, x = (cv.width - w) / 2, y = 62, ratio = Math.max(0, e.hp / e.maxhp);
    ctx.save();
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(FINAL_FIGHT.name, cv.width / 2, y - 3); ctx.fillStyle = '#e3b8ff'; ctx.fillText(FINAL_FIGHT.name, cv.width / 2, y - 3);
    ctx.fillStyle = 'rgba(10,6,16,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeStyle = '#a970ff'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0); grad.addColorStop(0, '#5a2bd8'); grad.addColorStop(1, '#d08bff');
    ctx.fillStyle = e.hitT > 0 ? '#ffffff' : grad; ctx.fillRect(x, y, w * ratio, h);
    if (!F.cracked) { ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + w * FINAL_FIGHT.crackAt - 1, y - 3, 2, h + 6); }   // 地板裂開的血量位置
    ctx.restore();
  }
}
// 畫面中間的大時鐘：指針倒著轉
// 畫面中間的大時鐘：用時間泥沼那張羅馬數字時鐘（FF_TIME_ART，染成淡紫色）；圖還沒載好就先用程式畫的
//   指針角度：時間倒帶時照 F.clockAng（變慢時越走越慢、倒帶時倒轉）；開場表演沒有 F.clockAng 就一直倒著轉
const FF_BIG_CLOCK_COLOR = [232, 210, 255];
function ffDrawBigClock(ctx, x, y, R, a, now) {
  const F = G.finalFight, face = ffTimeTint(FF_TIME_ART.face, FF_BIG_CLOCK_COLOR);
  if (face) {
    const ang = F && F.rw && F.clockAng != null ? F.clockAng : -now * 1.2;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
    ctx.fillStyle = 'rgba(20,8,36,.6)'; ctx.beginPath(); ctx.arc(0, 0, R * .97, 0, Math.PI * 2); ctx.fill();   // 錶面底下墊深紫色
    ctx.shadowColor = '#c9a2ff'; ctx.shadowBlur = 16;
    ctx.drawImage(face, -R, -R, R * 2, R * 2);
    for (const [f, an] of [[FF_TIME_ART.hour, ang / 12], [FF_TIME_ART.minute, ang], [FF_TIME_ART.hub, 0]]) {   // 分針轉一圈、時針走一格
      const img = ffTimeTint(f, FF_BIG_CLOCK_COLOR); if (!img) continue;
      ctx.save(); ctx.rotate(an); ctx.drawImage(img, -R, -R, R * 2, R * 2); ctx.restore();
    }
    ctx.restore();
    return;
  }
  ctx.save(); ctx.globalAlpha = a;   // 跟其他畫面介面一樣照目前的縮放畫（不要重設座標，高解析度螢幕會畫歪）
  ctx.fillStyle = 'rgba(20,8,36,.55)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e3c8ff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(t) * R * .8, y + Math.sin(t) * R * .8); ctx.lineTo(x + Math.cos(t) * R * .93, y + Math.sin(t) * R * .93); ctx.stroke(); }
  const m = -now * 9, h2 = -now * .75;   // 長針、短針倒著轉
  ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(m - Math.PI / 2) * R * .75, y + Math.sin(m - Math.PI / 2) * R * .75); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(h2 - Math.PI / 2) * R * .45, y + Math.sin(h2 - Math.PI / 2) * R * .45); ctx.stroke();
  ctx.restore();
}

window.addEventListener('load', () => { if (typeof monsterImage === 'function') (typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => FF_ROCK_ART.big.concat(FF_ROCK_ART.small, FF_VOLLEY_ART, FF_FALL_ROCK_ART.files).forEach(f => monsterImage(f)), 'late'); });   // 先載好落石圖
