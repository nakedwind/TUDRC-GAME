/* ===== 台北地下災害應變中心 — 塔防主邏輯 =====
   遊戲核心：遊戲狀態、波次、怪物、玩家操作、主迴圈、畫面繪製、HUD、勝負判定。
   其他系統拆在獨立檔案：
   - js/lighting.js  黑暗與光源（格子擴散光）
   - js/build.js     建築系統（放置判定/選單/動畫）
   - js/sentry.js    哨兵系統（巡邏AI/點擊選單/疏導）
   數值在 data/balance.js；格線在 js/config.js；尋路在 js/pathfinding.js。
*/
const cv = document.getElementById('cv');
let ctx = cv.getContext('2d');   // let：畫泡在水裡的角色時，會暫時換成旁邊的空白畫布（js/water.js 的 drawWaded），畫完馬上換回來

// ---- 地板 ----
// 不再自動鋪滿地板貼圖：沒鋪素材的格子就是黑的（地板請在地圖編輯器裡鋪）

// ---- 玩家角色（嚮導本人，可用 WASD／方向鍵操縱）----
const PLAYER = CHARACTERS.winter.player;   // 移動速度、碰撞半徑、角色圖尺寸
let PLAYER_CHARACTER = CHARACTERS.winter.id;   // 玩家操作的角色：平常是溫特；艾德林隊出擊時換成艾德林（js/team.js 的 squadLeader）
let PLAYER_OUTFIT = CHARACTERS.winter.sprite.slice(-1);
// 現在該操作誰：劇情地圖、新手區一定是溫特；其他照帶隊的人
function syncPlayerCharacter() {
  // 兵分兩路：走進哪一區就由負責那一區的隊伍帶隊（Z62＝艾德林隊；開始畫面直接選地圖、接續暫停的戰場也一樣）；不是任務的地圖照舊
  if (!MAP_SAFE && !MAP_STORY && typeof setActiveSquad === 'function' && typeof missionOfMap === 'function') { const m = missionOfMap(MAP && MAP.id); if (m) setActiveSquad(squadOfMission(m)); }
  // 回到安全區：基地裡一律是溫特（隊員的台詞都是對部隊長說的）；只有溫特還要在應變中心報告時，先留著艾德林聽完（js/missions.js 的 leaderWaitingBrief）
  if (MAP_SAFE && !MAP_STORY && typeof setActiveSquad === 'function' && typeof leaderWaitingBrief === 'function' && !leaderWaitingBrief()) setActiveSquad('winter');
  const lead = typeof squadLeader === 'function' && !MAP_STORY && !isNewbieMap() ? squadLeader() : 'winter';
  PLAYER_CHARACTER = CHARACTERS[lead] ? lead : 'winter';
  PLAYER_OUTFIT = CHARACTERS[PLAYER_CHARACTER].sprite.slice(-1);
  // 下方資訊條的頭像、名字跟著換
  const name = playerName(), hud = document.querySelector('#hud .hud-player');
  if (hud) {
    const b = hud.querySelector('.hud-player-status > b'), img = hud.querySelector('.hud-player-avatar img'), folder = CHARACTERS[PLAYER_CHARACTER].sprite;
    if (b) b.textContent = name + '．' + (PLAYER_CHARACTER === 'winter' ? '嚮導部隊長' : '嚮導隊長');
    if (img) { img.src = 'images/character/' + folder + '/' + folder.replace('_', '') + '_0000_Front.png'; img.alt = name; }
  }
}
// 現在操作的角色的名字（畫面上原本寫「溫特」的地方用這個）
const playerName = () => (CHARACTERS[PLAYER_CHARACTER] || CHARACTERS.winter).name;
// ---- 角色精靈圖（玩家與哨兵共用）----
// 資料夾 images/character/<角色>_<服裝>/，檔名 <角色><服裝>_0000_Front.png …
const CHARACTER_SPRITE_FILES = {
  front: ['0000_Front.png', '0001_Front-Walking01.png', '0002_Front-Walking02.png'],
  back:  ['0009_back.png', '0010_back-walking01.png', '0011_back-walking02.png'],
  left:  ['0003_Leftside.png', '0004_Leftside-walking01.png', '0005_Leftside-walking02.png'],
  right: ['0006_right-side.png', '0007_right-side-walking01.png', '0008_right-side-walking02.png'],
  // 正面待機眨眼：半閉眼 → 閉眼 → 全閉，再倒放回張眼。
  blink: ['0014_closeeyes01.png', '0013_closeeyes02.png', '0012_closeeyes03.png'],
};
// 持槍攻擊圖（四個方向各一張靜態圖）；只有這些角色有，避免對其他角色發出 404。
const GUN_FILES = { gunFront: '0000_Front_withgun.png', gunBack: '0009_back_withgun.png', gunLeft: '0003_Leftside_withgun.png', gunRight: '0006_right-side_withgun.png' };
const GUN_FOLDERS = new Set(['theonie_B', 'amber_B', 'eldrin_B', 'chris_B', 'winter_B', 'winter_M', 'eldrin_M']);
// 近戰揮擊圖（四個方向各兩張：[舉手, 揮下]）；只有列在這裡的角色有，檔名各角色略有不同
const SWING_FILES = {
  avaren_B: { swingFront: ['0000_Front_attack.png', '0000_Front_attack02.png'], swingBack: ['0009_back_attack01.png', '0009_back_attack02.png'], swingLeft: ['0003_Leftside_attack.png', '0003_Leftside_attack02.png'], swingRight: ['0006_right-side_attack.png', '0006_right-side_attack02.png'] },
  red_B: { swingFront: ['0000_Front_attack.png', '0000_Front_attack02.png'], swingBack: ['0009_back_attack01.png', '0009_back_attack02.png'], swingLeft: ['0003_Leftside_attack01.png', '0003_Leftside_attack02.png'], swingRight: ['0006_right-side_attack01.png', '0006_right-side_attack02.png'] },
  colyn_B: { swingFront: ['0000_Front_attack01.png', '0000_Front_attack02.png'], swingBack: ['0009_back_attack01.png', '0009_back_attack02.png'], swingLeft: ['0003_Leftside_attack01.png', '0003_Leftside_attack02.png'], swingRight: ['0006_right-side_attack01.png', '0006_right-side_attack02.png'] },
  luther_B: { swingFront: ['0000_Front_attack01.png', '0000_Front_attack02.png'], swingBack: ['0009_back_attack01.png', '0009_back_attack02.png'], swingLeft: ['0003_Leftside_attack01.png', '0003_Leftside_attack02.png'], swingRight: ['0006_right-side_attack01.png', '0006_right-side_attack02.png'] },
};
// 雷德舉盾時的揮擊圖
const RED_SHIELD_SWING_FILES = { swingFront: ['0000_Front_Shield_attack01.png', '0000_Front_Shield_attack02.png'], swingBack: ['0009_back_Shield_attack01.png', '0009_back_Shield_attack02.png'], swingLeft: ['0003_Leftside_Shield_attack01.png', '0003_Leftside_Shield_attack02.png'], swingRight: ['0006_right-side_Shield_attack01.png', '0006_right-side_Shield_attack02.png'] };
function loadSwingSprites(set, folder, files) {
  const prefix = folder.replace('_', '') + '_';
  for (const k of Object.keys(files)) {
    set[k] = files[k].map(file => { const img = new Image(); img.src = `images/character/${folder}/${prefix}${file}`; return img; });
  }
}
// 失去戰鬥能力時的倒地圖（<資料夾>/<資料夾去掉底線>_fail.png）；有些角色用別張就寫在值裡（艾德林：躺在地上的那張，躺擔架的是 eldrinB_fail.png）
const FAIL_FILES = { winter_B: 'fail.png', theonie_B: 'fail.png', amber_B: 'fail.png', red_B: 'fail.png', luther_B: 'fail.png', avaren_B: 'fail.png', eldrin_B: 'fail02.png', chris_B: 'fail.png', colyn_B: 'fail.png', taana_B: 'fail.png', winter_M: 'fail.png', eldrin_M: 'fail.png' };
// 痛的表情（正面）：被藤蔓纏住／拉走／摔到地上、被絲瓜小姐的藤綁住時用（js/vines.js、js/loofah-lady.js）；沒有這張圖的角色照舊（藤蔓摔地＝閉眼）
const OUCH_FILES = { amber_B: 'ouch.png', avaren_B: 'ouch.png', chris_B: 'ouch.png', colyn_B: 'ouch.png', eldrin_B: 'ouch.png', red_B: 'ouch.png', taana_B: 'ouch.png', theonie_B: 'OUCH.png', winter_B: 'ouch.png', winter_M: '0000_ouch.png', eldrin_M: '0000_ouch.png' };   // 寫 4 位數字開頭的＝完整檔名（前面不再加 0012_）
const OUCH_GROUND_ONLY = new Set(['avaren_B']);
// 溺水掙扎的 >< 表情（正面走路圖換成 >< 的頭：<前綴>_0001_Front-Walking01_drown.png、0002_Front-Walking02_drown.png）
// 圖是手畫的（放在各角色資料夾裡）；新的角色畫好這兩張圖後，把資料夾名稱加進這個清單（沒列的角色掙扎時照用原本的圖）
const DROWN_FACE_FOLDERS = new Set(['amber_B', 'ash_B', 'avaren_B', 'cael_C', 'chris_B', 'colyn_B', 'eden_B', 'eldrin_B', 'eldrin_M', 'kakuma_C', 'luther_B', 'mob_B', 'noah_B', 'red_B', 'rowan_C', 'saku_B', 'salem_B', 'taana_B', 'theonie_B', 'tino_B', 'tino_C', 'winter_B', 'winter_M']);   // 只有摔在地上暈的時候才用 ouch（被纏住、拉走、倒吊、掉下來、絲瓜藤綁住照舊）
// 側面坐下圖（tools/make-sit-sprites.py 用柯林的腿做的）：腿是出勤制服的褲子，所以只有 B 款有；球球有自己的坐下圖（js/ball-poses.js）
const hasSitPose = folder => /_B$/.test(folder) && !/^ball_/.test(folder);
const SIT_POSE_DROP = 4;   // 坐下圖的上半身比站著低幾像素：衣櫃配件跟著往下
function sitPoseFrame(set, who) {   // 坐在椅子上、朝左或朝右才有；沒有這張圖就回傳 null（照舊用站著的圖）
  if (!who || !who.sitting || who.sitting.bed || !set || !set.sit) return null;
  const g = set.sit[who.dir];
  return g && g.complete && g.naturalWidth ? g : null;
}
function loadCharacterSprites(folder) {   // folder 例如 'winter_B'
  const prefix = folder.replace('_', '') + '_';
  const revision = folder === 'chris_A' ? '?v=chris-a-20261021-2' : '';
  const set = {};
  for (const k of Object.keys(CHARACTER_SPRITE_FILES)) {
    set[k] = CHARACTER_SPRITE_FILES[k].map(file => {
      const img = new Image(); img.src = `images/character/${folder}/${prefix}${file}${revision}`; return img;
    });
  }
  if (FAIL_FILES[folder]) { const img = new Image(); img.src = `images/character/${folder}/${prefix}${FAIL_FILES[folder]}`; set.fail = img; }   // 倒地圖
  if (GUN_FOLDERS.has(folder)) {   // 攻擊時用的持槍圖
    for (const k of Object.keys(GUN_FILES)) {
      const img = new Image(); img.src = `images/character/${folder}/${prefix}${GUN_FILES[k]}`; set[k] = [img];
    }
  }
  if (SWING_FILES[folder]) loadSwingSprites(set, folder, SWING_FILES[folder]);   // 近戰揮擊圖
  if (OUCH_FILES[folder]) { const img = new Image(); img.src = `images/character/${folder}/${prefix}${/^\d{4}_/.test(OUCH_FILES[folder]) ? '' : '0012_'}${OUCH_FILES[folder]}`; set.ouch = img; set.ouchGroundOnly = OUCH_GROUND_ONLY.has(folder); }   // 痛的表情
  if (DROWN_FACE_FOLDERS.has(folder)) set.drown = ['0001_Front-Walking01_drown.png', '0002_Front-Walking02_drown.png'].map(f => { const img = new Image(); img.src = `images/character/${folder}/${prefix}${f}`; return img; });   // 溺水掙扎（js/pool-fall.js）
  if (hasSitPose(folder)) {
    set.sit = {};
    for (const [dir, file] of [['left', '0003_Leftside'], ['right', '0006_right-side']]) { const img = new Image(); img.src = `images/character/${folder}/${prefix}${file}_sit.png`; set.sit[dir] = img; }
  }
  return set;
}
// ---- 造型切換：安全區穿 A 版、戰鬥區穿 B 版 ----
// 兩套都先準備好，換地圖時再把下面三組精靈圖換成對應的造型。
// 只有一種造型的角色（例如克萊兒、穆恩）就一直用它原本那套。
const OUTFIT_SETS = {};   // 基底名稱（例如 'red'）→ { A, B, declared }
function outfitRecord(folder) {
  const base = String(folder).replace(/_[A-Z]$/, '');   // 造型字母：A＝安全區、B＝戰鬥區；其他字母（例如 C）＝只有一套、到哪都穿它
  const declared = /_([A-Z])$/.test(folder) ? folder.slice(-1) : 'B';
  let rec = OUTFIT_SETS[base];
  if (rec) return rec;
  rec = OUTFIT_SETS[base] = { A: null, B: null, declared };
  rec[declared] = loadCharacterSprites(base + '_' + declared);
  if (declared !== 'A' && declared !== 'B') return rec;   // 只有一套的造型（C…）：不用找另一套
  const other = declared === 'A' ? 'B' : 'A';
  const probe = new Image();   // 先確認另一套存在再載入，避免對沒有該造型的角色發出一堆 404
  // 另一套先排進背景隊伍（js/asset-gate.js）；換到要穿它的地圖時，applyOutfits 會叫它插隊
  probe.onload = () => { rec[other] = typeof AssetGate !== 'undefined' ? AssetGate.defer(() => loadCharacterSprites(base + '_' + other)) : loadCharacterSprites(base + '_' + other); };
  probe.src = `images/character/${base}_${other}/${base}${other}_0000_Front.png` + (base === 'chris' && other === 'A' ? '?v=chris-a-20261021-2' : '');
  return rec;
}
function outfitSet(folder) {
  const rec = outfitRecord(folder);
  const want = MAP_SAFE && !MAP_STORY ? 'A' : 'B';   // 劇情地圖：溫特穿著原本出勤的那套
  return rec[want] || rec[rec.declared];
}
const playerSprites = {};
const sentrySprites = {};   // 哨兵類型 → 精靈圖（data/balance.js 的 TYPES 有填 sprite 才有）
const wandererSprites = {};
function applyOutfits() {   // 每次開始遊戲／換地圖時呼叫；在衣櫃換了服裝也會呼叫（js/costumes.js）
  const costume = (id, folder) => typeof costumeOutfit === 'function' ? costumeOutfit(id, folder) : null;   // 衣櫃指定的服裝（沒指定＝照原本）
  syncPlayerCharacter();
  const player = costume(PLAYER_CHARACTER, `${PLAYER_CHARACTER}_${PLAYER_OUTFIT}`) || outfitSet(`${PLAYER_CHARACTER}_${PLAYER_OUTFIT}`);
  for (const k of Object.keys(playerSprites)) delete playerSprites[k];   // 換穿的那套沒有持槍圖時，不要留著上一套的
  Object.assign(playerSprites, player);
  for (const type of Object.keys(TYPES)) if (TYPES[type].sprite) sentrySprites[type] = costume(type, TYPES[type].sprite) || outfitSet(TYPES[type].sprite);
  for (const profile of WANDERERS) wandererSprites[profile.id] = costume(profile.id, profile.sprite) || (RANDOM_OUTFITS.includes(profile.id) ? randomOutfitSet(profile.sprite) : outfitSet(profile.sprite));
  if (PLAYER_CHARACTER !== 'winter') wandererSprites.winter = costume('winter', CHARACTERS.winter.sprite) || outfitSet(CHARACTERS.winter.sprite);   // 艾德林帶隊時，溫特在基地當 NPC（js/missions.js 的 spawnBaseWinter）
  if (typeof AssetGate !== 'undefined') AssetGate.need([playerSprites, sentrySprites, wandererSprites]);   // 這次要穿的造型還在背景排隊的話，插隊先下載
}
// 每次進地圖隨機穿 A 或 B（各 50%），名單在 data/balance.js 的 RANDOM_OUTFITS
function randomOutfitSet(folder) {
  const rec = outfitRecord(folder);
  const base = String(folder).replace(/_[A-Z]$/, '');
  for (const k of ['A', 'B']) if (!rec[k]) rec[k] = loadCharacterSprites(base + '_' + k);
  return rec[Math.random() < 0.5 ? 'A' : 'B'];
}
applyOutfits();
// 雷德：盾牌造型圖集（redB_*_Shield.png，近戰舉盾時用）＋新斧頭圖（fire_axe_01）
const redAxeImg = new Image(); redAxeImg.src = 'images/weapon/fire_axe_01.png';
const avarenKnifeImg = new Image(); avarenKnifeImg.src = 'images/weapon/military_knife.png';
const lutherAxeImg = new Image(); lutherAxeImg.src = 'images/weapon/fire_axe_02.png';
const colynSwordImg = new Image(); colynSwordImg.src = 'images/weapon/long_sword.png';   // 柯林：長劍
function loadRedShieldSprites() {
  const set = {};
  for (const k of ['front', 'back', 'left', 'right', 'blink']) {
    set[k] = CHARACTER_SPRITE_FILES[k].map(file => {
      const img = new Image(); img.src = `images/character/red_B/redB_${file.replace('.png', '_Shield.png')}`; return img;
    });
  }
  loadSwingSprites(set, 'red_B', RED_SHIELD_SWING_FILES);   // 舉盾揮擊圖
  return set;
}
const redShieldSprites = loadRedShieldSprites();
const ACTIVE_MONSTERS = monsterCatalog(/[?&](preview|previewMonsters)=1(&|$)/.test(location.search));
const monsterImageCache = new Map();
function monsterImage(file) {
  if (!monsterImageCache.has(file)) {
    const image = new Image(); image.src = file;
    monsterImageCache.set(file, image);
    return image;
  }
  const image = monsterImageCache.get(file);
  if (!image.naturalWidth && typeof AssetGate !== 'undefined') AssetGate.need(image);   // 還在背景排隊：要畫了，插隊先下載（js/asset-gate.js）
  return image;
}
const monsterImageFiles = monster => [monster.sprite, ...monsterFrameFiles(monster), ...Object.values(monster.art || {})].filter(f => typeof f === 'string');
// 所有怪物的圖先排進背景隊伍（不擋開場）；進到有這些怪物的地圖時再叫它們插隊（needMapMonsters）
(typeof AssetGate !== 'undefined' ? AssetGate.defer : fn => fn())(() => ACTIVE_MONSTERS.forEach(monster => monsterImageFiles(monster).forEach(file => {
  if (!monsterImageCache.has(file)) { const image = new Image(); image.src = file; monsterImageCache.set(file, image); }
})));
// 換地圖時呼叫（js/maploader.js 的 preloadMapTiles）：這張地圖 monsterMix 裡的怪物圖插隊先下載，載入畫面會等它們
function needMapMonsters(m) {
  if (!m || m.safe || m.story) return;
  const mix = Array.isArray(m.monsterMix) && m.monsterMix.length ? m.monsterMix.filter(x => Number(x.weight) > 0).map(x => x.id) : ['slime'];
  for (const monster of ACTIVE_MONSTERS) if (mix.includes(monster.id)) monsterImageFiles(monster).forEach(monsterImage);
}
if (typeof MAP !== 'undefined') needMapMonsters(MAP);   // 開場的這張地圖（maploader.js 先載入，那時這個函式還不存在）
function createMonster(spec, x, y, variant) {
  if (spec.behavior === 'burrow') Object.values(burrowMouseArt(spec)).forEach(monsterImage);
  const legacy = !Array.isArray(MAP?.monsterMix) || !MAP.monsterMix.length;
  const oldRules = legacy && spec.id === 'slime' ? (MAP.rules || {}) : {};
  const hp = Math.max(1, Math.round(spec.hp * difficultyOf('monsterHp') * (isNewbieMap() ? NEWBIE_START.monsterHp : 1)));   // 血量用怪物編輯器的設定 × 整體難度（data/balance.js）；新手區再打折
  const dmg = n => n == null ? n : Math.round(n * difficultyOf('monsterDamage'));
  const monster = {
    type: spec.id, x, y, hp, maxhp: hp,
    floor: hasFloors ? floorAtPoint(x, y) : undefined,   // 一出生就定好在幾樓（js/pathfinding.js）：正在爆炸的那層、旁邊的人、或那格是不是只有 2 樓
    speed: Number(oldRules.speed) || spec.speed,
    reward: oldRules.reward != null ? Number(oldRules.reward) : spec.reward,
    crystals: spec.crystals == null ? spec.crystals : Math.round(spec.crystals * difficultyOf('crystals')), playerDamage: dmg(spec.playerDamage),   // 結晶：擊殺掉的碎片 × 難度的結晶倍率（BOSS 的碎片倍率是乘在這個上面）
    sentryDamage: dmg(spec.sentryDamage), buildingDamage: dmg(spec.buildingDamage),
    sprite: spec.sprite, drawWidth: spec.width, drawHeight: spec.height, frames: spec.frames || null, behavior: spec.behavior || null, chargerCfg: spec.charger || null,
    hitSound: spec.hitSound || null, deathSound: spec.deathSound || null,
    undying: !!spec.undying, wide: !!spec.wide, noHitSquash: !!spec.noHitSquash, staggerTime: spec.stagger, knockMul: spec.knockMul ?? 1, noStun: !!spec.noStun, shockResist: spec.shockResist ?? null, sweep: spec.sweep || null,   /* shockResist：不怕電（雷電傷害倍率、不會麻痺） */   // 生命體：HP 歸零只會碎掉，要用火燒才會真的死（js/lifeform.js）
    shooterCfg: spec.shooter || null, art: spec.art || null, boomerangCfg: spec.boomerang || null, burrowCfg: spec.burrow || null,   // boomerang：夯吉寶（js/hangi-bao.js）
    flying: spec.behavior === 'shooter' || spec.behavior === 'moth',   // 飄在空中（珍珠小童、人面蝶）：踩不到地雷
    hasTarget: false, wanderWait: Math.random() * .8, slimeClock: Math.random() * 1.83,
  };
  // 史萊姆變體（分裂／自爆／巨型…），設定在 js/combat-feel.js
  return spec.id === 'slime' ? applySlimeVariant(monster, variant || rollSlimeVariant()) : monster;
}
const ATTACK_EFFECT_KINDS = ['fire', 'lightning', 'slash', 'guidance', 'corrosion', 'impact'];
const attackEffectFrames = Object.fromEntries(ATTACK_EFFECT_KINDS.map(kind => [kind,
  Array.from({ length: 4 }, (_, i) => {
    const img = new Image();
    img.src = `images/Attack%20effects/${kind}/frame_${String(i + 1).padStart(2, '0')}.png`;
    return img;
  })
]));
// 自己畫的特效：格數與顯示大小各自不同（images/Attack effects/<名稱>/frame_01.png…）
const CUSTOM_ATTACK_EFFECTS = { 'charge-impact': { frames: 6, size: 80, v: 2 } };   // 鳥頭人衝撞的撞擊（v：改圖後加 1，避免瀏覽器用舊圖）
const ATTACK_EFFECT_SIZE = {};
for (const [kind, cfg] of Object.entries(CUSTOM_ATTACK_EFFECTS)) {
  attackEffectFrames[kind] = Array.from({ length: cfg.frames }, (_, i) => {
    const img = new Image();
    img.src = `images/Attack%20effects/${kind}/frame_${String(i + 1).padStart(2, '0')}.png?v=${cfg.v || 1}`;
    return img;
  });
  ATTACK_EFFECT_SIZE[kind] = cfg.size;
}
// 怪物被打中的音效：有專屬音效的怪物（鳥頭人）每隻各自冷卻，連續被打時不會一直重複響
const MONSTER_HIT_SOUND_CD = .5;   // 秒
// fallback：怪物沒有專屬「被打」音效時播哪個（溫特的子彈傳自己的打擊聲，例如 hitPistol）
function sfxMonsterHit(e, gain, sourceId, fallback = 'monsterHit') {
  if (typeof sfxAt !== 'function' || !e) return;
  if (e.hitSound) {
    const now = performance.now();
    if (now < (e.hitSoundAt || -Infinity) + MONSTER_HIT_SOUND_CD * 1000) return;
    e.hitSoundAt = now;
    sfxAt(e.hitSound, e.x, e.y, gain, sourceId, typeof isBossVoice === 'function' && isBossVoice(e) && (typeof bossVoiceKey === 'function' && bossVoiceKey(e) || true));   // 照是哪一隻 BOSS 的嗓音   // BOSS：低沉、大聲、有回音（js/sfx.js 的 BOSS_VOICE）
  } else sfxAt(fallback, e.x, e.y, gain, sourceId);
}
function playAttackSprite(kind, x, y, duration = .32, angle = 0, scale = 1) {   // scale＝放大倍數（列車撞人用 2 倍多）
  if (!G || !attackEffectFrames[kind]) return;
  G.effects.push({ spriteEffect: kind, x, y, angle, scale, life: duration, life0: duration });
}
let lastSlimeLandSound = 0;
function playSlimeAudio(kind, slime = null) {
  if (typeof SFX !== 'undefined' && !SFX.enabled) return;
  let landGain = 1;
  if (kind === 'land') {
    if (!slime || !G.player) return;
    const distance = Math.hypot(slime.x - G.player.x, slime.y - G.player.y) / CELL;
    if (distance >= 15) return;
    landGain = Math.pow(Math.min(1, (15 - distance) / 13), 1.4);
  }
  const now = performance.now();
  if (kind === 'land' && now - lastSlimeLandSound < 90) return;
  if (kind === 'land') lastSlimeLandSound = now;
  // 原本的實際音量：撞擊 0.72、落地 0.36；換算成相對總音量的倍率，改由 SFX 預先載入的音檔播放
  const name = kind === 'hit' ? 'slimeHit' : 'slimeLand', target = kind === 'hit' ? .72 : .36 * landGain;
  SFX.play(name, target / Math.max(.01, SFX.volume), name);
}

