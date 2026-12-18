// ============================================================
//  結局：打倒最終 BOSS、搭上紫黑色列車之後
//  1. 列車開走、畫面變黑 → 照常記下勝利、任務完成、獎勵（js/game.js 的 win），但不跳結算畫面
//  2. 換成「車廂」畫面：左邊是列車車廂（可以走來走去、坐下），右邊壓黑跑工作人員名單；隊員有的坐著、有的站著走動，頭上冒泡泡閒聊
//     右上角「跳過」直接回應變中心；名單跑完也會回應變中心
//  3. 回到應變中心：艾德林走過來說話（伏筆：那條蛇真的死了嗎？）→ 說完可以自由走動 →「全部地圖控制成功」成就 → 天然風的感謝視窗
//
//  要改的東西在哪裡：
//  ・名單文字、時間、感謝視窗的字：🚇 結局編輯器（結局編輯器.html）→ data/ending.js（ENDING_DATA）
//  ・隊員在車廂說的話：對話編輯器 → 每位隊員的「結局（最後的列車）」（endingTrain）
//  ・艾德林回中心說的話：對話編輯器 → 艾德林「報告任務（通訊員）」的「結局：回到應變中心」（endingReturn）
//  ・結局音樂：音效編輯器「音樂」分類的 endingMusic
//  ・成就：成就編輯器的「全部地圖控制成功」（stat：allControlled）
//  ・車廂素材：images/捷運車站/final-mrt-train-car-middle-bg.png（車廂，960×200）、final-mrt-train-door.png（車門，120×120）
// ============================================================

// 車廂圖裡各個東西的位置（車廂圖的像素；圖換了要跟著量）
const FE_CAR = {
  img: 'images/捷運車站/final-mrt-train-car-middle-bg.png?v=fend1',
  doorImg: 'images/捷運車站/final-mrt-train-door.png?v=fend1',
  w: 672, h: 200,                       // 車廂畫多長：車廂圖原本 960 寬，只取左邊 672（7 成，剛好兩排座椅＋兩個車門），不壓扁
  cars: 1, gap: 36,                     // 只有一節車廂（就是車廂圖那麼大，不能走到別節）；改 2 以上會接成好幾節，中間是 gap 寬的連結通道
  benches: [11, 347], benchW: 196,      // 藍色座椅的左邊 x、寬度（圖上第三排 687 在 w 外面，不用）
  seatsPerBench: 4,                     // 一排坐幾個人（角色比座墊寬，6 格坐 4 個人剛好）
  seatY: 124,                           // 坐下時腳的位置（座墊下緣）
  doors: [221, 557],                    // 車門洞（圖上透明的地方）左邊 x（圖上第三個 897 在 w 外面，不用）
  doorX: -3, doorY: 15,                 // 車門圖要往左上移多少才對準門洞（車門圖四周有透明邊）
  floorTop: 140, floorBot: 190,         // 站著時腳可以踩的範圍（灰色地板）
  charSize: 64,                         // 角色畫多大（車廂圖的像素）
  sitDrop: 4,                           // 坐著的人往下畫幾像素（讓屁股貼在座墊上）
  viewH: .78,                           // 車廂高度佔畫面高度的比例
};
const FE = { on: false };
const feRand = (a, b) => a + Math.random() * (b - a);
const feCfg = () => (typeof ENDING_DATA !== 'undefined' ? ENDING_DATA : {});
const feWorldW = () => FE_CAR.cars * FE_CAR.w + (FE_CAR.cars - 1) * FE_CAR.gap;
const feCarX = k => k * (FE_CAR.w + FE_CAR.gap);
// 右邊跑名單的黑幕（.fe-credits 的漸層）開始變暗的地方，換成車廂裡的 x：溫特、隊員不能走到比這更右邊（不然會走進黑幕裡看不到）
// 照畫面上實際量到的位置算，名單寬度、畫面大小改了也會跟著變；鏡頭照「走到最右邊時」的位置算
const FE_DARK_PAD = 26;   // 再留多少空間（車廂圖的像素，約半個人寬）：整個人都在亮的地方
function feMaxX() {
  const WW = feWorldW(), cv = FE.cv, panel = FE.panel;
  if (!cv || !panel || !cv.clientWidth) return WW - 10;
  const sr = cv.getBoundingClientRect(), dark = panel.getBoundingClientRect().left - sr.left;   // 黑幕左緣，離車廂畫面左邊幾 px
  const s = sr.height * FE_CAR.viewH / FE_CAR.h, W = sr.width;   // 跟 feDraw 一樣的縮放（這裡用 CSS 像素）
  const camX = WW * s < W ? (WW * s - W) / 2 : WW * s - W;
  return Math.max(60, Math.min(WW - 10, (camX + dark) / s - FE_DARK_PAD));
}
function finalEndingOn() { return !!FE.on; }   // 音樂、白噪音看這個停下來（js/music.js、js/boss-music.js、js/ambience.js）

