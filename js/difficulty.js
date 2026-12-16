// ============================================================
//  四段難度（寶寶／簡單／普通／困難）：開新遊戲時的選難度畫面、寶寶和簡單難度的原地復活、設定選單顯示／切換目前難度
//  ・數值（每段難度的倍率）在 data/monsters.js 的 DIFFICULTY_SETTINGS_DEFAULT，「怪物編輯器 → 🎚️ 難度」調
//  ・讀數值、玩家選了哪一段：js/monster-data.js 的 difficultyValue／currentDifficultyId
//  ・選好的難度怎麼存進新遊戲：js/new-game.js（開新遊戲時呼叫這裡的 pickDifficulty）
//  ・開新遊戲時選；之後可以在設定選單的「🎚️ 難度」分頁切換（只能在基地裡、獎金領完才能換）
//  要在 js/defeat-aid.js 之後載入：原地復活要包在 lose 最外層，站起來就不算戰敗
// ============================================================

// ---- 選難度畫面（開新遊戲時跳出來）----
// text：原本確認框要說的話（會重設哪些東西）；onPick(id)：選好了；按取消或 Esc 就什麼都不做
function pickDifficulty(text, onPick) {
  if (document.querySelector('.difficulty-pick')) return;
  const wrap = document.createElement('div');
  wrap.className = 'difficulty-pick';
  const card = document.createElement('div');
  card.className = 'difficulty-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'difficultyPickTitle');
  const title = document.createElement('h2'); title.id = 'difficultyPickTitle'; title.textContent = (typeof difficultyText === 'function' ? difficultyText('title') : '選擇難度');
  const info = document.createElement('p'); info.className = 'difficulty-info'; info.textContent = text;
  const list = document.createElement('div'); list.className = 'difficulty-options';
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } };
  for (const level of DIFFICULTY_LEVELS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'difficulty-option difficulty-' + level.id;
    const icon = document.createElement('img'); icon.className = 'difficulty-icon'; icon.src = 'images/ui/difficulty/' + level.id + '.png'; icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong'); name.textContent = level.name;
    const desc = document.createElement('small'); desc.textContent = level.desc;
    b.append(icon, name, desc);
    b.addEventListener('click', () => { close(); onPick(level.id); });
    list.append(b);
  }
  const note = document.createElement('p'); note.className = 'difficulty-note'; note.textContent = (typeof difficultyText === 'function' ? difficultyText('note') : '之後回到基地，可以在設定選單的「🎚️ 難度」分頁隨時換難度。');   // 文字在怪物編輯器「🎚️ 難度 → 📝 畫面文字」改
  const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'difficulty-cancel'; cancel.textContent = (typeof difficultyText === 'function' ? difficultyText('cancel') : '取消');
  cancel.addEventListener('click', close);
  card.append(title, info, list, note, cancel);
  wrap.append(card);
  wrap.addEventListener('click', ev => { if (ev.target === wrap) close(); });   // 點旁邊的空白處＝取消
  (document.getElementById('wrap') || document.body).append(wrap);
  document.addEventListener('keydown', onKey, true);
  const normal = list.querySelector('.difficulty-normal'); if (normal) normal.focus();
}
window.pickDifficulty = pickDifficulty;
// 怪物編輯器「👁️ 預覽選難度畫面」：網址帶 previewMonsters=1&difficultyPick=1 時，一打開就跳出選難度畫面（選了什麼都不會動存檔）
try {
  const q = new URLSearchParams(location.search);
  if (q.get('previewMonsters') === '1' && q.get('difficultyPick') === '1') {
    const t = k => difficultyText(k);
    setTimeout(() => pickDifficulty(t('infoTitle') + t('infoReset'), () => {}), 300);
  }
} catch (_) {}

