// ===== stands.js : seating bowl, roofs, banners, flags, the town behind the park, things in the sky =====
// The bowl follows two straight foul lines that meet behind the plate, plus the outfield arc.
// Each path point: { p: front edge, n: outward, ang: bearing round the park, d: distance along the path }
const CW_COL = { E: [0.93, 0.26, 0.2, 1], E2: [1, 0.78, 0.22, 1], W: [0.17, 0.42, 0.95, 1], W2: [0.96, 0.97, 1, 1], wall: [0.98, 0.95, 0.88, 1], step: [0.86, 0.84, 0.88, 1], dark: [0.2, 0.17, 0.27, 1],
  front: [0.1, 0.5, 0.46, 1], back: [0.1, 0.46, 0.44, 1], rail: [1, 0.8, 0.28, 1], mid: [1, 0.82, 0.3, 1], hall: [0.42, 0.36, 0.5, 1], under: [0.72, 0.68, 0.78, 1] };
const S45 = 0.70710678, FW = FIELD.foul; // FW: from the foul line out to the front wall of the stands
function foulPath(sx, t0, t1, step) { // sx: 1 = first-base (west) side, -1 = third-base (east) side; t = distance along the line from the plate's height
  const out = [], n = Math.max(1, Math.round((t1 - t0) / step));
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, x = (t + FW) * S45, z = (-t + FW) * S45; out.push({ p: [x * sx, 0, z], n: t <= -FW + 0.01 ? [0, 0, 1.41421] : [S45 * sx, 0, S45], ang: Math.atan2(x * sx, -z), d: t - t0, t }); }
  return out;
}
function arcPath(N) { const out = []; let d = 0; for (let i = 0; i <= N; i++) { const a = -PI / 4 + i / N * PI / 2, r = fenceR(a) + 1.0, p = [Math.sin(a) * r, 0, -Math.cos(a) * r]; if (i) d += vdistXZ(p, out[i - 1].p); out.push({ p, n: [Math.sin(a), 0, -Math.cos(a)], ang: a, d }); } return out; }
const pathAt = (q, off, y) => [q.p[0] + q.n[0] * off, y, q.p[2] + q.n[2] * off];
// a quad between two path points, facing the field (or up)
function strip(g, A, B, o0, y0, o1, y1, col, uv) { const a = pathAt(A, o0, y0), b = pathAt(B, o0, y0), c = pathAt(B, o1, y1), d = pathAt(A, o1, y1); g.quad(a, b, c, d, col, uv); }
const PROF = {
  // seats, rows and walls are made for people the size of the players
  foul: { y0: 1.3, rows: 10, tread: 0.95, rise: 0.56 },
  deck: { y0: 10.8, off: 8.0, rows: 6, tread: 1.0, rise: 0.8 },
  out: { y0: 2.75, rows: 7, tread: 1.05, rise: 0.74 },
};
const LED = { cv: null, tex: null, mode: '', off: 0,
  play: [['熱血沸騰', '#ffd23c'], ['英雄棒球大戰', '#ffffff'], ['打到對方跪下', '#ff6a5a'], ['加油加油加油', '#7ad0ff'], ['神仙打架中', '#ffd23c'], ['小心飛球', '#8affa0']], bg: ['#141a4a', '#7a1030', '#a01838'] };
function ledTexture(mode) {
  if (LED.mode === mode) return; LED.mode = mode;
  const cv = LED.cv || (LED.cv = mkCanvas(2048, 64)), g = cv.getContext('2d'), W = 2048, H = 64;
  const D = PARK.def.led || LED, B = D.bg || LED.bg, T = { play: D.play, hr: [['HOME RUN!!', '#ffe14a'], ['全壘打！！', '#ff5a4a'], ['HOME RUN!!', '#ffffff'], ['飛出去啦！！', '#7affff']] }[mode];
  g.fillStyle = mode === 'hr' ? B[1] : B[0]; g.fillRect(0, 0, W, H);
  if (mode === 'hr') { g.fillStyle = B[2]; for (let x = -64; x < W; x += 64) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, H); g.fill(); } }
  g.font = '900 46px "HB Pop", "HB Round", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = W / T.length; T.forEach(([t, c], i) => { g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineJoin = 'round'; g.strokeText(t, w * (i + 0.5), H / 2 + 2, w - 40); g.fillStyle = c; g.fillText(t, w * (i + 0.5), H / 2 + 2, w - 40); g.fillStyle = c; g.beginPath(); g.arc(w * i, H / 2, 7, 0, TAU); g.fill(); });
  const gl = R.gl; if (!LED.tex) { const bin = R.bin; R.bin = null; LED.tex = glTexture(cv, 0, 0, { mips: true, repeat: true }); R.bin = bin; } else { gl.bindTexture(gl.TEXTURE_2D, LED.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); }
}
// hand-painted bed-sheet banners, hung on the upper deck and along the outfield
const BANNERS = [
  ['打爆他們！', '#fff4d6', '#e0301e', 'E'], ['阿嬤也在看', '#ffd23c', '#7a1f1f', 'E'], ['天兵天將 必勝', '#d8261c', '#ffe27a', 'E'], ['輸了走路回家', '#ffffff', '#1c1c2a', 'E'], ['請往這裡打', '#ffe9b8', '#c8321e', 'E'], ['全壘打拜託', '#e8402c', '#ffffff', 'E'], ['觀眾比球員強', '#fff', '#c02a6a', 'E'], ['老師我請假來看球', '#ffdf6a', '#4a2a10', 'E'],
  ['雷神挺你！', '#1d4fd8', '#ffe14a', 'W'], ['球打破要賠', '#ffffff', '#1c3a9a', 'W'], ['三振你喔', '#cfe6ff', '#12348a', 'W'], ['奧林帕斯最強', '#16309a', '#ffffff', 'W'], ['我媽叫我回家', '#fff', '#2a6a3a', 'W'], ['今天也很熱血', '#7ac8ff', '#0e2a66', 'W'], ['主審看這邊', '#ffe9b8', '#1c3a9a', 'W'], ['便當還沒吃完', '#2456d6', '#fff2b0', 'W'],
];
function bannerAtlas(list) {
  const cv = mkCanvas(1024, 1024), g = cv.getContext('2d'); // 2 x 8 cells of 512 x 128
  list.forEach(([t, bg, fg], i) => {
    const x = (i >> 3) * 512, y = (i & 7) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(x + 8, y + 9, 496, 110);
    g.save(); g.translate(x + 256, y + 66); g.rotate((i % 3 - 1) * 0.018); g.font = '900 84px "HB Pop", "HB Round", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(t, 0, 0, 452); g.restore();
  });
  return glTexture(cv, 0, 0, { mips: true });
}
const bannerUV = i => { const x = (i >> 3) * 0.5 + 0.004, y = (i & 7) / 8 + 0.004; return [[x, y + 0.117], [x + 0.492, y + 0.117], [x + 0.492, y], [x, y]]; };

