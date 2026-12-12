/* ===== 畫面上的滑鼠操作：右鍵沒開召喚選單時在游標旁說原因、按住左鍵瞄準射擊、拖動隊員擺位 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 右鍵沒開召喚選單時，在游標旁邊跳字說原因 ----
// 以前右鍵點了沒反應不知道為什麼；現在每個「不開選單」的地方都會說一聲（戰鬥地圖才說，基地裡不吵）
let rcDownAt = 0, rcHandledAt = 0;   // 右鍵按下的時間、右鍵被遊戲處理過的時間（用來抓「被別的畫面攔下來」）
function rcMark() { rcHandledAt = performance.now(); }
function rcWhy(text, x, y) {   // x、y：世界座標；沒給就用溫特頭上
  rcMark();
  if (!G || MAP_SAFE || !MAP_FIELD) return;
  if (x == null && G.player) { x = G.player.x; y = G.player.y - 40; }
  if (x == null) return;
  sfx('error'); flash('不能召喚：' + text, x, y - 10, '#ffb27a', 1.4);
}
// 點到的格子為什麼算牆（給 rcWhy 用）
function rcWallReason(c, r) {
  const k = c + ',' + r;
  if (typeof trackCells !== 'undefined' && trackCells.has(k)) return '捷運軌道';
  if (typeof floor1Auto !== 'undefined' && floor1Auto.has(k)) return '2 樓下面（1 樓是牆）';
  if (typeof tileBoxCoversCellFast === 'function' && tileBoxCoversCellFast(c, r)) return '物件的碰撞框（地圖編輯器的橘框）';
  if (mapWalls.has(k)) return '牆（地圖編輯器的紅格）';
  return '牆';
}
function rcBlockerName(o) {
  if (!o) return '障礙物';
  if (o.kind === 'hangiCap') return '帽子';
  if (o.isBase) return '營地';
  const b = o.type && typeof buildableById === 'function' && buildableById(o.type);
  return (b && b.name) || '障礙物';
}
// 右鍵＝開選單；左鍵＝確認/放建築/拆除，點空地則開槍（按住連射，朝游標方向）
cv.addEventListener('contextmenu', e => {
  e.preventDefault();
  rcMark();
  // 正在放建築（或拆除模式）：右鍵＝取消，不開選單
  if (G && G.selType && (G.selType.startsWith('build:') || G.selType === 'demolish')) { closeBuildMenu(); sfx('switch'); return; }
  if (!npcDrag) handleMapClick(e, false);
});
// 右鍵按下去之後，遊戲都沒處理到（被教學、劇情、其他視窗在前面攔下來）：也說一聲
// pointerdown／pointerup 沒有被那些畫面擋，用它們來當「真的有按右鍵」的證據
cv.addEventListener('pointerdown', e => { if (e.button === 2) rcDownAt = performance.now(); }, true);
window.addEventListener('pointerup', e => {
  if (e.button !== 2 || !rcDownAt) return;
  const down = rcDownAt; rcDownAt = 0;
  setTimeout(() => {   // 等瀏覽器把 contextmenu 送完（Windows 是放開才送）
    if (rcHandledAt >= down || !G || !G.running || G.over || MAP_SAFE || !MAP_FIELD) return;
    const who = typeof tutLesson !== 'undefined' && tutLesson ? '新手教學進行中'
      : typeof tutStory !== 'undefined' && tutStory ? '開場演出中'
      : typeof memoryChoice !== 'undefined' && memoryChoice ? '回憶選擇視窗開著'
      : typeof StoryScene !== 'undefined' && StoryScene.active && StoryScene.active() ? '劇情演出中'
      : '被其他畫面攔下來了';
    const p = typeof clientToWorld === 'function' ? clientToWorld(e.clientX, e.clientY) : null;
    rcWhy(who, p && p.x, p && p.y);
  }, 80);
});
cv.addEventListener('mousemove', e => { aimClient = { x: e.clientX, y: e.clientY }; });
// 隊員頭上的「急救」「疏導」只是按鍵提示（F 急救、C 疏導），滑鼠點不到（js/render.js 的 drawTowerPrompts）
cv.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  aimClient = { x: e.clientX, y: e.clientY };
  if (e.ctrlKey && MAP_GUN && G?.running && !G.over && !dialogueState && !elevatorMenuOpen && !supplyShopOpen && !backpackOpen && !settingsOpen) {
    e.preventDefault();
    closeGroundMenu(); closeSentryMenu();
    aimHeld = true; shotQueuedAt = performance.now();
    return;
  }
  aimHeld = handleMapClick(e, true);   // 回傳 true（點空地）才開始射擊；開了選單/放建築則不射
  if (aimHeld) shotQueuedAt = performance.now();   // 連點：每按一下至少開一槍（js/player-attack.js 的 updatePlayerAttack）
});
window.addEventListener('mouseup', e => { if (e.button === 0) aimHeld = false; });
window.addEventListener('blur', () => { aimHeld = false; });
cv.addEventListener('pointerdown', e => {
  if (!npcArrangeMode || !MAP_SAFE || !G.running || G.over || e.button !== 0 || npcDrag) return;
  const p = npcPointerPosition(e);
  const actor = [...G.npcs, ...G.towers].sort((a, b) => b.y - a.y)
    .find(a => Math.abs(a.x - p.x) <= 26 && p.y >= a.y - 48 && p.y <= a.y + 18);
  if (!actor) return;
  e.preventDefault();
  npcDrag = { actor, x: actor.x, y: actor.y, wasPosed: actor.npcPosed,
    dx: actor.x - p.x, dy: actor.y - p.y, pointerId: e.pointerId };
  cv.setPointerCapture(e.pointerId);
  cv.classList.add('npc-dragging');
  faceNpcFront(actor);
});
cv.addEventListener('pointermove', e => {
  if (!npcDrag || npcDrag.pointerId !== e.pointerId) return;
  const p = npcPointerPosition(e), x = p.x + npcDrag.dx, y = p.y + npcDrag.dy;
  if (!sentryBlocked(x, y) && isLit(x, y)) {
    npcDrag.actor.x = x; npcDrag.actor.y = y;
  }
});
cv.addEventListener('pointerup', e => { if (npcDrag?.pointerId === e.pointerId) finishNpcDrag(); });
cv.addEventListener('pointercancel', () => finishNpcDrag(true));
cv.addEventListener('lostpointercapture', () => finishNpcDrag(true));
window.addEventListener('blur', () => finishNpcDrag(true));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && npcArrangeMode) { e.preventDefault(); setNpcArrangeMode(false); }
});
