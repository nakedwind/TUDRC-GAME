// ============================================================
//  支線任務：應變中心派發的指令（清單在 data/quests.js，「🏅 獎勵編輯器」的「📋 應變中心支線」改）
//  ・派發：回到應變中心時，有空的欄位（最多 SIDE_QUEST_RULES.maxActive 個）通訊員頭上會有「！」、走過來找溫特；
//    跟他說話時，獎金說完，最後一句問要不要聽（主線、支線各一顆按鈕＋「等一下再說」，js/missions.js 的 briefAskLine），
//    選了「聽取支線指令」才報告支線（平常的台詞不會混進支線）。只剩支線時頭上是綠色「📋」，有主線時是黃色「！」。
//    接到新指令後，畫面右邊跳出資訊卡（js/task-card.js），點卡片直接打開作戰桌的「支線」分頁。
//    照清單順序派；after 那一區控制了才派；退回的指令排到最後，其他都派過了才會再派。
//  ・進度：出擊時自動算（questEvent）。
//  ・完成：回到應變中心，一樣選「聽取支線回報」：通訊員先報告完成、直接發獎勵，再派新指令（questReportLines）。
//  ・作戰桌的「支線」分頁、T-Pad 只能看，進行中的可以「退回指令」。
//  ・回憶任務：拿到某人的第一片回憶碎片後出現「○○的回憶」，顯示碎片進度；集滿拼成鑰匙後提示前往記憶之門。
//  ・進度存在瀏覽器（localStorage）。
// ============================================================
const QUEST_STORE = 'tudrc_quests_v1';
// active：指令 id → 目前進度；done：完成回報過的；returned：退回過、還沒重新派的；cooling：這次回基地才退回的（出擊一次之後才會再派）；memSeen：出現過的回憶任務（碎片 id）
const questState = { active: {}, done: [], returned: [], cooling: [], memSeen: [] };
try {
  const saved = JSON.parse(localStorage.getItem(QUEST_STORE) || '{}');
  if (saved.active && typeof saved.active === 'object') for (const [id, n] of Object.entries(saved.active)) if (Number.isFinite(n)) questState.active[id] = n;
  for (const k of ['done', 'returned', 'cooling', 'memSeen']) if (Array.isArray(saved[k])) questState[k] = saved[k].filter(x => typeof x === 'string');
} catch (_) {}
function saveQuests() { try { localStorage.setItem(QUEST_STORE, JSON.stringify(questState)); } catch (_) {} }

