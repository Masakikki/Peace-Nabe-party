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
  const timerText = document.getElementById("timerText");
  const muteBtn = document.getElementById("muteBtn");
  const btnChopsticks = document.getElementById("btnChopsticks");
  const btnLadle = document.getElementById("btnLadle");
  const finishBtn = document.getElementById("finishBtn");
  const bottomBar = document.getElementById("bottomBar");
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const resultModal = document.getElementById("resultModal");
  const resultTitleText = document.getElementById("resultTitleText");
  const resultEndingText = document.getElementById("resultEndingText");
  const resPeace = document.getElementById("resPeace");
  const resTime = document.getElementById("resTime");
  const resScore = document.getElementById("resScore");
  const resBreakdown = document.getElementById("resBreakdown");
  const memberSummaryGrid = document.getElementById("memberSummaryGrid");
  const shareBtn = document.getElementById("shareBtn");
  const retryBtn = document.getElementById("retryBtn");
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

  // 具材メタデータ
  const ITEM_META = {
    meat: { label: "肉", icon: "🥩", category: "major", grabRadius: 23 },
    shrimp: { label: "エビ", icon: "🦐", category: "major", grabRadius: 22 },
    tofu: { label: "豆腐", icon: "⬜", category: "normal", grabRadius: 22 },
    hakusai: { label: "白菜", icon: "🥬", category: "normal", grabRadius: 25 },
    tsumire: { label: "つみれ", icon: "🍡", category: "normal", grabRadius: 20 },
    shiitake: { label: "しいたけ", icon: "🍄", category: "normal", grabRadius: 21 },
    fine: { label: "細具材", icon: "🍜", category: "fine", grabRadius: 14 },
    aku: { label: "アク", icon: "🫧", category: "aku", grabRadius: 19 },
  };

  // スケーリング状態
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let dpr = 1;

  // ゲーム状態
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

    // 4人の小皿初期化
    bowls = CFG.members.map((m, idx) => {
      const pos = BOWL_POSITIONS[idx];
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
        soup: 0, // 杯単位（目安 1.0杯）
        akuCount: 0,
        bounce: 0,
        speech: "",
        speechTimer: 0,
        counts: {
          meat: 0,
          shrimp: 0,
          tofu: 0,
          hakusai: 0,
          tsumire: 0,
          shiitake: 0,
          fine: 0,
        },
        brokenTofuInBowl: 0,
      };
    });

    items = [];
    let nextId = 1;

    // 1. 細かい具材（もやし・春雨・マロニー）
    const fineSubtypes = ["moyashi", "harusame", "malony"];
    for (let i = 0; i < CFG.counts.fineMix; i++) {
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

    // 2. 固形具材の初期位置を作成（重なり用白菜以外の座標を分散生成）
    const coverCount = Math.min(CFG.counts.hiddenMeat, CFG.counts.hakusai, CFG.counts.meat);
    const freeHakusaiCount = Math.max(0, CFG.counts.hakusai - coverCount);
    const totalScatteredSolids =
      CFG.counts.meat +
      CFG.counts.shrimp +
      CFG.counts.tofu +
      freeHakusaiCount +
      CFG.counts.tsumire +
      CFG.counts.shiitake;
    const solidPts = scatteredPositions(totalScatteredSolids, 0.74, 28);
    let ptIdx = 0;
    const hiddenMeats = [];

    // 肉（うち coverCount 枚は白菜の下に沈める）
    for (let i = 0; i < CFG.counts.meat; i++) {
      const p = solidPts[ptIdx++];
      const isHidden = i < coverCount;
      const meatObj = {
        id: nextId++,
        type: "meat",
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
        hiddenMeats.push(meatObj);
      }
    }

    // 白菜（4枚：一部は隠れ肉の上に重なって配置し、どかすまで一緒に漂う）
    for (let i = 0; i < CFG.counts.hakusai; i++) {
      let hx, hy;
      let coveringMeatId = null;
      let coverOffX = 0;
      let coverOffY = 0;
      if (i < hiddenMeats.length) {
        const targetMeat = hiddenMeats[i];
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
        type: "hakusai",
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

    // エビ
    for (let i = 0; i < CFG.counts.shrimp; i++) {
      const p = solidPts[ptIdx++];
      items.push({
        id: nextId++,
        type: "shrimp",
        x: p.x,
        y: p.y,
        vx: randRange(-4, 4),
        vy: randRange(-4, 4),
        angle: randRange(0, Math.PI * 2),
        state: "pot",
        bowlId: null,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // 豆腐（崩れギミック付き）
    for (let i = 0; i < CFG.counts.tofu; i++) {
      const p = solidPts[ptIdx++];
      items.push({
        id: nextId++,
        type: "tofu",
        x: p.x,
        y: p.y,
        vx: randRange(-3, 3),
        vy: randRange(-3, 3),
        angle: randRange(-0.25, 0.25),
        state: "pot",
        bowlId: null,
        stress: 0,
        broken: false,
        wobbleOffset: 0,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // つみれ
    for (let i = 0; i < CFG.counts.tsumire; i++) {
      const p = solidPts[ptIdx++];
      items.push({
        id: nextId++,
        type: "tsumire",
        x: p.x,
        y: p.y,
        vx: randRange(-4, 4),
        vy: randRange(-4, 4),
        angle: randRange(0, Math.PI * 2),
        state: "pot",
        bowlId: null,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // しいたけ
    for (let i = 0; i < CFG.counts.shiitake; i++) {
      const p = solidPts[ptIdx++];
      items.push({
        id: nextId++,
        type: "shiitake",
        x: p.x,
        y: p.y,
        vx: randRange(-4, 4),
        vy: randRange(-4, 4),
        angle: randRange(-0.4, 0.4),
        state: "pot",
        bowlId: null,
        scale: 1,
        bobPhase: randRange(0, Math.PI * 2),
      });
    }

    // 3. アク（灰汁）鍋の表面にふわふわ浮く
    const akuPts = scatteredPositions(CFG.counts.aku, 0.68, 48);
    for (let i = 0; i < CFG.counts.aku; i++) {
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
    for (let i = 0; i < 10; i++) {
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

  function isCoveredByHakusai(meatItem) {
    for (const it of items) {
      if (it.type === "hakusai" && it.state === "pot") {
        const d = Math.hypot(meatItem.x - it.x, meatItem.y - it.y);
        if (d < 21) {
          return true;
        }
      }
    }
    return false;
  }

  function updateSubmergedMeats() {
    for (const it of items) {
      if (it.type === "meat" && it.state === "pot") {
        it.submerged = isCoveredByHakusai(it);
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

    // 鍋の中で重なっている白菜があるか確認（沈んだ肉より上の白菜を優先して掴む）
    let coveringHakusai = null;
    let coveringDist = Infinity;
    for (const it of items) {
      if (it.state === "pot" && it.type === "hakusai") {
        const d = Math.hypot(x - it.x, y - it.y);
        if (d <= ITEM_META.hakusai.grabRadius + 6 && d < coveringDist) {
          coveringDist = d;
          coveringHakusai = it;
        }
      }
    }

    // 箸で掴める固形具材を探す（白菜も含む）
    let bestItem = null;
    let bestScore = Infinity;
    const grabOrder = ["hakusai", "meat", "shrimp", "tofu", "tsumire", "shiitake"];

    for (const it of items) {
      if (it.state !== "pot") continue;
      if (!grabOrder.includes(it.type)) continue;
      const meta = ITEM_META[it.type];
      const d = Math.hypot(x - it.x, y - it.y);
      if (d <= meta.grabRadius + 8) {
        // 白菜の下に沈んでいる肉は、上に被さっている白菜が指の下にある間は白菜を優先
        if (it.type === "meat" && it.submerged && coveringHakusai && coveringDist < 24) {
          continue;
        }
        // 表面にある白菜は少し掴みやすく優先補正
        const effectiveDist = it.type === "hakusai" ? d - 3 : d;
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
      if (bestItem.type === "hakusai") {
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
        // 欲張ってお玉を大きく広げすぎると、周囲の肉・エビ・豆腐・つみれ等まで混ざってしまう！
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
      // 小皿以外の場所（鍋の中・机）で離したら鍋へ（白菜を横にどかす操作もここで成立）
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

    const targetBowl = findBowlAt(x, y, 22);
    if (targetBowl) {
      // 小皿にスープと中身を注ぐ！
      targetBowl.soup += ladle.soupAmount;
      targetBowl.bounce = 1.0;
      potSoupRemaining = Math.max(1.2, potSoupRemaining - ladle.soupAmount * 0.55);
      SFX.playSplash(true);
      spawnBurst(targetBowl.x, targetBowl.y, "#f59f00", 8, 85);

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

    // 皿の中で見やすい位置に配置
    const typeAngleMap = {
      meat: -2.2,
      shrimp: -0.7,
      hakusai: -1.45,
      tofu: 0.8,
      tsumire: 2.2,
      shiitake: 3.0,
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
    }
  }

  function checkReadyOrAutoFinish() {
    // 誰かの小皿に1つでも具材またはスープが入ったら完了ボタンを有効化
    finishBtn.disabled = !hasAnyServed();

    const remainingMainSolids = items.filter(
      (it) =>
        it.state === "pot" &&
        ["meat", "shrimp", "tofu", "hakusai", "tsumire", "shiitake"].includes(it.type)
    ).length;

    const remainingAllPot = items.filter((it) => it.state === "pot").length;
    const allHaveSoup = bowls.every((b) => b.soup >= 0.2);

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
        if (it.type === "hakusai" && it.coveringMeatId) {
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

    const maxMeat = Math.max(...bowls.map((b) => b.counts.meat));
    const maxShrimp = Math.max(...bowls.map((b) => b.counts.shrimp));
    const meatInPot = items.filter((it) => it.state === "pot" && it.type === "meat").length;
    const shrimpInPot = items.filter((it) => it.state === "pot" && it.type === "shrimp").length;

    // 誰かが2個以上独占しているのに自分が0個、または配り終わったのに自分だけ0個なら激怒！
    if (
      (maxMeat >= 2 && bowl.counts.meat === 0) ||
      (meatInPot === 0 && maxMeat >= 1 && bowl.counts.meat === 0) ||
      (maxShrimp >= 2 && bowl.counts.shrimp === 0) ||
      (shrimpInPot === 0 && maxShrimp >= 1 && bowl.counts.shrimp === 0)
    ) {
      return "angry";
    }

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

    const SC = CFG.scoring;
    let peace = SC.basePeace;
    const tags = [];

    const diffOf = (key) => {
      const arr = bowls.map((b) => b.counts[key]);
      return Math.max(...arr) - Math.min(...arr);
    };

    // 1. 重要具材（肉・エビ）の偏り
    const meatDiff = diffOf("meat");
    const shrimpDiff = diffOf("shrimp");
    if (meatDiff > 0) {
      const p = meatDiff * SC.majorImbalancePenalty;
      peace -= p;
      tags.push({ text: `肉の偏り -${p}%`, good: false });
    }
    if (shrimpDiff > 0) {
      const p = shrimpDiff * SC.majorImbalancePenalty;
      peace -= p;
      tags.push({ text: `エビの偏り -${p}%`, good: false });
    }

    // 2. 通常具材（豆腐・白菜・つみれ・しいたけ）の偏り
    const tofuDiff = diffOf("tofu");
    const hakusaiDiff = diffOf("hakusai");
    const tsumireDiff = diffOf("tsumire");
    const shiitakeDiff = diffOf("shiitake");
    const normalDiffSum = tofuDiff + hakusaiDiff + tsumireDiff + shiitakeDiff;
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

    // 4. スープ量の偏り＆入れ忘れ
    const soups = bowls.map((b) => b.soup);
    const maxSoup = Math.max(...soups);
    const minSoup = Math.min(...soups);
    const soupDiff = maxSoup - minSoup;
    const emptySoupCount = bowls.filter((b) => b.soup < 0.15).length;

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

    // 5. 鍋に残した（またはアク捨て皿に誤廃棄した）未配分具材の減点
    const unservedMajor = items.filter(
      (it) => it.state !== "bowl" && (it.type === "meat" || it.type === "shrimp")
    ).length;
    const unservedNormal = items.filter(
      (it) =>
        it.state !== "bowl" &&
        (it.type === "tofu" ||
          it.type === "hakusai" ||
          it.type === "tsumire" ||
          it.type === "shiitake")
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

    // 8. アク捨て成功ボーナス
    if (disposedAkuCount > 0) {
      const bonusPeace = disposedAkuCount * SC.akuDisposedPeaceBonus;
      peace += bonusPeace;
      tags.push({
        text: `✨アク除去×${disposedAkuCount} (+${disposedAkuCount * SC.akuDisposedScoreBonus}pt)`,
        good: true,
      });
    }

    peace = Math.max(0, Math.min(100, Math.round(peace)));
    if (tags.length === 0 || (tags.every((t) => t.good) && peace === 100)) {
      tags.unshift({ text: "🎉 完全均等パーフェクト！", good: true });
    }

    // 最終スコア計算（平和度 × タイムボーナス）
    // 平和度の重み指数により、速くても偏っていると伸びず、均等×爆速で爆発的に伸びる
    const clampedTime = Math.max(SC.minClampTimeSec, elapsedSec);
    const timeBonus = SC.baseTimeMultiplier * (SC.targetTimeSec / clampedTime);
    const peaceWeight = Math.pow(peace / 100, SC.peaceExponent - 1);
    const baseScore = Math.round(peace * peaceWeight * timeBonus);
    const akuBonusScore = peace > 0 ? disposedAkuCount * SC.akuDisposedScoreBonus : 0;
    const finalScore = baseScore + akuBonusScore;

    // 称号と結末メッセージの決定（一番インパクトの大きいトラブルを優先）
    const ending = determineEnding({
      peace,
      totalAkuInPlates,
      meatDiff,
      shrimpDiff,
      brokenTofuCount,
      soupDiff,
      maxSoup,
      minSoup,
      emptySoupCount,
    });

    lastResultSummary = {
      peace,
      timeStr: elapsedSec.toFixed(2),
      finalScore,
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

  function soupLabelText(soupVal) {
    if (soupVal < 0.15) return "カラカラ🏜️";
    if (soupVal < 0.55) return "少なめ";
    if (soupVal <= 1.35) return "ちょうど良い✨";
    return "タプタプ🌊";
  }

  function moodEmojiForResult(bowl) {
    if (bowl.akuCount > 0) return "🤢";
    if (bowl.counts.meat === 0 || bowl.counts.shrimp === 0) return "😠";
    if (bowl.brokenTofuInBowl > 0) return "😐";
    if (bowl.soup < 0.15 || bowl.soup > 1.6) return "😅";
    return "😊";
  }

  function renderResultModal(summary, tags) {
    resultTitleText.textContent = summary.title;
    resultEndingText.textContent = summary.message;
    resPeace.innerHTML = `${summary.peace}<small>%</small>`;
    resTime.innerHTML = `${summary.timeStr}<small>秒</small>`;
    resScore.textContent = summary.finalScore.toLocaleString();

    // 内訳タグ
    resBreakdown.innerHTML = "";
    tags.slice(0, 5).forEach((t) => {
      const span = document.createElement("span");
      span.className = `b-tag ${t.good ? "good" : "bad"}`;
      span.textContent = t.text;
      resBreakdown.appendChild(span);
    });

    // 4人の小皿サマリー
    memberSummaryGrid.innerHTML = "";
    bowls.forEach((b) => {
      const emoji = moodEmojiForResult(b);
      const isUnhappy = emoji === "🤢" || emoji === "😠";
      const card = document.createElement("div");
      card.className = `member-card ${isUnhappy ? "unhappy" : ""}`;

      const akuBadge = b.akuCount > 0 ? ` <strong style="color:#c92a2a">🫧アク${b.akuCount}</strong>` : "";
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
      memberSummaryGrid.appendChild(card);
    });

    resultModal.classList.remove("hidden");
  }

  async function shareResult() {
    if (!lastResultSummary) return;
    const { peace, timeStr, finalScore, title, message } = lastResultSummary;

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
      `🍲『鍋パの平和を保て！』`,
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

    // 4. 鍋の中の具材（レイヤー順：細具材 → 沈んだ肉 → 白菜の葉 → 通常固形具材 → アク）
    drawPotContents();

    // 5. 小皿の上の具材・アク捨て皿の上の具材（白菜を下に敷いて他の具材を見やすく描画）
    for (const it of items) {
      if ((it.state === "bowl" || it.state === "disposed") && it.type === "hakusai") {
        drawIngredient(it, false);
      }
    }
    for (const it of items) {
      if ((it.state === "bowl" || it.state === "disposed") && it.type !== "hakusai") {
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

    // 小皿の中のスープ描画
    if (b.soup > 0.02) {
      const soupFillRatio = Math.min(1.0, b.soup / 1.35);
      const sr = 12 + (b.r - 18) * Math.sqrt(soupFillRatio);
      ctx.fillStyle = b.akuCount > 0 ? "rgba(125, 102, 85, 0.78)" : "rgba(222, 138, 42, 0.68)";
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // メンバー顔アイコン＋名前ラベル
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

    ctx.restore();
  }

  function drawBowlMiniTracker(b) {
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

    // 6つの固形具材ドット（肉・エビ・豆腐・白菜・つみれ・椎茸）＋右端に汁バー
    const keys = [
      { k: "meat", col: "#ff6b6b", label: "肉" },
      { k: "shrimp", col: "#ff922b", label: "海" },
      { k: "tofu", col: "#f8f9fa", label: "豆" },
      { k: "hakusai", col: "#a9e34b", label: "白" },
      { k: "tsumire", col: "#d0bfff", label: "つ" },
      { k: "shiitake", col: "#c08552", label: "茸" },
    ];

    keys.forEach((entry, i) => {
      const ix = cx - 49 + i * 14;
      const cnt = b.counts[entry.k];
      ctx.beginPath();
      ctx.arc(ix, cy, 5.8, 0, Math.PI * 2);
      if (cnt === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fill();
      } else if (cnt === 1) {
        ctx.fillStyle = entry.col;
        ctx.fill();
      } else {
        // 2個以上入っている（偏り注意！）は赤枠強調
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
      ctx.fillText(cnt > 1 ? String(cnt) : entry.label, ix, cy + 0.5);
    });

    // 右側：スープ量ゲージ（目安1.0杯で満タン、多すぎると水色）
    const gx = cx + 35;
    const gw = 18;
    const gh = 8;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(ctx, gx, cy - gh / 2, gw, gh, 3);
    ctx.fill();

    const fillRatio = Math.min(1, b.soup / 1.1);
    if (fillRatio > 0.02) {
      ctx.fillStyle = b.soup > 1.45 ? "#4dabf7" : b.soup >= 0.45 ? "#fcc419" : "#ffa94d";
      roundRect(ctx, gx, cy - gh / 2, Math.max(3, gw * fillRatio), gh, 3);
      ctx.fill();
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
    ctx.save();
    ctx.translate(POT.x, POT.y);

    // 大きな影
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.arc(4, 8, POT.outerR + 4, 0, Math.PI * 2);
    ctx.fill();

    // 土鍋の左右の取っ手（耳）
    ctx.fillStyle = "#2b211c";
    ctx.strokeStyle = "#17110e";
    ctx.lineWidth = 3;
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      roundRect(ctx, dir * (POT.outerR - 6) - (dir < 0 ? 16 : 0), -26, 16, 52, 7);
      ctx.fill();
      ctx.stroke();
    });

    // 土鍋の黒い厚縁
    const rimGrad = ctx.createRadialGradient(-25, -25, POT.innerR * 0.8, 0, 0, POT.outerR);
    rimGrad.addColorStop(0, "#4a3b32");
    rimGrad.addColorStop(0.6, "#2c221d");
    rimGrad.addColorStop(1, "#18120f");
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, POT.outerR, 0, Math.PI * 2);
    ctx.fill();

    // 内側の土鍋陶器色リング
    ctx.strokeStyle = "#c9b194";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, POT.innerR + 2, 0, Math.PI * 2);
    ctx.stroke();

    // 黄金色の寄せ鍋スープ
    const soupGrad = ctx.createRadialGradient(-18, -18, 12, 0, 0, POT.innerR);
    soupGrad.addColorStop(0, "#f09837");
    soupGrad.addColorStop(0.65, "#cf6f1b");
    soupGrad.addColorStop(1, "#94460c");
    ctx.fillStyle = soupGrad;
    ctx.beginPath();
    ctx.arc(0, 0, POT.innerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // グツグツ泡の描画
    for (const b of brothBubbles) {
      const alpha = Math.sin(b.life * Math.PI) * 0.55;
      const rad = b.r * (0.6 + b.life * 0.7);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 243, 191, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPotContents() {
    // 1. 細かい具材（もやし・春雨・マロニー）
    for (const it of items) {
      if (it.state === "pot" && it.type === "fine") {
        drawIngredient(it, true);
      }
    }

    // 2. 白菜の下に沈んでいる肉
    for (const it of items) {
      if (it.state === "pot" && it.type === "meat" && it.submerged) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawIngredient(it, true);
        ctx.restore();
      }
    }

    // 3. 通常の固形具材（露出している肉・エビ・豆腐・つみれ・椎茸）
    for (const it of items) {
      if (
        it.state === "pot" &&
        it.type !== "fine" &&
        it.type !== "aku" &&
        it.type !== "hakusai" &&
        !it.submerged
      ) {
        drawIngredient(it, true);
      }
    }

    // 4. 白菜（沈んだ肉の上にしっかり被さるように上層で描画）
    for (const it of items) {
      if (it.state === "pot" && it.type === "hakusai") {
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
          // 綺麗な絹ごし豆腐（プルプル時は赤み警告枠）
          ctx.fillStyle = "rgba(0,0,0,0.2)";
          roundRect(ctx, -14, -13, 30, 28, 5);
          ctx.fill();

          ctx.fillStyle = "#fffdf7";
          ctx.strokeStyle = it.stress > 0.3 ? "#fa5252" : "#d8ccb8";
          ctx.lineWidth = it.stress > 0.3 ? 2.5 : 1.8;
          roundRect(ctx, -15, -14, 30, 28, 5);
          ctx.fill();
          ctx.stroke();

          // 表面のツヤと木綿目
          ctx.strokeStyle = "rgba(200, 185, 160, 0.45)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-9, -6);
          ctx.lineTo(9, -6);
          ctx.moveTo(-9, 3);
          ctx.lineTo(9, 3);
          ctx.stroke();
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
          ctx.fillStyle = "#f3eee1";
          ctx.strokeStyle = "#b8ab96";
          ctx.lineWidth = 1.3;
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

      case "shiitake": {
        // 飾り切り入りしいたけ
        ctx.fillStyle = "rgba(0,0,0,0.24)";
        ctx.beginPath();
        ctx.arc(2, 3, 15, 0, Math.PI * 2);
        ctx.fill();

        const sg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
        sg.addColorStop(0, "#7f4f24");
        sg.addColorStop(1, "#4a2c11");
        ctx.fillStyle = sg;
        ctx.strokeStyle = "#2e1a08";
        ctx.lineWidth = 1.8;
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
        // もやし・春雨・マロニー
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
        } else {
          // 春雨
          ctx.strokeStyle = "rgba(241, 243, 245, 0.8)";
          ctx.lineWidth = 2;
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
        ctx.fillStyle = "rgba(105, 86, 74, 0.88)";
        ctx.strokeStyle = "rgba(62, 47, 38, 0.9)";
        ctx.lineWidth = 1.4;
        blobs.forEach((bl) => {
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        // 気泡のぶつぶつ＋「アク」ミニ文字
        ctx.fillStyle = "rgba(215, 195, 180, 0.7)";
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
    for (const s of steamParticles) {
      const alpha = Math.sin(s.life * Math.PI) * 0.22;
      ctx.save();
      ctx.fillStyle = `rgba(255, 250, 242, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.7 + s.life * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawActiveToolAndHeldItems() {
    if (gameState !== "playing") return;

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

        // すくったスープ
        ctx.fillStyle = "rgba(224, 132, 36, 0.85)";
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
      if (gameState !== "result") {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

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
  resizeCanvas();
  initRound(false);
  requestAnimationFrame(loop);
})();
