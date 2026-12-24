// ===== tactics.js : the finer points of the game: counting, the duel of pitcher and batter, leads and pick-offs, bunts, the manager =====
const tally = (p, k, n = 1) => { if (p) p[k] = (p[k] || 0) + n; };
// how far outside the strike zone a pitch crossed the plate: 0 = a strike, 1 = nowhere near
function offZone(plate) {
  const dx = Math.max(0, Math.abs(plate[0]) - ZONE.x), dy = Math.max(0, plate[1] - ZONE.top, ZONE.bot - plate[1]);
  return clamp((Math.hypot(dx / 0.42, dy / 0.46) - 0.08) / 0.92, 0, 1);
}
const TAC = {
  // ---------------- the scorer ----------------
  // the batter is on first only because they went for somebody else
  fielderChoice(br) {
    if (br.base > 1 || !FLD.outsThisPlay || FLD.ball.caughtFly) return false;
    return FLD.runners.some(r => !r.isBatter && r.state === 'out' && (r.outHow === 'force' || (r.outHow === 'tag' && (FLD.ball.fieldAt || 99) < 36 * MTR)));
  },
  // out, but the team is better off: 'fly' = a run came in after the catch, 'bunt' = the runners moved up
  sacrifice(G, br) {
    if (G.outs >= 3 || FLD.outsThisPlay !== 1) return null;
    if (FLD.ball.caughtFly) return G.playRuns.length ? 'fly' : null;
    return G.contact && G.contact.bunt && FLD.runners.some(r => !r.isBatter && r.state !== 'out' && (r.state === 'scored' || r.base > (r.startBase || 0))) ? 'bunt' : null;
  },
};