// ---- 接上原本的流程 ----
// 列車開走後（js/final-collapse.js 的 finalEscapeRide）照常打贏（核心全破的結算，js/core-clear.js 呼叫 win）：
// 勝利次數、任務完成、獎勵都照記，只是結算畫面收起來，改演車廂
if (typeof win === 'function') {
  const feBaseWin = win;
  win = function (...args) {
    const r = feBaseWin.apply(this, args);
    // 搭上列車、畫面黑掉之後：先照一般關卡跳結算畫面（黑幕還在後面），大按鈕改成「繼續」，按了才演車廂
    if (typeof G !== 'undefined' && G && G.finalFight && G.finalFight.phase === 'escaped' && !FE.on) {
      FE.pendingEnd = true;
      if (typeof ovBtn !== 'undefined' && ovBtn) ovBtn.textContent = '繼續';
      // 列車開走的黑幕（#mapTransition，z-index 30）比結算畫面（#overlay，20）高：先把結算畫面抬到黑幕上面，背景就是全黑
      if (typeof overlay !== 'undefined' && overlay) overlay.style.zIndex = '31';
    }
    return r;
  };
}
// 結算畫面按「繼續」：接結局車廂（不直接回應變中心；車廂演完才回去，js/missions.js 的 onOverlayButton）
if (typeof onOverlayButton === 'function') {
  const feBaseBtn = onOverlayButton;
  onOverlayButton = function (...args) {
    if (FE.pendingEnd && !FE.on) { FE.pendingEnd = false; if (typeof sfx === 'function') sfx('button'); finalEndingStart(); return true; }
    return feBaseBtn.apply(this, args);
  };
}
// 回到應變中心時艾德林先說結局的台詞，再接原本要報告的獎金、任務（js/missions.js 的 missionDialogueLines）
if (typeof missionDialogueLines === 'function') {
  const feBaseLines = missionDialogueLines;
  missionDialogueLines = function (actor) {
    if (FE.talkPending && actor && typeof isBriefer === 'function' && isBriefer(actor)) {
      FE.talkPending = false;
      return [...feReturnLines(), ...(feBaseLines(actor) || [])];
    }
    return feBaseLines(actor);
  };
}
const feReturnLines = () => (typeof dialogueLines === 'function' && dialogueLines((typeof MISSION_BASE !== 'undefined' && MISSION_BASE.briefer) || 'eldrin', 'endingReturn')) || [];

// ---- 開始：搭建車廂畫面 ----
// 看過結局（T-Pad 的「回憶」可以重看）：跟著這份存檔走（js/new-game.js 的 progressKeys：開新遊戲會清掉、存檔欄位會一起存），順便記下那次車廂裡有哪些隊員，重看時照一樣的人
const FE_SEEN_STORE = 'tudrc_ending_seen_v1';
function finalEndingSeen() { try { return JSON.parse(localStorage.getItem(FE_SEEN_STORE) || 'null'); } catch (_) { return null; } }
// replay＝從 T-Pad 回憶重看：演完（或按跳過）就收起來、回到原本的地方，不回應變中心、不跳成就和感謝視窗
function finalEndingStart(opts = {}) {
  if (FE.on) return;
  if (typeof hideOverlay === 'function') hideOverlay();
  if (typeof exitResultMode === 'function') exitResultMode();
  if (typeof overlay !== 'undefined' && overlay) overlay.style.zIndex = '';   // 結算畫面的高度改回來
  const cfg = feCfg(), replay = !!opts.replay, seen = finalEndingSeen();
  Object.assign(FE, { on: true, replay, t: 0, finishing: false, keys: {}, chatT: 2.5, camX: null, bumps: [], bumpWait: null, last: performance.now() });
  if (replay) { FE.wasPaused = typeof paused !== 'undefined' && paused; if (typeof paused !== 'undefined') paused = true; }   // 重看時後面的遊戲先停住
  feBuildDom();
  feSetupActors(replay && seen && Array.isArray(seen.mates) ? seen.mates : null);
  if (!replay) try { localStorage.setItem(FE_SEEN_STORE, JSON.stringify({ at: Date.now(), mates: FE.mates.map(m => m.type) })); } catch (_) {}
  FE.raf = requestAnimationFrame(feLoop);
  feMusicStart();
  // 列車開走時的黑幕收起來（下面已經是一開始全黑、慢慢淡入的車廂）
  if (typeof mrtRideFade === 'function') mrtRideFade(false);
  if (typeof keys !== 'undefined') Object.keys(keys).forEach(k => { keys[k] = false; });
  FE.endAt = (cfg.fadeIn ?? 1.6) + (cfg.creditsTime ?? 80) + (cfg.creditsHold ?? 3);
}

