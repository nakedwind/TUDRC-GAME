# -*- coding: utf-8 -*-
# ===== 舊存檔讀檔檢查 =====
# 用途：把收集到的存檔（設定裡匯出的 .json）一份一份放進遊戲，確認讀得進來。
#       改到存檔、背包、任務、裝備、地圖還原之後跑一次，就知道舊玩家的進度有沒有被弄壞。
#
# 需要先安裝（跟 tools/smoke-test.py 一樣，每台電腦一次）：
#   python -m pip install --user playwright
#   python -m playwright install chromium
#
# 用法（在遊戲資料夾裡執行，後面接放存檔的資料夾）：
#   python tools/save-check.py "D:/我放存檔的資料夾"
#   python tools/save-check.py "D:/我放存檔的資料夾" --only 飄飄        → 只檢查檔名有「飄飄」的
#
# 結果怎麼看：
#   ✓ 讀得進來
#   △ 要知道，但不是壞檔（例如地圖改過，保留的戰場會重新部署；地圖已經刪掉）
#   ✗ 讀不進來，要處理（這時候程式的結束代碼是 1）
#
# 注意：
# - 存檔是別人的東西，這個儲存庫是公開的：存檔不要放進遊戲資料夾。這個工具只讀存檔，不會改它。
# - 每一份都用全新、空白的瀏覽器打開，不會動到你自己瀏覽器裡的存檔。會自動靜音。
# - 匯出的檔案不包含「存檔欄位 1～6」，那些要另外手動測。
import argparse
import importlib.util
import json
import os
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # 遊戲資料夾（tools 的上一層）

# 開本機伺服器、靜音的寫法跟自動檢查共用，不另外寫一份（檔名有「-」，要用這種方式載入）
_spec = importlib.util.spec_from_file_location('smoke_test', os.path.join(ROOT, 'tools', 'smoke-test.py'))
smoke = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(smoke)

# 遊戲讀完檔之後，把它記得的進度拿出來
READ_STATE = """() => ({
  bag: [...supplyInventory], favor: { ...favorPoints }, favorMax: Object.fromEntries(Object.keys(favorPoints).map(id => [id, favorMax(id)])), favorKeys: { ...favorKeysGiven },
  missions: missionState, quests: questState, equip: equipState, costumes: costumeState,
  wallet: walletGet(), crystals: training.crystals, skills: training.skills, team: readStoredTeam('winter') || [],
  difficulty: currentDifficultyId(), renamed: OLD_ITEM_IDS,
  knownMissions: MISSIONS.map(m => m.id), knownQuests: questList().map(q => q.id), knownSkins: [...COSTUME_SKINS, ...COSTUME_ACCESSORIES].map(s => s.id), knownTeam: ROSTER,
})"""

# 把一場保留的戰場放回去，走的是遊戲「進場」的同一條路
RESTORE_BATTLE = """id => {
  const index = mapIndexById(id);
  if (index < 0) return { gone: true };
  switchMap(index);
  const saved = readCombatProgress()[id], out = { name: MAP.name, changed: saved.signature !== combatMapSignature(), outdated: combatSaveOutdated(saved), sameId: MAP.id === id };
  const count = g => ({ builds: (g.obstacles || []).filter(o => o.playerBuilt).length, cores: (g.cores || []).length, mates: (g.towers || []).length });
  try {   // 地圖改過的也試著解讀一次：確認存檔本身沒壞，只是地圖對不上
    const data = combatGraphDecode(saved.graph, MAP.stamps || []);
    if (!data.state || !data.state.player || !(data.walls instanceof Set)) throw new Error('戰場資料不完整');
    out.before = count(data.state);
  } catch (error) { out.broken = error.message; }
  const real = restoreCombatProgress; let restored = false;
  restoreCombatProgress = function () { restored = real(); return restored; };
  try { begin(false); } catch (error) { out.broken = '進場時出錯：' + error.message; } finally { restoreCombatProgress = real; }
  out.restored = restored; out.after = count(G); out.money = G.money; out.wallet = walletGet();
  return out;
}"""


