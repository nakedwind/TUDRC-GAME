/* ===== 📱 RINE編輯器（RINE編輯器.html）=====
   T-Pad「訊息」（RINE）的聊天室和訊息內容，資料存在 data/rine.js（格式見那個檔案開頭）。
   遊戲程式：什麼時候傳、傳什麼在 js/favor-reach.js；T-Pad 裡的畫面在 js/tpad-messages.js。
   ・左邊：聊天室清單；「＋ 私訊」「＋ 群組」新增聊天室
   ・私訊：誰傳、每個情境（日常、一起出勤回來、被救回來…）傳什麼；每個情境可以照好感度分好幾段
     每一則訊息可以有好幾個對話框（一次連續傳過來）；對話框裡按 Enter 換行
   ・群組：群組名稱、成員（可以增減；說話的人只能選成員）、出現機率、一段一段的聊天（每句誰說、說什麼）；段落可以拖曳或按「← 往前」「往後 →」換順序（遊戲照這個順序播，播過不重複）
   ・編輯自動存在瀏覽器（tudrc_rine_v1），跟專案檔自動合併（js/draft-sync.js）；「💾 存到專案」寫進 data/rine.js
*/
const RINE_STORE = 'tudrc_rine_v1';
// pcLong＝2F 電腦連續開機太久（分鐘數跟私訊同一個：data/rine.js 情境 pcLong 的 minutes），整個存檔一次
const PC_LONG_MIN = ((typeof RINE_SITUATIONS !== 'undefined' ? RINE_SITUATIONS : []).find(s => s.key === 'pcLong') || {}).minutes || 40;
const GROUP_WHEN = [['any', '平常（出勤回來都可能）'], ['winterDown', '溫特倒下後（這趟溫特倒下才會出現，最優先）'], ['cleared', '成功控制地圖後（這趟打破全部核心、控制了那一區才會出現，第二優先）'], ['pcLong', '電腦開了 ' + PC_LONG_MIN + ' 分鐘（2F 電腦連續開機這麼久時，整個存檔一次）']];
// 「成功控制地圖後」可以指定哪張地圖：清單跟作戰桌同一份（data/missions.js 的 MISSIONS）
const RINE_MAPS = (typeof MISSIONS !== 'undefined' ? MISSIONS : []).filter(m => m.map);
const mapLabel = id => (RINE_MAPS.find(m => m.id === id) || {}).name || id;
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function status(msg, err = false) { const el = $('status'); el.textContent = msg; el.classList.toggle('error', !!err); }
// 可以選的人：所有角色（溫特除外，溫特只能看）
const people = Object.values(typeof CHARACTERS !== 'undefined' ? CHARACTERS : {}).filter(c => c && c.kind !== 'player' && c.id !== 'winter');
const personName = id => (people.find(p => p.id === id) || {}).name || id;
const personFace = id => { const p = people.find(x => x.id === id); return p && p.sprite ? 'images/character/' + p.sprite + '/' + p.sprite.replace('_', '') + '_0000_Front.png' : ''; };
const faceHtml = id => { const f = personFace(id); return '<span class="face">' + (f ? '<img src="' + f + '" alt="">' : '') + '</span>'; };
const roomName = r => r.type === 'group' ? (r.name || '群組') : personName(r.who);
const roomFace = r => r.type === 'group' ? '<span class="face group">' + esc((r.name || '群組').slice(0, 4)) + '</span>' : faceHtml(r.who);
const SITS = typeof RINE_SITUATIONS !== 'undefined' ? RINE_SITUATIONS : [];