function feBuildDom() {
  feStyle();
  const wrap = document.getElementById('wrap') || document.body;
  const box = FE.box = document.createElement('div');
  box.id = 'feOverlay';
  box.innerHTML = '<div class="fe-stage"><canvas></canvas>'
    + '<div class="fe-hint">WASD／方向鍵 走動　Shift 跑　Space 坐下／站起來、和隊員說話</div></div>'
    + '<div class="fe-credits"><div class="fe-roll"></div></div>'
    + '<button class="fe-skip" type="button">跳過 ⏭</button>';
  wrap.appendChild(box);
  FE.cv = box.querySelector('canvas'); FE.g = FE.cv.getContext('2d');
  FE.roll = box.querySelector('.fe-roll'); FE.panel = box.querySelector('.fe-credits');
  box.querySelector('.fe-skip').addEventListener('click', e => { e.currentTarget.blur(); feFinish(); });
  FE.roll.innerHTML = feCreditsHtml();
  if (!FE.carImg) { FE.carImg = new Image(); FE.carImg.src = FE_CAR.img; FE.doorImg = new Image(); FE.doorImg.src = FE_CAR.doorImg; }
}
const feEsc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function feCreditsHtml() {
  const cast = () => {   // 登場角色：data/characters.js 裡的每一個人（溫特排第一）
    const all = typeof CHARACTERS !== 'undefined' ? Object.entries(CHARACTERS) : [];
    return all.sort((a, b) => (b[1].kind === 'player') - (a[1].kind === 'player')).map(([, c]) => c.name).filter(Boolean);
  };
  return (feCfg().credits || []).map(it => {
    if (it.gap) return '<div class="fe-gap"></div>';
    if (it.title) return '<div class="fe-title">' + feEsc(it.title) + '</div>';
    if (it.sub) return '<div class="fe-sub">' + feEsc(it.sub) + '</div>';
    const names = it.cast ? cast() : (it.names || []);
    return '<div class="fe-block"><div class="fe-role">' + feEsc(it.role || '') + '</div>'
      + names.map(n => '<div class="fe-name">' + feEsc(n) + '</div>').join('') + '</div>';
  }).join('');
}
function feStyle() {
  if (document.getElementById('feStyle')) return;
  const st = document.createElement('style'); st.id = 'feStyle';
  st.textContent = `
#feOverlay { position:absolute; inset:0; z-index:29; background:#000; border-radius:18px; overflow:hidden; }
/* 車廂畫布：往右延伸到名單底下，被名單左邊的漸層慢慢蓋黑（不是一塊銳利的黑塊） */
#feOverlay .fe-stage { position:absolute; left:0; top:0; bottom:0; right:22%; }
#feOverlay canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }
/* 名單：左邊約三分之一是透明→黑的漸層（蓋在車廂右端上面），字放在右邊全黑的地方 */
#feOverlay .fe-credits { position:absolute; right:0; top:0; bottom:0; width:40%; z-index:1; pointer-events:none; overflow:hidden;
  background:linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,.55) 14%, rgba(0,0,0,.9) 26%, #000 34%); }
#feOverlay .fe-roll { position:absolute; left:30%; right:0; top:0; text-align:center; color:#e8e4d8; font-family:"Microsoft JhengHei", sans-serif; will-change:transform; }
#feOverlay .fe-title { font-size:26px; font-weight:bold; letter-spacing:2px; margin:10px 0; color:#ffe7a8; }
#feOverlay .fe-sub { font-size:14px; color:#9aa3ad; margin-bottom:8px; letter-spacing:1px; }
#feOverlay .fe-gap { height:90px; }
#feOverlay .fe-block { margin:0 0 46px; }
#feOverlay .fe-role { font-size:13px; color:#8fd3ff; letter-spacing:3px; margin-bottom:10px; }
#feOverlay .fe-name { font-size:19px; line-height:1.7; }
#feOverlay .fe-skip { position:absolute; top:14px; right:14px; z-index:3; padding:7px 14px; border-radius:999px; border:1px solid rgba(255,255,255,.35);
  background:rgba(10,14,20,.72); color:#fff; font:bold 14px "Microsoft JhengHei", sans-serif; cursor:pointer; }
#feOverlay .fe-skip:hover { background:rgba(40,60,80,.9); }
#feOverlay .fe-hint { position:absolute; left:0; right:0; bottom:12px; text-align:center; color:rgba(255,255,255,.6); font:13px "Microsoft JhengHei", sans-serif; pointer-events:none; }
#feThanks { position:absolute; inset:0; z-index:33; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.55); border-radius:18px; animation:feIn .4s ease; }
#feThanks .fe-card { width:min(460px, calc(100% - 40px)); padding:26px 28px 22px; border-radius:16px; background:linear-gradient(160deg,#1c2533,#111823);
  border:1px solid rgba(143,211,255,.45); box-shadow:0 18px 50px rgba(0,0,0,.6); color:#e8eef5; text-align:center; font-family:"Microsoft JhengHei", sans-serif; }
#feThanks .fe-from { font-size:13px; color:#8fd3ff; letter-spacing:2px; margin-bottom:6px; }
#feThanks h2 { margin:0 0 14px; font-size:28px; color:#ffe7a8; }
#feThanks p { margin:0 0 20px; font-size:15px; line-height:1.8; white-space:pre-line; color:#c9d3de; }
#feThanks button { padding:9px 22px; border-radius:999px; border:0; background:#ffd479; color:#3b2304; font:bold 15px "Microsoft JhengHei", sans-serif; cursor:pointer; }
@keyframes feIn { from { opacity:0; } to { opacity:1; } }`;
  document.head.appendChild(st);
}

