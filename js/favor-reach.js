// ============================================================
//  隊員主動找溫特（2026-12-17）：好感度高的隊員會自己來找溫特，不是只有溫特去找他們
//  一、RINE（T-Pad「訊息」，畫面在 js/tpad-messages.js）
//    ・聊天室和訊息內容：data/rine.js（📱 RINE編輯器，2026-12-18 起）
//        私訊聊天室：誰傳、每個情境傳什麼（照好感度分段）；群組聊天室：一段一段的聊天
//    ・頻率：好感度門檻、機率、一次最多幾則在 data/gifts.js 的 FAVOR_REACH.msg（💗 好感編輯器「📱 隊員主動找溫特」）
//    ・出勤途中發生的事先記下來（reachNote）：救回倒下的他、疏導讓他恢復、溫特倒下、在基地送過他喜歡的東西、一起出勤
//    ・回到基地（戰鬥地圖 → 基地）時決定誰要傳什麼（reachPlanMessages、reachPlanGroup）：剛發生的事優先，沒事時傳日常訊息
//    ・私訊、群組都照 📱 RINE編輯器裡的順序傳，傳過的不再重複（reach.seen）
//    ・回來後幾秒內陸續收到（排在 reach.pending，重新整理也不會掉）；收到時從右下角 T-Pad 按鈕彈出預覽（rinePopup）、按鈕上有未讀數字
//    ・一則訊息可以有好幾個對話框（data/rine.js 寫成 ["第一個", "第二個"]），一起收到；對話框裡可以換行
//  二、跑來打招呼
//    ・誰會這樣做：FAVOR_REACH.greet.who；台詞在 data/dialogues.js（💬 對話編輯器「👋 打招呼」分頁）
//    ・在基地每隔幾秒抽一次：好感度夠高、有空（沒在吃飯、閒聊、坐著等）的隊員自己走到溫特旁邊，頭上冒一句（台詞 greet）
//    ・到了之後等一下（wait 秒）：這段時間找他說話，他先說一句（greetGift），再給溫特一樣小禮物（零食飲料或異質碎片）
//    ・沒去理他就自己走掉；同一個人隔 cooldown 分鐘才會再來
//  存在瀏覽器 tudrc_reach_v1（js/new-game.js 的進度清單，跟著存檔欄位走、開新遊戲清空）
//    chats＝每個聊天室收到的訊息（照 data/rine.js 的聊天室 id），每則 { who 誰傳, text, at 時間, read 讀過了沒 }
//    pcLong＝「電腦開了 40 分鐘」的訊息傳過了（整個存檔一次）
// ============================================================
const REACH_KEY = 'tudrc_reach_v1';
const REACH_KEEP = 80;   // 每個聊天室最多留幾則（太舊的丟掉；群組留兩倍）
// 剛發生的事（data/rine.js 的 RINE_SITUATIONS 裡有 event 的那幾個）；排越前面越優先（一個人一次只傳一件事）
const REACH_EVENTS = ['saved', 'soothed', 'winterDown', 'gift', 'sortie'];
const REACH_GROUP = 'y102';   // 舊存檔的 Y102小組群組（2026-12-18 以前存在 reach.group）：搬進 reach.chats 用的聊天室 id
let reach = { chats: {}, seen: [], events: {}, pending: [], out: false, greetAt: {}, greetLast: 0 };
try { Object.assign(reach, JSON.parse(localStorage.getItem(REACH_KEY) || '{}') || {}); } catch (_) {}
if (!reach.chats || typeof reach.chats !== 'object') reach.chats = {}; if (!Array.isArray(reach.pending)) reach.pending = [];
// 舊存檔搬家：群組訊息、看過哪幾段、排隊中的訊息都改用聊天室 id
if (Array.isArray(reach.group)) { if (reach.group.length) reach.chats[REACH_GROUP] = [...(reach.chats[REACH_GROUP] || []), ...reach.group]; delete reach.group; }
if (!Array.isArray(reach.seen)) reach.seen = [];
if (Array.isArray(reach.groupSeen)) { reach.seen.push(...reach.groupSeen.map(id => REACH_GROUP + ':' + id)); delete reach.groupSeen; }
for (const [id, chat] of Object.entries(reach.chats)) for (const m of chat) if (!m.who) m.who = id;   // 舊的私訊沒記誰傳＝聊天室本人
for (const m of reach.pending) if (!m.room) m.room = m.group ? REACH_GROUP : m.id;
const saveReach = () => { if (window.STORY_MODE || window.STORY_PREVIEW) return; try { localStorage.setItem(REACH_KEY, JSON.stringify(reach)); } catch (_) {} };
const reachCfg = k => (typeof FAVOR_REACH !== 'undefined' && FAVOR_REACH[k]) || {};
// ---- 聊天室（data/rine.js）----
const rineRoom = id => RINE_ROOMS.find(r => r.id === id) || null;
const rineDmOf = who => RINE_ROOMS.find(r => r.type === 'dm' && r.who === who) || null;
// 聊天室的資料；data/rine.js 刪掉了、但存檔裡還有訊息的：是角色 id 就當成跟他的私訊，不然當群組
const rineRoomInfo = id => rineRoom(id) || (CHARACTERS[id] ? { id, type: 'dm', who: id } : { id, type: 'group', name: id });
const rineRoomName = r => r.type === 'group' ? (r.name || '群組') : reachName(r.who);
// 群組成員（data/rine.js 的 members，📱 RINE編輯器可以增減；不含溫特）；沒寫的舊資料回傳 null
const rineGroupMembers = id => { const r = rineRoom(id); return r && Array.isArray(r.members) ? r.members : null; };
// 群組名稱後面的人數＝成員＋溫特。沒寫成員的舊資料：Y102小組＝Y102 全員（data/balance.js 的 ROSTER，球球不算）＋溫特；其他群組＝目前說過話的人數
const rineGroupSize = (id, chat) => { const m = rineGroupMembers(id); if (m) return m.length + 1; return id === REACH_GROUP && typeof ROSTER !== 'undefined' ? ROSTER.filter(t => t !== 'ball').length + 1 : new Set(chat.map(m => m.who)).size; };
// 在不在名單上：kind＝'msg'（有他的私訊聊天室）或 'greet'（跑來打招呼）
const reachMember = (id, kind = 'msg') => !!id && id !== 'winter' && (kind === 'msg' ? !!rineDmOf(id) : (reachCfg(kind).who || []).includes(id)) && canReceiveGifts(id);
const reachName = id => (typeof CHARACTERS !== 'undefined' && CHARACTERS[id] && CHARACTERS[id].name) || (TYPES[id] && TYPES[id].name) || id;
// 現在能不能算進來：練習模式、測試、劇情預覽都不算
const reachLive = () => !window.TEST_MODE && !window.STORY_MODE && !window.STORY_PREVIEW && !(typeof PREVIEW !== 'undefined' && PREVIEW) && !practiceOn();

