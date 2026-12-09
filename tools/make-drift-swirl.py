# 產生「漂流」用的灰色漩渦圖 images/回憶場景/drift_swirl.png（阿瓦倫的夢04，js/story-drift.js 用）
# 用法：python -X utf8 tools/make-drift-swirl.py （要先 pip install numpy pillow）
# 想換紋路：改下面的 rng 種子（default_rng 裡的數字）、twist（中心轉幾圈）、stripes 的 sin 頻率（紋路粗細）
import numpy as np
from PIL import Image
W, H = 1024, 768
rng = np.random.default_rng(7)
def value_noise(shape, cells):
    gh, gw = cells
    g = rng.random((gh, gw))   # 週期性：最後一格接回第一格，整張圖上下左右可以無縫接起來
    y = np.linspace(0, gh, shape[0], endpoint=False); x = np.linspace(0, gw, shape[1], endpoint=False)
    yi = y.astype(int); xi = x.astype(int); yf = y - yi; xf = x - xi
    sy = yf * yf * (3 - 2 * yf); sx = xf * xf * (3 - 2 * xf)
    y1 = (yi + 1) % gh; x1 = (xi + 1) % gw
    a = g[yi][:, xi]; b = g[yi][:, x1]; c = g[y1][:, xi]; d = g[y1][:, x1]
    top = a + (b - a) * sx[None, :]; bot = c + (d - c) * sx[None, :]
    return top + (bot - top) * sy[:, None]
def sample(field, X, Y):   # 雙線性取樣（座標包回來，邊緣連續）
    h, w = field.shape
    X = np.mod(X, w); Y = np.mod(Y, h)
    x0 = X.astype(int) % w; y0 = Y.astype(int) % h; fx = X - np.floor(X); fy = Y - np.floor(Y)
    x1 = (x0 + 1) % w; y1 = (y0 + 1) % h
    return (field[y0, x0] * (1 - fx) + field[y0, x1] * fx) * (1 - fy) + (field[y1, x0] * (1 - fx) + field[y1, x1] * fx) * fy
def fbm(oct=6, base=(3, 4)):
    f = np.zeros((H, W)); amp = 1; tot = 0
    for o in range(oct):
        f += amp * value_noise((H, W), (base[0] * 2 ** o, base[1] * 2 ** o)); tot += amp; amp *= .5
    return f / tot
n1, n2, n3, n4 = fbm(), fbm(), fbm(), fbm(5, (2, 3))
yy, xx = np.mgrid[0:H, 0:W].astype(float)
# 中心漩渦：越靠近中心轉越多
cx, cy = W * .48, H * .52
dx, dy = xx - cx, yy - cy; r = np.hypot(dx, dy); ang = np.arctan2(dy, dx)
twist = 4.2 * np.exp(-r / (W * .32))
X = cx + r * np.cos(ang + twist); Y = cy + r * np.sin(ang + twist)
# 兩次座標扭曲，做出流動感
q1 = sample(n1, X, Y); q2 = sample(n2, X + 180, Y + 90)
X2 = X + (q1 - .5) * 420; Y2 = Y + (q2 - .5) * 420
r1 = sample(n3, X2, Y2); r2 = sample(n1, X2 + 300, Y2 - 200)
X3 = X2 + (r1 - .5) * 260; Y3 = Y2 + (r2 - .5) * 260
v = sample(n4, X3, Y3)
# 做成一條一條的細紋（像攪開的墨水），再壓成深灰
stripes = .5 + .5 * np.sin(v * 70 + r1 * 9)
fine = .5 + .5 * np.sin(v * 190 + r2 * 14)
stripes = stripes ** 3 * .75 + fine ** 6 * .35
val = .045 + .2 * stripes + .04 * (v - .5)
vig = 1 - .35 * np.clip(r / (W * .7), 0, 1) ** 2   # 邊緣稍暗
val = np.clip(val * vig, 0, 1)
img = (val * 255).astype(np.uint8)
Image.fromarray(img, 'L').convert('RGB').save('images/回憶場景/drift_swirl.png', optimize=True)
print(img.min(), img.max(), img.mean())