// ---- 角色：溫特＋這次出勤的隊員 ----
function feSetupActors(mateTypes) {   // mateTypes：重看時照上次車廂裡的隊員（沒有就用這場最後在場上的）
  const cfg = feCfg();
  FE.seats = [];
  for (let k = 0; k < FE_CAR.cars; k++) for (const b of FE_CAR.benches) for (let i = 0; i < FE_CAR.seatsPerBench; i++)
    FE.seats.push({ x: feCarX(k) + b + FE_CAR.benchW / FE_CAR.seatsPerBench * (i + .5), y: FE_CAR.seatY, by: null,
    });
  const me = typeof PLAYER_CHARACTER !== 'undefined' ? PLAYER_CHARACTER : 'winter';
  const actor = (id, set) => ({ id, set, x: 0, y: FE_CAR.floorTop + 6, dir: 'front', moving: false, anim: 0, blinkWait: 1 + Math.random() * 3, blinkTime: -1, seat: null, say: null, sayT: 0 });
  // 溫特一開始坐在第一節車廂中間那排
  const p = FE.p = actor(me, typeof playerSprites !== 'undefined' ? playerSprites : null);
  feSit(p, FE.seats[FE_CAR.seatsPerBench + 1]);
  // 隊員：這場最後在場上的哨兵、嚮導（倒下的也一起，回程路上醒過來了）
  const types = [...new Set(mateTypes || (G.towers || []).map(t => t.type))].filter(type => type !== me && typeof sentrySprites !== 'undefined' && sentrySprites[type]
    && typeof CHARACTERS !== 'undefined' && CHARACTERS[type] && ['sentinel', 'guide'].includes(CHARACTERS[type].kind));
  FE.mates = types.map(type => Object.assign(actor(type, sentrySprites[type]), { type, mode: 'stand', t: feRand(2, 8), deck: [] }));
  const nSit = Math.round(FE.mates.length * (cfg.sitRatio ?? .55));
  const near = FE.seats.filter(s => !s.by && s.x <= feMaxX()).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
  FE.mates.forEach((m, i) => {
    if (i < nSit) {   // 坐著：挑溫特附近的空位（隔一個位子，不會全部擠在一起）
      const s = near.filter(x => !x.by)[Math.min(near.filter(x => !x.by).length - 1, Math.floor(Math.random() * 4))];
      if (s) { feSit(m, s); m.mode = 'sit'; m.t = feRand(8, 18); feDoze(m); return; }
    }
    m.x = Math.max(20, Math.min(feMaxX(), p.x + feRand(-260, 420)));
    m.y = feRand(FE_CAR.floorTop + 4, FE_CAR.floorBot - 4);
    m.dir = ['front', 'left', 'right'][Math.floor(Math.random() * 3)];
    if (Math.random() < .5) feWander(m);
  });
}
function feSit(a, seat) {
  if (!seat || seat.by) return false;
  if (a.seat) a.seat.by = null;
  seat.by = a; a.seat = seat; a.x = seat.x; a.y = seat.y; a.dir = 'front'; a.moving = false;   // 跟基地坐椅子一樣：正面的人直接移到椅子上（不換圖、不壓扁）
  return true;
}
function feStand(a) {
  if (!a.seat) return;
  a.seat.by = null; a.seat = null; a.dir = 'front'; a.sleep = false; a.y = FE_CAR.floorTop + 6;
}
function feWander(m) {
  m.mode = 'walk'; m.goSeat = null;
  m.tx = Math.max(16, Math.min(feMaxX(), m.x + feRand(-300, 300)));
  m.ty = feRand(FE_CAR.floorTop + 4, FE_CAR.floorBot - 4);
}
function feMateStep(m, dt) {
  m.t -= dt;
  if (m.mode === 'walk') {
    const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy);
    if (d < 2) {
      m.moving = false;
      if (m.goSeat) { const s = m.goSeat; m.goSeat = null; s.by = null; if (feSit(m, s)) { m.mode = 'sit'; m.t = feRand(10, 22); feDoze(m, .5); return; } }
      m.mode = 'stand'; m.t = feRand(4, 10); m.dir = 'front'; return;
    }
    const sp = 32 * dt, k = Math.min(1, sp / d);
    m.x += dx * k; m.y += dy * k; m.moving = true; m.anim += dt;
    m.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
    return;
  }
  if (m.t > 0 || m.sayT > 0) return;   // 說話中先別走開
  if (m.mode === 'sit') {
    if (m.sleep) { if (Math.random() < .15) m.sleep = false; m.t = feRand(10, 20); return; }   // 睡著的人：大多繼續睡，偶爾自己醒來
    if (Math.random() < .35) { feStand(m); m.mode = 'stand'; feWander(m); } else { m.t = feRand(8, 16); feDoze(m, .4); }
    return;
  }
  const r = Math.random(), free = FE.seats.filter(s => !s.by && s.x <= feMaxX()).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
  if (r < .3 && free && Math.abs(free.x - m.x) < 500) {   // 走去坐空位（先佔位，別人不會搶）
    m.mode = 'walk'; free.by = m; m.goSeat = free; m.tx = free.x; m.ty = FE_CAR.floorTop + 2;
  } else if (r < .75) feWander(m);
  else { m.t = feRand(3, 7); m.dir = ['front', 'left', 'right'][Math.floor(Math.random() * 3)]; }
}
// 坐著的隊員打瞌睡：照 data/ending.js 的 sleepChance（🚇 結局編輯器）的機率睡著，閉上眼睛、頭上飄 ZZZ；mul＝機率再打幾折
function feDoze(m, mul = 1) {
  if (m.seat && Math.random() < (feCfg().sleepChance ?? .3) * mul) { m.sleep = true; m.say = null; m.sayT = 0; }
}
// 隊員說一句（台詞輪流抽，全部說過一輪才會重複）
function feSay(m) {
  if (!m.deck.length) {
    const lines = (typeof dialogueLines === 'function' && dialogueLines(m.type, 'endingTrain')) || [];
    m.deck = lines.slice().sort(() => Math.random() - .5);
    if (m.deck.length > 1 && m.deck[m.deck.length - 1] === m.lastLine) m.deck.unshift(m.deck.pop());
  }
  const line = m.deck.pop(); if (!line) return false;
  m.say = line; m.lastLine = line; m.sayT = feCfg().sayTime ?? 4.2;
  return true;
}
function feChatStep(dt) {
  for (const m of FE.mates) if (m.sayT > 0) { m.sayT -= dt; if (m.sayT <= 0) m.say = null; }
  FE.chatT -= dt;
  if (FE.chatT > 0) return;
  const gap = feCfg().chatGap || [3.5, 7];
  FE.chatT = feRand(gap[0], gap[1]);
  const idle = FE.mates.filter(m => !(m.sayT > 0) && !m.sleep).sort(() => Math.random() - .5);   // 睡著的不說話
  for (const m of idle) if (feSay(m)) break;
}

