/* ===== 🎬 劇情編輯器：「🎞️ 濾鏡」分頁（回憶濾鏡的顏色和效果）=====
   資料存在 data/story-filters.js（STORY_FILTERS）；遊戲（js/story-scene.js）和這裡的預覽都用 js/story-filter-look.js 畫，看到的會一樣。
   ・可以有好幾種濾鏡（例如泛黃回想、阿瓦倫的夢），劇情每頁的「回想濾鏡」選要用哪一種。
   ・調整會自動存在瀏覽器（tudrc_story_filters_v1，跟專案檔三方合併 js/draft-sync.js）；「▶ 預覽」開遊戲時也會用這裡還沒存的設定；
     按 💾 存到專案時跟劇情一起寫進 data/story-filters.js。
   ・這個檔案要在 js/story-editor.js 之前載入；h()、$()、status() 等小工具是 story-editor.js 的，畫面要用到時才呼叫。 */
const StoryFilterEditor = (() => {
  const STORE = 'tudrc_story_filters_v1';   // 遊戲預覽（&storyDraft=1）也讀這個
  const fileData = () => (typeof STORY_FILTERS !== 'undefined' ? STORY_FILTERS : {});
  const copy = o => JSON.parse(JSON.stringify(o));
  let filters = null, cur = null, comparing = false;
  function all() {
    if (filters) return filters;
    let d = null;
    try { d = DraftSync.load(STORE, fileData(), { label: '回憶濾鏡' }); } catch (_) {}
    filters = d && typeof d === 'object' ? d : copy(fileData());
    if (!Object.keys(filters).length) filters.memory = { name: '回憶（泛黃・四周壓黑）', ...STORY_FILTER_DEFAULT, sepia: .55, saturate: .75, brightness: 1.04, tintAlpha: .08, glowAlpha: .7, glowSize: 55, dust: .5, scratch: .4, scratchDir: 'h', flicker: .4 };
    return filters;
  }
  const options = () => Object.entries(all()).map(([id, f]) => [id, f.name || id]);   // 劇情每頁「回想濾鏡」的選單
  function saveDraft() { try { localStorage.setItem(STORE, JSON.stringify(all())); } catch (e) { status('濾鏡暫存失敗：' + e.message, true); } }
  function exportText() {
    const head = '/* ===== 回憶濾鏡的設定（劇情每頁的「回想濾鏡」選這裡的名字）=====\n' +
      '   由 🎬 劇情編輯器的「🎞️ 濾鏡」分頁調整、按 💾 存到專案寫回這裡；遊戲（js/story-scene.js）和編輯器預覽都讀這一份。\n' +
      '   畫法在 js/story-filter-look.js（遊戲、編輯器共用）。每個欄位的意思：\n' +
      '     name：在編輯器裡顯示的名字\n' +
      '     sepia：泛黃（0＝不泛黃、1＝完全舊照片色）　grayscale：變灰（0～1）\n' +
      '     saturate：顏色濃淡（1＝原本、越小越淡、大於 1 更鮮豔）　brightness：亮度（1＝原本）　contrast：對比（1＝原本）\n' +
      '     hue：色相偏移（度數，-180～180，例如偏藍、偏綠）　blur：模糊（像素，0＝不模糊）\n' +
      '     tint／tintAlpha：整個畫面蓋上一層顏色、多濃（0～1）\n' +
      '     glow／glowAlpha／glowSize：四周漸漸蓋上的顏色（黑色＝四周壓黑）、多濃（0～1）、多寬（畫面的百分比 0～100）\n' +
      '     dust：污漬黑點多常出現（0～1）　scratch：刮痕多常出現（0～1）　scratchDir：刮痕方向（h＝橫、v＝直）\n' +
      '     flicker：畫面閃爍多明顯（0～1）\n' +
      '     fade：淡入淡出要幾秒 */\n';
    return head + 'const STORY_FILTERS = ' + JSON.stringify(all(), null, 2) + ';\n';
  }
  // 調整的項目：[欄位, 名稱, 最小, 最大, 一格多少, 說明]
  const SLIDERS = [
    ['sepia', '泛黃', 0, 1, .01, '0＝不泛黃，1＝完全舊照片色'],
    ['grayscale', '變灰', 0, 1, .01, '0＝原本，1＝黑白'],
    ['saturate', '顏色濃淡', 0, 2, .01, '1＝原本，越小越淡，大於 1 更鮮豔'],
    ['brightness', '亮度', .5, 1.5, .01, '1＝原本'],
    ['contrast', '對比', .5, 1.5, .01, '1＝原本'],
    ['hue', '色相偏移', -180, 180, 1, '整個畫面的顏色轉一圈（度數），例如偏藍、偏綠'],
    ['blur', '模糊', 0, 4, .1, '像素；0＝不模糊'],
  ];
  const COLORS = [
    ['tint', 'tintAlpha', '整片色調', 0, .6, '整個畫面蓋上一層顏色'],
    ['glow', 'glowAlpha', '四周', 0, 1, '從畫面中間往四個角漸漸蓋上顏色（選黑色＝四周壓黑，選亮色＝四邊柔光）'],
  ];
  // ---- 預覽：拿中間地圖目前看得到的範圍當底圖，蓋上濾鏡（跟遊戲用同一套畫法）----
  function snapshot(canvas) {
    const map = $('map'), stage = $('stage'); if (!map || !stage || !map.width) return;
    const r = map.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const kx = map.width / r.width, ky = map.height / r.height;
    const x0 = Math.max(0, (sr.left - r.left) * kx), y0 = Math.max(0, (sr.top - r.top) * ky);
    const w = Math.min(map.width - x0, sr.width * kx), hh = Math.min(map.height - y0, sr.height * ky);
    const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b1016'; ctx.fillRect(0, 0, W, H);
    if (w <= 0 || hh <= 0) return;
    const k = Math.max(W / w, H / hh), sw = W / k, sh = H / k;   // 填滿預覽框（多的裁掉，從中間取）
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(map, x0 + (w - sw) / 2, y0 + (hh - sh) / 2, sw, sh, 0, 0, W, H);
  }
  // 用到這個濾鏡的劇情（第幾頁）
  function usedBy(id) {
    const out = [];
    for (const [sid, s] of Object.entries(typeof data !== 'undefined' && data ? data : {}))
      (s.beats || []).forEach((b, i) => { if (b.filter === id) out.push({ sid, title: s.title || sid, page: i + 1 }); });
    return out;
  }
  function render(box) {
    if (!box) return;
    const list = all();
    if (!list[cur]) cur = Object.keys(list)[0];
    const f = list[cur];
    box.innerHTML = '';
    const changed = () => { saveDraft(); applyStoryFilterLook(overlay, f); status('濾鏡已自動儲存到這台瀏覽器（按 💾 存到專案才會寫進遊戲）。'); };
    // 選濾鏡、新增、複製、刪除
    const pickSel = h('select', { onchange: e => { cur = e.target.value; render(box); } }, options().map(([v, t]) => h('option', { value: v, ...(v === cur ? { selected: true } : {}) }, t)));
    const newId = base => { let n = 2; while (list[base + '_' + n]) n++; return base + '_' + n; };
    const used = usedBy(cur);
    box.append(h('p', { class: 'note' }, '劇情每頁的「回想濾鏡」選這裡的名字。調整會馬上用在每一段選了這個濾鏡的劇情；按 💾 存到專案才會寫進遊戲。'),
      h('div', { class: 'row' }, h('b', { style: 'font-size:13px' }, '濾鏡'), pickSel,
        h('button', { type: 'button', class: 'small', onclick: () => { const id = newId('filter'); list[id] = { name: '新的濾鏡', ...STORY_FILTER_DEFAULT }; cur = id; saveDraft(); render(box); } }, '＋新增'),
        h('button', { type: 'button', class: 'small', onclick: () => { const id = newId(cur); list[id] = { ...copy(f), name: (f.name || cur) + '（複製）' }; cur = id; saveDraft(); render(box); } }, '複製'),
        h('button', { type: 'button', class: 'small danger', disabled: cur === 'memory' || used.length > 0, title: cur === 'memory' ? '泛黃回想是預設的濾鏡，不能刪' : used.length ? '還有劇情在用，先把那些頁換掉才能刪' : '刪除這個濾鏡',
          onclick: () => { if (!confirm('刪除濾鏡「' + (f.name || cur) + '」？')) return; delete list[cur]; cur = null; saveDraft(); render(box); } }, '刪除')),
      h('label', { class: 'f' }, '名字（劇情選單裡看到的）', h('input', { value: f.name || '', onchange: e => { f.name = e.target.value.trim() || cur; changed(); if (typeof renderBeats === 'function') renderBeats(); render(box); } })));
    // 預覽框：按住「看原本的畫面」比較
    const canvas = h('canvas', { width: 480, height: 270, style: 'display:block;width:100%;height:auto;image-rendering:pixelated' });
    const overlay = h('div', { style: 'position:absolute;inset:0;pointer-events:none;transition-property:opacity;transition-timing-function:ease' });
    const frame = h('div', { style: 'position:relative;border:1px solid #2f3e4d;border-radius:8px;overflow:hidden;margin:6px 0;background:#0b1016' }, canvas, overlay);
    applyStoryFilterLook(overlay, f);
    const hold = on => { comparing = on; overlay.style.transitionDuration = '0s'; overlay.style.opacity = on ? '0' : '1'; };
    box.append(frame, h('div', { class: 'row' },
      h('button', { type: 'button', class: 'small', onpointerdown: () => hold(true), onpointerup: () => hold(false), onpointerleave: () => comparing && hold(false) }, '按住看原本的畫面'),
      h('button', { type: 'button', class: 'small', onclick: () => snapshot(canvas) }, '↻ 換成地圖現在的畫面'),
      h('button', { type: 'button', class: 'small', onclick: () => { overlay.style.transitionDuration = (Number(f.fade) || 0) + 's'; overlay.style.opacity = '0'; setTimeout(() => { overlay.style.opacity = '1'; }, Math.max(300, (Number(f.fade) || 0) * 1000 + 300)); } }, '試淡出淡入'),
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'small', title: '把這個濾鏡改回 data/story-filters.js 裡存的數值', disabled: !fileData()[cur],
        onclick: () => { if (!confirm('把「' + (f.name || cur) + '」改回專案檔裡的數值？')) return; list[cur] = copy(fileData()[cur]); saveDraft(); render(box); } }, '改回專案檔的數值')));
    requestAnimationFrame(() => snapshot(canvas));
    // 拉桿：拉的時候預覽馬上變，數字框可以直接打
    const slider = (key, label, min, max, step, tip) => {
      const val = () => Number.isFinite(Number(f[key])) ? Number(f[key]) : STORY_FILTER_DEFAULT[key];
      const num = h('input', { type: 'number', min, max, step, value: val(), style: 'width:70px' });
      const range = h('input', { type: 'range', min, max, step, value: val(), style: 'flex:1;min-width:120px' });
      const set = v => { v = Math.max(min, Math.min(max, Number(v) || 0)); f[key] = Math.round(v / step) * step; f[key] = Number(f[key].toFixed(3)); range.value = f[key]; num.value = f[key]; changed(); };
      range.oninput = () => set(range.value); num.onchange = () => set(num.value);
      return h('div', { class: 'row', title: tip, style: 'margin:3px 0' }, h('span', { style: 'width:72px;font-size:12px;color:#b9cad9' }, label), range, num);
    };
    box.append(h('div', { class: 'sub' }, '顏色變化'), ...SLIDERS.map(s => slider(...s)));
    box.append(h('div', { class: 'sub' }, '蓋上的顏色'));
    for (const [ck, ak, label, min, max, tip] of COLORS) {
      const color = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(f[ck] || '') ? f[ck] : STORY_FILTER_DEFAULT[ck], style: 'width:44px;padding:0 2px;height:26px', oninput: e => { f[ck] = e.target.value; changed(); } });
      box.append(h('div', { class: 'row', title: tip, style: 'margin:3px 0' }, h('span', { style: 'width:72px;font-size:12px;color:#b9cad9' }, label), color, h('small', { style: 'color:#8c98a6' }, '濃度')));
      box.append(slider(ak, '　', min, max, .01, tip + '多濃（0＝沒有）'));
    }
    box.append(slider('glowSize', '四周寬度', 0, 100, 1, '從四個角往中間延伸多寬（畫面的百分比；越大越往中間）'));
    // 老電影的痕跡
    const dirSel = h('select', { onchange: e => { f.scratchDir = e.target.value; changed(); } },
      [['h', '橫的'], ['v', '直的（老電影常見）']].map(([v, t]) => h('option', { value: v, ...((f.scratchDir || 'h') === v ? { selected: true } : {}) }, t)));
    box.append(h('div', { class: 'sub' }, '老電影的痕跡'),
      slider('dust', '污漬黑點', 0, 1, .01, '小黑點、像頭髮的細線隨機一閃就不見（0＝沒有，越大越常出現、越多）'),
      slider('scratch', '刮痕', 0, 1, .01, '偶爾出現一條細線，留一下下再消失（0＝沒有，越大越常出現）'),
      h('div', { class: 'row', style: 'margin:3px 0' }, h('span', { style: 'width:72px;font-size:12px;color:#b9cad9' }, '刮痕方向'), dirSel),
      slider('flicker', '閃爍', 0, 1, .01, '整個畫面亮度微微跳動，像老放映機（0＝沒有）'));
    box.append(h('div', { class: 'sub' }, '出現和收掉'), slider('fade', '淡入淡出', 0, 5, .1, '濾鏡出現、收掉時要花幾秒'));
    // 哪些劇情用到
    box.append(h('div', { class: 'sub' }, '用到這個濾鏡的劇情'),
      used.length ? h('div', { class: 'list' }, used.map(u => h('button', { type: 'button', class: 'item', onclick: () => { if (typeof sceneId !== 'undefined') { sceneId = u.sid; beatSel = u.page - 1; showTab('beats'); renderPanels(); drawSoon(); } } }, u.title, h('small', {}, '第 ' + u.page + ' 頁'))))
        : h('p', { class: 'note' }, '還沒有劇情用到。在「📜 對話與演出」選一頁，按「＋ 加演出」→「回想濾鏡」選它。'));
  }
  return { all, options, render, exportText, STORE };
})();
