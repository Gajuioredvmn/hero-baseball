// ===== tricks.js : what the ball park itself does to a game =====
// Things stand on the field (clams, craters, dinner tables ...): the ball can really run into them, and everybody walks round them.
// On top of that a park has tricks of its own: one of them may be played on a batted ball.
const TRIX = {
  things: [], path: null, g: null, used: {}, log: {}, heat: 0.7, force: null, off: false, dk: 0, dark: 0, rings: [], hints: 0,
  reset() { this.things = []; this.log = {}; this.path = this.g = null; this.used = {}; this.heat = 0.7; this.dark = this.dk = 0; this.hints = 0; this.force = new URLSearchParams(location.search).get('trick'); },
  kit() { return TRIX_KIT[PARK.id]; },
  // before every half inning everything that stands about is put somewhere else
  set() { this.drop(); this.things = []; this.dark = 0; const K = this.kit(); if (K && K.set && !this.off) K.set(this); },
  drop() { const b = FLD.ball; if (this.path && b.locked && b.state !== 'held') { b.locked = false; b.visible = true; } this.path = this.g = null; this.dark = 0; },
  // t: { m, pos, r: how near the ball has to come, block: how near people can get, sh: shadow, play(a, b, dt), idle(a, dt), draw(a, H) }
  add(o) { const a = Object.assign({ t: rand() * 9, yaw: Math.atan2(-o.pos[0], -o.pos[2]), scale: 1, r: 1, cd: 0, sh: 2.4, gone: 0 }, o); this.things.push(a); return a; },
  at(deg, d) { const a = deg * DEG; return [Math.sin(a) * d * MTR, 0, -Math.cos(a) * d * MTR]; },
  open(a0, a1, d0, d1, gap = 5) { for (let i = 0; i < 40; i++) { const p = this.at(rrange(a0, a1), rrange(d0, d1)); if (this.things.every(t => vdistXZ(t.pos, p) > gap) && ['LF', 'CF', 'RF'].every(k => vdistXZ(p, DEF_POS[k]) > 3.2)) return p; } return this.at((a0 + a1) / 2, (d0 + d1) / 2); },
  re() { FLD.predT = 0; assignDefense(false); },
  // ---------- is it going to happen this time? ----------
  contact(B, b, ev, la, hrBound) {
    this.path = this.g = null; for (const a of this.things) { a.will = undefined; a.gone = 0; } const K = this.kit(); if (!K || this.off) return false;
    const w = hrBound ? 'hr' : la > 22 && ev > 25 ? 'fly' : 'gnd', L = Object.keys(K.play).filter(k => K.play[k].w.includes(w)); if (!L.length || GAG.force) return false;
    let k; if (this.force) { k = this.force; if (!L.includes(k)) return false; } else { if (rand() >= (w === 'fly' ? 0.86 : 0.42) * this.heat) { this.heat = Math.min(1.4, this.heat + 0.13); return false; } const W = L.map(q => (w === 'fly' && K.play[q].w === 'fly' ? 2.5 : 1) / (1 + 3 * (this.used[q] || 0))); let r = rand() * W.reduce((a, c) => a + c, 0), i = 0; while (i < L.length - 1 && (r -= W[i]) > 0) i++; k = L[i]; }
    const touch = FLD.pred.find(p => !p.air) || FLD.pred[FLD.pred.length - 1]; this.g = { k, t: 0, st: 0, w: 0, land: vcopy(touch.p), landT: touch.t, stop: vcopy(FLD.pred[FLD.pred.length - 1].p) }; if (K.play[k].init) K.play[k].init(this.g, b, B); return true;
  },
  mark(k) { this.used[k] = (this.used[k] || 0) + 1; this.log[k] = (this.log[k] || 0) + 1; this.heat = 0.6; if (MAIN.debug || MAIN.debugPlays) console.log('LOG trick ' + k); },
  go(g) { g.st = 1; g.w = g.t; this.mark(g.k); },
  play(dt) { // inside fieldUpdate, before the ball moves
    const b = FLD.ball, K = this.kit(); if (!K) return; const P = this.path;
    if (P) { if (b.state === 'held' || b.state === 'none') this.path = null; else { P.t += dt; const u = clamp(P.t / P.T, 0, 1); if (P.at) b.pos = P.at(u); if (P.upd) P.upd(u, dt); if (this.path === P && P.t >= P.T) { this.path = null; P.done(); } } }
    if (!b.hr && !b.gr) for (const a of this.things) { if (a.cd > 0) a.cd -= dt; if (a.play) a.play(a, b, dt); }
    const g = this.g; if (g) { g.t += dt; K.play[g.k].run(g, b, dt); }
  },
  dim() { if (this.dk > 0.01) POST.gain = POST.gain.map((v, i) => v * lerp(1, [0.17, 0.2, 0.32][i], this.dk)); },
  tick(dt) { // everything breathes, whatever the game is doing
    for (const a of this.things) { a.t += dt; if (a.idle) a.idle(a, dt); } this.dk += ((this.dark ? 1 : 0) - this.dk) * Math.min(1, dt * (this.dark ? 16 : 7)); if (this.dark && G && G.phase !== 'play') this.dark = 0;
  },
  // ---------- somebody or something has got the ball ----------
  // o: { T, at(u): where it is, blind: nobody can see it (p: where it went in), hide, done(), tap(): what a touch does }
  carry(o) { const b = FLD.ball; if (FLD.gag && !FLD.gag.st) FLD.gag = null; this.path = Object.assign({ t: 0, T: 1, r: 1.7 }, o); b.locked = true; b.vel = [0, 0, 0]; b.killer = b.glow = b.wind = b.arrow = null; if (o.hide) b.visible = false; if (o.down) { b.landed = true; b.state = 'loose'; if (!b.firstLand) b.firstLand = [b.pos[0], 0, b.pos[2]]; if (!b.fairDecided) decideFair(b); } this.re(); },
  free(v) { const b = FLD.ball; this.path = null; b.locked = false; b.visible = true; b.stopped = false; b.vel = v; b.state = b.landed ? 'loose' : 'fly'; this.re(); },
  pred() { // where it will be: out of reach as long as something has hold of it, then falling free
    const P = this.path, b = FLD.ball, L = [], dt = 1 / 30; let t = 0; if (P.blind) return [{ t: 0, p: [P.p[0], 0, P.p[2]], air: false, h: 0, stop: true }];
    for (let q = P.t; q < P.T; q += dt, t += dt) { const p = P.at(q / P.T); L.push({ t, p, air: !b.landed, h: Math.max(p[1], 4) }); }
    const c = new Ball(); c.pos = P.at(1); c.vel = vcopy(P.v || [0, 0, 0]); c.landed = b.landed; for (const q of predictBall(c, 8, dt, FLD.envMul)) L.push(Object.assign(q, { t: q.t + t })); return L;
  },
  loose(b) { return (b.state === 'fly' || b.state === 'loose') && !b.locked && !b.gr && !b.hr && !b.dead && !b.phantom && !(b.skyT > 0) && b.fair !== false; },
  // a throw that comes down near q
  toss(q, up) { const p = FLD.ball.pos, g = GRAV * PARK.def.phys.grav, T = (up + Math.sqrt(up * up + 2 * g * Math.max(0, p[1]))) / g; return [(q[0] - p[0]) / T * 1.05, up, (q[2] - p[2]) / T * 1.05]; },
  // people walk round whatever stands there
  round(pl) { for (const a of this.things) { if (!a.block) continue; const dx = pl.pos[0] - a.pos[0], dz = pl.pos[2] - a.pos[2], L = Math.hypot(dx, dz); if (L >= a.block) continue; const nx = L > 1e-3 ? dx / L : 1, nz = L > 1e-3 ? dz / L : 0, v = pl.vel || [0, 0, 0], s = v[0] * -nz + v[2] * nx < 0 ? -1 : 1, q = a.block - L; pl.pos[0] += nx * q - nz * s * q * 0.95; pl.pos[2] += nz * q + nx * s * q * 0.95; } },
  // ---------- the player's thumb ----------
  wants() { const T = this.path && this.path.tap || this.g && this.g.tap; return !!T && (!this.g || !this.g.side || this.g.side === (G.isUserOffense() ? 'off' : 'def')); },
  tap(e) { if (e) UI.swingFx([e.clientX, e.clientY]); const T = this.path && this.path.tap || this.g && this.g.tap; if (T) T(); },
  ask(txt, side) { if (G.autoAll || side && side !== (G.isUserOffense() ? 'off' : 'def')) return; UI.hint(txt, 1.7, 'throw'); },
  // ---------- drawing ----------
  draw(H) {
    this.rings.length = 0; for (const a of this.things) { if (a.hide) continue; if (a.draw) guard(() => a.draw(a, H), () => { a.draw = null; a.hide = true; }); else toonMesh(prop(typeof a.m === 'function' ? a.m(a) : a.m), { pos: a.pos, yaw: a.yaw, scale: a.scale, rot: a.rot, sq: a.sq }, H); }
    if (this.path && this.path.bub) this.bubble(FLD.ball.pos, this.path.bub); const g = this.g; if (g && g.bub) this.bubble(g.bub[0], g.bub[1]);
  },
  bubble(p, r) { // a big soap bubble: a clear skin, a bright rim, two lights
    const rt = R.camRight, up = R.camUp, w = 1 + 0.05 * Math.sin(R.time * 7), q = (x, y) => vadd(vmad(p, rt, x * r * w), vscale(up, y * r / w)), o = (c, s, a, col = [1, 1, 1]) => FX.orbs.push({ x: c[0], y: c[1], z: c[2], size: s, r: col[0], g: col[1], b: col[2], a });
    o(p, r * 2, 0.2, [0.62, 0.92, 1]); o(q(-0.42, 0.46), r * 0.42, 0.9); o(q(-0.16, 0.7), r * 0.16, 0.9); o(q(0.5, -0.5), r * 0.2, 0.5); this.rings.push([p, r, w]);
  },
  shine(line3, solid) { if (!this.rings.length) return; solid(true); for (const [p, r, w] of this.rings) { const at = a => vadd(vmad(p, R.camRight, Math.cos(a) * r * w), vscale(R.camUp, Math.sin(a) * r / w)); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU, k = 0.5 + 0.5 * Math.sin(a * 2 + R.time * 2); line3(at(a), at(b), r * 0.045, [lerp(0.7, 1, k), lerp(0.95, 0.86, k), 1, 0.95]); } } solid(false); },
};
const TRIXNAME = { clam: '大蛤蜊吞球', bubble: '泡泡把球帶走', fbub: '泡泡把人帶走', puffer: '有人撿到河豚', hand: '地下伸出鬼手', dog3: '三頭犬搶球', soup: '孟婆送湯', dark: '全場停電', wisp: '球被鬼附身', tomb: '打到墓碑', vent: '火山口噴球', burst: '草地噴火', gust: '芭蕉扇搧飛球', butt: '有人屁股著火', spring: '球彈在雲上', skyhole: '球掉進雲洞', hole: '球掉進雲洞', skyman: '有人從雲上掉下去', stork: '送子鳥送錯', cupid: '愛神亂射箭', cracker: '踩到鞭炮', techno: '三太子帶動跳', dice: '野手擲骰子', claw: '夾娃娃機夾走球', table: '辦桌被打翻', cart: '打到香腸攤' }; // for the morning paper
// ---------- poses ----------
Object.assign(GPOSE, {
  held: t => { const s = Math.sin(t * 19), c = Math.cos(t * 19); return { root: [0, 0.4, 0.05 + s * 0.02], pitch: 0.42 + s * 0.08, hPitch: -0.34, fR: [0.13, 0.05, -0.1], fL: [-0.13, 0.05, -0.04], kR: [0.3, 0.4, 0.6], kL: [-0.3, 0.4, 0.6], hR: [0.34, 0.62 + c * 0.24, 0.3 + s * 0.12], hL: [-0.34, 0.62 - c * 0.24, 0.3 - s * 0.12], eR: [0.7, 0.6, 0.1], eL: [-0.7, 0.6, 0.1] }; }, // somebody has him by the ankles
  hot: t => { const s = Math.sin(t * 22); return { root: [0, 0.42 + Math.abs(s) * 0.03, 0], pitch: 0.1, hPitch: -0.2, fR: [0.14, 0.05 + Math.max(0, s) * 0.16, 0.02], fL: [-0.14, 0.05 + Math.max(0, -s) * 0.16, 0.02], kR: [0.2, 0.5, 0.7], kL: [-0.2, 0.5, 0.7], hR: [0.16, 0.66 + Math.max(0, s) * 0.16, 0.34], hL: [-0.16, 0.66 + Math.max(0, -s) * 0.16, 0.34], eR: [0.55, 0.45, 0.1], eL: [-0.55, 0.45, 0.1] }; },
  drink: t => { const k = up1(t, 0.35, 0.6) * (1 - up1(t, 1.1, 1.3)); return { root: [0, 0.43, 0], pitch: -0.08 * k, hPitch: -0.4 * k, hR: [0.09, lerp(0.56, 0.82, k), 0.3], hL: [-0.09, lerp(0.56, 0.82, k), 0.3], eR: [0.5, 0.45, 0.1], eL: [-0.5, 0.45, 0.1], fR: [0.12, 0.05, 0], fL: [-0.12, 0.05, 0] }; },
  swoon: t => { const s = Math.sin(t * 5); return { root: [s * 0.04, 0.43, 0], roll: s * 0.09, hRoll: 0.24 + s * 0.06, hPitch: -0.06, hR: [0.06, 0.62, 0.27], hL: [-0.06, 0.62, 0.27], eR: [0.45, 0.42, 0.1], eL: [-0.45, 0.42, 0.1], fR: [0.09, 0.05, 0], fL: [-0.05, 0.05 + Math.abs(s) * 0.02, -0.1], kL: [-0.1, 0.4, 0.5] }; },
  rave: t => { const q = Math.floor(t / 0.24) % 8, u = (t / 0.24) % 1, b = Math.abs(Math.sin(u * PI)), s = q % 2 ? 1 : -1; return q < 4 ? { root: [s * 0.06, 0.38 + b * 0.06, 0], roll: s * 0.12, hRoll: -s * 0.14, hR: s > 0 ? [0.34, 1.12, 0.14] : [0.22, 0.5, 0.24], hL: s > 0 ? [-0.22, 0.5, 0.24] : [-0.34, 1.12, 0.14], eR: [0.7, 0.8, 0], eL: [-0.7, 0.8, 0], fR: [0.18, 0.05 + (s < 0 ? b * 0.12 : 0), 0.02], fL: [-0.18, 0.05 + (s > 0 ? b * 0.12 : 0), 0.02], kR: [0.3, 0.5, 0.6], kL: [-0.3, 0.5, 0.6] } : { root: [0, 0.36 + b * 0.08, 0], yaw: s * 0.4, hR: [0.4, 0.74 + s * 0.2, 0.16], hL: [-0.4, 0.74 - s * 0.2, 0.16], eR: [0.7, 0.7, -0.1], eL: [-0.7, 0.7, -0.1], fR: [0.2, 0.05, 0], fL: [-0.2, 0.05, 0], kR: [0.4, 0.4, 0.6], kL: [-0.4, 0.4, 0.6] }; }, // the body moves by itself
  dice: t => { const k = t < 0.55 ? 0 : up1(t, 0.55, 0.68), s = Math.sin(t * 30) * (1 - k); return { root: [0, 0.3, 0], pitch: 0.34 + 0.1 * k, hPitch: -0.2, fR: [0.16, 0.05, 0.02], fL: [-0.16, 0.05, -0.04], kR: [0.4, 0.3, 0.6], kL: [-0.4, 0.3, 0.6], hR: [0.12 + s * 0.05, lerp(0.7, 0.3, k), lerp(0.2, 0.46, k)], eR: [0.55, 0.45, 0], hL: [-0.24, 0.34, 0.2], eL: [-0.6, 0.4, 0] }; },
});
Object.assign(SFX, {
  gulp() { this.tone({ type: 'sine', f: 520, f2: 90, dur: 0.24, g: 0.55, a: 0.004 }); this.tone({ type: 'sine', f: 110, f2: 240, dur: 0.12, g: 0.4, delay: 0.24 }); this.nb({ type: 'lowpass', f: 700, f2: 180, dur: 0.2, g: 0.5 }); },
  sneeze() { this.tone({ type: 'sawtooth', f: 260, f2: 520, dur: 0.4, g: 0.14, lp: 1200, a: 0.1 }); this.nb({ type: 'bandpass', f: 1600, f2: 500, dur: 0.6, g: 0.9, q: 0.6, delay: 0.42, a: 0.003 }); this.tone({ type: 'sawtooth', f: 420, f2: 130, dur: 0.4, g: 0.22, lp: 1000, delay: 0.42 }); },
  bubbles(n = 7) { for (let i = 0; i < n; i++) this.tone({ type: 'sine', f: 300 + Math.random() * 300, f2: 700 + Math.random() * 700, dur: 0.07, g: 0.2, a: 0.003, delay: i * 0.06 + Math.random() * 0.03 }); },
  honk() { [0, 0.24, 0.48].forEach((d, i) => { const l = i === 2 ? 0.5 : 0.16; this.tone({ type: 'square', f: 370, dur: l, g: 0.13, lp: 1700, delay: d }); this.tone({ type: 'square', f: 466, dur: l, g: 0.11, lp: 1700, delay: d }); }); },
  fire() { this.fireUp(); this.nb({ type: 'highpass', f: 3000, dur: 0.7, g: 0.35, a: 0.05, delay: 0.1 }); },
  sizzle() { this.nb({ type: 'highpass', f: 4200, f2: 2400, dur: 0.85, g: 0.4, a: 0.01 }); for (let i = 0; i < 8; i++) this.nb({ type: 'bandpass', f: 2600, dur: 0.03, g: 0.4, q: 3, delay: 0.05 + i * 0.08 }); },
  erupt() { this.nb({ type: 'lowpass', f: 1800, f2: 120, dur: 0.9, g: 1, a: 0.004 }); this.tone({ type: 'sine', f: 70, f2: 190, dur: 0.35, g: 0.7, a: 0.01 }); this.nb({ type: 'bandpass', f: 700, f2: 2600, dur: 0.5, g: 0.5, q: 0.7, delay: 0.05 }); },
  bigwind() { this.nb({ type: 'bandpass', f: 260, f2: 1900, dur: 1.5, g: 0.7, q: 1.1, a: 0.25 }); this.tone({ type: 'sine', f: 190, f2: 420, dur: 1.2, g: 0.12, a: 0.3 }); },
  lightsOut() { this.tone({ type: 'sawtooth', f: 340, f2: 28, dur: 0.75, g: 0.24, lp: 900 }); this.nb({ type: 'highpass', f: 2800, dur: 0.04, g: 0.6 }); this.tone({ type: 'sine', f: 392, f2: 370, dur: 1.4, g: 0.08, a: 0.3, delay: 0.7 }); }, lightsOn() { this.nb({ type: 'highpass', f: 2600, dur: 0.04, g: 0.6 }); this.tone({ type: 'triangle', f: 500, f2: 1000, dur: 0.12, g: 0.2, delay: 0.03 }); },
  crackers(n = 9) { for (let i = 0; i < n; i++) { const d = i * 0.085 + Math.random() * 0.04; this.nb({ type: 'highpass', f: 1500 + Math.random() * 900, dur: 0.05, g: 0.85, a: 0.001, delay: d }); this.nb({ type: 'lowpass', f: 700, f2: 160, dur: 0.08, g: 0.6, a: 0.001, delay: d }); } },
  techno(sec = 2.4) { for (let t = 0, i = 0; t < sec; t += 0.12, i++) { if (i % 4 === 0) { this.tone({ type: 'sine', f: 150, f2: 42, dur: 0.2, g: 0.9, a: 0.001, delay: t }); } if (i % 4 === 2) this.nb({ type: 'highpass', f: 6500, dur: 0.05, g: 0.36, a: 0.001, delay: t }); const n = [220, 220, 330, 220, 294, 294, 262, 330][i % 8]; this.tone({ type: 'sawtooth', f: n, dur: 0.1, g: 0.13, lp: 2200, a: 0.002, delay: t }); if (i % 8 === 6) this.tone({ type: 'square', f: 880, f2: 1320, dur: 0.1, g: 0.08, lp: 3400, delay: t }); } },
  rattle() { for (let i = 0; i < 9; i++) this.tone({ type: 'triangle', f: 1500 + Math.random() * 900, dur: 0.035, g: 0.3, a: 0.001, delay: i * 0.055 }); this.tone({ type: 'triangle', f: 1250, dur: 0.05, g: 0.35, delay: 0.62 }); this.tone({ type: 'triangle', f: 1050, dur: 0.05, g: 0.35, delay: 0.72 }); },
  clatter() { for (let i = 0; i < 12; i++) this.tone({ type: 'triangle', f: 1300 + Math.random() * 2600, dur: 0.1, g: 0.2, a: 0.001, delay: Math.random() * 0.32 }); this.nb({ type: 'lowpass', f: 1300, f2: 300, dur: 0.3, g: 0.8, a: 0.001 }); this.nb({ type: 'highpass', f: 3000, dur: 0.2, g: 0.4, delay: 0.05 }); },
  servo(sec = 1) { this.tone({ type: 'square', f: 180, f2: 210, dur: sec, g: 0.07, lp: 900, a: 0.03 }); this.tone({ type: 'sawtooth', f: 90, dur: sec, g: 0.08, lp: 500, a: 0.03 }); [0, 0.12, 0.24].forEach((d, i) => this.tone({ type: 'square', f: 988 + i * 196, dur: 0.08, g: 0.06, lp: 3000, delay: d })); },
  bonkSoft() { this.tone({ type: 'sine', f: 330, f2: 760, dur: 0.16, g: 0.4, a: 0.002 }); this.tone({ type: 'triangle', f: 660, f2: 1200, dur: 0.12, g: 0.14, delay: 0.03 }); },
});
// what a man does when he is about to throw, and something comes between
const heldBy = (g, t0 = 0.5) => { const b = FLD.ball, f = b.state === 'held' && b.holder; return f && f.hasBall && !f.decided && !f.dive && !(f.lift > 0) && !(f.stun > 0) && f.fpos !== 'C' && !FLD.throwSel && g.t > t0 && !b.caughtFly && FLD.runners.some(r => r.state === 'run' && r.dir > 0) && G.outs < 3 ? f : null; };
const homeYaw = p => Math.atan2(-p[0], -p[2]), sideOf = (p, s = 1) => { const y = homeYaw(p); return [Math.cos(y) * s, 0, -Math.sin(y) * s]; };
const freshRun = (lo, hi) => FLD.runners.find(r => r.state === 'run' && r.dir > 0 && !(r.delay > 0) && r.s > SEG * lo && r.s < SEG * hi && !r.slide && r.pl.sprite.visible && !FLD.ball.hr && !(r.wait != null && r.s >= r.wait - 0.02));

