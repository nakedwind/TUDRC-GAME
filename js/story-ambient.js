/* 劇情的環境演出（給 🎬 劇情編輯器的劇情播放器 js/story-scene.js 用）
   做法參考《苦艾與花蜜》的小屋廚房：人在廚房就一直聽到柴火劈啪、煮湯時鍋子咕嘟咕嘟滾還冒白煙，
   湯煮好「叮」一聲、火爐換回沒有鍋子的圖、蒸氣停掉，端上桌的湯碗再冒一點熱氣。

   ・循環音效（劇情設定 loops、每頁 loops）：一直重複播的環境音，例如柴火 kitchenStove、湯在滾 kitchenBoil
       劇情設定 loops: { 音效名稱: 音量 }＝一開始就在播
       每頁     loops: { 音效名稱: 音量 }＝翻到這頁時改音量（0＝慢慢停掉；沒播的會開始播）
       音量 1＝跟一般音效一樣大；音效編輯器裡那個音效的音量倍率、換的音檔都照樣算進去
       開始、停掉、改音量都花 LOOP.fade 秒慢慢變；劇情結束變黑時跟著淡出
   ・冒蒸氣（劇情設定 steam、角色欄位 steam、每頁 steam）：一團團白煙往上飄、慢慢變大變淡
       劇情設定 steam: [{ id: '鍋子', at: [欄, 列], size: 1, color: '#ffffff', off: true }]＝地圖上冒煙的地方（off＝一開始不冒）
       角色欄位 steam: true＝這個人／東西頭上冒熱氣（例如剛端上桌的湯碗），跟著他移動；steamDy＝往下挪幾像素
       每頁     steam: { 冒煙地方的id 或 角色id: true 開始冒／false 停 }
   ・換物件圖（劇情設定 stampSwap、每頁 stampSwap）：地圖上某種物件改畫成另一張素材圖（大小最好一樣）
       stampSwap: { 原本的素材id: 換成的素材id }，例如 { tile_kitchen_stove: 'tile_kitchen_stove_cook' }＝火爐上掛著鍋子
       每頁填 { tile_kitchen_stove: '' }＝換回原本的圖
   特效都畫在桌面上面、黑幕下面。 */
