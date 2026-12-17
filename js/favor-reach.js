// ============================================================
//  隊員主動找溫特（2026-12-17）：好感度高的隊員會自己來找溫特，不是只有溫特去找他們
//  誰會這樣做：data/gifts.js 的 FAVOR_REACH.msg.who（私聊）、FAVOR_REACH.greet.who（打招呼）；次數、機率也在那裡（💗 好感編輯器「📱 隊員主動找溫特」）
//  Y102小組群組聊天：data/tpad-group.js（📱 群組聊天編輯器），出勤回基地時有機率來一段，大家在群組裡聊天
//  台詞在 data/dialogues.js（💬 對話編輯器「📱 訊息招呼」分頁）
//
//  一、T-Pad「訊息」（畫面在 js/tpad-messages.js）
//    ・出勤途中發生的事先記下來（reachNote）：救回倒下的他、疏導讓他恢復、溫特倒下、在基地送過他喜歡的東西、一起出勤
//    ・回到基地（戰鬥地圖 → 基地）時決定誰要傳什麼（reachPlanMessages）：剛發生的事優先，沒事時照好感度抽日常訊息
//    ・回來後幾秒內陸續收到（排在 reach.pending，重新整理也不會掉）；收到時右上角跳通知、T-Pad 圖示上有未讀數字
//    ・一句話用全形「｜」隔開＝連續好幾個對話框
//  二、跑來打招呼
//    ・在基地每隔幾秒抽一次：好感度夠高、有空（沒在吃飯、閒聊、坐著等）的隊員自己走到溫特旁邊，頭上冒一句（台詞 greet）
//    ・到了之後等一下（wait 秒）：這段時間找他說話，他先說一句（greetGift），再給溫特一樣小禮物（零食飲料或異質碎片）
//    ・沒去理他就自己走掉；同一個人隔 cooldown 分鐘才會再來
//  存在瀏覽器 tudrc_reach_v1（js/new-game.js 的進度清單，跟著存檔欄位走、開新遊戲清空）
// ============================================================
const REACH_KEY = 'tudrc_reach_v1';
const REACH_KEEP = 80;   // 每個聊天室最多留幾則（太舊的丟掉）
// 剛發生的事 → 用哪一格台詞；排越前面越優先（一個人一次只傳一件事）
const REACH_EVENTS = [['saved', 'msgSaved'], ['soothed', 'msgSoothed'], ['winterDown', 'msgWinterDown'], ['gift', 'msgGift'], ['sortie', 'msgSortie']];
let reach = { chats: {}, group: [], groupSeen: [], events: {}, pending: [], out: false, greetAt: {}, greetLast: 0 };
try { Object.assign(reach, JSON.parse(localStorage.getItem(REACH_KEY) || '{}') || {}); } catch (_) {}
if (!Array.isArray(reach.group)) reach.group = []; if (!Array.isArray(reach.groupSeen)) reach.groupSeen = [];
const saveReach = () => { if (window.STORY_MODE || window.STORY_PREVIEW) return; try { localStorage.setItem(REACH_KEY, JSON.stringify(reach)); } catch (_) {} };
const reachCfg = k => (typeof FAVOR_REACH !== 'undefined' && FAVOR_REACH[k]) || {};
// 在不在名單上：kind＝'msg'（私聊）或 'greet'（跑來打招呼）
const reachMember = (id, kind = 'msg') => !!id && id !== 'winter' && (reachCfg(kind).who || []).includes(id) && canReceiveGifts(id);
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
// 這個人的日常訊息：照好感度分三階段（跟「平常說話」一樣用 js/favor-bonus.js 的 favorTalkPool 挑）
function reachDailyPool(id) {
  const d = { talk: dialogueLines(id, 'msgDaily') || [], talk2: dialogueLines(id, 'msgDaily2') || [], talk3: dialogueLines(id, 'msgDaily3') || [] };
  return favorTalkPool(d, id);
}
// 決定誰要傳什麼，排進 reach.pending（照時間陸續收到）
function reachPlanMessages() {
  const cfg = reachCfg('msg'), all = reach.events['*'] || {}, picks = [];
  for (const id of (cfg.who || [])) {
    if (!reachMember(id) || (favorPoints[id] || 0) < (cfg.minFavor ?? 10) || isHospitalized(id)) continue;
    const ev = { ...all, ...(reach.events[id] || {}) };
    let pick = null;
    for (const [kind, key] of REACH_EVENTS) {   // 剛發生的事：照優先順序，有寫台詞、又抽中的那件
      if (!ev[kind]) continue;
      const lines = dialogueLines(id, key) || [];
      if (lines.length && Math.random() < (cfg.event ?? 0.8)) { pick = { id, text: lines[Math.floor(Math.random() * lines.length)], item: typeof ev[kind] === 'string' ? ev[kind] : '', event: true }; break; }
    }
    if (!pick) {   // 沒事：好感度越高越常傳日常訊息
      const pool = reachDailyPool(id);
      if (pool.length && Math.random() < (cfg.daily ?? 0.5) * Math.min(1, (favorPoints[id] || 0) / 100)) pick = { id, text: pool[Math.floor(Math.random() * pool.length)], item: '' };
    }
    if (pick) picks.push(pick);
  }
  picks.sort((a, b) => (b.event ? 1 : 0) - (a.event ? 1 : 0) || Math.random() - .5);   // 有事的優先
  const [lo, hi] = Array.isArray(cfg.delay) ? cfg.delay : [4, 40];
  const times = picks.slice(0, cfg.max ?? 2).map(() => lo + Math.random() * Math.max(0, hi - lo)).sort((a, b) => a - b);
  picks.slice(0, cfg.max ?? 2).forEach((p, i) => reach.pending.push({ id: p.id, text: p.text.replaceAll('{item}', p.item || ''), due: Date.now() + times[i] * 1000 }));
}
// 時間到的訊息送進聊天室（每秒檢查一次；劇情播放、對話中先不跳，等結束再收）
function reachDeliverTick() {
  if (!reach.pending.length || (typeof StoryScene !== 'undefined' && StoryScene.active()) || (typeof G !== 'undefined' && G && G.phase !== 'playing')) return;
  const now = Date.now(), due = reach.pending.filter(m => m.due <= now);
  if (!due.length) return;
  reach.pending = reach.pending.filter(m => m.due > now);
  for (const m of due) { if (m.group) reachGroupReceive(m.id, m.text, m.first); else reachReceive(m.id, m.text); }
}
// 收到一則（｜隔開的拆成好幾個對話框）
function reachReceive(id, text, quiet) {
  const parts = String(text || '').split('｜').map(s => s.trim()).filter(Boolean); if (!parts.length) return;
  const chat = reach.chats[id] = reach.chats[id] || [];
  const at = Date.now();
  parts.forEach((t, i) => chat.push({ text: t, at: at + i, read: false }));
  if (chat.length > REACH_KEEP) chat.splice(0, chat.length - REACH_KEEP);
  saveReach();
  msgLiveRefresh();
  if (!quiet) { systemNotice('📱 ' + reachName(id) + '：' + (parts[0].length > 16 ? parts[0].slice(0, 16) + '…' : parts[0])); sfx('lineMsg'); }
  reachRefreshBadges();
}
// 未讀幾則（id 沒給＝全部）
const REACH_GROUP = 'y102';   // 群組聊天室在 T-Pad 裡的代號（js/tpad-messages.js 的 msgSel）
function reachUnread(id) {
  const list = id === REACH_GROUP ? [reach.group] : id ? [reach.chats[id] || []] : [...Object.values(reach.chats), reach.group];
  return list.reduce((n, chat) => n + chat.filter(m => !m.read).length, 0);
}
function reachMarkRead(id) { for (const m of (id === REACH_GROUP ? reach.group : reach.chats[id]) || []) m.read = true; saveReach(); reachRefreshBadges(); }
// 畫面右下 T-Pad 按鈕上的紅點、T-Pad 主畫面「訊息」圖示上的數字
function reachRefreshBadges() {
  const n = reachUnread(), btn = document.getElementById('hudTpadButton');
  if (btn) { btn.classList.toggle('has-unread', n > 0); btn.dataset.unread = n > 99 ? '99+' : String(n); }
  const ico = document.querySelector('#tpad [data-app="messages"]');   // T-Pad 主畫面「訊息」圖示上的數字（T-Pad 開著時直接改，不用整頁重畫）
  if (ico) { let b = ico.querySelector('.tpad-badge'); if (!n) b?.remove(); else { if (!b) { b = document.createElement('i'); b.className = 'tpad-badge'; ico.appendChild(b); } b.textContent = n > 99 ? '99+' : String(n); } }
}
setInterval(reachDeliverTick, 1000);

