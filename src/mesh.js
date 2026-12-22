// ===== mesh.js : rigged 3D models (Meshy, Mixamo joint names): decoding and posing with the game's own pose data =====
// toon.js draws them.
const MESH = {};
function meshModel(id) {
  if (MESH[id] !== undefined) return MESH[id];
  const D = typeof MESH_DATA !== 'undefined' && MESH_DATA[id];
  if (!D) return (MESH[id] = null);
  const dec = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const m = { id, nV: D.nV, nT: D.nT, pos: D.lo ? dec(D.pos, Uint16Array) : dec(D.pos, Float32Array), nrm: dec(D.nrm, Int8Array), uv: dec(D.uv, Uint16Array), idx: dec(D.idx, Uint16Array), jnt: dec(D.jnt, Uint8Array), wgt: dec(D.wgt, Uint8Array), joints: D.joints, ready: false };
  if (D.lo) m.pos = Float32Array.from(m.pos, (q, i) => D.lo[i % 3] + q / 65535 * (D.hi[i % 3] - D.lo[i % 3]));
  m.byName = {}; D.joints.forEach((j, i) => { m.byName[j.n] = i; });
  m.b = D.joints.map(j => j.b);
  const img = new Image();
  m.loaded = new Promise(r => { m.done = r; }); img.onerror = () => m.done();
  img.onload = () => { m.gt = glTexture(img, 0, 0, { linear: true, mips: true }); m.ready = true; m.done(); };
  img.src = 'data:image/webp;base64,' + D.tex;
  return (MESH[id] = m);
}
// ---- 3x3 rotation helpers (row-major) ----
const M3 = {
  I: () => [1, 0, 0, 0, 1, 0, 0, 0, 1],
  basis: B => [B.S[0], B.U[0], B.F[0], B.S[1], B.U[1], B.F[1], B.S[2], B.U[2], B.F[2]],
  mul: (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; },
  ap: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
  // shortest rotation taking unit a onto unit b
  swing(a, b) {
    const c = vdot(a, b);
    if (c > 0.99999) return M3.I();
    let ax = vcross(a, b), s = vlen(ax);
    if (s < 1e-6) { ax = Math.abs(a[0]) < 0.9 ? vnorm(vcross(a, [1, 0, 0])) : vnorm(vcross(a, [0, 1, 0])); s = 0; } else ax = vscale(ax, 1 / s);
    const t = 1 - c, [x, y, z] = ax;
    return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
  },
};
// relative rotation (from the bind T-pose) and position of every joint for a pose.
// The trunk follows the pose directly; arms and legs are solved with the model's own bone lengths, so feet stay planted
// and both hands really close around whatever is held.
function meshPose(m, P, J) {
  const N = m.joints.length, R = new Array(N), p = new Array(N), b = m.b, bn = m.byName;
  const lb = (y, pt, rl) => M3.basis(L.basis(y, pt, rl));
  const Y = P.yaw || 0, cY = P.cYaw || 0, pt = P.pitch || 0, rl = P.roll || 0;
  const rule = {
    Hips: () => M3.basis(J.pB), Spine: () => lb(Y + cY * 0.33, pt * 0.55, rl * 0.6), Spine1: () => lb(Y + cY * 0.66, pt * 0.8, rl * 0.8), Spine2: () => M3.basis(J.cB),
    Neck: () => M3.basis(J.cB), Head: () => M3.basis(J.hB), LeftShoulder: () => M3.basis(J.cB), RightShoulder: () => M3.basis(J.cB),
  };
  const place = j => { const par = m.joints[j].p; p[j] = par < 0 ? [b[j][0] + J.pelvis[0], b[j][1] + J.pelvis[1] - 0.43, b[j][2] + J.pelvis[2]] : vadd(p[par], M3.ap(R[par], vsub(b[j], b[par]))); };
  const limb = m.limb || (m.limb = m.joints.map(q => /^(Left|Right)(Arm|UpLeg)$/.test(q.n) ? 2 : /^(Left|Right)(ForeArm|Hand|Leg|Foot|ToeBase)$/.test(q.n) ? 1 : 0));
  for (let j = 0; j < N; j++) {
    const n = m.joints[j].n, par = m.joints[j].p; if (par >= 0 && !R[par]) { continue; }
    if (limb[j]) { if (limb[j] === 2) place(j); continue; }
    R[j] = rule[n] ? rule[n]() : par >= 0 ? R[par] : M3.I(); place(j);
  }
  const len = (x, y) => vlen(vsub(b[y], b[x])), dirTo = (x, y) => vnorm(vsub(y, x)), bdir = (x, y) => vnorm(vsub(b[y], b[x]));
  const aim = (j, child, d) => { const Rp = R[m.joints[j].p]; R[j] = M3.mul(M3.swing(vnorm(M3.ap(Rp, bdir(j, child))), d), Rp); };
  const bend = (A, k, mid, end, dflt) => { const c = vsub(mid, vlerp(A, end, 0.5)), l = vlen(c); return vadd(k, l < 0.015 ? dflt : vscale(c, 3 / l)); };
  // ---- legs: ankles go where the pose puts the feet; the hips sink if a planted foot is out of reach
  const legs = [];
  for (const k of ['R', 'L']) {
    const S = k === 'R' ? 'Right' : 'Left', u = bn[S + 'UpLeg'], q = bn[S + 'Leg'], f = bn[S + 'Foot'], t = P['f' + k] || J['ft' + k];
    if (u === undefined || f === undefined) continue;
    legs.push({ k, S, u, q, f, l1: len(u, q), l2: len(q, f), t: [t[0], t[1] - 0.05 + b[f][1], t[2]], down: t[1] < 0.12 });
  }
  let drop = 0;
  for (const g of legs) if (g.down) { const h = Math.hypot(g.t[0] - p[g.u][0], g.t[2] - p[g.u][2]), mx = (g.l1 + g.l2) * 0.985; drop = Math.max(drop, p[g.u][1] - (g.t[1] + Math.sqrt(Math.max(mx * mx - h * h, 0.01)))); }
  drop = clamp(drop, 0, 0.14); if (drop > 0) for (let j = 0; j < N; j++) if (p[j]) p[j] = [p[j][0], p[j][1] - drop, p[j][2]];
  for (const g of legs) {
    const A = p[g.u], K = ik2(A, g.t, g.l1, g.l2, bend(J['hip' + g.k], A, J['kn' + g.k], J['ft' + g.k], vscale(J.pB.F, 3)));
    aim(g.u, g.q, dirTo(A, K.mid)); p[g.q] = K.mid; aim(g.q, g.f, dirTo(K.mid, K.end)); p[g.f] = K.end;
    const toe = bn[g.S + 'ToeBase'];
    if (toe !== undefined) {
      const t = vsub(b[toe], b[g.f]), fd = J['fd' + g.k]; R[g.f] = M3.swing(vnorm([t[0], 0, t[2]]), vnorm([fd[0], 0, fd[2]]));
      // a raised foot points its toe down a little, like a real step
      const up = clamp((g.t[1] - b[g.f][1]) * 2.2, 0, 0.7); if (up > 0.02) { const F = vnorm([fd[0], 0, fd[2]]), ax = vcross([0, 1, 0], F), c = Math.cos(up), s = Math.sin(up), r = (v) => vadd(vadd(vscale(v, c), vscale(vcross(ax, v), s)), vscale(ax, vdot(ax, v) * (1 - c))), X = r([1, 0, 0]), U = r([0, 1, 0]), Z = r([0, 0, 1]); R[g.f] = M3.mul([X[0], U[0], Z[0], X[1], U[1], Z[1], X[2], U[2], Z[2]], R[g.f]); }
      R[toe] = R[g.f]; place(toe);
    } else R[g.f] = M3.I();
  }
  // ---- arms
  const arms = {}, dv = [0, -drop, 0];
  for (const k of ['R', 'L']) { const S = k === 'R' ? 'Right' : 'Left', a = bn[S + 'Arm'], e = bn[S + 'ForeArm'], h = bn[S + 'Hand']; arms[k] = { a, e, h, l1: len(a, e), l2: len(e, h) + (m.fist && m.fist[k] ? m.fist[k].d : 0.05), t: vadd(P['h' + k] || J['ha' + k], dv) }; }
  const headC = vadd(p[bn.Head], vscale(J.hB.U, 0.26)), chest = p[bn.Spine2];
  const clear = (T, r) => { // keep a hand out of the head and the chest
    let d = vsub(T, headC), l = vlen(d); if (l < 0.27 + r) T = vadd(headC, vscale(d, (0.27 + r) / (l || 1)));
    if (T[1] < chest[1] + 0.12 && T[1] > p[bn.Hips][1] - 0.05) { const w = 0.115 * (look_w(m)) + r, x = T[0] - lerp(p[bn.Hips][0], chest[0], 0.7), z = T[2] - lerp(p[bn.Hips][2], chest[2], 0.7), q = Math.hypot(x, z); if (q < w && q > 1e-4) T = [T[0] + x * (w / q - 1), T[1], T[2] + z * (w / q - 1)]; }
    return T;
  };
  const pull = (T, A) => { const v = vsub(T, p[A.a]), l = vlen(v), mx = (A.l1 + A.l2) * 0.985; return l > mx ? vadd(p[A.a], vscale(v, mx / l)) : T; };
  let grip = null; const tw = P.bat ? (P.bat.hand === 'both' ? 1 : P.bat.two || 0) : 0, main = P.bat && P.bat.hand !== 'both' ? P.bat.hand : null;
  if (tw < 1) for (const k of ['R', 'L']) if (P['h' + k]) arms[k].t = pull(clear(pull(arms[k].t, arms[k]), 0.03), arms[k]);
  if (P.bat && tw > 0) { // two-handed grip: both fists on the handle, wherever the two arms can reach together
    const d = vnorm(P.bat.dir), top = P.mir ? 'L' : 'R', off = { [top]: 0.055, [top === 'R' ? 'L' : 'R']: -0.045 };
    let G = main ? arms[main].t : vlerp(vadd(P.hR, dv), vadd(P.hL, dv), 0.5);
    for (let i = 0; i < 6; i++) { G = clear(G, 0.05); for (const k of ['R', 'L']) { const T = vmad(G, d, off[k]); G = vadd(G, vsub(pull(T, arms[k]), T)); } }
    grip = main ? vlerp(arms[main].t, G, tw) : G;
    for (const k of ['R', 'L']) arms[k].t = tw < 1 ? vlerp(arms[k].t, vmad(G, d, off[k]), tw) : vmad(G, d, off[k]);
  }
  const hand = {};
  for (const k of ['R', 'L']) {
    const A = arms[k], sg = k === 'R' ? 1 : -1, K = ik2(p[A.a], A.t, A.l1, A.l2, bend(J['sh' + k], p[A.a], J['el' + k], J['ha' + k], vadd(vscale(J.cB.S, sg), vadd(vscale(J.cB.U, -2), vscale(J.cB.F, -1)))));
    aim(A.a, A.e, dirTo(p[A.a], K.mid)); p[A.e] = K.mid; aim(A.e, A.h, dirTo(K.mid, K.end)); R[A.h] = R[A.e]; place(A.h); hand[k] = K.end;
  }
  for (let j = 0; j < N; j++) if (!R[j]) { const par = m.joints[j].p; R[j] = R[par]; place(j); }
  return { R, p, hand, grip, drop };
}
const look_w = m => m.id === 'heracles' || m.id === 'thor' || m.id === 'kintaro' || m.id === 'bajie' ? 1.45 : 1;
// decode every model up front (behind the loading screen) so portraits and players never flash the stand-in
function meshLoadAll() {
  if (typeof MESH_DATA === 'undefined') return Promise.resolve();
  const all = Object.keys(MESH_DATA).map(k => k.startsWith('prop:') ? meshProp(k.slice(5)) : meshModel(k));
  return Promise.race([Promise.all(all.map(m => m.loaded)), new Promise(r => setTimeout(r, 6000))]);
}
function makeHeroSprite(hero) { const w = hero.look && hero.look.bat && WPN3D[hero.look.bat.t] ? hero.look.bat.t : null; if (w) meshProp('w_' + w); if (hero.look && hero.look.bowProp) meshProp(hero.look.bowProp); return new ToonSprite(heroLook(hero), meshModel(hero.id)); }
// rigid props (e.g. 后羿's bow): same rasteriser, transformed by a hand frame instead of a skin
function meshProp(id) {
  const key = 'prop:' + id;
  if (MESH[key] !== undefined) return MESH[key];
  const D = typeof MESH_DATA !== 'undefined' && MESH_DATA[key];
  if (!D) return (MESH[key] = null);
  const dec = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const m = { id: key, nV: D.nV, nT: D.nT, pos: dec(D.pos, Float32Array), nrm: dec(D.nrm, Int8Array), uv: dec(D.uv, Uint16Array), idx: dec(D.idx, Uint16Array), tips: D.tips, ready: false };
  const img = new Image();
  m.loaded = new Promise(r => { m.done = r; }); img.onerror = () => m.done();
  img.onload = () => { m.gt = glTexture(img, 0, 0, { linear: true, mips: true }); m.ready = true; m.done(); };
  img.src = 'data:image/webp;base64,' + D.tex;
  return (MESH[key] = m);
}
// bow frame in sprite space: grip in the bow hand, long axis up, belly toward the target
function bowFrame(J, bow) {
  const grip = J['ha' + bow.hand], T = vnorm(bow.dir);
  let U = vnorm(vsub([0, 1, 0], vscale(T, T[1]))); let X = vnorm(vcross(U, T)); U = vcross(T, X);
  if (bow.cant) { const c = Math.cos(bow.cant), sn = Math.sin(bow.cant), U2 = vadd(vscale(U, c), vscale(X, sn)); X = vsub(vscale(X, c), vscale(U, sn)); U = U2; } // a canted bow reads from behind
  return { grip, X, U, T, at: q => vadd(grip, vadd(vadd(vscale(X, q[0]), vscale(U, q[1])), vscale(T, q[2]))) };
}
// string (and the nocked arrow) as thin procedural parts
function bowParts(J, bow, look, prop) {
  const F = bowFrame(J, bow), M = look._mat, out = [];
  const tips = prop ? prop.tips : [[0, 0.52, -0.08], [0, -0.53, -0.08]];
  const a = F.at(tips[0]), c = F.at(tips[1]);
  const other = bow.hand === 'L' ? 'R' : 'L';
  const nock = bow.draw > 0.03 ? J['ha' + other] : vlerp(a, c, 0.5);
  out.push({ k: 'c', a, b: nock, r1: 0.007, r2: 0.007, m: M.ball, g: 'bat' }, { k: 'c', a: nock, b: c, r1: 0.007, r2: 0.007, m: M.ball, g: 'bat' });
  if (bow.arrow && bow.draw > 0.03) {
    const tip = vadd(F.grip, vscale(F.T, 0.2));
    out.push({ k: 'c', a: nock, b: tip, r1: 0.011, r2: 0.011, m: M.wpn2, g: 'bat' }, bow.ball ? { k: 's', c: tip, r: 0.05, m: M.fire, g: 'bat' } : { k: 's', c: tip, r: 0.022, m: M.gold, g: 'bat' });
  }
  return { F, parts: out };
}
