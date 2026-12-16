// ============================================================
//  溫特的 SP＝理智
//  ・SP 不會自己恢復，只有喝杏仁水（背包／E 鍵）才會恢復。換地圖、重新整理也不會補滿（會記住剩多少）。
//  ・SP 低於 grayFrom（80）開始，SP 越低遊戲畫面越灰、越暗（只有地圖畫面，介面不會變灰；角色頭上的對話泡泡、互動提示也不會變灰）。
//  ・SP 低於 heartbeatBelow（60）時，聽得到自己的心跳聲；SP 越低越大聲。
//  ・SP 低於 weirdBelow（50）時，偶爾有怪聲；SP 越低越大聲、越頻繁。
//  ・SP 低於 swayBelow（40）時開始頭暈：視線不規則地繞圈飄。越低越嚴重。
//  ・SP 低於 ghostBelow（40）時，畫面出現殘影（上一刻的畫面淡淡地留著、稍微錯開）。越低越濃。
//  ・每個效果都是「剛低於門檻時很輕，SP 歸零時最重」。
//  ・溫特站在全黑的地方（黑暗蓋住溫特身體 darkCover＝90% 以上）時，SP 每秒少 darkDrain（1）。手電筒、照明頭盔、燈光照到就不會。
//  ・數值都在下面的 SANITY。
// ============================================================
const SANITY = {
  autoRegen: false,    // SP 會不會自己慢慢恢復（false＝只有杏仁水能恢復）
  grayFrom: 80,        // SP 低於這個值就開始變灰、變暗
  grayMax: 0.5,      // SP 歸零時灰到什麼程度（0＝不灰、1＝完全黑白）
  dimMax: 0.15,        // SP 歸零時畫面暗多少
  swayBelow: 40,       // SP 低於這個值才開始頭暈搖晃
  swayPx: 5,           // SP 歸零時，視線最多飄幾像素
  swayDeg: 0,          // SP 歸零時，畫面最多歪幾度（0＝不歪；之前試過 0.6）
  lurchEvery: null,    // 每隔幾秒來「一陣暈」（SP 越低越頻繁）；null＝關掉（之前試過 [2.2, 4.5]）
  focusPulse: 0,       // 忽遠忽近的幅度（畫面縮放）；0＝關掉（之前試過 0.015）
  ghostBelow: 40,      // SP 低於這個值出現殘影
  ghostAlpha: 0.25,    // SP 歸零時殘影有多濃（0～1）
  ghostShift: 5,       // 殘影錯開幾像素
  heartbeatBelow: 60,  // SP 低於這個值開始聽到心跳聲
  weirdBelow: 50,      // SP 低於這個值開始偶爾聽到怪聲
  heartbeatVolume: 2.6,    // SP 歸零時心跳聲的音量倍率（剛低於 60 時大約是這個的 1/4）；音檔本身很小聲（最大只有 34%），2.6 倍≈滿格
  heartbeatEvery: 5.6,    // 心跳音檔多久重播一次（音檔約 5.7 秒，接著播就不會斷）
  weirdVolume: 0.5,       // SP 歸零時怪聲的音量
  weirdEvery: [20, 50],    // 怪聲每隔幾秒出現一次（剛低於 weirdBelow 時）；SP 越低越頻繁，歸零時約是一半
  warnText: '……頭好暈。得喝點杏仁水才行。',   // 剛低於 swayBelow 時，溫特說的話
  darkDrain: 1,        // 站在全黑的地方：SP 每秒少多少
  darkCover: 0.9,      // 黑暗蓋住溫特身體多少以上才算「全黑」（0～1）
  darkDelay: 1,        // 要連續待在全黑的地方幾秒才開始扣 SP、說台詞（避免剛進地圖照明還沒算好就誤判）
  darkText: '……太黑了，待在這裡真不舒服。',   // 第一次走進全黑的地方時，溫特說的話（每張地圖一次）
};
const SP_STORE = 'tudrc_sp_v1';
let sanitySP = null;   // 記住的 SP（換地圖時帶過去）
try { const v = Number(localStorage.getItem(SP_STORE)); if (localStorage.getItem(SP_STORE) !== null && Number.isFinite(v)) sanitySP = v; } catch (_) {}
let sanitySavedAt = 0, sanityWarned = false;

