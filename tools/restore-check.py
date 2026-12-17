# ===== 戰場還原檢查（架構維護 B1）=====
# 用途：每張戰鬥地圖、每條「記下戰場 → 放回去」的路線都實際跑一次，比對放回去前後一不一樣。
#       架構整理 C（統一換地圖、統一放回戰場）、E（機關自己回報擋哪些格子）每一步改完都要跑，
#       確認還原沒有漏掉東西。
#
# 會跑的路線：
#   保留進度-回基地   選「保留進度」回應變中心，再出擊回來（js/combat-progress.js 的 suspend／restoreCombatProgress）
#   保留進度-走出入口 保留進度後走去別張戰鬥地圖，再走回來
#   存檔欄位         設定 → 存檔 1～6 存下現場，再讀回來（snapshotSceneForSlot／restoreSlotScene）
#   時間暫停         走進「時間混亂的房間」再走回來（pauseBattleForStory／resumePausedBattle）
#   回憶劇情         從遊戲裡看一段回憶再回來（js/story-scene.js 的 playFromGame／backToGame）
#   戰敗             溫特倒下 → 按「送回醫院休養」→ 從醫院回到這張地圖（suspendDefeatedBattle／returnToHospital）
#                    新手區戰敗是當場重新挑戰，不會送醫院，這條路線跳過
#
# 比對的內容（架構總整理「戰場要還原的內容」三層）：
#   1. G 裡的重點：怪物、核心、隊員、建築數量、錢
#   2. G 外面跟著戰場的：1 樓／2 樓擋路格、2 樓地面、門、電路、電梯、發電機、閘門、可炸牆、置物箱、列車…
#   3. 永久存檔：解封的入口、刷卡打開的閘門、捷運站發電機、置物箱…（放回去前後不應該變）
#   4. 東西的總數：背包＋地上＋隊員手上＋嚮導身上的補給＋營地物資箱，每種道具加起來前後要一樣；錢包也比
#      （戰場本身一樣、但東西多出來或不見的問題，例如「救生圈多一個」，只看前 3 層抓不到）
#
# 需要先安裝（每台電腦一次，跟 tools/smoke-test.py 一樣）：
#   python -m pip install --user playwright
#   python -m playwright install chromium
#
# 常用寫法（在遊戲資料夾裡執行）：
#   python tools/restore-check.py
#       → 全部地圖、全部路線，報告存到 docs/檢查紀錄/<日期時間>_還原檢查/
#   python tools/restore-check.py --maps W118 R89
#       → 只檢查名稱或 id 含有這些字的地圖
#   python tools/restore-check.py --routes 存檔欄位 時間暫停
#       → 只跑這幾條路線
#   python restore-check.py --root "遊戲資料夾" --out "報告資料夾"
#       → 程式不放在遊戲資料夾的 tools/ 裡時，指定遊戲在哪裡、報告要存哪裡
#
# 注意：
# - 會自己開一個本機伺服器（預設 8791 埠），用全新、空白的瀏覽器暫存、測試模式、靜音打開遊戲，
#   不會動到你自己瀏覽器裡的存檔，也不會改到專案裡的檔案（報告除外）。
# - 「把戰場弄亂」：讓遊戲跑幾秒，再打開閘門、炸開可炸牆、打開門、置物箱、電源、發電機，借一位隊員救生圈，
#   這樣才比得出機關狀態有沒有被放回去。
# - 存檔欄位在真的遊戲裡會重新整理網頁；這裡不重新整理，所以「上一張地圖留下來的東西」在這條路線上可能比實際多。
# - 只比對、只報告，不會修任何東西。報告裡的 ✗ 不一定是 bug，要看是哪一項（有些差異是刻意的，列在 EXPECTED）。
import argparse
import datetime
import glob
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ROOT = os.path.join(ROOT, 'docs', '檢查紀錄')
GAME_PAGE = '塔防原型.html'
ROUTES = ['保留進度-回基地', '保留進度-走出入口', '存檔欄位', '時間暫停', '回憶劇情', '戰敗']

