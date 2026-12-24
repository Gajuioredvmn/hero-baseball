// ===== parks.js : the ball parks. Each one has its own ground, sky, stands, people, boards, music and tricks =====
// A park is a table of pieces; anything it leaves out is taken from the first one. See buildPark() in stadium.js.
const PARKS = {};
const parkDef = (id, o) => { const U = PARKS.union || {}; PARKS[id] = Object.assign({}, U, { play: null, fx: null, once: null, draw: null, pole: null, eave: null, corner: null, fans: null, banners: null, ground: null, sky: null, w8: null, thing: null }, o, { id }); PARKS[id].wall = Object.assign({}, WALLART, o.wall); PARKS[id].board = Object.assign({}, U.board, o.board); PARKS[id].post = Object.assign({}, U.post, o.post); PARKS[id].env = Object.assign({}, U.env, o.env); PARKS[id].phys = Object.assign({ grav: 1, drag: 1, lift: 1, roll: 1, run: 1, jump: 1 }, o.phys); return PARKS[id]; };
parkDef('union', {
  name: '神仙聯合球場', short: '聯合球場', tag: '最普通的一座',
  wall: {}, seat: {}, lamp: 1, tone: [1, 1, 1],
  env: { sunDir: vnorm([-0.4, 0.8, 0.45]), sunCol: [0.42, 0.39, 0.32], sky: [0.66, 0.68, 0.74], gnd: [0.50, 0.50, 0.56], fogCol: [0.68, 0.86, 0.98], fog: [90, 450] },
  post: { gain: [1, 1, 1], sat: 1.06, bloom: 0.3 },
  dust: { dirt: [0.97, 0.86, 0.68], turf: [0.86, 0.9, 0.72], wet: [0.55, 0.42, 0.3] },
  board: { title: '英雄棒球大戰', trim: [1, 0.78, 0.26, 1], frame: [0.16, 0.2, 0.46, 1], leg: [0.72, 0.76, 0.9, 1], bg: ['#1a2358', '#212c6c'], bar: ['#ffd23c', '#e8301f'], crown: null },
  led: LED,
  far() { buildLandmarks(); buildTown(); },
});

const PARK = {
  tune() { return SND_LEN['p_' + this.id] ? 'p_' + this.id : 'def'; }, // what the band plays while you are in the field
  id: null, def: PARKS.union, ground: null, sky: null, bin: null, progs: {},
  free(bin) { const gl = R.gl; for (const [k, o] of bin || []) gl['delete' + k](o); },
  load(id) {
    const D = PARKS[id] || PARKS.union; if (this.id === D.id) return; const cp = o => JSON.parse(JSON.stringify(o));
    this.free(this.bin); this.bin = null; this.id = D.id; this.def = D;
    const q = this.progs[D.id] || (this.progs[D.id] = { g: groundProgram(D.ground), s: skyProgram(D.sky) }); this.ground = q.g; this.sky = q.s;
    FANS.use(D.fans); for (const k in PROPS) if (k.startsWith('fan:')) delete PROPS[k];
    R.env = cp(D.env); R.envBase = cp(D.env); R.envTone = D.tone; POST.baseGain = D.post.gain.slice(); POST.gain = D.post.gain.slice(); POST.baseSat = POST.sat = D.post.sat; POST.bloom = D.post.bloom; POST.wob = D.post.wob || null; POST.void = D.void || null; R.gloom = 0;
    R.bin = []; try { buildPark(D); } finally { this.bin = R.bin; R.bin = null; }
  },
};