// 溫特受傷的聲音（Sound effects/玩家/slime-hit.mp3）
// gain＝相對音量（1＝一般被打；酸液池、火那種持續燙傷用小一點）
// byMonster＝true：被怪物打中，slime-hit 再加上 hit 一起播（playerHitMonster）
function playPlayerHit(gain = 1, byMonster = false) {
  if (typeof SFX === 'undefined' || !SFX.enabled) return;
  const name = byMonster ? 'playerHitMonster' : 'playerHit';
  SFX.play(name, .72 * gain / Math.max(.01, SFX.volume), 'player-hit');
}

// （NPC 正式對話（靠近後按 Space／Enter）…：搬到 js/dialogue.js，架構整理階段 5）
// 站著不動時的眨眼計時（玩家與哨兵共用）
function updateBlink(who, dt) {
  if (who.dir !== 'front') { who.blinkTime = -1; return; }
  if (who.blinkTime >= 0) {
    who.blinkTime += dt;
    if (who.blinkTime >= 0.42) { who.blinkTime = -1; who.blinkWait = 2 + Math.random() * 4; }
  } else {
    who.blinkWait = (who.blinkWait ?? 2 + Math.random() * 3) - dt;
    if (who.blinkWait <= 0) who.blinkTime = 0;
  }
}
// 依朝向／走路／眨眼狀態挑出這一幀要畫的圖
const TWO_FRAME_WALK = new Set(['ball']);   // 走路只輪流用 Walking01、02（不夾站立圖）的角色
function pickCharacterFrame(set, who) {
  if (who.kind === 'tower' && who.hp <= 0 && set.fail && set.fail.complete && set.fail.naturalWidth) return set.fail;   // 失去戰鬥能力：倒地圖
  if (who.poolDownT > 0 && set.fail && set.fail.complete && set.fail.naturalWidth) return set.fail;   // 從抽水機平台跳下來摔在地上（js/pool-platform.js）
  const drownFrame = typeof poolFallFrame === 'function' ? poolFallFrame(set, who) : null;   // 掉進深水、溺水掙扎：>< 表情（js/pool-fall.js）
  if (drownFrame) return drownFrame;
  const mothFrame = (who.mothSleep || who.mothWakeT > 0) && typeof mothSleepFrame === 'function' ? mothSleepFrame(set, who) : null;   // 吸了人面蝶的睡眠鱗粉：半閉眼 → 閉眼（js/human-face-butterfly.js）
  if (mothFrame) return mothFrame;
  if (who.sitting && who.sitting.bed && set.blink && set.blink[2] && set.blink[2].complete && set.blink[2].naturalWidth) return set.blink[2];   // 躺床：正面閉眼
  if (who.soothingT > 0 && set.blink && set.blink[2] && set.blink[2].complete && set.blink[2].naturalWidth) return set.blink[2];   // 疏導中：正面閉眼
  const ouchReady = set.ouch && set.ouch.complete && set.ouch.naturalWidth;
  if (ouchReady && !who.vineCap && who.vineDazeT > .2) return set.ouch;   // 摔在地上暈
  if (ouchReady && !set.ouchGroundOnly && who.vineCap) return set.ouch;   // 被藤蔓纏住、拉走、倒吊、掉下來、摔在地上暈：痛的表情（js/vines.js）
  if (ouchReady && !set.ouchGroundOnly && who.rootT > 0 && !(who.gunT > 0) && !who.meleeSwing) return set.ouch;   // 被絲瓜小姐的藤綁住（開槍、揮擊時照樣用攻擊圖；js/loofah-lady.js）
  if ((who.vineDazeT > .2 || (who.vineCap && who.vineBounced)) && set.blink && set.blink[2] && set.blink[2].complete && set.blink[2].naturalWidth) return set.blink[2];   // 被藤蔓丟下來躺在地上暈：正面閉眼（js/vines.js）
  const sitFrame = sitPoseFrame(set, who);   // 坐在椅子上（側面）：腿彎起來
  if (sitFrame) return sitFrame;
  if (who.slipT > 0 && who.slipPose) {   // 踩到香蕉皮滑倒：定格在隨機挑的那張走路圖（js/golden-banana-king.js 的 bkSlip）
    const g = set[who.slipPose.dir] && set[who.slipPose.dir][who.slipPose.frame];
    if (g && g.complete && g.naturalWidth) return g;
  }
  if (who.gunT > 0) {   // 攻擊中：用面向目標的持槍圖（沒有該圖就照常）
    const gunKey = { front: 'gunFront', back: 'gunBack', left: 'gunLeft', right: 'gunRight' }[who.dir || 'front'];
    const g = set[gunKey] && set[gunKey][0];
    if (g && g.complete && g.naturalWidth) return g;
  }
  if (who.meleeSwing && set.swingLeft) {   // 近戰揮擊：前搖舉手、之後揮下；依目標方向挑四向之一
    const s = who.meleeSwing, dx = Math.cos(s.angle), dy = Math.sin(s.angle);
    const frames = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? set.swingLeft : set.swingRight) : (dy < 0 ? set.swingBack : set.swingFront);
    let down = s.age >= s.wind;
    if (s.stabs) {   // 柯林的突擊連刺：每刺一下的瞬間揮下，刺與刺之間收回舉手
      let last = -1; for (const ts of s.stabs) if (s.age >= ts) last = ts;
      down = last >= 0 && s.age - last < .13;
    }
    const g = frames[Math.min(down ? 1 : 0, frames.length - 1)];   // 只有一張的方向就一直用它
    if (g && g.complete && g.naturalWidth) return g;
  }
  if (!who.moving && who.dir === 'front' && who.blinkTime >= 0) {
    const blinkOrder = [0, 1, 2, 2, 1, 0];
    // 這張眨眼圖沒有（例如柯林基地便服少了全閉眼 0012）：往前用比較張開的那張；都沒有就用站著的圖（以前會畫成一塊方塊，眨眼時閃一下）
    for (let i = blinkOrder[Math.min(blinkOrder.length - 1, Math.floor(who.blinkTime / 0.07))]; i >= 0; i--) { const g = set.blink && set.blink[i]; if (g && g.complete && g.naturalWidth) return g; }
  }
  const frames = set[who.dir || 'front'];
  const walkOrder = TWO_FRAME_WALK.has(who.id || who.type) ? [1, 2] : [1, 0, 2, 0];
  return frames && frames[who.moving ? walkOrder[Math.floor(who.anim * 8) % walkOrder.length] : 0];
}
// 哨兵走路動畫：用這一幀實際移動的距離決定朝向與是否在走
function animateSentry(t, mx, my, dt) {
  t.moving = Math.hypot(mx, my) > 0.01;
  if (!t.moving) { t.anim = 0; t.dir = t.dir || 'front'; updateBlink(t, dt); return; }
  t.blinkTime = -1;
  const nd = Math.abs(mx) >= Math.abs(my) ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'back' : 'front');
  const sideways = (nd === 'left' || nd === 'right') !== (t.dir === 'left' || t.dir === 'right');   // 換成另一個軸（左右 ↔ 上下）
  const keep = typeof mealGuest === 'function' && mealGuest(t) && sideways && Math.max(Math.abs(mx), Math.abs(my)) < Math.min(Math.abs(mx), Math.abs(my)) * 1.6;   // 被邀請吃飯的人斜著走時：明顯換方向才轉身（不然左、上一直跳，看起來在閃，js/meal-invite.js）
  if (!keep) t.dir = nd;
  t.anim = (t.anim || 0) + dt;
}
const keys = {};                         // 目前按住的按鍵
const mapTransition = document.getElementById('mapTransition');
let mapTransitioning = false;
const elevatorMenu = document.getElementById('elevatorMenu');
let elevatorMenuOpen = false;
function closeElevatorMenu() { elevatorMenuOpen = false; elevatorMenu.classList.add('hidden'); }
function openElevatorMenu() {
  sfx('menu');
  elevatorMenuOpen = true;
  Object.keys(keys).forEach(key => { keys[key] = false; });
  document.getElementById('elevatorMessage').textContent = '選擇要前往的樓層（W／S 選擇、空白鍵確定）';
  renderElevatorFloors();
  elevatorMenu.classList.remove('hidden');
  document.getElementById('elevatorClose').focus();
}
document.getElementById('elevatorClose').addEventListener('click', () => { sfx('switch'); closeElevatorMenu(); });
elevatorMenu.addEventListener('click', e => { if (e.target === elevatorMenu) { sfx('switch'); closeElevatorMenu(); } });
// 電梯能去的樓層：放了電梯的地圖（名稱開頭要有樓層：「1F餐廳」「4F哨兵宿舍樓」「B3」…；舊寫法「B-3」也認得），高樓層排上面。
// 房間（溫特辦公室…）名稱前面也有樓層，但沒有電梯，所以不會出現在電梯選單。
// 劇情地圖（📖 劇情地圖編輯器的 data/story-maps.js）不列：劇情用的副本常常是從基地複製的（連電梯一起），列出來會出現兩個一樣的樓層。
const ELEVATOR_FLOOR_RE = /^\s*(B-?\d+F?|\d+F)\s*[-－・]?\s*/i;
const elevatorStoryOnly = (() => {   // 只存在劇情地圖裡的地圖 id（基地、戰鬥地圖也有同一個 id 的不算）
  if (typeof MAP_DATA_STORY === 'undefined') return new Set();
  const keep = new Set([...(typeof MAP_DATA_BATTLE !== 'undefined' ? MAP_DATA_BATTLE : []), ...(typeof MAP_DATA_BASE !== 'undefined' ? MAP_DATA_BASE : [])].map(m => m.id));
  return new Set(MAP_DATA_STORY.map(m => m.id).filter(id => !keep.has(id)));
})();
function elevatorFloors() {
  return mapList().map(m => {
    if (elevatorStoryOnly.has(m.id)) return null;   // 劇情地圖：電梯不停
    if (!(m.stamps || []).some(isElevatorStamp)) return null;   // 沒有電梯的房間：電梯不停
    const hit = ELEVATOR_FLOOR_RE.exec(String(m.name || '')); if (!hit) return null;
    const label = hit[1].toUpperCase().replace('-', ''), rest = String(m.elevatorName || '').trim() || String(m.name).slice(hit[0].length).trim();   // 「B-3」顯示成「B3」（正式寫法不加 -）；有填「電梯顯示名稱」就用它（例如 1F餐廳 顯示「餐廳、醫院」），沒填就用地圖名稱去掉樓層
    const n = label.startsWith('B') ? -Number(label.replace(/\D/g, '')) : Number(label.replace(/\D/g, ''));
    return { id: m.id, label, rest, n };
  }).filter(Boolean).sort((a, b) => b.n - a.n);
}
function renderElevatorFloors() {
  const box = elevatorMenu.querySelector('.elevator-floors'); if (!box) return;
  box.innerHTML = elevatorFloors().map(f => {
    const here = MAP && f.id === MAP.id;
    // 目前所在的樓層：名稱照樣顯示，後面加一個小一點的「．目前所在」
    return '<button type="button" data-floor="' + f.id + '"' + (here ? ' class="sel" disabled' : '') + '><b>' + f.label + '</b>' + (f.rest || here ? '<small>' + f.rest + (here ? '<em class="floor-here">．目前所在</em>' : '') + '</small>' : '') + '</button>';
  }).join('') || '<p>沒有可以去的樓層</p>';
}
// 鍵盤選樓層：W／S（↑／↓）在樓層之間移動（跳過目前所在的那層），空白鍵／Enter＝按下去
const elevatorFloorButtons = () => [...elevatorMenu.querySelectorAll('.elevator-floors [data-floor]')];
function stepElevatorFloor(dir) {
  const list = elevatorFloorButtons(); if (!list.length) return;
  let i = list.indexOf(document.activeElement);
  if (i < 0) i = list.findIndex(b => b.classList.contains('sel'));   // 還沒選：從目前所在的樓層開始往上／往下
  if (i < 0) i = dir > 0 ? -1 : list.length;
  for (let j = i + dir; j >= 0 && j < list.length; j += dir) if (!list[j].disabled) { list[j].focus(); sfx('blip'); return; }
}
function pressElevatorChoice() {
  const el = document.activeElement;
  if (!el || !elevatorMenu.contains(el) || !(el.matches('[data-floor]') || el.id === 'elevatorClose')) return;
  el.blur();   // 先放開焦點：按鈕本身不會在放開空白鍵時又被按一次
  el.click();
}
elevatorMenu.querySelector('.elevator-floors').addEventListener('click', e => {
  const button = e.target.closest('[data-floor]'); if (!button || button.disabled) return;
  sfx('button');
  closeElevatorMenu();
  enterPortal({ to: button.dataset.floor, elevator: true });
});
const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'];
const anyMoveKey = () => MOVE_KEYS.some(k => keys[k]);
// 移動鍵用「實體按鍵位置」判斷（e.code），不看按鍵名稱：
// 開著注音等中文輸入法時，按鍵名稱會變成 "Process"，按下和放開對不上 → 角色一直往某個方向走（卡鍵）。
const MOVE_CODES = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowLeft: 'arrowleft', ArrowDown: 'arrowdown', ArrowRight: 'arrowright' };
const keyOf = e => ({KeyE:'e',Enter:'enter',NumpadEnter:'enter',Space:' '}[e.code]) || MOVE_CODES[e.code] || String(e.key || '').toLowerCase();
const releaseMoveKeys = () => MOVE_KEYS.forEach(k => { keys[k] = false; });
// 切到別的視窗／分頁時，放開的訊號收不到 → 當作全部放開
window.addEventListener('blur', releaseMoveKeys);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseMoveKeys(); });
window.addEventListener('keydown', e => {
  const k = keyOf(e);
  if (mapTransitioning) {
    if (MOVE_KEYS.includes(k) || isInteractKey(k)) e.preventDefault();
    return;
  }
  if (typeof missionBoardOpen !== 'undefined' && missionBoardOpen) return;
  if (typeof workshopOpen !== 'undefined' && workshopOpen) return;   // 開發工坊打開時，按鍵不控制角色   // 作戰桌打開時，按鍵不控制角色（Esc／Enter 在 js/missions.js）
  if (supplyShopOpen || backpackOpen || settingsOpen) {   // 商店、背包、設定打開時：Esc 關閉，其他按鍵不控制角色
    if (k === 'escape') { e.preventDefault(); if (supplyShopOpen) closeSupplyShop(); else if (!(typeof armorScrapCloseConfirm === 'function' && armorScrapCloseConfirm())) closeBackpack(); }   // 防具箱的分解確認視窗開著：先只關它（js/backpack.js）
    else if (k.startsWith('arrow') || ((k === ' ' || k === 'enter') && !(e.target instanceof HTMLButtonElement))) e.preventDefault();   // 按鈕上按 Enter／空白鍵照常可以按
    return;
  }
  if (elevatorMenuOpen) {
    if (k === 'escape') { e.preventDefault(); closeElevatorMenu(); }
    else if (k === 'w' || k === 'arrowup' || k === 's' || k === 'arrowdown') { e.preventDefault(); stepElevatorFloor(k === 'w' || k === 'arrowup' ? -1 : 1); }   // W／S（↑／↓）：上下選樓層
    else if (isInteractKey(k)) { e.preventDefault(); if (!e.repeat) pressElevatorChoice(); }   // 空白鍵／Enter＝點選目前選到的樓層
    else if (MOVE_KEYS.includes(k)) e.preventDefault();
    return;
  }
  if (dialogueState) {
    if (k.startsWith('arrow') || k === ' ' || k === 'enter') e.preventDefault();
    if (dialogueState.choosing && ['arrowleft', 'arrowup', 'a', 'w', 'arrowright', 'arrowdown', 'd', 's'].includes(k)) { if (!e.repeat) { markDialogueChoice((dialogueState.choiceSel || 0) + (['arrowleft', 'arrowup', 'a', 'w'].includes(k) ? -1 : 1)); sfx('blip'); } return; }   // 換選項
    if (!e.repeat && (isInteractKey(k) || k === 'enter')) advanceDialogue();
    else if (!e.repeat && k === 'escape') { e.preventDefault(); closeDialogue(); }   // preventDefault：這次 Esc 用掉了（js/save.js 的 Esc 層級）
    return;
  }
  keys[k] = true;
  if(isInteractKey(k) && G && G.running && !G.over)e.preventDefault();
  if (k.startsWith('arrow') || k === ' ') e.preventDefault();   // 方向鍵／空白鍵不要捲動網頁
  if (!e.repeat && k === 'r' && G && G.running && !G.over && MAP_GUN && G.player && G.player.hp > 0) {
    if (typeof repairKeyTargets === 'function' && repairKeyTargets()) startToolboxRepair();   // 旁邊有受損的建築、身上有工具箱：R＝修理（js/equipment.js）
    else startReload(G.player);   // 平常：手動裝填手槍的彈匣（特殊子彈不用裝填）
  }
  if (npcArrangeMode) return;
  if (!e.repeat && isInteractKey(k) && G && G.running && !G.over) { // 互動鍵：Enter 或空白鍵（isInteractKey）
    holdPickupT = HOLD_PICKUP.first;   // 按住不放：過一下開始連續拾取（holdPickupTick）
    const elevator = (G.player && !G.player.sitting) ? elevatorNearPlayer() : null;
    const near = (G.player && !G.player.sitting) ? portalNearPlayer() : null;
    // 互動優先順序：① 拾取（異質碎片、地上的道具）→ ② 地圖物件（電梯、門、置物櫃…）
    // 隊員的疏導改成 C、急救是 F（js/equipment.js、js/shop.js），空白鍵不會再撿東西撿到一半變成疏導
    if (typeof poolPlayerDrowning === 'function' && poolPlayerDrowning() && useSwimRingNearPlayer()) {}   // 溺水中：空白鍵＝原地坐上救生圈（js/pool-tide.js、js/swim-ring.js），最優先
    else if (typeof pickShardsNearPlayer === 'function' && pickShardsNearPlayer()) {}   // 撿起地上的異質碎片（js/ore.js）
    else if (typeof pickupPropNearPlayer === 'function' && pickupPropNearPlayer() && useStoragePropNearPlayer(isPickupProp)) {}   // 拾取地上的道具（js/storage-lockers.js）
    else if (typeof useChickenNearPlayer === 'function' && useChickenNearPlayer()) {}   // 放下雞／撿鳥巢的蛋／抱起雞（js/chickens.js）
    else if (typeof useMealNearPlayer === 'function' && useMealNearPlayer()) {}   // 餐廳：拿餐盤、裝菜、坐下用餐、吃、回收（js/meal.js）
    else if (elevator) {
      if (elevator.mode === 'closed') {
        startElevatorOpen(elevator.stamp);
        sfx('elevator');
        const stamp = elevator.stamp;
        setTimeout(() => finishElevatorOpen(stamp), 550);
      } else if (elevator.mode === 'inside') openElevatorMenu();
    }
    else if (near) enterPortal(near.portal);   // 靠近出入口→進入另一張地圖
    else if (typeof useLadderNearPlayer === 'function' && useLadderNearPlayer()) {}   // 坐救生圈到梯子底下：收起救生圈爬上去（js/swim-ring.js）
    else if (typeof useTrackJump === 'function' && useTrackJump()) {}   // 站在捷運軌道邊：跳下去／跳上來（js/mrt-track.js）
    else if (typeof useCrackJump === 'function' && useCrackJump()) {}   // 站在最終 BOSS 戰的地板裂縫邊：跳過裂縫（js/crack-jump.js）
    else if (typeof usePoolPlatformJump === 'function' && usePoolPlatformJump()) {}   // 站在抽乾的平台邊上：跳下去（js/pool-platform.js）
    else if (typeof usePoolPlatformNearPlayer === 'function' && usePoolPlatformNearPlayer()) {}   // 坐救生圈到抽水機平台旁邊（深水時）：上岸（js/pool-platform.js）
    else if (typeof useSwimRingShore === 'function' && useSwimRingShore()) {}   // 坐救生圈划到深水區邊上：收起泳圈、站到岸上（js/swim-ring.js）
    else if (typeof useSwimRingNearPlayer === 'function' && useSwimRingNearPlayer()) {}   // 深水區岸邊：坐上救生圈下水（js/swim-ring.js）
    else if (typeof pickShardsNearPlayer === 'function' && pickShardsNearPlayer()) {}   // 撿起地上的異質碎片（js/ore.js）
    else if (useStoragePropNearPlayer()) {}      // 鑰匙拾取與置物箱解鎖
    else if (useCampInteractionNearPlayer(true)) {}
    else if (useAmmoRefillNearPlayer()) {}      // 靠近營地的補彈藥箱→照明彈、螢光漆彈補到 20 發（js/flare.js）
    else if (useAmmoCrateNearPlayer()) {}       // 靠近彈藥箱→打開拿裡面的東西（只能開一次）
    else if (toggleIronGateNearPlayer()) {}
    else if (typeof usePracticeDoorNearPlayer === 'function' && usePracticeDoorNearPlayer()) {}   // 訓練室的門：訓練選單（js/practice.js）
    else if (toggleDoorNearPlayer()) {}         // 靠近手動門→開門／關門
    else if (typeof useMrtLockNearPlayer === 'function' && useMrtLockNearPlayer()) {}   // 捷運閘門刷卡、入口解封（js/mrt-locks.js）
    else if (typeof useNpcChatNearPlayer === 'function' && useNpcChatNearPlayer()) {}   // 有人在閒聊：聽閒聊（js/npc-chats.js）
    else if (typeof useWardrobeNearPlayer === 'function' && useWardrobeNearPlayer()) {}   // 衣櫃：服裝介面（js/costumes.js）
    else if (typeof useGachaNearPlayer === 'function' && useGachaNearPlayer()) {}   // 扭蛋機（js/gacha.js）
    else if (typeof useClawNearPlayer === 'function' && useClawNearPlayer()) {}   // 夾娃娃機（js/claw-machine.js）
    else if (typeof useBestiaryNearPlayer === 'function' && useBestiaryNearPlayer()) {}   // 2F應變中心的電腦：電腦桌面（音樂、踩地雷、新接龍、怪物圖鑑；js/pc-desktop.js）
    else if (typeof useStoveNearPlayer === 'function' && useStoveNearPlayer()) {}   // 廚房工作台的爐灶：煮生食（js/cooking.js）
    else if (typeof useCabinetNearPlayer === 'function' && useCabinetNearPlayer()) {}   // 置物櫃：放東西（js/storage-cabinet.js）
    else if (typeof useArmorChestNearPlayer === 'function' && useArmorChestNearPlayer()) {}   // 裝備箱：防具視窗（js/backpack.js）
    else if (typeof useTargetTableNearPlayer === 'function' && useTargetTableNearPlayer()) {}   // 射擊訓練室的桌子：練習射擊（js/target-practice.js）
    else if (typeof usePosterNearPlayer === 'function' && usePosterNearPlayer()) {}   // 查看海報（js/posters.js）
    else if (typeof tryLockedDoorNearPlayer === 'function' && tryLockedDoorNearPlayer()) {}   // 鎖住的房門：溫特說「好像被鎖住了」（js/locked-doors.js）
    else if (typeof tryPictureDoorNearPlayer === 'function' && tryPictureDoorNearPlayer()) {}   // 「只是圖片」的門（例如池核的門）：播打不開的音效（js/doors.js）
    else if (typeof missionTableUsable === 'function' && missionTableUsable()) openMissionBoard();   // 作戰桌／作戰螢幕（js/missions.js；旁邊的椅子或人更近時讓給它們）
    else if (typeof vendingNearPlayer === 'function' && vendingNearPlayer()) openVendingMachine();   // 販賣機：只賣飲料（js/shop.js）
    else if (typeof drinkShopNearPlayer === 'function' && drinkShopNearPlayer()) openDrinkShop();   // 飲料店：只賣飲料（js/shop.js）
    else if (typeof backroomShopNearPlayer === 'function' && backroomShopNearPlayer()) openBackroomShop();   // 後室商店：杏仁水、賣東西（js/shop.js）
    else if (typeof shopCounterNearPlayer === 'function' && shopCounterNearPlayer()) openSupplyShop();   // HOME Mart 結帳櫃台：商店
    else {
      const actor = interactionNearPlayer();
      // 戰鬥區的隊員：空白鍵對他們沒作用（C＝疏導、F＝急救，js/equipment.js、js/shop.js），
      // 所以旁邊站著（或躺在隔壁行軍床上）的隊員不擋空白鍵：照樣可以擦塗鴉、坐下、躺床
      if (actor && !(actor.kind === 'tower' && !MAP_SAFE) && canTalk(actor)) openDialogue(actor);   // 沒有台詞的人：空白鍵照樣可以坐下、擦塗鴉
      else if (typeof graffitiNearPlayer === 'function' && graffitiNearPlayer()) startGraffitiErase(graffitiNearPlayer());   // 擦掉塗鴉（js/graffiti.js）
      else toggleSit();                   // 附近沒有角色才判定座位
    }
  }
});
const isInteractKey = k => k === ' ' || k === 'enter';   // Space／Enter 互動（E 鍵已拿掉：對話也可以用滑鼠點對話框）
// （出入口（走到門旁按 Space 進入另一張地圖）…：搬到 js/portals.js，架構整理階段 5）
// ---- 滑鼠所在格（建築放置預覽用）----
let hoverCell = null;
function spawnGroundRipple(clientX, clientY) {
  const wrap = document.getElementById('wrap'), rect = wrap.getBoundingClientRect();
  const ripple = document.createElement('span'); ripple.className = 'ground-ripple';
  ripple.style.left = (clientX - rect.left) + 'px'; ripple.style.top = (clientY - rect.top) + 'px';
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  wrap.appendChild(ripple);
}

