let monsters = monsterCatalog(true);
let selectedId = monsters[0].id;
const listEl = document.getElementById('monsterList');
const fields = [...document.querySelectorAll('[data-field]')];
const currentMonster = () => monsters.find(monster => monster.id === selectedId) || monsters[0];
function status(text, error = false) {
  const el = document.getElementById('status');
  el.textContent = text; el.style.color = error ? '#ffb4b4' : '#84ddbd';
}
let slimeCfg = slimeSettings(true);
let bossCfg = bossSettings(true);   // BOSS 數值（data/monsters.js 的 BOSS_SETTINGS_DEFAULT）
let difficultyCfg = difficultySettings(true);   // 四段難度＋選難度畫面的文字（data/monsters.js 的 DIFFICULTY_SETTINGS_DEFAULT）
let eliteCfg = eliteSettings(true);   // 菁英體（data/monsters.js 的 ELITE_SETTINGS_DEFAULT）
let raidCfg = campRaidSettings(true);   // ⏰ 突襲營地（data/monsters.js 的 CAMP_RAID_SETTINGS_DEFAULT）
function saveMonsters() {
  try {
    localStorage.setItem(MONSTER_STORAGE_KEY, JSON.stringify(monsters));
    localStorage.setItem(SLIME_SETTINGS_STORAGE_KEY, JSON.stringify(slimeCfg));
    localStorage.setItem(BOSS_SETTINGS_STORAGE_KEY, JSON.stringify(bossCfg));
    localStorage.setItem(DIFFICULTY_STORAGE_KEY, JSON.stringify(difficultyCfg));
    localStorage.setItem(ELITE_STORAGE_KEY, JSON.stringify(eliteCfg));
    localStorage.setItem(CAMP_RAID_STORAGE_KEY, JSON.stringify(raidCfg));
    status('已自動儲存到這台瀏覽器。');
  } catch (_) { status('儲存失敗：瀏覽器暫存空間不足。', true); }
}
function previewSprite(monster) {
  const image = document.getElementById('spritePreview');
  const error = document.getElementById('spriteError');
  error.textContent = '';
  image.onload = () => { error.textContent = ''; };
  image.onerror = () => { error.textContent = '找不到圖片，請確認路徑與檔名。'; };
  image.src = monster.sprite;
}
function renderList() {
  listEl.replaceChildren();
  const term = document.getElementById('search').value.trim().toLowerCase();
  monsters.filter(monster => !term || (monster.name + ' ' + monster.id).toLowerCase().includes(term)).forEach(monster => {
    const button = document.createElement('button'); button.type = 'button';
    if (monster.id === selectedId) button.classList.add('selected');
    const image = document.createElement('img'); image.src = monster.sprite; image.alt = '';
    const label = document.createElement('span');
    const name = document.createElement('b'); name.textContent = monster.name;
    const id = document.createElement('small'); id.textContent = monster.id;
    label.append(name, id); button.append(image, label);
    button.addEventListener('click', () => { selectedId = monster.id; render(); });
    listEl.append(button);
  });
  if (!listEl.children.length) listEl.textContent = '沒有符合的異質體';
}
function render() {
  const monster = currentMonster();
  selectedId = monster.id;
  document.getElementById('editingTitle').textContent = monster.name + '・資料';
  document.getElementById('f_id').value = monster.id;
  fields.forEach(input => { input.value = monster[input.dataset.field]; });
  document.getElementById('f_behavior').value = monster.behavior || '';
  document.getElementById('f_wide').checked = !!monster.wide;
  document.getElementById('f_element').value = monster.element || '';
  document.getElementById('deleteMonster').disabled = monsters.length <= 1;
  previewSprite(monster); renderList(); renderBehaviorFields(monster);
}
// 衝撞型（鳥頭人）的行為數值：欄位由 js/monster-data.js 的 CHARGER_FIELDS 產生
// 行為數值：依怪物的行為模式顯示對應欄位（欄位表在 js/monster-data.js）
const BEHAVIOR_UI = {
  burrow: { key: 'burrow', fields: () => BURROW_FIELDS, valid: c => validBurrowCfg(c), title: '🐭 鑽地出土／地底伸手',
    desc: '本體、手與地洞分層，使用程式遮罩平滑出土／縮回。生成與瞬移使用自由座標，不吸附格線；以「地洞剛出現」開始出土。本體周圍 5×5 格內可以伸手：目標在左邊用左手，右邊用右手。出手前鎖定地面並預警，可移動閃避；本體躲回去或死亡後，原地洞保留 5 秒。手的洞隨攻擊結束消失。洞口實際範圍暫時不能行走或放置建築，洞消失後恢復。' },
  charger: { key: 'charger', fields: () => CHARGER_FIELDS, valid: c => validChargerCfg(c), title: '🐦 衝撞行為',
    desc: '平時發呆、偶爾散步；玩家或哨兵進入注意範圍（中間沒有牆）就愣一下，然後直線衝過去，撞到會把人撞飛。玩家一出現就只追玩家，哨兵的嘲諷也引不走。' },
  milkfishKing: { key: 'mfKing', fields: () => MILKFISH_KING_FIELDS, valid: c => validMilkfishKingCfg(c), title: '👑 虱目魚王（BOSS）',
    desc: '守在核心旁，被叫醒後把核心吞進肚子保護。吃掉附近的建築（地雷、油箱、油桶、燈、路障…）存在肚子裡，再瞄準隊友或溫特吐出來砸人：地雷落地爆炸、油箱油桶郵筒漏油。最多同時含幾個隊友，含一陣子吐出來，隊友摔到地上受傷、頭暈。血量每掉一段就把核心吐到地上（打得到），喘完氣衝回去吞回來。上面的「攻擊玩家」是咬溫特的傷害。哪張地圖有牠寫在 js/milkfish-king.js 的 MILKFISH_KING_MAPS。' },
  shooter: { key: 'shooter', fields: () => SHOOTER_FIELDS, valid: c => validShooterCfg(c), title: '🫧 飄浮噴珍珠',
    desc: '半浮在空中慢慢移動；看到玩家或哨兵就飄到射程內，手上的珍珠閃一下後噴出珍珠，太近會往後飄。地圖上有異質核心醒著時變成生氣的紅眼圖，噴得比較快。每顆珍珠的傷害用上面的「攻擊玩家／哨兵／建築」。' },
};
function renderBehaviorFields(monster) {
  const box = document.getElementById('chargerBox'), wrap = document.getElementById('chargerFields');
  const ui = BEHAVIOR_UI[monster.behavior];
  document.getElementById('burrowPreviewBox').hidden = monster.behavior !== 'burrow';
  box.hidden = !ui;
  wrap.replaceChildren();
  if (box.hidden) return;
  document.getElementById('behaviorTitle').textContent = ui.title;
  document.getElementById('behaviorDesc').textContent = ui.desc;
  monster[ui.key] = ui.valid(monster[ui.key]);
  const cfg = () => monster[ui.key];
  for (const f of ui.fields()) {
    const label = document.createElement('label'), input = document.createElement('input');
    label.textContent = f.label;
    input.type = 'number'; input.step = f.pct ? 5 : f.step;
    input.min = f.pct ? f.min * 100 : f.min; input.max = f.pct ? f.max * 100 : f.max;
    const show = () => { input.value = f.pct ? Math.round(cfg()[f.key] * 100) : cfg()[f.key]; };
    show();
    input.title = '預設 ' + (f.pct ? Math.round(f.def * 100) + '%' : f.def);
    input.addEventListener('change', () => {
      const n = Number(input.value);
      cfg()[f.key] = f.pct ? n / 100 : n;
      monster[ui.key] = ui.valid(cfg());   // 夾在合理範圍內（發呆最長不會小於最短）
      show(); saveMonsters();
    });
    label.append(input); wrap.append(label);
  }
  if (monster.behavior === 'milkfishKing') wrap.append(cinemaButton('milkfish', '▶ 播放出場演出（從水池登場）'));   // 改完「登場：」那幾格按這個看效果
}
function newMonsterId() {
  let n = 2;
  while (monsters.some(monster => monster.id === 'monster_' + n)) n++;
  return 'monster_' + n;
}
function addMonster(copy = false) {
  const source = currentMonster();
  const monster = { ...source, id: newMonsterId(), name: copy ? source.name + '（複製）' : '新異質體' };
  if (source.charger) monster.charger = { ...source.charger };
  if (source.shooter) monster.shooter = { ...source.shooter };
  if (source.burrow) monster.burrow = { ...source.burrow };
  if (source.mfKing) monster.mfKing = { ...source.mfKing };
  monsters.push(monster); selectedId = monster.id;
  saveMonsters(); render();
  document.getElementById('f_name').focus(); document.getElementById('f_name').select();
}
document.getElementById('addMonster').addEventListener('click', () => addMonster(false));
document.getElementById('f_behavior').addEventListener('change', e => {
  const m = currentMonster();
  if (e.target.value) m.behavior = e.target.value; else delete m.behavior;
  if (m.behavior === 'burrow') {
    m.burrow = validBurrowCfg(m.burrow);
    m.art = burrowMouseArt(m);
    m.noHitSquash = true;
  }
  saveMonsters(); renderBehaviorFields(m);
});
document.getElementById('duplicateMonster').addEventListener('click', () => addMonster(true));
document.getElementById('deleteMonster').addEventListener('click', () => {
  if (monsters.length <= 1) return;
  const monster = currentMonster();
  if (!confirm('刪除「' + monster.name + '」？已選用它的地圖會改用可用的其他異質體。')) return;
  monsters = monsters.filter(item => item.id !== monster.id);
  selectedId = monsters[0].id; saveMonsters(); render();
});
document.getElementById('search').addEventListener('input', renderList);
fields.forEach(input => input.addEventListener(input.dataset.field === 'name' ? 'input' : 'change', () => {
  const monster = currentMonster(), key = input.dataset.field;
  if (input.type === 'number') {
    const min = Number(input.min) || 0;
    monster[key] = Math.max(min, Math.floor(Number(input.value) || min));
    input.value = monster[key];
  } else {
    monster[key] = input.value.trim() || (key === 'name' ? monster.id : 'images/monster/Monster_Slime.png');
  }
  saveMonsters();
  if (monster.id === 'slime') renderSlimeTable();   // 基本史萊姆變了，各種類的實際數值跟著更新
  if (key === 'name') { document.getElementById('editingTitle').textContent = monster.name + '・資料'; renderList(); }
  if (key === 'sprite') { previewSprite(monster); renderList(); }
}));
document.getElementById('f_wide').addEventListener('change', e => {   // 大體型：一格寬的門口擠不過去（js/enemy-ai.js 的 enemyWideAt）
  const monster = currentMonster();
  if (e.target.checked) monster.wide = true; else delete monster.wide;
  saveMonsters();
});
document.getElementById('f_element').addEventListener('change', e => {   // 屬性：水系＝火焰、爆炸傷害打折，雷電傷害加成並麻痺（data/balance.js 的 ELEMENT_RULES）
  const monster = currentMonster();
  if (e.target.value) monster.element = e.target.value; else delete monster.element;
  saveMonsters();
});
function exportText() {
  return '/* 怪物種類資料：由怪物編輯器匯出。地圖只記錄種類 ID 與權重。 */\n'
    + 'const MONSTERS_DEFAULT = ' + JSON.stringify(validMonsterCatalog(monsters), null, 2) + ';\n'
    + '/* 史萊姆種類（由怪物編輯器匯出）：數值是「基本史萊姆」的倍率；chance 為生成時變成這種的機率（0～1），unlockAt 為開戰幾秒後才會出現。 */\n'
    + 'const SLIME_SETTINGS_DEFAULT = ' + JSON.stringify(validSlimeSettings(slimeCfg), null, 2) + ';\n'
    + '\n/* BOSS 數值（由怪物編輯器匯出）：每隻 BOSS 程式檔裡設定的數字，遊戲開場時用這裡的蓋過去（js/monster-data.js 的 applyBossSettings）。 */\n'
    + 'const BOSS_SETTINGS_DEFAULT = ' + JSON.stringify(validBossSettings(bossCfg), null, 2) + ';\n'
    + '\n/* 四段難度（由怪物編輯器「🎚️ 難度」匯出）：每一段難度的倍率，1＝原本的數字；texts＝選難度畫面的文字。開新遊戲時選哪一段，存在玩家的存檔裡（js/monster-data.js 的 difficultyValue）。 */\n'
    + 'const DIFFICULTY_SETTINGS_DEFAULT = ' + JSON.stringify(validDifficultySettings(difficultyCfg), null, 2) + ';\n'
    + '\n/* 菁英體（由怪物編輯器「⭐ 菁英體」匯出）：一般怪物的加強版（不是 BOSS），體型更大、更慢、更痛、更耐打。\n'
    + '   all＝所有怪物共用的倍率；each＝個別怪物要改的（只寫要改的那幾項，沒寫的照 all）。\n'
    + '   chance＝核心召喚的一般怪物直接變菁英體的機率（0～1）；營地被定時突襲時，小隊裡一定有一隻菁英體當隊長（js/elite-mob.js）。 */\n'
    + 'const ELITE_SETTINGS_DEFAULT = ' + JSON.stringify(validEliteSettings(eliteCfg), null, 2) + ';\n'
    + '\n/* ⏰ 營地定時突襲（由怪物編輯器「⏰ 突襲營地」匯出）：所有開了突襲的地圖共用的數字（js/camp-raid.js）。\n'
    + '   地圖編輯器只決定哪張地圖要突襲；地圖編輯器的數字格子空白＝照這裡。欄位說明在 js/monster-data.js 的 CAMP_RAID_FIELDS。 */\n'
    + 'const CAMP_RAID_SETTINGS_DEFAULT = ' + JSON.stringify(validCampRaidSettings(raidCfg), null, 2) + ';\n';
}

