// ===== gags.js : 熱血-style nonsense. Every one of these can really change the play. =====
const GAG = {
  used: {}, heat: 0.5, force: null, log: {},
  reset() { this.used = {}; this.heat = 0.5; SHOW.clear(); ST.broken = 0; if (ST.blimp) ST.blimp.hit = 0; },
  // the longer nothing silly has happened, the likelier the next chance is taken
  roll(p, list) { if (this.force) return list.includes(this.force); return rand() < p * this.heat; },
  pick(list) { // least-seen ones first
    if (this.force && list.includes(this.force)) return this.mark(this.force);
    const w = list.map(k => 1 / (1 + 4 * (this.used[k] || 0))); let r = rand() * w.reduce((a, b) => a + b, 0); let i = 0; while (i < list.length - 1 && (r -= w[i]) > 0) i++; return this.mark(list[i]);
  },
  mark(k) { this.used[k] = (this.used[k] || 0) + 1; this.log[k] = (this.log[k] || 0) + 1; this.heat = 0.25; if (MAIN.debug || MAIN.debugPlays) console.log('LOG gag ' + k); return k; },
  warm(d) { this.heat = Math.min(1.7, this.heat + d); }, // called once per batter
  tell(title, line, pri = 2) { UI.gag(title); UI.say(line, pri); SFX.gag(); },
  // cut to a close-up of whoever it just happened to, in slow motion, then back to the play
  close(who, sec = 1.25, o = {}) { if (G.autoAll && !MAIN.auto) return; G.gagCam = { who, t: sec, d: o.d || 4.2, h: o.h || 1.3, side: o.side || (rand() < 0.5 ? 1 : -1), id: (this.camId = (this.camId || 0) + 1), up: o.up || 0.95, wide: o.wide || 0 }; G.slowmo = o.slow || 0.45; G.slowT = sec + 0.15; G.launchCam = 0; G.camHold = 0; },
  // ---------- ball in play ----------
  contact(B, P, b, ev, la, foulBack, hrBound) {
    FLD.gag = null; FLD.duel = null;
    if (b.special || b.phantom || b.skyT > 0 || b.invisible || b.arrow === 'fire') return;
    if (foulBack) { if (G.ump && this.roll(0.2, ['umpHit'])) { this.mark('umpHit'); this.umpHit(); } return; }
    const L = hrBound ? ['board', 'blimp', 'ufo'] : la > 24 && ev > 27 ? ['bird', 'bonk', 'geyser', 'cows', 'batfly'] : ['dog', 'mole', 'banana', 'cows', 'batfly', 'face', 'dog', 'banana'];
    if (!this.roll(hrBound ? 0.45 : la > 24 && ev > 27 ? 0.5 : 0.32, L)) return;
    const g = FLD.gag = { k: this.pick(L), t: 0, st: 0 }, land = FLD.pred[FLD.pred.length - 1].p, touch = FLD.pred.find(p => !p.air) || FLD.pred[FLD.pred.length - 1];
    g.land = vcopy(touch.p); g.landT = touch.t; g.stop = vcopy(land);
    if (g.k === 'bird') { let hi = FLD.pred[0]; for (const p of FLD.pred) if (p.air && p.p[1] > hi.p[1]) hi = p; g.at = hi.t; const s = hi.p[0] > 0 ? -1 : 1; g.a = SHOW.add({ m: a => a.ko ? 'birdKO' : (a.t * 9 | 0) % 2 ? 'bird' : 'bird2', scale: 2.2, life: 14, yaw: s * PI / 2 * -1, pos: [hi.p[0] - s * 0 + s * 11 * hi.t, hi.p[1] + 0.5, hi.p[2]], upd: (a, dt) => { if (!a.ko) { a.pos[0] -= s * 11 * dt; a.pos[1] += Math.sin(a.t * 9) * 0.02; } } }); }
    if (g.k === 'cows') this.cows(clamp((hrBound ? -60 : g.stop[2]) * 0.7 - 6, -92, -24));
    if (g.k === 'dog') { const s = b.vel[0] > 0 ? 1 : -1; g.a = SHOW.add({ m: 'dog', scale: 1.25, life: 16, pos: [s * 27, 0, -9], hide: true, sp: 0, upd: (a, dt) => this.dogRun(a, dt, g) }); }
    if (g.k === 'batfly') { const L0 = B.hero.bats === 'L' ? 1 : -1, V = (rand() < 0.65 ? ['P', '3B', '1B'] : ['3B', '1B', 'SS', 'P']).map(k => FLD.fielders[k]).find(f => f && !f.ko && !f.hasBall); if (V) { g.v = V; g.from = [L0 * 0.8, 1.2, 0]; } else FLD.gag = null; }
  },
  play(dt) { // runs inside fieldUpdate
    const g = FLD.gag, b = FLD.ball; if (!g) return; g.t += dt;
    const replan = () => { FLD.predT = 0; assignDefense(false); };
    switch (g.k) {
      case 'bird': if (!g.st && b.state === 'fly' && g.t >= g.at - 0.02) {
        g.st = 1; const a = g.a; a.ko = true; const p = vcopy(b.pos); a.pos = vadd(p, [0, 0.3, 0]); b.vel = [gauss() * 1.2, -2, gauss() * 1.2 + 1]; b.killer = null; b.glow = null; replan();
        let vy = 3; a.upd = (q, d) => { if (q.pos[1] > 0.16) { vy -= 12 * d; q.pos[1] = Math.max(0.16, q.pos[1] + vy * d); q.rot = [q.t * 6, 0, q.t * 3]; } else { q.rot = [0, 0, PI]; q.lie = (q.lie || 0) + d; if (q.lie > 2.6) { q.ko = false; q.rot = null; q.pos[1] += 5 * d; q.pos[2] -= 6 * d; q.pos[1] = Math.max(q.pos[1], 0.17); if (q.lie > 6) q.dead = 1; } } };
        for (let i = 0; i < 20; i++) FX.emit({ x: p[0], y: p[1], z: p[2], vx: gauss() * 4, vy: gauss() * 3, vz: gauss() * 4, life: rrange(1, 2.4), size: rrange(0.3, 0.55), r: 0.75, g: 0.82, b: 0.95, grav: 1.6, drag: 1.8 });
        this.close(a, 1.3, { d: 6.5, h: 0.2, up: 0 }); setTimeout(() => comic(p, '咚！'), 60); SFX.bonk(); SFX.squawk(); this.tell('鳥中獎', '球打中了路過的鴿子，直接從天上掉下來！');
      } break;
      case 'geyser': { if (g.st) break; const f = fielderList().find(q => q.task && q.task.k === 'chase' && ableFielder(q)); if (!f || b.state !== 'fly' || b.vel[1] > 0 || g.landT - g.t > 0.85 || vdistXZ(f.pos, g.land) > 5 || f.lift > 0) { if (g.t > g.landT) FLD.gag = null; break; }
        g.st = 1; f.stun = 1.7; f.lift = 0.05; f.liftV = 12.5; f.task = null; const p = vcopy(f.pos); SHOW.add({ m: 'hole', pos: p, scale: 0.9, life: 5 });
        SHOW.add({ m: null, pos: p, life: 1.7, upd: (a, d) => { for (let i = 0; i < 5; i++) FX.emit({ x: p[0] + gauss() * 0.15, y: 0.1, z: p[2] + gauss() * 0.15, vx: gauss() * 1.2, vy: rrange(9, 15), vz: gauss() * 1.2, life: 1.3, size: rrange(0.35, 0.7), r: 0.62, g: 0.86, b: 1, a: 0.85, grav: 13, soft: true, dust: true }); } });
        this.close(f, 1.7, { d: 6.5, h: 1, slow: 0.7 }); setTimeout(() => comic(p, '噗咻——！'), 60); SFX.geyser(); SHOW.say(f, '哇啊啊啊！', 1.5); this.tell('水管爆了', `草地底下的水管突然爆開，${f.hero.name}被噴上天！`); replan(); } break;
      case 'bonk': { if (g.st) break; const ch = fielderList().find(q => q.task && q.task.k === 'chase' && ableFielder(q)); if (!ch) break;
        if (!g.f2 || g.f2 === ch) { let bd = 30; g.f2 = null; for (const q of fielderList()) { if (q === ch || !ableFielder(q) || q.hasBall) continue; const d = vdistXZ(q.pos, g.land); if (d < bd) { bd = d; g.f2 = q; } } if (!g.f2) { FLD.gag = null; break; } }
        const f = g.f2; f.task = { k: 'backup', p: vcopy(g.land) }; f.pos = vadd(f.pos, vscale(vnorm(vsub(g.land, f.pos)), Math.min(9 * dt, vdistXZ(f.pos, g.land) * 0.5)));
        if (b.state !== 'fly') { FLD.gag = null; break; }
        if (vdistXZ(f.pos, ch.pos) < 1.9 && b.pos[1] < 9 && b.vel[1] < 0) { g.st = 1; const m = vscale(vadd(f.pos, ch.pos), 0.5); for (const [q, o] of [[f, ch], [ch, f]]) { damage(q, 11, 'hit', q.pos); knockback(q, vnorm(vsub(q.pos, vadd(o.pos, [0.01, 0, 0]))), 3.4); q.stun = 1.6; q.task = null; } SHOW.say(ch, '我的我的！', 1.2); SHOW.say(f, '是我的啦！', 1.2); this.close({ pos: m, lift: 0 }, 1.2); setTimeout(() => comic(vadd(m, [0, 1.6, 0]), '叩！！'), 60); SFX.bonk(); FX.shake = 0.3; this.tell('頭槌相撞', `${ch.hero.name}和${f.hero.name}搶同一顆球，兩顆頭撞在一起！`); replan(); } } break;
      case 'dog': if (g.st === 0 && g.t > 0.12) { g.st = 1; g.a.hide = false; SFX.bark(); } break;
      case 'mole': { if (g.st === 0 && b.state === 'loose' && b.landed && g.t > 0.55 && b.pos[1] < 0.5 && isFair(b.pos[0], b.pos[2]) && b.fairDecided !== false && Math.hypot(b.pos[0], b.pos[2]) < 88 && Math.hypot(b.pos[0], b.pos[2]) > 12) {
          g.st = 1; g.w = g.t; b.locked = true; b.visible = false; b.vel = [0, 0, 0]; b.killer = null; const p = [b.pos[0], 0, b.pos[2]]; SHOW.add({ m: 'hole', pos: p, life: 6 }); comic(p, '咻！', 't1'); SFX.pop(); if (!b.fairDecided) decideFair(b);
          let q = p; for (let i = 0; i < 20; i++) { const a = rand() * TAU, d = rrange(9, 15); q = [p[0] + Math.cos(a) * d, 0, p[2] + Math.sin(a) * d]; if (isFair(q[0], q[2]) && Math.hypot(q[0], q[2]) < 90 && Math.hypot(q[0], q[2]) > 14) break; } g.to = q; this.tell('地鼠偷球', '球掉進地鼠洞裡不見了！');
        } else if (g.st === 1 && g.t > g.w + 1.25) { g.st = 2; const q = g.to; const a = SHOW.add({ m: 'mole', pos: vcopy(q), life: 3.4, sq: [1, 0.05], yaw: rand() * TAU, upd: z => { const u = Math.min(1, z.t / 0.16), o = Math.max(0, (z.t - 3) / 0.35); z.sq = [1, Math.max(0.05, u * (1 + 0.16 * Math.sin(z.t * 11)) * (1 - o))]; } }); this.close(a, 1.2, { d: 3.6, h: 1.0, up: 0.6, slow: 0.7 }); a.yaw = Math.atan2(-q[0], -q[2]); SHOW.say(a, '還你啦～', 1.4); b.locked = false; b.visible = true; b.pos = [q[0], 0.7, q[2]]; b.vel = [gauss() * 2.4, 8.5, gauss() * 2.4]; b.stopped = false; b.landed = true; b.state = 'loose'; FX.kick(q[0], q[2], 14, { ring: 2 }); SFX.pop(); replan(); }
      } break;
      case 'banana': { if (g.st) break; const f = fielderList().find(q => q.task && q.task.k === 'chase' && ableFielder(q) && !q.dive && !q.lift), r = FLD.runners.find(q => q.isBatter && q.state === 'run' && q.dir > 0), onR = g.r === undefined ? (g.r = rand() < 0.4) : g.r;
        if (onR && r && r.base === 0 && r.s > SEG * 0.4 && !b.hr && !b.caughtFly) { g.st = 1; const p = vcopy(r.pl.pos); r.delay = 0.95; r.pl.setAnim('slip'); r.pl.dizzy = 1.1; this.slip(p, r.pl); this.tell('香蕉皮', `${r.pl.hero.name}踩到香蕉皮，摔得四腳朝天！`); }
        else if (!onR && f && g.t > 0.5 && vlen(f.vel || [0, 0, 0]) > 4.5 && vdistXZ(f.pos, b.pos) > 3) { g.st = 1; f.stun = 1.15; f.slipT = 1.15; f.lift = 0.05; f.liftV = 4.5; f.task = null; this.slip(vcopy(f.pos), f); this.tell('香蕉皮', `${f.hero.name}踩到香蕉皮，整個人飛起來！`); replan(); }
        else if (g.t > 3) FLD.gag = null; } break;
      case 'batfly': { if (g.st === 0 && g.t > 0.16) { g.st = 1; const V = g.v, T = 0.72; g.hit = g.t + T; const from = g.from; SHOW.add({ m: 'bat', scale: 1.15, life: T, pos: vcopy(from), upd: a => { const u = a.t / T, to = vadd(V.pos, [0, 1.1, 0]); a.pos = vlerp(from, to, u); a.pos[1] += Math.sin(u * PI) * 2.2; a.rot = [a.t * 17, 0, 0.4]; }, end: a => { const o = vcopy(a.pos); SHOW.add({ m: 'bat', scale: 1.15, life: 4, pos: o, yaw: rand() * TAU, upd: (q, d) => { q.vy = (q.vy === undefined ? 3.5 : q.vy - 12 * d); q.pos[1] = Math.max(0.06, q.pos[1] + q.vy * d); q.rot = q.pos[1] > 0.07 ? [q.t * 12, 0, 0] : null; } }); } }); SFX.whistle(); }
        else if (g.st === 1 && g.t >= g.hit) { g.st = 2; const V = g.v; const had = V.hasBall; damage(V, 16, 'hit', V.pos); knockback(V, vnorm(vsub(V.pos, [0, 0, 0.5])), 4.2); V.stun = 1.5; V.task = V.task && V.task.k === 'chase' ? null : V.task; if (had) { V.hasBall = false; b.state = 'loose'; b.holder = null; b.vel = [gauss() * 2, 3, gauss() * 2]; b.landed = true; } this.close(V, 1.15); setTimeout(() => comic(vadd(V.pos, [0, 1.3, 0]), '磅！！'), 60); SFX.bonk(); FX.shake = 0.35; FX.burst(vadd(V.pos, [0, 1.2, 0]), [1, 0.9, 0.5], 18, 5); SHOW.say(G.batter, '啊，手滑！', 1.4); this.tell('球棒脫手', `${G.batter.hero.name}的球棒飛了出去，砸中${V.hero.name}！`); replan(); } } break;
      case 'board': case 'blimp': case 'ufo': this.farHit(g, b); break;
    }
  },
  slip(p, pl) { const q = SHOW.add({ m: 'banana', pos: vcopy(p), scale: 1.2, life: 3.5, upd: (a, d) => { a.vy = a.vy === undefined ? 6 : a.vy - 13 * d; a.pos[1] = Math.max(0, a.pos[1] + a.vy * d); if (a.pos[1] > 0) { a.pos[0] += 1.6 * d; a.rot = [a.t * 9, 0, a.t * 5]; } else a.rot = null; } }); this.close(pl, 1.2); setTimeout(() => comic(vadd(p, [0, 1, 0]), '滑——！'), 60); SFX.slip(); FX.kick(p[0], p[2], 10, { ring: 2 }); SHOW.say(pl, ['誰丟的？！', '我的屁股……', '哎呀呀呀！'][Math.floor(rand() * 3)], 1.3); return q; },
  dogRun(a, dt, g) {
    if (a.hide) return; const b = FLD.ball, inPlay = G.phase === 'play' && FLD.gag === g, go = (p, v) => { const d = vsub(p, a.pos), l = Math.hypot(d[0], d[2]); if (l > 0.05) { const s = Math.min(l, v * dt); a.pos[0] += d[0] / l * s; a.pos[2] += d[2] / l * s; a.yaw = Math.atan2(d[0], d[2]); } a.pos[1] = Math.abs(Math.sin(a.t * 15)) * 0.13; a.rot = [Math.sin(a.t * 30) * 0.12, 0, 0]; if (rand() < 0.5) FX.kick(a.pos[0], a.pos[2], 1, { vx: 5 }); return l; };
    if (inPlay && g.st === 1) { if (b.state === 'fly' && !b.dead) { go(g.land, 20); return; } if (b.state !== 'loose' || b.dead) { g.st = b.state === 'held' ? 4 : 3; return; } if (go(b.pos, 25) < 0.9 && b.landed && b.pos[1] < 1.2 && isFair(b.pos[0], b.pos[2])) { g.st = 2; g.w = a.t; b.locked = true; b.vel = [0, 0, 0]; b.killer = null; if (!b.fairDecided) decideFair(b); a.goal = null; this.close(a, 1.2, { d: 4.6, up: 0.6, slow: 0.6 }); setTimeout(() => comic(a.pos, '汪！', 't1'), 60); SFX.bark(); this.tell('狗來亂了', '野狗衝進球場叼走了球！大家快追！'); FLD.predT = 0; assignDefense(false); } return; }
    if (inPlay && g.st === 2) { if (!a.goal || vdistXZ(a.pos, a.goal) < 1) { let q, n = 0; do { const A = rand() * TAU, d = rrange(7, 14); q = [a.pos[0] + Math.cos(A) * d, 0, a.pos[2] + Math.sin(A) * d]; } while (n++ < 20 && !(isFair(q[0], q[2]) && Math.hypot(q[0], q[2]) < 84 && Math.hypot(q[0], q[2]) > 16)); a.goal = q; } go(a.goal, 12.5); b.pos = [a.pos[0] + Math.sin(a.yaw) * 0.75, 0.75 + a.pos[1], a.pos[2] + Math.cos(a.yaw) * 0.75]; b.stopped = false;
      if (a.t - g.w > 2.1) { g.st = 3; b.locked = false; b.vel = [Math.sin(a.yaw) * 3, 2.5, Math.cos(a.yaw) * 3]; b.stopped = false; SFX.bark(); FLD.predT = 0; assignDefense(false); } return; }
    if (b.locked && b.state === 'loose' && FLD.gag === g) b.locked = false; const s = a.pos[0] > 0 ? 1 : -1; go([s * 80, 0, a.pos[2] + 20], 13); if (boundaryR(fieldAng(a.pos[0], a.pos[2])) - Math.hypot(a.pos[0], a.pos[2]) < 1.2) a.dead = true; // hops into the dugout side
  },
  cows(z) {
    const s = rand() < 0.5 ? 1 : -1, x0 = Math.min(58, -z + 16), herd = []; this.tell('牛群亂入', '不知道哪裡來的牛群衝過球場！快閃開！'); SFX.moo();
    for (let i = 0; i < 6; i++) herd[i] = SHOW.add({ m: 'cow', scale: 1.25, life: 12, pos: [-s * (x0 - 6 + i * 2.6 + rand() * 1.5), 0, z + (i % 3 - 1) * 3.6 + gauss()], yaw: s * PI / 2, ph: rand() * 6, hit: new Set(), upd: (a, dt) => {
      a.pos[0] += s * 25 * dt; a.pos[1] = Math.abs(Math.sin(a.t * 11 + a.ph)) * 0.24; a.rot = [Math.sin(a.t * 22 + a.ph) * 0.11, 0, 0]; if (s * a.pos[0] > x0 + 1) a.dead = true; a.hide = s * a.pos[0] < -x0; if (a.hide) return;
      if (rand() < 0.6) FX.kick(a.pos[0], a.pos[2], 1, { vx: s * 14, heavy: 1, sc: 1.4 });
      if (G.phase !== 'play') return;
      const b = FLD.ball; for (const f of fielderList()) if (!a.hit.has(f) && !f.cowHit && f.lift < 1 && vdistXZ(f.pos, a.pos) < 1.7) { a.hit.add(f); f.cowHit = true; const had = f.hasBall; damage(f, 14, 'hit', f.pos); knockback(f, [s * 0.9, 0, gauss() * 0.3], 7); f.stun = 1.5; f.task = null; if (had) { f.hasBall = false; b.state = 'loose'; b.holder = null; b.landed = true; b.vel = [s * 5, 4, gauss() * 2]; FLD.throwSel = null; G.timeScale = 1; UI.hideThrowSelect(); } if (!herd.shown) { herd.shown = 1; this.close(f, 1.1, { d: 5 }); } setTimeout(() => comic(vadd(f.pos, [0, 1.5, 0]), '哞——！', 't1'), 60); SFX.bonk(); FLD.predT = 0; assignDefense(false); }
      if (b.state === 'loose' && !b.locked && !a.kicked && b.pos[1] < 1.2 && vdistXZ(b.pos, a.pos) < 1.3) { a.kicked = true; b.vel = [s * 11, 5, gauss() * 4]; b.stopped = false; SFX.thud(); FLD.predT = 0; assignDefense(false); }
      for (const r of FLD.runners) if (!r.cow && r.state !== 'out' && r.state !== 'scored' && r.state === 'run' && vdistXZ(r.pl.pos, a.pos) < 1.5) { r.cow = true; r.delay = 1.0; damage(r.pl, 12, 'hit', r.pl.pos); r.pl.dizzy = 1.2; r.pl.setAnim('slip'); SFX.bonk(); }
    } });
  },
  farHit(g, b) { // home runs that hit something they shouldn't
    if (!b.hr) return;
    if (g.st === 0) { g.st = 1; g.w = g.t; g.from = vcopy(b.pos); g.T = 0.75; b.locked = true;
      if (g.k === 'ufo') { g.u = SHOW.add({ m: 'ufo', scale: 1.5, life: 5.5, small: true, pos: vadd(b.pos, [0, 26, -16]), upd: a => { a.yaw = a.t * 2.4; } }); g.uh = vadd(b.pos, [b.pos[0] * 0.12, 12, b.pos[2] * 0.12]); SFX.ufo(); } }
    const u = clamp((g.t - g.w) / g.T, 0, 1), blimpAt = () => ST.blimp ? ST.blimp.P(R.time)[0] : [0, 60, -180];
    if (g.st === 1 && !g.cam) { g.cam = 1; if (g.k === 'board') this.close({ pos: ST.scoreAt || [0, 26, -150] }, 2.7, { d: 50, h: -2, up: 0, slow: 0.85 }); else if (g.k === 'blimp') this.close({ get pos() { const h = ST.blimp && ST.blimp.hit; return h ? vadd(ST.blimp.P(h)[0], [0, 5 - (R.time - h) * 5, 0]) : blimpAt(); } }, 3.0, { d: 58, h: 4, up: 0, slow: 0.85 }); else this.close(g.u, 2.6, { d: 34, h: -4, up: -3, slow: 0.85 }); }
    if (g.st === 1) {
      const to = g.k === 'board' ? vadd(ST.scoreAt || [0, 26, -150], [clamp(g.from[0] * 0.2, -16, 16), 3, 1]) : g.k === 'blimp' ? blimpAt() : g.uh;
      if (g.k === 'ufo') { g.u.pos = vadd(vlerp(vadd(g.from, [0, 30, -30]), to, easeOut(u)), [0, 5, 0]); b.pos = vlerp(g.from, vadd(to, [0, -1, 0]), u); } else { b.pos = vlerp(g.from, to, u); b.pos[1] += Math.sin(u * PI) * 7; }
      if (u >= 1) { g.st = 2; g.w = g.t;
        if (g.k === 'board') { b.visible = false; ST.broken = 1 + Math.floor(rand() * 9999); ST.brokenAt = G.inning * 2 + G.half; ST.scoreMode = null; drawScoreboard(G); for (let i = 0; i < 70; i++) FX.emit({ x: to[0], y: to[1], z: to[2] + 1, vx: gauss() * 11, vy: rrange(-3, 14), vz: rrange(2, 16), life: rrange(0.8, 1.8), size: rrange(0.6, 1.5), r: [1, 0.3, 0.9][i % 3], g: [0.85, 0.8, 0.95][i % 3], b: [0.3, 1, 1][i % 3], grav: 14 }); FX.emit({ x: to[0], y: to[1], z: to[2] + 2, life: 0.4, size: 22, r: 1, g: 0.8, b: 0.4, soft: true }); FX.shake = 0.7; comic(to, '鏘啷——！！', 't3'); SFX.glass(); this.tell('大螢幕破了', `${G.batter.hero.name}的全壘打把計分板的大螢幕打爆了！修理費從薪水扣！`); }
        else if (g.k === 'blimp') { b.visible = false; if (ST.blimp) ST.blimp.hit = R.time; FX.shake = 0.4; comic(to, '噗——！', 't3'); SFX.balloon(); FX.emit({ x: to[0], y: to[1], z: to[2] + 4, life: 0.4, size: 18, r: 1, g: 0.8, b: 0.5, soft: true }); this.tell('飛船中彈', '全壘打打中了轉播飛船，飛船漏氣亂飛！'); }
        else { b.visible = false; SFX.zap(); comic(to, '嗶——', 't2'); const U = g.u; U.upd = (a, dt) => { a.yaw += dt * 9; a.v = (a.v || 0) + dt * 60; if (a.t > 1.6) { a.pos[1] += a.v * dt; a.pos[0] += a.v * dt * 0.8; } }; this.tell('外星人收走', '全壘打的球被路過的飛碟收走了！還是算全壘打！'); } } }
    if (g.k === 'ufo' && g.st >= 1 && g.t - g.w < 1.4) for (let i = 0; i < 3; i++) { const p = g.u.pos, k = rand(); FX.emit({ x: p[0] + gauss() * (0.5 + k * 1.6), y: p[1] - 1 - k * 9, z: p[2] + gauss() * (0.5 + k * 1.6), vy: 4, life: 0.4, size: 1.3, r: 0.6, g: 1, b: 0.75, a: 0.4, soft: true }); }
  },
  umpHit() { const U = G.ump; U.setAnim('ko'); U.dizzy = 2.2; G.umpDizzy = true; setTimeout(() => comic([0, 1.4, 2], '咚！', 't2'), 60); SFX.bonk(); this.tell('主審中彈', '擦棒球正中主審腦門！他現在看什麼都是兩顆。'); },
  // ---------- throws ----------
  throwCheck(f, recv, b) { // a relay that finds the back of somebody's head
    if (!this.roll(0.075, ['headshot'])) return; const A = b.thr.from, C = b.thr.to, d = vsub(C, A), L2 = d[0] * d[0] + d[2] * d[2]; let best = null, bd = this.force ? 14 : 4.2;
    for (const q of fielderList()) { if (q === f || q === recv || !ableFielder(q)) continue; const u = ((q.pos[0] - A[0]) * d[0] + (q.pos[2] - A[2]) * d[2]) / L2; if (u < 0.15 || u > 0.88) continue; const e = Math.hypot(A[0] + d[0] * u - q.pos[0], A[2] + d[2] * u - q.pos[2]); if (e < bd) { bd = e; best = { q, u }; } }
    if (!best) return; this.mark('headshot'); b.thr.gag = { f: best.q, u: best.u, by: f }; b.thr.to = vadd(A, vscale(vsub(vadd(best.q.pos, [0, 1.25, 0]), A), 1 / best.u)); // the ball really flies at him
  },
  headshot() { const b = FLD.ball, g = b.thr.gag, f = g.f; b.pos = vadd(f.pos, [0, 1.3, 0]); b.state = 'loose'; b.landed = true; b.vel = [gauss() * 3.5, 5, gauss() * 3.5]; b.error = true; const v = vnorm(vsub(b.thr.to, b.thr.from)); damage(f, 10, 'ball', b.pos); knockback(f, v, 3); f.stun = 1.4; f.task = null; this.close(f, 1.15); setTimeout(() => comic(vadd(f.pos, [0, 1.5, 0]), '叩！'), 60); SFX.bonk(); SHOW.say(f, '誰丟我？！', 1.4); this.tell('打到自己人', `${g.by.hero.name}的傳球正中隊友${f.hero.name}的後腦杓！`); FLD.predT = 0; assignDefense(false); },
  // ---------- fist fight at the bag ----------
  duel(r, f) {
    this.mark('duel'); r.fought = true; const c = vlerp(r.pl.pos, f.pos, 0.5), a = r.pl, pw = (a.st.pow - f.st.pow) * 0.04, runWins = rand() < clamp(0.5 + pw, 0.25, 0.75);
    const d = vnorm(vsub(f.pos, vadd(a.pos, [0.01, 0, 0]))); a.pos = vmad(c, d, -0.7); f.pos = vmad(c, d, 0.7); a.yaw = Math.atan2(d[0], d[2]); f.yaw = a.yaw + PI; UI.gag('壘包旁開打'); UI.say(`${a.hero.name}和${f.hero.name}在壘包旁打起來了！打贏的人說了算！`, 2);
    const T = this.cloud(c, 0.95), win = runWins ? a : f, lose = runWins ? f : a, side = [d[2], 0, -d[0]];
    a.setAnim('fist'); f.setAnim('fist');
    G.startScene({ name: 'duel', dur: 2.5, marks: [
      [0.05, () => { SHOW.say(a, '閃開！', 0.8); SHOW.say(f, '休想過去！', 0.8); }],
      [0.7, () => { a.sprite.visible = f.sprite.visible = false; T.hide = false; SFX.brawl(1.0); }],
      [1.75, () => { T.dead = true; a.sprite.visible = f.sprite.visible = true; win.setAnim('fist'); win.lift = 0; lose.setAnim('ko'); lose.dizzy = 1.5; lose.anim.t = 0.6; comic(vadd(c, [0, 1.2, 0]), '砰！！'); SFX.punch(); FX.shake = 0.4; SHOW.say(win, runWins ? '安全上壘！' : '出局！', 0.8); }],
    ], cam: vf => ({ eye: vadd(vmad(vmad(c, side, 4.6), d, -0.6), [0, 1.5, 0]), tgt: vadd(c, [0, 0.8, 0]), fov: vf(42, 36, 58), focus: [5, 20], snap: 9 }),
      end: () => { T.dead = true; a.sprite.visible = f.sprite.visible = true; G.setPhase('play'); const b = FLD.ball; damage(lose, 14, 'hit', lose.pos); damage(win, 5, 'hit', win.pos);
        if (runWins) { r.noTag = true; f.hasBall = false; f.stun = 1.5; f.task = null; if (b.holder === f) { b.state = 'loose'; b.holder = null; b.landed = true; b.vel = [d[0] * 4, 3, d[2] * 4]; } FLD.predT = 0; assignDefense(false); }
        else if (!r.pl.ko) recordOut(r, 'tag'); } });
  },
  cloud(c, s) { // the cartoon fight cloud: fists and boots poke out of it
    const T = SHOW.add({ m: 'dust', pos: vcopy(c), scale: s, life: 60, hide: true, upd: a => { const k = a.t * 13; a.yaw = a.t * 3; a.sq = [1 + 0.1 * Math.sin(k), 1 + 0.12 * Math.sin(k * 1.3 + 1)]; } });
    for (let i = 0; i < 11; i++) SHOW.add({ m: i % 3 === 2 ? 'boot' : i % 3 ? 'fist' : 'star', life: 60, pos: vcopy(c), scale: s * (i % 3 ? 1.15 : 1.5), upd: a => { if (T.dead) { a.dead = true; return; } a.hide = T.hide; const k = Math.floor(a.t * 7 + i * 0.37), q = makeRng(k * 31 + i * 7), an = q() * TAU, h = 0.35 + q() * 0.9, u = (a.t * 7 + i * 0.37) % 1, r = (0.95 + 0.62 * Math.sin(u * PI)) * s; a.pos = [c[0] + Math.sin(an) * r, c[1] + h * s, c[2] + Math.cos(an) * r]; a.yaw = an; } });
    return T;
  },
  // ---------- bench-clearing brawl ----------
  brawl(B, done) {
    this.mark('brawl'); const D = G.fld, T = G.bat, P = D.pos.P, c = [0, 0, -9.5], A = fielderList().slice(0, 8), O = [B].concat(G.mates(T, B, 6)), S0 = 1.9, cl = this.cloud(c, 1.9), keep = new Map();
    FLD.ball.state = 'none'; for (const p of A) { p.lift = 0; p.stun = 0; keep.set(p, vcopy(p.pos)); }
    const talk = [['你故意的吧？！', '手滑啦～'], ['痛死了！道歉！', '是你自己太大隻'], ['有種過來！', '來啊怕你喔'], ['我忍你很久了！', '啊你是能怎樣？']][Math.floor(rand() * 4)], run = (p, i, n, s) => { const a = (s < 0 ? PI : 0) + (i / n - 0.5) * 2.4; p.to = [c[0] + Math.cos(a) * 1.1, 0, c[2] + Math.sin(a) * 1.1]; p.setAnim('run'); };
    const hurt = () => { if (hurt.done) return; hurt.done = true; const hit = (l, n) => { l = l.filter(p => !p.ko).sort(() => rand() - 0.5).slice(0, n); for (const p of l) damage(p, Math.round(rrange(9, 24)), 'hit', p.pos); }; hit(A, 4); hit(O, 4); };
    let shot = 0; const S = { name: 'brawl', dur: 6.4, hint: '點一下跳過', marks: [
      [0, () => { B.setAnim('fist'); SHOW.say(B, talk[0], 1.3); if (P) P.setAnim('pstand'); MUSIC.play('gag'); }],
      [1.3, () => { shot = 1; if (P && !P.ko) { SHOW.say(P, talk[1], 1.2); P.setAnim('cheer'); } }],
      [2.5, () => { shot = 2; UI.gag('全員開打！！'); UI.say(`觸身球引發大亂鬥！${T.meta.name}和${D.meta.name}的板凳全部清空！`, 2); SFX.crowdRoar(2); crowdReact('E', 1.4, 5, 1.4); O.forEach((p, i) => { if (p !== B) p.pos = [(T.meta.id === 'E' ? -1 : 1) * (9 + i * 0.8), 0, -6 + i]; p.sprite.visible = true; run(p, i, O.length, T.meta.id === 'E' ? -1 : 1); }); A.forEach((p, i) => { const d = vsub(p.pos, c), l = Math.hypot(d[0], d[2]); if (l > 11) p.pos = [c[0] + d[0] / l * 11, 0, c[2] + d[2] / l * 11]; run(p, i, A.length, T.meta.id === 'E' ? 1 : -1); }); }],
      [3.35, () => { cl.hide = false; for (const p of A.concat(O)) { p.sprite.visible = false; p.to = null; } SFX.brawl(2.0); }],
      ...[3.5, 3.85, 4.2, 4.55, 4.9].map((t, i) => [t, () => { comic([c[0] + gauss() * 1.6, rrange(1, 2.8), c[2]], ['砰！', '啪！', '咚！', '哎喲！', '磅！！'][i], i === 4 ? 't2' : 't1'); FX.shake = Math.max(FX.shake, 0.25); FX.kick(c[0], c[2], 8, { ring: 4 }); }]),
      [5.3, () => { cl.dead = true; SFX.punch(); FX.shake = 0.6; FX.kick(c[0], c[2], 26, { ring: 5 }); comic([0, 1.6, c[2]], '轟！！', 't3'); const all = A.concat(O); all.forEach((p, i) => { const a = i / all.length * TAU, r = 2.4 + (i % 3) * 0.9; p.pos = [c[0] + Math.cos(a) * r, 0, c[2] + Math.sin(a) * r * 0.8]; p.yaw = rand() * TAU; p.sprite.visible = true; p.setAnim('ko'); p.anim.t = 0.5; p.dizzy = 1.6; p.lift = 0.6; p.liftV = 3 + rand() * 2; }); hurt(); }],
    ], upd(t, dt) { for (const p of A.concat(O)) if (p.to) { const d = vsub(p.to, p.pos), l = Math.hypot(d[0], d[2]); if (l > 0.1) { const k = Math.min(1, 13 * dt / l); p.pos = [p.pos[0] + d[0] * k, 0, p.pos[2] + d[2] * k]; p.yaw = Math.atan2(d[0], d[2]); } } },
      cam(vf) { if (shot === 0) { const s = B.hero.bats === 'L' ? -1 : 1; return { eye: [B.pos[0] + s * 1.7, 1.15, B.pos[2] - 2.6], tgt: [B.pos[0], 0.95, B.pos[2]], fov: vf(40, 34, 56), focus: [4, 20], snap: 9 }; } if (shot === 1 && P) return { eye: [1.2, 1.2, -14.7], tgt: [0, 1.15, -18.3], fov: vf(40, 34, 56), focus: [4, 30], snap: 9 }; return { eye: [0.5, 3.6, 0.4], tgt: [0, 1.0, c[2] - 0.4], fov: vf(58, 48, 68), focus: [10, 40], snap: 9 }; },
      end() { cl.dead = true; for (const p of A.concat(O)) { p.to = null; p.sprite.visible = true; p.lift = 0; p.liftV = 0; p.dizzy = 0; } hurt(); for (const p of A) if (!p.ko) p.setAnim('ready'); G.hideIdleBatters(); placeDefense(); MUSIC.play(G.song()); G.setPhase('result'); G.nextDelay = 1; G.resultKind = 'batter'; done(); if (!G.over) G.subsAfterPlay(); } };
    G.startScene(S);
  },
  // ---------- called third strike: he does not agree ----------
  argue(B) {
    this.mark('argue'); const U = G.ump, s = B.hero.bats === 'L' ? 1 : -1, wins = rand() < 0.3; U.pos = [0.55 * -s, 0, 0.6]; U.yaw = s * PI / 2; B.pos = [s * 0.75, 0, 0.6]; B.yaw = -s * PI / 2;
    G.startScene({ name: 'argue', dur: 3.7, hint: '點一下跳過', marks: [
      [0, () => { B.setAnim('fist'); U.setAnim('stand'); SHOW.say(B, ['那是好球？！', '你眼睛長哪裡！', '阿嬤都看得比你準！'][Math.floor(rand() * 3)], 1.4); SFX.gag(); }],
      [1.45, () => { U.setAnim('umpK'); SHOW.say(U, ['我說是就是！', '再吵算你四振！', '……你說什麼？'][Math.floor(rand() * 3)], 1.2); }],
      [2.3, () => { const [w, l] = wins ? [B, U] : [U, B]; comic([0, 1.2, 0.5], '磅！！'); SFX.punch(); FX.shake = 0.5; FX.burst([0, 1.1, 0.5], [1, 0.9, 0.5], 22, 6); l.setAnim('ko'); l.anim.t = 0.2; l.dizzy = 1.4; if (wins) { G.umpDizzy = true; U.flyVel = [-s * 5, 0, 0]; U.lift = 0.05; U.liftV = 4; UI.gag('打倒主審'); UI.say(`${B.hero.name}一拳打倒主審！三振照算，但主審頭昏了！`, 2); } else { B.flyVel = [s * 7, 0, 0]; B.lift = 0.05; B.liftV = 6; B.stun = 0; damage(B, 15, 'hit', B.pos); UI.gag('主審最大'); UI.say(`${B.hero.name}抗議好球帶，被主審一拳打飛！`, 2); } }],
    ], upd(t, dt) { if (U.lift > 0) { U.liftV -= 18 * dt; U.lift = Math.max(0, U.lift + U.liftV * dt); U.pos[0] += -s * 3 * dt; } },
      cam: vf => ({ eye: [0.1, 1.25, -3.9], tgt: [0, 0.95, 0.6], fov: vf(44, 38, 60), focus: [5, 20], snap: 9 }),
      end() { U.lift = 0; U.dizzy = 0; B.lift = 0; G.toResult(0.5); } });
  },
  // ---------- the pitcher grabs the wrong thing ----------
  junk(p) { p.junk = this.pick(['melon', 'bun', 'bomb', 'chicken', 'clock']); p.special = null; const P = G.fld.pos.P; SHOW.say(P, { melon: '咦？這是西瓜？', bun: '啊，我的點心！', bomb: '……這不是球', chicken: '咕咕咕？', clock: '嗯？鬧鐘？' }[p.junk], 1.5); SFX.gag(); },
  junkDone(hit) {
    const p = G.pitch, k = p.junk, B = G.batter, C = G.fld.pos.C, b = FLD.ball, pos = hit ? [0, 0.95, -0.4] : [0, 0.8, 0.7], nm = B.hero.name, P = G.fld.pos.P; b.state = 'none'; b.visible = false; if (G.swing) G.swing.done = true;
    const boom = (q, who, dmg) => { FX.emit({ x: q[0], y: q[1], z: q[2], life: 0.3, size: 5, r: 1, g: 0.75, b: 0.3, soft: true }); for (let i = 0; i < 26; i++) FX.emit({ x: q[0], y: q[1], z: q[2], vx: gauss() * 2.4, vy: rrange(0.5, 4), vz: gauss() * 2.4, life: rrange(0.7, 1.5), size: rrange(0.6, 1.3), grow: 0.9, r: 0.3, g: 0.28, b: 0.32, a: 0.8, drag: 1.6, soft: true, dust: true, fa: true }); FX.shake = 0.7; POST.flash = 0.4; POST.flashCol = [1, 0.85, 0.5]; comic(q, '轟！！', 't3'); SFX.bomb(); if (who && !who.ko) { damage(who, dmg, 'fire', who.pos); if (!who.ko) { who.sootT = 2.6; who.setAnim('hurt'); who.dizzy = 1.6; } } };
    const fly = (m, n, sp) => { for (let i = 0; i < n; i++) { const v = [gauss() * sp, rrange(2, 6), gauss() * sp - (hit ? 3 : 0)]; SHOW.add({ m, scale: 1, small: true, pos: vcopy(pos), life: 1.7, yaw: rand() * TAU, upd: (a, d) => { v[1] -= 12 * d; a.pos = vadd(a.pos, vscale(v, d)); if (a.pos[1] < 0.03) { a.pos[1] = 0.03; v[0] = v[1] = v[2] = 0; } else a.rot = [a.t * 9, 0, a.t * 7]; } }); } };
    if (k === 'melon') { fly('slice', hit ? 9 : 4, 2.6); FX.burst(pos, [1, 0.28, 0.32], 40, 6, 0.11); SFX.splat(); comic(pos, hit ? '啪嚓！' : '噗嘰！'); this.tell('丟成西瓜了', hit ? `${nm}把西瓜打爆了！全場都有得吃，這球不算！` : '投手丟的是西瓜！捕手被噴得滿臉都是，這球不算！'); }
    else if (k === 'bun') { if (hit) { FX.burst(pos, [1, 0.95, 0.85], 26, 4, 0.1); SFX.splat(); comic(pos, '啪！'); this.tell('丟成肉包了', `${nm}把肉包打成肉餡！好浪費，這球不算！`); } else { const h = Math.min(B.maxHp - B.hp, 25); B.hp += h; B.setAnim('cheer'); SHOW.say(B, '好吃！再來一顆！', 1.7); if (h) FX.text3d(vadd(B.pos, [0, 1.9, 0]), '+' + h, '#8affa0', true); SFX.munch(); UI.updateHud(); this.tell('丟成肉包了', `投手把點心丟出來，${nm}張嘴吃掉了！${h ? `體力恢復 ${h} 點，` : ''}這球不算！`); } }
    else if (k === 'bomb') { if (hit) { boom(pos, B, 18); this.tell('丟成炸彈了', `${nm}一棒打爆炸彈，全身焦黑！這球不算！`); } else { boom([0, 0.9, 1], C, 18); this.tell('丟成炸彈了', `炸彈在捕手${C ? C.hero.name : ''}的手套裡爆炸了！這球不算！`); } }
    else if (k === 'chicken') { const q = SHOW.add({ m: a => (a.t * 12 | 0) % 2 ? 'chicken' : 'chicken2', small: true, pos: [pos[0], 0.4, pos[2]], life: 4.5, scale: 1.1, upd: (a, d) => { a.pos[0] += Math.sin(a.t * 2.2) * 2.6 * d + 1.4 * d; a.pos[2] -= 3.4 * d; a.pos[1] = Math.abs(Math.sin(a.t * 8)) * 0.7 * Math.max(0.2, 1 - a.t * 0.3); a.yaw = PI + Math.sin(a.t * 3) * 0.7; } }); for (let i = 0; i < 16; i++) FX.emit({ x: pos[0], y: pos[1], z: pos[2], vx: gauss() * 2, vy: rrange(0, 3), vz: gauss() * 2, life: rrange(0.9, 1.8), size: 0.09, r: 1, g: 0.99, b: 0.94, grav: 1.4, drag: 2 }); SFX.chicken(); SHOW.say(q, '咕咕咕——！', 1.5); this.tell('丟成雞了', '投手丟出一隻雞！雞氣得到處亂跑，這球不算！'); }
    else { fly('clock', 1, 1.2); SFX.alarm(); comic(pos, '鈴鈴鈴鈴！'); SHOW.say(B, '上班要遲到了！', 1.6); this.tell('丟成鬧鐘了', '鬧鐘在本壘板上大響特響！這球不算！'); }
    if (P && !P.ko) P.setAnim('stand'); G.gauge(G.bat, 6); G.toNextPitch(2.1);
  },
  // ---------- between pitches ----------
  returnThrow() { // the catcher's lob back lands on the pitcher's head
    const C = G.fld.pos.C, P = G.fld.pos.P; if (!C || !P || C.ko || P.ko) return; this.mark('lob'); G.nextDelay += 1.9; const a0 = [0, 1.2, 0.7], T = 0.95; C.setAnim('throw'); P.yaw = PI * 0.8; P.setAnim('stand');
    const b = FLD.ball; b.state = 'gag'; b.visible = true; SHOW.add({ m: null, pos: a0, life: T, upd: a => { const u = Math.min(1, a.t / T), to = [P.pos[0], 1.55, P.pos[2]]; b.pos = vlerp(a0, to, u); b.pos[1] += Math.sin(u * PI) * 4; }, end: () => { if (!G || P.ko) return; b.state = 'none'; b.pos = [0, -9, 0]; damage(P, 8, 'ball', P.pos); if (!P.ko) { P.setAnim('hurt'); P.dizzy = 1.2; } comic(vadd(P.pos, [0, 1.6, 0]), '叩！'); SFX.bonk(); SHOW.say(P, '我在想事情啦！', 1.3); GAG.tell('回傳打到頭', `捕手回傳球，正中發呆的${P.hero.name}頭頂！`); } });
  },
  poop(B) { // supposedly lucky
    this.mark('poop'); G.aiPitchT += 2.6; const L = B.hero.bats === 'L' ? 1 : -1; SFX.squawk();
    SHOW.add({ m: a => (a.t * 9 | 0) % 2 ? 'bird' : 'bird2', small: true, scale: 1.1, life: 2.2, pos: [B.pos[0] - 7, 3, B.pos[2] - 0.6], yaw: PI / 2, upd: (a, d) => { a.pos[0] += 7 * d; } });
    SHOW.add({ m: 'poop', small: true, scale: 1, life: 2.5, pos: [B.pos[0], 3, B.pos[2] - 0.05], hide: true, upd: a => { a.hide = a.t < 1; const top = 1.36 * (B.sprite.scale || 1); if (!a.hide) { a.pos = [B.pos[0], Math.max(top, 3 - (a.t - 1) * (a.t - 1) * 14), B.pos[2]]; if (a.pos[1] <= top && !a.on) { a.on = 1; a.sq = [1.5, 0.6]; if (!G || G.batter !== B || B.ko) return; B.awake = true; SFX.splat(); comic([B.pos[0], top, B.pos[2]], '啪嘰', 't1'); SHOW.say(B, '……', 1.4); GAG.tell('天降好運', `鳥屎掉在${B.hero.name}頭上！聽說會走運，這個打席打擊力上升！`); FX.awaken(B); } } } });
  },
  slippers() { // the visitors' end does not take the strikeout well
    const P = G.fld.pos.P; if (!P || P.ko) return; this.mark('slippers'); G.nextDelay += 2.0; const s = G.bat.meta.id === 'E' ? -1 : 1; SFX.boo(); this.tell('觀眾丟東西', `${G.bat.meta.name}的球迷氣得把拖鞋和罐子丟進場！`); let hit = 0;
    for (let i = 0; i < 16; i++) { const from = [s * rrange(26, 34), rrange(5, 9), rrange(-22, -4)], to = [P.pos[0] + gauss() * (i % 4 ? 2.6 : 0.2), 0.05, P.pos[2] + gauss() * (i % 4 ? 2.6 : 0.2)], T = rrange(0.9, 1.3), t0 = i * 0.07; SHOW.add({ m: i % 3 ? 'slipper' : 'can', small: true, scale: 1.7, life: T + t0 + 2, pos: from, hide: true, upd: a => { const u = (a.t - t0) / T; a.hide = u < 0; if (u < 0) return; const v = Math.min(1, u); a.pos = vlerp(from, to, v); a.pos[1] += Math.sin(v * PI) * 4; a.rot = v < 1 ? [a.t * 11, a.t * 7, 0] : null; if (i % 4 === 0 && v > 0.9 && !a.done) { a.done = 1; if (!P.ko && G && hit++ < 2) { damage(P, 6, 'hit', P.pos); if (!P.ko) { P.setAnim('hurt'); P.dizzy = 1; } comic(vadd(P.pos, [0, 1.5, 0]), '啪！', 't1'); SFX.slap(); } } } }); }
  },
  invader() { // somebody wanders across the diamond, chased by security
    this.mark('invader'); const s = rand() < 0.5 ? 1 : -1, k = Math.floor(rand() * 5), [fig, line, cry, cap] = [[2, '廁所在哪裡？', '阿公！回來！', '迷路的阿公闖進球場找廁所！'], [5, '簽名！我要簽名！', '抓住那隻熊貓！', '狂熱球迷闖進球場，保全在後面追！'], [6, '我兒子在哪？', '大姐！妳兒子不在這！', '阿姨衝進球場找兒子！'], [8, '啊哈哈哈哈！', '衣服穿好！', '喝醉的維京人在場上狂奔！'], [11, '蜂蜜……', '不要餵食！', '一隻熊慢跑經過內野！']][k];
    G.delayPitch = 2.2; const z = -12.5, x0 = 27, v = 8.6, mk = (f, off, sp, w) => SHOW.add({ m: a => `fan:${f}:${(a.t * 7 | 0) % 2 ? 2 : 3}`, scale: 1.12, life: 14, pos: [-s * (x0 + off), 0, z + w], yaw: s * PI / 2, upd: (a, d) => { a.pos[0] += s * sp * d; a.pos[2] = z + w + Math.sin(a.t * 1.6) * 1.2; a.pos[1] = Math.abs(Math.sin(a.t * 9)) * 0.14; a.hide = s * a.pos[0] < -x0; if (s * a.pos[0] > x0) a.dead = true; if (!a.hide && rand() < 0.3) FX.kick(a.pos[0], a.pos[2], 1, { vx: s * 6 }); } });
    const A = mk(fig, 0, v, 0), Q = mk(12, 4, v * 1.04, 0.5); mk(12, 6, v * 1.02, -0.6); setTimeout(() => { if (G && !A.dead) SHOW.say(A, line, 2); }, 1700); setTimeout(() => { if (G && !Q.dead) SHOW.say(Q, cry, 2); }, 2700); this.tell('閒雜人等闖入', cap, 1);
  },
};
