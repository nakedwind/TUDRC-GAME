// ============================================================
//  對話框的胸像立繪（images/character/portrait/）
//  ・有胸像的角色：對話框左邊的頭像框換成 130×130 的框（frame.png 底色＋frame_line.png 框線），
//    胸像疊在框上面，下緣對齊框的底邊；框頂邊以上（頭）可以探出去、不被框遮住，
//    頂邊以下（肩膀、身體）裁在框裡面（bustClipPath）。
//  ・胸像 1:1 顯示（畫多大就顯示多大），畫布寬度比框寬時左右平均超出。
//  ・眨眼：每隔 blinkEvery 秒眨一次，照 blink 的順序播，每張停 blinkFrames 幀（1 幀＝frameSec 秒）。
//  ・目前只在應變中心（基地）跟角色聊天時用；新手區、戰鬥區域、劇情地圖、劇情演出照舊用小人頭像。
//  ・PORTRAIT_BUSTS 的 key＝角色 id＋制服（例如 eldrin_A）：在應變中心用 A 制服、出勤用 B 制服；
//    穿扭蛋、衣櫃的衣服時不換，照這個規則用制服的胸像。
// ============================================================
const PORTRAIT_BUST = {
  enabled: false,     // 總開關：false＝先關掉胸像（還在測試），對話一律用原本的小人頭像；要開回來改成 true
  dir: 'images/character/portrait/',
  frame: 130,         // 頭像框幾 px（正方形，frame.png 的大小）
  radius: 7,          // 頭像框的圓角（肩膀照這個圓角裁）
  blinkEvery: 5,      // 幾秒眨一次眼
  blinkFrames: 2,     // 眨眼的每一張停幾幀（角色有寫 blinkFrames 就照角色的）
  frameSec: 1 / 12,   // 1 幀幾秒（2 幀＝約 0.17 秒）
};
const PORTRAIT_BUSTS = {
  // blinkFrames：眨眼每一張各停幾幀（跟 blink 一張對一張）
  eldrin_A: { normal: 'eldrin_A/eldrin_A_normal.png', blink: ['eldrin_A/eldrin_A_closed_1.png', 'eldrin_A/eldrin_A_closed_2.png'], blinkFrames: [1, 1] },
};

const bustImages = {};   // 先載好，切換眨眼時才不會閃一下
for (const [k, b] of Object.entries(PORTRAIT_BUSTS)) {
  const load = f => { const img = new Image(); img.src = PORTRAIT_BUST.dir + f; return img; };
  bustImages[k] = { normal: load(b.normal), blink: (b.blink || []).map(load) };
}
let bustNow = null, bustTimer = null;

// 這個角色現在該用哪一套制服的胸像：應變中心（基地）＝A、出勤＝B（跟 js/game.js 的 outfitSet 一樣的分法）
function bustKeyOf(id) {
  const uniform = typeof MAP_SAFE !== 'undefined' && MAP_SAFE && !(typeof MAP_STORY !== 'undefined' && MAP_STORY) ? 'A' : 'B';
  return id ? id + '_' + uniform : null;
}
// 這次對話能不能用胸像：只在應變中心（基地，不是劇情地圖、不是劇情演出）
function bustAllowedHere() {
  return typeof MAP_SAFE !== 'undefined' && MAP_SAFE && !(typeof MAP_STORY !== 'undefined' && MAP_STORY)
    && !window.STORY_MODE && !document.body.classList.contains('story-scene');
}
// 裁切範圍：框的頂邊以上整片都留著（頭可以探出去）；頂邊以下只留框裡面（肩膀、身體不超出框，底部照框的圓角）
// w、h＝胸像圖的大小；胸像左右置中、下緣對齊框底
function bustClipPath(w, h) {
  const F = PORTRAIT_BUST.frame, R = PORTRAIT_BUST.radius;
  const l = (w - F) / 2, r = l + F, top = h - F;
  return `path('M 0 0 H ${w} V ${top} H ${r} V ${h - R} A ${R} ${R} 0 0 1 ${r - R} ${h} H ${l + R} A ${R} ${R} 0 0 1 ${l} ${h - R} V ${top} H 0 Z')`;
}
function stopPortraitBust() {
  if (bustTimer) clearTimeout(bustTimer);
  bustTimer = null; bustNow = null;
  const pic = document.getElementById('dialoguePortrait'); if (pic) pic.style.clipPath = '';
  const box = document.getElementById('dialogueBox'); if (box) box.classList.remove('has-bust');
}
// 打開對話時呼叫（js/dialogue.js 的 openDialogue）：id＝角色 id；有胸像就換上，沒有就維持小人頭像
function applyPortraitBust(id) {
  stopPortraitBust();
  const key = bustKeyOf(id), imgs = key && bustImages[key];
  if (!PORTRAIT_BUST.enabled || !imgs || !bustAllowedHere()) return false;
  const pic = document.getElementById('dialoguePortrait');
  bustNow = key;
  pic.src = imgs.normal.src;
  const clip = () => { if (bustNow === key) pic.style.clipPath = bustClipPath(imgs.normal.naturalWidth, imgs.normal.naturalHeight); };
  if (imgs.normal.naturalWidth) clip(); else imgs.normal.addEventListener('load', clip, { once: true });
  document.getElementById('dialogueBox').classList.add('has-bust');
  const frames = PORTRAIT_BUSTS[key].blinkFrames || [];
  const step = i => (frames[i] || PORTRAIT_BUST.blinkFrames) * PORTRAIT_BUST.frameSec * 1000;
  const blink = (i) => {
    if (bustNow !== key) return;
    if (i < imgs.blink.length) { pic.src = imgs.blink[i].src; bustTimer = setTimeout(() => blink(i + 1), step(i)); }
    else { pic.src = imgs.normal.src; bustTimer = setTimeout(() => blink(0), PORTRAIT_BUST.blinkEvery * 1000); }
  };
  if (imgs.blink.length) bustTimer = setTimeout(() => blink(0), PORTRAIT_BUST.blinkEvery * 1000);
  return true;
}
