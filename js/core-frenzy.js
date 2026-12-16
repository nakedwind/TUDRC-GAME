// ============================================================
//  異質核心甦醒：異質體狂暴化、燈光變紅、BOSS 血條與大橫幅
//  ・有核心醒著（還沒打破）＝狂暴期間：所有異質體（包括之後召喚出來的）跑得更快、打得更痛，身上冒紅光，
//    離核心太遠就衝回核心身邊守著（守在 guardR 格內；被引開超過 leash 格又會跑回去）。
//  ・狂暴期間後室的燈光整體變成紅色調、慢慢脈動。核心全部打破後恢復正常。
//  ・核心醒著時畫面上方有 BOSS 血條；醒來、進入第二階段時畫面中間跳一條大橫幅。
//  數值都在下面的 CORE_FRENZY。
// ============================================================
const CORE_FRENZY = {
  speed: 1.5,          // 異質體移動速度倍率
  dmg: 1.3,            // 異質體攻擊力倍率（打溫特、打哨兵）
  guardR: 4,           // 回到核心幾格內就算到了（開始正常戰鬥）
  leash: 9,            // 離核心超過幾格就跑回去
  tint: [190, 80, 255], // 燈光色調（紫色；想改紅色可以用 [255, 70, 60]）
  tintAlpha: .42,      // 色調強度（0～1）
  tintPulse: .08,      // 脈動幅度
  banner: 3.2,         // 大橫幅顯示幾秒
};
const coreFrenzyActive = () => !!(G && !MAP_SAFE && G.cores && G.cores.some(c => c.awake && !c.dead));

// ---- 每幀（game.js 的 update 呼叫）：狂暴加成套上／拿掉 ----
function updateCoreFrenzy(dt) {
  if (!G || !G.enemies) return;
  const on = coreFrenzyActive();
  for (const e of G.enemies) {
    if (e.elite || e.capKing || e.pearlBoss || e.bigSlime || e.bananaEmperor || e.gourdKing || e.mothBoss || e.ratKing || e.ratKingHand || e.behavior === 'milkfishKing') continue;   // 菁英怪用自己的數值，不套狂暴加成（js/elite-bird-head.js、js/elite-cap-king.js、js/pearl-elder.js；金蕉大王要一直慢慢走，js/banana-emperor.js）
    if (e.coreGiveUpT > 0) e.coreGiveUpT -= dt;
    if (on && !e.frenzy && e.hp > 0) {
      e.frenzy = { speed: e.speed, sentryDamage: e.sentryDamage, playerDamage: e.playerDamage };
      e.speed *= CORE_FRENZY.speed;
      e.sentryDamage = (e.sentryDamage ?? 14) * CORE_FRENZY.dmg;
      e.playerDamage = (e.playerDamage ?? 12) * CORE_FRENZY.dmg;
      e.coreReturning = true;
    } else if (!on && e.frenzy) {
      e.speed = e.frenzy.speed; e.sentryDamage = e.frenzy.sentryDamage; e.playerDamage = e.frenzy.playerDamage;
      e.frenzy = null; e.coreReturning = false;
    }
  }
  if (G.coreBanner) { G.coreBanner.t += dt; if (G.coreBanner.t > CORE_FRENZY.banner) G.coreBanner = null; }
}
// 狂暴的異質體要不要衝回核心（js/enemy-ai.js 呼叫）：回傳要去的核心，不用就回傳 null
function frenzyCoreGoal(e) {
  if (!e.frenzy || e.coreGiveUpT > 0) return null;
  if (G.finalStage) return null;   // 最終關卡（台北車站大廳）：怪物不守核心，一律往營地打（js/final-stage.js）
  let core = null, d = Infinity;
  for (const c of G.cores) if (c.awake && !c.dead && !c.hidden) { const dd = Math.hypot(c.x - e.x, c.y - e.y); if (dd < d) { d = dd; core = c; } }
  if (!core) return null;
  if (e.coreReturning && d <= CORE_FRENZY.guardR * CELL) e.coreReturning = false;   // 到了：開始守著
  else if (!e.coreReturning && d > CORE_FRENZY.leash * CELL) e.coreReturning = true;   // 被引開太遠：跑回去
  return e.coreReturning ? core : null;
}

