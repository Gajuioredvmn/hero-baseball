// ===== toon.js : cartoon renderer: skinned 3D heroes drawn on the GPU with two-tone shading and ink outlines =====
// Everything a player shows is drawn here: the Meshy body, the weapon model, and small built-from-code parts
// (glove, held ball, wooden bat, 哪吒's extra arms, the umpire). Poses stay in sprite space: +x the character's right, +z the way he faces.
const TOON = { white: null, dyn: null, sat: 1.2, gain: 1.1 };
const TOON_VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aSN; layout(location=3) in vec2 aUV;
layout(location=4) in vec4 aJ; layout(location=5) in vec4 aW; layout(location=6) in vec3 aFist; layout(location=7) in vec4 aCol;
uniform vec4 uJ[78]; uniform mat4 uVP; uniform vec3 uOrg, uRot; uniform vec2 uFist, uSq, uRes; uniform float uOL;
uniform vec4 uFc; out vec3 vN; out vec3 vP; out vec2 vUV; out vec4 vC; out vec3 vF;
void main(){
  vF = vec3(aPos.x*uFc.x + 0.5, 0.5 - (aPos.y - uFc.y)*uFc.x, aNor.z); // where this point is on the front view of the head
  float f = aPos.x > 0.0 ? uFist.x : uFist.y;
  vec3 fd = aPos - aFist; float moved = step(0.0004, dot(fd, fd)*100.0) * f;
  vec4 p0 = vec4(mix(aPos, aFist, f), 1.0);
  vec4 r0 = vec4(0.0), r1 = vec4(0.0), r2 = vec4(0.0);
  for(int k=0;k<4;k++){ int j = int(aJ[k]+0.5)*3; float w = aW[k]; r0 += w*uJ[j]; r1 += w*uJ[j+1]; r2 += w*uJ[j+2]; }
  vec3 p = vec3(dot(r0,p0), dot(r1,p0), dot(r2,p0));
  vec3 nb = mix(normalize(aNor*0.55 + aSN*0.6), normalize(fd + vec3(1e-6)), moved*0.9);
  vec3 n = vec3(dot(r0.xyz,nb), dot(r1.xyz,nb), dot(r2.xyz,nb)), sn = mix(aSN, nb, moved); sn = vec3(dot(r0.xyz,sn), dot(r1.xyz,sn), dot(r2.xyz,sn));
  p.xz *= uSq.x; p.y *= uSq.y;
  // sprite space -> world (x is mirrored), rotated by the player's yaw
  #define TOW(v) vec3(-v.x*uRot.x + v.z*uRot.y, v.y, v.x*uRot.y + v.z*uRot.x)
  vec3 w = uOrg + TOW(p)*uRot.z; vN = TOW(n); vP = w; vUV = aUV; vC = aCol;
  vec4 c = uVP*vec4(w,1.0);
  if(uOL > 0.0){ vec2 d = (uVP*vec4(TOW(sn),0.0)).xy*uRes; float l = length(d); if(l > 1e-6) c.xy += d/l*uOL*2.0/uRes*c.w; c.z += 0.016/max(c.w, 0.5); }
  gl_Position = c;
}`;
function toonPrograms() {
  PROG.toon = glProgram(TOON_VS, `