// ---------- big supporters' flags, waved in the vertex shader ----------
const FLAGS = { list: [], vao: null, n: 0, tex: null };
function flagAtlas() {
  const cv = mkCanvas(512, 512), g = cv.getContext('2d'); // 2 x 4 cells of 256 x 128... E left, W right
  const cell = (x, y, bg, fn) => { g.save(); g.beginPath(); g.rect(x, y, 256, 128); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 256, 128); g.translate(x + 128, y + 64); fn(); g.restore(); };
  const txt = (t, c, s = 96) => { g.fillStyle = c; g.font = `900 ${s}px "HB Pop", "HB Round", "PingFang TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 6); };
  cell(0, 0, '#e8301f', () => { g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); txt('東', '#c81e14', 78); });
  cell(0, 128, '#ffcf3a', () => { g.strokeStyle = '#d8261c'; g.lineWidth = 16; g.strokeRect(-116, -52, 232, 104); txt('必勝', '#d8261c', 88); });
  cell(0, 256, '#ffffff', () => { g.fillStyle = '#e8301f'; g.fillRect(-128, -64, 40, 128); g.fillRect(88, -64, 40, 128); txt('神拳', '#c81e14', 84); });
  cell(0, 384, '#c81e14', () => { g.fillStyle = '#ffd23c'; g.fillRect(-128, -12, 256, 24); txt('東方神將', '#ffffff', 58); });
  cell(256, 0, '#1f56e0', () => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); txt('西', '#1f56e0', 78); });
  cell(256, 128, '#ffffff', () => { g.fillStyle = '#1f56e0'; g.fillRect(-128, -64, 256, 22); g.fillRect(-128, 42, 256, 22); g.fillStyle = '#ffb81e'; g.beginPath(); g.moveTo(18, -40); g.lineTo(-30, 8); g.lineTo(-4, 8); g.lineTo(-18, 40); g.lineTo(32, -10); g.lineTo(4, -10); g.closePath(); g.fill(); });
  cell(256, 256, '#7ac8ff', () => { g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.strokeRect(-116, -52, 232, 104); txt('最強', '#14308a', 88); });
  cell(256, 384, '#14308a', () => { g.fillStyle = '#ffb81e'; g.fillRect(-128, -12, 256, 24); txt('西方神祇', '#ffffff', 58); });
  return glTexture(cv, 0, 0, { mips: true });
}
function flagProgram() {
  PROG.flag = glProgram(`
layout(location=0) in vec3 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iD;
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform vec2 uMood, uFog;
out vec2 vUV; out float vF, vL, vK;
void main(){ // aQ: (u along the cloth, v up the pole, kind 0 cloth / 1 pole); iP: foot, size; iD: phase, side, cell, yaw
  float ex = clamp((iD.y < 0.0 ? uMood.x : uMood.y), 0.0, 1.4), ph = iD.x*6.2832, sw = sin(uTime*(1.6 + 2.6*ex) + ph)*(0.18 + 0.5*min(ex, 1.0));
  float u = aQ.x, v = aQ.y, dr = cos(ph) > 0.0 ? 1.0 : -1.0; vec2 q;
  float len = 1.9, amp = 0.16*u; float wv = sin(u*5.0 - uTime*(5.0 + 4.0*ex) + ph)*amp;
  if(aQ.z > 0.5) q = vec2((u - 0.5)*0.05, v*2.2); else q = vec2(u*len*dr, 1.12 + v*1.05 + wv - 0.12*u*u);
  float c = cos(sw), s = sin(sw); vec2 r = vec2(q.x*c + q.y*s, -q.x*s + q.y*c);
  vec3 rt = vec3(cos(iD.w), 0.0, sin(iD.w)), fw = vec3(-sin(iD.w), 0.0, cos(iD.w));
  vec3 w = iP.xyz + (rt*r.x + vec3(0.0, r.y, 0.0) + fw*wv*1.4)*iP.w;
  float cu = 0.01 + 0.98*(dr > 0.0 ? u : 1.0 - u);
  vUV = vec2((iD.y < 0.0 ? 0.0 : 0.5) + cu*0.5, (iD.z + 0.985 - v*0.97)/4.0); vK = aQ.z; vL = 1.0 - 0.28*cos(u*5.0 - uTime*(5.0 + 4.0*ex) + ph)*u;
  float d = clamp((length(w - uCam) - uFog.x)/(uFog.y - uFog.x), 0.0, 1.0); vF = d*d*0.85; gl_Position = uVP*vec4(w, 1.0);
}`, `in vec2 vUV; in float vF, vL, vK; uniform sampler2D uTex; uniform vec3 uFogCol, uEnv; out vec4 o;
void main(){ vec3 c = vK > 0.5 ? vec3(0.62,0.46,0.3) : texture(uTex, vUV).rgb*vL; o = vec4(mix(c*uEnv, uFogCol, vF), 1.0); }`);
}
function buildFlags(list) {
  const gl = R.gl, q = [], tri = (a, b, c) => q.push(...a, ...b, ...c), N = 7;
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = [i / N, j / 2, 0], b = [(i + 1) / N, j / 2, 0], c = [(i + 1) / N, (j + 1) / 2, 0], d = [i / N, (j + 1) / 2, 0]; tri(a, b, c); tri(a, c, d); }
  tri([0, 0, 1], [1, 0, 1], [1, 1, 1]); tri([0, 0, 1], [1, 1, 1], [0, 1, 1]);
  if (!PROG.flag) flagProgram(); FLAGS.tex = flagAtlas(); FLAGS.nv = q.length / 3; FLAGS.n = list.length;
  FLAGS.vao = gl.createVertexArray(); if (R.bin) R.bin.push(['VertexArray', FLAGS.vao]); gl.bindVertexArray(FLAGS.vao); glBuffer(new Float32Array(q)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  glBuffer(new Float32Array(list.flat())); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(null);
}
function drawFlags() {
  if (!FLAGS.vao) return; const gl = R.gl, pr = PROG.flag, u = pr.u, e = R.envTone || [1, 1, 1], k = 1 - (R.gloom || 0) * 0.22;
  gl.useProgram(pr.p); gl.uniformMatrix4fv(u.uVP, false, R.vp); gl.uniform3fv(u.uCam, R.camPos); gl.uniform1f(u.uTime, R.time); gl.uniform2f(u.uMood, CROWD.mood[0], CROWD.mood[1]); gl.uniform2fv(u.uFog, R.env.fog); gl.uniform3fv(u.uFogCol, R.env.fogCol); gl.uniform3f(u.uEnv, e[0] * k, e[1] * k, e[2] * k);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FLAGS.tex); gl.uniform1i(u.uTex, 0); gl.bindVertexArray(FLAGS.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, FLAGS.nv, FLAGS.n); gl.bindVertexArray(null);
}

// ---------- the seating bowl ----------
function buildStands(D0) {
  const g = new Geo(), led = new Geo(), bn = new Geo(), seats = [], flags = [], r = makeRng(5), C = Object.assign({}, CW_COL, D0.seat), gold = C.rail;
  const fan = (q, off, y, s, side, o = {}) => seats.push(Object.assign({ p: pathAt(q, off, y), s, side, ang: q.ang, d: o.d === undefined ? Math.hypot(q.p[0], q.p[2]) * 0.02 + off : o.d }, o));
  const at = (P, d) => { let i = 1; while (i < P.length - 1 && P[i].d < d) i++; const a = P[i - 1], b = P[i], k = clamp((d - a.d) / (b.d - a.d), 0, 1); return { p: vlerp(a.p, b.p, k), n: vlerp(a.n, b.n, k), ang: lerp(a.ang, b.ang, k), t: a.t === undefined ? 0 : lerp(a.t, b.t, k), d }; };
  // ---- foul sides
  for (const sx of [-1, 1]) {
    const E = sx < 0, main = E ? C.E : C.W, alt = E ? C.E2 : C.W2, TE = (FENCE[0] + 2) * MTR, P = foulPath(sx, -FW, TE, 1.6), F = PROF.foul, D = PROF.deck, L = P[P.length - 1].d, ord = (a, b) => E ? [a, b] : [b, a]; // left to right, as seen from the field
    const T0 = P.find(q => q.t >= 3.4).t, T1 = TE; // the upper deck starts beside the infield, clear of the high camera behind the plate
    for (let i = 0; i < P.length - 1; i++) {
      const [A, B] = ord(P[i], P[i + 1]);
      strip(g, A, B, 0, 0, 0, F.y0 + 0.5, C.front); strip(g, A, B, 0, F.y0 + 0.5, 0.22, F.y0 + 0.5, gold); strip(g, A, B, 0.02, F.y0 + 0.28, 0.02, F.y0 + 0.5, gold);
      for (let k = 0; k < F.rows; k++) { const y = F.y0 + k * F.rise; strip(g, A, B, k * F.tread + 0.2, y, (k + 1) * F.tread + 0.2, y, k % 2 ? main : vscale(main, 0.8).concat([1])); strip(g, A, B, (k + 1) * F.tread + 0.2, y, (k + 1) * F.tread + 0.2, y + F.rise, C.step); }
      const top = F.y0 + F.rows * F.rise, oT = F.rows * F.tread + 0.2;
      const deck = P[i].t >= T0 - 0.01;
      strip(g, A, B, oT, top, oT, deck ? D.y0 - 1.4 : top + 2.0, deck ? C.hall : C.wall); // concourse wall
      if (!deck) { strip(g, A, B, oT, top + 2.0, oT + 0.8, top + 2.0, main); strip(g, A, B, oT - 0.02, top + 1.6, oT - 0.02, top + 2.0, main); }
      else {
        const o = D.off, u = [A.d, B.d].map(v => v / 56 * (E ? 1 : -1));
        strip(led, A, B, o, D.y0 - 3.4, o, D.y0 - 1.6, [1, 1, 1, 1], [[u[0], 1], [u[1], 1], [u[1], 0], [u[0], 0]]);
        strip(g, A, B, oT, D.y0 - 3.4, o, D.y0 - 3.4, C.dark); // soffit
        strip(g, A, B, o - 0.05, D.y0 - 1.6, o - 0.05, D.y0 + 0.8, C.wall); strip(g, A, B, o - 0.1, D.y0 + 0.55, o - 0.1, D.y0 + 0.85, main); strip(g, A, B, o - 0.1, D.y0 + 0.85, o + 0.25, D.y0 + 0.85, main);
        strip(g, A, B, o - 0.08, D.y0 - 1.65, o - 0.08, D.y0 - 1.4, main); strip(g, A, B, o - 0.08, D.y0 - 3.6, o - 0.08, D.y0 - 3.4, main);
        for (let k = 0; k < D.rows; k++) { const y = D.y0 + k * D.rise; strip(g, A, B, o + 0.2 + k * D.tread, y, o + 0.2 + (k + 1) * D.tread, y, k % 2 ? main : vscale(main, 0.8).concat([1])); strip(g, A, B, o + 0.2 + (k + 1) * D.tread, y, o + 0.2 + (k + 1) * D.tread, y + D.rise, C.step); }
        const yb = D.y0 + D.rows * D.rise, ob = o + 0.2 + D.rows * D.tread, yr = yb + 3.9;
        strip(g, A, B, ob, yb, ob, yr + 1.2, C.wall);
        // roof: sloping slab with a deep painted eave
        strip(g, A, B, o - 1.6, yr - 0.5, ob + 1, yr + 1.4, C.under); strip(g, B, A, o - 1.6, yr + 0.3, ob + 1, yr + 2.2, main); strip(g, A, B, o - 1.6, yr - 0.7, o - 1.6, yr + 0.35, main); strip(g, A, B, o - 1.65, yr - 0.95, o - 1.65, yr - 0.62, alt);
      }
    }
    // end walls of both decks
    const cap = (q, col) => { const v = (o, y) => pathAt(q, o, y), f = (a, b, c, d) => g.quad(a, b, c, d, col); for (let k = 0; k < F.rows; k++) f(v(k * F.tread + 0.2, 0), v((k + 1) * F.tread + 0.2, 0), v((k + 1) * F.tread + 0.2, F.y0 + k * F.rise + 0.5), v(k * F.tread + 0.2, F.y0 + k * F.rise + 0.5)); };
    const cap2 = q => { const v = (o, y) => pathAt(q, o, y), D0 = D.y0 - 3.4, ob = D.off + 0.2 + D.rows * D.tread, yb = D.y0 + D.rows * D.rise; for (let k = 0; k < D.rows; k++) g.quad(v(D.off + k * D.tread, D0), v(D.off + D.tread + k * D.tread, D0), v(D.off + D.tread + k * D.tread, D.y0 + k * D.rise + 0.85), v(D.off + k * D.tread, D.y0 + k * D.rise + 0.85), C.wall); g.quad(v(ob - 1.2, yb), v(ob, yb), v(ob, yb + 4.3), v(ob - 1.2, yb + 4.3), C.wall); { const o1 = F.rows * F.tread + 0.2; g.quad(v(o1, F.y0), v(ob, 0), v(ob, D0), v(o1, D0), C.wall); } };
    cap(P[P.length - 1], C.wall); cap2(at(P, T1 + FW)); cap2(at(P, T0 + FW));
    // roof posts and things that hang from the eave: lanterns in the east, pennants in the west
    for (let t = T0 + 1.2; t < T1; t += 5.6) {
      const q = at(P, t + FW), rot = Math.atan2(q.n[0], q.n[2]), yr = D.y0 + D.rows * D.rise + 3.9, o = D.off;
      g.cyl(pathAt(q, o + 0.6, D.y0 + 0.8), 0.13, yr - D.y0 - 1, 6, alt);
      for (const dt of [0, 2.8]) { const q2 = at(P, t + dt + FW), c = pathAt(q2, o - 1.6, yr - 1.75);
        if (D0.eave) D0.eave(g, c, E, dt ? 1 : 0, q2, pathAt(q2, o - 1.62, yr - 0.9));
        else if (E) { g.cyl(vadd(c, [0, 0.42, 0]), 0.05, 0.6, 4, C.dark); g.cyl(vadd(c, [0, -0.42, 0]), 0.36, 0.42, 8, [1, 0.3, 0.16, 1], 0.5); g.cyl(vadd(c, [0, 0, 0]), 0.5, 0.42, 8, [1, 0.36, 0.18, 1], 0.32); g.cyl(vadd(c, [0, -0.5, 0]), 0.2, 0.1, 6, gold); }
        else { const a = pathAt(q2, o - 1.62, yr - 0.9), w = 0.55, u2 = [-q2.n[2], 0, q2.n[0]]; geoTri(g, vmad(a, u2, -w), vadd(a, [0, -1.6, 0]), vmad(a, u2, w), (dt ? C.W2 : [1, 0.78, 0.22, 1])); }
      }
    }
    // dugout: a deep dark opening in the wall under a painted roof, team mates inside
    { const a = 4.2, b = 15.2, A = at(P, a + FW), B = at(P, b + FW), [Q, S] = ord(A, B), mid = at(P, (a + b) / 2 + FW);
      strip(g, Q, S, -0.03, 0.05, -0.03, 1.75, [0.13, 0.1, 0.18, 1]); strip(g, Q, S, -0.05, 0.05, -0.05, 0.4, [0.62, 0.42, 0.26, 1]);
      strip(g, Q, S, -1.1, 1.9, 0.6, 2.15, main); strip(g, S, Q, -1.1, 1.86, 0.2, 1.86, C.dark); strip(g, Q, S, -1.1, 1.62, -1.1, 1.92, alt);
      for (const q of [A, mid, B]) g.cyl(pathAt(q, -1.0, 0), 0.07, 1.7, 6, alt);
      for (let k = 0; k < 7; k++) fan(at(P, a + 1.15 + k * 1.45 + FW), -0.35, 0, 0.95, E ? -1 : 1, { fig: E ? [0, 7, 3, 7, 1, 0, 7, 3, 0][k] : [13, 8, 13, 10, 13, 12, 13, 9, 13][k], d: -1, rowdy: 1.25 }); }
    // fans: people like the players, the same size wherever they sit
    for (let k = 0; k < F.rows; k++) { let d = r() * 0.8 + (k ? 0 : 0.4); while (d < L - 0.4) { const q = at(P, d), s = 0.94 + r() * 0.08; if (r() > 0.045) fan(q, k * F.tread + 0.62 + r() * 0.12, F.y0 + k * F.rise, s, r() < (q.t < 0 ? 0.55 : 0.88) ? (E ? -1 : 1) : 0, { shade: k > 7 ? 0.86 : 1 }); d += s * 0.92 * (0.94 + r() * 0.14); } }
    for (let k = 0; k < D.rows; k++) { let d = T0 + FW + 0.6 + r(); while (d < T1 + FW - 0.4) { const q = at(P, d), s = 0.96 + r() * 0.1; if (r() > 0.05) fan(q, D.off + 0.62 + k * D.tread, D.y0 + k * D.rise, s, r() < 0.9 ? (E ? -1 : 1) : 0, { shade: 0.94 - k * 0.02 }); d += s * 0.94 * (0.94 + r() * 0.14); } }
    // painted banners on the upper-deck front, flags in the seats
    let bi = E ? 0 : 8; for (let t = T0 + 2.6; t < T1 - 7.6; t += 9.6) { const A = at(P, t + FW), B = at(P, t + 7.6 + FW), [a, b] = ord(A, B); strip(bn, a, b, D.off - 0.14, D.y0 - 1.45, D.off - 0.14, D.y0 + 0.62, [1, 1, 1, 1], bannerUV(bi)); bi = E ? (bi + 1) % 8 : 8 + (bi - 7) % 8; }
    for (let t = 1, k = 0; t < TE - 2; t += 7.4, k++) { const q = at(P, t + FW), rw = 5 + (k % 3); flags.push([...pathAt(q, rw * F.tread + 0.5, F.y0 + rw * F.rise), 1.45, r(), sx, k % 4, Math.atan2(q.n[0], -q.n[2])]); }
    // corner tower between the foul seats and the outfield: hides the seam, carries the team colours
    { const tc = TE + 3.4, c = [sx * (tc + 4.6) * S45, 0, (-tc + 4.6) * S45], rot = sx * -PI / 4; if (D0.corner) D0.corner(g, c, rot, E, main, alt, C); else { g.box(vadd(c, [0, 7.6, 0]), [5.6, 7.6, 3.2], C.wall, rot); g.box(vadd(c, [0, 15.6, 0]), [6.2, 0.55, 3.8], main, rot); g.box(vadd(c, [0, 1.8, 0]), [5.7, 0.35, 3.3], main, rot);
      for (let k = -3; k <= 3; k++) { const o = rotY([k * 1.8, 16.7, 3.2], rot); g.box(vadd(c, o), [0.56, 0.6, 0.45], k % 2 ? alt : main, rot); } }
      const fr = rotY([0, 0, 1], rot), rt = rotY([1, 0, 0], rot), o = vmad(c, fr, 3.25); const W2 = 4.3, y0 = 4.4; const uv = E ? [[0.0, 0.245], [0.5, 0.245], [0.5, 0.005], [0.0, 0.005]] : [[0.5, 0.245], [1, 0.245], [1, 0.005], [0.5, 0.005]]; ST.crest = ST.crest || new Geo();
      ST.crest.quad(vadd(vmad(o, rt, -W2), [0, y0 + 2.6, 0]), vadd(vmad(o, rt, W2), [0, y0 + 2.6, 0]), vadd(vmad(o, rt, W2), [0, y0 + 6.9, 0]), vadd(vmad(o, rt, -W2), [0, y0 + 6.9, 0]), [1, 1, 1, 1], uv);
      for (const s of [-1, 1]) flags.push([...vadd(c, rotY([s * 4.1, 16.0, 0], rot)), 2.4, r(), sx, s > 0 ? 0 : 1, -rot]); }
  }
  // ---- outfield bleachers
  {
    const P = arcPath(64), O = PROF.out, L = P[P.length - 1].d;
    for (let i = 0; i < P.length - 1; i++) {
      const A = P[i], B = P[i + 1], m = (A.ang + B.ang) / 2, c = m < -0.06 ? C.E : m > 0.06 ? C.W : C.mid;
      strip(g, A, B, 0, 0, 0, O.y0, C.back);
      for (let k = 0; k < O.rows; k++) { const y = O.y0 + k * O.rise; strip(g, A, B, k * O.tread, y, (k + 1) * O.tread, y, k % 2 ? c : vscale(c, 0.8).concat([1])); strip(g, A, B, (k + 1) * O.tread, y, (k + 1) * O.tread, y + O.rise, C.step); }
      const top = O.y0 + O.rows * O.rise, o = O.rows * O.tread, u = [A.d, B.d].map(v => v / 60);
      strip(g, A, B, o, top, o, top + 0.35, C.wall); strip(led, A, B, o - 0.02, top + 0.35, o - 0.02, top + 2.15, [1, 1, 1, 1], [[u[0], 1], [u[1], 1], [u[1], 0], [u[0], 0]]); strip(g, A, B, o, top + 2.15, o, top + 2.5, gold); strip(g, A, B, o, top + 2.5, o + 0.9, top + 2.5, gold);
    }
    for (let k = 0; k < O.rows; k++) { let d = r() * 1.5; while (d < L) { const q = at(P, d), s = 0.98 + r() * 0.1; if (r() > 0.04) fan(q, k * O.tread + 0.5, O.y0 + k * O.rise, s, r() < 0.82 ? (q.ang < 0 ? -1 : 1) : 0, { d: 100 + k * O.tread }); d += s * 0.94 * (0.94 + r() * 0.14); } }
    for (let k = 0; k < 13; k++) { const q = at(P, 4 + k * (L - 8) / 12), rw = 1 + (k * 3) % 6; flags.push([...pathAt(q, rw * O.tread + 0.25, O.y0 + rw * O.rise), 1.7, r(), q.ang < 0 ? -1 : 1, k % 4, q.ang]); }
    // sheets hung over the front rail of the bleachers, above the wall
    for (const [k, a] of [[5, -0.62], [3, -0.38], [0, -0.14], [8, 0.14], [9, 0.38], [15, 0.62]]) { const w = 0.066, Q = [a - w, a + w].map(x => { const rr = fenceR(x) + 0.95; return { p: [Math.sin(x) * rr, 0, -Math.cos(x) * rr], n: [Math.sin(x), 0, -Math.cos(x)] }; }); strip(bn, Q[0], Q[1], 0, O.y0 + 0.02, 0, O.y0 + 1.75, [1, 1, 1, 1], bannerUV(k)); }
  }
  ST.meshes.push({ mesh: g.build(), tex: R.white, emis: 0.24 });
  LED.mode = ''; ledTexture('play'); ST.led = { mesh: led.build(), tex: LED.tex, emis: 0.92, led: true }; ST.meshes.push(ST.led);
  ST.meshes.push({ mesh: bn.build(), tex: bannerAtlas(D0.banners || BANNERS), emis: 0.55 });
  buildFlags(flags);
  ST.meshes.push({ mesh: ST.crest.build(), tex: FLAGS.tex, emis: 0.5 }); ST.crest = null;
  buildCrowd(seats);
  ST.seats = seats.length;
}

// ---------- the town, the fair and the sky ----------
Geo.prototype.ball = function (c, rr, col, A = 10, B = 7, y0 = -1) { // ellipsoid with smooth normals; y0 > -1 cuts the bottom flat
  const r = typeof rr === 'number' ? [rr, rr, rr] : rr, base = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const p = j / B * PI, a = i / A * TAU, n = [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)], y = Math.max(y0, n[1]); base.push(this.v([c[0] + n[0] * r[0], c[1] + y * r[1], c[2] + n[2] * r[2]], vnorm([n[0] / r[0], n[1] / r[1], n[2] / r[2]]), [0, 0], col)); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = base[j * (A + 1) + i], b = base[(j + 1) * (A + 1) + i], c2 = base[j * (A + 1) + i + 1], d = base[(j + 1) * (A + 1) + i + 1]; this.idx.push(a, c2, b, c2, d, b); }
};
function townTexture() { // one repeat = one window bay
  const cv = mkCanvas(64, 64), g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 58, 64, 6);
  g.fillStyle = '#4a5a7a'; g.fillRect(13, 13, 38, 34); g.fillStyle = '#9ad8ff'; g.fillRect(17, 17, 30, 26); g.fillStyle = '#d8f2ff'; g.beginPath(); g.moveTo(17, 43); g.lineTo(33, 17); g.lineTo(41, 17); g.lineTo(25, 43); g.fill(); g.fillStyle = '#4a5a7a'; g.fillRect(30, 17, 3, 26);
  return glTexture(cv, 0, 0, { mips: true, repeat: true });
}
const SIGNS = [['珍珠奶茶', '#fff', '#c8327a'], ['夜市', '#ffe14a', '#c8261c'], ['熱血高校', '#1c3a8a', '#fff'], ['雞排', '#ff8a1e', '#fff'], ['神明保險', '#2a8a4a', '#fff'], ['大眾澡堂', '#2a6ad8', '#fff'], ['拳擊館', '#1c1c2a', '#ffd23c'], ['麵', '#fff4d6', '#d8261c']];
function signAtlas() {
  const cv = mkCanvas(512, 512), g = cv.getContext('2d');
  SIGNS.forEach(([t, bg, fg], i) => { const x = (i >> 2) * 256, y = (i & 3) * 128; g.fillStyle = bg; g.fillRect(x, y, 256, 128); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(x + 9, y + 9, 238, 110); g.fillStyle = fg; g.font = '900 76px "HB Pop", "HB Round", "PingFang TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, y + 68, 212); });
  return glTexture(cv, 0, 0, { mips: true });
}
// a moving thing: geo, and fn(t) -> its matrix, in real metres
const mover = (geo, fn, o = {}) => ST.movers.push(Object.assign({ mesh: geo.mesh || (geo.mesh = geo.build()), tex: R.white, emis: 0.4, fn, tint: [1, 1, 1] }, o));
const moverM = (p, yaw, roll, s = 1) => { const c = Math.cos(yaw), n = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll); return new Float32Array([c * cr * s, sr * s, -n * cr * s, 0, -c * sr * s, cr * s, n * sr * s, 0, n * s, 0, c * s, 0, p[0], p[1], p[2], 1]); };
function buildTown() {
  const g = new Geo(), roof = new Geo(), sg = new Geo(), r = makeRng(31);
  const pal = [[1, 0.86, 0.7, 1], [1, 0.72, 0.62, 1], [0.72, 0.88, 1, 1], [1, 0.95, 0.72, 1], [0.78, 0.94, 0.78, 1], [0.92, 0.8, 1, 1], [1, 1, 1, 1]], rf = [[0.88, 0.32, 0.26, 1], [0.24, 0.5, 0.85, 1], [0.3, 0.68, 0.45, 1], [0.95, 0.62, 0.2, 1], [0.55, 0.38, 0.7, 1]];
  let si = 0;
  const face = (F, w, y, h, z, i) => { const x = (i >> 2) * 0.5, v = (i & 3) / 4; sg.quad(F.at([-w, y - h, z]), F.at([w, y - h, z]), F.at([w, y + h, z]), F.at([-w, y + h, z]), [1, 1, 1, 1], [[x, v + 0.25], [x + 0.5, v + 0.25], [x + 0.5, v], [x, v]]); };
  for (const sd of [-1, 1]) for (let a = 0.47; a < 1.62; a += 0.062 + r() * 0.03) {
    const back = r() < 0.4, F = lmFrame(sd * a, (back ? 246 : 196) + r() * 22 + (a > 1 ? 14 : 0)), w = 5.5 + r() * 4.5, h = (back ? 30 : 17) + r() * 20 + (a > 1 ? 9 : 0), c = pal[Math.floor(r() * pal.length)], q = rf[Math.floor(r() * rf.length)];
    g.box(F.at([0, h / 2, 0]), [w, h / 2, 5], c, F.rot, 1 / 4.2);
    if (r() < 0.45) { roof.quad(F.at([-w - 0.8, h, 5.8]), F.at([w + 0.8, h, 5.8]), F.at([w * 0.7, h + 4.5, 0]), F.at([-w * 0.7, h + 4.5, 0]), q); geoTri(roof, F.at([w + 0.8, h, 5.8]), F.at([w + 0.8, h, -5.8]), F.at([w * 0.7, h + 4.5, 0]), q); geoTri(roof, F.at([-w - 0.8, h, -5.8]), F.at([-w - 0.8, h, 5.8]), F.at([-w * 0.7, h + 4.5, 0]), q); }
    else { roof.box(F.at([0, h + 0.4, 0]), [w + 0.5, 0.5, 5.5], q, F.rot); if (r() < 0.75 && !back) { for (const x of [-1, 1]) roof.box(F.at([x * w * 0.55, h + 1.6, 3]), [0.2, 0.9, 0.2], [0.35, 0.33, 0.42, 1], F.rot); face(F, Math.min(w, 7), h + 4.6, Math.min(w, 7) * 0.5, 3.3, si % 8); roof.box(F.at([0, h + 4.6, 3]), [Math.min(w, 7) + 0.3, Math.min(w, 7) * 0.5 + 0.3, 0.2], [0.35, 0.33, 0.42, 1], F.rot); si++; } else roof.cyl(F.at([w * 0.3, h + 0.8, 0]), 1.7, 3, 8, [0.86, 0.6, 0.4, 1], 1.7); }
  }
  // the fighting school: clock tower and a long wing
  { const F = lmFrame(-0.56, 186), w = 17; g.box(F.at([0, 13, 0]), [w, 13, 5], [1, 0.96, 0.86, 1], F.rot, 1 / 4.2); roof.box(F.at([0, 26.5, 0]), [w + 0.6, 0.6, 5.6], [0.85, 0.3, 0.24, 1], F.rot); g.box(F.at([0, 17, 1]), [4.4, 17, 5.4], [1, 0.96, 0.86, 1], F.rot, 1 / 4.2); roof.box(F.at([0, 34.4, 1]), [5, 0.6, 6], [0.85, 0.3, 0.24, 1], F.rot);
    const c = F.at([0, 30, 6.5]); for (let i = 0; i < 20; i++) { const a0 = i / 20 * TAU, a1 = (i + 1) / 20 * TAU, p = (a, k, z) => vadd(c, rotY([Math.cos(a) * k, Math.sin(a) * k, z], F.rot)); geoTri(roof, p(0, 0, 0), p(a0, 3.1, 0), p(a1, 3.1, 0), [0.3, 0.26, 0.36, 1]); geoTri(roof, p(0, 0, 0.1), p(a0, 2.6, 0.1), p(a1, 2.6, 0.1), [1, 1, 1, 1]); }
    roof.box(vadd(c, rotY([0, 0.9, 0.25], F.rot)), [0.18, 1, 0.05], [0.2, 0.16, 0.25, 1], F.rot); roof.box(vadd(c, rotY([0.7, 0, 0.25], F.rot)), [0.8, 0.18, 0.05], [0.2, 0.16, 0.25, 1], F.rot); face(F, 7, 22.5, 3.5, 6.45, 2); }
  // trees: round heads all along the back of the bleachers and on the slopes
  for (let i = 0; i < 80; i++) { const sd = i % 2 ? 1 : -1, a = sd * (0.44 + r() * 1.2), d = 158 + r() * 22, x = Math.sin(a) * d, z = -Math.cos(a) * d, h = 13 + r() * 7, k = 4 + r() * 2.4, c = [[0.36, 0.74, 0.34, 1], [0.28, 0.64, 0.36, 1], [0.52, 0.82, 0.34, 1]][i % 3]; if (Math.abs(a) > 0.78 && d < 170) continue; roof.cyl([x, 0, z], 0.7, h, 6, [0.56, 0.38, 0.26, 1], 0.5); roof.ball([x, h + k * 0.5, z], [k, k * 0.95, k], c, 9, 6); roof.ball([x + k * 0.5, h - k * 0.1, z + 1], [k * 0.7, k * 0.65, k * 0.7], c, 8, 5); }
  ST.meshes.push({ mesh: g.build(), tex: townTexture(), emis: 0.42, far: 1 }); ST.meshes.push({ mesh: roof.build(), tex: R.white, emis: 0.34, far: 1 }); ST.meshes.push({ mesh: sg.build(), tex: signAtlas(), emis: 0.75, far: 1 });
  const mv = mover, M = moverM;
  { // big wheel
    const F = lmFrame(0.585, 200), H = 33, RR = 24, w = new Geo(), stand = new Geo(), K = 12, cab = new Geo();
    for (const z of [-1.4, 1.4]) { for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, b = (i + 1) / 36 * TAU; geoBeam(w, [Math.cos(a) * RR, Math.sin(a) * RR, z], [Math.cos(b) * RR, Math.sin(b) * RR, z], 0.45, i % 2 ? [1, 0.36, 0.34, 1] : [1, 0.98, 0.94, 1]); } for (let i = 0; i < K; i++) { const a = i / K * TAU; geoBeam(w, [0, 0, z], [Math.cos(a) * RR, Math.sin(a) * RR, z], 0.2, [1, 0.94, 0.8, 1]); } }
    w.ball([0, 0, 0], [2.4, 2.4, 2.4], [1, 0.8, 0.28, 1]);
    for (const x of [-1, 1]) for (const z of [-3, 3]) geoBeam(stand, F.at([x * 13, 0, z]), F.at([0, H, z]), 0.7, [0.35, 0.55, 0.9, 1]);
    cab.ball([0, -1.5, 0], [2, 2, 2], [1, 1, 1, 1], 10, 7); cab.cyl([0, -0.2, 0], 2.15, 0.9, 10, [1, 0.98, 0.9, 1], 0.4);
    ST.meshes.push({ mesh: stand.build(), tex: R.white, emis: 0.4, far: 1 });
    const c = F.at([0, H, 0]); mv(w, t => M(c, F.rot, t * 0.09));
    const cm = cab.build(), cols = [[1, 0.4, 0.36], [1, 0.76, 0.25], [0.4, 0.8, 0.45], [0.36, 0.66, 1], [0.76, 0.5, 0.95], [1, 0.55, 0.76]];
    for (let i = 0; i < K; i++) ST.movers.push({ mesh: cm, tex: R.white, emis: 0.45, tint: cols[i % 6], fn: t => { const a = t * 0.09 + i / K * TAU; return M(vadd(c, rotY([Math.cos(a) * RR, Math.sin(a) * RR, 0], F.rot)), F.rot, Math.sin(t * 1.4 + i) * 0.08); } });
  }
  { // blimp with a painted belly
    const b = new Geo(), t2 = new Geo(); b.ball([0, 0, 0], [15, 5.2, 5.2], [1, 0.98, 0.94, 1], 20, 12); b.ball([0, 0, 0], [10.2, 5.32, 5.32], [0.95, 0.3, 0.25, 1], 20, 12); b.box([0, -5.6, 0], [3.2, 1, 1.2], [0.3, 0.4, 0.7, 1]); for (const q of [[0, 1], [0, -1], [1, 0], [-1, 0]]) b.box([-13, q[0] * 3.6, q[1] * 3.6], [2.4, q[0] ? 2 : 0.25, q[1] ? 2 : 0.25], [1, 0.78, 0.24, 1]);
    const cv = mkCanvas(512, 128), g2 = cv.getContext('2d'); g2.clearRect(0, 0, 512, 128); g2.font = '900 92px "HB Pop", "HB Round", "PingFang TC", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.lineWidth = 14; g2.strokeStyle = '#7a1420'; g2.strokeText('熱血轉播', 256, 66); g2.fillStyle = '#ffe14a'; g2.fillText('熱血轉播', 256, 66);
    for (const s of [-1, 1]) t2.quad([-7.6 * s, -1.9, 5.5 * s], [7.6 * s, -1.9, 5.5 * s], [7.6 * s, 1.9, 5.5 * s], [-7.6 * s, 1.9, 5.5 * s], [1, 1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
    const P = t => { const a = t * 0.045 + 0.4; return [[Math.sin(a) * 78, 62 + Math.sin(t * 0.5) * 1.6, -176 - Math.cos(a) * 26], Math.cos(a) >= 0 ? 0.1 * Math.sin(a) : PI + 0.1 * Math.sin(a)]; };
    skyTarget([[b, { emis: 0.45 }], [t2, { tex: glTexture(cv, 0, 0, { mips: true }), emis: 0.8 }]], { path: P, word: '噗——！', sfx: 'balloon', title: '飛船中彈', line: '全壘打打中了轉播飛船，飛船漏氣亂飛！', // it farts its way down behind the stands, and is back a couple of half innings later
      hurt(u, p, y) { if (u > 6) return M([0, -200, 0], 0, 0); const q = [p[0] + Math.sin(u * 3.4) * 26 * Math.min(1, u), p[1] + 8 * u - 5.2 * u * u + Math.sin(u * 7) * 3, p[2] - u * 8], Q = farP(q); if (Math.random() < 0.8) FX.emit({ x: Q[0] + gauss(), y: Q[1] + gauss(), z: Q[2] + 2.5, life: 1.2, size: 2.3, grow: 1.5, r: 0.95, g: 0.93, b: 0.9, a: 0.6, soft: true, dust: true, fa: true }); return M(q, y + Math.sin(u * 3) * 0.8, u * 4.2, 1 - u * 0.09); } });
  }
  // hot-air balloons
  [[-0.72, 210, 58, [1, 0.42, 0.36], [1, 0.88, 0.4]], [0.36, 236, 78, [0.4, 0.66, 1], [1, 1, 1]], [0.95, 190, 60, [0.55, 0.85, 0.5], [1, 0.95, 0.55]], [-1.25, 170, 62, [0.95, 0.55, 0.8], [1, 0.95, 0.9]], [-0.1, 262, 92, [1, 0.7, 0.28], [0.95, 0.35, 0.3]]].forEach(([a, d, y, c1, c2], i) => {
    const b = new Geo(), N = 12, prof = [[-9, 1.6], [-6.5, 3.4], [-3, 6.2], [1, 7.8], [5, 7.3], [8, 4.6], [9.4, 0.05]];
    for (let k = 0; k < N; k++) { const q0 = k / N * TAU, q1 = (k + 1) / N * TAU, col = (k % 2 ? c1 : c2).concat([1]); for (let j = 0; j < prof.length - 1; j++) { const [y0, r0] = prof[j], [y1, r1] = prof[j + 1]; b.quad([Math.cos(q1) * r0, y0, Math.sin(q1) * r0], [Math.cos(q0) * r0, y0, Math.sin(q0) * r0], [Math.cos(q0) * r1, y1, Math.sin(q0) * r1], [Math.cos(q1) * r1, y1, Math.sin(q1) * r1], col); } }
    b.box([0, -12.4, 0], [1.3, 1, 1.3], [0.7, 0.46, 0.26, 1]); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) geoBeam(b, [x * 1.2, -11.4, z * 1.2], [x * 1.4, -8.9, z * 1.4], 0.07, [0.4, 0.3, 0.3, 1]);
    const c = [Math.sin(a) * d, y, -Math.cos(a) * d]; mv(b, t => M([c[0] + Math.sin(t * 0.11 + i) * 6, c[1] + Math.sin(t * 0.37 + i * 2) * 2.4, c[2]], t * 0.06 + i, Math.sin(t * 0.5 + i) * 0.03));
  });
  // two palaces riding on clouds: 天宮 on the left, Olympus on the right
  for (const s of [-1, 1]) {
    const b = new Geo(), W = [1, 1, 1, 1], S2 = [0.86, 0.92, 1, 1], rr = makeRng(9 + s);
    for (let k = 0; k < 13; k++) { const x = (k - 6) * 4.6, q = 6.6 - Math.abs(k - 6) * 0.55 + rr() * 1.6; b.ball([x, -1 + rr() * 1.5, (rr() - 0.5) * 9], [q, q * 0.72, q], k % 3 ? W : S2, 10, 7, -0.55); }
    if (s < 0) { const F = { at: p => p, rot: 0 }; b.box([0, 5.4, 0], [15, 1, 5], [1, 0.95, 0.84, 1]); b.box([0, 10, 0], [11, 3.8, 3.6], [0.93, 0.26, 0.2, 1]); for (let i = -4; i <= 4; i++) b.cyl([i * 2.6, 6.4, 4], 0.5, 7.4, 7, [1, 0.8, 0.3, 1]); let t = geoRoof(b, F, 13.8, 14.5, 6, [1, 0.72, 0.18, 1], [0.93, 0.26, 0.2, 1]); b.box([0, t + 2, 0], [6, 2.2, 2.6], [0.93, 0.26, 0.2, 1]); t = geoRoof(b, F, t + 4.2, 9, 4.4, [1, 0.72, 0.18, 1], [0.93, 0.26, 0.2, 1]); b.ball([0, t + 1.4, 0], 1.1, [1, 0.9, 0.4, 1]); }
    else { b.box([0, 5.4, 0], [15, 1, 5], [1, 1, 1, 1]); b.box([0, 11, -1], [11, 4.6, 3], [0.8, 0.9, 1, 1]); for (let i = -4; i <= 4; i++) b.cyl([i * 3, 6.4, 4], 0.75, 9.4, 8, [1, 1, 1, 1], 0.62); b.box([0, 16.4, 0.5], [14, 0.9, 5.2], [1, 0.82, 0.32, 1]); for (const z of [5.7, -4.7]) geoTri(b, [-14.6, 17.3, z], [14.6, 17.3, z], [0, 23, z], [1, 1, 1, 1]); b.quad([-14.6, 17.3, 5.7], [0, 23, 5.7], [0, 23, -4.7], [-14.6, 17.3, -4.7], [0.24, 0.5, 0.95, 1]); b.quad([14.6, 17.3, -4.7], [0, 23, -4.7], [0, 23, 5.7], [14.6, 17.3, 5.7], [0.24, 0.5, 0.95, 1]); b.ball([0, 24.6, 0], 1.6, [1, 0.88, 0.4, 1]); }
    const a = s * 0.175, d = 300, c = [Math.sin(a) * d, 122, -Math.cos(a) * d]; mv(b, t => M([c[0], c[1] + Math.sin(t * 0.3 + s) * 1.8, c[2]], -a, 0, 1.15), { emis: 0.55 });
  }
}
// something big that floats behind the fence and may be hit by a home run (ST.blimp). o.path(t) = [place in metres, yaw]; o.hurt(u, p, yaw) = its matrix, u seconds after the hit (null: back to normal)
function skyTarget(geos, o) {
  ST.blimp = Object.assign({ hit: 0, P: t => { const [p, y] = o.path(t); return [farP(p), y]; } }, o); const T = ST.blimp;
  const fn = t => { const h = T.hit; if (h) { const [p, y] = o.path(h), m = o.hurt(t - h, p, y); if (m) return m; } const [p, y] = o.path(t); return moverM(p, y, o.roll ? o.roll(t) : 0); };
  for (const [g, e] of geos) mover(g, fn, e);
}
function drawMovers(pr) {
  if (!ST.movers) return; const gl = R.gl, u = pr.u;
  for (const m of ST.movers) { const M = m.fn(R.time); for (let i = 0; i < 15; i++) if (i % 4 < 3) M[i] *= MTR; M[13] += FAR_M[13]; gl.uniformMatrix4fv(u.uM, false, M); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform4f(u.uTint, m.tint[0], m.tint[1], m.tint[2], 1); gl.uniform1f(u.uEmis, m.emis); glDrawMesh(m.mesh); }
  gl.uniformMatrix4fv(u.uM, false, m4()); gl.uniform4f(u.uTint, 1, 1, 1, 1);
}
