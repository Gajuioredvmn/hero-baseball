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
uniform int uM, uKd; uniform ivec2 uAu, uBm; uniform float uT, uAsp, uTap, uFl, uSh, uFk; uniform vec2 uO, uP, uQ, uS1, uS2, uH, uB; uniform vec3 uW; uniform mat3 uE, uF; // three colours each: dark, middle, light
const vec3 INK = vec3(.11,.055,.13), WH = vec3(1.);
float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float tri(float x){ return abs(fract(x)*2.-1.); }
float T, N; // time, and the same in steps: drawn frames, not a smooth film
vec4 over(vec4 a, vec3 c, float k){ return vec4(mix(a.rgb, c, k), a.a + (1.-a.a)*k); }
// a body of flame standing round somebody: u = 0 at his middle, 1 = as tall as he is. 0 outside, else 1 ink, 2 dark, 3 mid, 4 light, 5 white
float flame(vec2 u, float seed){
  float a = atan(u.x, u.y + .3), up = .5 + .5*cos(a); u.x += .06*sin(u.y*5. - T*9. + seed);
  float sp = pow(tri(a*2.23 + seed + .05*sin(T*7. + seed)), 1.4)*.27*up + pow(tri(a*4.77 - seed*2. + N*.37), 1.6)*.14*up;
  float R = mix(.44, .56, up) + sp + .04*vn(vec2(a*3., N*3.)), v = length(vec2(u.x*1.3, u.y))/R;
  return v > 1. ? 0. : v > .94 ? 1. : v > .84 ? 2. : v > .68 ? 3. : 4.;
}
float lay(float d){ return d < 0. ? 0. : d < .02 ? 1. : d < .055 ? 2. : d < .12 ? 3. : 4.; } // d: how deep inside the shape
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x*c - v.y*s, v.x*s + v.y*c); }
// everybody burns in his own way
float aura(int k, vec2 u, float seed){
  if(k == 0) return flame(u, seed); float r = length(u*vec2(1.25,1.)), a = atan(u.x, u.y + .04), d = -1., t = a/6.2831853; if(r > 1.3) return 0.;
  if(k == 1){ // lightning
    float n = floor(T*12.) + seed, q = t*13., i = floor(q), f = fract(q), Ln = .62 + .5*h1(i + n*.71), on = step(.3, h1(i*3.1 + n)); d = .47 + .05*tri(a*3.3 + n) - r;
    if(on > .5 && r < Ln) d = max(d, (.26*(1. - smoothstep(.36, Ln, r)) - abs(f - .5 - .3*(tri(r*4.6 + h1(i + n)) - .5)))*r*.55); return lay(d); }
  if(k == 2){ // running water
    float R = .56 + .035*sin(a*7. + T*5.) + .03*sin(a*12. - T*8.) + .09*pow(.5 + .5*sin(a*3. - T*2.6), 4.); d = R - r; if(d > 0.) return d < .02 ? 1. : d < .055 ? 5. : fract(r*6.5 - T*1.7) > .55 ? 3. : fract(r*6.5 - T*1.7) > .42 ? 5. : 4.;
    for(int i=0;i<8;i++){ float fi = float(i), p = fract(h1(fi) + T*.9), g = 6.28*h1(fi*3.7 + floor(h1(fi) + T*.9)); vec2 c = vec2(sin(g), cos(g))*(.6 + .4*p) + vec2(0., -.35*p*p); float e = .05*(1. - p) + .012 - length(u - c); if(e > 0.) return e < .014 ? 1. : 5.; } return 0.; }
  if(k == 3){ // wind
    float s = fract(t*3. + r*1.9 - T*1.5), w = .56*smoothstep(1.08, .42, r); d = (w*.5 - abs(s - .5))*r*.95; float e = max(d, .4 - r); return e < 0. ? 0. : e < .02 ? 1. : e < .05 ? 5. : e < .1 ? 3. : 4.; }
  if(k == 4){ // the sun
    float q = t*15. + T*.3, m = mod(floor(q + .5), 2.); d = (.5 + (m < .5 ? .5 : .28)*max(0., tri(q)*1.25 - .25) - r)*.5; return r < .5 ? 4. : lay(d); }
  if(k == 5){ // cloud and smoke
    d = .42 - r; for(int i=0;i<10;i++){ float g = float(i)*.6283 + seed + T*.22, m = .19 + .035*sin(T*3.4 + float(i)*2.3); d = max(d, m - length(u - vec2(sin(g)*.36, cos(g)*.46 + .04*sin(T*2. + float(i))))); } return d < 0. ? 0. : d < .02 ? 1. : d < .06 ? 2. : d < .11 ? 3. : 4.; }
  if(k == 6){ // will-o'-the-wisps
    for(int i=0;i<9;i++){ float fi = float(i), g = fi*.698 + T*1.15; vec2 v = (u - vec2(sin(g)*.7, .06 + cos(g)*.62))/(.13 + .03*sin(T*9. + fi*2.)); v.x += .25*sin(v.y*2.4 - T*12. + fi)*smoothstep(-.2, 1.6, v.y); float w = v.y < 0. ? sqrt(max(0., 1. - v.y*v.y)) : pow(max(0., 1. - v.y*.52), 1.5); d = max(d, (w - abs(v.x))*.13*step(-1., v.y)*step(v.y, 1.92)); } return d <= 0. ? 0. : d < .02 ? 1. : d < .04 ? 2. : d < .068 ? 3. : 5.; }
  if(k == 7){ // a ring of writing
    float q = t*22. + T*1.1, f = fract(q) - .5, g = h1(floor(q)), y = (r - .76)/.1, L = max(.02 - abs(r - .62), .022 - abs(r - .92)); if(abs(y) < 1.) L = max(L, .02 - min(abs(f + .18*(g > .5 ? 1. : -1.)), min(abs(f - y*.3*(g - .5)*3.), abs(y - (g - .5)*1.2) + step(.3, abs(f))))*r*.28);
    if(r < .5) return 4.; if(L > 0.) return 5.; return L > -.016 ? 1. : r < .93 && r > .62 ? 2. : r < .62 ? (r > .6 ? 1. : 3.) : 0.; }
  if(k == 8){ // the works of a clock
    float R = .92 + .06*step(.5, fract(t*18. + T*.35)); if(r > R) return 0.; if(r > R - .02) return 1.; if(r > .84) return 3.; if(r > .82) return 1.; float f = abs(fract(t*12. + .5) - .5)*r*.52; if(r > .68 && r < .79 && f < .022) return f < .011 ? 1. : 2.;
    for(int i=0;i<2;i++){ float g = i == 0 ? -T*9. : -T*1.6; vec2 e = vec2(sin(g), cos(g)); float m = length(u*vec2(1.25,1.) - e*clamp(dot(u*vec2(1.25,1.), e), 0., i == 0 ? .72 : .5)); if(m < (i == 0 ? .022 : .036)) return 1.; } return r > .76 ? 5. : 4.; }
  if(k == 9){ // snakes
    d = .4 - r; for(int i=0;i<10;i++){ float fi = float(i), g = fi*.6283 + seed + .16*sin(T*1.8 + fi*1.7), s = sin(g), c = cos(g), x = u.x*1.1*s + u.y*c, y = u.x*1.1*c - u.y*s, Ln = .86 + .1*sin(T*2.6 + fi*2.1); y += .085*sin(x*10. - T*7. + fi*2.)*smoothstep(.2, .62, x); if(x > 0. && x < Ln) d = max(d, .062*(1.2 - .5*x) - abs(y)); d = max(d, .085 - length(vec2(x - Ln, y)*vec2(.72, 1.))); vec2 e = vec2(x - Ln - .02, abs(y) - .03); if(length(e) < .015) return 1.; } return d < 0. ? 0. : d < .018 ? 1. : d < .038 ? 2. : d < .06 ? 3. : 4.; }
  if(k == 10){ // sword strokes
    float b = flame(u*1.12, seed); d = -1.; for(int i=0;i<7;i++){ float fi = float(i), n = floor(T*8. + fi*.41), g = 6.2831*h1(fi*3.3 + n); vec2 v = rot(u, g); v.y -= .5 + .3*h1(fi + n*1.7); v.y += v.x*v.x*.42; d = max(d, .032*(1. - v.x*v.x*1.9) - abs(v.y)); } if(d > 0.) return d < .011 ? 1. : 5.; return b; }
  if(k == 11){ // boulders
    for(int i=0;i<9;i++){ float fi = float(i), g = fi*.698 + .2; vec2 v = rot(u - vec2(sin(g)*.74, cos(g)*.66 + .07*abs(sin(T*6. + fi*1.9))), fi*1.7 + T*.5*(h1(fi) - .5)); float m = .13 + .05*h1(fi*5.), e = m - max(abs(v.x) + abs(v.y)*.38, abs(v.y)*1.05 + abs(v.x)*.2); if(e > 0.) return e < .02 ? 1. : v.x + v.y*1.6 > .02 ? 4. : 3.; } return flame(u*1.25, seed); }
  if(k == 12){ // leaves in the wind
    for(int i=0;i<13;i++){ float fi = float(i), g = fi*.4833 + T*(1.1 + .5*h1(fi*2.)), R = .62 + .34*h1(fi*7.); vec2 v = rot(u - vec2(sin(g)*R*.86, cos(g)*R), g*1.6 + fi*2.4 + sin(T*4. + fi)*.5)/(.13 + .04*h1(fi*3.)); float e = (1. - v.x*v.x)*.52 - abs(v.y); if(abs(v.x) < 1. && e > 0.) return e < .13 ? 1. : abs(v.y) < .07 ? 1. : h1(fi*9.) > .5 ? 4. : 3.; } return flame(u*1.16, seed); }
  if(k == 13){ // a wheel of fire
    float q = t*9. - T*2.3, f = fract(q), R = .74 + .24*pow(f, 1.4); if(r > R) return 0.; if(r > R - .022) return 1.; if(r > .7) return f > .45 ? 3. : 2.; if(r > .58) return r < .6 || r > .68 ? 1. : 5.; float s = abs(fract(t*6. - T*1.1) - .5)*r; return s < .035 ? (s < .016 ? 2. : 1.) : 4.; }
  if(k == 14){ // bubbles
    for(int i=0;i<13;i++){ float fi = float(i), y = fract(h1(fi) + T*(.22 + .2*h1(fi + 3.)))*1.9 - .85, m = .05 + .085*h1(fi + 11.); vec2 v = u - vec2((h1(fi + 7.) - .5)*1.5 + .06*sin(T*3. + fi), y); float e = m - length(v); if(e > 0.) return e < .017 ? 1. : length(v - vec2(-.35, .38)*m) < m*.27 ? 5. : e < .032 ? 5. : 3.; } d = .5 + .03*sin(a*6. + T*4.) - r; return lay(d); }
  if(k == 15){ // twinkling stars
    for(int i=0;i<12;i++){ float fi = float(i), g = fi*.5236 + T*.9, R = .66 + .3*h1(fi*4.), z = .15 + .1*abs(sin(T*5. + fi*1.9)); vec2 v = abs(u - vec2(sin(g)*R*.9, cos(g)*R)); float e = z - (v.x + v.y + 5.*sqrt(v.x*v.y)); if(e > 0.) return e < .035 ? 1. : e < .075 ? 4. : 5.; } return flame(u*1.2, seed); }
  if(k == 16){ // harlequin's diamonds
    for(int i=0;i<12;i++){ float fi = float(i), g = fi*.5236 + T*1.5*(mod(fi, 2.) < .5 ? 1. : -1.), R = mod(fi, 2.) < .5 ? .66 : .9; vec2 v = abs(u - vec2(sin(g)*R*.86, cos(g)*R)); v.x /= max(.2, abs(cos(T*4. + fi))); float e = .13 - (v.x*1.5 + v.y); if(e > 0.) return e < .028 ? 1. : mod(fi, 3.) < .5 ? 5. : mod(fi, 3.) < 1.5 ? 4. : 2.; } return flame(u*1.2, seed); }
  return flame(u, seed);
}
vec3 tone(mat3 c, float k){ return k < 1.5 ? INK : k < 2.5 ? c[0] : k < 3.5 ? c[1] : k < 4.5 ? c[2] : WH; }
// a beam of force from a to b, w0 wide at the hands and w1 at the front. kd 0-2: the three kinds of ball; from 10 on: the gods' own
vec4 beam(vec4 acc, vec2 z, vec2 a, vec2 b, float w0, float w1, mat3 c, int kd, float dir){
  vec2 d = b - a; float L = length(d); d /= L; float s = dot(z - a, d), q = dot(z - a, vec2(-d.y, d.x)), t = clamp(s/L, 0., 1.), w = mix(w0, w1, t); if(s > L || abs(q) > w*3.2 || s < -w*1.5) return acc;
  if(kd == 10 || kd == 12 || kd == 15){ float m = length(vec2(s, q))/(w0*(1.05 + .1*sin(T*31.))); if(m < 1.) acc = over(acc, m > .88 ? INK : m > .66 ? c[1] : m > .4 ? c[2] : WH, 1.); }
  if(kd == 10){ // lightning: a thin core and forks playing round it
    float y = q/w, m = 9.; for(int i=0;i<4;i++){ float fi = float(i), p = h1(fi*3.7 + N); m = min(m, abs(y - ((tri(s*7. + p*4.) - .5)*2.1 + (tri(s*19. - p*7.) - .5)*.8)*(.35 + .3*fi)*min(1., s/w)) - .02*fi); }
    if(s < 0.) m = length(vec2(s, q))/(w*.8); float h = abs(y)*1.7 + .15*sin(s*50. - T*40.); if(h < 1.) acc = over(acc, h > .82 ? INK : h > .5 ? c[1] : c[2], 1.); return m < .3 ? over(acc, m > .2 ? INK : m > .11 ? c[2] : WH, 1.) : acc; }
  if(kd == 12){ // wind: nothing but swirling lines
    float y = q/w, f = 9.; for(int i=0;i<5;i++){ float p = s*17. - T*19. + float(i)*1.2566; f = min(f, abs(y - 1.05*sin(p)*(.35 + .65*t)) - .07*(.5 + .5*cos(p))); } if(s < 0.) return acc; if(abs(y) < .3) acc = over(acc, c[2], 1.); return f < .2 ? over(acc, f > .1 ? INK : f > .04 ? c[1] : WH, 1.) : acc; }
  if(kd == 15){ // three strands, twisted together
    if(s < 0.) return acc; float y = q/w, best = -9., v = 0.; for(int i=0;i<3;i++){ float p = s*13. - T*8. + float(i)*2.0944, e = .44 - abs(y - .74*sin(p)); if(e > 0. && cos(p) > best){ best = cos(p); v = e; } } return best > -8. ? over(acc, v < .09 ? INK : v < .19 ? c[0] : v < .32 ? c[1] : c[2], 1.) : acc; }
  float k = kd == 11 ? 1. + .2*sin(s*30. - T*22.) + .14*sin(s*53. - T*31. + sign(q)*2.) : kd == 14 ? .82 + .42*abs(sin(s*21. - T*9. + sign(q)*.8)) : kd == 13 ? .82 + .05*sin(s*70. - T*50.) : kd == 16 ? 1. + .14*step(.5, fract(s*15. - T*3.)) : 1. + .13*sin(s*42. - T*38.) + .3*(vn(vec2(s*26. - T*17., sign(q)*4.)) - .5);
  if(kd == 0) k *= 1. + .5*pow(tri(s*11. - T*6. + sign(q)*.3), 2.); if(kd == 2) k *= 1. + .16*step(.0, sin(s*60. - T*16.)); w *= k;
  float e = s < 0. ? length(vec2(s, q))/w : abs(q)/w; if(e > 1.16) return acc;
  vec3 col = e > 1. ? INK : e > .8 ? c[0] : e > .52 ? c[1] : e > .3 ? c[2] : WH;
  if(kd == 1 && e < .92 && e > .22) col = mix(col, WH, step(.3, sin(s*70. + q/w*3.4 - T*24.)));
  if(kd == 2 && e < 1. && e > .3) col = mix(col, c[0], step(.35, sin(s*60. - T*16.)));
  if(kd == 11 && e < 1.) col = e > .78 ? WH : sin(s*24. - T*20. + q/w*2.) > .45 ? WH : sin(s*11. - T*13. - q/w*3.) > .1 ? c[1] : c[2];
  if(kd == 13 && e < 1.) col = e > .84 ? c[1] : fract(s*8. - T*5.5 + e*.55) < .34 ? c[2] : WH;
  if(kd == 14 && e < 1.) col = e > .74 ? c[1] : e > .4 ? c[2] : WH;
  if(kd == 16 && e < 1.) col = fract(s*15. - T*3.) < .12 ? INK : e > .7 ? c[1] : fract(s*7.5 - T*1.5) < .5 ? c[2] : WH;
  if(kd == 17 && e < 1.) { float g = fract(s*13. + q/w*.55 - T*7.); col = e > .8 ? c[0] : g < .1 ? INK : g < .34 ? WH : g < .7 ? c[1] : c[0]; }
  if(kd == 18 && e < 1.) { vec2 g = vec2(s*22. - T*16., q/w*1.6 + .5), f = abs(fract(g) - .5); col = e > .82 ? c[1] : f.x + f.y + 5.*sqrt(f.x*f.y)*.6 < .55 ? WH : c[2]; if(e < .82 && e > .3 && f.x + f.y < .3) col = WH; }
  return over(acc, col, 1.);
}
void main(){
  T = uT; N = floor(T*13.); vec2 z = (vUV-.5)*vec2(uAsp,1.), A = normalize(uQ-uP), Np = vec2(-A.y,A.x), p = z - uO; float s = dot(p,A), q = dot(p,Np), r = length(p), an = atan(p.y,p.x);
  float j = .055*(tri(q*4.3 + h1(N)) - .5) + .035*(tri(q*11. + h1(N+3.)) - .5) + .012*(tri(q*31. - h1(N+5.)) - .5), d = s - j - uSh; bool opp = d > 0.;
  if(uM == 0){ // over the two pictures behind them: wind, shade, the line where they meet, and what surrounds the other one
    vec4 k = vec4(0.); float sg = opp ? -1. : 1., g2 = vn(vec2(q*41., s*3.4 - sg*T*9.)); k = over(k, INK, .42*smoothstep(.42, .95, r)); k = over(k, WH, .62*step(.9, g2)*smoothstep(.9, .3, r));
    vec3 e2 = opp ? uF[2] : uE[2]; k = over(k, mix(e2, WH, .35), step(abs(d), .05 + .02*vn(vec2(q*20., N))));
    float fl = aura(uAu.y, (z - uS2)/uH.y, 1.7); if(fl > .5) k = over(k, tone(uF, fl), 1.);
    float w = .0085 + .012*h1(floor(q*7.) + N); k = over(k, INK, step(abs(d), w + .011)); k = over(k, WH, step(abs(d), w));
    o = vec4(mix(k.rgb, WH, uFl*.6), max(k.a, uFl*.6)); return;
  }
  vec4 k = vec4(0.);
  if(uB.y > .01) k = beam(k, z, uQ, uO, uW.z*uB.y, uW.y*.62*mix(.6,1.,uB.y), uF, uBm.y, -1.);
  { float fl = aura(uAu.x, (z - uS1)/uH.x, .4); if(fl > .5) k = over(k, tone(uE, fl), 1.); }
  if(uB.x > .01) k = beam(k, z, uP, uO, uW.x*uB.x, uW.y*.62*mix(.6,1.,uB.x), uE, uBm.x, 1.);
  // forks of lightning out of the middle
  for(int i=0;i<4;i++){ float fi = float(i), a = 6.2831853*h1(fi*7.7 + N*.5), c = cos(a), sn = sin(a), x = p.x*c + p.y*sn, y = -p.x*sn + p.y*c, Ln = uW.y*(1.7 + 2.1*h1(fi + N)); if(uFk < .5 || x < 0. || x > Ln) continue;
    y += (tri(x*13. + fi*.7 + N*.31) - .5)*.075*min(1., x*8.) + (tri(x*31. - fi) - .5)*.02; float w = .0085*(1. - x/Ln) + .001; k = over(k, INK, step(abs(y), w + .007)); k = over(k, WH, step(abs(y), w)); }
  // the front itself: a star, white hot
  { bool op = dot(p, A) - j > 0.; float R = uW.y*(1. + .18*tri(an*1.43 + T*1.3) + .16*tri(an*2.55 - T*2.1) + .1*uTap), v = r/R; vec3 a1 = op ? uF[1] : uE[1], a2 = op ? uF[2] : uE[2];
    if(uB.x < .05 || uB.y < .05){ // nobody has met it yet: it is all the batter's
      a1 = uB.y > uB.x ? uF[1] : uE[1]; a2 = uB.y > uB.x ? uF[2] : uE[2]; }
    if(v < 1.07) k = over(k, INK, 1.); if(v < .97) k = over(k, a1, 1.); if(v < .78) k = over(k, a2, 1.); if(v < .56) k = over(k, WH, 1.);
    int kd = uKd < 3 ? uKd : uKd < 9 ? uKd - 3 : 9; if(kd == 1 && v < .97 && v > .3) k = over(k, WH, step(.25, sin(an*3. - log(r + .01)*7. - T*16.))); if(kd == 2 && v < .97 && v > .3) k = over(k, a1*.5, step(.2, sin(v*22. - T*18.)));
  }
  // every push sends a ring outwards
  if(uTap > 0.){ float R = uW.y*(1. + (1.-uTap)*3.2), w = .012*uTap; k = over(k, INK, step(abs(r-R), w + .004)*.8); k = over(k, WH, step(abs(r-R), w)); }
  o = vec4(mix(k.rgb, WH, uFl*.7), k.a);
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
// nobody leans on it quite like the next one: kings use one hand until it gets serious, some do not bother to stand on the wall at all
const POISE = { zeus: 'one', odin: 'one', loki: 'one', kitsune: 'one', apollo: 'one', hades: 'one float', tengu: 'one float', hermes: 'float', fujin: 'float', nezha: 'float', kintaro: 'squat', bajie: 'squat', heracles: 'wide', thor: 'wide', achilles: 'wide', susanoo: 'wide', wukong: 'perch', issun: 'hop', wujing: 'pray', medusa: 'sway' };
CPOSE.poise = (P, id, t, k, glove) => { // glove: the hand with the mitt, or nothing for the one with the bat
  const W = POISE[id]; if (!W) return P; const free = glove === 'L' ? 'R' : 'L', s = free === 'R' ? 1 : -1, all = d => { for (const q of ['root', 'hL', 'hR', 'fL', 'fR']) if (P[q]) P[q] = vadd(P[q], d); };
  if (glove && k > -0.3 && W.includes('one')) { P['h' + free] = [s * 0.24, P.root[1] + 0.07, 0.0]; P['e' + free] = [s * 0.66, 0.55, -0.16]; }
  if (glove && k > -0.3 && W === 'pray') { P['h' + free] = [s * 0.13, 0.57, 0.25]; P['e' + free] = [s * 0.6, 0.36, 0.08]; }
  if (W.includes('float')) { all([0, 0.09 + 0.025 * Math.sin(t * 3.2), 0]); P.fL = [-0.09, P.root[1] - 0.3, 0.02]; P.fR = [0.1, P.root[1] - 0.25, -0.16]; P.kL = [-0.2, 0.3, 0.6]; P.kR = [0.25, 0.3, 0.5]; }
  if (W === 'squat') { const d = 0.07 + 0.012 * Math.sin(t * 9); P.root = vadd(P.root, [0, -d, 0]); P.fL = [P.fL[0] * 1.4, 0.05, P.fL[2] * 0.7]; P.fR = [P.fR[0] * 1.4, 0.05, P.fR[2] * 0.7]; P.kL = [-0.9, 0.4, 0.5]; P.kR = [0.9, 0.4, 0.5]; for (const q of ['hL', 'hR']) P[q] = vadd(P[q], [0, -d * 0.7, 0]); }
  if (W === 'wide') { P.root = vadd(P.root, [0, -0.025, 0]); P.fL = [P.fL[0] * 1.22, 0.05, P.fL[2] * 1.1]; P.fR = [P.fR[0] * 1.22, 0.05, P.fR[2] * 1.1]; }
  if (W === 'perch') { P.fR = [0.1, 0.27 + 0.02 * Math.sin(t * 8), 0.1]; P.kR = [0.5, 0.42, 0.7]; }
  if (W === 'hop') all([0, Math.abs(Math.sin(t * 11)) * 0.08, 0]);
  if (W === 'sway') { const q = Math.sin(t * 3.4); P.root = vadd(P.root, [q * 0.03, 0, 0]); P.roll = (P.roll || 0) + q * 0.07; P.hRoll = (P.hRoll || 0) - q * 0.12; }
  return P;
};
// the ball held up for all to see; and head over heels into the sky
CPOSE.got = (t, side, id) => { const u = Math.abs(Math.sin(t * 7)) * 0.03, M = id && typeof MV !== 'undefined' && MV[id], w = M ? up1(t, 0.1, 0.32) : 0, up = { hL: { kintaro: [-0.6, 0.94, 0.16], odin: [-0.6, 0.8, 0.2], urashima: [-0.62, 0.84, 0.2], bajie: [-0.54, 1.0, 0.14] }[id] || [-0.46, 1.02, 0.12], eL: [-0.7, 0.62, -0.1] }; /* clear of a wide hat, or of wide cheeks */ let P = { root: [0, 0.43 + u, 0], hPitch: -0.16, pitch: -0.04, hL: up.hL, hR: [0.25, 0.47, 0.04], eL: up.eL, eR: [0.6, 0.55, -0.15], fL: [-0.12, 0.05, 0.02], fR: [0.12, 0.05, -0.02] };
  if (w > 0) { let q = Object.assign({}, M.win(t * 0.9 + 0.3)); if (side === 'R') q = mirrorPose(q); const y = (q.root ? q.root[1] : 0.42) - 0.42; q.hL = [up.hL[0], up.hL[1] + y, up.hL[2]]; q.eL = [up.eL[0], up.eL[1] + y, up.eL[2]]; delete q.bat; delete q.ball; delete q.bow; q.fist = 'R'; q.yaw = clamp(((q.yaw || 0) + PI) % TAU - PI, -0.5, 0.5); q.roll = (q.roll || 0) * 0.4; q.cYaw = clamp(q.cYaw || 0, -0.3, 0.3); q.mir = false; P = lerpPose(P, q, w); } /* his own way of being pleased with himself, with the ball in the other hand */
  P.fist = 'R'; P.glove = 'L'; P.expr = 'shout'; return side === 'L' ? P : mirrorPose(P); };
CPOSE.blown = t => ({ root: [0, 0.4, 0], pitch: -0.5 - t * 3, hR: [0.5, 0.72, 0.1], hL: [-0.5, 0.72, 0.1], fR: [0.26, 0.12, 0.3], fL: [-0.26, 0.12, 0.3], expr: 'ko' });
const DISCO = [[1, 0.3, 0.5], [1, 0.8, 0.2], [0.3, 0.85, 0.5], [0.25, 0.65, 1], [0.65, 0.35, 1], [1, 0.5, 0.2]];
const hexs = l => l.map(q => typeof q === 'string' ? RGB(q) : q), ptx = t => [...t].map(c => `<b class="pt" data-t="${c}">${c}</b>`).join('');
const CLASH = {
  c: null, always: false, base: [0, 300, 0], // staged far above the park, so nothing of it gets into the picture
  force(p, att) { const g = G; return att ? 0.94 + (p.st.pow - 6) * 0.04 + clamp(((g.contact && g.contact.ev) || 38) - 38, -6, 8) * 0.008 + (p.awake ? 0.12 : 0) - (p.hurt ? 0.08 : 0) : 0.94 + (TAC.glove(p) - 6) * 0.032 + (p.st.arm - 6) * 0.014 + (p.hero.passive.id === 'skyLeap' ? 0.1 : 0) - (p.hurt ? 0.08 : 0); },
  like(p, att) { const h = HABIT[p.hero.id] || [0, 0, 0]; return rand() < 0.5 ? h[att ? 0 : 1] : Math.floor(rand() * 3); },
  // for his card in the album: what to expect of him up there
  habit(h) {
    const [a, d, t] = HABIT[h.id] || [0, 0, 0], T = TRICK[h.id], w = !t ? '從來不變招' : t < 0.15 ? '幾乎不變招' : t < 0.3 ? '偶爾會變招' : t < 0.5 ? '常常變招' : '最愛中途變招騙人';
    const pic = this.portrait(h.id); return `<div class="cdAb wall">${pic ? `<img alt="" src="${pic}" style="--bg:${this.picBg(h.id)}">` : ''}<div><b><small>牆頂</small>${T.n}</b><p>${T.d}最愛出${ATT[a].n}和${DEF[d].n}，${w}。</p></div></div>`;
  },
  picBg: id => ({ odin: '#9fd0ff', hades: '#d9c2ff', loki: '#9be84a', medusa: '#ff8fb0', thor: '#6fb4f0', zeus: '#6f8cf0', achilles: '#ff8a5a', heracles: '#7a88f0', athena: '#8fb8ff', chronos: '#b79af0' })[id] || WALL[id].bg[1][0],
  // his helper's picture, for the same card
  portrait(id) {
    const K = this.pics || (this.pics = {}); if (K[id] !== undefined) return K[id]; if (!PROG.toon || !TOON.dyn) return ''; const S = WALL[id].sp, gl = R.gl, w = 112, T = glTarget(w * 2, w * 2, true), keep = [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd, R.vp.slice(), R.view.slice(), R.proj.slice()], fog = R.env.fog, [tall, cy] = S.v || [1.6, 0], fov = 16 * DEG, dist = tall / 2 / Math.tan(fov / 2), yv = 0.62, el = 0.14; let url = '';
    R.env.fog = [900, 999]; glSetCamera([-Math.sin(yv) * Math.cos(el) * dist, cy + Math.sin(el) * dist, Math.cos(yv) * Math.cos(el) * dist], [0, cy, 0], fov, 1); const L = [prop(S.long ? '+' + S.long : S.m(1, 0.2))];
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, w * 2, w * 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthMask(true); toonBegin(w * 2, w * 2);
    if (S.long) { const N = Math.min(3, S.n); for (let j = 0; j < N; j++) { const x = N > 1 ? [-0.36, 0.36, 0][j] : 0.05, y = N > 1 ? [-0.05, -0.1, 0.34][j] : 0.22, P = u => [x * u * 0.9 + 0.12 * Math.sin(u * 6 + j * 2), -0.62 + (y + 0.62) * u, -0.5 + 0.55 * u]; toonRopes([{ P: Array.from({ length: 14 }, (_, q) => P(q / 13 * 0.96)), r: NECK }], HIDE[S.long], 1, w * 2); toonMesh(L[0], { pos: P(1), scale: 0.95, yaw: 0 }, w * 2); } }
    else for (let j = 0; j < (S.n || 1); j++) toonMesh(L[0], { pos: S.n ? [j ? 0.3 : -0.3, j ? 0.22 : -0.22, 0] : [0, 0, 0], scale: S.n ? 0.8 : 1, yaw: 0 }, w * 2);
    const px = new Uint8ClampedArray(w * w * 16), c = mkCanvas(w * 2, w * 2), g = c.getContext('2d'), im = new ImageData(w * 2, w * 2), row = w * 8; gl.readPixels(0, 0, w * 2, w * 2, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); glFreeTarget(T); for (let y = 0; y < w * 2; y++) im.data.set(px.subarray(y * row, (y + 1) * row), (w * 2 - 1 - y) * row); g.putImageData(im, 0, 0); url = c.toDataURL('image/png');
    R.env.fog = fog; [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd] = keep; R.vp.set(keep[5]); R.view.set(keep[6]); R.proj.set(keep[7]); return (K[id] = url);
  },
  // who got the better of it: 1 the fielder, -1 the batter, 0 neither
  judge: (a, d) => d === a ? 1 : d === (a + 1) % 3 ? -1 : 0,
  // ---------- begin and end ----------
  ok: () => PROG.clash && !(NET.on && NET.plain), // plain: the other phone cannot draw it
  start(b) {
    const A = FLD.rob, f = A && A.f; if (!this.ok() || !f || f.ko || f.hasBall || !G || G.autoAll || G.phase !== 'play' || G.scene || A.over) return false; const D = G.isUserDefense(); if (!D && !G.isUserOffense()) return false; COS(() => this.begin(b, A, f, D)); return true;
  },
  // two: somebody is holding the other phone. Then nothing here is left to chance (the dice are for the eye only), so that the same thing comes out on both, seen from the other side
  begin(b, A, f, D) {
    const two = NET.on, B = G.batter, me = D ? f : B, op = D ? B : f, C = this.c = { b, f, B, D, me, op, v: vcopy(b.vel), p: vcopy(b.pos), st: 'hit', t: 0, T: 0, x: 0, vis: D ? 0.5 : -0.5, imp: 0, tap: 0, n: 0, pow: [0, 0], mine: -1, trickAt: 0, his: this.like(op, !D), fl: 0, surge: 0, lull: 0, nextS: rrange(0.6, 1.1), held: false, sh: 0, win: null, used: [false, false], look: [null, null], fx: [{}, {}], big: [1, 1], bigT: [0, 0], kk: 0, two, sel: [undefined, undefined], selT: [0, 0], im: [0, 0], lastP: [undefined, undefined], tapO: 0, nO: 0, hs: [1, 1], af: [1, 1], hist: [], gap: 0, sweep: 0, tk: null,
      fm: this.force(me, !D), fo: this.force(op, D), lv: { easy: 0.38, normal: 0.5, hard: 0.62 }[G.diffName] || 0.5, lim: two ? 4.4 : ({ easy: 3.4, normal: 2.7, hard: 2.1 }[G.diffName] || 2.7) + (this.seen() < 1 ? 3.2 : this.seen() < 3 ? 1.2 : 0), sp: [makeHeroSprite(me.hero), makeHeroSprite(op.hero)] };
    const jf = A.got === 2 ? 0.14 : A.got === 1 ? 0.07 : A.got === 0 ? -0.08 : -0.04, jb = 0.12 * clamp((((G.contact && G.contact.q) || 0) - 0.55) / 0.45, 0, 1); C.jump = two ? (D ? jf - jb : jb - jf) : D ? jf : jb; /* met it squarely: a head start */ C.trick = rand() < ((HABIT[op.hero.id] || [])[2] || 0) * ({ easy: 0.4, normal: 1, hard: 1.35 }[G.diffName] || 1) ? rrange(0.75, 1.25) : 0; C.aiAt = { achilles: 2.0, hermes: 1.2 }[op.hero.id] || rrange(0.6, 2.1); C.aiOn = rand() < ({ easy: 0.6, normal: 0.92, hard: 1 }[G.diffName] || 0.92); if (two) { C.his = -1; C.trick = 0; C.lv = 0; } for (const p of [me, op]) { const S = WALL[p.hero.id].sp; for (const n of S.long ? ['+' + S.long] : [S.m(0, 0), S.m(1, 0.2)]) prop(n); } /* modelled now, while the ball is still flying */
    b.state = 'duel'; FX.soft.length = 0; FX.parts.length = 0; /* no comet tail, no sparkle: it is not going anywhere */ A.over = true; b.hr = false; b.locked = true; b.visible = true; if (FLD.ask) FLD.ask = null; UI.ring(null); G.slowT = 0; G.slowmo = 1; G.timeScale = 1; G.launchCam = 0; G.camHold = 0; UI.clearBaseBtns && UI.clearBaseBtns();
    const S = C.S = { name: 'clash', dur: 1e9, shot: 0, marks: [], paint: true, key: () => S.shot, upd: (t, dt) => COS(() => this.update(dt)), cam: vf => this.cam(vf), tap: e => this.touch(e), end: () => this.finish(), skip: () => this.skip() };
    this.set('hit'); G.startScene(S); this.onWall(0);
  },
  set(st) { const C = this.c; C.st = st; C.t = 0; },
  // the first few times there is longer to read the cards
  seen(more) { let n = this.n0; if (n === undefined) { try { n = +localStorage.getItem('hb_clash') || 0; } catch (e) { n = 0; } } if (more) { n++; try { localStorage.setItem('hb_clash', n); } catch (e) { } } return (this.n0 = n); },
  drop() { if (!this.c) return; this.c = null; this.dom.close(true); SFX.hum(false); this.sweepUp(); },
  sweepUp() { SHOW.actors = SHOW.actors.filter(a => !a.duel); for (const p of STAGE.panels) p.sec = Math.min(p.sec, p.t + 0.14); }, // nothing of it stays behind in the park
  // the game was called off in the middle of it
  // ---------- what happens ----------
  update(dt) {
    const C = this.c; if (!C) return; C.t += dt; C.T += dt; C.tap = Math.max(0, C.tap - dt * 4.5); C.tapO = Math.max(0, C.tapO - dt * 4.5); C.fl = Math.max(0, C.fl - dt * 4.5); C.sh = Math.max(0, C.sh - dt * 2.2); const S = C.S, b = C.b, D = C.D;
    if (MAIN.auto) this.bot(dt); if (C.st === 'hit') { this.onWall(dt); if (C.t > 0.72) this.toPick(); return; }
    if (C.st === 'pick') { // the ball comes nearer all the time: that is the clock
      const u = clamp(C.t / C.lim, 0, 1); C.vis = D ? lerp(0.95, -0.45, u) : lerp(-0.7, 0.75, u); C.pow = D ? [0, 0.55 + 0.45 * u] : [0.55 + 0.45 * u, 0]; C.orb = 0.92 + 0.1 * Math.sin(C.T * 16); this.dom.time(C.two ? clamp(1 - C.t / (C.lim - NET.delay / 60 - 0.1), 0, 1) : 1 - u);
      if (C.trick && C.t > C.trick) { C.trick = 0; C.his = (C.his + 2) % 3; this.hand(); this.word('變招！', 'fake'); C.sh = 0.8; C.fl = 0.5; SFX.warp(); }
      if (u >= 1) { if (C.two) this.reveal(); else this.pick(-1); } return;
    }
    if (C.st === 'show') { C.vis = lerp(C.vis, C.t < 0.3 ? 0 : clamp(C.x, -0.9, 0.9), 1 - Math.exp(-dt * 16)); C.pow = C.pow.map(v => Math.min(1, v + dt * 5)); C.orb = 1 + 0.35 * Math.max(0, 1 - C.t * 4); if (C.t >= 0.3 && !C.told) this.tell(); if (C.t > 1.15) { this.set('push'); this.dom.go(true); } return; }
    for (let i = 0; i < 2; i++) { C.hs[i] += (this.helps(i) - C.hs[i]) * (1 - Math.exp(-dt * 15)); const m = this.mul(i), T = C.tk && C.tk.i === i ? C.tk : null; C.af[i] = T && T.o.gone && T.o.gone(T.t) ? 1e-3 : lerp(C.af[i], m < 0.99 ? 0.72 : m > 1.01 || T ? 1.22 : 1, 1 - Math.exp(-dt * 9)); /* his force shrinks or flares up */ const L = C.look[i]; if (L) { L.t += dt; if (C.tk && L.q !== C.tk) L.T += dt; else if (L.t >= L.T) { C.look[i] = null; if (L.end) L.end(); } } }
    if (C.st === 'push' && C.tk) return this.uTrick(dt);
    if (C.st === 'push') {
      const fx = C.fx; for (const f of fx) for (const k in f) if (k !== 'w' && k !== 'b') f[k] = Math.max(0, f[k] - dt); for (let i = 0; i < 2; i++) if (C.bigT[i] > 0) C.bigT[i] -= dt; for (let i = 0; i < 2; i++) C.big[i] = lerp(C.big[i], C.bigT[i] > 0 ? C.bigV[i] : 1, 1 - Math.exp(-dt * 12));
      C.surge -= dt; C.lull -= dt; C.gap -= dt; if (!C.two && (C.nextS -= dt) < 0) { C.nextS = rrange(1.0, 1.6); if (!(fx[1].wt > 0)) { C.surge = 0.42; C.lull = 0.85; C.sh = 0.9; this.shout(C.op, this.yell(C.op)); this.cry(C.op); SFX.surge(); } }
      if (!C.two && !C.used[1] && C.gap <= 0 && C.t > 0.3) { const x = -C.x, wait = { loki: 1, chronos: 1, heracles: 1 }[C.op.hero.id]; if ((wait ? x < -0.26 : C.t > C.aiAt) || x < -0.7 || C.t > 2.7) { if (C.aiOn && this.trick(1)) return; C.used[1] = true; } }
      if (C.two) C.surge = C.lull = 0; if (C.held && (C.hT = (C.hT || 0) + dt) > 0.19) { C.hT = 0; this.shove(true); }
      let dx = this.flow(dt) - C.lv * C.fo * (C.surge > 0 ? 1.7 : C.lull > 0 ? 0.62 : 1) * this.mul(1) * (fx[0].rt > 0 ? -0.3 : 1) * dt; if (fx[0].ht > 0) dx = Math.max(0, dx); if (fx[1].ht > 0) dx = Math.min(0, dx); C.x += dx; if ((C.hi = (C.hi || 0) - dt) < 0) { C.hi = 0.06; C.hist.push(C.x); }
      C.vis = lerp(C.vis, clamp(C.x, -1.05, 1.05), 1 - Math.exp(-dt * 11)) + gauss() * 0.004; C.orb = 1 + 0.12 * Math.sin(C.T * 40) * (0.4 + Math.abs(C.x)) + 0.12 * C.tap; C.sh = Math.max(C.sh, 0.12 + 0.25 * Math.min(1, C.t / 3)); C.zoom = -2.5 * Math.min(1, C.t / 3.8); SFX.humSet(C.vis, C.t / 3.8); this.dom.nums(); if (C.wasTk && !STAGE.panels.length) { C.wasTk = false; $('#clash').classList.remove('tkp'); }
      this.sparks(dt); if (Math.floor(C.t * 2.2) !== C.sfx) { C.sfx = Math.floor(C.t * 2.2); const a = rand() * TAU, q = rrange(125, 170); if (C.scr && C.sfx % 2) FX.sfxWord(C.scr[0] + Math.cos(a) * q * 1.1, C.scr[1] + Math.sin(a) * q * 0.85, /* round the ball, not on top of it */ ['嘎嘎嘎', '轟轟轟', '滋滋滋', '咚咚咚'][Math.floor(rand() * 4)], 't0'); }
      const lim = 3.8 + (C.ot ? 0.9 : 0); if (C.x >= 1) this.settle(true); else if (C.x <= -1) this.settle(false); else if (C.t > lim) { if (Math.abs(C.x) < 0.08 && !C.ot) { C.ot = 1; this.word('頂住！！', 'mid'); } else this.settle(C.x > 0 || C.x === 0 && C.D); }
      return;
    }
    if (C.st === 'end') { C.vis = lerp(C.vis, C.win ? 1.35 : -1.35, 1 - Math.exp(-dt * 9)); C.orb = 1 + C.t * 2.4; C.sh = 1; if (C.t > 0.28) C.fl = Math.min(1, (C.t - 0.28) * 5); if (C.t > 0.6) this.toOut(); return; }
    if (C.st === 'out') { this.after(dt); if (C.t > 2.5) { if (!G.dojo) S.t = S.dur = 0; else if (!C.asked) { C.asked = true; this.dom.ask(); } } }
  },
  colours() { const C = this.c, mv = (l, i, p) => C.told || i < 0 ? WALL[p.hero.id].c : hexs(l[i].c); // the kind of ball or catch until both have shown their hand; after that everybody burns in his own colours
    C.col = [mv(C.D ? DEF : ATT, C.D ? C.mine : C.mine < 0 ? 0 : C.mine, C.me), mv(C.D ? ATT : DEF, C.his, C.op)]; C.kd = C.D ? (C.his < 0 ? 9 : C.his) : C.mine < 0 ? 9 : C.mine + 3; },
  toPick() { const C = this.c; this.hush(); C.S.shot = 1; this.set('pick'); C.fl = 1; this.colours(); UI.board && 0; this.dom.open(); this.hand(); SFX.clack(); MUSIC.duck(0.4); SFX.hum(true); STAGE.clearBack(0); },
  // the other side shows what it is up to
  hand() { this.colours(); this.dom.his(); SFX.whoosh(0.6); },
  pick(i) {
    const C = this.c; if (!C || C.st !== 'pick') return; if (C.two) { if (C.sent !== undefined || i < 0) return; C.sent = i; SFX.taiko(); this.dom.chose(i); if (C.sel[1] === undefined) this.dom.wait('等對手出招……'); CMD.send('duel', { k: 'pick', i }); return; } if (C.trick) { C.trick = 0; C.his = (C.his + 2) % 3; C.fooled = true; } // he only pretended
    C.mine = i; const v = i < 0 ? -1 : C.D ? this.judge(C.his, i) : -this.judge(i, C.his); C.ver = v; C.x = clamp(v * 0.4 + C.jump + (v > 0 ? 0.12 * Math.max(0, 1 - C.t / 2.8) : 0) + (C.fm - C.fo) * 0.4, -0.72, 0.72); this.colours(); if (C.fooled) this.dom.his(); this.dom.chose(i); SFX.taiko(); this.set('show');
  },
  // ---- two players: what each of them does comes in here, at the same step on both phones. i: 0 me, 1 the other one
  obey(side, d) { const C = this.c, i = side === G.user ? 0 : 1; if (C && C.two) COS(() => { if (d.k === 'pick') this.chosen(i, d.i); else if (d.k === 'push') this.pushed(i, d.s); else if (d.k === 'trick') this.trick(i); }); },
  chosen(i, m) { const C = this.c; if (C.st !== 'pick' || C.sel[i] !== undefined || ![0, 1, 2].includes(m)) return; C.sel[i] = m; C.selT[i] = C.t; if (i) { this.dom.ready(); SFX.clack(); if (C.sent === undefined) this.dom.wait('對手選好了！'); } if (C.sel[0] !== undefined && C.sel[1] !== undefined) this.reveal(); },
  reveal() { // both have chosen, or the time is up. Whoever made up his mind sooner gets a little more out of it
    const C = this.c, [a, b] = C.sel, m = C.mine = a === undefined ? -1 : a, h = C.his = b === undefined ? -1 : b, v = C.ver = m < 0 ? (h < 0 ? 0 : -1) : h < 0 ? 1 : C.D ? this.judge(h, m) : -this.judge(m, h);
    C.x = clamp(v * 0.4 + C.jump + (m < 0 || h < 0 ? 0 : clamp((C.selT[1] - C.selT[0]) * 0.05, -0.08, 0.08)) + (C.fm - C.fo) * 0.4, -0.72, 0.72); this.set('show'); this.colours(); this.dom.chose(m); this.dom.his(); SFX.taiko();
  },
  pushed(i, soft) {
    const C = this.c; if (C.st !== 'push' || C.tk) return; const gap = C.T - (C.lastP[i] === undefined ? -9 : C.lastP[i]); C.lastP[i] = C.T; C.im[i] += 0.095 * (i ? C.fo : C.fm) * (soft ? 0.9 : Math.min(1, gap / 0.135)) * this.mul(i) * (C.fx[1 - i].rt > 0 ? -0.3 : 1);
    if (C.fx[i].wt > 0 && C.fx[i].w === 0) { C.fx[i].wt -= 0.05; const L = C.look[i]; if (L) L.T -= 0.05; } if (i) { C.tapO = 1; if (++C.nO % 9 === 4) this.shout(C.op, this.yell(C.op)); C.sh = Math.max(C.sh, 0.3); }
  },
  hisHit() { const C = this.c; return C.two ? C.tapO : C.surge > 0 ? 1 : 0; },
  // the other phone has gone: the computer finishes it for him
  alone() { const C = this.c; if (!C || !C.two) return; C.two = false; C.lv = 0.5; C.aiOn = true; C.imp = C.im[0]; if (C.st === 'pick') { C.his = C.sel[1] === undefined ? this.like(C.op, !C.D) : C.sel[1]; this.hand(); if (C.sent !== undefined) this.pick(C.sent); } },
  tell() { // so who saw through whom?
    const C = this.c, D = C.D, a = D ? C.his : C.mine, d = D ? C.mine : C.his, good = C.ver > 0; C.told = true; this.colours(); C.fl = 0.9; C.sh = 1.2; SFX.bomb(); buzz([30, 30, 60]);
    this.seen(true); if (C.mine < 0 && C.his < 0) this.word('都在發呆！', 'mid', '兩個人都忘了出招'); else if (C.his < 0) this.word('他在發呆！', 'own', '對手忘了出招'); else if (C.mine < 0) this.word('發呆了！', 'foe', '沒出招，只能硬吃'); else if (!C.ver) this.word('勢均力敵！', 'mid', '看誰力氣大'); else this.word(good ? '看穿了！' : C.fooled ? '被騙了！' : '被剋住了！', good ? 'own' : 'foe', D === good ? DEF[d].why : ATT[a].why);
  },
  shove(soft) { const C = this.c; if (!C || C.st !== 'push' || C.tk) return; if (C.two) CMD.send('duel', { k: 'push', s: soft ? 1 : 0 }); else this.press(soft); C.tap = 1; C.n++; if (C.n % 9 === 4) this.shout(C.me, this.yell(C.me)); C.sh = Math.max(C.sh, 0.35); SFX.shove(C.n); if (C.n % 3 === 0) buzz(12); this.dom.hit(); },
  press(soft) { const C = this.c, gap = C.T - (C.last === undefined ? -9 : C.last), g = 0.095 * C.fm * (soft ? 0.9 : Math.min(1, gap / 0.135)); /* faster than that and his arms cannot follow: brains count too */ C.last = C.T; C.imp += g * this.mul(0) * (C.fx[1].rt > 0 ? -0.3 : 1);
    if (C.fx[0].wt > 0 && C.fx[0].w === 0) { C.fx[0].wt -= 0.05; const L = C.look[0]; if (L) L.T -= 0.05; } /* struggling helps */ },
  mul(i) { const f = this.c.fx[i]; return (f.wt > 0 ? f.w : 1) * (f.bt > 0 ? f.b : 1); },
  // what has been put into the ball reaches it over the next few frames
  flow(dt) { const C = this.c; if (C.two) { const out = C.im.map(v => Math.sign(v) * Math.min(Math.abs(v), Math.abs(v) * dt * 10 + 0.0015)), k = Math.sign(C.kk) * Math.min(Math.abs(C.kk), Math.abs(C.kk) * dt * 13 + 0.002); C.im = C.im.map((v, i) => v - out[i]); C.kk -= k; return out[0] - out[1] + k; } const g = Math.sign(C.imp) * Math.min(Math.abs(C.imp), Math.abs(C.imp) * dt * 10 + 0.0015), k = Math.sign(C.kk) * Math.min(Math.abs(C.kk), Math.abs(C.kk) * dt * 13 + 0.002); C.imp -= g; C.kk -= k; return g + k; },
  places() { const C = this.c, V = this.view(), m = vadd(this.base, V.me), o = vadd(this.base, V.op), W = R.cssW, H = R.cssH; C.sp.forEach((s, i) => { s.pos = i ? o : m; s.scale = i ? V.os : 1; }); C.u = [this.unit(0, C.sp[0], 0, m), this.unit(1, C.sp[1], PI, o)]; C.ow = C.ow || vlerp(m, o, 0.5); C.scr = C.scr || [W / 2, H / 2]; C.sc = C.sc || [[W * 0.3, H * 0.7], [W * 0.7, H * 0.3]]; }, // nothing has been drawn yet
  // ---------- the trick: once each. i: 0 mine, 1 his ----------
  trick(i) {
    const C = this.c; if (!C || C.st !== 'push' || C.tk || C.used[i] || C.win !== null) return false; if (!C.u) this.places(); const p = i ? C.op : C.me, d = i ? C.me : C.op, id = p.hero.id, T = TRICK[id], tw = TWIST[id + '>' + d.hero.id], team = G.teams[p.side], foe = G.teams[d.side], pw = team.gauge >= 100, sg = i ? -1 : 1, self = this;
    C.used[i] = true; if (pw) { team.gauge = 0; UI.updateGauges(); }
    const q = { i, p, d, id, T, pw, tw, k: tw ? tw[0] : 1, t: 0, n: 0, c: C, rb: 0.13, z: 1, A: C.u[i], V: C.u[1 - i], b: C.ow, lead: () => sg * C.x }, K = Math.abs(q.k), hurt = q.k < 0 ? i : 1 - i, at = w => w === 'b' ? C.scr : C.sc[w === 'a' ? i : 1 - i], pt = w => w === 'b' ? q.b : (w === 'a' ? q.A : q.V).at(0, 0.7, 0.15), long = pw ? 1.25 : 1;
    // the other one has something to say about it
    const ouch = () => { if (q.said) return; q.said = true; const P = self.pan(1 - i); if (q.k < 0) STAGE.panel(p, { face: 'w w s J', pose: 'shock', text: tw[1], back: ['lines', ['#8a7fc0', '#ffffff', '#5a4a9a']], side: self.pan(i).side, top: self.pan(i).top, sec: 1.15 }); else STAGE.panel(d, tw && q.k < 0.7 ? { face: 'proud', pose: 'smug', text: tw[1], back: ['burst', WALL[d.hero.id].bg[1]], sec: 1.35, ...P } : { face: T.ouch[0], pose: q.pose || 'shock', text: tw ? tw[1] : T.ouch[1], back: q.back || ['lines', ['#e5301f', '#ffffff', '#ffd21c']], sec: 1.25, ...P }); };
    Object.assign(q, {
      kick(v) { C.kk += sg * v * (tw && v > 0 ? clamp(q.k, 0.45, 1.25) : 1); if (v > 0.05) { ouch(); C.fx[1 - i].ht = 0; } },
      weak(w, sec) { if (K) { const f = C.fx[hurt]; f.w = w; f.wt = sec * Math.min(K, 1.6) * long; } ouch(); },
      boost(b, sec) { const f = C.fx[i]; f.b = b; f.bt = sec * long; ouch(); }, hold(sec) { C.fx[i].ht = sec * long; ouch(); }, turn(sec) { C.fx[i].rt = sec * long; ouch(); },
      look(k, sec, who, end) { if (!K && who === undefined) { ouch(); q.kick(0.1); return; } const s = who === undefined ? hurt : i; C.look[s] = { k, t: 0, T: sec * (who === undefined ? Math.min(K, 1.6) * long : 1), T0: C.T, q, end }; if (LOOK[k].still && who === undefined) q.pose = 'still'; ouch(); },
      self(k, sec, end) { C.look[i] = { k, t: 0, T: sec * long, T0: C.T, q, end }; }, big(s, sec) { C.bigV = C.bigV || [1, 1]; C.bigV[i] = s; C.bigT[i] = sec * long; },
      swap() { const l = q.lead(); if (l < 0) { C.x = sg * (0.05 - l * 0.32); C.vis = C.x; C.imp = 0; C.im = [0, 0]; } else { q.weak(0.4, 0.8); q.kick(0.08); } },
      rob() { if (C.used[1 - i]) return false; C.used[1 - i] = true; if (i) self.dom.stolen(); return true; }, steal(n) { const g = Math.min(n, foe.gauge); foe.gauge -= g; G.gauge(team, g); UI.updateGauges(); },
      best() { const l = q.lead(), m = Math.max(...C.hist.map(v => sg * v), l); return sg * clamp(Math.max(m, l + 0.16), l + 0.16, l + 0.48); },
      word(w, t, cls, dx = 0, dy = 0) { const s = at(w); if (!s) return; const l = self.clear(s[0] + dx + (w === 'a' ? (i ? 0 : 60) : 0), s[1] + dy + (w === 'b' ? -50 : -30), t, cls, w === 'b' ? 2 : (w === 'a') === !!i ? 1 : 0); FX.sfxWord(l[0], l[1], t, cls); }, flash(a) { C.fl = Math.max(C.fl, a); },
      spark(col, n, w = 'b') { FX.burst(pt(w), col, Math.round(n * 0.7), 6.5, 0.05); }, burst(w, col, n, soft) { const o = pt(w); FX.burst(o, col, n, 5, 0.06); if (soft) puff(o, 16, col, 0.8, 1.8, 0.7); }, dust(w, n, col = [0.95, 0.88, 0.76]) { puff((w === 'a' ? q.A : q.V).at(0, 0.05, 0.1), n, col, 0.8, 2, 0.6); }, trail(o, col) { for (let k = 0; k < 2; k++) FX.emit({ x: o[0] + gauss() * 0.04, y: o[1] + gauss() * 0.04, z: o[2] + gauss() * 0.04, life: 0.35, size: 0.22, r: col[0], g: col[1], b: col[2], a: 0.9, soft: true }); },
    });
    if (C.used[1 - i] && C.look[i] && !['arms', 'giant', 'nose', 'shield'].includes(C.look[i].k)) C.look[i] = null; /* he shakes it off */ q.o = T.go(q); q.marks = q.o.marks.slice().sort((x, y) => x[0] - y[0]); C.tk = q; C.imp = Math.min(C.imp, 0.02); C.im = C.im.map(v => Math.min(v, 0.02)); C.surge = 0; C.fl = 0.8; C.sh = 0.8; this.hush(); this.dom.trick(q);
    STAGE.panel(p, { face: 'cast', pose: 'angry', text: T.say, back: WALL[id].bg, sec: q.o.dur * 0.86, ...this.pan(i) }); SFX.special(p.side); buzz([40, 30, 80]); FX.hitstop = 0.05; return true;
  },
  // a word goes where it belongs, unless the title of the trick or a close-up is there. who: 0 me, 1 him, 2 the ball
  clear(x, y, t, cls, who) {
    const W = R.cssW, H = R.cssH, tall = H > W, fs = { t0: 28, t1: 42, t2: clamp(W * 0.14, 46, 64), t3: clamp(W * 0.155, 50, 88) }[cls] || 42, w = [...t].length * fs, h = fs * 1.1, box = [], k = $('#clash .clTk'), d = k && !k.hidden && k.querySelector('div');
    for (let i = 0; i < 2; i++) { const p = this.pan(i), pw = (tall ? Math.min(210, W * 0.46) : Math.min(230, H * 0.52)) * p.k, ph = pw * 0.74; box.push([p.side < 0 ? 0 : W - pw - 8, Math.min(H - ph - (tall ? 86 : 46), H * p.top), pw + 8, ph + 32]); } if (d) box.push([k.offsetLeft + d.offsetLeft, k.offsetTop + d.offsetTop, d.offsetWidth, d.offsetHeight]); const C = this.c, f = C.fc, r = f ? Math.min(H * 0.13, Math.abs(f[1] - C.sc[1][1]) * 1.05) : 0; if (r) box.push([f[0] - r * 1.1, f[1] - r, r * 2.2, r * 2]); /* nor across his face */
    const hit = (a, b) => { a = clamp(a, w / 2 + 14, Math.max(w / 2 + 14, W - w / 2 - 14)); b = clamp(b, h * 1.35 + 60, H - 40) - h * 0.75; /* a word stands above the point it is given */ let s = 0; for (const q of box) { const ox = Math.min(a + w / 2, q[0] + q[2]) - Math.max(a - w / 2, q[0]), oy = Math.min(b + h / 2, q[1] + q[3]) - Math.max(b - h / 2, q[1]); if (ox > 0 && oy > 0) s += ox * oy; } return s; };
    let best = [x, y], s = hit(x, y) - w * h * 0.06; for (const p of tall ? [[[0.36, 0.47], [0.4, 0.43]], [[0.7, 0.3], [0.64, 0.33]], [[0.5, 0.42]]][who] : [[[0.44, 0.25], [0.46, 0.62]], [[0.5, 0.25], [0.5, 0.62]], [[0.5, 0.25]]][who]) { if (s <= 0) break; const l = [p[0] * W, p[1] * H + h * 0.75], v = hit(l[0], l[1]); if (v < s) { s = v; best = l; } } return best;
  },
  // where the close-ups go: his on his side, mine on mine
  pan(i) { const tall = R.cssH > R.cssW; return i ? { k: tall ? 0.84 : 0.8, side: tall ? -1 : 1, top: tall ? 0.125 : 0.13 } : { k: tall ? 0.9 : 0.92, side: tall ? 1 : -1, top: tall ? 0.575 : 0.14 }; },
  uTrick(dt) {
    const C = this.c, q = C.tk; C.t -= dt; const t0 = q.t; q.t += dt; q.A = C.u[q.i]; q.V = C.u[1 - q.i]; q.b = C.ow; while (q.n < q.marks.length && q.marks[q.n][0] <= q.t) { guard(q.marks[q.n++][1]); if (C.tk !== q) return; }
    if (q.pw && t0 < q.o.dur * 0.86 && q.t >= q.o.dur * 0.86) { C.kk += (q.i ? -1 : 1) * 0.27; C.fl = 1; C.sh = 1.6; FX.hitstop = 0.12; SFX.bomb(); SFX.boomLow(); q.word('b', '必殺！！', 't3'); q.spark([1, 0.8, 0.3], 50); }
    if (q.o.upd) guard(() => q.o.upd(q.t, dt)); C.x = clamp(C.x + this.flow(dt), -1, 1); if (!C.rew) { C.vis = lerp(C.vis, clamp(C.x, -1.05, 1.05), 1 - Math.exp(-dt * 15)); } C.orb = 1 + 0.1 * Math.sin(C.T * 40); C.sweep = (q.i ? -1.6 : 1.6) * up1(q.t, 0, 0.13) * (1 - up1(q.t, q.o.dur - 0.16, q.o.dur)); this.dom.nums();
    if (q.t >= q.o.dur) { C.tk = null; C.sweep = 0; C.gap = 0.4; C.hide = false; C.rew = 0; C.back = 0; if (C.st === 'push') this.dom.after(); }
  },
  settle(win) { const C = this.c; if (C.win !== null) return; C.win = win; C.look = [null, null]; this.set('end'); this.dom.go(false); SFX.hum(false); SFX.bomb(); SFX.boomLow(); buzz([90, 40, 160]); this.shout(win ? C.op : C.me, win ? '哇啊啊！' : '嗚哇啊！'); },
  yell(p) { const l = TONGUE[p.hero.id].yell; return l[Math.floor(rand() * l.length)]; }, cry(p) { const k = TONGUE[p.hero.id].cry; if (SFX[k]) SFX[k](); },
  // no noise left over from the picture before
  hush() { if (FX.layer) for (const e of FX.layer.querySelectorAll('.sfxw')) e.remove(); },
  toOut() { const C = this.c, D = C.D, held = C.win === D, tf = TONGUE[C.f.hero.id], tb = TONGUE[C.B.hero.id], tall = R.cssH > R.cssW, who = (p, t) => `<i>${p.hero.name}</i>${t}`; this.hush(); STAGE.panels.forEach(p => { p.sec = 0; }); C.S.shot = 2; this.set('out'); this.dom.close(); this.stand(); C.f.koFly = null; const pan = (p, face, text) => SHOW.after(0.42, () => { if (this.c !== C) return; const W = WALL[p.hero.id].bg, bad = face === 'out'; STAGE.panel(p, { face, pose: bad ? (VOICE[p.hero.id].p || 'cry') : rand() < 0.5 ? 'win' : 'smug', text, back: bad ? ['stripes', ['#3b4a78', '#4d5e92', '#5f71a8']] : W, side: C.win === D ? -1 : 1, top: tall ? (C.win === D ? 0.03 : 0.085) /* below the pause button */ : 0.06, sec: 2.2, k: tall ? 1 : 0.95 }); });
    if (held) { this.word('沒收！！', D ? 'own' : 'foe', who(C.f, tf.win[0])); this.act(C.f, t => CPOSE.got(t, C.f.gloveHand, C.f.hero.id)); setFace(C.f, 'win', 3); this.ally(true); pan(C.B, 'out', tb.lose[1]); crowdReact(G.teams[C.f.side].meta.id, 1.55, 4); SFX.crowdRoar(2.2); SFX.choir(); this.cry(C.f); C.b.visible = false; if (D) SHOW.confetti = 1.6; }
    else { const n = C.nrm; this.word('轟飛！！', D ? 'foe' : 'own', who(C.f, tf.lose[0])); this.act(C.f, t => CPOSE.blown(t)); setFace(C.f, 'shock', 3); C.f.koFly = { t: 0, v: [n[0] * 7 - n[2] * 1.4, 13.5, n[2] * 7 + n[0] * 1.4] }; C.b.pos = vadd(C.f.pos, [n[0] * 0.4, C.f.lift + 0.9, n[2] * 0.4]); C.bv = [n[0] * 12, 7.5, n[2] * 12]; this.ally(false); pan(C.B, 'win', tb.win[1]); this.cry(C.B); SFX.bomb(); FX.shake = 0.8; FX.burst(C.b.pos, [1, 0.8, 0.3], 34, 8, 0.12); crowdReact(G.teams[C.B.side].meta.id, 1.55, 4); }
  },
  // the helper of whoever came out on top: beside him on the wall, or riding the ball out of the park
  ally(held) {
    const C = this.c, S = WALL[(held ? C.f : C.B).hero.id].sp, n = C.nrm, w = [-n[2], 0, n[0]], f = C.f, side = held ? (f.gloveHand === 'L' ? -1 : 1) : 1, /* on the side where the ball is not */ add = o => SHOW.add(Object.assign({ air: true, life: 3, yaw: 0, duel: 1 }, o)), dirOf = z => aimMat(z);
    const at = (x, y, z) => [f.pos[0] + w[0] * x - n[0] * z, FIELD.fenceH + y, f.pos[2] + w[2] * x - n[2] * z], v = () => vnorm(C.bv || [n[0], 0.6, n[2]]);
    if (S.long) { const N = S.n, L = S.len, neck = []; for (let j = 0; j < N; j++) { const p = j / N * TAU + 0.5, q0 = side * (N > 1 ? [0.6, 1.08, 1.2, 0.72][j] : 0.92), top = N > 1 ? [1.62, 1.28, 0.7, 0.92][j] : 1.3;
        const P = (u, t) => held ? at(q0 * u * (1 + 0.04 * Math.sin(t * 3 + j)), 0.05 + top * Math.sin(u * 2.0) * 1.08 + 0.05 * Math.sin(t * 4 + u * 5 + j), -0.55 + 0.75 * u) : vadd(vmad(C.b.pos, v(), -0.35 - (1 - u) * L * 0.2), vadd(vscale(w, Math.cos(u * 6 - t * 7 + p) * 0.24 + (N > 1 ? Math.cos(p) * 0.3 : 0)), [0, Math.sin(u * 6 - t * 7 + p) * 0.24 + (N > 1 ? Math.sin(p) * 0.3 : 0), 0]));
        neck.push(t => { const q = []; for (let i = 0; i <= 15; i++) q.push(P(i / 15, t)); return { P: q, r: u => 0.86 * S.s * NECK(u), v: held ? vnorm([-n[0] * 0.9 + w[0] * -q0 * 0.4, -0.12 + 0.1 * Math.sin(t * 8 + j), -n[2] * 0.9 + w[2] * -q0 * 0.4]) : vnorm(vsub(q[15], q[14])) }; }); } add({ m: null, draw: (z, H) => { const l = neck.map(f => f(z.t)), hd = prop('+' + S.long); toonRopes(l, HIDE[S.long], S.s, H); for (const q of l) toonMesh(hd, { pos: q.P[15], scale: 0.86 * S.s, mat: aimMat(q.v) }, H); } }); return; }
    const k = S.n || 1; for (let j = 0; j < k; j++) { const x = held && k > 1 ? (j ? side * 1.0 : side * 0.62) : side * 0.98, hov = /sun|gust|eagle|raven|wshoe/.test(S.m(0, 0)), s = 0.94 * S.s; add({ m: z => S.m((z.t * 5 | 0) % 2, z.t + j * 0.1), pos: at(x, 1, 0), scale: s, upd: z => { const t = z.t, b = Math.abs(Math.sin(t * 7 + j)); if (held) { const q = Math.min(1, t / 0.18); z.pos = at(x, (hov ? (k > 1 && j ? 1.35 : 0.85) + 0.12 * Math.sin(t * 4 + j * 2) : 0.66 * S.s + 0.2 * b) - (S.y || 0) * -s, 0.05); z.scale = s * (q < 1 ? q * (1.4 - 0.4 * q) : 1); z.sq = hov ? [1, 1] : [1 - 0.05 * b, 1 + 0.06 * b]; z.mat = dirOf(vnorm([-n[0] - w[0] * x * 0.42, 0.02, -n[2] - w[2] * x * 0.42])); } else { const d = v(); z.pos = vadd(vmad(C.b.pos, d, -(S.f * s + 0.12)), vadd(vscale(w, k > 1 ? (j ? 0.26 : -0.26) : 0), [0, (S.y || 0) * s + 0.05 * b, 0])); z.mat = dirOf(d); if (C.t > 2.3) z.dead = true; } } }); }
  },
  // ---------- on the wall, in the park itself ----------
  act(f, p) { f.setAnim('act', { f: p }); const s = f.sprite; s.pose = p(0); s.pos = vcopy(f.pos); s.lift = f.lift; s.yaw = f.yaw; }, // there and then: the picture has just been cut
  stand() { // both feet on the padding on top of the fence, or in the air above it when the ball is that high
    const C = this.c, f = C.f, r = Math.hypot(C.p[0], C.p[2]) || 1, n = C.nrm = [C.p[0] / r, 0, C.p[2] / r]; f.pos = [n[0] * (r + 0.27), 0, n[2] * (r + 0.27)]; f.lift = C.st === 'out' ? FIELD.fenceH : Math.max(FIELD.fenceH, C.p[1] - 1.0); f.liftV = 0; C.up = f.lift; f.vel = [0, 0, 0]; f.yaw = Math.atan2(-n[0], -n[2]); f.sprite.visible = true;
  },
  onWall(dt) {
    const C = this.c, f = C.f, b = C.b; if (!C.hitOn) { C.hitOn = true; this.stand(); f.setAnim('stand'); setFace(f, 'effort', 3); const n = C.nrm, k = f.sprite.scale || 1; b.pos = vadd(f.pos, [-n[0] * 0.55 * k, f.lift + 0.72 * k, -n[2] * 0.55 * k]); FX.hitstop = 0.09; FX.shake = 0.7; SFX.crack(1, 46, 2); SFX.punch(); SFX.boomLow(); FX.burst(b.pos, [1, 0.95, 0.6], 16, 7, 0.07); comic(vadd(b.pos, [0, 0.35, 0]), '鏘——！！', 't2'); UI.say(C.D ? `${f.hero.name}在牆頂擋住了這一球！` : `什麼！${f.hero.name}跳上牆頂擋住了！`, 2); MUSIC.play('clutch'); buzz([60, 30, 60]); }
    if (f.anim.k !== 'act') this.act(f, t => CPOSE.glove(t, -0.2, f.gloveHand)); /* what is left of the play may still have had him jumping */ f.lift = C.up; f.liftV = 0; f.pos = vadd(f.pos, [C.nrm[0] * dt * 0.12, 0, C.nrm[2] * dt * 0.12]); const k = f.sprite.scale || 1; b.pos = vadd(f.pos, [-C.nrm[0] * 0.55 * k + Math.sin(C.t * 97) * 0.014, f.lift + 0.72 * k + Math.sin(C.t * 131 + 1) * 0.014, -C.nrm[2] * 0.55 * k]);
    if (rand() < dt * 60) { const d = vnorm([gauss() - C.nrm[0], gauss(), gauss() - C.nrm[2]]); FX.emit({ x: b.pos[0], y: b.pos[1], z: b.pos[2], vx: d[0] * 6, vy: d[1] * 6, vz: d[2] * 6, life: 0.3, size: 0.13, r: 1, g: 0.85, b: 0.4 }); }
  },
  after(dt) {
    const C = this.c, b = C.b, f = C.f; if (C.win === C.D) { f.liftV = 0; f.lift = FIELD.fenceH + Math.abs(Math.sin(Math.min(C.t, 0.9) * 7)) * 0.12 * Math.max(0, 0.9 - C.t);
      if ((SIM.on ? f.sprite.pose : f.sprite.J) && f.anim.k === 'act') { b.pos = this.tip(f, SIM.on); C.mitt = true; b.visible = C.t > 0.04; } return; }
    if (C.t > 2.4) { b.visible = false; return; }
    C.bv[1] -= 6 * dt; b.pos = vmad(b.pos, C.bv, dt); for (let i = 0; i < 2; i++) FX.emit({ x: b.pos[0] + gauss() * 0.08, y: b.pos[1] + gauss() * 0.08, z: b.pos[2] + gauss() * 0.08, life: 0.5, size: 0.5, r: 1, g: 0.55 + rand() * 0.3, b: 0.2, a: 0.8, soft: true });
  },
  // half in, half out of the end of the mitt
  tip(f, calc) { /* calc: worked out from the pose, the same on two phones; otherwise where it was last drawn */ const J = calc ? solveSkeleton(f.sprite.pose, f.sprite.look) : f.sprite.J, k = f.gloveHand, h = J['ha' + k]; return f.sprite.localToWorld(vmad(h, vnorm(vsub(h, J['el' + k])), 0.22 * (f.sprite.look._body.arm > 1.25 ? 1.24 : 1))); },
  cam(vf) {
    const C = this.c, n = C.nrm || [0, 0, -1], w = [-n[2], 0, n[0]], q = [C.f.pos[0], C.f.lift, C.f.pos[2]], base = vmad([C.p[0], 0, C.p[2]], n, 0.27);
    if (C.S.shot === 2) { const y = FIELD.fenceH; if (C.win === C.D) { const k = smooth(clamp(C.t / 1.6, 0, 1)), tall = R.cssH > R.cssW, sx = (C.f.gloveHand === 'L' ? -1 : 1) * (tall ? 0.42 : 0.5); /* room for his helper */ return { eye: vadd(vmad(vmad(base, n, (tall ? -5.3 : -4.6) + 0.6 * k), w, sx + (0.9 - 0.5 * k)), [0, y - 0.5 + 1.15 * k, 0]), tgt: vadd(vmad(base, w, sx), [0, y + (tall ? 0.42 : 0.62) + 0.1 * k, 0]), fov: vf(38, 38, 58), focus: [4.4, 26], snap: 9 }; }
      if (C.t > 1.45 && C.last) return C.last; // he is gone: the picture stays where it lost him
      return (C.last = { eye: vadd(vmad(vmad(base, n, -7.5), w, 2.6), [0, 1.3, 0]), tgt: vlerp(vadd(base, [0, y + 0.6, 0]), [q[0], q[1] + 0.4, q[2]], 0.75), fov: vf(46, 40, 62), focus: [12, 80], snap: 9 }); }
    return { eye: vadd(vmad(vmad(base, n, -2.6), w, 2.7), [0, q[1] + 0.95, 0]), tgt: vadd(vmad(base, n, -0.25), [0, q[1] + 0.74, 0]), fov: vf(36, 34, 54), focus: [3.7, 9], snap: 9 };
  },
  sparks(dt) {
    const C = this.c; if (!C.ow) return; C.spk = (C.spk || 0) + dt * (70 + 60 * C.tap); while (C.spk >= 1) { C.spk -= 1; const d = vnorm([gauss(), gauss(), gauss() * 0.5]), v = rrange(1.5, 5), own = rand() < 0.5, c = rand() < 0.4 ? [1, 1, 1] : C.col[own ? 0 : 1][2]; FX.emit({ x: C.ow[0], y: C.ow[1], z: C.ow[2] + 0.2, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, life: rrange(0.25, 0.6), size: rrange(0.03, 0.075), r: c[0], g: c[1], b: c[2], drag: 1.5 }); }
  },
  // ---------- hands ----------
  bot(dt) { // the demo plays your side as well
    const C = this.c; if (C.st === 'pick' && C.t > (C.botT = C.botT || rrange(0.7, 1.6))) { const v = rand() < 0.7 ? 1 : 0; this.pick([0, 1, 2].find(q => (C.D ? this.judge(C.his, q) : -this.judge(q, C.his)) === v)); }
    else if (C.st === 'push' && (C.botN = (C.botN || 0) - dt) < 0) { C.botN = rrange(0.12, 0.2); this.touch(); this.lift(); if (C.t > (C.botK = C.botK || rrange(0.5, 1.8))) this.trick(0); }
  },
  touch() { const C = this.c; if (!C) return; if (C.st === 'push') { C.held = true; C.hT = -0.22; this.shove(); } else if (C.st === 'out' && C.t > 0.7) { if (G.dojo) { if (!C.asked) { C.asked = true; this.dom.ask(); } } else CMD.send('skip', {}); } },
  lift() { if (this.c) this.c.held = false; },
  skip() { const C = this.c; if (!C || C.two && (C.st !== 'out' || C.t < 0.7)) return; if (C.win === null) C.win = rand() < clamp(0.45 + C.x * 0.6, 0.1, 0.9); if (!C.nrm) this.stand(); C.f.koFly = null; if (C.win !== C.D) C.f.sprite.visible = false; G.endScene(); },
  finish() {
    const C = this.c; if (!C) return; this.c = null; this.dom.close(true); SFX.hum(false); this.sweepUp(); const b = C.b, f = C.f, n = C.nrm, r = Math.hypot(C.p[0], C.p[2]); if (MUSIC.want !== undefined || MUSIC.cur) MUSIC.play(G.song()); b.locked = false; b.visible = true; FLD.rob = null; FLD.ask = null; G.setPhase('play');
    if (C.win === C.D) { // down he comes on the right side of the wall
      f.koFly = null; f.pos = [n[0] * (r - 0.62), 0, n[2] * (r - 0.62)]; f.lift = FIELD.fenceH; f.liftV = 0; f.setAnim('jump'); b.pos = vadd(f.pos, [0, f.lift + 0.9, 0]); b.vel = [0, 0, 0]; b.state = 'fly'; b.landed = false; b.hr = false; C.f.sprite.visible = true; G.gauge(G.teams[f.side], 10); this.quiet = true; secureCatch(f, b, 'rob'); this.quiet = false; G.slowT = Math.min(G.slowT, 0.4);
    } else { b.state = 'fly'; b.hr = true; b.vel = vcopy(C.v); b.pos = vcopy(C.p); FX.homeRun(b); if (f.koFly) { f.koFly = null; f.sprite.visible = false; } f.lift = 0; f.liftV = 0; f.setAnim('sad'); }
  },
  // big lettering in the middle: who: own | foe | mid | fake
  word(t, who, sub) { const l = $('#clash .clBig'); l.className = 'clBig ' + who + (this.c && this.c.st === 'out' ? ' low' : ''); l.innerHTML = `<div style="--n:${[...t].length}">${ptx(t)}</div>${sub ? `<small>${sub}</small>` : ''}`; l.hidden = false; l.style.animation = 'none'; void l.offsetWidth; l.style.animation = ''; clearTimeout(this.wT); this.wT = setTimeout(() => { l.hidden = true; }, who === 'fake' ? 650 : 1250); },
  shout(p, t) { const me = p === this.c.me, W = R.cssW, H = R.cssH; let l = H > W ? me ? [W * 0.62, H * 0.64] : [W * 0.52, H * 0.1] : me ? [W * 0.36, H * 0.17] : [W * 0.88, H * 0.36]; if (STAGE.panels.length) l = this.clear(l[0], l[1], t, 't1', me ? 0 : 1); FX.sfxWord(l[0], l[1], t, 't1'); },
  // ---------- the picture ----------
  view() { // yours in front with his back to us, the other one far off and larger than life
    return R.cssH > R.cssW ? { eye: [0.36, 1.72, 4.7], tgt: [0.1, 1.06, -1], fov: 46, me: [-0.34, -0.26, 0.95], op: [0.5, 1.12, -3.2], os: 1.75, h: [[0.6, 0.42, 0.68], [-0.5, -0.34, -0.8]], ss: [0.74, 1.12], gx: 1.9 } : { eye: [0.1, 1.5, 4.6], tgt: [0.0, 0.98, -1], fov: 29, me: [-1.05, -0.05, 0.9], op: [1.95, 0.44, -3.1], os: 1.55, h: [[0.8, 0.12, 0.6], [-0.72, -0.12, -0.7]], ss: [0.66, 0.98], gx: 1.5 };
  },
  dress(i, pl, pos, yaw, sc, pose, face, t) {
    const sp = this.c.sp[i], big = pl.hero.look.scale || 1; sp.look._t = t; sp.scale = sc * Math.max(i ? 0.94 : 0.8, Math.min(1.12, big)); sp.lift = 0; sp.pos = pos; sp.yaw = yaw; sp.pose = pose; sp.face = bruised(pl, lookOf(pl.hero.id, face)); sp.gray = 0; sp.xray = false; sp.dis = 0; sp.tint = [1, 1, 1, 1]; sp.sq = [1, 1]; sp.visible = true; return sp;
  },
  // how one of them stands just now: pushing, in the middle of his trick, or suffering from the other one's
  man(i, pl, pos, dir, sc, kk, face0, t) {
    const C = this.c, att = pl === C.B, own = !i, tk = C.tk && C.tk.i === i ? C.tk : null, L = C.look[i], D = L && LOOK[L.k], o = tk && tk.o, left = pl.gloveHand === 'R', l = i && pl.hero.bats === 'L', side = att ? (l ? 1.2 : -1.2) : 0; let t1 = t; if (D && D.hold) t1 = D.still ? L.T0 : L.T0 + Math.min(0.05, t - L.T0);
    const push = CPOSE.poise(att ? CPOSE.bat(t1, kk, pl.hero, own) : CPOSE.glove(t1, kk, pl.gloveHand, own), pl.hero.id, t1, kk, att ? null : pl.gloveHand); let P = push, yaw = dir + side, face = face0, off = null, sq = null, k2 = 1, w = 1, src = null;
    if (o) { src = o.pose(Math.min(tk.t, o.dur)); face = o.face(tk.t); if (o.off) off = o.off(tk.t); if (o.sc) k2 = o.sc(tk.t); if (o.sq) sq = o.sq(tk.t); w = Math.min(up1(tk.t, -0.02, 0.09), 1 - up1(tk.t, o.dur - 0.1, o.dur)); }
    else if (D) { if (D.pose) { src = D.pose(L.t); w = Math.min(up1(L.t, -0.03, 0.08), 1 - up1(L.t, L.T - 0.1, L.T)); } if (D.face) face = D.face; if (D.off) off = D.off(L.t, L.T, i); if (D.sc) k2 = D.sc(L.t, L.T); if (D.sq) sq = D.sq(L.t, L.T); }
    if (src) { P = left && !(o && o.nog && src.bow) ? mirrorPose(src) : Object.assign({}, src); if (!att && !(o && o.nog)) P.glove = pl.gloveHand; else if (att && !P.bat && !P.bow && !P.nobat && !(o && !o.arm) && !pl.hero.archer) P.bat = { hand: left ? 'L' : 'R', dir: vnorm([left ? -0.55 : 0.55, 0.8, -0.15]) }; if (w < 1) { const keep = P; P = lerpPose(push, P, w); if (w > 0.4) { P.bat = keep.bat; P.bow = keep.bow; P.glove = keep.glove; P.fist = keep.fist; } } yaw = dir + side * (1 - w); }
    const sp = this.dress(i, pl, pos, yaw, sc, P, face, t); if (k2 !== 1) { sp.pos = vadd(sp.pos, [0, -(k2 - 1) * 0.52 * sp.scale, 0]); sp.scale *= k2; } if (off) { const f = [Math.sin(dir), 0, Math.cos(dir)], s = sp.scale; sp.pos = vadd(sp.pos, [(-f[2] * off[0] + f[0] * off[2]) * s, off[1] * s, (f[0] * off[0] + f[2] * off[2]) * s]); }
    if (sq) sp.sq = sq; if (D && !o) { if (D.gray) sp.gray = 1; if (D.xray) sp.xray = D.xray(L.t); } sp.wear = Object.assign({}, pl.wear); if (D && D.wear && !o) for (const k in D.wear) sp.wear[k] = { t: 9, a: Math.max(0, L.t - (D.wear[k] === true || D.wear[k] === 1 ? 0 : D.wear[k])), len: 0.5 }; if (D && D.heat) { const a = 0.5 + 0.5 * Math.sin(t * 24); sp.tint = [1.12, 0.94 - 0.16 * a, 0.9 - 0.2 * a, 1]; } return sp;
  },
  // a place beside somebody: x to his right, y up, z the way he faces
  unit(i, sp, dir, foot) { const f = [Math.sin(dir), 0, Math.cos(dir)], r = [-f[2], 0, f[0]], s = sp.scale, o = foot || sp.pos; return { sp, f, r, s, o, yaw: dir, at: (x, y, z) => [o[0] + (r[0] * x + f[0] * z) * s, o[1] + y * s, o[2] + (r[2] * x + f[2] * z) * s], off: (t, T) => { const L = this.c.look[i], q = L && LOOK[L.k].off ? LOOK[L.k].off(t, T === undefined ? L.T : T, i) : null; return q ? [(r[0] * q[0] + f[0] * q[2]) * s, q[1] * s, (r[2] * q[0] + f[2] * q[2]) * s] : [0, 0, 0]; }, hand: k => sp.J ? sp.localToWorld(sp.J['ha' + (sp.pose.mir ? (k === 'R' ? 'L' : 'R') : k)]) : [o[0], o[1] + 0.6 * s, o[2]], nose: () => { const m = sp.model; if (!m || !m.ready || !sp.hd) return [o[0], o[1] + 0.95 * s, o[2]]; const A = headAt(m), a = vlerp(A.eyes, A.mouth, 0.45); return sp.localToWorld(L.at(sp.hd.c, sp.hd.B, a[0], a[1], a[2] - 0.02)); } }; },
  // screen place of a point, in the shader's units (middle = 0, one screen height = 1)
  at(p) { const s = worldToScreen(p); return [(s[0] - R.cssW / 2) / R.cssH, (R.cssH / 2 - s[1]) / R.cssH]; },
  paint() {
    const C = this.c, gl = R.gl, V = this.view(), O = this.base, add = q => vadd(O, q), t = C.T - (C.back || 0) * 2, tall = R.cssH > R.cssW, D = C.D, k = clamp(C.vis, -1.3, 1.3), fog = R.env.fog, shk = C.sh * 0.05; R.env.fog = [900, 999];
    glSetCamera(add([V.eye[0] + gauss() * shk, V.eye[1] + gauss() * shk, V.eye[2]]), add(V.tgt), (V.fov + (C.zoom || 0)) * DEG, R.cssW / R.cssH);
    const mp = add(V.me), op = add(V.op), dx = op[0] - mp[0], dz = op[2] - mp[2], yw = Math.atan2(dx, dz), faceMe = C.st === 'end' && C.win === false ? 'hurt' : k < -0.3 ? 'hurt' : 'cast', faceOp = C.st === 'end' && C.win ? 'hurt' : k > 0.35 ? 'hurt' : C.st === 'pick' ? 'proud' : 'cast';
    const lose = C.st === 'end' ? smooth(clamp(C.t / 0.4, 0, 1)) : 0, me = this.man(0, C.me, C.win === false ? vadd(mp, [-0.5 * lose, 0.25 * lose, 1.6 * lose]) : mp, yw, 1, clamp(k, -1, 1), faceMe, t), opp = this.man(1, C.op, C.win ? vadd(op, [0.8 * lose, 1.1 * lose, -2.6 * lose]) : op, yw + PI, V.os, clamp(-k, -1, 1), faceOp, t);
    C.u = [this.unit(0, me, yw, me.pos), this.unit(1, opp, yw + PI, opp.pos)];
    // the line between them, and where on it the two forces meet
    const fwd = [Math.sin(yw), 0, Math.cos(yw)], h0 = vadd(vmad(mp, fwd, 0.45), D ? [0.4, 0.95, 0] : [0.3, 0.7, 0]), h1 = vadd(vmad(op, fwd, -0.6 * V.os), [0, 0.48 * V.os, 0]), g0 = vadd(mp, tall ? [0.5, 1.42, -0.5] : [0.75, 1.25, -0.5]), near = this.at(h0), far = this.at(h1), u = clamp(0.5 + k * 0.44, 0.0, 1), ow = vlerp(g0, h1, Math.pow(u, V.gx)), o = this.at(ow);
    const PR = PROG.clash, U = PR.u, asp = R.cssW / R.cssH, WM = WALL[C.me.hero.id], WO = WALL[C.op.hero.id], A0 = Math.hypot(far[0] - near[0], far[1] - near[1]) || 1, ax = [(far[0] - near[0]) / A0, (far[1] - near[1]) / A0], sh2 = C.sweep || 0;
    // each of them brings his own picture; they are torn where the two meet
    const pic = (W, cut) => STAGE.paint({ k: W.back.k, c: C.look.some((L, i) => L && L.k === 'dance' && (i ? WM : WO) === W) ? [0, 1, 2].map(k => DISCO[((t * 7 | 0) + k * 2) % 6]) : W.back.c, t: t + 3, o: [0, 0.02], inn: 0, cut, ct: t, cs: sh2 }, asp, 1);
    const pass = (m) => {
      gl.useProgram(PR.p); gl.uniform1i(U.uM, m); gl.uniform1f(U.uT, t); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uTap, C.tap); gl.uniform1f(U.uFl, C.fl); gl.uniform1f(U.uSh, sh2); gl.uniform1f(U.uFk, C.tk || C.pow[0] + C.pow[1] < 1.2 ? 0 : 1); gl.uniform2fv(U.uO, o); gl.uniform2fv(U.uP, near); gl.uniform2fv(U.uQ, far); gl.uniform2i(U.uAu, WM.a, WO.a); gl.uniform2i(U.uBm, WM.b, WO.b);
      const s1 = this.at(vadd(me.pos, [0, 0.72 * me.scale, 0])), s2 = this.at(vadd(opp.pos, [0, 0.72 * opp.scale, 0])), hh = (sp, p) => Math.abs(this.at(vadd(p, [0, 1.36 * sp.scale, 0]))[1] - this.at(p)[1]); gl.uniform2fv(U.uS1, s1); gl.uniform2fv(U.uS2, s2); gl.uniform2f(U.uH, hh(me, me.pos) * (1 + 0.05 * C.tap + 0.12 * C.pow[0]) * C.af[0], hh(opp, opp.pos) * (1 + 0.14 * this.hisHit() + 0.1 * C.pow[1]) * C.af[1]);
      gl.uniform2f(U.uB, C.pow[0], C.pow[1]); const size = tall ? 1 : 1.25; gl.uniform3f(U.uW, 0.06 * size, (0.058 + 0.018 * (1 - u)) * size * (C.orb || 1), 0.034 * size); gl.uniform1i(U.uKd, C.kd === undefined ? 9 : C.kd);
      for (const [n, c] of [['uE', C.col[0]], ['uF', C.col[1]]]) gl.uniformMatrix3fv(U[n], false, c.flat());
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(R.quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    };
    const W0 = POST.main.w, H = POST.main.h, tone = [1.05, 1.05, 1.05], tk = C.tk; C.ow = ow; if (tk) { tk.A = C.u[tk.i]; tk.V = C.u[1 - tk.i]; tk.b = ow; tk.rb = 0.13 * (C.orb || 1); tk.z = lerp(1, 1.5, u); }
    // props of a trick, layer by layer: 0 round the far one, 1 in the middle, 2 round the near one
    const show = lay => {
      const put = (l, n, q) => { if (l === lay) toonMesh(prop(n), q, H); };
      if (tk && tk.o.draw) guard(() => tk.o.draw(tk.t, (l, n, q) => put(l === 'm' ? 1 : (l === 'a') === (tk.i === 1) ? 0 : 2, n, q)), () => { tk.o.draw = null; });
      for (let i = 0; i < 2; i++) { const L = C.look[i], D = L && LOOK[L.k]; if (D && D.draw && !(tk && tk.i === i && L.q !== tk)) guard(() => { const q = { i, b: ow, rb: 0.13 * (C.orb || 1), z: lerp(1, 1.5, u), A: C.u[i], V: C.u[1 - i] }; D.draw(L.t, (n, o) => put(o.mid ? 1 : i ? 0 : 2, n, o), C.u[i], L.T, q); }, () => { C.look[i] = null; }); }
    };
    // somebody else's shape in the same clothes: extra heads and arms, doubles, a visit to the other side
    const extra = (i, sp, z, U) => { const keep = [sp.pose, sp.face, sp.pos, sp.yaw, sp.sq, sp.scale, sp.wear, sp.gray, sp.tint, sp.J, sp.hd]; sp.pose = z.pose; sp.face = z.face; sp.pos = U.at(z.x, z.y, z.z); sp.yaw = U.yaw + z.yaw; sp.sq = [1, 1]; sp.dis = z.dis || 0; sp.gray = 0; if (z.s) sp.scale = z.s; toonDraw(sp, tone, H); sp.dis = 0; [sp.pose, sp.face, sp.pos, sp.yaw, sp.sq, sp.scale, sp.wear, sp.gray, sp.tint, sp.J, sp.hd] = keep; };
    const person = (i, sp) => {
      const T = tk && tk.i === i ? tk : null, L = C.look[i], D = L && LOOK[L.k], tw = T && T.o.twins ? T.o.twins(T.t) : D && D.twins && !(T && T.t < 0.1) ? D.twins(L.t, L.T) : null; if (tw) for (const z of tw) extra(i, sp, z, C.u[i]);
      if (!(T && T.o.gone && T.o.gone(T.t))) { toonDraw(sp, tone, H); drawWear({ sprite: sp, wear: sp.wear, hero: (i ? C.op : C.me).hero }, H); }
      if (tk && tk.i !== i && tk.o.visit) { const z = tk.o.visit(tk.t), o = C.sp[tk.i]; if (z) { z.s = o.scale * C.u[i].s / C.u[1 - i].s; extra(1 - i, o, z, C.u[i]); } }
    };
    postBegin(); FACE.left = 2; pic(WO); pic(WM, [o[0], o[1], ax[0], ax[1]]); pass(0); toonBegin(W0, H); person(1, opp); show(0);
    pass(1); gl.clear(gl.DEPTH_BUFFER_BIT); toonBegin(W0, H); const cam = q => vadd(vadd(vscale(R.camRight, q[0]), vscale(R.camUp, q[1])), vscale(R.camFwd, q[2]));
    for (const i of [1, 0]) { const want = this.helps(i); if (this.still) C.hs[i] = want; if (C.pow[i] > 0.02 && C.hs[i] > 0.03) this.helper(i, i ? h1 : h0, ow, vnorm(cam(V.h[i])), V.ss[i] * C.hs[i], H); }
    if (!C.hide) { const sz = SPD.size, cur = SPD.cur; SPD.size = () => 0.24 * (C.orb || 1); SPD.cur = null; SPD.spin += 0.5; SPD.drawBall(ow, H); SPD.size = sz; SPD.cur = cur; } // the ball itself, in the middle of it all
    show(1); gl.clear(gl.DEPTH_BUFFER_BIT); person(0, me); show(2); const px = p => { const s = worldToScreen(p); return [s[0], s[1]]; }; C.sc = [px(C.u[0].at(0, 1.3, 0)), px(C.u[1].at(0, 1.3, 0))]; C.fc = px(C.u[1].at(0, 0.98, 0.2));
    C.scr = [(o[0] * R.cssH) + R.cssW / 2, R.cssH / 2 - o[1] * R.cssH]; FX.draw(); const foc = POST.focus; POST.focus = [6, 60]; postEnd(); POST.focus = foc; STAGE.drawPanels(); R.env.fog = fog;
  },
  // it steps aside for a moment while he does something that needs the room
  helps(i) { const C = this.c, L = C.look[i]; return (C.tk && C.tk.i === i && (C.tk.o.alone || i)) || (L && (LOOK[L.k].nohelp || L.k === 'nose')) ? 0 : 1; },
  // what pushes at his side: its front against the ball at b, his hands at a, d the way it leans
  helper(i, a, b, d, s0, H) {
    const C = this.c, S = WALL[(i ? C.op : C.me).hero.id].sp, t = C.T, up = C.pow[i], fin = C.st === 'end' ? smooth(clamp(C.t / 0.45, 0, 1)) : 0, won = C.win === !i, k = i ? -C.vis : C.vis, hit = i ? this.hisHit() : C.tap, step = i ? (C.two ? C.nO : t * 5 | 0) % 2 : C.n % 2, sq = [1 + 0.1 * hit + 0.16 * clamp(-k, 0, 1), 1 - 0.07 * hit - 0.12 * clamp(-k, 0, 1)], pop = up < 1 ? up * (1.5 - 0.5 * up) : 1, s = s0 * S.s * pop * (1 + 0.1 * hit) * ((C.big || [1, 1])[i]) * (won ? 1 + 0.55 * fin : 1 - 0.5 * fin), rb = 0.13 * (C.orb || 1), jit = Math.sin(t * 47 + i) * 0.012;
    if (fin && !won) { b = vadd(b, vadd(vscale(R.camRight, (i ? 0.9 : -0.9) * fin), vscale(R.camUp, (i ? 1.0 : 0.7) * fin))); const a2 = fin * 7, c2 = Math.cos(a2), s2 = Math.sin(a2); d = vnorm([d[0] * c2 - d[1] * s2, d[0] * s2 + d[1] * c2, d[2]]); }
    if (S.long) { // heads on long necks, winding their way out of his hands
      const D = vsub(b, a), L = vlen(D), side = vnorm(vcross(d, [0, 1, 0])), upv = vcross(side, d), n = S.n, hd = prop('+' + S.long), ropes = [], heads = [];
      for (let j = 0; j < n; j++) {
        const p = j / n * TAU + (n > 1 ? 0.5 : 0) + (n > 1 ? 0.18 * Math.sin(t * 1.7 + j) : 0), rad = n > 1 ? S.r * s0 * 1.5 : 0, off = vadd(vscale(side, Math.cos(p) * rad), vscale(upv, Math.sin(p) * rad)), hdD = vnorm(vsub(d, vscale(off, n > 1 ? 0.9 : 0))), head = vadd(vmad(b, hdD, -(S.f * s + rb) + jit), vscale(off, 1)), base = vadd(a, vscale(off, n > 1 ? 2.3 : 1.5)), N = S.len, body = 0.16 * s * N * 1.15, l = vlen(vsub(head, base)), A = clamp(Math.sqrt(Math.max(0, body * body - l * l)) * 0.3, 0.05 * s0, (n > 1 ? 0.2 : 0.3) * s0);
        const at = u => { const f = u * 6.2 - t * 6 + p * 2, e = A * Math.sin(PI * Math.min(1, u * 1.02)); return vadd(vlerp(base, head, u), vadd(vscale(side, Math.cos(f) * e), vscale(upv, Math.sin(f) * e))); };
        const M = 15, P = []; for (let q = 0; q <= M; q++) P.push(at(q / M * 0.985)); ropes.push({ P, r: v => s * NECK(v) }); heads.push([head, hdD, j]);
      }
      toonRopes(ropes, HIDE[S.long], s, H); for (const [p, v, j] of heads) toonMesh(hd, { pos: p, scale: s * (1 + 0.05 * Math.sin(t * 9 + j)), mat: aimMat(v), sq }, H);
      return;
    }
    const n = S.n || 1; for (let j = 0; j < n; j++) { // solid ones, one or two of them
      let D = d, o = [0, 0, 0]; const side = vnorm(vcross(d, [0, 1, 0])), q = n > 1 ? (j ? 1 : -1) : 0, kick = S.kick ? 0.16 * Math.max(0, Math.sin(t * 15 + j * PI)) : 0; if (q) { o = vscale(side, q * 0.27 * s); D = vnorm(vsub(d, vscale(side, q * 0.35))); }
      const run = S.run ? Math.abs(Math.sin(t * 13)) * 0.03 : 0, Y = [0, 1, 0], pos = vadd(vadd(vmad(b, D, -(S.f * s + rb * 0.75) - kick * s + jit), vscale(Y, (S.y || 0) * s + run * s)), o); let mat = aimMat(D); if (S.spin) { const an = Math.sin(t * 3) * S.spin, c = Math.cos(an), z = Math.sin(an); mat = [mat[0] * c + mat[1] * z, mat[1] * c - mat[0] * z, mat[2], mat[3] * c + mat[4] * z, mat[4] * c - mat[3] * z, mat[5], mat[6] * c + mat[7] * z, mat[7] * c - mat[6] * z, mat[8]]; }
      toonMesh(prop(S.m(S.puff ? (hit > 0.3 || (t * 2.4) % 1 < 0.5 ? 1 : 0) : S.pop ? (hit > 0.25 || (t * 3) % 1 < 0.6 ? 1 : 0) : step, t + j * 0.09)), { pos, scale: s, mat, sq }, H);
    }
  },
};
// ---------- what is printed over the picture ----------
const BURST = (() => { let s = ''; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 43 : 55 + 3 * Math.sin(i * 2.7); s += (i ? 'L' : 'M') + (60 + Math.sin(a) * r).toFixed(1) + ' ' + (60 - Math.cos(a) * r).toFixed(1); } return s + 'Z'; })();
CLASH.dom = {
  el: q => $('#clash ' + q),
  open() {
    const C = CLASH.c, D = C.D, L = D ? DEF : ATT, F = D ? ATT : DEF, box = $('#clash'); box.hidden = false; $('#hud').classList.add('clash'); this.el('.clMe').hidden = true; this.el('.clGo').hidden = true; this.el('.clSp').hidden = true; this.el('.clBig').hidden = true;
    this.el('.clAsk').textContent = C.two ? D ? '猜他怎麼打，選一招接住它！' : '猜他怎麼守，選一招轟開他！' : D ? '看球的氣勢，選一招接住它！' : '看他怎麼守，選一招轟開他！'; this.el('.clRow').innerHTML = L.map((m, i) => { const f = F[D ? i : (i + 1) % 3]; return `<button class="clC" data-i="${i}" style="--a:${m.c[0]};--b:${m.c[1]};--c:${m.c[2]};--r:${[-4, 1, 4][i]}deg"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#cl-${m.id}"/></svg><b>${m.n}</b><em>剋<svg viewBox="0 0 64 64" aria-label="${f.n}"><use href="#cl-${f.id}"/></svg></em></button>`; }).join('');
    this.say(false, TONGUE[C.op.hero.id].hi[D ? 1 : 0]); this.el('.clPick').hidden = false; for (const b of box.querySelectorAll('.clC')) b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); SFX.init(); CLASH.pick(+b.dataset.i); };
    this.el('.clSp').onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (CLASH.c && CLASH.c.two) { if (CLASH.c.st === 'push' && !CLASH.c.tk && !CLASH.c.used[0]) { this.el('.clSp').hidden = true; CMD.send('duel', { k: 'trick' }); } } else CLASH.trick(0); };
  },
  // two players: he keeps his cards to himself until both have chosen
  wait(t) { this.el('.clAsk').textContent = t; }, ready() { const e = this.el('.clHe div'), on = CLASH.c.sel[1] !== undefined; this.el('.clHe').style.setProperty('--b', on ? '#19a34a' : '#e5301f'); if (e) e.innerHTML = ptx(on ? '選好了' : '？？？'); },
  plate(el, p, m) { el.hidden = false; el.style.setProperty('--b', m ? m.c[1] : '#fff'); el.style.setProperty('--a', m ? m.c[0] : '#1d1020'); el.style.setProperty('--c', m ? m.c[2] : '#fff'); el.innerHTML = `<i>${p.hero.name}</i>${m ? `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#cl-${m.id}"/></svg><div>${ptx(m.n)}</div>` : ''}<span>氣力 <b>0</b></span>`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; },
  his() { const C = CLASH.c, l = C.D ? ATT : DEF; this.plate(this.el('.clHe'), C.op, C.his < 0 ? null : l[C.his]); if (C.two && C.st === 'pick') { this.el('.clHe i').insertAdjacentHTML('afterend', '<div></div>'); this.ready(); } this.nums(); },
  time(u) { this.el('.clT i').style.transform = `scaleX(${u.toFixed(3)})`; },
  say(own, t) { const e = this.el('.clSay'); e.className = 'clSay' + (own ? ' own' : ''); e.textContent = t; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; },
  chose(i) { const C = CLASH.c, mum = C.two && C.st === 'pick'; if (mum) for (const b of $('#clash').querySelectorAll('.clC')) b.classList.add(+b.dataset.i === i ? 'got' : 'off'); else this.el('.clPick').hidden = true; if (mum) return; /* my card is up already; the rest when both are */ if (!C.two || i >= 0) this.say(true, TONGUE[C.me.hero.id].hi[C.D ? 0 : 1]); this.plate(this.el('.clMe'), C.me, i < 0 ? null : (C.D ? DEF : ATT)[i]); this.nums(); },
  go(on) { this.el('.clSay').hidden = true; this.el('.clGo').hidden = !on; if (on) this.sp(); else { this.el('.clSp').hidden = true; this.el('.clTk').hidden = true; $('#clash').classList.remove('tk', 'tkp'); } },
  // the trick, waiting to be used; burning when the bar is full
  sp() { const C = CLASH.c, b = this.el('.clSp'), T = TRICK[C.me.hero.id], W = WALL[C.me.hero.id].c.map(q => `rgb(${q.map(v => Math.round(v * 255))})`), n = T.n.replace(/！(?=.)/g, ''), k = [...n].length; if (C.used[0]) { b.hidden = true; return; } b.style.setProperty('--a', W[0]); b.style.setProperty('--b', W[1]); b.style.setProperty('--c', W[2]); b.className = 'clSp' + (G.teams[C.me.side].gauge >= 100 ? ' hot' : '') + (CLASH.seen() < 5 ? ' new' : ''); b.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="${BURST}"/></svg><small>${G.teams[C.me.side].gauge >= 100 ? '必殺' : '神技'}</small><i class="n${k}">${k === 4 ? [...n].map((c, i) => i === 2 ? '<br>' + c : c).join('') : n}</i>`; b.hidden = false; },
  trick(q) { const box = $('#clash'), t = this.el('.clTk'), W = WALL[q.id].c.map(c => `rgb(${c.map(v => Math.round(v * 255))})`); box.classList.add('tk', 'tkp'); CLASH.c.wasTk = true; if (!q.i) this.el('.clSp').hidden = true; t.className = 'clTk ' + (q.i ? 'foe' : 'own'); t.style.setProperty('--a', W[0]); t.style.setProperty('--b', W[1]); t.style.setProperty('--c', W[2]); t.innerHTML = `<small>${q.pw ? '必殺' : '神技'}</small><div style="--n:${[...q.T.n].length}">${ptx(q.T.n)}</div>`; t.hidden = false; this.el('.clBig').hidden = true; },
  after() { $('#clash').classList.remove('tk'); this.el('.clTk').hidden = true; this.sp(); },
  stolen() { const b = this.el('.clSp'); if (b.hidden) return; b.classList.add('gone'); setTimeout(() => { b.hidden = true; b.classList.remove('gone'); }, 700); },
  hit() { const g = this.el('.clGo'); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on'); },
  nums() { const C = CLASH.c, a = Math.round(3200 * C.fm * (1 + 0.45 * C.tap) + C.n * 97 + 1500 * Math.max(0, C.x)), b = C.two ? Math.round(3200 * C.fo * (1 + 0.45 * C.tapO) + C.nO * 97 + 1500 * Math.max(0, -C.x)) : Math.round(4300 * C.fo * (C.surge > 0 ? 1.7 : 1) + 1500 * Math.max(0, -C.x) + C.t * 210), q = this.el('.clMe span b'), z = this.el('.clHe span b'); if (q) q.textContent = a; if (z) z.textContent = b; },
  ask() {
    const C = CLASH.c, J = G.dojo, e = this.el('.clEnd'); J[C.win ? 'w' : 'l']++; this.el('.clBig').hidden = true; e.innerHTML = `<p><b>${J.w}</b> 勝 <b>${J.l}</b> 敗</p><button class="slab red">${J.n % 2 ? '換進攻！' : '換守備！'}</button><button class="slab ink">回封面</button>`;
    const [a, b] = e.querySelectorAll('button'); a.onclick = () => { SFX.click(); CLASH.dojo.next(); }; b.onclick = () => { SFX.click(); MAIN.toTitle(); }; e.hidden = false;
  },
  close(all) { for (const q of ['.clPick', '.clGo', '.clSp', '.clHe', '.clMe', '.clEnd', '.clTk', '.clSay']) this.el(q).hidden = true; $('#clash').classList.remove('tk', 'tkp'); if (all) { $('#clash').hidden = true; $('#hud').classList.remove('clash'); } },
};
// ---------- the free gift inside the magazine: bout after bout on top of the wall, no innings, no score. By turns you are the one in the way and the one with the bat ----------
CLASH.dojo = {
  go() { if (!PROG.clash) return; const o = UI.opts; MAIN.startGame({ team: o.team, innings: 3, diff: o.diff, first: false }); G.dojo = { w: 0, l: 0, n: 0 }; $('#hud').classList.add('dojo'); this.next(); },
  next() {
    const g = G, J = g.dojo, D = J.n++ % 2 === 0, side = D ? 1 - g.user : g.user, bag = J.bag || (J.bag = {}), one = T => { let l = bag[T.meta.id]; if (!l || !l.length) { l = bag[T.meta.id] = Object.values(T.players); for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(rand() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } } return l.pop(); }; /* everybody gets a turn before anybody comes back */
    CLASH.drop(); if (g.scene) { g.scene = null; UI.sceneEnd(); } FX.reset && FX.texts.length && FX.texts.forEach(t => { t.t = 99; }); g.half = side; const B = one(g.teams[side]), f = one(g.teams[1 - side]);
    for (const T of g.teams) for (const id in T.players) T.players[id].sprite.visible = false;
    const a = rrange(-0.55, 0.55), n = [Math.sin(a), 0, -Math.cos(a)], r = fenceR(a), b = FLD.ball; b.reset(); b.pos = [n[0] * r, FIELD.fenceH + rrange(0.5, 1.6), n[2] * r]; b.vel = [n[0] * 13, -3, n[2] * 13]; b.state = 'fly';
    f.koFly = null; f.hasBall = false; f.pos = [n[0] * (r - 1), 0, n[2] * (r - 1)]; g.batter = B; g.contact = { ev: rrange(36, 43), q: rrange(0.6, 1), hrBound: true, tier: 3 };
    g.teams[g.user].gauge = J.n % 3 === 0 ? 100 : 0; g.teams[1 - g.user].gauge = J.n % 4 === 0 ? 100 : 0; FLD.rob = { k: 'rob', f, got: 1 }; g.phase = 'play'; CLASH.start(b);
  },
};
