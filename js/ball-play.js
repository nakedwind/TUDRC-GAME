/* ===== 🎾 跟球球玩丟球 =====
   ・在基地裡跟球球說話，對話框右邊多一顆「丟球遊戲」；玩的時候再跟球球說話，同一顆按鈕變成「不玩了」。
   ・球在手上時：按住滑鼠左鍵瞄準（畫面上出現拋物線，跟真的丟出去的路線一樣），放開就丟出去；按住時按右鍵＝取消。
   ・球碰到碰撞格、素材的碰撞方框、薄牆、關著的門、深水都會彈開，落地會彈跳，最後慢慢滾到停。
   ・球球會去追球、叼起來、送回溫特手上，然後可以再丟。
   ・一次玩滿 BALL_PLAY.goalSec 秒：好感度 +FAVOR_BATTLE.ballPlay（data/gifts.js，💗 好感編輯器改）。一次遊戲只加一次，想再加就再玩一次。
     球拿在手上超過 idleSec 秒都不丟，時間就先停著（放著不管不會自己加好感）。
   ・只有基地能玩；走到別張地圖就自動結束。只存在這一趟，不寫進存檔。
   接的地方：js/dialogue.js（按鈕）、js/game.js 的 update、js/sentry.js 的 updateWanderer（球球的動作）、
   js/canvas-mouse.js（滑鼠左鍵）、js/render.js（畫球、拋物線）、js/ground-items.js 的 drawDogCarry（球球叼著球）。 */
const BALL_PLAY = {
  goalSec: 60,          // 玩滿幾秒加好感
  idleSec: 5,           // 球拿在手上超過幾秒沒丟，時間先停
  range: [1, 9],        // 最近、最遠丟幾格
  hand: 30,             // 從離地多高的地方丟出去（像素）
  gravity: 900,         // 重力：越大掉得越快
  air: [.4, 520],       // 飛多久才落地：第一個數字是最少幾秒，再加上「距離 ÷ 第二個數字」
  r: 5,                 // 球的半徑（碰撞用）
  wallBounce: .68,      // 撞到碰撞格後剩下幾成速度
  floorBounce: .58,     // 落地彈起來剩下幾成
  floorGrip: .8,        // 每次落地，往前的速度剩幾成
  roll: 110,            // 在地上滾時每秒減慢多少（像素／秒）
  chaseSpeed: 190, backSpeed: 130, waitSpeed: 110,   // 球球追球、叼回來、跟在旁邊的速度
  react: .2,            // 丟出去後球球愣多久才開始追
  stuckSec: 2.5,        // 球球走不到球那裡（或走不到溫特旁邊）幾秒後，球自己回到手上
};
const BALL_STEP = 1 / 120;   // 球的物理固定每 1/120 秒算一次：預測的拋物線和真的飛的路線才會一模一樣
let ballPlay = null;   // 正在玩：{ dog, map, phase: 'hand' 在溫特手上｜'out' 丟出去了｜'back' 球球叼回來, ball, t 玩了幾秒, ... }

const ballPlayOn = () => !!ballPlay;
const canBallPlay = a => !!(a && a.kind !== 'tower' && a.id === 'ball' && MAP_SAFE && !MAP_STORY && !partyOn() && !practiceOn() && !playerMate());   // 操作艾德林時不能玩：好感度是跟溫特的

// ---- 對話框的按鈕（js/dialogue.js 的 openDialogue 呼叫）----
function onDialogueOpenedBallPlay(actor) {
  const b = document.getElementById('dialogueBallPlay'), show = canBallPlay(actor);
  b.classList.toggle('hidden', !show);
  if (show) b.innerHTML = '<i class="dlg-ic dlg-ic-ball"></i>' + (ballPlay ? '不玩了' : '丟球遊戲');
}
document.getElementById('dialogueBallPlay').addEventListener('click', () => {
  const a = dialogueState && dialogueState.actor; closeDialogue(true);
  if (ballPlay) { sfx('button'); stopBallPlay(); }
  else if (canBallPlay(a)) { sfx('button'); startBallPlay(a); }
});

