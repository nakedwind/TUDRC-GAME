# ===== 會動的封面：把 PSD/封面拆圖.psd 拆成分層圖片 =====
# 用法（在遊戲資料夾裡）：python tools/cover-layers.py      （要拆別的 PSD：後面加檔案路徑）
#   第一次要先裝讀 PSD 的工具：python -m pip install "psd-tools[composite]"
# 會產生：
#   images/遊戲封面/layers/<代號>.png   每一組圖層一張（透明背景，只留有畫東西的範圍）
#   images/遊戲封面/layers/full.jpg     整張合成好的圖（分層圖還沒下載完時先顯示這張）
#   data/title-cover-layers.js          每張圖放在哪裡、怎麼疊、怎麼動（遊戲 js/title-cover.js 讀）
# PSD 改了（例如重畫角色、挪位置）→ 重跑這支就好；圖層增減或改名 → 改下面的 GROUPS。
# 動畫的強弱、速度不在這裡，在 🎬 封面編輯器（data/title-cover.js）。
import json
import os
import sys

from psd_tools import PSDImage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PSD_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'PSD', '封面拆圖.psd')   # PSD 不進 git（.gitignore），只在畫圖的電腦上
OUT_DIR = os.path.join(ROOT, 'images', '遊戲封面', 'layers')
DATA_PATH = os.path.join(ROOT, 'data', 'title-cover-layers.js')
MARGIN = 280   # 畫布外面多留幾點（PSD 的背景和牆畫到畫布外面）：圖層會動、封面可以拉遠，邊緣才不會露出空白。右邊的牆只畫到畫布外約 288 點，再大也沒用
# 封面畫面能看到的「安全範圍」（PSD 畫布的點：左、上、右、下，相對於畫布大小 W、H）：拉遠、鏡頭移動、推近都不會超出這個範圍。
# 照 PSD 畫布外面實際有畫的地方定：左邊的牆、下面的地板畫到畫布外很遠；上面沒畫（從畫布上緣算起）；右上角只畫到畫布外約 100 點
SAFE = lambda W, H: (-MARGIN, 0, W + 100, H + MARGIN)

# ---- 分組：由下往上。layers＝PSD 最外層的圖層名字（照 PSD 裡的順序）----
#   depth：滑鼠景深的深淺（0＝不動、1＝動最多；越前面的東西越大）。2026-12-15 nakedwind 定：只有溫特、艾德林跟著滑鼠動，其他都是 0
#   anim：怎麼動（boom＝爆炸脈動、float＝上下飄、sway／swing＝從上面吊著左右晃、breathe＝角色呼吸、breatheMob＝地上怪物呼吸（都以腳為底）、spark＝火星閃爍往上飄、glow＝光一明一暗、''＝不動）
#   phase：動畫錯開多少（同一種動畫的東西不要一起動）
#   blend：疊上去的方式（照 PSD 的圖層混合模式）
#   split：把這一組拆成一塊一塊（分開的碎片各自用不同節奏、幅度飄，比較自然；2026-12-15 nakedwind 要的）
GROUPS = [
    {'id': 'bg',      'name': '背景（走廊、遠處人影）', 'layers': ['群組 27', '群組 26 拷貝 4'], 'depth': 0, 'anim': ''},
    {'id': 'boom',    'name': '爆炸', 'layers': ['群組 26 拷貝 3'], 'depth': 0, 'anim': 'boom'},
    {'id': 'walls',   'name': '左右兩邊的牆', 'layers': ['生成式填色 拷貝', '生成式填色 拷貝 2'], 'depth': 0, 'anim': ''},
    {'id': 'mid',     'name': '飛起來的東西（探照燈、石塊、油桶、牙齒）', 'layers': ['圖層 178', '群組 24', '油桶', '圖層 214'], 'depth': 0, 'anim': 'float', 'phase': 0, 'split': True},
    # 站在地板上的怪物：不飄，以腳為底呼吸（2026-12-15 nakedwind 定）；兩隻分開，各自用自己的腳當支點
    {'id': 'red',     'name': '雷德（站在地上）', 'layers': ['雷德'], 'depth': 0, 'anim': 'breatheMob', 'phase': .4},
    {'id': 'bird',    'name': '鳥頭人（站在地上）', 'layers': ['鳥頭人'], 'depth': 0, 'anim': 'breatheMob', 'phase': 2.3},
    {'id': 'slime',   'name': '史萊姆（飛在空中）', 'layers': ['史萊姆'], 'depth': 0, 'anim': 'float', 'phase': 1.1},
    {'id': 'vineA',   'name': '藤蔓（左）', 'layers': ['圖層 202'], 'depth': 0, 'anim': 'sway', 'phase': 0},
    {'id': 'vineB',   'name': '藤蔓（右）', 'layers': ['圖層 202 拷貝'], 'depth': 0, 'anim': 'sway', 'phase': 1.7},
    {'id': 'avalon',  'name': '阿瓦倫（倒吊）', 'layers': ['阿瓦倫'], 'depth': 0, 'anim': 'swing', 'phase': .6},
    {'id': 'shards',  'name': '紫水晶碎片', 'layers': ['碎片'], 'depth': 0, 'anim': 'float', 'phase': 2.2, 'split': True},
    {'id': 'sparks',  'name': '火星', 'layers': ['火星'], 'depth': 0, 'anim': 'spark', 'blend': 'hard-light'},
    {'id': 'eldrin',  'name': '艾德林', 'layers': ['圖層 230'], 'depth': .85, 'anim': 'breathe', 'phase': 0},
    {'id': 'winter',  'name': '溫特', 'layers': ['圖層 229'], 'depth': 1, 'anim': 'breathe', 'phase': 1.3},
    {'id': 'item',    'name': '空中的小道具', 'layers': ['圖層 226'], 'depth': 0, 'anim': 'float', 'phase': 3.1},
    {'id': 'glow',    'name': '最上層的光', 'layers': ['圖層 210'], 'depth': 0, 'anim': 'glow', 'blend': 'overlay'},
]


