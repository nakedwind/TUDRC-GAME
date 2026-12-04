# -*- coding: utf-8 -*-
"""
做「毀壞版收容觀察室」的素材圖（艾德林回憶04：阿瓦倫失控後的房間）。

用法：在遊戲資料夾裡執行  python tools/make-ruined-containment.py
會讀原本的素材圖，加上阿瓦倫的腐蝕痕跡（暗紫色、邊緣被吃掉）、玻璃裂痕、倒下的東西，
存到 images/收容觀察室/毀壞/ 資料夾（檔名後面加 -ruined）。每次執行結果都一樣（亂數有固定種子）。

顏色跟遊戲裡阿瓦倫攻擊的腐蝕一樣（js/attack-fx.js 的 SCORCH.styles.corrosion）。
想要更嚴重或更輕：改下面 JOBS 裡每張圖的 blobs（腐蝕塊數）、holes（被吃穿的洞數）。
"""
import os, math, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'images', '收容觀察室', '毀壞')

# 腐蝕的顏色（中心 → 邊緣），跟遊戲一樣
C0, C1, C2 = (10, 4, 14), (24, 10, 32), (58, 26, 74)
HALO, GLOW = (43, 18, 54), (155, 79, 208)


def mix(a, b, k):
    return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))


def corrode(im, rnd, blobs=3, holes=0, size=(6, 14), tall=1.0, area=None):
    """在圖上不透明的地方加腐蝕塊；holes＝從邊緣吃穿的洞（變透明，邊上一圈焦黑）。
    tall：腐蝕塊的高寬比（牆上往下流的痕跡用 2～3）；area：只在這個範圍 (x0,y0,x1,y1) 裡放。"""
    w, h = im.size
    px = im.load()
    opaque = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 40 and (not area or (area[0] <= x < area[2] and area[1] <= y < area[3]))]
    if not opaque:
        return im
    spots = []
    for i in range(blobs + holes):
        cx, cy = rnd.choice(opaque)
        r = rnd.uniform(*size)
        spots.append((cx, cy, r, i >= blobs))
    # 用 2px 一格的雜訊，讓邊緣是像素風的鋸齒，不是平滑的圓
    noise = {}
    def nz(x, y):
        k = (x // 2, y // 2)
        if k not in noise:
            noise[k] = rnd.random()
        return noise[k]
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] == 0:
                continue
            best = 9
            hole = False
            for cx, cy, r, ho in spots:
                d = math.hypot((x - cx), (y - cy) / tall) / (r * (0.75 + nz(x, y) * 0.5))
                if d < best:
                    best, hole = d, ho
            if best >= 1:
                continue
            rgb = p[:3]
            if hole and best < 0.55:
                px[x, y] = (0, 0, 0, 0)          # 被吃穿
                continue
            if hole and best < 0.75:
                px[x, y] = C0 + (255,)           # 洞邊焦黑
                continue
            if best < 0.45:
                c = mix(rgb, mix(C0, C1, nz(x + 7, y)), 0.88)
            elif best < 0.75:
                c = mix(rgb, C2, 0.72)
            else:
                c = mix(rgb, HALO, 0.42)
            if 0.7 < best < 0.85 and nz(x + 3, y + 5) > 0.86:
                c = mix(c, GLOW, 0.6)            # 邊緣零星的紫色微光
            px[x, y] = c + (p[3],)
    return im