// ---- 開始、結束 ----
function startBallPlay(dog) {
  if (G.npcChat && G.npcChat.actors.includes(dog)) endNpcChat();   // 正在跟別人閒聊：先結束那一段
  wakeBall(dog);   // 在床上睡覺（或正要去睡）：先叫醒
  dog.npcPosed = false; dog.target = null; dog.navPath = null; dog.waitT = 0;
  ballPlay = { dog, map: MAP, phase: 'hand', ball: null, t: 0, handT: 0, stuckT: 0, throws: 0, rewarded: false, aiming: false };
  SFX.play('ballBark', .5, 'ball-bark');
  updateBallPlayHud();
}
function stopBallPlay() {
  const s = ballPlay; if (!s) return;
  ballPlay = null;
  s.dog.carryItem = null; s.dog.target = null; s.dog.navPath = null; s.dog.waitT = 1;
  if (!s.rewarded) systemNotice('🎾 這次玩了 ' + Math.floor(s.t) + ' 秒，玩滿 ' + BALL_PLAY.goalSec + ' 秒球球會更喜歡你');
  updateBallPlayHud();
}

// ---- 球的物理 ----
// 這個位置會不會撞到：看球的四個角。規則跟人走路一樣（碰撞格、素材碰撞方框、建築、薄牆），所以人過不去的地方球也過不去
function ballHits(x, y, floor) {
  const r = BALL_PLAY.r;
  return onFloorDo(floor, () => {
    for (const [sx, sy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const px = x + sx, py = y + sy;
      if (!inGrid(...cellAt(px, py)) || gridAtPointForWalker(px, py) || solidBlocksPoint(px, py) || edgeWallBlocksPoint(px, py) || deepWaterAtPoint(px, py)) return true;
    }
    return false;
  });
}
// 算一小步。x、y＝球在地上的位置，z＝離地多高；回傳這一步撞到的力道（0＝沒撞到，撞到越用力數字越大）
function ballTick(b) {
  const P = BALL_PLAY; let hit = 0;
  const free = ballHits(b.x, b.y, b.floor);   // 一開始就卡在裡面（例如門剛好關上）：先讓它滾出來，不要卡死
  const nx = b.x + b.vx * BALL_STEP;
  if (!free && ballHits(nx, b.y, b.floor)) { hit = Math.abs(b.vx); b.vx *= -P.wallBounce; } else b.x = nx;
  const ny = b.y + b.vy * BALL_STEP;
  if (!free && ballHits(b.x, ny, b.floor)) { hit = Math.max(hit, Math.abs(b.vy)); b.vy *= -P.wallBounce; } else b.y = ny;
  if (b.z > 0 || b.vz > 0) {   // 在空中
    b.vz -= P.gravity * BALL_STEP; b.z += b.vz * BALL_STEP;
    if (b.z <= 0) {   // 落地：彈起來；彈得太小就改成用滾的
      hit = Math.max(hit, -b.vz); b.z = 0; b.vz *= -P.floorBounce; b.vx *= P.floorGrip; b.vy *= P.floorGrip; b.lands++;
      if (b.vz < 60) b.vz = 0;
    }
  } else {   // 在地上滾：越來越慢
    const v = Math.hypot(b.vx, b.vy), k = v > 0 ? Math.max(0, v - P.roll * BALL_STEP) / v : 0;
    b.vx *= k; b.vy *= k;
  }
  b.spin += Math.hypot(b.vx, b.vy) * BALL_STEP * (b.vx < 0 ? -1 : 1) / 7;
  return hit;
}
// 從溫特手上，朝滑鼠指的地方丟出去的球（沒撞到東西的話，剛好落在滑鼠那裡；太遠就落在最遠距離）
function ballLaunch() {
  const P = BALL_PLAY, p = G.player, m = clientToWorld(aimClient.x, aimClient.y);
  let dx = m.x - p.x, dy = m.y - BALL_FOOT - p.y;
  const raw = Math.hypot(dx, dy) || 1, d = Math.max(P.range[0] * CELL, Math.min(P.range[1] * CELL, raw));
  dx *= d / raw; dy *= d / raw;
  const T = P.air[0] + d / P.air[1];
  return { x: p.x, y: p.y, z: P.hand, vx: dx / T, vy: dy / T, vz: (P.gravity * T * T / 2 - P.hand) / T, floor: actorFloor(p), spin: 0, lands: 0, acc: 0 };
}
const BALL_FOOT = 15;   // 角色的位置在身體中間，腳底（地面）再往下這麼多：球和影子照這個畫

// ---- 滑鼠：按住瞄準、放開丟（js/canvas-mouse.js 的左鍵先問這裡；回傳 true＝這一下拿來瞄準）----
const ballPlayReady = () => !!(ballPlay && ballPlay.phase === 'hand' && G.running && !G.over && G.player && !G.player.sitting && !dialogueState && !mapTransitioning && !npcArrangeMode);
function ballPlayMouseDown() {
  if (!ballPlayReady()) return false;
  ballPlay.aiming = true;
  return true;
}
window.addEventListener('mouseup', e => {
  if (e.button !== 0 || !ballPlay || !ballPlay.aiming) return;
  ballPlay.aiming = false;
  if (!ballPlayReady()) return;
  const s = ballPlay;
  s.ball = ballLaunch(); s.phase = 'out'; s.outT = 0; s.stuckT = 0; s.throws++;
  s.dog.navPath = null; s.dog.navFailed = false;
  SFX.play('ballThrow', .5, 'ball-throw');
});
cv.addEventListener('mousedown', e => { if (e.button === 2 && ballPlay) ballPlay.aiming = false; });
window.addEventListener('blur', () => { if (ballPlay) ballPlay.aiming = false; });

// ---- 每幀（js/game.js 的 update 呼叫）：時間、球的飛行 ----
function updateBallPlay(dt) {
  const s = ballPlay; if (!s) return;
  if (s.map !== MAP || !G.npcs.includes(s.dog) || !canBallPlay(s.dog)) { stopBallPlay(); return; }   // 換地圖了、慶功宴開始了：結束
  s.handT = s.phase === 'hand' ? s.handT + dt : 0;
  if (!ballPlayReady()) s.aiming = false;
  if (s.aiming) {   // 瞄準時溫特面向要丟的方向
    const b = ballLaunch();
    G.player.dir = Math.abs(b.vx) >= Math.abs(b.vy) ? (b.vx < 0 ? 'left' : 'right') : (b.vy < 0 ? 'back' : 'front');
  }
  if (s.phase === 'out') {
    s.ball.acc += dt;
    let hit = 0;
    while (s.ball.acc >= BALL_STEP) { s.ball.acc -= BALL_STEP; hit = Math.max(hit, ballTick(s.ball)); }
    if (hit > 70) SFX.play('ballBounce', Math.min(.5, hit / 700), 'ball-bounce');   // 撞得越大力越大聲
  }
  if (s.phase !== 'hand' || s.aiming || s.handT <= BALL_PLAY.idleSec) s.t += dt;
  if (!s.rewarded && s.t >= BALL_PLAY.goalSec) {
    s.rewarded = true;
    favorWithPop(s.dog, 'ball', FAVOR_BATTLE.ballPlay);   // 加好感、頭上冒「💗 +2」（js/gifts.js）
    SFX.play('ballBark', .5, 'ball-bark');
  }
  updateBallPlayHud();
}

// ---- 球球的動作（js/sentry.js 的 updateWanderer 呼叫；回傳 true＝這幀在玩球，不閒逛）----
function ballPlayStep(npc, dt) {
  const s = ballPlay, P = BALL_PLAY, p = G.player;
  if (!s || s.dog !== npc || !p) return false;
  rescueStuck(npc, sentryBlocked);
  npc.target = null; npc.waitT = 0;
  const look = (x, y) => { const dx = x - npc.x, dy = y - npc.y; npc.dir = Math.abs(dx) >= Math.abs(dy) * .5 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front'); };
  const giveBack = why => {   // 走不到：球直接回到溫特手上，遊戲不會卡住
    s.phase = 'hand'; s.ball = null; npc.carryItem = null; npc.navPath = null; s.stuckT = 0;
    if (why) flash(why, p.x, p.y - 50, '#ffe08a', 1.6);
  };
  if (s.phase === 'hand') {   // 等溫特丟：跟在旁邊看著他
    const ox = npc.x, oy = npc.y;
    followTarget(npc, p, { dist: CELL * 1.6, speed: P.waitSpeed }, dt);
    if (npc.x === ox && npc.y === oy) look(p.x, p.y);
    return true;
  }
  const ox = npc.x, oy = npc.y;
  if (s.phase === 'out') {
    const b = s.ball; s.outT += dt;
    const d = Math.hypot(b.x - npc.x, b.y - npc.y), slow = Math.hypot(b.vx, b.vy) < 40 && b.z < 4;
    const grab = () => { s.phase = 'back'; s.ball = null; s.stuckT = 0; npc.carryItem = { playBall: true }; npc.navPath = null; SFX.play('ballCatch', .35, 'ball-catch'); };
    if (s.outT < P.react) { look(b.x, b.y); return true; }
    if (d < 24 && b.z < 22) { grab(); return true; }   // 追到了（彈得不高時可以直接在空中叼住）
    const there = moveSentryWithPath(npc, b.x, b.y, P.chaseSpeed, dt, hasFloors ? b.floor : null);
    const still = npc.x === ox && npc.y === oy;
    if (slow && d < CELL * 1.6 && (there || npc.navFailed || still)) { grab(); return true; }   // 球停在角落、桌腳旁，球球站不進去：伸頭叼出來
    s.stuckT = still ? s.stuckT + dt : 0;
    if (s.stuckT > P.stuckSec) giveBack('球球撿不到，換你撿回來了');
    return true;
  }
  // 叼回來給溫特
  if (Math.hypot(p.x - npc.x, p.y - npc.y) <= CELL * 1.1 && (!hasFloors || actorFloor(p) === actorFloor(npc))) {
    giveBack(); look(p.x, p.y); SFX.play('ballCatch', .35, 'ball-catch');
    return true;
  }
  followTarget(npc, p, { dist: CELL * .9, speed: P.backSpeed }, dt);
  s.stuckT = npc.x === ox && npc.y === oy ? s.stuckT + dt : 0;
  if (s.stuckT > P.stuckSec) giveBack();   // 溫特坐著、站在球球走不進去的地方：直接交給他
  return true;
}

// ---- 畫球：像素網球，滾動時會轉（每個角度先畫好一張小圖存著）----
const ballFrames = [];
function ballFrame(spin) {
  const N = 12, i = ((Math.round(spin / (Math.PI * 2) * N) % N) + N) % N;
  if (ballFrames[i]) return ballFrames[i];
  const S = 15, R = 7, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), a = i / N * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - R, dy = y - R, d = Math.hypot(dx, dy); if (d > R + .3) continue;
    const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;   // 轉過的座標：白線跟著球轉，亮面和影子不轉
    const seam = Math.abs(Math.hypot(u - 8.7, v) - 6) < .55 || Math.abs(Math.hypot(u + 8.7, v) - 6) < .55;
    g.fillStyle = d > R - .7 ? '#4b5a12' : seam ? '#fffdf0' : dx + dy < -4 ? '#f0ff86' : dx + dy > 4 ? '#a3bd2c' : '#d3ec48';
    g.fillRect(x, y, 1, 1);
  }
  return (ballFrames[i] = c);
}
function drawPlayBall(ctx, x, y, spin = 0) {   // x、y＝球的中心
  const img = ballFrame(spin);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
  ctx.restore();
}
// 跟角色、家具一起排前後（js/render.js）
function ballPlaySortables(list) {
  const s = ballPlay, p = G.player; if (!s || !p) return;
  if (s.phase === 'hand' && !p.sitting) {   // 拿在溫特手上：背對時被身體擋住
    const dx = p.dir === 'left' ? -11 : p.dir === 'right' ? 11 : 12;
    list.push({ floor: visualFloor(p), y: p.y + 16 + (p.dir === 'back' ? -.5 : .5), draw: () => drawPlayBall(ctx, p.x + dx, p.y + 1) });
  } else if (s.phase === 'out') {
    const b = s.ball;
    list.push({ floor: looseFloor(b), y: b.y + 17, draw: () => {
      const k = Math.max(.35, 1 - b.z / 160), gy = b.y + BALL_FOOT;   // 球越高，影子越小越淡
      ctx.save(); ctx.globalAlpha = .4 * k; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(b.x, gy, 6.5 * k, 3 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawPlayBall(ctx, b.x, gy - 7 - b.z, b.spin);
    } });
  }
}
// 瞄準時的拋物線：用真的物理先算一遍（會撞牆彈開的地方也看得到），畫成：
//   ・空中的弧線：間距一樣的小白點，慢慢往前流動，越接近落點越小越淡
//   ・地上的影子線：一條淡淡的虛線，看得出球會從地上哪裡經過（分得清是丟遠還是丟高）
//   ・撞牆的地方：一個小火花
//   ・第一次落地的地方：黃色虛線圈（會轉）＋往外擴散的波紋
//   ・落地後彈起來的那一小段：更小更淡的點
const BALL_AIM = {
  gap: 11,          // 弧線上點和點的距離（像素）
  flow: 26,         // 點往前流動的速度（像素／秒）
  dot: [3.2, 2],    // 點的大小：出手時、快落地時
  bounceGap: 7, bounceDot: 1.4,   // 落地後彈跳那段的點距、點大小
  dotColor: '#fffbe8', edgeColor: 'rgba(40,32,8,.6)',   // 點的顏色、外框
  ringColor: '#ffe14a',   // 落點圈的顏色（跟網球同色系）
};
function drawBallPlayAim(ctx) {
  if (!ballPlay || !ballPlay.aiming || !ballPlayReady()) return;
  const A = BALL_AIM, b = ballLaunch(), now = performance.now() / 1000;
  const air = [], hop = [], walls = [], gy = y => y + BALL_FOOT;   // gy：球在地上時的畫面高度
  const at = () => ({ x: b.x, y: gy(b.y) - 7 - b.z, gx: b.x, gy: gy(b.y) });
  air.push(at());
  for (let i = 1; i < 400 && b.lands < 2; i++) {
    const vx = b.vx, vy = b.vy;
    ballTick(b);
    if (vx * b.vx < 0 || vy * b.vy < 0) walls.push(at());   // 速度反過來＝撞牆彈開
    (b.lands ? hop : air).push(at());
    if (b.lands && b.z === 0 && b.vz === 0) break;   // 已經在地上滾了：不用再畫
  }
  const land = hop[0] || air[air.length - 1];
  // 沿著一串點，每隔 gap 像素放一個點（用距離算，不用時間算，點才會平均）
  const along = (pts, gap, off, fn) => {
    let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    let run = 0, next = off;
    for (let i = 1; i < pts.length && total > 0; i++) {
      const a = pts[i - 1], c = pts[i], seg = Math.hypot(c.x - a.x, c.y - a.y);
      while (next <= run + seg) {
        const k = seg ? (next - run) / seg : 0;
        fn(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k, next / total, next);
        next += gap;
      }
      run += seg;
    }
  };
  const dot = (x, y, r, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = A.edgeColor; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = A.dotColor; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  ctx.save(); ctx.lineCap = 'round';
  // 1. 地上的影子線
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2; ctx.setLineDash([2, 5]); ctx.lineDashOffset = -now * A.flow;
  ctx.beginPath(); air.forEach((p, i) => i ? ctx.lineTo(p.gx, p.gy) : ctx.moveTo(p.gx, p.gy)); ctx.stroke();
  ctx.setLineDash([]);
  // 2. 落點：底色、往外擴散的波紋、會轉的虛線圈
  const lx = land.gx, ly = land.gy;
  ctx.globalAlpha = .22; ctx.fillStyle = A.ringColor;
  ctx.beginPath(); ctx.ellipse(lx, ly, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  const w = (now * 1.2) % 1;   // 波紋：從小圈慢慢放大、變淡
  ctx.globalAlpha = (1 - w) * .8; ctx.strokeStyle = A.ringColor; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(lx, ly, 12 * (.25 + w), 6 * (.25 + w), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = .55; ctx.strokeStyle = '#2b2408'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(lx, ly, 13, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1; ctx.strokeStyle = A.ringColor; ctx.lineWidth = 2; ctx.setLineDash([5, 3.2]); ctx.lineDashOffset = -now * 12;
  ctx.beginPath(); ctx.ellipse(lx, ly, 13, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // 3. 落地後彈跳的那一小段
  along(hop, A.bounceGap, (now * A.flow * .6) % A.bounceGap, (x, y, t) => dot(x, y, A.bounceDot, .45 * (1 - t * .6)));
  // 4. 空中的弧線：出手附近淡入（不蓋住溫特的手），越接近落點越小越淡
  along(air, A.gap, (now * A.flow) % A.gap, (x, y, t, d) => {
    dot(x, y, A.dot[0] + (A.dot[1] - A.dot[0]) * t, Math.min(1, Math.max(0, d - 6) / 22) * (1 - t * .35));
  });
  // 5. 撞牆的地方：小小的放射狀火花（6 道短線，不要畫成叉叉，免得看起來像「不能丟」）
  ctx.globalAlpha = 1;
  for (const p of walls) for (const [col, wd] of [['#2b2408', 3], [A.ringColor, 1.4]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.moveTo(p.x + Math.cos(a) * 2.5, p.y + Math.sin(a) * 2.5); ctx.lineTo(p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 5); }
    ctx.stroke();
  }
  ctx.restore();
}

// ---- 畫面上方的小計時（位置、字級可以用 UI 編輯器調，js/ui-layout.js 的 ballPlay）----
let ballHudKey = '';
function updateBallPlayHud() {
  const el = document.getElementById('ballPlayHud'), s = ballPlay;
  const sec = s ? Math.min(BALL_PLAY.goalSec, Math.floor(s.t)) : 0;
  const hint = !s ? '' : s.phase === 'hand' ? (s.aiming ? '放開左鍵丟出去（右鍵取消）' : '按住左鍵瞄準，放開丟球') : s.phase === 'out' ? '球球追球中……' : '球球把球叼回來了';
  const key = s ? sec + hint + s.rewarded : '';
  if (key === ballHudKey) return;   // 沒變就不重畫
  ballHudKey = key;
  el.classList.toggle('hidden', !s);
  if (!s) return;
  const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  el.querySelector('.bp-time').textContent = s.rewarded ? '玩得很開心！' : clock(sec) + ' / ' + clock(BALL_PLAY.goalSec);
  el.querySelector('.bp-bar u').style.width = (s.rewarded ? 100 : sec / BALL_PLAY.goalSec * 100) + '%';
  el.querySelector('.bp-hint').textContent = hint;
}
