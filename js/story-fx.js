/* 劇情的氣氛特效（給 🎬 劇情編輯器的劇情播放器 js/story-scene.js 用）
   ・湖面閃爍（劇情設定 shimmer）：框一塊範圍（例如月湖），裡面一閃一閃冒出小光點、水面的反光一條條亮起又淡掉，整片微微發亮
       shimmer: [{ at: [欄, 列, 寬, 高], color: '#a8dcff', power: 1, wake: true }, …]
       wake＝先暗暗的，等自由行動「走到就觸發」的鏡頭聚焦到這一塊（看到它）才慢慢亮起來
   ・黑霧（劇情設定 miasma）：畫面裡走得到的地方不時冒出一團黑霧，慢慢長大、往上飄、再散掉，像整間屋子被詛咒
       miasma: { rate: 每秒冒幾團, size: 一團多大（格）}
   ・角色身上纏著黑霧（角色欄位 miasma: true）：人變成暗暗的影子，身邊一直有黑霧繞著轉、往上冒
       miasma: 'aura'＝只有黑霧繞著轉、往上冒，人照樣看得清楚（沒有紅眼睛）
   ・腐蝕的痕跡（角色欄位 corrode: true）：走過的地方留下一個個冒泡的腐蝕腳印，站著不動時腳底也一直有一灘，過一陣子慢慢淡掉
       corrode: 'spot'＝只冒出一小塊、固定在同一個地方不會擴散也不會消失（例如回憶05 床單上的一小塊腐蝕），黑霧照常從身上冒
   ・黑霧多寡（角色欄位 miasmaAmount: 0～1）：身上冒的霧團數量，0.5＝少一半
   ・一大團黑霧（puff）：自由行動「走到就觸發」設了黑霧位置時，在那裡突然冒出一大團（嚇人用）
   特效都畫在黑幕上面（暗的地方也看得到）。 */
