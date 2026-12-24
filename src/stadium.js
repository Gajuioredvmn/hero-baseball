// ===== stadium.js : field, stands, crowd, sky, lights =====
// ---- how big the park is ----
// MTR = world units to one metre of a real ball park. People stand 1.4 units tall in every single view, so a base path is about
// seven and a half of them long: a compact park for big-headed players. Distances and speeds given in real metres are multiplied by MTR where
// they are used; whatever people touch (bags, mound, walls, seats) is sized to the people.
const MTR = 0.38;
const BX = 19.4 * MTR, MZ = 18.44 * MTR;
const FIELD = {
  base1: [BX, 0, -BX], base2: [0, 0, -2 * BX], base3: [-BX, 0, -BX], home: [0, 0, 0],
  rubber: [0, 0, -MZ], moundH: 0.2, moundR: 1.8, homeR: 2.7, bagR: 1.7, lane: 0.6, arc: 28.5 * MTR, track: 2.5, foul: 7.2,
  fenceH: 2.5,
};
const FAR_M = new Float32Array([MTR, 0, 0, 0, 0, MTR, 0, 0, 0, 0, MTR, 0, 0, 1.4, 0, 1]); // the town, the landmarks and the sky things are built in real metres
const farP = p => [p[0] * MTR, p[1] * MTR + 1.4, p[2] * MTR];
FIELD.bases = [FIELD.home, FIELD.base1, FIELD.base2, FIELD.base3];
const FENCE = [95, 23]; // metres down the lines, and how much deeper it is in the middle
const fenceR = ang => (FENCE[0] + FENCE[1] * Math.cos(2 * ang)) * MTR; // ang: radians from CF line, |ang|<=45deg
const fieldAng = (x, z) => Math.atan2(x, -z);
const isFair = (x, z) => -z >= Math.abs(x);
// boundary of playable ground (front of stands) as distance from home for any angle
function boundaryR(ang) {
  const a = Math.abs(ang);
  if (a <= PI / 4) return fenceR(ang);
  const s = Math.sin(a - PI / 4);
  return Math.min((FIELD.foul - 0.2) / Math.max(s, 1e-3), FENCE[0] * MTR);
}
// same dirt/grass layout as the ground shader (for dust colour)
function groundDirt(x, z) {
  const d = Math.hypot(x, z), fz = -z, ax = Math.abs(x);
  const fair = fz >= ax;
  const s = (x - z) * 0.70710678, t = (-x - z) * 0.70710678;
  const g0 = FIELD.lane, g1 = BX * 1.41421 - FIELD.lane, inGrass = s > g0 && t > g0 && s < g1 && t < g1;
  const dr = Math.hypot(x, z + MZ);
  if (dr < FIELD.arc && fz > ax - 1.3 && !inGrass) return true;
  const seg = (bx, bz) => { const h = clamp((x * bx + z * bz) / (bx * bx + bz * bz), 0, 1); return Math.hypot(x - bx * h, z - bz * h); };
  if (seg(BX, -BX) < FIELD.lane || seg(-BX, -BX) < FIELD.lane) return true;
  if (d < FIELD.homeR || dr < FIELD.moundR) return true;
  if (Math.hypot(x - BX, z + BX) < FIELD.bagR || Math.hypot(x + BX, z + BX) < FIELD.bagR) return true;
  if (fair && d > fenceR(clamp(Math.atan2(x, -z), -PI / 4, PI / 4)) - FIELD.track) return true;
  if (!fair && (ax - fz) * 0.70710678 > FIELD.foul - FIELD.track) return true;
  return false;
}
const moundY = (x, z) => { const d = Math.hypot(x, z + MZ), r = FIELD.moundR * 1.08; return d < r ? FIELD.moundH * smooth(1 - d / r) * 1.15 : 0; };
const groundY = (x, z) => Math.min(moundY(x, z), FIELD.moundH);

const ST = { meshes: [], crowd: null, ground: null, mound: null, sky: null, towers: [], scoreTex: null, scoreCanvas: null, cheer: 0, cheerTarget: 0 };

