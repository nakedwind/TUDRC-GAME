# 把使用者給的扭曲紋路圖（PSD/warp_texture_source.png，黑底＋深灰色的流動紋路）拆成可以疊在畫面上的圖：
#   images/回憶場景/warp_texture.png
# 原圖只有兩種顏色：全黑（0）和深灰（28），中間是很窄的過渡。
# 拆法：灰色紋路 → 白色、不透明；黑底 → 完全透明；過渡的地方照亮度變成半透明（邊緣比較柔）。
# 劇情的「畫面扭曲」（每頁 warp，js/story-warp.js）會把這張圖慢慢飄動、扭曲，用很淡的濃度疊在畫面上。
# 用法：python tools/make-warp-texture.py
from PIL import Image
import os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(root, 'PSD', 'warp_texture_source.png')).convert('L')
lo, hi = src.getextrema()
span = max(1, hi - lo)
alpha = src.point(lambda v: round((v - lo) / span * 255))   # 越亮越不透明
out = Image.new('RGBA', src.size, (255, 255, 255, 0))
out.putalpha(alpha)
path = os.path.join(root, 'images', '回憶場景', 'warp_texture.png')
out.save(path, optimize=True)
print('ok', out.size)