// （地面情境選單：指定格子召喚哨兵…：搬到 js/ground-menu.js，架構整理階段 5）
// ---- 鏡頭（相框位置）：跟著玩家，碰到地圖邊緣就停 ----
let cam = { x: 0, y: 0 };
function updateCamera() {
  if (typeof vineCameraHold === 'function' && vineCameraHold()) return;   // 被藤蔓吊走：鏡頭停在原地（js/vines.js）
  if (typeof mothCameraEase === 'function' && mothCameraEase()) return;   // 被人面蝶后丟下來：鏡頭慢慢跟過去，不要一下子切換（js/moth-boss.js）
  const p = G && G.player;
  const mapW = COLS * CELL, mapH = ROWS * CELL;
  const vw = viewW(), vh = viewH();                  // 相框換算成世界座標的大小（含縮放）
  cam.x = p ? Math.max(0, Math.min(mapW - vw, p.x - vw / 2)) : 0;
  cam.y = p ? Math.max(0, Math.min(mapH - vh, p.y - vh / 2)) : 0;
  if (mapW <= vw) cam.x = (mapW - vw) / 2;           // 地圖比畫面小 → 置中
  if (mapH <= vh) cam.y = (mapH - vh) / 2;
  if (typeof bossCinemaCamera === 'function') bossCinemaCamera();   // BOSS 出場演出：鏡頭滑到出場的地方（js/boss-cinema.js）
}

// ---- 遊戲狀態 ----
let G;
function newGame() {
  if (StoryScene.active()) { StoryScene.prepare(); return; }
  if (typeof resetBossCinema === 'function') resetBossCinema();   // 上一場還在演 BOSS 出場：收掉（js/boss-cinema.js）
  StoryScene.leave();
  document.getElementById('screenShade').classList.remove('player-dying');   // 溫特陣亡動畫的變暗效果
  applyOutfits();   // 依這張地圖是安全區或戰鬥區，換成 A／B 造型
  closeElevatorMenu();
  closeSupplyShop(true); closeBackpack(true); closeSettings(true);
  if (!MAP_STORY && typeof pausedBattle !== 'undefined' && pausedBattle) dropPausedBattle();   // 不是走回暫停中的戰場：那場作戰作廢（js/combat-progress.js）
  if (typeof onGiftNewGame === 'function' && !MAP_STORY && !(typeof practiceOn === 'function' && practiceOn())) onGiftNewGame();   // 出勤後大家又可以收禮
  if (typeof rememberSanitySP === 'function') rememberSanitySP();   // 換地圖前先記住目前的 SP（js/sanity.js）
  if (typeof rememberGuideSP === 'function') rememberGuideSP();
  if (typeof rememberVitals === 'function') rememberVitals();   // 換地圖前記住溫特和隊員的 HP、負荷（js/vitals.js）
  if (typeof resetSmilers === 'function') resetSmilers();   // 黑暗中的笑臉（js/smiler.js）
  if (typeof onSortieNewGame === 'function' && !MAP_STORY && !(typeof practiceOn === 'function' && practiceOn())) onSortieNewGame();   // 出勤時吃掉補給、回基地清掉效果（js/sortie-supply.js）
  setNpcArrangeMode(false);
  setPaused(false);
  document.getElementById('systemNotices').replaceChildren();
  G = {
    phase: 'ready', money: window.TEST_MODE ? Math.max(START.money, 99999) : START.money,
    campWarningAt: -Infinity,
    guide: START.guide, guideMax: START.guideMax, guideRegen: START.guideRegen,
    grid: {}, towers: [], npcs: [], obstacles: [], enemies: [], effects: [], acidPools: [], mapDestroyed: new Set(),
    recentMonsterSpawns: [],
    selType: null,
    battle: { kills: {}, crystals: 0, cores: 0, got: [], spent: 0, time: 0 },   // 這一局的統計（結算畫面用，js/battle-result.js）
    running: false, over: false, won: false, damageVignetteT: 0, cameraShakeT: 0,
  };
  // 錢：基地裡用錢包的錢；戰鬥地圖用這張地圖的作戰經費（上面的 START.money，來自地圖規則）
  if (MAP_SAFE && !MAP_STORY && !window.TEST_MODE && typeof walletGet === 'function') G.money = walletGet();
  if (MAP_STORY) G.money = typeof pausedBattle !== 'undefined' && pausedBattle ? pausedBattle.G.money : walletGet();   // 劇情地圖：只顯示暫停中那場作戰的經費（從基地來的就是錢包），不動錢包
  // 出勤：應變中心錢包裡的錢全部帶出來，加在這張地圖的作戰經費上（回基地時剩多少就帶回多少，js/progression.js）
  if (!MAP_SAFE && !window.TEST_MODE) {
    const moneyGiven = typeof missionMoneyGiven === 'function' && missionMoneyGiven(MAP && MAP.id);
    if (moneyGiven) G.money = 0;   // 這張地圖的作戰經費只給一次，新手區也一樣（js/missions.js）
    // 第一次進新手區：只用地圖編輯器設的作戰經費，不疊加基地錢包
    if ((moneyGiven || !isNewbieMap()) && typeof walletGet === 'function') G.money += walletGet();
  }
  if (typeof renderBuildQuickSlots === 'function') renderBuildQuickSlots();   // 下方建築欄：這張地圖能蓋的（新手區只有幾種，js/build.js）
  if (isNewbieMap() && !window.TEST_MODE) {   // 新手區：照明彈裝好在彈匣、防護頭盔放在裝備箱（data/balance.js 的 NEWBIE_START）
    const bullets = bulletState(), mag = magState();
    bullets.owned.flare = true; bullets.n.flare = NEWBIE_START.flares;
    if (!magazineCarries('flare')) { const load = Array.from({ length: magSlotCount() }, (_, k) => mag.load[k] || null); load[Math.max(0, load.indexOf(null))] = 'flare'; mag.load = load; }
    for (const id of NEWBIE_START.gear) if (equipDef(id) && !equipState.owned[id]) equipState.owned[id] = 1;
    saveEquipment();
  }
  if (typeof stockCampAmmoForMapStart === 'function' && !window.TEST_MODE) stockCampAmmoForMapStart();   // 新手區、Y25區地下街：營地彈藥箱一開始就有照明彈（js/camp-supply.js 的 AMMO_BOX.mapStart）
  if (G.battle && !MAP_SAFE) G.battle.budget = G.money;
  computeFlow();
  seedMapObstacles();   // 把地圖裡預設的「可破壞障礙物」擺上場
  setupStorageBoxWalls();
  if (typeof setupPropCollisions === 'function') setupPropCollisions();   // 販賣機、營地箱子自帶的擋路格（js/prop-collisions.js）
  setupDoors();        // 門一開始都關著（js/doors.js）
  if (typeof setupMrtLocks === 'function') setupMrtLocks();   // 捷運閘門、封鎖的入口（js/mrt-locks.js）
  if (typeof setupBreakableWalls === 'function') setupBreakableWalls();   // 可炸開的牆：一開始都是完整的（js/breakable-walls.js）
  if (typeof setupMrtTrains === 'function') setupMrtTrains();   // 捷運列車到站、離站（js/mrt-train.js）
  if (typeof setupStreetVehicles === 'function') setupStreetVehicles();   // K56 路邊會暴衝的機車、腳踏車（js/street-vehicles.js）
  if (typeof restoreStoryBuilds === 'function') restoreStoryBuilds();   // 劇情地圖：上次蓋的建築擺回去（js/combat-progress.js）
  computeFlow();        // 地圖障礙物接管舊固定碰撞後，重算可走路線
  seedCores();
  if (typeof seedFinalStage === 'function') seedFinalStage();   // 最終關卡（台北車站大廳）的塔防波次（js/final-stage.js）
  if (typeof seedFinalFight === 'function') seedFinalFight();   // 最終 BOSS 戰：登場、地板裂開（js/final-fight.js）
  if (typeof seedFogTrees === 'function') seedFogTrees();   // 霧樹：燒掉就散掉那一區的霧（js/fog.js）
  if (typeof seedVines === 'function') seedVines();   // 森林的垂吊藤蔓（js/vines.js）
  if (typeof seedLeafPiles === 'function') seedLeafPiles();   // 森林的樹葉堆：燒掉露出道具或小史萊姆（js/leaf-piles.js）
  if (typeof seedChickens === 'function') seedChickens();   // 森林的鳥巢和雞（js/chickens.js）
  if (typeof seedEliteGuards === 'function') seedEliteGuards();   // 守在核心旁的菁英怪（js/elite-bird-head.js）
  if (typeof seedCapKing === 'function') seedCapKing();   // 順順宮主：核心躲在 9 頂大宮帽其中一頂（js/elite-cap-king.js）
  if (typeof seedMothBoss === 'function') seedMothBoss();   // 抱著核心換區飛的人面蝶后（js/moth-boss.js）
  if (typeof seedMilkfishKing === 'function') seedMilkfishKing();   // 守在核心旁的虱目魚王（js/milkfish-king.js）
  if (typeof seedPearlElder === 'function') seedPearlElder();   // 抱著自己的核心閒晃的珍珠大童（js/pearl-elder.js）
  if (typeof seedBigSlime === 'function') seedBigSlime();   // Y25 地下街：肚子裡包著核心、待在原地的大史萊姆（js/big-slime.js）
  if (typeof seedPoolBoss === 'function') seedPoolBoss();   // 池核：守在深水區核心旁的巨大比基尼小丑魚（js/pool-boss.js）
  if (typeof seedFishKing === 'function') seedFishKing();   // W118區 地下水池右上角的魚頭王（js/fish-king.js）
  if (typeof seedLoofahQueen === 'function') seedLoofahQueen();
  if (typeof seedRatKing === 'function') seedRatKing();   // 花蓮老鼠王：躲在鐵軌底下，核心醒了就冒出來（js/rat-king.js）
  if (typeof seedGourdKing === 'function') seedGourdKing();   // 葫蘆猴王：躲在 BOSS 牆後面，核心醒了就撞牆出來（js/gourd-king.js）
  if (typeof seedBananaEmperor === 'function') seedBananaEmperor();   // 金蕉大王：守在核心旁邊、大隻隊員＋兩隻金蕉王（js/banana-emperor.js）   // 絲瓜女王：核心吊在她頭上、農田長藤蔓、3 隻絲瓜小姐守著（js/loofah-queen.js）
  if (typeof arriveVitals === 'function' && !MAP_STORY) arriveVitals();   // 剛回應變中心：暴走的降回邊緣、重傷的住院（js/vitals.js）
  if (!MAP_STORY) {     // 劇情地圖：只有溫特一個人，隊友和場景 NPC 都不會跟進來
    spawnSentries();      // 三位哨兵開場就在基地（隨機位置）
    if (typeof achieveOnSortie === 'function') achieveOnSortie();   // 成就：同時帶著○○出勤
    spawnWanderers();     // 場景 NPC 只會在亮處自由走動
    if (typeof spawnBaseWinter === 'function') spawnBaseWinter();   // 艾德林帶隊回來：溫特在應變中心（js/missions.js）
  }
  const [px, py] = playerSpawnPos();
  const playerMaxHp = PLAYER_CHARACTER !== 'winter' && TYPES[PLAYER_CHARACTER] ? TYPES[PLAYER_CHARACTER].hp : PLAYER.hp ?? 100;   // 操作艾德林：用艾德林自己的 HP
  G.player = { char: PLAYER_CHARACTER, x: px, y: py, hp: playerMaxHp, maxhp: playerMaxHp, hitT: 0, underAttackT: 0, dir: 'front', moving: false, anim: 0, blinkWait: 2 + Math.random() * 3, blinkTime: -1 };
  if (PREVIEW) placePreviewSpawn();   // 地圖編輯器「▶ 預覽遊戲」：測試用的出生點（PREVIEW_SPAWN）
  if (typeof leaderOnSpawn === 'function') leaderOnSpawn();   // 艾德林帶隊：出勤補給的效果（js/leader-skills.js）
  if (typeof afterVitalsSpawn === 'function') afterVitalsSpawn();   // 溫特的 HP 帶到這張地圖、住院的隊員躺上病床（js/vitals.js）
  updateCamera();
  if (typeof restoreSanitySP === 'function') restoreSanitySP();   // SP 帶到這張地圖，不補滿（js/sanity.js）
  updateHUD();
  updateBuildToggle();
}

// ---- 「▶ 預覽遊戲」的出生點（只在地圖編輯器的預覽裡，正式遊戲不受影響）：方便測試某個區域 ----
// 地圖名稱 → { to: 通往哪張地圖的出入口 }：有好幾格的出入口就站中間那格旁邊（跟從那張地圖走過來一樣）
const PREVIEW_SPAWN = {
  '04. 池核': { to: 'R89區-紅線捷運站' },   // 地圖最右上方的捷運站出入口
};
function placePreviewSpawn() {
  const cfg = MAP && PREVIEW_SPAWN[MAP.name]; if (!cfg || typeof mapPortals === 'undefined') return;
  const all = typeof MAPS_DEFAULT !== 'undefined' ? MAPS_DEFAULT : mapList();   // 預覽時的地圖清單只有這一張：用全部地圖查出入口通往哪裡
  const hits = mapPortals.filter(p => !p.elevator && (all.find(m => m.id === p.to) || {}).name === cfg.to);
  if (!hits.length) return;
  hits.sort((a, b) => a.c - b.c || a.r - b.r);
  placePlayerNearPortal(hits[Math.floor((hits.length - 1) / 2)]);
}
// ---- 玩家出生點：基地地圖可指定格子；其他情況優先站營地，再找空地 ----
function playerSpawnPos() {
  if (MAP_SAFE && MAP && Array.isArray(MAP.playerSpawn) && MAP.playerSpawn.length === 2) {
    const [c0, r0] = MAP.playerSpawn.map(Number);
    if (Number.isInteger(c0) && Number.isInteger(r0) && inGrid(c0, r0)) {
      const exact = center(c0, r0), exactKey = c0 + ',' + r0;
      if (!isWall(c0, r0) && !isEntrance(c0, r0) && !G.grid[exactKey] && !playerBlocked(...exact)) return exact;
      const nearby = [];
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) nearby.push([c, r]);
      nearby.sort((a, b) => Math.abs(a[0] - c0) + Math.abs(a[1] - r0) - Math.abs(b[0] - c0) - Math.abs(b[1] - r0));
      for (const [c, r] of nearby) {
        if (isWall(c, r) || isEntrance(c, r) || G.grid[c + ',' + r]) continue;
        const pos = center(c, r);
        if (!playerBlocked(...pos)) return pos;
      }
    }
  }
  const camp = typeof campSpawnCells === 'function' ? campSpawnCells() : [];   // 有營地：站在營地裡（js/sentry.js），有燈照到的優先
  // 照那一格「站上去會在幾樓」判斷擋不擋（營地在 2 樓的地圖，用 1 樓的規則看會整片被擋，就跑去站地圖中間了）
  const spawnBlocked = (c, r) => { const [x, y] = center(c, r); return playerBlocked(x, y, { x, y, floor: spawnFloorAt(c, r) }); };
  const campOk = camp.filter(([c, r]) => !spawnBlocked(c, r));
  const campPick = campOk.find(([c, r]) => typeof isLit !== 'function' || isLit(...center(c, r))) || campOk[0];
  if (campPick) return center(...campPick);
  for (const k of campCells) { const [c, r] = k.split(',').map(Number); if (inGrid(c, r) && !spawnWallAt(c, r) && !isEntrance(c, r)) return center(c, r); }
  const start = typeof boxStartCells === 'function' ? boxStartCells().find(([c, r]) => !spawnBlocked(c, r)) : null;   // 沒營地的地圖：站在營地箱子前面（js/sentry.js）
  if (start) return center(...start);
  // 沒有指定出生點、也沒有營地（例如基地編輯器預覽餐廳）：只站在「有畫地板」的格子上，
  // 地圖外圍沒畫東西、又沒標成牆的黑色空地不算（以前會從左下角那格出生，跑到地圖外面）
  const ok = (c, r) => inGrid(c, r) && !spawnWallAt(c, r) && !isEntrance(c, r) && !G.grid[c + ',' + r] && groundDrawnAt(c, r) && !spawnBlocked(c, r);
  const nearest = (c0, r0, list) => list.slice().sort((a, b) => Math.hypot(a[0] - c0, a[1] - r0) - Math.hypot(b[0] - c0, b[1] - r0))[0];
  const cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (ok(c, r)) cells.push([c, r]);
  if (cells.length) {
    const elevator = (MAP && MAP.stamps || []).find(s => typeof isElevatorStamp === 'function' && isElevatorStamp(s));
    if (elevator) { const t = mapTileById(elevator.id); return center(...nearest(elevator.c + mapStampW(elevator, t) / 2 - .5, elevator.r + mapStampH(elevator, t), cells)); }   // 有電梯：站在電梯門口
    const mc = cells.reduce((s, [c]) => s + c, 0) / cells.length, mr = cells.reduce((s, [, r]) => s + r, 0) / cells.length;
    return center(...nearest(mc, mr, cells));   // 不然站在地板範圍的中間附近
  }
  for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) if (inGrid(c, r) && !isWall(c, r) && !isEntrance(c, r)) return center(c, r);
  return center(Math.floor(COLS / 2), ROWS - 1);
}
// 這一格有沒有畫地面：地面類圖層（地板、地面裝飾…）有小圖，或被這些圖層的大圖蓋到
function groundDrawnAt(c, r) {
  const groundLayers = (typeof MAP_LAYER_ORDER !== 'undefined' ? MAP_LAYER_ORDER : []).filter(lid => lid !== 'top' && !isOccLayer(lid));
  if (groundLayers.some(lid => MAP.layers && MAP.layers[lid] && MAP.layers[lid][c + ',' + r])) return true;
  return (MAP.stamps || []).some(s => {
    if (!groundLayers.includes(s.layer || 'top')) return false;
    const t = mapTileById(s.id); if (!t) return false;
    const c0 = s.c + (s.ox || 0) / CELL, r0 = s.r + (s.oy || 0) / CELL;
    return c + .5 >= c0 && c + .5 < c0 + mapStampW(s, t) && r + .5 >= r0 && r + .5 < r0 + mapStampH(s, t);
  });
}
// ---- 玩家移動與碰撞（牆、哨兵、障礙物都擋路；水平垂直分開判斷可貼牆滑行）----
// who：照誰的樓層判斷（沒給＝溫特；礦物碎片會給自己，js/ore.js）
function playerBlocked(x, y, who = null) {
  const r = PLAYER.r;
  return onFloorDo(who || G.player, () => {   // 溫特在幾樓就照幾樓的規則（js/pathfinding.js）
  for (const [sx, sy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const px = x + sx, py = y + sy;
    const [c, rr] = cellAt(px, py);
    if (!inGrid(c, rr) || gridAtPointForWalker(px, py)) return true;   // 建築只擋同一層的人；微調過位置的照微調後的範圍（js/build.js）
    if (solidBlocksPoint(px, py) && !(typeof escalatorSideSolidIgnored === 'function' && escalatorSideSolidIgnored(x, y, px, py))) return true;      // 不可穿透（含像素微調）；踩在側面手扶梯走道上時，手扶梯底下的紅格不擋（js/escalators.js）
    if (typeof deepWaterBlocksPlayer === 'function' && deepWaterBlocksPlayer(px, py)) return true;   // 深水區：沒坐救生圈走不進去（js/swim-ring.js）
    if (typeof poolPlatformBlocksPlayer === 'function' && poolPlatformBlocksPlayer(px, py)) return true;   // 深水裡的抽水機平台：用走的上不去，只能從救生圈上岸（js/pool-platform.js）
  }
  // 邊緣碰撞（薄牆，js/pathfinding.js）：四個角再加四邊的中點，薄牆的一端剛好卡在身體中間也擋得到
  for (const [sx, sy] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, -r], [0, r], [-r, 0], [r, 0]]) if (edgeWallBlocksPoint(x + sx, y + sy)) return true;
  if (typeof escalatorSideBlocks === 'function' && escalatorSideBlocks(x, y + ESCALATOR.footDy)) return true;   // 側面手扶梯的扶手、外殼（看腳的位置，js/escalators.js）
  if (typeof bigPearlBlocksPlayer === 'function' && bigPearlBlocksPlayer(x, y)) return true;   // 珍珠大童的大珍珠（js/pearl-elder.js）
  if (!who && typeof poolBossBlocksPlayer === 'function' && poolBossBlocksPlayer(x, y)) return true;   // 池核 BOSS 巨大比基尼小丑魚的身體（js/pool-boss.js）
  return false;
  });
}
// 救援機制：角色若被卡在牆／建築裡（例如放置時的邊角誤差），
// 由近到遠繞圈找最近的空位，把角色推出去。
// 落點要「有地方走」：至少往上下左右其中一邊能直走 RESCUE_ROOM 像素。
// 不然會被推進牆裡的小空隙（例如池核 24,13「只是圖片」的門：門洞上半段沒擋、四周都是牆），
// 卡在裡面出不來，畫面上頭還會從門上面的牆冒出來。找不到這種落點才退回「最近的空位」。
const RESCUE_ROOM = 28;
function rescueRoomy(x, y, blockedFn) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let ok = true;
    for (let s = 4; s <= RESCUE_ROOM && ok; s += 4) if (blockedFn(x + dx * s, y + dy * s)) ok = false;
    if (ok) return true;
  }
  return false;
}
function rescueStuck(p, blockedFn) {
  if (!blockedFn(p.x, p.y)) return false;
  let first = null;   // 最近的空位（備用）
  for (let d = 6; d <= CELL * 5; d += 6) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d;
      if (blockedFn(x, y)) continue;
      if (rescueRoomy(x, y, blockedFn)) { p.x = x; p.y = y; return true; }
      if (!first) first = [x, y];
    }
  }
  if (first) { [p.x, p.y] = first; return true; }
  return false;
}

