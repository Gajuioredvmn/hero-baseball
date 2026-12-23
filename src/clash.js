// ===== clash.js : 牆頂對決: a ball on its way out of the park meets a god on top of the wall. First both show their hand, then it is strength against strength =====
// what the batter can put into the ball, and what the fielder can answer with. DEF[i] beats ATT[i]; ATT[i] beats DEF[(i + 1) % 3]; the third pair is even
const ATT = [
  { id: 'fire', n: '烈火球', c: ['#a5160a', '#ff4d17', '#ffc22e'], why: '太燙了，抓不住！' },
  { id: 'spin', n: '旋風球', c: ['#04625f', '#10bfab', '#b9ffe8'], why: '鑽過去了，頂不住！' },
  { id: 'heavy', n: '千斤球', c: ['#3a0f7c', '#8b3ae3', '#e0b6ff'], why: '太重了，卸不掉！' },
];
const DEF = [
  { id: 'give', n: '卸力', c: ['#0d4f8f', '#23a4f0', '#c8f0ff'], why: '順勢一帶，火就散了！' },
  { id: 'grip', n: '死抓', c: ['#8a5200', '#ffae12', '#fff0a0'], why: '掐住了，轉不動！' },
  { id: 'brace', n: '硬頂', c: ['#1c6a1e', '#4cc638', '#dcff9c'], why: '腰馬合一，頂住了！' },
];
// what each of them likes to do [with the ball, at the wall], and how often he changes his mind at the last moment
const HABIT = {
  houyi: [0, 1, 0.1], fujin: [1, 0, 0.35], kintaro: [2, 2, 0], bajie: [2, 2, 0.05], nezha: [0, 1, 0.2], susanoo: [0, 2, 0.1], tengu: [1, 1, 0.3], wujing: [2, 2, 0],
  wukong: [1, 1, 0.55], kitsune: [1, 0, 0.6], issun: [1, 2, 0.2], urashima: [2, 0, 0.3], zeus: [0, 2, 0.1], loki: [1, 0, 0.75], hades: [2, 1, 0.25], heracles: [2, 2, 0],
  hermes: [1, 0, 0.4], athena: [1, 2, 0.4], achilles: [0, 1, 0.05], odin: [2, 2, 0.35], apollo: [0, 1, 0.1], medusa: [1, 1, 0.3], thor: [2, 2, 0], chronos: [2, 0, 0.3],
};
function clashPrograms() {
  PROG.clash = glProgram(`layout(location=0) in vec2 aCorner; out vec2 vUV; void main(){ vUV = aCorner; gl_Position = vec4(aCorner*2.0-1.0, 0.0, 1.0); }`, `in vec2 vUV; out vec4 o;
uniform int uM, uKd; uniform float uT, uAsp, uTap, uFl; uniform vec2 uO, uP, uQ, uS1, uS2, uH, uB; uniform vec3 uW; uniform mat3 uC, uD, uE, uF; // three colours each: dark, middle, light
const vec3 INK = vec3(.11,.055,.13);
float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float tri(float x){ return abs(fract(x)*2.-1.); }
float T, N; // time, and the same in steps: drawn frames, not a smooth film
vec4 over(vec4 a, vec3 c, float k){ return vec4(mix(a.rgb, c, k), a.a + (1.-a.a)*k); }
// a body of flame standing round somebody: u = 0 at his middle, 1 = as tall as he is. 0 outside, else 1 ink, 2 dark, 3 mid, 4 light
float flame(vec2 u, float seed){
  float a = atan(u.x, u.y + .3), up = .5 + .5*cos(a); u.x += .06*sin(u.y*5. - T*9. + seed);
  float sp = pow(tri(a*2.23 + seed + .05*sin(T*7. + seed)), 1.4)*.27*up + pow(tri(a*4.77 - seed*2. + N*.37), 1.6)*.14*up;
  float R = mix(.44, .56, up) + sp + .04*vn(vec2(a*3., N*3.)), v = length(vec2(u.x*1.3, u.y))/R;
  return v > 1. ? 0. : v > .94 ? 1. : v > .84 ? 2. : v > .68 ? 3. : 4.;
}
vec3 tone(mat3 c, float k){ return k < 1.5 ? INK : k < 2.5 ? c[0] : k < 3.5 ? c[1] : c[2]; }
// a beam of force from a to b, w0 wide at the hands and w1 at the front
vec4 beam(vec4 acc, vec2 z, vec2 a, vec2 b, float w0, float w1, mat3 c, int kd, float dir){
  vec2 d = b - a; float L = length(d); d /= L; float s = dot(z - a, d), q = dot(z - a, vec2(-d.y, d.x)), t = clamp(s/L, 0., 1.), w = mix(w0, w1, t);
  w *= 1. + .13*sin(s*42. - T*38.) + .3*(vn(vec2(s*26. - T*17., sign(q)*4.)) - .5); if(kd==0) w *= 1. + .5*pow(tri(s*11. - T*6. + sign(q)*.3), 2.); if(kd==2) w *= 1. + .16*step(.0, sin(s*60. - T*16.));
  float e = s < 0. ? length(vec2(s, q))/(w*1.25) : abs(q)/w; if(s > L || e > 1.16) return acc;
  vec3 col = e > 1. ? INK : e > .8 ? c[0] : e > .52 ? c[1] : e > .3 ? c[2] : vec3(1.);
  if(kd==1 && e < .92 && e > .22) col = mix(col, vec3(1.), step(.3, sin(s*70. + q/w*3.4 - T*24.)));
  if(kd==2 && e < 1. && e > .3) col = mix(col, c[0], step(.35, sin(s*60. - T*16.)));
  return over(acc, col, 1.);
}
void main(){
  T = uT; N = floor(T*13.); vec2 z = (vUV-.5)*vec2(uAsp,1.), A = normalize(uQ-uP), Np = vec2(-A.y,A.x), p = z - uO; float s = dot(p,A), q = dot(p,Np), r = length(p), an = atan(p.y,p.x);
  float j = .055*(tri(q*4.3 + h1(N)) - .5) + .035*(tri(q*11. + h1(N+3.)) - .5) + .012*(tri(q*31. - h1(N+5.)) - .5), d = s - j;
  if(uM == 0){
    bool opp = d > 0.; vec3 c0 = opp ? uD[0] : uC[0], c1 = opp ? uD[1] : uC[1], c2 = opp ? uD[2] : uC[2]; float sg = opp ? -1. : 1.;
    // two gales blowing at each other
    float g1 = vn(vec2(q*13. + sg*3., s*2.1 - sg*T*5.2)), g2 = vn(vec2(q*41., s*3.4 - sg*T*9.));
    vec3 c = mix(c0, c1, step(.44, g1 + .16*(1. - min(1., abs(s)*1.6)))); c = mix(c, mix(c1, c2, .55), step(.7, g2)*step(.34, g1)); c = mix(c, mix(c1, vec3(1.), .8), step(.9, g2));
    float ed = smoothstep(.95, .2, r); c = mix(c*.62, c, step(.38, ed + .16*(vn(vec2(an*7., N*.7)) - .5))); // darker away from the fight
    vec2 g = vec2(z.x + z.y, z.x - z.y)*34., f = fract(g) - .5; c *= 1. - .2*step(length(f), .66*smoothstep(.3, .85, r));
    c = mix(c, mix(c2, vec3(1.), .35), step(abs(d), .05 + .02*vn(vec2(q*20., N))));
    float fl = flame((z - uS2)/uH.y, 1.7); if(fl > .5) c = tone(uF, fl);
    float w = .0085 + .012*h1(floor(q*7.) + N); c = mix(c, INK, step(abs(d), w + .011)); c = mix(c, vec3(1.), step(abs(d), w));
    o = vec4(mix(c, vec3(1.), uFl*.6), 1.); return;
  }
  vec4 k = vec4(0.);
  if(uB.y > .01) k = beam(k, z, uQ, uO, uW.z*uB.y, uW.y*.62*mix(.6,1.,uB.y), uF, uKd > 9 ? 9 : (uKd < 3 ? uKd : 9), -1.);
  { float fl = flame((z - uS1)/uH.x, .4); if(fl > .5) k = over(k, tone(uE, fl), 1.); }
  if(uB.x > .01) k = beam(k, z, uP, uO, uW.x*uB.x, uW.y*.62*mix(.6,1.,uB.x), uE, uKd > 2 ? uKd - 3 : 9, 1.);
  // forks of lightning out of the middle
  for(int i=0;i<4;i++){ float fi = float(i), a = 6.2831853*h1(fi*7.7 + N*.5), c = cos(a), sn = sin(a), x = p.x*c + p.y*sn, y = -p.x*sn + p.y*c, Ln = uW.y*(1.7 + 2.1*h1(fi + N)); if(uB.x + uB.y < 1.2 || x < 0. || x > Ln) continue;
    y += (tri(x*13. + fi*.7 + N*.31) - .5)*.075*min(1., x*8.) + (tri(x*31. - fi) - .5)*.02; float w = .0085*(1. - x/Ln) + .001; k = over(k, INK, step(abs(y), w + .007)); k = over(k, vec3(1.), step(abs(y), w)); }
  // the front itself: a star, white hot
  { float R = uW.y*(1. + .18*tri(an*1.43 + T*1.3) + .16*tri(an*2.55 - T*2.1) + .1*uTap), v = r/R; bool opp = d > 0.; vec3 a1 = opp ? uF[1] : uE[1], a2 = opp ? uF[2] : uE[2];
    if(uB.x < .05 || uB.y < .05){ // nobody has met it yet: it is all the batter's
      a1 = uB.y > uB.x ? uF[1] : uE[1]; a2 = uB.y > uB.x ? uF[2] : uE[2]; }
    if(v < 1.07) k = over(k, INK, 1.); if(v < .97) k = over(k, a1, 1.); if(v < .78) k = over(k, a2, 1.); if(v < .56) k = over(k, vec3(1.), 1.);
    int kd = uKd < 3 ? uKd : uKd < 9 ? uKd - 3 : 9; if(kd == 1 && v < .97 && v > .3) k = over(k, vec3(1.), step(.25, sin(an*3. - log(r + .01)*7. - T*16.))); if(kd == 2 && v < .97 && v > .3) k = over(k, a1*.5, step(.2, sin(v*22. - T*18.)));
  }
  // every push sends a ring outwards
  if(uTap > 0.){ float R = uW.y*(1. + (1.-uTap)*3.2), w = .012*uTap; k = over(k, INK, step(abs(r-R), w + .004)*.8); k = over(k, vec3(1.), step(abs(r-R), w)); }
  o = vec4(mix(k.rgb, vec3(1.), uFl*.7), k.a);
}`, ['aCorner']);
}