// ================= 史萊姆種類 =================
// 靠機率出現的種類（巨型靠時間、小史萊姆靠分裂、一般史萊姆是預設）
const SLIME_ROLLED = new Set(['splitter', 'bomber', 'spitter']);
const SLIME_COLS = [
  { key: 'chance', step: 1, min: 0, max: 100, pct: true },
  { key: 'unlockAt', step: 5, min: 0 },
  { key: 'hpMul', step: .05, min: .05 }, { key: 'speedMul', step: .05, min: .05 },
  { key: 'dmgMul', step: .05, min: 0 }, { key: 'rewardMul', step: .05, min: 0 },
  { key: 'scale', step: .05, min: .2 }, { key: 'hue', step: 5, min: -180, max: 180 },
];
const slimeBody = document.querySelector('#slimeTable tbody');
function slimeBase() { return monsters.find(m => m.id === 'slime') || monsters[0]; }
function slimeActualText(v) {
  const b = slimeBase(), r = n => Math.round(n);
  return `血量 ${r(b.hp * v.hpMul)}・速度 ${r(b.speed * v.speedMul)}<br>攻擊 玩家 ${r(b.playerDamage * v.dmgMul)}／哨兵 ${r(b.sentryDamage * v.dmgMul)}／建築 ${r(b.buildingDamage * v.dmgMul)}<br>獎勵 經費 ${r(b.reward * v.rewardMul)}・結晶 ${r(b.crystals * v.rewardMul)}`;
}
function slimeThumb(img, v) {
  const b = slimeBase(), k = Math.min(1.2, .9 * v.scale);
  img.src = b.sprite; img.style.width = Math.round((b.width || 42) * k) + 'px'; img.style.height = Math.round((b.height || 33) * k) + 'px';
  img.style.filter = v.hue ? `hue-rotate(${v.hue}deg) saturate(1.35)` : '';
}
function renderSlimeTable() {
  slimeBody.replaceChildren();
  for (const v of slimeCfg.variants) {
    const tr = document.createElement('tr');
    const thumbTd = document.createElement('td'), thumb = document.createElement('div'), img = new Image();
    thumb.className = 'slime-thumb'; thumb.append(img); thumbTd.append(thumb); slimeThumb(img, v);
    const nameTd = document.createElement('td'), name = document.createElement('input');
    name.className = 'name'; name.value = v.name; name.maxLength = 40;
    name.addEventListener('input', () => { v.name = name.value.trim() || v.id; saveMonsters(); });
    nameTd.append(name); tr.append(thumbTd, nameTd);
    const actual = document.createElement('td'); actual.className = 'actual'; actual.innerHTML = slimeActualText(v);
    for (const col of SLIME_COLS) {
      const td = document.createElement('td');
      if ((col.key === 'chance' || col.key === 'unlockAt') && !SLIME_ROLLED.has(v.id)) {
        td.className = 'na'; td.textContent = v.id === 'giant' ? '依下方時間' : v.id === 'mini' ? '分裂時出現' : '預設';
      } else if (v.id === 'normal' && col.key !== 'hue') {
        td.className = 'na'; td.textContent = '1';   // 一般史萊姆就是基準，倍率固定 1
      } else {
        const input = document.createElement('input'); input.type = 'number'; input.step = col.step; input.min = col.min;
        if (col.max != null) input.max = col.max;
        const show = () => { input.value = col.pct ? Math.round(v[col.key] * 1000) / 10 : v[col.key]; };
        show();
        input.addEventListener('change', () => {
          let n = Number(input.value); if (!Number.isFinite(n)) n = col.min;
          v[col.key] = col.pct ? n / 100 : n;
          slimeCfg = validSlimeSettings(slimeCfg);   // 夾在合理範圍內
          Object.assign(v, slimeCfg.variants.find(x => x.id === v.id));
          slimeCfg.variants[slimeCfg.variants.findIndex(x => x.id === v.id)] = v;
          show(); actual.innerHTML = slimeActualText(v); slimeThumb(img, v); saveMonsters();
        });
        td.append(input);
      }
      tr.append(td);
    }
    tr.append(actual); slimeBody.append(tr);
  }
  document.getElementById('g_first').value = slimeCfg.giant.first;
  document.getElementById('g_every').value = slimeCfg.giant.every;
}
for (const key of ['first', 'every']) document.getElementById('g_' + key).addEventListener('change', e => {
  slimeCfg.giant[key] = Number(e.target.value); slimeCfg = validSlimeSettings(slimeCfg);
  e.target.value = slimeCfg.giant[key]; saveMonsters(); renderSlimeTable();
});
document.getElementById('exportMonsters').addEventListener('click', () => {
  const content = exportText();
  document.getElementById('exportOut').value = content;
  const url = URL.createObjectURL(new Blob([content], { type: 'text/javascript' }));
  const link = document.createElement('a'); link.href = url; link.download = 'monsters.js'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status('已下載 monsters.js。將它放到遊戲的 data 資料夾，正式遊戲就會使用新設定。');
});
document.getElementById('previewMonster').addEventListener('click', () => {
  saveMonsters();
  const query = new URLSearchParams({ previewMonsters: '1', monsterPreview: '1', monsterId: currentMonster().id, difficulty: difficultyPreviewId() });
  window.open('塔防原型.html?' + query, 'single_monster_preview');
  status('已開啟單隻測試場：可移動閃避、射擊；不會寫入正式存檔，也不改地圖配置。');
});
document.getElementById('previewGame').addEventListener('click', () => {
  saveMonsters(); window.open('塔防原型.html?previewMonsters=1&difficulty=' + difficultyPreviewId(), 'monster_preview');
  status('已開啟使用瀏覽器暫存怪物設定的遊戲預覽（難度：' + DIFFICULTY_LEVELS.find(l => l.id === difficultyPreviewId()).name + '）。');
});
document.getElementById('resetMonsters').addEventListener('click', () => {
  if (!confirm('丟棄這台瀏覽器裡尚未匯出的怪物設定，重新載入 data/monsters.js？')) return;
  localStorage.removeItem(MONSTER_STORAGE_KEY); localStorage.removeItem(SLIME_SETTINGS_STORAGE_KEY); localStorage.removeItem(BOSS_SETTINGS_STORAGE_KEY); localStorage.removeItem(DIFFICULTY_STORAGE_KEY); localStorage.removeItem(ELITE_STORAGE_KEY); localStorage.removeItem(CAMP_RAID_STORAGE_KEY);
  monsters = monsterCatalog(false); selectedId = monsters[0].id; slimeCfg = slimeSettings(false); bossCfg = bossSettings(false); difficultyCfg = difficultySettings(false); eliteCfg = eliteSettings(false); raidCfg = campRaidSettings(false);
  render(); renderSlimeTable(); renderBossPanel(); renderDifficultyTable(); applyDifficultyTexts(difficultyCfg); renderDifficultyTextTable(); renderDifficultyPreviewSelect(); renderEliteTable(); renderRaidPage(); status('已從檔案重新載入。');
});
// 與遊戲共用素材、出土選圖、手部前搖；只繪圖，不寫入遊戲存檔。
const burrowPreviewImages = new Map();
let burrowPreviewStarted = performance.now();
document.getElementById('burrowPreviewMode').addEventListener('change', () => { burrowPreviewStarted = performance.now(); });
function previewBurrowImage(file) {
  if (!burrowPreviewImages.has(file)) { const img = new Image(); img.src = file; burrowPreviewImages.set(file, img); }
  return burrowPreviewImages.get(file);
}
function drawBurrowEditorPreview(now) {
  const m = currentMonster();
  if (m.behavior === 'burrow') {
    const canvas = document.getElementById('burrowAnimation'), pc = canvas.getContext('2d');
    const c = validBurrowCfg(m.burrow), art = burrowMouseArt(m), mode = document.getElementById('burrowPreviewMode').value;
    const t = (now - burrowPreviewStarted) / 1000, handDuration = c.windup + c.handRise + c.handHold + .22;
    let phase = 'idle', age = t, hand = null;
    if (mode === 'emerge-half' || mode === 'sink-half') { phase = mode.split('-')[0]; age = c.emergeTime * .5; }
    else if (mode === 'emerge' || mode === 'sink') { phase = mode; age = t % (c.emergeTime + .7); }
    else if (mode === 'left' || mode === 'right') hand = { x: mode === 'left' ? 220 : 380, y: 180, age: t % (handDuration + .7), side: mode };
    else if (mode.startsWith('strike-')) { age = 1; hand = { x: mode === 'strike-left' ? 220 : 380, y: 180, age: c.windup + c.handRise + Math.min(.1, c.handHold / 2), side: mode.slice(7) }; }
    else if (mode === 'cycle') {
      const u = t % (c.emergeTime * 2 + 2.4 + handDuration * 2);
      if (u < c.emergeTime) { phase = 'emerge'; age = u; }
      else if (u < c.emergeTime + 2.4) age = u - c.emergeTime;
      else if (u < c.emergeTime + 2.4 + handDuration * 2) {
        const h = u - c.emergeTime - 2.4, left = h < handDuration;
        hand = { x: left ? 220 : 380, y: 180, side: left ? 'left' : 'right', age: h % handDuration };
      } else { phase = 'sink'; age = u - c.emergeTime - 2.4 - handDuration * 2; }
    }
    pc.clearRect(0, 0, canvas.width, canvas.height); pc.fillStyle = '#222e38'; pc.fillRect(0, 0, canvas.width, canvas.height);
    pc.strokeStyle = '#35434c'; pc.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) { pc.beginPath(); pc.moveTo(x, 0); pc.lineTo(x, canvas.height); pc.stroke(); }
    for (let y = 0; y < canvas.height; y += 40) { pc.beginPath(); pc.moveTo(0, y); pc.lineTo(canvas.width, y); pc.stroke(); }
    pc.strokeStyle = '#64c4a0'; pc.strokeRect(200, 80, 200, 200);
    if (hand && hand.age <= handDuration) {
      drawBurrowWarning(pc, hand, c);
      drawBurrowingMouseHand(pc, hand, art, c, previewBurrowImage);
    }
    drawBurrowingMouseBody(pc, { ...m, x: 300, y: 180, bm: { phase, age } }, previewBurrowImage);
    pc.fillStyle = '#e4edf3'; pc.font = '15px "Microsoft JhengHei", sans-serif';
    pc.fillText('目標在左用左手，右邊用右手', 36, 35);
    pc.fillText('綠框：本體周圍 5×5 格；離開後原地洞保留 5 秒', 36, 62);
  }
  requestAnimationFrame(drawBurrowEditorPreview);
}
requestAnimationFrame(drawBurrowEditorPreview);
// ================= 👑 BOSS 數值（含一般怪物的特殊數值）=================
// 欄位和說明來自 js/boss-fields.js（tools/build-boss-fields.py 從 BOSS 程式檔的註解產生），數字存在 bossCfg。
// 常見欄位名稱的中文（小字顯示；沒列到的就顯示原本的英文名稱）
const BOSS_KEY_ZH = {
  hp: '血量', hpMul: '血量倍率', coreHp: '核心血量', coreHpMul: '核心血量倍率', dmgMul: '攻擊倍率', atk: '攻擊倍率',
  rewardMul: '經費倍率', crystalMul: '結晶倍率', scale: '體型', speedMul: '速度倍率', speed: '速度', wakeRange: '甦醒距離',
  loseRange: '放棄距離', leash: '離原位上限', windup: '預警', cooldown: '冷卻', time: '秒數', count: '數量', radius: '半徑',
  range: '範圍', shake: '震動', every: '間隔', first: '第一次', delay: '延遲', hold: '停住', rise: '上升', sink: '縮回',
  height: '高度', life: '持續', damage: '傷害', dmg: '傷害', mul: '倍率', max: '最多', min: '最少', near: '最近', far: '最遠',
  playerDamage: '打溫特', sentryDamage: '打隊員', monsterDamage: '打怪物', chance: '機率', knockback: '擊退', dist: '距離', up: '往上',
  keepDistance: '保持距離', enrageAt: '暴怒血量', stunResist: '暈眩抗性', coreShield: '核心護盾',
  amp: '上下幅度', phase: '時間差', sway: '左右晃', pulse: '閃爍速度', alpha: '深淺', hover: '離地高度', bob: '飄動幅度', bobSpeed: '飄動速度', motes: '光點數量', moteSpeed: '光點速度',
};
let bossSel = BOSS_LIST[0].key;
const bossPick = (root, key, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), root[key]);
const bossGet = (key, path) => bossPick(bossCfg, key, path);
const bossFileVal = (key, path) => bossPick(typeof BOSS_SETTINGS_DEFAULT !== 'undefined' ? BOSS_SETTINGS_DEFAULT : {}, key, path);
function bossSet(key, path, v) {
  const parts = path.split('.'); let o = bossCfg[key];
  for (const k of parts.slice(0, -1)) o = o[k];
  o[parts[parts.length - 1]] = v;
}
function bossThumb(b) {   // 列表的圖：基準怪物的圖換成 BOSS 專用資料夾（找不到就用原圖）
  const m = monsters.find(x => x.id === b.base), src = m ? m.sprite : '';
  const img = new Image(); img.alt = '';
  if (b.thumb) { img.src = b.thumb; return img; }   // 沒有基準怪物、自己帶小圖的 BOSS（最終BOSS）
  if (!src) { img.className = 'no-art'; return img; }   // 沒有基準怪物（Smiler、異質核心、掉食物）：留空位
  img.onerror = () => { img.onerror = null; img.src = src; };
  img.src = b.artDir && src ? b.artDir + src.split('/').pop() : src;
  return img;
}
function bossListButton(img, title, note, onClick, selected) {
  const btn = document.createElement('button'); btn.type = 'button';
  if (selected) btn.classList.add('selected');
  const label = document.createElement('span'), name = document.createElement('b'), small = document.createElement('small');
  name.textContent = title; small.textContent = note; label.append(name, small);
  btn.append(img, label); btn.addEventListener('click', onClick);
  return btn;
}
// 「👑 BOSS」「🧩 特殊數值」兩個分頁共用同一個面板，列表分開：
//   👑 BOSS＝每隻 BOSS＋BOSS 共用的（出場演出、BOSS 守護的核心）
//   🧩 特殊數值＝一般怪物程式自己的招式數字＋水中怪物共用的（js/boss-fields.js 的 group，tools/build-boss-fields.py 產生）
const BOSS_SHARED_KEYS = ['BOSS_CINEMA', 'BOSS_CORE_LINK'];
const bossTabOf = b => (b.group || 'boss') === 'boss' || BOSS_SHARED_KEYS.includes(b.key) ? 'boss' : 'special';
let bossTab = 'boss';
const BOSS_TAB_TEXT = {
  boss: ['👑 BOSS', '每隻 BOSS 的血量、招式、時間、範圍都在這裡改。每一行的說明取自程式裡的註解，小字是程式裡的欄位名稱；滑鼠停在格子上可以看檔案裡原本的數字，黃框＝跟檔案不一樣。虱目魚王在「🐾 怪物」分頁裡。'],
  special: ['🧩 特殊數值', '一般怪物程式自己的招式、行為數字（自爆史萊姆的爆炸、人面蝶的粉塵、魚頭君、異質核心、掉食物…）和水中怪物共用的數字。基本血量、攻擊力在「🐾 怪物」分頁。寫著「再乘難度」的傷害，遊戲裡會再乘「🎚️ 難度」的攻擊力倍率。'],
};
function renderBossList() {
  const box = document.getElementById('bossList'); box.replaceChildren();
  const heading = text => { const h = document.createElement('div'); h.className = 'boss-group'; h.textContent = text; box.append(h); };
  const item = b => box.append(bossListButton(bossThumb(b), b.name, b.file, () => { bossSel = b.key; renderBossPanel(); }, b.key === bossSel));
  if (bossTab === 'boss') {
    BOSS_LIST.filter(b => (b.group || 'boss') === 'boss').forEach(item);
    const km = monsters.find(m => m.id === 'milkfish_king');   // 虱目魚王是怪物列表裡的一隻，點了跳過去
    if (km) {
      const img = new Image(); img.src = km.sprite; img.alt = '';
      box.append(bossListButton(img, km.name, '在「🐾 怪物」分頁（點這裡跳過去）', () => { selectedId = km.id; showEditorTab('monsters'); render(); }, false));
    }
    heading('🔧 BOSS 共用');
    BOSS_LIST.filter(b => BOSS_SHARED_KEYS.includes(b.key)).forEach(item);
  } else {
    heading('🐾 一般怪物');
    BOSS_LIST.filter(b => b.group === 'monster').forEach(item);
    heading('🌊 水中怪物共用');
    BOSS_LIST.filter(b => b.group === 'shared' && !BOSS_SHARED_KEYS.includes(b.key)).forEach(item);
  }
}
const bossRowText = r => (r.t + ' ' + r.k.map(([p, c]) => p + ' ' + c + ' ' + (BOSS_KEY_ZH[p.split('.').pop()] || '')).join(' ')).toLowerCase();
function renderBossFields() {
  const b = BOSS_LIST.find(x => x.key === bossSel), wrap = document.getElementById('bossFields');
  const term = document.getElementById('bossSearch').value.trim().toLowerCase();
  wrap.replaceChildren();
  const rows = BOSS_FIELD_ROWS[b.key] || [];
  rows.forEach((r, i) => {
    if (term) {
      if (r.h) {   // 標題：自己符合、或底下有符合的才顯示
        let end = rows.findIndex((x, j) => j > i && x.d <= r.d); if (end < 0) end = rows.length;
        if (!bossRowText(r).includes(term) && !rows.slice(i + 1, end).some(x => !x.h && bossRowText(x).includes(term))) return;
      } else if (!bossRowText(r).includes(term)) return;
    }
    const row = document.createElement('div'); row.className = 'boss-row' + (r.h ? ' head' : '');
    row.style.paddingLeft = (r.d * 18) + 'px';
    const text = document.createElement('div'); text.textContent = r.t || '（同上）'; row.append(text);
    if (r.k.length) {
      const ins = document.createElement('div'); ins.className = 'ins';
      const first = r.k[0][1].split('．')[0] + '．';   // 一整行都是同一個小物件（例如 hands．every、hands．count）：前面那段重複就省掉
      const same = r.k.length > 1 && r.k.every(([, c]) => c.startsWith(first));
      for (const [path, cap0] of r.k) {
        const cap = same ? cap0.slice(first.length) : cap0;
        const cell = document.createElement('label'); cell.className = 'in';
        const last = path.split('.').pop(), zh = BOSS_KEY_ZH[last];
        cell.textContent = zh && cap.endsWith(last) ? cap.slice(0, -last.length) + zh + '（' + last + '）' : cap;
        const box = document.createElement('span');
        const val = bossGet(b.key, path), fileV = bossFileVal(b.key, path);
        (Array.isArray(val) ? val : [val]).forEach((v, idx) => {
          const input = document.createElement('input'); input.type = 'number';
          const f = Array.isArray(fileV) ? fileV[idx] : fileV;
          input.step = Math.abs(f) >= 20 ? 1 : Math.abs(f) >= 2 ? .1 : .01;
          if (f >= 0) input.min = 0;
          input.value = v; input.title = '檔案裡的數字：' + f;
          const mark = () => input.classList.toggle('changed', Number(input.value) !== f);   // 黃框＝跟檔案不一樣（還沒存到專案）
          mark();
          input.addEventListener('change', () => {
            let n = Number(input.value); if (!Number.isFinite(n) || input.value === '') n = f;
            if (f >= 0) n = Math.max(0, n);
            if (Array.isArray(val)) { const arr = bossGet(b.key, path).slice(); arr[idx] = n; bossSet(b.key, path, arr); }
            else bossSet(b.key, path, n);
            input.value = n; mark(); saveMonsters();
          });
          box.append(input);
        });
        cell.append(box); ins.append(cell);
      }
      row.append(ins);
    }
    wrap.append(row);
  });
  if (!wrap.children.length) wrap.textContent = '沒有符合的欄位';
}
// ▶ 播放出場演出：存好暫存後打開 BOSS出場演出預覽.html，用剛剛改的數字（還沒存到專案也行）播那隻 BOSS 的出場（js/boss-cinema.js）
const CINEMA_BOSSES = { milkfish: '虱目魚王', gourd: '葫蘆猴王', rat: '花蓮老鼠王', moth: '人面蝶后' };
function openBossCinemaPreview(boss) {
  saveMonsters();
  window.open('BOSS出場演出預覽.html?boss=' + boss, 'boss_cinema_preview');
  status('已開啟 BOSS 出場演出預覽：用編輯器目前的數字播' + CINEMA_BOSSES[boss] + '出場；不會寫入正式存檔。');
}
function cinemaButton(boss, text) {
  const btn = document.createElement('button'); btn.type = 'button';
  btn.textContent = text || '▶ 播放' + CINEMA_BOSSES[boss] + '出場演出';
  btn.addEventListener('click', () => openBossCinemaPreview(boss));
  return btn;
}
function renderBossPanel() {
  if (bossTabOf(BOSS_LIST.find(x => x.key === bossSel) || {}) !== bossTab) bossSel = (bossTab === 'special' ? BOSS_LIST.find(x => x.group === 'monster') : BOSS_LIST.find(x => bossTabOf(x) === 'boss')).key;   // 換分頁：選列表最上面那個
  const [title, intro] = BOSS_TAB_TEXT[bossTab];
  document.getElementById('bossPanelTitle').textContent = title; document.getElementById('bossPanelIntro').textContent = intro;
  const b = BOSS_LIST.find(x => x.key === bossSel);
  document.getElementById('bossTitle').textContent = b.name;
  const cb = document.getElementById('bossCinemaBtns');   // 有出場演出的 BOSS：標題旁邊放播放鈕；共用那頁放三顆
  if (cb) cb.replaceChildren(...(b.key === 'BOSS_CINEMA' ? Object.keys(CINEMA_BOSSES).map(k => cinemaButton(k, '▶ ' + CINEMA_BOSSES[k])) : b.key === 'GOURD_KING' ? [cinemaButton('gourd')] : b.key === 'RAT_KING' ? [cinemaButton('rat')] : b.key === 'MOTH_BOSS' ? [cinemaButton('moth')] : []));
  document.getElementById('bossDesc').textContent = b.desc.replace(/^=+\s*|\s*=+$/gm, '');
  renderBossList(); renderBossFields(); renderFinalBossPreview(b);
}
// 最終BOSS：標題下面放一個即時預覽，用 js/final-boss.js 跟遊戲同一套畫法；改格子裡的數字馬上看得到（還沒存到專案也行）
let finalBossPreviewOn = false;
function fbPutNumbers(dst, src) {   // 把編輯器現在的數字蓋進 FINAL_BOSS（只蓋數字）
  for (const [k, v] of Object.entries(src || {})) {
    if (typeof v === 'number' && typeof dst[k] === 'number') dst[k] = v;
    else if (v && typeof v === 'object' && dst[k] && typeof dst[k] === 'object') fbPutNumbers(dst[k], v);
  }
}
function renderFinalBossPreview(b) {
  let box = document.getElementById('finalBossPreview');
  if (b.key !== 'FINAL_BOSS' || typeof drawFinalBossFull !== 'function') { if (box) box.remove(); finalBossPreviewOn = false; return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'finalBossPreview'; box.style.cssText = 'margin:0 0 10px';
    box.innerHTML = '<label style="font-size:13px;color:#aebccc"><input type="checkbox" id="fbDark"> 加黑幕（像遊戲裡暗的地方）</label><br><canvas width="520" height="460" style="background:#2a2630;border-radius:8px;image-rendering:pixelated;max-width:100%"></canvas>';
    document.getElementById('bossDescBox').after(box);
  }
  if (finalBossPreviewOn) return;
  finalBossPreviewOn = true;
  const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  const frame = () => {
    if (!finalBossPreviewOn || !document.getElementById('finalBossPreview')) { finalBossPreviewOn = false; return; }
    fbPutNumbers(FINAL_BOSS, bossCfg.FINAL_BOSS);
    const t = performance.now() / 1000;
    for (let x = 0; x < cv.width; x += 40) for (let y = 0; y < cv.height; y += 40) { ctx.fillStyle = ((x + y) / 40) % 2 ? '#3a3540' : '#35303b'; ctx.fillRect(x, y, 40, 40); }   // 地板格子：一格 40 像素，跟遊戲一樣，看得出大小
    const gx = cv.width / 2, gy = cv.height - 40;
    drawFinalBossShadow(ctx, gx, gy, t); drawFinalBossArt(ctx, gx, gy, t);
    if (document.getElementById('fbDark').checked) { ctx.fillStyle = 'rgba(0,0,0,.82)'; ctx.fillRect(0, 0, cv.width, cv.height); }
    drawFinalBossGlowAt(ctx, gx, gy, t);
    requestAnimationFrame(frame);
  };
  frame();
}
document.getElementById('bossSearch').addEventListener('input', renderBossFields);
document.getElementById('bossReset').addEventListener('click', () => {
  const b = BOSS_LIST.find(x => x.key === bossSel);
  if (!confirm('把「' + b.name + '」的數字全部改回 data/monsters.js 檔案裡的數字？')) return;
  bossCfg[b.key] = validBossSettings(null)[b.key];
  saveMonsters(); renderBossFields();
});