// ---------------- the batter gets used to what he sees ----------------
// one count per kind of pitch, 0..3: every pitch of a kind sharpens his eye for it, every other kind blurs it again. A new pitcher starts from nothing
Object.assign(TAC, {
  eyes(B) { const P = G.fld.pos.P; if (!B.eyes || B.eyes.p !== P) B.eyes = { p: P, v: {}, last: null }; return B.eyes; },
  eye(B, type) { return this.eyes(B).v[type] || 0; },
  atBat(B) { const E = this.eyes(B); for (const k in E.v) E.v[k] *= 0.5; E.last = null; }, // half forgotten since his last time up
  seen(B, p) {
    if (!B || p.special || p.junk || p.love || !p.type) return;
    const E = this.eyes(B), L = E.last, at = pitchPlate(p), was = E.v[p.type] || 0;
    const twin = L && L.type === p.type && Math.hypot(L.at[0] - at[0], L.at[1] - at[1]) < 0.2 && Math.abs(L.B[0] - p.B[0]) + Math.abs(L.B[1] - p.B[1]) < 0.35; // the very same ball again
    for (const k in E.v) if (k !== p.type) E.v[k] = Math.max(0, E.v[k] - 0.4);
    E.v[p.type] = Math.min(3, was + (twin ? 1.5 : 1)); E.last = { type: p.type, at, B: p.B, kmh: p.kmh };
    if (was < 2.5 && E.v[p.type] >= 2.5 && G.isUserDefense()) UI.say(`${B.hero.name}已經看穿你的${PITCH_TYPES[p.type].name}了，快換別種球！`, 1);
  },
  // how much better (or worse) he times this pitch: [spread of his timing, how far he is out in front]
  read(B, p) {
    if (p.special || !p.type) return [1, 0];
    const L = this.eyes(B).last, dv = L ? L.kmh - p.kmh : 0, gap = Math.max(0, Math.abs(dv) - 12); // a big change of speed upsets him
    return [(1 - 0.12 * this.eye(B, p.type)) * (1 + Math.min(0.32, gap * 0.013)), -Math.sign(dv) * Math.min(0.014, gap * 0.0006)];
  },

  // ---------------- the ball gets away from the catcher ----------------
  wildChance(p, plate) {
    if (p.special || p.love || p.junk || p.slowmo) return 0;
    const C = G.fld.pos.C; if (!C || C.ko) return 0.4;
    if (C.hero.passive.id === 'plateGuard') return 0;
    const out = Math.max((0.16 - plate[1]) / 0.12, (Math.abs(plate[0]) - 0.42) / 0.3, (plate[1] - 1.25) / 0.4, 0), bend = Math.max(0, Math.abs(p.B[0]) * 0.5 + Math.abs(p.B[1]) * 0.6 - 0.6);
    return clamp((0.008 + 0.24 * Math.min(1.3, out) + 0.07 * bend) * (1.7 - this.glove(C) * 0.09), 0, 0.45);
  },
  // does it matter if it does? men on base, or a third strike with first base open (or two out)
  wildMatters(k3) { const on = k => FLD.runners.some(r => r.base === k && r.state !== 'out' && r.state !== 'scored'); return on(1) || on(2) || on(3) || k3 && this.mayRun(); },
  mayRun() { return G.outs === 2 || !FLD.runners.some(r => r.base === 1 && r.state !== 'out' && r.state !== 'scored'); },

  // ---------------- on the bases ----------------
  // metres off the bag. He goes a step further when he means to run, or wants the pitcher to think so
  leadOf(r) { return (r.base === 3 ? 2.5 : 2.5 + r.pl.st.spd * 0.09 + (r.stealing || r.bluff ? 0.9 : 0)) * MTR; },
  leads(dt, more = 0) {
    for (const r of FLD.runners) {
      if (r.state !== 'base' || r.jog || r.pl.ko) continue;
      const d = this.leadOf(r) + more * MTR - r.s; if (Math.abs(d) > 0.004) r.s += clamp(d, -2.4 * MTR * dt, (more > 1 ? 4 : 3) * MTR * dt);
      r.pl.pos = runnerPos(r); faceToward(r.pl, FIELD.rubber); if (!r.pl.doing) r.pl.setAnim(r.s > 0.2 * MTR ? 'lead' : 'stand');
    }
  },
  // a team-mate is standing on (or going back to) the bag in front of him
  ahead: r => FLD.runners.find(o => o !== r && o.state !== 'out' && o.state !== 'scored' && o.base === r.base + 1 && (o.dir <= 0 || o.mustReturn)),
  send(r) { r.dir = 1; r.tgt = r.base + 1; r.state = 'run'; r.wait = null; r.cmd = null; r.userHold = false; r.tagUp = false; const o = this.ahead(r); if (o && !o.mustReturn) this.send(o); },
  // two men never share a bag: with the force on everybody goes; otherwise the one behind turns round while he can, or the one in front has to leave
  traffic() {
    const b = FLD.ball, down = b.landed && !FLD.catchFly || b.fieldAt !== undefined && !b.caughtFly; if (!down && !FLD.catchFly) return; // while it is in the air they wait and see
    for (const r of FLD.runners) { if (r.state === 'out' || r.state === 'scored' || r.mustReturn) continue; if (r.forced && down && r.dir <= 0 && (!G.stealPlay || G.wild)) this.send(r); }
    for (const r of FLD.runners) {
      if (r.state !== 'run' || r.dir <= 0 || r.mustReturn) continue; const o = this.ahead(r); if (!o) continue;
      if (o.mustReturn || !r.forced && r.s < SEG * 0.55) { if (r.isBatter && r.base === 0) continue; r.dir = -1; r.tgt = r.base; r.goExtra = false; } else this.send(o);
    }
  },
  // last resort, when the play is over: the one in front keeps the bag if the one behind him still has his own
  sortOut() {
    const L = FLD.runners.slice().sort((x, y) => y.base - x.base || (y.startBase || 0) - (x.startBase || 0));
    for (let i = 1; i < L.length; i++) if (L[i].base >= L[i - 1].base) { if (L[i - 1].base > 1) L[i].base = L[i - 1].base - 1; else L[i - 1].base++; }
    for (const r of L) if (r.base < 1) r.base = 1;
  },
  // he thinks he can make it: enough time before the ball gets there
  tryAdvance(r, margin) {
    if (r.state === 'out' || r.state === 'scored' || r.dir > 0 && !r.mustReturn || this.ahead(r)) return false;
    if ((SEG - r.s) / r.pl.runSpeed + turnT(r) + margin > defenseTimeTo((r.base + 1) % 4)) return false;
    r.mustReturn = false; r.dir = 1; r.tgt = r.base + 1; r.state = 'run'; r.wait = null; r.turn = true; return true;
  },
  // seconds the runner has to spare against the catcher's throw, on an average pitch
  stealMargin(r) {
    const P = G.fld.pos.P, C = G.fld.pos.C, to = r.base + 1, sp = r.pl.runSpeed; if (!P) return 1;
    const kmh = (P.st.velo || 128) * 0.9 * (P.aged ? 0.78 : 1), wind = (P.hero.delivery && P.hero.delivery.type === 'tornado' ? 1.25 : 1.05) * PITCH_REL_T, fly = MZ / kmh2sim(kmh);
    if (to === 4) return wind + fly + 0.15 - (SEG - 2.5 * MTR) / sp;
    const bp = basePos(to), th = C && !C.ko ? vdistXZ([0, 0, 1], bp) / C.throwSpeed : 1.9; return wind + fly + 0.12 + th - (SEG - this.leadOf(Object.assign({}, r, { stealing: true }))) / sp;
  },
  stealOdds(r) { return clamp(0.68 + this.stealMargin(r) * 2.2, 0.03, 0.96); },
  // runners of the computer's team make up their minds at the start of every pitch
  plan(G) {
    for (const r of FLD.runners) {
      r.plan = null; r.bluff = false; if (r.state !== 'base' || r.base >= 3 || r.stealing || FLD.runners.some(o => o.base === r.base + 1)) continue;
      const odds = this.stealOdds(r), late = G.fld.runs - G.bat.runs, want = G.outs === 2 ? 0.8 : 1; if (late > 3) continue;
      const go = rand() < clamp((odds - 0.55) * 0.34, 0, 0.13) * want, bluff = !go && odds > 0.4 && rand() < 0.09;
      if (go || bluff) r.plan = { go, t: rrange(0.25, 2) };
    }
  },
  planTick(dt) {
    for (const r of FLD.runners) if (r.plan && (r.plan.t -= dt) <= 0) { if (r.plan.go) r.stealing = true; else r.bluff = true; r.plan = null; if (!G.autoAll) EMO.show(r.pl, 'sweat', 1.6); }
  },
  // the computer's pitcher keeps an eye on them: now and then he throws over, more often when somebody has been leaning for a while
  watch(dt) {
    const g = G; if (g.phaseT <= dt + 1e-6) { g.look = { t: rrange(0.35, 0.9), n: 0 }; }
    for (const r of FLD.runners) r.leanT = r.stealing ? (r.leanT || 0) + dt : 0;
    const L = g.look; if (!L || (L.t -= dt) > 0 || L.n++) return false; if ((g.picks || 0) >= 2 || g.batter.ko) return false;
    const k = { easy: 0.5, normal: 1, hard: 1.5 }[g.diffName] || 1;
    for (const r of FLD.runners.slice().sort((a, b) => b.base - a.base)) { if (r.state !== 'base' || r.base === 3 || r.s < 1.5 * MTR) continue; const p = ((r.pl.st.spd >= 8 ? 0.05 : 0.02) + (r.stealing ? 0.22 * Math.min(1, r.leanT / 0.7) : 0)) * k; if (rand() < p) return g.pickoff(r); }
    return false;
  },
});

