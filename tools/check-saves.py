# ===== 存檔登記檢查 =====
# 為什麼需要：遊戲的存檔分成很多份，各系統自己存。新增一份卻忘了登記，開新遊戲時就不會清掉，
#   上一輪的東西會留到新遊戲（2026-12 的游泳圈、艾德林隊名單就是這樣漏的），平常又看不出來。
#
# 用法：python tools/check-saves.py
#   只檢查、不改任何檔案。沒問題結束碼是 0，有問題是 1。
#
# 檢查什麼（只看遊戲主頁 塔防原型.html 會載入的程式；只有編輯器用的不管）：
#   1. 程式用到的每個存檔，都要登記在下面其中一份（只能登記一份）：
#      ・js/new-game.js 的 progressKeys ＝玩家進度，開新遊戲會清掉
#      ・data/save-keys.js               ＝其他（設定、系統、編輯器暫存），寫明為什麼不清
#   2. data/missions.js 的 SQUADS 每一隊，名單都要在 progressKeys 裡
#   另外會提醒「登記了、但程式已經沒在用」的名稱（只提醒，不算錯）
#
# 查不到的情況：把 localStorage 換個名字再用，而且存檔名稱又不是 tudrc 開頭。新存檔請照慣例用 tudrc_ 開頭。
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME_HTML = '塔防原型.html'
PROGRESS_FILE = 'js/new-game.js'
LIST_FILE = 'data/save-keys.js'
KINDS = {'setting', 'system', 'editor', 'pending'}

# 直接寫在程式裡、tudrc 開頭的名稱
NAME = re.compile(r'''(['"`])(tudrc[-_][\w\-]*)(?:\1|\$\{)''', re.IGNORECASE)
# 存取存檔的地方：抓到左括號（或左中括號）為止，後面第一個參數就是名稱
ACCESS = re.compile(r'(?:(?:localStorage|sessionStorage)\s*(?:\?\.|\.)\s*(?:getItem|setItem|removeItem)\s*\(|indexedDB\s*\.\s*open\s*\(|(?:localStorage|sessionStorage)\s*\[)')
LITERAL = re.compile(r'''^(['"`])([^'"`$]+)\1$''')
LITERAL_PREFIX = re.compile(r'''^(?:(['"])([^'"]+)\1\s*\+|`([^`$]+)\$\{)''')


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def strip_line_comments(text):
    """拿掉 // 後面的說明（只用在兩份清單，裡面沒有網址）。"""
    return re.sub(r'//.*', '', text)


def game_files():
    """遊戲主頁會載入的 js，加上主頁自己（裡面也有小段程式）。"""
    html = re.sub(r'<!--.*?-->', '', read(GAME_HTML), flags=re.S)
    files = [GAME_HTML]
    for src in re.findall(r'<script\b[^>]*?\bsrc="([^"]+)"', html, re.I):
        rel = urllib.parse.unquote(src.partition('?')[0])
        if not re.match(r'^(?:[a-z][a-z0-9+.-]*:|//)', rel, re.I) and os.path.isfile(os.path.join(ROOT, rel)) and rel not in files:
            files.append(rel)
    return files


def block(text, start, end, where):
    a = text.find(start)
    b = text.find(end, a)
    if a < 0 or b < 0:
        sys.exit('檢查工具看不懂 %s：找不到「%s」。如果改過寫法，tools/check-saves.py 要一起改。' % (where, start))
    return text[a + len(start):b]


def load_lists():
    progress = [m[1] for m in re.findall(r'''(['"])([^'"]+)\1''', strip_line_comments(block(read(PROGRESS_FILE), 'const progressKeys = [', '\n  ];', PROGRESS_FILE)))]
    text = read(LIST_FILE)
    other, bad = {}, []
    for line in block(text, 'const SAVE_KEYS_OTHER = {', '\n};', LIST_FILE).split('\n'):
        line = line.strip()
        if not line or line.startswith('//'):
            continue
        m = re.match(r"^'([^']+)':\s*\{\s*kind:\s*'(\w+)',\s*(prefix:\s*true,\s*)?why:\s*'([^']+)'\s*\},?$", line)
        if not m or m[2] not in KINDS:
            bad.append('%s 這一行的寫法不對：%s' % (LIST_FILE, line[:80]))
        elif m[1] in other:
            bad.append('%s 重複登記：%s' % (LIST_FILE, m[1]))
        else:
            other[m[1]] = {'kind': m[2], 'prefix': bool(m[3])}
    dynamic = {}
    for m in re.finditer(r"'([^']+)':\s*\[([^\]]*)\]", strip_line_comments(block(text, 'const SAVE_KEYS_DYNAMIC = {', '\n};', LIST_FILE))):
        dynamic[m[1]] = set(re.findall(r"'([^']+)'", m[2]))
    return progress, other, dynamic, bad


def first_arg(text, i):
    """從括號後面開始，取出第一個參數（遇到最外層的逗號或右括號為止）。"""
    depth, quote, start = 0, None, i
    while i < len(text) and i - start < 300:
        ch = text[i]
        if quote:
            if ch == '\\':
                i += 1
            elif ch == quote:
                quote = None
        elif ch in '\'"`':
            quote = ch
        elif ch in '([{':
            depth += 1
        elif ch in ')]}':
            if depth == 0:
                break
            depth -= 1
        elif ch == ',' and depth == 0:
            break
        i += 1
    return text[start:i].strip()


