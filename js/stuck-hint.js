/* ===== 卡太久的提示：艾德林問要不要幫忙 → 答應後出現箭頭指路 =====
   ・戰鬥地圖裡「一直沒有進展」超過幾分鐘，通訊員（艾德林）用平常的對話框（js/dialogue.js）問要不要幫忙，玩家選「麻煩你了／不用，我再找找」。
     他不在身邊時用無線電說，跟新手教學裡希奧妮的無線電一樣：先響接通的聲音、停一下才開口，對話框關掉後再響一次掛斷。
     對話框開著時遊戲會停下來，所以附近有怪物時先不問，等安全了再開口。
   ・答應：溫特身邊出現箭頭，指向最好走的異質核心；核心全部打破後改指向還封著的捷運入口。幾秒後自動消失，走到附近也會消失。
     箭頭指的是「路要往哪邊走」（會繞過牆、走樓梯和手扶梯、經過門和閘門），不是直線方向。
   ・拒絕、按 ✕ 關掉、或箭頭消失後還是沒進展：再過同樣的時間才會再問。
   ・算有進展（重新計時）：叫醒或打破核心、解封入口、背包裡的異質鑰匙數量變了、走進這次作戰沒去過的區域、打 BOSS。
   ・暫停、開選單、對話、營地突襲（集結和突襲中）時不計時。
   ・艾德林住院或倒下：改由諾亞幫忙（跟報告任務的規則一樣，js/missions.js 的 BRIEF_STAND_IN）。
   ・幾分鐘問、箭頭幾秒：UI 編輯器的「目前任務文字」（js/ui-layout.js）。
   ・台詞：對話編輯器「報告任務（通訊員）」的 askStuck…（data/dialogues.js）；「問要不要幫忙」沒填就不會問。 */
const STUCK_HINT = {
  zone: 10,        // 幾格見方算「一塊區域」（走進沒去過的區域＝有進展）
  near: 3,         // 離目標幾格以內就不用再指了
  ahead: 5,        // 箭頭指向路線上往前第幾格（太近會一直轉來轉去）
  off: 5,          // 離開路線幾格以上就重新找路
  repath: 2,       // 重新找路至少隔幾秒（找一次要把地圖搜一遍）
  radioWait: .7,   // 無線電接通後，幾秒才開口（跟新手教學一樣）
  calm: 9,         // 幾格內有怪物就先不問（等安全了再開口）
  size: .5,        // 箭頭大小（1＝最早的大小）
  color: '#c9f27a', edge: 'rgba(18,34,8,.9)',   // 箭頭顏色（艾德林的黃綠色）
};
let stuckRadio = null;   // 正在用無線電 { g, who, t: 接通後再幾秒開口, said: 已經開口了 }
let stuckArrow = null;   // 正在指路 { g, target, left: 還剩幾秒, total, plan, repathT, ang: 箭頭現在的角度 }

// ---- 現在該找什麼：{ kind: 'core'／'exit', list: [{ x, y, floor, alive() }] }；沒有要找的回傳 null ----
function stuckHintGoals() {
  if (MAP_SAFE || MAP_STORY || isPracticeMap() || fsOn()) return null;   // 最終關卡的核心一開始就看得到
  const cores = G.cores.filter(c => !c.dead);
  if (cores.length) return { kind: 'core', list: cores.map(c => ({ x: c.x, y: c.y, obj: c, floor: actorFloor(c), alive: () => !c.dead })) };
  const exits = missionHudSealedExits();   // 還封著的捷運入口（js/mission-hud.js）
  // 入口只能從前面（下方）靠近：目標放在入口前面一格
  if (exits.length) return { kind: 'exit', list: exits.map(l => ({ x: l.x, y: l.bottom + CELL / 2, obj: null, floor: mrtLockOn2F(l) ? 2 : 1, alive: () => !l.open })) };
  return null;
}
// 誰來幫忙：通訊員；住院或在隊伍裡倒下了就換諾亞。沒有「問要不要幫忙」的台詞＝不問
function stuckHintWho() {
  const id = brieferId(), mate = G.towers.find(t => t.type === id);
  const who = brieferHospitalized() || (mate && !(mate.hp > 0)) ? BRIEF_STAND_IN : id;
  return pickDialogueLine(who, 'askStuck') ? who : null;
}
// 在隊伍裡、而且就在附近：當面說，不是用無線電
function stuckHintBeside(who) {
  const t = G.towers.find(o => o.type === who && o.hp > 0);
  return !!t && Math.hypot(t.x - G.player.x, t.y - G.player.y) < CELL * 10;
}