const questList = () => typeof SIDE_QUESTS !== 'undefined' ? SIDE_QUESTS : [];
const questMax = () => Math.max(1, Number(typeof SIDE_QUEST_RULES !== 'undefined' && SIDE_QUEST_RULES.maxActive) || 3);
const questById = id => questList().find(q => q.id === id) || null;
const charName = id => (CHARACTERS[id] && CHARACTERS[id].name) || id;
const charFace = id => CHARACTERS[id] && CHARACTERS[id].sprite ? memberPortraitPath({ sprite: CHARACTERS[id].sprite }) : '';
// 派發單位的圖示和顏色（data/quests.js 的 SIDE_QUEST_ISSUERS；沒列到的單位用📋）
const questIssuer = q => { const all = typeof SIDE_QUEST_ISSUERS !== 'undefined' ? SIDE_QUEST_ISSUERS : {}; return all[q && q.from] || all['應變中心'] || { icon: '📋', color: '#8fd3ff' }; };
// q 可以是空的（回憶任務查不到是誰的、沒有頭像時用這個），空的就當成應變中心
const questIconHtml = (q, big = false) => { const s = questIssuer(q); return '<span class="side-face-empty side-face-icon' + (big ? ' big' : '') + '" style="--issuer:' + s.color + '" title="' + ((q && q.from) || '應變中心') + '">' + s.icon + '</span>'; };
// 繳交物品的指令：帶在身上的數量就是進度（回報時才扣掉）
const questHeld = q => Math.max(0, (typeof supplyInventory !== 'undefined' && supplyInventory.get(q.goal.item)) || 0);
// 目前進度（0～目標數量）
function questProgress(q) {
  if (questState.done.includes(q.id)) return q.goal.count;
  if (!(q.id in questState.active)) return 0;
  return Math.min(q.goal.count, q.goal.type === 'deliver' ? questHeld(q) : questState.active[q.id]);
}
// 指令的狀態：waiting 還沒派、active 進行中、ready 完成待回報、done 已回報
function questStatus(q) {
  if (questState.done.includes(q.id)) return 'done';
  if (!(q.id in questState.active)) return 'waiting';
  return questProgress(q) >= q.goal.count ? 'ready' : 'active';
}
const activeCount = () => Object.keys(questState.active).filter(id => questById(id)).length;   // 清單裡已經刪掉的舊指令不佔欄位
const readyCount = () => questList().filter(q => questStatus(q) === 'ready').length;
// 這個指令開放派發了沒：after 那一區（data/missions.js 的區域 id）控制了；測試模式全部開放
const questUnlocked = q => !q.after || !!window.TEST_MODE || (typeof missionById === 'function' && typeof missionCleared === 'function' && missionById(q.after) ? missionCleared(missionById(q.after)) : true);
// 接下來要派的指令（照清單順序；退回過的排最後）
function questsToDispatch() {
  const room = questMax() - activeCount(); if (room <= 0) return [];
  const can = questList().filter(q => questStatus(q) === 'waiting' && questUnlocked(q) && !questState.cooling.includes(q.id));
  return [...can.filter(q => !questState.returned.includes(q.id)), ...can.filter(q => questState.returned.includes(q.id))].slice(0, room);
}

// ---- 回憶任務：碎片 → 角色（碎片對到鑰匙，再用 data/gifts.js 的 KEY_GIVERS 反過來查；精神的碎片是溫特自己）----
function memoryOwner(shard) {
  const mk = MEMORY_KEYS.find(m => m.shard === shard);
  const hit = Object.entries(typeof KEY_GIVERS !== 'undefined' ? KEY_GIVERS : {}).find(([, k]) => mk && k === mk.key);
  return hit ? hit[0] : shard === 'spirit-shard' ? 'winter' : null;
}
function memoryQuests() {
  for (const mk of MEMORY_KEYS) {   // 第一次拿到碎片（或已經有鑰匙）就記住，之後一直顯示
    if (!questState.memSeen.includes(mk.shard) && ((supplyInventory.get(mk.shard) || 0) > 0 || (supplyInventory.get(mk.key) || 0) > 0)) { questState.memSeen.push(mk.shard); saveQuests(); }
  }
  return MEMORY_KEYS.filter(mk => questState.memSeen.includes(mk.shard)).map(mk => {
    const owner = memoryOwner(mk.shard), hasKey = (supplyInventory.get(mk.key) || 0) > 0;
    // 查不到是誰的回憶（data/gifts.js 的 KEY_GIVERS 還沒寫）：標題改用碎片名稱，例如「熾熱的回憶」，不會顯示成「null的回憶」
    const title = owner ? charName(owner) + '的回憶' : (itemById(mk.shard)?.name || '').replace(/的碎片$/, '') + '的回憶';
    return { id: 'mem:' + mk.shard, mk, owner, hasKey, have: hasKey ? mk.need : Math.min(mk.need, supplyInventory.get(mk.shard) || 0), name: title };
  });
}

