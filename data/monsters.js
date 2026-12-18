/* 怪物種類資料：由怪物編輯器匯出。地圖只記錄種類 ID 與權重。 */
const MONSTERS_DEFAULT = [
  {
    "id": "slime",
    "name": "史萊姆",
    "sprite": "images/monster/Monster_Slime.png",
    "hp": 98,
    "speed": 50,
    "playerDamage": 12,
    "sentryDamage": 14,
    "buildingDamage": 60,
    "reward": 8,
    "crystals": 3,
    "width": 42,
    "height": 33
  },
  {
    "id": "bird_head",
    "name": "鳥頭人",
    "sprite": "images/monster/bird-head/bird-head-front.png",
    "hp": 150,
    "speed": 40,
    "playerDamage": 12,
    "sentryDamage": 18,
    "buildingDamage": 80,
    "reward": 50,
    "crystals": 5,
    "width": 60,
    "height": 80,
    "frames": {
      "front": "images/monster/bird-head/bird-head-front.png",
      "walkFront": [
        "images/monster/bird-head/bird-head-front-walk-01.png",
        "images/monster/bird-head/bird-head-front.png",
        "images/monster/bird-head/bird-head-front-walk-02.png",
        "images/monster/bird-head/bird-head-front.png"
      ],
      "back": "images/monster/bird-head/bird-head-back.png",
      "walkBack": [
        "images/monster/bird-head/bird-head-back-walk-01.png",
        "images/monster/bird-head/bird-head-back.png",
        "images/monster/bird-head/bird-head-back-walk-02.png",
        "images/monster/bird-head/bird-head-back.png"
      ],
      "backFacing": "right",
      "idle": [
        "images/monster/bird-head/bird-head-side-01.png",
        "images/monster/bird-head/bird-head-side-02.png",
        "images/monster/bird-head/bird-head-side-03.png",
        "images/monster/bird-head/bird-head-side-04.png"
      ],
      "idleFacing": "left",
      "idleFps": 4,
      "eyes": [
        [
          14.5,
          12.5
        ],
        [
          45.5,
          12.5
        ]
      ],
      "idleEyes": [
        [
          37,
          14
        ]
      ]
    },
    "behavior": "charger",
    "charger": {
      "noticeRange": 6,
      "loseRange": 12,
      "idleMin": 2.5,
      "idleMax": 5,
      "wanderChance": 0.4,
      "wanderRadius": 3,
      "wanderSpeedMul": 0.45,
      "noticeTime": 0.45,
      "chargeRange": 7,
      "chargeSpeed": 250,
      "chargeOvershoot": 1.2,
      "huntSpeedMul": 1.5,
      "recoverHit": 0.9,
      "recoverMiss": 0.5,
      "recoverWall": 1.2,
      "knockback": 30
    },
    "hitSound": "birdHurt",
    "deathSound": "birdDeath"
  },
  {
    "id": "pearl_kid",
    "name": "珍珠小童",
    "sprite": "images/monster/pearl-kid/pearl-kid.png",
    "hp": 80,
    "speed": 28,
    "playerDamage": 20,
    "sentryDamage": 10,
    "buildingDamage": 20,
    "reward": 80,
    "crystals": 4,
    "width": 80,
    "height": 74,
    "behavior": "shooter",
    "shooter": {
      "noticeRange": 7,
      "loseRange": 12,
      "shootRange": 5,
      "keepDistance": 2.5,
      "retreatSpeedMul": 0.8,
      "hover": 16,
      "windup": 0.5,
      "cooldown": 2.4,
      "angryCooldownMul": 0.75,
      "pearlSpeed": 240,
      "pearlCount": 1,
      "pearlSpread": 14,
      "wanderRadius": 2.5,
      "wanderSpeedMul": 0.7,
      "idleMin": 1.5,
      "idleMax": 3.5
    },
    "art": {
      "normal": "images/monster/pearl-kid/pearl-kid.png",
      "half": "images/monster/pearl-kid/pearl-kid-half-closed.png",
      "closed": "images/monster/pearl-kid/pearl-kid-eyes-closed.png",
      "shell": "images/monster/pearl-kid/pearl-kid-closed-green.png",
      "angry": "images/monster/pearl-kid/pearl-kid-angry.png",
      "angryHalf": "images/monster/pearl-kid/pearl-kid-angry-half-closed.png",
      "pearl": "images/monster/pearl-kid/pearl.png"
    },
    "hitSound": "pearlHurt",
    "deathSound": "pearlDeath",
    "element": "water"
  },
  {
    "id": "lifeform",
    "name": "生命體",
    "sprite": "images/monster/Lifeform/Monster_Lifeform01.png",
    "hp": 200,
    "speed": 24,
    "playerDamage": 18,
    "sentryDamage": 20,
    "buildingDamage": 50,
    "reward": 60,
    "crystals": 6,
    "width": 111,
    "height": 160,
    "frames": {
      "front": "images/monster/Lifeform/Monster_Lifeform01.png",
      "walkFront": [
        "images/monster/Lifeform/Monster_Lifeform01.png",
        "images/monster/Lifeform/Monster_Lifeform02.png",
        "images/monster/Lifeform/Monster_Lifeform03.png",
        "images/monster/Lifeform/Monster_Lifeform04.png",
        "images/monster/Lifeform/Monster_Lifeform05.png",
        "images/monster/Lifeform/Monster_Lifeform06.png",
        "images/monster/Lifeform/Monster_Lifeform07.png",
        "images/monster/Lifeform/Monster_Lifeform08.png",
        "images/monster/Lifeform/Monster_Lifeform09.png"
      ],
      "walkFacing": "left",
      "attack": [
        "images/monster/Lifeform/Monster_Lifeform_attack01.png",
        "images/monster/Lifeform/Monster_Lifeform_attack02.png",
        "images/monster/Lifeform/Monster_Lifeform_attack03.png",
        "images/monster/Lifeform/Monster_Lifeform_attack04.png"
      ],
      "attackFacing": "left",
      "attackRig": {
        "body": "images/monster/Lifeform/Monster_Lifeform_body.png",
        "arm": "images/monster/Lifeform/Monster_Lifeform_arm.png",
        "pivot": [
          35.5,
          25
        ],
        "rest": 101.6,
        "angles": [
          208,
          258,
          150
        ],
        "facing": "left"
      }
    },
    "undying": true,
    "noHitSquash": true,
    "stagger": 0,
    "noStun": true,
    "sweep": {
      "range": 1.5,
      "arc": 140
    },
    "knockMul": 0.4
  },
  {
    "id": "hangi_bao",
    "name": "夯吉寶",
    "sprite": "images/monster/Hangi-Bao/hangi-bao.png",
    "hp": 45,
    "speed": 48,
    "playerDamage": 6,
    "sentryDamage": 8,
    "buildingDamage": 15,
    "reward": 20,
    "crystals": 2,
    "width": 80,
    "height": 80,
    "frames": {
      "front": "images/monster/Hangi-Bao/hangi-bao.png",
      "walkFront": [
        "images/monster/Hangi-Bao/hangi-bao-walk-01.png",
        "images/monster/Hangi-Bao/hangi-bao-walk-02.png"
      ],
      "blink": [
        "images/monster/Hangi-Bao/hangi-bao-blink-01.png",
        "images/monster/Hangi-Bao/hangi-bao-blink-02.png"
      ]
    },
    "behavior": "boomerang",
    "boomerang": {
      "noticeRange": 7,
      "loseRange": 12,
      "throwRange": 4.5,
      "keepDistance": 2,
      "retreatSpeedMul": 0.8,
      "windup": 0.35,
      "cooldown": 1.6,
      "capSpeed": 260,
      "returnSpeedMul": 1.15,
      "wanderRadius": 2.5,
      "wanderSpeedMul": 0.6,
      "idleMin": 1,
      "idleMax": 3
    },
    "art": {
      "cap": "images/monster/Hangi-Bao/shunshun-cap-small.png"
    },
    "hitSound": "hangiHurt",
    "deathSound": "hangiDeath"
  },
  {
    "id": "fish_head",
    "name": "魚頭君",
    "sprite": "images/monster/fish-head/fish-head-front.png",
    "hp": 110,
    "speed": 70,
    "playerDamage": 5,
    "sentryDamage": 6,
    "buildingDamage": 20,
    "reward": 45,
    "crystals": 4,
    "width": 80,
    "height": 80,
    "frames": {
      "front": "images/monster/fish-head/fish-head-front.png",
      "walkFront": [
        "images/monster/fish-head/fish-head-front-walk-01.png",
        "images/monster/fish-head/fish-head-front-walk-02.png"
      ],
      "walkFacing": "left",
      "back": "images/monster/fish-head/fish-head-back.png",
      "walkBack": [
        "images/monster/fish-head/fish-head-back-walk-01.png",
        "images/monster/fish-head/fish-head-back-walk-02.png"
      ],
      "backFacing": "right"
    },
    "behavior": "fishhead",
    "hitSound": "fishHurt",
    "deathSound": "fishDeath",
    "element": "water"
  },
  {
    "id": "loofah_lady",
    "name": "絲瓜小姐",
    "sprite": "images/monster/loofah-lady/loofah-lady.png",
    "hp": 140,
    "speed": 40,
    "playerDamage": 6,
    "sentryDamage": 8,
    "buildingDamage": 20,
    "reward": 55,
    "crystals": 5,
    "width": 80,
    "height": 107,
    "frames": {
      "front": "images/monster/loofah-lady/loofah-lady.png",
      "walkFront": [
        "images/monster/loofah-lady/loofah-lady-walk-01.png",
        "images/monster/loofah-lady/loofah-lady-walk-02.png",
        "images/monster/loofah-lady/loofah-lady-walk-03.png",
        "images/monster/loofah-lady/loofah-lady-walk-02.png"
      ],
      "blink": [
        "images/monster/loofah-lady/loofah-lady-blink-01.png",
        "images/monster/loofah-lady/loofah-lady-blink-02.png"
      ]
    },
    "behavior": "vine",
    "hitSound": "loofahHurt",
    "deathSound": "loofahDeath",
    "element": "grass"
  },
  {
    "id": "milkfish_kid",
    "name": "虱目魚小子",
    "sprite": "images/monster/milkfish-kid/milkfish-kid-front.png",
    "hp": 160,
    "speed": 45,
    "playerDamage": 8,
    "sentryDamage": 10,
    "buildingDamage": 20,
    "reward": 60,
    "crystals": 5,
    "width": 110,
    "height": 132,
    "frames": {
      "front": "images/monster/milkfish-kid/milkfish-kid-front.png",
      "walkFront": [
        "images/monster/milkfish-kid/milkfish-kid-walk-01.png",
        "images/monster/milkfish-kid/milkfish-kid-walk-02.png",
        "images/monster/milkfish-kid/milkfish-kid-walk-03.png",
        "images/monster/milkfish-kid/milkfish-kid-walk-02.png"
      ]
    },
    "behavior": "milkfish",
    "hitSound": "milkfishHurt",
    "deathSound": "milkfishDeath",
    "wide": true,
    "element": "water",
    "stagger": 0.15,
    "knockMul": 0.4
  },
  {
    "id": "milkfish_kid_small",
    "name": "小虱目魚小子",
    "sprite": "images/monster/milkfish-kid-small/milkfish-kid-small-front.png",
    "hp": 60,
    "speed": 55,
    "playerDamage": 0,
    "sentryDamage": 0,
    "buildingDamage": 15,
    "reward": 25,
    "crystals": 2,
    "width": 70,
    "height": 80,
    "frames": {
      "front": "images/monster/milkfish-kid-small/milkfish-kid-small-front.png",
      "walkFront": [
        "images/monster/milkfish-kid-small/milkfish-kid-small-walk-01.png",
        "images/monster/milkfish-kid-small/milkfish-kid-small-walk-02.png",
        "images/monster/milkfish-kid-small/milkfish-kid-small-walk-03.png",
        "images/monster/milkfish-kid-small/milkfish-kid-small-walk-02.png"
      ]
    },
    "behavior": "milkfishSmall",
    "hitSound": "milkfishHurt",
    "deathSound": "milkfishDeath",
    "element": "water"
  },
  {
    "id": "milkfish_king",
    "name": "虱目魚王",
    "sprite": "images/monster/milkfish-kid/milkfish-kid-front.png",
    "hp": 5500,
    "speed": 50,
    "playerDamage": 22,
    "sentryDamage": 20,
    "buildingDamage": 60,
    "reward": 400,
    "crystals": 30,
    "width": 220,
    "height": 264,
    "frames": {
      "front": "images/monster/milkfish-kid/milkfish-kid-front.png",
      "walkFront": [
        "images/monster/milkfish-kid/milkfish-kid-walk-01.png",
        "images/monster/milkfish-kid/milkfish-kid-walk-03.png"
      ]
    },
    "behavior": "milkfishKing",
    "mfKing": {
      "noticeRange": 8,
      "leash": 40,
      "eatSense": 12,
      "chewTime": 0.5,
      "bellyMax": 10,
      "maxPrey": 2,
      "holdTime": 8,
      "mateLandDamage": 25,
      "mateStun": 2.5,
      "spitRange": 9,
      "spitWindup": 0.8,
      "spitFlight": 0.9,
      "spitCooldown": 1,
      "spitRadius": 1.2,
      "spitDamage": 30,
      "coreSpitHp": 0.4,
      "coreOutTime": 2,
      "rushSpeedMul": 2.2,
      "stepShake": 6,
      "coreAtkMul": 1.3,
      "acidPoolR": 1.1,
      "acidPoolLife": 5,
      "acidPoolDps": 8,
      "enrageHp": 0.5,
      "enrageSpitCooldown": 0.5,
      "chargeCooldown": 7,
      "chargeChain": 2,
      "chargeWindup": 0.6,
      "chargeSpeed": 320,
      "chargeDist": 10,
      "chargeDamage": 35,
      "chargeKnock": 3,
      "chaseRadius": 50,
      "jumpRange": 8,
      "jumpWindup": 0.5,
      "jumpTime": 1,
      "jumpHeight": 150,
      "jumpDamage": 35,
      "jumpSlamR": 1.8,
      "jumpKnock": 2,
      "coreHp": 2000,
      "coreShield": 0.9,
      "introRumble": 7.2,
      "introShake": 7,
      "introLeapTime": 2.4,
      "introLeapHeight": 180,
      "introLandShake": 12
    },
    "hitSound": "milkfishHurt",
    "deathSound": "milkfishDeath",
    "wide": true,
    "element": "water",
    "noHitSquash": true,
    "stagger": 0,
    "knockMul": 0
  },
  {
    "id": "burrowing_mouse",
    "name": "花蓮版權老鼠",
    "sprite": "images/monster/burrowing-mouse/mouse-open.png",
    "hp": 180,
    "speed": 65,
    "playerDamage": 14,
    "sentryDamage": 18,
    "buildingDamage": 35,
    "reward": 45,
    "crystals": 5,
    "width": 110,
    "height": 90,
    "frames": {
      "front": "images/monster/burrowing-mouse/mouse-open.png",
      "walkFront": [
        "images/monster/burrowing-mouse/mouse-open.png"
      ]
    },
    "behavior": "burrow",
    "burrow": {
      "noticeRange": 14,
      "hitRadius": 1.2,
      "tunnelSpeed": 1.75,
      "windup": 0.8,
      "handRise": 0.2,
      "handHold": 0.4,
      "cooldown": 2.6,
      "emergeTime": 0.75
    },
    "art": {
      "body": "images/monster/burrowing-mouse/mouse-open.png",
      "bodyHalf": "images/monster/burrowing-mouse/mouse-half.png",
      "bodyClosed": "images/monster/burrowing-mouse/mouse-closed.png",
      "hole": "images/monster/burrowing-mouse/hole.png",
      "crack": "images/monster/burrowing-mouse/hole-appear.png",
      "deathHole": "images/monster/burrowing-mouse/hole02.png",
      "dizzy1": "images/monster/burrowing-mouse/mouse-dizzy01.png",
      "dizzy2": "images/monster/burrowing-mouse/mouse-dizzy02.png",
      "dizzy3": "images/monster/burrowing-mouse/mouse-dizzy03.png",
      "dizzy4": "images/monster/burrowing-mouse/mouse-dizzy04.png",
      "hand": "images/monster/burrowing-mouse/left-hand.png",
      "handHole": "images/monster/burrowing-mouse/left-hole.png"
    },
    "hitSound": "mouseHurt",
    "deathSound": "mouseDeath",
    "noHitSquash": true,
    "knockMul": 0
  },
  {
    "id": "clownfish",
    "name": "比基尼小丑魚",
    "sprite": "images/monster/clownfish/clownfish-front.png",
    "hp": 120,
    "speed": 75,
    "playerDamage": 12,
    "sentryDamage": 14,
    "buildingDamage": 30,
    "reward": 26,
    "crystals": 3,
    "width": 108,
    "height": 132,
    "frames": {
      "front": "images/monster/clownfish/clownfish-front.png",
      "walkFront": [
        "images/monster/clownfish/clownfish-hop-crouch.png",
        "images/monster/clownfish/clownfish-hop-air.png"
      ],
      "idle": [
        "images/monster/clownfish/clownfish-front.png",
        "images/monster/clownfish/clownfish-front-02.png"
      ],
      "idleFacing": "left",
      "idleFps": 1.6,
      "blink": [
        "images/monster/clownfish/clownfish-blink.png"
      ]
    },
    "behavior": "clownfish",
    "hitSound": "clownfishHurt",
    "deathSound": "clownfishDeath",
    "wide": true,
    "element": "water",
    "shockResist": 0.6,
    "knockMul": 0.6
  },
  {
    "id": "clownfish_small",
    "name": "小丑魚幼體",
    "sprite": "images/monster/clownfish/clownfish-small-front.png",
    "hp": 35,
    "speed": 120,
    "playerDamage": 5,
    "sentryDamage": 6,
    "buildingDamage": 10,
    "reward": 8,
    "crystals": 1,
    "width": 50,
    "height": 64,
    "frames": {
      "front": "images/monster/clownfish/clownfish-small-front.png",
      "walkFront": [
        "images/monster/clownfish/clownfish-small-front.png",
        "images/monster/clownfish/clownfish-small-hop.png"
      ]
    },
    "behavior": "clownfish",
    "hitSound": "clownfishHurt",
    "deathSound": "clownfishSmallDeath",
    "element": "water",
    "knockMul": 1.2
  },
  {
    "id": "golden_banana_king",
    "name": "金蕉王",
    "sprite": "images/monster/golden-banana-king/golden-banana-king-front.png",
    "hp": 300,
    "speed": 40,
    "playerDamage": 0,
    "sentryDamage": 0,
    "buildingDamage": 0,
    "reward": 40,
    "crystals": 5,
    "width": 78,
    "height": 143,
    "frames": {
      "front": "images/monster/golden-banana-king/golden-banana-king-front.png",
      "walkFront": [
        "images/monster/golden-banana-king/golden-banana-king-walk-01.png",
        "images/monster/golden-banana-king/golden-banana-king-walk-02.png",
        "images/monster/golden-banana-king/golden-banana-king-walk-03.png",
        "images/monster/golden-banana-king/golden-banana-king-walk-02.png"
      ],
      "walkFacing": "left"
    },
    "behavior": "healer",
    "hitSound": "bananaHurt",
    "deathSound": "bananaDeath",
    "element": "grass"
  },
  {
    "id": "gourd_monkey",
    "name": "葫蘆猴",
    "sprite": "images/monster/gourd-monkey/gourd-monkey-front.png",
    "hp": 700,
    "speed": 36,
    "playerDamage": 22,
    "sentryDamage": 28,
    "buildingDamage": 80,
    "reward": 60,
    "crystals": 6,
    "width": 105,
    "height": 165,
    "frames": {
      "front": "images/monster/gourd-monkey/gourd-monkey-front.png",
      "walkFront": [
        "images/monster/gourd-monkey/gourd-monkey-sway-right.png",
        "images/monster/gourd-monkey/gourd-monkey-sway-left.png"
      ],
      "blink": [
        "images/monster/gourd-monkey/gourd-monkey-blink-01.png",
        "images/monster/gourd-monkey/gourd-monkey-blink-02.png"
      ]
    },
    "behavior": "gourd",
    "deathSound": "gourdDeath",
    "wide": true,
    "noHitSquash": true,
    "stagger": 0,
    "noStun": true,
    "knockMul": 0
  },
  {
    "id": "human_face_butterfly",
    "name": "人面蝶",
    "sprite": "images/monster/人面蝶/人面蝶 正.png",
    "hp": 250,
    "speed": 30,
    "playerDamage": 0,
    "sentryDamage": 0,
    "buildingDamage": 0,
    "reward": 55,
    "crystals": 5,
    "width": 163,
    "height": 125,
    "frames": {
      "front": "images/monster/人面蝶/人面蝶 正.png",
      "walkFront": [
        "images/monster/人面蝶/怪物 人面蝶01.png",
        "images/monster/人面蝶/怪物 人面蝶02.png"
      ]
    },
    "behavior": "moth",
    "hitSound": "mothHurt",
    "deathSound": "mothDeath",
    "noHitSquash": true,
    "knockMul": 0.5
  }
];
/* 史萊姆種類（由怪物編輯器匯出）：數值是「基本史萊姆」的倍率；chance 為生成時變成這種的機率（0～1），unlockAt 為開戰幾秒後才會出現。 */
const SLIME_SETTINGS_DEFAULT = {
  "variants": [
    {
      "id": "normal",
      "name": "史萊姆",
      "chance": 0,
      "unlockAt": 0,
      "hpMul": 1,
      "speedMul": 1,
      "dmgMul": 1,
      "rewardMul": 1,
      "scale": 1,
      "hue": 0
    },
    {
      "id": "splitter",
      "name": "分裂史萊姆",
      "chance": 0.14,
      "unlockAt": 15,
      "hpMul": 1.25,
      "speedMul": 1,
      "dmgMul": 1,
      "rewardMul": 1,
      "scale": 1,
      "hue": -75
    },
    {
      "id": "bomber",
      "name": "自爆史萊姆",
      "chance": 0.11,
      "unlockAt": 30,
      "hpMul": 0.7,
      "speedMul": 1.3,
      "dmgMul": 1,
      "rewardMul": 1,
      "scale": 1,
      "hue": 170
    },
    {
      "id": "spitter",
      "name": "吐酸史萊姆",
      "chance": 0.12,
      "unlockAt": 40,
      "hpMul": 0.9,
      "speedMul": 0.85,
      "dmgMul": 1,
      "rewardMul": 1,
      "scale": 1,
      "hue": -130
    },
    {
      "id": "giant",
      "name": "巨型史萊姆",
      "chance": 0,
      "unlockAt": 0,
      "hpMul": 4,
      "speedMul": 0.7,
      "dmgMul": 2,
      "rewardMul": 4,
      "scale": 1.65,
      "hue": 95
    },
    {
      "id": "mini",
      "name": "小史萊姆",
      "chance": 0,
      "unlockAt": 0,
      "hpMul": 0.3,
      "speedMul": 1.35,
      "dmgMul": 0.5,
      "rewardMul": 0.25,
      "scale": 0.6,
      "hue": -75
    }
  ],
  "giant": {
    "first": 45,
    "every": 75
  }
};