def resolve(arg, rel, texts):
    """把參數換成實際的存檔名稱。回傳（名稱, 是不是只有開頭）；看不出來回傳 None。"""
    m = LITERAL.match(arg)
    if m:
        return m[2], False
    m = LITERAL_PREFIX.match(arg)
    if m:
        return m[2] or m[3], True
    if re.match(r'^[A-Z][A-Z0-9_]*$', arg):          # 全大寫的固定名稱：找 const X = '名稱'
        # 小寫的 key、k 到處都在用，會對到不相干的字，所以不猜，當成「看不出來」由人確認
        pat = re.compile(r'(?:\b(?:const|let|var)\s+|,\s*)' + re.escape(arg) + r'''\s*=\s*(['"`])([^'"`$]+)\1''')
    elif re.match(r'^[A-Za-z_$][\w$]*(?:\.[\w$]+)+$', arg):   # 設定裡的欄位：找 欄位: '名稱'
        pat = re.compile(r'\b' + re.escape(arg.rsplit('.', 1)[1]) + r'''\s*:\s*(['"`])([^'"`$]+)\1''')
        m = pat.search(texts[rel])
        return (m[2], False) if m else None
    else:
        return None
    for name in [rel] + [f for f in texts if f != rel]:
        m = pat.search(texts[name])
        if m:
            return m[2], False
    return None


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    progress, other, dynamic, problems = load_lists()
    progress_set = set(progress)
    prefixes = [k for k, v in other.items() if v['prefix']]
    files = game_files()
    texts = {rel: read(rel) for rel in files}
    # 登記清單本身不算「有在用」：換成一樣多的空行，行號才不會跑掉
    listed = block(texts[PROGRESS_FILE], 'const progressKeys = [', '\n  ];', PROGRESS_FILE)
    texts[PROGRESS_FILE] = texts[PROGRESS_FILE].replace(listed, '\n' * listed.count('\n'), 1)

    used, unknown = {}, []          # used：名稱 → 第一次出現在哪裡
    for rel in files:
        text = texts[rel]
        line_of = lambda pos: '%s:%d' % (rel, text.count('\n', 0, pos) + 1)
        for m in NAME.finditer(text):
            used.setdefault(m[2], line_of(m.start()))
        for m in ACCESS.finditer(text):
            arg = first_arg(text, m.end())
            found = resolve(arg, rel, texts)
            if found:
                used.setdefault(found[0], line_of(m.start()))
            elif arg not in dynamic.get(rel, ()):
                unknown.append((line_of(m.start()), arg))

    missing = [(k, at) for k, at in used.items()
               if k not in progress_set and k not in other and not any(k.startswith(p) for p in prefixes)]
    for name, at in sorted(missing):
        problems.append('沒登記的存檔：%s（%s）\n      開新遊戲該清掉 → 加進 %s 的 progressKeys\n      不該清掉 → 加進 %s，寫明為什麼' % (name, at, PROGRESS_FILE, LIST_FILE))
    for at, arg in unknown:
        problems.append('看不出是哪個存檔：%s 的「%s」\n      確認它用到的存檔都登記了，再把這個寫法加進 %s 的 SAVE_KEYS_DYNAMIC' % (at, arg, LIST_FILE))
    for name in progress:
        if name in other:
            problems.append('兩份清單都有：%s（只能留一份）' % name)
    for name in sorted({k for k in progress if progress.count(k) > 1}):
        problems.append('%s 的 progressKeys 重複：%s' % (PROGRESS_FILE, name))

    # 每一隊的名單（溫特隊用 tudrc_team_v1，其他隊是 tudrc_team_<代號>_v1，見 js/team.js 的 squadTeamStore）
    squads = re.findall(r'^\s*(\w+)\s*:\s*\{', block(read('data/missions.js'), 'const SQUADS = {', '\n};', 'data/missions.js'), re.M)
    rosters = {s: 'tudrc_team_v1' if s == 'winter' else 'tudrc_team_%s_v1' % s for s in squads}
    for squad, name in rosters.items():
        if name not in progress_set:
            problems.append('隊伍「%s」的名單沒登記：%s\n      加進 %s 的 progressKeys' % (squad, name, PROGRESS_FILE))

    stale = [k for k in list(progress) + list(other) if k not in used and k not in rosters.values()]

    count = lambda kind: sum(v['kind'] == kind for v in other.values())
    print('看了 %d 個檔案。玩家進度 %d、設定 %d、系統 %d、編輯器 %d、還沒決定 %d' % (
        len(files), len(progress), count('setting'), count('system'), count('editor'), count('pending')))
    for name in stale:
        print('  提醒：登記了，但遊戲程式裡找不到：%s' % name)
    if problems:
        print('\n找到 %d 個問題：' % len(problems))
        for p in problems:
            print('  ✗ ' + p)
        sys.exit(1)
    print('沒問題：用到的存檔都登記了')


if __name__ == '__main__':
    main()
