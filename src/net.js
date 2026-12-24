// ===== net.js : two phones, one game. Both work the whole game out for themselves, step by step; all that travels is what the two players do =====

// ---------- everything a player can do to the game goes through here ----------
// alone: done on the spot. With two phones: done at the same step on both
const CMD = {
  send(k, d) { if (!G) return; if (NET.on) NET.queue(k, d || {}); else this.run(G.user, k, d || {}); },
  run(side, k, d) { const f = this.do[k]; if (!f || !G || G.over && k !== 'say') return; try { f(side, d); } catch (e) { console.error('cmd ' + k + ': ' + (e && e.stack || e)); } },
  do: {
    // ---- the pitcher
    pitch(side, d) { if (side === G.half || G.phase !== 'pre') return; if (G.waits(G.half)) { G.heldPitch = d; return; } G.beginPitch(d); },
    pick(side, d) { if (side === G.half || G.phase !== 'pre') return; const r = FLD.runners.find(q => q.base === d.b && q.state === 'base'); if (r && !G.waits(G.half)) G.pickoff(r); },
    throw(side, d) { const S = FLD.throwSel; if (side === G.half || !S || G.phase !== 'play') return; doThrow(S.holder, d.b); },
    glove(side, d) { if (side === G.half || !FLD.ask || FLD.ask.got !== undefined) return; TAC.askTap(d.t); },
    // ---- the batter. The press is the moment the bat meets the ball; what comes after decides how
    swing(side, d) { if (side !== G.half || G.phase !== 'flight' || G.swing) return; G.held = true; G.doSwing({ angle: 10, power: 1, user: true, early: d.e, at: d.t, bunt: !!G.bat.bunt, side: d.s }); },
    rel(side, d) { if (side !== G.half) return; G.held = false; if (G.phase === 'aim') G.releaseAim(d.x, d.y); else if (G.swing && G.swing.user && !G.swing.done) G.swing.released = true; },
    bunt(side, d) { const T = G.bat; if (side !== G.half || G.phase !== 'pre' && G.phase !== 'windup' || T.armed) return; T.bunt = !!d.on; },
    // ---- the runners
    steal(side, d) { if (side !== G.half || G.phase !== 'pre' && G.phase !== 'batterUp') return; const r = FLD.runners.find(x => x.base === d.b - 1 && x.state === 'base'); if (!r || d.on && FLD.runners.some(o => o.base === d.b && !o.stealing)) return; r.stealing = !!d.on; },
    run(side, d) {
      if (side !== G.half || G.phase !== 'play') return; const r = FLD.runners.find(q => q.pl.id === d.id); if (!r || r.state === 'out' || r.state === 'scored' || r.mustReturn) return;
      if (d.go) { if (r.dir > 0 && r.wait == null) return; r.dir = 1; r.tgt = r.base + 1; r.state = 'run'; r.wait = null; r.userHold = false; if (r.s === 0 && FLD.catchFly) r.tagged = true; } else { r.dir = -1; r.tgt = r.base; r.userHold = true; }
    },
    back(side) { const K = FLD.pick; if (side === G.half && K && !K.gone) K.back = Math.min(K.back, K.t + 0.03); }, // he saw it coming
    // ---- both
    park(side) { const g = TRIX.g, T = TRIX.path && TRIX.path.tap || g && g.tap; if (T && G.phase === 'play' && (!g || !g.side || g.side === (side === G.half ? 'off' : 'def'))) T(); }, // a bubble to burst, a hand to shake off
    spec(side, d) { G.wait(side, 0); if (ABIL.canUse(G, side)) ABIL.activate(G, side, d.q); },
    wait(side, d) { G.wait(side, d.s, d.k); }, // he is drawing his charm, or looking at the board: the other one has to be patient
    skip(side, d) { NET.on ? G.vote(side, d) : G.skipAny(d); },
    board(side, d) { BOARD.obey(side, d); },
    say(side, d) { NET.said(side, d); },
    duel(side, d) { CLASH.obey(side, d); },
  },
};

