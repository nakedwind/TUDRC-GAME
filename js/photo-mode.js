// ============================================================
//  📷 截圖模式（做「作戰桌縮圖」用，2026-12-17）
//  ・只有自己電腦上開遊戲時才有（localhost），網路版的玩家按了沒反應。
//  ・在地圖上按 F8 打開：時間停住，溫特、隊員、NPC、怪物、血條、提示和介面全部藏起來，
//    地圖和燈光照遊戲原本的樣子（溫特、隊員身上的頭燈、手電筒不算，不然會有一圈沒有人的光）。
//  ・WASD／方向鍵或按住滑鼠拖曳＝移動鏡頭（按住 Shift 比較快）、滾輪＝拉近拉遠、Enter＝存圖、F8／Esc＝離開。
//  ・存出來是 640×288 的 jpg，檔名自動用那一區的任務 id（例如 y1.jpg），
//    拿去蓋掉 images/作戰桌縮圖/ 裡同名的檔案就好（路徑寫在 data/missions.js 的 shot）。
//  ・js/game.js 的 frame() 每一格先問 photoMode 有沒有開，開著就只跑這裡的 photoModeFrame。
// ============================================================
const PHOTO_MODE = {
  w: 640, h: 288,        // 存出來的圖多大
  quality: .9,           // jpg 畫質（0～1）
  speed: 420,            // 移動鏡頭的速度（每秒幾像素，按 Shift ×3）
  zoom: 1.2,             // 剛打開時的放大倍率
  zoomMin: .6, zoomMax: 4,
};
let photoMode = null;    // 開著時＝{ x, y 鏡頭中心, zoom, keys 按住的鍵, drag 拖曳中, note 提示, noteUntil }

const photoAllowed = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
// 截圖時不畫的東西（都是 js 裡的畫圖函式名稱；血條、提示字、頭上的泡泡、橫幅、準星…）
const PHOTO_HIDE = ['drawPlayer', 'drawBaseHpTopBar', 'drawCampRaidHud', 'drawFinalStageHud', 'drawFinalFightScreen', 'drawCoreBossUI', 'drawPoolTideNotice',
  'drawCampAttackBanner', 'drawMrtStationBanner', 'drawFieldMemberLocator', 'drawBossCinemaBars', 'drawInteractPrompt', 'drawTowerPrompts', 'drawRepairPrompt', 'drawSwimRingHint',
  'drawPoolTideBubble', 'drawFirstHints', 'drawStuckArrow', 'drawStairArrows', 'drawBreakableWallHints', 'drawGraffitiPreview', 'drawGraffitiErase', 'drawBuildRange',
  'drawDemolishPreview', 'drawGuideSupplyBubbles', 'drawSquadBatteryBubbles', 'drawRequestBubbles', 'drawMissionMarks', 'drawNpcChatMarks', 'drawNpcChatOffscreen', 'flushTowerBubbles',
  'drawTextEffects', 'drawSmilers', 'drawDetector', 'drawSensedEnemies', 'drawChannelBar', 'drawLoofahHelpHints', 'drawBedZzz', 'drawSleepMarks', 'drawMothOverlay', 'drawPaintMarks',
  'drawRadioMarks', 'drawHitMarker', 'drawBerserkFxScreen', 'drawBerserkFxWorld', 'drawSmilerScreenFlash', 'sanityGrayWorld', 'applySanitySway', 'drawPlayerReviveGlow', 'drawGrabBuildingTarget'];

// 打開／關掉
function togglePhotoMode() {
  if (photoMode) { photoMode = null; document.body.classList.remove('photo-mode'); updateCamera(); sfx('switch'); return; }
  if (!G || !G.player || !G.running || G.over || dialogueState || mapTransitioning || StoryScene.active()) { sfx('error'); return; }   // 要在地圖上、沒有在對話或換地圖
  Object.keys(keys).forEach(k => { keys[k] = false; });   // 放開走路的鍵，離開後溫特才不會自己一直走
  const b = G.obstacles.find(o => o.isBase);   // 有營地就先對準營地，沒有就對準溫特
  photoMode = { x: b ? OX + (b.c + (b.w || 1) / 2) * CELL : G.player.x, y: b ? OY + (b.r + (b.h || 1) / 2) * CELL : G.player.y, zoom: PHOTO_MODE.zoom, keys: new Set(), drag: null, last: performance.now(), note: '', noteUntil: 0 };
  document.body.classList.add('photo-mode'); sfx('switch');
}

// 只畫地圖和燈光：先把人物、提示暫時拿掉，畫完（就算中途出錯）一定放回去
function photoDrawWorld() {
  const saved = {}, hide = (name, fn) => { if (typeof window[name] === 'function') { saved[name] = window[name]; window[name] = fn; } };
  const keep = { towers: G.towers, npcs: G.npcs, enemies: G.enemies, shake: G.cameraShakeT, vignette: G.damageVignetteT };
  const view = VIEW_SCALE, cx = cam.x, cy = cam.y, nothing = () => {};
  ctx.save();
  try {
    for (const name of PHOTO_HIDE) hide(name, nothing);
    hide('equipLight', () => []); hide('squadEquipLights', () => []);   // 溫特、隊員身上的燈
    hide('lowHpPulse', () => 0);                                        // 低血量的紅光
    hide('drawObstacle', o => {   // 營地照畫，只是不畫血條（血條是圓角框加文字）
      const draw = saved.drawObstacle; if (!o.isBase) { draw(o); return; }
      const box = window.roundRect; window.roundRect = () => ctx.beginPath(); ctx.fillText = ctx.strokeText = nothing;
      try { draw(o); } finally { window.roundRect = box; delete ctx.fillText; delete ctx.strokeText; }
    });
    G.towers = []; G.npcs = []; G.enemies = []; G.cameraShakeT = 0; G.damageVignetteT = 0;
    VIEW_SCALE = photoMode.zoom; cam.x = photoMode.x - viewW() / 2; cam.y = photoMode.y - viewH() / 2;
    draw();
  } finally {
    Object.assign(window, saved);
    G.towers = keep.towers; G.npcs = keep.npcs; G.enemies = keep.enemies; G.cameraShakeT = keep.shake; G.damageVignetteT = keep.vignette;
    VIEW_SCALE = view; cam.x = cx; cam.y = cy;
    ctx.restore();
  }
}
// 會存進圖裡的範圍：畫面整個寬度、上下裁掉一點
const photoCrop = () => { const h = Math.round(cv.width * PHOTO_MODE.h / PHOTO_MODE.w); return { y: Math.round((cv.height - h) / 2), h }; };