/* BOSS 數值（由怪物編輯器匯出）：每隻 BOSS 程式檔裡設定的數字，遊戲開場時用這裡的蓋過去（js/monster-data.js 的 applyBossSettings）。 */
const BOSS_SETTINGS_DEFAULT = {
  "ELITE_BIRD": {
    "hpMul": 12,
    "dmgMul": 2.2,
    "rewardMul": 5,
    "crystalMul": 5,
    "scale": 2.5,
    "speedMul": 0.5,
    "knockMul": 0,
    "stagger": 0,
    "stunResist": 0.5,
    "wakeRange": 7,
    "guardTurn": [
      0.15,
      0.55
    ],
    "scream": 1.2,
    "loseRange": 12,
    "chargeRange": 8,
    "leash": 24,
    "windup": 1,
    "aimLock": 0.55,
    "chargeSpeed": 110,
    "chargeStart": 0.3,
    "chargeAccel": 0.6,
    "chargeBrake": 1.4,
    "dashCells": 20,
    "hitWidth": 40,
    "knockback": 140,
    "sentryKnockMul": 0.8,
    "knockTime": 0.36,
    "redBlockDmgMul": 0.5,
    "redBlockKnockMul": 0.35,
    "redBlockSlow": 0.45,
    "recoverHit": 1,
    "recoverMiss": 0.8,
    "dazed": 2.6,
    "coreShield": 0.6,
    "returnSpeedMul": 1.1,
    "returnDashFrom": 1,
    "returnRamCd": 1,
    "stepEvery": 60,
    "stepShake": 10,
    "walkShake": 5,
    "runCrack": {
      "scale": 0.32,
      "life": 3
    },
    "runDust": {
      "rocks": 0,
      "dust": 8,
      "dustRise": 2,
      "size": 0.6,
      "spread": 10
    }
  },
  "CAP_KING": {
    "capScale": 2.3,
    "blockW": 3,
    "blockH": 2,
    "coreHp": 1000,
    "bigCaps": 4,
    "bigCapHangi": 2,
    "spawnCount": [
      3,
      5
    ],
    "reopenCount": [
      1,
      1
    ],
    "exposeTime": 10,
    "cycleTime": 30,
    "warnTime": 3,
    "closeTime": 0.45,
    "shuffle": {
      "rounds": 7,
      "pairs": 2,
      "swapTime": 0.55,
      "arc": 34,
      "pause": 0.12,
      "near": 1.5
    },
    "coreShield": 0.9,
    "big": {
      "scale": 2.6,
      "hpMul": 18,
      "dmgMul": 1.8,
      "rewardMul": 5,
      "crystalMul": 5,
      "lordHp": 1800,
      "speedMul": 1.5,
      "walkStride": 18,
      "capSpread": {
        "n": 3,
        "angle": 22,
        "scale": 1.8,
        "hitR": 28
      },
      "boomerang": {
        "noticeRange": 12,
        "loseRange": 20,
        "throwRange": 6.5,
        "keepDistance": 2.5,
        "windup": 0.55,
        "cooldown": 2.2,
        "capSpeed": 230
      },
      "stepEvery": 46,
      "stepShake": 6
    }
  },
  "BANANA_EMPEROR": {
    "standOff": 3.5,
    "wander": {
      "near": 3,
      "far": 5.5,
      "speed": 0.5,
      "pause": [
        1.5,
        3.5
      ]
    },
    "hp": 2500,
    "rewardMul": 6,
    "crystalMul": 6,
    "scale": 2.3,
    "wakeRange": 8,
    "castEvery": 4.5,
    "firstCast": 1.5,
    "raiseTime": 0.9,
    "tapHold": 0.45,
    "circle": 9,
    "healBelow": 0.85,
    "spells": {
      "heal": {
        "amount": 80
      },
      "atk": {
        "mul": 1.5,
        "time": 12
      },
      "def": {
        "cut": 0.2,
        "time": 12
      },
      "spd": {
        "mul": 1.5,
        "time": 10
      },
      "peels": {
        "count": 7,
        "aimed": 3,
        "near": 2,
        "far": 7,
        "fall": 1.1,
        "height": 420
      },
      "wind": {
        "dist": 8,
        "away": 0.5,
        "leaves": 36,
        "leafRise": [
          140,
          260
        ],
        "leafLife": [
          1.4,
          2.4
        ]
      }
    },
    "debuffs": {
      "heal": {
        "drain": 10
      },
      "atk": {
        "mul": 0.6,
        "time": 8
      },
      "def": {
        "mul": 1.4,
        "time": 8
      },
      "spd": {
        "mul": 0.6,
        "time": 8
      }
    },
    "shake": 16,
    "tap1": {
      "hold": 0.28,
      "lift": 0.22,
      "shake": 8,
      "crack": 0.6
    },
    "step": {
      "every": 30,
      "shake": 4.5,
      "range": 18
    },
    "cracks": {
      "count": 8,
      "len": [
        55,
        120
      ],
      "extra": 2,
      "extraScale": 0.7,
      "glow": 1.4,
      "max": 30,
      "slow": 0.5,
      "fade": 3
    },
    "core": {
      "adopt": 4,
      "pull": 12
    },
    "squad": {
      "leash": 6,
      "regroup": 1.5,
      "roam": 1,
      "formation": {
        "vertexDown": 1.5,
        "armAngle": 30,
        "spacing": 2.4,
        "kingsUp": 2,
        "kingsApart": 2.4
      },
      "kings": 2
    }
  },
  "LOOFAH_QUEEN": {
    "hp": 3000,
    "dmgMul": 1.5,
    "rewardMul": 6,
    "crystalMul": 6,
    "scale": 2.5,
    "slow": 2,
    "wakeRange": 7,
    "loseRange": 16,
    "leash": 9,
    "stompRange": 13.5,
    "stomp": {
      "shake": 16,
      "crack": 1,
      "rocks": 9,
      "leaves": 30,
      "leafRange": 9,
      "leafHigh": [
        180,
        320
      ],
      "leafDrop": [
        240,
        330
      ],
      "leafSlow": 129,
      "leafDrag": 3.2,
      "leafDelay": 0.25,
      "leafRest": 2.5,
      "rockFall": 0.9,
      "rockDelay": [
        0.05,
        0.5
      ],
      "rockHeight": 360,
      "rockRadius": 16,
      "rockDamage": 5,
      "rockAimed": 2,
      "rockRest": 2
    },
    "keepDistance": 3,
    "vines": {
      "count": 7,
      "aimed": 3,
      "aimJitter": 0.5,
      "spreadMin": 3,
      "spreadMax": 10.5,
      "down": 0.75,
      "hangChance": 0.5,
      "gap": 1.5,
      "life": 6,
      "ground": {
        "count": 8,
        "linger": 6,
        "touchR": 26,
        "warn": 0.9,
        "grabR": 32,
        "hold": 4,
        "throwChance": 0.5,
        "throwAfter": 3,
        "windup": 0.6,
        "throwRange": 8,
        "throwSpeed": 430,
        "throwUp": 160,
        "wallDamage": 15
      }
    },
    "core": {
      "hp": 1000,
      "adopt": 9,
      "above": 26,
      "hungH": 90,
      "lowerSpeed": 110,
      "fireR": 30,
      "shotHits": 3,
      "shield": 0.6,
      "move": {
        "grab": 0.45,
        "up": 0.55,
        "down": 0.75,
        "high": 380,
        "near": 3,
        "far": 8,
        "minMove": 3
      },
      "fall": 1700
    },
    "guards": {
      "count": 3,
      "radius": 2.5
    },
    "farm": {
      "range": 16,
      "cols": [
        1.3,
        2.4,
        3.5,
        4.6
      ],
      "rows": [
        1.5,
        2.6
      ],
      "catchR": 20,
      "rootTime": 4,
      "safeTime": 2,
      "fireR": 20,
      "burnTime": 40
    }
  },
  "PEARL_ELDER": {
    "hp": 3000,
    "dmgMul": 0.75,
    "rewardMul": 6,
    "crystalMul": 6,
    "scale": 2.6,
    "speedMul": 1.2,
    "hover": 26,
    "wakeRange": 6,
    "loseRange": 20,
    "loseTime": 8,
    "leash": 14,
    "returnAt": 18,
    "returnTo": 10,
    "returnMax": 6,
    "wanderRadius": 4,
    "wanderSpeedMul": 0.6,
    "idle": [
      1.5,
      3.5
    ],
    "keepDistance": 4,
    "body": {
      "x": 0.4,
      "y": 0.16
    },
    "coreShare": 0.1,
    "coreHp": 1000,
    "coreArt": {
      "x": 0.4,
      "y": 0.7,
      "len": 0.5,
      "angle": -73
    },
    "scatter": {
      "count": 7,
      "spread": 70,
      "speed": 220,
      "range": 18,
      "windup": 0.8,
      "cooldown": 2.4
    },
    "shell": {
      "time": 30,
      "defense": 0.1,
      "grace": 4
    },
    "stun": {
      "time": 2.5,
      "dmgMul": 1.3
    },
    "rain": {
      "smallEvery": 0.35,
      "bigEvery": 2.2,
      "warn": 2.2,
      "fall": 0.7,
      "smallR": 24,
      "bigR": 38,
      "smallDmg": 12,
      "bigDmg": 25,
      "smallMin": 1,
      "smallMax": 15,
      "bigMin": 3,
      "bigMax": 10
    },
    "big": {
      "r": 34,
      "max": 10,
      "hp": 8,
      "pushSpeed": 110,
      "shotPush": 150,
      "maxSpeed": 380,
      "knockSpeed": 650,
      "friction": 1.4,
      "bounce": 0.45,
      "hitSpeed": 40,
      "ramSpeed": 140,
      "nudge": 0.8,
      "bossDmg": 0.08,
      "monsterDmg": 60
    },
    "roll": {
      "first": 2,
      "every": 5,
      "range": 18,
      "windup": 0.9,
      "speed": 300,
      "len": 18,
      "hitR": 46,
      "dmg": 22,
      "monsterDmg": 60,
      "knock": 1.6,
      "knockTime": 0.3,
      "bounces": [
        2,
        3
      ],
      "bounceLen": 1,
      "wallStun": 1.5
    },
    "beads": {
      "chance": 0.6,
      "per": 2,
      "spread": 18,
      "r": 4,
      "life": 14,
      "max": 24,
      "trigger": 14,
      "safe": 2
    },
    "shake": {
      "land": 11,
      "bounce": 11,
      "bump": 14
    },
    "land": {
      "shakeMax": 10,
      "shakeMin": 3,
      "shakeRange": 12
    }
  },
  "BIG_SLIME": {
    "hp": 1500,
    "rewardMul": 6,
    "crystalMul": 6,
    "width": 152,
    "stages": 4,
    "minSize": 0.72,
    "bossMusic": 0,
    "move": {
      "speed": 22,
      "leash": 8,
      "hop": 6
    },
    "wakeRange": 6,
    "coreHp": 1000,
    "half": {
      "size": 0.6,
      "hp": 400,
      "speedMul": 0.8,
      "dmgMul": 1.5,
      "speed": 220
    },
    "split": {
      "count": 3,
      "size": 1,
      "speed": 220,
      "max": 12
    },
    "slam": {
      "reach": 2,
      "windup": 1,
      "jumpTime": 0.5,
      "jumpHeight": 70,
      "cooldown": 3,
      "dmg": 18,
      "knock": 1.6
    },
    "spit": {
      "range": 9,
      "minRange": 2,
      "windup": 0.8,
      "cdBig": 5,
      "cdSmall": 2.5
    },
    "touch": {
      "dmg": 6,
      "knock": 1,
      "cooldown": 0.8
    },
    "shake": {
      "wake": 7,
      "slam": 9,
      "split": 6,
      "down": 11
    }
  },
  "GOURD_KING": {
    "scale": 2,
    "hp": 4500,
    "atk": 1.6,
    "speedMul": 1.1,
    "rewardMul": 8,
    "crystalMul": 8,
    "blastMul": 0.6,
    "knock": {
      "delay": 2.2,
      "gaps": [
        3.4,
        2.9,
        2.4
      ],
      "shake": [
        12,
        15,
        18,
        24
      ],
      "rumble": [
        0.55,
        0.7,
        0.9,
        1.6
      ],
      "hitstop": [
        0.03,
        0.05,
        0.07,
        0.09
      ],
      "jitter": [
        4,
        6,
        8,
        0
      ],
      "pebbles": [
        12,
        20,
        30
      ],
      "ceiling": [
        5,
        9,
        14
      ],
      "dust": [
        8,
        13,
        20
      ],
      "sift": [
        36,
        60,
        90
      ],
      "haze": [
        3,
        6,
        10
      ],
      "chunks": [
        4,
        8,
        12
      ],
      "shakeRange": 30
    },
    "breach": {
      "bursts": 5,
      "smoke": 34,
      "smokeLife": [
        1.6,
        2.6
      ],
      "pebbles": 26,
      "flash": 0.35
    },
    "landing": {
      "shake": 22,
      "rumble": 1.1,
      "smoke": 22,
      "bursts": 3
    },
    "emerge": {
      "start": 70,
      "rise": 0.5,
      "height": 210,
      "hang": 0.35,
      "drop": 0.15,
      "land": 6.5,
      "squash": 0.5,
      "hold": 0.4
    },
    "slam": {
      "noticeRange": 14,
      "loseRange": 40,
      "slamRange": 6,
      "maxLeap": 7,
      "crouch": 0.6,
      "rise": 0.75,
      "hang": 0.45,
      "drop": 0.14,
      "recover": 1.6,
      "cooldown": 3,
      "height": 200,
      "track": 70,
      "hitRadius": 140,
      "knockRadius": 270,
      "knockMax": 3.2,
      "knockMin": 1.2,
      "tossHeight": 70,
      "tossMinHeight": 30,
      "shakeMax": 16,
      "shakeMin": 6,
      "shakeRange": 22,
      "crackScale": 2.2,
      "markEvery": 14
    },
    "rocks": {
      "count": 12,
      "aimed": 4,
      "near": 2.5,
      "far": 8,
      "delay": [
        0.15,
        0.7
      ],
      "fall": 1.1,
      "height": 420,
      "radius": 30,
      "playerDamage": 14,
      "sentryDamage": 18,
      "monsterDamage": 60,
      "quick": 3,
      "big": {
        "chance": 0.5,
        "radius": 46,
        "damageMul": 1.6,
        "hp": 400,
        "life": 25
      }
    },
    "ores": {
      "crushPad": 0.6
    },
    "enrageAt": 0.5,
    "enrage": {
      "speed": 1.3
    },
    "combo": {
      "hops": 2,
      "gap": 0.3,
      "crouch": 0.25,
      "rise": 0.42,
      "hang": 0.16,
      "height": 130,
      "tired": 2.4
    }
  },
  "MOTH_BOSS": {
    "hp": 4000,
    "coreHp": 1500,
    "rewardMul": 8,
    "crystalMul": 8,
    "scale": 2.16,
    "height": 120,
    "speedMul": 2,
    "flySpeedMul": 1.8,
    "scream": 1.4,
    "flyDefense": 0.34,
    "flyFloor": 0.06,
    "trailEvery": 0.55,
    "sky": {
      "chance": 0.5,
      "up": 2.6,
      "away": 1.6,
      "down": 1.5,
      "rise": 700,
      "grow": 1.4,
      "fadeFrom": 0.5
    },
    "leash": 16,
    "flight": {
      "accel": 260,
      "brake": 1.5,
      "tilt": 13,
      "lean": 5,
      "tiltSpeed": 6,
      "flapEvery": [
        0.5,
        0.8
      ],
      "flapDown": 0.18,
      "flapKick": 90,
      "sink": 140,
      "bobSpring": 6,
      "bobRange": 26,
      "wobble": 22,
      "cruiseLift": 170,
      "circleR": 4,
      "circleSpeed": 0.45,
      "cruiseSpeedMul": 1.6,
      "strafeLift": 35,
      "strafeRise": 4,
      "strafeLen": 4,
      "strafeSpeedMul": 3,
      "circleRest": 3,
      "liftSpeed": 6,
      "shadowLow": 40,
      "shadowHigh": 260,
      "shadowMinW": 0.18,
      "shadowMaxW": 0.5,
      "shadowMinA": 0.12,
      "shadowMaxA": 0.42
    },
    "orbit": {
      "min": 1.6,
      "max": 3.2
    },
    "nestOrbit": 2.2,
    "burst": {
      "every": [
        7,
        10
      ],
      "first": 2.5,
      "telegraph": 1.6,
      "time": 1.2,
      "puffs": 12,
      "cover": 0.7
    },
    "meleeLift": 70,
    "intro": {
      "shadow": 1.6,
      "shadowScale": 2.6,
      "shadowAlpha": 0.55,
      "dive": 1.8,
      "diveRise": 80,
      "diveAlpha": 0.35,
      "land": 0.9,
      "reach": 0.9,
      "reachLift": 24,
      "pull": 0.8,
      "hold": 0.5
    },
    "omen": {
      "every": [
        25,
        45
      ],
      "first": 12,
      "time": 4.8,
      "scale": 1.8,
      "alpha": 0.5,
      "flapEvery": 0.4,
      "volume": 0.7
    },
    "leaveTelegraph": 0.9,
    "grab": {
      "every": [
        5,
        14
      ],
      "first": 4,
      "range": 10,
      "warn": 0.8,
      "dive": 1.6,
      "diveSpeedMul": 4,
      "diveLift": 40,
      "reach": 0.8,
      "circle": 1.5,
      "carryLift": 260,
      "circleR": 2.5,
      "circleSpeed": 0.9,
      "carrySpeedMul": 1.2,
      "playerCircleMul": 2,
      "eightW": 640,
      "eightH": 160,
      "eightLoops": 1,
      "eightTime": 7,
      "eightEase": 0.12,
      "eightJoin": 0.8,
      "mateAway": 3,
      "mateDropMin": 2,
      "mateDropMax": 5,
      "sapSp": 5,
      "breakDmg": 0.05,
      "struggleAngle": 8,
      "struggleShake": 2,
      "clearDark": 0.9,
      "clearR": 7,
      "clearIn": 0.4,
      "clearOut": 1
    },
    "coreShield": 0.5,
    "sound": {
      "wake": 1.8,
      "flap": 0.85
    }
  },
  "RAT_KING": {
    "scale": 4,
    "showRow": 72,
    "hp": 6000,
    "atk": 1.4,
    "rewardMul": 8,
    "crystalMul": 8,
    "sway": {
      "cells": 1.5,
      "speed": 0.35
    },
    "armor": {
      "perCore": 0.25,
      "max": 0.8
    },
    "stun": {
      "time": 6,
      "dmgMul": 2
    },
    "enrageAt": 0.5,
    "emerge": {
      "delay": 2.2,
      "rumble": 2.4,
      "rise": 2.4,
      "hold": 1.2
    },
    "hands": {
      "every": [
        2.8,
        4.2
      ],
      "count": [
        1,
        1
      ],
      "frenzyEvery": [
        2.8,
        4.2
      ],
      "frenzyCount": [
        2,
        3
      ],
      "frenzyTargets": 2,
      "frenzyGrabs": 2,
      "frenzySpeed": 0.75,
      "grabChance": 0.6,
      "scale": 2.5,
      "riseSpeed": 0.5,
      "coreHoleGap": 2.5,
      "holeReach": 3,
      "holeChance": 0.7,
      "holdSway": {
        "angle": 0.1,
        "speed": 2.4
      }
    },
    "dig": {
      "size": 1,
      "linger": 1.2
    },
    "punch": {
      "windup": 0.95,
      "rise": 0.18,
      "hold": 0.35,
      "sink": 0.3,
      "radius": 2.2,
      "launch": {
        "dist": [
          2.5,
          3.8
        ],
        "up": 230
      },
      "monsterDamage": 40,
      "maxHits": 0
    },
    "grab": {
      "windup": 1.15,
      "rise": 0.22,
      "radius": 2,
      "hold": 5,
      "handHp": 260,
      "under": 6,
      "spitDamageMul": 1.2,
      "daze": 1.4,
      "cooldown": 3,
      "dragChance": 0.5,
      "throw": {
        "dist": [
          4.5,
          7
        ],
        "up": 260,
        "height": 100,
        "wallDamage": 12,
        "damageMul": 1
      },
      "pop": {
        "warn": 0.7,
        "up": 520,
        "dist": [
          1.5,
          3
        ]
      }
    },
    "core": {
      "react": {
        "shake": 0.55,
        "windup": 0.2
      },
      "exposeCap": 0.2,
      "first": [
        10,
        14
      ],
      "every": [
        16,
        24
      ],
      "windup": 1,
      "rise": 0.25,
      "hold": 0.55,
      "sink": 0.4,
      "under": [
        1.2,
        2
      ],
      "popHold": 1,
      "minMove": 6
    },
    "mice": {
      "every": [
        9,
        13
      ],
      "count": [
        1,
        2
      ],
      "max": 4
    },
    "ram": {
      "decelMul": 2,
      "fly": 2.2,
      "slowMo": {
        "time": 1,
        "scale": 0.3
      },
      "flyDir": 1,
      "flyAngle": 10,
      "flyDist": 34,
      "reach": 0.55
    },
    "finale": {
      "daze": 2.5,
      "musicLead": 17,
      "brakeLead": 1.6,
      "musicGain": 0.8,
      "slowMo": {
        "time": 0.5,
        "scale": 0.5
      },
      "camera": {
        "last": 10,
        "focusUp": 2,
        "holdAfter": 1.5,
        "zoom": 1,
        "bars": 0,
        "maxTime": 40
      }
    },
    "grip": {
      "held": [
        33,
        31
      ],
      "core": [
        48,
        31
      ],
      "coreSize": 1
    }
  },
  "POOL_BOSS": {
    "scale": 2.2,
    "hp": 4500,
    "coreHpMul": 2,
    "rewardMul": 6,
    "crystalMul": 6,
    "swimSpeed": 190,
    "surfacedSpeedMul": 0.4,
    "leapSpeedMul": 0.8,
    "dash": {
      "every": [
        1.5,
        3.5
      ],
      "time": 0.6,
      "mul": 1.8
    },
    "turnRate": 4,
    "weave": {
      "amp": 0.55,
      "freq": 3.2
    },
    "dive": [
      3,
      6
    ],
    "surface": [
      2.5,
      4
    ],
    "wanderCells": 14,
    "leapUp": {
      "time": 1,
      "height": 0.6
    },
    "leapDive": {
      "time": 1.15,
      "height": 0.5,
      "sink": 0.45,
      "splashAt": 0.62
    },
    "surfaceDepth": 0.5,
    "silhouette": 0.2,
    "defaultSee": 0.45,
    "flop": [
      1.2,
      3
    ],
    "flopTime": 0.32,
    "flopLift": 14,
    "impact": {
      "shake": 10,
      "stop": 0.05,
      "crack": 1.1,
      "vol": 1.6
    },
    "bigEgg": {
      "count": [
        1,
        2
      ],
      "onLand": 1,
      "onWater": 1,
      "size": 2.2,
      "damage": 2.5,
      "radius": 1.6,
      "max": 16,
      "timer": 15,
      "warn": 3
    },
    "eggScatter": {
      "range": 7,
      "land": 300,
      "landDrag": 4,
      "water": 120,
      "waterDrag": 0.8
    },
    "splash": {
      "gravity": 700,
      "up": {
        "drops": 80,
        "column": 30,
        "mist": 12,
        "up": 380,
        "spread": 260,
        "shake": 8
      },
      "dive": {
        "drops": 70,
        "column": 55,
        "mist": 14,
        "up": 560,
        "spread": 200,
        "shake": 10
      },
      "land": {
        "drops": 36,
        "column": 0,
        "mist": 6,
        "up": 200,
        "spread": 200,
        "shake": 4
      }
    },
    "surge": {
      "speed": 9,
      "pushTime": 0.35,
      "linger": 1.4,
      "ringPush": 0.6,
      "up": {
        "range": 14,
        "spill": 4,
        "push": 90,
        "pull": 15
      },
      "dive": {
        "range": 15.4,
        "spill": 3.3,
        "push": 140,
        "pull": 140
      },
      "land": {
        "range": 7.7,
        "spill": 1.1,
        "push": 55,
        "pull": 55
      }
    },
    "body": {
      "rx": 0.3,
      "ry": 0.14
    },
    "touchDamage": 18,
    "nearSpawn": 14,
    "hatchlingChance": 0.8
  },
  "FISH_KING": {
    "scale": 2.904,
    "hp": 3500,
    "rewardMul": 6,
    "crystalMul": 6,
    "peek": {
      "every": [
        0.5,
        1.5
      ],
      "stay": 9,
      "rise": 2.2,
      "sink": 2.4,
      "distMin": 4,
      "distMax": 10,
      "splashRise": 0.5,
      "splashSink": 0.7,
      "deepChance": 0.9,
      "deepDistMax": 16,
      "drift": 22,
      "maxHits": 10
    },
    "shoreGap": 0,
    "surfaceRise": 1.2,
    "fadeAt": 0.7,
    "oval": {
      "wide": 1,
      "flat": 0.3
    },
    "ripple": {
      "every": 0.35,
      "life": 1.6,
      "size": 0.45,
      "grow": 2.2,
      "alpha": 0.5,
      "subAlpha": 0.7,
      "minMove": 12
    },
    "introSecs": 1.1,
    "introHeight": 150,
    "introSplash": 3.2,
    "knockMul": 0.6,
    "swimSpeed": 90,
    "surfacedSpeedMul": 0.35,
    "turnRate": 1.6,
    "accel": 0.9,
    "weave": {
      "amp": 0.2,
      "freq": 1.5
    },
    "strokeSecs": 0.55,
    "dive": [
      1.5,
      2.5
    ],
    "surface": [
      4,
      6
    ],
    "approachMax": 4,
    "diveTurn": 1.4,
    "surfaceDepth": 0.57,
    "silhouette": 0.6,
    "defaultSee": 0.45,
    "splashSize": 2.4,
    "surge": {
      "range": 12,
      "spill": 4,
      "push": 60,
      "pull": 20
    },
    "cannon": {
      "every": [
        1.5,
        2.5
      ],
      "fromDive": 0.6,
      "retry": 0.6,
      "times": 2,
      "gap": 0.45,
      "windup": 1.1,
      "sweep": 1.4,
      "arc": 2.094,
      "range": 14.2,
      "width": 60,
      "damage": 14,
      "push": 2.4,
      "reach": 8,
      "shore": 2.5,
      "jumpSecs": 0.8,
      "jumpHeight": 120,
      "stay": 0.6,
      "toWater": 90,
      "impact": {
        "rate": 26,
        "size": 0.8,
        "life": 0.45,
        "wobble": 0.45,
        "spread": 2.2
      }
    },
    "geyser": {
      "every": [
        4,
        6.5
      ],
      "warn": 1.2,
      "column": 0.7,
      "radius": 0.9,
      "count": 2,
      "range": 16,
      "up": 620,
      "distMin": 2,
      "distMax": 4.5,
      "landDamage": 14,
      "panic": 3,
      "panicPlayer": 1
    },
    "leap": {
      "every": [
        6,
        10
      ],
      "hops": [
        1,
        3
      ],
      "secs": 1.1,
      "height": 150,
      "distMin": 4,
      "distMax": 14,
      "tilt": 0.6,
      "otherPool": 0.7,
      "routeArrive": 0.8,
      "routeMaxSwim": 8,
      "routeSwimMul": 1.3,
      "splashMul": 1.2
    },
    "flinch": {
      "turn": 0.5
    },
    "shocked": {
      "shake": 0.8,
      "tilt": 30,
      "fall": 1600,
      "sink": 1.1,
      "gone": [
        1.2,
        2
      ]
    },
    "landShock": {
      "secs": 3,
      "cd": 1.5
    },
    "impact": {
      "landShake": 10,
      "landSecs": 0.6,
      "crack": 1,
      "landVol": 2,
      "waterShake": 7,
      "waterSecs": 0.45
    },
    "grudge": {
      "secs": 8,
      "enrageAt": 0.5,
      "enrageMul": 0.6
    },
    "strandSecs": 6,
    "strandMul": 2,
    "hopSecs": 0.75,
    "hopHeight": 90,
    "flop": [
      0.9,
      1.8
    ],
    "flopLift": 16,
    "shock": {
      "boss": 60,
      "mate": 12,
      "minion": 40,
      "daze": 0.8,
      "cd": 0.6
    },
    "minions": {
      "at": [
        0.7,
        0.4
      ],
      "count": 3,
      "hideSecs": 2.5,
      "fleeMul": 1.8
    }
  },
  "FINAL_BOSS": {
    "spot": [
      29.5,
      29
    ],
    "scale": 1.2,
    "hover": 10,
    "bob": 6,
    "bobSpeed": 0.3,
    "groups": {
      "core": {
        "amp": 3,
        "speed": 0.4,
        "phase": 0,
        "sway": 0
      },
      "dark": {
        "amp": 4,
        "speed": 0.22,
        "phase": 1.9,
        "sway": 2
      },
      "light": {
        "amp": 4,
        "speed": 0.22,
        "phase": 4.6,
        "sway": 2
      }
    },
    "eyes": {
      "lookEvery": 2.6,
      "blinkEvery": 4,
      "blinkTime": 0.16,
      "threat": 1
    },
    "shadow": {
      "w": 88,
      "h": 22,
      "alpha": 0.34
    },
    "glow": {
      "r": 120,
      "alpha": 0.32,
      "pulse": 0.5
    },
    "motes": 14,
    "moteSpeed": 1
  },
  "FINAL_STAGE": {
    "prepTime": 45,
    "waveTime": 120,
    "waveGap": 8,
    "litHpMul": 20,
    "litReward": 3,
    "sizeMul": 1.2,
    "atkMul": 1.3,
    "spawnStart": 0.5,
    "spawnEnd": 1.5,
    "maxEnemies": 50,
    "eliteChance": 0.1,
    "campRush": 0.5,
    "campRushNear": 3,
    "campRushChase": 3,
    "campRushRest": 8,
    "spawnRadius": [
      1,
      3
    ],
    "litLight": 1.44,
    "litGlow": 0.8,
    "edgeGlow": 0.55,
    "edgeSize": 320
  },
  "FINAL_FIGHT": {
    "hp": 18000,
    "crystals": 1000,
    "crackAt": 0.8,
    "platform": [
      30,
      25.5
    ],
    "wander": {
      "r": 5,
      "speed": 26,
      "rest": [
        0.5,
        2
      ]
    },
    "hitBox": {
      "w": 190,
      "h": 250,
      "up": 40
    },
    "range": 20,
    "attackEvery": [
      9,
      14
    ],
    "volley": {
      "warn": 0.9,
      "count": 7,
      "spread": 0.9,
      "speed": 240,
      "damage": 12,
      "r": 12,
      "life": 3.5,
      "size": 0.6
    },
    "venom": {
      "chance": 0.3,
      "roar": 1.2,
      "count": 6,
      "r": 100,
      "spread": 10,
      "grow": 0.8,
      "life": 9,
      "tick": 0.5,
      "damage": 6,
      "mobDamage": 10
    },
    "slow": {
      "chance": 0.3,
      "roar": 1,
      "count": 4,
      "r": 312,
      "spread": 4.8,
      "grow": 1,
      "life": 10,
      "scale": 0.4,
      "fast": 0.4,
      "fastScale": 1.6,
      "mobs": 1,
      "trail": 0.12,
      "tickSlowRate": 0.55,
      "tickFade": 0.25
    },
    "rockfall": {
      "chance": 0.2,
      "roar": 1.2,
      "shake": 8,
      "count": 24,
      "aimed": 5,
      "near": 1.5,
      "far": 7,
      "delay": [
        0.1,
        2.4
      ],
      "fall": 1.25,
      "height": 940,
      "size": 5,
      "radius": 100,
      "playerDamage": 16,
      "sentryDamage": 20,
      "monsterDamage": 60,
      "ore": 0.15,
      "item": 0.12,
      "rare": 0.15,
      "special": 0.3,
      "oreShards": 3,
      "oreSize": 112,
      "quake": 9,
      "landShake": 6,
      "block": 0.5
    },
    "oreFx": {
      "weights": [
        1,
        1,
        1,
        1,
        1,
        1
      ],
      "burn": 5,
      "blast": 5,
      "blastEnemy": 120,
      "blastSentry": 30,
      "blastPlayer": 25,
      "fire": 4,
      "fireLife": 3,
      "fireDps": 10,
      "vineLife": 8,
      "vines": 4,
      "vineNear": 4,
      "vineHold": 2,
      "vineThrowAfter": 1.5,
      "wave": 12,
      "wavePush": 2.5,
      "waveDamage": 5,
      "acid": 6,
      "acidLife": 8,
      "acidDps": 8,
      "light": 8,
      "lightR": 10,
      "freeze": 4,
      "freezeR": 6
    },
    "intro": {
      "dark": 2.4,
      "eyes": 1.6,
      "back": 1.4,
      "gather": 3,
      "roar": 1.4
    },
    "pillar": {
      "hp": 5000,
      "crackAt": [
        0.8,
        0.55,
        0.3
      ],
      "grayLv": [
        0.2,
        0.32,
        0.45
      ],
      "purpleLv": [
        0.08,
        0.13,
        0.18
      ],
      "crackShake": 18,
      "crackFlash": 0.12,
      "hitGlitch": 0.12,
      "glitch": 1,
      "shatter": 1.6,
      "blinks": 3,
      "blinkTime": 1.3,
      "oreGlow": 0.85,
      "oreGlowPulse": 0.35,
      "oreGlowBlur": 14,
      "oreGlowLight": 110
    },
    "eyeDark": [
      182,
      81
    ],
    "eyeLight": [
      203,
      271
    ],
    "crack": {
      "build": 2.6,
      "sink": 2.3,
      "rise": 1.8,
      "settle": 0.9,
      "sinkPx": 40,
      "line": 0.56,
      "jitter": 3,
      "lag": 0.15
    },
    "quake": {
      "shake": 9,
      "rocks": 22,
      "bigRocks": 0.25,
      "dust": 10
    },
    "rubbleKeep": 0.5,
    "death": 3,
    "ascent": {
      "first": 5,
      "every": [
        28,
        38
      ]
    },
    "flood": {
      "hold": 16,
      "bossDown": 2.5
    },
    "water": {
      "alpha": 0.5,
      "ripple": 0.25,
      "cover": 0.5,
      "riseSecs": 6,
      "drainSecs": 4.5,
      "drop": 27,
      "line": 40,
      "lineAlpha": 0.7,
      "shine": 0.6
    },
    "phantom": {
      "first": 10,
      "every": [
        11,
        18
      ],
      "lowAt": 0.5,
      "few": [
        1,
        2
      ],
      "many": [
        2,
        4
      ],
      "alpha": 0.62,
      "fade": 0.6,
      "near": 10,
      "stay": 15,
      "rest": [
        1.5,
        2.8
      ],
      "max": 2,
      "byBoss": [
        2.5,
        4
      ],
      "walkEvery": 40,
      "walkShake": 4,
      "waterSee": 0.4
    },
    "pBird": {
      "aim": 1.3,
      "speed": 260,
      "dist": 6,
      "lane": 46,
      "damage": 20,
      "knock": 2.5
    },
    "pPearl": {
      "time": 3.5,
      "every": 0.3,
      "bigEvery": 1.4,
      "spread": 2.5
    },
    "pLoofah": {
      "stomp": 0.8,
      "count": 4,
      "aimed": 2,
      "hangChance": 0.35,
      "near": 3,
      "stay": 2.5,
      "vineLife": 8
    },
    "pCap": {
      "count": 3,
      "spread": 0.38,
      "range": 6,
      "speed": 300,
      "r": 30,
      "damage": 14,
      "size": 1
    },
    "pBanana": {
      "warn": 1.4,
      "peels": 6,
      "bossHeal": 300,
      "bossHealChance": 0.4
    },
    "pGourd": {
      "rise": 0.5,
      "follow": 1.4,
      "lock": 0.5,
      "fall": 0.35,
      "chase": 150,
      "radius": 80,
      "damage": 24
    },
    "pMoth": {
      "orbit": 2.5,
      "orbitSpeed": 0.7,
      "hoverSpeed": 150,
      "fly": 1.2,
      "warn": 1.6,
      "time": 1.2,
      "puffs": 16,
      "radius": 5
    },
    "pRat": {
      "warn": 0.9,
      "stay": 0.7,
      "r": 36,
      "damage": 16,
      "each": 2,
      "gap": 0.35,
      "fly": [
        2,
        3.5
      ],
      "up": 260,
      "wallDamage": 6
    },
    "sigil": {
      "size": 360,
      "time": 2,
      "spin": 0,
      "flat": 0.5,
      "alpha": 0.9,
      "glow": 1
    },
    "waterChance": 0.6,
    "pMilk": {
      "warn": 1.2,
      "count": 3,
      "r": 40,
      "damage": 16,
      "chain": 2,
      "wind": 0.6,
      "speed": 340,
      "dist": 8,
      "hitDamage": 20,
      "knock": 2.5
    },
    "pClown": {
      "hops": 3,
      "crouch": 0.35,
      "air": 0.75,
      "height": 170,
      "gap": 0.9,
      "radius": 110,
      "damage": 18,
      "eggs": [
        1,
        2
      ],
      "eggPush": 170,
      "surgePush": 0.5
    },
    "pFishK": {
      "hops": 2,
      "hopSecs": 0.9,
      "hopHeight": 130,
      "hopDist": [
        3,
        6
      ],
      "reach": 7,
      "shore": 2,
      "jumpSecs": 0.8,
      "jumpHeight": 160,
      "aim": 1,
      "beam": 0.8,
      "sweep": 0.9,
      "width": 40,
      "len": 12,
      "damage": 18,
      "knock": 3,
      "toWater": 70,
      "stay": 0.5
    },
    "floodMobs": {
      "count": 4
    },
    "hissEvery": [
      8,
      15
    ],
    "elites": {
      "first": 19,
      "every": [
        22,
        32
      ],
      "few": [
        1,
        1
      ],
      "many": [
        1,
        2
      ],
      "max": 2,
      "near": [
        4,
        8
      ]
    },
    "rewind": {
      "first": 38,
      "every": [
        50,
        70
      ],
      "record": 10,
      "warn": 3,
      "play": 5.5,
      "minLoss": 0.03,
      "slowTo": 0.12,
      "hold": 0.7
    }
  },
  "FINAL_COLLAPSE": {
    "dimTime": 3,
    "dimLevel": 0.65,
    "sinkAt": 1.6,
    "sinkTime": 3.6,
    "sinkPx": 80,
    "coreBreakAt": 6,
    "chargeTime": 2.8,
    "chargeSize": 170,
    "collapseAt": 10,
    "camera": {
      "focusUp": 4.5,
      "zoom": 1,
      "shake": 1.5,
      "holdAfter": 0.6
    },
    "time": 90,
    "shake": 1.6,
    "dustEvery": 0.1,
    "bigEvery": 0.7,
    "rockEvery": 1.2,
    "rockAim": 0.4,
    "rockNear": [
      1,
      7
    ],
    "pillarFirst": 2.5,
    "pillarEvery": [
      5,
      9
    ],
    "pillarWarn": 1.6,
    "pillarNear": [
      2,
      8
    ],
    "pillarAim": 0.25,
    "pillarTrainGap": 100,
    "crushW": 1.1,
    "crushUp": 1,
    "crushDown": 0.5,
    "flingRadius": 4.5,
    "flingDist": 3,
    "flingHeight": 60,
    "flingTime": 0.55,
    "flingDamage": 8,
    "pillarShake": 26,
    "quakeTime": 0.8,
    "escapeRecheck": 2,
    "escapeStuck": 2.5,
    "holeScale": 2.6,
    "bury": [
      2,
      5,
      8.5,
      12
    ],
    "bossPillarAt": [
      1.5,
      3.5,
      6,
      9
    ],
    "fallTilt": 14,
    "toppleChance": 0.5,
    "toppleTime": 0.9,
    "holeSlow": 0.5,
    "holeSlowSize": 0.7,
    "buryDim": 0.75
  },
  "WATER_MONSTERS": {
    "spawnChance": 0.4,
    "spawnMin": 5,
    "spawnMax": 16,
    "minPool": 8,
    "swimMul": 1,
    "noticeRange": 10,
    "sink": 0.45,
    "fishHeadSink": 0.725,
    "see": 0.35,
    "shoreGap": 1,
    "milkfish": {
      "lunge": 2.5,
      "leapSecs": 0.55,
      "leapHeight": 50
    },
    "small": {
      "every": [
        4,
        7
      ],
      "range": 9,
      "reach": 1.8,
      "swimMul": 1.8,
      "diveMax": 4,
      "warn": 0.7,
      "radius": 1,
      "leap": 70,
      "up": 520,
      "distMin": 1.5,
      "distMax": 3,
      "landDamage": 10,
      "panic": 2
    },
    "clown": {
      "every": [
        2.5,
        4
      ],
      "near": 6,
      "keep": 2.5,
      "eggLife": 30,
      "maxEggs": 10
    }
  },
  "WATER_COMBAT": {
    "rateMul": 0.5,
    "hitMul": 0.7,
    "recoil": 30,
    "recoilSecs": 0.35
  },
  "BOSS_CINEMA": {
    "pan": 0.8,
    "back": 0.7,
    "bars": 0.1,
    "zoom": 0.8,
    "maxTime": 16,
    "milkfish": {
      "focusUp": 90,
      "zoom": 1,
      "bars": 0,
      "holdAfter": 0.6
    },
    "gourd": {
      "lead": 1.2,
      "focusDown": 3.5,
      "zoom": 1,
      "bars": 0,
      "holdAfter": 0.3
    },
    "rat": {
      "focusUp": 2,
      "zoom": 1,
      "bars": 0,
      "holdAfter": 0.3
    },
    "moth": {
      "focusUp": 4,
      "zoom": 1,
      "bars": 0,
      "holdAfter": 0.4
    }
  },
  "POOL_MONSTER_FALL": {
    "fallSecs": 0.4,
    "fallLift": 14,
    "fallIn": 44,
    "panicSecs": 1,
    "swimMul": 0.35,
    "dpsPct": 8,
    "sink": 0.38,
    "see": 0.35,
    "bobAmp": 3,
    "bobSpeed": 5,
    "swayAmp": 0.14,
    "swaySpeed": 3.2,
    "splashScale": 1.2,
    "splashGap": 0.35,
    "swimmerMul": 0.7
  },
  "BOSS_CORE_LINK": {
    "minHp": 1,
    "shield": 0.2,
    "defMax": 0.2,
    "noteEvery": 2.5
  },
  "SLIME_BOMB": {
    "fuse": 1.1,
    "player": 24,
    "sentry": 30,
    "building": 60,
    "monster": 20,
    "killedMul": 0.6
  },
  "SLIME_SPIT": {
    "range": 5,
    "minRange": 1.5,
    "windup": 0.75,
    "flySpeed": 6.5,
    "cooldown": 3.8,
    "pool": {
      "radius": 0.75,
      "life": 4.5,
      "playerDps": 9,
      "sentryDps": 10
    }
  },
  "FISH_HEAD": {
    "frontMul": 0.6,
    "backMul": 1.5,
    "fireMul": 0.25,
    "shockMul": 1.6,
    "fleeTime": 2.5,
    "fleeSpeedMul": 2.5,
    "scareHop": 18,
    "scareHopTime": 0.32,
    "noticeRange": 7,
    "loseRange": 12,
    "sprayRange": 3.5,
    "windup": 0.45,
    "sprayTime": 0.5,
    "cooldown": 2.4,
    "dropSpeed": 330,
    "knockback": 1.4,
    "sentryKnockback": 1,
    "fireSense": 10,
    "fireDouse": 0.6,
    "trailEvery": 16,
    "trailLife": 6,
    "poolDelay": 0.8,
    "poolMaxR": 34,
    "poolLife": 12,
    "puddleDouse": 4,
    "puddleScale": 1.5,
    "maxPuddles": 70,
    "streamWidth": 17,
    "arcHeight": 16,
    "hitPoolR": 32,
    "splashSize": 1.6,
    "deathPoolR": 44,
    "deathPoolLife": 20,
    "wanderRadius": 2.5,
    "wanderSpeedMul": 0.55,
    "idleMin": 1.5,
    "idleMax": 3.5
  },
  "LOOFAH": {
    "noticeRange": 8,
    "loseRange": 13,
    "stompRange": 5.5,
    "keepDistance": 2.5,
    "windup": 0.55,
    "recover": 0.45,
    "cooldown": 3,
    "vineSpeed": 170,
    "vineOvershoot": 0.4,
    "vineTurn": 2.4,
    "vineReach": 12,
    "vineMaxTravel": 9,
    "eruptRadius": 34,
    "rootTime": 7,
    "mateRootTime": 5,
    "linger": 3,
    "struggleCut": 0.25,
    "struggleMin": 1,
    "testSpawnDist": 20,
    "wanderRadius": 2.5,
    "wanderSpeedMul": 0.55,
    "idleMin": 1.5,
    "idleMax": 3.5,
    "stepEvery": 20,
    "fireR": 22
  },
  "MILKFISH": {
    "noticeRange": 12,
    "loseRange": 16,
    "eatReach": 42,
    "windup": 0.25,
    "chargeRange": 6,
    "chargeSpeedMul": 4,
    "chargeDustEvery": 0.07,
    "playerReach": 46,
    "playerWindup": 0.5,
    "playerHitReach": 64,
    "playerCooldown": 1.2,
    "playerNoticeRange": 4,
    "playerLoseRange": 8,
    "playerChaseTime": 4,
    "playerLostSightTime": 1.5,
    "playerChargeTime": 3,
    "playerChargeRest": 1.5,
    "playerMissRest": 1,
    "playerReacquireDelay": 1.5,
    "gulpReach": 70,
    "missCooldown": 0.3,
    "digestEvery": 5,
    "eatCooldown": 1.5,
    "itemSense": 6,
    "itemReach": 1.25,
    "chewTime": 0.9,
    "chewFps": 7,
    "biteTime": 0.3,
    "fullSpeedMul": 0.8,
    "fleeDist": 10,
    "fleeSpeedMul": 1.6,
    "fleeMaxTime": 8,
    "legsFps": 6,
    "mouthRow": 21,
    "wanderRadius": 2.5,
    "wanderSpeedMul": 0.55,
    "idleMin": 1.5,
    "idleMax": 3.5
  },
  "CLOWNFISH": {
    "hopUp": 0.44,
    "hopAir": 0.84,
    "hopLand": 0.36,
    "hopRest": 1,
    "chaseRestMul": 0.4,
    "hopHeight": 38,
    "hatchlingHopMul": 0.5,
    "swimMul": 0.45,
    "swimPulse": 2,
    "swimFrameMul": 5,
    "noticeRange": 9,
    "loseRange": 14,
    "hitRadius": 50,
    "startleCd": 1.4,
    "startleHops": 1,
    "startleMul": 1.35,
    "clutchMin": 1,
    "clutchMax": 1,
    "clutchSpread": 20,
    "eggMax": 40,
    "eggGap": 0,
    "eggArm": 0.8,
    "eggLife": 300,
    "eggTrigger": 0.5,
    "eggFuse": 0.6,
    "eggRadius": 1.4,
    "eggPlayer": 16,
    "eggSentry": 20,
    "eggEnemy": 14,
    "eggSize": 16,
    "eggShotR": 11,
    "pushRadius": 22,
    "pushSpeed": 46,
    "pushDrag": 5.5,
    "trailLife": 8,
    "poolDelay": 0.7,
    "poolMaxR": 24,
    "poolLife": 12,
    "poolGrow": 12,
    "hatchChance": 0.5,
    "hatchT": 15,
    "hatchWarn": 3,
    "hatchMax": 8,
    "testSpawnDist": 10
  },
  "BANANA_KING": {
    "healEvery": 10,
    "healAmount": 30,
    "healRange": 6,
    "castTime": 0.9,
    "glow": 0.5,
    "seeRange": 10,
    "healStand": 3,
    "noticeRange": 12,
    "feelRange": 4,
    "safeRange": 14,
    "fleeSpeedMul": 1.8,
    "buddyRange": 12,
    "buddyStand": 1.5,
    "peelCount": 3,
    "peelCd": 8,
    "peelFly": 0.5,
    "peelHeight": 34,
    "peelDist": [
      1,
      2.2
    ],
    "peelSpread": 50,
    "peelLife": 40,
    "peelMax": 15,
    "peelTrigger": 16,
    "slipDist": 2.5,
    "slipTime": 0.9,
    "slipDizzy": 3,
    "peelScale": 1.6,
    "squadSize": 3,
    "squadRange": 3,
    "squadLeash": 8,
    "squadRegroup": 2.5,
    "squadFleeRange": 20,
    "dropMin": 1,
    "dropMax": 2,
    "testCampDist": 20
  },
  "GOURD": {
    "noticeRange": 7,
    "loseRange": 12,
    "slamRange": 3.5,
    "maxLeap": 4.2,
    "crouch": 0.45,
    "rise": 0.6,
    "hang": 0.35,
    "drop": 0.12,
    "recover": 1.3,
    "cooldown": 3.2,
    "height": 105,
    "track": 55,
    "hitRadius": 69,
    "knockRadius": 138,
    "knockMax": 2.2,
    "knockMin": 0.8,
    "knockTime": 0.55,
    "tossHeight": 44,
    "tossMinHeight": 22,
    "tossSpin": 0.55,
    "bounceTime": 0.2,
    "monsterDamageMul": 0.3,
    "shockBuildingDamage": 15,
    "hopMax": 18,
    "hopMin": 7,
    "hopTime": 0.38,
    "shakeMax": 14,
    "shakeMin": 4,
    "shakeRange": 12,
    "dragPulse": 2.2,
    "dragMin": 0.15,
    "wanderSteps": 3,
    "idleMin": 2,
    "idleMax": 4.5,
    "wanderSpeedMul": 0.7,
    "markEvery": 7,
    "markLife": 7,
    "soundEvery": 26,
    "laughCooldown": 8,
    "laughDelay": 0.45,
    "testCampDist": 20,
    "bodyW": 0.42,
    "bodyFlat": 0.5,
    "bodyY": 4,
    "bodyAirLift": 24,
    "crackScale": 1,
    "crackLife": 5,
    "fx": {
      "rocks": 18,
      "rockSpeed": [
        70,
        190
      ],
      "rockUp": [
        140,
        280
      ],
      "dust": 12,
      "dustRise": 5,
      "flash": 0.14
    }
  },
  "MOTH": {
    "height": 90,
    "bob": 6,
    "bobSpeed": 2.2,
    "wobble": 0.45,
    "flapFps": 5,
    "noticeRange": 8,
    "loseRange": 13,
    "hoverMin": 1.2,
    "hoverMax": 2.6,
    "wanderRadius": 4,
    "idleMin": 1.5,
    "idleMax": 3.5,
    "wanderSpeedMul": 0.6,
    "flee": {
      "hitTime": 2,
      "afterSpray": 2.5,
      "nearRange": 3.5,
      "speedMul": 2.2,
      "dist": 4,
      "sprayCd": 3
    },
    "telegraph": 0.8,
    "sprayTime": 4,
    "puffEvery": 0.22,
    "cooldown": [
      0.8,
      1.6
    ],
    "cloud": {
      "r0": 53,
      "r1": 149,
      "grow": 2,
      "life": 7,
      "drift": 10,
      "max": 70
    },
    "doseTime": 1.4,
    "doseDecay": 0.45,
    "immune": 2,
    "poison": {
      "time": 8,
      "tick": 1,
      "dmg": 3
    },
    "confuse": {
      "time": 6,
      "playerMiss": 0.8,
      "lineGap": 5
    },
    "sleep": {
      "time": 10,
      "playerTime": 10
    },
    "meleeMiss": 0.95,
    "blast": {
      "radius": 1.4,
      "enemy": 45,
      "sentry": 14,
      "player": 12,
      "chainDelay": 0.07,
      "mothMul": 0.3
    },
    "blastMin": 2,
    "bigBlastAt": 3,
    "bigBlastMul": 1.6,
    "lure": {
      "range": 7,
      "perch": 6,
      "cooldown": 14
    },
    "deathPuffs": 7,
    "sound": {
      "flap": 0.35,
      "flapEvery": 0.8,
      "spray": 0.6,
      "sprayEvery": 1.2
    },
    "testCampDist": 20
  },
  "HANGI_CAP": {
    "scale": 1.2,
    "wallGap": 1,
    "startCount": [
      2,
      3
    ],
    "max": 4,
    "respawnEvery": [
      60,
      100
    ],
    "minDistFromPlayer": 7,
    "spawnCount": [
      3,
      5
    ],
    "openStay": 6,
    "lootChance": 0.3
  },
  "LIFEFORM": {
    "revive": 30,
    "collapse": 0.55,
    "reassemble": 1.3,
    "twitch": 5,
    "burnWindow": 0.6,
    "slice": 14
  },
  "SMILER": {
    "size": 64,
    "eyesRows": 14,
    "jawRow": 24,
    "jawOpen": 2.5,
    "chuckle": 1,
    "tilt": -0.16,
    "skew": 0.1,
    "watchEvery": [
      18,
      35
    ],
    "watchDist": [
      4,
      9
    ],
    "stare": [
      3,
      4.5
    ],
    "smile": 1.2,
    "laughHold": 4,
    "grace": 2,
    "biteRate": 0.15,
    "biteRamp": 0.05,
    "biteMax": 0.45,
    "biteCd": 5,
    "playerDmg": 12,
    "sentryDmg": 16,
    "woundLife": 1.1,
    "biteLinger": 1.2,
    "shakePlayer": 7,
    "shakeTeammate": 0,
    "flashTeammate": 0,
    "laughVolume": 0.9,
    "biteVolume": 0.8
  },
  "CORE": {
    "w": 80,
    "h": 120,
    "hp": 600,
    "reward": 100,
    "wakeAvarenCells": 0,
    "float": {
      "height": 18,
      "bob": 5,
      "rise": 0.9
    },
    "pool": {
      "r": 46,
      "dps": 8
    },
    "phase2At": 0.5,
    "maxEnemies": 60,
    "spawn": {
      "dormant": {
        "every": [
          2.6,
          6.8
        ],
        "group": [
          1,
          3
        ],
        "speed": 1
      },
      "phase1": {
        "every": [
          1.8,
          3.6
        ],
        "group": [
          2,
          4
        ],
        "speed": 1
      },
      "phase2": {
        "every": [
          1.1,
          2.4
        ],
        "group": [
          3,
          5
        ],
        "speed": 1.35
      }
    },
    "shards": 11
  },
  "FOOD_DROPS": {
    "milkfish": {
      "min": 1,
      "max": 1,
      "chance": 0.3
    },
    "milkfishSmall": {
      "min": 1,
      "max": 1,
      "chance": 0.3
    },
    "fishhead": {
      "min": 1,
      "max": 2,
      "chance": 0.3
    },
    "vine": {
      "min": 1,
      "max": 1,
      "chance": 0.3
    }
  }
};

