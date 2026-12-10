/* ===== 承接任務資訊卡：接到主線任務或支線指令後，畫面右邊滑出一張卡，點一下打開作戰桌 =====
   ・什麼時候跳：跟艾德林說話選了「聽取主線任務」「聽取支線指令」（js/missions.js 的 briefListenMain、
     js/quests.js 的 questListenLines）先記下來（taskCardQueue），對話框關掉時才跳（js/game.js 的 closeDialogue 呼叫 taskCardFlush）。
   ・顏色：主線黃色、支線綠色（圖案用艾德林名字前那個任務板 images/ui/ash-clipboard.svg，上色在 css/style.css 的 .task-kind-icon）。
   ・點卡片：打開作戰桌，切到第一張的分頁（主線／支線），選好那個任務。
   ・位置、大小、文字大小：UI編輯器（js/ui-layout.js 的 questCard），編輯器裡會一直擺一張範例卡方便調整。
   ・文字改這裡的 TASK_CARD。 */
const TASK_CARD = {
  title: { main: '承接主線任務', side: '承接支線指令', both: '承接新任務' },
  note: { main: '點這張卡打開作戰桌', side: '點這張卡打開作戰桌的「支線」頁' },   // 最下面的小字（照第一張是主線還是支線）
  stay: 9,   // 停留幾秒（滑鼠移上去時不會消失）
};
let taskCardEl = null, taskCardTimer = 0, taskCardPinned = false, taskCardList = [], taskCardWaiting = [];
// 先記下來，對話框關掉才跳
function taskCardQueue(entry) { taskCardWaiting.push(entry); }
function taskCardFlush() {
  if (!taskCardWaiting.length) return;
  const list = taskCardWaiting; taskCardWaiting = [];
  showTaskCard(list);
}
const taskKindIcon = kind => '<span class="task-kind-icon ' + kind + '" aria-hidden="true"></span>';
function ensureTaskCard() {
  if (taskCardEl) return taskCardEl;
  const wrap = document.getElementById('wrap'); if (!wrap) return null;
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
// UI編輯器的預覽（?uiedit=1）：一直顯示一張範例卡（主線＋支線各一），才選得到、調得到
if (/[?&]uiedit=1(&|$)/.test(location.search)) {
  const pin = () => {
    const m = typeof MISSIONS !== 'undefined' && MISSIONS[0], q = typeof SIDE_QUESTS !== 'undefined' && SIDE_QUESTS[0];
    const list = [m && { kind: 'main', id: m.id, name: m.name, goal: '到作戰桌出擊' }, q && { kind: 'side', id: q.id, name: q.name, goal: (q.goal.text || '目標') + ' 0 / ' + q.goal.count }].filter(Boolean);
    const el = fillTaskCard(list); if (!el) return;
    taskCardPinned = true; el.classList.remove('hidden', 'leaving'); el.classList.add('show');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pin); else pin();
}
