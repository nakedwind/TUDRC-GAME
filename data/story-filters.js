/* ===== 回憶濾鏡的設定（劇情每頁的「回想濾鏡」選這裡的名字）=====
   由 🎬 劇情編輯器的「🎞️ 濾鏡」分頁調整、按 💾 存到專案寫回這裡；遊戲（js/story-scene.js）和編輯器預覽都讀這一份。
   畫法在 js/story-filter-look.js（遊戲、編輯器共用）。每個欄位的意思：
     name：在編輯器裡顯示的名字
     sepia：泛黃（0＝不泛黃、1＝完全舊照片色）　grayscale：變灰（0～1）
     saturate：顏色濃淡（1＝原本、越小越淡、大於 1 更鮮豔）　brightness：亮度（1＝原本）　contrast：對比（1＝原本）
     hue：色相偏移（度數，-180～180，例如偏藍、偏綠）　blur：模糊（像素，0＝不模糊）
     tint／tintAlpha：整個畫面蓋上一層顏色、多濃（0～1）
     glow／glowAlpha／glowSize：四周漸漸蓋上的顏色（黑色＝四周壓黑）、多濃（0～1）、多寬（畫面的百分比 0～100）
     dust：污漬黑點多常出現（0～1）　scratch：刮痕多常出現（0～1）　scratchDir：刮痕方向（h＝橫、v＝直）
     flicker：畫面閃爍多明顯（0～1）
     fade：淡入淡出要幾秒 */
const STORY_FILTERS = {
  "memory": {
    "name": "回憶（泛黃・四周壓黑）",
    "sepia": 0.07,
    "grayscale": 0,
    "saturate": 0.8,
    "brightness": 1.14,
    "contrast": 0.96,
    "hue": -5,
    "blur": 0,
    "tint": "#1b1818",
    "tintAlpha": 0.02,
    "glow": "#000000",
    "glowAlpha": 0.21,
    "glowSize": 44,
    "fade": 0.5,
    "dust": 0.5,
    "scratch": 0.4,
    "scratchDir": "h",
    "flicker": 0.4
  }
};
