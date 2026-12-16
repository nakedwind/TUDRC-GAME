/* ===== 🚇 結局編輯器：最後的列車（工作人員名單、感謝視窗、時間） =====
   資料存在 data/ending.js（ENDING_DATA），遊戲的 js/final-ending.js 照這份演結局。
   預覽直接用遊戲同一套畫面程式（js/final-ending.js 的 feCreditsHtml／feCreditsStep／feShowThanks），看到的就是遊戲裡的樣子。
   改動會自動暫存在這台瀏覽器（跟專案檔自動合併，js/draft-sync.js），按「💾 存到專案」或「下載」才會寫進 data/ending.js。 */
const ENDING_KEY = 'tudrc_ending_v1';
const FILE_ENDING = JSON.parse(JSON.stringify(typeof ENDING_DATA !== 'undefined' ? ENDING_DATA : {}));
const $ = id => document.getElementById(id);
const numOr = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

// 名單每一行的種類（跟遊戲 feCreditsHtml 認的欄位一樣）
const ROW_KINDS = [
  ['title', '大標題'],
  ['sub', '小字（大標題下面的灰字）'],
  ['role', '職稱＋名字'],
  ['cast', '登場角色（自動列出全部角色）'],
  ['gap', '空一段'],
];
const kindOf = it => it.gap ? 'gap' : it.title != null ? 'title' : it.sub != null ? 'sub' : it.cast ? 'cast' : 'role';

// 時間、數值欄位：[key, 名稱, 說明, 最小, 最大, 一格多少]
const NUM_FIELDS = [
  ['creditsTime', '名單跑幾秒', '工作人員名單從下面跑到最上面要幾秒', 5, 600, 1],
  ['creditsHold', '跑完再待幾秒', '名單跑完後，停在車廂裡再待幾秒才回應變中心', 0, 30, .5],
  ['fadeIn', '淡入幾秒', '進入車廂時從黑畫面淡入幾秒', 0, 10, .1],
  ['sayTime', '泡泡停幾秒', '隊員一句泡泡停留幾秒', 1, 15, .1],
  ['sitRatio', '一開始坐著的比例', '0～1：一開始大約多少比例的隊員坐著（其他人站著、走來走去）', 0, 1, .05],
  ['sleepChance', '坐著睡著的機率', '0～1：隊員坐下時有多少機率打瞌睡（閉眼、頭上飄 ZZZ；溫特按 Space 可以叫醒）', 0, 1, .05],
  ['walkSpeed', '溫特走路速度', '車廂圖的像素／秒', 10, 400, 5],
  ['runSpeed', '按住 Shift 跑步速度', '車廂圖的像素／秒', 10, 600, 5],
  ['musicVolume', '結局音樂音量倍率', '再乘上設定裡的音樂音量（音樂檔在音效編輯器的 endingMusic）', 0, 2, .05],
  ['bubbleText', '隊員泡泡字大小（px）', '車廂裡隊員頭上泡泡的字多大；泡泡框會跟著一起變大（遊戲平常的泡泡是 14）', 10, 30, 1],
];
const THANKS_NUM = [
  ['achvDelay', '成就幾秒後跳出', '艾德林說完話後幾秒跳出「全部地圖控制成功」成就', 0, 30, .1],
  ['delay', '感謝視窗幾秒後跳出', '成就跳出後幾秒跳出這個視窗', 0, 30, .1],
];

