/* ===== UI 編輯器裡「目前任務」的文字（左上角那行字、點開的說明卡片）=====
   選「目前任務文字」或「目前任務的說明卡片」時，右邊多一塊「文字」：先選階段，再改大字、小字、說明，中間的遊戲畫面會馬上換成那個階段的字。
   文字存在 data/mission-hud.js（MISSION_HUD），遊戲（js/mission-hud.js）讀同一份；跟版面一起按「💾 存到專案」存檔。
   存檔時 data/mission-hud.js 整份重寫：每個階段上面的中文註解來自下面的 MT_STAGES，要改註解請改這裡。
*/
const MT_DRAFT_KEY = 'tudrc_mission_text_draft_v1';
const MT_ELEMENTS = ['mission', 'missionDetail'];   // 選到這兩個 UI 才出現「文字」
const MT_FIELDS = {
  prefix: { label: '最前面的字' }, close: { label: '說明卡片最下面的小字' },
  main: { label: '大字' }, sub: { label: '後面的小字（空白＝沒有）', optional: true },
  detail: { label: '點開後的說明', long: true }, detailNoCamp: { label: '點開後的說明（地圖上沒有營地時；空白＝用上面那個）', long: true, optional: true },
};
const MT_VARS = { item: '解封入口要的道具（通常是異質鑰匙）', zone: '區域的名稱', who: '負責報告的人（住院時是代為報告的人）', sick: '住院中的通訊員', what: '要報告什麼（下一個任務、獎金、支線…）', ride: '怎麼搭捷運過去' };
// 每個階段：group＋key＝MISSION_HUD 裡的位置、label＝什麼時候會出現、fields＝可以改哪幾格、vars＝文字裡可以用哪些 { } 代號
const MT_STAGES = [
  { group: 'common', key: 'text', label: '每個階段都有的字', fields: ['prefix', 'close'] },
  { group: 'combat', key: 'cores', label: '核心還沒打完（地圖上有營地）', fields: ['main', 'sub', 'detail'], vars: ['zone'] },
  { group: 'combat', key: 'coresNoCamp', label: '核心還沒打完（地圖上沒有營地）', fields: ['main', 'sub', 'detail'], vars: ['zone'] },
  { group: 'combat', key: 'unseal', label: '核心全破，有封住的捷運入口、道具夠解封', fields: ['main', 'sub', 'detail'], vars: ['item', 'zone'] },
  { group: 'combat', key: 'findKey', label: '核心全破，有封住的捷運入口、道具不夠', fields: ['main', 'sub', 'detail'], vars: ['item', 'zone'] },
  { group: 'combat', key: 'cleanup', label: '核心全破，還有殘存的異質體', fields: ['main', 'sub', 'detail', 'detailNoCamp'], vars: ['zone'] },
  { group: 'combat', key: 'fullUnseal', label: '已徹底控制，還有封住的捷運入口', fields: ['sub', 'detail'], vars: ['item', 'zone'], note: '大字跟「有封住的捷運入口」那兩個階段一樣，到那裡改。' },
  { group: 'combat', key: 'full', label: '已徹底控制，可以回去了', fields: ['main', 'sub', 'detail', 'detailNoCamp'], vars: ['zone', 'who'] },
  { group: 'combat', key: 'hold', label: '核心打完了，但攻勢還沒結束（最終關卡、花蓮老鼠王）', fields: ['main', 'sub', 'detail'], vars: ['zone'] },
  { group: 'combat', key: 'campLost', label: '營地被打壞的那幾秒', fields: ['main', 'sub', 'detail'], vars: ['zone'] },
  { group: 'combat', key: 'explore', label: '地圖上本來就沒有異質核心', fields: ['main', 'sub', 'detail'], vars: ['zone'] },
  { group: 'base', key: 'report', label: '有報告要聽', fields: ['main', 'detail'], vars: ['who', 'what'] },
  { group: 'base', key: 'reportStandIn', label: '有報告要聽，但通訊員住院中', fields: ['main', 'detail'], vars: ['sick', 'who', 'what'] },
  { group: 'base', key: 'sortie', label: '可以去作戰桌出擊', fields: ['main', 'detail'], vars: ['zone'] },
  { group: 'base', key: 'metro', label: '下一區要搭捷運才到得了', fields: ['main', 'detail'], vars: ['ride', 'zone'] },
  { group: 'base', key: 'unseal', label: '下一區被封住的捷運入口擋著', fields: ['main', 'detail'], vars: ['zone'] },
  { group: 'base', key: 'waiting', label: '下一個任務還沒有情報', fields: ['main', 'detail'], vars: ['zone'] },
  { group: 'base', key: 'allClear', label: '全部區域都控制了', fields: ['main', 'detail'] },
  { group: 'base', key: 'rest', label: '沒有任務的安全區域', fields: ['main', 'detail'] },
];
const MT_GROUPS = { common: '共用', combat: '戰鬥地圖', base: '應變中心（基地）' };
const mtCopy = v => JSON.parse(JSON.stringify(v));