// ---- 進度（遊戲裡發生事情時呼叫）----
// type：kill（data.monster）、openCap、breakOre、breakCore、win
// 打贏時（win）一起判斷：winWith 帶某人、winWithout 不帶某人、winAt 在某一區、noDown 整場沒有隊員倒下
// （繳交物品 deliver 不在這裡算：身上帶的數量就是進度）
function questWinHit(g) {
  const team = typeof getTeam === 'function' ? getTeam() : [];
  if (g.type === 'winWith') return !g.member || team.includes(g.member);
  if (g.type === 'winWithout') return !g.member || !team.includes(g.member);
  if (g.type === 'winAt') { const m = typeof missionOfMap === 'function' && typeof MAP !== 'undefined' && MAP ? missionOfMap(MAP.id) : null; return !g.mission || (!!m && m.id === g.mission); }
  if (g.type === 'noDown') return !(typeof G !== 'undefined' && G && G.battle && G.battle.downed);
  return false;
}
function questEvent(type, data = {}) {
  if (typeof MAP_SAFE !== 'undefined' && MAP_SAFE) return;
  let changed = false;
  for (const q of questList()) {
    if (questStatus(q) !== 'active') continue;
    const g = q.goal;
    if (g.type === 'deliver') continue;
    const hit = type === 'kill' ? g.type === 'kill' && (!g.monster || g.monster === data.monster)
      : type === 'win' ? questWinHit(g)
      : g.type === type;
    if (!hit) continue;
    questState.active[q.id] = Math.min(g.count, questState.active[q.id] + 1);
    changed = true;
    if (questState.active[q.id] >= g.count) {
      systemNotice('✔ 支線完成：「' + q.name + '」——回應變中心向' + questBrieferName() + '回報');
      if (typeof SFX !== 'undefined') SFX.play('achievement', .7, 'quest-done');
    } else systemNotice('支線「' + q.name + '」' + questState.active[q.id] + ' / ' + g.count);
  }
  if (changed) saveQuests();
}
const questBrieferName = () => typeof brieferName === 'function' ? brieferName() : '通訊員';

// 進戰鬥地圖時（js/game.js 的 begin 呼叫 markMissionMapReached）：剛退回的指令可以重新派了
if (typeof markMissionMapReached === 'function') {
  const questMapReached = markMissionMapReached;
  markMissionMapReached = function (mapId) {
    if (!MAP_SAFE && questState.cooling.length) { questState.cooling = []; saveQuests(); }
    return questMapReached.apply(this, arguments);
  };
}

// ---- 回到應變中心：通訊員報告（js/missions.js 呼叫）----
// 有東西要報告：完成待回報的、或有空欄位而且有指令可以派。基地裡才報告（劇情地圖不算）
const questReportReady = () => typeof MAP_SAFE !== 'undefined' && MAP_SAFE && !(typeof MAP_STORY !== 'undefined' && MAP_STORY)
  && (readyCount() > 0 || questsToDispatch().length > 0);
