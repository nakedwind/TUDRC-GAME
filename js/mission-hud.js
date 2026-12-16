/* ===== 畫面左上「目前任務」那行字（文字、說明都在 data/mission-hud.js 的 MISSION_HUD；🖥️ UI 編輯器選「目前任務文字」就能改）=====
   ・跟著進度換字：戰鬥地圖照核心有沒有打完、有沒有封住的捷運入口、有沒有徹底控制；應變中心照 js/missions.js 的 missionHudInfo。
   ・發光：任務一換（包括剛進地圖、剛讀檔）亮幾下；同一個任務停太久（暫停不算）再亮一次。
     亮幾下、多久再亮、放大多少、光的顏色、說明卡片幾秒收起：UI 編輯器裡調（存在 data/ui-layout.js 的 fx，js/ui-layout.js 的 uiFx 讀）。
   ・點一下任務文字：下面展開說明卡片（#missionDetail）；再點一次、按 Esc、點別的地方、或過幾秒就收起來。
   ・T-Pad 的「目前任務」也用這裡的 missionHudLine（js/tpad.js、js/tpad-missions.js）。
   ・js/game.js 的 updateHud 每幀呼叫 updateMissionHud。
*/
let missionHudNow = null;          // 現在顯示的那一筆 { key, main, sub, detail }
let missionHudShownKey = '';       // 上次畫上去的（換了才改 DOM、才發光）
let missionHudIdle = 0, missionHudLastT = 0;   // 同一個任務待了幾秒（暫停、切到別的分頁不算）
let missionDetailTimer = 0;
const MISSION_HUD_UIEDIT = /[?&]uiedit=1(&|$)/.test(location.search);   // UI 編輯器預覽：說明卡片一直開著，才選得到、調得到

// 文字裡的 {item}、{zone}、{who} 換成實際的名稱
function missionHudFill(text, vars) {
  return String(text || '').replace(/\{(\w+)\}/g, (all, k) => vars[k] != null ? vars[k] : all);
}
// 這一區的名稱：有任務就用任務名稱（例如「Y25區地下街」），沒有就用地圖名稱、拿掉前面的編號（「02. 」「02-a. 」）
function missionHudZone() {
  const m = MAP && missionOfMap(MAP.id);
  return m ? missionName(m) : String((MAP && MAP.name) || '這一區').replace(/^[\w-]+\.\s*/, '');
}
// 這張地圖的代號加「區」：從任務名稱或地圖名稱抓開頭的英文字母＋數字（「02-a. Z62區-地下街」→「Z62區」）；抓不到＝空字串
function missionHudArea() {
  const m = MAP && missionOfMap(MAP.id);
  const name = String((m ? missionName(m) : '') + ' ' + ((MAP && MAP.name) || '')).replace(/^[\w-]+\.\s*/, '');
  const code = name.match(/[A-Za-z]+\d+/);
  return code ? code[0].toUpperCase() + '區' : '';
}
// 負責報告的人（住院時換成代為報告的人，js/missions.js）
const missionHudWho = () => brieferHospitalized() ? standInName() : brieferName();
// 這張地圖上還封著的捷運入口（js/mrt-locks.js；設成「不用鑰匙」的一開始就是開的）
const missionHudSealedExits = () => ((G && G.mrtLocks) || []).filter(l => l.cfg.kind === 'exit' && !l.open);
// 地圖上有沒有營地（營地被打壞就沒有了）
const missionHudHasCamp = () => !!(G && G.obstacles && G.obstacles.some(o => o.isBase && o.hp > 0));

