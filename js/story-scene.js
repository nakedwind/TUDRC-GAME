/* 純劇情播放器：獨立時鐘、演員與繪圖，不跑戰鬥或行軍床 AI。
   背景群演（開槍的哨兵、揮擊的生命體、走動的嚮導）只有動作與特效，不會造成傷害。
   在輸入程式前載入；所有遊戲狀態只在 prepare/start 後存取。
   劇情資料在 data/story-scenes.js（🎬 劇情編輯器編輯）；每段劇情用 map 指定在哪張劇情地圖演出。
   網址：?storyPreview=1（第一段）或 ?storyPreview=劇情id；&storyDraft=1 用劇情編輯器還沒存檔的草稿；&storyFrom=N 從第 N 頁開始。 */
const StoryScene = (() => {
  let state = null, ui = null, sceneCache = null;
  let forcedId = null, resume = null;   // 從遊戲裡的記憶之門進來：播哪段、看完要回去的地圖與戰場（playFromGame）
  // 接著播（劇情設定 next）：chainHead＝這一串的第一段（重新播放從那裡開始）、carryBgm＝兩段用同一首音樂時，接著播不中斷
  let chainHead = null, carryBgm = null;
  const DRAFT_KEY = 'tudrc_story_scenes_v1';   // 劇情編輯器的暫存
  const params = new URLSearchParams(location.search);
  function scenes() {
    if (sceneCache) return sceneCache;
    let all = typeof STORY_SCENES !== 'undefined' ? STORY_SCENES : {};
    if (params.get('storyDraft') === '1') try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); if (d && typeof d === 'object') all = d; } catch (_) {}
    return (sceneCache = all);
  }
  function previewScene() {   // 網址指定要預覽的那一段（沒指定就第一段）
    const id = params.get('storyPreview'); if (!id) return null;
    const all = scenes();
    return all[id] || Object.values(all)[0] || null;
  }
  const config = () => {
    if (typeof MAP === 'undefined' || !MAP) return null;
    const want = forcedId ? scenes()[forcedId] : previewScene();
    return want && want.map === MAP.id ? want : Object.values(scenes()).find(s => s.map === MAP.id) || null;
  };
  const active = () => !!window.STORY_MODE && !window.STORY_KAI_ON;   // 播的是「改」版劇情（js/story-kai.js）時，按鍵交給那邊處理
  const el = id => document.getElementById(id);
  const readyImage = im => im?.complete && im.naturalWidth;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const image = src => { const im = new Image(); im.src = src; return im; };
  // 找路：地圖的不可穿透格（含床）做 8 方向格線搜尋，再把看得到的轉角拉直，人才不會一格一格轉彎
  const open = (c, r) => inGrid(c, r) && !isWall(c, r);
  // 實際的找路在 js/story-route.js（劇情編輯器也用同一份，畫出來的走位虛線＝這裡真的會走的路）
  const findRoute = (x, y, tx, ty) => StoryRoute.find(x, y, tx, ty, open, cellAt, CELL);
  // 走到 p；via＝路上要先依序經過的點（[[x, y], …]，劇情編輯器的「經過點」），每一段都自己找路繞開牆
  // straight＝直直走：照經過點走直線，不繞開擋路的東西（例如鑽過辦公桌之間；每頁 straight: { 角色id: true }）
  function walkTo(a, p, via, straight) {
    a.path = [];
    let x = a.x, y = a.y;
    for (const q of [...(Array.isArray(via) ? via : []), p]) { const seg = straight ? [[q[0] * CELL, q[1] * CELL]] : findRoute(x, y, q[0] * CELL, q[1] * CELL); a.path.push(...seg); [x, y] = seg[seg.length - 1]; }
    a.target = a.path.shift();
  }
  // 路人哨兵的持槍圖、受傷躺床圖（檔名跟主角的 _withgun 不同，另外載入）
  const MOB_B_EXTRA = { gunLeft: 'mobB_0003_Leftside_gun.png', gunRight: 'mobB_0006_right-side_gun.png' };
  const spriteCache = {};
  // 檔名開頭跟資料夾名字對不上的角色圖（一般是資料夾 avaren_B → 檔名 avarenB_…）：照這裡寫的開頭去找
  const SPRITE_PREFIX = { avaren_small: 'avarensmallC_' };   // 小時候的阿瓦倫
  function sprites(name) {
    if (spriteCache[name]) return spriteCache[name];
    const set = SPRITE_PREFIX[name] ? Object.fromEntries(Object.entries(CHARACTER_SPRITE_FILES).map(([k, files]) => [k, files.map(f => image('images/character/' + name + '/' + SPRITE_PREFIX[name] + f))]))
      : loadCharacterSprites(name);
    if (name === 'mob_B') {
      for (const k in MOB_B_EXTRA) set[k] = [image('images/character/mob_B/' + MOB_B_EXTRA[k])];
      set.wounded = image('images/character/mob_B/mobB_0012_wounded.png');
    }
    if (name === 'red_B') {
      set.woundedOpen = image('images/character/red_B/redB_0000_Front_hurt.png');
      set.wounded = image('images/character/red_B/redB_0012_closeeyes_hurt.png');
    }
    return (spriteCache[name] = set);
  }
  // 受傷外觀（角色欄位 look，例如 "Bandaging"＝雷德包紮、"hurt"＝小阿瓦倫受傷）：
  // 照檔名規則換掉正面、半閉眼、閉眼三張圖——正面 0000_Front-○○.png、半閉 0013_closeeyes02-○○.png、閉眼 0012_closeeyes03-○○.png。
  // 沒有正面那張（例如小阿瓦倫只有閉眼和半閉）就用原本的正面圖。眨眼時用半閉那張，不會閃回沒受傷的臉。
  // ---- 地上的血滴（每頁 blood）：畫法、顏色跟柯林回憶的地上血漬一樣（js/story-kai-fx.js 的 floorBlood／drawFloorBlood）----
  // 每一攤 [欄, 列, 大小]：大小 1 左右＝一小攤；旁邊會濺幾滴小的。用固定的亂數，每次播都一樣
  function makeFloorBlood(list) {
    if (!Array.isArray(list) || !list.length) return null;
    let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return list.map(([cx, cy, size = 1]) => {
      const blobs = [], drops = [], n = 3 + Math.floor(rnd() * 4), r = size * 9;
      for (let i = 0; i < n; i++) blobs.push([cx * CELL + (rnd() - .5) * r * 1.8, cy * CELL + (rnd() - .5) * r * .9, r * (.3 + rnd() * .45)]);
      for (let i = 0; i < 6; i++) { const k = rnd() * Math.PI * 2, d = r * (1 + rnd() * 1.2); drops.push([cx * CELL + Math.cos(k) * d, cy * CELL + Math.sin(k) * d * .55, .8 + rnd() * 1.6]); }
      return { blobs, drops };
    });
  }
  function drawFloorBlood(pools) {
    const blob = (list, grow) => { ctx.beginPath(); for (const [x, y, r] of list) { ctx.moveTo(x + r + grow, y); ctx.ellipse(x, y, r + grow, (r + grow) * .62, 0, 0, Math.PI * 2); } ctx.fill(); };
    for (const p of pools) {
      ctx.fillStyle = '#590e05'; blob(p.blobs, 1.2);   // 暗一點的邊
      ctx.fillStyle = '#7c1c16'; blob(p.blobs, 0);
      ctx.fillStyle = '#6a140f'; blob(p.drops, 0);
    }
  }
  const CARRY_MIRROR = ['scene-props/cocoa-mug.png', 'scene-props/coffee-cup-note-hold.png'];   // 拿在手上會跟著面向左右翻轉的道具（原圖＝面向左邊的樣子）
  const SIDE_LOOKS = new Set(['blood']);   // 這些外觀連側面、走路圖都有（tools/make-blood-look.py 產生的 -blood）
  function lookSprites(name, look) {
    const key = name + '|' + look;
    if (spriteCache[key]) return spriteCache[key];
    const base = sprites(name), swap = (im, from) => im && image(im.src.replace(from + '.png', from + '-' + look + '.png'));
    const half = swap(base.blink?.[1], 'closeeyes02'), closed = swap(base.blink?.[2], 'closeeyes03'), open = swap(base.front[0], 'Front');
    const set = { ...base, blink: [half, half, closed], front: [open, ...base.front.slice(1)] };
    open.onerror = () => { set.front[0] = base.front[0]; };
    if (SIDE_LOOKS.has(look)) for (const k of ['front', 'left', 'right']) {   // 有整套圖的外觀（例如 blood）：正面走路、左右側面也一起換，沒有那張就用原本的
      set[k] = (base[k] || []).map((im, i) => {
        if (k === 'front' && i === 0) return open;
        const alt = im && image(im.src.replace(/\.png$/, '-' + look + '.png'));
        if (alt) alt.onerror = () => { set[k][i] = im; };
        return alt || im;
      });
    }
    return (spriteCache[key] = set);
  }
  function imageSet(src) {   // 只有一張圖的路人（例如家屬的背影）：每個方向、走路、眨眼都用同一張
    if (spriteCache[src]) return spriteCache[src];
    const im = image(src), one = [im, im, im];
    return (spriteCache[src] = { front: one, back: one, left: one, right: one, blink: one, single: true });
  }
  const extraImages = {};
  const imageOnce = src => extraImages[src] || (extraImages[src] = image(src));
  const ropeImg = () => imageOnce('images/回憶場景/rope_tied.png');   // 綁人的繩子（tools/draw-rope.py 畫的，64×64 跟角色圖對齊）
  const strapImg = () => imageOnce('images/回憶場景/restraint_tied.png');   // 醫療用束縛帶（tools/draw-restraint.py 畫的，角色欄位 tied: "strap"）
  function ensureUI() {
    if (ui) return;
    ui = document.createElement('section'); ui.id = 'storySceneUI';
    ui.setAttribute('aria-label', '回憶劇情');
    // storyFilter：回想濾鏡；storyMeter：右上角的數值條（例如負荷率）；storyRecords：紀錄表（一行一行跳出來）
    ui.innerHTML = '<div id="storyWalkHint" hidden><b>可以自由走動了</b><span><kbd>WASD</kbd>／<kbd>方向鍵</kbd> 移動　<kbd>Space</kbd> 開門</span></div><div id="storyFilter" aria-hidden="true"></div><div id="storyVignette" aria-hidden="true"></div><div id="storyPicture" aria-hidden="true"><img alt=""></div><div id="storyPaper" aria-hidden="true"><p></p></div><aside id="storyMeter" hidden><small id="storyMeterLabel"></small><b id="storyMeterNum"></b><div class="bar"><i id="storyMeterFill"></i><span id="storyMeterLine"></span></div></aside><aside id="storyRecords" hidden><header><span class="rec-icon" aria-hidden="true">📋</span><div><h4 id="storyRecordsTitle"></h4><p id="storyRecordsSub"></p></div></header><ol id="storyRecordsRows"></ol></aside><header class="story-head"><div><small id="storySubtitle"></small><h1 id="storyTitle"></h1></div><button type="button" data-story-action="exit" id="storyExitTop">離開預覽</button></header><div id="storyBanner" hidden></div><div id="storyFade" aria-hidden="true"></div><canvas id="storyWarp" aria-hidden="true"></canvas><canvas id="storyDrift" aria-hidden="true"></canvas><div id="storyCircle" aria-hidden="true"><img alt=""></div><div id="storySpell" aria-hidden="true"><img alt=""><p></p></div><div id="storyFlash" aria-hidden="true"></div><div id="storyChoices" role="group" aria-label="要怎麼做" hidden></div><aside id="storyCard" hidden><img id="storyCardImg" alt=""><div><small id="storyCardSub"></small><h3 id="storyCardTitle"></h3><p id="storyCardText"></p></div></aside><button id="storyAudioStart" type="button" data-story-action="opening" hidden>點一下開始回憶</button><section id="storyEnd" hidden><small>回憶片段結束</small><h2 id="storyEndTitle"></h2><p id="storyEndText"></p><div><button type="button" data-story-action="replay">重新播放</button><button type="button" data-story-action="exit" id="storyExitEnd">返回開始畫面</button></div></section>';
    el('wrap').appendChild(ui);
    // 頭像外面包一層：上下顛倒時只翻頭像，頭像框上的汗滴、陰沉線條不跟著翻（框裡原本的排版規則照樣套用）
    const pic = el('dialoguePortrait');
    if (pic && pic.parentNode.id === 'dialoguePortraitFrame') { const wrap = document.createElement('span'); wrap.id = 'storyPortraitFlip'; pic.before(wrap); wrap.appendChild(pic); }
    if (pic && !el('storyPortraitEmote')) { const mark = document.createElement('span'); mark.id = 'storyPortraitEmote'; mark.setAttribute('aria-hidden', 'true'); el('dialoguePortraitFrame').appendChild(mark); }   // 頭像上的生氣符號（css/story-scene.css）
  }
  // style（每頁 bannerStyle）：''＝一般（黃字粉影）、'rainbow'＝彩虹字（每個字不同顏色、粗外框、立體陰影、一跳一跳，故意做得很俗的文字藝術風）
  function showBanner(text, style) {
    const b = el('storyBanner'); if (!b) return;
    if (!text) { b.hidden = true; return; }
    b.classList.toggle('rainbow', style === 'rainbow');
    b.replaceChildren(...String(text).split('\n').map((line, i, all) => {
      const d = document.createElement('div'); d.className = i === all.length - 1 ? 'big' : 'small';
      if (style === 'rainbow') {
        [...line].forEach((ch, k) => { const s = document.createElement('span'); s.textContent = ch; s.style.setProperty('--k', k); d.appendChild(s); });   // 一個字一個 span：每個字不同顏色
        d.dataset.text = line;   // 掃光那層（css 的 ::after）用同一行字疊在上面
      }
      else d.textContent = line;
      return d;
    }));
    b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');   // 每次都重播蓋章動畫
  }
  // 對話直接用遊戲裡的正式對話框（#dialogueBox）；翻頁與打字由劇情自己控制，不經過 dialogueState
  const box = () => el('dialogueBox');
  function showBox(on) {
    box().classList.toggle('hidden', !on);
    if (on && typeof hideDialogueOptions === 'function') hideDialogueOptions();   // 收掉上一個對話留下的送禮、開發工坊…按鈕（js/game.js）
    if (on) { el('dialogueText').classList.remove('line-in'); void el('dialogueText').offsetWidth; el('dialogueText').classList.add('line-in'); }
  }
  function setSpeaker(beat) {   // 頭像用說話者的正面圖；旁白（沒有 speaker）不放頭像
    const sprite = beat.speaker && state.cfg.portraits?.[beat.speaker];
    box().classList.toggle('story-narration', !beat.speaker);
    box().classList.toggle('story-noface', !!beat.speaker && !sprite);   // 有名字、沒頭像的人（家屬）：不放頭像，但不是旁白的斜體
    // 頭像情緒（css/story-scene.css）：sweat 流汗（一滴汗往下滑）、gloom 陰沉線條（頭上垂下黑線）、
    // portraitFlip 頭像上下顛倒、portraitDark 頭像壓黑（0～1，0.4＝暗四成）
    // 說話的人頭上有情緒符號（emote）：頭像也跟著出現——生氣＝💢、慌張冒汗＝汗滴
    const talker = beat.speaker && state.actors.find(a => a.name === beat.speaker), emo = talker?.emote;
    box().classList.toggle('story-sweat', !!beat.sweat || emo === 'sweat');
    box().classList.toggle('story-anger', emo === 'anger');
    box().classList.toggle('story-gloom', !!beat.gloom);
    box().classList.toggle('story-flip', !!beat.portraitFlip);
    const dark = Math.max(0, Math.min(1, Number(beat.portraitDark) || 0));
    el('dialoguePortrait').style.filter = dark ? 'brightness(' + (1 - dark) + ')' : '';
    // radio：用無線電說話——名字後面加「（無線電）」（跟新手區希奧妮的無線電一樣），頭像照樣用這個人的
    // phone：用電話說話——名字後面加「（電話）」（鈴聲、接起來的聲音用每頁的 sfx 放）
    el('dialogueName').textContent = (beat.speaker || '') + (beat.speaker && beat.radio ? '（無線電）' : beat.speaker && beat.phone ? '（電話）' : '');
    // foreign：說的是另一種語言（例如阿瓦倫原本的語言＝拉丁文）：台詞換成斜體的西洋字體（css/story-scene.css）
    box().classList.toggle('story-foreign', !!beat.foreign);
    if (sprite) {
      const who = state.actors.find(a => a.name === beat.speaker && a.sprite === sprite);
      const set = who ? who.set : sprites(sprite);   // 頭像一律用一般正面圖（雷德舉盾時頭像也不拿盾）
      const portrait = who ? portraitFrame(who) : null;
      el('dialoguePortrait').src = (portrait || set.front[0]).src; el('dialoguePortrait').alt = beat.speaker;
      el('dialoguePortraitFrame').dataset.char = sprite.replace(/_[A-Z]$/, '');
    }
  }
  // 受傷的雷德只在兩張受傷圖之間切換，避免眨眼時閃回健康的臉。
  function woundedFrame(a) {
    return a.eyesClosed || (a.blinkTime >= .07 && a.blinkTime < .28)
      ? a.set.wounded : a.set.woundedOpen || a.set.wounded;
  }
  function portraitFrame(a) {
    if (a.wounded) return a.eyesClosed ? a.set.wounded : a.set.woundedOpen || a.set.wounded;
    if (a.eyesClosed) return a.set.blink?.[2] || a.set.front[0];
    if (a.eyesHalf) return a.set.blink?.[1] || a.set.front[0];
    return a.set.front[0];
  }
  // 舉盾（shield）：雷德換成遊戲裡舉盾的那套圖（js/game.js 的 redShieldSprites）；其他人沒有盾牌圖，照常
  const actorSet = a => a.shield && a.sprite === 'red_B' && typeof redShieldSprites !== 'undefined' && redShieldSprites.front ? redShieldSprites : a.set;
  function tickActorBlink(a, dt) {
    if (a.hidden || a.eyesClosed || a.eyesHalf || a.moving || a.target || a.gunT > 0) {   // 半閉眼的人也不眨眼
      a.blinkTime = -1;
      return;
    }
    updateBlink(a, dt);
  }
  function clearInput() {
    if (typeof keys !== 'undefined') for (const k of Object.keys(keys)) keys[k] = false;
    if (typeof mouse !== 'undefined') { mouse.down = false; mouse.left = false; }
  }
  function makeActor(a, seats) {
    const seat = a.bed && seats.find(s => s.key.endsWith('@' + a.bed.join(',')));
    if (a.bed && !seat) throw new Error('劇情床位不存在：' + (a.name || a.id) + '（' + a.bed + '）');
    return { ...a, set: a.image ? imageSet(a.image) : a.look ? lookSprites(a.sprite, a.look) : sprites(a.sprite), sitting: seat || null, bag: a.image ? BAGS[a.image] || null : null, swA: 0, swV: 0,
      // seatDx／seatDy：坐在椅子、床上的人往右／往下微調幾像素（負＝往左／往上）
      x: seat ? seat.x + (Number(a.seatDx) || 0) : a.at[0] * CELL, y: seat ? seat.y + (Number(a.seatDy) || 0) : a.at[1] * CELL, alpha: 1,
      dir: a.dir || seat?.dir || 'front', anim: 0, moving: false, blinkTime: -1, blinkWait: 2 + Math.random() * 4, eyesClosed: !!seat?.bed,   // bed 也可以是椅子：坐椅子的人眼睛睜開
      tieKind: typeof a.tied === 'string' ? a.tied : null,
      ...(a.miasmaLevel != null && Number.isFinite(Number(a.miasmaLevel)) ? { miasmaK: Number(a.miasmaLevel), miasmaGoal: Number(a.miasmaLevel) } : {}),   // 黑霧一開始的濃淡（角色欄位 miasmaLevel，0＝一開始看不到）   // 原本的綁法（"strap" 束縛帶），中途鬆綁再綁回來時沿用
      gunT: a.gun ? 1 : a.gunT || 0 };   // gun：拿著槍預備（用持槍圖，只有 GUN_FOLDERS 裡的角色有）
  }
  // ---- 自動門（door: [欄, 列]＝地圖上門圖章的位置）：劇情自己畫，兩片門板往左右滑開 ----
  // 每種門圖裡兩片門板的範圍，單位是圖片像素：
  // box＝門板整塊（左、上、寬、高），也是遮罩，門板滑出這塊就看不到；split＝兩片門板中間的縫
  // 沒列在這裡的門圖用 building_door 的數字
  const DOOR_PANELS = {
    building: { box: [0, 32, 114, 88], split: 58 },   // images/回憶場景/building_door.png（120×120）：左片 0～57、右片 58～113
    tile_mvfonrdd: { box: [0, 37, 80, 83], split: 40 },   // B-2 訓練室的玻璃門 containment-glass-door03.png（80×120）：左片 0～39、右片 40～79
    // 收容觀察室的雙開玻璃門 containment-glass-door.png（200×120，連牆一起畫）：門片在 70～129、從 100 分左右兩片
    // frame：這張圖除了門片還有牆和門框，門框那些照常畫，只有門片會滑開
    tile_containment_glass_door: { box: [70, 37, 60, 83], split: 100, frame: true },
    tile_ruined_glass_door: { box: [70, 37, 60, 83], split: 100, frame: true },   // 毀壞版（滿是裂痕，艾德林回憶04），大小跟原本一樣
  }, DOOR_TIME = .8;
  // doorAuto（劇情設定「有人經過自動開關」）：有人走到門前這個範圍內就打開，走開就關上（單位：格，從門的下緣中間算）
  const DOOR_SENSE = { side: 1.3, up: 2.2, down: .8 };
  // 壞掉的門（劇情設定 brokenDoor: { at: [欄, 列], open: 0～1 }）：門片固定開在那裡（0.5＝半開），不會自動開關、也不會被人觸發
  //   畫法跟自動門一樣（DOOR_PANELS 的門片範圍）；例如艾德林回憶04 毀壞的收容室玻璃門
  function findBrokenDoor(cfg) {
    const b = cfg.brokenDoor; if (!b || !Array.isArray(b.at)) return null;
    const stamp = (MAP.stamps || []).find(s => s.c === b.at[0] && s.r === b.at[1]); if (!stamp) return null;
    const open = Math.max(0, Math.min(1, Number(b.open ?? .5)));
    return { stamp, open, target: open, auto: false, broken: true, panels: DOOR_PANELS[stamp.id] || DOOR_PANELS.building };
  }
  function findDoor(cfg) {
    if (!Array.isArray(cfg.door)) return null;
    const stamp = (MAP.stamps || []).find(s => s.c === cfg.door[0] && s.r === cfg.door[1]);
    return stamp ? { stamp, open: 0, target: 0, auto: !!cfg.doorAuto, panels: DOOR_PANELS[stamp.id] || DOOR_PANELS.building } : null;
  }
  // 門前有沒有人（隱藏的、已經淡出的不算）
  function someoneAtDoor(d) {
    const t = mapTileById(d.stamp.id); if (!t) return false;
    const cx = (d.stamp.c + mapTileW(t) / 2) * CELL + (d.stamp.ox || 0), by = (d.stamp.r + mapTileH(t)) * CELL + (d.stamp.oy || 0);
    return state.actors.some(a => !a.hidden && !a.fading && Math.abs(a.x - cx) < DOOR_SENSE.side * CELL && a.y > by - DOOR_SENSE.up * CELL && a.y < by + DOOR_SENSE.down * CELL);
  }
  // 自動門的開關聲：劇情設定 doorSfx（例如 glassDoorSensor 感應玻璃門），沒設定就用 storyDoor
  const doorSfx = () => state.cfg.doorSfx || 'storyDoor';
  function tickDoor(d, dt) {
    if (d.auto) {
      const want = !d.locked && someoneAtDoor(d) ? 1 : 0;   // 上鎖的門（每頁「自動門：上鎖」）：有人站在門前也不開，要等「解鎖」（例如刷卡後）
      if (want !== d.target) {
        d.target = want;
        if (!state.skipping && typeof SFX !== 'undefined') SFX.play(doorSfx(), doorSfx() === 'storyDoor' ? .8 : 1, doorSfx() + ':auto');   // 開、關都響一聲
      }
    }
    const s = dt / DOOR_TIME; d.open = d.open < d.target ? Math.min(d.target, d.open + s) : Math.max(d.target, d.open - s);
  }
  // 這段劇情不顯示的物件（劇情設定 hideStamps）：同一張地圖給好幾段劇情用時，某段還不該出現的東西（例如回憶05才搬進來的椅子）
  // 每一項可以寫 "物件id"（地圖上這種物件全部不畫，物件搬位置也不會失效）或 [欄, 列]（只藏那一格的那一個）
  const hiddenStamp = s => (state.cfg.hideStamps || []).some(a => typeof a === 'string' ? a === s.id : Array.isArray(a) && a[0] === s.c && a[1] === s.r);
  const ownsStamp = s => !!state && ((!!state.door && state.door.stamp === s) || (!!state.brokenDoor && state.brokenDoor.stamp === s) || hiddenStamp(s));   // js/maploader.js 問：這張圖章由劇情自己畫嗎
  function drawDoor(d = state.door) {
    if (!d) return;
    const s = d.stamp, t = mapTileById(s.id), img = t && tileImage(t); if (!readyImage(img)) return;
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0), w = mapTileW(t) * CELL, h = mapTileH(t) * CELL;
    const iw = img.naturalWidth, ih = img.naturalHeight, sx = w / iw, sy = h / ih;
    const [bx, by, bw, bh] = d.panels.box, cut = d.panels.split;
    const k = d.open * d.open * (3 - 2 * d.open);   // 慢慢起步、慢慢停
    if (d.panels.frame) {   // 連牆一起畫的門：門片以外（牆、門框）照原樣畫上去
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.rect(x + bx * sx, y + by * sy, bw * sx, bh * sy); ctx.clip('evenodd');
      ctx.drawImage(img, x, y, w, h); ctx.restore();
    }
    ctx.save(); ctx.beginPath(); ctx.rect(x + bx * sx, y + by * sy, bw * sx, bh * sy); ctx.clip();   // 門後直接露出地圖上鋪的地板
    ctx.drawImage(img, bx, by, cut - bx, bh, x + (bx - k * (cut - bx)) * sx, y + by * sy, (cut - bx) * sx, bh * sy);   // 左片往左滑
    ctx.drawImage(img, cut, by, bx + bw - cut, bh, x + (cut + k * (bx + bw - cut)) * sx, y + by * sy, (bx + bw - cut) * sx, bh * sy);   // 右片往右滑
    ctx.restore();
  }
  // ---- 電梯門（每頁 elevator: 'open' 打開／'close' 關上）：離現在鏡頭最近的那台電梯，用跟遊戲一樣的開關門動畫 ----
  const LIFT_TIME = .55;
  function storyElevator(mode) {
    if (typeof isElevatorStamp !== 'function') return;
    const list = (MAP.stamps || []).filter(isElevatorStamp); if (!list.length) return;
    const p = state.cfg.cameras?.[state.cameraKey] || state.camera, far = s => Math.hypot(s.c + 1.5 - p[0], s.r + 1.5 - p[1]);
    const stamp = list.reduce((a, b) => far(b) < far(a) ? b : a), open = mode === 'open';
    elevatorOpenAnim = elevatorCloseAnim = null; state.lift = null;
    if (state.skipping || open === (openElevatorStamp === stamp)) { openElevatorStamp = open ? stamp : openElevatorStamp === stamp ? null : openElevatorStamp; return; }   // 快轉、或本來就是這個狀態：直接到位
    const anim = { stamp, started: performance.now(), duration: LIFT_TIME * 1000 };
    if (open) elevatorOpenAnim = anim; else elevatorCloseAnim = anim;   // 關門動畫期間電梯還算開著，關完才換回關門的圖
    state.lift = { stamp, open, t: LIFT_TIME };
    if (typeof SFX !== 'undefined') SFX.play('elevator', .8, 'storyElevator');
  }
  function tickLift(dt) {
    const L = state.lift; if (!L || (L.t -= dt) > 0) return;
    elevatorOpenAnim = elevatorCloseAnim = null; openElevatorStamp = L.open ? L.stamp : null; state.lift = null;
  }
  // ---- 跟在後面（每頁 trail: { 跟的人: 被跟的人 }，空白＝不跟了）----
  // 先用自己的速度追上去，追到對方身後就配合對方的速度一路跟著（邊走邊講話用）；對方離場（走進門）或不跟了，就停在原地
  // gap＝跟在身後多遠、side＝往下錯開多少（像素，才不會兩個人疊在一起）、near＝離這麼近就算追上了
  const TRAIL = { gap: 60, side: 6, near: 8, stay: 1.4 };   // stay：對方停下來時，離他 gap 的幾倍以內就站著不動
  const trailGap = a => Number(a.trailGap) > 0 ? Number(a.trailGap) * CELL : TRAIL.gap;   // 角色欄位 trailGap（格）：這個人跟得多近，沒填用 TRAIL.gap
  const trailSpot = (a, L) => [L.x + ((L.dir === 'left' ? 1 : L.dir === 'right' ? -1 : a.x >= L.x ? 1 : -1) * trailGap(a)), L.y + TRAIL.side];
  function stopTrail(a) {
    const L = actor(a.trail);
    a.trail = ''; a.moving = false; if (a.trailSpeed != null) a.speed = a.trailSpeed; a.trailSpeed = null;
    if (L) a.dir = L.x < a.x ? 'left' : 'right';
  }
  function tickTrail(a, dt) {
    const L = actor(a.trail);
    if (!L || L.hidden || L.fading) { stopTrail(a); return; }
    if (a.trailSpeed == null) a.trailSpeed = a.speed || 26;
    const [tx, ty] = trailSpot(a, L), dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), walking = !!L.target;
    // 對方停下來、自己也已經在他身邊：站著不動、看著他（對方只是轉身時，不會繞到他另一邊去）
    if (!walking && Math.hypot(L.x - a.x, L.y - a.y) < trailGap(a) * TRAIL.stay) { a.target = null; a.path = []; a.moving = false; return; }
    a.speed = d > TRAIL.near || !walking ? a.trailSpeed : Math.min(a.trailSpeed, L.speed || 26);   // 追上之後配合對方的速度
    const step = dt * a.speed;
    a.target = null; a.path = [];
    if (d <= step) { a.x = tx; a.y = ty; a.moving = walking; a.dir = walking ? L.dir : L.x < a.x ? 'left' : 'right'; }
    else { a.x += dx / d * step; a.y += dy / d * step; a.moving = true; a.dir = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'back' : 'front'; }
  }
  // ---- 來回走（每頁 pace）：wait＝走到一端後停幾秒（[最短, 最長]），停的時候會左右張望一下 ----
  const PACE = { wait: [.25, .7] };
  function tickPace(a, dt) {
    const P = a.pace;
    if ((P.wait -= dt) > 0) return;
    const q = P.pts[P.i]; P.i = 1 - P.i; P.wait = rnd(...PACE.wait);
    walkTo(a, q, null, true);
  }
  // ---- 敲玻璃（每頁 knock）：lead＝開始前停一下、gap＝每下隔幾秒、bump＝往前碰多遠（像素）、hit＝碰一下多久 ----
  const KNOCK = { lead: .25, gap: .42, bump: 3, hit: .16 };
  function tickKnock(a, dt) {
    if (a.knockT > 0) a.knockT = Math.max(0, a.knockT - dt);
    const K = a.knock; if (!K) return;
    if (a.target) return;   // 還在走過去（同一頁有走位）：走到了才開始敲
    if ((K.t -= dt) > 0) return;
    a.knockT = KNOCK.hit; K.left--; K.t = KNOCK.gap;
    if (typeof SFX !== 'undefined') SFX.play('glassKnock', 1, 'glassKnock:story');
    if (K.left <= 0) a.knock = null;
  }
  const knockOffset = a => { if (!(a.knockT > 0)) return [0, 0]; const k = Math.sin(a.knockT / KNOCK.hit * Math.PI) * KNOCK.bump;
    return a.dir === 'left' ? [-k, 0] : a.dir === 'right' ? [k, 0] : a.dir === 'back' ? [0, -k] : [0, k]; };
  // ---- 等人走到才能翻頁（每頁 holdAt: { 角色id: [欄, 列] }）----
  // 這個人走到（經過）這個位置之前，這一頁不能翻：邊走邊講話時，讓下一頁的演出等人走到定點才開始，玩家點再快也不會對不上
  // 那個人沒在走路、已經離場，就不等了（不會卡住）；near＝離多近算走到（格）
  const HOLD_NEAR = .6;
  const EXIT_SFX_LEAD = .25;   // 離場音效提早幾秒響：人走進門、開始消失的前一刻就播，聲音和消失才會像同時
  function holdBusy() {
    const h = state.cfg.beats[state.index]?.holdAt; if (!h || state.skipping) return false;
    const done = state.held || (state.held = {});
    let busy = false;
    for (const [id, p] of Object.entries(h)) {
      if (done[id]) continue;
      const a = actor(id);
      if (!a || a.hidden || (!a.target && !a.trail) || Math.hypot(a.x / CELL - p[0], a.y / CELL - p[1]) <= HOLD_NEAR) done[id] = true; else busy = true;
    }
    return busy;
  }
  // ---- 鏡頭跟著人（每頁 follow: 角色id，空白＝不跟了）：鏡頭一路跟著這個人走，遠近照目前的鏡頭；之後再「換鏡頭」就不跟了 ----
  // 那個人離場（走進門）之後，鏡頭停在最後的位置
  const FOLLOW_UP = .3;   // 鏡頭中心比腳底高多少格（對準身體）
  function cameraTarget() {
    const base = state.cfg.cameras?.[state.cameraKey] || state.camera, a = state.follow && actor(state.follow);
    const walker = typeof StoryWalk !== 'undefined' && StoryWalk.actor();   // 自由行動中：鏡頭跟著玩家操控的角色
    const focus = walker && StoryWalk.focus();   // 自由行動「走到就觸發」：鏡頭先移過去看那個地方
    if (focus) return [focus.at[0], focus.at[1], focus.zoom || base[2]];
    if (walker) return [walker.x / CELL, walker.y / CELL - FOLLOW_UP, base[2]];
    if (!state.follow) return base;
    return a && !a.hidden ? [a.x / CELL, a.y / CELL - FOLLOW_UP, base[2]] : [state.camera[0], state.camera[1], base[2]];
  }
  // 大喊（每頁 shout: { 角色id: true }）：台詞出現的那一刻，那個人頓一下、對話框跟著震一下
  // 驚訝小跳（每頁 hop: { 角色id: true }）：同一個時機往上輕輕跳一下，對話框不震
  const SHOUT_TIME = .4, HOP_TIME = .32;
  // 咳嗽（每頁 cough: { 角色id: true }）：台詞出現的那一刻開始咳，照「咳、咳……咳咳」的節奏咳一輪就停（不是一直抖）；
  //   填數字＝只咳前幾下（例如 2＝「咳、咳……」）
  //   hits＝每一下咳在第幾秒、hit＝一下咳多久（前 punch 秒猛地一頓、之後慢慢收回）、dip＝往下沉幾像素、lean＝往面向的方向前傾幾像素、
  //   rise＝咳之前先吸一口氣、肩膀微微抬起幾像素
  const COUGH = { hits: [.18, .5, 1.2, 1.42], hit: .26, punch: .05, dip: 2.2, lean: 1.4, rise: .8 };
  const coughEnd = a => COUGH.hits[Math.min(a.coughN || COUGH.hits.length, COUGH.hits.length) - 1] + COUGH.hit;
  function coughOffset(a) {   // 回傳 [左右, 上下] 要偏移幾像素
    if (a.coughT == null) return [0, 0];
    const t = a.coughT;
    let k = 0;
    for (const h of COUGH.hits.slice(0, a.coughN || COUGH.hits.length)) {
      const d = t - h; if (d < 0 || d > COUGH.hit) continue;
      k = Math.max(k, d < COUGH.punch ? d / COUGH.punch : 1 - (d - COUGH.punch) / (COUGH.hit - COUGH.punch));
    }
    const inhale = t < COUGH.hits[0] ? Math.sin(t / COUGH.hits[0] * Math.PI / 2) : 0;   // 第一下之前：吸氣、肩膀抬起
    const side = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0;   // 面向前／後時只往下沉，不左右
    return [side * COUGH.lean * k, COUGH.dip * k - COUGH.rise * inhale];
  }
  // 出拳（每頁 punch: { 角色id: true／false }）：一直揮拳，直到下一次 false 才停
  // 用角色資料夾裡的 xxx_0007_right-side-punch.png（收拳）、xxx_0007_right-side-punch02.png（打出去）；朝左時把圖左右翻過來
  // 打法像真人：一次連打幾拳（combo 隨機抽），連打中間間隔短、打完一輪喘口氣；一輪的最後一拳是重拳（停久一點、沙包晃大一點）
  // 時間單位都是秒，[最短, 最長] 每次隨機；每打出去一拳播一次音效 storyPunch（音效編輯器可以換）
  const PUNCH = { combo: [1, 2, 2, 3, 3, 4], jab: [.11, .16], heavy: .26, between: [.07, .15], rest: [.45, 1.1], volume: [.6, .9], heavyVolume: 1.2 };
  // 被打的沙包（單張圖、檔名列在這裡的才會晃）：pivot＝搖晃的支點（圖片像素，支點以下的底座不動、以上整個左右晃）
  // torn＝破掉的圖（每頁 leak 時換上）、spout＝破口漏沙的位置（圖片像素）
  // spoutDir＝沙往哪邊噴（-1 左、1 右）
  const BAGS = { 'images/地下訓練室/sandbag.png': { pivot: [38, 132], torn: 'images/地下訓練室/sandbag-torn.png', spout: [29, 106], spoutDir: -1 } };
  // 搖晃：stiff＝回彈力（越大晃得越快）、damp＝阻力（越大越快停）、max＝最多斜多少（弧度）；jab／heavy／burst＝輕拳、重拳、破掉那一下推多大力
  // slide＝斜過去時整個沙包（連底座）跟著往同一邊挪多少（斜 1 弧度挪幾像素），看起來比較有被打退的重量
  const SWAY = { stiff: 55, damp: 3.2, max: .12, jab: .65, heavy: 1.2, burst: 1.9, slide: 22 };
  // 出拳時身體往前衝（像素）：jab／heavy＝輕拳、重拳衝多遠，time＝衝出去再收回來共幾秒；重拳另外往下沉一點（sink）
  const LUNGE = { jab: 2, heavy: 4.5, jabTime: .18, heavyTime: .32, sink: 1 };
  const bagSlide = a => a.bag ? a.swA * SWAY.slide : 0;
  // 打擊特效（拳頭打到沙包的那一點）：中間一下白光、往打的人那邊噴出幾道光芒；重拳多一圈往外擴的衝擊波和幾團灰塵
  // life＝特效幾秒、spikes＝幾道光芒、len＝光芒長度 [最短, 最長]（像素）、spread＝光芒張開的角度（弧度）、ring＝衝擊波最後多大
  const HIT_FX = { life: .16, heavyLife: .28, spikes: 6, heavySpikes: 10, len: [3, 7], heavyLen: [5, 13], spread: 2.6, flash: 3, heavyFlash: 6, ring: 16,
    color: '#ffffff', edge: '#ffb43c', dust: 'rgba(210,210,215,' };
  // 漏沙：flow＝前幾秒全速流、fade＝之後幾秒慢慢流完、rate＝每秒幾粒、pileMax＝沙堆最大半徑（像素）、colors＝沙子的顏色（亮、中、暗）
  const SAND = { flow: 9, fade: 5, rate: 45, pileMax: 10, colors: ['#e8c98c', '#c9a46a', '#96743f'] };
  const punchFrames = a => a.sprite ? ['', '02'].map(n => imageOnce('images/character/' + a.sprite + '/' + a.sprite.replace('_', '') + '_0007_right-side-punch' + n + '.png')) : null;
  // 手上拿的小道具（carry 的圖長寬都不超過這麼多像素）：拿在手邊、照原圖大小；手的位置（腳底往上算，角色圖的像素）依面向哪邊
  const SMALL_CARRY = 16, HAND_AT = { right: [12, 4], left: [-12, 4], front: [14, 5], back: [-14, 5] };   // back：背對鏡頭時小道具拿在身體旁邊（看得到）
  // ---- 慶生道具（角色欄位 popper／horn，每頁 pop／blow）----
  // 位置都是角色圖（64×64）的像素：hand＝拿拉炮的手（舉在肩膀旁邊）、mouth＝嘴巴（吹笛的吹嘴對準這裡）
  // grip＝拉炮圖上被手握住的那一點、tip＝拉炮開口（彩帶從這裡噴出來）；pipe＝吹笛圖上吹嘴那一點（圖片像素）
  // 吹笛只有吹嘴朝左的圖：面向右、正面時往右伸，面向左時左右翻；背對鏡頭看不到嘴巴就不畫
  const PARTY = {
    popper: { file: 'images/道具/party-popper.png', used: 'images/道具/party-popper-used.png', grip: [4, 10], usedGrip: [4, 11], tip: [4, 1],
      hand: { front: [49, 34], back: [50, 31], left: [16, 34], right: [48, 34] } },   // 舉在頭旁邊（坐在背對鏡頭的椅子上也不會被椅背擋住）
    horn: { file: 'images/道具/party-horn.png', blow: 'images/道具/party-horn-blow.png', pipe: [0, 3], blowPipe: [0, 2], blowTime: 1.1,
      mouth: { front: [33, 41], left: [27, 41], right: [37, 41] } },
  };
  // 拉炮噴出來的彩帶：count＝幾片、speed＝噴多快（像素／秒，[最慢, 最快]）、spread＝往上散開多少（弧度）、gravity＝往下掉的力、life＝幾秒後消失
  const POP = { count: 28, speed: [70, 150], spread: .6, gravity: 190, drag: 1.6, life: [1.2, 1.9] };
  // 從天上飄下來的彩帶（每頁 confetti: true 開始、false 停止）：rate＝每秒幾片、fall＝往下掉的速度、sway＝左右飄多遠（像素）
  // ribbon＝長條彩帶佔幾成（其他是小方塊紙片）、len＝長條彩帶多長
  const CONFETTI = { rate: 22, fall: [22, 40], sway: [6, 14], ribbon: .45, len: [7, 13] };
  const PARTY_COLORS = ['#ff5a7a', '#ffd23f', '#4fc3ff', '#7be37b', '#c58bff', '#ff9f43', '#ffffff'];
  const pick = list => list[Math.floor(Math.random() * list.length)];
  // 混合方式（跟 Photoshop 圖層一樣）：劇情編輯器的選單也用這份清單
  const BLENDS = { screen: '濾色', overlay: '覆蓋', 'soft-light': '柔光', lighter: '發光（加亮）', 'color-dodge': '加亮顏色', multiply: '色彩增值' };
  const hexRgb = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };   // '#ffb347' → [255, 179, 71]
  // 角色圖上的一點（64×64 的像素）→ 世界座標
  const spritePoint = (a, px, py) => { const k = PLAYER.drawSize / 64; return [a.x + (px - 32) * k, a.y + 18 - PLAYER.drawSize + py * k]; };
  function popperTip(a) {
    const P = PARTY.popper, [hx, hy] = P.hand[a.dir] || P.hand.front;
    return spritePoint(a, hx - P.grip[0] + P.tip[0], hy - P.grip[1] + P.tip[1]);
  }
  function popNow(a, gain = 1) {   // 拉下去：碰一聲，彩帶從開口往上噴（gain：同一頁很多人一起拉時每個小聲一點）
    a.popped = true;
    if (state.skipping) return;
    const [x, y] = popperTip(a);
    for (let i = 0; i < POP.count; i++) {
      const ang = -Math.PI / 2 + rnd(-POP.spread, POP.spread) + (a.dir === 'left' ? -.25 : a.dir === 'right' ? .25 : 0), sp = rnd(...POP.speed);
      state.party.bits.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: rnd(...POP.life), color: pick(PARTY_COLORS),
        ribbon: Math.random() < CONFETTI.ribbon, len: rnd(...CONFETTI.len) * .7, spin: rnd(0, 6.3), spinV: rnd(5, 11), wig: rnd(0, 6.3) });
    }
    state.party.puffs.push({ x, y, t: 0 });
    playSfx('storyPartyPopper', rnd(.8, 1) * gain, a.x, a.y, a.id);
  }
  function tickParty(dt) {
    const P = state.party;
    for (const a of state.actors) if (a.blowT > 0) a.blowT = Math.max(0, a.blowT - dt);
    if (P.rain) {   // 天上飄下來的彩帶：從畫面最上面一點點的地方出現
      P.rainAcc += dt * CONFETTI.rate;
      for (; P.rainAcc >= 1; P.rainAcc--) P.drift.push({ x: cam.x + rnd(-10, viewW() + 10), y: cam.y - rnd(4, 20), t: 0, color: pick(PARTY_COLORS),
        ribbon: Math.random() < CONFETTI.ribbon, len: rnd(...CONFETTI.len), spin: rnd(0, 6.3), spinV: rnd(3, 8), wig: rnd(0, 6.3),
        fall: rnd(...CONFETTI.fall), sway: rnd(...CONFETTI.sway), swayF: rnd(1.2, 2.4) });
    }
    for (const b of P.drift) { b.t += dt; b.y += b.fall * dt; b.spin += b.spinV * dt; }
    P.drift = P.drift.filter(b => b.y < cam.y + viewH() + 20);
    for (const b of P.bits) {   // 拉炮噴出來的：先往上衝，空氣阻力讓它很快慢下來，再飄著掉
      b.t += dt; b.vx -= b.vx * POP.drag * dt; b.vy += (POP.gravity - b.vy * POP.drag) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.spinV * dt;
    }
    P.bits = P.bits.filter(b => b.t < b.life);
    for (const f of P.puffs) f.t += dt;
    P.puffs = P.puffs.filter(f => f.t < .35);
  }
  function drawBit(b, x, y, alpha) {   // 一片彩帶：長條會扭來扭去，小方塊會翻面（寬度跟著 cos 變）
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = b.color; ctx.strokeStyle = b.color;
    if (b.ribbon) {
      ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i <= 5; i++) { const k = i / 5, wx = Math.sin(b.spin + k * 4 + b.wig) * 2.2; if (i) ctx.lineTo(x + wx, y + k * b.len); else ctx.moveTo(x + wx, y); }
      ctx.stroke();
    } else {
      ctx.translate(x, y); ctx.rotate(b.wig); ctx.scale(Math.cos(b.spin), 1); ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
    }
    ctx.restore();
  }
  function drawParty() {
    const P = state.party;
    for (const b of P.drift) drawBit(b, b.x + Math.sin(b.t * b.swayF + b.wig) * b.sway, b.y, 1);
    for (const b of P.bits) drawBit(b, b.x, b.y, Math.min(1, (b.life - b.t) / .4));
    for (const f of P.puffs) {   // 拉炮開口一小團白煙
      const k = f.t / .35; ctx.save(); ctx.globalAlpha = (1 - k) * .8; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(f.x, f.y - 3 * k, 2 + 7 * k, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  // 畫拉炮、吹笛（在 drawActor 裡呼叫：畫布原點在角色圖中間，k＝角色圖一像素多大）
  function drawPartyProps(a, size) {
    const k = size / 64, at = (px, py) => [-size / 2 + px * k, -size / 2 + py * k];
    if (a.horn && a.dir !== 'back') {
      const H = PARTY.horn, blowing = a.blowT > 0, img = imageOnce(blowing ? H.blow : H.file), pipe = blowing ? H.blowPipe : H.pipe;
      if (readyImage(img)) {
        const [mx, my] = at(...(H.mouth[a.dir] || H.mouth.front));
        ctx.save(); ctx.translate(Math.round(mx), Math.round(my)); if (a.dir === 'left') ctx.scale(-1, 1);
        ctx.drawImage(img, -pipe[0] * k, -pipe[1] * k, img.naturalWidth * k, img.naturalHeight * k); ctx.restore();
      }
    }
    if (a.popper) {
      const P = PARTY.popper, img = imageOnce(a.popped ? P.used : P.file), grip = a.popped ? P.usedGrip : P.grip;
      if (readyImage(img)) {
        const [hx, hy] = at(...(P.hand[a.dir] || P.hand.front));
        ctx.drawImage(img, Math.round(hx - grip[0] * k), Math.round(hy - grip[1] * k), img.naturalWidth * k, img.naturalHeight * k);
      }
    }
  }
  // 戴在身上的配件（角色欄位 equip: { head: 配件id, face: 配件id }）：跟遊戲、服裝編輯器同一套畫法和位置（js/costume-draw.js）
  function drawEquip(a, size, layer) {
    if (!a.equip || !a.sprite || typeof drawCostumeAccessories !== 'function') return;
    const who = a.char || a.sprite.replace(/_[A-Z]$/, '');
    drawCostumeAccessories(ctx, who, { dir: a.dir, moving: a.moving && !a.sitting, anim: a.anim }, -size / 2, -size / 2, size, layer, a.equip);
  }
  function shout(beat) {
    for (const [id, on] of Object.entries(beat.hop || {})) { const a = on && actor(id); if (a) a.hopT = HOP_TIME; }
    for (const [id, on] of Object.entries(beat.cough || {})) { const a = actor(id); if (a) { a.coughT = on && !state.skipping ? 0 : null; a.coughN = typeof on === 'number' ? Math.max(1, Math.round(on)) : 0; } }   // 咳嗽：從頭咳一輪
    const ids = Object.keys(beat.shout || {}).filter(id => beat.shout[id]);
    for (const id of ids) { const a = actor(id); if (a) a.shoutT = SHOUT_TIME; }
    const b = box(); b.classList.remove('story-shout');
    if (ids.length) { void b.offsetWidth; b.classList.add('story-shout'); }
    b.classList.toggle('story-loud', ids.length > 0);   // 大喊的台詞字放大加粗（css/story-scene.css）
  }
  // 鏡頭 [欄, 列, 縮放]：第三個數字可省略（＝劇情的 zoom），越大拍得越近
  const camZoom = (p, base) => Number(p?.[2]) > 0 ? Number(p[2]) : base;
  // ---- 登場介紹卡（每頁 card: { image, title, subtitle, text }）：像格鬥遊戲一樣從側邊滑出一張卡，翻到下一頁就收起來 ----
  function showCard(card) {
    const box = el('storyCard'); if (!box) return;
    if (!card || !(card.title || card.image)) { box.hidden = true; return; }
    el('storyCardImg').src = card.image || ''; el('storyCardImg').hidden = !card.image;
    el('storyCardSub').textContent = card.subtitle || ''; el('storyCardTitle').textContent = card.title || ''; el('storyCardText').textContent = card.text || '';
    box.hidden = false; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');   // 每次都重播滑入動畫
  }
  // ---- 數值條（每頁 meter: { label: '負荷率', value: 68, line: 80, secs: 1.2 }；false＝收掉）----
  // 右上角一個小面板：數字從現在的值慢慢跳到 value（secs 秒），超過 line（警戒線）變紅；疏導時填比較小的數字＋比較長的秒數，就會慢慢往下降
  const METER = { secs: 1.2, warn: .75 };   // warn：到警戒線的幾成開始變黃
  function setMeter(m) {
    const box = el('storyMeter'); if (!box) return;
    if (!m) { state.meter = null; box.hidden = true; return; }
    const now = state.meter ? meterValue() : 0, to = Math.max(0, Math.min(100, Number(m.value) || 0));
    state.meter = { from: state.skipping ? to : now, to, t: 0, dur: Math.max(.05, Number(m.secs) || METER.secs), line: Number(m.line) > 0 ? Number(m.line) : 0 };
    el('storyMeterLabel').textContent = m.label || '';
    el('storyMeterLine').hidden = !state.meter.line; el('storyMeterLine').style.left = state.meter.line + '%';
    box.hidden = false; drawMeter();
  }
  function meterValue() { const m = state.meter; if (!m) return 0; const k = Math.min(1, m.t / m.dur), e = 1 - Math.pow(1 - k, 3); return m.from + (m.to - m.from) * e; }
  function drawMeter() {
    const m = state.meter; if (!m) return;
    const v = meterValue(), line = m.line || 100;
    el('storyMeterNum').textContent = Math.round(v) + '%';
    el('storyMeterFill').style.width = v + '%';
    el('storyMeter').dataset.level = v >= line ? 'danger' : v >= line * METER.warn ? 'warn' : 'ok';   // 顏色在 css/story-scene.css
  }
  // ---- 紀錄表（每頁 records: { title, rows: ['11 月｜名額轉讓｜→ 路德', …] }；false＝收掉）：一行一行跳出來，一直留到收掉；用「｜」分欄 ----
  const RECORD_STEP = .35;   // 每一行隔幾秒跳出來
  function setRecords(r) {
    const box = el('storyRecords'); if (!box) return;
    if (!r || !(r.rows || []).length) { box.hidden = true; box.dataset.rows = ''; return; }
    // 同一張表只改了幾行（例如把「異常」改成「無異常」）：沒改的行直接留著，只有改過的那行重新跳出來
    const same = !box.hidden && box.dataset.title === (r.title || '') ? JSON.parse(box.dataset.rows || '[]') : [];
    box.dataset.title = r.title || ''; box.dataset.rows = JSON.stringify(r.rows.map(String));
    let k0 = 0;
    el('storyRecordsTitle').textContent = r.title || '';
    el('storyRecordsSub').textContent = r.sub || ''; el('storyRecordsSub').hidden = !r.sub;   // sub：標題下面的小字（例如「近六個月」）
    el('storyRecordsRows').replaceChildren(...r.rows.map((row, i) => {
      const li = document.createElement('li');
      String(row).split('｜').forEach((cell, k) => {
        const s = document.createElement('span'); s.textContent = cell.trim();
        // 第二欄做成小標籤：完成／正常／無異常＝綠色，異常／警告＝紅色，其他（例如名額轉讓）＝橘色
        if (k === 1) s.className = 'tag' + (/完成|正常|無異常/.test(cell) ? ' ok' : /異常|警告/.test(cell) ? ' bad' : '');
        li.appendChild(s);
      });
      if (same[i] === String(row)) li.style.animation = 'none';   // 沒改過的行：不再跳一次
      else li.style.animationDelay = state.skipping ? '0s' : (k0++ * RECORD_STEP) + 's';
      return li;
    }));
    box.hidden = false;
  }
  // ---- 過場字卡（每頁 caption: ['同一時間', 'Y25區入口']＝[小字, 大字]）：黑底蓋住畫面，小字＋大字慢慢浮出，翻到下一頁就淡出 ----
  // 樣式跟新手區開場的「同一時間」字卡共用（css/style.css 的 #tutCaption, #storyCaption）
  function showCaption(cap) {
    const old = el('storyCaption'), want = Array.isArray(cap) && (cap[0] || cap[1]);
    if (!want) { state.captionOn = false; if (old && !old.classList.contains('out')) { old.classList.add('out'); setTimeout(() => old.remove(), 900); } return; }
    old?.remove();
    const box = document.createElement('div'); box.id = 'storyCaption'; box.setAttribute('role', 'status');
    const small = document.createElement('small'), big = document.createElement('b');
    small.textContent = cap[0] || ''; big.textContent = cap[1] || '';
    box.append(small, big); ui.appendChild(box); state.captionOn = true;
  }
  // ---- 黑幕上的咒語（每頁 spell: '拉丁文一句'；下一頁沒有 spell 就慢慢收掉）：不用對話框，字直接浮在黑幕中間，後面一個淡淡的魔法陣慢慢轉 ----
  // 例如夢03-2 結尾艾德林唸遺忘魔法；魔法陣圖、樣式在 css/story-scene.css 的 #storySpell
  const SPELL = { image: 'images/德林小屋/forget_circle.png' };
  function setSpell(text) {
    const box = el('storySpell'); if (!box) return;
    if (!text) { box.classList.remove('on'); return; }
    const img = box.querySelector('img'), p = box.querySelector('p');
    if (!img.getAttribute('src')) img.src = SPELL.image;
    if (p.textContent !== text) { p.textContent = text; p.classList.remove('line'); void p.offsetWidth; p.classList.add('line'); }   // 換一句就重新浮出來
    box.classList.add('on');
  }
  // ---- 黑幕上的魔法陣（每頁 circle: 圖片路徑／'' 收掉）：疊在黑幕和漂流漩渦上面，淡淡的、慢慢倒著轉，一直留著直到某一頁清空 ----
  // 例如夢04-4 漂流時的時間魔法陣 images/德林小屋/time_circle_drift.png；樣式在 css/story-scene.css 的 #storyCircle
  function setCircle(src) {
    const box = el('storyCircle'); if (!box) return;
    const img = box.querySelector('img');
    if (src) { if (img.getAttribute('src') !== src) img.src = src; box.classList.add('on'); }
    else box.classList.remove('on');
  }
  // ---- 畫面中間的圖（每頁 picture: 圖片路徑／'' 收掉）：例如海報的特寫 ----
  function setPicture(src) {
    const box = el('storyPicture'); if (!box) return;
    const img = box.querySelector('img');
    if (src) { if (img.getAttribute('src') !== src) img.src = src; box.classList.add('on'); }
    else box.classList.remove('on');
  }
  // ---- 寫字的紙（每頁 paper: 要寫的字／圖片路徑／'' 收掉）：紙先淡入，字一個一個寫出來（每個字由左往右慢慢出現，像筆在寫）----
  // 填圖片路徑（.png／.jpg，例如 images/回憶場景/word_avaren.png 手寫的注音）＝把那張圖貼在紙上，整張由左往右慢慢寫出來
  const PAPER = { delay: .6, perChar: .9, imageSecs: 2.6 };   // delay：紙出來後幾秒才開始寫；perChar：每個字寫幾秒；imageSecs：一張圖寫幾秒
  const isPaperImage = t => /\.(png|jpe?g|webp|gif)$/i.test(String(t));
  function setPaper(text, instant) {   // instant（每頁 paperInstant）：不一個字一個字寫，整段一起淡淡地出現
    const box = el('storyPaper'); if (!box) return;
    const p = box.querySelector('p');
    if (!text) { box.classList.remove('on'); box.dataset.text = ''; return; }   // 收掉：下次再出現會重新寫一次
    if (box.dataset.text !== text) {
      box.dataset.text = text; p.textContent = ''; p.classList.toggle('instant', !!instant);
      if (isPaperImage(text)) {   // 圖片：跟字用同一套「由左往右出現」的動畫，只是整張一起寫
        const span = document.createElement('span'), img = document.createElement('img');
        img.src = text; img.alt = ''; span.className = 'paper-img' + (instant ? ' whole' : ''); span.appendChild(img);   // whole：整張紙條（手寫的圖，tools/make-handwriting.py），照圖的比例放大
        span.style.animationDelay = (state.skipping || instant ? 0 : PAPER.delay) + 's';
        span.style.animationDuration = (state.skipping || instant ? 0.01 : PAPER.imageSecs) + 's';
        p.appendChild(span);
      } else Array.from(String(text)).forEach((ch, i) => {
        const span = document.createElement('span'); span.textContent = ch;
        span.style.animationDelay = (state.skipping || instant ? 0 : PAPER.delay + i * PAPER.perChar) + 's';
        span.style.animationDuration = (state.skipping || instant ? 0.01 : PAPER.perChar * .85) + 's';
        p.appendChild(span);
      });
    }
    box.classList.add('on');
  }
  // ---- 回想濾鏡（每頁 filter: 濾鏡的名字，例如 'memory' 泛黃回想／'' 收掉）：蓋在畫面上，慢慢淡入淡出 ----
  // 顏色、效果、淡入秒數在 data/story-filters.js（🎬 劇情編輯器「🎞️ 濾鏡」分頁調），畫法在 js/story-filter-look.js（跟編輯器預覽共用）。
  // 從劇情編輯器預覽（&storyDraft=1）時，用編輯器裡還沒存到專案的濾鏡設定。
  const FILTER_DRAFT_KEY = 'tudrc_story_filters_v1';
  function filterPresets() {
    let all = typeof STORY_FILTERS !== 'undefined' ? STORY_FILTERS : {};
    if (params.get('storyDraft') === '1') try { const d = JSON.parse(localStorage.getItem(FILTER_DRAFT_KEY) || 'null'); if (d && typeof d === 'object') all = d; } catch (_) {}
    return all;
  }
  function setFilter(kind) {
    const f = el('storyFilter'); if (!f) return;
    // 收掉時保留原本的樣式，只把透明度降下來，才看得到「慢慢淡掉」
    if (kind && typeof applyStoryFilterLook === 'function') applyStoryFilterLook(f, filterPresets()[kind] || filterPresets().memory);
    f.className = kind ? 'on' : '';
  }
  // ---- 嘴裡的人抽一下（每頁 preyKick: { 怪物名字: true }）：被吞的人的腳踢幾下、魚嘴冒一縷煙（還活著） ----
  function kickPrey(e) {
    e.mf.prey.kickUntil = performance.now() + 700;
    const hx = e.fried ? e.x + (e.fallDir || 1) * 100 : e.x, hy = e.fried ? e.y - 4 : e.y - 110;   // 倒在地上時魚嘴在頭那一側
    for (let i = 0; i < 3; i++) if (typeof pushBlackSmoke === 'function') pushBlackSmoke(hx + rnd(-8, 8), hy + rnd(-6, 6));
  }
  // ---- 虱目魚小子的演出（js/milkfish-kid.js 的圖）----
  // 每頁 monsterPose: { 怪物名字: 'smile' 笑（兩張笑臉圖交替）／'attack' 張嘴（朝最近的人）／'' 站好 }；只有虱目魚小子有這些圖
  // 每頁 swallow: { 怪物名字: 角色id }：張嘴撲過去，一口把人吞進頭上的魚嘴（只露出兩隻腳在踢）
  const GULP_TIME = .35, LAUGH_FPS = 7;
  const isMilkfish = e => e.behavior === 'milkfish' || e.behavior === 'milkfishSmall';
  function gulpNow(e, a) {
    e.gulp = null; e.x = a.x; e.y = a.y + 2;
    a.hidden = true; a.target = null; a.path = []; a.charging = false; a.fight = false; a.meleeSwing = null; a.swallowedBy = e;
    // 嘴裡的腳用遊戲的畫法；storyPrey：不畫名字和血條（js/milkfish-kid.js 的 drawMilkfishPrey）
    e.mf = { prey: { type: String(a.sprite || '').replace(/_[A-Z]$/, ''), storyPrey: true } };
    if (state.skipping) return;
    if (typeof flash === 'function') flash('被吃掉了！', e.x, e.y - 30, '#ffb36b', 3, true);   // 跟遊戲一樣彈出提示（js/game.js 的 sentryStatus）
    G.effects.push({ ring: true, x: e.x, y: e.y - 40, r: 6, r2: 34, life: .3, life0: .3, color: '#f3e7c9' });
    playSfx('milkfishGulp', .9, e.x, e.y, e.id);
    state.shake = Math.max(state.shake, 3);
  }
  // 吐出來（每頁 spit: { 怪物名字: true }）：嘴裡的人掉在魚嘴前面，倒在地上（被雷劈過的話還是焦黑的）
  const SPIT_TIME = .6;
  function spitOut(e) {
    e.spitT = 0;
    const a = state.actors.find(x => x.swallowedBy === e); e.mf = null; if (!a) return;
    const x = e.fried ? e.x + (e.fallDir || 1) * 3.4 * CELL : e.x + (e.faceRight ? 1 : -1) * CELL, y = e.y + 19;
    Object.assign(a, { swallowedBy: null, hidden: false, alpha: 1, x, y, down: true, target: null, path: [] });
    if (e.fried) a.charred = true;
    if (state.skipping) return;
    G.effects.push({ ring: true, x, y: y - 6, r: 6, r2: 30, life: .3, life0: .3, color: '#f3e7c9' });
    playSfx('milkfishSpit', .9, x, y, e.id);
    state.shake = Math.max(state.shake, 3);
  }
  function poseMonster(e) {
    if (!isMilkfish(e) || typeof mfPose !== 'function') return;
    if (e.gulp) { mfPose(e, 'attack', e.gulp.who.x); return; }
    if (e.pose === 'smile') { mfPose(e, 'smile-0' + (1 + Math.floor((state.time + (e.phase || 0)) * LAUGH_FPS) % 2)); return; }
    if (e.pose === 'attack' || e.biteT > 0) {   // 朝最近的人（或嘴裡含著人的那隻）張嘴；biteT＝被打時咬回去
      const marks = [...state.actors.filter(a => !a.hidden), ...state.monsters.filter(m => m !== e && m.mf?.prey && !m.gone)];
      const near = marks.sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y))[0];
      mfPose(e, 'attack', near ? near.x : e.x + (e.faceRight ? 1 : -1)); return;
    }
    mfPose(e, null);
  }
  // ---- 集氣（每頁 charge: { 角色id: true／false }）：身邊收束的光圈、電火花；劈雷之後自動停 ----
  // 越集越強：full＝幾秒集滿；集滿時光圈、電火花最密，腳下法陣全亮，鏡頭推近 zoom 倍（0.25＝近四分之一）
  const CHARGE = { full: 2.5, zoom: .25, margin: 2, sparks: [14, 40], ring: [.45, .25] };   // sparks／ring：一開始→集滿（每秒幾顆電火花／每隔幾秒一圈光圈）
  // 集氣的人一定要在畫面裡：鏡頭推近後他會跑出去的話，把鏡頭中心往他那邊挪（左右留 CHARGE.margin 格，下面要避開對話框）
  function keepChargerInView(target, zoom) {
    let [cx, cy] = target;
    const halfW = VIEW_W / zoom / CELL / 2, vh = VIEW_H / zoom / CELL, m = CHARGE.margin;
    for (const a of state.actors) {
      if (!a.charging || a.hidden) continue;
      const ax = a.x / CELL, ay = a.y / CELL;
      cx = Math.min(Math.max(cx, ax - halfW + m), ax + halfW - m);
      cy = Math.min(Math.max(cy, ay - vh * .2), ay + vh * .42 - m);   // 鏡頭中心在畫面 42% 高的地方（positionCamera）；下面 30% 是對話框
    }
    return [cx, cy];
  }
  const chargeLevel = () => Math.max(0, ...state.actors.filter(a => a.charging && !a.hidden).map(a => Math.min(1, (a.chargeT || 0) / CHARGE.full)));
  function tickCharge(a, dt) {
    if (!a.charging || a.hidden) { if (a.sigil) { a.sigil.life = Math.min(a.sigil.life, .3); a.sigil = null; } a.chargeT = 0; return; }
    a.chargeT = (a.chargeT || 0) + dt;
    const k = Math.min(1, a.chargeT / CHARGE.full), lerp = ([p, q]) => p + (q - p) * k;
    const col = (typeof ULT_CHARGE_COLOR !== 'undefined' && ULT_CHARGE_COLOR[String(a.sprite).replace(/_[A-Z]$/, '')]) || '#aee9ff';
    if (!a.sigil) { a.sigil = { sootheSigil: true, follow: a, col: typeof hexRgb === 'function' ? hexRgb(col) : [174, 233, 255], life: 999, life0: 999, spin: 0 }; G.effects.push(a.sigil); }   // 腳下法陣（疏導法陣的畫法）
    if ((a.chargeFx = (a.chargeFx || 0) - dt) <= 0) { a.chargeFx = lerp(CHARGE.ring); if (typeof spawnChargeFx === 'function') spawnChargeFx(a.x, a.y - 12, col); }
    if (k > .5 && Math.random() < dt * 3 * k && typeof addLightFlash === 'function') addLightFlash('lightning', a.x, a.y - 12, .5 * k);   // 快集滿時身上一閃一閃
    for (let n = Math.random() < (dt * lerp(CHARGE.sparks)) % 1 ? 1 : 0, m = Math.floor(dt * lerp(CHARGE.sparks)) + n; m > 0; m--) {
      const s = Math.random() * Math.PI * 2, d = rnd(14, 30 + 16 * k);
      G.effects.push({ particle: true, kind: 'lightning', x: a.x + Math.cos(s) * d, y: a.y - 12 + Math.sin(s) * d * .8, vx: -Math.cos(s) * 40, vy: -Math.sin(s) * 40,
        r: rnd(1.4, 2.6), life: rnd(.15, .3), life0: .3, color: '#cbf2ff' });
    }
  }
  // ---- 巨雷（每頁 thunder: true）：好幾道雷劈在所有怪物身上＋大爆炸：畫面白、黑閃好幾下再全白，thunderFade 秒慢慢亮回來 ----
  // 畫面劇烈搖晃、天花板掉碎石和粉塵（跟新手區開場一樣，js/tutorial.js 的 tutDebrisStart）
  // 怪物被劈得焦黑、抖一下後往後倒，躺在地上冒煙；被吞掉的人還卡在魚嘴裡（腳也焦黑）
  // bolts＝連續劈幾秒、every＝每隔幾秒一道、fry＝焦黑抖多久才倒下、fall＝倒下花幾秒、hold＝全白停幾秒
  // shake＝鏡頭晃多大（像素）、shakeTime＝晃幾秒；debris＝碎石掉幾秒、rocks／dust＝每秒掉幾顆碎石、幾團粉塵；scorch＝焦痕大小
  const THUNDER = { freeze: .35, bolts: .9, every: .07, fry: .9, fall: .35, hold: .35, shake: 34, shakeTime: 2.6,
    debris: 2.2, rocks: 30, dust: 24, scorch: 60, sfx: 'storyThunder' };
  // 閃光的順序：[幾秒, 顏色, 濃度]；第一下淡淡的，讓大家先看到雷劈下來，接著白、黑、白、黑閃，最後全白再慢慢退
  const FLASH_SEQ = [[.16, '#fff', .25], [.08, '#fff', 1], [.07, '#000', 1], [.09, '#fff', 1], [.07, '#000', .9]];
  // 劈下去之前畫面靜止一下（THUNDER.freeze 秒，什麼都不動），再劈
  function thunder(beat) {
    if (state.skipping || !(THUNDER.freeze > 0)) { strike(beat); return; }
    state.freeze = { t: THUNDER.freeze, beat };
  }
  function strike(beat) {
    const targets = state.monsters.filter(e => !e.gone);
    for (const a of state.actors) { a.charging = false; a.fight = false; }
    targets.forEach((e, i) => {
      e.gulp = null; e.pose = ''; e.goal = null; e.wander = null; e.biteT = 0; poseMonster(e);   // 張著嘴的也收回站姿：焦黑的笑臉
      // 嘴裡含著人的那隻往左倒、嘴裡的人不再踢腳；其他往右倒
      e.fried = true; e.friedT = state.skipping ? 99 : 0; e.fallDir = e.mf?.prey ? -1 : 1;
      if (e.mf?.prey) e.mf.prey.still = true;
    });
    if (state.skipping) return;
    const cx = targets.length ? targets.reduce((s, e) => s + e.x, 0) / targets.length : state.camera[0] * CELL;
    const cy = targets.length ? targets.reduce((s, e) => s + e.y, 0) / targets.length : state.camera[1] * CELL;
    state.zap = { t: 0, next: 0, targets, cx, cy };
    // thunderHold＝全白停幾秒、thunderFade＝花幾秒亮回來
    state.flash = { t: 0, hold: Number(beat.thunderHold) > 0 ? Number(beat.thunderHold) : THUNDER.hold, dur: Math.max(.3, Number(beat.thunderFade) || 3) };
    state.rumble = { amp: THUNDER.shake, t: 0, dur: THUNDER.shakeTime };
    state.shake = Math.max(state.shake, THUNDER.shake * .4);
    if (typeof SFX !== 'undefined') SFX.play(THUNDER.sfx, 1, THUNDER.sfx + ':story');
    if (typeof tutDebrisStart === 'function') tutDebrisStart(THUNDER.debris, THUNDER.rocks, THUNDER.dust);
    for (const e of targets) if (typeof addScorchMark === 'function') addScorchMark(e.x, e.y + 10, THUNDER.scorch, null, 'lightning');
    if (typeof addScorchMark === 'function') addScorchMark(cx, cy + 10, THUNDER.scorch * 1.5, null, 'lightning');
  }
  // 被雷劈的怪物：先焦黑抖，再往後倒、躺著冒煙（倒下那一刻播一次死掉的聲音）
  function tickFried(e, dt) {
    e.friedT += dt;
    if (e.friedT < THUNDER.fry) e.hitT = .1;
    else if (!e.fell) {
      e.fell = true;
      if (!state.skipping) {
        G.effects.push({ ring: true, x: e.x + e.fallDir * 40, y: e.y + 10, r: 8, r2: 46, life: .35, life0: .35, color: '#6a6258' });
        if (!state.deathSfx) { state.deathSfx = true; playSfx('milkfishDeath', .8, e.x, e.y, e.id); }   // 一起倒：只播一次
        state.shake = Math.max(state.shake, 4);
      }
    }
    if ((e.smokeT = (e.smokeT || 0) - dt) <= 0 && typeof pushBlackSmoke === 'function') {
      e.smokeT = rnd(.3, .55); pushBlackSmoke(e.x + (e.fell ? e.fallDir * rnd(10, 60) : rnd(-20, 20)), e.y - (e.fell ? rnd(0, 14) : rnd(10, 50)));
    }
  }
  // ---- 繞著人走（每頁 monsterWander: { 怪物名字: 角色id }）：在那個人身邊 WANDER.near～far 格內走來走去，停一下再換地方 ----
  // 換成走位、擺姿勢、吞人、劈雷，或那個人不見了（被吞）就停
  // bite＝每走到一個點，有多少機率張嘴撲咬那個人一下
  const WANDER = { near: 1, far: 1.5, speed: 45, rest: [.3, 1], bite: .6 };
  function wanderStep(e, dt) {
    const a = actor(e.wander.who);
    if (!a || a.hidden) { e.wander = null; return; }
    if (a.target) return;   // 那個人還在跑：等他停下來再圍過去（不然會走到他起跑的地方）
    if (e.wander.arrived) { e.wander.arrived = false; if (Math.random() < WANDER.bite) { e.biteT = .45; playSfx('milkfishChew', .35, e.x, e.y, e.id + '-bite'); } }
    if ((e.wander.wait -= dt) > 0) return;
    for (let i = 0; i < 8; i++) {   // 挑一個走得到的點（不在牆裡）
      const ang = -rnd(.15, Math.PI - .15), r = rnd(WANDER.near, WANDER.far) * CELL;   // 只走到那個人的上方、左右：怪物很大隻，走到前面會把人整個擋住
      const x = a.x + Math.cos(ang) * r, y = a.y + Math.sin(ang) * r * .75;
      if (!open(...cellAt(x, y))) continue;
      e.goal = [x, y]; e.wander.arrived = true; break;
    }
    e.wander.wait = rnd(...WANDER.rest);
  }
  // ---- 打架（每頁 fight: { 角色id: true／false }）：走到怪物旁邊後，第一下是舉盾衝撞（把怪物撞退、鏡頭震），之後一直揮擊最近的怪物 ----
  // 用遊戲裡的近戰揮擊圖（雷德舉盾時是盾牌揮擊圖）；被吞掉、劈雷之後自動停
  // wind＝舉斧、impact＝劈中的時間、swing＝整下揮完（秒）；斧頭的弧線用遊戲的 drawSwingWeapon（js/render.js）
  const FIGHT = { reach: 3.2, wind: .12, impact: .2, swing: .42, every: [.55, 1], ramPush: 26, hurtEvery: 2 };
  function tickFight(a, dt) {
    if (a.meleeSwing) {
      const s = a.meleeSwing; s.age += dt;
      if (!s.hit && s.age >= s.impact) { s.hit = true; fightHit(a, s); }
      if (s.age >= FIGHT.swing) a.meleeSwing = null;
    }
    if (!a.fight || a.hidden || a.target || a.down) return;
    if ((a.fightT = (a.fightT ?? 0) - dt) > 0) return;
    const foes = state.monsters.filter(e => !e.gone && !e.fried && Math.hypot(e.x - a.x, e.y - a.y) <= FIGHT.reach * CELL);
    const foe = foes.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
    if (!foe) { a.fightT = .3; return; }
    const ram = !!a.fightRam; a.fightRam = false;
    const ang = Math.atan2(foe.y - 20 - a.y, foe.x - a.x);
    a.meleeSwing = ram ? { angle: ang, age: 0, wind: .04, impact: .06, duration: FIGHT.swing, foe, ram }
      : { angle: ang, age: 0, wind: FIGHT.wind, impact: FIGHT.impact, duration: FIGHT.swing, foe };
    a.dir = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 'left' : 'right') : (Math.sin(ang) < 0 ? 'back' : 'front');
    a.fightT = ram ? .8 : rnd(...FIGHT.every);
    playSfx('meleeAttack', .55, a.x, a.y, a.id + '-swing');
  }
  function fightHit(a, s) {
    const e = s.foe; if (!e || e.gone || e.fried) return;
    const hx = e.x - Math.cos(s.angle) * 22, hy = e.y - 30;
    if (typeof spawnMeleeSlash === 'function') spawnMeleeSlash(hx, hy, s.angle, s.ram, 'blue');
    if (typeof spawnMeleeImpact === 'function') spawnMeleeImpact(hx, hy, s.ram);
    e.hitT = .16; e.hitSquashT = .16;
    if (isMilkfish(e) && !e.pose && !e.mf?.prey) e.biteT = .35;   // 被打的那隻張嘴咬回去
    if (s.ram) {   // 衝撞：怪物被撞退一段，之後自己走回來
      const back = [e.x, e.y], push = Math.cos(s.angle) * FIGHT.ramPush;
      e.x += push; if (!e.goal) e.goal = back;
      state.shake = Math.max(state.shake, 7);
      playSfx('knock2', .8, e.x, e.y, a.id + '-ram');
    }
    if ((a.hits = (a.hits || 0) + 1) % FIGHT.hurtEvery === 1 || s.ram) playSfx('milkfishHurt', .55, e.x, e.y, e.id);
  }
  function tickZap(dt) {
    const z = state.zap; if (!z) return;
    z.t += dt;
    while (z.next <= Math.min(z.t, THUNDER.bolts)) {   // 一開始最粗的一道劈在中間，接著每隻身上連續閃好幾道
      if (typeof spawnLightningBolt === 'function') {
        if (!z.next) spawnLightningBolt(z.cx, z.cy, 5);
        for (const e of z.targets) spawnLightningBolt(e.x + rnd(-10, 10), e.y - 20, rnd(2.4, 3.4));
      }
      z.next += THUNDER.every;
    }
    if (z.t > THUNDER.bolts) state.zap = null;
  }
  // 閃光：照 FLASH_SEQ 白黑閃，再全白停一下，dur 秒慢慢退掉（頭尾慢、中間快）；回傳 [顏色, 濃度]
  function flashLevel() {
    const f = state?.flash; if (!f) return ['#fff', 0];
    let t = f.t;
    for (const [sec, col, a] of FLASH_SEQ) { if (t < sec) return [col, a]; t -= sec; }
    if (t < f.hold) return ['#fff', 1];
    const k = Math.min(1, (t - f.hold) / f.dur);
    return ['#fff', 1 - k * k * (3 - 2 * k)];
  }
  // ---- 腳步聲（劇情設定 footsteps: true＝一般、"echo"＝有回音）：主要角色走路時循環播放，跟遊戲裡玩家走路同一個音檔；跑得快播得快 ----
  //   有回音的用池核那種腳步聲（音效編輯器的 FootstepEcho，可在那裡換檔、調音量），適合空蕩蕩的地下室、走廊
  const STEP_FILE = 'Sound effects/環境/腳步/footsteps02.mp3', ECHO_STEP_FILE = 'Sound effects/環境/腳步/footsteps01.mp3';
  let stepAudio = null;
  function updateSteps() {
    const walkers = state?.cfg.footsteps && !state.ended ? state.actors.filter(a => !a.hidden && a.moving && a.role !== 'medic' && !(typeof StoryWalk !== 'undefined' && StoryWalk.actor() === a)) : [];
    if (!walkers.length) { if (stepAudio && !stepAudio.paused) stepAudio.pause(); return; }
    // 有自由行動（play）的劇情：用自由行動的腳步聲（js/story-walk.js），走路聲前後才會一樣
    const echo = state.cfg.footsteps === 'echo';
    const walkSteps = !echo && state.cfg.beats?.some(b => b.play) && typeof StoryWalk !== 'undefined';
    const file = walkSteps ? StoryWalk.footFile() : echo ? (typeof footSoundFile === 'function' && footSoundFile('FootstepEcho')) || ECHO_STEP_FILE : STEP_FILE;
    if (stepAudio && stepAudio.srcFile !== file) { stepAudio.pause(); stepAudio = null; }
    if (!stepAudio) { stepAudio = new Audio(file); stepAudio.loop = true; stepAudio.srcFile = file; }
    const speed = Math.max(...walkers.map(a => a.speed || 26));
    stepAudio.playbackRate = walkSteps ? 1 : Math.max(.7, Math.min(1.8, speed / 45));   // 自由行動的腳步聲：速度、音量都跟自由行動時一樣
    stepAudio.volume = typeof SFX === 'undefined' ? .4 : walkSteps ? Math.min(1, .5 * SFX.volume / .35) : Math.min(1, .45 * SFX.volume / .35 * (SFX.gainOf?.(echo ? 'FootstepEcho' : 'footsteps') ?? 1) * (Number(state.cfg.footstepVolume) || 1));   // footstepVolume（劇情設定）：只這段劇情的腳步聲大幾倍，不影響遊戲裡同一個音效
    // footstepsFar（劇情設定，格數）：走路的人離「沒在走的人」（通常是主角）越遠越小聲，跑近才變大聲，像從遠處跑過來
    const far = Number(state.cfg.footstepsFar) || 0;
    if (far > 0) {
      const ear = state.actors.find(a => !a.hidden && !a.image && !walkers.includes(a));
      if (ear) {
        const d = Math.min(...walkers.map(a => Math.hypot(a.x - ear.x, a.y - ear.y))) / CELL;
        stepAudio.volume *= Math.max(.06, Math.min(1, 1 - (d - 1) / far));
      }
    }
    stepAudio.muted = typeof SFX !== 'undefined' && !SFX.enabled;
    if (stepAudio.paused) stepAudio.play().catch(() => {});
  }
  // 中途的黑幕轉場（screen: 'black'／'clear'，screenFade＝幾秒）
  const screenDark = () => { const sc = state.screen; if (!sc) return 0; const k = Math.min(1, sc.t / sc.dur); return sc.from + (sc.to - sc.from) * k; };
  const screenBusy = () => !!state.screen && !state.screen.free && state.screen.t < state.screen.dur;
  function finish(auto) {   // 劇情結束：畫面淡黑；auto＝這頁設了 end 秒數，不用等點擊、馬上開始變黑
    showCard(null);
    if (state.bannerAt) { showBanner(state.bannerAt.text, state.bannerAt.style); state.bannerAt = null; }   // 大字還沒壓出來就按結束：直接出來
    state.ending = true; state.beatTime = 0; state.endDelay = auto ? 0 : 1.4; showBox(false);
    if (!keepBgmForNext()) stopBgm(secOr(state.cfg.bgmFadeOut, 5));   // 劇情結束：音樂花幾秒淡出（劇情設定 bgmFadeOut，空白＝5 秒）；接著播的下一段用同一首就不停
  }
  // ---- 接著播（劇情設定 next＝下一段劇情的 id）：這段變黑後直接換到下一段（可以換地圖），不出現結束畫面 ----
  const nextScene = () => { const id = state?.cfg.next, s = id && scenes()[id]; return s && s.map ? { id, s } : null; };
  // 兩段的 BGM 一樣、這段中途也沒換過歌：音樂繼續播，不淡出再重來
  const keepBgmForNext = () => { const n = nextScene(); return !!n && !!state.cfg.bgm && JSON.stringify(n.s.bgm) === JSON.stringify(state.cfg.bgm) && !state.cfg.beats.some(b => 'bgm' in b); };
  function gotoScene(id) {   // 換到另一段劇情（可能在別張地圖）並從頭播
    const s = scenes()[id]; if (!s) return false;
    const m = typeof PREVIEW !== 'undefined' && PREVIEW && typeof MAP_DATA_STORY !== 'undefined' ? MAP_DATA_STORY.find(x => x.id === s.map) : null;
    const index = m ? 0 : mapList().findIndex(x => x.id === s.map);
    if (index < 0) return false;
    if (m) PREVIEW.map = m;   // 預覽模式：地圖清單只有一張，換成那段的地圖
    leave(); forcedId = id;
    MAP_INDEX = index; initMap();
    start();
    return true;
  }
  function playNext() {
    const n = nextScene(); if (!n) return false;
    chainHead = chainHead || forcedId || Object.keys(scenes()).find(k => scenes()[k] === state.cfg) || null;
    const keep = keepBgmForNext() ? bgm : null;
    if (keep) { carryBgm = keep; bgm = null; }   // 先把音樂拿在手上，換地圖時不會被停掉
    if (gotoScene(n.id)) return true;
    if (keep) { bgm = keep; carryBgm = null; }
    return false;
  }
  function replay() {   // 重新播放：接著播的一串，從第一段開始
    if (chainHead && forcedId !== chainHead && scenes()[chainHead]) gotoScene(chainHead); else start();
  }
  function makeMonster(m) {
    const spec = ACTIVE_MONSTERS.find(s => s.id === (m.type || 'lifeform'));
    if (!spec) throw new Error('劇情怪物不存在：' + (m.type || 'lifeform'));
    // speed＝演出裡走位的速度（像素／秒）；phase：每隻笑的節奏錯開一點
    return Object.assign(createMonster(spec, m.at[0] * CELL, m.at[1] * CELL), { id: m.id, hideBar: true, faceRight: m.face === 'right', cd: rnd(.8, 2.6),
      storySpeed: Number(m.speed) > 0 ? Number(m.speed) : 40, pose: '', phase: Math.random(),
      // calm：走位時照遊戲的步伐走（史萊姆一跳一跳、落地有黏黏的聲音；生命體有腳步聲），不會揮擊
      ...(m.calm ? { calm: true } : {}),
      // fried：一開始就是被雷劈過、焦黑倒在地上（fall：-1 往左倒、1 往右倒）
      ...(m.fried ? { fried: true, friedT: 99, fell: true, fallDir: Number(m.fall) < 0 ? -1 : 1 } : {}) });
  }
  const monster = id => state.monsters.find(e => e.id === id && !e.gone);
  function prepare() {
    ensureUI(); clearInput();
    const cfg = config();
    if (typeof openElevatorStamp !== 'undefined') { openElevatorStamp = null; elevatorOpenAnim = elevatorCloseAnim = null; }   // 重播：上一輪打開的電梯先關好
    if (Number.isFinite(cfg.zoom) && cfg.zoom > 0) VIEW_SCALE = cfg.zoom;
    G = { story: true, phase: 'ready', running: false, over: false, player: null,
      towers: [], npcs: [], enemies: [], obstacles: [], cores: [], effects: [], acidPools: [],
      grid: {}, mapDestroyed: new Set(), lightFlashes: [], selType: null, guide: NaN,
      vitalsSkip: true, moneySettled: true };
    LIGHT.enabled = !!cfg.darkness;
    const seats = mapSeats();
    // 有「自由行動」的劇情：把地圖上的門（後室木門…）建起來，一開始都關著、擋路（js/doors.js）；其他劇情維持原本「門只是圖片」
    if (cfg.beats.some(b => b.play) && typeof setupDoors === 'function') setupDoors();
    const actors = [
      ...(cfg.actors || []).map(a => makeActor(a, seats)),   // 沒有主要角色的劇情（例如只看一眼場景）也能播
      ...(cfg.wounded || []).map((w, i) => makeActor({ id: 'wounded' + i, sprite: 'mob_B', wounded: true, ...w }, seats)),   // 呼吸起伏看起來像漂浮，預設不開（要的話傷員自己寫 breathing: true）
      ...(cfg.shooters || []).map((s, i) => makeActor({ id: 'shooter' + i, sprite: 'mob_B', role: 'shooter', gunT: 1, cd: rnd(0, 1.2), ...s }, seats)),
      ...(cfg.medics || []).map((m, i) => makeActor({ id: 'medic' + i, sprite: 'mob_A', role: 'medic', speed: 40,
        at: m.route[0].at, leg: 0, pause: (m.delay || 0) + (m.route[0].wait || 0), dir: m.route[0].face || 'front', ...m }, seats))
    ];
    const cameraKey = cfg.beats[0]?.camera || Object.keys(cfg.cameras || {})[0];
    const baseZoom = VIEW_SCALE;   // 鏡頭沒寫第三個數字（縮放）時用劇情的 zoom
    state = { cfg, actors, monsters: (cfg.monsters || []).map(makeMonster), time: 0, beatTime: 0, index: -1, chars: 0,
      playing: false, ending: false, ended: false, nextAt: 0, cameraKey, camera: [...(cfg.cameras?.[cameraKey] || [COLS / 2, ROWS / 2])],
      heal: false, hush: false, shake: 0, rumble: null, moteT: 0, boomT: cfg.opening?.firstExplosion ?? rnd(3, 6),
      openingBlack: Math.max(0, Number(cfg.opening?.black) || 0), openingFade: Math.max(.1, Number(cfg.opening?.fade) || 1.5), waitingForSound: false,
      door: findDoor(cfg), brokenDoor: findBrokenDoor(cfg), party: { rain: false, rainAcc: 0, drift: [], bits: [], puffs: [] }, screen: null, endDelay: 1.4, baseZoom, zoom: camZoom(cfg.cameras?.[cameraKey], baseZoom), flash: null, zap: null };
    VIEW_SCALE = state.zoom;
    if (typeof StoryWalk !== 'undefined') StoryWalk.reset();   // 自由行動、濃霧、亮過的壁燈：重播時從頭來
    if (cfg.lampsOn && typeof StoryWalk !== 'undefined') StoryWalk.lightAll();   // 劇情設定 lampsOn：地圖上的壁燈一開始就全部亮著
    if (typeof StoryFx !== 'undefined') StoryFx.reset(cfg);   // 湖面閃爍、黑霧（js/story-fx.js）：重播時從頭來
    if (typeof StoryAmbient !== 'undefined') StoryAmbient.reset(cfg);   // 循環音效、冒蒸氣、換物件圖（js/story-ambient.js）：重播時從頭來
    document.body.classList.add('story-scene');
    ui.hidden = true;
    showBanner('');   // 重新播放：收掉上次的大字
    setMeter(null); setRecords(null); setFilter(''); setPicture(''); setPaper(''); setSpell(''); setCircle(''); el('storyCaption')?.remove();   // 重新播放：收掉數值條、紀錄表、回想濾鏡、圖、寫字的紙、過場字卡
    el('storyTitle').textContent = cfg.title || ''; el('storySubtitle').textContent = cfg.subtitle || '';
    el('storyEndTitle').textContent = cfg.endTitle || cfg.title || ''; el('storyEndText').textContent = cfg.endText || '';
    // autoExit：從遊戲裡播的（例如新遊戲的開場）看完直接回遊戲，不出現結束畫面；上面的按鈕變成「跳過劇情」
    el('storyExitTop').textContent = resume ? (cfg.autoExit ? '跳過劇情' : '離開回憶') : '離開預覽';
    el('storyFlash').style.opacity = '0'; el('storyExitEnd').textContent = resume ? '回到現實' : '返回開始畫面';
    showBox(false); el('storyEnd').hidden = true;
    el('storyFade').style.opacity = '1';
    if (typeof StoryDrift !== 'undefined') StoryDrift.reset();   // 漂流畫面（js/story-drift.js）：每段劇情一開始都先關掉
    if (typeof StoryWarp !== 'undefined') StoryWarp.reset();   // 畫面扭曲（js/story-warp.js）：每段劇情一開始都先關掉
    el('storyVignette').style.opacity = String(Math.max(0, Math.min(1, Number(cfg.vignette) || 0)));
    // darkColor：壓黑的顏色（黑幕暗處、四周壓暗都用這個色，例如深藍、深紫）；darkAmount：黑幕的濃度 0～1（空白＝全黑 1）
    const dark = hexRgb(cfg.darkColor) || [0, 0, 0];
    LIGHT.storyDark = { rgb: dark, amount: Number.isFinite(Number(cfg.darkAmount)) && cfg.darkAmount !== '' && cfg.darkAmount != null ? Math.max(0, Math.min(1, Number(cfg.darkAmount))) : NaN };
    const dc = dark.join(',');
    el('storyVignette').style.background = `radial-gradient(ellipse 58% 56% at 50% 46%, transparent 25%, rgba(${dc},.5) 52%, rgba(${dc},.85) 78%, rgb(${dc}) 100%)`;
    // darkBlend：壓黑怎麼疊上去：''＝一般（直接蓋一層顏色）、'multiply'＝色彩增值（用乘的，畫面染上那個顏色，暗處還看得到圖案）
    // 色彩增值時四周壓暗改畫在遊戲畫面上（網頁那層沒辦法跟畫面做色彩增值），原本那層藏起來
    LIGHT.storyDark.mode = BLENDS[cfg.darkBlend] ? cfg.darkBlend : '';
    if (LIGHT.storyDark.mode) el('storyVignette').style.opacity = '0';
    el('storyAudioStart').hidden = true;
    ui.querySelector('.story-head').style.opacity = '0';
    state.lights = lights();
    // 怪物 prey＝一開始嘴裡就含著這個角色（被雷劈過倒地的話，腳也不踢了）
    for (const m of cfg.monsters || []) {
      const e = m.prey && state.monsters.find(x => x.id === m.id), a = e && actor(m.prey); if (!a) continue;
      Object.assign(a, { hidden: true, swallowedBy: e }); e.mf = { prey: { type: String(a.sprite || '').replace(/_[A-Z]$/, ''), storyPrey: true, still: !!e.fried } };
    }
    // 演出途中才用到的圖（虱目魚小子張嘴、笑、嘴裡的腳）先下載：開場的「載入中」會等它們好，演到一半才不會變成一團色塊
    if (state.monsters.some(isMilkfish) && typeof MILKFISH_ART !== 'undefined')
      for (const f of ['attack', 'smile-01', 'smile-02', ...[1, 2, 3].flatMap(i => ['legs-sentry-0' + i, 'legs-guide-0' + i])]) monsterImage(MILKFISH_ART + f + '.png');
    positionCamera();
  }
  function start() {
    prepare(); hideOverlay(); ui.hidden = false;
    state.playing = true; G.phase = 'story';
    const chained = !!chainHead && forcedId !== chainHead;   // 上一段演完接過來的（不是這一串的第一段）
    state.waitingForSound = !chained && !!state.cfg.opening && navigator.userActivation?.hasBeenActive === false;
    el('storyAudioStart').hidden = !state.waitingForSound;
    if (carryBgm) { bgm = carryBgm; carryBgm = null; }   // 上一段的音樂接著播
    else if (!state.waitingForSound) startBgm();
    // G.running 保持 false：成就、自動存檔與戰鬥的外掛不會把演員視作真正隊伍。
    // &storyFrom=N：前面幾頁的走位、轉向一次做完，直接從第 N 頁開始（劇情編輯器調整用；只套用在一開始那段）
    const from = chained ? 0 : Math.min(state.cfg.beats.length, Math.max(1, Number(params.get('storyFrom')) || 1)) - 1;
    if (from) { fastForward(0, from); state.time = state.openingBlack + state.openingFade; }
    setBeat(from);
  }
  const actor = id => state.actors.find(a => a.id === id);
  // ---- 走過去坐下（每頁 sit）----
  // from：從椅子的哪一邊走過來（格，照椅子的方向）——背對鏡頭的椅子從下面走上去坐、面向鏡頭的從上面……
  const MIASMA_FADE = 2.5;   // 黑霧濃淡（miasmaLevel）從 1 變到 0 要幾秒
  const SIT = { back: .7, from: { back: [0, .7], front: [0, -.7], left: [.7, 0], right: [-.7, 0] },
    // side：每頁 sitFrom 指定從椅子哪一邊走過去（格）：below＝椅子下面、above＝上面、left＝左邊、right＝右邊
    side: { below: [0, 1], above: [0, -.7], left: [-.7, 0], right: [.7, 0] } };
  function seatAt(v) {   // v：[欄, 列]（椅子素材擺的格子）或 "欄,列"
    const key = Array.isArray(v) ? v.join(',') : String(v || '');
    if (!key || typeof mapSeats !== 'function') return null;
    return mapSeats().find(s => s.key && s.key.endsWith('@' + key)) || null;
  }
  function sitDown(a) {   // 走到椅子上了：坐下，面向照椅子
    const seat = a.sitOnArrive; a.sitOnArrive = null; if (!seat) return;
    a.sitting = seat; a.x = seat.x + (Number(a.seatDx) || 0); a.y = seat.y + (Number(a.seatDy) || 0); a.dir = seat.dir || a.dir; a.moving = false;
  }
  // ---- 快轉：第 from～to-1 頁的走位、轉向、黑幕、換音樂一次做完（不播音效、不出特效），鏡頭直接到位 ----
  // &storyFrom=N 從中間開始、按「跳過劇情」跳到選項頁都用這個
  function fastForward(from, to) {
    const settle = () => {
      for (const a of state.actors) if (a.target && a.role !== 'medic') {
        [a.x, a.y] = a.path?.length ? a.path[a.path.length - 1] : a.target;
        a.target = null; a.path = []; a.walkHold = 0; a.dir = arriveFace(a) || a.dir;
        if (a.sitOnArrive) sitDown(a);   // 快轉經過「走過去坐下」：直接坐好
      }
      for (const a of state.actors) {
        if (a.exiting) a.hidden = true; a.exiting = a.fading = false; a.alpha = 1; a.swA = a.swV = 0;
        if (a.leak) { a.leak.t += 3; a.leak.pile = Math.max(a.leak.pile, 60); a.leak.grains = []; if (a.leak.pileX == null) a.leak.pileX = bagPoint(a, bagGeom(a), a.bag.spout)[0] + 3; }   // 快轉經過漏沙：沙堆直接堆好
      }
      for (const a of state.actors) if (a.trail) { const L = actor(a.trail); if (L) { [a.x, a.y] = trailSpot(a, L); a.hidden = false; a.alpha = 1; if (L.hidden) stopTrail(a); } }   // 跟在後面的人：直接站到對方身後（對方已經離場就停在那裡）
      if (state.lift) { state.lift.t = 0; tickLift(0); }
      for (const e of state.monsters) if (e.goal) { [e.x, e.y] = e.goal; e.goal = null; }
      if (state.door) { if (state.door.auto) state.door.target = !state.door.locked && someoneAtDoor(state.door) ? 1 : 0; state.door.open = state.door.target; }
      if (state.screen) state.screen.t = state.screen.dur;
      if (state.meter) { state.meter.t = state.meter.dur; drawMeter(); }   // 快轉經過數值條：數字直接到位
    };
    state.skipping = true; settle();
    for (let i = from; i < to; i++) { setBeat(i); settle(); }
    state.skipping = false;
    if ('skipBgm' in state && !state.waitingForSound) { if (state.skipBgm) startBgm(state.skipBgm); else stopBgm(0); delete state.skipBgm; }   // 快轉經過換音樂的頁
    const p = state.cfg.cameras?.[state.cameraKey], ft = state.follow && cameraTarget();
    state.camera = ft ? [ft[0], ft[1]] : p ? [p[0], p[1]] : state.camera; state.zoom = VIEW_SCALE = camZoom(p, state.baseZoom);
  }
  // 按「跳過劇情」時，後面還有沒選的選項：直接快轉到選項那頁讓玩家選（選完再跳過就真的結束）
  function skipToChoice() {
    if (!state?.playing || state.ending || state.outcome) return false;
    const to = state.cfg.beats.findIndex((b, i) => i >= state.index && b.choices?.length);
    if (to < 0) return false;
    state.freeze = null; state.zap = null; state.flash = null; showCard(null);
    if (to > state.index) { fastForward(state.index + 1, to); setBeat(to); state.nextAt = state.time; state.beatWait = state.beatTime; }
    state.chars = Array.from(state.cfg.beats[to].text).length; renderText();   // 台詞直接整句出來，選項跟著出現
    if (!state.shown) { state.shown = true; showBox(true); }
    return true;
  }
  // 走到後要面向哪：有 faceTarget（看向地點／某個人）就用現在的位置重算，不然用 arriveDir
  function arriveFace(a) {
    const point = a.faceTarget && state.cfg.points?.[a.faceTarget], other = a.faceTarget && !point && actor(a.faceTarget);
    return point ? faceToward(a, point) : other ? faceToward(a, [other.x / CELL, other.y / CELL]) : a.arriveDir;
  }
  function faceToward(a, p) {   // p：[欄, 列]
    const dx = p[0] * CELL - a.x, dy = p[1] * CELL - a.y;
    return Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'back' : 'front';
  }
  function setBeat(index) {
    state.index = index; state.beatTime = 0; state.chars = 0; state.held = null; state.holding = false; state.autoT = 0;
    const beat = state.cfg.beats[index];
    // 從自動翻頁換成要手動點的第一頁：按鈕發光提示（字打完才亮，點了就換頁、不再亮）
    state.glowNext = index > 0 && autoSecs(state.cfg.beats[index - 1]) != null && autoSecs(beat) == null && !beat.play;
    state.shown = false; showBox(false);
    el('dialogueProgress').textContent = (index + 1) + ' / ' + state.cfg.beats.length;
    el('dialogueText').textContent = '';
    // textSize：這頁台詞的字體大小（像素）；沒填＝預設（一般 17、大喊 23，css/story-scene.css）
    el('dialogueText').style.fontSize = Number(beat.textSize) > 0 ? Number(beat.textSize) + 'px' : '';
    state.beatWait = index === 0 ? Math.max(beat.wait || 0, state.openingBlack + state.openingFade) : (beat.wait || 0);
    state.nextAt = state.time + state.beatWait;
    if (beat.camera) {
      state.cameraKey = beat.camera; state.follow = null;   // 換鏡頭：不再跟著人
      // 畫面已經全黑時換鏡頭：直接切過去（不然亮回來時還看得到鏡頭慢慢滑到別的房間）
      const p = state.cfg.cameras?.[beat.camera];
      if (p && ((state.screen && screenDark() >= .99) || state.captionOn)) { state.camera = [p[0], p[1]]; state.zoom = VIEW_SCALE = camZoom(p, state.baseZoom); }   // 過場字卡蓋著（全黑）時也一樣
    }
    // 漂流（每頁 drift: true／false／0～1）：黑幕上面浮現灰色漩渦，慢慢轉、扭曲、偶爾晃一下出現錯影（js/story-drift.js）
    if ('drift' in beat && typeof StoryDrift !== 'undefined') StoryDrift.set(beat.drift);
    if ('warp' in beat && typeof StoryWarp !== 'undefined') StoryWarp.set(beat.warp);   // 畫面扭曲（每頁 warp: true／false／0～1）
    if (beat.screen === 'black' || beat.screen === 'clear') {   // 黑幕：從現在的亮度慢慢變過去
      const from = state.screen ? screenDark() : 0;
      // screenFree：變暗途中也可以翻頁（一邊說話一邊慢慢變黑）
      state.screen = { from, to: beat.screen === 'black' ? 1 : 0, t: 0, dur: Math.max(.1, Number(beat.screenFade) || 2), free: !!beat.screenFree };
    }
    if (state.door && (beat.door === 'open' || beat.door === 'close')) state.door.target = beat.door === 'open' ? 1 : 0;
    // 自動門上鎖／解鎖：lock＝關上而且有人經過也不開（例如裡面的人站在門前敲玻璃），unlock＝恢復有人經過就自動開（刷卡認證後）
    if (state.door && beat.door === 'lock') { state.door.locked = true; state.door.target = 0; }
    if (state.door && beat.door === 'unlock') state.door.locked = false;
    if (beat.elevator === 'open' || beat.elevator === 'close') storyElevator(beat.elevator);
    // sfx：翻到這頁時播一個音效（js/sfx.js 的名字，例如 storyDoor 自動門）；sfxVolume＝音量倍率；快轉（storyFrom）時不播
    // bgm：這頁換音樂（先把現在的收掉，bgmDelay 秒後播新的；空白＝只停掉）
    if ('bgm' in beat) {
      // bgmVol：新的音樂音量 0～1（空白＝劇情設定的音量）；之後每頁都沿用，直到再換歌或「音樂音量」
      state.bgmVol = beat.bgm && beat.bgmVol !== '' && beat.bgmVol != null && Number.isFinite(Number(beat.bgmVol)) ? Number(beat.bgmVol) : null;
      if (state.skipping) state.skipBgm = beat.bgm || '';
      // bgmFadeOut：現在的音樂花幾秒淡出（空白＝0.4）；bgmFadeIn：新的音樂花幾秒淡入（空白＝1.5）
      else { stopBgm(secOr(beat.bgmFadeOut, .4)); state.nextBgm = beat.bgm ? { src: beat.bgm, at: state.time + (Number(beat.bgmDelay) || 0), fadeIn: secOr(beat.bgmFadeIn, 1.5) } : null; }
    }
    if (typeof StoryAmbient !== 'undefined') StoryAmbient.beat(beat);   // 循環音效（loops）、冒蒸氣（steam）、換物件圖（stampSwap），js/story-ambient.js
    if (beat.sfx && typeof SFX !== 'undefined' && !state.skipping) SFX.play(beat.sfx, Number(beat.sfxVolume) > 0 ? Number(beat.sfxVolume) : 1, beat.sfx + ':story-beat');
    // 無線電：換一個人接起無線電時「嗶—沙沙」一聲（同一個人連著講好幾頁只響第一頁；音效名稱 radio，音效編輯器可以換）
    const prevBeat = state.cfg.beats[index - 1];
    if (beat.radio && !(prevBeat?.radio && prevBeat.speaker === beat.speaker) && typeof SFX !== 'undefined' && !state.skipping) SFX.play('radio', .8, 'radio:story-beat');
    // 綁繩子（每頁 tie: { 角色id: true 綁起來／false 鬆綁 }）
    // 綁起來／鬆綁：填 "strap"＝束縛帶、"rope"＝繩子；填 true＝沿用這個角色原本設定的綁法（沒設定就是繩子）
    for (const [id, v] of Object.entries(beat.tie || {})) { const a = actor(id); if (a) a.tied = !v ? false : v === 'strap' || v === 'rope' ? v : (a.tieKind || true); }
    const show = a => { if (a.hidden) { a.hidden = false; a.alpha = 0; } a.fading = false; };   // 先隱藏的人：淡入出現
    for (const id of Object.keys(beat.hide || {})) { const a = actor(id); if (a) { a.hidden = true; a.target = null; a.path = []; a.exiting = a.fading = false; } }
    // 出現（每頁 show: { 角色id: true }）：先隱藏的人在原地淡入出現；坐著的照樣坐著（走位／瞬移會讓人站起來，這個不會）
    for (const [id, v] of Object.entries(beat.show || {})) { const a = actor(id); if (v && a) show(a); }
    // 鏡頭晃一下（每頁 shake: 晃多大，像素）：關門「砰」的那一下用；快轉時不晃
    if (Number(beat.shake) > 0 && !state.skipping) state.shake = Math.max(state.shake, Number(beat.shake));
    if (Number(beat.shake) > 0 && !state.skipping && typeof StoryWarp !== 'undefined') StoryWarp.jolt(Number(beat.shake));
    if (beat.redFlash && !state.skipping && typeof StoryWarp !== 'undefined') StoryWarp.redFlash();   // 打中的瞬間：閃紅暈＋畫面錯位（js/story-warp.js）
    if (beat.bloodSplat && !state.skipping && typeof StoryWarp !== 'undefined') for (let n = Number(beat.bloodSplat) || 1; n > 0; n--) StoryWarp.bloodSplat();   // 畫面上濺一攤血，停一下再淡掉（填數字＝幾攤）   // 畫面扭曲中（含全黑時）：紋路也跟著猛晃一下
    for (const [id, p] of Object.entries(beat.place || {})) {   // 瞬間移到某處（黑幕轉場時用）
      const a = actor(id); if (!a) continue;
      a.hidden = false; a.alpha = 1; a.fading = a.exiting = false; a.target = null; a.path = []; a.x = p[0] * CELL; a.y = p[1] * CELL; a.sitting = null; a.moving = false; a.pace = null;   // 瞬移後站好：原本在走路（例如來回走）的話要停下腳步，不然會原地一直踏步
    }
    for (const [id, v] of Object.entries(beat.speed || {})) { const a = actor(id); if (a && Number(v) > 0) { a.speed = Number(v); if (a.trail) a.trailSpeed = Number(v); } }   // 正在跟著別人的人：這就是他之後的速度（對方加速、他照這個速度走，就會被甩開）
    for (const [id, v] of Object.entries(beat.tremble || {})) { const a = actor(id); if (a) a.tremble = !!v; }
    for (const [id, v] of Object.entries(beat.look || {})) { const a = actor(id); if (a && a.sprite && !a.image) { a.look = v || ''; a.set = v ? lookSprites(a.sprite, v) : sprites(a.sprite); } }   // 換外觀（例如雷德被揍了才變成滿臉是血 'blood'；空白＝換回一般），頭像也跟著換
    // 來回走（pace: { 角色id: [[欄, 列], [欄, 列]] }，空白＝停下來）：在兩點之間走來走去、到了停一下又折回（焦急等人的樣子），直到別的走位或停下來
    for (const [id, v] of Object.entries(beat.pace || {})) { const a = actor(id); if (!a) continue; if (a.trail) stopTrail(a);
      if (Array.isArray(v) && v.length === 2) { show(a); a.pace = { pts: v, i: 0, wait: 0 }; } else { a.pace = null; } }
    // 敲玻璃（knock: { 角色id: 敲幾下 }）：往前輕輕碰幾下，每下播一次「敲玻璃門」
    // 黑霧濃淡（每頁 miasmaLevel: { 角色id: 0～1 }）：1＝照常、0＝完全散掉；花 MIASMA_FADE 秒慢慢變過去；低於一半就不再留新的腐蝕
    for (const [id, v] of Object.entries(beat.miasmaLevel || {})) { const a = actor(id); if (!a) continue; const n = Math.max(0, Math.min(1, Number(v))); a.miasmaGoal = Number.isFinite(n) ? n : 1; if (state.skipping) a.miasmaK = a.miasmaGoal; }
    // 腐蝕消失（corrodeFade: { 角色id: 等幾秒 }）：corrode: 'spot' 那一小塊腐蝕等幾秒後慢慢淡掉（js/story-fx.js 的 fadeSpot）
    for (const [id, v] of Object.entries(beat.corrodeFade || {})) { const a = actor(id); if (a && typeof StoryFx !== 'undefined') StoryFx.fadeSpot(a, state.skipping ? -1 : Math.max(0, Number(v) || 0)); }
    for (const [id, v] of Object.entries(beat.knock || {})) { const a = actor(id); if (a && Number(v) > 0 && !state.skipping) { a.knock = { left: Math.round(Number(v)), t: KNOCK.lead }; a.pace = null; } }
    for (const [id, v] of Object.entries(beat.punch || {})) { const a = actor(id); if (a) { a.punch = !!v; a.pk = null; } }
    // 沙包破掉漏沙（每頁 leak: { 沙包id: true／false }）：換成破掉的圖、整個大晃一下、破口一直漏沙、地上堆出一小堆；false＝恢復原狀
    for (const [id, v] of Object.entries(beat.leak || {})) {
      const a = actor(id); if (!a?.bag) continue;
      a.set = imageSet(v ? a.bag.torn : a.image); a.leak = v ? { t: 0, pile: 0, grains: [] } : null;
      if (v && !state.skipping) a.swV = (a.swV || 0) + SWAY.burst;
    }
    for (const [id, v] of Object.entries(beat.carry || {})) { const a = actor(id); if (a) a.carry = v || null; }
    // 拉炮（pop: { 角色id: true }）：手上有拉炮（角色欄位 popper）的人拉下去；吹笛（blow: { 角色id: true }）：吹一下，吹笛伸直、嗶一聲
    // 同一頁好幾個人一起：音量照人數開根號分（不會疊到爆音，又聽得出是一群人）
    const crowd = key => 1 / Math.sqrt(Math.max(1, Object.values(beat[key] || {}).filter(Boolean).length));
    for (const [id, v] of Object.entries(beat.pop || {})) { const a = actor(id); if (v && a && !a.popped) { a.popper = true; popNow(a, crowd('pop')); } }
    for (const [id, v] of Object.entries(beat.blow || {})) {
      const a = actor(id); if (!v || !a) continue;
      a.horn = true; if (state.skipping) continue;
      a.blowT = PARTY.horn.blowTime; playSfx('storyPartyHorn', rnd(.8, 1) * crowd('blow'), a.x, a.y, a.id);
    }
    // confetti：true＝天上開始飄彩帶、false＝停（已經在飄的會飄完）；banner：畫面正中間壓一行大字（空白＝收掉，換行＝好幾行，最後一行最大）
    if ('confetti' in beat) state.party.rain = !!beat.confetti;
    // bannerDelay：翻到這頁幾秒後才壓出來（例如先等黑幕變黑）；大字蓋在黑幕和結束畫面上面，一直留到劇情結束
    state.bannerAt = null;
    if ('banner' in beat) {
      const wait = Number(beat.bannerDelay) || 0;
      if (state.skipping || !beat.banner || wait <= 0) showBanner(state.skipping ? '' : beat.banner, beat.bannerStyle);
      else state.bannerAt = { text: beat.banner, at: state.time + wait, style: beat.bannerStyle };
    }
    for (const [id, v] of Object.entries(beat.emote || {})) { const a = actor(id); if (a) { if ((v || null) !== a.emote) a.emoteT = 0; a.emote = v || null; } }   // 頭上的情緒符號：anger 生氣、sweat 慌張冒汗、空白＝收掉
    for (const [id, v] of Object.entries(beat.bubble || {})) { const a = actor(id); if (a) { if ((v || '') !== (a.bubble || '')) a.bubbleT = 0; a.bubble = v || ''; } }   // 頭上的泡泡框（心裡話）：一直留到清空
    for (const [id, v] of Object.entries(beat.tug || {})) { const a = actor(id); if (a) { a.tug = v || ''; a.tugT = 0; } }   // 扯呆毛：tug: { 被扯的人: 扯的人 }，空白＝放手
    showCaption(state.skipping ? null : beat.caption);   // 過場字卡：只在這頁，翻頁就淡出
    if ('meter' in beat) setMeter(beat.meter);
    if ('records' in beat) setRecords(beat.records);
    if ('filter' in beat) setFilter(beat.filter);
    setSpell(state.skipping ? '' : beat.spell);   // 黑幕上的咒語：只在有 spell 的頁
    if ('circle' in beat) setCircle(beat.circle);   // 黑幕上的魔法陣：一直留著，直到某一頁清空
    if ('picture' in beat) setPicture(beat.picture);   // 畫面中間放大顯示一張圖（例如注音符號表）：一直留著，直到某一頁清空
    if ('paper' in beat) setPaper(beat.paper, beat.paperInstant);   // 畫面中間一張紙，一個字一個字寫出來（例如「阿瓦倫」）：一直留著，直到某一頁清空
    const rise = a => { if (a.sitting && !a.sitting.bed) a.sitting = null; a.sitOnArrive = null; };   // 坐在椅子上的人：站起來再走（躺床的不會自己下床）
    for (const id of [...Object.keys(beat.move || {}), ...Object.keys(beat.exit || {}), ...Object.keys(beat.place || {})]) { const a = actor(id); if (a?.trail && !(beat.trail && id in beat.trail)) stopTrail(a); }   // 自己走位／離場／瞬移：不再跟著別人
    // 晚幾秒才走（每頁 moveDelay: { 角色id: 幾秒 }）：這頁的走位／離場先在原地等這麼多秒才起步（例如一個人先跑、另一個慢一拍才追）
    const walkHold = id => state.skipping ? 0 : Math.max(0, Number(beat.moveDelay?.[id]) || 0);
    // 倒退走（每頁 backstep: { 角色id: true }）：這頁的走位維持原本面向的方向往後退（例如有人走進來、面對著他一步步後退），也會停下敲玻璃
    for (const [id, p] of Object.entries(beat.move || {})) { const a = actor(id); if (!a) continue; a.pace = null; show(a); rise(a); a.exiting = false; a.walkHold = walkHold(id); a.backstep = !!beat.backstep?.[id]; if (a.backstep) a.knock = null; walkTo(a, p, beat.via?.[id], beat.straight?.[id]); }
    // exitSfx（離場音效）：這頁離場的人真的走到、開始淡出的那一刻才播（例如關門聲）——人還在路上就翻頁也不會先響
    for (const [id, p] of Object.entries(beat.exit || {})) { const a = actor(id); if (!a) continue; show(a); rise(a); a.exiting = true; a.walkHold = walkHold(id); a.exitSfx = beat.exitSfx || ''; walkTo(a, p, beat.via?.[id], beat.straight?.[id]); }   // 走到那裡後淡出消失（走進門裡）
    for (const [id, who] of Object.entries(beat.trail || {})) {   // 跟在後面：先隱藏的人會淡入出現；空白＝不跟了，停在原地
      const a = actor(id); if (!a) continue;
      if (a.trail) stopTrail(a);
      if (who && actor(who)) { show(a); rise(a); a.exiting = false; a.target = null; a.path = []; a.trail = who; }
    }
    // 走過去坐下（每頁 sit: { 角色id: [椅子的欄, 列] }，空白＝站起來）：先走到椅子旁邊（照椅子的方向），再像遊戲裡坐椅子一樣「咻」一下直接坐上去
    for (const [id, v] of Object.entries(beat.sit || {})) {
      const a = actor(id); if (!a) continue;
      if (a.trail) stopTrail(a);
      a.pace = null; a.exiting = false; rise(a);
      if (!v || (Array.isArray(v) && !v.length)) continue;   // 空白：站起來就好
      const seat = seatAt(v); if (!seat) continue;
      show(a); a.walkHold = walkHold(id);
      // sitFrom 'warp'＝瞬移坐下：不繞到椅子旁邊；這頁有走位就照走位走到終點，到了「咻」一下坐上去；沒有走位就直接坐上去（例如黑幕剛亮起時已經坐好）
      if (beat.sitFrom?.[id] === 'warp') { a.sitOnArrive = seat; if (!a.target) sitDown(a); continue; }
      // sitFrom: { 角色id: 'below'｜'above'｜'left'｜'right' }：指定從椅子哪一邊走過去；沒寫＝照椅子的方向（坐的時候背對的那一邊）
      const [ox, oy] = SIT.side[beat.sitFrom?.[id]] || SIT.from[seat.dir] || [0, SIT.back], sx = seat.x / CELL, sy = seat.y / CELL;
      walkTo(a, [sx + ox, sy + oy], beat.via?.[id]);   // 走到椅子旁邊就好；到了由 sitDown 直接移到座位上（跟遊戲 js/sit.js 的 toggleSit 一樣）
      a.sitOnArrive = seat;
      if (!a.target) sitDown(a);   // 本來就站在椅子旁邊：馬上坐下
    }
    if ('follow' in beat) {
      state.follow = beat.follow || null;
      if (state.follow && state.captionOn) { const t = cameraTarget(); state.camera = [t[0], t[1]]; }   // 過場字卡蓋著（全黑）：直接切過去
    }
    for (const [id, d] of Object.entries(beat.face || {})) {   // 方向，或看向某個地點／某個人
      const a = actor(id); if (!a) continue;
      const point = state.cfg.points?.[d], other = !point && actor(d);
      a.faceTarget = point || other ? d : null;   // 看向地點／某個人：走到之後才依當下的位置算方向（還在路上就翻頁也不會轉錯邊）
      a.arriveDir = point || other ? arriveFace(a) : d; if (!a.target) a.dir = a.arriveDir;
    }
    // 眼睛（每頁 eyes: { 角色id: open／closed／half }）：half＝半閉（眨眼到一半那張圖 closeeyes02，例如剛醒來、沒什麼精神）
    for (const [id, e] of Object.entries(beat.eyes || {})) { const a = actor(id); if (a) { a.eyesClosed = e === 'closed'; a.eyesHalf = e === 'half'; } }
    for (const [id, v] of Object.entries(beat.flash || {})) { const a = actor(id); if (a) a.flash = !!v; }   // 手電筒：開／關（朝面向照出扇形光，js/story-walk.js）
    for (const [id, v] of Object.entries(beat.gun || {})) { const a = actor(id); if (a) a.gunT = v ? 1 : 0; }   // 拿槍預備／放下
    for (const [id, v] of Object.entries(beat.shield || {})) { const a = actor(id); if (a) a.shield = !!v; }   // 舉盾／放下
    for (const [id, v] of Object.entries(beat.fist || {})) { const a = actor(id); if (a) a.fist = v === 'hit' ? 'hit' : !!v; }   // 舉拳：停在出拳圖，不會一直打
    if ('blood' in beat) state.blood = makeFloorBlood(beat.blood);   // 地上的血滴（每頁 blood：[[欄, 列, 大小], …]；false＝擦掉）
    for (const [id, v] of Object.entries(beat.down || {})) { const a = actor(id); if (a) { a.down = !!v; if (!v) a.charred = false; } }   // 倒在地上（倒地圖）／爬起來
    for (const [id, v] of Object.entries(beat.charge || {})) { const a = actor(id); if (a) { a.charging = !!v; a.chargeFx = 0; } }
    for (const [id, v] of Object.entries(beat.fight || {})) { const a = actor(id); if (a) { a.fight = !!v; a.fightRam = !!v && !state.skipping; a.fightT = 0; } }   // 開始打：第一下是衝撞
    for (const [id, who] of Object.entries(beat.monsterWander || {})) { const e = monster(id); if (e) e.wander = who ? { who, wait: rnd(0, .5) } : null; }
    for (const [id, p] of Object.entries(beat.monsterMove || {})) { const e = monster(id); if (e) { e.goal = [p[0] * CELL, p[1] * CELL]; e.wander = null; } }
    for (const [id, v] of Object.entries(beat.monsterPose || {})) { const e = monster(id); if (e) { e.pose = v || ''; if (v) e.wander = null; } }
    for (const [id, who] of Object.entries(beat.swallow || {})) {
      const e = monster(id), a = actor(who); if (!e || !a || a.hidden) continue;
      e.goal = null; e.pose = ''; e.wander = null;
      if (state.skipping) gulpNow(e, a); else e.gulp = { who: a, t: 0, from: [e.x, e.y] };
    }
    state.choosing = false; if (el('storyChoices')) el('storyChoices').hidden = true;
    for (const [id, v] of Object.entries(beat.spit || {})) { const e = monster(id); if (v && e?.mf?.prey) { if (state.skipping) spitOut(e); else e.spitT = SPIT_TIME; } }   // 吐出來：先抖一下
    if (beat.thunder) thunder(beat);
    showCard(state.skipping ? null : beat.card);
    for (const [id, v] of Object.entries(beat.preyKick || {})) { const e = monster(id) || state.monsters.find(m => m.id === id); if (v && e && e.mf?.prey && !state.skipping) kickPrey(e); }
    if ('heal' in beat) state.heal = beat.heal;
    if ('hush' in beat) state.hush = beat.hush;
    // 音樂音量（每頁 bgmLevel: { vol: 0～1, secs: 幾秒變過去 }）：不換歌，只把現在的音樂調大／調小，之後一直保持
    if (beat.bgmLevel && Number.isFinite(Number(beat.bgmLevel.vol))) {
      state.bgmVol = Number(beat.bgmLevel.vol);
      if (bgm) bgmFade(bgm, bgmTarget(), state.skipping ? .01 : Math.max(.01, secOr(beat.bgmLevel.secs, 1)));
    }
    setSpeaker(beat);   // 眼睛狀態套用後，頭像才跟著切換睜眼／閉眼受傷圖。
    state.walkTalk = null; state.walkQueue = null;
    if (beat.play && typeof StoryWalk !== 'undefined') {   // 自由行動：玩家操控 play.who 走動，走進出口才翻下一頁（js/story-walk.js）
      const a = actor(beat.play.who);
      if (a) StoryWalk.start(beat.play, a, { skipping: !!state.skipping, talk: walkTalk, spawn: spawnRoamers, onScreen: (x, y) => x > cam.x && x < cam.x + viewW() && y > cam.y && y < cam.y + viewH(), snapCam: (x, y) => { state.camera = [x / CELL, y / CELL - FOLLOW_UP]; },
        puff: (x, y) => { if (typeof StoryFx !== 'undefined') StoryFx.burst(x, y, 1.4); }, focusStart: p => { if (typeof StoryFx !== 'undefined') StoryFx.wake(p[0], p[1]); } });
      if (a && !state.skipping) state.walkHint = { walked: 0 };   // 畫面下方提示「可以自由走動了」：走一小段路後自己淡掉
    }
  }
  // ---- 自由行動時角色自言自語（借用對話框；按 Space／點一下關掉）----
  // text：一句，或好幾句的陣列（按 Space 一句一句看）；「名字：台詞」＝別人說的（例如「？？？：……艾德林……」），沒寫名字＝被操控的角色
  function walkTalk(text) {
    if (!text || !state) return;
    const list = (Array.isArray(text) ? text : [text]).filter(Boolean);
    if (!list.length) return;
    state.walkQueue = list.slice(1); showWalkLine(list[0]);
  }
  function showWalkLine(line) {
    const a = StoryWalk.actor(), m = String(line).match(/^([^：:]{1,8})[：:]\s*(.+)$/s);
    const who = m ? m[1].trim() : a?.name || '', text = m ? m[2] : String(line);
    state.walkTalk = text;
    setSpeaker({ speaker: who });
    el('dialogueText').textContent = text; el('dialogueText').classList.remove('typing');
    setDialogueNextLabel('下一句'); showBox(true);
  }
  function closeWalkTalk(silent) {
    if (silent !== true && typeof sfx === 'function') sfx('blip');   // 翻下一句的音效（跟一般對話翻頁一樣）
    if (state.walkQueue?.length) { showWalkLine(state.walkQueue.shift()); return; }   // 還有下一句：接著說
    state.walkTalk = null; showBox(false);
  }
  // ---- 自由行動時出現的遊蕩怪物（play.roamers）：不會攻擊，看不見被操控的角色（js/story-walk.js 決定什麼時候生） ----
  //   { type, count }：count 隻散在整張地圖（角色走得到的地方）各自閒晃
  //   { type, at, to }：一隻在 at、to 兩點之間來回走
  //   ROAM：far＝生的時候離角色至少幾格；hop＝每次閒晃走幾格（最少、最多）；rest＝走到後停幾秒
  const ROAM = { far: 8, hop: [2.5, 7], rest: [.4, 2.2] };
  function roamCells(a, fogs) {   // 角色走得到的格子（從角色站的地方往外找，關著的門算牆）；濃霧裡的不算
    const inFog = (c, r) => fogs.some(f => c + .5 >= f[0] && c + .5 <= f[0] + f[2] && r + .5 >= f[1] && r + .5 <= f[1] + f[3]);
    const [c0, r0] = cellAt(a.x, a.y), seen = new Set([c0 + ',' + r0]), out = [], q = [[c0, r0]];
    while (q.length) {
      const [c, r] = q.shift();
      if (!inFog(c, r)) out.push([c, r]);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c + dc) + ',' + (r + dr); if (!seen.has(k) && open(c + dc, r + dr)) { seen.add(k); q.push([c + dc, r + dr]); } }
    }
    return out;
  }
  const lineOpen = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 1; i <= n; i++) if (!open(...cellAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))) return false; return true; };
  function spawnRoamers(list) {
    const a = StoryWalk.actor(), step = state.cfg.beats[state.index]?.play || {};
    const fogs = ['fogL', 'fogR', 'fogU', 'fogD'].map(k => step[k]).filter(f => Array.isArray(f) && f.length === 4);
    const cells = a && list.some(m => m.count > 0) ? roamCells(a, fogs) : [];
    const farCells = a ? cells.filter(([c, r]) => Math.hypot((c + .5) * CELL - a.x, (r + .5) * CELL - a.y) > ROAM.far * CELL) : [];
    const out = [];
    const add = (type, at, extra) => {
      let e; try { e = makeMonster({ id: 'roamer' + out.length, type, at, face: Math.random() < .5 ? 'right' : 'left' }); } catch (_) { return; }
      Object.assign(e, { calm: true, storySpeed: StoryWalk.PLAY.roamSpeed }, extra);
      state.monsters.push(e); out.push(e);
      motes(e.x, e.y - 10, [120, 90, 160], 18);   // 冒出來的地方飄一點紫色的光點
    };
    for (const m of list) {
      const type = m.type || 'slime';
      if (Array.isArray(m.at)) { const to = Array.isArray(m.to) ? m.to : m.at; add(type, m.at, { roam: { pts: [m.at, to].map(p => [p[0] * CELL, p[1] * CELL]), i: 1, wait: rnd(0, .8) } }); continue; }
      for (let n = 0; n < (Number(m.count) || 0) && farCells.length; n++) {
        const [c, r] = farCells.splice(Math.floor(Math.random() * farCells.length), 1)[0];
        add(type, [c + .5, r + .5], { roamFree: { cells, wait: rnd(0, 1.5) } });
      }
    }
    return out;
  }
  function roamPick(e) {   // 閒晃：挑附近一個走得到、直線過得去的格子
    const R = e.roamFree;
    for (let i = 0; i < 14; i++) {
      const [c, r] = R.cells[Math.floor(Math.random() * R.cells.length)];
      const x = (c + .5) * CELL, y = (r + .5) * CELL, d = Math.hypot(x - e.x, y - e.y) / CELL;
      if (d < ROAM.hop[0] || d > ROAM.hop[1] || !lineOpen(e.x, e.y, x, y)) continue;
      return [x, y];
    }
    return null;
  }
  // ---- 「可以自由走動了」的提示：自由行動一開始出現在畫面下方，角色走了 WALK_HINT_SECS 秒後淡掉；自言自語時先藏起來 ----
  const WALK_HINT_SECS = 2.5;
  function updateWalkHint(dt) {
    const box = el('storyWalkHint'); if (!box) return;
    const h = state.walkHint, walking = typeof StoryWalk !== 'undefined' && StoryWalk.active();
    if (h && walking && !state.walkTalk && StoryWalk.actor()?.moving) h.walked += dt;
    const show = !!h && walking && !state.walkTalk && h.walked < WALK_HINT_SECS;
    if (show) box.hidden = false;
    box.classList.toggle('on', show);
    if (h && !walking) state.walkHint = null;
  }
  function walkDone() {   // 走進出口了：鏡頭繼續對著他，翻到下一頁
    const a = StoryWalk.actor() || actor(state.cfg.beats[state.index]?.play?.who);
    state.walkQueue = null; if (state.walkTalk) closeWalkTalk(true);
    if (a) state.follow = a.id;
    if (state.index + 1 < state.cfg.beats.length) setBeat(state.index + 1); else finish(false);
  }
  // ---- 自動翻頁（每頁 auto: 幾秒）----
  // 台詞整句出來（要等人走到的也等到了）之後，再停這麼多秒就自己翻到下一頁；這一頁玩家怎麼點、怎麼按都不會翻頁
  // 用在「邊走邊講話」的段落：每頁的時間固定，人走到哪、講到哪才對得上。有選項的頁不會自動翻
  const autoSecs = beat => beat && beat.auto !== '' && beat.auto != null && Number(beat.auto) >= 0 && !beat.choices?.length ? Number(beat.auto) : null;
  function next(byAuto) {
    if (state?.walkTalk) { closeWalkTalk(); return; }   // 自言自語：點一下關掉
    if (state?.cfg.beats[state.index]?.play && typeof StoryWalk !== 'undefined' && StoryWalk.active()) return;   // 自由行動中：要走進出口才翻頁
    if (!state?.playing || state.ending || state.time < state.nextAt || screenBusy()) return;   // 黑幕還在變：等它變完才能翻頁
    const beat = state.cfg.beats[state.index], length = Array.from(beat.text).length;
    if (autoSecs(beat) != null && byAuto !== true) return;   // 自動翻頁的頁：玩家點了也不翻、也不會把字一次跳出來
    if (state.chars >= length && holdBusy()) return;   // 等人走到定點（holdAt）：字都出來了也先不能翻頁
    state.nextAt = state.time + .18;
    if (typeof sfx === 'function' && byAuto !== true) sfx('blip');
    if (state.chars < length) { state.chars = length; renderText(); return; }
    if (state.choosing) return;   // 有選項：要選了才能往下
    if (beat.stop) { finish(false); return; }   // stop：這頁之後就結束（分支的最後一頁，後面接的是另一條分支）
    if (state.index + 1 < state.cfg.beats.length) setBeat(state.index + 1);
    else finish(false);   // 畫面淡黑時音樂慢慢收掉
  }
  // ---- 選項（每頁 choices: [{ text, goto: 跳到哪個 label 的頁, outcome: 結果 }]）：台詞打完字後出現按鈕，選了才往下 ----
  // outcome 會在劇情結束時交給呼叫的程式（例如 js/story-triggers.js 依結果換隊伍、回應變中心）
  function showChoices() {
    const beat = state.cfg.beats[state.index], box = el('storyChoices');
    if (!beat.choices?.length) { box.hidden = true; state.choosing = false; return; }
    state.choosing = true;
    box.innerHTML = '';
    beat.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.storyAction = 'choose:' + i;
      b.innerHTML = '<kbd>' + (i + 1) + '</kbd> '; b.append(c.text || '…');
      if (c.note) { const s = document.createElement('small'); s.textContent = c.note; b.append(s); }   // 選了會怎樣（小字說明）
      box.appendChild(b);
    });
    box.hidden = false; box.querySelector('button')?.focus();
  }
  function choose(i) {
    const c = state?.choosing && state.cfg.beats[state.index].choices?.[i]; if (!c) return;
    if (typeof sfx === 'function') sfx('button');
    state.choosing = false; el('storyChoices').hidden = true;
    if (el('storyChoices').contains(document.activeElement)) document.activeElement.blur();   // 焦點留在收起來的按鈕上，Enter 會一直按到它
    if (c.outcome) state.outcome = c.outcome;
    const to = c.goto ? state.cfg.beats.findIndex(b => b.label === c.goto) : -1;
    if (to >= 0) setBeat(to); else if (state.index + 1 < state.cfg.beats.length) setBeat(state.index + 1); else finish(false);
  }
  function renderText() {
    const beat = state.cfg.beats[state.index], chars = Array.from(beat.text);
    const text = chars.slice(0, Math.floor(state.chars)).join('');
    const typing = state.chars < chars.length;
    if (!typing && beat.choices?.length && !state.choosing && el('storyChoices').hidden) showChoices();
    if (el('dialogueText').textContent !== text) el('dialogueText').textContent = text;
    el('dialogueText').classList.toggle('typing', typing);
    state.holding = !typing && holdBusy();
    el('dialogueNext')?.classList.toggle('story-glow', !!state.glowNext && !typing && !state.holding && !beat.choices?.length);
    setDialogueNextLabel(autoSecs(beat) != null ? '自動播放中' : typing ? '快速顯示' : state.holding ? '……' : state.index === state.cfg.beats.length - 1 ? '結束' : '下一句');   // 等人走到定點時按鈕顯示「……」
  }
  function positionCamera() {
    const vw = viewW(), vh = viewH(), mw = COLS * CELL, mh = ROWS * CELL;
    cam.x = mw <= vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, state.camera[0] * CELL - vw / 2));
    // 床邊主角留在對話框上方。
    cam.y = mh <= vh ? (mh - vh) / 2 : Math.max(0, Math.min(mh - vh, state.camera[1] * CELL - vh * .42));
    if (state.shake > 0) { cam.x += rnd(-1, 1) * state.shake; cam.y += rnd(-1, 1) * state.shake * .6; }
    const rb = state.rumble;   // 爆炸的震動：一開始最大，慢慢平息；用兩個不同頻率的波，晃起來比亂跳順
    if (rb) { const k = (1 - rb.t / rb.dur) ** 2 * rb.amp; cam.x += Math.sin(rb.t * 47) * k; cam.y += Math.cos(rb.t * 39 + 1) * k * .7; }
  }
  // 音效：跟遊戲的 sfxAt 一樣的音量與距離衰減，只是「聽的人」換成鏡頭中心（劇情裡沒有玩家）。
  // hush（槍聲變稀疏）時整體再小聲一點；source 讓每個人各自限制連發，不會互相吃掉聲音
  function playSfx(name, gain, x, y, source) {
    if (typeof SFX === 'undefined') return;
    const d = Math.hypot(x - (cam.x + viewW() / 2), y - (cam.y + viewH() * .42)) / CELL;
    const k = (d <= 2 ? 1 : Math.max(0, (16 - d) / 14)) * (state.hush ? .4 : 1);
    if (k > 0) SFX.play(name, gain * k, name + ':story-' + source);
  }
  // ---- BGM：bgm＝音樂檔（music/ 資料夾）、bgmVolume＝音量 0～1；整段循環，開始淡入、結尾淡出 ----
  // 遊戲本身的背景音樂（js/music.js）是關著的，劇情自己播；設定裡勾選靜音時也不出聲
  let bgm = null;
  const bgmTarget = () => (typeof SFX !== 'undefined' && !SFX.enabled) ? 0 : Math.max(0, Math.min(1, state?.bgmVol ?? state?.cfg.bgmVolume ?? .5));   // bgmVol：某頁調過的音量（換歌時的音量、「音樂音量」）
  function bgmFade(a, to, sec, done) {
    clearInterval(a._fade);
    const from = a.volume, t0 = performance.now();
    a._fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
      a.volume = from + (to - from) * k;
      if (k >= 1) { clearInterval(a._fade); done?.(); }
    }, 40);
  }
  // bgm 也可以是清單：["music/a.mp3", "music/a.mp3", "music/b.mp3"]＝照順序播，最後一首一直循環
  // src：換成這首（每頁 bgm）；沒給就用劇情設定的 bgm
  // fadeIn：花幾秒淡入（沒給＝劇情設定的 bgmFadeIn，空白＝1.5 秒）
  function startBgm(src, fadeIn) {
    stopBgm(0);
    const want = src !== undefined ? src : state?.cfg.bgm;
    const list = (Array.isArray(want) ? want : [want]).filter(Boolean);
    if (!list.length) return;
    const a = bgm = new Audio(list[0]); let i = 0;
    a.loop = list.length === 1; a.volume = 0;
    a.addEventListener('ended', () => {   // 一首播完換下一首（同一個播放器，音量與淡出照舊）
      if (bgm !== a || i >= list.length - 1) return;
      i++; a.src = list[i]; a.loop = i === list.length - 1; a.play().catch(() => {});
    });
    a.play().catch(() => {});
    bgmFade(a, bgmTarget(), Math.max(.01, fadeIn ?? secOr(state?.cfg.bgmFadeIn, 1.5)));
  }
  const secOr = (v, d) => v === '' || v == null || !Number.isFinite(Number(v)) ? d : Math.max(0, Number(v));   // 秒數欄位：空白＝預設值
  function stopBgm(sec = 1.5) {
    const a = bgm; bgm = null; if (!a) return;
    if (!(sec > 0)) { clearInterval(a._fade); a.pause(); return; }
    bgmFade(a, 0, sec, () => a.pause());
  }
  // 遠處的爆炸（explosions: { min, max, gain, shake }＝每隔 min～max 秒一次）：聲音、鏡頭晃動、天花板落下一點灰塵
  function distantBoom(cfg) {
    const name = ['midBoom', 'bigBoom', 'smallBoom'][Math.floor(Math.random() * 3)];
    if (typeof SFX !== 'undefined') SFX.play(name, (cfg.gain ?? .5) * rnd(.6, 1) * (state.hush ? .4 : 1), name + ':story-far');
    // shake：鏡頭晃動強度（像素，0＝不晃）；hush 時跟聲音一起變小
    const amp = (cfg.shake ?? 8) * rnd(.7, 1) * (state.hush ? .5 : 1);
    if (amp > 0) state.rumble = { amp, t: 0, dur: .6 + amp * .05 };
    for (let i = 0; i < 14; i++) {
      const L = rnd(1.2, 2.2);
      G.effects.push({ dust: true, x: cam.x + rnd(0, viewW()), y: cam.y + rnd(0, viewH() * .6), vx: rnd(-6, 6), vy: rnd(18, 40), r: rnd(1.2, 2.6), life: L, life0: L });
    }
  }
  function motes(x, y, col, spread) {   // 治療時往上飄的光點（畫法同疏導光點）
    const L = rnd(.8, 1.4);
    G.effects.push({ mote: true, x: x + rnd(-spread, spread), y: y + rnd(-8, 6), vx: rnd(-5, 5), vy: -rnd(12, 26),
      r: rnd(1.8, 3.2), seed: Math.random() * 99, wob: rnd(5, 10), life: L, life0: L, col });
  }
  function tickShooter(a, dt) {
    a.recoil = Math.max(0, (a.recoil || 0) - dt * 24);
    a.cd -= dt; if (a.cd > 0) return;
    const foe = state.monsters.find(m => m.id === a.shoot); if (!foe) return;
    a.burst = ((a.burst || 0) + 1) % 4;   // 三連發後停一下
    a.cd = state.hush ? rnd(2.6, 4.5) : a.burst ? rnd(.16, .3) : rnd(.9, 1.9);
    const tx = foe.x + rnd(-14, 14), ty = foe.y + 13 - (foe.drawHeight || 60) * .5 + rnd(-18, 18);
    const ang = Math.atan2(ty - a.y, tx - a.x), m = gunMuzzleAt(a, ang);
    G.effects.push({ muzzle: true, x: m.x, y: m.y, ang, life: .07, life0: .07 });
    G.effects.push({ bullet: true, x1: m.x, y1: m.y, x2: tx, y2: ty, life: .07, life0: .07, color: '#ffe79a' });
    addLightFlash('muzzle', m.x, m.y); spawnShellCasing(m.x, m.y, ang);
    for (let i = 0; i < 3; i++) {   // 打在生命體身上的小火花
      const s = Math.random() * Math.PI * 2, sp = rnd(50, 110);
      G.effects.push({ particle: true, kind: 'spark', x: tx, y: ty, vx: Math.cos(s) * sp, vy: Math.sin(s) * sp, r: rnd(1.5, 2.4), life: rnd(.12, .22), life0: .22, color: '#ffe7b0' });
    }
    foe.hitT = .16; a.recoil = 2.5;
    playSfx('gunshot', .42, a.x, a.y, a.id);
    playSfx('monsterHit', .48, foe.x, foe.y, foe.id);
    if ((a.shots = (a.shots || 0) + 1) % 12 === 0) {   // 一個彈匣打完：換彈停一下
      a.cd = rnd(1.6, 2.2); playSfx('reload', .35, a.x, a.y, a.id);
    }
  }
  function tickMonster(e, dt) {
    if (e.hitT > 0) e.hitT -= dt;
    if (e.hitSquashT > 0) e.hitSquashT = Math.max(0, e.hitSquashT - dt);   // 被打時壓扁回彈（js/render.js 的 drawEnemy）
    if (e.biteT > 0) e.biteT -= dt;
    if (e.gone) return;
    if (e.spitT > 0) { e.hitT = .1; if ((e.spitT -= dt) <= 0) spitOut(e); }   // 抖一抖再吐
    if (e.fried) { tickFried(e, dt); return; }
    if (e.gulp) {   // 張嘴撲過去，最後一下最快
      const g = e.gulp; g.t += dt; const k = Math.min(1, g.t / GULP_TIME);
      e.x = g.from[0] + (g.who.x - g.from[0]) * k * k; e.y = g.from[1] + (g.who.y + 2 - g.from[1]) * k * k;
      poseMonster(e);
      if (k >= 1) gulpNow(e, g.who);
      return;
    }
    if (e.wander && e.goal) {   // 繞著走的目標離那個人太遠了（他移動了）：重新挑
      const a = actor(e.wander.who);
      if (a && Math.hypot(e.goal[0] - a.x, e.goal[1] - a.y) > (WANDER.far + .6) * CELL) e.goal = null;
    }
    if (!e.goal && e.wander) wanderStep(e, dt);
    if (!e.goal && e.roam && (e.roam.wait -= dt) <= 0) { e.goal = [...e.roam.pts[e.roam.i]]; e.roam.i = 1 - e.roam.i; e.roam.wait = rnd(.6, 1.6); }   // 遊蕩：兩點之間來回走，走到停一下
    if (!e.goal && e.roamFree && (e.roamFree.wait -= dt) <= 0) { e.goal = roamPick(e); e.roamFree.wait = rnd(...ROAM.rest); }   // 閒晃：走到附近隨便一個地方，停一下再換
    let moveDt = dt;
    if (e.calm && e.goal) moveDt = roamGait(e, dt);   // 遊蕩怪物走路跟遊戲一樣：史萊姆一跳一跳、生命體有腳步聲
    else if (e.calm && e.type === 'slime') { e.slimeLift = 0; e.slimeScaleX = 1; e.slimeScaleY = 1; }
    if (e.goal) {   // 走位（直線走過去，走路圖由 js/render.js 依移動自動換）
      const dx = e.goal[0] - e.x, dy = e.goal[1] - e.y, d = Math.hypot(dx, dy), step = moveDt * (e.wander ? WANDER.speed : e.storySpeed);
      if (d <= step) { [e.x, e.y] = e.goal; e.goal = null; } else { e.x += dx / d * step; e.y += dy / d * step; }
    }
    poseMonster(e);
    if (e.type !== 'lifeform' || e.calm) return;   // 只有生命體會一直揮擊；其他怪物只做走位、姿勢（自由行動的遊蕩怪物也不揮）
    e.cd -= dt;
    // 往面前一格多的地方揮（拒馬、哨兵那邊），只有斬擊與衝擊特效
    const tx = e.x + (e.faceRight ? 1 : -1) * CELL * 1.3, ty = e.y;
    monsterSwingCue(e, e.cd, tx, ty);
    if (e.cd > 0) return;
    monsterSwingHit(e, tx, ty);
    playSfx('lifeformAttack', .68, e.x, e.y, e.id);
    playSfx('knock2', .52, tx, ty, e.id);   // 打在拒馬上的敲擊聲
    e.cd = rnd(2, 3.3) * (state.hush ? 1.8 : 1);
    state.shake = Math.max(state.shake, 2);
  }
  // 遊蕩怪物的步伐：史萊姆用遊戲的跳躍節奏（js/enemy-ai.js 的 updateSlimeJump：騰空時才前進），落地播 slimeLand；
  // 生命體每隔一段時間播 lifeformWalk（跟遊戲的 moveEnemyToward 一樣）。回傳這一幀可以走多少（秒）
  function roamGait(e, dt) {
    if (e.type === 'slime' && typeof updateSlimeJump === 'function' && typeof SLIME_JUMP !== 'undefined') {
      const before = e.slimeClock == null ? null : e.slimeClock / SLIME_JUMP.total;
      const k = updateSlimeJump(e, dt), after = e.slimeClock / SLIME_JUMP.total;
      if (before != null && before < SLIME_JUMP.airRatio && after >= SLIME_JUMP.airRatio) playSfx('slimeLand', .36, e.x, e.y, e.id);
      return k;
    }
    if (e.type === 'lifeform') { e.lifeStepT = (e.lifeStepT || 0) - dt; if (e.lifeStepT <= 0) { e.lifeStepT = .78; playSfx('lifeformWalk', .9, e.x, e.y, e.id); } }
    return dt;
  }
  function tickMedic(a) {
    if (a.target) return;
    if (a.pause > 0) {   // 停在傷員旁：治療光點
      const stop = a.route[a.leg];
      if (stop.heal && Math.random() < .3) motes(a.x + (a.dir === 'left' ? -18 : a.dir === 'right' ? 18 : 0), a.y + 4, [90, 230, 140], 10);
      return;
    }
    a.leg = (a.leg + 1) % a.route.length;
    const p = a.route[a.leg];
    walkTo(a, p.at); a.arriveDir = p.face || 'front'; a.pause = p.wait || 0;
  }
  function tick(dt) {
    if (!state) return;
    if (state.waitingForSound) { draw(); return; }
    if (document.hidden) dt = 0;
    if (state.playing) {
      state.time += dt; state.beatTime += dt;
      const beat = state.cfg.beats[state.index];
      if (state.screen) state.screen.t += dt;
      if (typeof StoryDrift !== 'undefined') StoryDrift.tick(dt);   // 漂流畫面：浮現／消失、轉動、晃動
      if (typeof StoryWarp !== 'undefined') StoryWarp.tick(dt);   // 畫面扭曲：出現／消失、晃動
      if (state.flash) state.flash.t += dt;
      if (state.bannerAt && state.time >= state.bannerAt.at) { showBanner(state.bannerAt.text, state.bannerAt.style); state.bannerAt = null; }
      // 循環音效、蒸氣（js/story-ambient.js）：劇情結束變黑時聲音跟著畫面一起淡掉
      if (typeof StoryAmbient !== 'undefined') StoryAmbient.update(dt, state.actors, state.ending ? Math.max(0, Math.min(1, (state.beatTime - state.endDelay) / 1.8)) : 0);
      if (state.nextBgm && state.time >= state.nextBgm.at && !state.ending) { const { src, fadeIn } = state.nextBgm; state.nextBgm = null; startBgm(src, fadeIn); }
      if (state.ending) {
        el('storyFade').style.opacity = String(Math.max(screenDark(), Math.min(1, Math.max(0, (state.beatTime - state.endDelay) / 1.8))));
        if (state.beatTime >= state.endDelay + 1.8 && nextScene() && playNext()) return;   // 設了「接著播」：變黑後直接換到下一段
        if (state.beatTime >= state.endDelay + 1.8 && state.cfg.autoExit && resume) { backToGame(); return; }   // 開場這類：變黑後直接回遊戲
        if (state.beatTime >= state.endDelay + 1.8) {
          state.playing = false; state.ended = true; G.phase = 'story-ended';
          el('storyEnd').hidden = false; el('storyEnd').classList.toggle('with-banner', !el('storyBanner').hidden);   // 有大字：結束畫面只留按鈕，大字一直在正中間 el('storyEnd').querySelector('button').focus();
        }
      } else {
        const reveal = Math.max(0, Math.min(1, (state.time - state.openingBlack) / state.openingFade));
        el('storyFade').style.opacity = String(Math.max(1 - reveal, screenDark()));
        ui.querySelector('.story-head').style.opacity = String(reveal);
        const walked = typeof StoryWalk !== 'undefined' && StoryWalk.frame(dt, !!state.walkTalk);   // 自由行動：走路、濃霧、壁燈（走進出口＝true）
        updateWalkHint(dt);
        if (beat.play) { if (walked || !(typeof StoryWalk !== 'undefined' && StoryWalk.active())) walkDone(); }   // 自由行動的頁不打字、不跳對話框
        else if (Number.isFinite(beat.end) && state.beatTime >= beat.end) finish(true);   // end：這頁幾秒後自動結束（邊走邊轉場）
        else if (state.beatTime >= state.beatWait) {
          if (!state.shown) { state.shown = true; if (beat.text || !(beat.banner || beat.caption || beat.spell || Number.isFinite(beat.end) || autoSecs(beat) != null)) showBox(true); shout(beat); }   // 沒台詞的頁不跳對話框：只有大字／過場字卡、自動結束、自動翻頁（純走位、演出）的都不跳；沒台詞又要玩家點的頁才留著對話框當「下一句」提示
          // 打字速度跟遊戲對話一樣（NPC_TALK.typeSpeed＝每個字幾毫秒）
          state.chars = Math.min(Array.from(beat.text).length, state.chars + dt * 1000 / Math.max(5, Number(NPC_TALK.typeSpeed) || 24));
          renderText();
          // 自動翻頁：字都出來、該等的人也走到了，才開始數秒
          const auto = autoSecs(beat);
          if (auto != null && state.chars >= Array.from(beat.text).length && !holdBusy() && !screenBusy() && (state.autoT += dt) >= auto) next(true);
        }
      }
    }
    if (state.freeze) {   // 劈雷前的靜止：世界整個停住，時間到才劈
      if ((state.freeze.t -= dt) <= 0) { const b = state.freeze.beat; state.freeze = null; strike(b); }
      else { positionCamera(); draw(); return; }
    }
    if (state.playing || state.ended) {   // 回憶結束畫面後面，背景的戰鬥仍繼續
      for (const a of state.actors) {
        a.anim += dt; a.emoteT = (a.emoteT || 0) + dt;
        if (a.miasmaGoal != null) {   // 黑霧濃淡（miasmaLevel）：慢慢變到設定的濃度
          const k = a.miasmaK ?? 1, step = dt / MIASMA_FADE; a.miasmaK = k < a.miasmaGoal ? Math.min(a.miasmaGoal, k + step) : Math.max(a.miasmaGoal, k - step);
        }
        if (a.role === 'shooter') tickShooter(a, dt);
        if (a.role === 'medic') { if (!a.target) a.pause -= dt; tickMedic(a); }
        if (a.trail) { tickTrail(a, dt); continue; }   // 跟在別人後面：位置由 tickTrail 決定
        tickKnock(a, dt);
        if (a.pace && !a.target && !a.knock) tickPace(a, dt);
        if (!a.target) continue;
        if (a.walkHold > 0) { a.walkHold -= dt; a.moving = false; continue; }   // 晚幾秒才走（moveDelay）：先站在原地等
        const dx = a.target[0] - a.x, dy = a.target[1] - a.y, d = Math.hypot(dx, dy), step = dt * (a.speed || 26);
        a.moving = d > step;
        if (a.exiting && a.exitSfx && !a.path?.length && d <= (a.speed || 26) * EXIT_SFX_LEAD) { if (typeof SFX !== 'undefined') SFX.play(a.exitSfx, 1, a.exitSfx + ':story-exit'); a.exitSfx = ''; }   // 離場音效：最後一小段路、快到門口時播
        if (d <= step) { [a.x, a.y] = a.target; a.target = a.path?.shift() || null; if (!a.target) { if (a.exiting) { a.fading = true; if (a.exitSfx && typeof SFX !== 'undefined') SFX.play(a.exitSfx, 1, a.exitSfx + ':story-exit'); a.exitSfx = ''; } else { a.backstep = false; a.dir = arriveFace(a) || a.dir; if (a.sitOnArrive) sitDown(a); } } }   // 離場（exit）的人走到後維持走路的方向淡出，不轉身
        else { a.x += dx / d * step; a.y += dy / d * step; if (!a.backstep) a.dir = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'back' : 'front'; }   // 倒退走的人不轉身
      }
      for (const a of state.actors) {
        tickActorBlink(a, dt);
        tickCharge(a, dt);
        tickFight(a, dt);
        if (a.moving && (a.speed || 26) >= 100 && Math.random() < dt * 18)   // 全力衝刺：腳下揚起灰塵
          G.effects.push({ dust: true, x: a.x + rnd(-8, 8), y: a.y + 14, vx: rnd(-10, 10), vy: rnd(-12, -4), r: rnd(2, 3.5), life: .5, life0: .5 });
        if (a.charred && !a.hidden && (a.smokeT = (a.smokeT || 0) - dt) <= 0 && typeof pushBlackSmoke === 'function') { a.smokeT = rnd(.35, .6); pushBlackSmoke(a.x + rnd(-10, 10), a.y - 4); }   // 焦黑的人一直冒煙
        if (a.shoutT > 0) a.shoutT = Math.max(0, a.shoutT - dt);
        if (a.hopT > 0) a.hopT = Math.max(0, a.hopT - dt);
        if (a.coughT != null && (a.coughT += dt) > coughEnd(a)) a.coughT = null;   // 咳完一輪就停
        a.bubbleT = (a.bubbleT || 0) + dt; if (a.tug) a.tugT = (a.tugT || 0) + dt;
        tickPunch(a, dt); tickBag(a, dt);
        if (a.fading) { a.alpha -= dt / .45; if (a.alpha <= 0) { a.alpha = 1; a.hidden = true; a.fading = a.exiting = false; } }   // 走進門裡：淡出
        else if (a.alpha < 1) a.alpha = Math.min(1, a.alpha + dt / .45);   // 剛出現：淡入
      }
      if (state.door) tickDoor(state.door, dt);
      tickLift(dt);
      if (state.holding && !holdBusy()) renderText();   // 人走到了：按鈕換回「下一句」
      if (state.meter && state.meter.t < state.meter.dur) { state.meter.t += dt; drawMeter(); }   // 數值條的數字慢慢跳
      tickParty(dt);
      for (const e of state.monsters) tickMonster(e, dt);
      tickZap(dt);
      if (G.scorchMarks) for (const m of G.scorchMarks) m.t = Math.max(m.t - dt, (m.st.fade || 0) + .01);   // 雷擊焦痕：劇情裡一直留著（不淡掉）
      // heal：{ from: 治療者, to: 被治療的人 }；光點用治療者的疏導色
      // 治療者的代號可以是 winterSit 這種（坐著的溫特）：找不到就用他的角色圖（winter_A → winter）去查疏導色
      const healColor = id => SOOTHE_MOTE_COLORS[id] || SOOTHE_MOTE_COLORS[String(actor(id)?.sprite || '').replace(/_[A-Z]$/, '')] || [90, 230, 140];
      const patient = state.heal && actor(state.heal.to);
      if (patient && (state.moteT -= dt) <= 0) { state.moteT = .12; motes(patient.x, patient.y - 10, healColor(state.heal.from), 22); }
      updateWorldEffects(dt); updateLightFlashes(dt);
      if (typeof updateFlickerLights === 'function') updateFlickerLights(dt, true);   // 劇情中：日光燈一直亮，不閃不劈啪，嗡嗡聲小聲一半
      const boom = state.cfg.explosions;
      if (boom && (state.boomT -= dt) <= 0) { state.boomT = rnd(boom.min ?? 7, Math.max(boom.min ?? 7, boom.max ?? 16)); distantBoom(boom); }
      state.shake = Math.max(0, state.shake - dt * 10);
      if (state.rumble && (state.rumble.t += dt) >= state.rumble.dur) state.rumble = null;
      const walking = typeof StoryWalk !== 'undefined' && StoryWalk.active(), walker = walking ? StoryWalk.actor() : null;
      const focusing = walking && !!StoryWalk.focus();   // 走到就觸發的鏡頭聚焦：慢慢移過去、慢慢回來
      const target = cameraTarget(), k = 1 - Math.exp(-dt * (focusing ? 1.4 : walking ? 6 : state.follow ? 3 : 1.5));   // 跟著人的時候鏡頭跟緊一點（自由行動時更緊）
      if (typeof StoryFx !== 'undefined') StoryFx.update(dt, { x: cam.x, y: cam.y, w: viewW(), h: viewH() }, open, walker || null, state.actors);
      const zoomTo = camZoom(target, state.baseZoom) * (1 + CHARGE.zoom * chargeLevel());   // 集氣時鏡頭慢慢推近
      const aim = keepChargerInView(target, zoomTo);
      state.camera = [0, 1].map(i => state.camera[i] + (aim[i] - state.camera[i]) * k);
      state.zoom += (zoomTo - state.zoom) * k; VIEW_SCALE = state.zoom;   // 鏡頭推近／拉遠跟移動一樣慢慢來
      updateSteps();
    }
    const [flashCol, flashA] = flashLevel();
    el('storyFlash').style.background = flashCol; el('storyFlash').style.opacity = String(flashA);
    if (typeof tutDebrisFrame === 'function') tutDebrisFrame(state ? dt : 0);   // 大爆炸震下來的碎石、粉塵
    positionCamera(); draw();
  }
  // ---- 頭上的情緒符號（每頁 emote: { 角色id: 'anger' 生氣／'sweat' 冒汗／'shade' 陰影線／'flower' 小花／'sparkle' 閃亮亮／'question' 疑惑（問號）／'flower+sparkle'／'' }），一直播到換掉為止 ----
  // anger：頭的左上角一個紅色「💢」，一跳一跳；sweat：頭的兩側汗滴一滴一滴滑下來
  // 小花（flower）、閃亮亮（sparkle）：頭旁邊的位置 [左右, 往下]（像素，從頭頂算）與起始時間差，輪流冒出來
  const FLOWER_SPOTS = [[-22, 10, 0], [21, 4, .33], [24, 24, .66]], FLOWER_COLORS = [['#ff9ec7', '#ffe36b'], ['#ffd1e6', '#ff8fb6'], ['#ffffff', '#ffc94a']];
  // 陰影線：每條 [左右（從身體中線算）, 從頭頂往下第幾像素開始, 到第幾像素]（角色圖的像素）——越右邊越長
  const SHADE_LINES = [[-2, 1, 17], [1, 1.3, 20], [5, 1, 20.4], [10.5, 1.3, 22.6], [15, .5, 24.9], [19, 2.8, 26]];
  // 做夢冒的小汗珠（emote 'beads'）：比一顆汗滴小，2～3 顆輪流冒出來、往下滑一點、淡掉
  // 每顆 [左右, 從頭頂往下, 慢多少（0～1）]；w／h＝寬高（像素）；外框 100% 不透明、裡面 50%
  const BEADS = { at: [[-15, 17, 0], [13, 19, .38], [-10, 25, .7]], w: 3.6, h: 5.4, slide: 3, speed: .5, show: .72,
    fill: 'rgba(214,240,255,.5)', line: '#b8e8ff', lineW: 1, alpha: .5 };   // alpha：整顆再乘多少透明度（.5＝再淡一半）
  const DROP_AT = [-17.5, 16];   // 一顆汗滴：從哪裡開始往下滑（左右、從頭頂往下，像素）
  const SPARKLE_SPOTS = [[-17, 0, 0], [14, -6, .25], [-25, 22, .5], [26, 14, .75]];
  const SMOKE = { x: [-6, 1, 7], y: 12, rise: 10, len: 12 };
  // 哭泣（emote 'tears'）：眼睛在角色圖（64×64）上的位置——front＝面向前面的兩隻眼睛、side＝面向左／右時看得到的那隻
  //   cheek＝淚珠沿著臉頰滑多長（像素）、drop＝離開臉後往下掉多遠、speed＝每秒流幾輪
  //   r＝淚珠底部的圓半徑、tip＝尖端在圓心上面多高（原本整顆高 4.2，改成 0.8 倍＝3.36：r＋tip）
  //   round＝掉下去之後花掉落時間的幾成變成圓形、life＝每一輪有幾成時間在流（越小兩顆之間空越多、距離越遠）
  const TEARS = { front: [[26, 40], [37, 40]], side: [[24, 40], [39, 40]], cheek: 5, drop: 9, speed: .6, r: 1.2, tip: 2.16, round: .3, life: .88 };   // 位置是照小時候的阿瓦倫（avaren_small）量的
  // 水滴的形狀（汗滴、眼淚共用）：底部是一個圓，兩邊從圓的切點直直收到上面的尖端——底部是大半個圓，看起來圓滾滾的
  //   x＝左右位置、cy＝底部那個圓的圓心、r＝圓的半徑、tipH＝尖端在圓心上面多高（越大越細長）
  function dropPath(x, cy, r, tipH) {
    ctx.beginPath();
    if (tipH <= r) { ctx.arc(x, cy, r, 0, Math.PI * 2); return; }   // 尖端縮到圓裡面了＝整顆圓形（眼淚掉下去的時候）
    const a = Math.acos(r / tipH);   // 切點離正上方幾度
    ctx.moveTo(x, cy - tipH);
    ctx.arc(x, cy, r, -Math.PI / 2 + a, -Math.PI / 2 - a + Math.PI * 2);
    ctx.closePath();
  }
  const QUESTION = { dx: 17, dy: 4, font: '900 23px "Microsoft JhengHei", "Noto Sans TC", sans-serif' };   // 疑惑的「？」：在頭頂往右幾像素、往下幾像素，字多大   // 頭頂冒煙：三縷煙的左右位置、從頭頂往下第幾像素冒出來、往上飄多高、每縷多長
  // ---- 扯呆毛（tug）：被扯的人一下一下被往上拉，頭頂一撮頭髮被拉長，末端一隻手捏著 ----
  const TUG = { every: .42, lift: 3.5, hairX: 2, hairY: 15, reach: 9, hair: '#b8322a', hand: '#f3d2b6' };
  const tugLift = a => { if (!a.tug) return 0; const p = (a.tugT % TUG.every) / TUG.every; return p < .3 ? Math.sin(p / .3 * Math.PI / 2) * TUG.lift : TUG.lift * (1 - (p - .3) / .7); };
  function drawTug(a) {
    if (!a.tug || a.hidden) return;
    const by = actor(a.tug), size = PLAYER.drawSize, lift = tugLift(a);
    const side = by && by.x < a.x ? -1 : 1, x0 = a.x + TUG.hairX, y0 = a.y - size + 18 + TUG.hairY - lift;
    const x1 = x0 + side * 4, y1 = y0 - TUG.reach - lift * 1.4;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 - side * 2, y0 - TUG.reach * .6, x1, y1);   // 被拉長的呆毛
    ctx.strokeStyle = '#3a0c0c'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = TUG.hair; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x1 + side * 1.5, y1 - 2, 3.4, 2.6, 0, 0, Math.PI * 2);   // 捏著的手（小小的拳頭）
    ctx.fillStyle = TUG.hand; ctx.fill(); ctx.strokeStyle = '#5a3a2a'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  // ---- 泡泡框（bubble）：頭上冒出一個心裡話的泡泡，下面拖兩顆小泡泡；字太長自動換行 ----
  // dx／up：泡泡的左下角放在頭頂往右幾像素、往上幾像素（放在頭的右上方，才不會擋住上面的人）
  const BUBBLE = { font: '700 10px "Microsoft JhengHei", "Noto Sans TC", sans-serif', line: 13, maxW: 150, pad: 5, dx: 10, up: -2, pop: .25 };
  function drawBubble(a) {
    if (!a.bubble || a.hidden) return;
    const size = PLAYER.drawSize, grow = Math.min(1, (a.bubbleT || 0) / BUBBLE.pop);
    ctx.save(); ctx.font = BUBBLE.font;
    const lines = [];   // 一個字一個字量，超過寬度就換行（中文沒有空白可以斷）
    for (const para of String(a.bubble).split('\n')) { let cur = ''; for (const ch of para) { if (cur && ctx.measureText(cur + ch).width > BUBBLE.maxW) { lines.push(cur); cur = ch; } else cur += ch; } lines.push(cur); }
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + BUBBLE.pad * 2, hh = lines.length * BUBBLE.line + BUBBLE.pad * 2;
    const headTop = a.y - size + 18 + 14, x = a.x + BUBBLE.dx, bottom = headTop - BUBBLE.up, y = bottom - hh;
    ctx.translate(x, bottom); ctx.scale(grow, grow); ctx.translate(-x, -bottom); ctx.globalAlpha = Math.min(1, grow * 1.5);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, 6) : ctx.rect(x, y, w, hh);
    ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.strokeStyle = '#2b2440'; ctx.lineWidth = 1.4; ctx.stroke();
    for (const [dx, dy, rr] of [[-1, 5, 2.6], [-6, 9, 1.6]]) { ctx.beginPath(); ctx.arc(x + dx, bottom + dy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }   // 往頭的方向拖兩顆小泡泡
    ctx.fillStyle = '#2b2440'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    lines.forEach((l, i) => ctx.fillText(l, x + BUBBLE.pad, y + BUBBLE.pad + i * BUBBLE.line + .5));
    ctx.restore();
  }
  // 劇情播放器（改）（js/story-kai.js）也用這個畫，所以時間可以從外面傳進來
  function drawEmote(a, t = state.time) {
    if (!a.emote || a.hidden) return;
    const size = PLAYER.drawSize, top = a.y - size + 18, base = Math.max(0, Math.min(1, a.alpha ?? 1));
    // 可以疊兩種：'flower+sparkle'＝小花＋閃亮亮
    const kinds = String(a.emote).split('+');
    if (kinds.length > 1) { for (const k of kinds) drawEmote({ ...a, emote: k }, t); return; }
    ctx.save(); ctx.globalAlpha = base; ctx.lineCap = 'round';
    if (a.emote === 'flower') {   // 小花：頭旁邊冒出幾朵小花，慢慢轉、輕輕上下飄，一朵一朵輪流開
      FLOWER_SPOTS.forEach(([dx, dy, lag], i) => {
        const p = (t * .55 + lag) % 1, grow = Math.min(1, p / .15), fade = p > .8 ? 1 - (p - .8) / .2 : 1;
        const [petal, heart] = FLOWER_COLORS[i % FLOWER_COLORS.length], r = 3.2 * grow;
        ctx.save(); ctx.globalAlpha = base * fade;
        ctx.translate(Math.round(a.x + dx), Math.round(top + dy - p * 6)); ctx.rotate(t * 1.2 + i);
        for (let k = 0; k < 5; k++) {
          const ang = k * Math.PI * 2 / 5;
          ctx.beginPath(); ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, r * .75, 0, Math.PI * 2);
          ctx.fillStyle = petal; ctx.fill(); ctx.strokeStyle = 'rgba(120,40,70,.55)'; ctx.lineWidth = .8; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, r * .55, 0, Math.PI * 2); ctx.fillStyle = heart; ctx.fill();
        ctx.restore();
      });
    } else if (a.emote === 'sparkle') {   // 閃亮亮：四角星一閃一閃（變大再縮小），輪流亮
      SPARKLE_SPOTS.forEach(([dx, dy, lag]) => {
        const p = (t * 1.1 + lag) % 1, s = Math.sin(p * Math.PI);   // 0 → 1 → 0
        if (s < .05) return;
        const x = Math.round(a.x + dx), y = Math.round(top + dy + 10), L = 6 * s, W = 1.6 * s;
        ctx.save(); ctx.globalAlpha = base * s;
        ctx.beginPath(); ctx.moveTo(x, y - L); ctx.lineTo(x + W, y - W); ctx.lineTo(x + L, y); ctx.lineTo(x + W, y + W);
        ctx.lineTo(x, y + L); ctx.lineTo(x - W, y + W); ctx.lineTo(x - L, y); ctx.lineTo(x - W, y - W); ctx.closePath();
        ctx.fillStyle = '#fff6b0'; ctx.fill(); ctx.strokeStyle = '#e0a21a'; ctx.lineWidth = .9; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 1.1 * s, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.restore();
      });
    } else if (a.emote === 'shade') {   // 陰影線（｜｜｜｜｜｜）：頭頂往下垂幾條直線，嚇到、背脊發涼；位置照 SHADE_LINES
      const grow = Math.min(1, (a.emoteT || 0) / .35);   // 剛出現時由上往下長出來
      SHADE_LINES.forEach(([dx, y0, y1], i) => {
        const x = Math.round(a.x + dx), wob = Math.sin(t * 3 + i) * .5, y = top + y0, len = (y1 - y0) * grow;
        ctx.beginPath(); ctx.moveTo(x + wob, y); ctx.lineTo(x + wob, y + len);
        ctx.strokeStyle = 'rgba(18,16,40,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = 'rgba(120,110,200,.55)'; ctx.lineWidth = .7; ctx.stroke();
      });
    } else if (a.emote === 'beads') {   // 做夢冒的小汗珠：2～3 顆小汗珠輪流冒出來，外框不透明、裡面半透明
      BEADS.at.forEach(([dx, dy, lag]) => {
        const p = (t * BEADS.speed + lag) % 1;
        if (p > BEADS.show) return;   // 每顆有一段時間不在：畫面上大多是 2～3 顆
        const k = p / BEADS.show, x = Math.round(a.x + dx), y = top + dy + k * BEADS.slide, w = BEADS.w / 2, hh = BEADS.h / 2;
        ctx.save(); ctx.globalAlpha = base * BEADS.alpha * (k < .15 ? k / .15 : k > .7 ? 1 - (k - .7) / .3 : 1);
        // 蛋形：上面窄一點、下面圓
        ctx.beginPath(); ctx.moveTo(x, y - hh);
        ctx.bezierCurveTo(x + w * 1.05, y - hh, x + w * 1.1, y + hh * .2, x + w, y + hh * .35);
        ctx.bezierCurveTo(x + w * .9, y + hh * 1.05, x - w * .9, y + hh * 1.05, x - w, y + hh * .35);
        ctx.bezierCurveTo(x - w * 1.1, y + hh * .2, x - w * 1.05, y - hh, x, y - hh);
        ctx.fillStyle = BEADS.fill; ctx.fill();
        // 外框：像參考圖一樣是 J 字形的亮邊（左邊往下、繞過底部、往右邊上來一點）
        ctx.beginPath(); ctx.moveTo(x - w * .55, y - hh * .8);
        ctx.bezierCurveTo(x - w * 1.1, y - hh * .1, x - w * 1.1, y + hh * .5, x - w * .85, y + hh * .7);
        ctx.bezierCurveTo(x - w * .4, y + hh * 1.08, x + w * .5, y + hh * 1.08, x + w * .85, y + hh * .6);
        ctx.lineTo(x + w * .92, y + hh * .15);
        ctx.strokeStyle = BEADS.line; ctx.lineWidth = BEADS.lineW; ctx.lineCap = 'round'; ctx.stroke();
        ctx.restore();
      });
    } else if (a.emote === 'drop') {   // 一顆汗滴：頭的左上角一顆大汗滴慢慢往下滑、變淡，滑完再冒一顆
      const p = (t * .7) % 1, [dx, dy] = DROP_AT, x = Math.round(a.x + dx), y = top + dy + p * 9;
      ctx.globalAlpha = base * (p < .15 ? p / .15 : 1 - Math.max(0, p - .55) / .45);
      // 上面尖、下面圓：兩側從尖端彎下來，底部接一個半圓
      dropPath(x, y + .1, 4.4, 9.1);   // 尖端 y-9、底部 y+4.5（跟原本一樣大）
      ctx.fillStyle = '#b5e6ff'; ctx.fill(); ctx.strokeStyle = '#1f5e8f'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - 1.5, y + .3, .9, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();   // 亮點
    } else if (a.emote === 'anger') {
      const s = 1 + .2 * Math.abs(Math.sin(t * 6));
      ctx.translate(Math.round(a.x - 13), Math.round(top + 18)); ctx.rotate(-15 * Math.PI / 180); ctx.scale(s, s);   // 頭的左上角，往左傾斜 15 度
      for (let i = 0; i < 4; i++) {   // 四個彎角圍成一個十字
        ctx.save(); ctx.rotate(i * Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(1.8, -7); ctx.quadraticCurveTo(1.8, -1.8, 7, -1.8);
        ctx.strokeStyle = '#3a0c0c'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.restore();
      }
    } else if (a.emote === 'smoke') {   // 頭頂冒煙（被雷劈過、頭髮焦掉）：幾縷灰煙從頭頂捲上去、變淡
      for (let i = 0; i < 3; i++) {
        const p = (t * .45 + i / 3) % 1, x0 = a.x + SMOKE.x[i], y0 = top + SMOKE.y;
        ctx.globalAlpha = base * (p < .15 ? p / .15 : 1 - (p - .15) / .85) * .8;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {   // 一縷煙：往上一路左右彎
          const q = k / 6, yy = y0 - p * SMOKE.rise - q * SMOKE.len, xx = x0 + Math.sin(q * 4 + t * 2.4 + i) * (1.5 + q * 2.5);
          if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
        }
        ctx.strokeStyle = 'rgba(70,70,76,.9)'; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.strokeStyle = 'rgba(190,190,196,.95)'; ctx.lineWidth = 1.3; ctx.stroke();
      }
    } else if (a.emote === 'question') {   // 疑惑：頭的右上方彈出一個「？」，先放大彈一下，之後輕輕上下晃
      const pop = Math.min(1, (a.emoteT || 0) / .25), k = pop < 1 ? pop * (1.3 - .3 * pop) : 1;
      const x = a.x + QUESTION.dx, y = top + QUESTION.dy + Math.sin(t * 3) * 1.2;
      ctx.globalAlpha = base * Math.min(1, pop * 1.5);
      ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(.12);
      ctx.font = QUESTION.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = '#1d2a3a'; ctx.strokeText('?', 0, 0);
      ctx.fillStyle = '#ffe48a'; ctx.fillText('?', 0, 0);
    } else if (a.emote === 'sweat') {
      for (let i = 0; i < 3; i++) {   // 左、右、右兩顆輪流滑下
        const p = (t * 1.3 + i / 3) % 1, side = i === 1 ? -1 : 1;
        const x = a.x + side * (17 + i * 2), y = top + 14 + i * 4 + p * 12;
        ctx.globalAlpha = Math.max(0, Math.min(1, a.alpha ?? 1)) * (p < .2 ? p / .2 : 1 - (p - .2) / .8);
        dropPath(x, y + 1, 3, 8);   // 尖端 y-7、底部 y+4（跟原本一樣大）
        ctx.fillStyle = '#b5e6ff'; ctx.fill(); ctx.strokeStyle = '#1f5e8f'; ctx.lineWidth = 1.4; ctx.stroke();
      }
    } else if (a.emote === 'tears') {   // 哭泣：淚珠一顆顆從眼睛下面沿著臉頰滑下來、滴下去（不畫淚痕的直線）
      const eyes = a.dir === 'back' ? [] : a.dir === 'left' ? [TEARS.side[0]] : a.dir === 'right' ? [TEARS.side[1]] : TEARS.front;
      eyes.forEach(([ex, ey], i) => {
        // tearsSideDx（角色欄位）：面向左右時，眼淚往臉的前面（正）／後面（負）挪幾像素；不同角色眼睛位置不一樣時用（TEARS 是照小阿瓦倫量的）
        const tdx = (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0) * (Number(a.tearsSideDx) || 0);
        const [x, y] = spritePoint(a, ex + tdx, ey);
        for (let k = 0; k < 2; k++) {   // 淚珠：前一段沿著臉頰慢慢滑，後一段掉下去變淡
          // 每一輪裡只有前面 life 那段在流，後面一小段空著：兩顆淚珠之間的距離會拉開一點
          const p = ((t * TEARS.speed + i * .37 + k * .5) % 1) / TEARS.life; if (p >= 1) continue;
          const slide = Math.min(1, p / .6), fall = Math.max(0, (p - .6) / .4);
          const yy = y + slide * TEARS.cheek + fall * fall * TEARS.drop;
          ctx.globalAlpha = base * (1 - fall);
          // 離開臉頰往下掉時，尖端很快縮回去、變成圓圓的一顆（round＝花掉落時間的幾成變圓）
          const tip = TEARS.tip + (TEARS.r - TEARS.tip) * Math.min(1, fall / TEARS.round);
          dropPath(x, yy + .4, TEARS.r, tip);   // 底部 yy+1.6 不變；高度是原本的 0.8 倍（TEARS.r、TEARS.tip）
          ctx.fillStyle = '#d4f0ff'; ctx.fill(); ctx.strokeStyle = '#3a8cc4'; ctx.lineWidth = .7; ctx.stroke();
        }
      });
    }
    ctx.restore();
  }
  // ---- 出拳的節奏：guard＝收拳（擺好架勢）、hit＝拳打出去 ----
  function tickPunch(a, dt) {
    if (a.lunge && (a.lunge.t += dt) >= a.lunge.dur) a.lunge = null;
    if (!a.punch) return;
    const p = a.pk || (a.pk = { phase: 'guard', t: rnd(.1, .3), left: 0, size: 0 });
    if ((p.t -= dt) > 0) return;
    if (p.phase === 'guard') {   // 打出去
      if (p.left <= 0) p.size = p.left = PUNCH.combo[Math.floor(Math.random() * PUNCH.combo.length)];
      p.left--; p.phase = 'hit';
      const heavy = p.left === 0 && p.size >= 2;
      p.t = heavy ? PUNCH.heavy : rnd(...PUNCH.jab);
      landPunch(a, heavy);
      a.lunge = { t: 0, dur: heavy ? LUNGE.heavyTime : LUNGE.jabTime, amt: heavy ? LUNGE.heavy : LUNGE.jab, heavy };
    } else {   // 收回來：還有拳就馬上接下一拳，打完一輪就喘口氣
      p.phase = 'guard'; p.t = p.left > 0 ? rnd(...PUNCH.between) : rnd(...PUNCH.rest);
    }
  }
  // 拳打到：播音效、面前的沙包被推一下（朝右打往右斜、朝左打往左斜）
  function landPunch(a, heavy) {
    const side = a.dir === 'left' ? -1 : 1;
    const bag = state.actors.filter(b => b.bag && !b.hidden && (b.x - a.x) * side > 0 && Math.abs(b.x - a.x) < 2.5 * CELL && Math.abs(b.y - a.y) < CELL)
      .sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
    if (bag) bag.swV += side * (heavy ? SWAY.heavy : SWAY.jab) * rnd(.85, 1.15);
    if (bag && !state.skipping) addHitFx(bag, a, heavy, side);
    if (state.skipping || typeof SFX === 'undefined') return;
    SFX.play('storyPunch', heavy ? PUNCH.heavyVolume : rnd(...PUNCH.volume), 'storyPunch:' + a.id);
    if (heavy) state.shake = Math.max(state.shake, 1.2);
  }
  // 打擊特效的位置：沙包朝著打的人那一側的邊上、跟拳頭差不多高
  function addHitFx(bag, who, heavy, side) {
    const g = bagGeom(bag), iy = Math.max(20, Math.min(110, (who.y - 9 - g.y0) / g.k));
    const [x, y] = bagPoint(bag, g, [side > 0 ? 17 : 61, iy]);
    const n = heavy ? HIT_FX.heavySpikes : HIT_FX.spikes, back = side > 0 ? Math.PI : 0;   // 光芒往打的人那邊噴
    const spikes = Array.from({ length: n }, (_, i) => ({ ang: back + (i / (n - 1) - .5) * HIT_FX.spread + rnd(-.15, .15), len: rnd(...(heavy ? HIT_FX.heavyLen : HIT_FX.len)) }));
    const dust = heavy ? Array.from({ length: 3 }, () => ({ vx: Math.cos(back) * rnd(10, 22), vy: rnd(-14, 4), r: rnd(1.5, 2.6) })) : [];
    (bag.hits = bag.hits || []).push({ x, y, t: 0, life: heavy ? HIT_FX.heavyLife : HIT_FX.life, heavy, spikes, dust });
  }
  function drawHits(a) {
    ctx.save();
    for (const h of a.hits) {
      const p = h.t / h.life, fade = 1 - p;
      ctx.globalAlpha = fade;
      if (p < .4) {   // 中間的白光
        ctx.fillStyle = HIT_FX.color; ctx.beginPath(); ctx.arc(h.x, h.y, (h.heavy ? HIT_FX.heavyFlash : HIT_FX.flash) * (1 - p / .4 * .6), 0, Math.PI * 2); ctx.fill();
      }
      for (const s of h.spikes) {   // 光芒：一邊往外跑、一邊變短，外面一圈橘色
        const r0 = 2 + p * s.len * .9, r1 = r0 + s.len * (1 - p * .6), c = Math.cos(s.ang), d = Math.sin(s.ang);
        ctx.beginPath(); ctx.moveTo(h.x + c * r0, h.y + d * r0); ctx.lineTo(h.x + c * r1, h.y + d * r1);
        ctx.strokeStyle = HIT_FX.edge; ctx.lineWidth = h.heavy ? 2.6 : 2; ctx.lineCap = 'round'; ctx.stroke();
        ctx.strokeStyle = HIT_FX.color; ctx.lineWidth = h.heavy ? 1.2 : .9; ctx.stroke();
      }
      if (h.heavy) {   // 重拳：衝擊波＋灰塵
        ctx.strokeStyle = HIT_FX.color; ctx.lineWidth = 1.6 * fade; ctx.beginPath(); ctx.arc(h.x, h.y, 3 + p * HIT_FX.ring, 0, Math.PI * 2); ctx.stroke();
        for (const u of h.dust) { ctx.fillStyle = HIT_FX.dust + (.7 * fade) + ')'; ctx.beginPath(); ctx.arc(h.x + u.vx * h.t * 2, h.y + u.vy * h.t * 2, u.r * (1 + p), 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
  }
  // 沙包搖晃（像不倒翁的彈簧）＋漏沙
  function tickBag(a, dt) {
    if (!a.bag) return;
    if (a.hits?.length) { for (const h of a.hits) h.t += dt; a.hits = a.hits.filter(h => h.t < h.life); }
    a.swV += (-SWAY.stiff * a.swA - SWAY.damp * a.swV) * dt;
    a.swA = Math.max(-SWAY.max, Math.min(SWAY.max, a.swA + a.swV * dt));
    if (Math.abs(a.swA) < .002 && Math.abs(a.swV) < .01) a.swA = a.swV = 0;
    const L = a.leak; if (!L || a.hidden) return;
    L.t += dt;
    const flow = L.t < SAND.flow ? 1 : Math.max(0, 1 - (L.t - SAND.flow) / SAND.fade);
    L.carry = (L.carry || 0) + SAND.rate * flow * dt;
    const g = bagGeom(a);
    for (; L.carry >= 1; L.carry--) {   // 從破口掉出一粒沙（跟著沙包的晃動）
      const [sx, sy] = bagPoint(a, g, a.bag.spout);
      L.grains.push({ x: sx + rnd(-1, 1), y: sy, vx: (a.bag.spoutDir || 1) * rnd(4, 16) + a.swV * 8, vy: rnd(-4, 6), c: SAND.colors[Math.floor(Math.random() * 3)] });
    }
    for (const s of L.grains) { s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    const floor = a.y + 18;
    L.grains = L.grains.filter(s => { if (s.y < floor) return true; L.pile++; L.pileX = L.pileX == null ? s.x : L.pileX * .97 + s.x * .03; return false; });
  }
  // 沙包圖在世界座標裡的位置：k＝圖片一像素畫多大、(x0, y0)＝圖片左上角
  function bagGeom(a) {
    const img = a.set.front[0], k = (Number(a.imageScale) || 1) * PLAYER.drawSize / 64;
    return { k, x0: a.x + bagSlide(a) - img.naturalWidth * k / 2, y0: a.y + 18 - img.naturalHeight * k };
  }
  // 圖片上的一點（像素）→ 世界座標；支點以上的點跟著沙包斜過去
  function bagPoint(a, g, [ix, iy]) {
    const [px, py] = a.bag.pivot, ox = g.x0 + px * g.k, oy = g.y0 + py * g.k, dx = (ix - px) * g.k, dy = (iy - py) * g.k, c = Math.cos(a.swA), s = Math.sin(a.swA);
    return [ox + dx * c - dy * s, oy + dx * s + dy * c];
  }
  // 漏出來的沙：地上一小堆（越漏越大）＋正在往下掉的沙粒
  function drawSand(a) {
    const L = a.leak, floor = a.y + 18;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a.alpha ?? 1));
    if (L.pile > 0) {
      const r = Math.min(SAND.pileMax, 2 + Math.sqrt(L.pile) * .7), h = r * .45, x = Math.round(L.pileX ?? a.x);
      ctx.fillStyle = SAND.colors[2]; ctx.beginPath(); ctx.ellipse(x, floor + 1, r + 1, h + 1, 0, Math.PI, 0); ctx.lineTo(x + r + 1, floor + 2); ctx.lineTo(x - r - 1, floor + 2); ctx.fill();   // 外框（暗）
      ctx.fillStyle = SAND.colors[1]; ctx.beginPath(); ctx.ellipse(x, floor + 1, r, h, 0, Math.PI, 0); ctx.lineTo(x + r, floor + 1.5); ctx.lineTo(x - r, floor + 1.5); ctx.fill();
      ctx.fillStyle = SAND.colors[0]; ctx.beginPath(); ctx.ellipse(x - r * .25, floor + 1 - h * .45, r * .45, h * .35, 0, 0, Math.PI * 2); ctx.fill();   // 沙堆頂上的亮面
    }
    for (const s of L.grains) { ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1.5, 1.5); }
    ctx.restore();
  }
  function drawActor(a) {
    const size = PLAYER.drawSize;
    const frameActor = { ...a, sitting: null };
    const set = actorSet(a);
    let img = a.down && readyImage(a.set.fail) ? a.set.fail : a.wounded ? woundedFrame(a) : a.eyesClosed ? set.blink?.[2] : a.eyesHalf && !a.moving && readyImage(set.blink?.[1]) ? set.blink[1] : pickCharacterFrame(set, frameActor);   // 半閉眼：站著／躺著不動時用半閉的圖
    if (!readyImage(img)) img = set.front?.[0];
    // 出拳：站著不動、面向左右時換成出拳圖（走路中、坐著、倒地時不換）
    const fist = (a.punch || a.fist) && !a.target && !a.down && !a.sitting && (a.dir === 'right' || a.dir === 'left') && punchFrames(a);
    const fistImg = fist && fist[(a.punch ? a.pk?.phase === 'hit' : a.fist === 'hit') ? 1 : 0];   // 舉拳（每頁 fist: true＝停在舉起拳頭、"hit"＝停在打出去）
    if (readyImage(fistImg)) img = fistImg;
    if (!readyImage(img)) return;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, a.alpha ?? 1));
    if (a.charred) ctx.filter = 'brightness(.5) saturate(.55) contrast(1.15)';   // 被雷劈到焦黑（還認得出是誰）
    if (a.miasma === true && typeof StoryFx !== 'undefined') ctx.filter = StoryFx.darkFilter();   // 全身纏著黑霧（角色欄位 miasma: true）：變成暗暗的影子，看不清楚是誰；miasma: 'aura'＝只有黑霧繞著，人照樣看得清楚
    const zap = a.charging ? Math.sin(state.time * 60) * .6 : 0;   // 集氣：全身微微發抖
    const breath = a.breathing ? Math.sin(state.time * 2.1 + a.x) * .45 : 0;
    const kick = a.recoil ? (a.dir === 'left' ? a.recoil : -a.recoil) : 0;   // 開槍後座力：往後退一點
    const shiver = a.tremble ? Math.sin(state.time * 70 + a.x) * .45 : 0;   // 顫抖：左右快速小幅晃動（不取整數，晃動才夠細）
    // 大喊（shout）：說出口那一刻整個人往上一頓、左右震幾下，0.4 秒內收掉
    const sk = a.shoutT > 0 ? a.shoutT / SHOUT_TIME : 0;
    const hk = a.hopT > 0 ? 1 - a.hopT / HOP_TIME : 0;   // 小跳：拋物線往上 5 像素再落回
    const shoutX = sk ? Math.sin(a.shoutT * 95) * 2.2 * sk : 0, shoutY = (sk ? -Math.sin((1 - sk) * Math.PI) * 3 : 0) - (hk ? Math.sin(hk * Math.PI) * 5 : 0);
    // 出拳往前衝：一下子衝出去、再慢慢收回來（前 25% 的時間衝、後面收）
    const L = a.lunge, lp = L ? L.t / L.dur : 0, lk = L ? (lp < .25 ? lp / .25 : 1 - (lp - .25) / .75) : 0;
    const lungeX = L ? (a.dir === 'left' ? -1 : 1) * L.amt * lk : 0, lungeY = L?.heavy ? LUNGE.sink * lk : 0;
    const tugX = a.tug ? Math.sin(state.time * 55) * .5 : 0;   // 被扯呆毛：一下一下往上拉，還會微微抖
    const [knockX, knockY] = knockOffset(a);   // 敲玻璃：往面向的方向輕輕碰一下
    const [coughX, coughY] = coughOffset(a);   // 咳嗽：一下一下往前頓、往下沉
    const floatY = Number(a.float) ? Math.sin(state.time * 2.2) * Number(a.float) : 0;   // 漂浮（角色欄位 float＝上下飄幾像素，例如妖精的光球）
    // 倒 8 字飛行（角色欄位 fly8: [左右寬幾格, 上下高幾格, 繞一圈幾秒]）：繞著原本的位置畫一個橫躺的 8（∞），例如夢04-3 的妖精
    const f8 = Array.isArray(a.fly8) ? a.fly8 : null, f8w = f8 ? (Number(f8[2]) > 0 ? Math.PI * 2 / Number(f8[2]) : 0) : 0;
    const fly8X = f8 ? Math.sin(state.time * f8w) * (Number(f8[0]) || 0) / 2 * CELL : 0, fly8Y = f8 ? Math.sin(state.time * f8w * 2) * (Number(f8[1]) || 0) / 2 * CELL : 0;
    const worldT = ctx.getTransform();   // 還沒移到角色身上的座標（床上那一小塊腐蝕要照地圖位置畫）
    ctx.translate(Math.round(a.x + kick + lungeX + bagSlide(a)) + shiver + shoutX + zap + tugX + knockX + coughX + fly8X, a.y - size / 2 + 18 + breath + shoutY + lungeY - tugLift(a) + knockY + coughY + floatY + fly8Y);
    if (a.sitting?.rotation) ctx.rotate(a.sitting.rotation * Math.PI / 180);
    if (img === fistImg && a.dir === 'left') ctx.scale(-1, 1);   // 出拳圖只有朝右的，朝左就翻過來
    // 單張圖：照原本比例、跟人一樣高；imageScale＝照原圖像素大小畫（1＝跟角色同一個比例，例如擔架），底部對齊腳底
    const nat = a.set.single && Number(a.imageScale) > 0 ? Number(a.imageScale) * size / 64 : 0;
    const w = nat ? img.naturalWidth * nat : a.set.single ? size * img.naturalWidth / img.naturalHeight : size, hgt = nat ? img.naturalHeight * nat : size;
    if (a.bag && a.swA && img.naturalHeight) {   // 沙包：支點以下（底座）不動，以上繞著支點斜過去
      const k = w / img.naturalWidth, [px, py] = a.bag.pivot, iw = img.naturalWidth, ih = img.naturalHeight, top = size / 2 - hgt;
      ctx.drawImage(img, 0, py, iw, ih - py, -w / 2, top + py * k, w, (ih - py) * k);
      ctx.save(); ctx.translate(-w / 2 + px * k, top + py * k); ctx.rotate(a.swA);
      ctx.drawImage(img, 0, 0, iw, py + 1, -px * k, -py * k, w, (py + 1) * k); ctx.restore();   // 多畫一像素蓋住接縫
    } else {
      if (!a.set.single) drawEquip(a, size, 'behind');
      ctx.drawImage(img, -w / 2, size / 2 - hgt, w, hgt);
      // 被綁著（角色欄位 tied、每頁 tie）：繩子／束縛帶的圖跟角色圖一樣是 64×64，一格一格對齊身體疊上去；只有面向前面時畫
      // 束縛帶（tied: "strap"）是綁在床上的：圖 80×96，比角色寬，跟直向床一樣寬，上緣對齊角色圖、左右置中（tools/draw-restraint.py）
      // 躺在床上、只冒一小塊腐蝕的人（corrode: 'spot'）：那一塊畫在身上（被單上）、束縛帶下面，不然會被身體擋住
      if (a.corrode === 'spot' && a.sitting?.bed && typeof StoryFx !== 'undefined') { ctx.save(); ctx.setTransform(worldT); StoryFx.drawMarks(ctx, a, 'spot'); ctx.restore(); }
      const tieImg = a.tied === 'strap' ? strapImg() : ropeImg();
      if (a.tied && !a.set.single && a.dir === 'front' && readyImage(tieImg)) {
        const k = size / 64; ctx.drawImage(tieImg, -tieImg.naturalWidth * k / 2, -size / 2, tieImg.naturalWidth * k, tieImg.naturalHeight * k);
      }
      if (!a.set.single) drawEquip(a, size, 'front');
    }
    drawPartyProps(a, size);
    // 手上拿的東西（carry＝圖片）：畫在身體前面、腰的高度；背對鏡頭時被身體擋住
    // 背對鏡頭：小道具（紙袋、紅豆餅…）拿在身體旁邊照樣畫；大東西（遺物箱…）被身體擋住不畫
    const img0 = a.carry && imageOnce(a.carry), isSmall = readyImage(img0) && Math.max(img0.naturalWidth, img0.naturalHeight) <= SMALL_CARRY;
    const held = a.carry && (a.dir !== 'back' || isSmall) && img0;
    const small = readyImage(held) && isSmall;
    // carrySideDx：面向左右（側面）時，拿著的東西往前（正）／往身體這邊（負）挪幾像素（角色圖的像素）；面向左邊會自動左右對調
    const sideDx = (a.dir === 'right' ? 1 : a.dir === 'left' ? -1 : 0) * (Number(a.carrySideDx) || 0);
    const sideDy = a.dir === 'right' || a.dir === 'left' ? Number(a.carrySideDy) || 0 : 0;   // carrySideDy：面向左右時，拿著的東西再往下（正）／往上（負）幾像素
    const sitDx = a.sitting ? Number(a.carrySitDx) || 0 : 0;   // carrySitDx：坐著時拿的東西往左（負）／往右（正）挪幾像素；站起來走路就回到原本的位置
    // 有方向的道具（杯子把手…）：原圖是面向左邊時的樣子，角色面向右邊就水平翻轉（新的有方向道具加進 CARRY_MIRROR）
    const mirror = a.dir === 'right' && CARRY_MIRROR.some(f => String(a.carry).endsWith(f)) && readyImage(held);
    if (mirror) { ctx.save(); ctx.scale(-1, 1); }
    const flipX = mirror ? -1 : 1;
    // carryFlipY：拿著的東西上下翻轉（角色欄位，例如溫特拿指虎）：以那張圖自己的中心點翻，位置不變
    const flipY = a.carryFlipY && readyImage(held);
    const drawHeld = (x, y, w, h) => {
      if (!flipY) return ctx.drawImage(held, x, y, w, h);
      ctx.save(); ctx.translate(0, y + h / 2); ctx.scale(1, -1); ctx.drawImage(held, x, -h / 2, w, h); ctx.restore();
    };
    if (small) {   // 小道具（紅豆餅、紙袋…）：照原圖大小拿在手邊，位置跟劇情（改）的「手上」一樣（js/story-kai.js 的 HOLD_AT）
      const k = size / 64, [dx, dy] = HAND_AT[a.dir] || HAND_AT.front, hw = held.naturalWidth * k, hh = held.naturalHeight * k;
      drawHeld(Math.round(flipX * (dx + sitDx + sideDx) * k - hw / 2), Math.round(size / 2 - 18 + (dy + (Number(a.carryDy) || 0) + sideDy) * k - hh / 2), hw, hh);   // 畫布原點在身體中間，腳底在 size/2-18 的地方
    } else if (readyImage(held)) {
      const k = size / 64 * Math.min(1, 24 / Math.max(held.naturalWidth, held.naturalHeight)), hw = held.naturalWidth * k, hh = held.naturalHeight * k;   // 太大的圖（急救包）縮到手拿得住
      drawHeld(Math.round(-hw / 2 + flipX * ((a.dir === 'left' ? -6 : a.dir === 'right' ? 6 : 0) * k + sitDx + sideDx * size / 64)), Math.round(size * .14 + (Number(a.carryDy) || 0) + sideDy * size / 64), hw, hh);   // carryDy：拿著的東西往上（負）／往下（正）幾像素
    }
    if (mirror) ctx.restore();
    ctx.restore();
    if (a.leak) drawSand(a);
    if (a.hits?.length) drawHits(a);
    // 雷德揮擊時手上的斧頭（跟遊戲一樣：fire_axe_01，衝撞那一下只用盾不拿斧）
    if (a.meleeSwing && !a.meleeSwing.ram && a.sprite === 'red_B' && typeof drawSwingWeapon === 'function' && typeof redAxeImg !== 'undefined') {
      ctx.save(); if (a.charred) ctx.filter = 'brightness(.5) saturate(.55) contrast(1.15)'; drawSwingWeapon(a, redAxeImg, 21, 32, 22); ctx.restore();
    }
  }
  function lights() {
    // 只取地圖實際放置的燈；不加入普通戰鬥地圖的預設營地底排光或玩家裝備光。
    // 探照燈、露營燈（半徑在 LIGHT.buildings）：圖層格子和大圖章都算，算法跟 js/lighting.js 的發光建築一樣
    const out = [], seen = new Set();
    const add = (t, c, r, w, h, ox = 0, oy = 0) => {
      if (!isMapObstacleTile(t)) return;
      const type = mapObstacleSpec(t).type, rad = LIGHT.buildings[type]; if (!rad) return;
      const key = type + '@' + c + ',' + r; if (seen.has(key)) return;   // 同一格不同圖層各放一盞：跟遊戲一樣只算一盞
      seen.add(key);
      const x = (c + w / 2) * CELL + ox;
      out.push({ x, y: (r + h / 2) * CELL + oy, visualX: x, visualY: (r + Math.min(.38, h * .3)) * CELL + oy + 10,
        r: rad, warm: true, single: type === 'camping_lights', phase: c * 7 + r * 13 });
    };
    for (const layer of Object.values(MAP.layers || {})) for (const [key, id] of Object.entries(layer)) {
      const t = mapTileById(id); if (!t) continue;
      const [c, r] = key.split(',').map(Number); add(t, c, r, mapTileW(t), mapTileH(t));
    }
    for (const s of MAP.stamps || []) { const t = mapTileById(s.id); if (t) add(t, s.c, s.r, mapStampW(s, t), mapStampH(s, t), s.ox || 0, s.oy || 0); }
    // 劇情自己加的光（劇情設定 lights: [[欄, 列, 半徑格數], …]）：地圖上沒有燈、但演出要看得到的地方；只照亮，不畫燈頭光暈
    // 第 4 個＝光的顏色（'#ffb347' 這種；空白＝白光，只照亮不上色）、第 5 個＝上色多濃（0～1，空白＝0.5）
    // 第 6 個＝光怎麼疊上去（BLENDS 裡的名字，空白＝濾色）
    // 第 7 個＝慢慢一明一暗（緊急照明燈）：填幾秒一次，空白／0＝不閃；明暗的幅度在 LIGHT_PULSE
    for (const [c, r, rad, color, tint, blend, pulse] of state?.cfg.lights || []) out.push({ x: c * CELL, y: r * CELL, r: (Number(rad) || 4) * CELL, warm: false, phase: 0,
      tint: hexRgb(color), tintAmount: tint === undefined || tint === null || tint === '' ? .5 : Number(tint), blend: BLENDS[blend] ? blend : 'screen',
      pulse: Number(pulse) > 0 ? Number(pulse) : 0, pulseAt: (c * 7 + r * 13) % 10 });
    return out;
  }
  // 緊急照明燈一明一暗：暗的時候照亮範圍縮成 range 倍、顏色淡成 tint 倍
  const LIGHT_PULSE = { range: .72, tint: .45 };
  function pulsedLights(list) {
    const t = state?.time || 0;
    return list.map(l => {
      if (!l.pulse) return l;
      const k = .5 + .5 * Math.sin((t + l.pulseAt) / l.pulse * Math.PI * 2);   // 1＝最亮、0＝最暗
      return { ...l, r: l.r * (LIGHT_PULSE.range + (1 - LIGHT_PULSE.range) * k), tintAmount: l.tintAmount * (LIGHT_PULSE.tint + (1 - LIGHT_PULSE.tint) * k) };
    });
  }
  // 有顏色的劇情燈：黑幕蓋完後，在燈的範圍疊一層那個顏色的光（中間濃、往外淡掉）
  function drawLightTint() {
    if (!LIGHT.enabled) return;
    ctx.save();
    for (const l of lightsCache) {
      if (!l.tint || !(l.tintAmount > 0)) continue;
      ctx.globalCompositeOperation = l.blend || 'screen';
      const [r, g, b] = l.tint, a = Math.min(1, l.tintAmount), grad = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      grad.addColorStop(0, `rgba(${r},${g},${b},${a * .6})`); grad.addColorStop(.45, `rgba(${r},${g},${b},${a * .32})`); grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad; ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    ctx.restore();
  }
  // 色彩增值的四周壓暗：畫在遊戲畫面上（螢幕座標），中間不動、往四周越乘越暗
  function drawVignetteMultiply() {
    const sd = LIGHT.storyDark, k = Math.max(0, Math.min(1, Number(state.cfg.vignette) || 0));
    if (!sd?.mode || !k) return;
    const [r, g, b] = sd.rgb, w = cv.width, hh = cv.height, mix = a => `rgb(${Math.round(255 - (255 - r) * a)},${Math.round(255 - (255 - g) * a)},${Math.round(255 - (255 - b) * a)})`;   // a＝離白色多遠（乘白色＝不變）
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply';
    ctx.translate(w / 2, hh * .46); ctx.scale(w * .58 / (hh * .56), 1);   // 橢圓：跟原本網頁那層的形狀一樣
    const R = hh * .56 / .78, grad = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    grad.addColorStop(.25 * .78, mix(0)); grad.addColorStop(.52 * .78, mix(.5 * k)); grad.addColorStop(.78, mix(.85 * k)); grad.addColorStop(1, mix(k));
    ctx.fillStyle = grad; ctx.fillRect(-w * 2, -hh * 2, w * 4, hh * 4); ctx.restore();
  }
  function drawScene() {
    if (!state) return;
    // 會閃的日光燈（js/flicker-light.js）只在亮著時算光；有開電源的電燈（js/powered-lights.js）也算
    lightsCache = [...pulsedLights(state.lights), ...(typeof flickerLightSources === 'function' ? flickerLightSources() : []), ...(typeof poweredLightSources === 'function' ? poweredLightSources() : []),
      ...(typeof StoryWalk !== 'undefined' ? StoryWalk.lights(state.actors) : [])];   // 角色的手電筒、自由行動時亮起來的壁燈
    computeLightField(); computeFlashField();   // 槍口火光會暫時照亮黑暗
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.save();
    ctx.scale(VIEW_SCALE, VIEW_SCALE); ctx.translate(-cam.x, -cam.y); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(cam.x, cam.y, viewW(), viewH());
    drawMapGround(ctx);
    if (typeof drawScorchMarks === 'function') drawScorchMarks(ctx);   // 雷擊焦痕
    if (typeof StoryFx !== 'undefined') StoryFx.drawMarks(ctx);   // 腐蝕的痕跡（角色欄位 corrode）：畫在地上、人的下面
    if (state.blood) drawFloorBlood(state.blood);   // 地上的血滴：畫在地上、人的下面
    for (const d of [state.door, state.brokenDoor]) if (d && !d.panels.frame) drawDoor(d);   // 自動門畫在地面這層：從門裡走出來、走進去的人都在門前面
    const sortables = []; collectMapOccluders(ctx, sortables);
    for (const d of [state.door, state.brokenDoor]) if (d?.panels.frame) {   // 連牆一起畫的門（收容觀察室）：照門的下緣跟人排前後——房間裡的人被牆擋住、門外的人在牆前面
      const s = d.stamp, t = mapTileById(s.id);
      if (t) sortables.push({ y: s.r * CELL + (s.oy || 0) + mapTileH(t) * CELL, draw: () => drawDoor(d) });
    }
    // 電梯（關著／開著／開關門動畫，js/maploader.js）：排在它後面那面牆的前面、站在電梯門口的人後面
    // 站在電梯裡的人（腳在電梯圖範圍內）：跟電梯一起畫——電梯開著＝本體 → 人 → 滑動中的門片（人在門片裡面、電梯上面）；關著＝人被門擋住
    const inLift = new Set();
    if (typeof drawElevators === 'function') for (const s of elevatorStamps()) {
      const t = mapTileById(s.id), x0 = s.c * CELL + (s.ox || 0), y0 = s.r * CELL + (s.oy || 0), x1 = x0 + mapTileW(t) * CELL, y1 = y0 + mapTileH(t) * CELL;
      const inside = state.actors.filter(a => !a.hidden && !a.onTop && !a.sitting && a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1);
      inside.forEach(a => inLift.add(a));
      sortables.push({ y: y1 + 8, draw: () => {
        if (!inside.length) { drawElevators(ctx, s); return; }
        if (!elevatorIsOpen(s)) { inside.forEach(drawActor); drawElevators(ctx, s); return; }
        drawElevators(ctx, s, 'base'); inside.forEach(drawActor); drawElevators(ctx, s, 'doors');
      } });
    }
    // 躺在床上、身上會腐蝕的人（corrode）：腐蝕痕跡跟著人一起畫在床上（床單被腐蝕），不然會被床蓋住
    const bedMarks = a => { if (a.corrode && a.sitting?.bed && typeof StoryFx !== 'undefined') StoryFx.drawMarks(ctx, a, a.corrode === 'spot' ? 'marks' : undefined); };
    for (const a of state.actors) if (!a.hidden && !a.onTop && !inLift.has(a)) sortables.push({ y: a.sitting ? seatDrawY(a.sitting) : a.y + 17, draw: () => { bedMarks(a); drawActor(a); } });
    for (const a of state.actors) if (a.tray && !a.hidden) pushActorTray(a, sortables);
    const drawFried = e => {   // 被雷劈：焦黑；倒下時以腳底為軸往後轉 90 度，躺在地上
      const k = Math.max(0, Math.min(1, (e.friedT - THUNDER.fry) / THUNDER.fall)), fy = e.y + 13;
      ctx.save(); ctx.filter = 'brightness(.25) contrast(1.4)';
      if (k > 0) { ctx.translate(e.x, fy); ctx.rotate(e.fallDir * Math.PI / 2 * k * k); ctx.translate(-e.x, -fy); }
      drawEnemy(e); ctx.restore();
    };
    for (const e of state.monsters) if (!e.gone) sortables.push({ y: e.y + 13, draw: () => e.fried ? drawFried(e) : drawEnemy(e) });
    sortables.sort((a, b) => a.y - b.y).forEach(s => s.draw());
    drawMapTop(ctx);
    for (const a of state.actors) if (!a.hidden && a.onTop) drawActor(a);   // onTop：放在桌面上的東西（零食…）。桌面屬於地圖上層、會蓋住所有人，所以這些要等桌面畫完才畫
    if (typeof StoryAmbient !== 'undefined') StoryAmbient.draw(ctx);   // 冒蒸氣（鍋子、湯碗）：畫在桌面、桌上的東西上面
    drawWorldEffects();
    if (typeof StoryWalk !== 'undefined') StoryWalk.drawFog(ctx);   // 濃霧（自由行動）：畫在黑幕前面，暗處也看得到霧
    drawDarkness();
    drawLightTint();
    if (!LIGHT.enabled && typeof StoryWalk !== 'undefined') StoryWalk.drawLampGlow(ctx);   // 沒開黑幕：亮起來的壁燈直接疊光暈（開黑幕時燈光由上面的 drawDarkness 畫）
    if (typeof StoryFx !== 'undefined') StoryFx.draw(ctx, state.actors, PLAYER.drawSize);   // 湖面閃爍、黑霧、角色身上的黑霧：畫在黑幕上面，暗處也看得到
    for (const a of state.actors) { drawTug(a); drawBubble(a); drawEmote(a); }   // 扯呆毛的手、泡泡框、頭上的情緒符號：蓋在地圖上層、黑幕上面，不會被櫃子擋住、暗處也看得到
    drawParty();   // 拉炮噴出來的、天上飄的彩帶：蓋在桌子、角色上面，也畫在黑幕上面（燈暗時彩帶照樣看得到）
    if (typeof drawPoweredLights === 'function') drawPoweredLights(ctx);
    if (typeof drawFlickerLights === 'function') drawFlickerLights(ctx);   // 日光燈的光暈、電弧（畫在黑幕上面）
    if (typeof drawTextEffects === 'function') drawTextEffects();   // flash() 的提示字（「被吃掉了！」），跟遊戲一樣畫在黑幕上面
    if (typeof StoryWalk !== 'undefined' && !state.walkTalk && typeof drawInteractPrompt === 'function') { const p = StoryWalk.prompt(); if (p) drawInteractPrompt(p.x, p.top, p.text); }   // 自由行動：走近門會出現「開門」提示（跟遊戲同一個提示框）
    if (typeof StoryWalk !== 'undefined') StoryWalk.drawVeil(ctx, cam.x, cam.y, viewW(), viewH());   // 走進濃霧深處：整個畫面被霧蓋住
    ctx.restore();
    drawVignetteMultiply();
    if (typeof StoryWarp !== 'undefined') StoryWarp.apply(ctx, cv);   // 畫面扭曲：拿畫好的畫面來扭、疊流動紋路（js/story-warp.js）
  }
  // ---- 餐盤（角色欄位 tray: true）----
  // 坐在餐桌前：餐盤放在面前的桌上；站起來走路：端在手上一起帶走。畫法、擺的位置都直接用餐廳吃飯的程式（js/meal.js），跟遊戲裡看到的一樣
  function pushActorTray(a, list) {
    if (typeof drawMealTray !== 'function') return;
    const tray = a.trayObj || (a.trayObj = mealSampleTray(state.actors.indexOf(a)));
    const faded = fn => () => { ctx.save(); ctx.globalAlpha *= a.alpha ?? 1; fn(); ctx.restore(); };   // 人淡入、淡出時餐盤跟著
    const seat = a.sitting;
    if (seat && !seat.bed) {
      if (a.traySeat !== seat) {   // 桌上的位置算一次就好（換座位才重算）
        const off = MEAL.trayOnTable[seat.dir] || MEAL.trayOnTable.back;
        a.traySeat = seat; a.trayPos = trayPosForSeat(seat) || { x: seat.x + off[0], y: seat.y + off[1], sortY: seat.y + off[1] + 12 };   // 面前沒有餐桌：照坐的方向放
      }
      const t = { ...tray, ...a.trayPos, turn: seat.dir === 'left' || seat.dir === 'right', mirror: seat.dir === 'left', flip: seat.dir === 'front' };
      list.push({ y: t.sortY, draw: faded(() => { drawTableTray(t); drawPropsOverTray(t); }) });
    } else if (!seat) {   // 端在胸前（往左、右走時偏到那一邊）；背對鏡頭時被身體擋住
      list.push({ y: a.y + (a.dir === 'back' ? 15 : 17.2), draw: faded(() => drawMealTray(ctx, a.x + (a.dir === 'left' ? -9 : a.dir === 'right' ? 9 : 0), a.y + MEAL.carryY, tray, .75)) });
    }
  }
  function leave() {
    if (ui) { el('storyChoices').hidden = true; }
    if (ui) showCard(null);
    stopBgm(0); clearInput(); state = null; updateSteps();
    if (typeof StoryAmbient !== 'undefined') StoryAmbient.stop();   // 循環音效停掉、蒸氣清掉、換過的物件圖換回來
    if (typeof StoryWalk !== 'undefined') StoryWalk.reset();
    if (typeof StoryDrift !== 'undefined') StoryDrift.reset();
    if (typeof StoryWarp !== 'undefined') StoryWarp.reset();
    el('dialogueNext')?.classList.remove('story-glow'); el('storyWalkHint')?.classList.remove('on');   // 自由行動的提示也收掉
    document.body.classList.remove('story-scene');
    if (ui) ui.hidden = true;
    if (box()) { box().classList.add('hidden'); box().classList.remove('story-narration', 'story-sweat', 'story-loud', 'story-gloom', 'story-flip', 'story-anger'); el('dialogueText').style.fontSize = ''; el('dialoguePortrait').style.filter = ''; }
  }
  function exit() {
    if (resume && skipToChoice()) return;   // 選項還沒選：先跳到選項
    if (resume) { backToGame(); return; }   // 從記憶之門進來的：回到門前
    // 預覽回到一般入口，由原有存檔恢復；不把回憶中的人物寫回隊伍。
    location.href = location.pathname;
  }
  // ---- 從遊戲裡進入回憶（js/memory-doors.js）----
  // 先把目前的地圖、戰場（G）、牆、門、電源、電梯整份記下來，換到劇情地圖播放；看完換回原地圖、把記下來的放回去，
  // 就像什麼都沒發生（做法跟 js/combat-progress.js 接續作戰一樣，只是放在記憶體裡）。
  function playFromGame(id, onDone) {
    const scene = scenes()[id], index = scene ? mapList().findIndex(m => m.id === scene.map) : -1;
    if (index < 0) return false;
    resume = { index: MAP_INDEX, G, walls: mapWalls, doors: mapDoors, doorWalls: doorAddedWalls, offsets: mapSolidOffsets,
      power: new Set(mapPowerOn), elevator: openElevatorStamp, onDone };
    forcedId = id; chainHead = null; carryBgm = null;
    clearInput();
    MAP_INDEX = index; initMap();   // window.STORY_MODE 會在這裡打開
    start();
    return true;
  }
  function backToGame() {
    const r = resume; if (!r) return;
    const outcome = state?.outcome || null;   // 選項選了什麼（沒選就跳過劇情＝null）
    leave(); forcedId = null; resume = null; chainHead = null; carryBgm = null;
    MAP_INDEX = r.index; initMap();
    G = r.G; mapWalls = r.walls; mapDoors = r.doors; doorAddedWalls = r.doorWalls; mapSolidOffsets = r.offsets;
    poweredMap = MAP; mapPowerOn = r.power; openElevatorStamp = r.elevator;
    occCache = null; occCacheFor = null;
    reclaimAddedWalls();   // 可炸牆、閘門、置物箱加的擋路格：劇情地圖換掉了清單，照換回來的牆重新認（js/combat-progress.js）
    computeFlow(); updateCamera(); updateHUD();
    r.onDone?.(outcome);
  }
  function action(name) { if (name === 'opening') { wakeSound(); return; } if (name.startsWith('choose:')) { choose(Number(name.slice(7))); return; } if (name === 'exit') exit(); else if (name === 'replay') replay(); else if (name === 'next') next(); }
  // 最早註冊的 capture 擋住所有遊戲快捷鍵與滑鼠操作。只接受劇情介面的動作。
  // 擋住之後 js/sfx.js 收不到「第一次按鍵／點擊」，所以這裡替它喚醒音效引擎
  const wakeSound = () => {
    if (state?.waitingForSound) {
      state.waitingForSound = false; el('storyAudioStart').hidden = true; startBgm();
    }
    if (typeof SFX !== 'undefined') SFX.unlock?.();
    if (typeof MUSIC !== 'undefined') MUSIC.unlock?.();         // 戰鬥地圖音樂（劇情勾了 battleAudio 才會用到，js/music.js）
    if (typeof Ambience !== 'undefined') Ambience.unlock?.();   // 環境白噪音（js/ambience.js）
    if (typeof humAudio !== 'undefined' && humAudio && humAudio.ctx.state === 'suspended') humAudio.ctx.resume();   // 日光燈嗡嗡聲（js/flicker-light.js）
    if (bgm && bgm.paused) bgm.play().catch(() => {});   // 劇情自動開始時瀏覽器還不准出聲：第一次按鍵／點擊再開始播 BGM
  };
  window.addEventListener('keydown', e => {
    if (!active()) return;
    wakeSound();
    if (['F5', 'F9', 'F12'].includes(e.key) || ((e.ctrlKey || e.metaKey) && ['r', 'l', 'w'].includes(e.key.toLowerCase()))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (state?.playing && typeof StoryWalk !== 'undefined' && StoryWalk.active()) {   // 自由行動：方向鍵走路、Space 開門／關掉自言自語
      if (StoryWalk.key(e, true)) return;
      if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { if (state.walkTalk) closeWalkTalk(); else if (StoryWalk.interact()) walkDone(); } return; }
    }
    if (e.repeat) return;
    if (e.key === 'Tab') {
      const buttons = [...(ui?.querySelectorAll('button') || [])].filter(b => b.getClientRects().length);
      const i = buttons.indexOf(document.activeElement);
      buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
    } else if (state?.choosing && /^[1-9]$/.test(e.key)) {
      choose(Number(e.key) - 1);
    } else if (e.key === ' ' || e.key === 'Enter') {
      const button = document.activeElement?.closest('[data-story-action]');
      if (button && button.getClientRects().length) action(button.dataset.storyAction);
      else if (state?.playing) next(); else if (!state?.ended) start();
    }
  }, true);
  window.addEventListener('keyup', e => { if (typeof StoryWalk !== 'undefined') StoryWalk.key(e, false); if (active()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'contextmenu', 'wheel', 'dblclick', 'touchstart']) {
    window.addEventListener(type, e => { if (active()) wakeSound(); if (active() && el('wrap')?.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  }
  window.addEventListener('click', e => {
    if (!active()) return;
    const button = e.target.closest('[data-story-action]');
    if (button) { e.preventDefault(); e.stopImmediatePropagation(); action(button.dataset.storyAction); }
    else if (state?.playing && el('wrap')?.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); next(); }
  }, true);
  // 劇情裡沒有玩家：要算「離聲音多遠」的地方（日光燈嗡嗡聲）改用鏡頭中心
  const listener = () => state && { x: cam.x + viewW() / 2, y: cam.y + viewH() * .42 };
  // battleAudio：劇情設定勾了「播戰鬥地圖的音樂和白噪音」→ js/music.js、js/ambience.js 看到這個就照戰鬥地圖那樣播（檔案、音量都是音效編輯器那一份）
  const battleAudio = () => !!(state && state.cfg.battleAudio && window.STORY_MODE);
  return { BLENDS, config, previewScene, active, prepare, start, tick, draw: drawScene, drawEmote, leave, listener, playFromGame, ownsStamp, battleAudio, debug: () => state };   // debug：測試時在主控台看播放狀態
})();
