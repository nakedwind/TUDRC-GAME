// ============================================================
//  部隊長（溫特）的裝備
//  ・背包左邊「部隊長裝備」：換裝（頭部、上身、下身、隨身物品 ×3），看武器等級、手電筒電量。
//  ・照明：照明頭盔（頭部，身邊一小圈光，要電池）、高亮度手電筒（隨身物品，朝滑鼠方向的扇形光，要電池）。兩樣各有自己的電量，沒電都從背包自動換電池。
//  ・道具：急救包（H）、腎上腺素是背包裡的消耗品（data/supplies.js），下方資訊條也有按鈕（腎上腺素沒有快捷鍵，用快捷欄 1～0 或背包）。
//  ・找諾亞對話 →「🔧 開發工坊」：用異質碎片開發新裝備、升級裝備和武器。
//  ・特殊裝備（異質探測器）只能在戰鬥區域拿到。
//  ・資料、數值在 data/equipment.js；進度存在瀏覽器（localStorage）。
// ============================================================
const EQUIP_STORE = 'tudrc_equipment_v1';
const WS_KEEP_WEAPON = 'pistol';   // 溫特一開始就持有的手槍：不能分解，也不能用任何方式丟掉
// 新版裝備（js/gear-v2.js）每一件都是獨立的：代號＝「裝備id#流水號」（例如 helmet#3），各有各的等級，存在 equipState.inst。
// gearTypeOf：從一件的代號看出它是哪一種裝備（舊版沒有 #，代號就是裝備 id）
const gearTypeOf = key => String(key || '').split('#')[0];
const gearIsInst = key => String(key || '').includes('#');
const NO_GUN = 'none';   // loadout.main 是這個＝玩家自己把槍卸下了（手上沒有武器，不能攻擊）；舊存檔的 null 不算，會換回手槍
const equipState = { inst: {}, instSeq: 0, owned: {}, equipped: { head: null, body: null, legs1: null, acc1: null, acc2: null, acc3: null }, weapons: { pistol: 1, sniper: 0, flare: 1, incendiary: 0, tranq: 0 }, loadout: { main: 'pistol', sub: null }, gunAmmo: {}, bullets: null, battery: 100, scrapped: {}, gearGone: {}, bag: { items: 1, ammo: 1 }, builds: {}, buildLv: {}, buildQuick: null };   // builds：開發工坊開發好的建築；buildQuick：下方建築快捷欄 { n 幾格, ids 每格放哪個 }（js/build.js）   // scrapped：開發工坊分解掉的武器（一開始就有的也不會再補回來）   // gearGone：新版裝備連最後一件都分解掉的種類（不會再自動補 1 件，再製作一件就恢復）
const EQUIP_TO_ITEM = ['thermos', 'firstaid', 'adrenaline', 'charm'];   // 以前是裝備、現在改成道具：舊存檔有的話換成 1 個道具
let equipLegacyItems = [];
// 開發工坊編輯器刪掉的裝備／武器：對玩家來說就是永久從遊戲消失——存檔裡拿到的也清掉（之後就算在編輯器復原，也要重新取得）。
// 資料本身（data/equipment.js）沒有刪，只是遊戲裡不出現。
let equipPurged = false;
try {
  const s = JSON.parse(localStorage.getItem(EQUIP_STORE) || '{}');
  if (s.owned) equipLegacyItems = EQUIP_TO_ITEM.filter(id => s.owned[id]);
  if (s.owned) for (const [id, lv] of Object.entries(s.owned)) {
    const d = EQUIPMENT.find(e => e.id === id);
    if (d) equipState.owned[id] = Math.max(1, Math.min(d.levels.length, lv | 0));   // 最高＝這件有幾級（EQUIP_MAX_LV）
    else equipPurged = true;   // 清單裡沒有了（被刪掉的）：不留
  }
  // 每一件裝備各自的等級（新版裝備）：{ '裝備id#流水號': 等級 }；instSeq＝流水號發到第幾號
  if (s.inst && typeof s.inst === 'object') for (const [key, lv] of Object.entries(s.inst)) {
    const d = EQUIPMENT.find(e => e.id === gearTypeOf(key));
    if (d && gearIsInst(key)) { equipState.inst[key] = Math.max(1, Math.min(d.levels.length, lv | 0)); equipState.instSeq = Math.max(equipState.instSeq, Number(key.split('#')[1]) || 0); }
  }
  equipState.instSeq = Math.max(equipState.instSeq, s.instSeq | 0);
  if (s.equipped) for (const k of Object.keys(equipState.equipped)) if (s.equipped[k] && equipState.owned[gearTypeOf(s.equipped[k])]) equipState.equipped[k] = s.equipped[k];
  // 舊存檔：頭燈／手持格的手電筒改放到空著的隨身物品格；穿在不對的格子的裝備卸下
  const oldLamp = (s.equipped && s.equipped.hand === 'headlamp') || equipState.equipped.head === 'headlamp';
  if (equipState.equipped.head === 'headlamp') equipState.equipped.head = null;
  if (oldLamp && equipState.owned.headlamp && !Object.values(equipState.equipped).includes('headlamp')) {
    const free = ['acc1', 'acc2', 'acc3'].find(k => !equipState.equipped[k]); if (free) equipState.equipped[free] = 'headlamp';
  }
  // 舊存檔：鞋子以前穿在隨身物品（10/22 測試版是單一「下身」格 legs），現在有自己的「下身」格 → 搬到空著的下身格（都滿了就卸下）
  if (s.equipped && s.equipped.legs && equipState.owned[s.equipped.legs] && !Object.values(equipState.equipped).includes(s.equipped.legs)) equipState.equipped.legs1 = equipState.equipped.legs1 || s.equipped.legs;
  // 舊存檔：11/23 拿掉了「下身2」→ 下身空著就搬過去，不然卸下（新版裝備會自動放回背包，js/gear-v2.js 的 gearNormalize）
  if (s.equipped && s.equipped.legs2 && !equipState.equipped.legs1 && equipState.owned[gearTypeOf(s.equipped.legs2)]) equipState.equipped.legs1 = s.equipped.legs2;
  for (const k of ['acc1', 'acc2', 'acc3']) { const key = equipState.equipped[k], d = EQUIPMENT.find(e => e.id === gearTypeOf(key)); if (d && d.kind === 'legs') { if (!equipState.equipped.legs1) equipState.equipped.legs1 = key; equipState.equipped[k] = null; } }
  for (const slot of EQUIP_SLOTS) { const id = equipState.equipped[slot.id], d = id && EQUIPMENT.find(e => e.id === gearTypeOf(id)); if (d && !slot.kinds.includes(d.kind)) equipState.equipped[slot.id] = null; }
  if (s.scrapped && typeof s.scrapped === 'object') for (const k of Object.keys(s.scrapped)) if (WEAPON_UPGRADES[k] && k !== WS_KEEP_WEAPON) equipState.scrapped[k] = true;
  if (s.gearGone && typeof s.gearGone === 'object') for (const k of Object.keys(s.gearGone)) if (s.gearGone[k] && EQUIPMENT.some(e => e.id === k)) equipState.gearGone[k] = true;   // 連最後一件都分解掉的裝備種類
  if (s.weapons) for (const k of Object.keys(equipState.weapons)) if (Number.isFinite(s.weapons[k])) equipState.weapons[k] = Math.max(WEAPON_UPGRADES[k].field || WEAPON_UPGRADES[k].develop || equipState.scrapped[k] ? 0 : 1, Math.min(WEAPON_UPGRADES[k].levels.length, s.weapons[k] | 0));   // 後室撿的槍：0＝還沒拿到
  if (s.gunAmmo) for (const [k, a] of Object.entries(s.gunAmmo)) if (WEAPON_UPGRADES[k] && a) equipState.gunAmmo[k] = { mag: Math.max(0, a.mag | 0), reserve: Math.max(0, a.reserve | 0) };
  if (Number.isFinite(s.battery)) equipState.battery = Math.max(0, Math.min(100, s.battery));
  if (Number.isFinite(s.helmetBattery)) equipState.helmetBattery = Math.max(0, Math.min(100, s.helmetBattery));   // 照明頭盔的電量（舊存檔沒有＝滿電）
  if (s.bag && typeof s.bag === 'object') equipState.bag = { items: s.bag.items | 0 || 1, ammo: s.bag.ammo | 0 || 1 };   // 背包格數等級（js/backpack.js）
  if (s.magazine && typeof s.magazine === 'object') equipState.magazine = { lv: s.magazine.lv | 0 || 1, load: Array.isArray(s.magazine.load) ? s.magazine.load.filter(id => id === null || BULLETS[id]) : [],
    emptied: Array.isArray(s.magazine.emptied) ? s.magazine.emptied.filter(id => BULLETS[id]) : [] };   // 彈匣（js/magazine.js；emptied＝打完才拿掉、補回來要自動裝回的子彈）
  if (s.builds && typeof s.builds === 'object') for (const id of Object.keys(s.builds)) if (s.builds[id]) equipState.builds[id] = true;
  if (s.buildLv && typeof s.buildLv === 'object') for (const [id, lv] of Object.entries(s.buildLv)) if (lv > 1) equipState.buildLv[id] = lv | 0;   // 建築等級（js/build.js，開發工坊「開發建築物」升級）   // 開發好的建築（js/build.js）
  if (s.buildQuick && Array.isArray(s.buildQuick.ids)) equipState.buildQuick = { n: s.buildQuick.n | 0, ids: s.buildQuick.ids.map(id => typeof id === 'string' ? id : null) };
  if (s.loadout) for (const k of ['main', 'sub']) if (s.loadout[k] === null || s.loadout[k] === NO_GUN || WEAPON_UPGRADES[s.loadout[k]]) equipState.loadout[k] = s.loadout[k];
  // 手槍的子彈（js/flare.js 的 bulletState）：owned 拿到過哪幾種、n 剩幾發
  if (s.bullets && s.bullets.owned && s.bullets.n) {
    equipState.bullets = { owned: { flare: true }, n: {} };
    for (const id of Object.keys(BULLETS)) if (id !== 'pistol') {
      if (s.bullets.owned[id]) equipState.bullets.owned[id] = true;
      if (Number.isFinite(s.bullets.n[id])) equipState.bullets.n[id] = Math.max(0, s.bullets.n[id] | 0);   // 可以超過一組（彈藥包的格數另外算）
    }
  } else {   // 舊存檔：以前撿到的燃燒彈槍、麻醉槍＝拿到這種子彈，槍裡和備用的彈藥加起來；照明彈補滿
    equipState.bullets = { owned: { flare: true }, n: { flare: BULLETS.flare.max } };
    for (const id of ['incendiary', 'tranq']) if ((s.weapons && s.weapons[id] > 0) || (s.gunAmmo && s.gunAmmo[id])) {
      const a = (s.gunAmmo && s.gunAmmo[id]) || {};
      equipState.bullets.owned[id] = true; equipState.bullets.n[id] = Math.min(BULLETS[id].max, (a.mag | 0) + (a.reserve | 0));
    }
  }
} catch (_) {}
if (!equipState.bullets) equipState.bullets = { owned: { flare: true }, n: { flare: BULLETS.flare.max } };
for (const [k, w] of Object.entries(WEAPON_UPGRADES)) if (w.removed && (equipState.weapons[k] > 0 || equipState.gunAmmo[k])) {   // 刪掉的武器：等級、彈藥都清掉
  equipState.weapons[k] = 0; delete equipState.gunAmmo[k]; equipPurged = true;
}
// 測試用：解鎖所有槍、彈藥補滿（data/equipment.js 的 TEST_UNLOCK_ALL_GUNS）
if (typeof TEST_UNLOCK_ALL_GUNS !== 'undefined' && TEST_UNLOCK_ALL_GUNS) {
  for (const [id, w] of Object.entries(WEAPON_UPGRADES)) {
    if (w.removed || (w.field && !(equipState.weapons[id] > 0))) continue;   // 燃燒彈槍、麻醉槍：只能在置物櫃拿到，測試模式也不直接給；刪掉的武器不給
    if (!(equipState.weapons[id] > 0)) equipState.weapons[id] = 1;
    if (w.field) { const lv = w.levels[equipState.weapons[id] - 1]; equipState.gunAmmo[id] = { mag: id === 'tranq' ? lv.mag : 1, reserve: lv.reserve }; }
  }
  for (const id of Object.keys(BULLETS)) if (id !== 'pistol' && !BULLETS[id].removed) { equipState.bullets.owned[id] = true; equipState.bullets.n[id] = BULLETS[id].max; }
}
// ---- 武器：溫特一次拿一把槍（手槍或開發好的狙擊槍，data/equipment.js 的 PLAYER_GUNS），換的是子彈（js/flare.js）----
const WEAPON_SLOTS = [{ id: 'main', name: '武器' }];   // 背包、裝備箱左邊人物底下的武器格（在防具上面、置中）
const weaponHave = id => !!WEAPON_UPGRADES[id] && !WEAPON_UPGRADES[id].removed && (equipState.weapons[id] || 0) > 0;   // removed＝開發工坊編輯器刪掉的武器
function fixLoadout() {   // 拿著的槍沒有了（還沒開發、被編輯器刪掉）就換回手槍
  if (equipState.loadout.main !== NO_GUN && (!PLAYER_GUNS.includes(equipState.loadout.main) || !weaponHave(equipState.loadout.main))) equipState.loadout.main = 'pistol';
  equipState.loadout.sub = null;
}
// 現在拿著哪一把槍（'pistol'、'sniper'；卸下了＝NO_GUN）
const activeGunId = () => equipState.loadout.main || 'pistol';
// 玩家現在手上沒有武器（溫特把槍卸下了）：不能開槍，特殊子彈也不行。艾德林帶隊時用他自己的槍，不受影響
const playerUnarmed = () => PLAYER_CHARACTER === 'winter' && activeGunId() === NO_GUN;
const activeGunDef = () => WEAPON_UPGRADES[activeGunId()] || WEAPON_UPGRADES.pistol;
// 這把槍能不能用這種子彈：一般子彈一定可以；槍有寫 bullets 的，只能用清單裡的（狙擊槍）
function gunAllowsBullet(id, gun = activeGunId()) {
  const w = WEAPON_UPGRADES[gun]; return id === 'pistol' || !w || !Array.isArray(w.bullets) || w.bullets.includes(id);
}
// 槍的射擊手感：這把槍的 feel（data/equipment.js），沒寫的用 GUN_FEEL_DEFAULT
const gunFeelOf = def => ({ ...GUN_FEEL_DEFAULT, ...((def && def.feel) || {}) });
const gunFeel = () => gunFeelOf(PLAYER_CHARACTER === 'winter' ? activeGunDef() : WEAPON_UPGRADES.pistol);   // 艾德林帶隊時拿的是手槍
// 特殊子彈的射程（格）：狙擊槍打出去的變遠（feel.bulletRange 倍）
const gunBulletRange = cells => cells * (Number(gunFeel().bulletRange) || 1);
// 換槍（只能在裝備箱換，js/backpack.js 的 useGunFromChest）：基地裡馬上換好；戰鬥中要花 swap 秒（當成裝填，這段時間不能開槍）
function setActiveGun(id) {
  if (!PLAYER_GUNS.includes(id) || !weaponHave(id) || activeGunId() === id) return false;
  equipState.loadout.main = id; saveEquipment(); applyWeaponLevels();
  const p = typeof G !== 'undefined' && G && G.player, w = WEAPON_UPGRADES[id];
  if (p) {
    if (typeof MAP_SAFE !== 'undefined' && !MAP_SAFE && gunFeelOf(w).swap > 0) { p.ammo = 0; p.reloadT = p.reloadT0 = gunFeelOf(w).swap; }   // reloadT0：頭上進度條的全長
    else { p.ammo = PLAYER_ATK.mag; p.reloadT = 0; }
    p.bolt = null;   // 上一把槍還沒拉的槍機不用拉了
    if (!gunAllowsBullet(WEAPONS[p.weaponIndex || 0]?.id)) p.weaponIndex = 0;   // 新的槍不能用現在的子彈：換回一般子彈
    if (typeof updateAmmoHud === 'function') updateAmmoHud();
  }
  if (typeof sfx === 'function') sfx(id === 'sniper' ? 'boltSniper' : 'reload');
  return true;
}
// 卸下武器（只能在裝備箱）：手上沒有槍，裝填、拉槍機都取消
function takeOffGun() {
  if (activeGunId() === NO_GUN) return false;
  equipState.loadout.main = NO_GUN; saveEquipment(); applyWeaponLevels();
  const p = typeof G !== 'undefined' && G && G.player;
  if (p) { p.reloadT = 0; p.bolt = null; p.gunT = 0; updateAmmoHud(); }
  sfx('switch');
  return true;
}
fixLoadout();
if (equipPurged) saveEquipment();   // 刪掉的東西馬上從存檔清掉
const weaponInLoadout = id => equipState.loadout.main === id || equipState.loadout.sub === id;
function saveEquipment() { try { localStorage.setItem(EQUIP_STORE, JSON.stringify(equipState)); } catch (_) {} }
// 舊存檔的裝備換成道具：等背包讀完檔（js/save.js 的 loadGame）再放進去，只做一次
if (equipLegacyItems.length) window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  for (const id of equipLegacyItems) supplyInventory.set(id, (supplyInventory.get(id) || 0) + 1);
  saveEquipment(); if (typeof saveGame === 'function') saveGame();
  const names = equipLegacyItems.map(id => (itemById(id) || {}).name).filter(Boolean).join('、');
  setTimeout(() => { if (typeof systemNotice === 'function') systemNotice('「' + names + '」改成道具了，已經放進背包'); }, 1800);
}, 0));