// ---- 溫特：走動、坐下 ----
function feNearSeat() {
  const p = FE.p; if (p.y > FE_CAR.floorTop + 26) return null;
  let best = null, bd = 26;
  for (const s of FE.seats) if (!s.by && s.x <= feMaxX() && Math.abs(s.x - p.x) < bd) { bd = Math.abs(s.x - p.x); best = s; }
  return best;
}
function feNearMate() {
  const p = FE.p; let best = null, bd = 48;
  for (const m of FE.mates) { const d = Math.hypot(m.x - p.x, (m.y - p.y) * 1.5); if (d < bd) { bd = d; best = m; } }
  return best;
}
function feInteract() {
  const p = FE.p;
  if (p.seat) { feStand(p); if (typeof sfx === 'function') sfx('blip'); return; }
  const seat = feNearSeat(), mate = feNearMate();
  if (seat && (!mate || Math.abs(seat.x - p.x) <= Math.abs(mate.x - p.x))) { feSit(p, seat); if (typeof sfx === 'function') sfx('blip'); return; }
  if (mate) {   // 找隊員說話：轉過來說一句
    if (!mate.seat && mate.mode !== 'walk') mate.dir = mate.x > p.x ? 'left' : 'right';   // 站著的轉頭看溫特（坐著的維持正面）
    if (mate.mode === 'walk') { mate.mode = 'stand'; mate.moving = false; mate.goSeat && (mate.goSeat.by = null); mate.goSeat = null; mate.dir = mate.x > p.x ? 'left' : 'right'; }
    mate.t = Math.max(mate.t, 3);
    if (mate.sleep) mate.sleep = false;   // 睡著的被溫特叫醒，醒來說一句
    if (feSay(mate) && typeof sfx === 'function') sfx('blip');
  }
}
function fePlayerStep(dt) {
  const p = FE.p, K = FE.keys;
  const dx = (K.right ? 1 : 0) - (K.left ? 1 : 0), dy = (K.down ? 1 : 0) - (K.up ? 1 : 0);
  if (!dx && !dy) { p.moving = false; return; }
  if (p.seat) feStand(p);
  const cfg = feCfg(), sp = (K.shift ? cfg.runSpeed ?? 170 : cfg.walkSpeed ?? 110) * dt, len = Math.hypot(dx, dy);
  p.x = Math.max(10, Math.min(feMaxX(), p.x + dx / len * sp));   // 右邊到黑幕前就停（feMaxX）
  p.y = Math.max(FE_CAR.floorTop, Math.min(FE_CAR.floorBot, p.y + dy / len * sp * .8));
  p.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
  p.moving = true; p.anim += dt * (K.shift ? 1.5 : 1);
}
const FE_KEYMAP = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', shift: 'shift' };
function feKey(e) {
  if (!FE.on && !FE.thanksOpen) return;
  const k = (e.key || '').toLowerCase();
  if (FE.thanksOpen) {   // 感謝視窗開著：Space／Enter／Esc 關掉，其他按鍵不動到遊戲
    if (e.type === 'keydown' && [' ', 'enter', 'escape'].includes(k)) { e.preventDefault(); feCloseThanks(); }
    e.stopImmediatePropagation(); return;
  }
  e.stopImmediatePropagation();
  if (e.target instanceof HTMLButtonElement && (k === ' ' || k === 'enter')) return;   // 按鈕上按 Enter／空白鍵照常按下去
  e.preventDefault();
  if (FE.finishing) return;
  const down = e.type === 'keydown';
  if (FE_KEYMAP[k]) FE.keys[FE_KEYMAP[k]] = down;
  if (down && !e.repeat && (k === ' ' || k === 'enter')) feInteract();
}
window.addEventListener('keydown', feKey, true);
window.addEventListener('keyup', feKey, true);
window.addEventListener('blur', () => { if (FE.keys) FE.keys = {}; });

// ---- 每一幀 ----
function feLoop(now) {
  if (!FE.on) return;
  const dt = Math.min(.05, (now - FE.last) / 1000); FE.last = now;
  FE.t += dt;
  if (!FE.finishing) {
    fePlayerStep(dt);
    for (const m of FE.mates) feMateStep(m, dt);
    feChatStep(dt);
  }
  for (const a of [FE.p, ...FE.mates]) if (typeof updateBlink === 'function') updateBlink(a, dt);
  feShakeStep(dt);
  feFootStep();
  feDraw();
  feCreditsStep();
  if (FE.t >= FE.endAt) feFinish();
  FE.raf = requestAnimationFrame(feLoop);
}
// ---- 溫特走路的腳步聲：跟遊戲一樣循環播（安全場景那個 footsteps02），停下來、坐下就停；按住 Shift 跑步時播快一點 ----
// 音量跟著設定裡的音效音量＋音效編輯器「footsteps」的倍率（跟 js/footsteps.js 的 updateFootsteps 一樣）
function feFootStep() {
  const p = FE.p, walking = !!(p && p.moving && !p.seat && !FE.finishing);
  if (!FE.foot) { if (!walking) return; FE.foot = new Audio('Sound effects/環境/腳步/footsteps02.mp3'); FE.foot.loop = true; }
  const a = FE.foot;
  if (typeof SFX !== 'undefined') { a.volume = Math.min(1, 0.5 * SFX.volume / 0.35 * (SFX.gainOf ? SFX.gainOf('footsteps') : 1)); a.muted = !SFX.enabled; }
  a.playbackRate = FE.keys && FE.keys.shift ? 1.35 : 1;
  if (walking) { if (a.paused) a.play().catch(() => {}); }
  else if (!a.paused) a.pause();
}
// ---- 列車晃動：一直輕輕左右上下晃，偶爾經過鐵軌接縫「喀噔」上下震一下（連震兩下） ----
// 數值在 data/ending.js 的 shake（🚇 結局編輯器「時間與數值」）：沒寫就用這裡的預設
const FE_SHAKE_DEFAULT = { sway: 1.2, bump: 3.5, bumpEvery: [2.5, 6] };
const feShakeCfg = () => Object.assign({}, FE_SHAKE_DEFAULT, feCfg().shake || {});
function feShakeStep(dt) {
  const C = feShakeCfg(), ev = C.bumpEvery || FE_SHAKE_DEFAULT.bumpEvery;
  if (FE.bumpWait == null) FE.bumpWait = feRand(ev[0], ev[1]);
  FE.bumpWait -= dt;
  if (FE.bumpWait <= 0) {   // 經過接縫：前輪、後輪各震一下
    const k = feRand(.7, 1.25);
    FE.bumps.push({ t: 0, a: C.bump * k }, { t: -.2, a: C.bump * k * .7 });
    FE.bumpWait = feRand(ev[0], ev[1]);
  }
  for (const b of FE.bumps) b.t += dt;
  FE.bumps = FE.bumps.filter(b => b.t < .6);
}
// 現在畫面要偏移多少（車廂圖的像素）：x＝左右、y＝上下
function feShakeOffset() {
  const C = feShakeCfg(), t = FE.t, w = C.sway;
  let x = (Math.sin(t * 1.3) * .6 + Math.sin(t * 3.7 + 1) * .25) * w;   // 車身左右慢慢晃
  let y = (Math.sin(t * 2.1) * .5 + Math.sin(t * 5.3) * .2 + Math.sin(t * 11.7) * .08) * w;   // 上下輕微起伏＋細碎的震
  for (const b of FE.bumps || []) if (b.t > 0) y += -b.a * Math.exp(-b.t * 9) * Math.sin(b.t * 38);   // 喀噔：往上彈一下再很快停下來
  return { x, y };
}
function feCreditsStep() {
  const cfg = feCfg(), ph = FE.panel.clientHeight, rh = FE.roll.offsetHeight;
  const k = Math.max(0, Math.min(1, (FE.t - (cfg.fadeIn ?? 1.6) * .5) / (cfg.creditsTime ?? 80)));
  FE.roll.style.transform = 'translateY(' + Math.round(ph - k * (ph + rh)) + 'px)';
}