// 整份 data/mission-hud.js 的內容（data 裡有、上面清單沒有的階段也照樣留著，不會被存檔弄丟）
function missionTextExport(data) {
  const q = v => JSON.stringify(v);
  let out = '/* ===== 畫面左上「目前任務」那行字：每個階段寫什麼、點開後的說明 =====\n' +
    '   由「UI編輯器.html」匯出（選「目前任務文字」就能改），整份覆蓋；也可以直接改這裡的字。\n' +
    '   發光、字的大小、說明卡片幾秒收起存在 data/ui-layout.js。程式在 js/mission-hud.js。\n' +
    '   main＝大字、sub＝後面的小字（不寫＝沒有小字）、detail＝點開後的說明、detailNoCamp＝地圖上沒有營地時的說明（不寫＝用 detail）。\n' +
    '   文字裡可以用的代號（遊戲會自動換掉）：\n' + Object.entries(MT_VARS).map(([k, t]) => '     {' + k + '}  ' + t + '\n').join('') +
    '   2026-12-16 nakedwind 定：不寫剩幾顆核心、剩幾隻異質體。\n*/\nconst MISSION_HUD = {\n';
  for (const g of Object.keys(data)) {
    out += '  // ---- ' + (MT_GROUPS[g] || g) + ' ----\n  ' + g + ': {\n';
    for (const k of Object.keys(data[g])) {
      const st = MT_STAGES.find(s => s.group === g && s.key === k), v = data[g][k];
      out += (st ? '    // ' + st.label + '\n' : '') + '    ' + k + ': {\n' + Object.keys(v).map(f => '      ' + f + ': ' + q(v[f]) + ',\n').join('') + '    },\n';
    }
    out += '  },\n';
  }
  return out + '};\n';
}

// ---- 編輯器右邊的「文字」----
// onChange：文字或選的階段變了（js/ui-editor.js 拿去更新中間的預覽和清單）
function createMissionTextEditor(onChange) {
  const file = mtCopy(MISSION_HUD), draft = DraftSync.load(MT_DRAFT_KEY, file, { label: '目前任務文字' });
  let data = mtCopy(draft && draft.combat && draft.base && draft.common ? draft : file), cur = 'combat.cores';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stage = () => MT_STAGES.find(s => s.group + '.' + s.key === cur);
  const of = (d, s) => (d[s.group] || {})[s.key] || {};
  const same = s => DraftSync.canon(of(data, s)) === DraftSync.canon(of(file, s));
  const changed = () => MT_STAGES.some(s => !same(s));
  const save = () => { try { localStorage.setItem(MT_DRAFT_KEY, JSON.stringify(data)); } catch (_) {} onChange(); };
  const options = () => Object.entries(MT_GROUPS).map(([g, name]) => '<optgroup label="' + name + '">' + MT_STAGES.filter(s => s.group === g).map(s => {
    const id = g + '.' + s.key; return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + (same(s) ? '' : '● ') + s.label + '</option>'; }).join('') + '</optgroup>').join('');
  function html() {
    const s = stage(), v = of(data, s);
    return '<h3>文字</h3><div class="part mt-box"><label class="mt-row">什麼時候<select data-mt-stage>' + options() + '</select></label>' +
      s.fields.map(f => '<label class="mt-row">' + MT_FIELDS[f].label + (MT_FIELDS[f].long
        ? '<textarea rows="6" data-mt="' + f + '">' + esc(v[f]) + '</textarea>' : '<input type="text" data-mt="' + f + '" value="' + esc(v[f]) + '">') + '</label>').join('') +
      (s.note ? '<p class="mt-note">' + s.note + '</p>' : '') +
      (s.vars ? '<p class="mt-note">可以用的代號（遊戲會自動換成實際的字，照抄就好）：<br>' + s.vars.map(k => '<code>{' + k + '}</code> ' + MT_VARS[k]).join('<br>') + '</p>' : '') +
      '<button type="button" data-mt-reset>這個階段改回存檔裡的字</button></div>';
  }
  function bind(box) {   // box＝右邊的調整區（內容會重畫，所以監聽外面這層）
    const redraw = () => { const old = box.querySelector('.mt-wrap'); if (old) old.innerHTML = html(); };
    box.addEventListener('input', e => {
      const f = e.target.dataset.mt; if (!f) return;
      const s = stage(), v = { ...of(data, s) };
      if (e.target.value === '' && MT_FIELDS[f].optional) delete v[f]; else v[f] = e.target.value;
      const ordered = {}; for (const k of [...Object.keys(MT_FIELDS), ...Object.keys(v)]) if (k in v) ordered[k] = v[k];
      (data[s.group] = data[s.group] || {})[s.key] = ordered;
      save(); box.querySelector('[data-mt-stage]').innerHTML = options();
    });
    box.addEventListener('change', e => { if (e.target.matches('[data-mt-stage]')) { cur = e.target.value; redraw(); onChange(); } });
    box.addEventListener('click', e => {
      if (!e.target.matches('[data-mt-reset]')) return;
      const s = stage(); data[s.group][s.key] = mtCopy(of(file, s)); save(); redraw();
    });
  }
  return { html: () => '<div class="mt-wrap">' + html() + '</div>', bind, changed, for: key => MT_ELEMENTS.includes(key),
    message: key => ({ type: 'missionText', data, stage: MT_ELEMENTS.includes(key) ? cur : null }),
    text: () => missionTextExport(data),
    saved: () => { for (const k of Object.keys(file)) delete file[k]; Object.assign(file, mtCopy(data)); } };
}