# 刻意會不一樣的項目：路線 → 項目名稱（報告裡標「預期」，不算 ✗）
EXPECTED = {
    '保留進度-回基地': {'隊員': '接續作戰時隊員照基地的編隊和 HP 重新放（resumeSquadFromBase、resumeVitals）',
                       '道具總數（救生圈以外）': '經過應變中心再出勤時，營地物資箱會補貨（stockCampSupplyForSortie），嚮導重新拿補給'},
    '保留進度-走出入口': {'隊員': '住院中、沒編入的人不會跟著舊戰場出現（dropNonTeamTowers）；HP 照現在的（resumeVitals）'},
    '戰敗': {'隊員': '接續作戰時隊員照基地的編隊和 HP 重新放（resumeSquadFromBase、resumeVitals）',
            '道具總數（救生圈以外）': '經過應變中心再出勤時，營地物資箱會補貨（stockCampSupplyForSortie），嚮導重新拿補給'},
}

# 已知、決定先不修的問題：報告裡標「已知」，不算 ✗（修好之後從這裡拿掉，才會繼續盯著）
KNOWN_RING = '隊員拿著救生圈時離開戰場，救生圈還給溫特，但存起來的戰場裡隊員手上還有（12/17 Js 決定先不修）'
KNOWN = {rn: {'救生圈總數': KNOWN_RING} for rn in ['保留進度-回基地', '保留進度-走出入口', '存檔欄位', '戰敗']}
SKIP_KEYS = lambda rn: set(EXPECTED.get(rn, {})) | set(KNOWN.get(rn, {}))   # 不算 ✗ 的項目

MUTE_SCRIPT = """
(() => {
  const t = setInterval(() => { try { if (window.Howler) Howler.mute(true); } catch (e) {} }, 200);
  setTimeout(() => clearInterval(t), 3600000);
})();
"""