// 台詞裡的代換：{call}＝稱呼溫特（艾德林叫他「隊長，」；溫特自己報告時是「艾德林，」）、{name}＝任務名稱、{count}＝目標數量
function questFill(q, s) {
  const call = typeof brieferId === 'function' && brieferId() === 'winter' ? '艾德林，' : '隊長，';
  return String(s).replace(/\{call\}/g, call).replace(/\{name\}/g, q.name).replace(/\{count\}/g, q.goal.count);
}
const questLinesOf = (q, key, fallback) => {
  const lines = (Array.isArray(q[key]) ? q[key] : []).filter(s => typeof s === 'string' && s.trim());
  return (lines.length ? lines : [fallback]).map(s => questFill(q, s));
};
const questRewardText = q => {
  const r = q.reward || {};
  return [r.money > 0 ? '經費 $' + r.money.toLocaleString() : '', r.crystals > 0 ? '異質碎片 ×' + r.crystals : '',
    ...Object.entries(r.items || {}).map(([id, n]) => { const it = itemById(id); return it && n > 0 ? it.name + ' ×' + n : ''; })].filter(Boolean).join('、');
};
// 發獎勵：經費存進錢包、碎片、物品（拿不下的會跳提示）；回傳拿到了什麼
function payQuestReward(q) {
  const r = q.reward || {}, got = [], card = { title: '支線「' + q.name + '」完成', money: 0, crystals: 0, items: {} };   // card：右上角獎勵卡要列的（實際拿到的數量）
  const money = Math.max(0, Math.floor(Number(r.money) || 0)), crystals = Math.max(0, Math.floor(Number(r.crystals) || 0));
  if (money > 0 && typeof G !== 'undefined' && G) { G.money = (G.money || 0) + money; if (typeof walletSet === 'function') walletSet(G.money); got.push('經費 +$' + money.toLocaleString()); card.money = money; }
  if (crystals > 0) { earnCrystals(crystals); got.push('異質碎片 ×' + crystals); card.crystals = crystals; }
  for (const [id, n] of Object.entries(r.items || {})) {
    const it = itemById(id); if (!it || !(n > 0)) continue;
    const g = supplyGain(id, n); if (g) { got.push(it.name + ' ×' + g); card.items[id] = g; }
  }
  if (typeof rewardCardQueue === 'function') rewardCardQueue(card);   // 對話框關掉時跳「獲得獎勵」卡（js/task-card.js）
  if (r.items && typeof checkMemoryKeys === 'function') setTimeout(checkMemoryKeys, 600);   // 獎勵裡有回憶碎片時，換成鑰匙
  return got;
}
// 通訊員開口報告：先報告完成的（馬上發獎勵），再派新的指令；回傳要說的台詞
function questReportLines() {
  const lines = [], got = [];
  for (const q of questList().filter(q => questStatus(q) === 'ready')) {
    if (q.goal.type === 'deliver') supplyInventory.set(q.goal.item, questHeld(q) - q.goal.count);   // 繳交：從背包扣掉
    delete questState.active[q.id]; questState.done.push(q.id);
    got.push(...payQuestReward(q));
    const reward = questRewardText(q);
    lines.push(...questLinesOf(q, 'done', '{call}支線「{name}」完成了，應變中心撥下獎勵' + (reward ? '：' + reward : '') + '。'));
  }
  const fresh = questsToDispatch();
  for (const q of fresh) {
    questState.active[q.id] = 0;
    questState.returned = questState.returned.filter(id => id !== q.id);
    lines.push(...questLinesOf(q, 'brief', '{call}應變中心派了新的支線：「{name}」——' + (q.goal.text || '目標') + ' {count}。'));
  }
  saveQuests();
  if (got.length) {
    if (typeof SFX !== 'undefined') SFX.play('crystalGet', .7, 'quest-claim');
    if (typeof rewardCardQueue !== 'function') systemNotice('📋 支線獎勵：' + got.join('、'));   // 有獎勵卡就不另外跳系統訊息
    if (typeof updateHUD === 'function') updateHUD();
  }
  return lines;
}

// ---- 對話裡問要不要聽支線（js/missions.js 的 briefAskLine 把主線、支線的選擇合在一句裡問）----
// 問句裡講支線的那一段（also＝前面已經講了主線，改用「也」接著說）、按鈕上的字
const questAskText = (also = false) => { const n = readyCount(), fresh = questsToDispatch().length;
  if (also) return n && fresh ? '支線指令也有結果了，還有新的支線指令' : n ? '支線指令也有結果了' : '也派了新的支線指令';
  return n && fresh ? '支線指令有結果了，應變中心也派了新的指令' : n ? '支線指令有結果了' : '應變中心派了新的支線指令'; };
const questChoiceLabel = () => readyCount() ? '聽取支線回報' : '聽取支線指令';
// 選了「聽取支線」：先報告完成、發獎勵，再派新指令；新接的指令記下來，對話框關掉時跳資訊卡（js/task-card.js）
function questListenLines() {
  const before = new Set(Object.keys(questState.active));
  const lines = questReportLines();
  const fresh = Object.keys(questState.active).filter(id => !before.has(id)).map(questById).filter(Boolean);
  if (typeof taskCardQueue === 'function') fresh.forEach(q => taskCardQueue({ kind: 'side', id: q.id, name: q.name, goal: (q.goal.text || '目標') + ' 0 / ' + q.goal.count }));
  return lines;
}