// ---- 記下出勤途中發生的事（gifts.js 的 battleFavor、giveGift，tpad-battle-log.js 的 battleLogAdd 呼叫）----
// ids：一個或好幾個隊員；'*'＝大家（例如溫特倒下）。extra：例如送的東西名稱
function reachNote(ids, kind, extra) {
  if (!reachLive()) return;
  for (const id of [].concat(ids)) {
    if (id !== '*' && !reachMember(id)) continue;
    (reach.events[id] = reach.events[id] || {})[kind] = extra || true;
  }
  saveReach();
}

// 這趟出勤已經控制了哪幾區（任務 id 的清單；js/missions.js 的 missionWinOverlay 記、下面的 reachPlanGroup 用）
function reachClearedMaps() { const c = (reach.events['*'] || {}).cleared; return Array.isArray(c) ? c : []; }

// ---- 進入地圖時（js/game.js 的 begin 呼叫）：進戰鬥地圖＝出勤開始；出勤完回到基地＝排訊息 ----
function reachOnMap() {
  greetMapT = 0;   // 剛進地圖幾秒內不會有人跑來打招呼（算遊戲時間，暫停時不算）
  if (!reachLive() || (typeof MAP_STORY !== 'undefined' && MAP_STORY)) return;
  if (!MAP_SAFE) {
    if (!reach.out) {   // 出勤開始：這次一起出去的隊員
      reach.out = true;
      reachNote((G.towers || []).filter(t => t.kind === 'tower').map(t => t.type), 'sortie');
    }
    saveReach(); return;
  }
  if (!reach.out) return;
  reach.out = false;
  reachPlanMessages();
  reachPlanGroup();
  reach.events = {};   // 用掉了：下次出勤重新記
  saveReach();
}
// 私訊某個情境的下一則（data/rine.js 的 [{ favor, texts }]，2026-12-18 起照順序、不重複）：
// 好感度到了的段落，從好感度低的段落到高的、每段由上往下，挑第一則還沒傳過的；傳過的不會再傳（記在 reach.seen），全部傳完就回傳 null
// 記的是訊息內容（不是第幾則）：編輯器裡換順序、插新的都不影響；改了字就算新的一則
const rineHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const rineDmKey = (room, kind, text) => room + ':' + kind + ':' + rineHash(JSON.stringify(text));
function rineNextDm(room, kind, who) {
  const pts = favorPoints[who] || 0;
  const tiers = ((room.lines || {})[kind] || []).filter(t => (t.favor || 0) <= pts).sort((a, b) => (a.favor || 0) - (b.favor || 0));
  for (const t of tiers) for (const text of t.texts || []) {
    const key = rineDmKey(room.id, kind, text);
    if (!reach.seen.includes(key)) return { text, key };
  }
  return null;
}
// 決定誰要傳什麼，排進 reach.pending（照時間陸續收到）
function reachPlanMessages() {
  const cfg = reachCfg('msg'), all = reach.events['*'] || {}, picks = [];
  for (const room of RINE_ROOMS) {
    const id = room.who;
    if (room.type !== 'dm' || !reachMember(id) || (favorPoints[id] || 0) < (cfg.minFavor ?? 10) || isHospitalized(id)) continue;
    const ev = { ...all, ...(reach.events[id] || {}) };
    let pick = null;
    for (const kind of REACH_EVENTS) {   // 剛發生的事：照優先順序，還有沒傳過的訊息、又抽中的那件
      if (!ev[kind]) continue;
      const next = rineNextDm(room, kind, id);
      if (next && Math.random() < (cfg.event ?? 0.8)) { pick = { room: room.id, id, ...next, item: typeof ev[kind] === 'string' ? ev[kind] : '', event: true }; break; }
    }
    if (!pick) {   // 沒事：好感度越高越常傳日常訊息
      const next = rineNextDm(room, 'daily', id);
      if (next && Math.random() < (cfg.daily ?? 0.5) * Math.min(1, (favorPoints[id] || 0) / 100)) pick = { room: room.id, id, ...next, item: '' };
    }
    if (pick) picks.push(pick);
  }
  picks.sort((a, b) => (b.event ? 1 : 0) - (a.event ? 1 : 0) || Math.random() - .5);   // 有事的優先
  const [lo, hi] = Array.isArray(cfg.delay) ? cfg.delay : [4, 40];
  const times = picks.slice(0, cfg.max ?? 2).map(() => lo + Math.random() * Math.max(0, hi - lo)).sort((a, b) => a - b);
  picks.slice(0, cfg.max ?? 2).forEach((p, i) => {
    reach.seen.push(p.key);   // 傳過了：這則以後不會再傳
    reach.pending.push({ room: p.room, id: p.id, text: [].concat(p.text).map(t => String(t).replaceAll('{item}', p.item || '')), due: Date.now() + times[i] * 1000, first: true });
  });
}
// 2F應變中心的電腦連續開機太久（data/rine.js 情境 pcLong 的 minutes 分鐘；js/pc-desktop.js 每秒檢查）：
// 私訊：有寫這段訊息的人裡面，好感度最高的傳一則；群組：每個群組有「電腦開了…分鐘」的段落就傳第一段，一句一句傳（不看機率）
// 整個存檔只傳一次（reach.pcLong）。私訊、群組都沒寫就先不算傳過
function reachPcLong() {
  if (reach.pcLong || !reachLive()) return;
  let sent = false;
  for (const room of RINE_ROOMS) {
    if (room.type !== 'group') continue;
    const pool = (room.chats || []).filter(c => c && c.when === 'pcLong' && (c.lines || []).some(l => l && l[0] && String(l[1] || '').trim()));
    if (!pool.length) continue;
    const chat = pool[0], [g0, g1] = Array.isArray(room.gap) ? room.gap : [2, 6];   // 照編輯器順序，第一段
    let t = Date.now() + 1000, first = true;
    for (const [who, text] of chat.lines) {
      if (!who || !String(text || '').trim()) continue;
      reach.pending.push({ room: room.id, id: who, text: [String(text)], due: t, first });   // 一句一句陸續收到（reachDeliverTick；開著電腦時也會收到）
      first = false; t += (g0 + Math.random() * Math.max(0, g1 - g0)) * 1000;
    }
    sent = true;
  }
  let best = null;
  for (const room of RINE_ROOMS) {
    const id = room.who;
    if (room.type !== 'dm' || !reachMember(id) || isHospitalized(id)) continue;
    const next = rineNextDm(room, 'pcLong', id);
    if (next && (!best || (favorPoints[id] || 0) > (favorPoints[best.id] || 0))) best = { room: room.id, id, ...next };
  }
  if (best) { reach.seen.push(best.key); reachReceive(best.room, best.id, best.text); sent = true; }   // 私訊馬上收到
  if (sent) { reach.pcLong = true; saveReach(); }
}
// 時間到的訊息送進聊天室（每秒檢查一次；劇情播放、對話中先不跳，等結束再收）
function reachDeliverTick() {
  if (!reach.pending.length || (typeof StoryScene !== 'undefined' && StoryScene.active()) || (typeof G !== 'undefined' && G && G.phase !== 'playing')) return;
  const now = Date.now(), due = reach.pending.filter(m => m.due <= now);
  if (!due.length) return;
  reach.pending = reach.pending.filter(m => m.due > now);
  for (const m of due) reachReceive(m.room, m.id, m.text, m.first !== false);
}
// 收到一則：text＝[對話框, 對話框…]（一個字串＝一個對話框；2026-12-18 以前的存檔是用全形「｜」隔開的一串，一樣拆開）
// room＝聊天室 id、who＝誰傳；sound＝播收到訊息的音效（群組一段只在第一句播）
function reachReceive(room, who, text, sound = true) {
  const parts = (Array.isArray(text) ? text : String(text || '').split('｜')).map(s => String(s ?? '').trim()).filter(Boolean); if (!parts.length) return;
  const chat = reach.chats[room] = reach.chats[room] || [], keep = rineRoomInfo(room).type === 'group' ? REACH_KEEP * 2 : REACH_KEEP;
  const at = Date.now(), seen = msgViewing(room);   // T-Pad 正開著這個聊天室：直接算讀過
  parts.forEach((t, i) => chat.push({ who, text: t, at: at + i, read: seen }));
  if (chat.length > keep) chat.splice(0, chat.length - keep);
  saveReach();
  msgLiveRefresh();
  if (!seen) rinePopup(room, who, parts[0]);   // 從右下角 T-Pad 按鈕彈出預覽（js/tpad-messages.js）
  if (sound) sfx('lineMsg');
  reachRefreshBadges();
}
// 未讀幾則（id 沒給＝全部）
function reachUnread(id) {
  const list = id ? [reach.chats[id] || []] : Object.values(reach.chats);
  return list.reduce((n, chat) => n + chat.filter(m => !m.read).length, 0);
}
function reachMarkRead(id) { for (const m of reach.chats[id] || []) m.read = true; saveReach(); reachRefreshBadges(); }
// 畫面右下 T-Pad 按鈕上的紅點、T-Pad 主畫面「訊息」圖示上的數字
function reachRefreshBadges() {
  const n = reachUnread(), btn = document.getElementById('hudTpadButton');
  if (btn) { btn.classList.toggle('has-unread', n > 0); btn.dataset.unread = n > 99 ? '99+' : String(n); }
  const ico = document.querySelector('#tpad [data-app="messages"]');   // T-Pad 主畫面「訊息」圖示上的數字（T-Pad 開著時直接改，不用整頁重畫）
  if (ico) { let b = ico.querySelector('.tpad-badge'); if (!n) b?.remove(); else { if (!b) { b = document.createElement('i'); b.className = 'tpad-badge'; ico.appendChild(b); } b.textContent = n > 99 ? '99+' : String(n); } }
}
setInterval(reachDeliverTick, 1000);