// ---- Y102小組群組聊天（內容在 data/tpad-group.js，📱 群組聊天編輯器）----
// 出勤回到基地時，有 TPAD_GROUP.chance 的機率挑一段：這趟溫特倒下了就優先挑「溫特倒下後」的，其他時候挑「平常」的；
// 還沒看過的優先，全部看過了再重新輪。一句一句隔幾秒傳進群組，第一句跳通知
function reachPlanGroup() {
  const G0 = typeof TPAD_GROUP !== 'undefined' ? TPAD_GROUP : {}, all = (typeof TPAD_GROUP_CHATS !== 'undefined' ? TPAD_GROUP_CHATS : []).filter(c => c && (c.lines || []).some(l => l && String(l[1] || '').trim()));
  if (!all.length || Math.random() >= (G0.chance ?? 0.5)) return;
  const down = !!(reach.events['*'] || {}).winterDown;
  let pool = down ? all.filter(c => c.when === 'winterDown') : [];
  if (!pool.length) pool = all.filter(c => (c.when || 'any') === 'any');
  if (!pool.length) return;
  let fresh = pool.filter(c => !reach.groupSeen.includes(c.id));
  if (!fresh.length) { reach.groupSeen = reach.groupSeen.filter(id => !pool.some(c => c.id === id)); fresh = pool; }   // 全部看過：重新輪
  const chat = fresh[Math.floor(Math.random() * fresh.length)];
  reach.groupSeen.push(chat.id);
  const [lo, hi] = Array.isArray(G0.delay) ? G0.delay : [10, 50], [g0, g1] = Array.isArray(G0.gap) ? G0.gap : [2, 6];
  let t = Date.now() + (lo + Math.random() * Math.max(0, hi - lo)) * 1000, first = true;
  for (const [who, text] of chat.lines) {
    if (!who || !String(text || '').trim()) continue;
    reach.pending.push({ group: true, id: who, text: String(text), due: t, first });
    first = false; t += (g0 + Math.random() * Math.max(0, g1 - g0)) * 1000;
  }
}
// 群組收到一句（｜隔開的拆成好幾個對話框）；first＝這段的第一句：跳通知、播音效
function reachGroupReceive(who, text, first) {
  const parts = String(text || '').split('｜').map(s => s.trim()).filter(Boolean); if (!parts.length) return;
  const at = Date.now();
  parts.forEach((t, i) => reach.group.push({ who, text: t, at: at + i, read: false }));
  if (reach.group.length > REACH_KEEP * 2) reach.group.splice(0, reach.group.length - REACH_KEEP * 2);
  saveReach();
  if (first) { systemNotice('📱 ' + reachGroupName() + '｜' + reachName(who) + '：' + (parts[0].length > 14 ? parts[0].slice(0, 14) + '…' : parts[0])); sfx('lineMsg'); }
  reachRefreshBadges();
  msgLiveRefresh();   // T-Pad 正開著「訊息」：新的一句直接出現（js/tpad-messages.js）
}
const reachGroupName = () => (typeof TPAD_GROUP !== 'undefined' && TPAD_GROUP.name) || 'Y102小組';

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
// 打開對話框時（js/dialogue.js 的 openDialogue 呼叫）：他先說一句、再把小禮物交給溫特，接著才是平常的對話
function onDialogueOpenedGreet(a) {
  if (!greetReady(a) || !dialogueState) return;
  const id = giftableId(a), gift = greetGiveGift(id);
  a.greet.stage = 'done';
  const said = pickDialogueLine(id, 'greetGift');
  const rest = dialogueState.lines.filter(l => l !== '……');   // 沒有台詞時墊的「……」不要
  dialogueState.lines = [...(said ? [said.replaceAll('{item}', gift.name)] : []), { speaker: '系統', text: reachName(id) + '給了你' + gift.name + '！' }, ...rest];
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
    if (item && supplyGain(item.id, 1, true)) { SFX.play('favorUp', .6, 'greet-gift'); return { name: '「' + item.name + '」' }; }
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
    // 小禮物盒（用方塊畫，不靠表情符號字型）：粉紅盒子、黃色緞帶和蝴蝶結
    const bx = Math.round(x - 7), by = Math.round(y - h / 2 - 4);
    ctx.fillStyle = '#e8578f'; ctx.fillRect(bx, by, 14, 11);
    ctx.fillStyle = '#f27aa8'; ctx.fillRect(bx - 1, by - 3, 16, 4);
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(bx + 6, by - 3, 3, 14); ctx.fillRect(bx - 1, by - 2, 16, 2);
    ctx.fillRect(bx + 2, by - 7, 4, 4); ctx.fillRect(bx + 9, by - 7, 4, 4);
    ctx.restore();
  }
}
