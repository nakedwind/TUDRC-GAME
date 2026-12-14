// ============================================================
//  遊玩數據（Google Analytics 4）：匿名記下玩家玩到哪裡，給我們看哪一關最多人卡住、選什麼難度
//  ・只在網路版（GitHub Pages，網址是 xxx.github.io）才送出；自己電腦上測試、地圖編輯器的預覽都不送，數字才不會被測試灌進去
//  ・不記姓名、Email 這類個人資料，只記「開了新遊戲、選了普通、在 Y25 區打贏、花了 3 分鐘」這種遊戲行為
//  ・ANALYTICS.id 要填 Google Analytics 的「評估 ID」（G- 開頭）；空白＝完全不送
//  ・想在自己電腦上看會送出什麼：網址後面加 ?analytics=debug，按 F12 打開主控台，會印出每一筆（但不會真的送出）
//  ・新增要記的事件：在遊戲裡呼叫 track('事件名稱', { 欄位: 值 })，事件名稱用英文小寫加底線
//  ・放在 塔防原型.html 的 js/boot.js 前面（第 11 層最後），因為要包住很多比較早載入的功能
// ============================================================

const ANALYTICS = {
  id: 'G-K29ZBM53HK',                  // Google Analytics 4 的評估 ID，例如 'G-ABC123XYZ'
  hosts: ['github.io'],    // 網址結尾是這些的才送出（網路版）
  maxErrors: 5,            // 同一次遊玩最多回報幾個程式錯誤（避免一直報同一個錯）
};

const analyticsDebug = /[?&]analytics=debug\b/.test(location.search);
const analyticsOn = !!ANALYTICS.id && !PREVIEW && ANALYTICS.hosts.some(h => location.hostname === h || location.hostname.endsWith('.' + h));

// ---- 載入 Google 的統計程式（只有網路版才載）----
if (analyticsOn) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ANALYTICS.id, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ANALYTICS.id);
  document.head.appendChild(s);
}

// ---- 記一筆事件 ----
// 每一筆都會自動附上目前的難度和地圖，不用每個地方自己寫
function track(name, params = {}) {
  if (!analyticsOn && !analyticsDebug) return;
  if (window.TEST_MODE) return;   // 開始畫面的 🧪 測試模式：不算
  let difficulty = '', map = '';
  try { difficulty = currentDifficultyId() || ''; } catch (_) {}
  try { map = (MAP && MAP.id) || ''; } catch (_) {}
  const data = Object.assign({ difficulty, map }, params);
  if (analyticsDebug) console.info('[遊玩數據]', name, data);
  // transport_type: 'beacon'＝馬上關頁面或重新整理（例如開新遊戲）也送得出去
  if (analyticsOn) { try { gtag('event', name, Object.assign({ transport_type: 'beacon' }, data)); } catch (_) {} }
}
window.track = track;

// 作戰時間（秒，整數）：結算畫面的那個時間（js/battle-result.js）
function analyticsBattleSec() { try { return Math.round((G && G.battle && G.battle.time) || 0); } catch (_) { return 0; } }

// ---- 包住遊戲原本的功能：做完原本的事，再順手記一筆 ----
// 用「包起來」的方式，不用到處改原本的程式；原本的功能改名或刪掉時，這裡也要跟著改

// 開新遊戲、選了哪個難度（js/difficulty.js 的選難度畫面）
const analyticsBasePickDifficulty = pickDifficulty;
pickDifficulty = window.pickDifficulty = function (text, onPick) {
  return analyticsBasePickDifficulty.call(this, text, id => { track('new_game', { difficulty: id }); onPick(id); });
};

// 進入戰鬥地圖、開始作戰（基地這種安全地圖不算）
const analyticsBaseBegin = begin;
begin = function () {
  const r = analyticsBaseBegin.apply(this, arguments);
  if (G && G.phase === 'playing' && !MAP_SAFE) track('battle_start', { map_name: (MAP && MAP.name) || '' });
  return r;
};