const equipDef = id => { const t = gearTypeOf(id); return EQUIPMENT.find(e => e.id === t) || null; };   // 給裝備 id 或某一件的代號都可以
// 這一件現在幾級：新版＝這一件自己的等級（equipState.inst）；舊版＝這種裝備的等級（equipState.owned）
const gearKeyLv = key => { const d = equipDef(key); if (!d) return 0; return Math.max(1, Math.min(d.levels.length, (gearIsInst(key) ? equipState.inst[key] : equipState.owned[key]) | 0 || 1)); };
function gearSetKeyLv(key, lv) { if (gearIsInst(key)) equipState.inst[key] = lv; else equipState.owned[key] = lv; }
// 溫特身上穿的是哪一件（給裝備 id：找同一種的；給某一件的代號：就是那一件）
const wornKeyOf = id => Object.values(equipState.equipped).find(k => k && (k === id || (!gearIsInst(id) && gearTypeOf(k) === id))) || null;
const isEquipped = id => !!wornKeyOf(id);
// 有裝備的話回傳「身上那一件」這一級的數值，沒裝備就回傳 null
function equipLv(id) {
  const key = wornKeyOf(id); if (!key) return null;
  const def = equipDef(key); return def ? def.levels[gearKeyLv(key) - 1] : null;
}

// ---- 效果（其他程式呼叫）----
const equipVest = () => equipLv('vest_light') || equipLv('vest') || equipLv('vest_heavy');   // 三種防護背心（上身，只會穿一件）
// 艾德林帶隊（玩家操作的不是溫特）：溫特的防護背心、頭盔、跑鞋不算，改用他自己的防禦率、移動速度（技能樹、隊員裝備、出勤補給、守護祝福都算）
const leaderSpec = () => typeof PLAYER_CHARACTER !== 'undefined' && PLAYER_CHARACTER !== 'winter' ? TYPES[PLAYER_CHARACTER] || null : null;
const leaderDefense = () => { const s = leaderSpec(); return s ? Math.max(0, Math.min(.75, (s.defense || 0) + (typeof sortieBuff === 'function' && G && G.player ? sortieBuff(G.player, 'def') : 0))) : 0; };
const equipPlayerDamage = d => { if (leaderSpec()) return d * (1 - leaderDefense()) * (typeof foodGuardMul === 'function' ? foodGuardMul() : 1); const v = equipVest(), h = equipLv('helmet'); return d * (v ? 1 - v.guard : 1) * (h ? 1 - h.guard : 1) * (typeof foodGuardMul === 'function' ? foodGuardMul() : 1); };   // 防護背心、防護頭盔、烤虱目魚肚（js/food.js）：溫特受到的傷害
const equipFireMul = () => { const v = equipLv('fireboots'); return v ? 1 - v.fire : 1; };   // 防火鞋：火海燙傷（js/oil-barrels.js）
const equipAcidMul = () => { const v = equipLv('mask'), b = equipLv('acidboots'); return (v ? 1 - v.filter : 1) * (b ? 1 - b.corrode : 1); };   // 防腐鞋：一起減（可疊加）   // 防毒面具：腐蝕池、酸液的傷害
// 共感手環：這個人身上那只手環多降幾成負荷（沒戴＝0）。who＝'winter' 或隊員 id（新版裝備才有隊員穿的）
function braceletBoost(who) {
  if (!who) return 0;
  if (who === 'winter') { const v = equipLv('bracelet'); return (v && v.boost) || 0; }
  if (typeof GEAR_SYSTEM === 'undefined' || GEAR_SYSTEM !== 2 || typeof squadGearState === 'undefined') return 0;
  const key = ((squadGearState.equip || {})[who] || []).find(k => k && gearTypeOf(k) === 'bracelet'); if (!key) return 0;
  const d = equipDef(key), v = d && d.levels[gearKeyLv(key) - 1]; return (v && v.boost) || 0;
}
// 隊員身上某一種裝備的這一級數值（沒穿＝null）。who＝隊員 id，type＝裝備 id（新版裝備才有隊員穿的）
function squadEquipLv(who, type) {
  if (!who || typeof GEAR_SYSTEM === 'undefined' || GEAR_SYSTEM !== 2 || typeof squadGearState === 'undefined') return null;
  const key = ((squadGearState.equip || {})[who] || []).find(k => k && gearTypeOf(k) === type); if (!key) return null;
  const d = equipDef(key); return (d && d.levels[gearKeyLv(key) - 1]) || null;
}
// 防毒面具、防腐鞋（隊員穿）：這位隊員受到腐蝕池、酸液、毒液池的傷害倍率，兩件都穿就疊加（溫特自己的看 equipAcidMul）
const squadAcidMul = t => { const v = t && squadEquipLv(t.type, 'mask'), b = t && squadEquipLv(t.type, 'acidboots'); return (v && v.filter ? 1 - v.filter : 1) * (b && b.corrode ? 1 - b.corrode : 1); };
// 防火鞋（隊員穿）：這位隊員受到火海燙傷的倍率（溫特自己的看 equipFireMul；js/oil-barrels.js）
const squadFireMul = t => { const v = t && squadEquipLv(t.type, 'fireboots'); return v && v.fire ? 1 - v.fire : 1; };
// 疏導降負荷的倍率：嚮導（疏導的人）和哨兵（被疏導的人）身上的共感手環相加（溫特疏導、嚮導光環、嚮導技能都用這個）
const equipSootheMul = (guide, sentry) => 1 + braceletBoost(guide) + braceletBoost(sentry);
// 戰術手套：溫特的攻擊力（手槍、特殊子彈；艾德林帶隊時不算溫特的裝備）
const equipAtkMul = () => { if (leaderSpec()) return 1; const v = equipLv('gloves'); return v && v.atk ? 1 + v.atk : 1; };
// 戰術瞄準鏡：溫特的手槍射程多幾格（js/player-attack.js 的 playerGun；艾德林帶隊時不算溫特的裝備）
const equipRangeAdd = () => { if (leaderSpec()) return 0; const v = equipLv('scope'); return (v && v.winterRange) || 0; };
// 急救腰包：溫特每秒回復的 HP（js/game.js 的 updatePlayer）
const equipHpRegen = () => { if (leaderSpec()) return 0; const v = equipLv('pouch'); return (v && v.hpRegen) || 0; };
const equipSpeedMul = () => { const ls = leaderSpec(); if (ls) { const base = (CHARACTERS[PLAYER_CHARACTER].combat || {}).walkSpeed || ls.walkSpeed || 1; return (ls.walkSpeed || base) / base * adrenalineSpeedMul() * (typeof foodSpeedMul === 'function' ? foodSpeedMul() : 1); } const v = equipLv('sneakers'), b = equipVest(); return (v ? 1 + v.speed : 1) * (b && b.speed ? 1 + b.speed : 1) * adrenalineSpeedMul() * (typeof foodSpeedMul === 'function' ? foodSpeedMul() : 1); };   // 輕量跑鞋、輕型／重型防護背心、腎上腺素（道具）、香蕉／烤香蕉、鬧肚子（js/food.js）
// 降噪耳機＋手電筒亮著（黑暗恐懼）：理智下降的影響減少多少（最多減 90%）
const equipCalm = () => { const v = equipLv('earmuffs'), f = flashlightOn() ? equipLv('headlamp').fear : 0, h = helmetOn() ? equipLv('lamphelmet') : null; return Math.min(.9, (v ? v.calm : 0) + f + (h ? h.fear : 0)); };   // 照明頭盔也算（沒電就不算）
const flashlightOn = () => !!(equipLv('headlamp') && MAP_FIELD && equipState.battery > 0);   // 劇情地圖也有黑幕：手電筒照樣亮
// 照明頭盔（溫特戴的）：有電才亮。電量存在 equipState.helmetBattery（0～100，跟手電筒分開）
if (!Number.isFinite(equipState.helmetBattery)) equipState.helmetBattery = 100;
const helmetOn = () => !!(equipLv('lamphelmet') && MAP_FIELD && equipState.helmetBattery > 0);
// 溫特的照明頭盔一顆電池能用幾秒：同等級高亮度手電筒一顆電池的秒數 × 照明頭盔的 squadBattery%（預設 150；跟隊員同一個設定，開發工坊編輯器改）
function helmetBatterySeconds() {
  const key = equipState.equipped.head, lv = (key && gearKeyLv(key)) || 1;
  const f = equipDef('headlamp'), fl = f && (f.levels[lv - 1] || f.levels[0]);
  const h = equipDef('lamphelmet'), pct = h && typeof h.squadBattery === 'number' && h.squadBattery > 0 ? h.squadBattery : 150;
  return Math.max(1, ((fl && fl.battery) || 90) * pct / 100);
}
// 無線電：疏導距離（js/game.js）、急救距離（下面的 firstAid）、指派時隊員跑更快（js/sentry.js）；跟慣性導航記錄器一起帶：地圖上看得到隊員（js/tpad-map.js）
const equipTalkReach = () => { const v = equipLv('radio'); return v && !MAP_SAFE ? 1 + v.reach : 1; };
const equipAidReach = () => FIRST_AID.reach * CELL * equipTalkReach();   // 急救要站多近（px）
const aidArea = () => FIRST_AID.area * equipTalkReach();   // 急救包範圍補血幾格（無線電的「距離 +%」也讓範圍變大）
const equipRushMul = () => { const v = equipLv('radio'); return v && v.rush ? 1 + v.rush : 1; };
// 照明（js/lighting.js 的 getLights 呼叫，只有戰鬥區域）：
//   照明頭盔＝溫特身邊一小圈光；高亮度手電筒（有電時）＝朝滑鼠方向的扇形光，照得遠
function equipLight() {
  if (!MAP_FIELD || !G || !G.player) return [];
  const p = G.player, L = [], h = equipLv('lamphelmet'), v = equipLv('headlamp');
  // smooth：畫面上用平滑的形狀挖開黑幕（js/lighting.js），遊戲判定照樣用格子
  if (h && equipState.helmetBattery > 0) L.push({ x: p.x, y: p.y - 10, r: h.light, smooth: true, helmet: true });   // 頭盔沒電：不亮
  if (v && equipState.battery > 0) L.push({ x: p.x, y: p.y + FLASH_BEAM.dy, r: v.light, smooth: true, cone: { ang: flashlightAngle(), half: v.spread * Math.PI / 180 } });
  return L;
}
// 隊員戴的照明頭盔（新版裝備才有）：回傳隊員身上那一件的等級數值（照明半徑 light…），沒戴＝null。t＝地圖上的隊員
function squadHelmetLight(t) {
  const key = squadHelmetKey(t); if (!key) return null;
  const d = equipDef(key); return (d && (d.levels[gearKeyLv(key) - 1] || d.levels[0])) || null;
}
// 隊員身上那一頂照明頭盔的代號（例如 lamphelmet#3）；沒戴＝null
function squadHelmetKey(t) {
  if (!t || typeof GEAR_SYSTEM === 'undefined' || GEAR_SYSTEM !== 2 || typeof squadGearState === 'undefined') return null;
  return ((squadGearState.equip || {})[t.type] || []).find(k => k && gearTypeOf(k) === 'lamphelmet') || null;
}
// 隊員的頭盔光是溫特的幾倍：range 半徑、bright 亮度（照明頭盔的 squadRange、squadBright 是百分比；沒寫＝跟溫特一樣）
function squadLampMul() {
  const d = typeof equipDef === 'function' && equipDef('lamphelmet'), pct = v => (typeof v === 'number' && v >= 0 ? v : 100) / 100;
  return { range: pct(d && d.squadRange), bright: Math.min(1, pct(d && d.squadBright)) };
}
// 戴著照明頭盔的隊員身上的光（js/lighting.js 的 getLights 呼叫，只有戰鬥區域）：
// 跟溫特的照明頭盔一樣是一圈平滑的圓形光，跟著隊員走、照隊員所在的那一層。數值跟溫特共用 data/equipment.js 的同一份
function squadEquipLights() {
  if (!MAP_FIELD || !G || !G.towers) return [];
  const L = [];
  for (const t of G.towers) {
    if (!(t.hp > 0) || t.eatenBy || t.hidden) continue;   // 倒下、被吃掉、藏起來的隊員不發光
    const h = squadHelmetLight(t); if (!h) continue;
    if (typeof squadHelmetLit === 'function' && !squadHelmetLit(t)) continue;   // 電池用完了：不亮（js/squad-battery.js）
    // 比溫特弱一點：半徑、亮度照照明頭盔的 squadRange、squadBright（幾 %；data/equipment.js，開發工坊編輯器可改）打折
    // intensity＝遊戲判定的亮度，bright＝畫面的亮度
    const k = squadLampMul();
    L.push({ x: Math.round(t.x), y: Math.round(t.y - 10), r: h.light * k.range, intensity: k.bright, bright: k.bright, smooth: true, helmet: true, squad: t, floor: typeof actorFloor === 'function' ? actorFloor(t) : 1 });
  }
  return L;
}
// 這一幀所有「平滑畫法」的裝備燈：溫特的頭燈、手電筒＋隊員的頭盔光（隊員的光從這一幀的光源清單 lightsCache 拿，不重找一次）
// storyBeam＝回憶劇情裡角色拿的手電筒（js/story-kai.js 的 flashlightSources）：holder＝拿手電筒的人站在哪（光暈、身體遮罩照這個人畫，不是溫特）
const allEquipLights = () => equipLight().concat(typeof lightsCache !== 'undefined' ? lightsCache.filter(l => l.squad || l.storyBeam) : []);
const beamHolder = l => l.holder || (G && G.player);   // 這道光束是誰拿著的（沒寫＝溫特）
// 手電筒光束的外觀：dy＝起點在溫特腳底往上／下幾像素（手的高度）；r0＝起點離手多遠（圓弧，不是尖角）；
// body＝溫特身體的範圍（橢圓：中心往上 cy、半寬 rx、半高 ry；soft＝柔邊往外延伸幾倍），暖黃色那層在這裡慢慢淡掉，不會壓在溫特身上
// color＝光的顏色（偏暖黃）、alpha＝暖黃色那層多濃、reveal＝把黑幕掀開多少（1＝全亮）
// edge＝兩側淡出的寬度（弧度，越大邊緣越柔）、fadeIn＝起點從暗到亮的距離、falloff＝越遠越淡的速度（越大越快暗）
// halo＝溫特身邊的小光暈半徑（像素；要比照明頭盔的光圈小）、haloTall＝光暈上下拉長幾倍（1＝正圓）
// 照明頭盔的圓形光（畫面）：size＝畫出來的半徑是照明半徑的幾倍（外圈柔邊會比較暗，所以畫大一點看起來才一樣大）、core＝中間全亮的部分佔多少
const HELMET_LIGHT = { size: 1.4, core: .2 };
const FLASH_BEAM = { dy: 2, r0: 16, body: { cy: -16, rx: 17, ry: 30, soft: 3 }, color: [255, 228, 160], alpha: .3, reveal: .95, edge: .22, fadeIn: 30, falloff: 1.1, halo: 34, haloTall: 1.2 };
// 手電筒照的方向：滑鼠在遊戲畫面上就朝滑鼠，不然朝溫特面向的方向
function flashlightAngle() {
  const p = G.player;
  if (aimClient && typeof clientToWorld === 'function') { const a = clientToWorld(aimClient.x, aimClient.y); if (Math.hypot(a.x - p.x, a.y - p.y) > 8) return Math.atan2(a.y - (p.y + FLASH_BEAM.dy), a.x - p.x); }
  return { left: Math.PI, right: 0, back: -Math.PI / 2, front: Math.PI / 2 }[p.dir] ?? Math.PI / 2;
}
// 光束圖（朝右，亮度 0～1）：每個像素用平滑曲線算，兩側、起點、遠處都自然淡出；只在大小或角度變了才重算
let flashBeamTex = null;
function flashBeamTexture(R, half, r0) {
  const key = [R, half, r0, FLASH_BEAM.edge, FLASH_BEAM.fadeIn, FLASH_BEAM.falloff, FLASH_BEAM.color].join();
  if (flashBeamTex && flashBeamTex.key === key) return flashBeamTex.canvas;
  const outer = half + FLASH_BEAM.edge, W = Math.ceil(R), H = Math.ceil(2 * R * Math.sin(Math.min(outer, Math.PI / 2))) + 2;
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H;
  const c2 = cv2.getContext('2d'), img = c2.createImageData(W, H), d = img.data;
  const [cr, cg, cb] = FLASH_BEAM.color, smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5, dy = y + .5 - H / 2, dist = Math.hypot(dx, dy); if (dist > R) continue;
    const a = Math.abs(Math.atan2(dy, dx));
    const side = smooth((outer - a) / (FLASH_BEAM.edge * 2));                 // 兩側：從邊緣往裡慢慢變亮
    const start = smooth((dist - r0) / FLASH_BEAM.fadeIn);                     // 起點：圓弧狀，從暗慢慢變亮
    const fall = Math.pow(1 - dist / R, FLASH_BEAM.falloff);                   // 越遠越淡
    const k = side * start * fall; if (k <= 0) continue;
    const i = (y * W + x) * 4; d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; d[i + 3] = Math.round(Math.min(1, k) * 255);
  }
  c2.putImageData(img, 0, 0);
  flashBeamTex = { key, canvas: cv2 };
  return cv2;
}
// 這一幀溫特身上的燈（畫面範圍大小的一張圖）：頭燈的圓形光、手電筒的光束＋身邊小光暈，再用 mask（照得到的格子）把牆後面去掉。
// js/lighting.js 的 drawDarkness 拿它把黑幕挖開；回傳 null＝頭燈、手電筒都沒有
const beamLayer = { cv: document.createElement('canvas'), mask: document.createElement('canvas') };
function flashlightBeamLayer(mask) {
  const lights = allEquipLights(), cones = lights.filter(x => x.cone && !x.squad), helmets = lights.filter(x => x.helmet);
  if (!cones.length && !helmets.length) return null;
  const x0 = Math.floor(cam.x) - 2, y0 = Math.floor(cam.y) - 2, W = Math.ceil(viewW()) + 4, H = Math.ceil(viewH()) + 4;
  const cv2 = beamLayer.cv; if (cv2.width !== W || cv2.height !== H) { cv2.width = W; cv2.height = H; }
  const c2 = cv2.getContext('2d');
  c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, W, H);
  c2.translate(-x0, -y0);
  const [cr, cg, cb] = FLASH_BEAM.color, col = a => 'rgba(' + cr + ',' + cg + ',' + cb + ',' + a + ')';
  // 頭燈（溫特和隊員的照明頭盔）：平滑的圓形光（中間全亮，外圈慢慢淡掉）
  for (const helmet of helmets) {
    const hr = helmet.r * HELMET_LIGHT.size, g = c2.createRadialGradient(helmet.x, helmet.y, 0, helmet.x, helmet.y, hr), b = helmet.bright ?? 1;   // b：隊員的光比較暗
    g.addColorStop(0, col(b)); g.addColorStop(HELMET_LIGHT.core, col(.92 * b)); g.addColorStop(.75, col(.35 * b)); g.addColorStop(1, col(0));
    c2.fillStyle = g; c2.beginPath(); c2.arc(helmet.x, helmet.y, hr, 0, Math.PI * 2); c2.fill();
  }
  for (const l of cones) { const p = beamHolder(l); if (p) drawFlashlightShape(c2, l, p, col); }   // 遊戲裡只有溫特一道；回憶劇情可能好幾個人一起拿
  // 牆後面不亮：照得到的格子（一格一像素）平滑放大後，只留重疊的部分
  const m = beamLayer.mask; if (m.width !== COLS || m.height !== ROWS) { m.width = COLS; m.height = ROWS; }
  const mc = m.getContext('2d'), mi = mc.createImageData(COLS, ROWS);
  for (let i = 0; i < mask.length; i++) mi.data[i * 4 + 3] = mask[i] > 0 ? 255 : 0;
  mc.putImageData(mi, 0, 0);
  c2.globalCompositeOperation = 'destination-in'; c2.imageSmoothingEnabled = true;
  c2.drawImage(m, OX, OY, COLS * CELL, ROWS * CELL);
  return { cv: cv2, x: x0, y: y0 };
}
// 手電筒：身邊的直橢圓小光暈＋光束
function drawFlashlightShape(c2, l, p, col) {
  const { ang, half } = l.cone, R = l.r * .95;
  const hx = p.x, hy = p.y + FLASH_BEAM.body.cy, hr = FLASH_BEAM.halo;
  const g = c2.createRadialGradient(hx, hy, 0, hx, hy, hr);
  g.addColorStop(0, col(.85)); g.addColorStop(.55, col(.45)); g.addColorStop(1, col(0));
  c2.save(); c2.translate(hx, hy); c2.scale(1, FLASH_BEAM.haloTall); c2.translate(-hx, -hy);   // 拉長成直的橢圓（包住整個人）
  c2.fillStyle = g; c2.beginPath(); c2.arc(hx, hy, hr, 0, Math.PI * 2); c2.fill(); c2.restore();
  // 光束
  const tex = flashBeamTexture(R, half, FLASH_BEAM.r0);
  c2.save(); c2.translate(l.x, l.y); c2.rotate(ang); c2.drawImage(tex, 0, -tex.height / 2); c2.restore();
}
// 頭燈、手電筒在 (x, y) 的畫面亮度（0～1），跟 flashlightBeamLayer 畫出來的形狀一樣；牆後面（beamMask 沒標到的格子）是 0
function equipLightAt(x, y) {
  const lights = allEquipLights(); if (!lights.length || typeof beamMask === 'undefined') return 0;
  const [c, r] = cellAt(x, y); if (!inGrid(c, r) || !beamMask[r * COLS + c]) return 0;
  let k = 0;
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  for (const l of lights) {
    if (l.helmet) {
      const t = Math.hypot(x - l.x, y - l.y) / (l.r * HELMET_LIGHT.size);
      k = Math.max(k, (l.bright ?? 1) * (t >= 1 ? 0 : t <= HELMET_LIGHT.core ? 1 : 1 - (t - HELMET_LIGHT.core) / (1 - HELMET_LIGHT.core)));
    } else if (l.cone) {
      const p = beamHolder(l); if (!p) continue;
      const hx = p.x, hy = p.y + FLASH_BEAM.body.cy;
      const ht = Math.hypot((x - hx) / FLASH_BEAM.halo, (y - hy) / (FLASH_BEAM.halo * FLASH_BEAM.haloTall));
      if (ht < 1) k = Math.max(k, .85 * (1 - ht));
      const R = l.r * .95, dx = x - l.x, dy = y - l.y, dist = Math.hypot(dx, dy); if (dist > R) continue;
      let a = Math.abs(Math.atan2(dy, dx) - l.cone.ang); if (a > Math.PI) a = 2 * Math.PI - a;
      const outer = l.cone.half + FLASH_BEAM.edge;
      k = Math.max(k, smooth((outer - a) / (FLASH_BEAM.edge * 2)) * smooth((dist - FLASH_BEAM.r0) / FLASH_BEAM.fadeIn) * Math.pow(1 - dist / R, FLASH_BEAM.falloff));
    }
  }
  return k * FLASH_BEAM.reveal;
}
// 暖黃色那層：疊在黑幕上面。溫特身體那塊用「漸層」慢慢淡掉（不是一刀剪掉），才不會看到一圈硬邊
const beamTint = document.createElement('canvas');
function drawFlashlightBeam(ctx, beam) {
  if (!beam) return;
  const b = FLASH_BEAM.body, W = beam.cv.width, H = beam.cv.height;
  if (beamTint.width !== W || beamTint.height !== H) { beamTint.width = W; beamTint.height = H; }
  const t = beamTint.getContext('2d');
  t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H);
  t.drawImage(beam.cv, 0, 0);
  // 身體：橢圓形的柔邊遮罩（中間全挖、往外慢慢恢復），用圓形漸層再壓扁成橢圓
  // 遊戲裡是溫特；回憶劇情裡是每個拿手電筒的人（js/story-kai.js）
  const bodies = (G && G.player ? [G.player] : []).concat(allEquipLights().filter(l => l.storyBeam && l.holder).map(l => l.holder));
  t.globalCompositeOperation = 'destination-out';
  const R = b.rx * b.soft;
  for (const p of bodies) {
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.translate(p.x - beam.x, p.y + b.cy - beam.y); t.scale(1, b.ry / b.rx);
    const g = t.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = g; t.beginPath(); t.arc(0, 0, R, 0, Math.PI * 2); t.fill();
  }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = FLASH_BEAM.alpha;
  ctx.drawImage(beamTint, beam.x, beam.y);
  ctx.restore();
}
// 武器等級套到實際數值（手槍：傷害、彈匣、裝填；照明彈槍：照明秒數、持有上限）
let PLAYER_ATK_BASE = null;   // 溫特角色資料原本的槍數值（第一次套用前先記下來）
function applyWeaponLevels() {
  // 開發工坊編輯器刪掉的槍是 0 級（沒有）：數值先用 Lv1 的，反正拿不到、用不到
  const lvOf = id => WEAPON_UPGRADES[id].levels[Math.max(1, equipState.weapons[id] || 0) - 1];
  // 拿著哪把槍就套哪把的數值；沒寫的（手槍沒有射程、每發間隔…）用溫特角色資料原本的（data/characters.js 的 playerAttack）
  const gid = activeGunId(), w = WEAPON_UPGRADES[gid] || WEAPON_UPGRADES.pistol, p = lvOf(WEAPON_UPGRADES[gid] ? gid : 'pistol');
  if (typeof PLAYER_ATK !== 'undefined') {
    const base = PLAYER_ATK_BASE || (PLAYER_ATK_BASE = { ...PLAYER_ATK });
    PLAYER_ATK.gun = gid;
    PLAYER_ATK.dmg = p.dmg; PLAYER_ATK.mag = p.mag; PLAYER_ATK.reloadTime = p.reload; PLAYER_ATK.double = (Number(p.double) || 0) / 100;   // double：快速射擊的連發機率
    PLAYER_ATK.range = Number(p.shotRange) || base.range;
    PLAYER_ATK.rate = Number(p.gap) > 0 ? 1 / p.gap : base.rate;   // gap：每發間隔（秒）→ 一秒幾發
    const f = w.feel || {};   // 瞄準範圍、吸引怪物：槍的 feel 沒寫＝角色資料頁的
    PLAYER_ATK.cone = Number.isFinite(f.cone) ? f.cone : base.cone;
    PLAYER_ATK.aggro = Number.isFinite(f.aggro) ? f.aggro : base.aggro;
    PLAYER_ATK.pierce = Math.max(0, Number(p.pierce) || 0);   // 穿透幾隻
    PLAYER_ATK.pierceDrop = Math.min(1, Math.max(0, (Number(p.pierceDrop) || 0) / 100));   // 穿透時後面每一隻的傷害再少幾成（js/player-attack.js 的 gunHitEnemy）
    PLAYER_ATK.crit = Number(p.crit) > 0 ? Number(p.crit) / 100 : null;   // 爆擊率（狙擊槍，每級不同）；null＝溫特原本的（js/combat-feel.js 的 CRIT.player）
  }
  if (typeof FLARE !== 'undefined') { FLARE.burn = BULLETS.flare.shine; FLARE.reserveMax = BULLETS.flare.max; }   // 照明彈：固定，不會升級（data/equipment.js 的 BULLETS）
}