const StoryAmbient = (() => {
  // 循環音效：fade＝開始／停掉／改音量花幾秒、vol＝沒填音量時多大
  const LOOP = { fade: 1.2, vol: .5 };
  // 蒸氣：rate＝每秒冒幾團、life＝一團飄幾秒（[最短, 最長]）、rise＝往上飄幾像素、drift＝左右飄多遠、size＝一團一開始多大（像素，[最小, 最大]）
  //   grow＝飄到最後變幾倍大、alpha＝最濃多濃、spread＝冒出來的位置左右散開多少（像素）
  //   actorScale＝角色身上的熱氣（湯碗）是地圖上蒸氣的幾倍大、actorAlpha＝濃幾倍（小小一團太淡會看不到）
  const STEAM = { rate: 5, life: [1.0, 1.8], rise: 30, drift: 14, size: [3, 6], grow: 2.4, alpha: .55, spread: 6, actorScale: .7, actorAlpha: 1.4 };

  let cfg = null, loops = new Map(), puffs = [], spotsOn = new Map(), actorOn = new Map(), spotAcc = new Map(), swaps = {};
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hexRgb = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return [255, 255, 255]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const spotList = () => (Array.isArray(cfg?.steam) ? cfg.steam : []).filter(s => s && Array.isArray(s.at));

  // 音效編輯器裡這個音效的音檔（換過的話用換過的；好幾個音檔只用第一個）
  function soundFile(name) {
    const it = typeof SFX !== 'undefined' && SFX.list ? SFX.list().find(s => s.name === name) : null;
    const f = it && it.file, one = Array.isArray(f) ? f[0] : f && typeof f === 'object' ? (f.files || [])[0] : f;
    return typeof one === 'string' && one ? 'Sound effects/' + one : '';
  }
  // 設定某個循環音效的目標音量（0＝淡出後停掉）
  function setLoop(name, vol) {
    const want = Math.max(0, Number(vol) >= 0 && vol !== '' && vol != null ? Number(vol) : LOOP.vol);
    let L = loops.get(name);
    if (!L) {
      if (!want) return;
      const file = soundFile(name); if (!file) return;
      const audio = new Audio(file); audio.loop = true; audio.volume = 0;
      L = { audio, level: 0, want: 0 }; loops.set(name, L);
    }
    L.want = want;
  }
  // 劇情開始（重播也是）：照劇情設定把循環音效、蒸氣、換圖準備好
  function reset(sceneCfg) {
    stop();
    cfg = sceneCfg || null;
    for (const [name, vol] of Object.entries(cfg?.loops || {})) setLoop(name, vol);
    for (const s of spotList()) spotsOn.set(s.id ?? s.at.join(','), !s.off);
    swaps = { ...(cfg?.stampSwap || {}) };
  }
  // 翻到某一頁：改循環音效音量、開關蒸氣、換物件圖
  function beat(b) {
    for (const [name, vol] of Object.entries(b?.loops || {})) setLoop(name, vol);
    for (const [id, on] of Object.entries(b?.steam || {})) {
      if (spotList().some(s => (s.id ?? s.at.join(',')) === id)) spotsOn.set(id, !!on); else actorOn.set(id, !!on);
    }
    for (const [from, to] of Object.entries(b?.stampSwap || {})) { if (to) swaps[from] = to; else delete swaps[from]; }
  }
  // 每一幀：音量慢慢靠近目標、冒新的蒸氣、舊的往上飄
  //   fadeOut：劇情結束變黑時 0～1（1＝全黑，聲音也全部收掉）
  function update(dt, actors, fadeOut = 0) {
    const master = typeof SFX === 'undefined' ? .4 : SFX.volume / .35, muted = typeof SFX !== 'undefined' && !SFX.enabled;
    const step = dt / Math.max(.01, LOOP.fade);
    for (const [name, L] of loops) {
      L.level += Math.max(-step, Math.min(step, L.want - L.level));
      const gain = typeof SFX !== 'undefined' && SFX.gainOf ? SFX.gainOf(name) : 1;
      L.audio.volume = Math.max(0, Math.min(1, L.level * master * gain * (1 - fadeOut)));
      L.audio.muted = muted;
      if (L.level > 0 && L.audio.paused) L.audio.play().catch(() => {});
      if (L.level <= 0 && L.want <= 0) { L.audio.pause(); loops.delete(name); }
    }
    // 蒸氣
    const emit = (x, y, size, rgb, thick = 1) => { puffs.push({ x: x + rnd(-STEAM.spread, STEAM.spread) * size, y, t: 0, life: rnd(...STEAM.life), r: rnd(...STEAM.size) * size, drift: rnd(-1, 1) * STEAM.drift * size, rise: STEAM.rise * size * rnd(.8, 1.2), rgb, thick }); };
    for (const s of spotList()) {
      if (!spotsOn.get(s.id ?? s.at.join(','))) continue;
      const size = Number(s.size) > 0 ? Number(s.size) : 1;
      let acc = (spotAcc.get(s) || 0) + dt * STEAM.rate * size;   // 累積到 1 團就冒一團（不寫進劇情資料裡）
      for (; acc >= 1; acc--) emit(s.at[0] * CELL, s.at[1] * CELL, size, hexRgb(s.color));
      spotAcc.set(s, acc);
    }
    for (const a of actors || []) {
      const on = actorOn.has(a.id) ? actorOn.get(a.id) : !!a.steam;
      if (!on || a.hidden) continue;
      const size = STEAM.actorScale * (Number(a.steamSize) > 0 ? Number(a.steamSize) : 1);
      a._steamAcc = (a._steamAcc || 0) + dt * STEAM.rate * size;
      for (; a._steamAcc >= 1; a._steamAcc--) emit(a.x, topOf(a) + (Number(a.steamDy) || 0), size, hexRgb(a.steamColor), STEAM.actorAlpha);
    }
    for (const p of puffs) p.t += dt;
    puffs = puffs.filter(p => p.t < p.life);
  }
  // 角色（或單張圖的東西）頭頂的位置：單張圖照圖的高度算，人就用角色圖的高度
  function topOf(a) {
    const size = typeof PLAYER !== 'undefined' ? PLAYER.drawSize : 64, img = a.set?.front?.[0];
    if (a.set?.single && img && img.naturalHeight && Number(a.imageScale) > 0) return a.y + 18 - img.naturalHeight * Number(a.imageScale) * size / 64 * .75;
    return a.y + 18 - size * .8;
  }
  function draw(ctx) {
    if (!puffs.length) return;
    ctx.save();
    for (const p of puffs) {
      const k = p.t / p.life, r = p.r * (1 + (STEAM.grow - 1) * k);
      const a = Math.min(1, STEAM.alpha * p.thick) * Math.min(1, k / .15) * (1 - k);   // 一冒出來很快變濃，之後越飄越淡
      const x = p.x + Math.sin(k * Math.PI) * p.drift, y = p.y - p.rise * k;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]},${a})`); g.addColorStop(1, `rgba(${p.rgb[0]},${p.rgb[1]},${p.rgb[2]},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // js/maploader.js 問：這張物件現在要畫成哪張素材（沒換就回傳原本的）
  function stampTile(s, t) {
    const to = cfg && swaps[s.id];
    return to && typeof mapTileById === 'function' ? mapTileById(to) || t : t;
  }
  // 劇情結束／離開：聲音全部停掉、蒸氣清掉、物件圖換回來
  function stop() {
    for (const L of loops.values()) L.audio.pause();
    loops.clear(); puffs = []; spotsOn.clear(); actorOn.clear(); spotAcc.clear(); swaps = {}; cfg = null;
  }
  // 現在在播的循環音效（除錯用：名字、目前音量、目標音量、有沒有在播）
  const playing = () => [...loops].map(([name, L]) => ({ name, level: +L.level.toFixed(2), want: L.want, paused: L.audio.paused }));
  return { reset, beat, update, draw, stampTile, stop, playing, LOOP, STEAM };
})();