# 在遊戲頁面裡執行的檢查程式（全部放在 window.__rc，不改遊戲本身的任何函式）
HARNESS = r"""
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const S = v => [...(v || [])].map(String).sort();
  const has = name => { try { return typeof eval(name) !== 'undefined'; } catch (_) { return false; } };
  const val = name => { try { return eval(name); } catch (_) { return undefined; } };
  const PERMA = ['tudrc_mrt_unlocked_v1', 'tudrc_mrt_gates_v1', 'tudrc_dynamos_v1', 'tudrc_story_builds_v1', 'tudrc_vending_stock_v1', 'tudrc_claw_machine_v2'];
  const stampKey = s => s ? [s.id, s.c, s.r].join(',') : '?';
  const notices = () => (document.getElementById('systemNotices') || {}).textContent || '';
  const clearNotices = () => { const n = document.getElementById('systemNotices'); if (n) n.replaceChildren(); };

  // ---- 指紋：放回去前後要一樣的東西 ----
  function fingerprint() {
    const out = {}, put = (k, f) => { try { out[k] = f(); } catch (e) { out[k] = '（讀不到：' + (e && e.message || e) + '）'; } };
    // 第 2 層：G 外面、跟著戰場的
    put('1樓擋路格', () => S(mapWalls));
    put('擋路格像素微調', () => Object.keys(mapSolidOffsets || {}).sort().map(k => k + '=' + JSON.stringify(mapSolidOffsets[k])));
    put('2樓擋路格', () => has('floor2Solid') ? S(floor2Solid) : []);
    put('2樓擋路格像素微調', () => has('floor2SolidOffsets') ? Object.keys(floor2SolidOffsets).sort() : []);
    put('2樓牆面', () => has('floor2WallFace') ? S(floor2WallFace) : []);
    put('2樓地面', () => has('deckCells') ? S(deckCells) : []);
    put('門', () => (mapDoors || []).map(d => stampKey(d.stamp || d.s) + ':' + (d.open ? '開' : '關')).sort());
    put('門加的擋路格', () => S(doorAddedWalls));
    put('電路', () => S(mapPowerOn));
    put('電梯', () => openElevatorStamp ? stampKey(openElevatorStamp) : '關');
    put('發電機', () => has('dynamoSnapshot') ? S(dynamoSnapshot() || []) : []);
    put('閘門、封鎖入口', () => (G.mrtLocks || []).map(l => stampKey(l.stamp) + ':' + (l.open ? '開' : '關')).sort());
    put('閘門加的擋路格', () => S(val('mrtAddedWalls')));
    put('閘門加的2樓擋路格', () => S(val('mrtAdded2F')));
    put('可炸牆', () => G.wallStage instanceof Map ? [...G.wallStage].map(([s, v]) => stampKey(s) + ':' + v).sort() : []);
    put('可炸牆加的擋路格', () => S(val('breakableWallCells')));
    put('可炸牆本身的擋路格', () => S(val('breakableWallSolid')));
    put('置物箱加的擋路格', () => S(val('storageAddedWalls')));
    put('2樓物件加的擋路格', () => S(val('propAddedWalls2F')));
    put('列車加的擋路格', () => S(val('mrtTrainWalls')));
    put('列車', () => (G.mrtTrains || []).map((tr, i) => i + ':' + tr.state + ' 2樓清掉' + (tr.cleared2 || []).length + ' 臨時地面' + (tr.addedDeck || []).length + ' 拿掉牆面' + (tr.clearedFace || []).length));
    put('只是圖片的列車', () => has('mrtStaticTrains') ? mrtStaticTrains.length : 0);
    put('閘門格子清單', () => S(val('mrtGateCells')));
    put('笑臉', () => has('smilers') ? smilers.length : 0);
    put('最終BOSS懸崖牆', () => S(val('ffAddedWalls')));
    // 第 1 層：G 裡的重點
    put('怪物', () => (G.enemies || []).map(e => e.type + ':' + Math.round(e.hp)).sort());
    put('核心', () => (G.cores || []).map(c => Math.round(c.hp) + (c.awake ? ' 醒' : ' 睡') + (c.dead ? ' 破' : '')).sort());
    put('隊員', () => (G.towers || []).map(t => t.type + ':' + Math.round(t.hp)).sort());
    put('建築與障礙物', () => (G.obstacles || []).length);
    put('錢', () => Math.round(G.money || 0));
    put('錢包', () => Math.round(walletGet()));
    // 第 4 層：東西的總數（每種道具在背包、地上、隊員身上、營地物資箱加起來）
    const totals = itemTotals();
    put('救生圈總數', () => totals[SWIM_RING.itemId] || 0);
    put('道具總數（救生圈以外）', () => Object.keys(totals).filter(k => k !== SWIM_RING.itemId && totals[k]).sort().map(k => k + '=' + totals[k]));
    // 第 3 層：永久存檔
    put('永久存檔', () => PERMA.filter(k => localStorage.getItem(k)).map(k => k + '=' + localStorage.getItem(k)));   // 空的不記：第一次去基地、劇情地圖才建立的不算
    return out;
  }

  const LATE_KEYS = ['錢包', '救生圈總數', '道具總數（救生圈以外）'];
  function itemTotals() {
    const tot = {}, add = (k, n) => { if (typeof n === 'number' && n) tot[k] = (tot[k] || 0) + n; };
    const fromBox = k => Object.keys(SUPPLY_KEY_OF).find(id => SUPPLY_KEY_OF[id] === k) || k;   // 物資箱裡杏仁水記成 almond
    for (const [id, n] of supplyInventory) add(id, n);   // 背包
    for (const g of G.groundItems || []) add(g.id, g.qty || 1);   // 地上
    for (const t of G.towers || []) {   // 隊員身上
      if (t.ownRing) add(SWIM_RING.itemId, 1);
      if (t.kit) for (const [k, n] of Object.entries(t.kit)) add(k, n);   // 嚮導的急救包、杏仁水
    }
    if (G.player && G.player.swimRing) add(SWIM_RING.itemId, 1);   // 溫特正坐在救生圈上
    if (!MAP_SAFE) for (const [k, n] of Object.entries(campBox())) add(fromBox(k), n);   // 這張地圖的營地物資箱
    return tot;
  }

  function diff(a, b) {
    const res = {};
    for (const k of Object.keys(a)) {
      const x = a[k], y = b[k];
      if (JSON.stringify(x) === JSON.stringify(y)) continue;
      if (Array.isArray(x) && Array.isArray(y)) {
        const sx = new Set(x), sy = new Set(y);
        const lost = x.filter(v => !sy.has(v)), extra = y.filter(v => !sx.has(v));
        if (k === '永久存檔' && !lost.length) continue;   // 只多出新的鍵（第一次建立）：不算
        res[k] = { before: x.length, after: y.length, lost: lost.slice(0, 6), lostN: lost.length, extra: extra.slice(0, 6), extraN: extra.length };
      } else res[k] = { before: x, after: y };
    }
    return res;
  }

  // ---- 地圖 ----
  const byId = id => mapList().find(m => m && m.id === id);
  function battleMaps() {
    const seen = new Set(), list = [], queue = (MISSIONS || []).map(m => m.map).filter(Boolean);
    while (queue.length) {
      const id = queue.shift(); if (!id || seen.has(id)) continue; seen.add(id);
      const m = byId(id); if (!m || m.story) continue;
      list.push({ id: m.id, name: m.name });
      for (const p of m.portals || []) if (p.to && !seen.has(p.to)) queue.push(p.to);
    }
    return list;
  }
  const storyMap = () => mapList().find(m => m && m.story);
  function otherBattleMap(id) { const l = battleMaps().find(m => m.id !== id); return l && l.id; }
  function memorySceneId() {
    const all = typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {};
    for (const [id, sc] of Object.entries(all)) if (sc && sc.map && byId(sc.map) && !sc.draft) return id;
    return null;
  }

  async function go(id) { switchMap(mapIndexById(id)); await wait(700); }
  // 第一次進某些地圖會先播劇情（例如新手區的開場，會把畫面帶到別張地圖）：跳過劇情，再回到要檢查的地圖
  async function leaveStory() {
    for (let i = 0; i < 6 && StoryScene.active(); i++) { document.querySelector('[data-story-action="exit"]')?.click(); await wait(300); }
  }
  async function goBase() { switchMap(mapIndexOf(MISSION_BASE.map)); await wait(700); begin(false); await wait(400); }

  // 開一場全新的戰場，再把它弄亂
  async function fresh(id, runMs) {
    if (typeof clearCombatProgress === 'function') clearCombatProgress(id);
    if (typeof queueSlotScene === 'function') queueSlotScene(null);
    await go(id); begin(false); await wait(300);
    for (let i = 0; i < 3 && (StoryScene.active() || MAP.id !== id); i++) { await leaveStory(); await go(id); begin(false); await wait(300); }
    if (MAP.id !== id) throw new Error('進不去這張地圖（被劇情帶走了）');
    window.TEST_MODE = true;
    if (G.player) G.player.hp = G.player.maxhp = 1e9;
    await wait(runMs);   // 讓列車、怪物、計時跑一下
    const did = [];
    try { for (const l of G.mrtLocks || []) { if (!l.open) { l.open = true; l.opening = false; applyMrtLock(l); did.push('閘門'); } } } catch (e) { did.push('閘門失敗'); }
    try { for (const s of (typeof breakableWallStamps === 'function' ? breakableWallStamps() : [])) { openBreakableWall(s); did.push('可炸牆'); } } catch (e) { did.push('可炸牆失敗'); }
    try { for (const d of mapDoors || []) if (!d.open && setDoorOpen(d, true, true)) did.push('門'); } catch (e) { did.push('門失敗'); }
    try { for (const p of (typeof storagePropEntries === 'function' ? storagePropEntries() : [])) if (p.kind === 'closed') { unlockedStorageLockers.add(p.token); did.push('置物箱'); } if (did.includes('置物箱')) setupStorageBoxWalls(); } catch (e) { did.push('置物箱失敗'); }
    try { for (const c of [1, 2, 3]) if (!mapPowerIsOn(c)) { toggleMapPower(c); did.push('電路'); } } catch (e) { did.push('電路失敗'); }
    try { for (const s of (typeof storagePropSpots === 'function' ? storagePropSpots() : [])) if (storagePropKindCached(s.id) === 'dynamo') { const t = storagePropToken(s.id, s.c, s.r, s.layer, s.stamp?.ox || 0, s.stamp?.oy || 0); if (!dynamoIsOn(t)) { toggleDynamo(t); did.push('發電機'); } } } catch (e) { did.push('發電機失敗'); }
    try { const t = (G.towers || []).find(t => t.hp > 0 && !t.ownRing); if (t) { t.ownRing = true; swimRingSaveLent(); did.push('借救生圈'); } } catch (e) { did.push('借救生圈失敗'); }   // 讓一位隊員拿著救生圈（看東西的總數有沒有變）
    try { if (typeof computeFlow === 'function') computeFlow(); } catch (_) {}
    const count = {}; did.forEach(x => count[x] = (count[x] || 0) + 1);
    return count;
  }

  // ---- 各路線：回傳 { ok: 有沒有真的放回去, note } ；before 指紋在呼叫前記好 ----
  const route = {
    async '保留進度-回基地'(id) {
      suspendCombatProgress();
      await goBase();
      await go(id); clearNotices(); begin(false);
      return { ok: /已接續上次保留的作戰進度/.test(notices()), note: notices().slice(0, 80) };
    },
    async '保留進度-走出入口'(id) {
      suspendCombatProgress();
      const other = otherBattleMap(id); if (!other) return { skip: '沒有別張戰鬥地圖' };
      if (typeof clearCombatProgress === 'function') clearCombatProgress(other);
      await go(other); begin(false); await wait(300);
      await go(id); clearNotices(); begin(false);
      return { ok: /已接續上次保留的作戰進度/.test(notices()), note: notices().slice(0, 80) };
    },
    async '存檔欄位'(id) {
      const snap = JSON.parse(JSON.stringify(snapshotSceneForSlot()));   // 存檔欄位存進 IndexedDB 前也是先轉成純資料
      const other = otherBattleMap(id);
      if (other) { if (typeof clearCombatProgress === 'function') clearCombatProgress(other); await go(other); begin(false); await wait(300); }
      queueSlotScene(snap);
      await go(id); clearNotices(); begin(false);
      return { ok: /已回到存檔當下的狀態/.test(notices()), note: notices().slice(0, 80) };
    },
    async '時間暫停'(id) {
      const sm = storyMap(); if (!sm) return { skip: '沒有時間暫停的地圖' };
      pauseBattleForStory();
      await go(sm.id); begin(false); await wait(300);
      const ok = resumePausedBattle(id);
      return { ok, note: ok ? '' : 'resumePausedBattle 回傳 false' };
    },
    async '回憶劇情'(id) {
      const sid = memorySceneId(); if (!sid) return { skip: '找不到回憶劇情' };
      if (!StoryScene.playFromGame(sid, () => {})) return { skip: '回憶打不開：' + sid };
      await wait(1200);
      for (let i = 0; i < 4 && StoryScene.active(); i++) {   // 一離開回憶就馬上比對：等太久戰場會照常往前跑（怪物出生）
        const b = document.querySelector('[data-story-action="exit"]');
        if (b) b.click();
        if (StoryScene.active()) await wait(300);
      }
      if (StoryScene.active()) return { ok: false, note: '離不開回憶（找不到離開按鈕）' };
      return { ok: MAP && MAP.id === id, note: '回憶：' + sid };
    },
  };

  route['戰敗'] = async id => {
    if (isNewbieMap() || !missionCanRetreat()) return { skip: '這張地圖戰敗不會送醫院' };
    lose('player', 'slime'); await wait(600);
    if (!G.over) return { ok: false, note: '沒有戰敗' };
    document.getElementById('ov-btn').click();   // 跟玩家一樣按「送回醫院休養」
    for (let i = 0; i < 40 && (MAP.id === id || mapTransitioning); i++) await wait(250);
    if (MAP.id === id) return { ok: false, note: '沒有送到醫院' };
    await wait(3000);   // 在醫院醒來待一下（跟玩家一樣，隊員還東西這類事是在這段時間發生的）
    await go(id); clearNotices(); begin(false);
    // 戰場的部分馬上比對（等太久怪物會照常生出來）；東西的總數和錢包等半秒再比：
    // 隊員還救生圈這類事是回到戰場、遊戲跑了幾個畫面後才發生的，馬上比會看不到
    const after = fingerprint(); await wait(500); const late = fingerprint();
    for (const k of LATE_KEYS) after[k] = late[k];
    return { ok: /已接續上次保留的作戰進度/.test(notices()), note: notices().slice(0, 80), after };
  };

  window.__rc = {
    maps: battleMaps,
    async run(id, name, runMs) {
      const messed = await fresh(id, runMs);
      setPaused(true);
      const before = fingerprint();
      setPaused(false);
      let r;
      try { r = await route[name](id); } catch (e) { r = { ok: false, note: '程式錯誤：' + (e && e.message || e) }; }
      if (r.skip) return { skip: r.skip, messed };
      const after = r.after || fingerprint();   // begin／resume 之後馬上記，中間不讓遊戲跑（戰敗路線自己記）
      return { ok: r.ok, note: r.note || '', messed, diff: diff(before, after) };
    },
  };
})();
"""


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
    for exe in ('git', r'C:\Program Files\Git\cmd\git.exe'):
        try:
            return subprocess.check_output([exe, *args], cwd=ROOT, stderr=subprocess.DEVNULL).decode('utf-8').strip()
        except Exception:
            continue
    return '?'