// ---- 計時（js/game.js 的 update 每幀呼叫；暫停、開選單時 update 不會跑）----
function updateStuckHint(dt) {
  if (!G || G.over || !G.running || !G.player) return;
  if (stuckArrow && stuckArrow.g !== G) stuckArrow = null;
  if (stuckRadio && stuckRadio.g !== G) stuckRadio = null;
  if (stuckRadio) {   // 對話框開著時 update 不會跑，所以開口之後再走到這裡＝對話框已經關掉了
    if (stuckRadio.said) { stuckRadio = null; stuckRadioSfx(); }
    else if ((stuckRadio.t -= dt) <= 0) { stuckRadio.said = true; stuckHintSpeak(stuckRadio.who, true); return; }
  }
  stuckArrowTick(dt);
  if (stuckArrow || stuckRadio) return;
  const goals = stuckHintGoals(); if (!goals) return;
  // S 跟著 G 存進作戰進度（js/combat-progress.js），讀檔後接著算
  const S = G.stuckHint = G.stuckHint || { t: 0, sig: '', zones: new Set() }, p = G.player;
  const [c, r] = cellAt(p.x, p.y);
  S.zones.add(Math.floor(c / STUCK_HINT.zone) + ',' + Math.floor(r / STUCK_HINT.zone) + ',' + actorFloor(p));
  const sig = [goals.kind, goals.list.length, G.cores.filter(o => o.awake).length, supplyInventory.get(CORE_CLEAR.keyItem) || 0, S.zones.size].join('|');
  if (sig !== S.sig || G.bossFightNow) { S.sig = sig; S.t = 0; return; }   // 有進展：重新計時
  if (p.hp <= 0 || (G.campRaid && G.campRaid.phase !== 'wait')) return;   // 營地突襲中：先別吵
  S.t += dt;
  if (S.t < uiFx('mission', 'stuckAskMinutes') * 60) return;
  if (p.sleepT > 0 || p.vineCap || G.enemies.some(e => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < STUCK_HINT.calm * CELL)) return;   // 附近有怪物、被抓住或睡著：等安全了再問
  S.t = 0;
  stuckHintAsk();
}

// ---- 開口問（平常的對話框）----
const stuckRadioSfx = () => SFX.play('radio', .8, 'radio:stuck');   // 接通、掛斷的聲音（跟新手教學同一個，音效編輯器可以換）
function stuckHintAsk() {
  const who = stuckHintWho(); if (!who || dialogueState) return;
  if (stuckHintBeside(who)) { stuckHintSpeak(who, false); return; }
  stuckRadio = { g: G, who, t: STUCK_HINT.radioWait, said: false };
  stuckRadioSfx();
}
function stuckHintSpeak(who, radio) {
  const set = sentrySprites[who] || wandererSprites[who], face = set && set.front && set.front[0];
  const text = (!radio && pickDialogueLine(who, 'askStuckNear')) || pickDialogueLine(who, 'askStuck');
  openTextDialogue({ name: ((CHARACTERS[who] || {}).name || '通訊員') + (radio ? '（無線電）' : ''), image: face ? face.src : '', kind: who,
    lines: [{ text, choices: [
      { label: '麻煩你了', pick: () => stuckHintAnswer(who, true) },
      { label: '不用，我再找找', pick: () => stuckHintAnswer(who, false) } ] }] });
}
function stuckHintAnswer(who, yes) {
  const goals = yes && stuckHintGoals();
  if (goals) stuckArrowStart(goals);   // 對話框關掉、遊戲繼續之後才開始倒數
  const text = pickDialogueLine(who, goals ? (goals.kind === 'core' ? 'askStuckCore' : 'askStuckExit') : 'askStuckNo');
  if (!text) { closeDialogue(true); return; }   // 這格台詞沒填：直接關掉
  dialogueState.lines = [text]; dialogueState.index = 0; renderDialogueLine();
}