Object.assign(TAC, {
  // the pick-off, moment by moment: he turns and throws, the runner sees it and dives back
  pickTick(dt) {
    const K = FLD.pick, r = K.r, P = FLD.fielders.P, b = FLD.ball; K.t += dt;
    if (!K.gone && K.t >= K.back && r.state !== 'out') { K.gone = true; r.mustReturn = true; r.dir = -1; r.state = 'run'; r.diveBack = true; }
    if (!K.thrown && P) {
      const bp = basePos(r.base); P.yaw = Math.atan2(bp[0] - P.pos[0], bp[2] - P.pos[2]);
      if (K.t >= 0.24) { // timed so that the man covering the bag is there
        K.thrown = true; const rc = receiverFor(r.base); if (!rc) { FLD.settle = true; return; } rc.task = { k: 'recv', base: r.base }; throwTo(P, rc, r.base);
        const need = vdistXZ(rc.pos, bp) / rc.runSpeed - 0.15; if (b.thr && b.thr.T < need) b.thr.T = need;
      }
    }
    if (b.state === 'loose' && !K.wild) { K.wild = true; for (const q of FLD.runners.slice().sort((x, y) => y.base - x.base)) this.tryAdvance(q, 0.3); } // it got away
  },
  // steals, wild pitches, pick-offs: what came of it
  baseResult(G, kind) {
    const names = l => l.map(r => r.pl.hero.name).join('、'), live = r => r.state !== 'out', st = FLD.runners.filter(r => r.stealStart), W = G.wild;
    if (kind === 'pick') {
      const r = FLD.pick && FLD.pick.r; if (!r) return;
      if (r.state === 'out') { tally(r.pl, 'sPO'); G.gauge(G.fld, 8); UI.flashCall('牽制出局！', '', 'out'); UI.say(`${G.fld.pos.P ? G.fld.pos.P.hero.name : '投手'}牽制成功！${r.pl.hero.name}離壘太遠，被抓個正著！`, 2); if (!r.pl.ko) react(r.pl, 'out', { force: 1 }); }
      else UI.say(FLD.pick.wild ? '牽制暴傳！跑者往前跑！' : `${r.pl.hero.name}撲回壘包，安全。`, 0);
      return;
    }
    if (W) {
      const br = FLD.runners.find(r => r.isBatter), up = FLD.runners.filter(r => !r.isBatter && live(r) && (r.state === 'scored' || r.base > r.startBase));
      if (br && live(br)) { UI.flashCall('不死三振！', '', 'hit'); UI.say(`不死三振！${br.pl.hero.name}被三振還是跑上了一壘。`, 2); }
      else if (up.length) UI.say(`${names(up)}趁機推進。` + (G.playRuns.length ? `比數 ${G.scoreLine()}` : ''), 1);
      return;
    }
    const ok = st.filter(live), no = st.filter(r => !live(r)); for (const r of ok) tally(r.pl, 'sSB'); for (const r of no) tally(r.pl, 'sCS');
    if (no.length) { UI.flashCall('盜壘失敗！', '', 'out'); UI.say(`盜壘失敗！捕手一傳刺殺${names(no)}。`, 1); } else if (ok.length) { UI.flashCall('盜壘成功！', '', 'hit'); UI.say(`盜壘成功！${names(ok)}的腳程太快了。`, 1); G.gauge(G.bat, 6); }
  },
  // the third pick-off that gets nobody: every runner moves up
  balk(G) {
    G.picks = 0; UI.flashCall('投手犯規！', '', 'ball', '第三次牽制沒抓到人'); UI.say('第三次牽制還是沒抓到人，判投手犯規，跑者全部進一個壘。', 2);
    for (const r of FLD.runners.slice().sort((x, y) => y.base - x.base)) { if (r.base === 3) G.forceScore(r); else { r.base++; r.jog = 1; r.pl.setAnim('trot'); } }
    FLD.runners = FLD.runners.filter(r => r.state !== 'scored');
  },
});