// 打贏（打破核心）
const analyticsBaseWin = win;
win = function () {
  const r = analyticsBaseWin.apply(this, arguments);
  track('battle_win', { map_name: (MAP && MAP.name) || '', battle_sec: analyticsBattleSec() });
  return r;
};

// 留下來把異質體清光（徹底控制）
const analyticsBaseFullControl = showFullControlResult;
showFullControlResult = function () {
  const r = analyticsBaseFullControl.apply(this, arguments);
  track('battle_full_control', { map_name: (MAP && MAP.name) || '', battle_sec: analyticsBattleSec() });
  return r;
};

// 戰敗：寶寶／簡單難度原地站起來的不算（所以看呼叫完之後是不是真的輸了）
const analyticsBaseLose = lose;
lose = function (reason, cause) {
  const wasOver = !!(G && G.over);
  const r = analyticsBaseLose.apply(this, arguments);
  if (!wasOver && G && G.over && G.phase === 'lost') {
    // boss：輸的時候場上還活著的 BOSS 和牠剩幾成血（例如「人面蝶后 35%」），看得出輸在 BOSS 的哪個階段
    track('battle_lose', { map_name: (MAP && MAP.name) || '', reason: String(reason || ''), cause: String((cause && (cause.type || cause.name)) || cause || '').slice(0, 40), battle_sec: analyticsBattleSec(), boss: analyticsAliveBossText() });
  }
  return r;
};

// 新手區：玩家選要教學還是跳過
const analyticsBaseTutorialAsk = closeTutorialAsk;
closeTutorialAsk = function (skip) {
  const wasOpen = tutorialAskOpen;   // 詢問框沒開著時呼叫不算
  const r = analyticsBaseTutorialAsk.apply(this, arguments);
  if (wasOpen) track('tutorial_choice', { skip: skip ? 'yes' : 'no' });
  return r;
};

// 看到最終結局（破關）
const analyticsBaseEnding = finalEndingStart;
finalEndingStart = function (opts) {
  const r = analyticsBaseEnding.apply(this, arguments);
  track('final_ending', { replay: opts && opts.replay ? 'yes' : 'no' });
  return r;
};

// ---- 程式錯誤：玩家的瀏覽器跳出錯誤時記下來，方便找 bug（同一次遊玩最多 ANALYTICS.maxErrors 筆）----
let analyticsErrorCount = 0;
window.addEventListener('error', ev => {
  if (analyticsErrorCount >= ANALYTICS.maxErrors) return;
  analyticsErrorCount++;
  const file = String(ev.filename || '').split('/').pop().split('?')[0];
  track('js_error', { message: String(ev.message || '').slice(0, 100), where: file + ':' + (ev.lineno || 0) });
});

// ============================================================
//  1. 載入：花多久、有沒有人等不及就關掉
//  ・load_done：開場要用的圖片都下載好了（或玩家按了「先開始遊戲」）。load_sec＝從打開網頁到可以玩花了幾秒
//  ・load_abandon：還在載入就關掉網頁。注意：程式本身還沒下載完就關掉的人記不到（統計程式也還沒下載）
// ============================================================
let analyticsLoadDone = false;
setTimeout(() => {   // 等開機（js/boot.js）把第一張地圖的圖片都排進去，再開始等它們下載完
  AssetGate.whenIdle(() => {
    if (analyticsLoadDone) return;
    analyticsLoadDone = true;
    track('load_done', { load_sec: Math.round(performance.now() / 100) / 10 });
  });
}, 800);
window.addEventListener('pagehide', () => {
  if (analyticsLoadDone) return;
  analyticsLoadDone = true;
  track('load_abandon', { wait_sec: Math.round(performance.now() / 100) / 10 });
});

