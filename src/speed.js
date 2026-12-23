// ===== speed.js : everything that makes the ball look fast =====
// A cartoon ball that stretches as it flies, the comet tail behind it, wind streaks rushing past the lens, rings of burst air,
// manga focus lines at the edge of the picture, and the camera that chases a hard-hit ball.
const SPD = {
  mesh: null, hist: [], streaks: [], rings: [], T: 0, v: 0, spin: 0, focus: 0, fov: 0, acc: 0, cur: null, was: 'none', lineT: 0, lineSeed: 1, dust: 0,
  init() { // round white ball, red stitches
    this.mesh = toonBake(() => {
      const W = [255, 253, 246], RD = [226, 44, 38], A = 22, B = 13, P = [];
      for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const p = j / B * PI, a = i / A * TAU; P.push([Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)]); }
      for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; for (const k of j === 0 ? [a, b, b + 1] : j === B - 1 ? [a, b, a + 1] : [a, b, a + 1, a + 1, b, b + 1]) tpV(P[k], P[k], W); }
      const seam = t => { const c = 0.44, th = PI / 2 - (PI / 2 - c) * Math.cos(t), ph = t / 2 + c * Math.sin(2 * t); return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; };
      const N = 64, at = i => { const t = i / N * 2 * TAU, p = seam(t), q = seam(t + 0.03), d = vnorm(vsub(q, p)); return [p, vnorm(vcross(p, d))]; };
      for (let i = 0; i < N; i++) { const [p, s] = at(i), [q, u] = at(i + 1), w = 0.085, a = vscale(vnorm(vmad(p, s, w)), 1.012), b = vscale(vnorm(vmad(p, s, -w)), 1.012), c = vscale(vnorm(vmad(q, u, w)), 1.012), d = vscale(vnorm(vmad(q, u, -w)), 1.012); for (const k of [a, b, c, b, d, c]) tpV(k, vnorm(k), RD); }
    });
  },
  reset() { this.hist.length = 0; this.v = 0; },
  // what the ball is doing right now: colour, tail length (seconds of flight), how hot
  look() {
    const b = FLD.ball, p = G && G.pitch; if (!G || b.visible === false) return null;
    if (G.phase === 'flight' && p) {
      if (p.junk || (p.clones && !p.trueSight)) return null; // a tail would give the real ball away
      const heat = p.special ? 1 : clamp((p.kmh - 116) / 42, 0, 1);
      return { k: 'pitch', heat, col: p.special ? SPECIAL_COLORS[p.special] || [1, 0.8, 0.3] : heat > 0.72 ? [1, 0.34, 0.1] : heat > 0.4 ? [1, 0.74, 0.16] : [0.36, 0.76, 1], tau: 0.1 + 0.07 * heat, max: 4 };
    }
    if (G.phase !== 'play' && G.phase !== 'result') return null;
    if (b.state === 'throw') return { k: 'throw', heat: 0.35, col: [0.36, 0.8, 1], tau: 0.14, max: 3.6 };
    if (b.state === 'fly' || b.state === 'loose') {
      if (b.mask || (b.invisible && FLD.playT < 1.5)) return null;
      const c = G.contact || {}, t = c.tier || 0, heat = clamp((this.v / MTR - 10) / 26, 0, 1);
      return { k: 'hit', heat, col: b.killer ? [1, 0.14, 0.08] : c.hrBound ? [1, 0.7, 0.1] : t >= 2 ? [1, 0.5, 0.12] : t === 1 ? [1, 0.86, 0.24] : [0.8, 0.9, 1], tau: b.state === 'loose' ? 0.12 : 0.19 + 0.05 * t, max: 8 };
    }
    return null;
  },
  // how far things are blown up for a small screen: never thinner than a few pixels
  size(pos) {
    const D = Math.max(0.5, (pos[0] - R.camPos[0]) * R.camFwd[0] + (pos[1] - R.camPos[1]) * R.camFwd[1] + (pos[2] - R.camPos[2]) * R.camFwd[2]), vm = MAIN.visMode || '', H = R.cssH, m = 2 * D * Math.tan(R.fovy / 2) / H; // metres per css pixel out there
    const base = vm === 'bat' ? 0.27 : vm === 'pitch' ? 0.25 : 0.26, px = vm === 'field' || vm === 'overview' ? Math.max(9, H * 0.0145) : Math.max(6.5, H * 0.0098);
    return Math.max(base, px * m) * (FLD.ball.size || 1);
  },
  ring(c, n, o = {}) { if (this.rings.length < 24) this.rings.push(Object.assign({ c: vcopy(c), n: vnorm(n), r0: 0.15, r1: 1.4, w: 0.13, t: 0, life: 0.34, col: [1, 1, 1] }, o)); },
  streak(p, v, len, life, w, col) { if (this.streaks.length < 150) this.streaks.push({ p, v, len, life, max: life, w, col }); },
  // hard ball into leather (or flesh): a flash of star and ring, squarely at the lens
  pop(pos, v) {
    const k = clamp((v / MTR - 14) / 26, 0, 1), n = vscale(R.camFwd, -1), sc = this.size(pos) / 0.26; this.ring(pos, n, { r0: 0.12 * sc, r1: (0.55 + 0.7 * k) * sc, w: 0.1 * sc, life: 0.24 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rand(), d = vadd(vscale(R.camRight, Math.cos(a)), vscale(R.camUp, Math.sin(a))); this.streak(vmad(pos, d, 0.25 * sc), vscale(d, 5.5 * sc), 0.5 * sc * (0.6 + k), 0.16, 0.035 * sc, [1, 1, 1]); }
  },
  // the pitch leaves the hand
  release(p, P0) {
    this.reset(); const k = clamp((p.kmh - 116) / 42, 0, 1), d = vnorm(vsub(p.P1, P0)); if (p.junk) return;
    if (k > 0.45 || p.special) this.ring(P0, d, { r0: 0.2, r1: 1.1 + k, w: 0.16, life: 0.3, col: p.special ? SPECIAL_COLORS[p.special] || [1, 1, 1] : [1, 1, 1] });
    SFX.pitchFly(p.kmh, Math.min(1.4, p.T));
  },
  // the ball leaves the bat. The camera goes after hard liners and grounders; for high flies it throws its head back
  launch(c, foulBack) {
    const b = FLD.ball, v = b.vel, h = Math.hypot(v[0], v[2]); this.reset(); this.next = [4 * MTR, 9.2 * MTR, 16.8 * MTR, 26 * MTR]; this.from = vcopy(b.pos);
    if (c.tier >= 1) this.ring(b.pos, v, { r0: 0.2, r1: 1.0 + c.tier * 0.4, w: 0.13, life: 0.3 });
    SFX.batFly(c.ev, c.la, c.tier);
    G.chase = null; if (foulBack || c.hrBound || b.skyT > 0 || b.phantom || G.gagCam || c.tier < 1 || h < 15 * MTR || c.la > 62) return;
    const d = vnorm([v[0], 0, v[2]]), up = c.la > 27; G.camHold = Math.min(G.camHold, up ? 0.05 : 0.1);
    const L = G.batter && G.batter.hero.bats === 'L' ? -1 : 1; G.chase = { t: 0, dur: up ? 0.62 : b.killer ? 0.85 : 0.56, d, up, side: Math.abs(d[0]) > 0.12 ? -Math.sign(d[0]) : L, from: G.camPrev === 'bat' ? { eye: vcopy(MAIN.cam.eye), tgt: vcopy(MAIN.cam.tgt), fov: MAIN.cam.fov } : null, last: vcopy(b.pos) };
  },
  chaseCam(vf) {
    const c = G.chase, b = FLD.ball, d = c.d, rt = [-d[2], 0, d[0]], k = c.from ? smooth(clamp(c.t / 0.16, 0, 1)) : 1; if (b.visible !== false && (b.state === 'fly' || b.state === 'loose')) c.last = vcopy(b.pos); const p = c.last;
    let eye, tgt, fov;
    if (c.up) { eye = [c.side * 0.5, 1.15, 4.4 + c.t * 1.5]; tgt = p; fov = vf(58, 52, 74); }
    else { const back = 3.5 + 2.0 * c.t; eye = vadd(vmad(vmad(p, d, -back), rt, c.side * 0.85), [0, 1.0 + c.t * 1.1, 0]); eye[1] = Math.max(eye[1], 0.95); tgt = vadd(vmad(p, d, 6), [0, -0.1, 0]); fov = vf(56, 56, 78); }
    if (k < 1) { eye = vlerp(c.from.eye, eye, k); tgt = vlerp(c.from.tgt, tgt, k); fov = lerp(c.from.fov, fov, k); }
    return { eye, tgt, fov, focus: [6, 24], snap: 1, hard: 1 };
  },
  update(dt) {
    const b = FLD.ball, sdt = dt * (G ? (G.timeScale || 1) * (G.slowmo || 1) : 1), real = Math.min(dt, 0.05); this.T += sdt; this.lineT -= real; if (this.lineT <= 0) { this.lineT = 0.045; this.lineSeed = 1 + Math.floor(rand() * 9999); }
    const L = this.cur = this.look(), H = this.hist;
    if (L && b.pos) {
      const q = H[H.length - 1], j = q ? vdist(q.p, b.pos) : 0;
      if (q && (this.was !== L.k || j > Math.max(3, this.v * sdt * 5))) this.reset();
      if (H.length && sdt > 1e-5) { const v = vdist(H[H.length - 1].p, b.pos) / sdt; this.v = this.v ? lerp(this.v, v, 0.5) : v; }
      if (!H.length || j > 0.01) H.push({ p: vcopy(b.pos), t: this.T }); if (H.length > 60) H.shift(); this.was = L.k;
      this.spin += sdt * (18 + this.v / MTR * 0.5);
    } else { if (this.was !== 'none') { if ((this.was === 'throw' || this.was === 'hit') && b.state === 'held' && this.v > 14 * MTR && G && G.phase === 'play') this.pop(b.pos, this.v); this.was = 'none'; } if (H.length) { H.shift(); H.shift(); } }
    // ---- chase
    const c = G && G.chase; if (c) { c.t += dt; const st = b.state; if (G.phase !== 'play' || G.gagCam || G.scene || c.t > c.dur || !(st === 'fly' || st === 'loose') || (c.t > 0.2 && this.v < 9 * MTR)) { if (G.phase === 'play' && c.t < c.dur && !c.end) { c.end = 1; c.dur = Math.min(c.dur, c.t + 0.22); } else if (c.t >= c.dur || G.phase !== 'play' || G.gagCam || G.scene) G.chase = null; } }
    // ---- burst air along the way of a hard-hit ball; a wake of dust under a low one
    if (L && L.k === 'hit' && this.next && this.from) {
      const run = vdist(this.from, b.pos), t = G.contact ? G.contact.tier : 0; while (this.next.length && run > this.next[0]) { this.next.shift(); if ((t >= 2 || b.killer) && this.v > 20 * MTR) this.ring(b.pos, b.vel, { r0: 0.3, r1: 1.5, w: 0.13, life: 0.34, col: b.killer ? [1, 0.75, 0.6] : [1, 1, 1] }); }
      const gy = groundY(b.pos[0], b.pos[2]), low = b.pos[1] - gy, vh = Math.hypot(b.vel[0], b.vel[2]); if (low < 0.7 && vh > 9 * MTR) { this.dust += sdt * vh / MTR * (low < 0.25 ? 1.5 : 0.8); let n = 0; while (this.dust >= 1 && n++ < 3) { this.dust -= 1; FX.kick(b.pos[0], b.pos[2], 1, { vx: b.vel[0], vz: b.vel[2], sc: 0.9 }); } if (n >= 3) this.dust = 0; }
    }
    // ---- wind streaks
    const vm = G ? MAIN.viewMode() : '', p = G && G.pitch, fl = G && G.phase === 'flight' && L && L.k === 'pitch' && p; let rate = 0;
    if (fl && (vm === 'bat' || vm === 'pitch')) rate = 26 + 120 * L.heat; else if (vm === 'chase') rate = 130;
    this.acc += rate * real; let n = 0;
    while (this.acc >= 1 && n++ < 12) {
      this.acc -= 1; const a = rand() * TAU, w = [1, 1, 1];
      if (vm === 'chase') { const d = c && !c.up ? c.d : vnorm(b.vel), rt = vnorm(vcross(d, [0, 1, 0])), r = rrange(1.1, 4.6), q = vadd(vmad(vmad(R.camPos, d, rrange(5, 16)), rt, Math.cos(a) * r), [0, Math.sin(a) * r * 0.8 + 0.4, 0]); if (q[1] > 0.15) this.streak(q, vscale(d, -6), rrange(1.6, 3.6), rrange(0.2, 0.4), rrange(0.012, 0.03), w); }
      else { const r = rrange(vm === 'bat' ? 0.75 : 0.9, 3.4), z = vm === 'bat' ? rrange(-8, -1.4) : rrange(-12, -2.4), q = [b.pos[0] * 0.5 + Math.cos(a) * r, 1.1 + Math.sin(a) * r * 0.9, z], sp = rrange(24, 36) * (0.7 + 0.4 * L.heat); if (q[1] > 0.12) this.streak(q, [0, 0, sp], rrange(1, 2.2) * (0.7 + 0.6 * L.heat), rrange(0.12, 0.24), rrange(0.008, 0.02), L.heat > 0.7 && rand() < 0.3 ? [1, 0.86, 0.6] : w); }
    }
    if (n > 12) this.acc = 0;
    for (const s of this.streaks) { s.life -= real; s.p = vmad(s.p, s.v, real); } this.streaks = this.streaks.filter(s => s.life > 0);
    for (const r of this.rings) r.t += real; this.rings = this.rings.filter(r => r.t < r.life);
    // ---- lens
    const k = fl ? smooth(clamp((p.t / p.T - 0.12) / 0.7, 0, 1)) : 0, want = fl ? k * (0.25 + 0.75 * L.heat) : vm === 'chase' ? 0.85 : G && G.phase === 'aim' ? 0.5 : 0;
    this.focus = lerp(this.focus, want, 1 - Math.exp(-real * (want > this.focus ? 22 : 12))); this.fov = lerp(this.fov, fl ? (vm === 'bat' ? 4.5 : -1.5) * k * (0.4 + 0.6 * L.heat) : 0, 1 - Math.exp(-real * 14));
  },
  // ---------- drawing ----------
  // the ball itself (in the toon pass): stretched along its flight, spinning
  drawBall(pos, H, tint) {
    if (!this.mesh) return; const gl = R.gl, u = PROG.toon.u, s = this.size(pos) / 2, D = (pos[0] - R.camPos[0]) * R.camFwd[0] + (pos[1] - R.camPos[1]) * R.camFwd[1] + (pos[2] - R.camPos[2]) * R.camFwd[2]; if (D < 0.25) return;
    const h = this.hist, L = this.cur, n = h.length; let d = [0, 0, 1], st = 1;
    if (L && n > 1) { const q = vsub(h[n - 1].p, h[Math.max(0, n - 3)].p); if (vlen(q) > 1e-3) { d = vnorm([-q[0], q[1], q[2]]); /* sprite space mirrors x */ const slow = G ? Math.min(1, (G.timeScale || 1) * (G.slowmo || 1)) : 1; st = 1 + clamp(this.v / MTR * slow * 0.0125 / s, 0, L.k === 'pitch' ? 0.75 : 1.15) * clamp((n - 1) / 3, 0, 1); } }
    const q = Math.pow(st, -0.4), ax = vnorm(vadd(vcross(d, [0, 1, 0]), [1e-4, 0, 0])), a = -this.spin, c = Math.cos(a), sn = Math.sin(a), rot = v => vadd(vadd(vscale(v, c), vscale(vcross(ax, v), sn)), vscale(ax, vdot(ax, v) * (1 - c)));
    const col = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => { const r = rot(e), k = vdot(r, d); return vscale(vadd(vscale(r, q), vscale(d, k * (st - q))), s); }); // squash across, stretch along
    TJ1.set([col[0][0], col[1][0], col[2][0], 0, col[0][1], col[1][1], col[2][1], 0, col[0][2], col[1][2], col[2][2], 0]);
    gl.uniform3f(u.uOrg, pos[0], pos[1], pos[2]); gl.uniform3f(u.uRot, 1, 0, 1); gl.uniform2f(u.uSq, 1, 1); const t = tint || [1, 1, 1];
    gl.uniform3fv(u.uEnv, [1.04, 1.04, 1.04]); if (W8.snow && !tint) gl.uniform3f(u.uTint, 1, 0.6, 0.2); /* orange ball in the snow */ else gl.uniform3f(u.uTint, t[0], t[1], t[2]); gl.uniform3f(u.uFlash, 0.06, 0.06, 0.06); gl.uniform1f(u.uGray, 0); gl.uniform2f(u.uFist, 0, 0);
    gl.uniform4fv(u.uJ, TJ1); gl.bindTexture(gl.TEXTURE_2D, TOON.white); gl.bindVertexArray(this.mesh.vao); gl.disable(gl.CULL_FACE);
    const px = s * H / (2 * D * Math.tan(R.fovy / 2)), ink = clamp(px * 0.16, 1, H * 0.0032);
    gl.uniform1f(u.uInk, 1); gl.uniform1f(u.uOL, ink); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, this.mesh.n); gl.disable(gl.CULL_FACE);
    gl.uniform1f(u.uInk, 0); gl.uniform1f(u.uOL, 0); gl.drawArrays(gl.TRIANGLES, 0, this.mesh.n); gl.bindVertexArray(null);
  },
  // point on the path, dist metres behind the ball
  back(dist) {
    const h = this.hist; let i = h.length - 1, a = h[i].p; if (dist <= 0) return a;
    for (; i > 0; i--) { const b = h[i - 1].p, l = vdist(a, b); if (dist <= l) return vlerp(a, b, dist / (l || 1)); dist -= l; a = b; } return a;
  },
  tail(tri) {
    const L = this.cur, h = this.hist; if (!L || h.length < 2 || this.v < 5 * MTR) return;
    let run = 0; for (let i = 1; i < h.length; i++) run += vdist(h[i].p, h[i - 1].p);
    const chase = MAIN.visMode === 'chase' && !(G.chase && G.chase.up), len = Math.min(clamp(this.v * L.tau * 1.15, 0.5, chase ? 2.4 : L.max), run); if (len < 0.15) return;
    const N = 14, S = [], C = R.camPos, rx = R.camRight, uy = R.camUp, fw = R.camFwd;
    for (let i = 0; i <= N; i++) { const p = this.back(len * i / N), e = vsub(p, C), z = Math.max(0.3, vdot(e, fw)); S.push({ p, x: vdot(e, rx) / z, y: vdot(e, uy) / z, z, r: this.size(p) / 2 }); }
    // across the tail as the camera sees it
    for (let i = 0; i <= N; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(N, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); S[i].s = l > 1e-5 ? vadd(vscale(rx, -dy / l), vscale(uy, dx / l)) : i ? S[i - 1].s : rx; }
    const strip = (wf, cf, n = N, off) => { let pa = null, pb = null, pc = null; for (let i = 0; i <= n; i++) { const s = S[i], w = wf(i / n) * s.r, o = off ? vadd(s.p, vadd(vscale(rx, off[0] * s.r), vscale(uy, off[1] * s.r))) : s.p, a = vmad(o, s.s, w), b = vmad(o, s.s, -w), c = cf(i / n); if (pa) { tri(pa, pb, a, pc, pc, c); tri(pb, b, a, pc, c, c); } pa = a; pb = b; pc = c; } };
    const k = clamp(0.35 + L.heat, 0, 1), c = L.col, tp = chase ? (u, e) => Math.pow(Math.max(0, 1 - u), e + 0.55) : (u, e) => Math.pow(Math.max(0, 1 - u), e), fd = chase ? u => 1 - u * u : () => 1;
    if (L.heat > 0.25) strip(u => 1.02 * tp(u, 0.62) + 0.12 * (1 - u), u => [0.13, 0.07, 0.13, 0.8 * k * (1 - u * 0.4) * fd(u)]);
    strip(u => 0.9 * tp(u, 0.72), u => [c[0], c[1], c[2], (0.45 + 0.5 * k) * (1 - u * 0.35) * fd(u)]);
    strip(u => 0.56 * tp(u, 0.9), u => [1, 1, 0.96, 0.95 * (1 - u * 0.3) * fd(u)], Math.ceil(N * 0.72));
    if (L.heat > 0.3) { // loose dashes flying along with it
      let q = this.lineSeed; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
      for (let j = 0; j < 3 + Math.round(L.heat * 3); j++) {
        const a = rn() * TAU, r = 1.35 + rn() * 1.5, off = [Math.cos(a) * r, Math.sin(a) * r], i0 = Math.floor(rn() * N * 0.5), i1 = Math.min(N, i0 + 3 + Math.floor(rn() * N * 0.5)), w = 0.07 + rn() * 0.09; let pa = null, pb = null, pc = null;
        for (let i = i0; i <= i1; i++) { const s = S[i], u = (i - i0) / (i1 - i0), ww = w * s.r * Math.sin(Math.min(1, u * 1.2 + 0.05) * PI) + 1e-4, o = vadd(s.p, vadd(vscale(rx, off[0] * s.r), vscale(uy, off[1] * s.r))), A = vmad(o, s.s, ww), B = vmad(o, s.s, -ww), cc = j % 3 ? [1, 1, 1, 0.9] : [c[0], c[1], c[2], 0.95]; if (pa) { tri(pa, pb, A, pc, pc, cc); tri(pb, B, A, pc, cc, cc); } pa = A; pb = B; pc = cc; }
      }
    }
  },
  draw(tri) {
    this.tail(tri);
    for (const s of this.streaks) { // thin wedges of rushing air
      const d = vnorm(s.v), a = vmad(s.p, d, -s.len), z = vdot(vsub(s.p, R.camPos), R.camFwd), z2 = vdot(vsub(a, R.camPos), R.camFwd); if (z < 0.4 || z2 < 0.4) continue;
      const side = vnorm(vcross(d, vsub(R.camPos, s.p))), k = Math.sin(clamp(s.life / s.max, 0, 1) * PI) * 0.8, c = [s.col[0], s.col[1], s.col[2], k], c0 = [s.col[0], s.col[1], s.col[2], 0], w = s.w * (0.6 + z * 0.09);
      tri(a, vmad(s.p, side, w), vmad(s.p, side, -w), c0, c, c);
    }
    for (const r of this.rings) {
      const k = r.t / r.life, rr = lerp(r.r0, r.r1, easeOut(k)), w = r.w * (1 - k) + 0.01, a = 0.95 * (1 - k * k) * clamp((vdot(vsub(r.c, R.camPos), R.camFwd) - 1.2) / 2.2, 0, 1), S = vnorm(Math.abs(r.n[1]) < 0.9 ? vcross(r.n, [0, 1, 0]) : vcross(r.n, [1, 0, 0])), F = vcross(S, r.n), at = (q, x) => vadd(r.c, vadd(vscale(S, Math.cos(q) * x), vscale(F, Math.sin(q) * x))), N = 26;
      for (const [o, i, c] of [[rr + 0.035, rr - w - 0.035, [0.13, 0.07, 0.13, a * 0.55]], [rr, rr - w, [r.col[0], r.col[1], r.col[2], a]]]) for (let j = 0; j < N; j++) { const p = j / N * TAU, q = (j + 1) / N * TAU, A = at(p, o), B = at(p, Math.max(0.01, i)), C = at(q, o), D = at(q, Math.max(0.01, i)); tri(A, B, C, c, c, c); tri(B, D, C, c, c, c); }
    }
  },
  // manga focus lines: wedges from the edge of the picture toward the ball
  overlay(g, W, H, dpr) {
    const s = worldToScreen(FLD.ball.pos), x = s[2] > 0 ? clamp(s[0] * dpr, W * 0.15, W * 0.85) : W / 2, y = s[2] > 0 ? clamp(s[1] * dpr, H * 0.15, H * 0.8) : H * 0.45, D = Math.hypot(W, H); let q = this.lineSeed; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647, f = this.focus, n = 54;
    for (const [col, al, m] of [['#1d1020', 0.34, 0], ['#ffffff', 0.85, 1]]) {
      g.globalAlpha = al * f; g.fillStyle = col; g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i + rn()) / n * TAU, ca = Math.cos(a), sa = Math.sin(a), ex = ca > 0 ? (W - x) / ca : ca < 0 ? -x / ca : 1e9, ey = sa > 0 ? (H - y) / sa : sa < 0 ? -y / sa : 1e9, e = Math.min(ex, ey), r0 = e * (1 - (0.1 + rn() * 0.34) * (0.55 + 0.45 * f)), w = (0.004 + rn() * 0.012) * (m ? 1 : 1.25); if (rn() < 0.25) continue;
        g.moveTo(x + ca * r0, y + sa * r0); g.lineTo(x + Math.cos(a - w) * (e + 40), y + Math.sin(a - w) * (e + 40)); g.lineTo(x + Math.cos(a + w) * (e + 40), y + Math.sin(a + w) * (e + 40)); g.closePath();
      }
      g.fill();
    }
    g.globalAlpha = 1;
  },
};
