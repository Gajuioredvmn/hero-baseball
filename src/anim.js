// ===== anim.js : procedural poses =====
// bat: { hand: 'R' | 'L' | 'both', dir, plant: 1 = butt end stands on the ground }
// pose fields: root yaw pitch roll cYaw hYaw hPitch hRoll hR hL eR eL fR fL kR kL fdR fdL bat glove ball expr wing capeSwing
function lerpPose(a, b, t) {
  const o = {};
  for (const k in a) {
    const va = a[k], vb = b[k];
    if (vb === undefined || va === undefined) { o[k] = t < 0.5 ? va : vb; continue; }
    if (typeof va === 'number') o[k] = va + (vb - va) * t;
    else if (Array.isArray(va)) o[k] = va.map((x, i) => x + (vb[i] - x) * t);
    else if (k === 'bat' && va && vb) { // hands: a one-handed hold and a two-handed grip melt into each other (two = how much the other hand is on)
      const ta = va.hand === 'both' ? 1 : va.two || 0, tb = vb.hand === 'both' ? 1 : vb.two || 0, tw = ta + (tb - ta) * t, one = va.hand !== 'both' && (vb.hand === 'both' || t < 0.5) ? va.hand : vb.hand;
      o[k] = { hand: tw > 0.999 || one === 'both' ? 'both' : one, two: tw, sl: (va.sl || 0) + ((vb.sl || 0) - (va.sl || 0)) * t, plant: (va.plant || 0) + ((vb.plant || 0) - (va.plant || 0)) * t, dir: vnorm(va.dir.map((x, i) => x + (vb.dir[i] - x) * t)) };
    }
    else o[k] = t < 0.5 ? va : vb;
  }
  for (const k in b) if (!(k in a)) o[k] = b[k];
  return o;
}
function keyPose(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i], [t1, p1, ease] = keys[i + 1];
    if (t <= t1) { let u = (t - t0) / (t1 - t0 || 1); u = ease === 'lin' ? u : ease === 'in' ? easeIn(u) : ease === 'out' ? easeOut(u) : smooth(u); return lerpPose(p0, p1, u); }
  }
  return keys[keys.length - 1][1];
}
const mirrorV = v => v ? [-v[0], v[1], v[2]] : v;
function mirrorPose(p) {
  const o = Object.assign({}, p);
  o.yaw = -(p.yaw || 0); o.cYaw = -(p.cYaw || 0); o.hYaw = -(p.hYaw || 0); o.roll = -(p.roll || 0); o.hRoll = -(p.hRoll || 0);
  o.root = mirrorV(p.root);
  o.hR = mirrorV(p.hL); o.hL = mirrorV(p.hR); o.eR = mirrorV(p.eL); o.eL = mirrorV(p.eR);
  o.fR = mirrorV(p.fL); o.fL = mirrorV(p.fR); o.kR = mirrorV(p.kL); o.kL = mirrorV(p.kR); o.fdR = mirrorV(p.fdL); o.fdL = mirrorV(p.fdR);
  if (p.bat) o.bat = Object.assign({}, p.bat, { hand: p.bat.hand === 'R' ? 'L' : p.bat.hand === 'L' ? 'R' : 'both', dir: mirrorV(p.bat.dir) });
  if (p.glove) o.glove = p.glove === 'R' ? 'L' : 'R';
  o.mir = !p.mir; if (p.fist && p.fist !== 'both') o.fist = p.fist === 'R' ? 'L' : 'R';
  if (p.bow) o.bow = Object.assign({}, p.bow, { hand: p.bow.hand === 'R' ? 'L' : 'R', dir: mirrorV(p.bow.dir) });
  o.ball = mirrorV(p.ball);
  return o;
}