// ---- 寶寶、簡單難度：每一場倒下時原地站起來（次數看難度設定的 revives）----
// 次數、站起來回幾成血在難度設定的 revives／reviveHp；站起來後 DIFFICULTY_REVIVE_GRACE 秒內怪物的直接攻擊打不到（js/combat-feel.js 的受傷無敵）
// 復活動畫（2026-12-16 nakedwind 定）：先播跟陣亡一樣的倒下動畫、戰場定格、畫面變暗 →
//   倒地後躺 reviveWait 秒 → 全身發光 reviveGlow 秒（畫面亮回來）→ 白光中站起來 reviveRise 秒 → 戰場恢復、可以動
//   三個秒數在難度設定裡（data/monsters.js 的 DIFFICULTY_SETTINGS_DEFAULT，「怪物編輯器 → 🎚️ 難度」改）
//   畫法在 js/render.js 的 drawPlayerRevive／drawPlayerReviveGlow
const DIFFICULTY_REVIVE_GRACE = 2;
// 從倒下開始，各段在第幾秒（倒地＝PLAYER_DEATH.stagger＋fall）
function difficultyReviveTimes() {
  const landed = PLAYER_DEATH.stagger + PLAYER_DEATH.fall;
  const glow = landed + difficultyValue('reviveWait'), rise = glow + difficultyValue('reviveGlow');
  return { landed, glow, rise, end: rise + difficultyValue('reviveRise') };
}
function difficultyTryRevive(cause) {
  if (typeof G === 'undefined' || !G || G.over || !G.player || MAP_SAFE) return false;
  if (typeof practiceOn === 'function' && practiceOn()) return false;
  const max = difficultyValue('revives'), used = G.difficultyRevived || 0;
  if (!(max > used)) return false;
  G.difficultyRevived = used + 1;
  // 倒下：跟陣亡一樣戰場定格、播倒下動畫、畫面慢慢變暗（js/game.js 的 lose）；但不跳結算畫面，時間到了發光站起來
  const wasRunning = G.running;
  G.over = true; G.running = false; setPaused(false);
  const run = G, death = G.playerDeath = { at: performance.now(), revive: true };
  updateHUD();   // HUD 的 HP 先顯示 0
  G.cameraShakeT = 0; shakeAmt = 0;
  const shade = document.getElementById('screenShade');
  shade.classList.add('player-dying');
  const T = difficultyReviveTimes(), still = () => G === run && G.playerDeath === death;   // 中途回到標題、換地圖：就不要再動它
  const hazard = difficultyReviveHazard(G.player, cause);
  setTimeout(() => {   // 開始發光：畫面亮回來，播一聲
    if (!still()) return;
    shade.classList.remove('player-dying');
    if (hazard) difficultyReviveToCamp(G.player);
    sfx('sootheEnd');
  }, T.glow * 1000);
  setTimeout(() => {   // 站好了：戰場恢復
    if (!still()) return;
    G.playerDeath = null; G.over = false; G.running = wasRunning;
    difficultyFinishRevive(max, hazard);
  }, T.end * 1000);
  return true;
}
// 發光站起來之後：回血、短暫無敵、跳提示
function difficultyFinishRevive(max, hazard) {
  const p = G.player, maxhp = p.maxhp || (typeof PLAYER !== 'undefined' ? PLAYER.hp : 100);
  p.hp = Math.max(1, Math.round(maxhp * difficultyValue('reviveHp')));
  p.hurtGraceT = Math.max(p.hurtGraceT || 0, DIFFICULTY_REVIVE_GRACE);
  p.hitT = 0;
  const left = max - G.difficultyRevived;
  flash('🌱 重新站起來了！', p.x, p.y - 80, '#8fe3a8', 1.6);
  systemNotice((currentDifficulty() || {}).name + '難度：部隊長' + (hazard ? '回到營地' : '') + '重新站起來了' + (left > 0 ? '（這場還能再站起來 ' + left + ' 次）' : '（這場不能再站起來了）'));
  updateHUD();
}
// 倒在深水裡、捷運軌道上：原地站起來馬上又會倒，改成回營地站起來（開始發光時搬過去，在營地發光站起來）
function difficultyReviveHazard(p, cause) {
  return !!(p.drowning || (p.poolFall && p.poolFall.phase === 'struggle') || /溺水|列車/.test(cause || ''));
}
function difficultyReviveToCamp(p) {
  const [x, y] = playerSpawnPos();
  p.x = x; p.y = y; p.moving = false; p.drowning = false; p.poolFall = null; p.trackJump = null;
  updateCamera();
}
const difficultyBaseLose = lose;
lose = function (reason, cause) {
  if (G && G.playerDeath && G.playerDeath.revive) return;   // 正在播復活動畫：同一瞬間別的傷害又叫一次倒下，不理它
  if (reason === 'player' && difficultyTryRevive(cause)) return;
  return difficultyBaseLose.apply(this, arguments);
};

