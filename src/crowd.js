// ===== crowd.js : baked cartoon props, and the fans in the stands (drawn once as toon figures, then thousands of cards) =====
// ---------- props built from code, baked into their own GPU buffer ----------
function toonBake(fn, fine) {
  const gl = R.gl, d0 = TOON.dyn; if (!d0) return null; const d = fine ? { max: 150000, n: 0, f: new Float32Array(900000), c: new Uint8Array(600000) } : d0;
  d.n = 0; TOON.dyn = d; TPQ.fine = !!fine; try { fn(); } finally { TOON.dyn = d0; TPQ.fine = false; }
  const m = { n: d.n, vao: gl.createVertexArray() };
  gl.bindVertexArray(m.vao);
  glBuffer(d.f.slice(0, d.n * 6));
  for (const [l, o] of [[0, 0], [1, 12], [2, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); }
  glBuffer(d.c.slice(0, d.n * 4)); gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.UNSIGNED_BYTE, true, 4, 0);
  gl.bindVertexArray(null); d.n = 0;
  return m;
}
const EUL = (x, y, z) => { // rotation rows: yaw about y, then pitch about x, then roll about z
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  return [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
};
// call between toonBegin() and the end of the toon pass. o: { pos, yaw, scale, rot: [x, y, z], sq: [xz, y], flash, tint, ink }
function toonMesh(m, o, H) {
  if (!m) return;
  const gl = R.gl, u = PROG.toon.u, s = o.scale || 1, p = o.pos;
  const D = (p[0] - R.camPos[0]) * R.camFwd[0] + (p[1] - R.camPos[1]) * R.camFwd[1] + (p[2] - R.camPos[2]) * R.camFwd[2]; if (D < 0.2) return;
  const ink = o.ink !== undefined ? o.ink : clamp(H / (2 * D * Math.tan(R.fovy / 2)) * Math.min(1.4, s) * 0.0135, 0.9, H * 0.0042), t = o.tint || [1, 1, 1], f = o.flash || 0, e = R.envTone || [1, 1, 1];
  const r = o.mat || (o.rot ? EUL(o.rot[0], o.rot[1], o.rot[2]) : [1, 0, 0, 0, 1, 0, 0, 0, 1]), pv = o.pivot || [0, 0, 0];
  const T = [0, 1, 2].map(k => pv[k] - (r[k * 3] * pv[0] + r[k * 3 + 1] * pv[1] + r[k * 3 + 2] * pv[2]));
  TJ1.set([r[0], r[1], r[2], T[0], r[3], r[4], r[5], T[1], r[6], r[7], r[8], T[2]]);
  gl.uniform3f(u.uOrg, p[0], p[1], p[2]); gl.uniform3f(u.uRot, Math.cos(o.yaw || 0), Math.sin(o.yaw || 0), s); gl.uniform2f(u.uSq, o.sq ? o.sq[0] : 1, o.sq ? o.sq[1] : 1);
  gl.uniform3fv(u.uEnv, e); gl.uniform3f(u.uTint, t[0], t[1], t[2]); gl.uniform3f(u.uFlash, f, f, f); gl.uniform1f(u.uGray, 0); gl.uniform2f(u.uFist, 0, 0);
  gl.uniform4fv(u.uJ, TJ1); gl.bindTexture(gl.TEXTURE_2D, TOON.white); gl.bindVertexArray(m.vao); if (o.dis) gl.uniform1f(u.uDis, o.dis);
  if (ink > 0) { gl.uniform1f(u.uInk, 1); gl.uniform1f(u.uOL, ink); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, m.n); gl.disable(gl.CULL_FACE); }
  gl.uniform1f(u.uInk, 0); gl.uniform1f(u.uOL, 0); gl.drawArrays(gl.TRIANGLES, 0, m.n); if (o.dis) gl.uniform1f(u.uDis, 0);
  gl.bindVertexArray(null);
}
// shape shorthands for props
const SB = (c, r, col) => tpEllipsoid(c, AXES, typeof r === 'number' ? [r, r, r] : r, col);
const SC = (a, b, r1, r2, col) => tpCapsule(a, b, r1, r2 === undefined ? r1 : r2, col);

