/* 遊戲畫面 UI 的版面調整：由「UI編輯器.html」匯出，整份覆蓋即可。
   items：UI 元素代號（js/ui-layout.js 的 UI_ELEMENTS）→ { x, y：位移（px）, scale：大小（1＝原本）, opacity：透明度（1＝不透明）, hidden：是否隱藏, parts：細節, fx：效果（發光、放大…） }
   free：直接在畫面上點來改的其他東西（CSS 選擇器 → 一樣的欄位，加上 w 寬、h 高、font 字級…；name、scene 只給編輯器看：名字、在哪個畫面）
   texts：改過的文字（CSS 選擇器 → { 原文: { to：新文字 } }；{n}＝數字，跟著遊戲變）。只換顯示，不會動到遊戲資料
   沒寫到的元素＝維持原本的樣子。 */
const UI_LAYOUT = {
  "items": {
    "mission": {
      "scale": 1.1
    }
  },
  "free": {
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-info.ws-ammo-info > div.bag-actions.ws-ammo-buy > button.shop-buy": {
      "name": "按鈕「加入一組 $100」",
      "scene": "combat",
      "y": 45.98,
      "h": 55
    },
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-info.ws-ammo-info > div.bag-actions.ws-ammo-buy > button.shop-buy > span": {
      "name": "文字「加入一組」",
      "scene": "combat",
      "font": 15
    },
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-info.ws-ammo-info > div.bag-actions.ws-ammo-buy > button.shop-buy > b": {
      "name": "文字「$100」",
      "scene": "combat",
      "font": 15
    },
    "#workshop button.ws-btn": {
      "name": "按鈕「已達最高等級」",
      "scene": "combat",
      "h": 60,
      "base": [
        "var(--ws-act-x, 0px)",
        "var(--ws-act-y, 0px)"
      ],
      "y": -5.12,
      "font": 16
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:deco_oil_drum\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「Oil_drum_V2.pn…」",
      "scene": "combat",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 8
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:deco_gasstove2\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「gasstove02.png」",
      "scene": "combat",
      "scale": 0.85,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 6.63,
      "x": 3
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:searchlight\"] > span.ws-tile-icon > img": {
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "name": "圖片「06-searchlight…」",
      "scene": "combat",
      "y": 5
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:deco_oil_tank\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「oil-tank.png」",
      "scene": "combat",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 4
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:landmine\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「08-landmine.pn…」",
      "scene": "combat",
      "scale": 0.9
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:camping_lights\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「07-Camping lig…」",
      "scene": "combat",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 2
    },
    "#workshop button.ws-tile.build[data-ws-pick=\"bld\\:wirecloth\"] > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「01-wirecloth.p…」",
      "scene": "combat",
      "scale": 0.85,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 5
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:navrecorder\"],[data-ws-pick^=\"g\\:navrecorder#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「慣性導航記錄器」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.85,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "x": 1.48,
      "y": 4
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:gloves\"],[data-ws-pick^=\"g\\:gloves#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「戰術手套」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.95,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 3,
      "x": 1
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:pouch\"],[data-ws-pick^=\"g\\:pouch#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「急救腰包」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.95
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:radio\"],[data-ws-pick^=\"g\\:radio#\"]) > span.ws-tile-icon > img": {
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "name": "圖片「無線電」（同一種裝備全部）",
      "scene": "combat",
      "y": 5,
      "x": 2
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:sneakers\"],[data-ws-pick^=\"g\\:sneakers#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「輕量跑鞋」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 6
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:fireboots\"],[data-ws-pick^=\"g\\:fireboots#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「防火鞋」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.85,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 10
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:vest\"],[data-ws-pick^=\"g\\:vest#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「標準防護背心」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 6,
      "x": 0
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:vest_heavy\"],[data-ws-pick^=\"g\\:vest_heavy#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「重型防護背心」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.95,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 8,
      "x": 1
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:vest_light\"],[data-ws-pick^=\"g\\:vest_light#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「輕型防護背心」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.95,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 6
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:helmet\"],[data-ws-pick^=\"g\\:helmet#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「防護頭盔」（同一種裝備全部）",
      "scene": "base",
      "scale": 0.95,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "x": -1,
      "y": 2
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:lamphelmet\"],[data-ws-pick^=\"g\\:lamphelmet#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「照明頭盔」（同一種裝備全部）",
      "scene": "base",
      "scale": 0.92,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 4
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:scope\"],[data-ws-pick^=\"g\\:scope#\"]) > span.ws-tile-icon > img": {
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "name": "圖片「戰術瞄準鏡」（同一種裝備全部）",
      "scene": "base",
      "y": 4
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"m\\:magazine\"],[data-ws-pick^=\"m\\:magazine#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「彈匣」（同一種裝備全部）",
      "scene": "base",
      "scale": 0.95,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 6
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:mask\"],[data-ws-pick^=\"g\\:mask#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「防毒面具」（同一種裝備全部）",
      "scene": "base",
      "scale": 0.9,
      "base": [
        "var(--ws-img-x, 0px)",
        "var(--ws-img-y, 0px)"
      ],
      "y": 2
    },
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-scroll.ws-ammo-scroll > div.supply-shop-list.ws-ammo-list > article.shop-item.ammo.ws-ammo-card[data-ws-ammo=\"paint\"] > div.shop-item-image > img": {
      "name": "圖片「Paintball.png」",
      "scene": "base",
      "scale": 1.1,
      "x": -3.99,
      "y": -3.55
    },
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-scroll.ws-ammo-scroll > div.supply-shop-list.ws-ammo-list > article.shop-item.ammo.ws-ammo-card[data-ws-ammo=\"split\"] > div.shop-item-image > img": {
      "name": "圖片「SplitBullet.pn…」",
      "scene": "base",
      "y": 4,
      "scale": 0.9
    },
    "#workshop > section.workshop-card > div.workshop-main > div.workshop-body > div.ws-scroll.ws-ammo-scroll > div.supply-shop-list.ws-ammo-list > article.shop-item.ammo.ws-ammo-card[data-ws-ammo=\"knock\"] > div.shop-item-image > img": {
      "name": "圖片「KnockbackBulle…」",
      "scene": "base",
      "scale": 0.9,
      "y": 3,
      "x": 4
    },
    "#workshop p.bag-desc": {
      "name": "文字「照亮周圍，要耗電池。（隊…」",
      "scene": "base",
      "font": 12
    },
    "#workshop button.ws-btn.ws-btn-price:is([data-ws=\"mk\\:lamphelmet\"],[data-ws^=\"mk\\:lamphelmet#\"])": {
      "base": [
        "var(--ws-act-x, 0px)",
        "var(--ws-act-y, 0px)"
      ],
      "name": "按鈕「製作一件 $ 30 17」（同一種裝備全部）",
      "scene": "base",
      "y": 11.38,
      "h": 58
    },
    "#workshop button.ws-btn.ws-btn-price:is([data-ws=\"mk\\:detector\"],[data-ws^=\"mk\\:detector#\"])": {
      "base": [
        "var(--ws-act-x, 0px)",
        "var(--ws-act-y, 0px)"
      ],
      "name": "按鈕「製作一件 $ 80 40」（同一種裝備全部）",
      "scene": "base",
      "y": -1.63
    },
    "#workshop button.ws-tile:is([data-ws-pick=\"g\\:detector\"],[data-ws-pick^=\"g\\:detector#\"]) > span.ws-tile-icon > img": {
      "baseScale": [
        "var(--ws-img-scale, 1)"
      ],
      "name": "圖片「異質探測器」（同一種裝備全部）",
      "scene": "combat",
      "scale": 0.85
    },
    "#dialogueNext": {
      "name": "按鈕「/ 下一句」",
      "scene": "dialogue",
      "scale": 0.9,
      "x": 16
    },
    "#dialogueText": {
      "name": "文字「部隊長！我也喜歡芋頭，下…」",
      "scene": "dialogue",
      "y": 7
    },
    "#dialogueName": {
      "name": "文字「雷德」",
      "scene": "dialogue",
      "y": 12
    },
    "#dialogueFavor": {
      "name": "區塊「♥ 熟悉」",
      "scene": "dialogue",
      "y": 14,
      "scale": 0.85
    },
    "#workshop div.ws-info": {
      "name": "區塊「狙擊槍 Lv1 應變中心…」",
      "scene": "base",
      "h": 170
    },
    "#difficultySetting em.difficulty-current": {
      "name": "文字「目前難度」",
      "scene": "base",
      "y": 64.77
    },
    "#difficultySetting > button.difficulty-option.difficulty-baby > small": {
      "name": "文字「給身份認同為寶寶的你。」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-easy > small": {
      "name": "文字「怪物比較少、比較弱。」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-normal > small": {
      "name": "文字「原本設計的難度」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-hard > small": {
      "name": "文字「怪物更多、更硬、更痛，但…」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-hard > strong": {
      "name": "文字「困難」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-normal > strong": {
      "name": "文字「普通」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-normal > img.difficulty-icon": {
      "name": "圖片「normal.png」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-hard > img.difficulty-icon": {
      "name": "圖片「hard.png」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-easy > strong": {
      "name": "文字「簡單」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-easy > img.difficulty-icon": {
      "name": "圖片「easy.png」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-baby > img.difficulty-icon": {
      "name": "圖片「baby.png」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting > button.difficulty-option.difficulty-baby > strong": {
      "name": "文字「寶寶」",
      "scene": "base",
      "y": 19
    },
    "#difficultySetting button.difficulty-option.difficulty-baby": {
      "name": "按鈕「寶寶 給身份認同為寶寶的…」",
      "scene": "base",
      "w": 170,
      "h": 170
    },
    "#supplyShopList > article.shop-item.medical.gift[data-item=\"toolbox\"] > span.shop-effect": {
      "name": "文字「🔧 附近建築 HP +…」",
      "scene": "base",
      "w": 149.8
    },
    "#supplyShopList > article.shop-item.medical.gift[data-item=\"battery\"] > div.shop-item-image > img": {
      "name": "圖片「battery.png」",
      "scene": "base",
      "scale": 0.8,
      "x": 7.8,
      "y": 13.7
    }
  },
  "texts": {
    "#workshop div.ws-info-text > p.bag-desc": {
      "讓大家走的更慢更小心。": {
        "to": "讓大家走得更慢更小心。",
        "scene": "base"
      },
      "（比手電筒省電）。（隊員戴了身邊也會亮，可以走進暗處、看見光圈裡的怪物；照明半徑": {
        "to": "。（隊員戴了身邊也會亮，可以走進暗處、看見光圈裡的怪物；照明半徑",
        "scene": "base"
      },
      "；溫特、隊員戴都要耗電，隊員的": {
        "to": "；隊員的",
        "scene": "base"
      },
      "一起帶，就能在T-Pad 地圖上看到附近怪物。（部隊長專用）": {
        "to": "一起帶，就能在T-Pad 地圖上看到附近怪物。",
        "scene": "base"
      }
    },
    "#settings-keys dl.keys-list > dd": {
      "換子彈（一般子彈、照明彈、燃燒彈、麻醉彈、漆彈）": {
        "to": "切換子彈",
        "scene": "base"
      },
      "衝刺：0.5 秒內走路速度 ×2（腎上腺素中也會再 ×2），冷卻 3 秒": {
        "to": "衝刺：0.5 秒內走路速度 ×2，冷卻 3 秒",
        "scene": "base"
      },
      "點空地開槍（按住連射）": {
        "to": "點空地開槍，按住連射",
        "scene": "base"
      },
      "快捷欄（預設 {n} 急救包、{n} 杏仁水；新拿到的補品會自動放進空格；打開背包把道具拖到下方就能換）": {
        "to": "快捷欄（打開背包把道具拖到下方就能換）",
        "scene": "base"
      }
    },
    "#supplyShopList div.shop-item-image > strong": {
      "純喫茶": {
        "to": "純吃茶",
        "scene": "base"
      },
      "波蜜果菜汁": {
        "to": "波米果菜汁",
        "scene": "base"
      }
    }
  }
};
