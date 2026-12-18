// ============================================================
//  存檔與設定
//  ・存檔：背包、購物車、好感度存在這台電腦的瀏覽器（localStorage），重新整理也不會不見。
//          異質碎片／哨兵等級、出勤隊伍、成就本來就各自存好，按「立即存檔」會一起存一次。
//          自動存檔：東西有變動就會自動存（每 5 秒檢查一次），關掉網頁前也會存。
//  ・設定：音樂、音效音量，右上角齒輪打開（或按 Esc）。
// ============================================================
const SAVE_KEY = 'tudrc-save-v1';
const SETTINGS_KEY = 'tudrc-settings-v1';
const SFX_MAX = 0.5;   // 音效 100% 時的實際音量

// ---------- 設定（音量） ----------
const SETTINGS = { music: 50, sfx: 70 };   // 0～100
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (_) {}
function applySettings() {
  MUSIC.volume = SETTINGS.music / 100;
  SFX.volume = SETTINGS.sfx / 100 * SFX_MAX;
}
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (_) {} }
applySettings();

// ---------- 存檔 ----------
let lastSavedAt = 0, lastSavedSnapshot = '';
// 讀檔（loadGame）跑完之前不准存檔：網路版第一次開／更新後要重新下載程式，載入要好幾十秒，
// 這段時間背包還是空的，自動存檔（每 5 秒）或重新整理前的存檔會把空背包蓋掉原本的存檔（2026-12-18 網路版物品全消失）
let saveLoaded = false;
// 改名或合併掉的物品：舊存檔讀進來時換成新的 id（數量加在一起）
// ・塗鴉筆：以前分紅、藍、黑三支，現在只有一支，畫的時候再選顏色（js/graffiti.js）
const OLD_ITEM_IDS = { 'graffiti-red': 'graffiti', 'graffiti-blue': 'graffiti', 'graffiti-black': 'graffiti', medkit: 'firstaid' };   // medkit：醫療包 11-29 跟急救包合併，一個換一個
function migrateOldItems(list) {
  const out = new Map();
  for (const e of Array.isArray(list) ? list : []) {
    if (!Array.isArray(e)) continue;
    const id = OLD_ITEM_IDS[e[0]] || e[0];
    out.set(id, (out.get(id) || 0) + (Number.isInteger(e[1]) ? e[1] : 0));
  }
  return [...out];
}
const saveSnapshot = () => JSON.stringify({ inventory: [...supplyInventory], unlockedStorageLockers: [...unlockedStorageLockers], collectedStorageKeys: [...collectedStorageKeys], vendingSold: [...backroomVendingSold], cart: [...shopCart], favor: favorPoints, giftKnown, giftCooldown: [...giftCooldownUntil], favorKeys: favorKeysGiven, spiritKeysDropped: typeof coreKeyState !== 'undefined' ? coreKeyState.spirit : 0, requests: giftRequests, requestsStale,
  memoryDoors: [...memoryDoorsOpened()], memorySeen: [...memoriesSeen()], memoryKeyRefund: memoryKeyRefundDone });   // 解開過的記憶之門、看過的回憶也存一份在主存檔，跟鑰匙存在一起（js/memory-doors.js）