const POSE = {
  stand(t = 0) {
    const b = Math.sin(t * 3) * 0.006;
    return { root: [0, 0.43 + b, 0], hR: [0.21, 0.24 + b, 0.03], hL: [-0.21, 0.24 + b, 0.03], fR: [0.1, 0.05, 0], fL: [-0.1, 0.05, 0] };
  },
  ready(t = 0, glove = 'L') {
    const b = Math.sin(t * 4) * 0.008;
    return { root: [0, 0.34 + b, 0], pitch: 0.32, hR: [0.12, 0.27, 0.24], hL: [-0.12, 0.27, 0.24], fR: [0.17, 0.05, 0.02], fL: [-0.17, 0.05, 0.02], glove, kR: [0.3, 0.3, 0.6], kL: [-0.3, 0.3, 0.6] };
  },
  run(phase, glove, speed = 1) { // big cartoon strides, knees up, arms pumping
    const s = Math.sin(phase), c = Math.cos(phase), st = 0.24 * speed, up = 0.2 * speed, bob = Math.abs(Math.cos(phase)) * 0.045 * speed;
    return {
      root: [0, 0.385 + bob, 0], pitch: 0.3 * speed, hPitch: -0.12, cYaw: s * 0.22, hYaw: -s * 0.22, roll: s * 0.03,
      fR: [0.085, 0.05 + Math.max(0, -c) * up, s * st], fL: [-0.085, 0.05 + Math.max(0, c) * up, -s * st], kR: [0.12, 0.45, 0.9], kL: [-0.12, 0.45, 0.9],
      hR: [0.2, 0.5 + Math.max(0, -s) * 0.16, -s * 0.24 + 0.06], hL: [-0.2, 0.5 + Math.max(0, s) * 0.16, s * 0.24 + 0.06],
      eR: [0.35, 0.35, -0.5], eL: [-0.35, 0.35, -0.5], glove, fist: 'both',
    };
  },
  squat(t = 0, glove = 'L') { // catcher
    const b = Math.sin(t * 3) * 0.005;
    return { root: [0, 0.22 + b, -0.04], pitch: 0.18, fR: [0.2, 0.05, 0.05], fL: [-0.2, 0.05, 0.05], kR: [0.5, 0.4, 0.5], kL: [-0.5, 0.4, 0.5], hR: [0.12, 0.42, 0.12], hL: [-0.08, 0.5, 0.28], glove };
  },
  sumo(t = 0, glove = 'L') { // deep sumo squat
    const b = Math.sin(t * 3) * 0.005;
    return { root: [0, 0.2 + b, 0], pitch: 0.1, fR: [0.28, 0.05, 0.02], fL: [-0.28, 0.05, 0.02], kR: [0.8, 0.35, 0.25], kL: [-0.8, 0.35, 0.25], hR: [0.22, 0.36, 0.14], hL: [-0.1, 0.48, 0.3], glove };
  },
  catchAt(target, glove = 'L') { // target in local coords. With a head that size the glove waits below the chin or goes up beside it: never into his face
    const p = POSE.ready(0, glove), m = glove === 'L' ? -1 : 1, hi = target[1] > 0.7, reach = vsub(target, [0, 0.5, 0]);
    p['h' + glove] = hi ? [m * 0.41, clamp(target[1], 0.92, 1.08), 0.2] : [clamp(target[0], -0.35, 0.35), clamp(target[1], 0.15, 0.55), clamp(target[2], 0.34, 0.46)];
    if (hi) p['e' + glove] = [m * 0.75, 0.6, -0.05];
    p.root = [clamp(reach[0] * 0.3, -0.15, 0.15), clamp(0.34 + (target[1] - 0.5) * 0.25, 0.25, 0.45), 0];
    p.pitch = target[1] < 0.3 ? 0.55 : hi ? 0.02 : 0.2;
    return p;
  },
  jumpCatch(glove = 'L') { // the arm goes up beside that big head, never across the face
    const P = { root: [0, 0.45, 0], pitch: -0.1, fR: [0.1, 0.0, -0.05], fL: [-0.08, 0.12, 0.1], hR: [0.3, 0.55, 0.1], hL: [-0.42, 1.1, 0.16], eR: [0.7, 0.5, -0.2], eL: [-0.75, 0.62, -0.1], glove: 'L', kL: [-0.2, 0.3, 0.6] }; return glove === 'R' ? mirrorPose(P) : P;
  },
  dive(glove = 'L', side = -1) { return { root: [side * 0.15, 0.18, 0], roll: -side * 1.2, pitch: 0.6, hL: [-0.45 * -side, 0.25, 0.4], hR: [0.1, 0.3, 0.2], fR: [0.25, 0.25, -0.2], fL: [0.1, 0.12, -0.25], glove }; },
  throwPose(t, glove = 'L', armSlot = 1) { // right-handed thrower facing +f (target)
    const keys = [
      [0, { root: [0, 0.4, 0], yaw: 0.0, cYaw: 0, hR: [0.08, 0.5, 0.18], hL: [-0.06, 0.5, 0.2], fR: [0.12, 0.05, 0], fL: [-0.12, 0.05, 0], glove }],
      [0.4, { root: [0, 0.4, -0.02], yaw: -0.6, cYaw: -0.4, hR: [0.32, 0.6 * armSlot + 0.12, -0.25], hL: [-0.2, 0.55, 0.32], fR: [0.13, 0.05, -0.08], fL: [-0.1, 0.1, 0.22], glove }],
      [0.62, { root: [0, 0.38, 0.06], yaw: 0, cYaw: 0.5, pitch: 0.35, hR: [0.02, 0.5 * armSlot + 0.25, 0.45], hL: [-0.25, 0.3, 0.05], fR: [0.13, 0.12, -0.12], fL: [-0.1, 0.05, 0.25], glove }, 'in'],
      [1, { root: [0, 0.38, 0.08], yaw: 0, cYaw: 0.7, pitch: 0.45, hR: [-0.2, 0.25, 0.25], hL: [-0.25, 0.3, 0.0], fR: [0.05, 0.14, -0.05], fL: [-0.1, 0.05, 0.25], glove }],
    ];
    return keyPose(keys, t);
  },
  hurt(t) { return { root: [0, 0.38, -0.1 * t], pitch: -0.5 * t, hR: [0.3, 0.6, -0.1], hL: [-0.3, 0.6, -0.1], fR: [0.12, 0.08, 0.1], fL: [-0.1, 0.12, 0.15], expr: 'ko' }; },
  lying(t) { return { root: [0, 0.12, 0], pitch: -1.45, hR: [0.35, 0.1, -0.1], hL: [-0.35, 0.1, -0.1], fR: [0.15, 0.08, 0.45], fL: [-0.15, 0.08, 0.42], expr: 'ko', hPitch: -0.2 }; },
  slide(t) { return { root: [0, 0.18, 0], pitch: -1.0, hR: [0.25, 0.45, -0.1], hL: [-0.25, 0.5, -0.05], fR: [0.08, 0.06, 0.55], fL: [-0.08, 0.15, 0.35], kL: [-0.1, 0.5, 0.5] }; },
  cheer(t) { const u = Math.abs(Math.sin(t * 6)); return { root: [0, 0.43 + u * 0.06, 0], hR: [0.38, 0.94 + u * 0.08, 0.08], hL: [-0.38, 0.94 + u * 0.08, 0.08], fist: 'both', fR: [0.1, 0.05 + u * 0.05, 0], fL: [-0.1, 0.05 + u * 0.05, 0], expr: 'shout' }; },
  fistPump(t) { const u = Math.abs(Math.sin(t * 5)); return { root: [0, 0.42, 0], hR: [0.36, 0.86 + u * 0.1, 0.12], hL: [-0.24, 0.44, 0.02], fist: 'both', fR: [0.12, 0.05, 0], fL: [-0.12, 0.05, 0], expr: 'shout', cYaw: 0.2 }; },
  sad(t) { return { root: [0, 0.4, 0], pitch: 0.35, hPitch: 0.4, hR: [0.15, 0.22, 0.08], hL: [-0.15, 0.22, 0.08], fR: [0.1, 0.05, 0], fL: [-0.1, 0.05, 0], expr: 'sad' }; },
  sit(t) { return { root: [0, 0.3, -0.08], pitch: 0.1, fR: [0.1, 0.05, 0.25], fL: [-0.1, 0.05, 0.25], kR: [0.1, 0.5, 0.8], kL: [-0.1, 0.5, 0.8], hR: [0.14, 0.32, 0.15], hL: [-0.14, 0.32, 0.15] }; },
  // ----- show time -----
  trot(t, style) {
    const slow = style === 'swag' || style === 'kiss', p = POSE.run(t * (slow ? 9 : 12.5), null, slow ? 0.72 : 0.95), u = Math.sin(t * 9), a = Math.abs(Math.sin(t * 6)); p.expr = 'shout'; p.hPitch = -0.2;
    if (style === 'fist') { p.hR = [0.34, 0.95 + u * 0.07, 0.1]; p.eR = [0.5, 0.7, -0.25]; p.pitch = 0.12; }
    else if (style === 'cheer' || style === 'spin') { p.hR = [0.38, 0.96 + u * 0.06, 0.06]; p.hL = [-0.38, 0.96 - u * 0.06, 0.06]; p.eR = [0.5, 0.7, -0.2]; p.eL = [-0.5, 0.7, -0.2]; p.pitch = 0.08; }
    else if (style === 'plane') { p.hR = [0.56, 0.62, 0]; p.hL = [-0.56, 0.62, 0]; p.eR = [0.5, 0.6, -0.3]; p.eL = [-0.5, 0.6, -0.3]; p.roll = 0.3 * Math.sin(t * 3.2); p.pitch = 0.35; }
    else if (style === 'flex') { p.hR = [0.3, 0.88 + a * 0.05, 0.08]; p.hL = [-0.3, 0.88 + a * 0.05, 0.08]; p.eR = [0.75, 0.6, -0.1]; p.eL = [-0.75, 0.6, -0.1]; p.pitch = -0.02; }
    else if (style === 'kiss') { p.hR = [0.36, 0.9 + u * 0.08, 0.12]; p.eR = [0.5, 0.6, -0.2]; p.hL = [-0.05, 0.72, 0.26 + a * 0.08]; p.eL = [-0.5, 0.45, 0.1]; p.pitch = 0; p.hYaw = 0.35 * Math.sin(t * 2.4); }
    else if (style === 'swag') { p.hL = [-0.2, 0.42, -0.02]; p.eL = [-0.6, 0.45, -0.1]; p.pitch = -0.1; p.roll = 0.1 * Math.sin(t * 9); p.hPitch = -0.1; }
    else if (style === 'fly') { return { root: [0, 0.5, 0], pitch: 1.0, hPitch: -0.75, hR: [0.12, 0.82, 0.55], hL: [-0.22, 0.42, -0.05], eR: [0.4, 0.8, 0], eL: [-0.5, 0.4, -0.3], fR: [0.09, 0.42 + u * 0.03, -0.48], fL: [-0.09, 0.4 - u * 0.03, -0.44], kR: [0.15, 0.3, 0.2], kL: [-0.15, 0.3, 0.2], fist: 'both', expr: 'shout' }; }
    return p;
  },
  toss(t) { const u = Math.sin(t * 7) * 0.05; return { root: [0, 0.3, 0], pitch: -1.4, hPitch: -0.25, hR: [0.5, 0.36 + u, -0.35], hL: [-0.5, 0.36 - u, -0.35], fR: [0.24, 0.32 - u, 0.46], fL: [-0.24, 0.32 + u, 0.46], expr: 'shout' }; },
  kneel(t) { const b = Math.sin(t * 2) * 0.006; return { root: [0, 0.23 + b, 0], pitch: 0.62, hPitch: 0.35, hR: [0.2, 0.1, 0.36], hL: [-0.2, 0.1, 0.36], fR: [0.12, 0.05, -0.24], fL: [-0.12, 0.05, -0.24], kR: [0.15, 0.1, 0.7], kL: [-0.15, 0.1, 0.7], expr: 'sad' }; },
  slip(t) { const k = clamp(t / 0.22, 0, 1), u = Math.sin(t * 16) * 0.05 * (1 - clamp(t - 0.5, 0, 1)); return { root: [0, 0.42 - 0.28 * k, -0.1 * k], pitch: -1.15 * k, hPitch: -0.1, hR: [0.42, 0.52 - 0.3 * k + u, -0.12], hL: [-0.42, 0.52 - 0.3 * k - u, -0.12], fR: [0.16, 0.05 + 0.48 * k + u, 0.42 * k], fL: [-0.16, 0.05 + 0.4 * k - u, 0.44 * k], expr: 'ko' }; },
  // ----- home-plate umpire -----
  umpBase(o) { return Object.assign({ root: [0, 0.43, 0], pitch: 0, roll: 0, cYaw: 0, hPitch: 0, fR: [0.13, 0.05, 0], fL: [-0.13, 0.05, 0], kR: [0.2, 0.25, 0.5], kL: [-0.2, 0.25, 0.5], hR: [0.21, 0.28, 0.04], hL: [-0.21, 0.28, 0.04], eR: [0.5, 0.45, -0.3], eL: [-0.5, 0.45, -0.3] }, o); },
  umpSet(t = 0) { const b = Math.sin(t * 2.5) * 0.004; return POSE.umpBase({ root: [0, 0.3 + b, -0.03], pitch: 0.42, hPitch: -0.32, fR: [0.18, 0.05, 0.03], fL: [-0.18, 0.05, 0.03], kR: [0.5, 0.35, 0.5], kL: [-0.5, 0.35, 0.5], hR: [0.16, 0.31, 0.17], hL: [-0.16, 0.31, 0.17] }); },
  umpStrike(t) {
    const hip = { hL: [-0.2, 0.42, -0.03], eL: [-0.55, 0.5, -0.05] };
    const up = POSE.umpBase(hip);
    const cock = POSE.umpBase(Object.assign({ cYaw: 0.35, hR: [0.2, 0.92, 0.05], eR: [0.45, 0.8, -0.25], expr: 'shout' }, hip));
    const punch = POSE.umpBase(Object.assign({ root: [0.05, 0.42, 0], cYaw: -0.3, roll: -0.1, fR: [0.2, 0.05, 0.02], hR: [0.5, 0.72, 0.1], eR: [0.4, 0.78, -0.3], expr: 'shout' }, hip));
    return keyPose([[0, POSE.umpSet(0)], [0.12, up], [0.24, cock], [0.33, punch, 'out'], [0.9, punch]], t);
  },
  umpK(t) { // strike three: the big punch-out
    const hip = { hL: [-0.2, 0.42, -0.03], eL: [-0.55, 0.5, -0.05] };
    const up = POSE.umpBase(Object.assign({ cYaw: 0.2 }, hip));
    const wind = POSE.umpBase(Object.assign({ root: [0.06, 0.4, 0], cYaw: 0.55, roll: 0.08, fR: [0.3, 0.05, 0.04], hR: [0.12, 1.22, -0.08], eR: [0.4, 0.95, -0.3], expr: 'shout' }, hip));
    const punch = POSE.umpBase(Object.assign({ root: [0.14, 0.36, 0], cYaw: -0.5, roll: -0.22, pitch: 0.12, fR: [0.36, 0.05, 0.06], kR: [0.6, 0.3, 0.5], hR: [0.58, 0.6, 0.16], eR: [0.45, 0.8, -0.3], expr: 'shout' }, hip));
    const recoil = POSE.umpBase(Object.assign({ root: [0.13, 0.37, 0], cYaw: -0.4, roll: -0.18, pitch: 0.1, fR: [0.36, 0.05, 0.06], kR: [0.6, 0.3, 0.5], hR: [0.42, 0.72, 0.08], eR: [0.45, 0.8, -0.3], expr: 'shout' }, hip));
    return keyPose([[0, POSE.umpSet(0)], [0.12, up], [0.26, wind], [0.36, punch, 'out'], [0.48, recoil], [0.58, punch, 'out'], [1.3, punch]], t);
  },
  umpHR(t) { const a = t * 9; return POSE.umpBase({ cYaw: 0.1, hPitch: -0.2, hR: [0.44 + Math.cos(a) * 0.04, 0.92 + Math.sin(a) * 0.05, 0.12], eR: [0.6, 0.8, -0.25], hL: [-0.2, 0.42, -0.03], eL: [-0.55, 0.5, -0.05] }); },
  umpFoul(t) { const u = Math.min(1, t / 0.15); return POSE.umpBase({ hR: [0.22 + u * 0.13, 0.3 + u * 0.66, 0.06 + u * 0.06], hL: [-0.22 - u * 0.13, 0.3 + u * 0.66, 0.06 + u * 0.06], eR: [0.6, 0.8, -0.2], eL: [-0.6, 0.8, -0.2] }); },
  lead(t) { const b = Math.sin(t * 3) * 0.01; return { root: [0, 0.32 + b, 0], pitch: 0.3, fR: [0.2, 0.05, 0], fL: [-0.2, 0.05, 0], hR: [0.2, 0.32, 0.15], hL: [-0.2, 0.32, 0.15], kR: [0.4, 0.3, 0.5], kL: [-0.4, 0.3, 0.5] }; },
};