def open_game(browser, port, errors):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='zh-TW')   # 全新暫存
    ctx.add_init_script(MUTE_SCRIPT)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e).splitlines()[0][:200]))
    page.goto('http://127.0.0.1:%d/%s' % (port, urllib.parse.quote(GAME_PAGE)), wait_until='load', timeout=180000)
    page.wait_for_function("typeof mapList === 'function' && typeof begin === 'function' && mapList().length > 0", timeout=180000)
    page.wait_for_timeout(2500)
    page.evaluate('window.TEST_MODE = true; window.NO_BOSS_CINEMA = true;')
    page.evaluate(HARNESS)
    return ctx, page


def write_report(out_dir, meta, results):
    lines = ['# 戰場還原檢查', '',
             '- 時間：%s　分支：%s　版本：`%s`' % (meta['time'], meta['branch'], meta['commit']),
             '- 每張地圖先「弄亂」（跑 %d 秒、打開閘門、炸牆、開門、置物箱、電源、發電機），記下指紋，走一條路線放回去，再比對。' % (meta['run_ms'] // 1000),
             '- ✓＝一樣　✗＝有不一樣　⚠＝沒有真的放回去（重新部署了）　–＝這張地圖不適用　（已知）＝決定先不修的問題，見細節', '']
    routes = meta['routes']
    lines.append('| 地圖 | ' + ' | '.join(routes) + ' |')
    lines.append('|---|' + '---|' * len(routes))
    for m in results:
        row = []
        for rn in routes:
            r = m['routes'].get(rn)
            if not r or r.get('skip'):
                row.append('–')
            elif not r.get('ok'):
                row.append('⚠')
            else:
                real = [k for k in r['diff'] if k not in SKIP_KEYS(rn)]
                known = [k for k in r['diff'] if k in KNOWN.get(rn, {})]
                row.append('✗ %d 項' % len(real) if real else '✓（已知 %d）' % len(known) if known else '✓')
        lines.append('| %s | %s |' % (m['name'], ' | '.join(row)))
    lines += ['', '## 細節', '']
    for m in results:
        body = []
        for rn in routes:
            r = m['routes'].get(rn)
            if not r:
                continue
            if r.get('skip'):
                continue
            if not r.get('ok'):
                body.append('- **%s**：⚠ 沒有放回去。%s' % (rn, r.get('note', '')))
                continue
            for k, d in r['diff'].items():
                tag = ('（預期：%s）' % EXPECTED[rn][k] if k in EXPECTED.get(rn, {}) else
                       '（已知：%s）' % KNOWN[rn][k] if k in KNOWN.get(rn, {}) else '')
                if 'lostN' in d:
                    s = '%d → %d' % (d['before'], d['after'])
                    if d['lostN']:
                        s += '；少了 %d 個，例如 %s' % (d['lostN'], '、'.join(map(str, d['lost'][:4])))
                    if d['extraN']:
                        s += '；多了 %d 個，例如 %s' % (d['extraN'], '、'.join(map(str, d['extra'][:4])))
                else:
                    s = '%s → %s' % (str(d['before'])[:60], str(d['after'])[:60])
                body.append('- **%s**／%s：%s %s' % (rn, k, s, tag))
        if m.get('messed') is not None:
            body.insert(0, '- 弄亂了：' + ('、'.join('%s %d' % kv for kv in m['messed'].items()) or '（沒有可切換的機關）'))
        lines += ['### ' + m['name'], ''] + (body or ['- 全部一樣']) + ['']
    if meta.get('errors'):
        lines += ['## 頁面錯誤訊息', ''] + ['- ' + e for e in meta['errors'][:30]] + ['']
    with open(os.path.join(out_dir, '報告.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines))


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='每張戰鬥地圖、每條還原路線都存再放回去，比對前後')
    ap.add_argument('--name', default='還原檢查', help='這次檢查的名稱（會放進資料夾名稱）')
    ap.add_argument('--maps', nargs='*', help='只檢查名稱或 id 含有這些字的地圖')
    ap.add_argument('--routes', nargs='*', choices=ROUTES, help='只跑這幾條路線')
    ap.add_argument('--run', type=float, default=3, help='弄亂時讓遊戲跑幾秒（預設 3）')
    ap.add_argument('--port', type=int, default=8791)
    ap.add_argument('--root', help='遊戲資料夾（預設：這支程式上一層的資料夾）')
    ap.add_argument('--out', help='報告要存的資料夾（預設：遊戲資料夾的 docs/檢查紀錄/）')
    ap.add_argument('--chrome', default=os.environ.get('RESTORE_CHECK_CHROME', ''), help='指定瀏覽器執行檔（一般不用填）')
    args = ap.parse_args()
    global ROOT, OUT_ROOT
    if args.root:
        ROOT = os.path.abspath(args.root)
        OUT_ROOT = os.path.join(ROOT, 'docs', '檢查紀錄')
    if args.out:
        OUT_ROOT = os.path.abspath(args.out)
    if not os.path.exists(os.path.join(ROOT, GAME_PAGE)):
        sys.exit('找不到遊戲（%s）：用 --root 指定遊戲資料夾' % os.path.join(ROOT, GAME_PAGE))

    from playwright.sync_api import sync_playwright   # 放這裡：沒裝 Playwright 時，上面的說明還看得到

    routes = args.routes or ROUTES
    stamp = datetime.datetime.now()
    meta = {'name': args.name, 'time': stamp.strftime('%Y-%m-%d %H:%M'), 'branch': git('rev-parse', '--abbrev-ref', 'HEAD'),
            'commit': git('rev-parse', '--short', 'HEAD'), 'routes': routes, 'run_ms': int(args.run * 1000)}
    out_dir = os.path.join(OUT_ROOT, stamp.strftime('%Y%m%d-%H%M') + '_' + re.sub(r'[\\/:*?"<>|\s]+', '-', args.name))
    os.makedirs(out_dir, exist_ok=True)

    server = start_server(args.port)
    results, errors = [], []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=args.chrome) if args.chrome else pw.chromium.launch()
            ctx, page = open_game(browser, args.port, errors)
            maps = page.evaluate('__rc.maps()')
            if args.maps:
                maps = [m for m in maps if any(k.lower() in (m['name'] + m['id']).lower() for k in args.maps)]
            print('開始檢查 %d 張地圖 × %d 條路線（%s，%s）' % (len(maps), len(routes), meta['branch'], meta['commit']))
            for i, m in enumerate(maps, 1):
                entry = {'id': m['id'], 'name': m['name'], 'routes': {}, 'messed': None}
                for rn in routes:
                    try:
                        r = page.evaluate('([id, rn, ms]) => __rc.run(id, rn, ms)', [m['id'], rn, meta['run_ms']])
                    except Exception as exc:   # 頁面壞掉：重開一次再繼續
                        r = {'ok': False, 'note': '頁面出錯：' + str(exc).splitlines()[0][:120]}
                        try:
                            ctx.close()
                        except Exception:
                            pass
                        ctx, page = open_game(browser, args.port, errors)
                    entry['messed'] = entry['messed'] or r.get('messed')
                    entry['routes'][rn] = r
                marks = []
                for rn in routes:
                    r = entry['routes'][rn]
                    marks.append('–' if r.get('skip') else '⚠' if not r.get('ok') else
                                 ('✓' if not [k for k in r['diff'] if k not in SKIP_KEYS(rn)] else '✗'))
                print('  [%d/%d] %s：%s' % (i, len(maps), m['name'], ' '.join(marks)))
                results.append(entry)
            browser.close()
    finally:
        server.kill()

    meta['errors'] = sorted(set(errors))
    with open(os.path.join(out_dir, '結果.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'meta': meta, 'maps': results}, f, ensure_ascii=False, indent=1)
    write_report(out_dir, meta, results)
    print('報告：' + os.path.join(out_dir, '報告.md'))


if __name__ == '__main__':
    main()