// 整理成存檔的樣子
function cleanEnding(d) {
  const src = d && typeof d === 'object' ? d : {}, f = FILE_ENDING;
  const out = {};
  const DEF = { sleepChance: .3, bubbleText: 16 };   // 檔案裡還沒有這格時的預設（跟遊戲 js/final-ending.js 的預設一樣）
  for (const [k, , , lo, hi] of NUM_FIELDS) out[k] = Math.min(hi, Math.max(lo, numOr(src[k], numOr(f[k], DEF[k] ?? lo))));
  const gap = Array.isArray(src.chatGap) ? src.chatGap : (f.chatGap || [3.5, 7]);
  const g0 = Math.max(.5, numOr(gap[0], 3.5)), g1 = Math.max(g0, numOr(gap[1], 7));
  out.chatGap = [g0, g1];
  // 列車晃動（遊戲 js/final-ending.js 的 FE_SHAKE_DEFAULT 是沒寫時的預設，兩邊要一樣）
  const sh = src.shake || f.shake || {}, sd = { sway: 1.2, bump: 3.5, bumpEvery: [2.5, 6] };
  const be = Array.isArray(sh.bumpEvery) ? sh.bumpEvery : sd.bumpEvery, b0 = Math.max(.3, numOr(be[0], 2.5));
  out.shake = { sway: Math.min(10, Math.max(0, numOr(sh.sway, sd.sway))), bump: Math.min(20, Math.max(0, numOr(sh.bump, sd.bump))), bumpEvery: [b0, Math.max(b0, numOr(be[1], 6))] };
  out.credits = (Array.isArray(src.credits) ? src.credits : (f.credits || [])).map(it => {
    const k = kindOf(it || {});
    if (k === 'gap') return { gap: true };
    if (k === 'title') return { title: String(it.title ?? '') };
    if (k === 'sub') return { sub: String(it.sub ?? '') };
    if (k === 'cast') return { role: String(it.role ?? '登場角色'), cast: true };
    return { role: String(it.role ?? ''), names: (Array.isArray(it.names) ? it.names : []).map(String).filter(n => n.trim()) };
  });
  const t = src.thanks || {}, ft = f.thanks || {};
  out.thanks = { from: String(t.from ?? ft.from ?? '天然風'), title: String(t.title ?? ft.title ?? '謝謝您的遊玩！'), text: String(t.text ?? ft.text ?? ''), button: String(t.button ?? ft.button ?? '關閉') };
  for (const [k, , , lo, hi] of THANKS_NUM) out.thanks[k] = Math.min(hi, Math.max(lo, numOr(t[k], numOr(ft[k], lo))));
  return out;
}
let data = cleanEnding((typeof DraftSync !== 'undefined' && DraftSync.load(ENDING_KEY, FILE_ENDING, { label: '結局' })) || FILE_ENDING);

function setStatus(text, error = false) { const el = $('status'); el.textContent = text; el.style.color = error ? '#ffb4b4' : '#84ddbd'; }
// 注意：不要把 data 換成整理過的新物件（畫面上的輸入框還連著原本那幾個物件），只拿整理過的去存、去預覽
function save() {
  const clean = cleanEnding(data);
  try { localStorage.setItem(ENDING_KEY, JSON.stringify(clean)); setStatus('已自動暫存在這台瀏覽器；記得按「💾 存到專案」，遊戲才會變。'); }
  catch (_) { setStatus('暫存失敗：瀏覽器暫存空間不足。', true); }
  applyPreview(clean);
}
// 預覽用：把正在編的內容放進 ENDING_DATA（遊戲程式讀這個），再重畫名單
function applyPreview(clean = cleanEnding(data)) {
  if (typeof ENDING_DATA === 'undefined') return;
  for (const k of Object.keys(ENDING_DATA)) delete ENDING_DATA[k];
  Object.assign(ENDING_DATA, clean);
  if (FE.roll) { FE.roll.innerHTML = feCreditsHtml(); feCreditsStep(); }
  if (document.getElementById('feThanks')) { feCloseThanks(); feShowThanks(); }   // 感謝視窗開著：換成新的字
}

// ---- 數值欄位 ----
function numRow(label, tip, get, set, lo, hi, step) {
  const tr = document.createElement('tr');
  tr.innerHTML = '<td><b></b><small></small></td><td><input type="number"></td>';
  tr.querySelector('b').textContent = label; tr.querySelector('small').textContent = tip;
  const inp = tr.querySelector('input'); inp.min = lo; inp.max = hi; inp.step = step; inp.value = get();
  inp.onchange = () => { set(Math.min(hi, Math.max(lo, numOr(inp.value, get())))); save(); inp.value = get(); };
  return tr;
}
function renderTiming() {
  const body = $('timeRows'); body.innerHTML = '';
  for (const [k, label, tip, lo, hi, step] of NUM_FIELDS) body.append(numRow(label, tip, () => data[k], v => { data[k] = v; }, lo, hi, step));
  body.append(numRow('隊員最快幾秒冒一次泡泡', '隨機間隔的下限（秒）', () => data.chatGap[0], v => { data.chatGap[0] = v; if (data.chatGap[1] < v) data.chatGap[1] = v; }, .5, 60, .5));
  data.shake = data.shake || cleanEnding(data).shake;
  body.append(numRow('列車晃動幅度', '一直輕輕左右上下晃的大小（車廂圖的像素；0＝不晃）', () => data.shake.sway, v => { data.shake.sway = v; }, 0, 10, .1));
  body.append(numRow('鐵軌接縫震動大小', '偶爾「喀噔」上下震一下的大小（車廂圖的像素；0＝不震）', () => data.shake.bump, v => { data.shake.bump = v; }, 0, 20, .1));
  body.append(numRow('接縫震動最快幾秒一次', '隨機間隔的下限（秒）', () => data.shake.bumpEvery[0], v => { data.shake.bumpEvery[0] = v; if (data.shake.bumpEvery[1] < v) data.shake.bumpEvery[1] = v; }, .3, 60, .1));
  body.append(numRow('接縫震動最慢幾秒一次', '隨機間隔的上限（秒）', () => data.shake.bumpEvery[1], v => { data.shake.bumpEvery[1] = Math.max(v, data.shake.bumpEvery[0]); }, .3, 60, .1));
  body.append(numRow('隊員最慢幾秒冒一次泡泡', '隨機間隔的上限（秒）', () => data.chatGap[1], v => { data.chatGap[1] = Math.max(v, data.chatGap[0]); }, .5, 60, .5));
}

