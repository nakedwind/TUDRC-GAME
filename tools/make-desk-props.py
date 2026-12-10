# 劇情用的小道具（熱可可事件01-1）：
#   1. 從研究部「實驗分析桌」(images/研究部/research-analysis-table.png) 拆出桌上的文件：
#      images/scene-props/doc-clipboard.png（寫字板）、images/scene-props/doc-papers.png（一疊紙）
#   2. 咖啡杯下面壓一張小紙條：images/scene-props/coffee-cup-note.png（用原本的 coffee-cup.png，大小不變）
# 都是 40×40 一格大小、跟地圖素材同一個比例；劇情角色欄位 image＋imageScale: 1＋onTop: true 放在桌上。
# 用法：python tools/make-desk-props.py
from PIL import Image, ImageDraw
import os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(root, 'images', *a)
table = Image.open(P('研究部', 'research-analysis-table.png')).convert('RGBA')


def table_bg(p):   # 桌面的灰色（拆的時候變透明）
    r, g, b, a = p
    return a < 10 or (abs(r - g) < 6 and abs(g - b) < 8 and 190 < r < 215)


def cut(box, name):
    c = table.crop(box)
    px = c.load()
    for y in range(c.height):
        for x in range(c.width):
            if table_bg(px[x, y]): px[x, y] = (0, 0, 0, 0)
    out = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    out.alpha_composite(c, ((40 - c.width) // 2, 40 - 4 - c.height))   # 放在格子下半部（桌面上）
    out.save(P('scene-props', name)); print('ok', name)


cut((62, 51, 86, 78), 'doc-clipboard.png')   # 寫字板（左上、右下的像素位置，看圖找的）
cut((143, 38, 175, 70), 'doc-papers.png')    # 一疊紙

# 咖啡杯＋小紙條：紙條斜斜地從杯子底下露出來，上面有兩條看不清楚的字
cup = Image.open(P('scene-props', 'coffee-cup.png')).convert('RGBA')
note = Image.new('RGBA', (16, 10), (0, 0, 0, 0))
d = ImageDraw.Draw(note)
d.rectangle((0, 0, 15, 9), fill=(250, 246, 228, 255), outline=(120, 108, 92, 255))
d.line((3, 3, 11, 3), fill=(60, 70, 110, 255)); d.line((3, 6, 8, 6), fill=(60, 70, 110, 255))
note = note.rotate(-12, expand=True, resample=Image.NEAREST)
out = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
bb = cup.getbbox()   # 杯子的範圍
out.alpha_composite(note, (bb[0] + 4, bb[3] - 7))   # 紙條在杯子右下、一半壓在杯子底下
out.alpha_composite(cup)
out.save(P('scene-props', 'coffee-cup-note.png')); print('ok coffee-cup-note.png')

# 一疊紙轉 90 度（橫放在桌上，熱可可事件01-1 休息區溫特面前的文件）：images/scene-props/doc-papers-side.png
papers = Image.open(P('scene-props', 'doc-papers.png')).convert('RGBA')
c = papers.crop(papers.getbbox()).rotate(-90, expand=True)
out = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
out.alpha_composite(c, ((40 - c.width) // 2, 40 - 4 - c.height))
out.save(P('scene-props', 'doc-papers-side.png')); print('ok doc-papers-side.png')

# 拿在手上的咖啡杯＋紙條（裁掉空白，劇情 carry 時才會照原本大小畫）：images/scene-props/coffee-cup-note-hold.png
cn = Image.open(P('scene-props', 'coffee-cup-note.png')).convert('RGBA')
cn.crop(cn.getbbox()).save(P('scene-props', 'coffee-cup-note-hold.png')); print('ok coffee-cup-note-hold.png', cn.getbbox())