// ---- 資料 ----
const FILE_ROOMS = () => clone(typeof RINE_ROOMS !== 'undefined' ? RINE_ROOMS : []);
let rooms = [], sel = null, segSel = {};   // segSel：每個群組正在編輯哪一段
const int0 = v => Math.max(0, Math.round(Number(v) || 0));
const pair = (v, def) => { const a = Array.isArray(v) ? v : def, lo = Math.max(0, Number(a[0]) || 0); return [lo, Math.max(lo, Number(a[1]) || 0)]; };
// 一則訊息＝對話框的清單；舊格式（一個字串、用全形「｜」隔開）拆成好幾個對話框
const bubbles = m => (Array.isArray(m) ? m.map(x => String(x ?? '')) : String(m ?? '').split('｜').map(x => x.trim())).filter((x, i, a) => x || a.length === 1);
const trimText = t => String(t ?? '').replace(/\r/g, '').split('\n').map(x => x.trimEnd()).join('\n').trim();   // 頭尾的空白、空行拿掉（中間的換行留著）
// 群組成員（不含溫特，溫特一定在）：有寫 members 就照寫的；舊資料沒寫的，用「有在段落裡說過話的人」當成員
// （Y102小組另外加上 Y102 全員，跟以前遊戲裡顯示的人數一樣：data/balance.js 的 ROSTER，球球不算）
function groupMembersOf(r, chats) {
  if (Array.isArray(r.members)) return [...new Set(r.members.map(String).filter(Boolean))];
  const list = r.id === 'y102' && typeof ROSTER !== 'undefined' ? ROSTER.filter(t => t !== 'ball') : [];
  for (const c of chats) for (const l of c.lines) if (l[0] && !list.includes(l[0])) list.push(l[0]);
  return list;
}
// 整理：strict＝存檔用（空白的台詞、空的段落拿掉）；編輯中保留空白的，才能先加一格再打字
function cleanRooms(list, strict = false) {
  const ids = new Set();
  return (Array.isArray(list) ? list : []).filter(r => r && r.id && !ids.has(r.id) && ids.add(r.id)).map(r => {
    if (r.type === 'group') {
      const chats = (Array.isArray(r.chats) ? r.chats : []).filter(c => c && c.id).map(c => ({ id: String(c.id), when: GROUP_WHEN.some(w => w[0] === c.when) ? c.when : 'any', ...(c.when === 'cleared' && c.map ? { map: String(c.map) } : {}),
        lines: (Array.isArray(c.lines) ? c.lines : []).filter(l => Array.isArray(l)).map(l => [String(l[0] || ''), strict ? trimText(l[1]) : String(l[1] ?? '')]).filter(l => !strict || (l[0] && l[1])) }));
      return { id: String(r.id), type: 'group', name: String(r.name || '群組'), members: groupMembersOf(r, chats), chance: Math.min(1, Math.max(0, Number(r.chance ?? 0.5) || 0)), delay: pair(r.delay, [10, 50]), gap: pair(r.gap, [2, 6]),
        chats: strict ? chats.filter(c => c.lines.length) : chats };
    }
    const lines = {};
    for (const s of SITS) {
      let tiers = (Array.isArray((r.lines || {})[s.key]) ? r.lines[s.key] : []).map(t => ({ favor: int0(t && t.favor), texts: (Array.isArray(t && t.texts) ? t.texts : []).map(bubbles) }));
      if (strict) { tiers = tiers.map(t => ({ favor: t.favor, texts: t.texts.map(m => m.map(trimText).filter(Boolean)).filter(m => m.length) })).filter(t => t.texts.length).sort((a, b) => a.favor - b.favor); }
      if (tiers.length || !strict) lines[s.key] = tiers;
    }
    return { id: String(r.id), type: 'dm', who: String(r.who || r.id), lines };
  });
}
function loadData(useFile) {
  let d = null;
  if (!useFile) try { d = DraftSync.load(RINE_STORE, FILE_ROOMS(), { label: 'RINE' }); } catch (_) {}
  rooms = cleanRooms(d || FILE_ROOMS());
}
function save() { try { localStorage.setItem(RINE_STORE, JSON.stringify(rooms)); status('已自動儲存到這台瀏覽器。'); } catch (e) { status('暫存失敗：' + e.message, true); } }
const roomById = id => rooms.find(r => r.id === id) || null;
const textCount = r => r.type === 'group' ? r.chats.length + ' 段' : Object.values(r.lines).reduce((n, tiers) => n + tiers.reduce((m, t) => m + t.texts.filter(b => b.some(x => x.trim())).length, 0), 0) + ' 則';

