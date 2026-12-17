// ============================================================
//  商店：便利商店、飲料店、販賣機共用購物介面
//  ・左邊商品、右邊購物車；結帳後東西放進背包（背包在 js/backpack.js）
//  ・補給：醫療包恢復 HP、杏仁水恢復 SP；戰鬥中按 1～0 快速使用（下方資訊條的快捷格）
//  ・零食、飲料：送禮用（js/gifts.js）
//  ・商品資料在 data/supplies.js
//  ・便利商店：只能在 1 樓 HOME Mart 的結帳櫃台（SHOP_COUNTER）靠近按 Spacenter 打開
//  ・飲料店：地圖編輯器「街道」分類的飲料店素材靠近按 Spacenter 打開，只賣飲料
//  ・販賣機：地圖上的販賣機（素材 id 或圖檔名含 vending）靠近按 Spacenter，用同一個介面，但只賣飲料（kind: 'drink'），購物車跟商店分開；都不收東西（不能賣出）
//    紫色的是後室販賣機：只賣杏仁水（BACKROOM_VENDING，$40），每台限量 3 瓶（BACKROOM_VENDING_MAX），重新部署才補滿
//    2F應變中心的兩台（EOC_VENDING）：紅＝零食、綠＝飲料，各隨機 6 種、每種最多 3 個，每 10 分鐘（現實時間）重新抽、補滿
//  ・溫特的持有上限（CARRY_LIMIT，在 js/backpack.js）：買到上限就不能再加進購物車
//  ・後室商店也賣全部的零食、飲料
//  ・後室商店：地圖編輯器「後室便利商店櫃台」靠近按 Spacenter。賣 BACKROOM_SHOP.stock（杏仁水只有這裡買得到），
//    也可以把背包裡的東西賣掉換錢（賣到的錢算進作戰經費，回基地時一起帶回去）
//  ・賣出：便利商店、飲料店、後室商店都收（販賣機不收）；身上的特殊子彈也能一發一發賣，賣價＝開發工坊子彈價的一半
// ============================================================
const supplyShop = document.getElementById('supplyShop');
const supplyShopList = document.getElementById('supplyShopList');
const shopCartList = document.getElementById('cartList');
const storeCart = new Map(), vendingCart = new Map(), drinkShopCart = new Map(), vendingCarts = { red: new Map(), green: new Map(), purple: new Map() };   // 購物車：商品 id → 數量（結帳後才放進背包）；一般商店與飲料店分開
let shopCart = storeCart;
let supplyShopOpen = false, supplyShopTab = 'all';
let vendingMode = false, drinkShopMode = false;   // 販賣機或飲料店模式都只賣飲料
const VENDING = { kinds: ['drink'], reach: 1, match: (id, t) => /vending/.test(id) || /vending-machine/.test(String(t && t.file || '')) };   // 賣什麼、離販賣機邊緣幾格內按得到、哪些素材算販賣機（素材 id 或圖檔名含 vending）
const SHOP_COUNTER = { reach: 1.2, match: id => id === 'tile_cvs_checkout_counter' };   // 商店的結帳櫃台（地圖編輯器「結帳櫃台」）
const DRINK_SHOP = { kinds: ['drink'], reach: 1.2, match: id => String(id).startsWith('tile_street_drink_shop_') };
// 後室商店：stock＝賣什麼（price 沒寫就用商品本身的價錢）；sellRate＝賣掉的東西拿回原價的幾成；sellPrice＝沒有原價的東西賣多少
const BACKROOM_SHOP = {
  reach: 1.2, match: id => id === 'tile_cvs_checkout_counter_backroom',
  stock: [{ id: 'almond-water' }, { id: 'thermos' }, { id: 'firstaid' }, { id: 'adrenaline' }, { id: 'eye-drops' }, { id: 'battery', price: 20 }, { id: 'graffiti' }, { id: 'toolbox' }],
  sellRate: .5, crystalSellPrice: 5, crystalSellPack: 20, sellPrice: { battery: 10 },   // crystalSellPack：異質碎片「賣一組」一次賣幾個
};
const BACKROOM_ONLY = ['almond-water'];   // 只有在後室（戰鬥地圖）裡的店買得到；基地的便利商店、飲料店、販賣機不賣
// 後室（戰鬥地圖）裡的販賣機、飲料店（60BLUE）賣什麼；基地裡的照舊只賣飲料
const BACKROOM_VENDING = [{ id: 'almond-water', price: 40 }];   // 紫色的後室販賣機（不管在哪張地圖）：杏仁水比便利商店便宜，但每台有限量（BACKROOM_VENDING_MAX）
const BACKROOM_VENDING_MAX = 3;   // 每台紫色販賣機最多賣幾瓶；賣完要重新部署這張地圖才補滿（2026-12-15 nakedwind 定）
const BACKROOM_DRINKSHOP = [{ id: 'almond-water', price: 55 }, { id: 'thermos', price: 75 }];   // 後室的飲料店（50嵐／60BLUE）
// 每台紫色販賣機已經賣掉幾瓶：「哪張地圖、第幾格」→ 賣掉的數量；跟著存檔走，重新部署時清掉（js/combat-progress.js 的 resetMapLoot）
const backroomVendingSold = new Map();
let backroomVendingToken = null;   // 現在打開的是哪一台紫色販賣機
const backroomVendingTokenOf = stamp => JSON.stringify([MAP.id || MAP_INDEX, 'vending', stamp.c, stamp.r]);
const backroomVendingLeft = () => backroomVendingToken ? Math.max(0, BACKROOM_VENDING_MAX - (backroomVendingSold.get(backroomVendingToken) || 0)) : 0;
let backroomMode = false, backroomTab = 'buy';   // backroomTab：buy 購買／sell 賣出（便利商店、飲料店、後室商店都能賣；販賣機不收）
const shopCanSell = () => !vendingMode;
const backroomCart = new Map();
// 暫時開放後室商店購買全部特殊子彈；一般子彈本來就是無限。
// 一次賣一組（pack＝這種子彈的一組幾發，data/equipment.js 的 max，目前都是 BULLET_SET＝20 發）；購物車的數量＝幾組
// 一發的價錢跟諾亞開發工坊的「補充彈藥」頁同一份：data/equipment.js 的 BULLET_PRICE（開發工坊編輯器可以改，js/workshop-config.js 的 bulletPrice），一組＝一發 × pack
function backroomBulletStock() {
  return Object.entries(BULLETS).filter(([id, b]) => id !== 'pistol' && !b.removed).map(([id, b]) => {
    const pack = Math.max(1, b.max | 0 || 1);
    return { id: 'shop-bullet:' + id, bullet: id, pack, name: b.name, image: b.image, kind: 'ammo', price: bulletPrice(id) * pack,
      effect: '一組 ' + pack + ' 發・持有 ' + bulletCount(id) + ' 發' };
  });
}
// ---- 零食、飲料：溫特身上每一種最多帶幾個 ----
// 溫特的持有上限：CARRY_LIMIT、carryMax、carryRoom 在 js/backpack.js
// ---- 2F應變中心的兩台販賣機：紅＝零食、綠＝飲料 ----
// slots＝每台賣幾種（每次補貨時從全部的零食／飲料裡隨機抽）；max＝每種補滿時有幾個；refillMin＝幾分鐘（現實時間）補一次貨
// 庫存存在瀏覽器（store），關掉遊戲時間也照算；開新遊戲會重設（js/new-game.js）
const EOC_VENDING = { map: '2F應變中心', kinds: { red: 'snack', green: 'drink' }, names: { red: '零食販賣機', green: '飲料販賣機' }, slots: 6, max: 3, refillMin: 10, store: 'tudrc_vending_stock_v1' };   // names：頭上的提示、互動提示、購物視窗標題都用這個名字
let vendingColor = null;   // 目前打開的是哪一台（red／green／purple；紅綠只賣飲料，2F應變中心的紅綠見 EOC_VENDING；purple＝後室販賣機，只賣杏仁水）
function vendingColorOf(id) {
  const file = String((mapTileById(id) || {}).file || '');
  return /vending_purple|vending-machine-purple/.test(id + ' ' + file) ? 'purple'
    : /vending_red|vending-machine-red/.test(id + ' ' + file) ? 'red' : /vending_green|vending-machine-green/.test(id + ' ' + file) ? 'green' : null;
}
// 販賣機要顯示的名字：2F應變中心的紅＝零食販賣機、綠＝飲料販賣機（EOC_VENDING.names），其他地方的都叫「販賣機」
function vendingLabelOf(id) {
  const onEoc = typeof MAP_SAFE !== 'undefined' && MAP_SAFE && MAP && String(MAP.name || '').trim() === EOC_VENDING.map;
  return (onEoc && EOC_VENDING.names[vendingColorOf(id)]) || '販賣機';
}
const isEocVending = () => !!vendingColor && typeof MAP_SAFE !== 'undefined' && MAP_SAFE && MAP && String(MAP.name || '').trim() === EOC_VENDING.map;
function eocVendingState() {
  const period = EOC_VENDING.refillMin * 60000, now = Date.now();
  let st = null; try { st = JSON.parse(localStorage.getItem(EOC_VENDING.store) || 'null'); } catch (_) {}
  if (!st || !(st.at > 0) || now - st.at >= period || now < st.at) {
    st = { at: st && st.at > 0 && now >= st.at ? st.at + Math.floor((now - st.at) / period) * period : now };   // 照 10 分鐘一格往前推，補貨時間不會越拖越晚
    for (const [color, kind] of Object.entries(EOC_VENDING.kinds)) {
      const pool = SUPPLIES.filter(item => item.kind === kind && !item.special).map(item => item.id).sort(() => Math.random() - .5);
      st[color] = Object.fromEntries(pool.slice(0, EOC_VENDING.slots).map(id => [id, EOC_VENDING.max]));   // 商品 id → 剩幾個
    }
    try { localStorage.setItem(EOC_VENDING.store, JSON.stringify(st)); } catch (_) {}
  }
  return st;
}
const eocVendingMinutesLeft = () => Math.max(1, Math.ceil((eocVendingState().at + EOC_VENDING.refillMin * 60000 - Date.now()) / 60000));
// 這一格還能放幾個進購物車：子彈上限、零食飲料的持有上限、販賣機的庫存
function shopRoom(item) {
  const reserved = new Map(supplyInventory);
  for (const [id, n] of shopCart) if (id !== item.id && !shopItemById(id)?.bullet) reserved.set(id, (reserved.get(id) || 0) + n);
  let room = item.bullet ? Infinity : carryRoom(item, reserved);
  if (item.bullet) {   // 子彈：購物車裡別的子彈會多佔掉的格數先扣掉，剩下的才是這種放得下的
    let extra = 0;
    for (const [id, n] of shopCart) { const o = n > 0 && id !== item.id && shopItemById(id), b = o && o.bullet; if (b) extra += bulletStacks(b, bulletCount(b) + n * (o.pack || 1)) - (bulletOwned(b) ? bulletStacks(b) : 0); }   // n＝幾組
    room = Math.floor(bulletRoom(item.bullet, extra) / (item.pack || 1));   // 放得下幾組（湊不滿一組的不賣）
  }
  if (vendingMode && isEocVending()) room = Math.min(room, (eocVendingState()[vendingColor] || {})[item.id] || 0);
  if (vendingMode && vendingColor === 'purple') room = Math.min(room, backroomVendingLeft());   // 紫色後室販賣機：這台還剩幾瓶
  return room;
}
function backroomStock(stock = BACKROOM_SHOP.stock) {
  return stock.map(s => {
    const base = supplyById(s.id) || (typeof itemById === 'function' ? itemById(s.id) : null); if (!base) return null;
    return { ...base, price: s.price ?? base.price, kind: s.kind || base.kind || base.category || 'material' };   // s.kind：指定放在商店哪個分頁
  }).filter(Boolean);
}
// 基地（應變中心）便利商店另外加賣的道具（不在 data/supplies.js 的補給清單裡）：
// 價錢跟後室商店同一份（BACKROOM_SHOP.stock 裡寫的 price），改那裡兩邊一起變；kind＝放在哪個分頁（medical＝🩹 補給）
const BASE_SHOP_EXTRA = [{ id: 'battery', kind: 'medical' }];
const baseShopExtra = () => backroomStock(BASE_SHOP_EXTRA.map(s => ({ ...s, price: (BACKROOM_SHOP.stock.find(b => b.id === s.id) || {}).price })));
// 基地：便利商店賣一般商品、販賣機和飲料店只賣飲料；後室：販賣機、60BLUE 照上面的清單，便利商店多賣杏仁水
// 後室道具（special）只有後室商店賣
const shopItems = () => backroomMode ? [...backroomStock().filter(item => item.kind !== 'snack' && item.kind !== 'drink'), ...backroomBulletStock()]   // 後室商店暫不販售零食、飲料，保留補給與子彈
  : vendingMode && isEocVending() ? Object.keys(eocVendingState()[vendingColor] || {}).map(supplyById).filter(Boolean)   // 2F應變中心的販賣機：這次抽到的 6 種
  : vendingMode ? (vendingColor === 'purple' ? backroomStock(BACKROOM_VENDING) : SUPPLIES.filter(item => VENDING.kinds.includes(item.kind)))   // 紫色後室販賣機：杏仁水；其他販賣機：只賣飲料
  : drinkShopMode ? (MAP_SAFE ? SUPPLIES.filter(item => VENDING.kinds.includes(item.kind)) : backroomStock(BACKROOM_DRINKSHOP))
  : [...SUPPLIES.filter(item => !item.special && (!MAP_SAFE || !BACKROOM_ONLY.includes(item.id))), ...(MAP_SAFE ? baseShopExtra() : [])];   // 基地便利商店多賣電池（BASE_SHOP_EXTRA）；隊員裝備改到諾亞的開發工坊製作（js/squad-gear.js）