// 戰鬥地圖現在是哪個階段（對應 MISSION_HUD.combat 的名字）
function missionHudCombatStage() {
  if (G.baseLostT > 0) return { key: 'campLost' };
  if (!G.cores.length) return { key: 'explore' };
  const camp = missionHudHasCamp();
  if (!G.coreClearShown) {
    if (G.cores.every(c => c.dead)) return { key: 'hold' };   // 核心都破了但還沒結算：最終關卡波次、老鼠王還沒結束（js/core-clear.js 的 checkCoreClear）
    return { key: camp ? 'cores' : 'coresNoCamp' };
  }
  const sealed = missionHudSealedExits();
  if (sealed.length) {
    const ready = sealed.find(l => (supplyInventory.get(mrtLockItem(l)) || 0) >= mrtLockNeed(l));   // 身上的道具夠解開其中一個
    const lock = ready || sealed[0];
    return { key: G.fullControl ? 'fullUnseal' : ready ? 'unseal' : 'findKey', mainKey: ready ? 'unseal' : 'findKey', item: mrtLockItemName(lock), camp };
  }
  return { key: G.fullControl ? 'full' : 'cleanup', camp };
}
// UI 編輯器預覽：編輯器把還沒存檔的文字和選到的階段傳過來（js/mission-text-editor.js），這裡照著顯示；{ } 代號用範例的名稱
let missionHudPreview = null;   // 選到的階段，例如 'combat.cores'；null＝照遊戲現在的狀況
function missionHudPreviewInfo() {
  const [group, key] = missionHudPreview.split('.'), C = MISSION_HUD.combat, def = group === 'common' ? C.cores : MISSION_HUD[group][key] || {};
  const next = nextMission() || {}, vars = { item: '異質鑰匙', zone: group === 'base' ? next.name || 'Y25區地下街' : missionHudZone(), area: missionHudArea() || 'Y25區', who: key === 'reportStandIn' ? standInName() : brieferName(), sick: brieferName(), what: '下一個任務', ride: metroRideHint() };
  const main = key === 'fullUnseal' ? C.unseal.main : def.main;
  return { key: 'preview', main: missionHudFill(main, vars), sub: missionHudFill(def.sub, vars), detail: missionHudFill(def.detail, vars) };
}
function missionHudPreviewText(data, stage) {
  for (const k of Object.keys(data)) MISSION_HUD[k] = data[k];
  missionHudPreview = stage; missionHudShownKey = '';   // 清掉＝強制重新寫上去
  updateMissionHud();
}
// 現在要顯示的任務：{ key, main, sub, detail }
function missionHudInfoNow() {
  if (missionHudPreview) return missionHudPreviewInfo();   // UI 編輯器正在改某個階段的文字：固定顯示那個階段
  if (MAP_SAFE) {
    const info = missionHudInfo() || { key: 'rest' }, def = MISSION_HUD.base[info.key] || {};   // js/missions.js
    const vars = { who: missionHudWho(), sick: brieferName(), ...info.vars }, main = missionHudFill(def.main, vars);
    return { key: 'base:' + info.key + ':' + main, main, sub: '', detail: missionHudFill(def.detail, vars) };
  }
  const st = missionHudCombatStage(), C = MISSION_HUD.combat, def = C[st.key] || C.cores;
  const vars = { item: st.item || '異質鑰匙', zone: missionHudZone(), area: missionHudArea(), who: missionHudWho() };
  const main = def.main != null ? def.main : (C[st.mainKey] || {}).main;   // ④-a：大字照有沒有道具
  const detail = st.camp === false && def.detailNoCamp ? def.detailNoCamp : def.detail;
  return { key: 'combat:' + st.key + ':' + vars.item, main: missionHudFill(main, vars), sub: missionHudFill(def.sub || '', vars), detail: missionHudFill(detail, vars) };
}
// 整行字（T-Pad 的目前任務用）：「大字｜小字」
function missionHudLine() {
  const m = missionHudNow || missionHudInfoNow();
  return m.main + (m.sub ? '｜' + m.sub : '');
}

