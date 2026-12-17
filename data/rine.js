/* ===== RINE（T-Pad「RINE」App）的聊天室和訊息內容 =====
   請用「📱 RINE編輯器」（RINE編輯器.html）改，按「💾 存到專案」會整份重寫這個檔案。
   程式：什麼時候傳、傳什麼在 js/favor-reach.js；T-Pad 裡的畫面在 js/tpad-messages.js。
   ・RINE_SITUATIONS：私訊的情境（固定的，編輯器照這份列出來；event＝出勤途中發生這件事才會傳）
   ・RINE_ROOMS：每一個聊天室
       私訊（type "dm"）：who＝誰傳；lines＝每個情境的訊息，照好感度分段：
         [{ favor: 0, texts: [...] }, { favor: 35, texts: [...] }]＝好感度 0 以上傳第一段、35 以上大部分傳第二段（偶爾也傳以前的段落）
         texts 裡每一則＝一次傳的訊息，寫成 ["第一個對話框", "第二個對話框"]＝連續傳好幾個對話框；對話框裡的 \n＝換行
       群組（type "group"）：name＝群組名稱；chance＝出勤回到基地時有人聊天的機率；delay＝回來後第幾秒開始（最少、最多）；gap＝每句隔幾秒
         chats＝一段一段的聊天：when "any"＝平常、"winterDown"＝這趟溫特倒下才會出現（優先）；lines＝[誰, 台詞]（一句＝一個對話框，\n＝換行）
   ・誰傳私訊、傳的頻率：好感度門檻、機率、一次最多幾則在 💗 好感編輯器「📱 隊員主動找溫特」（data/gifts.js 的 FAVOR_REACH.msg）
*/
const RINE_SITUATIONS = [
  {
    "key": "daily",
    "label": "日常訊息",
    "when": "出勤回到基地時，這趟沒發生下面那些事，但他想傳訊息給溫特（好感度越高越常傳）。"
  },
  {
    "key": "sortie",
    "label": "一起出勤回來",
    "event": "sortie",
    "when": "他這次有跟溫特一起出勤，回到基地後傳的訊息。"
  },
  {
    "key": "saved",
    "label": "被溫特救回來",
    "event": "saved",
    "when": "這次出勤他倒下、溫特用異質急救包把他救回來，回到基地後傳的訊息（最優先）。"
  },
  {
    "key": "soothed",
    "label": "被溫特疏導",
    "event": "soothed",
    "when": "這次出勤他暴走、溫特疏導讓他恢復，回到基地後傳的訊息。"
  },
  {
    "key": "winterDown",
    "label": "溫特倒下了",
    "event": "winterDown",
    "when": "這次出勤溫特倒下，回到基地後傳來關心的訊息（沒跟去的人也會傳）。"
  },
  {
    "key": "gift",
    "label": "收到溫特的禮物之後",
    "event": "gift",
    "item": true,
    "when": "溫特在基地送他喜歡或最愛的東西後，下一次出勤回來傳的訊息。{item}＝送的東西。"
  }
];
const RINE_ROOMS = [
  {
    "id": "red",
    "type": "dm",
    "who": "red",
    "lines": {
      "daily": [
        {
          "favor": 0,
          "texts": [
            [
              "部隊長～今天早餐吃了蛋餅喔！",
              "你呢？有吃嗎？"
            ]
          ]
        },
        {
          "favor": 35,
          "texts": [
            [
              "問你喔～為什麼雞蛋糕比較好吃？",
              "因為它比較「高」！哈哈哈"
            ]
          ]
        },
        {
          "favor": 75,
          "texts": [
            [
              "今天想到以前的事。",
              "……沒事沒事！就是想傳訊息給你～"
            ]
          ]
        }
      ],
      "sortie": [
        {
          "favor": 0,
          "texts": [
            [
              "今天辛苦啦～",
              "下次也交給我擋！我很耐操的！"
            ]
          ]
        }
      ],
      "saved": [
        {
          "favor": 0,
          "texts": [
            [
              "嘿嘿，又被你救了。",
              "你果然是天使耶～"
            ]
          ]
        }
      ],
      "soothed": [
        {
          "favor": 0,
          "texts": [
            [
              "謝謝部隊長的疏導～",
              "我不會跟別人說的！（應該）"
            ]
          ]
        }
      ],
      "winterDown": [
        {
          "favor": 0,
          "texts": [
            [
              "部隊長！！你還好嗎！？",
              "我買了好多吃的，等你醒來一起吃！"
            ]
          ]
        }
      ],
      "gift": [
        {
          "favor": 0,
          "texts": [
            [
              "{item}！！",
              "部隊長果然懂我～"
            ]
          ]
        }
      ]
    }
  },
  {
    "id": "eldrin",
    "type": "dm",
    "who": "eldrin",
    "lines": {
      "daily": [
        {
          "favor": 0,
          "texts": [
            [
              "隊長，今天有按時吃飯嗎？"
            ]
          ]
        },
        {
          "favor": 35,
          "texts": [
            [
              "那孩子今天有乖乖吃青菜喔。",
              "跟您說一下，他其實很努力的。"
            ]
          ]
        },
        {
          "favor": 75,
          "texts": [
            [
              "隊長，最近辛苦了。",
              "不准硬撐，累了就休息哦。"
            ]
          ]
        }
      ],
      "sortie": [
        {
          "favor": 0,
          "texts": [
            [
              "今天也平安回來了，真是太好了。"
            ]
          ]
        }
      ],
      "saved": [
        {
          "favor": 0,
          "texts": [
            [
              "謝謝隊長……",
              "下次換我保護您。"
            ]
          ]
        }
      ],
      "winterDown": [
        {
          "favor": 0,
          "texts": [
            [
              "隊長！！",
              "我已經跟醫療組說了，這兩天不准下床！"
            ]
          ]
        }
      ],
      "gift": [
        {
          "favor": 0,
          "texts": [
            [
              "{item}好喜歡！",
              "謝謝隊長～"
            ]
          ]
        }
      ]
    }
  },
  {
    "id": "noah",
    "type": "dm",
    "who": "noah",
    "lines": {
      "daily": [
        {
          "favor": 0,
          "texts": [
            [
              "今天的星座運勢說你「宜休息」喔～",
              "我幫你看過了，不用謝。"
            ]
          ]
        },
        {
          "favor": 35,
          "texts": [
            [
              "聽說希奧妮又把訓練室燒焦了一角。",
              "我什麼都沒說喔，我很會保密的～"
            ]
          ]
        },
        {
          "favor": 75,
          "texts": [
            [
              "喂，今天要不要來工坊泡茶？",
              "不聊工作，就聊聊天啦。"
            ]
          ]
        }
      ],
      "winterDown": [
        {
          "favor": 0,
          "texts": [
            [
              "聽說你倒下了！？",
              "……你這傢伙，又硬撐了對吧。",
              "好好休息，工坊的事交給我～"
            ]
          ]
        }
      ],
      "gift": [
        {
          "favor": 0,
          "texts": [
            [
              "{item}！我拿去配茶了～",
              "下次一起喝？"
            ]
          ]
        }
      ]
    }
  },
  {
    "id": "chris",
    "type": "dm",
    "who": "chris",
    "lines": {
      "daily": [
        {
          "favor": 0,
          "texts": [
            [
              "好累……",
              "今天也可以算加班嗎……"
            ]
          ]
        },
        {
          "favor": 35,
          "texts": [
            [
              "路德剛剛被我嚇到把手搖打翻了～",
              "哈哈，好可愛。"
            ]
          ]
        },
        {
          "favor": 75,
          "texts": [
            [
              "隊長～今天謝啦～",
              "……為了津貼，下次也會努力一點點。"
            ]
          ]
        }
      ],
      "sortie": [
        {
          "favor": 0,
          "texts": [
            [
              "任務結束～",
              "這次算幾小時加班呀……"
            ]
          ]
        }
      ],
      "saved": [
        {
          "favor": 0,
          "texts": [
            [
              "倒下那時候……應該算工傷吧？",
              "不過，謝啦，隊長。"
            ]
          ]
        }
      ],
      "winterDown": [
        {
          "favor": 0,
          "texts": [
            [
              "隊長倒下欸……",
              "這個也是工傷喔，要記得申請。"
            ]
          ]
        }
      ],
      "gift": [
        {
          "favor": 0,
          "texts": [
            [
              "{item}～隊長真懂我～"
            ]
          ]
        }
      ]
    }
  },
  {
    "id": "y102",
    "type": "group",
    "name": "Y102小組",
    "chance": 0.5,
    "delay": [
      10,
      50
    ],
    "gap": [
      2,
      6
    ],
    "chats": [
      {
        "id": "g01",
        "when": "any",
        "lines": [
          [
            "red",
            "今天晚餐誰要一起去？"
          ],
          [
            "colyn",
            "我！！"
          ],
          [
            "chris",
            "手搖可以算晚餐嗎～"
          ],
          [
            "eldrin",
            "不行。"
          ],
          [
            "eldrin",
            "要吃青菜喔。"
          ],
          [
            "red",
            "螢光咖哩今天有加三色豆耶。"
          ],
          [
            "taana",
            "……我不吃了。"
          ]
        ]
      },
      {
        "id": "g02",
        "when": "any",
        "lines": [
          [
            "claire",
            "那個……走廊的新海報是誰貼的呀？"
          ],
          [
            "amber",
            "好像是部隊長……"
          ],
          [
            "claire",
            "！！"
          ],
          [
            "claire",
            "（已收回訊息）"
          ],
          [
            "noah",
            "哈哈哈哈哈"
          ],
          [
            "theonie",
            "花太多了。"
          ]
        ]
      },
      {
        "id": "g03",
        "when": "any",
        "lines": [
          [
            "amber",
            "報告：事故檢討報告書已完成 10000 字。"
          ],
          [
            "theonie",
            "才 10000 字？菜鳥。"
          ],
          [
            "amber",
            "學姊上次寫了多少？"
          ],
          [
            "theonie",
            "……那不是我。"
          ],
          [
            "red",
            "哈哈哈 我記得是 15000！"
          ]
        ]
      },
      {
        "id": "g04",
        "when": "any",
        "lines": [
          [
            "muomn",
            "有人看到球球嗎？"
          ],
          [
            "muomn",
            "牠又跑不見了……"
          ],
          [
            "eldrin",
            "牠在 2F，趴在部隊長辦公室門口喔。"
          ],
          [
            "avaren",
            "……還有咬著一顆球。"
          ],
          [
            "muomn",
            "謝謝！馬上過去！"
          ]
        ]
      },
      {
        "id": "g05",
        "when": "any",
        "lines": [
          [
            "chris",
            "今天加班費有發嗎～"
          ],
          [
            "taana",
            "沒有。"
          ],
          [
            "chris",
            "……"
          ],
          [
            "taana",
            "我也想下班。"
          ],
          [
            "luther",
            "學姊，手搖買好了，放妳桌上。"
          ],
          [
            "chris",
            "路德最好了～"
          ],
          [
            "luther",
            "請、請不要在群組說這種話……"
          ]
        ]
      },
      {
        "id": "g11",
        "when": "winterDown",
        "lines": [
          [
            "amber",
            "部隊長還好嗎……"
          ],
          [
            "eldrin",
            "醫療組說要休息兩天。"
          ],
          [
            "eldrin",
            "大家先不要去吵他喔。"
          ],
          [
            "red",
            "我買了乖乖，可以放床邊嗎？"
          ],
          [
            "eldrin",
            "……可以。"
          ],
          [
            "noah",
            "我帶茶過去～"
          ]
        ]
      },
      {
        "id": "g12",
        "when": "winterDown",
        "lines": [
          [
            "theonie",
            "那傢伙也會倒下啊。"
          ],
          [
            "chris",
            "倒下算工傷喔～"
          ],
          [
            "red",
            "部隊長一定很快就會好起來的！"
          ]
        ]
      }
    ]
  }
];
