/**
 * 『鍋パの平和を保て！』 調整用パラメータ定義ファイル
 * 難易度・豆腐の崩れやすさ・具材数・お玉サイズ・スコア計算式はすべてここで変更できます。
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

  // 具材の初期個数（4人で割り切れる構成）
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

  // 豆腐の崩れやすさ設定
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

  // お玉のすくい挙動設定
  ladle: {
    minRadius: 24,            // タップ直後の小さめすくい半径
    maxRadius: 48,            // 鍋の中でドラッグし続けた時の最大すくい半径（欲張り状態）
    growRatePerSec: 34,       // お玉が大きくなる速度(px/秒)
    soupPerFullLadle: 1.0,    // 最大サイズ1杯あたりのスープ量（目安：1人1杯ずつ）
    minSoupPerScoop: 0.35,    // ちょいすくい時の最小スープ量
    // お玉の半径がこの値を超えると、周囲の肉・豆腐等の固形具材まで巻き込んで吸ってしまう閾値
    greedyRadiusThreshold: 35,
  },

  // 平和度（0〜100%）＆スコア計算パラメータ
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
};
