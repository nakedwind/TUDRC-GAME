// ============================================================
//  T-Pad「訊息」App＝RINE（2026-12-17，2026-12-18 改成電腦版通訊軟體的樣子）：看隊員傳來的訊息，溫特只能看、還不能回
//  ・左邊：聊天室一覽，最近有訊息的排最上面（頭像、名字、最後一則、時間、未讀數字），上面可以用名字搜尋
//  ・右邊：點左邊的聊天室後，顯示那個聊天室的訊息（日期分隔、頭像、灰色對話框、時間）；群組的對話框上面有說話的人的名字
//  ・收到新訊息時，從畫面右下角的 T-Pad 按鈕彈出預覽（rinePopup），點一下直接打開那個聊天室
//  ・聊天室、訊息內容在 data/rine.js（📱 RINE編輯器）；什麼時候收到在 js/favor-reach.js
//  ・樣式在 css/tpad-messages.css
// ============================================================
let msgSel = null, msgWant = null, msgQuery = '';   // msgSel＝右邊正在看哪個聊天室；msgWant＝下次打開 App 時直接選這個（點彈出預覽）；msgQuery＝搜尋框
const msgEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const msgFace = (id, cls = '') => { const src = charFace(id); return '<span class="msg-face' + cls + '">' + (src ? '<img src="' + src + '" alt="">' : '') + '</span>'; };
const msgGroupFace = (room, cls = '') => '<span class="msg-face msg-face-group' + cls + '">' + msgEsc((room.name || '群組').slice(0, 4)) + '</span>';   // 群組的頭像：圓形寫群組名稱的前幾個字
const msgRoomFace = (room, cls = '') => room.type === 'group' ? msgGroupFace(room, cls) : msgFace(room.who, cls);
const msgPad = n => String(n).padStart(2, '0');
const msgClock = at => { const d = new Date(at), h = d.getHours(); return (h < 12 ? '上午 ' : '下午 ') + ((h % 12) || 12) + ':' + msgPad(d.getMinutes()); };
const msgDay = at => { const d = new Date(at); return (d.getMonth() + 1) + '月' + d.getDate() + '日(' + '日一二三四五六'[d.getDay()] + ')'; };
// 一覽上的時間：今天寫幾點幾分，昨天寫「昨天」，更早寫日期
const msgListTime = at => {
  const d = new Date(at), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
  return d.toDateString() === now.toDateString() ? msgClock(at) : d.toDateString() === y.toDateString() ? '昨天' : (d.getMonth() + 1) + '/' + d.getDate();
};
// T-Pad 正開著這個聊天室（js/favor-reach.js 收到時問：開著就直接算讀過、不彈預覽）
const msgViewing = room => tpadOpen && tpadView === 'messages' && msgSel === room;
// 有訊息的聊天室，最近的排最上面
function msgRooms() {
  return Object.keys(reach.chats).filter(id => reach.chats[id].length).map(id => {
    const room = rineRoomInfo(id), chat = reach.chats[id];
    return { id, room, chat, name: rineRoomName(room), last: chat[chat.length - 1] };
  }).sort((a, b) => b.last.at - a.last.at);
}
// 從 T-Pad 主畫面點「訊息」：右邊先空著（點彈出預覽進來的：直接打開那個聊天室）
function openMessagesApp(el) { msgSel = msgWant; msgWant = null; msgQuery = ''; renderMessagesApp(el); }
function renderMessagesApp(el) {
  el.innerHTML = '<div class="rine"><aside class="rine-side"><label class="rine-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="以名稱搜尋" value="' + msgEsc(msgQuery) + '"></label>' +
    '<div class="rine-list"></div></aside><section class="rine-room"></section></div>';
  const input = el.querySelector('.rine-search input');
  input.addEventListener('input', () => { msgQuery = input.value; renderMessageList(el); });
  renderMessageList(el); renderMessageRoom(el);
}
// T-Pad 正開著「訊息」時收到新訊息：左邊一覽、右邊（正在看的那個聊天室）直接更新
function msgLiveRefresh() {
  if (!tpadOpen || tpadView !== 'messages' || !tpadEl) return;
  const el = tpadEl.querySelector('.tpad-appview .tpad-appbody'); if (!el || !el.querySelector('.rine')) return;
  renderMessageList(el); renderMessageRoom(el, true);
}
function renderMessageList(el) {
  const box = el.querySelector('.rine-list'), keep = box.scrollTop, q = msgQuery.trim().toLowerCase();
  const rooms = msgRooms().filter(r => !q || r.name.toLowerCase().includes(q));
  box.innerHTML = rooms.map(r => {
    const n = reachUnread(r.id), group = r.room.type === 'group';
    const preview = (group ? reachName(r.last.who) + '：' : '') + r.last.text;
    return '<button type="button" class="rine-row' + (r.id === msgSel ? ' on' : '') + '" data-msg-chat="' + msgEsc(r.id) + '">' + msgRoomFace(r.room) +
      '<span class="rine-row-txt"><b>' + msgEsc(r.name) + (group ? '<small>(' + rineGroupSize(r.id, r.chat) + ')</small>' : '') + '</b><small>' + msgEsc(preview) + '</small></span>' +
      '<span class="rine-row-side"><time>' + msgListTime(r.last.at) + '</time>' + (n ? '<em>' + (n > 99 ? '99+' : n) + '</em>' : '') + '</span></button>';
  }).join('') || '<p class="rine-empty">' + (q ? '找不到「' + msgEsc(msgQuery.trim()) + '」。' : '還沒有訊息。<br>跟隊員的感情變好之後，出勤回到基地時，他們可能會傳訊息給你。') + '</p>';
  box.scrollTop = keep;
  box.querySelectorAll('[data-msg-chat]').forEach(b => b.addEventListener('click', () => {
    if (msgSel === b.dataset.msgChat) return;
    msgSel = b.dataset.msgChat; sfx('blip'); renderMessageList(el); renderMessageRoom(el);
  }));
}
// 右邊：正在看的聊天室。live＝收到新訊息重畫（原本捲到最下面的才跟著捲到最下面）
function renderMessageRoom(el, live = false) {
  const box = el.querySelector('.rine-room'), chat = msgSel && reach.chats[msgSel];
  if (!chat || !chat.length) { msgSel = null; box.innerHTML = '<p class="rine-pick">選擇左邊的聊天室，查看訊息。</p>'; return; }
  const old = box.querySelector('.rine-scroll'), atBottom = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 40;
  const room = rineRoomInfo(msgSel), group = room.type === 'group';
  let html = '', day = '', prevAt = 0, prevWho = null;
  for (const m of chat) {
    const d = msgDay(m.at);
    if (d !== day) { html += '<div class="rine-day"><span>' + d + '</span></div>'; day = d; prevAt = 0; prevWho = null; }
    const first = m.at - prevAt > 60000 || m.who !== prevWho;   // 換人說話、或隔一分鐘以上＝新的一串：頭像（群組還有名字）再出現一次
    html += '<div class="rine-line' + (first ? ' first' : '') + '">' + (first ? msgFace(m.who) : '<span class="rine-face-gap"></span>') +
      '<div class="rine-col">' + (first && group ? '<small class="rine-name">' + msgEsc(reachName(m.who)) + '</small>' : '') +
      '<div class="rine-bub-row"><p class="rine-bub">' + msgEsc(m.text).replace(/[@＠][^\s@＠，。！？、…]+/g, '<span class="rine-at">$&</span>') + '</p><time>' + msgClock(m.at) + '</time></div></div></div>';
    prevAt = m.at; prevWho = m.who;
  }
  const title = msgEsc(rineRoomName(room)) + (group ? '<small>(' + rineGroupSize(msgSel, chat) + ')</small>' : '');
  const members = group && rineGroupMembers(msgSel);   // 滑鼠停在群組名稱上：列出成員
  box.innerHTML = '<header class="rine-room-top"><b' + (members ? ' title="成員：' + msgEsc(['溫特', ...members.map(reachName)].join('、')) + '"' : '') + '>' + title + '</b></header><div class="rine-scroll">' + html + '</div>' +
    '<footer class="rine-input"><span>溫特現在還不能回覆</span></footer>';
  const scroll = box.querySelector('.rine-scroll');
  scroll.scrollTop = !live || atBottom ? scroll.scrollHeight : old.scrollTop;   // 一打開就在最新的訊息
  if (reachUnread(msgSel)) { reachMarkRead(msgSel); renderMessageList(el); }
}

