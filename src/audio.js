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
      // everything the stands do goes through one filter, so that a park can put water over it
      const w = this.wet = this.ctx.createBiquadFilter(); w.type = 'lowpass'; w.frequency.value = this.deepOn ? 1150 : 20000; w.Q.value = this.deepOn ? 2.2 : 0.4; w.connect(this.master);
      // crowd ambience
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
      const g = this.ctx.createGain(); g.gain.value = 0.05;
      src.connect(f); f.connect(g); g.connect(w); src.start();
      this.crowdGain = g; this.crowdFilter = f;
    } catch (e) { this.ctx = null; }
  },
  deep(on) { this.deepOn = on; if (!this.wet) return; const t = this.ctx.currentTime; this.wet.frequency.setTargetAtTime(on ? 1150 : 20000, t, 0.2); this.wet.Q.setTargetAtTime(on ? 2.2 : 0.4, t, 0.2); },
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
  // two forces grinding against each other: a growl that climbs as it goes on, and leans to whoever is winning
  hum(on) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, h = this._hum; if (!on) { if (h) { this._hum = null; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t); h.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); for (const o of h.o) o.stop(t + 0.25); } return; }
    if (h) return; const g = c.createGain(), f = c.createBiquadFilter(), o = []; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.4); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 5; f.connect(g); g.connect(this.master);
    for (const [k, q] of [['sawtooth', 55], ['sawtooth', 82.9], ['square', 27.6]]) { const s = c.createOscillator(); s.type = k; s.frequency.value = q; s.connect(f); s.start(t); s._f = q; o.push(s); }
    const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); n.buffer = this.noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1700; nf.Q.value = 0.8; ng.gain.value = 0.35; n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t); o.push(n); this._hum = { g, f, o, nf };
  },
  humSet(k, u) { const h = this._hum; if (!h || !this.ctx) return; const t = this.ctx.currentTime, r = 1 + 0.75 * clamp(u, 0, 1.3) + 0.12 * k; for (const s of h.o) if (s._f) s.frequency.setTargetAtTime(s._f * r, t, 0.08); h.f.frequency.setTargetAtTime(420 + 900 * u + 260 * Math.abs(k), t, 0.08); h.nf.frequency.setTargetAtTime(1500 + 1400 * u, t, 0.1); h.g.gain.setTargetAtTime(0.13 + 0.1 * u, t, 0.1); },
  shove(i = 0) { this.tone({ type: 'square', f: 240 + (i % 12) * 26, f2: 520 + (i % 12) * 40, dur: 0.05, g: 0.09, a: 0.001, lp: 2600 }); this.nb({ type: 'bandpass', f: 1300 + (i % 5) * 200, dur: 0.05, g: 0.4, q: 0.9, a: 0.001 }); },
  surge() { this.tone({ type: 'sawtooth', f: 90, f2: 260, dur: 0.42, g: 0.3, a: 0.02, lp: 900 }); this.nb({ type: 'lowpass', f: 500, f2: 2600, dur: 0.4, g: 0.5, a: 0.03 }); },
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
  splash() { this.nb({ type: 'lowpass', f: 2600, f2: 400, dur: 0.6, g: 0.85, a: 0.003 }); this.tone({ type: 'sine', f: 420, f2: 130, dur: 0.22, g: 0.4 }); [0.2, 0.31, 0.45].forEach((d, i) => this.tone({ type: 'sine', f: 620 + i * 160, f2: 900 + i * 160, dur: 0.07, g: 0.14, delay: d })); },
  warp() { this.tone({ type: 'sine', f: 1300, f2: 120, dur: 0.5, g: 0.3 }); this.tone({ type: 'triangle', f: 160, f2: 1500, dur: 0.5, g: 0.2, delay: 0.12 }); this.nb({ type: 'bandpass', f: 600, f2: 3000, dur: 0.6, g: 0.2, q: 3 }); }, crackEgg() { [0, 0.05, 0.11].forEach(d => this.nb({ type: 'highpass', f: 2600, dur: 0.03, g: 0.6, a: 0.001, delay: d })); this.chirp(); }, chirp() { [0, 0.11].forEach(d => this.tone({ type: 'triangle', f: 2700, f2: 3600, dur: 0.07, g: 0.16, delay: d + 0.12 })); },
  horn2() { [0.35, 0.52].forEach(d => { this.tone({ type: 'square', f: 440, dur: 0.12, g: 0.1, lp: 2000, delay: d }); this.tone({ type: 'square', f: 554, dur: 0.12, g: 0.08, lp: 2000, delay: d }); }); }, balloonPop() { this.nb({ type: 'highpass', f: 900, dur: 0.06, g: 1, a: 0.001 }); this.tone({ type: 'sine', f: 300, f2: 60, dur: 0.12, g: 0.6, a: 0.001 }); }, buzz(sec = 1.5) { for (let t = 0; t < sec; t += 0.1) this.tone({ type: 'sawtooth', f: 205 + Math.sin(t * 9) * 34, f2: 190 + Math.cos(t * 7) * 34, dur: 0.12, g: 0.11, lp: 1500, delay: t }); },
  templeDrum() { [0, 0.18, 0.36, 0.45, 0.54, 0.72, 0.9, 1.08, 1.17, 1.26, 1.44, 1.62].forEach((d, i) => { this.tone({ type: 'sine', f: i % 3 ? 128 : 92, f2: 48, dur: 0.24, g: 0.6, a: 0.002, delay: d }); this.nb({ type: 'lowpass', f: 700, f2: 120, dur: 0.12, g: 0.3, delay: d }); if (i % 2 === 0) { this.nb({ type: 'highpass', f: 4200, dur: 0.16, g: 0.2, delay: d }); this.tone({ type: 'triangle', f: 1480, dur: 0.12, g: 0.06, delay: d }); } }); [392, 440, 523, 587, 523, 440].forEach((f, i) => this.tone({ type: 'sawtooth', f, dur: 0.16, g: 0.08, lp: 2600, delay: 0.3 + i * 0.17 })); }, firecracker() { for (let i = 0; i < 22; i++) this.nb({ type: 'bandpass', f: 1400 + (i * 377 % 1200), dur: 0.035, g: 0.55, q: 0.8, a: 0.001, delay: i * 0.055 + Math.random() * 0.03 }); },
  crackGlass() { this.nb({ type: 'highpass', f: 3400, dur: 0.4, g: 0.6, a: 0.001 }); for (let i = 0; i < 10; i++) this.tone({ type: 'triangle', f: 2600 + Math.random() * 3000, dur: 0.12, g: 0.08, delay: Math.random() * 0.5 }); }, powerDown() { this.tone({ type: 'sawtooth', f: 420, f2: 34, dur: 0.9, g: 0.2, lp: 900 }); this.nb({ type: 'lowpass', f: 300, dur: 0.3, g: 0.5, delay: 0.1 }); }, fart() { for (let i = 0; i < 17; i++) this.tone({ type: 'sawtooth', f: 118 - i * 2.6 + (i % 2) * 24, dur: 0.06, g: 0.34, lp: 520, delay: i * 0.05 }); this.nb({ type: 'lowpass', f: 420, dur: 0.85, g: 0.3 }); }, phone() { for (const d of [0, 0.62]) for (let i = 0; i < 9; i++) this.tone({ type: 'square', f: i % 2 ? 1500 : 1250, dur: 0.045, g: 0.1, lp: 3000, delay: d + i * 0.045 }); },
  grunt() { [0, 0.16].forEach((d, i) => { this.tone({ type: 'sawtooth', f: 190 - i * 30, f2: 120, dur: 0.13 + i * 0.12, g: 0.3, lp: 900, delay: d }); this.nb({ type: 'bandpass', f: 700, dur: 0.12, g: 0.2, q: 2, delay: d }); }); },
  flop() { this.nb({ type: 'lowpass', f: 900, f2: 260, dur: 0.09, g: 0.32, a: 0.002 }); this.tone({ type: 'sine', f: 210, f2: 120, dur: 0.08, g: 0.16 }); },
  // ---------- the special moves, each with a noise of its own ----------
  popAt(i = 0) { this.tone({ type: 'sine', f: 330 + i * 70, f2: 900 + i * 120, dur: 0.07, g: 0.34, a: 0.002 }); this.nb({ type: 'highpass', f: 3000, dur: 0.02, g: 0.2, a: 0.001 }); },
  stringPull() { this.tone({ type: 'sawtooth', f: 88, f2: 190, dur: 0.7, g: 0.1, a: 0.1, lp: 900 }); for (let i = 0; i < 9; i++) this.nb({ type: 'bandpass', f: 900 + i * 90, dur: 0.03, g: 0.22, q: 7, delay: i * 0.07 }); },
  fireUp() { this.nb({ type: 'lowpass', f: 300, f2: 2600, dur: 0.75, g: 0.7, a: 0.12 }); this.tone({ type: 'sine', f: 60, f2: 130, dur: 0.6, g: 0.35, a: 0.1 }); this.nb({ type: 'highpass', f: 2200, dur: 0.9, g: 0.09, a: 0.3 }); },
  suck() { this.nb({ type: 'bandpass', f: 260, f2: 2900, dur: 1.35, g: 0.5, q: 1.6, a: 0.35 }); this.tone({ type: 'sine', f: 120, f2: 640, dur: 1.3, g: 0.12, a: 0.3 }); }, blowOut() { this.nb({ type: 'bandpass', f: 2600, f2: 260, dur: 1.1, g: 0.8, q: 0.8, a: 0.01 }); this.tone({ type: 'sawtooth', f: 190, f2: 70, dur: 0.4, g: 0.2, lp: 700 }); },
  clack() { [0, 0.3, 0.46, 0.57, 0.65, 0.71].forEach(d => { this.tone({ type: 'triangle', f: 1750, f2: 1500, dur: 0.05, g: 0.4, a: 0.001, delay: d }); this.nb({ type: 'highpass', f: 2600, dur: 0.02, g: 0.3, a: 0.001, delay: d }); }); }, salt() { for (let i = 0; i < 9; i++) this.nb({ type: 'highpass', f: 5200, dur: 0.05, g: 0.18, delay: i * 0.035 }); },
  chomp() { this.nb({ type: 'bandpass', f: 1000, f2: 400, dur: 0.09, g: 0.8, q: 0.8, a: 0.002 }); this.tone({ type: 'sine', f: 200, f2: 85, dur: 0.1, g: 0.45, a: 0.002 }); }, burp() { for (let i = 0; i < 9; i++) this.tone({ type: 'sawtooth', f: 105 - i * 4 + (i % 2) * 22, dur: 0.07, g: 0.3, lp: 560, delay: i * 0.052 }); },
  rev(sec = 1) { for (let k = 0; k < 3; k++) this.tone({ type: 'sawtooth', f: 62 + k * 8, f2: 170 + k * 45, dur: sec / 3.2, g: 0.24, a: 0.05, lp: 800, delay: k * sec / 3 }); this.nb({ type: 'lowpass', f: 420, dur: sec, g: 0.24, a: 0.05 }); }, beep(k) { this.tone({ type: 'square', f: k ? 1320 : 660, dur: k ? 0.5 : 0.14, g: 0.12, lp: 3000 }); }, skid() { this.nb({ type: 'bandpass', f: 2700, f2: 1700, dur: 0.5, g: 0.5, q: 7, a: 0.02 }); this.tone({ type: 'sawtooth', f: 1500, f2: 980, dur: 0.42, g: 0.05, lp: 3200 }); },
  shaku() { this.tone({ type: 'sine', f: 440, f2: 432, dur: 0.75, g: 0.14, a: 0.09 }); this.tone({ type: 'sine', f: 392, f2: 440, dur: 0.18, g: 0.1, a: 0.03 }); this.tone({ type: 'sine', f: 330, f2: 326, dur: 0.6, g: 0.12, a: 0.06, delay: 0.62 }); this.nb({ type: 'bandpass', f: 1500, dur: 0.7, g: 0.05, a: 0.08 }); },
  tinkle() { [2093, 2637, 3136].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.5, g: 0.11, delay: i * 0.04 })); }, click2() { this.nb({ type: 'highpass', f: 3200, dur: 0.025, g: 0.6, a: 0.001 }); this.tone({ type: 'triangle', f: 2500, f2: 2300, dur: 0.12, g: 0.18, a: 0.001 }); this.tone({ type: 'sine', f: 180, f2: 90, dur: 0.1, g: 0.35, a: 0.001 }); },
  tenguLaugh() { for (let i = 0; i < 7; i++) this.tone({ type: 'sawtooth', f: 330 - i * 16, f2: 230 - i * 12, dur: 0.11, g: 0.2, lp: 1000, a: 0.01, delay: i * 0.15 }); }, slideUp() { this.tone({ type: 'sine', f: 260, f2: 1500, dur: 0.62, g: 0.2 }); }, slideDown() { this.tone({ type: 'sine', f: 1500, f2: 230, dur: 0.4, g: 0.2 }); },
  chant() { [98, 147, 196].forEach((f, i) => { for (let k = 0; k < 4; k++) this.tone({ type: 'sawtooth', f: f * (1 + 0.012 * (k % 2)), dur: 0.5, g: 0.1 / (i + 1), a: 0.12, lp: 480, delay: k * 0.42 }); }); [0, 0.42, 0.84].forEach(d => this.tone({ type: 'triangle', f: 1100, f2: 1080, dur: 0.16, g: 0.14, a: 0.001, delay: d })); }, sandRise() { this.nb({ type: 'lowpass', f: 500, f2: 2800, dur: 1.0, g: 0.45, a: 0.25 }); },
  pluck() { this.tone({ type: 'triangle', f: 1200, f2: 700, dur: 0.1, g: 0.3, a: 0.001 }); }, poof() { this.nb({ type: 'bandpass', f: 1500, f2: 260, dur: 0.28, g: 0.6, q: 0.7, a: 0.004 }); this.tone({ type: 'sine', f: 240, f2: 80, dur: 0.18, g: 0.35 }); }, grow(i = 0) { const f = 210 * (1 + i * 0.35); this.tone({ type: 'square', f, f2: f * 2.1, dur: 0.24, g: 0.1, lp: 2200 }); this.tone({ type: 'sine', f: f / 2, f2: f, dur: 0.3, g: 0.35 }); },
  harp() { [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760, 2093].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.5, g: 0.09, delay: i * 0.045 })); }, kiss() { this.tone({ type: 'sine', f: 760, f2: 2300, dur: 0.09, g: 0.3, a: 0.01 }); this.nb({ type: 'highpass', f: 3600, dur: 0.03, g: 0.45, a: 0.001, delay: 0.09 }); }, boing() { this.tone({ type: 'sine', f: 150, f2: 560, dur: 0.14, g: 0.4 }); [0.13, 0.25, 0.36].forEach((d, i) => this.tone({ type: 'sine', f: 540 - i * 90, f2: 240 - i * 20, dur: 0.12, g: 0.3 - i * 0.08, delay: d })); },
  coins() { for (let i = 0; i < 6; i++) this.tone({ type: 'triangle', f: 2500 + (i * 731 % 900), dur: 0.16, g: 0.1, delay: i * 0.05 }); }, wave() { this.nb({ type: 'lowpass', f: 300, f2: 1500, dur: 0.9, g: 0.4, a: 0.4 }); this.nb({ type: 'lowpass', f: 1500, f2: 300, dur: 1.1, g: 0.35, a: 0.05, delay: 0.85 }); }, steam() { this.nb({ type: 'highpass', f: 2400, dur: 1.1, g: 0.4, a: 0.05 }); }, oldBones() { for (let i = 0; i < 7; i++) this.nb({ type: 'bandpass', f: 1500 + i * 140, dur: 0.03, g: 0.7, q: 7, a: 0.001, delay: i * 0.055 }); this.tone({ type: 'sawtooth', f: 150, f2: 84, dur: 0.5, g: 0.12, lp: 600, delay: 0.1 }); },
  boomLow() { this.tone({ type: 'sine', f: 95, f2: 28, dur: 1.0, g: 0.8, a: 0.002 }); this.nb({ type: 'lowpass', f: 700, f2: 60, dur: 0.8, g: 0.5, a: 0.002 }); }, chatter() { for (let i = 0; i < 16; i++) this.tone({ type: 'square', f: 1500 + (i % 2) * 260, dur: 0.02, g: 0.1, lp: 3000, delay: i * 0.05 }); }, clown() { [523, 659, 784, 659, 1046, 784, 659, 523].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.12, g: 0.16, delay: i * 0.085 })); }, snap() { this.nb({ type: 'highpass', f: 2600, dur: 0.03, g: 0.9, a: 0.001 }); this.nb({ type: 'bandpass', f: 1300, dur: 0.06, g: 0.6, q: 2, a: 0.001 }); },
  ghostly() { [[392, 523, 0], [523, 349, 0.7], [349, 440, 1.4]].forEach(([f, f2, d]) => { this.tone({ type: 'sine', f, f2, dur: 0.85, g: 0.14, a: 0.12, delay: d }); this.tone({ type: 'sine', f: f * 1.012, f2: f2 * 0.99, dur: 0.85, g: 0.1, a: 0.12, delay: d }); }); }, giggle() { for (let i = 0; i < 6; i++) this.tone({ type: 'triangle', f: 1150 - i * 40, f2: 1350 - i * 40, dur: 0.07, g: 0.14, delay: i * 0.095 }); }, strain() { this.tone({ type: 'sawtooth', f: 74, f2: 150, dur: 1.55, g: 0.2, a: 0.2, lp: 420 }); for (let i = 0; i < 6; i++) this.nb({ type: 'bandpass', f: 500 + i * 60, dur: 0.05, g: 0.35, q: 8, delay: 0.1 + i * 0.22 }); },
  sneak() { [262, 311, 349, 311, 262, 233].forEach((f, i) => this.tone({ type: 'triangle', f, dur: 0.09, g: 0.26, a: 0.002, delay: i * 0.16 })); }, calc() { for (let i = 0; i < 18; i++) this.tone({ type: 'square', f: 1100 + (i * 577 % 1300), dur: 0.03, g: 0.05, delay: i * 0.055 }); }, hoot() { this.tone({ type: 'sine', f: 400, f2: 372, dur: 0.16, g: 0.26, a: 0.03 }); this.tone({ type: 'sine', f: 404, f2: 360, dur: 0.38, g: 0.28, a: 0.04, delay: 0.24 }); }, bugle() { [523, 523, 784].forEach((f, i) => this.tone({ type: 'sawtooth', f, dur: i === 2 ? 0.45 : 0.08, g: 0.1, lp: 2400, delay: i * 0.1 })); },
  oink() { [0, 0.17, 0.3].forEach((d, i) => { this.nb({ type: 'bandpass', f: 420 + i * 90, f2: 760, dur: 0.13, g: 0.7, q: 5, a: 0.01, delay: d }); this.tone({ type: 'sawtooth', f: 135 + i * 22, f2: 205, dur: 0.13, g: 0.2, lp: 900, delay: d }); }); }, neigh() { for (let i = 0; i < 9; i++) this.tone({ type: 'sawtooth', f: 980 - i * 62, f2: 860 - i * 62, dur: 0.08, g: 0.13, lp: 2600, delay: i * 0.075 }); this.nb({ type: 'bandpass', f: 1300, f2: 500, dur: 0.7, g: 0.16, q: 1.5 }); },
  baa() { for (let i = 0; i < 8; i++) this.tone({ type: 'sawtooth', f: 330 + (i % 2) * 34, f2: 318, dur: 0.07, g: 0.2, lp: 1500, delay: i * 0.062 }); }, cuckoo() { [[784, 0], [622, 0.26]].forEach(([f, d]) => { this.tone({ type: 'triangle', f, dur: 0.22, g: 0.3, a: 0.01, delay: d }); this.tone({ type: 'sine', f: f * 2, dur: 0.2, g: 0.07, delay: d }); }); }, 
  riff() { [330, 392, 440, 392, 494, 440, 587, 659].forEach((f, i) => { this.tone({ type: 'sawtooth', f, f2: f * 1.01, dur: 0.1, g: 0.15, lp: 3400, a: 0.002, delay: i * 0.06 }); this.tone({ type: 'square', f: f / 2, dur: 0.1, g: 0.07, lp: 1800, delay: i * 0.06 }); }); },
  growl() { this.tone({ type: 'sawtooth', f: 58, f2: 92, dur: 0.85, g: 0.3, a: 0.2, lp: 320 }); this.nb({ type: 'lowpass', f: 260, dur: 0.85, g: 0.4, a: 0.2 }); }, roar() { this.tone({ type: 'sawtooth', f: 170, f2: 78, dur: 1.0, g: 0.36, a: 0.02, lp: 950 }); this.tone({ type: 'sawtooth', f: 176, f2: 82, dur: 1.0, g: 0.3, a: 0.02, lp: 1200 }); this.nb({ type: 'lowpass', f: 2200, f2: 240, dur: 1.0, g: 0.7, a: 0.02 }); }, rune() { [262, 392, 523, 784].forEach((f, i) => this.tone({ type: 'sine', f, dur: 1.5, g: 0.11, a: 0.4, delay: i * 0.1 })); }, caw() { [0, 0.24].forEach(d => { this.tone({ type: 'sawtooth', f: 760, f2: 520, dur: 0.17, g: 0.16, lp: 2300, a: 0.01, delay: d }); this.nb({ type: 'bandpass', f: 1500, dur: 0.15, g: 0.18, q: 2, delay: d }); }); },
  choir() { [523, 659, 784, 1046].forEach(f => { this.tone({ type: 'sine', f, dur: 1.5, g: 0.1, a: 0.12 }); this.tone({ type: 'triangle', f: f * 1.004, dur: 1.5, g: 0.05, a: 0.15 }); }); }, hiss() { this.nb({ type: 'highpass', f: 4600, dur: 0.95, g: 0.3, a: 0.25 }); }, gaze() { this.tone({ type: 'sine', f: 1500, f2: 180, dur: 0.75, g: 0.24 }); this.tone({ type: 'square', f: 92, f2: 70, dur: 0.75, g: 0.14, lp: 500 }); }, stone() { for (let i = 0; i < 10; i++) this.nb({ type: 'bandpass', f: 500 + (i * 331 % 900), dur: 0.05, g: 0.6, q: 2, a: 0.001, delay: i * 0.045 }); this.tone({ type: 'sine', f: 130, f2: 60, dur: 0.4, g: 0.4 }); },
  tock(i = 0) { this.tone({ type: 'triangle', f: i ? 1000 : 1400, f2: i ? 900 : 1260, dur: 0.05, g: 0.4, a: 0.001 }); this.nb({ type: 'bandpass', f: 2200, dur: 0.02, g: 0.3, a: 0.001 }); }, stopTime() { this.tone({ type: 'sine', f: 720, f2: 42, dur: 1.1, g: 0.35 }); this.nb({ type: 'bandpass', f: 3000, f2: 120, dur: 1.0, g: 0.3, q: 1.4 }); }, sip() { this.nb({ type: 'bandpass', f: 2100, f2: 3600, dur: 0.5, g: 0.22, q: 6, a: 0.05 }); },
  // recorded-style crowd (built offline from a few hundred synthetic voices); falls back to filtered noise until it has loaded
  sample(k, g = 1, rate = 1, delay = 0) { const b = MUSIC.buf(k); if (!b || !this.ctx) return false; const c = this.ctx, s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(this.wet); s.start(c.currentTime + delay); return true; },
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

