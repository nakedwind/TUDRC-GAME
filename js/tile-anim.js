/* ===== 會動的物件圖（例如小屋廚房的火爐） =====
   素材庫（data/tiles.js）裡的素材如果寫了 anim，遊戲裡就會一格一格輪流播，看起來像在動：
     "anim": { "file": "一長條的動畫圖", "frames": 幾格, "fps": 一秒換幾格 }
   動畫圖是「橫排好幾格」的一張長圖，每一格的大小要跟素材本身的 file（靜態圖）一樣。
   素材的 file 放的是第一格：編輯器裡看到的就是這張靜態圖，只有遊戲（含劇情預覽）裡才會動。
   做法：js/maploader.js 畫地圖物件時先問 drawTileAnim，有 anim 就由這裡畫，沒有就照原本的畫法。
   同一張地圖擺好幾個時，用位置錯開節奏，不會整齊劃一地一起閃。只影響畫面，不影響碰撞、圖層前後。 */
const tileAnimImages = {};
// (x, y, w, h)：圖要畫在哪裡、多大（已經照物件的位置算好）；畫了回傳 true
function drawTileAnim(ctx, s, t, x, y, w, h) {
  const a = t && t.anim;
  if (!a || !a.file) return false;
  let img = tileAnimImages[a.file];
  if (!img) { img = tileAnimImages[a.file] = new Image(); img.src = a.file; }
  if (!img.complete || !img.naturalWidth) return false;   // 動畫圖還沒下載好：先畫靜態圖
  const n = Math.max(1, a.frames | 0), fw = img.naturalWidth / n;
  const offset = Math.abs((s.c | 0) * 7 + (s.r | 0) * 13) % n;   // 每一個用位置錯開
  const i = (Math.floor(performance.now() / 1000 * (a.fps || 8)) + offset) % n;
  ctx.drawImage(img, i * fw, 0, fw, img.naturalHeight, x, y, w, h);
  return true;
}
