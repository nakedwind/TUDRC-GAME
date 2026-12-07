# 大史萊姆 BOSS 的圖（js/big-slime.js 用）：拿原本的史萊姆圖（images/monster/Monster_Slime.png），造型不變、只換成紫黑色
# 用法：python tools/draw-big-slime.py
#   會產生 images/monster/big-slime/big_slime.png（原本史萊姆圖改了，要再跑一次）
# 身體是半透明的果凍（BODY_A），肚子裡的核心才看得到；外框、眼睛不透明。
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'images', 'monster', 'Monster_Slime.png')
OUT = os.path.join(ROOT, 'images', 'monster', 'big-slime', 'big_slime.png')
BODY_A = 210                      # 身體的不透明度（0～255）
OUTLINE = (20, 8, 30)             # 外框：接近黑的深紫
DARK, LIGHT = (34, 12, 54), (150, 92, 200)   # 身體最暗、最亮的顏色（照原圖的明暗套上去）

im = Image.open(SRC).convert('RGBA')
px = im.load()
W, H = im.size
# 先找出身體顏色的明暗範圍（不算外框、眼白、紅眼睛）
def kind(c):
    r, g, b, a = c
    if a == 0: return 'clear'
    if (r, g, b) == (255, 255, 255): return 'white'
    if r > 180 and g < 90: return 'red'
    if r + g + b < 150: return 'outline'
    return 'body'
lum = lambda c: .3 * c[0] + .59 * c[1] + .11 * c[2]
body = [lum(px[x, y]) for y in range(H) for x in range(W) if kind(px[x, y]) == 'body']
lo, hi = min(body), max(body)
out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
op = out.load()
for y in range(H):
    for x in range(W):
        c = px[x, y]; k = kind(c)
        if k == 'clear': continue
        if k == 'white': op[x, y] = (248, 228, 255, 255)        # 眼白帶一點紫
        elif k == 'red': op[x, y] = (255, 52, 110, 255)         # 眼睛：紅紫色
        elif k == 'outline': op[x, y] = OUTLINE + (255,)
        else:
            t = (lum(c) - lo) / max(1, hi - lo)
            t = t ** 1.15
            op[x, y] = tuple(round(DARK[i] + (LIGHT[i] - DARK[i]) * t) for i in range(3)) + (BODY_A,)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
out.save(OUT)
print('saved', OUT, out.size)