// （坐椅子…：搬到 js/sit.js，架構整理階段 5）
// ---- 衝刺：按 Shift，DASH.time 秒內走路速度 ×DASH.mul（跟跑鞋、腎上腺素等加成相乘：腎上腺素中就是腎上腺素的速度再 ×2），冷卻 DASH.cd 秒 ----
// trail：衝刺時身後的殘影（每隔幾秒留一個、留多久）；基地、戰鬥地圖都可以衝
const DASH = { mul: 2, time: .5, cd: 3, trailGap: .035, trailLife: .25 };
let dashPressedAt = -1;
window.addEventListener('keydown', e => {
  if (e.key !== 'Shift' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  dashPressedAt = performance.now();   // 真正開始衝刺在 updatePlayer（選單開著、坐著、被纏住時不會衝）
});
// dashPart：這一格（dt）有幾成時間在衝刺（最後一格只衝一部分），所以不管畫面幾 fps，衝刺都剛好 DASH.time 秒
const dashMul = p => 1 + (DASH.mul - 1) * ((p && p.dashPart) || 0);
function startDashIfPressed(p, dt) {
  if (dashPressedAt < 0) return;
  const fresh = performance.now() - dashPressedAt < 150; dashPressedAt = -1;
  if (!fresh || p.dashCd > 0 || p.hp <= 0) return;   // 冷卻中：沒反應
  if (p.swimRing) return;   // 坐在救生圈上：只能慢慢划水，不能衝刺（js/swim-ring.js）
  p.dashPart = Math.min(1, DASH.time / dt); p.dashT = Math.max(0, DASH.time - dt); p.dashCd = DASH.cd - dt; p.dashTrail = [];   // 這一格就開始衝
  if (typeof sfxAt === 'function') sfxAt('swordSwing', p.x, p.y, .32, 'dash');   // 咻一聲
}
function updatePlayer(dt) {
  const p = G.player; if (!p) return;
  p.dashPart = dt > 0 ? Math.min(dt, p.dashT || 0) / dt : 0;   // 衝刺剩下的時間、冷卻
  p.dashT = Math.max(0, (p.dashT || 0) - dt); p.dashCd = Math.max(0, (p.dashCd || 0) - dt);
  if (p.hp > 0 && p.hp < p.maxhp && typeof equipHpRegen === 'function' && equipHpRegen()) p.hp = Math.min(p.maxhp, p.hp + equipHpRegen() * dt);   // 急救腰包：慢慢回血（js/equipment.js）
  if (p.swimRing) { p.dashPart = 0; p.dashT = 0; }   // 衝刺到一半坐上救生圈：衝刺立刻停掉
  if (npcArrangeMode) { p.moving = false; p.anim = 0; return; }
  if (p.mrtRide || p.rkHeld || p.escRush) { p.moving = false; p.anim = 0; return; }   // 搭捷運：跟著列車動（js/mrt-train.js）；escRush：陷阱手扶梯往下衝（js/escalators.js）
  if (p.vineCap || p.vineDazeT > 0) { p.moving = false; p.anim = 0; return; }   // 被藤蔓吊走、摔下來頭暈（js/vines.js）
  if (typeof updateLeader === 'function' && updateLeader(p, dt)) { p.moving = false; p.anim = 0; p.dir = 'front'; return; }   // 艾德林帶隊：治癒光環、技能冷卻；詠唱中站著不動（js/leader-skills.js）
  if (p.soothingT > 0) {                // 疏導中：站定、正面閉眼（按移動鍵會中斷疏導、急救，js/channel-actions.js）
    p.soothingT = Math.max(0, p.soothingT - dt);
    p.moving = false; p.anim = 0; p.dir = 'front';
    return;
  }
  if (p.sitting) {                      // 坐著：不判定碰撞（椅子本來就是不可穿透），按移動鍵才起身
    if (!anyMoveKey()) { p.moving = false; p.anim = 0; updateBlink(p, dt); return; }
    standUp();
  }
  if (typeof poolJumpUpdate === 'function' && poolJumpUpdate(p, dt)) { p.moving = false; p.anim = 0; return; }
  if (typeof trackJumpUpdate === 'function' && trackJumpUpdate(p, dt)) { p.moving = false; p.anim = 0; return; }   // 跳下、跳上捷運軌道中（js/mrt-track.js）
  if (p.poolFall && typeof poolFallStep === 'function' && poolFallStep(p, dt)) { p.dashT = 0; p.dashPart = 0; return; }   // 失足掉進深水：搖晃、掉下去、掙扎往岸邊游（js/pool-fall.js）   // 從抽水機平台跳下去、摔在地上頭暈（js/pool-platform.js）
  rescueStuck(p, playerBlocked);          // 被卡住時自動移到可走位置，不顯示除錯符號
  if (p.rootT > 0) { p.moving = false; p.anim = 0; p.knockT = 0; return; }   // 被絲瓜藤纏住：不能移動（js/loofah-lady.js）
  // 被撞飛、滑倒的滑行：碰撞優先——跟走路一樣，除了「這個位置有沒有被擋」，也檢查有沒有穿過邊緣碰撞（薄牆）
  const knockBlocked = (x, y) => playerBlocked(x, y) || (typeof edgeWallCrossed === 'function' && edgeWallCrossed(p.x, p.y, x, y, PLAYER.r));
  if (p.sleepT > 0 || p.mothWakeT > 0) { p.moving = false; p.anim = 0; stepActorKnock(p, dt, knockBlocked); return; }   // 吸了人面蝶的睡眠鱗粉：睡著、正在爬起來都不能動（js/human-face-butterfly.js）
  if (stepActorKnock(p, dt, knockBlocked)) { p.moving = false; p.anim = 0; return; }   // 被鳥頭人撞飛：滑行中不能走（js/bird-head.js）
  if (p.slipDizzyT > 0) { p.moving = false; p.anim = 0; return; }   // 踩香蕉皮滑去撞到東西：頭暈不能動（js/golden-banana-king.js）
  if (p.drowning && !p.swimRing && typeof poolFallPlayerSwim === 'function') {   // 水漲上來溺水（js/pool-tide.js）：跟失足掉進水裡一樣，用游泳的速度慢慢游（走路速度 × POOL_FALL.swimMul），不能衝刺
    p.dashT = 0; p.dashPart = 0; p.moving = false;
    poolFallPlayerSwim(p, dt);
    if (!p.moving) { p.anim = 0; updateBlink(p, dt); }
    return;
  }
  startDashIfPressed(p, dt);   // Shift：衝刺（能走路的時候才算）
  const dx = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
  const dy = ((keys['s'] || keys['arrowdown']) ? 1 : 0) - ((keys['w'] || keys['arrowup']) ? 1 : 0);
  p.moving = !!(dx || dy);
  if (!p.moving) {
    p.anim = 0;
    updateBlink(p, dt);
    return;
  }
  p.blinkTime = -1;
  if (Math.abs(dx) >= Math.abs(dy) && dx) p.dir = dx < 0 ? 'left' : 'right';
  else if (dy) p.dir = dy < 0 ? 'back' : 'front';
  p.anim += dt;
  const len = Math.hypot(dx, dy), step = PLAYER.speed * (typeof equipSpeedMul === 'function' ? equipSpeedMul() : 1) * dashMul(p) * dt   // 輕量跑鞋、腎上腺素（js/equipment.js）× 衝刺
    * (typeof slowFactorAt === 'function' ? slowFactorAt(p.x, p.y, 'ally', p) : 1);   // 走在鐵絲網上變慢（給 p：別層的坑洞、黏膠不算）
  const nx = p.x + dx / len * step, ny = p.y + dy / len * step;
  const pushing = typeof bigPearlPlayerPush === 'function' && bigPearlPlayerPush(p, nx, ny, dx / len, dy / len);   // 頂到大珍珠：往前推，不自動往旁邊滑開（js/pearl-elder.js）
  // edgeWallCrossed：一步走太遠（衝刺、畫面卡一下）時，不會直接跳過薄牆（js/pathfinding.js）
  const px0 = p.x, py0 = p.y;   // 走之前的位置（看有沒有被擋住，js/pool-platform.js 的「跳下去」）
  const xBlocked = !!dx && (playerBlocked(nx, p.y) || edgeWallCrossed(p.x, p.y, nx, p.y, PLAYER.r));
  if (dx && !xBlocked) p.x = nx;
  const ny2 = p.y + dy / len * step;   // 從左右走完之後的位置算
  const yBlocked = !!dy && (playerBlocked(p.x, ny2) || edgeWallCrossed(p.x, p.y, p.x, ny2, PLAYER.r));
  if (dy && !yBlocked) p.y = ny2;
  // 被擋住、另一個方向也沒在走（或也被擋住，例如斜著貼牆走）：往旁邊挪一點看過不過得去（牆角、牆面凸出的幾像素、一格寬的開口）
  // 先處理完兩個方向的移動再挪，挪過的位置才不會被另一個方向的移動蓋掉（以前貼牆往左右走，挪下去又被拉回原位，會卡住不動）
  if (!pushing) {
    if (xBlocked && (!dy || yBlocked)) slideIntoGap(p, 'x', nx - p.x, step);
    else if (yBlocked && (!dx || xBlocked)) slideIntoGap(p, 'y', ny2 - p.y, step);
  }
  if (typeof swimRingAfterMove === 'function') swimRingAfterMove(p, dx, dy);   // 撞到深水跳提示、划上岸收起救生圈（js/swim-ring.js）
  if (typeof poolFallAfterMove === 'function') poolFallAfterMove(p, dx, dy, dt, px0, py0);   // 太靠近水邊、硬往深水走：失足掉下去（js/pool-fall.js）
  if (typeof poolPlatformAfterMove === 'function') poolPlatformAfterMove(p, dx, dy, px0, py0);   // 抽乾的平台上往邊上走被擋住：出現「跳下去」（js/pool-platform.js）
  if (p.dashPart > 0) {   // 衝刺中：身後留殘影（js/render.js 的 drawDashTrail）
    const now = performance.now() / 1000, tr = p.dashTrail || (p.dashTrail = []);
    if (!tr.length || now - tr[tr.length - 1].t >= DASH.trailGap) tr.push({ x: p.x, y: p.y, t: now });
  }
}
// 走進一格寬的開口：正面被擋住，但往旁邊挪一點就過得去 → 自動往開口中間滑（不用對得很準）
const GAP_ASSIST = 18;   // 最多幫忙對齊幾像素（一格 40）
function slideIntoGap(p, axis, move, step) {
  for (let off = 2; off <= GAP_ASSIST; off += 2) for (const sign of [-1, 1]) {
    const sx = axis === 'y' ? sign * off : 0, sy = axis === 'x' ? sign * off : 0;
    if (playerBlocked(p.x + sx + (axis === 'x' ? move : 0), p.y + sy + (axis === 'y' ? move : 0))) continue;   // 挪過去之後往前還是過不去
    if (playerBlocked(p.x + sx, p.y + sy)) continue;                                                          // 旁邊本身就是牆
    const k = Math.min(step, off);
    if (axis === 'y') p.x += sign * k; else p.y += sign * k;
    return true;
  }
  return false;
}

// 安全區域的人物擺位；只保留在本次場景，不改動地圖資料。
let npcArrangeMode = false;
let npcDrag = null;
const npcArrangeToggle = document.getElementById('npcArrangeToggle');
function faceNpcFront(actor) {
  actor.dir = 'front'; actor.moving = false; actor.anim = 0;
}
function finishNpcDrag(cancel = false) {
  if (!npcDrag) return;
  const drag = npcDrag;
  npcDrag = null;
  if (cancel) {
    drag.actor.x = drag.x; drag.actor.y = drag.y;
    drag.actor.npcPosed = drag.wasPosed;
  } else drag.actor.npcPosed = true;
  faceNpcFront(drag.actor);
  if (cv.hasPointerCapture(drag.pointerId)) cv.releasePointerCapture(drag.pointerId);
  cv.classList.remove('npc-dragging');
}
function setNpcArrangeMode(enabled) {
  finishNpcDrag(true);
  npcArrangeMode = !!enabled;
  npcArrangeToggle.textContent = enabled ? '完成擺位' : '移動 NPC';
  npcArrangeToggle.setAttribute('aria-pressed', String(npcArrangeMode));
  npcArrangeToggle.classList.toggle('sel', npcArrangeMode);
  document.getElementById('npcArrangeHint').classList.toggle('hidden', !npcArrangeMode);
  cv.classList.toggle('npc-arranging', npcArrangeMode);
  if (enabled) {
    closeDialogue(); closeGroundMenu(); closeSentryMenu(); assigning = null;
    for (const actor of [...G.npcs, ...G.towers]) { npcStandUp(actor); actor.seatGoal = null; faceNpcFront(actor); }
  }
}
npcArrangeToggle.addEventListener('click', () => {
  if (MAP_SAFE && G?.running && !G.over) setNpcArrangeMode(!npcArrangeMode);
});
function npcPointerPosition(e) {
  const rect = cv.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * cv.width / rect.width / VIEW_SCALE + cam.x,
    y: (e.clientY - rect.top) * cv.height / rect.height / VIEW_SCALE + cam.y,
  };
}
// （右鍵沒開召喚選單時，在游標旁邊跳字說原因…：搬到 js/canvas-mouse.js，架構整理階段 5）
// ---- 輸入：點畫面（放置 / 哨兵選單）----
// 回傳 true＝左鍵點在空地（交給射擊）；其餘情況自行處理並回傳 false。
// 左鍵：確認（指派/放建築/拆除）；右鍵：開召喚選單。營地／哨兵／建築選單左右鍵都可開。
function handleMapClick(e, isLeft) {
  if (npcArrangeMode) { if (!isLeft) rcWhy('隊員擺位模式中'); return false; }
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (cv.width / rect.width) / VIEW_SCALE + cam.x;   // 去掉縮放、加上鏡頭＝世界座標
  const y = (e.clientY - rect.top) * (cv.height / rect.height) / VIEW_SCALE + cam.y;
  const [c, r] = cellAt(x, y);
  if (!G.running || dialogueState) { if (!isLeft) rcWhy(dialogueState ? '對話中' : '戰鬥沒有在進行', x, y); return false; }
  // 點在地圖外面（例如高個子怪物、異質核心的頭超出地圖上緣）：左鍵照樣朝游標開槍
  if (!inGrid(c, r)) { if (!isLeft) rcWhy('地圖外面', x, y); return isLeft && MAP_GUN && !assigning && !G.selType; }

  // ── 左鍵確認類動作 ──
  if (isLeft && assigning) {   // 指派巡邏點
    spawnGroundRipple(e.clientX, e.clientY); closeGroundMenu();
    const t = assigning;
    if (!isLit(x, y)) { sfx('error'); flash('太黑了', x, y, '#ffd24a'); return false; }
    if (isWall(c, r) || isEntrance(c, r) || G.grid[c + ',' + r]) { sfx('error'); flash('不能巡邏', x, y, '#ff8f8f'); return false; }
    const blocked = typeof sentryBlockReason === 'function' && sentryBlockReason(t, x, y, { dark: !!(t.summonDark || t.followDark), where: '巡邏點' });   // 走不到：說原因（js/sentry-blocked.js）
    if (blocked) { sfx('error'); assigning = null; sayBlocked(t, '巡邏點', blocked); return false; }
    t.mode = 'goto'; t.guardSummoned = false; t.guardBase = null; t.target = { x, y }; t.anchor = null; t.waitT = 0; t.navPath = null; t.navGoal = null; assigning = null;
    sfx('button'); flash(TYPES[t.type].name + '：前往巡邏點', t.x, t.y - 24, '#8fd3ff', 3); systemNotice(TYPES[t.type].name + '正前往巡邏點');
    return false;
  }
  if (isLeft && G.selType && G.selType.startsWith('build:')) {   // 放建築
    if (!MAP_FIELD) return false;
    closeGroundMenu(); closeSentryMenu(); spawnGroundRipple(e.clientX, e.clientY);
    const ob = buildableById(G.selType.slice(6)); if (ob) placeObstacle(ob, c, r); updateHUD();
    return false;
  }
  if (isLeft && G.selType === 'demolish') {   // 拆除
    const target = playerBuildingAt(c, r);
    if (target) { spawnGroundRipple(e.clientX, e.clientY); demolishPlayerBuilding(target); }
    else { sfx('error'); flash('沒有可拆的', x, y - 18, '#ff8f8f'); }
    return false;
  }

  // ── 哨兵／營地／自己蓋的建築：只有右鍵開選單（左鍵照常開槍）；哨兵站在營地裡時哨兵優先 ──
  const hitR = t => (t.berserk || (t.taint || 0) >= 70 ? 12 : 0) + (sentrySprites[t.type] ? 28 : 22);   // 暴走中的哨兵點擊範圍放大，比較好點到
  const dog = !isLeft && typeof dogAt === 'function' && dogAt(x, y);   // 右鍵點球球：選他要跟誰（js/rescue-dog.js）
  if (dog) { closeGroundMenu(); closeSentryMenu(); openDogFollowMenu(e.clientX + 12, e.clientY - 20); return false; }
  // 基地裡（應變中心等安全區）右鍵點隊員不開選單：巡邏指令只在戰鬥地圖、訓練室用得到；要聊天走過去按空白鍵
  const hit = !isLeft && !MAP_SAFE && G.towers.find(t => Math.hypot(t.x - x, t.y - (sentrySprites[t.type] ? 14 : 0) - y) <= hitR(t));
  if (hit) { closeGroundMenu(); openSentryMenu(hit); return false; }
  const campBase = !isLeft && !MAP_SAFE && campBaseAt(x, y);
  if (campBase) { closeSentryMenu(); openCampMenu(campBase, e.clientX, e.clientY); return false; }
  closeSentryMenu();
  if (!MAP_FIELD) { closeGroundMenu(); return false; }
  const clickedBuilding = playerBuildingAt(c, r);
  if (clickedBuilding) {
    if (isLeft) { closeGroundMenu(); return true; }   // 左鍵點到建築：不開拆除選單，當成開槍
    spawnGroundRipple(e.clientX, e.clientY); openBuildingMenu(clickedBuilding, c, r, e.clientX, e.clientY); return false;
  }
  // 點到牆、出入口、地圖上的物件：右鍵不開選單；左鍵照樣開槍
  // （高個子怪物、異質核心站在牆邊時，頭會畫在牆那一格上面，以前點頭會被當成點到牆而不開槍）
  if (buildAt(c, r) || isWall(c, r) || isEntrance(c, r)) {
    closeGroundMenu();
    if (!isLeft) rcWhy(buildAt(c, r) ? '有' + rcBlockerName(buildAt(c, r)) + '擋著' : isEntrance(c, r) ? '出入口' : rcWallReason(c, r), x, y);   // 右鍵：說是哪一種東西擋著
    return isLeft;
  }

  // ── 空地：右鍵開召喚選單；左鍵交給射擊 ──
  if (isLeft) return true;
  spawnGroundRipple(e.clientX, e.clientY); openGroundMenu(c, r, e.clientX, e.clientY);
  return false;
}

