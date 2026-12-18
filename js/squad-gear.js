/* ===== Y102隊員裝備（資料在 data/squad-gear.js）=====
   ・溫特在諾亞的開發工坊「隊員裝備」區製作（異質碎片＋經費，每次一件）→ 放進背包（背包多一個「隊員裝備」分頁）
   ・T-Pad「Y102隊員」→ 裝備頁：每位隊員 3 格（不分種類）；穿上＝從背包拿走一件，卸下＝放回背包（一件只能給一個人穿）
   ・同一種裝備，一位隊員只能穿一格（買了兩件也不能疊在同一人身上）
   ・穿著的裝備數值在 js/skills.js 的 applySkills() 一起套到 TYPES
   存檔：localStorage（SQUAD_GEAR_STORE）＝ { equip: { 隊員: [裝備 id 或 null ×3] } }
*/
const SQUAD_GEAR_STORE = 'tudrc_squad_gear_v1';
const SQUAD_GEAR_SLOTS = 3;   // 舊版：3 格不分種類；新版（data/equipment.js 的 GEAR_SYSTEM＝2）也是 3 格，但分成頭部、上身、隨身物品（js/gear-v2.js）
const SQUAD_GEAR_CATEGORY = { id: 'squadgear', name: '隊員物資', icon: '🎽' };
// 數值名稱（技能、裝備的 mods 共用；編輯器的下拉選單也用這份）。pct：加的時候用百分比顯示；unit：單位
const STAT_MOD_NAMES = {
  dmg: { name: '攻擊力' }, rate: { name: '攻擊速度', unit: '/秒' }, hp: { name: '最大 HP' }, range: { name: '射程', unit: ' 格' },
  defense: { name: '防禦（減傷）', pct: true }, accuracy: { name: '命中率', pct: true }, walkSpeed: { name: '移動速度' },
  hpRegen: { name: '每秒回復 HP' }, taint: { name: '每次攻擊增加的負荷' }, taintRegen: { name: '每秒減少的負荷' }, splash: { name: '攻擊範圍', unit: ' 格' },
  stun: { name: '麻痺時間', unit: ' 秒' }, confuse: { name: '混亂時間', unit: ' 秒' }, taunt: { name: '嘲諷範圍', unit: ' 格' },
  sense: { name: '感知範圍', unit: ' 格' }, 'burn.duration': { name: '燃燒時間', unit: ' 秒' }, 'burn.damage': { name: '燃燒每秒傷害' },
  'aura.rate': { name: '疏導量', unit: '/秒' }, 'aura.r': { name: '疏導光環範圍', unit: ' 格' }, 'aura.heal': { name: '每次疏導回復' },
  ultDmgBonus: { name: '大招傷害', pct: true }, ultCdCut: { name: '大招冷卻減少', pct: true },
  spMax: { name: '嚮導 SP 上限' }, spCostCut: { name: '疏導少花的 SP', pct: true },   // 嚮導專用（js/guide-sp.js）
  'parry.self': { name: '自己被打空的機率', pct: true }, knockback: { name: '擊退距離', unit: ' 格' }, aggroRange: { name: '發現敵人的距離', unit: ' 格' },
  skillHealUp: { name: '嚮導技能補血量', pct: true }, skillSootheUp: { name: '嚮導技能降負荷量', pct: true }, buffTimeUp: { name: '嚮導增益持續時間', pct: true },   // 嚮導專用（js/guide-skills.js）
};
// mods → 顯示用的文字（例：攻擊力 +10%、射程 +0.5 格）
function modsText(mods) {
  return (mods || []).filter(m => m && m.path).map(m => {
    const info = STAT_MOD_NAMES[m.path] || { name: m.path };
    if (m.mul != null) { const p = Math.round((Number(m.mul) - 1) * 100); return info.name + ' ' + (p >= 0 ? '+' : '') + p + '%'; }
    const v = Number(m.add) || 0;
    if (info.pct) { const p = Math.round(v * 100); return info.name + ' ' + (p >= 0 ? '+' : '') + p + '%'; }
    return info.name + ' ' + (v >= 0 ? '+' : '') + (Math.round(v * 100) / 100) + (info.unit || '');
  }).join('、');
}
// 嚮導會自己發動的技能（技能內容的 active，js/guide-skills.js 執行）→ 顯示用的文字
//   effect：技能效果那一行（例：全隊 HP +15）　note：補充說明（什麼時候發動、詠唱、SP、冷卻）
//   技能編輯器的「技能效果」「補充說明」空白時，就顯示這裡產生的字（改數字，文字跟著變）
const GUIDE_BUFF_LABEL = { atk: '攻擊力', def: '防禦率', spd: '攻擊速度' };
function guideActiveTexts(a) {
  if (!a) return { effect: '', note: '' };
  const near = a.range > 0 ? a.range + ' 格內' : '', who = a.one ? near + (a.soothe ? '負荷最高的隊員' : 'HP 最低的隊員') : near ? near + '的隊友' : '全隊', fx = [];   // 有設距離：寫成「5 格內的隊友」
  if (a.heal) fx.push(who + ' HP +' + a.heal);
  if (a.soothe) fx.push((a.heal ? '' : who) + '負荷 −' + a.soothe);
  if (a.wake) fx.push('暴走的隊員立刻清醒');
  const buffs = Object.entries(a.buff || {}).filter(([, v]) => v > 0);
  if (buffs.length) fx.push(who + buffs.map(([k, v]) => (GUIDE_BUFF_LABEL[k] || k) + ' +' + Math.round(v * 100) + '%').join('、') + (a.time ? '，持續 ' + a.time + ' 秒' : ''));
  const when = a.when === 'hpBelow' ? '有隊友 HP 低於 ' + Math.round((a.at || 0) * 100) + '% 時自動發動'
    : a.when === 'taintAbove' ? '有隊友負荷 ' + (a.at || 0) + ' 以上' + (a.orBerserk ? '或暴走' : '') + '時自動發動'
    : a.when === 'combat' ? '戰鬥中每 ' + (a.cd || 0) + ' 秒自動發動一次' : '自動發動';
  const parts = [when, a.cast > 0 ? '詠唱 ' + a.cast + ' 秒' : '不用詠唱', a.sp > 0 ? '花 ' + a.sp + ' SP' : '不花 SP'];
  if (a.when !== 'combat' && a.cd) parts.push('冷卻 ' + a.cd + ' 秒');
  return { effect: fx.join('，'), note: parts.join('；') + '。' };
}
// 沒有圖片的裝備：用 emoji 畫成小圖（商店、背包都要 <img>）
function squadGearImage(g) {
  if (g && g.image) return g.image;
  const icon = (g && g.icon) || '🎽';
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><text x="32" y="44" font-size="40" text-anchor="middle">' + icon + '</text></svg>');
}
// 下面這幾個用 function 寫：新版裝備（js/gear-v2.js）會換成新版的寫法
function squadGearList() { return typeof SQUAD_GEAR !== 'undefined' && Array.isArray(SQUAD_GEAR) ? SQUAD_GEAR : []; }
function squadGearById(id) { return squadGearList().find(g => g.id === id) || null; }
function squadGearEffect(g) { return (g && (g.effect || modsText(g.mods))) || ''; }
// 隊員身上第 i 格的名稱、這件能不能放第 i 格、要放哪一格（舊版：3 格不分種類；新版改成分部位，js/gear-v2.js）
function squadGearSlotName(i) { return '裝備 ' + (i + 1); }
function squadGearFits(id, slot) { return true; }
function squadGearSlotFor(type, id, slot) { return slot != null ? slot : squadGearOf(type).indexOf(null); }
// 開發工坊編輯器調的圖片大小、位移、製作要花的碎片：存在 data/workshop.js 的 items['sg:裝備id']
const squadGearLook = id => (typeof WORKSHOP_CONFIG !== 'undefined' && WORKSHOP_CONFIG.items && WORKSHOP_CONFIG.items['sg:' + id]) || {};
// 圖片大小、位移套用到遊戲裡每個顯示這張圖的地方（背包、裝備欄、T-Pad…）：照圖片路徑寫一條樣式，以後新增的畫面也會自動跟著。
// 開發工坊的格子、說明欄有自己的設定，不重複套用；位移是在工坊格子（約 63px）裡調的，其他地方照比例換算。
function applySquadGearLook() {
  const rules = squadGearList().map(g => {
    const o = squadGearLook(g.id), s = o.iconScale > 0 ? o.iconScale / 100 : 1, x = (Number(o.iconX) || 0) / 63 * 100, y = (Number(o.iconY) || 0) / 63 * 100;
    if (!g.image || (s === 1 && !x && !y)) return '';
    return 'img[src="' + String(g.image).replace(/["\\]/g, '\\$&') + '"]:not(.ws-tile-icon img, .ws-info img) { scale: ' + s + '; translate: ' + x + '% ' + y + '%; }';
  }).join('\n');
  if (!rules) return;
  const el = document.createElement('style'); el.id = 'sgearLookStyle'; el.textContent = rules; document.head.appendChild(el);
}
applySquadGearLook();
// data/squad-gear.js 的存檔文字（Y102隊員裝備編輯器、開發工坊編輯器共用，兩邊存出來才會一樣）
const squadGearFileText = gear => '/* ===== Y102隊員裝備（由「🧑‍🚀 Y102隊員裝備／技能編輯器」匯出，整段覆蓋即可）=====\n' +
  '   溫特在諾亞的開發工坊製作（異質碎片＋price 當經費），做好放進背包；在 T-Pad「Y102隊員」→ 裝備頁給隊員穿（每人 3 格、不分種類，一件只能給一個人穿）。\n' +
  '   每件：{ id, name：名稱, icon：沒有圖片時用的 emoji, image：圖片路徑（可不填）, price：價錢, desc：裝備說明, effect：裝備數值（顯示用；空白＝依 mods 自動產生）, mods：實際改的數值 }\n' +
  '   mods 的寫法跟技能一樣：{ path: 數值名稱, mul: 乘多少 } 或 { path, add: 加多少 }。 */\n' +
  'const SQUAD_GEAR = ' + JSON.stringify(gear, null, 2) + ';\n';

// ---- 放進物品清單：背包、存檔都認得這些 id ----
function syncSquadGearItems() {
  if (typeof ITEMS === 'undefined') return;
  if (typeof ITEM_CATEGORIES !== 'undefined' && !ITEM_CATEGORIES.some(c => c.id === SQUAD_GEAR_CATEGORY.id)) ITEM_CATEGORIES.push({ ...SQUAD_GEAR_CATEGORY });
  for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].squadGear) ITEMS.splice(i, 1);
  for (const g of squadGearList()) ITEMS.push({ id: g.id, name: g.name, category: SQUAD_GEAR_CATEGORY.id, image: squadGearImage(g), desc: g.desc || '', effect: squadGearEffect(g), note: '在諾亞的開發工坊製作；在 T-Pad「Y102隊員」→ 裝備頁，或裝備箱的防具視窗給隊員穿', squadGear: true });
}
if (typeof GEAR_SYSTEM === 'undefined' || GEAR_SYSTEM !== 2) syncSquadGearItems();   // 新版：背包裡的裝備改由 js/gear-v2.js 放進物品清單
// ---- 諾亞的開發工坊：製作隊員裝備（js/equipment.js 的 workshopEntries／workshopBuy 會呼叫）----
// 價錢 0 的不能做（跟以前「商店不賣」一樣）；每按一次做一件放進背包，可以一直做（幾位隊員就做幾件）
function squadGearHave(id) { return (typeof supplyInventory !== 'undefined' ? supplyInventory.get(id) || 0 : 0) + Object.values(squadGearState.equip).filter(list => (list || []).includes(id)).length; }
const squadGearDevCost = g => {
  const d = (typeof SQUAD_GEAR_DEV !== 'undefined' && (SQUAD_GEAR_DEV[g.id] || SQUAD_GEAR_DEV.default)) || { shards: 20 };
  const edited = squadGearLook(g.id).cost;   // 開發工坊編輯器改過要花幾個碎片
  return { shards: Number.isFinite(edited) ? edited : d.shards | 0, money: Number.isFinite(d.money) ? d.money : Math.max(0, Number(g.price) || 0) };
};
function squadGearWorkshopEntries() {
  return squadGearList().filter(g => g.price > 0).map(g => {
    const have = squadGearHave(g.id), cost = squadGearDevCost(g);
    return { key: 'sg:' + g.id, kind: 'sgear', def: { ...g, ...squadGearLook(g.id) }, name: g.name, lv: 0, max: 1, icon: wsAmmoIcon('<img src="' + squadGearImage(g) + '" alt="">', squadGearLook(g.id)), image: squadGearImage(g), emoji: g.icon || '🎽',
      tag: '隊員裝備', worn: false, about: workshopSquadGearAbout(g, have, squadGearLook(g.id).aboutTail),
      stat: () => squadGearEffect(g), canDev: true, where: '', devCost: cost.shards, upCost: 0, devMoney: cost.money, buy: 'sg:' + g.id };
  });
}
function squadGearWorkshopBuy(kind, id) {
  if (kind !== 'sg') return false;
  const g = squadGearById(id); if (!g || !(g.price > 0)) return true;
  if (typeof bagCanApply === 'function' && !bagCanApply([[id, 1]])) { showWorkshopToast('背包空間不足', true); return true; }
  const cost = squadGearDevCost(g);
  if (!spendWorkshop(cost.shards, cost.money)) return true;
  supplyInventory.set(id, (supplyInventory.get(id) || 0) + 1);
  if (typeof saveGame === 'function') saveGame();
  workshopLevelFx('craft', g.name);   // 升級特效（js/equipment.js）
  showWorkshopToast('🎽 諾亞做好了「' + g.name + '」，放進背包了（共 ' + squadGearHave(id) + ' 件）');
  return true;
}

