# ===== 自動檢查（smoke test）=====
# 用途：自動打開遊戲和每一個編輯器，記錄有沒有錯誤訊息、有沒有讀不到的檔案，各存一張截圖，
#       最後寫一份白話報告。架構整理（搬家）每一段改完都要跑，跟「基準」比：錯誤不能比基準多。
#
# 需要先安裝（每台電腦一次）：
#   python -m pip install --user playwright
#   python -m playwright install chromium
#
# 常用寫法（在遊戲資料夾裡執行）：
#   python tools/smoke-test.py --name 基準
#       → 檢查全部頁面，報告存到 docs/檢查紀錄/<日期時間>_基準/
#   python tools/smoke-test.py --name 改完 --compare docs/檢查紀錄/<基準那次的資料夾>
#       → 檢查完再跟基準比，報告最後會寫「錯誤有沒有比基準多」
#   python tools/smoke-test.py --pages 塔防原型.html 地圖編輯器.html
#       → 只檢查指定的頁面
#   python tools/smoke-test.py --no-floor
#       → 不跑「樓層測試」（它會實際打一分鐘，比較久）
#
# 注意：
# - 會自己開一個本機伺服器（tools/editor-server.py，預設 8790 埠），不會影響平常用的 8770。
# - 每一頁都用全新、空白的瀏覽器暫存打開（沒有存檔、沒有編輯器草稿），所以結果每次都一樣，
#   也不會動到你自己瀏覽器裡的存檔。不會按任何存檔按鈕，不會改到專案裡的檔案。
# - 截圖只存在自己的電腦（.gitignore 排除），報告（報告.md、結果.json）才會進 GitHub。
import argparse
import datetime
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # 遊戲資料夾（tools 的上一層）
OUT_ROOT = os.path.join(ROOT, 'docs', '檢查紀錄')

# ---- 要檢查的頁面（來源：docs/溝通/20261212_NW給Js_頁面清單.md）----
# 新增編輯器時，也要加在這裡（跟 js/editor-nav.js 的入口列一致）
PAGES = [
    ('遊戲本體', '塔防原型.html'),
    ('編輯器', '地圖編輯器.html'),
    ('編輯器', '劇情地圖編輯器.html'),
    ('編輯器', '基地編輯器.html'),
    ('編輯器', '物件編輯器.html'),
    ('編輯器', '椅子編輯器.html'),
    ('編輯器', '牆地板編輯器.html'),
    ('編輯器', '水波紋編輯器.html'),
    ('編輯器', '怪物編輯器.html'),
    ('編輯器', '怪物圖鑑編輯器.html'),
    ('編輯器', '開發工坊編輯器.html'),
    ('編輯器', '隊員裝備技能編輯器.html'),
    ('編輯器', '角色資料頁.html'),
    ('編輯器', '背包編輯器.html'),
    ('編輯器', '彈藥編輯器.html'),
    ('編輯器', 'UI編輯器.html'),
    ('編輯器', '對話編輯器.html'),
    ('編輯器', '閒聊編輯器.html'),
    ('編輯器', '群組聊天編輯器.html'),
    ('編輯器', '好感編輯器.html'),
    ('編輯器', '劇情編輯器.html'),
    ('編輯器', '劇情編輯器（改）.html'),
    ('編輯器', '服裝編輯器.html'),
    ('編輯器', '成就編輯器.html'),
    ('編輯器', '獎勵編輯器.html'),
    ('編輯器', '結局編輯器.html'),
    ('編輯器', '查看編輯器.html'),
    ('編輯器', '音效編輯器.html'),
    ('工具', '精靈圖切割器.html'),
    ('預覽、測試頁', 'BOSS出場演出預覽.html'),
    ('預覽、測試頁', '最終BOSS預覽.html'),
    ('預覽、測試頁', '樓層測試.html'),
]
FLOOR_TEST_PAGE = '樓層測試.html'

# 每一頁打開時先執行：把遊戲靜音（CLAUDE.md：預覽裡測試要靜音）
MUTE_SCRIPT = """
(() => {
  const t = setInterval(() => { try { if (window.Howler) Howler.mute(true); } catch (e) {} }, 200);
  setTimeout(() => clearInterval(t), 120000);
})();
"""


def tidy(text, port):
    """把訊息整理成好比對的樣子：拿掉網址前綴、?v= 版本號、行號欄號，中文檔名還原。"""
    text = str(text)
    text = text.replace('http://127.0.0.1:%d/' % port, '')
    text = re.sub(r'\?[^\s:)\'"]*', '', text)            # ?v=123、?floortest=…
    text = re.sub(r':\d+:\d+', '', text)                  # 行號:欄號
    text = re.sub(r'\b\d{10,}\b', '#', text)              # Date.now() 之類的時間戳
    try:
        text = urllib.parse.unquote(text)
    except Exception:
        pass
    return text.strip()