render();
renderSlimeTable();
renderBossPanel();

// ================= 🎚️ 難度 =================
// 一列一個倍率、一欄一段難度；欄位清單和說明在 js/monster-data.js 的 DIFFICULTY_FIELDS（遊戲也讀同一份）
const difficultyFileVal = (id, key) => validDifficultySettings(null)[id][key];   // 檔案裡的數字（黃框比對用）
const difficultyPreviewEl = document.getElementById('difficultyPreview');
const difficultyPreviewId = () => difficultyPreviewEl.value || 'normal';
for (const lv of DIFFICULTY_LEVELS) { const o = document.createElement('option'); o.value = lv.id; o.textContent = lv.icon + ' ' + lv.name; difficultyPreviewEl.append(o); }
difficultyPreviewEl.value = 'normal';
function renderDifficultyTable() {
  const headRow = document.querySelector('#difficultyTable thead tr');
  headRow.replaceChildren(Object.assign(document.createElement('th'), { textContent: '項目' }));
  for (const lv of DIFFICULTY_LEVELS) headRow.append(Object.assign(document.createElement('th'), { textContent: lv.icon + ' ' + lv.name }));
  const body = document.querySelector('#difficultyTable tbody');
  body.replaceChildren();
  for (const f of DIFFICULTY_FIELDS) {
    const tr = document.createElement('tr'), what = document.createElement('td');
    what.className = 'what';
    what.append(Object.assign(document.createElement('strong'), { textContent: f.name }), Object.assign(document.createElement('small'), { textContent: f.desc }));
    tr.append(what);
    for (const lv of DIFFICULTY_LEVELS) {
      const td = document.createElement('td'), input = document.createElement('input');
      input.type = 'number'; input.step = f.step; input.min = f.min || 0; if (f.max != null) input.max = f.max;
      input.setAttribute('aria-label', lv.name + ' ' + f.name);
      const show = () => { input.value = difficultyCfg[lv.id][f.key]; input.classList.toggle('changed', difficultyCfg[lv.id][f.key] !== difficultyFileVal(lv.id, f.key)); };
      show();
      input.addEventListener('change', () => {
        difficultyCfg[lv.id][f.key] = input.value === '' ? difficultyFileVal(lv.id, f.key) : Number(input.value);
        difficultyCfg = validDifficultySettings(difficultyCfg);   // 夾在合理範圍內（不能是負數、整數欄位取整數）
        show(); saveMonsters();
      });
      td.append(input); tr.append(td);
    }
    body.append(tr);
  }
}
document.getElementById('difficultyReset').addEventListener('click', () => {
  if (!confirm('難度表格恢復成 data/monsters.js 檔案裡的數字？')) return;
  const texts = difficultyCfg.texts;   // 只恢復數字，文字留著（文字有自己的恢復按鈕）
  difficultyCfg = validDifficultySettings(Object.assign(validDifficultySettings(null), { texts })); saveMonsters(); renderDifficultyTable(); status('難度已恢復檔案的數字。');
});
// ---- 📝 選難度畫面的文字（存在 difficultyCfg.texts；遊戲讀同一份，js/monster-data.js 的 difficultyText）----
const difficultyTextFile = () => validDifficultySettings(null).texts;   // 檔案裡的字（黃框比對、清空時恢復用）
// 做一個文字框：get／set 讀寫 difficultyCfg.texts 裡的那一格
function difficultyTextInput(multi, label, get, set, fileVal) {
  const el = document.createElement(multi ? 'textarea' : 'input');
  if (!multi) el.type = 'text';
  el.setAttribute('aria-label', label);
  const show = () => { el.value = get(); el.classList.toggle('changed', get() !== fileVal()); };
  show();
  el.addEventListener('change', () => {
    set(el.value.trim() ? el.value.trim() : fileVal());
    difficultyCfg = validDifficultySettings(difficultyCfg);
    applyDifficultyTexts(difficultyCfg);   // 編輯器裡的難度名稱（表格標題、預覽選單）也跟著換
    show(); saveMonsters(); renderDifficultyTable(); renderDifficultyPreviewSelect();
  });
  return el;
}
function renderDifficultyTextTable() {
  const body = document.querySelector('#difficultyTextTable tbody');
  body.replaceChildren();
  for (const lv of DIFFICULTY_LEVELS) {
    const tr = document.createElement('tr');
    const idCell = document.createElement('td'); idCell.textContent = { baby: '最簡單', easy: '第二格', normal: '第三格', hard: '最難' }[lv.id] || lv.id;
    tr.append(idCell);
    for (const [key, multi, cls] of [['icon', false, 'icon-cell'], ['name', false, 'name-cell'], ['desc', true, '']]) {
      const td = document.createElement('td'); if (cls) td.className = cls;
      td.append(difficultyTextInput(multi, lv.id + ' ' + key, () => difficultyCfg.texts.levels[lv.id][key], v => { difficultyCfg.texts.levels[lv.id][key] = v; }, () => difficultyTextFile().levels[lv.id][key]));
      tr.append(td);
    }
    body.append(tr);
  }
  const screen = document.querySelector('#difficultyScreenTable tbody');
  screen.replaceChildren();
  for (const f of DIFFICULTY_TEXT_FIELDS) {
    const tr = document.createElement('tr'), what = document.createElement('td'), td = document.createElement('td');
    what.className = 'what';
    what.append(Object.assign(document.createElement('strong'), { textContent: f.name }));
    if (f.desc) what.append(Object.assign(document.createElement('small'), { textContent: f.desc }));
    td.append(difficultyTextInput(f.def.length > 20, f.name, () => difficultyCfg.texts[f.key], v => { difficultyCfg.texts[f.key] = v; }, () => difficultyTextFile()[f.key]));
    tr.append(what, td); screen.append(tr);
  }
}
function renderDifficultyPreviewSelect() {   // 存檔列的「難度」選單也用新名稱
  const keep = difficultyPreviewEl.value;
  difficultyPreviewEl.replaceChildren(...DIFFICULTY_LEVELS.map(lv => Object.assign(document.createElement('option'), { value: lv.id, textContent: lv.icon + ' ' + lv.name })));
  difficultyPreviewEl.value = keep || 'normal';
}
document.getElementById('difficultyTextReset').addEventListener('click', () => {
  if (!confirm('選難度畫面的文字恢復成 data/monsters.js 檔案裡的字？')) return;
  difficultyCfg.texts = difficultyTextFile(); difficultyCfg = validDifficultySettings(difficultyCfg); applyDifficultyTexts(difficultyCfg);
  saveMonsters(); renderDifficultyTable(); renderDifficultyTextTable(); renderDifficultyPreviewSelect(); status('文字已恢復檔案的字。');
});
// 用遊戲本身打開選難度畫面（跟玩家看到的同一套畫面程式；在預覽裡選了也不會動任何存檔）
document.getElementById('difficultyPickPreview').addEventListener('click', () => {
  saveMonsters(); window.open('塔防原型.html?previewMonsters=1&difficultyPick=1', 'monster_preview');
  status('已開啟選難度畫面的預覽（用這台瀏覽器暫存的文字）。');
});
applyDifficultyTexts(difficultyCfg);
renderDifficultyPreviewSelect();
renderDifficultyTable();
renderDifficultyTextTable();

