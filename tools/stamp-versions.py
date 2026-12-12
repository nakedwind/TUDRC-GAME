# ===== 網路版的版本號（?v=）自動產生 =====
# 為什麼需要：瀏覽器會記住下載過的 js、css（快取）。網路版（GitHub Pages）上的檔案改了，
#   玩家的瀏覽器可能還在用舊的。檔名後面加上「?v=版本號」，版本號一變，瀏覽器就會重新下載。
# 以前：每次改 js 都要手動改每一個載入它的 HTML 裡的 ?v=。
# 現在：專案裡的 HTML 不寫版本號。推上 main 後，GitHub 自動發佈網路版時
#   （.github/workflows/pages.yml）會跑這支程式：幫每個 <script src> 和 <link href> 算出檔案內容的
#   「指紋」（內容一改就會變的短碼）貼在後面，再放上網。只有內容真的改過的檔案，指紋才會變。
#
# 用法：
#   python tools/stamp-versions.py           → 幫根目錄所有 HTML 加上指紋（發佈時自動跑，平常不用跑）
#   python tools/stamp-versions.py --strip   → 把 HTML 裡的 ?v= 全部拿掉（整理專案用）
#   python tools/stamp-versions.py --check   → 只檢查：列出還寫著 ?v= 的地方，不改檔案
#
# 只會改 <script src="…"> 和 <link href="…"> 這兩種地方。
# 編輯器裡其他寫著檔名的地方（ProjectSave.attach 的 path、EditorStore.boot、fetch…）不會碰，
# 改到的話編輯器的「存到專案」會壞掉（見 docs/決策紀錄.md）。
# 網址開頭是 http、//、data: 的外部檔案也不會碰；圖片的 ?v= 這次不處理。
import argparse
import hashlib
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # 遊戲資料夾（tools 的上一層）

# <script ... src="…"> 或 <link ... href="…">：只抓雙引號，專案裡的寫法都是這樣
TAG = re.compile(r'(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^"]+)(")', re.IGNORECASE)


def is_local(url):
    # 程式組出來的網址（例如 document.write('<script src="data/' + f + '.js?v=' + v + '">')）不是真的檔名，不要碰：
    # 裡面有引號、+、${ 的就跳過
    if re.search(r"['+`]|\$\{", url):
        return False
    return not re.match(r'^(?:[a-z][a-z0-9+.-]*:|//|#)', url, re.IGNORECASE)


def split_url(url):
    """把網址拆成：檔案路徑、拿掉 v= 之後剩下的參數。"""
    path, _, query = url.partition('?')
    rest = [p for p in query.split('&') if p and not p.startswith('v=')] if query else []
    return path, rest


def fingerprint(file_path, cache):
    if file_path not in cache:
        h = hashlib.md5()
        with open(file_path, 'rb') as f:
            for chunk in iter(lambda: f.read(1 << 20), b''):
                h.update(chunk)
        cache[file_path] = h.hexdigest()[:10]
    return cache[file_path]


def process(html_path, mode, cache, problems):
    with open(html_path, encoding='utf-8', newline='') as f:
        text = f.read()
    changed = 0

    def repl(m):
        nonlocal changed
        url = m.group(2)
        if not is_local(url):
            return m.group(0)
        path, rest = split_url(url)
        if mode == 'check':
            if '?' in url and len(rest) != len(url.partition('?')[2].split('&')):
                problems.append('%s：%s' % (os.path.basename(html_path), url))
            return m.group(0)
        if mode == 'stamp':
            target = os.path.join(os.path.dirname(html_path), urllib.parse.unquote(path))
            if not os.path.isfile(target):
                problems.append('%s：找不到 %s（沒有加指紋）' % (os.path.basename(html_path), path))
                new_url = path + ('?' + '&'.join(rest) if rest else '')
            else:
                new_url = path + '?' + '&'.join(rest + ['v=' + fingerprint(target, cache)])
        else:   # strip
            new_url = path + ('?' + '&'.join(rest) if rest else '')
        if new_url != url:
            changed += 1
        return m.group(1) + new_url + m.group(3)

    new_text = TAG.sub(repl, text)
    if mode != 'check' and new_text != text:
        with open(html_path, 'w', encoding='utf-8', newline='') as f:
            f.write(new_text)
    return changed


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='網路版的 ?v= 版本號：發佈時自動加上檔案指紋')
    ap.add_argument('--strip', action='store_true', help='把 HTML 裡的 ?v= 全部拿掉')
    ap.add_argument('--check', action='store_true', help='只列出還寫著 ?v= 的地方')
    ap.add_argument('--root', default=ROOT, help='遊戲資料夾（預設：tools 的上一層）')
    args = ap.parse_args()
    mode = 'strip' if args.strip else 'check' if args.check else 'stamp'

    html_files = sorted(f for f in os.listdir(args.root) if f.lower().endswith('.html'))
    cache, problems, total = {}, [], 0
    for name in html_files:
        n = process(os.path.join(args.root, name), mode, cache, problems)
        total += n
        if n:
            print('  %s：%d 處' % (name, n))

    if mode == 'check':
        print('\n'.join(problems) if problems else '沒有寫著 ?v= 的 <script src>／<link href>')
        sys.exit(1 if problems else 0)
    print('%s：%d 個 HTML、共 %d 處' % ('加上指紋' if mode == 'stamp' else '拿掉 ?v=', len(html_files), total))
    for p in problems:
        print('  注意：' + p)


if __name__ == '__main__':
    main()
