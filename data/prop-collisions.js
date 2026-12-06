/* 地圖物件自帶的行走碰撞（販賣機、營地的箱子、扭蛋機、夾娃娃機）：由物件編輯器匯出。
   tile＝地圖上放的素材 id；h.solid＝從圖片左上角算，哪幾格擋路（[第幾欄, 第幾列]）。左右、上下翻轉的物件會跟著翻。 */
const PROP_COLLISIONS = [
  {
    "id": "prop-vending-red",
    "name": "紅色販賣機",
    "tile": "tile_new_decor_vending_red",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/scene-props/vending-machine-red.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-vending-green",
    "name": "綠色販賣機",
    "tile": "tile_new_decor_vending_green",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/scene-props/vending-machine-green.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-vending-purple",
    "name": "後室販賣機（紫）",
    "tile": "tile_mvnn2p1x",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/scene-props/vending-machine-purple.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-supply-box",
    "name": "物資箱",
    "tile": "tile_field_supply_box",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/field-camp/field-base-01.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-ammo-refill",
    "name": "補彈藥箱（營地）",
    "tile": "tile_field_ammo_crate_open",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/field-camp/ammo-crate-open.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-ammo-crate",
    "name": "彈藥箱（可打開）",
    "tile": "tile_field_ammo_crate",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/field-camp/ammo-crate.png",
      "w": 1,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-ammo-crate-empty",
    "name": "彈藥箱（空）",
    "tile": "tile_field_ammo_crate_empty",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/field-camp/ammo-crate_empty.png",
      "w": 1,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-armor-chest",
    "name": "裝備箱",
    "tile": "tile_mvma4ws7",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/field-camp/ammo-crate02.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ],
        [
          1,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-capsule-toy-machines",
    "name": "扭蛋機（六台）",
    "tile": "tile_street_capsule_toy_machines",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/street/street-capsule-toy-machines.png",
      "w": 3,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-claw-machine",
    "name": "夾娃娃機",
    "tile": "tile_street_claw_machine",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/street/street-claw-machine.png",
      "w": 2,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-side",
    "name": "手扶梯（側面）",
    "tile": "tile_mrt_escalator_side",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-side.png",
      "w": 6,
      "h": 6,
      "solid": [
        [
          5,
          3
        ],
        [
          4,
          4
        ],
        [
          5,
          4
        ],
        [
          3,
          5
        ],
        [
          4,
          5
        ],
        [
          5,
          5
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-front",
    "name": "手扶梯（正面）",
    "tile": "tile_mrt_escalator_front",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-front.png",
      "w": 5,
      "h": 4,
      "solid": [
        [
          0,
          0
        ],
        [
          2,
          0
        ],
        [
          4,
          0
        ],
        [
          0,
          1
        ],
        [
          2,
          1
        ],
        [
          4,
          1
        ],
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          4,
          2
        ],
        [
          0,
          3
        ],
        [
          2,
          3
        ],
        [
          4,
          3
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-front-high",
    "name": "手扶梯（正面・高）",
    "tile": "tile_mrt_escalator_front_high",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-front-high.png",
      "w": 5,
      "h": 8,
      "solid": [
        [
          0,
          0
        ],
        [
          2,
          0
        ],
        [
          4,
          0
        ],
        [
          0,
          1
        ],
        [
          2,
          1
        ],
        [
          4,
          1
        ],
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          4,
          2
        ],
        [
          0,
          3
        ],
        [
          2,
          3
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          2,
          4
        ],
        [
          4,
          4
        ],
        [
          0,
          5
        ],
        [
          2,
          5
        ],
        [
          4,
          5
        ],
        [
          0,
          6
        ],
        [
          2,
          6
        ],
        [
          4,
          6
        ],
        [
          0,
          7
        ],
        [
          2,
          7
        ],
        [
          4,
          7
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-front-high02",
    "name": "手扶梯（正面・加高）",
    "tile": "tile_mrt_escalator_front_high02",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-front-high02.png",
      "w": 5,
      "h": 11,
      "solid": [
        [
          0,
          0
        ],
        [
          2,
          0
        ],
        [
          4,
          0
        ],
        [
          0,
          1
        ],
        [
          2,
          1
        ],
        [
          4,
          1
        ],
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          4,
          2
        ],
        [
          0,
          3
        ],
        [
          2,
          3
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          2,
          4
        ],
        [
          4,
          4
        ],
        [
          0,
          5
        ],
        [
          2,
          5
        ],
        [
          4,
          5
        ],
        [
          0,
          6
        ],
        [
          2,
          6
        ],
        [
          4,
          6
        ],
        [
          0,
          7
        ],
        [
          2,
          7
        ],
        [
          4,
          7
        ],
        [
          0,
          8
        ],
        [
          2,
          8
        ],
        [
          4,
          8
        ],
        [
          0,
          9
        ],
        [
          2,
          9
        ],
        [
          4,
          9
        ],
        [
          0,
          10
        ],
        [
          2,
          10
        ],
        [
          4,
          10
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-front-high03",
    "name": "手扶梯（正面・高・灰牆）",
    "tile": "tile_mrt_escalator_front_high03",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-front-high03.png",
      "w": 5,
      "h": 8,
      "solid": [
        [
          0,
          0
        ],
        [
          2,
          0
        ],
        [
          4,
          0
        ],
        [
          0,
          1
        ],
        [
          2,
          1
        ],
        [
          4,
          1
        ],
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          4,
          2
        ],
        [
          0,
          3
        ],
        [
          2,
          3
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          2,
          4
        ],
        [
          4,
          4
        ],
        [
          0,
          5
        ],
        [
          2,
          5
        ],
        [
          4,
          5
        ],
        [
          0,
          6
        ],
        [
          2,
          6
        ],
        [
          4,
          6
        ],
        [
          0,
          7
        ],
        [
          2,
          7
        ],
        [
          4,
          7
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-escalator-front-high04",
    "name": "手扶梯（正面・加高・灰牆）",
    "tile": "tile_mrt_escalator_front_high04",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-escalator-front-high04.png",
      "w": 5,
      "h": 11,
      "solid": [
        [
          0,
          0
        ],
        [
          2,
          0
        ],
        [
          4,
          0
        ],
        [
          0,
          1
        ],
        [
          2,
          1
        ],
        [
          4,
          1
        ],
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          4,
          2
        ],
        [
          0,
          3
        ],
        [
          2,
          3
        ],
        [
          4,
          3
        ],
        [
          0,
          4
        ],
        [
          2,
          4
        ],
        [
          4,
          4
        ],
        [
          0,
          5
        ],
        [
          2,
          5
        ],
        [
          4,
          5
        ],
        [
          0,
          6
        ],
        [
          2,
          6
        ],
        [
          4,
          6
        ],
        [
          0,
          7
        ],
        [
          2,
          7
        ],
        [
          4,
          7
        ],
        [
          0,
          8
        ],
        [
          2,
          8
        ],
        [
          4,
          8
        ],
        [
          0,
          9
        ],
        [
          2,
          9
        ],
        [
          4,
          9
        ],
        [
          0,
          10
        ],
        [
          2,
          10
        ],
        [
          4,
          10
        ]
      ]
    }
  },
  {
    "id": "prop-drink-shop-narrow",
    "name": "飲料店（窄型櫃台）",
    "tile": "tile_street_drink_shop_narrow",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/street/drink-shop-narrow.png",
      "w": 1,
      "h": 3,
      "solid": [
        [
          0,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-drink-shop-small",
    "name": "飲料店（小型店面）",
    "tile": "tile_street_drink_shop_small",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/street/drink-shop-small.png",
      "w": 2,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-drink-shop-wide",
    "name": "飲料店（寬型店面）",
    "tile": "tile_street_drink_shop_wide",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/street/drink-shop-wide.png",
      "w": 3,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-planter",
    "name": "植栽（捷運）",
    "tile": "tile_mrt_planter",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-planter.png",
      "w": 3,
      "h": 2,
      "solid": [
        [
          0,
          1
        ],
        [
          1,
          1
        ],
        [
          2,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-mrt-recycling-bins",
    "name": "垃圾桶（分類）",
    "tile": "tile_mrt_recycling_bins",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/捷運車站/mrt-recycling-bins.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-checkout",
    "name": "超商：結帳櫃台",
    "tile": "tile_cvs_checkout_counter",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-checkout-counter.png",
      "w": 5,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ],
        [
          3,
          2
        ],
        [
          4,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-checkout-backroom",
    "name": "後室商店：結帳櫃台",
    "tile": "tile_cvs_checkout_counter_backroom",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-checkout-counter.png",
      "w": 5,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ],
        [
          3,
          2
        ],
        [
          4,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-counter-ext",
    "name": "超商：櫃台（延伸段）",
    "tile": "tile_cvs_counter_extension",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-counter-extension.png",
      "w": 2,
      "h": 2,
      "solid": [
        [
          0,
          1
        ],
        [
          1,
          1
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-back-counter",
    "name": "超商：背後櫃",
    "tile": "tile_cvs_back_counter",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-back-counter.png",
      "w": 6,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ],
        [
          3,
          2
        ],
        [
          4,
          2
        ],
        [
          5,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-snack-shelf",
    "name": "超商：零食櫃",
    "tile": "tile_cvs_snack_shelf",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-snack-shelf.png",
      "w": 3,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-drink-cooler",
    "name": "超商：飲料櫃",
    "tile": "tile_cvs_drink_cooler",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-drink-cooler.png",
      "w": 3,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-ice-cream",
    "name": "超商：冰品櫃",
    "tile": "tile_cvs_ice_cream_freezer",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-ice-cream-freezer.png",
      "w": 3,
      "h": 3,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-famiport",
    "name": "超商：多媒體事務機（綠）",
    "tile": "tile_cvs_famiport",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-famiport.png",
      "w": 1,
      "h": 3,
      "solid": [
        [
          0,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-cvs-ibon",
    "name": "超商：多媒體事務機（灰）",
    "tile": "tile_cvs_ibon_kiosk",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/convenience-store/cvs-ibon-kiosk.png",
      "w": 1,
      "h": 3,
      "solid": [
        [
          0,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-forest-root-closed",
    "name": "森林樹根（平時擋路・炸了會開）",
    "tile": "tile_forest_group_20",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/森林/forest_group_20.png",
      "w": 7,
      "h": 5,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ],
        [
          3,
          2
        ],
        [
          4,
          2
        ],
        [
          5,
          2
        ],
        [
          6,
          2
        ],
        [
          0,
          3
        ],
        [
          1,
          3
        ],
        [
          2,
          3
        ],
        [
          3,
          3
        ],
        [
          4,
          3
        ],
        [
          5,
          3
        ],
        [
          6,
          3
        ]
      ]
    }
  },
  {
    "id": "prop-forest-root-open",
    "name": "森林樹根（炸開後的拱門）",
    "tile": "tile_forest_group_2002",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/森林/forest_group_2002.png",
      "w": 7,
      "h": 5,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          5,
          2
        ],
        [
          6,
          2
        ],
        [
          0,
          3
        ],
        [
          1,
          3
        ],
        [
          5,
          3
        ],
        [
          6,
          3
        ]
      ]
    }
  },
  {
    "id": "prop-forestblue-root-closed",
    "name": "藍森林樹根（平時擋路・炸了會開）",
    "tile": "tile_forestblue_group_20",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/森林藍/forest_group_20_blue.png",
      "w": 7,
      "h": 4,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          2
        ],
        [
          3,
          2
        ],
        [
          4,
          2
        ],
        [
          5,
          2
        ],
        [
          6,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-forestblue-root-open",
    "name": "藍森林樹根（炸開後的拱門）",
    "tile": "tile_forestblue_group_2002",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/森林藍/forest_group_2002_blue.png",
      "w": 7,
      "h": 4,
      "solid": [
        [
          0,
          2
        ],
        [
          1,
          2
        ],
        [
          5,
          2
        ],
        [
          6,
          2
        ]
      ]
    }
  },
  {
    "id": "prop-pillar-core",
    "name": "異質核心柱（台北車站大廳）",
    "tile": "tile_mx5vbbzy",
    "cost": 0,
    "hp": 0,
    "h": {
      "file": "images/01-station-hall/pillar_core01.png",
      "w": 4,
      "h": 11,
      "solid": [
        [
          0,
          8
        ],
        [
          1,
          8
        ],
        [
          2,
          8
        ],
        [
          3,
          8
        ],
        [
          0,
          9
        ],
        [
          1,
          9
        ],
        [
          2,
          9
        ],
        [
          3,
          9
        ],
        [
          0,
          10
        ],
        [
          1,
          10
        ],
        [
          2,
          10
        ],
        [
          3,
          10
        ]
      ]
    }
  }
];
