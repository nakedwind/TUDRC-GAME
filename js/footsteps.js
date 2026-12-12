/* ===== 腳步聲：走路時循環播放，安全場景和戰鬥場景用不同的聲音 =====
   架構整理階段 5 從 js/game.js 原封不動搬過來（內容沒改）。
   在 塔防原型.html 裡緊接在 js/game.js 後面（第 11 層開頭）：可以用到 game.js 的東西（例如畫布 cv）；
   game.js 和其他檔案在遊戲進行中才呼叫這裡的功能。 */

// ---- 腳步聲（走路時循環播放；安全場景=footsteps02、戰鬥場景=footsteps01）----
//   MAP_FOOTSTEPS：某張地圖改用別的腳步聲（填音效編輯器裡的音效名稱；音檔、音量都在音效編輯器改）
//     walk＝平常走路、water＝走在淺水裡（坐救生圈划水也算）
const MAP_FOOTSTEPS = {
  map_mv1bzur4: { walk: 'FootstepEcho', water: 'WalkOnWater' },   // 04. 池核：腳步回音、走在水中
  'map_89aacb92-4b89-47ec-a76b-0908972d3fdf': { walk: 'FootstepEcho', water: 'WalkOnWater' },   // W118區 地下水池：跟池核一樣
  'map_w118_deep_test': { walk: 'FootstepEcho', water: 'WalkOnWater' },   // W118區 超深水區（魚頭王測試）：跟 W118 一樣
};
const FOOT = { audio: null, file: '', gain: 'footsteps' };
// 音效編輯器裡某個音效的音檔路徑（只用第一個音檔；沒有就回傳空字串）
function footSoundFile(name) {
  const it = typeof SFX !== 'undefined' && SFX.list ? SFX.list().find(s => s.name === name) : null;
  const f = it && it.file, one = Array.isArray(f) ? f[0] : f && typeof f === 'object' ? (f.files || [])[0] : f;
  return typeof one === 'string' && one ? 'Sound effects/' + one : '';
}
// 現在要播哪個腳步聲：{ file：音檔、gain：用哪個音效的音量倍率 }
function footstepWant(p) {
  const cfg = typeof MAP !== 'undefined' && MAP && !MAP_SAFE && MAP_FOOTSTEPS[MAP.id];
  if (cfg) {
    const wet = p && (p.swimRing || (typeof wadeInfo === 'function' && wadeInfo(p, 'char')));   // 在水裡（js/water.js）
    const name = wet ? cfg.water : cfg.walk;
    if (FOOT.cache?.name !== name) FOOT.cache = { name, file: footSoundFile(name) };
    if (FOOT.cache.file) return { file: FOOT.cache.file, gain: name };
  }
  return { file: MAP_SAFE ? 'Sound effects/環境/腳步/footsteps02.mp3' : 'Sound effects/環境/腳步/footsteps01.mp3', gain: 'footsteps' };
}
function updateFootsteps(menuOpen = false) {
  const p = G && G.player;
  const walking = !!(p && p.moving && !p.sitting && G.running && !G.over && !paused && !menuOpen);   // 選單開著時玩家停住，p.moving 會停在 true
  if (!FOOT.audio) { FOOT.audio = new Audio(); FOOT.audio.loop = true; FOOT.audio.volume = 0.5; }
  const a = FOOT.audio;
  const want = footstepWant(p);
  if (FOOT.file !== want.file) { FOOT.file = want.file; FOOT.gain = want.gain; const playing = !a.paused; a.src = want.file; if (playing) a.play().catch(() => {}); }   // 換腳步聲（例如走進水裡）：馬上換
  a.volume = Math.min(1, 0.5 * SFX.volume / 0.35 * SFX.gainOf(FOOT.gain));   // 跟著設定裡的音效音量＋音效編輯器的倍率
  a.muted = !SFX.enabled;                       // 跟著設定裡的靜音
  if (walking) { if (a.paused) a.play().catch(() => {}); }
  else if (!a.paused) a.pause();
}
