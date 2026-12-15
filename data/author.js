// 作者介紹頁（關於作者.html）的內容（由「✍️ 作者頁編輯器」存出來；也可以直接改這個檔）
// 網址空白（''）的那一項，頁面上會顯示成灰色的「還沒填」，點不下去
const AUTHOR = {
  name: "天然風",
  avatar: "images/遊戲封面/NW.png",   // 頭像圖片（名字旁邊的圓形；檔案不存在就不顯示）
  banner: { img: "images/遊戲封面/game-bg.png", imgX: 11, imgY: 7 },   // 上方背景圖：img＝哪張圖；imgX／imgY＝對準哪裡（0～100，預設 50／36），imgZoom＝放大倍數（預設 1＝剛好蓋滿）
  // 介紹文字：一行一段
  intro: [
    "安安我是天然風，有做遊戲也有在畫圖！",
  ],
  // 社群連結：名稱、網址、LOGO 圖（icon 空白＝只有字；LOGO 原檔在主資料夾的 images/遊戲封面/連結LOGO/）
  links: [
    { id: "ig", name: "Instagram", url: "https://www.instagram.com/naturalwind0_art/", icon: "images/作者頁/社群/instagram.webp" },
    { id: "threads", name: "Threads（脆）", url: "https://www.threads.com/@naturalwind0_art", icon: "images/作者頁/社群/threads.png" },
    { id: "x", name: "X（推特）", url: "https://x.com/naturalwind02", icon: "images/作者頁/社群/x.png" },
    { id: "plurk", name: "噗浪", url: "https://www.plurk.com/b9054568", icon: "images/作者頁/社群/plurk.png" },
    { id: "cxc", name: "CXC", url: "https://cxc.today/zh/@naturalwind", icon: "images/作者頁/社群/cxc.png" },
  ],
  email: "b9054568@gmail.com",   // 信箱（會顯示在頁面上，點了會開寄信程式）
  // 作品卡片的圖：imgX／imgY＝對準哪裡（0～100，50＝正中間），imgZoom＝放大倍數（1＝剛好蓋滿）；沒寫＝預設
  // 遊戲作品：名稱、說明、網址、圖片（月之湖的封面是從「苦艾與甘露遊戲」資料夾的 Game cover.png 複製過來的）
  works: [
    { name: "台北地下災害應變中心", text: "地底塔防冒險，帶著隊員守住營地、清除異質體。", url: "塔防原型.html", img: "images/遊戲封面/game-bg.png", imgX: 65, imgY: 19, imgZoom: 1.49 },
    { name: "苦艾與甘露－月之湖", text: "苦艾與甘露的前傳 RPG 遊戲。", url: "https://nakedwind.github.io/wormwood-and-nectar/", img: "images/作者頁/月之湖封面.png", imgX: 89, imgY: 53, imgZoom: 2.38 },
  ],
  // 漫畫作品：名稱、說明、網址、圖片（封面原圖在主資料夾的 images/遊戲封面/<作品名>/，縮小後放在 images/作者頁/漫畫-*.jpg）
  comics: [
    { name: "苦艾與甘露", text: "詛咒少年 × 溫柔解咒師。", url: "https://cxc.today/zh/@naturalwind/book/32401", img: "images/作者頁/漫畫-苦艾與甘露.jpg", imgX: 43, imgY: 53, imgZoom: 1.55 },
    { name: "台北地下災害應變中心", text: "苦艾與甘露的哨兵嚮導 AU 延伸作品。", url: "https://cxc.today/zh/@naturalwind/book/48179", img: "images/作者頁/漫畫-台北地下災害應變中心.jpg", imgX: 47, imgY: 15, imgZoom: 1.34 },
    { name: "月之湖攻略集", text: "苦艾與甘露前傳 RPG 遊戲《月之湖》的攻略集。", url: "https://cxc.today/zh/@naturalwind/book/55348", img: "images/作者頁/漫畫-月之湖攻略集.jpg", imgZoom: 1.1 },
  ],
};