// ================= ⭐ 菁英體 =================
// 第一列＝共用倍率；下面一種怪物一列（空白＝照共用）。欄位清單在 js/monster-data.js 的 ELITE_FIELDS（遊戲也讀同一份）
const eliteFile = () => validEliteSettings(null);   // 檔案裡的數字（黃框比對用）
const eliteShow = (f, v) => v == null ? '' : f.pct ? String(Math.round(v * 1000) / 10) : String(v);   // 機率用百分比顯示
const eliteRead = (f, text) => text === '' ? null : f.pct ? Number(text) / 100 : Number(text);
// 做一個數字格子（百分比欄位的上下限、每次加減也換成百分比）
function eliteInput(f, label) {
  const input = document.createElement('input');
  input.type = 'number'; input.step = f.pct ? f.step * 100 : f.step; input.min = f.pct ? 0 : (f.min || 0);
  if (f.max != null) input.max = f.pct ? f.max * 100 : f.max;
  input.setAttribute('aria-label', label);
  return input;
}
function renderEliteTable() {
  const headRow = document.querySelector('#eliteTable thead tr');
  headRow.replaceChildren(Object.assign(document.createElement('th'), { textContent: '怪物' }));
  const offTh = document.createElement('th');   // 勾掉＝這種怪物不做菁英體（隨機出現、突襲隊長都不會）
  offTh.append('可以當菁英', Object.assign(document.createElement('small'), { textContent: '勾掉＝這種怪物不會變成菁英體' }));
  headRow.append(offTh);
  for (const f of ELITE_FIELDS) {
    const th = document.createElement('th');
    th.append(f.name + (f.pct ? '（%）' : '（倍）'), Object.assign(document.createElement('small'), { textContent: f.desc }));
    headRow.append(th);
  }
  headRow.append(document.createElement('th'));
  const body = document.querySelector('#eliteTable tbody');
  body.replaceChildren();
  const file = eliteFile();
  // 共用那一列
  const allRow = document.createElement('tr'); allRow.className = 'all';
  const allWho = document.createElement('td'); allWho.className = 'who';
  allWho.append(Object.assign(document.createElement('strong'), { textContent: '⭐ 全部怪物（共用）' }));
  allRow.append(allWho, document.createElement('td'));
  for (const f of ELITE_FIELDS) {
    const td = document.createElement('td'), input = eliteInput(f, '共用 ' + f.name);
    input.value = eliteShow(f, eliteCfg.all[f.key]);
    input.classList.toggle('changed', eliteCfg.all[f.key] !== file.all[f.key]);
    input.addEventListener('change', () => {
      const v = eliteRead(f, input.value);
      eliteCfg.all[f.key] = v == null || !Number.isFinite(v) ? file.all[f.key] : v;
      eliteCfg = validEliteSettings(eliteCfg); saveMonsters(); renderEliteTable();
    });
    td.append(input); allRow.append(td);
  }
  allRow.append(document.createElement('td'));
  body.append(allRow);
  // 每種怪物一列（虱目魚王是 BOSS，不會變菁英，不列出來）
  for (const m of monsters) {
    if (m.behavior === 'milkfishKing') continue;
    const tr = document.createElement('tr'), who = document.createElement('td');
    who.className = 'who';
    who.append(Object.assign(document.createElement('img'), { src: m.sprite, alt: '' }), Object.assign(document.createElement('span'), { textContent: m.name }));
    tr.append(who);
    const own = eliteCfg.each[m.id] || {}, fileOwn = file.each[m.id] || {};
    const offTd = document.createElement('td'), offBox = document.createElement('input');
    offBox.type = 'checkbox'; offBox.checked = !own.off; offBox.setAttribute('aria-label', m.name + ' 可以當菁英');
    if (!!own.off !== !!fileOwn.off) offTd.style.background = '#2a2414';   // 跟檔案不一樣：底色變黃
    offBox.addEventListener('change', () => {
      const row = { ...(eliteCfg.each[m.id] || {}) };
      if (offBox.checked) delete row.off; else row.off = true;
      eliteCfg.each[m.id] = row;
      eliteCfg = validEliteSettings(eliteCfg); saveMonsters(); renderEliteTable();
    });
    offTd.append(offBox); tr.append(offTd);
    if (own.off) tr.style.opacity = '.45';   // 不做菁英的那一列變淡
    const slime = m.id === 'slime';   // 史萊姆的菁英體＝巨型史萊姆：倍率格子不用（數值在「🟢 史萊姆種類」）
    for (const f of ELITE_FIELDS) {
      const td = document.createElement('td'), input = eliteInput(f, m.name + ' ' + f.name);
      if (slime && f.key !== 'chance') { td.append(Object.assign(document.createElement('small'), { textContent: f.key === 'scale' ? '用巨型史萊姆' : '—', title: '史萊姆的菁英體＝巨型史萊姆，數值在「🟢 史萊姆種類」分頁' })); tr.append(td); continue; }
      input.value = eliteShow(f, own[f.key]);
      input.placeholder = eliteShow(f, eliteCfg.all[f.key]);   // 空白時淡淡顯示共用的數字
      input.classList.toggle('changed', own[f.key] !== fileOwn[f.key]);
      input.addEventListener('change', () => {
        const v = eliteRead(f, input.value), row = { ...(eliteCfg.each[m.id] || {}) };
        if (v == null || !Number.isFinite(v)) delete row[f.key]; else row[f.key] = v;
        eliteCfg.each[m.id] = row;
        eliteCfg = validEliteSettings(eliteCfg); saveMonsters(); renderEliteTable();
      });
      td.append(input); tr.append(td);
    }
    const tdBtn = document.createElement('td'), btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = '▶ 測試';
    btn.addEventListener('click', () => {
      saveMonsters();
      const query = new URLSearchParams({ previewMonsters: '1', monsterPreview: '1', monsterId: m.id, elite: '1', difficulty: difficultyPreviewId() });
      window.open('塔防原型.html?' + query, 'single_monster_preview');
      status('已開啟「' + m.name + '」菁英體測試場：左邊一般、右邊菁英' + (own.off ? '（這種已勾掉「可以當菁英」，右邊不會出現）' : '') + '。');
    });
    tdBtn.append(btn); tr.append(tdBtn);
    body.append(tr);
  }
}
document.getElementById('eliteReset').addEventListener('click', () => {
  if (!confirm('菁英體表格恢復成 data/monsters.js 檔案裡的數字？')) return;
  eliteCfg = validEliteSettings(null); saveMonsters(); renderEliteTable(); status('菁英體已恢復檔案的數字。');
});
renderEliteTable();