# 內容是一整包資料的存檔（下面會拆開來比對的那些）
JSON_KEYS = ['tudrc-save-v1', 'tudrc_missions_v1', 'tudrc_quests_v1', 'tudrc_equipment_v1', 'tudrc_costumes_v1',
             'sentinel-crystals-v1', 'tudrc_team_v1', 'tudrc-combat-progress-v1']


def parse(data, key, fallback):
    try:
        value = json.loads(data.get(key) or 'null')
        return fallback if value is None else value
    except ValueError:
        return fallback


def broken_text(data):
    """文字本身就斷掉或壞掉、連拆都拆不開的存檔。不先查的話，下面會把它當成「本來就是空的」而誤報正常。"""
    out = []
    for key in JSON_KEYS:
        try:
            json.loads(data.get(key) or 'null')
        except ValueError:
            out.append(key)
    return out


def show(items):
    items = [str(x) for x in items]
    return '、'.join(items[:8]) + ('…等 %d 項' % len(items) if len(items) > 8 else '')


def check_progress(data, got):
    """比對「存檔裡寫的」和「遊戲讀到的」。回傳 [(項目, 讀不進來的, 要知道的, 正常時的說明)]。"""
    save = parse(data, 'tudrc-save-v1', {})
    missions = parse(data, 'tudrc_missions_v1', {})
    quests = parse(data, 'tudrc_quests_v1', {})
    equip = parse(data, 'tudrc_equipment_v1', {})
    costumes = parse(data, 'tudrc_costumes_v1', {})
    training = parse(data, 'sentinel-crystals-v1', {})
    rows = []

    # 背包：改過名字的道具先換成新名字再比（跟遊戲用同一張對照表）
    want, have = {}, dict(got['bag'])
    for item, n in save.get('inventory') or []:
        item = got['renamed'].get(item, item)
        want[item] = want.get(item, 0) + n
    rows.append(('背包', ['%s 應該有 %s 個，只讀到 %s 個' % (k, n, have.get(k, 0)) for k, n in want.items() if have.get(k, 0) < n],
                 [], '%d 種' % len(want)))

    bad, note = [], []
    for field in ('cleared', 'reached', 'briefed', 'fundedMaps', 'bossDown', 'opened'):
        lost = [x for x in missions.get(field) or [] if x not in got['missions'][field]]
        if lost:
            bad.append('區域紀錄（%s）少了 %s' % (field, show(lost)))
    gone = [x for x in missions.get('cleared') or [] if x not in got['knownMissions']]
    if gone:
        bad.append('已控制的區域在遊戲裡找不到：' + show(gone))
    rows.append(('區域任務', bad, note, '已控制 %d 區' % len(missions.get('cleared') or [])))

    bad, note = [], []
    active, done = quests.get('active') or {}, quests.get('done') or []
    lost = [k for k in active if k not in got['quests']['active'] and k not in got['quests']['done']] + [k for k in done if k not in got['quests']['done']]
    if lost:
        bad.append('支線進度不見了：' + show(lost))
    gone = [k for k in [*active, *done] if k not in got['knownQuests']]
    if gone:
        note.append('支線已經從遊戲刪掉：' + show(gone))
    rows.append(('支線任務', bad, note, '進行中 %d、完成 %d' % (len(active), len(done))))

    bad = ['%s 的好感應該是 %s，讀到 %s' % (k, v, got['favor'].get(k)) for k, v in (save.get('favor') or {}).items() if got['favor'].get(k) != min(v, got['favorMax'].get(k, v))]   # 超過上限的讀檔時會拉回上限，不算錯
    bad += ['%s 給過的鑰匙數應該是 %s，讀到 %s' % (k, v, got['favorKeys'].get(k)) for k, v in (save.get('favorKeys') or {}).items() if got['favorKeys'].get(k) != v]
    rows.append(('好感', bad, [], '%d 人' % len(save.get('favor') or {})))

    bad = ['%s 應該是 Lv%s，讀到 %s' % (k, lv, got['equip']['inst'].get(k)) for k, lv in (equip.get('inst') or {}).items() if got['equip']['inst'].get(k) != lv]
    bad += ['武器 %s 應該是 Lv%s，讀到 %s' % (k, lv, got['equip']['weapons'].get(k)) for k, lv in (equip.get('weapons') or {}).items() if (got['equip']['weapons'].get(k) or 0) < lv]
    bad += ['開發好的建築不見了：' + k for k, on in (equip.get('builds') or {}).items() if on and not got['equip']['builds'].get(k)]
    bad += ['%s 欄位穿的是 %s，讀到 %s' % (slot, k, got['equip']['equipped'].get(slot)) for slot, k in (equip.get('equipped') or {}).items() if k and k not in got['equip']['equipped'].values()]
    rows.append(('裝備和武器', bad, [], '裝備 %d 件' % len(equip.get('inst') or {})))

    owned = costumes.get('owned') or {}
    bad = ['%s 應該有 %s 件，讀到 %s' % (k, n, got['costumes']['owned'].get(k, 0)) for k, n in owned.items() if got['costumes']['owned'].get(k, 0) < n]
    bad += ['送給 %s 的服裝不見了：%s' % (who, show(lost)) for who, lst in (costumes.get('gifted') or {}).items()
            for lost in [[x for x in lst if x not in got['costumes']['gifted'].get(who, [])]] if lost]
    gone = [k for k in owned if k not in got['knownSkins']]
    rows.append(('服裝', bad, ['服裝已經從遊戲刪掉：' + show(gone)] if gone else [], '%d 種' % len(owned)))

    money = data.get('tudrc_wallet_v1')
    bad = [] if money is None or float(money) == got['wallet'] else ['應該是 $%s，讀到 $%s' % (money, got['wallet'])]
    if training.get('crystals', got['crystals']) != got['crystals']:
        bad.append('異質碎片應該是 %s，讀到 %s' % (training['crystals'], got['crystals']))
    rows.append(('錢包和碎片', bad, [], '$%s、碎片 %s' % (got['wallet'], got['crystals'])))

    bad = ['%s 的技能等級不一樣' % k for k, v in (training.get('skills') or {}).items() if got['skills'].get(k) != v]
    team = parse(data, 'tudrc_team_v1', [])
    lost = [x for x in team if x not in got['team'] or x not in got['knownTeam']]   # 比的是存下來的名單；住院、隊長不能編入這類規則是出勤時才套用
    if lost:
        bad.append('出勤名單少了 ' + show(lost))
    rows.append(('隊員', bad, [], '名單 %d 人、技能 %d 人' % (len(team), len(training.get('skills') or {}))))

    level = data.get('tudrc_difficulty_v1')
    rows.append(('難度', ['應該是 %s，讀到 %s' % (level, got['difficulty'])] if level and level != got['difficulty'] else [],
                 [] if level else ['存檔沒有難度記錄，當成 %s' % got['difficulty']], str(got['difficulty'])))
    return rows


