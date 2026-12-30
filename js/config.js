/**
 * 『鍋パの平和を保て！』 調整用パラメータ定義ファイル
 * 難易度・豆腐の崩れやすさ・具材数・お玉サイズ・スコア計算式はすべてここで変更できます。
 * モード別の具材数・色・スコアパラメータは modes 配下に分離しています。
 */
window.NABE_CONFIG = {
  // X（Twitter）結果シェア用のリンク設定
  share: {
    // 文章中に載せる短縮URL（例: "https://is.gd/xxxxxx" や "https://bit.ly/xxxxxx"）
    // 空文字 "" の場合は、公開ページのURL（window.location.href）が自動で使用されます。
    shortUrl: "https://x.gd/8cZ3B",
    hashtag: "#鍋パの平和を保て",
  },

  // 仮想Canvas解像度（スマホ縦画面比率）
  stage: {
    width: 420,
    height: 560,
  },

  // 参加メンバー設定（左上・右上・左下・右下）
  members: [
    { id: 0, name: "佐藤", hairColor: "#3d2b1f", shirtColor: "#4dabf7" },
    { id: 1, name: "鈴木", hairColor: "#5c3a21", shirtColor: "#ff8787" },
    { id: 2, name: "高橋", hairColor: "#212529", shirtColor: "#69db7c" },
    { id: 3, name: "田中", hairColor: "#6c462f", shirtColor: "#ffd43b" },
  ],

  // 豆腐の崩れやすさ設定（共通）
  tofu: {
    // これ以下のドラッグ速度(仮想px/秒)なら安全に運べる（数値を小さくするほど高難度）
    safeSpeedPxPerSec: 420,
    // 速度超過時にプルプル耐久値が減るスピード（大きくするほどすぐ崩れる）
    stressGainRate: 3.4,
    // 速度を落とした時にプルプルが収まるスピード
    stressDecayRate: 2.2,
    // 耐久上限（0からスタートし、この値に達すると「グシャッ」と崩れる）
    breakThreshold: 1.0,
  },

  // お玉のすくい挙動設定（共通）
  ladle: {
    minRadius: 24,            // タップ直後の小さめすくい半径
    maxRadius: 48,            // 鍋の中でドラッグし続けた時の最大すくい半径（欲張り状態）
    growRatePerSec: 34,       // お玉が大きくなる速度(px/秒)
    soupPerFullLadle: 1.0,    // 最大サイズ1杯あたりのスープ量（目安：1人1杯ずつ）
    minSoupPerScoop: 0.35,    // ちょいすくい時の最小スープ量
    // お玉の半径がこの値を超えると、周囲の肉・豆腐等の固形具材まで巻き込んで吸ってしまう閾値
    greedyRadiusThreshold: 35,
  },

  // 初期選択モード
  defaultMode: "yosenabe",

  // モード別設定（具材数・色・スコアパラメータを分離）
  modes: {
    yosenabe: {
      id: "yosenabe",
      name: "寄せ鍋",
      icon: "🍲",
      badgeText: "通常モード",
      subtitle: "定番の黄金だし・4人均等勝負",
      bestScoreKey: "nabe_peace_best_yosenabe",
      rules: [
        "🥢 <strong>箸</strong>：肉・エビ・白菜等を<strong>4人に1個ずつ均等</strong>に！",
        "⬜ <strong>豆腐注意</strong>：速く運ぶと<strong>グシャッ</strong>と崩れる！",
        "🥄 <strong>お玉</strong>：汁＆細具材を注ぐ！<strong>アクは右の皿</strong>へ！",
      ],
      ingredients: {
        major: ["meat", "shrimp"],
        normal: ["tofu", "hakusai", "tsumire", "shiitake"],
        fineSubtypes: ["moyashi", "harusame", "malony"],
        coverType: "hakusai",
        hiddenType: "meat",
      },
      // 具材の初期個数（4人で割り切れる構成・従来から一切変更なし）
      counts: {
        meat: 4,          // 肉（重要・箸）
        hiddenMeat: 2,    // うち白菜の下に重なって沈んでいる肉の枚数
        shrimp: 4,        // エビ（重要・箸）
        tofu: 4,          // 豆腐（通常・箸・速く動かすと崩れる）
        hakusai: 4,       // 白菜（通常・箸・初期配置で一部が肉の上に重なる）
        tsumire: 4,       // つみれ（通常・箸）
        shiitake: 4,      // しいたけ（通常・箸）
        fineMix: 12,      // 細かい具材：もやし・春雨・マロニー（お玉用・4人×3個）
        aku: 3,           // アク（お玉でアク捨て皿へ捨てる）
      },
      // スープ・演出カラー（従来から一切変更なし）
      colors: {
        potSoupStops: ["#f09837", "#cf6f1b", "#94460c"],
        bowlSoup: "rgba(222, 138, 42, 0.68)",
        bowlSoupAku: "rgba(125, 102, 85, 0.78)",
        ladleSoup: "rgba(224, 132, 36, 0.85)",
        splashParticle: "#f59f00",
        bubbleRgb: "255, 243, 191",
        steamRgb: "255, 250, 242",
        steamCount: 10,
        steamMaxAlpha: 0.22,
        accentColor: "#f28c28",
      },
      soupRule: {
        type: "even",
      },
      // 平和度（0〜100%）＆スコア計算パラメータ（従来から一切変更なし）
      scoring: {
        basePeace: 100,

        // --- 4人の小皿の偏り減点（最大個数 - 最小個数 1つあたり） ---
        majorImbalancePenalty: 20,   // 重要具材（肉・エビ）：差1つにつき -20%
        normalImbalancePenalty: 9,   // 通常具材（豆腐・白菜・つみれ・しいたけ）：差1つにつき -9%
        fineImbalancePenalty: 3.5,   // 細かい具材（もやし・春雨等）：差1つにつき -3.5%（上限-12%）
        fineImbalanceMaxPenalty: 12,
        soupImbalancePenalty: 10,    // スープ量の最大最小差（1杯分あたり -10%、上限-20%）
        soupImbalanceMaxPenalty: 20,
        emptySoupPlatePenalty: 4,    // スープがほぼゼロ(<0.15杯)の皿1枚につき -4%

        // --- ミス・放置による減点 ---
        leftoverMajorPenalty: 12,    // 肉・エビを鍋に残した（またはゴミ皿に捨てた）：1個 -12%
        leftoverNormalPenalty: 7,    // 通常具材を鍋に残した（またはゴミ皿に捨てた）：1個 -7%
        leftoverFinePenalty: 2,      // 細かい具材を鍋に残した：1個 -2%
        brokenTofuPenalty: 10,       // 豆腐が崩れた：1個につき -10%
        akuInPlatePenalty: 25,       // アクをメンバーの小皿に入れた：1個につき -25%

        // --- ボーナス ---
        akuDisposedPeaceBonus: 4,    // アク捨て成功1個につき平和度回復 +4%（最大100%上限）
        akuDisposedScoreBonus: 500,  // アク捨て成功1個につき直接スコア加算 +500pt

        // --- 最終スコア計算（平和度 × タイムボーナス） ---
        targetTimeSec: 25,           // 基準クリアタイム（秒）
        minClampTimeSec: 8,          // タイムボーナスの上限クランプ秒数
        baseTimeMultiplier: 220,     // 基準タイム時のタイムボーナス係数
        // 平和度の重み指数（2.0にすると平和度が低い時スコアが大きく落ち、均等×爆速が最強になる）
        peaceExponent: 2.0,
      },
    },

    kimchi: {
      id: "kimchi",
      name: "キムチ鍋",
      icon: "🌶️",
      badgeText: "新モード",
      subtitle: "旨辛スープ・🌶️耐性に合わせて注げ",
      bestScoreKey: "nabe_peace_best_kimchi",
      rules: [
        "🥢 <strong>箸</strong>：豚バラ・キムチ等を<strong>全員1個ずつ均等</strong>に！（キムチの下に隠れ豚バラ！）",
        "⬜ <strong>豆腐注意</strong>：速く運ぶと<strong>グシャッ</strong>と崩れる！",
        "🥄 <strong>お玉</strong>：🌶️耐性に合わせて<strong>赤い汁を適量</strong>注ぐ！<strong>アクは右の皿</strong>へ！",
      ],
      ingredients: {
        major: ["pork", "kimchi"],
        normal: ["tofu", "nira", "enoki", "negi"],
        fineSubtypes: ["harusame", "moyashi"],
        coverType: "kimchi",
        hiddenType: "pork",
      },
      // 具材の初期個数（通常モードと同数でテンポ維持）
      counts: {
        pork: 4,          // 豚バラ（重要・箸）
        hiddenMeat: 2,    // うちキムチの下に重なって隠れている豚バラの枚数
        kimchi: 4,        // キムチ（重要・箸・辛さは数えず全員1個ずつの公平を維持）
        tofu: 4,          // 豆腐（通常・箸・速く動かすと崩れる）
        nira: 4,          // ニラ（通常・箸）
        enoki: 4,         // えのき（通常・箸）
        negi: 4,          // 長ねぎ（通常・箸）
        fineMix: 12,      // 細かい具材：春雨・もやし（お玉用・4人×3個）
        aku: 2,           // アク（お玉でアク捨て皿へ捨てる）
      },
      // 濃い赤スープ＋湯気演出カラー
      colors: {
        potSoupStops: ["#d4341a", "#9e1710", "#610b08"],
        bowlSoup: "rgba(196, 34, 22, 0.78)",
        bowlSoupAku: "rgba(104, 62, 58, 0.85)",
        ladleSoup: "rgba(196, 34, 22, 0.88)",
        splashParticle: "#e03131",
        bubbleRgb: "255, 214, 178",
        steamRgb: "255, 240, 232",
        steamCount: 15,
        steamMaxAlpha: 0.25,
        accentColor: "#d9381e",
      },
      // メンバーごとの辛さ耐性ルール（毎回ランダム割り当て：弱い1人・普通2人・好き1人）
      soupRule: {
        type: "spiceTolerance",
        toleranceDistribution: [1, 2, 2, 3],
        ranges: {
          1: { min: 0.4, max: 0.7, label: "弱い", peppers: "🌶️" },
          2: { min: 0.75, max: 1.1, label: "普通", peppers: "🌶️🌶️" },
          3: { min: 1.15, max: 1.5, label: "好き", peppers: "🌶️🌶️🌶️" },
        },
      },
      // 平和度＆スコア計算パラメータ（スープ偏り・空皿減点を適量減点に置換）
      scoring: {
        basePeace: 100,

        // --- 4人の小皿の偏り減点 ---
        majorImbalancePenalty: 20,   // 重要具材（豚バラ・キムチ）：差1つにつき -20%
        normalImbalancePenalty: 9,   // 通常具材（豆腐・ニラ・えのき・長ねぎ）：差1つにつき -9%
        fineImbalancePenalty: 3.5,   // 細かい具材（春雨・もやし）：差1つにつき -3.5%（上限-12%）
        fineImbalanceMaxPenalty: 12,

        // --- キムチ鍋専用：辛さ耐性に応じたスープ適量減点 ---
        soupTargetPenaltyPerCup: 12, // 適量範囲からのズレ合計 1杯あたり -12%
        soupTargetMaxPenalty: 18,    // 適量ズレ減点の上限 -18%

        // --- ミス・放置による減点 ---
        leftoverMajorPenalty: 12,    // 豚バラ・キムチを鍋に残した（またはゴミ皿に捨てた）：1個 -12%
        leftoverNormalPenalty: 7,    // 通常具材を鍋に残した（またはゴミ皿に捨てた）：1個 -7%
        leftoverFinePenalty: 2,      // 細かい具材を鍋に残した：1個 -2%
        brokenTofuPenalty: 10,       // 豆腐が崩れた：1個につき -10%
        akuInPlatePenalty: 25,       // アクをメンバーの小皿に入れた：1個につき -25%

        // --- ボーナス ---
        akuDisposedPeaceBonus: 4,    // アク捨て成功1個につき平和度回復 +4%（最大100%上限）
        akuDisposedScoreBonus: 500,  // アク捨て成功1個につき直接スコア加算 +500pt

        // --- 最終スコア計算（平和度 × タイムボーナス） ---
        targetTimeSec: 25,           // 基準クリアタイム（秒）
        minClampTimeSec: 8,          // タイムボーナスの上限クランプ秒数
        baseTimeMultiplier: 220,     // 基準タイム時のタイムボーナス係数
        peaceExponent: 2.0,
      },
    },

    sukiyaki: {
      id: "sukiyaki",
      name: "すき焼き",
      icon: "🥩",
      badgeText: "新モード",
      subtitle: "牛肉の火入れを見極めて配れ",
      bestScoreKey: "nabe_peace_best_sukiyaki",
      rules: [
        "🥩 <strong>牛肉の火入れ</strong>：生(赤)→<strong>ちょうど(茶)</strong>→固い(濃茶)！<strong>食べ頃に1人2枚</strong>！",
        "⬜ <strong>焼き豆腐注意</strong>：速く運ぶと<strong>グシャッ</strong>と崩れる！",
        "🥄 <strong>お玉</strong>：しらたき＆割り下を少し注ぐ！<strong>アクは右の皿</strong>へ！",
      ],
      ingredients: {
        major: ["beef"],
        normal: ["tofu", "negi", "shungiku", "shiitake"],
        fineSubtypes: ["shirataki"],
        coverType: null,
        hiddenType: null,
      },
      // 具材の初期個数（牛肉8枚＝1人2枚目安、焼き豆腐4・ねぎ4・春菊4・しいたけ4・しらたき12・アク2）
      counts: {
        beef: 8,          // 牛肉（重要・箸・時間経過で3段階に火入れが進む）
        hiddenMeat: 0,
        tofu: 4,          // 焼き豆腐（通常・箸・速く動かすと崩れる）
        negi: 4,          // ねぎ（通常・箸）
        shungiku: 4,      // 春菊（通常・箸）
        shiitake: 4,      // しいたけ（通常・箸）
        fineMix: 12,      // 細かい具材：しらたき（お玉用・4人×3本）
        aku: 2,           // アク（お玉でアク捨て皿へ捨てる）
      },
      // 牛肉の火入れ進行パラメータ（8枚すべてをちょうど段階で配り切ることが現実的に可能な長さ）
      beefCooking: {
        rawToPerfectSec: 4.0,     // 生(赤)→ちょうど(茶) になる秒数
        perfectToOverSec: 21.0,   // ちょうど(茶)→固い(濃茶) になる秒数（食べ頃ウィンドウ17秒）
        staggerMaxSec: 2.4,       // 8枚の個体差（0〜2.4秒ずらして順に色づく）
        warnBeforeOverSec: 3.0,   // 固くなる直前の点滅ヒント秒数
      },
      // 鉄鍋・濃い割り下＆小皿の溶き卵カラー
      colors: {
        potStyle: "iron",
        potSoupStops: ["#6e2c0e", "#4a1a07", "#260b03"],
        bowlSoup: "rgba(92, 34, 10, 0.42)",
        bowlSoupAku: "rgba(88, 68, 56, 0.82)",
        ladleSoup: "rgba(102, 38, 12, 0.86)",
        splashParticle: "#b45309",
        bubbleRgb: "255, 224, 178",
        steamRgb: "255, 248, 236",
        steamCount: 12,
        steamMaxAlpha: 0.22,
        accentColor: "#b45309",
        showEggWash: true,
      },
      // 割り下は少量のためスープ配分の比重を下げる
      soupRule: {
        type: "lightWarishita",
      },
      // 平和度＆スコア計算パラメータ
      scoring: {
        basePeace: 100,

        // --- 4人の小皿の偏り減点 ---
        majorImbalancePenalty: 15,   // 牛肉（1人2枚目安）：差1枚につき -15%
        normalImbalancePenalty: 9,   // 通常具材（焼き豆腐・ねぎ・春菊・しいたけ）：差1つにつき -9%
        fineImbalancePenalty: 3.5,   // しらたき：差1つにつき -3.5%（上限-12%）
        fineImbalanceMaxPenalty: 12,

        // --- 割り下（少量のため比重を抑える） ---
        soupImbalanceThreshold: 0.75, // 大きな差がついた時だけ軽く減点
        soupImbalancePenalty: 4,
        soupImbalanceMaxPenalty: 6,
        emptySoupPlatePenalty: 0,     // 溶き卵があるため汁なし減点なし

        // --- 牛肉の火入れ評価 ---
        rawBeefPenalty: 8,            // 生焼けのまま取り分けた：1枚 -8%
        overcookedBeefPenalty: 6,     // 固くなってから取り分けた：1枚 -6%
        perfectBeefScoreBonus: 300,   // ちょうど段階で取り分けた：1枚 +300pt（高評価ボーナス）

        // --- ミス・放置による減点 ---
        leftoverMajorPenalty: 10,     // 牛肉を鍋に残した（またはゴミ皿に捨てた）：1枚 -10%
        leftoverNormalPenalty: 7,     // 通常具材を鍋に残した：1個 -7%
        leftoverFinePenalty: 2,       // しらたきを鍋に残した：1本 -2%
        brokenTofuPenalty: 10,        // 焼き豆腐が崩れた：1個につき -10%
        akuInPlatePenalty: 25,        // アクをメンバーの小皿に入れた：1個につき -25%

        // --- ボーナス ---
        akuDisposedPeaceBonus: 4,     // アク捨て成功1個につき平和度回復 +4%
        akuDisposedScoreBonus: 500,   // アク捨て成功1個につき直接スコア加算 +500pt

        // --- 最終スコア計算（平和度 × タイムボーナス） ---
        targetTimeSec: 25,
        minClampTimeSec: 8,
        baseTimeMultiplier: 220,
        peaceExponent: 2.0,
      },
    },
  },
};