// ---- 左邊：聊天室清單 ----
function renderList() {
  $('roomList').innerHTML = rooms.map(r => '<button type="button" class="item' + (r.id === sel ? ' on' : '') + '" data-id="' + esc(r.id) + '">' + roomFace(r) +
    '<span class="item-txt"><b>' + esc(roomName(r)) + '<span class="tag' + (r.type === 'group' ? ' grp' : '') + '">' + (r.type === 'group' ? '群組' : '私訊') + '</span></b><small>' + textCount(r) + '</small></span></button>').join('')
    || '<p class="note">還沒有任何聊天室。</p>';
  $('roomList').querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sel = b.dataset.id; renderAll(); });
}
const freePeople = (except) => people.filter(p => p.id === except || !rooms.some(r => r.type === 'dm' && r.who === p.id));
$('newDm').onclick = () => {
  const p = freePeople()[0]; if (!p) { status('每個人都已經有私訊聊天室了。', true); return; }
  let id = p.id; while (roomById(id)) id += '_2';
  rooms.push({ id, type: 'dm', who: p.id, lines: Object.fromEntries(SITS.map(s => [s.key, s.key === 'daily' ? [{ favor: 0, texts: [['']] }] : []])) });
  sel = id; save(); renderAll();
};
$('newGroup').onclick = () => {
  let n = 1; while (roomById('group' + n)) n++;
  rooms.push({ id: 'group' + n, type: 'group', name: '新群組', members: people.slice(0, 2).map(p => p.id), chance: 0.5, delay: [10, 50], gap: [2, 6], chats: [{ id: 'g01', when: 'any', lines: [[(people[0] || {}).id || '', ''], [(people[1] || {}).id || '', '']] }] });
  sel = 'group' + n; save(); renderAll();
};

