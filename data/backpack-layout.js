/* ===== 背包版面（由「🎒 背包編輯器」匯出，整段覆蓋即可）=====
   elements：每個可以調整的區域／圖片／文字 → { x, y：位移（像素）, w, h：寬高（像素）, font：字級, align：文字對齊 }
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
      "size": 60
    },
    "item:anomaly-key": {
      "size": 24
    },
    "item:graffiti": {
      "x": -4,
      "y": 3
    },
    "tab:key": {
      "x": -8,
      "y": -4
    },
    "text.hint": {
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
      "w": 150,
      "h": 16,
      "align": "center"
    },
    "text.freeNote": {
      "align": "center"
    },
    "text.gearNote": {
      "align": "center"
    },
    "text.desc": {
      "y": -36,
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
      "font": 20
    },
    "panel.battery": {
      "w": 191
    },
    "detailImg:battery": {
      "size": 59
    },
    "text.batteryLabel": {
      "font": 15,
      "align": "center"
    },
    "text.batteryCount": {
      "font": 13,
      "align": "center"
    },
    "btn.use": {
      "x": -3,
      "y": 5,
      "w": 185,
      "h": 40,
      "align": "center"
    },
    "btn.drop": {
      "y": -15,
      "align": "center"
    },
    "btn.dropQty": {
      "y": -15,
      "w": 69,
      "font": 13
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
    "item:little-noodles": {
      "y": -3
    },
    "item:corn-snack": {
      "y": 3
    },
    "panel.grid": {
      "x": 6
    }
  },
  "texts": {
    "text.dragNote": "也可以在彈匣格來回拖曳"
  }
};