// ---- 畫車廂 ----
function feDraw() {
  const cv = FE.cv, g = FE.g, dpr = window.devicePixelRatio || 1;
  const cw = Math.max(1, Math.round(cv.clientWidth * dpr)), ch = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const W = cw, H = ch, s = H * FE_CAR.viewH / FE_CAR.h, WW = feWorldW();
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  // 鏡頭跟著溫特左右移動（到車廂兩端就停）
  const want = Math.max(0, Math.min(WW * s - W, FE.p.x * s - W / 2));
  FE.camX = FE.camX == null ? want : FE.camX + (want - FE.camX) * Math.min(1, .12);
  let camX = WW * s < W ? (WW * s - W) / 2 : FE.camX;
  const sh = feShakeOffset();   // 列車行駛的晃動（見 feShakeOffset）
  const top = (H - FE_CAR.h * s) / 2 + sh.y * s;
  camX -= sh.x * s;
  FE.view = { s, camX, top };
  g.setTransform(s, 0, 0, s, -camX, top);
  g.imageSmoothingEnabled = false;
  feDrawTunnel(g, WW);
  for (let k = 0; k < FE_CAR.cars; k++) feDrawCar(g, feCarX(k));
  for (let k = 0; k < FE_CAR.cars - 1; k++) feDrawGangway(g, feCarX(k) + FE_CAR.w);
  // 角色：越下面（越靠近畫面）越晚畫
  const list = [FE.p, ...FE.mates].sort((a, b) => a.y - b.y);
  for (const a of list) feDrawActor(g, a);
  // 頭上的泡泡、坐下提示：用畫面座標畫，字才不會跟著放大
  g.setTransform(1, 0, 0, 1, 0, 0);
  feDrawBubbles(g, dpr);
  // 一開始從黑畫面淡入
  const fade = 1 - Math.min(1, FE.t / (feCfg().fadeIn ?? 1.6));
  if (fade > 0) { g.fillStyle = 'rgba(0,0,0,' + fade + ')'; g.fillRect(0, 0, W, H); }
}
// 窗外：黑漆漆的隧道，一盞一盞燈往後退（從車窗、車門窗看得到）
function feDrawTunnel(g, WW) {
  g.fillStyle = '#06080c'; g.fillRect(-20, 0, WW + 40, FE_CAR.h);
  const P = 300, off = (FE.t * 520) % P;
  for (let x = -off - P; x < WW + P; x += P) {
    const gr = g.createRadialGradient(x, 58, 2, x, 58, 46);
    gr.addColorStop(0, 'rgba(255,214,150,.85)'); gr.addColorStop(.25, 'rgba(255,190,110,.35)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr; g.fillRect(x - 50, 10, 100, 100);
  }
  g.fillStyle = 'rgba(120,130,140,.18)'; g.fillRect(-20, 92, WW + 40, 2);   // 隧道牆上的電纜
}
function feDrawCar(g, ox) {
  const C = FE_CAR, door = FE.doorImg, car = FE.carImg;
  g.save(); g.beginPath(); g.rect(ox, 0, C.w, C.h); g.clip();
  if (door && door.complete && door.naturalWidth) for (const dx of C.doors) g.drawImage(door, ox + dx + C.doorX, C.doorY);
  g.restore();
  if (car && car.complete && car.naturalWidth) g.drawImage(car, 0, 0, C.w, C.h, ox, 0, C.w, C.h);   // 只取車廂圖左邊 w 那一段
  else { g.fillStyle = '#acb19e'; g.fillRect(ox, 0, C.w, C.h); }
}
// 兩節車廂中間的連結通道：上面天花板、中間黑色蛇腹、下面地板接起來
function feDrawGangway(g, x) {
  const w = FE_CAR.gap;
  g.fillStyle = '#dfdcc8'; g.fillRect(x, 0, w, 28);
  g.fillStyle = '#2c3036'; g.fillRect(x, 14, w, 116);
  g.fillStyle = '#3d424a'; for (let i = 3; i < w; i += 6) g.fillRect(x + i, 16, 3, 112);
  g.fillStyle = '#acb19e'; g.fillRect(x, 128, w, 68);
  g.fillStyle = '#9a9f8c'; for (let i = 0; i < w; i += 6) g.fillRect(x + i, 128, 3, 68);
  g.fillStyle = '#9b9b9b'; g.fillRect(x, 196, w, 4);
}
function feDrawActor(g, a) {
  const set = a.set, S = FE_CAR.charSize;
  const shut = a.sleep && set && set.blink && set.blink[2];   // 睡著：正面閉眼那張（跟躺床睡覺一樣，js/game.js 的 pickCharacterFrame）
  const img = shut && shut.complete && shut.naturalWidth ? shut : set && typeof pickCharacterFrame === 'function' ? pickCharacterFrame(set, a) : null;
  if (!img || !img.complete || !img.naturalWidth) return;
  const acc = (x, y, layer) => { if (typeof drawCostumeAccessories === 'function') drawCostumeAccessories(g, a.id, a, x, y, S, layer); };
  if (a.seat) {   // 坐在椅子上：正面的人照原比例畫在椅子上（跟基地坐椅子一樣）
    const x = a.x - S / 2, y = a.y - S + FE_CAR.sitDrop;
    acc(x, y, 'behind'); g.drawImage(img, x, y, S, S); acc(x, y, 'front');
    return;
  }
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(a.x, a.y, 15, 4, 0, 0, Math.PI * 2); g.fill();
  const x = a.x - S / 2, y = a.y - S + 2;
  acc(x, y, 'behind'); g.drawImage(img, x, y, S, S); acc(x, y, 'front');
}
function feDrawBubbles(g, dpr) {
  const { s, camX, top } = FE.view, k = dpr * 1.15;
  const toScreen = (a, dy) => [(a.x * s - camX) / k, (top + (a.y + dy) * s) / k];
  g.setTransform(k, 0, 0, k, 0, 0);
  const keep = typeof ctx !== 'undefined' ? ctx : null;
  try {
    if (keep) ctx = g;   // drawSpeechBubble（js/render.js）畫在 ctx 上：暫時換成車廂這張畫布
    // 隊員的泡泡：整個泡泡（框、小尾巴、字）一起放大，字從遊戲平常的 14px 變成 bubbleText px（結局編輯器可以改）
    const z = Math.max(.5, (feCfg().bubbleText ?? 16) / 14);
    g.setTransform(k * z, 0, 0, k * z, 0, 0);
    for (const m of FE.mates) {
      if (!m.say || typeof drawSpeechBubble !== 'function') continue;
      const headY = -FE_CAR.charSize + 6 + (m.seat ? FE_CAR.sitDrop + 2 : 0);
      const [x, y] = toScreen(m, headY);
      g.globalAlpha = Math.min(1, m.sayT * 3);
      drawSpeechBubble(x / z, y / z, m.say, typeof BUBBLE_COLORS !== 'undefined' ? BUBBLE_COLORS[m.type] : null);
      g.globalAlpha = 1;
    }
    g.setTransform(k, 0, 0, k, 0, 0);   // 其他東西（ZZZ、提示）照原本大小
    // 睡著的隊員頭上飄 ZZZ（跟躺床睡覺同一套：js/bed-zzz.js 的 drawZzzAt）
    if (typeof drawZzzAt === 'function') {
      g.save();
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      g.lineWidth = 3; g.strokeStyle = BED_ZZZ.edge; g.fillStyle = BED_ZZZ.fill;
      for (const m of FE.mates) if (m.sleep) {
        const [x, y] = toScreen(m, -FE_CAR.charSize * .62 + FE_CAR.sitDrop);
        const z = FE.view.s / k * 1.1;   // Z 跟著車廂人物一起放大（人和 Z 的比例跟遊戲裡躺床差不多）
        g.save(); g.translate(x + 14 * z, y); g.scale(z, z); drawZzzAt(g, 0, 0, FE.t); g.restore();
      }
      g.restore(); g.globalAlpha = 1;
    }
    // 溫特頭上的提示：靠近空位「Space 坐下」、靠近隊員「Space 說話」
    if (!FE.finishing && FE.t > 1) {
      const p = FE.p, seat = !p.seat && feNearSeat(), mate = !p.seat && !seat && feNearMate();
      const label = p.seat ? null : seat ? 'Space 坐下' : mate ? (mate.sleep ? 'Space 叫醒' : 'Space 說話') : null;
      if (label) {
        const [x, y] = toScreen(p, 9);   // 放在腳下，不會跟頭上的泡泡疊在一起
        g.font = 'bold 13px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const w = g.measureText(label).width + 16;
        g.fillStyle = 'rgba(10,18,28,.85)'; if (typeof roundRect === 'function') { roundRect(x - w / 2, y - 11, w, 22, 11); g.fill(); } else g.fillRect(x - w / 2, y - 11, w, 22);
        g.fillStyle = '#ffd479'; g.fillText(label, x, y + 1);
      }
    }
  } finally { if (keep) ctx = keep; }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// ---- 結局音樂 ----
function feMusicTarget() {
  if (typeof SFX === 'undefined' || !SFX.enabled) return 0;
  const vol = typeof MUSIC !== 'undefined' ? MUSIC.volume : .5;
  return Math.max(0, Math.min(1, vol * .6 * (SFX.gainOf ? SFX.gainOf('endingMusic') : 1) * (feCfg().musicVolume ?? 1)));
}
function feMusicStart() {
  if (typeof SFX === 'undefined') return;
  const it = SFX.list().find(x => x.name === 'endingMusic'), f = it && (Array.isArray(it.file) ? it.file[0] : it.file);
  if (!f) return;
  const a = FE.music = new Audio('Sound effects/' + f); a.loop = true; a.volume = 0;
  a.play().catch(() => {});
  feMusicFade(a, feMusicTarget(), 2.5);
}
function feMusicFade(a, to, sec, done) {
  if (!a) return;
  clearInterval(a._fade);
  const from = a.volume, t0 = performance.now();
  a._fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k >= 1) { clearInterval(a._fade); if (done) done(); }
  }, 50);
}

