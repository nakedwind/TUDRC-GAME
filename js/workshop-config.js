/* ===== 開發工坊的設定（data/workshop.js）套用到遊戲 =====
   ・裝備／武器的名稱、圖片、說明、取得地點：直接改掉 data/equipment.js 讀進來的資料
     （所以背包、裝備欄看到的名稱和圖片也會跟著變）。
   ・外觀（字的顏色、大小、欄位大小）：變成 CSS 變數，開發工坊的樣式（css/style.css）會讀它。
   必須在 data/equipment.js 和 data/workshop.js 之後載入。開發工坊編輯器也用這個檔案。
*/
// 外觀的預設值（＝沒用編輯器改過時的樣子）。編輯器的「恢復預設」就是回到這些數字。
const WORKSHOP_STYLE_DEFAULT = {
  // 金色按鈕（開發／升級／製作）所有項目共用的位移、寬、高、字級（px；0＝原本的）：開發工坊編輯器勾「套用到所有頁」時改的就是這幾個
  infoBtnX: 0, infoBtnY: -35, infoBtnW: 0, infoBtnH: 0, infoBtnFont: 0,
  // 效果框所有項目共用的位移、寬、高、字級、內文（「套用到所有頁」；null＝沒有共用設定，各件照自己的）
  infoStatsX: null, infoStatsY: null, infoStatsW: null, infoStatsH: null, infoStatsFont: null, infoStatsDev: null, infoStatsNow: null, infoStatsNext: null, infoStatsWhere: null,
  // 上面四個分頁（＝跟諾亞對話時的四個選項）的文字（前面的圖示、後面的數量不用改）
  pageMake: '製作裝備', pageUp: '升級裝備', pageAmmo: '補充彈藥', pageBuild: '開發建築物',
  tabDev: '可開發', tabUp: '可升級',   // 舊的兩個分頁（已經不用了，留著讓舊設定檔讀得進來）
  // 最上面的標題列：小標、大標題、說明的文字／大小／顏色，整塊的位移（px；正數＝往右／往下）
  headSmall: '諾亞的開發工坊', headSmallSize: 10, headSmallColor: '#d8ae5d',
  headTitle: '裝備開發・升級', headTitleSize: 22, headTitleColor: '#fff8e7',
  headSub: '', headSubSize: 12, headSubColor: '#929dab',
  headX: 0, headY: 0,
  panelW: 1010,          // 工坊視窗最大寬度（px）
  panelH: 620,           // 工坊視窗最大高度（px）
  // 說明欄右邊的金色按鈕（升級／開發）：寬、高（0＝原本的大小：照欄寬、照文字）、文字大小、位移（正數＝往右／往下）
  actBtnW: 0, actBtnH: 0, actBtnFont: 14, actBtnX: 0, actBtnY: 0,
  infoY: 0,              // 下方說明欄整塊（圖片、說明、按鈕一起）的上下位移：負數＝往上（上面的格子區變矮），正數＝往下（超出視窗底的部分會被切掉）
  // 說明欄裡的文字（名稱、說明、數值）單獨移動（正數＝往右／往下）；左邊的圖片是每件自己調（data/workshop.js 的 items[…].infoImgX／infoImgY）
  infoTextX: 0, infoTextY: 0,
  numColor: '#CF9447',   // 說明裡的數字（Lv2、8 格、1.4 秒…）
  whereColor: '#A958E2', // 說明裡的「戰鬥區域」和戰鬥區域裡的東西（下面 whereWords 列的字）
  whereWords: '戰鬥區域、上鎖的置物櫃、上鎖的置物箱、置物櫃、置物箱、異質核心',   // 用「戰鬥區域」顏色的字（用「、」分開）
  itemColor: '#A958E2',  // 說明裡的道具名稱（電池、杏仁水、急救包…）
};
// 數字型的設定在 CSS 裡要加 px
const WORKSHOP_STYLE_VARS = {
  headSmallSize: ['--ws-head-small-size', 'px'], headSmallColor: ['--ws-head-small-color', ''],
  headTitleSize: ['--ws-head-title-size', 'px'], headTitleColor: ['--ws-head-title-color', ''],
  headSubSize: ['--ws-head-sub-size', 'px'], headSubColor: ['--ws-head-sub-color', ''],
  headX: ['--ws-head-x', 'px'], headY: ['--ws-head-y', 'px'],
  panelW: ['--ws-panel-w', 'px'], panelH: ['--ws-panel-h', 'px'], 
  // 第三格：填 0 時改用這個值（0＝原本的大小）
  actBtnW: ['--ws-act-w', 'px', '100%'], actBtnH: ['--ws-act-h', 'px', 'auto'], actBtnFont: ['--ws-act-font', 'px'], actBtnX: ['--ws-act-x', 'px'], actBtnY: ['--ws-act-y', 'px'],
  infoY: ['--ws-info-y', 'px'],
  infoTextX: ['--ws-info-text-x', 'px'], infoTextY: ['--ws-info-text-y', 'px'],
  numColor: ['--ws-num-color', ''], whereColor: ['--ws-where-color', ''], itemColor: ['--ws-item-color', ''],
};
function workshopStyle(cfg) {   // 預設值＋設定檔裡改過的
  return { ...WORKSHOP_STYLE_DEFAULT, ...((cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {})).style || {}) };
}
// ---- 開發工坊新手教學的台詞（第一次跟諾亞說話時跳；js/workshop-tutorial.js）----
// 這裡是預設的字；開發工坊編輯器「🎓 新手教學台詞」改過的存在 data/workshop.js 的 tutorial，遊戲先讀那邊，沒寫才用這裡的。
// 可以用 <b>粗體</b>、<small>小字</small>、<br> 換行；{make}{up}{ammo}{build}＝四個分頁現在的名字、{gift}＝送的那件裝備的名字
// 每一格：[代號, 編輯器上的說明, 預設的字]（順序＝教學裡出現的順序）
const WORKSHOP_TUTORIAL_LINES = [
  ['ask',      '對話框：諾亞問要不要介紹', '第一次來開發工坊吧？要我帶你看一下這裡能做什麼嗎？'],
  ['askCard',  '詢問卡片上的字', '要聽諾亞介紹開發工坊嗎？'],
  ['askYes',   '按鈕：要聽', '好，介紹一下'],
  ['askNo',    '按鈕：跳過', '我自己看就好'],
  ['intro',    '開場說明', '這裡是我的開發工坊，用<b>異質碎片</b>和<b>經費</b>就能開發裝備、建築，也能幫你升級。<br><small>異質碎片在戰鬥區域打怪、挖礦、打倒 BOSS 都拿得到</small>'],
  ['clickMake','請玩家點「製作裝備」', '先來做一件裝備吧！點「<b>{make}</b>」'],
  ['pickGift', '介紹送的裝備', '這件是<b>{gift}</b>，穿上可以減少受到的傷害。'],
  ['freeDev',  '請玩家按免費按鈕', '第一件我送你！按下面的按鈕，免費做一件'],
  ['freeBtn',  '按鈕上取代價錢的字', '免費'],
  ['made',     '做好了', '做好了，放進你的背包了。<br>開發過的裝備就算學會了，之後隨時可以按「<b>製作一件</b>」再做。'],
  ['squad',    '隊友也能穿', '這件背心<b>全隊都能穿</b>！<br>隊員身上有頭部、上身、隨身物品 3 格，到基地的<b>裝備箱</b>點隊員的頭像，就能幫他換上。'],
  ['clickUp',  '請玩家點「升級裝備」', '接著點「<b>{up}</b>」'],
  ['upgrade',  '升級說明', '手上的每一件裝備都列在這裡，<b>每一件各升各的等級</b>。<br>升得越高，格子的顏色越亮：綠、藍、紫，Lv5 是金色。'],
  ['scrap',    '分解說明', '用不到的裝備，在右邊點一下就能<b>分解</b>，會退回一半的碎片和經費。'],
  ['clickAmmo','請玩家點「補充彈藥」', '再來點「<b>{ammo}</b>」'],
  ['ammo',     '彈藥說明', '特殊子彈用<b>經費</b>買，放進購物車再結帳。<br><small>買來的子彈要到背包的彈藥包裝進彈匣</small>'],
  ['clickBuild','請玩家點「開發建築物」', '最後點「<b>{build}</b>」'],
  ['build',    '建築說明', '新手區以外的建築都要在這裡<b>開發</b>，開發好會放進建築快捷欄。<br>建築最高可以升到 <b>Lv5</b>，血量和威力都會變強。'],
  ['end',      '結尾', '介紹完了！以後想做什麼再來找我。<br><small>按 × 或 Esc 關掉工坊，會回到跟我的對話</small>'],
  ['armorWho', '裝備箱：請玩家點隊員頭像', '要幫隊友換裝備：先點左邊<b>隊員的頭像</b>'],
  ['armorItem','裝備箱：請玩家點裝備', '點一下背包裡的裝備'],
  ['armorWear','裝備箱：請玩家按穿上', '按「<b>穿上</b>」'],
  ['armorDone','裝備箱：穿好了', '穿好了！之後在裝備箱點頭像，就能幫每位隊員換裝備。'],
];
const WORKSHOP_TUTORIAL_GIFT = 'vest';   // 教學送的裝備（data/equipment.js 的 id；標準防護背心）
// 讀一句台詞：設定檔（或編輯器正在改的 cfg）有寫就用它，沒寫用預設
function workshopTutorialText(key, cfg) {
  const own = ((cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {})).tutorial || {})[key];
  if (typeof own === 'string' && own.trim()) return own;
  const row = WORKSHOP_TUTORIAL_LINES.find(r => r[0] === key);
  return row ? row[2] : '';
}
// 開發工坊的四個頁面（跟諾亞對話時的四個選項，也是工坊上面的四個分頁）：[代號, 圖示, 外觀設定裡文字的欄位]
//   make 製作裝備（開發新裝備、再做一件）／up 升級裝備（裝備研發等級、手槍、彈匣、背包擴充）／ammo 彈藥（用經費買子彈）／build 開發建築物（開發、升級建築）
const WORKSHOP_PAGES = [['make', '🛠️', 'pageMake'], ['up', null, 'pageUp'], ['ammo', '🔫', 'pageAmmo'], ['build', '🧱', 'pageBuild']];
const workshopPageName = (id, cfg) => { const p = WORKSHOP_PAGES.find(x => x[0] === id); const st = workshopStyle(cfg); return p ? st[p[2]] || WORKSHOP_STYLE_DEFAULT[p[2]] : id; };
// 上面的分頁：[代號, 圖示＋文字]（遊戲的開發工坊、編輯器的預覽共用）；文字空白＝原本的字
function workshopTabs(cfg) {
  const e = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return WORKSHOP_PAGES.map(([id, icon]) => [id, (icon || WS_UP_ICON) + ' ' + e(workshopPageName(id, cfg))]);
}
// 標題列的三行字（遊戲的開發工坊、編輯器的預覽共用）：空白＝不顯示那一行
function workshopHeadHtml(cfg) {
  const st = workshopStyle(cfg), e = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return '<div class="workshop-title">' + (st.headSmall ? '<small>' + e(st.headSmall) + '</small>' : '') + (st.headTitle ? '<h2>' + e(st.headTitle) + '</h2>' : '') + (st.headSub ? '<p>' + e(st.headSub) + '</p>' : '') + '</div>';
}
function applyWorkshopStyle(el, cfg) {   // 把外觀設定寫成 CSS 變數（el＝#workshop）
  if (!el) return;
  const st = workshopStyle(cfg);
  for (const [k, [name, unit, zero]] of Object.entries(WORKSHOP_STYLE_VARS)) el.style.setProperty(name, zero !== undefined && Number(st[k]) === 0 ? zero : st[k] + unit);
}