// ============================================================
//  2. 主線進度：第一次進入某一區、第一次控制某一區（js/missions.js 的任務紀錄有變化時）
//  ・mission_order＝這一區在任務清單（data/missions.js 的 MISSIONS）排第幾，報表上可以照這個排出進度
// ============================================================
const analyticsMissionSeen = { reached: new Set(missionState.reached), cleared: new Set(missionState.cleared), bossDown: new Set(missionState.bossDown) };
function analyticsMissionInfo(id) {
  const i = MISSIONS.findIndex(m => m.id === id), m = MISSIONS[i];
  return { mission_id: id, mission_name: (m && m.name) || id, mission_order: i + 1 };
}
const analyticsBaseSaveMissions = saveMissions;
saveMissions = function () {
  const r = analyticsBaseSaveMissions.apply(this, arguments);
  for (const [key, event] of [['reached', 'mission_reached'], ['cleared', 'mission_cleared']]) {
    for (const id of missionState[key]) {
      if (analyticsMissionSeen[key].has(id)) continue;
      analyticsMissionSeen[key].add(id);
      track(event, Object.assign(analyticsMissionInfo(id), { missions_cleared: missionState.cleared.length }));
    }
  }
  return r;
};

// ============================================================
//  3. 劇情：開始看、看完、按「跳過劇情」離開（在第幾頁跳過）
//  劇情播放器（js/story-scene.js）的內部包不到，所以每 0.5 秒看一次它現在的狀態
// ============================================================
let analyticsStory = null;   // 正在看的那段：{ cfg, title, page, pages, ending }
function analyticsStoryTitle(cfg) {
  return cfg.title || Object.keys(STORY_SCENES).find(k => STORY_SCENES[k] === cfg) || '？';
}
setInterval(() => {
  let s = null;
  try { s = StoryScene.debug(); } catch (_) {}
  const now = s && s.cfg && (s.playing || s.ending || s.ended) ? s : null;
  if (analyticsStory && (!now || now.cfg !== analyticsStory.cfg)) {   // 上一段結束了：看最後的狀態判斷是看完還是跳過
    const a = analyticsStory;
    if (a.ending) track('story_complete', { story: a.title, pages: a.pages });
    else track('story_skip', { story: a.title, page: a.page, pages: a.pages });
    analyticsStory = null;
  }
  if (now && !analyticsStory) {
    analyticsStory = { cfg: now.cfg, title: analyticsStoryTitle(now.cfg), page: 0, pages: (now.cfg.beats || []).length, ending: false };
    track('story_start', { story: analyticsStory.title, pages: analyticsStory.pages });
  }
  if (now) { analyticsStory.page = Math.max(analyticsStory.page, (now.index | 0) + 1); analyticsStory.ending = !!(now.ending || now.ended); }
}, 500);

// ============================================================
//  4. BOSS 戰：遇到哪隻、打倒花多久；戰敗時記下場上的 BOSS 剩幾成血（上面的 battle_lose）
//  ・BOSS 名單用 data/rewards.js 的 BOSS 特別獎金名單（BOSS_BOUNTIES，「🏅 獎勵編輯器」那份）＋最終 BOSS
//  ・新增 BOSS 時，加進 BOSS_BOUNTIES 名單就會自動記到
// ============================================================
function analyticsBossOf(e) {
  if (!e) return null;
  if (G && G.finalFight && G.finalFight.boss === e) return { id: 'finalBoss', name: '最終 BOSS' };
  if (e.behavior === 'milkfishKing') return BOSS_BOUNTIES.find(b => b.id === 'milkfishKing') || null;
  return BOSS_BOUNTIES.find(b => e[b.flag]) || null;
}
const analyticsBossMet = new Map();   // 這一場遇到過的 BOSS：BOSS 怪物 → 遇到時的作戰時間
let analyticsBossRun = null;          // 換了一場（G 換掉）就重新算
setInterval(() => {
  if (!G || !G.enemies || MAP_SAFE) return;
  if (analyticsBossRun !== G) { analyticsBossRun = G; analyticsBossMet.clear(); }
  for (const e of G.enemies) {
    if (e.dead || !(e.hp > 0) || analyticsBossMet.has(e)) continue;
    const b = analyticsBossOf(e); if (!b) continue;
    if (e.ratKingHand) continue;   // 老鼠王抓人的手不算
    analyticsBossMet.set(e, analyticsBattleSec());
    track('boss_encounter', { boss: b.name, boss_id: b.id, map_name: (MAP && MAP.name) || '' });
  }
}, 1000);
const analyticsBaseEnemyDeath = onEnemyDeath;
onEnemyDeath = function (e) {
  const b = analyticsBossOf(e), metAt = analyticsBossMet.get(e);
  const r = analyticsBaseEnemyDeath.apply(this, arguments);
  if (b && !e.ratKingHand) track('boss_down', { boss: b.name, boss_id: b.id, map_name: (MAP && MAP.name) || '', fight_sec: Math.max(0, analyticsBattleSec() - (metAt == null ? analyticsBattleSec() : metAt)) });
  return r;
};
// 場上活著的 BOSS 和剩幾成血，例如「人面蝶后 35%」；沒有 BOSS＝空白
function analyticsAliveBossText() {
  try {
    return G.enemies.filter(e => !e.dead && e.hp > 0 && !e.ratKingHand && analyticsBossOf(e))
      .map(e => analyticsBossOf(e).name + ' ' + Math.round(100 * e.hp / (e.maxhp || e.hp)) + '%').join('、').slice(0, 100);
  } catch (_) { return ''; }
}

