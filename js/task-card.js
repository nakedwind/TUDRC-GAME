/* ===== 承接任務資訊卡：接到主線任務或支線指令後，畫面右邊滑出一張卡，點一下打開作戰桌 =====
   ・什麼時候跳：跟艾德林說話選了「聽取主線任務」「聽取支線指令」（js/missions.js 的 briefListenMain、
     js/quests.js 的 questListenLines）先記下來（taskCardQueue），對話框關掉時才跳（js/game.js 的 closeDialogue 呼叫 taskCardFlush）。
   ・顏色：主線黃色、支線綠色（圖案用艾德林名字前那個任務板 images/ui/ash-clipboard.svg，上色在 css/style.css 的 .task-kind-icon）。
   ・點卡片：打開作戰桌，切到第一張的分頁（主線／支線），選好那個任務。
   ・位置、大小、文字大小：UI編輯器（js/ui-layout.js 的 questCard），編輯器裡會一直擺一張範例卡方便調整。
   ・文字改這裡的 TASK_CARD。
   ・同一個檔案也管「獲得獎勵」卡（#rewardCard）：艾德林報告 BOSS 獎金、區域控制獎勵、支線完成獎勵時先記下來（rewardCardQueue），
     對話框關掉才跟任務卡一起跳；獎勵卡在上、任務卡在下，兩張疊在右上角的同一欄（#rightCardStack），不會互相蓋住。 */
