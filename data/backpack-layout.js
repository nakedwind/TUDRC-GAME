/* ===== 背包版面（由「🎒 背包編輯器」匯出，整段覆蓋即可）=====
   elements：每個可以調整的區域／圖片／文字 → { x, y：位移（像素）, w, h：寬高（像素）, size：圖片大小（寬）, rot：圖片斜度（度，負數＝逆時針）, font：字級, align：文字對齊 }
   texts：改過的介面文字（分頁、標題、按鈕…）
   沒寫在這裡的就照原本的樣子。套用的程式在 js/backpack-layout.js。 */
const BACKPACK_LAYOUT = {
  "elements": {
    "item:banana": {
      "x": 3,
      "y": 4,
      "size": 60
    },
    "item:grilled-banana": {
      "x": 3,
      "size": 80
    },
    "item:burning-key": {
      "size": 46
    },
    "item:pure-key": {
      "size": 46
    },
    "item:warm-key": {
      "size": 46
    },
    "item:black-key": {
      "size": 46
    },
    "item:power-key": {
      "size": 46
    },
    "item:devotion-key": {
      "size": 46
    },
    "item:quiet-key": {
      "size": 46
    },
    "item:spirit-key": {
      "size": 46
    },
    "item:regret-key": {
      "size": 46
    },
    "item:storage-locker-key": {
      "size": 50
    },
    "item:anomaly-key": {
      "size": 20
    },
    "item:graffiti": {
      "y": 3,
      "size": 31
    },
    "text.hint": {
      "y": 8,
      "align": "center"
    },
    "text.useNote": {
      "y": 25,
      "align": "center"
    },
    "text.dropNote": {
      "align": "center"
    },
    "text.dragNote": {
      "x": 15,
      "y": -38,
      "w": 150,
      "h": 16,
      "align": "center"
    },
    "text.freeNote": {
      "align": "center"
    },
    "text.gearNote": {
      "x": 35,
      "y": -40,
      "w": 140,
      "align": "center"
    },
    "text.desc": {
      "x": 8,
      "y": -22,
      "w": 349,
      "h": 84,
      "font": 15,
      "align": "left"
    },
    "item:tea": {
      "y": -3,
      "size": 65
    },
    "item:sarsaparilla": {
      "size": 65
    },
    "item:asparagus-juice": {
      "size": 65
    },
    "item:vegetable-juice": {
      "size": 65
    },
    "item:pure-tea": {
      "size": 65
    },
    "item:water": {
      "size": 65
    },
    "item:cola": {
      "size": 65
    },
    "item:shrimp-snack": {
      "size": 65
    },
    "item:spicy-snack": {
      "size": 65
    },
    "item:cream-puff": {
      "size": 65
    },
    "item:fish-snack": {
      "size": 65
    },
    "item:oyster-omelet": {
      "y": -3,
      "size": 65
    },
    "item:milk-tea": {
      "size": 65
    },
    "item:tomato-soda": {
      "size": 65
    },
    "item:battery": {
      "size": 45
    },
    "item:backroom-door-key": {
      "size": 18
    },
    "item:black-shard": {
      "size": 43
    },
    "item:power-shard": {
      "size": 45
    },
    "item:devotion-shard": {
      "size": 45
    },
    "item:adrenaline": {
      "size": 15
    },
    "item:charm": {
      "size": 50
    },
    "item:firstaid": {
      "size": 60
    },
    "item:anomaly-firstaid": {
      "size": 60
    },
    "item:youyou-card": {
      "size": 65
    },
    "text.cellCount": {
      "x": -1,
      "y": 1,
      "w": 32,
      "h": 16,
      "font": 10
    },
    "item:gear:headlamp": {
      "y": 4,
      "size": 65
    },
    "item:gear:sneakers": {
      "y": 3
    },
    "item:gear:fireboots": {
      "y": 3
    },
    "item:gear:vest": {
      "y": 6,
      "size": 55
    },
    "text.equipTitle": {
      "font": 18,
      "align": "center"
    },
    "detailImg:thermos": {
      "x": 2
    },
    "img.bagIcon": {
      "size": 30
    },
    "text.name": {
      "x": 8,
      "y": 16,
      "font": 18
    },
    "panel.battery": {
      "w": 175,
      "h": 64
    },
    "detailImg:battery": {
      "size": 59
    },
    "text.batteryLabel": {
      "y": -1,
      "font": 13,
      "align": "center"
    },
    "text.batteryCount": {
      "font": 13,
      "align": "center"
    },
    "btn.use": {
      "x": 24,
      "y": 8,
      "w": 150,
      "h": 40
    },
    "btn.gunUse": {
      "x": 35,
      "y": 93,
      "w": 140,
      "h": 40
    },
    "btn.drop": {
      "x": 26,
      "y": -15,
      "w": 82,
      "align": "center"
    },
    "btn.dropQty": {
      "x": 24,
      "y": -15,
      "w": 60,
      "font": 13
    },
    "item:little-noodles": {
      "y": -3
    },
    "item:corn-snack": {
      "y": 3
    },
    "panel.grid": {
      "x": 6
    },
    "btn.bulletDrop": {
      "y": -15,
      "align": "center"
    },
    "btn.bulletQty": {
      "y": -15,
      "w": 69,
      "font": 13
    },
    "item:gear:w:sniper": {
      "x": 6,
      "y": 4,
      "size": 111,
      "rot": -15
    },
    "chest:gear:w:sniper": {
      "y": 3,
      "size": 88
    },
    "detailImg:gear:w:sniper": {
      "size": 97
    },
    "item:gear:w:pistol": {
      "x": 23,
      "y": -11,
      "size": 75
    },
    "text.gunLv": {
      "x": 5,
      "y": 5
    },
    "panel.weaponRow": {
      "h": 135
    },
    "text.gunName": {
      "x": 4,
      "y": 10
    },
    "box.gunGlow": {
      "x": 4
    },
    "text.bulletTitle": {
      "x": 3,
      "y": -2,
      "font": 13
    },
    "text.bulletHint": {
      "y": -2,
      "font": 12
    },
    "box.detailImage": {
      "y": 22,
      "w": 110,
      "h": 110
    },
    "text.catTag": {
      "x": 5,
      "y": 16
    },
    "text.effectTag": {
      "y": 16
    },
    "text.gearStatLabel": {
      "y": -7,
      "font": 12
    },
    "text.gearStatValue": {
      "y": -7,
      "font": 14
    },
    "text.slotLv": {
      "w": 37,
      "h": 23,
      "font": 11
    },
    "text.gearName": {
      "x": 8,
      "y": 16
    },
    "text.wornTag": {
      "y": 16
    },
    "item:egg": {
      "y": 4,
      "size": 35
    },
    "item:eye-drops": {
      "y": 1,
      "size": 60
    },
    "item:almond-water": {
      "y": 2,
      "size": 65
    },
    "item:milkfish-belly": {
      "y": 4,
      "size": 60
    },
    "item:grilled-milkfish-belly": {
      "y": 4,
      "size": 60
    },
    "item:sashimi": {
      "y": 4,
      "size": 65
    },
    "item:grilled-fish-slice": {
      "y": 4,
      "size": 65
    },
    "item:roasted-egg": {
      "y": 4,
      "size": 35
    },
    "detailImg:roasted-egg": {
      "size": 50
    },
    "detailImg:egg": {
      "size": 50
    },
    "btn.magLoad": {
      "y": 32
    },
    "text.otherTag": {
      "y": 16
    },
    "btn.magUnload": {
      "y": 33,
      "font": 14
    },
    "text.helmetBatteryLabel": {
      "x": -12,
      "y": -1,
      "font": 13,
      "align": "center"
    },
    "panel.helmetBattery": {
      "y": -7,
      "h": 43
    },
    "text.magName": {
      "y": 3
    },
    "text.magCount": {
      "h": 14,
      "font": 10,
      "align": "center"
    },
    "img.doll": {
      "size": 135
    },
    "item:bullet:knock": {
      "size": 65
    },
    "item:bullet:tranq": {
      "size": 75
    },
    "item:bullet:split": {
      "size": 70
    },
    "item:bullet:flash": {
      "size": 75
    },
    "item:bullet:incendiary": {
      "size": 75
    },
    "detailImg:anomaly-key": {
      "size": 25
    },
    "detailImg:storage-locker-key": {
      "size": 70
    },
    "slotGun:gear:w:pistol": {
      "size": 54
    },
    "text.gunNote": {
      "y": 10,
      "align": "center"
    },
    "btn.gearOff": {
      "x": 35,
      "y": 93,
      "w": 140,
      "font": 15
    },
    "btn.gearEquip": {
      "x": 35,
      "y": 58,
      "w": 140
    },
    "btn.gearScrap": {
      "x": 35,
      "y": 52,
      "w": 140,
      "align": "center"
    },
    "text.descArmor": {
      "x": 8,
      "y": -22,
      "w": 355,
      "h": 48,
      "font": 15,
      "align": "left"
    },
    "btn.gearAcc1": {
      "x": 35,
      "y": 30,
      "w": 140,
      "h": 25,
      "font": 13
    },
    "btn.gearAcc2": {
      "x": 35,
      "y": 14,
      "w": 140,
      "h": 25,
      "font": 13
    },
    "btn.gearAcc3": {
      "x": 35,
      "y": -2,
      "w": 140,
      "h": 25,
      "font": 13
    },
    "btn.gearScrapAcc": {
      "x": 35,
      "y": -22,
      "w": 140,
      "align": "center"
    },
    "panel.detail": {
      "h": 180
    },
    "detailImg:gear:lamphelmet": {
      "y": -10
    },
    "detailImg:gear:vest_light": {
      "y": -2
    },
    "detailImg:gear:vest": {
      "y": -1
    },
    "detailImg:gear:helmet": {
      "y": -1
    },
    "detailImg:gear:scope": {
      "y": -3
    },
    "detailImg:gear:vest_heavy": {
      "y": -1
    },
    "detailImg:gear:sneakers": {
      "y": -1
    },
    "detailImg:gear:fireboots": {
      "y": -1
    },
    "detailImg:gear:headlamp": {
      "y": -1
    },
    "detailImg:gear:bracelet": {
      "y": -5
    },
    "detailImg:gear:radio": {
      "y": -5
    },
    "detailImg:gear:detector": {
      "y": -7
    },
    "detailImg:gear:navrecorder": {
      "y": -5
    },
    "detailImg:gear:gloves": {
      "y": -5
    },
    "detailImg:gear:pouch": {
      "x": 2,
      "y": -9
    },
    "text.cellName": {
      "font": 13
    },
    "panel.gearStats": {
      "w": 355
    },
    "detailImg:gear:lamphelmet#1": {
      "y": -10
    },
    "detailImg:gear:vest_light#2": {
      "y": -2
    },
    "detailImg:gear:vest_light#28": {
      "y": -2
    },
    "detailImg:gear:vest_light#42": {
      "y": -2
    },
    "detailImg:gear:vest#45": {
      "y": -1
    },
    "detailImg:gear:vest_light#44": {
      "y": -1
    },
    "detailImg:gear:helmet#37": {
      "y": -1
    },
    "detailImg:charm": {
      "x": 5,
      "y": -2,
      "size": 70
    }
  },
  "texts": {
    "text.dragNote": "也可以在彈匣格來回拖曳"
  }
};
