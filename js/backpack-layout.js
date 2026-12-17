/* ===== 背包版面：套用「🎒 背包編輯器」存的位置、大小、字級、文字 =====
   ・資料：data/backpack-layout.js（BACKPACK_LAYOUT）、data/item-texts.js（ITEM_TEXTS，物品名稱／說明／效果標籤）
   ・每個可以調整的東西有一個名字（key），下面的 BACKPACK_PARTS 寫它在背包裡是哪個元素。
     另外有幾種「一個人一個」的：tab:分頁 id、slot:裝備格 id（圖）、slotText:裝備格 id（字）、item:物品 id（道具格的圖）。
   ・位置用位移（translate），不會打亂原本的排版；寬高、字級蓋過原本的設定。
   ・背包每次重畫（換分頁、選物品…）之後，改過的文字會自動再套一次（MutationObserver）。
   ・背包編輯器（背包編輯器.html）也用這個檔：它直接改 BACKPACK_LAYOUT／ITEM_TEXTS，再呼叫 applyBackpackLayout()。
   必須在 data/items.js、data/supplies.js、data/backpack-layout.js、data/item-texts.js 之後載入。
*/
// group：編輯器清單裡的分類；kind：'img'＝圖片（大小只有一個數字＝寬，高度照圖片比例，不會變形）；text：這個東西的文字能不能改、改了存在哪裡
//   'fixed'＝介面文字（存在 BACKPACK_LAYOUT.texts）；'item.name'／'item.desc'／'item.effect'＝目前選的物品的文字（存在 ITEM_TEXTS）
//   'category'＝分類標籤（每個分類各一份）；'use'＝「使用」按鈕（可以用的時候才換字）
const BACKPACK_PARTS = {
  'panel.card':   { group: '面板區域', label: '整個背包視窗', sel: '#backpack .backpack-card' },
  'panel.head':   { group: '面板區域', label: '標題列', sel: '#backpack .backpack-head' },
  'panel.equip':  { group: '面板區域', label: '部隊長裝備欄', sel: '#equipPanel' },
  'panel.main':   { group: '面板區域', label: '道具一覽', sel: '#backpack .backpack-main' },
  'panel.tabs':   { group: '面板區域', label: '分類分頁列', sel: '#backpackTabs' },
  'panel.grid':   { group: '面板區域', label: '道具格子區', sel: '#backpackGrid' },
  'panel.weaponRow': { group: '面板區域', label: '手槍＋彈匣那一整排（彈藥包分頁）', sel: '#backpackGrid .bag-weapon-top' },
  'panel.detail': { group: '面板區域', label: '物品說明欄', sel: '#backpackDetail' },
  'panel.battery': { group: '面板區域', label: '手電筒電量的黑框（裝備高亮度手電筒時出現）', sel: '#equipPanel .equip-battery:not(.helmet)' },
  'panel.helmetBattery': { group: '面板區域', label: '頭盔電量的黑框（裝備照明頭盔時出現）', sel: '#equipPanel .equip-battery.helmet' },
  'panel.gearStats': { group: '面板區域', label: '裝備的效果框（「目前效果」那一格）', sel: '#backpackDetail .bag-gear-stats' },
  // 手電筒電量區塊裡的文字（js/equipment.js 畫的）：各自調位置、字級
  'bar.battery':       { group: '手電筒電量的文字', label: '中間的電量條', sel: '#equipPanel .equip-battery:not(.helmet) > i' },
  'text.batteryLabel': { group: '手電筒電量的文字', label: '「🔋 手電筒電量」', sel: '#equipPanel .equip-battery:not(.helmet) > span', text: 'fixed' },
  'text.batteryPct':   { group: '手電筒電量的文字', label: '電量百分比（100%）', sel: '#equipPanel .equip-battery:not(.helmet) > b' },
  'text.batteryCount': { group: '手電筒電量的文字', label: '「背包裡的電池：N 顆」', sel: '#equipPanel .equip-battery > small' },
  'bar.helmetBattery': { group: '照明頭盔電量的文字', label: '頭盔中間的電量條', sel: '#equipPanel .equip-battery.helmet > i' },
  'text.helmetBatteryLabel': { group: '照明頭盔電量的文字', label: '「🔋 頭盔電量」', sel: '#equipPanel .equip-battery.helmet > span', text: 'fixed' },
  'text.helmetBatteryPct':   { group: '照明頭盔電量的文字', label: '頭盔電量百分比（100%）', sel: '#equipPanel .equip-battery.helmet > b' },
  'box.bagIcon':  { group: '圖片的框', label: '背包圖示的框', sel: '#backpack .backpack-head .backpack-icon' },
  'box.detailImage': { group: '圖片的框', label: '說明欄的圖片框', sel: '#backpackDetail .bag-detail-image' },
  'img.bagIcon':  { group: '圖片', label: '背包圖示', sel: '#backpack .backpack-head .backpack-button-image', kind: 'img' },
  'img.doll':     { group: '圖片', label: '溫特立繪', sel: '#equipPanel .doll-art', kind: 'img' },
  'img.magBullet': { group: '圖片', label: '彈匣裡的子彈圖（全部一起）', sel: '#backpackGrid .bag-cell.mag-cell.filled img', kind: 'img' },
  'box.gunGlow':  { group: '圖片', label: '手槍後面的光暈（Lv2 以上才有）', sel: '#backpackGrid .bag-cell.weapon .bag-gun-glow' },
  'text.title':   { group: '文字與按鈕', label: '標題「背包」', sel: '#backpackTitle', text: 'fixed' },
  'text.count':   { group: '文字與按鈕', label: '件數', sel: '#backpack .backpack-title p' },
  'text.equipTitle': { group: '文字與按鈕', label: '「部隊長裝備」標題', sel: '#equipPanel > h3', text: 'fixed' },
  'text.slotLv':    { group: '裝備格', label: '部隊長裝備的等級（Lv，全部一起；裝備箱切到其他隊員時，隊員的等級也照這個）', sel: '#equipPanel [data-equip-slot] > span > em, #equipPanel [data-sq-slot] > span > em' },
  'text.cellName':  { group: '道具一覽的文字', label: '道具格名稱（全部一起）', sel: '#backpackGrid .bag-cell:not(.weapon, .mag-cell) .bag-cell-name' },
  'text.gunName':   { group: '道具一覽的文字', label: '手槍的名稱', sel: '#backpackGrid .bag-cell.weapon .bag-cell-name' },
  'text.cellCount': { group: '道具一覽的文字', label: '道具格數量（全部一起）', sel: '#backpackGrid .bag-cell:not(.gear, .mag-cell) > b' },
  'text.gunLv':     { group: '道具一覽的文字', label: '手槍的等級（Lv）', sel: '#backpackGrid .bag-cell.gear.weapon > b' },
  'text.gearLv':    { group: '道具一覽的文字', label: '防具的等級（Lv，全部一起）', sel: '#backpackGrid .bag-cell.gear:not(.weapon) > b' },
  'text.bulletTitle': { group: '彈藥包分頁的文字', label: '「子彈」標題', sel: '#backpackGrid .bag-bullet-hint > span', text: 'fixed' },
  'text.bulletHint':  { group: '彈藥包分頁的文字', label: '「子彈」旁邊的說明', sel: '#backpackGrid .bag-bullet-hint > small', text: 'fixed' },
  'text.magHead':     { group: '彈藥包分頁的文字', label: '「彈匣 1 / 6」那一行', sel: '#backpackGrid .bag-mag-head' },
  'text.magNote':     { group: '彈藥包分頁的文字', label: '右上角「已擴充到最多格」', sel: '#backpackGrid .bag-mag-head > small' },
  'text.magSlotNo':   { group: '彈藥包分頁的文字', label: '彈匣格左上角的「彈匣 1～6」（全部一起）', sel: '#backpackGrid .mag-cell > u' },
  'text.magName':     { group: '彈藥包分頁的文字', label: '彈匣裡的子彈名稱（全部一起）', sel: '#backpackGrid .mag-cell .bag-cell-name:not(.hint)' },
  'text.magCount':    { group: '彈藥包分頁的文字', label: '彈匣裡的子彈數量（全部一起）', sel: '#backpackGrid .mag-cell > b' },
  'text.magHint':     { group: '彈藥包分頁的文字', label: '空彈匣格的「子彈拖到這」「升級解鎖」（全部一起）', sel: '#backpackGrid .mag-cell .bag-cell-name.hint' },
  'text.magLoaded':   { group: '彈藥包分頁的文字', label: '子彈格左上角的「彈匣中」「不佔格」（全部一起）', sel: '#backpackGrid .bag-cell.bullet:not(.mag-cell) > u' },
  'text.name':      { group: '文字與按鈕', label: '物品名稱', sel: '#backpackDetail .bag-item-heading h3', text: 'item.name' },
  'text.gearName':  { group: '文字與按鈕', label: '武器、裝備的名稱', sel: '#backpackDetail .bag-gear-heading h3', text: 'gearName' },
  'text.catTag':    { group: '文字與按鈕', label: '分類標籤', sel: '#backpackDetail .bag-tags > .bag-tag:first-child', text: 'category' },
  'text.effectTag': { group: '文字與按鈕', label: '效果標籤', sel: '#backpackDetail .bag-tags > .bag-tag.effect', text: 'item.effect' },
  'text.wornTag':   { group: '文字與按鈕', label: '「使用中」「穿戴中」「彈匣第 N 格」標籤', sel: '#backpackDetail .bag-tags > .bag-tag.worn' },
  'text.otherTag':  { group: '文字與按鈕', label: '其他標籤（例如子彈的來源）', sel: '#backpackDetail .bag-tags > .bag-tag:not(:first-child, .effect, .worn)' },
  'text.desc':      { group: '文字與按鈕', label: '物品說明', sel: '#backpackDetail .bag-desc', text: 'item.desc' },
  'text.useNote':  { group: '文字與按鈕', label: '「無法使用」「可以送禮」說明', sel: '#backpackDetail .bag-actions > .bag-note:not(:last-child):not(.drag-hint, .free-hint, .gear-hint, .scrap-hint, .gun-hint), #backpackDetail .bag-use-slot > .bag-note' },
  'text.dropNote': { group: '文字與按鈕', label: '「無法放在地上」說明', sel: '#backpackDetail .bag-actions > .bag-note:last-child:not(.drag-hint, .free-hint, .gear-hint, .scrap-hint, .gun-hint)' },   // 子彈、裝備的提示有自己的項目（下面）
  'text.hint':      { group: '文字與按鈕', label: '「可直接拖曳到下方快捷鍵」提示', sel: '#backpackDetail .bag-quick small', text: 'fixed' },
  'btn.use':        { group: '文字與按鈕', label: '使用按鈕', sel: '#backpackDetail .bag-use:not([data-mag-load], [data-gear-equip], [data-sq-wear], [data-gun-use])', text: 'use' },
  'btn.gunUse':     { group: '文字與按鈕', label: '槍「使用這把槍」按鈕（只動這一顆）', sel: '#backpackDetail [data-gun-use]' },   // 以前跟「使用」按鈕共用一份，分開後照原本的位置   // 子彈、裝備的按鈕有自己的項目（下面）
  'btn.magLoad':    { group: '文字與按鈕', label: '子彈「裝進彈匣」按鈕', sel: '#backpackDetail [data-mag-load]', text: 'fixed' },
  'btn.magUnload':  { group: '文字與按鈕', label: '子彈「從彈匣拿下」按鈕', sel: '#backpackDetail [data-mag-unload]', text: 'fixed' },
  'btn.gearEquip':  { group: '文字與按鈕', label: '裝備「裝備／裝到…」按鈕（字跟著格子變，只能調位置大小）', sel: '#backpackDetail [data-gear-equip], #backpackDetail [data-sq-wear]' },   // 隊員的「穿上」也是這個（裝備箱切到其他隊員）
  'panel.armorWho': { group: '裝備箱', label: '左邊的隊員頭像列（整條，只有裝備箱畫面有）', sel: '#equipPanel .armor-who' },
  // 裝備箱畫面的物品說明：位置、大小、字級自己一份（第一次調的時候照背包的「物品說明」複製一份，寬度照原本的上限；高度照字數自動長，跟背包的裝備說明一樣），字跟背包共用
  'text.descArmor': { group: '裝備箱', label: '物品說明（裝備箱畫面自己的位置、大小、字級；字跟背包共用）', sel: '#backpack.armor-mode .backpack-body > #backpackDetail.gear-detail > .bag-desc', text: 'item.desc', inherit: 'text.desc', inheritSkip: ['w', 'h'], autoH: true },
  'box.armorWhoItem': { group: '裝備箱', label: '隊員頭像（每一個，全部一起；只有裝備箱畫面有）', sel: '#equipPanel .armor-who .aw-item' },
  'btn.gearScrap':  { group: '文字與按鈕', label: '裝備箱「分解」按鈕（按了會跳出確認視窗，只能調位置大小）', sel: '#backpackDetail [data-armor-scrap]' },
  'text.scrapNote': { group: '文字與按鈕', label: '裝備箱「不能分解」的原因（穿著、最後一件）', sel: '#backpackDetail .scrap-hint' },
  'btn.gearOff':    { group: '文字與按鈕', label: '裝備「卸下」按鈕（字跟著格子變，只能調位置大小）', sel: '#backpackDetail [data-gear-off], #backpackDetail [data-sq-off]' },   // 隊員的「卸下」也是這個
  // 隨身物品 1／2／3 的按鈕各自調（第一次調的時候照上面「裝到…」按鈕複製一份）；調高調矮不會把下面那顆推走（keepFlow）
  'btn.gearAcc1':  { group: '文字與按鈕', label: '裝備「裝到隨身物品1」按鈕（只動這一顆；穿著時變成「卸下（隨身物品1）」也在這個位置）', sel: '#backpackDetail .bag-actions .bag-equip-buttons > [data-gear-equip="acc1"], #backpackDetail .bag-actions .bag-equip-buttons:has(> [data-gear-equip]) > [data-gear-off="acc1"]', inherit: 'btn.gearEquip', keepFlow: true },
  'btn.gearAcc2':  { group: '文字與按鈕', label: '裝備「裝到隨身物品2」按鈕（只動這一顆；穿著時變成「卸下（隨身物品2）」也在這個位置）', sel: '#backpackDetail .bag-actions .bag-equip-buttons > [data-gear-equip="acc2"], #backpackDetail .bag-actions .bag-equip-buttons:has(> [data-gear-equip]) > [data-gear-off="acc2"]', inherit: 'btn.gearEquip', keepFlow: true },
  'btn.gearAcc3':  { group: '文字與按鈕', label: '裝備「裝到隨身物品3」按鈕（只動這一顆；穿著時變成「卸下（隨身物品3）」也在這個位置）', sel: '#backpackDetail .bag-actions .bag-equip-buttons > [data-gear-equip="acc3"], #backpackDetail .bag-actions .bag-equip-buttons:has(> [data-gear-equip]) > [data-gear-off="acc3"]', inherit: 'btn.gearEquip', keepFlow: true },
  // 隨身物品（有「裝到隨身物品1／2／3」三顆按鈕）的「分解」：自己一份，不跟其他裝備的「分解」連動（第一次調的時候照「分解」複製一份）
  'btn.gearScrapAcc': { group: '文字與按鈕', label: '隨身物品的「分解」按鈕（有三顆「裝到隨身物品…」的裝備；只動隨身物品的）', sel: '#backpackDetail .bag-actions:has([data-gear-equip^="acc"], [data-gear-off^="acc"]) [data-armor-scrap]', inherit: 'btn.gearScrap' },
  'btn.drop':       { group: '文字與按鈕', label: '「放在地上」按鈕', sel: '#backpackDetail .bag-drop-row:not(.bullet) .bag-drop', text: 'fixed' },   // 子彈的有自己的項目（下面）
  'btn.dropQty':    { group: '文字與按鈕', label: '「放在地上」的數量 −／＋（有 2 個以上才出現）', sel: '#backpackDetail .bag-drop-row:not(.bullet) .bag-qty' },
  'btn.bulletDrop': { group: '文字與按鈕', label: '子彈「放在地上」按鈕', sel: '#backpackDetail .bag-drop-row.bullet .bag-drop', text: 'fixed' },
  'btn.bulletQty':  { group: '文字與按鈕', label: '子彈「放在地上」的發數 −／＋（有 2 發以上才出現）', sel: '#backpackDetail .bag-drop-row.bullet .bag-qty' },
  'btn.close':      { group: '文字與按鈕', label: '關閉按鈕 ×', sel: '#backpackClose' },
  'text.dragNote':  { group: '文字與按鈕', label: '子彈「也可以直接拖曳到武器分頁的彈匣格」提示', sel: '#backpackDetail .bag-actions > .bag-note.drag-hint', text: 'fixed' },
  'text.freeNote':  { group: '文字與按鈕', label: '一般子彈「不佔彈匣格子」提示', sel: '#backpackDetail .bag-actions > .bag-note.free-hint', text: 'fixed' },
  'text.gunNote':   { group: '文字與按鈕', label: '槍「使用中」提示（字會跟著情況變，只能調位置大小）', sel: '#backpackDetail .bag-actions > .bag-note.gun-hint' },
  'text.gearNote':  { group: '文字與按鈕', label: '裝備「升級找諾亞」提示', sel: '#backpackDetail .bag-actions > .bag-note.gear-hint', text: 'fixed' },
  'text.gearStatLabel': { group: '文字與按鈕', label: '裝備效果框的標題「目前效果」', sel: '#backpackDetail .bag-gear-stat small' },
  'text.gearStatValue': { group: '文字與按鈕', label: '裝備效果框的內容（例如「偵測範圍 8 格」；改字＝這件這一級的效果說明，跟開發工坊連通）', sel: '#backpackDetail .bag-gear-stat b', text: 'gearStat' },
};
const bagAttr = v => String(v).replace(/["\\]/g, '\\$&');
// 還沒調過、有 inherit 的東西（例如裝備箱的物品說明）：第一次調的時候先照 inherit 那一個複製一份（inheritSkip 的欄位不複製），才不會一動就跳位置、變字級
function bagInheritSeed(els, key) {
  const p = BACKPACK_PARTS[key], src = p && p.inherit && els && els[p.inherit]; if (!src) return {};
  const o = JSON.parse(JSON.stringify(src)); for (const f of p.inheritSkip || []) delete o[f]; return o;
}
// 同一種裝備（防具、隨身物品）有好幾件：每件的 id 後面有 #編號（gear:vest_light#2）。圖片的位置大小照「種類」存一份（gear:vest_light），每一件一起變
// 隊員的裝備（裝備箱切到其他隊員）：格子是 sgear:lamphelmet#7、選到身上第幾格是 sworn:0，一樣照種類 gear:lamphelmet（跟溫特的同一份）
const bagGearType = id => {
  id = String(id || '');
  if (typeof SQ_WORN_PREFIX !== 'undefined' && id.startsWith(SQ_WORN_PREFIX)) { const g = typeof squadGearOf === 'function' && squadGearOf(armorWho)[Number(id.slice(SQ_WORN_PREFIX.length))]; id = g ? 'sgear:' + g : id; }
  return id.replace(/^s?(gear:(?!w:)[^#]+)#\d+$/, '$1');
};
const bagIsGearType = id => /^gear:(?!w:)[^#]+$/.test(id);
const bagCellSel = id => bagIsGearType(id) ? ':is([data-bag-item^="' + bagAttr(id) + '#"], [data-bag-item^="s' + bagAttr(id) + '#"])' : '[data-bag-item="' + bagAttr(id) + '"]';   // 種類：每一件都算（溫特的、隊員的）
// 以前一件一件存的（item:／chest:／detailImg: 後面有 #編號）：併成種類那一份（種類那份已經有就用它；沒有就用第一件的），一件一件的拿掉
function bagMergeGearKeys(els) {
  if (!els) return els;
  for (const k of Object.keys(els)) {
    const m = /^(item|chest|detailImg):(gear:(?!w:)[^#]+)#\d+$/.exec(k); if (!m) continue;
    const t = m[1] + ':' + m[2]; if (!els[t]) els[t] = els[k]; delete els[k];
  }
  return els;
}
// 某個名字（key）的資料：{ key, group, label, sel, text }；找不到回傳 null
function backpackPart(key) {
  if (BACKPACK_PARTS[key]) return { key, ...BACKPACK_PARTS[key] };
  const [kind, ...rest] = String(key).split(':'), id = rest.join(':');
  if (!id) return null;
  if (kind === 'tab') return { key, group: '分類分頁', label: '分頁：' + id, sel: '#backpackTabs [data-bag-tab="' + bagAttr(id) + '"]', text: 'fixed' };
  if (kind === 'slot') return { key, group: '裝備格', label: '裝備格的框：' + id, sel: '#equipPanel [data-equip-slot="' + bagAttr(id) + '"] > span' };
  if (kind === 'slotImg') return { key, group: '裝備格', label: '裝備格的圖：' + id, sel: '#equipPanel [data-equip-slot="' + bagAttr(id) + '"] > span > :not(em)', kind: 'img' };
  // 左邊武器格的圖：每把槍各自一份（大小、位置；斜度跟工坊共用）
  if (kind === 'slotGun') return { key, group: '槍的圖片', label: '左邊武器格的圖：' + id, sel: '#equipPanel [data-slot-gun="' + bagAttr(id.replace(/^gear:w:/, '')) + '"] > span > img', kind: 'img' };
  if (kind === 'slotText') return { key, group: '裝備格', label: '裝備格文字：' + id, sel: '#equipPanel [data-equip-slot="' + bagAttr(id) + '"] > small' };
  // 裝備箱裡的槍：格子比背包小，自己一份（chest:），不套背包那把槍（item:）調的位置
  if (kind === 'chest') return { key, group: '裝備箱的槍（圖片）', label: '裝備箱的圖：' + id, sel: '#backpackGrid .bag-cell.gun-item' + bagCellSel(id) + ' img', kind: 'img' };
  if (kind === 'item') return { key, group: '道具格圖片（每個物品各自）', label: '道具圖：' + id, sel: '#backpackGrid .bag-cell:not(.mag-cell, .gun-item)' + bagCellSel(id) + ' img', kind: 'img' };
  // 說明欄的物品圖：每個物品各自一份（說明欄身上的 data-bag-item＝現在顯示哪個物品，下面 applyBackpackTexts 會寫上去）
  if (kind === 'detailImg') return { key, group: '說明欄的物品圖（每個物品各自）', label: '說明欄的圖：' + id, sel: '#backpackDetail[data-bag-item="' + bagAttr(id) + '"] .bag-detail-image img', kind: 'img' };
  return null;
}

// ---- 物品文字（名稱、說明）：直接蓋到物品資料上，商店等其他地方也跟著變 ----
const itemTextOriginal = new Map();   // 物品 id → 原本的 { name, desc }（恢復預設用）
function applyItemTexts() {
  if (typeof ITEM_TEXTS === 'undefined') return;
  const lists = [typeof SUPPLIES !== 'undefined' ? SUPPLIES : [], typeof ITEMS !== 'undefined' ? ITEMS : []];
  for (const list of lists) for (const item of list) {
    if (!itemTextOriginal.has(item.id)) itemTextOriginal.set(item.id, { name: item.name, desc: item.desc });
    const orig = itemTextOriginal.get(item.id), o = ITEM_TEXTS[item.id] || {};
    item.name = o.name != null && o.name !== '' ? o.name : orig.name;
    if (o.desc != null && o.desc !== '') item.desc = o.desc; else if (orig.desc === undefined) delete item.desc; else item.desc = orig.desc;
    applyEffectNumbers(item, o.effect);
  }
  // 子彈（data/equipment.js 的 BULLETS）：ITEM_TEXTS['bullet:子彈 id'] 的名稱、說明蓋上去
  if (typeof BULLETS !== 'undefined') for (const [bid, def] of Object.entries(BULLETS)) {
    const key = 'bullet:' + bid;
    if (!itemTextOriginal.has(key)) itemTextOriginal.set(key, { name: def.name, desc: def.desc });
    const orig = itemTextOriginal.get(key), o = ITEM_TEXTS[key] || {};
    if (isWorkshopBullet(def)) continue;   // 開發工坊裡的子彈：下面的 applyWorkshopTexts 處理
    def.name = o.name ? o.name : orig.name;
    if (o.desc) def.desc = o.desc; else if (orig.desc === undefined) delete def.desc; else def.desc = orig.desc;
  }
  applyWorkshopTexts();
}
// ---- 開發工坊裡也有的東西（子彈、裝備、武器）：名稱、說明以開發工坊編輯器為準 ----
// ・存在 data/workshop.js（開發工坊編輯器、背包編輯器改字都寫到這裡，兩邊連通）。
// ・換行只留在背包：背包編輯器的說明（ITEM_TEXTS）跟工坊的說明拿掉換行後一樣＝背包照背包的換行顯示（bagDesc）；
//   不一樣（工坊後來改了字）＝背包也照工坊的。
// ・要等 js/workshop-config.js 載入之後才算（遊戲裡這個檔比較早載入，那邊載完會再呼叫一次 applyItemTexts）。
function bagWorkshopTextEntries() {   // [背包的物品 id, 開發工坊的 key, 資料]
  const out = [];
  if (typeof BULLETS !== 'undefined') for (const [id, d] of Object.entries(BULLETS)) if (isWorkshopBullet(d)) out.push(['bullet:' + id, 'b:' + id, d]);
  if (typeof WEAPON_UPGRADES !== 'undefined') for (const [id, w] of Object.entries(WEAPON_UPGRADES)) out.push(['gear:w:' + id, 'w:' + id, w]);
  if (typeof EQUIPMENT !== 'undefined') for (const d of EQUIPMENT) out.push(['gear:' + d.id, d.id, d]);
  return out;
}
const bagWorkshopKey = itemId => { itemId = String(itemId).replace(/#\d+$/, '');   /* 新版裝備：某一件的代號（id#流水號）→ 這種裝備 */ const e = bagWorkshopTextEntries().find(x => x[0] === itemId); return e ? e[1] : null; };
// 工坊沒改過時原本的名稱、說明
function bagWorkshopBase(itemId, key) {
  if (key.startsWith('b:')) return itemTextOriginal.get(itemId) || {};
  const b = WORKSHOP_BASE[key];   // 用編輯器新增的裝備沒有原本的（名稱、說明都在設定檔的 added 裡）
  return b ? { name: b.name, desc: b.ownedDesc || b.desc || '' } : { name: '新裝備', desc: '' };
}
// 工坊現在的名稱、說明（設定檔寫的，沒寫＝原本的）
function bagWorkshopNow(itemId, key) {
  const cfg = WORKSHOP_CONFIG, base = bagWorkshopBase(itemId, key), field = workshopDescField(key);
  return {
    name: workshopTextGet(cfg, key, 'name') || base.name,
    desc: workshopTextGet(cfg, key, field) || (field === 'ownedDesc' ? workshopTextGet(cfg, key, 'desc') : '') || base.desc || '',   // 裝備：舊的設定檔寫在 desc
  };
}
function applyWorkshopTexts() {
  if (typeof WORKSHOP_CONFIG === 'undefined' || typeof WORKSHOP_BASE === 'undefined' || typeof workshopTextGet !== 'function') return;
  for (const [itemId, key, def] of bagWorkshopTextEntries()) {
    const now = bagWorkshopNow(itemId, key), o = ITEM_TEXTS[itemId] || {};
    if (now.name) def.name = now.name;
    if (workshopDescField(key) === 'desc') { if (now.desc) def.desc = now.desc; else delete def.desc; }
    else def.ownedDesc = now.desc;
    // 背包顯示：工坊的字＋背包自己的換行（背包沒排過＝不換行，工坊的換行不會跑到背包來）
    if (now.desc) def.bagDesc = o.desc ? workshopMergeBreaks(now.desc, o.desc) : workshopNoBreaks(now.desc); else delete def.bagDesc;
  }
}
// ---- 效果標籤裡的數字＝實際效果：在背包編輯器改「出勤 ❤️ 生命上限 +10%」的 10、「✦ SP +30」的 30，遊戲就照新的數字算 ----
// ・出勤補給（buff）：找「攻擊／攻速／防禦／生命上限／負荷累積／疏導量」後面的 N%（疏導量＝負荷累積那一項）。
//   效果完全照文字：寫了哪幾種就有哪幾種（可以換種類、多加、拿掉）；文字裡一種都找不到＝照原本的效果
// ・補給（restore）：找「HP／SP」後面的 +N
// ・標籤恢復預設＝用原本的效果
const itemEffectOriginal = new Map();   // 物品 id → 原本的 { buff, restore }
const EFFECT_BUFF_NAMES = { '攻擊': 'atk', '攻速': 'spd', '防禦': 'def', '生命上限': 'hp', '負荷累積': 'calm', '疏導量': 'calm' };
function applyEffectNumbers(item, text) {
  if (!itemEffectOriginal.has(item.id)) itemEffectOriginal.set(item.id, { buff: item.buff ? { ...item.buff } : null, restore: item.restore });
  const orig = itemEffectOriginal.get(item.id);
  if (orig.buff) item.buff = { ...orig.buff };
  if (orig.restore != null) item.restore = orig.restore;
  if (!text) return;
  if (orig.buff) {
    const re = /(攻擊|攻速|防禦|生命上限|負荷累積|疏導量)\s*[+＋−\-]?\s*(\d+(?:\.\d+)?)\s*[%％]/g, found = {}; let m;
    while ((m = re.exec(text))) found[EFFECT_BUFF_NAMES[m[1]]] = Number(m[2]) / 100;
    if (Object.keys(found).length) item.buff = found;   // 照文字：寫什麼效果就有什麼效果
  }
  if (orig.restore != null && item.use) {
    const m = /(HP|SP)\s*[+＋]\s*(\d+)/i.exec(text);
    if (m && m[1].toLowerCase() === item.use) item.restore = Number(m[2]);
  }
}
applyItemTexts();

// ---- 位置、大小、字級：產生一份 CSS 蓋在原本的樣式上 ----
const BACKPACK_BASE_CSS =
  // 裝備欄：裡面的東西調得比較寬時，不要跑出橫向捲軸
  '#equipPanel{overflow-x:hidden;}' +
  // 手槍、防具的等級標籤（Lv）：以前跟道具格數量綁在一起調，拆開後維持當時調好的大小
  '#backpackGrid .bag-cell.gear > b{width:32px;height:16px;font-size:10px;}' +
  '#backpackGrid .bag-cell.mag-cell > b{width:32px;height:16px;font-size:10px;}' +   // 彈匣裡的數量也一樣，拆開後維持原本的大小
  // 物品說明：從框的左上角開始往下寫（不置中）
  '#backpackDetail .bag-desc{text-align:left;align-self:start;justify-self:stretch;margin:0;overflow-wrap:anywhere;}' +
  // 說明欄每個物品的說明文字都從同一個高度開始：
  //   原本左邊的圖比較高，多出來的高度會平均分給每一列，說明只有一行的物品會被往下擠、兩行的不會，同樣填 Y −30 卻高高低低。
  //   改成多出來的高度全部給最下面那一列；說明往下留 25px，跟原本一行說明的位置一樣（背包編輯器裡填的 Y 才不用重調）。
  '@media (min-width:861px){#backpack .backpack-body > #backpackDetail{grid-template-rows:auto auto auto 1fr;}' +
  // 武器、裝備的說明跟一般物品同一個高度：標題那一行一樣高、說明放在同一列（「目前效果」接在說明下面）
  '#backpack .backpack-body > #backpackDetail > :is(.bag-item-heading,.bag-gear-heading){min-height:27px;}' +
  '#backpack .backpack-body > #backpackDetail.gear-detail{padding-bottom:5px;}' +
  '#backpack .backpack-body > #backpackDetail.gear-detail > .bag-desc{grid-row:3;height:auto !important;min-height:auto !important;overflow:visible;}' +
  '#backpack .backpack-body > #backpackDetail.gear-detail > .bag-desc ~ .bag-gear-stats{grid-row:4;}' +
  '#backpack .backpack-body > #backpackDetail > .bag-desc{margin-top:calc(25px + var(--bag-head-extra, 0px));}' +   // --bag-head-extra：裝備名稱＋標籤換成兩行時多出來的高度（bagFitGearHeading）；裝備、武器的說明也一樣（同一個 Y 才會在名稱正下方）
  // 說明欄左邊的圖片框：永遠 100×100（正方形），不管裡面的圖調多大都不會跟著變（框的大小要改請在背包編輯器調「說明欄的圖片框」）
  //   圖放大超過框的時候，從框的正中間往四周長出去，不會把框撐大
  '#backpack .backpack-body > #backpackDetail > .bag-detail-image{box-sizing:border-box;height:100px;grid-template:minmax(0,1fr) / minmax(0,1fr);place-items:center;overflow:visible;}' +
  '#backpack .backpack-body > #backpackDetail > .bag-detail-image > img{min-width:0;min-height:0;}}' +
  // 說明欄不顯示捲軸（滾輪照樣能捲）：說明比較長的物品（例如異質急救包）會多出捲軸，把右邊的按鈕往左擠 10px，
  // 跟其他物品對不齊；藏起來之後每個物品的「使用」「放在地上」按鈕位置、大小都一樣
  '#backpackDetail{scrollbar-width:none;}#backpackDetail::-webkit-scrollbar{display:none;}' +
  // 裝備、武器的說明（跟開發工坊連通的那段）：放在名稱下面，「目前效果」往下移一列，不會疊在一起
  //   說明往上移了 30（背包編輯器「物品說明」Y −30），效果框也往上 30，跟說明保持原本的間距
  '#backpackDetail.gear-detail > .bag-desc ~ .bag-gear-stats{grid-row:3 / 5;margin-top:-30px;}';
// 圖片斜度：開發工坊裡也有的東西（槍、裝備、子彈）每件只有一個斜度，存在 data/workshop.js 的 iconRot，工坊、背包、裝備箱、說明欄一起用
//   這裡回傳「這張圖的斜度存在工坊的哪個 key」；null＝工坊沒有的（吃的、鑰匙…），斜度各自存在 data/backpack-layout.js 的 rot
function bagRotKey(key) {
  const m = /^(?:item|chest|detailImg|slotGun):(gear|bullet):(.+?)(?:#\d+)?$/.exec(key || ''); if (!m) return null;
  return m[1] === 'bullet' ? 'b:' + m[2] : m[2];
}
function bagSharedRotCss() {
  if (typeof WORKSHOP_CONFIG === 'undefined') return '';   // 開機時背包版面比工坊設定早載入；工坊載好會再套一次
  let css = '';
  for (const key of [...Object.keys(WORKSHOP_CONFIG.items || {}), ...(WORKSHOP_CONFIG.added || []).map(a => a.id)]) {
    const rot = workshopRotGet(WORKSHOP_CONFIG, key); if (!rot) continue;
    const id = key.startsWith('b:') ? 'bullet:' + key.slice(2) : 'gear:' + key;
    css += ['="' + bagAttr(id) + '"', '^="' + bagAttr(id) + '#"'].map(q => '#backpackGrid .bag-cell[data-bag-item' + q + '] img,#backpackDetail[data-bag-item' + q + '] .bag-detail-image img').join(',') + '{rotate:' + rot + 'deg}';
    if (key.startsWith('w:')) css += '#equipPanel [data-slot-gun="' + bagAttr(key.slice(2)) + '"] > span > img{rotate:' + rot + 'deg}';   // 左邊的武器格
  }
  return css;
}
function backpackLayoutCss() {
  let css = BACKPACK_BASE_CSS + bagSharedRotCss();
  const els = bagMergeGearKeys((typeof BACKPACK_LAYOUT !== 'undefined' && BACKPACK_LAYOUT.elements) || {});   // 舊的一件一件的裝備圖：併成種類
  for (const [key, o] of Object.entries(els)) {
    const part = backpackPart(key); if (!part || !o) continue;
    const r = [];
    if (o.x || o.y) r.push('translate:' + (o.x || 0) + 'px ' + (o.y || 0) + 'px !important');
    if (part.kind === 'img' && o.size > 0) r.push('width:' + o.size + 'px !important', 'height:auto !important', 'max-width:none !important', 'max-height:none !important', 'min-width:0 !important', 'min-height:0 !important', 'flex:none !important', 'aspect-ratio:auto !important');
    if (part.kind !== 'img' && o.w > 0) r.push('width:' + o.w + 'px !important', 'max-width:none !important', 'min-width:0 !important', 'flex:none !important');
    if (part.kind !== 'img' && o.h > 0 && !part.autoH) r.push('height:' + o.h + 'px !important', 'max-height:none !important', 'min-height:0 !important', ...(key.startsWith('btn.') ? ['overflow:visible !important', 'padding-top:0 !important', 'padding-bottom:0 !important'] : ['overflow:auto']));   // 按鈕怎麼調都不出現捲軸（字比按鈕大就露出來）；上下不留白，高度就是調的那個數字（字自己會置中）
    if (part.keepFlow && o.h > 0) r.push('margin-bottom:' + ((Number((els['btn.gearEquip'] || {}).h) || 40) - o.h) + 'px !important');   // 高度變了，下面那顆還在原位
    if (part.kind === 'img' && o.rot && !bagRotKey(key)) r.push('rotate:' + o.rot + 'deg !important');   // 圖片斜度（度，負數＝逆時針）
    if (o.font > 0) r.push('font-size:' + o.font + 'px !important');
    if (o.align) {
      r.push('text-align:' + o.align + ' !important');
      r.push('justify-content:' + ({ left: 'flex-start', center: 'center', right: 'flex-end' }[o.align] || 'center') + ' !important');
    }
    if (r.length) css += part.sel + '{' + r.join(';') + '}';
  }
  // 裝備欄的寬、說明欄的高：連外面的格線一起改，旁邊的區域才會跟著讓位（視窗窄、改成上下排的時候不套用）
  const eq = els['panel.equip'] || {}, dt = els['panel.detail'] || {}, body = [];
  if (eq.w > 0) body.push('grid-template-columns:' + eq.w + 'px minmax(0,1fr) !important');
  if (dt.h > 0) body.push('grid-template-rows:minmax(0,1fr) minmax(0,' + dt.h + 'px) !important');
  if (body.length) css += '@media (min-width:861px){#backpack .backpack-body{' + body.join(';') + '}}';
  // 「目前效果」框永遠接在說明下面 5px：說明的 Y 往上（下）調多少，框就跟著走多少（框自己也能再單獨調）
  css += '@media (min-width:861px){#backpack .backpack-body > #backpackDetail.gear-detail > .bag-desc ~ .bag-gear-stats{margin-top:' + ((Number((els['text.desc'] || {}).y) || 0) - 5) + 'px;}}';
  // 隨身物品這種有好幾顆「裝到…」的：穿著的那一格變成「卸下」，位置、寬度跟「裝到…」按鈕一樣排（「卸下」自己的位置是照只有一顆按鈕的時候調的）
  const ge = els['btn.gearEquip'] || {}, geR = [];
  if (ge.x || ge.y) geR.push('translate:' + (ge.x || 0) + 'px ' + (ge.y || 0) + 'px !important'); else geR.push('translate:none !important');
  if (ge.w > 0) geR.push('width:' + ge.w + 'px !important'); if (ge.h > 0) geR.push('height:' + ge.h + 'px !important');
  css += '#backpackDetail .bag-equip-buttons:has(> [data-gear-equip]) > [data-gear-off]{' + geR.join(';') + '}';
  if (ge.h > 0) css += '#backpackDetail .bag-actions > .gear-hint{top:' + (ge.h + 8) + 'px;}';   // 「升級找諾亞」跟著第一顆按鈕的高度
  if (els['text.descArmor']) css += '@media (min-width:861px){#backpack.armor-mode .backpack-body > #backpackDetail.gear-detail > .bag-desc ~ .bag-gear-stats{margin-top:' + ((Number(els['text.descArmor'].y) || 0) - 5) + 'px;}}';   // 裝備箱畫面：照裝備箱自己的說明位置
  // 電量的黑框調了高度：裡面的字和電量條維持在中間，不出現捲軸；電量條：調高後兩端還是圓的
  for (const [k, css2] of [['panel.battery', 'overflow:visible;align-content:center;'], ['panel.helmetBattery', 'overflow:visible;align-content:center;'], ['bar.battery', 'overflow:hidden;'], ['bar.helmetBattery', 'overflow:hidden;']])
    if ((els[k] || {}).h > 0) css += BACKPACK_PARTS[k].sel + '{' + css2 + '}';
  // 手槍＋彈匣那一整排調了高度：裡面的手槍、彈匣格跟著一起變高變矮（不然格子有最小高度，調矮會被切掉）
  if ((els['panel.weaponRow'] || {}).h > 0) css += '#backpackGrid .bag-weapon-top{overflow:visible;grid-template-rows:minmax(0,1fr);}' +
    '#backpackGrid .bag-weapon-top .bag-mag-rack{min-height:0;box-sizing:border-box;}#backpackGrid .bag-weapon-top .bag-mag-slots{min-height:0;grid-template-rows:minmax(0,1fr);}' +
    '#backpackGrid .bag-weapon-top .bag-cell{min-height:0;}.bag-weapon-top .bag-cell.gear.weapon img{top:27% !important;height:42% !important;}';
  return css;
}

// ---- 文字：只換元素自己的文字，旁邊的小圖示（svg）、按鍵提示（kbd）保留 ----
// 文字裡的符號會被換成 <g-i> 小圖示（js/game-icons.js），也算在文字裡
const bagTextNodes = el => [...el.childNodes].filter(n => n.nodeName === 'G-I' || (n.nodeType === 3 && n.nodeValue.trim()));
function bagOwnText(el) {
  return bagTextNodes(el).map(n => n.textContent).join('').trim();
}
function bagSetOwnText(el, text) {
  const nodes = bagTextNodes(el);
  if (!nodes.length) { el.appendChild(document.createTextNode(text)); return; }
  if (nodes.length === 1 && nodes[0].nodeType === 3) { if (nodes[0].nodeValue !== text) nodes[0].nodeValue = text; return; }
  if (bagOwnText(el) === text) return;
  nodes[0].before(text); nodes.forEach(n => n.remove());
}
// 開發工坊裡的子彈（諾亞開發得出來的）：名稱、說明跟開發工坊連通
// （用 function 寫：上面的 applyItemTexts() 在這行之前就會用到它）
function isWorkshopBullet(def) { return !!def && def.source === 'develop' && !def.removed; }
// 目前背包說明欄顯示的物品
function backpackCurrentItem() {
  if (typeof backpackSel === 'undefined') return null;
  if (String(backpackSel).startsWith('bullet:') && typeof BULLETS !== 'undefined') {   // 子彈：當成一個物品（名稱、說明可以改）
    const def = BULLETS[String(backpackSel).slice(7)];
    return def ? { id: backpackSel, name: def.name, desc: def.bagDesc || def.desc, bullet: true, ws: isWorkshopBullet(def) ? 'b:' + String(backpackSel).slice(7) : null } : null;
  }
  if (String(backpackSel).startsWith('gear:') && typeof gearById === 'function') {   // 裝備、武器：說明跟開發工坊連通
    const g = gearById(backpackSel);
    return g ? { id: backpackSel, name: g.name, desc: g.gear.bagDesc || g.gear.ownedDesc || g.gear.desc || '', gear: true, ws: bagWorkshopKey(backpackSel) } : null;
  }
  return typeof itemById === 'function' ? itemById(backpackSel) : null;
}
// 某個東西目前「改過的文字」存在哪裡：回傳 { get(), set(v) }；不能改字的回傳 null
function backpackTextSlot(key) {
  const part = backpackPart(key); if (!part || !part.text) return null;
  const L = BACKPACK_LAYOUT, texts = L.texts || (L.texts = {});
  const store = k => ({ get: () => texts[k] || '', set: v => { if (v) texts[k] = v; else delete texts[k]; } });
  if (part.text === 'fixed' || part.text === 'use') return store(key);
  if (part.text === 'category') { const it = backpackCurrentItem(); return it ? store('catTag:' + it.category) : null; }
  if (part.text.startsWith('item.')) {
    const it = backpackCurrentItem(); if (!it) return null;
    const field = part.text.slice(5);
    return {
      get: () => (ITEM_TEXTS[it.id] && ITEM_TEXTS[it.id][field]) || '',
      set: v => { const o = ITEM_TEXTS[it.id] || (ITEM_TEXTS[it.id] = {}); if (v) o[field] = v; else delete o[field]; if (!Object.keys(o).length) delete ITEM_TEXTS[it.id]; },
    };
  }
  return null;
}
const bagTextOrig = new Map();   // 改字之前原本的字（背包編輯器顯示「預設」用）：文字的 key → 原本的字
function bagReplaceText(el, text, origKey) {
  const now = bagOwnText(el);
  if (now !== text && !bagTextOrig.has(origKey)) bagTextOrig.set(origKey, now);
  bagSetOwnText(el, text);
}
function applyBackpackTexts() {
  const root = document.getElementById('backpack'); if (!root || typeof BACKPACK_LAYOUT === 'undefined') return;
  const texts = BACKPACK_LAYOUT.texts || {};
  const detail = document.getElementById('backpackDetail');
  if (detail && typeof backpackSel !== 'undefined' && detail.dataset.bagItem !== bagGearType(backpackSel)) detail.dataset.bagItem = bagGearType(backpackSel);   // 說明欄的圖每個物品各自調整用（裝備照種類，同一種一起變）
  for (const [key, text] of Object.entries(texts)) {
    if (!text || key.startsWith('catTag:')) continue;
    const part = backpackPart(key); if (!part) continue;
    root.querySelectorAll(part.sel).forEach(el => {
      if (part.text === 'use' && el.disabled) return;   // 「HP 已滿」這種不能用的時候照原本的字
      bagReplaceText(el, text, key);
    });
  }
  const it = backpackCurrentItem();
  if (it) {
    const cat = texts['catTag:' + it.category], tag = root.querySelector(BACKPACK_PARTS['text.catTag'].sel);
    if (cat && tag) bagReplaceText(tag, cat, 'catTag:' + it.category);
    const eff = ITEM_TEXTS[it.id] && ITEM_TEXTS[it.id].effect, effTag = root.querySelector(BACKPACK_PARTS['text.effectTag'].sel);
    if (eff && effTag) bagReplaceText(effTag, eff, 'effect:' + it.id);
  }
}
let backpackLayoutStyle = null;
function applyBackpackLayout() {
  if (!backpackLayoutStyle) { backpackLayoutStyle = document.createElement('style'); backpackLayoutStyle.id = 'backpackLayoutStyle'; document.head.appendChild(backpackLayoutStyle); }
  const css = backpackLayoutCss();
  if (backpackLayoutStyle.textContent !== css) backpackLayoutStyle.textContent = css;
  applyBackpackTexts();
}
// 背包重畫之後（換分頁、選物品、穿脫裝備…）把文字再套一次；在畫面更新之前做，不會閃一下原本的字
// 裝備名稱＋標籤一行放不下：先排緊（tight）；還是放不下就收起「穿戴中」標籤（按鈕已經寫「卸下（哪一格）」，格子上也有「穿戴中」）；
// 再放不下才讓說明文字往下讓出多出來那一行的高度（不然會壓到換行的標籤）
function bagFitGearHeading() {
  const detail = document.getElementById('backpackDetail'), h = detail && detail.classList.contains('gear-detail') && detail.querySelector(':scope > .bag-gear-heading');
  if (!h) return; const h3 = h.querySelector('h3'), tags = h.querySelector('.bag-tags');
  if (!h3 || !tags || !h.offsetWidth) return;   // 背包還沒打開（量不到）
  const wrapped = () => tags.offsetTop >= h3.offsetTop + h3.offsetHeight - 2;
  h.classList.remove('tight', 'no-worn'); detail.style.removeProperty('--bag-head-extra');
  if (!wrapped()) return;
  h.classList.add('tight'); if (!wrapped()) return;
  if (tags.querySelector('.bag-tag.worn')) { h.classList.add('no-worn'); if (!wrapped()) return; }
  detail.style.setProperty('--bag-head-extra', (tags.offsetTop - h3.offsetTop) + 'px');
}
(() => {
  const root = document.getElementById('backpack'); if (!root) return;
  let fitQueued = false;   // 重畫完馬上量一次；背包是先畫好才打開的（打開前量不到），所以下一格畫面再量一次
  new MutationObserver(() => { applyBackpackTexts(); bagFitGearHeading(); if (!fitQueued) { fitQueued = true; requestAnimationFrame(() => { fitQueued = false; bagFitGearHeading(); }); } }).observe(root, { childList: true, subtree: true });
  applyBackpackLayout();
})();

// ---- 背包編輯器裡的預覽（?bagedit=1）：在遊戲畫面這邊處理選取、拖曳、縮放，用訊息跟編輯器溝通（跟 UI 編輯器同一種做法） ----
// 編輯器 → 遊戲：ping、setup、state（整份版面＋物品文字）、select、center、mode（play＝試玩，可以直接點背包）
// 遊戲 → 編輯器：ready、parts（分頁、裝備格、物品清單）、opened、pick、info（量到的大小、文字）、move、resize、moved、arrow
if (/[?&]bagedit=1(&|$)/.test(location.search)) (() => {
  // 遊戲裡格子的名稱滑鼠點不到（點到就穿過去選物品）；編輯器裡要能直接點、拖
  document.head.insertAdjacentHTML('beforeend', '<style>#backpackGrid .bag-cell-name{pointer-events:auto;}</style>');
  let selKey = null, hoverKey = null, drag = null, play = false, keepOpen = false, lastTexts = '';
  const post = m => parent.postMessage(Object.assign({ src: 'bagedit-game' }, m), '*');
  const root = () => document.getElementById('backpack');
  const els = key => { const p = backpackPart(key), r = root(); return p && r ? [...r.querySelectorAll(p.sel)].filter(el => el.getClientRects().length) : []; };
  const over = key => { const E = BACKPACK_LAYOUT.elements = BACKPACK_LAYOUT.elements || {}; return E[key] = E[key] || bagInheritSeed(E, key); };
  const scaleOf = el => { const r = el.getBoundingClientRect(); return el.offsetWidth ? r.width / el.offsetWidth || 1 : 1; };
  // 點到的東西是哪一個（越裡面的優先；道具格的圖、分頁、裝備格先算「個別」那一個）
  function keyOf(el) {
    if (el.matches('#backpackTabs [data-bag-tab]')) return 'tab:' + el.dataset.bagTab;
    if (el.matches('#equipPanel [data-slot-gun] > span > img')) return 'slotGun:gear:w:' + el.closest('[data-slot-gun]').dataset.slotGun;
    if (el.matches('#equipPanel [data-equip-slot] > span > :not(em)')) return 'slotImg:' + el.closest('[data-equip-slot]').dataset.equipSlot;
    if (el.matches('#backpackDetail .bag-detail-image img')) return 'detailImg:' + bagGearType(backpackSel);
    if (el.matches('#equipPanel [data-equip-slot] > span')) return 'slot:' + el.parentElement.dataset.equipSlot;
    if (el.matches('#equipPanel [data-equip-slot] > small')) return 'slotText:' + el.parentElement.dataset.equipSlot;
    if (el.matches('#backpackGrid .bag-cell:not(.mag-cell)[data-bag-item] img')) return (el.closest('.gun-item') ? 'chest:' : 'item:') + bagGearType(el.closest('[data-bag-item]').dataset.bagItem);
    const keys = Object.keys(BACKPACK_PARTS);
    for (let i = keys.length - 1; i >= 0; i--) if (el.matches(BACKPACK_PARTS[keys[i]].sel)) return keys[i];
    return null;
  }
  function hit(target, y) {
    const r = root(); if (!r || !target || !target.closest || !r.contains(target)) return null;
    const bar = target.closest('#equipPanel .equip-battery')?.querySelector(':scope > i');   // 電量條很細：上下 3px 內都算點到
    if (bar && target.matches('.equip-battery')) { const b = bar.getBoundingClientRect(); if (y >= b.top - 3 && y <= b.bottom + 3) return keyOf(bar); }
    for (let el = target; el && el !== r; el = el.parentElement) { const k = keyOf(el); if (k) return k; }
    return null;
  }
  // 編輯器左邊清單要用的：分頁、裝備格、每個物品
  function sendParts() {
    const list = [];
    for (const t of [{ id: 'all', name: '全部' }, ...ITEM_CATEGORIES, WEAPON_TAB, GEAR_TAB]) list.push({ key: 'tab:' + t.id, group: '分類分頁', label: '分頁：' + t.name });
    for (const s of [...WEAPON_SLOTS.map(s => ({ id: 'w:' + s.id, name: s.name })), ...EQUIP_SLOTS]) {
      list.push({ key: 'slot:' + s.id, group: '裝備格', label: s.name + '（框）' });
      if (!s.id.startsWith('w:')) list.push({ key: 'slotImg:' + s.id, group: '裝備格', label: s.name + '（圖）' });
      list.push({ key: 'slotText:' + s.id, group: '裝備格', label: s.name + '（文字）' });
    }
    for (const it of allItems()) list.push({ key: 'item:' + it.id, group: '道具格圖片（每個物品各自）', label: it.name });
    for (const id of PLAYER_GUNS) {   // 槍：背包、裝備箱、說明欄各自調
      const n = WEAPON_UPGRADES[id].name;
      list.push({ key: 'item:gear:w:' + id, group: '槍的圖片', label: n + '（背包）' }, { key: 'chest:gear:w:' + id, group: '槍的圖片', label: n + '（裝備箱）' }, { key: 'detailImg:gear:w:' + id, group: '槍的圖片', label: n + '（下面的說明欄）' }, { key: 'slotGun:gear:w:' + id, group: '槍的圖片', label: n + '（左邊的武器格）' });
    }
    for (const it of allItems()) list.push({ key: 'detailImg:' + it.id, group: '說明欄的物品圖（每個物品各自）', label: it.name });
    post({ type: 'parts', list });
  }
  // 選到的東西能不能改字、改了存在哪裡、原本是什麼字
  function textInfo(key) {
    const part = backpackPart(key); if (!part || !part.text) return null;
    const el = els(key)[0], it = backpackCurrentItem(), L = BACKPACK_LAYOUT;
    const orig = k => bagTextOrig.has(k) ? bagTextOrig.get(k) : el ? bagOwnText(el) : '';
    if (part.text === 'fixed' || part.text === 'use') {
      if (part.text === 'use' && el && el.disabled) return { note: '這個物品現在不能用（例如 HP 已滿），按鈕照原本的字；換一個能用的物品再改。' };
      return { store: 'texts', k: key, value: (L.texts || {})[key] || '', original: orig(key), scope: '所有物品共用這個字' };
    }
    if (part.text === 'gearName') return { note: '裝備、武器的名稱請到開發工坊編輯器改；這裡可以調位置和字級。' };
    if (!it) return { note: '先在道具一覽點一個物品，再改它的文字。' };
    if (part.text === 'gearStat') {   // 「目前效果」：這件裝備／武器現在這一級的效果說明，存在開發工坊的設定（data/workshop.js 的 levels）
      const g = it.gear && typeof gearById === 'function' ? gearById(it.id) : null, d = g && g.gear;
      if (!g || !it.ws || !d.autoStat || !d.levels || !d.levels[g.lv - 1]) return { note: '這件的效果文字請到開發工坊編輯器改。' };
      const i = g.lv - 1;
      return { store: 'wsLevel', ws: it.ws, lv: i, value: workshopLevelText(WORKSHOP_CONFIG, it.ws, i), original: d.autoStat(d.levels[i]),
        scope: '「' + g.name + '」Lv' + g.lv + ' 的效果說明，跟開發工坊連通（開發工坊編輯器裡 Lv' + g.lv + ' 那一格也會變）；空白＝照數值自動產生' };
    }
    if (part.text === 'category' && (it.bullet || it.gear)) return { note: '子彈、裝備的分類標籤不能改。' };
    if (part.text === 'category') {
      const k = 'catTag:' + it.category;
      return { store: 'texts', k, value: (L.texts || {})[k] || '', original: orig(k), scope: '分類「' + categoryOf(it.category).name + '」的標籤都會改' };
    }
    const field = part.text.slice(5), wsKey = it.ws || null;
    if (it.gear && field !== 'desc') return { note: '裝備、武器的名稱請到開發工坊編輯器改；這裡可以改說明。' };
    const o = wsKey ? bagWorkshopNow(it.id, wsKey) : itemTextOriginal.get(it.id) || { name: it.name, desc: it.desc };   // 開發工坊裡也有的：「原本的字」＝工坊現在的
    if (field === 'effect' && !el) return { note: '這個物品沒有效果標籤。' };
    // 開發工坊裡也有的：「原本的字」＝工坊的說明拿掉換行（換行各自排）；wsDesc＝工坊原本的（含工坊的換行，同步時保留）
    const original = field === 'name' ? o.name : field === 'desc' ? (wsKey ? workshopNoBreaks(o.desc) : itemDesc(Object.assign({}, it, { desc: o.desc }))) : orig('effect:' + it.id);
    return { store: 'items', id: it.id, field, value: (ITEM_TEXTS[it.id] || {})[field] || '', original, multiline: field === 'desc', ws: wsKey, wsDesc: wsKey ? o.desc : undefined,
      scope: wsKey ? '「' + o.name + '」跟開發工坊連通：改的字也會改到開發工坊編輯器（換行只留在背包）' : '只改「' + o.name + '」這個物品（商店等其他地方也會跟著變）' };
  }
  function sendInfo(key) {
    if (!key) return;
    const list = els(key), el = list[0], values = {};
    if (el) {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      values.w = Math.round(el.offsetWidth || r.width); values.h = Math.round(el.offsetHeight || r.height);
      if (backpackPart(key).kind === 'img') {   // 圖片：實際畫出來的寬（框比圖寬的時候，圖會照比例縮在框裡）
        const nw = el.naturalWidth, nh = el.naturalHeight;
        values.size = Math.round(nw && nh && cs.objectFit === 'contain' ? Math.min(el.offsetWidth, el.offsetHeight * nw / nh) : el.offsetWidth);
      }
      values.font = Math.round(parseFloat(cs.fontSize)); values.align = cs.textAlign === 'start' ? 'left' : cs.textAlign === 'end' ? 'right' : cs.textAlign;
    }
    const it = backpackCurrentItem();
    post({ type: 'info', key, visible: !!el, count: list.length, values, text: textInfo(key), item: it ? it.name : '' });
  }
  // ---- 「📝 全部物品說明」頁要用的：每個物品的名稱、說明、效果標籤，一次全部給編輯器 ----
  // 格式跟上面 textInfo 給的一樣（store: 'items'），編輯器改字用同一套 setText，存的地方、跟開發工坊連通的規則都一樣。
  // 不用在背包畫面上選到它，所以「原本的字」是直接從資料算出來的（不是從畫面上讀）。
  function itemTextList() {
    const out = [];
    const slot = (id, field, value, original, extra) => Object.assign({ store: 'items', id, field, value: (ITEM_TEXTS[id] || {})[field] || '', original: original || '', multiline: field === 'desc' }, extra || {});
    // 一般物品（data/items.js、data/supplies.js）
    for (const it of allItems()) {
      // 防具（新版裝備放進物品清單的那幾個）在下面「跟開發工坊連通」那段
      if (it.category === 'equip' || /#\d+$/.test(it.id)) continue;
      const o = itemTextOriginal.get(it.id) || { name: it.name, desc: it.desc };
      const eo = itemEffectOriginal.get(it.id) || {}, base = Object.assign({}, it, { buff: eo.buff || it.buff, restore: eo.restore != null ? eo.restore : it.restore });
      const kind = base.use && typeof SUPPLY_KIND !== 'undefined' && SUPPLY_KIND[base.use];
      // 效果標籤原本的字（跟 js/backpack.js 畫說明欄時的第一個效果標籤一樣）；沒有效果標籤的物品＝null
      const eff = kind ? kind.icon + ' ' + supplyEffect(base) : base.effect ? base.effect : base.buff && typeof buffText === 'function' ? '出勤 ' + buffText(base.buff) : null;
      const scope = '只改「' + o.name + '」這個物品（商店等其他地方也會跟著變）';
      out.push({ id: it.id, group: categoryOf(it.category).name, name: it.name, image: it.image || '',
        name_: slot(it.id, 'name', '', o.name, { scope }),
        desc: slot(it.id, 'desc', '', itemDesc(Object.assign({}, it, { desc: o.desc })), { scope }),
        effect: eff == null ? null : slot(it.id, 'effect', '', eff, { scope }) });
    }
    // 子彈、裝備、武器（開發工坊裡也有的）：說明跟開發工坊連通；裝備、武器的名稱要到開發工坊編輯器改
    for (const [itemId, key, def] of bagWorkshopTextEntries()) {
      if (def.removed) continue;
      const o = bagWorkshopNow(itemId, key), bullet = itemId.startsWith('bullet:');
      const scope = '「' + o.name + '」跟開發工坊連通：改的字也會改到開發工坊編輯器（換行只留在背包）';
      out.push({ id: itemId, group: bullet ? '子彈（跟開發工坊連通）' : key.startsWith('w:') ? '武器（跟開發工坊連通）' : '防具／裝備（跟開發工坊連通）', name: o.name, image: def.image || '',
        name_: bullet ? slot(itemId, 'name', '', o.name, { ws: key, scope }) : null,
        desc: slot(itemId, 'desc', '', workshopNoBreaks(o.desc || ''), { ws: key, wsDesc: o.desc || '', scope }),
        effect: null });
    }
    // 不在開發工坊的子彈（例如後室商店賣的）：直接改背包的字
    if (typeof BULLETS !== 'undefined') for (const [bid, def] of Object.entries(BULLETS)) {
      if (bid === 'pistol' || def.removed || isWorkshopBullet(def)) continue;
      const id = 'bullet:' + bid, o = itemTextOriginal.get(id) || { name: def.name, desc: def.desc }, scope = '只改「' + o.name + '」這種子彈';
      out.push({ id, group: '子彈', name: def.name, image: def.image || '', name_: slot(id, 'name', '', o.name, { scope }), desc: slot(id, 'desc', '', o.desc || '', { scope }), effect: null });
    }
    // 異質碎片：不是背包裡的物品（是下面資訊條上的數字），但說明也在這裡改（js/ore.js 的 shardDesc）
    if (typeof SHARD_DESC_DEFAULT !== 'undefined') {
      const scope = '第一次撿到異質碎片時的說明、夾娃娃機夾到碎片的說明都會跟著變';
      out.push({ id: 'anomalous-shard', group: '異質碎片', name: '異質碎片', image: 'images/碎片鑰匙/anomalous-shard.png',
        name_: null, nameNote: '名稱固定是「異質碎片」', desc: slot('anomalous-shard', 'desc', '', SHARD_DESC_DEFAULT, { scope }), effect: null });
    }
    return out;
  }
  let wantList = false;   // 編輯器正在看「全部物品說明」頁：改了字之後重送一次（跟開發工坊連通的那些「原本的字」會跟著變）
  const sendItemList = () => post({ type: 'itemList', list: itemTextList() });
  // 從清單選到看不到的東西時，把它叫出來（例如別的分頁的物品）
  function reveal(key) {
    // 裝備箱才有的東西（裝備箱的槍、防具、隊員頭像列、分解）：換成裝備箱畫面；裝備箱畫面裡找不到的（背包才有的）：換回背包。其他的留在現在的畫面
    const chest = /^chest:|^(item|detailImg):gear:(?!w:)|^(panel\.armorWho|box\.armorWhoItem|btn\.gearScrap|text\.scrapNote|text\.descArmor|btn\.gearAcc\d|btn\.gearScrapAcc)$/.test(key);
    if (chest && !campArmorOpen) setScreen(true);
    else if (!chest && campArmorOpen && !els(key).length) setScreen(false);
    const gun = /^(?:item|slotGun):gear:w:(.+)$/.exec(key);   // 背包、左邊武器格只看得到拿著的那把：先換成這把
    if (gun && activeGunId() !== gun[1]) { equipState.loadout.main = gun[1]; renderBackpack(); }
    if (els(key).length) return;
    if (/^btn\.gearAcc\d$|^btn\.gearScrapAcc$/.test(key)) { const acc = ownedGear().filter(g => g.gear.kind === 'acc'), g = acc.find(g => !g.worn) || acc[0]; if (g) { backpackSel = g.id; renderBackpack(); } return; }   // 隨身物品的按鈕：選一件隨身物品（「分解」要沒穿著的才有）
    const id = key.replace(/^(item|chest|detailImg):/, ''); if (id === key) return;
    if (id.startsWith('gear:')) { if (!chest) backpackTab = WEAPON_TAB.id; const inst = bagIsGearType(id) && ownedGear(true).find(g => bagGearType(g.id) === id); backpackSel = inst ? inst.id : id; if (!chest && id.startsWith('gear:w:')) equipState.loadout.main = id.slice(7); renderBackpack(); return; }
    if (!ownedItems().some(i => i.id === id)) backpackTab = 'all';
    backpackSel = id; renderBackpack();
  }
  // 換畫面：chest＝在基地打開裝備箱（防具箱）時的畫面（換的是部隊長的防具）；否則＝一般的背包。告訴編輯器，上面的按鈕跟著換
  function setScreen(chest) {
    campArmorOpen = !!chest; armorWho = 'winter'; armorSlotPick = null; backpackTab = chest ? GEAR_TAB.id : 'consumable'; backpackSel = null;
    renderBackpack(); post({ type: 'screen', chest: campArmorOpen });
  }
  function setup() {
    try {
      const list = mapList(), idx = list.findIndex(m => /應變中心/.test(m.name));
      switchMap(Math.max(0, idx)); newGame();
      const ov = document.getElementById('overlay'); if (ov) ov.style.display = 'none';
      G.running = true;
      document.querySelectorAll('#itemIntro, #pauseBadge').forEach(el => el.classList.add('hidden'));
      const editors = document.getElementById('editors'); if (editors) editors.style.display = 'none';
      for (const it of allItems()) supplyInventory.set(it.id, 3);   // 每一種都放 3 個，看得到所有物品（存檔被擋住了，不會留下來）
      for (const id of PLAYER_GUNS) equipState.weapons[id] = equipState.weapons[id] || 1;   // 兩把槍都有，才調得到圖
      const used = new Set();
      for (const s of EQUIP_SLOTS) {   // 每個裝備格都穿一件，看得到裝備的圖
        const def = EQUIPMENT.find(e => s.kinds.includes(e.kind) && !used.has(e.id)); if (!def) continue;
        used.add(def.id); equipState.owned[def.id] = equipState.owned[def.id] || 1; equipState.equipped[s.id] = def.id;
      }
      const realClose = closeBackpack;
      closeBackpack = silent => { if (!keepOpen) realClose(silent); };   // 預覽裡背包一直開著
      openBackpack(); keepOpen = true;
      sendParts(); post({ type: 'opened' });
    } catch (e) { console.warn('背包編輯器預覽：準備畫面失敗', e); }
  }
  function applyState(m) {
    const replace = (obj, data) => { for (const k of Object.keys(obj)) delete obj[k]; Object.assign(obj, JSON.parse(JSON.stringify(data || {}))); };
    replace(BACKPACK_LAYOUT, m.layout || { elements: {}, texts: {} });
    replace(ITEM_TEXTS, m.itemTexts || {});
    if (m.ws && typeof WORKSHOP_CONFIG !== 'undefined') {   // 背包編輯器改的名稱、說明（開發工坊的設定：子彈、裝備、武器）
      for (const [key, w] of Object.entries(m.ws)) {
        workshopTextSet(WORKSHOP_CONFIG, key, 'name', w.name || '');
        workshopTextSet(WORKSHOP_CONFIG, key, workshopDescField(key), w.desc || '');
        workshopTextSet(WORKSHOP_CONFIG, key, 'iconRot', w.rot || 0);   // 圖片斜度
        workshopLevelsSet(WORKSHOP_CONFIG, key, w.levels);   // 每一級的效果說明（「目前效果」改的字）
      }
      lastTexts = null;   // 一定重算
    }
    const texts = JSON.stringify([BACKPACK_LAYOUT.texts, ITEM_TEXTS]);
    if (texts !== lastTexts) { lastTexts = texts; applyItemTexts(); if (backpackOpen) renderBackpack(); }   // 改了字：重畫背包，拿掉的字才會變回原本的
    applyBackpackLayout();
    if (selKey) sendInfo(selKey);
    if (wantList) sendItemList();
  }
  function center(key, axis) {   // 對齊外面那一層（它所在的框）的正中間
    const el = els(key)[0], parentEl = el && el.parentElement; if (!parentEl) return;
    const r = el.getBoundingClientRect(), pr = parentEl.getBoundingClientRect(), s = scaleOf(parentEl) || 1, o = over(key);
    if (axis !== 'y') o.x = Math.round((o.x || 0) + (pr.left + pr.width / 2 - (r.left + r.width / 2)) / s);
    if (axis !== 'x') o.y = Math.round((o.y || 0) + (pr.top + pr.height / 2 - (r.top + r.height / 2)) / s);
    applyBackpackLayout(); post({ type: 'move', key, x: o.x || 0, y: o.y || 0 }); post({ type: 'moved', key }); sendInfo(key);
  }
  window.addEventListener('message', e => {
    const m = e.data; if (!m || m.src !== 'bagedit-editor') return;
    if (m.type === 'state') applyState(m);
    else if (m.type === 'select') { selKey = m.key; if (m.key) reveal(m.key); sendInfo(m.key); }
    else if (m.type === 'center') center(m.key, m.axis);
    else if (m.type === 'mode') { play = !!m.play; hoverKey = null; }
    else if (m.type === 'screen') { if (!!m.chest !== campArmorOpen) setScreen(m.chest); }   // 編輯器上面的「🎒 背包／🛡️ 裝備箱」
    else if (m.type === 'setup') setup();
    else if (m.type === 'itemList') { wantList = !!m.on; if (wantList) sendItemList(); }   // 「📝 全部物品說明」頁打開／關掉
    else if (m.type === 'ping' && document.readyState !== 'loading') post({ type: 'ready' });   // 程式都載完就回答（不用等圖片下載完）
  });

  // ---- 滑鼠：點一下選、拖曳移動、拖右下角的小方塊改大小；試玩模式下照遊戲原本的方式點 ----
  let outline = null, handle = null, hoverBox = null;
  const extra = [];
  window.addEventListener('pointerdown', ev => {
    if (handle && ev.target === handle && selKey) {   // 改大小
      ev.preventDefault(); ev.stopImmediatePropagation();
      const el = els(selKey)[0]; if (!el) return;
      const o = over(selKey);
      const img = backpackPart(selKey).kind === 'img', frame = /^(box\.|slot:)/.test(selKey);   // 圖片的框：也鎖長寬比例
      drag = { key: selKey, resize: true, img, frame, sx: ev.clientX, sy: ev.clientY, size: o.size || el.offsetWidth, w: o.w || el.offsetWidth, h: o.h || el.offsetHeight, s: scaleOf(img ? el.parentElement : el), moved: false };
      return;
    }
    if (play) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const key = hit(ev.target, ev.clientY); if (!key) return;
    const cell = ev.target.closest('#backpackGrid [data-bag-item]');   // 點到物品：順便選這個物品，下面的說明欄跟著換
    if (cell && cell.dataset.bagItem !== backpackSel) selectBackpackItem(cell.dataset.bagItem);
    const tab = ev.target.closest('#backpackTabs [data-bag-tab]');   // 點到分頁：順便切過去
    if (tab && tab.dataset.bagTab !== backpackTab) { backpackTab = tab.dataset.bagTab; backpackSel = null; renderBackpack(); }
    selKey = key; post({ type: 'pick', key }); sendInfo(key);
    const el = els(key)[0], o = over(key);
    drag = { key, sx: ev.clientX, sy: ev.clientY, x: o.x || 0, y: o.y || 0, s: el && el.parentElement ? scaleOf(el.parentElement) : 1, moved: false };
  }, true);
  window.addEventListener('pointermove', ev => {
    if (!drag) { hoverKey = play ? null : hit(ev.target, ev.clientY); return; }
    ev.preventDefault();
    if (!drag.moved && Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) < 3) return;   // 只是點一下，不算拖
    if (!drag.moved) post({ type: 'dragstart', key: drag.key });   // 編輯器記下拖之前的樣子（Ctrl+Z 用）
    drag.moved = true;
    const dx = (ev.clientX - drag.sx) / drag.s, dy = (ev.clientY - drag.sy) / drag.s, o = over(drag.key);
    if (drag.resize && drag.img) { o.size = Math.max(4, Math.round(drag.size + dx)); post({ type: 'resize', key: drag.key, size: o.size }); }   // 圖片：長寬一起、1px 一格
    else if (drag.resize && drag.frame) { o.w = Math.max(4, Math.round(drag.w + dx)); o.h = Math.max(4, Math.round(o.w * drag.h / drag.w)); post({ type: 'resize', key: drag.key, w: o.w, h: o.h }); }   // 圖片的框：寬變多少、高照比例
    else if (drag.resize) { o.w = Math.max(4, Math.round(drag.w + dx)); o.h = Math.max(4, Math.round(drag.h + dy)); post({ type: 'resize', key: drag.key, w: o.w, h: o.h }); }
    else { o.x = Math.round(drag.x + dx); o.y = Math.round(drag.y + dy); post({ type: 'move', key: drag.key, x: o.x, y: o.y }); }
    applyBackpackLayout();   // 先在這邊動，拖起來比較順
  }, true);
  window.addEventListener('pointerup', () => { if (drag) { if (drag.moved) { post({ type: 'moved', key: drag.key }); sendInfo(drag.key); } drag = null; } }, true);
  for (const t of ['click', 'mousedown', 'mouseup', 'contextmenu', 'dblclick'])
    window.addEventListener(t, ev => { if (!play || ev.target === handle) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
  window.addEventListener('keydown', ev => {   // 方向鍵交給編輯器微調；其他鍵不給遊戲（不會走路、不會開別的視窗）
    if (ev.key.startsWith('Arrow') && selKey && !play) post({ type: 'arrow', key: ev.key, shift: ev.shiftKey });
    const k = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && (k === 'z' || k === 'y')) post({ type: k === 'y' || ev.shiftKey ? 'redo' : 'undo' });   // Ctrl+Z／Ctrl+Y 交給編輯器
    if ((ev.ctrlKey || ev.metaKey) && k === 's') post({ type: 'save' });
    ev.preventDefault(); ev.stopImmediatePropagation();
  }, true);
  // 背包換分頁、選物品之後，選著的東西的大小、文字可能變了：告訴編輯器
  let infoTimer = 0;
  const bp = document.getElementById('backpack');
  if (bp) new MutationObserver(() => { clearTimeout(infoTimer); infoTimer = setTimeout(() => { if (selKey && !drag) sendInfo(selKey); }, 60); }).observe(bp, { childList: true, subtree: true });

  // ---- 選到的東西外面畫虛線（同一組的其他幾個畫細虛線）；滑鼠停著的畫黃色細線 ----
  const box = css => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;display:none;' + css; document.body.appendChild(d); return d; };
  const place = (d, r, pad) => Object.assign(d.style, { display: 'block', left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
  function loop() {
    if (!outline && document.body) {
      outline = box('border:2px dashed #7fd7da;border-radius:4px');
      hoverBox = box('border:1px solid rgba(255,214,102,.9);border-radius:4px');
      handle = box('width:12px;height:12px;box-sizing:border-box;background:#7fd7da;border:2px solid #10232a;border-radius:2px;cursor:nwse-resize;pointer-events:auto;z-index:100000');
      handle.title = '拖曳改大小';
    }
    if (outline) {
      const list = selKey ? els(selKey) : [];
      if (list.length) {
        const r = list[0].getBoundingClientRect();
        place(outline, r, 2);
        Object.assign(handle.style, { display: 'block', left: (r.right - 5) + 'px', top: (r.bottom - 5) + 'px' });
      } else { outline.style.display = 'none'; handle.style.display = 'none'; }
      while (extra.length < Math.min(list.length - 1, 60)) extra.push(box('border:1px dashed rgba(127,215,218,.7);border-radius:4px'));
      extra.forEach((d, i) => { const el = list[i + 1]; if (el) place(d, el.getBoundingClientRect(), 1); else d.style.display = 'none'; });
      const hl = hoverKey && hoverKey !== selKey && !drag ? els(hoverKey)[0] : null;
      if (hl) place(hoverBox, hl.getBoundingClientRect(), 1); else hoverBox.style.display = 'none';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
