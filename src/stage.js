// ===== stage.js : theatre machinery: painted backdrops behind a hero, marks on the ground, live close-up panels, a picture cut in two =====
const BACKK = ['rays', 'ink', 'hearts', 'spiral', 'lines', 'storm', 'waves', 'flames', 'space', 'clock', 'roses', 'scales', 'plan', 'stripes', 'smoke', 'dunes', 'sumo', 'burst'];
const MARKK = { soft: 0, ring: 1, glow: 2, burn: 3, crack: 4, arrows: 5, rune: 6, dial: 7, sand: 8, heart: 9, portal: 10, wave: 11 };
function stagePrograms() {
  const QUAD = `layout(location=0) in vec2 aCorner; out vec2 vUV; void main(){ vUV = aCorner; gl_Position = vec4(aCorner*2.0-1.0, 0.0, 1.0); }`;
  const NOISE = `float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fb(vec2 p){ return vn(p)*.5 + vn(p*2.03+7.)*.3 + vn(p*4.1+3.)*.2; }
float heart(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0.,1.), b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
`;
  PROG.back = glProgram(QUAD, `in vec2 vUV; uniform int uK; uniform float uT, uA, uAsp, uW, uCt, uCs; uniform vec2 uO; uniform vec3 uC1, uC2, uC3; uniform vec4 uCut; out vec4 o; // uCut: only on one side of a ragged line
${NOISE}
vec2 rt(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(p.x*c-p.y*s, p.x*s+p.y*c); }
void main(){
  vec2 z = (vUV-0.5)*vec2(uAsp,1.0)/max(1.0, uAsp*.8), p = z - uO; float r = length(p), a = atan(p.y,p.x), T = uT; vec3 c = uC1;
  if(r > uW*1.6) discard;
  if(dot(uCut.zw, uCut.zw) > .1){ vec2 k = (vUV-.5)*vec2(uAsp,1.) - uCut.xy; float N = floor(uCt*13.), s = dot(k, uCut.zw), q = dot(k, vec2(-uCut.w, uCut.z)); if(s - .055*(abs(fract(q*4.3 + h1(N))*2.-1.) - .5) - .035*(abs(fract(q*11. + h1(N+3.))*2.-1.) - .5) - .012*(abs(fract(q*31. - h1(N+5.))*2.-1.) - .5) > uCs) discard; }
  if(uK==0){ c = mix(uC1,uC2,step(0.,sin((a+T*.35)*11.))); float R=.27+.012*sin(T*11.); c=mix(c,uC3,step(r,R)); c=mix(c,vec3(1.,.98,.9),step(abs(r-R-.022),.007)); }
  else if(uK==1){ vec2 q=rt(p,.42); float n=fb(vec2(q.x*1.3-T*.25,q.y*8.))+.24*smoothstep(.1,.75,abs(q.y)); c=mix(uC1,uC3,step(length(p-vec2(0.,.12)),.31)); c=mix(c,uC2,step(.6,n)); }
  else if(uK==2){ c=mix(uC1,mix(uC1,vec3(1.),.35),step(0.,sin((a+T*.2)*9.))); vec2 g=p*4.6+vec2(sin(T*.7)*.2,-T*.7); g.x+=mod(floor(g.y),2.)*.5; vec2 id=floor(g), f=(fract(g)-.5)*(2.0-.8*h2(id))+vec2(0.,.52); float h=heart(f); vec3 k=h2(id+3.)>.5?uC2:uC3; c=mix(c,vec3(1.),step(h,.07)); c=mix(c,k,step(h,0.)); }
  else if(uK==3){ float s=sin(a*3.+log(r+.02)*7.-T*6.); c=mix(uC1,uC2,step(0.,s)); c=mix(c,uC3,step(.86,s)); c=mix(c,uC3,step(r,.07)); }
  else if(uK==4){ float A=(a/6.2831853+.5)*96., n=floor(A), k=floor(T*14.), e=.2+.42*h1(n+k*13.); c=mix(uC3,uC1,smoothstep(.1,.42,r)); c=mix(c,uC2,step(e,r)*step(abs(fract(A)-.5),.46*smoothstep(e,1.0,r)+.03)); }
  else if(uK==5){ float n=fb(p*vec2(2.2,3.6)+vec2(T*.35,0.))+p.y*.42; c=n>.62?uC2:n>.46?mix(uC1,uC2,.5):uC1; float k=floor(T*3.6); for(int i=0;i<3;i++){ float fi=float(i), x=(h1(k+fi*7.3)-.5)*1.3+(vn(vec2(p.y*9.,k*5.+fi*9.+floor(T*16.)))-.5)*.26; c=mix(c,uC3,step(abs(p.x-x),.004+.016*(p.y+.55))*step(.35,h1(k*3.+fi))); } c+=step(.88,h1(floor(T*11.)))*.3; }
  else if(uK==6||uK==11){ vec2 q=p*(uK==6?4.6:6.5)+vec2(T*(uK==6?.6:.15),uK==6?T*.25:0.); float d=2., rw=0., r0=ceil((q.y-1.)/.5); for(int i=0;i<4;i++){ float w=r0+float(i), cy=w*.5, dx=mod(q.x-mod(w,2.)+1.,2.)-1., l=length(vec2(dx,(q.y-cy)*(uK==6?1.:.82))); if(l<1.){ d=l; rw=w; break; } }
    if(uK==6){ c=mix(uC1,uC2,step(.5,fract(d*3.5))); c=mix(c,uC3,step(.9,d)); } else { c=mix(uC1,uC2,step(.55,d)); c=mix(c,uC3,step(.83,sin(rw*.42-T*5.))*step(d,.86)); c=mix(c,uC1*.35,step(.88,d)); } }
  else if(uK==7){ float y=p.y+.5, f=fb(vec2(p.x*4.2,y*2.2-T*2.1))*1.35-y*.72+.06+.1*abs(p.x); c=mix(uC1,uC2,step(.36,f)); c=mix(c,uC3,step(.55,f)); c=mix(c,vec3(1.,.97,.72),step(.74,f)); }
  else if(uK==8){ float n=fb(p*2.2+T*.06); c=mix(uC1,uC2,step(.55,n)*.7+step(.66,n)*.3); for(int i=0;i<3;i++){ float fi=float(i); vec2 g=p*(6.+6.*fi)+vec2(-.25,-1.1)*T*(1.+fi*.6), id=floor(g), f=fract(g)-.5; float k=h2(id+fi*31.); if(k>.7) c=mix(c,k>.9?vec3(1.):uC3,step(abs(f.x)*abs(f.y)*40.+length(f),.1+.3*fract(k*37.))); } }
  else if(uK==9){ c=mix(uC1,mix(uC1,uC2,.35),step(0.,sin((a-T*.15)*12.))); for(int i=0;i<3;i++){ float fi=float(i); vec2 q=p-(i==0?vec2(0.):i==1?vec2(.52,.42):vec2(-.5,-.4)); float R=i==0?.42:.24, b=atan(q.y,q.x)+T*(i==0?.5:-.9), l=length(q), n=i==0?16.:10.; float g=step(l,R+.032*step(0.,sin(b*n))); c=mix(c,i==0?uC2:mix(uC2,uC1,.45),g); c=mix(c,uC1,step(l,R*.8)*step(R*.72,l)); if(i==0){ c=mix(c,uC3,step(l,R*.7)*step(R*.6,l)*step(.93,cos((b-T*.5)*12.))); } }
    for(int i=0;i<2;i++){ float an=i==0?T*5.:T*.6; vec2 d=vec2(sin(an),cos(an)), q=p; float L=i==0?.3:.2, k=clamp(dot(q,d),-.03,L); c=mix(c,uC3,step(length(q-d*k),i==0?.011:.018)); } }
  else if(uK==10){ c=mix(uC1,uC2,step(0.,sin((p.x+p.y)*15.-T*1.6))); for(int i=0;i<3;i++){ float fi=float(i); vec2 g=p*(2.6+fi*1.7)+vec2(T*.12*(fi-1.),-T*(.16+.1*fi)), id=floor(g), f=fract(g)-.5; float k=h2(id+fi*17.); if(i<2){ if(k>.42) c=mix(c,uC3,.42*step(length(f),.12+.3*fract(k*31.))); } else if(k>.45){ float w=.5+.5*sin(T*6.+k*40.); c=mix(c,vec3(1.),step(abs(f.x*f.y),.0035*w)*step(length(f),.46*w)); } } }
  else if(uK==12){ vec2 g=p*10.+vec2(T*.7,T*.35), f=abs(fract(g)-.5); c=mix(uC1,uC2,.3*step(.47,max(f.x,f.y))); g=g/4.; f=abs(fract(g)-.5); c=mix(c,uC2,.7*step(.485,max(f.x,f.y))); float ring=step(abs(r-.34),.005)*step(0.,sin((a+T)*18.))+step(abs(r-.4),.003); c=mix(c,uC3,min(1.,ring)); c=mix(c,uC3,step(abs(p.x),.0025)*step(.25,abs(p.y))+step(abs(p.y),.0025)*step(.25,abs(p.x))); }
  else if(uK==13){ c=mix(uC1,uC2,step(0.,sin((p.x*.8+p.y)*22.-T*7.))); vec2 g=rt(p,.785)*26., f=fract(g)-.5; c=mix(c,uC3,step(length(f),.52*smoothstep(.12,.72,r))); }
  else if(uK==14){ float n=fb(p*2.7+vec2(1.6*fb(p*1.7+T*.22),-T*.5)); c=n>.6?uC3:n>.47?uC2:uC1; }
  else if(uK==15){ c=uC1; for(int i=0;i<6;i++){ float fi=float(i), y=.34-fi*.16+.045*sin(p.x*(4.+fi)+T*(1.6+fi*.5)+fi*2.1); if(p.y<y) c=mix(uC1,uC2,(fi+1.)/6.); c=mix(c,uC3,step(abs(p.y-y),.006)); } }
  else if(uK==16){ c=mix(uC1,uC2,step(0.,sin((a+T*.12)*8.))); float m=.2-abs(p.x+.03)*.78+.03*vn(vec2(p.x*20.,1.)); c=mix(c,uC3,step(p.y,m)); c=mix(c,vec3(1.),step(p.y,m)*step(.06+.035*sin(p.x*55.),p.y)); float m2=.02-abs(p.x-.36)*.6; c=mix(c,uC3*.72,step(p.y,m2)); }
  else { float s=r*(1.+.22*abs(fract(a/6.2831853*14.)-.5)); c=mix(uC1,uC2,step(0.,sin(s*26.-T*11.))); c=mix(c,uC3,step(s,.13)); }
  vec2 g=rt(z,.785)*46., f=fract(g)-.5; c*=1.-.16*step(length(f),.62*smoothstep(.34,.95,length(z))); // printed dots toward the corners
  o = vec4(c, uA);
}`, ['aCorner']);
  PROG.decal = glProgram(`
layout(location=0) in vec2 aCorner; uniform vec3 uPos; uniform vec2 uSize; uniform float uRot; uniform mat4 uVP; out vec2 vQ;
void main(){ vec2 c = (aCorner-0.5)*uSize; float cs=cos(uRot), sn=sin(uRot); vec2 r = vec2(c.x*cs - c.y*sn, c.x*sn + c.y*cs); vQ = aCorner-0.5; gl_Position = uVP*vec4(uPos + vec3(r.x, 0.0, r.y), 1.0); }`,
  `in vec2 vQ; uniform vec4 uCol; uniform float uShape, uT, uN; out vec4 o;
${NOISE}
void main(){
  float a, d = length(vQ)*2.0, A = atan(vQ.y,vQ.x); vec3 c = uCol.rgb;
  if(uShape < 0.5) a = 1.0 - smoothstep(0.55, 1.0, d);
  else if(uShape < 1.5) a = smoothstep(0.7,0.85,d)*(1.0-smoothstep(0.9,1.0,d));
  else if(uShape < 2.5) { a = 1.0-smoothstep(0.0,1.0,d); a*=a; }
  else if(uShape < 3.5) { float e = .62+.36*vn(vec2(cos(A)*2.4+uN,sin(A)*2.4+uN*1.7)); a = 1.0-smoothstep(e-.06,e,d); }
  else if(uShape < 4.5) { float s=A/6.2831853*9.+uN, i=floor(s), f=abs(fract(s)-.5+(vn(vec2(d*7.,i*3.+uN))-.5)*.7), L=.5+.5*h1(i+uN); a = step(f,.13*(1.-d/L))*step(d,L); a = max(a, 1.0-smoothstep(.16,.2,d+.05*vn(vec2(A*4.,uN)))); }
  else if(uShape < 5.5) { float x=fract((vQ.x+.5)*uN-uT*1.7), y=abs(vQ.y)*2., v=x-(1.-y)*.42; a = step(.08,v)*step(v,.42)*step(y,.92)*smoothstep(.5,.42,abs(vQ.x)); }
  else if(uShape < 6.5) { float s=A+uT*.9, tr=step(abs(d-.95),.03)+step(abs(d-.74),.016)+step(abs(d-.32),.02); float q=floor(s/6.2831853*16.), k=fract(s/6.2831853*16.)-.5; tr+=step(.77,d)*step(d,.91)*(h1(q+2.)>.5?step(abs(k),.1):step(abs(k-(d-.84)*2.2),.1)); for(int i=0;i<2;i++){ float b=mod(-uT*.5+A+float(i)*1.0471975,2.0943951)-1.0471975; tr+=step(abs(d*cos(b)-.36),.018)*step(d,.74); } a=min(1.,tr); }
  else if(uShape < 7.5) { float tr=step(abs(d-.95),.035); float k=cos(A*12.); tr+=step(.74,d)*step(d,.88)*step(.9,k); vec2 q=vQ*2.; for(int i=0;i<2;i++){ float an=i==0?uT*4.:uT*.4; vec2 e=vec2(sin(an),-cos(an)); float L=i==0?.68:.42; tr+=step(length(q-e*clamp(dot(q,e),0.,L)),i==0?.03:.045); } a=min(1.,tr); }
  else if(uShape < 8.5) { vec2 q=vQ*60.; float n=vn(q*.35), w=sin(d*34.-uT*3.+n*5.); a=(1.0-smoothstep(.8,1.,d+.12*(vn(q*.22)-.5)))*(.82+.18*step(.3,w)); c=mix(c,c*1.22,step(.55,w)); c=mix(c,c*.74,step(w,-.8)); }
  else if(uShape < 9.5) { a = step(heart(vec2(vQ.x,-vQ.y)*2.4+vec2(0.,.55)),0.); }
  else if(uShape < 10.5) { float s=sin(A*3.+log(d+.05)*6.+uT*6.); a=1.0-smoothstep(.86,.95,d+.05*sin(A*7.+uT*4.)); c=mix(c*.35,c,step(0.,s)); c=mix(c,vec3(1.),step(.93,s)*.6); }
  else { float w=.5+.5*sin(d*30.-uT*14.); a=(1.0-smoothstep(.9,1.,d))*step(.62,w)*smoothstep(.0,.35,d); }
  o = vec4(c, uCol.a*a);
}`, ['aCorner']);
  PROG.panel = glProgram(`layout(location=0) in vec2 aCorner; uniform vec2 uP[4]; out vec2 vUV; void main(){ vUV = aCorner; vec2 q = mix(mix(uP[0],uP[1],aCorner.x), mix(uP[2],uP[3],aCorner.x), aCorner.y); gl_Position = vec4(q, 0.0, 1.0); }`,
    `in vec2 vUV; uniform sampler2D uTex; uniform vec2 uPx; uniform float uFl; out vec4 o; void main(){ vec2 e = min(vUV, 1.0-vUV)*uPx; float m = min(e.x, e.y); vec3 c = texture(uTex, vUV).rgb; c = mix(c, vec3(1.0), uFl); c = mix(vec3(1.0,.98,.93), c, step(6.5, m)); c = mix(vec3(.11,.06,.13), c, step(4.0, m)); o = vec4(c, 1.0); }`, ['aCorner']);
}
const RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// how somebody holds himself in a close-up panel
const PPOSE = {
  shock: t => ({ root: [0, 0.43, 0], hPitch: -0.12 + Math.sin(t * 40) * 0.02, hR: [0.24, 0.92, 0.2], hL: [-0.24, 0.92, 0.2], eR: [0.55, 0.6, 0.1], eL: [-0.55, 0.6, 0.1] }),
  scared: t => ({ root: [Math.sin(t * 60) * 0.008, 0.42, 0], hPitch: 0.06, hR: [0.08, 0.78, 0.32], hL: [-0.08, 0.78, 0.32], eR: [0.5, 0.45, 0.1], eL: [-0.5, 0.45, 0.1], fist: 'both' }),
  cry: t => ({ root: [0, 0.42, 0], hPitch: 0.1 + Math.sin(t * 18) * 0.05, hR: [0.2, 0.88, 0.28], hL: [-0.2, 0.88, 0.28], eR: [0.55, 0.5, 0.1], eL: [-0.55, 0.5, 0.1], fist: 'both' }),
  angry: t => ({ root: [Math.sin(t * 50) * 0.01, 0.43, 0.04], pitch: 0.12, hPitch: 0.04, hR: [0.24, 0.76, 0.3], hL: [-0.24, 0.76, 0.3], eR: [0.6, 0.5, 0], eL: [-0.6, 0.5, 0], fist: 'both' }),
  dizzy: t => ({ root: [Math.sin(t * 7) * 0.05, 0.42, 0], roll: Math.sin(t * 7) * 0.14, hRoll: Math.cos(t * 7) * 0.32, hPitch: Math.sin(t * 7) * 0.2, hR: [0.24, 0.3, 0.05], hL: [-0.24, 0.3, 0.05] }),
  laugh: t => ({ root: [0, 0.43 + Math.abs(Math.sin(t * 15)) * 0.02, 0], pitch: -0.1, hPitch: -0.24 - Math.abs(Math.sin(t * 15)) * 0.06, hR: [0.2, 0.4, 0.16], hL: [-0.2, 0.4, 0.16], eR: [0.6, 0.5, 0], eL: [-0.6, 0.5, 0] }),
  smug: t => ({ root: [0, 0.43, 0], hPitch: -0.12, hRoll: 0.14 + Math.sin(t * 3) * 0.03, hYaw: 0.2, hR: [0.04, 0.72, 0.34], hL: [-0.02, 0.5, 0.24], eR: [0.55, 0.42, 0.1], eL: [-0.55, 0.42, 0.1] }),
  win: t => ({ root: [0, 0.43 + Math.abs(Math.sin(t * 9)) * 0.03, 0], hPitch: -0.12, hR: [0.3, 1.04 + Math.sin(t * 9) * 0.03, 0.1], hL: [-0.22, 0.5, 0.12], eR: [0.7, 0.7, 0], fist: 'both' }),
  hurt: t => ({ root: [Math.sin(t * 46) * 0.02 * Math.max(0, 1 - t), 0.42, -0.03], pitch: -0.12, hRoll: 0.28 * Math.max(0.35, 1 - t * 1.5), hPitch: -0.14, hYaw: 0.24, hR: [0.26, 0.86, 0.1], hL: [-0.26, 0.4, 0.1], eR: [0.6, 0.6, 0] }),
  love: t => ({ root: [Math.sin(t * 4) * 0.03, 0.43, 0], roll: Math.sin(t * 4) * 0.12, hRoll: Math.sin(t * 4 + 0.6) * 0.2, hR: [0.13, 0.76, 0.28], hL: [0.05, 0.75, 0.29], eR: [0.5, 0.45, 0.1], eL: [-0.5, 0.45, 0.1] }),
  still: t => ({ root: [0, 0.43, 0], hR: [0.21, 0.24, 0.03], hL: [-0.21, 0.24, 0.03] }),
  focus: t => ({ root: [0, 0.42, 0.02 + Math.min(0.06, t * 0.05)], pitch: 0.16, hPitch: -0.02, hR: [0.21, 0.3, 0.06], hL: [-0.21, 0.3, 0.06] }),
};
const STAGE = {
  back: null, marks: [], panels: [], slash: null, sprites: {}, T: 0, wash: null,
  // ---- painted backdrop: { k, c: [3 colours], o: [x, y] middle, in: seconds to open }
  setBack(k, c, o = {}) { this.back = { k: BACKK.indexOf(k), c: c.map(q => typeof q === 'string' ? RGB(q) : q), o: o.o || [0, 0.04], t: 0, inn: o.in === undefined ? 0.16 : o.in, spd: o.spd || 1, out: 0 }; return this.back; },
  clearBack(sec = 0.14) { if (this.back && !this.back.out) { this.back.out = sec; this.back.ot = 0; } },
  // ---- marks on the grass: { k, x, z, w, h, rot, c: [r,g,b,a], life, grow, spin, n, fade }
  mark(o) { const m = Object.assign({ x: 0, z: 0, w: 1, rot: 0, c: [0, 0, 0, 0.5], life: 3, t: 0, grow: 0, spin: 0, n: rand() * 40, fade: 0.5, y: 0.045 }, o); m.s = MARKK[o.k]; if (m.h === undefined) m.h = m.w; this.marks.push(m); if (this.marks.length > 70) this.marks.shift(); return m; },
  clear() { this.back = null; this.marks = []; for (const p of this.panels) p.el.remove(); this.panels = []; this.slash = null; this.wash = null; },
  // ---- the whole picture sliced along a line: a = angle, off = how far the halves slide
  cutPicture(a = 0.5, sec = 0.9, off = 0.035) { this.slash = { a, t: 0, sec, off }; },
  update(dt) {
    this.T += dt; const b = this.back; if (b) { b.t += dt; if (b.out) { b.ot += dt; if (b.ot >= b.out) this.back = null; } }
    for (const m of this.marks) { m.t += dt; if (m.grow) { m.w += m.grow * dt; m.h += m.grow * dt; } m.rot += m.spin * dt; if (m.upd) guard(() => m.upd(m, dt), () => { m.dead = true; }); } this.marks = this.marks.filter(m => m.t < m.life && !m.dead);
    for (const p of this.panels) p.t += dt; for (let i = this.panels.length - 1; i >= 0; i--) if (this.panels[i].t > this.panels[i].sec || !G) { this.panels[i].el.remove(); this.panels.splice(i, 1); }
    if (this.slash && (this.slash.t += dt) > this.slash.sec) this.slash = null;
    if (this.wash && (this.wash.t += dt) > this.wash.sec) this.wash = null;
  },
  paint(b, asp, alpha = 1) {
    const gl = R.gl, pr = PROG.back, u = pr.u; gl.useProgram(pr.p); gl.uniform1i(u.uK, b.k); gl.uniform1f(u.uT, b.t * (b.spd || 1)); gl.uniform1f(u.uAsp, asp); gl.uniform2fv(u.uO, b.o || [0, 0]); gl.uniform4fv(u.uCut, b.cut || [0, 0, 0, 0]); gl.uniform1f(u.uCt, b.ct || 0); gl.uniform1f(u.uCs, b.cs || 0);
    gl.uniform1f(u.uW, b.inn ? smooth(clamp(b.t / b.inn, 0, 1)) + 0.02 : 9); gl.uniform1f(u.uA, alpha); gl.uniform3fv(u.uC1, b.c[0]); gl.uniform3fv(u.uC2, b.c[1]); gl.uniform3fv(u.uC3, b.c[2]);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(R.quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  },
  drawBack() { const b = this.back; if (!b) return; this.paint(b, R.cssW / R.cssH, b.out ? 1 - clamp(b.ot / b.out, 0, 1) : 1); if (!b.out) { const gl = R.gl; gl.clear(gl.DEPTH_BUFFER_BIT); } }, // whatever stood behind it cannot poke through
  drawMarks(pr) { // inside the ground-shadow pass
    const gl = R.gl; if (!this.marks.length) return; for (const m of this.marks) {
      const k = Math.min(1, m.t / 0.12) * (m.fade ? clamp((m.life - m.t) / m.fade, 0, 1) : 1); gl.uniform3f(pr.u.uPos, m.x, groundY(m.x, m.z) + m.y, m.z); gl.uniform2f(pr.u.uSize, m.w, m.h); gl.uniform1f(pr.u.uRot, m.rot); gl.uniform1f(pr.u.uShape, m.s); gl.uniform1f(pr.u.uT, m.t); gl.uniform1f(pr.u.uN, m.n); gl.uniform4f(pr.u.uCol, m.c[0], m.c[1], m.c[2], m.c[3] * k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } gl.uniform1f(pr.u.uRot, 0);
  },
  // ---- a live close-up of somebody's face, slid in from the side like a panel of a comic
  // o: { face, pose, back: [kind, colours], text, side: -1 | 1, sec }
  panel(pl, o = {}) {
    if (!FX.layer || !pl || !pl.hero || !MESH_DATA[pl.hero.id] || (G && G.autoAll && !MAIN.auto)) return; const side = o.side || (this.panels.some(p => p.side < 0) ? 1 : -1);
    for (let i = this.panels.length - 1; i >= 0; i--) if (this.panels[i].side === side || this.panels[i].pl === pl) { this.panels[i].el.remove(); this.panels.splice(i, 1); }
    const M = MOOD[pl.hero.id] || {}, ex = M[o.face] || FACES[o.face] || o.face || M.out, bk = o.back || ['lines', ['#ffd21c', '#ffffff', '#ff7b17']], el = document.createElement('div'); el.className = 'pnl ' + (side < 0 ? 'l' : 'r'); el.innerHTML = '<b></b>'; el.firstChild.textContent = o.text || ''; if (!o.text) el.firstChild.hidden = true; else if ([...o.text].length > 9) el.firstChild.style.fontSize = Math.max(11, Math.floor(150 / ([...o.text].length + 0.6))) + 'px'; FX.layer.appendChild(el);
    this.panels.push({ pl, side, ex, pose: PPOSE[o.pose || (PPOSE[o.face] ? o.face : 'hurt')] || PPOSE.still, back: { k: BACKK.indexOf(bk[0]), c: bk[1].map(RGB), t: 0, o: [0, 0], spd: 1 }, t: 0, sec: o.sec || 1.5, el, wear: o.wear, xray: o.xray, top: o.top, k: o.k });
  },
  // the same frame with a little scene in it: { draw(t, H), text, side, sec, back, at, go }
  scene(o) {
    if (!FX.layer || (G && G.autoAll && !MAIN.auto)) return; const side = o.side || 1; for (let i = this.panels.length - 1; i >= 0; i--) if (this.panels[i].side === side) { this.panels[i].el.remove(); this.panels.splice(i, 1); }
    const el = document.createElement('div'); el.className = 'pnl ' + (side < 0 ? 'l' : 'r'); el.innerHTML = '<b></b>'; el.firstChild.textContent = o.text || ''; el.firstChild.hidden = true; FX.layer.appendChild(el); this.panels.push({ side, back: { k: BACKK.indexOf(o.back[0]), c: o.back[1].map(RGB), t: 0, o: [0, 0], spd: 1 }, t: 0, sec: o.sec || 2, el, scn: o, top: o.top });
  },
  drawPanels() {
    if (!this.panels.length) return; const gl = R.gl, W = R.cssW, H = R.cssH, tall = H > W; if (!this.pt) this.pt = glTarget(420, 320, true); const T = this.pt;
    for (const p of this.panels) {
      const id = p.pl && p.pl.hero.id, sp = p.pl && (this.sprites[id] || (this.sprites[id] = makeHeroSprite(p.pl.hero))), t = p.t, w = (tall ? Math.min(210, W * 0.46) : Math.min(230, H * 0.52)) * (p.k || 1), h = w * 0.74, e = 1 - Math.pow(1 - clamp(t / 0.16, 0, 1), 3), x = clamp((p.sec - t) / 0.13, 0, 1), k = e * x, sk = 13;
      p.back.t = t + 2; if (p.scn && p.scn.at !== undefined && t >= p.scn.at && !p.gone) { p.gone = 1; p.el.firstChild.hidden = !p.scn.text; if (p.scn.go) p.scn.go(); }
      if (sp) { sp.look._t = t; sp.scale = 1; sp.lift = 0; sp.pos = [0, 0, 0]; sp.yaw = 0; sp.pose = p.pose(t); sp.face = bruised(p.pl, p.ex); sp.gray = p.pl.petrify > 0 ? 1 : 0; sp.tint = p.pl.sprite.tint.map(v => Math.max(v, 0.62)); sp.xray = p.xray && (t * 14 | 0) % 2 && t < 1; }
      const keep = [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd, R.vp.slice(), R.view.slice(), R.proj.slice()], fog = R.env.fog; R.env.fog = [900, 999];
      const c = sp ? FACE_D[id].c : 0, fov = 20 * DEG, hh = lerp(0.8, 0.66, smooth(clamp(t / 0.5, 0, 1))), D = hh / 2 / Math.tan(fov / 2), sh = Math.max(0, 0.25 - t) * 0.12; if (sp) glSetCamera([0.55 * p.side * -1 + gauss() * sh, c + 0.12 + gauss() * sh, D], [0.02 * p.side, c - 0.015, 0], fov, T.w / T.h); else glSetCamera([0, 0.1, 5.4], [0, 0, 0], 22 * DEG, T.w / T.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.paint(p.back, T.w / T.h);
      toonBegin(T.w, T.h); if (p.scn) p.scn.draw(t, T.h); else { toonDraw(sp, [1.04, 1.04, 1.04], T.h); drawWear({ sprite: sp, wear: Object.assign({}, p.pl.wear, p.wear), hero: p.pl.hero }, T.h); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.W, R.H); R.env.fog = fog; [R.camPos, R.fovy, R.camRight, R.camUp, R.camFwd] = keep; R.vp.set(keep[5]); R.view.set(keep[6]); R.proj.set(keep[7]);
      const map = p.side > 0 && UI.mapOn, y0 = Math.min(H - h - (tall ? 86 : 46), Math.max(map && tall ? 262 : 0, p.top ? H * p.top : (tall ? H * 0.25 : H * 0.2) + (p.side > 0 ? (tall ? 54 : 0) : 0))), x0 = p.side < 0 ? lerp(-w - 40, 8, k) : lerp(W + 40, W - w - (map && !tall ? 176 : 8), k), // clear of the live map
         cx = v => v / W * 2 - 1, cy = v => 1 - v / H * 2, pr = PROG.panel;
      gl.useProgram(pr.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.uniform1i(pr.u.uTex, 0); gl.uniform2f(pr.u.uPx, w, h); gl.uniform1f(pr.u.uFl, clamp(0.5 - t * 4, 0, 1)); const q = p.side; gl.uniform2fv(pr.u.uP, [cx(x0 - (q < 0 ? 0 : sk)), cy(y0 + h + 7), cx(x0 + w - (q < 0 ? sk : 0)), cy(y0 + h - 7), cx(x0 + (q < 0 ? 0 : sk)), cy(y0), cx(x0 + w + (q < 0 ? sk : 0)), cy(y0)]);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(R.quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
      p.el.style.transform = `translate(${x0.toFixed(1)}px, ${(y0 + h).toFixed(1)}px)`; p.el.style.width = w.toFixed(0) + 'px';
    }
  },
};
