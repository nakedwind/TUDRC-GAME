# -*- coding: utf-8 -*-
"""
遊戲中文字型（台北黑體）瘦身工具

為什麼需要：台北黑體原檔每個約 20MB，網路版玩家要整個下載完才看得到字，太慢。
這個工具會掃遊戲裡所有的文字（js、data、css、html、docs 的 md），
只把「真的有用到的字」＋「常用字（Big5 常用字 5401 個）」＋英數標點留下來，
存成很小的 fonts/TaipeiSans-Regular.woff2、fonts/TaipeiSans-Bold.woff2。

什麼時候要跑：加了新台詞、新物品名稱之後。漏跑也不會壞，只是新字會暫時顯示成微軟正黑體。
怎麼跑：在專案資料夾打 python tools/font-subset.py
（第一次要先裝工具：pip install fonttools brotli）

原檔放在 字型/ 資料夾（TaipeiSansTCBeta-Regular.ttf、TaipeiSansTCBeta-Bold.ttf）。
跑完會順便更新 css/fonts.css 裡的版本號，讓玩家的瀏覽器重新下載新的字型檔。
"""
import hashlib
import os
import re
import sys

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
except ImportError:
    sys.exit('還沒裝字型工具，請先打：pip install fonttools brotli')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, '字型')
OUT_DIR = os.path.join(ROOT, 'fonts')
CSS = os.path.join(ROOT, 'css', 'fonts.css')
WEIGHTS = [('Regular', 'TaipeiSansTCBeta-Regular.ttf'), ('Bold', 'TaipeiSansTCBeta-Bold.ttf')]

# 要掃哪些資料夾、哪些副檔名的文字
SCAN_DIRS = ['js', 'data', 'css', 'docs']
SCAN_EXT = ('.js', '.json', '.css', '.html', '.md', '.txt')
SKIP_DIRS = {'.git', 'node_modules', 'backups', 'output', '.claude', 'fonts', '字型'}


def collect_chars():
    chars = set()
    files = []
    for d in SCAN_DIRS:
        for base, dirs, names in os.walk(os.path.join(ROOT, d)):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
            files += [os.path.join(base, n) for n in names if n.lower().endswith(SCAN_EXT)]
    # 專案最上層的 html、md、txt（遊戲本體、編輯器、設定文件）
    files += [os.path.join(ROOT, n) for n in os.listdir(ROOT) if n.lower().endswith(SCAN_EXT)]
    for p in files:
        try:
            with open(p, encoding='utf-8') as f:
                chars.update(f.read())
        except (UnicodeDecodeError, OSError):
            pass
    # js 裡寫成 一 這種代碼的字也算進來
    for p in files:
        if p.endswith('.js'):
            try:
                with open(p, encoding='utf-8') as f:
                    for code in re.findall(r'\\u([0-9a-fA-F]{4})', f.read()):
                        chars.add(chr(int(code, 16)))
            except (UnicodeDecodeError, OSError):
                pass
    # 常用字：Big5 第一級常用字（0xA440–0xC67E），玩家打字、之後加台詞時比較不會缺字
    for hi in range(0xA4, 0xC7):
        for lo in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            try:
                chars.add(bytes([hi, lo]).decode('big5'))
            except UnicodeDecodeError:
                pass
    # Big5 的符號區（全形標點、注音等 0xA140–0xA3BF）
    for hi in range(0xA1, 0xA4):
        for lo in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            try:
                chars.add(bytes([hi, lo]).decode('big5'))
            except UnicodeDecodeError:
                pass
    # 英數、半形標點、全形英數
    chars.update(chr(c) for c in range(0x20, 0x7F))
    chars.update(chr(c) for c in range(0xFF01, 0xFF5F))
    chars.update('　、。，．：；？！「」『』（）【】《》〈〉…—～·•℃％')
    return {c for c in chars if ord(c) >= 0x20}


def main():
    chars = collect_chars()
    os.makedirs(OUT_DIR, exist_ok=True)
    stamp = hashlib.md5()
    for weight, src_name in WEIGHTS:
        src = os.path.join(SRC_DIR, src_name)
        if not os.path.isfile(src):
            sys.exit('找不到字型原檔：' + src)
        font = TTFont(src)
        cmap = font.getBestCmap()
        keep = sorted(ord(c) for c in chars if ord(c) in cmap)
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']        # 保留直排、標點擠壓等排版功能
        opts.name_IDs = ['*']               # 保留授權說明
        opts.name_languages = ['*']
        opts.notdef_outline = True
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=keep)
        sub.subset(font)
        out = os.path.join(OUT_DIR, 'TaipeiSans-%s.woff2' % weight)
        font.flavor = 'woff2'
        font.save(out)
        with open(out, 'rb') as f:
            stamp.update(f.read())
        print('%s：留下 %d 個字，%.2f MB → %s' % (weight, len(keep), os.path.getsize(out) / 1048576, os.path.relpath(out, ROOT)))

    # 更新 css/fonts.css 裡字型檔的版本號（字型檔換了，玩家的瀏覽器才會重新下載）
    ver = stamp.hexdigest()[:10]
    with open(CSS, encoding='utf-8') as f:
        css = f.read()
    new_css = re.sub(r'(TaipeiSans-(?:Regular|Bold)\.woff2)(\?v=[0-9a-f]+)?', r'\1?v=' + ver, css)
    if new_css != css:
        with open(CSS, 'w', encoding='utf-8', newline='') as f:
            f.write(new_css)
        print('已更新 css/fonts.css 的版本號：' + ver)


if __name__ == '__main__':
    main()
