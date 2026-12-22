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
// ---------- keeping whatever he holds out of his own body ----------
// A few hundred surface points of the model (head with its hair and hat, trunk, legs, wings, tails), each riding on its joint.
function meshHull(m) {
  if (m.hull) return m.hull;
  const C = 0.05, vox = new Map(), b = m.b, bn = m.byName, kind = m.joints.map(j => /(Arm|Hand)/.test(j.n) ? -1 : /ead/.test(j.n) ? 0 : /^(Left|Right)(UpLeg|Leg|Foot|Toe)/.test(j.n) ? 2 : 1), wide = 0.2 * look_w(m), ax = b[bn.Spine2] || [0, 0.6, 0];
  for (let i = 0; i < m.nV; i++) {
    let j = 0, w = -1; for (let k = 0; k < 4; k++) if (m.wgt[i * 4 + k] > w) { w = m.wgt[i * 4 + k]; j = m.jnt[i * 4 + k]; }
    if (kind[j] < 0) continue;
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], key = j + ',' + Math.floor(x / C) + ',' + Math.floor(y / C) + ',' + Math.floor(z / C), r = Math.hypot(x - ax[0], z - ax[2]), o = vox.get(key);
    if (!o || r > o.r) vox.set(key, { r, j, v: [x - b[j][0], y - b[j][1], z - b[j][2]], k: kind[j] === 1 && r > wide ? 3 : kind[j] }); // 3: wings, tails, shields: only pushed off locally
  }
  const L = [...vox.values()], n = L.length, H = { n, v: new Float32Array(n * 3), w: new Float32Array(n * 3), j: new Uint8Array(n), k: new Uint8Array(n), c: new Uint8Array(n), near: new Uint16Array(n), nn: 0, hand: new Uint16Array(n), nh: 0 };
  L.forEach((h, i) => { H.v.set(h.v, i * 3); H.j[i] = h.j; H.k[i] = h.k; H.c[i] = h.k === 2 ? (/^Left/.test(m.joints[h.j].n) ? 2 : 3) : h.k === 3 ? 1 : h.k; }); // c: which axis it is pushed away from: head, trunk, left leg, right leg
  return (m.hull = H);
}
// nearest point of a polyline to q, written to out
function onCore(S, qx, qy, qz, out) {
  let bd = 1e9; for (let i = 1; i < S.length; i++) { const A = S[i - 1], B = S[i], vx = B[0] - A[0], vy = B[1] - A[1], vz = B[2] - A[2], l2 = vx * vx + vy * vy + vz * vz || 1; let k = ((qx - A[0]) * vx + (qy - A[1]) * vy + (qz - A[2]) * vz) / l2; k = k < 0 ? 0 : k > 1 ? 1 : k; const px = A[0] + vx * k, py = A[1] + vy * k, pz = A[2] + vz * k, dd = (qx - px) ** 2 + (qy - py) ** 2 + (qz - pz) ** 2; if (dd < bd) { bd = dd; out[0] = px; out[1] = py; out[2] = pz; } }
}
const STN = 16, SU = new Float32Array((STN + 1) * 16), OC = [0, 0, 0];
// cross-section of a weapon along its shaft: half extents in 14 slices
function weaponProfile(pm) {
  if (pm.prof) return pm.prof; const N = 14, hx = new Float32Array(N), hz = new Float32Array(N); let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < pm.nV; i++) { const y = pm.pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < pm.nV; i++) { const k = clamp(Math.floor((pm.pos[i * 3 + 1] - y0) / (y1 - y0) * N), 0, N - 1); hx[k] = Math.max(hx[k], Math.abs(pm.pos[i * 3])); hz[k] = Math.max(hz[k], Math.abs(pm.pos[i * 3 + 2])); }
  return (pm.prof = { N, hx, hz, y0, y1 });
}
const BAT_PROF = { N: 14, hx: [0.034, 0.024, 0.024, 0.024, 0.026, 0.03, 0.034, 0.038, 0.044, 0.05, 0.054, 0.057, 0.057, 0.05], hz: null };
// weapon: { lo, hi: extent along the shaft from the grip, wd: width scale, prof, edge, mir, plant }
const vrot = (v, r) => { const a = vlen(r); if (a < 1e-5) return v; const x = vscale(r, 1 / a), c = Math.cos(a), s = Math.sin(a); return vnorm(vadd(vadd(vscale(v, c), vscale(vcross(x, v), s)), vscale(x, vdot(x, v) * (1 - c)))); };
const rotVec = (a, b) => { const x = vcross(a, b), s = vlen(x); return s < 1e-6 ? [0, 0, 0] : vscale(x, Math.atan2(s, vdot(a, b)) / s); }; // the turn that takes a onto b
function heldWeapon(P, look) { const o = heldWeapon0(P, look); o.lo0 = o.lo - o.slide; return o; }
function heldWeapon0(P, look) {
  const t = look.bat && look.bat.t, W = WPN3D[t], pm = W && meshProp('w_' + t), lk = look.batLen || 1; const slide = lo => Math.max(0, -0.062 - lo) * (P.bat.sl || 0); if (!pm) { const s = slide(-0.1 * lk); return { lo: -0.1 * lk + s, hi: 0.86 * lk + s, wd: 1, prof: BAT_PROF, mir: P.mir, slide: s }; }
  const pr = weaponProfile(pm), len = (W.hi - W.lo) * lk, o1 = W.lo * (1 + (lk - 1) * 0.3), s = slide(o1 + pr.y0 * len), o = o1 + s; return { lo: o + pr.y0 * len, hi: o + pr.y1 * len, slide: s, wd: (W.hi - W.lo) * W.w * (1 + (lk - 1) * 0.4), prof: pr, edge: W.edge, mir: P.mir, plant: P.bat.plant || 0, o };
}
// slide and turn the weapon the least amount that clears every point. G: grip, d: unit direction; give: how readily the hands move instead of the wrists turning
function clearWeapon(H, core, Wp, G, d, give, iters) {
  const mg = 0.016, m = Wp.mir ? -1 : 1, pr = Wp.prof, N = pr.N, near = give < 0.002 ? 0.2 : 0.1, W = H.w, len = Math.max(Math.abs(Wp.lo), Wp.hi); // last pass turns the wrists only: leave what touches the hands alone
  let cg = null, cd = null, mask = 0;
  for (let it = 0; it < iters; it++) {
    let lo = Wp.lo, hi = Wp.hi; if (Wp.plant > 0) { const sh = -Wp.plant * (G[1] + d[1] * Wp.o - 0.01) / Math.max(0.3, d[1]); lo += sh; hi += sh; }
    const gx = G[0], gy = G[1], gz = G[2], ux0 = d[0], uy0 = d[1], uz0 = d[2];
    if (!cg || vdist(cg, G) + vdist(cd, d) * len > 0.24) { // only what is anywhere near the weapon
      cg = G; cd = d; mask = 0; let n = 0; const R2 = (0.34 + Wp.wd * 0.12) ** 2, tm = (lo + hi) / 2, th = (hi - lo) / 2; for (let i = 0; i < H.n; i++) { const ex = W[i * 3] - gx, ey = W[i * 3 + 1] - gy, ez = W[i * 3 + 2] - gz, t = ex * ux0 + ey * uy0 + ez * uz0, q = Math.max(0, Math.abs(t - tm) - th), lat = ex * ex + ey * ey + ez * ez - t * t; if (lat + q * q < R2) { H.near[n++] = i; mask |= 1 << H.c[i]; } } H.nn = n;
    }
    if (!H.nn) break;
    let Tx = -uz0 * m - 0.6 * m * Math.abs(uy0), Ty = 0, Tz = ux0 * m; const td = Tx * ux0 + Tz * uz0; Tx -= ux0 * td; Ty -= uy0 * td; Tz -= uz0 * td; let tl = Math.hypot(Tx, Ty, Tz); if (tl < 1e-3) { Tx = -m; Ty = 0; Tz = 0; tl = 1; } Tx /= tl; Ty /= tl; Tz /= tl;
    const Xx = Ty * uz0 - Tz * uy0, Xy = Tz * ux0 - Tx * uz0, Xz = Tx * uy0 - Ty * ux0; // X = T x U, as in weaponMatrix
    // stations along the shaft: which way is out, away from the middle of the head / spine / leg
    for (let k = 0; k <= STN; k++) { const t = lo + (hi - lo) * k / STN, qx = gx + ux0 * t, qy = gy + uy0 * t, qz = gz + uz0 * t; for (let c = 0; c < 4; c++) if (mask >> c & 1) {
      onCore(core[c], qx, qy, qz, OC); let ux = qx - OC[0], uy = qy - OC[1], uz = qz - OC[2]; const ua = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1, ud = ux * ux0 + uy * uy0 + uz * uz0; ux -= ux0 * ud; uy -= uy0 * ud; uz -= uz0 * ud; const ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1e-6, o = (k * 4 + c) * 4; SU[o] = ux / ul; SU[o + 1] = uy / ul; SU[o + 2] = uz / ul; SU[o + 3] = smooth((ul / ua - 0.25) / 0.35); // (sticking straight out of him: there is no sideways way out)
    } }
    let worst = 0.0005, wt = 0, wx = 0, wy = 0, wz = 0; const iv = 1 / (hi - lo);
    for (let a = 0; a < H.nn; a++) {
      const i = H.near[a], ex = W[i * 3] - gx, ey = W[i * 3 + 1] - gy, ez = W[i * 3 + 2] - gz, t = ex * ux0 + ey * uy0 + ez * uz0; if (t < lo - mg || t > hi + mg || (t < near && t > -near)) continue;
      const dx = ex - ux0 * t, dy = ey - uy0 * t, dz = ez - uz0 * t; let ux, uy, uz, side;
      if (H.k[i] === 3) { ux = -dx; uy = -dy; uz = -dz; side = 1; } // wings, tails, shields: pushed off locally
      else { let f = (t - lo) * iv * STN; f = f < 0 ? 0 : f > STN - 0.001 ? STN - 0.001 : f; const k = f | 0, q = f - k, o = (k * 4 + H.c[i]) * 4, p = 1 - q; ux = SU[o] * p + SU[o + 16] * q; uy = SU[o + 1] * p + SU[o + 17] * q; uz = SU[o + 2] * p + SU[o + 18] * q; side = SU[o + 3] * p + SU[o + 19] * q; }
      if (side <= 0) continue; const ul = Math.sqrt(ux * ux + uy * uy + uz * uz); if (ul < 1e-5) continue; ux /= ul; uy /= ul; uz /= ul;
      const sx = uy0 * uz - uz0 * uy, sy = uz0 * ux - ux0 * uz, sz = ux0 * uy - uy0 * ux; let kk = ((t - lo) * iv * N) | 0; kk = kk < 0 ? 0 : kk > N - 1 ? N - 1 : kk; const fist = t < 0.105 && t > -0.105 ? 0.052 : 0; let hx = pr.hx[kk] * Wp.wd, hz = (pr.hz ? pr.hz[kk] : pr.hx[kk]) * Wp.wd; if (Wp.edge) { const q = hx; hx = hz; hz = q; }
      const ns = Math.max(fist, Math.abs(sx * Xx + sy * Xy + sz * Xz) * hx + Math.abs(sx * Tx + sy * Ty + sz * Tz) * hz) + mg, lat = Math.abs(dx * sx + dy * sy + dz * sz); if (lat >= ns) continue;
      const nu = Math.max(fist, Math.abs(ux * Xx + uy * Xy + uz * Xz) * hx + Math.abs(ux * Tx + uy * Ty + uz * Tz) * hz) + mg, f = lat / ns, f2 = f * f; let pen = (dx * ux + dy * uy + dz * uz + nu * Math.sqrt(Math.sqrt(1 - f2 * f2))) * side; if (pen <= worst || (H.k[i] === 3 && Math.sqrt(dx * dx + dy * dy + dz * dz) > ns + 0.03)) continue;
      pen *= Math.min(1, (Math.abs(t) - near) / 0.05) * clamp((hi + mg - t) / 0.03, 0, 1) * clamp((t - lo + mg) / 0.03, 0, 1);
      if (pen > worst) { worst = pen; wt = t; wx = ux; wy = uy; wz = uz; }
    }
    if (worst <= 0.0005) break;
    const q = worst * (it < iters - 3 ? 0.72 : 1) / (give + wt * wt), a = q * give, b = q * wt; G = [G[0] + wx * a, G[1] + wy * a, G[2] + wz * a]; d = vnorm([d[0] + wx * b, d[1] + wy * b, d[2] + wz * b]);
  }
  return [G, d];
}
// the same for a bare fist: out of the hair, the beard and the belly
const HU = new Float32Array(16);
function clearHand(H, core, T, r) {
  const W = H.w, r2 = r * r;
  for (let it = 0; it < 5; it++) {
    for (let c = 0; c < 4; c++) { onCore(core[c], T[0], T[1], T[2], OC); const x = T[0] - OC[0], y = T[1] - OC[1], z = T[2] - OC[2], l = Math.sqrt(x * x + y * y + z * z); HU[c * 4] = x / (l || 1); HU[c * 4 + 1] = y / (l || 1); HU[c * 4 + 2] = z / (l || 1); HU[c * 4 + 3] = l; }
    let worst = 0.001, wo = 0;
    for (let n = 0; n < H.nh; n++) {
      const i = H.hand[n], o = H.c[i] * 4; if (HU[o + 3] < 0.02) continue; const dx = W[i * 3] - T[0], dy = W[i * 3 + 1] - T[1], dz = W[i * 3 + 2] - T[2], a = dx * HU[o] + dy * HU[o + 1] + dz * HU[o + 2], q = dx * dx + dy * dy + dz * dz; if (q > 0.09) continue; const l2 = q - a * a; if (l2 >= r2) continue;
      const pen = a + Math.sqrt(r2 - (l2 < 0 ? 0 : l2)); if (pen > worst) { worst = pen; wo = o; }
    }
    if (worst <= 0.001) break; const q = worst * 0.8; T = [T[0] + HU[wo] * q, T[1] + HU[wo + 1] * q, T[2] + HU[wo + 2] * q];
  }
  return T;
}
function meshPose(m, P, J, look) {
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
  let grip = null, dir = null, slide = 0; const tw = P.bat ? (P.bat.hand === 'both' ? 1 : P.bat.two || 0) : 0, main = P.bat && P.bat.hand !== 'both' ? P.bat.hand : null;
  let H = null, core = null;
  if (P.bat && look) { // surface points of this body, where the pose has put them
    const hb = p[bn.Head], U = J.hB.U, leg = S => ['UpLeg', 'Leg', 'Foot'].map(q => p[bn[S + q]]).filter(q => q); H = meshHull(m); core = [[p[bn.Neck] || hb, vmad(hb, U, 0.2), vmad(hb, U, 0.45)], [p[bn.Hips], p[bn.Spine2], p[bn.Neck] || hb], leg('Left'), leg('Right')];
    const V = H.v, Q = H.w, cx = p[bn.Spine2] || hb; let nh = 0;
    for (let i = 0, o = 0; i < H.n; i++, o += 3) {
      const r = R[H.j[i]], c = p[H.j[i]]; if (!r || !c) { Q[o + 1] = -9; continue; } const x = V[o], y = V[o + 1], z = V[o + 2], X = Q[o] = r[0] * x + r[1] * y + r[2] * z + c[0], Y = Q[o + 1] = r[3] * x + r[4] * y + r[5] * z + c[1], Z = Q[o + 2] = r[6] * x + r[7] * y + r[8] * z + c[2];
      if (H.k[i] !== 3 && (X - cx[0]) ** 2 + (Y - cx[1]) ** 2 + (Z - cx[2]) ** 2 < 0.36) H.hand[nh++] = i; // near enough for a hand to touch
    }
    H.nh = nh;
  }
  const off_ = (T, r) => H ? clearHand(H, core, T, r) : clear(T, r);
  if (tw < 1) for (const k of ['R', 'L']) if (P['h' + k]) arms[k].t = pull(off_(pull(arms[k].t, arms[k]), 0.035), arms[k]);
  if (P.bat) {
    let d = vnorm(P.bat.dir); const top = P.mir ? 'L' : 'R', off = { [top]: 0.055, [top === 'R' ? 'L' : 'R']: -0.045 };
    const reach = (G, d, n = 6) => { for (let i = 0; i < n; i++) { if (i % 2 === 0) G = off_(G, 0.055); for (const k of ['R', 'L']) { const T = vmad(G, d, off[k]); G = vadd(G, vsub(pull(T, arms[k]), T)); } } return G; };
    let G = main ? arms[main].t : vlerp(vadd(P.hR, dv), vadd(P.hL, dv), 0.5);
    if (tw > 0) { const Q = reach(G, d); G = main ? vlerp(arms[main].t, Q, tw) : Q; } // two-handed grip: both fists on the handle, wherever the two arms can reach together
    if (H) {
      const Wp = heldWeapon(P, look), S = look._ws, G0 = G, d0 = d; slide = Wp.slide;
      // the correction is carried from frame to frame: the weapon stays on the side of the head it is already on and never snaps
      if (S && S.P === P) { d = vrot(d0, S.r); G = vadd(G0, S.g); }
      else {
      const dt = S && S.P && S.lo === Wp.lo0 ? (look._t || 0) - S.t : -1, warm = dt > 0 && dt < 0.12;
      if (warm && !P.quick && (S.n = (S.n || 0) + 1) % 2) { d = vrot(d0, S.r); G = vadd(G0, S.g); S.P = P; S.t = look._t || 0; }
      else {
      const solve = (G, d) => { for (let i = 0; i < 4; i++) { [G, d] = clearWeapon(H, core, Wp, G, d, i < 3 ? 0.03 - 0.02 * tw : 0.0006, 14); if (i === 3) break; const G2 = tw > 0 ? reach(G, d, 4) : pull(G, arms[main]); G = main && tw > 0 ? vlerp(pull(G, arms[main]), G2, tw) : G2; } return [G, d]; };
      [G, d] = solve(G0, d0);
      if (warm && vlen(S.r) > 0.12) { // two ways round the head? keep to the one he is already on unless the other is clearly shorter
        const k = Math.exp(-dt / 0.09), [G3, d3] = solve(vadd(G0, vscale(S.g, k)), vrot(d0, vscale(S.r, k)));
        if (Math.acos(clamp(vdot(d3, d0), -1, 1)) < Math.acos(clamp(vdot(d, d0), -1, 1)) + 0.4) { G = G3; d = d3; }
      }
      if (S) {
        let q = rotVec(d0, d), g = vsub(G, G0);
        if (warm) { const a = 1 - Math.exp(-dt / (P.quick ? 0.012 : 0.03)); q = vlerp(S.r, q, a); g = vlerp(S.g, g, a); d = vrot(d0, q); G = vadd(G0, g); }
        S.P = P; S.t = look._t || 0; S.r = q; S.g = g; S.lo = Wp.lo0;
      }
      }
      }
    }
    grip = G; dir = d;
    for (const k of ['R', 'L']) { const T = vmad(G, d, off[k]); if (tw >= 1) arms[k].t = T; else if (k === main) arms[k].t = tw > 0 ? vlerp(G, T, tw) : G; else if (tw > 0) arms[k].t = vlerp(arms[k].t, T, tw); }
  }
  const hand = {};
  for (const k of ['R', 'L']) {
    const A = arms[k], sg = k === 'R' ? 1 : -1, K = ik2(p[A.a], A.t, A.l1, A.l2, bend(J['sh' + k], p[A.a], J['el' + k], J['ha' + k], vadd(vscale(J.cB.S, sg), vadd(vscale(J.cB.U, -2), vscale(J.cB.F, -1)))));
    aim(A.a, A.e, dirTo(p[A.a], K.mid)); p[A.e] = K.mid; aim(A.e, A.h, dirTo(K.mid, K.end)); R[A.h] = R[A.e]; place(A.h); hand[k] = K.end;
  }
  for (let j = 0; j < N; j++) if (!R[j]) { const par = m.joints[j].p; R[j] = R[par]; place(j); }
  if (grip && tw === 0) grip = hand[main];
  return { R, p, hand, grip, dir, slide, drop };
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
