"""把 README.md 轉成網站的介紹頁 about.html，並產生直接進遊戲的首頁 index.html（網路版發佈時自動跑，見 .github/workflows/pages.yml）。

2026-12-14 nakedwind：打開網站網址（nakedwind.github.io/TUDRC-GAME/）要直接進遊戲，不要先看到介紹頁。
所以 index.html 只做一件事：馬上轉到 塔防原型.html；原本的介紹頁改放在 about.html（網址後面加 about.html 還看得到）。

為什麼要這個：以前 GitHub 用舊的發佈方式時，會自動把 README.md 變成首頁；
架構整理階段 2 改成 GitHub Actions 發佈之後不會了，首頁變成 404。
這個小工具做同樣的事，並在最上面加一個「開始遊戲」按鈕。

- 首頁的內容只有一份：README.md。要改首頁，改 README.md 就好，發佈時會自動更新。
- index.html 只在發佈時產生，不放進專案（.gitignore 有寫）。
- 不用安裝任何套件，只認 README 會用到的寫法：# 標題、段落、> 引言、- 清單、| 表格 |、**粗體**、`程式碼`、[文字](連結)。
- 連到 .md 檔的連結改成連到 GitHub 上的頁面（網站上直接開 .md 只會看到原始文字）。

用法：python tools/build-index.py            產生 about.html（介紹頁）和 index.html（直接進遊戲）
      python tools/build-index.py 輸出.html  只把介紹頁產生到別的地方（本機預覽用）
"""
import html
import os
import re
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = 'https://github.com/nakedwind/TUDRC-GAME/blob/main/'
GAME = '塔防原型.html'


def link(url):
    """.md 檔連到 GitHub 上的頁面；其他照原樣（網址裡的中文轉成 %XX）。"""
    if re.match(r'^[a-z]+:', url) or url.startswith('#'):
        return url
    if url.lower().endswith('.md'):
        return REPO + quote(url)
    return quote(url)


def inline(text):
    """一行文字裡的 **粗體**、`程式碼`、[文字](連結)。"""
    out, i = [], 0
    for m in re.finditer(r'`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)', text):
        out.append(html.escape(text[i:m.start()]))
        if m.group(1) is not None:
            out.append('<code>' + html.escape(m.group(1)) + '</code>')
        elif m.group(2) is not None:
            out.append('<strong>' + inline(m.group(2)) + '</strong>')
        else:
            out.append('<a href="' + html.escape(link(m.group(4))) + '">' + inline(m.group(3)) + '</a>')
        i = m.end()
    out.append(html.escape(text[i:]))
    return ''.join(out)


def convert(md):
    lines = md.replace('\r\n', '\n').split('\n')
    out, para, i = [], [], 0

    def flush():
        if para:
            out.append('<p>' + inline(''.join(para)) + '</p>')
            para.clear()

    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            flush(); i += 1; continue
        m = re.match(r'^(#{1,6})\s+(.*)$', line)
        if m:
            flush(); n = len(m.group(1))
            out.append(f'<h{n}>{inline(m.group(2))}</h{n}>'); i += 1; continue
        if line.startswith('>'):
            flush(); quote_lines = []
            while i < len(lines) and lines[i].startswith('>'):
                quote_lines.append(lines[i][1:].strip()); i += 1
            out.append('<blockquote><p>' + inline(''.join(quote_lines)) + '</p></blockquote>'); continue
        if re.match(r'^\s*[-*]\s+', line):
            flush(); items = []
            while i < len(lines) and re.match(r'^\s*[-*]\s+', lines[i]):
                items.append('<li>' + inline(re.sub(r'^\s*[-*]\s+', '', lines[i].rstrip())) + '</li>'); i += 1
            out.append('<ul>' + ''.join(items) + '</ul>'); continue
        if line.startswith('|') and i + 1 < len(lines) and re.match(r'^\|[\s:|-]+\|$', lines[i + 1].strip()):
            flush()
            cells = lambda l: [c.strip() for c in l.strip().strip('|').split('|')]
            head = cells(line); i += 2; rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append(cells(lines[i])); i += 1
            out.append('<table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>'
                       + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows)
                       + '</tbody></table>')
            continue
        para.append(line.strip()); i += 1
    flush()
    return '\n'.join(out)


