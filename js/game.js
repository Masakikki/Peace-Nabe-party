/**
 * 『鍋パの平和を保て！』 メインゲームエンジン
 */
(function () {
  "use strict";

  const CFG = window.NABE_CONFIG;
  const SFX = window.nabeAudio;

  // DOM要素
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const stageWrap = document.getElementById("stageWrap");
  const brandIcon = document.getElementById("brandIcon");
  const headerModeTag = document.getElementById("headerModeTag");
  const timerText = document.getElementById("timerText");
  const muteBtn = document.getElementById("muteBtn");
  const btnChopsticks = document.getElementById("btnChopsticks");
  const btnLadle = document.getElementById("btnLadle");
  const finishBtn = document.getElementById("finishBtn");
  const bottomBar = document.getElementById("bottomBar");
  const startOverlay = document.getElementById("startOverlay");
  const startCard = startOverlay ? startOverlay.querySelector(".start-card") : null;
  const modeBtnYosenabe = document.getElementById("modeBtnYosenabe");
  const modeBtnKimchi = document.getElementById("modeBtnKimchi");
  const modeBtnSukiyaki = document.getElementById("modeBtnSukiyaki");
  const bestScoreYosenabeEl = document.getElementById("bestScoreYosenabe");
  const bestScoreKimchiEl = document.getElementById("bestScoreKimchi");
  const bestScoreSukiyakiEl = document.getElementById("bestScoreSukiyaki");
  const rulePillsEl = document.getElementById("rulePills");
  const startBtn = document.getElementById("startBtn");
  const resultModal = document.getElementById("resultModal");
  const resultModeBadge = document.getElementById("resultModeBadge");
  const newBestBadge = document.getElementById("newBestBadge");
  const resultTitleText = document.getElementById("resultTitleText");
  const resultEndingText = document.getElementById("resultEndingText");
  const resPeace = document.getElementById("resPeace");
  const resTime = document.getElementById("resTime");
  const resScore = document.getElementById("resScore");
  const resBestLine = document.getElementById("resBestLine");
  const resBreakdown = document.getElementById("resBreakdown");
  const memberSummaryGrid = document.getElementById("memberSummaryGrid");
  const shareBtn = document.getElementById("shareBtn");
  const retryBtn = document.getElementById("retryBtn");
  const backToTitleBtn = document.getElementById("backToTitleBtn");
  const toastLayer = document.getElementById("toastLayer");

  // 仮想ステージ座標
  const VW = CFG.stage.width;  // 420
  const VH = CFG.stage.height; // 560

  // レイアウト定数（鍋・4人の小皿・アク捨て皿）
  const POT = {
    x: 184,
    y: 280,
    outerR: 126,
    innerR: 110,
  };

  const TRASH_PLATE = {
    x: 368,
    y: 280,
    r: 37,
  };

  const BOWL_POSITIONS = [
    { x: 96, y: 78, r: 44, avatarX: 33, avatarY: 62, badgeY: 132 },   // 0: 佐藤（左上）
    { x: 324, y: 78, r: 44, avatarX: 387, avatarY: 62, badgeY: 132 }, // 1: 鈴木（右上）
    { x: 96, y: 476, r: 44, avatarX: 33, avatarY: 492, badgeY: 416 }, // 2: 高橋（左下）
    { x: 324, y: 476, r: 44, avatarX: 387, avatarY: 492, badgeY: 416 }, // 3: 田中（右下）
  ];

  // 具材メタデータ（寄せ鍋＋キムチ鍋＋すき焼き）
  const ITEM_META = {
    // 寄せ鍋
    meat: { label: "肉", icon: "🥩", category: "major", grabRadius: 23, trackerCol: "#ff6b6b", trackerLabel: "肉" },
    shrimp: { label: "エビ", icon: "🦐", category: "major", grabRadius: 22, trackerCol: "#ff922b", trackerLabel: "海" },
    tofu: { label: "豆腐", icon: "⬜", category: "normal", grabRadius: 22, trackerCol: "#f8f9fa", trackerLabel: "豆" },
    hakusai: { label: "白菜", icon: "🥬", category: "normal", grabRadius: 25, trackerCol: "#a9e34b", trackerLabel: "白" },
    tsumire: { label: "つみれ", icon: "🍡", category: "normal", grabRadius: 20, trackerCol: "#d0bfff", trackerLabel: "つ" },
    shiitake: { label: "しいたけ", icon: "🍄", category: "normal", grabRadius: 21, trackerCol: "#c08552", trackerLabel: "茸" },
    // キムチ鍋
    pork: { label: "豚バラ", icon: "🥓", category: "major", grabRadius: 23, trackerCol: "#ff8787", trackerLabel: "豚" },
    kimchi: { label: "キムチ", icon: "🌶️", category: "major", grabRadius: 25, trackerCol: "#ff6b2b", trackerLabel: "キ" },
    nira: { label: "ニラ", icon: "🌿", category: "normal", grabRadius: 21, trackerCol: "#69db7c", trackerLabel: "ニ" },
    enoki: { label: "えのき", icon: "🍄", category: "normal", grabRadius: 21, trackerCol: "#fff3bf", trackerLabel: "え" },
    negi: { label: "長ねぎ", icon: "🧅", category: "normal", grabRadius: 21, trackerCol: "#b2f2bb", trackerLabel: "ね" },
    // すき焼き
    beef: { label: "牛肉", icon: "🥩", category: "major", grabRadius: 23, trackerCol: "#d98c4a", trackerLabel: "牛" },
    shungiku: { label: "春菊", icon: "🌿", category: "normal", grabRadius: 22, trackerCol: "#37b24d", trackerLabel: "春" },
    // 共通
    fine: { label: "細具材", icon: "🍜", category: "fine", grabRadius: 14 },
    aku: { label: "アク", icon: "🫧", category: "aku", grabRadius: 19 },
  };

  // スケーリング状態
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let dpr = 1;

  // モード＆ゲーム状態
  let currentModeId = CFG.defaultMode || "yosenabe";
  let gameState = "title"; // "title" | "playing" | "result"
  let currentTool = "chopsticks"; // "chopsticks" | "ladle"
  let elapsedSec = 0;
  let lastTimestamp = 0;

  let bowls = [];
  let items = [];
  let steamParticles = [];
  let brothBubbles = [];
  let fxParticles = [];
  let floatingTexts = [];

  let disposedAkuCount = 0;
  let potSoupRemaining = 5.5; // 鍋の残りスープ目安（演出用、空にはならない）
  let autoFinishTimer = 0;

  // 画面シェイク＆フラッシュ演出
  let shakeTime = 0;
  let shakePower = 0;
  let dangerFlashAlpha = 0;

  // ポインター・ドラッグ状態
  const pointer = {
    active: false,
    id: null,
    x: POT.x,
    y: POT.y,
    frameDist: 0,
    smoothedSpeed: 0,
    grabbedItem: null,
    ladle: {
      dipping: false,
      carrying: false,
      radius: CFG.ladle.minRadius,
      soupAmount: 0,
      capturedItems: [],
    },
  };

  // 直近のリザルトデータ（Xシェア用）
  let lastResultSummary = null;

  // =========================================================
  // モード設定・ベストスコア管理
  // =========================================================
  function getModeCfg(modeId = currentModeId) {
    return (CFG.modes && CFG.modes[modeId]) || CFG.modes.yosenabe;
  }

  function isKimchiMode(modeId = currentModeId) {
    const mode = getModeCfg(modeId);
    return Boolean(mode.soupRule && mode.soupRule.type === "spiceTolerance");
  }

  function isSukiyakiMode(modeId = currentModeId) {
    const mode = getModeCfg(modeId);
    return Boolean(mode.beefCooking);
  }

  function getBeefDoneness(item, modeId = currentModeId) {
    const mode = getModeCfg(modeId);
    const bc = mode.beefCooking;
    if (!bc) return "perfect";
    const t = item.cookTime || 0;
    if (t < bc.rawToPerfectSec) return "raw";
    if (t < bc.perfectToOverSec) return "perfect";
    return "overcooked";
  }

  function getSoupTargetRange(bowl, modeId = currentModeId) {
    const mode = getModeCfg(modeId);
    if (!mode.soupRule || mode.soupRule.type !== "spiceTolerance") return null;
    return mode.soupRule.ranges[bowl.spiceTolerance] || mode.soupRule.ranges[2];
  }

  function getKimchiSoupStatus(bowl, modeId = currentModeId) {
    const range = getSoupTargetRange(bowl, modeId);
    if (!range) return null;
    // 表示(toFixed(2))と同じ0.01杯単位で判定を統一し、表示と減点のズレを防ぐ
    const soup = Math.round(bowl.soup * 100) / 100;
    if (soup < range.min) {
      return {
        range,
        soup,
        status: "under",
        deviation: Math.round((range.min - soup) * 100) / 100,
      };
    }
    if (soup > range.max) {
      return {
        range,
        soup,
        status: "over",
        deviation: Math.round((soup - range.max) * 100) / 100,
      };
    }
    return { range, soup, status: "ok", deviation: 0 };
  }

  function getAllSolidTypes(mode = getModeCfg()) {
    return [...mode.ingredients.major, ...mode.ingredients.normal];
  }

  function loadBestScore(modeId) {
    const mode = getModeCfg(modeId);
    try {
      const raw = window.localStorage.getItem(mode.bestScoreKey);
      if (raw === null || raw === "") return null;
      const num = parseInt(raw, 10);
      return Number.isFinite(num) && num >= 0 ? num : null;
    } catch (_) {
      return null;
    }
  }

  function saveBestScore(modeId, score) {
    const mode = getModeCfg(modeId);
    const prev = loadBestScore(modeId);
    const isNewBest = prev === null ? score > 0 : score > prev;
    const bestScore = prev === null ? score : Math.max(prev, score);
    if (prev === null || score > prev) {
      try {
        window.localStorage.setItem(mode.bestScoreKey, String(bestScore));
      } catch (_) {}
    }
    return { bestScore, isNewBest };
  }

  function formatBestText(score) {
    return score === null ? "未挑戦" : `${score.toLocaleString()} pt`;
  }

  function updateBestScoreDisplays() {
    if (bestScoreYosenabeEl) {
      bestScoreYosenabeEl.textContent = formatBestText(loadBestScore("yosenabe"));
    }
    if (bestScoreKimchiEl) {
      bestScoreKimchiEl.textContent = formatBestText(loadBestScore("kimchi"));
    }
    if (bestScoreSukiyakiEl) {
      bestScoreSukiyakiEl.textContent = formatBestText(loadBestScore("sukiyaki"));
    }
  }

  function updateModeUI() {
    const mode = getModeCfg();
    const isYose = mode.id === "yosenabe";
    const isKimchi = mode.id === "kimchi";
    const isSuki = mode.id === "sukiyaki";

    if (brandIcon) brandIcon.textContent = mode.icon;
    if (headerModeTag) {
      headerModeTag.textContent = mode.name;
      headerModeTag.classList.toggle("kimchi", isKimchi);
      headerModeTag.classList.toggle("sukiyaki", isSuki);
    }

    if (modeBtnYosenabe) {
      modeBtnYosenabe.classList.toggle("active", isYose);
      modeBtnYosenabe.setAttribute("aria-checked", String(isYose));
    }
    if (modeBtnKimchi) {
      modeBtnKimchi.classList.toggle("active", isKimchi);
      modeBtnKimchi.setAttribute("aria-checked", String(isKimchi));
    }
    if (modeBtnSukiyaki) {
      modeBtnSukiyaki.classList.toggle("active", isSuki);
      modeBtnSukiyaki.setAttribute("aria-checked", String(isSuki));
    }
    if (startCard) {
      startCard.classList.toggle("kimchi-mode", isKimchi);
      startCard.classList.toggle("sukiyaki-mode", isSuki);
    }

    if (rulePillsEl && Array.isArray(mode.rules)) {
      rulePillsEl.innerHTML = mode.rules
        .map((html) => `<div class="rule-pill">${html}</div>`)
        .join("");
    }

    if (startBtn) {
      startBtn.textContent = isSuki
        ? "🥩 すき焼きで開始！"
        : isKimchi
        ? "🌶️ キムチ鍋で開始！"
        : "🔥 寄せ鍋で開始！";
    }

    updateBestScoreDisplays();
  }

  function selectMode(modeId) {
    if (!CFG.modes || !CFG.modes[modeId]) return;
    if (currentModeId === modeId) {
      updateModeUI();
      return;
    }
    currentModeId = modeId;
    updateModeUI();
    if (gameState === "title") {
      initRound(false);
    }
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // =========================================================
  // 初期化・リサイズ
  // =========================================================
  function resizeCanvas() {
    const rect = stageWrap.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    viewScale = Math.min(rect.width / VW, rect.height / VH);
    viewOffsetX = (rect.width - VW * viewScale) * 0.5;
    viewOffsetY = (rect.height - VH * viewScale) * 0.5;
  }

  function clientToVirtual(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const vx = (clientX - rect.left - viewOffsetX) / viewScale;
    const vy = (clientY - rect.top - viewOffsetY) / viewScale;
    return { x: vx, y: vy };
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomPointInPot(maxRadiusRatio = 0.76) {
    const r = Math.sqrt(Math.random()) * POT.innerR * maxRadiusRatio;
    const a = Math.random() * Math.PI * 2;
    return {
      x: POT.x + Math.cos(a) * r,
      y: POT.y + Math.sin(a) * r,
    };
  }

  // 具材同士が重なりすぎない配置を生成
  function scatteredPositions(count, maxRatio, minDist = 26) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      let best = randomPointInPot(maxRatio);
      for (let attempt = 0; attempt < 25; attempt++) {
        const cand = randomPointInPot(maxRatio);
        let ok = true;
        for (const p of pts) {
          if (Math.hypot(cand.x - p.x, cand.y - p.y) < minDist) {
            ok = false;
            break;
          }
        }
        if (ok) {
          best = cand;
          break;
        }
      }
      pts.push(best);
    }
    return pts;
  }

  function initRound(startImmediately = false) {
    const mode = getModeCfg();
    const counts = mode.counts;
    const solidTypes = getAllSolidTypes(mode);
    const coverType = mode.ingredients.coverType;
    const hiddenType = mode.ingredients.hiddenType;

    elapsedSec = 0;
    disposedAkuCount = 0;
    potSoupRemaining = 5.5;
    autoFinishTimer = 0;
    shakeTime = 0;
    dangerFlashAlpha = 0;
    fxParticles = [];
    floatingTexts = [];
    timerText.textContent = "00.00";
    finishBtn.classList.remove("ready-glow");
    finishBtn.disabled = true;

    // 道具は最初「箸」にセット
    setTool("chopsticks", false);

    // キムチ鍋モード：辛さ耐性を毎回ランダム割り当て（弱い1人・普通2人・好き1人）
    const tolerances = isKimchiMode()
      ? shuffleArray(mode.soupRule.toleranceDistribution)
      : null;

    // 4人の小皿初期化
    bowls = CFG.members.map((m, idx) => {
      const pos = BOWL_POSITIONS[idx];
      const bowlCounts = { fine: 0 };
      solidTypes.forEach((t) => {
        bowlCounts[t] = 0;
      });
      return {
        id: idx,
        name: m.name,
        hairColor: m.hairColor,
        shirtColor: m.shirtColor,
        x: pos.x,
        y: pos.y,
        r: pos.r,
        avatarX: pos.avatarX,
        avatarY: pos.avatarY,
        badgeY: pos.badgeY,
        soup: 0, // 杯単位（寄せ鍋目安 1.0杯／キムチ鍋は耐性別適量／すき焼きは少量割り下）
        spiceTolerance: tolerances ? tolerances[idx] : null,
        beefDoneness: { raw: 0, perfect: 0, overcooked: 0 },
        akuCount: 0,
        bounce: 0,
        speech: "",
        speechTimer: 0,
        counts: bowlCounts,
        brokenTofuInBowl: 0,
      };
    });

    items = [];
    let nextId = 1;

    // 1. 細かい具材（寄せ鍋：もやし・春雨・マロニー／キムチ鍋：春雨・もやし／すき焼き：しらたき）
    const fineSubtypes = mode.ingredients.fineSubtypes;
    for (let i = 0; i < counts.fineMix; i++) {
      const p = randomPointInPot(0.84);
      items.push({
        id: nextId++,
        type: "fine",
        subtype: fineSubtypes[i % fineSubtypes.length],
        x: p.x,
        y: p.y,
        vx: randRange(-6, 6),
        vy: randRange(-6, 6),
        angle: randRange(0, Math.PI * 2),
        state: "pot", // "pot" | "grabbed" | "ladle" | "bowl" | "disposed"
        bowlId: null,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // 2. 固形具材の初期位置を作成（重なり用カバー具材以外の座標を分散生成）
    const coverTotal = coverType ? counts[coverType] || 0 : 0;
    const hiddenTotal = hiddenType ? counts[hiddenType] || 0 : 0;
    const coverCount = Math.min(counts.hiddenMeat || 0, coverTotal, hiddenTotal);
    const freeCoverCount = Math.max(0, coverTotal - coverCount);

    let totalScatteredSolids = freeCoverCount;
    solidTypes.forEach((t) => {
      if (t !== coverType) {
        totalScatteredSolids += counts[t] || 0;
      }
    });

    const solidPts = scatteredPositions(totalScatteredSolids, 0.74, 28);
    let ptIdx = 0;
    const hiddenItems = [];

    // 隠れ対象具材（寄せ鍋：肉／キムチ鍋：豚バラ）
    for (let i = 0; i < hiddenTotal; i++) {
      const p = solidPts[ptIdx++];
      const isHidden = i < coverCount;
      const meatObj = {
        id: nextId++,
        type: hiddenType,
        x: p.x,
        y: p.y,
        vx: randRange(-3.5, 3.5),
        vy: randRange(-3.5, 3.5),
        angle: randRange(-0.5, 0.5),
        state: "pot",
        bowlId: null,
        submerged: isHidden,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      };
      items.push(meatObj);
      if (isHidden) {
        hiddenItems.push(meatObj);
      }
    }

    // 被せ具材（寄せ鍋：白菜／キムチ鍋：キムチ。一部は隠れ肉の上に重なって配置し、どかすまで一緒に漂う）
    for (let i = 0; i < coverTotal; i++) {
      let hx, hy;
      let coveringMeatId = null;
      let coverOffX = 0;
      let coverOffY = 0;
      if (i < hiddenItems.length) {
        const targetMeat = hiddenItems[i];
        const offsetAngle = randRange(0, Math.PI * 2);
        coverOffX = Math.cos(offsetAngle) * 12;
        coverOffY = Math.sin(offsetAngle) * 12;
        hx = targetMeat.x + coverOffX;
        hy = targetMeat.y + coverOffY;
        coveringMeatId = targetMeat.id;
      } else {
        const p = solidPts[ptIdx++];
        hx = p.x;
        hy = p.y;
      }
      items.push({
        id: nextId++,
        type: coverType,
        x: hx,
        y: hy,
        vx: randRange(-3, 3),
        vy: randRange(-3, 3),
        angle: randRange(-0.6, 0.6),
        state: "pot",
        bowlId: null,
        coveringMeatId,
        coverOffX,
        coverOffY,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // その他の固形具材
    for (const type of solidTypes) {
      if (type === hiddenType || type === coverType) continue;
      const num = counts[type] || 0;
      // すき焼き牛肉：8枚を少しずつずらして順に色づくよう初期cookTimeオフセットを割り当て（開始時点は全枚「生」）
      const beefOffsets =
        type === "beef" && mode.beefCooking
          ? shuffleArray(
              Array.from({ length: num }, (_, idx) =>
                num > 1 ? (idx / (num - 1)) * (mode.beefCooking.staggerMaxSec || 0) : 0
              )
            )
          : null;

      for (let i = 0; i < num; i++) {
        const p = solidPts[ptIdx++];
        const base = {
          id: nextId++,
          type,
          x: p.x,
          y: p.y,
          vx: type === "tofu" ? randRange(-3, 3) : type === "beef" ? randRange(-2.5, 2.5) : randRange(-4, 4),
          vy: type === "tofu" ? randRange(-3, 3) : type === "beef" ? randRange(-2.5, 2.5) : randRange(-4, 4),
          angle:
            type === "tofu"
              ? randRange(-0.25, 0.25)
              : type === "shiitake" || type === "negi" || type === "nira" || type === "beef" || type === "shungiku"
              ? randRange(-0.4, 0.4)
              : randRange(0, Math.PI * 2),
          state: "pot",
          bowlId: null,
          scale: 1,
          bobPhase: randRange(0, Math.PI * 2),
        };
        if (type === "tofu") {
          base.stress = 0;
          base.broken = false;
          base.wobbleOffset = 0;
        }
        if (type === "beef") {
          base.cookTime = beefOffsets ? beefOffsets[i] : 0;
          base.doneness = getBeefDoneness(base, mode.id);
        }
        items.push(base);
      }
    }

    // 3. アク（灰汁）鍋の表面にふわふわ浮く
    const akuPts = scatteredPositions(counts.aku, 0.68, 48);
    for (let i = 0; i < counts.aku; i++) {
      const p = akuPts[i];
      items.push({
        id: nextId++,
        type: "aku",
        x: p.x,
        y: p.y,
        vx: randRange(-9, 9),
        vy: randRange(-9, 9),
        angle: randRange(0, Math.PI * 2),
        state: "pot",
        bowlId: null,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // 湯気＆グツグツ泡の初期生成
    steamParticles = [];
    const steamCount = mode.colors.steamCount || 10;
    for (let i = 0; i < steamCount; i++) {
      steamParticles.push(createSteamParticle(true));
    }
    brothBubbles = [];
    for (let i = 0; i < 14; i++) {
      brothBubbles.push(createBrothBubble(true));
    }

    resetPointerDrag();

    if (startImmediately) {
      setGameState("playing");
      startOverlay.classList.add("hidden");
      resultModal.classList.add("hidden");
      SFX.playStart();
    } else {
      setGameState("title");
    }
  }

  function setGameState(nextState) {
    gameState = nextState;
    if (bottomBar) {
      bottomBar.classList.toggle("hidden", gameState !== "playing");
    }
    resizeCanvas();
  }

  function hasAnyServed() {
    return bowls.some(
      (b) =>
        b.soup > 0.01 ||
        b.akuCount > 0 ||
        Object.values(b.counts).some((cnt) => cnt > 0)
    );
  }

  function createSteamParticle(randomLife = false) {
    const p = randomPointInPot(0.75);
    return {
      x: p.x,
      y: p.y,
      vy: randRange(-26, -42),
      vx: randRange(-8, 8),
      r: randRange(12, 24),
      life: randomLife ? Math.random() : 0,
      speed: randRange(0.45, 0.75),
    };
  }

  function createBrothBubble(randomLife = false) {
    const p = randomPointInPot(0.85);
    return {
      x: p.x,
      y: p.y,
      r: randRange(2.5, 6.5),
      life: randomLife ? Math.random() : 0,
      speed: randRange(0.9, 1.8),
    };
  }

  function resetPointerDrag() {
    pointer.active = false;
    pointer.id = null;
    pointer.grabbedItem = null;
    pointer.frameDist = 0;
    pointer.smoothedSpeed = 0;
    pointer.ladle.dipping = false;
    pointer.ladle.carrying = false;
    pointer.ladle.radius = CFG.ladle.minRadius;
    pointer.ladle.soupAmount = 0;
    pointer.ladle.capturedItems = [];
  }

  // =========================================================
  // トースト・パーティクル演出
  // =========================================================
  function showToast(text, kind = "warn") {
    const el = document.createElement("div");
    el.className = `toast-msg ${kind}`;
    el.textContent = text;
    toastLayer.appendChild(el);
    while (toastLayer.children.length > 3) {
      toastLayer.removeChild(toastLayer.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1300);
  }

  function addFloatingText(x, y, text, color = "#fff", size = 14) {
    floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 1.0,
    });
  }

  function spawnBurst(x, y, color, count = 10, maxSpeed = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = randRange(25, maxSpeed);
      fxParticles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: randRange(2.5, 5.5),
        color,
        life: 1.0,
        decay: randRange(1.6, 2.6),
      });
    }
  }

  function setMemberSpeech(bowl, text, duration = 1.5) {
    bowl.speech = text;
    bowl.speechTimer = duration;
  }

  // =========================================================
  // 道具切替
  // =========================================================
  function setTool(toolName, playSound = true) {
    if (currentTool === toolName) return;
    // ドラッグ中に切替えた場合は掴んでいる具材を鍋に戻す
    cancelActiveHoldToPot();
    currentTool = toolName;
    btnChopsticks.classList.toggle("active", toolName === "chopsticks");
    btnLadle.classList.toggle("active", toolName === "ladle");
    if (playSound) {
      SFX.playSwitch(toolName === "ladle");
    }
  }

  function toggleTool() {
    setTool(currentTool === "chopsticks" ? "ladle" : "chopsticks", true);
  }

  function cancelActiveHoldToPot() {
    if (pointer.grabbedItem) {
      returnItemToPot(pointer.grabbedItem);
      pointer.grabbedItem = null;
    }
    if (pointer.ladle.capturedItems.length > 0) {
      pointer.ladle.capturedItems.forEach((it) => returnItemToPot(it));
    }
    pointer.ladle.dipping = false;
    pointer.ladle.carrying = false;
    pointer.ladle.soupAmount = 0;
    pointer.ladle.capturedItems = [];
  }

  function returnItemToPot(item) {
    item.state = "pot";
    const dx = item.x - POT.x;
    const dy = item.y - POT.y;
    const d = Math.hypot(dx, dy);
    if (d > POT.innerR * 0.82) {
      const targetR = POT.innerR * 0.65;
      const ang = d > 0.01 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
      item.x = POT.x + Math.cos(ang) * targetR;
      item.y = POT.y + Math.sin(ang) * targetR;
    }
    if (item.type === "tofu") {
      item.wobbleOffset = 0;
    }
  }

  // =========================================================
  // ポインター操作（箸＆お玉）
  // =========================================================
  function isInsidePot(x, y, margin = 6) {
    return Math.hypot(x - POT.x, y - POT.y) <= POT.innerR + margin;
  }

  function findBowlAt(x, y, extraRadius = 18) {
    let best = null;
    let bestDist = Infinity;
    for (const b of bowls) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d <= b.r + extraRadius && d < bestDist) {
        best = b;
        bestDist = d;
      }
    }
    return best;
  }

  function isAtTrashPlate(x, y, extraRadius = 20) {
    return Math.hypot(x - TRASH_PLATE.x, y - TRASH_PLATE.y) <= TRASH_PLATE.r + extraRadius;
  }

  function isCoveredByCover(hiddenItem) {
    const coverType = getModeCfg().ingredients.coverType;
    if (!coverType) return false;
    for (const it of items) {
      if (it.type === coverType && it.state === "pot") {
        const d = Math.hypot(hiddenItem.x - it.x, hiddenItem.y - it.y);
        if (d < 21) {
          return true;
        }
      }
    }
    return false;
  }

  function updateSubmergedMeats() {
    const hiddenType = getModeCfg().ingredients.hiddenType;
    if (!hiddenType) return;
    for (const it of items) {
      if (it.type === hiddenType && it.state === "pot") {
        it.submerged = isCoveredByCover(it);
      }
    }
  }

  function onPointerDown(e) {
    // 右クリックはPC向け道具ショートカット切替
    if (e.button === 2) {
      e.preventDefault();
      if (gameState === "playing") toggleTool();
      return;
    }
    if (gameState !== "playing") return;
    if (pointer.active) return;

    SFX.init();
    const pos = clientToVirtual(e.clientX, e.clientY);
    pointer.active = true;
    pointer.id = e.pointerId;
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.frameDist = 0;
    pointer.smoothedSpeed = 0;

    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    }

    if (currentTool === "chopsticks") {
      handleChopsticksDown(pos.x, pos.y);
    } else {
      handleLadleDown(pos.x, pos.y);
    }
  }

  function handleChopsticksDown(x, y) {
    if (!isInsidePot(x, y, 16)) return;

    const mode = getModeCfg();
    const coverType = mode.ingredients.coverType;
    const hiddenType = mode.ingredients.hiddenType;

    // 鍋の中で重なっているカバー具材（白菜／キムチ）があるか確認（沈んだ肉より上を優先して掴む）
    let coveringItem = null;
    let coveringDist = Infinity;
    if (coverType) {
      for (const it of items) {
        if (it.state === "pot" && it.type === coverType) {
          const d = Math.hypot(x - it.x, y - it.y);
          if (d <= ITEM_META[coverType].grabRadius + 6 && d < coveringDist) {
            coveringDist = d;
            coveringItem = it;
          }
        }
      }
    }

    // 箸で掴める固形具材を探す
    let bestItem = null;
    let bestScore = Infinity;
    const allSolids = getAllSolidTypes(mode);
    const grabOrder = coverType
      ? [coverType, ...allSolids.filter((t) => t !== coverType)]
      : allSolids;

    for (const it of items) {
      if (it.state !== "pot") continue;
      if (!grabOrder.includes(it.type)) continue;
      const meta = ITEM_META[it.type];
      const d = Math.hypot(x - it.x, y - it.y);
      if (d <= meta.grabRadius + 8) {
        // カバー具材の下に沈んでいる肉は、上に被さっている具材が指の下にある間はカバーを優先
        if (hiddenType && it.type === hiddenType && it.submerged && coveringItem && coveringDist < 24) {
          continue;
        }
        // 表面にあるカバー具材は少し掴みやすく優先補正
        const effectiveDist = coverType && it.type === coverType ? d - 3 : d;
        if (effectiveDist < bestScore) {
          bestScore = effectiveDist;
          bestItem = it;
        }
      }
    }

    if (bestItem) {
      bestItem.state = "grabbed";
      bestItem.submerged = false;
      bestItem.coveringMeatId = null;
      bestItem.x = x;
      bestItem.y = y;
      pointer.grabbedItem = bestItem;
      updateSubmergedMeats();
      if (bestItem.type === coverType) {
        SFX.playLeafSlide();
      } else {
        SFX.playPickChopsticks();
      }
      return;
    }

    // アクや細具材を箸で突いた場合のガイド
    for (const it of items) {
      if (it.state !== "pot") continue;
      if (it.type === "aku" || it.type === "fine") {
        if (Math.hypot(x - it.x, y - it.y) <= 22) {
          SFX.playReject();
          addFloatingText(
            it.x,
            it.y - 14,
            it.type === "aku" ? "アクはお玉で！🥄" : "お玉ですくおう🥄",
            "#ffe066",
            12
          );
          break;
        }
      }
    }
  }

  function handleLadleDown(x, y) {
    if (!isInsidePot(x, y, 10)) return;
    pointer.ladle.dipping = true;
    pointer.ladle.carrying = true;
    pointer.ladle.radius = CFG.ladle.minRadius;
    pointer.ladle.soupAmount = CFG.ladle.minSoupPerScoop;
    pointer.ladle.capturedItems = [];
    SFX.playSplash(false);
    suckItemsIntoLadle(x, y);
  }

  function suckItemsIntoLadle(x, y) {
    const ladle = pointer.ladle;
    const isGreedy = ladle.radius >= CFG.ladle.greedyRadiusThreshold;

    for (const it of items) {
      if (it.state !== "pot") continue;
      if (ladle.capturedItems.length >= 9) break;

      const d = Math.hypot(it.x - x, it.y - y);

      if (it.type === "aku" || it.type === "fine") {
        if (d <= ladle.radius + 4) {
          it.state = "ladle";
          it.ladleOffX = randRange(-ladle.radius * 0.38, ladle.radius * 0.38);
          it.ladleOffY = randRange(-ladle.radius * 0.38, ladle.radius * 0.38);
          ladle.capturedItems.push(it);
        }
      } else if (isGreedy && !it.submerged) {
        // 欲張ってお玉を大きく広げすぎると、周囲の肉・豆腐等の固形具材まで混ざってしまう！
        if (d <= ladle.radius * 0.84) {
          it.state = "ladle";
          it.ladleOffX = randRange(-ladle.radius * 0.3, ladle.radius * 0.3);
          it.ladleOffY = randRange(-ladle.radius * 0.3, ladle.radius * 0.3);
          ladle.capturedItems.push(it);
          addFloatingText(x, y - 26, `${ITEM_META[it.type].label}混入！`, "#ffa94d", 12);
        }
      }
    }
  }

  function onPointerMove(e) {
    if (!pointer.active || e.pointerId !== pointer.id) return;
    if (gameState !== "playing") return;

    const pos = clientToVirtual(e.clientX, e.clientY);
    pointer.frameDist += Math.hypot(pos.x - pointer.x, pos.y - pointer.y);
    pointer.x = pos.x;
    pointer.y = pos.y;

    if (currentTool === "chopsticks") {
      if (pointer.grabbedItem) {
        pointer.grabbedItem.x = pos.x;
        pointer.grabbedItem.y = pos.y;
      }
    } else if (currentTool === "ladle" && pointer.ladle.carrying) {
      if (isInsidePot(pos.x, pos.y, -4)) {
        pointer.ladle.dipping = true;
        suckItemsIntoLadle(pos.x, pos.y);
      } else {
        pointer.ladle.dipping = false;
      }
      // お玉の中身を追従させる
      for (const it of pointer.ladle.capturedItems) {
        it.x = pos.x + (it.ladleOffX || 0);
        it.y = pos.y + (it.ladleOffY || 0);
      }
    }
  }

  function onPointerUp(e) {
    if (!pointer.active || e.pointerId !== pointer.id) return;

    const pos = clientToVirtual(e.clientX, e.clientY);
    pointer.frameDist += Math.hypot(pos.x - pointer.x, pos.y - pointer.y);
    pointer.x = pos.x;
    pointer.y = pos.y;

    if (gameState === "playing") {
      if (currentTool === "chopsticks") {
        handleChopsticksUp(pos.x, pos.y);
      } else {
        handleLadleUp(pos.x, pos.y);
      }
      checkReadyOrAutoFinish();
    }

    resetPointerDrag();
  }

  function handleChopsticksUp(x, y) {
    const item = pointer.grabbedItem;
    if (!item) return;

    const targetBowl = findBowlAt(x, y, 20);
    if (targetBowl) {
      placeItemIntoBowl(item, targetBowl);
      SFX.playDropPlate(ITEM_META[item.type].category === "major");
    } else {
      // 小皿以外の場所（鍋の中・机）で離したら鍋へ（白菜・キムチを横にどかす操作もここで成立）
      if (isAtTrashPlate(x, y, 14)) {
        addFloatingText(TRASH_PLATE.x, TRASH_PLATE.y - 26, "ここはアク捨て皿！", "#ffd43b", 12);
      }
      returnItemToPot(item);
      SFX.playSplash(false);
    }
    updateSubmergedMeats();
  }

  function handleLadleUp(x, y) {
    const ladle = pointer.ladle;
    if (!ladle.carrying) return;
    const mode = getModeCfg();

    const targetBowl = findBowlAt(x, y, 22);
    if (targetBowl) {
      // 小皿にスープと中身を注ぐ！
      targetBowl.soup += ladle.soupAmount;
      targetBowl.bounce = 1.0;
      potSoupRemaining = Math.max(1.2, potSoupRemaining - ladle.soupAmount * 0.55);
      SFX.playSplash(true);
      spawnBurst(targetBowl.x, targetBowl.y, mode.colors.splashParticle, 8, 85);

      let akuMixed = 0;
      for (const it of ladle.capturedItems) {
        if (it.type === "aku") {
          it.state = "bowl";
          it.bowlId = targetBowl.id;
          placeCoordsInBowl(it, targetBowl);
          targetBowl.akuCount += 1;
          akuMixed += 1;
        } else {
          placeItemIntoBowl(it, targetBowl);
        }
      }

      if (akuMixed > 0) {
        // アク混入で大惨事演出！
        SFX.playBadAlert();
        shakeTime = 0.45;
        shakePower = 11;
        dangerFlashAlpha = 0.65;
        setMemberSpeech(targetBowl, "アク入った！？🤢", 2.2);
        showToast(`😱 ${targetBowl.name}の皿にアク混入！(-25%)`, "bad");
        spawnBurst(targetBowl.x, targetBowl.y, "#862e9c", 14, 130);
      } else if (isKimchiMode()) {
        // キムチ鍋：耐性と適量に応じた注ぎ瞬間リアクションで学習させる
        const range = getSoupTargetRange(targetBowl);
        const tol = targetBowl.spiceTolerance;
        if (tol === 1) {
          if (targetBowl.soup > range.max) {
            setMemberSpeech(targetBowl, "辛い！🥵", 2.0);
            spawnBurst(targetBowl.x, targetBowl.y, "#ff6b6b", 10, 95);
            SFX.playReject();
          } else if (targetBowl.soup >= range.min) {
            setMemberSpeech(targetBowl, "ちょうどいい辛さ😊", 1.4);
          } else {
            setMemberSpeech(targetBowl, "もう少しだけ…🥄", 1.2);
          }
        } else if (tol === 2) {
          if (targetBowl.soup > range.max) {
            setMemberSpeech(targetBowl, "ちょっと辛すぎ！🥵", 1.8);
            SFX.playReject();
          } else if (targetBowl.soup >= range.min) {
            setMemberSpeech(targetBowl, "旨辛ちょうどいい😋", 1.4);
          } else {
            setMemberSpeech(targetBowl, "もうちょい汁ほしいな", 1.2);
          }
        } else {
          // tol === 3（好き）
          if (targetBowl.soup > range.max) {
            setMemberSpeech(targetBowl, "汁あふれる〜💦", 1.5);
          } else if (targetBowl.soup >= range.min) {
            setMemberSpeech(targetBowl, "この辛さ！🌶️", 1.8);
            spawnBurst(targetBowl.x, targetBowl.y, "#ffd43b", 10, 95);
          } else {
            setMemberSpeech(targetBowl, "もっと辛いのちょうだい🌶️", 1.4);
          }
        }
      } else if (isSukiyakiMode()) {
        if (targetBowl.soup > 1.4) {
          setMemberSpeech(targetBowl, "割り下たっぷり💦", 1.3);
        } else {
          setMemberSpeech(targetBowl, "割り下じゅわ〜✨", 1.1);
        }
      } else if (targetBowl.soup > 1.75) {
        setMemberSpeech(targetBowl, "汁タプタプ…💦", 1.4);
      } else {
        setMemberSpeech(targetBowl, "しみわたる〜🍵", 1.1);
      }
      return;
    }

    if (isAtTrashPlate(x, y, 24)) {
      // アク捨て皿へ注いだ！
      let akuCleaned = 0;
      let wastedFood = 0;

      for (const it of ladle.capturedItems) {
        it.state = "disposed";
        it.x = TRASH_PLATE.x + randRange(-14, 14);
        it.y = TRASH_PLATE.y + randRange(-14, 14);
        if (it.type === "aku") {
          akuCleaned += 1;
          disposedAkuCount += 1;
        } else if (it.type !== "fine") {
          wastedFood += 1;
        }
      }

      if (akuCleaned > 0) {
        SFX.playSparkle();
        spawnBurst(TRASH_PLATE.x, TRASH_PLATE.y, "#ffd43b", 16, 125);
        addFloatingText(TRASH_PLATE.x - 10, TRASH_PLATE.y - 30, `✨アク除去 +${akuCleaned}`, "#ffe066", 14);
        showToast("✨ アク捨てナイス！（平和度＆スコアUP）", "good");
      } else {
        SFX.playSplash(true);
      }

      if (wastedFood > 0) {
        SFX.playBadAlert();
        showToast("💦 あっ！具材まで一緒に捨てちゃった！", "warn");
      }
      return;
    }

    // それ以外（鍋の上など）なら鍋に戻す
    for (const it of ladle.capturedItems) {
      returnItemToPot(it);
    }
    SFX.playSplash(false);
  }

  function placeCoordsInBowl(item, bowl) {
    const r = randRange(4, bowl.r * 0.52);
    const a = randRange(0, Math.PI * 2);
    item.x = bowl.x + Math.cos(a) * r;
    item.y = bowl.y + Math.sin(a) * r;
  }

  function placeItemIntoBowl(item, bowl) {
    item.state = "bowl";
    item.bowlId = bowl.id;
    item.scale = 1.42; // ポヨン演出開始スケール
    if (item.type === "tofu") {
      item.wobbleOffset = 0;
      if (item.broken) {
        bowl.brokenTofuInBowl += 1;
      }
    }
    if (item.type === "beef") {
      item.doneness = getBeefDoneness(item);
      if (bowl.beefDoneness && item.doneness in bowl.beefDoneness) {
        bowl.beefDoneness[item.doneness] += 1;
      }
    }

    // 皿の中で見やすい位置に配置
    const typeAngleMap = {
      meat: -2.2,
      shrimp: -0.7,
      hakusai: -1.45,
      tofu: 0.8,
      tsumire: 2.2,
      shiitake: 3.0,
      pork: -2.2,
      kimchi: -0.7,
      nira: -1.45,
      enoki: 2.2,
      negi: 3.0,
      beef: -1.9,
      shungiku: -0.6,
      fine: randRange(0, Math.PI * 2),
    };
    const baseAngle = typeAngleMap[item.type] ?? randRange(0, Math.PI * 2);
    const countSoFar = bowl.counts[item.type] || 0;
    const rad = item.type === "fine" ? randRange(4, 20) : Math.min(22, 12 + countSoFar * 6);
    const jitter = randRange(-0.35, 0.35);
    item.x = bowl.x + Math.cos(baseAngle + jitter) * rad;
    item.y = bowl.y + Math.sin(baseAngle + jitter) * rad;

    bowl.counts[item.type] = (bowl.counts[item.type] || 0) + 1;
    bowl.bounce = 1.0;

    // メンバーのリアクション吹き出し
    if (item.type === "tofu" && item.broken) {
      setMemberSpeech(bowl, "豆腐ボロボロ…😐", 1.5);
    } else if (item.type === "meat") {
      if (bowl.counts.meat >= 2) {
        setMemberSpeech(bowl, "肉2枚目！？🤤", 1.5);
        // 肉0枚のメンバーが怒り出す演出
        bowls.forEach((other) => {
          if (other.id !== bowl.id && other.counts.meat === 0) {
            setMemberSpeech(other, "おい肉の偏り！😠", 1.7);
          }
        });
      } else {
        setMemberSpeech(bowl, "お肉キタ！✨", 1.2);
      }
    } else if (item.type === "shrimp") {
      if (bowl.counts.shrimp >= 2) {
        setMemberSpeech(bowl, "エビ独占！🦐", 1.4);
      } else {
        setMemberSpeech(bowl, "エビだ〜！😊", 1.1);
      }
    } else if (item.type === "hakusai" && bowl.counts.hakusai === 1) {
      setMemberSpeech(bowl, "白菜しみてる🥬", 1.0);
    } else if (item.type === "pork") {
      if (bowl.counts.pork >= 2) {
        setMemberSpeech(bowl, "豚バラ2枚目！？🤤", 1.5);
        bowls.forEach((other) => {
          if (other.id !== bowl.id && other.counts.pork === 0) {
            setMemberSpeech(other, "おい豚バラの偏り！😠", 1.7);
          }
        });
      } else {
        setMemberSpeech(bowl, "豚バラキタ！✨", 1.2);
      }
    } else if (item.type === "kimchi") {
      if (bowl.counts.kimchi >= 2) {
        setMemberSpeech(bowl, "キムチ独占！🔥", 1.4);
        bowls.forEach((other) => {
          if (other.id !== bowl.id && other.counts.kimchi === 0) {
            setMemberSpeech(other, "キムチないんだが！😠", 1.6);
          }
        });
      } else {
        setMemberSpeech(bowl, "キムチうまそ！🌶️", 1.1);
      }
    } else if (item.type === "nira" && bowl.counts.nira === 1) {
      setMemberSpeech(bowl, "ニラいい香り🌿", 1.0);
    } else if (item.type === "beef") {
      if (item.doneness === "raw") {
        setMemberSpeech(bowl, "まだ赤いよ！？😱", 1.7);
        SFX.playReject();
        spawnBurst(bowl.x, bowl.y, "#ff4d5a", 8, 85);
        addFloatingText(bowl.x, bowl.y - 24, "生焼け！", "#ff8787", 13);
      } else if (item.doneness === "overcooked") {
        setMemberSpeech(bowl, "肉カタッ…😬", 1.7);
        SFX.playReject();
        spawnBurst(bowl.x, bowl.y, "#6e4736", 8, 80);
        addFloatingText(bowl.x, bowl.y - 24, "固い！", "#e2cfc3", 13);
      } else {
        // ちょうど段階（高評価）
        spawnBurst(bowl.x, bowl.y, "#ffd43b", 10, 95);
        addFloatingText(bowl.x, bowl.y - 24, "✨食べ頃！", "#ffe066", 13);
        if (bowl.counts.beef >= 3) {
          setMemberSpeech(bowl, "肉3枚目！？🤤", 1.5);
          bowls.forEach((other) => {
            if (other.id !== bowl.id && (other.counts.beef || 0) === 0) {
              setMemberSpeech(other, "おい牛肉の偏り！😠", 1.7);
            }
          });
        } else if (bowl.counts.beef === 2) {
          setMemberSpeech(bowl, "極上2枚目！🤤", 1.4);
        } else {
          setMemberSpeech(bowl, "今が食べ頃！✨", 1.3);
        }
      }
    } else if (item.type === "shungiku" && bowl.counts.shungiku === 1) {
      setMemberSpeech(bowl, "春菊いい香り🌿", 1.0);
    }
  }

  function checkReadyOrAutoFinish() {
    // 誰かの小皿に1つでも具材またはスープが入ったら完了ボタンを有効化
    finishBtn.disabled = !hasAnyServed();

    const solidTypes = getAllSolidTypes();
    const remainingMainSolids = items.filter(
      (it) => it.state === "pot" && solidTypes.includes(it.type)
    ).length;

    const remainingAllPot = items.filter((it) => it.state === "pot").length;
    // 寄せ鍋：従来通り全員0.2杯以上／キムチ鍋：全員が適量下限以上／すき焼き：割り下は少量のため必須にしない
    const allHaveSoup = isKimchiMode()
      ? bowls.every((b) => b.soup >= getSoupTargetRange(b).min)
      : isSukiyakiMode()
      ? true
      : bowls.every((b) => b.soup >= 0.2);

    // 固形具材をすべて配り終えたら完了ボタンを光らせる
    if (!finishBtn.disabled && remainingMainSolids === 0) {
      finishBtn.classList.add("ready-glow");
    } else {
      finishBtn.classList.remove("ready-glow");
    }

    // 鍋の具材・細具材・アクすべて0個 ＆ 全員にスープが入ったら自動で気持ちよくフィニッシュ！
    if (remainingAllPot === 0 && allHaveSoup && autoFinishTimer === 0) {
      autoFinishTimer = 0.32;
    }
  }

  // =========================================================
  // 毎フレーム更新処理
  // =========================================================
  function update(dt) {
    const coverType = getModeCfg().ingredients.coverType;

    // 湯気アニメーション（タイトル中も常時グツグツ動かす）
    for (const s of steamParticles) {
      s.life += dt * s.speed;
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(s.life * 5) * 8) * dt;
      if (s.life >= 1) {
        Object.assign(s, createSteamParticle(false));
      }
    }

    // 鍋のグツグツ泡
    for (const b of brothBubbles) {
      b.life += dt * b.speed;
      if (b.life >= 1) {
        Object.assign(b, createBrothBubble(false));
      }
    }

    // エフェクトパーティクル＆テキスト
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * p.decay;
      if (p.life <= 0) fxParticles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt * 1.15;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // 鍋の中の具材のゆらゆら漂い
    for (const it of items) {
      it.bobPhase += dt * 2.6;
      if (it.state === "pot") {
        if (coverType && it.type === coverType && it.coveringMeatId) {
          const targetMeat = items.find((m) => m.id === it.coveringMeatId && m.state === "pot");
          if (targetMeat) {
            it.x = targetMeat.x + it.coverOffX;
            it.y = targetMeat.y + it.coverOffY;
            continue;
          } else {
            it.coveringMeatId = null;
          }
        }
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        const dx = it.x - POT.x;
        const dy = it.y - POT.y;
        const d = Math.hypot(dx, dy);
        const maxR = POT.innerR * (it.type === "fine" ? 0.86 : 0.78);
        if (d > maxR) {
          const nx = dx / d;
          const ny = dy / d;
          it.x = POT.x + nx * maxR;
          it.y = POT.y + ny * maxR;
          it.vx = -it.vx * 0.8 + randRange(-3, 3);
          it.vy = -it.vy * 0.8 + randRange(-3, 3);
        }
      } else if (it.state === "bowl") {
        // 小皿に落ちた時のポヨンバウンス収束
        if (it.scale > 1.001) {
          it.scale += (1.0 - it.scale) * Math.min(1, dt * 14);
        } else {
          it.scale = 1.0;
        }
      }
    }

    updateSubmergedMeats();

    if (gameState !== "playing") return;

    // タイマー進行
    elapsedSec += dt;
    timerText.textContent = elapsedSec.toFixed(2).padStart(5, "0");

    // すき焼きモード：鍋の中の牛肉の火入れ進行（生→ちょうど→固い）
    if (isSukiyakiMode()) {
      for (const it of items) {
        if (it.type === "beef" && it.state === "pot") {
          const prev = it.doneness;
          it.cookTime = (it.cookTime || 0) + dt;
          const next = getBeefDoneness(it);
          if (next !== prev) {
            it.doneness = next;
            if (next === "perfect") {
              spawnBurst(it.x, it.y, "#ffe066", 6, 45);
            } else if (next === "overcooked") {
              spawnBurst(it.x, it.y, "#5c3422", 6, 40);
            }
          }
        }
      }
    }

    // 自動完了カウントダウン
    if (autoFinishTimer > 0) {
      autoFinishTimer -= dt;
      if (autoFinishTimer <= 0) {
        finishGame();
        return;
      }
    }

    // 小皿バウンス＆吹き出しタイマー
    for (const b of bowls) {
      if (b.bounce > 0) {
        b.bounce = Math.max(0, b.bounce - dt * 4.5);
      }
      if (b.speechTimer > 0) {
        b.speechTimer = Math.max(0, b.speechTimer - dt);
      }
    }

    // 画面シェイク減衰
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }
    if (dangerFlashAlpha > 0) {
      dangerFlashAlpha = Math.max(0, dangerFlashAlpha - dt * 1.8);
    }

    // ポインター速度（60Hz/120Hz非依存の平滑化）＆豆腐の崩壊判定
    const rawSpeed = dt > 0.002 ? pointer.frameDist / dt : 0;
    pointer.frameDist = 0;
    pointer.smoothedSpeed += (rawSpeed - pointer.smoothedSpeed) * Math.min(1, dt * 18);

    if (
      pointer.active &&
      currentTool === "chopsticks" &&
      pointer.grabbedItem &&
      pointer.grabbedItem.type === "tofu" &&
      !pointer.grabbedItem.broken
    ) {
      const tofu = pointer.grabbedItem;
      const safe = CFG.tofu.safeSpeedPxPerSec;

      if (pointer.smoothedSpeed > safe) {
        const excessRatio = Math.min(3.2, (pointer.smoothedSpeed - safe) / safe);
        tofu.stress += excessRatio * CFG.tofu.stressGainRate * dt;
        tofu.wobbleOffset = Math.sin(performance.now() * 0.09) * (3.5 + tofu.stress * 6.5);
        SFX.playTofuWobble();

        if (tofu.stress >= CFG.tofu.breakThreshold) {
          // 豆腐崩壊「グシャッ！」
          tofu.broken = true;
          tofu.wobbleOffset = 0;
          SFX.playTofuCrush();
          shakeTime = 0.22;
          shakePower = 5;
          spawnBurst(tofu.x, tofu.y, "#fff9db", 16, 130);
          addFloatingText(tofu.x, tofu.y - 22, "グシャッ！💔", "#ffec99", 16);
          showToast("⬜ 豆腐が速すぎて崩れた！(-10%)", "warn");
        }
      } else {
        tofu.stress = Math.max(0, tofu.stress - CFG.tofu.stressDecayRate * dt);
        tofu.wobbleOffset = tofu.stress > 0.15 ? Math.sin(performance.now() * 0.07) * (tofu.stress * 4) : 0;
      }
    }

    // お玉で鍋の中をドラッグ中：お玉サイズ＆スープ量が拡大（欲張り判定）
    if (pointer.active && currentTool === "ladle" && pointer.ladle.carrying && pointer.ladle.dipping) {
      pointer.ladle.radius = Math.min(
        CFG.ladle.maxRadius,
        pointer.ladle.radius + CFG.ladle.growRatePerSec * dt
      );
      const ratio =
        (pointer.ladle.radius - CFG.ladle.minRadius) /
        Math.max(1, CFG.ladle.maxRadius - CFG.ladle.minRadius);
      pointer.ladle.soupAmount =
        CFG.ladle.minSoupPerScoop +
        ratio * (CFG.ladle.soupPerFullLadle - CFG.ladle.minSoupPerScoop);
      suckItemsIntoLadle(pointer.x, pointer.y);
    }
  }

  // =========================================================
  // メンバーのリアルタイム表情判定
  // =========================================================
  function getMemberMood(bowl) {
    if (bowl.akuCount > 0) return "sick"; // アク混入で青ざめ

    const mode = getModeCfg();

    if (isSukiyakiMode()) {
      const maxBeef = Math.max(...bowls.map((b) => b.counts.beef || 0));
      const beefInPot = items.filter((it) => it.state === "pot" && it.type === "beef").length;
      const myBeef = bowl.counts.beef || 0;
      if ((maxBeef >= 3 && myBeef === 0) || (beefInPot === 0 && maxBeef >= 1 && myBeef === 0)) {
        return "angry";
      }
      const badBeef = (bowl.beefDoneness.raw || 0) + (bowl.beefDoneness.overcooked || 0);
      if (badBeef > 0 && (bowl.beefDoneness.perfect || 0) === 0) {
        return "unhappy";
      }
      if (bowl.brokenTofuInBowl > 0 && myBeef === 0) {
        return "unhappy";
      }
      const totalMain = getAllSolidTypes(mode).reduce((s, t) => s + (bowl.counts[t] || 0), 0);
      if ((bowl.beefDoneness.perfect || 0) >= 2 && badBeef === 0) {
        return "ecstatic";
      }
      if ((bowl.beefDoneness.perfect || 0) >= 1 || totalMain >= 2) {
        return "happy";
      }
      return "neutral";
    }

    const [majorA, majorB] = mode.ingredients.major;

    const maxA = Math.max(...bowls.map((b) => b.counts[majorA] || 0));
    const maxB = Math.max(...bowls.map((b) => b.counts[majorB] || 0));
    const aInPot = items.filter((it) => it.state === "pot" && it.type === majorA).length;
    const bInPot = items.filter((it) => it.state === "pot" && it.type === majorB).length;

    // 誰かが2個以上独占しているのに自分が0個、または配り終わったのに自分だけ0個なら激怒！
    if (
      (maxA >= 2 && (bowl.counts[majorA] || 0) === 0) ||
      (aInPot === 0 && maxA >= 1 && (bowl.counts[majorA] || 0) === 0) ||
      (maxB >= 2 && (bowl.counts[majorB] || 0) === 0) ||
      (bInPot === 0 && maxB >= 1 && (bowl.counts[majorB] || 0) === 0)
    ) {
      return "angry";
    }

    if (isKimchiMode()) {
      const range = getSoupTargetRange(bowl);
      // 弱い人に注ぎすぎ、または普通の人にかなり注ぎすぎたら「辛い！」顔
      if (
        (bowl.spiceTolerance === 1 && bowl.soup > range.max) ||
        (bowl.spiceTolerance === 2 && bowl.soup > range.max + 0.2)
      ) {
        return "spicyOver";
      }
      if (bowl.brokenTofuInBowl > 0 && (bowl.counts[majorA] || 0) === 0) {
        return "unhappy";
      }
      const totalMain = getAllSolidTypes(mode).reduce((s, t) => s + (bowl.counts[t] || 0), 0);
      const inRange = bowl.soup >= range.min && bowl.soup <= range.max;
      if ((bowl.counts[majorA] || 0) >= 1 && (bowl.counts[majorB] || 0) >= 1 && inRange) {
        return "ecstatic";
      }
      if (totalMain >= 2 || inRange) {
        return "happy";
      }
      return "neutral";
    }

    // 寄せ鍋（従来ロジックそのまま）
    if (bowl.brokenTofuInBowl > 0 && bowl.counts.meat === 0) {
      return "unhappy";
    }

    const totalMain =
      bowl.counts.meat +
      bowl.counts.shrimp +
      bowl.counts.tofu +
      bowl.counts.hakusai +
      bowl.counts.tsumire +
      bowl.counts.shiitake;

    if (bowl.counts.meat >= 1 && bowl.counts.shrimp >= 1 && bowl.soup >= 0.35) {
      return "ecstatic";
    }
    if (totalMain >= 2 || bowl.soup >= 0.4) {
      return "happy";
    }
    return "neutral";
  }

  // =========================================================
  // スコア＆平和度＆称号の計算ロジック
  // =========================================================
  function finishGame() {
    if (gameState === "result") return;
    cancelActiveHoldToPot();
    setGameState("result");

    const mode = getModeCfg();
    const SC = mode.scoring;
    const majorTypes = mode.ingredients.major;
    const normalTypes = mode.ingredients.normal;
    let peace = SC.basePeace;
    const tags = [];

    const diffOf = (key) => {
      const arr = bowls.map((b) => b.counts[key] || 0);
      return Math.max(...arr) - Math.min(...arr);
    };

    // 1. 重要具材の偏り（寄せ鍋：肉・エビ／キムチ鍋：豚バラ・キムチ）
    const majorDiffs = {};
    majorTypes.forEach((key) => {
      const d = diffOf(key);
      majorDiffs[key] = d;
      if (d > 0) {
        const p = d * SC.majorImbalancePenalty;
        peace -= p;
        tags.push({ text: `${ITEM_META[key].label}の偏り -${p}%`, good: false });
      }
    });

    // 2. 通常具材の偏り
    const normalDiffSum = normalTypes.reduce((sum, key) => sum + diffOf(key), 0);
    if (normalDiffSum > 0) {
      const p = normalDiffSum * SC.normalImbalancePenalty;
      peace -= p;
      tags.push({ text: `通常具材の偏り -${p}%`, good: false });
    }

    // 3. 細かい具材の偏り
    const fineDiff = diffOf("fine");
    if (fineDiff > 1) {
      const p = Math.min(SC.fineImbalanceMaxPenalty, Math.round((fineDiff - 1) * SC.fineImbalancePenalty));
      if (p > 0) {
        peace -= p;
        tags.push({ text: `細具材の偏り -${p}%`, good: false });
      }
    }

    // 4. スープ判定（寄せ鍋：偏り＆汁なし／キムチ鍋：辛さ耐性に応じた適量ズレ減点に置換）
    const soups = bowls.map((b) => b.soup);
    const maxSoup = Math.max(...soups);
    const minSoup = Math.min(...soups);
    const soupDiff = maxSoup - minSoup;
    const emptySoupCount = bowls.filter((b) => b.soup < 0.15).length;
    let soupTargetPenalty = 0;
    let totalSoupDeviation = 0;

    if (isKimchiMode()) {
      bowls.forEach((b) => {
        const st = getKimchiSoupStatus(b);
        if (st && st.deviation > 0) {
          totalSoupDeviation += st.deviation;
        }
      });
      if (totalSoupDeviation > 0) {
        soupTargetPenalty = Math.min(
          SC.soupTargetMaxPenalty,
          Math.max(1, Math.round(totalSoupDeviation * SC.soupTargetPenaltyPerCup))
        );
        peace -= soupTargetPenalty;
        tags.push({ text: `辛さ(スープ)適量ズレ -${soupTargetPenalty}%`, good: false });
      }
    } else if (isSukiyakiMode()) {
      // すき焼き：割り下は少量のためスープ配分の比重を抑える（空皿減点なし・大きな偏りのみ軽く減点）
      const threshold = SC.soupImbalanceThreshold ?? 0.75;
      if (soupDiff >= threshold) {
        const p = Math.min(
          SC.soupImbalanceMaxPenalty,
          Math.round((soupDiff - 0.5) * SC.soupImbalancePenalty)
        );
        if (p > 0) {
          peace -= p;
          tags.push({ text: `割り下の偏り -${p}%`, good: false });
        }
      }
    } else {
      // 寄せ鍋：従来スコア式を完全維持
      if (soupDiff >= 0.35) {
        const p = Math.min(
          SC.soupImbalanceMaxPenalty,
          Math.round((soupDiff - 0.2) * SC.soupImbalancePenalty)
        );
        if (p > 0) {
          peace -= p;
          tags.push({ text: `スープ量の偏り -${p}%`, good: false });
        }
      }
      if (emptySoupCount > 0) {
        const p = emptySoupCount * SC.emptySoupPlatePenalty;
        peace -= p;
        tags.push({ text: `汁なし皿×${emptySoupCount} -${p}%`, good: false });
      }
    }

    // 5. 鍋に残した（またはアク捨て皿に誤廃棄した）未配分具材の減点
    const unservedMajor = items.filter(
      (it) => it.state !== "bowl" && majorTypes.includes(it.type)
    ).length;
    const unservedNormal = items.filter(
      (it) => it.state !== "bowl" && normalTypes.includes(it.type)
    ).length;
    const unservedFine = items.filter((it) => it.state === "pot" && it.type === "fine").length;

    const leftoverPenalty =
      unservedMajor * SC.leftoverMajorPenalty +
      unservedNormal * SC.leftoverNormalPenalty +
      unservedFine * SC.leftoverFinePenalty;
    if (leftoverPenalty > 0) {
      peace -= leftoverPenalty;
      tags.push({ text: `取り分け残し -${leftoverPenalty}%`, good: false });
    }

    // 6. 崩れた豆腐の減点
    const brokenTofuCount = items.filter((it) => it.type === "tofu" && it.broken).length;
    if (brokenTofuCount > 0) {
      const p = brokenTofuCount * SC.brokenTofuPenalty;
      peace -= p;
      tags.push({ text: `崩れ豆腐×${brokenTofuCount} -${p}%`, good: false });
    }

    // 7. アクを小皿に入れた減点
    const totalAkuInPlates = bowls.reduce((sum, b) => sum + b.akuCount, 0);
    if (totalAkuInPlates > 0) {
      const p = totalAkuInPlates * SC.akuInPlatePenalty;
      peace -= p;
      tags.push({ text: `アク混入×${totalAkuInPlates} -${p}%`, good: false });
    }

    // 7.5 すき焼き専用：牛肉の火入れ評価（生焼け・固い肉は減点、ちょうど段階は高評価ボーナス）
    const kimchiMode = isKimchiMode();
    const sukiyakiMode = isSukiyakiMode();
    let rawBeefCount = 0;
    let perfectBeefCount = 0;
    let overcookedBeefCount = 0;

    if (sukiyakiMode) {
      const servedBeefs = items.filter((it) => it.type === "beef" && it.state === "bowl");
      servedBeefs.forEach((it) => {
        if (it.doneness === "raw") rawBeefCount += 1;
        else if (it.doneness === "overcooked") overcookedBeefCount += 1;
        else perfectBeefCount += 1;
      });
      if (rawBeefCount > 0) {
        const p = rawBeefCount * SC.rawBeefPenalty;
        peace -= p;
        tags.push({ text: `生焼け×${rawBeefCount} -${p}%`, good: false });
      }
      if (overcookedBeefCount > 0) {
        const p = overcookedBeefCount * SC.overcookedBeefPenalty;
        peace -= p;
        tags.push({ text: `固くなった肉×${overcookedBeefCount} -${p}%`, good: false });
      }
      if (perfectBeefCount > 0) {
        tags.push({
          text: `🥩食べ頃牛肉×${perfectBeefCount} (+${perfectBeefCount * SC.perfectBeefScoreBonus}pt)`,
          good: true,
        });
      }
    }

    const hasAnyPenalty = tags.some((t) => !t.good);
    const hasSoupOutOfRange = kimchiMode && totalSoupDeviation > 1e-6;

    // 8. アク捨て成功ボーナス
    if (disposedAkuCount > 0) {
      const bonusPeace = disposedAkuCount * SC.akuDisposedPeaceBonus;
      peace += bonusPeace;
      tags.push({
        text: `✨アク除去×${disposedAkuCount} (+${disposedAkuCount * SC.akuDisposedScoreBonus}pt)`,
        good: true,
      });
    }

    // キムチ鍋・すき焼きモードでは、減点（またはスープ適量範囲外）がある場合にアクボーナスで100%へ戻らないよう上限99%に抑える
    const maxPeaceCap =
      (kimchiMode && (hasAnyPenalty || hasSoupOutOfRange)) || (sukiyakiMode && hasAnyPenalty)
        ? 99
        : 100;
    peace = Math.max(0, Math.min(maxPeaceCap, Math.round(peace)));

    const isPerfect = kimchiMode
      ? !hasAnyPenalty && !hasSoupOutOfRange && peace === 100
      : sukiyakiMode
      ? !hasAnyPenalty && peace === 100 && rawBeefCount === 0 && overcookedBeefCount === 0
      : tags.length === 0 || (tags.every((t) => t.good) && peace === 100);
    if (isPerfect) {
      tags.unshift({
        text: sukiyakiMode
          ? "🎉 完璧な火入れ＆取り分け！"
          : kimchiMode
          ? "🎉 辛さも具材もパーフェクト！"
          : "🎉 完全均等パーフェクト！",
        good: true,
      });
    }

    // 最終スコア計算（平和度 × タイムボーナス）
    // 平和度の重み指数により、速くても偏っていると伸びず、均等×爆速で爆発的に伸びる
    const clampedTime = Math.max(SC.minClampTimeSec, elapsedSec);
    const timeBonus = SC.baseTimeMultiplier * (SC.targetTimeSec / clampedTime);
    const peaceWeight = Math.pow(peace / 100, SC.peaceExponent - 1);
    const baseScore = Math.round(peace * peaceWeight * timeBonus);
    const akuBonusScore = peace > 0 ? disposedAkuCount * SC.akuDisposedScoreBonus : 0;
    const beefBonusScore =
      sukiyakiMode && peace > 0 ? perfectBeefCount * (SC.perfectBeefScoreBonus || 0) : 0;
    const finalScore = baseScore + akuBonusScore + beefBonusScore;

    // モード別ベストスコアの保存と更新
    const { bestScore, isNewBest } = saveBestScore(mode.id, finalScore);
    updateBestScoreDisplays();

    // 称号と結末メッセージの決定（一番インパクトの大きいトラブルを優先）
    const ending = kimchiMode
      ? determineKimchiEnding({
          peace,
          hasAnyPenalty,
          totalAkuInPlates,
          porkDiff: majorDiffs.pork || 0,
          kimchiDiff: majorDiffs.kimchi || 0,
          brokenTofuCount,
          soupTargetPenalty,
          totalSoupDeviation,
          hasSoupOutOfRange,
        })
      : sukiyakiMode
      ? determineSukiyakiEnding({
          peace,
          hasAnyPenalty,
          totalAkuInPlates,
          beefDiff: majorDiffs.beef || 0,
          brokenTofuCount,
          rawBeefCount,
          perfectBeefCount,
          overcookedBeefCount,
        })
      : determineEnding({
          peace,
          totalAkuInPlates,
          meatDiff: majorDiffs.meat || 0,
          shrimpDiff: majorDiffs.shrimp || 0,
          brokenTofuCount,
          soupDiff,
          maxSoup,
          minSoup,
          emptySoupCount,
        });

    lastResultSummary = {
      modeId: mode.id,
      modeName: mode.name,
      modeIcon: mode.icon,
      peace,
      timeStr: elapsedSec.toFixed(2),
      finalScore,
      bestScore,
      isNewBest,
      title: ending.title,
      message: ending.message,
    };

    SFX.playFanfare(peace);
    renderResultModal(lastResultSummary, tags);
  }

  function determineEnding(stats) {
    const {
      peace,
      totalAkuInPlates,
      meatDiff,
      shrimpDiff,
      brokenTofuCount,
      soupDiff,
      maxSoup,
      minSoup,
      emptySoupCount,
    } = stats;

    const meatZeroVictim = bowls.find((b) => b.counts.meat === 0);
    const shrimpZeroVictim = bowls.find((b) => b.counts.shrimp === 0);

    // 平和度95〜100% かつ重大トラブルなし
    if (
      peace >= 95 &&
      totalAkuInPlates === 0 &&
      !meatZeroVictim &&
      !shrimpZeroVictim
    ) {
      return {
        title: "『神の鍋奉行』",
        message: "全員が笑顔で締め雑炊へ突入しました！",
      };
    }

    // 各トラブルの深刻度スコアを算出して一番インパクトの大きい結末を採用
    const issues = [];

    if (totalAkuInPlates > 0) {
      const akuVictim = [...bowls].sort((a, b) => b.akuCount - a.akuCount)[0];
      issues.push({
        severity: totalAkuInPlates * 38,
        title: "『闇鍋パーティー』",
        message: `${akuVictim.name}がアクを食べてしまい空気が凍りつきました。`,
      });
    }

    if (meatDiff > 0 || shrimpDiff > 0 || meatZeroVictim || shrimpZeroVictim) {
      const victimMsg = meatZeroVictim
        ? `${meatZeroVictim.name}が肉を1枚も食べられず無言で帰宅しました。`
        : shrimpZeroVictim
        ? `${shrimpZeroVictim.name}がエビを1尾も食べられず無言で帰宅しました。`
        : `${[...bowls].sort((a, b) => a.counts.meat - b.counts.meat)[0].name}が肉の格差に気づき無言で帰宅しました。`;

      issues.push({
        severity:
          (meatZeroVictim ? 32 : 14) +
          meatDiff * 20 +
          shrimpDiff * 16,
        title: "『肉の恨みは恐ろしい』",
        message: victimMsg,
      });
    }

    if (brokenTofuCount >= 2) {
      issues.push({
        severity: brokenTofuCount * 17,
        title: "『粉々マエストロ』",
        message: "豆腐がすべて木綿くずになり、誰からも箸が伸びません。",
      });
    }

    if (soupDiff >= 0.65 || (maxSoup >= 0.55 && minSoup < 0.15)) {
      issues.push({
        severity: Math.round(soupDiff * 22 + emptySoupCount * 6),
        title: "『砂漠と海』",
        message: "1人の皿だけスープが溢れ、別の1人はパサパサです。",
      });
    }

    if (issues.length > 0) {
      issues.sort((a, b) => b.severity - a.severity);
      return {
        title: issues[0].title,
        message: issues[0].message,
      };
    }

    // 豆腐1個崩れのみの場合のフォローまたはそこそこ平和ルート
    if (brokenTofuCount === 1 && peace < 80) {
      return {
        title: "『粉々マエストロ』",
        message: "豆腐が木綿くずになり、微妙な空気が流れています。",
      };
    }

    return {
      title: "『まあまあ平和な鍋パ』",
      message: "微妙な空気を締めうどんで乗り切りました。",
    };
  }

  function determineKimchiEnding(stats) {
    const {
      peace,
      hasAnyPenalty,
      totalAkuInPlates,
      porkDiff,
      kimchiDiff,
      brokenTofuCount,
      soupTargetPenalty,
      hasSoupOutOfRange,
    } = stats;

    const porkZeroVictim = bowls.find((b) => (b.counts.pork || 0) === 0);
    const kimchiZeroVictim = bowls.find((b) => (b.counts.kimchi || 0) === 0);
    const hasSpiceMismatch = soupTargetPenalty > 0 || hasSoupOutOfRange;

    // 平和度100%（減点0・辛さズレなし・重大トラブルなし）
    if (
      peace === 100 &&
      !hasAnyPenalty &&
      totalAkuInPlates === 0 &&
      !porkZeroVictim &&
      !kimchiZeroVictim &&
      !hasSpiceMismatch
    ) {
      return {
        title: "『神のキムチ鍋奉行』",
        message: "全員の辛さ好みまで完璧！笑顔で完食しました！",
      };
    }

    const issues = [];

    if (totalAkuInPlates > 0) {
      const akuVictim = [...bowls].sort((a, b) => b.akuCount - a.akuCount)[0];
      issues.push({
        severity: totalAkuInPlates * 38,
        title: "『闇鍋パーティー』",
        message: `${akuVictim.name}がアクを食べてしまい空気が凍りつきました。`,
      });
    }

    if (porkDiff > 0 || kimchiDiff > 0 || porkZeroVictim || kimchiZeroVictim) {
      const victimMsg = porkZeroVictim
        ? `${porkZeroVictim.name}が豚バラを1枚も食べられず無言で帰宅しました。`
        : kimchiZeroVictim
        ? `${kimchiZeroVictim.name}がキムチを1枚も食べられず無言で帰宅しました。`
        : `${[...bowls].sort((a, b) => (a.counts.pork || 0) - (b.counts.pork || 0))[0].name}が豚バラの格差に気づき無言で帰宅しました。`;

      issues.push({
        severity:
          (porkZeroVictim ? 32 : 14) +
          porkDiff * 20 +
          kimchiDiff * 16,
        title: "『肉の恨みは恐ろしい』",
        message: victimMsg,
      });
    }

    if (brokenTofuCount >= 2) {
      issues.push({
        severity: brokenTofuCount * 17,
        title: "『粉々マエストロ』",
        message: "豆腐がすべて木綿くずになり、誰からも箸が伸びません。",
      });
    }

    if (hasSpiceMismatch) {
      const weakOver = bowls.find((b) => {
        const st = getKimchiSoupStatus(b);
        return b.spiceTolerance === 1 && st.soup > st.range.max + 0.12;
      });
      const loverUnder = bowls.find((b) => {
        const st = getKimchiSoupStatus(b);
        return b.spiceTolerance === 3 && st.soup < st.range.min - 0.15;
      });
      if (weakOver) {
        issues.push({
          severity: Math.max(12, soupTargetPenalty * 2.1),
          title: "『激辛ハラスメント』",
          message: `${weakOver.name}(🌶️)が辛すぎて涙目で水を飲み続けています。`,
        });
      } else if (loverUnder) {
        issues.push({
          severity: Math.max(11, soupTargetPenalty * 1.9),
          title: "『物足りない辛さ』",
          message: `${loverUnder.name}(🌶️🌶️🌶️)が「全然辛くない…」と真顔です。`,
        });
      } else if (soupTargetPenalty >= 6 && peace < 90) {
        issues.push({
          severity: soupTargetPenalty * 1.8,
          title: "『辛さ配分ミス』",
          message: "メンバーごとの辛さ耐性とスープ量が噛み合っていません。",
        });
      }
    }

    if (issues.length > 0) {
      issues.sort((a, b) => b.severity - a.severity);
      return {
        title: issues[0].title,
        message: issues[0].message,
      };
    }

    // 平和度95〜99%（重大トラブル・極端なズレなし）
    if (peace >= 95) {
      return {
        title: "『ほぼ完璧なキムチ鍋奉行』",
        message: hasSpiceMismatch
          ? "あと一歩でパーフェクト！わずかな辛さのズレもご愛嬌です！"
          : "辛さの配分はバッチリ！あと一歩で神の領域でした！",
      };
    }

    // 平和度90〜94%（重大トラブル・極端なズレなし）
    if (peace >= 90) {
      return {
        title: "『まあまあ平和なキムチ鍋』",
        message: hasSpiceMismatch
          ? "辛さの配分が少しズレましたが、汗を拭きつつなんとか乗り切りました。"
          : "汗を拭きつつ微妙な空気をなんとか乗り切りました。",
      };
    }

    // 平和度89%以下
    if (brokenTofuCount === 1 && peace < 80) {
      return {
        title: "『粉々マエストロ』",
        message: "豆腐が木綿くずになり、微妙な空気が流れています。",
      };
    }

    if (hasSpiceMismatch) {
      return {
        title: "『辛さ配分ミス』",
        message: "メンバーごとの辛さ耐性とスープ量が噛み合っていません。",
      };
    }

    return {
      title: "『まあまあ平和なキムチ鍋』",
      message: "汗を拭きつつ微妙な空気をなんとか乗り切りました。",
    };
  }

  function determineSukiyakiEnding(stats) {
    const {
      peace,
      hasAnyPenalty,
      totalAkuInPlates,
      beefDiff,
      brokenTofuCount,
      rawBeefCount,
      overcookedBeefCount,
    } = stats;

    const beefZeroVictim = bowls.find((b) => (b.counts.beef || 0) === 0);
    const hasCookMistake = rawBeefCount > 0 || overcookedBeefCount > 0;

    // 平和度100%（減点0・全牛肉食べ頃・重大トラブルなし）
    if (
      peace === 100 &&
      !hasAnyPenalty &&
      totalAkuInPlates === 0 &&
      !beefZeroVictim &&
      !hasCookMistake
    ) {
      return {
        title: "『極上のすき焼き奉行』",
        message: "全8枚が最高の火入れ！溶き卵に絡めて全員が笑顔で完食しました！",
      };
    }

    const issues = [];

    if (totalAkuInPlates > 0) {
      const akuVictim = [...bowls].sort((a, b) => b.akuCount - a.akuCount)[0];
      issues.push({
        severity: totalAkuInPlates * 38,
        title: "『闇鍋パーティー』",
        message: `${akuVictim.name}がアクを食べてしまい空気が凍りつきました。`,
      });
    }

    if (beefDiff > 0 || beefZeroVictim) {
      const victim =
        beefZeroVictim ||
        [...bowls].sort((a, b) => (a.counts.beef || 0) - (b.counts.beef || 0))[0];
      const victimMsg = beefZeroVictim
        ? `${victim.name}が牛肉を1枚も食べられず無言で帰宅しました。`
        : `${victim.name}が牛肉の枚数格差に気づき無言で帰宅しました。`;
      issues.push({
        severity: (beefZeroVictim ? 32 : 14) + beefDiff * 18,
        title: "『肉の恨みは恐ろしい』",
        message: victimMsg,
      });
    }

    if (brokenTofuCount >= 2) {
      issues.push({
        severity: brokenTofuCount * 17,
        title: "『粉々マエストロ』",
        message: "焼き豆腐がすべて崩れてしまい、誰からも箸が伸びません。",
      });
    }

    if (rawBeefCount >= 2) {
      issues.push({
        severity: rawBeefCount * 14,
        title: "『生焼けチャレンジャー』",
        message: "まだ赤い牛肉がいくつも配られ、全員がお腹を心配しています。",
      });
    }

    if (overcookedBeefCount >= 2) {
      issues.push({
        severity: overcookedBeefCount * 12,
        title: "『カチカチすき焼き奉行』",
        message: "火を通しすぎた牛肉が固くなってしまい、噛み切るのに必死です。",
      });
    }

    if (issues.length > 0) {
      issues.sort((a, b) => b.severity - a.severity);
      return {
        title: issues[0].title,
        message: issues[0].message,
      };
    }

    // 平和度95〜99%（重大トラブルなし）
    if (peace >= 95) {
      return {
        title: "『ほぼ完璧なすき焼き奉行』",
        message: hasCookMistake
          ? "あと一歩で極上！わずかな火入れの差も溶き卵で美味しくいただきました！"
          : "牛肉の火入れは極上！あと一歩で伝説のすき焼き奉行でした！",
      };
    }

    // 平和度90〜94%
    if (peace >= 90) {
      return {
        title: "『まあまあ平和なすき焼き』",
        message: hasCookMistake
          ? "火入れに少しムラがありましたが、溶き卵の力で乗り切りました。"
          : "微妙な空気を甘辛い割り下と溶き卵で乗り切りました。",
      };
    }

    if (brokenTofuCount === 1 && peace < 80) {
      return {
        title: "『粉々マエストロ』",
        message: "焼き豆腐が崩れてしまい、微妙な空気が流れています。",
      };
    }

    if (rawBeefCount > 0) {
      return {
        title: "『生焼けチャレンジャー』",
        message: "少し生焼けの牛肉が混ざってしまい、静かな緊張感が漂っています。",
      };
    }

    if (overcookedBeefCount > 0) {
      return {
        title: "『カチカチすき焼き奉行』",
        message: "少し煮詰まりすぎて牛肉が固くなってしまいました。",
      };
    }

    return {
      title: "『まあまあ平和なすき焼き』",
      message: "微妙な空気を溶き卵の力でなんとか乗り切りました。",
    };
  }

  function soupLabelText(soupVal) {
    if (soupVal < 0.15) return "カラカラ🏜️";
    if (soupVal < 0.55) return "少なめ";
    if (soupVal <= 1.35) return "ちょうど良い✨";
    return "タプタプ🌊";
  }

  function kimchiSoupLabelText(bowl) {
    const st = getKimchiSoupStatus(bowl);
    if (st.status === "under") return "少なめ💧";
    if (st.status === "over") {
      return bowl.spiceTolerance === 1 ? "辛すぎ！🥵" : "入れすぎ💦";
    }
    return bowl.spiceTolerance === 3 ? "この辛さ！🌶️" : "適量✨";
  }

  function sukiyakiBeefSummaryText(bowl) {
    const d = bowl.beefDoneness || { raw: 0, perfect: 0, overcooked: 0 };
    const total = (bowl.counts.beef || 0);
    if (total === 0) return "牛肉なし😱";
    const parts = [];
    if (d.perfect > 0) parts.push(`食べ頃${d.perfect}✨`);
    if (d.raw > 0) parts.push(`生${d.raw}🔴`);
    if (d.overcooked > 0) parts.push(`固${d.overcooked}🟤`);
    return parts.join("・");
  }

  function moodEmojiForResult(bowl) {
    if (bowl.akuCount > 0) return "🤢";
    if (isKimchiMode()) {
      const st = getKimchiSoupStatus(bowl);
      if ((bowl.counts.pork || 0) === 0 || (bowl.counts.kimchi || 0) === 0) return "😠";
      if (bowl.spiceTolerance === 1 && st.status === "over") return "🥵";
      if (bowl.brokenTofuInBowl > 0) return "😐";
      if (st.status !== "ok") return "😅";
      return "😊";
    }
    if (isSukiyakiMode()) {
      const d = bowl.beefDoneness || { raw: 0, perfect: 0, overcooked: 0 };
      if ((bowl.counts.beef || 0) === 0) return "😠";
      if (d.raw > 0 || d.overcooked > 0) return "😅";
      if (bowl.brokenTofuInBowl > 0) return "😐";
      return "😊";
    }
    if (bowl.counts.meat === 0 || bowl.counts.shrimp === 0) return "😠";
    if (bowl.brokenTofuInBowl > 0) return "😐";
    if (bowl.soup < 0.15 || bowl.soup > 1.6) return "😅";
    return "😊";
  }

  function renderResultModal(summary, tags) {
    const kimchi = summary.modeId === "kimchi";
    const sukiyaki = summary.modeId === "sukiyaki";
    if (resultModeBadge) {
      resultModeBadge.textContent = `${summary.modeIcon} ${summary.modeName}｜鍋パの結末`;
      resultModeBadge.classList.toggle("kimchi", kimchi);
      resultModeBadge.classList.toggle("sukiyaki", sukiyaki);
    }
    if (newBestBadge) {
      newBestBadge.classList.toggle("hidden", !summary.isNewBest);
    }
    if (resBestLine) {
      resBestLine.textContent = `🏆 ${summary.modeName}ベスト：${summary.bestScore.toLocaleString()} pt`;
    }

    resultTitleText.textContent = summary.title;
    resultEndingText.textContent = summary.message;
    resPeace.innerHTML = `${summary.peace}<small>%</small>`;
    resTime.innerHTML = `${summary.timeStr}<small>秒</small>`;
    resScore.textContent = summary.finalScore.toLocaleString();

    // 内訳タグ
    resBreakdown.innerHTML = "";
    tags.slice(0, 6).forEach((t) => {
      const span = document.createElement("span");
      span.className = `b-tag ${t.good ? "good" : "bad"}`;
      span.textContent = t.text;
      resBreakdown.appendChild(span);
    });

    // 4人の小皿サマリー
    memberSummaryGrid.innerHTML = "";
    bowls.forEach((b) => {
      const emoji = moodEmojiForResult(b);
      const isUnhappy = emoji === "🤢" || emoji === "😠" || emoji === "🥵";
      const card = document.createElement("div");
      card.className = `member-card ${isUnhappy ? "unhappy" : ""}`;

      const akuBadge = b.akuCount > 0 ? ` <strong style="color:#c92a2a">🫧アク${b.akuCount}</strong>` : "";
      if (kimchi) {
        const st = getKimchiSoupStatus(b);
        const range = st.range;
        card.innerHTML = `
          <div class="member-card-head">
            <span>${b.name} ${range.peppers}</span>
            <span>${emoji}</span>
          </div>
          <div class="member-items-line">
            🥓${b.counts.pork || 0} 🌶️${b.counts.kimchi || 0} ⬜${b.counts.tofu || 0} 🌿${b.counts.nira || 0} 🍄${b.counts.enoki || 0} 🧅${b.counts.negi || 0} 🍜${b.counts.fine || 0}${akuBadge}
          </div>
          <div class="member-soup-line">
            汁：${kimchiSoupLabelText(b)} (${st.soup.toFixed(2)}杯 / 適量${range.min}〜${range.max})
          </div>
        `;
      } else if (sukiyaki) {
        card.innerHTML = `
          <div class="member-card-head">
            <span>${b.name}の小皿 🥚</span>
            <span>${emoji}</span>
          </div>
          <div class="member-items-line">
            🥩${b.counts.beef || 0} ⬜${b.counts.tofu || 0} 🧅${b.counts.negi || 0} 🌿${b.counts.shungiku || 0} 🍄${b.counts.shiitake || 0} 🍜${b.counts.fine || 0}${akuBadge}
          </div>
          <div class="member-soup-line">
            火入れ：${sukiyakiBeefSummaryText(b)}
          </div>
        `;
      } else {
        card.innerHTML = `
          <div class="member-card-head">
            <span>${b.name}の小皿</span>
            <span>${emoji}</span>
          </div>
          <div class="member-items-line">
            🥩${b.counts.meat} 🦐${b.counts.shrimp} ⬜${b.counts.tofu} 🥬${b.counts.hakusai} 🍡${b.counts.tsumire} 🍄${b.counts.shiitake} 🍜${b.counts.fine}${akuBadge}
          </div>
          <div class="member-soup-line">
            スープ：${soupLabelText(b.soup)} (${Math.round(b.soup * 100)}%)
          </div>
        `;
      }
      memberSummaryGrid.appendChild(card);
    });

    resultModal.classList.remove("hidden");
  }

  async function shareResult() {
    if (!lastResultSummary) return;
    const { modeIcon, modeName, peace, timeStr, finalScore, title, message } = lastResultSummary;

    const configuredShortUrl =
      CFG.share && typeof CFG.share.shortUrl === "string"
        ? CFG.share.shortUrl.trim()
        : "";
    const currentPageUrl =
      window.location.protocol === "http:" || window.location.protocol === "https:"
        ? window.location.href
        : "";
    const shareUrl = configuredShortUrl || currentPageUrl;
    const hashtag =
      CFG.share && CFG.share.hashtag ? CFG.share.hashtag : "#鍋パの平和を保て";

    const lines = [
      `${modeIcon}『鍋パの平和を保て！』【${modeName}】`,
      `称号：${title}`,
      `「${message}」`,
      `🕊️平和度：${peace}% ｜ ⏱️タイム：${timeStr}秒`,
      `🏆スコア：${finalScore.toLocaleString()} pt`,
    ];
    if (shareUrl) {
      lines.push(`🎮プレイ：${shareUrl}`);
    }
    lines.push(hashtag);

    const text = lines.join("\n");

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
      }
    }

    const intent = new URL("https://twitter.com/intent/tweet");
    intent.searchParams.set("text", text);
    window.open(intent.toString(), "_blank", "noopener,noreferrer");
  }

  // =========================================================
  // Canvas 描画処理
  // =========================================================
  function render() {
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 背景：温かみのある木目テーブル
    drawWoodBackground(cw, ch);

    // 画面シェイク適用
    let sx = 0;
    let sy = 0;
    if (shakeTime > 0) {
      sx = randRange(-shakePower, shakePower) * (shakeTime / 0.45);
      sy = randRange(-shakePower, shakePower) * (shakeTime / 0.45);
    }

    ctx.translate(viewOffsetX + sx, viewOffsetY + sy);
    ctx.scale(viewScale, viewScale);

    // 1. 4人の小皿＆メンバー顔アイコン＆チェックバッジ
    for (const b of bowls) {
      drawMemberStation(b);
    }

    // 2. アク捨て皿（ゴミ皿）
    drawTrashPlate();

    // 3. 中央の土鍋本体＆スープ＆泡
    drawPotBase();

    // 4. 鍋の中の具材（レイヤー順：細具材 → 沈んだ肉 → カバー具材 → 通常固形具材 → アク）
    drawPotContents();

    // 5. 小皿の上の具材・アク捨て皿の上の具材（カバー具材を下に敷いて他の具材を見やすく描画）
    const coverType = getModeCfg().ingredients.coverType;
    for (const it of items) {
      if ((it.state === "bowl" || it.state === "disposed") && it.type === coverType) {
        drawIngredient(it, false);
      }
    }
    for (const it of items) {
      if ((it.state === "bowl" || it.state === "disposed") && it.type !== coverType) {
        drawIngredient(it, false);
      }
    }

    // 6. 湯気アニメーション
    drawSteam();

    // 7. 掴んでいる具材 / お玉と中身 / 箸カーソル
    drawActiveToolAndHeldItems();

    // 8. パーティクル＆フローティングテキスト＆吹き出し
    drawEffectsAndBubbles();

    ctx.restore();

    // アク混入時の赤いダメージフラッシュ枠
    if (dangerFlashAlpha > 0) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = `rgba(220, 38, 38, ${dangerFlashAlpha * 0.35})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
  }

  function drawWoodBackground(cw, ch) {
    const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, 30, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.75);
    grad.addColorStop(0, "#5c3722");
    grad.addColorStop(1, "#331c10");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // さりげない木目ライン
    ctx.strokeStyle = "rgba(255, 220, 180, 0.035)";
    ctx.lineWidth = 2;
    const step = 38;
    for (let y = step * 0.5; y < ch; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }
  }

  function drawMemberStation(b) {
    const mode = getModeCfg();
    const bounceScale = 1 + Math.sin(b.bounce * Math.PI) * 0.11;
    const pointerNear =
      pointer.active &&
      (pointer.grabbedItem || pointer.ladle.carrying) &&
      Math.hypot(pointer.x - b.x, pointer.y - b.y) <= b.r + 20;

    // ターゲットハイライトリング
    if (pointerNear) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffd43b";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();
    }

    // 小皿本体（とんすい風・持ち手つき）
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(bounceScale, bounceScale);

    // 影
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.arc(2, 4, b.r + 2, 0, Math.PI * 2);
    ctx.fill();

    // とんすいの持ち手（耳）
    const earAngle = b.id % 2 === 0 ? -2.4 : -0.74;
    ctx.fillStyle = "#f3e5d0";
    ctx.strokeStyle = "#8d6e53";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(Math.cos(earAngle) * (b.r - 1), Math.sin(earAngle) * (b.r - 1), 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 皿の外縁
    ctx.fillStyle = "#fbf4e8";
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#7f5f45";
    ctx.stroke();

    // 和柄の青い内縁ライン
    ctx.strokeStyle = "rgba(59, 108, 158, 0.45)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 6, 0, Math.PI * 2);
    ctx.stroke();

    // すき焼きモード：各メンバーの小皿に溶き卵（卵液）を常時表示（見た目演出のみ・スコア無影響）
    if (mode.colors.showEggWash) {
      const eggR = b.r - 11;
      const eggGrad = ctx.createRadialGradient(-5, -5, 3, 0, 0, eggR);
      eggGrad.addColorStop(0, "#ffe066");
      eggGrad.addColorStop(0.65, "#fab005");
      eggGrad.addColorStop(1, "#e69500");
      ctx.fillStyle = eggGrad;
      ctx.beginPath();
      ctx.arc(0, 0, eggR, 0, Math.PI * 2);
      ctx.fill();

      // 溶き卵の白身マーブル＆ツヤ
      ctx.strokeStyle = "rgba(255, 252, 230, 0.65)";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, eggR * 0.62, -2.5, -0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2, 3, eggR * 0.36, 0.4, 2.0);
      ctx.stroke();
    }

    // 小皿の中のスープ描画
    if (b.soup > 0.02) {
      const soupFillRatio = Math.min(1.0, b.soup / 1.35);
      const sr = 12 + (b.r - 18) * Math.sqrt(soupFillRatio);
      ctx.fillStyle = b.akuCount > 0 ? mode.colors.bowlSoupAku : mode.colors.bowlSoup;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // メンバー顔アイコン＋名前ラベル（＋キムチ鍋時は🌶️辛さ耐性バッジ）
    drawMemberAvatar(b);

    // 具材＆汁のミニ確認バー（誰に何を入れたか瞬時に分かるHUD）
    drawBowlMiniTracker(b);
  }

  function drawMemberAvatar(b) {
    const mood = getMemberMood(b);
    const ax = b.avatarX;
    const ay = b.avatarY;
    const r = 20;

    ctx.save();
    ctx.translate(ax, ay);

    // 肩・服
    ctx.fillStyle = b.shirtColor;
    ctx.beginPath();
    ctx.arc(0, 15, 15, Math.PI, 0);
    ctx.fill();

    // 顔の輪郭背景
    let skinColor = "#ffe3c8";
    if (mood === "sick") skinColor = "#c5f6fa";
    if (mood === "angry") skinColor = "#ffc9c9";
    if (mood === "spicyOver") skinColor = "#ff8787";

    ctx.fillStyle = skinColor;
    ctx.strokeStyle = "#2b1910";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 髪の毛
    ctx.fillStyle = b.hairColor;
    ctx.beginPath();
    ctx.arc(0, -3, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.quadraticCurveTo(0, -8, -r * 0.95, -4);
    ctx.fill();

    // 目と口（表情変化）
    ctx.strokeStyle = "#2b1910";
    ctx.fillStyle = "#2b1910";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";

    if (mood === "ecstatic" || mood === "happy") {
      // にっこり目 ^ ^
      [-6.5, 6.5].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, -1, 3.2, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      });
      // ほっぺ
      ctx.fillStyle = "rgba(255, 107, 107, 0.45)";
      ctx.beginPath();
      ctx.arc(-10, 4, 3.2, 0, Math.PI * 2);
      ctx.arc(10, 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      // 笑顔の口
      ctx.fillStyle = "#d9480f";
      ctx.beginPath();
      ctx.arc(0, 4, mood === "ecstatic" ? 5.5 : 4, 0, Math.PI);
      ctx.fill();
    } else if (mood === "spicyOver") {
      // 辛すぎ顔（＞ ＜目＋大口＋汗ドロップ）
      ctx.beginPath();
      ctx.moveTo(-9, -3);
      ctx.lineTo(-4, -0.5);
      ctx.lineTo(-9, 2);
      ctx.moveTo(9, -3);
      ctx.lineTo(4, -0.5);
      ctx.lineTo(9, 2);
      ctx.stroke();
      // ハァハァ口
      ctx.fillStyle = "#a61e14";
      ctx.beginPath();
      ctx.ellipse(0, 7.5, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // 汗ドロップ
      ctx.fillStyle = "#74c0fc";
      ctx.beginPath();
      ctx.arc(13, -7, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === "angry") {
      // 怒り眉＆目
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-3, -2);
      ctx.moveTo(10, -5);
      ctx.lineTo(3, -2);
      ctx.stroke();
      ctx.fillStyle = "#2b1910";
      ctx.beginPath();
      ctx.arc(-6, 0.5, 2, 0, Math.PI * 2);
      ctx.arc(6, 0.5, 2, 0, Math.PI * 2);
      ctx.fill();
      // への字口
      ctx.beginPath();
      ctx.arc(0, 9, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // 怒りマーク💢
      ctx.strokeStyle = "#e03131";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(11, -14);
      ctx.lineTo(15, -10);
      ctx.moveTo(15, -14);
      ctx.lineTo(11, -10);
      ctx.stroke();
    } else if (mood === "sick") {
      // アクを食べて × × 目
      [-6, 6].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 2.5, -3);
        ctx.lineTo(ex + 2.5, 2);
        ctx.moveTo(ex + 2.5, -3);
        ctx.lineTo(ex - 2.5, 2);
        ctx.stroke();
      });
      // ふにゃふにゃ口
      ctx.beginPath();
      ctx.moveTo(-5, 7);
      ctx.quadraticCurveTo(-2, 4, 0, 7);
      ctx.quadraticCurveTo(2, 10, 5, 7);
      ctx.stroke();
    } else {
      // 真顔（ジト目）
      ctx.beginPath();
      ctx.arc(-6, 0, 2, 0, Math.PI * 2);
      ctx.arc(6, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4.5, 7);
      ctx.lineTo(4.5, 7);
      ctx.stroke();
    }

    // 名前プレート
    ctx.fillStyle = "rgba(24, 12, 6, 0.88)";
    roundRect(ctx, -22, 17, 44, 15, 7);
    ctx.fill();
    ctx.fillStyle = "#fff8ee";
    ctx.font = "800 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.name, 0, 24.5);

    // キムチ鍋モード：辛さ耐性（🌶️の数）を常時表示（スマホ縦画面でもくっきり読める設計）
    if (isKimchiMode() && b.spiceTolerance) {
      const range = getSoupTargetRange(b);
      const tol = b.spiceTolerance;
      const borderCol = tol === 1 ? "#74c0fc" : tol === 2 ? "#ffa94d" : "#ff6b6b";
      const badgeW = 50;
      const badgeH = 17;
      // 小皿の縁・画面端の双方と重ならないよう外側へわずかに寄せる
      const shiftX = b.id % 2 === 0 ? -2 : 2;

      ctx.fillStyle = "rgba(26, 8, 6, 0.94)";
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.6;
      roundRect(ctx, -badgeW / 2 + shiftX, 37, badgeW, badgeH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.fillText(range.peppers, shiftX, 46);
    }

    ctx.restore();
  }

  function drawBowlMiniTracker(b) {
    const mode = getModeCfg();
    const cx = b.x;
    const cy = b.badgeY;
    const w = 122;
    const h = 21;

    ctx.save();
    ctx.fillStyle = "rgba(22, 11, 6, 0.78)";
    ctx.strokeStyle = "rgba(255, 224, 163, 0.25)";
    ctx.lineWidth = 1;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 7);
    ctx.fill();
    ctx.stroke();

    // 固形具材ドット＋右端に汁バー
    const solidTypes = getAllSolidTypes(mode);
    const keys = solidTypes.map((k) => ({
      k,
      col: ITEM_META[k].trackerCol,
      label: ITEM_META[k].trackerLabel,
      target: k === "beef" ? 2 : 1,
    }));

    const startX = keys.length === 5 ? cx - 46 : cx - 49;
    const stepX = keys.length === 5 ? 16.5 : 14;

    keys.forEach((entry, i) => {
      const ix = startX + i * stepX;
      const cnt = b.counts[entry.k] || 0;
      ctx.beginPath();
      ctx.arc(ix, cy, 5.8, 0, Math.PI * 2);
      if (cnt === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fill();
      } else if (cnt < entry.target) {
        // 牛肉1枚目（目標2枚まであと1枚）
        ctx.fillStyle = entry.col;
        ctx.fill();
        ctx.strokeStyle = "#ffd43b";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (cnt === entry.target) {
        ctx.fillStyle = entry.col;
        ctx.fill();
        if (entry.target > 1) {
          ctx.strokeStyle = "#51cf66";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      } else {
        // 目標超過（偏り注意！）は赤枠強調
        ctx.fillStyle = entry.col;
        ctx.fill();
        ctx.strokeStyle = "#ff2b2b";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = cnt === 0 ? "rgba(255,255,255,0.45)" : "#1f120b";
      ctx.font = "900 7.5px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const txt =
        entry.target > 1 && cnt > 0
          ? String(cnt)
          : cnt > 1
          ? String(cnt)
          : entry.label;
      ctx.fillText(txt, ix, cy + 0.5);
    });

    // 右側：スープ量ゲージ
    const gx = cx + 35;
    const gw = 18;
    const gh = 8;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(ctx, gx, cy - gh / 2, gw, gh, 3);
    ctx.fill();

    if (isKimchiMode()) {
      // キムチ鍋：耐性別の適量ゾーン（緑帯）＋現在量（オレンジ=不足 / 緑=適量 / 赤=入れすぎ）
      const range = getSoupTargetRange(b);
      const maxScale = 1.6;
      const zStart = gx + (range.min / maxScale) * gw;
      const zEnd = gx + Math.min(1, range.max / maxScale) * gw;

      ctx.fillStyle = "rgba(81, 207, 102, 0.32)";
      ctx.fillRect(zStart, cy - gh / 2, Math.max(2, zEnd - zStart), gh);

      const fillRatio = Math.min(1, b.soup / maxScale);
      if (fillRatio > 0.02) {
        const barColor =
          b.soup > range.max
            ? "#ff3b30"
            : b.soup >= range.min
            ? "#51cf66"
            : "#ffa94d";
        ctx.fillStyle = barColor;
        roundRect(ctx, gx, cy - gh / 2, Math.max(3, gw * fillRatio), gh, 3);
        ctx.fill();
      }

      // 適量ゾーンの白目盛り（左端・右端）
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(zStart, cy - gh / 2 - 1);
      ctx.lineTo(zStart, cy + gh / 2 + 1);
      ctx.moveTo(zEnd, cy - gh / 2 - 1);
      ctx.lineTo(zEnd, cy + gh / 2 + 1);
      ctx.stroke();
    } else if (isSukiyakiMode()) {
      // すき焼き：割り下は少量でOKのため控えめ表示
      const fillRatio = Math.min(1, b.soup / 1.1);
      if (fillRatio > 0.02) {
        ctx.fillStyle = "#c87a3b";
        roundRect(ctx, gx, cy - gh / 2, Math.max(3, gw * fillRatio), gh, 3);
        ctx.fill();
      }
    } else {
      // 寄せ鍋：従来通り（目安1.0杯で満タン、多すぎると水色）
      const fillRatio = Math.min(1, b.soup / 1.1);
      if (fillRatio > 0.02) {
        ctx.fillStyle = b.soup > 1.45 ? "#4dabf7" : b.soup >= 0.45 ? "#fcc419" : "#ffa94d";
        roundRect(ctx, gx, cy - gh / 2, Math.max(3, gw * fillRatio), gh, 3);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawTrashPlate() {
    const t = TRASH_PLATE;
    const near =
      pointer.active &&
      currentTool === "ladle" &&
      pointer.ladle.carrying &&
      isAtTrashPlate(pointer.x, pointer.y, 24);

    ctx.save();
    ctx.translate(t.x, t.y);

    if (near) {
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "#69db7c";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 影
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(2, 4, t.r + 1, 0, Math.PI * 2);
    ctx.fill();

    // ステンレス風の灰汁入れ小ボウル
    const grad = ctx.createRadialGradient(-8, -8, 4, 0, 0, t.r);
    grad.addColorStop(0, "#dee2e6");
    grad.addColorStop(0.75, "#adb5bd");
    grad.addColorStop(1, "#495057");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#343a40";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, t.r - 7, 0, Math.PI * 2);
    ctx.fillStyle = "#868e96";
    ctx.fill();

    // ラベル
    ctx.fillStyle = "rgba(20, 12, 8, 0.88)";
    roundRect(ctx, -36, t.r + 5, 72, 18, 8);
    ctx.fill();
    ctx.fillStyle = "#ffe066";
    ctx.font = "800 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🫧アク捨て皿", 0, t.r + 14);

    ctx.restore();
  }

  function drawPotBase() {
    const mode = getModeCfg();
    const stops = mode.colors.potSoupStops;
    const isIron = mode.colors.potStyle === "iron";

    ctx.save();
    ctx.translate(POT.x, POT.y);

    // 大きな影
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(4, 8, POT.outerR + 4, 0, Math.PI * 2);
    ctx.fill();

    // 鍋の左右の取っ手（鉄鍋は丸型リング耳／土鍋は従来耳）
    if (isIron) {
      ctx.strokeStyle = "#2b2f33";
      ctx.lineWidth = 6;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.arc(dir * (POT.outerR + 2), 0, 14, dir > 0 ? -Math.PI * 0.55 : Math.PI * 0.45, dir > 0 ? Math.PI * 0.55 : Math.PI * 1.55);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = "#2b211c";
      ctx.strokeStyle = "#17110e";
      ctx.lineWidth = 3;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        roundRect(ctx, dir * (POT.outerR - 6) - (dir < 0 ? 16 : 0), -26, 16, 52, 7);
        ctx.fill();
        ctx.stroke();
      });
    }

    // 鍋の外縁
    const rimGrad = ctx.createRadialGradient(-25, -25, POT.innerR * 0.8, 0, 0, POT.outerR);
    if (isIron) {
      rimGrad.addColorStop(0, "#495057");
      rimGrad.addColorStop(0.55, "#212529");
      rimGrad.addColorStop(1, "#0b0d0f");
    } else {
      rimGrad.addColorStop(0, "#4a3b32");
      rimGrad.addColorStop(0.6, "#2c221d");
      rimGrad.addColorStop(1, "#18120f");
    }
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, POT.outerR, 0, Math.PI * 2);
    ctx.fill();

    // 内側リング（鉄鍋は金属光沢／土鍋は陶器色）
    ctx.strokeStyle = isIron ? "#6c757d" : "#c9b194";
    ctx.lineWidth = isIron ? 3 : 4;
    ctx.beginPath();
    ctx.arc(0, 0, POT.innerR + 2, 0, Math.PI * 2);
    ctx.stroke();

    // モード別スープ（寄せ鍋：黄金だし／キムチ鍋：濃い赤スープ／すき焼き：濃い割り下）
    const soupGrad = ctx.createRadialGradient(-18, -18, 12, 0, 0, POT.innerR);
    soupGrad.addColorStop(0, stops[0]);
    soupGrad.addColorStop(0.65, stops[1]);
    soupGrad.addColorStop(1, stops[2]);
    ctx.fillStyle = soupGrad;
    ctx.beginPath();
    ctx.arc(0, 0, POT.innerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // すき焼きモード：鍋上中央の空きスペースに牛肉3段階ガイドを常時表示
    if (isSukiyakiMode()) {
      ctx.save();
      const lx = 210;
      const ly = 132;
      const lw = 98;
      const lh = 20;
      ctx.fillStyle = "rgba(22, 11, 6, 0.86)";
      ctx.strokeStyle = "rgba(255, 212, 59, 0.45)";
      ctx.lineWidth = 1.2;
      roundRect(ctx, lx - lw / 2, ly - lh / 2, lw, lh, 8);
      ctx.fill();
      ctx.stroke();

      const steps = [
        { x: lx - 34, fill: "#ef3b4a", stroke: "#ff8787", label: "生" },
        { x: lx - 2, fill: "#d48238", stroke: "#ffd43b", label: "頃" },
        { x: lx + 30, fill: "#472317", stroke: "#bfa695", label: "固" },
      ];
      ctx.font = "900 8px sans-serif";
      ctx.textBaseline = "middle";
      steps.forEach((st, idx) => {
        ctx.fillStyle = st.fill;
        ctx.strokeStyle = st.stroke;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(st.x, ly, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = idx === 1 ? "#ffe066" : "#f8f0e5";
        ctx.textAlign = "left";
        ctx.fillText(st.label, st.x + 6.5, ly + 0.5);
      });
      ctx.restore();
    }

    // グツグツ泡の描画
    for (const b of brothBubbles) {
      const alpha = Math.sin(b.life * Math.PI) * 0.55;
      const rad = b.r * (0.6 + b.life * 0.7);
      ctx.save();
      ctx.strokeStyle = `rgba(${mode.colors.bubbleRgb}, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPotContents() {
    const mode = getModeCfg();
    const coverType = mode.ingredients.coverType;
    const hiddenType = mode.ingredients.hiddenType;

    // 1. 細かい具材（もやし・春雨・マロニー）
    for (const it of items) {
      if (it.state === "pot" && it.type === "fine") {
        drawIngredient(it, true);
      }
    }

    // 2. カバー具材の下に沈んでいる肉（寄せ鍋：白菜下の肉／キムチ鍋：キムチ下の豚バラ）
    for (const it of items) {
      if (it.state === "pot" && it.type === hiddenType && it.submerged) {
        ctx.save();
        ctx.globalAlpha = isKimchiMode() ? 0.65 : 0.72;
        drawIngredient(it, true);
        ctx.restore();
      }
    }

    // 3. 通常の固形具材（露出している具材）
    for (const it of items) {
      if (
        it.state === "pot" &&
        it.type !== "fine" &&
        it.type !== "aku" &&
        it.type !== coverType &&
        !it.submerged
      ) {
        drawIngredient(it, true);
      }
    }

    // 4. カバー具材（寄せ鍋：白菜／キムチ鍋：キムチ。沈んだ肉の上にしっかり被さるように上層で描画）
    for (const it of items) {
      if (it.state === "pot" && it.type === coverType) {
        drawIngredient(it, true);
      }
    }

    // 5. アク（一番表面に浮いている）
    for (const it of items) {
      if (it.state === "pot" && it.type === "aku") {
        drawIngredient(it, true);
      }
    }
  }

  function drawIngredient(it, inPot = false) {
    const bobY = inPot ? Math.sin(it.bobPhase) * 1.8 : 0;
    const wobbleX = it.type === "tofu" ? it.wobbleOffset || 0 : 0;
    const s = it.scale || 1;

    ctx.save();
    ctx.translate(it.x + wobbleX, it.y + bobY);
    ctx.scale(s, s);
    ctx.rotate(it.angle || 0);

    switch (it.type) {
      case "meat": {
        // 霜降り牛肉スライス
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        roundRect(ctx, -18, -11, 38, 24, 9);
        ctx.fill();

        ctx.fillStyle = "#c94438";
        ctx.strokeStyle = "#7a1f18";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, -6);
        ctx.quadraticCurveTo(-4, -14, 17, -8);
        ctx.quadraticCurveTo(21, 2, 15, 10);
        ctx.quadraticCurveTo(0, 14, -16, 9);
        ctx.quadraticCurveTo(-21, 1, -18, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 霜降りの白い脂身ライン
        ctx.strokeStyle = "#ffd8cc";
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-12, -3);
        ctx.quadraticCurveTo(0, -6, 12, -2);
        ctx.moveTo(-10, 4);
        ctx.quadraticCurveTo(2, 6, 11, 4);
        ctx.stroke();
        break;
      }

      case "beef": {
        // すき焼き用牛肉（3段階：生=赤 → ちょうど=明るい照り茶 → 固い=縮んだ濃い茶）
        const doneness = it.doneness || getBeefDoneness(it);
        const bc = getModeCfg().beefCooking;
        const nearOver =
          inPot &&
          doneness === "perfect" &&
          bc &&
          (it.cookTime || 0) >= bc.perfectToOverSec - (bc.warnBeforeOverSec || 3.0);

        ctx.save();
        if (doneness === "overcooked") {
          ctx.scale(0.86, 0.84);
        }

        // 落ち影
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        roundRect(ctx, -18, -10, 38, 23, 8);
        ctx.fill();

        // 本体パス
        const traceBeefPath = () => {
          ctx.beginPath();
          ctx.moveTo(-19, -6);
          ctx.quadraticCurveTo(-3, -14, 18, -7);
          ctx.quadraticCurveTo(22, 1, 16, 10);
          ctx.quadraticCurveTo(0, 14, -17, 9);
          ctx.quadraticCurveTo(-22, 1, -19, -6);
          ctx.closePath();
        };

        if (doneness === "raw") {
          // 生（鮮やかな赤＋白い霜降り）
          const g = ctx.createLinearGradient(-18, -10, 18, 10);
          g.addColorStop(0, "#ff5c6a");
          g.addColorStop(1, "#d62839");
          ctx.fillStyle = g;
          ctx.strokeStyle = "#4a0810";
          ctx.lineWidth = 2.2;
          traceBeefPath();
          ctx.fill();
          ctx.stroke();

          // くっきり白い霜降りサシ
          ctx.strokeStyle = "#fff5f5";
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-13, -3);
          ctx.quadraticCurveTo(0, -7, 13, -2);
          ctx.moveTo(-11, 4);
          ctx.quadraticCurveTo(2, 7, 12, 3);
          ctx.stroke();
        } else if (doneness === "perfect") {
          // ちょうど（明るい照り茶＋黄金ハイライト＋食べ頃輪郭）
          const g = ctx.createLinearGradient(-18, -10, 18, 10);
          g.addColorStop(0, "#e69b4e");
          g.addColorStop(1, "#b86824");
          ctx.fillStyle = g;
          const pulseWarn = nearOver && Math.floor(performance.now() / 160) % 2 === 0;
          ctx.strokeStyle = pulseWarn ? "#ff6b35" : "#ffd43b";
          ctx.lineWidth = pulseWarn ? 2.8 : 2.3;
          traceBeefPath();
          ctx.fill();
          ctx.stroke();

          // 溶けたクリーム脂身＆照りツヤ
          ctx.strokeStyle = "#fae6c8";
          ctx.lineWidth = 2.1;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-12, -3);
          ctx.quadraticCurveTo(0, -6, 12, -2);
          ctx.moveTo(-10, 4);
          ctx.quadraticCurveTo(2, 6, 11, 3);
          ctx.stroke();

          // 食べ頃キラリ星（鍋の中で一目で判別可能）
          if (inPot) {
            ctx.fillStyle = pulseWarn ? "#ffd8a8" : "#fff9db";
            ctx.beginPath();
            ctx.moveTo(11, -11);
            ctx.lineTo(12.5, -7.5);
            ctx.lineTo(16, -6);
            ctx.lineTo(12.5, -4.5);
            ctx.lineTo(11, -1);
            ctx.lineTo(9.5, -4.5);
            ctx.lineTo(6, -6);
            ctx.lineTo(9.5, -7.5);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          // 固い（濃い焦げ茶＋シワ＋暗い割り下と同化しない明るい縁取り）
          const g = ctx.createLinearGradient(-18, -10, 18, 10);
          g.addColorStop(0, "#5c3020");
          g.addColorStop(1, "#2e150d");
          ctx.fillStyle = g;
          ctx.strokeStyle = "#bfa695";
          ctx.lineWidth = 1.9;
          traceBeefPath();
          ctx.fill();
          ctx.stroke();

          // パサつき・縮みシワ
          ctx.strokeStyle = "#1c0b05";
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-12, -4);
          ctx.quadraticCurveTo(-2, -1, 10, -5);
          ctx.moveTo(-10, 2);
          ctx.quadraticCurveTo(1, 5, 11, 1);
          ctx.moveTo(-6, 7);
          ctx.lineTo(6, 6);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case "pork": {
        // 豚バラスライス（濃い赤スープ上でも輪郭がくっきり読める明るい脂身＋赤身3層）
        ctx.fillStyle = "rgba(20, 4, 2, 0.34)";
        roundRect(ctx, -19, -10, 40, 23, 8);
        ctx.fill();

        // ベース（白〜薄ピンクの脂身）
        ctx.fillStyle = "#fff1e6";
        ctx.strokeStyle = "#3b0c08";
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(-19, -6);
        ctx.quadraticCurveTo(-3, -13, 18, -7);
        ctx.quadraticCurveTo(22, 1, 16, 9);
        ctx.quadraticCurveTo(0, 13, -17, 8);
        ctx.quadraticCurveTo(-22, 1, -19, -6);
        ctx.closePath();
        ctx.fill();

        // 豚バラ特有の赤身2層ストライプ
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#eb7a70";
        ctx.beginPath();
        ctx.moveTo(-22, -6);
        ctx.quadraticCurveTo(0, -10, 22, -5);
        ctx.lineTo(22, -0.5);
        ctx.quadraticCurveTo(0, -5, -22, -1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#de5b52";
        ctx.beginPath();
        ctx.moveTo(-22, 3);
        ctx.quadraticCurveTo(0, 0, 22, 4);
        ctx.lineTo(22, 9);
        ctx.quadraticCurveTo(0, 6, -22, 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 外周のくっきり輪郭線＋内側の明るいリム
        ctx.strokeStyle = "#3b0c08";
        ctx.lineWidth = 2.3;
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 250, 240, 0.7)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-15, -4);
        ctx.quadraticCurveTo(0, -9, 14, -5);
        ctx.stroke();
        break;
      }

      case "kimchi": {
        // 白菜キムチ（フリル形状＋鮮やかな朱オレンジ葉＋白い芯＋くっきり輪郭で赤スープ上でも明瞭）
        const lr = it.state === "bowl" || it.state === "disposed" ? 20 : 27;

        ctx.fillStyle = "rgba(35, 5, 2, 0.36)";
        ctx.beginPath();
        ctx.ellipse(2, 3, lr, lr * 0.76, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff7828";
        ctx.strokeStyle = "#450d06";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const lobes = 10;
        for (let i = 0; i <= lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const wave = 1 + Math.sin(i * 3.1) * 0.08;
          const rx = Math.cos(a) * lr * wave;
          const ry = Math.sin(a) * lr * 0.76 * wave;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 内側の明るいハイライト縁でスープとの分離を強化
        ctx.strokeStyle = "rgba(255, 224, 178, 0.75)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, lr * 0.86, lr * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 白〜薄橙の芯（視認性の決め手）
        ctx.fillStyle = "#fff1db";
        ctx.beginPath();
        ctx.ellipse(-lr * 0.25, 0, lr * 0.46, lr * 0.33, 0, 0, Math.PI * 2);
        ctx.fill();

        // 葉脈と唐辛子フレークの粒
        ctx.strokeStyle = "rgba(190, 48, 18, 0.65)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-lr * 0.55, 0);
        ctx.lineTo(lr * 0.52, 0);
        ctx.moveTo(-lr * 0.08, 0);
        ctx.lineTo(lr * 0.32, -lr * 0.32);
        ctx.moveTo(-lr * 0.08, 0);
        ctx.lineTo(lr * 0.32, lr * 0.32);
        ctx.stroke();

        ctx.fillStyle = "#b81d13";
        [
          [-6, -4],
          [3, -6],
          [8, 2],
          [-2, 5],
          [11, -3],
          [-10, 2],
        ].forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.arc(dx * (lr / 27), dy * (lr / 27), 1.7, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }

      case "shrimp": {
        // ぷりぷりエビ（C字型＋赤い尻尾）
        ctx.lineCap = "round";
        ctx.strokeStyle = "#ff7b3b";
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(0, 1, 11, Math.PI * 0.25, Math.PI * 1.65);
        ctx.stroke();

        ctx.strokeStyle = "#fff0e6";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 1, 10, Math.PI * 0.35, Math.PI * 1.55);
        ctx.stroke();

        // 縞模様
        ctx.strokeStyle = "#e8590c";
        ctx.lineWidth = 2;
        [-2.4, -1.6, -0.8].forEach((ang) => {
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 6, 1 + Math.sin(ang) * 6);
          ctx.lineTo(Math.cos(ang) * 14, 1 + Math.sin(ang) * 14);
          ctx.stroke();
        });

        // 尻尾ファン
        ctx.fillStyle = "#e03131";
        ctx.beginPath();
        ctx.moveTo(8, 9);
        ctx.lineTo(17, 13);
        ctx.lineTo(13, 18);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case "tofu": {
        if (!it.broken) {
          // 綺麗な絹ごし豆腐／すき焼きは焼き豆腐（プルプル時は警告枠）
          const sukiyakiTofu = isSukiyakiMode();
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          roundRect(ctx, -14, -13, 30, 28, 5);
          ctx.fill();

          ctx.fillStyle = sukiyakiTofu ? "#fff7e6" : "#fffdf7";
          ctx.strokeStyle =
            it.stress > 0.3
              ? isKimchiMode() || sukiyakiTofu
                ? "#ffe066"
                : "#fa5252"
              : isKimchiMode() || sukiyakiTofu
              ? "#6b5a46"
              : "#d8ccb8";
          ctx.lineWidth = it.stress > 0.3 ? 2.8 : isKimchiMode() || sukiyakiTofu ? 2.1 : 1.8;
          roundRect(ctx, -15, -14, 30, 28, 5);
          ctx.fill();
          ctx.stroke();

          if (sukiyakiTofu) {
            // 焼き豆腐のこんがり焼き目ライン
            ctx.strokeStyle = "#b06d2c";
            ctx.lineWidth = 2.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(-10, -7);
            ctx.lineTo(10, -7);
            ctx.moveTo(-10, 0);
            ctx.lineTo(10, 0);
            ctx.moveTo(-10, 7);
            ctx.lineTo(10, 7);
            ctx.stroke();
          } else {
            // 表面のツヤと木綿目
            ctx.strokeStyle = "rgba(200, 185, 160, 0.45)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-9, -6);
            ctx.lineTo(9, -6);
            ctx.moveTo(-9, 3);
            ctx.lineTo(9, 3);
            ctx.stroke();
          }
        } else {
          // 崩れた豆腐（木綿くず）
          const crumbs = [
            { x: -8, y: -5, r: 7 },
            { x: 6, y: -6, r: 6.5 },
            { x: -3, y: 6, r: 7.5 },
            { x: 9, y: 5, r: 5.5 },
            { x: -11, y: 5, r: 4.5 },
            { x: 1, y: -1, r: 6 },
          ];
          ctx.fillStyle = isSukiyakiMode() ? "#f5e8ce" : "#f3eee1";
          ctx.strokeStyle = isKimchiMode() || isSukiyakiMode() ? "#6b5a46" : "#b8ab96";
          ctx.lineWidth = 1.4;
          crumbs.forEach((c) => {
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        break;
      }

      case "hakusai": {
        // 白菜（フリル状の黄緑の葉＋白い芯。小皿の上では少しコンパクトに描画）
        const lr = it.state === "bowl" || it.state === "disposed" ? 20 : 27;

        ctx.fillStyle = "rgba(60, 30, 5, 0.25)";
        ctx.beginPath();
        ctx.ellipse(2, 3, lr, lr * 0.76, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(169, 227, 75, 0.94)";
        ctx.strokeStyle = "#5c940d";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const lobes = 10;
        for (let i = 0; i <= lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const wave = 1 + Math.sin(i * 3.1) * 0.08;
          const rx = Math.cos(a) * lr * wave;
          const ry = Math.sin(a) * lr * 0.76 * wave;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 白い芯
        ctx.fillStyle = "rgba(248, 250, 235, 0.94)";
        ctx.beginPath();
        ctx.ellipse(-lr * 0.26, 0, lr * 0.5, lr * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();

        // 葉脈
        ctx.strokeStyle = "rgba(130, 175, 60, 0.55)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-lr * 0.58, 0);
        ctx.lineTo(lr * 0.52, 0);
        ctx.moveTo(-lr * 0.1, 0);
        ctx.lineTo(lr * 0.34, -lr * 0.34);
        ctx.moveTo(-lr * 0.1, 0);
        ctx.lineTo(lr * 0.34, lr * 0.34);
        ctx.stroke();
        break;
      }

      case "nira": {
        // ニラの束（赤スープに映える鮮やかな緑＋くっきり暗緑輪郭）
        ctx.lineCap = "round";
        const blades = [
          { y0: -6, cy: -10, y1: -5 },
          { y0: 0, cy: -3, y1: 1 },
          { y0: 6, cy: 4, y1: 7 },
        ];
        // 落ち影
        ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
        ctx.lineWidth = 6.5;
        blades.forEach((b) => {
          ctx.beginPath();
          ctx.moveTo(-16, b.y0 + 2);
          ctx.quadraticCurveTo(0, b.cy + 2, 17, b.y1 + 2);
          ctx.stroke();
        });
        // 濃い輪郭
        ctx.strokeStyle = "#123b1a";
        ctx.lineWidth = 7.2;
        blades.forEach((b) => {
          ctx.beginPath();
          ctx.moveTo(-17, b.y0);
          ctx.quadraticCurveTo(0, b.cy, 17, b.y1);
          ctx.stroke();
        });
        // 鮮やかな緑本体
        ctx.strokeStyle = "#40c057";
        ctx.lineWidth = 4.2;
        blades.forEach((b) => {
          ctx.beginPath();
          ctx.moveTo(-17, b.y0);
          ctx.quadraticCurveTo(0, b.cy, 17, b.y1);
          ctx.stroke();
        });
        // 根元の淡い黄緑ハイライト
        ctx.strokeStyle = "#d8f5a2";
        ctx.lineWidth = 2.4;
        blades.forEach((b) => {
          ctx.beginPath();
          ctx.moveTo(-16, b.y0);
          ctx.lineTo(-9, b.y0 - 0.5);
          ctx.stroke();
        });
        break;
      }

      case "enoki": {
        // えのき房（クリーム色の茎束＋小さな丸い傘×6＋くっきり輪郭）
        ctx.lineCap = "round";
        const stalks = [
          { ex: 13, ey: -9 },
          { ex: 15, ey: -4 },
          { ex: 16, ey: 1 },
          { ex: 14, ey: 6 },
          { ex: 11, ey: 10 },
        ];
        // 落ち影
        ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
        ctx.lineWidth = 5;
        stalks.forEach((st) => {
          ctx.beginPath();
          ctx.moveTo(-13, 2);
          ctx.quadraticCurveTo(0, st.ey * 0.4 + 2, st.ex, st.ey + 2);
          ctx.stroke();
        });
        // 茎の外枠
        ctx.strokeStyle = "#5c452d";
        ctx.lineWidth = 5.2;
        stalks.forEach((st) => {
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.quadraticCurveTo(0, st.ey * 0.4, st.ex, st.ey);
          ctx.stroke();
        });
        // 茎の白い中身
        ctx.strokeStyle = "#fff9db";
        ctx.lineWidth = 2.8;
        stalks.forEach((st) => {
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.quadraticCurveTo(0, st.ey * 0.4, st.ex, st.ey);
          ctx.stroke();
        });
        // 根元の結束部
        ctx.fillStyle = "#f3e2b3";
        ctx.strokeStyle = "#5c452d";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-13, 0, 4.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 先端の小さな丸い傘
        ctx.fillStyle = "#fffbe6";
        ctx.strokeStyle = "#5c452d";
        ctx.lineWidth = 1.5;
        stalks.forEach((st) => {
          ctx.beginPath();
          ctx.arc(st.ex, st.ey, 3.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        break;
      }

      case "negi": {
        // 斜め切りの長ねぎ（白い筒＋緑端＋断面年輪＋くっきり輪郭）
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.beginPath();
        ctx.ellipse(2, 3, 18, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // 本体
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#233d21";
        ctx.lineWidth = 2.2;
        roundRect(ctx, -17, -8, 34, 16, 8);
        ctx.fill();

        // 左端を淡い緑にグラデ塗り
        ctx.save();
        roundRect(ctx, -17, -8, 34, 16, 8);
        ctx.clip();
        const ng = ctx.createLinearGradient(-17, 0, 4, 0);
        ng.addColorStop(0, "#51cf66");
        ng.addColorStop(0.5, "#b2f2bb");
        ng.addColorStop(1, "#ffffff");
        ctx.fillStyle = ng;
        ctx.fillRect(-18, -9, 24, 18);
        ctx.restore();

        // 輪郭を再描画
        ctx.strokeStyle = "#233d21";
        ctx.lineWidth = 2.2;
        roundRect(ctx, -17, -8, 34, 16, 8);
        ctx.stroke();

        // 右側の斜め切り断面（年輪）
        ctx.fillStyle = "#f8fff5";
        ctx.strokeStyle = "#40c057";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(10, 0, 6.2, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#8ce99a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(10, 0, 3.2, 3.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case "tsumire": {
        // 鶏つみれ団子（ネギ粒入り）
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.beginPath();
        ctx.arc(2, 3, 14, 0, Math.PI * 2);
        ctx.fill();

        const tg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 14);
        tg.addColorStop(0, "#f3d9bf");
        tg.addColorStop(1, "#bfa084");
        ctx.fillStyle = tg;
        ctx.strokeStyle = "#7f634b";
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // ネギ・生姜の粒々
        ctx.fillStyle = "#5c940d";
        [
          [-4, -3],
          [5, -2],
          [-1, 5],
          [4, 5],
        ].forEach(([nx, ny]) => {
          ctx.beginPath();
          ctx.arc(nx, ny, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }

      case "shungiku": {
        // 春菊（ギザギザの濃い緑葉＋明るい葉脈＋くっきり輪郭）
        ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
        ctx.beginPath();
        ctx.ellipse(2, 3, 18, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        const leaves = [
          { x: -5, y: -4, r: 10, rot: -0.35 },
          { x: 6, y: -3, r: 10.5, rot: 0.35 },
          { x: 1, y: 5, r: 10, rot: 0.1 },
        ];
        leaves.forEach((lf) => {
          ctx.save();
          ctx.translate(lf.x, lf.y);
          ctx.rotate(lf.rot);
          ctx.fillStyle = "#2f9e44";
          ctx.strokeStyle = "#0e3b17";
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          const pts = 10;
          for (let i = 0; i <= pts; i++) {
            const a = (i / pts) * Math.PI * 2;
            const rad = lf.r * (i % 2 === 0 ? 1.05 : 0.72);
            const lx = Math.cos(a) * rad;
            const ly = Math.sin(a) * rad * 0.82;
            if (i === 0) ctx.moveTo(lx, ly);
            else ctx.lineTo(lx, ly);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // 明るい葉脈ハイライト
          ctx.strokeStyle = "#8ce99a";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-lf.r * 0.55, 0);
          ctx.lineTo(lf.r * 0.55, 0);
          ctx.stroke();
          ctx.restore();
        });
        break;
      }

      case "shiitake": {
        // 飾り切り入りしいたけ
        ctx.fillStyle = "rgba(0,0,0,0.24)";
        ctx.beginPath();
        ctx.arc(2, 3, 15, 0, Math.PI * 2);
        ctx.fill();

        const sg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
        sg.addColorStop(0, isSukiyakiMode() ? "#9c6634" : "#7f4f24");
        sg.addColorStop(1, isSukiyakiMode() ? "#5e3818" : "#4a2c11");
        ctx.fillStyle = sg;
        ctx.strokeStyle = isSukiyakiMode() ? "#d8c3a5" : "#2e1a08";
        ctx.lineWidth = isSukiyakiMode() ? 1.8 : 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 十字の飾り切り（白い星型）
        ctx.strokeStyle = "#f5ebe0";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.stroke();
        break;
      }

      case "fine": {
        // もやし・春雨・マロニー・しらたき
        ctx.lineCap = "round";
        if (it.subtype === "moyashi") {
          ctx.strokeStyle = "#fff9db";
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(-9, -2);
          ctx.quadraticCurveTo(0, 4, 9, -1);
          ctx.stroke();
          // 黄色い豆頭
          ctx.fillStyle = "#ffd43b";
          ctx.beginPath();
          ctx.ellipse(10, -1, 3.2, 2.2, 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (it.subtype === "malony") {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(10, 0);
          ctx.stroke();
        } else if (it.subtype === "shirataki") {
          // しらたき（濃い割り下の上でもくっきり白い波打ち白滝束）
          ctx.strokeStyle = "rgba(255, 252, 245, 0.92)";
          ctx.lineWidth = 2.2;
          [-2.5, 2.5].forEach((dy) => {
            ctx.beginPath();
            ctx.moveTo(-11, dy - 2);
            ctx.bezierCurveTo(-4, dy + 4, 4, dy - 4, 11, dy + 2);
            ctx.stroke();
          });
          // 結び目アクセント
          ctx.fillStyle = "#f1f3f5";
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.6, 3.6, 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 春雨
          ctx.strokeStyle = isKimchiMode() ? "rgba(255, 255, 255, 0.9)" : "rgba(241, 243, 245, 0.8)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-10, -3);
          ctx.bezierCurveTo(-3, 5, 3, -5, 10, 3);
          ctx.stroke();
        }
        break;
      }

      case "aku": {
        // 灰汁（茶色〜灰紫のモコモコ泡のかたまり）
        const blobs = [
          { x: 0, y: 0, r: 10 },
          { x: -8, y: -3, r: 7.5 },
          { x: 8, y: -2, r: 7 },
          { x: -4, y: 6, r: 7 },
          { x: 6, y: 5, r: 6.5 },
        ];
        ctx.fillStyle = isKimchiMode() || isSukiyakiMode() ? "rgba(136, 118, 108, 0.93)" : "rgba(105, 86, 74, 0.88)";
        ctx.strokeStyle = isKimchiMode() || isSukiyakiMode() ? "rgba(46, 30, 24, 0.95)" : "rgba(62, 47, 38, 0.9)";
        ctx.lineWidth = 1.6;
        blobs.forEach((bl) => {
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        // 気泡のぶつぶつ＋「アク」ミニ文字
        ctx.fillStyle = "rgba(230, 212, 198, 0.78)";
        ctx.beginPath();
        ctx.arc(-5, -4, 2.2, 0, Math.PI * 2);
        ctx.arc(5, -3, 1.8, 0, Math.PI * 2);
        ctx.arc(1, 5, 2.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.font = "900 8px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("アク", 0, 0.5);
        break;
      }
    }

    ctx.restore();
  }

  function drawSteam() {
    const mode = getModeCfg();
    const maxAlpha = mode.colors.steamMaxAlpha || 0.22;
    const steamRgb = mode.colors.steamRgb || "255, 250, 242";
    for (const s of steamParticles) {
      const alpha = Math.sin(s.life * Math.PI) * maxAlpha;
      ctx.save();
      ctx.fillStyle = `rgba(${steamRgb}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.7 + s.life * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawActiveToolAndHeldItems() {
    if (gameState !== "playing") return;
    const mode = getModeCfg();

    if (currentTool === "chopsticks") {
      if (pointer.grabbedItem) {
        // 持ち上げ中の具材の落ち影
        ctx.save();
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.beginPath();
        ctx.ellipse(pointer.x + 6, pointer.y + 14, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawIngredient(pointer.grabbedItem, false);

        // 豆腐の危険プルプルゲージ表示
        if (
          pointer.grabbedItem.type === "tofu" &&
          !pointer.grabbedItem.broken &&
          pointer.grabbedItem.stress > 0.12
        ) {
          const st = Math.min(1, pointer.grabbedItem.stress / CFG.tofu.breakThreshold);
          ctx.save();
          ctx.fillStyle = "rgba(0,0,0,0.65)";
          roundRect(ctx, pointer.x - 20, pointer.y - 30, 40, 6, 3);
          ctx.fill();
          ctx.fillStyle = st > 0.65 ? "#ff3b30" : "#fcc419";
          roundRect(ctx, pointer.x - 20, pointer.y - 30, 40 * st, 6, 3);
          ctx.fill();
          ctx.restore();
        }
      }

      if (pointer.active) {
        drawChopsticksCursor(pointer.x, pointer.y, Boolean(pointer.grabbedItem));
      }
    } else if (currentTool === "ladle") {
      if (pointer.ladle.carrying) {
        const l = pointer.ladle;
        const isGreedy = l.radius >= CFG.ladle.greedyRadiusThreshold;

        ctx.save();
        ctx.translate(pointer.x, pointer.y);

        // お玉の柄
        ctx.strokeStyle = "#ced4da";
        ctx.lineWidth = 6.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(l.radius * 0.65, l.radius * 0.65);
        ctx.lineTo(l.radius + 48, l.radius + 48);
        ctx.stroke();

        // お玉のボウル部分
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.arc(3, 6, l.radius, 0, Math.PI * 2);
        ctx.fill();

        const lg = ctx.createRadialGradient(-6, -6, 3, 0, 0, l.radius);
        lg.addColorStop(0, "#f8f9fa");
        lg.addColorStop(0.85, "#adb5bd");
        lg.addColorStop(1, "#495057");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, l.radius, 0, Math.PI * 2);
        ctx.fill();

        // すくったスープ（モード別カラー）
        ctx.fillStyle = mode.colors.ladleSoup;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(8, l.radius - 5), 0, Math.PI * 2);
        ctx.fill();

        // 欲張り吸引リング（大きくなりすぎるとオレンジ警告）
        ctx.strokeStyle = isGreedy ? "#ff6b6b" : "#ffe066";
        ctx.lineWidth = isGreedy ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, l.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (isGreedy && l.dipping) {
          ctx.fillStyle = "#ffe3e3";
          ctx.font = "800 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("大すくい(具材混入注意!)", 0, -l.radius - 8);
        }

        ctx.restore();

        // お玉の中の具材描画
        for (const it of l.capturedItems) {
          drawIngredient(it, false);
        }
      } else if (pointer.active) {
        // 鍋の外でお玉を持っている時
        ctx.save();
        ctx.translate(pointer.x, pointer.y);
        ctx.strokeStyle = "#ced4da";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(12, 12);
        ctx.lineTo(48, 48);
        ctx.stroke();
        ctx.fillStyle = "rgba(206, 212, 218, 0.7)";
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawChopsticksCursor(x, y, closed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#d9a05b";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";

    const gap = closed ? 4 : 11;
    // 上の箸
    ctx.beginPath();
    ctx.moveTo(4, -gap);
    ctx.lineTo(76, -54 - gap * 0.5);
    ctx.stroke();

    // 下の箸
    ctx.strokeStyle = "#b87d3b";
    ctx.beginPath();
    ctx.moveTo(4, gap);
    ctx.lineTo(82, -36 + gap * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawEffectsAndBubbles() {
    // パーティクル
    for (const p of fxParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // メンバー吹き出しセリフ
    for (const b of bowls) {
      if (b.speechTimer > 0 && b.speech) {
        const alpha = Math.min(1, b.speechTimer * 3);
        const bx = b.id % 2 === 0 ? b.avatarX + 46 : b.avatarX - 46;
        const by = b.id < 2 ? b.avatarY - 28 : b.avatarY - 30;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "800 10.5px sans-serif";
        const tw = ctx.measureText(b.speech).width + 14;
        const clampedX = Math.max(tw / 2 + 6, Math.min(VW - tw / 2 - 6, bx));

        ctx.fillStyle = "#fff9db";
        ctx.strokeStyle = "#e67700";
        ctx.lineWidth = 1.8;
        roundRect(ctx, clampedX - tw / 2, by - 11, tw, 22, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#2b1910";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.speech, clampedX, by + 0.5);
        ctx.restore();
      }
    }

    // フローティングテキスト
    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = `900 ${ft.size}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(25, 12, 5, 0.85)";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function roundRect(context, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + rad, y);
    context.arcTo(x + w, y, x + w, y + h, rad);
    context.arcTo(x + w, y + h, x, y + h, rad);
    context.arcTo(x, y + h, x, y, rad);
    context.arcTo(x, y, x + w, y, rad);
    context.closePath();
  }

  // =========================================================
  // メインループ＆イベント登録
  // =========================================================
  function loop(ts) {
    if (!lastTimestamp) lastTimestamp = ts;
    const rawDt = (ts - lastTimestamp) / 1000;
    lastTimestamp = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // イベントリスナー
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("load", resizeCanvas);
  if (window.ResizeObserver) {
    new ResizeObserver(() => resizeCanvas()).observe(stageWrap);
  }

  // スマホ誤操作防止（ダブルタップズーム・コンテキストメニュー・ジェスチャー抑止）
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });
  document.addEventListener(
    "touchmove",
    (e) => {
      if (gameState === "playing") {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  if (modeBtnYosenabe) {
    modeBtnYosenabe.addEventListener("click", () => {
      SFX.init();
      SFX.playSwitch(false);
      selectMode("yosenabe");
    });
  }

  if (modeBtnKimchi) {
    modeBtnKimchi.addEventListener("click", () => {
      SFX.init();
      SFX.playSwitch(true);
      selectMode("kimchi");
    });
  }

  if (modeBtnSukiyaki) {
    modeBtnSukiyaki.addEventListener("click", () => {
      SFX.init();
      SFX.playSwitch(true);
      selectMode("sukiyaki");
    });
  }

  btnChopsticks.addEventListener("click", () => {
    SFX.init();
    setTool("chopsticks", true);
  });

  btnLadle.addEventListener("click", () => {
    SFX.init();
    setTool("ladle", true);
  });

  finishBtn.addEventListener("click", () => {
    SFX.init();
    if (gameState === "playing" && !finishBtn.disabled) {
      finishGame();
    }
  });

  startBtn.addEventListener("click", () => {
    SFX.init();
    initRound(true);
  });

  retryBtn.addEventListener("click", () => {
    SFX.init();
    initRound(true);
  });

  if (backToTitleBtn) {
    backToTitleBtn.addEventListener("click", () => {
      SFX.init();
      resultModal.classList.add("hidden");
      startOverlay.classList.remove("hidden");
      updateModeUI();
      initRound(false);
    });
  }

  shareBtn.addEventListener("click", () => {
    shareResult();
  });

  muteBtn.addEventListener("click", () => {
    const muted = SFX.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  // PC向けキーボードショートカット（Spaceで箸・お玉切替、R/Enterでリザルトから即リトライ）
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      if (gameState === "playing") {
        toggleTool();
      } else if (gameState === "title") {
        SFX.init();
        initRound(true);
      }
    } else if ((e.code === "KeyR" || e.code === "Enter") && gameState === "result") {
      e.preventDefault();
      SFX.init();
      initRound(true);
    }
  });

  // 起動
  updateModeUI();
  resizeCanvas();
  initRound(false);
  requestAnimationFrame(loop);
})();