// ---- 道具：背包裡有幾個、用掉一個 ----
const itemCount = id => supplyInventory.get(id) || 0;
function consumeItem(id) { const n = itemCount(id); if (n <= 1) supplyInventory.delete(id); else supplyInventory.set(id, n - 1); if (typeof backpackOpen !== 'undefined' && backpackOpen) renderBackpack(); }
// ---- 腎上腺素（道具，J）----
const adrenaline = { until: 0, sideUntil: 0 };
const nowSec = () => performance.now() / 1000;
const adrenalineActive = () => nowSec() < adrenaline.until;
function adrenalineSpeedMul() {
  const t = nowSec();
  if (t < adrenaline.until) return 1 + ADRENALINE.speed;
  if (t < adrenaline.sideUntil) return 1 - ADRENALINE.slow;   // 藥效退了：副作用變慢
  return 1;
}
function useAdrenaline() {
  if (!G?.player || G.player.hp <= 0) return;
  if (itemCount('adrenaline') <= 0) { sfx('error'); flash('沒有腎上腺素了', G.player.x, G.player.y - 54, '#c9d3dc'); return; }
  if (MAP_SAFE) { sfx('error'); flash('戰鬥中才能用', G.player.x, G.player.y - 54, '#c9d3dc'); return; }
  const t = nowSec();
  if (adrenalineActive()) { sfx('error'); flash('還在生效', G.player.x, G.player.y - 54, '#c9d3dc'); return; }
  consumeItem('adrenaline');
  adrenaline.until = t + ADRENALINE.dur; adrenaline.sideUntil = adrenaline.until + ADRENALINE.side;
  flash('💉 腎上腺素！', G.player.x, G.player.y - 54, '#ff8a8a', 1.4); sfx('soothe');
  G.effects.push({ ring: true, x: G.player.x, y: G.player.y, r: 6, r2: 40, life: .35, life0: .35, color: '#ff8a8a' });
}
// ---- 眼藥水（道具）：一段時間內黑幕變淡（EYE_DROPS 在 data/equipment.js；js/lighting.js 問 currentDarkness）----
const eyeDrops = { until: 0 };
const eyeDropsActive = () => nowSec() < eyeDrops.until;
const currentDarkness = () => eyeDropsActive() ? Math.min(LIGHT.darkness, EYE_DROPS.darkness) : LIGHT.darkness;
function useEyeDrops() {
  if (!G?.player || G.player.hp <= 0) return;
  const say = (t, c = '#c9d3dc') => flash(t, G.player.x, G.player.y - 54, c);
  if (itemCount('eye-drops') <= 0) { sfx('error'); say('沒有眼藥水了'); return; }
  if (MAP_SAFE) { sfx('error'); say('戰鬥中才能用'); return; }
  if (eyeDropsActive()) { sfx('error'); say('還在生效'); return; }
  consumeItem('eye-drops');
  eyeDrops.until = nowSec() + EYE_DROPS.dur;
  say('👁️ 眼前清楚多了', '#9fe3ff'); sfx('soothe');
  systemNotice('點了眼藥水：' + Math.round(EYE_DROPS.dur / 60) + ' 分鐘內看得清楚地圖（暗處一樣會被微笑者咬）');
}
// ---- 工具箱（道具）：像幫隊友急救一樣，走到建築旁邊才修得了 ----
// ・身上有工具箱、旁邊 TOOLBOX.radius 格內有受損的建築（營地、溫特蓋的建築）時，建築上方出現「R 修理」，受損的建築外面有綠色虛線框。
// ・按 R（或快捷欄、背包的「使用」）＝站著修 TOOLBOX.time 秒，進度條跑完才修好：範圍內每個受損的建築各修好最大 HP 的 TOOLBOX.repair，用掉一個工具箱。
//   修到一半按移動鍵＝中斷，不消耗（js/channel-actions.js）。
// ・R 平常是手動裝填彈匣（js/game.js）；有「R 修理」提示時 R 改成修理。
// ・地雷不算；地圖上本來就有的障礙物、礦石、被打壞（HP 歸零）的也不修。數值都在 data/equipment.js 的 TOOLBOX。
// ・營地 HP 已經滿了還用工具箱＝「加固」：營地的 HP 上限和 HP 一起 +TOOLBOX.baseAdd，最多加到 TOOLBOX.baseMax（提示字變成「R 加固營地」）。
const toolboxRepairable = o => (o.isBase || (o.playerBuilt && !o.trap)) && o.hp > 0 && o.maxhp > 0 && o.hp < o.maxhp;
const toolboxReinforcable = o => o.isBase && o.hp > 0 && o.maxhp > 0 && o.hp >= o.maxhp && TOOLBOX.baseAdd > 0 && o.maxhp < (TOOLBOX.baseMax || 0);
const toolboxCanUse = o => toolboxRepairable(o) || toolboxReinforcable(o);
const toolboxRect = o => ({ x: o.artX ?? OX + o.c * CELL, y: o.artY ?? OY + o.r * CELL, w: (o.w || 1) * CELL, h: (o.h || 1) * CELL });   // artX／artY：基地本體照圖的位置（微調過也對齊）
// 溫特到建築最近的那一點有多遠（px）：大建築站在任何一邊都算得到
function toolboxDist(o, p) {
  const r = toolboxRect(o), dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w)), dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
  return Math.hypot(dx, dy);
}
// 溫特身邊 TOOLBOX.radius 格內、受損的建築＋可以加固的營地（近的排前面）
function toolboxTargets() {
  const p = G && G.player; if (!p) return [];
  const reach = TOOLBOX.radius * CELL;
  return G.obstacles.filter(toolboxCanUse).map(o => ({ o, d: toolboxDist(o, p) })).filter(x => x.d <= reach).sort((a, b) => a.d - b.d).map(x => x.o);
}
let toolboxChannel = null;
// 現在可以按 R 修理嗎：回傳要修的建築清單（不行就回傳 null）
function repairKeyTargets() {
  const p = G && G.player;
  if (!p || p.hp <= 0 || p.sitting || MAP_SAFE || G.over || !G.running || toolboxChannel || itemCount('toolbox') <= 0) return null;
  if (typeof playerChannel !== 'undefined' && playerChannel) return null;   // 正在急救、疏導…
  const list = toolboxTargets();
  return list.length ? list : null;
}
// 快捷欄、背包的「使用」也走這裡（附近沒有可修的就提示）
function useToolbox() {
  if (!G?.player || G.player.hp <= 0) return;
  const p = G.player, say = (t, c = '#c9d3dc') => flash(t, p.x, p.y - 54, c);
  if (itemCount('toolbox') <= 0) { sfx('error'); say('沒有工具箱了'); return; }
  if (MAP_SAFE) { sfx('error'); say('戰鬥中才能用'); return; }
  if (toolboxChannel) return;
  if (!toolboxTargets().length) { sfx('error'); say('附近 ' + TOOLBOX.radius + ' 格內沒有損壞的建築（營地 HP 上限最多加固到 ' + TOOLBOX.baseMax + '）'); return; }
  startToolboxRepair();
}
function startToolboxRepair() {
  if (!repairKeyTargets()) return false;
  toolboxChannel = startChannel({ kind: 'toolbox', total: TOOLBOX.time, target: null, label: '修理中', color: '#7ee0c0',
    onDone: finishToolboxRepair, onCancel: () => { toolboxChannel = null; } });
  if (toolboxChannel) sfx('place');
  return !!toolboxChannel;
}
function finishToolboxRepair() {
  toolboxChannel = null;
  const list = toolboxTargets();   // 修好那一刻還在範圍內、還沒修好的
  if (!list.length || itemCount('toolbox') <= 0) return;
  consumeItem('toolbox');
  let fixed = 0, reinforced = null;
  for (const o of list) {
    const cx = (o.artX ?? OX + o.c * CELL) + (o.w || 1) * CELL / 2, cy = (o.artY ?? OY + o.r * CELL) + (o.h || 1) * CELL / 2;
    if (toolboxReinforcable(o)) {   // 營地滿血：加固，HP 上限和 HP 一起加
      const add = Math.min(TOOLBOX.baseAdd, TOOLBOX.baseMax - o.maxhp);
      o.maxhp += add; o.hp += add; reinforced = o;
      flash('🔧 營地 HP 上限 +' + add + '（' + o.maxhp + ' / ' + TOOLBOX.baseMax + '）', cx, cy - (o.h || 1) * CELL / 2 - 10, '#ffd27a', 2);
    } else {
      const full = Math.round(o.maxhp * TOOLBOX.repair), add = Math.min(o.maxhp - o.hp, full);
      o.hp += add; fixed++;
      // 營地只扣一點點血：用不完的修理量有 TOOLBOX.overflow 成變成加固（上限和 HP 一起加，不超過 baseAdd、baseMax）
      const extra = o.isBase ? Math.max(0, Math.min(Math.round((full - add) * (TOOLBOX.overflow || 0)), TOOLBOX.baseAdd || 0, (TOOLBOX.baseMax || 0) - o.maxhp)) : 0;
      if (extra > 0) { o.maxhp += extra; o.hp += extra; reinforced = o; }
      flash('🔧 +' + (add + extra) + (extra > 0 ? '（HP 上限 +' + extra + '）' : ''), cx, cy - (o.h || 1) * CELL / 2 - 10, extra > 0 ? '#ffd27a' : '#7ee0c0', extra > 0 ? 2 : 1.6);
    }
    G.effects.push({ ring: true, x: cx, y: cy, r: 8, r2: Math.max(o.w || 1, o.h || 1) * CELL * .7, life: .5, life0: .5, color: '#7ee0c0' });
  }
  flash(fixed ? '🔧 修好了 ' + fixed + ' 個建築' + (reinforced ? '，營地加固了' : '') : '🔧 營地加固了', G.player.x, G.player.y - 54, '#7ee0c0'); sfx('soothe');
  if (typeof updateHUD === 'function') updateHUD();
}
// 提示（js/render.js 的互動提示呼叫）：要修的建築外面畫綠色虛線框，最近那個上方出現「R 修理」
function drawRepairPrompt() {
  const list = repairKeyTargets(); if (!list) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(126,224,192,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
  for (const o of list) { const r = toolboxRect(o); ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
  ctx.setLineDash([]);
  const r = toolboxRect(list[0]), top = Math.min(r.y, list[0].artY ?? r.y);
  const label = list.every(toolboxReinforcable) ? '加固營地' : list.length > 1 ? '修理（' + list.length + ' 個）' : '修理', key = 'R', boxH = 20;   // 全部都是滿血的營地：加固
  ctx.textBaseline = 'alphabetic'; ctx.font = 'bold 10px sans-serif';
  const kw = ctx.measureText(key).width + 8 + 4;
  ctx.font = 'bold 13px sans-serif';
  const lw = ctx.measureText(label).width, boxW = kw + lw + 14, p = G.player;
  // 營地這種很大的建築：提示不放在正上方（可能在畫面外），改放在靠溫特那一側、最多在溫特頭上一點
  const cx = Math.max(r.x + boxW / 2, Math.min(r.x + r.w - boxW / 2, p.x)), topY = Math.max(top, p.y - 80);
  const x = Math.round(cx - boxW / 2), y = Math.round(topY - boxH - 6), left = cx - (kw + lw) / 2;
  ctx.fillStyle = 'rgba(12,16,22,.9)'; roundRect(x, y, boxW, boxH, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(126,224,192,.7)'; ctx.lineWidth = 1.5; roundRect(x, y, boxW, boxH, 6); ctx.stroke();
  ctx.font = 'bold 10px sans-serif';   // 按鍵小框（跟隊員頭上的「F 急救」同一種樣子）
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(left, y + 4, kw - 4, boxH - 8, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; roundRect(left, y + 4, kw - 4, boxH - 8, 3); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(key, left + (kw - 4) / 2, y + 14);
  ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#e6ebf2'; ctx.textAlign = 'left'; ctx.fillText(label, left + kw, y + 15);
  ctx.restore();
}
// ---- 急救包（道具，快捷鍵 1／背包「使用」）：11-29 跟醫療包合併，改成範圍補血 ----
// ・用了之後溫特站著不動 FIRST_AID.time 秒（頭上進度條），跑完時「溫特身邊 FIRST_AID.area 格內（戴無線電再乘上它的距離加成，aidArea）」受傷的人每人補 FIRST_AID.heal HP，溫特自己也算。
// ・不用選隊員：附近（含自己）有人受傷就能用；都沒受傷：提示「附近沒有人受傷」，不會用掉。
// ・走到受傷的隊員旁邊按 F 也一樣是範圍補血。
// ・一次只用掉一個急救包，補到幾個人都一樣。
// ・異質急救包（anomaly-firstaid）：救回倒下的隊員（一次一位，要站在他旁邊 FIRST_AID.reach 格內，HP 變 FIRST_AID.reviveHp）。
//   在背包按「使用」／快捷鍵：救最近的那位倒下的隊員；或走到倒下的隊員旁邊按 F。
// ・以前「按 H 選隊員頭像」的選擇模式已經不會再打開（firstAid.picking 一直是 false），相關畫面程式先留著。
const firstAid = { channel: null, picking: false, hover: null };
const aidKits = () => itemCount('firstaid') + itemCount('anomaly-firstaid');
const aidKitFor = t => (t.hp <= 0 ? 'anomaly-firstaid' : 'firstaid');   // 這位隊員要用哪一種急救包
const aidUsableOn = t => !!t && (t.hp <= 0 ? itemCount('anomaly-firstaid') > 0 : t.hp < t.maxhp && itemCount('firstaid') > 0);
const aidHurt = o => o.hp > 0 && o.hp < o.maxhp && !(typeof hospitalResting === 'function' && hospitalResting(o));   // 需要補血的人（住院中的不算）
// 現在用急救包會補到誰（溫特自己＋身邊 FIRST_AID.area 格內受傷的隊員）
const aidAreaTargets = () => !G || !G.player ? [] : typeof careTargets === 'function' ? careTargets(null, aidHurt, true, aidArea()) : (aidHurt(G.player) ? [G.player] : []);
// 背包「使用」、快捷鍵：kit＝用哪一種（沒寫＝一般急救包）
function useFirstAid(kit) {
  if (!G?.player || G.player.hp <= 0 || firstAid.channel) return;
  if (kit === 'anomaly-firstaid') { reviveNearest(); return; }
  startAreaFirstAid();
}
// 範圍補血：開始站著包紮
function startAreaFirstAid() {
  const p = G && G.player;
  if (!p || p.hp <= 0 || firstAid.channel) return false;
  if (typeof playerChannel !== 'undefined' && playerChannel) return false;   // 正在做別的事
  if (itemCount('firstaid') <= 0) { sfx('error'); flash('沒有急救包了', p.x, p.y - 54, '#c9d3dc'); return false; }
  if (!aidAreaTargets().length) { showFirstAidTip('附近沒有人受傷'); return false; }
  const v = FIRST_AID;
  firstAid.channel = startChannel({ kind: 'firstaid', total: careStyle().aidSec || v.time * careStyle().time,   /* 秒數：data/balance.js 的 CARE_STYLE（溫特 aidSec＝固定秒數） */ target: p, heal: Math.round(v.heal * careStyle().amount), selfHeal: Math.round((v.selfHeal || v.heal) * careStyle().amount), kit: 'firstaid', label: '急救中', color: '#79dbad',
    onTick: dt => { if (typeof spawnSootheMotes === 'function') spawnSootheMotes([p], [121, 219, 173], dt, firstAid); },   // 包紮期間：溫特身邊飄綠色小光點
    onDone: finishAreaFirstAid, onCancel: () => { firstAid.channel = null; if (SFX.fadeOut) SFX.fadeOut('first-aid-start', .3); } });
  if (firstAid.channel) SFX.play('aidStart', 1, 'first-aid-start');   // 開始急救：「補血」音效；急救完成時播「疏導」
  return !!firstAid.channel;
}
function finishAreaFirstAid() {
  const c = firstAid.channel; firstAid.channel = null; if (!c || !G || !G.player) return;
  const list = aidAreaTargets();
  if (!list.length) { showFirstAidTip('附近沒有人受傷'); return; }   // 包紮完大家都已經滿血了：不用掉
  if (itemCount('firstaid') <= 0) return;
  consumeItem('firstaid');
  if (typeof achieveOnSupply === 'function') achieveOnSupply({ id: 'firstaid' });   // 成就：一場戰鬥用了幾個急救包
  if (typeof battleStatAdd === 'function') battleStatAdd(PLAYER_CHARACTER, 'heal');   // 戰績：補血一次（js/tpad-battle-log.js）
  for (const o of list) {
    const amt = o === G.player ? c.selfHeal : c.heal;   // 溫特自己補 FIRST_AID.selfHeal、隊員補 FIRST_AID.heal
    const before = o.hp; o.hp = Math.min(o.maxhp, o.hp + amt);
    if (o.hp - before >= 1) flash('+' + Math.round(o.hp - before) + ' HP', o.x, o.y - 50, '#79dbad', 1.6);
    for (let i = 0; i < 5; i++) G.effects.push({ ember: true, x: o.x + (Math.random() - .5) * 26, y: o.y - 10, vx: 0, vy: -40 - Math.random() * 30, r: 2, life: .7, life0: .7, color: '#9ff0c0' });
  }
  if (typeof spawnSootheCast === 'function') spawnSootheCast(G.player, [121, 219, 173], Math.max(careStyle().area || 0, aidArea()) * CELL);   // 腳下的綠色光圈：看得出補到多大範圍
  sfx('soothe'); if (typeof updateHUD === 'function') updateHUD();
}
// 異質急救包：救最近的那位倒下的隊員
function reviveNearest() {
  const p = G.player;
  if (itemCount('anomaly-firstaid') <= 0) { sfx('error'); flash('沒有異質急救包了', p.x, p.y - 54, '#c9d3dc'); return; }
  const down = (G.towers || []).filter(t => t.hp <= 0 && !t.reviveFx).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (!down) { showFirstAidTip('沒有倒下的隊員'); return; }
  firstAidOn(down);
}
function cancelFirstAidPick() {
  if (!firstAid.picking) return;
  firstAid.picking = false; firstAid.hover = null;
  refreshFirstAidPick();
}
function refreshFirstAidPick() {   // 下方按鈕、左上角隊員欄跟著更新
  gearQuickKey = ''; renderGearQuick();
  if (typeof applySquadCollapse === 'function') applySquadCollapse();   // 隊員欄收起來時：選隊員的期間先展開
  if (typeof renderFieldSquadHud === 'function') renderFieldSquadHud();
}
function showFirstAidTip(text) {   // 溫特頭上浮出的提示（往上飄、慢慢淡掉）
  sfx('error');
  flash('⛑️ ' + text, G.player.x, G.player.y - 54, '#9ff0c0', 1.4);
}
// 在「選隊員」時點了某位隊員的頭像（舊的選擇模式，現在不會打開）
function firstAidPickMember(type) {
  const t = (G.towers || []).find(m => m.type === type);
  if (t) firstAidOn(t);
}
// 走到某位隊員旁邊按 F：還站著＝範圍補血；倒下了＝用異質急救包救他
function firstAidOn(t) {
  const p = G && G.player;
  if (!p || !t || p.hp <= 0 || firstAid.channel) return;
  if (t.hp > 0) { startAreaFirstAid(); return; }
  if (t.reviveFx) return;   // 已經救了、正在發光站起來
  if (itemCount('anomaly-firstaid') <= 0) { showFirstAidTip('要用異質急救包才能救回來'); return; }   // 倒下的隊員：一般急救包救不回來
  if (MAP_SAFE) { sfx('error'); flash('戰鬥中才能用', p.x, p.y - 54, '#c9d3dc'); return; }
  if (Math.hypot(t.x - p.x, t.y - p.y) > equipAidReach()) { showFirstAidTip('距離太遠了'); return; }   // 要走到隊員旁邊
  cancelFirstAidPick();
  const v = FIRST_AID;
  if (typeof playerChannel !== 'undefined' && playerChannel) return;   // 正在做別的事
  // 站著不動處理傷口：進度條跑完才救回來（js/channel-actions.js；溫特和隊員都不能動）
  firstAid.channel = startChannel({ kind: 'firstaid', total: v.time * careStyle().time, target: t, kit: 'anomaly-firstaid', label: '救援中', color: '#79dbad',
    onDone: finishFirstAid, onCancel: () => { firstAid.channel = null; if (SFX.fadeOut) SFX.fadeOut('first-aid-start', .3); } });
  if (firstAid.channel) SFX.play('aidStart', 1, 'first-aid-start');
}
// 選隊員時：按 Esc 取消（先攔下來，才不會同時打開別的選單）
window.addEventListener('keydown', e => {
  if (firstAid.picking && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancelFirstAidPick(); }
}, true);
// 選隊員時：點地圖（或在地圖上按右鍵）＝取消
cv.addEventListener('pointerdown', () => { if (firstAid.picking) cancelFirstAidPick(); });
function finishFirstAid() {   // 異質急救包救人跑完
  const c = firstAid.channel; firstAid.channel = null; if (!c || !G) return;
  const t = c.target;
  if (!t || t.hp > 0) return;   // 救到一半自己站起來了（例如被別人救了）：不用掉
  if (itemCount('anomaly-firstaid') <= 0) return;
  if (t.reviveFx) return;   // 已經在發光站起來了
  consumeItem('anomaly-firstaid');
  if (typeof battleStatAdd === 'function') battleStatAdd(PLAYER_CHARACTER, 'heal');   // 戰績：救回倒下的隊員也算補血一次（js/tpad-battle-log.js）
  // 復活動畫（跟溫特原地復活同一套，畫法在 js/render.js 的 mateReviveState）：先躺著全身發光 reviveGlow 秒，才真的站起來回血
  const fx = t.reviveFx = { at: performance.now() }, run = G;
  sfx('sootheEnd');
  setTimeout(() => { if (G === run && t.reviveFx === fx && t.hp <= 0) mateReviveStand(t); }, difficultyValue('reviveGlow') * 1000);
}
// 發光完：站起來、回血、加好感、成就
function mateReviveStand(t) {
  t.hp = Math.max(1, Math.round(t.maxhp * FIRST_AID.reviveHp)); flash('救回來了！HP ' + t.hp, t.x, t.y - 50, '#79dbad', 1.8);   // HP 變 30%
  if (typeof sentryStatus === 'function') sentryStatus(t, '獲救了！', '#79dbad');
  if (typeof battleFavor === 'function') battleFavor(t.type, 'revive');   // 救回倒下的隊員：他對溫特的好感度增加（js/gifts.js）
  if (typeof addStat === 'function') addStat('revives');   // 成就：把倒下的隊員救回來
  for (let i = 0; i < 8; i++) G.effects.push({ ember: true, x: t.x + (Math.random() - .5) * 26, y: t.y - 10, vx: 0, vy: -40 - Math.random() * 30, r: 2, life: .7, life0: .7, color: '#9ff0c0' });
  sfx('soothe'); if (typeof updateHUD === 'function') updateHUD();
}
// ---- 異質探測器：標記溫特附近黑暗中的怪物（render.js 在黑幕上面畫；礦物、核心在下面的 drawDetector）----
function drawRadioMarks(ctx) {
  const v = equipLv('detector'); if (!v || !v.range || MAP_SAFE || !G || !G.player) return;
  const p = G.player, R = v.range * CELL, pulse = .55 + .3 * Math.sin(performance.now() / 220);
  ctx.save();
  // 黑暗中的怪物，和還關著的順順宮帽（底下躲著夯吉寶，算在「異質體還剩幾隻」裡，js/hangi-bao.js）
  const caps = typeof hangiCapsClosed === 'function' ? hangiCapsClosed().filter(cap => !isVisible(cap.x, cap.y)) : [];
  for (const e of [...G.enemies, ...caps]) {
    if (!caps.includes(e) && (e.dead || e.hp <= 0 || enemyVisible(e))) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) > R) continue;
    ctx.globalAlpha = pulse; ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 1.5;
    const s = 11; ctx.beginPath();   // 紅色準星框
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(e.x + dx * s, e.y + dy * s - dy * 5); ctx.lineTo(e.x + dx * s, e.y + dy * s); ctx.lineTo(e.x + dx * s - dx * 5, e.y + dy * s); }
    ctx.stroke();
  }
  ctx.restore();
}
// ---- 下方資訊條：主動裝備的按鈕（急救包 H、腎上腺素 J）----
const GEAR_QUICK_ENABLED = false;   // 暫時停用這兩顆快捷按鈕與 H／J，背包使用仍保留
let gearQuickKey = '';
function renderGearQuick() {
  if (!GEAR_QUICK_ENABLED) { document.getElementById('quickGear')?.remove(); return; }
  let box = document.getElementById('quickGear');
  if (!box) { const host = document.getElementById('quickSupplies'); if (!host) return; box = document.createElement('div'); box.id = 'quickGear'; host.after(box); }
  const aid = itemCount('firstaid'), rev = itemCount('anomaly-firstaid'), adr = itemCount('adrenaline'), active = adrenalineActive();
  const show = !MAP_SAFE;   // 只在戰鬥區域顯示
  const faces = firstAid.picking ? (G.towers || []).map(t => [t.type, t.hp <= 0]) : [];   // 選隊員時：急救包按鈕上方的隊員小頭像（倒下＝黑白＋重傷）
  const key = JSON.stringify([show, aid, rev, !!firstAid.channel, firstAid.picking, adr, active, faces]);
  if (key === gearQuickKey) return; gearQuickKey = key;
  const btn = (id, icon, name, sub, k, off, cls = '') => '<button type="button" class="quick-supply gear ' + cls + '" data-gear-use="' + id + '" ' + (off ? 'disabled' : '') + ' title="' + (k ? k + '｜' : '') + name + '">' +
    '<span class="qs-icon">' + icon + '</span><span class="qs-text"><small>' + name + '</small><b>' + sub + '</b></span>' + (k ? '<kbd>' + k + '</kbd>' : '') + '</button>';
  const faceRow = !faces.length ? '' : '<div class="aid-pick-row">' + faces.map(([type, down]) => {
    const spec = TYPES[type]; if (!spec) return '';
    return '<span class="aid-face-slot"><button type="button" class="aid-pick-face' + (down ? ' down' : '') + '" data-aid-face="' + type + '" title="' + spec.name + '">' +
      '<img src="' + memberPortraitPath(spec) + '" alt="' + spec.name + '">' + (down ? '<span class="aid-face-down">重傷</span>' : '') + '</button></span>';
  }).join('') + '</div>';
  box.innerHTML = !show ? '' : (aid || rev ? '<span class="aid-gear-wrap">' + btn('firstaid', '⛑️', '急救包', firstAid.picking ? '選隊員' : '×' + aid + (rev ? '・異質×' + rev : ''), 'H', !!firstAid.channel, firstAid.picking ? 'on' : '') + faceRow + '</span>' : '') +
    (adr ? btn('adrenaline', '💉', '腎上腺素', active ? '生效中' : '×' + adr, '', active, active ? 'on' : '') : '');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gear-use]'); if (!b) return; if (b.dataset.gearUse === 'firstaid') useFirstAid(); else useAdrenaline(); });
// 急救包按鈕上方的隊員小頭像：點＝治療那位；滑鼠每換到一位隊員就響一次
let aidFaceHover = null;
document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('[data-aid-face]'); if (f && firstAid.picking) firstAidPickMember(f.dataset.aidFace); });
document.addEventListener('pointerover', e => {
  const f = e.target.closest && e.target.closest('[data-aid-face]'), type = f && firstAid.picking ? f.dataset.aidFace : null;
  if (type && type !== aidFaceHover) sfx('aidHover');
  aidFaceHover = type;
});
window.addEventListener('keydown', e => {
  if (!GEAR_QUICK_ENABLED) return;
  const k = e.key.toLowerCase();
  if (e.repeat || k !== 'h' || e.ctrlKey || e.altKey || e.metaKey) return;   // J（腎上腺素）拿掉了：改放進快捷欄（js/quick-slots.js）
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (!G?.player || G.over || MAP_SAFE || dialogueState || elevatorMenuOpen || mapTransitioning) return;
  if (typeof supplyShopOpen !== 'undefined' && supplyShopOpen) return;
  if (typeof backpackOpen !== 'undefined' && backpackOpen) return;
  e.preventDefault(); useFirstAid();
});