// ---- 群組聊天（data/rine.js 裡 type "group" 的聊天室，📱 RINE編輯器）----
// 出勤回到基地時，所有群組加起來**只會來一段**（2026-12-19 改；私訊不受影響，照舊各自傳）：
// 每個群組先各自用自己的 chance 抽「這次想不想聊」，抽中又還有沒看過的段落的群組才算候選，候選裡挑一個群組播一段。
// 每個群組挑哪段：照 📱 RINE編輯器裡段落的順序，挑第一段還沒看過的；看過的不會再出現（全部播完就不再傳）。
// 先後：這趟溫特倒下了＝「溫特倒下後」的段落 → 這趟成功控制地圖＝專門講那張地圖的「成功控制地圖後」→ 每張地圖都可以的「成功控制地圖後」→「平常」的。
// 前面那類都看過了（或這趟沒發生），就往下一類找。好幾個群組都抽中時，講這趟發生的事（前三類）的群組優先，一樣的就隨機挑。
// 上一段群組聊天還沒傳完（還排在 reach.pending 裡）就這次先不排，免得疊在一起。一句一句隔幾秒傳進群組
function reachPlanGroup() {
  const isGroup = id => rineRoomInfo(id).type === 'group';
  if (reach.pending.some(m => isGroup(m.room))) return;   // 上一段還沒傳完
  const happened = reach.events['*'] || {};
  const maps = happened.cleared ? reachClearedMaps() : [];   // cleared＝js/missions.js 的 missionWinOverlay 記下來的
  const picks = [];
  for (const room of RINE_ROOMS) {
    if (room.type !== 'group') continue;
    const all = (room.chats || []).filter(c => c && (c.lines || []).some(l => l && l[0] && String(l[1] || '').trim()));
    if (!all.length || Math.random() >= (room.chance ?? 0.5)) continue;
    const key = c => room.id + ':' + c.id;
    const order = [   // 照這個先後找；每一類裡面照編輯器的段落順序
      ...(happened.winterDown ? all.filter(c => c.when === 'winterDown') : []),
      ...all.filter(c => c.when === 'cleared' && c.map && maps.includes(c.map)),
      ...(happened.cleared ? all.filter(c => c.when === 'cleared' && !c.map) : []),
      ...all.filter(c => (c.when || 'any') === 'any'),
    ];
    const chat = order.find(c => !reach.seen.includes(key(c)));
    if (!chat) continue;   // 能播的都播過了：不重複
    picks.push({ room, chat, key: key(chat), event: (chat.when || 'any') !== 'any' });
  }
  if (!picks.length) return;
  const best = picks.some(p => p.event) ? picks.filter(p => p.event) : picks;   // 講這趟發生的事的優先
  const { room, chat, key } = best[Math.floor(Math.random() * best.length)];
  reach.seen.push(key);
  const [lo, hi] = Array.isArray(room.delay) ? room.delay : [10, 50], [g0, g1] = Array.isArray(room.gap) ? room.gap : [2, 6];
  let t = Date.now() + (lo + Math.random() * Math.max(0, hi - lo)) * 1000, first = true;
  for (const [who, text] of chat.lines) {
    if (!who || !String(text || '').trim()) continue;
    reach.pending.push({ room: room.id, id: who, text: [String(text)], due: t, first });
    first = false; t += (g0 + Math.random() * Math.max(0, g1 - g0)) * 1000;
  }
}

