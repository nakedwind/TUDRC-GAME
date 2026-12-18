/* ===== 音效：優先播放素材音檔，未對應的效果沿用 Web Audio 合成 =====
   呼叫：sfx('button' | 'menu' | 'switch' | 'blip' | 'place' | 'soothe'
            | 'wave' | 'win' | 'lose' | 'error' | 'berserk' | 'kill')
   調整：改 sounds 裡的參數就能改音色；SFX.volume 設總音量；靜音在設定裡勾選。
   音檔播放：開遊戲時就先把音檔解碼進記憶體（Web Audio），要播時立刻出聲、不會慢半拍。
            如果是直接雙擊 HTML 開啟（file://），瀏覽器不准預先載入，會自動退回舊的播放方式。
   音高變化：VARIED 裡的戰鬥音效每次播放音高、音量都會隨機偏一點，連續命中才不會像同一段錄音重播。
*/
const SFX = (() => {
  let ctx = null, master = null, volume = 0.35, enabled = true;
  const baseFiles = {
    button: '介面/按鈕.mp3',
    menu: '介面/開選單.mp3',
    aidHover: '介面/help_choose_SE.mp3',   // 用急救包選隊員：滑鼠移到某位隊員的頭像上（js/team.js、js/equipment.js）
    aidCannot: '介面/help_choose_can_not.mp3',   // 點急救包但沒有人受傷（js/equipment.js）
    aidStart: '玩家/補血.mp3',   // 開始急救（進度條開始跑，js/equipment.js）；急救完成播 soothe（疏導）
    switch: '介面/切換.mp3',
    blip: '介面/對話框下一頁音效.mp3',
    pcBoot: '介面/windows-xp 開機.mp3',   // 2F應變中心的電腦：打開（js/pc-desktop.js 的 openPcDesktop）
    pcShutdown: '介面/windows-xp 關機.mp3',   // 2F應變中心的電腦：關機（js/pc-desktop.js 的 shutdownPcDesktop）
    place: '設施/放置.mp3',
    demolish: '設施/拆建築.mp3',
    placeLight: '設施/放燈.mp3',   // 放置燈類建築（js/build.js）   // 拆除自己蓋的建築（js/ground-menu.js 的 demolishPlayerBuilding）
    itemPickup: '獎勵/拾取.mp3',
    noticePopup: '介面/提示彈窗.mp3',   // 提示彈窗（住院通知…）：js/item-intro.js 的 sound
    lineMsg: 'LINE/line_b_6.mp3',   // T-Pad 收到隊員傳來的訊息（js/favor-reach.js 的 reachReceive）
    itemReveal: '獎勵/開置物櫃.mp3',   // 第一次拿到東西、開置物櫃開出東西：跳出說明視窗時（js/item-intro.js）
    powerOn: '環境/門與機關/很大聲的開燈.mp3',
    ironGateSlide: '環境/門與機關/鐵門滑動.mp3',
    soothe: '玩家/疏導.mp3',
    sootheEnd: '玩家/疏導2.mp3',   // 溫特疏導的進度條跑完、疏導成功時（js/sentry.js 的 finishSoothe）；開始時播上面的 soothe
    drink: '喝飲料.mp3',   // 喝杏仁水（js/shop.js 的 useSupply）
    eat: '玩家/eat.mp3',   // 吃怪物掉的食物：香蕉、魚、絲瓜（js/food.js 的 useFood）
    wearGear: '穿裝備.mp3',   // 穿上裝備：溫特的防具（js/equipment.js 的 equipToSlot）、幫隊員穿隊員裝備（js/backpack.js、js/squad-page.js）
    // K56 路邊的機車、腳踏車（js/street-vehicles.js）：發動的聲音、撞到人的聲音
    escalatorRide: '設施/手扶梯-緊握扶手.mp3',   // 溫特踩上手扶梯的廣播（js/escalators.js，冷卻 10 秒）
    scooterRev: '環境/機車聲.mp3',
    scooterHorn: '環境/機車喇叭聲.mp3',
    bikeRide: '環境/腳踏車聲.mp3',
    bikeBell: '環境/腳踏車鈴聲.mp3',
    door: '環境/門與機關/關門.mp3',
    backroomDoor: '環境/門與機關/後室開門.mp3',
    doorKnock: '環境/門與機關/敲門.mp3',
    phoneBuzz: '介面/電話震動.mp3',   // 回憶劇情：手機震動（來電，每頁的 sfx 放）
    phonePickup: '介面/接電話.mp3',   // 回憶劇情：接起電話／掛掉電話（同一個聲音）
    storyEdit: '介面/紀錄修改.wav',   // 回憶劇情：觀察紀錄被改掉（低低的存檔確認電子音，tools/make_record_edit_sfx.py 合成；艾德林回憶05 改成「無異常」）
    storyBeep: '介面/BEEP.mp3',   // 回憶劇情：監測器嗶嗶響（艾德林回憶05 觀察紀錄跳出「能量波動異常」）
    glassKnock: '環境/門與機關/敲玻璃門.mp3',   // 回憶劇情：敲玻璃門（每頁演出「敲玻璃」每敲一下播一次，js/story-scene.js）      // 走近後室的門，20% 機率門後傳來敲門聲（data/doors.js 的 knock）
    lockedDoor: '環境/門與機關/關門.mp3',     // 鎖住的房門：轉門把（js/locked-doors.js）
    doorUnlock: '環境/門與機關/關門.mp3',     // 用後室門鑰匙開鎖（js/doors.js）
    chainUnlock: '設施/打磨.mp3',             // 解開神秘門的鎖鏈（js/doors.js）
    mrtGate: '環境/門與機關/剪票口.mp3',      // 捷運閘門刷好遊卡（js/mrt-locks.js）
    mrtUnlock: '設施/打磨.mp3',               // 用異質鑰匙解封捷運入口（js/mrt-locks.js）
    mrtArrive: '環境/門與機關/板南線-藍線.mp3',               // 捷運列車：到站音樂（響 5 秒後列車才出現，js/mrt-train.js）
    mrtArriveRed: '環境/門與機關/淡水信義線-紅線.mp3',        // 捷運列車：紅線車站（R89）的到站音樂（哪個車站用哪首在 data/mrt-train.js 的 stations）
    mrtArriveBlue: '環境/門與機關/板南線-藍線.mp3',           // 捷運列車：藍線車站（B56）的到站音樂
    mrtArriveGreen: '環境/門與機關/松山新店線-綠線.mp3',      // 捷運列車：綠線車站（G11）的到站音樂
    mrtArriveOrange: '環境/門與機關/中和新盧線-橘線.mp3',     // 捷運列車：橘線車站（O666）的到站音樂
    dynamoStart: '設施/發電機發動.mp3',        // 發電機全部打開：發動（只播一次，js/storage-lockers.js；音量在音效編輯器調，預設開大聲 2 倍）
    mrtPowerSteam: '設施/發動蒸氣音.mp3',      // 捷運站發電機最後一台打開：跟發動聲一起播一次蒸氣聲（js/storage-lockers.js）
    mrtPowerHum: '環境/台北捷運(白噪音) 02.m4a',   // 捷運站發電機全部打開：發動聲之後播一次捷運站的環境聲（不循環，js/mrt-train.js 的 mrtPowerOnFx）
    dynamoLoop: '設施/發電機loop.mp3',         // 開著的發電機運轉聲：靠近才聽得到，越近越大聲（一直循環，js/dynamo-sound.js）
    mrtDoorOpen: '環境/門與機關/台北捷運開門聲.mp3',          // 捷運列車：車門打開
    mrtDepartWarn: '環境/門與機關/臺北捷運標準離站警示音.mp3', // 捷運列車：門開好 5 秒後的離站警示音
    mrtDoorWarn: '環境/門與機關/車門即將關閉.mp3',            // 捷運列車：「車門即將關閉」
    mrtDoorClose: '環境/門與機關/台北捷運關門聲.mp3',         // 捷運列車：車門關上
    mrtDepart: '環境/門與機關/列車啟動音.m4a',                // 捷運列車：開走（列車啟動音）
    mrtBrake: '設施/捷運煞車.mp3',                           // 捷運列車：煞車來不及、撞飛花蓮老鼠王前的煞車聲（js/rat-king.js 的死亡表演）
    mrtHorn: '環境/門與機關/列車啟動音.m4a',                  // 捷運列車：鳴笛衝進站撞飛花蓮老鼠王（js/rat-king.js；還沒有鳴笛音檔，先用列車啟動音，可在音效編輯器換）
    elevator: '環境/門與機關/電梯.mp3',
    glassDoorSensor: '環境/門與機關/感應玻璃門.mp3',   // 回憶劇情：感應玻璃門開關（劇情設定「自動門音效」可選，例如艾德林回憶03 的收容室門）
    storyDoor: '環境/門與機關/電梯.mp3',   // 回憶劇情的自動門開關（data/story-scenes.js 的 sfx；先借電梯聲，可在音效編輯器換）
    storyDoorSlam: ['環境/門與機關/關門.mp3', '戰鬥/命中/敲打.mp3'],   // 回憶劇情：用力關門（關門＋敲打一起播）
    storySlap: '戰鬥/近戰/巴掌.mp3',   // 回憶劇情：打巴掌（熱可可事件02-2 溫特打雷德的臉「有蚊子」）
    storyTrash: '環境/丟東西.mp3',   // 回憶劇情：把東西丟進垃圾桶（熱可可事件01-1 溫特丟掉咖啡和紙條）
    storyKnucklesDrop: '環境/指虎掉落.mp3',   // 回憶劇情：指虎掉到地上（熱可可事件01 溫特打完人）
    storyHit: '戰鬥/命中/hit.mp3',   // 回憶劇情：打中人的一下（熱可可事件01 溫特打人，全黑時一句一聲）
    storyPunch: '戰鬥/命中/敲打2.mp3',   // 回憶劇情的出拳（每打出去一拳響一次；js/story-scene.js 的 PUNCH）
    storySandbagBreak: ['戰鬥/元素/腐蝕.mp3', '戰鬥/命中/小撞擊.mp3'],   // 回憶劇情：沙包被打破（腐蝕＋小撞擊一起播）
    storyPartyPopper: 'party-popper.wav',        // 回憶劇情：拉炮（啪一聲＋彩帶沙沙落下；js/story-scene.js 的 pop）
    storyPartyHorn: 'birthday-party-horn.mp3',   // 回憶劇情：吹生日吹笛（js/story-scene.js 的 blow）
    // 廚房音效（從《苦艾與花蜜》的小屋廚房搬來；回憶劇情「阿瓦倫的夢01-2」夢裡的小屋廚房用）
    kitchenStove: '環境/廚房/火爐.mp3',   // 柴火劈啪（一直循環；劇情的「循環音效」）
    kitchenBoil: '環境/廚房/沸騰.mp3',    // 鍋子裡的湯咕嘟咕嘟滾（一直循環；劇情的「循環音效」）
    kitchenLid: '環境/廚房/蓋鍋子.mp3',   // 蓋上鍋蓋／把鍋子拿下來
    kitchenDone: '環境/廚房/煮好.mp3',    // 湯煮好了
    kitchenPickup: '環境/廚房/拿東西.mp3',   // 拿起／放下東西（例如把湯碗放到桌上）
    kitchenEat: '環境/廚房/吃東西.mp3',   // 小口小口喝湯、吃東西
    stairsDown: '環境/腳步/footsteps03 (mp3cut.net).mp3',   // 走逃生樓梯下樓（js/portals.js 的 enterPortal）
    stairsUp: '環境/腳步/footsteps03 (mp3cut.net).mp3',     // 走逃生樓梯上樓（js/portals.js 的 enterPortal）
    gunshot: '戰鬥/槍械/開槍.mp3',   // 隊員開槍、劇情裡開槍（溫特的手槍用下面的 shotPistol）
    // 子彈：每種子彈各自的射擊聲（shot…）、打擊聲（hit…），音效編輯器「子彈」分類可以分開換。預設沿用原本的音檔；
    // 原本沒有聲音的（螢光漆彈打中、麻醉彈打中、雷電彈／治療彈射擊）在 data/sound-settings.js 設成 0%，調高才會響
    shotPistol: '戰鬥/槍械/開槍.mp3',
    shotSniper: '戰鬥/槍械/狙擊槍開槍.mp3',   // 狙擊槍開槍
    boltSniper: '戰鬥/槍械/狙擊槍拉槍機.mp3',   // 狙擊槍開完槍拉槍機、換成狙擊槍（從 狙擊槍reload.mp3 剪出來的）
    reloadSniper: '戰鬥/槍械/狙擊槍reload.mp3',   // 狙擊槍裝填
    hitSniper: '戰鬥/命中/狙擊槍命中.wav',   // 狙擊槍打中怪物（怪物自己的「被打」聲另外會播）
    hitPistol: '戰鬥/命中/hit.mp3',          // 打中沒有專屬「被打」音效的怪物（有專屬的照舊播牠自己的）
    shotFlare: '戰鬥/槍械/射擊.mp3',
    hitFlare: { mode: 'random', files: ['戰鬥/元素/火焰.mp3', '戰鬥/元素/火焰02.mp3'] },   // 照明彈落地
    shotIncendiary: '戰鬥/槍械/射擊.mp3',
    hitIncendiary: { mode: 'random', files: ['戰鬥/元素/火焰.mp3', '戰鬥/元素/火焰02.mp3'] },   // 燃燒彈落地燒出火海
    shotTranq: '戰鬥/槍械/開槍.mp3',
    hitTranq: '戰鬥/命中/hit.mp3',
    shotConfuse: '戰鬥/槍械/開槍.mp3',       // 混亂彈（先借麻醉彈的聲音）
    hitConfuse: '戰鬥/命中/漆彈打中.wav',    // 混亂彈打中：跟螢光漆彈打中同一個音檔
    shotPaint: '戰鬥/槍械/開槍.mp3',
    hitPaint: '戰鬥/命中/漆彈打中.wav',      // 濕濕的「啪」＋油漆噴濺（tools/make_missing_sfx.py 合成）
    shotSplit: '戰鬥/槍械/開槍.mp3',
    hitSplit: '戰鬥/命中/hit.mp3',           // 同 hitPistol：沒有專屬「被打」音效的怪物才播
    shotFlash: '介面/切換.mp3',
    hitFlash: '戰鬥/爆炸/小爆炸.mp3',        // 落地爆閃（另外還會疊一聲 glassBreak3）
    shotShock: '戰鬥/槍械/開槍.mp3',
    hitShock: '戰鬥/元素/雷電.mp3',
    shotHeal: '戰鬥/槍械/開槍.mp3',
    hitHeal: '玩家/疏導.mp3',
    shotSticky: '戰鬥/槍械/開槍.mp3',
    hitSticky: '怪物/史萊姆/slime-land.mp3',   // 黏膠落地
    shotKnock: '戰鬥/槍械/開槍.mp3',
    hitKnock: '戰鬥/近戰/classic-punch.mp3',     // 打中怪物（怪物沒有專屬「被打」音效時）
    knockWall: '戰鬥/命中/小撞擊.mp3',           // 被推去撞牆
    trackJump: '玩家/jumping.mp3',               // 跳下、跳上捷運軌道（js/mrt-track.js；溫特、隊友、怪物都會）
    trainHit: ['玩家/slime-hit.mp3', '戰鬥/命中/小撞擊.mp3'],   // 溫特、隊員被捷運列車撞飛（slime-hit＋小撞擊一起播，小撞擊比較大聲：LAYER_GAIN）
    reload: '戰鬥/槍械/reload.mp3',
    ammoRefill: '戰鬥/槍械/reload02.mp3',   // 營地的彈藥箱補子彈（js/camp-supply.js 的 campBoxMove）
    boxLand: '介面/放進格子.wav',           // 物資箱、彈藥箱：搬過去的東西落進格子（js/camp-supply.js 的 campBoxFly）
    magLoad: '戰鬥/槍械/reload02.mp3',      // 背包裡把子彈裝進彈匣、彈匣格互換（js/backpack.js）
    monsterHit: '戰鬥/命中/hit.mp3',
    fireImpact: { mode: 'random', files: ['戰鬥/元素/火焰.mp3', '戰鬥/元素/火焰02.mp3'] },
    lightningImpact: '戰鬥/元素/雷電.mp3',
    corrosionImpact: ['戰鬥/元素/腐蝕.mp3', '戰鬥/元素/腐蝕02.mp3'],   // 異質核心甦醒／碎掉、吐酸史萊姆的酸落地：腐蝕＋腐蝕02 一起播（原本是 腐蝕命中.wav）
    avarenCorrosion: ['戰鬥/元素/腐蝕.mp3', '戰鬥/元素/腐蝕02.mp3'],   // 阿瓦倫的腐蝕攻擊打中：腐蝕＋腐蝕02 一起播
    campWarning: '設施/警告聲.mp3',
    monsterDown: '怪物/共用/怪物倒下.mp3',
    rangedShot: '戰鬥/槍械/射擊.mp3',
    knock2: '戰鬥/命中/敲打2.mp3',
    cleaver: '戰鬥/近戰/菜刀.mp3',
    meleeAttack: '戰鬥/近戰/近戰攻擊.mp3',
    swordSwing: '戰鬥/近戰/揮劍.mp3',
    heartbeat: '玩家/心跳.mp3',
    achievement: '獎勵/升級.mp3',
    coin: '獎勵/經費入帳.wav',   // 戰鬥地圖一開始跳出經費卡（js/fund-card.js）：硬幣「叮叮」（tools/make_missing_sfx.py 合成）
    glassBreak: '環境/破壞/玻璃破掉.mp3',   // 最終關卡的核心柱打破（跟玻璃破掉 3、4 一起播；js/final-pillar.js）
    glassBreak3: '環境/破壞/玻璃破掉3.mp3',
    glassBreak4: '環境/破壞/玻璃破掉4.mp3',
    oreMine: '環境/破壞/挖礦.mp3',   // 異質礦被破壞時（跟玻璃破掉一起播；js/ore.js）
    mineBeep: '設施/BB聲.mp3',
    smallBoom: '戰鬥/爆炸/小爆炸.mp3',
    midBoom: '戰鬥/爆炸/中爆炸.mp3',
    bigBoom: '戰鬥/爆炸/爆炸.mp3',
    shopBell: '商店/便利商店門鈴.mp3',
    shopCheckout: '商店/結帳.mp3',   // 商店結帳（js/shop.js）
    shopEnter: '商店/全家便利商店新進門聲.mp3',   // 在櫃台打開商店（js/shop.js）
    vendingOpen: '開販賣機.mp3',        // 打開販賣機（js/shop.js）
    vendingCheckout: '販賣機結帳.mp3',  // 販賣機結帳、飲料掉出來（js/shop.js）
    gachaDrop: '扭蛋掉落.mp3',          // 轉扭蛋：扭蛋掉出來（js/gacha.js）
    // 扭蛋演出（js/gacha.js；音檔用 tools/make_gacha_sfx.py 合成）
    gachaCrank: '獎勵/扭蛋/扭蛋轉動.wav',     // 按下轉扭蛋：投幣＋轉把手
    gachaCharge: '獎勵/扭蛋/扭蛋集氣.wav',    // SR／SSR 搖蛋集氣
    gachaOpen: '獎勵/扭蛋/開蛋.wav',          // 普通開蛋
    gachaSR: '獎勵/扭蛋/SR出貨.wav',          // 出 SR
    gachaUpgrade: '獎勵/扭蛋/SSR升格.wav',    // SSR 搖到一半：金色變彩虹
    gachaSSR: '獎勵/扭蛋/SSR出貨.wav',        // 出 SSR
    gachaHero: '獎勵/扭蛋/SSR獨照.wav',       // SSR 獨照展示
    // 夾娃娃機（js/claw-machine.js；音檔用 tools/make_claw_sfx.py 合成）
    clawCoin: '獎勵/夾娃娃機/投幣.wav',
    clawMotor: '獎勵/夾娃娃機/馬達.wav',
    clawDrop: '../music/LuHao_claw_SFX.m4a',   // 下爪：播的時候機台音樂先淡出，播完再淡入接著放（js/claw-machine.js 的 clawDuckMusic）；檔案在 music/ 資料夾
    clawLift: '獎勵/夾娃娃機/收爪.wav',
    clawGrab: '獎勵/夾娃娃機/夾住.wav',
    clawSlip: '獎勵/夾娃娃機/掉了.wav',
    clawBump: '獎勵/夾娃娃機/碰撞.wav',
    clawMiss: '獎勵/夾娃娃機/沒中.wav',
    clawChute: '扭蛋掉落.mp3',   // 獎品掉進出口：和扭蛋機掉出扭蛋（gachaDrop）用同一個音檔
    clawWin: '獎勵/夾娃娃機/中獎.wav',
    clawPity: '獎勵/夾娃娃機/保夾.wav',
    clawTick: '獎勵/夾娃娃機/倒數.wav',
    favorUp: '獎勵/升等.mp3',
    // 升級特效（js/level-up-fx.js）：開發工坊開發／升級／製作、隊員技能樹學技能；另外會疊一聲合成的 lvSparkle
    wsDevelop: 'universfield-video-game-bonus-323603.mp3',
    wsUpgrade: 'universfield-level-up-03-199576.mp3',
    wsCraft: 'universfield-video-game-bonus-323603.mp3',
    skillLearn: '技能樹升等.mp3',
    mineGrind: '設施/打磨.mp3',
    crystalGet: '獎勵/得到碎片.mp3',
    slimeHit: '怪物/史萊姆/slime-hit.mp3',
    playerHit: '玩家/slime-hit.mp3',   // 溫特受傷（地雷、爆炸、火、腐蝕、暴走隊員；js/game.js 的 playPlayerHit）
    playerHitMonster: ['玩家/slime-hit.mp3', '戰鬥/命中/hit.mp3'],   // 溫特被「怪物」打中：slime-hit＋hit 一起播
    slimeLand: '怪物/史萊姆/slime-land.mp3',
    // 鳥頭人：依試聽結果對調（被打用「死掉」那個檔、死掉用「被打」那個檔）
    birdHurt: '怪物/鳥頭人/鳥頭人死掉.mp3',
    birdDeath: '怪物/鳥頭人/鳥頭人被打.mp3',
    pearlHurt: '怪物/珍珠小童/珍珠小童被打.mp3',
    pearlDeath: ['怪物/珍珠小童/珍珠小童死掉.mp3', '怪物/珍珠小童/珍珠小童死掉02.mp3'],
    pearlElderDeath: ['怪物/珍珠小童/珍珠小童死掉.mp3', '怪物/珍珠小童/珍珠小童死掉02.mp3'],   // 珍珠大童死掉：跟珍珠小童同一組音檔，開大聲、加回音（SOUND_ECHO；js/pearl-elder.js）
    lifeformAttack: '怪物/生命體/生命體.mp3',
    lifeformWalk: '怪物/生命體/生命體走路.mp3',
    lifeformDeath: '怪物/生命體/生命體死掉.mp3',
    lifeformRevive: '怪物/生命體/生命體復活.mp3',
    // Smiler：咬人＝hit＋史萊姆撞擊（兩個疊在一起播）；笑＝scary-laugh（Smiler 消失時會淡出）
    smilerBite: ['戰鬥/命中/hit.mp3', '怪物/史萊姆/slime-hit.mp3'],   // 先用 hit；自製的咬聲在 怪物/Smiler/smiler-bite.wav（太刺耳，暫時不用）
    smilerLaugh: '怪物/Smiler/scary-laugh.mp3',
    // 夯吉寶：被打、死掉、從順順宮帽裡衝出來（js/hangi-bao.js）
    hangiHurt: '怪物/夯吉寶/夯吉被打.mp3',
    hangiDeath: '怪物/夯吉寶/夯吉死掉.mp3',
    hangiPopOut: '怪物/夯吉寶/夯吉衝出來.mp3',
    // 魚頭君：腳步聲、噴水、水把火澆熄（js/fish-head.js；滅火先用水滴聲代替）
    fishStep: '怪物/魚頭君/魚頭腳步聲.mp3',
    fishSpray: '怪物/魚頭君/噴水攻擊.mp3',
    fishHurt: '怪物/魚頭君/魚頭被打.mp3',
    fishDeath: ['怪物/魚頭君/魚頭死掉.mp3', '怪物/魚頭君/魚頭被打.mp3'],   // 死掉時被打的聲音一起播
    fishDouse: '環境/水滴聲.mp3',
    // 絲瓜小姐：踩踏、藤蔓從地底冒出來、走路、被打、死掉（js/loofah-lady.js）
    loofahStomp: '怪物/絲瓜小姐/絲瓜小姐踩踏.mp3',
    loofahVine: '怪物/絲瓜小姐/絲瓜藤攻擊.mp3',
    loofahStep: '怪物/絲瓜小姐/絲瓜小姐走路.mp3',
    loofahHurt: '怪物/絲瓜小姐/絲瓜小姐被打.mp3',
    loofahDeath: '怪物/絲瓜小姐/絲瓜小姐死掉.mp3',
    loofahLeaves: '怪物/絲瓜小姐/葉子掉下來.mp3',   // 絲瓜女王重踏：震得樹上的葉子掉下來（js/loofah-queen.js 的 lqStompFx）
    // 比基尼小丑魚：落地（兩種跳躍聲輪流）、被打、死掉；生蛋和孵化用 pop（js/clownfish.js）
    clownfishHop1: '怪物/小丑魚/小丑魚跳躍01.mp3',
    clownfishHop2: '怪物/小丑魚/小丑魚跳躍02.mp3',
    clownfishHurt: '怪物/小丑魚/小丑魚被打.mp3',
    clownfishDeath: '怪物/小丑魚/小丑魚死掉.mp3',
    clownfishSmallDeath: '怪物/小丑魚/小丑魚死掉.mp3',   // 小丑魚幼體死掉：同一個檔，播快一點（音調高、尖，像小孩；見 SOUND_PITCH）
    // 花蓮版權老鼠：鑽土（入土、地底移動）、鑽出、手攻擊、被打；死掉先用被打播低一點（js/burrowing-mouse.js）
    mouseDig: '怪物/老鼠/老鼠鑽土.mp3',
    mouseOut: '怪物/老鼠/老鼠鑽出.mp3',
    mouseAttack: '怪物/老鼠/老鼠攻擊.mp3',
    mouseHurt: '怪物/老鼠/老鼠被打.mp3',
    mouseDeath: '怪物/老鼠/老鼠被打.mp3',
    // 金蕉王：補血、被打、死掉（js/golden-banana-king.js）
    bananaHeal: '怪物/金蕉王/治療.mp3',
    bananaHurt: '怪物/金蕉王/金蕉王被打.mp3',
    bananaDeath: '怪物/金蕉王/金蕉王死掉.mp3',
    // 葫蘆猴：拖地行走、泰山壓頂落地（撞擊＋叫聲）、笑、死掉、被震飛的人落地（js/gourd-monkey.js）
    gourdDrag: '怪物/絲瓜小姐/絲瓜小姐走路.mp3',   // 暫用絲瓜小姐走路，可在音效編輯器換
    gourdSlam: ['怪物/絲瓜小姐/絲瓜小姐踩踏.mp3', '戰鬥/命中/敲打2.mp3'],   // 砸到地面的撞擊聲（兩個一起播）
    gourdLandCry: '怪物/葫蘆猴/葫蘆猴落地叫聲.mp3',
    gourdLaugh: '怪物/葫蘆猴/葫蘆猴笑聲.mp3',
    gourdDeath: '怪物/葫蘆猴/葫蘆猴死掉.mp3',
    gourdTossLand: '戰鬥/命中/敲打2.mp3',   // 被震飛的溫特／隊友落地
    // 森林的垂吊藤蔓（js/vines.js）：先借絲瓜藤、落地的聲音，可在音效編輯器換
    vineGrab: '怪物/絲瓜小姐/絲瓜藤攻擊.mp3',   // 被藤蔓纏住
    vineLift: '怪物/絲瓜小姐/絲瓜藤攻擊.mp3',   // 被藤蔓往上拉
    vineLand: '戰鬥/命中/敲打2.mp3',            // 被藤蔓丟下來、摔到地上
    fogWind: '環境/起風.mp3',                   // 森林起風：霧要變濃之前的風聲（js/fog.js）
    fogLeaves: '環境/樹葉風聲.mp3',             // 森林起風：同時播的樹葉沙沙聲（js/fog.js）
    bananaSlip: '環境/踩到香蕉.mp3',   // 踩到香蕉皮滑倒（js/golden-banana-king.js 的 bkSlip）
    pop: 'pop.mp3',
    // 森林的雞（js/chickens.js）：下蛋＝POP、咯咯叫（3 種隨機）、被抱起來、被放下
    chickenLay: 'pop.mp3',
    chickenCluck: { mode: 'random', files: ['雞/雞1聲.mp3', '雞/雞2聲.mp3', '雞/雞3聲.mp3'] },
    chickenPickup: '雞/雞2聲.mp3',
    chickenDrop: '雞/雞1聲.mp3',
    ballBark: { mode: 'random', files: ['狗/叫1聲.mp3', '狗/叫2聲.mp3'] },   // 球球叫：叫 1 聲或叫 2 聲隨機（js/ball-poses.js 的 updateBallBark）
    // 跟球球玩丟球（js/ball-play.js）：丟出去、彈到牆或地板、球球叼住／交到手上
    ballThrow: '戰鬥/近戰/揮劍.mp3',
    ballBounce: '戰鬥/命中/小撞擊.mp3',
    ballCatch: 'pop.mp3',
    milkfishGulp: '怪物/虱目魚小子/虱目魚小子吃人.mp3',   // 虱目魚小子吞下隊友（js/milkfish-kid.js）
    milkfishChew: '怪物/虱目魚小子/虱目魚小子吃人.mp3',   // 虱目魚小子吃掉一格的物品
    milkfishSpit: '怪物/史萊姆/slime-land.mp3',           // 吐出隊友（被打死獲救、被消化到倒下）
    milkfishHurt: '怪物/虱目魚小子/虱目魚小子被打.mp3',
    milkfishDeath: '怪物/虱目魚小子/虱目魚小子死掉.mp3',
    // 虱目魚王（js/milkfish-king.js）：先借用現有音檔，之後在音效編輯器換成專屬的
    // 最終 BOSS（迴圈雙蛇；js/final-fight.js）
    snakeEntrance: '怪物/迴圈雙蛇/蛇出場.mp3',   // 登場：黑暗中亮起蛇眼
    snakeRoar: '怪物/迴圈雙蛇/蛇大叫.mp3',       // 登場最後的大吼、地板裂開那一刻
    snakeHiss: '怪物/迴圈雙蛇/蛇偶爾叫.mp3',     // 打蛇王時偶爾叫一聲
    floorQuake: '怪物/迴圈雙蛇/地震.mp3',        // 地板裂開表演一開始的轟隆搖晃
    timeTickSlow: '怪物/迴圈雙蛇/快速滴答.mp3',   // 溫特站在藍色（變慢）時間泥沼裡循環播放：跟快的同一個音檔、放慢播（倍速在怪物編輯器的時間泥沼 tickSlowRate，js/final-fight.js 的「時間泥沼的滴答聲」）
    pillarNoise: '怪物/迴圈雙蛇/雜音.mp3',     // 最終關卡的核心柱打破後：畫面錯位、碎掉時的雜音（js/final-pillar.js）；時間倒帶開始倒的那一刻也播（js/final-fight.js）
    timeSwamp: '怪物/迴圈雙蛇/時間之沼.mp3',     // 時間泥沼出現
    timeRewind: '怪物/迴圈雙蛇/時間倒轉.mp3',    // 時間倒帶發招（開始變灰、時鐘出現）
    storyEerie: '../music/戰鬥地圖音樂/詭異環境音.mp3',   // 劇情：詭異環境音（循環；阿瓦倫的夢04-4 漂流、熱可可事件01 溫特打人的黑幕扭曲；檔案放在 music 資料夾）
    storyClockTick: '怪物/迴圈雙蛇/時鐘滴答.mp3',   // 劇情：阿瓦倫的夢04-4 漂流時的時鐘滴答聲（循環，小聲慢慢變大；data/story-scenes.js 的 loops）
    timeRewindTick: '怪物/迴圈雙蛇/慢滴答.mp3',   // 時間倒帶倒著播的時候循環播放
    timeTickFast: '怪物/迴圈雙蛇/快速滴答.mp3',   // 溫特站在紫色（變快）時間泥沼裡循環播放
    floorCrack: '怪物/迴圈雙蛇/地板裂開.mp3',     // 地板裂痕瞬間出現
    floorDrop: '怪物/迴圈雙蛇/地板掉下來.mp3',   // 下半塊地板突然掉下去
    escapeTick: '怪物/迴圈雙蛇/時鐘滴答.mp3',    // 蛇王倒下、大廳崩塌要逃去搭捷運的那段：一直循環的時鐘滴答（js/final-collapse.js 的「逃走階段的時鐘聲」）
    escapeBell: '怪物/迴圈雙蛇/鐘聲.mp3',        // 同上：跟滴答一起循環的鐘聲
    pillarRockFall: '戰鬥/爆炸/石塊掉落.mp3',   // 大廳崩塌：柱子砸下來（js/final-collapse.js）
    pillarRockBreak: '石頭碎裂.mp3',            // 大廳崩塌：柱子砸碎地板（跟上面一起播）
    milkfishKingStep: '戰鬥/heavy-walking-footsteps.mp3',   // 沉重的腳步
    milkfishKingRoar: '怪物/虱目魚小子/虱目魚小子被打.mp3',   // 甦醒吼叫：被打的聲音壓低、加回音（SOUND_PITCH、SOUND_ECHO）
    milkfishKingSpit: '怪物/史萊姆/slime-land.mp3',          // 吐東西、吐隊友、吐核心：壓低一點
    storyThunder: ['戰鬥/元素/雷電.mp3', '戰鬥/爆炸/大爆炸.mp3', '戰鬥/爆炸/石塊掉落.mp3'],   // 劇情的巨雷（js/story-scene.js 的 thunder）：雷電＋大爆炸＋石塊掉落一起播
    storyCharge: '戰鬥/元素/集氣.mp3',   // 劇情的集氣（開場安柏放大招前，data/story-scenes.js 的 sfx）
    // 人面蝶：拍翅膀（飛的時候每拍一輪翅膀播一次）、撒鱗粉、被打、死掉（js/human-face-butterfly.js）
    mothFlap: '怪物/人面蝶/人面蝶拍翅膀.mp3',
    mothSpray: '怪物/人面蝶/撒麟粉.mp3',
    mothHurt: '怪物/人面蝶/人面蝶被打.mp3',
    mothDeath: '怪物/人面蝶/人面蝶死掉.mp3',
    mothGrab: '怪物/人面蝶/人面蝶后抓人（暫用）.wav',   // 人面蝶后俯衝抓人（暫用合成的音效，之後在音效編輯器換）
    // 環境背景音：Y 區地圖一直循環播放（js/ambience.js）
    whiteNoise: '環境/白噪音.mp3',
    poolDrip: '滴水聲.mp3',
    poolWaterDrop: '環境/水滴聲.mp3',   // 池核的環境背景音（跟滴水聲一起循環，js/map-ambient.js）
    poolPaddle: '划水聲.mp3',   // 坐救生圈划水、掉進水裡掙扎時循環播放（js/swim-ring.js）
    poolFallSplash: '環境/落水聲.mp3',   // 溫特、隊員掉進深水的那一刻（跟 poolBossSplash 水花聲一起播，js/pool-fall.js）
    wetSlip: '環境/水滴聲.mp3',   // 池核濕地板滑倒（js/wet-floor.js）
    poolBossSplash: '怪物/魚頭君/噴水攻擊.mp3',   // 池核 BOSS 浮上來、潛下去（js/pool-boss.js）
    poolBossDive: '環境/跳到水裡.mp3',   // 池核 BOSS 高高跳起、栽進水裡的那一刻（跟上面的水花聲一起播，js/pool-boss.js）
    poolDrownMate: '環境/淹水泡泡.mp3',   // 池核：隊友開始溺水（播 2 秒後 1 秒淡出，js/pool-tide.js；音量 60% 在音效編輯器調）
    poolDrownSelf: '環境/淹水泡泡.mp3',   // 池核：溫特開始溺水（播 2 秒後 1 秒淡出，js/pool-tide.js）
    poolWaterFlow: '環境/潺潺流水聲.mp3',   // 池核：水位上升／下降中（水漲滿或退乾的那一刻 1 秒淡出，js/pool-tide.js）
    poolLightDouse: '怪物/魚頭君/火被澆熄.mp3',   // 池核水漲回深水：深水區裡的燈熄滅（js/pool-tide.js）
    fieldGenRadio: ['無線電雜音.mp3', '無線電.mp3'],   // 池核的力場產生器：溫特第一次走近（兩個一起播，js/field-generator.js）
    fieldGenPopper: 'party-popper.wav',                  // 池核的力場產生器：跟無線電同時播
    fieldGenHorn: 'birthday-party-horn.mp3',             // 池核的力場產生器：0.4 秒後播   // 坐救生圈在深水區划水時循環播放（js/swim-ring.js）   // 池核的環境背景音：在池核一直循環（js/map-ambient.js）
    // BOSS 音樂（js/boss-music.js）：一直循環、淡入淡出；音量在音效編輯器的「音樂」調整
    bossElite: '戰鬥/中BOSS.mp3',             // 鳥頭大隊長盯上玩家
    clawMusic: '../music/LuHao_BGM_loop.m4a',   // 夾娃娃機打開時循環播放（js/claw-machine.js）；檔案在 music/ 資料夾
    bossCore: '戰鬥/異質核心甦醒.mp3',        // 異質核心甦醒到被打破
    endingMusic: '../music/基地音樂/gentle-peaceful-gentle.mp3',   // 結局：搭上列車後跑工作人員名單時的音樂（js/final-ending.js）；檔案在 music/ 資料夾
    bossFinal: '../music/perfect-for-fight.mp3',   // 最終 BOSS（台北車站大廳的迴圈雙蛇）：登場大吼後開始播，打倒後淡出；檔案在 music/ 資料夾
    eliteScream: '怪物/鳥頭人/鳥頭人被打.mp3',   // 鳥頭大隊長甦醒時的尖叫：跟鳥頭人被打同一個音檔，開大聲、加回音（SOUND_ECHO）
    eliteStep: '戰鬥/heavy-walking-footsteps.mp3',   // 鳥頭大隊長沉重的腳步（js/elite-bird-head.js 的 eliteBirdFootsteps）
    // 順順宮主（js/elite-cap-king.js）：蓋回去、洗牌用 tools/make_missing_sfx.py 合成；其他借用夯吉寶的音檔
    capKingPop: '怪物/夯吉寶/夯吉衝出來.mp3',          // 大宮帽打開
    capKingStep: '戰鬥/heavy-walking-footsteps.mp3',   // 大夯吉寶的腳步
    capKingClose: '怪物/夯吉寶/宮帽蓋下.wav',          // 大宮帽蓋回去：空心杯子重重的「碰」
    capKingShuffle: '怪物/夯吉寶/宮帽滑動.wav',        // 蓋杯子洗牌，每換一次：杯子滑過桌面「咻嚓」
    capKingDeath: '怪物/夯吉寶/夯吉死掉.mp3',          // 大夯吉寶死掉：跟夯吉寶同一個音檔，開大聲、加回音（SOUND_ECHO）
    radio: ['無線電.mp3', '無線電雜音.mp3'],   // 無線電接起來／掛斷：兩個一起播（新手區開場希奧妮的無線電，js/tutorial.js）
    baseMusic: '../music/基地音樂.mp3',      // 基地（安全區）背景音樂（js/music.js）；檔案在 music/ 資料夾
    battleMusic: '../music/戰鬥地圖音樂/dkfilms-horror-dark-silence-ambience-383321.mp3',   // 戰鬥地圖的背景音樂：每張戰鬥地圖都一直循環（js/music.js）
    // SP 低於 50：溫特聽到的怪聲（js/sanity.js；心跳用上面的 heartbeat）
    weirdNoise: '玩家/怪聲.mp3',
  };
  const FILE_KEY = 'tudrc_sound_files_v1';
  const fileConfig = (() => {
    let cfg = typeof SOUND_SETTINGS !== 'undefined' ? (SOUND_SETTINGS.files || {}) :
      (typeof SOUND_FILE_CONFIG !== 'undefined' ? SOUND_FILE_CONFIG : {});
    if (/[?&]previewSounds=1(&|$)/.test(location.search)) {
      try { const draft = JSON.parse(localStorage.getItem(FILE_KEY) || 'null'); if (draft && typeof draft === 'object') cfg = draft; } catch (_) {}
    }
    return cfg || {};
  })();
  const files = { ...baseFiles, ...(fileConfig.overrides || {}), ...(fileConfig.extras || {}) };
  // 戰鬥音效的隨機變化：pitch＝音高（播放速度）±比例、gain＝音量 ±比例。
  // 介面、警告、心跳等不列在 VARIED 裡，維持每次都一樣。
  const VARY = { pitch: 0.08, gain: 0.12 };
  const VARIED = new Set(['gunshot', 'monsterHit', 'fireImpact', 'lightningImpact', 'corrosionImpact', 'avarenCorrosion', 'monsterDown',
    'rangedShot', 'knock2', 'cleaver', 'meleeAttack', 'swordSwing', 'slimeHit', 'slimeLand', 'kill', 'hit', 'birdHurt', 'birdDeath', 'pearlHurt', 'pearlDeath', 'pearlElderDeath', 'lifeformAttack', 'lifeformWalk', 'smilerBite', 'hangiHurt', 'hangiDeath', 'fishStep', 'fishSpray', 'fishDouse', 'fishHurt', 'fishDeath', 'loofahStomp', 'loofahVine', 'loofahStep', 'loofahHurt', 'loofahDeath', 'loofahLeaves', 'milkfishHurt', 'milkfishDeath', 'mothFlap', 'mothSpray', 'mothHurt', 'mothDeath', 'clownfishHop1', 'clownfishHop2', 'clownfishHurt', 'clownfishDeath', 'clownfishSmallDeath', 'mouseDig', 'mouseOut', 'mouseAttack', 'mouseHurt', 'mouseDeath', 'bananaHurt', 'bananaDeath', 'gourdDrag', 'gourdSlam', 'gourdLandCry', 'gourdDeath', 'gourdTossLand', 'vineGrab', 'vineLift', 'vineLand', 'eliteStep', 'capKingStep', 'capKingClose', 'capKingShuffle', 'pop', 'playerHit', 'playerHitMonster',
    'shotPistol', 'shotSniper', 'hitSniper', 'hitPistol', 'hitFlare', 'hitIncendiary', 'shotTranq', 'hitTranq', 'shotConfuse', 'hitConfuse', 'shotPaint', 'hitPaint', 'shotSplit', 'hitSplit', 'shotShock', 'hitShock', 'shotHeal', 'shotSticky', 'hitSticky', 'shotKnock', 'hitKnock', 'knockWall', 'storyPunch', 'storyPartyPopper', 'storyPartyHorn']);
  const jitter = amount => 1 + (Math.random() * 2 - 1) * amount;
  // 固定把某些音效播快／播慢（1.4＝音調高、比較短；0.8＝低沉）：同一個音檔做出不同的聲音
  const SOUND_PITCH = { clownfishSmallDeath: 1.6, mouseDeath: .72, milkfishKingRoar: .62, milkfishKingSpit: .7 };
  // 回音（老鼠死掉：被打的聲音壓低、加回音；放大用音效編輯器的音量倍率）：delay＝每次回音間隔（秒）、feedback＝每次剩幾成、wet＝回音音量
  const SOUND_ECHO = { mouseDeath: { delay: .17, feedback: .45, wet: .55 }, eliteScream: { delay: .22, feedback: .5, wet: .65 }, capKingDeath: { delay: .22, feedback: .5, wet: .65 }, pearlElderDeath: { delay: .22, feedback: .5, wet: .65 }, milkfishKingRoar: { delay: .22, feedback: .5, wet: .65 } };   // eliteScream：鳥頭大隊長的尖叫，回音拉長一點，像在空曠的地下街迴盪
  // BOSS 的嗓音（被打、死掉、吼叫、尖叫…；BOSS 借用一般怪物的配音時用 bossSfxAt 播）：比一般怪物低沉、大聲、有回音
  //   數值在「音效編輯器」的「👑 BOSS 嗓音」調，存在 data/sound-settings.js 的 bossVoice：
  //   pitch＝播放速度（越小越低沉；那個音效自己在 SOUND_PITCH 有設的話照它自己的）、gain＝音量倍率、
  //   delay／feedback／wet＝回音（同 SOUND_ECHO；那個音效自己在 SOUND_ECHO 有設的話照它自己的；wet 設 0＝沒有回音）
  //   檔案裡沒有 bossVoice 時才用 BOSS_VOICE_FALLBACK
  const BOSS_VOICE_KEY = 'tudrc_sound_bossvoice_v1';
  const BOSS_VOICE_FALLBACK = { pitch: .78, gain: 1.6, delay: .22, feedback: .5, wet: .65 };
  // 每隻 BOSS 可以有自己的一組（bossVoice.each.鳥頭大隊長的代號…）：有寫的那隻照自己的，沒寫的照上面共用那組。
  // 某隻 BOSS 有自己的設定時，連「那個音效本身寫死的低沉、回音」（SOUND_PITCH、SOUND_ECHO）也照這隻的設定。
  let BOSS_VOICE, BOSS_VOICE_EACH = {};
  const voiceOf = c => ({ pitch: c.pitch, gain: c.gain, echo: c.wet > 0 ? { delay: c.delay, feedback: c.feedback, wet: c.wet } : null });
  const setBossVoice = v => {
    const c = { ...BOSS_VOICE_FALLBACK, ...(v || {}) };
    BOSS_VOICE = voiceOf(c);
    BOSS_VOICE_EACH = {};
    for (const [k, e] of Object.entries((v && v.each) || {})) if (e && typeof e === 'object') BOSS_VOICE_EACH[k] = { ...voiceOf({ ...c, ...e }), own: true };
  };
  // boss：true＝共用那組；字串＝哪一隻 BOSS（js/sfx.js 最下面的 BOSS_VOICE_NAMES）
  const bossVoiceFor = boss => (typeof boss === 'string' && BOSS_VOICE_EACH[boss]) || BOSS_VOICE;
  setBossVoice(typeof SOUND_SETTINGS !== 'undefined' ? SOUND_SETTINGS.bossVoice : null);
  if (/[?&]previewSounds=1(&|$)/.test(location.search)) {   // 音效編輯器「用暫存設定預覽遊戲」
    try { const draft = JSON.parse(localStorage.getItem(BOSS_VOICE_KEY) || 'null'); if (draft && typeof draft === 'object') setBossVoice(draft); } catch (_) {}
  }
  // 好幾個音檔一起播的音效：每一層各自的音量倍率（照 files 裡的順序；沒寫＝1）
  const LAYER_GAIN = { storySandbagBreak: [1, 1.8], trainHit: [1, 2.2] };   // 沙包被打破、被列車撞：小撞擊大聲一點
  const activeAudio = new Map();     // 舊播放方式（HTML Audio）正在播的音
  const activeSources = new Set();   // Web Audio 正在播的音（靜音時要一起停掉）
  const buffers = {};                // 已解碼好的音檔：name → AudioBuffer
  const lastPlayed = new Map();
  const playingByKey = new Map();    // 正在播的聲音：sourceKey → [{ src, g } 或 { audio, gain }]（給 fadeOut 用）
  const remember = (sourceKey, h) => { const list = playingByKey.get(sourceKey) || []; list.push(h); playingByKey.set(sourceKey, list); };
  const forget = (sourceKey, h) => { const list = playingByKey.get(sourceKey); if (!list) return; const i = list.indexOf(h); if (i >= 0) list.splice(i, 1); if (!list.length) playingByKey.delete(sourceKey); };
  const fileLayers = value => value && value.mode === 'random' && Array.isArray(value.files) ? value.files.filter(Boolean) :
    (Array.isArray(value) ? value.filter(Boolean) : (value ? [value] : []));
  const playbackLayers = value => {
    const all = fileLayers(value);
    if (value && value.mode === 'random' && all.length) {
      const index = Math.floor(Math.random() * all.length);
      return [{ file: all[index], index }];
    }
    return all.map((file, index) => ({ file, index }));
  };
  function playFile(name, gain = 1, sourceKey = name, boss = false) {   // boss：用 BOSS 的嗓音播（BOSS_VOICE）
    const now = performance.now();
    if (now - (lastPlayed.get(sourceKey) || -Infinity) < 70) return;
    lastPlayed.set(sourceKey, now);
    const V = boss ? bossVoiceFor(boss) : null;   // 這隻 BOSS 的嗓音（自己的或共用的）
    const vary = VARIED.has(name), rate = (vary ? jitter(VARY.pitch) : 1) * (V && V.own ? V.pitch : (SOUND_PITCH[name] || (V ? V.pitch : 1)));
    if (vary) gain *= jitter(VARY.gain);
    const base = gain, clip = clipOf(name);
    playbackLayers(files[name]).forEach(({ file, index }) => {
      const key = name + ':' + index, gain = base * (LAYER_GAIN[name]?.[index] ?? 1);
      if (buffers[key] && clip.speed === 1) {             // 已預先載入：所有疊加層在同一刻播放
        ensure();
        const src = ctx.createBufferSource(); src.buffer = buffers[key]; src.playbackRate.value = rate;
        const g = ctx.createGain(); g.gain.value = gain;
        src.connect(g); g.connect(master); activeSources.add(src);
        const echo = V && V.own ? V.echo : (SOUND_ECHO[name] || (V ? V.echo : null));
        if (echo) {   // 回音：延遲線接回自己，逐次變小；播完再等回音收尾才拆掉
          const d = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
          d.delayTime.value = echo.delay; fb.gain.value = echo.feedback; wet.gain.value = echo.wet;
          g.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(master);
          src.addEventListener('ended', () => setTimeout(() => { d.disconnect(); fb.disconnect(); wet.disconnect(); }, 2500));
        }
        const h = { src, g, name, per: gain / (base || 1) }; remember(sourceKey, h);   // per：這一層比叫的時候給的音量多幾倍（setSourceGain 用）
        src.onended = () => { activeSources.delete(src); forget(sourceKey, h); };
        // 剪輯：有設開始／結束就只播那一段（start 的第 2 個數字＝從第幾秒開始、第 3 個＝播幾秒）
        if (clip.to > clip.from) src.start(0, clip.from / 1000, (clip.to - clip.from) / 1000);
        else if (clip.from) src.start(0, clip.from / 1000); else src.start();
        return;
      }
      // 舊播放方式（HTML Audio）：file:// 開啟時，或音效編輯器設了「播放速度」時用這個
      // （播放速度要「變快變慢但音高不變」，只有 <audio> 做得到，跟劇情編輯器（改）的音效一樣）
      const audio = new Audio('Sound effects/' + file);
      const speedOn = clip.speed !== 1;
      audio.volume = Math.min(1, volume * gain); audio.preservesPitch = audio.mozPreservesPitch = audio.webkitPreservesPitch = speedOn;
      audio.playbackRate = speedOn ? clip.speed : rate;
      const h = { audio, name, per: gain / (base || 1) }; remember(sourceKey, h);
      let timer = 0;
      activeAudio.set(audio, gain); const cleanup = () => { clearInterval(timer); activeAudio.delete(audio); forget(sourceKey, h); };
      audio.addEventListener('ended', cleanup, { once: true }); audio.addEventListener('error', cleanup, { once: true });
      if (clip.from || clip.to > clip.from) {   // 剪輯：先跳到開始的地方；每 10 毫秒看一次，播到結束就停
        audio.addEventListener('loadedmetadata', () => { audio.currentTime = clip.from / 1000; }, { once: true });
        if (clip.to > clip.from) timer = setInterval(() => { if (audio.currentTime >= clip.to / 1000) { audio.pause(); audio.dispatchEvent(new Event('ended')); } }, 10);
      }
      audio.play().catch(cleanup);
    });
  }
  function createContext() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
  }
  function ensure() {
    createContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // 開遊戲時先把所有音檔下載並解碼；任何一個失敗，就只有那個音沿用舊播放方式
  function preload() {
    if (location.protocol === 'file:') return;   // 雙擊開啟時瀏覽器禁止讀檔，直接用舊方式
    createContext();
    if (!ctx) return;
    for (const [name, value] of Object.entries(files)) fileLayers(value).forEach((file, index) => {
      const job = fetch('Sound effects/' + file.split('/').map(encodeURIComponent).join('/'))
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(data => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
        .then(buffer => { buffers[name + ':' + index] = buffer; })
        .catch(() => {});
      if (typeof AssetGate !== 'undefined') AssetGate.wait(job);   // 音效全部下載、解碼完才開始玩（載入畫面在 js/asset-gate.js）
    });
  }
  // 瀏覽器規定玩家第一次點擊或按鍵後才能出聲，那時順便喚醒音效引擎
  const unlock = () => { if (ctx && ctx.state === 'suspended') ctx.resume(); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  // 一個帶音量包絡的音（可做滑音：freq → freq2）
  function tone({ freq, freq2, type = 'sine', dur = 0.12, gain = 0.25, attack = 0.004, when = 0 }) {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freq2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq2), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  // 一段雜訊（做敲擊、塵埃、暴走的粗糙感），經帶通濾波
  function noise({ dur = 0.14, gain = 0.15, when = 0, freq = 1400, q = 0.7 }) {
    const t0 = ctx.currentTime + when;
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  // 俄羅斯方塊消排的叮聲：n＝消了幾排（1～3）
  function pcLineChime(n, g) {
    noise({ dur: .18 + n * .04, gain: .06 * g, freq: 2600 + n * 600, q: .7 });
    const notes = [[784, 988], [880, 1109, 1319], [988, 1245, 1480, 1976]][n - 1];
    notes.forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .18, gain: .11 * g, when: .04 + i * .05 }));
    tone({ freq: notes[notes.length - 1] * 2, type: 'sine', dur: .25, gain: .04 * g, when: .06 + notes.length * .05 });
  }
  const sounds = {
    button() { tone({ freq: 520, freq2: 660, type: 'square', dur: 0.06, gain: 0.16 }); },
    menu() { tone({ freq: 380, type: 'triangle', dur: 0.08, gain: 0.18 }); tone({ freq: 570, type: 'triangle', dur: 0.1, gain: 0.15, when: 0.05 }); },
    switch() { tone({ freq: 720, freq2: 470, type: 'sine', dur: 0.07, gain: 0.15 }); },
    blip() { tone({ freq: 880, type: 'sine', dur: 0.05, gain: 0.13 }); },
    // 升級特效的閃光聲：往上爬的琶音＋高音叮鈴（js/level-up-fx.js）
    lvSparkle(g = 1) {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .22, gain: .1 * g, when: i * .055 }));
      [2093, 2637, 3136, 2637, 3520].forEach((f, i) => tone({ freq: f, type: 'sine', dur: .14, gain: .035 * g, when: .3 + i * .045 }));
      noise({ dur: .35, gain: .025 * g, freq: 6000, q: .8, when: .25 });
    },
    place() { tone({ freq: 190, freq2: 85, type: 'sine', dur: 0.15, gain: 0.32 }); noise({ dur: 0.12, gain: 0.12, freq: 900 }); },
    soothe() { tone({ freq: 660, type: 'sine', dur: 0.16, gain: 0.13 }); tone({ freq: 990, type: 'sine', dur: 0.2, gain: 0.11, when: 0.1 }); },
    wave() { tone({ freq: 300, type: 'sawtooth', dur: 0.16, gain: 0.15 }); tone({ freq: 300, type: 'sawtooth', dur: 0.16, gain: 0.15, when: 0.22 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.2, gain: 0.2, when: i * 0.11 })); },
    lose() { [440, 392, 311, 233].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.26, gain: 0.17, when: i * 0.14 })); },
    error() { tone({ freq: 200, freq2: 150, type: 'square', dur: 0.16, gain: 0.18 }); },
    // 無線電接通的合成音（備用：上面 files 的 radio 有音檔時用音檔）
    radio() { noise({ dur: 0.32, gain: 0.1, freq: 1900, q: 0.6 }); noise({ dur: 0.18, gain: 0.07, freq: 3200, q: 1.2, when: 0.12 }); tone({ freq: 1250, type: 'square', dur: 0.07, gain: 0.05, when: 0.3 }); },
    // 空槍：子彈打完扣扳機，擊錘「喀、嗒」兩聲金屬聲（js/flare.js 的 dryFire）
    dryFire() { noise({ dur: 0.025, gain: 0.32, freq: 3400, q: 6 }); tone({ freq: 2100, freq2: 1300, type: 'square', dur: 0.02, gain: 0.05 }); noise({ dur: 0.02, gain: 0.18, freq: 2600, q: 5, when: 0.07 }); },
    berserk() { tone({ freq: 130, freq2: 55, type: 'sawtooth', dur: 0.4, gain: 0.24 }); noise({ dur: 0.34, gain: 0.16, freq: 500, q: 0.5 }); },
    kill() { const k = jitter(VARY.pitch); tone({ freq: 420 * k, freq2: 120 * k, type: 'sine', dur: 0.09, gain: 0.1 * jitter(VARY.gain) }); },
    // 鳥頭人跑步：赤腳重重踩在水泥地上——低沉的「咚」＋腳掌拍地的「啪」＋一點沙沙的摩擦
    birdRun(g = 1) {
      const k = jitter(.1);
      tone({ freq: 105 * k, freq2: 48 * k, type: 'sine', dur: .1, gain: .34 * g });
      noise({ dur: .05, gain: .16 * g, freq: 1900 * k, q: 1.3 });
      noise({ dur: .08, gain: .1 * g, freq: 420 * k, q: .8, when: .008 });
      noise({ dur: .07, gain: .045 * g, freq: 3200, q: .6, when: .03 });
    },
    // 鳥頭人快步走：輕一點、短一點
    birdWalk(g = 1) {
      const k = jitter(.1);
      tone({ freq: 120 * k, freq2: 70 * k, type: 'sine', dur: .07, gain: .2 * g });
      noise({ dur: .04, gain: .08 * g, freq: 1600 * k, q: 1.2 });
    },
    // 珍珠小童噴珍珠：嘴裡「啵」一聲吐出來
    // 踩到小丑魚的魚卵：軟軟濕濕的「噗啾」——低沉的壓扁聲＋被撐開的吱一聲＋冒一顆泡泡（js/clownfish.js）
    eggSquish(g = 1) {
      const k = jitter(.07);
      tone({ freq: 240 * k, freq2: 105 * k, type: 'sine', dur: .17, gain: .3 * g, attack: .006 });                  // 噗：被踩扁
      tone({ freq: 880 * k, freq2: 1450 * k, type: 'triangle', dur: .06, gain: .06 * g, when: .025 });             // 啾：膜被撐開
      tone({ freq: 640 * k, freq2: 330 * k, type: 'sine', dur: .1, gain: .13 * g, attack: .003, when: .08 });      // 冒泡
      noise({ dur: .11, gain: .07 * g, freq: 650 * k, q: 1.3 });                                                     // 濕濕的
    },
    pearlShot(g = 1) {
      const k = jitter(.08);
      tone({ freq: 520 * k, freq2: 260 * k, type: 'sine', dur: .09, gain: .22 * g });
      noise({ dur: .05, gain: .07 * g, freq: 2200 * k, q: 1.4 });
    },
    // 珍珠打中／碎掉：清脆的「叮」
    pearlHit(g = 1) {
      const k = jitter(.06);
      tone({ freq: 1850 * k, freq2: 1500 * k, type: 'triangle', dur: .12, gain: .14 * g });
      tone({ freq: 2770 * k, type: 'sine', dur: .08, gain: .06 * g, when: .01 });
      noise({ dur: .04, gain: .06 * g, freq: 4200, q: 1 });
    },
    // ---- 2F 電腦小遊戲（js/pc-arcade.js、js/pc-spider.js、js/pc-freecell.js）的合成音效 ----
    // 俄羅斯方塊：方塊放下去「喀噠」——清脆的塑膠卡進去聲（筆電喇叭也聽得到）＋一點低音
    pcDrop(g = 1) {
      noise({ dur: .03, gain: .22 * g, freq: 2600, q: 3 });
      tone({ freq: 520, freq2: 240, type: 'square', dur: .045, gain: .09 * g });
      tone({ freq: 210, freq2: 110, type: 'triangle', dur: .09, gain: .22 * g, when: .01 });
    },
    // 俄羅斯方塊：空白鍵直接落到底「咻—碰」，比一般放下重一點
    pcHardDrop(g = 1) {
      noise({ dur: .06, gain: .1 * g, freq: 4200, q: .8 });
      noise({ dur: .05, gain: .26 * g, freq: 1800, q: 2.5, when: .04 });
      tone({ freq: 440, freq2: 150, type: 'square', dur: .07, gain: .1 * g, when: .04 });
      tone({ freq: 160, freq2: 60, type: 'sine', dur: .16, gain: .32 * g, when: .04 });
    },
    // 俄羅斯方塊消 1／2／3 排：亮晶晶的「刷—叮」，排數越多音越高、疊越多聲
    pcLine1(g = 1) { pcLineChime(1, g); },
    pcLine2(g = 1) { pcLineChime(2, g); },
    pcLine3(g = 1) { pcLineChime(3, g); },
    // 俄羅斯方塊一次消 4 排：往上衝的琶音＋低音「轟」＋和弦拉長
    pcTetris(g = 1) {
      tone({ freq: 110, freq2: 45, type: 'sine', dur: .45, gain: .32 * g });
      noise({ dur: .5, gain: .08 * g, freq: 2400, q: .5 });
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone({ freq: f, type: 'square', dur: .12, gain: .06 * g, when: i * .045 }));
      [1047, 1319, 1568].forEach(f => tone({ freq: f, type: 'triangle', dur: .7, gain: .1 * g, when: .32, attack: .02 }));
      [3136, 2637, 3520].forEach((f, i) => tone({ freq: f, type: 'sine', dur: .12, gain: .04 * g, when: .4 + i * .07 }));
    },
    // 俄羅斯方塊升級：四個音往上跳
    pcLevelUp(g = 1) { [392, 523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'square', dur: .1, gain: .07 * g, when: i * .07 })); tone({ freq: 1047, type: 'triangle', dur: .4, gain: .12 * g, when: .28 }); },
    // 紙牌：集成一組（連環新接龍 K→A 收走、新接龍一種花色收到 K）：牌刷刷飛過去＋一串往上的叮叮
    pcCardRun(g = 1) {
      for (let i = 0; i < 8; i++) noise({ dur: .035, gain: .05 * g, freq: 3000 + i * 250, q: 2, when: i * .03 });
      [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .16, gain: .1 * g, when: .2 + i * .06 }));
      tone({ freq: 2637, type: 'sine', dur: .35, gain: .05 * g, when: .52 });
    },
    // 連環新接龍收起一組：13 張牌一張一張飛下去的「刷刷刷…」（每 0.055 秒一聲，跟動畫一樣快），最後一張到時「叮」
    pcCardFly(g = 1) {
      for (let i = 0; i < 13; i++) noise({ dur: .035, gain: .055 * g, freq: 2400 + i * 170, q: 2.2, when: i * .055 });
      [1175, 1568, 1976].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .18, gain: .1 * g, when: .9 + i * .05 }));
      tone({ freq: 2637, type: 'sine', dur: .35, gain: .045 * g, when: 1.05 });
    },
    // ---- 彈珠檯「Y102 救援彈珠台」（js/pc-pinball.js）----
    pbFlipper(g = 1) { noise({ dur: .03, gain: .14 * g, freq: 1500, q: 2 }); tone({ freq: 180, freq2: 90, type: 'square', dur: .05, gain: .07 * g }); },   // 擋板「喀」
    pbBumper(g = 1) { tone({ freq: 880, freq2: 440, type: 'square', dur: .09, gain: .08 * g }); tone({ freq: 1320, type: 'triangle', dur: .07, gain: .07 * g }); noise({ dur: .04, gain: .08 * g, freq: 3000, q: 1.5 }); },   // 警示燈「噹」
    pbSling(g = 1) { noise({ dur: .04, gain: .12 * g, freq: 2200, q: 2 }); tone({ freq: 620, freq2: 300, type: 'square', dur: .05, gain: .06 * g }); },   // 彈弓「啪」
    pbTarget(g = 1) { tone({ freq: 1050, type: 'triangle', dur: .07, gain: .1 * g }); noise({ dur: .03, gain: .08 * g, freq: 2600, q: 2 }); },   // 補給燈「叮」
    pbDrop(g = 1) { noise({ dur: .05, gain: .16 * g, freq: 1200, q: 1.5 }); tone({ freq: 300, freq2: 120, type: 'square', dur: .1, gain: .09 * g }); },   // 掉落目標倒下「咔」
    pbLane(g = 1) { tone({ freq: 1568, type: 'sine', dur: .1, gain: .08 * g }); tone({ freq: 2093, type: 'sine', dur: .12, gain: .06 * g, when: .05 }); },   // 通道亮燈
    pbRamp(g = 1) { tone({ freq: 300, freq2: 1500, type: 'sawtooth', dur: .35, gain: .06 * g }); [1047, 1319, 1568].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .1, gain: .07 * g, when: .3 + i * .06 })); },   // 救援通道「咻—叮叮叮」
    pbSaucer(g = 1) { tone({ freq: 200, freq2: 70, type: 'sine', dur: .2, gain: .25 * g }); [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'square', dur: .08, gain: .05 * g, when: .15 + i * .07 })); },   // 掉進基地洞
    pbKick(g = 1) { noise({ dur: .05, gain: .15 * g, freq: 900, q: 1.2 }); tone({ freq: 160, freq2: 320, type: 'square', dur: .08, gain: .07 * g }); },   // 基地洞吐出珠子
    pbLaunch(g = 1) { noise({ dur: .18, gain: .12 * g, freq: 2600, q: .6 }); tone({ freq: 140, freq2: 600, type: 'sawtooth', dur: .18, gain: .06 * g }); },   // 發射
    pbBonus(g = 1) { [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, type: 'square', dur: .09, gain: .06 * g, when: i * .06 })); },   // 倍數、目標全倒、補給到齊
    pbMission(g = 1) {   // 任務完成：一段小號＋和弦
      [[523, 0], [659, .1], [784, .2], [1047, .32]].forEach(([f, w]) => { tone({ freq: f, type: 'square', dur: .12, gain: .07 * g, when: w }); tone({ freq: f * 2, type: 'triangle', dur: .12, gain: .05 * g, when: w }); });
      [523, 659, 784, 1047].forEach(f => tone({ freq: f, type: 'triangle', dur: .8, gain: .05 * g, when: .45, attack: .02 }));
    },
    pbSave(g = 1) { [659, 880, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: .12, gain: .09 * g, when: i * .08 })); },   // 救回珠子
    pbDrain(g = 1) { [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, type: 'square', dur: .16, gain: .06 * g, when: i * .12 })); },   // 珠子掉了
    // 紙牌破關：小號式的勝利曲＋拉長的和弦＋一陣像撒彩帶的沙沙聲
    pcCardWin(g = 1) {
      const n = [[523, 0, .14], [523, .15, .1], [523, .26, .1], [698, .38, .5], [622, .9, .3], [784, 1.2, .3], [698, 1.5, .9]];
      n.forEach(([f, w, d]) => { tone({ freq: f, type: 'square', dur: d, gain: .07 * g, when: w, attack: .01 }); tone({ freq: f * 2, type: 'triangle', dur: d, gain: .06 * g, when: w, attack: .01 }); });
      [349, 440, 523, 698].forEach(f => tone({ freq: f, type: 'triangle', dur: 1.3, gain: .06 * g, when: 1.5, attack: .03 }));
      for (let i = 0; i < 14; i++) noise({ dur: .06, gain: .035 * g, freq: 5000 + (i % 4) * 900, q: 1.5, when: 1.5 + i * .07 });
      [2093, 2637, 3136, 4186].forEach((f, i) => tone({ freq: f, type: 'sine', dur: .2, gain: .035 * g, when: 1.6 + i * .12 }));
    },
    hit() { const k = jitter(VARY.pitch); tone({ freq: 160 * k, freq2: 70 * k, type: 'square', dur: 0.07, gain: 0.15 * jitter(VARY.gain) }); noise({ dur: 0.06, gain: 0.08, freq: 700 * k }); },
  };
  // 個別音效的音量倍率（1＝原本）：在「音效編輯器」調整，存在 data/sound-settings.js
  // 用 ?previewSounds=1 開遊戲時，改用音效編輯器存在瀏覽器裡、還沒匯出的設定。
  const GAIN_KEY = 'tudrc_sound_gain_v1';
  let SOUND_GAIN = { ...(typeof SOUND_SETTINGS !== 'undefined' ? (SOUND_SETTINGS.gains || {}) :
    (typeof SOUND_GAIN_DEFAULT !== 'undefined' ? SOUND_GAIN_DEFAULT : {})) };
  if (/[?&]previewSounds=1(&|$)/.test(location.search)) {
    try { const draft = JSON.parse(localStorage.getItem(GAIN_KEY) || 'null'); if (draft && typeof draft === 'object') SOUND_GAIN = draft; } catch (_) {}
  }
  // 剪輯（在「音效編輯器」的 ✂ 按鈕設定，存在 data/sound-settings.js 的 clips）：
  //   from／to＝只播這一段（毫秒，to 沒寫＝播到尾）；speed＝播放速度（0.25～4，變快變慢但音高不變）
  //   沒有設定的音效照原本整段、原速播。音量照舊用上面的 SOUND_GAIN。
  const CLIP_KEY = 'tudrc_sound_clips_v1';
  let SOUND_CLIP = { ...(typeof SOUND_SETTINGS !== 'undefined' ? (SOUND_SETTINGS.clips || {}) : {}) };
  if (/[?&]previewSounds=1(&|$)/.test(location.search)) {
    try { const draft = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); if (draft && typeof draft === 'object') SOUND_CLIP = draft; } catch (_) {}
  }
  function clipOf(name) {
    const c = SOUND_CLIP[name] || {}, from = Math.max(0, Number(c.from) || 0), to = Math.max(0, Number(c.to) || 0);
    return { from, to: to > from ? to : 0, speed: Math.min(4, Math.max(.25, Number(c.speed) || 1)) };
  }
  function play(name, gain = 1, sourceKey = name, boss = false) {   // boss：用 BOSS 的嗓音播（低沉、大聲、有回音，BOSS_VOICE）
    if (!enabled) return;
    gain *= (SOUND_GAIN[name] ?? 1) * (boss ? bossVoiceFor(boss).gain : 1);
    if (gain <= 0) return;
    if (files[name]) { playFile(name, gain, sourceKey, boss); return; }
    const f = sounds[name];
    if (f) { ensure(); f(gain); }   // 合成音效也吃音量（sfxAt 會依距離調小）
  }
  preload();
  // 讓某個還在播的聲音在 sec 秒內淡出並停止（例：Smiler 消失時，長笑聲跟著淡掉）
  function fadeOut(sourceKey, sec = 0.5) {
    for (const h of [...(playingByKey.get(sourceKey) || [])]) {
      if (h.src) {
        const t = ctx.currentTime;
        h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0, t + sec);
        try { h.src.stop(t + sec + 0.02); } catch (_) {}
      } else if (h.audio) {
        const a = h.audio, v0 = a.volume, t0 = performance.now();
        const step = () => { const p = (performance.now() - t0) / (sec * 1000); if (p >= 1) { a.pause(); a.dispatchEvent(new Event('ended')); return; } a.volume = v0 * (1 - p); requestAnimationFrame(step); };
        step();
      }
    }
  }
  // 正在播的聲音中途改音量（例如捷運到站音樂：溫特走遠就變小聲，js/mrt-train.js）
  // gain＝跟 play 給的一樣（還沒乘音效編輯器的音量）；音量慢慢追過去，不會一頓一頓
  function setSourceGain(sourceKey, gain) {
    for (const h of playingByKey.get(sourceKey) || []) {
      const g = Math.max(0, gain * (SOUND_GAIN[h.name] ?? 1) * (h.per || 1));
      if (h.src) { const t = ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(g, t, .08); }
      else if (h.audio) { activeAudio.set(h.audio, g); h.audio.volume = Math.min(1, volume * g); }
    }
  }
  return {
    play,
    fadeOut,
    setSourceGain,
    isPlaying: sourceKey => playingByKey.has(sourceKey),   // 這個來源的聲音還在播嗎
    unlock,   // 劇情播放時輸入被擋住，由 js/story-scene.js 代為喚醒
    GAIN_KEY,
    FILE_KEY,
    gainOf: name => SOUND_GAIN[name] ?? 1,                 // 某個音效目前的音量倍率
    setGains(map) { SOUND_GAIN = { ...(map || {}) }; },    // 音效編輯器即時套用
    CLIP_KEY,
    clipOf,                                                // 某個音效的剪輯設定 { from, to（毫秒，0＝到尾）, speed }
    setClips(map) { SOUND_CLIP = { ...(map || {}) }; },    // 音效編輯器即時套用剪輯
    BOSS_VOICE_KEY,
    BOSS_VOICE_FALLBACK,
    setBossVoice,                                          // 音效編輯器即時套用 BOSS 嗓音
    setFiles(config) {
      const next = { ...baseFiles, ...((config || {}).overrides || {}), ...((config || {}).extras || {}) };
      Object.keys(files).forEach(name => { delete files[name]; delete buffers[name]; });
      Object.assign(files, next); preload();
    },
    defaultFiles: () => ({ ...baseFiles }),
    // 所有音效：有音檔的（file）與程式合成的（file: null）
    list: () => [...Object.keys(files).map(name => ({ name, file: files[name] })),
                 ...Object.keys(sounds).filter(name => !files[name]).map(name => ({ name, file: null }))],
    get enabled() { return enabled; }, set enabled(v) {
      enabled = v;
      if (!v) {
        activeAudio.forEach((_, audio) => audio.pause()); activeAudio.clear();
        activeSources.forEach(src => { try { src.stop(); } catch (_) {} }); activeSources.clear();
      }
    },
    get volume() { return volume; },
    set volume(v) { volume = v; if (master) master.gain.value = v; activeAudio.forEach((gain, audio) => { audio.volume = Math.min(1, v * gain); }); },
  };
})();
function sfx(name) {
  if (typeof UIFeedback !== 'undefined' && UIFeedback.intercept(name)) return;
  SFX.play(name);
}
// 角色發出的聲音：靠近玩家最清楚，超過 16 格逐漸淡出。
function sfxAt(name, x, y, baseGain = 0.4, sourceId = '', boss = false) {   // boss：用 BOSS 的嗓音播（見下面的 bossSfxAt）
  const player = typeof G !== 'undefined' && G && G.player;
  if (!player) return;
  const cell = typeof CELL !== 'undefined' ? CELL : 40;
  const distance = Math.hypot(x - player.x, y - player.y) / cell;
  const distanceGain = distance <= 2 ? 1 : Math.max(0, (16 - distance) / 14);
  if (distanceGain > 0) SFX.play(name, baseGain * distanceGain, sourceId ? name + ':' + sourceId : name, boss);
}
// BOSS 的嗓音：BOSS 借用一般怪物的配音（被打、死掉、吼叫…）時用這個播，會變得低沉、大聲、有回音（js/sfx.js 的 BOSS_VOICE）。
// 腳步、水花、撞擊這類不是嗓子發出的聲音照舊用 sfxAt
function bossSfxAt(name, x, y, baseGain = 0.4, sourceId = '') { sfxAt(name, x, y, baseGain, sourceId, true); }
// 指定是哪一隻 BOSS 的嗓音（音效編輯器「👑 BOSS 嗓音」可以每隻分開調）：key＝BOSS_VOICE_NAMES 的代號
function bossSfxAtK(key, name, x, y, baseGain = 0.4, sourceId = '') { sfxAt(name, x, y, baseGain, sourceId, key || true); }
// 每隻 BOSS 的嗓音代號和名字（音效編輯器的下拉選單讀這份）
const BOSS_VOICE_NAMES = {
  ELITE_BIRD: '鳥頭大隊長', CAP_KING: '順順宮主／大夯吉寶', BANANA_EMPEROR: '金蕉大王', LOOFAH_QUEEN: '絲瓜女王',
  PEARL_ELDER: '珍珠大童', BIG_SLIME: '大史萊姆', GOURD_KING: '葫蘆猴王', MOTH_BOSS: '人面蝶后', RAT_KING: '花蓮老鼠王',
  POOL_BOSS: '巨大比基尼小丑魚', FISH_KING: '魚頭王', MILKFISH_KING: '虱目魚王', FINAL_BOSS: '迴圈雙蛇（最終 BOSS）',
};
// 每隻 BOSS 在遊戲裡會用「BOSS 嗓音」播的音效（音效編輯器「👑 BOSS 嗓音」的試聽清單照這個列）。
// 新增 BOSS、或 BOSS 多了一個用 bossSfxAtK 播的聲音時，這裡也要加，不然編輯器聽不到。
const BOSS_VOICE_SAMPLES = {
  ELITE_BIRD: [['birdHurt', '被打'], ['eliteScream', '甦醒尖叫、死掉']],
  CAP_KING: [['hangiHurt', '被打'], ['capKingDeath', '死掉']],
  BANANA_EMPEROR: [['bananaHurt', '被打'], ['bananaDeath', '死掉']],
  LOOFAH_QUEEN: [['loofahHurt', '被打'], ['loofahDeath', '死掉']],
  PEARL_ELDER: [['pearlHurt', '被打、甦醒、衝撞'], ['pearlElderDeath', '死掉']],
  BIG_SLIME: [['monsterDown', '甦醒、分裂、死掉']],
  GOURD_KING: [['gourdLandCry', '衝出來吼、壓頂落地叫'], ['gourdDeath', '死掉']],
  MOTH_BOSS: [['mothHurt', '被打、尖叫、俯衝'], ['mothDeath', '死掉']],
  RAT_KING: [['mouseHurt', '被打、暈倒、手被打、卡在鐵軌'], ['mouseDeath', '死掉']],
  POOL_BOSS: [['clownfishHurt', '被打'], ['clownfishDeath', '死掉']],
  FISH_KING: [['fishHurt', '被打、暴怒、擱淺、麻痺'], ['fishDeath', '死掉']],
  MILKFISH_KING: [['milkfishKingRoar', '甦醒吼叫、衝撞、跳躍'], ['milkfishHurt', '被打'], ['milkfishDeath', '死掉']],
  FINAL_BOSS: [['snakeEntrance', '登場（亮起蛇眼）'], ['snakeRoar', '大叫（登場、地板裂開）'], ['snakeHiss', '偶爾叫'], ['corrosionImpact', '大吼的衝擊'], ['bigBoom', '裂地、死掉的轟隆'], ['timeTickSlow', '時間泥沼（慢）滴答'], ['timeTickFast', '時間泥沼（快）滴答'], ['pillarNoise', '核心柱打破後的雜音'], ['timeSwamp', '時間泥沼出現'], ['timeRewind', '時間倒帶發招'], ['timeRewindTick', '時間倒帶倒著播（慢滴答）'], ['escapeTick', '崩塌逃走：時鐘滴答（循環）'], ['escapeBell', '崩塌逃走：鐘聲（循環）']],
};
// 這隻怪物是哪一隻 BOSS（嗓音代號）；不是 BOSS＝false
function bossVoiceKey(e) {
  if (!e || e.ratKingHand) return false;
  return e.finalBoss ? 'FINAL_BOSS' : e.elite ? 'ELITE_BIRD' : e.capKing ? 'CAP_KING' : e.bananaEmperor ? 'BANANA_EMPEROR' : e.loofahQueen ? 'LOOFAH_QUEEN'
    : e.pearlBoss ? 'PEARL_ELDER' : e.bigSlime ? 'BIG_SLIME' : e.gourdKing ? 'GOURD_KING' : e.mothBoss ? 'MOTH_BOSS' : e.ratKing ? 'RAT_KING' : e.poolBoss ? 'POOL_BOSS'
    : e.fishKing ? 'FISH_KING' : e.behavior === 'milkfishKing' ? 'MILKFISH_KING' : false;
}
// 這隻怪物是不是 BOSS（各 BOSS 檔案給怪物加的記號；老鼠王抓人的手不算）：被打、死掉的通用音效照這個決定要不要用 BOSS 的嗓音（js/game.js）
const isBossVoice = e => !!e && !e.ratKingHand && !!(e.elite || e.capKing || e.pearlBoss || e.bigSlime || e.mothBoss || e.loofahQueen
  || e.bananaEmperor || e.gourdKing || e.ratKing || e.poolBoss || e.fishKing || e.finalBoss || e.behavior === 'milkfishKing');   // finalBoss：最終 BOSS

// 靜音：在設定裡的「🔇 靜音」勾選（M 鍵改成打開 T-Pad 地圖，見 js/tpad-map.js）