// ---- 畫面 ----
// 狂暴的異質體腳下的紅光（render.js 畫異質體之前呼叫）
function drawFrenzyAura(ctx, e) {
  if (!e.frenzy) return;
  const t = performance.now() / 1000, k = .75 + .25 * Math.sin(t * 6 + e.x * .05);
  ctx.save();
  const g = ctx.createRadialGradient(e.x, e.y + 6, 2, e.x, e.y + 6, 26);
  g.addColorStop(0, `rgba(255,60,50,${.5 * k})`); g.addColorStop(1, 'rgba(255,40,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(e.x, e.y + 6, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 燈光變紅：亮的地方乘上紅色（暗處還是暗的），慢慢脈動（render.js 在黑幕和燈光之後呼叫）
function drawFrenzyTint(ctx) {
  if (!coreFrenzyActive()) return;
  const t = performance.now() / 1000, a = CORE_FRENZY.tintAlpha + Math.sin(t * 2.2) * CORE_FRENZY.tintPulse;
  const [r, g, b] = CORE_FRENZY.tint;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(OX, OY, COLS * CELL, ROWS * CELL);
  ctx.restore();
}
// 醒來、第二階段：大橫幅（js/anomalous-core.js 呼叫）
function coreBanner(text, sub, color = '#ff5a6e') { if (G) G.coreBanner = { text, sub, color, t: 0 }; }
// 螢幕座標：上方的 BOSS 血條、中間的大橫幅（render.js 最後呼叫）
function drawCoreBossUI(ctx, cv) {
  if (!G || MAP_SAFE || !G.cores) return;
  const awake = G.cores.filter(c => c.awake && !c.dead && !c.carried);   // 抱在珍珠大童身上的核心：血條跟著大童畫（js/pearl-elder.js 的 pearlBossBars）
  awake.slice(0, 3).forEach((c, i) => {
    const w = Math.min(520, cv.width * .45), h = 14, x = (cv.width - w) / 2, y = 58 + i * 40;   // 放在任務文字下面
    const ratio = Math.max(0, c.hp / c.maxhp), hit = c.hitT > 0;
    ctx.save();
    ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)';
    const label = '異質核心' + (awake.length > 1 ? ' ' + (i + 1) : '') + (c.phase === 2 ? '・第二階段' : '');
    ctx.strokeText(label, cv.width / 2, y - 3); ctx.fillStyle = c.phase === 2 ? '#ff8ad8' : '#e3b8ff'; ctx.fillText(label, cv.width / 2, y - 3);
    ctx.fillStyle = 'rgba(10,6,16,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeStyle = c.phase === 2 ? '#ff5fd2' : '#a970ff'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, c.phase === 2 ? '#ff3f9a' : '#7b3cff'); grad.addColorStop(1, c.phase === 2 ? '#ff8ad8' : '#c78bff');
    ctx.fillStyle = hit ? '#ffffff' : grad; ctx.fillRect(x, y, w * ratio, h);
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;   // 每 10% 一條刻度
    for (let k = 1; k < 10; k++) { ctx.beginPath(); ctx.moveTo(x + w * k / 10, y); ctx.lineTo(x + w * k / 10, y + h); ctx.stroke(); }
    ctx.restore();
  });
  // 菁英怪的血條：接在核心血條下面（js/elite-bird-head.js）
  // 一列一組：鳥頭大隊長一條一列；好幾隻大夯吉寶（js/elite-cap-king.js）擠在同一列，血條縮短並排；珍珠大童和牠身上的核心（js/pearl-elder.js）同一列
  const rows = (typeof eliteBossBars === 'function' ? eliteBossBars() : []).map(bar => [bar]);
  const capBars = typeof capKingBossBars === 'function' ? capKingBossBars() : [];
  if (capBars.length) rows.push(capBars);
  const pearlBars = typeof pearlBossBars === 'function' ? pearlBossBars() : [];
  if (pearlBars.length) rows.push(pearlBars);
  const bigSlimeBarList = typeof bigSlimeBars === 'function' ? bigSlimeBars() : [];   // 大史萊姆和肚子裡的核心（js/big-slime.js）
  if (bigSlimeBarList.length) rows.push(bigSlimeBarList);
  const mothBars = typeof mothBossBars === 'function' ? mothBossBars() : [];   // 人面蝶后和牠抱著的核心（js/moth-boss.js）
  if (mothBars.length) rows.push(mothBars);
  const poolBars = typeof poolBossBars === 'function' ? poolBossBars() : [];   // 池核的巨大比基尼小丑魚（js/pool-boss.js）
  if (poolBars.length) rows.push(poolBars);
  const fishKingBarList = typeof fishKingBars === 'function' ? fishKingBars() : [];   // W118 的魚頭王（js/fish-king.js）
  if (fishKingBarList.length) rows.push(fishKingBarList);
  const queenBars = typeof loofahQueenBars === 'function' ? loofahQueenBars() : [];   // 絲瓜女王和吊著的核心（js/loofah-queen.js）
  if (queenBars.length) rows.push(queenBars);
  const emperorBars = typeof bananaEmperorBars === 'function' ? bananaEmperorBars() : [];   // 金蕉大王（js/banana-emperor.js）
  if (emperorBars.length) rows.push(emperorBars);
  const gourdBars = typeof gourdKingBars === 'function' ? gourdKingBars() : [];   // 葫蘆猴王（js/gourd-king.js）
  if (gourdBars.length) rows.push(gourdBars);
  const ratBars = typeof ratKingBars === 'function' ? ratKingBars() : [];   // 花蓮老鼠王（js/rat-king.js）
  if (ratBars.length) rows.push(ratBars);
  const milkfishBars = typeof milkfishKingBars === 'function' ? milkfishKingBars() : [];   // 虱目魚王和肚子裡的核心（js/milkfish-king.js）
  if (milkfishBars.length) rows.push(milkfishBars);
  rows.slice(0, 3).forEach((row, j) => {
    const i = Math.min(3, awake.length) + j;
    const W = Math.min(520, cv.width * .45), gap = 14, h = 14, y = 58 + i * 40;
    const w = (W - gap * (row.length - 1)) / row.length, ticks = row.length > 1 ? 5 : 10;
    row.forEach((bar, n) => {
      const x = (cv.width - W) / 2 + n * (w + gap), cx = x + w / 2;
      ctx.save();
      ctx.font = 'bold ' + (row.length > 1 ? 13 : 15) + 'px "Microsoft JhengHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)';
      ctx.strokeText(bar.label, cx, y - 3); ctx.fillStyle = bar.text; ctx.fillText(bar.label, cx, y - 3);
      ctx.fillStyle = 'rgba(16,10,4,.85)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
      ctx.strokeStyle = bar.frame; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, bar.colors[0]); grad.addColorStop(1, bar.colors[1]);
      ctx.fillStyle = bar.hit ? '#ffffff' : grad; ctx.fillRect(x, y, w * Math.max(0, bar.ratio), h);
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;   // 刻度：並排時每 20% 一條
      for (let k = 1; k < ticks; k++) { ctx.beginPath(); ctx.moveTo(x + w * k / ticks, y); ctx.lineTo(x + w * k / ticks, y + h); ctx.stroke(); }
      ctx.restore();
    });
  });
  const b = G.coreBanner; if (!b) return;
  const T = CORE_FRENZY.banner, inT = .35, outT = .6;
  const k = b.t < inT ? b.t / inT : b.t > T - outT ? Math.max(0, (T - b.t) / outT) : 1;
  const ease = 1 - (1 - k) * (1 - k), cy = cv.height * .42, bh = 96 * ease;
  ctx.save();
  const band = ctx.createLinearGradient(0, 0, cv.width, 0);
  band.addColorStop(0, 'rgba(0,0,0,0)'); band.addColorStop(.2, 'rgba(0,0,0,.72)'); band.addColorStop(.8, 'rgba(0,0,0,.72)'); band.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = band; ctx.fillRect(0, cy - bh / 2, cv.width, bh);
  const edge=ctx.createLinearGradient(cv.width*.15,0,cv.width*.85,0);
  edge.addColorStop(0,'transparent');edge.addColorStop(.2,'#888888');edge.addColorStop(.8,'#888888');edge.addColorStop(1,'transparent');
  ctx.fillStyle = edge; ctx.globalAlpha = ease; ctx.fillRect(cv.width * .15, cy - bh / 2, cv.width * .7, 2); ctx.fillRect(cv.width * .15, cy + bh / 2 - 2, cv.width * .7, 2);
  const slide = (1 - ease) * 60;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = '#ffffff'; ctx.fillText('⚠ ' + b.text + ' ⚠', cv.width / 2 + slide, b.sub ? cy - 12 : cy);   // 有小字：大字往上讓位置；沒有小字：放在黑色條正中間
  if (b.sub) { ctx.font = 'bold 17px "Microsoft JhengHei", sans-serif'; ctx.fillStyle = '#ff5a62'; ctx.fillText(b.sub, cv.width / 2 - slide, cy + 26); }
  ctx.restore();
}