// ===== music: real rendered tracks, decoded when first needed =====
// in the page (src/sounds.js): title, E / W (your side at bat), def (you are in the field), clutch, hr (the lap), gag (brawl), win, lose, the sounds of the crowd
// beside the page (snd/<name>.mp3): c_<hero> (his own cheer song), p_<park> (its tune for the half in the field), a_<park> (its background air). When a file cannot be had, a track from the page steps in
const MUSIC = {
  enabled: true, want: null, cur: null, vol: 0.44, bufs: {}, busy: {}, lru: [], gain: null, base: null, clutchOn: false, once: null, raw: {}, gone: {}, airId: null, airOn: null,
  ensure() {
    if (!SFX.ctx) return false;
    if (!this.gain) { this.gain = SFX.ctx.createGain(); this.gain.gain.value = this.vol; this.gain.connect(SFX.master); for (const k of ['roar', 'ooh', 'aww', 'boo', 'hup']) this.load(k); this.load('murmur').then(b => this.ambience(b)); }
    return true;
  },
  ambience(b) { if (!b || this.amb) return; const c = SFX.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + SND_LEN.murmur; g.gain.value = 0.34; s.connect(g); g.connect(SFX.wet || SFX.master); s.start(0, 0.12); this.amb = g; if (SFX.crowdGain) SFX.crowdBase = 0.02; },
  buf(k) { if (this.bufs[k]) return this.bufs[k]; if (SFX.ctx) this.load(k); return null; },
  // the packed file: out of the page, or from beside it (asked for once, kept; a failure is tried again after a while)
  file(k) {
    if (this.raw[k]) return Promise.resolve(this.raw[k]); if (typeof SND === 'undefined' || !SND_LEN[k]) return Promise.resolve(null);
    if (SND[k]) { const bin = atob(SND[k]), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); return Promise.resolve(a.buffer); }
    if (typeof fetch === 'undefined' || location.protocol === 'file:' || this.gone[k] > performance.now()) return Promise.resolve(null);
    const no = () => { this.gone[k] = performance.now() + 25000; return null; }; try { return fetch('snd/' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(a => a && a.byteLength > 2000 ? (this.raw[k] = a) : no(), no); } catch (e) { return Promise.resolve(no()); }
  },
  load(k) {
    if (this.bufs[k]) return Promise.resolve(this.bufs[k]); if (this.busy[k]) return this.busy[k]; if (!SFX.ctx) return Promise.resolve(null);
    return (this.busy[k] = this.file(k).then(a => a && new Promise(res => { try { const p = SFX.ctx.decodeAudioData(a === this.raw[k] ? a.slice(0) : a, res, () => res(null)); if (p && p.catch) p.catch(() => { }); } catch (e) { res(null); } })).then(b => { delete this.busy[k]; if (b) { this.bufs[k] = b; if (SND_LEN[k] > 8 && k !== 'murmur' && !k.startsWith('a_')) { this.lru.push(k); while (this.lru.length > 9) { const o = this.lru.shift(); if (this.cur && this.cur.id === o) this.lru.push(o); else delete this.bufs[o]; } } } return b || null; }));
  },
  warm(ks) { let p = Promise.resolve(); for (const k of ks) p = p.then(() => SND[k] ? 0 : this.file(k)); return p; }, // fetch ahead, one after the other
  standIn(id) { return id.startsWith('p_') ? 'def' : id.startsWith('c_') ? (HEROES.find(h => h.id === id.slice(2)) || {}).team || 'E' : null; },
  // the place itself, under the crowd
  air(id) {
    this.airId = id; SFX.deep(id === 'ryugu'); if (!SFX.ctx || this.airOn && this.airOn.id === id) return; const c = SFX.ctx, t = c.currentTime, o = this.airOn; if (o) { this.airOn = null; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0.0001, t, 0.25); o.s.stop(t + 1.4); delete this.bufs['a_' + o.id]; }
    if (!id || !SND_LEN['a_' + id]) return; this.load('a_' + id).then(b => { if (!b || this.airId !== id || this.airOn) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + SND_LEN['a_' + id]; g.gain.value = 0.0001; g.gain.setTargetAtTime(this.hush ? 0.0001 : this.airVol, c.currentTime, 0.6); s.connect(g); g.connect(SFX.master); s.start(0, 0.12); this.airOn = { id, s, g }; });
  },
  airVol: 0.42,
  unlock() { if (this.airId && !this.airOn && SFX.ctx && !this.busy['a_' + this.airId]) this.air(this.airId); if (this.want && !this.cur) { const w = this.want; this.want = null; this.play(w, this.once); } },
  // o: { then: track to fall into after one time through }
  play(id, o) {
    if (this.clutchOn && (id.startsWith('c_') || id.startsWith('p_') || id === 'E' || id === 'W' || id === 'def')) { this.base = id; id = 'clutch'; o = null; }
    if (this.want === id && this.cur && this.cur.id === id) return; this.want = id; this.once = o || null;
    if (!this.enabled || !this.ensure()) return;
    this.load(id).then(b => {
      if (this.want !== id || !this.enabled || (this.cur && this.cur.id === id)) return; if (!b) { const s = this.standIn(id); if (s) this.play(s, o); return; } const c = SFX.ctx, t = c.currentTime; this.cutOff(0.22); const s = c.createBufferSource(), g = c.createGain(), L = SND_LEN[id];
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
  pause(p) { this.hush = p; this.ramp(p ? 0.0001 : this.vol, 0.25); if (this.airOn) this.airOn.g.gain.setTargetAtTime(p ? 0.0001 : this.airVol, SFX.ctx.currentTime, 0.12); if (this.amb) { const t = SFX.ctx.currentTime; this.amb.gain.cancelScheduledValues(t); this.amb.gain.linearRampToValueAtTime(p ? 0.0001 : 0.34, t + 0.25); } },
  duck(sec = 2) { if (!this.gain || !SFX.ctx) return; const t = SFX.ctx.currentTime, g = this.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(this.vol * 0.35, t + 0.12); g.setValueAtTime(this.vol * 0.35, t + sec); g.linearRampToValueAtTime(this.vol, t + sec + 0.8); },
  // where the song is right now, in eighth notes (for the sing-along words); null when no cheer song is playing
  lyric() { const k = this.cur; if (!k || !k.id.startsWith('c_') || !SFX.ctx) return null; const y = LYRICS[k.id.slice(2)], t = SFX.ctx.currentTime - k.t0; if (!y || t < 0) return null; return { y, id: k.id, n: (t % k.L) / y.st }; },
};