// ---- 設定選單的「🎚️ 難度」分頁：顯示目前難度，也可以中途切換 ----
// 只能在基地（應變中心）裡換：戰場上的怪物血量、攻擊力是出生時就算好的，打到一半換會一半舊一半新
// 還有沒領的 BOSS 獎金／區域獎勵時不能換：獎金是領的時候才乘難度倍率，先領完才公平
function difficultyChangeBlocked() {
  if (typeof MAP_SAFE === 'undefined' || !MAP_SAFE || (typeof MAP_STORY !== 'undefined' && MAP_STORY)) return '要回到基地（應變中心）才能換難度';
  if (typeof practiceOn === 'function' && practiceOn()) return '訓練室裡不能換難度';
  const pending = (typeof bossBountiesPending === 'function' && bossBountiesPending().length) || (typeof zoneRewardsPending === 'function' && zoneRewardsPending().length);
  if (pending) return '還有獎金沒領，先找' + (typeof brieferName === 'function' ? brieferName() : '通訊員') + '領完再換難度';
  return '';
}
function setDifficulty(id) {
  if (!DIFFICULTY_LEVELS.some(l => l.id === id) || id === currentDifficultyId()) return;
  const why = difficultyChangeBlocked();
  if (why) { if (typeof systemNotice === 'function') systemNotice(why, true); if (typeof sfx === 'function') sfx('error'); return; }
  const lv = DIFFICULTY_LEVELS.find(l => l.id === id);
  if (!confirm('把難度換成「' + lv.name + '」？\n' + lv.desc + '\n\n下一場戰鬥開始套用，之後隨時可以在這裡換回來。')) return;
  try { localStorage.setItem(DIFFICULTY_CHOICE_KEY, id); } catch (error) { alert('無法儲存難度：' + error.message); return; }
  if (typeof rescaleBossDamage === 'function') rescaleBossDamage();   // BOSS 招式傷害照新難度重算（js/monster-data.js）
  renderDifficultySetting();
  if (typeof systemNotice === 'function') systemNotice('難度已換成：' + lv.icon + ' ' + lv.name);
  if (typeof sfx === 'function') sfx('blip');
}
// 設定選單「🎚️ 難度」分頁：三張大卡片（跟開新遊戲的選難度畫面同一套樣式），目前的難度亮起來
// 每次打開設定都重畫一次，卡片能不能按跟著現在在哪裡
function renderDifficultySetting() {
  const box = document.getElementById('difficultySetting');
  if (!box) return;
  box.textContent = '';
  const now = currentDifficultyId(), why = difficultyChangeBlocked();
  for (const level of DIFFICULTY_LEVELS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'difficulty-option difficulty-' + level.id;
    const icon = document.createElement('img'); icon.className = 'difficulty-icon'; icon.src = 'images/ui/difficulty/' + level.id + '.png'; icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong'); name.textContent = level.name;
    const desc = document.createElement('small'); desc.textContent = level.desc;
    b.append(icon, name, desc);
    if (level.id === now) {
      b.classList.add('active'); b.setAttribute('aria-pressed', 'true');
      const tag = document.createElement('em'); tag.className = 'difficulty-current'; tag.textContent = '目前難度'; b.append(tag);
    } else { b.setAttribute('aria-pressed', 'false'); b.disabled = !!why; }
    b.addEventListener('click', () => setDifficulty(level.id));
    box.append(b);
  }
  const hint = document.getElementById('difficultyWhy');   // 不能換的原因直接寫出來
  if (hint) { hint.textContent = why ? '⚠️ ' + why : ''; hint.hidden = !why; }
}
// 設定選單每次重畫（js/save.js 的 renderSettings：打開設定、T-Pad 裡的設定頁都會呼叫）時，難度按鈕也跟著重畫
if (typeof renderSettings === 'function') {
  const difficultyBaseRenderSettings = renderSettings;
  renderSettings = function () { const r = difficultyBaseRenderSettings.apply(this, arguments); renderDifficultySetting(); return r; };
}
window.addEventListener('DOMContentLoaded', renderDifficultySetting);