/* 四段難度（由怪物編輯器「🎚️ 難度」匯出）：每一段難度的倍率，1＝原本的數字；texts＝選難度畫面的文字。開新遊戲時選哪一段，存在玩家的存檔裡（js/monster-data.js 的 difficultyValue）。 */
const DIFFICULTY_SETTINGS_DEFAULT = {
  "baby": {
    "spawnRate": 0.5,
    "monsterHp": 0.5,
    "monsterDamage": 0.1,
    "bossHp": 0.4,
    "bossDamage": 0.1,
    "crystals": 1,
    "bossBounty": 1,
    "hazardDamage": 0.5,
    "dropRate": 1,
    "vineHits": 3,
    "revives": 3,
    "reviveHp": 1,
    "reviveInvuln": 5,
    "reviveWait": 2,
    "reviveGlow": 0.8,
    "reviveRise": 0.45
  },
  "easy": {
    "spawnRate": 0.5,
    "monsterHp": 0.5,
    "monsterDamage": 0.5,
    "bossHp": 0.6,
    "bossDamage": 0.6,
    "crystals": 1,
    "bossBounty": 1,
    "hazardDamage": 1,
    "dropRate": 1,
    "vineHits": 3,
    "revives": 1,
    "reviveHp": 0.5,
    "reviveInvuln": 5,
    "reviveWait": 2,
    "reviveGlow": 0.8,
    "reviveRise": 0.45
  },
  "normal": {
    "spawnRate": 0.5,
    "monsterHp": 1,
    "monsterDamage": 1,
    "bossHp": 1,
    "bossDamage": 1,
    "crystals": 1,
    "bossBounty": 1,
    "hazardDamage": 1,
    "dropRate": 1,
    "vineHits": 3,
    "revives": 0,
    "reviveHp": 0.5,
    "reviveInvuln": 5,
    "reviveWait": 2,
    "reviveGlow": 0.8,
    "reviveRise": 0.45
  },
  "hard": {
    "spawnRate": 0.6,
    "monsterHp": 1.4,
    "monsterDamage": 1.5,
    "bossHp": 1.4,
    "bossDamage": 1.5,
    "crystals": 1.3,
    "bossBounty": 1.3,
    "hazardDamage": 1,
    "dropRate": 1.3,
    "vineHits": 5,
    "revives": 0,
    "reviveHp": 0.5,
    "reviveInvuln": 5,
    "reviveWait": 2,
    "reviveGlow": 0.8,
    "reviveRise": 0.45
  },
  "texts": {
    "title": "選擇難度",
    "infoFirst": "開始遊戲？會從開場劇情開始。",
    "infoTitle": "開始新遊戲？會從開場劇情和新手區重新開始。",
    "infoGame": "開始新遊戲？",
    "infoReset": "背包、裝備、養成、任務、成就將重設。舊進度會先備份。",
    "note": "之後回到基地，可以在設定選單的「🎚️ 難度」分頁隨時換難度。",
    "cancel": "取消",
    "levels": {
      "baby": {
        "icon": "🍼",
        "name": "寶寶",
        "desc": "給身份認同為寶寶的你。"
      },
      "easy": {
        "icon": "🌱",
        "name": "簡單",
        "desc": "怪物比較少、比較弱。"
      },
      "normal": {
        "icon": "⚖️",
        "name": "普通",
        "desc": "原本設計的難度"
      },
      "hard": {
        "icon": "🔥",
        "name": "困難",
        "desc": "怪物更多、更硬、更痛，但獎勵也比較多"
      }
    }
  }
};