def crack(im, rnd, starts, length=(10, 26), branches=3, area=None):
    """玻璃裂痕：從撞擊點往外歪歪扭扭的亮線，旁邊一條暗線當陰影。"""
    w, h = im.size
    px = im.load()
    d = ImageDraw.Draw(im)
    def line(x, y, ang, n, depth):
        for _ in range(n):
            nx = x + math.cos(ang) * 3
            ny = y + math.sin(ang) * 3
            if area and not (area[0] <= nx < area[2] and area[1] <= ny < area[3]):
                return
            if not (0 <= nx < w and 0 <= ny < h) or px[int(nx), int(ny)][3] < 40:
                return
            d.line([(x + 1, y + 1), (nx + 1, ny + 1)], fill=(30, 38, 48, 170))
            d.line([(x, y), (nx, ny)], fill=(236, 246, 255, 235))
            x, y = nx, ny
            ang += rnd.uniform(-0.45, 0.45)
            if depth < 2 and rnd.random() < 0.12:
                line(x, y, ang + rnd.choice([-1, 1]) * rnd.uniform(0.6, 1.2), n // 2, depth + 1)
    for sx, sy in starts:
        for i in range(branches + rnd.randint(0, 2)):
            line(sx, sy, rnd.uniform(0, math.tau), rnd.randint(*length) // 3, 0)
        d.rectangle([sx - 1, sy - 1, sx + 1, sy + 1], fill=(240, 248, 255, 240))
    return im


def tipped(im, ang):
    """倒下的東西：轉 90 度，貼在地上。"""
    return im.rotate(ang, expand=True, resample=Image.NEAREST)


def load(rel):
    return Image.open(os.path.join(ROOT, rel)).convert('RGBA')


def save(im, name):
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, name))
    print('存好了', name, im.size)


def main():
    rnd = random.Random(20261204)
    # 玻璃門：中間兩片玻璃（js/story-scene.js 的 DOOR_PANELS：x70～130、y37～120）滿是裂痕，門框被腐蝕
    im = load('images/收容觀察室/containment-glass-door.png')
    corrode(im, rnd, blobs=5, holes=1, size=(5, 11))
    crack(im, rnd, [(86, 62), (112, 88), (95, 104)], length=(12, 30), branches=4, area=(70, 37, 130, 120))
    save(im, 'containment-glass-door-ruined.png')
    # 床：床單、床墊被腐蝕，床尾被吃掉一角
    im = load('images/宿舍/bed-vertical.png')
    corrode(im, rnd, blobs=6, holes=2, size=(7, 15))
    save(im, 'bed-vertical-ruined.png')
    # 桌子、高櫃、設備櫃、醫療推車：腐蝕塊＋被吃穿的洞
    for src, name, b, ho in [('images/收容觀察室/containment-table.png', 'containment-table-ruined.png', 4, 1),
                             ('images/收容觀察室/containment-tall-cabinet.png', 'containment-tall-cabinet-ruined.png', 4, 1),
                             ('images/收容觀察室/containment-equipment-cabinets.png', 'containment-equipment-cabinets-ruined.png', 5, 2),
                             ('images/收容觀察室/containment-medical-monitor-cart.png', 'containment-medical-monitor-cart-ruined.png', 3, 1)]:
        save(corrode(load(src), rnd, blobs=b, holes=ho), name)
    # 牆面：往下流的腐蝕痕跡
    for i in range(3):
        save(corrode(load('images/收容觀察室/containment-wall.png'), rnd, blobs=2 + i, holes=0, size=(5, 9), tall=2.6), f'containment-wall-ruined-{i + 1}.png')
    # 地板：三種輕重不同的腐蝕地板（擺的時候混著用，才不會看起來一模一樣）
    for i, (b, s) in enumerate([(1, (8, 14)), (2, (6, 11)), (1, (12, 20))]):
        save(corrode(load('images/收容觀察室/containment-floor-tile.png'), rnd, blobs=b, holes=0, size=s), f'containment-floor-tile-ruined-{i + 1}.png')
    # 折疊椅：一張還站著但被腐蝕，一張倒在地上
    chair = load('images/餐廳/restaurant-folding-chair-back.png')
    save(corrode(chair.copy(), rnd, blobs=2, holes=0, size=(5, 9)), 'folding-chair-back-ruined.png')
    save(corrode(tipped(chair, 90), rnd, blobs=2, holes=0, size=(5, 9)), 'folding-chair-fallen.png')
    # 桌燈倒下、書被腐蝕散掉、監視器壞掉
    save(tipped(load('images/宿舍/desk-lamp.png'), -90), 'desk-lamp-fallen.png')
    save(corrode(load('images/應變中心/book-stack.png'), rnd, blobs=2, holes=1, size=(4, 8)), 'book-stack-ruined.png')
    save(corrode(load('images/應變中心/security-camera.png'), rnd, blobs=1, holes=1, size=(4, 7)), 'security-camera-ruined.png')


if __name__ == '__main__':
    main()