// ---- 每幀（game.js 的 update 呼叫）：手電筒耗電、急救進度、資訊條按鈕 ----
const batteryWarned = { battery: false, helmetBattery: false };   // 沒電的提示：每樣只跳一次，換上新電池才重新算
function updateEquipment(dt) {
  if (firstAid.picking && (MAP_SAFE || G.over || G.player.hp <= 0 || aidKits() <= 0)) cancelFirstAidPick();   // 換到基地、倒下、急救包用完：不用選了
  renderGearQuick();
  if (typeof updateSquadBattery === 'function') updateSquadBattery(dt);   // 戴照明頭盔的隊友耗電、換電池（js/squad-battery.js）
  if (!MAP_FIELD) return;
  const v = equipLv('headlamp');
  if (v) drainWinterBattery('battery', v.battery, dt, '手電筒');
  if (equipLv('lamphelmet')) drainWinterBattery('helmetBattery', helmetBatterySeconds(), dt, '照明頭盔');
}
// 溫特的手電筒／照明頭盔耗電：field＝equipState 裡存電量的欄位；secs＝一顆電池撐幾秒。沒電就自動換上背包裡的電池（兩樣共用背包的電池）
function drainWinterBattery(field, secs, dt, name) {
  if (equipState[field] > 0) {
    equipState[field] = Math.max(0, equipState[field] - dt * 100 / secs);
    if (equipState[field] > 0) return;
  }
  if ((supplyInventory.get('battery') || 0) > 0) {   // 沒電：自動換上背包裡的電池
    const n = supplyInventory.get('battery'); if (n <= 1) supplyInventory.delete('battery'); else supplyInventory.set('battery', n - 1);
    equipState[field] = 100; batteryWarned[field] = false; saveEquipment();
    systemNotice('🔋 ' + name + '換上新電池（剩 ' + (n - 1) + ' 顆）');
  } else if (!batteryWarned[field]) {
    batteryWarned[field] = true; saveEquipment();
    systemNotice(name + '沒電了，在地圖上找找電池吧', true);
  }
}
setInterval(() => { if ((equipLv('headlamp') || equipLv('lamphelmet')) && MAP_FIELD) saveEquipment(); }, 3000);   // 電量每 3 秒存一次