const TASK_CARD = {
  title: { main: '承接主線任務', side: '承接支線指令', both: '承接新任務' },
  note: { main: '點這張卡打開作戰桌', side: '點這張卡打開作戰桌的「支線」頁' },   // 最下面的小字（照第一張是主線還是支線）
  stay: 9,   // 停留幾秒（滑鼠移上去時不會消失）
};
let taskCardEl = null, taskCardTimer = 0, taskCardPinned = false, taskCardList = [], taskCardWaiting = [];
// 先記下來，對話框關掉才跳（js/game.js 的 closeDialogue 呼叫 taskCardFlush：獎勵卡、任務卡一起）
function taskCardQueue(entry) { taskCardWaiting.push(entry); }
function taskCardFlush() {
  if (rewardCardWaiting.length) { const r = rewardCardWaiting; rewardCardWaiting = []; showRewardCard(r); }
  if (!taskCardWaiting.length) return;
  const list = taskCardWaiting; taskCardWaiting = [];
  showTaskCard(list);
}
// 右上角放卡片的那一欄：獎勵卡在上、任務卡在下（藏起來的卡不佔位置）
function cardStack() {
  let el = document.getElementById('rightCardStack'); if (el) return el;
  const wrap = document.getElementById('wrap'); if (!wrap) return null;
  el = document.createElement('div'); el.id = 'rightCardStack';
  wrap.appendChild(el); return el;
}
const taskKindIcon = kind => '<span class="task-kind-icon ' + kind + '" aria-hidden="true"></span>';
function ensureTaskCard() {
  if (taskCardEl) return taskCardEl;
  const wrap = cardStack(); if (!wrap) return null;
  taskCardEl = document.createElement('div');
  taskCardEl.id = 'questCard'; taskCardEl.className = 'quest-card hidden';   // id 沿用 questCard：UI編輯器的存檔用它對應
  taskCardEl.setAttribute('role', 'button');
  taskCardEl.innerHTML = '<button type="button" class="quest-card-close" aria-label="關閉">×</button><b class="quest-card-title"></b><ul class="quest-card-list"></ul><small class="quest-card-note"></small>';
  taskCardEl.addEventListener('click', e => {
    if (taskCardPinned) return;
    if (e.target.closest('.quest-card-close')) { hideTaskCard(); return; }
    const first = taskCardList[0]; hideTaskCard(); if (first) openTaskOnBoard(first);
  });
  taskCardEl.addEventListener('mouseenter', () => clearTimeout(taskCardTimer));
  taskCardEl.addEventListener('mouseleave', () => { if (taskCardEl.classList.contains('show')) { clearTimeout(taskCardTimer); taskCardTimer = setTimeout(hideTaskCard, 2500); } });
  wrap.appendChild(taskCardEl);
  return taskCardEl;
}
function fillTaskCard(list) {
  const el = ensureTaskCard(); if (!el) return null;
  taskCardList = list;
  const kinds = new Set(list.map(t => t.kind)), kind = kinds.size > 1 ? 'both' : list[0] ? list[0].kind : 'side';
  el.dataset.kind = list[0] ? list[0].kind : 'side';   // 卡片邊框顏色跟第一張一樣
  el.querySelector('.quest-card-title').textContent = TASK_CARD.title[kind] + (list.length > 1 ? ' ×' + list.length : '');
  // 每一列：主線＝實心金黃底（比較隆重），支線＝深色底＋綠色細邊；前面都有「主線／支線」小標籤（css/style.css 的 .task-row）
  el.querySelector('.quest-card-list').innerHTML = list.map(t => '<li class="task-row ' + t.kind + '">' + taskKindIcon(t.kind) + '<div><em class="task-tag">' + (t.kind === 'main' ? '主線' : '支線') + '</em><b class="quest-card-name">' + t.name + '</b><span class="quest-card-goal">' + (t.goal || '') + '</span></div></li>').join('');
  const note = el.querySelector('.quest-card-note'), text = TASK_CARD.note[list[0] ? list[0].kind : 'side'] || '';
  note.textContent = text; note.hidden = !text;
  return el;
}
function showTaskCard(list) {
  if (!list.length) return;
  const el = fillTaskCard(list); if (!el) return;
  clearTimeout(taskCardTimer);
  el.classList.remove('hidden', 'leaving'); void el.offsetWidth; el.classList.add('show');
  if (typeof SFX !== 'undefined') SFX.play('achievement', .5, 'task-card');
  taskCardTimer = setTimeout(hideTaskCard, TASK_CARD.stay * 1000);
}
function hideTaskCard() {
  if (!taskCardEl || taskCardPinned) return;
  clearTimeout(taskCardTimer);
  taskCardEl.classList.add('leaving'); taskCardEl.classList.remove('show');
  taskCardTimer = setTimeout(() => taskCardEl.classList.add('hidden'), 350);
}
// 打開作戰桌、切到那個分頁、選好那個任務（js/missions.js 的作戰桌面板）
function openTaskOnBoard(t) {
  if (typeof openMissionBoard !== 'function') return;
  if (typeof dialogueState !== 'undefined' && dialogueState && typeof closeDialogue === 'function') closeDialogue(true);
  openMissionBoard();
  if (t.kind === 'side') { boardTab = 'side'; if (typeof sideSel !== 'undefined') sideSel = t.id; }
  else missionSel = t.id;
  renderMissionBoard();
}
// ---- 「獲得獎勵」卡 ----
// entry：{ title：哪一筆獎勵（例如「討伐○○・特別獎金」）, money：經費, crystals：異質碎片, items：{ 物品id: 數量 } }
const REWARD_CARD = {
  title: '獲得獎勵',
  stay: 8,   // 停留幾秒（滑鼠移上去時不會消失；點一下就關掉）
  crystalImage: 'images/碎片鑰匙/anomalous-shard.png',   // 跟下方資訊條的異質碎片同一張圖
};
let rewardCardEl = null, rewardCardTimer = 0, rewardCardPinned = false, rewardCardWaiting = [];
function rewardCardQueue(entry) {
  const money = Math.max(0, Math.floor(Number(entry.money) || 0)), crystals = Math.max(0, Math.floor(Number(entry.crystals) || 0));
  const items = Object.entries(entry.items || {}).filter(([, n]) => n > 0);
  if (money || crystals || items.length) rewardCardWaiting.push({ title: entry.title || '', money, crystals, items });   // 什麼都沒拿到的不列
}
function ensureRewardCard() {
  if (rewardCardEl) return rewardCardEl;
  const stack = cardStack(); if (!stack) return null;
  rewardCardEl = document.createElement('div');
  rewardCardEl.id = 'rewardCard'; rewardCardEl.className = 'reward-card hidden'; rewardCardEl.setAttribute('role', 'status');
  rewardCardEl.innerHTML = '<b class="reward-card-title"><i class="reward-card-icon" aria-hidden="true"></i><span></span></b><ul class="reward-card-list"></ul>';
  rewardCardEl.addEventListener('click', () => { if (!rewardCardPinned) hideRewardCard(); });
  rewardCardEl.addEventListener('mouseenter', () => clearTimeout(rewardCardTimer));
  rewardCardEl.addEventListener('mouseleave', () => { if (rewardCardEl.classList.contains('show')) { clearTimeout(rewardCardTimer); rewardCardTimer = setTimeout(hideRewardCard, 2500); } });
  stack.insertBefore(rewardCardEl, stack.firstChild);   // 獎勵卡放最上面
  return rewardCardEl;
}
// 一筆獎勵裡的小標籤：經費、碎片、物品（有圖）
function rewardChips(r) {
  const it = id => typeof itemById === 'function' ? itemById(id) : null;
  return [
    r.money ? '<em class="rw-money">＄' + r.money.toLocaleString() + '</em>' : '',
    r.crystals ? '<em class="rw-crystal"><img src="' + REWARD_CARD.crystalImage + '" alt="">×' + r.crystals + '</em>' : '',
    ...r.items.map(([id, n]) => { const x = it(id); return x ? '<em class="rw-item"><img src="' + x.image + '" alt="">' + x.name + ' ×' + n + '</em>' : ''; }),
  ].join('');
}
function fillRewardCard(list) {
  const el = ensureRewardCard(); if (!el) return null;
  el.querySelector('.reward-card-title span').textContent = REWARD_CARD.title;
  el.querySelector('.reward-card-list').innerHTML = list.map(r => '<li><span class="reward-card-source">' + r.title + '</span><div class="reward-card-chips">' + rewardChips(r) + '</div></li>').join('');
  return el;
}
function showRewardCard(list) {
  if (!list.length) return;
  const el = fillRewardCard(list); if (!el) return;
  clearTimeout(rewardCardTimer);
  el.classList.remove('hidden', 'leaving'); void el.offsetWidth; el.classList.add('show');
  if (typeof sfx === 'function') sfx('coin');
  rewardCardTimer = setTimeout(hideRewardCard, REWARD_CARD.stay * 1000);
}
function hideRewardCard() {
  if (!rewardCardEl || rewardCardPinned) return;
  clearTimeout(rewardCardTimer);
  rewardCardEl.classList.add('leaving'); rewardCardEl.classList.remove('show');
  rewardCardTimer = setTimeout(() => rewardCardEl.classList.add('hidden'), 350);
}

// UI編輯器的預覽（?uiedit=1）：一直顯示範例卡（獎勵卡＋主線、支線各一的任務卡），才選得到、調得到
if (/[?&]uiedit=1(&|$)/.test(location.search)) {
  const pin = () => {
    const rw = fillRewardCard([{ title: '討伐範例 BOSS・特別獎金', money: 3000, crystals: 20, items: [] }, { title: '支線「範例指令」完成', money: 500, crystals: 0, items: [] }]);
    if (rw) { rewardCardPinned = true; rw.classList.remove('hidden', 'leaving'); rw.classList.add('show'); }
    const m = typeof MISSIONS !== 'undefined' && MISSIONS[0], q = typeof SIDE_QUESTS !== 'undefined' && SIDE_QUESTS[0];
    const list = [m && { kind: 'main', id: m.id, name: m.name, goal: '到作戰桌出擊' }, q && { kind: 'side', id: q.id, name: q.name, goal: (q.goal.text || '目標') + ' 0 / ' + q.goal.count }].filter(Boolean);
    const el = fillTaskCard(list); if (!el) return;
    taskCardPinned = true; el.classList.remove('hidden', 'leaving'); el.classList.add('show');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pin); else pin();
}