def check_battle(page, map_id, errors):
    """放回一場保留的戰場。回傳（記號, 地圖名稱, 說明）。"""
    errors.clear()
    r = page.evaluate(RESTORE_BATTLE, map_id)
    if r.get('gone'):
        return '△', map_id, '這張地圖已經從遊戲刪掉，這場戰鬥不會再用到'
    page.wait_for_timeout(1200)   # 讓遊戲真的跑一下，才看得到進場後的錯誤
    if r['outdated']:   # 格式換過版本：遊戲會刻意放棄這場戰鬥，讀不讀得懂都沒關係
        return '△', r['name'], '戰場存檔是舊版格式，會重新部署（正常）'
    if r.get('broken'):
        return '✗', r['name'], '戰場資料壞了：' + r['broken']
    if errors:
        return '✗', r['name'], '進場後出現程式錯誤：' + errors[0]
    if r['changed']:
        return '△', r['name'], '存檔之後地圖改過，會重新部署（正常）；戰場資料本身讀得懂'
    if not r['restored']:
        return '✗', r['name'], '地圖沒有改過，卻放不回去'
    if r['after']['builds'] < r['before']['builds'] or r['after']['cores'] != r['before']['cores']:
        return '✗', r['name'], '放回去之後數量不對：之前 %s，之後 %s' % (r['before'], r['after'])
    if int(r['money']) != r['wallet']:
        return '✗', r['name'], '經費 $%s 跟錢包 $%s 不一樣' % (r['money'], r['wallet'])
    return '✓', r['name'], '建築 %d、核心 %d' % (r['after']['builds'], r['after']['cores'])