// ---- 右邊：私訊 ----
// 打字的框：可以換行（Enter），高度跟著行數長高
const boxHtml = (attr, val, ph) => '<textarea rows="1" ' + attr + ' placeholder="' + esc(ph) + '">' + esc(val) + '</textarea>';
function fitBox(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
function renderDm(r, box) {
  const opts = freePeople(r.who).map(p => '<option value="' + p.id + '"' + (p.id === r.who ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
  box.innerHTML = '<div class="row head">' + faceHtml(r.who) + '<label class="row">誰傳訊息 <select id="dmWho">' + opts + '</select></label><span style="flex:1"></span><button type="button" class="danger small" id="roomDel">刪除這個聊天室</button></div>' +
    '<p class="note">出勤回到基地時，好感度夠高的他可能傳訊息來：這趟有發生下面那些事（救回他、疏導他…）就優先傳那件事，沒事時傳「日常訊息」。好感度門檻、機率、一次最多幾則在 💗 好感編輯器「📱 隊員主動找溫特」。<br>' +
    '每個情境都可以<b>照好感度分段</b>。<b>照順序傳</b>：好感度到了的段落，從好感度低的段落到高的、每段由上往下，每次傳<b>第一則還沒傳過的</b>；<b>傳過的不會再傳</b>，那個情境全部傳完就不再傳（改了字的訊息算新的一則）。一則訊息可以有<b>好幾個對話框</b>（按「＋ 對話框」，會一起連續傳過來），對話框裡按 <b>Enter</b> 換行。</p>' +
    SITS.map(s => {
      const tiers = r.lines[s.key] || (r.lines[s.key] = []), ph = '對話框內容' + (s.item ? '（{item}＝送的東西）' : '');
      return '<section class="sit"><h3>' + esc(s.label) + '</h3><p class="note">' + esc(s.when) + '</p>' +
        tiers.map((t, ti) => '<div class="tier"><div class="row"><label class="row">好感度 <input type="number" min="0" step="5" class="num" data-favor="' + s.key + ':' + ti + '" value="' + t.favor + '"> 以上</label>' +
          '<span style="flex:1"></span><button type="button" class="danger small" data-tier-del="' + s.key + ':' + ti + '">刪掉這一段</button></div>' +
          t.texts.map((m, mi) => { const k = s.key + ':' + ti + ':' + mi;
            return '<div class="msg"><div class="msg-head"><b>第 ' + (mi + 1) + ' 則</b><small>' + (m.length > 1 ? '一次連續傳 ' + m.length + ' 個對話框' : '') + '</small><span style="flex:1"></span>' +
              '<button type="button" class="small danger" data-msg-del="' + k + '">刪掉這則</button></div>' +
              m.map((x, bi) => '<div class="line"><span class="bub-dot"></span>' + boxHtml('data-bub="' + k + ':' + bi + '"', x, ph) +
                (m.length > 1 ? '<button type="button" class="small danger" data-bub-del="' + k + ':' + bi + '" title="刪掉這個對話框">✕</button>' : '') + '</div>').join('') +
              '<button type="button" class="small" data-bub-add="' + k + '">＋ 對話框</button></div>'; }).join('') +
          '<button type="button" class="small" data-msg-add="' + s.key + ':' + ti + '">＋ 加一則訊息</button></div>').join('') +
        '<button type="button" class="small primary" data-tier-add="' + s.key + '">＋ 加一段好感度</button></section>';
    }).join('');
  $('dmWho').onchange = e => { r.who = e.target.value; save(); renderAll(); };
  $('roomDel').onclick = () => { if (!confirm('刪除「' + roomName(r) + '」的私訊聊天室？裡面的訊息內容會一起刪掉。')) return; rooms = rooms.filter(x => x !== r); sel = null; save(); renderAll(); };
  const at = k => { const [key, ti, mi, bi] = k.split(':'); const tiers = r.lines[key], t = tiers[+ti]; return { tiers, t, ti: +ti, mi: +mi, bi: +bi, m: t && t.texts[+mi] }; };
  const focus = sel => setTimeout(() => box.querySelector(sel)?.focus());
  box.querySelectorAll('[data-favor]').forEach(i => i.onchange = () => { at(i.dataset.favor).t.favor = int0(i.value); save(); });
  box.querySelectorAll('[data-bub]').forEach(i => { fitBox(i); i.oninput = () => { const a = at(i.dataset.bub); a.m[a.bi] = i.value; fitBox(i); save(); renderList(); }; });
  box.querySelectorAll('[data-bub-del]').forEach(b => b.onclick = () => { const a = at(b.dataset.bubDel); a.m.splice(a.bi, 1); save(); renderAll(); });
  box.querySelectorAll('[data-bub-add]').forEach(b => b.onclick = () => { const a = at(b.dataset.bubAdd); a.m.push(''); save(); renderAll(); focus('[data-bub="' + b.dataset.bubAdd + ':' + (a.m.length - 1) + '"]'); });
  box.querySelectorAll('[data-msg-del]').forEach(b => b.onclick = () => { const a = at(b.dataset.msgDel); if (a.m.some(x => x.trim()) && !confirm('刪掉第 ' + (a.mi + 1) + ' 則訊息？')) return; a.t.texts.splice(a.mi, 1); save(); renderAll(); });
  box.querySelectorAll('[data-msg-add]').forEach(b => b.onclick = () => { const a = at(b.dataset.msgAdd); a.t.texts.push(['']); save(); renderAll(); focus('[data-bub="' + b.dataset.msgAdd + ':' + (a.t.texts.length - 1) + ':0"]'); });
  box.querySelectorAll('[data-tier-del]').forEach(b => b.onclick = () => { const a = at(b.dataset.tierDel); if (a.t.texts.some(m => m.some(x => x.trim())) && !confirm('刪掉好感度 ' + a.t.favor + ' 以上這一段（' + a.t.texts.length + ' 則）？')) return; a.tiers.splice(a.ti, 1); save(); renderAll(); });
  box.querySelectorAll('[data-tier-add]').forEach(b => b.onclick = () => { const tiers = r.lines[b.dataset.tierAdd], top = tiers.reduce((m, t) => Math.max(m, t.favor), -20); tiers.push({ favor: tiers.length ? top + 20 : 0, texts: [['']] }); save(); renderAll(); });
}

// ---- 右邊：群組 ----
// 滑鼠停在段落按鈕上的提示：什麼時候出現＋第一句
const segHint = x => ((GROUP_WHEN.find(w => w[0] === x.when) || GROUP_WHEN[0])[1]) + (x.map ? '：' + mapLabel(x.map) : '') + '\n' + (x.lines[0] ? personName(x.lines[0][0]) + '：' + x.lines[0][1] : '（還沒有台詞）') + '\n（可以拖曳換順序）';
// 把一段搬到第 to 個位置（to＝拿掉它之後的位置）；段落的 id 不變，遊戲裡「看過了沒」的紀錄不受影響
function moveSeg(r, id, to) {
  const from = r.chats.findIndex(x => x.id === id); if (from < 0) return;
  const [c] = r.chats.splice(from, 1);
  r.chats.splice(Math.max(0, Math.min(r.chats.length, to)), 0, c);
  save(); renderAll();
}
function renderGroup(r, box) {
  const c = r.chats.find(x => x.id === segSel[r.id]) || r.chats[0]; if (c) segSel[r.id] = c.id;
  // 說話的人：只能選成員；這句的人已經不是成員了（被移出群組）就另外列出來、標「不是成員」
  const opts = id => (id && !r.members.includes(id) ? '<option value="' + esc(id) + '" selected>⚠ ' + esc(personName(id)) + '（不是成員）</option>' : '') +
    r.members.map(m => '<option value="' + esc(m) + '"' + (m === id ? ' selected' : '') + '>' + esc(personName(m)) + '</option>').join('');
  const outsiders = new Set(r.chats.flatMap(x => x.lines.map(l => l[0])).filter(w => w && !r.members.includes(w)));
  box.innerHTML = '<div class="row head">' + roomFace(r) + '<label class="row">群組名稱 <input id="gName" value="' + esc(r.name) + '"></label><span style="flex:1"></span><button type="button" class="danger small" id="roomDel">刪除這個聊天室</button></div>' +
    '<div class="settings">' +
      '<label>出勤回到基地時，有人聊天的機率 %<input type="number" min="0" max="100" step="5" data-set="chance" value="' + Math.round(r.chance * 100) + '"></label>' +
      '<label>回來後最快第幾秒開始聊<input type="number" min="0" data-set="delay0" value="' + r.delay[0] + '"></label>' +
      '<label>回來後最慢第幾秒開始聊<input type="number" min="0" data-set="delay1" value="' + r.delay[1] + '"></label>' +
      '<label>每句之間最少隔幾秒<input type="number" min="0" step="0.5" data-set="gap0" value="' + r.gap[0] + '"></label>' +
      '<label>每句之間最多隔幾秒<input type="number" min="0" step="0.5" data-set="gap1" value="' + r.gap[1] + '"></label></div>' +
    '<section class="sit members"><h3>成員（' + (r.members.length + 1) + ' 人，含溫特）</h3>' +
      '<div class="chips"><span class="chip me">' + '<span class="face"></span>溫特</span>' +
      r.members.map(m => '<span class="chip">' + faceHtml(m) + esc(personName(m)) + '<button type="button" class="x" data-mem-del="' + esc(m) + '" title="移出群組">✕</button></span>').join('') +
      '<select id="memAdd"><option value="">＋ 加成員…</option>' + people.filter(p => !r.members.includes(p.id)).map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select></div>' +
      '<p class="note">遊戲裡群組名稱後面的人數＝成員人數＋溫特。下面每句「誰說」只能選成員。' +
      (outsiders.size ? '<br><b class="warn">⚠ 這些人不是成員，但段落裡還有他們的台詞：' + [...outsiders].map(w => esc(personName(w))).join('、') + '（遊戲裡照樣會播；要的話把他們加回來，或把那幾句改給別人說）</b>' : '') + '</p></section>' +
    '<p class="note">每次出勤回到基地，照機率來一段聊天，一句一句傳進群組。<b>照下面段落的順序</b>播第一段還沒看過的，<b>看過的不會再出現</b>，全部播完就不再傳。一句＝一個對話框，同一個人要連傳好幾個就多加幾句；對話框裡按 <b>Enter</b> 換行。<br>段落的順序：直接<b>拖曳</b>下面的段落按鈕，或選一段後按「← 往前」「往後 →」。遊戲裡就照這個順序播。<br>「成功控制地圖後」可以再選<b>哪張地圖</b>：控制那張地圖回來時，先播還沒看過的專屬段落；都看過了，才播「每張地圖都可以」的段落；再沒有就播「平常」的。（溫特倒下那趟一樣：先播「溫特倒下後」的，看完了才往下找。）</p>' +
    '<div class="segs">' + r.chats.map(x => '<button type="button" class="seg' + (c && x.id === c.id ? ' on' : '') + (x.when === 'winterDown' ? ' down' : x.when === 'cleared' ? ' clear' : '') + '" draggable="true" title="' + esc(segHint(x)) + '" data-seg="' + esc(x.id) + '">' + esc(x.id) + (x.map ? '<small>' + esc(mapLabel(x.map)) + '</small>' : '') + '</button>').join('') +
      '<button type="button" class="seg add" id="segNew">＋ 新增一段</button></div>' +
    (c ? '<section class="sit"><div class="row"><label class="row">什麼時候出現 <select id="whenSel">' + GROUP_WHEN.map(([v, t]) => '<option value="' + v + '"' + (c.when === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      (c.when === 'cleared' ? '<label class="row">哪張地圖 <select id="mapSel"><option value="">每張地圖都可以</option>' +
        (c.map && !RINE_MAPS.some(m => m.id === c.map) ? '<option value="' + esc(c.map) + '" selected>（找不到的地圖：' + esc(c.map) + '）</option>' : '') +
        RINE_MAPS.map(m => '<option value="' + esc(m.id) + '"' + (c.map === m.id ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select></label>' : '') +
      '<span style="flex:1"></span><button type="button" class="small" id="segPrev" title="這一段往前移一格"' + (r.chats[0] === c ? ' disabled' : '') + '>← 往前</button>' +
      '<button type="button" class="small" id="segNext" title="這一段往後移一格"' + (r.chats[r.chats.length - 1] === c ? ' disabled' : '') + '>往後 →</button>' +
      '<button type="button" class="danger small" id="segDel">刪除這一段</button></div>' +
      '<div class="lines">' + c.lines.map((l, i) => '<div class="line">' + faceHtml(l[0]) + '<select data-who="' + i + '">' + opts(l[0]) + '</select>' +
        boxHtml('data-gtext="' + i + '"', l[1], '台詞') +
        '<button type="button" class="small" data-up="' + i + '" title="往上移"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" class="small" data-down="' + i + '" title="往下移"' + (i < c.lines.length - 1 ? '' : ' disabled') + '>↓</button>' +
        '<button type="button" class="small danger" data-del="' + i + '" title="刪掉這句">✕</button></div>').join('') + '</div>' +
      '<button type="button" class="small primary" id="lineAdd">＋ 加一句</button></section>' : '<p class="note">還沒有任何一段，按「＋ 新增一段」。</p>');
  $('gName').onchange = e => { r.name = e.target.value.trim() || '群組'; save(); renderAll(); };
  $('roomDel').onclick = () => { if (!confirm('刪除「' + r.name + '」群組？裡面所有段落會一起刪掉。')) return; rooms = rooms.filter(x => x !== r); sel = null; save(); renderAll(); };
  box.querySelectorAll('[data-set]').forEach(i => i.onchange = () => {
    const v = Number(i.value) || 0, k = i.dataset.set;
    if (k === 'chance') r.chance = Math.min(1, Math.max(0, v / 100)); else if (k === 'delay0') r.delay[0] = v; else if (k === 'delay1') r.delay[1] = v; else if (k === 'gap0') r.gap[0] = v; else r.gap[1] = v;
    r.delay = pair(r.delay, [10, 50]); r.gap = pair(r.gap, [2, 6]); save(); renderAll();
  });
  $('memAdd').onchange = e => { if (!e.target.value) return; r.members.push(e.target.value); save(); renderAll(); };
  box.querySelectorAll('[data-mem-del]').forEach(b => b.onclick = () => {
    const id = b.dataset.memDel, n = r.chats.reduce((k, x) => k + x.lines.filter(l => l[0] === id).length, 0);
    if (n && !confirm(personName(id) + ' 在這個群組裡還有 ' + n + ' 句台詞。\n移出群組後台詞會留著（遊戲裡照樣會播），但會標出「不是成員」。確定要移出嗎？')) return;
    r.members = r.members.filter(m => m !== id); save(); renderAll();
  });
  box.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { segSel[r.id] = b.dataset.seg; renderAll(); });
  // 拖曳段落換順序：放在某一段的左半邊＝插到它前面，右半邊＝插到它後面（綠線標出會插在哪裡）
  let dragId = null;
  const clearMark = () => box.querySelectorAll('.seg').forEach(b => b.classList.remove('drop-l', 'drop-r', 'dragging'));
  const after = (b, e) => { const q = b.getBoundingClientRect(); return e.clientX > q.left + q.width / 2; };
  box.querySelectorAll('[data-seg]').forEach(b => {
    b.ondragstart = e => { dragId = b.dataset.seg; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); b.classList.add('dragging'); };
    b.ondragend = () => { dragId = null; clearMark(); };
    b.ondragover = e => { if (!dragId) return; e.preventDefault(); const right = after(b, e); b.classList.toggle('drop-l', !right); b.classList.toggle('drop-r', right); };
    b.ondragleave = () => b.classList.remove('drop-l', 'drop-r');
    b.ondrop = e => {
      if (!dragId) return; e.preventDefault();
      const id = dragId, target = b.dataset.seg, right = after(b, e); dragId = null;
      if (id === target) { clearMark(); return; }
      moveSeg(r, id, r.chats.filter(x => x.id !== id).findIndex(x => x.id === target) + (right ? 1 : 0));
    };
  });
  $('segNew').onclick = () => { let n = r.chats.length + 1; while (r.chats.some(x => x.id === 'g' + String(n).padStart(2, '0'))) n++; const id = 'g' + String(n).padStart(2, '0'); r.chats.push({ id, when: 'any', lines: [[r.members[0] || '', '']] }); segSel[r.id] = id; save(); renderAll(); };
  if (!c) return;
  $('whenSel').onchange = e => { c.when = e.target.value; if (c.when !== 'cleared') delete c.map; save(); renderAll(); };
  if ($('mapSel')) $('mapSel').onchange = e => { if (e.target.value) c.map = e.target.value; else delete c.map; save(); renderAll(); };
  $('segPrev').onclick = () => moveSeg(r, c.id, r.chats.indexOf(c) - 1);
  $('segNext').onclick = () => moveSeg(r, c.id, r.chats.indexOf(c) + 1);
  $('segDel').onclick = () => { if (!confirm('刪除「' + c.id + '」這一段？')) return; r.chats = r.chats.filter(x => x !== c); segSel[r.id] = null; save(); renderAll(); };
  $('lineAdd').onclick = () => { const prev = c.lines[c.lines.length - 2] || c.lines[c.lines.length - 1]; c.lines.push([(prev && prev[0]) || r.members[0] || '', '']); save(); renderAll(); box.querySelector('[data-gtext="' + (c.lines.length - 1) + '"]')?.focus(); };
  box.querySelectorAll('[data-who]').forEach(s => s.onchange = () => { c.lines[+s.dataset.who][0] = s.value; save(); renderAll(); });
  box.querySelectorAll('[data-gtext]').forEach(i => { fitBox(i); i.oninput = () => { c.lines[+i.dataset.gtext][1] = i.value; fitBox(i); save(); }; });
  const swap = (a, b) => { [c.lines[a], c.lines[b]] = [c.lines[b], c.lines[a]]; save(); renderAll(); };
  box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1));
  box.querySelectorAll('[data-down]').forEach(b => b.onclick = () => swap(+b.dataset.down, +b.dataset.down + 1));
  box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { c.lines.splice(+b.dataset.del, 1); save(); renderAll(); });
}
function renderEdit() {
  const r = sel && roomById(sel), box = $('editBox');
  $('editTitle').textContent = r ? (r.type === 'group' ? '群組：' : '私訊：') + roomName(r) : '編輯';
  if (!r) { box.innerHTML = '<p class="note">左邊選一個聊天室，或按「＋ 私訊」「＋ 群組」新增。</p>'; return; }
  (r.type === 'group' ? renderGroup : renderDm)(r, box);
}
function renderAll() { const y = window.scrollY; renderList(); renderEdit(); window.scrollTo(0, y); }

// ---- 匯出 data/rine.js（開頭的說明跟這個檔案原本的一樣）----
function rineExportText() {
  return `/* ===== RINE（T-Pad「RINE」App）的聊天室和訊息內容 =====
   請用「📱 RINE編輯器」（RINE編輯器.html）改，按「💾 存到專案」會整份重寫這個檔案。
   程式：什麼時候傳、傳什麼在 js/favor-reach.js；T-Pad 裡的畫面在 js/tpad-messages.js。
   ・RINE_SITUATIONS：私訊的情境（固定的，編輯器照這份列出來；event＝出勤途中發生這件事才會傳）
   ・RINE_ROOMS：每一個聊天室
       私訊（type "dm"）：who＝誰傳；lines＝每個情境的訊息，照好感度分段：
         [{ favor: 0, texts: [...] }, { favor: 35, texts: [...] }]＝好感度 0 以上傳第一段、35 以上才會傳第二段；照順序傳（低的段落先、每段由上往下），傳過的不再傳
         texts 裡每一則＝一次傳的訊息，寫成 ["第一個對話框", "第二個對話框"]＝連續傳好幾個對話框；對話框裡的 \\n＝換行
       群組（type "group"）：name＝群組名稱；members＝成員（角色 id，不含溫特；遊戲裡的人數＝成員＋溫特）；chance＝出勤回到基地時有人聊天的機率；delay＝回來後第幾秒開始（最少、最多）；gap＝每句隔幾秒
         chats＝一段一段的聊天；lines＝[誰, 台詞]（一句＝一個對話框，\\n＝換行）
         when＝什麼時候出現："any"＝平常；"winterDown"＝這趟溫特倒下；"cleared"＝這趟成功控制地圖（另外寫 map＝任務 id（data/missions.js 的 MISSIONS）＝只有控制那張地圖才會出現，沒寫＝每張地圖都可以）；"pcLong"＝電腦開太久
         回基地時挑哪一段：照下面的先後，找第一段還沒播過的（同一類裡照 chats 的順序）；播過的不再出現，全部播完就不再傳
           1. 這趟溫特倒下 →「溫特倒下後」  2. 這趟控制了地圖 → 指定那張地圖的「成功控制地圖後」
           3. 這趟控制了地圖 → 沒指定地圖的「成功控制地圖後」  4.「平常」
           前面那類沒發生、或都播過了，就往下一類找；「電腦開太久」另外算，整個存檔只播一次（第一段）
   ・誰傳私訊、傳的頻率：好感度門檻、機率、一次最多幾則在 💗 好感編輯器「📱 隊員主動找溫特」（data/gifts.js 的 FAVOR_REACH.msg）
*/
const RINE_SITUATIONS = ${JSON.stringify(SITS, null, 2)};
const RINE_ROOMS = ${JSON.stringify(cleanRooms(rooms, true), null, 2)};
`;
}
$('exportFile').onclick = () => {
  const url = URL.createObjectURL(new Blob([rineExportText()], { type: 'text/javascript' }));
  const a = document.createElement('a'); a.href = url; a.download = 'rine.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  status('已下載 rine.js，放到 data/ 取代舊檔。');
};
$('resetFile').onclick = () => {
  if (!confirm('丟掉瀏覽器裡的編輯，改用 data/rine.js 的內容？')) return;
  try { localStorage.removeItem(RINE_STORE); } catch (_) {}
  DraftSync.forget(RINE_STORE); loadData(true); sel = null; renderAll(); status('已從檔案重新載入。');
};

// ---- 啟動 ----
loadData(false);
sel = (rooms[0] || {}).id || null;
renderAll();