// ================= ⏰ 突襲營地 =================
// 所有開了突襲的地圖共用的數字；欄位清單在 js/monster-data.js 的 CAMP_RAID_FIELDS（遊戲、地圖編輯器也讀同一份）
const RAID_LEVEL_NAMES = { baby: '🍼 寶寶', easy: '🌱 簡單', normal: '⚖️ 普通', hard: '🔥 困難' };
function raidSet(next) { raidCfg = validCampRaidSettings(next); saveMonsters(); renderRaidPage(); }
function raidNumInput(value, fileValue, label, step, min) {
  const input = document.createElement('input');
  input.type = 'number'; input.step = step; input.min = min; input.value = value; input.setAttribute('aria-label', label);
  input.classList.toggle('changed', value !== fileValue);
  return input;
}
function renderRaidPage() {
  const file = campRaidSettings(false);
  // 一般數字
  const body = document.querySelector('#raidTable tbody'); body.replaceChildren();
  for (const f of CAMP_RAID_FIELDS) {
    const tr = document.createElement('tr'), input = raidNumInput(raidCfg[f.key], file[f.key], f.name, f.step, f.min ?? 0);
    input.addEventListener('change', () => { const v = input.value === '' ? file[f.key] : Number(input.value); raidSet({ ...raidCfg, [f.key]: v }); });
    const tdIn = document.createElement('td'); tdIn.append(input, ' ' + f.unit);
    tr.append(Object.assign(document.createElement('td'), { textContent: f.name }), tdIn, Object.assign(document.createElement('td'), { className: 'desc', textContent: f.desc }));
    body.append(tr);
  }
  // 每批幾隻
  const bBody = document.querySelector('#raidBatchTable tbody'); bBody.replaceChildren();
  const head = document.createElement('tr');
  for (const t of ['難度', '最少', '最多', '一次突襲大約幾隻']) head.append(Object.assign(document.createElement('th'), { textContent: t }));
  bBody.append(head);
  for (const lv of Object.keys(raidCfg.batch)) {
    const tr = document.createElement('tr'), r = raidCfg.batch[lv], fr = file.batch[lv] || [];
    tr.append(Object.assign(document.createElement('td'), { textContent: RAID_LEVEL_NAMES[lv] || lv }));
    [0, 1].forEach(i => {
      const input = raidNumInput(r[i], fr[i], (RAID_LEVEL_NAMES[lv] || lv) + (i ? ' 最多' : ' 最少'), 1, 0);
      input.max = 60;
      input.addEventListener('change', () => { const nr = [...r]; nr[i] = input.value === '' ? fr[i] : Number(input.value); raidSet({ ...raidCfg, batch: { ...raidCfg.batch, [lv]: nr } }); });
      const td = document.createElement('td'); td.append(input, ' 隻'); tr.append(td);
    });
    tr.append(Object.assign(document.createElement('td'), { className: 'desc', textContent: (r[0] * raidCfg.batches) + '～' + (r[1] * raidCfg.batches) + ' 隻（' + raidCfg.batches + ' 批）' }));
    bBody.append(tr);
  }
  // 菁英隊長掉的東西
  const lBody = document.querySelector('#raidLeaderTable tbody'); lBody.replaceChildren();
  const fileKey = JSON.stringify(file.leaderItems), changed = JSON.stringify(raidCfg.leaderItems) !== fileKey;
  raidCfg.leaderItems.forEach((it, idx) => {
    const tr = document.createElement('tr'), sup = SUPPLIES.find(s => s.id === it.id);
    const img = Object.assign(document.createElement('img'), { src: sup && sup.image ? sup.image : '', alt: '' });
    const sel = document.createElement('select'); sel.setAttribute('aria-label', '菁英隊長掉的東西');
    if (changed) sel.classList.add('changed');
    for (const s of SUPPLIES) sel.append(Object.assign(document.createElement('option'), { value: s.id, textContent: s.name, selected: s.id === it.id }));
    if (!sup) sel.prepend(Object.assign(document.createElement('option'), { value: it.id, textContent: '（找不到：' + it.id + '）', selected: true }));
    sel.addEventListener('change', () => { const list = raidCfg.leaderItems.map(x => ({ ...x })); list[idx].id = sel.value; raidSet({ ...raidCfg, leaderItems: list }); });
    const qty = raidNumInput(it.qty, it.qty, '數量', 1, 1);
    qty.addEventListener('change', () => { const list = raidCfg.leaderItems.map(x => ({ ...x })); list[idx].qty = Number(qty.value) || 1; raidSet({ ...raidCfg, leaderItems: list }); });
    const del = Object.assign(document.createElement('button'), { type: 'button', textContent: '刪除' });
    del.addEventListener('click', () => raidSet({ ...raidCfg, leaderItems: raidCfg.leaderItems.filter((_, k) => k !== idx) }));
    const tdA = document.createElement('td'); tdA.append(img, ' ', sel);
    const tdB = document.createElement('td'); tdB.append('×', qty);
    const tdC = document.createElement('td'); tdC.append(del);
    tr.append(tdA, tdB, tdC); lBody.append(tr);
  });
  if (!raidCfg.leaderItems.length) {
    const tr = document.createElement('tr');
    tr.append(Object.assign(document.createElement('td'), { className: 'desc', textContent: '（沒有東西：菁英隊長只掉碎片，不會另外掉物品）' }));
    lBody.append(tr);
  }
}
document.getElementById('raidLeaderAdd').addEventListener('click', () => raidSet({ ...raidCfg, leaderItems: [...raidCfg.leaderItems, { id: 'firstaid', qty: 1 }] }));
document.getElementById('raidReset').addEventListener('click', () => {
  if (!confirm('突襲營地恢復成 data/monsters.js 檔案裡的數字？')) return;
  raidCfg = campRaidSettings(false); saveMonsters(); renderRaidPage(); status('突襲營地已恢復檔案的數字。');
});
renderRaidPage();

// ================= 分頁 =================
// 🐾 怪物／🟢 史萊姆種類／👑 BOSS／🧩 特殊數值／🎚️ 難度／⭐ 菁英體／⏰ 突襲營地；記住上次看哪一頁（只記在這台瀏覽器）
const EDITOR_TAB_KEY = 'tudrc_monster_editor_tab_v1';
function showEditorTab(tab) {
  if (!document.querySelector('.tabs [data-tab="' + tab + '"]')) tab = 'monsters';
  document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  document.querySelectorAll('.page').forEach(pg => { pg.hidden = !pg.dataset.page.split(' ').includes(tab); });
  if (tab === 'boss' || tab === 'special') { bossTab = tab; renderBossPanel(); }
  try { localStorage.setItem(EDITOR_TAB_KEY, tab); } catch (_) {}
}
document.querySelectorAll('.tabs [data-tab]').forEach(b => b.addEventListener('click', () => showEditorTab(b.dataset.tab)));
showEditorTab((() => { try { return localStorage.getItem(EDITOR_TAB_KEY) || 'monsters'; } catch (_) { return 'monsters'; } })());