def check_file(browser, path, port):
    """檢查一份存檔，回傳（✗ 幾項, △ 幾項）。"""
    print('\n■ ' + os.path.basename(path))
    with open(path, encoding='utf-8-sig') as f:
        pack = json.load(f)
    data = pack.get('data') if isinstance(pack, dict) and pack.get('game') == 'TUDRC' else None
    if not isinstance(data, dict):
        print('  ✗ 這不是遊戲匯出的存檔')
        return 1, 0
    base = 'http://127.0.0.1:%d/' % port
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='zh-TW')   # 全新暫存
    ctx.add_init_script(smoke.MUTE_SCRIPT)
    page, errors = ctx.new_page(), []
    page.on('pageerror', lambda e: errors.append(smoke.tidy(e, port)))
    bad = notes = 0
    for key in broken_text(data):
        bad += 1
        print('  ✗ 這一份存檔的內容斷掉或壞掉，整份讀不出來：' + key)
    try:
        page.goto(base + 'data/save-keys.js')   # 先開一個不會執行遊戲的檔案，把存檔放進去，再開遊戲
        page.evaluate("data => { for (const [k, v] of Object.entries(data)) if (typeof v === 'string' && /^(tudrc|sentinel)/.test(k)) localStorage.setItem(k, v); }", data)
        page.goto(base + urllib.parse.quote('塔防原型.html'), wait_until='load', timeout=90000)
        page.wait_for_function("() => !document.getElementById('overlay').classList.contains('booting')", timeout=90000)
        page.wait_for_timeout(500)
        if errors:
            print('  ✗ 打開遊戲時出現程式錯誤：' + errors[0])
            bad += 1
        for title, problems, infos, ok in check_progress(data, page.evaluate(READ_STATE)):
            bad += len(problems)
            notes += len(infos)
            for text in problems:
                print('  ✗ %s：%s' % (title, text))
            for text in infos:
                print('  △ %s：%s' % (title, text))
            if not problems and not infos:
                print('  ✓ %s（%s）' % (title, ok))
        battles = list(parse(data, 'tudrc-combat-progress-v1', {}))
        print('  保留的戰場 %d 場' % len(battles))
        for map_id in battles:
            mark, name, text = check_battle(page, map_id, errors)
            bad += mark == '✗'
            notes += mark == '△'
            print('    %s %s：%s' % (mark, name, text))
    except Exception as exc:   # 一份出事不影響其他份，最後一起列出來
        bad += 1
        print('  ✗ 檢查到一半停住：' + smoke.tidy(str(exc).splitlines()[0], port))
    ctx.close()
    return bad, notes


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='把收集到的存檔一份一份放進遊戲，確認讀得進來。')
    ap.add_argument('folder', help='放存檔（匯出的 .json）的資料夾，不要放在遊戲資料夾裡')
    ap.add_argument('--only', default='', help='只檢查檔名包含這段文字的')
    ap.add_argument('--port', type=int, default=8791)
    args = ap.parse_args()
    if not os.path.isdir(args.folder):
        sys.exit('找不到這個資料夾：' + args.folder)
    files = sorted(f for f in os.listdir(args.folder) if f.lower().endswith('.json') and args.only in f)
    if not files:
        sys.exit('這個資料夾裡沒有符合的存檔（.json）')

    from playwright.sync_api import sync_playwright   # 放這裡：沒裝 Playwright 時，上面的說明還看得到
    server, totals = smoke.start_server(args.port), {}
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for name in files:
                totals[name] = check_file(browser, os.path.join(args.folder, name), args.port)
            browser.close()
    finally:
        server.kill()

    print('\n===== 結果 =====')
    for name, (bad, notes) in totals.items():
        print('%s %s：%s' % ('✗' if bad else '✓', name, ('有 %d 項讀不進來' % bad if bad else '讀得進來') + ('，%d 項要知道' % notes if notes else '')))
    sys.exit(1 if any(bad for bad, _ in totals.values()) else 0)


if __name__ == '__main__':
    main()