// how they stand against it. k: -1 being overrun .. 1 on top
const CPOSE = {
  glove(t, k, side, own) { // both hands behind the mitt, one leg back. Seen from behind he pushes up past his own head; from the front, under his chin
    const j = Math.sin(t * 55) * 0.007 * (1 - 0.5 * Math.max(0, k)), b = clamp(-k, 0, 1), f = clamp(k, 0, 1), P = { root: [j, 0.36 - 0.05 * b, 0.02 - 0.1 * b + 0.05 * f], pitch: 0.2 - 0.46 * b + 0.12 * f, hPitch: -0.06 + 0.16 * b, yaw: 0, cYaw: 0,
      hL: [-0.09 + j, 0.6 - 0.03 * b, 0.45 - 0.12 * b + 0.03 * f], hR: [0.05 + j, 0.53 - 0.03 * b, 0.39 - 0.12 * b + 0.03 * f], eL: [-0.6, 0.35, 0.1], eR: [0.6, 0.35, 0.1], fL: [-0.17, 0.05, 0.2 - 0.06 * b], fR: [0.21, 0.05, -0.24 - 0.04 * b], kL: [-0.4, 0.3, 0.8], kR: [0.5, 0.25, 0.4], glove: 'L', expr: 'shout' };
    if (own) { const m = side === 'L' ? 1 : -1; Object.assign(P, { yaw: -0.2 * m, cYaw: -0.35 * m, roll: -0.06 * m, hYaw: 0.5 * m, hL: [0.34 * m + j, 0.98 - 0.12 * b, 0.4 - 0.1 * b], hR: [0.42 * m + j, 0.84 - 0.12 * b, 0.3 - 0.1 * b], eL: [-0.2 * m, 0.5, 0.5], eR: [0.75 * m, 0.45, 0] }); if (m < 0) { const q = P.hL; P.hL = P.hR; P.hR = q; } }
    return side === 'L' ? P : own ? Object.assign(P, { glove: 'R' }) : mirrorPose(P);
  },
  bat(t, k, hero, own) { // chest to the ball, the weapon across, everything he has behind it
    const st = hero.stance || {}, b = clamp(-k, 0, 1), f = clamp(k, 0, 1), j = Math.sin(t * 55) * 0.006, P = (hero.archer ? bowBunt : buntPose)(t, 0.68, 0.4); P.root = [P.root[0] - 0.05 * f + 0.07 * b + j, P.root[1] - 0.02 * b, P.root[2] + 0.02 * f]; P.pitch = 0.24 - 0.3 * b + 0.12 * f; P.expr = 'shout';
    if (hero.look.bat && hero.look.bat.t === 'fan') { P.hL = vadd(P.hL, [0.02, -0.17, 0.08]); P.hR = vadd(P.hR, [0.02, -0.17, 0.08]); } // broad enough to hide his face
    return hero.bats === 'L' && !own ? mirrorPose(P) : P; // from behind, a left-hander's bat would be out of sight
  },
};
// the ball held up for all to see; and head over heels into the sky
CPOSE.got = (t, side) => { const u = Math.abs(Math.sin(t * 7)) * 0.03, P = { root: [0, 0.43 + u, 0], hPitch: -0.16, pitch: -0.04, hL: [-0.44, 1.02 + u, 0.12], hR: [0.25, 0.47, 0.04], eL: [-0.7, 0.62, -0.1], eR: [0.6, 0.55, -0.15], fL: [-0.12, 0.05, 0.02], fR: [0.12, 0.05, -0.02], fist: 'R', glove: 'L', expr: 'shout' }; return side === 'L' ? P : mirrorPose(P); };
CPOSE.blown = t => ({ root: [0, 0.4, 0], pitch: -0.5 - t * 3, hR: [0.5, 0.72, 0.1], hL: [-0.5, 0.72, 0.1], fR: [0.26, 0.12, 0.3], fL: [-0.26, 0.12, 0.3], expr: 'ko' });
const hexs = l => l.map(q => typeof q === 'string' ? RGB(q) : q), ptx = t => [...t].map(c => `<b class="pt" data-t="${c}">${c}</b>`).join('');
const CLASH = {
  c: null, always: false, base: [0, 300, 0], // staged far above the park, so nothing of it gets into the picture
  force(p, att) { const g = G; return att ? 0.94 + (p.st.pow - 6) * 0.04 + clamp(((g.contact && g.contact.ev) || 38) - 38, -6, 8) * 0.008 + (p.awake ? 0.12 : 0) - (p.hurt ? 0.08 : 0) : 0.94 + (TAC.glove(p) - 6) * 0.032 + (p.st.arm - 6) * 0.014 + (p.hero.passive.id === 'skyLeap' ? 0.1 : 0) - (p.hurt ? 0.08 : 0); },
  like(p, att) { const h = HABIT[p.hero.id] || [0, 0, 0]; return rand() < 0.5 ? h[att ? 0 : 1] : Math.floor(rand() * 3); },
  // for his card in the album: what to expect of him up there
  habit(h) {
    const [a, d, t] = HABIT[h.id] || [0, 0, 0], w = !t ? '直來直往，從來不變招。' : t < 0.15 ? '幾乎不變招，看到什麼就是什麼。' : t < 0.3 ? '偶爾會中途變招。' : t < 0.5 ? '常常中途變招，別太早出手。' : '最愛騙人，等他變完招再出手。';
    return `<div class="cdAb wall"><svg viewBox="0 0 32 44" aria-hidden="true"><use href="#cl-${ATT[a].id}" x="6" y="0" width="20" height="20"/><use href="#cl-${DEF[d].id}" x="6" y="23" width="20" height="20"/></svg><div><b><small>牆頂</small>${ATT[a].n}・${DEF[d].n}</b><p>最愛用這兩招。${w}</p></div></div>`;
  },
  // who got the better of it: 1 the fielder, -1 the batter, 0 neither
  judge: (a, d) => d === a ? 1 : d === (a + 1) % 3 ? -1 : 0,
  // ---------- begin and end ----------
  start(b) {
    const A = FLD.rob, f = A && A.f; if (!PROG.clash || !f || f.ko || f.hasBall || !G || G.autoAll || G.phase !== 'play' || G.scene || A.over) return false; const D = G.isUserDefense(); if (!D && !G.isUserOffense()) return false;
    const B = G.batter, me = D ? f : B, op = D ? B : f, C = this.c = { b, f, B, D, me, op, v: vcopy(b.vel), p: vcopy(b.pos), st: 'hit', t: 0, T: 0, x: 0, vis: D ? 0.5 : -0.5, imp: 0, tap: 0, n: 0, pow: [0, 0], mine: -1, trickAt: 0, his: this.like(op, !D), fl: 0, surge: 0, nextS: rrange(0.6, 1.1), held: false, sh: 0, win: null,
      fm: this.force(me, !D), fo: this.force(op, D), lv: { easy: 0.38, normal: 0.5, hard: 0.62 }[G.diffName] || 0.5, lim: ({ easy: 3.4, normal: 2.7, hard: 2.1 }[G.diffName] || 2.7) + (this.seen() < 1 ? 3.2 : this.seen() < 3 ? 1.2 : 0), sp: [makeHeroSprite(me.hero), makeHeroSprite(op.hero)] };
    C.jump = D ? (A.got === 2 ? 0.14 : A.got === 1 ? 0.07 : A.got === 0 ? -0.08 : -0.04) : 0.12 * clamp((((G.contact && G.contact.q) || 0) - 0.55) / 0.45, 0, 1); /* met it squarely: a head start */ C.trick = rand() < ((HABIT[op.hero.id] || [])[2] || 0) * ({ easy: 0.4, normal: 1, hard: 1.35 }[G.diffName] || 1) ? rrange(0.75, 1.25) : 0; C.rage = G.teams[op.side].gauge >= 100 && rand() < ({ easy: 0.3, normal: 0.6, hard: 0.85 }[G.diffName] || 0.6) ? rrange(0.9, 1.9) : 0;
    b.state = 'duel'; FX.soft.length = 0; FX.parts.length = 0; /* no comet tail, no sparkle: it is not going anywhere */ A.over = true; b.hr = false; b.locked = true; b.visible = true; if (FLD.ask) FLD.ask = null; UI.ring(null); G.slowT = 0; G.slowmo = 1; G.timeScale = 1; G.launchCam = 0; G.camHold = 0; UI.clearBaseBtns && UI.clearBaseBtns();
    const S = C.S = { name: 'clash', dur: 1e9, shot: 0, marks: [], paint: true, key: () => S.shot, upd: (t, dt) => this.update(dt), cam: vf => this.cam(vf), tap: e => this.touch(e), end: () => this.finish(), skip: () => this.skip() };
    this.set('hit'); G.startScene(S); this.onWall(0); return true;
  },
  set(st) { const C = this.c; C.st = st; C.t = 0; },
  // the first few times there is longer to read the cards
  seen(more) { let n = this.n0; if (n === undefined) { try { n = +localStorage.getItem('hb_clash') || 0; } catch (e) { n = 0; } } if (more) { n++; try { localStorage.setItem('hb_clash', n); } catch (e) { } } return (this.n0 = n); },
  drop() { if (!this.c) return; this.c = null; this.dom.close(true); SFX.hum(false); }, // the game was called off in the middle of it
  // ---------- what happens ----------
  update(dt) {
    const C = this.c; if (!C) return; C.t += dt; C.T += dt; C.tap = Math.max(0, C.tap - dt * 4.5); C.fl = Math.max(0, C.fl - dt * 4.5); C.sh = Math.max(0, C.sh - dt * 2.2); const S = C.S, b = C.b, D = C.D;
    if (MAIN.auto) this.bot(dt); if (C.st === 'hit') { this.onWall(dt); if (C.t > 0.72) this.toPick(); return; }
    if (C.st === 'pick') { // the ball comes nearer all the time: that is the clock
      const u = clamp(C.t / C.lim, 0, 1); C.vis = D ? lerp(0.95, -0.45, u) : lerp(-0.7, 0.75, u); C.pow = D ? [0, 0.55 + 0.45 * u] : [0.55 + 0.45 * u, 0]; C.orb = 0.92 + 0.1 * Math.sin(C.T * 16); this.dom.time(1 - u);
      if (C.trick && C.t > C.trick) { C.trick = 0; C.his = (C.his + 2) % 3; this.hand(); this.word('變招！', 'fake'); C.sh = 0.8; C.fl = 0.5; SFX.warp(); }
      if (u >= 1) this.pick(-1); return;
    }
    if (C.st === 'show') { C.vis = lerp(C.vis, C.t < 0.3 ? 0 : clamp(C.x, -0.9, 0.9), 1 - Math.exp(-dt * 16)); C.pow = C.pow.map(v => Math.min(1, v + dt * 5)); C.orb = 1 + 0.35 * Math.max(0, 1 - C.t * 4); if (C.t >= 0.3 && !C.told) this.tell(); if (C.t > 1.15) { this.set('push'); this.dom.go(true); } return; }
    if (C.st === 'push') {
      C.surge -= dt; C.lull -= dt; if ((C.nextS -= dt) < 0) { C.nextS = rrange(1.0, 1.6); C.surge = 0.42; C.lull = 0.85; C.sh = 0.9; this.shout(C.op, ['喝啊！', '唔喔喔！', '吼！', '哈啊！'][Math.floor(rand() * 4)]); SFX.surge(); }
      if (C.rage && C.t > C.rage) { C.rage = 0; G.teams[C.op.side].gauge = 0; UI.updateGauges(); C.impO = 0.46; C.surge = 0.5; C.fl = 0.9; C.sh = 1.4; this.word(C.op.hero.active.name + '！！', 'foe'); SFX.special(C.op.side); FX.hitstop = 0.1; }
      if (C.held && (C.hT = (C.hT || 0) + dt) > 0.19) { C.hT = 0; this.shove(true); }
      const g = Math.min(C.imp, C.imp * dt * 10 + 0.0015), q = (C.impO || 0) * Math.min(1, dt * 9); C.imp -= g; C.impO = (C.impO || 0) - q; C.x += g - q - C.lv * C.fo * (C.surge > 0 ? 1.7 : C.lull > 0 ? 0.62 : 1) * dt;
      C.vis = lerp(C.vis, clamp(C.x, -1.05, 1.05), 1 - Math.exp(-dt * 11)) + gauss() * 0.004; C.orb = 1 + 0.12 * Math.sin(C.T * 40) * (0.4 + Math.abs(C.x)) + 0.12 * C.tap; C.sh = Math.max(C.sh, 0.12 + 0.25 * Math.min(1, C.t / 3)); C.zoom = -2.5 * Math.min(1, C.t / 3.4); SFX.humSet(C.vis, C.t / 3.4); this.dom.nums();
      this.sparks(dt); if (Math.floor(C.t * 2.2) !== C.sfx) { C.sfx = Math.floor(C.t * 2.2); const a = rand() * TAU, q = rrange(105, 160); if (C.scr && C.sfx % 2) FX.sfxWord(C.scr[0] + Math.cos(a) * q * 1.1, C.scr[1] + Math.sin(a) * q * 0.85, /* round the ball, not on top of it */ ['嘎嘎嘎', '轟轟轟', '滋滋滋', '咚咚咚'][Math.floor(rand() * 4)], 't0'); }
      const lim = 3.4 + (C.ot ? 0.9 : 0); if (C.x >= 1) this.settle(true); else if (C.x <= -1) this.settle(false); else if (C.t > lim) { if (Math.abs(C.x) < 0.08 && !C.ot) { C.ot = 1; this.word('頂住！！', 'mid'); } else this.settle(C.x > 0); }
      return;
    }
    if (C.st === 'end') { C.vis = lerp(C.vis, C.win ? 1.35 : -1.35, 1 - Math.exp(-dt * 9)); C.orb = 1 + C.t * 2.4; C.sh = 1; if (C.t > 0.28) C.fl = Math.min(1, (C.t - 0.28) * 5); if (C.t > 0.6) this.toOut(); return; }
    if (C.st === 'out') { this.after(dt); if (C.t > (C.win === D ? 2.1 : 1.95)) { if (!G.dojo) S.t = S.dur = 0; else if (!C.asked) { C.asked = true; this.dom.ask(); } } }
  },
  colours() { const C = this.c, T = p => ({ E: ['#8f0d12', '#e5301f', '#ffb02e'], W: ['#0c2a86', '#1f5be0', '#6fd0ff'] })[p.hero.team], au = p => { const a = AURA[p.hero.id]; return [a.c.map(v => v * 0.42), a.c, a.c.map((v, i) => Math.min(1, 0.25 + 0.75 * a.c2[i]))]; }, mv = (l, i, p) => i < 0 ? au(p) : hexs(l[i].c);
    C.col = [hexs(T(C.me)), hexs(T(C.op)), mv(C.D ? DEF : ATT, C.D ? C.mine : C.mine < 0 ? 0 : C.mine, C.me), mv(C.D ? ATT : DEF, C.his, C.op)]; C.kd = C.D ? C.his : C.mine < 0 ? 9 : C.mine + 3; },
  toPick() { const C = this.c; this.hush(); C.S.shot = 1; this.set('pick'); C.fl = 1; this.colours(); UI.board && 0; this.dom.open(); this.hand(); SFX.clack(); MUSIC.duck(0.4); SFX.hum(true); STAGE.clearBack(0); },
  // the other side shows what it is up to
  hand() { this.colours(); this.dom.his(); SFX.whoosh(0.6); },
  pick(i) {
    const C = this.c; if (!C || C.st !== 'pick') return; if (C.trick) { C.trick = 0; C.his = (C.his + 2) % 3; C.fooled = true; } // he only pretended
    C.mine = i; const v = i < 0 ? -1 : C.D ? this.judge(C.his, i) : -this.judge(i, C.his); C.ver = v; C.x = clamp(v * 0.4 + C.jump + (v > 0 ? 0.12 * Math.max(0, 1 - C.t / 2.8) : 0) + (C.fm - C.fo) * 0.4, -0.72, 0.72); this.colours(); if (C.fooled) this.dom.his(); this.dom.chose(i); SFX.taiko(); this.set('show');
  },
  tell() { // so who saw through whom?
    const C = this.c, D = C.D, a = D ? C.his : C.mine, d = D ? C.mine : C.his, good = C.ver > 0; C.told = true; C.fl = 0.9; C.sh = 1.2; SFX.bomb(); buzz([30, 30, 60]);
    this.seen(true); if (C.mine < 0) this.word('發呆了！', 'foe', '沒出招，只能硬吃'); else if (!C.ver) this.word('勢均力敵！', 'mid', '看誰力氣大'); else this.word(good ? '看穿了！' : C.fooled ? '被騙了！' : '被剋住了！', good ? 'own' : 'foe', D === good ? DEF[d].why : ATT[a].why);
  },
  shove(soft) { const C = this.c; if (!C || C.st !== 'push') return; const gap = C.T - (C.last === undefined ? -9 : C.last); C.last = C.T; C.imp += 0.095 * C.fm * (soft ? 0.9 : Math.min(1, gap / 0.135)); /* faster than that and his arms cannot follow: brains count too */ C.tap = 1; C.n++; C.sh = Math.max(C.sh, 0.35); SFX.shove(C.n); if (C.n % 3 === 0) buzz(12); this.dom.hit(); },
  burst() { // everything he has been saving up
    const C = this.c; if (!C || C.st !== 'push') return; const T = G.teams[C.me.side]; if (T.gauge < 100) return; T.gauge = 0; UI.updateGauges(); this.dom.sp(); C.imp += 0.6; C.lull = 0.8; C.surge = 0; C.fl = 1; C.sh = 1.6; FX.hitstop = 0.14; this.word(C.me.hero.active.name + '！！', 'own'); SFX.special(C.me.side); buzz([60, 30, 120]);
  },
  settle(win) { const C = this.c; if (C.win !== null) return; C.win = win; this.set('end'); this.dom.go(false); SFX.hum(false); SFX.bomb(); SFX.boomLow(); buzz([90, 40, 160]); this.shout(win ? C.op : C.me, win ? '哇啊啊！' : '嗚哇啊！'); },
  // no noise left over from the picture before
  hush() { if (FX.layer) for (const e of FX.layer.querySelectorAll('.sfxw')) e.remove(); },
  toOut() { const C = this.c, D = C.D, held = C.win === D; this.hush(); C.S.shot = 2; this.set('out'); this.dom.close(); this.stand(); C.f.koFly = null;
    if (held) { this.word('沒收！！', D ? 'own' : 'foe', D ? `${C.f.hero.name}把球搶回來了！` : `被${C.f.hero.name}攔下來了……`); this.act(C.f, t => CPOSE.got(t, C.f.gloveHand)); setFace(C.f, 'win', 3); crowdReact(G.teams[C.f.side].meta.id, 1.55, 4); SFX.crowdRoar(2.2); SFX.choir(); C.b.visible = false; if (D) SHOW.confetti = 1.6; }
    else { const n = C.nrm; this.word('轟飛！！', D ? 'foe' : 'own', D ? `${C.f.hero.name}連人帶球飛出去了` : '誰都攔不住！'); this.act(C.f, t => CPOSE.blown(t)); setFace(C.f, 'shock', 3); C.f.koFly = { t: 0, v: [n[0] * 7 - n[2] * 1.4, 13.5, n[2] * 7 + n[0] * 1.4] }; C.b.pos = vadd(C.f.pos, [n[0] * 0.4, C.f.lift + 0.9, n[2] * 0.4]); C.bv = [n[0] * 12, 7.5, n[2] * 12]; SFX.bomb(); FX.shake = 0.8; FX.burst(C.b.pos, [1, 0.8, 0.3], 34, 8, 0.12); crowdReact(G.teams[C.B.side].meta.id, 1.55, 4); }
  },
  // ---------- on the wall, in the park itself ----------
  act(f, p) { f.setAnim('act', { f: p }); const s = f.sprite; s.pose = p(0); s.pos = vcopy(f.pos); s.lift = f.lift; s.yaw = f.yaw; }, // there and then: the picture has just been cut
  stand() { // both feet on the padding on top of the fence, or in the air above it when the ball is that high
    const C = this.c, f = C.f, r = Math.hypot(C.p[0], C.p[2]) || 1, n = C.nrm = [C.p[0] / r, 0, C.p[2] / r]; f.pos = [n[0] * (r + 0.27), 0, n[2] * (r + 0.27)]; f.lift = C.st === 'out' ? FIELD.fenceH : Math.max(FIELD.fenceH, C.p[1] - 1.0); f.liftV = 0; C.up = f.lift; f.vel = [0, 0, 0]; f.yaw = Math.atan2(-n[0], -n[2]); f.sprite.visible = true;
  },
  onWall(dt) {
    const C = this.c, f = C.f, b = C.b; if (!C.hitOn) { C.hitOn = true; this.stand(); f.setAnim('stand'); setFace(f, 'effort', 3); const n = C.nrm, k = f.sprite.scale || 1; b.pos = vadd(f.pos, [-n[0] * 0.55 * k, f.lift + 0.72 * k, -n[2] * 0.55 * k]); FX.hitstop = 0.09; FX.shake = 0.7; SFX.crack(1, 46, 2); SFX.punch(); SFX.boomLow(); FX.burst(b.pos, [1, 0.95, 0.6], 16, 7, 0.07); comic(vadd(b.pos, [0, 0.35, 0]), '鏘——！！', 't2'); UI.say(C.D ? `${f.hero.name}在牆頂擋住了這一球！` : `什麼！${f.hero.name}跳上牆頂擋住了！`, 2); MUSIC.play('clutch'); buzz([60, 30, 60]); }
    if (f.anim.k !== 'act') this.act(f, t => CPOSE.glove(t, -0.2, f.gloveHand)); /* what is left of the play may still have had him jumping */ f.lift = C.up; f.liftV = 0; f.pos = vadd(f.pos, [C.nrm[0] * dt * 0.12, 0, C.nrm[2] * dt * 0.12]); const k = f.sprite.scale || 1; b.pos = vadd(f.pos, [-C.nrm[0] * 0.55 * k + gauss() * 0.012, f.lift + 0.72 * k + gauss() * 0.012, -C.nrm[2] * 0.55 * k]);
    if (rand() < dt * 60) { const d = vnorm([gauss() - C.nrm[0], gauss(), gauss() - C.nrm[2]]); FX.emit({ x: b.pos[0], y: b.pos[1], z: b.pos[2], vx: d[0] * 6, vy: d[1] * 6, vz: d[2] * 6, life: 0.3, size: 0.13, r: 1, g: 0.85, b: 0.4 }); }
  },
  after(dt) {
    const C = this.c, b = C.b, f = C.f; if (C.win === C.D) { f.liftV = 0; f.lift = FIELD.fenceH + Math.abs(Math.sin(Math.min(C.t, 0.9) * 7)) * 0.12 * Math.max(0, 0.9 - C.t);
      if (f.sprite.J && f.anim.k === 'act') { b.pos = this.tip(f); b.visible = C.t > 0.04; } return; }
    if (C.t > 2.4) { b.visible = false; return; }
    C.bv[1] -= 6 * dt; b.pos = vmad(b.pos, C.bv, dt); for (let i = 0; i < 2; i++) FX.emit({ x: b.pos[0] + gauss() * 0.08, y: b.pos[1] + gauss() * 0.08, z: b.pos[2] + gauss() * 0.08, life: 0.5, size: 0.5, r: 1, g: 0.55 + rand() * 0.3, b: 0.2, a: 0.8, soft: true });
  },
  // half in, half out of the end of the mitt
  tip(f) { const J = f.sprite.J, k = f.gloveHand, h = J['ha' + k]; return f.sprite.localToWorld(vmad(h, vnorm(vsub(h, J['el' + k])), 0.22 * (f.sprite.look._body.arm > 1.25 ? 1.24 : 1))); },
  cam(vf) {
    const C = this.c, n = C.nrm || [0, 0, -1], w = [-n[2], 0, n[0]], q = [C.f.pos[0], C.f.lift, C.f.pos[2]], base = vmad([C.p[0], 0, C.p[2]], n, 0.27);
    if (C.S.shot === 2) { const y = FIELD.fenceH; if (C.win === C.D) { const k = smooth(clamp(C.t / 1.6, 0, 1)); return { eye: vadd(vmad(vmad(base, n, -4.4 + 0.7 * k), w, 1.5 - 0.5 * k), [0, y - 0.5 + 1.15 * k, 0]), tgt: vadd(base, [0, y + 0.5 + 0.1 * k, 0]), fov: vf(38, 38, 58), focus: [4.4, 26], snap: 9 }; }
      if (C.t > 1.45 && C.last) return C.last; // he is gone: the picture stays where it lost him
      return (C.last = { eye: vadd(vmad(vmad(base, n, -7.5), w, 2.6), [0, 1.3, 0]), tgt: vlerp(vadd(base, [0, y + 0.6, 0]), [q[0], q[1] + 0.4, q[2]], 0.75), fov: vf(46, 40, 62), focus: [12, 80], snap: 9 }); }
    return { eye: vadd(vmad(vmad(base, n, -2.6), w, 2.7), [0, q[1] + 0.95, 0]), tgt: vadd(vmad(base, n, -0.25), [0, q[1] + 0.74, 0]), fov: vf(36, 34, 54), focus: [3.7, 9], snap: 9 };
  },
  sparks(dt) {
    const C = this.c; if (!C.ow) return; C.spk = (C.spk || 0) + dt * (70 + 60 * C.tap); while (C.spk >= 1) { C.spk -= 1; const d = vnorm([gauss(), gauss(), gauss() * 0.5]), v = rrange(1.5, 5), own = rand() < 0.5, c = rand() < 0.4 ? [1, 1, 1] : C.col[own ? 2 : 3][2]; FX.emit({ x: C.ow[0], y: C.ow[1], z: C.ow[2] + 0.2, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, life: rrange(0.25, 0.6), size: rrange(0.03, 0.075), r: c[0], g: c[1], b: c[2], drag: 1.5 }); }
  },
  // ---------- hands ----------
  bot(dt) { // the demo plays your side as well
    const C = this.c; if (C.st === 'pick' && C.t > (C.botT = C.botT || rrange(0.7, 1.6))) { const v = rand() < 0.7 ? 1 : 0; this.pick([0, 1, 2].find(q => (C.D ? this.judge(C.his, q) : -this.judge(q, C.his)) === v)); }
    else if (C.st === 'push' && (C.botN = (C.botN || 0) - dt) < 0) { C.botN = rrange(0.12, 0.2); this.touch(); this.lift(); if (C.t > 1) this.burst(); }
  },
  touch() { const C = this.c; if (!C) return; if (C.st === 'push') { C.held = true; C.hT = -0.22; this.shove(); } else if (C.st === 'out' && C.t > 0.7) { if (G.dojo) { if (!C.asked) { C.asked = true; this.dom.ask(); } } else G.endScene(); } },
  lift() { if (this.c) this.c.held = false; },
  skip() { const C = this.c; if (!C) return; if (C.win === null) C.win = rand() < clamp(0.45 + C.x * 0.6, 0.1, 0.9); if (!C.nrm) this.stand(); C.f.koFly = null; if (C.win !== C.D) C.f.sprite.visible = false; G.endScene(); },
  finish() {
    const C = this.c; if (!C) return; this.c = null; this.dom.close(true); SFX.hum(false); const b = C.b, f = C.f, n = C.nrm, r = Math.hypot(C.p[0], C.p[2]); if (MUSIC.want !== undefined || MUSIC.cur) MUSIC.play(G.song()); b.locked = false; b.visible = true; FLD.rob = null; FLD.ask = null; G.setPhase('play');
    if (C.win === C.D) { // down he comes on the right side of the wall
      f.koFly = null; f.pos = [n[0] * (r - 0.62), 0, n[2] * (r - 0.62)]; f.lift = FIELD.fenceH; f.liftV = 0; f.setAnim('jump'); b.pos = vadd(f.pos, [0, f.lift + 0.9, 0]); b.vel = [0, 0, 0]; b.state = 'fly'; b.landed = false; b.hr = false; C.f.sprite.visible = true; G.gauge(G.teams[f.side], 10); this.quiet = true; secureCatch(f, b, 'rob'); this.quiet = false; G.slowT = Math.min(G.slowT, 0.4);
    } else { b.state = 'fly'; b.hr = true; b.vel = vcopy(C.v); b.pos = vcopy(C.p); FX.homeRun(b); if (f.koFly) { f.koFly = null; f.sprite.visible = false; } f.lift = 0; f.liftV = 0; f.setAnim('sad'); }
  },
  // big lettering in the middle: who: own | foe | mid | fake
  word(t, who, sub) { const l = $('#clash .clBig'); l.className = 'clBig ' + who + (this.c && this.c.st === 'out' ? ' low' : ''); l.innerHTML = `<div style="--n:${[...t].length}">${ptx(t)}</div>${sub ? `<small>${sub}</small>` : ''}`; l.hidden = false; l.style.animation = 'none'; void l.offsetWidth; l.style.animation = ''; clearTimeout(this.wT); this.wT = setTimeout(() => { l.hidden = true; }, who === 'fake' ? 650 : 1250); },
  shout(p, t) { const C = this.c, me = p === C.me, s = C.scr || [R.cssW / 2, R.cssH / 2]; if (R.cssH > R.cssW) FX.sfxWord(me ? R.cssW * 0.62 : R.cssW * 0.32, me ? R.cssH * 0.68 : R.cssH * 0.2, t, 't1'); else FX.sfxWord(me ? R.cssW * 0.16 : R.cssW * 0.84, me ? R.cssH * 0.3 : R.cssH * 0.3, t, 't1'); },
  // ---------- the picture ----------
  view() { // yours in front with his back to us, the other one far off and larger than life
    return R.cssH > R.cssW ? { eye: [0.36, 1.72, 4.7], tgt: [0.1, 1.06, -1], fov: 46, me: [-0.3, -0.2, 0.95], op: [0.42, 0.95, -3.1], os: 1.75 } : { eye: [0.1, 1.5, 4.6], tgt: [0.0, 0.98, -1], fov: 29, me: [-0.95, -0.05, 0.9], op: [1.35, 0.42, -3.1], os: 1.55 };
  },
  dress(i, pl, pos, yaw, sc, pose, face, t) {
    const sp = this.c.sp[i], big = pl.hero.look.scale || 1; sp.look._t = t; sp.scale = sc * Math.max(i ? 0.94 : 0.8, Math.min(1.12, big)); sp.lift = 0; sp.pos = pos; sp.yaw = yaw; sp.pose = pose; sp.face = bruised(pl, lookOf(pl.hero.id, face)); sp.gray = 0; sp.dis = 0; sp.tint = [1, 1, 1, 1]; sp.sq = [1, 1]; sp.visible = true; return sp;
  },
  // screen place of a point, in the shader's units (middle = 0, one screen height = 1)
  at(p) { const s = worldToScreen(p); return [(s[0] - R.cssW / 2) / R.cssH, (R.cssH / 2 - s[1]) / R.cssH]; },
  paint() {
    const C = this.c, gl = R.gl, V = this.view(), O = this.base, add = q => vadd(O, q), t = C.T, tall = R.cssH > R.cssW, D = C.D, k = clamp(C.vis, -1.3, 1.3), fog = R.env.fog, shk = C.sh * 0.05; R.env.fog = [900, 999];
    glSetCamera(add([V.eye[0] + gauss() * shk, V.eye[1] + gauss() * shk, V.eye[2]]), add(V.tgt), (V.fov + (C.zoom || 0)) * DEG, R.cssW / R.cssH);
    const mp = add(V.me), op = add(V.op), dx = op[0] - mp[0], dz = op[2] - mp[2], yw = Math.atan2(dx, dz), faceMe = C.st === 'end' && C.win === false ? 'hurt' : k < -0.3 ? 'hurt' : 'cast', faceOp = C.st === 'end' && C.win ? 'hurt' : k > 0.35 ? 'hurt' : C.st === 'pick' ? 'proud' : 'cast';
    // how each of them stands: the glove pushes along his own nose, the bat to his side
    const body = (i, pl, pos, dir, sc, kk, face) => { const att = pl === C.B, l = i && pl.hero.bats === 'L', yaw = att ? dir + (l ? 1.2 : -1.2) : dir; return this.dress(i, pl, pos, yaw, sc, att ? CPOSE.bat(t, kk, pl.hero, !i) : CPOSE.glove(t, kk, pl.gloveHand, !i), face, t); };
    const lose = C.st === 'end' ? smooth(clamp(C.t / 0.4, 0, 1)) : 0, me = body(0, C.me, C.win === false ? vadd(mp, [-0.5 * lose, 0.25 * lose, 1.6 * lose]) : mp, yw, 1, clamp(k, -1, 1), faceMe), opp = body(1, C.op, C.win ? vadd(op, [0.8 * lose, 1.1 * lose, -2.6 * lose]) : op, yw + PI, V.os, clamp(-k, -1, 1), faceOp);
    // the line between them, and where on it the two forces meet
    const fwd = [Math.sin(yw), 0, Math.cos(yw)], h0 = vadd(vmad(mp, fwd, 0.45), D ? [0.4, 0.95, 0] : [0.3, 0.7, 0]), h1 = vadd(vmad(op, fwd, -0.6 * V.os), [0, 0.48 * V.os, 0]), g0 = vadd(mp, tall ? [0.5, 1.42, -0.5] : [0.75, 1.25, -0.5]), near = this.at(h0), far = this.at(h1), u = clamp(0.5 + k * 0.44, 0.0, 1), ow = vlerp(g0, h1, Math.pow(u, 1.4)), o = this.at(ow);
    const PR = PROG.clash, U = PR.u, pass = (m) => {
      gl.useProgram(PR.p); gl.uniform1i(U.uM, m); gl.uniform1f(U.uT, t); gl.uniform1f(U.uAsp, R.cssW / R.cssH); gl.uniform1f(U.uTap, C.tap); gl.uniform1f(U.uFl, C.fl); gl.uniform2fv(U.uO, o); gl.uniform2fv(U.uP, near); gl.uniform2fv(U.uQ, far);
      const s1 = this.at(vadd(me.pos, [0, 0.72 * me.scale, 0])), s2 = this.at(vadd(opp.pos, [0, 0.72 * opp.scale, 0])), hh = (sp, p) => Math.abs(this.at(vadd(p, [0, 1.36 * sp.scale, 0]))[1] - this.at(p)[1]); gl.uniform2fv(U.uS1, s1); gl.uniform2fv(U.uS2, s2); gl.uniform2f(U.uH, hh(me, me.pos) * (1 + 0.05 * C.tap + 0.12 * C.pow[0]), hh(opp, opp.pos) * (1 + 0.14 * (C.surge > 0 ? 1 : 0) + 0.1 * C.pow[1]));
      gl.uniform2f(U.uB, C.pow[0], C.pow[1]); const size = tall ? 1 : 1.25; gl.uniform3f(U.uW, 0.07 * size, (0.066 + 0.02 * (1 - u)) * size * (C.orb || 1), 0.032 * size); gl.uniform1i(U.uKd, C.kd === undefined ? 9 : C.kd);
      for (const [n, c] of [['uC', C.col[0]], ['uD', C.col[1]], ['uE', C.col[2]], ['uF', C.col[3]]]) gl.uniformMatrix3fv(U[n], false, c.flat());
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); if (m) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
      gl.bindVertexArray(R.quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    };
    const H = POST.main.h, tone = [1.05, 1.05, 1.05]; postBegin(); FACE.left = 2; pass(0); toonBegin(POST.main.w, H); toonDraw(opp, tone, H); drawWear({ sprite: opp, wear: C.op.wear, hero: C.op.hero }, H);
    pass(1); gl.clear(gl.DEPTH_BUFFER_BIT); toonBegin(POST.main.w, H);
    { const sz = SPD.size, cur = SPD.cur; SPD.size = () => 0.24 * (C.orb || 1); SPD.cur = null; SPD.spin += 0.5; SPD.drawBall(ow, H); SPD.size = sz; SPD.cur = cur; } // the ball itself, in the middle of it all
    toonDraw(me, tone, H); drawWear({ sprite: me, wear: C.me.wear, hero: C.me.hero }, H);
    C.scr = [(o[0] * R.cssH) + R.cssW / 2, R.cssH / 2 - o[1] * R.cssH]; C.ow = ow; FX.draw(); const foc = POST.focus; POST.focus = [6, 60]; postEnd(); POST.focus = foc; STAGE.drawPanels(); R.env.fog = fog;
  },
};
// ---------- what is printed over the picture ----------
CLASH.dom = {
  el: q => $('#clash ' + q),
  open() {
    const C = CLASH.c, D = C.D, L = D ? DEF : ATT, F = D ? ATT : DEF, box = $('#clash'); box.hidden = false; $('#hud').classList.add('clash'); this.el('.clMe').hidden = true; this.el('.clGo').hidden = true; this.el('.clSp').hidden = true; this.el('.clBig').hidden = true;
    this.el('.clAsk').textContent = D ? '看球的氣勢，選一招接住它！' : '看他怎麼守，選一招轟開他！'; this.el('.clRow').innerHTML = L.map((m, i) => { const f = F[D ? i : (i + 1) % 3]; return `<button class="clC" data-i="${i}" style="--a:${m.c[0]};--b:${m.c[1]};--c:${m.c[2]};--r:${[-4, 1, 4][i]}deg"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#cl-${m.id}"/></svg><b>${m.n}</b><em>剋<svg viewBox="0 0 64 64" aria-label="${f.n}"><use href="#cl-${f.id}"/></svg></em></button>`; }).join('');
    this.el('.clPick').hidden = false; for (const b of box.querySelectorAll('.clC')) b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); SFX.init(); CLASH.pick(+b.dataset.i); };
    this.el('.clSp').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); CLASH.burst(); };
  },
  plate(el, p, m) { el.hidden = false; el.style.setProperty('--b', m ? m.c[1] : '#fff'); el.style.setProperty('--a', m ? m.c[0] : '#1d1020'); el.style.setProperty('--c', m ? m.c[2] : '#fff'); el.innerHTML = `<i>${p.hero.name}</i>${m ? `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#cl-${m.id}"/></svg><div>${ptx(m.n)}</div>` : ''}<span>氣力 <b>0</b></span>`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; },
  his() { const C = CLASH.c; this.plate(this.el('.clHe'), C.op, (C.D ? ATT : DEF)[C.his]); this.nums(); },
  time(u) { this.el('.clT i').style.transform = `scaleX(${u.toFixed(3)})`; },
  chose(i) { const C = CLASH.c; this.el('.clPick').hidden = true; this.plate(this.el('.clMe'), C.me, i < 0 ? null : (C.D ? DEF : ATT)[i]); this.nums(); },
  go(on) { this.el('.clGo').hidden = !on; if (on) this.sp(); else this.el('.clSp').hidden = true; },
  sp() { const C = CLASH.c; this.el('.clSp').hidden = !(G.teams[C.me.side].gauge >= 100); this.el('.clSp span').textContent = C.me.hero.active.name; },
  hit() { const g = this.el('.clGo'); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); },
  nums() { const C = CLASH.c, a = Math.round(3200 * C.fm * (1 + 0.45 * C.tap) + C.n * 97 + 1500 * Math.max(0, C.x)), b = Math.round(4300 * C.fo * (C.surge > 0 ? 1.7 : 1) + 1500 * Math.max(0, -C.x) + C.t * 210), q = this.el('.clMe span b'), z = this.el('.clHe span b'); if (q) q.textContent = a; if (z) z.textContent = b; },
  ask() {
    const C = CLASH.c, J = G.dojo, e = this.el('.clEnd'); J[C.win ? 'w' : 'l']++; this.el('.clBig').hidden = true; e.innerHTML = `<p><b>${J.w}</b> 勝 <b>${J.l}</b> 敗</p><button class="slab red">${J.n % 2 ? '換進攻！' : '換守備！'}</button><button class="slab ink">回封面</button>`;
    const [a, b] = e.querySelectorAll('button'); a.onclick = () => { SFX.click(); CLASH.dojo.next(); }; b.onclick = () => { SFX.click(); MAIN.toTitle(); }; e.hidden = false;
  },
  close(all) { for (const q of ['.clPick', '.clGo', '.clSp', '.clHe', '.clMe', '.clEnd']) this.el(q).hidden = true; if (all) { $('#clash').hidden = true; $('#hud').classList.remove('clash'); } },
};
// ---------- the free gift inside the magazine: bout after bout on top of the wall, no innings, no score. By turns you are the one in the way and the one with the bat ----------
CLASH.dojo = {
  go() { if (!PROG.clash) return; const o = UI.opts; MAIN.startGame({ team: o.team, innings: 3, diff: o.diff, first: false }); G.dojo = { w: 0, l: 0, n: 0 }; $('#hud').classList.add('dojo'); this.next(); },
  next() {
    const g = G, J = g.dojo, D = J.n++ % 2 === 0, side = D ? 1 - g.user : g.user, one = (T, not) => { const l = Object.values(T.players).filter(p => p !== not); return l[Math.floor(rand() * l.length)]; };
    CLASH.drop(); if (g.scene) { g.scene = null; UI.sceneEnd(); } FX.reset && FX.texts.length && FX.texts.forEach(t => { t.t = 99; }); g.half = side; const B = J.B = one(g.teams[side], J.B), f = J.f = one(g.teams[1 - side], J.f);
    for (const T of g.teams) for (const id in T.players) T.players[id].sprite.visible = false;
    const a = rrange(-0.55, 0.55), n = [Math.sin(a), 0, -Math.cos(a)], r = fenceR(a), b = FLD.ball; b.reset(); b.pos = [n[0] * r, FIELD.fenceH + rrange(0.5, 1.6), n[2] * r]; b.vel = [n[0] * 13, -3, n[2] * 13]; b.state = 'fly';
    f.koFly = null; f.hasBall = false; f.pos = [n[0] * (r - 1), 0, n[2] * (r - 1)]; g.batter = B; g.contact = { ev: rrange(36, 43), q: rrange(0.6, 1), hrBound: true, tier: 3 };
    g.teams[g.user].gauge = J.n % 3 === 0 ? 100 : 0; g.teams[1 - g.user].gauge = J.n % 4 === 0 ? 100 : 0; FLD.rob = { k: 'rob', f, got: 1 }; g.phase = 'play'; CLASH.start(b);
  },
};