// ---- 新手區（教學）倒下：結算畫面只能「重新挑戰」，還可以順便換難度（2026-12-16 nakedwind 定）----
// ・不回應變中心：大按鈕改成「🔁 重新挑戰」，按下去整張新手區重來（js/missions.js 的 onOverlayButton 先問 newbieRetryPending）
// ・結算畫面裡放四張難度卡片（跟設定選單的「🎚️ 難度」同一套樣式），點一下選好，按重新挑戰時才換過去
// ・營地被摧毀也一樣重新挑戰
let newbieRetryPick = null;   // 這次選的難度（null＝沒換）
const newbieRetryPending = () => isNewbieMap() && G && G.over && !G.won && !MAP_SAFE;
const difficultyBaseLoseOverlay = loseOverlay;
loseOverlay = function (...args) {
  const r = difficultyBaseLoseOverlay.apply(this, args);
  ovBtn.hidden = false;   // 全新玩家（還沒有存檔）從開始畫面進來時，這顆大按鈕被藏起來過（js/new-game.js）：倒下畫面一定要看得到
  if (!isNewbieMap()) return r;
  newbieRetryPick = null;
  ovBtn.textContent = '🔁 重新挑戰';
  const box = document.getElementById('ov-text');
  const wrap = document.createElement('div'); wrap.className = 'newbie-retry';
  const tip = document.createElement('p'); tip.className = 'newbie-retry-tip'; tip.textContent = '覺得太難或太簡單？可以順便換難度再挑戰一次：';
  const list = document.createElement('div'); list.className = 'difficulty-options difficulty-setting';
  const draw = () => {
    list.textContent = '';
    const now = newbieRetryPick || currentDifficultyId();
    for (const level of DIFFICULTY_LEVELS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'difficulty-option difficulty-' + level.id + (level.id === now ? ' active' : '');
      b.setAttribute('aria-pressed', level.id === now ? 'true' : 'false');
      const icon = document.createElement('img'); icon.className = 'difficulty-icon'; icon.src = 'images/ui/difficulty/' + level.id + '.png'; icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
      const name = document.createElement('strong'); name.textContent = level.name;
      b.append(icon, name);
      if (level.id === currentDifficultyId()) { const tag = document.createElement('em'); tag.className = 'difficulty-current'; tag.textContent = '目前難度'; b.append(tag); }
      b.addEventListener('click', () => { newbieRetryPick = level.id === currentDifficultyId() ? null : level.id; sfx('blip'); draw(); });
      list.append(b);
    }
  };
  draw();
  wrap.append(tip, list);
  if (box) box.append(wrap);
  const stay = document.getElementById('coreStay'); if (stay) stay.classList.add('hidden');   // 只能重新挑戰
  return r;
};
// 按「重新挑戰」：有選別的難度就先換過去，再把新手區整張重來（怪物照新難度重新生）
function newbieRetry() {
  if (newbieRetryPick && DIFFICULTY_LEVELS.some(l => l.id === newbieRetryPick)) {
    try { localStorage.setItem(DIFFICULTY_CHOICE_KEY, newbieRetryPick); } catch (_) {}
    rescaleBossDamage();
    const lv = DIFFICULTY_LEVELS.find(l => l.id === newbieRetryPick);
    setTimeout(() => systemNotice('難度已換成：' + lv.icon + ' ' + lv.name), 600);
  }
  newbieRetryPick = null;
  redeployCombat(MAP.id); keepBattleMoney();
}