// 換地圖前（game.js 的 newGame 一開始呼叫，這時 G 還是舊地圖的）：記住目前的 SP
// 艾德林帶隊時，下方的 SP 條是艾德林自己的 SP（記在 js/guide-sp.js 的 guideSPRecords），溫特的 SP 不動
const spOwner = (who = G && G.player && G.player.char) => who && who !== 'winter' && typeof TYPES !== 'undefined' && TYPES[who] && typeof guideSPRecords !== 'undefined' ? who : null;
function syncSanitySP() {   // 把現在的 SP 記到對的人身上（換地圖、接續戰場時）
  const who = spOwner(); if (who) { guideSPRecords[who] = G.guide; if (typeof saveGuideSP === 'function') saveGuideSP(); } else sanitySP = G.guide;
}
function rememberSanitySP() {
  if (typeof G === 'undefined' || !G || !Number.isFinite(G.guide)) return;
  if (spOwner()) { syncSanitySP(); return; }
  sanitySP = G.guide;
  try { localStorage.setItem(SP_STORE, String(Math.round(sanitySP * 10) / 10)); } catch (_) {}
}
// 載入地圖後（game.js 的 newGame 呼叫）：把記住的 SP 帶進這張地圖，不要補滿
function restoreSanitySP() {
  if (!G) return;
  const who = spOwner();
  if (who) {   // 艾德林帶隊：用他自己的 SP 上限和剩下的 SP
    G.guideMax = guideSPMax(who);
    G.guide = Math.max(0, Math.min(G.guideMax, guideSPRecords[who] ?? G.guideMax));
    sanityWarned = G.guide < SANITY.swayBelow; return;
  }
  if (sanitySP == null) sanitySP = G.guide;
  G.guide = Math.max(0, Math.min(G.guideMax, sanitySP));
  sanityWarned = G.guide < SANITY.swayBelow;   // 本來就很低：不要一進地圖就再說一次
}
// 0（SP 滿）～1（SP 歸零）
const sanityCalm = () => (typeof equipCalm === 'function' ? 1 - equipCalm() : 1);   // 降噪耳機：影響變輕（js/equipment.js）
const sanityLoss = () => (G && G.guideMax ? Math.max(0, Math.min(1, 1 - G.guide / G.guideMax)) : 0);

// 頭暈（render.js 在畫世界之前呼叫）：
//  1. 視線繞著小圈不規則地飄（圈的大小、速度一直在變）
//  2. 一陣一陣的暈：突然往一邊歪過去，再慢慢回正
//  3. 忽遠忽近，像對不到焦
// 畫面會稍微放大，邊緣才不會露出空白。
let sanityLurch = { at: -99, side: 1, next: 0 };
function applySanitySway(ctx, cv) {
  if (!G || G.guide >= SANITY.swayBelow) return;
  const k = Math.min(1, (SANITY.swayBelow - G.guide) / SANITY.swayBelow) * sanityCalm(), t = performance.now() / 1000;
  // 1. 不規則繞圈
  const orbitR = SANITY.swayPx * k * (.55 + .45 * Math.sin(t * .37));
  const orbitA = t * 1.6 + Math.sin(t * .53) * 1.8;
  let dx = Math.cos(orbitA) * orbitR, dy = Math.sin(orbitA) * orbitR * .7;
  // 2. 一陣暈：0.3 秒內歪過去，之後約 1.5 秒慢慢回正
  if (SANITY.lurchEvery && t >= sanityLurch.next) {
    const [a, b] = SANITY.lurchEvery;
    sanityLurch = { at: t, side: Math.random() < .5 ? -1 : 1, next: t + b - (b - a) * k + Math.random() };
  }
  const lt = t - sanityLurch.at, f = !SANITY.lurchEvery ? 0 : lt < .3 ? Math.sin(lt / .3 * Math.PI / 2) : Math.exp(-(lt - .3) * 2.2);
  dx += sanityLurch.side * f * SANITY.swayPx * 1.3 * k;
  dy += f * SANITY.swayPx * .4 * k;
  const rot = (sanityLurch.side * f + Math.sin(t * .7) * .25) * SANITY.swayDeg * k * Math.PI / 180;
  // 3. 忽遠忽近
  const zoom = 1 + .045 * k + Math.sin(t * 2.1 + Math.sin(t * .8)) * SANITY.focusPulse * k;
  const cx = cv.width / 2, cy = cv.height / 2;
  ctx.translate(cx + dx, cy + dy); ctx.rotate(rot); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
}
// 殘影（game.js 每畫完一幀呼叫）：把上一刻的畫面淡淡疊上來、稍微錯開，再記住這一刻的畫面
let sanityGhostCv = null;
function sanityAfterDraw() {
  const cv = document.getElementById('cv'); if (!cv || !G) return;
  if (G.guide >= SANITY.ghostBelow) { sanityGhostCv = null; return; }
  if (!sanityGhostCv || sanityGhostCv.width !== cv.width || sanityGhostCv.height !== cv.height) {
    sanityGhostCv = document.createElement('canvas'); sanityGhostCv.width = cv.width; sanityGhostCv.height = cv.height;
    sanityGhostCv.getContext('2d').drawImage(cv, 0, 0);
    return;
  }
  const k = Math.min(1, (SANITY.ghostBelow - G.guide) / SANITY.ghostBelow) * sanityCalm(), t = performance.now() / 1000;
  const c = cv.getContext('2d'), sx = Math.cos(t * 1.9) * SANITY.ghostShift * (.5 + .5 * k), sy = Math.sin(t * 1.3) * SANITY.ghostShift * .5 * k;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = SANITY.ghostAlpha * (.4 + .6 * k);
  c.drawImage(sanityGhostCv, sx, sy);   // 上一刻的畫面（本身也帶著更早的殘影，會拖出一串）
  c.restore();
  const g = sanityGhostCv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(cv, 0, 0);
}

