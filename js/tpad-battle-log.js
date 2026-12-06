/* ===== T-Pad 裡的「作戰紀錄」App：溫特和隊友倒下的紀錄（js/tpad.js 會把它畫在平板螢幕裡）=====
   ・溫特（或帶隊的艾德林）倒下：js/game.js 的 lose('player', 原因) 會呼叫 battleLogAdd。
   ・隊友倒下：各怪物程式呼叫 sentryStatus(隊友, '失去戰鬥能力', 顏色, true, 原因)，sentryStatus 會呼叫 battleLogAdd。
     新增會打倒隊友的招式時，記得在 sentryStatus 第 5 個位置寫上原因（例如 '被落石砸中'），不寫就記成「原因不明」。
   ・每一筆記：現實的日期時間、哪張地圖、誰、原因。最新的排最上面，最多留 BATTLE_LOG_MAX 筆。
   ・練習模式（B-2訓練室）、劇情播放中倒下不記。
   ・存在 localStorage 的 tudrc_battle_log_v1，有列在 js/new-game.js 的進度清單裡，所以會跟著存檔欄位走、開新遊戲會清空。
   版面沿用任務 App 的 .aa／.ma（css/style.css），作戰紀錄自己的樣式在 css/style.css 的「作戰紀錄 App」。
   必須在 js/tpad-missions.js 之後、js/tpad.js 之前載入。
*/
const BATTLE_LOG_KEY = 'tudrc_battle_log_v1';
const BATTLE_LOG_MAX = 100;   // 最多留幾筆（太舊的自動丟掉）
let blTab = 'all';   // 左邊選的分類：all＝全部、player＝溫特、mates＝隊友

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
  const tabs = [['all', '全部', all.length], ['player', '溫特', mine.length], ['mates', '隊友', mates.length]];
  const shown = blTab === 'player' ? mine : blTab === 'mates' ? mates : all;
  const side = '<nav class="aa-side ma-side"><div class="ma-now bl-now"><small>倒下次數</small><b>' + all.length + '</b><span>記錄人：溫特</span></div>' +
    tabs.map(([k, label, n]) => '<button type="button" class="aa-tab' + (k === blTab ? ' on' : '') + '" data-bl-tab="' + k + '"><span>' + label + '</span><em>' + n + '</em></button>').join('') + '</nav>';
  const title = blTab === 'player' ? '溫特' : blTab === 'mates' ? '隊友' : '作戰紀錄';
  const rows = shown.map(e => {
    const face = typeof charFace === 'function' ? charFace(e.who) : '';
    const icon = face ? '<span class="ma-face"><img src="' + face + '" alt=""></span>' : mappIco('warn', 'gray');
    return '<div class="ma-row static bl-row">' + icon + '<span class="aa-txt"><b>' + mappEsc(blName(e.who)) + '<i class="bl-cause">' + mappEsc(e.cause) + '</i></b>' +
      '<small>' + blTime(e.at) + (e.map ? '・' + mappEsc(e.map) : '') + '</small></span></div>';
  }).join('');
  const sub = '只記最近 ' + BATTLE_LOG_MAX + ' 筆，練習模式不記錄';
  el.innerHTML = '<div class="aa ma bl">' + side + '<main class="aa-main"><h2 class="aa-title">' + title + '</h2><p class="aa-sub">' + sub + '</p>' +
    (shown.length ? '<div class="aa-list">' + rows + '</div>' : mappNote('目前沒有紀錄。')) + '</main></div>';
  el.querySelector('.bl').addEventListener('click', e => {
    const t = e.target.closest('[data-bl-tab]'); if (!t || t.dataset.blTab === blTab) return;
    blTab = t.dataset.blTab; renderBattleLogApp(el);
    if (typeof sfx === 'function') sfx('blip');
  });
}