/* 菁英體（由怪物編輯器「⭐ 菁英體」匯出）：一般怪物的加強版（不是 BOSS），體型更大、更慢、更痛、更耐打。
   all＝所有怪物共用的倍率；each＝個別怪物要改的（只寫要改的那幾項，沒寫的照 all）。
   chance＝核心召喚的一般怪物直接變菁英體的機率（0～1）；營地被定時突襲時，小隊裡一定有一隻菁英體當隊長（js/elite-mob.js）。 */
const ELITE_SETTINGS_DEFAULT = {
  "all": {
    "chance": 0.03,
    "scale": 1.5,
    "slow": 1.3,
    "atk": 1.5,
    "hp": 2.5,
    "reward": 2
  },
  "each": {
    "lifeform": {
      "scale": 1.2
    },
    "milkfish_kid_small": {
      "off": true
    },
    "clownfish_small": {
      "off": true
    }
  }
};

/* ⏰ 營地定時突襲（由怪物編輯器「⏰ 突襲營地」匯出）：所有開了突襲的地圖共用的數字（js/camp-raid.js）。
   地圖編輯器只決定哪張地圖要突襲；地圖編輯器的數字格子空白＝照這裡。欄位說明在 js/monster-data.js 的 CAMP_RAID_FIELDS。 */
const CAMP_RAID_SETTINGS_DEFAULT = {
  "first": 5,
  "every": 25,
  "warn": 100,
  "batches": 13,
  "gap": 5,
  "trickle": 0.8,
  "near": 12,
  "far": 20,
  "loot": 2,
  "leaderLoot": 2,
  "batch": {
    "baby": [
      1,
      4
    ],
    "easy": [
      3,
      7
    ],
    "normal": [
      4,
      9
    ],
    "hard": [
      5,
      11
    ]
  },
  "leaderItems": [
    {
      "id": "firstaid",
      "qty": 1
    },
    {
      "id": "thermos",
      "qty": 1
    },
    {
      "id": "anomaly-firstaid",
      "qty": 1
    },
    {
      "id": "toolbox",
      "qty": 1
    },
    {
      "id": "almond-water",
      "qty": 1
    }
  ]
};