// 最高幾級（data/equipment.js 的 EQUIP_MAX_LV）；LV_INDEX＝[0, 1, …, 最高-1]
const WORKSHOP_MAX_LV = typeof EQUIP_MAX_LV !== 'undefined' ? EQUIP_MAX_LV : 5;
const WORKSHOP_LV_INDEX = Array.from({ length: WORKSHOP_MAX_LV }, (_, i) => i);
// ---- 說明文字上色（遊戲的開發工坊、編輯器的預覽共用）----
// 數字（Lv2、8 格、1.4 秒、−10%…）＝橘色；「戰鬥區域」和戰鬥區域裡的東西（外觀設定 whereWords，例如「上鎖的置物櫃」）＝紫色；
// 道具名稱（電池、杏仁水…）＝道具顏色（css/style.css 的 .ws-num／.ws-where／.ws-item）
function workshopItemNames() {   // 道具名稱：背包的補給、零食飲料（data/supplies.js）＋其他物品（data/items.js）＋異質碎片
  const names = new Set(['異質碎片']);
  if (typeof SUPPLIES !== 'undefined') for (const it of SUPPLIES) if (it.name) names.add(it.name);
  if (typeof ITEMS !== 'undefined') for (const it of ITEMS) if (it.name) names.add(it.name);
  return [...names].filter(n => n.length >= 2).sort((a, b) => b.length - a.length);   // 長的先比（「杏仁水保溫杯」比「杏仁水」先）
}
// 戰鬥區域的字＋道具名稱合成一個比對：長的先比（「置物櫃鑰匙」是道具、「置物櫃」是戰鬥區域的東西，不會互相切斷）
let workshopWordCache = { key: null, re: null, cls: null };
const workshopWhereWords = st => String((st || workshopStyle()).whereWords || '').split(/[、,，;；\s]+/).map(w => w.trim()).filter(Boolean);
function workshopWords(st) {
  const where = workshopWhereWords(st), key = where.join('|');
  if (workshopWordCache.key !== key) {
    const cls = new Map();
    for (const n of workshopItemNames()) cls.set(n, 'ws-item');
    for (const w of where) cls.set(w, 'ws-where');   // 同一個字兩邊都有：當成戰鬥區域的字
    const words = [...cls.keys()].sort((a, b) => b.length - a.length);
    workshopWordCache = { key, cls, re: words.length ? new RegExp(words.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') : null };
  }
  return workshopWordCache;
}
function workshopColorize(text, st) {   // st：外觀設定（編輯器傳編輯中的；遊戲裡用 data/workshop.js 的）
  const w = workshopWords(st);
  let out = String(text).replace(/(?:Lv)?[+\-−]?\d+(?:\.\d+)?[%°]?/g, m => '<i class="ws-num">' + m + '</i>');
  if (w.re) out = out.replace(w.re, m => '<i class="' + w.cls.get(m) + '">' + m + '</i>');
  return out
    .replace(/\u2063([^\u2063]*)\u2063/g, '<i class="ws-num">$1</i>');   // 數值欄填的文字（例如 ∞）：跟數字一樣橘色
}

// 背包擴充、建築在開發工坊編輯器調的圖片大小、位移（data/workshop.js 的 items['bag:…']、items['bld:…']）
const workshopExtraLook = key => (typeof WORKSHOP_CONFIG !== 'undefined' && WORKSHOP_CONFIG.items && WORKSHOP_CONFIG.items[key]) || {};
// ---- 開發工坊裡的圖片大小（iconScale，%）：圖示框不變，只放大縮小裡面的圖（css/style.css 的 --ws-img-scale）----
// 圖片位移（iconX／iconY，px）：正數＝往右／往下（--ws-img-x／--ws-img-y）
// 圖片斜度（iconRot，度）：正數＝順時針，負數＝逆時針（--ws-img-rot）
const workshopIconVars = (scale, x, y, rot) => [rot ? '--ws-img-rot:' + rot + 'deg' : '', scale && scale !== 100 ? '--ws-img-scale:' + scale / 100 : '', x ? '--ws-img-x:' + x + 'px' : '', y ? '--ws-img-y:' + y + 'px' : ''].filter(Boolean).join(';');
const workshopIconStyle = d => { const v = d ? workshopIconVars(d.iconScale, d.iconX, d.iconY, d.iconRot) : ''; return v ? ' style="' + v + '"' : ''; };
// 下方說明欄裡的圖片位移（infoImgX／infoImgY，px，每件分開）：正數＝往右／往下（--ws-info-img-x／--ws-info-img-y）
// 圖片大小（infoImgSize，px＝圖的寬，高度照比例；沒寫＝原本的 88，武器 100）：用縮放畫，圖片框、文字位置都不會動（--ws-info-img-size）
// 圖片斜度：跟格子裡用同一個 iconRot（--ws-info-img-rot），背包、裝備箱也是（js/backpack-layout.js）
const workshopInfoImgVars = (x, y, size, rot) => [rot ? '--ws-info-img-rot:' + rot + 'deg' : '', x ? '--ws-info-img-x:' + x + 'px' : '', y ? '--ws-info-img-y:' + y + 'px' : '', size > 0 ? '--ws-info-img-size:' + Math.round(size) : ''].filter(Boolean).join(';');
const workshopInfoImgStyle = d => { const v = d ? workshopInfoImgVars(d.infoImgX, d.infoImgY, d.infoImgSize, d.iconRot) : ''; return v ? ' style="' + v + '"' : ''; };

// ---- 開發／升級除了異質碎片，也要花經費（錢包的錢，G.money）----
// 預設＝那一次要花的異質碎片 × WORKSHOP_MONEY_RATE，再取到 10 的倍數（例如 60 個碎片 → $120）；想整體調貴／調便宜改這個數字。
// 2026-11-02 經費改成每張戰鬥地圖只給一次（全部地圖加起來約 $25,000，另有 BOSS 特別獎金），原本 × 15 全部開發完要三十幾萬，改成 × 2（全部約 $46,000）
// 每件可以在開發工坊編輯器另外填（設定檔 items[key].money；新增的裝備在 added 裡）：
//   裝備 [開發, 升到 Lv2, …]、武器 [升到 Lv2, …]、彈匣 [升到 Lv2, …]（跟 cost 同一格對同一格；null＝照預設算）；子彈＝一個數字
const WORKSHOP_MONEY_RATE = 2;
const workshopMoneyAuto = shards => Math.max(0, Math.round((Number(shards) || 0) * WORKSHOP_MONEY_RATE / 10) * 10);
// key＝工坊的 key、i＝第幾格（跟 cost 一樣）、shards＝這一次的異質碎片（算預設用）
function workshopMoney(key, i, shards, cfg) {
  const c = cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {});
  const src = (Array.isArray(c.added) && c.added.find(a => a && a.id === key)) || (c.items || {})[key] || {};
  const m = Array.isArray(src.money) ? src.money[i] : src.money;
  return typeof m === 'number' && Number.isFinite(m) && m >= 0 ? Math.round(m) : workshopMoneyAuto(shards);
}

// 新版裝備（data/equipment.js 的 GEAR_SYSTEM＝2）製作一件要花多少（遊戲 js/gear-v2.js、開發工坊編輯器、Y102 編輯器共用）：
//   碎片＝開發工坊編輯器填的 make，沒填＝開發費 × GEAR_MAKE.rate（最少 GEAR_MAKE.min）；經費＝makeMoney，沒填＝碎片 × WORKSHOP_MONEY_RATE
//   d＝裝備資料（用到 cost、make、makeMoney）
function gearMakeCost(d) {
  const mk = typeof GEAR_MAKE !== 'undefined' ? GEAR_MAKE : { rate: 1 / 3, min: 10 };
  const base = (d.cost && (d.cost[0] || d.cost[1])) || 60, auto = Math.max(mk.min, Math.round(base * mk.rate));
  const shards = Number.isFinite(d.make) ? d.make : auto;
  return { shards, money: Number.isFinite(d.makeMoney) ? d.makeMoney : workshopMoneyAuto(shards), autoShards: auto };
}

// 新版裝備「製作裝備」頁的格子左上角：這種裝備全部持有幾件（背包＋大家身上；遊戲 js/gear-v2.js 和編輯器預覽共用）
const gearOwnedTileNote = n => '持有 ' + n;

// ---- 分解退回多少（遊戲 js/equipment.js、js/gear-v2.js 和開發工坊編輯器的預覽共用同一套）----
// paid＝這一件到目前為止花過的每一筆：[{ shards: 異質碎片, money: 經費 }, …]（開發或製作那一筆＋每一次升級各一筆）
// 退回：碎片、經費各一半（加總後再除以 2，小數捨去）
function workshopScrapRefund(paid) {
  let shards = 0, money = 0;
  for (const p of paid || []) { shards += Number(p && p.shards) || 0; money += Number(p && p.money) || 0; }
  return { shards: Math.floor(shards / 2), money: Math.floor(money / 2) };
}
// 升級花的每一筆：從 fromLv 升到 toLv（例如 Lv1→Lv3＝兩筆）；one(lv)＝從 lv 升一級要花的 { shards, money }
function workshopUpgradePaid(fromLv, toLv, one) {
  const out = []; for (let lv = fromLv; lv < toLv; lv++) out.push(one(lv)); return out;
}
// 分解按鈕下面那行小字
function workshopScrapNote(r) {
  const parts = ['<i class="ws-shard" role="img" aria-label="異質碎片"></i>' + r.shards];
  if (r.money) parts.push('經費 $' + r.money.toLocaleString('en-US'));
  return '返還一半的材料（' + parts.join('、') + '）';
}
// 分解完的提示裡「返還了什麼」
function workshopScrapGot(r) {
  return '<b>' + r.shards + '</b> 個異質碎片' + (r.money ? '、<b>$' + r.money.toLocaleString('en-US') + '</b> 經費' : '');
}

// 下方說明欄的說明：盡量一行寫完——太長就把字縮小（最小 WS_DESC_MIN_FONT px），縮到最小還放不下才換行（遊戲、開發工坊編輯器的預覽都用）
const WS_DESC_MIN_FONT = 10;
function fitWorkshopDesc(root) {
  const d = root && root.querySelector('.ws-info [data-wsp="desc"]'); if (!d) return;
  d.style.whiteSpace = 'nowrap';
  const room = d.clientWidth, need = d.scrollWidth; if (!room || need <= room) return;   // 還沒顯示（寬度 0）或放得下：不用縮
  const base = parseFloat(getComputedStyle(d).fontSize);
  d.style.fontSize = Math.max(WS_DESC_MIN_FONT, Math.floor(base * room / need * 10) / 10) + 'px';
  if (d.scrollWidth > d.clientWidth) d.style.whiteSpace = '';   // 縮到最小還是太長：照原本換行
}

// ---- 下方說明欄的四塊，每件各自調位置、大小、字級（開發工坊編輯器每件的「下方說明欄的版面」）----
// 存在設定檔 items[key].infoParts（新增的裝備存在 added 裡）：{ name: { x, y, w, h, font }, tag: {…}, desc: {…}, stats: {…}, btn: {…} }
//   x／y＝位移（px，正數＝往右／往下）、w／h＝寬高（px，0／沒寫＝原本的）、font＝字級（px，0＝原本的）
//   每一塊也可以改字（見下面 WORKSHOP_INFO_LABELS；名稱、說明照原本的欄位）
const WORKSHOP_INFO_PARTS = { name: '名稱', tag: '標籤（未開發／Lv）', desc: '說明', stats: '效果框（開發後／目前效果／取得方式）', btn: '按鈕（開發／升級）' };
// 每一塊可以改的字：[欄位, 什麼時候出現, 原本的字]；{lv}＝目前等級、{next}＝下一級
const WORKSHOP_INFO_LABELS = {
  tag: [['dev', '還沒開發', '未開發'], ['field', '只能在戰鬥區域拿到、還沒拿到', '戰鬥區域取得'], ['lv', '拿到之後', 'Lv{lv}']],
  stats: [['dev', '還沒開發（效果框的標題）', '開發後（Lv1）'], ['now', '拿到之後', '目前效果（Lv{lv}）'], ['next', '還能升級時（下面那一格）', '升級後（Lv{next}）'], ['where', '只能在戰鬥區域拿到', '取得方式']],
};
// 這一塊改過的字（沒改＝原本的字 fallback）；vars＝{ lv, next }
function workshopInfoLabel(key, part, field, fallback, vars, cfg) {
  const o = workshopInfoPartsOf(key, cfg)[part] || {}, t = typeof o[field] === 'string' && o[field] !== '' ? o[field] : null;
  if (t === null) return fallback;
  return t.replace(/\{lv\}/g, vars && vars.lv != null ? vars.lv : '').replace(/\{next\}/g, vars && vars.next != null ? vars.next : '');
}
function workshopInfoPartsOf(key, cfg) {
  const c = cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {});
  const src = (Array.isArray(c.added) && c.added.find(a => a && a.id === key)) || (c.items || {})[key] || {};
  const parts = src.infoParts || {}, out = { ...parts };
  // 建築（js/build.js）、隊員裝備（js/squad-gear.js）：沒調過的那幾塊跟其他裝備一樣往上移
  if (/^(bld|sg|b):/.test(String(key))) for (const [p, d] of Object.entries(WORKSHOP_BUILD_INFO_PARTS)) out[p] = { ...d, ...parts[p] };   // b:＝子彈（彈藥頁；以前沒在工坊出現過的照明彈也跟著對齊）
  const st = workshopStyle(c), shared = {};   // 金色按鈕：沒有單獨調過的，一律用共用的設定
  for (const [f, k] of Object.entries(WORKSHOP_BTN_SHARED)) if (st[k]) shared[f] = st[k];
  out.btn = { ...shared, ...parts.btn };
  const sharedStats = {};   // 效果框：一樣；0 也算有設定（建築、隊員裝備才會跟著回到 0，不留在上面的 -20）
  for (const [f, k] of Object.entries(WORKSHOP_STATS_SHARED)) if (st[k] != null) sharedStats[f] = st[k];
  out.stats = { ...out.stats, ...sharedStats, ...parts.stats };
  return out;
}
// 開發工坊的建築、隊員裝備：說明欄各塊的位置（跟編輯器裡調好的裝備一樣：文字往上 20）
const WORKSHOP_BUILD_INFO_PARTS = { name: { y: -20 }, tag: { y: -20 }, desc: { y: -20 }, stats: { y: -20 } };
// 金色按鈕每個欄位對應到外觀設定的哪一個（WORKSHOP_STYLE_DEFAULT）
const WORKSHOP_BTN_SHARED = { x: 'infoBtnX', y: 'infoBtnY', w: 'infoBtnW', h: 'infoBtnH', font: 'infoBtnFont' };
// 效果框每個欄位對應到外觀設定的哪一個；dev／now／next／where＝內文（WORKSHOP_INFO_LABELS.stats）
const WORKSHOP_STATS_SHARED = { x: 'infoStatsX', y: 'infoStatsY', w: 'infoStatsW', h: 'infoStatsH', font: 'infoStatsFont', dev: 'infoStatsDev', now: 'infoStatsNow', next: 'infoStatsNext', where: 'infoStatsWhere' };
const WORKSHOP_PART_SHARED = { btn: WORKSHOP_BTN_SHARED, stats: WORKSHOP_STATS_SHARED };   // 哪幾塊有「套用到所有頁」
// 放在那一塊的標籤上：data-wsp（css/style.css 用它套字級）＋位移、寬高
//   按鈕：寬、高、字級用原本「外觀 → 升級／開發按鈕」的那組變數（--ws-act-*），只蓋過這一件
function workshopInfoPartAttr(key, part, cfg) {
  const o = workshopInfoPartsOf(key, cfg)[part] || {}, n = v => Number.isFinite(v) ? v : 0, s = [];
  if (n(o.x) || n(o.y)) s.push('translate:' + n(o.x) + 'px ' + n(o.y) + 'px');
  if (part === 'btn') {
    // 按鈕的寬、高、字級直接寫在按鈕本身（workshopInfoBtnStyle），這裡外面那層只管位移
  } else {
    if (n(o.w) > 0) s.push('width:' + o.w + 'px', 'max-width:none', 'flex:none');
    if (n(o.h) > 0) s.push('min-height:' + o.h + 'px');   // 高＝至少這麼高；字比較多（例如狙擊槍的效果說明排成三行）就自動長高，不出現捲軸
    if (n(o.font) > 0) s.push('--wsp-font:' + o.font + 'px');
  }
  return ' data-wsp="' + part + '"' + (s.length ? ' style="' + s.join(';') + '"' : '');
}
// 按鈕本身的寬、高、字級：直接寫在每一顆 <button class="ws-btn"> 上（最優先，不會被外觀設定蓋掉）
//   btnHtml＝已經組好的按鈕 HTML；回傳加上 style 的版本
// 開發／升級按鈕：左邊「開發／升級」，右邊兩行＝經費（$120）、異質碎片（碎片圖＋60），兩行同一個樣式（css/style.css 的 .ws-btn-price）
// btnHtml：原本的按鈕（文字＋碎片價錢）；money＝經費（0＝不用錢就只顯示碎片）；short＝錢不夠（經費變紅）。沒有價錢的按鈕（已達最高等級…）照舊
function workshopPriceBtn(btnHtml, money, short) {
  const m = String(btnHtml).match(/^(<button[^>]*class="ws-btn)("[^>]*>)([\s\S]*?)\s*(<b>[\s\S]*<\/b>)<\/button>$/);
  if (!m) return btnHtml;
  // 「$」和碎片圖各放在一樣寬的符號格（.ws-cost-sym）裡置中：上下兩行的符號對齊、後面的數字也對齊
  const cash = money > 0 ? '<b class="ws-btn-money' + (short ? ' short' : '') + '"><i class="ws-cost-sym">$</i>' + money + '</b>' : '';   // 數字不加千分位逗號
  const shards = m[4].replace(/<i class="ws-shard"[^>]*><\/i>/, '<i class="ws-cost-sym">$&</i>');
  return m[1] + ' ws-btn-price' + m[2] + '<span class="ws-btn-label">' + m[3] + '</span><span class="ws-btn-cost">' + cash + shards + '</span></button>';
}
function workshopInfoBtnStyle(key, btnHtml, cfg) {
  const o = workshopInfoPartsOf(key, cfg).btn || {}, n = v => Number.isFinite(v) && v > 0 ? v : 0, s = [];
  if (n(o.w)) s.push('width:' + o.w + 'px', 'min-width:0', 'max-width:none');
  if (n(o.h)) s.push('height:' + o.h + 'px');
  if (n(o.font)) s.push('font-size:' + o.font + 'px', '--ws-btn-font:' + o.font + 'px');   // --ws-btn-font：金色按鈕裡的「開發／升級」和價錢跟著變（css/style.css 的 .ws-btn-price）
  return s.length ? String(btnHtml).replace(/<button type="button" class="ws-btn"/g, '$& style="' + s.join(';') + '"') : btnHtml;
}

