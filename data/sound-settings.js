/* 音效設定（由音效編輯器匯出）。音檔可放在 Sound effects 的分類子資料夾。 */
const SOUND_SETTINGS = {
  "gains": {
    "achievement": 1.35,
    "aidStart": 1.7,
    "bananaHeal": 1.4,
    "baseMusic": 0.5,
    "battleMusic": 2,
    "berserk": 1.2,
    "bigBoom": 1.2,
    "birdDeath": 1.35,
    "birdHurt": 0.35,
    "birdRun": 2.1,
    "birdWalk": 1.95,
    "blip": 1.5,
    "bossElite": 0.8,
    "boxLand": 1.5,
    "chainUnlock": 1.45,
    "clawBump": 0.7,
    "clawCoin": 0.7,
    "clawDrop": 0.5,
    "clawGrab": 0.7,
    "clawLift": 0.7,
    "clawMiss": 0.7,
    "clawMotor": 0.7,
    "clawMusic": 0.7,
    "clawPity": 0.7,
    "clawSlip": 0.7,
    "clawTick": 0.7,
    "clawWin": 0.7,
    "clownfishHop1": 1.5,
    "clownfishHop2": 1.45,
    "clownfishHurt": 1.5,
    "dryFire": 1.35,
    "dynamoStart": 2,
    "eggSquish": 1.3,
    "elevator": 1.85,
    "eliteStep": 2.45,
    "favorUp": 1.3,
    "fishDeath": 1.1,
    "fishHurt": 1.15,
    "fishSpray": 1.35,
    "fishStep": 1.3,
    "footsteps": 2.6,
    "gachaDrop": 1.45,
    "glassBreak3": 2.15,
    "glassBreak4": 1.85,
    "gourdDeath": 2,
    "gourdDrag": 2,
    "gourdLandCry": 1.4,
    "gourdLaugh": 1.8,
    "hit": 3,
    "hitFlare": 1.2,
    "hitFlash": 1.15,
    "hitHeal": 1.1,
    "hitKnock": 1.3,
    "hitPaint": 1.35,
    "hitPistol": 1.4,
    "hitShock": 1.2,
    "hitSniper": 1.75,
    "hitSplit": 1.3,
    "hitSticky": 2.25,
    "hitTranq": 2.1,
    "ironGateSlide": 2.8,
    "itemPickup": 1.65,
    "itemReveal": 1.2,
    "kill": 1.85,
    "lifeformAttack": 1.55,
    "lifeformWalk": 1.45,
    "lockedDoor": 2.5,
    "loofahLeaves": 2.6,
    "midBoom": 1.2,
    "milkfishChew": 1.35,
    "milkfishDeath": 1.5,
    "milkfishGulp": 1.5,
    "milkfishSpit": 1.75,
    "mineBeep": 1.3,
    "mouseDeath": 2.3,
    "mouseHurt": 1.9,
    "mouseOut": 1.25,
    "mrtGate": 1.4,
    "mrtUnlock": 1.85,
    "oreMine": 1.45,
    "pearlDeath": 1.15,
    "pearlHit": 1.7,
    "pearlHurt": 1.85,
    "pearlShot": 1.45,
    "poolDrownMate": 0.6,
    "poolDrownSelf": 0.55,
    "powerOn": 1.4,
    "rangedShot": 1.75,
    "reload": 0.8,
    "shopBell": 0.6,
    "shopEnter": 0.85,
    "shotFlare": 2.2,
    "shotFlash": 1.35,
    "shotHeal": 1.15,
    "shotIncendiary": 1.35,
    "shotKnock": 1.15,
    "shotShock": 1.3,
    "shotSniper": 1.55,
    "shotSplit": 1.4,
    "shotSticky": 1.5,
    "shotTranq": 1.15,
    "smallBoom": 1.15,
    "stairsDown": 2.4,
    "stairsUp": 1.95,
    "storyDoor": 2.5,
    "vendingCheckout": 1.8,
    "vendingOpen": 3,
    "vineLand": 2.15,
    "vineLift": 1.3,
    "WalkOnWater": 0.3,
    "wearGear": 2.1
  },
  "files": {
    "overrides": {
      "knock2": "戰鬥/命中/hit.mp3",
      "pearlShot": "怪物/珍珠小童/珍珠小童攻擊.mp3",
      "lifeformAttack": "怪物/生命體/生命體攻擊.mp3",
      "fishDouse": "怪物/魚頭君/火被澆熄.mp3",
      "itemPickup": "pop.mp3",
      "achievement": "獎勵/成就.mp3",
      "mrtUnlock": [
        "環境/門與機關/開鎖03.mp3",
        "設施/打磨.mp3"
      ],
      "chainUnlock": "環境/門與機關/開鎖03.mp3",
      "lockedDoor": "環境/門與機關/開鎖02.mp3",
      "storyDoor": "環境/門與機關/鐵門滑動.mp3",
      "mrtGate": "環境/門與機關/剪票口.mp3",
      "favorUp": "獎勵/升級.mp3",
      "milkfishChew": "怪物/虱目魚小子/虱目魚小子吃人2.mp3",
      "milkfishGulp": "怪物/虱目魚小子/虱目魚小子吃人2.mp3",
      "hitTranq": "戰鬥/命中/麻醉槍擊中.mp3",
      "shotIncendiary": "戰鬥/槍械/射擊燃燒彈.mp3",
      "shotSplit": "戰鬥/槍械/射擊燃燒彈.mp3",
      "shotShock": "戰鬥/槍械/射擊雷電彈.mp3",
      "shotHeal": "戰鬥/槍械/射擊.mp3",
      "shotFlare": "戰鬥/槍械/射擊照明彈.mp3",
      "gourdDrag": "怪物/葫蘆猴/葫蘆猴走路02.mp3",
      "gourdSlam": [
        "怪物/葫蘆猴/葫蘆猴落地02.mp3",
        "環境/破壞/挖礦.mp3"
      ],
      "baseMusic": "../music/基地音樂/cute-and-lovely-smiles-sunny_師版.mp3",
      "bossElite": "../music/0-top-battle-game-bgm.mp3",
      "boxLand": "pop.mp3",
      "bossCore": [
        "戰鬥/異質核心甦醒.mp3",
        "戰鬥/異質核心甦醒02.mp3"
      ],
      "vineLift": "環境/往上拉.mp3",
      "vineLand": "戰鬥/命中/hit.mp3",
      "vineGrab": "環境/藤蔓抓住.mp3",
      "hitSniper": "戰鬥/命中/hit.mp3"
    },
    "extras": {
      "TryingToOpenDoor": "打不開門_未剪輯.mp3",
      "WalkOnWater": "走在水中.mp3",
      "StepEcho": "腳步回音.mp3",
      "Jumpscare": "Jumpscare - Sound Effect_320k.mp3",
      "FootstepEcho": "腳步回音.mp3",
      "HorrorDark": "../music/戰鬥地圖音樂/dkfilms-horror-dark-silence-ambience-383321.mp3"
    },
    "meta": {
      "TryingToOpenDoor": {
        "label": "TryingToOpenDoor",
        "group": "場景與物件"
      },
      "WalkOnWater": {
        "label": "走在水中",
        "group": "其他"
      },
      "StepEcho": {
        "label": "腳步回音",
        "group": "其他"
      },
      "Jumpscare": {
        "label": "Jumpscare",
        "group": "其他"
      },
      "FootstepEcho": {
        "label": "腳步回音（池核走路）",
        "group": "溫特"
      },
      "HorrorDark": {
        "label": "HorrorDark",
        "group": "場景與物件"
      }
    }
  },
  "clips": {
    "Jumpscare": {
      "from": 2763,
      "to": 3361
    },
    "trackJump": {
      "from": 1330,
      "to": 1700
    },
    "TryingToOpenDoor": {
      "from": 113,
      "to": 732
    }
  },
  "bossVoice": {
    "pitch": 0.75,
    "gain": 1.6,
    "delay": 0.22,
    "feedback": 0.5,
    "wet": 0.15,
    "each": {
      "FINAL_BOSS": {
        "pitch": 1,
        "gain": 1,
        "delay": 0.25,
        "feedback": 0.45,
        "wet": 0.55
      },
      "ELITE_BIRD": {
        "pitch": 0.75,
        "gain": 1.8,
        "delay": 0.22,
        "feedback": 0.5,
        "wet": 0.15
      },
      "BANANA_EMPEROR": {
        "pitch": 0.75,
        "gain": 1.9,
        "delay": 0.23,
        "feedback": 0.55,
        "wet": 0.3
      },
      "LOOFAH_QUEEN": {
        "pitch": 0.75,
        "gain": 2.4,
        "delay": 0.25,
        "feedback": 0.55,
        "wet": 0.3
      },
      "PEARL_ELDER": {
        "pitch": 0.75,
        "gain": 1.8,
        "delay": 0.22,
        "feedback": 0.5,
        "wet": 0.15
      },
      "RAT_KING": {
        "pitch": 0.84,
        "gain": 1.9,
        "delay": 0.2,
        "feedback": 0.5,
        "wet": 0.3
      },
      "FISH_KING": {
        "pitch": 0.75,
        "gain": 1.6,
        "delay": 0.22,
        "feedback": 0.35,
        "wet": 0.15
      },
      "MILKFISH_KING": {
        "pitch": 0.71,
        "gain": 2.2,
        "delay": 0.22,
        "feedback": 0.5,
        "wet": 0.15
      }
    }
  },
  "musicNames": {
    "calm-piano.mp3": "應變中心（下班）",
    "cute-and-lovely-smiles-sunny_師版.mp3": "應變中心（上班）",
    "fluffy -cute piano.mp3": "毛茸茸",
    "gentle-peaceful-gentle.mp3": "和平日常",
    "harumachimusic-a-mysterious-little-box-ancient-like-folk-music-233859.mp3": "月之湖",
    "monument_music-gentle-fields-194622.mp3": "靜謐的原野",
    "relaxing-piano-music.mp3": "舊鋼琴",
    "snowfall-music-box.mp3": "雪花音樂盒",
    "soft-piano.mp3": "新的一天",
    "soft-piano02.mp3": "暖冬",
    "spring-day.mp3": "春日",
    "sunset-piano-music.mp3": "日落",
    "wiggle-until-you-giggle.mp3": "扭扭笑"
  }
};
