/* ===== 音效編輯器：音量、替換音檔、自訂音效 ===== */
const MAX_GAIN=3;
const SOUND_INFO={
button:['介面','按鈕'],menu:['介面','開選單'],switch:['介面','切換'],blip:['介面','對話下一頁'],place:['介面','放置建築'],error:['介面','錯誤提示'],achievement:['介面','達成成就'],favorUp:['介面','好感度提升'],wsDevelop:['介面','開發工坊：開發完成'],wsUpgrade:['介面','開發工坊：升級'],wsCraft:['介面','開發工坊：製作隊員裝備'],skillLearn:['介面','技能樹：學會技能'],lvSparkle:['介面','升級特效的閃光聲（合成）'],pbFlipper:['介面','電腦小遊戲－彈珠檯：擋板（合成）'],pbBumper:['介面','電腦小遊戲－彈珠檯：警示燈（彈跳柱）（合成）'],pbSling:['介面','電腦小遊戲－彈珠檯：彈弓（合成）'],pbTarget:['介面','電腦小遊戲－彈珠檯：補給燈（合成）'],pbDrop:['介面','電腦小遊戲－彈珠檯：掉落目標倒下（合成）'],pbLane:['介面','電腦小遊戲－彈珠檯：上方通道亮燈（合成）'],pbRamp:['介面','電腦小遊戲－彈珠檯：救援通道（合成）'],pbSaucer:['介面','電腦小遊戲－彈珠檯：掉進基地洞（合成）'],pbKick:['介面','電腦小遊戲－彈珠檯：基地洞吐出珠子（合成）'],pbLaunch:['介面','電腦小遊戲－彈珠檯：發射（合成）'],pbBonus:['介面','電腦小遊戲－彈珠檯：倍數／全倒／補給到齊（合成）'],pbMission:['介面','電腦小遊戲－彈珠檯：任務完成（合成）'],pbSave:['介面','電腦小遊戲－彈珠檯：救回珠子（合成）'],pbDrain:['介面','電腦小遊戲－彈珠檯：珠子掉了（合成）'],pcDrop:['介面','電腦小遊戲－俄羅斯方塊：方塊放下去（合成）'],pcHardDrop:['介面','電腦小遊戲－俄羅斯方塊：空白鍵直接落到底（合成）'],pcLine1:['介面','電腦小遊戲－俄羅斯方塊：消 1 排（合成）'],pcLine2:['介面','電腦小遊戲－俄羅斯方塊：消 2 排（合成）'],pcLine3:['介面','電腦小遊戲－俄羅斯方塊：消 3 排（合成）'],pcTetris:['介面','電腦小遊戲－俄羅斯方塊：一次消 4 排（合成）'],pcLevelUp:['介面','電腦小遊戲－俄羅斯方塊：升級（合成）'],pcCardRun:['介面','電腦小遊戲－新接龍：一種花色收到 K（合成）'],pcCardFly:['介面','電腦小遊戲－連環新接龍：收起一組，13 張牌飛下去（合成）'],pcCardWin:['介面','電腦小遊戲－紙牌：破關（合成）'],crystalGet:['介面','得到異質碎片'],wave:['介面','波次開始'],win:['介面','勝利'],lose:['介面','失敗'],campWarning:['介面','營地被攻擊警告'],heartbeat:['介面','心跳'],
reload:['溫特','裝填'],ammoRefill:['子彈','彈藥箱補子彈'],boxLand:['介面','物資箱、彈藥箱：東西飛進格子'],magLoad:['子彈','子彈裝進彈匣（背包）'],footsteps:['溫特','走路腳步聲'],hit:['溫特','被打中'],soothe:['溫特','疏導（開始；隊員的疏導、急救、包紮也用這個）'],sootheEnd:['溫特','疏導成功（進度條跑完）'],
gunshot:['哨兵攻擊','隊員開槍、劇情裡開槍'],shotPistol:['子彈','一般子彈 射擊'],shotSniper:['子彈','狙擊槍 射擊'],boltSniper:['子彈','狙擊槍 拉槍機（開槍後、換成狙擊槍）'],reloadSniper:['子彈','狙擊槍 裝填'],hitSniper:['子彈','狙擊槍 打中怪物'],hitPistol:['子彈','一般子彈 打擊（怪物沒有專屬「被打」音效時）'],shotFlare:['子彈','照明彈 射擊'],hitFlare:['子彈','照明彈 打擊（落地）'],shotIncendiary:['子彈','燃燒彈 射擊'],hitIncendiary:['子彈','燃燒彈 打擊（落地燒出火海）'],shotTranq:['子彈','麻醉彈 射擊'],hitTranq:['子彈','麻醉彈 打擊（原本沒有聲音，預設 0%）'],shotPaint:['子彈','螢光漆彈 射擊'],hitPaint:['子彈','螢光漆彈 打擊（原本沒有聲音，預設 0%）'],shotSplit:['子彈','分裂彈 射擊'],hitSplit:['子彈','分裂彈 打擊（怪物沒有專屬「被打」音效時）'],shotFlash:['子彈','閃光彈 丟出'],hitFlash:['子彈','閃光彈 打擊（落地爆閃；另外還會疊「玻璃破掉 3」）'],shotShock:['子彈','雷電彈 射擊（原本沒有聲音，預設 0%）'],hitShock:['子彈','雷電彈 打擊'],shotHeal:['子彈','治療彈 射擊（原本沒有聲音，預設 0%）'],hitHeal:['子彈','治療彈 打擊（補到血）'],shotSticky:['子彈','黏著彈 射擊'],hitSticky:['子彈','黏著彈 落地噴出黏膠'],shotConfuse:['子彈','混亂彈 射擊（暫用開槍聲）'],hitConfuse:['子彈','混亂彈 打中怪物（暫用命中聲）'],shotKnock:['子彈','擊退彈 射擊'],hitKnock:['子彈','擊退彈 打擊（怪物沒有專屬「被打」音效時）'],knockWall:['子彈','擊退彈 把怪物推去撞牆'],trackJump:['場景與物件','跳下、跳上捷運軌道'],trainHit:['場景與物件','溫特、隊員被捷運列車撞飛（slime-hit＋小撞擊一起播，小撞擊固定大聲 2.2 倍）'],rangedShot:['哨兵攻擊','遠程射擊'],meleeAttack:['哨兵攻擊','近戰攻擊'],swordSwing:['哨兵攻擊','揮劍'],cleaver:['哨兵攻擊','菜刀'],fireImpact:['哨兵攻擊','火焰命中'],lightningImpact:['哨兵攻擊','雷電命中'],corrosionImpact:['哨兵攻擊','腐蝕（異質核心、吐酸史萊姆；腐蝕＋腐蝕02 一起播）'],avarenCorrosion:['哨兵攻擊','阿瓦倫腐蝕攻擊（腐蝕＋腐蝕02 一起播）'],berserk:['哨兵攻擊','暴走'],
monsterHit:['怪物','怪物被打中（通用）'],monsterDown:['怪物','怪物倒下（史萊姆）'],kill:['怪物','擊殺（通用）'],slimeHit:['怪物','史萊姆撞擊'],slimeLand:['怪物','史萊姆落地'],birdHurt:['怪物','鳥頭人被打'],birdDeath:['怪物','鳥頭人死掉'],birdRun:['怪物','鳥頭人跑步'],birdWalk:['怪物','鳥頭人快走'],eliteStep:['怪物','鳥頭大隊長腳步聲'],capKingPop:['怪物','順順宮主：大宮帽打開（暫用夯吉衝出來）'],capKingStep:['怪物','順順宮主：大夯吉寶腳步聲（暫用鳥頭大隊長腳步）'],capKingClose:['怪物','順順宮主：大宮帽蓋回去（暫用敲打2）'],capKingShuffle:['怪物','順順宮主：蓋杯子洗牌（暫用揮劍）'],capKingDeath:['怪物','順順宮主：大夯吉寶死掉（夯吉死掉開大聲＋回音）'],eliteScream:['怪物','鳥頭大隊長甦醒尖叫（有回音）'],pearlShot:['怪物','珍珠小童噴珍珠'],pearlHit:['怪物','珍珠打中／碎掉'],pearlHurt:['怪物','珍珠小童被打'],pearlDeath:['怪物','珍珠小童死亡 A／B'],pearlDeathAlt:['怪物','珍珠小童死亡 B'],pearlElderDeath:['怪物','珍珠大童死掉（珍珠小童死亡放大、加回音）'],lifeformAttack:['怪物','生命體攻擊'],lifeformWalk:['怪物','生命體走路'],lifeformDeath:['怪物','生命體碎裂／死亡'],lifeformRevive:['怪物','生命體重新組裝'],smilerBite:['怪物','Smiler 咬人'],smilerLaugh:['怪物','Smiler 在黑暗中笑'],hangiHurt:['怪物','夯吉寶被打'],fishStep:['怪物','魚頭君腳步聲'],fishSpray:['怪物','魚頭君噴水'],fishHurt:['怪物','魚頭君被打'],fishDeath:['怪物','魚頭君死掉（同時播被打）'],loofahStomp:['怪物','絲瓜小姐重踏'],loofahVine:['怪物','絲瓜藤冒出地面'],loofahStep:['怪物','絲瓜小姐走路'],loofahHurt:['怪物','絲瓜小姐被打'],loofahDeath:['怪物','絲瓜小姐死掉'],loofahLeaves:['怪物','絲瓜女王重踏：樹葉被震下來'],milkfishGulp:['怪物','虱目魚小子吞下隊友'],milkfishChew:['怪物','虱目魚小子吃掉物品'],milkfishSpit:['怪物','虱目魚小子吐出隊友'],milkfishHurt:['怪物','虱目魚小子被打'],milkfishDeath:['怪物','虱目魚小子死掉'],clownfishHurt:['怪物','比基尼小丑魚被打'],clownfishDeath:['怪物','比基尼小丑魚死掉'],milkfishKingStep:['怪物','虱目魚王腳步聲（暫用鳥頭大隊長腳步）'],milkfishKingRoar:['怪物','虱目魚王甦醒吼叫（虱目魚小子被打壓低＋回音）'],snakeEntrance:['怪物','最終BOSS 迴圈雙蛇：登場（黑暗中亮起蛇眼）'],snakeRoar:['怪物','最終BOSS 迴圈雙蛇：大叫（登場大吼、地板裂開）'],snakeHiss:['怪物','最終BOSS 迴圈雙蛇：打蛇王時偶爾叫'],floorQuake:['場景與物件','最終BOSS 戰：地震（地板裂開前的轟隆搖晃）'],floorCrack:['場景與物件','最終BOSS 戰：地板裂開（裂痕出現）'],floorDrop:['場景與物件','最終BOSS 戰：地板掉下來'],escapeTick:['場景與物件','最終BOSS 倒下：大廳崩塌、逃去搭捷運時一直循環的時鐘滴答（上車開走或時間到就淡掉）'],escapeBell:['場景與物件','最終BOSS 倒下：大廳崩塌、逃去搭捷運時跟滴答一起循環的鐘聲'],pillarRockFall:['場景與物件','最終BOSS 倒下：柱子砸下來（石塊掉落）'],pillarRockBreak:['場景與物件','最終BOSS 倒下：柱子砸碎地板（石頭碎裂）'],timeTickSlow:['場景與物件','最終BOSS 戰：站在藍色（變慢）時間泥沼裡的滴答聲（循環；跟快的同一個音檔、遊戲裡放慢播）'],timeTickFast:['場景與物件','最終BOSS 戰：站在紫色（變快）時間泥沼裡的滴答聲（循環）'],pillarNoise:['場景與物件','最終關卡：核心柱打破後，畫面錯位、碎掉時的雜音；時間倒帶開始倒的那一刻也播'],timeSwamp:['場景與物件','最終BOSS 戰：時間泥沼出現'],timeRewind:['場景與物件','最終BOSS 戰：時間倒帶發招'],timeRewindTick:['場景與物件','最終BOSS 戰：時間倒帶倒著播的時候（循環慢滴答）'],storyClockTick:['場景與物件','劇情：阿瓦倫的夢04-4 漂流時的時鐘滴答聲（循環，小聲慢慢變大；快醒來時接「時間倒帶發招」的時間倒轉音效）'],milkfishKingSpit:['怪物','虱目魚王吐東西（暫用史萊姆落地壓低）'],mothFlap:['怪物','人面蝶拍翅膀'],mothSpray:['怪物','人面蝶撒鱗粉'],mothHurt:['怪物','人面蝶被打'],mothDeath:['怪物','人面蝶死掉'],mothGrab:['怪物','人面蝶后俯衝抓人（暫用合成音效，之後替換）'],mouseDig:['怪物','版權老鼠鑽土（入土、地底移動）'],mouseOut:['怪物','版權老鼠鑽出地面'],mouseAttack:['怪物','版權老鼠地底手攻擊'],mouseHurt:['怪物','版權老鼠被打'],mouseDeath:['怪物','版權老鼠死掉（被打音效放大、壓低、加回音）'],bananaHeal:['怪物','金蕉王補血'],bananaHurt:['怪物','金蕉王被打'],bananaDeath:['怪物','金蕉王死掉'],bananaSlip:['怪物','踩到香蕉皮滑倒'],gourdDrag:['怪物','葫蘆猴拖地行走（暫用絲瓜小姐走路）'],gourdSlam:['怪物','葫蘆猴泰山壓頂砸到地面（撞擊）'],gourdLandCry:['怪物','葫蘆猴泰山壓頂落地叫聲'],gourdLaugh:['怪物','葫蘆猴笑聲（發現目標、壓到人）'],gourdDeath:['怪物','葫蘆猴死掉'],gourdTossLand:['怪物','被葫蘆猴震飛的人落地'],vineGrab:['場景與物件','森林藤蔓：纏住溫特／隊友（暫用絲瓜藤）'],vineLift:['場景與物件','森林藤蔓：把人往上拉（暫用絲瓜藤）'],vineLand:['場景與物件','森林藤蔓：被丟下來摔到地上（暫用敲打2）'],fogWind:['場景與物件','森林起風：霧要變濃之前的風聲（霧開始變濃時淡掉）'],fogLeaves:['場景與物件','森林起風：樹葉被風吹的沙沙聲（跟風聲一起播、一起淡掉）'],chickenLay:['場景與物件','森林的雞下蛋（POP）'],chickenCluck:['場景與物件','森林的雞咯咯叫（被撞到、平常偶爾叫；3 種隨機）'],chickenPickup:['場景與物件','把雞抱起來'],chickenDrop:['場景與物件','把雞放下'],ballBark:['場景與物件','球球叫（溫特身邊 20 格內，每 20～60 秒一次；叫 1 聲／叫 2 聲隨機）'],ballThrow:['場景與物件','跟球球玩丟球：丟出去'],ballBounce:['場景與物件','跟球球玩丟球：球彈到牆或地板（越用力越大聲）'],ballCatch:['場景與物件','跟球球玩丟球：球球叼住球、交到手上'],fishDouse:['場景與物件','水把火澆熄'],hangiDeath:['怪物','夯吉寶死掉'],hangiPopOut:['怪物','夯吉寶從帽子衝出來'],weirdNoise:['溫特','SP 低：聽到的怪聲'],drink:['溫特','喝杏仁水'],eat:['溫特','吃東西（香蕉、魚肚、生魚片、絲瓜，生的烤的都是）'],playerHit:['溫特','溫特受傷（地雷、爆炸、火、腐蝕、暴走隊員）'],playerHitMonster:['溫特','溫特被怪物打中（slime-hit＋hit）'],whiteNoise:['場景與物件','Y 區背景白噪音（一直循環、忽大忽小）'],poolDrip:['場景與物件','池核背景滴水聲（在池核一直循環）'],poolWaterDrop:['場景與物件','池核背景水滴聲（在池核一直循環）'],wetSlip:['溫特','池核泳池旁的濕地板滑倒（暫用水滴聲）'],poolBossSplash:['怪物','池核 BOSS 巨大比基尼小丑魚：浮上來、潛下去（暫用魚頭君噴水攻擊）'],poolBossDive:['怪物','池核 BOSS 巨大比基尼小丑魚：高高跳起、栽進水裡'],poolDrownMate:['場景與物件','池核：隊友開始溺水（播 2 秒後 1 秒淡出）'],poolDrownSelf:['溫特','池核：溫特開始溺水（播 2 秒後 1 秒淡出）'],poolWaterFlow:['場景與物件','池核：水位上升／下降中的流水聲（漲滿、退乾時 1 秒淡出）'],poolLightDouse:['場景與物件','池核水漲回深水：深水區裡的燈熄滅（暫用魚頭君火被澆熄）'],fieldGenRadio:['場景與物件','池核力場產生器：第一次走近（無線電雜音＋無線電一起播）'],fieldGenPopper:['場景與物件','池核力場產生器：第一次走近（拉炮，跟無線電同時）'],fieldGenHorn:['場景與物件','池核力場產生器：第一次走近（生日吹笛，0.4 秒後）'],poolPaddle:['溫特','划水聲：坐救生圈在深水區移動、掉進水裡掙扎時循環'],poolFallSplash:['溫特','掉進深水的落水聲（失足、被撞下水、被丟進水裡；跟水花聲一起播）'],radio:['場景與物件','無線電接起來／掛斷（新手區希奧妮的無線電：無線電＋無線電雜音一起播）'],baseMusic:['音樂','基地音樂：在應變中心（安全區）一直循環，換到戰鬥地圖淡出'],battleMusic:['音樂','戰鬥地圖音樂：每張戰鬥地圖都一直循環，回到基地淡出'],bossElite:['音樂','中BOSS：鳥頭大隊長盯上玩家時淡入，失去仇恨淡出'],bossCore:['音樂','異質核心甦醒：核心醒著時淡入（忽大忽小），打破後淡出'],bossFinal:['音樂','最終BOSS：台北車站大廳的迴圈雙蛇登場大吼後淡入，打倒後淡出（播這首時不播中BOSS）'],endingMusic:['音樂','結局：搭上列車、車廂裡跑工作人員名單時播（跳過或跑完就淡出）'],
clawMusic:['音樂','夾娃娃機'],clawCoin:['夾娃娃機','投幣'],clawMotor:['夾娃娃機','爪子左右移動'],clawDrop:['夾娃娃機','下爪'],clawLift:['夾娃娃機','往上收'],clawGrab:['夾娃娃機','爪子合起來'],clawSlip:['夾娃娃機','沒夾穩掉下來'],clawBump:['夾娃娃機','膠囊落地'],clawMiss:['夾娃娃機','沒拿到'],clawChute:['夾娃娃機','掉進出口'],clawWin:['夾娃娃機','拿到普通獎品'],clawPity:['夾娃娃機','保夾開啟'],clawTick:['夾娃娃機','最後 5 秒倒數'],escalatorRide:['場景與物件','踩上手扶梯（緊握扶手）'],scooterRev:['場景與物件','Z62 機車發動'],scooterHorn:['場景與物件','Z62 機車撞到人（喇叭）'],bikeRide:['場景與物件','Z62 腳踏車發動'],bikeBell:['場景與物件','Z62 腳踏車撞到人（車鈴）'],door:['場景與物件','關門'],backroomDoor:['場景與物件','後室開門'],doorKnock:['場景與物件','後室的門傳來敲門聲（走近時 20%）'],lockedDoor:['場景與物件','鎖住的房門（轉門把）'],doorUnlock:['場景與物件','後室門鑰匙開鎖'],chainUnlock:['場景與物件','神秘門解開鎖鏈'],mrtGate:['場景與物件','捷運閘門刷卡'],mrtUnlock:['場景與物件','捷運入口解封'],mrtArrive:['場景與物件','捷運列車：到站音樂（響 5 秒後列車才出現）'],mrtArriveRed:['場景與物件','捷運列車：紅線車站的到站音樂'],mrtArriveBlue:['場景與物件','捷運列車：藍線車站的到站音樂'],mrtArriveGreen:['場景與物件','捷運列車：綠線車站的到站音樂'],mrtArriveOrange:['場景與物件','捷運列車：橘線車站的到站音樂'],mrtDoorOpen:['場景與物件','捷運列車：車門打開'],dynamoStart:['場景與物件','發電機全部打開：發動（播一次）'],mrtPowerSteam:['場景與物件','捷運站發電機最後一台打開：發動蒸氣音（播一次）'],mrtPowerHum:['場景與物件','捷運站發電機全部打開：發動聲之後播一次台北捷運(白噪音) 02'],dynamoLoop:['場景與物件','發電機運轉聲（靠近開著的發電機，一直循環）'],mrtDepartWarn:['場景與物件','捷運列車：離站警示音（門開好 5 秒後）'],mrtDoorWarn:['場景與物件','捷運列車：車門即將關閉'],mrtDoorClose:['場景與物件','捷運列車：車門關上'],mrtDepart:['場景與物件','捷運列車：開走（列車啟動音）'],mrtHorn:['場景與物件','捷運列車：鳴笛衝進站（撞飛花蓮老鼠王）'],vendingOpen:['場景與物件','打開販賣機'],vendingCheckout:['場景與物件','販賣機結帳'],gachaDrop:['扭蛋','扭蛋掉出來'],gachaCrank:['扭蛋','轉扭蛋（投幣＋轉把手）'],gachaCharge:['扭蛋','SR／SSR 搖蛋集氣'],gachaOpen:['扭蛋','普通開蛋'],gachaSR:['扭蛋','出 SR'],gachaUpgrade:['扭蛋','SSR 升格（金變彩虹）'],gachaSSR:['扭蛋','出 SSR'],gachaHero:['扭蛋','SSR 獨照'],itemReveal:['介面','拿到新東西／開置物櫃（說明視窗）'],noticePopup:['介面','提示彈窗（住院通知）'],lineMsg:['介面','T-Pad 收到訊息'],aidHover:['介面','急救包選隊員（滑鼠移到隊員頭像）'],aidCannot:['介面','急救包不能用（沒有人受傷）'],aidStart:['溫特','開始急救（補血）'],wearGear:['介面','穿上裝備（溫特的防具、隊員裝備）'],elevator:['場景與物件','電梯'],storyDoor:['場景與物件','回憶劇情：自動門開關'],glassDoorSensor:['場景與物件','回憶劇情：感應玻璃門開關'],glassKnock:['場景與物件','回憶劇情：敲玻璃門（每敲一下）'],phoneBuzz:['場景與物件','回憶劇情：手機震動（來電）'],phonePickup:['場景與物件','回憶劇情：接起／掛掉電話'],storyBeep:['場景與物件','回憶劇情：監測器嗶嗶響'],kitchenStove:['場景與物件','回憶劇情・廚房：柴火劈啪（循環）'],kitchenBoil:['場景與物件','回憶劇情・廚房：湯在滾（循環）'],kitchenLid:['場景與物件','回憶劇情・廚房：蓋鍋子'],kitchenDone:['場景與物件','回憶劇情・廚房：湯煮好了'],kitchenPickup:['場景與物件','回憶劇情・廚房：拿起／放下東西'],kitchenEat:['場景與物件','回憶劇情・廚房：喝湯、吃東西'],storyEdit:['場景與物件','回憶劇情：修改紀錄（存檔電子音）'],storyDoorSlam:['場景與物件','回憶劇情：用力關門（關門＋敲打一起播）'],storyPunch:['場景與物件','回憶劇情：出拳（每一拳）'],storySandbagBreak:['場景與物件','回憶劇情：沙包被打破（腐蝕＋小撞擊一起播）'],storyPartyPopper:['場景與物件','回憶劇情：拉炮'],storyPartyHorn:['場景與物件','回憶劇情：吹生日吹笛'],storyThunder:['場景與物件','劇情的巨雷（雷電＋大爆炸＋石塊掉落）'],storyCharge:['場景與物件','劇情的集氣（開場安柏放大招前）'],stairsDown:['場景與物件','下樓梯腳步聲'],stairsUp:['場景與物件','上樓梯腳步聲'],shopBell:['場景與物件','便利商店門鈴（結帳）'],demolish:['場景與物件','拆除建築'],placeLight:['場景與物件','放置燈類建築'],shopCheckout:['介面','商店結帳'],shopEnter:['場景與物件','全家便利商店進門聲（打開商店）'],knock2:['場景與物件','敲打（怪物打建築、衝撞）'],glassBreak:['場景與物件','玻璃破掉（最終關卡核心柱打破）'],glassBreak3:['場景與物件','玻璃破掉 3'],oreMine:['場景與物件','異質礦被破壞（挖礦）'],glassBreak4:['場景與物件','玻璃破掉 4'],mineBeep:['場景與物件','地雷嗶聲'],mineGrind:['場景與物件','打磨'],smallBoom:['場景與物件','小爆炸'],midBoom:['場景與物件','中爆炸'],bigBoom:['場景與物件','大爆炸']};
const GROUP_ORDER=['介面','溫特','子彈','哨兵攻擊','怪物','場景與物件','音樂','扭蛋','其他'];
const defaultFiles=SFX.defaultFiles(),library=new Map(); let previewAudios=[];
const organizedPaths=new Map();
Object.values(defaultFiles).flatMap(soundFiles).forEach(path=>organizedPaths.set(path.split('/').pop(),path));
organizedPaths.set('footsteps01.mp3','環境/腳步/footsteps01.mp3');organizedPaths.set('footsteps02.mp3','環境/腳步/footsteps02.mp3');
const migratePath=path=>typeof path==='string'&&!path.includes('/')&&organizedPaths.has(path)?organizedPaths.get(path):path;
// 音檔索引：讀伺服器的資料夾清單，記下 Sound effects 裡每個音檔在哪個子資料夾。
// 只選單一個檔案時瀏覽器只給檔名（沒有資料夾），遊戲會找不到；有了索引就能自動補回完整路徑（同名檔以先登記的為準）
async function indexSoundFolder(dir=''){
  const res=await fetch('Sound effects/'+dir.split('/').map(encodeURIComponent).join('/'));if(!res.ok||!(res.headers.get('content-type')||'').includes('html'))return;
  const doc=new DOMParser().parseFromString(await res.text(),'text/html'),subdirs=[];
  for(const a of doc.querySelectorAll('a[href]')){let name;try{name=decodeURIComponent(a.getAttribute('href'));}catch(_){continue;}
    if(!name||/^[./?#]/.test(name)||name.includes('://'))continue;
    if(name.endsWith('/'))subdirs.push(dir+name);else if(/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name)&&!organizedPaths.has(name))organizedPaths.set(name,dir+name);}
  for(const sub of subdirs)await indexSoundFolder(sub);
}
// 音樂放在 music/（不在 Sound effects 裡）：記成 ../music/檔名，只選單一個音樂檔時也能補回正確路徑
async function indexMusicFolder(){
  const res=await fetch('music/');if(!res.ok||!(res.headers.get('content-type')||'').includes('html'))return;
  const doc=new DOMParser().parseFromString(await res.text(),'text/html');
  for(const a of doc.querySelectorAll('a[href]')){let name;try{name=decodeURIComponent(a.getAttribute('href'));}catch(_){continue;}
    if(name&&!/[/?#]/.test(name)&&/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name)&&!organizedPaths.has(name))organizedPaths.set(name,'../music/'+name);}
}
const libraryPath=file=>{const raw=(file.webkitRelativePath||file.name).replaceAll('\\','/'),parts=raw.split('/');
  // 選的是 music 資料夾：遊戲從 Sound effects 找檔，所以要寫成 ../music/…
  if(parts.length>1)return (parts[0]==='music'?'../music/':'')+parts.slice(1).join('/');
  // 單獨選一個檔案時瀏覽器只給檔名：先到已載入的素材資料夾找同名檔（帶出分類子資料夾），找不到就檢查 Sound effects 最外層有沒有這個檔
  const known=[...library.keys()].find(k=>k.includes('/')&&k.split('/').pop()===file.name),path=known||migratePath(file.name);
  if(!path.includes('/')&&location.protocol.startsWith('http'))fetch(encodeURI('Sound effects/'+path),{method:'HEAD'}).then(r=>{if(!r.ok)status(`「${path}」不在 Sound effects 最外層，遊戲會找不到。請先按上面的「選擇音效素材資料夾」選 Sound effects，再重新選這個檔案（會自動帶出子資料夾）。`,true);}).catch(()=>{});
  return path;};
function cleanGains(map){const out={};for(const[k,v]of Object.entries(map||{})){const n=Math.round(Math.max(0,Math.min(MAX_GAIN,Number(v)))*100)/100;if(Number.isFinite(n)&&n!==1)out[k]=n;}return out;}
function soundFiles(value){if(value&&value.mode==='random'&&Array.isArray(value.files))return value.files.filter(v=>typeof v==='string'&&v);return(Array.isArray(value)?value:[value]).filter(v=>typeof v==='string'&&v);}
function cleanSoundValue(value){const list=[...new Set(soundFiles(value).map(migratePath))];if(value&&value.mode==='random')return list.length?{mode:'random',files:list}:null;return list.length>1?list:(list[0]||null);}
function cleanFiles(value){const out={overrides:{},extras:{},meta:{}},src=value||{};for(const[k,v]of Object.entries(src.overrides||{})){const clean=cleanSoundValue(v);if(k&&clean)out.overrides[k]=clean;}for(const[k,v]of Object.entries(src.extras||{})){const clean=cleanSoundValue(v);if(/^[A-Za-z][A-Za-z0-9_-]*$/.test(k)&&clean)out.extras[k]=clean;}for(const[k,v]of Object.entries(src.meta||{}))if(out.extras[k])out.meta[k]={label:String(v.label||k),group:GROUP_ORDER.includes(v.group)?v.group:'其他'};return out;}
function loadJson(key,fallback){try{const v=typeof DraftSync!=='undefined'?DraftSync.load(key,fallback,{label:'音效設定'}):JSON.parse(localStorage.getItem(key)||'null');if(v&&typeof v==='object')return v;}catch(_){}return fallback;}
const FILE_GAINS=typeof SOUND_SETTINGS!=='undefined'?(SOUND_SETTINGS.gains||{}):(typeof SOUND_GAIN_DEFAULT!=='undefined'?SOUND_GAIN_DEFAULT:{});
const FILE_SOUNDS=typeof SOUND_SETTINGS!=='undefined'?(SOUND_SETTINGS.files||{}):(typeof SOUND_FILE_CONFIG!=='undefined'?SOUND_FILE_CONFIG:{});
let gains=cleanGains(loadJson(SFX.GAIN_KEY,FILE_GAINS));
let fileConfig=cleanFiles(loadJson(SFX.FILE_KEY,FILE_SOUNDS));
// 剪輯：{ 音效名稱: { from, to（只播這一段，毫秒）, speed（播放速度，變快變慢但音高不變）} }，存在 data/sound-settings.js 的 clips；遊戲的 js/sfx.js 照這個播
function cleanClips(map){const out={};for(const[k,v]of Object.entries(map||{})){if(!v||typeof v!=='object')continue;const c={},from=Math.round(Math.max(0,Number(v.from)||0)),to=Math.round(Math.max(0,Number(v.to)||0)),speed=Math.round(Math.min(4,Math.max(.25,Number(v.speed)||1))*100)/100;if(from)c.from=from;if(to>from)c.to=to;if(speed!==1)c.speed=speed;if(Object.keys(c).length)out[k]=c;}return out;}
const FILE_CLIPS=typeof SOUND_SETTINGS!=='undefined'?(SOUND_SETTINGS.clips||{}):{};
// ---- 👑 BOSS 嗓音：BOSS 借用一般怪物的配音（被打、死掉、吼叫…）時，變低沉、大聲、有回音；存在 data/sound-settings.js 的 bossVoice，遊戲的 js/sfx.js 照這個播 ----
const BOSS_VOICE_FIELDS=[['pitch','低沉（播放速度）',.3,1.5,.01],['gain','音量倍率',0,4,.05],['delay','回音間隔（秒）',.02,.8,.01],['feedback','回音每次剩幾成',0,.9,.05],['wet','回音大小（0＝沒有回音）',0,1.5,.05]];
function cleanVoiceFields(v,base){const out={...base};for(const[k,,min,max]of BOSS_VOICE_FIELDS){const n=Number((v||{})[k]);if(Number.isFinite(n))out[k]=Math.round(Math.max(min,Math.min(max,n))*100)/100;}return out;}
// 共用的一組＋每隻 BOSS 自己的（each：有寫的那隻照自己的，沒寫的照共用的）
function cleanBossVoice(v){const out=cleanVoiceFields(v,SFX.BOSS_VOICE_FALLBACK),each={};for(const[k,e]of Object.entries((v||{}).each||{}))if(e&&typeof e==='object'&&typeof BOSS_VOICE_NAMES!=='undefined'&&BOSS_VOICE_NAMES[k])each[k]=cleanVoiceFields(e,out);if(Object.keys(each).length)out.each=each;return out;}
let voiceSel='default';   // 現在在調哪一隻：default＝共用的一組
const FILE_BOSS_VOICE=typeof SOUND_SETTINGS!=='undefined'?(SOUND_SETTINGS.bossVoice||{}):{};
let clips=cleanClips(loadJson(SFX.CLIP_KEY,FILE_CLIPS));
let bossVoice=cleanBossVoice(loadJson(SFX.BOSS_VOICE_KEY,FILE_BOSS_VOICE));
// ---- 🎵 基地音樂名稱：{ 檔名: 顯示名稱 }，存在 data/sound-settings.js 的 musicNames；遊戲的 js/pc-desktop.js（基地電腦的音樂播放器）照這個顯示 ----
const MUSIC_NAME_KEY='tudrc_sound_musicnames_v1',BASE_MUSIC_DIR='music/基地音樂/';
const FILE_MUSIC_NAMES=typeof SOUND_SETTINGS!=='undefined'?(SOUND_SETTINGS.musicNames||{}):{};
function cleanMusicNames(map){const out={};for(const[k,v]of Object.entries(map||{})){const t=typeof v==='string'?v.trim():'';if(k&&t)out[k]=t;}return out;}
let musicNames=cleanMusicNames(loadJson(MUSIC_NAME_KEY,FILE_MUSIC_NAMES)),musicTracks=[],musicAudio=null,musicPlaying='';
function saveMusicNames(){musicNames=cleanMusicNames(musicNames);try{localStorage.setItem(MUSIC_NAME_KEY,JSON.stringify(musicNames));status('音樂名稱已自動儲存到這台瀏覽器。');}catch(_){status('儲存失敗：瀏覽器暫存空間不足。',true);}}
async function loadMusicTracks(){   // 讀 music/基地音樂/ 的資料夾列表（跟遊戲 js/pc-desktop.js 的 loadPcTracks 一樣）；讀不到就只列已經取過名字的
  const list=new Set(Object.keys(musicNames));
  try{const res=await fetch(BASE_MUSIC_DIR.split('/').map(encodeURIComponent).join('/'));if(res.ok&&(res.headers.get('content-type')||'').includes('html')){const doc=new DOMParser().parseFromString(await res.text(),'text/html');
    for(const a of doc.querySelectorAll('a[href]')){let n;try{n=decodeURIComponent(a.getAttribute('href'));}catch(_){continue;}if(n&&!/[/?#]/.test(n)&&/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(n))list.add(n);}}}catch(_){}
  musicTracks=[...list].sort((a,b)=>a.localeCompare(b));renderMusicNames();
}
function stopMusicPreview(){if(musicAudio){musicAudio.pause();musicAudio=null;}musicPlaying='';}
function renderMusicNames(){
  const box=document.getElementById('musicNameList');if(!box)return;box.replaceChildren();
  if(!musicTracks.length){box.innerHTML='<small>讀不到 music/基地音樂/ 的檔案（要用本機伺服器開這個編輯器）。</small>';return;}
  for(const f of musicTracks){
    const row=document.createElement('div');row.className='mn-row'+(musicNames[f]?' changed':'');
    const play=document.createElement('button');play.type='button';play.className='play';play.dataset.uiSound='none';play.textContent=musicPlaying===f?'■ 停':'▶ 試聽';
    play.onclick=()=>{const was=musicPlaying===f;stopMusicPreview();if(!was){musicAudio=new Audio(BASE_MUSIC_DIR+f);musicAudio.play().catch(()=>status('播放失敗：找不到這個音檔。',true));musicPlaying=f;musicAudio.onended=()=>{stopMusicPreview();renderMusicNames();};}renderMusicNames();};
    const input=document.createElement('input');input.type='text';input.value=musicNames[f]||'';input.placeholder=f.replace(/\.[^.]+$/,'');input.setAttribute('aria-label',f+' 的顯示名稱');
    input.oninput=()=>{if(input.value.trim())musicNames[f]=input.value;else delete musicNames[f];row.classList.toggle('changed',!!input.value.trim());reset.disabled=!input.value.trim();saveMusicNames();};
    const name=document.createElement('small');name.textContent=f;
    const reset=document.createElement('button');reset.type='button';reset.className='reset';reset.textContent='↺';reset.title='清空（顯示檔名）';reset.disabled=!musicNames[f];
    reset.onclick=()=>{delete musicNames[f];saveMusicNames();renderMusicNames();};
    row.append(play,input,name,reset);box.appendChild(row);
  }
}
function status(text,error=false){const el=document.getElementById('status');el.textContent=text;el.style.color=error?'#ffb4b4':'#84ddbd';}
function saveGains(){gains=cleanGains(gains);SFX.setGains(gains);try{localStorage.setItem(SFX.GAIN_KEY,JSON.stringify(gains));status('音量已自動儲存到這台瀏覽器。');}catch(_){status('儲存失敗：瀏覽器暫存空間不足。',true);}}
function saveClips(){clips=cleanClips(clips);SFX.setClips(clips);try{localStorage.setItem(SFX.CLIP_KEY,JSON.stringify(clips));status('剪輯設定已自動儲存到這台瀏覽器。');}catch(_){status('儲存失敗：瀏覽器暫存空間不足。',true);}}
function saveBossVoice(){bossVoice=cleanBossVoice(bossVoice);SFX.setBossVoice(bossVoice);try{localStorage.setItem(SFX.BOSS_VOICE_KEY,JSON.stringify(bossVoice));status('BOSS 嗓音已自動儲存到這台瀏覽器。');}catch(_){status('儲存失敗：瀏覽器暫存空間不足。',true);}}
// 畫「👑 BOSS 嗓音」那一塊：左邊選 BOSS（或共用）、右邊用拉桿調數字、下面試聽這隻 BOSS 在遊戲裡會用嗓音播的每一個聲音
// （試聽用遊戲的 SFX.play，聽到的就是遊戲裡的效果；清單照 js/sfx.js 的 BOSS_VOICE_SAMPLES）
const BOSS_VOICE_HELP={pitch:'1＝原本，越小越低沉（0.78 大約低 4 個半音）',gain:'BOSS 比一般怪物大聲幾倍（還會再乘上面那列的音量 %）',delay:'每一聲回音隔多久',feedback:'每一聲回音比上一聲小多少',wet:'0＝沒有回音，越大回音越明顯'};
const bvNames=()=>typeof BOSS_VOICE_NAMES!=='undefined'?BOSS_VOICE_NAMES:{};
const bvSamples=()=>typeof BOSS_VOICE_SAMPLES!=='undefined'?BOSS_VOICE_SAMPLES:{};
const bvOwn=k=>!!(bossVoice.each||{})[k];
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;}
function renderBossVoice(){
  const list=document.getElementById('bossVoiceList');if(!list)return;
  // ① 左邊的 BOSS 清單
  list.replaceChildren();
  const item=(k,name,tag,cls)=>{const b=el('button',{className:'bv-item'+(voiceSel===k?' on':'')+(cls?' '+cls:''),type:'button'},el('span',{},name),tag);b.dataset.uiSound='none';b.onclick=()=>{voiceSel=k;renderBossVoice();};list.append(b);};
  const shared=Object.keys(bvNames()).filter(k=>!bvOwn(k)).length;
  item('default','共用的一組',el('span',{className:'bv-tag'},shared+' 隻在用'),'shared');
  for(const[k,n]of Object.entries(bvNames()))item(k,n,el('span',{className:'bv-tag'+(bvOwn(k)?' own':'')},bvOwn(k)?'自己的':'共用'));
  // 標題和狀態
  const isDef=voiceSel==='default',own=!isDef&&bvOwn(voiceSel),cur=isDef?bossVoice:(own?bossVoice.each[voiceSel]:bossVoice);
  document.getElementById('bossVoiceTitle').textContent=isDef?'共用的一組':bvNames()[voiceSel];
  document.getElementById('bossVoiceState').textContent=isDef?'沒有自己設定的 BOSS 都用這組':own?'用自己的數字（連那個聲音本身設好的低沉、回音也照這組）':'現在跟著共用的；動任何一個拉桿，就會變成自己的數字';
  // ② 拉桿＋數字（拖拉時即時存，不重畫，才不會拉到一半斷掉）
  const box=document.getElementById('bossVoiceFields');box.replaceChildren();
  for(const[k,label,min,max,step]of BOSS_VOICE_FIELDS){
    const range=el('input',{type:'range',min,max,step,value:cur[k]}),num=el('input',{type:'number',min,max,step,value:cur[k]});
    const set=v=>{
      if(isDef)bossVoice[k]=v;
      else{const was=bvOwn(voiceSel);bossVoice.each=bossVoice.each||{};bossVoice.each[voiceSel]={...(bossVoice.each[voiceSel]||cleanVoiceFields(bossVoice,SFX.BOSS_VOICE_FALLBACK)),[k]:v};delete bossVoice.each[voiceSel].each;if(!was){saveBossVoice();renderBossVoice();return;}}   // 第一次改這隻：先複製共用的再改，之後這隻就照自己的
      saveBossVoice();const now=isDef?bossVoice[k]:bossVoice.each[voiceSel][k];range.value=now;num.value=now;
    };
    range.oninput=()=>set(range.value);num.onchange=()=>set(num.value);
    box.append(el('div',{className:'bv-field'},el('div',{},el('b',{},label.replace(/（.*?）/,'')),el('small',{},BOSS_VOICE_HELP[k]||'')),range,num));
  }
  // 按鈕
  const acts=document.getElementById('bossVoiceActs');acts.replaceChildren();
  if(own)acts.append(el('button',{type:'button',textContent:'這隻改回跟著共用的',onclick:()=>{delete bossVoice.each[voiceSel];if(!Object.keys(bossVoice.each).length)delete bossVoice.each;saveBossVoice();renderBossVoice();}}));
  acts.append(el('button',{type:'button',textContent:'全部恢復成檔案裡的數字',onclick:()=>{if(!confirm('所有 BOSS（含共用的一組）都恢復成 data/sound-settings.js 裡的數字？'))return;bossVoice=cleanBossVoice(FILE_BOSS_VOICE);saveBossVoice();renderBossVoice();status('BOSS 嗓音已恢復成 sound-settings.js 裡的數字。');}}));
  // ③ 試聽：選某隻就列那隻的全部聲音；選共用就列「正在跟著共用」的每一隻
  const sb=document.getElementById('bossVoiceSamples');sb.replaceChildren();
  const row=(key,name,what)=>{
    const play=boss=>()=>{if(!SFX.enabled)SFX.enabled=true;SFX.play(name,1,'editor-bossvoice-'+(boss?'boss':'normal'),boss?(key||true):false);};
    const b1=el('button',{type:'button',textContent:'▶ 原本的聲音',onclick:play(false)}),b2=el('button',{type:'button',className:'primary',textContent:'▶ BOSS 嗓音',onclick:play(true)});
    b1.dataset.uiSound='none';b2.dataset.uiSound='none';
    const label=(SOUND_INFO[name]&&SOUND_INFO[name][1])||name;
    sb.append(el('div',{className:'bv-sample'},el('div',{},el('b',{},what),el('small',{},label)),b1,b2));
  };
  if(isDef){
    const keys=Object.keys(bvNames()).filter(k=>!bvOwn(k));
    if(!keys.length)sb.append(el('small',{},'每一隻都有自己的數字了，沒有 BOSS 在用共用的一組。'));
    for(const k of keys){sb.append(el('div',{className:'bv-group'},bvNames()[k]));for(const[n,w]of bvSamples()[k]||[])row(true,n,w);}   // 共用的：key 傳 true＝用共用那組播
  }else{
    const ss=bvSamples()[voiceSel]||[];
    if(!ss.length)sb.append(el('small',{},'這隻還沒列出會用嗓音播的聲音（js/sfx.js 的 BOSS_VOICE_SAMPLES）。'));
    for(const[n,w]of ss)row(voiceSel,n,w);
  }
}
function saveFiles(){fileConfig=cleanFiles(fileConfig);SFX.setFiles(fileConfig);try{localStorage.setItem(SFX.FILE_KEY,JSON.stringify(fileConfig));status('音效檔設定已自動儲存到這台瀏覽器。');}catch(_){status('儲存失敗：瀏覽器暫存空間不足。',true);}}
function assignedFile(name){return fileConfig.extras[name]||fileConfig.overrides[name]||defaultFiles[name]||null;}
function allSounds(){const names=new Set([...SFX.list().map(s=>s.name),...Object.keys(fileConfig.extras)]);names.add('footsteps');return[...names].map(name=>{const custom=fileConfig.meta[name],info=SOUND_INFO[name],file=name==='footsteps'?['環境/腳步/footsteps01.mp3','環境/腳步/footsteps02.mp3']:assignedFile(name),random=!!(file&&file.mode==='random');return{name,file,fileLabel:random?'隨機：'+soundFiles(file).join(' ／ '):soundFiles(file).join(' ＋ '),group:custom?.group||info?.[0]||'其他',label:custom?.label||info?.[1]||name,custom:!!fileConfig.extras[name]};});}
function directPreview(value,gain=1){previewAudios.forEach(audio=>{audio.pause();if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);});let files=soundFiles(value);if(value&&value.mode==='random'&&files.length)files=[files[Math.floor(Math.random()*files.length)]];previewAudios=files.map(file=>{const selected=library.get(file),url=selected?URL.createObjectURL(selected):'Sound effects/'+file,audio=new Audio(url);if(selected)audio.dataset.objectUrl=url;audio.volume=Math.min(1,.35*gain);audio.play().catch(()=>status('無法試聽：請確認音檔仍在素材資料夾中。',true));audio.addEventListener('ended',()=>{if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);},{once:true});return audio;});}
function preview(sound){if(!SFX.enabled)SFX.enabled=true;const gain=SFX.gainOf(sound.name);if(sound.name==='footsteps'){directPreview('環境/腳步/footsteps01.mp3',.5*gain);setTimeout(()=>previewAudios.forEach(a=>a.pause()),1600);return;}if(soundFiles(sound.file).some(file=>library.has(file)))directPreview(sound.file,gain);else SFX.play(sound.name,1,'editor-preview-'+sound.name);}
// ---- 剪輯（✂）：跟劇情編輯器（改）的「✂ 播放秒數」同一套波形視窗（js/sound-trim.js）----
// 只播音效的某一段、調整播放速度（變快變慢但音高不變）、調整音量（就是這一列的音量 %）。
// 試聽直接用遊戲的 SFX.play 播，所以聽到的就是遊戲裡的效果。
const trimText=name=>{const c=clips[name];if(!c)return'✂ 剪輯';const sec=SoundTrim.secText,cut=c.from||c.to?sec(c.from||0)+'～'+(c.to?sec(c.to):'尾'):'',sp=c.speed&&c.speed!==1?'×'+c.speed:'';return'✂ '+[cut,sp].filter(Boolean).join(' ');};   // 列上的按鈕：✂ 0.15～0.45 ×1.5
const canTrim=s=>!!s.file&&s.name!=='footsteps'&&s.group!=='音樂';   // 音樂、腳步聲不是用 SFX.play 播的；合成音效沒有音檔
let trimFor=null,trim=null,trimTest=null;   // trimFor＝正在剪的音效；trim＝{ buf, from, to（毫秒）, drag }；trimTest＝試聽中 { key, t0, from, to, speed }
const $t=id=>document.getElementById(id);
let trimCtx=null;const trimBufs={};
function trimLoad(file){   // 讀音檔畫波形：有選素材資料夾的用那個檔，沒有就跟遊戲一樣從 Sound effects 讀
  if(trimBufs[file])return trimBufs[file];
  if(!trimCtx)trimCtx=new(window.AudioContext||window.webkitAudioContext)();
  const local=library.get(file),data=local?local.arrayBuffer():fetch('Sound effects/'+file.split('/').map(encodeURIComponent).join('/')).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();});
  return trimBufs[file]=data.then(b=>trimCtx.decodeAudioData(b)).catch(()=>{delete trimBufs[file];return null;});
}
const trimSpeed=()=>Math.min(4,Math.max(.25,Number($t('trimSpeed').value)||1));
const trimTotal=()=>SoundTrim.totalOf(trim?.buf);
function trimInputs(){const sec=SoundTrim.secText,sp=trimSpeed();$t('trimFrom').value=Math.round(trim.from);$t('trimTo').value=Math.round(trim.to);$t('trimLen').textContent='長度 '+sec((trim.to-trim.from)/sp)+' 秒'+(sp!==1?'（原本 '+sec(trim.to-trim.from)+' 秒）':'');}
function drawTrim(){
  let pos=null;
  if(trimTest&&trim?.buf){   // 試聽中：照經過的時間算播到哪（白線）
    pos=trimTest.from+(performance.now()-trimTest.t0)*trimTest.speed;
    if(pos>=trimTest.to)trimTest=null;else requestAnimationFrame(drawTrim);
  }
  SoundTrim.draw($t('trimWave'),trim?.buf,trim?.from||0,trim?.to||0,trimTest?pos:null);
}
function stopTrimTest(){if(trimTest){SFX.fadeOut(trimTest.key,.03);trimTest=null;}}
async function openTrim(s){
  stopTrimTest();trimFor=s;const file=soundFiles(s.file)[0],c=clips[s.name]||{},layers=soundFiles(s.file).length;
  $t('trimTitle').textContent='剪輯：'+s.label+'（'+s.name+'）';
  $t('trimFile').textContent='🎵 '+file+'（讀取中…）';
  $t('trimSpeed').value=c.speed||1;$t('trimVol').value=Math.round((gains[s.name]??1)*100);
  $t('trimLayers').hidden=layers<2;$t('trimLayers').textContent=s.file&&s.file.mode==='random'?'這個音效會隨機挑一個音檔播；波形顯示第一個，剪的段落和速度每個音檔都一樣套用。':'這個音效有 '+layers+' 個音檔一起播；波形顯示第一個，剪的段落和速度每一層都一樣套用。';
  trim={buf:null,from:c.from||0,to:c.to||0,drag:null};
  $t('trimDlg').showModal();drawTrim();
  const buf=await trimLoad(file);if(trimFor!==s)return;
  if(!buf){$t('trimFile').textContent='⚠ 讀不到音檔：'+file;return;}
  trim.buf=buf;const total=trimTotal();
  if(!trim.to||trim.to>total)trim.to=total;trim.from=Math.min(trim.from,trim.to);
  $t('trimFile').textContent='🎵 '+file+'（全長 '+SoundTrim.secText(total)+' 秒）';
  trimInputs();drawTrim();
}
// 把對話框裡還沒按「確定」的設定整理成存檔的樣子（選整段＝不剪）
function trimDraft(){const from=Math.round(trim.from),to=Math.round(trim.to),c={};if(!(from<=0&&to>=trimTotal()-1)){if(from)c.from=from;c.to=to;}if(trimSpeed()!==1)c.speed=trimSpeed();return c;}
SoundTrim.bind($t('trimWave'),()=>trim,()=>{trimInputs();drawTrim();});
$t('trimFrom').onchange=()=>{trim.from=Math.min(trim.to,Math.max(0,Number($t('trimFrom').value)||0));trimInputs();drawTrim();};
$t('trimTo').onchange=()=>{trim.to=Math.min(trimTotal(),Math.max(trim.from,Number($t('trimTo').value)||0));trimInputs();drawTrim();};
$t('trimSpeed').onchange=()=>{$t('trimSpeed').value=trimSpeed();trimInputs();};
$t('trimVol').onchange=()=>{$t('trimVol').value=Math.max(0,Math.min(MAX_GAIN*100,Math.round(Number($t('trimVol').value)||0)));};
$t('trimAll').onclick=()=>{if(!trim?.buf)return;trim.from=0;trim.to=trimTotal();trimInputs();drawTrim();};
$t('trimPlay').onclick=()=>{   // 試聽：暫時換上對話框裡的設定，用遊戲的 SFX.play 播一次，再換回去
  if(!trim?.buf||!trimFor)return;const again=!!trimTest;stopTrimTest();if(again)return;   // 再按一次＝停
  if(!SFX.enabled)SFX.enabled=true;
  const name=trimFor.name,key='editor-trim-'+name,c=trimDraft(),oldClips=clips,oldGains=gains;
  SFX.setClips({...clips,[name]:c});SFX.setGains({...gains,[name]:Number($t('trimVol').value)/100});
  SFX.play(name,1,key);
  SFX.setClips(oldClips);SFX.setGains(oldGains);
  trimTest={key,t0:performance.now(),from:trim.from,to:trim.to,speed:trimSpeed()};drawTrim();
};
$t('trimDlg').addEventListener('close',()=>{stopTrimTest();trimFor=null;});
$t('trimCancel').onclick=()=>$t('trimDlg').close();
$t('trimClear').onclick=()=>{const s=trimFor;if(!s)return;delete clips[s.name];saveClips();$t('trimDlg').close();render();status('已清除「'+s.label+'」的剪輯，恢復整段、原速播放。');};
$t('trimOk').onclick=()=>{
  const s=trimFor;if(!s||!trim?.buf){$t('trimDlg').close();return;}
  const c=trimDraft();if(Object.keys(c).length)clips[s.name]=c;else delete clips[s.name];
  gains[s.name]=Number($t('trimVol').value)/100;
  saveClips();saveGains();$t('trimDlg').close();render();status('已儲存「'+s.label+'」的剪輯和音量（暫存在這台瀏覽器，記得存到專案）。');
};
const groupsEl=document.getElementById('groups');
function render(){const term=document.getElementById('search').value.trim().toLowerCase(),sounds=allSounds().filter(s=>!term||(s.label+' '+s.name+' '+(s.file||'')).toLowerCase().includes(term));groupsEl.replaceChildren();for(const group of GROUP_ORDER){const items=sounds.filter(s=>s.group===group);if(!items.length)continue;const panel=document.createElement('section');panel.className='panel';const h=document.createElement('h2');h.textContent=group;panel.append(h);items.forEach(s=>panel.append(soundRow(s)));groupsEl.append(panel);}if(!groupsEl.children.length)groupsEl.textContent='沒有符合的音效';}
function soundRow(s){const row=document.createElement('div');row.className='row';const name=document.createElement('div');name.className='name';const b=document.createElement('b');b.textContent=s.label;if(s.custom){const tag=document.createElement('span');tag.className='custom-tag';tag.textContent='自訂';b.append(tag);}const sm=document.createElement('small');sm.textContent=(s.fileLabel||'程式合成')+'・'+s.name;name.append(b,sm);
const picker=document.createElement('div');picker.className='file-pick';const select=document.createElement('select');select.setAttribute('aria-label',s.label+' 主要音效檔');const current=soundFiles(s.file),choices=new Set([...current,...library.keys()].filter(Boolean));if(!choices.size)choices.add('程式合成');choices.forEach((file,index)=>{const o=document.createElement('option');o.value=file;o.textContent=file;o.selected=index===0;select.append(o);});const choose=document.createElement('button');choose.type='button';choose.textContent='選檔';choose.title='以另一個音效檔取代目前設定';const layer=document.createElement('button');layer.type='button';layer.textContent='＋疊加';layer.title='增加一個會同時播放的音效檔';const input=document.createElement('input'),layerInput=document.createElement('input');input.type=layerInput.type='file';input.accept=layerInput.accept='audio/*';input.hidden=layerInput.hidden=true;select.addEventListener('change',()=>setSoundFile(s,select.value));choose.addEventListener('click',()=>input.click());layer.addEventListener('click',()=>layerInput.click());input.addEventListener('change',()=>{const file=input.files[0];if(!file)return;const path=libraryPath(file);library.set(path,file);setSoundFile(s,path);});layerInput.addEventListener('change',()=>{const file=layerInput.files[0];if(!file)return;const path=libraryPath(file);library.set(path,file);addSoundLayer(s,path);});picker.append(select,choose,layer,input,layerInput);
const range=document.createElement('input');range.type='range';range.min=0;range.max=MAX_GAIN*100;range.step=5;range.setAttribute('aria-label',s.label+' 音量');const pct=document.createElement('label');pct.className='pct';const num=document.createElement('input');num.type='number';num.min=0;num.max=MAX_GAIN*100;num.step=5;pct.append(num,'%');const play=document.createElement('button');play.className='play';play.type='button';play.textContent='▶ 試聽';const cut=document.createElement('button');cut.className='cut';cut.type='button';cut.dataset.uiSound='none';cut.textContent=trimText(s.name);const cuttable=canTrim(s);cut.disabled=!cuttable;cut.title=cuttable?'剪輯：只播音效的某一段、調整播放速度（跳出波形，拖曳選出開始和結束）':(s.group==='音樂'||s.name==='footsteps'?'音樂、走路腳步聲不是用一般音效的方式播，不能剪輯':'程式合成的音效沒有音檔，不能剪輯');cut.addEventListener('click',()=>openTrim(s));const reset=document.createElement('button');reset.className='reset';reset.type='button';reset.textContent=s.custom?'刪除':'↺';reset.title=s.custom?'刪除這個自訂音效':'恢復 100% 與原始音檔';play.dataset.uiSound=reset.dataset.uiSound='none';const show=()=>{const v=Math.round((gains[s.name]??1)*100);range.value=v;num.value=v;row.classList.toggle('changed',v!==100||!!clips[s.name]||(!s.custom&&fileConfig.overrides[s.name]));};const set=v=>{gains[s.name]=Math.max(0,Math.min(MAX_GAIN*100,Number(v)||0))/100;saveGains();show();};range.addEventListener('input',()=>set(range.value));range.addEventListener('change',()=>preview({...s,file:assignedFile(s.name)}));num.addEventListener('change',()=>{set(num.value);preview({...s,file:assignedFile(s.name)});});play.addEventListener('click',()=>preview({...s,file:assignedFile(s.name)}));reset.addEventListener('click',()=>{if(s.custom){if(!confirm(`刪除自訂音效「${s.label}」？`))return;delete fileConfig.extras[s.name];delete fileConfig.meta[s.name];delete gains[s.name];delete clips[s.name];saveFiles();saveGains();saveClips();render();}else{delete fileConfig.overrides[s.name];delete gains[s.name];delete clips[s.name];saveFiles();saveGains();saveClips();render();}});show();row.append(name,picker,range,pct,play,cut,reset);return row;}
function setSoundFile(sound,file){if(!file||file==='程式合成')return;if(sound.custom)fileConfig.extras[sound.name]=file;else if(file===defaultFiles[sound.name])delete fileConfig.overrides[sound.name];else fileConfig.overrides[sound.name]=file;saveFiles();render();preview({...sound,file});}
function addSoundLayer(sound,file){if(!file)return;const next=[...new Set([...soundFiles(assignedFile(sound.name)),file])];if(sound.custom)fileConfig.extras[sound.name]=next;else fileConfig.overrides[sound.name]=next;saveFiles();render();preview({...sound,file:next});}
function download(name,content){const url=URL.createObjectURL(new Blob([content],{type:'text/javascript'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function settingsExport(){const sorted=Object.fromEntries(Object.entries(cleanGains(gains)).sort(([a],[b])=>a.localeCompare(b))),settings={gains:sorted,files:cleanFiles(fileConfig),clips:Object.fromEntries(Object.entries(cleanClips(clips)).sort(([a],[b])=>a.localeCompare(b))),bossVoice:cleanBossVoice(bossVoice)};const mn=cleanMusicNames(musicNames);if(Object.keys(mn).length)settings.musicNames=Object.fromEntries(Object.entries(mn).sort(([a],[b])=>a.localeCompare(b)));return'/* 音效設定（由音效編輯器匯出）。音檔可放在 Sound effects 的分類子資料夾。 */\nconst SOUND_SETTINGS = '+JSON.stringify(settings,null,2)+';\n';}
document.getElementById('search').addEventListener('input',render);
document.getElementById('loadLibrary').addEventListener('click',()=>document.getElementById('libraryFolder').click());
document.getElementById('libraryFolder').addEventListener('change',e=>{library.clear();[...e.target.files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name)).forEach(f=>library.set(libraryPath(f),f));document.getElementById('libraryStatus').textContent=`已載入 ${library.size} 個音效檔（包含分類子資料夾），可在每一列的選單中直接改選。`;render();status('音效素材清單已載入。');});
document.getElementById('addSound').addEventListener('click',()=>{const id=document.getElementById('newSoundId').value.trim(),label=document.getElementById('newSoundLabel').value.trim(),group=document.getElementById('newSoundGroup').value,file=document.getElementById('newSoundFile').files[0];if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)){status('程式名稱請用英文字母開頭，只能包含英數字、- 或 _。',true);return;}if(!label||!file){status('請填顯示名稱並選擇音效檔。',true);return;}if(defaultFiles[id]||fileConfig.extras[id]){status('這個程式名稱已經存在。',true);return;}library.set(file.name,file);fileConfig.extras[id]=file.name;fileConfig.meta[id]={label,group};saveFiles();document.getElementById('newSoundId').value='';document.getElementById('newSoundLabel').value='';document.getElementById('newSoundFile').value='';render();status(`已加入「${label}」。記得把 ${file.name} 放入 Sound effects 資料夾。`);});
document.getElementById('exportSettings').addEventListener('click',()=>{const c=settingsExport();document.getElementById('exportOut').value=c;download('sound-settings.js',c);status('已下載 sound-settings.js；請放進 data，並把使用到的音檔放進 Sound effects。');});
document.getElementById('previewGame').addEventListener('click',()=>{saveGains();saveFiles();saveClips();saveBossVoice();window.open('塔防原型.html?previewSounds=1','sound_preview');status('已開啟使用暫存設定的遊戲預覽。');});
document.getElementById('resetAll').addEventListener('click',()=>{if(!confirm('把所有音量恢復成 100%，並清除替換、自訂音效和剪輯？'))return;gains={};fileConfig={overrides:{},extras:{},meta:{}};clips={};saveGains();saveFiles();saveClips();render();});
document.getElementById('reloadFile').addEventListener('click',()=>{if(!confirm('丟棄瀏覽器裡尚未匯出的設定，重新載入 data/sound-settings.js？'))return;localStorage.removeItem(SFX.GAIN_KEY);localStorage.removeItem(SFX.FILE_KEY);localStorage.removeItem(SFX.CLIP_KEY);localStorage.removeItem(SFX.BOSS_VOICE_KEY);localStorage.removeItem(MUSIC_NAME_KEY);musicNames=cleanMusicNames(FILE_MUSIC_NAMES);renderMusicNames();gains=cleanGains(FILE_GAINS);fileConfig=cleanFiles(FILE_SOUNDS);clips=cleanClips(FILE_CLIPS);bossVoice=cleanBossVoice(FILE_BOSS_VOICE);SFX.setGains(gains);SFX.setFiles(fileConfig);SFX.setClips(clips);SFX.setBossVoice(bossVoice);render();renderBossVoice();status('已從 sound-settings.js 重新載入。');});
SFX.setGains(gains);SFX.setFiles(fileConfig);SFX.setClips(clips);SFX.setBossVoice(bossVoice);render();renderBossVoice();
loadMusicTracks();
// 索引好之後：已經設定好、但只有檔名的音效自動補上資料夾
if(location.protocol.startsWith('http'))indexSoundFolder().then(()=>indexMusicFolder()).then(()=>{const before=JSON.stringify(fileConfig);fileConfig=cleanFiles(fileConfig);if(JSON.stringify(fileConfig)!==before){saveFiles();render();status('有音效只寫了檔名、沒有資料夾，已自動補上完整路徑（例如 獎勵/成就.mp3）。記得存檔／匯出。');}}).catch(()=>{});