// ---- 結束：回應變中心 ----
function feFinish() {
  if (!FE.on || FE.finishing) return;
  FE.finishing = true;
  const music = FE.music; FE.music = null;
  feMusicFade(music, 0, 1.4, () => music && music.pause());
  if (FE.replay) {   // 從 T-Pad 回憶重看：收起來、遊戲接著動
    feClose();
    if (typeof paused !== 'undefined') paused = !!FE.wasPaused;
    if (typeof systemNotice === 'function') systemNotice('……回到了現實');
    return;
  }
  const base = typeof MISSION_BASE !== 'undefined' ? MISSION_BASE.map : null;
  if (!base || typeof missionTravel !== 'function' || mapIndexOf(base) < 0) { feClose(); return; }   // 沒有應變中心可回（測試頁）：直接收起來
  if (typeof mapTransitioning !== 'undefined' && mapTransitioning) { setTimeout(() => { FE.finishing = false; feFinish(); }, 300); return; }
  missionTravel(base, () => { feClose(); feArriveBase(); });
}
function feClose() {
  FE.on = false;
  cancelAnimationFrame(FE.raf);
  if (FE.foot) { FE.foot.pause(); FE.foot = null; }   // 腳步聲停掉
  if (FE.box) FE.box.remove();
  FE.box = null; FE.keys = {};
}
// 回到應變中心：站在作戰桌前，艾德林走過來說結局的話（跟 js/missions.js 的 returnToBase 一樣的站法）
function feArriveBase() {
  const [ac, ar] = typeof missionArriveCell === 'function' ? missionArriveCell() : [0, 0];
  const [x, y] = center(ac, ar);
  if (!playerBlocked(x, y)) { G.player.x = x; G.player.y = y; G.player.dir = 'back'; }
  const ash = typeof brieferNpc === 'function' ? brieferNpc() : null;
  if (ash) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1]]) {
      const [ax, ay] = center(ac + dc, ar + dr);
      if (!playerBlocked(ax, ay)) { ash.x = ax; ash.y = ay; break; }
    }
    ash.target = null; ash.waitT = 99;
  }
  FE.talkPending = true;
  setTimeout(() => feReturnTalk(ash), PORTAL_BLACK_MS + PORTAL_FADE_MS + 300);
}
function feReturnTalk(ash) {
  const lines = feReturnLines();
  const hosp = ash && ash.kind === 'tower' && typeof isHospitalized === 'function' && isHospitalized(ash.type);
  if (typeof dialogueState !== 'undefined' && !dialogueState) {
    if (ash && !hosp) openDialogue(ash);
    if (!dialogueState && lines.length) {   // 艾德林不在場（或住院）：照樣用對話框說
      FE.talkPending = false;
      const set = typeof sentrySprites !== 'undefined' && sentrySprites.eldrin, img = set && set.front && set.front[0];
      openTextDialogue({ name: (CHARACTERS.eldrin || {}).name || '艾德林', image: img ? img.src : '', kind: 'eldrin', lines });
    }
  }
  FE.talkPending = false;
  // 說完話（對話框關掉）→ 成就 → 感謝視窗
  clearInterval(FE.watch);
  FE.watch = setInterval(() => {
    if (typeof dialogueState !== 'undefined' && dialogueState) return;
    clearInterval(FE.watch);
    const th = feCfg().thanks || {};
    setTimeout(() => {
      feAchievement();
      setTimeout(feShowThanks, (th.delay ?? 3.2) * 1000);
    }, (th.achvDelay ?? 1.2) * 1000);
  }, 200);
}
// 「全部地圖控制成功」：10 區都控制了才解鎖（js/achievements.js 的 ACHIEVE_ALL）；以前就達成過的（再打一次最終 BOSS），通知照樣跳一次
//   還有區域沒控制：只打完台北車站大廳不給
function feAchievement() {
  if (typeof achieveMax !== 'function') return;
  const list = typeof achieveSet === 'function' ? achieveSet().list.filter(a => a.stat === 'allControlled') : [];
  const old = list.filter(a => achieveData.unlocked[a.id]);
  if (!ACHIEVE_ALL.allControlled()) return;
  checkAchievements('allControlled');
  if (typeof queueAchievementToast === 'function') old.forEach(queueAchievementToast);
}
function feShowThanks() {
  if (document.getElementById('feThanks')) return;
  feStyle();
  const th = feCfg().thanks || {};
  const box = document.createElement('div'); box.id = 'feThanks';
  box.innerHTML = '<div class="fe-card"><div class="fe-from">' + feEsc(th.from || '天然風') + '</div><h2>' + feEsc(th.title || '謝謝您的遊玩！') + '</h2>'
    + (th.text ? '<p>' + feEsc(th.text) + '</p>' : '') + '<button type="button">' + feEsc(th.button || '關閉') + '</button></div>';
  (document.getElementById('wrap') || document.body).appendChild(box);
  box.querySelector('button').addEventListener('click', feCloseThanks);
  FE.thanksOpen = true;
  if (typeof keys !== 'undefined') Object.keys(keys).forEach(k => { keys[k] = false; });
  if (typeof sfx === 'function') sfx('menu');
}
function feCloseThanks() {
  const box = document.getElementById('feThanks'); if (box) box.remove();
  FE.thanksOpen = false;
  if (typeof sfx === 'function') sfx('switch');
}
