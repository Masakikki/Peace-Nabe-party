/**
 * Web Audio API によるプロシージャル効果音シンセサイザー
 * 外部音声ファイル不要で全効果音を生成します。
 */
class NabeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastWobbleTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  canPlay() {
    if (this.muted) return false;
    this.init();
    return Boolean(this.ctx);
  }

  // 道具切替音「コッ」
  playSwitch(toLadle) {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(toLadle ? 520 : 680, t);
    osc.frequency.exponentialRampToValueAtTime(toLadle ? 360 : 880, t + 0.06);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  // 箸で掴む「カチャッ」
  playPickChopsticks() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    [0, 0.032].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 1150 : 1480, t + offset);
      osc.frequency.exponentialRampToValueAtTime(620, t + offset + 0.045);
      gain.gain.setValueAtTime(0.22, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.05);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.055);
    });
  }

  // 白菜をめくる「サワッ」
  playLeafSlide() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.linearRampToValueAtTime(520, t + 0.08);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  // 小皿に具材を置く「ポヨン！」
  playDropPlate(isMajor = false) {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    const base = isMajor ? 520 : 440;
    osc.frequency.setValueAtTime(base * 0.75, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.14);
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  // お玉ですくう・注ぐ「チャプン」
  playSplash(isPour = false) {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;

    // 水滴ピッチ音
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isPour ? 320 : 260, t);
    osc.frequency.exponentialRampToValueAtTime(isPour ? 760 : 580, t + 0.11);
    oscGain.gain.setValueAtTime(0.2, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(oscGain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);

    // 軽いノイズ（水面チャプッ）
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = isPour ? 1100 : 850;
    filter.Q.value = 2.2;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.16, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    noise.connect(filter).connect(nGain).connect(this.ctx.destination);
    noise.start(t);
  }

  // 豆腐が震えている警告音「プルルッ」
  playTofuWobble() {
    if (!this.canPlay()) return;
    const now = performance.now();
    if (now - this.lastWobbleTime < 110) return;
    this.lastWobbleTime = now;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.setValueAtTime(740, t + 0.03);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  // 豆腐が崩れる「グシャッ！」
  playTofuCrush() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const duration = 0.24;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + duration);

    noise.connect(filter).connect(gain).connect(this.ctx.destination);
    noise.start(t);

    // 低い「ベチャ」音を重ねる
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + 0.2);
    oGain.gain.setValueAtTime(0.2, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    osc.connect(oGain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  // アク捨て成功「キラーン✨」
  playSparkle() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const notes = [880, 1174.66, 1567.98, 2093.0];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      const start = t + i * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.23);
    });
  }

  // アクを小皿に入れた／ミス警告「ブブーッ！」
  playBadAlert() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    [0, 0.12].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(idx === 0 ? 175 : 138, t + offset);
      gain.gain.setValueAtTime(0.24, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.17);
    });
  }

  // 箸でアクを突いた時の軽い弾き音「プニッ」
  playReject() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.linearRampToValueAtTime(180, t + 0.08);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  // 開始ゴング「カンッ！」
  playStart() {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      const s = t + idx * 0.05;
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.2, s);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.2);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(s);
      osc.stop(s + 0.22);
    });
  }

  // 完了ファンファーレ（平和度に応じて豪華さが変化）
  playFanfare(peace) {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime;
    const chord =
      peace >= 90
        ? [523.25, 659.25, 783.99, 1046.5] // 明るいメジャーファンファーレ
        : peace >= 55
        ? [440, 523.25, 659.25, 698.46]    // 微妙な空気コード
        : [392, 369.99, 329.63, 261.63];   // 修羅場ダウン音

    chord.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = peace >= 55 ? "triangle" : "sawtooth";
      const start = t + i * 0.09;
      const dur = i === chord.length - 1 ? 0.5 : 0.14;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }
}

window.nabeAudio = new NabeAudio();