Object.assign(GAME_API, {
  // ---------- one waits for the other ----------
  waits(side) { return this.waitT[side] > 0; },
  wait(side, sec, k) { if (!NET.on) return; this.waitT[side] = sec > 0 ? Math.min(sec, 30) : 0; this.waitK[side] = k; NET.waiting(side); },
  waitTick(dt) {
    for (const s of [0, 1]) if (this.waitT[s] > 0 && (this.waitT[s] -= dt) <= 0) { this.waitT[s] = 0; NET.waiting(s, true); }
    if (this.heldPitch && !this.waits(this.half)) { const p = this.heldPitch; this.heldPitch = null; this.clock = 0; this.beginPitch(p); return; }
    if (!NET.on) return; if (this.phaseT <= dt * 1.5) this.clock = 0; if (this.waits(0) || this.waits(1) || this.cut || this.holdT > 0) return; // nobody may sit on the ball for ever
    if ((this.clock += dt) > PITCH_CLOCK) { this.clock = 0; UI.toast(this.isUserDefense() ? '想太久了，捕手幫你決定！' : `${ROOM.who()}想太久，捕手幫他決定了`); this.beginPitch(AI.choosePitch(this)); }
  },
  // ---------- getting on with it: alone a tap is enough, two have to agree ----------
  skipAny(d) { if (this.cut) this.advanceCut(d.all); else if (this.scene) this.skipScene(); else if (this.introT > 0) this.skipIntro(); },
  vote(side) {
    if (!this.cut && !this.scene) { if (this.introT > 0 && side === this.half) this.skipIntro(); return; }
    const key = this.cut || this.scene; if (this.skipK !== key) { this.skipK = key; this.skips = [false, false]; } this.skips[side] = true;
    if (this.skips[0] && this.skips[1]) { this.skipK = null; if (this.cut) this.advanceCut(true); else this.skipScene(); } else NET.voted(side);
  },
});