// ---- 滑鼠移動：記住目前指到哪一格（世界座標）----
cv.addEventListener('mousemove', e => {
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (cv.width / rect.width) / VIEW_SCALE + cam.x;
  const y = (e.clientY - rect.top) * (cv.height / rect.height) / VIEW_SCALE + cam.y;
  const [c, r] = cellAt(x, y);
  hoverCell = inGrid(c, r) ? [c, r] : null;
});
cv.addEventListener('mousedown', () => cv.classList.add('cursor-pressed'));
window.addEventListener('mouseup', () => cv.classList.remove('cursor-pressed'));
cv.addEventListener('mouseleave', () => { hoverCell = null; cv.classList.remove('cursor-pressed'); });

// ---- 哨兵挑目標（射程 R 內）----
// 優先順序：正在打營地或部隊長的怪物 → 最近的怪物 → 最近的異質核心（被召喚護衛時不打核心）
// 打異質核心可以多搆遠一點：核心本身很大，腳下又有腐蝕池（隊員會站在池子外面），近戰才打得到
const CORE_HIT_PAD = 36;
// 隊員打一個目標時量距離、看不看得到用哪一點：一般就是目標站的位置；核心柱又高又寬，改用柱子身上離隊員最近的那一點（js/final-pillar.js）
const foeSpot = (e, a) => (e && e.finalPillar && typeof finalPillarNear === 'function') ? finalPillarNear(a) : e;
function pickSentryTarget(t, R) {
  const p = G.player;
  const marked = typeof paintTarget === 'function' && paintTarget();   // 被漆彈標記的怪物：射程內看得到就先打牠（js/special-guns.js）
  if (marked && sameFloor(marked, t) && Math.hypot(marked.x - t.x, marked.y - t.y) <= R && hasLineOfSight(t.x, t.y, marked.x, marked.y)) return marked;
  let best = null, bestScore = Infinity;
  for (const e of G.enemies) {
    if (e.dead || !sameFloor(e, t)) continue;   // 不同樓層的打不到（js/pathfinding.js）
    if (e.finalPillar && !(typeof finalPillarSquadOn === 'function' && finalPillarSquadOn())) continue;   // 最終關卡的核心柱：溫特還沒開始打之前隊員不主動打；溫特打了之後大家一起打（js/final-pillar.js）
    if (typeof eliteHoldFire === 'function' && eliteHoldFire(e)) continue;   // 還在站崗的鳥頭大隊長與手下：等溫特先開槍（js/elite-bird-head.js）
    if (e.fkPeek && TYPES[t.type]?.ability !== '雷電') continue;   // 魚頭王開戰前冒頭偷看：隊員不打（只有安柏的雷電會電牠，js/fish-king.js）
    const spot = foeSpot(e, t), distance = Math.hypot(spot.x - t.x, spot.y - t.y);   // 核心柱：量到柱子身上最近的那一點
    if (distance > R) continue;
    if (!hasLineOfSight(t.x, t.y, spot.x, spot.y)) continue;   // 隔著牆看不到就不能打
    const urgent = (e.attackingObstacle && e.attackingObstacle.isBase) || (p && p.underAttackT > 0 && p.lastAttacker === e);
    const score = (urgent ? distance - 100000 : distance) + (typeof ratKingTargetBias === 'function' ? ratKingTargetBias(e) : 0);   // 花蓮老鼠王：先清小怪、先救被抓的人（js/rat-king.js）
    if (score < bestScore) { best = e; bestScore = score; }
  }
  if (best || t.guardSummoned) return best;
  if (TYPES[t.type]?.ability === '火焰' && typeof loofahFireTargets === 'function')   // 希奧妮：沒有怪物可打時，燒絲瓜女王的農田藤蔓、吊著核心的藤（js/loofah-queen.js）
    for (const f of loofahFireTargets()) {
      const distance = Math.hypot(f.x - t.x, f.y - t.y);
      if (distance <= R && distance < bestScore && hasLineOfSight(t.x, t.y, f.x, f.y)) { best = f; bestScore = distance; }
    }
  for (const core of G.cores) {
    if (core.dead || !core.awake || core.hidden || core.carried || (typeof poolCoreSubmerged === 'function' && poolCoreSubmerged(core))) continue;   // 泡在深水裡的也打不到（js/pool-tide.js）；沉睡的核心不打（只有溫特開槍或阿瓦倫靠近才會叫醒）；躲在順順宮帽裡、抱在珍珠大童身上的也打不到（js/elite-cap-king.js、js/pearl-elder.js）
    const distance = Math.hypot(core.x - t.x, core.y - t.y);
    if (distance <= R + CORE_HIT_PAD && distance < bestScore && hasLineOfSight(t.x, t.y, core.x, core.y)) { best = core; bestScore = distance; }
  }
  return best;
}

