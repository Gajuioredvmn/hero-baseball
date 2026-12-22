// ===== mesh.js : rigged 3D models (Tripo / Mixamo rig) skinned to the game's pose skeleton and drawn as pixel art =====
// The model is posed with the same pose data as the procedural heroes (solveSkeleton), then rasterised on the CPU
// at sprite resolution with toon steps, posterised colours and dark outlines, so it sits in the same pixel-art world.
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
  if (D.far) { m.farI = dec(D.far, Uint16Array); m.farV = Uint16Array.from(new Set(m.farI)); }
  // skinned output buffers
  m.sp = new Float32Array(m.nV * 3); m.sn = new Float32Array(m.nV * 3);
  const img = new Image();
  m.loaded = new Promise(r => { m.done = r; }); img.onerror = () => m.done();
  img.onload = () => { const c = mkCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); m.tex = g.getImageData(0, 0, img.width, img.height).data; m.tw = img.width; m.th = img.height; m.ready = true; m.done(); };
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
// relative rotation (from the bind T-pose) and position of every joint for a pose
function meshPose(m, P, J) {
  const N = m.joints.length, R = new Array(N), p = new Array(N), b = m.b, bn = m.byName;
  const lb = (y, pt, rl) => M3.basis(L.basis(y, pt, rl));
  const Y = P.yaw || 0, cY = P.cYaw || 0, pt = P.pitch || 0, rl = P.roll || 0;
  const rule = {
    Hips: () => M3.basis(J.pB), Spine: () => lb(Y + cY * 0.33, pt * 0.55, rl * 0.6), Spine1: () => lb(Y + cY * 0.66, pt * 0.8, rl * 0.8), Spine2: () => M3.basis(J.cB),
    Neck: () => M3.basis(J.cB), Head: () => M3.basis(J.hB), LeftShoulder: () => M3.basis(J.cB), RightShoulder: () => M3.basis(J.cB),
  };
  const dirTo = (a, c) => vnorm(vsub(c, a));
  const bdir = (j, c) => vnorm(vsub(b[c], b[j]));
  const aim = (j, child, target, par) => { const Rp = R[par]; return M3.mul(M3.swing(vnorm(M3.ap(Rp, bdir(j, child))), target), Rp); };
  for (let j = 0; j < N; j++) {
    const n = m.joints[j].n, par = m.joints[j].p;
    let r = rule[n] ? rule[n]() : null;
    const side = n.startsWith('Right') ? 'R' : n.startsWith('Left') ? 'L' : null;
    if (!r && side) {
      const base = n.slice(side === 'R' ? 5 : 4), S = side === 'R' ? 'Right' : 'Left';
      if (base === 'Arm') r = aim(j, bn[S + 'ForeArm'], dirTo(J['sh' + side], J['el' + side]), par);
      else if (base === 'ForeArm') r = aim(j, bn[S + 'Hand'], dirTo(J['el' + side], J['ha' + side]), par);
      else if (base === 'UpLeg') r = aim(j, bn[S + 'Leg'], dirTo(J['hip' + side], J['kn' + side]), par);
      else if (base === 'Leg') r = aim(j, bn[S + 'Foot'], dirTo(J['kn' + side], J['ft' + side]), par);
      else if (base === 'Foot' && bn[S + 'ToeBase'] !== undefined) { const t = vsub(b[bn[S + 'ToeBase']], b[j]); const fd = J['fd' + side]; r = M3.swing(vnorm([t[0], 0, t[2]]), vnorm([fd[0], 0, fd[2]])); }
    }
    R[j] = r || (par >= 0 ? R[par] : M3.I());
  }
  // forward kinematics from the hips, keeping the model's own bone lengths
  const hip = bn.Hips;
  for (let j = 0; j < N; j++) {
    const par = m.joints[j].p;
    if (par < 0) p[j] = [b[j][0] + J.pelvis[0], b[j][1] + J.pelvis[1] - 0.43, b[j][2] + J.pelvis[2]];
    else p[j] = vadd(p[par], M3.ap(R[par], vsub(b[j], b[par])));
  }
  // feet stay on the ground where the pose has them on the ground
  const fl = bn.LeftFoot, fr = bn.RightFoot;
  if (fl !== undefined && fr !== undefined) {
    const want = Math.min(J.ftL[1], J.ftR[1]) - 0.05 + b[fl][1], have = Math.min(p[fl][1], p[fr][1]), dy = want - have;
    for (let j = 0; j < N; j++) p[j][1] += dy;
  }
  return { R, p, hip };
}
const SKM = new Float64Array(64 * 12);
function meshSkin(m, pose, far) {
  const { R, p } = pose, b = m.b, P = m.pos, Nn = m.nrm, JN = m.jnt, WG = m.wgt, sp = m.sp, sn = m.sn, M = SKM;
  for (let j = 0; j < R.length; j++) { // one 3x4 matrix per joint
    const r = R[j], q = b[j], o = j * 12;
    for (let k = 0; k < 3; k++) { const a = r[k * 3], c = r[k * 3 + 1], d = r[k * 3 + 2]; M[o + k * 4] = a; M[o + k * 4 + 1] = c; M[o + k * 4 + 2] = d; M[o + k * 4 + 3] = p[j][k] - (a * q[0] + c * q[1] + d * q[2]); }
  }
  const L = far && m.farV, n = L ? L.length : m.nV;
  for (let ii = 0; ii < n; ii++) {
    const i = L ? L[ii] : ii, i3 = i * 3, vx = P[i3], vy = P[i3 + 1], vz = P[i3 + 2], nx = Nn[i3], ny = Nn[i3 + 1], nz = Nn[i3 + 2];
    let ox = 0, oy = 0, oz = 0, qx = 0, qy = 0, qz = 0;
    for (let k = i * 4, e = k + 4; k < e; k++) {
      const wb = WG[k]; if (wb === 0) break; // weights are sorted, biggest first
      const w = wb / 255, o = JN[k] * 12, a0 = M[o], a1 = M[o + 1], a2 = M[o + 2], b0 = M[o + 4], b1 = M[o + 5], b2 = M[o + 6], c0 = M[o + 8], c1 = M[o + 9], c2 = M[o + 10];
      ox += w * (a0 * vx + a1 * vy + a2 * vz + M[o + 3]); oy += w * (b0 * vx + b1 * vy + b2 * vz + M[o + 7]); oz += w * (c0 * vx + c1 * vy + c2 * vz + M[o + 11]);
      qx += w * (a0 * nx + a1 * ny + a2 * nz); qy += w * (b0 * nx + b1 * ny + b2 * nz); qz += w * (c0 * nx + c1 * ny + c2 * nz);
    }
    sp[i3] = ox; sp[i3 + 1] = oy; sp[i3 + 2] = oz;
    const l = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1; sn[i3] = qx / l; sn[i3 + 1] = qy / l; sn[i3 + 2] = qz / l;
  }
}
// rasterise the skinned mesh into RAS.out over whatever parts (bat, glove, ball) are already there
const MESHMASK = { a: null };
function meshRaster(m, V, ppm, ox, oy, far) {
  const W = RAS.w, H = RAS.h, Z = RAS.z, out = RAS.out, sp = m.sp, sn = m.sn, uv = m.uv, FL = far && m.farV, idx = FL ? m.farI : m.idx, tex = m.tex, tw = m.tw, th = m.th;
  if (!MESHMASK.a || MESHMASK.a.length < W * H) MESHMASK.a = new Uint8Array(RAS.cap);
  const MK = MESHMASK.a;
  if (!MESHMASK.sx || MESHMASK.sx.length < m.nV) for (const k of ['sx', 'sy', 'sz']) MESHMASK[k] = new Float32Array(Math.max(8192, m.nV));
  const nV = FL ? FL.length : m.nV, sx = MESHMASK.sx, sy = MESHMASK.sy, sz = MESHMASK.sz;
  for (let ii = 0; ii < nV; ii++) {
    const i = FL ? FL[ii] : ii;
    const x = sp[i * 3], y = sp[i * 3 + 1], z = sp[i * 3 + 2];
    sx[i] = ox + (x * V.r[0] + y * V.r[1] + z * V.r[2]) * ppm; sy[i] = oy - (x * V.u[0] + y * V.u[1] + z * V.u[2]) * ppm; sz[i] = x * V.v[0] + y * V.v[1] + z * V.v[2];
  }
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let t = 0, nT = idx.length / 3; t < nT; t++) {
    const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
    const ax = sx[a], ay = sy[a], bxv = sx[b], byv = sy[b], cx = sx[c], cy = sy[c];
    const den = (byv - cy) * (ax - cx) + (cx - bxv) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bxv, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bxv, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, byv, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, byv, cy)));
    if (x0 > x1 || y0 > y1) continue;
    const inv = 1 / den;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((byv - cy) * (px - cx) + (cx - bxv) * (py - cy)) * inv, w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) * inv, w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[c], i = y * W + x;
      if (z <= Z[i]) continue;
      Z[i] = z;
      // texture colour (nearest) and toon step from the interpolated normal
      const u = (w0 * uv[a * 2] + w1 * uv[b * 2] + w2 * uv[c * 2]) / 65535, v = (w0 * uv[a * 2 + 1] + w1 * uv[b * 2 + 1] + w2 * uv[c * 2 + 1]) / 65535;
      const ti = ((Math.min(th - 1, (v * th) | 0) * tw) + Math.min(tw - 1, (u * tw) | 0)) * 4;
      const nx = w0 * sn[a * 3] + w1 * sn[b * 3] + w2 * sn[c * 3], ny = w0 * sn[a * 3 + 1] + w1 * sn[b * 3 + 1] + w2 * sn[c * 3 + 1], nz = w0 * sn[a * 3 + 2] + w1 * sn[b * 3 + 2] + w2 * sn[c * 3 + 2];
      const d = (nx * LDIR[0] + ny * LDIR[1] + nz * LDIR[2]) / (Math.hypot(nx, ny, nz) || 1);
      const f = d < -0.05 ? 0.66 : d < 0.4 ? 0.82 : d < 0.85 ? 0.96 : 1.08;
      const q = v8 => Math.min(255, Math.round(v8 * f / 12) * 12);
      out[i * 4] = q(tex[ti]); out[i * 4 + 1] = q(tex[ti + 1]); out[i * 4 + 2] = q(tex[ti + 2]); out[i * 4 + 3] = 255;
      MK[i] = 1;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  }
  if (bx1 < bx0) return;
  // outlines: inner edges where the surface jumps in depth, a dark rim around the silhouette
  const X0 = Math.max(0, bx0 - 1), X1 = Math.min(W - 1, bx1 + 1), Y0 = Math.max(0, by0 - 1), Y1 = Math.min(H - 1, by1 + 1);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const i = y * W + x;
    if (MK[i]) {
      const zi = Z[i];
      if ((x > 0 && MK[i - 1] && Z[i - 1] - zi > 0.07) || (x < W - 1 && MK[i + 1] && Z[i + 1] - zi > 0.07) || (y > 0 && MK[i - W] && Z[i - W] - zi > 0.07) || (y < H - 1 && MK[i + W] && Z[i + W] - zi > 0.07)) { out[i * 4] *= 0.55; out[i * 4 + 1] *= 0.5; out[i * 4 + 2] *= 0.6; }
    } else if (out[i * 4 + 3] === 0 && ((x > 0 && MK[i - 1]) || (x < W - 1 && MK[i + 1]) || (y > 0 && MK[i - W]) || (y < H - 1 && MK[i + W]))) {
      out[i * 4] = 26; out[i * 4 + 1] = 16; out[i * 4 + 2] = 32; out[i * 4 + 3] = 255;
    }
  }
  for (let y = Y0; y <= Y1; y++) MK.fill(0, y * W + X0, y * W + X1 + 1);
  const pv = RAS.prev && RAS.prev.x1 >= RAS.prev.x0 ? RAS.prev : { x0: X0, x1: X1, y0: Y0, y1: Y1 };
  RAS.prev = { x0: Math.min(pv.x0, X0), x1: Math.max(pv.x1, X1), y0: Math.min(pv.y0, Y0), y1: Math.max(pv.y1, Y1) };
}
// draw a mesh hero into the current RAS buffers: props from the procedural kit (bat, glove, ball) + the model
function meshDraw(m, pose, look, V, ppm, ox, oy, full) {
  const J0 = solveSkeleton(pose, look), mp = meshPose(m, pose, J0), J = Object.assign({}, J0);
  // whatever is held or worn follows the model's own hands and feet (its arms are not exactly as long as the kit's)
  for (const k of ['R', 'L']) {
    const S = k === 'R' ? 'Right' : 'Left', h = m.byName[S + 'Hand'], e = m.byName[S + 'ForeArm'], f = m.byName[S + 'Foot'];
    if (h !== undefined) J['ha' + k] = vadd(mp.p[h], vscale(vnorm(vsub(mp.p[h], mp.p[e])), 0.05));
    if (f !== undefined) J['ft' + k] = [mp.p[f][0], Math.max(0, mp.p[f][1] - 0.1), mp.p[f][2]];
  }
  let P2 = pose;
  if (pose.ball) { const k = vlen(vsub(pose.ball, J0.haR)) < vlen(vsub(pose.ball, J0.haL)) ? 'R' : 'L', d = vsub(J['ha' + k], J0['ha' + k]); if (vlen(vsub(pose.ball, J0['ha' + k])) < 0.3) P2 = Object.assign({}, pose, { ball: vadd(pose.ball, d) }); }
  let parts = buildParts(J, P2, look).filter(p => p.g === 'bat' || p.g === 'ball' || p.g === 'xarm' || p.m === look._mat.glove || (p.m === look._mat.fire && p.g[0] === 'l'));
  if (look._body && look._body.arm > 1.25) for (const q of parts) if (q.m === look._mat.glove) q.r = q.r.map(v => v * 1.5); // big hands, big mitt
  let low = 0; for (const q of parts) if (q.g === 'bat') for (const c of [q.a, q.b, q.c]) if (c && c[1] < low) low = c[1];
  if (low < 0) for (const q of parts) if (q.g === 'bat') for (const k of ['a', 'b', 'c']) if (q[k]) q[k] = [q[k][0], q[k][1] - low, q[k][2]]; // a weapon planted on the ground slides up through the hand, never into the dirt
  let bowF = null; const prop = pose.bow && look.bowProp ? meshProp(look.bowProp) : null;
  if (pose.bow) { const B = bowParts(J, pose.bow, look, prop); parts = parts.concat(B.parts); bowF = B.F; }
  rasterParts(parts, V, ppm, ox, oy);
  composite(parts, look);
  if (prop && prop.ready) { propPlace(prop, bowF); meshRaster(prop, V, ppm, ox, oy); }
  const far = !full && ppm <= 32; // a hero this small on screen uses the light version of the model
  meshSkin(m, mp, far);
  meshRaster(m, V, ppm, ox, oy, far);
  return J;
}
const MESHBUDGET = { f: -1, t: 0 };
class MeshSprite extends PixelSprite {
  constructor(look, model) { super(look); this.model = model; this.skips = 0; }
  render(ppm, force) {
    const m = this.model;
    if (!m.ready) return super.render(ppm, force); // texture still decoding: procedural stand-in for a moment
    const V = this.viewBasis();
    const key = 'M|' + (this.poseKey || '') + '|' + ppm + '|' + Math.round(Math.atan2(V.v[0], V.v[2]) * 12) + '|' + Math.round(V.v[1] * 12);
    if (!force && key === this.lastKey && this.tex) return false;
    // spread the work: when many far players change pose in the same frame, the rest wait for the next one
    const now = performance.now(); if (MESHBUDGET.f !== MAIN.frameN) { MESHBUDGET.f = MAIN.frameN; MESHBUDGET.t = 0; }
    if (!force && this.tex && ppm <= 32 && MESHBUDGET.t > 5 && this.skips < 4) { this.skips++; return false; }
    this.skips = 0;
    this.lastKey = key;
    const W = Math.ceil(SPR_EXT.side * 2 * ppm), H = Math.ceil((SPR_EXT.top + SPR_EXT.bot) * ppm);
    rasEnsure(W, H);
    const ox = W / 2, oy = H - SPR_EXT.bot * ppm;
    this.J = meshDraw(m, this.pose, this.look, V, ppm, ox, oy);
    const gl = R.gl;
    if (!this.tex) this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(RAS.out.buffer, 0, W * H * 4));
    if (!this.texInit) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.texInit = true;
    }
    this.cw = W; this.ch = H; this.ppm = ppm; this.ox = ox; this.oy = oy;
    MESHBUDGET.t += performance.now() - now;
    return true;
  }
}
// decode every model up front (behind the loading screen) so portraits and players never flash the stand-in
function meshLoadAll() {
  if (typeof MESH_DATA === 'undefined') return Promise.resolve();
  const all = Object.keys(MESH_DATA).map(k => k.startsWith('prop:') ? meshProp(k.slice(5)) : meshModel(k));
  return Promise.race([Promise.all(all.map(m => m.loaded)), new Promise(r => setTimeout(r, 6000))]);
}
function makeHeroSprite(hero) { const m = meshModel(hero.id); if (hero.look && hero.look.bowProp) meshProp(hero.look.bowProp); return m ? new MeshSprite(heroLook(hero), m) : new PixelSprite(heroLook(hero)); }
// rigid props (e.g. 后羿's bow): same rasteriser, transformed by a hand frame instead of a skin
function meshProp(id) {
  const key = 'prop:' + id;
  if (MESH[key] !== undefined) return MESH[key];
  const D = typeof MESH_DATA !== 'undefined' && MESH_DATA[key];
  if (!D) return (MESH[key] = null);
  const dec = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const m = { id: key, nV: D.nV, nT: D.nT, pos: dec(D.pos, Float32Array), nrm: dec(D.nrm, Int8Array), uv: dec(D.uv, Uint16Array), idx: dec(D.idx, Uint16Array), tips: D.tips, ready: false };
  m.sp = new Float32Array(m.nV * 3); m.sn = new Float32Array(m.nV * 3);
  const img = new Image();
  m.loaded = new Promise(r => { m.done = r; }); img.onerror = () => m.done();
  img.onload = () => { const c = mkCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); m.tex = g.getImageData(0, 0, img.width, img.height).data; m.tw = img.width; m.th = img.height; m.ready = true; m.done(); };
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
function propPlace(m, F) {
  for (let i = 0; i < m.nV; i++) {
    const p = F.at([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);
    m.sp[i * 3] = p[0]; m.sp[i * 3 + 1] = p[1]; m.sp[i * 3 + 2] = p[2];
    const nx = m.nrm[i * 3] / 127, ny = m.nrm[i * 3 + 1] / 127, nz = m.nrm[i * 3 + 2] / 127;
    m.sn[i * 3] = F.X[0] * nx + F.U[0] * ny + F.T[0] * nz; m.sn[i * 3 + 1] = F.X[1] * nx + F.U[1] * ny + F.T[1] * nz; m.sn[i * 3 + 2] = F.X[2] * nx + F.U[2] * ny + F.T[2] * nz;
  }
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
