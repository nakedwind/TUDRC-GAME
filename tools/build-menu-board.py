# 產生餐廳牆上「菜單」海報的小圖（地圖上看到的那張，120×80 像素）
#   images/scene-props/restaurant-menu-board.png
# 小圖上的菜色縮圖，是直接從 1F 餐廳三台打飯台的圖裡剪下來的（跟遊戲裡盤子的位置一樣，js/meal.js 的 MEAL.pans）。
# 走到海報前面按空白鍵看到的「大張菜單」不是這張圖：那張是遊戲當場照 js/meal.js 的 MEAL_DISHES 畫的，
# 所以改了菜名或加成，大張菜單會自動跟著變；只有換了打飯台的圖，才需要重新跑這支程式：
#   python tools/build-menu-board.py
# 想自己畫也可以：直接用自己畫的圖蓋掉 restaurant-menu-board.png 就好（同樣 120×80）。
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'images/scene-props/restaurant-menu-board.png'
# 1F 餐廳由左到右的三台打飯台（跟餐廳地圖上的擺法一樣）
COUNTERS = ['images/餐廳/restaurant-buffet-counter-03.png',
            'images/餐廳/restaurant-buffet-counter-01.png',
            'images/餐廳/restaurant-buffet-counter-02.png']
PANS = [(32, 22, 26, 24), (71, 22, 26, 24), (110, 22, 26, 24)]   # 三盤菜在打飯台圖上的位置（左、上、寬、高）

W, H = 120, 80
WOOD, WOOD_DARK, WOOD_LIGHT = (150, 98, 56, 255), (96, 60, 32, 255), (196, 138, 84, 255)
BOARD, BOARD_DARK = (44, 70, 58, 255), (34, 54, 45, 255)
CHALK = (236, 240, 226, 255)

img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
# 木框＋黑板
d.rectangle([0, 0, W - 1, H - 1], fill=WOOD_DARK)
d.rectangle([1, 1, W - 2, H - 2], fill=WOOD)
d.line([2, 2, W - 3, 2], fill=WOOD_LIGHT)
d.rectangle([4, 4, W - 5, H - 5], fill=BOARD_DARK)
d.rectangle([5, 5, W - 6, H - 6], fill=BOARD)

# 標題「菜單」
font = None
for f in ['C:/Windows/Fonts/msjhbd.ttc', 'C:/Windows/Fonts/msjh.ttc']:
    try: font = ImageFont.truetype(f, 12); break
    except OSError: pass
title = '菜 單'
tw = d.textlength(title, font=font)
d.text(((W - tw) / 2, 5), title, font=font, fill=CHALK)
d.line([40, 21, 80, 21], fill=(200, 210, 190, 255))

# 3×3 的菜色縮圖：一欄一台打飯台，旁邊兩條粉筆線代表菜名和加成
cell_w, top, row_h = 36, 24, 17
for col, file in enumerate(COUNTERS):
    src = Image.open(ROOT / file).convert('RGBA')
    sx, sy = src.width / 160, src.height / 80
    for row, (x, y, w, h) in enumerate(PANS):
        dish = src.crop((round((x + 1) * sx), round((y + 1) * sy), round((x + w - 4) * sx), round((y + h - 2) * sy))).resize((15, 14), Image.NEAREST)   # 內縮一點，不要剪到盤子的鐵邊
        cx, cy = 7 + col * cell_w, top + row * row_h
        img.alpha_composite(dish, (cx, cy))
        d.line([cx + 17, cy + 4, cx + 30, cy + 4], fill=CHALK)
        d.line([cx + 17, cy + 9, cx + 26, cy + 9], fill=(255, 214, 122, 255))   # 加成那行用黃色粉筆

img.save(OUT)
print('已產生', OUT.relative_to(ROOT))