// ---------------- the bunt ----------------
Object.assign(TAC, {
  // the batter turns to face the pitcher, and gets the bat to where the ball is going to be
  square(pl, dt) {
    const T = G.teams[pl.side], on = T && T.bunt && pl === G.batter && G.half === pl.side && ['pre', 'windup', 'flight', 'play'].includes(G.phase) && (pl.anim.k === 'bat' || pl.anim.k === 'bunt');
    pl.buntK = clamp((pl.buntK || 0) + (on ? dt : -dt) / 0.24, 0, 1); const y = G.phase === 'flight' && G.pitch ? clamp(pitchPlate(G.pitch)[1] / (pl.sprite.scale || 1), 0.52, 0.76) : 0.62;
    pl.buntY = pl.buntY === undefined ? y : lerp(pl.buntY, y, 1 - Math.exp(-dt * 14));
  },
  // the ball off a bunt: dead near the line if he meets it well, popped up or foul if not. [speed, launch, direction]
  buntBall(C, side) {
    const q = C.q * (1 - 0.45 * offZone(C.plate)), st = C.ctx.B.st;
    return [lerp(17, 8.4, q) + gauss() * 0.8, lerp(26, -15, Math.pow(q, 0.8)) + gauss() * 6, side * 35 + gauss() * (4 + (10 - st.con) * 0.5 + (1 - q) * 26)];
  },
  // the computer's manager: move the runner over, squeeze him in, or a fast man tries his luck
  wantBunt() {
    const g = G, B = g.batter, st = B.st, on = k => FLD.runners.some(r => r.base === k), d = g.bat.runs - g.fld.runs, late = g.inning >= Math.max(2, g.innings - 1);
    if (g.strikes === 2 || g.bat.armed || B.awake || B.hero.archer && rand() < 0.5) return false;
    if (g.bat.buntPlan !== null && g.bat.buntPlan !== undefined) return g.bat.buntPlan;
    let p = 0; const weak = st.pow <= 6 ? 1 : 0.25;
    if (g.outs === 0 && on(1) && !on(3) && Math.abs(d) <= 2) p = (late ? 0.4 : 0.16) * weak;
    else if (g.outs === 1 && on(3) && !on(2) && late && d <= 0 && d >= -1) p = 0.22 * weak;
    else if (!on(1) && !on(2) && !on(3) && st.spd >= 9 && g.outs < 2) p = 0.05;
    return (g.bat.buntPlan = rand() < p);
  },
  showBunt() { // as the pitcher starts his motion
    if (!this.wantBunt()) return; const T = G.bat; T.bunt = true; const r3 = FLD.runners.find(r => r.base === 3); if (r3 && G.outs === 1) { r3.stealing = r3.stealStart = true; r3.dir = 1; r3.tgt = 4; r3.state = 'run'; r3.delay = 0.35; }
    if (!G.autoAll) UI.say(`${G.batter.hero.name}擺出短打姿勢！`, 1);
  },
  planBunt(p) {
    const at = pitchPlate(p), off = offZone(at), B = G.batter; if (off > 0.3 && !FLD.runners.some(r => r.base === 3 && r.stealing)) return null; // pulls it back
    const third = FLD.runners.some(r => r.base === 2), side = third ? 1 : rand() < 0.6 ? -1 : 1; return { commitT: p.T + gauss() * (0.03 + (10 - B.st.con) * 0.006), angle: 0, power: 1, bunt: true, side };
  },
  // corners and pitcher come in once he has shown it
  creep(dt) {
    if (!G.bat.bunt) return; FLD.buntD = true; const F = FLD.fielders;
    for (const [k, x, z] of [['1B', 10.5, -15.5], ['3B', -10.5, -15.5]]) { const f = F[k]; if (!ableFielder(f) || f.doing) continue; f.setAnim(moveToward(f, spot(x, z), f.runSpeed * 0.8, dt, 0.15) ? 'ready' : 'run'); }
    const s = F['2B']; if (ableFielder(s) && !s.doing) s.setAnim(moveToward(s, spot(16.5, -29.5), s.runSpeed * 0.7, dt, 0.15) ? 'ready' : 'run'); // and second base gets ready to cover first
  },
});

