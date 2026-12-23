// ===== show.js : staged scenes (home-run lap, brawls, protests) and the silly things that happen during a game =====
// a joke that trips over itself must not take the game down with it
const guard = (fn, fail) => { try { return fn(); } catch (e) { console.error('show: ' + (e && e.stack || e)); if (fail) fail(); } };
const SHOW = {
  actors: [], bubbles: [], timers: [], confetti: 0, _acc: 0,
  after(sec, fn) { this.timers.push({ t: sec, fn, g: G }); }, // on the clock of the game: waits in slow motion and while paused
  // actor: { m: prop name | fn(a), pos, yaw, scale, rot, sq, life, upd(a, dt), shadow, small: no enlarging in wide shots }
  add(a) { a = Object.assign({ pos: [0, 0, 0], yaw: 0, scale: 1, t: 0, life: 3, tag: this.tag }, a); this.actors.push(a); return a; },
  clear() { this.actors = []; this.timers = []; ST.awol = 0; for (const b of this.bubbles) b.el.remove(); this.bubbles = []; this.confetti = 0; EMO.clear(); },
  update(dt) {
    EMO.update(dt); if (this.timers.length) { const due = []; this.timers = this.timers.filter(q => (q.t -= dt) > 0 || !due.push(q)); for (const q of due) if (q.g === G) guard(q.fn); }
    for (let i = this.actors.length - 1; i >= 0; i--) { const a = this.actors[i]; a.t += dt; if (a.upd) guard(() => a.upd(a, dt), () => { a.dead = true; a.end = null; }); if (a.t >= a.life || a.dead) { if (a.end) guard(() => a.end(a)); const k = this.actors.indexOf(a); if (k >= 0) this.actors.splice(k, 1); } }
    if (this.confetti > 0 && R.camPos) { // paper streamers drifting down in front of the lens
      this.confetti -= dt; this._acc += dt * 46; const C = [[1, 0.24, 0.2], [1, 0.84, 0.2], [0.2, 0.55, 1], [0.3, 0.85, 0.45], [1, 0.5, 0.75], [1, 1, 1]];
      while (this._acc >= 1) { this._acc -= 1; const d = rrange(3.5, 13), p = vadd(vmad(vmad(R.camPos, R.camFwd, d), R.camRight, gauss() * d * 0.34), [0, d * rrange(0.25, 0.62), 0]), c = C[Math.floor(rand() * 6)]; FX.emit({ x: p[0], y: p[1], z: p[2], vx: gauss() * 0.7, vy: -rrange(0.5, 1.6), vz: gauss() * 0.7, life: rrange(1.6, 2.8), size: rrange(0.05, 0.1) * (0.7 + d * 0.05), r: c[0], g: c[1], b: c[2], grav: 0.5, drag: 0.4 }); }
    }
    if (G) for (const T of G.teams) for (const id in T.players) { // knocked clean out of the park: off he goes, a twinkle in the sky
      const p = T.players[id], k = p.koFly; if (!k) continue; k.t += dt; p.lift += k.v[1] * dt; k.v[1] -= 7 * dt; p.pos = [p.pos[0] + k.v[0] * dt, 0, p.pos[2] + k.v[2] * dt]; p.yaw += dt * 14;
      if (rand() < 0.7) FX.emit({ x: p.pos[0], y: p.lift + 0.6, z: p.pos[2], life: 0.7, size: 0.7, grow: 0.8, r: 1, g: 0.97, b: 0.9, a: 0.6, soft: true, dust: true, fa: true });
      if (k.t > 1.5) { const q = [p.pos[0], p.lift, p.pos[2]]; p.koFly = null; p.sprite.visible = false; p.lift = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = vadd(vscale(R.camRight, Math.cos(a)), vscale(R.camUp, Math.sin(a))), v = i % 2 ? 7 : 16; FX.emit({ x: q[0], y: q[1], z: q[2], vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, life: 0.55, size: 0.9, r: 1, g: 0.97, b: 0.6, drag: 3 }); } FX.emit({ x: q[0], y: q[1], z: q[2], life: 0.5, size: 7, r: 1, g: 0.95, b: 0.6, soft: true }); SFX.twinkle(); }
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]; b.t += dt; if (b.t > b.life || !G) { b.el.remove(); this.bubbles.splice(i, 1); }
    }
  },
  // a stand-in for a hero (shadow doubles, tiny monkeys ...): a: { hero, pose: t => ..., face, dis: see-through } and whatever an actor has
  double(a) { a = this.add(a); a.sp = makeHeroSprite(a.hero.hero || a.hero); a.k0 = a.sp.scale; return a; },
  // called after the camera has moved
  layout() {
    EMO.layout(); const ttl = document.getElementById('spT'), top = ttl && !ttl.hidden && ttl.className === 'w' ? Math.max(128, innerHeight * 0.285) : 128; // under the headline
    for (const b of this.bubbles) {
      const w = b.who, p = w.sprite ? [w.pos[0], w.pos[1] + w.lift + 1.42 * (w.sprite.scale || 1) * (w.sprite.vis || 1), w.pos[2]] : vadd(w.pos, [0, (w.h || 1.5) * wideScale(w.pos), 0]), s = worldToScreen(p);
      const off = s[2] <= 0 || (w.sprite && !w.sprite.visible); b.el.style.opacity = off ? 0 : 1; if (off) continue;
      const hw = b.el.offsetWidth / 2 + 8, x = clamp(s[0], hw, innerWidth - hw), y = clamp(s[1] - 14, top + b.el.offsetHeight, innerHeight - 90);
      b.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; b.el.style.setProperty('--tx', clamp(s[0] - x, -hw + 26, hw - 26).toFixed(0) + 'px');
    }
  },
  say(who, text, sec = 1.9, cls = '') { // speech bubble
    if (!FX.layer || !who || (G && G.autoAll && !MAIN.auto)) return;
    for (let i = this.bubbles.length - 1; i >= 0; i--) if (this.bubbles[i].who === who) { this.bubbles[i].el.remove(); this.bubbles.splice(i, 1); }
    const el = document.createElement('div'); el.className = 'bubble ' + cls; const t = document.createElement('span'); t.textContent = text; el.appendChild(t); FX.layer.appendChild(el);
    this.bubbles.push({ el, who, t: 0, life: sec });
  },
  draw(H) {
    for (const a of this.actors) {
      if (a.hide) continue; const k = a.small ? 1 : wideScale(a.pos, a.scale);
      if (a.sp) { const q = a.sp; q.pos = a.pos; q.lift = 0; q.yaw = a.yaw; q.vis = k; q.scale = a.k0 * a.scale; q.look._t = a.t; q.pose = a.pose(a.t, a); q.face = typeof a.face === 'function' ? a.face(a.t, a) : a.face; q.dis = a.dis || 0; q.sq = a.sq || [1, 1]; q.tint = a.tint || [1, 1, 1, 1]; q.flash = a.flash || 0; toonDraw(q, R.envTone || [1, 1, 1], H); if (a.wear) drawWear({ sprite: q, wear: a.wear, hero: a.hero }, H); continue; }
      const m = typeof a.m === 'function' ? a.m(a) : a.m; if (!m) continue;
      toonMesh(prop(m), { pos: a.pos, yaw: a.yaw, scale: a.scale * k, rot: a.rot, mat: a.mat, sq: a.sq, tint: a.tint, flash: a.flash, pivot: a.pivot, dis: a.dis, ink: a.ink }, H);
    }
    // stars going round the heads of anybody who has just been hit
    if (G && G.phase === 'flight' && G.pitch && G.pitch.junk) { const j = G.pitch.junk, k = G.pitch.t; toonMesh(prop(j === 'chicken' && (k * 14 | 0) % 2 ? 'chicken2' : j), { pos: vadd(FLD.ball.pos, [0, j === 'chicken' ? -0.35 : 0, 0]), scale: j === 'chicken' ? 0.8 : 1.15, rot: j === 'chicken' ? [0, 0, Math.sin(k * 20) * 0.3] : [k * 9, 0, k * 4], yaw: 0 }, H); }
    if (!G) return; const S = prop('star'); if (!S) return;
    const list = []; for (const T of G.teams) for (const id in T.players) { const p = T.players[id]; if (p.sprite.visible && !p.koFly && (p.stun > 0.25 || p.dizzy > 0) && !p.ko) list.push(p); } if (G.ump && G.ump.dizzy > 0) list.push(G.ump);
    for (const p of list) { const s = (p.sprite.scale || 1) * (p.sprite.vis || 1), low = p.anim.k === 'ko' ? 0.55 : 1.5; for (let i = 0; i < 3; i++) { const a = R.time * 5 + i * TAU / 3; toonMesh(S, { pos: [p.pos[0] + Math.cos(a) * 0.36 * s, p.pos[1] + p.lift + (low + 0.05 * Math.sin(a * 2)) * s, p.pos[2] + Math.sin(a) * 0.36 * s], yaw: a, scale: 0.85 * s }, H); } }
  },
};
// far things are drawn bigger than life in the wide shots, the same way the players are
function wideScale(pos, sc = 1) {
  const vm = MAIN.visMode; if (vm !== 'field' && vm !== 'overview') return 1;
  const D = Math.max(1, (pos[0] - R.camPos[0]) * R.camFwd[0] + (0.7 - R.camPos[1]) * R.camFwd[1] + (pos[2] - R.camPos[2]) * R.camFwd[2]), h = 1.4 * R.cssH / (2 * D * Math.tan(R.fovy / 2));
  return clamp(R.cssH * 0.068 / h, 1, 3.4);
}
const comic = (pos, txt, cls = 't2') => { if (!FX.layer || (G && G.autoAll && !MAIN.auto)) return; const s = worldToScreen(pos); if (s[2] > 0) FX.sfxWord(s[0], s[1], txt, cls); };