// what the ground is made of. A park can replace any of these pieces of the shader (all colours before lighting):
// turf(q, band, near, d, fair): the two mown greens; soil(q, track, near, d, dr): the dirt; lip, chalk; over(col, q, D, near, foot, d, wall): last word (glow = light of its own)
const GROUND = {
  head: '',
  turf: `vec3 turf(vec2 q, float band, float near, float d, bool fair){ vec3 col = mix(vec3(0.33,0.66,0.22), vec3(0.45,0.78,0.29), band);
  vec2 tc = floor(q*2.2), tp = fract(q*2.2)-0.5; float tr = h21(tc); // little tufts close to the camera
  if(tr > 0.72){ vec2 o2 = tp - vec2(tr-0.86, fract(tr*7.0)-0.5)*0.7; float bl = min(min(length(vec2(o2.x*5.0+o2.y*1.8, o2.y*1.5)), length(vec2(o2.x*5.0, o2.y*1.2))), length(vec2(o2.x*5.0-o2.y*1.8, o2.y*1.5))); col = mix(col, vec3(0.26,0.56,0.18), (1.0-smoothstep(0.1,0.16,bl))*near*0.8); }
  return col; }`,
  soil: `vec3 soil(vec2 q, bool track, float near, float d, float dr){ vec3 dirt = track ? vec3(0.80,0.55,0.33) : vec3(0.90,0.66,0.42);
  float sp = h21(floor(q*3.0)); vec2 pp = fract(q*3.0)-0.5;
  return mix(dirt, dirt*0.86, (1.0-smoothstep(0.06,0.12,length(pp-vec2(sp-0.5,fract(sp*9.0)-0.5)*0.6)*(sp>0.8?1.0:9.0)))*near); }`,
  lip: 'vec3(0.24,0.50,0.16)', chalk: 'vec3(1.0,0.99,0.95)',
  over: 'void over(inout vec3 col, vec2 q, float D, float near, float foot, float d, float wall){}',
};
function groundProgram(o) {
  const n4 = v => v.toFixed(4), SL = BX * 1.41421, K = Object.assign({}, GROUND, o || {}); // numbers for the shader
  return glProgram(`
in vec3 aPos; in vec3 aNor; in vec2 aUV; in vec4 aCol;
uniform mat4 uVP; out vec3 vP; out vec3 vN;
void main(){ vP = aPos; vN = aNor; gl_Position = uVP*vec4(aPos,1.0); }`,
  GLSL_LIGHT + `
in vec3 vP; in vec3 vN; uniform float uPx, uSnow, uTime; out vec4 o; vec3 glow = vec3(0.0);
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float fenceR(float a){ return ${n4(FENCE[0] * MTR)} + ${n4(FENCE[1] * MTR)}*cos(2.0*a); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h); }
float rectLine(vec2 p, vec2 lo, vec2 hi, float w){
  vec2 c = (lo+hi)*0.5, e = (hi-lo)*0.5; vec2 d = abs(p-c) - e;
  float outside = length(max(d,0.0)) + min(max(d.x,d.y),0.0);
  return abs(outside) - w;
}
float box(vec2 p, vec2 c, vec2 e){ vec2 d = abs(p-c)-e; return length(max(d,0.0)) + min(max(d.x,d.y),0.0); }
float noi(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
${K.head}
${K.turf}
${K.soil}
${K.over}
void main(){
  vec2 q = vP.xz; vec2 fw = fwidth(q); float foot = max(max(fw.x, fw.y), 0.004), near = 1.0 - smoothstep(0.03, 0.12, foot);
  float d = length(q), ang = atan(q.x, -q.y), fz = -q.y; bool fair = fz >= abs(q.x);
  float s = (q.x - q.y)*0.70710678, t = (-q.x - q.y)*0.70710678;
  // mown stripes, two flat greens
  float band, bw;
  if(fair && d > ${n4(29 * MTR)}) band = mod(floor(d/3.6) + floor((ang+1.0)*5.0), 2.0);
  else { vec2 r = (vec2(s,t) - ${n4(FIELD.lane)})/${n4((SL - 2 * FIELD.lane) / 6)}; band = mod(floor(r.x)+floor(r.y), 2.0); }
  vec3 col = turf(q, band, near, d, fair);
  // dirt: signed distance, negative inside
  const vec2 B1 = vec2(${n4(BX)},${n4(-BX)}), B3 = vec2(${n4(-BX)},${n4(-BX)});
  float dr = length(q - vec2(0.0,${n4(-MZ)}));
  float inf = max(max(dr - ${n4(FIELD.arc)}, (abs(q.x) - 1.3 - fz)*0.70710678), -box(vec2(s,t), vec2(${n4(SL / 2)}), vec2(${n4(SL / 2 - FIELD.lane)})));
  float D = min(inf, min(sdSeg(q, vec2(0.0), B1), sdSeg(q, vec2(0.0), B3)) - ${n4(FIELD.lane)});
  D = min(D, min(d - ${n4(FIELD.homeR)}, dr - ${n4(FIELD.moundR)})); D = min(D, min(length(q - B1), length(q - B3)) - ${n4(FIELD.bagR)});
  float bR = fair ? fenceR(clamp(ang,-0.7854,0.7854)) : 0.0, perp = (abs(q.x) - fz)*0.70710678;
  bool track = false; float Tk = fair ? bR - ${n4(FIELD.track)} - d : ${n4(FIELD.foul - FIELD.track)} - perp; if(Tk < D){ D = Tk; track = true; }
  D += (noi(q*1.6)-0.5)*0.14*near;
  vec3 dirt = soil(q, track, near, d, dr);
  dirt *= 1.0 - (exp(-d*d/5.0)*0.10 + exp(-dr*dr/2.5)*0.10);
  float aa = foot*0.8;
  col = mix(${K.lip}, col, smoothstep(0.05, 0.05+aa, D));       // dark lip of the grass
  col = mix(dirt, col, smoothstep(-aa, aa, D));
  if(uSnow > 0.01){ float sk = noi(q*0.21)*0.6 + noi(q*0.8+7.0)*0.4, th = uSnow*(D < 0.0 ? 0.34 : 0.62), e = 0.012 + foot*0.12; vec3 sc = mix(vec3(0.76,0.84,0.95), vec3(0.85,0.91,0.98), band); col = mix(sc, mix(sc*vec3(0.80,0.86,0.97), col, smoothstep(th+0.018-e, th+0.018+e, sk)), smoothstep(th-e, th+e, sk)); } // snow lying in patches with a soft blue edge
  // chalk
  float lw = max(0.055, foot*0.6), c = 1e3;
  if(fz > 0.3) c = min(c, abs(abs(q.x) - fz)*0.70710678 - lw);
  c = min(c, min(rectLine(q, vec2(0.37,-0.91), vec2(1.59,0.91), 0.035), rectLine(q, vec2(-1.59,-0.91), vec2(-0.37,0.91), 0.035)));
  if(q.y > 0.91 && q.y < 2.9) c = min(c, abs(abs(q.x)-0.55) - 0.035);
  if(abs(q.x) < 0.55) c = min(c, abs(q.y-2.9) - 0.035);
  c = min(c, min(abs(length(q - vec2(-4.1, 2.1)) - 0.72), abs(length(q - vec2(4.1, 2.1)) - 0.72)) - 0.045);
  col = mix(mix(${K.chalk}, vec3(0.36,0.47,0.78), uSnow), col, smoothstep(-aa, aa, c)); // blue lines on snow
  float wallD = fair ? bR - d : ${n4(FIELD.foul - 0.2)} - perp;
  over(col, q, D, near, foot, d, wallD);
  col *= 0.80 + 0.20*smoothstep(0.0, 2.8, wallD);
  o = vec4(applyFog(col * lightAt(vP, normalize(vN)) + glow, vP), 1.0);
}`, ['aPos', 'aNor', 'aUV', 'aCol']);
}
// the sky: vec3 sky(vec3 d, float el, float az), looking along d (el = height, az = bearing from centre field)
const SKY = {
  sky: `vec3 sky(vec3 d, float el, float az){
  vec3 col = mix(vec3(0.72,0.92,1.0), vec3(0.32,0.68,0.98), smoothstep(0.0, 0.32, el));
  col = mix(col, vec3(0.13,0.42,0.90), smoothstep(0.28, 0.95, el));
  col = clouds(col, el, az, vec3(0.78,0.88,0.98), vec3(1.0));
  float m1 = 0.055 + 0.05*n1(az*3.0+7.0) + 0.012*n1(az*11.0), m2 = 0.02 + 0.045*n1(az*4.6+2.0) + 0.01*n1(az*15.0);
  if(el < m1) col = mix(vec3(0.60,0.80,0.93), vec3(0.45,0.70,0.90), smoothstep(0.0, m1, el));
  if(el < m2) col = mix(vec3(0.52,0.80,0.52), vec3(0.36,0.68,0.44), smoothstep(0.0, m2, el));
  return col; }`,
  gloom: ['vec3(0.62,0.66,0.72)', 'vec3(0.42,0.46,0.55)'],
};
function skyProgram(o) {
  const K = Object.assign({}, SKY, o || {});
  return glProgram(`
in vec3 aPos; in vec3 aNor; in vec2 aUV; in vec4 aCol;
uniform mat4 uVP; uniform vec3 uCam; out vec3 vD;
void main(){ vD = aPos; vec4 p = uVP*vec4(aPos + uCam, 1.0); gl_Position = p.xyww; }`,
  `in vec3 vD; uniform float uTime, uGloom; out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n1(float x){ float i=floor(x), f=fract(x); return mix(h21(vec2(i,1.0)), h21(vec2(i+1.0,1.0)), f*f*(3.0-2.0*f)); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float puff(vec2 p, float seed){ // one cartoon cloud: a flat-bottomed pile of circles, negative inside
  float m = 1e3; for(int i=0;i<6;i++){ float f = float(i), r = h21(vec2(seed, f*3.1)); vec2 c = vec2((f-2.5)*0.36, 0.10 + 0.16*r - abs(f-2.5)*0.03); m = min(m, length(p-c) - (0.24 + 0.16*h21(vec2(f, seed))) * (1.0 - abs(f-2.5)*0.13)); }
  float a = m, b = -p.y, h = clamp(0.5 + 0.5*(a-b)/0.14, 0.0, 1.0); return mix(b, a, h) + 0.14*h*(1.0-h);
}
vec3 clouds(vec3 col, float el, float az, vec3 lo, vec3 hi){
  for(int L=0; L<2; L++){ float fl = float(L), n = 9.0 + fl*5.0, sc = 0.36 - fl*0.12, x = az/6.28318*n + uTime*0.004*(1.0+fl) + fl*0.37, id = floor(x), r = h21(vec2(mod(id, n), 5.0+fl));
    if(r > 0.22){ vec2 p = vec2((fract(x)-0.5)*6.28318/n, el - (0.13 + 0.17*fract(r*7.3) + fl*0.03))/sc; float m = puff(p*1.35, r*31.0), aa = fwidth(el)/sc*2.0 + 0.003;
      vec3 cc = mix(lo, hi, smoothstep(-0.03, 0.05, puff(p*1.35 + vec2(0.03,-0.09), r*31.0)*-1.0));
      col = mix(cc, col, smoothstep(-aa, aa, m)); } }
  return col; }
${K.sky}
void main(){
  vec3 d = normalize(vD), col = sky(d, d.y, atan(d.x, -d.z)); float el = d.y;
  col = mix(col, mix(${K.gloom[0]}, ${K.gloom[1]}, smoothstep(0.0,0.6,el)), uGloom);
  o = vec4(col, 1.0);
}`, ['aPos', 'aNor', 'aUV', 'aCol']);
}