function saveGame(manual = false) {
  if (window.STORY_MODE || window.STORY_PREVIEW || !saveLoaded) return;
  try {
    if (typeof rememberGuideSP === 'function') rememberGuideSP();
    const snap = saveSnapshot();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, savedAt: Date.now(), ...JSON.parse(snap) }));
    lastSavedSnapshot = snap; lastSavedAt = Date.now();
    if (typeof saveTraining === 'function') saveTraining();
    if (typeof saveAchievements === 'function') saveAchievements();
    if (manual) { systemNotice('💾 已存檔'); sfx('button'); }
  } catch (_) {
    if (manual) { systemNotice('存檔失敗：瀏覽器不允許儲存', true); sfx('error'); }
  }
  renderSaveInfo();
}
function loadGame() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (_) {}
  if (!data) { saveLoaded = true; return; }   // 沒有存檔（新玩家）：可以開始存
  const valid = ([id, n]) => itemById(id) && Number.isInteger(n) && n > 0;   // 已經刪掉的物品就不讀
  supplyInventory.clear(); migrateOldItems(data.inventory).filter(valid).forEach(([id, n]) => Map.prototype.set.call(supplyInventory, id, n));
  unlockedStorageLockers.clear(); collectedStorageKeys.clear();
  (Array.isArray(data.unlockedStorageLockers)?data.unlockedStorageLockers:[]).filter(x=>typeof x==='string').forEach(x=>unlockedStorageLockers.add(x));
  (Array.isArray(data.collectedStorageKeys)?data.collectedStorageKeys:[]).filter(x=>typeof x==='string').forEach(x=>collectedStorageKeys.add(x));
  backroomVendingSold.clear(); (Array.isArray(data.vendingSold)?data.vendingSold:[]).forEach(e=>Array.isArray(e)&&typeof e[0]==='string'&&Number.isInteger(e[1])&&backroomVendingSold.set(e[0],e[1]));   // 紫色後室販賣機每台賣掉幾瓶（js/shop.js）
  shopCart.clear(); migrateOldItems(data.cart).filter(valid).forEach(([id, n]) => shopCart.set(id, n));
  Object.assign(favorPoints, data.favor || {}); Object.assign(giftKnown, data.giftKnown || {});   // 好感度（js/gifts.js）
  for (const id of Object.keys(favorPoints)) favorPoints[id] = Math.min(favorPoints[id], favorMax(id));   // 以前沒有上限，舊存檔超過的拉回上限（一般 100、雷德 120）
  if (typeof coreKeyState !== 'undefined') coreKeyState.spirit = typeof data.spiritKeysDropped === 'number' ? data.spiritKeysDropped : ((data.inventory || []).some(([id, n]) => id === 'spirit-key' && n > 0) ? 1 : 0);   // 精神的鑰匙掉過幾把（舊存檔：身上有就算 1 把）
  for (const k of Object.keys(favorKeysGiven)) delete favorKeysGiven[k]; Object.assign(favorKeysGiven, data.favorKeys || {});   // 已經因為好感度給過幾把鑰匙
  giftCooldownUntil.clear(); (data.giftCooldown || []).forEach(g => Array.isArray(g) && typeof g[1] === 'number' && giftCooldownUntil.set(g[0], g[1]));   // 送禮冷卻（舊存檔的「這次回基地送過幾次」不用了）
  for (const [id, item] of Object.entries(data.requests || {})) if (itemById(item)) giftRequests[id] = item;   // 今日想吃
  if (typeof data.requestsStale === 'boolean') requestsStale = data.requestsStale;
  memoryKeyRefundDone = !!data.memoryKeyRefund;   // 記憶之門鑰匙的一次性補償做過了沒（js/memory-doors.js 的 refundLostMemoryKeys）
  lastSavedAt = data.savedAt || 0; lastSavedSnapshot = saveSnapshot(); saveLoaded = true;   // 讀完才開始存；讀到一半出錯就不存，至少不會蓋掉原本的存檔
  refundLostMemoryKeys();   // 以前沒記到的記憶之門：用掉的鑰匙補回來（一次性，js/memory-doors.js）
  if (typeof G !== 'undefined' && G) { setupStorageBoxWalls();computeFlow();updateHUD(); }
}
// 遊戲程式（js/game.js）都載入完才讀檔
window.addEventListener('DOMContentLoaded', loadGame);
setInterval(() => { if (saveSnapshot() !== lastSavedSnapshot) saveGame(); }, 5000);   // 自動存檔
window.addEventListener('beforeunload', () => saveGame());

