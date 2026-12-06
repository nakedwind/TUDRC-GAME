# 產生蛇王落石的大張圖（原本 24×18 小碎石放大 5 倍會很粗，這裡直接畫 5 倍解析度）
# 用法：python tools/make-snake-rocks.py "images/破損建築"   → 產生 snake-rock-01～03.png
# 遊戲裡的用法在 js/final-fight.js 的 FF_FALL_ROCK_ART（mul＝畫的時候縮多少）
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw

OUT = sys.argv[1]
OUTLINE = (18, 16, 15)
TOP = [(0xd6,0xbc,0x9a),(0xcd,0xb2,0x90),(0xc4,0xa9,0x87),(0xb8,0x9d,0x7a),(0xa9,0x8e,0x6c)]
SIDE = [(0x86,0x77,0x62),(0x76,0x68,0x55),(0x6a,0x5d,0x4c),(0x5e,0x52,0x42),(0x50,0x45,0x37)]

def poly_mask(W, H, pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon(pts, fill=255); return np.array(im) > 0

def make(name, W, H, top_pts, depth, seed):
    rnd = random.Random(seed); np.random.seed(seed)
    pts = [(x * W, y * H) for x, y in top_pts]
    T = poly_mask(W, H, pts)
    S = np.zeros_like(T)
    # 側面：頂面往下推，越往下越往中間收（底部比較窄，才像石頭不像樹墩）
    tx = np.nonzero(T)[1]; mx = (tx.min() + tx.max()) / 2
    xi = np.arange(W)
    for d in range(depth + 1):
        k = 1 - .16 * (d / depth) ** 1.4
        src = np.clip(np.round(mx + (xi - mx) / k).astype(int), 0, W - 1)
        sh = T[:, src]; ok = (np.abs(xi - mx) / k) <= W
        if d: S[d:, :] |= sh[:H - d, :] & ok
        else: S |= T
    side = S & ~T
    img = np.zeros((H, W, 4), np.uint8)
    ys, xs = np.nonzero(T)
    cx, cy = xs.mean(), ys.mean(); rx = (xs.max() - xs.min()) / 2 + 1; ry = (ys.max() - ys.min()) / 2 + 1
    # 頂面：分成幾個切面（有稜角的石頭），每面亮暗不同；左上亮、右下暗；再撒石紋顆粒
    yy, xx = np.mgrid[:H, :W]
    seeds = [(rnd.uniform(xs.min(), xs.max()), rnd.uniform(ys.min(), ys.max())) for _ in range(7)]
    dist = np.stack([(xx - sx) ** 2 + ((yy - sy) * 1.3) ** 2 for sx, sy in seeds]); facet = dist.argmin(0)
    ftone = [rnd.uniform(-.9, .9) for _ in seeds]
    grad = (xx - cx) / rx * .7 + (yy - cy) / ry * .6
    noise = np.random.rand(H, W)
    shade = grad + np.array(ftone)[facet] + 1.6
    lvl = np.clip(np.round(shade), 0, 4).astype(int)
    for y, x in zip(ys, xs): img[y, x, :3] = TOP[lvl[y, x]]; img[y, x, 3] = 255
    # 切面交界：上側亮一條、下側暗一條（像稜線）
    for y, x in zip(ys, xs):
        if y + 1 < H and T[y + 1, x] and facet[y + 1, x] != facet[y, x]:
            hi, lo = (y, y + 1) if ftone[facet[y, x]] > ftone[facet[y + 1, x]] else (y + 1, y)
            img[hi, x, :3] = TOP[max(0, lvl[hi, x] - 1)]; img[lo, x, :3] = TOP[min(4, lvl[lo, x] + 1)]
    # 石紋顆粒：1～2 像素的亮點、暗點
    for _ in range(int(len(xs) * .06)):
        i = rnd.randrange(len(xs)); y, x = ys[i], xs[i]; d = rnd.choice([-1, -1, 1])
        c = TOP[int(np.clip(lvl[y, x] + d, 0, 4))]
        for dy, dx in ([(0, 0)] if rnd.random() < .6 else [(0, 0), (0, 1)]):
            if y + dy < H and x + dx < W and T[y + dy, x + dx]: img[y + dy, x + dx, :3] = c
    # 頂面邊緣：靠上、靠左的邊亮一圈，靠下的邊暗一圈（像石頭邊角）
    er = np.zeros_like(T); er[1:-1, 1:-1] = T[1:-1, 1:-1] & ~(T[:-2, 1:-1] & T[2:, 1:-1] & T[1:-1, :-2] & T[1:-1, 2:])
    for y, x in zip(*np.nonzero(er)):
        up = y > 0 and not T[y - 1, x]; left = x > 0 and not T[y, x - 1]
        img[y, x, :3] = TOP[0] if (up or left) else TOP[4]
    # 側面：照它掛在頂面哪一段邊下面決定亮暗（朝左的亮、朝右的暗），越下面越暗
    bottom = np.full(W, -1)
    for x in range(W):
        col = np.nonzero(T[:, x])[0]
        if len(col): bottom[x] = col.max()
    for y, x in zip(*np.nonzero(side)):
        b = bottom[x] if bottom[x] >= 0 else y
        slope = 0
        if 0 < x < W - 1 and bottom[x - 1] >= 0 and bottom[x + 1] >= 0: slope = (bottom[x + 1] - bottom[x - 1]) / 2
        v = 1.2 + slope * .9 + (x - cx) / rx * .9 + (y - b) / max(1, depth) * 1.2 + (noise[y, x] - .5) * .8
        img[y, x, :3] = SIDE[int(np.clip(round(v), 0, 4))]; img[y, x, 3] = 255
    sy_, sx_ = np.nonzero(side)
    for _ in range(int(len(sx_) * .07)):
        i = rnd.randrange(len(sx_)); y, x = sy_[i], sx_[i]
        cur = img[y, x, :3].tolist(); k = min(range(5), key=lambda j: sum(abs(a - b) for a, b in zip(SIDE[j], cur)))
        img[y, x, :3] = SIDE[int(np.clip(k + rnd.choice([-1, 1]), 0, 4))]
    # 側面的直條裂紋
    for _ in range(rnd.randint(3, 5)):
        x = rnd.randint(int(xs.min()) + 6, int(xs.max()) - 6)
        col = np.nonzero(side[:, x])[0]
        if len(col) < 4: continue
        y0, y1 = col.min() + 1, col.max() - rnd.randint(1, 4)
        for y in range(y0, y1):
            xx_ = x + (1 if rnd.random() < .2 else 0)
            if side[y, xx_]: img[y, xx_, :3] = SIDE[4]
            x = xx_
    # 頂和側中間的分界線
    for y, x in zip(*np.nonzero(side)):
        if y > 0 and T[y - 1, x]: img[y, x, :3] = (0x3e, 0x35, 0x2a)
    # 頂面的裂縫和小坑
    for _ in range(rnd.randint(2, 3)):
        x, y = rnd.uniform(cx - rx * .5, cx + rx * .5), rnd.uniform(cy - ry * .4, cy + ry * .4)
        a = rnd.uniform(0, math.pi * 2)
        for i in range(rnd.randint(8, 18)):
            a += rnd.uniform(-.6, .6); x += math.cos(a) * 1.2; y += math.sin(a) * 1.2
            ix, iy = int(x), int(y)
            if 0 <= iy < H - 1 and 0 <= ix < W and T[iy, ix] and T[iy + 1, ix]:
                img[iy, ix, :3] = (0x7a, 0x66, 0x50); img[iy + 1, ix, :3] = TOP[0]   # 裂縫下緣一點亮光
    for _ in range(rnd.randint(4, 7)):
        x, y = rnd.randint(int(xs.min()) + 5, int(xs.max()) - 5), rnd.randint(int(ys.min()) + 4, int(ys.max()) - 4)
        if T[y, x] and T[y + 1, x] and T[y, x + 1]:
            img[y, x, :3] = TOP[4]; img[y, x + 1, :3] = TOP[4]; img[y + 1, x, :3] = TOP[0]
    # 黑色外框（2 像素）
    A = img[:, :, 3] > 0
    for _ in range(2):
        grow = A.copy(); grow[1:] |= A[:-1]; grow[:-1] |= A[1:]; grow[:, 1:] |= A[:, :-1]; grow[:, :-1] |= A[:, 1:]
        ring = grow & ~A; img[ring, :3] = OUTLINE; img[ring, 3] = 255; A = grow
    # 裁掉多餘的透明邊，留 1 像素
    ys2, xs2 = np.nonzero(img[:, :, 3])
    img = img[max(0, ys2.min() - 1): ys2.max() + 2, max(0, xs2.min() - 1): xs2.max() + 2]
    Image.fromarray(img, 'RGBA').save(f'{OUT}/{name}.png')
    print(name, img.shape[1], img.shape[0])

def jag(pts, seed, amt=.025):
    r = random.Random(seed); out = []
    for i, (x, y) in enumerate(pts):
        out.append((x, y)); nx, ny = pts[(i + 1) % len(pts)]
        out.append(((x + nx) / 2 + r.uniform(-amt, amt), (y + ny) / 2 + r.uniform(-amt, amt)))   # 每段中間加一個凹凸點
    return out
# 三種形狀（頂面的多邊形，0～1；跟原本三張小碎石差不多的比例，但側面比較厚）
make('snake-rock-01', 124, 96, jag([(.10,.30),(.26,.10),(.55,.04),(.84,.14),(.93,.36),(.80,.52),(.46,.56),(.14,.48)], 1), 34, 11)
make('snake-rock-02', 152, 104, jag([(.05,.36),(.16,.12),(.44,.04),(.74,.08),(.95,.26),(.90,.48),(.62,.58),(.22,.56)], 2), 36, 22)
make('snake-rock-03', 142, 108, jag([(.08,.22),(.36,.05),(.70,.06),(.92,.26),(.85,.50),(.55,.60),(.22,.56),(.05,.40)], 3), 40, 33)