// ---------- staged scenes: marks run in order, [time, fn, essential]; a tap skips to the end (only essential marks still run) ----------
Object.assign(GAME_API, {
  startScene(S) { S.t = 0; S.i = 0; S.shot = 0; S.marks.sort((a, b) => a[0] - b[0]); this.scene = S; this.setPhase('scene'); UI.sceneStart(S); },
  uScene(dt) {
    const S = this.scene; if (!S) return; S.t += dt;
    while (S.i < S.marks.length && S.marks[S.i][0] <= S.t) { S.marks[S.i++][1](); if (this.scene !== S) return; }
    if (S.upd) S.upd(S.t, dt);
    if (S.t >= S.dur) this.endScene();
  },
  skipScene() { const S = this.scene; if (!S || S.t < 0.4) return; while (S.i < S.marks.length) { const m = S.marks[S.i++]; if (m[2]) m[1](); } this.endScene(); },
  endScene() { const S = this.scene; this.scene = null; UI.sceneEnd(); for (const b of SHOW.bubbles) b.t = 99; S.end(); },
  mates(T, not, n) { // who can come running out: runners first, then the order, then the bench
    const l = [], add = p => { if (p && !p.ko && p !== not && !l.includes(p)) l.push(p); };
    for (const r of FLD.runners) add(r.pl && r.pl.side === T.side ? r.pl : null); T.order.forEach(add); T.bench.forEach(add); return l.slice(0, n);
  },

  // ---------- the lap of honour ----------
  scoreHR() {
    const b = FLD.ball; if (b.hrScored) return; b.hrScored = true;
    for (const r of FLD.runners) if (r.state !== 'out' && r.state !== 'scored') { r.state = 'scored'; this.addRun(r); }
  },
  startTrot() {
    const B = this.batter, T = this.bat, D = this.fld, b = FLD.ball, tid = T.meta.id, n = FLD.runners.filter(r => r.state !== 'out' && r.state !== 'scored').length, W = TROT[B.id] || ['fist', '看到沒！'], style = W[0];
    b.visible = false; b.pos = [0, -9, 0]; FX.trail = []; this.slowmo = 1; this.slowT = 0; this.launchCam = 0; this.camHold = 0;
    const party = this.mates(T, B, 6), spots = [[-1.95, 0.75], [-1.2, 1.75], [-0.1, 2.15], [1.0, 1.85], [1.85, 0.95], [2.1, -0.25]], coach = this.mates(T, B, 9).find(p => !party.includes(p)) || party.pop();
    for (const r of FLD.runners) if (r.pl !== B) { r.pl.sprite.visible = false; r.dir = 0; }
    const put = (p, pos, yaw, k, x) => { p.pos = pos; p.yaw = yaw; p.lift = 0; p.liftV = 0; p.stun = 0; p.dizzy = 0; p.flyVel = null; p.sprite.visible = true; p.setAnim(k, Object.assign({}, x)); };
    const P = D.pos.P, alive = fielderList();
    for (const f of alive) { f.task = null; f.hasBall = false; f.dive = null; f.stun = 0; f.lift = 0; f.liftV = 0; f.setAnim(rand() < 0.5 ? 'sad' : 'kneel'); }
    if (P && !P.ko) put(P, [0, 0.25, -18.25], PI * 0.06, 'kneel');
    if (coach) put(coach, [-20.6, 0, -15.0], Math.atan2(20.6 - 21.5, -4), 'fist');
    const at = u => { const i = Math.min(3, Math.floor(u)), f = u - i, a = basePos(i), c = basePos(i + 1), out = vnorm(vsub(vlerp(a, c, 0.5), [0, 0, -19.4])), k = Math.sin(PI * f) * 0.9; return vadd(vlerp(a, c, f), vscale(out, k)); };
    const legs = [[1.35, 3.5, 0.6, 1.3], [3.5, 4.6, 1.38, 1.72], [4.6, 6.8, 1.74, 2.46], [6.8, 8.6, 2.74, 3.34], [8.6, 9.6, 3.72, 4]];
    B.sprite.visible = true; B.lift = 0; B.liftV = 0;
    const cr = tid === 'E' ? -1 : 1, seat = (t, o, y) => [cr * (t + 14.4 + o) * S45, y, (-t + 14.4 + o) * S45], HOME = 9.6, self = this;
    const S = {
      name: 'trot', dur: 14.2, hint: '點一下跳過', marks: [
        [0, () => { crowdReact(tid, 1.55, 15); ledTexture('hr'); SHOW.confetti = 15; MUSIC.play('hr'); SFX.crowdRoar(2.4); const kind = n >= 4 ? '滿貫全壘打' : ['', '陽春全壘打', '兩分全壘打', '三分全壘打'][n]; UI.trotBar(B, kind, b.hrDist || Math.round(hrDistance(b, FLD.envMul)), T); }],
        [1.35, () => { S.shot = 1; B.setAnim('trot', { style }); }],
        [1.9, () => { SHOW.say(B, W[2] || '這就是實力！', 1.5); }],
        [3.5, () => { S.shot = 2; if (P && !P.ko) SHOW.say(P, ['我想回家……', '那球明明很好……', '手滑、是手滑……', '媽媽……', '今天風太大了啦'][Math.floor(rand() * 5)], 1.05, 'low'); }],
        [4.6, () => { S.shot = 3; crowdWave(); this.fireworksRow(); }],
        [6.8, () => { S.shot = 4; }],
        [7.75, () => { const q = vadd(at(3.12), [0, 1.2, 0]); comic(q, '啪！', 't1'); FX.burst(q, [1, 0.9, 0.4], 14, 3.5, 0.06); SFX.slap(); }],
        [8.6, () => { S.shot = 5; party.forEach((p, i) => { const [x, z] = spots[i]; put(p, [x, 0, z], Math.atan2(-3 - x, -4 - z), 'cheer'); p.anim.t = i * 0.13; }); const C = D.pos.C; if (C && !C.ko) put(C, [3.6, 0, 1.7], -0.4, 'sad'); if (this.ump) { this.ump.pos = [-3.5, 0, 1.6]; this.ump.yaw = PI * 0.9; this.ump.setAnim('umpHR'); } }],
        [HOME - 0.28, () => { B.lift = 0.02; B.liftV = 5; B.setAnim('cheer'); }],
        [HOME, () => { this.scoreHR(); B.pos = [0, 0, 0]; B.lift = 0; B.liftV = 0; B.yaw = PI; SFX.stomp(); FX.shake = Math.max(FX.shake, 0.55); FX.kick(0, 0, 22, { ring: 3.4 }); comic([0, 0.7, 0], '咚！', 't2'); SHOW.say(B, W[1], 1.6); B.setAnim('fist'); SFX.crowdRoar(2); }, 1],
        [HOME + 0.75, () => { party.forEach((p, i) => { const a = i / Math.max(1, party.length) * TAU + 0.3; p.to = [Math.cos(a) * 0.95, 0, 0.35 + Math.sin(a) * 0.85]; }); }],
        ...[1.35, 2.3, 3.25].map((d, i) => [HOME + d, () => { B.setAnim('toss', {}); B.anim.t = 0; B.pos = [0, 0, 0.35]; B.yaw = PI / 2; B.lift = 0.75; B.liftV = 7.2 + i * 0.6; SFX.hup(i); comic([0, 2.1, 0.3], ['嘿咻！', '嘿咻！', '嘿——咻！！'][i], i === 2 ? 't2' : 't1'); for (const p of party) p.anim.t = 0; FX.burst([0, 1.6, 0.35], [[1, 0.85, 0.3], [1, 0.4, 0.45], [0.5, 0.8, 1]][i], 20, 5, 0.09); }]),
      ],
      upd(t, dt) {
        for (const [t0, t1, u0, u1] of legs) if (t >= t0 && t < t1) { const u = u0 + (u1 - u0) * (t - t0) / (t1 - t0), p = at(Math.min(3.999, u)), q = at(Math.min(3.999, u + 0.02)); if (t < HOME - 0.3) B.setAnim('trot', B.anim.k === 'trot' ? undefined : { style }); B.pos = p; B.yaw = Math.atan2(q[0] - p[0], q[2] - p[2]); if (style === 'spin' && u % 0.34 < 0.12) B.yaw += (u % 0.34) / 0.12 * TAU; B.lift = style === 'fly' && t < HOME - 0.3 ? 0.42 + Math.sin(t * 5) * 0.08 : B.lift; if (style !== 'fly' && rand() < 0.35) FX.kick(p[0], p[2], 1, { vx: 5, vz: 0 }); }
        for (const p of party) if (p.to) { const d = vsub(p.to, p.pos), l = Math.hypot(d[0], d[2]); if (l > 0.06) { const k = Math.min(1, dt * 5 / l); p.pos = [p.pos[0] + d[0] * k, 0, p.pos[2] + d[2] * k]; } p.yaw = Math.atan2(-p.pos[0], 0.35 - p.pos[2]); }
        if (t > HOME + 1.35 && B.lift < 0.75 && B.liftV <= 0) { B.lift = 0.75; B.liftV = 0; } // caught by many hands
        if (S.shot === 5 && rand() < dt * 9) { const c = rand(); FX.burst([rrange(-3, 3), rrange(1.6, 3), rrange(1.5, 4)], c < 0.3 ? [1, 0.3, 0.3] : c < 0.6 ? [1, 0.85, 0.3] : [0.4, 0.7, 1], 8, 3, 0.07); }
      },
      cam(vf) {
        const s = S.shot, t = S.t, p = B.pos;
        if (s === 0) { const k = clamp(t / 1.35, 0, 1), q = 13 + k * 3; return { eye: seat(q, -7.5, 3.3), tgt: seat(q + 1.2, 6, 4.6), fov: vf(40, 34, 52), focus: [14, 12], snap: 9 }; }
        if (s === 1) return { eye: [22.6, 1.25, -23.8], tgt: [p[0] * 0.96, 0.95 + B.lift * 0.6, p[2]], fov: vf(40, 34, 56), focus: [10, 30], snap: 9 };
        if (s === 2) return { eye: [-1.5, 0.95, -14.9], tgt: [0.15, 1.05, -18.6], fov: vf(42, 34, 56), focus: [5, 40], snap: 9 };
        if (s === 3) return { eye: [2.2, 1.0, -29.2], tgt: [p[0] * 0.5, 3.4, -46], fov: vf(50, 44, 62), focus: [10, 90], snap: 9 };
        if (s === 4) return { eye: [-12.6, 1.15, -10.6], tgt: [p[0] * 0.98, 1.0 + B.lift * 0.6, p[2]], fov: vf(42, 34, 56), focus: [9, 40], snap: 9 };
        const k = clamp((t - 8.6) / 5, 0, 1); return { eye: [2.3 - k * 1.2, 1.25 + k * 0.25, -5.4 - k * 0.7], tgt: [0, 1.0 + Math.min(1.1, B.lift * 0.45), 0.3], fov: vf(46, 40, 60), focus: [6, 20], snap: 9 };
      },
      end() {
        self.scoreHR(); B.lift = 0; B.liftV = 0; for (const p of party) p.to = null; if (coach) coach.sprite.visible = false; SHOW.confetti = Math.min(SHOW.confetti, 0.6); ledTexture('play');
        if (ST.scoreMode) ST.scoreMode.sec = Math.min(ST.scoreMode.sec, ST.scoreMode.t + 0.2);
        MUSIC.play(self.song()); self.phase = 'play'; self.endPlay();
      },
    };
    this.startScene(S);
  },
  fireworksRow() { for (let k = 0; k < 5; k++) setTimeout(() => { if (!G) return; const c = [[1, 0.8, 0.3], [0.5, 0.8, 1], [1, 0.4, 0.5], [0.6, 1, 0.6], [1, 0.6, 0.95]][k], pos = [-44 + k * 22, 44 + (k % 2) * 9, -146]; for (let i = 0; i < 60; i++) { const d = vnorm([gauss(), gauss(), gauss() * 0.4]); FX.emit({ x: pos[0], y: pos[1], z: pos[2], vx: d[0] * 15, vy: d[1] * 15, vz: d[2] * 15, life: rrange(0.9, 1.5), size: 1.5, r: c[0], g: c[1], b: c[2], grav: 5, drag: 0.9 }); } FX.emit({ x: pos[0], y: pos[1], z: pos[2], life: 0.35, size: 12, r: c[0], g: c[1], b: c[2], a: 0.8, soft: true }); SFX.boom(); }, k * 230); },
  // which tune belongs here: the batting side's cheer, or the tense one while you are in the field
  song() { return this.isUserDefense() ? 'def' : this.bat.meta.id; },
});
// how each hero celebrates: [running style, line on the plate, line on the way]
const TROT = {
  houyi: ['fist', '第十顆太陽，射下來了', '別眨眼'], fujin: ['fly', '順風全壘打！', '風是我開的'], kintaro: ['flex', '熊都沒你好打！', '嘿咻嘿咻！'], bajie: ['swag', '跑完了，開飯！', '呼……好遠……'],
  nezha: ['plane', '三太子駕到！', '風火輪都不用踩'], susanoo: ['fist', '一刀兩斷！', '斬了！'], tengu: ['plane', '哼，鼻子變更長了', '呵呵呵呵'], wujing: ['cheer', '師父！我打到了！', '我也有這一天！'],
  wukong: ['spin', '俺老孫去也！', '吃俺一棒！'], kitsune: ['kiss', '被我迷住了吧？', '啾～'], issun: ['cheer', '小歸小，力氣大！', '看得到我嗎？'], urashima: ['kiss', '這場贏了去龍宮玩', '謝謝大家～'],
  zeus: ['swag', '天罰，結束', '跪下吧'], loki: ['spin', '驚喜！', '騙到你了～'], hades: ['swag', '歡迎來到地獄', '……'], heracles: ['flex', '第十三項偉業！', '看我的二頭肌！'],
  hermes: ['fly', '快遞送達！', '簽收請蓋章'], athena: ['fist', '都在計算之中', '戰術成功'], achilles: ['flex', '誰能擋我！', '別碰我的腳跟'], odin: ['swag', '命運早已寫好', '一隻眼就夠了'],
  apollo: ['kiss', '太陽都比不上我', '別太崇拜我'], medusa: ['kiss', '看著我的眼睛', '石化了？'], thor: ['fist', '雷神之力！！', '轟隆轟隆！'], chronos: ['swag', '你的時間到了', '慢慢來，不急'],
};