// ---------- canvas helpers ----------
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const WALLART = { col: ['#0f8f86', '#0c7d76'], top: '#ffd23c', line: '#0a4f4a', cap: [0.9, 0.75, 0.25, 1],
  ads: [['天庭快遞', '#e8301f', '#fff1c9'], ['雷霆電力', '#1f56e0', '#ffe36b'], ['龍宮海鮮', '#ffffff', '#0e7a8a'], ['冥府保險', '#5a2a9a', '#ffe14a'], ['月宮年糕', '#ffd23c', '#a8241c'], ['蜂蜜酒館', '#ff8a1e', '#ffffff'], ['筋斗雲航空', '#ffffff', '#e8301f'], ['奧林帕斯健身', '#16309a', '#ffd23c'], ['九尾茶屋', '#e84a8a', '#ffffff'], ['神鍛鐵工', '#2a2a3a', '#ff9a3c']] };
function wallTexture(o) {
  const W = 4096, H = 96, c = mkCanvas(W, H), g = c.getContext('2d'), ads = o.ads;
  g.fillStyle = o.col[0]; g.fillRect(0, 0, W, H); g.fillStyle = o.col[1]; for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 64, H); if (o.art) o.art(g, W, H);
  const n = 14, w = W / n; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const [t, bg, fg] = ads[i % ads.length], x = i * w + 14; g.fillStyle = bg; g.fillRect(x, 15, w - 28, H - 22); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 6, 21, w - 40, H - 34); g.fillStyle = fg; g.font = '900 54px "HB Pop", "HB Round", "PingFang TC", sans-serif'; g.fillText(t, x + w / 2 - 14, 55, w - 60); }
  g.fillStyle = o.top; g.fillRect(0, 0, W, 10); g.fillStyle = o.line; g.fillRect(0, 10, W, 4);
  return c;
}

function netTexture() { // drawn blended: far away the mips melt it into a light haze instead of a moire pattern
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  g.strokeStyle = 'rgba(28,40,48,1)'; g.lineWidth = 3;
  for (let i = 0; i <= 64; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  return c;
}

function stoneTexture(base, line, seed) {
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  const r = makeRng(seed);
  const id = g.getImageData(0, 0, 64, 64), d = id.data;
  for (let k = 0; k < d.length; k += 4) { const v = 0.9 + r() * 0.16; d[k] *= v; d[k + 1] *= v; d[k + 2] *= v; }
  g.putImageData(id, 0, 0);
  g.fillStyle = line;
  for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 1); const off = (y / 16) % 2 ? 16 : 0; for (let x = off; x < 64; x += 32) g.fillRect(x, y, 1, 16); }
  return c;
}