const StoryFx = (() => {
  // 湖面閃爍：spark＝每秒冒幾顆小光點（範圍越大越多，這是每 10 格面積的數量）、sparkLife＝一顆亮多久（秒，[最短, 最長]）
  //   glint＝每秒幾條水面反光（橫的短線）、glintLife＝一條亮多久、glow＝整片發亮最亮多亮（0～1）、breathe＝整片一明一暗幾秒一輪
  //   dim＝還沒被看到（wake）時亮度剩幾成、wakeSecs＝看到後花幾秒亮起來
  const SHIMMER = { spark: 1.1, sparkLife: [.5, 1.3], glint: .9, glintLife: [.8, 1.8], glow: .16, breathe: 3.2, dim: .25, wakeSecs: 2.5 };
  // 黑霧：life＝一團存在幾秒、grow＝前幾成的時間在長大、rise＝往上飄幾格、max＝畫面上最多幾團、far＝離被操控的角色至少幾格才冒
  //   core／mid＝中間和外圈的顏色（R, G, B, 透明度）
  const MIASMA = { life: [3.5, 6], grow: .35, rise: .8, max: 9, far: 1.5, core: [4, 2, 8, .9], mid: [20, 9, 30, .55] };
  // 角色身上的黑霧：blobs＝同時有幾團霧（有腳底腐蝕的角色改成每個腐蝕痕跡冒一團）、life＝每團從冒出來到飄走消失要幾秒、rise＝飄多高（角色身高的幾倍）
  //   sway＝往上飄時左右晃多大、ring／center＝飄的霧團、身體中間那團多濃（0～1）
  //   wisps＝頭上往上冒的細煙有幾縷（0＝不畫；畫了很像臭味，所以關掉）、dark＝人變多暗（CSS 的亮度，越小越暗）
  //   eyes＝黑霧裡隱約透出來的紅眼睛（角色圖 64×64 的像素，照小時候的阿瓦倫量的；面向後面不畫）、eyeColor＝顏色
  const AURA = { blobs: 12, life: 3.5, rise: 1, sway: .35, ring: .4, center: .28, wisps: 0, dark: .32,
    eyes: { front: [[26, 38], [37, 38]], left: [[24, 38]], right: [[39, 38]] }, eyeColor: [255, 60, 60] };

  // 腐蝕的痕跡：step＝走多遠（像素）留一個腳印、life＝一個痕跡留幾秒、r＝腳印多大（像素，[最小, 最大]）、under＝站著時腳底那一灘多大
  //   calm＝黑霧濃淡（miasmaLevel）低於這個就不再留新的腐蝕（被安撫、控制住了）
  //   side＝左右腳錯開多少（像素）、cracks＝要不要畫裂痕（遊戲裡的腐蝕有，劇情腳印先不要）、liquid＝遊戲的畫法沒載入時用的顏色（樣子和顏色照遊戲裡阿瓦倫攻擊的腐蝕，見 js/attack-fx.js 的 SCORCH）
  const CORRODE = { step: 18, life: 7, r: [6.4, 9.2], under: 18, side: 6, cracks: false, calm: .5, liquid: [22, 12, 30] };
  // 一小塊固定的腐蝕（corrode: 'spot'）：r＝多大（像素，橫的半徑）、grow＝花幾秒從一點滲開到這麼大、dx／dy＝離角色腳底中心往右／往下幾像素
  //   core＝中間深色、rim＝邊緣透出的紫光（R, G, B）、bubbles＝表面一直有幾顆小泡泡冒出來破掉
  //   fade＝演出「腐蝕消失」時花幾秒淡掉
  const SPOT = { r: 7, grow: 1.6, fade: 1.8, dx: 4, dy: 2, core: [26, 10, 34], rim: [150, 70, 210], bubbles: 0 };

  let cfg = null, T = 0, sparks = [], glints = [], puffs = [], miasmaT = 0, marks = [];
  const spots = new Map();   // corrode: 'spot' 的角色 → 那一塊腐蝕（冒出來就固定在那裡）
  const spotGone = new Set();   // 那一塊已經消失的角色：之後黑霧再濃也不再冒
  const walked = new Map();   // 每個會留腐蝕痕跡的角色：上一個腳印的位置、下一步是左腳還是右腳
  const woke = new Map();   // 已經被看到的閃爍範圍 → 從什麼時候開始亮
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hexRgb = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const areas = () => (Array.isArray(cfg?.shimmer) ? cfg.shimmer : []).filter(s => Array.isArray(s?.at) && s.at.length === 4);

  function reset(sceneCfg) { cfg = sceneCfg || null; T = 0; sparks = []; glints = []; puffs = []; miasmaT = 1.2; woke.clear(); marks = []; walked.clear(); spots.clear(); spotGone.clear(); }
  // 鏡頭聚焦到這一點（格）：範圍裡有設 wake 的閃爍開始亮起來
  function wake(c, r) { for (const s of areas()) { const [x, y, w, h] = s.at; if (c >= x - 1 && c <= x + w + 1 && r >= y - 1 && r <= y + h + 1 && !woke.has(s)) woke.set(s, T); } }
  function areaLevel(s) {   // 這一塊現在多亮（0～1）
    if (!s.wake) return 1;
    const at = woke.get(s); if (at == null) return SHIMMER.dim;
    return SHIMMER.dim + (1 - SHIMMER.dim) * clamp((T - at) / SHIMMER.wakeSecs, 0, 1);
  }
  // 橢圓（湖的形狀）裡隨機一點（像素）
  function inOval([x, y, w, h]) {
    const t = Math.random() * Math.PI * 2, k = Math.sqrt(Math.random()) * .92;
    return [(x + w / 2 + Math.cos(t) * w / 2 * k) * CELL, (y + h / 2 + Math.sin(t) * h / 2 * k) * CELL];
  }
  // 一大團黑霧（x, y：像素）
  function burst(x, y, big = 1) {
    for (let i = 0; i < 4; i++) puffs.push(makePuff(x + rnd(-.6, .6) * CELL, y + rnd(-.4, .4) * CELL, (cfg?.miasma?.size || 2) * big * rnd(.9, 1.3)));
  }
  function makePuff(x, y, size) {
    return { x, y, size: size * CELL, t: 0, life: rnd(...MIASMA.life), seed: Math.random() * 100, blobs: Array.from({ length: 6 }, () => ({ a: Math.random() * Math.PI * 2, d: rnd(.1, .45), s: rnd(.45, .8), sp: rnd(-.5, .5) })) };
  }
  // 每一格畫面：view＝目前畫面範圍（像素 {x, y, w, h}）、open(欄, 列)＝這格走得到嗎、who＝被操控的角色（黑霧不要冒在臉上）
  function update(dt, view, open, who, actors) {
    T += dt;
    stepMarks(dt, actors);
    // 湖面閃爍：冒新的光點、反光
    for (const s of areas()) {
      const lv = areaLevel(s), [, , w, h] = s.at, size = Math.max(1, w * h / 10), pw = Number(s.power) > 0 ? Number(s.power) : 1;
      if (Math.random() < SHIMMER.spark * size * pw * lv * dt) { const [x, y] = inOval(s.at); sparks.push({ s, x, y, t: 0, life: rnd(...SHIMMER.sparkLife), r: rnd(1.2, 2.6) }); }
      if (Math.random() < SHIMMER.glint * size * pw * lv * dt) { const [x, y] = inOval(s.at); glints.push({ s, x, y, t: 0, life: rnd(...SHIMMER.glintLife), len: rnd(.3, .9) * CELL }); }
    }
    for (const p of sparks) p.t += dt;
    for (const p of glints) p.t += dt;
    sparks = sparks.filter(p => p.t < p.life); glints = glints.filter(p => p.t < p.life);
    // 黑霧：每隔一陣子在畫面裡挑一格走得到的地方冒一團
    const M = cfg?.miasma;
    if (M && Number(M.rate) > 0 && view && (miasmaT -= dt) <= 0) {
      miasmaT = rnd(.5, 1.5) / Number(M.rate);
      if (puffs.length < MIASMA.max) for (let i = 0; i < 12; i++) {
        const c = Math.floor(rnd(view.x, view.x + view.w) / CELL), r = Math.floor(rnd(view.y, view.y + view.h) / CELL);
        const x = (c + .5) * CELL, y = (r + .5) * CELL;
        if (!open(c, r) || (who && Math.hypot(who.x - x, who.y - y) < MIASMA.far * CELL)) continue;
        puffs.push(makePuff(x, y, (Number(M.size) || 2) * rnd(.7, 1.15))); break;
      }
    }
    for (const p of puffs) p.t += dt;
    puffs = puffs.filter(p => p.t < p.life);
  }
  // ---- 腐蝕的痕跡（角色欄位 corrode）----
  // 形狀和畫法跟遊戲裡阿瓦倫攻擊留在地上的腐蝕一樣（js/attack-fx.js 的 makeScorchMark／drawScorchMark），只是小一點。
  // 身上有黑霧（miasma）的角色，黑霧改從這些腐蝕痕跡往上冒（fog）。
  function makeMark(x, y, r, under, fog, owner) {
    const life = CORRODE.life * (under ? .6 : 1), glow = { t: life };   // glow.t：還剩幾秒，痕跡透出紫光（跟遊戲的腐蝕池一樣一明一暗）
    const shape = typeof makeScorchMark === 'function' ? makeScorchMark(x, y, r / .8, glow, 'corrosion') : null;   // ÷0.8：遊戲的腐蝕焦痕外觀會縮成 0.8 倍
    if (shape && !CORRODE.cracks) shape.cracks = [];   // 拿掉裂痕
    return { x, y, r, t: 0, life, under, glow, shape, fog, owner, seed: Math.random() * 100, fogPh: Math.random() };
  }
  function stepMarks(dt, actors) {
    for (const m of marks) { m.t += dt; m.glow.t = m.life - m.t; }
    marks = marks.filter(m => m.t < m.life);
    for (const [a, s] of spots) { s.t += dt; if (s.fadeIn != null && (s.fadeIn -= dt) <= -SPOT.fade) { spots.delete(a); spotGone.add(a); } }
    for (const a of actors || []) {
      if (a.corrode === 'spot') {   // 一小塊固定的腐蝕：黑霧第一次濃到 calm 以上才冒出來，之後就一直留在原地
        if (!spots.has(a) && !spotGone.has(a) && !a.hidden && level(a) >= CORRODE.calm) spots.set(a, makeSpot(a));
        continue;
      }
      if (!a.corrode || a.hidden || level(a) < CORRODE.calm) { walked.delete(a); continue; }   // 黑霧淡到 calm 以下（被安撫了）：不再留新的腐蝕
      const fx = a.x, fy = a.y + 15, fog = !!a.miasma;   // 腳底
      let w = walked.get(a);
      if (!w) { w = { x: fx, y: fy, foot: 1, still: 0 }; walked.set(a, w); }
      if (Math.hypot(fx - w.x, fy - w.y) >= CORRODE.step) {   // 走了一步：留一個腳印（左右腳錯開）
        const horiz = a.dir === 'left' || a.dir === 'right';
        marks.push(makeMark(fx + (horiz ? 0 : w.foot * CORRODE.side), fy + (horiz ? w.foot * CORRODE.side * .6 : 0), rnd(...CORRODE.r), false, fog, a));
        w.x = fx; w.y = fy; w.foot = -w.foot; w.still = 0;
      } else if ((w.still -= dt) <= 0) {   // 站著不動：腳底一直滲出一灘
        marks.push(makeMark(fx + rnd(-2, 2), fy + rnd(-1, 1), CORRODE.under * rnd(.8, 1.1), true, fog, a)); w.still = rnd(.7, 1.1);
      }
    }
  }
  // 一小塊腐蝕的形狀：不規則的一攤（邊緣一圈高低不平），位置照角色當下的腳底＋SPOT.dx／dy
  function makeSpot(a) {
    const n = 14, edge = Array.from({ length: n }, () => rnd(.72, 1.12));
    return { owner: a, x: a.x + (Number(a.corrodeDx) || 0) + SPOT.dx, y: a.y + 15 + (Number(a.corrodeDy) || 0) + SPOT.dy, t: 0, edge,
      bubbles: Array.from({ length: SPOT.bubbles }, () => ({ ph: Math.random(), sp: rnd(.5, .9), a: Math.random() * Math.PI * 2, d: rnd(.1, .6) })) };
  }
  // 演出「腐蝕消失」：delay 秒後開始淡掉（-1＝馬上不見，跳行預覽用）；還沒冒出來的話之後也不會冒
  function fadeSpot(a, delay) {
    const s = spots.get(a);
    if (!s || delay < 0) { spots.delete(a); spotGone.add(a); return; }
    if (s.fadeIn == null) s.fadeIn = delay;
  }
  function spotPath(g, s, R) {   // 照 edge 畫一圈平滑的不規則形狀（扁的，躺在床單上）
    const n = s.edge.length, pt = i => { const k = s.edge[(i + n) % n], ang = (i / n) * Math.PI * 2; return [s.x + Math.cos(ang) * R * k, s.y + Math.sin(ang) * R * k * .62]; };
    g.beginPath();
    for (let i = 0; i <= n; i++) { const [x0, y0] = pt(i), [x1, y1] = pt(i + 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(x0, y0, mx, my); }
    g.closePath();
  }
  function drawSpot(g, s) {
    const grow = Math.min(1, s.t / SPOT.grow), R = SPOT.r * (1 - Math.pow(1 - grow, 2)) + .5;   // 從一點慢慢滲開，越到後面越慢
    const pulse = .5 + .5 * Math.sin(T * 2.2 + s.edge[0] * 9);   // 紫光一明一暗
    g.save();
    const out = s.fadeIn != null && s.fadeIn < 0 ? Math.max(0, 1 + s.fadeIn / SPOT.fade) : 1;   // 腐蝕消失：慢慢淡掉
    g.globalAlpha = Math.min(1, s.t / .4) * out;
    spotPath(g, s, R * 1.25); g.fillStyle = rgba(SPOT.rim, .18 + .12 * pulse); g.fill();   // 外圈：床單被侵蝕、透出淡淡紫光
    spotPath(g, s, R); g.fillStyle = rgba(SPOT.core, .92); g.fill();   // 中間：深色的腐蝕
    g.lineWidth = 1; g.strokeStyle = rgba(SPOT.rim, .35 + .25 * pulse); g.stroke();
    spotPath(g, s, R * .45); g.fillStyle = rgba(SPOT.rim, .12 + .1 * pulse); g.fill();   // 中心一點濕濕的反光
    if (grow >= 1) for (const b of s.bubbles) {   // 小泡泡：從表面冒出來、變大、破掉，再換個地方冒
      const p = (T * b.sp + b.ph) % 1, x = s.x + Math.cos(b.a + Math.floor(T * b.sp + b.ph)) * R * b.d, y = s.y + Math.sin(b.a) * R * b.d * .5;
      g.globalAlpha = Math.sin(p * Math.PI) * .8 * out; g.beginPath(); g.arc(x, y, .6 + p * 1.4, 0, Math.PI * 2);
      g.strokeStyle = rgba(SPOT.rim, .9); g.lineWidth = .8; g.stroke();
    }
    g.restore();
  }
  const markAlpha = m => { const k = m.t / m.life; return Math.min(1, m.t / .25) * (k < .7 ? 1 : 1 - (k - .7) / .3) * (m.under ? .75 : .9); };   // 0.25 秒浮現、最後三成時間淡掉
  // owner 沒填：畫地上的痕跡（躺在床上的人留的不畫）；owner 填角色：只畫這個人的（躺床的人：畫在床上、人的下面，不然會被床蓋住）
  const inBed = a => !!a?.sitting?.bed;
  // which：沒填＝腳印和那一小塊都畫；'spot'＝只畫那一小塊（躺床的人：畫在身體上、束縛帶下面）；'marks'＝只畫腳印
  function drawMarks(g, owner, which) {
    if (which !== 'marks') for (const s of spots.values()) if (owner ? s.owner === owner : !inBed(s.owner)) drawSpot(g, s);
    if (!marks.length || which === 'spot') return;
    for (const m of marks) {
      if (owner ? m.owner !== owner : inBed(m.owner)) continue;
      const a = markAlpha(m);
      if (m.shape && typeof drawScorchMark === 'function') { drawScorchMark(g, m.shape, a); continue; }
      g.save(); g.globalAlpha = a; g.fillStyle = rgba(CORRODE.liquid, .92);   // 遊戲的畫法沒載入時（例如單獨開的頁面）：畫一個簡單的扁圓
      g.beginPath(); g.ellipse(m.x, m.y, m.r, m.r * .55, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  // 從腐蝕痕跡往上冒的黑霧：每個痕跡冒一團，往上飄、左右晃、變大、淡掉，再從痕跡重新冒（痕跡消失就不冒了）
  function drawMarkFog(g, size) {
    const R = size * .32;
    g.save();
    for (const m of marks) {
      if (!m.fog) continue;
      const t = m.t / AURA.life + m.fogPh, p = t % 1, seed = m.seed + Math.floor(t) * 3.71;
      const x = m.x + Math.sin(p * 3.2 + seed) * R * AURA.sway, y = m.y - p * size * AURA.rise;
      drawBlob(g, x, y, R * (.35 + .55 * p), AURA.ring * Math.sin(p * Math.PI) * markAlpha(m) * level(m.owner));   // 一開始淡淡浮現、中間最濃、最後淡掉
    }
    g.restore();
  }
  // 湖面閃爍：整片微微發亮＋反光＋小光點（用「加亮」疊上去）
  function drawShimmer(g) {
    if (!areas().length) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const s of areas()) {
      const [x, y, w, h] = s.at, col = hexRgb(s.color) || [168, 220, 255], lv = areaLevel(s);
      const breathe = .65 + .35 * Math.sin(T * Math.PI * 2 / SHIMMER.breathe);
      const cx = (x + w / 2) * CELL, cy = (y + h / 2) * CELL, rx = w / 2 * CELL, ry = h / 2 * CELL;
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, rgba(col, SHIMMER.glow * breathe * lv)); grad.addColorStop(.6, rgba(col, SHIMMER.glow * .55 * breathe * lv)); grad.addColorStop(1, rgba(col, 0));
      g.fillStyle = grad; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
    }
    for (const p of glints) {   // 水面反光：橫的一條細光，從中間往兩邊拉長再淡掉
      const col = hexRgb(p.s.color) || [168, 220, 255], k = p.t / p.life, a = Math.sin(k * Math.PI) * .55, L = p.len * (.4 + k * .6);
      const lg = g.createLinearGradient(p.x - L, 0, p.x + L, 0);
      lg.addColorStop(0, rgba(col, 0)); lg.addColorStop(.5, rgba([255, 255, 255], a)); lg.addColorStop(1, rgba(col, 0));
      g.fillStyle = lg; g.fillRect(p.x - L, p.y - .8, L * 2, 1.6);
    }
    for (const p of sparks) {   // 小光點：四角星一閃（變大再縮小）
      const col = hexRgb(p.s.color) || [168, 220, 255], s = Math.sin(p.t / p.life * Math.PI), L = p.r * 2.6 * s, W = p.r * .5 * s;
      if (s < .05) continue;
      const rg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      rg.addColorStop(0, rgba(col, .5 * s)); rg.addColorStop(1, rgba(col, 0));
      g.fillStyle = rg; g.fillRect(p.x - p.r * 4, p.y - p.r * 4, p.r * 8, p.r * 8);
      g.beginPath(); g.moveTo(p.x, p.y - L); g.lineTo(p.x + W, p.y - W); g.lineTo(p.x + L, p.y); g.lineTo(p.x + W, p.y + W);
      g.lineTo(p.x, p.y + L); g.lineTo(p.x - W, p.y + W); g.lineTo(p.x - L, p.y); g.lineTo(p.x - W, p.y - W); g.closePath();
      g.fillStyle = rgba([235, 248, 255], .9 * s); g.fill();
    }
    g.restore();
  }
  // 一團霧：好幾個圓形漸層疊在一起，各自慢慢轉
  function drawBlob(g, x, y, r, alpha) {
    if (r < 1 || alpha <= .01) return;
    const grad = g.createRadialGradient(x, y, 0, x, y, r), c = MIASMA.core, m = MIASMA.mid;
    grad.addColorStop(0, rgba(c, c[3] * alpha)); grad.addColorStop(.55, rgba(m, m[3] * alpha)); grad.addColorStop(1, rgba(m, 0));
    g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function drawMiasma(g) { drawPuffs(g, puffs, T); }
  // 畫一堆黑霧團（list＝霧團、time＝這套特效跑了幾秒）：劇情的黑霧和地圖的黑霧（js/map-miasma.js）共用這一份畫法
  function drawPuffs(g, list, time) {
    if (!list.length) return;
    const T = time;
    g.save();
    for (const p of list) {
      const k = p.t / p.life, grow = clamp(k / MIASMA.grow, 0, 1), fade = k < MIASMA.grow ? grow : 1 - (k - MIASMA.grow) / (1 - MIASMA.grow);
      const lift = k * MIASMA.rise * CELL, R = p.size / 2 * (.5 + .5 * grow);
      for (const b of p.blobs) {
        const a = b.a + T * b.sp, d = b.d * R * 2;
        drawBlob(g, p.x + Math.cos(a) * d, p.y - lift + Math.sin(a) * d * .6 - R * .3, R * b.s * (1 + k * .4), fade);
      }
    }
    g.restore();
  }
  // 角色身上的黑霧：繞著身體轉的霧團＋往上冒的細煙
  // 黑霧濃淡：角色的 miasmaK（0～1，劇情每頁 miasmaLevel 設定、js/story-scene.js 慢慢變過去）；沒設＝1（照常）
  const level = a => (a && a.miasmaK != null ? a.miasmaK : 1);
  function drawAura(g, a, size) {
    const cx = a.x, cy = a.y - size * .22, R = size * .32, lv = level(a);
    if (lv <= .01) return;
    g.save();
    // 每團霧：從身體周圍冒出來 → 一邊左右晃一邊往上飄、慢慢變大 → 淡掉消失，接著在別的位置重新冒出來
    const rnd = s => { const v = Math.sin(s) * 43758.5453; return v - Math.floor(v); };   // 固定的亂數（同一輪同一團位置不變）
    // 有腐蝕腳印的角色：黑霧改從地上的痕跡冒（drawMarkFog），身上不另外冒；只有一小塊腐蝕（'spot'）的照常從身上冒
    // miasmaAmount（角色欄位，0～1）：霧團數量，0.5＝少一半
    const amt = Number.isFinite(Number(a.miasmaAmount)) && a.miasmaAmount !== '' ? Math.max(0, Math.min(1, Number(a.miasmaAmount))) : 1;
    const blobs = a.corrode && a.corrode !== 'spot' ? 0 : Math.round(AURA.blobs * amt);
    for (let i = 0; i < blobs; i++) {
      const t = T / AURA.life + i / blobs, p = t % 1, seed = i * 7.13 + Math.floor(t) * 3.71;
      const sx = cx + (rnd(seed) - .5) * R * 2.2, sy = cy + R * (.1 + rnd(seed + 1) * 1.1);   // 冒出來的位置：身體周圍、偏下半身
      const x = sx + Math.sin(p * 3.2 + seed) * R * AURA.sway, y = sy - p * size * AURA.rise;
      drawBlob(g, x, y, R * (.45 + .5 * p), AURA.ring * Math.sin(p * Math.PI) * lv);   // 一開始淡淡浮現、中間最濃、最後淡掉
    }
    const aura = a.miasma === 'aura';   // 只有黑霧：身體中間那團淡一點、不畫紅眼睛，人才看得清楚
    drawBlob(g, cx, cy, R * 1.6, (aura ? AURA.center * .35 : AURA.center) * lv * amt);
    const k = size / 64, glow = (.55 + .3 * Math.sin(T * 2.3)) * lv;   // 紅眼睛：一明一暗
    for (const [px, py] of aura ? [] : AURA.eyes[a.dir] || []) {
      const x = a.x + (px - 32) * k, y = a.y + 18 - size + py * k, rg = g.createRadialGradient(x, y, 0, x, y, 4);
      rg.addColorStop(0, rgba(AURA.eyeColor, glow)); rg.addColorStop(1, rgba(AURA.eyeColor, 0));
      g.fillStyle = rg; g.fillRect(x - 4, y - 4, 8, 8);
    }
    for (let i = 0; i < AURA.wisps; i++) {   // 細煙：從身上往上捲、變淡
      const p = (T * .35 + i / AURA.wisps) % 1, x0 = cx + (i - (AURA.wisps - 1) / 2) * size * .12;
      g.globalAlpha = Math.sin(p * Math.PI) * .7 * lv;
      g.beginPath();
      for (let k = 0; k <= 8; k++) { const q = k / 8, yy = cy - R * .2 - p * size * .5 - q * size * .35, xx = x0 + Math.sin(q * 5 + T * 2 + i) * (2 + q * 5); if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
      g.strokeStyle = 'rgba(20,8,30,.85)'; g.lineWidth = 3; g.stroke();
    }
    g.restore();
  }
  // 畫在黑幕上面：閃爍、黑霧、角色身上的黑霧
  function draw(g, actors, size) {
    drawShimmer(g);
    drawMiasma(g);
    drawMarkFog(g, size);
    for (const a of actors || []) if (a.miasma && !a.hidden) drawAura(g, a, size);
  }
  return { SHIMMER, MIASMA, AURA, CORRODE, SPOT, reset, fadeSpot, wake, burst, update, draw, drawMarks, makePuff, drawPuffs, darkFilter: () => `brightness(${AURA.dark}) saturate(.4)` };
})();