// ---- 異質探測器：附近黑暗中的礦物、核心微微發光（怪物：上面的 drawRadioMarks）（render.js 在黑幕上面畫）----
function drawDetector(ctx) {
  const v = equipLv('detector'); if (!v || MAP_SAFE || !G || !G.player) return;
  const p = G.player, R = v.range * CELL, t = performance.now() / 1000;
  const spots = [];
  for (const o of G.obstacles) if (o.ore && o.hp > 0 && (typeof oreHasCrystals !== 'function' || oreHasCrystals(o))) {   // 普通礦石（煤礦等）不算異質反應
     const c = typeof oreCenter === 'function' ? oreCenter(o) : { x: OX + (o.c + .5) * CELL, y: OY + (o.r + .5) * CELL }; spots.push(c); }
  for (const c of G.cores || []) if (!c.dead && !c.hidden) spots.push({ x: c.x, y: c.y - 20 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const s of spots) {
    const d = Math.hypot(s.x - p.x, s.y - p.y); if (d > R || isVisible(s.x, s.y)) continue;
    const k = (1 - d / R) * (.55 + .45 * Math.sin(t * 3 + s.x * .01));
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 26);
    g.addColorStop(0, `rgba(200,140,255,${(.55 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(200,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- 取得裝備（諾亞開發、戰鬥區域掉落）----
function grantEquipment(id, how, quiet = false) {   // quiet：不播「拿到」的聲音（開發工坊有自己的升級特效）
  const def = equipDef(id); if (!def || equipState.owned[id]) return false;
  equipState.owned[id] = 1;
  const free = EQUIP_SLOTS.find(s => s.kinds.includes(def.kind) && !equipState.equipped[s.id]);   // 有空格就直接穿上
  if (free) equipState.equipped[free.id] = id;
  saveEquipment();
  systemNotice('🎁 ' + how + '「' + def.name + '」' + (free ? '，已經裝備上了' : '，到背包換裝'));
  if (typeof itemIntroForEquipment === 'function') itemIntroForEquipment(id);   // 第一次拿到：跳說明（js/item-intro.js）
  if (typeof battleGot === 'function' && !MAP_SAFE) battleGot(def.name, def.image, 1);
  if (!quiet) SFX.play('favorUp', .8, 'equip-get');
  if (typeof backpackOpen !== 'undefined' && backpackOpen) renderBackpack();
  return true;
}
// 戰鬥區域掉落（順順宮帽打開、異質核心碎掉時呼叫）；真的拿到回傳 true（置物櫃「一次只給一樣」要用）
function tryEquipDrop(id, x, y) {
  if (ITEM_DROPS[id] != null) return tryItemDrop(id, x, y);   // 後室道具
  if (MAP_SAFE || equipState.owned[id] || Math.random() >= (EQUIP_DROPS[id] || 0)) return false;
  if (!grantEquipment(id, '撿到了特殊裝備')) return false;
  if (typeof flash === 'function') flash(equipDef(id).icon + ' ' + equipDef(id).name, x, y - 40, '#ffd479', 2.5);
  return true;
}
// 後室道具掉落（平安符：掉在地上走過去撿；其他：直接放進背包）；真的拿到回傳 true
function tryItemDrop(id, x, y) {
  if (MAP_SAFE || Math.random() >= (ITEM_DROPS[id] || 0)) return false;
  const item = itemById(id); if (!item) return false;
  if (id === 'charm') {
    (G.equipmentDrops = G.equipmentDrops || []).push({ item: id, x, y });
    flash(item.name + '掉落了', x, y - 40, '#ffd479', 2.5);
    return true;
  }
  if (!supplyGain(id, 1)) return false;   // 持有上限
  if (typeof showItemPickupNotice === 'function') showItemPickupNotice(id, 1);
  flash('🎁 ' + item.name, x, y - 40, '#ffd479', 2.5);
  SFX.play('favorUp', .8, 'item-get'); if (typeof updateHUD === 'function') updateHUD();
  return true;
}
function drawEquipmentGroundDrops(ctx) {
  for (const drop of G.equipmentDrops || []) {
    if (!isLit(drop.x, drop.y)) continue;
    const def = drop.item ? itemById(drop.item) : equipDef(drop.id); if (!def) continue;
    const img = tileImage({ id: '__ground-equipment-' + (drop.item || drop.id), file: def.image });
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = '#ffd479'; ctx.shadowBlur = 8;
    if (img) ctx.drawImage(img, drop.x - 15, drop.y - 28, 30, 30);
    else { ctx.fillStyle = '#ffd479'; ctx.font = '22px sans-serif'; ctx.fillText(def.icon, drop.x - 11, drop.y); }
    ctx.restore();
  }
}

// ---- 背包左邊的「部隊長裝備」----
// 點有東西的格子：跳出「卸下裝備／取消」小視窗；點空格：背包切到「裝備」分頁，挑一件能放這格的。
// 要換成別的：在「裝備」分頁點那件，右邊說明下面按「裝備」（會直接換掉，不用先卸下）。
let equipMenu = null;   // 跳出小視窗的那一格
// ---- 裝備等級的顏色（全遊戲共用）：Lv1 原本的、Lv2 綠、Lv3 藍、Lv4 紫、Lv5 金 ----
// 任何顯示「有等級的裝備／武器」的格子：class 加上 equipTier(等級)，顏色就照 css/style.css 的「裝備等級的顏色」那段
// （開發工坊、背包的部隊長裝備、背包的裝備格都用這個；之後新的地方也用它，不要自己另外寫顏色）
const equipTier = lv => ' tier-' + Math.max(1, Math.min(5, lv || 1));
function equipIcon(def, cls = '') { return def.image ? '<img class="' + cls + '" src="' + def.image + '" alt="">' : '<i class="' + cls + '">' + def.icon + '</i>'; }
function renderEquipPanel() {
  const box = document.getElementById('equipPanel'); if (!box) return;
  renderEquipmentDoll(box);
  renderEquipSlotMenu(box);
}
function renderEquipmentDoll(box) {
  // 紙娃娃：溫特在上面，下面第一排置中是武器，再來 2 欄：頭部、上身／下身、隨身物品1／隨身物品2、隨身物品3
  const weaponSlots = WEAPON_SLOTS.map(s => {
    const id = equipState.loadout[s.id], w = id && WEAPON_UPGRADES[id];
    return '<button type="button" class="doll-slot weapon' + (w ? ' filled' + equipTier(equipState.weapons[id]) : '') + '" data-equip-slot="w:' + s.id + '" ' + (w ? ' data-slot-gun="' + id + '" draggable="true" data-drag-off="w:' + s.id + '"' : '') + ' title="' + s.name + (w ? '：' + w.name : '：沒有武器，不能攻擊') + '">' +
      '<span>' + (w ? equipIcon(w) + '<em>Lv' + equipState.weapons[id] + '</em>' : '＋') + '</span><small>' + (w ? w.name : '沒有武器') + '</small></button>';   // 裝上後顯示名稱＋右上角等級；可以拖到右邊＝卸下
  }).join('');
  const slots = weaponSlots + EQUIP_SLOTS.map(s => {
    const id = equipState.equipped[s.id], def = id && equipDef(id);
    // 穿著東西的格子可以拖到右邊的背包＝卸下（js/backpack.js）
    return '<button type="button" class="doll-slot' + (def ? ' filled' + equipTier(gearKeyLv(id)) : '') + '" data-equip-slot="' + s.id + '"' + (def ? ' draggable="true" data-drag-off="' + s.id + '"' : '') + ' title="' + s.name + (def ? '：' + def.name : '：未裝備') + '">' +
      '<span>' + (def ? equipIcon(def) + '<em>Lv' + gearKeyLv(id) + '</em>' : '＋') + '</span><small>' + (def ? def.name : s.name) + '</small></button>';   // 右上角是等級（跟開發工坊一樣）
  }).join('');
  const art = '<img class="doll-art" src="' + EQUIP_PORTRAIT.image + '" alt="溫特" onerror="this.onerror=null;this.src=\'' + EQUIP_PORTRAIT.fallback + '\';this.classList.add(\'sprite\')">';
  const lamp = (equipLv('headlamp') ? '<div class="equip-battery"><span>🔋 手電筒電量</span><b>' + Math.round(equipState.battery) + '%</b><i><u style="width:' + equipState.battery + '%"></u></i><small>背包裡的電池：' + (supplyInventory.get('battery') || 0) + ' 顆</small></div>' : '')
    + (equipLv('lamphelmet') ? '<div class="equip-battery helmet"><span>🔋 頭盔電量</span><b>' + Math.round(equipState.helmetBattery) + '%</b><i><u style="width:' + equipState.helmetBattery + '%"></u></i>' + (equipLv('headlamp') ? '' : '<small>背包裡的電池：' + (supplyInventory.get('battery') || 0) + ' 顆</small>') + '</div>' : '');   // 照明頭盔的電量（兩樣都戴時電池數只寫一次）
  const oldArt = box.querySelector('.doll-art'), scroll = box.scrollTop;
  box.classList.add('no-anim');   // 重畫的這一瞬間不要播格子的浮起／變色動畫
  box.innerHTML = '<h3>部隊長裝備</h3><div class="equip-doll">' + art + '<div class="doll-slots">' + slots + '</div></div>' +
    lamp;
  if (oldArt && oldArt.complete && !oldArt.dataset.member) box.querySelector('.doll-art').replaceWith(oldArt);   // 沿用已經載好的立繪，不要重新載入（會閃）；防具視窗剛看過隊員（data-member）就不能沿用，不然部隊長會變成那位隊員
  box.scrollTop = scroll;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove('no-anim')));
}
// 格子的小視窗：跟在被點的格子下面
function renderEquipSlotMenu(box) {
  const btn = equipMenu && box.querySelector('[data-equip-slot="' + equipMenu + '"]');
  if (!btn) { equipMenu = null; return; }
  const name = btn.querySelector('small').textContent;
  const menu = document.createElement('div');
  menu.className = 'equip-slot-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', name);
  menu.innerHTML = '<b>' + name + '</b>' +
    '<button type="button" data-slot-act="off">卸下裝備</button>' +
    '<button type="button" class="cancel" data-slot-act="cancel">取消</button>';
  box.appendChild(menu);
  const b = btn.getBoundingClientRect(), p = box.getBoundingClientRect(), mw = menu.offsetWidth;
  const left = Math.max(4, Math.min(box.clientWidth - mw - 4, b.left - p.left + b.width / 2 - mw / 2));
  menu.style.left = left + 'px';
  menu.style.top = (b.bottom - p.top + box.scrollTop + 4) + 'px';
  menu.querySelector('button').focus();
}
function afterLoadoutChange() {
  saveEquipment();
  if (typeof updateAmmoHud === 'function' && typeof G !== 'undefined' && G && G.player) updateAmmoHud();
  if (typeof backpackOpen !== 'undefined' && backpackOpen && typeof renderBackpack === 'function') renderBackpack(); else renderEquipPanel();
}
function unequipSlot(slotId) {
  if (!bagCanChangeArmor()) { systemNotice(armorWhereHint(), true); return; }
  if (slotId.startsWith('w:')) { if (takeOffGun()) { systemNotice('武器卸下了，現在不能攻擊', true); afterLoadoutChange(); } return; }
  equipState.equipped[slotId] = null;
  sfx('switch'); afterLoadoutChange();
}
// 直接裝到某一格（原本那格的東西換下來；同一件已經在別格就跟那格交換／移過來）
function equipToSlot(slotId, id) {
  if (slotId.startsWith('w:')) { useGunFromChest(id); return; }   // 槍：跟按「使用這把槍」一樣（js/backpack.js）
  if (!bagCanChangeArmor()) { systemNotice(armorWhereHint(), true); return; }
  if (!equipState.owned[id]) return;
  for (const k of Object.keys(equipState.equipped)) if (equipState.equipped[k] === id) equipState.equipped[k] = null;   // 同一件只能穿一格
  equipState.equipped[slotId] = id;
  sfx('wearGear'); afterLoadoutChange();   // 防具：穿裝備的聲音（js/sfx.js 的 wearGear）
}
// 這件可以放哪幾格（背包「裝備」分頁的按鈕用）
function slotsForGear(kind, id) {
  if (kind === 'weapon') return WEAPON_SLOTS.map(s => ({ id: 'w:' + s.id, name: s.name, cur: activeGunId() === id }));
  const d = equipDef(id); if (!d) return [];
  return EQUIP_SLOTS.filter(s => s.kinds.includes(d.kind)).map(s => ({ id: s.id, name: s.name, cur: equipState.equipped[s.id] === id }));
}
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#equipPanel')) return;
  const act = e.target.closest('[data-slot-act]');
  if (act && equipMenu) {
    const id = equipMenu; equipMenu = null;
    if (act.dataset.slotAct === 'off') unequipSlot(id); else { sfx('switch'); renderEquipPanel(); }
    document.querySelector('#equipPanel [data-equip-slot="' + id + '"]')?.focus(); return;
  }
  const slot = e.target.closest('[data-equip-slot]');
  if (slot) {
    const id = slot.dataset.equipSlot;
    equipMenu = null; showGearForSlot(id); return;   // 右邊選到能放這一格的；不在裝備箱旁邊會提示
  }
  if (equipMenu && !e.target.closest('.equip-slot-menu')) { equipMenu = null; renderEquipPanel(); }   // 點旁邊：關掉小視窗
});

// ---- 諾亞的開發工坊 ----
let workshopEl = null, workshopOpen = false;
function ensureWorkshop() {
  if (workshopEl) return;
  workshopEl = document.createElement('div'); workshopEl.id = 'workshop'; workshopEl.className = 'hidden';
  if (typeof applyWorkshopStyle === 'function') applyWorkshopStyle(workshopEl);   // 開發工坊編輯器改過的外觀（data/workshop.js、js/workshop-config.js）
  workshopEl.addEventListener('click', e => {
    if (e.target === workshopEl || e.target.closest('.workshop-close')) { closeWorkshop(); return; }
    if (e.target.closest('[data-scrap-go]')) { wsScrapGo(); return; }   // 分解裝備
    const sc = e.target.closest('[data-scrap]'); if (sc) { wsScrapSelect(sc.dataset.scrap); return; }   // 右側：選要分解的
    const pk = e.target.closest('[data-ws-pick]');   // 左邊：點格子＝在下面的說明欄顯示它
    if (pk) { if (wsPick !== pk.dataset.wsPick) { wsPick = pk.dataset.wsPick; sfx('menu'); renderWorkshop(); } return; }
    const tb = e.target.closest('[data-ws-tab]');   // 上面的分頁：製作裝備／升級裝備／彈藥／開發建築物
    if (tb) { if (wsPage !== tb.dataset.wsTab) { wsPage = tb.dataset.wsTab; wsPick = null; sfx('switch'); renderWorkshop(false); } return; }
    // 補充彈藥頁（商店排版，js/magazine.js）：加入一組、購物車的 −／＋、清空、結帳
    const ca = e.target.closest('[data-ws-cart-add]'); if (ca) { wsAmmoCartAdd(ca.dataset.wsCartAdd); renderWorkshop(); return; }
    const cd = e.target.closest('[data-ws-cart-dec]'); if (cd) { const id = cd.dataset.wsCartDec; wsAmmoCartSet(id, (wsAmmoCart[id] || 0) - 1); sfx('switch'); renderWorkshop(); return; }
    const ci = e.target.closest('[data-ws-cart-inc]'); if (ci) { const id = ci.dataset.wsCartInc; wsAmmoCartSet(id, (wsAmmoCart[id] || 0) + 1); sfx('blip'); renderWorkshop(); return; }
    if (e.target.closest('[data-ws-cart-clear]')) { Object.keys(wsAmmoCart).forEach(k => delete wsAmmoCart[k]); sfx('switch'); renderWorkshop(); return; }
    if (e.target.closest('[data-ws-cart-checkout]')) { wsAmmoCheckout(); renderWorkshop(); return; }
    const ac = e.target.closest('[data-ws-ammo]');   // 點子彈商品卡（不是按鈕）：下方說明欄顯示這顆子彈
    if (ac) { const k = 'b:' + ac.dataset.wsAmmo; if (wsPick !== k) { wsPick = k; sfx('menu'); renderWorkshop(); } return; }
    const b = e.target.closest('[data-ws]'); if (!b) return;
    const [kind, id] = b.dataset.ws.split(':');
    workshopBuy(kind, id);
  });
  // 補充彈藥頁：購物車裡直接打數字（打完、離開輸入框才整頁重畫，不然輸入框會一直失去焦點）
  workshopEl.addEventListener('change', e => {
    const inp = e.target.closest('[data-ws-cart-input]'); if (!inp) return;
    wsAmmoCartSet(inp.dataset.wsCartInput, /^\d+$/.test(inp.value.trim()) ? Number(inp.value.trim()) : 0); renderWorkshop();
  });
  workshopEl.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-ws-cart-input]')) e.target.blur(); });   // Enter＝打好了
  document.getElementById('wrap').appendChild(workshopEl);
}
// ---- 分解：右側「目前裝備」「背包裡的裝備」點一下選它，最下面按「分解裝備」 ----
// 返還一半的材料（異質碎片＋經費）：開發時花的＋每一次升級花的，全部加起來退一半（js/workshop-config.js 的 workshopScrapRefund）。
// 只能在戰鬥區域撿到的（沒花過開發費）只算升級花的。
// 手槍（溫特一開始就持有）不能分解。分解掉的裝備、武器就沒有了（之後可以再開發／撿到）。
let wsScrapSel = null, wsScrapArmed = false, wsScrapArmTimer = null;   // 選到的 key（裝備 id／武器 w:id）；armed＝按過一次，再按一次才真的分解
function wsScrapInfo(key) {
  if (!key) return null;
  if (key.startsWith('w:')) {   // 武器：升一級（lv→lv+1）花 cost[lv-1]（要開發的槍多一格開發費，往後一格）
    const k = key.slice(2), w = WEAPON_UPGRADES[k], lv = equipState.weapons[k] || 0; if (!w || !lv) return null;
    const o = w.develop ? 0 : 1;   // 要開發的槍（狙擊槍）費用第一格是開發費，升級從第二格開始
    const paid = workshopUpgradePaid(1, lv, l => ({ shards: w.cost[l - o] || 0, money: wsMoney('w:' + k, l - o, w.cost[l - o] || 0) }));
    if (w.develop) paid.push({ shards: w.cost[0] || 0, money: wsMoney('w:' + k, 0, w.cost[0] || 0) });
    return { name: w.name, lv, keep: k === WS_KEEP_WEAPON, refund: workshopScrapRefund(paid) };
  }
  const d = equipDef(key), lv = equipState.owned[key] || 0; if (!d || !lv) return null;   // 裝備：開發花 cost[0]、升一級（lv→lv+1）花 cost[lv]
  const paid = workshopUpgradePaid(1, lv, l => ({ shards: d.cost[l] || 0, money: wsMoney(d.id, l, d.cost[l] || 0) }));
  if (d.source === 'develop') paid.push({ shards: d.cost[0] || 0, money: wsMoney(d.id, 0, d.cost[0] || 0) });
  return { name: d.name, lv, keep: false, refund: workshopScrapRefund(paid) };
}
function wsScrapBox() {
  const info = wsScrapInfo(wsScrapSel);
  if (!info) return '<p class="wss-tip">換裝備：打開背包</p>';
  if (info.keep) return '<div class="wss-scrap"><button type="button" class="wss-scrap-btn" disabled>無法分解</button><small>「' + info.name + '」是溫特一開始就持有的武器，不能分解或丟棄</small></div>';
  return '<div class="wss-scrap"><button type="button" class="wss-scrap-btn' + (wsScrapArmed ? ' armed' : '') + '" data-scrap-go>' + (wsScrapArmed ? '確定分解「' + info.name + '」？' : '分解裝備') + '</button>' +
    '<small>' + workshopScrapNote(info.refund) + '</small></div>';
}
function wsScrapSelect(key) {
  wsScrapSel = wsScrapSel === key ? null : key; wsScrapArmed = false; clearTimeout(wsScrapArmTimer);
  sfx('menu'); renderWorkshop();
}
function wsScrapGo() {
  const key = wsScrapSel, info = wsScrapInfo(key); if (!info || info.keep) return;
  if (!wsScrapArmed) {   // 第一次按：變成「確定分解？」，3 秒內再按一次才分解（不小心按到不會直接沒了）
    wsScrapArmed = true; sfx('menu'); renderWorkshop();
    clearTimeout(wsScrapArmTimer); wsScrapArmTimer = setTimeout(() => { if (wsScrapArmed) { wsScrapArmed = false; if (workshopOpen) renderWorkshop(); } }, 3000);
    return;
  }
  clearTimeout(wsScrapArmTimer); wsScrapArmed = false; wsScrapSel = null;
  if (key.startsWith('w:')) {
    const k = key.slice(2);
    equipState.weapons[k] = 0; delete equipState.gunAmmo[k]; equipState.scrapped[k] = true;
    fixLoadout(); applyWeaponLevels();
  } else {
    delete equipState.owned[key];
    for (const slot of Object.keys(equipState.equipped)) if (equipState.equipped[slot] === key) equipState.equipped[slot] = null;
  }
  refundWorkshop(info.refund);
  afterLoadoutChange(); SFX.play('achievement', .5, 'equip-up');
  showWorkshopToast('分解了「' + info.name + '」，返還 ' + workshopScrapGot(info.refund), true);
  renderWorkshop();
}
// 工坊打開時的提示（碎片不夠、升級完成…）：顯示在工坊標題列的正中間、最上層，約 2.2 秒後淡出
let workshopToastEl = null, workshopToastUntil = 0, workshopToastTimer = null;
const WS_SHARD_IMG = '<i class="ws-shard" role="img" aria-label="異質碎片"></i>';   // 結晶碎片圖（css/style.css 的 .ws-shard：用背景圖畫，捲動時跟文字一起動）
function showWorkshopToast(text, html = false) {   // html＝true：text 是自己組的 HTML（例如數字加粗）
  if (!workshopToastEl) { workshopToastEl = document.createElement('div'); workshopToastEl.className = 'workshop-toast'; }
  if (html) workshopToastEl.innerHTML = text; else workshopToastEl.textContent = text;
  workshopToastEl.classList.remove('leaving'); void workshopToastEl.offsetWidth;   // 重新播放出現的動畫
  workshopToastUntil = performance.now() + 2200;
  attachWorkshopToast();
  clearTimeout(workshopToastTimer);
  workshopToastTimer = setTimeout(() => { workshopToastEl.classList.add('leaving'); setTimeout(() => { if (performance.now() >= workshopToastUntil) workshopToastEl.remove(); }, 300); }, 2200);
}
function attachWorkshopToast() {   // 工坊每次重畫都會換掉標題列，提示要再放回去
  const head = workshopEl && workshopEl.querySelector('.workshop-head');
  if (head && workshopToastEl && performance.now() < workshopToastUntil + 300) head.appendChild(workshopToastEl);
}
function spendCrystals(n) {
  if (training.crystals < n) {
    sfx('error');
    const short = n - training.crystals, msg = '異質碎片不夠（還差 ' + short + ' 個）';
    if (workshopOpen) showWorkshopToast('異質碎片不夠（還差 <b>' + short + '</b> 個）', true); else systemNotice(msg, true);
    return false;
  }
  training.crystals -= n; saveTraining(); if (typeof updateHUD === 'function') updateHUD();
  if (typeof addStat === 'function') addStat('crystalsSpent', n);   // 成就：花掉的異質碎片
  return true;
}
// 開發／升級要花的：異質碎片＋經費（經費見 js/workshop-config.js 的 workshopMoney）。兩樣都夠才一起扣，不會只扣一半
function spendWorkshop(shards, money) {
  if (typeof wsTutorialTakeFree === 'function' && wsTutorialTakeFree()) return true;   // 開發工坊新手教學：諾亞送的第一件，不花錢（js/workshop-tutorial.js）
  money = Math.max(0, Math.round(Number(money) || 0));
  const cash = Math.floor(G.money || 0);
  if (money > cash) {
    sfx('error');
    const short = (money - cash).toLocaleString('en-US');
    if (workshopOpen) showWorkshopToast('經費不夠（還差 <b>$' + short + '</b>）', true); else systemNotice('經費不夠（還差 $' + short + '）', true);
    return false;
  }
  if (!spendCrystals(shards)) return false;
  if (money) {
    G.money -= money;
    if (typeof MAP_SAFE !== 'undefined' && MAP_SAFE && !window.TEST_MODE && typeof walletSet === 'function') walletSet(G.money);   // 基地裡花的：馬上存回錢包
    if (typeof updateHUD === 'function') updateHUD();
  }
  return true;
}
// 分解退回的材料：r＝{ shards: 異質碎片, money: 經費 }（跟 spendWorkshop 反過來：基地裡拿到的經費馬上存回錢包）
function refundWorkshop(r) {
  training.crystals += r.shards || 0; saveTraining();
  if (r.money) {
    G.money += r.money;
    if (typeof MAP_SAFE !== 'undefined' && MAP_SAFE && !window.TEST_MODE && typeof walletSet === 'function') walletSet(G.money);
  }
  if (typeof updateHUD === 'function') updateHUD();
}
// 開發／升級成功的特效（js/level-up-fx.js）：從下方說明欄的大圖爆開，重畫後左邊那一格彈一下
// wsFxAt：按下按鈕時（重畫前）先量好大圖的位置；kind：'dev' 開發／'up' 升級／'craft' 製作
let wsFxAt = null;
function workshopLevelFx(kind, sub, max = false) {
  if (typeof levelUpFx !== 'function') { SFX.play('achievement', .7, 'equip-up'); return; }
  const key = wsPick;
  levelUpFx({ kind, sub, max, title: max ? '升到最高等級！' : '', at: wsFxAt,
    pop: () => workshopEl && key && workshopEl.querySelector('[data-ws-pick="' + key + '"]') });
}
// 武器升級費用是 cost 的第幾格：要開發的槍（狙擊槍）cost[0] 是開發費，所以 Lv1→Lv2 是 cost[1]；手槍沒有開發費，Lv1→Lv2 是 cost[0]
const weaponCostIndex = (w, lv) => w && w.develop ? lv : lv - 1;
const wsMoney = (key, i, shards) => typeof workshopMoney === 'function' ? workshopMoney(key, i, shards) : 0;
function workshopBuy(kind, id) {
  const fxEl = workshopEl && (workshopEl.querySelector('.ws-info .bag-detail-image') || workshopEl.querySelector('.ws-info'));
  wsFxAt = fxEl ? fxEl.getBoundingClientRect() : null;
  if (typeof gearV2WorkshopBuy === 'function' && gearV2WorkshopBuy(kind, id)) { renderWorkshop(); return; }   // 新版裝備：製作一件（js/gear-v2.js）
  if (typeof magazineWorkshopBuy === 'function' && magazineWorkshopBuy(kind, id)) { renderWorkshop(); return; }   // 子彈開發、彈匣升級（js/magazine.js）
  if (typeof bagWorkshopBuy === 'function' && bagWorkshopBuy(kind, id)) { renderWorkshop(); return; }
  if (typeof buildWorkshopBuy === 'function' && buildWorkshopBuy(kind, id)) { renderWorkshop(); return; }
  if (typeof squadGearWorkshopBuy === 'function' && squadGearWorkshopBuy(kind, id)) { renderWorkshop(); return; }   // 隊員裝備製作（js/squad-gear.js）   // 建築開發（js/build.js）   // 背包、彈藥包擴充（js/backpack.js）
  if (kind === 'dev') {
    const def = equipDef(id); if (!def || equipState.owned[id] || def.source !== 'develop') return;
    if (!spendWorkshop(def.cost[0], wsMoney(def.id, 0, def.cost[0]))) return;
    grantEquipment(id, '諾亞開發好了', true); workshopLevelFx('dev', def.name + '　Lv1');
    showWorkshopToast('🎁 諾亞開發好了「' + def.name + '」');
  } else if (kind === 'up') {
    const def = equipDef(id), lv = def && equipState.owned[def.id] ? gearKeyLv(id) : 0; if (!def || !lv || lv >= def.levels.length) return;   // 新版：id 是「某一件」的代號，只升那一件（js/gear-v2.js）
    if (!spendWorkshop(def.cost[lv], wsMoney(def.id, lv, def.cost[lv]))) return;
    gearSetKeyLv(id, lv + 1); saveEquipment(); workshopLevelFx('up', def.name + '　Lv' + lv + ' → Lv' + (lv + 1), lv + 1 >= def.levels.length);
    showWorkshopToast('🔧 「' + def.name + '」升到 Lv' + (lv + 1));
    if (typeof applySkills === 'function') applySkills();   // 這一件如果穿在隊員身上：數值馬上換成新等級（js/skills.js）
  } else if (kind === 'wdev') {   // 開發槍（狙擊槍）：開發好＝Lv1，到裝備箱換上
    const w = WEAPON_UPGRADES[id]; if (!w || !w.develop || w.removed || equipState.weapons[id] > 0) return;
    if (!spendWorkshop(w.cost[0], wsMoney('w:' + id, 0, w.cost[0]))) return;
    equipState.weapons[id] = 1; saveEquipment(); workshopLevelFx('dev', w.name + '　Lv1');
    showWorkshopToast('🎁 諾亞開發好了「' + w.name + '」：到裝備箱換上');
    if (typeof itemIntroForWeapon === 'function') itemIntroForWeapon(id);
  } else if (kind === 'wp') {
    const w = WEAPON_UPGRADES[id], lv = equipState.weapons[id]; if (!w || !lv || lv >= w.levels.length) return;
    const ci = weaponCostIndex(w, lv);
    if (!spendWorkshop(w.cost[ci], wsMoney('w:' + id, ci, w.cost[ci]))) return;
    equipState.weapons[id] = lv + 1; saveEquipment(); applyWeaponLevels(); workshopLevelFx('up', w.name + '　Lv' + lv + ' → Lv' + (lv + 1), lv + 1 >= w.levels.length);
    showWorkshopToast('🔧 「' + w.name + '」升到 Lv' + (lv + 1));
  }
  renderWorkshop();
}
// 說明文字上色：數字＝橘色、「戰鬥區域」和戰鬥區域裡的東西＝紫色、道具名稱＝道具顏色（js/workshop-config.js 的 workshopColorize，編輯器的預覽也用它）
const wsColor = text => workshopColorize(text);
// 工坊欄位左邊的圖：照開發工坊編輯器設的「圖片大小」縮放（js/workshop-config.js 的 workshopIconStyle）
const wsIcon = d => { const st = workshopIconStyle(d), h = equipIcon(d); return st ? h.replace(/^<(img|i) /, '<$1' + st + ' ') : h; };
// ---- 開發工坊 v4：分成四頁（跟諾亞對話時選，上面的分頁也可以切換）----
// ・製作裝備：還沒開發的裝備（開發）；新版裝備（js/gear-v2.js）開發過的可以一直「製作一件」，所以這頁不會開發完就空了
// ・升級裝備：手上的每一件裝備（新版：一件一格，各升各的，js/gear-v2.js）、手槍、彈匣、背包／彈藥包擴充
// ・彈藥：用經費買子彈，跟商店一樣放進購物車再結帳（js/magazine.js；只能在後室找到的子彈不賣）
// ・開發建築物：開發新建築、把建築升到 Lv5（js/build.js；血量、地雷油桶油箱的攻擊力、爐具的煮飯速度）
// ・格子一排 6 格（正方形，圖示＋名稱），格子底色照等級發光：Lv1 原本的、Lv2 綠、Lv3 藍、Lv4 紫、Lv5 金（.tier-N）
// ・最下面固定一條說明欄（跟背包一樣）：左邊大圖、中間名稱／說明／數值、右邊開發／升級按鈕；打開時自動選第一格
// ・右邊：跟背包一樣的紙娃娃（溫特＋身上的裝備），點格子＝選它來分解
let wsPick = null;      // 目前選的格子：'g:裝備id' 或 'w:武器key'
let wsPage = 'make';    // 目前的頁面：'make' 製作裝備／'up' 升級裝備／'ammo' 彈藥／'build' 開發建築物（js/workshop-config.js 的 WORKSHOP_PAGES）
const wsPerRow = () => window.innerWidth <= 760 ? 3 : 6;   // 一排幾格（要跟 css 的 .ws-tiles 一樣）
function workshopEntries() {   // 所有裝備、武器整理成同一種格式
  const gear = EQUIPMENT.map(def => {
    const lv = equipState.owned[def.id] || 0;
    return { key: 'g:' + def.id, kind: 'gear', def, name: def.name, lv, max: def.levels.length, icon: wsIcon(def), image: def.image, emoji: def.icon,
      tag: (typeof GEAR_KIND_NAME !== 'undefined' && GEAR_KIND_NAME[def.kind]) || '裝備', worn: Object.values(equipState.equipped).includes(def.id),
      about: def.ownedDesc || def.desc || '', stat: n => def.stat(def.levels[n - 1]),
      canDev: !lv && def.source === 'develop', where: def.where, devCost: def.cost[0], upCost: lv ? def.cost[lv] : 0,
      devMoney: wsMoney(def.id, 0, def.cost[0]), upMoney: lv && lv < def.levels.length ? wsMoney(def.id, lv, def.cost[lv]) : 0, buy: lv ? 'up:' + def.id : 'dev:' + def.id };
  });
  const weapons = Object.entries(WEAPON_UPGRADES).filter(([k, w]) => !w.removed && PLAYER_GUNS.includes(k)).map(([k, w]) => {   // 手槍、狙擊槍（其他槍改成子彈了）
    const lv = equipState.weapons[k] || 0, ci = weaponCostIndex(w, lv);
    return { key: 'w:' + k, kind: 'weapon', def: w, name: w.name, lv, max: w.levels.length, icon: wsIcon(w), image: w.image, emoji: w.icon,
      tag: '武器', worn: Object.values(equipState.loadout).includes(k),
      about: w.ownedDesc || w.desc || '', stat: n => w.stat(w.levels[n - 1]),
      canDev: !lv && !!w.develop, devCost: w.develop ? w.cost[0] : 0, devMoney: w.develop ? wsMoney('w:' + k, 0, w.cost[0]) : 0,
      where: w.where || '', upCost: lv ? w.cost[ci] : 0, upMoney: lv && lv < w.levels.length ? wsMoney('w:' + k, ci, w.cost[ci]) : 0, buy: lv ? 'wp:' + k : 'wdev:' + k };
  });
  const extra = typeof magazineWorkshopEntries === 'function' ? magazineWorkshopEntries() : { bullets: [], mag: null };   // 子彈、彈匣（js/magazine.js）
  return { gear, weapons, bullets: extra.bullets, mags: extra.mag ? [extra.mag] : [], bags: typeof bagWorkshopEntries === 'function' ? bagWorkshopEntries() : [], builds: typeof buildWorkshopEntries === 'function' ? buildWorkshopEntries() : [], ammo: typeof ammoShopEntries === 'function' ? ammoShopEntries() : [], sgear: typeof squadGearWorkshopEntries === 'function' ? squadGearWorkshopEntries() : [] };   // sgear：隊員裝備（js/squad-gear.js）   // builds：建築（js/build.js）   // bags：背包、彈藥包擴充（js/backpack.js）
}
function renderWorkshop(keepScroll = true) {   // keepScroll：升級、開發後重畫時，捲軸停在原本的位置（剛打開工坊時才從最上面開始）
  const cost = n => '<b>' + WS_SHARD_IMG + n + '</b>';   // 按鈕上的價錢：結晶碎片圖＋數字
  const tier = equipTier;   // 等級顏色（全遊戲共用）
  const all = workshopEntries(), page = wsPage, on = x => workshopOnPage(x, page);
  const everything = [...all.gear, ...all.weapons, ...all.mags, ...all.bags, ...all.ammo, ...all.builds, ...all.sgear];
  const gearAll = all.gear.filter(on), weaponList = all.weapons.filter(on), ammoList = all.ammo.filter(on), magList = all.mags.filter(on), bagList = all.bags.filter(on), buildEntryList = all.builds.filter(on), sgearList = all.sgear.filter(on);
  const gearList = WORKSHOP_GEAR_GROUPS.flatMap(([k]) => gearAll.filter(e => workshopGearGroup(e.def.kind) === k));   // 照部位排（跟畫面上的分組一樣）
  const list = [...weaponList, ...magList, ...bagList, ...ammoList, ...buildEntryList, ...gearList, ...sgearList];   // 隊員裝備排最下面   // 武器、彈匣、背包、子彈排在裝備上面
  if (!list.some(e => e.key === wsPick)) wsPick = list[0] ? list[0].key : null;   // 跟背包一樣：自動選第一格
  const tile = e => '<button type="button" class="ws-tile' + (e.kind === 'build' ? ' build' : '') + (e.kind === 'ammo' ? ' owned' : e.lv ? tier(e.lv) + ' owned' : e.canDev ? ' unowned' : ' locked') + (wsPick === e.key ? ' sel' : '') + '" data-ws-pick="' + e.key + '" aria-pressed="' + (wsPick === e.key) + '">' +
    '<span class="ws-tile-icon">' + e.icon + '</span><b>' + e.name + '</b>' + (e.kind === 'ammo' ? '<em>' + e.have + ' 發</em>' : e.lv && !e.typeOnly ? '<em>Lv' + e.lv + '</em>' : '') + (e.tileFace ? '<span class="ws-wearer" data-char="' + e.tileFace.id + '"><span class="ws-wearer-face"><img src="' + e.tileFace.src + '" alt=""></span>' + (e.tileNote ? '<u>' + e.tileNote + '</u>' : '') + '</span>'
      : e.tileNote ? '<u' + (e.typeOnly ? ' class="ws-own"' : '') + '>' + e.tileNote + '</u>' : '') + '</button>';   // tileFace：升級裝備頁穿著的人的頭像，名字標籤在頭像下面   // 製作裝備頁（typeOnly）：不寫等級，「持有幾件」放右下角   // tileNote：新版裝備這一件在誰身上（js/gear-v2.js）   // 子彈：右上角寫身上有幾發
  const section = (title, items) => items.length ? '<h3>' + title + '</h3><div class="ws-tiles">' + items.map(tile).join('') + '</div>' : '';
  const empty = WORKSHOP_PAGE_EMPTY[page] || '';
  // 下方說明欄（跟背包的說明欄一樣：大圖｜名稱、說明、數值｜按鈕）
  const e = list.find(x => x.key === wsPick);
  let info;
  if (!e) info = '<div class="bag-detail-empty"><span>🔧</span><p>' + empty + '</p></div>';
  else {
    const img = e.image ? '<img src="' + e.image + '" alt=""' + (e.kind === 'weapon' ? ' class="weapon"' : '') + '>' : '<i class="bag-gear-emoji">' + e.emoji + '</i>';
    // 五塊（名稱、標籤、說明、效果框、按鈕）每件各自的位置、大小、字級、改過的字：js/workshop-config.js 的 workshopInfoPartAttr／workshopInfoLabel（工坊的 key：裝備＝id、其他照原本的）
    const wk = e.wk || (e.key.startsWith('g:') ? e.key.slice(2) : e.key), part = p => typeof workshopInfoPartAttr === 'function' ? workshopInfoPartAttr(wk, p) : '';
    const L = (p, f, txt) => typeof workshopInfoLabel === 'function' ? workshopInfoLabel(wk, p, f, txt, { lv: e.lv, next: e.lv + 1 }) : txt;
    const tags = e.kind === 'ammo' ? '<span class="bag-tag effect">子彈</span>' : (e.lv ? '<span class="bag-tag effect">' + L('tag', 'lv', 'Lv' + e.lv) + '</span>' : e.canDev ? '<span class="bag-tag">' + L('tag', 'dev', '未開發') + '</span>' : '<span class="bag-tag">' + L('tag', 'field', '戰鬥區域取得') + '</span>') + (e.worn ? '<span class="bag-tag worn">穿戴中</span>' : '') + (e.extraTags || '');   // extraTags：新版裝備的「全隊可穿」「持有幾件」（js/gear-v2.js）
    let stats, btn, ready = '';   // ready：已經組好價錢的按鈕（製作一件、購買），不用再套 workshopPriceBtn
    if (e.lv && page === 'make' && e.extraBtn) {   // 製作裝備頁：開發過的只能「製作一件」（升級在升級裝備頁）
      stats = '<div class="bag-gear-stat"><small>' + L('stats', 'now', '目前效果（Lv' + e.lv + '）') + '</small><b>' + wsColor(e.stat(e.lv)) + '</b></div>';
      ready = e.extraBtn;
    } else if (e.lv) {
      stats = '<div class="bag-gear-stat"><small>' + L('stats', 'now', '目前效果（Lv' + e.lv + '）') + '</small><b>' + wsColor(e.stat(e.lv)) + '</b></div>' +
        (e.lv < e.max ? '<div class="bag-gear-stat next"><small>' + L('stats', 'next', '升級後（Lv' + (e.lv + 1) + '）') + '</small><b>' + wsColor(e.stat(e.lv + 1)) + '</b></div>' : '');
      btn = e.kind === 'bullet' ? '<button type="button" class="ws-btn" disabled>已開發</button>'
        : e.lv < e.max ? '<button type="button" class="ws-btn" data-ws="' + e.buy + '">' + L('btn', 'up', '升級') + ' ' + cost(e.upCost) + '</button>' : '<button type="button" class="ws-btn" disabled>已達最高等級</button>';
    } else if (e.canDev) {
      stats = '<div class="bag-gear-stat next"><small>' + L('stats', 'dev', '開發後（Lv1）') + '</small><b>' + wsColor(e.stat(1)) + '</b></div>';
      btn = '<button type="button" class="ws-btn" data-ws="' + e.buy + '">' + (e.kind === 'sgear' ? '製作' : L('btn', 'dev', '開發')) + ' ' + cost(e.devCost) + '</button>';
    } else {
      stats = '<div class="bag-gear-stat where"><small>' + L('stats', 'where', '取得方式') + '</small><b>' + wsColor(e.where || '只能在戰鬥區域取得') + '</b></div>';
      btn = '<button type="button" class="ws-btn" disabled>尚未取得</button>';
    }
    // 經費：這一次開發／升級要花多少錢，寫在按鈕裡碎片的上面（能按的時候才有；錢不夠字變紅，js/workshop-config.js 的 workshopPriceBtn）
    const cash = e.lv ? (e.kind !== 'bullet' && e.lv < e.max ? e.upMoney || 0 : 0) : e.canDev ? e.devMoney || 0 : 0;
    const styled = ready || (typeof workshopInfoBtnStyle === 'function' ? workshopInfoBtnStyle(wk, btn) : btn);
    const priced = ready || (typeof workshopPriceBtn === 'function' ? workshopPriceBtn(styled, cash, cash > Math.floor(G.money || 0)) : styled);
    const tagsAll = tags + (e.kind === 'ammo' && typeof bulletSourceTag === 'function' && bulletSourceTag(e.def) ? '<span class="bag-tag">' + bulletSourceTag(e.def) + '</span>' : '');
    info = '<div class="bag-detail-image"' + workshopInfoImgStyle(e.def) + '>' + img + '</div><div class="ws-info-text"><div class="bag-gear-heading"><h3' + part('name') + '>' + e.name + '</h3><div class="bag-tags"' + part('tag') + '>' + tagsAll + '</div></div>' +
      (e.about ? '<p class="bag-desc"' + part('desc') + '>' + wsColor(e.about) + '</p>' : '') + '<div class="ws-info-stats"' + part('stats') + '>' + stats + '</div></div><div class="bag-actions"' + part('btn') + '>' + priced + '</div>';   // 按鈕本身的寬高字級；extraBtn：新版裝備的「製作一件」（js/gear-v2.js）
  }
  const count = pg => everything.filter(x => workshopOnPage(x, pg)).length;
  const tabs = '<div class="backpack-tabs ws-tabs" role="tablist">' + workshopTabs().map(([id, label]) =>
    '<button type="button" role="tab" data-ws-tab="' + id + '" class="' + (page === id ? 'active' : '') + '" aria-selected="' + (page === id) + '">' + label + ' <em>' + count(id) + '</em></button>').join('') + '</div>';
  // 右側：跟背包一樣的紙娃娃（溫特＋頭部、上身、下身、隨身物品 ×3），點格子＝選它來分解
  const dollSlot = (key, slotName, icon, name, lv, weapon) => '<div class="doll-slot' + (weapon ? ' weapon' : '') + (key ? ' filled' + tier(lv) : '') + (key && wsScrapSel === key ? ' sel' : '') + '"' + (key ? ' data-scrap="' + key + '"' : '') + ' title="' + slotName + '：' + (key ? name + ' Lv' + lv : '未裝備') + '">' +
    '<span>' + (key ? icon : '＋') + (key ? '<em>Lv' + lv + '</em>' : '') + '</span><small>' + (key ? name : slotName) + '</small></div>';
  const dollSlots = EQUIP_SLOTS.map(s => {
    const id = equipState.equipped[s.id], d = id && equipDef(id);
    return dollSlot(d ? id : null, s.name, d && equipIcon(d), d && d.name, d && gearKeyLv(id), false);
  }).join('');
  const art = '<img class="doll-art" src="' + EQUIP_PORTRAIT.image + '" alt="溫特" onerror="this.onerror=null;this.src=\'' + EQUIP_PORTRAIT.fallback + '\';this.classList.add(\'sprite\')">';
  const wornIds = new Set(Object.values(equipState.equipped).filter(Boolean));
  const spareKeys = typeof gearV2SpareList === 'function' ? gearV2SpareList() : EQUIPMENT.filter(d => equipState.owned[d.id] && !wornIds.has(d.id)).map(d => d.id);   // 新版：背包裡的每一件各列一格（js/gear-v2.js）
  const spare = spareKeys
    .map(key => { const d = equipDef(key), lv = gearKeyLv(key); return '<span class="wss-item' + tier(lv) + (wsScrapSel === key ? ' sel' : '') + '" data-scrap="' + key + '" title="' + d.name + ' Lv' + lv + '">' + equipIcon(d) + '<em>Lv' + lv + '</em></span>'; }).join('');
  // 補充彈藥頁：跟商店一樣的排版（左邊商品卡、右邊購物車），沒有下方說明欄（說明在滑鼠移上去的提示）
  const ammoShop = page === 'ammo' ? workshopAmmoShopHtml({ items: wsAmmoShopItems(ammoList), cash: Math.floor(G.money || 0), sel: wsPick && wsPick.startsWith('b:') ? wsPick.slice(2) : null }) : null;   // sel：點選的子彈，下方說明欄顯示它
  const side = ammoShop ? ammoShop.cart : page === 'build' ? '' : '<aside class="workshop-side"><h3>目前裝備</h3><div class="equip-doll">' + art + '<div class="doll-slots">' + dollSlots + '</div></div>' +
    '<h3>背包裡的裝備</h3>' + (spare ? '<div class="wss-grid">' + spare + '</div>' : '<p class="wss-empty">無</p>') +
    wsScrapBox() + '</aside>';   // 最下面：選到東西＝「分解裝備」，沒選＝換裝備的提示
  const SCROLLERS = ['.ws-scroll', '.workshop-side', '.workshop-main'];   // 會捲動的區塊（窄畫面時是 .workshop-main）
  const scroll = keepScroll ? SCROLLERS.map(q => workshopEl.querySelector(q)?.scrollTop || 0) : null;
  workshopEl.innerHTML = '<section class="workshop-card" data-ws-page="' + page + '" role="dialog" aria-modal="true" aria-label="諾亞的開發工坊">' +   // data-ws-page：每一頁頂部各自的顏色（css/style.css 最後面）
    '<header class="workshop-head">' + workshopHeadHtml() +   // 標題列的文字（開發工坊編輯器可以改：js/workshop-config.js）
    '<button type="button" class="workshop-close" aria-label="關閉（Esc）">×</button></header>' +   // 擁有的碎片數：畫面右下方本來就有，這裡不重複顯示
    '<div class="workshop-main"><div class="workshop-body">' + tabs +
    (ammoShop ? '<div class="ws-scroll ws-ammo-scroll">' + (ammoList.length ? '<div class="supply-shop-list ws-ammo-list">' + ammoShop.list + '</div>' : '<p class="ws-empty">' + empty + '</p>') + '</div>' + (ammoList.length ? ammoShop.info : '') :
    '<div class="ws-scroll">' + (list.length ? section('武器・彈匣・背包', [...weaponList, ...magList, ...bagList]) + section('子彈', ammoList) + workshopBuildGroups(buildEntryList, x => x.lv > 0).map(([t, xs]) => section(t, xs)).join('') + WORKSHOP_GEAR_GROUPS.map(([k, title]) => section(title, gearList.filter(e => workshopGearGroup(e.def.kind) === k))).join('') + section('隊員裝備', sgearList) : '<p class="ws-empty">' + empty + '</p>') + '</div>' +
    '<div class="ws-info' + (e ? '' : ' empty') + '">' + info + '</div>') + '</div>' + side + '</div></section>';
  if (scroll) SCROLLERS.forEach((q, i) => { const el = workshopEl.querySelector(q); if (el) el.scrollTop = scroll[i]; });
  if (typeof fitWorkshopDesc === 'function') fitWorkshopDesc(workshopEl);   // 說明盡量一行（js/workshop-config.js）
  attachWorkshopToast();
}
function openWorkshopResetScrap() { wsScrapSel = null; wsScrapArmed = false; wsPick = null; }
// page：要打開哪一頁（'make' 製作裝備／'up' 升級裝備／'ammo' 彈藥／'build' 開發建築物）
// 從諾亞的對話框打開時：對話不結束，只把對話框先藏起來（對話還在進行＝時間暫停、諾亞不會走掉）；
// 關掉工坊（× 或 Esc）時對話框再出現，可以接著按別的功能（例如做完裝備再去升級）。
let wsBackToDialogue = false;   // 這次工坊是不是從對話框打開的（關掉時要回到對話框）
const wsDialogueBox = () => document.getElementById('dialogueBox');
function openWorkshop(page) {
  if (typeof page === 'string' && WORKSHOP_PAGES.some(p => p[0] === page)) wsPage = page;
  ensureWorkshop();
  const box = wsDialogueBox();
  wsBackToDialogue = !!(typeof dialogueState !== 'undefined' && dialogueState && box && !box.classList.contains('hidden'));
  if (wsBackToDialogue) box.classList.add('hidden');   // 對話先藏起來，不結束
  else if (typeof closeDialogue === 'function') closeDialogue(true);
  if (typeof firstHintDone === 'function') firstHintDone('workshop');   // 諾亞頭上的首次提示不再飄（js/first-hints.js）
  workshopOpen = true; openWorkshopResetScrap(); Object.keys(keys).forEach(k => { keys[k] = false; });
  workshopEl.classList.remove('hidden'); renderWorkshop(false); sfx('menu');   // 先顯示再畫，才量得到欄位高度
}
function closeWorkshop(silent = false) {
  if (!workshopOpen) return;
  if (typeof wsTutorialBusy === 'function' && wsTutorialBusy()) return;   // 新手教學還在帶（結尾那張卡片之前）：先不能關（js/workshop-tutorial.js）
  workshopOpen = false; workshopEl.classList.add('hidden');
  const box = wsDialogueBox();
  if (wsBackToDialogue && typeof dialogueState !== 'undefined' && dialogueState && box) box.classList.remove('hidden');   // 回到跟諾亞的對話
  wsBackToDialogue = false;
  if (!silent) sfx('switch');
}
window.addEventListener('keydown', e => { if (workshopOpen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeWorkshop(); } }, true);
// 和諾亞對話時，對話框多四個選項：製作裝備、升級裝備、彈藥、開發建築物（.dialogue-ws，dialogue.js 的 openDialogue／closeDialogue 呼叫）
function onDialogueOpenedWorkshop(actor) {
  for (const btn of document.querySelectorAll('.dialogue-ws')) btn.classList.toggle('hidden', !(actor && actor.id === 'noah' && MAP_SAFE));
  if (actor && actor.id === 'noah' && MAP_SAFE && typeof wsTutorialMaybeStart === 'function') wsTutorialMaybeStart();   // 第一次跟諾亞說話：開發工坊新手教學（js/workshop-tutorial.js）
}
for (const btn of document.querySelectorAll('.dialogue-ws')) btn.addEventListener('click', () => openWorkshop(btn.dataset.wsOpen));
// 這一頁放哪些格子
function workshopOnPage(x, page) {
  if (page === 'make') return x.kind === 'sgear' || x.kind === 'weapon' ? !!x.canDev : x.kind === 'gear' && !x.inst && (x.lv > 0 ? !!x.extraBtn : !!x.canDev);   // 還沒開發的裝備；新版開發過的（再做一件）
  if (page === 'up') return ['gear', 'weapon', 'magazine', 'bag'].includes(x.kind) && x.lv > 0 && !x.typeOnly;   // 新版裝備：一件一格（inst）；「這一種」的格子（typeOnly）只放製作裝備頁
  if (page === 'ammo') return x.kind === 'ammo';
  if (page === 'build') return x.kind === 'build';
  return false;
}
const WORKSHOP_PAGE_EMPTY = { make: '所有裝備都已經開發好了！到「升級裝備」讓它們變強吧。', up: '還沒有可以升級的東西。先到「製作裝備」開發吧！', ammo: '目前沒有可以補充的子彈。', build: '沒有可以開發的建築。' };


applyWeaponLevels();

// Esc：先關格子的小視窗（不要直接把背包關掉）
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !equipMenu) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const id = equipMenu; equipMenu = null; sfx('switch'); renderEquipPanel();
  document.querySelector('#equipPanel [data-equip-slot="' + id + '"]')?.focus();
}, true);

// ---- 靠近隊員時的快捷鍵（js/render.js 畫頭上的「F 急救」「C 疏導」）----
// 附近倒下的隊員（站在 FIRST_AID.reach 格內）：頭上只出現「急救」；身上沒有異質急救包就不出現（救不回來）
function downedTeammateNear() {
  const p = G && G.player; if (!p || MAP_SAFE || p.hp <= 0 || itemCount('anomaly-firstaid') <= 0) return null;
  let best = null, bd = equipAidReach();
  for (const t of G.towers || []) { if (t.hp > 0) continue; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } }
  return best;
}
// 現在頭上有選項的那位隊員（暴走的優先，再來倒下的，最後是旁邊的隊員）
function promptTeammate() {
  const t = promptTeammate0();
  return t && typeof mrtSeparated === 'function' && mrtSeparated(t) ? null : t;   // 坐在溫特沒坐的捷運上被載走：不能急救、疏導（js/mrt-train.js）
}
function promptTeammate0() {
  if (!G || !G.player || G.player.sitting) return null;
  if (MAP_SAFE && !(typeof onSootheRoom === 'function' && onSootheRoom())) return null;   // 應變中心裡只有 2F疏導室可以疏導隊員（js/vitals.js）
  const urgent = typeof urgentSootheTarget === 'function' && urgentSootheTarget(); if (urgent) return urgent;
  const down = downedTeammateNear(); if (down) return down;
  const a = typeof interactionNearPlayer === 'function' && interactionNearPlayer();
  return a && a.kind === 'tower' && a.hp > 0 ? a : null;
}
// 按 F：旁邊的隊員能急救（受傷＋有急救包，或倒下＋有異質急救包）就急救，不然沒有作用（js/shop.js；杏仁水改成 E）
// 互動的第一優先：旁邊的隊員現在需要治療（有對應的急救包）或疏導（有污染、暴走）（js/game.js、js/render.js）
function teammateActionTarget() {
  const t = promptTeammate(); if (!t) return null;
  return (!MAP_SAFE && aidUsableOn(t)) || (t.hp > 0 && (t.taint > 0 || t.berserk)) ? t : null;   // 疏導室裡只有疏導（急救包在戰鬥區才能用）
}
function aidKeyTarget() { const t = promptTeammate(); return t && aidUsableOn(t) && !firstAid.channel ? t : null; }
// 按 C：疏導頭上有「C 疏導」的那位隊員（暴走、負荷很高的優先，見 promptTeammate）；疏導中再按一次 C＝取消
function sootheKeyTarget() { const t = promptTeammate(); return t && t.hp > 0 && (t.taint > 0 || t.berserk) ? t : null; }
window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'c' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (!G?.player || G.over || dialogueState || elevatorMenuOpen || mapTransitioning || G.player.hp <= 0) return;
  if (typeof playerChannel !== 'undefined' && playerChannel && playerChannel.kind === 'soothe') { e.preventDefault(); cancelChannel(); sfx('switch'); return; }
  const t = sootheKeyTarget(); if (!t) return;
  e.preventDefault(); soothe(t);
});