// 現在要灰、暗到什麼程度（CSS 濾鏡字串；不用變灰＝空字串）
function sanityGrayFilter() {
  if (typeof G === 'undefined' || !G) return '';
  const loss = (SANITY.grayFrom > 0 ? Math.max(0, Math.min(1, (SANITY.grayFrom - G.guide) / SANITY.grayFrom)) : 0) * sanityCalm();
  return loss > .005 ? `grayscale(${(loss * SANITY.grayMax).toFixed(3)}) brightness(${(1 - loss * SANITY.dimMax).toFixed(3)})` : '';
}
// 遊戲世界畫完、還沒畫頭上的泡泡和互動提示之前呼叫（js/render.js）：只把已經畫好的地圖、角色變灰變暗。
// 之後才畫的對話泡泡、提示框維持原本的顏色，在池核（SP 會掉）跟在應變中心看起來一樣
let sanityGrayCv = null;
// 做法：直接在畫面上疊兩層顏色——「飽和度」混合疊一層灰（褪色）、「相乘」混合疊一層淺灰（變暗）。
// 以前是把整張畫面複製到另一張畫布、再套 grayscale/brightness 濾鏡畫回來：每一幀都很吃顯示卡，SP 一低於 80 遊戲就掉幀
function sanityGrayWorld(ctx) {
  if (typeof G === 'undefined' || !G) return;
  const loss = (SANITY.grayFrom > 0 ? Math.max(0, Math.min(1, (SANITY.grayFrom - G.guide) / SANITY.grayFrom)) : 0) * sanityCalm();
  if (loss <= .005) return;
  const cv = ctx.canvas, W = cv.width, H = cv.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none';
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = Math.min(1, loss * SANITY.grayMax); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);   // 褪色（跟 grayscale 一樣的程度）
  const v = Math.round(255 * (1 - loss * SANITY.dimMax));
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; ctx.fillRect(0, 0, W, H);   // 變暗（跟 brightness 一樣的程度）
  ctx.restore();
}