def main():
    md = open(os.path.join(ROOT, 'README.md'), encoding='utf-8').read()
    title_m = re.search(r'^#\s+(.+)$', md, re.M)
    title = title_m.group(1).strip() if title_m else '台北地下災害應變中心'
    body = convert(md)
    # 標題後面放「開始遊戲」按鈕
    button = f'<p class="play"><a class="btn" href="{quote(GAME)}">▶ 開始遊戲</a></p>'
    body = re.sub(r'(</h1>)', r'\1\n' + button.replace('\\', '\\\\'), body, count=1)
    page = f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<!-- 這個檔案是 tools/build-index.py 從 README.md 自動產生的，不要手改；要改首頁請改 README.md -->
<style>
  body {{ margin: 0; background: #14161b; color: #d9dce3; font: 16px/1.75 system-ui, -apple-system, "Microsoft JhengHei", "PingFang TC", sans-serif; }}
  main {{ max-width: 860px; margin: 0 auto; padding: 48px 24px 80px; }}
  h1 {{ font-size: 2em; line-height: 1.3; margin: 0 0 16px; color: #fff; }}
  h2 {{ font-size: 1.3em; margin: 40px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #2c303a; color: #fff; }}
  a {{ color: #7fb2ff; }}
  code {{ background: #232731; padding: 1px 6px; border-radius: 4px; font-size: .92em; }}
  blockquote {{ margin: 16px 0; padding: 4px 16px; border-left: 4px solid #3a4150; color: #aab0bd; }}
  table {{ border-collapse: collapse; width: 100%; margin: 12px 0; }}
  th, td {{ border: 1px solid #2c303a; padding: 8px 12px; text-align: left; vertical-align: top; }}
  th {{ background: #1c1f27; }}
  ul {{ padding-left: 1.4em; }}
  .play {{ margin: 24px 0 32px; }}
  .btn {{ display: inline-block; background: #d9a441; color: #14161b; font-weight: bold; font-size: 1.15em; text-decoration: none; padding: 12px 28px; border-radius: 8px; }}
  .btn:hover {{ background: #f0bb55; }}
</style>
</head>
<body>
<main>
{body}
</main>
</body>
</html>
'''
    dest = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'about.html')
    with open(dest, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print('介紹頁產生好了：', dest)
    if len(sys.argv) > 1:
        return
    # 首頁：一打開就轉到遊戲（網址後面的 ?… #… 也一起帶過去）；不支援 JavaScript 的情況用 meta refresh 備用
    game = quote(GAME)
    redirect = f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<!-- 這個檔案是 tools/build-index.py 自動產生的，不要手改：打開網站就直接進遊戲；介紹頁在 about.html -->
<meta http-equiv="refresh" content="0; url={game}">
<script>location.replace('{game}' + location.search + location.hash);</script>
<style>body {{ margin: 0; background: #14161b; color: #d9dce3; font: 16px/1.75 system-ui, "Microsoft JhengHei", sans-serif; text-align: center; padding-top: 40vh; }} a {{ color: #7fb2ff; }}</style>
</head>
<body>
<p>正在進入遊戲……沒有自動跳轉的話請按 <a href="{game}">這裡</a>（遊戲介紹在 <a href="about.html">about.html</a>）</p>
</body>
</html>
'''
    index = os.path.join(ROOT, 'index.html')
    with open(index, 'w', encoding='utf-8', newline='\n') as f:
        f.write(redirect)
    print('首頁（直接進遊戲）產生好了：', index)


if __name__ == '__main__':
    main()
