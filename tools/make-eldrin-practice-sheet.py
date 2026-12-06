# -*- coding: utf-8 -*-
"""
做「寫滿艾德林名字的練習紙」（艾德林回憶04：阿瓦倫等艾德林回來的那幾天，一直在練寫他的名字）。

用法：在遊戲資料夾裡執行  python tools/make-eldrin-practice-sheet.py
用 images/回憶場景/word_eldrin.png（阿瓦倫手寫的注音「ㄞˋ ㄉㄜˊ ㄌㄧㄣˊ」）一行一行抄在橫線筆記紙上，
每一個都歪一點、大小不太一樣；最下面試著寫一次中文（word_eldrin_chinese.png，抖抖的）；角落有一塊腐蝕痕跡。
存成 images/回憶場景/word_eldrin_practice.png（像素放大 3 倍，劇情裡用「放大顯示一張圖」顯示）。
"""
import os, math, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'images', '回憶場景')
W, H, LINE, TOP = 300, 400, 44, 46      # 紙的寬高（原始像素）、橫線間距、第一條線的位置
SCALE = 3                               # 存檔時放大幾倍（保持像素風）


def ink(im, k=1.0):
    """把字變成鉛筆灰黑色；k＜1 寫得比較淡"""
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            a = px[x, y][3]
            if a:
                px[x, y] = (46, 47, 58, int(a * k))
    return im


def wobble(im, rnd, amp=1.6):
    """讓工整的字變成抖抖的手寫感：每一行左右錯開一點"""
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ph = rnd.uniform(0, 6)
    for y in range(im.height):
        dx = int(round(math.sin(y / 3.2 + ph) * amp))
        out.paste(im.crop((0, y, im.width, y + 1)), (dx, y))
    return out


def main():
    rnd = random.Random(19)
    page = Image.new('RGBA', (W, H), (255, 253, 246, 255))
    d = ImageDraw.Draw(page)
    for y in range(TOP, H, LINE):
        d.line([(0, y), (W, y)], fill=(201, 219, 239, 255))
    d.line([(26, 0), (26, H)], fill=(239, 176, 176, 255))   # 左邊的紅色邊線
    word = Image.open(os.path.join(SRC, 'word_eldrin.png')).convert('RGBA')
    rows = (H - TOP) // LINE
    for row in range(rows - 1):
        x = 32 + rnd.randint(-2, 4)
        while x < W - 60:
            s = rnd.uniform(.5, .66)
            w = word.resize((int(word.width * s), int(word.height * s)), Image.NEAREST)
            w = ink(w, rnd.uniform(.7, 1)).rotate(rnd.uniform(-7, 7), expand=True, resample=Image.NEAREST)
            y = TOP + row * LINE - w.height + 4 + rnd.randint(-3, 2)
            if x + w.width > W - 4:
                break
            page.alpha_composite(w, (x, max(0, y)))
            x += w.width + rnd.randint(2, 10)
    # 最後一行：試著寫中文，寫得抖抖的、旁邊被擦掉一次
    cn = Image.open(os.path.join(SRC, 'word_eldrin_chinese.png')).convert('RGBA')
    cn = wobble(ink(cn.resize((int(cn.width * .85), int(cn.height * .85)), Image.NEAREST), .9), rnd)
    y = TOP + (rows - 1) * LINE - cn.height + 4
    page.alpha_composite(cn, (40, y))
    smear = ink(cn.copy(), .25).rotate(-4, resample=Image.NEAREST)
    page.alpha_composite(smear, (40 + cn.width + 18, y + 2))
    # 右下角一塊腐蝕痕跡（他寫著寫著失控了）
    px = page.load()
    cx, cy, R = W - 30, H - 26, 30
    for yy in range(H):
        for xx in range(W):
            dd = math.hypot(xx - cx, (yy - cy) * 1.2) / (R * (0.75 + rnd.random() * 0.12))
            if dd < 1:
                p = px[xx, yy]
                k = .9 if dd < .5 else .65 if dd < .8 else .35
                c = (24, 10, 32) if dd < .5 else (58, 26, 74) if dd < .8 else (43, 18, 54)
                px[xx, yy] = tuple(int(p[i] + (c[i] - p[i]) * k) for i in range(3)) + (255,)
    for yy in range(H):            # 被腐蝕吃掉的紙角
        for xx in range(W):
            if math.hypot(xx - W, yy - H) < 16 + rnd.random() * 3:
                px[xx, yy] = (0, 0, 0, 0)
    page = page.resize((W * SCALE, H * SCALE), Image.NEAREST)
    out = os.path.join(SRC, 'word_eldrin_practice.png')
    page.save(out)
    print('存好了', out, page.size)


if __name__ == '__main__':
    main()