// ---- 工作人員名單 ----
function renderCredits() {
  const box = $('creditRows'); box.innerHTML = '';
  data.credits.forEach((it, i) => {
    const k = kindOf(it), row = document.createElement('div'); row.className = 'crow kind-' + k;
    const sel = document.createElement('select');
    for (const [v, t] of ROW_KINDS) sel.add(new Option(t, v, false, v === k));
    sel.onchange = () => {   // 換種類：盡量保留打過的字
      const text = it.title ?? it.sub ?? it.role ?? '';
      data.credits[i] = sel.value === 'gap' ? { gap: true } : sel.value === 'title' ? { title: text } : sel.value === 'sub' ? { sub: text }
        : sel.value === 'cast' ? { role: text || '登場角色', cast: true } : { role: text, names: it.names || [] };
      save(); renderCredits();
    };
    const main = document.createElement('div'); main.className = 'cmain';
    if (k === 'title' || k === 'sub') {
      const inp = document.createElement('input'); inp.value = it[k]; inp.placeholder = k === 'title' ? '大標題' : '小字';
      inp.oninput = () => { it[k] = inp.value; save(); };
      main.append(inp);
    } else if (k === 'role' || k === 'cast') {
      const inp = document.createElement('input'); inp.value = it.role; inp.placeholder = '職稱（例如：程式）';
      inp.oninput = () => { it.role = inp.value; save(); };
      main.append(inp);
      if (k === 'role') {
        const ta = document.createElement('textarea'); ta.rows = Math.max(2, it.names.length); ta.value = it.names.join('\n'); ta.placeholder = '名字，一行一個';
        ta.oninput = () => { it.names = ta.value.split('\n'); save(); };
        ta.onchange = () => { ta.rows = Math.max(2, data.credits[i].names.length); };
        main.append(ta);
      } else {
        const note = document.createElement('small'); note.textContent = '名字自動從角色資料（data/characters.js）列出，溫特排第一。'; main.append(note);
      }
    } else {
      const note = document.createElement('small'); note.textContent = '（空白一段）'; main.append(note);
    }
    const tools = document.createElement('div'); tools.className = 'ctools';
    const btn = (t, title, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = title; b.disabled = !!dis; b.onclick = fn; tools.append(b); };
    btn('↑', '往上移', () => { [data.credits[i - 1], data.credits[i]] = [data.credits[i], data.credits[i - 1]]; save(); renderCredits(); }, i === 0);
    btn('↓', '往下移', () => { [data.credits[i + 1], data.credits[i]] = [data.credits[i], data.credits[i + 1]]; save(); renderCredits(); }, i === data.credits.length - 1);
    btn('＋', '在下面插入一行「職稱＋名字」', () => { data.credits.splice(i + 1, 0, { role: '', names: [] }); save(); renderCredits(); });
    btn('✕', '刪掉這一行', () => { data.credits.splice(i, 1); save(); renderCredits(); });
    row.append(sel, main, tools);
    box.append(row);
  });
}

// ---- 感謝視窗 ----
function renderThanks() {
  const body = $('thanksRows'); body.innerHTML = '';
  const textRow = (label, tip, key, multi) => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><b></b><small></small></td><td></td>';
    tr.querySelector('b').textContent = label; tr.querySelector('small').textContent = tip;
    const inp = document.createElement(multi ? 'textarea' : 'input'); inp.className = 'wide'; if (multi) inp.rows = 4;
    inp.value = data.thanks[key]; inp.oninput = () => { data.thanks[key] = inp.value; save(); };
    tr.lastChild.append(inp); body.append(tr);
  };
  textRow('說話的人', '視窗最上面的小字', 'from');
  textRow('標題', '大字', 'title');
  textRow('內文', '按 Enter 換行', 'text', true);
  textRow('按鈕文字', '按了就關掉視窗、繼續逛應變中心', 'button');
  for (const [k, label, tip, lo, hi, step] of THANKS_NUM) body.append(numRow(label, tip, () => data.thanks[k], v => { data.thanks[k] = v; }, lo, hi, step));
}