// ---- 收到新訊息：從右下角 T-Pad 按鈕的位置彈出預覽（js/favor-reach.js 的 reachReceive 呼叫）----
// 跟著按鈕的位置（UI 編輯器可以搬它）；新的一則來了就換成新的、重新計時；點一下打開 T-Pad 的那個聊天室
const RINE_POPUP = { show: 4.5 };   // 預覽留幾秒
let rinePopEl = null;
function rinePopup(room, who, text) {
  const btn = document.getElementById('hudTpadButton'), wrap = document.getElementById('wrap');
  if (!btn || !wrap || !btn.offsetParent) return;   // 按鈕藏起來（例如劇情中）：不彈
  if (!rinePopEl) {
    rinePopEl = document.createElement('button'); rinePopEl.type = 'button'; rinePopEl.className = 'rine-pop';
    rinePopEl.addEventListener('click', () => {
      const id = rinePopEl.dataset.room; rinePopHide();
      if (!tpadOpen) openTPad(); if (!tpadOpen) return;
      msgWant = id; launchTPadApp('messages');
    });
    wrap.appendChild(rinePopEl);
  }
  const info = rineRoomInfo(room), group = info.type === 'group', b = btn.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  rinePopEl.dataset.room = room;
  rinePopEl.style.right = (w.right - b.right) + 'px'; rinePopEl.style.bottom = (w.bottom - b.top + 8) + 'px';   // 貼在按鈕正上方、右邊對齊
  rinePopEl.innerHTML = msgFace(who) + '<span class="rine-pop-txt"><b>' + msgEsc(group ? rineRoomName(info) : reachName(who)) + '</b>' +
    '<small>' + msgEsc((group ? reachName(who) + '：' : '') + text) + '</small></span><i class="rine-pop-app">RINE</i>';
  rinePopEl.classList.remove('show', 'hide'); void rinePopEl.offsetWidth; rinePopEl.classList.add('show');
  clearTimeout(rinePopEl._t); rinePopEl._t = setTimeout(rinePopHide, RINE_POPUP.show * 1000);
}
function rinePopHide() {
  if (!rinePopEl || !rinePopEl.classList.contains('show')) return;
  clearTimeout(rinePopEl._t); rinePopEl.classList.remove('show'); rinePopEl.classList.add('hide');
}