in vec3 vN; in vec3 vP; in vec2 vUV; in vec4 vC; in vec3 vF;
uniform sampler2D uTex, uFace; uniform vec4 uFw; uniform vec3 uKey, uView, uEnv, uTint, uFlash, uCam, uFogCol; uniform vec2 uFog, uLook; uniform float uGray, uInk, uDis;
out vec4 o;
void main(){
  if(uDis > 0.0){ ivec2 q = ivec2(gl_FragCoord.xy) & 3; int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); if((float(m[q.y*4+q.x])+0.5)/16.0 < uDis) discard; } // see-through
  if(uInk > 0.5){ vec3 k = vec3(0.13,0.07,0.13); float fd = clamp((length(vP-uCam)-uFog.x)/(uFog.y-uFog.x),0.0,1.0); o = vec4(mix(k + uFlash*0.5, uFogCol, fd*fd*0.85), 1.0); return; }
  vec3 c = texture(uTex, vUV).rgb * vC.rgb;
  if(uFw.w > 0.5){ vec2 q = (vF.xy - uFw.xy)/uFw.z; if(q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0){ vec4 f = texture(uFace, q)*smoothstep(0.02, 0.22, vF.z); c = c*(1.0 - f.a) + f.rgb; } }
  float l = dot(c, vec3(0.3333)); c = mix(vec3(l), c, uLook.x);
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  float d = dot(n, uKey), e = smoothstep(0.02, 0.09, d);
  c *= mix(vec3(0.68,0.6,0.78), vec3(1.0), e) * uLook.y;
  float rim = 1.0 - max(dot(n, normalize(uCam - vP)), 0.0);
  c += smoothstep(0.7, 0.76, rim) * e * 0.10;
  c = mix(c, vec3(dot(c, vec3(0.3,0.59,0.11)))*vec3(0.92,0.94,1.0), uGray);
  c = c*uEnv*uTint + uFlash;
  float fd = clamp((length(vP-uCam)-uFog.x)/(uFog.y-uFog.x),0.0,1.0);
  o = vec4(mix(c, uFogCol, fd*fd*0.85), 1.0);
}`);
  TOON.white = R.white;
  const gl = R.gl, d = TOON.dyn = { max: 30000, n: 0 };
  d.f = new Float32Array(d.max * 6); d.c = new Uint8Array(d.max * 4);
  d.vao = gl.createVertexArray(); gl.bindVertexArray(d.vao);
  d.fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, d.fb); gl.bufferData(gl.ARRAY_BUFFER, d.f.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);
  d.cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, d.cb); gl.bufferData(gl.ARRAY_BUFFER, d.c.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.UNSIGNED_BYTE, true, 4, 0);
  gl.bindVertexArray(null);
}
// GPU buffers for a decoded model (body or prop)
function toonBuffers(m) {
  if (m.vao) return m;
  const gl = R.gl, n = m.nV;
  // normals averaged over every vertex at the same spot: the ink outline must not split at texture seams
  const key = new Map(), sn = new Float32Array(n * 3), id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(m.pos[i * 3] * 2000) + ',' + Math.round(m.pos[i * 3 + 1] * 2000) + ',' + Math.round(m.pos[i * 3 + 2] * 2000);
    let a = key.get(k); if (!a) key.set(k, a = [0, 0, 0]);
    a[0] += m.nrm[i * 3]; a[1] += m.nrm[i * 3 + 1]; a[2] += m.nrm[i * 3 + 2]; id[i] = 0; sn[i * 3] = 0; m._k = m._k || []; m._k[i] = a;
  }
  for (let i = 0; i < n; i++) { const a = m._k[i], l = Math.hypot(a[0], a[1], a[2]); for (let c = 0; c < 3; c++) sn[i * 3 + c] = l > 1 ? a[c] / l : m.nrm[i * 3 + c] / 127; }
  m._k = null;
  m.vao = gl.createVertexArray(); gl.bindVertexArray(m.vao);
  const at = (loc, data, size, type, norm) => { glBuffer(data); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); };
  at(0, m.pos, 3, gl.FLOAT, false); at(1, m.nrm, 3, gl.BYTE, true); at(2, sn, 3, gl.FLOAT, false); at(3, m.uv, 2, gl.UNSIGNED_SHORT, true);
  if (m.jnt) { at(4, m.jnt, 4, gl.UNSIGNED_BYTE, false); at(5, m.wgt, 4, gl.UNSIGNED_BYTE, true); at(6, toonFists(m), 3, gl.FLOAT, false); }
  glBuffer(m.idx, gl.ELEMENT_ARRAY_BUFFER);
  gl.bindVertexArray(null);
  return m;
}
// the models come with flat open hands: a second shape rolls the fingers into a round cartoon fist, for gripping things
function toonFists(m) {
  const out = new Float32Array(m.pos), b = m.b, bn = m.byName; m.fist = {};
  for (const S of ['Right', 'Left']) {
    const h = bn[S + 'Hand'], e = bn[S + 'ForeArm']; if (h === undefined) continue;
    const a = vnorm(vsub(b[h], b[e])), H = b[h]; let ext = 0.06;
    const w = i => { let q = 0; for (let k = 0; k < 4; k++) if (m.jnt[i * 4 + k] === h) q += m.wgt[i * 4 + k] / 255; return q; };
    for (let i = 0; i < m.nV; i++) if (w(i) > 0.5) { const o = [m.pos[i * 3] - H[0], m.pos[i * 3 + 1] - H[1], m.pos[i * 3 + 2] - H[2]]; ext = Math.max(ext, vdot(o, a)); }
    const r = clamp(ext * 0.46, 0.045, 0.085), c = vmad(H, a, r * 0.8);
    m.fist[S[0]] = { r, d: r * 0.8 };
    for (let i = 0; i < m.nV; i++) {
      const q = Math.min(1, w(i) * 1.6); if (q <= 0) continue;
      const o = [m.pos[i * 3] - c[0], m.pos[i * 3 + 1] - c[1], m.pos[i * 3 + 2] - c[2]], l = vlen(o) || 1;
      if (vdot(o, a) < -r * 0.7) continue; // wrist
      const t = l > r ? r / l : 1;
      for (let k = 0; k < 3; k++) out[i * 3 + k] = m.pos[i * 3 + k] + (c[k] + o[k] * t - m.pos[i * 3 + k]) * q;
    }
  }
  return out;
}
// ---------- parts built from code ----------
const tpSphere = (A, B) => { // unit sphere template
  const V = [], I = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const p = j / B * Math.PI, a = i / A * Math.PI * 2; V.push([Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)]); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; if (j) I.push(a, b, a + 1); if (j < B - 1) I.push(a + 1, b, b + 1); }
  return { V, I };
};
const TPART = tpSphere(12, 8), TPLOD = [tpSphere(8, 6), TPART, tpSphere(18, 12), tpSphere(26, 17)], TPQ = { fine: false }; // fine: for what is seen from close by
const tpLod = r => r > 0.19 ? 3 : r > 0.115 ? 2 : r > 0.035 ? 1 : 0;
function tpV(p, n, c) { const d = TOON.dyn; if (d.n >= d.max) return; const o = d.n * 6, q = d.n * 4; d.f[o] = p[0]; d.f[o + 1] = p[1]; d.f[o + 2] = p[2]; d.f[o + 3] = n[0]; d.f[o + 4] = n[1]; d.f[o + 5] = n[2]; d.c[q] = c[0]; d.c[q + 1] = c[1]; d.c[q + 2] = c[2]; d.c[q + 3] = 255; d.n++; }
function tpEllipsoid(c, B, r, col) {
  const P = [], N = [], T = TPQ.fine ? TPLOD[tpLod(Math.max(r[0], r[1], r[2]))] : TPART;
  for (const v of T.V) {
    P.push(L.at(c, B, v[0] * r[0], v[1] * r[1], v[2] * r[2]));
    N.push(vnorm(L.at([0, 0, 0], B, v[0] / r[0], v[1] / r[1], v[2] / r[2])));
  }
  for (const i of T.I) tpV(P[i], N[i], col);
}
const AXES = { S: [1, 0, 0], U: [0, 1, 0], F: [0, 0, 1] };
// surface of revolution along dir from origin g: prof = [[distance, radius, colour], ...]
function tpLathe(g, dir, prof, seg = 12) {
  if (TPQ.fine) { let m = 0; for (const q of prof) m = Math.max(m, q[1]); seg = Math.max(m > 0.05 ? seg : 8, [8, 12, 18, 26][tpLod(m)]); }
  const U = vnorm(dir), S = vnorm(Math.abs(U[1]) < 0.95 ? vcross(U, [0, 1, 0]) : vcross(U, [1, 0, 0])), F = vcross(S, U);
  const ring = k => { const [t, r, col] = prof[k], a = prof[Math.max(0, k - 1)], b = prof[Math.min(prof.length - 1, k + 1)], sl = -(b[1] - a[1]) / Math.max(1e-4, b[0] - a[0]), out = [];
    for (let i = 0; i <= seg; i++) { const q = i / seg * TAU, d = vadd(vscale(S, Math.cos(q)), vscale(F, Math.sin(q))); out.push([vadd(vmad(g, U, t), vscale(d, r)), vnorm(vadd(d, vscale(U, clamp(sl, -3, 3)))), col]); } return out; };
  let A = ring(0);
  for (let k = 1; k < prof.length; k++) { const B = ring(k); for (let i = 0; i < seg; i++) for (const [q, j] of [[A, i], [A, i + 1], [B, i], [A, i + 1], [B, i + 1], [B, i]]) tpV(q[j][0], q[j][1], k > 1 || prof[0][1] > 0 ? prof[k][2] : B[0][2]); A = B; }
}
function tpCapsule(a, b, r1, r2, col) {
  const d = vsub(b, a), l = vlen(d); if (l < 1e-5) return tpEllipsoid(a, AXES, [r1, r1, r1], col);
  const p = [], big = TPQ.fine && Math.max(r1, r2) > 0.125; for (const [t, q] of big ? CAPS2 : CAPS1) p.push([t * r1, Math.max(1e-4, q * r1), col]);
  for (const [t, q] of big ? CAPS2 : CAPS1) p.push([0, 0, col]); const n = p.length / 2; for (let i = 0; i < n; i++) { const [t, q] = (big ? CAPS2 : CAPS1)[n - 1 - i]; p[n + i] = [l - t * r2, Math.max(1e-4, q * r2), col]; }
  tpLathe(a, d, p, 10);
}
const CAPS1 = [[-1, 0], [-0.87, 0.5], [-0.5, 0.87], [0, 1]], CAPS2 = [0, 1, 2, 3, 4, 5, 6].map(i => [-Math.cos(i * PI / 12), Math.sin(i * PI / 12)]);
const matCol = m => m.ramp[1];
function tpParts(parts) { for (const p of parts) { const c = matCol(p.m); if (p.k === 'c') tpCapsule(p.a, p.b, p.r1, p.r2, c); else if (p.k === 's') tpEllipsoid(p.c, AXES, [p.r, p.r, p.r], c); else tpEllipsoid(p.c, p.B, p.r, c); } }
// a proper wooden bat: knob, taped handle, long taper, rounded barrel
function tpBat(g, dir, col, len = 0.86) {
  const h = vscale(dir, len), dk = col.map(v => v * 0.62), tape = [240, 236, 226];
  tpLathe(g, dir, [[-0.1, 1e-4, dk], [-0.1, 0.03, dk], [-0.075, 0.034, dk], [-0.06, 0.02, dk], [0.1, 0.021, tape], [0.13, 0.021, tape], [len * 0.45, 0.032, col], [len * 0.72, 0.05, col], [len * 0.93, 0.056, col], [len * 0.985, 0.046, col], [len, 0.02, col], [len + 0.002, 1e-4, col]]);
}
// a chunky leather mitt around the hand: palm, four fingers, thumb, web
function tpMitt(hand, fore, col, k = 1) {
  const U = fore, S0 = Math.abs(U[1]) < 0.9 ? vnorm(vcross([0, 1, 0], U)) : [1, 0, 0], F = vcross(S0, U), B = { S: S0, U, F };
  const dk = col.map(v => v * 0.72), at = (s, u, f) => L.at(hand, B, s * k, u * k, f * k);
  tpEllipsoid(at(0, 0.03, 0), B, [0.1 * k, 0.1 * k, 0.05 * k], col);
  for (let i = 0; i < 4; i++) tpCapsule(at(-0.07 + i * 0.043, 0.07, 0.012), at(-0.085 + i * 0.05, 0.155 - Math.abs(i - 1.4) * 0.014, 0.03), 0.034 * k, 0.03 * k, col);
  tpCapsule(at(0.075, 0.02, 0.015), at(0.128, 0.105, 0.035), 0.036 * k, 0.03 * k, col);
  tpEllipsoid(at(0.085, 0.09, 0.02), B, [0.035 * k, 0.05 * k, 0.014 * k], dk);
  tpEllipsoid(at(0, -0.05, 0), B, [0.055 * k, 0.03 * k, 0.045 * k], dk);
}
// ---------- weapons held like a bat: which model, where it is gripped, how fat, which side leads the swing ----------
const WPN3D = {
  staff: { lo: -0.3, hi: 0.95, w: 0.5 }, rake: { lo: -0.12, hi: 0.92, w: 0.62 }, katana: { lo: -0.16, hi: 0.92, w: 0.85, edge: 1 }, fan: { lo: -0.12, hi: 0.74, w: 0.86 },
  spade: { lo: -0.3, hi: 1.0, w: 0.66 }, needle: { lo: -0.14, hi: 0.86, w: 0.62 }, rod: { lo: -0.14, hi: 1.05, w: 0.7 }, bident: { lo: -0.24, hi: 0.98, w: 0.62 },
  club: { lo: -0.12, hi: 0.88, w: 0.85 }, hammer: { lo: -0.14, hi: 0.72, w: 0.78 }, spear: { lo: -0.3, hi: 1.02, w: 0.6 },
};
// rigid frame (3 rows of a 3x4 matrix) for a weapon with its shaft along dir; lead = the side that meets the ball
function weaponMatrix(g, dir, W, mir, lenK, slide = 0) {
  const U = vnorm(dir), m = mir ? -1 : 1;
  let T = [-U[2] * m - 0.6 * m * Math.abs(U[1]), 0, U[0] * m]; T = vsub(T, vscale(U, vdot(T, U))); T = vlen(T) < 1e-3 ? [-m, 0, 0] : vnorm(T);
  const X = vcross(T, U), ax = W.edge ? T : X, az = W.edge ? X : T, len = (W.hi - W.lo) * lenK, wd = (W.hi - W.lo) * W.w * (1 + (lenK - 1) * 0.4);
  const o = vmad(g, U, W.lo * (1 + (lenK - 1) * 0.3) + slide);
  return [0, 1, 2].map(k => [ax[k] * wd, U[k] * len, az[k] * wd, o[k]]);
}

class ToonSprite {
  constructor(look, model) {
    this.look = buildLook(look); this.model = model; this.pos = [0, 0, 0]; this.yaw = 0; this.pose = null; this.scale = look.scale || 1;
    this.visible = true; this.tint = [1, 1, 1, 1]; this.flash = 0; this.lift = 0; this.sq = [1, 1]; this.poseKey = '';
  }
  localToWorld(p) { const s = this.scale, w = rotY([-p[0] * s, p[1] * s, p[2] * s], this.yaw); return [this.pos[0] + w[0], this.pos[1] + this.lift + w[1], this.pos[2] + w[2]]; }
}
const TJ = new Float32Array(78 * 4), TJ1 = new Float32Array(12);
function toonBegin(W, H) {
  const gl = R.gl, pr = PROG.toon;
  gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u.uVP, false, R.vp); gl.uniform1i(pr.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
  // the key light rides with the camera, over its right shoulder: faces always read
  gl.uniform3fv(pr.u.uKey, vnorm(vadd(vadd(vscale(R.camRight, 0.42), vscale([0, 1, 0], 0.62)), vscale(R.camFwd, -0.62))));
  gl.uniform3fv(pr.u.uCam, R.camPos); gl.uniform2f(pr.u.uRes, W, H); gl.uniform2f(pr.u.uLook, TOON.sat, TOON.gain);
  gl.uniform3fv(pr.u.uFogCol, R.env.fogCol); gl.uniform2fv(pr.u.uFog, R.env.fog); gl.uniform1i(pr.u.uFace, 1); gl.uniform4f(pr.u.uFw, 0, 0, 1, 0); gl.uniform1f(pr.u.uGray, 0); gl.uniform1f(pr.u.uDis, 0); gl.uniform3f(pr.u.uFlash, 0, 0, 0); gl.uniform3f(pr.u.uTint, 1, 1, 1);
  gl.vertexAttrib4f(4, 0, 0, 0, 0); gl.vertexAttrib4f(5, 1, 0, 0, 0); gl.vertexAttrib4f(7, 1, 1, 1, 1); gl.vertexAttrib4f(3, 0.5, 0.5, 0, 0);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
}
function toonDraw(sp, env, H, opt = {}) {
  if (!sp.visible || !sp.pose) return;
  const gl = R.gl, u = PROG.toon.u, P = sp.pose, look = sp.look; let m = sp.model && sp.model.ready ? toonBuffers(sp.model) : null;
  const s = sp.scale, y = sp.pos[1] + sp.lift;
  const D = (sp.pos[0] - R.camPos[0]) * R.camFwd[0] + (y + 0.6 * s - R.camPos[1]) * R.camFwd[1] + (sp.pos[2] - R.camPos[2]) * R.camFwd[2];
  if (D < 0.2) return;
  const ppm = opt.ppm || H / (2 * D * Math.tan(R.fovy / 2)); // pixels per metre where he stands
  const ink = clamp(ppm * s * 0.0135, 0.9, H * 0.0042);
  gl.uniform3f(u.uOrg, sp.pos[0], y, sp.pos[2]); gl.uniform3f(u.uRot, Math.cos(sp.yaw), Math.sin(sp.yaw), s); gl.uniform2f(u.uSq, sp.sq[0], sp.sq[1]);
  gl.uniform3fv(u.uEnv, env); gl.uniform3f(u.uTint, sp.tint[0], sp.tint[1], sp.tint[2]); gl.uniform3f(u.uFlash, sp.flash, sp.flash, sp.flash); gl.uniform1f(u.uGray, sp.gray || 0);
  const ft = m && sp.face && FACE_D[m.id] && ppm * s > 26 ? FACE.get(sp, m.id) : null; // the look on his face (too small to read from very far away)
  // ---- pose
  if (!look._ws) look._ws = { P: null, t: 0 };
  const J0 = solveSkeleton(P, look), J = Object.assign({}, J0); let mp = null;
  if (m) {
    mp = meshPose(m, P, J0, look);
    for (const k of ['R', 'L']) { const S = k === 'R' ? 'Right' : 'Left', h = m.byName[S + 'Hand'], f = m.byName[S + 'Foot']; J['ha' + k] = mp.hand[k]; J['el' + k] = mp.p[m.byName[S + 'ForeArm']]; if (f !== undefined) J['ft' + k] = [mp.p[f][0], Math.max(0, mp.p[f][1] - 0.1), mp.p[f][2]]; }
  }
  if (mp) sp.hd = { c: vmad(mp.p[m.byName.Head], J0.hB.U, 0.0), B: J0.hB, b: m.b[m.byName.Head] };
  if (sp.xray && mp) { drawBones(sp, J, mp, m, H, ink); sp.J = J; return; }
  // ---- held things
  const M = look._mat, dyn = TOON.dyn, props = []; dyn.n = 0;
  let P2 = P; if (P.ball) { const k = vlen(vsub(P.ball, J0.haR)) < vlen(vsub(P.ball, J0.haL)) ? 'R' : 'L'; P2 = Object.assign({}, P, { ball: vadd(P.ball, vsub(J['ha' + k], J0['ha' + k])) }); }
  sp.wpn = null;
  if (P.bat) {
    const g = mp && mp.grip ? mp.grip : P.bat.hand === 'both' ? vlerp(J.haR, J.haL, 0.5) : P.bat.hand === 'L' ? J.haL : J.haR, dir = mp && mp.dir ? mp.dir : vnorm(P.bat.dir), t = look.bat && look.bat.t, W = WPN3D[t], pm = W && meshProp('w_' + t), lk = look.batLen || 1, sl = mp ? mp.slide : 0;
    sp.wpn = { g, dir, sl, P }; // where it really is this frame (the swing's sweep follows it)
    if (pm && pm.ready) {
      let g2 = g; if (P.bat.plant > 0) g2 = vmad(g, dir, -P.bat.plant * (g[1] + dir[1] * W.lo * lk - 0.01) / Math.max(0.3, dir[1])); const low = Math.min(g2[1] + dir[1] * (W.hi * lk + sl), g2[1] + dir[1] * (W.lo + sl)); if (low < 0.005) g2 = [g2[0], g2[1] - low + 0.01, g2[2]]; // planted on the ground, never through it
      props.push([toonBuffers(pm), weaponMatrix(g2, dir, W, P.mir, lk, sl)]);
    } else tpBat(vmad(g, dir, sl), dir, matCol(M.bat), 0.86 * lk);
  }
  if (P.bow) { const prop = look.bowProp ? meshProp(look.bowProp) : null, B = bowParts(J, P.bow, look, prop), F = B.F; tpParts(B.parts); if (prop && prop.ready) props.push([toonBuffers(prop), [0, 1, 2].map(k => [-F.X[k], F.U[k], F.T[k], F.grip[k]])]); }
  if (m) {
    if (P.glove) tpMitt(J['ha' + P.glove], vnorm(vsub(J['ha' + P.glove], J['el' + P.glove])), matCol(M.glove), look._body.arm > 1.25 ? 1.3 : 1.05);
    if (P2.ball) tpEllipsoid(P2.ball, AXES, [0.045, 0.045, 0.045], [255, 255, 255]);
    if (look.acc) for (const a of look.acc) if (a.t === 'extraArms' || a.t === 'wheels') { const q = []; ACC[a.t](x => { q.push(x); return x; }, J, P, look, M, a); tpParts(q); }
  } else {
    tpParts(buildParts(J, P2, look).filter(q => q.g !== 'bat' && q.m !== M.eye));
    const hB = J.hB, r = look._body.headR, e = P.expr === 'shout'; // simple cartoon face
    for (const sx of [-1, 1]) { tpEllipsoid(L.at(J.head, hB, sx * r * 0.34, r * 0.02, r * 0.9), hB, [0.03, 0.048, 0.02], [30, 22, 30]); tpEllipsoid(L.at(J.head, hB, sx * r * 0.36 - 0.008, r * 0.08, r * 0.98), hB, [0.01, 0.014, 0.008], [255, 255, 255]); tpEllipsoid(L.at(J.head, hB, sx * r * 0.36, r * 0.24, r * 0.88), hB, [0.05, 0.012, 0.02], [58, 44, 40]); }
    tpEllipsoid(L.at(J.head, hB, 0, -r * 0.42, r * 0.86), hB, e ? [0.055, 0.045, 0.03] : [0.045, 0.009, 0.02], e ? [120, 30, 34] : [70, 34, 36]);
  }
  // ---- upload
  if (m) { const { R: Rm, p } = mp, b = m.b; for (let j = 0; j < Rm.length; j++) { const r = Rm[j], q = b[j], o = j * 12; for (let k = 0; k < 3; k++) { const a = r[k * 3], c = r[k * 3 + 1], d = r[k * 3 + 2]; TJ[o + k * 4] = a; TJ[o + k * 4 + 1] = c; TJ[o + k * 4 + 2] = d; TJ[o + k * 4 + 3] = p[j][k] - (a * q[0] + c * q[1] + d * q[2]); } } }
  if (dyn.n) { gl.bindBuffer(gl.ARRAY_BUFFER, dyn.fb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.f, 0, dyn.n * 6); gl.bindBuffer(gl.ARRAY_BUFFER, dyn.cb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.c, 0, dyn.n * 4); }
  const holds = k => (P.bat && (P.bat.hand === 'both' || P.bat.hand === k)) || P.bow || P.ball && vlen(vsub(P2.ball, J['ha' + k])) < 0.2 || P.glove === k || (P.fist && (P.fist === 'both' || P.fist === k)) ? 1 : 0.35;
  const all = pass => {
    gl.uniform1f(u.uInk, pass ? 0 : 1); gl.uniform1f(u.uOL, pass ? 0 : ink);
    if (pass) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); }
    if (m) {
      gl.uniform4fv(u.uJ, TJ, 0, mp.R.length * 12); gl.uniform2f(u.uFist, holds('R'), holds('L'));
      if (pass && ft) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ft); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(u.uFc, 1 / 0.68, FACE_D[m.id].c, 0, 0); gl.uniform4f(u.uFw, FACE.U0, FACE.V0, FACE.W, 1); }
      gl.bindTexture(gl.TEXTURE_2D, m.gt); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_SHORT, 0);
      if (pass && ft) gl.uniform4f(u.uFw, 0, 0, 1, 0);
    }
    gl.uniform2f(u.uFist, 0, 0);
    for (const [q, mt] of props) { for (let k = 0; k < 3; k++) TJ1.set(mt[k], k * 4); gl.uniform4fv(u.uJ, TJ1); gl.bindTexture(gl.TEXTURE_2D, q.gt); gl.bindVertexArray(q.vao); gl.drawElements(gl.TRIANGLES, q.idx.length, gl.UNSIGNED_SHORT, 0); }
    if (dyn.n) { TJ1.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); gl.uniform4fv(u.uJ, TJ1); gl.bindTexture(gl.TEXTURE_2D, TOON.white); gl.bindVertexArray(dyn.vao); gl.drawArrays(gl.TRIANGLES, 0, dyn.n); }
  };
  if (sp.dis > 0) gl.uniform1f(u.uDis, Math.min(1, sp.dis));
  all(0); all(1);
  if (sp.dis > 0) gl.uniform1f(u.uDis, 0);
  gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
  sp.J = J;
}
// struck by lightning: for a moment you can see his bones
function drawBones(sp, J, mp, m, H, ink) {
  const gl = R.gl, u = PROG.toon.u, dyn = TOON.dyn, W = [255, 255, 246], K = [24, 18, 34], n = m.byName, p = k => mp.p[n[k]]; dyn.n = 0;
  const cap = (a, b, r1, r2 = r1) => { const l = vdist(a, b); tpLathe(a, vsub(b, a), [[-r1 * 0.8, 1e-4, W], [-r1 * 0.3, r1 * 0.9, W], [0, r1, W], [l, r2, W], [l + r2 * 0.8, 1e-4, W]], 6); }, ball = (c, q, col = W) => tpLathe(vmad(c, [0, 1, 0], -q), [0, 1, 0], [[0, 1e-4, col], [q * 0.4, q * 0.8, col], [q, q, col], [q * 1.6, q * 0.8, col], [q * 2, 1e-4, col]], 6);
  const bone = (a, b, r) => { cap(a, b, r); const d = vnorm(vsub(b, a)), s = vnorm(vcross(d, [0.01, 0.02, 1])); for (const e of [a, b]) for (const q of [-1, 1]) ball(vmad(e, s, q * r), r * 1.35); };
  for (const S of ['Right', 'Left']) { const h = S[0]; bone(p(S + 'Arm'), p(S + 'ForeArm'), 0.024); bone(p(S + 'ForeArm'), mp.hand[h], 0.022); bone(p(S + 'UpLeg'), p(S + 'Leg'), 0.03); bone(p(S + 'Leg'), p(S + 'Foot'), 0.026); const f = p(S + 'Foot'); cap(f, vadd(f, vscale(J.pB.F, 0.1)), 0.026, 0.016); for (let i = -1; i < 2; i++) cap(mp.hand[h], vadd(mp.hand[h], [i * 0.035, -0.055, 0.03]), 0.013, 0.008); }
  const hip = p('Hips'), ch = p('Spine2'), nk = vadd(p('Head'), vscale(J.hB.U, -0.02)); cap(hip, nk, 0.024, 0.02); tpEllipsoid(vadd(hip, vscale(J.pB.U, -0.01)), J.pB, [0.11, 0.045, 0.05], W);
  for (let i = 0; i < 4; i++) { const c = vlerp(hip, nk, 0.36 + i * 0.15), r = [0.095, 0.125, 0.13, 0.11][i]; for (let k = 0; k < 9; k++) { const q = x => L.at(c, J.cB, Math.cos(x) * r, 0, Math.sin(x) * r * 0.72); cap(q(k / 9 * TAU), q((k + 1) / 9 * TAU), 0.015); } }
  const hc = vadd(p('Head'), vscale(J.hB.U, 0.24)), B = J.hB, at = (x, y, z) => L.at(hc, B, x, y, z); tpEllipsoid(hc, B, [0.25, 0.23, 0.23], W); tpEllipsoid(at(0, -0.18, 0.07), B, [0.14, 0.1, 0.13], W); for (const s of [-1, 1]) tpEllipsoid(at(s * 0.095, -0.01, 0.185), B, [0.07, 0.08, 0.05], K); tpEllipsoid(at(0, -0.09, 0.215), B, [0.024, 0.032, 0.02], K); for (let i = -2; i < 3; i++) tpLathe(at(i * 0.036, -0.15, 0.18), vscale(B.U, -1), [[0, 0.007, K], [0.075, 0.007, K]], 5);
  gl.bindBuffer(gl.ARRAY_BUFFER, dyn.fb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.f, 0, dyn.n * 6); gl.bindBuffer(gl.ARRAY_BUFFER, dyn.cb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.c, 0, dyn.n * 4);
  gl.uniform3f(u.uTint, 1.05, 1.05, 1.0); gl.uniform1f(u.uGray, 0); gl.uniform2f(u.uFist, 0, 0); TJ1.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); gl.uniform4fv(u.uJ, TJ1); gl.bindTexture(gl.TEXTURE_2D, TOON.white); gl.bindVertexArray(dyn.vao);
  gl.uniform1f(u.uInk, 1); gl.uniform1f(u.uOL, ink); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, dyn.n); gl.disable(gl.CULL_FACE); gl.uniform1f(u.uInk, 0); gl.uniform1f(u.uOL, 0); gl.drawArrays(gl.TRIANGLES, 0, dyn.n); gl.bindVertexArray(null);
}
// a hero drawn into a small transparent picture (menus, roster, rival screen)
function toonPicture(sp, w, h, o = {}) {
  const gl = R.gl, K = 2, T = glTarget(w * K, h * K, true), keep = [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd, R.vp.slice(), R.view.slice(), R.proj.slice()], fog = R.env.fog;
  R.env.fog = [900, 999];
  const yv = o.yaw === undefined ? 0.35 : o.yaw, tall = o.tall || 1.62, cy = o.cy || tall / 2 - 0.05, fov = 14 * DEG, dist = tall / 2 / Math.tan(fov / 2), el = 0.1;
  glSetCamera([-Math.sin(yv) * Math.cos(el) * dist, cy + Math.sin(el) * dist, Math.cos(yv) * Math.cos(el) * dist], [0, cy, 0], fov, w / h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, w * K, h * K); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthMask(true);
  toonBegin(w * K, h * K); toonDraw(sp, [1.04, 1.04, 1.04], h * K);
  const px = new Uint8ClampedArray(w * h * K * K * 4); gl.readPixels(0, 0, w * K, h * K, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); glFreeTarget(T);
  const c = mkCanvas(w * K, h * K), g = c.getContext('2d'), id = new ImageData(w * K, h * K), row = w * K * 4;
  for (let y = 0; y < h * K; y++) id.data.set(px.subarray(y * row, (y + 1) * row), (h * K - 1 - y) * row);
  g.putImageData(id, 0, 0);
  R.env.fog = fog; [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd] = keep; R.vp.set(keep[5]); R.view.set(keep[6]); R.proj.set(keep[7]);
  return c;
}
