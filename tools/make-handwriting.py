# 把一段字做成「手寫」的圖（不用標楷體）：劇情裡的紙條、便條，用每頁 paper 填圖片路徑＋paperInstant 整段一次出現。
#
# 做法：用細的黑體（微軟正黑體 Light）一個字一個字畫，每個字：
#   ・歪一點（左右各幾度）、大小不太一樣、有的扁一點有的瘦一點
#   ・不在同一條線上（上下飄）、字距忽大忽小
# 畫完整張再「抖」一下（每一點都照波浪稍微挪開），筆畫就會像原子筆寫的、不會直挺挺的。
# 墨水是偏藍的深灰（原子筆）。每段字用固定的亂數，重跑結果一樣。
#
# 要加新的紙條：在下面 NOTES 加一行（檔名、內容、亂數種子），再執行  python tools/make-handwriting.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math, random

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = r'C:\Windows\Fonts\msjhl.ttc'   # 微軟正黑體 Light（細，像原子筆）
SIZE = 64          # 每個字畫多大（像素）
INK = (38, 46, 78)  # 原子筆的顏色
NOTES = [
    # 熱可可事件01-1：哨兵壓在咖啡杯下的紙條
    ('images/回憶場景/note_sentinel.png', '部隊長今天開了三場會，\n辛苦了。', 3),
]


def glyph(ch, font, rnd):
    """畫一個字，回傳（圖、這個字佔的寬度）"""
    pad = SIZE // 2
    im = Image.new('L', (SIZE + pad * 2, SIZE + pad * 2), 0)
    d = ImageDraw.Draw(im)
    d.text((pad, pad), ch, font=font, fill=255)
    sx, sy = rnd.uniform(.88, 1.06), rnd.uniform(.9, 1.08)   # 扁一點／瘦一點
    im = im.resize((int(im.width * sx), int(im.height * sy)), Image.BICUBIC)
    im = im.rotate(rnd.uniform(-6, 6), resample=Image.BICUBIC, expand=True)   # 歪一點
    adv = SIZE * sx * (.62 if ch in '，。、！？' else rnd.uniform(.9, 1.02))   # 標點佔得比較少
    return im, adv


def wobble(im, rnd, amp=1.8):
    """整張抖一下：每一列左右挪、每一欄上下挪（像手在抖），筆畫就不會是直線"""
    w, h = im.size
    src, out = im.load(), Image.new('L', im.size, 0)
    dst = out.load()
    p1, p2 = rnd.uniform(0, 6), rnd.uniform(0, 6)
    for y in range(h):
        dx = math.sin(y / 9 + p1) * amp + math.sin(y / 3.7 + p2) * amp * .35
        for x in range(w):
            dy = math.sin(x / 11 + p2) * amp * .8
            sx, sy = int(x - dx), int(y - dy)
            if 0 <= sx < w and 0 <= sy < h:
                dst[x, y] = src[sx, sy]
    return out


def make(path, text, seed):
    rnd = random.Random(seed)
    font = ImageFont.truetype(FONT, SIZE)
    lines = text.split('\n')
    W = int(SIZE * (max(len(l) for l in lines) + 2))
    H = int(SIZE * 1.5 * len(lines) + SIZE)
    sheet = Image.new('L', (W, H), 0)
    for li, line in enumerate(lines):
        x = SIZE * .5 + rnd.uniform(0, SIZE * .3) + li * SIZE * .35   # 第二行稍微往右（隨手寫的）
        base = SIZE * .3 + li * SIZE * 1.5
        for ch in line:
            g, adv = glyph(ch, font, rnd)
            y = base + rnd.uniform(-5, 5) + (x / W) * 6   # 越寫越往下斜一點
            sheet.paste(Image.new('L', g.size, 255), (int(x - SIZE * .5), int(y - SIZE * .5)), g)
            x += adv + rnd.uniform(-3, 4)
    sheet = wobble(sheet, rnd).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6))   # 筆畫加粗成原子筆的粗細（每個字一樣粗），邊緣柔一點
    bb = sheet.getbbox()
    sheet = sheet.crop((bb[0] - 8, bb[1] - 8, bb[2] + 8, bb[3] + 8))
    out = Image.new('RGBA', sheet.size, INK + (0,))
    out.putalpha(sheet.point(lambda v: min(255, int(v * 1.25))))
    out.save(os.path.join(root, path))
    print('ok', path, out.size)


for p, t, s in NOTES:
    make(p, t, s)