// （疏導冷卻與大招數值（特效本身在 js/attack-fx.js）…：搬到 js/player-attack.js，架構整理階段 5）
// ---- 主迴圈（幀率校正）----
let last = 0;
// （腳步聲（走路時循環播放；安全場景=footsteps02、戰鬥場景=footst…：搬到 js/footsteps.js，架構整理階段 5）
// ---- 暫停（P 鍵）：戰場與玩家停住，畫面照常繪製，仍可點哨兵下指令 ----
let paused = false;
function setPaused(on) {
  paused = !!on;
  const badge = document.getElementById('pauseBadge');
  if (badge) badge.classList.toggle('hidden', !paused);
}
window.addEventListener('keydown', e => {
  if (e.repeat || e.key.toLowerCase() !== 'p' || dialogueState || elevatorMenuOpen || supplyShopOpen || backpackOpen || settingsOpen || campPlanOpen || campArmorOpen || mapTransitioning) return;
  if (!G || !G.running || G.over || MAP_SAFE) return;   // 只有戰鬥中可以暫停
  sfx('switch'); setPaused(!paused);
});
// 目標在畫面上「身體」的範圍（世界座標）：怪物依圖片大小與浮空高度，異質核心依浮起高度（js/anomalous-core.js）
// 溫特的子彈打中異質核心：叫醒它並扣血，不吸仇恨、不擊退（一般子彈、分裂彈、雷電彈都用這一個，js/special-guns.js）
// critMul：爆擊倍率（沒爆擊＝0／undefined）；color：沒爆擊時跳的數字顏色
function playerShootCore(p, core, shotDmg, critMul, color = '#d69bff') {
  if (typeof finalStageCoreLocked === 'function' && finalStageCoreLocked(core)) { finalStageShieldHit(core); return; }   // 最終關卡還沒輪到的暗核心：閃一下防護罩，不扣血（js/final-stage.js）
  wakeCore(core); core.lastHp = core.hp;
  core.lastHitBy = p; core.lastHitAt = performance.now() / 1000;   // 誰打的：魚頭王會記仇（js/fish-king.js 的 fkGrudgeStep）
  if (typeof milkfishKingCoreShot === 'function') milkfishKingCoreShot(core);   // 虱目魚王還躲在水池裡：開始登場表演（js/milkfish-king.js）
  core.hp -= shotDmg; markHit(critMul);
  if (typeof addStat === 'function') addStat('pistolDamage', shotDmg);   // 成就：手槍累計傷害
  if (critMul) flashCrit('-' + shotDmg, core.x, core.y - 60, true); else flashDmg('-' + shotDmg, core.x, core.y - 56, color);
}
function targetBodyBox(t) {
  if (t && t.finalPillar && typeof finalPillarBox === 'function') return finalPillarBox(t);   // 大廳的核心柱（js/final-pillar.js）
  if (t && t.finalBoss && typeof finalBossBox === 'function') return finalBossBox(t);   // 最終 BOSS：飄在空中的身體（js/final-fight.js）
  if (G.cores && G.cores.includes(t)) {
    const lift = typeof coreLift === 'function' ? coreLift(t) : 0;
    const x0 = t.x - CORE.w / 2, y1 = t.y + 20 - lift, y0 = y1 - CORE.h;
    return { x0, y0, x1: x0 + CORE.w, y1, cx: t.x, cy: y0 + CORE.h * .5 };
  }
  const w = (t.drawWidth || 42), h = (t.drawHeight || 33), lift = t.slimeLift || 0;
  // 魚頭王正在從水裡浮上來／沉下去：身體畫得比較低（js/fish-king.js 的 fishKingWade），頭頂跟著往下算
  const sink = t.fishKing && t.fkRise != null && typeof FISH_KING !== 'undefined' ? (1 - t.fkRise) * h * (1 - FISH_KING.surfaceDepth) : 0;
  const y1 = t.y + 13 - lift, y0 = y1 - h + Math.min(sink, h * .8);
  return { x0: t.x - w / 2, y0, x1: t.x + w / 2, y1, cx: t.x, cy: (y0 + y1) / 2 };
}
// 某一幀出錯時：記一次錯誤（同樣的錯只記一次）、把畫布狀態重設，下一幀照常繼續，
// 不會因為一個錯誤就整個卡住，或畫布位移沒還原讓畫面一直壞掉。
const frameErrorsSeen = new Set();
function reportFrameError(err, where = '遊戲畫面') {
  const msg = String(err && (err.stack || err.message) || err);
  if (!frameErrorsSeen.has(msg)) { frameErrorsSeen.add(msg); console.error('[' + where + '] 這一幀出錯，已自動恢復：', err); }
}
function recoverFrame(err) {
  reportFrameError(err);
  if (typeof ctx.reset === 'function') ctx.reset();
  else { const w = cv.width; cv.width = w; }   // 舊瀏覽器：重設畫布大小也會清掉所有狀態
}
let loopTpadDrawn = false;   // T-Pad 打開後已經畫過一次後面的遊戲畫面
function loop(ts) {
  try {
    if (typeof AssetGate !== 'undefined' && AssetGate.blocking()) last = ts;   // 圖片還沒下載完：先暫停（載入畫面在 js/asset-gate.js）
    else frame(ts);
  } catch (err) { recoverFrame(err); }
  requestAnimationFrame(loop);
}
// ---- 營地的警戒線（素材「warning-line」）圍起來的範圍：站在裡面算在基地內 ----
let warningLineRects = null, warningLineRectsFor = null;   // 換地圖才重算
function warningLineAreas() {
  if (warningLineRectsFor === MAP && warningLineRects) return warningLineRects;
  warningLineRectsFor = MAP;
  warningLineRects = ((MAP && MAP.stamps) || []).map(s => {
    const t = mapTileById(s.id);
    if (!t || !(t.name === 'warning-line' || String(t.file || '').endsWith('/warning-line.png'))) return null;
    const x = OX + s.c * CELL + (s.ox || 0), y = OY + s.r * CELL + (s.oy || 0);
    return { x, y, w: mapStampW(s, t) * CELL, h: mapStampH(s, t) * CELL };
  }).filter(Boolean);
  return warningLineRects;
}
const insideWarningLine = (x, y) => warningLineAreas().some(a => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (StoryScene.active()) { StoryScene.tick(dt); return; }
  const frozen = hitstop > 0; if (frozen) hitstop = Math.max(0, hitstop - dt);   // 命中頓格：短暫凍結戰場
  const sdt = dt * battleTimeScale(dt);   // 哨兵暴走瞬間的慢動作（js/berserk-fx.js）
  const introOpen = (typeof itemIntroOpen !== 'undefined' && itemIntroOpen) || (typeof tutorialAskOpen !== 'undefined' && tutorialAskOpen)
    || (typeof tutorialPaused === 'function' && tutorialPaused());   // 第一次拿到新東西的說明視窗（js/item-intro.js）、新手區問要不要看教學（js/tutorial.js）
  const menuOpen = paused || introOpen || G.over || dialogueState || elevatorMenuOpen || supplyShopOpen || backpackOpen || settingsOpen || campPlanOpen || campArmorOpen || campSupplyOpen || mapTransitioning
    || (typeof targetPracticeOpen !== 'undefined' && targetPracticeOpen)   // 射擊練習（js/target-practice.js）
    || (typeof wardrobeOpen !== 'undefined' && wardrobeOpen)   // 衣櫃的服裝介面（js/costumes.js）
    || (typeof gachaOpen !== 'undefined' && gachaOpen)   // 扭蛋機（js/gacha.js）
    || (typeof clawOpen !== 'undefined' && clawOpen)   // 夾娃娃機（js/claw-machine.js）
    || (typeof bestiaryOpen !== 'undefined' && bestiaryOpen)   // 怪物圖鑑（js/bestiary.js）
    || (typeof pcDesktopOpen !== 'undefined' && pcDesktopOpen)   // 2F應變中心的電腦桌面（js/pc-desktop.js）
    || (typeof workshopOpen !== 'undefined' && workshopOpen)   // 諾亞的開發工坊（js/equipment.js）
    || (typeof tpadOpen !== 'undefined' && tpadOpen);   // T-Pad（js/tpad.js）
  if (menuOpen && G.cameraShakeT) G.cameraShakeT = 0;   // 暫停中（教學、對話、選單…）：被打到的鏡頭震動倒數在 update 裡跑、不會減少，不歸零畫面會一直抖
  if (typeof updateGrab === 'function') updateGrab(dt, menuOpen || frozen || mapTransitioning);   // 右鍵抓隊友／NPC（js/grab.js）
  if (!menuOpen && !frozen && typeof updateBallBark === 'function') updateBallBark(dt);   // 球球偶爾叫一下（js/ball-poses.js）
  // 剛出現、還沒決定在幾樓的人（剛進地圖的溫特、隊員、NPC）：先照站的格子決定樓層，才開始走路、檢查有沒有卡在牆裡。
  // 不然第一幀會照 1 樓的規則判斷：站在只有 2 樓的地板上＝卡在牆裡，被推到最近的 1 樓空格（樓梯旁的洞、柱子裡、黑色的地方），
  // 之後一直找不到路回 2 樓，每次找路都把整張地圖搜一遍，遊戲就會一頓一頓的（B56 出過）
  if (hasFloors) for (const a of [G.player, ...(G.towers || []), ...(G.npcs || [])]) if (a && a.floor == null) updateActorFloor(a);
  const cinema = typeof bossCinemaActive === 'function' && bossCinemaActive();   // BOSS 出場演出中：時間停住、溫特不能動（js/boss-cinema.js）
  if (!menuOpen && !frozen && !cinema) { setFloorCtx(G.player); updatePlayer(sdt * (typeof timeScaleAt === 'function' ? timeScaleAt(G.player.x, G.player.y, false, true) : 1)); updateActorFloor(G.player); clearFloorCtx(); autoStairTravel(); holdPickupTick(dt); }   // 對話、商店或轉場時暫停玩家與戰場；走到樓梯盡頭自動上下樓；按住空白鍵連續拾取
  updateFootsteps(!!menuOpen && !mapTransitioning);   // 走路腳步聲：打開選單時停掉（命中頓格很短，不停）；走樓梯、進門換地圖的過場中照樣響，跟樓梯音效一起聽起來才像在走樓梯
  updateCamera();
  if (typeof tutorialFrame === 'function') tutorialFrame(dt);   // 新手教學的動畫提示：畫面變暗、目標發光（暫停中也要跟著畫，js/tutorial.js）
  // 衣櫃／推薦穿搭開著也要停（以前只停住溫特，被換衣服的人會自己走掉）
  if (!paused && !introOpen && G.running && !G.over && !dialogueState && !elevatorMenuOpen && !supplyShopOpen && !backpackOpen && !(typeof tpadOpen !== 'undefined' && tpadOpen) && !(typeof clawOpen !== 'undefined' && clawOpen) && !(typeof gachaOpen !== 'undefined' && gachaOpen) && !(typeof wardrobeOpen !== 'undefined' && wardrobeOpen) && !(typeof workshopOpen !== 'undefined' && workshopOpen) && !settingsOpen && !campPlanOpen && !campArmorOpen && !campSupplyOpen && !mapTransitioning && !frozen) {
    // 遊戲邏輯出錯只記錄、不影響畫面：畫面照常畫，不會整片黑掉（畫面本身出錯才由 recoverFrame 重設畫布）
    if (cinema) { try { bossCinemaTick(sdt); } catch (err) { reportFrameError(err, 'BOSS 出場演出'); } }   // BOSS 出場演出：只有出場動畫和特效在動，戰場其他東西、作戰計時都停住（js/boss-cinema.js）
    else {
    try { update(sdt); } catch (err) { reportFrameError(err, '遊戲邏輯'); }
    if (typeof battleTick === 'function') battleTick(sdt);   // 結算畫面的作戰時間（js/battle-result.js）
    }
  }
  if (shakeAmt > 0) shakeAmt = Math.max(0, shakeAmt - dt * 40);   // 畫面震動線性衰減
  // T-Pad 開著：遊戲本來就暫停，後面的畫面不用一直重畫（不然 T-Pad 背後的模糊每一格都要重算，開關動畫會卡）
  const tpadStill = typeof tpadOpen !== 'undefined' && tpadOpen && loopTpadDrawn;
  loopTpadDrawn = typeof tpadOpen !== 'undefined' && tpadOpen;
  if (!tpadStill) draw();
  // 溫特手上拿著槍（戰鬥區、任何槍種、沒開選單）而且走出營地警戒線外：滑鼠游標換成準心，方便瞄準怪物
  // 在警戒線裡面（基地內）、或正在放置建築／道具、拆除、放塗鴉時，就算拿著槍也是一般游標。樣式在 css/style.css 的 cursor-crosshair。
  const placingThing = !!(G.selType && (G.selType.startsWith('build:') || G.selType === 'demolish'))
    || (typeof graffitiPlace !== 'undefined' && !!graffitiPlace);
  const armed = MAP_GUN && G.running && !menuOpen && !!G.player && G.player.hp > 0 && playerWeapon(G.player).id !== 'none'
    && !insideWarningLine(G.player.x, G.player.y) && !placingThing;
  if (armed !== cv.classList.contains('cursor-crosshair')) cv.classList.toggle('cursor-crosshair', armed);
  if (typeof sanityAfterDraw === 'function') sanityAfterDraw();   // SP 低於 20：殘影（js/sanity.js）
  if (!MAP_SAFE && typeof updateFieldCdRings === 'function') updateFieldCdRings();   // 隊員頭像大招冷卻環
}
function update(dt) {
  G.navClock = (G.navClock || 0) + dt;   // 遊戲時間（秒）：隊員找路「找不到等一下再找」用（js/sentry.js 的 sentryNavClock）
  floorAudit(dt);   // 樓層體檢：測試模式下，場上有東西沒記樓層就在主控台提醒（js/pathfinding.js）
  if (typeof updateBurrowingMouseFx === 'function') updateBurrowingMouseFx(dt);
  if (typeof updateMothBossAway === 'function') updateMothBossAway(dt);   // 人面蝶后飛到畫面外時不在怪物清單裡：倒數、飛回來（js/moth-boss.js）
  if (typeof updateRatKing === 'function') updateRatKing(dt);   // 花蓮老鼠王：冒出來、手、搬核心、列車撞飛（js/rat-king.js）
  if(typeof updateMrtGateAnimations==='function')updateMrtGateAnimations(dt);
  updateCores(dt);
  if (typeof updateMapMiasma === 'function') updateMapMiasma(dt);   // 地圖設定「整張地圖飄黑霧」（js/map-miasma.js）
  if (typeof updateFinalStage === 'function') updateFinalStage(dt);   // 最終關卡：準備時間、倒數、核心倒帶長回來（js/final-stage.js）
  if (typeof updateFinalFight === 'function') updateFinalFight(dt);   // 最終 BOSS 戰：出招、地板裂開、打倒（js/final-fight.js）
  if (typeof updateTutorial === 'function') updateTutorial(dt);   // 新手區教學提示（js/tutorial.js）
  if (typeof updateCoreFrenzy === 'function') updateCoreFrenzy(dt);   // 核心醒著：異質體狂暴化（js/core-frenzy.js）
  if (typeof updatePoolTide === 'function') updatePoolTide(dt);   // 池核的抽水、漲潮、溺水（js/pool-tide.js）
  if (typeof updateWetFloor === 'function') updateWetFloor(dt);   // 池核泳池旁的濕地板：走路有機會滑倒（js/wet-floor.js）
  if (G.player) {
    G.player.hitT = Math.max(0, (G.player.hitT || 0) - dt);
    G.player.underAttackT = Math.max(0, (G.player.underAttackT || 0) - dt);
    setFloorCtx(G.player); updatePlayerAttack(dt * (typeof timeScaleAt === 'function' ? timeScaleAt(G.player.x, G.player.y, false, true) : 1)); clearFloorCtx();   // 玩家自動開槍射擊附近可見的怪物（低傷害、吸引仇恨）；照明彈、特殊彈照溫特在幾樓判斷牆（js/pathfinding.js）
  }
  G.damageVignetteT = Math.max(0, (G.damageVignetteT || 0) - dt);
  G.cameraShakeT = Math.max(0, (G.cameraShakeT || 0) - dt);
  if (typeof SANITY === 'undefined' || SANITY.autoRegen) G.guide = Math.min(G.guideMax, G.guide + G.guideRegen * dt);   // SP 不會自己恢復，要喝杏仁水（js/sanity.js）
  // 怪物移動
  for (const e of G.enemies) { setFloorCtx(e); stepEnemy(e, dt * (typeof timeScaleAt === 'function' ? timeScaleAt(e.x, e.y, true) : 1)); updateActorFloor(e); } clearFloorCtx();   // 每隻怪物照自己在幾樓的規則走（js/pathfinding.js）
  if (typeof mateHurtTick === 'function') mateHurtTick(dt);   // 隊友被打、快沒血、倒下時頭上冒泡泡（js/mate-hurt-talk.js）
  // 雷德：偵測最近怪物，3 格內進入「舉盾衝撞」模式（供移動衝刺、撞擊、繪製共用）
  for (const t of G.towers) {
    if (t.type !== 'red') continue;
    let nd = Infinity, near = null;
    if (!MAP_SAFE && !t.berserk && t.hp > 0 && !t.eatenBy && !(t.sleepT > 0)) for (const e of G.enemies) { if (e.dead || e.finalPillar || !sameFloor(e, t) || (typeof eliteHoldFire === 'function' && eliteHoldFire(e))) continue; const d = Math.hypot(e.x - t.x, e.y - t.y); if (d < nd) { nd = d; near = e; } }   // 被虱目魚小子吃掉、睡著時不舉盾（不然會一直撞吃掉他的虱目魚小子）
    t.shieldMode = nd <= 3 * CELL;
    t.ramTarget = t.shieldMode ? near : null;
    t.nearestEnemyDist = nd;
    if (t.ramCd > 0) t.ramCd -= dt;
  }
  // 哨兵走動（巡邏）
  if (typeof baseFollowTick === 'function') baseFollowTick(dt);   // 每幀看溫特換了地圖沒（出勤時雷德不在隊上也要知道：回基地就回平常的位置）；跟過來的雷德晚一點從樓梯走出來（js/base-follow.js）
  for (const t of G.towers) {
    const ox = t.x, oy = t.y;
    setFloorCtx(t);   // 隊員在幾樓就照幾樓的規則走（js/pathfinding.js）
    if (t.grabbed || t.grabFall) { faceNpcFront(t); continue; }   // 被抓著／正在掉下來（js/grab.js）
    if (t.vineCap || t.vineDazeT > 0) { t.moving = false; continue; }   // 被藤蔓吊走、摔下來頭暈（js/vines.js）
    if (MAP_SAFE && (npcArrangeMode || t.npcPosed)) faceNpcFront(t);
    else if (t.frozenT > 0) { t.frozenT -= dt; t.moving = false; t.navPath = null; if (t.hp > 0) t.dir = 'front'; }   // 溫特正在疏導／急救這位隊員：站著不動（js/channel-actions.js）
    else if (t.sleepT > 0 && t.hp > 0) { t.sleepT -= dt; t.moving = false; t.navPath = null; if (t.sleepT <= 0 && !t.mothSleep) sentryStatus(t, '醒來了', '#9ff0c0'); }   // 被麻醉槍打睡（js/special-guns.js）
    else if (t.dazeT > 0 && t.hp > 0) { t.dazeT -= dt; t.moving = false; t.navPath = null; }   // 被閃光彈閃到、被雷電彈電到：暈一下（js/special-guns.js）
    else if (t.mothWakeT > 0 && t.hp > 0) { t.moving = false; t.navPath = null; }   // 吸了睡眠鱗粉剛醒：正在爬起來（js/human-face-butterfly.js）
    else if (t.slipDizzyT > 0 && t.hp > 0) { t.moving = false; t.navPath = null; }   // 踩香蕉皮滑去撞到東西：頭暈（js/golden-banana-king.js 倒數）
    else if (t.soothingT > 0 && t.hp > 0 && !t.berserk) t.dir = 'front';   // 疏導中：站定、面向鏡頭（原本的指令保留，施法完繼續）
    else if (!MAP_SAFE && typeof campBedStep === 'function' && campBedStep(t, dt)) {}   // 殘血：走回營地、躺行軍床休息（js/camp-beds.js）
    else if ((!t.meleeSwing && !t.gunSwing) || t.hp <= 0 || t.berserk) { sentryFireWalker = t; updateSentry(t, dt * (typeof timeScaleAt === 'function' ? timeScaleAt(t.x, t.y, false, true) : 1)); sentryFireWalker = null; }   // 時間泥沼：走路變慢
    avoidAcidPools(t, dt);   // 走出腐蝕池、酸液（阿瓦倫只躲酸液，自己的腐蝕免疫）
    avoidOilFires(t, dt, Math.hypot(t.x - ox, t.y - oy) > .3);    // 被火海推開（js/oil-barrels.js 的火）；這幀有沒有在走
    animateSentry(t, t.x - ox, t.y - oy, dt * (typeof timeScaleAt === 'function' ? timeScaleAt(t.x, t.y, false, true) : 1));
  }
  clearFloorCtx();
  // 雷德衝撞：舉盾模式下撞到怪物 → 擊退＋少量傷害（有冷卻，避免連續觸發）
  for (const t of G.towers) {
    if (t.type !== 'red' || !t.shieldMode || t.ramCd > 0 || t.hp <= 0 || t.berserk || t.eatenBy || t.sleepT > 0) continue;
    const foe = t.ramTarget;
    if (foe && !foe.dead && sameFloor(foe, t) && Math.hypot(foe.x - t.x, foe.y - t.y) <= CELL * 1.1) {   // 不同樓層的撞不到
      const spec = TYPES.red, ramDmg = Math.max(1, Math.round(spec.dmg * 0.4));
      foe.hp -= ramDmg;
      aggroOnSentry(foe, t);
      const dx = foe.x - t.x, dy = foe.y - t.y;
      if (!foe.unpushable) displaceEnemy(foe, dx, dy, CELL * 1.2);   // unpushable：菁英鳥頭人推不動
      foe.hitT = Math.max(foe.hitT || 0, .16); foe.hitColor = '#dbe7ff';
      sfxMonsterHit(foe, 0.48, 'red-ram');
      flashDmg('-' + ramDmg, foe.x, foe.y - 26, '#dbe7ff');
      G.effects.push({ ring: true, x: foe.x, y: foe.y, r: 5, r2: 24, life: .2, life0: .2, color: '#dbe7ff' });
      t.ramCd = 1.4;
    }
  }
  for (const npc of G.npcs) {
    const ox = npc.x, oy = npc.y;
    setFloorCtx(npc);
    if (npc.grabbed || npc.grabFall) { faceNpcFront(npc); continue; }   // 被抓著／正在掉下來（js/grab.js）
    if (MAP_SAFE && (npcArrangeMode || npc.npcPosed)) faceNpcFront(npc);
    else updateWanderer(npc, dt);
    animateSentry(npc, npc.x - ox, npc.y - oy, dt);
  }
  clearFloorCtx();
  if (hasFloors) { for (const t of G.towers) updateActorFloor(t); for (const n of G.npcs) updateActorFloor(n); }   // 走出樓層出入口就換樓層（js/pathfinding.js）
  // 哨兵攻擊
  for (const t of G.towers) {
    const tdt = dt * (typeof timeScaleAt === 'function' ? timeScaleAt(t.x, t.y, false, true) : 1);   // 時間泥沼（js/final-fight.js）：站在裡面的隊員攻擊變慢
    const spec = TYPES[t.type];
    if (typeof tickSkillBuffs === 'function') tickSkillBuffs(t, tdt);   // 嚮導技能給的增益倒數（js/guide-skills.js）
    if (t.gsCast && (t.hp <= 0 || t.grabbed || t.grabFall || t.vineCap || t.vineDazeT > 0 || t.eatenBy || t.sleepT > 0 || t.dazeT > 0 || t.frozenT > 0)) cancelGuideCast(t);   // 嚮導詠唱中被打斷：技能取消
    if (t.hp <= 0 || t.grabbed || t.grabFall || t.vineCap || t.vineDazeT > 0) { t.meleeSwing = null; t.gunSwing = null; continue; }   // 坐泳圈也能攻擊（攻速、命中率變差，js/water-monsters.js）   // 倒下、被抓著（js/grab.js）、被藤蔓吊走（js/vines.js）：不攻擊
    if (t.gunT > 0) t.gunT -= tdt;   // 持槍攻擊圖計時
    if (GUIDE_GUN_TYPES.has(t.type) && t.gunReloadT > 0) {
      t.gunReloadT = Math.max(0, t.gunReloadT - tdt);
      if (t.gunReloadT === 0) t.gunAmmo = GUIDE_GUN.mag;
    }
    if (t.hitT > 0) t.hitT -= tdt;   // 受擊閃紅計時
    if (t.eatenBy || t.rkHeld) { t.meleeSwing = null; t.gunSwing = null; continue; }   // rkHeld：被老鼠王的手抓住（js/rat-king.js）   // 被虱目魚小子吃掉：不攻擊（js/milkfish-kid.js）
    if (t.sleepT > 0 || t.mothWakeT > 0 || t.dazeT > 0 || t.slipDizzyT > 0) { t.meleeSwing = null; t.gunSwing = null; continue; }   // 睡著、剛醒爬起來、暈眩：不攻擊
    if (t.frozenT > 0) { t.meleeSwing = null; t.gunSwing = null; continue; }   // 正在被疏導／急救：不攻擊（暴走中也一樣）
    if (typeof campBedResting === 'function' && campBedResting(t)) { t.meleeSwing = null; t.gunSwing = null; continue; }   // 躺在行軍床上休息：不攻擊、不疏導（js/camp-beds.js）
    if (spec.guide) updateGuideSP(t, tdt);
    if (spec.guide && typeof updateGuideSkills === 'function') updateGuideSkills(t, tdt);   // 嚮導技能樹學會的技能：自動發動（js/guide-skills.js）
    if (t.soothingT > 0) {   // 疏導施法計時；期間嚮導和被疏導的隊員身邊飄出嚮導顏色的小光點（js/attack-fx.js）
      t.soothingT = Math.max(0, t.soothingT - tdt);
      if (typeof spawnSootheMotes === 'function' && SOOTHE_MOTE_COLORS[t.type]) spawnSootheMotes([t, ...(t.sootheTargets || []).filter(o => o.hp > 0)], SOOTHE_MOTE_COLORS[t.type], tdt, t);
    }
    if (t.ultCd > 0) t.ultCd -= tdt;   // 大招冷卻
    const inHospital = typeof hospitalResting === 'function' && hospitalResting(t);   // 住院中：HP 只照 js/vitals.js 的住院速度回，不能自己補血、也不幫別人治療
    if (spec.hpRegen && !inHospital) t.hp = Math.min(t.maxhp, t.hp + spec.hpRegen * tdt);
    if (!inHospital && sentryAtBase(t)) t.hp = Math.min(t.maxhp, t.hp + (10 / 60) * tdt);   // 在營地緩慢回 HP（1分鐘+10），污染不恢復
    if (spec.taintRegen && !t.berserk) t.taint = Math.max(0, t.taint - spec.taintRegen * tdt);
    if (!t.berserk && !TYPES[t.type].guide && !spec.noRetreat && t.taint > 85) {   // 瀕臨暴走：自動退守營地（觸發一次）；noRetreat 的角色（路德）會留在前線
      if (!t.resting) { t.resting = true; sendSentryRest(t); }
    } else if (t.taint <= 80) t.resting = false;
    // 應變中心（安全區）裡嚮導不幫人補血、疏導：負荷高的哨兵要叫去 2F疏導室，由溫特（C）或亞許疏導（js/vitals.js）；受傷的去醫院休養
    if (spec.aura && !t.berserk && !t.gsCast && !inHospital && !MAP_SAFE && !(typeof mrtSeparated === 'function' && mrtSeparated(t))) {   // 坐在溫特沒坐的捷運上被載走：不疏導。嚮導隨身疏導（嚮導技能詠唱中不做）：改成「冷卻一到就一次清一批」，不再每幀連續疏導
      t.auraCd = Math.max(0, (t.auraCd || 0) - tdt);
      if (t.auraCd <= 0) {
        const AURA_CD = SOOTHE_AURA_CD, sc = SOOTHE_COLORS[t.type] || SOOTHE_COLORS.eldrin;
        const soothed = [];
        let usedSP = false, usedMedkit = false;   // 同一次範圍疏導只扣一次 SP；治療消耗一個急救包
        for (const o of G.towers) {
          if (o.hp <= 0 || (o !== t && TYPES[o.type].guide) || Math.hypot(o.x - t.x, o.y - t.y) > spec.aura.r * CELL || (typeof mrtSeparated === 'function' && mrtSeparated(o))) continue;   // 被捷運載走的人補不到
          // 疏導消耗 SP；補血消耗急救包，兩項資源各自檢查。
          const needSoothe = !TYPES[o.type].guide && (o.berserk || (o.taint || 0) >= (typeof CAMP_SUPPLY !== 'undefined' ? CAMP_SUPPLY.minTaint : 1));
          const needHeal = (spec.aura.heal || 0) > 0 && o.maxhp - o.hp >= (typeof CAMP_SUPPLY !== 'undefined' ? CAMP_SUPPLY.minHeal : 1) && !(typeof hospitalResting === 'function' && hospitalResting(o));   // 住院的人不靠嚮導補血
          const doSoothe = needSoothe && (typeof guideCanSoothe !== 'function' || guideCanSoothe(t));
          const doHeal = needHeal && (typeof guideCanHeal !== 'function' || guideCanHeal(t));
          if (!doSoothe && !doHeal) continue;   // 不需要、或身上沒東西可用就跳過
          if (doSoothe) usedSP = true; if (doHeal) usedMedkit = true;
          const taintBefore = o.taint || 0;
          if (doSoothe) o.taint = Math.max(0, taintBefore - spec.aura.rate * (1 + sortieBuff(t, 'calm')) * AURA_CD * (typeof CAMP_SUPPLY !== 'undefined' ? CAMP_SUPPLY.sootheMul : 1) * (typeof equipSootheMul === 'function' ? equipSootheMul(t.type, o.type) : 1));   // 共感手環：嚮導、哨兵戴著都降更多   // 嚮導吃了鎮定類補給：疏導量增加          // 一次清一批（平均速率不變）
          if (doHeal) o.hp = Math.min(o.maxhp, o.hp + (FIRST_AID.guideHeal || FIRST_AID.heal));   // 用一個急救包：嚮導補的量在 data/equipment.js 的 FIRST_AID.guideHeal
          if (o.berserk && o.taint < 60) o.berserk = false;
          spawnSootheEffect(o.x, o.y - 8, sc, o);
          const cleared = Math.round(taintBefore - o.taint);
          if (cleared > 0) flashDmg('負荷 -' + cleared, o.x, o.y - 44, `rgb(${sc[0]},${sc[1]},${sc[2]})`);
          soothed.push(o);
        }
        if (soothed.length) {
          if (usedSP) spendGuideSP(t);
          if (usedMedkit && typeof guideUse === 'function') guideUse(t, 'firstaid');
          t.auraCd = AURA_CD;
          spawnSootheCast(t, sc, spec.aura.r * CELL);   // 疏導表演：法陣、光波
          t.soothingT = SOOTHE_CHANNEL; t.gunSwing = null; t.gunT = 0; t.dir = 'front'; t.moving = false;   // 停下來閉眼疏導
          t.sootheTargets = soothed.filter(o => o !== t);   // 施法者的光點已另外加入，避免自我治療時重複
          if (typeof sfxAt === 'function') sfxAt('soothe', t.x, t.y, 0.42, t.type);
        }
      }
    }
    if (t.soothingT > 0) continue;   // 疏導中專心施法，不開槍
    if (spec.noAttack) { t.meleeSwing = null; t.gunSwing = null; continue; }   // 不攻擊的嚮導（塔納）：只疏導
    t.cd -= tdt;
    let swingTarget = null;
    if (t.berserk) { t.meleeSwing = null; t.gunSwing = null; updateChaosSentry(t, spec, tdt); continue; }   // 暴走：無差別攻擊
    if (t.mothConfuseT > 0 && typeof mothConfusedSentry === 'function') { t.meleeSwing = null; t.gunSwing = null; mothConfusedSentry(t, spec, tdt); continue; }   // 人面蝶的混亂鱗粉：改打隊友和溫特（js/human-face-butterfly.js）
    if (t.meleeSwing) {
      const swing = t.meleeSwing;
      swing.age += tdt;
      if (swing.ult && swing.stabs) {   // 柯林的突擊連刺：照時間一刺一刺打（不走下面一般攻擊的流程）
        colynStabStep(t, spec, swing);
        if (swing.age >= swing.duration) t.meleeSwing = null;
        continue;
      }
      if (!swing.soundPlayed && swing.age >= swing.wind) { swing.soundPlayed = true; playSentryAttackSound(t); }
      if (!swing.slashFx && swing.age >= swing.wind && !(swing.ult && ULTIMATES[t.type] && ULTIMATES[t.type].radius)) {   // 近戰大招用衝擊波，不噴小月牙
        swing.slashFx = true;
        const slashAng = Math.atan2(Math.sin(swing.angle) + 1.1, Math.cos(swing.angle));   // 偏向下前方（配合往下劈）
        spawnMeleeSlash(t.x + Math.cos(swing.angle) * 20, t.y - 6 + Math.sin(swing.angle) * 16, slashAng, t.type === 'luther', t.type === 'avaren' ? 'purple' : 'blue', t.type);
      }
      if (!swing.hit && swing.age >= swing.impact) {
        swing.hit = true;
        const foe = swing.target;
        if (foe && !foe.dead && foe.hp > 0 && (!G.enemies.includes(foe) || sameFloor(foe, t)) && (sp => Math.hypot(sp.x - t.x, sp.y - t.y))(foeSpot(foe, t)) <= spec.range * CELL + 12 + (G.cores.includes(foe) ? CORE_HIT_PAD : 0)) swingTarget = foe;   // 揮到時怪物已經換樓層：打空
      }
      if (swing.age >= swing.duration) t.meleeSwing = null;
      if (!swingTarget) continue;
    } else if (t.gunSwing) {   // 開槍：瞄準(前搖) → 開火(命中) → 收招
      const sw = t.gunSwing;
      sw.age += tdt;
      t.gunT = Math.max(t.gunT || 0, .08);   // 整段都舉槍
      if (!sw.fired && sw.age >= sw.impact) {
        sw.fired = true;
        if (GUIDE_GUN_TYPES.has(t.type)) spawnGuideGunshot(t, sw);
        else { playSentryAttackSound(t); spawnSentryShotVisual(t, sw, spec); }
        if (typeof ringRecoil === 'function') ringRecoil(t, sw.angle);   // 坐泳圈開槍：往後飄一點（js/water-monsters.js）
        const foe = sw.target;
        if (foe && !foe.dead && foe.hp > 0 && (!G.enemies.includes(foe) || sameFloor(foe, t)) && (sp => Math.hypot(sp.x - t.x, sp.y - t.y))(foeSpot(foe, t)) <= spec.range * CELL + 12 + (G.cores.includes(foe) ? CORE_HIT_PAD : 0)) swingTarget = foe;   // 開槍時怪物已經換樓層：打空
      }
      if (sw.age >= sw.duration) t.gunSwing = null;
      if (!swingTarget) continue;
    } else if (t.cd > 0) continue;
    if (GUIDE_GUN_TYPES.has(t.type) && t.gunReloadT > 0 && !swingTarget) continue;
    const R = spec.range * CELL * (typeof fogRangeMul === 'function' ? fogRangeMul(t) : 1);   // 站在霧裡：鎖敵距離變短（js/fog.js）
    let target = swingTarget;
    if (!target) target = t.mode === 'goto' ? null : campAttackerFor(t, R);
    if (target && target !== swingTarget && !hasLineOfSight(t.x, t.y, target.x, target.y)) target = null;   // 隔牆看不到
    const attacker = !target && t.type === 'red' ? redAttacker() : null;
    if (attacker && Math.hypot(attacker.x - t.x, attacker.y - t.y) <= R && hasLineOfSight(t.x, t.y, attacker.x, attacker.y)) target = attacker;
    if (target && G.enemies.includes(target) && !sameFloor(target, t)) target = null;   // 保險：不同樓層（陸橋上／下）的怪物打不到（不管是怎麼選到的）
    if (!target) target = pickSentryTarget(t, R);
    if (target) {
      if (!swingTarget) t.cd = 1 / (spec.rate * (1 + sortieBuff(t, 'spd')) * (t.taint > 85 && !t.berserk ? 0.5 : 1) * (typeof ringRateMul === 'function' ? ringRateMul(t) : 1));   // 瀕臨暴走：攻速減半；坐泳圈：攻速變慢（js/water-monsters.js）
      if ((t.type === 'red' || t.type === 'luther' || t.type === 'avaren' || t.type === 'colyn') && !swingTarget) {
        const heavy = t.type === 'luther', dx = target.x - t.x, dy = target.y - t.y;
        t.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
        const isUlt = !!(ULTIMATES[t.type] && (t.ultCd || 0) <= 0);
        if (isUlt) { t.ultCd = ULTIMATES[t.type].cd * (1 - (spec.ultCdCut || 0)); const ultLine = pickDialogueLine(t.type, 'ultimate'); if (ultLine) t.say = { text: ultLine, life: 2.5 }; spawnChargeFx(t.x, t.y - 8, ULT_CHARGE_COLOR[t.type] || spec.color); }
        const U0 = isUlt ? ULTIMATES[t.type] : null, stab = !!(U0 && U0.stabs);   // 柯林的大招：連刺（自己的節奏）
        const sw = stab ? { wind: 0, impact: 0, duration: U0.duration } : isUlt ? ULT_SWING : (MELEE_SWING[t.type] || MELEE_SWING.normal);
        t.meleeSwing = { target, angle: Math.atan2(dy, dx), side: t.dir === 'front' ? -1 : 0, age: 0, wind: sw.wind, impact: sw.impact, duration: sw.duration, hit: false, ult: isUlt, ...(stab ? { stabs: U0.stabs, stabIdx: 0, slashFx: true } : {}) };   // side：正面攻擊（怪物在下方）往左劈（js/render.js 的 drawSwingWeapon）
        if (stab) addSentryTaint(t, U0.taint);   // 突擊連刺：整招只加一次汙染
        if (stab) { const fx = G.effects.filter(o => o.charge).pop(); if (fx) fx.life = fx.life0 = U0.stabs[0]; }   // 蓄力光圈只到第一刺（不要跟連刺疊在一起）
        t.moving = false;
        continue;
      }
      if (!swingTarget) {   // 遠程角色：即使沒有持槍素材，也先做瞄準／後座動畫再判定命中
        const dx = target.x - t.x, dy = target.y - t.y;
        t.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
        const isUlt = !!(ULTIMATES[t.type] && (t.ultCd || 0) <= 0 && !target.fireSpot);   // fireSpot：希奧妮在燒藤蔓，不放大招
        if (isUlt) { t.ultCd = ULTIMATES[t.type].cd * (1 - (spec.ultCdCut || 0)); const ultLine = pickDialogueLine(t.type, 'ultimate'); if (ultLine) t.say = { text: ultLine, life: 2.5 }; spawnChargeFx(t.x, t.y - 8, ULT_CHARGE_COLOR[t.type] || spec.color); }
        const sw = isUlt ? ULT_SWING : { wind: .14, impact: .21, duration: .4 };
        t.gunSwing = { target, angle: Math.atan2(dy, dx), age: 0, wind: sw.wind, impact: sw.impact, duration: sw.duration, fired: false, ult: isUlt };
        t.gunT = sw.duration; t.moving = false;
        continue;
      }
      const U = ((t.gunSwing && t.gunSwing.ult) || (t.meleeSwing && t.meleeSwing.ult)) ? ULTIMATES[t.type] : null;   // 大招（在揮擊啟動時已決定）
      if (U && U.radius) {   // 近戰大招：大範圍（紅＝盾牌衝撞＋回復；路德＝重擊＋暈眩）
        const r = U.radius * CELL, dmg = spec.dmg * U.dmgMul * (1 + (spec.ultDmgBonus || 0)) * sentryDamageMul(t), col = U.kind === 'bash' ? '#bfe0ff' : '#ffd0d5';
        const hitEnemy = G.enemies.find(e => !e.dead && sameFloor(e, t) && Math.hypot(e.x - t.x, e.y - t.y) <= r && hasLineOfSight(t.x, t.y, e.x, e.y));
        for (const e of G.enemies) {
          if (e.dead || !sameFloor(e, t) || Math.hypot(e.x - t.x, e.y - t.y) > r || !hasLineOfSight(t.x, t.y, e.x, e.y)) continue;   // 牆後的、不同樓層的不受影響
          e.hp -= dmg;
          aggroOnSentry(e, t);
          if (U.knockback && !e.unpushable) { const dx = e.x - t.x, dy = e.y - t.y; displaceEnemy(e, dx, dy, CELL * U.knockback); }
          if (U.stun && !e.noStun) e.stunT = Math.max(e.stunT || 0, U.stun);   // 路德的大招：生命體不會被停住
          e.hitT = Math.max(e.hitT || 0, .2); e.hitColor = col;
          flashDmg('-' + Math.round(dmg), e.x, e.y - 26, col);
        }
        if (U.healHp) { t.hp = Math.min(t.maxhp, t.hp + U.healHp); flashDmg('+' + U.healHp, t.x, t.y - 40, '#7ee0a0'); }
        if (U.healTaint) t.taint = Math.max(0, t.taint - U.healTaint);
        spawnUltShockwave(t.x, t.y, r, col);
        if (hitEnemy) sfxMonsterHit(hitEnemy, 0.48, t.type + '-ult');
      } else if (typeof mothDodgesMelee === 'function' && mothDodgesMelee(t, target)) {   // 近戰打飛在空中的人面蝶：有一半打不到（js/human-face-butterfly.js）
        flashDmg('打不到', target.x, target.y - 26 - (target.slimeLift || 0), '#c6d1dd');
      } else if (!G.enemies.includes(target) || Math.random() < spec.accuracy * (typeof fogHitMul === 'function' ? fogHitMul(t) : 1) * (t.swimRing && typeof WATER_COMBAT !== 'undefined' ? WATER_COMBAT.hitMul : 1)) {   // 霧裡命中率下降（js/fog.js）；坐泳圈命中率下降（js/water-monsters.js）
        const impactPoint = { x: target.x, y: target.y };
        const critMul = U ? 0 : rollCrit('sentry');   // 一般攻擊才會爆擊（js/combat-feel.js 的 CRIT）
        const rageMul = sentryDamageMul(t);   // 路德：汙染越高打越痛
        const atkDmg = spec.dmg * (U ? U.dmgMul * (1 + (spec.ultDmgBonus || 0)) : 1) * (critMul || 1) * rageMul, atkSplash = U ? U.splash : spec.splash;
        // 屬性相剋：火系角色打水系怪物 −20%（data/balance.js 的 ELEMENT_RULES；範圍波及、燃燒也一樣）
        const elemMul = e => typeof elementDamageMul === 'function' ? elementDamageMul(spec, e) : 1;
        target.hp -= atkDmg * elemMul(target);
        if (spec.ability === '火焰' && typeof addFlameMark === 'function') addFlameMark(impactPoint.x, impactPoint.y, (atkSplash || 0) * CELL);   // 希奧妮：打中的地方短暫算有火（絲瓜藤怕火，js/oil-barrels.js）
        onSentryHitOil(t, target, atkDmg, impactPoint, (atkSplash || 0) * CELL);
        if (typeof sentryHitOre === 'function') sentryHitOre(t, impactPoint, (atkSplash || 0) * CELL);   // 路德：拳頭剛好波及礦物（js/ore.js）   // 安柏／希奧妮：不小心波及附近的油桶、油汙
        const affected = target.maxhp && G.enemies.includes(target) ? [target] : [];
        if (atkSplash > 0) for (const e of G.enemies) if (e !== target && !e.dead && sameFloor(e, target) && Math.hypot(e.x - target.x, e.y - target.y) <= atkSplash * CELL && hasLineOfSight(target.x, target.y, e.x, e.y)) { e.hp -= atkDmg * .6 * elemMul(e); affected.push(e); }
        for (const e of affected) {
          if (spec.ability === '火焰' || spec.ability === '雷電') {   // 記下屬性傷害（魚頭君抗火、怕電；js/fish-head.js）
            const amt = (e === target ? atkDmg : atkDmg * .6) * elemMul(e);
            if (spec.ability === '火焰') e.fireDmg = (e.fireDmg || 0) + amt; else e.shockDmg = (e.shockDmg || 0) + amt;
          }
          if (spec.burn) { e.burnT=spec.burn.duration; e.burnDmg=Math.max(1, Math.round(spec.burn.damage * elemMul(e))); e.burnTick=1; }   // 水系怪物：燃燒每秒的傷害也 −20%
          if (spec.ability === '雷電' && typeof waterShockStun === 'function') waterShockStun(e);   // 水系怪物被雷電打到：麻痺 1.5 秒、打斷正在出的招（data/balance.js 的 ELEMENT_RULES）
          if (spec.stun && !e.noStun && !(spec.ability === '雷電' && e.shockResist != null)) {   // noStun 的怪物（生命體）不會被停住；不怕電的（小丑魚）不會被雷擊麻痺
            e.stunT=Math.max(e.stunT||0,spec.stun);
            if (spec.ability === '雷電') e.shockT = Math.max(e.shockT || 0, spec.stun);   // 安柏的雷擊：麻痺（停住＋微微顫抖）
          }
          if (spec.confuse && !(typeof confuseImmune === 'function' && confuseImmune(e))) e.confuseT=Math.max(e.confuseT||0,spec.confuse);   // 不會混亂的（BOSS、不會被停住的怪物）跟混亂彈一樣免疫（js/special-guns.js 的 confuseImmune）
          if (spec.knockback && !e.unpushable) {
            const dx=e.x-t.x,dy=e.y-t.y;
            displaceEnemy(e,dx,dy,CELL*spec.knockback);
          }
        }
        spawnAttackVisual(t, target, (U || critMul || rageMul > 1) ? { ...spec, dmg: atkDmg, splash: atkSplash, crit: !!critMul, rage: rageMul } : spec, affected, impactPoint, U ? U.scale : 1);
      } else { flashDmg('MISS', target.x, target.y - 26, '#c6d1dd'); if (typeof strayBoltOre === 'function') strayBoltOre(t, target); }   // 安柏打偏：可能劈中附近的礦物（js/ore.js）
      addSentryTaint(t, spec.taint);   // 每次攻擊增加精神負荷（到 100 暴走）
    }
  }
  // 地上腐蝕痕跡：站在裡面的對象每 ACID_TICK 秒扣一次血、偶爾冒紫黑霧。
  // 計時跟著「被腐蝕的對象」走：同時站在好幾灘裡，也只吃最痛的那一灘（不疊加）。
  if (G.acidPools && G.acidPools.length) {
    const acidHit = o => {   // 站在哪幾灘裡 → 取最痛的那一灘：{ 每次扣多少, 隔幾秒扣一次 }；不在任何一灘裡回傳 null（異質核心腳下的腐蝕不傷異質體）
      let best = null;
      const isEnemy = G.enemies.includes(o);
      for (const pool of G.acidPools) {
        if (!(pool.t > 0) || (isEnemy && pool.noEnemy) || !fieldHits(pool.floor, o) || acidPoolDist(pool, o.x, o.y) > pool.r) continue;   // fieldHits：不同樓層的池子踩不到
        const h = !isEnemy && pool.allyHit != null ? { dmg: pool.allyHit, tick: pool.allyTick || ACID_TICK }   // 我方踩到阿瓦倫的池子：固定、間隔比較長
          : { dmg: pool.dps * ACID_TICK, tick: ACID_TICK };
        if (!best || h.dmg / h.tick > best.dmg / best.tick) best = h;
      }
      return best;
    };
    // 回傳這一刻要扣多少血（0＝還沒到時間或不在池子裡）；剛踩進去要等 1 秒才第一次扣，之後照該池的間隔扣
    const acidTick = o => {
      const h = acidHit(o);
      if (!h) { o.acidT = ACID_TICK; return 0; }
      o.acidT = (o.acidT ?? ACID_TICK) - dt;
      if (o.acidT > 0) return 0;
      o.acidT += h.tick;
      return h.dmg;
    };
    for (const e of G.enemies) {
      if (e.dead) continue;
      const dmgAmt = acidTick(e);
      if (!dmgAmt) continue;
      e.hp -= dmgAmt;
      e.hitT = Math.max(e.hitT || 0, .16); e.hitColor = '#b060ff';
      flashDmg('-' + Math.round(dmgAmt), e.x, e.y - 26, '#c58aff');
    }
    // 隊友也會被腐蝕：哨兵（依防禦減免，歸 0 失去戰鬥能力）。阿瓦倫本人對自己的腐蝕免疫。
    for (const t of G.towers) {
      if (t.hp <= 0 || t.berserk || t.type === 'avaren' || t.eatenBy || t.vineCap) continue;   // eatenBy：被虱目魚（王）吞在嘴裡，不會被牠腳下的腐蝕池燙到；vineCap：被藤蔓吊在半空中
      const dmgAmt = acidTick(t);
      if (!dmgAmt) continue;
      const def = sentryDefense(t);
      const hurt = dmgAmt * (1 - def) * (typeof squadAcidMul === 'function' ? squadAcidMul(t) : 1);   // 隊員戴防毒面具也減傷（js/equipment.js）
      t.hp = Math.max(0, t.hp - hurt);
      t.hitT = Math.max(t.hitT || 0, .2); t.hitColor = '#b060ff';
      flashDmg('-' + Math.round(hurt), t.x, t.y - 30, '#c58aff');
      if (t.hp <= 0) { t.target = null; sentryStatus(t, '失去戰鬥能力', '#ff5b6e', true, '被阿瓦倫的腐蝕波及'); }
    }
    // 玩家（溫特）
    const p = G.player;
    const playerAcid = p && p.hp > 0 ? acidTick(p) * (typeof equipAcidMul === 'function' ? equipAcidMul() : 1) : 0;   // 防毒面具（js/equipment.js）
    if (playerAcid) {
      p.hp = Math.max(0, p.hp - (typeof equipPlayerDamage === 'function' ? equipPlayerDamage(playerAcid) : playerAcid));
      playPlayerHit(.55);   // 阿瓦倫的腐蝕：每燙一次小聲響一下
      p.hitT = Math.max(p.hitT || 0, .3); G.damageVignetteT = Math.max(G.damageVignetteT, .35);
      flashDmg('-' + Math.round(playerAcid), p.x, p.y - 46, '#c58aff');
      if (p.hp <= 0 && !G.over) { if (typeof addStat === 'function' && achieveNotPractice()) addStat('acidDeaths'); flash('部隊長失去戰鬥能力', p.x, p.y - 58, '#ff5b6e'); lose('player', '被阿瓦倫的腐蝕波及'); }
    }
    for (const pool of G.acidPools) {
      pool.t -= dt;
      pool.fizz -= dt;
      if (pool.fizz <= 0 && pool.t > .4) {   // 焦痕上持續冒出往上飄散的黑霧
        pool.fizz = .14 + Math.random() * .12;
        const ang = Math.random() * Math.PI * 2, rr = Math.random() * pool.r * 0.75;
        pushBlackSmoke(pool.x + Math.cos(ang) * rr, pool.y + Math.sin(ang) * rr * .6);
      }
    }
    G.acidPools = G.acidPools.filter(p => p.t > 0);
  }
  if (G.scorchMarks) {   // 焦痕計時（比傷害區域留得久）
    for (const m of G.scorchMarks) m.t -= dt;
    G.scorchMarks = G.scorchMarks.filter(m => m.t > 0);
  }
  if (typeof fishHeadArmor === 'function') fishHeadArmor();
  if (typeof mothBossArmor === 'function') mothBossArmor();   // 人面蝶后：飛行中難打、停在燈上好打、同一區打不死（js/moth-boss.js）
  if (typeof bigSlimeArmor === 'function') bigSlimeArmor();   // 大史萊姆：掉一階段就縮小分裂、身體打光後傷害改打露出來的核心（js/big-slime.js）
  if (typeof pearlShellArmor === 'function') pearlShellArmor();   // 珍珠小童：被打就閉殼、閉著防禦變高（js/pearl-kid.js）   // 魚頭君：正面減傷、斜後加傷（js/fish-head.js）
  // 柯林大招的破甲：破甲期間受到的傷害（所有人、所有來源）×ULTIMATES.colyn.breakMul；在死亡判定前統一算
  for (const e of G.enemies) {
    if (e.breakT > 0) { e.breakT -= dt; if (e.prevHp != null && e.hp < e.prevHp) e.hp = e.prevHp - (e.prevHp - e.hp) * ULTIMATES.colyn.breakMul; }
    e.prevHp = e.hp;
  }
  if (typeof bossCoreDefense === 'function') bossCoreDefense();   // 核心血越多，守它的 BOSS 受到的傷害越少（js/boss-core-link.js）
  if (typeof applyEnemyDifficulty === 'function') for (const e of G.enemies) if (!e.difficultyDone) applyEnemyDifficulty(e);   // BOSS 出場：血量、攻擊力換成難度的 BOSS 倍率（js/monster-data.js）
  for (const e of G.enemies) { if (e.hp <= 0 && !e.dead) { if (e.finalPillar) continue;   /* 核心柱：打破由 js/final-pillar.js 處理 */ if ((e.ratKing || e.ratKingHand) && typeof ratKingHoldDeath === 'function' && ratKingHoldDeath(e)) continue;   /* 花蓮老鼠王：先照核心護甲算、沒血了等列車撞飛；抓人的手被打掉只放人（js/rat-king.js） */ if (e.undying && typeof lifeformCollapse === 'function' && lifeformCollapse(e)) continue;   /* 生命體：沒被火燒就只是碎掉（js/lifeform.js） */ e.dead = true; if ((typeof practiceOn === 'function' && practiceOn())) {} else if (typeof dropShard === 'function') dropShard(e.x, e.y, e.crystals ?? 3, actorFloor(e)); else earnCrystals(e.crystals ?? 3);   /* 打怪不加錢；掉一顆碎片要走過去撿（js/ore.js） */ if (G.battle) { const nm = monsterNameOf(e); G.battle.kills[nm] = (G.battle.kills[nm] || 0) + 1; } onEnemyDeath(e); if (typeof questEvent === 'function') questEvent('kill', { monster: e.type }); if (e.deathSound && typeof sfxAt === 'function') sfxAt(e.deathSound, e.x, e.y, 0.8, 'monster-death', typeof isBossVoice === 'function' && isBossVoice(e) && (typeof bossVoiceKey === 'function' && bossVoiceKey(e) || true));   /* BOSS 死掉：低沉、大聲、有回音（js/sfx.js 的 BOSS_VOICE） */ else if (e.type === 'slime' && typeof sfxAt === 'function') sfxAt('monsterDown', e.x, e.y, 0.58, 'slime-death'); else sfx('kill'); } }
  if (typeof eliteShieldCores === 'function') eliteShieldCores();   // 這一幀打在核心上的傷害先套護盾，再判定破掉（js/elite-bird-head.js）
  if (typeof capKingShieldCore === 'function') capKingShieldCore();   // 大夯吉寶活著：核心少受傷（js/elite-cap-king.js）
  if (typeof mothBossShieldCore === 'function') mothBossShieldCore();   // 人面蝶后活著：牠的核心少受傷（js/moth-boss.js）
  if (typeof lqShieldCore === 'function') lqShieldCore();   // 絲瓜女王活著：掉在地上的核心少受傷（js/loofah-queen.js）
  if (typeof mkShieldCore === 'function') mkShieldCore();   // 虱目魚王活著：吐出來的核心少受傷（js/milkfish-king.js）
  if (typeof ratKingShieldCore === 'function') ratKingShieldCore();   // 花蓮老鼠王：核心每露出來一次最多被打掉幾成、被打到就震動叫手來搬（js/rat-king.js）
  if (typeof bossCoreShieldCores === 'function') bossCoreShieldCores();   // 有 BOSS 守的核心：補護盾、BOSS 活著就最少留 1 滴血打不破（js/boss-core-link.js）
  for (const core of G.cores) if(core.hp<=0 && !core.dead) {
    core.dead=true; breakCore(core);
    SFX.play('glassBreak3', .85, 'core-break-3'); SFX.play('glassBreak4', .85, 'core-break-4');   // 核心碎裂：兩種玻璃碎裂聲疊在一起
    const fsReward = typeof finalStageCoreReward === 'function' ? finalStageCoreReward(core) : null;   // 最終關卡：被打破的核心獎勵比較多、時間到自己碎掉的沒有（js/final-stage.js）
    const coreReward = Math.round((fsReward != null ? fsReward : (typeof CORE_DROPS !== 'undefined' ? CORE_DROPS.shards : 100)) * difficultyOf('crystals'));   // × 難度的結晶倍率；一般核心固定 CORE_DROPS.shards 個（data/core-keys.js）
    if (G.battle) G.battle.cores++;
    if (coreReward > 0 && fsReward != null && typeof finalStageCoreLoot === 'function') finalStageCoreLoot(core, coreReward);   // 最終關卡：碎片掉在地上、自己收進背包，不跳提示
    else if (coreReward > 0 && typeof finalStageCoreLoot === 'function') { finalStageCoreLoot(core, coreReward); systemNotice('異質核心已摧毀，噴出了 ' + coreReward + ' 個異質碎片'); }   // 碎片掉在地上，走過去撿（js/final-stage.js、js/ore.js）
    else if (coreReward > 0) { earnCrystals(coreReward); flash('核心摧毀 +'+coreReward+' 結晶',core.x,core.y,'#d69bff'); systemNotice('異質核心已摧毀，獲得 ' + coreReward + ' 結晶'); }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  // 建築放置動畫計時（落地瞬間揚塵）＋受擊閃紅計時
  for (const o of G.obstacles) {
    if (o.spawnT !== undefined && o.spawnT < DROP_TOTAL) {
      const before = o.spawnT; o.spawnT += dt;
      if (before < DROP.fall && o.spawnT >= DROP.fall) spawnDust(o);
    }
    if (o.hitT > 0) o.hitT -= dt;
  }
  if (typeof updateSlowBuildingWear === 'function') updateSlowBuildingWear(dt);   // 鐵絲網被踩著的怪物慢慢磨壞（js/build.js）
  updateWorldEffects(dt);
  updateLightFlashes(dt);   // 攻擊閃光逐漸熄滅
  updateCombatFeel(dt);   // 屍體、黏液、地上痕跡
  updateBerserkFx(dt);    // 瀕臨暴走黑霧、暴走瞬間、疏導吹散
  updateOil(dt);          // 油汙、火海（js/oil-barrels.js）
  if (typeof updateFogTrees === 'function') updateFogTrees(dt);   // 霧樹被火燒、火海周圍暫時散霧（js/fog.js）
  if (typeof updateLeafPiles === 'function') updateLeafPiles(dt);   // 樹葉堆被火燒（js/leaf-piles.js）
  if (typeof updateChickens === 'function') updateChickens(dt);   // 雞閒晃、下蛋，鳥巢長蛋（js/chickens.js）
  updateLandmines(dt);    // 地雷（js/landmine.js）
  if (typeof updateNpcChats === 'function') updateNpcChats(dt);   // 基地裡的 NPC 閒聊小表演（js/npc-chats.js）
  if (typeof updateFishEggs === 'function') updateFishEggs(dt);   // 比基尼小丑魚的魚卵（js/clownfish.js）
  updateOre(dt);          // 礦物碎片：噴飛、撿起（js/ore.js）
  updateLifePiles(dt);    // 生命體碎掉的那堆：復活、被火燒（js/lifeform.js）
  updateFlickerLights(dt);   // 不穩定的日光燈（js/flicker-light.js）
  if (typeof updateRandomDoors === 'function') { updateRandomDoors(dt); updateDoorFx(dt); }   // 隨機開關的門、解開掉落的鎖鏈（js/doors.js）
  if (typeof updateSmilers === 'function') updateSmilers(dt);
  if (typeof updateGraffiti === 'function') updateGraffiti(dt);   // 塗鴉：擦掉的進度（js/graffiti.js）
  if (typeof updateEquipment === 'function') updateEquipment(dt);   // 頭燈耗電（js/equipment.js）   // Smiler：黑暗中注視、咬人（js/smiler.js）
  updateFlares(dt);          // 照明彈的飛行與燃燒（js/flare.js）
  if (typeof updateSpecialGuns === 'function') updateSpecialGuns(dt);   // 燃燒彈、麻醉針（js/special-guns.js）
  if (typeof updateEscalators === 'function') updateEscalators(dt);   // 手扶梯：階梯動畫、站在上面被帶著走（js/escalators.js）
  if (typeof updateDarkDrain === 'function') updateDarkDrain(dt);   // 站在全黑的地方：SP 慢慢下降（js/sanity.js）
  if (typeof updateChannel === 'function') updateChannel(dt);   // 疏導、急救、包紮的進度條（js/channel-actions.js）
  if (typeof updateVitals === 'function') updateVitals(dt);   // 應變中心：HP、SP 慢慢恢復，醫院病床上恢復得快（js/vitals.js）
  if (typeof updateCampRaid === 'function') updateCampRaid(dt);   // 定時突襲營地：每隔幾分鐘派幾隻怪物衝營地（js/camp-raid.js）
  if (typeof updateCampBeds === 'function') updateCampBeds(dt);   // 戰鬥地圖：殘血的隊員回營地躺行軍床、溫特躺床（js/camp-beds.js）
  if (typeof updatePractice === 'function') updatePractice(dt);   // 訓練室：不扣血、不耗物資、補史萊姆（js/practice.js）
  updatePearls(dt);          // 珍珠小童噴出的珍珠（js/pearl-kid.js）
  if (typeof updatePearlElder === 'function') updatePearlElder(dt);   // 珍珠大童降下的珍珠、場上的大珍珠（js/pearl-elder.js）
  if (typeof updateMrtTrains === 'function') updateMrtTrains(dt);   // 捷運列車到站、離站（js/mrt-train.js）
  if (typeof updateStreetVehicles === 'function') updateStreetVehicles(dt);   // K56 路邊會暴衝的機車、腳踏車（js/street-vehicles.js）
  if (typeof updateFishHead === 'function') updateFishHead(dt);
  if (typeof updateMilkfish === 'function') updateMilkfish(dt);   // 虱目魚小子：嘴裡的隊友跟著走、消化扣血、打死救出來（js/milkfish-kid.js）
  if (typeof updateRocks === 'function') updateRocks(dt);   // 石頭被打中的閃白倒數（js/rocks.js）
  if (typeof updateLoofahVines === 'function') updateLoofahVines(dt);   // 絲瓜藤（js/loofah-lady.js）   // 魚頭君的水柱、地上的水（js/fish-head.js）
  if (typeof updateLoofahQueen === 'function') updateLoofahQueen(dt);
  if (typeof updateBananaEmperor === 'function') updateBananaEmperor(dt);   // 金蕉大王的 BUFF：計時、防禦減傷（js/banana-emperor.js）   // 絲瓜女王：垂下來的藤蔓收回、吊著的核心、農田藤蔓怕火（js/loofah-queen.js）
  if (typeof updateHangi === 'function') updateHangi(dt);
  if (typeof updateHurtGrace === 'function') updateHurtGrace(dt);   // 溫特、隊友被打後的短暫無敵倒數（js/combat-feel.js）
  if (typeof updateCapKing === 'function') updateCapKing(dt);   // 順順宮主：大宮帽打開、蓋回、蓋杯子洗牌（js/elite-cap-king.js）
  if (typeof updateGourd === 'function') updateGourd(dt);   // 葫蘆猴拖行的刮痕、砸出來的地裂（js/gourd-monkey.js）
  if (typeof updateMoths === 'function') updateMoths(dt);   // 人面蝶的鱗粉霧、吸入、中毒／混亂／睡眠、粉塵爆炸（js/human-face-butterfly.js）
  if (typeof updateCooking === 'function') updateCooking(dt);   // 爐灶上正在煮的東西（js/cooking.js）
  if (typeof updateMeal === 'function') updateMeal(dt);   // 餐廳：桌上的餐盤吃掉的進度（js/meal.js）
  if (typeof updateFood === 'function') updateFood(dt);   // 地上的食物在火裡烤熟、吃到的 buff 倒數（js/food.js）
  if (typeof updateBananaKing === 'function') updateBananaKing(dt);   // 金蕉王的測試生成（js/golden-banana-king.js）   // 順順宮帽、夯吉寶的迴力鏢帽子（js/hangi-bao.js）
  // 波次（安全場景沒有波次，也不會有勝負）
  // 核心全部打破就結算（可以留下來清場、徹底控制；js/core-clear.js）
  if (G.baseLostT > 0 && !G.over) { G.baseLostT -= dt; if (G.baseLostT <= 0) { showCampLostBanner(false); lose('base'); } }   // 基地被打壞：等一下才跳失敗，跳的時候收起橫幅
  if (typeof updateCoreKeyDrops === 'function') updateCoreKeyDrops(dt);   // 核心掉出的異質鑰匙：落地、幾秒後自動收進背包（js/core-clear.js）
  if (typeof checkCoreClear === 'function') checkCoreClear(dt);
  else if (!MAP_SAFE && G.cores.length && G.cores.every(c=>c.dead) && G.enemies.length===0 && !(typeof hiddenEnemiesLeft === 'function' ? hiddenEnemiesLeft() : 0)) win();   // 地底的老鼠、還沒打開的順順宮帽也要清掉（js/core-clear.js）
  if (typeof updateVines === 'function') updateVines(dt);   // 垂吊藤蔓：抓人、拉上去、丟回地面（js/vines.js；放最後，被吊著時扣的血補回來）
  updateHUD();
}
const FLASH_LIFE = 1.5;   // 提示字停留時間（秒）；想更久／更短改這裡
const FLASH_MUL = 2;      // 提示字停留時間再乘上幾倍（隊員狀態 sentryStatus 不乘，固定 3 秒）
function flash(text, x, y, color, life = FLASH_LIFE, exact = false) { if (!exact) life *= FLASH_MUL;   // exact：照給的秒數，不乘 FLASH_MUL
  G.effects.push({ text, x, y, life, life0: life, color, vy: -22 }); }
function sentryStatus(t, text, color = '#8fd3ff', warning = false, cause = '') {   // cause：隊友倒下的原因，記進 T-Pad 作戰紀錄
  if (text === '失去戰鬥能力' && typeof battleLogAdd === 'function') battleLogAdd(t.type, cause);   // js/tpad-battle-log.js
  flash(text, t.x, t.y - 30, color, 3, true);   // 隊員狀態：固定 3 秒
  systemNotice((TYPES[t.type]?.name || '哨兵') + '：' + text, warning);
}
function systemNotice(text, warning = false) {
  const list = document.getElementById('systemNotices');
  if (!list) return;
  const item = document.createElement('div');
  item.className = 'system-notice' + (warning ? ' warning' : '');
  item.textContent = text;
  list.prepend(item);
  while (list.children.length > 3) list.lastElementChild.remove();
  setTimeout(() => { item.classList.add('leaving'); setTimeout(() => item.remove(), 300); }, 4800);
}
function warnCampAttack() {
  const now = performance.now();
  if (now - G.campWarningAt < 10000) return;
  G.campWarningAt = now;
  systemNotice('營地遭受攻擊', true);
  G.campBanner = { at: now };   // 畫面中上方也跳一條小橫幅（跟水位提醒同一種，畫的地方在下面 drawCampAttackBanner）
  sfx('campWarning');
}
// 營地遭受攻擊的小橫幅：text＝文字、stay＝停幾秒後淡出、y＝在畫面高度的哪裡（.2＝從上面算 20%，跟水位提醒同一個位置）
//   color＝紅色版（band＝底色、edge＝上下細線、text＝字，R,G,B 寫法）
const CAMP_ATTACK_BANNER = { text: '營地遭受攻擊！', stay: 2.5, y: .2, color: { band: '70,6,10', edge: '255,110,110', text: '#ffd4d4' } };
function drawCampAttackBanner(ctx, cv) {   // js/render.js 在水位提醒之後呼叫
  const b = G && !G.over ? G.campBanner : null; if (!b) return;
  const t = (performance.now() - b.at) / 1000, out = t > CAMP_ATTACK_BANNER.stay ? t - CAMP_ATTACK_BANNER.stay : 0;
  if (out > .35) { G.campBanner = null; return; }
  if (typeof drawSmallBanner === 'function') drawSmallBanner(ctx, cv, CAMP_ATTACK_BANNER.text, t, out, CAMP_ATTACK_BANNER.y, CAMP_ATTACK_BANNER.color);   // js/pool-tide.js
}

// ---- HUD / 狀態畫面 ----
function updateHUD() {
  document.getElementById('npcArrangeToolbar').classList.toggle('hidden', !MAP_SAFE || MAP_STORY);
  // 下方資訊條（HP／SP、補給、背包、經費、碎片）安全區域也顯示；只有「建築」按鈕在安全區收起來
  const hud = document.getElementById('hud');
  if (hud) hud.classList.remove('hidden');
  const buildToolbar = document.getElementById('buildToolbar');
  if (buildToolbar) buildToolbar.classList.toggle('hidden', !MAP_FIELD);   // 劇情地圖也有建築按鈕（自己放燈）
  if (typeof updateTeamButton === 'function') updateTeamButton();   // 安全場景才顯示「出勤編隊」按鈕
  if (!MAP_FIELD && typeof buildBar !== 'undefined' && buildBar) buildBar.classList.add('hidden');
  document.getElementById('money').textContent = Math.floor(G.money);
  if (MAP_SAFE && !(MAP_STORY && typeof pausedBattle !== 'undefined' && pausedBattle) && !window.TEST_MODE && typeof walletSet === 'function' && walletGet() !== Math.floor(G.money)) walletSet(G.money);   // 基地裡花錢：存回錢包
  document.getElementById('safeCornerButtons').classList.add('hidden');   // 右下角的背包按鈕不用了：資訊條上就有背包
  renderQuickSupplies();
  document.getElementById('crystals').textContent = training.crystals;
  const playerHpBar = document.getElementById('playerHpBar');
  const playerHp = Math.max(0, G.player?.hp ?? 0);
  const playerMaxHp = Math.max(1, G.player?.maxhp ?? 100);
  playerHpBar.style.width = Math.min(100, playerHp / playerMaxHp * 100) + '%';
  playerHpBar.parentElement.setAttribute('aria-valuenow', Math.ceil(playerHp));
  const hpText = Math.ceil(playerHp) + ' / ' + Math.round(playerMaxHp), hpEl = document.getElementById('playerHpText');   // 條中間的數字
  if (hpEl && hpEl.textContent !== hpText) hpEl.textContent = hpText;
  playerHpBar.parentElement.setAttribute('aria-valuemax', playerMaxHp);
  const playerEnergyBar = document.getElementById('playerEnergyBar');
  playerEnergyBar.style.width = Math.max(0, Math.min(100, G.guide / Math.max(1, G.guideMax) * 100)) + '%';
  playerEnergyBar.parentElement.setAttribute('aria-valuenow', Math.floor(G.guide));
  const spText = Math.floor(G.guide) + ' / ' + Math.round(G.guideMax), spEl = document.getElementById('playerEnergyText');
  if (spEl && spEl.textContent !== spText) spEl.textContent = spText;
  playerEnergyBar.parentElement.setAttribute('aria-valuemax', G.guideMax);
  playerEnergyBar.parentElement.setAttribute('aria-valuetext', `${Math.floor(G.guide)} / ${G.guideMax} SP`);
  const mission = document.getElementById('missionText');
  if (mission) {
    if (MAP_SAFE) {
      const text = (typeof missionHudText === 'function' && missionHudText()) || '目前任務：休息一下（安全區域）';   // js/missions.js
      if (mission.dataset.mode !== 'safe' || mission.textContent !== text) mission.textContent = text;
      mission.dataset.mode = 'safe';
    } else {
      if (mission.dataset.mode !== 'combat') mission.innerHTML = '目前任務：守住營地 <span class="mission-secondary">| 破壞異質核心</span>';
      mission.dataset.mode = 'combat';
    }
  }
}
const overlay = document.getElementById('overlay');
const ovTitle = document.getElementById('ov-title'), ovText = document.getElementById('ov-text'), ovBtn = document.getElementById('ov-btn');
function showOverlay(title, text, btn) { ovTitle.textContent = title; ovText.innerHTML = text; ovBtn.textContent = btn; overlay.classList.remove('hidden'); }
function hideOverlay() { overlay.classList.add('hidden'); }
function showStart() {
  if (StoryScene.active()) { const sc = StoryScene.config() || {}; showOverlay(sc.title || MAP.name, (sc.subtitle ? sc.subtitle + '。<br>' : '') + '按 <b>Space／Enter</b> 或點擊畫面推進對話。', '觀看回憶'); return; }
  if (MAP_SAFE) {   // 安全場景（基地）：沒有怪物、沒有黑幕，純走動看場景
    showOverlay((MAP && MAP.name) || '安全區域',
      '這裡是<b>安全區域</b>：<b>沒有怪物</b>，燈也全開著（<b>沒有黑幕</b>）。<br>用 <b>WASD／方向鍵</b>走動（<b>Shift</b> 衝刺），靠近 NPC 或哨兵按 <b>Space</b> 可以對話。',
      '進入');
    return;
  }
  showTitleScreen();
}
// 開頁面時的標題畫面（緊急簡報）：不管上次停在哪張地圖（js/resume-map.js），開頁面都先看到這個
function showTitleScreen() {
  showOverlay('台北地下災害應變中心 · 塔防原型',
    '後室<b>一片漆黑</b>——只有營地和你身上的燈是亮的。<br><b>哨兵已在基地待命</b>：點擊哨兵可下指令（巡邏／指派位置／疏導）。<br>異質體會成群出現在<b>不同的黑暗角落</b>並四處遊蕩；進入感知範圍後會優先追擊哨兵，若被建築擋住就會先破壞建築。<br>放置<b>探照燈</b>與防禦設施控制戰場，在哨兵<b>暴走</b>前記得<b>疏導</b>。破壞所有異質核心並清除異質體即可控制 Y 區。<br>戰鬥中按 <b>P</b> 可以暫停。',
    '開始防禦');
}
function winOverlay() { if (typeof missionWinOverlay === 'function' && missionWinOverlay()) { if (typeof appendBattleResult === 'function') appendBattleResult(); return; } showOverlay('✅ Y 區已控制', '所有異質核心與殘存異質體已清除！異質結晶已儲存，可用於哨兵培養。', '再玩一次'); if (typeof appendBattleResult === 'function') appendBattleResult(); }
// 失敗原因 → 標題與提示（player＝部隊長倒下、base＝地圖上的營地物件被摧毀）
const LOSE_TEXT = {
  player: ['💀 部隊長倒下', '溫特失去了戰鬥能力。<br>別離哨兵太遠，被異質體包圍時先退回亮處或營地。'],
  base:   ['💀 營地被摧毀', '異質體打穿了基地。<br>用防禦設施拖住牠們，並讓哨兵守在基地附近。'],
};
// cause＝倒下原因（例：「被史萊姆攻擊」），會顯示在結算畫面上
function loseOverlay(reason, cause) {
  let [title, text] = LOSE_TEXT[reason] || LOSE_TEXT.base;
  if (reason === 'player' && PLAYER_CHARACTER !== 'winter') { title = '💀 隊長倒下'; text = text.replace('溫特', playerName()); }   // 艾德林帶隊
  const causeLine = cause ? '<span class="lose-cause">倒下原因：<b>' + cause + '</b></span>' : '';
  showOverlay(title, causeLine + text, typeof missionLoseButton === 'function' ? missionLoseButton() : '重新部署');   // 有應變中心可回時，大按鈕＝撤退回應變中心（js/missions.js）
}
// 怪物的中文名稱（怪物編輯器裡的名字）
function monsterNameOf(e) { if (e && (e.ratKing || e.capKing || e.pearlBoss || e.bigSlime || e.poolBoss || e.fishKing || e.loofahQueen || e.bananaEmperor || e.gourdKing || e.mothBoss || e.finalBoss) && e.eliteName) return e.eliteName;   /* 大夯吉寶（js/elite-cap-king.js）、珍珠大童（js/pearl-elder.js）：擊殺統計、死因顯示自己的名字 */ const spec = e && ACTIVE_MONSTERS.find(m => m.id === e.type); return (spec && spec.name) || '異質體'; }

function prepareMonsterPreview() {
  if (!MONSTER_PREVIEW_ID) return;
  const spec = ACTIVE_MONSTERS.find(m => m.id === MONSTER_PREVIEW_ID);
  G.cores = []; G.enemies = []; G.towers = []; G.npcs = []; LIGHT.enabled = false;
  // Existing per-monster debug spawners must not add unrelated species to this test scene.
  G.milkfishTestDone = true; G.loofahTestDone = true; G.fishTestDone = true; G.clownfishTestDone = true; G.bananaKingTestDone = true; G.gourdTestDone = true; G.mothTestDone = true;
  G.player.x = CELL * 10; G.player.y = CELL * 7; G.player.hp = PLAYER.hp; G.guide = G.guideMax;
  if (spec) G.enemies.push(createMonster(spec, CELL * 14, CELL * 7));
  // 怪物編輯器「⭐ 菁英體」的測試：網址帶 elite=1 時，旁邊再放一隻菁英體比大小（js/elite-mob.js）
  if (spec && /[?&]elite=1(&|$)/.test(location.search) && typeof makeEliteMob === 'function') {
    const big = createMonster(spec, CELL * 17, CELL * 7, spec.id === 'slime' ? 'normal' : undefined);
    if (makeEliteMob(big)) G.enemies.push(big);
  }
  const note = document.querySelector('.header-note');
  if (note) note.textContent = '🔍 ' + (spec?.name || '怪物') + '測試場 · WASD 移動，滑鼠射擊；不會寫入正式存檔';
  updateCamera(); updateHUD();
}
function begin(playSound = true) { if (StoryScene.active()) { StoryScene.start(); return; } if (playSound) sfx('button'); closeElevatorMenu(); closeSupplyShop(true); closeBackpack(true); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); assigning = null; setPaused(false); if (!(typeof restoreSlotScene === 'function' && restoreSlotScene()) && !restoreCombatProgress()) newGame();   /* 讀存檔欄位：先放回存檔當下的現場（js/combat-progress.js） */ const fundFirst = typeof fundCardDue === 'function' && fundCardDue();   /* 第一次到達：等一下右邊跳作戰經費提示卡（js/fund-card.js），要在記下「給過了」之前問 */ if (typeof markMissionMapReached === 'function' && !PREVIEW) markMissionMapReached(MAP && MAP.id); if (fundFirst) showFundCard(START.money); if (typeof mealBuffOnMap === 'function' && !PREVIEW) mealBuffOnMap();   /* 飯後加成：真的進到戰鬥地圖才開始用、出勤完回基地就結束（js/meal.js）；開始畫面背景載入的地圖不算 */ if (typeof mrtAwayOnBegin === 'function') mrtAwayOnBegin();   /* 搭下班車、不小心搭上捷運的隊員先不出現；回應變中心全員歸隊（js/mrt-train.js） */ prepareMonsterPreview(); G.phase = 'playing'; hideOverlay(); showCampLostBanner(false);   /* 重新開打：營地被摧毀的橫幅收起來 */  G.running = true; G.betweenWaves = 0.01; if (typeof updateBurrowMouseTestSpawn === 'function') updateBurrowMouseTestSpawn(BURROW_MOUSE_TEST.delay, true); }
function win() { G.over = true; G.won = true; G.running = false; G.phase = 'won'; setPaused(false); sfx('win'); addStat('wins'); achieveOnBattleEnd('win'); if (typeof questEvent === 'function') questEvent('win'); winOverlay(); }
// 基地被打壞：畫面中間跳出「營地被摧毀」橫幅，讓玩家看到壞掉的營地，BASE_LOSE_DELAY 秒後才跳結算畫面
const BASE_LOSE_DELAY = 4;
function baseLost() { if (!G.over && !(G.baseLostT > 0)) { G.baseLostT = BASE_LOSE_DELAY; systemNotice('營地被摧毀了……', true); showCampLostBanner(true); } }
// 打開／收起橫幅（橫幅本身在 塔防原型.html 的 #campLostBanner，樣式在 css/style.css）
function showCampLostBanner(on) { const el = document.getElementById('campLostBanner'); if (el) el.classList.toggle('hidden', !on); }
// 溫特倒下的陣亡動畫：踉蹌 → 倒地（倒地圖）→ 畫面慢慢變灰變暗，戰場定格；PLAYER_DEATH.total 秒後才跳結算畫面（動畫在 js/render.js 的 drawPlayerDeath）
const PLAYER_DEATH = { stagger: .3, fall: .25, dark: .4, total: 2.4 };
function lose(reason, cause) {
  if ((typeof practiceOn === 'function' && practiceOn())) return;
  if (reason === 'player' && G.player && !G.over && typeof battleLogAdd === 'function') battleLogAdd(PLAYER_CHARACTER, cause);   // T-Pad 作戰紀錄（js/tpad-battle-log.js）
  if (reason === 'player' && G.player && !G.over) {
    G.over = true; G.running = false; G.phase = 'lost'; setPaused(false);
    const run = G, death = G.playerDeath = { at: performance.now() };
    if (typeof updateHUD === 'function') updateHUD();   // 戰場定格前先刷新一次：HUD 的 HP 顯示 0
    G.cameraShakeT = 0; shakeAmt = 0;   // 不要震動（戰場定格後鏡頭震動的倒數也停了，不歸零會一直抖）
    document.getElementById('screenShade').classList.add('player-dying');   // 畫面慢慢變灰變暗（css/style.css 的 #screenShade；不動畫布的濾鏡，理智值變灰還在用）
    setTimeout(() => {
      if (G !== run || G.playerDeath !== death) return;   // 已經重新開始了
      document.getElementById('screenShade').classList.remove('player-dying');
      sfx('lose'); loseOverlay(reason, cause);
    }, PLAYER_DEATH.total * 1000);
    return;
  }
  G.over = true; G.running = false; G.phase = 'lost'; setPaused(false); sfx('lose'); loseOverlay(reason, cause);
}
ovBtn.addEventListener('click', () => { if (typeof openContinuePicker === 'function' && openContinuePicker()) return; if (typeof onOverlayButton === 'function' && onOverlayButton()) return; begin(); });   // 開始畫面的「繼續遊戲」＝打開存檔頁讓玩家選要讀哪個進度（js/save.js）   // 打贏任務＝返回應變中心（js/missions.js）