// ============================================================
//  5. 中途換難度（設定選單「🎚️ 難度」分頁）：從哪個換到哪個、在哪裡換的
// ============================================================
const analyticsBaseSetDifficulty = setDifficulty;
setDifficulty = function (id) {
  const from = currentDifficultyId();
  const r = analyticsBaseSetDifficulty.apply(this, arguments);
  const to = currentDifficultyId();
  if (to !== from) track('difficulty_change', { difficulty: to, from, to, missions_cleared: missionState.cleared.length });
  return r;
};

// ============================================================
//  6. 角色人氣：出勤帶了誰、送禮給誰
//  ・sortie：從作戰桌出擊，members＝這次出勤的隊員（逗號隔開）
//  ・sortie_member：出勤的每一位隊員各記一筆，報表上直接數得出「誰最常被帶出去」
//  ・gift：送禮成功（被拒收的不算），reaction＝對方的反應（love／like／normal／dislike）
// ============================================================
const analyticsName = id => { try { return (teamProfile(id) || {}).name || id; } catch (_) { return id; } };
const analyticsBaseSortie = sortieTo;
sortieTo = function (m) {
  const wasOpen = missionBoardOpen;
  const r = analyticsBaseSortie.apply(this, arguments);
  if (wasOpen && !missionBoardOpen && m) {   // 作戰桌關掉了＝真的出發了（沒出發的會留在作戰桌上跳提示）
    let team = [];
    try { team = getTeam(squadOfMission(m)); } catch (_) {}
    const info = analyticsMissionInfo(m.id);
    track('sortie', Object.assign({}, info, { members: team.map(analyticsName).join(','), size: team.length }));
    for (const id of team) track('sortie_member', Object.assign({}, info, { member: analyticsName(id) }));
  }
  return r;
};
// 送成功＝對方開始「送禮冷卻」（js/gifts.js 的 giftCooldownUntil 換了新時間）；被拒收、東西不夠都不會
function analyticsWrapGift(base) {
  return function (itemId) {
    let id = null, before;
    try { id = giftableId(giftTarget); before = giftCooldownUntil.get(id); } catch (_) {}
    const r = base.apply(this, arguments);
    try {
      if (id && giftCooldownUntil.get(id) !== before) {
        const item = (itemById(itemId) || (typeof costumeItem === 'function' && costumeItem(itemId)) || {}).name || itemId;
        track('gift', { to: analyticsName(id), item, reaction: ((giftKnown[id] || {})[itemId]) || '' });
      }
    } catch (_) {}
    return r;
  };
}
giveGift = analyticsWrapGift(giveGift);
giveCostumeGift = analyticsWrapGift(giveCostumeGift);