// 每一幀：記住 SP、低理智提示（變灰在 sanityGrayWorld）
(function sanityLoop() {
  requestAnimationFrame(sanityLoop);
  const cv = document.getElementById('cv'); if (!cv || typeof G === 'undefined' || !G) return;
  const sp = G.guide;
  if (cv.style.filter) cv.style.filter = '';   // 變灰改在畫面裡做（sanityGrayWorld），不再整張畫布套濾鏡：頭上的泡泡、互動提示才不會一起變灰
  const spWho = spOwner();
  if (spWho) { if (guideSPRecords[spWho] !== sp) { guideSPRecords[spWho] = sp; if (performance.now() - sanitySavedAt > 1000) { sanitySavedAt = performance.now(); if (typeof saveGuideSP === 'function') saveGuideSP(); } } }
  else if (sanitySP !== sp) {
    sanitySP = sp;
    if (performance.now() - sanitySavedAt > 1000) { sanitySavedAt = performance.now(); try { localStorage.setItem(SP_STORE, String(Math.round(sp * 10) / 10)); } catch (_) {} }
  }
  sanitySounds(sp);
  if (sp < SANITY.swayBelow && !sanityWarned && G.player) {
    sanityWarned = true;
    if (typeof systemNotice === 'function') systemNotice(playerName() + '的理智正在下降', true);
    if (typeof flash === 'function') flash(SANITY.warnText, G.player.x, G.player.y - 60, '#c9b8ff', 3);
  } else if (sp >= SANITY.swayBelow + 5) sanityWarned = false;
})();
// ---- 站在全黑的地方：SP 慢慢下降（game.js 的 update 每幀呼叫）----
// 在溫特身體範圍（立繪那一塊）均勻取 5×5 個點，看有幾個點落在黑暗裡（沒被任何光照到）。
function playerDarkCover() {
  const p = G && G.player; if (!p || typeof LIGHT === 'undefined' || !LIGHT.enabled || typeof isLit !== 'function') return 0;
  const size = (typeof PLAYER !== 'undefined' && PLAYER.drawSize) || 48, w = size * .5, top = p.y - size + 18 + size * .15, bottom = p.y + 14;
  let dark = 0, n = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const x = p.x - w / 2 + w * i / 4, y = top + (bottom - top) * j / 4;
    n++; if (!isLit(x, y)) dark++;
  }
  return dark / n;
}
let darkDrainNoticeFor = null, darkStayFor = null, darkStayT = 0;
function updateDarkDrain(dt) {
  const p = G && G.player;
  if (!p || MAP_SAFE || G.over || !G.running || p.hp <= 0 || G.guide <= 0) { darkStayT = 0; return; }
  if (typeof practiceOn === 'function' && practiceOn()) { darkStayT = 0; return; }   // 訓練室不算
  if (mothPlayerAloft()) { darkStayT = 0; return; }   // 被人面蝶后抓在空中：只算牠吸走的 SP（js/moth-boss.js 的 mbSapSp），不再加上黑暗的
  if (darkStayFor !== G) { darkStayFor = G; darkStayT = 0; }
  if (playerDarkCover() < SANITY.darkCover) { darkStayT = 0; return; }
  // 照明是畫面繪製時才算的（js/render.js 的 draw），剛進地圖、劇情剛結束的頭幾幀還是舊的：連續待在黑暗裡超過 darkDelay 秒才算
  darkStayT += dt; if (darkStayT < SANITY.darkDelay) return;
  G.guide = Math.max(0, G.guide - SANITY.darkDrain * dt);
  if (darkDrainNoticeFor !== G) { darkDrainNoticeFor = G; if (typeof flash === 'function') flash(SANITY.darkText, p.x, p.y - 60, '#c9b8ff', 3); }
  if (typeof updateHUD === 'function' && Math.floor(G.guide + SANITY.darkDrain * dt) !== Math.floor(G.guide)) updateHUD();   // 每少 1 點更新一次畫面
}
// 心跳聲、怪聲（每一幀檢查）：SP 越低越大聲，怪聲也越常出現
// HP 低於 LOW_HP_FX.hp（js/render.js，畫面閃紅光的時候）也會聽到心跳；兩種情況共用同一個心跳，不會疊兩層
let sanityBeatAt = 0, sanityWeirdAt = 0;
const lowHpHeartbeat = () => typeof LOW_HP_FX !== 'undefined' && !MAP_SAFE && G.player && !G.over && G.player.hp > 0 && G.player.hp < LOW_HP_FX.hp;
function sanitySounds(sp) {
  const now = performance.now() / 1000, lowHp = lowHpHeartbeat(), lowSp = sp < SANITY.heartbeatBelow;
  if (!G.player || (!lowSp && !lowHp) || (typeof mapTransitioning !== 'undefined' && mapTransitioning)) { sanityBeatAt = 0; sanityWeirdAt = 0; return; }
  const k = Math.min(1, Math.max(0, (SANITY.heartbeatBelow - sp) / SANITY.heartbeatBelow)), level = (.25 + .75 * k) * sanityCalm();
  if (now >= sanityBeatAt) {
    sanityBeatAt = now + SANITY.heartbeatEvery;
    const vol = Math.max(lowSp ? SANITY.heartbeatVolume * level : 0, lowHp ? LOW_HP_FX.heartbeat : 0);   // 低血量的心跳不受降噪耳機影響
    SFX.play('heartbeat', vol, 'sanity-heartbeat');
  }
  if (sp >= SANITY.weirdBelow) { sanityWeirdAt = 0; return; }   // 怪聲只在 SP 低於 weirdBelow 時出現
  const kw = Math.min(1, (SANITY.weirdBelow - sp) / SANITY.weirdBelow), levelW = (.25 + .75 * kw) * sanityCalm();
  if (!sanityWeirdAt) sanityWeirdAt = now + 2 + Math.random() * 3;   // 剛低於門檻：幾秒後第一聲
  else if (now >= sanityWeirdAt) {
    SFX.play('weirdNoise', SANITY.weirdVolume * levelW, 'sanity-weird');
    const [a, b] = SANITY.weirdEvery, shrink = 1 - .5 * kw;
    sanityWeirdAt = now + (a + Math.random() * (b - a)) * shrink;
  }
}
window.addEventListener('beforeunload', () => { try { if (sanitySP != null) localStorage.setItem(SP_STORE, String(sanitySP)); } catch (_) {} });
