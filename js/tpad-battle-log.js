/* ===== T-Pad 裡的「作戰紀錄」App：溫特和隊友倒下的紀錄（js/tpad.js 會把它畫在平板螢幕裡）=====
   ・溫特（或帶隊的艾德林）倒下：js/game.js 的 lose('player', 原因) 會呼叫 battleLogAdd。
   ・隊友倒下：各怪物程式呼叫 sentryStatus(隊友, '失去戰鬥能力', 顏色, true, 原因)，sentryStatus 會呼叫 battleLogAdd。
     新增會打倒隊友的招式時，記得在 sentryStatus 第 5 個位置寫上原因（例如 '被落石砸中'），不寫就記成「原因不明」。
   ・每一筆記：現實的日期時間、哪張地圖、誰、原因。最新的排最上面，最多留 BATTLE_LOG_MAX 筆。
   ・練習模式（B-2訓練室）、劇情播放中倒下不記。
   ・存在 localStorage 的 tudrc_battle_log_v1，有列在 js/new-game.js 的進度清單裡，所以會跟著存檔欄位走、開新遊戲會清空。
   ・「戰績」分頁：每個角色打倒幾隻怪物；嚮導另外記疏導、補血幾次（存在 BATTLE_STATS_KEY）。
     打倒＝怪物倒下時，算給「最後一個直接打中牠的人」（e.lastHitter，打中時用 battleMarkHit 標記）：
       溫特開槍、特殊子彈＝js/player-attack.js、js/special-guns.js；隊員的攻擊、大招、子彈＝js/game.js、js/attack-fx.js（都經過 js/enemy-ai.js 的 aggroOnSentry）。
       地雷、油桶、落石、燃燒、腐蝕這類間接傷害不改歸屬；從頭到尾沒被人打中過的（例如被陷阱炸死）不算進任何人。
       怪物倒下時 js/combat-feel.js 的 onEnemyDeath（最終 BOSS 是 js/final-fight.js 的 ffStartDeath）呼叫 battleKillCredit。
     疏導、補血＝做完一次就記一次（一次幫好幾個人也只算一次）：
       溫特（或帶隊的艾德林）＝js/sentry.js 的 finishSoothe、js/equipment.js 的急救包／異質急救包；
       嚮導隊員＝js/game.js 的隨身疏導（一次同時疏導又補血就兩邊各記一次）、js/guide-skills.js 的嚮導技能。
     練習模式、劇情播放中都不記；也列在 js/new-game.js 的進度清單裡，跟著存檔欄位走。
   版面沿用任務 App 的 .aa／.ma（css/style.css），作戰紀錄自己的樣式在 css/style.css 的「作戰紀錄 App」。
   必須在 js/tpad-missions.js 之後、js/tpad.js 之前載入。
*/
const BATTLE_LOG_KEY = 'tudrc_battle_log_v1';
const BATTLE_LOG_MAX = 100;   // 最多留幾筆（太舊的自動丟掉）
let blTab = 'all';   // 左邊選的分類：all＝全部、player＝溫特、mates＝隊友、stats＝戰績、time＝遊玩時數
const BATTLE_STATS_KEY = 'tudrc_battle_stats_v1';   // 戰績：{ 角色 id: { kills: 打倒幾隻, soothe: 疏導幾次, heal: 補血幾次 } }