// ---- 找路：從溫特走到最近的目標 ----
// 隊員的找路（js/sentry.js）遇到關著的門、閘門、圍籬就算走不到，但玩家會開門、刷閘門、拆圍籬、炸牆、游泳、跳下軌道，
// 所以這裡另外找：這些地方算「比較難走」（STUCK_COST，數字＝等於多走幾格），照樣走得過去。
const STUCK_COST = { door: 5, gate: 15, building: 8, water: 4, track: 8, crack: 40, train: 25, warp: 4, against: 20, wall: 2000 };   // wall：真的沒有別的路才穿牆（至少大方向是對的）
// 這張地圖上「平常擋著、但玩家有辦法過去」的格子：'欄,列' → 成本
function stuckSoftCells() {
  const soft = new Map();
  for (const l of G.mrtLocks || []) if (l.cfg.kind === 'gate' && !l.open) for (const o of l.cells) soft.set(o.key, STUCK_COST.gate);
  for (const d of mapDoors) if (!d.open && d.mode !== 'picture') for (const k of d.cells) soft.set(k, STUCK_COST[d.mode === 'manual' || d.mode === 'random' ? 'door' : 'crack']);
  for (const k of breakableWallCells) soft.set(k, STUCK_COST.crack);
  for (const s of MAP.stamps || []) {   // 可以炸開的森林樹根
    const spec = breakableWallSpec(s);
    if (spec && spec.prop && !breakableWallOpened(s)) for (const k of breakablePropCells(s, spec).before) soft.set(k, STUCK_COST.crack);
  }
  for (const k of mrtTrainWalls) soft.set(k, STUCK_COST.train);   // 停著的列車：開走就過得去
  for (const [k, v] of [...soft]) {   // 擋路格往旁邊微調過的（例如閘門往上偏半格）：實際擋到的是隔壁那格
    const o = mapSolidOffsets[k]; if (!o) continue;
    const [c, r] = k.split(',').map(Number), n = (c + Math.sign(o[0])) + ',' + (r + Math.sign(o[1]));
    if (!soft.has(n) && !mapWalls.has(n)) soft.set(n, v);
  }
  return soft;
}
// 一步到另一頭的通道：同一張地圖裡的傳送點、傳送藤蔓、側面手扶梯。'欄,列' → [{ c, r, cost, warp }]
function stuckLinks() {
  const links = new Map(), add = (c, r, to) => { const k = c + ',' + r; if (!links.has(k)) links.set(k, []); links.get(k).push(to); };
  for (const pt of mapPortals) if (pt.to === MAP.id && pt.at && portalUsable(pt) && !mrtPortalBlocked(pt)) add(...cellAt(...portalXY(pt)), { c: pt.at[0], r: pt.at[1], cost: STUCK_COST.warp, warp: true });
  for (const v of G.vines || []) if (v.kind === 'ferry') add(v.c, v.r, { c: v.to[0], r: v.to[1], cost: STUCK_COST.warp, warp: true });
  for (const l of sentryEscalatorLinks(true)) {
    add(...l.a, { c: l.b[0], r: l.b[1], cost: l.cells + (l.flowAB < 0 ? STUCK_COST.against : 0) });
    add(...l.b, { c: l.a[0], r: l.a[1], cost: l.cells + (l.flowAB > 0 ? STUCK_COST.against : 0) });
  }
  return links;
}
// 回傳 { target, path: [{ c, r, f, warp }] }：所有目標裡最好走的那一個；warp＝這一格是被傳送過來的
function stuckHintRoute(targets) {
  const soft = stuckSoftCells(), links = stuckLinks(), p = G.player, N = COLS * ROWS;
  const id = (c, r, f) => (f === 2 ? N : 0) + r * COLS + c, at = n => { const f = n >= N ? 2 : 1, m = n % N; return [m % COLS, Math.floor(m / COLS), f]; };
  const goals = new Map();   // 走到目標旁邊一格就算到
  for (const t of targets) { const [gc, gr] = cellAt(t.x, t.y); for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inGrid(gc + dc, gr + dr)) goals.set(id(gc + dc, gr + dr, hasFloors ? t.floor : 1), t); }
  const dist = new Map(), from = new Map(), done = new Set(), heap = [];   // heap：每次拿成本最小的格子出來
  const push = (d, n) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
  const pop = () => {
    const top = heap[0], last = heap.pop(); if (!heap.length) return top;
    heap[0] = last;
    for (let i = 0; ;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) return top; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
  };
  const costs = new Map();
  const cellCost = (c, r, f) => {   // 走進這一格的成本
    const n = id(c, r, f); let v = costs.get(n); if (v != null) return v;
    const k = c + ',' + r;
    v = onFloorDo(f, () => sentryCellWalkable(c, r, true, true)) ? 1 : soft.has(k) ? soft.get(k)
      : trackCells.has(k) && f === 1 ? STUCK_COST.track
      : isDeepWaterCell(c, r) ? STUCK_COST.water
      : G.grid[k] && !onFloorDo(f, () => isWall(c, r)) ? STUCK_COST.building : STUCK_COST.wall;
    costs.set(n, v); return v;
  };
  const relax = (n, nn, d) => { if (d < (dist.get(nn) ?? Infinity)) { dist.set(nn, d); from.set(nn, n); push(d, nn); } };
  const [sc, sr] = cellAt(p.x, p.y), start = id(sc, sr, actorFloor(p));
  dist.set(start, 0); push(0, start);
  let end = null;
  while (heap.length) {
    const [d, n] = pop(); if (done.has(n)) continue; done.add(n);
    if (goals.has(n)) { end = n; break; }
    const [c, r, f] = at(n), k = c + ',' + r, onRamp = rampCells.has(k);
    const inDoor = links.has(k) && n !== start && cellCost(c, r, f) >= STUCK_COST.wall;   // 畫在牆面上的傳送門：站在前面就能用，但不能從這一格穿到牆後面
    for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nc = c + dc, nr = r + dr, nk = nc + ',' + nr; if (!inGrid(nc, nr)) continue;
      const nf = !hasFloors ? 1 : onRamp && !rampCells.has(nk) ? (deckCells.has(nk) ? 2 : 1) : f;   // 走出樓層出入口才換樓層（跟 js/pathfinding.js 一樣）
      let w = cellCost(nc, nr, nf);
      if (w >= STUCK_COST.wall && links.has(nk)) w = 1;   // 走到牆面上的傳送門前面
      if (inDoor) w = STUCK_COST.wall;
      if (onFloorDo(nf, () => edgeBetween(c, r, nc, nr)) || (hasFloors && f !== 2 && !onRamp && rampCells.has(nk) && deckCells.has(k))) w = STUCK_COST.wall;   // 薄牆；一樓的人不能從 2 樓地面那側走進樓梯
      const fl = escalatorFlowAt(nc, nr); if (fl && dc * fl[0] + dr * fl[1] < 0) w += STUCK_COST.against;   // 逆著手扶梯走
      relax(n, id(nc, nr, nf), d + w);
    }
    for (const to of links.get(k) || []) {
      const tk = to.c + ',' + to.r, nf = !hasFloors ? 1 : to.warp ? placeFloorAt(...center(to.c, to.r), null) || 1 : rampCells.has(tk) ? f : deckCells.has(tk) ? 2 : 1;
      relax(n, id(to.c, to.r, nf), d + to.cost);
    }
  }
  if (end == null) return null;
  const path = [];
  for (let n = end; n != null; n = from.get(n)) { const [c, r, f] = at(n); path.push({ c, r, f }); }
  path.reverse();
  for (let i = 1; i < path.length; i++) if (Math.abs(path[i].c - path[i - 1].c) + Math.abs(path[i].r - path[i - 1].r) > 1) path[i].warp = true;
  return { target: goals.get(end), path, cost: dist.get(end) };
}