// ---------------- the great catch: the fielder leaves his feet by himself, whether he holds on to it is up to your timing ----------------
Object.assign(TAC, {
  ask(k, f, T) {
    if (!G.humanDef() || T < 0.08 || FLD.ask) return null;
    const slow = clamp(T / 0.95, 0.12, 0.38); G.slowT = 2.2; G.slowK = slow; SFX.whistleUp && k === 'rob' && SFX.whistleUp();
    if (G.isUserDefense() && (this.askN = (this.askN || 0) + 1) < 4) UI.hint('圈圈重疊時點螢幕！', 1.6, 'throw');
    return (FLD.ask = { k, f, T, t: 0, slow, got: undefined, word: '' });
  },
  askTap(at) { // at: when the finger came down
    const A = FLD.ask, d = ((at === undefined ? A.t : Math.min(at, A.t)) - A.T) / A.slow, e = Math.abs(d); A.got = e < 0.12 ? 2 : e < 0.26 ? 1 : 0; A.word = A.got === 2 ? '完美！' : A.got ? '不錯！' : d < 0 ? '太早！' : '太晚！';
    if (A.got === 2) { SFX.kSting && SFX.kSting(true); FX.punch = Math.max(FX.punch || 0, 0.6); } else SFX.click(); A.left = 0.4;
  },
  askTick(dt) {
    const A = FLD.ask; A.t += dt; if (A.left !== undefined) A.left -= dt / A.slow;
    if (A.t > A.T + 0.03 && G.slowK === A.slow) { G.slowT = Math.min(G.slowT, 0.35); }
    if (A.t > A.T + 0.3 * A.slow && (A.left === undefined || A.left <= 0) || A.f.ko) this.askEnd();
  },
  // the last steps to the wall, one foot on the padding, and up he goes, level with the ball as it comes over
  leap(dt) {
    const A = FLD.rob, f = A.f; if (A !== FLD.ask) A.t += dt; if (f.hasBall || f.ko || A.t > A.end + 0.05) return;
    const u = clamp(A.t / (A.end * 0.5), 0, 1), v = clamp((A.t - A.end * 0.42) / (A.end * 0.58), 0, 1); f.pos = [lerp(A.from[0], A.spot[0], u), 0, lerp(A.from[2], A.spot[2], u)]; f.yaw = v > 0 ? Math.atan2(A.spot[0], A.spot[2]) : Math.atan2(A.spot[0] - A.from[0], A.spot[2] - A.from[2]);
    if (v <= 0) { f.setAnim('run'); return; } if (!A.up) { A.up = true; FX.kick(f.pos[0], f.pos[2], 10, { ring: 1.4 }); SFX.hup(1.6); }
    f.lift = A.H * Math.sin(v * PI / 2); f.liftV = 0; f.setAnim('jump');
  },
  askEnd() { FLD.ask = null; G.slowT = Math.min(G.slowT, 0.35); },
  // chance of holding on to it: nothing done = whatever his glove is worth
  askP(A, base) { return !A || A.got === undefined ? base : A.got === 2 ? 0.97 : A.got === 1 ? Math.max(base, 0.8) : base * 0.8; },
  // a home run that will just clear the wall, with somebody under it
  // the moment it is hit: which of them can be under it in time? Gods run faster when it matters. Only the really big ones are out of everybody's reach
  hrPlan() {
    const e = FLD.hrAt, mine = G.humanDef(), up = e.p[1] - FIELD.fenceH, r = Math.hypot(e.p[0], e.p[2]), k = (r - 1.3) / r, p = [e.p[0] * k, 0, e.p[2] * k], a = TUNE.acc * MTR * 1.7; let best = null, bq = 2.1, bv = 0;
    for (const f of [FLD.fielders.LF, FLD.fielders.CF, FLD.fielders.RF]) {
      if (!ableFielder(f)) continue; const wing = f.hero.passive.id === 'skyLeap'; if (up > (wing ? 7.5 : 5.5)) continue; // the Tengu flies: he gets to higher ones than anybody
      const T = e.t - 0.6 - reactTime(f), D = T * T - 2 * vdistXZ(f.pos, p) / a; if (T <= 0 || D < 0) continue; const v = a * (T - Math.sqrt(D)), q = v / f.runSpeed / (wing ? 1.3 : 1); if (q < bq) { bq = q; best = f; bv = v; }
    }
    if (best && (mine || CLASH.always || rand() < (best.hero.passive.id === 'skyLeap' ? 1 : { easy: 0.6, normal: 0.8, hard: 1 }[G.diffName] || 0.8))) FLD.hrMan = { f: best, p, a, v: Math.max(bv * 1.05, best.runSpeed) }; // his men do not try it every time
  },
  robWatch() {
    const e = FLD.hrAt, left = e.t - FLD.playT, mine = G.humanDef(); if (left > 0.5) return; const M = FLD.hrMan, best = M && M.f; FLD.hrAt = FLD.hrMan = null; if (left < 0.1 || !best || !ableFielder(best) || best.hasBall || vdistXZ(best.pos, e.p) > 2.6) return; const up = e.p[1] - FIELD.fenceH;
    const A = FLD.rob = mine ? this.ask('rob', best, left - 0.05) : { k: 'rob', f: best, t: 0 }; if (!A) return; // the ring closes a moment before the ball is there
    if (!mine) { G.slowT = Math.max(G.slowT || 0, 0.9); G.slowK = 0.4; } // your own home run: hold your breath
    const r = Math.hypot(e.p[0], e.p[2]), k = (r - 0.62) / r; A.spot = [e.p[0] * k, 0, e.p[2] * k]; A.high = mine && up > 1; A.H = Math.max(0.5, e.p[1] - 1.2); A.from = vcopy(best.pos); A.end = left;
  },
});