// ---------- batting: stance, load, swing (right-handed; mirrored for lefties) ----------
// +x is the catcher's side, -x the pitcher, +z the plate. Every hitter starts from one sound baseball set-up:
// feet wide, knees soft, weight on the back leg, hands by the back shoulder, eyes on the pitcher. His style changes it on purpose.
const VN = (x, y, z) => vnorm([x, y, z]);
const lerpV = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const two = (g, dir, extra) => ({ hR: g, hL: g, bat: Object.assign({ hand: 'both', dir }, extra || {}) });
const pulse = (t, period, from, to) => { const u = (t % period - from) / (to - from); return u <= 0 || u >= 1 ? 0 : Math.sin(u * PI); }; // 0..1..0 once per period
const hold = (t, period, len, ramp = 0.35) => { const u = t % period; return clamp(Math.min(u / ramp, (len - u) / ramp), 0, 1); }; // eased on/off window
function stanceBase(t) {
  const b = Math.sin(t * 2.6), w = Math.sin(t * 4.2);
  return Object.assign({ root: [0.03 + b * 0.008, 0.372 + b * 0.007, 0], pitch: 0.13, roll: 0, yaw: -0.12, cYaw: -0.3, hPitch: -0.04, look: 0.3,
    fR: [0.18, 0.05, -0.04], fL: [-0.21, 0.05, 0.05], kR: [0.5, 0.3, 0.6], kL: [-0.4, 0.3, 0.7], expr: 'normal' }, two([0.25, 0.7 + b * 0.008, 0.07], VN(0.3 + w * 0.07, 0.9, -0.22 + w * 0.05)));
}
const blendTo = (p, o, k) => k <= 0 ? p : lerpPose(p, Object.assign({}, p, o), k);
const STANCE = {
  // 金太郎: sumo wrestler's base, bat straight up like a tree; every few seconds a slow shiko stomp
  sumo(t, p) {
    const s = pulse(t, 5.2, 0.2, 1.5), b = Math.sin(t * 1.8);
    return Object.assign(p, { root: [0.02 + s * 0.09, 0.3 + s * 0.05, 0], pitch: 0.12, roll: s * 0.2, fR: [0.25, 0.05, -0.02], fL: [-0.27 - s * 0.05, 0.05 + s * 0.24, 0.04], kR: [0.9, 0.3, 0.45], kL: [-0.95, 0.5, 0.4] }, two([0.25, 0.66 + b * 0.012, 0.09], VN(0.14, 0.98, -0.12)));
  },
  // 豬八戒: big-man swagger, rake over one shoulder, the other fist on his hip, belly to the plate
  shoulder(t, p) {
    const b = Math.sin(t * 2);
    return Object.assign(p, { root: [0.02 + b * 0.022, 0.4 + Math.abs(b) * 0.008, 0], pitch: -0.05, roll: b * 0.04, yaw: 0.1, cYaw: -0.12, hR: [0.24, 0.62 + b * 0.012, 0.14], hL: [-0.22, 0.44, 0.03], eL: [-0.6, 0.55, -0.1], fist: 'both', bat: { hand: 'R', dir: VN(0.42, 0.72, -0.55) } });
  },
  // 哪吒: on his toes like a fencer; now and then the fire-tipped spear makes one full turn over his head
  spin(t, p) {
    const h = Math.abs(Math.sin(t * 5)) * 0.02, k = hold(t, 3.6, 1.05, 0.16), a = (t % 3.6) / 1.05 * TAU * 2;
    Object.assign(p, { root: [0.02, 0.385 + h, 0], fR: [0.17, 0.05 + h * 0.4, -0.05], fL: [-0.2, 0.06 + h * 0.8, 0.07] }, two([0.23, 0.66, 0.1], VN(0.62, 0.62, -0.42)));
    const q = blendTo(p, { hR: [0.4, 0.62, 0.06], eR: [0.55, 0.45, -0.1], hL: [-0.28, 0.56, 0.16], bat: { hand: 'R', dir: VN(0.1, 0, 0) } }, k), A = 2.2 + a; if (k > 0) q.bat.dir = VN(0.16 + 0.46 * (1 - k), Math.sin(A) * k + 0.62 * (1 - k), Math.cos(A) * k - 0.42 * (1 - k)); return q;
  },
  // 須佐之男: iai. Deep, silent, blade hidden behind the hip, only the eyes move
  iai(t, p) {
    const b = Math.sin(t * 1.4) * 0.004;
    return Object.assign(p, { root: [0.03, 0.31 + b, 0.02], pitch: 0.36, hPitch: -0.3, yaw: -0.35, cYaw: -0.5, look: 0.32, fR: [0.25, 0.05, -0.1], fL: [-0.3, 0.05, 0.14], kL: [-0.6, 0.3, 0.7], kR: [0.5, 0.25, 0.5] }, two([0.25, 0.43 + b, 0.05], VN(0.9, -0.05, -0.42)));
  },
  // 天狗: the one-legged stance, à la 王貞治: front knee up, perfectly balanced on the back leg
  leg(t, p) {
    const b = Math.sin(t * 1.7);
    return Object.assign(p, { root: [0.075, 0.425 + b * 0.005, 0], roll: 0.05 + b * 0.02, pitch: 0.06, fR: [0.075, 0.05, 0], fL: [-0.06, 0.33 + b * 0.015, 0.1], kL: [-0.45, 0.62, 0.75], kR: [0.25, 0.25, 0.7] }, two([0.25, 0.74, 0.04], VN(-0.12 + b * 0.05, 0.98, 0.1)));
  },
  // 沙悟淨: calm ritual, à la 鈴木一朗: spade held out upright at the pitcher, sleeve tugged, then into a tall quiet set
  upright(t, p) {
    const k = hold(t, 5.5, 2.3), b = Math.sin(t * 1.6) * 0.006;
    Object.assign(p, { root: [0.02, 0.405 + b, 0], pitch: 0.06, fR: [0.13, 0.05, -0.03], fL: [-0.14, 0.05, 0.03] }, two([0.24, 0.68 + b, 0.08], VN(0.12, 0.98, -0.12)));
    return blendTo(p, { cYaw: 0.2, look: 0.7, hL: [-0.42, 0.72, 0.16], hR: [-0.06, 0.66, 0.2], eR: [0.3, 0.4, 0.4], bat: { hand: 'L', dir: VN(-0.06, 1 - 0.75 * Math.sin(k * PI), 0.04 + 1.5 * Math.sin(k * PI)) } }, k);
  },
  // 孫悟空: staff across the shoulders, rolling his hips; then he plants it, one knee up, fist on his hip, chin out at the pitcher
  yoke(t, p) {
    const b = Math.sin(t * 2.4), k = hold(t, 6, 1.9);
    Object.assign(p, { root: [b * 0.02, 0.355, 0], pitch: 0.12, yaw: b * 0.06, cYaw: 0.1, roll: b * 0.05, look: 0.3, hR: [0.3, 0.8, -0.1], hL: [-0.3, 0.8, -0.1], eR: [0.5, 0.45, -0.1], eL: [-0.5, 0.45, -0.1], fist: 'both', fR: [0.23, 0.05, -0.03], fL: [-0.23, 0.05, 0.03], kR: [0.8, 0.3, 0.4], kL: [-0.8, 0.3, 0.4], bat: { hand: 'R', dir: VN(-1, 0.02 + b * 0.05, 0.02) } });
    return blendTo(p, { root: [0.05, 0.41, 0], yaw: 0.45, cYaw: 0.2, look: 0.95, hPitch: -0.14, hL: [-0.24, 0.46, 0.02], eL: [-0.65, 0.58, -0.15], hR: [0.34, 0.62, 0.06], eR: [0.6, 0.45, -0.1], fL: [-0.08, 0.27, 0.12], kL: [-0.5, 0.55, 0.7], fR: [0.08, 0.05, 0], bat: { hand: 'R', dir: VN(0.12, 1, 0), plant: 1 } }, k);
  },
  // 九尾狐: open stance, hip out, bat drawing slow lazy circles, up on the front toe
  open(t, p) {
    const c = t * 1.9;
    return Object.assign(p, { root: [0.055, 0.4, 0], roll: -0.07 + Math.sin(c) * 0.02, pitch: 0.03, yaw: 0.42, cYaw: -0.35, look: 0.5, fR: [0.13, 0.05, 0], fL: [-0.15, 0.085, -0.06], kL: [-0.5, 0.35, 0.6] }, two([0.25, 0.7, 0.05], VN(0.3 + Math.cos(c) * 0.16, 0.9, -0.2 + Math.sin(c) * 0.16)));
  },
  // 一寸法師: calls his shot like the Babe, then hops into the set-up
  point(t, p) {
    const k = hold(t, 5, 1.9), h = Math.abs(Math.sin(t * 5.5)) * 0.018;
    p.root[1] += h; Object.assign(p, two([0.27, 0.6 + h, 0.1], VN(0.35, 0.86, -0.3)));
    return blendTo(p, { root: [0, 0.42, 0], pitch: -0.08, cYaw: 0.5, yaw: 0.2, look: 1, hR: [-0.28, 0.84, 0.2], eR: [0.1, 0.5, 0.5], hL: [-0.23, 0.44, -0.02], eL: [-0.6, 0.55, -0.2], fist: 'both', bat: { hand: 'R', dir: VN(-0.9, 0.42, 0.05 + 1.6 * Math.sin(k * PI)) } }, k);
  },
  // 浦島太郎: the priest's stance, à la 落合博滿: loose arms, rod upright out in front, swaying like a float on the water
  fish(t, p) {
    const b = Math.sin(t * 1.5);
    return Object.assign(p, { root: [0.02 + b * 0.012, 0.405, 0], roll: b * 0.03, pitch: 0.03, yaw: 0.15, cYaw: -0.05, look: 0.42, fR: [0.15, 0.05, -0.03], fL: [-0.16, 0.05, 0.02] }, two([0.08 + b * 0.025, 0.56, 0.31], VN(-0.12 - b * 0.1, 0.72, 0.66)));
  },
  // 黑帝斯: coiled low behind the shoulder, bident drawn back like a scythe
  low(t, p) {
    const b = Math.sin(t * 1.5);
    return Object.assign(p, { root: [0.05 + b * 0.012, 0.315, 0], pitch: 0.28, hPitch: -0.22, yaw: -0.3, cYaw: -0.45, look: 0.3, fR: [0.25, 0.05, -0.06], fL: [-0.24, 0.05, 0.09], kR: [0.7, 0.3, 0.5] }, two([0.27, 0.62 + b * 0.01, 0.03], VN(0.72, 0.5, -0.5)));
  },
  // 海克力士: chest out, elbows high, the club hanging behind his head, pumping it with sheer power
  high(t, p) {
    const b = Math.sin(t * 2.1);
    return Object.assign(p, { root: [0.02, 0.385, 0], pitch: -0.04, yaw: -0.05, cYaw: -0.3, eR: [0.75, 0.95, 0], eL: [-0.2, 0.95, 0.6], fR: [0.24, 0.05, -0.04], fL: [-0.25, 0.05, 0.06] }, two([0.31, 0.88 + b * 0.025, -0.02], VN(0.3, 0.5 + b * 0.16, -0.8)));
  },
  // 荷米斯: never still: heel to heel shuffle, quick wrists
  tiptoe(t, p) {
    const a = Math.sin(t * 7), u = Math.max(0, a), v = Math.max(0, -a);
    return Object.assign(p, { root: [a * 0.02, 0.405 + Math.abs(a) * 0.012, 0], pitch: 0.1, fR: [0.14, 0.055 + u * 0.05, -0.02], fL: [-0.16, 0.055 + v * 0.05, 0.03] }, two([0.24, 0.71, 0.07], VN(0.2 + Math.sin(t * 10) * 0.14, 0.95, -0.2 + Math.cos(t * 10) * 0.14)));
  },
  // 雅典娜: phalanx guard: spear levelled at the pitcher over the shoulder, front arm measuring the distance
  javelin(t, p) {
    const b = Math.sin(t * 2) * 0.012;
    return Object.assign(p, { root: [0.05, 0.365 + b * 0.5, 0], pitch: 0.06, yaw: 0.1, cYaw: 0, look: 0.62, hR: [0.3, 0.6 + b, 0.2], eR: [0.75, 0.5, -0.2], hL: [-0.4, 0.62 - b, 0.12], bat: { hand: 'R', dir: VN(-0.95, 0.1 + b, 0.3) }, fR: [0.21, 0.05, -0.05], fL: [-0.22, 0.05, 0.05] });
  },
  // 阿基里斯: sprinter in the blocks, leaning in, bat laid back, front heel tapping
  charge(t, p) {
    const h = Math.abs(Math.sin(t * 3.4));
    return Object.assign(p, { root: [-0.02, 0.345, 0.02], pitch: 0.33, hPitch: -0.24, yaw: -0.05, cYaw: -0.4, look: 0.38, fR: [0.25, 0.05, -0.06], fL: [-0.2, 0.05 + h * 0.035, 0.07], kL: [-0.6, 0.3, 0.6] }, two([0.26, 0.6, 0.06], VN(0.78, 0.5, -0.36)));
  },
  // 奧丁: the All-Father does not crouch: spear planted, back straight, fist on his hip
  staff(t, p) {
    const b = Math.sin(t * 1.3) * 0.005;
    return Object.assign(p, { root: [0.01, 0.42 + b, 0], pitch: -0.02, yaw: 0.2, cYaw: 0.1, look: 0.62, hR: [0.33, 0.6, 0.12], eR: [0.55, 0.45, -0.1], hL: [-0.23, 0.44, 0], eL: [-0.6, 0.55, -0.2], fist: 'both', bat: { hand: 'R', dir: VN(0.05, 1, 0.02), plant: 1 }, fR: [0.14, 0.05, -0.03], fL: [-0.16, 0.05, 0.06] });
  },
  // 阿波羅: the archer's line: front arm aims at the pitcher, the bat drawn back like a string
  draw(t, p) {
    const b = Math.sin(t * 1.8) * 0.012;
    return Object.assign(p, { root: [0.06, 0.385, 0], pitch: -0.03, roll: 0.07, yaw: 0.05, cYaw: 0, look: 0.62, hL: [-0.42, 0.78 + b, 0.1], eL: [-0.3, 0.4, -0.2], hR: [0.34, 0.74, 0.02], eR: [0.7, 0.62, -0.25], bat: { hand: 'R', dir: VN(0.35, 0.92, -0.16) }, fR: [0.2, 0.05, -0.04], fL: [-0.21, 0.07, 0.05] });
  },
  // 美杜莎: a cobra: hips, chest and bat each a beat behind the other
  snake(t, p) {
    const a = Math.sin(t * 2.2), b = Math.sin(t * 2.2 - 0.9), c = Math.sin(t * 2.2 - 1.8);
    return Object.assign(p, { root: [a * 0.045, 0.375, 0], roll: -b * 0.14, hRoll: b * 0.16, pitch: 0.08, yaw: 0.05, cYaw: -0.3 + b * 0.1, look: 0.4 }, two([0.25 + c * 0.02, 0.66, 0.07], VN(0.4 + c * 0.28, 0.82, -0.36)));
  },
  // 索爾: hammer raised in one fist, the other punched out at the pitcher
  smash(t, p) {
    const b = Math.sin(t * 1.9);
    return Object.assign(p, { root: [0.04, 0.38, 0], pitch: -0.05, roll: 0.05, yaw: 0, cYaw: 0, look: 0.55, hR: [0.36, 0.86 + b * 0.02, -0.02], eR: [0.75, 0.68, -0.2], hL: [-0.38, 0.62, 0.16], fist: 'both', bat: { hand: 'R', dir: VN(0.24, 0.95, -0.15) }, fR: [0.24, 0.05, -0.04], fL: [-0.25, 0.05, 0.05] });
  },
  // 柯羅諾斯: 振り子: the front leg and the bat tick to and fro like a clock
  pendulum(t, p) {
    const a = Math.sin(t * 2.6);
    return Object.assign(p, { root: [0.04 + a * 0.015, 0.4, 0], pitch: 0.06, fR: [0.11, 0.05, 0], fL: [-0.11 - a * 0.11, 0.09 + Math.abs(a) * 0.05, 0.05], kL: [-0.4, 0.35, 0.8] }, two([0.23, 0.68, 0.09], VN(0.1 - a * 0.28, 0.95, -0.12)));
  },
};
const lookAt = p => { p.hYaw = (p.look === undefined ? 0.3 : p.look) - (p.yaw || 0) - (p.cYaw || 0); return p; };
function batStance(st, t) { const f = STANCE[st.style], p = stanceBase(t); return lookAt(f ? f(t, p) : p); }
// 后羿 bats with his bow: side-on, bow arm out at the pitcher, string drawn back toward the cheek (draw 0..1)
const BOW_AIM = vnorm([-0.5, 0.05, 0.86]), BOW_YAW = -0.9; // shoot at the ball as it crosses in front of the plate
function bowStance(t, draw = 0.5, d = BOW_AIM, yaw = BOW_YAW) {
  const b = Math.sin(t * 2) * 0.004, pull = 0.2 + 0.32 * draw;
  const mound = yaw < -1, hL = mound ? [-0.24, 0.64, 0.36] : [-0.06 + d[0] * 0.42, 0.75, 0.04 + d[2] * 0.42]; // on the mound the bow is held off to the side so his eyes stay clear
  return { root: [0, 0.39 + b, 0], pitch: 0.02, yaw: mound ? -1.0 : yaw, cYaw: 0, hPitch: 0, hYaw: mound ? 1.0 : 0.75, hL, hR: [hL[0] - d[0] * pull + (mound ? 0.1 : 0), hL[1] + 0.02, hL[2] - d[2] * pull], eR: [0.35, 0.8, -0.3],
    fR: [0.21, 0.05, -0.05], fL: [-0.24, 0.05, 0.06], kR: [0.5, 0.3, 0.6], kL: [-0.5, 0.3, 0.6], bow: { hand: 'L', dir: d, draw, arrow: true }, expr: draw > 0.8 ? 'shout' : 'normal' };
}
// the shot: string hand snaps back past the cheek, bow arm holds on the line (up: aiming a little higher or lower)
function bowShoot(t, up = 0) {
  const rel = clamp(t / 0.25, 0, 1), P = bowStance(0, 1), d = BOW_AIM;
  P.hR = [P.hR[0] - d[0] * 0.12 * rel, P.hR[1] + 0.04 * rel, P.hR[2] - d[2] * 0.12 * rel];
  P.bow = { hand: 'L', dir: vnorm([d[0], d[1] + up * 0.12, d[2]]), draw: 0, arrow: false }; P.expr = 'shout';
  return P;
}
// squared round to bunt: chest to the pitcher, knees soft, one hand up the barrel, the bat laid flat across the plate at the height of the ball
function buntPose(t, y = 0.6, hit = 0) {
  const b = Math.sin(t * 5) * 0.004, h = clamp(y, 0.52, 0.76) - 0.05, back = 0.05 * hit, d = VN(-0.1, 0.05 - 0.06 * hit, 1), L = [-0.29 + back, h + b, 0.09];
  return { root: [-0.03 + back * 0.4, 0.335 + b, 0.02], pitch: 0.2, roll: 0, yaw: 0.78, cYaw: 0.42, hPitch: 0.05, hYaw: -0.12, hRoll: 0, fR: [0.12, 0.05, 0.13], fL: [-0.12, 0.05, -0.12], kR: [-0.3, 0.28, 0.45], kL: [-0.6, 0.28, 0.1],
    hL: L, hR: [L[0] + d[0] * 0.3 - 0.015, L[1] + d[1] * 0.3 - 0.035, L[2] + d[2] * 0.3], eL: [-0.1, 0.3, -0.4], eR: [0.1, 0.25, 0.5], fist: 'both', expr: hit ? 'shout' : 'normal', bat: { hand: 'L', dir: d } };
}
// 后羿 lays his bow across instead
function bowBunt(t, y = 0.6, hit = 0) {
  const P = buntPose(t, y, hit), d = VN(-1, 0.02, 0.12); delete P.bat; P.hL = [-0.3 + 0.05 * hit, clamp(y, 0.52, 0.76) - 0.02, 0.36]; P.hR = [-0.12, 0.42, 0.02]; P.bow = { hand: 'L', dir: d, draw: 0, arrow: false, cant: 1.45 }; return P;
}
// the load he sinks into while the pitch is on its way: weight back, front knee up and in, shoulders wound past the hips, hands back
const LOAD = {
  sumo: { root: [0.07, 0.29, -0.02], fL: [-0.26, 0.2, 0.05], kL: [-0.9, 0.55, 0.4] },
  shoulder: Object.assign({ pitch: 0.02 }, two([0.3, 0.84, -0.04], VN(0.42, 0.62, -0.62))),
  iai: Object.assign({ root: [0.06, 0.29, 0], pitch: 0.38, hPitch: -0.32, fL: [-0.28, 0.05, 0.12], kL: [-0.6, 0.3, 0.7] }, two([0.29, 0.42, -0.02], VN(0.86, 0.0, -0.5))),
  leg: { root: [0.09, 0.42, -0.01], fL: [-0.02, 0.4, 0.1], kL: [-0.4, 0.75, 0.7] },
  upright: { fL: [-0.14, 0.09, 0.05], root: [0.05, 0.4, 0], cYaw: -0.55 },
  fish: two([0.27, 0.78, 0.0], VN(0.25, 0.85, -0.45)),
  low: Object.assign({ root: [0.08, 0.3, 0], fL: [-0.2, 0.13, 0.07] }, two([0.3, 0.6, -0.04], VN(0.8, 0.32, -0.52))),
  high: Object.assign({ pitch: -0.1 }, two([0.32, 0.92, -0.08], VN(0.2, 0.25, -0.95))),
  tiptoe: { fL: [-0.1, 0.1, 0.05] },
  charge: Object.assign({ pitch: 0.3, hPitch: -0.22 }, two([0.3, 0.64, -0.03], VN(0.82, 0.4, -0.42))),
  smash: { pitch: -0.12, root: [0.08, 0.4, -0.02], hR: [0.42, 0.8, -0.08], eR: [0.75, 0.6, -0.25], hL: [-0.34, 0.66, 0.2], eL: [-0.5, 0.45, -0.1], fist: 'both', bat: { hand: 'R', dir: VN(0.62, 0.68, -0.4) } },
  staff: two([0.3, 0.56, 0.02], VN(0.9, 0.06, -0.42)),
  point: two([0.3, 0.6, 0.04], VN(0.6, 0.6, -0.5)),
  pendulum: { fL: [0.02, 0.17, 0.08], root: [0.08, 0.4, 0] },
  snake: { roll: 0.14, root: [0.08, 0.37, 0] },
};
function batLoad(st, base) {
  const p = Object.assign({}, base, { root: [0.075, 0.365, -0.01], yaw: -0.38, cYaw: -0.62, pitch: 0.12, roll: 0.05, hRoll: 0, hPitch: -0.04, look: 0.34, eR: undefined, eL: undefined, fist: undefined,
    fR: [0.19, 0.05, -0.05], kR: [0.45, 0.28, 0.6], fL: [-0.1, 0.2, 0.06], kL: [-0.3, 0.6, 0.7] }, two([0.3, 0.76, -0.03], VN(0.36, 0.78, -0.5)), LOAD[st.style] || {});
  return lookAt(p);
}
// swing: t in [0,1]; contact at t=0.5. up: swing plane (-1 grounder .. 1 fly). pre: how far into the load he already was
// stride and plant, hips fire first, hands trail with the bat laid flat behind, arms long through the ball, then his own finish
const FINISH = { // [follow-through at 0.74, held finish at 1]
  sumo: [{}, Object.assign({ root: [-0.04, 0.29, 0.06], fL: [-0.34, 0.05, 0.18], kL: [-0.9, 0.3, 0.4], kR: [0.8, 0.28, 0.5], hR: [0.32, 0.62, 0.2], hL: [-0.34, 0.66, 0.02], fist: 'both', pitch: 0.1, bat: { hand: 'L', dir: VN(-0.5, 0.85, -0.2) }, yaw: 0.5, cYaw: 0.5 })],
  shoulder: [{}, { yaw: 0.9, cYaw: 0.6, pitch: -0.08, hL: [-0.3, 0.72, -0.02], hR: [0.24, 0.45, 0.05], eR: [0.6, 0.55, -0.2], fist: 'both', bat: { hand: 'L', dir: VN(-0.2, 0.8, -0.55) } }],
  spin: [{ yaw: 1.5, cYaw: 0.9 }, { root: [-0.06, 0.42, 0.02], yaw: 1.9, cYaw: 0.6, hL: [-0.38, 0.62, 0.04], hR: [0.3, 0.6, -0.1], bat: { hand: 'L', dir: VN(-0.75, 0.62, -0.1) }, fR: [0.08, 0.24, -0.16], kR: [0.4, 0.45, 0.5] }],
  iai: [{ hR: [-0.32, 0.72, 0.18], hL: [0.18, 0.5, 0.1], bat: { hand: 'R', dir: VN(-0.8, 0.5, 0.1) } }, { root: [-0.07, 0.3, 0.1], pitch: 0.3, hPitch: -0.15, yaw: 0.8, cYaw: 0.6, fL: [-0.36, 0.05, 0.2], kL: [-0.7, 0.3, 0.7], fR: [0.24, 0.1, -0.16], hR: [-0.36, 0.6, 0.12], hL: [0.22, 0.42, 0.06], bat: { hand: 'R', dir: VN(-0.72, 0.68, -0.05) } }],
  leg: [{}, Object.assign({ root: [-0.12, 0.43, 0.02], fL: [-0.13, 0.05, 0.05], fR: [0.12, 0.3, -0.14], kR: [0.45, 0.5, 0.45] }, two([-0.26, 0.78, 0.04], VN(0.2, 0.75, -0.62)))],
  upright: [{}, { hL: [-0.3, 0.7, 0.05], hR: [0.2, 0.36, 0.14], root: [-0.09, 0.41, 0.04], fR: [0.02, 0.13, 0.02], bat: { hand: 'L', dir: VN(-0.45, 0.3, -0.85) } }],
  yoke: [{}, { root: [-0.05, 0.43, 0.02], yaw: 1.1, cYaw: 0.5, hL: [-0.3, 0.94, 0.1], hR: [0.26, 0.5, 0.1], fR: [0.07, 0.28, -0.05], kR: [0.4, 0.55, 0.5], fL: [-0.14, 0.05, 0.08], bat: { hand: 'L', dir: VN(-0.75, 0.55, -0.35) } }],
  open: [{}, Object.assign({ root: [-0.08, 0.42, 0.02], fR: [0.12, 0.18, -0.2], kR: [0.35, 0.42, 0.4] }, two([-0.26, 0.8, 0.02], VN(0.35, 0.72, -0.6)))],
  point: [{ root: [-0.08, 0.5, 0.02] }, Object.assign({ root: [-0.08, 0.4, 0.02], yaw: 1.5, cYaw: 1.0 }, two([-0.26, 0.74, 0.0], VN(0.55, 0.45, -0.7)))],
  fish: [{}, Object.assign({ yaw: 0.8, cYaw: 0.6, pitch: 0 }, two([-0.2, 0.72, 0.18], VN(-0.35, 0.92, 0.1)))],
  low: [{ hR: [-0.3, 0.66, 0.06], hL: [-0.3, 0.66, 0.06] }, Object.assign({ root: [-0.06, 0.33, 0.05], pitch: 0.12 }, two([-0.27, 0.8, 0.06], VN(0.05, 0.98, -0.2)))],
  high: [{}, { root: [-0.06, 0.37, 0.05], pitch: 0.05, yaw: 1.0, cYaw: 0.7, hL: [-0.36, 0.84, 0.02], hR: [0.36, 0.62, 0.1], fist: 'both', fL: [-0.3, 0.05, 0.14], bat: { hand: 'L', dir: VN(-0.3, 0.75, -0.6) } }],
  tiptoe: [{}, { root: [-0.13, 0.4, 0.05], yaw: 1.35, cYaw: 0.4, pitch: 0.24, hL: [-0.3, 0.58, -0.04], hR: [0.06, 0.6, 0.3], fR: [-0.05, 0.16, 0.16], kR: [-0.2, 0.5, 0.8], bat: { hand: 'L', dir: VN(-0.25, -0.1, -0.95) } }],
  javelin: [{}, { root: [-0.08, 0.37, 0.05], yaw: 0.95, cYaw: 0.5, hL: [-0.38, 0.72, 0.08], hR: [0.3, 0.66, -0.06], fL: [-0.32, 0.05, 0.14], bat: { hand: 'L', dir: VN(-0.85, 0.5, -0.15) } }],
  charge: [{ pitch: 0.26 }, Object.assign({ root: [-0.12, 0.34, 0.08], pitch: 0.2, fL: [-0.36, 0.05, 0.18], kL: [-0.75, 0.3, 0.6], fR: [0.2, 0.12, -0.16] }, two([-0.28, 0.76, 0.0], VN(0.3, 0.7, -0.65)))],
  staff: [{}, { root: [-0.03, 0.42, 0.03], yaw: 0.9, cYaw: 0.4, pitch: -0.05, hL: [-0.3, 0.9, 0.08], hR: [0.24, 0.44, 0.02], eR: [0.6, 0.55, -0.2], fist: 'both', bat: { hand: 'L', dir: VN(-0.1, 1, -0.05) } }],
  draw: [{}, { root: [-0.05, 0.4, 0.03], yaw: 0.85, cYaw: 0.35, pitch: -0.06, hL: [-0.36, 0.86, 0.06], hR: [0.36, 0.72, -0.08], bat: { hand: 'L', dir: VN(-0.45, 0.88, -0.15) } }],
  snake: [{ roll: -0.14 }, Object.assign({ roll: 0.12, hRoll: -0.12, yaw: 1.3, cYaw: 0.9 }, two([-0.26, 0.7, -0.04], VN(0.6, 0.35, -0.7)))],
  smash: [{ pitch: 0.24 }, Object.assign({ pitch: 0.4, hPitch: -0.2, root: [-0.07, 0.31, 0.1], fL: [-0.34, 0.05, 0.16], kL: [-0.8, 0.3, 0.6], yaw: 0.9, cYaw: 0.5 }, two([-0.24, 0.4, 0.22], VN(-0.75, -0.6, 0.1)))],
  pendulum: [{}, Object.assign({ root: [-0.1, 0.42, 0.03], fR: [0.0, 0.12, 0.02] }, two([-0.24, 0.72, 0.1], VN(-0.3, 0.9, -0.3)))],
};
const contactY = up => 0.5 + up * 0.08;
function batSwing(st, t, up = 0, pre = 0) {
  const base0 = batStance(st, 0), L0 = batLoad(st, base0), y = contactY(up), deep = st.style === 'sumo' || st.style === 'iai' || st.style === 'low' || st.style === 'charge' ? 0.03 : 0;
  // contact: front leg braced, back heel up and knee driving at the plate, head down on the ball, hips open ahead of the chest
  const C = lookAt(Object.assign({}, base0, { root: [-0.06, 0.352 - deep, 0.05], yaw: 0.62, cYaw: 0.28, pitch: 0.2, roll: -0.05, hRoll: 0, hPitch: 0.16, look: 0.12, eR: [0.25, 0.3, 0.2], eL: [-0.4, 0.42, 0.3], fist: undefined,
    fR: [0.15, 0.11, -0.06], fL: [-0.3, 0.05, 0.12], kR: [0.1, 0.26, 0.8], kL: [-0.6, 0.25, 0.5], expr: 'shout' }, two([-0.02, y, 0.32], VN(-0.08, up * 0.25 - 0.06, 1), { sl: 1 })));
  const F0 = FINISH[st.style] || [{}, {}];
  // follow: the barrel keeps going round to the pull side and starts to rise
  const F = lookAt(Object.assign({}, C, { root: [-0.08, 0.375 - deep, 0.04], yaw: 1.0, cYaw: 0.75, pitch: 0.1, hPitch: 0.04, look: 0.5, eR: [0, 0.4, 0.5], eL: [-0.6, 0.45, -0.2], fR: [0.13, 0.14, -0.05], kR: [0, 0.28, 0.8] }, two([-0.31, 0.62 + up * 0.08, 0.08], VN(-0.5, 0.2 + up * 0.25, -0.85), { sl: 1 }), F0[0]));
  // finish: chest to the pitcher, up on the back toe, hands high over the front shoulder, bat wrapped down the back
  const E = lookAt(Object.assign({}, F, { root: [-0.08, 0.4, 0.03], yaw: 1.1, cYaw: 0.8, pitch: 0.02, roll: 0, look: 0.85, eR: undefined, eL: undefined, fR: [0.1, 0.15, -0.04], expr: 'normal' }, two([-0.27, 0.8, -0.02], VN(0.35, 0.55, -0.75), { sl: 0.8 }), F0[1]));
  // the front foot plants while the hands stay back; then the hips open ahead of the shoulders and the bat comes through flat
  const stride = Object.assign({}, lerpPose(L0, C, 0.2), { hR: L0.hR, hL: L0.hL, bat: L0.bat, cYaw: L0.cYaw - 0.05, fL: C.fL, kL: C.kL, yaw: L0.yaw + 0.05 });
  const launch = Object.assign({}, lerpPose(L0, C, 0.6), { yaw: 0.5, cYaw: lerp(L0.cYaw, C.cYaw, 0.35), fL: C.fL }, two([0.22, 0.6, 0.18], VN(0.78, 0.12, -0.6), { sl: 1 }));
  const lag = Object.assign({}, lerpPose(L0, C, 0.82), { yaw: C.yaw, cYaw: 0, fL: C.fL }, two([0.12, 0.54 + up * 0.04, 0.3], VN(0.86, 0.0, 0.5), { sl: 1 }));
  // extension just past contact: both arms long through the ball
  const ext = Object.assign({}, lerpPose(C, F, 0.35), { fL: C.fL }, two([-0.2, y + 0.04, 0.27], VN(-0.86, 0.04 + up * 0.25, 0.5), { sl: 1 }));
  for (const p of [stride, launch, lag, ext]) lookAt(p);
  const pull = Object.assign({}, lerpPose(ext, F, 0.55), two([-0.29, y + 0.08, 0.17], VN(-0.95, 0.12 + up * 0.25, -0.28), { sl: 1 }));
  const start = pre > 0 ? lerpPose(base0, L0, Math.min(1, pre)) : base0;
  const out = Object.assign({}, keyPose([[0, start], [0.2, L0], [0.32, stride], [0.41, launch, 'in'], [0.46, lag, 'lin'], [0.5, C, 'lin'], [0.56, ext, 'lin'], [0.63, pull, 'lin'], [0.72, F, 'out'], [1, E]], t)); out.quick = t > 0.33 && t < 0.8 ? 1 : 0; return out;
}
// cartoon squash and stretch through the swing: [width, height]
function swingSq(t) {
  const k = t < 0.34 ? -Math.sin(t / 0.34 * PI) * 0.055 : t < 0.7 ? Math.sin((t - 0.34) / 0.36 * PI) * 0.06 : -Math.sin((t - 0.7) / 0.3 * PI) * 0.025;
  return [1 - k * 0.6, 1 + k];
}

