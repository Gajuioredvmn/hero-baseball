// ===== emotes.js : comic-strip marks over people's heads, fountains of tears, and the last scene of the game =====
const EMO = {
  list: [],
  // kind: [where: x and y in heads from the crown, size in heads, markup]
  K: {
    bang: [0, 0.42, 1.0, '<b class="pt" data-t="！">！</b>'], what: [0, 0.42, 0.95, '<b class="pt" data-t="？">？</b>'], wow: [0, 0.42, 0.95, '<b class="pt" data-t="！？">！？</b>'], dots: [0, 0.3, 0.7, '<b class="pt" data-t="……">……</b>'], note: [0.5, 0.2, 0.8, '<b class="pt" data-t="♪">♪</b>'],
    vein: [0.42, -0.14, 0.62, '<svg viewBox="0 0 64 64"><path id="v" d="M25 5v14q0 6-6 6H5M39 5v14q0 6 6 6h14M25 59V45q0-6-6-6H5M39 59V45q0-6 6-6h14" fill="none" stroke="#1d1020" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 5v14q0 6-6 6H5M39 5v14q0 6 6 6h14M25 59V45q0-6-6-6H5M39 59V45q0-6 6-6h14" fill="none" stroke="#ff3320" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    sweat: [-0.52, -0.02, 0.72, '<svg viewBox="0 0 64 64"><g fill="#8fe0ff" stroke="#1d1020" stroke-width="4" stroke-linejoin="round"><path d="M44 4c8 10 11 16 9 21-3 8-15 6-16-2 0-6 4-11 7-19Z" transform="rotate(-24 44 20)"/><path d="M20 12c6 8 9 13 7 17-2 6-12 5-13-2 0-4 3-8 6-15Z" transform="rotate(-46 20 24)"/><path d="M16 40c5 6 7 10 6 13-2 6-10 4-11-1 0-4 3-7 5-12Z" transform="rotate(-70 16 48)"/></g></svg>'],
    gloom: [0, -0.42, 1.25, '<svg viewBox="0 0 100 64"><path d="M8 0v34M20 0v52M32 0v40M44 0v60M56 0v44M68 0v56M80 0v36M92 0v48" stroke="#2a2f6a" stroke-width="5" stroke-linecap="round" opacity=".82"/></svg>'],
    spark: [0, 0.0, 1.5, '<svg viewBox="0 0 100 100"><g fill="#fff36a" stroke="#1d1020" stroke-width="4" stroke-linejoin="round"><path d="M20 8c2 11 4 14 15 16-11 3-13 6-15 16-3-10-5-13-15-16 10-2 12-5 15-16Z"/><path d="M80 22c2 9 3 11 12 13-9 2-10 4-12 13-2-9-3-11-12-13 9-2 10-4 12-13Z"/><path d="M58 2c1 7 3 9 10 10-7 2-9 4-10 11-2-7-4-9-11-11 7-1 9-3 11-10Z"/></g></svg>'],
    zzz: [0.55, 0.3, 0.95, '<b class="pt z1" data-t="Z">Z</b><b class="pt z2" data-t="Z">Z</b><b class="pt z3" data-t="Z">Z</b>'],
    heart: [0.35, 0.3, 0.75, '<svg viewBox="0 0 64 64"><path d="M32 57C2 34 4 10 19 9c7 0 11 4 13 10 2-6 6-10 13-10 15 1 17 25-13 48Z" fill="#ff5f8f" stroke="#1d1020" stroke-width="5" stroke-linejoin="round"/><path d="M15 25c0-5 2-8 6-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>'],
    fire: [0, 0.28, 1.15, '<svg viewBox="0 0 64 64"><path d="M32 2c3 12 17 17 17 34 0 13-8 24-17 24S13 50 15 36c1-7 5-9 6-15 5 3 7 6 7 10 5-6 6-17 4-29Z" fill="#ff5a1c" stroke="#1d1020" stroke-width="4" stroke-linejoin="round"/><path d="M33 26c2 8 9 11 8 20-1 7-5 11-10 11s-10-5-9-12c1-4 3-5 4-8 3 2 4 4 4 6 3-4 4-10 3-17Z" fill="#ffd21c"/></svg>'],
    soul: [0.3, 0.5, 1.15, '<svg viewBox="0 0 64 80"><path d="M32 4c16 0 24 12 23 28-1 12-4 20-10 27-4 5-8 9-15 17-1-8-4-12-8-17C15 51 9 43 9 31 9 15 17 4 32 4Z" fill="#fff" stroke="#1d1020" stroke-width="4" stroke-linejoin="round"/><path d="M18 26l9 9M27 26l-9 9M37 26l9 9M46 26l-9 9" stroke="#1d1020" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="46" rx="5" ry="7" fill="#1d1020"/></svg>'],
  },
  show(pl, kind, sec = 1.1, delay = 0) {
    if (!FX.layer || !pl || !G || (G.autoAll && !MAIN.auto) || !this.K[kind]) return; if (delay) { const g = G; setTimeout(() => { if (G === g && !pl.ko) this.show(pl, kind, sec); }, delay * 1000); return; }
    for (const e of this.list) if (e.pl === pl && (e.kind === kind || sec > 50)) e.t = 99; while (this.list.length > 8) this.kill(0);
    const el = document.createElement('div'); el.className = 'emo e-' + kind; el.innerHTML = '<div>' + this.K[kind][3] + '</div>'; FX.layer.appendChild(el); this.list.push({ el, pl, kind, t: 0, sec });
  },
  kill(i) { this.list[i].el.remove(); this.list.splice(i, 1); },
  clear(pl) { for (let i = this.list.length - 1; i >= 0; i--) if (!pl || this.list[i].pl === pl) this.kill(i); },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; e.t += dt; if (e.t > e.sec || !G || e.pl.ko || !e.pl.sprite.visible) this.kill(i); }
    if (G) for (const T of G.teams) for (const id in T.players) { const p = T.players[id]; if (!(p.cry > 0)) continue; p.cry -= dt; if (!p.sprite.visible) continue; // tears like two garden hoses
      const s = (p.sprite.scale || 1), f = [Math.sin(p.yaw), 0, Math.cos(p.yaw)], r = [f[2], 0, -f[0]], low = p.anim.k === 'kneel' ? 0.62 : 0.98; p.cryA = (p.cryA || 0) + dt * 130;
      while (p.cryA > 1) { p.cryA -= 1; const q = rand() < 0.5 ? 1 : -1, o = vadd(vmad(vmad(p.pos, f, 0.2 * s), r, q * 0.13 * s), [0, p.lift + low * s, 0]); FX.emit({ x: o[0], y: o[1], z: o[2], vx: (r[0] * q * 1.3 + f[0] * 0.5 + gauss() * 0.05) * s, vy: (2.2 + rand() * 0.22) * s, vz: (r[2] * q * 1.3 + f[2] * 0.5 + gauss() * 0.05) * s, life: 0.62, size: 0.06 * s, r: 0.5, g: 0.86, b: 1, grav: 9 }); } }
  },
  layout() {
    for (const e of this.list) {
      const p = e.pl, sc = (p.sprite.scale || 1), low = p.anim.k === 'kneel' ? 0.42 : p.anim.k === 'squat' || p.anim.k === 'sumo' || p.anim.k === 'catchP' ? 0.22 : 0, q = [p.pos[0], (p.pos[1] || 0) + p.lift + (1.42 - low) * sc, p.pos[2]], s = worldToScreen(q), D = (q[0] - R.camPos[0]) * R.camFwd[0] + (q[1] - R.camPos[1]) * R.camFwd[1] + (q[2] - R.camPos[2]) * R.camFwd[2];
      if (s[2] <= 0 || D < 0.3) { e.el.style.opacity = 0; continue; } const K = this.K[e.kind], h = 0.52 * sc * R.cssH / (2 * D * Math.tan(R.fovy / 2)), u = clamp(h, 20, 150), px = u * K[2] * (h < 20 ? 1.15 : 1);
      e.el.style.opacity = 1; e.el.style.fontSize = px.toFixed(1) + 'px'; e.el.style.transform = `translate(${(s[0] + K[0] * u).toFixed(1)}px, ${(s[1] - K[1] * u).toFixed(1)}px) translate(-50%, -50%)`;
    }
  },
  // ---------- when ----------
  contact(P) { // the man who goes after it, and anybody who had dozed off
    const ch = fielderList().filter(f => f.task && f.task.k === 'chase').slice(0, 2); for (const f of fielderList()) if (f.nap) { f.nap = 0; this.clear(f); this.show(f, 'wow', 1.2); } for (const f of ch) this.show(f, 'bang', 0.75);
  },
  prePitch() { if (rand() < 0.1 && !fielderList().some(f => f.nap)) { const l = fielderList().filter(f => /^(LF|CF|RF)$/.test(f.fpos) && !f.ko), f = l[Math.floor(rand() * l.length)]; if (f) { f.nap = 1; this.show(f, 'zzz', 60); } } },
  strikeout(B, P, swung) {
    const r = rand(); if (!swung && r < 0.6) this.show(B, 'soul', 1.6, 0.35); else if (r < 0.45) { B.cry = 1.5; this.show(B, 'gloom', 1.6); } else if (r < 0.75) this.show(B, 'vein', 1.4, 0.2); else this.show(B, 'gloom', 1.6, 0.1);
    if (P && !P.ko) { P.setAnim('fist'); this.show(P, 'spark', 1.2, 0.15); if (G.isUserDefense() && G.outs < 3) G.gagCam = { who: P, t: 1.15, d: 3, h: 0.75, side: rand() < 0.5 ? 1 : -1, id: 'k' + (this.kn = (this.kn || 0) + 1), up: 0.9, res: 1, front: 1 }; }
    if (rand() < 0.75) SHOW.after(0.35, () => { if (B.ko || G.phase !== 'result') return; if (G.isUserDefense() && P && !P.ko && VOICE[P.hero.id].k && rand() < 0.4) react(P, 'k', { side: 1, top: 0.56 }); else react(B, 'out', G.isUserDefense() ? { side: -1, top: 0.56 } : {}); });
  },
  result(kind, B, P) { // after the play
    if (kind === 'hr') { if (P) this.show(P, 'gloom', 2); } else if (kind === 'hit') { if (P) this.show(P, rand() < 0.5 ? 'vein' : 'sweat', 1.3); this.show(B, 'note', 1.3); if (rand() < 0.5) SHOW.after(0.25, () => { if (G.phase === 'result') react(B, 'hit', { side: 1, top: 0.5 }); }); } else if (kind === 'out') { if (rand() < 0.4) this.show(B, rand() < 0.5 ? 'vein' : 'sweat', 1.2); }
  },
};