// ---------- the fans ----------
const FANS = (() => {
  const SK = [255, 210, 184], SK2 = [236, 178, 132], WH = [255, 252, 244], BK = [44, 34, 44], RD = [232, 52, 44], YL = [255, 206, 60], BL = [44, 104, 232], SKY = [120, 196, 255], BR = [122, 74, 44], GD = [255, 190, 56], GR = [206, 206, 218], PK = [255, 142, 170], GN = [70, 176, 92], NV = [36, 52, 110];
  const hairCap = (h, col, r = 0.285) => { SB([h[0], h[1] + 0.05, h[2] - 0.035], [r, r * 0.92, r * 0.94], col); };
  const band = (h, col, dot) => { tpLathe([h[0], h[1] + 0.07, h[2]], [0, 1, 0], [[0, 0.27, col], [0.075, 0.265, col], [0.08, 0.2, col]], 14); if (dot) SB([h[0], h[1] + 0.11, h[2] + 0.265], [0.034, 0.034, 0.014], dot); };
  const cap = (h, col, bill) => { SB([h[0], h[1] + 0.09, h[2] - 0.01], [0.285, 0.2, 0.28], col); SB([h[0], h[1] + 0.1, h[2] + 0.25], [0.17, 0.022, 0.13], bill || col); };
  // [team, shirt, pants, skin, extra(h = head centre, pose)]
  const C = [
    ['E', RD, WH, SK, (h) => { hairCap(h, BK); SB([h[0], h[1] - 0.02, h[2] + 0.02], [0.262, 0.2, 0.25], SK); band(h, WH, RD); }],
    ['E', YL, RD, SK, (h) => { hairCap(h, BK); SB([h[0], h[1] - 0.03, h[2] + 0.02], [0.262, 0.2, 0.25], SK); for (const s of [-1, 1]) { SB([h[0] + s * 0.24, h[1] + 0.24, h[2] - 0.02], 0.115, BK); SB([h[0] + s * 0.2, h[1] + 0.17, h[2] + 0.03], [0.07, 0.04, 0.07], RD); } }],
    ['E', WH, BR, SK2, (h) => { SB([h[0], h[1] - 0.2, h[2] + 0.17], [0.15, 0.19, 0.1], WH); for (const s of [-1, 1]) SB([h[0] + s * 0.11, h[1] + 0.1, h[2] + 0.235], [0.075, 0.03, 0.03], WH); band(h, RD, YL); }],
    ['E', RD, YL, SK2, (h) => { hairCap(h, [168, 92, 40]); SB([h[0], h[1] - 0.04, h[2] + 0.04], [0.245, 0.18, 0.24], SK2); for (const s of [-1, 1]) SB([h[0] + s * 0.29, h[1], h[2]], [0.09, 0.11, 0.05], SK2); tpLathe([h[0], h[1] + 0.1, h[2]], [0, 1, 0], [[0, 0.29, GD], [0.05, 0.285, GD], [0.055, 0.2, GD]], 14); }],
    ['E', [250, 232, 206], BL, SK, (h) => { tpLathe([h[0], h[1] + 0.12, h[2]], [0, 1, 0], [[-0.02, 0.44, [214, 164, 84]], [0.02, 0.44, [240, 196, 108]], [0.1, 0.27, [240, 196, 108]], [0.27, 0.03, [226, 178, 92]], [0.28, 1e-3, [226, 178, 92]]], 16); tpLathe([h[0], h[1] - 0.29, h[2]], [0, 1, 0], [[-0.03, 0.17, RD], [0.05, 0.16, RD]], 12); }],
    ['E', WH, BK, WH, (h) => { for (const s of [-1, 1]) { SB([h[0] + s * 0.2, h[1] + 0.22, h[2]], 0.095, BK); SB([h[0] + s * 0.105, h[1] + 0.0, h[2] + 0.222], [0.075, 0.085, 0.03], BK); SB([h[0] + s * 0.105, h[1] + 0.015, h[2] + 0.25], [0.03, 0.038, 0.012], WH); } SB([h[0], h[1] - 0.06, h[2] + 0.26], [0.035, 0.026, 0.02], BK); }, 'panda'],
    ['E', [255, 120, 90], [120, 60, 150], SK, (h) => { const c = [150, 74, 190]; hairCap(h, c); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; SB([h[0] + Math.cos(a) * 0.23, h[1] + 0.16 + 0.03 * (i % 2), h[2] - 0.05 + Math.sin(a) * 0.2], 0.115, c); } SB([h[0], h[1] + 0.27, h[2] - 0.05], 0.14, c); SB([h[0], h[1] - 0.05, h[2] + 0.03], [0.25, 0.18, 0.24], SK); }],
    ['E', RD, BL, SK, (h) => { hairCap(h, BR, 0.275); SB([h[0], h[1] - 0.03, h[2] + 0.02], [0.262, 0.2, 0.25], SK); cap(h, RD, [190, 34, 34]); SB([h[0], h[1] + 0.17, h[2] + 0.25], [0.06, 0.06, 0.02], YL); }],
    ['W', BL, BR, SK, (h) => { SB([h[0], h[1] - 0.17, h[2] + 0.1], [0.24, 0.24, 0.17], [255, 190, 80]); SB([h[0], h[1] + 0.09, h[2]], [0.29, 0.21, 0.285], GR); tpLathe([h[0], h[1] + 0.06, h[2]], [0, 1, 0], [[0, 0.3, GD], [0.06, 0.3, GD]], 14); for (const s of [-1, 1]) SC([h[0] + s * 0.26, h[1] + 0.16, h[2]], [h[0] + s * 0.4, h[1] + 0.4, h[2]], 0.06, 0.012, WH); }],
    ['W', WH, SKY, SK, (h) => { hairCap(h, [255, 208, 92]); SB([h[0], h[1] - 0.03, h[2] + 0.02], [0.262, 0.2, 0.25], SK); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) SB([h[0] + s * (0.27 + i * 0.01), h[1] - 0.12 - i * 0.11, h[2] - 0.02], 0.068 - i * 0.008, [255, 208, 92]); for (let i = 0; i < 9; i++) { const a = -0.3 + i / 8 * (Math.PI + 0.6); SB([h[0] + Math.cos(a) * 0.28, h[1] + 0.13 + 0.03 * Math.sin(a), h[2] + Math.sin(a) * 0.24], [0.05, 0.032, 0.032], GN); } }],
    ['W', WH, WH, SK2, (h) => { SC([-0.17, 0.72, 0.1], [0.14, 0.36, 0.2], 0.06, 0.06, BL); hairCap(h, [150, 96, 50]); SB([h[0], h[1] - 0.03, h[2] + 0.03], [0.255, 0.19, 0.245], SK2); for (let i = 0; i < 7; i++) { const a = -0.2 + i / 6 * (Math.PI + 0.4); SB([h[0] + Math.cos(a) * 0.27, h[1] + 0.12, h[2] + Math.sin(a) * 0.25], [0.05, 0.03, 0.03], GD); } }],
    ['W', SKY, BR, [176, 116, 66], (h) => { for (const s of [-1, 1]) SB([h[0] + s * 0.21, h[1] + 0.21, h[2]], 0.095, [176, 116, 66]); SB([h[0], h[1] - 0.07, h[2] + 0.2], [0.13, 0.1, 0.1], [246, 214, 164]); SB([h[0], h[1] - 0.02, h[2] + 0.3], [0.045, 0.032, 0.03], BK); tpLathe([h[0], h[1] - 0.29, h[2]], [0, 1, 0], [[-0.04, 0.18, BL], [0.05, 0.17, BL]], 12); }, 'bear'],
    ['W', GR, GR, SK, (h) => { SB(h, [0.3, 0.29, 0.29], GR); SB([h[0], h[1], h[2] + 0.26], [0.2, 0.035, 0.05], BK); tpLathe([h[0], h[1] + 0.26, h[2]], [0, 1, 0], [[0, 0.05, BL], [0.1, 0.11, BL], [0.24, 0.05, SKY], [0.26, 1e-3, SKY]], 10); SC([-0.06, 0.62, 0.17], [0.06, 0.46, 0.18], 0.03, 0.03, BL); }, 'knight'],
    ['W', BL, WH, SK, (h) => { hairCap(h, BK, 0.275); SB([h[0], h[1] - 0.03, h[2] + 0.02], [0.262, 0.2, 0.25], SK); cap(h, BL, NV); SB([h[0], h[1] + 0.17, h[2] + 0.25], [0.06, 0.06, 0.02], WH); }],
    ['W', NV, WH, SKY, (h) => { hairCap(h, NV, 0.27); SB([h[0], h[1] - 0.02, h[2] + 0.03], [0.26, 0.2, 0.245], SKY); SB([h[0], h[1] - 0.1, h[2] + 0.045], [0.245, 0.13, 0.235], WH); for (let i = 0; i < 5; i++) SC([h[0], h[1] + 0.2, h[2] + 0.12 - i * 0.08], [h[0], h[1] + 0.4, h[2] + 0.14 - i * 0.1], 0.05, 0.02, WH); }],
    ['W', PK, NV, SK, (h) => { hairCap(h, [240, 110, 60]); SB([h[0], h[1] - 0.05, h[2] + 0.03], [0.255, 0.18, 0.24], SK); for (const s of [-1, 1]) { SB([h[0] + s * 0.27, h[1] - 0.1, h[2] - 0.08], [0.09, 0.22, 0.12], [240, 110, 60]); SB([h[0] + s * 0.115, h[1] + 0.02, h[2] + 0.27], [0.085, 0.07, 0.02], RD); } }, 'glasses'],
  ];
  let L = C; // the people of the park that is loaded: eight for the east, eight for the west
  const use = l => { L = l || C; };
  // pose: 0 watching, 1 clapping, 2 arms up, 3 jumping with a megaphone, 4 gutted
  function draw(i, pose) {
    const [team, shirt, pants, skin, extra, kind] = L[i]; if (typeof kind === 'function') return kind(pose, L[i], i); const up = pose === 3 ? 0.14 : 0, h = [0, 0.99 + up - (pose === 4 ? 0.05 : 0), pose === 4 ? 0.06 : 0.02], v = (x, y, z) => [x, y + up, z];
    for (const s of [-1, 1]) { const kick = pose === 3 ? 0.1 : 0; SC(v(s * 0.09, 0.34, 0), v(s * (0.1 + kick), 0.08, pose === 3 ? -0.08 : 0), 0.085, 0.07, pants); SB(v(s * (0.1 + kick), 0.045, pose === 3 ? -0.06 : 0.04), [0.08, 0.05, 0.12], team === 'E' ? BK : BR); }
    tpLathe(v(0, 0.26, 0), [0, 1, 0], [[0, 0.02, shirt], [0.01, 0.19, shirt], [0.12, 0.2, shirt], [0.34, 0.165, shirt], [0.46, 0.1, shirt], [0.5, 0.01, shirt]], 14);
    SB(h, [0.272, 0.255, 0.255], skin);
    if (extra) extra(h, pose);
    // face
    const happy = pose === 1 || pose === 2 || pose === 3, fz = h[2] + 0.245;
    if (kind !== 'panda' && kind !== 'knight' && kind !== 'glasses') for (const s of [-1, 1]) {
      const x = h[0] + s * 0.1, y = h[1] + 0.01;
      if (pose === 4) { SC([x - 0.04, y + s * 0.02, fz + 0.012], [x + 0.04, y - s * 0.02, fz + 0.012], 0.013, 0.013, BK); SB([x, y - 0.09, fz + 0.005], [0.028, 0.05, 0.02], SKY); }
      else if (happy && pose !== 1) { SC([x - 0.042, y - 0.012, fz + 0.008], [x, y + 0.028, fz + 0.018], 0.014, 0.014, BK); SC([x, y + 0.028, fz + 0.018], [x + 0.042, y - 0.012, fz + 0.008], 0.014, 0.014, BK); }
      else SB([x, y, fz + 0.005], [0.03, 0.05, 0.02], BK);
    }
    if (kind !== 'knight') { const my = h[1] - 0.11; if (pose === 0) SB([h[0], my, fz + 0.004], [0.035, 0.012, 0.016], [150, 60, 50]); else if (pose === 4) SB([h[0], my - 0.01, fz], [0.06, 0.028, 0.02], [120, 40, 50]); else { const k = pose === 1 ? 0.7 : 1; SB([h[0], my, fz - 0.004], [0.092 * k, 0.078 * k, 0.036], [104, 22, 40]); SB([h[0], my - 0.036 * k, fz + 0.014], [0.06 * k, 0.034 * k, 0.024], [255, 120, 120]); } }
    if (kind !== 'panda' && kind !== 'bear' && kind !== 'knight') for (const s of [-1, 1]) SB([h[0] + s * 0.17, h[1] - 0.07, h[2] + 0.2], [0.04, 0.028, 0.02], [255, 158, 140]);
    // arms
    const hands = pose === 0 ? [[-0.13, 0.4, 0.2], [0.13, 0.4, 0.2]] : pose === 1 ? [[-0.05, 0.68, 0.33], [0.05, 0.68, 0.33]] : pose === 2 ? [[-0.4, 1.28, 0.06], [0.4, 1.28, 0.06]] : pose === 3 ? [[-0.4, 1.4, 0.02], [0.27, 0.96, 0.36]] : [[-0.27, 1.1, 0.12], [0.27, 1.1, 0.12]];
    hands.forEach((q, k) => { const s = k ? 1 : -1, sh = v(s * 0.155, 0.64, 0.01), H = [q[0], q[1] + (pose === 3 ? up * 0.3 : 0), q[2]]; const el = vadd(vlerp(sh, H, 0.5), [s * (pose === 1 || pose === 4 ? 0.1 : 0.05), pose === 2 || pose === 3 ? -0.02 : -0.05, 0]); SC(sh, el, 0.068, 0.058, shirt); SC(el, H, 0.05, 0.045, skin); SB(H, 0.068, skin); });
    if (pose === 3) { const a = [0.2, 0.92 + up * 0.3, 0.34], col = team === 'E' ? YL : WH; tpLathe(a, [0.35, 0.15, 1], [[0, 0.03, RD], [0.02, 0.04, col], [0.2, 0.1, col], [0.215, 0.12, team === 'E' ? RD : BL], [0.23, 0.11, col]], 12); }
    if (pose === 2 && i % 3 === 1) for (const s of [-1, 1]) for (let q = 0; q < 7; q++) { const a = q / 7 * TAU; SB([s * 0.4 + Math.cos(a) * 0.09, 1.36 + Math.sin(a) * 0.09, 0.08], 0.062, team === 'E' ? [YL, RD][q % 2] : [SKY, WH][q % 2]); } // pom-poms
    if (pose === 2 && i % 3 === 2) { SC([0.4, 1.28, 0.08], [0.4, 1.72, 0.08], 0.014, 0.014, BR); SB([0.55, 1.6, 0.08], [0.15, 0.1, 0.012], team === 'E' ? RD : BL); SB([0.55, 1.6, 0.09], [0.05, 0.05, 0.012], team === 'E' ? YL : WH); } // little flag
  }
  return { draw, use, base: C, n: C.length, nE: C.filter(c => c[0] === 'E').length };
})();
const CROWD = { tex: null, vao: null, n: 0, CW: 192, cols: 10, rows: 8, mood: [0, 0], goal: [0, 0], hold: [0, 0], waveA: -9, waveK: 0, waveT: 30 };
function buildCrowdAtlas() {
  const gl = R.gl, S = CROWD.CW, W = S * CROWD.cols, H = S * CROWD.rows, T = glTarget(W, H, true);
  const keep = [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd, R.vp.slice(), R.view.slice(), R.proj.slice()], fog = R.env.fog, tone = R.envTone;
  R.env.fog = [900, 999]; R.envTone = [1.03, 1.03, 1.03];
  const fov = 10 * DEG, tall = 1.9, dist = tall / 2 / Math.tan(fov / 2);
  glSetCamera([0, 0.88 + dist * 0.16, dist], [0, 0.88, 0], fov, 1); // slightly from above, the way the stands are seen
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  toonBegin(S, S);
  const bin = R.bin;
  for (let i = 0; i < FANS.n; i++) for (let p = 0; p < 5; p++) {
    R.bin = []; const m = toonBake(() => FANS.draw(i, p)), tmp = R.bin; R.bin = bin; gl.useProgram(PROG.toon.p);
    gl.viewport(((i % 2) * 5 + p) * S, (i >> 1) * S, S, S);
    toonMesh(m, { pos: [0, 0, 0], yaw: 0, ink: 1.9 }, S);
    gl.deleteVertexArray(m.vao); PARK.free(tmp);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.W, R.H);
  gl.deleteFramebuffer(T.fb); gl.deleteTexture(T.depth);
  gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4);
  CROWD.tex = T.tex;
  R.env.fog = fog; R.envTone = tone; [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd] = keep; R.vp.set(keep[5]); R.view.set(keep[6]); R.proj.set(keep[7]);
}
function crowdProgram() {
  PROG.crowd = glProgram(`
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 iP; layout(location=2) in vec4 iD; layout(location=3) in vec2 iE;
uniform mat4 uVP; uniform vec3 uRight, uCam; uniform float uTime, uWaveA, uWaveK; uniform vec2 uMood, uFog; uniform vec2 uCells;
out vec2 vUV; out float vF; out float vS;
void main(){
  // iP: feet, scale; iD: figure, phase, side (-1 east, 1 west, 0 neutral), angle round the park; iE: shade, rowdiness
  float ph = iD.y, th = fract(ph*7.31), ex = iD.z < -0.5 ? uMood.x : iD.z > 0.5 ? uMood.y : max(max(uMood.x, uMood.y)*0.85, 0.0);
  float da = abs(iD.w - uWaveA); da = min(da, 6.28318 - da); float wv = uWaveK*smoothstep(0.42, 0.0, da);
  float e = max(ex, 0.0)*iE.y + wv*1.6, pose = 0.0, hop = 0.0;
  float bt = uTime*(7.5 + th*3.0) + ph*6.2832;
  if(ex < -0.2 && wv < 0.25 && th < -ex*1.05) pose = 4.0;
  else if(e > 0.42 + th*0.45){ float b = sin(bt); pose = b > 0.0 ? 3.0 : 2.0; hop = max(b, 0.0)*(0.16 + 0.22*min(e, 1.5)); }
  else if(e > 0.1 + th*0.32) pose = sin(uTime*13.0 + ph*40.0) > 0.0 ? 1.0 : 0.0;
  else if(fract(uTime*0.045 + ph*13.7) < 0.09) pose = sin(uTime*8.0 + ph*20.0) > 0.0 ? 2.0 : 1.0;
  float col = mod(iD.x, 2.0)*5.0 + pose, row = floor(iD.x*0.5);
  vec2 c = vec2((aCorner.x - 0.5)*1.9, aCorner.y*1.9 - 0.07);
  c.x += (0.05*sin(uTime*1.7 + ph*6.2832) + (pose > 1.5 && pose < 3.5 ? 0.06*sin(bt*0.5) : 0.0))*aCorner.y;
  vec3 w = iP.xyz + uRight*c.x*iP.w; w.y += (c.y + hop)*iP.w;
  float fl = fract(ph*3.7) > 0.5 ? aCorner.x : 1.0 - aCorner.x;
  vUV = (vec2(col, row) + vec2(mix(0.004, 0.996, fl), mix(0.004, 0.996, aCorner.y)))/uCells;
  float d = clamp((length(w - uCam) - uFog.x)/(uFog.y - uFog.x), 0.0, 1.0); vF = d*d*0.85; vS = iE.x;
  gl_Position = uVP*vec4(w, 1.0);
}`, `
in vec2 vUV; in float vF; in float vS; uniform sampler2D uTex; uniform vec3 uFogCol, uEnv; out vec4 o;
void main(){ vec4 c = texture(uTex, vUV); if(c.a < 0.03) discard; c.rgb = mix(c.rgb*uEnv*vS, uFogCol*c.a, vF); o = c; }`);
}
// seats: [{ p: [x, y, z], s: scale, side, ang, shade, rowdy, d: draw order (far rows first) }]
function buildCrowd(seats) {
  if (!TOON.dyn) return;
  const gl = R.gl, r = makeRng(77);
  if (!PROG.crowd) crowdProgram(); buildCrowdAtlas();
  seats.sort((a, b) => b.d - a.d);
  const f = new Float32Array(seats.length * 10);
  seats.forEach((q, i) => {
    const E = q.side < 0 || (q.side === 0 && r() < 0.5), nE = FANS.nE, id = q.fig !== undefined ? q.fig : E ? Math.floor(r() * nE) : nE + Math.floor(r() * (FANS.n - nE));
    f.set([q.p[0], q.p[1], q.p[2], q.s * (0.92 + r() * 0.16), id, r(), id < nE ? -1 : 1, q.ang, q.shade || 1, q.rowdy || 0.85 + r() * 0.35], i * 10);
  });
  CROWD.n = seats.length; CROWD.vao = gl.createVertexArray(); if (R.bin) R.bin.push(['VertexArray', CROWD.vao]); gl.bindVertexArray(CROWD.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.quadBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  glBuffer(f); for (const [l, n, o] of [[1, 4, 0], [2, 4, 16], [3, 2, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(null);
}
function drawCrowd() {
  if (!CROWD.vao) return;
  const gl = R.gl, pr = PROG.crowd, u = pr.u, r = vnorm([R.camRight[0], 0, R.camRight[2]]), g = R.gloom || 0, e = R.envTone || [1, 1, 1];
  gl.useProgram(pr.p); gl.uniformMatrix4fv(u.uVP, false, R.vp); gl.uniform3fv(u.uRight, r); gl.uniform3fv(u.uCam, R.camPos); gl.uniform1f(u.uTime, R.time);
  gl.uniform1f(u.uWaveA, CROWD.waveA); gl.uniform1f(u.uWaveK, CROWD.waveK); gl.uniform2f(u.uMood, CROWD.mood[0], CROWD.mood[1]); gl.uniform2fv(u.uFog, R.env.fog); gl.uniform2f(u.uCells, CROWD.cols, CROWD.rows);
  gl.uniform3fv(u.uFogCol, R.env.fogCol); const k = 1 - g * 0.22; gl.uniform3f(u.uEnv, e[0] * k, e[1] * k, e[2] * k);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, CROWD.tex); gl.uniform1i(u.uTex, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.bindVertexArray(CROWD.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, CROWD.n);
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
}
// one side goes wild, the other groans. side: 0 east / 1 west by team id; lv: -1 .. 1.6
function crowdReact(teamId, lv, sec = 3, other) {
  const i = teamId === 'E' ? 0 : 1; CROWD.goal[i] = lv; CROWD.hold[i] = sec;
  CROWD.goal[1 - i] = other === undefined ? -Math.max(0, lv) * 0.62 : other; CROWD.hold[1 - i] = sec;
}
function crowdWave() { CROWD.waveA = -Math.PI; CROWD.waveK = 1; CROWD.waveT = 38 + rand() * 25; }
function crowdUpdate(dt) {
  for (const i of [0, 1]) {
    const on = CROWD.hold[i] > 0; CROWD.hold[i] -= dt;
    const sing = G && !G.over && !G.scene && G.bat && ['batterUp', 'pre', 'windup', 'flight', 'aim', 'result'].includes(G.phase) && (G.bat.meta.id === 'E') === (i === 0) ? (G.clutch ? 0.8 : 0.5) : 0; // the side at bat stands and sings
    const goal = on ? CROWD.goal[i] : Math.max(ST.cheer * 0.95, sing); // no particular news: everybody follows the general noise
    CROWD.mood[i] += (goal - CROWD.mood[i]) * (1 - Math.exp(-dt * (Math.abs(goal) > Math.abs(CROWD.mood[i]) ? 6 : 1.6)));
  }
  if (CROWD.waveK > 0) { CROWD.waveA += dt * 1.35; if (CROWD.waveA > Math.PI + 0.45) { CROWD.waveK = 0; CROWD.waveA = -9; } }
  else if (G && !G.over && G.phase !== 'flight' && G.phase !== 'windup') { CROWD.waveT -= dt; if (CROWD.waveT <= 0) crowdWave(); }
}