// ---------- shapes the parks are built from (into a Geo) ----------
// round tube from a to b
function geoTube(g, a, b, r1, r2, col, N = 7, col2) {
  const d = vnorm(vsub(b, a)), s = vnorm(vcross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = vcross(d, s), A = [], B = [];
  for (let i = 0; i <= N; i++) { const q = i / N * TAU, n = vadd(vscale(s, Math.cos(q)), vscale(t, Math.sin(q))); A.push(g.v(vmad(a, n, r1), n, [0, 0], col)); B.push(g.v(vmad(b, n, r2), n, [0, 0], col2 || col)); }
  for (let i = 0; i < N; i++) g.idx.push(A[i], B[i], A[i + 1], A[i + 1], B[i], B[i + 1]);
}
// a bent tube through a list of points, with balls at the joints
function geoRope(g, pts, r1, r2, col, N = 7) { const n = pts.length - 1, r = i => lerp(r1, r2, i / n); for (let i = 0; i < n; i++) { geoTube(g, pts[i], pts[i + 1], r(i), r(i + 1), col, N); if (i) g.ball(pts[i], r(i), col, N, 5); } g.ball(pts[n], r(n), col, N, 5); g.ball(pts[0], r(0), col, N, 5); }
// branching coral
function geoCoral(g, p, h, r, col, rnd, lv = 0, dir = [0, 1, 0], tip) {
  const q = vmad(p, dir, h), c = col; geoTube(g, p, q, r, r * 0.78, c, 5); g.ball(q, r * 0.84, lv > 1 ? tip || c : c, 5, 3); if (lv > 1 || h < 0.6) return;
  const n = lv ? 2 : 3, a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rnd() * 0.7, k = 0.62 + rnd() * 0.35, e = vnorm(vadd(dir, [Math.cos(a) * k, 0.25, Math.sin(a) * k])); geoCoral(g, vmad(p, dir, h * (0.55 + rnd() * 0.4)), h * (0.6 + rnd() * 0.2), r * 0.68, c, rnd, lv + 1, e, tip); }
}
// a heap of round boulders
function geoRocks(g, c, w, h, col, rnd, n = 9, dk) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * w * 0.72, k = w * (0.24 + rnd() * 0.2) * (1.2 - d / w * 0.5); g.ball([c[0] + Math.cos(a) * d, c[1] + h * 0.3 * (1 - d / w) - k * 0.1, c[2] + Math.sin(a) * d * 0.7], [k, k * (0.55 + 0.6 * h / w) * (1.15 - d / w * 0.6), k * 0.9], i % 3 ? col : dk || vscale(col, 0.86).concat([1]), 8, 5); } g.ball([c[0], c[1] - h * 0.1, c[2]], [w * 0.8, h * 0.95, w * 0.6], col, 12, 7); }
// flat star, facing z
function geoStar(g, c, R1, R2, col, n = 5, rot = 0, F) { const at = (a, r, z) => { const p = [Math.cos(a) * r, Math.sin(a) * r, z]; return F ? vadd(c, rotY(p, F.rot)) : vadd(c, p); }; for (let i = 0; i < n * 2; i++) { const a0 = rot + PI / 2 + i * PI / n, a1 = a0 + PI / n, r0 = i % 2 ? R2 : R1, r1 = i % 2 ? R1 : R2; geoTri(g, at(0, 0, R2 * 0.35), at(a0, r0, 0), at(a1, r1, 0), col); } }
// text painted on a board: [text, background, colour]
function parkSign(F, c, w, h, txt, bg, fg, px = 60) { const g = new Geo(), W = 512, H = Math.max(32, Math.round(512 * h / w)), [x, y, z] = c; g.quad(F.at([x - w / 2, y - h / 2, z]), F.at([x + w / 2, y - h / 2, z]), F.at([x + w / 2, y + h / 2, z]), F.at([x - w / 2, y + h / 2, z]), [1, 1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]); const cv = mkCanvas(W, H), t = cv.getContext('2d'); t.fillStyle = bg; t.fillRect(0, 0, W, H); t.strokeStyle = fg; t.lineWidth = 9; t.strokeRect(9, 9, W - 18, H - 18); t.fillStyle = fg; t.font = `900 ${px}px "HB Pop", "HB Round", "PingFang TC", sans-serif`; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(txt, W / 2, H / 2 + 3, W - 50); ST.meshes.push({ mesh: g.build(), tex: glTexture(cv, 0, 0, { mips: true }), emis: 0.8, far: 1 }); }
const farMesh = (g, emis, tex) => ST.meshes.push({ mesh: g.build(), tex: tex || R.white, emis, far: 1 });
const rgb8 = (r, g, b) => [r / 255, g / 255, b / 255, 1];
// ---------- people in fancy dress: pieces for the fans of a park. h = middle of the head, p = pose ----------
const HANDSAT = p => p === 0 ? [[-0.13, 0.4, 0.2], [0.13, 0.4, 0.2]] : p === 1 ? [[-0.05, 0.68, 0.33], [0.05, 0.68, 0.33]] : p === 2 ? [[-0.4, 1.28, 0.06], [0.4, 1.28, 0.06]] : p === 3 ? [[-0.4, 1.44, 0.02], [0.27, 1.0, 0.36]] : [[-0.27, 1.1, 0.12], [0.27, 1.1, 0.12]];
const FQ = { // small helpers relative to the head
  b: (h, x, y, z, r, c) => SB([h[0] + x, h[1] + y, h[2] + z], r, c),
  c: (h, a, b, r1, r2, c) => SC([h[0] + a[0], h[1] + a[1], h[2] + a[2]], [h[0] + b[0], h[1] + b[1], h[2] + b[2]], r1, r2, c),
  l: (h, y, prof, n = 14) => tpLathe([h[0], h[1] + y, h[2]], [0, 1, 0], prof, n),
};
