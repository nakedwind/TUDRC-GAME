# 回憶之門：把後室木門（images/background/Back-room-door-v2.png）換顏色，存成每個人自己的門圖。
# 做法：每個像素保留原本的明暗，只把顏色換成指定的顏色（深色的門框、門把一樣是深色）。
# 用法：python tools/recolor-memory-door.py            → 產生下面 COLORS 裡全部的門
#       要新增一個人：在 COLORS 加一行「檔名: (R, G, B)」，顏色＝門板主要那一塊的顏色。
import colorsys, os, sys
from PIL import Image

SRC = 'images/background/Back-room-door-v2.png'
OUT = 'images/background/memory-doors'
BASE = (208, 192, 103)   # 原本門板主要的顏色（土黃）
COLORS = {
    'memory-door-eldrin': (200, 224, 140),   # 艾德林：淡黃綠色
    'memory-door-red':    (222, 120, 112),   # 雷德：淡一點的紅色
    'memory-door-winter': (84, 128, 204),    # 溫特：藍色
    'memory-door-avaren': (84, 84, 90),      # 阿瓦倫：灰黑色
    'memory-door-col':    (234, 216, 160),   # 柯林：米黃色
}

def recolor(target):
    im = Image.open(SRC).convert('RGBA')
    bh, bl, bs = colorsys.rgb_to_hls(*[v / 255 for v in BASE])
    th, tl, ts = colorsys.rgb_to_hls(*[v / 255 for v in target])
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            # 亮度：照原本跟門板主色的比例換算（主色那塊剛好變成指定顏色）
            nl = min(1, l / bl * tl) if l <= bl else tl + (l - bl) / (1 - bl) * (1 - tl)
            ns = min(1, s / bs * ts) if bs else ts
            nr, ng, nb = colorsys.hls_to_rgb(th, nl, ns)
            px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return im

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, rgb in COLORS.items():
        recolor(rgb).save(os.path.join(OUT, name + '.png'))
        print('已產生', os.path.join(OUT, name + '.png'))
