// ============================================================
//  T-Pad「訊息」App（2026-12-17）：像手機通訊軟體的聊天畫面，看隊員傳來的訊息
//  ・訊息從哪來、什麼時候收到：js/favor-reach.js（reach.chats）
//  ・第一頁＝聊天列表（頭像、名字、最後一則、時間、未讀數字）；點進去＝聊天室（藍底、白色對話框、日期分隔）
//  ・「Y102小組」群組（代號 REACH_GROUP）：大家在裡面聊天，每個對話框旁邊有說話的人的頭像和名字
//  ・打開聊天室就算讀過；溫特還不能回覆（下面的輸入框只是樣子）
//  ・樣式在 css/tpad-messages.css
// ============================================================
let msgSel = null;   // 現在打開哪個人的聊天室；null＝列表
const msgEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const msgFace = id => { const src = charFace(id); return '<span class="msg-face">' + (src ? '<img src="' + src + '" alt="">' : '') + '</span>'; };
const msgPad = n => String(n).padStart(2, '0');
const msgClock = at => { const d = new Date(at); return msgPad(d.getHours()) + ':' + msgPad(d.getMinutes()); };
const msgDay = at => { const d = new Date(at); return (d.getMonth() + 1) + '/' + d.getDate() + '（' + '日一二三四五六'[d.getDay()] + '）'; };
// 列表上的時間：今天寫幾點幾分，以前的寫日期
const msgListTime = at => new Date(at).toDateString() === new Date().toDateString() ? msgClock(at) : msgDay(at).replace(/（.）/, '');
// 群組的頭像：Y102 字樣的圓形
const msgGroupFace = () => '<span class="msg-face msg-face-group">Y102</span>';
function renderMessagesApp(el) {
  if (msgSel === REACH_GROUP && reach.group.length) renderMessageChat(el, REACH_GROUP);
  else if (msgSel && reach.chats[msgSel]) renderMessageChat(el, msgSel);
  else { msgSel = null; renderMessageList(el); }
}
// T-Pad 正開著「訊息」時收到新訊息：直接重畫（js/favor-reach.js 收到時呼叫）
function msgLiveRefresh() {
  if (!tpadOpen || tpadView !== 'messages' || !tpadEl) return;
  const body = tpadEl.querySelector('.tpad-appview .tpad-appbody'); if (body) renderMessagesApp(body);
}
function renderMessageList(el) {
  const rooms = Object.keys(reach.chats).filter(id => reach.chats[id].length).map(id => ({ id, chat: reach.chats[id], name: reachName(id), face: msgFace(id) }));
  if (reach.group.length) rooms.push({ id: REACH_GROUP, chat: reach.group, name: reachGroupName(), face: msgGroupFace(), group: true });
  rooms.sort((a, b) => b.chat[b.chat.length - 1].at - a.chat[a.chat.length - 1].at);   // 最近收到的排最上面
  const rows = rooms.map(r => {
    const last = r.chat[r.chat.length - 1], n = reachUnread(r.id);
    const preview = (r.group ? reachName(last.who) + '：' : '') + last.text;
    return '<button type="button" class="msg-row" data-msg-chat="' + r.id + '">' + r.face +
      '<span class="msg-row-txt"><b>' + msgEsc(r.name) + '</b><small>' + msgEsc(preview) + '</small></span>' +
      '<span class="msg-row-side"><time>' + msgListTime(last.at) + '</time>' + (n ? '<em>' + (n > 99 ? '99+' : n) + '</em>' : '') + '</span></button>';
  }).join('');
  el.innerHTML = '<div class="msg-app"><header class="msg-top"><b>聊天</b><small>' + rooms.length + ' 個聊天室</small></header>' +
    (rows ? '<div class="msg-list">' + rows + '</div>' : '<p class="msg-empty">還沒有訊息。<br>跟隊員的感情變好之後，出勤回到基地時，他們可能會傳訊息給你。</p>') + '</div>';
  el.querySelectorAll('[data-msg-chat]').forEach(b => b.addEventListener('click', () => { msgSel = b.dataset.msgChat; sfx('blip'); renderMessagesApp(el); }));
}
function renderMessageChat(el, id) {
  const group = id === REACH_GROUP, chat = group ? reach.group : reach.chats[id] || [];
  let html = '', day = '', prevAt = 0, prevWho = null;
  chat.forEach(m => {
    const d = msgDay(m.at), who = group ? m.who : id;
    if (d !== day) { html += '<div class="msg-day"><span>' + d + '</span></div>'; day = d; prevAt = 0; prevWho = null; }
    const first = m.at - prevAt > 60000 || who !== prevWho;   // 換人說話、或隔一分鐘以上＝新的一串：頭像和名字再出現一次
    html += '<div class="msg-line' + (first ? ' first' : '') + '">' + (first ? msgFace(who) : '<span class="msg-face-gap"></span>') +
      '<div class="msg-col">' + (first ? '<small class="msg-name">' + msgEsc(reachName(who)) + '</small>' : '') +
      '<div class="msg-bub-row"><p class="msg-bub">' + msgEsc(m.text) + '</p><time>' + msgClock(m.at) + '</time></div></div></div>';
    prevAt = m.at; prevWho = who;
  });
  const title = group ? reachGroupName() + '<small class="msg-room-sub">（' + new Set(chat.map(m => m.who)).size + ' 人在聊）</small>' : msgEsc(reachName(id));
  el.innerHTML = '<div class="msg-app msg-room"><header class="msg-room-top"><button type="button" class="msg-back" aria-label="回到聊天列表">‹</button><b>' + title + '</b><span></span></header>' +
    '<div class="msg-scroll">' + html + '</div>' +
    '<footer class="msg-input"><span class="msg-plus">＋</span><span class="msg-box">溫特現在還不能回覆</span><span class="msg-send">➤</span></footer></div>';
  const scroll = el.querySelector('.msg-scroll'); scroll.scrollTop = scroll.scrollHeight;   // 一打開就在最新的訊息
  el.querySelector('.msg-back').addEventListener('click', () => { msgSel = null; sfx('blip'); renderMessagesApp(el); });
  reachMarkRead(id);
}