const shopItemById = id => shopItems().find(item => item.id === id) || null;
// 賣掉一個能拿多少錢（0＝不能賣：重要物品、回憶碎片這類 noDrop 的、沒有價錢的）
const CRYSTAL_SELL_ITEM = {id:'anomalous-crystals',name:'異質碎片',image:'images/碎片鑰匙/anomalous-shard.png'};
// 賣子彈：身上的特殊子彈（一般子彈無限，不能賣）一次賣 1 發，賣價＝開發工坊的子彈價錢 × sellRate（跟其他東西一樣拿回一半），至少 $1
const SELL_BULLET = 'sell-bullet:';   // 賣出清單裡子彈的代號前綴，例如 sell-bullet:tranq
const sellBulletItem = id => ({ id: SELL_BULLET + id, bullet: id, name: BULLETS[id].name, image: BULLETS[id].image });
function sellableBullets() {   // 身上有、能賣的子彈：[子彈 id, 幾發]
  return Object.keys(BULLETS).filter(id => id !== 'pistol' && !BULLETS[id].removed && bulletOwned(id) && bulletCount(id) > 0).map(id => [id, bulletCount(id)]);
}
function sellPriceOf(item) {
  if(item?.id===CRYSTAL_SELL_ITEM.id)return backroomMode?BACKROOM_SHOP.crystalSellPrice:0;
  if (item?.bullet) return Math.max(1, Math.floor(bulletPrice(item.bullet) * BACKROOM_SHOP.sellRate));
  if (!item || item.noDrop || item.category === 'key') return 0;
  if (BACKROOM_SHOP.sellPrice[item.id] != null) return BACKROOM_SHOP.sellPrice[item.id];
  const sup = supplyById(item.id);
  return sup && sup.price ? Math.max(1, Math.floor(sup.price * BACKROOM_SHOP.sellRate)) : 0;
}
// 補給的效果（商品資料的 use）：hp＝醫療包恢復 HP（Q）、sp＝杏仁水恢復 SP（E）
const SUPPLY_KIND = {
  hp: { name: '醫療包', stat: 'HP', key: 'Q', icon: '❤', color: '#79dbad' },
  sp: { name: '杏仁水', stat: 'SP', key: 'E', icon: '✦', color: '#8cc7ff' },
};
const SHOP_KIND_ORDER = ['medical', 'snack', 'drink', 'squadgear', 'ammo'];   // 商店排序：補給 → 零食 → 飲料 → 隊員裝備 → 子彈（後室商店的子彈放最下面）
const supplyById = id => SUPPLIES.find(entry => entry.id === id);
function supplyEffect(item) { return item.use ? `${SUPPLY_KIND[item.use].stat} +${item.restore}` : '送禮用'; }
function supplyNeed(use) { return !G?.player ? 0 : use === 'hp' ? G.player.maxhp - G.player.hp : G.guideMax - G.guide; }
function supplyOwnedCount(use) { return SUPPLIES.reduce((sum, item) => sum + (item.use === use ? supplyInventory.get(item.id) || 0 : 0), 0); }
// 快捷使用時挑哪一個：剛好能補滿的裡面挑最小的（不浪費）；都補不滿就挑恢復最多的
function pickSupply(use) {
  const need = supplyNeed(use), owned = SUPPLIES.filter(item => item.use === use && supplyInventory.get(item.id) > 0);
  return owned.filter(item => item.restore >= need).sort((a, b) => a.restore - b.restore)[0] || owned.sort((a, b) => b.restore - a.restore)[0] || null;
}
function renderSupplyStatus() {   // 滑到商品上：下方資訊條的 HP／SP 條會亮出這個商品能補多少
  const bars = [['hp', 'playerHpBar', G?.player?.hp || 0, G?.player?.maxhp || 1], ['sp', 'playerEnergyBar', G?.guide || 0, G?.guideMax || 1]];
  for (const [kind, id, now, max] of bars) {
    const gain = document.getElementById(id)?.parentElement.querySelector('.gain'); if (!gain) continue;
    const add = supplyShopOpen && supplyHover && supplyHover.use === kind ? Math.min(supplyHover.restore, max - now) : 0;
    gain.style.left = Math.min(100, now / max * 100) + '%';
    gain.style.width = Math.max(0, add / max * 100) + '%';
  }
}
let supplyHover = null;
function renderSupplyShop() {
  if (!supplyShopList || !shopCartList) return;
  const money = Math.floor(G?.money || 0), left = money - cartTotal();   // left：扣掉購物車後還能花的錢
  document.getElementById('shopMoney').textContent = money;
  document.querySelectorAll('[data-supply-tab]').forEach(tab => {
    const n = shopItems().filter(item => tab.dataset.supplyTab === 'all' || item.kind === tab.dataset.supplyTab).length;
    tab.querySelector('em').textContent = n;
  });
  renderBackroomTabs();
  supplyShop.classList.toggle('selling', shopCanSell() && backroomTab === 'sell');
  if (shopCanSell() && backroomTab === 'sell') { renderSellList(money); renderCart(money); return; }
  // 分類分頁只有便利商店看得到；販賣機、飲料店、後室商店把分頁藏起來了，所以不能套用上次在便利商店點的分類
  // （不然在便利商店點過「飲料」，後室 60BLUE 賣的杏仁水是「補給」，就會整排被藏掉、看起來沒東西賣）
  const visible = shopItems().filter(item => vendingMode || backroomMode || drinkShopMode || supplyShopTab === 'all' || item.kind === supplyShopTab)
    .sort((a, b) => (SHOP_KIND_ORDER.indexOf(a.kind) - SHOP_KIND_ORDER.indexOf(b.kind)) || a.price - b.price);   // 補給 → 零食 → 飲料，各自由便宜到貴
  supplyShopList.innerHTML = visible.map(item => {
    const use = item.use && SUPPLY_KIND[item.use], inCart = shopCart.get(item.id) || 0, short = item.price - left;
    const full = inCart >= shopRoom(item);
    const left2 = isEocVending() ? (eocVendingState()[vendingColor] || {})[item.id] || 0 : vendingMode && vendingColor === 'purple' ? backroomVendingLeft() : null, owned = supplyInventory.get(item.id) || 0;
    const limitTxt = left2 != null ? (left2 ? '剩 ' + left2 + ' 個' : '售完') : '';   // 販賣機剩幾個：放在效果下面第二行（持有幾個改成左上角的標籤）
    const haveN = item.bullet ? bulletCount(item.bullet) : owned, have = haveN + (item.bullet ? ' 發' : ' 個');   // 背包裡現在有幾個（子彈算發數）：圖片左上角的「持有」標籤，樣式 .shop-bag 在 css/style.css
    // 買不了更多時，圖片右上角的小標籤：應變中心販賣機剩下的都在購物車裡（或賣完了）＝售完；其他都是背包放不下（js/backpack.js 的 carryRoom）
    const fullTag = left2 != null && inCart >= left2 ? '售完' : '背包已滿';
    const effectLines = String(item.effect || '').split('・'), line2 = [...effectLines.slice(1), limitTxt].filter(Boolean).join('・');   // 效果文字有「・」（子彈：每份 1 發・持有 0 / 6）：點刪掉、後半段換到第二行   // 買滿：圖片右上角的小標籤
    return `<article class="shop-item ${item.kind} ${item.use || 'gift'}${full ? ' maxed' : ''}" data-item="${item.id}">
      ${full ? `<span class="shop-full-tag">${fullTag}</span>` : ''}
      ${inCart ? `<span class="shop-owned" title="購物車裡有 ${inCart} 個">🛒${inCart}</span>` : ''}
      <span class="shop-bag${haveN ? '' : ' none'}" title="背包裡有 ${have}">持有 ${haveN}</span>
      <div class="shop-item-image"><img src="${item.image}" alt=""><strong>${item.name}</strong></div>
      <span class="shop-effect">${use ? use.icon + ' ' + supplyEffect(item) : item.effect ? effectLines[0] : item.id === 'battery' ? '🔋 手電筒用' : '🎁 送禮用'}${line2 ? `<small>${line2}</small>` : ''}</span>
      <button class="shop-buy${full ? ' maxed' : ''}" type="button" data-buy-supply="${item.id}" ${full ? `disabled aria-label="${item.name}，${fullTag}，$${item.price}"` : short > 0 ? `disabled aria-label="${item.name}，還差 $${short}"` : `aria-label="把 ${item.name} 加入購物車，$${item.price}"`}>${full ? `<b>$${item.price}</b>` : short > 0 ? `還差 $${short}` : `<span>加入</span><b>$${item.price}</b>`}</button>
    </article>`;
  }).join('');
  renderCart(money);
}
function renderCart(money) {
  const left = money - cartTotal();
  const cart = shopItems().filter(item => shopCart.get(item.id) > 0), total = cartTotal();
  document.getElementById('cartCount').textContent = [...shopCart.values()].reduce((sum, n) => sum + n, 0);
  document.getElementById('cartTotal').textContent = total;
  document.getElementById('cartRemain').textContent = money - total;
  document.getElementById('cartClear').disabled = !cart.length;
  const checkout = document.getElementById('cartCheckout');
  checkout.disabled = !cart.length || total > money;
  checkout.textContent = total > money ? `還差 $${total - money}` : '結帳';
  shopCartList.innerHTML = cart.length ? cart.map(item => {
    const n = shopCart.get(item.id);
    return `<div class="cart-row ${item.kind}" data-cart-item="${item.id}">
      <img src="${item.image}" alt=""><span class="slot-info"><strong>${item.name}</strong><small>$${item.price * n}</small></span>
      <span class="cart-qty"><button type="button" data-cart-dec="${item.id}" aria-label="${item.name} 少一個">${n > 1 ? '−' : '🗑'}</button><b>${n}</b><button type="button" data-cart-inc="${item.id}" aria-label="${item.name} 多一個" ${item.price > left ? 'disabled' : ''}>＋</button></span></div>`;
  }).join('') : '<span class="supply-empty">購物車是空的</span>';
  renderSupplyStatus();
}
// 下方資訊條的快捷格：醫療包（Q）、杏仁水（E）
let quickSupplyKey = '';
function renderQuickSupplies() {
  const box = document.getElementById('quickSupplies'); if (!box) return;
  const state = ['hp', 'sp'].map(kind => { const pick = pickSupply(kind); return [kind, pick?.id || '', supplyOwnedCount(kind), supplyNeed(kind) <= 0]; });
  const key = JSON.stringify(state); if (key === quickSupplyKey) return; quickSupplyKey = key;
  box.innerHTML = state.map(([kind, id, count, full]) => {
    const k = SUPPLY_KIND[kind], item = supplyById(id);
    const tip = !count ? `沒有${k.name}` : `${k.key}｜${item.name} ${supplyEffect(item)}`;   // 滿了也照樣顯示補多少
    return `<button class="quick-supply ${kind}" type="button" data-quick-supply="${kind}" ${!count || full ? 'disabled' : ''} title="${tip}" aria-label="${tip}">
      <span class="qs-icon">${item ? `<img src="${item.image}" alt="">` : k.icon}</span><span class="qs-text"><small>${k.name}</small><b>×${count}</b></span><kbd>${k.key}</kbd></button>`;
  }).join('');
}
// 「購買／賣出」分頁（後室商店取代分類分頁；便利商店在賣出時把分類分頁收起來）
function renderBackroomTabs() {
  let nav = supplyShop.querySelector('.backroom-tabs');
  if (!shopCanSell()) { if (nav) nav.remove(); return; }
  if (!nav) {
    nav = document.createElement('nav'); nav.className = 'supply-shop-tabs backroom-tabs'; nav.setAttribute('role', 'tablist');
    supplyShop.querySelector('.supply-shop-tabs').before(nav);
  }
  const sellable = [...supplyInventory.entries()].filter(([id, n]) => n > 0 && sellPriceOf(typeof itemById === 'function' ? itemById(id) : null) > 0).length + (backroomMode && training.crystals > 0 ? 1 : 0) + sellableBullets().length;
  nav.innerHTML = '<button type="button" role="tab" data-backroom-tab="buy" class="' + (backroomTab === 'buy' ? 'active' : '') + '">🛒 購買</button>' +
    '<button type="button" role="tab" data-backroom-tab="sell" class="' + (backroomTab === 'sell' ? 'active' : '') + '">💰 賣出 <em>' + sellable + '</em></button>';
}
// 賣出清單：背包裡能賣的東西，一次賣一個；特殊子彈另外多一顆「賣一組」（一組＝data/equipment.js 的 max，目前 20 發；不到一組就把剩下的全賣）
// 異質碎片也有「賣一組」：一組＝BACKROOM_SHOP.crystalSellPack（20 個），不到一組就把剩下的全賣
const sellPackOf = item => item.bullet ? Math.min(bulletCount(item.bullet), Math.max(1, BULLETS[item.bullet].max | 0 || 1))
  : item.id === CRYSTAL_SELL_ITEM.id ? Math.min(training.crystals | 0, BACKROOM_SHOP.crystalSellPack) : 0;