// ---------- build ----------
function buildStadium() { // the field itself, the same in every park. Everything round it: buildPark()
  // ground: big polar grid out to boundary + margin
  {
    const g = new Geo();
    const NA = 180, NR = 60;
    const rows = [];
    for (let j = 0; j <= NR; j++) rows.push(j / NR);
    for (let i = 0; i <= NA; i++) {
      const a = -PI + i / NA * TAU;
      const rb = boundaryR(a) + 2;
      for (let j = 0; j <= NR; j++) {
        const rr = Math.pow(rows[j], 1.6) * rb;
        const x = Math.sin(a) * rr, z = -Math.cos(a) * rr;
        g.v([x, 0, z], [0, 1, 0], [0, 0], [1, 1, 1, 1]);
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) {
      const a = i * (NR + 1) + j, b = (i + 1) * (NR + 1) + j;
      g.idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    ST.ground = g.build();
    // mound dome
    const m = new Geo();
    const MS = 32, MR = 8;
    for (let i = 0; i <= MS; i++) for (let j = 0; j <= MR; j++) {
      const a = i / MS * TAU, rr = j / MR * FIELD.moundR * 1.1;
      const x = Math.cos(a) * rr, z = -MZ + Math.sin(a) * rr;
      m.v([x, moundY(x, z) + 0.004, z], [0, 1, 0], [0, 0], [1, 1, 1, 1]);
    }
    for (let i = 0; i < MS; i++) for (let j = 0; j < MR; j++) {
      const a = i * (MR + 1) + j, b = (i + 1) * (MR + 1) + j;
      m.idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    // fix normals roughly
    ST.mound = m.build();
  }
  // bases, plate, rubber
  {
    const g = new Geo();
    const W = [1, 0.99, 0.95, 1], W2 = [0.82, 0.82, 0.86, 1];
    [[BX - 0.1, 0, -BX + 0.1], [0, 0, -2 * BX + 0.1], [-BX + 0.1, 0, -BX + 0.1]].forEach((p, i) => { const q = new Geo(); q.box(vadd(p, [0, 0.03, 0]), [0.31, 0.03, 0.31], W2, PI / 4); q.box(vadd(p, [0, 0.085, 0]), [0.28, 0.035, 0.28], W, PI / 4); ST.meshes.push({ mesh: q.build(), tex: R.white, base: i + 1, emis: 0.3 }); }); // each on its own: a base has been known to walk off
    g.box([0, FIELD.moundH + 0.025, -MZ], [0.34, 0.03, 0.085], W);
    // home plate pentagon
    const y = 0.015, pts = [[-0.216, -0.216], [0.216, -0.216], [0.216, 0], [0, 0.216], [-0.216, 0]];
    const c = g.v([0, y, -0.05], [0, 1, 0], [0, 0], W);
    const ids = pts.map(p => g.v([p[0], y, p[1] - 0.05], [0, 1, 0], [0, 0], W));
    for (let i = 0; i < 5; i++) g.idx.push(c, ids[(i + 1) % 5], ids[i]);
    ST.meshes.push({ mesh: g.build(), tex: R.white });
  }
  // foul poles
  {
    const g = new Geo();
    for (const sx of [-1, 1]) {
      const a = sx * PI / 4, r = fenceR(a) + 0.25;
      g.cyl([Math.sin(a) * r, 0, -Math.cos(a) * r], 0.13, 15, 8, [1, 0.85, 0.15, 1]);
    }
    ST.meshes.push({ mesh: g.build(), tex: R.white, emis: 0.35 });
  }
  // backstop net
  {
    const g = new Geo();
    const N = 24;
    for (let i = 0; i < N; i++) {
      const aa = PI * 0.62 + (i / N) * PI * 0.76, ab = PI * 0.62 + ((i + 1) / N) * PI * 0.76;
      const ra = boundaryR(aa) + 0.2, rb = boundaryR(ab) + 0.2;
      const A = [Math.sin(aa) * ra, 1.6, -Math.cos(aa) * ra], B = [Math.sin(ab) * rb, 1.6, -Math.cos(ab) * rb];
      const len = vdistXZ(A, B);
      g.quad(A, B, [B[0], 7, B[2]], [A[0], 7, A[2]], [1, 1, 1, 1], [[0, 0], [len / 1.1, 0], [len / 1.1, 5.4 / 1.1], [0, 5.4 / 1.1]]);
    }
    ST.meshes.push({ mesh: g.build(), tex: glTexture(netTexture(), 0, 0, { repeat: true, mips: true }), net: true });
  }
  // sky dome
  {
    const g = new Geo();
    const NA = 32, NE = 16;
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NE; j++) {
      const a = i / NA * TAU, e = -0.3 + j / NE * (PI / 2 + 0.3);
      g.v([Math.cos(a) * Math.cos(e) * 500, Math.sin(e) * 500, Math.sin(a) * Math.cos(e) * 500], [0, 1, 0]);
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NE; j++) {
      const a = i * (NE + 1) + j, b = (i + 1) * (NE + 1) + j;
      g.idx.push(a, b + 1, b, a, a + 1, b + 1);
    }
    ST.sky = g.build();
  }
  ST.fixed = ST.meshes;
}
// wall, stands, scoreboard, lights and whatever stands behind them. D: the park (parks.js)
function buildPark(D) {
  ST.meshes = ST.fixed.slice(); ST.movers = []; ST.towers = []; ST.blimp = null;
  // outfield wall
  {
    const g = new Geo();
    const N = 96, a0 = -PI / 4 - 0.06, a1 = PI / 4 + 0.06;
    let arc = 0, prev = null;
    const H = FIELD.fenceH;
    for (let i = 0; i < N; i++) {
      const aa = lerp(a0, a1, i / N), ab = lerp(a0, a1, (i + 1) / N);
      const ra = fenceR(clamp(aa, -PI / 4, PI / 4)) + (Math.abs(aa) > PI / 4 ? 0 : 0), rb = fenceR(clamp(ab, -PI / 4, PI / 4));
      const A = [Math.sin(aa) * ra, 0, -Math.cos(aa) * ra], B = [Math.sin(ab) * rb, 0, -Math.cos(ab) * rb];
      const len = vdistXZ(A, B);
      const u0 = arc / 112, u1 = (arc + len) / 112; arc += len;
      g.quad(A, B, [B[0], H, B[2]], [A[0], H, A[2]], [1, 1, 1, 1], [[u0, 1], [u1, 1], [u1, 0], [u0, 0]]);
      // top cap
      const oA = vscale(vnorm([A[0], 0, A[2]]), 0.4), oB = vscale(vnorm([B[0], 0, B[2]]), 0.4);
      g.quad([A[0], H, A[2]], [B[0], H, B[2]], [B[0] + oB[0], H, B[2] + oB[2]], [A[0] + oA[0], H, A[2] + oA[2]], D.wall.cap, [[0, 0.02], [0, 0.02], [0, 0.02], [0, 0.02]]);
    }
    const tex = glTexture(wallTexture(D.wall), 0, 0, { mips: true, repeat: true });
    ST.meshes.push({ mesh: g.build(), tex, flipV: true });
  }
  buildStands(D); // terraces and crowd
  buildTowers(D); // light towers
  buildScoreboard(D);
  D.far(); // what can be seen behind the stands
}

function buildTowers(park) {
  const g = new Geo(), lamps = new Geo();
  const spots = [];
  for (const sx of [-1, 1]) for (const [t, o] of [[28, FIELD.foul + 17], [8, FIELD.foul + 19]]) spots.push([sx * (t + o) * S45, 0, (-t + o) * S45]);
  for (const a of [-0.36, 0.36]) { const r = fenceR(a) + 12.5; spots.push([Math.sin(a) * r, 0, -Math.cos(a) * r]); }
  R.lights.n = 0;
  const pos = R.lights.pos, col = R.lights.col;
  spots.forEach((base, i) => {
    const H = 28;
    if (park.pole) park.pole(g, base, H, i); else g.cyl(base, 0.55, H, 8, [0.55, 0.58, 0.66, 1], 0.38);
    // lamp bank faces field center
    const toC = vnorm(vsub([0, H, -40 * MTR], [base[0], H, base[2]]));
    const right = vnorm(vcross([0, 1, 0], toC));
    const c = vadd(base, [0, H + 1.4, 0]);
    const w = 3.2, h = 2.2;
    const A = vadd(vadd(c, vscale(right, -w)), [0, -h, 0]), B = vadd(vadd(c, vscale(right, w)), [0, -h, 0]);
    const C = vadd(vadd(c, vscale(right, w)), [0, h, 0]), D = vadd(vadd(c, vscale(right, -w)), [0, h, 0]);
    const off = vscale(toC, 0.5);
    g.box(vadd(c, vscale(toC, -0.4)), [w + 0.35, h + 0.35, 0.3], [0.15, 0.14, 0.18, 1], Math.atan2(toC[0], toC[2]));
    lamps.quad(vadd(A, off), vadd(B, off), vadd(C, off), vadd(D, off), [1.15, 1.12, 1.0, 1], [[0, 0], [4, 0], [4, 3], [0, 3]]);
    if (R.lights.n < 6) {
      const k = R.lights.n++;
      const lp = vadd(c, vscale(toC, 1.5));
      pos[k * 4] = lp[0]; pos[k * 4 + 1] = lp[1]; pos[k * 4 + 2] = lp[2]; pos[k * 4 + 3] = 125;
      const warm = i < 4 ? [1.0, 0.92, 0.78] : [0.95, 0.95, 1.0];
      const s = (i < 4 ? 0.10 : 0.08) * (park.lamp || 1); // daylight: the floodlights only add a little warmth
      col[k * 3] = warm[0] * s; col[k * 3 + 1] = warm[1] * s; col[k * 3 + 2] = warm[2] * s;
    }
    ST.towers.push({ pos: vadd(c, vscale(toC, 1)), dir: toC });
  });
  ST.meshes.push({ mesh: g.build(), tex: R.white });
  // lamp texture: grid of bulbs
  const lc = mkCanvas(16, 16), lg = lc.getContext('2d');
  lg.fillStyle = '#3a3530'; lg.fillRect(0, 0, 16, 16);
  for (let y = 1; y < 16; y += 4) for (let x = 1; x < 16; x += 4) { lg.fillStyle = '#fff6dc'; lg.fillRect(x, y, 3, 3); }
  ST.meshes.push({ mesh: lamps.build(), tex: glTexture(lc, 0, 0, { repeat: true }), emis: 1.0 });
}

// ---------- landmarks ----------
// each one stands on a stone terrace behind the outfield stands and faces home plate;
// local frame: x right (as seen from home), y up, z toward home
function lmFrame(ang, r) {
  const base = [Math.sin(ang) * r, 0, -Math.cos(ang) * r];
  return { base, rot: -ang, at: p => vadd(base, rotY(p, -ang)) };
}
function geoTri(g, a, b, c, col) {
  const n = vnorm(vcross(vsub(b, a), vsub(c, a)));
  g.idx.push(g.v(a, n, [0, 0], col), g.v(b, n, [0, 0], col), g.v(c, n, [0, 0], col));
}
// square beam of half-width w from a to b (arms, dragon coils, lightning)
function geoBeam(g, a, b, w, col) {
  const d = vnorm(vsub(b, a));
  const s = vnorm(vcross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = vcross(d, s);
  const c = (p, i, j) => vadd(p, vadd(vscale(s, i * w), vscale(t, j * w)));
  const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const [i0, j0] = k[i], [i1, j1] = k[(i + 1) % 4]; g.quad(c(a, i0, j0), c(a, i1, j1), c(b, i1, j1), c(b, i0, j0), col); }
  g.quad(c(b, -1, -1), c(b, 1, -1), c(b, 1, 1), c(b, -1, 1), col);
}
// tiered Chinese roof: slabs that step in as they rise, eaves wider than the body
function geoRoof(g, F, y, w, d, col, ridge) {
  const steps = [[1.0, 0.5], [0.86, 0.55], [0.7, 0.6], [0.52, 0.55]];
  let yy = y;
  for (const [k, h] of steps) { g.box(F.at([0, yy + h / 2, 0]), [w * k, h / 2, d * k], col, F.rot); yy += h; }
  if (ridge) g.box(F.at([0, yy + 0.3, 0]), [w * 0.6, 0.3, 0.35], ridge, F.rot);
  return yy;
}
function textTexture(w, h, bg, fg, txt, font) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = fg; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8);
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, w / 2, h / 2 + 2);
  return glTexture(c, 0, 0, {});
}
function buildLandmarks() {
  const S = new Geo(), Gw = new Geo(); // S: lit structure, Gw: glowing trim (gold, lanterns, lightning)
  const terrace = [0.92, 0.82, 0.68, 1], stoneD = [0.98, 0.92, 0.8, 1];
  const red = [0.95, 0.27, 0.2, 1], redD = [0.78, 0.17, 0.15, 1], jade = [0.18, 0.68, 0.58, 1], tileY = [1, 0.76, 0.2, 1], tileG = [0.2, 0.66, 0.5, 1];
  const marble = [1, 0.99, 0.95, 1], marbleD = [0.84, 0.89, 0.99, 1], bronze = [0.95, 0.72, 0.3, 1];
  const gold = [1.0, 0.78, 0.3, 1], lantern = [1.0, 0.38, 0.2, 1], pearl = [1.0, 0.45, 0.35, 1], bolt = [1.0, 0.95, 0.6, 1];
  const plaques = [];
  const TH = 10; // terrace height: hides the gap behind the stands
  const terraceAt = (F, w, d) => { S.box(F.at([0, TH / 2, 0]), [w, TH / 2, d], terrace, F.rot); S.box(F.at([0, TH + 0.4, 0]), [w - 0.6, 0.4, d - 0.6], stoneD, F.rot); };
  const A = 0.25, R0 = 170; // gate / temple bearing from the CF line, distance from home

  // ===== East: 牌樓 gate flanked by 蟠龍柱 =====
  {
    const F = lmFrame(-A, R0);
    terraceAt(F, 29, 7);
    const y0 = TH + 0.8;
    const posts = [[-15, 15], [-5.5, 21], [5.5, 21], [15, 15]];
    for (const [x, h] of posts) {
      S.box(F.at([x, y0 + 1, 0]), [1.6, 1, 1.6], marble, F.rot);
      S.cyl(F.at([x, y0 + 2, 0]), 0.95, h - 2, 10, red);
    }
    // centre bay: lintels, plaque, big roof
    S.box(F.at([0, y0 + 17, 0]), [6.6, 0.7, 0.8], jade, F.rot);
    S.box(F.at([0, y0 + 19.6, 0]), [6.9, 0.8, 0.9], red, F.rot);
    plaques.push({ F, c: [0, y0 + 14.6, 0.95], w: 4.6, h: 2.4, tex: textTexture(160, 84, '#1c3a8a', '#ffd25a', '東天門', 'bold 46px "HB Pop", "HB Round", serif') });
    S.box(F.at([0, y0 + 14.6, 0.5]), [2.6, 1.5, 0.35], [0.85, 0.65, 0.22, 1], F.rot);
    const top = geoRoof(S, F, y0 + 20.4, 9.5, 2.8, tileY, redD);
    Gw.box(F.at([0, top + 1.1, 0]), [0.5, 0.8, 0.5], gold, F.rot);
    for (const s of [-1, 1]) {
      Gw.box(F.at([s * 6.8, top + 0.5, 0]), [0.45, 0.9, 0.35], gold, F.rot); // ridge-end beasts
      // side bays
      S.box(F.at([s * 10.25, y0 + 11.5, 0]), [4.9, 0.6, 0.7], jade, F.rot);
      S.box(F.at([s * 10.25, y0 + 13.6, 0]), [5.1, 0.7, 0.8], red, F.rot);
      geoRoof(S, F, y0 + 14.3, 6.4, 2.4, tileG, redD);
      // lanterns under the lintels
      for (const x of [s * 8, s * 12.5]) { Gw.box(F.at([x, y0 + 9.6, 0.4]), [0.6, 0.85, 0.6], lantern, F.rot); S.box(F.at([x, y0 + 10.8, 0.4]), [0.1, 0.35, 0.1], redD, F.rot); }
      Gw.box(F.at([s * 2.6, y0 + 15.6, 0.6]), [0.8, 1.1, 0.8], lantern, F.rot);
      // 蟠龍柱: marble column with a gold dragon coiling up it, cloud board and pearl on top
      const cx = s * 23.5, ch = 30, cr = 1.5;
      S.box(F.at([cx, y0 + 1.2, 0]), [2.6, 1.2, 2.6], marble, F.rot);
      S.cyl(F.at([cx, y0 + 2.4, 0]), cr, ch, 12, marble);
      S.box(F.at([cx, y0 + 2.4 + ch * 0.78, 0]), [3.6, 0.45, 0.5], marble, F.rot);
      S.box(F.at([cx, y0 + 2.4 + ch + 0.5, 0]), [2.0, 0.5, 2.0], marble, F.rot);
      let prev = null;
      const N = 54, turns = 3.2, ph = s > 0 ? 0 : PI;
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = ph + s * u * turns * TAU;
        const p = F.at([cx + Math.cos(a) * (cr + 0.5), y0 + 3 + u * (ch - 3), Math.sin(a) * (cr + 0.5)]);
        if (prev) geoBeam(Gw, prev, p, 0.5 - u * 0.12, gold);
        prev = p;
      }
      Gw.box(vadd(prev, [0, 0.9, 0]), [0.9, 0.9, 0.9], gold, F.rot); // head
      Gw.box(F.at([cx, y0 + 2.4 + ch + 2.0, 0]), [0.8, 0.8, 0.8], pearl, F.rot);
    }
  }
  // ===== East: 七層寶塔 =====
  {
    const F = lmFrame(-0.27, 228);
    terraceAt(F, 11, 11);
    let y = TH + 0.8, w = 6.4;
    for (let k = 0; k < 7; k++) {
      const h = k === 0 ? 7 : 5.2;
      S.box(F.at([0, y + h / 2, 0]), [w, h / 2, w], k % 2 ? redD : red, F.rot);
      Gw.box(F.at([0, y + h * 0.5, w + 0.05]), [w * 0.32, h * 0.22, 0.1], [1.0, 0.7, 0.35, 1], F.rot); // lit window
      const ry = y + h;
      S.box(F.at([0, ry + 0.3, 0]), [w + 2.2, 0.3, w + 2.2], tileG, F.rot);
      S.box(F.at([0, ry + 0.8, 0]), [w + 1.1, 0.25, w + 1.1], tileG, F.rot);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) Gw.box(F.at([sx * (w + 2.0), ry - 0.5, sz * (w + 2.0)]), [0.35, 0.5, 0.35], lantern, F.rot);
      y = ry + 1.05; w *= 0.84;
    }
    S.cyl(F.at([0, y, 0]), 0.6, 7, 8, stoneD, 0.15);
    for (let k = 0; k < 5; k++) Gw.cyl(F.at([0, y + 1 + k * 1.2, 0]), 1.1 - k * 0.15, 0.35, 8, gold);
  }

  // ===== West: Olympian temple =====
  {
    const F = lmFrame(A, R0);
    terraceAt(F, 22, 11);
    let y = TH + 0.8;
    for (let k = 0; k < 3; k++) { S.box(F.at([0, y + 0.45, 0]), [21 - k * 1.2, 0.45, 9.5 - k * 1.2], marbleD, F.rot); y += 0.9; } // stylobate steps
    const colH = 16, cols = 8, span = 14;
    S.box(F.at([0, y + colH / 2, -2.5]), [span - 1, colH / 2, 4.2], marbleD, F.rot); // cella
    Gw.box(F.at([0, y + colH * 0.32, 1.75]), [2.2, colH * 0.32, 0.1], [1.0, 0.72, 0.36, 1], F.rot); // glowing doorway
    for (const z of [3.6, -8.4]) for (let i = 0; i < cols; i++) {
      const x = -span + i * (2 * span / (cols - 1));
      S.cyl(F.at([x, y, z]), 1.05, colH, 10, marble, 0.86);
      S.box(F.at([x, y + colH + 0.3, z]), [1.35, 0.3, 1.35], marble, F.rot);
    }
    y += colH + 0.6;
    S.box(F.at([0, y + 1.0, -2.4]), [span + 1.6, 1.0, 6.9], marble, F.rot); // architrave
    plaques.push({ F, c: [0, y + 1.0, 4.55], w: 2 * span, h: 1.9, tex: textTexture(512, 32, '#e4ddcc', '#8a6a2a', 'Ο Λ Υ Μ Π Ο Σ', 'bold 24px serif') });
    S.box(F.at([0, y + 2.4, -2.4]), [span + 2.0, 0.4, 7.3], marbleD, F.rot); // cornice
    y += 2.8;
    // pediment: front and back triangles, two roof slopes
    const pw = span + 2.0, ph = 5.2, z0 = 4.9, z1 = -9.7;
    for (const z of [z0, z1]) geoTri(S, F.at([-pw, y, z]), F.at([pw, y, z]), F.at([0, y + ph, z]), marble);
    S.quad(F.at([-pw, y, z0]), F.at([0, y + ph, z0]), F.at([0, y + ph, z1]), F.at([-pw, y, z1]), [0.24, 0.5, 0.95, 1]);
    S.quad(F.at([pw, y, z1]), F.at([0, y + ph, z1]), F.at([0, y + ph, z0]), F.at([pw, y, z0]), [0.24, 0.5, 0.95, 1]);
    // gold disc in the pediment, acroteria on the corners and peak
    Gw.cyl(F.at([0, y + 1.9, z0 + 0.05]), 1.3, 0.2, 10, gold);
    for (const x of [-pw, 0, pw]) Gw.box(F.at([x, y + (x ? 0.8 : ph + 0.8), z0 - 0.4]), [0.6, 0.8, 0.4], gold, F.rot);
    // braziers on the steps
    for (const s of [-1, 1]) { S.cyl(F.at([s * 20, TH + 0.8, 7]), 0.9, 3.6, 8, bronze, 0.5); Gw.box(F.at([s * 20, TH + 5, 7]), [1.1, 0.9, 1.1], lantern, F.rot); }
  }
  // ===== West: colossus of the sky father, thunderbolt raised =====
  {
    const F = lmFrame(0.27, 228);
    terraceAt(F, 10, 10);
    const y = TH + 0.8;
    S.box(F.at([0, y + 9, 0]), [6.5, 9, 6.5], marbleD, F.rot); // pedestal, tall enough to clear the temple roof
    S.box(F.at([0, y + 18.4, 0]), [7.2, 0.4, 7.2], marble, F.rot);
    const b = y + 18.8;
    S.cyl(F.at([0, b, 0]), 4.4, 17, 12, marble, 3.0);                 // robe
    S.box(F.at([0, b + 21, 0]), [3.6, 4.4, 2.3], marble, F.rot);       // torso
    S.box(F.at([1.6, b + 20.5, 0.6]), [2.4, 5.5, 2.5], [0.3, 0.55, 0.98, 1], F.rot); // drape over one shoulder
    S.cyl(F.at([0, b + 25.4, 0]), 1.2, 1.4, 8, marble);                // neck
    S.box(F.at([0, b + 28.6, 0]), [2.2, 2.4, 2.2], marble, F.rot);     // head
    S.box(F.at([0, b + 26.6, 1.9]), [1.7, 1.9, 0.6], marbleD, F.rot);  // beard
    for (let k = 0; k < 7; k++) Gw.box(F.at([-2.2 + k * 0.73, b + 31.0 + Math.sin(k / 6 * PI) * 0.5, 0]), [0.3, 0.3, 1.9], gold, F.rot); // laurel
    // right arm raised high with the bolt, left arm down holding an orb
    const shR = F.at([-4.2, b + 24.2, 0]), elR = F.at([-6.4, b + 29.6, 0.8]), haR = F.at([-6.9, b + 35.2, 0.6]);
    geoBeam(S, shR, elR, 1.25, marble); geoBeam(S, elR, haR, 1.1, marble);
    S.box(haR, [1.4, 1.4, 1.4], marble, F.rot);
    const zz = [[-6.0, 33], [-8.8, 37.5], [-6.4, 38.5], [-9.2, 44], [-6.9, 44.5], [-9.6, 50]];
    for (let i = 0; i < zz.length - 1; i++) geoBeam(Gw, F.at([zz[i][0], b + zz[i][1], 0.6]), F.at([zz[i + 1][0], b + zz[i + 1][1], 0.6]), 0.55, bolt);
    const shL = F.at([4.2, b + 24.2, 0]), elL = F.at([5.6, b + 18.6, 1.2]), haL = F.at([5.4, b + 13.8, 2.6]);
    geoBeam(S, shL, elL, 1.25, marble); geoBeam(S, elL, haL, 1.1, marble);
    Gw.box(vadd(haL, [0, -1.4, 0]), [1.5, 1.5, 1.5], [0.6, 0.85, 1.0, 1], F.rot);
  }

  ST.meshes.push({ mesh: S.build(), tex: R.white, emis: 0.38, far: 1 });
  ST.meshes.push({ mesh: Gw.build(), tex: R.white, emis: 0.9, far: 1 });
  for (const p of plaques) {
    const g = new Geo(), [cx, cy, cz] = p.c, hw = p.w / 2, hh = p.h / 2;
    g.quad(p.F.at([cx - hw, cy - hh, cz]), p.F.at([cx + hw, cy - hh, cz]), p.F.at([cx + hw, cy + hh, cz]), p.F.at([cx - hw, cy + hh, cz]), [1, 1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
    ST.meshes.push({ mesh: g.build(), tex: p.tex, emis: 0.75, far: 1 });
  }
}

function buildScoreboard(D) {
  const B = D.board, g = new Geo(), Gw = new Geo(), w = 46, h = w * 420 / 960, y0 = 20, z = -150, gold = B.trim, navy = B.frame, red = [0.95, 0.27, 0.2, 1], blue = [0.2, 0.44, 0.96, 1];
  for (const x of [-16, 0, 16]) g.box([x, y0 / 2, z - 2.5], [1.6, y0 / 2, 1.4], B.leg);
  g.box([0, y0 + h / 2, z - 1.6], [w / 2 + 1.4, h / 2 + 1.4, 1.5], navy);
  for (const s of [-1, 1]) { g.box([s * (w / 2 + 1.1), y0 + h / 2, z - 0.4], [0.8, h / 2 + 1.5, 0.8], gold); g.box([0, y0 + h / 2 + s * (h / 2 + 1), z - 0.4], [w / 2 + 1.9, 0.75, 0.8], gold);
    // loudspeaker stacks
    const c = s < 0 ? red : blue; g.box([s * (w / 2 + 5), y0 + 7.5, z - 1.4], [3, 8.4, 1.6], c); for (const k of [0, 1, 2]) { const p = [s * (w / 2 + 5), y0 + 2.4 + k * 5, z + 0.2]; for (let i = 0; i < 16; i++) { const a0 = i / 16 * TAU, a1 = (i + 1) / 16 * TAU, q = (a, r, d) => [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + d]; geoTri(g, q(0, 0, 0.06), q(a0, 2.1, 0.06), q(a1, 2.1, 0.06), [0.16, 0.14, 0.26, 1]); geoTri(g, q(0, 0, 0.16), q(a0, 0.95, 0.12), q(a1, 0.95, 0.12), gold); } } }
  // the crown: two team horns around a big ball
  const ty = y0 + h + 2; if (B.crown) B.crown(g, Gw, ty, z); else { g.box([0, ty + 0.9, z - 1], [9, 1, 1.4], [1, 0.97, 0.9, 1]); Gw.ball([0, ty + 5, z - 1], [3.9, 3.9, 2], [1, 1, 1, 1], 18, 12);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = -0.95 + i / 8 * 1.9; geoBeam(Gw, [s * (5.4 - Math.cos(a) * 3.2), ty + 5 + Math.sin(a) * 3.6, z + 0.55], [s * (5.4 - Math.cos(a + 0.24) * 3.2), ty + 5 + Math.sin(a + 0.24) * 3.6, z + 0.55], 0.16, [0.95, 0.2, 0.16, 1]); } for (let k = 0; k < 4; k++) geoTri(g, [s * (6 + k * 3), ty + 1.8, z - 1], [s * (8.4 + k * 3), ty + 1.8, z - 1], [s * (8.8 + k * 3), ty + 7.6 - k * 1.3, z - 1], s < 0 ? red : blue); } }
  ST.meshes.push({ mesh: g.build(), tex: R.white, emis: 0.42, far: 1 }); ST.meshes.push({ mesh: Gw.build(), tex: R.white, emis: 0.7, far: 1 });
  const s = new Geo();
  s.quad([-w / 2, y0, z + 0.05], [w / 2, y0, z + 0.05], [w / 2, y0 + h, z + 0.05], [-w / 2, y0 + h, z + 0.05], [1, 1, 1, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
  ST.scoreAt = farP([0, y0 + h / 2, z]);
  ST.scoreCanvas = mkCanvas(960, 420);
  ST.scoreTex = glTexture(ST.scoreCanvas, 0, 0, { mips: true });
  ST.scoreMesh = { mesh: s.build(), tex: ST.scoreTex, emis: 0.95, far: 1 };
  ST.meshes.push(ST.scoreMesh);
  drawScoreboard(null);
}
const SCFONT = (px, w = 900) => `${w} ${px}px "HB Pop", "HB Round", "PingFang TC", sans-serif`;
// what the big screen shows: null = the line score; { k: 'hr' | 'ko' | 'msg', ... } takes over for a while; ST.broken = smashed by a home run
function scoreShow(m, sec) { ST.scoreMode = m ? Object.assign({ t: 0, sec: sec || 4, next: 0 }, m) : null; if (!m) drawScoreboard(G); }
function scoreTick(dt) {
  const m = ST.scoreMode; if (!m || !ST.scoreCanvas) return;
  m.t += dt; m.next -= dt; if (m.t > m.sec) { ST.scoreMode = null; drawScoreboard(G); return; }
  if (m.next <= 0) { m.next = 0.12; drawScoreMode(m); }
}
function scoreUpload() { const gl = R.gl; gl.bindTexture(gl.TEXTURE_2D, ST.scoreTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ST.scoreCanvas); gl.generateMipmap(gl.TEXTURE_2D); }
function drawScoreMode(m) {
  const g = ST.scoreCanvas.getContext('2d'), W = 960, H = 420, f = Math.floor(m.t / 0.12), [bg, bg2, fg] = m.col || ['#e8301f', '#ff7a1e', '#ffe14a'];
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = bg2; const cx = W / 2, cy = H / 2; for (let i = 0; i < 18; i++) { const a = (i + (f % 4) / 4 * 1) * TAU / 18; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 760, a, a + TAU / 36); g.fill(); }
  const big = 1 + 0.08 * Math.abs(Math.sin(f * 0.9)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const put = (t, y, px, c, k = 1, x = cx) => { g.save(); g.translate(x, y); g.scale(k, k); g.font = SCFONT(px); g.lineWidth = px * 0.2; g.strokeStyle = '#2a0f22'; g.strokeText(t, 0, 0, 900); g.fillStyle = c; g.fillText(t, 0, 0, 900); g.restore(); };
  if (m.pic) { const s = 370; g.drawImage(m.pic, 20, H - s * m.pic.height / m.pic.width * 0.92, s, s * m.pic.height / m.pic.width); put(m.a, 140, 128, f % 2 ? fg : '#ffffff', big, 650); put(m.b || '', 315, 70, '#ffffff', 1, 650); }
  else { put(m.a, m.b ? 165 : 215, 150, f % 2 ? fg : '#ffffff', big); if (m.b) put(m.b, 330, 66, '#ffffff'); }
  scoreUpload();
}
function drawScoreboard(game) {
  if (ST.scoreMode && game) return; // a show is running: the line score comes back after it
  const cv = ST.scoreCanvas, g = cv.getContext('2d'), W = 960, H = 420, B = PARK.def.board; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = B.bg[0]; g.fillRect(0, 0, W, H); g.fillStyle = B.bg[1]; for (let x = -H; x < W; x += 96) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H, 0); g.lineTo(x + H + 48, 0); g.lineTo(x + 48, H); g.fill(); }
  g.fillStyle = B.bar[0]; g.fillRect(0, 0, W, 78); g.fillStyle = B.bar[1]; g.fillRect(0, 70, W, 8);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#2a1430'; g.font = SCFONT(52); g.fillText(B.title, W / 2, 38);
  const cols = clamp(game ? Math.max(game.innings, game.inning) : 9, 3, 12), x0 = 190, cw = (W - x0 - 150) / cols, rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
  g.font = SCFONT(34); for (let i = 0; i < cols; i++) { const now = game && i === game.inning - 1; g.fillStyle = now ? '#ffe14a' : '#aab6ee'; g.fillText(String(i + 1), x0 + cw * (i + 0.5), 112); } g.fillStyle = '#ffe14a'; g.fillText('計', W - 78, 112);
  const teams = game ? game.teams : [{ short: '東', color: '#e8301f', line: [] }, { short: '西', color: '#1f56e0', line: [] }];
  teams.forEach((t, k) => {
    const y = 142 + k * 104, m = t.meta || t, bat = game && !game.over && game.half === k;
    rr(20, y, W - 40, 92, 18, bat ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)'); rr(28, y + 8, 146, 76, 14, m.color); g.fillStyle = '#fff'; g.font = SCFONT(54); g.fillText(m.short, 101, y + 49);
    g.font = SCFONT(Math.min(54, cw * 0.9)); for (let i = 0; i < cols; i++) { const v = t.line[i]; if (v === undefined) continue; if (v > 0) rr(x0 + cw * i + 5, y + 12, cw - 10, 68, 12, '#e8301f'); g.fillStyle = '#fff'; g.fillText(String(v), x0 + cw * (i + 0.5), y + 49); }
    rr(W - 128, y + 8, 100, 76, 14, '#ffe14a'); g.fillStyle = '#2a1430'; g.font = SCFONT(58); g.fillText(String(t.line.reduce((a, b) => a + (b || 0), 0)), W - 78, y + 49);
  });
  g.font = SCFONT(38); g.fillStyle = '#ffffff'; g.fillText(game && game.batter ? `打者　${game.batter.hero.name}` : '今天誰會被打飛？', W / 2, 384);
  if (ST.broken) { // smashed: cracks, dead pixels, a crooked sign
    const r = makeRng(ST.broken); g.fillStyle = 'rgba(10,8,24,.9)'; for (let i = 0; i < 26; i++) g.fillRect(Math.floor(r() * 24) * 40, Math.floor(r() * 11) * 40, 40 * (1 + Math.floor(r() * 3)), 40);
    g.strokeStyle = '#fff'; g.lineWidth = 5; const cx = 300 + r() * 360, cy = 150 + r() * 130; for (let i = 0; i < 13; i++) { let x = cx, y = cy, a = i / 13 * TAU + r() * 0.3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += Math.cos(a) * (30 + r() * 60); y += Math.sin(a) * (30 + r() * 60); a += (r() - 0.5) * 0.9; g.lineTo(x, y); } g.stroke(); }
    g.save(); g.translate(cx, cy); g.rotate(-0.14); rr(-190, -52, 380, 104, 10, '#ffe14a'); g.fillStyle = '#c8261c'; g.font = SCFONT(70); g.fillText('故障中', 0, 6); g.restore();
  }
  scoreUpload();
}