// （開始畫面的「選擇地圖」選單已拿掉 2026-12-12：要換地圖請用作戰桌，或地圖編輯器的 ▶ 預覽遊戲）

// ---- 啟動遊戲：搬到 js/boot.js（塔防原型.html 最後一個載入的檔案），等所有程式都載入好才開始 ----

// 特效的移動與壽命；劇情播放器也會呼叫（js/story-scene.js）
function updateWorldEffects(dt) {
  if (typeof updateBlastsV2 === 'function') updateBlastsV2(dt);   // 爆炸特效 V2（js/blast-fx-v2.js）
  if (typeof updateFiresV2 === 'function') updateFiresV2(dt);   // 火焰特效 V2（js/fire-fx-v2.js）
  if (typeof updateLightningV2 === 'function') updateLightningV2(dt);   // 雷電特效 V2（js/lightning-fx-v2.js）
  if (typeof updateMeleeV2 === 'function') updateMeleeV2(dt);   // 近戰特效 V2（js/melee-fx-v2.js）
  if (typeof updateSootheV2 === 'function') updateSootheV2(dt);   // 疏導特效 V2（js/soothe-fx-v2.js）
  if (typeof updateWaterV2 === 'function') updateWaterV2(dt);   // 水柱特效 V2（js/water-fx-v2.js）
  if (typeof updateFogV2 === 'function') updateFogV2(dt);   // 起霧 V2：螢火蟲、落葉（js/fog-fx-v2.js）
  if (typeof updateLootV2 === 'function') updateLootV2(dt);   // 挖礦／撿東西／核心碎掉 V2（js/loot-fx-v2.js）
  if (typeof updateMiscV2 === 'function') updateMiscV2(dt);   // 槍、連刺、集氣等其他 V2（js/misc-fx-v2.js）
  if (typeof updateCorrosionV2 === 'function' && typeof CORROSION_FX_VERSION !== 'undefined' && CORROSION_FX_VERSION === 2) updateCorrosionV2(dt);   // 腐蝕特效 V2（js/corrosion-fx-v2.js）
  for (const f of G.effects) {
    const fdt = dt * (typeof timeScaleAt === 'function' ? timeScaleAt(f.x, f.y) : 1);   // 時間泥沼（js/final-fight.js）：飛進泥沼的特效、子彈變慢
    f.life -= fdt;
    if (f.coreMote) updateCoreMote(f, fdt);   // 異質核心的黑紫粒子
    else if (f.shell) {   // 彈殼：拋出、受重力落地彈一下，之後躺在地上淡出
      f.x += f.vx * fdt; f.y += f.vy * fdt; f.rot += f.spin * fdt;
      f.vz -= 420 * fdt; f.z += f.vz * fdt;
      if (f.z <= 0) {
        f.z = 0;
        if (f.vz < -40) { f.vz *= -.35; f.vx *= .5; f.vy *= .5; f.spin *= .5; }
        else { f.vz = 0; f.vx *= (1 - 8 * fdt); f.vy *= (1 - 8 * fdt); f.spin *= (1 - 8 * fdt); }
      }
    } else if (f.dust) {   // 塵埃：往外飄、逐漸減速
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vx *= (1 - 2.5 * fdt); f.vy *= (1 - 2.5 * fdt);
    } else if (f.particle) {
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vx *= (1 - 3.4 * fdt); f.vy *= (1 - 3.4 * fdt);
      if (f.kind === 'flame') f.vy -= 18 * fdt;
    } else if (f.ember) {   // 火焰粒子：往上竄、浮力持續、水平減速
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vy -= (f.spark ? 8 : 26) * fdt;
      f.vx *= (1 - 1.6 * fdt);
    } else if (f.cdrop) {   // 腐蝕液滴：噴出後受重力灑落
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vy += 190 * fdt;
      f.vx *= (1 - 1.2 * fdt);
    } else if (f.cmist) {   // 腐蝕紫黑霧：黏稠——移動極慢、強阻力很快就停住
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vy -= 2.5 * fdt;
      f.vx *= (1 - 4.2 * fdt); f.vy *= (1 - 3.8 * fdt);
    } else if (f.smoke) {   // 黑霧：往上飄、左右搖擺、上升逐漸變慢，微微被風吹向一側
      const age = f.life0 - f.life;
      f.x += (f.vx + Math.sin(age * 2.2 + f.ph) * 10) * fdt; f.y += f.vy * fdt;
      f.vy *= (1 - .3 * fdt); f.vx += 4 * fdt;
    } else if (f.mote) {    // 疏導光點：緩緩上飄、減速
      f.x += f.vx * fdt; f.y += f.vy * fdt;
      f.vy -= 8 * fdt;
      f.vx *= (1 - 1.5 * fdt); f.vy *= (1 - 1.2 * fdt);
    } else if (f.sootheGlow && f.follow) {   // 疏導光環：跟著被疏導的哨兵移動
      f.x = f.follow.x; f.y = f.follow.y + (f.foy || -8);
    }
  }
  G.effects = G.effects.filter(f => f.life > 0);
}