// 「可升級」分頁前面的圖示：兩個疊在一起的綠色箭頭（照參考圖描的，取代原本的 ⬆️ emoji；遊戲的開發工坊、編輯器的預覽共用）
const WS_UP_ICON = '<svg class="ws-up-icon" viewBox="0 0 286 337" aria-hidden="true">' +
  '<polygon points="0,96 143,0 286,96 286,205 143,111 0,205" fill="#7be495"/>' +
  '<polygon points="7,232 143,146 278,232 278,334 143,245 7,334" fill="#3fbf6a"/></svg>';

// ---- 裝備／武器的文字和圖片 ----
const WORKSHOP_TEXT_FIELDS = ['name', 'image', 'desc', 'ownedDesc', 'where'];   // ownedDesc＝說明（已擁有）：拿到之後顯示在名稱下面、詳細數值上面
// 每一級數值的中文名稱（編輯器用）：label 名稱、unit 單位、scale 顯示時乘多少（例如 0.15 → 15 %；照明 220 像素 → 5.5 格）
const WORKSHOP_VALUE_INFO = {
  dmg: { label: '傷害', unit: '' }, mag: { label: '彈匣', unit: '發' }, reload: { label: '裝填', unit: '秒' }, reserve: { label: '持有上限', unit: '發' },
  shine: { label: '照明', unit: '秒' },   // 照明彈槍：照明彈亮幾秒
  shotRange: { label: '射程', unit: '格' }, pierce: { label: '穿透', unit: '隻' }, pierceDrop: { label: '穿透遞減', unit: '%' }, crit: { label: '爆擊率', unit: '%' }, gap: { label: '每發間隔', unit: '秒' },   // 狙擊槍
  double: { label: '連發機率', unit: '%' },   // 手槍 Lv3 起
  burn: { label: '燃燒', unit: '秒' }, r: { label: '火海半徑', unit: '格' }, ignite: { label: '怪物著火', unit: '秒' },
  sleep: { label: '睡眠', unit: '秒' }, mist: { label: '麻醉霧半徑', unit: '格' },
  light: { label: '照明距離', unit: '格', scale: 1 / 40 }, spread: { label: '光束角度（一半）', unit: '°' }, battery: { label: '一顆電池撐', unit: '秒' },
  fear: { label: '黑暗恐懼減少', unit: '%', scale: 100 }, filter: { label: '腐蝕、酸液減傷', unit: '%', scale: 100 },
  guard: { label: '受到的傷害減少', unit: '%', scale: 100 }, calm: { label: '理智影響減少', unit: '%', scale: 100 },
  save: { label: '疏導省 SP', unit: '%', scale: 100 }, boost: { label: '疏導多降的負荷', unit: '%', scale: 100 }, speed: { label: '移動速度加成', unit: '%', scale: 100 },
  fire: { label: '火海燙傷減少', unit: '%', scale: 100 }, corrode: { label: '腐蝕池、酸液減傷', unit: '%', scale: 100 },
  reach: { label: '疏導、急救距離加成', unit: '%', scale: 100 }, rush: { label: '指派時隊員移動加成', unit: '%', scale: 100 },
  mark: { label: '標記黑暗中怪物的範圍', unit: '格' }, range: { label: '暗處偵測範圍（怪物、核心、礦）', unit: '格' },
  mapRange: { label: '地圖偵測怪物的半徑（小地圖、T-Pad 地圖）', unit: '格' },
  // 新版裝備（GEAR_SYSTEM＝2）原本是隊員裝備的那幾件
  atk: { label: '攻擊力加成', unit: '%', scale: 100 }, accuracy: { label: '命中率加成', unit: '%', scale: 100 },
  atkRange: { label: '射程加成', unit: '格' }, winterRange: { label: '部隊長手槍射程加成', unit: '格' }, hpRegen: { label: '每秒回復 HP', unit: '' },
};
const WORKSHOP_BASE = {};   // 還沒套用設定檔前的原始資料（編輯器的「恢復原本」用）
function workshopItemDefs() {   // key → 那件裝備／武器的資料
  const out = {};
  if (typeof EQUIPMENT !== 'undefined') for (const d of EQUIPMENT) out[d.id] = d;
  if (typeof WEAPON_UPGRADES !== 'undefined') for (const [k, w] of Object.entries(WEAPON_UPGRADES)) out['w:' + k] = w;
  return out;
}
// ---- 用編輯器「新增」的裝備（added）、「刪除」的裝備（removed）----
// 新增的裝備：可以開發／撿到、穿上、升級，效果說明是編輯器裡自己寫的文字；
// 但遊戲裡實際的效果（例如照明、減傷）要另外寫程式（js/equipment.js 用 equipLv('裝備id') 讀等級），所以一開始只是「有名字、有圖」的裝備。
const WORKSHOP_KINDS = { head: '頭部', body: '上身', legs: '下身', acc: '隨身物品' };
// 開發工坊裡裝備的分組（照這個順序排）：頭部裝備（頭盔、帽子類）、上身裝備（背心、衣服類）、下身裝備（鞋子類）、隨身物品
const WORKSHOP_GEAR_GROUPS = [['head', '頭部裝備'], ['body', '上身裝備'], ['legs', '下身裝備'], ['acc', '隨身物品']];
const workshopGearGroup = kind => WORKSHOP_GEAR_GROUPS.some(g => g[0] === kind) ? kind : 'acc';   // 不認得的部位：放隨身物品
// 開發建築物頁：上面一區放還沒開發的（壓黑），下面一區放已經開發、可以升級的（一排 8 格，css 的 [data-ws-page="build"] .ws-tiles）
// owned(x)＝這個建築開發過了沒；遊戲（js/equipment.js）和開發工坊編輯器的預覽都用這一份分法
const workshopBuildGroups = (list, owned) => [['未開發', list.filter(x => !owned(x))], ['已開發・升級', list.filter(owned)]];
function workshopCustomDef(a) {   // 設定檔裡一件新增的裝備 → 遊戲用的裝備資料（跟 data/equipment.js 的格式一樣）
  const texts = Array.isArray(a.levels) ? a.levels : [];
  const cost = Array.isArray(a.cost) ? a.cost.map(n => Math.max(0, Math.round(Number(n) || 0))) : [];
  return {
    id: a.id, name: a.name || '新裝備', kind: WORKSHOP_KINDS[a.kind] ? a.kind : 'acc', icon: a.icon || '🧰', image: a.image || '',
    source: a.source === 'field' ? 'field' : 'develop', where: a.where || '', desc: '', ownedDesc: a.ownedDesc || a.desc || '',   // 說明只有一段
    iconScale: typeof a.iconScale === 'number' && a.iconScale > 0 ? a.iconScale : 100,
    iconX: Number.isFinite(a.iconX) ? a.iconX : 0, iconY: Number.isFinite(a.iconY) ? a.iconY : 0,
    infoImgX: Number.isFinite(a.infoImgX) ? a.infoImgX : 0, infoImgY: Number.isFinite(a.infoImgY) ? a.infoImgY : 0,   // 下方說明欄裡的圖片位移
    iconRot: Number.isFinite(a.iconRot) ? a.iconRot : 0,   // 圖片斜度（度）：工坊、背包、裝備箱共用
    infoImgSize: Number.isFinite(a.infoImgSize) && a.infoImgSize > 0 ? a.infoImgSize : 0,   // 下方說明欄裡的圖片大小（px，0＝原本的）
    cost: WORKSHOP_LV_INDEX.map(i => cost[i] ?? [50, 100, 160, 240, 340][i] ?? 340),   // [開發, 升到 Lv2, …, 升到最高級]
    stat: lv => lv.text, levels: WORKSHOP_LV_INDEX.map(i => ({ text: String(texts[i] ?? '') })),
    custom: true,
    ...workshopGearV2Fields({}, a),   // 新版裝備：誰能穿、製作費
  };
}
// 新版裝備（GEAR_SYSTEM＝2）可以在開發工坊編輯器改的：who 誰能穿（winter／all／squad）、make 製作一件要幾個異質碎片、makeMoney 製作一件的經費
// （沒填＝照 data/equipment.js 的 GEAR_MAKE 算）。o＝設定檔裡這件的資料；直接改進 def，也回傳 def
function workshopGearV2Fields(def, o) {
  if (!o) return def;
  if (typeof o.who === 'string' && ['winter', 'all', 'squad'].includes(o.who)) def.who = o.who;
  if (typeof o.make === 'number' && Number.isFinite(o.make) && o.make >= 0) def.make = Math.round(o.make);
  if (typeof o.makeMoney === 'number' && Number.isFinite(o.makeMoney) && o.makeMoney >= 0) def.makeMoney = Math.round(o.makeMoney);
  // 照明頭盔：隊員戴的時候照明半徑、亮度是溫特的幾 %（js/equipment.js 的 squadLampMul）
  for (const k of ['squadRange', 'squadBright', 'squadBattery']) if (typeof o[k] === 'number' && Number.isFinite(o[k]) && o[k] >= 0) def[k] = Math.round(o[k]);   // squadBattery：隊員一顆電池能用多久（手電筒的幾 %）
  return def;
}
// ---- 武器的數值：每一把都用同一張表（所有武器用到的數值合起來）----
function workshopWeaponValueKeys() {   // 所有武器用到的數值，照效果說明的順序排（data/equipment.js 的 WEAPON_STAT_TERMS；持有上限在最後）
  const keys = [];
  for (const [key, b] of Object.entries(WORKSHOP_BASE)) if (key.startsWith('w:')) for (const lv of b.levels || []) for (const k of Object.keys(lv)) if (typeof lv[k] === 'number' && !keys.includes(k)) keys.push(k);
  const order = typeof WEAPON_STAT_TERMS !== 'undefined' ? WEAPON_STAT_TERMS.map(t => t[0]) : [];
  const rank = k => { const i = order.indexOf(k); return i < 0 ? order.length - 1.5 : i; };   // 不在順序表裡的：放在持有上限前面
  return keys.sort((a, b) => rank(a) - rank(b));
}
// 武器多填的數值（這把原本沒有的）→「・燃燒 5 秒」這樣的說明；只是顯示，這把槍的程式沒有用到這個數值
function workshopExtraText(key, lv, texts) {   // texts：這一級填了文字的數值（{ 數值名: '文字' }）
  if (!key.startsWith('w:') || !lv) return '';
  const own = new Set(); for (const b of (WORKSHOP_BASE[key] || {}).levels || []) for (const k of Object.keys(b)) own.add(k);
  const txt = k => texts && typeof texts[k] === 'string' && texts[k] !== '' ? texts[k] : null;
  return workshopWeaponValueKeys().filter(k => !own.has(k) && (txt(k) !== null || (typeof lv[k] === 'number' && lv[k] !== 0))).map(k => {   // 0＝不顯示
    const info = WORKSHOP_VALUE_INFO[k] || { label: k, unit: '' }, n = txt(k) !== null ? WS_TEXT_MARK + txt(k) + WS_TEXT_MARK : Math.round(lv[k] * (info.scale || 1) * 100) / 100;
    return '・' + info.label + ' ' + n + (info.unit === '%' ? '%' : info.unit ? ' ' + info.unit : '');
  }).join('');
}
// 數值欄填了數字以外的文字（例如「5～6」「？？」）：遊戲的實際數值維持原本的，只有效果說明顯示這段文字。
// 作法：把這個數值換成兩個不同的數字各算一次說明，前後一樣的部分不動，中間變動的那一段（＝這個數值）換成文字。
const WS_TEXT_MARK = '\u2063';   // 數值欄填的文字，前後各一個（看不見）
const workshopPlain = t => String(t).split(WS_TEXT_MARK).join('');   // 拿掉記號（放進輸入框、比對文字時用）
const WORKSHOP_TEXTVALS = {};   // key → [Lv1, Lv2, …] 各自 { 數值名: '文字' }
function workshopTextify(fn, lv, texts) {
  const keys = Object.keys(texts || {}).filter(k => typeof texts[k] === 'string' && texts[k] !== '');
  if (!keys.length) return fn(lv);
  const A = { ...lv }; for (const k of keys) A[k] = 1234567.89;
  const a = fn(A), spans = [];
  for (const k of keys) {
    const b = fn({ ...A, [k]: 7654321.23 }); if (b === a) continue;   // 說明裡沒有這個數值
    let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    spans.push([p, a.length - q, texts[k]]);
  }
  // 文字前後加看不見的記號（U+2063）：上色時（workshopColorize）跟數字一樣是橘色；其他地方顯示時看不到
  let out = a; for (const [p, e, t] of spans.sort((x, y) => y[0] - x[0])) out = out.slice(0, p) + WS_TEXT_MARK + t + WS_TEXT_MARK + out.slice(e);   // 從後面換回來，位置才不會跑掉
  return out;
}
// 數值填 0 的那一項，從效果說明裡拿掉（例如燃燒填 0 → 不顯示「燃燒 0 秒」）。
// 作法：把這個數值換成兩個不同的數字各算一次說明，有變的那一段（用「・」分開）就是它，拿掉。
function workshopHideZeros(fn, lv, skip) {   // skip：填了文字的數值（不算 0）
  const text = fn(lv), segs = text.split('・'), drop = new Set();
  for (const k of Object.keys(lv)) {
    if (lv[k] !== 0 || (skip && skip.has(k))) continue;
    const a = fn({ ...lv, [k]: 1234567 }).split('・'), b = fn({ ...lv, [k]: 7654321 }).split('・');
    if (a.length !== segs.length || b.length !== segs.length) continue;   // 這一項是 0 時本來就不會出現
    a.forEach((sg, i) => { if (sg !== b[i]) drop.add(i); });
  }
  return drop.size ? segs.filter((_, i) => !drop.has(i)).join('・') : text;
}
// 跟著數值自動產生的效果說明（原本的寫法＋武器多填的數值；填 0 的不顯示）
// texts：這一級填了文字的數值；沒給的話（遊戲裡）照 lv 是第幾級去查設定檔
function workshopAutoStat(key, lv, texts) {
  const b = WORKSHOP_BASE[key] || {}, fn = b.statFn; if (!lv || !fn) return '';
  if (texts === undefined && b.def && b.def.levels) { const i = b.def.levels.indexOf(lv); texts = i >= 0 ? (WORKSHOP_TEXTVALS[key] || [])[i] : null; }
  const skip = new Set(Object.keys(texts || {}).filter(k => typeof texts[k] === 'string' && texts[k] !== ''));
  // 武器的說明（weaponStat）本來就會照順序列出所有數值，不用另外接；其他寫法的才把多填的數值接在後面
  const extra = typeof weaponStat !== 'undefined' && fn === weaponStat ? '' : workshopExtraText(key, lv, texts);
  return workshopHideZeros(l => workshopTextify(fn, l, texts), lv, skip) + extra;
}
const WORKSHOP_REMOVED = {};   // 被刪掉的原本裝備／武器（key → 資料；編輯器可以「復原」）
(function applyWorkshopItems() {
  const cfg = typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {};
  const defs = workshopItemDefs(), items = cfg.items || {};
  for (const [key, def] of Object.entries(defs)) {   // 原本的裝備／武器：改名稱、圖片、說明
    WORKSHOP_BASE[key] = Object.fromEntries(WORKSHOP_TEXT_FIELDS.map(f => [f, def[f]]));
    WORKSHOP_BASE[key].stats = WORKSHOP_LV_INDEX.map(i => def.levels && def.levels[i] && def.stat ? def.stat(def.levels[i]) : '');   // 原本每一級的效果說明（跟著數值自動產生的）
    WORKSHOP_BASE[key].levels = (def.levels || []).map(lv => ({ ...lv }));   // 原本每一級的數值（編輯器比對、恢復用）
    WORKSHOP_BASE[key].statFn = def.stat;   // 原本的效果說明產生方式（還沒被設定檔改過）
    WORKSHOP_BASE[key].def = def;
    WORKSHOP_BASE[key].cost = Array.isArray(def.cost) ? def.cost.slice() : [];   // 原本的費用（編輯器比對、恢復用）
    WORKSHOP_BASE[key].who = def.who || 'winter';   // 原本誰能穿（新版裝備，編輯器比對、恢復用）
    for (const k of ['squadRange', 'squadBright', 'squadBattery']) if (typeof def[k] === 'number') WORKSHOP_BASE[key][k] = def[k];
    if (def.feel) WORKSHOP_BASE[key].feel = { ...def.feel };   // 槍的射擊手感（編輯器比對、恢復用）
    if (Array.isArray(def.bullets)) WORKSHOP_BASE[key].bullets = def.bullets.slice();   // 槍能用哪些子彈（狙擊槍；編輯器比對、恢復用）   // 照明頭盔原本的隊員倍率（編輯器比對、恢復用）
    const o = items[key]; if (!o) continue;
    if (typeof o.iconScale === 'number' && o.iconScale > 0) def.iconScale = o.iconScale;   // 開發工坊裡圖片的大小（%）
    for (const k of ['iconX', 'iconY', 'infoImgX', 'infoImgY', 'iconRot']) if (Number.isFinite(o[k])) def[k] = o[k];   // 圖片位移（px）：開發工坊格子裡、下方說明欄裡
    if (Number.isFinite(o.infoImgSize) && o.infoImgSize > 0) def.infoImgSize = o.infoImgSize;   // 下方說明欄裡的圖片大小（px）
    // 舊的設定檔只有「還沒拿到時」的說明（desc）：現在說明只有一段，就當成這件的說明（ownedDesc）
    if (typeof o.desc === 'string' && o.desc !== '' && !(typeof o.ownedDesc === 'string' && o.ownedDesc !== '')) def.ownedDesc = o.desc;
    for (const f of WORKSHOP_TEXT_FIELDS) if (typeof o[f] === 'string' && o[f] !== '') def[f] = o[f];
    workshopGearV2Fields(def, o);   // 新版裝備：誰能穿、製作費
    if (Array.isArray(o.bullets) && Array.isArray(def.bullets)) def.bullets = o.bullets.filter(id => typeof id === 'string');
    if (o.feel && typeof o.feel === 'object' && def.feel) for (const [k, n] of Object.entries(o.feel)) if (typeof n === 'number' && Number.isFinite(n) && n >= 0) def.feel[k] = n;   // 槍的射擊手感（開發工坊編輯器「🎯 射擊手感」改的）   // 槍能用哪些子彈（開發工坊編輯器勾的；狙擊槍）
    // 每一級的實際數值（傷害、彈匣、裝填秒數…）：直接改進原本的等級資料，遊戲各處讀到的就是新數值，效果說明也會跟著算
    // 開發／升級要花幾個異質碎片：有寫數字的那一格換掉（null＝原本的）
    if (Array.isArray(o.cost) && Array.isArray(def.cost)) o.cost.forEach((n, i) => { if (typeof n === 'number' && Number.isFinite(n) && n >= 0 && i < def.cost.length) def.cost[i] = Math.round(n); });
    if (Array.isArray(o.values) && def.levels) o.values.forEach((v, i) => {
      if (!v || !def.levels[i]) return;
      for (const [k, n] of Object.entries(v)) {
        if (typeof n === 'number' && Number.isFinite(n)) def.levels[i][k] = n;
        else if (typeof n === 'string' && n !== '') ((WORKSHOP_TEXTVALS[key] || (WORKSHOP_TEXTVALS[key] = []))[i] || (WORKSHOP_TEXTVALS[key][i] = {}))[k] = n;   // 文字：只顯示在效果說明
      }
    });
    // 改過數值的、還有武器：效果說明照新數值重新產生——填 0 的那一項不顯示；武器多填的數值（這把原本沒有的）接在後面
    if ((Array.isArray(o.values) || key.startsWith('w:')) && def.stat) def.stat = lv => workshopAutoStat(key, lv);
  }
  // 每一級的效果說明（例如「傷害 5・彈匣 6 發・裝填 2 秒」）：設定檔 levels 有寫就換成寫的文字；空白＝照數值自動產生（autoStat）。
  // 只換「顯示的文字」，實際的數值（傷害、彈匣…）還是 data/equipment.js 的 levels。
  // 每次都去讀設定檔（不是載入時記下來）：背包編輯器改「目前效果」的字時，預覽馬上跟著變（js/backpack-layout.js）
  for (const [key, def] of Object.entries(defs)) {
    if (!def.stat || !def.levels) continue;
    const autoStat = def.autoStat = def.stat;
    def.stat = lv => { const i = def.levels.indexOf(lv), t = i >= 0 ? (((cfg.items || {})[key] || {}).levels || [])[i] : ''; return typeof t === 'string' && t !== '' ? t : autoStat(lv); };
  }
  if (typeof EQUIPMENT === 'undefined') return;
  for (const a of Array.isArray(cfg.added) ? cfg.added : []) {   // 新增的裝備：接在最後面
    if (a && a.id && !EQUIPMENT.some(d => d.id === a.id)) EQUIPMENT.push(workshopCustomDef(a));
  }
  const removed = new Set(Array.isArray(cfg.removed) ? cfg.removed : []);   // 刪除的原本裝備：從清單拿掉
  for (let i = EQUIPMENT.length - 1; i >= 0; i--) if (removed.has(EQUIPMENT[i].id)) WORKSHOP_REMOVED[EQUIPMENT[i].id] = EQUIPMENT.splice(i, 1)[0];
  // 刪除的武器（key 是 w:武器id）：資料留著（有些程式直接讀手槍、照明彈槍的數值），只標記 removed，
  // 遊戲裡就當作沒有這把槍：工坊、背包、裝備欄都看不到，置物箱也撿不到（js/equipment.js 的 weaponHave、js/special-guns.js 的 weaponOwned）
  if (typeof WEAPON_UPGRADES !== 'undefined') for (const key of removed) {
    const w = key.startsWith('w:') && WEAPON_UPGRADES[key.slice(2)];
    if (w) { w.removed = true; WORKSHOP_REMOVED[key] = w; }
  }
  // 排列順序（開發工坊編輯器在預覽裡拖曳調整的）：開發工坊、背包都照這個順序；沒列到的照原本的順序接在後面
  const order = cfg.order || {};
  const rankOf = list => { const m = new Map((Array.isArray(list) ? list : []).map((k, i) => [k, i])); return k => m.has(k) ? m.get(k) : 1e6; };
  if (Array.isArray(order.gear)) {
    const rank = rankOf(order.gear), sorted = EQUIPMENT.map((d, i) => [d, i]).sort((a, b) => rank(a[0].id) - rank(b[0].id) || a[1] - b[1]).map(x => x[0]);
    EQUIPMENT.splice(0, EQUIPMENT.length, ...sorted);
  }
  if (Array.isArray(order.weapons) && typeof WEAPON_UPGRADES !== 'undefined') {   // 物件的 key 順序：全部拿出來、照順序放回去
    const rank = rankOf(order.weapons), entries = Object.entries(WEAPON_UPGRADES).map((e, i) => [e, i]).sort((a, b) => rank('w:' + a[0][0]) - rank('w:' + b[0][0]) || a[1] - b[1]).map(x => x[0]);
    for (const [k] of entries) delete WEAPON_UPGRADES[k];
    for (const [k, w] of entries) WEAPON_UPGRADES[k] = w;
  }
})();

