// ===== audio.js : procedural sound effects =====
const SFX = {
  ctx: null, master: null, noise: null, muted: false, crowdGain: null, crowdFilter: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // crowd ambience
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
      const g = this.ctx.createGain(); g.gain.value = 0.05;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      this.crowdGain = g; this.crowdFilter = f;
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8; },
  t() { return this.ctx ? this.ctx.currentTime : 0; },
  nb(o) { // noise burst
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur); f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.5, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 1.5); s.stop(t + o.dur + 0.05);
  },
  tone(o) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.2, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + o.dur + 0.05);
  },
  // bat on ball: tier 0 weak, 1 solid, 2 sweet spot, 3 home run
  crack(q = 1, ev = 40, tier = 1) {
    const hard = clamp((ev - 25) / 25, 0, 1);
    // sharp transient
    this.nb({ type: 'highpass', f: 3200, dur: 0.03, g: 0.75 + hard * 0.35, a: 0.001, q: 0.7 });
    // wooden body (two damped partials)
    this.tone({ type: 'triangle', f: 1300 - hard * 300, f2: 620, dur: 0.07 + tier * 0.025, g: 0.38 + q * 0.28, a: 0.001 });
    this.tone({ type: 'sine', f: 2700 - hard * 400, f2: 1700, dur: 0.05 + tier * 0.02, g: 0.14 + q * 0.12, a: 0.001 });
    this.nb({ type: 'bandpass', f: 1000, dur: 0.1, g: 0.3 * q, q: 2.2, a: 0.001 });
    // weight
    if (tier >= 1) this.tone({ type: 'sine', f: 150, f2: 52, dur: 0.14 + tier * 0.06, g: 0.3 + tier * 0.14, a: 0.002 });
    if (tier >= 2) { // ringing sweet spot + stadium slap-back echo
      this.tone({ type: 'sine', f: 3150, dur: 0.32, g: 0.05, a: 0.002 });
      [0.11, 0.23].forEach((d, i) => { this.nb({ type: 'highpass', f: 2800, dur: 0.03, g: 0.28 / (i + 1), a: 0.001, delay: d }); this.tone({ type: 'triangle', f: 1150, f2: 640, dur: 0.07, g: 0.12 / (i + 1), a: 0.001, delay: d }); });
      this.nb({ type: 'bandpass', f: 2400, f2: 700, dur: 0.45, g: 0.12, q: 1.5, delay: 0.03 }); // ball whoosh away
    }
    if (tier >= 3) { this.tone({ type: 'sine', f: 95, f2: 32, dur: 1.1, g: 0.55, a: 0.003 }); this.nb({ type: 'lowpass', f: 1100, f2: 70, dur: 1.2, g: 0.42, a: 0.002 }); }
    this.cheer([0.35, 0.6, 1.0, 1.5][tier]);
  },
  // bat touches the ball (the full crack comes when the hit is released)
  contactTick(q = 1) {
    this.nb({ type: 'bandpass', f: 1400, dur: 0.05, g: 0.35 + q * 0.2, q: 2, a: 0.001 });
    this.tone({ type: 'sine', f: 520, f2: 260, dur: 0.12, g: 0.18, a: 0.001 });
    this.nb({ type: 'highpass', f: 5000, f2: 1500, dur: 0.5, g: 0.06, a: 0.05 });
  },
  // catcher's mitt: level 0 ball, 1 strike, 2 strikeout
  mittPop(kmh = 140, level = 1) {
    const k = clamp((kmh - 100) / 80, 0, 1);
    this.nb({ type: 'highpass', f: 2600, dur: 0.022, g: 0.45 + k * 0.4 + level * 0.1, a: 0.001 });
    this.nb({ type: 'bandpass', f: 620, dur: 0.07, g: 0.55 + k * 0.35, q: 1.3, a: 0.001 });
    this.tone({ type: 'sine', f: 170, f2: 58, dur: 0.1 + level * 0.04, g: 0.3 + k * 0.25 + level * 0.08, a: 0.001 });
    if (level >= 1) this.nb({ type: 'highpass', f: 2400, dur: 0.025, g: 0.18, a: 0.001, delay: 0.1 });
  },
  // strike three sting (taiko hits + bright ring)
  kSting(cheer = true) {
    [0, 0.13].forEach((d, i) => { this.tone({ type: 'sine', f: 128, f2: 46, dur: 0.32, g: 0.55 - i * 0.12, a: 0.002, delay: d }); this.nb({ type: 'lowpass', f: 700, f2: 120, dur: 0.22, g: 0.35, a: 0.002, delay: d }); });
    this.tone({ type: 'triangle', f: 1760, dur: 0.5, g: 0.06, a: 0.004, delay: 0.13 });
    this.tone({ type: 'triangle', f: 2637, dur: 0.4, g: 0.035, a: 0.004, delay: 0.13 });
    if (cheer) this.cheer(1.1);
  },
  hrRoar() {
    this.crowdRoar(2.4);
    this.nb({ type: 'bandpass', f: 900, f2: 1300, dur: 2.8, g: 0.22, q: 0.6, a: 0.25 });
  },
  mitt(v = 1) { this.nb({ type: 'lowpass', f: 600, dur: 0.07, g: 0.5 * v }); this.tone({ type: 'sine', f: 220, f2: 90, dur: 0.08, g: 0.3 * v }); },
  // the pitch coming in: the hiss climbs until it reaches the plate, then drops away as it goes past
  pitchFly(kmh, T) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, k = clamp((kmh - 110) / 50, 0, 1), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true;
    f.type = 'bandpass'; f.Q.value = 1.1 + k; f.frequency.setValueAtTime(500 + 200 * k, t); f.frequency.exponentialRampToValueAtTime(1700 + 1500 * k, t + T); f.frequency.exponentialRampToValueAtTime(420, t + T + 0.13);
    g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.06 + 0.05 * k, t + T * 0.5); g.gain.exponentialRampToValueAtTime(0.3 + 0.45 * k, t + T); g.gain.exponentialRampToValueAtTime(0.0001, t + T + 0.16);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + T + 0.2);
    if (k > 0.6) this.tone({ type: 'sawtooth', f: 90, f2: 240, dur: T + 0.05, g: 0.05 * k, a: T * 0.8, lp: 700 });
  },
  batFly(ev = 40, la = 15, tier = 1) { // tearing away from the bat
    const k = clamp((ev - 25) / 25, 0, 1); this.nb({ type: 'bandpass', f: 3600, f2: la > 27 ? 900 : 520, dur: 0.5 + 0.25 * k, g: 0.16 + 0.3 * k, q: 1.3, a: 0.006 });
    if (tier >= 1) this.tone({ type: 'sine', f: 2100 + 500 * k, f2: la > 27 ? 900 : 420, dur: 0.55 + 0.2 * k, g: 0.05 + 0.05 * k, a: 0.01 });
  },
  whoosh(v = 1) { this.nb({ type: 'bandpass', f: 700, f2: 2600, dur: 0.22, g: 0.18 * v, q: 1.4 }); },
  swing() { this.nb({ type: 'bandpass', f: 500, f2: 1800, dur: 0.14, g: 0.22, q: 1.2 }); },
  out() { this.tone({ type: 'square', f: 330, f2: 220, dur: 0.18, g: 0.06, lp: 1400 }); },
  // rival showdown sting: gong + brass stab
  rival() {
    [98, 147, 196].forEach((f, i) => this.tone({ type: 'sine', f, dur: 2.0, g: 0.22 / (i + 1), a: 0.01 }));
    this.nb({ type: 'bandpass', f: 380, dur: 1.4, g: 0.16, q: 4 });
    [0, 0.16].forEach(d => { [220, 277, 330].forEach(f => this.tone({ type: 'sawtooth', f, dur: 0.32, g: 0.05, lp: 2200, delay: d + 0.2 })); });
    this.tone({ type: 'sine', f: 70, f2: 38, dur: 0.6, g: 0.5, delay: 0.2 });
    this.cheer(1.2);
  },
  // awakening: rising roar + heavy hit
  awaken() {
    this.nb({ type: 'bandpass', f: 300, f2: 2400, dur: 0.7, g: 0.3, q: 1.2, a: 0.3 });
    this.tone({ type: 'sawtooth', f: 110, f2: 330, dur: 0.6, g: 0.08, lp: 1400, a: 0.2 });
    this.tone({ type: 'sine', f: 90, f2: 34, dur: 0.8, g: 0.6, delay: 0.55 });
    this.nb({ type: 'lowpass', f: 900, f2: 80, dur: 0.6, g: 0.45, delay: 0.55 });
  },
  // 關鍵時刻: three taiko hits
  taiko() {
    [0, 0.2, 0.4].forEach((d, i) => { this.tone({ type: 'sine', f: 120 - i * 6, f2: 44, dur: 0.42, g: 0.6, a: 0.002, delay: d }); this.nb({ type: 'lowpass', f: 600, f2: 90, dur: 0.25, g: 0.4, a: 0.002, delay: d }); });
    this.nb({ type: 'highpass', f: 2600, dur: 0.05, g: 0.25, delay: 0.62 });
  },
  slide() { this.nb({ type: 'bandpass', f: 1800, f2: 500, dur: 0.5, g: 0.32, q: 0.8, a: 0.02 }); this.nb({ type: 'lowpass', f: 500, dur: 0.3, g: 0.2, a: 0.01 }); },
  thud() { this.tone({ type: 'sine', f: 140, f2: 50, dur: 0.22, g: 0.5 }); this.nb({ type: 'lowpass', f: 400, dur: 0.18, g: 0.5 }); },
  horn() { [0, 0.18].forEach((d, i) => { this.tone({ type: 'sawtooth', f: i ? 392 : 294, dur: 0.32, g: 0.07, lp: 1600, delay: d }); this.tone({ type: 'sawtooth', f: i ? 494 : 370, dur: 0.32, g: 0.05, lp: 1600, delay: d }); }); },
  ump(call) {
    if (call === 'strike' || call === 'strike3') { this.tone({ type: 'square', f: 880, dur: 0.07, g: 0.05, lp: 2500 }); this.tone({ type: 'square', f: call === 'strike3' ? 660 : 990, dur: 0.12, g: 0.05, lp: 2500, delay: 0.08 }); }
    else if (call === 'ball') this.tone({ type: 'sine', f: 520, dur: 0.12, g: 0.07 });
    else if (call === 'foul') this.tone({ type: 'triangle', f: 600, f2: 400, dur: 0.15, g: 0.08 });
  },
  special(side) {
    if (side === 0) { // gong-ish
      [110, 163, 247, 311].forEach((f, i) => this.tone({ type: 'sine', f, dur: 2.2, g: 0.16 / (i + 1), a: 0.01 }));
      this.nb({ type: 'bandpass', f: 300, dur: 1.2, g: 0.1, q: 3 });
    } else {
      [262, 330, 392, 523].forEach((f, i) => this.tone({ type: 'sawtooth', f, dur: 1.2, g: 0.05, lp: 2400, a: 0.08, delay: i * 0.04 }));
    }
    this.nb({ type: 'highpass', f: 3000, f2: 8000, dur: 0.6, g: 0.12 });
  },
  homer() { this.cheer(1.6); [523, 659, 784, 1046].forEach((f, i) => this.tone({ type: 'square', f, dur: 0.22, g: 0.05, lp: 3000, delay: 0.1 + i * 0.12 })); },
  score() { [784, 1046].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.25, g: 0.12, delay: i * 0.1 })); },
  ko() { this.tone({ type: 'sine', f: 90, f2: 35, dur: 0.7, g: 0.6 }); this.nb({ type: 'lowpass', f: 900, f2: 120, dur: 0.6, g: 0.6 }); this.tone({ type: 'square', f: 600, f2: 120, dur: 0.6, g: 0.05, lp: 1500, delay: 0.1 }); },
  end(win) { (win ? [523, 659, 784, 1046, 1318] : [392, 349, 311, 262]).forEach((f, i) => this.tone({ type: 'square', f, dur: 0.3, g: 0.06, lp: 2400, delay: i * 0.16 })); this.cheer(win ? 1.5 : 0.6); },
  boom() { this.nb({ type: 'lowpass', f: 500, f2: 60, dur: 0.8, g: 0.35 }); },
  thunder() { this.nb({ type: 'lowpass', f: 1800, f2: 90, dur: 1.4, g: 0.7, a: 0.002 }); this.nb({ type: 'highpass', f: 2500, dur: 0.12, g: 0.4 }); },
  zap() { this.tone({ type: 'square', f: 1800, f2: 400, dur: 0.12, g: 0.06 }); },
  wind() { this.nb({ type: 'bandpass', f: 400, f2: 1600, dur: 0.9, g: 0.22, q: 2 }); },
  slash() { this.nb({ type: 'highpass', f: 6000, f2: 1500, dur: 0.25, g: 0.4 }); this.tone({ type: 'sine', f: 2400, f2: 1200, dur: 0.3, g: 0.08 }); },
  tick() { for (let i = 0; i < 6; i++) this.tone({ type: 'square', f: i % 2 ? 1800 : 1400, dur: 0.03, g: 0.05, delay: i * 0.33 }); },
  click() { this.tone({ type: 'square', f: 1200, dur: 0.03, g: 0.04, lp: 3000 }); },
  // ---------- nonsense ----------
  seq(l) { for (const o of l) this.tone(o); },
  gag() { this.seq([[0, 392], [0.09, 370], [0.18, 392], [0.27, 587]].map(([d, f], i) => ({ type: 'square', f, f2: i === 3 ? f * 0.82 : f, dur: i === 3 ? 0.3 : 0.08, g: 0.07, lp: 2600, delay: d }))); },
  bonk() { this.tone({ type: 'sine', f: 920, f2: 430, dur: 0.13, g: 0.55, a: 0.001 }); this.tone({ type: 'triangle', f: 1700, f2: 900, dur: 0.05, g: 0.3, a: 0.001 }); this.tone({ type: 'sine', f: 300, f2: 170, dur: 0.16, g: 0.3, a: 0.001 }); [0.16, 0.27, 0.38].forEach((d, i) => this.tone({ type: 'sine', f: 1900 + i * 260, f2: 2300 + i * 260, dur: 0.09, g: 0.07, delay: d })); },
  punch() { this.nb({ type: 'lowpass', f: 1500, f2: 160, dur: 0.16, g: 0.9, a: 0.001 }); this.tone({ type: 'sine', f: 190, f2: 48, dur: 0.24, g: 0.75, a: 0.001 }); this.nb({ type: 'highpass', f: 2600, dur: 0.05, g: 0.4, a: 0.001 }); },
  slap() { this.nb({ type: 'bandpass', f: 1700, dur: 0.07, g: 0.8, q: 0.8, a: 0.001 }); this.nb({ type: 'highpass', f: 3600, dur: 0.03, g: 0.4, a: 0.001 }); },
  brawl(sec = 2) { for (let t = 0; t < sec; t += 0.13 + Math.random() * 0.1) { const k = Math.random(); this.nb({ type: 'lowpass', f: 900 + k * 1400, f2: 150, dur: 0.12, g: 0.55, a: 0.001, delay: t }); this.tone({ type: 'sine', f: 150 + k * 120, f2: 55, dur: 0.14, g: 0.45, a: 0.001, delay: t }); if (k > 0.62) this.tone({ type: 'sine', f: 800 + k * 500, f2: 420, dur: 0.1, g: 0.25, a: 0.001, delay: t + 0.04 }); } },
  slip() { this.tone({ type: 'sine', f: 420, f2: 1700, dur: 0.26, g: 0.22 }); this.tone({ type: 'sine', f: 1700, f2: 260, dur: 0.34, g: 0.2, delay: 0.27 }); this.thudAt(0.62); },
  thudAt(d) { this.tone({ type: 'sine', f: 140, f2: 48, dur: 0.22, g: 0.55, delay: d }); this.nb({ type: 'lowpass', f: 500, dur: 0.16, g: 0.5, delay: d }); },
  whistle() { this.tone({ type: 'sine', f: 1500, f2: 620, dur: 0.7, g: 0.12 }); }, whistleUp() { this.tone({ type: 'sine', f: 380, f2: 2300, dur: 1.3, g: 0.13 }); },
  twinkle() { [2093, 2637, 3136, 4186].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.4, g: 0.09, delay: i * 0.05 })); },
  squawk() { [0, 0.13, 0.24].forEach(d => { this.tone({ type: 'sawtooth', f: 1300, f2: 800, dur: 0.1, g: 0.09, lp: 3400, delay: d }); }); },
  chicken() { [0, 0.15, 0.3, 0.45].forEach((d, i) => this.tone({ type: 'sawtooth', f: i === 3 ? 700 : 560, f2: i === 3 ? 1250 : 720, dur: i === 3 ? 0.36 : 0.08, g: 0.13, lp: 2800, delay: d })); },
  bark() { [0, 0.2].forEach(d => { this.tone({ type: 'sawtooth', f: 520, f2: 250, dur: 0.12, g: 0.24, lp: 1500, a: 0.002, delay: d }); this.nb({ type: 'bandpass', f: 1100, dur: 0.09, g: 0.3, q: 1.4, a: 0.002, delay: d }); }); },
  moo() { [0, 0.35].forEach((d, i) => { this.tone({ type: 'sawtooth', f: 165 + i * 24, f2: 118, dur: 1.0, g: 0.2, lp: 720, a: 0.12, delay: d }); }); for (let i = 0; i < 26; i++) this.nb({ type: 'lowpass', f: 260, dur: 0.09, g: 0.32, a: 0.002, delay: 0.2 + i * 0.13 + Math.random() * 0.05 }); },
  pop() { this.tone({ type: 'sine', f: 260, f2: 980, dur: 0.09, g: 0.4, a: 0.002 }); },
  geyser() { this.nb({ type: 'bandpass', f: 500, f2: 3400, dur: 1.5, g: 0.55, q: 0.6, a: 0.05 }); this.tone({ type: 'sine', f: 240, f2: 1500, dur: 0.7, g: 0.12 }); },
  splat() { this.nb({ type: 'lowpass', f: 2200, f2: 300, dur: 0.2, g: 0.85, a: 0.001 }); this.tone({ type: 'sine', f: 330, f2: 90, dur: 0.16, g: 0.4 }); [0.12, 0.19, 0.27].forEach(d => this.nb({ type: 'bandpass', f: 900, dur: 0.05, g: 0.25, delay: d })); },
  munch() { [0, 0.17, 0.34, 0.51].forEach(d => { this.nb({ type: 'bandpass', f: 1500, f2: 600, dur: 0.09, g: 0.4, q: 1.2, delay: d }); }); this.tone({ type: 'triangle', f: 660, f2: 990, dur: 0.24, g: 0.14, delay: 0.72 }); },
  bomb() { this.nb({ type: 'lowpass', f: 2600, f2: 60, dur: 1.0, g: 1, a: 0.001 }); this.tone({ type: 'sine', f: 120, f2: 28, dur: 0.8, g: 0.8, a: 0.001 }); },
  alarm() { for (let i = 0; i < 16; i++) this.tone({ type: 'square', f: i % 2 ? 2300 : 1900, dur: 0.045, g: 0.08, delay: i * 0.055 }); },
  glass() { this.nb({ type: 'highpass', f: 3000, dur: 0.5, g: 0.7, a: 0.001 }); for (let i = 0; i < 14; i++) this.tone({ type: 'triangle', f: 2400 + Math.random() * 3800, dur: 0.14, g: 0.09, delay: Math.random() * 0.7 }); this.bomb(); },
  balloon() { this.nb({ type: 'bandpass', f: 500, dur: 0.1, g: 0.9 }); for (let i = 0; i < 30; i++) this.tone({ type: 'sawtooth', f: 210 + Math.sin(i * 1.3) * 90, dur: 0.07, g: 0.13, lp: 900, delay: 0.1 + i * 0.06 }); },
  ufo() { for (let i = 0; i < 22; i++) this.tone({ type: 'sine', f: i % 2 ? 940 : 640, f2: i % 2 ? 640 : 940, dur: 0.09, g: 0.12, delay: i * 0.09 }); },
  stomp() { this.tone({ type: 'sine', f: 130, f2: 34, dur: 0.4, g: 0.9, a: 0.001 }); this.nb({ type: 'lowpass', f: 900, f2: 100, dur: 0.3, g: 0.8, a: 0.001 }); },
  hup(i = 0) { this.sample('hup', 0.9, 1 + i * 0.06); this.tone({ type: 'sine', f: 240, f2: 760, dur: 0.4, g: 0.14 }); },
  // recorded-style crowd (built offline from a few hundred synthetic voices); falls back to filtered noise until it has loaded
  sample(k, g = 1, rate = 1, delay = 0) { const b = MUSIC.buf(k); if (!b || !this.ctx) return false; const c = this.ctx, s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(this.master); s.start(c.currentTime + delay); return true; },
  crowdRoar(l = 1.5) { this.sample('roar', Math.min(1.1, 0.35 + l * 0.32)); this.cheer(l); },
  boo() { this.sample('boo', 0.95) || this.nb({ type: 'lowpass', f: 420, dur: 1.6, g: 0.4, a: 0.2 }); },
  cheer(level = 1) {
    if (!this.ctx) return;
    if (level >= 0.95 && level < 2.1) this.sample(level > 1.35 ? 'roar' : 'ooh', 0.3 + level * 0.22);
    const c = this.ctx, t = c.currentTime, g = this.crowdGain.gain, f = this.crowdFilter.frequency;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime((this.crowdBase || 0.05) + 0.12 * level, t + 0.15); g.linearRampToValueAtTime(this.crowdBase || 0.05, t + 1.2 + level * 1.5);
    f.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.linearRampToValueAtTime(900 + level * 400, t + 0.15); f.linearRampToValueAtTime(700, t + 2);
  },
};