// ---- 預覽（遊戲同一套畫面程式） ----
let playT = null, playLast = 0;
function setupPreview() {
  feStyle();
  const box = $('feOverlay');
  box.innerHTML = '<div class="fe-stage"><img class="pv-car" alt=""></div><div class="fe-credits"><div class="fe-roll"></div></div>';
  const car = box.querySelector('.pv-car'); car.src = FE_CAR.img;
  Object.assign(car.style, { aspectRatio: FE_CAR.w + ' / ' + FE_CAR.h, objectFit: 'cover', objectPosition: 'left' });   // 跟遊戲一樣只取車廂圖左邊 FE_CAR.w 那一段（js/final-ending.js）
  FE.roll = box.querySelector('.fe-roll'); FE.panel = box.querySelector('.fe-credits'); FE.t = 0; FE.bumps = []; FE.bumpWait = null;
  applyPreview();
  const scrub = $('pvScrub');
  scrub.oninput = () => { stopPlay(); FE.t = Number(scrub.value) / 1000 * ((data.fadeIn || 0) * .5 + data.creditsTime); feCreditsStep(); pvTime(); };
  $('pvPlay').onclick = () => { if (playT) { stopPlay(); return; } if (FE.t >= (data.fadeIn || 0) * .5 + data.creditsTime) FE.t = 0; playLast = performance.now(); playT = requestAnimationFrame(playStep); $('pvPlay').textContent = '⏸ 暫停'; };
  $('pvFast').onclick = () => { $('pvFast').classList.toggle('on'); };
  $('pvThanks').onclick = () => { if (document.getElementById('feThanks')) feCloseThanks(); else feShowThanks(); };
  // 名單一開始停在「已經跑了一點」的位置，打開就看得到字
  FE.t = (data.fadeIn || 0) * .5 + data.creditsTime * .08; feCreditsStep(); pvTime();
}
function playStep(now) {
  const dt = Math.min(.1, (now - playLast) / 1000); playLast = now;
  FE.t += dt * ($('pvFast').classList.contains('on') ? 8 : 1);
  pvShake(dt);
  const end = (data.fadeIn || 0) * .5 + data.creditsTime;
  if (FE.t >= end) { FE.t = end; feCreditsStep(); pvTime(); stopPlay(); return; }
  feCreditsStep(); pvTime();
  playT = requestAnimationFrame(playStep);
}
// 預覽背景的車廂跟著晃（用遊戲同一套 feShakeStep／feShakeOffset；車廂圖高度是 78% 畫面＝200 像素）
function pvShake(dt) {
  const img = document.querySelector('#feOverlay .pv-car'); if (!img || typeof feShakeStep !== 'function') return;
  feShakeStep(dt);
  const o = feShakeOffset(), k = img.clientHeight / 200;
  img.style.transform = 'translate(' + (o.x * k).toFixed(2) + 'px,' + (o.y * k).toFixed(2) + 'px)';
}
function stopPlay() { if (playT) cancelAnimationFrame(playT); playT = null; $('pvPlay').textContent = '▶ 播放名單'; }
function pvTime() {
  const end = (data.fadeIn || 0) * .5 + data.creditsTime;
  $('pvScrub').value = Math.round(Math.min(1, FE.t / end) * 1000);
  $('pvClock').textContent = Math.max(0, FE.t).toFixed(1) + ' / ' + end.toFixed(1) + ' 秒';
}

function render() { renderTiming(); renderCredits(); renderThanks(); applyPreview(); }