// ---- 子彈、彈匣（data/equipment.js 的 BULLETS、MAGAZINE）：名稱、圖片、說明、費用、數量 ----
// 設定檔 items 裡的 key：子彈＝b:子彈id（例如 b:tranq）、彈匣＝m:magazine
//   子彈：name 名稱、image 圖片、desc 說明、cost 開發要幾個異質碎片、max 一組幾發（彈藥包一格）
//   彈匣：name 名稱、image 圖片、desc 說明、slots 每一級裝得下幾種子彈 [Lv1, Lv2, …]、cost 升級費用 [升到 Lv2, …]
const WORKSHOP_MAG_DESC = '在背包的「武器」分頁把子彈拖進彈匣格，戰鬥中滾輪就換得到。只有一般子彈不佔格子；照明彈也需要一格。';
const WORKSHOP_AMMO_BASE = {};   // 還沒套用設定檔前的原始資料（編輯器的「恢復原本」用）
// 子彈、彈匣的圖片：開發工坊格子裡的大小（iconScale，%）、位移（iconX／iconY），下方說明欄的位移、大小（infoImgX／infoImgY／infoImgSize）
function workshopAmmoImg(d, o) { for (const k of ['iconScale', 'iconX', 'iconY', 'infoImgX', 'infoImgY', 'infoImgSize', 'iconRot']) if (typeof o[k] === 'number' && Number.isFinite(o[k])) d[k] = o[k]; }
(function applyWorkshopAmmo() {
  const items = (typeof WORKSHOP_CONFIG !== 'undefined' && WORKSHOP_CONFIG.items) || {};
  const str = v => typeof v === 'string' && v !== '', num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (typeof BULLETS !== 'undefined') for (const [id, b] of Object.entries(BULLETS)) {
    const key = 'b:' + id;
    const P = typeof BULLET_PRICE !== 'undefined' ? BULLET_PRICE : {};
    WORKSHOP_AMMO_BASE[key] = { name: b.name, image: b.image || '', desc: b.desc || '', icon: b.icon, cost: b.cost || 0, max: b.max || 0, source: b.source || '', price: P[id] ?? P.default ?? 10 };   // price：一發多少錢（彈藥頁）
    const o = items[key]; if (!o) continue;
    for (const f of ['name', 'image', 'desc']) if (str(o[f])) b[f] = o[f];
    if (num(o.cost)) b.cost = Math.round(o.cost);
    if (num(o.max) && o.max >= 1) b.max = Math.round(o.max);
    workshopAmmoImg(b, o);
  }
  if (typeof MAGAZINE !== 'undefined') {
    if (!MAGAZINE.desc) MAGAZINE.desc = WORKSHOP_MAG_DESC;
    WORKSHOP_AMMO_BASE['m:magazine'] = { name: MAGAZINE.name, image: MAGAZINE.image || '', desc: MAGAZINE.desc, icon: MAGAZINE.icon, cost: MAGAZINE.cost.slice(), slots: MAGAZINE.slots.slice() };
    const o = items['m:magazine'];
    if (o) {
      for (const f of ['name', 'image', 'desc']) if (str(o[f])) MAGAZINE[f] = o[f];
      if (Array.isArray(o.slots)) o.slots.forEach((n, i) => { if (num(n) && n >= 1 && i < MAGAZINE.slots.length) MAGAZINE.slots[i] = Math.round(n); });
      if (Array.isArray(o.cost)) o.cost.forEach((n, i) => { if (num(n) && i < MAGAZINE.cost.length) MAGAZINE.cost[i] = Math.round(n); });
      workshopAmmoImg(MAGAZINE, o);
    }
  }
})();
// 背包裡子彈的說明（有沒有換行）要照工坊的說明重算：js/backpack-layout.js 比這個檔早載入，那時還讀不到工坊的設定
if (typeof applyItemTexts === 'function') { applyItemTexts(); applyBackpackLayout(); }   // 圖片斜度（iconRot）背包也要套