const sellUnitOf = item => item.bullet ? '發' : '個';   // 按鈕上寫「賣 20 發」還是「賣 20 個」
function renderSellList() {
  const rows = [...supplyInventory.entries()].map(([id, n]) => ({ item: typeof itemById === 'function' ? itemById(id) : null, n }))
    .filter(r => r.item && r.n > 0 && sellPriceOf(r.item) > 0);
  if(backroomMode && training.crystals>0)rows.unshift({item:CRYSTAL_SELL_ITEM,n:training.crystals});
  for (const [id, n] of sellableBullets()) rows.push({ item: sellBulletItem(id), n });   // 特殊子彈排在最後面
  supplyShopList.innerHTML = rows.length ? rows.map(({ item, n }) => `<article class="shop-item sell" data-item="${item.id}">
      <span class="shop-owned" title="背包裡有 ${n} 個">×${n}</span>
      <div class="shop-item-image"><img src="${item.image}" alt=""><strong title="${item.name}">${item.name}</strong></div>
      <span class="shop-effect">賣一個 $${sellPriceOf(item)}</span>
      ${sellPackOf(item) > 1 ? `<div class="sell-btns">` : ''}
      <button class="shop-buy sell-btn" type="button" data-sell-item="${item.id}" aria-label="賣掉一個 ${item.name}，$${sellPriceOf(item)}"><span>賣出</span><b>+$${sellPriceOf(item)}</b></button>
      ${sellPackOf(item) > 1 ? `<button class="shop-buy sell-btn sell-pack" type="button" data-sell-item="${item.id}" data-sell-count="${sellPackOf(item)}" aria-label="一次賣掉 ${sellPackOf(item)} ${sellUnitOf(item)} ${item.name}，$${sellPriceOf(item) * sellPackOf(item)}"><span>賣 ${sellPackOf(item)} ${sellUnitOf(item)}</span><b>+$${sellPriceOf(item) * sellPackOf(item)}</b></button></div>` : ''}
    </article>`).join('') : '<p class="supply-empty" style="grid-column:1/-1">背包裡沒有可以賣的東西（重要物品、回憶碎片、一般子彈不能賣）</p>';
}
function sellItem(id, count = 1) {   // count：一次賣幾個（只有特殊子彈、異質碎片的「賣一組」會大於 1）
  if(id===CRYSTAL_SELL_ITEM.id){
    if(!G||!shopCanSell()||!backroomMode||training.crystals<1){sfx('error');return;}
    const n=Math.max(1,Math.min(count|0||1,training.crystals));   // 最多賣到身上剩的個數
    const price=BACKROOM_SHOP.crystalSellPrice*n;
    training.crystals-=n;G.money+=price;saveTraining();
    if(G.battle&&!MAP_SAFE)G.battle.sold=(G.battle.sold||0)+price;
    SFX.play('shopCheckout',.5,'shop-sell');updateHUD();renderSupplyShop();
    supplyShopList.querySelector(`[data-sell-item="anomalous-crystals"]${count>1?'[data-sell-count]':':not([data-sell-count])'}`)?.focus();
    return;
  }
  if (String(id).startsWith(SELL_BULLET)) {   // 賣特殊子彈：一發，或一組
    const bid = id.slice(SELL_BULLET.length), b = BULLETS[bid];
    if (!G || !shopCanSell() || !b || bid === 'pistol' || b.removed || bulletCount(bid) < 1) { sfx('error'); return; }
    const n = Math.max(1, Math.min(count | 0 || 1, bulletCount(bid)));   // 最多賣到身上剩的發數
    const price = sellPriceOf(sellBulletItem(bid)) * n;
    bulletState().n[bid] = bulletCount(bid) - n; bulletSave();   // 用光了還是算「拿到過」，彈藥包留一格空的（跟打光一樣）
    G.money += price;
    if (G.battle && !MAP_SAFE) G.battle.sold = (G.battle.sold || 0) + price;
    SFX.play('shopCheckout', .5, 'shop-sell'); updateHUD(); renderSupplyShop();
    supplyShopList.querySelector(`[data-sell-item="${id}"]${count > 1 ? '[data-sell-count]' : ':not([data-sell-count])'}`)?.focus();
    return;
  }
  const item = typeof itemById === 'function' ? itemById(id) : null, price = sellPriceOf(item), n = supplyInventory.get(id) || 0;
  if (!item || !price || n <= 0 || !G) { sfx('error'); return; }
  if (n <= 1) supplyInventory.delete(id); else supplyInventory.set(id, n - 1);
  G.money += price;
  if (G.battle && !MAP_SAFE) G.battle.sold = (G.battle.sold || 0) + price;   // 結算畫面
  SFX.play('shopCheckout', .5, 'shop-sell');
  updateHUD(); renderSupplyShop();
  const btn = supplyShopList.querySelector(`[data-sell-item="${id}"]`); if (btn) btn.focus();
}
// 商店／飲料店／販賣機／後室商店共用一個視窗：切換標題、分頁、購物車
function setShopMode(mode) {
  vendingMode = mode === 'vending'; drinkShopMode = mode === 'drinkshop'; backroomMode = mode === 'backroom';
  backroomTab = 'buy';
  if (!vendingMode) vendingColor = null;
  shopCart = backroomMode ? backroomCart : vendingMode && (isEocVending() || vendingColor === 'purple') ? vendingCarts[vendingColor] : vendingMode ? vendingCart : drinkShopMode ? drinkShopCart : storeCart;
  for (const id of [...shopCart.keys()]) if (!shopItemById(id)) shopCart.delete(id);
  if (vendingMode && vendingColor === 'purple') for (const [id, n] of [...shopCart]) { const room = shopRoom(shopItemById(id)); if (room <= 0) shopCart.delete(id); else if (n > room) shopCart.set(id, room); }   // 換到另一台紫色販賣機：購物車超過這台剩下的就減掉   // 這間店沒賣的東西（例如基地飲料店放的飲料，到後室的 60BLUE 不賣）：拿出購物車，不然看不到又結不了帳
  supplyShop.classList.toggle('vending', vendingMode);
  supplyShop.classList.toggle('drinkshop', drinkShopMode);
  supplyShop.classList.toggle('backroom', backroomMode);
  const eoc = vendingMode && isEocVending();
  const purple = vendingMode && vendingColor === 'purple';
  const smallTitle = backroomMode ? '後室・便利商店' : eoc ? '自動販賣機・' + eocVendingMinutesLeft() + ' 分鐘後補貨' : purple ? '後室・自動販賣機' : vendingMode ? '自動販賣機' : drinkShopMode ? '飲料店' : '便利商店';
  const title = backroomMode ? '後室商店' : eoc ? (EOC_VENDING.names[vendingColor] || '販賣機') : purple ? '後室販賣機' : vendingMode ? '販賣機' : drinkShopMode ? '飲料店' : '商店';
  supplyShop.querySelector('.shop-title small').textContent = smallTitle;
  document.getElementById('supplyShopTitle').textContent = title;
  supplyShop.querySelector('.shop-sign').textContent = eoc && vendingColor === 'red' ? '🍘' : vendingMode || drinkShopMode ? '🥤' : '24H';
  document.getElementById('supplyShopClose').setAttribute('aria-label', '關閉' + title + '（Esc）');
}
function openSupplyShop() {
  if (!G || G.over || !G.player || supplyShopOpen) return;
  if (!MAP_SAFE) return openBackroomShop();   // 在後室（戰鬥地圖）裡的便利商店櫃台＝後室商店
  setShopMode('store');
  if (typeof firstHintDone === 'function') firstHintDone('shop');   // 基地商店的首次提示不再飄（js/first-hints.js）
  supplyShopOpen = true; aimHeld = false; supplyHover = null; Object.keys(keys).forEach(key => { keys[key] = false; });
  closeBackpack(true); closeElevatorMenu(); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  renderSupplyShop(); supplyShop.classList.remove('hidden'); SFX.play('shopEnter', .7, 'shop-enter'); document.getElementById('supplyShopClose').focus();   // 全家便利商店進門聲
}
function openVendingMachine() {
  if (!G || G.over || !G.player || supplyShopOpen) return;
  const near = vendingNearPlayer(); vendingColor = near ? vendingColorOf(near.id) : null;   // 哪一台（2F應變中心：紅＝零食、綠＝飲料）
  backroomVendingToken = near && vendingColor === 'purple' ? backroomVendingTokenOf(near.stamp) : null;   // 紫色的：記住是哪一台，庫存每台分開算
  setShopMode('vending');
  if (vendingColor !== 'purple') if (typeof firstHintDone === 'function') firstHintDone('vending');   // 販賣機的首次提示不再飄（js/first-hints.js）   // 後室的紫色販賣機不算
  supplyShopOpen = true; aimHeld = false; supplyHover = null; Object.keys(keys).forEach(key => { keys[key] = false; });
  closeBackpack(true); closeElevatorMenu(); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  supplyShopList.scrollTop = 0; renderSupplyShop(); supplyShop.classList.remove('hidden'); SFX.play('vendingOpen', .7, 'vending-open'); document.getElementById('supplyShopClose').focus();
}
function openBackroomShop() {
  if (!G || G.over || !G.player || supplyShopOpen) return;
  setShopMode('backroom');
  supplyShopOpen = true; aimHeld = false; supplyHover = null; Object.keys(keys).forEach(key => { keys[key] = false; });
  closeBackpack(true); closeElevatorMenu(); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  supplyShopList.scrollTop = 0; renderSupplyShop(); supplyShop.classList.remove('hidden'); SFX.play('shopBell', .7, 'shop-bell'); document.getElementById('supplyShopClose').focus();   // 後室商店：打開時播便利商店門鈴
}
function backroomShopNearPlayer() { return shopStampNearPlayer(BACKROOM_SHOP); }
function openDrinkShop() {
  if (!G || G.over || !G.player || supplyShopOpen) return;
  setShopMode('drinkshop');
  if (typeof firstHintDone === 'function') firstHintDone('drinkshop');   // 飲料店的首次提示不再飄（js/first-hints.js）
  supplyShopOpen = true; aimHeld = false; supplyHover = null; Object.keys(keys).forEach(key => { keys[key] = false; });
  closeBackpack(true); closeElevatorMenu(); closeDialogue(true); closeSentryMenu(); closeGroundMenu(); closeBuildMenu();
  supplyShopList.scrollTop = 0; renderSupplyShop(); supplyShop.classList.remove('hidden'); sfx('menu'); document.getElementById('supplyShopClose').focus();
}
// 玩家旁邊的販賣機、飲料店、便利商店櫃台（離素材邊緣 reach 格內）
function vendingNearPlayer() { return shopStampNearPlayer(VENDING); }
function drinkShopNearPlayer() { return shopStampNearPlayer(DRINK_SHOP); }
function shopCounterNearPlayer() { return shopStampNearPlayer(SHOP_COUNTER); }
function shopStampNearPlayer(cfg) {
  if (!G || !G.player || !MAP) return null;
  const p = G.player; let best = null, bestD = cfg.reach * CELL;
  for (const s of MAP.stamps || []) {
    const t = mapTileById(s.id); if (!t || !cfg.match(s.id, t)) continue;
    const x0 = OX + s.c * CELL + (s.ox || 0), y0 = OY + s.r * CELL + (s.oy || 0), x1 = x0 + mapTileW(t) * CELL, y1 = y0 + mapTileH(t) * CELL;
    const d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1));
    if (d <= bestD) { const art = stampArtBox(s) || { x0, x1, y0 }; bestD = d; best = { x: (art.x0 + art.x1) / 2, top: art.y0, dist: d, id: s.id, stamp: s }; }   // 提示對準圖片上看得到的部分（素材左右有留白時，整格的正中間會偏掉；js/first-hints.js 的 stampArtBox）
  }
  return best;
}
function closeSupplyShop(silent = false) { if (!supplyShopOpen) return; supplyShopOpen = false; supplyHover = null; showShopTip(null); renderSupplyStatus(); supplyShop.classList.add('hidden'); if (!silent) sfx('switch'); }
const cartTotal = () => shopItems().reduce((sum, item) => sum + item.price * (shopCart.get(item.id) || 0), 0);
function addToCart(id, focusCard = true) {
  const item = shopItemById(id);
  if (!item || !G || G.money - cartTotal() < item.price) { sfx('error'); return; }
  if ((shopCart.get(id) || 0) >= shopRoom(item)) { sfx('error'); return; }
  shopCart.set(id, (shopCart.get(id) || 0) + 1);
  sfx('button'); renderSupplyShop();
  const card = supplyShopList.querySelector(`[data-item="${id}"]`);   // 加入的那張卡片發光、冒出 +1
  if (card) { card.classList.add('bought'); const pop = document.createElement('i'); pop.className = 'shop-pop'; pop.textContent = '+1'; card.appendChild(pop); }
  const cart = document.querySelector('.shop-cart'); if (cart) { cart.classList.remove('bump'); void cart.offsetWidth; cart.classList.add('bump'); }
  if (focusCard) { const btn = card?.querySelector('.shop-buy'); if (btn && !btn.disabled) btn.focus(); }   // 鍵盤連按 Enter 可以一直加
}
function removeFromCart(id) {
  const n = shopCart.get(id) || 0; if (!n) return;
  if (n <= 1) shopCart.delete(id); else shopCart.set(id, n - 1);
  sfx('switch'); renderSupplyShop();
}
function checkoutCart() {
  const total = cartTotal();
  if (!shopCart.size || !G || total > G.money) { sfx('error'); return; }
  for (const [id, n] of shopCart) {
    const item = shopItemById(id);
    if (!item || n > shopRoom(item)) { sfx('error'); systemNotice(!item ? '找不到這個商品，請調整購物車' : item.bullet ? '彈藥包格子不夠，請調整購物車數量' : '背包空間或販賣機庫存不足，請調整購物車數量', true); return; }
  }
  const count = [...shopCart.values()].reduce((sum, n) => sum + n, 0);
  G.money -= total;
  if (typeof achieveOnSpend === 'function') achieveOnSpend(vendingMode ? 'vending' : 'shop', total, count, [...shopCart.keys()]);   // 成就：販賣機／商店的購買
  if (vendingMode && isEocVending()) {   // 2F應變中心的販賣機：扣庫存
    const st = eocVendingState(), box = st[vendingColor] || {};
    for (const [id, n] of shopCart) if (id in box) box[id] = Math.max(0, box[id] - n);
    try { localStorage.setItem(EOC_VENDING.store, JSON.stringify(st)); } catch (_) {}
  }
  if (vendingMode && vendingColor === 'purple' && backroomVendingToken)   // 紫色後室販賣機：這台的庫存扣掉
    backroomVendingSold.set(backroomVendingToken, (backroomVendingSold.get(backroomVendingToken) || 0) + count);
  for (const [id, n] of shopCart) {
    const item = shopItemById(id);
    if (item.bullet) addBullets(item.bullet, n * (item.pack || 1));   // 子彈：n 組
    else supplyInventory.set(id, (supplyInventory.get(id) || 0) + n);
  }
  shopCart.clear();
  if (vendingMode) { SFX.play('vendingCheckout', .7, 'vending-checkout'); systemNotice(`販賣機掉出 ${count} 瓶飲料（$${total}），已放進背包`); }
  else if (drinkShopMode) { SFX.play('shopCheckout', .7, 'shop-checkout'); systemNotice(`飲料店結帳 $${total}，${count} 杯已放進背包`); }
  else if (backroomMode) { SFX.play('shopCheckout', .7, 'shop-checkout'); systemNotice(`後室商店結帳 $${total}，${count} 件已放進背包`); }
  else { SFX.play('shopCheckout', .7, 'shop-checkout'); systemNotice(`結帳 $${total}，${count} 件已放進背包`); }
  updateHUD(); renderSupplyShop();
  const link = document.getElementById('shopOpenBackpack'); link.classList.remove('flash'); void link.offsetWidth; link.classList.add('flash'); link.focus();
}
function useSupply(id) {
  const item = supplyById(id), count = supplyInventory.get(id) || 0;
  if (!item || !G?.player || count <= 0) return false;
  if (!item.use) return false;   // 零食飲料不能直接吃（送禮用）
  // 醫療包（補 HP）：站著包紮，進度條跑完才補血（js/channel-actions.js）；杏仁水照常馬上喝
  if (item.use === 'hp' && typeof startChannel === 'function') {
    if (playerChannel) return false;
    if (supplyNeed('hp') <= 0 && !careNearNeed()) { sfx('error'); flash('HP 已滿', G.player.x, G.player.y - 54, '#c9d3dc'); return false; }
    startChannel({ kind: 'medkit', total: CHANNEL_TIME.medkit * careStyle().time, target: G.player, label: '包紮中', color: '#79dbad', onDone: () => applySupplyNow(id) });   // 秒數：溫特快、艾德林慢（data/balance.js 的 CARE_STYLE）
    return true;
  }
  return applySupplyNow(id);
}
// 艾德林帶隊用醫療包：身邊受傷的隊友也一起補（data/balance.js 的 CARE_STYLE 的 area）
const careNearNeed = () => !!careStyle().area && typeof careTargets === 'function' && careTargets(null, o => o.hp < o.maxhp, false).length > 0;
function applySupplyNow(id) {
  const item = supplyById(id), count = supplyInventory.get(id) || 0;
  if (!item || !G?.player || count <= 0) return false;
  const amount = item.use === 'hp' ? Math.round(item.restore * careStyle().amount) : item.restore;   // 醫療包：溫特補比較多、艾德林補比較少
  const restored = Math.min(amount, supplyNeed(item.use));
  if (item.use === 'hp' && careNearNeed()) {
    for (const o of careTargets(null, o => o.hp < o.maxhp, false)) { const before = o.hp; o.hp = Math.min(o.maxhp, o.hp + amount); if (o.hp - before >= 1) flash('+' + Math.round(o.hp - before) + ' HP', o.x, o.y - 50, '#79dbad', 1.6); }
    if (restored <= 0) { if (count <= 1) supplyInventory.delete(id); else supplyInventory.set(id, count - 1); sfx('soothe'); updateHUD(); if (supplyShopOpen) renderSupplyShop(); if (backpackOpen) renderBackpack(); return true; }   // 自己滿血、只補到隊友
  }
  if (restored <= 0) { sfx('error'); flash(`${SUPPLY_KIND[item.use].stat} 已滿`, G.player.x, G.player.y - 54, '#c9d3dc'); return false; }
  if (item.use === 'hp') G.player.hp += restored; else G.guide += restored;
  if (typeof achieveOnSupply === 'function') achieveOnSupply(item);   // 成就：一場戰鬥用了幾個醫療包、杏仁水
  if (count <= 1) supplyInventory.delete(id); else supplyInventory.set(id, count - 1);
  const k = SUPPLY_KIND[item.use];
  sfx(item.use === 'sp' ? 'drink' : 'soothe');   // 杏仁水：喝飲料的聲音；醫療包維持原本的聲音
  flash(`${item.name} +${Math.ceil(restored)} ${k.stat}`, G.player.x, G.player.y - 54, k.color);   // 名稱和數字中間：一個半形空格
  updateHUD(); if (supplyShopOpen) renderSupplyShop(); if (backpackOpen) renderBackpack();
  return true;
}
function quickUseSupply(kind) {
  const k = SUPPLY_KIND[kind], item = pickSupply(kind);
  if (!item) { sfx('error'); flash(`沒有${k.name}了`, G.player.x, G.player.y - 54, '#c9d3dc'); return; }
  useSupply(item.id);
}
// 下方的「商店」按鈕拿掉了：商店要走到 1 樓 HOME Mart 的櫃台才能開
document.getElementById('shopOpenBackpack').addEventListener('click', () => { closeSupplyShop(true); openBackpack(); });
document.getElementById('quickSupplies').addEventListener('click', e => { const b = e.target.closest('[data-quick-supply]'); if (b && G?.player) quickUseSupply(b.dataset.quickSupply); });
document.getElementById('supplyShopClose').addEventListener('click', () => closeSupplyShop());
supplyShop.addEventListener('click', e => {
  const bt = e.target.closest('[data-backroom-tab]'); if (bt) { backroomTab = bt.dataset.backroomTab; supplyShopList.scrollTop = 0; sfx('switch'); renderSupplyShop(); return; }
  const sell = e.target.closest('[data-sell-item]'); if (sell) { sellItem(sell.dataset.sellItem, +sell.dataset.sellCount || 1); return; }
});
supplyShop.addEventListener('click', e => { if (e.target === supplyShop) { closeSupplyShop(); return; } if (e.target.closest('[data-backroom-tab], [data-sell-item]')) return; const buy = e.target.closest('[data-buy-supply]'); if (buy) addToCart(buy.dataset.buySupply);
  const inc = e.target.closest('[data-cart-inc]'); if (inc) { addToCart(inc.dataset.cartInc, false); shopCartList.querySelector(`[data-cart-inc="${inc.dataset.cartInc}"]:not(:disabled)`)?.focus(); }
  const dec = e.target.closest('[data-cart-dec]'); if (dec) { removeFromCart(dec.dataset.cartDec); (shopCartList.querySelector(`[data-cart-dec="${dec.dataset.cartDec}"]`) || document.getElementById('supplyShopClose')).focus(); }
  if (e.target.closest('#cartClear')) { shopCart.clear(); sfx('switch'); renderSupplyShop(); }
  if (e.target.closest('#cartCheckout')) checkoutCart(); });