const FLDK = Object.keys(FLD), FLD0 = Object.fromEntries(Object.entries(FLD).filter(([, v]) => v === null || typeof v !== 'object' && typeof v !== 'function'));
const STEP = 1 / 60, PITCH_CLOCK = 20;
const NET = {
  on: false, side: 0, link: null, him: null, my: { n: 0, q: [], at: new Map() }, his: { n: 0, at: new Map() }, promise: 0, word: 0, delay: 8, rtt: 0.12, jit: 0.02, acc: 0, stall: 0, heard: 0, sent: 0, hash: null, hashes: new Map(), bad: 0, log: null,
  other() { return 1 - this.side; },
  // may this side do anything at all right now? While only one of them can, his phone need not wait for the other's
  may(side) {
    const g = G; if (!g || g.over) return false; if (g.cut || g.scene) return true; const p = g.phase;
    if (p === 'windup' || p === 'flight' || p === 'aim') return side === g.half; if (p === 'play' && FLD.ask && FLD.ask.got === undefined) return side !== g.half; return true;
  },
  // ---------- when the two games have drifted apart after all, or one of the phones has lost its game altogether: the last pitch is played again from one and the same account of how things stood ----------
  source() { return !ROOM.lost && (this.src || ROOM.host); }, // whose account? The letter writer's, unless he is the one who has lost his
  heal() {
    if (!this.on || !this.source() || performance.now() - (this.healedAt || -9e9) < 2500) return; if (performance.now() - this.healedAt > 90000) this.heals = 0; this.healedAt = performance.now(); if (!this.src && ++this.heals > 6) { /* a lost page is nobody's fault and does not count */ ROOM.box('兩支手機的比賽一直對不起來。'); return; }
    const z = this.snap, seed = Math.floor(Math.random() * 4294967296), no = Math.round((this.no + 0.01) * 100) / 100, t = JSON.stringify({ z, seed }), n = Math.ceil(t.length / 1000); this.resume(z, seed, no); this.parts = Array.from({ length: n }, (_, i) => [i, n, t.slice(i * 1000, i * 1000 + 1000)]); // (small enough for the narrower of the two roads)
    this.pn = 0; this.flush(true);
  },
  resume(z, seed, no) {
    const o = this.o; this.no = no; this.sick = this.src = false; this.begin({ seed, side: this.side, link: this.link, plain: this.plain }); SIM.in = 1; try { MAIN.startGame({ team: o.teams[this.side], innings: o.innings, diff: 'normal', first: this.side === 0, lines: o.lines }); G.net = ROOM.who(); if (z) SNAP.load(z); } finally { SIM.in = 0; } if (z) UI.say('主審剛剛在揉眼睛，這一球重來！', 2);
  },
  // the other one has gone: from the next moment on it is a game against the computer
  takeover() { this.end(); if (!G) return; G.net = null; G.waitT[0] = G.waitT[1] = 0; G.held = G.held && G.half === G.user; if (G.half === G.user && G.phase === 'pre') G.aiPitchT = 1.2; CLASH.alone(); },
  begin(o) { // o: { seed, side, link }
    Object.assign(this, { on: true, side: o.side, link: o.link, plain: !!o.plain, my: { n: 0, q: [], at: new Map() }, his: { n: 0, at: new Map() }, promise: 0, word: 0, acc: 0, stall: 0, heard: performance.now(), sent: 0, hashes: new Map(), hisHash: new Map(), bad: 0, hash: null, hashAt: -1, late: 0, parts: null });
    SIM.on = true; SIM.step = 0; SIM.T = []; SIM.in = 0; SIM.cos = 0; RNG.set(o.seed); R.time = 0; FX.hitstop = 0;
    for (const k of Object.keys(FLD)) if (!FLDK.includes(k)) delete FLD[k]; Object.assign(FLD, FLD0); W8set(null); W8.mix = 0; W8.boltT = 5; W8.strikes = 0; ST.brokenAt = 0; for (const k of Object.keys(MOVE)) if (typeof MOVE[k] !== 'function') delete MOVE[k]; MOVE.friend = null; MOVE.bodies = []; // nothing left over from what this phone did before
  },
  // both phones are ready: o: { seed, side (0 bats first), link, innings, teams: [first at bat, last at bat], lines: { E, W } }. The park is loaded already
  start(o) {
    this.o = o; this.no = o.no === undefined ? this.no : o.no; this.heals = 0; this.healedAt = 0; this.sick = this.src = false; this.snap = this.tail = null; this.begin(o); SIM.in = 1; try { MAIN.startGame({ team: o.teams[o.side], innings: o.innings, diff: 'normal', first: o.side === 0, lines: o.lines }); G.net = ROOM.who(); } finally { SIM.in = 0; } this.flush(true);
  },
  finish() { this.flush(true); this.tail = Object.assign(this.packet(), { u: 1e9, no: this.no }); /* the other one may still be on his way: he gets this again and again, or he would wait for ever for my word */ this.ended = { step: SIM.step, score: G.teams.map(t => t.runs), winner: G.winner }; this.end(); if (ROOM.st === 'play') ROOM.over(); },
  end() { this.on = false; SIM.on = false; SIM.in = 0; const T = SIM.T; SIM.T = []; for (const o of T) if (o.f) globalThis.setTimeout(o.f, Math.max(0, o.at - SIM.step) * 16.7); },
  // ---------- what I do ----------
  queue(k, d) {
    if (!this.may(this.side)) return; const now = SIM.step + 1, at = Math.max(now + (this.may(this.other()) ? this.delay : 0), this.promise + 1), c = JSON.parse(JSON.stringify([++this.my.n, at, k, d], (_, v) => typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : v)); // the same digits for both
    this.my.q.push(c); this.put(this.my.at, c); this.flush(true);
  },
  put(M, c) { if (!M.has(c[1])) M.set(c[1], []); M.get(c[1]).push(c); },
  // ---------- what comes from him ----------
  hear(p) {
    this.heard = performance.now(); this.parts = null; if (p.x) this.sick = true; if (p.e) { const r = Math.max(0, this.heard - p.e[0] - p.e[1]) / 1000; this.jit += (Math.abs(r - this.rtt) - this.jit) * 0.1; this.rtt += (r - this.rtt) * 0.12; this.delay = clamp(Math.ceil((this.rtt / 2 + this.jit + 0.045) * 60) + 1, 5, 36); } if (p.t !== undefined) this.echo = [p.t, this.heard];
    for (const c of p.c || []) if (c[0] === this.his.n + 1) { this.his.n++; this.put(this.his.at, c); if (c[1] <= SIM.step) this.late = (this.late || 0) + 1; } if (p.k <= this.his.n) this.word = Math.max(this.word, p.u);
    if (p.a !== undefined) while (this.my.q.length && this.my.q[0][0] <= p.a) this.my.q.shift(); if (p.h) this.compare(p.h[0], p.h[1]);
  },
  packet() { return { g: 1, k: this.my.n, u: this.promise, a: this.his.n, c: this.my.q.length ? this.my.q.slice(0, 24) : undefined }; },
  flush(now) {
    if (!this.link) return; const t = performance.now(); { const free = this.may(this.other()) || !this.may(this.side) ? SIM.step + this.delay : SIM.step; if (free > this.promise) this.promise = free; } if (!now && t - this.sent < 42) return; this.sent = t;
    this.link.send(Object.assign(this.packet(), { t: Math.round(t * 10) / 10, e: this.echo ? [this.echo[0], Math.round((t - this.echo[1]) * 10) / 10] : undefined, h: this.hash || undefined, x: this.sick ? 1 : undefined, z: this.parts ? this.parts[this.pn++ % this.parts.length] : undefined }));
  },
  // ---------- the clock ----------
  limit() { return this.may(this.other()) ? this.word : Infinity; },
  frame(dt) { // how many steps are due? Returns how much of the game went by
    let n = 0; const m = this.limit() - SIM.step, follow = m < Infinity && !this.may(this.side); // following: he is ahead of me and I only watch; keep a little in hand
    const want = follow ? 4 : 3, rate = m === Infinity ? 1 : m < want ? 0.93 : m > (follow ? 8 : this.delay + 3) ? 1.16 : 1; this.acc = Math.min(this.acc + dt * rate, 0.12);
    while (this.acc >= STEP - 0.0035) { if (SIM.step >= this.limit()) { this.acc = Math.min(this.acc, STEP); break; } this.acc -= STEP; this.one(); n++; if (!this.on) return n * STEP; }
    this.stall = n ? 0 : this.stall + dt; if (this.sick) this.heal(); this.flush(); return n * STEP;
  },
  one() {
    SIM.step++; SIM.in = 1; const a = this.my.at.get(SIM.step), b = this.his.at.get(SIM.step), me = this.side;
    if (a || b) { this.my.at.delete(SIM.step); this.his.at.delete(SIM.step); const ok = [this.may(0), this.may(1)]; for (const s of [0, 1]) if (ok[s]) for (const c of (s === me ? a : b) || []) CMD.run(s, c[2], c[3]); } // sent while he still could, due when he no longer may: then it counts for nothing, here as well as there (the other phone may not even have waited for it)
    try { MAIN.tock(); } finally { SIM.in = 0; SIM.cos = 0; }
    if (this.on && G && G.phase === 'pre' && G.phaseT <= 1.5 * STEP && this.hashAt !== SIM.step) { this.hashAt = SIM.step; if (!(G.phaseT > 1.01 * STEP)) this.snap = SNAP.take(); this.hash = [SIM.step, stateHash()]; this.hashes.set(SIM.step, this.hash[1]); if (this.hashes.size > 40) this.hashes.delete(this.hashes.keys().next().value); } if (this.hisHash.has(SIM.step)) { this.compare(SIM.step, this.hisHash.get(SIM.step)); this.hisHash.delete(SIM.step); }
    if (this.probe) this.probe();
  },
  compare(step, h) { const mine = this.hashes.get(step); if (mine === undefined && step <= SIM.step) { this.differ(step); return; } if (mine === undefined) { this.hisHash.set(step, h); if (this.hisHash.size > 40) this.hisHash.delete(this.hisHash.keys().next().value); return; } if (mine !== h) this.differ(step); },
  differ(step) { if (this.bad === step) return; this.bad = step; console.error('net: the two games differ at step ' + step); this.sick = true; },
  waiting() { }, voted() { }, said() { },
};

