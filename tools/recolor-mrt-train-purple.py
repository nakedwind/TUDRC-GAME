# 用法：python tools/recolor-mrt-train-purple.py
# 紫黑色捷運列車的圖是從紅色列車的圖換色來的：紅色車身、深紅車頂 → 紫黑色（色相換成紫、整體壓暗）
# 黃色腰帶、車窗、黑框、白色門洞都不動。紅色列車的圖改了，跑一次這個就能重新產生紫黑色的圖。
# 換哪幾張：images/捷運車站/ 裡檔名結尾是 -red.png 的列車圖（車頭、中段車廂、兩種車門），存成同名但 -purple.png
import colorsys, os
from PIL import Image

DIR = 'images/捷運車站'
FILES = ['mrt-train-car-head', 'mrt-train-car-middle', 'mrt-train-door', 'mrt-train-door-2']
HUE = 278        # 換成的紫色（色相角度）
DARK = .52       # 亮度乘多少（越小越黑）
SAT = .80        # 飽和度乘多少

def hsv(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h / 360, max(0, min(1, s)), max(0, min(1, v)))
    return (round(r * 255), round(g * 255), round(b * 255))

def recolor(p):
    r, g, b, a = p
    if a == 0: return p
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); hd = h * 360
    if (hd >= 340 or hd <= 12) and s >= .25:          # 紅色系（車身、車頂、亮邊、暗邊）→ 紫黑
        return hsv(HUE, s * SAT, v * DARK) + (a,)
    return p

if __name__ == '__main__':
    for name in FILES:
        src = os.path.join(DIR, name + '-red.png')
        im = Image.open(src).convert('RGBA'); px = im.load()
        for y in range(im.height):
            for x in range(im.width): px[x, y] = recolor(px[x, y])
        im.save(os.path.join(DIR, name + '-purple.png'))
        print('已產生', name + '-purple.png')