# 把一張圖裡分開的東西拆成一塊一塊：靠得很近的（SPLIT_JOIN 點以內，例如碎片旁邊的小火花）算同一塊
SPLIT_JOIN = 14
def split_pieces(im):
    import numpy as np
    from scipy import ndimage
    alpha = np.array(im.getchannel('A')) > 8
    grown = ndimage.binary_dilation(alpha, iterations=SPLIT_JOIN)
    labels, count = ndimage.label(grown)
    pieces = []
    for n, sl in enumerate(ndimage.find_objects(labels)):
        if sl is None:
            continue
        mask = (labels[sl] == n + 1) & alpha[sl]
        if mask.sum() < 20:   # 太小的雜點不要
            continue
        y0, x0 = sl[0].start, sl[1].start
        crop = np.array(im)[sl].copy()
        crop[..., 3] = np.where(mask, crop[..., 3], 0)
        from PIL import Image
        piece = Image.fromarray(crop)
        b = piece.getchannel('A').getbbox()
        piece = piece.crop(b)
        pieces.append(((x0 + b[0], y0 + b[1]), piece))
    pieces.sort(key=lambda p: (p[0][1], p[0][0]))   # 由上往下編號
    return pieces


def main():
    psd = PSDImage.open(PSD_PATH)
    W, H = psd.width, psd.height
    os.makedirs(OUT_DIR, exist_ok=True)
    for old in os.listdir(OUT_DIR):   # 這個資料夾只放這支工具產生的圖：先清掉舊的（拆塊數量可能變）
        if old.endswith('.png'):
            os.remove(os.path.join(OUT_DIR, old))
    top = list(psd)
    by_name = {}
    for layer in top:
        by_name.setdefault(layer.name, []).append(layer)
    used = set()
    out = []
    view = (-MARGIN, -MARGIN, W + MARGIN, H + MARGIN)
    for g in GROUPS:
        picked = []
        for n in g['layers']:
            if n not in by_name:
                sys.exit('PSD 裡找不到圖層「%s」（%s）：圖層改名了的話，改 tools/cover-layers.py 的 GROUPS' % (n, g['name']))
            picked += by_name[n]
        keep = set()
        for layer in picked:
            used.add(id(layer))
            keep.add(id(layer))
            if layer.is_group():
                keep.update(id(x) for x in layer.descendants())
        # 只留這一組的圖層合成（其他圖層當作看不見）
        im = psd.composite(viewport=view, layer_filter=lambda l: id(l) in keep and l.is_visible(), force=True)
        box = im.getchannel('A').getbbox()
        if not box:
            print('（%s 是空的，略過）' % g['name'])
            continue
        if g.get('split'):   # 拆成一塊一塊，各自用不同的節奏動
            pieces = split_pieces(im)
            for n, (pbox, piece) in enumerate(pieces):
                pid = '%s-%02d' % (g['id'], n + 1)
                piece.save(os.path.join(OUT_DIR, pid + '.png'), optimize=True)
                # 每一塊的節奏錯開：用黃金比例分散，每次重拆結果都一樣（不是亂數）
                item = {'id': pid, 'name': '%s（第 %d 塊）' % (g['name'], n + 1), 'src': 'images/遊戲封面/layers/' + pid + '.png',
                        'x': pbox[0] - MARGIN, 'y': pbox[1] - MARGIN, 'w': piece.width, 'h': piece.height, 'depth': g['depth'], 'anim': g['anim'],
                        'phase': round(g.get('phase', 0) + n * 2.39996, 3) % 6.283,
                        'speed': round(.7 + (n * .618034 % 1) * .6, 3), 'amp': round(.6 + (n * .381966 % 1) * .8, 3)}
                out.append(item)
            print('%-7s %-20s 拆成 %d 塊' % (g['id'], g['name'], len(pieces)))
            continue
        im = im.crop(box)
        im.save(os.path.join(OUT_DIR, g['id'] + '.png'), optimize=True)
        x, y = box[0] - MARGIN, box[1] - MARGIN
        item = {'id': g['id'], 'name': g['name'], 'src': 'images/遊戲封面/layers/' + g['id'] + '.png',
                'x': x, 'y': y, 'w': im.width, 'h': im.height, 'depth': g['depth'], 'anim': g['anim'], 'phase': g.get('phase', 0)}
        if g.get('blend'):
            item['blend'] = g['blend']
        out.append(item)
        print('%-7s %-20s 位置 (%d, %d) 大小 %d×%d' % (g['id'], g['name'], x, y, im.width, im.height))
    missed = [l.name for l in top if id(l) not in used]
    if missed:
        print('⚠ 這些圖層沒有分到任何一組（不會出現在封面上）：' + '、'.join(missed))
    psd.composite(viewport=view, force=True).convert('RGB').save(os.path.join(OUT_DIR, 'full.jpg'), quality=88)   # 跟分層圖一樣包含畫布外面的部分
    text = ('/* ===== 會動的封面：分層圖片的位置（由 tools/cover-layers.py 從 PSD/封面拆圖.psd 產生，不要手改）=====\n'
            '   w、h＝PSD 畫布大小（點）；fullBox＝整張圖 full.jpg 放在 PSD 畫布的哪裡（x、y、寬、高；寬高要等於圖檔本身的大小，換圖時要一起改）；safe＝畫面能看到的範圍（左、上、右、下）；layers 由下往上疊，x、y、w、h 是每張圖在 PSD 畫布上的位置和大小。\n'
            '   depth＝滑鼠景深的深淺、anim＝怎麼動、phase＝動畫錯開多少、blend＝疊上去的方式。\n'
            '   動畫的強弱、速度在 data/title-cover.js（🎬 封面編輯器）。 */\n'
            'const TITLE_COVER_LAYERS = ' + json.dumps({'w': W, 'h': H, 'fullBox': [-MARGIN, -MARGIN, W + MARGIN * 2, H + MARGIN * 2], 'safe': SAFE(W, H), 'full': 'images/遊戲封面/layers/full.jpg', 'layers': out}, ensure_ascii=False, indent=2) + ';\n')
    with open(DATA_PATH, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('完成：%d 組圖層 → %s' % (len(out), os.path.relpath(DATA_PATH, ROOT)))


if __name__ == '__main__':
    main()