// ===== music: real rendered tracks (src/sounds.js), decoded when first needed =====
// tracks: title, E / W (your side at bat), def (you are in the field), clutch, hr (the lap), gag (brawl), win, lose, c_<hero> (his own cheer song)
const MUSIC = {
  enabled: true, want: null, cur: null, vol: 0.44, bufs: {}, busy: {}, lru: [], gain: null, base: null, clutchOn: false, once: null,
  ensure() {
    if (!SFX.ctx) return false;
    if (!this.gain) { this.gain = SFX.ctx.createGain(); this.gain.gain.value = this.vol; this.gain.connect(SFX.master); for (const k of ['roar', 'ooh', 'aww', 'boo', 'hup']) this.load(k); this.load('murmur').then(b => this.ambience(b)); }
    return true;
  },
  ambience(b) { if (!b || this.amb) return; const c = SFX.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + SND_LEN.murmur; g.gain.value = 0.34; s.connect(g); g.connect(SFX.master); s.start(0, 0.12); this.amb = g; if (SFX.crowdGain) SFX.crowdBase = 0.02; },
  buf(k) { if (this.bufs[k]) return this.bufs[k]; if (SFX.ctx) this.load(k); return null; },
  load(k) {
    if (this.bufs[k]) return Promise.resolve(this.bufs[k]); if (this.busy[k]) return this.busy[k]; if (!SFX.ctx || typeof SND === 'undefined' || !SND[k]) return Promise.resolve(null);
    const bin = atob(SND[k]), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
    return (this.busy[k] = new Promise(res => { const done = b => { delete this.busy[k]; if (b) { this.bufs[k] = b; if (SND_LEN[k] > 8 && k !== 'murmur') { this.lru.push(k); while (this.lru.length > 9) { const o = this.lru.shift(); if (this.cur && this.cur.id === o) this.lru.push(o); else delete this.bufs[o]; } } } res(b); }; try { const p = SFX.ctx.decodeAudioData(a.buffer, done, () => done(null)); if (p && p.catch) p.catch(() => { }); } catch (e) { done(null); } }));
  },
  unlock() { if (this.want && !this.cur) { const w = this.want; this.want = null; this.play(w, this.once); } },
  // o: { then: track to fall into after one time through }
  play(id, o) {
    if (this.clutchOn && (id.startsWith('c_') || id === 'E' || id === 'W' || id === 'def')) { this.base = id; id = 'clutch'; o = null; }
    if (this.want === id && this.cur && this.cur.id === id) return; this.want = id; this.once = o || null;
    if (!this.enabled || !this.ensure()) return;
    this.load(id).then(b => {
      if (this.want !== id || !b || !this.enabled || (this.cur && this.cur.id === id)) return; const c = SFX.ctx, t = c.currentTime; this.cutOff(0.22); const s = c.createBufferSource(), g = c.createGain(), L = SND_LEN[id];
      s.buffer = b; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(id.startsWith('c_') ? 1.3 : 1, t + 0.05); s.connect(g); g.connect(this.gain);
      if (!(o && o.then)) { s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + L; } else { const n = o.then; s.onended = () => { if (this.cur && this.cur.s === s) this.play(n); }; }
      s.start(t + 0.03, 0.12); if (o && o.then) s.stop(t + 0.03 + L); this.cur = { id, s, g, t0: t + 0.03, L };
    });
  },
  cutOff(sec) { const k = this.cur; if (!k) return; this.cur = null; const t = SFX.ctx.currentTime; try { k.s.onended = null; k.g.gain.cancelScheduledValues(t); k.g.gain.setValueAtTime(k.g.gain.value, t); k.g.gain.linearRampToValueAtTime(0.0001, t + sec); k.s.stop(t + sec + 0.05); } catch (e) { } },
  stop() { this.want = null; this.clutchOn = false; this.base = null; if (SFX.ctx) this.cutOff(0.5); },
  setEnabled(on) { this.enabled = on; try { localStorage.setItem('hb_music', on ? '1' : '0'); } catch (e) { } if (on) { const w = this.want; this.want = null; if (w) this.play(w); } else if (SFX.ctx) this.cutOff(0.2); },
  clutch(on) { on = !!on; if (on === this.clutchOn) return; if (on) { this.base = this.want; this.clutchOn = true; if (this.base) this.play('clutch'); } else { this.clutchOn = false; if (this.want === 'clutch' && this.base) this.play(this.base); } },
  ramp(v, sec) { if (!this.gain || !SFX.ctx) return; const t = SFX.ctx.currentTime, g = this.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec); },
  pause(p) { this.ramp(p ? 0.0001 : this.vol, 0.25); if (this.amb) { const t = SFX.ctx.currentTime; this.amb.gain.cancelScheduledValues(t); this.amb.gain.linearRampToValueAtTime(p ? 0.0001 : 0.34, t + 0.25); } },
  duck(sec = 2) { if (!this.gain || !SFX.ctx) return; const t = SFX.ctx.currentTime, g = this.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(this.vol * 0.35, t + 0.12); g.setValueAtTime(this.vol * 0.35, t + sec); g.linearRampToValueAtTime(this.vol, t + sec + 0.8); },
  // where the song is right now, in eighth notes (for the sing-along words); null when no cheer song is playing
  lyric() { const k = this.cur; if (!k || !k.id.startsWith('c_') || !SFX.ctx) return null; const y = LYRICS[k.id.slice(2)], t = SFX.ctx.currentTime - k.t0; if (!y || t < 0) return null; return { y, id: k.id, n: (t % k.L) / y.st }; },
};
