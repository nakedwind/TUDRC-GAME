# 畫「把人綁在床上的醫療用束縛帶」：images/回憶場景/restraint_tied.png（80×96）
# 劇情裡躺在床上的角色，欄位 tied 選「束縛帶」（tied: "strap"）會把這張圖疊上去（js/story-scene.js 的 drawActor）。
# 圖的上緣對齊角色圖的上緣、左右置中；80 寬對應直向床（bed-vertical，80×160）的寬度，
# 三條米白色帆布帶（胸口、大腿、小腿）橫過整張床、兩端繞到床邊下面，中間有銀色金屬扣。
# 對齊的數字是照「直向床（毀壞）」tile_ruined_bed_vertical 的坐法（data/chairs.js：x 41、y 92）算的。
# 用法：python tools/draw-restraint.py（會順便輸出 restraint_preview.png：疊在床上的小阿瓦倫放大 6 倍，給人看效果用，不會進遊戲）
from PIL import Image
import os

W, H = 80, 96
OUTLINE = (52, 56, 66, 255)     # 帶子外框（深灰藍）
SHADOW = (150, 150, 140, 255)   # 帶子暗面
BASE = (206, 204, 190, 255)     # 帶子本色（米白帆布）
LIGHT = (236, 234, 222, 255)    # 帶子亮面
STITCH = (128, 126, 116, 255)   # 車縫線
M_OUT = (40, 44, 52, 255)       # 金屬扣外框
M_DARK = (120, 128, 140, 255)   # 金屬扣暗面
M_BASE = (176, 184, 196, 255)   # 金屬扣本色
M_LIGHT = (232, 238, 246, 255)  # 金屬扣反光

img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = img.load()


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c


def strap(y, x0, x1):
    """一條橫過身體的帶子：上下外框＋3 排帶身（亮、本色＋車縫線、暗），平平的，不像繩子會垂。"""
    for x in range(x0, x1 + 1):
        put(x, y - 1, OUTLINE)
        put(x, y, LIGHT)
        put(x, y + 1, STITCH if x % 3 == 0 else BASE)   # 中間一排虛線車縫
        put(x, y + 2, SHADOW)
        put(x, y + 3, OUTLINE)
    for yy in range(y - 1, y + 5):   # 兩端：帶子繞過床緣往下（深一點的顏色，像扣在床架上）
        put(x0 - 1, yy, OUTLINE)
        put(x1 + 1, yy, OUTLINE)
    for yy in range(y, y + 4):
        put(x0, yy, SHADOW)
        put(x1, yy, SHADOW)


def buckle(cx, y):
    """帶子中間的方形金屬扣（7×6），中間有一條扣舌。"""
    shape = [
        "OOOOOOO",
        "OLLBBDO",
        "OLOOODO",
        "OBOOODO",
        "OBBBDDO",
        "OOOOOOO",
    ]
    col = {'O': M_OUT, 'L': M_LIGHT, 'B': M_BASE, 'D': M_DARK}
    for j, row in enumerate(shape):
        for i, ch in enumerate(row):
            put(cx - 3 + i, y - 1 + j, col[ch])
    # 扣舌（中間那根）
    put(cx, y + 1, M_BASE)
    put(cx, y + 2, M_LIGHT)


# 三條帶子，左右都跟床墊一樣寬（床墊在圖裡 x 9～68）：胸口、大腿、小腿（棉被下面的位置）
X0, X1 = 9, 68
strap(49, X0, X1)
strap(58, X0, X1)
strap(80, X0, X1)
buckle(40, 49)
buckle(40, 58)
buckle(40, 80)

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'images', '回憶場景', 'restraint_tied.png')
img.save(out)

# 預覽：毀壞版直向床＋躺著的小阿瓦倫＋束縛帶，放大 6 倍（座標照遊戲：角色圖上緣＝床圖 y 46，角色中心＝床圖 x 41）
bed_path = os.path.join(root, 'images', '收容觀察室', '毀壞', 'bed-vertical-ruined.png')
kid_path = os.path.join(root, 'images', 'character', 'avarensmall_B', 'avarensmallB_0012_closeeyes03.png')
if os.path.exists(bed_path) and os.path.exists(kid_path):
    bg = Image.new('RGBA', (80, 160), (40, 40, 48, 255))
    bg.alpha_composite(Image.open(bed_path).convert('RGBA'))
    bg.alpha_composite(Image.open(kid_path).convert('RGBA'), (41 - 32, 46))
    bg.alpha_composite(img, (41 - 40, 46))
    bg.resize((80 * 6, 160 * 6), Image.NEAREST).save(os.path.join(root, 'restraint_preview.png'))
print('已輸出', out)