// ---------- how things stand before a pitch, in words ----------
const SNAP = {
  P: ['hp', 'ko', 'fpos', 'used', 'revived', 'stamina', 'pitches', 'aged', 'aegis', 'gone', 'inGame', 'subbed', 'ph', 'awakeNext', 'awake', 'toldTired'], T: ['idx', 'gauge', 'line', 'runs', 'hits', 'kos', 'errors', 'rpUsed', 'shift', 'kits'], G: ['inning', 'half', 'outs', 'balls', 'strikes', 'picks', 'koLog', 'hrCount', 'rivalsDone', 'clutchSeen', 'rewindUsed'],
  take() {
    const g = G, id = p => p ? p.id : null, pick = (o, l) => { const r = {}; for (const k of l) if (o[k] !== undefined && o[k] !== null && o[k] !== false && o[k] !== 0) r[k] = o[k]; return r; };
    return JSON.parse(JSON.stringify({ g: pick(g, this.G), bat: id(g.batter), run: FLD.runners.filter(r => r.state === 'base').map(r => [r.pl.id, r.base]), w: [W8.kind, W8.wind, W8.windName], gag: [GAG.used, GAG.heat, GAG.grudge, GAG.log], trx: [TRIX.used, TRIX.heat, TRIX.log], st: [ST.broken || 0, ST.brokenAt || 0],
      t: g.teams.map(T => Object.assign(pick(T, this.T), T.armed ? { gauge: 100 } : null, { o: T.order.map(id), b: T.bench.map(id), p: Object.keys(T.pos).map(k => [k, id(T.pos[k])]), sp: id(T.pitcher), rp: id(T.rp), m: Object.values(T.players).map(p => { const r = pick(p, this.P); for (const k in p) if (/^s[A-Z0-9]/.test(k) && typeof p[k] === 'number' && p[k]) r[k] = p[k]; if (p.subBy) r.by = p.subBy.id; if (p.eyes && p.eyes.p) r.ey = [p.eyes.p.id, p.eyes.v, p.eyes.last]; return [p.id, r]; }) })) }));
  },
  // a new game, made to look like that
  load(z) {
    const g = G; for (const k of this.G) g[k] = z.g[k] !== undefined ? z.g[k] : Array.isArray(g[k]) ? [] : typeof g[k] === 'object' && g[k] ? {} : 0; [GAG.used, GAG.heat, GAG.grudge, GAG.log] = z.gag; [TRIX.used, TRIX.heat, TRIX.log] = z.trx; [ST.broken, ST.brokenAt] = z.st;
    z.t.forEach((t, i) => {
      const T = g.teams[i], M = T.players; for (const k of this.T) T[k] = t[k] !== undefined ? t[k] : k === 'line' ? [] : k === 'shift' ? '' : k === 'rpUsed' ? false : 0; T.armed = null; T.bunt = false; T.buntPlan = null; T.order = t.o.map(q => M[q] || null); T.bench = t.b.map(q => M[q]); T.pos = {}; for (const [k, q] of t.p) T.pos[k] = M[q] || null; T.pitcher = M[t.sp]; T.rp = M[t.rp] || null;
      for (const [q, r] of t.m) { const p = M[q]; for (const k of this.P) p[k] = r[k] !== undefined ? r[k] : k === 'used' ? {} : k === 'fpos' ? null : k === 'awakeNext' ? undefined : ['hp', 'stamina', 'pitches'].includes(k) ? 0 : false; for (const k in r) if (/^s[A-Z0-9]/.test(k)) p[k] = r[k]; if (r.by) p.subBy = M[r.by]; if (r.ey) p.eyes = { p: g.teams[1 - i].players[r.ey[0]], v: r.ey[1], last: r.ey[2] }; p.sprite.visible = false; } TAC.fit(T);
    });
    FLD.fielders = g.fld.pos; FLD.runners = []; FLD.ball.reset(); placeDefense(); TRIX.set(); W8set(z.w[0]); W8.wind = z.w[1]; W8.windName = z.w[2]; W8.mix = W8.kind ? 1 : 0;
    for (const [q, b] of z.run) { const p = g.bat.players[q]; p.pos = vcopy(basePos(b)); p.setAnim('stand'); p.sprite.visible = true; faceToward(p, FIELD.rubber); FLD.runners.push({ pl: p, base: b, s: 0, dir: 0, state: 'base', tgt: b }); }
    g.batter = g.bat.players[z.bat]; g.standIn(g.batter); g.setPhase('batterUp'); g.phaseT = 0.3; g.introT = 0; g.camMode = g.isUserOffense() ? 'bat' : 'pitch'; UI.hideIntro(); UI.updateHud(); UI.updateGauges(); drawScoreboard(g);
  },
};
// a number that is the same on both phones if the two games are: everything the next pitch depends on
function stateList() {
  const L = [], r = v => Math.round((v || 0) * 1e4) / 1e4, g = G; L.push(RNG.get(), g.inning, g.half, g.outs, g.balls, g.strikes, g.picks, r(g.aiPitchT), W8.kind || '-', r(W8.wind[0]), r(W8.wind[1]));
  for (const T of g.teams) { L.push(T.idx, r(T.gauge), T.runs, T.hits, T.kos, T.errors, T.armed ? T.armed.id : '-', T.bunt ? 1 : 0, T.shift, T.kits, T.rpUsed ? 1 : 0, T.pitcher.id, T.order.map(p => p.id).join(), Object.keys(T.pos).map(k => k + (T.pos[k] ? T.pos[k].id : '')).join()); for (const id in T.players) { const p = T.players[id]; L.push(id, r(p.hp), r(p.stamina), p.ko ? 1 : 0, p.gone ? 1 : 0, r(p.stun), r(p.petrify), p.awakeNext ? 1 : 0, r(p.pos[0]), r(p.pos[2])); } }
  for (const q of FLD.runners) L.push(q.pl.id, q.base, r(q.s), q.state, q.stealing ? 1 : 0); L.push(r(GAG.heat), r(GAG.grudge), r(R.time)); for (const a of TRIX.things) L.push(r(a.pos[0]), r(a.pos[2])); return L;
}
function stateHash() { let h = 2166136261; for (const c of stateList().join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