// ---------- pitching deliveries (right-handed) ----------
// d: {type, kick, stride, slot, twist}
function pitchDelivery(d, t) {
  const kick = d.kick || 0.35, slot = d.slot === undefined ? 1 : d.slot, tw = d.twist || 0;
  const relU = 0.6 + slot * 0.42, relS = 0.32 - slot * 0.22;
  const set = { root: [0, 0.43, 0], yaw: -1.3, cYaw: 0, hR: [0.02, 0.62, 0.16], hL: [-0.02, 0.62, 0.16], fR: [0.08, 0.05, -0.05], fL: [-0.12, 0.05, 0.08], glove: 'L', ball: null };
  const lift = { root: [0, 0.45, -0.02], yaw: -1.45 - tw, cYaw: -0.25 - tw * 0.5, pitch: -0.05, hR: [0.04, 0.78, 0.1], hL: [-0.02, 0.8, 0.12], fR: [0.08, 0.05, -0.04], fL: [-0.06, 0.05 + kick, 0.12], kL: [-0.2, 0.8, 0.6], glove: 'L' };
  const stride = { root: [0, 0.36, 0.1], yaw: -0.9, cYaw: -0.45, pitch: 0.1, hR: [0.42, 0.5 + slot * 0.35, -0.22], hL: [-0.28, 0.55, 0.3], fR: [0.1, 0.05, -0.08], fL: [-0.12, 0.05, 0.42 * (d.stride || 1)], glove: 'L' };
  const rel = { root: [0, 0.34, 0.2], yaw: -0.1, cYaw: 0.35, pitch: 0.45, roll: (1 - slot) * 0.45, hR: [relS, relU * 0.82, 0.42], hL: [-0.3, 0.3, 0.05], fR: [0.12, 0.14, -0.12], fL: [-0.12, 0.05, 0.42 * (d.stride || 1)], glove: 'L', expr: 'shout' };
  const fin = { root: [0, 0.34, 0.28], yaw: 0.2, cYaw: 0.5, pitch: 0.6, hR: [-0.25, 0.22, 0.25], hL: [-0.3, 0.3, -0.05], fR: [0.05, 0.1, 0.1], fL: [-0.12, 0.05, 0.42 * (d.stride || 1)], glove: 'L' };
  if (d.type === 'sub' || d.type === 'mow') { stride.hR = [0.45, 0.25, -0.2]; rel.hR = [0.42, 0.12, 0.3]; rel.pitch = 0.75; rel.root[1] = 0.26; rel.roll = 0.6; fin.hR = [-0.2, 0.35, 0.3]; }
  if (d.type === 'side') { rel.hR = [0.5, 0.45, 0.3]; rel.roll = 0.35; }
  if (d.type === 'tornado') { lift.yaw = -2.6; lift.cYaw = -0.9; lift.hR = [0.05, 1.05, 0.05]; lift.hL = [-0.03, 1.02, 0.08]; }
  if (d.type === 'kick') { lift.fL = [-0.04, 0.6, 0.25]; lift.kL = [-0.1, 1.2, 0.6]; lift.hR = [0.1, 1.05, 0.0]; lift.hL = [-0.05, 1.05, 0.05]; lift.pitch = -0.25; }
  if (d.type === 'bow') { stride.hR = [0.55, 0.62, -0.42]; stride.hL = [-0.45, 0.65, 0.38]; stride.pitch = -0.2; stride.cYaw = -0.8; }
  if (d.type === 'behind') { rel.hR = [-0.18, 0.4, -0.2]; rel.cYaw = 0.9; fin.hR = [-0.35, 0.35, -0.15]; }
  if (d.type === 'axe') { lift.hR = [0.06, 1.15, -0.1]; lift.hL = [0.0, 1.1, -0.05]; lift.pitch = -0.35; rel.pitch = 0.75; rel.hR = [0.15, 0.95, 0.4]; }
  const keys = [[0, set], [0.32, lift], [0.62, stride], [0.78, rel, 'in'], [1, fin, 'out']];
  return keyPose(keys, t);
}
const PITCH_REL_T = 0.78;
// 后羿's 射日神箭 on the mound: he takes up the bow only for the special — raise, nock the ball, full draw, loose at the release point
const BOW_PITCH_AIM = vnorm([0, 0.03, 1]);
function bowPitch(t) {
  const draw = t < 0.3 ? 0.15 * t / 0.3 : t < PITCH_REL_T - 0.04 ? 0.15 + 0.85 * (t - 0.3) / (PITCH_REL_T - 0.34) : 1;
  if (t < PITCH_REL_T) { const P = bowStance(0, Math.min(draw, 1), BOW_PITCH_AIM, -1.5); P.expr = t > 0.5 ? 'shout' : 'normal'; P.bow.ball = true; P.bow.cant = -0.45; return P; } // the ball rides the string as the arrowhead
  const P = bowStance(0, 1, BOW_PITCH_AIM, -1.5), rel = clamp((t - PITCH_REL_T) / 0.08, 0, 1), d = BOW_PITCH_AIM;
  P.hR = [P.hR[0] - d[0] * 0.12 * rel, P.hR[1] + 0.04 * rel, P.hR[2] - d[2] * 0.12 * rel];
  P.bow = { hand: 'L', dir: d, draw: 0, arrow: false, cant: -0.45 }; P.expr = 'shout';
  return P;
}