supplyShop.addEventListener('animationend', e => { if (e.target.classList.contains('shop-pop')) e.target.remove(); else e.target.classList.remove('bought', 'bump', 'flash'); });
supplyShopList.addEventListener('mouseover', e => { const card = e.target.closest('[data-item]'); const item = card ? supplyById(card.dataset.item) : null; if (item !== supplyHover) { supplyHover = item; renderSupplyStatus(); } showShopTip(card); });
supplyShopList.addEventListener('mouseleave', () => { supplyHover = null; renderSupplyStatus(); showShopTip(null); });
supplyShopList.addEventListener('scroll', () => showShopTip(null), { passive: true });
// 滑鼠移到商品上：旁邊浮出這個物品的說明（名稱＋跟背包一樣的說明；沒有說明就寫效果）
// 放在商品卡旁邊（右邊放不下就放左邊），掛在商店視窗（#supplyShop）上、不放在商品清單裡，才不會被清單的捲動框切掉；樣式 .shop-tip 在 css/style.css
let shopTipEl = null, shopTipFor = null;
function showShopTip(card) {
  if (card === shopTipFor && card) return;
  shopTipFor = card;
  if (!shopTipEl) { shopTipEl = document.createElement('div'); shopTipEl.className = 'shop-tip'; shopTipEl.setAttribute('role', 'tooltip'); supplyShop.appendChild(shopTipEl); }
  const id = card?.dataset.item, item = id ? (shopItemById(id) || supplyById(id) || (typeof itemById === 'function' ? itemById(id) : null)) : null;
  const text = item && ((typeof itemDesc === 'function' ? itemDesc(item) : item.desc) || item.effect || '');   // 跟背包的說明同一套（js/backpack.js 的 itemDesc）
  if (!card || !item || !text) { shopTipEl.classList.remove('show'); return; }
  shopTipEl.innerHTML = `<b>${item.name}</b><p>${text}</p>`;
  shopTipEl.classList.add('show');
  // 位置用「商店視窗」當基準算（#supplyShop 有模糊背景，裡面的東西都以它為基準定位）；畫面有縮放時換算回去
  const box = supplyShop.getBoundingClientRect(), k = box.width / (supplyShop.offsetWidth || box.width) || 1;
  const r = card.getBoundingClientRect(), w = shopTipEl.offsetWidth * k, h = shopTipEl.offsetHeight * k, gap = 0;   // gap：跟商品之間的距離（0＝直接貼著）
  const x = r.right + gap + w <= box.right - 4 ? r.right + gap : Math.max(box.left + 4, r.left - gap - w);   // 右邊放不下就放左邊
  const y = Math.max(box.top + 4, Math.min(box.bottom - h - 4, r.top));
  shopTipEl.style.left = (x - box.left) / k + 'px';
  shopTipEl.style.top = (y - box.top) / k + 'px';
}
document.querySelectorAll('[data-supply-tab]').forEach(button => button.addEventListener('click', () => { supplyShopTab = button.dataset.supplyTab; document.querySelectorAll('[data-supply-tab]').forEach(tab => { tab.classList.toggle('active', tab === button); tab.setAttribute('aria-selected', tab === button); }); supplyShopList.scrollTop = 0; renderSupplyShop(); sfx('switch'); }));
window.addEventListener('keydown', e => {   // F 急救（旁邊的隊員需要急救時）；1～0 是快捷欄（js/quick-slots.js）
  const k = e.key.toLowerCase();
  if (e.repeat || k !== 'f' || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (!G?.player || G.over || MAP_SAFE || dialogueState || elevatorMenuOpen || mapTransitioning || G.player.hp <= 0) return;
  e.preventDefault();
  if (k === 'f') {   // F＝急救：旁邊的隊員需要急救、也有對應的急救包時才有作用（js/equipment.js）
    const aidT = typeof aidKeyTarget === 'function' ? aidKeyTarget() : null;
    if (aidT) firstAidOn(aidT);
    return;
  }
});
