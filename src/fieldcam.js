// ===== fieldcam.js : the broadcast camera while the ball is in play =====
// High up behind home plate and always close enough to tell everybody by his face: people are never blown up, the camera goes to them.
// It stands off a spot on the grass (q), tilts and opens until the ball and whoever the ball concerns are in the picture,
// and closes in again as the play comes to the bag.
const FCAM = {
  s: null, from: null, k: 1, mode: '',
  // css pixels for one unit of the field at that spot: a grown god is about 55 pixels tall on a phone
  px() { return 44 * Math.pow(Math.min(R.cssW, R.cssH) / 390, 0.72); },
  dist() { return clamp(R.cssH / 2 / (Math.tan(22 * DEG) * this.px()), 15, 25); },
  // q: the spot; main: never lost; pts: fitted in as far as they go; lo..hi: how far it may open up and close in
  plan(mode) {
    const b = FLD.ball, at = (p, h = 0) => [p[0], h, p[2]], man = p => [at(p), at(p, 1.45)];
    if (mode === 'overview') {
      const st = G.star; if (st && st.sprite.visible && G.phase === 'result') return { q: at(st.pos), main: at(st.pos, 0.8 + st.lift), pts: [], lo: 1.5, hi: 1.5, el: 21, low: 27, rate: 3 };
      if (G.phase === 'halfStart') { const u = smooth(clamp(G.phaseT / 1.9, 0, 1)); return { q: [0, 0, lerp(-48, -21, u) * MTR], main: [0, 0.5, lerp(-48, -21, u) * MTR], pts: [], lo: lerp(0.4, 0.62, u), hi: lerp(0.4, 0.62, u), el: lerp(18, 33, u), rate: 30 }; } // the ball park, then the men in it
      return { q: [0, 0, -21 * MTR], main: [0, 0.5, -21 * MTR], pts: [], lo: 0.6, hi: 0.6, el: 32, rate: 3 };
    }
    if (b.state === 'none' || b.pos[1] < -1) return { q: [0, 0, -22 * MTR], main: [0, 0.5, -22 * MTR], pts: [], lo: 0.7, hi: 0.7, el: 33, rate: 3 };
    const ch = fielderList().find(f => f.task && f.task.k === 'chase'), p = b.pos, el = lerp(35, 27, smooth(clamp((Math.hypot(p[0], p[2]) - 36 * MTR) / (48 * MTR), 0, 1)));
    if (b.skyT > 0) return { q: at(p), main: at(p, 1), pts: [], lo: 0.75, hi: 0.75, el, rate: 3 };
    if (b.state === 'fly' && !b.landed) { // the man underneath comes into the picture as the ball comes down
      const pr = FLD.pred || [], L = pr.find(q => !q.air) || pr[pr.length - 1], tl = L ? L.t - (0.25 - Math.max(0, FLD.predT)) : 9, w = L ? smooth(clamp(1 - (tl - 0.3) / 1.7, 0, 1)) : 0, q = L ? vlerp(at(p), at(L.p), 0.12 + 0.88 * w) : at(p), pts = [q];
      if (L && w > 0.15) { pts.push(at(L.p)); if (ch && vdistXZ(ch.pos, L.p) < 8) pts.push(...man(ch.pos)); }
      return { q, main: vcopy(p), pts, lo: 0.62, hi: 1, el, rate: 5.5 };
    }
    if (b.thr && b.thr.stay === undefined) b.thr.stay = b.thr.base < 0 && !!b.thr.by && !FLD.runners.some(r => r.state === 'run' && (r.dir || r.mustReturn)); // settled when he lets go of it
    if (b.thr && b.thr.stay && !b.thr.by.ko && (b.state === 'throw' || (b.state === 'held' && b.holder === b.thr.recv))) { const f = G.putBy || b.thr.by; return { q: at(f.pos), main: at(f.pos, 0.8 + f.lift), pts: man(f.pos), lo: 1, hi: 1.25, el, rate: 3 }; } // it is all over, the ball just goes back to the mound: stay with the man who made the play
    if (b.state === 'throw' && b.thr) { const d = vdistXZ(p, b.thr.to), q = vmad(at(p), vnorm(vsub(at(b.thr.to), at(p))), Math.min(6, d * 0.55)); return { q, main: vcopy(p), pts: d < 16 ? man(b.thr.to) : [q], lo: 0.6, hi: 1.12, near: d < 16 ? 1 : 0.5, el, rate: 6 }; } // short throws: both ends; long ones: along with the ball
    if (b.state === 'held' && b.holder) {
      const h = b.holder.pos, pts = man(h);
      if (FLD.throwSel || !b.holder.decided) for (const r of FLD.runners) if (r.state === 'run' && (r.dir !== 0 || r.mustReturn)) { const q = basePos(r.mustReturn ? r.startBase : r.dir >= 0 ? r.base + 1 : r.base); if (vdistXZ(q, h) < 15) pts.push(at(q)); } // the bags somebody is running for; from the deep outfield the little diamond in the corner has to do
      return { q: at(h), main: at(h, 0.8 + b.holder.lift), pts, lo: 0.62, hi: 1.12, near: 0.62, el, rate: 4.5 };
    }
    // on the ground: a little ahead of the ball, with whoever is after it
    const q = [p[0] + b.vel[0] * 0.22, 0, p[2] + b.vel[2] * 0.22], pts = [q]; if (ch && vdistXZ(ch.pos, p) < 7.5) pts.push(...man(ch.pos));
    return { q, main: vcopy(p), pts, lo: 0.66, hi: 1, el, rate: 5.5 };
  },
  axes(az, el) { const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el); return { f: [sa * ce, -se, -ca * ce], rt: [ca, 0, sa], up: [sa * se, ce, -ca * se] }; },
  // where it stands follows from the spot; how it tilts and how far it opens follow from what has to be in the picture
  aim(P, s) {
    const W = R.cssW, H = R.cssH, top = Math.min(112, H * 0.17), bot = H > W && UI.mode ? UI.mode === 'throw' ? 296 : 190 : Math.min(84, H * 0.14), D = s.D, F0 = this.px() * D, A = this.axes(s.az, s.el), eye = vmad(s.q, A.f, -D);
    const pr = p => { const d = vsub(p, eye), z = Math.max(1, vdot(d, A.f)); return [vdot(d, A.rt) / z, vdot(d, A.up) / z]; }, m = pr(P.main); let u0 = m[0], u1 = m[0], v0 = m[1], v1 = m[1];
    for (const p of P.pts) { const [u, v] = pr(p); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const hw = W / 2 - 30, hh = (H - top - bot) / 2 - 22, F = Math.max(clamp(Math.min(hw / Math.max(1e-3, (u1 - u0) / 2), hh / Math.max(1e-3, (v1 - v0) / 2)), F0 * P.lo, F0 * P.hi), H / 2 / Math.tan(86 * DEG - s.el)), keep = (c, x, r) => clamp(c, x - r, x + r); // what does not fit goes over the edge on the side away from the ball
    let u = keep((u0 + u1) / 2, m[0], hw / F * (P.near || 1)), v = keep((v0 + v1) / 2, m[1], hh / F * (P.near || 1)) + (top - bot) / 2 / F;
    const x = W / 2 + (m[0] - u) * F, y = H / 2 - (m[1] - v) * F, dx = x - (W - 158), dy = 262 - y; if (dx > 0 && dy > 0 && P.main[1] < 3) { if (dx < dy) u += dx / F; else v += dy / F; } // not behind the little diamond
    v = Math.max(v, Math.tan(s.el + Math.atan(H / 2 / F) - 88 * DEG)); // never look down behind its own feet
    return { F, u, v };
  },
  // how far it is from the spot back to the wall in front of the seats (the two walls meet behind the plate)
  room(q, az) { const sa = Math.sin(az), ca = Math.cos(az), k = FIELD.foul / S45; return Math.min((k - q[0] - q[2]) / Math.max(0.2, ca - sa), (k + q[0] - q[2]) / Math.max(0.2, ca + sa)); },
  update(dt, mode, cam) {
    const P = this.plan(mode), az = Math.atan2(P.q[0], 48 * MTR - P.q[2]) * 0.85, t = this.room(P.q, az), w = smooth(clamp((14.5 - t) / 5, 0, 1)) * smooth(clamp((t - 2) / 4, 0, 1)); // w: near the backstop it comes down in front of the seats, or the hats of the crowd would fill half the picture
    const el = lerp(P.el, P.low || (R.cssH > R.cssW ? 50 : 42), w) * DEG, D0 = this.dist(), D = lerp(D0, Math.min(D0, (t - 0.9) / Math.cos(el)), w);
    if (this.s && this.mode === mode && vdistXZ(P.q, this.s.q) > 15) { this.s = null; this.far = true; } // the play goes on somewhere else altogether: cut there, a pan that fast is only a blur
    if (this.mode !== mode || !this.s) { this.s = { q: P.q, az, el, D }; Object.assign(this.s, this.aim(P, this.s)); this.from = { eye: vcopy(cam.eye), tgt: vcopy(cam.tgt), fov: cam.fov }; this.k = this.far || (mode === 'overview' && vdistXZ(this.view().eye, cam.eye) > 14) || vdot(vsub(cam.tgt, cam.eye), this.axes(az, el).f) < 0 ? 1 : 0; this.far = false; this.mode = mode; } // a long way off, or from behind the pitcher to behind the plate: cut
    else {
      const s = this.s, e = r => 1 - Math.exp(-dt * r); s.q = vlerp(s.q, P.q, e(P.rate)); s.az = lerp(s.az, az, e(3)); s.el = lerp(s.el, el, e(2.5)); s.D = lerp(s.D, D, e(3));
      const a = this.aim(P, s); s.F = lerp(s.F, a.F, e(Math.min(P.rate, a.F < s.F ? 6 : 3))); s.u = lerp(s.u, a.u, e(P.rate + 1)); s.v = lerp(s.v, a.v, e(P.rate + 1));
    }
    if (this.k < 1) this.k = Math.min(1, this.k + dt / 0.42);
  },
  leave() { this.mode = ''; this.s = null; },
  view() {
    const s = this.s, D = s.D, A = this.axes(s.az, s.el); let eye = vmad(s.q, A.f, -D), tgt = vmad(eye, vadd(A.f, vadd(vscale(A.rt, s.u), vscale(A.up, s.v))), D), fov = 2 * Math.atan(R.cssH / 2 / s.F) / DEG;
    if (this.k < 1 && this.from) { const k = smooth(this.k); eye = vlerp(this.from.eye, eye, k); tgt = vlerp(this.from.tgt, tgt, k); fov = lerp(this.from.fov, fov, k); }
    return { eye, tgt, fov, focus: [D, 26], hard: 1 };
  },
};