function drawStadium() {
  const gl = R.gl;
  // sky
  gl.disable(gl.DEPTH_TEST);
  let pr = PARK.sky; gl.useProgram(pr.p);
  gl.uniformMatrix4fv(pr.u.uVP, false, R.vp); gl.uniform3fv(pr.u.uCam, R.camPos); gl.uniform1f(pr.u.uTime, R.time); gl.uniform1f(pr.u.uGloom, R.gloom || 0);
  glDrawMesh(ST.sky);
  gl.enable(gl.DEPTH_TEST);
  // ground
  pr = PARK.ground; gl.useProgram(pr.p); gl.uniform1f(pr.u.uTime, R.time);
  gl.uniformMatrix4fv(pr.u.uVP, false, R.vp); gl.uniform1f(pr.u.uPx, 0.075); gl.uniform1f(pr.u.uSnow, W8.lookKind === 'snow' ? W8.mix : 0);
  glSetLightUniforms(pr);
  glDrawMesh(ST.ground);
  glDrawMesh(ST.mound);
  // meshes
  pr = PROG.mesh; gl.useProgram(pr.p);
  gl.uniformMatrix4fv(pr.u.uVP, false, R.vp);
  gl.uniformMatrix4fv(pr.u.uM, false, m4());
  glSetLightUniforms(pr);
  gl.uniform2f(pr.u.uUVScale, 1, 1);
  gl.activeTexture(gl.TEXTURE0);
  let isFar = 0;
  for (const m of ST.meshes) {
    if (m.net || (m.base && ST.awol === m.base)) continue;
    if ((m.far || 0) !== isFar) { isFar = m.far || 0; gl.uniformMatrix4fv(pr.u.uM, false, isFar ? FAR_M : m4()); }
    gl.bindTexture(gl.TEXTURE_2D, m.tex);
    gl.uniform1i(pr.u.uTex, 0);
    gl.uniform4f(pr.u.uTint, 1, 1, 1, 1);
    gl.uniform1f(pr.u.uEmis, m.emis || 0); gl.uniform2f(pr.u.uUVOff, m.led ? R.time * (LED.mode === 'hr' ? 0.09 : 0.03) % 1 : 0, 0);
    glDrawMesh(m.mesh);
  }
  if (isFar) gl.uniformMatrix4fv(pr.u.uM, false, m4());
  drawMovers(pr);
  drawFlags(); drawCrowd();
  // the backstop net goes last, see-through; it only makes sense from inside the park: seen from above it is a scribble over the grass
  const C = R.camPos, inPark = Math.hypot(C[0], C[2]) < boundaryR(Math.atan2(C[0], -C[2])), see = inPark ? 0.26 * clamp((7 - C[1]) / 2.5, 0, 1) : 0; if (see < 0.01) return;
  pr = PROG.mesh; gl.useProgram(pr.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(pr.u.uSee, see); gl.uniform1f(pr.u.uEmis, 0.4);
  for (const m of ST.meshes) if (m.net) { gl.bindTexture(gl.TEXTURE_2D, m.tex); glDrawMesh(m.mesh); }
  gl.uniform1f(pr.u.uSee, 0); gl.depthMask(true); gl.disable(gl.BLEND);
}