// 每一格：移動鏡頭 → 畫地圖 → 上下蓋黑邊、寫操作說明
function photoModeFrame() {
  const P = photoMode, now = performance.now(), dt = Math.min(.05, (now - P.last) / 1000); P.last = now;
  const on = (...codes) => codes.some(c => P.keys.has(c)) ? 1 : 0, step = PHOTO_MODE.speed * (on('ShiftLeft', 'ShiftRight') ? 3 : 1) * dt / P.zoom;
  P.x += (on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft')) * step;
  P.y += (on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp')) * step;
  P.x = Math.max(OX, Math.min(OX + COLS * CELL, P.x)); P.y = Math.max(OY, Math.min(OY + ROWS * CELL, P.y));
  photoDrawWorld();
  const c = photoCrop();
  ctx.save();
  ctx.fillStyle = '#05080c'; ctx.fillRect(0, 0, cv.width, c.y); ctx.fillRect(0, c.y + c.h, cv.width, cv.height - c.y - c.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = '#ffd479'; ctx.fillText(now < P.noteUntil ? P.note : '📷 截圖模式　中間的範圍會存成圖（' + photoFileName() + '）', cv.width / 2, c.y / 2);
  ctx.fillStyle = '#c9d3dc'; ctx.font = '18px "Microsoft JhengHei", sans-serif';
  ctx.fillText('WASD／拖曳：移動（Shift 加快）　滾輪：遠近　Enter：存圖　F8／Esc：離開', cv.width / 2, c.y + c.h + (cv.height - c.y - c.h) / 2);
  ctx.restore();
}
function photoFileName() { const m = missionOfMap(MAP && MAP.id); return (m ? m.id : String((MAP && MAP.name) || '截圖').replace(/[\\/:*?"<>|]/g, '_')) + '.jpg'; }
function photoNote(text) { if (photoMode) { photoMode.note = text; photoMode.noteUntil = performance.now() + 4000; } }
// 存圖：重畫一次乾淨的地圖（沒有黑邊和說明），裁出中間，縮成 640×288 下載
function photoSave() {
  photoDrawWorld();
  const c = photoCrop(), out = document.createElement('canvas'); out.width = PHOTO_MODE.w; out.height = PHOTO_MODE.h;
  const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, c.y, cv.width, c.h, 0, 0, out.width, out.height);
  const name = photoFileName();
  const a = document.createElement('a'); a.download = name;
  try { a.href = out.toDataURL('image/jpeg', PHOTO_MODE.quality); } catch (err) { console.error('截圖存檔失敗', err); sfx('error'); photoNote('存圖失敗，重新整理後再試一次'); return; }
  a.click(); sfx('button'); photoNote('✅ 已存到「下載」資料夾：' + name);
}

// ---- 操作：開著時攔下所有按鍵和滑鼠，不傳給遊戲 ----
if (photoAllowed()) {
  window.addEventListener('keydown', e => {
    if (e.code === 'F8' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); togglePhotoMode(); return; }
    if (!photoMode) return;
    if (/^F\d+$/.test(e.code) || e.ctrlKey || e.metaKey) return;   // F5 重新整理、F12 等瀏覽器功能照常
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') togglePhotoMode();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) photoSave(); }
    else photoMode.keys.add(e.code);
  }, true);
  window.addEventListener('keyup', e => { if (photoMode) { photoMode.keys.delete(e.code); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('blur', () => { if (photoMode) { photoMode.keys.clear(); photoMode.drag = null; } });
  const onCanvas = e => photoMode && document.getElementById('wrap').contains(e.target);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'contextmenu', 'wheel']) {
    window.addEventListener(type, e => {
      if (!onCanvas(e) && !(photoMode && photoMode.drag)) return;
      e.stopImmediatePropagation(); if (type !== 'pointermove' && type !== 'mousemove') e.preventDefault();
      const P = photoMode;
      if (type === 'pointerdown') P.drag = { x: e.clientX, y: e.clientY };
      else if (type === 'pointerup') P.drag = null;
      else if (type === 'pointermove' && P.drag) {
        const k = cv.width / cv.getBoundingClientRect().width / P.zoom;   // 螢幕上拖幾像素＝地圖上幾像素
        P.x -= (e.clientX - P.drag.x) * k; P.y -= (e.clientY - P.drag.y) * k; P.drag = { x: e.clientX, y: e.clientY };
      } else if (type === 'wheel') P.zoom = Math.max(PHOTO_MODE.zoomMin, Math.min(PHOTO_MODE.zoomMax, P.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
    }, { capture: true, passive: false });
  }
}
