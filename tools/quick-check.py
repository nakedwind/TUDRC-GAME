# ===== 快速檢查：一次跑完所有「看程式就知道對錯」的檢查 =====
# 用法：python tools/quick-check.py
#   只檢查、不改任何檔案，十幾秒內跑完。沒問題結束碼是 0，有問題是 1。
#   定期維護、或改完程式要推之前跑一次（不會自動執行）。
#
# 檢查什麼：
#   1. 語法：js/、data/ 的每個程式，還有寫在 HTML 裡的小段程式，有沒有打錯（少一個括號，整個檔案就失效）
#   2. 撞名：同一個頁面載入的兩個檔案，有沒有用到同一個最外層的名稱
#      ・兩個 function 同名：後載入的會悄悄蓋掉前面的，不會有錯誤訊息
#      ・跟 const、let、class 同名：後載入的整個檔案會失效
#   3. 載入：HTML 要載入的 js 檔在不在；塔防原型.html 的最後一個是不是 js/boot.js（開始遊戲，一定要最後）
#   4. 存檔登記：跑 tools/check-saves.py
#   5. HTML 有沒有又寫 ?v=：跑 tools/stamp-versions.py --check
#
# 查不到的：同一個檔案裡面寫了兩個同名的 function；要實際玩才知道的事（打開遊戲檢查用 tools/smoke-test.py）。
# 1、2 需要 Node.js。沒有安裝的話會寫「沒檢查」，其他項目照樣跑。
#
# 要加新的檢查：寫一個回傳問題清單的函式，加進最下面的 CHECKS。
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME_HTML = '塔防原型.html'

# 交給 Node.js 跑的程式。每個檔案最前面加一句「throw 0」：
# JavaScript 會先登記整個檔案的名稱才開始執行，所以名稱都登記得到，但檔案內容一行都不會真的跑。
NODE = r'''
const vm = require('vm'), fs = require('fs');
const { files, pages } = JSON.parse(fs.readFileSync(0, 'utf8'));
const syntax = [], clash = [], good = new Set();
for (const [name, f] of Object.entries(files)) {
  try { new vm.Script(f.code, { filename: name, lineOffset: f.line }); good.add(name); }
  catch (e) { const m = /:(\d+)\n/.exec(String(e.stack)); syntax.push([name, m ? +m[1] : 0, e.message]); }
}
// 每個檔案單獨登記一次，記下它最外層有哪些名稱：
//   funcs＝function、var（同名時後面的蓋掉前面的）；consts＝const、let、class（同名時後面的檔案整個失效）
const empty = new Set(vm.runInContext('Object.getOwnPropertyNames(globalThis)', vm.createContext({})));
const usable = w => { try { new vm.Script('(' + w + ')'); return true; } catch (_) { return false; } };   // 排除 if、return 這種保留字
const wordOk = new Map(), funcs = {}, consts = {};
for (const name of good) {
  const words = [...new Set(files[name].code.match(/[\p{L}_$][\p{L}\p{N}_$]*/gu) || [])].filter(w => {
    if (!wordOk.has(w)) wordOk.set(w, usable(w));
    return wordOk.get(w);
  });
  // const、let、class 登記了但還沒執行到時，在同一個檔案裡一碰就會報「before initialization」，用這點認出來
  const ask = '(function ($$r) {' + words.map(w =>
    'try { ' + w + '; } catch ($$e) { if (/before initialization/.test($$e.message)) $$r.push(' + JSON.stringify(w) + '); }').join('') + '})($$found);';
  const ctx = vm.createContext({ $$found: [] });
  try { vm.runInContext(ask + 'throw 0;' + files[name].code, ctx, { filename: name }); } catch (e) { if (e !== 0) throw e; }
  consts[name] = [...ctx.$$found];
  funcs[name] = vm.runInContext('Object.getOwnPropertyNames(globalThis)', ctx).filter(n => !empty.has(n) && n !== '$$found');
}
for (const [page, list] of Object.entries(pages)) {
  const owner = new Map();
  for (const name of list) {
    if (!good.has(name)) continue;
    const add = (n, isConst) => {
      const old = owner.get(n);
      if (old) clash.push([page, n, name, old.name, isConst || old.isConst]);
      owner.set(n, { name, isConst });
    };
    funcs[name].forEach(n => add(n, false)); consts[name].forEach(n => add(n, true));
  }
}
console.log(JSON.stringify({ syntax, clash }));
'''


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8-sig') as f:
        return f.read()