// the best man on a team, for the newspaper and for being thrown in the air
function bestOf(T) { const l = Object.values(T.players), s = p => (p.sHR || 0) * 5 + (p.sH || 0) * 2 + (p.sRBI || 0) * 2 + (p.sR || 0) + (p.sK || 0) * 1.2 + (p.sKO || 0) * 2.5 - (p.ko ? 40 : 0); return l.sort((a, b) => s(b) - s(a))[0]; }

Object.assign(GAME_API, {
  // the last scene. Winning: the hero is tossed in the air, a little too high. Losing: the team kneels in the dirt and takes some home
  startFinale(done) {
    if (NET.on) NET.finish(); // from here on each phone shows its own ending
    const self = this, won = this.winner === this.user || this.user < 0, tie = this.winner < 0, W = tie ? this.teams[0] : this.teams[this.winner], L = this.teams[1 - W.side]; EMO.clear(); this.chase = null; this.gagCam = null; FLD.runners = []; FLD.ball.reset(); this.slowmo = 1; this.slowT = 0; this.launchCam = 0; this.camHold = 0; this.timeScale = 1;
    for (const T of this.teams) for (const id in T.players) { const p = T.players[id]; p.sprite.visible = false; p.task = null; p.hasBall = false; p.dive = null; p.stun = 0; p.dizzy = 0; p.lift = 0; p.liftV = 0; p.flyVel = null; p.nap = 0; p.cry = 0; p.to = null; }
    const put = (p, pos, yaw, k, x) => { p.pos = vcopy(pos); p.yaw = yaw; p.sprite.visible = true; p.setAnim(k, Object.assign({}, x)); }, squad = (T, not, n) => Object.values(T.players).filter(p => !p.ko && p !== not).slice(0, n), walk = (l, dt, v) => { for (const p of l) if (p.to) { const d = vsub(p.to, p.pos), q = Math.hypot(d[0], d[2]); if (q > 0.08) { const k = Math.min(1, dt * v / q); p.pos = [p.pos[0] + d[0] * k, 0, p.pos[2] + d[2] * k]; p.yaw = Math.atan2(d[0], d[2]); if (p.anim.k !== 'run') p.setAnim('run', { runner: 1 }); } else { p.to = null; if (p.then) p.then(p); } } }, U = this.ump;
    if (this.ump) { U.pos = [3.4, 0, 2.6]; U.yaw = PI; U.setAnim('stand'); }
    const S = { name: 'finale', hint: '點一下跳過', shot: 0, dur: 8, marks: [], end() { SHOW.confetti = Math.min(SHOW.confetti, 1); EMO.clear(); done(); } };
    if (tie) { // nobody can stand any more
      const all = [...squad(this.teams[0], null, 6), ...squad(this.teams[1], null, 6)]; all.forEach((p, i) => { const a = i / all.length * TAU; put(p, [Math.cos(a) * (1.2 + (i % 3) * 0.75), 0, -5 + Math.sin(a) * (1.1 + (i % 3) * 0.6)], a * 3, 'ko'); p.anim.t = 1; });
      S.dur = 6; S.marks = [[0.7, () => SHOW.say(all[0], '……幾比幾？', 1.5)], [1.9, () => SHOW.say(all[7] || all[1], '不知道……', 1.4)], [3.1, () => { if (U) { U.pos = [0.7, 0, -7.3]; U.yaw = 0.15; SHOW.say(U, '再打我要加班費！', 2.2); EMO.show(U, 'vein', 2); SFX.gag(); } }]];
      S.cam = vf => ({ eye: [2.6, 2.3 - S.t * 0.08, 0.4], tgt: [0, 0.5, -4.6], fov: vf(56, 46, 70), focus: [6, 20], snap: 9 });
    } else if (won) {
      const M = bestOf(W), party = squad(W, M, 8), C = [0, 0, -5]; put(M, C, 0, 'fist'); party.forEach((p, i) => { const a = 1.95 + i / Math.max(1, party.length - 1) * 4.35; /* leaving a gap where the camera stands */ put(p, [C[0] + Math.cos(a) * 7, 0, C[2] + Math.sin(a) * 6], 0, 'run', { runner: 1 }); p.to = [C[0] + Math.cos(a) * 1.05, 0, C[2] + Math.sin(a) * 0.95]; p.then = q => { q.yaw = Math.atan2(C[0] - q.pos[0], C[2] - q.pos[2]); q.setAnim('cheer'); }; });
      const toss = (v, w, cls) => () => { M.setAnim('toss', {}); M.anim.t = 0; M.yaw = PI / 2; M.lift = 0.75; M.liftV = v; SFX.hup(v / 4); comic([cls === 't2' ? 0 : v > 7.6 ? 1.1 : -0.9, 2.3, C[2]], w, cls); for (const p of party) if (!p.to) { p.setAnim('cheer'); p.anim.t = 0; } FX.burst([0, 1.6, C[2]], [1, 0.85, 0.3], 16, 5, 0.09); };
      S.dur = 9.4; S.marks = [[0, () => { crowdReact(W.meta.id, 1.6, 14); ledTexture('hr'); SHOW.confetti = 9; SFX.crowdRoar(2.4); this.fireworksRow(); MUSIC.play('win'); SHOW.say(M, '贏啦——！', 1.3); }], [1.55, toss(7.4, '嘿咻！', 't1')], [2.55, toss(7.9, '嘿咻！', 't1')], [3.6, toss(17.5, '嘿——咻！！', 't2')], [3.75, () => { S.shot = 1; SFX.whistleUp(); }], [4.75, () => { S.shot = 2; const f = party[0]; if (f) SHOW.say(f, '開飯了！', 1.3); SFX.pop(); }], [5.05, () => { party.forEach((p, i) => { p.then = null; p.to = [-11 - i * 0.6, 0, -3 + (i % 3) * 1.1]; EMO.show(p, 'bang', 0.6); }); }],
        [6.45, () => { M.lift = 0; M.liftV = 0; M.pos = vcopy(C); M.setAnim('ko'); M.anim.t = 1; M.dizzy = 3; FX.shake = 0.9; FX.kick(0, C[2], 26, { ring: 4 }); comic([0, 0.8, C[2]], '咚！！', 't3'); SFX.stomp(); SFX.bonk(); }], [7.5, () => SHOW.say(M, '喂…………', 1.8, 'low')]];
      S.upd = (t, dt) => { walk(party, dt, t > 5 ? 8 : 6.5); if (t < 6.45 && t > 1.55) { M.liftV -= 18 * dt; M.lift += M.liftV * dt; if (M.lift < 0.75 && M.liftV < 0 && t < 3.6) { M.lift = 0.75; M.liftV = 0; } if (t > 5.4) M.lift = Math.max(0, 9 - (t - 5.4) * (t - 5.4) * 9); } };
      S.cam = vf => { const t = S.t; if (S.shot === 0) return { eye: [2.9 - t * 0.12, 1.15, C[2] + 4.9], tgt: [0, 1.15 + Math.min(0.9, M.lift * 0.4), C[2]], fov: vf(50, 44, 66), focus: [6, 24], snap: 9 }; if (S.shot === 1) return { eye: [1.9, 0.7, C[2] + 3.4], tgt: [0, Math.max(1.6, M.lift + 0.4), C[2]], fov: vf(56, 50, 72), focus: [6, 60], snap: 9 }; return { eye: [2.2, 0.85, C[2] + 4.4], tgt: [-0.4, 0.75, C[2]], fov: vf(54, 46, 68), focus: [5, 30], snap: 9 }; };
    } else {
      const M = squad(L, null, 7), H = squad(W, null, 7); M.forEach((p, i) => { const q = [[-0.95, -1.9], [0.15, -1.55], [1.2, -2.1], [-1.75, -3.3], [-0.45, -3.2], [0.75, -3.4], [1.9, -3.5]][i]; put(p, [q[0], 0, q[1]], 0.12 * (i % 3 - 1), 'kneel'); p.cry = 5; }); H.forEach((p, i) => put(p, [-4.5 + i * 1.5, 0, -12.4 - (i % 2) * 1.0], 0, i % 2 ? 'cheer' : 'fist'));
      S.dur = 7.6; S.marks = [[0, () => { crowdReact(W.meta.id, 1.4, 12); MUSIC.play('lose'); }], [0.7, () => SHOW.say(M[1] || M[0], '嗚嗚嗚……', 1.4)], [2.1, () => SHOW.say(M[2] || M[0], '把土帶回去做紀念……', 1.7)], [3.9, () => { if (!U) return; U.pos = [1.08, 0, -0.3]; U.yaw = -2.5; SHOW.say(U, '一包五十元喔', 1.9); SFX.gag(); }], [5.0, () => { M.forEach((p, i) => { p.cry = 0; p.setAnim('stand'); if (U) p.yaw = Math.atan2(U.pos[0] - p.pos[0], U.pos[2] - p.pos[2]); if (i < 5) EMO.show(p, i % 2 ? 'dots' : 'vein', 2.2); }); SFX.bonk(); }]];
      S.cam = vf => { const k = clamp(S.t / 7, 0, 1); return { eye: [0.75 - k * 0.5, 1.2, 2.75 - k * 0.35], tgt: [0.1, 1.2, -2.6], fov: vf(52, 44, 68), focus: [5, 26], snap: 9 }; };
    }
    this.startScene(S);
  },
});
