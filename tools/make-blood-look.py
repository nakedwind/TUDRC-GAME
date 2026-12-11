# 在角色原本的圖上畫血，另存成「有血版本」（劇情角色欄位 look: "blood" 會用到，js/story-scene.js 的 lookSprites）。
# 熱可可事件01：溫特失控打人後，滿臉是血的雷德和路人哨兵。
#
# 做法：找出臉上皮膚顏色的像素 → 在皮膚上畫「額頭往下流的血」「鼻血」「臉頰上抹開的血」，衣服上再噴幾滴。
# 血的顏色跟柯林回憶的地上血漬同一組（js/story-kai-fx.js 的 drawFloorBlood）。
# 每個角色用固定的亂數，重跑結果一樣；畫好的圖之後可以直接用繪圖軟體再修（重跑會覆蓋，修過的話記得別再跑）。
#
# 產生的檔名：原本檔名後面加 -blood，例如 redA_0000_Front.png → redA_0000_Front-blood.png
# 另外產生路人哨兵倒在地上的圖 mobB_down-blood.png、mobbabC_down-blood.png（側面有血的圖轉 90 度躺平）。
# 用法：python tools/make-blood-look.py            → 全部重做（會蓋掉手修過的圖！）
#       python tools/make-blood-look.py mobbab_C   → 只做指定的角色資料夾（可以寫好幾個），指虎不動
from PIL import Image
import os, random, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOOD = (124, 28, 22, 255)       # 血
DARK = (89, 14, 5, 255)          # 暗一點的邊、乾掉的地方
WET = (163, 38, 28, 255)         # 剛流出來、比較亮的地方
# 要畫的角色：資料夾、檔名開頭、亂數種子
CHARS = [('red_A', 'redA_', 7), ('mob_B', 'mobB_', 11),
         ('mobbab_C', 'mobbabC_', 13)]   # 熱可可事件的「可疑的哨兵」（帽子壓得很低的路人哨兵）
ONLY = set(sys.argv[1:])   # 有寫資料夾名字就只做那幾個
if ONLY:
    CHARS = [c for c in CHARS if c[0] in ONLY]
# 要做有血版本的圖（背面看不到臉，不做）
FRAMES = ['0000_Front', '0001_Front-Walking01', '0002_Front-Walking02', '0003_Leftside', '0004_Leftside-walking01', '0005_Leftside-walking02',
          '0006_right-side', '0007_right-side-walking01', '0008_right-side-walking02', '0012_closeeyes03', '0013_closeeyes02', '0014_closeeyes01']


def is_skin(p):
    r, g, b, a = p
    return a > 200 and r > 200 and 150 < g < 235 and 120 < b < 215 and r - b > 25