// 開發工坊裡會出現的子彈、彈匣（諾亞開發得出來的子彈＋彈匣）
const workshopAmmoKeys = () => Object.keys(WORKSHOP_AMMO_BASE).filter(k => k === 'm:magazine' || bulletBuyable(k.slice(2), BULLETS[k.slice(2)]));   // 彈匣＋諾亞賣的子彈（只能在後室找到的不列）

// ---- 背包擴充、建築、隊員裝備在開發工坊的文字：遊戲和開發工坊編輯器讀同一段，兩邊才不會對不上 ----
const workshopBagAbout = u => '背包的「' + u.tab + '」分頁多 ' + (u.slots[1] - u.slots[0]) + ' 格（最多 ' + u.slots[u.slots.length - 1] + ' 格）';
const workshopBagStat = (u, n) => u.tab + ' ' + u.slots[n - 1] + ' 格';
// 建築的說明：沒開發＝about、開發好了＝aboutOwned（開發工坊編輯器可以每個建築各自改，存在 data/workshop.js 的 items['bld:建築id']）；沒填＝下面這兩句原本的
const WORKSHOP_BUILD_ABOUT_DEFAULT = { about: '開發好之後，在戰鬥區域就能蓋（新手區除外）。', aboutOwned: '已經可以在戰鬥區域蓋了。升級之後，之後蓋的會更耐打（地雷、油桶、油箱炸得更痛，爐具煮得更快）。' };
// have＝開發好了沒、key＝'bld:建築id'、cfg＝編輯器編輯中的設定（遊戲不用給，讀 WORKSHOP_CONFIG）
function workshopBuildAbout(have, key, cfg) {
  const c = cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {}), o = (key && (c.items || {})[key]) || {}, f = have ? 'aboutOwned' : 'about';
  return typeof o[f] === 'string' && o[f].trim() !== '' ? o[f] : WORKSHOP_BUILD_ABOUT_DEFAULT[f];
}
// 建築的效果說明（n＝第幾級，沒給＝Lv1）：建造經費、這一級的 HP，地雷／油桶／油箱加攻擊力、爐具加煮飯速度
function workshopBuildStat(o, n, cfg) {
  const u = buildUpgradeData(o.id, cfg), i = Math.max(0, Math.min(u.max, n || 1) - 1);
  return ['建造經費 $' + o.cost, o.hp > 1 ? 'HP ' + Math.round(o.hp * (u.hp[i] ?? 100) / 100) : '', u.dmg ? '攻擊力 ' + u.dmg[i] + '%' : '', u.cook ? '煮飯速度 ' + u.cook[i] + '%' : '', u.light ? '亮度範圍 ' + u.light[i] + '%' : ''].filter(Boolean).join('・');
}
// 建築每一級的數值（data/balance.js 的 BUILD_UPGRADE＋開發工坊編輯器改過的 items['bld:建築id']）：遊戲、開發工坊編輯器共用
//   回傳 { hp: [%…], dmg: [%…] 或 null, cook: [%…] 或 null, light: [%…] 或 null（亮度範圍）, cost: [升到 Lv2…], max: 最高幾級 }
function buildUpgradeData(id, cfg) {
  const c = cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {});
  const U = typeof BUILD_UPGRADE !== 'undefined' ? BUILD_UPGRADE : {}, d = U.default || { hp: [100, 125, 150, 175, 200], cost: [60, 100, 160, 240] }, own = U[id] || {};
  const ed = ((c.items || {})['bld:' + id]) || {};
  const arr = (k, fallback) => { const base = own[k] || fallback; if (!base) return null; return base.map((n, i) => typeof (ed[k] || [])[i] === 'number' ? ed[k][i] : n); };
  const hp = arr('hp', d.hp);
  return { hp, dmg: arr('dmg', null), cook: arr('cook', null), light: arr('light', null), cost: arr('cost', d.cost), max: hp.length };
}
// 子彈一發多少經費（data/equipment.js 的 BULLET_PRICE＋開發工坊編輯器改的 items['b:子彈id'].price）
function bulletPrice(id, cfg) {
  const c = cfg || (typeof WORKSHOP_CONFIG !== 'undefined' ? WORKSHOP_CONFIG : {}), o = (c.items || {})['b:' + id] || {};
  if (typeof o.price === 'number' && o.price >= 0) return Math.round(o.price);
  const P = typeof BULLET_PRICE !== 'undefined' ? BULLET_PRICE : {};
  return P[id] ?? P.default ?? 10;
}
// 能不能在諾亞那邊買：只能在後室找到的子彈（source: 'field'）不賣
const bulletBuyable = (id, b) => id !== 'pistol' && !!b && !b.removed && b.source !== 'field';
// 「補充彈藥」頁：跟商店一樣的排版（左邊大張商品卡、右邊購物車＋合計＋結帳）。遊戲 js/equipment.js、開發工坊編輯器的預覽共用這一份
//   o.items：每種子彈 { id, name, image, price 一發多少, have 身上有幾發, room 彈藥包還放得下幾發（已經扣掉購物車裡別種子彈會多佔的格子）,
//             set 一組幾發, n 購物車裡有幾發, desc 說明（滑鼠移上去才顯示）, key 開發工坊的 key（編輯器用來選這一件） }
//   o.cash：身上的經費
//   回傳 { list: 商品卡, cart: 右邊的購物車 }
const workshopAmmoCartTotal = items => items.reduce((sum, it) => sum + it.price * (it.n || 0), 0);
// 商品卡上的「加入」這一下會加幾發：一組，但不超過彈藥包放得下的、錢買得起的
function workshopAmmoAddCount(it, cashLeft) {
  const afford = it.price > 0 ? Math.floor(cashLeft / it.price) : Infinity;
  return Math.max(0, Math.min(it.set, it.room - (it.n || 0), afford));
}
// 子彈從哪裡來的標籤（開發工坊下方說明欄、背包的子彈說明都用這一份；js/magazine.js 的 bulletSourceTag）
const bulletSourceName = s => s === 'develop' ? '開發' : s === 'field' ? '後室' : s === 'supply' ? '補給' : '';
//   o.sel：點選中的子彈 id（沒給＝第一顆）→ 回傳的 info＝下方說明欄（大圖｜名稱、標籤、說明、價錢｜加入購物車按鈕），排版跟其他頁的說明欄一樣
//   每顆子彈另外可以給：source 來源（develop／field／supply）、infoImg 說明欄圖片的樣式屬性、part(p) 五塊各自的位置屬性（開發工坊編輯器調的）
function workshopAmmoShopHtml(o) {
  const q = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const total = workshopAmmoCartTotal(o.items), left = o.cash - total;   // left：扣掉購物車後還能花的錢
  const sel = o.items.find(it => it.id === o.sel) || o.items[0];
  // 「加入購物車」按鈕：商品卡和下方說明欄用同一顆
  const buyBtn = it => {
    const n = it.n || 0, full = it.room - n <= 0, add = workshopAmmoAddCount(it, left), short = it.price * Math.min(it.set, it.room - n) - left;
    return full ? '<button class="shop-buy maxed" type="button" disabled>彈藥包滿了</button>'
      : add <= 0 ? '<button class="shop-buy" type="button" disabled>還差 $' + Math.max(1, short) + '</button>'
      : '<button class="shop-buy" type="button" data-ws-cart-add="' + it.id + '" aria-label="把 ' + q(it.name) + ' ' + add + ' 發加入購物車，$' + add * it.price + '"><span>' + (add === it.set ? '加入一組' : '加入 ' + add + ' 發') + '</span><b>$' + add * it.price + '</b></button>';
  };
  const list = o.items.map(it => {
    const n = it.n || 0, full = it.room - n <= 0, btn = buyBtn(it), on = it === sel;
    return '<article class="shop-item ammo ws-ammo-card' + (full ? ' maxed' : '') + (on ? ' sel' : '') + '" data-ws-ammo="' + it.id + '"' + (it.key ? ' data-key="' + q(it.key) + '"' : '') + ' aria-selected="' + on + '">' +
      (full ? '<span class="shop-full-tag">彈藥包滿了</span>' : '') + (n ? '<span class="shop-owned" title="購物車裡有 ' + n + ' 發">🛒' + n + '</span>' : '') +
      '<div class="shop-item-image"><img src="' + q(it.image) + '" alt=""><strong title="' + q(it.name) + '">' + q(it.name) + '</strong></div>' +
      '<span class="shop-effect">一組 ' + it.set + ' 發<small>身上 ' + it.have + ' 發</small></span>' + btn + '</article>';
  }).join('');
  const inCart = o.items.filter(it => it.n > 0), count = inCart.reduce((sum, it) => sum + it.n, 0);
  const rows = inCart.map(it => '<div class="cart-row ammo" data-ws-cart-row="' + it.id + '"><img src="' + q(it.image) + '" alt=""><span class="slot-info"><strong>' + q(it.name) + '</strong><small>$' + it.price * it.n + '</small></span>' +
    '<span class="cart-qty"><button type="button" data-ws-cart-dec="' + it.id + '" aria-label="' + q(it.name) + ' 少一發">' + (it.n > 1 ? '−' : '🗑') + '</button>' +
    '<input type="text" inputmode="numeric" data-ws-cart-input="' + it.id + '" value="' + it.n + '" aria-label="' + q(it.name) + ' 要買幾發">' +
    '<button type="button" data-ws-cart-inc="' + it.id + '" aria-label="' + q(it.name) + ' 多一發"' + (it.n >= it.room || it.price > left ? ' disabled' : '') + '>＋</button></span></div>').join('');
  const over = total > o.cash;
  const cart = '<aside class="workshop-side ws-ammo-cart shop-cart" aria-label="購物車">' +
    '<div class="bag-head"><strong>🛒 購物車</strong><span>' + count + ' 發</span><button type="button" class="ws-cart-clear" data-ws-cart-clear' + (inCart.length ? '' : ' disabled') + '>清空</button></div>' +
    '<div class="cart-list">' + (rows || '<span class="supply-empty">購物車是空的<br>按商品的「加入一組」</span>') + '</div>' +
    '<footer class="cart-foot"><div class="cart-total"><span>合計</span><b>$' + total + '</b></div><div class="cart-remain">結帳後剩 $' + (o.cash - total) + '</div>' +
    '<button type="button" class="cart-checkout" data-ws-cart-checkout' + (!inCart.length || over ? ' disabled' : '') + '>' + (over ? '還差 $' + (total - o.cash) : '結帳') + '</button></footer></aside>';
  // 下方說明欄：點商品卡選到的那顆子彈
  let info = '';
  if (sel) {
    const part = p => (sel.part ? sel.part(p) : ''), src = bulletSourceName(sel.source), n = sel.n || 0;
    const tags = '<span class="bag-tag effect">子彈</span>' + (src ? '<span class="bag-tag">' + src + '</span>' : '') + (n ? '<span class="bag-tag worn">購物車 ' + n + ' 發</span>' : '');
    const stats = '<div class="bag-gear-stat"><small>價錢</small><b>一發 $' + sel.price + '・一組 ' + sel.set + ' 發 $' + sel.price * sel.set + '</b></div>' +
      '<div class="bag-gear-stat next"><small>持有</small><b>身上 ' + sel.have + ' 發・彈藥包還放得下 ' + Math.max(0, sel.room - n) + ' 發</b></div>';
    info = '<div class="bag-detail-image"' + (sel.infoImg || '') + '><img src="' + q(sel.image) + '" alt=""></div><div class="ws-info-text"><div class="bag-gear-heading"><h3' + part('name') + '>' + q(sel.name) + '</h3><div class="bag-tags"' + part('tag') + '>' + tags + '</div></div>' +
      (sel.desc ? '<p class="bag-desc"' + part('desc') + '>' + q(sel.desc) + '</p>' : '') + '<div class="ws-info-stats"' + part('stats') + '>' + stats + '</div></div><div class="bag-actions ws-ammo-buy"' + part('btn') + '>' + buyBtn(sel) + '</div>';
  }
  return { list, cart, info: '<div class="ws-info ws-ammo-info' + (sel ? '' : ' empty') + '">' + info + '</div>' };
}
// 隊員裝備在開發工坊的說明＝裝備說明＋後面接的提示。提示可以在開發工坊編輯器改（items['sg:裝備id'].aboutTail，空白＝不接）；{n}＝目前有幾件
const WORKSHOP_SG_TAIL = '做好放進背包，在 T-Pad「Y102隊員」→ 裝備頁給隊員穿。（目前有 {n} 件）';
const workshopSquadGearAbout = (g, have, tail) => [g.desc, (typeof tail === 'string' ? tail : WORKSHOP_SG_TAIL).replace(/\{n\}/g, have)].filter(Boolean).join(' ');