// ---- 匯出成 data/ending.js ----
function exportSource() {
  const d = cleanEnding(data), J = v => JSON.stringify(v);
  const credit = it => it.gap ? '{ gap: true }' : it.title != null ? '{ title: ' + J(it.title) + ' }' : it.sub != null ? '{ sub: ' + J(it.sub) + ' }'
    : it.cast ? '{ role: ' + J(it.role) + ', cast: true }' : '{ role: ' + J(it.role) + ', names: [' + it.names.map(J).join(', ') + '] }';
  const lines = [
    '/* 結局（打倒最終 BOSS、搭上紫黑色列車之後）的設定：工作人員名單、感謝視窗、時間。',
    '   用「🚇 結局編輯器」改（結局編輯器.html），按「💾 存到專案」就會寫進這個檔案；遊戲由 js/final-ending.js 讀這份。',
    '   ・隊員在車廂裡說的話：對話編輯器 → 每位隊員的「結局（最後的列車）」',
    '   ・回到應變中心艾德林說的話：對話編輯器 → 艾德林的「報告任務（通訊員）→ 結局：回到應變中心」',
    '   ・結局音樂：音效編輯器 →「音樂」分類的 endingMusic',
    '   ・「全部地圖控制成功」成就的名稱、說明：成就編輯器（control_all） */',
    'const ENDING_DATA = {',
    '  creditsTime: ' + d.creditsTime + ',         // 工作人員名單從下面跑到最上面要幾秒（跑完 creditsHold 秒後回應變中心）',
    '  creditsHold: ' + d.creditsHold + ',          // 名單跑完後，停在車廂裡再待幾秒',
    '  fadeIn: ' + d.fadeIn + ',             // 進入車廂時從黑畫面淡入幾秒',
    '  chatGap: [' + d.chatGap.join(', ') + '],       // 隊員多久有人冒一次泡泡（秒，隨機）',
    '  sayTime: ' + d.sayTime + ',            // 一句泡泡停留幾秒',
    '  sitRatio: ' + d.sitRatio + ',          // 一開始大約有多少比例的隊員坐著（其他人站著、走來走去）',
    '  sleepChance: ' + d.sleepChance + ',       // 隊員坐下時打瞌睡的機率（閉眼、頭上飄 ZZZ；溫特按 Space 叫醒）',
    '  walkSpeed: ' + d.walkSpeed + ',           // 溫特走路速度（車廂圖的像素／秒）',
    '  runSpeed: ' + d.runSpeed + ',           // 按住 Shift 跑步的速度',
    '  musicVolume: ' + d.musicVolume + ',        // 結局音樂的音量倍率（再乘上設定裡的音樂音量）',
    '  bubbleText: ' + d.bubbleText + ',          // 車廂裡隊員泡泡的字大小（px，泡泡框跟著一起變大；遊戲平常的泡泡是 14）',
    '  shake: { sway: ' + d.shake.sway + ', bump: ' + d.shake.bump + ', bumpEvery: [' + d.shake.bumpEvery.join(', ') + '] },   // 列車晃動：sway＝一直輕輕晃的大小、bump＝鐵軌接縫喀噔震一下的大小（車廂圖的像素）、bumpEvery＝幾秒震一次（隨機）',
    '  // 工作人員名單（由上往下）：title＝大標題；sub＝小字；role＝職稱、names＝名字（可以好幾個）；gap＝空一段；cast: true＝自動列出所有登場角色',
    '  credits: [',
    ...d.credits.map(it => '    ' + credit(it) + ','),
    '  ],',
    '  // 回到應變中心、艾德林說完話、成就跳出之後的感謝視窗',
    '  thanks: {',
    '    from: ' + J(d.thanks.from) + ',                       // 說話的人',
    '    title: ' + J(d.thanks.title) + ',',
    '    text: ' + J(d.thanks.text) + ',',
    '    button: ' + J(d.thanks.button) + ',',
    '    achvDelay: ' + d.thanks.achvDelay + ',                       // 艾德林說完話後幾秒跳出成就',
    '    delay: ' + d.thanks.delay + ',                           // 成就跳出後幾秒跳出這個視窗',
    '  },',
    '};', ''];
  return lines.join('\r\n');
}
$('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([exportSource()], { type: 'text/javascript' })), a = document.createElement('a');
  a.href = url; a.download = 'ending.js'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('已下載 ending.js；放進 data 資料夾覆蓋就會生效。');
};
$('reload').onclick = () => {
  if (!confirm('丟棄瀏覽器裡還沒存到專案的結局設定，重新載入 data/ending.js？')) return;
  localStorage.removeItem(ENDING_KEY); data = cleanEnding(FILE_ENDING); render(); setStatus('已從 data/ending.js 重新載入。');
};
$('addRole').onclick = () => { data.credits.push({ role: '', names: [] }); save(); renderCredits(); };
$('addTitle').onclick = () => { data.credits.push({ title: '' }); save(); renderCredits(); };
$('addGap').onclick = () => { data.credits.push({ gap: true }); save(); renderCredits(); };
render();
setupPreview();