def start_server(port):
    proc = subprocess.Popen(
        [sys.executable, os.path.join(ROOT, 'tools', 'editor-server.py'), str(port)],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            urllib.request.urlopen('http://127.0.0.1:%d/' % port, timeout=1)
            return proc
        except Exception:
            if proc.poll() is not None:
                break
            time.sleep(0.2)
    proc.kill()
    sys.exit('本機伺服器開不起來（%d 埠可能被佔用了，可以用 --port 換一個）' % port)


def git(*args):
    # 剛裝好 Git、還沒重開視窗時，PATH 裡可能找不到 git，所以也試 Windows 的預設安裝位置
    for exe in ('git', r'C:\Program Files\Git\cmd\git.exe'):
        try:
            return subprocess.check_output([exe, *args], cwd=ROOT, stderr=subprocess.DEVNULL).decode('utf-8').strip()
        except Exception:
            continue
    return '?'


def check_page(browser, page_file, port, shot_path, run_floor):
    """打開一頁，回傳這一頁的結果。"""
    errors, missing = set(), set()
    ctx = browser.new_context(viewport={'width': 1600, 'height': 900}, locale='zh-TW')   # 全新暫存
    ctx.add_init_script(MUTE_SCRIPT)
    page = ctx.new_page()

    def on_console(msg):
        if msg.type != 'error':
            return
        text = msg.text
        if text.startswith('Failed to load resource'):   # 讀不到的檔案另外記在 missing，不重複算
            return
        errors.add(tidy(text, port))

    def on_response(resp):
        if resp.status >= 400:
            path = tidy(resp.url, port)
            if path != 'favicon.ico':
                missing.add('%s（%d）' % (path, resp.status))

    def on_failed(req):
        path = tidy(req.url, port)
        reason = req.failure or ''
        if 'ERR_ABORTED' in reason:   # 換頁或取消下載，不算錯
            return
        missing.add('%s（%s）' % (path, reason or '下載失敗'))

    page.on('console', on_console)
    page.on('pageerror', lambda exc: errors.add(tidy('程式錯誤：' + str(exc), port)))
    page.on('response', on_response)
    page.on('requestfailed', on_failed)

    result = {'loaded': True, 'note': ''}
    url = 'http://127.0.0.1:%d/%s' % (port, urllib.parse.quote(page_file))
    started = time.time()
    try:
        page.goto(url, wait_until='load', timeout=90000)
        try:
            page.wait_for_load_state('networkidle', timeout=15000)
        except Exception:
            pass   # 遊戲會在背景慢慢下載後期才用到的圖，等不到「完全安靜」是正常的
        page.wait_for_timeout(2500)

        if run_floor and page_file == FLOOR_TEST_PAGE:
            page.click('#run')
            page.wait_for_function(
                "() => /通過|失敗/.test(document.getElementById('summary').textContent)", timeout=240000)
            summary = page.inner_text('#summary')
            bad_rows = page.eval_on_selector_all(
                '#rows tr', "trs => trs.filter(tr => tr.querySelector('.bad')).map(tr => tr.children[0].textContent + '：' + tr.children[2].textContent)")
            # 失敗說明裡的數字（例如「場上怪物 27 隻」）每次實際打都不一樣，換成 # 才比得出是不是同一個問題
            result['floor'] = {'summary': summary,
                               'failed': sorted({re.sub(r'\d+', '#', tidy(row, port)) for row in bad_rows})}
    except Exception as exc:
        result['loaded'] = False
        result['note'] = tidy(str(exc).splitlines()[0], port)

    try:
        page.screenshot(path=shot_path)
    except Exception:
        pass
    ctx.close()
    result['seconds'] = round(time.time() - started, 1)
    result['errors'] = sorted(errors)
    result['missing'] = sorted(missing)
    return result


def problem_count(r):
    n = len(r['errors']) + len(r['missing']) + (0 if r['loaded'] else 1)
    if r.get('floor'):
        n += len(r['floor']['failed'])
    return n


def problems_of(r):
    items = set(r['errors']) | set(r['missing'])
    if not r['loaded']:
        items.add('打不開：' + r['note'])
    for f in (r.get('floor') or {}).get('failed', []):
        items.add('樓層測試失敗：' + f)
    return items


def write_report(out_dir, meta, results, baseline):
    lines = []
    total = sum(problem_count(r) for r in results.values())
    lines += ['# 自動檢查報告：%s' % meta['name'], '',
              '- 時間：%s' % meta['time'],
              '- 分支：`%s`，版本：`%s`' % (meta['branch'], meta['commit']),
              '- 檢查了 %d 頁，共 %d 個問題（同一頁裡重複的訊息只算一次）' % (len(results), total),
              '- 截圖在同一個資料夾的 `截圖/`（只存在執行的那台電腦，不上 GitHub）', '']

    verdict = None
    if baseline:
        base_pages = baseline['pages']
        worse, better, new_items, gone_items = [], [], [], []
        for name, r in results.items():
            b = base_pages.get(name)
            if not b:
                continue
            now_set, base_set = problems_of(r), problems_of(b)
            for item in sorted(now_set - base_set):
                new_items.append((name, item))
            for item in sorted(base_set - now_set):
                gone_items.append((name, item))
            if len(now_set) > len(base_set):
                worse.append(name)
            elif len(now_set) < len(base_set):
                better.append(name)
        verdict = not new_items
        lines += ['## 跟基準比', '',
                  '- 基準：%s（`%s`，%s）' % (baseline['meta']['name'], baseline['meta']['commit'], baseline['meta']['time']),
                  '- **結論：%s**' % ('✅ 沒有新的問題' if verdict else '❌ 有 %d 個新的問題，要先處理' % len(new_items)), '']
        if new_items:
            lines += ['**新出現的問題**（基準沒有、這次有）', '']
            lines += ['- %s：%s' % (n, i) for n, i in new_items] + ['']
        if gone_items:
            lines += ['**消失的問題**（基準有、這次沒有；通常是好事，但也可能是那段程式沒有跑到）', '']
            lines += ['- %s：%s' % (n, i) for n, i in gone_items] + ['']

    lines += ['## 每一頁的結果', '', '| 頁面 | 類別 | 打得開 | 錯誤訊息 | 讀不到的檔案 | 其他 |', '|---|---|---|---|---|---|']
    for name, r in results.items():
        other = ''
        if r.get('floor'):
            other = '樓層測試：' + r['floor']['summary']
        elif not r['loaded']:
            other = r['note']
        lines.append('| %s | %s | %s | %d | %d | %s |' % (
            name, r['category'], '✅' if r['loaded'] else '❌', len(r['errors']), len(r['missing']), other))
    lines.append('')

    lines += ['## 詳細內容', '']
    for name, r in results.items():
        if problem_count(r) == 0:
            continue
        lines += ['### %s' % name, '']
        if not r['loaded']:
            lines += ['- 打不開：%s' % r['note']]
        for e in r['errors']:
            lines.append('- 錯誤：`%s`' % e.replace('`', "'").replace('\n', ' '))
        for m in r['missing']:
            lines.append('- 讀不到：`%s`' % m)
        for f in (r.get('floor') or {}).get('failed', []):
            lines.append('- 樓層測試失敗：%s' % f)
        lines.append('')
    if total == 0:
        lines += ['全部頁面都沒有問題。', '']

    with open(os.path.join(out_dir, '報告.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines))
    return verdict


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='自動打開遊戲和編輯器，記錄錯誤並產生報告')
    ap.add_argument('--name', default='', help='這次檢查的名稱（會放進資料夾名稱，例如「基準」「階段2改完」）')
    ap.add_argument('--compare', default='', help='要比對的基準：那次檢查的資料夾，或它的 結果.json')
    ap.add_argument('--pages', nargs='*', help='只檢查這些頁面（檔名）')
    ap.add_argument('--port', type=int, default=8790)
    ap.add_argument('--no-floor', action='store_true', help='不跑樓層測試')
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright   # 放這裡：沒裝 Playwright 時，上面的說明還看得到

    pages = PAGES if not args.pages else [(c, p) for c, p in PAGES if p in args.pages] + \
        [('指定', p) for p in args.pages if p not in [x[1] for x in PAGES]]
    branch = git('rev-parse', '--abbrev-ref', 'HEAD')
    name = args.name or branch
    stamp = datetime.datetime.now()
    folder = stamp.strftime('%Y%m%d-%H%M') + '_' + re.sub(r'[\\/:*?"<>|\s]+', '-', name)
    out_dir = os.path.join(OUT_ROOT, folder)
    shot_dir = os.path.join(out_dir, '截圖')
    os.makedirs(shot_dir, exist_ok=True)

    baseline = None
    if args.compare:
        path = args.compare
        if os.path.isdir(path):
            path = os.path.join(path, '結果.json')
        with open(path, encoding='utf-8') as f:
            baseline = json.load(f)

    meta = {'name': name, 'time': stamp.strftime('%Y-%m-%d %H:%M'), 'branch': branch,
            'commit': git('rev-parse', '--short', 'HEAD'), 'floor': not args.no_floor}
    print('開始檢查 %d 頁（%s，%s）' % (len(pages), meta['branch'], meta['commit']))

    server = start_server(args.port)
    results = {}
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for i, (category, page_file) in enumerate(pages, 1):
                shot = os.path.join(shot_dir, '%02d_%s.png' % (i, os.path.splitext(page_file)[0]))
                r = check_page(browser, page_file, args.port, shot, not args.no_floor)
                r['category'] = category
                results[page_file] = r
                print('  [%d/%d] %s：%s（%s 秒）' % (
                    i, len(pages), page_file,
                    '沒有問題' if problem_count(r) == 0 else '%d 個問題' % problem_count(r), r['seconds']))
            browser.close()
    finally:
        server.kill()

    with open(os.path.join(out_dir, '結果.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'meta': meta, 'pages': results}, f, ensure_ascii=False, indent=1)
    verdict = write_report(out_dir, meta, results, baseline)
    print('報告：' + os.path.relpath(os.path.join(out_dir, '報告.md'), ROOT))
    if verdict is not None:
        print('跟基準比：' + ('沒有新的問題' if verdict else '有新的問題，請看報告'))
        sys.exit(0 if verdict else 1)


if __name__ == '__main__':
    main()