// ---- 戰績 ----
function battleStatsRead() {
  try { const o = JSON.parse(localStorage.getItem(BATTLE_STATS_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  catch (_) { return {}; }
}
// 記一筆：who＝角色 id、field＝'kills'／'soothe'／'heal'
function battleStatAdd(who, field, n = 1) {
  try {
    if (!who || (typeof practiceOn === 'function' && practiceOn())) return;   // 練習模式不記
    if (window.STORY_MODE || window.STORY_PREVIEW) return;
    const all = battleStatsRead(), me = all[who] = all[who] || {};
    me[field] = (me[field] || 0) + n;
    localStorage.setItem(BATTLE_STATS_KEY, JSON.stringify(all));
  } catch (_) {}
}
// 打中怪物時標記是誰打的（who＝角色 id；怪物倒下時算給最後一個打中牠的人）
function battleMarkHit(e, who) { if (e && who) e.lastHitter = who; }
// 怪物倒下：算給最後打中牠的人。沙包、自爆史萊姆自己炸掉的、花蓮老鼠王的手不算
function battleKillCredit(e) {
  if (!e || e.dummy || e.exploded || e.ratKingHand || e.killCredited) return;
  e.killCredited = true;   // 同一隻只算一次
  battleStatAdd(e.lastHitter, 'kills');
}

// ---- 遊玩時數：總時數、待在應變中心的時數、每張戰鬥地圖的作戰時數（秒），顯示在作戰紀錄的「時數」分頁 ----
// ・每秒加 1；切到別的分頁、視窗縮小、停在開始畫面（封面）時不算；地圖編輯器的「預覽遊戲」不算
// ・總時數：上面算的全部（包括看劇情、回憶的時間）
// ・應變中心：在基地裡（安全地圖，訓練室練習中也算在這裡）
// ・作戰時數：在戰鬥地圖裡，每張地圖分開記（用地圖 id 記，名字跟著地圖現在的名字顯示）
// ・存在 localStorage 的 PLAY_TIME_KEY：{ total, base, maps: { 地圖id: { name, sec } } }
//   列在 js/new-game.js 的進度清單裡：跟著存檔欄位走、開新遊戲歸零
// ・每 10 秒存一次，關網頁、切走分頁時也存一次（最多少算幾秒）
const PLAY_TIME_KEY = 'tudrc_play_time_v1';
let playTime = { total: 0, base: 0, maps: {} }, playTimeDirty = 0;
try {
  const o = JSON.parse(localStorage.getItem(PLAY_TIME_KEY) || 'null');
  if (o && typeof o === 'object') playTime = { total: o.total | 0, base: o.base | 0, maps: o.maps && typeof o.maps === 'object' ? o.maps : {} };
} catch (_) {}
function playTimeSave() {
  if (!playTimeDirty) return;
  playTimeDirty = 0;
  try { localStorage.setItem(PLAY_TIME_KEY, JSON.stringify(playTime)); } catch (_) {}
}
function playTimeCounting() {
  if (document.hidden || window.STORY_PREVIEW) return false;
  try { if (typeof PREVIEW !== 'undefined' && PREVIEW) return false; } catch (_) {}
  const ov = document.getElementById('overlay');   // 開始畫面（封面）不算
  if (ov && ov.classList.contains('title-screen') && !ov.classList.contains('hidden')) return false;
  return true;
}
setInterval(() => {
  if (!playTimeCounting()) return;
  playTime.total++;
  try {
    const story = window.STORY_MODE || (typeof MAP_STORY !== 'undefined' && MAP_STORY);
    const practice = typeof practiceOn === 'function' && practiceOn();
    if (!story && (MAP_SAFE || practice)) playTime.base++;   // 應變中心（訓練室練習也算）
    else if (!story && MAP && MAP.id) {                       // 戰鬥地圖
      const m = playTime.maps[MAP.id] = playTime.maps[MAP.id] || { name: '', sec: 0 };
      m.sec++; m.name = MAP.name || m.name || MAP.id;
    }
  } catch (_) {}
  if (++playTimeDirty >= 10) playTimeSave();
}, 1000);
window.addEventListener('pagehide', playTimeSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) playTimeSave(); });
// 秒數 → 「12 小時 05 分」「8 分鐘」
function playTimeText(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60;
  return h ? h + ' 小時 ' + String(m).padStart(2, '0') + ' 分' : m + ' 分鐘';
}
// 「時數」分頁：總時數、應變中心、作戰（全部戰鬥地圖加起來），下面每張戰鬥地圖一列，玩最久的排最上面
function renderPlayTime(el, side, title) {
  const maps = Object.entries(playTime.maps).filter(([, m]) => m && m.sec >= 60).sort((a, b) => b[1].sec - a[1].sec);
  const battle = Object.values(playTime.maps).reduce((n, m) => n + ((m && m.sec) || 0), 0);
  const big = (label, sec) => '<span class="bl-stat"><small>' + label + '</small><b>' + playTimeText(sec) + '</b></span>';
  const head = '<div class="ma-row static bl-row bl-stats-row bl-time-sum"><span class="aa-txt"><b>全部</b></span><span class="bl-stat-nums">' +
    big('總時數', playTime.total) + big('應變中心', playTime.base) + big('作戰', battle) + '</span></div>';
  const rows = maps.map(([, m]) => '<div class="ma-row static bl-row bl-stats-row">' + mappIco('flag', 'gray') + '<span class="aa-txt"><b>' + mappEsc(m.name) + '</b></span>' +
    '<span class="bl-stat-nums">' + big('作戰時數', m.sec) + '</span></div>').join('');
  el.innerHTML = '<div class="aa ma bl">' + side + '<main class="aa-main"><h2 class="aa-title">' + title + '</h2><p class="aa-sub">畫面開著才算；開始畫面、切到別的視窗不算。總時數包括看劇情的時間；不到 1 分鐘的地圖先不列</p>' +
    '<div class="aa-list">' + head + rows + '</div>' + (rows ? '' : mappNote('還沒有在戰鬥地圖作戰過。')) + '</main></div>';
  blBindTabs(el);
}

function battleLogRead() {
  try { const list = JSON.parse(localStorage.getItem(BATTLE_LOG_KEY) || '[]'); return Array.isArray(list) ? list : []; }
  catch (_) { return []; }
}
// 記一筆：who＝角色 id（winter、red…）、cause＝原因文字
function battleLogAdd(who, cause) {
  try {
    if (typeof practiceOn === 'function' && practiceOn()) return;   // 練習模式不記
    if (window.STORY_MODE || window.STORY_PREVIEW) return;
    const list = battleLogRead();
    list.unshift({ at: Date.now(), who: String(who || ''), cause: String(cause || '原因不明'), map: (typeof MAP !== 'undefined' && MAP && MAP.name) || '' });
    localStorage.setItem(BATTLE_LOG_KEY, JSON.stringify(list.slice(0, BATTLE_LOG_MAX)));
    if (who === 'winter') reachNote('*', 'winterDown');   // 溫特倒下：回基地後隊員可能傳訊息關心（js/favor-reach.js）
  } catch (_) {}
}
const blName = id => (typeof CHARACTERS !== 'undefined' && CHARACTERS[id] && CHARACTERS[id].name) || (typeof TYPES !== 'undefined' && TYPES[id] && TYPES[id].name) || '隊員';
const blIsLeader = e => e.who === 'winter';   // 溫特自己（艾德林帶隊時倒下的艾德林算在隊友）
function blTime(at) {
  const d = new Date(at), p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function renderBattleLogApp(el) {
  const all = battleLogRead(), mine = all.filter(blIsLeader), mates = all.filter(e => !blIsLeader(e));
  const stats = battleStatsRead(), totalKills = Object.values(stats).reduce((n, s) => n + (s.kills || 0), 0);
  const tabs = [['all', '全部', all.length], ['player', '溫特', mine.length], ['mates', '隊友', mates.length], ['stats', '戰績', totalKills], ['time', '時數', Math.floor(playTime.total / 3600) + 'h']];
  const shown = blTab === 'player' ? mine : blTab === 'mates' ? mates : all;
  const side = '<nav class="aa-side ma-side"><div class="ma-now bl-now"><small>倒下次數</small><b>' + all.length + '</b><span>記錄人：溫特</span></div>' +
    tabs.map(([k, label, n]) => '<button type="button" class="aa-tab' + (k === blTab ? ' on' : '') + '" data-bl-tab="' + k + '"><span>' + label + '</span><em>' + n + '</em></button>').join('') + '</nav>';
  const title = blTab === 'player' ? '溫特' : blTab === 'mates' ? '隊友' : blTab === 'stats' ? '戰績' : blTab === 'time' ? '遊玩時數' : '作戰紀錄';
  if (blTab === 'stats') return renderBattleStats(el, side, title, stats);
  if (blTab === 'time') return renderPlayTime(el, side, title);
  const rows = shown.map(e => {
    const face = typeof charFace === 'function' ? charFace(e.who) : '';
    const icon = face ? '<span class="ma-face"><img src="' + face + '" alt=""></span>' : mappIco('warn', 'gray');
    return '<div class="ma-row static bl-row">' + icon + '<span class="aa-txt"><b>' + mappEsc(blName(e.who)) + '<i class="bl-cause">' + mappEsc(e.cause) + '</i></b>' +
      '<small>' + blTime(e.at) + (e.map ? '・' + mappEsc(e.map) : '') + '</small></span></div>';
  }).join('');
  const sub = '只記最近 ' + BATTLE_LOG_MAX + ' 筆，練習模式不記錄';
  el.innerHTML = '<div class="aa ma bl">' + side + '<main class="aa-main"><h2 class="aa-title">' + title + '</h2><p class="aa-sub">' + sub + '</p>' +
    (shown.length ? '<div class="aa-list">' + rows + '</div>' : mappNote('目前沒有紀錄。')) + '</main></div>';
  blBindTabs(el);
}
// 戰績分頁：每個角色一列（有紀錄的才列），溫特排第一，其他照打倒數排；嚮導多顯示疏導、補血次數
function renderBattleStats(el, side, title, stats) {
  const isGuide = id => !!(typeof TYPES !== 'undefined' && TYPES[id] && TYPES[id].guide) || id === 'winter' || (typeof CHARACTERS !== 'undefined' && CHARACTERS[id] && /嚮導/.test(CHARACTERS[id].role || ''));
  const ids = Object.keys(stats).filter(id => { const s = stats[id] || {}; return s.kills || s.soothe || s.heal; })
    .sort((a, b) => (b === 'winter') - (a === 'winter') || (stats[b].kills || 0) - (stats[a].kills || 0));
  const rows = ids.map(id => {
    const s = stats[id], face = typeof charFace === 'function' ? charFace(id) : '';
    const icon = face ? '<span class="ma-face"><img src="' + face + '" alt=""></span>' : mappIco('warn', 'gray');
    const nums = '<span class="bl-stat"><small>打倒怪物</small><b>' + (s.kills || 0) + '</b></span>' +
      (isGuide(id) ? '<span class="bl-stat"><small>疏導</small><b>' + (s.soothe || 0) + '</b></span><span class="bl-stat"><small>補血</small><b>' + (s.heal || 0) + '</b></span>' : '');
    return '<div class="ma-row static bl-row bl-stats-row">' + icon + '<span class="aa-txt"><b>' + mappEsc(blName(id)) + '</b></span><span class="bl-stat-nums">' + nums + '</span></div>';
  }).join('');
  el.innerHTML = '<div class="aa ma bl">' + side + '<main class="aa-main"><h2 class="aa-title">' + title + '</h2><p class="aa-sub">打倒＝最後一擊算誰的；疏導、補血＝做完一次算一次；練習模式不記錄</p>' +
    (rows ? '<div class="aa-list">' + rows + '</div>' : mappNote('目前沒有紀錄。')) + '</main></div>';
  blBindTabs(el);
}
function blBindTabs(el) {
  el.querySelector('.bl').addEventListener('click', e => {
    const t = e.target.closest('[data-bl-tab]'); if (!t || t.dataset.blTab === blTab) return;
    blTab = t.dataset.blTab; renderBattleLogApp(el);
    if (typeof sfx === 'function') sfx('blip');
  });
}