// ---- 誰穿了什麼 ----
let squadGearState = { equip: {} };
try { const s = JSON.parse(localStorage.getItem(SQUAD_GEAR_STORE) || 'null'); if (s && s.equip) squadGearState = s; } catch (_) {}
function saveSquadGear() { try { localStorage.setItem(SQUAD_GEAR_STORE, JSON.stringify(squadGearState)); } catch (_) {} }
function squadGearOf(type) {
  const list = squadGearState.equip[type] || [];
  return Array.from({ length: SQUAD_GEAR_SLOTS }, (_, i) => (list[i] && squadGearById(list[i]) ? list[i] : null));
}
function squadGearMods(type) { return [...new Set(squadGearOf(type).filter(Boolean))].flatMap(id => squadGearById(id).mods || []); }   // 同一種只算一次（舊存檔可能疊過）
// 這位隊員的另一格已經穿著同一種裝備嗎？回傳那一格（0 起算），沒有＝-1
function squadGearWornAt(type, id, slot) { return squadGearOf(type).findIndex((g, i) => g === id && i !== slot); }
// 穿上：背包裡要有一件；那一格原本有穿的放回背包
function equipSquadGear(type, slot, id) {
  if (!bagCanManageEquipment()) { systemNotice('請到營地帳篷調整隊員物資', true); return false; }
  if (!squadGearById(id) || typeof supplyInventory === 'undefined' || !(supplyInventory.get(id) > 0)) return false;
  if (squadGearWornAt(type, id, slot) >= 0) { systemNotice('同一件裝備只能穿一格', true); return false; }
  const list = squadGearOf(type), old = list[slot];
  if (!bagCanApply([[id, -1], ...(old ? [[old, 1]] : [])])) { systemNotice('背包空間不足，無法換下原本的裝備', true); return false; }
  const n = supplyInventory.get(id); if (n <= 1) supplyInventory.delete(id); else supplyInventory.set(id, n - 1);
  if (old) supplyInventory.set(old, (supplyInventory.get(old) || 0) + 1);
  list[slot] = id; squadGearState.equip[type] = list;
  afterSquadGearChange(type); return true;
}
function unequipSquadGear(type, slot) {
  if (!bagCanManageEquipment()) { systemNotice('請到營地帳篷調整隊員物資', true); return false; }
  const list = squadGearOf(type), old = list[slot]; if (!old) return false;
  if (carryRoom(old) < 1) { systemNotice('背包空間不足，無法卸下裝備', true); return false; }
  if (typeof supplyInventory !== 'undefined') supplyInventory.set(old, (supplyInventory.get(old) || 0) + 1);
  list[slot] = null; squadGearState.equip[type] = list;
  afterSquadGearChange(type); return true;
}
function afterSquadGearChange(type) {
  saveSquadGear();
  if (typeof applySkills === 'function') applySkills();
  if (typeof refreshLiveSentries === 'function') refreshLiveSentries(type);
  if (typeof saveGame === 'function') saveGame();   // 背包數量也存起來
  checkAchievements('squadMaxed');   // 成就「富國強兵」：Y102 全員技能點滿、裝備穿滿（js/achievements.js）
}
if (typeof applySkills === 'function') applySkills();