// ==================== 龍宮海底 ====================
Object.assign(PROP_DRAW, {
  clamB() { const c = [255, 172, 194], d = [236, 132, 168], w = [255, 238, 236]; SB([0, 0.17, 0], [0.98, 0.2, 0.82], c); for (let i = 0; i < 9; i++) { const a = -1.28 + i * 0.32; SB([Math.sin(a) * 0.92, 0.27, Math.cos(a) * 0.74], [0.17, 0.13, 0.15], i % 2 ? c : d); } SB([0, 0.31, 0.0], [0.84, 0.09, 0.66], w); SB([0, 0.37, 0.12], [0.36, 0.07, 0.34], [255, 122, 150]); },
  clamT() { const c = [255, 172, 194], d = [236, 132, 168], k = [44, 34, 56]; SB([0, 0.44, 0], [0.98, 0.32, 0.82], c); for (let i = 0; i < 9; i++) { const a = -1.28 + i * 0.32; SC([Math.sin(a) * 0.3, 0.68, -0.34 + Math.cos(a) * 0.1], [Math.sin(a) * 0.92, 0.42, Math.cos(a) * 0.74], 0.1, 0.13, i % 2 ? c : d); } for (const s of [-1, 1]) { SC([s * 0.3, 0.7, 0.3], [s * 0.34, 1.0, 0.4], 0.07, 0.06, c); SB([s * 0.34, 1.08, 0.42], 0.17, [255, 255, 255]); SB([s * 0.32, 1.09, 0.56], [0.075, 0.095, 0.035], k); SB([s * 0.3, 1.13, 0.59], [0.022, 0.028, 0.012], [255, 255, 255]); SB([s * 0.62, 0.6, 0.5], [0.12, 0.07, 0.05], [255, 120, 140]); } },
  pufff() { const y = [255, 206, 86], w = [255, 250, 236], k = [44, 34, 50], d = [214, 140, 50]; SB([0, 0, 0], [0.5, 0.47, 0.5], y); SB([0, -0.13, 0.07], [0.44, 0.35, 0.45], w); for (let i = 0; i < 22; i++) { const t = i * 2.399, u = 1 - (i + 0.5) / 11, q = Math.sqrt(Math.max(0, 1 - u * u)), n = [Math.cos(t) * q, u, Math.sin(t) * q]; if (n[2] > 0.72 && Math.abs(n[1]) < 0.5) continue; SC([n[0] * 0.44, n[1] * 0.42, n[2] * 0.44], [n[0] * 0.66, n[1] * 0.62, n[2] * 0.66], 0.05, 0.005, d); } for (const s of [-1, 1]) { SB([s * 0.21, 0.14, 0.42], [0.13, 0.14, 0.07], w); SB([s * 0.19, 0.14, 0.485], [0.055, 0.07, 0.025], k); SB([s * 0.33, -0.02, 0.38], [0.07, 0.04, 0.04], [255, 130, 130]); SB([s * 0.56, -0.02, -0.06], [0.14, 0.09, 0.05], d); } SB([0, -0.08, 0.5], [0.09, 0.06, 0.05], [240, 110, 110]); SC([0, 0, -0.46], [0, 0.06, -0.72], 0.07, 0.13, d); },
});
function clamPlay(a, b, dt) { // it can smell a ball: shuffles over, opens wide, and shuts
  a.o += ((a.full ? 0 : a.near ? 1 : 0.24 + 0.12 * Math.sin(a.t * 1.7)) - a.o) * Math.min(1, dt * (a.full ? 30 : 10)); if (a.full || !TRIX.loose(b) || a.cd > 0) return;
  const q = b.landed || b.state === 'loose' ? [b.pos[0] + b.vel[0] * 0.3, 0, b.pos[2] + b.vel[2] * 0.3] : (FLD.pred.find(p => !p.air) || { p: [99, 0, 99] }).p, d = vdistXZ(a.pos, q), D = vdistXZ(a.pos, b.pos); a.near = D < 4 && b.pos[1] < 3.4;
  if (a.will === undefined && D < 7 && (b.pos[1] < 4)) a.will = rand() < 0.62; if (a.will && d > 0.35 && d < 5.4 && a.gone < 3.4 && b.pos[1] < 4) { const s = Math.min(d, 5.6 * dt); a.pos[0] += (q[0] - a.pos[0]) / d * s; a.pos[2] += (q[2] - a.pos[2]) / d * s; a.gone += s; a.hopT = (a.hopT || 0) + dt; a.pos[1] = Math.abs(Math.sin(a.hopT * 13)) * 0.3; if (Math.random() < dt * 9) seaBubble(a.pos[0], 0.3, a.pos[2], 0.14, 1); } else a.pos[1] = Math.max(0, a.pos[1] - dt * 2.4);
  if (D > a.r || b.pos[1] > 1.15) return;
  a.full = 1; a.near = 0; a.pos[1] = 0; a.cd = 4; TRIX.mark('clam'); const f = fielderList().filter(ableFielder).sort((x, y) => vdistXZ(x.pos, a.pos) - vdistXZ(y.pos, a.pos))[0]; SFX.chomp(); SFX.gulp(); FX.shake = 0.2; word(vadd(a.pos, [0, 1.1, 0]), '啊嗚！', 't2', -1); for (let i = 0; i < 12; i++) seaBubble(a.pos[0] + gauss() * 0.6, 0.5 + Math.random() * 0.4, a.pos[2] + gauss() * 0.5, 0.1 + Math.random() * 0.12, 1.4);
  GAG.close(a, 1.2, { d: 5.2, h: 1.2, up: 0.8, slow: 0.6 }); GAG.tell('大蛤蜊吞球', '球滾進大蛤蜊嘴裡，牠「喀」一聲合起來了！'); later(0.4, () => SHOW.say(a, ['嗯……脆脆的', '是珍珠嗎？', '沒有，我沒看到'][Math.floor(rand() * 3)], 1.1));
  TRIX.carry({ T: rrange(1.5, 2.1), at: () => [a.pos[0], 0.45, a.pos[2]], blind: true, p: a.pos, hide: true, down: true, r: a.block + 0.5, wait: GPOSE.what, done() {
    a.full = 0; a.o = 1; a.cd = 3; a.near = 0; b.pos = vadd(a.pos, [Math.sin(a.yaw) * 0.5, 0.8, Math.cos(a.yaw) * 0.5]); const w = fielderList().filter(q => ableFielder(q) && vdistXZ(q.pos, a.pos) < a.block + 1.4)[0], q = w && rand() < 0.35 ? w.pos : farSpot(a.pos, 9 * MTR, 20 * MTR); TRIX.free(TRIX.toss(q, w && q === w.pos ? 1.8 : rrange(2.8, 3.8))); SFX.pop(); SFX.bubbles(5); word(vadd(a.pos, [0, 1.3, 0]), '呸！', 't2'); SHOW.say(a, '不是珍珠！', 1.2); spray(vadd(a.pos, [0, 0.9, 0]), 12, [[0.8, 0.97, 1]], 0.12, 4);
  } });
}
const CLAM = { r: 1.0, block: 1.25, sh: 2.7, o: 0.3, h: 1.4, play: clamPlay, idle(a, dt) { if (!G || G.phase !== 'play') { a.full = 0; a.near = 0; a.pos[1] = 0; a.o += (0.24 + 0.12 * Math.sin(a.t * 1.7) - a.o) * Math.min(1, dt * 5); if (Math.random() < dt * 0.35) seaBubble(a.pos[0], 0.7, a.pos[2], 0.16, 2); } }, draw(a, H) { const s = 1 + (a.full ? 0.05 * Math.sin(a.t * 22) : 0); toonMesh(prop('clamB'), { pos: a.pos, yaw: a.yaw, scale: 1, sq: [s, 1 / s] }, H); toonMesh(prop('clamT'), { pos: a.pos, yaw: a.yaw, scale: 1, sq: [s, 1 / s], rot: [-a.o * 0.85, 0, 0], pivot: [0, 0.32, -0.74] }, H); } };
const TRIX_KIT = {
  ryugu: {
    set(P) { for (const s of [-1, 1]) P.add(Object.assign({}, CLAM, { pos: P.open(s < 0 ? -30 : 9, s < 0 ? -9 : 30, 58, 80) })); },
    play: {
      // a bubble as big as a man closes round a fly ball and carries it off
      bubble: { w: 'fly', run(g, b, dt) {
        if (g.st) return; if (!TRIX.loose(b) || b.state !== 'fly') { TRIX.g = null; return; } if (g.t < 0.45 || b.vel[1] > 0.8 || b.pos[1] < 3.2) { if (b.vel[1] < 0 && b.pos[1] < 3.2) TRIX.g = null; return; }
        TRIX.go(g); const p0 = vcopy(b.pos), a0 = fieldAng(p0[0], p0[2]), R0 = Math.hypot(p0[0], p0[2]), T = rrange(2.3, 3.4), out = rand() < 0.3 && Math.abs(a0) < 0.7; let p1 = null, y1 = rrange(3.8, 4.8);
        if (out) { const a = clamp(a0 + rrange(-0.12, 0.12), -0.7, 0.7), r = fenceR(a) + 2.2; p1 = [Math.sin(a) * r, 0, -Math.cos(a) * r]; y1 = 4.6; } else for (let i = 0; i < 30; i++) { const a = rand() * TAU, d = rrange(4, 9), q = [p0[0] + Math.cos(a) * d, 0, p0[2] + Math.sin(a) * d], r = Math.hypot(q[0], q[2]), t = fieldAng(q[0], q[2]); p1 = q; if (r > 12 && Math.abs(t) < 0.68 && r < fenceR(t) - 3) break; }
        const pop = by => { if (!TRIX.path || !TRIX.path.bub) return; const p = vcopy(b.pos), s = by ? 0.5 : 2.6; g.st = 2; SFX.pop(); SFX.bubbles(6); word(p, '啵！', 't2'); spray(p, 26, [[0.7, 0.95, 1], [1, 1, 1]], 0.12, 5); TRIX.free(b.hr ? b.vel : [gauss() * s, 0.4, gauss() * s]); };
        TRIX.carry({ T, bub: 1.0, v: [0, 0, 0], at: u => { const k = smooth(u), p = vlerp(p0, [p1[0], 0, p1[2]], k); p[1] = lerp(p0[1], y1, Math.min(1, u * 1.8)) + Math.sin(u * T * 2.6) * 0.3; return p; }, tap: () => { if (TRIX.path && TRIX.path.t > 0.35) pop(1); }, upd: (u) => { COS(() => { if (rand() < 0.12) seaBubble(b.pos[0] + gauss() * 0.7, b.pos[1] - 0.9, b.pos[2], 0.12, 1.2); }); const f = !G.humanDef() ? fielderList().find(q => ableFielder(q) && vdistXZ(q.pos, b.pos) < 1.4) : null; if (f && !g.poke && u > 0.3 && rand() < 0.02) { g.poke = 1; f.liftV = 5; f.lift = 0.01; f.setAnim('jump'); SHOW.say(f, '戳破它！', 0.9); later(0.3, () => pop(1)); } }, done: () => { TRIX.path = { bub: 1 }; const v = out ? [Math.sin(fieldAng(b.pos[0], b.pos[2])) * 2.4, 0.6, -Math.cos(fieldAng(b.pos[0], b.pos[2])) * 2.4] : null; pop(0); if (v) { b.vel = v; TRIX.re(); } } });
        SFX.bubbles(10); SFX.boing(); word(vadd(p0, [0, 1.2, 0]), '咕嚕～', 't1'); G.slowT = Math.max(G.slowT || 0, 0.7); G.slowK = 0.45; const L = fielderList().find(q => q.task && q.task.k === 'chase'); if (L) { setFace(L, 'w w u J', 1.6); later(0.3, () => SHOW.say(L, '喂！那是我的球！', 1.3)); } GAG.tell('泡泡把球帶走了', out ? '大泡泡包住了球，慢慢往全壘打牆外面飄……！' : '大泡泡包住了球，在天上飄來飄去！'); TRIX.ask('點螢幕，戳破泡泡！');
      } },
      // or round a man
      fbub: { w: 'fly gnd', run(g, b, dt) {
        if (!g.st) { const f = lead(); if (!f || g.t < 0.35 || vlen(f.vel || [0, 0, 0]) < 3.6 * MTR || vdistXZ(f.pos, b.pos) < 3 * MTR) { if (g.t > 6) TRIX.g = null; return; } TRIX.go(g); g.f = f; g.side = 'def'; g.T = 1.7; g.tap = () => { g.T -= 0.24; f.sprite.sq = [1.08, 0.94]; SFX.popAt(3); }; occupy(f, 2.6, PANIC, 'w w u J'); SFX.bubbles(9); SFX.boing(); word(vadd(f.pos, [0, 1.6, 0]), '咕嚕嚕！', 't2', 1); GAG.close(f, 1.5, { d: 6.4, h: 1.1, up: 1.1, slow: 0.65 }); SHOW.say(f, '放我出去！！', 1.4); GAG.tell('泡泡抓人', `${f.hero.name}被大泡泡包住，飄起來了！`); TRIX.re(); TRIX.ask('快點螢幕，把泡泡擠破！', 'def'); return; }
        const u = g.t - g.w, f = g.f, s = f.sprite.scale || 1; if (g.st === 1) { if (f.ko || u > g.T) { g.st = 2; g.bub = g.tap = null; f.liftV = 0; f.stun = 0.75; f.doing = null; f.slipT = 0.7; SFX.pop(); word(vadd(f.pos, [0, f.lift + 1.4, 0]), '啵！', 't2'); spray(vadd(f.pos, [0, f.lift + 0.7, 0]), 26, [[0.7, 0.95, 1], [1, 1, 1]], 0.12, 5); later(0.45, () => { SFX.thud(); FX.kick(f.pos[0], f.pos[2], 10, { ring: 1.8 }); setFace(f, 'x x s J', 1); }); TRIX.re(); return; } f.lift = 1.9 * smooth(clamp(u / 0.6, 0, 1)) + 0.14 * Math.sin(u * 4); f.liftV = 0; f.yaw += dt * 1.4; g.bub = [vadd(f.pos, [0, f.lift + 0.68 * s, 0]), 1.02 * s]; }
      } },
      // that was not the ball
      puffer: { w: 'gnd', run(g, b, dt) {
        if (g.st) return; const f = lead(); if (!f || !TRIX.loose(b) || b.state !== 'loose' || b.pos[1] > 0.6 || g.t < 0.5 || vdistXZ(f.pos, b.pos) > 1.5 || rOf(b.pos) < 13 * MTR) { if (g.t > 8) TRIX.g = null; return; }
        TRIX.go(g); const p = [b.pos[0], 0, b.pos[2]], n = vnorm([f.pos[0] - p[0] + 0.01, 0, f.pos[2] - p[2]]), sd = [-n[2], 0, n[0]]; b.vel = vadd(vscale(sd, (rand() < 0.5 ? -1 : 1) * 2.6), [0, 1.5, 0]); b.landed = true; f.catchCD = 1.7; occupy(f, 1.55, t => t < 0.42 ? GPOSE.grab(t) : POSE.hurt(t), 'w w u J'); f.yaw = Math.atan2(-n[0], -n[2]);
        const a = SHOW.add({ m: 'pufff', pos: vadd(p, [0, 0.2, 0]), yaw: Math.atan2(n[0], n[2]), scale: 0.36, life: 3.6, h: 0.7, upd: (z, d) => { const k = up1(z.t, 0.42, 0.56); z.scale = lerp(0.36, 1.35, k) * (1 + 0.05 * Math.sin(z.t * 30) * k); z.pos[1] = z.t < 1.5 ? lerp(0.2, 0.72, k) : z.pos[1] + d * 2.2; if (z.t > 1.5) z.rot = [0, 0, Math.sin(z.t * 9) * 0.3]; } });
        later(0.42, () => { SFX.balloon(); word(vadd(p, [0, 1, 0]), '膨！', 't2', -0.8); damage(f, 3, 'hit', f.pos); knockback(f, n, 2.4); setFace(f, 'x x s J', 1.4); later(0.35, () => SHOW.say(f, '這不是球！！', 1.1)); SHOW.say(a, '哼！', 1.1); }); GAG.close({ pos: p, lift: 0 }, 1.4, { d: 5, h: 1.2, up: 0.8, slow: 0.6 }); GAG.tell('撿到河豚', `${f.hero.name}彎腰一撿，撿起來的是一隻河豚！`); TRIX.re();
      } },
    },
  },
};