// ---------- 設定選單 ----------
const settingsMenu = document.getElementById('settingsMenu');
let settingsOpen = false;
const SAVE_SLOT_COUNT = 6;
// 存檔欄位放在 IndexedDB（js/new-game.js 的 SlotDB）：讀取要等，所以先讀進 saveSlotCache，畫面照它畫
const saveSlotCache = {};
let saveSlotsLoaded = false;
function readSaveSlot(n) {
  const slot = saveSlotCache[n];
  return slot && slot.values && typeof slot.values === 'object' ? slot : null;
}
async function refreshSaveSlots() {
  try {
    await window.slotMigration;   // 舊的 localStorage 欄位先搬好
    for (let n = 1; n <= SAVE_SLOT_COUNT; n++) saveSlotCache[n] = await window.SlotDB.get(n);
  } catch (error) { console.warn('讀不到存檔欄位', error); }
  saveSlotsLoaded = true; renderSaveSlots();
}
function renderSaveSlots() {
  if (!saveSlotsLoaded) { refreshSaveSlots(); return; }
  const box = document.getElementById('saveSlots'); if (!box) return;
  box.replaceChildren();
  if (continuePicking) box.append(autoSaveRow());   // 從開始畫面「繼續遊戲」打開：最上面多一列「自動存檔」
  for (let n = 1; n <= SAVE_SLOT_COUNT; n++) {
    const slot = readSaveSlot(n), row = document.createElement('article'); row.className = 'save-slot';
    if (slot) {
      const portrait = document.createElement('span'); portrait.className = 'save-slot-portrait'; portrait.setAttribute('aria-hidden', 'true');
      const avatar = document.createElement('img'); avatar.src = EQUIP_PORTRAIT.fallback; avatar.alt = ''; portrait.append(avatar); row.append(portrait);
    }
    const info = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('small');
    title.textContent = '存檔 ' + n;
    const slotLevel = slot && typeof DIFFICULTY_LEVELS !== 'undefined' ? DIFFICULTY_LEVELS.find(l => l.id === (slot.values[DIFFICULTY_CHOICE_KEY] || 'normal')) : null;   // 這個存檔的難度（沒記＝普通，js/monster-data.js）
    detail.textContent = slot ? new Date(slot.at).toLocaleString('zh-TW', { hour12: false }) + (slot.scene?.mapName ? ' · ' + slot.scene.mapName : '') + (slotLevel ? ' · ' + slotLevel.icon + ' ' + slotLevel.name : '') : '空白存檔';
    info.append(title, detail); row.append(info);
    for (const [action, label] of [['save', slot ? '覆寫' : '存入'], ['load', '讀取']]) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'set-btn' + (action === 'save' ? ' primary' : ''); button.textContent = label;
      button.dataset.slotAction = action; button.dataset.slot = n; button.disabled = action === 'load' ? !slot : !!window.TEST_MODE;   // 測試模式不能存入（全物品、$99999 會被帶進正式進度）
      if (action === 'save' && window.TEST_MODE) button.title = '測試模式不能存入存檔';
      row.append(button);
    }
    box.append(row);
  }
}
let saveSlotBusy = false;   // 存入／讀取中：不要連按好幾次
async function storeSaveSlot(n) {
  if (!Number.isInteger(n) || n < 1 || n > SAVE_SLOT_COUNT || saveSlotBusy) return;
  if (window.TEST_MODE) { systemNotice('測試模式不能存入存檔', true); sfx('error'); return; }
  if (readSaveSlot(n) && !confirm('覆寫存檔 ' + n + '？')) return;
  saveSlotBusy = true;
  try {
    saveGame();
    for (const fn of [saveEquipment, saveQuests, saveMissions, saveSortie]) fn();
    const values = Object.fromEntries(window.GAME_PROGRESS_KEYS.map(key => [key, localStorage.getItem(key)]));
    const scene = { mapId: MAP?.id, mapName: MAP?.name, x: G.player?.x, y: G.player?.y };
    try { scene.battle = typeof snapshotSceneForSlot === 'function' ? snapshotSceneForSlot() : null; }   // 現場整份（怪物、建築、隊友位置…，js/combat-progress.js）
    catch (error) { console.warn('記錄現場失敗', error); }
    const slot = JSON.parse(JSON.stringify({ v: 1, at: Date.now(), values, scene }));   // 先轉成純資料（現場裡可能有 IndexedDB 存不了的東西）
    await window.SlotDB.put(n, slot);
    saveSlotCache[n] = slot;
    systemNotice('已存入存檔 ' + n); sfx('button'); renderSaveSlots();
  } catch (error) { console.warn('存檔欄位存入失敗', error); systemNotice('存檔失敗：瀏覽器不允許儲存或空間不足', true); sfx('error'); }
  finally { saveSlotBusy = false; }
}
async function loadSaveSlot(n) {
  if (saveSlotBusy || !readSaveSlot(n) || !confirm('讀取存檔 ' + n + '？目前未存入的進度將被取代。')) return;
  saveSlotBusy = true;
  try {
    const slot = await window.SlotDB.get(n);
    if (!slot?.values) throw new Error('存檔是空的');
    if (window.TEST_MODE) {   // 測試模式裡讀存檔：先放回測試前的正式進度、離開測試模式（不然重新整理時會再把測試前的備份寫回來，蓋掉剛讀的存檔）
      const normal = JSON.parse(localStorage.getItem('tudrc-before-test-v1') || 'null');
      if (normal?.values) window.restoreGameProgress(normal.values);
      sessionStorage.removeItem('tudrc-test-mode-v1'); localStorage.removeItem('tudrc-test-active-v1');
    }
    window.restoreGameProgress(slot.values);   // 進度現在就寫回去（js/new-game.js）
    window.freezeProgressWrites();             // 重新整理前不准再寫進度，免得關網頁前的自動存檔蓋掉
    sessionStorage.setItem('tudrc-new-game-request-v1', 'slot:' + n);
    location.reload();
  } catch (error) { saveSlotBusy = false; console.warn('讀取存檔欄位失敗', error); systemNotice('無法讀取存檔', true); }
}
document.getElementById('saveSlots').addEventListener('click', e => {
  const button = e.target.closest('[data-slot-action]'); if (!button) return;
  const n = Number(button.dataset.slot);
  if (button.dataset.slotAction === 'save') storeSaveSlot(n); else loadSaveSlot(n);
});
const settingsTabs = [...document.querySelectorAll('[data-settings-page]')];
function selectSettingsPage(id) {
  settingsTabs.forEach(tab => { const on = tab.dataset.settingsPage === id; tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1; });
  document.querySelectorAll('.settings-page').forEach(page => { page.hidden = page.id !== 'settings-' + id; });
}
settingsTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => { selectSettingsPage(tab.dataset.settingsPage); sfx('switch'); });
  tab.addEventListener('keydown', e => {
    let next = index;
    if (e.key === 'ArrowDown') next = (index + 1) % settingsTabs.length;
    else if (e.key === 'ArrowUp') next = (index + settingsTabs.length - 1) % settingsTabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = settingsTabs.length - 1;
    else return;
    e.preventDefault(); selectSettingsPage(settingsTabs[next].dataset.settingsPage); settingsTabs[next].focus();
  });
});
function renderSaveInfo() {
  const el = document.getElementById('saveInfo'); if (!el) return;
  if (!lastSavedAt) { el.textContent = '尚未存檔'; return; }
  const d = new Date(lastSavedAt), pad = n => String(n).padStart(2, '0');
  el.textContent = `上次存檔 ${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function renderSettings() {
  for (const key of ['music', 'sfx']) {
    document.getElementById(key + 'Vol').value = SETTINGS[key];
    document.getElementById(key + 'VolVal').textContent = SETTINGS[key];
    document.getElementById(key + 'Vol').style.setProperty('--fill', SETTINGS[key] + '%');
  }
  document.getElementById('muteAll').checked = !SFX.enabled;
  document.getElementById('musicOffHint').classList.toggle('hidden', MUSIC.enabled);
  renderSaveInfo();
  renderSaveSlots();
}
function openSettings() {
  if ((typeof campPlanOpen !== 'undefined' && campPlanOpen) || (typeof campArmorOpen !== 'undefined' && campArmorOpen) || settingsOpen || typeof G === 'undefined' || !G) return;
  if (typeof closeSupplyShop === 'function') closeSupplyShop(true);
  if (typeof closeBackpack === 'function') closeBackpack(true);
  settingsOpen = true; aimHeld = false; Object.keys(keys).forEach(key => { keys[key] = false; });
  renderSettings(); settingsMenu.classList.remove('hidden'); sfx('menu');
  document.getElementById('settingsClose').focus();
}
function closeSettings(silent = false) { if (!settingsOpen) return; settingsOpen = false; settingsMenu.classList.add('hidden'); if (!silent) sfx('switch'); endContinuePick(); }

// ---------- 開始畫面的「繼續遊戲」：打開存檔頁，讓玩家選要讀哪個進度（2026-12-12）----------
// ・用的就是設定裡的存檔頁（同一套畫面），只是切成「選進度」模式：只看得到讀取，存入／覆寫、立即存檔、其他分頁都藏起來（css/style.css 的 .continue-pick）
// ・最上面多一列「自動存檔」＝上次玩到的地方（遊戲一直在自動存的那份），按「繼續」直接進場；下面是存檔 1～6，按「讀取」照原本的方式讀
// ・js/new-game.js 有存檔時才把 window.CONTINUE_PICKER 打開；進場一次之後就關掉，之後的結算、戰敗畫面按鈕照舊
let continuePicking = false;
function openContinuePicker() {
  if (!window.CONTINUE_PICKER) return false;
  continuePicking = true; settingsMenu.classList.add('continue-pick');
  document.getElementById('settingsTitle').textContent = '選擇要繼續的進度';
  selectSettingsPage('save'); openSettings();
  return true;
}
function endContinuePick() {
  if (!continuePicking) return;
  continuePicking = false; settingsMenu.classList.remove('continue-pick');
  document.getElementById('settingsTitle').textContent = '設定';
}
function autoSaveRow() {
  const row = document.createElement('article'); row.className = 'save-slot save-slot-auto';
  const info = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('small');
  title.textContent = '自動存檔（上次玩到的地方）';
  const when = lastSavedAt ? new Date(lastSavedAt).toLocaleString('zh-TW', { hour12: false }) : '';
  detail.textContent = [when, MAP?.name].filter(Boolean).join(' · ');
  info.append(title, detail); row.append(info);
  const button = document.createElement('button'); button.type = 'button'; button.className = 'set-btn primary'; button.textContent = '繼續';
  button.addEventListener('click', () => {
    window.CONTINUE_PICKER = false; closeSettings(true);
    begin();
    if (typeof applyResumePos === 'function') applyResumePos();   // 基地裡放回上次站的地方（js/resume-map.js）
  });
  row.append(button);
  return row;
}

document.getElementById('settingsButton')?.addEventListener('click', () => settingsOpen ? closeSettings() : openSettings());   // 設定按鈕已拿掉（改在 T-Pad 裡開）
document.getElementById('settingsClose').addEventListener('click', () => closeSettings());
settingsMenu.addEventListener('click', e => { if (e.target === settingsMenu) closeSettings(); });
document.getElementById('saveNow')?.addEventListener('click', () => saveGame(true));   // 「💾 立即存檔」按鈕先拿掉了（遊戲每 5 秒自動存）；按鈕加回 HTML 就會接上
for (const key of ['music', 'sfx']) {
  const input = document.getElementById(key + 'Vol');
  input.addEventListener('input', () => { SETTINGS[key] = Number(input.value); applySettings(); renderSettings(); });
  input.addEventListener('change', () => { saveSettings(); if (key === 'sfx') sfx('button'); });   // 放開滑桿時播一聲，聽聽看大小
}
document.getElementById('muteAll').addEventListener('change', e => { SFX.enabled = !e.target.checked; MUSIC.refresh(); renderSettings(); });
// Esc 的層級：最上面開著的那個視窗先處理（只關掉它），都沒有視窗處理時，才打開 T-Pad 裡的設定（開始畫面還不能開 T-Pad：打開原本的設定視窗）
// ・設定本身開著：這裡先關（capture，最先處理）
// ・其他視窗：各自的 Esc 處理關掉自己，並呼叫 e.preventDefault()（或 stopImmediatePropagation）＝「這次 Esc 用掉了」
// ・打開設定：等所有程式載入完才註冊、而且在 bubble 階段＝所有視窗都處理過、沒人用掉這次 Esc 才打開
//   → 新的視窗要支援 Esc：在自己的 keydown 裡關掉視窗、呼叫 e.preventDefault() 就好，不用改這裡
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat || !settingsOpen) return;
  e.preventDefault(); e.stopImmediatePropagation(); closeSettings();
}, true);
function openSettingsOnEsc(e) {
  if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || settingsOpen) return;   // 別的視窗已經用掉這次 Esc
  const visible = id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); };
  // 保險：這些狀態下也不打開設定（地圖切換中、放置建築、指派哨兵…）
  const busy = (typeof campPlanOpen !== 'undefined' && campPlanOpen) || (typeof campSupplyOpen !== 'undefined' && campSupplyOpen) || (typeof npcArrangeMode !== 'undefined' && npcArrangeMode) || dialogueState || elevatorMenuOpen || supplyShopOpen || backpackOpen || mapTransitioning
    || visible('sentryMenu') || visible('groundMenu') || visible('buildbar') || visible('teamEditPanel') || visible('squadStatusPanel')
    || (typeof tpadOpen !== 'undefined' && tpadOpen) || (typeof bestiaryOpen !== 'undefined' && bestiaryOpen) || (typeof pcDesktopOpen !== 'undefined' && pcDesktopOpen) || (G && G.selType) || assigning;   // 怪物圖鑑、2F 電腦桌面
  if (busy) return;
  e.preventDefault(); if (!(typeof openTPadSettings === 'function' && openTPadSettings())) openSettings();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => window.addEventListener('keydown', openSettingsOnEsc));
else window.addEventListener('keydown', openSettingsOnEsc);