// ---- 箭頭 ----
function stuckArrowStart(goals) {
  const p = G.player, far = o => Math.hypot(o.x - p.x, o.y - p.y);
  const route = stuckHintRoute(goals.list), total = uiFx('mission', 'stuckArrowSec');
  const target = route ? route.target : goals.list.reduce((a, b) => far(b) < far(a) ? b : a);   // 找不到路：指直線最近的那個
  stuckArrow = { g: G, target, path: route && route.path, i: 0, left: total, total, repathT: 0, ang: null };
}
// 溫特現在走到路線上的第幾格（離得最近的那一格）；先看上次附近，免得跳到隔著牆的另一段
function stuckPathIndex(A) {
  const p = G.player, f = actorFloor(p);
  const near = (a, b) => {
    let best = -1, bd = Infinity;
    for (let i = Math.max(0, a); i < Math.min(A.path.length, b); i++) {
      const s = A.path[i], [x, y] = center(s.c, s.r), d = Math.hypot(x - p.x, y - p.y) + (s.f !== f && !rampCells.has(s.c + ',' + s.r) ? CELL * 6 : 0);
      if (d < bd) { bd = d; best = i; }
    }
    return [best, bd];
  };
  const [i, d] = near(A.i - 6, A.i + 14);
  return d < CELL * 3 ? [i, d] : near(0, A.path.length);
}
function stuckArrowTick(dt) {
  const A = stuckArrow; if (!A) return;
  const p = G.player, T = A.target;
  if (T.obj) { T.x = T.obj.x; T.y = T.obj.y; T.floor = actorFloor(T.obj); }   // 核心可能被 BOSS 帶著走
  A.left -= dt; A.repathT -= dt;
  if (A.left <= 0 || !T.alive() || (sameFloor(T, p) && Math.hypot(T.x - p.x, T.y - p.y) < STUCK_HINT.near * CELL)) { stuckArrow = null; return; }
  let ax = T.x, ay = T.y;   // 沒有路：直接指目標
  if (A.path) {
    let [i, d] = stuckPathIndex(A);
    if (d > STUCK_HINT.off * CELL && A.repathT <= 0) {   // 離開路線太遠（走別條路、被丟到別處）：重新找一次
      A.repathT = STUCK_HINT.repath;
      const route = stuckHintRoute([T]); if (route) { A.path = route.path; [i, d] = stuckPathIndex(Object.assign(A, { i: 0 })); }
    }
    A.i = i;
    let k = Math.min(A.path.length - 1, i + STUCK_HINT.ahead);
    const warp = A.path.findIndex((s, n) => n > i && n <= k && s.warp);   // 前面要搭手扶梯、走傳送門：先指到入口；已經在入口就指另一頭
    if (warp > 0) k = warp - 1 > i || d > CELL * .8 ? warp - 1 : warp;
    if (k < A.path.length - 1) [ax, ay] = center(A.path[k].c, A.path[k].r);
  }
  const want = Math.atan2(ay - p.y, ax - p.x);
  if (A.ang == null) A.ang = want;
  const diff = Math.atan2(Math.sin(want - A.ang), Math.cos(want - A.ang));
  A.ang += diff * Math.min(1, dt * 7);   // 慢慢轉過去，不會一下子跳過去
}
// 畫在黑幕上面（js/render.js 呼叫，地圖座標）：溫特身邊的大箭頭，朝著路的方向輕輕往外推
function drawStuckArrow(ctx) {
  const A = stuckArrow; if (!A || A.g !== G || A.ang == null || G.player.hp <= 0) return;
  const p = G.player, now = performance.now() / 1000, R = 62 + Math.sin(now * 5) * 5;
  const alpha = Math.min(1, (A.total - A.left) / .4, A.left / 1.5);   // 淡入、最後 1.5 秒淡出
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(p.x + Math.cos(A.ang) * R, p.y - 22 + Math.sin(A.ang) * R); ctx.rotate(A.ang); ctx.scale(STUCK_HINT.size, STUCK_HINT.size);
  ctx.shadowColor = STUCK_HINT.color; ctx.shadowBlur = 14;
  ctx.fillStyle = STUCK_HINT.color; ctx.strokeStyle = STUCK_HINT.edge; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-8, -15); ctx.lineTo(-2, 0); ctx.lineTo(-8, 15); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.restore();
}