def collect():
    """讀進所有程式，並照順序列出每個 HTML 載入哪些。回傳（程式, 頁面, 找不到的檔案）。"""
    files, pages, missing = {}, {}, []
    for folder in ('js', 'data'):
        for name in sorted(os.listdir(os.path.join(ROOT, folder))):
            if name.endswith('.js'):
                files['%s/%s' % (folder, name)] = {'code': read('%s/%s' % (folder, name)), 'line': 0}
    for page in sorted(f for f in os.listdir(ROOT) if f.lower().endswith('.html')):
        html = re.sub(r'<!--.*?-->', lambda m: '\n' * m[0].count('\n'), read(page), flags=re.S)
        pages[page] = []
        for m in re.finditer(r'<script\b([^>]*)>(.*?)</script>', html, re.S | re.I):
            attrs, code = m[1], m[2]
            kind = re.search(r'\btype="([^"]*)"', attrs, re.I)
            if kind and 'javascript' not in kind[1].lower():
                continue   # 不是一般程式（例如 module、json）
            src = re.search(r'\bsrc="([^"]*)"', attrs, re.I)
            if not src:
                name = '%s（第 %d 行的小段程式）' % (page, html.count('\n', 0, m.start()) + 1)
                files[name] = {'code': code, 'line': html.count('\n', 0, m.start(2))}
                pages[page].append(name)
                # 用程式寫出來的載入：document.write('<script src="data/xxx.js?t=' + …)，檔名完整的才算
                srcs = re.findall(r'<script src="([^"\'?+]+\.js)', code)
            else:
                srcs = [src[1]]
            for url in srcs:
                rel = urllib.parse.unquote(url.partition('?')[0])
                if re.match(r'^(?:[a-z][a-z0-9+.-]*:|//)', rel, re.I):
                    continue   # 網路上的檔案
                if not os.path.isfile(os.path.join(ROOT, rel)):
                    missing.append('%s 要載入的檔案不存在：%s' % (page, rel))
                    continue
                files.setdefault(rel, {'code': read(rel), 'line': 0})
                pages[page].append(rel)
    return files, pages, missing


# 已經確認是故意的撞名：（名稱, 前面的檔案, 後面的檔案）: 原因
KNOWN_NAMES = {
    ('renderQuickSupplies', 'js/shop.js', 'js/quick-slots.js'): '快捷欄改版，用新版取代舊版（js/quick-slots.js 開頭有寫）',
}

DATA = {}


def node_result():
    if 'node' not in DATA:
        node = shutil.which('node')
        if not node:
            DATA['node'] = None
        else:
            r = subprocess.run([node, '-e', NODE], input=json.dumps({'files': DATA['files'], 'pages': DATA['pages']}).encode('utf-8'), capture_output=True)
            if r.returncode:
                raise RuntimeError('Node.js 執行失敗：' + r.stderr.decode('utf-8', 'replace')[:500])
            DATA['node'] = json.loads(r.stdout.decode('utf-8'))
    return DATA['node']


def check_syntax():
    r = node_result()
    return None if r is None else ['%s 第 %d 行：%s' % tuple(x) for x in r['syntax']]


def check_names():
    r = node_result()
    if r is None:
        return None
    groups = {}   # 同一組檔案撞名，常常好幾個頁面都有：合併成一條
    for page, name, later, earlier, fatal in r['clash']:
        if not fatal and (name, earlier, later) in KNOWN_NAMES:
            continue
        groups.setdefault((name, later, earlier, fatal), []).append(page)
    return ['「%s」：%s 和 %s 都用了這個名稱（%s）\n      頁面：%s' % (
        name, earlier, later, '後面那個檔案整個失效' if fatal else '後面的蓋掉前面的', '、'.join(p))
        for (name, later, earlier, fatal), p in groups.items()]


def check_loading():
    problems = list(DATA['missing'])
    last = DATA['pages'][GAME_HTML][-1]
    if last != 'js/boot.js':
        problems.append('%s 最後載入的是 %s，應該是 js/boot.js：把新檔案移到它前面' % (GAME_HTML, last))
    return problems


def run_tool(*args):
    def check():
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', args[0]), *args[1:]], capture_output=True)
        out = (r.stdout + r.stderr).decode('utf-8', 'replace').strip()
        return [out.replace('\n', '\n      ')] if r.returncode else []
    return check


CHECKS = [
    ('語法', check_syntax),
    ('撞名', check_names),
    ('載入的檔案和順序', check_loading),
    ('存檔登記', run_tool('check-saves.py')),
    ('HTML 沒有寫 ?v=', run_tool('stamp-versions.py', '--check')),
]


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    DATA['files'], DATA['pages'], DATA['missing'] = collect()
    print('檢查 %d 段程式、%d 個頁面' % (len(DATA['files']), len(DATA['pages'])))
    failed = skipped = 0
    for title, check in CHECKS:
        problems = check()
        if problems is None:
            skipped += 1
            print('－ %s：沒檢查（這台電腦沒有 Node.js）' % title)
        elif problems:
            failed += 1
            print('✗ %s：' % title)
            for p in problems:
                print('    ・' + p)
        else:
            print('✓ %s' % title)
    print('\n' + ('有 %d 項要處理' % failed if failed else '沒有發現問題') + ('，%d 項沒檢查' % skipped if skipped else ''))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