// ---- 退回指令：作戰桌、T-Pad 都看得到，只有作戰桌能按 ----
const questNotice = (msg, err = false, stack = false) => (typeof missionBoardOpen !== 'undefined' && missionBoardOpen && typeof showBoardToast === 'function') ? showBoardToast(msg, err, stack) : systemNotice(msg, err);
function returnQuest(q) {
  if (questStatus(q) !== 'active') return;
  delete questState.active[q.id];
  if (!questState.returned.includes(q.id)) questState.returned.push(q.id);
  if (!questState.cooling.includes(q.id)) questState.cooling.push(q.id);   // 出擊一次之後才會再派（不然馬上又派回來）
  saveQuests(); sfx('switch');
  questNotice('退回指令：「' + q.name + '」——出擊回來後會改派別的');
}

// ---- 作戰桌「支線」分頁（js/missions.js 的 renderMissionBoard 呼叫）----
let sideSel = null;
const STATUS_LABEL = { waiting: '待派發', active: '進行中', ready: '完成・待回報', done: '已完成' };
function sideRow(id, face, title, right, cls, icon = '') {
  return '<button type="button" class="side-row ' + cls + (sideSel === id ? ' sel' : '') + '" data-side="' + id + '">' +
    (face ? '<img src="' + face + '" alt="">' : icon || questIconHtml(null)) + '<b>' + title + '</b><span>' + right + '</span></button>';
}
// 看得到的指令：派發過的（進行中、待回報、已完成）；還沒派的不顯示
function shownQuests() {
  const order = { ready: 0, active: 1, done: 2 };
  return questList().filter(q => questStatus(q) !== 'waiting').sort((a, b) => order[questStatus(a)] - order[questStatus(b)]);
}
function renderSideBoard() {
  const mems = memoryQuests();
  const quests = shownQuests();
  const all = [...quests.map(q => q.id), ...mems.map(m => m.id)];
  if (!all.includes(sideSel)) sideSel = all[0] || null;
  const list =
    '<h4>應變中心指令 <small>進行中 ' + activeCount() + ' / ' + questMax() + '</small></h4>' +
    (quests.length ? quests.map(q => { const s = questStatus(q), p = questProgress(q);
      return sideRow(q.id, '', q.name, s === 'active' ? p + ' / ' + q.goal.count : STATUS_LABEL[s], s, questIconHtml(q)); }).join('')
      : '<p class="side-empty">還沒有支線指令。回到應變中心時，找' + questBrieferName() + '說話、選「聽取支線指令」承接應變中心派下來的任務。</p>') +
    '<h4>回憶</h4>' +
    (mems.length ? mems.map(m => sideRow(m.id, charFace(m.owner), m.name, m.hasKey ? '🔑 鑰匙' : '碎片 ' + m.have + ' / ' + m.mk.need, m.hasKey ? 'ready' : 'active')).join('')
      : '<p class="side-empty">拿到回憶碎片後，這裡會出現那個人的回憶。</p>');
  return '<div class="side-list">' + list + '</div><aside class="mission-detail side-detail">' + sideDetail(mems) + '</aside>';
}
// 獎勵的小標籤（作戰桌、T-Pad 共用）
function questRewardTags(q, esc = s => s) {
  const r = q.reward || {};
  return [
    r.money > 0 ? '💰 經費 $' + r.money.toLocaleString() : '',
    r.crystals > 0 ? '◆ 異質碎片 ×' + r.crystals : '',
    ...Object.entries(r.items || {}).map(([id, n]) => { const it = itemById(id); return it && n > 0 ? '<img src="' + it.image + '" alt="">' + esc(it.name) + ' ×' + n : ''; }),
  ].filter(Boolean);
}
// 詳細頁的引言：進行中顯示派發時的話，完成後顯示回報時的話
const questQuote = q => { const s = questStatus(q); return questLinesOf(q, s === 'done' ? 'done' : 'brief', s === 'done' ? '{call}支線「{name}」完成了。' : '{call}應變中心派了新的支線：「{name}」。').join(' '); };
function sideDetail(mems) {
  const mem = mems.find(m => m.id === sideSel);
  if (mem) {
    const it = itemById(mem.mk.shard), key = itemById(mem.mk.key);
    return '<div class="mission-detail-main">' +
      '<div class="side-giver">' + (charFace(mem.owner) ? '<img src="' + charFace(mem.owner) + '" alt="">' : '') + '<div><em class="mission-status ' + (mem.hasKey ? 'available' : '') + '">回憶</em><h3>' + mem.name + '</h3></div></div>' +
      '<div class="side-shards">' + Array.from({ length: mem.mk.need }, (_, i) => '<img src="' + it.image + '" alt="" class="' + (i < mem.have ? 'got' : '') + '">').join('') + '</div>' +
      '<p>' + (mem.hasKey
        ? '「' + key.name + '」已經拼好了。<br>找到記憶之門，就能看到這段回憶。<br><small>（記憶之門尚未開放）</small>'
        : '集滿 ' + mem.mk.need + ' 片「' + it.name + '」就能拼成鑰匙。<br>目前 ' + mem.have + ' / ' + mem.mk.need + '。<br><small>回憶碎片可以從「今日想吃」委託拿到。</small>') + '</p></div>';
  }
  const q = questById(sideSel);
  if (!q) return '<div class="mission-detail-main"><p>還沒有支線指令。</p></div>';
  const s = questStatus(q), p = questProgress(q);
  const rewards = questRewardTags(q);
  const btn = s === 'active' ? '<button type="button" class="mission-team side-btn side-return">退回指令</button>'
    : '<button type="button" class="mission-go side-btn" disabled>' + (s === 'ready' ? '回報' + questBrieferName() + '領獎勵' : '已完成') + '</button>';
  return '<div class="mission-detail-main">' +
    '<div class="side-giver">' + questIconHtml(q, true) + '<div><em class="mission-status ' + (s === 'ready' ? 'available' : s === 'done' ? 'cleared' : '') + '">' + (q.from || '應變中心') + '・' + STATUS_LABEL[s] + '</em><h3>' + q.name + '</h3></div></div>' +
    '<blockquote class="side-ask">「' + questQuote(q) + '」</blockquote>' +
    '<div class="side-goal"><span>' + (q.goal.text || '目標') + questGoalHint(q) + '</span><b>' + p + ' / ' + q.goal.count + '</b><i><u style="width:' + (p / q.goal.count * 100) + '%"></u></i></div>' +
    (rewards.length ? '<div class="side-rewards"><span>獎勵</span>' + rewards.map(x => '<em>' + x + '</em>').join('') + '</div>' : '') + '</div>' + btn;
}
// 目標文字後面的小提示（作戰桌、T-Pad 共用）
const questGoalHint = q => q.goal.type === 'deliver' && questStatus(q) !== 'done' ? '<small class="side-hint">（帶在身上回應變中心，回報時交出）</small>'
  : q.goal.type === 'noDown' && questStatus(q) === 'active' ? '<small class="side-hint">（整場沒有隊員倒下並獲勝）</small>' : '';
// 點「支線」分頁裡的東西（js/missions.js 的面板點擊呼叫）；回傳 true＝這裡處理掉了
function handleSideBoardClick(e) {
  const row = e.target.closest('[data-side]');
  if (row) { sideSel = row.dataset.side; sfx('blip'); renderMissionBoard(); return true; }
  const q = questById(sideSel);
  if (e.target.closest('.side-return') && q) { returnQuest(q); renderMissionBoard(); return true; }
  return false;
}