// ============================================================
//  跑來打招呼
// ============================================================
const REACH_GREET = { reach: 1.4, comeMax: 25, say: 4 };   // reach＝走到離溫特幾格算到了；comeMax＝走幾秒還沒到就放棄；say＝頭上那句留幾秒
const greetActors = () => [...((G && G.towers) || []), ...((G && G.npcs) || [])];
const greetBusy = a => !a || a.hp <= 0 || a.berserk || a.meal || mealGuest(a) || a.inviteLeave || a.inviteLinger > 0 || (G.npcChat && G.npcChat.actors.includes(a)) || (a.kind === 'tower' && isHospitalized(a.type));
// 每隔 every 秒抽一次（js/game.js 的主迴圈每幀呼叫 updateReachGreet）
let greetClock = 0, greetMapT = 0;   // greetMapT＝進這張地圖幾秒了
function updateReachGreet(dt) {
  const cfg = reachCfg('greet');
  greetMapT += dt;
  if ((greetClock += dt) < (cfg.every ?? 8)) return;
  greetClock = 0;
  if (!G || !G.running || !MAP_SAFE || (typeof MAP_STORY !== 'undefined' && MAP_STORY) || partyOn() || !reachLive()) return;
  if (dialogueState || mapTransitioning || greetMapT < 8) return;
  if (greetActors().some(a => a.greet)) return;   // 一次只有一個人來
  if (Date.now() - (reach.greetLast || 0) < (cfg.gap ?? 120) * 1000) return;
  if (Math.random() >= (cfg.chance ?? 0.15)) return;
  const p = G.player, now = Date.now();
  const list = greetActors().filter(a => {
    const id = giftableId(a);
    return reachMember(id, 'greet') && !greetBusy(a) && (favorPoints[id] || 0) >= (cfg.minFavor ?? 35)
      && now - (reach.greetAt[id] || 0) >= (cfg.cooldown ?? 20) * 60000 && Math.hypot(a.x - p.x, a.y - p.y) < CELL * 14;
  });
  if (!list.length) return;
  // 好感度越高越容易是他
  let roll = Math.random() * list.reduce((s, a) => s + (favorPoints[giftableId(a)] || 0), 0), who = list[0];
  for (const a of list) { roll -= favorPoints[giftableId(a)] || 0; if (roll <= 0) { who = a; break; } }
  startGreet(who);
}
function startGreet(a) {
  const id = giftableId(a);
  if (a.sitting) npcStandUp(a);
  a.greet = { stage: 'come', t: 0 }; a.target = null; a.navPath = null; a.seatGoal = null; a.waitT = 0;
  if (a.kind === 'tower') a.mode = 'free';
  reach.greetAt[id] = Date.now(); reach.greetLast = Date.now(); saveReach();
}
// 每幀（js/sentry.js 的 updateSentry、updateWanderer 問這裡）：回傳 true＝這幀由這裡控制
function greetStep(a, dt) {
  const g = a.greet; if (!g) return false;
  const p = G.player;
  if (!MAP_SAFE || !p) { a.greet = null; return false; }
  if (dialogueState && dialogueState.actor === a) return true;   // 正在跟溫特說話：站好
  if (g.stage === 'done') { a.greet = null; return false; }
  updateNpcTalk(a, dt);
  g.t += dt;
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  if (g.stage === 'come') {
    if (d <= CELL * REACH_GREET.reach) {   // 到了：面向溫特、打招呼
      g.stage = 'wait'; g.t = 0; a.navPath = null; a.target = null; a.moving = false;
      const dx = p.x - a.x, dy = p.y - a.y; a.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
      const line = pickDialogueLine(giftableId(a), 'greet'); if (line) a.say = { text: line, life: REACH_GREET.say };
      return true;
    }
    if (g.t > REACH_GREET.comeMax || (a.navFailed && g.t > 2)) { endGreet(a); return false; }   // 走不到：算了
    const spot = { x: p.x + (a.x < p.x ? -1 : 1) * CELL * .9, y: p.y };   // 站在溫特左邊或右邊（從哪邊來就停哪邊）
    inviteFollow(a, personnelStepAllowed(p.x, p.y, spot.x, spot.y, true) ? spot : p, a.kind === 'tower' ? TYPES[a.type].walkSpeed || 80 : MEAL_INVITE.npcSpeed, dt);
    return true;
  }
  // wait：等溫特來找他說話；溫特走開太遠、或等太久就走掉
  if (g.t > (reachCfg('greet').wait ?? 15) || d > CELL * 6) { endGreet(a); return false; }
  return true;
}
function endGreet(a) { a.greet = null; a.target = null; a.navPath = null; a.waitT = 0; }
// 在等溫特來說話（對話框打開時給禮物；js/dialogue.js 的 canTalk、openDialogue 問這裡）
const greetReady = a => !!(a && a.greet && a.greet.stage === 'wait' && MAP_SAFE);
// 溫特旁邊（2 格內）有在等他的人：按空白鍵優先找他說話（js/interact.js 的 talkableNearPlayer）
const greeterNearPlayer = () => G && G.player ? greetActors().find(a => greetReady(a) && Math.hypot(a.x - G.player.x, a.y - G.player.y) < CELL * 2) || null : null;
// 打開對話框時（js/dialogue.js 的 openDialogue 呼叫）：他先說一句、再把小禮物交給溫特，到這裡就結束。
// 不接平常的對話：平常的台詞是隨機抽的，收完禮物接一句「怎麼了？」很奇怪（2026-12-18）；想再聊天就再找他說話一次
function onDialogueOpenedGreet(a) {
  if (!greetReady(a) || !dialogueState) return;
  const id = giftableId(a), gift = greetGiveGift(id);
  a.greet.stage = 'done';
  const said = pickDialogueLine(id, 'greetGift');
  // 送的不是吃的（異質碎片）：台詞裡的「要吃喔」改成「要好好用喔」
  const line = said && (gift.food ? said : said.replaceAll('要吃喔', '要好好用喔')).replaceAll('{item}', gift.name);
  dialogueState.lines = [...(line ? [line] : []), { speaker: '系統', text: reachName(id) + '給了你' + gift.name + '！' }];
  dialogueState.index = 0; renderDialogueLine();
}
// 小禮物：giftChance 的機率給一樣零食飲料（多半是他自己喜歡的），其他時候（或背包滿了）給異質碎片
function greetGiveGift(id) {
  const cfg = reachCfg('greet');
  if (Math.random() < (cfg.giftChance ?? 0.6)) {
    const prefs = GIFT_PREFS[id] || {}, all = giftItemList().map(i => i.id);
    const fav = [...(prefs.love || []), ...(prefs.like || [])].filter(x => all.includes(x));
    const list = fav.length && Math.random() < .7 ? fav : all;
    const item = list.length && itemById(list[Math.floor(Math.random() * list.length)]);
    if (item && supplyGain(item.id, 1, true)) { SFX.play('favorUp', .6, 'greet-gift'); return { name: '「' + item.name + '」', food: true }; }
  }
  const n = cfg.crystals ?? 10;
  earnCrystals(n); showPickupToast(n);
  return { name: ' ' + n + ' 個異質碎片' };
}
// 在等溫特的人頭上：小小的禮物泡泡（js/render.js 呼叫）；放在頭的右上方，他頭上有「今日想吃」泡泡時再往右挪
function drawGreetMarks(ctx) {
  if (!MAP_SAFE || !G) return;
  const now = performance.now() / 1000;
  for (const a of greetActors()) {
    if (!greetReady(a)) continue;
    const id = giftableId(a), x = a.x + (giftRequests[id] && !giftLimitReached(id) ? 60 : 30), y = a.y - 44 + Math.sin(now * 3 + a.x * .01) * 2.5, w = 28, h = 26;
    ctx.save();
    ctx.fillStyle = 'rgba(255,247,252,.96)'; ctx.strokeStyle = 'rgba(214,90,150,.9)'; ctx.lineWidth = 1.5;
    roundRect(x - w / 2, y - h, w, h, 8); ctx.fill(); ctx.stroke();
    for (const [ox, oy, r] of [[-12, 4, 3], [-17, 9, 2]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }   // 往左下的小圓點，指向他
    // 小禮物盒（用方塊畫，不靠表情符號字型）：粉紅盒子、黃色緞帶和蝴蝶結；整個 14×15，放在泡泡正中間
    const bx = Math.round(x - 6), by = Math.round(y - h / 2 - 1.5);   // 盒子左上角（蝴蝶結在上面 6px、盒蓋左右各凸出 1px）
    ctx.fillStyle = '#e8578f'; ctx.fillRect(bx, by, 12, 9);
    ctx.fillStyle = '#f27aa8'; ctx.fillRect(bx - 1, by - 3, 14, 4);
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(bx + 5, by - 3, 2, 12); ctx.fillRect(bx - 1, by - 2, 14, 2);
    ctx.fillRect(bx + 1, by - 6, 3, 3); ctx.fillRect(bx + 8, by - 6, 3, 3);
    ctx.restore();
  }
}