// ---------------- the bench ----------------
const FIELD_OF = { C: 'C', '1B': 'I', '2B': 'I', '3B': 'I', SS: 'I', LF: 'O', CF: 'O', RF: 'O' };
Object.defineProperty(FLD, 'shift', { get: () => (G && G.fld && G.fld.shift) || '' });
Object.assign(TAC, {
  // a little longer between pitches while you have signs to give
  pause: () => G.humanOff() && FLD.runners.some(r => r.base < 3) ? 0.7 : 0,
  // who can still be sent in. Once a man has been taken out he stays out
  free(T) { const l = T.bench.filter(p => !p.ko && !p.inGame && !p.gone); if (T.rp && !T.rpUsed && !T.rp.ko && !T.rp.inGame && !T.rp.gone) l.push(T.rp); return l; },
  // how badly a position suits him: 0 his own, 1 next door, 2 something else altogether, 3 a pitcher he is not
  misfit(h, pos) { if (pos === 'P') return h.delivery ? 0 : 3; if (h.pos === pos || h.pos === 'UT') return 0; const a = FIELD_OF[h.pos]; return a && a !== 'C' && a === FIELD_OF[pos] ? 1 : 2; },
  fit(T) { for (const k in T.pos) if (T.pos[k]) T.pos[k].unfit = this.misfit(T.pos[k].hero, k); },
  glove(f) { return Math.max(1, f.st.fld - (f.unfit || 0)); },
  pinchHit(sub) {
    const g = G, T = g.bat, old = g.batter; if (!old || !sub) return; this.refund(T, 'bat'); sub.ph = true; const at = vcopy(old.pos); g.subIn(T, old, sub, 'bat'); g.batter = sub; sub.pos = at; sub.sprite.visible = true;
    UI.say(`代打！${sub.hero.name}代替${old.hero.name}站上打擊區。`, 2);
  },
  refund(T, kind) { if (T.armed && T.armed.kind === kind) { T.armed = null; T.gauge = 100; UI.updateGauges(); } }, // the man who was to use it is gone
  // called from the board while the pitcher waits: the new man gets his entrance, the count stays
  enter(sub) {
    const g = G; this.pinchHit(sub); g.standIn(sub); g.setPhase('batterUp'); g.phaseT = 0.4; g.introT = 1.7; UI.intro(sub, g.bat); if (!g.isUserDefense()) MUSIC.play('c_' + sub.id); g.camMode = g.isUserDefense() ? 'pitch' : 'bat';
  },
  pinchRun(r, sub) {
    const g = G, old = r.pl; g.subIn(g.bat, old, sub, 'run'); sub.pos = vcopy(old.pos); sub.yaw = old.yaw; sub.sprite.visible = true; sub.setAnim('stand'); r.pl = sub; r.stealing = false; g.hideIdleBatters();
    UI.say(`代跑！${sub.hero.name}代替${old.hero.name}站上${'一二三'[r.base - 1]}壘。`, 2);
  },
  fieldSub(pos, sub) {
    const g = G, T = g.fld; if (pos === 'P') { g.replacePitcher(T, false, sub); g.picks = 0; UI.batterCard(g.batter, sub); }
    else { const old = T.pos[pos]; if (!old) { T.pos[pos] = sub; sub.fpos = pos; sub.inGame = true; if (sub === T.rp) T.rpUsed = true; } else g.subIn(T, old, sub, 'field'); sub.pos = vcopy(defPos(pos)); sub.sprite.visible = true; sub.setAnim(pos === 'C' ? 'squat' : 'ready'); faceToward(sub, pos === 'C' ? FIELD.rubber : [0, 0, 0]); UI.say(`${sub.hero.name}上場守${POS_NAME[pos].replace('手', '')}。`, 1); }
    this.fit(T);
  },
  swapPos(a, b) { const T = G.fld, x = T.pos[a], y = T.pos[b]; T.pos[a] = y; T.pos[b] = x; if (x) x.fpos = b; if (y) y.fpos = a; this.fit(T); FLD.moveT = 4; },
  // the bench is empty and a man is down: whoever is easiest to spare closes the gap, so the hole ends up in the outfield corners
  cover(T) {
    const need = ['C', 'SS', 'CF', '1B', '2B', '3B', 'LF', 'RF'], up = k => T.pos[k] && !T.pos[k].ko, gap = () => need.find(k => !up(k)); let k = gap(); if (!k) return;
    const dh = T.order.find(p => p && !p.ko && !p.gone && p !== T.pitcher && !Object.values(T.pos).includes(p)), field = to => { T.pos[to] = dh; dh.fpos = to; UI.say(`板凳沒人了！指定打擊${dh.hero.name}戴上手套去守${POS_NAME[to].replace('手', '')}。`, 1); }; // the DH has to field now
    if (dh && this.misfit(dh.hero, k) < 2) field(k);
    for (let i = 0; i < 6; i++) {
      const to = need[i]; if (up(to)) continue; const from = need.slice(i + 1).reverse().find(up); if (!from) break;
      const p = T.pos[from]; T.pos[from] = null; T.pos[to] = p; p.fpos = to; if (!dh) UI.say(`板凳沒人了！${p.hero.name}從${POS_NAME[from]}補到${POS_NAME[to]}。`, 1);
    }
    if (dh && T.pos[dh.fpos] !== dh && (k = gap())) field(k);
    this.fit(T);
  },
  setShift(k) { if ((G.fld.shift || '') === k) return; G.fld.shift = k; FLD.moveT = 4; UI.say(k === 'in' ? '全隊往前站，準備搶本壘！' : k === 'deep' ? '全隊往後退，防長打！' : '守備回到正常位置。', 0); },
  settle(dt) { // everybody jogs to where he has been told to stand
    if (!(FLD.moveT > 0)) return; FLD.moveT -= dt;
    for (const f of fielderList()) { if (f.fpos === 'P' || f.fpos === 'C' || f.doing || f.stun > 0 || f.petrify > 0) continue; const to = defPos(f.fpos); if (vdistXZ(f.pos, to) > 0.14) { moveToward(f, to, f.runSpeed * 0.75, dt, 0.1); f.setAnim('run'); } else if (f.anim.k === 'run') { f.vel = [0, 0, 0]; f.setAnim('ready'); faceToward(f, [0, 0, 0]); } }
  },
  // the first-aid box: 40 HP, and for the pitcher a quarter of his wind
  aid(T, p) {
    if (!(T.kits > 0) || p.ko) return false; T.kits--; const was = p.hp; p.hp = Math.min(p.maxHp, p.hp + 40); if (p === T.pitcher) p.stamina = Math.min(1, p.stamina + 0.25);
    if (p.sprite.visible) { FX.ring(vadd(p.pos, [0, 0.8, 0]), [0.4, 1, 0.5]); FX.text3d(vadd(p.pos, [0, 2, 0]), `+${Math.round(p.hp - was)}`, '#7affa0'); } UI.say(`防護員衝進場！${p.hero.name}貼上藥布，體力回復 ${Math.round(p.hp - was)} 點。`, 1); return true;
  },
  // ---------------- the computer's dugout, as a batter comes up ----------------
  // returns the pinch hitter if there is one
  manage() {
    const g = G, late = g.inning >= g.innings, d = g.bat.runs - g.fld.runs, on = k => FLD.runners.some(r => r.base === k), rate = p => p.st.pow + p.st.con * 1.1; let ph = null;
    if (!g.humanOff()) {
      const T = g.bat, b = g.batter, sub = this.free(T).filter(p => !p.hero.delivery).sort((x, y) => rate(y) - rate(x))[0];
      if (sub && !b.awakeNext && (late && d <= 0 && rate(sub) > rate(b) + 1.5 && rand() < 0.6 || b.hp < b.maxHp * 0.2 && g.inning > 1 && rand() < 0.1)) { this.pinchHit(sub); ph = sub; }
      if (late && d <= 0 && d >= -1 && g.outs < 2) { const r = FLD.runners.find(q => (q.base === 2 || q.base === 1 && !on(2)) && q.pl.st.spd <= 4), f = r && this.free(T).filter(p => !p.hero.delivery && p.st.spd >= r.pl.st.spd + 2)[0]; if (f && rand() < 0.35) this.pinchRun(r, f); }
      if (T.kits > 0) { const w = T.order.filter(p => p && !p.ko && p.hp < p.maxHp * 0.22).sort((x, y) => x.hp - y.hp)[0]; if (w && rand() < 0.12) this.aid(T, w); }
    }
    if (!g.humanDef()) {
      const T = g.fld, P = T.pos.P, b = g.batter; T.shift = on(3) && g.outs < 2 && late && Math.abs(d) <= 1 ? 'in' : b.st.pow >= 9 && (g.outs === 2 || !on(1)) ? 'deep' : ''; placeDefense();
      if (P && !P.ko && T.rp && !T.rpUsed && !T.rp.ko && T.rp !== P && (P.stamina < 0.28 || (P.sPR || 0) >= 4 && g.inning > 1 || P.hp < P.maxHp * 0.25) && rand() < 0.6) g.replacePitcher(T, P.stamina < 0.28);
      if (T.kits > 0) { const w = Object.values(T.pos).filter(p => p && !p.ko && p.hp < p.maxHp * 0.22).sort((x, y) => x.hp - y.hp)[0]; if (w && rand() < 0.12) this.aid(T, w); }
    }
    return ph;
  },
  // put the big hitter on and go for the next man?
  wantIBB() {
    const g = G, b = g.batter, on = k => FLD.runners.some(r => r.base === k), d = g.fld.runs - g.bat.runs, n = g.bat.order[g.bat.idx % 9]; if (g.humanDef() || g.balls + g.strikes || on(1) || !(on(2) || on(3)) || g.outs === 0) return false;
    const hot = p => p.st.pow + p.st.con + (p.sH || 0) * 1.5 + (p.sHR || 0) * 2 + (p.awake ? 4 : 0); return g.inning >= g.innings && d >= 0 && d <= 2 && n && hot(b) >= 16 && hot(b) > hot(n) + 2.5 && rand() < 0.6;
  },
});