def paint(im, seed, side):
    """side：0＝正面、-1＝面向左、1＝面向右（血的位置跟著臉轉）"""
    px = im.load()
    w, h = im.size
    skin = [(x, y) for y in range(20, 50) for x in range(w) if is_skin(px[x, y])]
    if not skin:
        return im
    xs = [x for x, _ in skin]; ys = [y for _, y in skin]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    skin_set = set(skin)
    cx = (x0 + x1) // 2 + side * 3
    rnd = random.Random(seed)

    def put(x, y, c, only_skin=True):
        if 0 <= x < w and 0 <= y < h and (not only_skin or (x, y) in skin_set):
            px[x, y] = c

    # 1. 額頭的傷往下流：從臉的最上面、偏一邊，流過眼睛旁邊到臉頰（2 像素寬，越下面越暗）
    fx = cx + (-5 if side >= 0 else 5)
    for y in range(y0, y1 - 1):
        wob = 1 if (y - y0) % 5 == 3 else 0
        put(fx + wob - 1, y, BLOOD)
        put(fx + wob, y, WET if y < y0 + 4 else BLOOD)
        put(fx + wob + 1, y, DARK)
    # 2. 鼻血：鼻子下面兩條流到下巴
    ny = y0 + int((y1 - y0) * .62)
    for y in range(ny, y1 + 1):
        put(cx - 1, y, BLOOD); put(cx, y, WET if y < ny + 2 else BLOOD); put(cx + 1, y, DARK if y > ny + 2 else BLOOD)
    for dx in range(-3, 4):   # 下巴積了一點
        put(cx + dx, y1, DARK if abs(dx) > 1 else BLOOD); put(cx + dx, y1 - 1, BLOOD if abs(dx) < 3 else DARK)
    # 3. 臉頰上抹開的血（另一邊）
    sx, sy = cx + (5 if side >= 0 else -5), y0 + int((y1 - y0) * .55)
    for dx in range(-3, 4):
        for dy in range(-2, 3):
            if abs(dx) + abs(dy) <= 3 and rnd.random() < .85:
                put(sx + dx, sy + dy, BLOOD if rnd.random() < .7 else DARK)
    # 4. 臉上零星的血點
    for _ in range(9):
        x, y = rnd.choice(skin)
        put(x, y, DARK)
    # 5. 衣服上（臉下面）噴幾滴，不限皮膚
    for _ in range(12):
        x = cx + rnd.randint(-8, 8); y = y1 + rnd.randint(3, 12)
        if 0 <= y < h and px[x, y][3] > 200:
            put(x, y, BLOOD if rnd.random() < .6 else DARK, only_skin=False)
    return im


for folder, prefix, seed in CHARS:
    d = os.path.join(root, 'images', 'character', folder)
    for f in FRAMES:
        src = os.path.join(d, prefix + f + '.png')
        if not os.path.exists(src):
            continue
        side = -1 if 'Leftside' in f else 1 if 'right-side' in f else 0
        im = paint(Image.open(src).convert('RGBA'), seed, side)   # 同一個角色用同一個種子：每張圖的血位置一樣，走路不會跳
        im.save(os.path.join(d, prefix + f + '-blood.png'))
    print('ok', folder)

# 路人哨兵倒在地上：側面（面向左）有血的圖順時針轉 90 度 → 頭朝右、臉朝上的側躺，腳底對齊原本站的位置
for folder, prefix, _ in CHARS:
    if not folder.startswith('mob'):
        continue
    d = os.path.join(root, 'images', 'character', folder)
    lie = Image.open(os.path.join(d, prefix + '0003_Leftside-blood.png')).rotate(-90, expand=True)
    bb = lie.getbbox()
    body = lie.crop(bb)
    out = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    out.alpha_composite(body, ((64 - body.width) // 2, 64 - 14 - body.height))   # 角色圖的腳底大約在下面 14 像素的地方
    out.save(os.path.join(d, prefix + 'down-blood.png'))
    print('ok down', folder)
if ONLY:
    sys.exit()

# 沾血的指虎：在使用者畫的小張指虎 images/character/winter_A/winterA_knuckles_item-small.png（40×40）上把一部分染紅、往下滴一點
# 劇情裡溫特手上拿的（每頁 carry），打完人之後換成這張 winterA_knuckles_item-small-blood.png
KN = os.path.join(root, 'images', 'character', 'winter_A', 'winterA_knuckles_item-small')
im = Image.open(KN + '.png').convert('RGBA')
px = im.load(); rnd = random.Random(5)
gold = [(x, y) for y in range(40) for x in range(40) if px[x, y][3] > 200 and px[x, y][0] > 120 and px[x, y][0] - px[x, y][2] > 40]   # 金色的部分（不含深色外框）
for x, y in gold:
    if rnd.random() < .5:
        px[x, y] = BLOOD if rnd.random() < .6 else DARK
for x, y in rnd.sample(gold, min(5, len(gold))):
    for dy in (1, 2):
        if y + dy < 40 and px[x, y + dy][3] < 50: px[x, y + dy] = DARK   # 指虎下緣滴下來一點
im.save(KN + '-blood.png')
print('ok knuckles', len(gold))