// 第一次用到時：任務文字裡面放大字、小字、說明卡片（說明卡片放在任務文字裡面，UI 編輯器移動任務文字時一起跟著走）
function missionHudBuild(el) {
  if (el.dataset.built) return;
  el.dataset.built = '1';
  el.innerHTML = '<span class="mission-prefix"></span><span class="mission-main"></span> <span class="mission-secondary"></span>' +
    '<div id="missionDetail" class="hidden" role="note"><b></b><p></p><small></small></div>';
  el.title = '點一下看詳細說明';
  el.addEventListener('click', e => {
    if (MISSION_HUD_UIEDIT) return;
    e.stopPropagation();
    toggleMissionDetail();
  });
}
function missionDetailOpen() { const d = document.getElementById('missionDetail'); return !!d && !d.classList.contains('hidden'); }
function closeMissionDetail() {
  const d = document.getElementById('missionDetail'); if (!d || MISSION_HUD_UIEDIT) return;
  d.classList.add('hidden'); clearTimeout(missionDetailTimer);
  document.getElementById('missionText').classList.remove('mh-open');
}
function toggleMissionDetail() {
  const d = document.getElementById('missionDetail'); if (!d) return;
  if (missionDetailOpen()) { closeMissionDetail(); return; }
  missionDetailFill();
  d.classList.remove('hidden'); sfx('menu');
  document.getElementById('missionText').classList.add('mh-open');   // 疊在隊員欄上面
  clearTimeout(missionDetailTimer);
  missionDetailTimer = setTimeout(closeMissionDetail, uiFx('missionDetail', 'detailSec') * 1000);   // 幾秒收起：UI 編輯器「目前任務的說明卡片」的效果
}
function missionDetailFill() {
  const d = document.getElementById('missionDetail'); if (!d || !missionHudNow) return;
  d.querySelector('b').textContent = missionHudLine();
  d.querySelector('p').textContent = missionHudNow.detail || '';
  d.querySelector('small').textContent = MISSION_HUD.common.text.close;
}
// 發光：重新播一次動畫（亮幾下、每下幾秒：UI 編輯器「目前任務文字」的效果，js/ui-layout.js 的 uiFx；放大多少、光的顏色是 CSS 變數，也在那裡調）
function missionHudGlow(el) {
  missionHudIdle = 0;
  el.style.setProperty('--mh-glow-n', uiFx('mission', 'glowPulses'));
  el.style.setProperty('--mh-glow-sec', uiFx('mission', 'glowSec') + 's');
  el.classList.remove('mh-glow'); void el.offsetWidth; el.classList.add('mh-glow');
}

// 每幀（js/game.js 的 updateHud）：換字、計時、該亮就亮
function updateMissionHud() {
  const el = document.getElementById('missionText'); if (!el) return;
  missionHudBuild(el);
  const now = performance.now(), dt = missionHudLastT ? Math.min(1, (now - missionHudLastT) / 1000) : 0;
  missionHudLastT = now;
  missionHudNow = missionHudInfoNow();
  const key = (MAP && MAP.id) + '|' + missionHudNow.key;   // 換地圖也算換任務（剛進地圖、讀檔都會亮一次）
  if (key !== missionHudShownKey) {
    missionHudShownKey = key;
    el.querySelector('.mission-prefix').textContent = MISSION_HUD.common.text.prefix;
    el.querySelector('.mission-main').textContent = missionHudNow.main;
    const sub = el.querySelector('.mission-secondary');
    sub.textContent = missionHudNow.sub ? '| ' + missionHudNow.sub : '';
    if (missionDetailOpen() || MISSION_HUD_UIEDIT) missionDetailFill();
    if (!MISSION_HUD_UIEDIT) missionHudGlow(el);
    return;
  }
  const busy = paused || !G.running || document.hidden || mapTransitioning;   // 暫停、還在標題畫面、切到別的分頁：不算時間
  if (!busy) missionHudIdle += dt;
  if (missionHudIdle >= uiFx('mission', 'idleMinutes') * 60) missionHudGlow(el);
}

// 按 Esc：說明卡片開著就先收起來（不要同時打開設定）
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !missionDetailOpen() || MISSION_HUD_UIEDIT) return;
  e.preventDefault(); e.stopImmediatePropagation(); closeMissionDetail();
}, true);
// 點任務文字以外的地方：收起說明卡片（點擊照常生效）
document.addEventListener('pointerdown', e => {
  if (missionDetailOpen() && !e.target.closest('#missionText')) closeMissionDetail();
}, true);
// UI 編輯器按「▶ 預覽效果」：播一次發光（js/ui-layout.js 轉過來的）
window.addEventListener('uiFxPreview', e => { const el = document.getElementById('missionText'); if (el && e.detail === 'mission') missionHudGlow(el); });
// UI 編輯器預覽：說明卡片一直開著
if (MISSION_HUD_UIEDIT) {
  const pin = () => { const el = document.getElementById('missionText'); if (!el) return; missionHudBuild(el); document.getElementById('missionDetail').classList.remove('hidden'); el.classList.add('mh-open'); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pin); else pin();
}
