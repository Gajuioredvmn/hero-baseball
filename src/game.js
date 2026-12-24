// ===== game.js : rules, flow, at-bats =====
// reachH, reachR, dive: how high, how far to the side and how far at full stretch a fielder gets to a ball (in body-sized units); acc in real metres
const TUNE = { reachH: 1.4, reachR: 0.37, dive: 0.9, intimidate: 0.94, ravens: 0.06, react0: 0.28, reactK: 0.012, acc: 8, spraySign: 1, dmg: 2.5, ev: 1.05, rest: 4, sigT: 0.84 };
const SWING_LAG = 0.1;   // seconds from swing commit to bat reaching the zone
const DIFF = { easy: { win: 1.55, cpuErr: 1.42, cpuCtrl: 1.3 }, normal: { win: 1.15, cpuErr: 1.03, cpuCtrl: 1.0 }, hard: { win: 0.9, cpuErr: 0.83, cpuCtrl: 0.85 } };

let G = null;
const lineDur = s => clamp(1.3 + s.length * 0.09, 2.3, 3.8); // how long a line of dialogue stays up
const OUTS_TXT = ['無人出局', '一出局', '兩出局', '三出局'];

function makeTeam(meta, side, own, line) {
  const L = line || own ? line || LINEUPS.get(meta.id) : MAIN.auto ? LINEUPS.base(meta.id) : LINEUPS.cpu(meta.id);
  const T = { meta, side, players: {}, order: [], idx: 0, bench: [], pos: {}, gauge: 0, line: [], runs: 0, hits: 0, kos: 0, errors: 0, armed: null, rp: null, rpUsed: false, bunt: false, shift: '', kits: 1 };
  for (const h of HEROES.filter(h => h.team === meta.id)) T.players[h.id] = new Player(h, side);
  T.order = L.order.map(id => T.players[id]);
  T.pitcher = T.players[L.sp];
  T.rp = T.players[L.rp];
  T.bench = L.bench.map(id => T.players[id]);
  T.pos.P = T.pitcher;
  for (const k in L.pos) { const p = T.players[L.pos[k]]; T.pos[k] = p; p.fpos = k; }
  T.pitcher.fpos = 'P'; TAC.fit(T);
  return T;
}

function newGame(opts) {
  const userSide = opts.userTeam === 'E' ? (opts.userBatsFirst ? 0 : 1) : (opts.userBatsFirst ? 0 : 1);
  const away = opts.userBatsFirst ? opts.userTeam : (opts.userTeam === 'E' ? 'W' : 'E');
  const home = away === 'E' ? 'W' : 'E';
  const ln = opts.lines || {}, teams = [makeTeam(away === 'E' ? TEAM_E : TEAM_W, 0, !opts.cpuOnly && away === opts.userTeam, ln[away]), makeTeam(home === 'E' ? TEAM_E : TEAM_W, 1, !opts.cpuOnly && home === opts.userTeam, ln[home])];
  if (opts.innings >= 9) for (const T of teams) T.kits = 2;
  G = {
    teams, user: opts.cpuOnly ? -1 : (teams[0].meta.id === opts.userTeam ? 0 : 1), autoAll: !!opts.cpuOnly,
    diff: DIFF[opts.diff || 'normal'], diffName: opts.diff || 'normal',
    innings: opts.innings || 3, inning: 1, half: 0, outs: 0, balls: 0, strikes: 0,
    phase: 'halfStart', phaseT: 0, timeScale: 1, slowmo: 1,
    batter: null, batterRun: null, pitch: null, swing: null, aiSwing: null, aiPitchT: 0, result: null,
    playRuns: [], playLog: [], over: false, winner: -1, camMode: 'intro', msgQueue: [], koLog: [], hrCount: 0,
    strategyDelay: 0, gazeHold: null, rewindUsed: {}, rivalsDone: {}, clutchSeen: {}, cut: null, clutch: null, held: false, clock: 0, waitT: [0, 0], waitK: ['', ''], heldPitch: null, skips: [false, false], skipK: null,
    get bat() { return this.teams[this.half]; }, get fld() { return this.teams[1 - this.half]; },
  };
  Object.assign(G, GAME_API);
  G.ump = new Player(UMP_HERO, -1); G.ump.pos = [0.12, 0, 2.3]; G.ump.yaw = PI; G.ump.setAnim('stand');
  G.slowT = 0; G.slowK = 0; G.camHold = 0; G.launchCam = 0; G.camPrev = null; G.chase = null; SPD.reset();
  FLD.ball.reset(); FLD.runners = []; FLD.pick = FLD.ask = FLD.rob = FLD.hrAt = null; FLD.moveT = 0; FLD.buntD = false;
  drawScoreboard(G);
  return G;
}

const GAME_API = {
  isUserOffense() { return !this.autoAll && this.half === this.user; },
  isUserDefense() { return !this.autoAll && this.half !== this.user; },
  // is there somebody holding a phone on that side? (isUser...: is it this phone? Only what is shown may ask that; what happens must ask these)
  human(side) { return !this.autoAll && (NET.on ? true : side === this.user); }, humanOff() { return this.human(this.half); }, humanDef() { return this.human(1 - this.half); },
  ravensActive(side) { const T = this.teams[side]; return Object.values(T.pos).some(p => p && !p.ko && p.hero.passive.id === 'ravens'); },
  batterRunner() { return FLD.runners.find(r => r.isBatter); },
  setPhase(p) { this.phase = p; this.phaseT = 0; },

  // ---------------- update ----------------
  update(dtReal) {
    // cinematic cut playing: the game waits, everybody keeps breathing
    if (this.cut) {
      for (const T of this.teams) for (const id in T.players) animatePlayer(T.players[id], dtReal);
      if (this.ump) animatePlayer(this.ump, dtReal);
      SHOW.update(dtReal); this.uCut(dtReal);
      return;
    }
    // cinematic timers run on real (hitstop-scaled) time
    if (this.camHold > 0) this.camHold -= dtReal;
    if (this.launchCam > 0) this.launchCam -= dtReal;
    if (this.gagCam && ((this.gagCam.t -= dtReal) <= 0 || (this.phase !== 'play' && !(this.gagCam.res && this.phase === 'result')))) this.gagCam = null;
    if (this.introT > 0) { this.introT -= dtReal; if (this.introT <= 0) UI.hideIntro(); }
    if (this.slowT > 0) { this.slowT -= dtReal; const k = this.slowK || 0.3; this.slowmo = this.slowT <= 0 ? 1 : this.slowT < 0.4 ? lerp(1, k, this.slowT / 0.4) : k; if (this.slowT <= 0) this.slowK = 0; }
    const dt = dtReal * this.timeScale * this.slowmo;
    this.phaseT += dt;
    for (const T of this.teams) for (const id in T.players) animatePlayer(T.players[id], dt);
    SHOW.update(dt);
    if (this.ump) {
      const U = this.ump; if (U.dodge > 0) { U.dodge -= dt; U.pos[0] += Math.sign(U.pos[0]) * 2.7 * dt; } // out of the catcher's way
      if (this.phase === 'play' && FLD.ball.state !== 'none' && !/^ump/.test(U.anim.k)) { const b = FLD.ball; const want = Math.atan2(b.pos[0] - U.pos[0], b.pos[2] - U.pos[2]); let d = want - U.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); U.yaw += d * Math.min(1, dt * 6); }
      else if (this.phase !== 'play' && this.phase !== 'scene') U.yaw = PI;
      animatePlayer(U, dt);
    }
    if (POST.satK !== undefined && !(this.phase === 'flight' && this.pitch && this.pitch.slowmo)) { POST.satK = lerp(POST.satK, 1, 1 - Math.exp(-dtReal * 6)); if (POST.satK > 0.97) POST.satK = undefined; } // colour comes back when time does
    if (this.phase === 'scene') { this.uScene(dt); return; }
    if (FLD.quicksand > 0) FLD.quicksand -= dt;
    switch (this.phase) {
      case 'halfStart': return this.uHalfStart(dt);
      case 'batterUp': return this.uBatterUp(dt);
      case 'pre': return this.uPre(dt);
      case 'windup': return this.uWindup(dt);
      case 'flight': return this.uFlight(dt);
      case 'aim': return this.uAim(dtReal);
      case 'play': fieldUpdate(dt); return;
      case 'result': return this.uResult(dt);
      case 'halfEnd': return this.uHalfEnd(dt);
      case 'gameOver': return;
    }
  },

  uHalfStart(dt) {
    if (this.phaseT === dt || this.phaseT <= dt + 1e-6) {
      FLD.fielders = this.fld.pos; FLD.runners = []; FLD.ball.reset();
      this.outs = 0; this.balls = 0; this.strikes = 0;
      for (const T of this.teams) for (const id in T.players) { const p = T.players[id]; p.sprite.visible = false; p.task = null; p.hasBall = false; p.aegis = true; }
      placeDefense();
      for (const T of this.teams) for (const id in T.players) { const p = T.players[id]; if (!p.ko) p.hp = Math.min(p.maxHp, p.hp + TUNE.rest); } // a breather between halves
      // healer passive
      for (const T of this.teams) for (const id in T.players) { const p = T.players[id]; if (p.hero.passive.id === 'healer' && !p.ko && isActive(T, p)) for (const k in T.players) { const q = T.players[k]; if (!q.ko) q.hp = Math.min(q.maxHp, q.hp + 10); } }
      this.camMode = 'overview';
      const extra = this.inning > this.innings; UI.banner(`${extra ? '延長' : ''}${this.inning}局${this.half ? '下' : '上'}`, extra ? '突破僵局：二壘有人開始' : `${this.bat.meta.name} 進攻`, this.bat.meta.color, 1.7);
      SFX.horn();
      UI.say(`${this.inning}局${this.half ? '下' : '上'}，${this.bat.meta.name}進攻。` + (this.inning > 1 || this.half ? `比數 ${this.scoreLine()}` : `比賽開始！${TOUR.info[PARK.id] ? TOUR.info[PARK.id].say : ''}`), 1);
      TRIX.set(); this.rollWeather();
      if (ST.broken && this.inning * 2 + this.half > (ST.brokenAt || 0) + 1) ST.broken = 0;
      if (ST.blimp && ST.blimp.hit && R.time - ST.blimp.hit > 20) ST.blimp.hit = 0;
      if (this.inning > this.innings) { // 突破僵局: the last man of the order starts on second
        for (let k = 1; k <= 9; k++) { const p = this.bat.order[(this.bat.idx + 9 - k) % 9]; if (!p || p.ko) continue; p.pos = vcopy(basePos(2)); p.setAnim('stand'); p.sprite.visible = true; faceToward(p, [0, 0, 0]); FLD.runners.push({ pl: p, base: 2, s: 0, dir: 0, state: 'base', tgt: 2 }); UI.say(`延長賽突破僵局制：${p.hero.name}直接站上二壘。`, 2); break; }
      }
      if (!this.autoAll) MUSIC.play(this.song());
      this.fld.line[this.inning - 1] = this.fld.line[this.inning - 1] || 0;
      this.bat.line[this.inning - 1] = this.bat.line[this.inning - 1] || 0;
      drawScoreboard(this);
      UI.updateHud();
    }
    if (this.phaseT > 1.9) this.setPhase('batterUp');
  },

  nextBatter() {
    const T = this.bat;
    for (let k = 0; k < 9; k++) {
      const p = T.order[T.idx % 9]; T.idx = (T.idx + 1) % 9;
      if (p && !p.ko && !p.gone && !FLD.runners.some(r => r.pl === p)) return p; // (somebody running for a man who was knocked out cannot bat as well)
    }
    return null;
  },
  // knocked out between two pitches: another man finishes his turn, and the count stays as it is
  relieveBatter() {
    const B = this.batter, T = this.bat, on = FLD.runners.map(r => r.pl), ok = p => p && !p.ko && !p.gone && !on.includes(p); let p = [B.subBy].concat(T.bench.filter(s => !s.inGame)).find(ok);
    if (p && !T.order.includes(p)) this.subIn(T, B, p, 'bat'); p = p || this.freeMan(); if (!p) return; B.sprite.visible = false; this.batter = p; this.standIn(p); UI.say(`${B.hero.name}打不下去了，${p.hero.name}上來接著打。`, 1);
  },
  uBatterUp(dt) {
    if (this.phaseT <= dt + 1e-6) {
      const T = this.bat;
      let b = this.nextBatter();
      if (!b) { this.endGameKO(this.half); return; }
      this.batter = b; b = TAC.manage() || b; this.balls = 0; this.strikes = 0; this.picks = 0; TAC.atBat(b); T.bunt = false; T.buntPlan = null; FLD.buntD = false;
      for (const r of FLD.runners) { r.s = 0; r.stealing = r.bluff = false; }
      this.clearStatus();
      if (T.armed && T.armed.kind === 'bat') { T.armed = null; T.gauge = 100; UI.updateGauges(); }
      this.standIn(b); const P = this.fld.pos.P;
      this.camMode = this.isUserOffense() ? 'bat' : (this.isUserDefense() ? 'pitch' : 'bat');
      UI.updateHud(); drawScoreboard(this);
      GAG.warm(0.22);
      // ---- story beats: rival showdown, awakening ----
      for (const T2 of this.teams) for (const id in T2.players) T2.players[id].awake = false;
      this.clutch = null;
      if (!this.autoAll) { // the whole stand sings his song; when you are in the field the visitors get one time through
        MUSIC.clutch(false); MUSIC.play('c_' + b.id, this.isUserDefense() ? { then: PARK.tune() } : null); const nb = T.order[T.idx % 9]; if (nb) MUSIC.load('c_' + nb.id);
      }
      const shots = [];
      const rv = this.rivalFor(P, b);
      this.rival = rv;
      if (rv) {
        this.rivalsDone[rv.key] = true;
        this.gauge(this.teams[0], 20); this.gauge(this.teams[1], 20);
        shots.push({ kind: 'vs', p: P, b, theme: rv.theme, dur: 2.1, sfx: () => { SFX.rival(); MUSIC.duck(1.6); } },
          { kind: 'face', who: P, line: rv.lp, dur: lineDur(rv.lp), face: 'proud' },
          { kind: 'bat', who: b, line: rv.lb, dur: lineDur(rv.lb), face: 'effort' });
        UI.say(`宿敵對決！${P.hero.name}對上${b.hero.name}，雙方必殺槽 +20%`, 2);
      }
      if (b.awakeNext) {
        const why = b.awakeNext; b.awakeNext = null; b.awake = true;
        const pool = AWAKE_LINES[why.kind], line = pool[Math.floor(rand() * pool.length)].replace('{n}', why.n || '');
        shots.push({ kind: 'bat', who: b, line, stamp: '覺醒', face: 'cast', dur: lineDur(line) + 0.3, sfx: () => { SFX.awaken(); FX.awaken(b); } });
        UI.say(`${b.hero.name}覺醒了！這個打席力量與擊球時機都提升`, 2);
      }
      if (MAIN.debug && (rv || b.awake)) console.log('LOG story', rv ? rv.key : '', b.awake ? 'awake ' + b.hero.name : '');
      if (!shots.length && GAG.roll(0.05, ['invader'])) GAG.invader();
      if (shots.length && !this.autoAll) this.startCut(shots);
      // at-bat intro: front close-up of the batter with name and batting style (tap to skip)
      else if (!this.autoAll) { this.introT = 1.7; UI.intro(b, T); UI.say(this.batterLine(b), 0); }
    }
    if (this.phaseT > 1.0 && !(this.introT > 0)) { this.setPhase('pre'); this.aiPitchT = 0.8 + rand() * 0.9 + (this.delayPitch || 0) + TAC.pause(); this.delayPitch = 0; this.checkClutch('start'); }
  },
  umpPlace() { const U = this.ump; if (!U) return; U.pos = [this.batter && this.batter.hero.bats === 'L' ? -0.48 : 0.48, 0, 2.25]; U.yaw = PI; U.dodge = 0; },
  // batter in the box, umpire behind him, pitcher on the mound
  standIn(b) {
    const L = b.hero.bats === 'L', P = this.fld.pos.P;
    b.pos = [L ? 0.95 : -0.95, 0, 0.08]; b.yaw = L ? -PI / 2 : PI / 2;
    b.sprite.visible = true; b.anim = { k: 'bat', t: 0 }; b.animT = 0; b.act = undefined; b.out = false; // his entrance starts from the beginning
    this.hideIdleBatters();
    if (this.ump) { this.umpPlace(); this.ump.setAnim('stand'); }
    P.pos = vcopy(DEF_POS.P); P.yaw = 0; P.setAnim('pstand'); UI.batterCard(b, P);
  },
  skipIntro() { if (this.introT > 0) { this.introT = 0; UI.hideIntro(); } },
  scoreLine() { const [a, h] = this.teams; return `${a.meta.short} ${a.runs}：${h.runs} ${h.meta.short}`; },
  contactLine(B, la, spray, ev, hr) {
    const nm = B.hero.name;
    if (hr) return `${nm}擊中了！這一球很高、很遠——！`;
    const dir = spray < -28 ? '左外野' : spray < -10 ? '左中間' : spray <= 10 ? '中外野' : spray <= 28 ? '右中間' : '右外野';
    const gdir = spray < -14 ? '三游間' : spray < 0 ? '游擊方向' : spray <= 14 ? '二壘方向' : '一二壘間';
    if (la < 8) return `${nm}打成${ev > 38 ? '強勁的' : ''}滾地球，往${gdir}！`;
    if (la < 24) return `${nm}${ev > 40 ? '一記強勁的' : '擊出'}平飛球，往${dir}飛去！`;
    if (la > 55) return `${nm}打成高高的內野飛球……`;
    return `${nm}擊出高飛球，往${dir}！`;
  },
  // weather for the half inning: from the 2nd half inning on, 25% of the time
  rollWeather() {
    const first = this.inning === 1 && this.half === 0;
    let kind = null;
    const own = PARK.def.w8; if (first || rand() >= 0.3) kind = null; else if (own) { /* a park with a sky of its own has only that: no rain under the sea */ const L = Object.keys(own); let r = rand() * L.reduce((a, k) => a + own[k].w, 0), i = 0; while (i < L.length - 1 && (r -= own[L[i]].w) > 0) i++; kind = L[i]; } else { const r = rand(); kind = r < 0.19 ? 'rain' : r < 0.38 ? 'wind' : r < 0.52 ? 'fog' : r < 0.66 ? 'storm' : r < 0.84 ? 'snow' : 'fish'; }
    if (MAIN.forceW8 !== undefined) kind = MAIN.forceW8 || null;
    W8set(kind);
    if (!kind) return;
    const W = WEATHER[kind];
    if (!this.autoAll) setTimeout(() => { if (G === this && W8.kind === kind && !this.cut) { UI.banner('天候異變', `${W8label()}：${W8desc()}`, W.chip, 2.3); if (kind === 'storm') SFX.thunder(); else if (kind === 'wind' || kind === 'snow') SFX.wind(); else if (kind === 'fish') SFX.splat(); } }, 1900);
    UI.say(`天候異變！${W8label()}，${W8desc()}。`, 2);
  },
  batterLine(b) {
    const T = this.bat, n = T.order.indexOf(b) + 1;
    const on = [1, 2, 3].filter(k => FLD.runners.some(r => r.base === k && r.state !== 'out' && r.state !== 'scored'));
    const bases = on.length === 3 ? '滿壘' : on.length ? on.map(k => '一二三'[k - 1]).join('、') + '壘有人' : '壘上無人';
    return `${OUTS_TXT[this.outs] || ''}${bases}，${n > 0 ? `第${n}棒` : ''}${b.hero.name}上場打擊。`;
  },
  rivalFor(P, B) {
    if (!P || !B) return null;
    for (const r of RIVALS) if (r.p === P.id && r.b === B.id) { const key = r.p + '-' + r.b; if (!this.rivalsDone[key]) return Object.assign({ key }, r); }
    return null;
  },
  // ---------------- cinematic cuts ----------------
  // shot: { kind: 'vs' | 'face' | 'bat' | 'cutin', who, line, stamp, dur, sfx }
  startCut(shots, done) {
    if (this.autoAll || !shots || !shots.length) { if (done) done(); return false; }
    this.skipIntro();
    this.cut = { shots, i: 0, t: 0, done }; EMO.clear();
    UI.cutShot(shots[0]); if (shots[0].face && shots[0].who) setFace(shots[0].who, shots[0].face, shots[0].dur + 0.2); if (shots[0].sfx) shots[0].sfx(); if (shots[0].begin) shots[0].begin();
    return true;
  },
  advanceCut(all) {
    const c = this.cut; if (!c) return;
    if (!all && !UI.cutTypeDone()) { UI.cutFinishType(); return; }
    if (c.shots[c.i].finish) c.shots[c.i].finish();
    c.i++; c.t = 0;
    if (all || c.i >= c.shots.length) {
      this.cut = null; UI.cutEnd();
      if (c.done) c.done();
      if (this.deferredPitch) { const prm = this.deferredPitch; this.deferredPitch = null; this.beginPitch(prm); }
      return;
    }
    const s = c.shots[c.i]; UI.cutShot(s); if (s.face && s.who) setFace(s.who, s.face, s.dur + 0.2); if (s.sfx) s.sfx(); if (s.begin) s.begin();
  },
  uCut(dt) {
    const c = this.cut, s = c.shots[c.i];
    c.t += dt; if (s.tick) s.tick(c.t, dt); if (this.cut !== c) return;
    if (c.t >= (s.dur || 2.4)) { UI.cutFinishType(); this.advanceCut(); }
  },
  // a special move: its own little scene plays, the game waits, then after() makes it count
  specialCut(pl, a, after) {
    UI.say(`${pl.hero.name}發動${pl.hero.delivery && pl === this.fld.pos.P ? '魔球' : '必殺技'}「${a.name}」！`, 2);
    if (this.autoAll) { if (after) after(); return; }
    const s = makeCast(pl, a); if (!s) { if (after) after(); return; } MUSIC.duck(s.dur); this.startCut([s], after);
  },
  // 關鍵時刻: bases loaded / last inning, behind (or tied at home) / two outs, full count
  checkClutch(when) {
    if (this.clutch) return; // both sides give all they have: pitches 4% faster, batted balls 6% harder
    const T = this.bat, O = this.fld, key = this.inning + '-' + this.half;
    const on = k => FLD.runners.some(r => r.base === k && r.state !== 'out' && r.state !== 'scored');
    let why = null, id = null;
    if (when === 'count') { if (this.outs === 2 && this.balls === 3 && this.strikes === 2) { why = '兩出局・滿球數'; id = 'full' + key + '-' + T.idx; } }
    else if (on(1) && on(2) && on(3)) { why = '滿壘！'; id = 'loaded' + key; }
    else if (this.inning >= this.innings && ((T.runs < O.runs && O.runs - T.runs <= 3) || (this.half === 1 && T.runs === O.runs))) { why = T.runs < O.runs ? `最終局・落後 ${O.runs - T.runs} 分` : '最終局・同分'; id = 'last' + key; }
    if (!why) return;
    this.clutch = { why }; if (this.clutchSeen[id]) return; this.clutchSeen[id] = true;
    if (this.autoAll) return;
    const show = () => { if (!G || G !== this) return; UI.banner('關鍵時刻', `${why}　球速、打擊力都提升`, '#ff5a3a', 1.9); EMO.show(this.batter, 'fire', 2.4, 0.5); EMO.show(this.fld.pos.P, 'sweat', 2.4, 0.5); const P = this.fld.pos.P, B = this.batter; setFace(B, 'effort', 4); if (P) setFace(P, 'scared', 4); SHOW.after(2.0, () => COS(() => { if (this.phase !== 'pre' && this.phase !== 'windup' || STAGE.panels.length) return; if (this.isUserDefense()) STAGE.panel(B, { face: 'effort', pose: 'angry', text: ['來啊！', '這球我要了！', '別想逃！'][Math.floor(rand() * 3)], side: 1, sec: 1.7, top: 0.3, back: ['flames', ['#8a1016', '#ff4a1c', '#ffb020']] }); else if (P) STAGE.panel(P, { face: 'scared', pose: 'scared', text: ['冷靜……冷靜……', '不能投歪……', '手在抖……'][Math.floor(rand() * 3)], side: B.hero.bats === 'L' ? -1 : 1, sec: 1.7, top: 0.3, back: ['stripes', ['#3b4a78', '#4d5e92', '#5f71a8']] }); })); SFX.taiko(); SFX.cheer(1.4); ST.cheerTarget = 1; MUSIC.clutch(true); };
    if (when === 'count') setTimeout(show, 950); else show();
    UI.say(`關鍵時刻！${why}，${this.batter.hero.name}站上打擊區，全場沸騰！`, 2);
  },
  // put-out batters / runners walk off: only the batter and the runners stay on the field
  hideIdleBatters() {
    const T = this.bat;
    const onBase = new Set(FLD.runners.filter(r => r.state !== 'out' && r.state !== 'scored').map(r => r.pl));
    for (const id in T.players) { const p = T.players[id]; if (p !== this.batter && !onBase.has(p)) p.sprite.visible = false; }
    const F = this.fld, up = Object.values(F.pos); for (const id in F.players) { const p = F.players[id]; if (!up.includes(p) && !p.koFly) p.sprite.visible = false; } // nor does anybody without a position stay out there
  },

  // ---------------- pre-pitch ----------------
  uPre(dt) {
    const P = this.fld.pos.P;
    if (!P || P.ko) { this.replacePitcher(); return; }
    if (this.holdT > 0) this.holdT -= dt; if (P.busy > 0) P.busy -= dt; else P.setAnim('pstand');
    if (this.phaseT <= dt + 1e-6) {
      if (MAIN.gaugeCheat) { for (const T of this.teams) T.gauge = 100; }
      UI.prePitch();
      if (this.balls + this.strikes === 0) EMO.prePitch();
      FLD.buntD = false; if (!this.humanOff()) { this.bat.bunt = false; AI.preBatting(this); AI.preRunning(this); }
    }
    this.waitTick(dt); if (this.phase !== 'pre') return;
    TAC.leads(dt); TAC.settle(dt); if (!this.humanOff()) TAC.planTick(dt);
    if (this.phaseT <= dt + 1e-6 && !this.cut && TAC.wantIBB()) { this.intentionalWalk(); return; }
    if (this.phaseT <= dt + 1e-6 && this.balls + this.strikes === 0 && !this.batter.awake && !this.cut && !this.bat.armed && GAG.roll(0.03, ['poop'])) GAG.poop(this.batter);
    else if (this.phaseT <= dt + 1e-6 && !this.cut && !this.bat.armed && !this.fld.armed && !FLD.runners.some(r => r.stealing) && GAG.roll(0.028, ['fart', 'phone'])) { if ((GAG.force || (rand() < 0.5 ? 'fart' : 'phone')) === 'fart') GAG.fart(); else GAG.phoneCall(); }
    if (!this.humanDef() && !this.padOpen && !this.cut && !(this.holdT > 0)) {
      if (TAC.watch(dt)) return;
      this.aiPitchT -= dt;
      if (this.aiPitchT <= 0) { const prm = AI.choosePitch(this); this.beginPitch(prm); }
    }
  },
  beginPitch(prm) {
    this.waitT[0] = this.waitT[1] = 0; this.held = false; this.heldPitch = null;
    if (this.phase !== 'pre') return;
    if (this.cut) { this.deferredPitch = prm; return; } // a cut-in is playing: pitch right after it
    if (this.holdT > 0) { const g = this, h = this.holdT; this.holdT = 0; this.aiPitchT = 9; setTimeout(() => { if (G === g && g.phase === 'pre') g.beginPitch(prm); }, h * 1000); return; } // let them finish what they are doing
    this.pendingPitch = prm;
    const P = this.fld.pos.P;
    P.setAnim('pitch'); P.anim.dur = (P.hero.delivery && P.hero.delivery.type === 'tornado') ? 1.25 : 1.05;
    P.anim.bowShot = !!(P.hero.archer && this.fld.armed && this.fld.armed.kind === 'pitch'); // the bow comes out only for 射日神箭
    if (this.ump) this.ump.setAnim('umpSet');
    this.pathPreview = null;
    if (prm.shape) {
      const pose = playerPose(P, P.anim.dur * PITCH_REL_T), J = solveSkeleton(pose, P.sprite.look);
      const P0 = P.sprite.localToWorld(P.hero.throws === 'L' ? J.haL : J.haR), P1 = [prm.target[0], prm.target[1], 0];
      this.pathPreview = Array.from({ length: 21 }, (_, i) => { const s = i / 20, o = shapeOffset(prm.shape, s); return [P0[0] + (P1[0] - P0[0]) * s + o[0], P0[1] + (P1[1] - P0[1]) * s + o[1], P0[2] + (P1[2] - P0[2]) * s]; });
    }
    this.setPhase('windup');
    UI.hidePitchUI(); if (!this.humanOff()) TAC.showBunt();
    // steals take off
    for (const r of FLD.runners.slice().sort((x, y) => y.base - x.base)) if (r.stealing && FLD.runners.some(o => o.base === r.base + 1 && !o.stealing)) { r.stealing = false; r.plan = null; } // the next bag is taken after all
    for (const r of FLD.runners) { if (r.plan && r.plan.go && rand() < 0.4) r.stealing = true; r.plan = null; r.bluff = false; if (r.stealing) { r.dir = 1; r.tgt = r.base + 1; r.state = 'run'; r.stealStart = true; r.delay = rand() * 0.2 + (rand() < 0.18 ? 0.24 : 0); } } // a good jump, or not so good
  },
  uWindup(dt) {
    const P = this.fld.pos.P;
    // runners on steal move
    for (const r of FLD.runners) if (r.stealing) runnerUpdate(r, dt); TAC.leads(dt, 0.4); TAC.creep(dt);
    if (P.anim.t >= P.anim.dur * PITCH_REL_T) this.releasePitch();
  },
  releasePitch() {
    const P = this.fld.pos.P, B = this.batter;
    const prm = this.pendingPitch;
    // release point from hand
    const pose = playerPose(P, P.anim.dur * PITCH_REL_T);
    const J = solveSkeleton(pose, P.sprite.look);
    const hand = P.hero.throws === 'L' ? J.haL : J.haR;
    let P0 = P.sprite.localToWorld(hand);
    P0[1] = Math.max(0.6, P0[1]);
    if (P.hero.passive.id === 'shiftyRelease') P0 = vadd(P0, [rrange(-0.5, 0.5), rrange(-0.3, 0.4), 0]);
    let kmh = prm.kmh * (P.aged ? 0.78 : 1) * (0.9 + 0.1 * P.stamina); if (P.momCall) { P.momCall = 0; kmh *= 0.86; } if (this.clutch) kmh *= 1.04; if (P.hurt) kmh *= 0.95; // his mind is elsewhere; or very much here
    const tgt = vcopy(prm.target);
    const p = { P0, P1: [tgt[0], tgt[1], 0], B: [prm.brk[0], prm.brk[1], 0], kmh, special: prm.special || null, type: prm.type };
    if (prm.shape) { // the user's drawn path: straight line plus the drawn bends
      const sh = prm.shape, A0 = vcopy(P0), A1 = vcopy(p.P1);
      p.shape = sh;
      p.fn = (s) => { if (s > 1) return null; const o = shapeOffset(sh, s); return [A0[0] + (A1[0] - A0[0]) * s + o[0], Math.max(0.06, A0[1] + (A1[1] - A0[1]) * s + o[1]), A0[2] + (A1[2] - A0[2]) * s]; };
      const pk = a => a.reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m, 0);
      p.B = [pk(sh.ox), pk(sh.oy), 0]; // how much it moves (makes it harder for the CPU batter)
    }
    p.T = vdist(P0, p.P1) / kmh2sim(kmh);
    ABIL.modifyPitch(p, P, B, this);
    p.t = 0;
    this.pitch = p;
    if (!p.special && !p.clones && !(this.bat.armed && this.bat.armed.kind === 'bat') && !FLD.runners.some(r => r.stealing) && GAG.roll(0.035, ['melon', 'bun', 'bomb', 'chicken', 'clock'])) GAG.junk(p);
    const b = FLD.ball; b.reset(); b.state = 'pitch'; b.pos = vcopy(P0); b.special = p.special;
    P.pitches++; P.stamina = Math.max(0, P.stamina - 1 / (P.hero.stats.sta || 60) * (prm.effort || 1));
    this.swing = null;
    this.setPhase('flight');
    SFX.whoosh(0.6 + kmh / 400);
    FX.onPitchRelease(p, P0); guard(() => MOVE.release(p, P));
    // only CPU batters get a swing plan (a leftover plan used to make the user's batter swing by itself)
    this.aiSwing = this.humanOff() ? null : this.bat.bunt ? TAC.planBunt(p) : AI.planSwing(this, p); TAC.seen(B, p);
    if (this.isUserOffense()) UI.hideHint(); // keep the zone clear while the ball is coming
  },

  // ---------------- flight ----------------
  uFlight(dt) {
    const p = this.pitch, b = FLD.ball, z0 = b.pos[2];
    p.t += dt;
    b.pos = pitchPos(p, p.t); guard(() => MOVE.flight(p, dt));
    for (const r of FLD.runners) if (r.stealing) runnerUpdate(r, dt); TAC.leads(dt, 1.7); TAC.creep(dt);
    // AI swing commit
    if (this.aiSwing && !this.swing && p.t >= this.aiSwing.commitT && z0 < 0.95 * MTR) this.doSwing(this.aiSwing); // (nobody starts to swing at a ball that has gone by)
    // contact moment
    if (this.swing && !this.swing.done && p.t >= this.swing.contactT) { this.swing.done = true; if (!this.swing.user && z0 > 0.95 * MTR) this.swing.hit = false; else if (this.resolveContact()) return; } // (the computer does not get to hit it out of the mitt)
    // HBP check near batter plane
    const B = this.batter;
    if (!p.hbpChecked && !p.junk && b.pos[2] > B.pos[2] - 0.05) {
      p.hbpChecked = true;
      const bs = B.hero.look.scale || 1, dx = Math.abs(b.pos[0] - B.pos[0]) / bs; // (his own size: a giant does not get hit by strikes)
      if (dx < 0.3 && b.pos[1] < 1.3 * bs && !(this.swing && this.swing.done && this.swing.hit)) { this.hitByPitch(); return; }
    }
    // reached catcher
    if (b.pos[2] >= 0.95 || p.t > p.T + 0.5) this.callPitch();
  },
  doSwing(sw) {
    if (this.swing || this.phase !== 'flight' && this.phase !== 'windup') return;
    const p = this.pitch;
    const t0 = this.phase === 'flight' ? Math.max(0, (sw.at !== undefined ? Math.min(sw.at, p.t) : p.t) - (sw.early || 0)) : -0.05;
    // the player's press IS the moment of contact (what you see is what you hit); CPU swings still take the bat's travel time
    this.swing = { commitT: t0, contactT: t0 + (sw.user || sw.bunt ? 0 : SWING_LAG * (sw.lagMul || 1)), angle: sw.angle, power: sw.power, user: !!sw.user, bunt: !!sw.bunt, side: sw.side || 1 };
    const B = this.batter; if (sw.bunt) return; // the bat is there already
    B.setAnim('swing', { dur: 0.36, up: clamp(sw.angle / 45, -1, 1), pre: batterLoadAmt(B) });
    if (B.hero.archer && p) FX.arrowShot(B, pitchPos(p, Math.max(this.swing.contactT, 0.05)));
    SFX.swing();
  },
  resolveContact() {
    if (this.pitch.junk) { if (Math.abs(this.swing.contactT - this.pitch.T) < 0.16) { this.swing.hit = true; GAG.junkDone(true); return true; } this.swing.hit = false; return false; }
    const p = this.pitch, B = this.batter, P = this.fld.pos.P, b = FLD.ball;
    const plate = pitchPos(p, p.T);
    const dtT = this.swing.contactT - p.T; // + late
    let W = 0.062 * this.diff.win * (this.swing.user ? 1.2 : 1) * (0.85 + B.st.con * 0.032);
    const ctx = { W, dt: dtT, plate, power: this.swing.power, angle: this.swing.angle, B, P, pitch: p, auto: false, reach: true };
    ABIL.modifyContact(ctx, this);
    if (B.awake) ctx.W *= 1.12; // awakened batter: a wider timing window
    if (B.stinkT) { B.stinkT = 0; ctx.W *= 0.85; } // tears in his eyes
    if (B.hero.archer) ctx.W *= 1.15; // 百步穿楊: an arrow is easier to put on the ball than a bat
    if (this.swing.bunt) ctx.W *= 2; // just let the ball come to the bat
    W = ctx.W;
    let dtE = ctx.dt;
    // reach check
    const L = B.hero.bats === 'L';
    const user = this.swing.user;
    // the user's bat locks onto the ball: strike or ball, only the timing decides (CPU batters still struggle with bad pitches)
    if (!user && !ctx.auto && (Math.abs(plate[0]) > 0.72 || plate[1] < 0.05 || plate[1] > 1.45)) ctx.reach = false;
    if (ctx.auto) dtE = clamp(dtE, -W * 0.5, W * 0.5);
    const lim = W * 1.75;
    if (this.swing.user && this.isUserOffense()) UI.timing(ctx.reach ? dtE : null, W);
    if (!ctx.reach || Math.abs(dtE) > lim) { this.swing.hit = false; ABIL.onWhiff(this, B, P, p); return false; }
    // contact!
    let q = 1 - Math.abs(dtE) / lim;
    if (!user) q = clamp(q * (1 - Math.max(0, Math.abs(plate[0]) - 0.3) * 0.9) * (1 - Math.max(0, plate[1] - 1.0) * 0.8) * (1 - Math.max(0, 0.3 - plate[1]) * 1.2), 0, 1);
    if (ctx.qMin) q = Math.max(q, ctx.qMin);
    this.swing.hit = true;
    const C = { q, dtE, lim, plate, ctx, hs: L ? -1 : 1 };
    if (this.swing.bunt) { this.launchContact(C, { bunt: true, side: this.swing.side, power: 0 }); return true; }
    if (this.swing.user) {
      // still holding the screen: slow motion + power bar, slide to aim, let go to hit
      if (this.held && !this.swing.released) { this.beginAim(C); return true; }
      // tapped and let go too early: a weak poke, timing decides the direction
      this.launchContact(C, { power: 0.38 });
      if (this.isUserOffense() && (!this.tapHint || this.tapHint < 3)) { this.tapHint = (this.tapHint || 0) + 1; UI.hint('按住不放：打中後滑動瞄準，放開那一刻決定力氣', 2.4); }
      return true;
    }
    this.launchContact(C, null);
    return true;
  },
  // ---------- user batting: aim + power after contact ----------
  beginAim(C) {
    const B = this.batter;
    const SW = sweetOf(B.hero);
    this.aim = { C, t: 0, dx: 0, dy: 0, power: 0, origin: this.isUserOffense() ? INPUT.last() : null, speed: SW.spd, sw: SW }; const mine = this.isUserOffense(); // dx, dy: how far the finger has slid, -1 .. 1
    this.setPhase('aim');
    this.slowmo = 0.05; this.slowT = 0;
    const b = FLD.ball; b.pos = vcopy(C.plate); b.pos[2] = -0.25;
    if (B.anim.k === 'swing') { B.anim.t = (B.anim.dur || 0.36) * 0.5; B.poseKeyRaw = null; } // freeze on the bat meeting the ball
    if (mine) UI.showPower(true, SW); else UI.foeAims();
    FX.aimStart(vcopy(b.pos), C.q);
    SFX.contactTick(C.q);
  },
  uAim(dtReal) {
    const A = this.aim; if (!A) return;
    A.t += dtReal;
    const k = (A.t * A.speed) % 2;
    A.power = k < 1 ? k : 2 - k; // sweeps 0 -> 1 -> 0 ...
    if (this.isUserOffense()) UI.setPower(A.power);
    if (A.t > (NET.on ? 2.8 : 2.4)) this.releaseAim(); // finger held too long (two phones: his own lets go a little earlier, see NET)
  },
  releaseAim(dx, dy) {
    if (this.phase !== 'aim' || !this.aim) return;
    const A = this.aim; this.aim = null; if (dx !== undefined) { A.dx = dx; A.dy = dy; }
    UI.showPower(false); if (NET.on && !this.isUserOffense()) UI.hideHint();
    this.slowmo = 1;
    // the sweet spot is full power; the further off it, the weaker
    const SW = A.sw, d = Math.max(0, Math.abs(A.power - SW.c) - SW.w / 2), sweet = d === 0;
    const eff = sweet ? 1 : clamp(0.85 - d * 1.5, 0.2, 0.85);
    if (this.isUserOffense()) UI.timingWord(sweet ? '甜蜜點！' : d < 0.08 ? '差一點' : '力道偏了', sweet ? 'good' : d < 0.08 ? 'ok' : 'bad');
    this.launchContact(A.C, { power: eff, raw: A.power, sweet, dx: A.dx, dy: A.dy });
  },
  launchContact(C, U) {
    const p = this.pitch, B = this.batter, P = this.fld.pos.P, b = FLD.ball;
    const { q, dtE, lim, plate, ctx, hs } = C;
    const evBase = (21 + B.st.pow * 2.15) * TUNE.ev;
    let ev, la, spray; const bunt = !!(U && U.bunt);
    if (bunt) { [ev, la, spray] = TAC.buntBall(C, U.side); } else if (U) {
      // swinging after the ball reaches the plate eats into the power; a little early costs a little
      const late = clamp(dtE / lim, 0, 1), early = clamp(-dtE / lim, 0, 1);
      const pe = clamp(U.power - 0.55 * late - 0.15 * early, 0, 1);
      ev = evBase * (0.45 + 0.72 * pe) * (0.85 + 0.15 * q) + p.kmh * 0.03;
      const sx = U.dx !== undefined ? clamp(U.dx, -1, 1) : null;
      const sy = U.dy !== undefined ? clamp(-U.dy, -1, 1) : null;
      // up/down slide: fly ball / grounder; left/right slide: field direction (timing nudges pull / push a little)
      const off = ctx.ability ? 0 : offZone(plate); ev *= 1 - 0.4 * off; if (off > 0.25 && this.isUserOffense()) UI.timingWord(U.sweet ? '可惜是壞球' : '追打壞球', 'bad');
      la = (sy === null ? 6 + (plate[1] - 0.62) * 22 : 10 + sy * 24 + (plate[1] - 0.62) * 8) + gauss() * (3 + (1 - q) * 9) + (plate[1] > ZONE.top ? 12 : plate[1] < ZONE.bot ? -7 : 0) * off;
      spray = (sx === null ? (dtE / lim) * 60 * hs : sx * 40 + (dtE / lim) * 16 * hs) + gauss() * (4 + (1 - q) * 9);
      B.anim.up = clamp(la / 40, -0.6, 1);
      if (U.sweet) { ev *= 1.06; if (sy !== null && sy > 0.35) ev *= 1.08; } // sweet spot; a sweet fly ball carries extra
    } else {
      ev = evBase * ctx.power * (0.42 + 0.58 * Math.pow(q, 0.8)) + p.kmh * 0.03;
      la = 4 + ctx.angle * 0.5 + (plate[1] - 0.62) * 22 + gauss() * (4 + (1 - q) * 16);
      spray = (TUNE.spraySign || 1) * (dtE / lim) * 78 * hs + gauss() * 8; // early = pull side, late = opposite field
    }
    if (B.hero.passive.id === 'strengthBelt') ev *= 1.05;
    if (B.hero.archer && !ctx.ability) la = Math.min(la, 24); // the arrow drives the ball on a line
    if (B.awake) ev *= 1.12; if (this.clutch) ev *= 1.06; if (B.hurt) ev *= 0.93;
    ev *= ctx.evMul || 1;
    if (ctx.la !== undefined) la = ctx.la;
    if (ctx.spray !== undefined) spray = ctx.spray;
    // foul tips
    const foulBack = !bunt && q < 0.32 && rand() < 0.7 && !ctx.noFoul;
    if (foulBack) { ev *= 0.6; la = 35 + rand() * 40; spray = 180 + gauss() * 30; }
    // launch
    const dirH = [Math.sin(spray * DEG), 0, -Math.cos(spray * DEG)];
    const evW = ev * MTR, v = [dirH[0] * Math.cos(la * DEG) * evW, Math.sin(la * DEG) * evW, dirH[2] * Math.cos(la * DEG) * evW]; // ev itself stays in real metres a second
    b.reset(); b.pos = vcopy(plate); b.pos[2] = -0.25; b.vel = v; b.state = 'fly'; b.liftOn = la > 8; b.special = null;
    this.contact = { ev, la, spray, q, kmh: ev * 3.6, power: U ? U.power : null, bunt };
    this.lastCatch = null; this.putBy = null; this.star = null;
    ST.cheerTarget = q > 0.5 ? 0.6 : 0.2;
    // env
    const PH = PARK.def.phys; FLD.envMul = { dragMul: (W8.drag || 1) * PH.drag, liftMul: PH.lift, gravMul: PH.grav, roll: (W8.roll || 1) * PH.roll, wind: W8.kind === 'wind' ? [W8.wind[0], 0, W8.wind[1]] : null };
    if (B.hero.passive.id === 'stormWind') FLD.envMul.dragMul *= 0.82;
    if (P.hero.passive.id === 'headwind' && !P.ko) FLD.envMul.dragMul *= 1.25;
    FLD.quicksand = 0; this.strategyDelay = 0; this.gazeHold = null; FLD.settle = false; FLD.foul = false; FLD.phantomBall = null;
    for (const f of fielderList()) { f.burnHit = false; f.bowled = false; f.decided = false; f.runTo = null; f.onBase = null; f.hasBall = false; f.zapped = false; f.invDelay = false; f.catchCD = 0; f.killHit = false; f.cowHit = false; f.faceT = 0; f.noseT = 0; f.slipT = 0; }
    // batter becomes runner
    const br = { pl: B, base: 0, s: 0, dir: 1, tgt: 1, forced: true, isBatter: true, state: 'run', startBase: 0, delay: bunt ? 0.14 : 0.3 }; // a beat to show the follow-through
    FLD.runners.push(br);
    if (bunt) B.setAnim('bunt', {}); else B.setAnim('swing', { dur: 0.36, up: B.anim.up, t: Math.max(B.anim.t, U ? 0.18 : 0), pre: B.anim.pre || 0 });
    ABIL.onContact(this, B, P, b, ctx);
    // 殺人球: a sweet-spot liner or grounder that hurts whoever it hits (CPU batters get one on their best contact)
    const sweetHit = U ? !!U.sweet : (q > 0.85 && rand() < sweetOf(B.hero).w * 2.6);
    this.contact.sweet = sweetHit;
    if (sweetHit && !foulBack && !b.special && la < 22 && ev > 30) { b.killer = { hits: 0, dmg: Math.round(14 + ev * 0.45) }; b.glow = [1, 0.3, 0.15]; }
    if (sweetHit && !foulBack && la >= 22) b.glow = [1, 0.85, 0.3];
    if (B.hero.archer && !foulBack) b.arrow = ctx.ability === 'sunArrow' ? 'fire' : 'gold'; // the arrow rides in the ball
    // ---- impact feel: tiered hitstop / flash / speed lines / sound / haptics ----
    const hrBound = !b.special && !b.phantom && !(b.skyT > 0) && predictHR(b, FLD.envMul);
    const strong = U ? (U.sweet || U.power >= 0.75) : true;
    const tier = bunt ? 0 : hrBound ? 3 : ((q >= 0.8 && strong) || ev >= 42) ? 2 : q >= 0.45 ? 1 : 0;
    this.contact.tier = tier; this.contact.hrBound = hrBound;
    if (!foulBack) UI.say(bunt ? `${B.hero.name}短打！球${la > 14 ? '點高了' : `滾向${spray < 0 ? '三' : '一'}壘方向`}！` : this.contactLine(B, la, spray, ev, hrBound), hrBound ? 2 : 1);
    FX.impact(vcopy(b.pos), tier, q, ev, !!b.special);
    SFX.crack(q, ev, tier);
    this.camPrev = this.camMode;
    this.camHold = [0.08, 0.18, 0.32, 0][tier];
    if (hrBound) { this.launchCam = 1.35; this.slowK = 0; this.slowmo = 0.3; this.slowT = 1.35; br.delay = 0.6; ST.cheerTarget = 1; }
    this.camMode = 'field';
    if (!this.autoAll && !foulBack) MUSIC.play(this.song());
    this.setPhase('play');
    startBallInPlay(this.contact);
    SPD.launch(this.contact, foulBack);
    if (!foulBack) EMO.contact(P);
    if (!bunt) GAG.contact(B, P, b, ev, la, foulBack, hrBound);
  },
  callPitch() {
    if (this.pitch.junk) { GAG.junkDone(false); return; }
    const p = this.pitch, B = this.batter, b = FLD.ball;
    const plate = pitchPos(p, p.T);
    const sc = (B.hero.passive.id === 'tinyZone') ? 0.6 : 1;
    const zc = (ZONE.bot + ZONE.top) / 2, zh = (ZONE.top - ZONE.bot) / 2 * sc;
    const inZone = Math.abs(plate[0]) <= ZONE.x * (sc < 1 ? 0.75 : 1) && Math.abs(plate[1] - zc) <= zh;
    const swung = this.swing && !this.swing.hit;
    b.state = 'held'; const C = this.fld.pos.C; b.holder = C;
    if (C) { C.setAnim('catchP'); }
    let call;
    let good = inZone;
    if (this.umpDizzy && !swung) { this.umpDizzy = false; if (rand() < 0.75) { good = !inZone; GAG.tell('主審亂判', good ? '主審頭還在暈，把壞球判成好球！' : '主審頭還在暈，把好球判成壞球！'); } }
    if (swung || good) { call = 'strike'; this.strikes++; if (this.strikes === 2 && this.humanOff() && this.bat.bunt) { this.bat.bunt = false; if (this.isUserOffense()) UI.toast('兩好球，先取消短打'); } }
    else { call = 'ball'; this.balls++; }
    this.lastCall = call; this.fld.pos.P && tally(this.fld.pos.P, call === 'ball' ? 'sBall' : 'sStr'); if (p.special || p.love) guard(() => MOVE.caught(p, C, B, swung));
    // ---- catch feel: mitt pop, dust, umpire call ----
    const k3 = call === 'strike' && this.strikes >= 3 && !(B.hero.passive.id === 'rewind' && !this.rewindUsed[B.id]);
    const mitt = C ? vadd(C.pos, [0, 0.62, -0.3]) : vcopy(plate);
    FX.mittPop(mitt, p.kmh, call === 'ball' ? 0 : k3 ? 2 : 1, this.isUserDefense(), this.isUserOffense());
    SFX.mittPop(p.kmh, call === 'ball' ? 0 : k3 ? 2 : 1);
    if (this.ump) this.ump.setAnim(call === 'ball' ? 'stand' : k3 ? 'umpK' : 'umpStrike');
    this.gauge(this.fld, call === 'strike' ? 4 : 0); this.gauge(this.bat, call === 'ball' ? 4 : 0);
    // stealing play
    const stealing = FLD.runners.some(r => r.stealing && r.state === 'run');
    const past = TAC.wildMatters(this.strikes >= 3) && !(this.balls >= 4) && rand() < TAC.wildChance(p, plate); // 暴投 / 漏接
    if (this.strikes >= 3) {
      if (B.hero.passive.id === 'rewind' && !this.rewindUsed[B.id]) { this.rewindUsed[B.id] = true; this.strikes = 2; UI.banner('時光倒流', '這一球不算！', '#e8d080', 1.2); FX.rewind(); this.toNextPitch(1.2); return; }
      UI.flashCall('三振！', '#ff5a48', 'k', swung ? '揮棒落空' : '站著不動'); tally(this.fld.pos.P, 'sK'); tally(B, 'sAB'); tally(B, 'sSO');
      SFX.ump('strike3'); SFX.kSting(this.isUserDefense() || this.autoAll);
      { const Pn = this.fld.pos.P ? this.fld.pos.P.hero.name : '投手', pn = p.special ? '魔球' : `${Math.round(p.kmh)}公里的${PITCH_TYPES[p.type] ? PITCH_TYPES[p.type].name : '球'}`;
        UI.say(swung ? `三振！${Pn}一記${pn}，${B.hero.name}揮棒落空！` : `三振！${B.hero.name}看著${Pn}的${pn}進壘，站著不動。`, 1); }
      this.gauge(this.fld, 10);
      if (past && TAC.mayRun()) { this.startWild('k', true, plate); return; } // 不死三振: he may run for it
      const br = { pl: B, base: 0, s: 0, dir: 0, isBatter: true, state: 'base' };
      FLD.runners.push(br); recordOut(br, 'k');
      FLD.runners = FLD.runners.filter(r => r !== br);
      B.setAnim('sad'); EMO.strikeout(B, this.fld.pos.P, swung);
      if (past && this.outs < 3) { this.startWild('k', false, plate); return; }
      if (stealing && this.outs < 3) { this.startStealPlay(true); return; }
      this.toResult(1.4); crowdReact(this.fld.meta.id, 0.95, 1.8, -0.35);
      if (!swung && this.ump && GAG.roll(0.45, ['argue'])) GAG.argue(B);
      else if (this.outs < 3 && GAG.roll(0.14, ['slippers'])) GAG.slippers();
      return;
    }
    if (this.balls >= 4) {
      UI.flashCall('四壞球保送', '#9ad0ff'); SFX.ump('ball');
      UI.say(`四壞球，${B.hero.name}保送上一壘。`, 0);
      this.gauge(this.bat, 8); EMO.show(this.fld.pos.P, 'vein', 1.2); EMO.show(B, 'note', 1.2);
      tally(B, 'sBB'); tally(this.fld.pos.P, 'sPBB'); this.walk(B);
      return;
    }
    const spd = Math.round(p.kmh) + ' km/h';
    if (call === 'strike') UI.flashCall(swung ? '揮空！' : '好球！', '#ffd25a', 'strike', spd);
    else UI.flashCall('壞球', '#9ad0ff', 'ball', spd);
    SFX.ump(call);
    this.checkClutch('count');
    if (past) { this.startWild('pitch', false, plate); return; }
    if (stealing) { this.startStealPlay(); return; }
    this.toNextPitch(0.85);
    if (!swung && GAG.roll(0.018, ['lob'])) GAG.returnThrow();
  },
  startStealPlay(afterK) {
    // catcher throws on steal
    const C = this.fld.pos.C && !this.fld.pos.C.ko ? this.fld.pos.C : (this.fld.pos.P || null), b = FLD.ball;
    this.stealPlay = afterK ? 'k' : 'pitch';
    if (!C) { for (const r of FLD.runners) if (r.stealing) { r.base = Math.min(3, r.base + 1); r.s = 0; } this.toNextPitch(1); this.stealPlay = null; return; }
    this.camMode = 'field';
    FLD.playT = 0; FLD.endT = 0; FLD.catchFly = false; FLD.throwSel = null; FLD.settle = false;
    for (const r of FLD.runners) { r.startBase = r.base; r.forced = false; r.mustReturn = false; if (!r.stealing && r.s > 0.01) { r.dir = -1; r.state = 'run'; } }
    for (const f of fielderList()) { f.task = null; f.decided = false; f.runTo = null; }
    coverBases();
    b.state = 'held'; b.holder = C; C.hasBall = true; C.decided = false; C.thinkT = 0.06 + rand() * 0.16;
    // runner speed advantage
    this.setPhase('play');
  },
  // the pitch gets away and rolls to the backstop: everybody may try his luck
  startWild(kind, batterRuns, plate) {
    const b = FLD.ball, C = this.fld.pos.C, B = this.batter, sx = this.ump && this.ump.pos[0] > 0 ? -1 : 1, bad = Math.abs(plate[0]) > 0.45 || plate[1] < 0.12 || plate[1] > 1.25; // whose fault was it
    this.stealPlay = kind; this.wild = { bad, d3k: batterRuns }; this.camMode = 'field'; tally(bad ? this.fld.pos.P : C, bad ? 'sWP' : 'sPB');
    FLD.playT = 0; FLD.endT = 0; FLD.looseT = 0; FLD.outsThisPlay = 0; FLD.catchFly = false; FLD.throwSel = null; FLD.settle = false; FLD.foul = false; FLD.envMul = { dragMul: PARK.def.phys.drag, liftMul: 1, gravMul: PARK.def.phys.grav, roll: (W8.roll || 1) * PARK.def.phys.roll, wind: null }; TRIX.drop();
    for (const f of fielderList()) { f.task = null; f.decided = false; f.runTo = null; f.onBase = null; f.hasBall = false; f.catchCD = 0; f.dive = null; }
    b.reset(); b.pos = [plate[0] * 0.6 + sx * 0.5, 0.2, 1.35]; b.vel = [sx * rrange(2.4, 4.6) * MTR, 1.4 * MTR, rrange(4, 7.5) * MTR]; b.state = 'loose'; b.landed = true; b.firstLand = vcopy(b.pos); b.fairDecided = b.fair = true; b.fieldAt = 0;
    if (this.ump) { this.ump.dodge = 0.42; this.ump.setAnim('stand'); }
    if (C) { C.setAnim('hurt'); C.stun = 0.35; EMO.show(C, 'sweat', 1.6); }
    UI.flashCall(bad ? '暴投！' : '漏接！', '#ffb04a', 'ball', batterRuns ? '不死三振，快跑！' : ''); SFX.thud(); FX.burst(b.pos, [0.8, 0.65, 0.45], 14, 3);
    UI.say(batterRuns ? `三振，可是捕手沒接住！${B.hero.name}往一壘衝！` : bad ? `${this.fld.pos.P ? this.fld.pos.P.hero.name : '投手'}暴投，球滾到後面去了！` : `${C ? C.hero.name : '捕手'}漏接，球滾走了！`, 2);
    const occ = [false, false, false, false]; if (batterRuns) occ[0] = true; for (const r of FLD.runners) occ[r.base] = true;
    for (const r of FLD.runners) { r.startBase = r.base; r.mustReturn = false; r.cmd = null; r.wait = null; r.forced = batterRuns && forcedChain(r.base, occ); if (!(r.stealing && r.dir > 0)) { r.dir = r.forced ? 1 : r.s > 0.01 ? -1 : 0; r.tgt = r.base + 1; r.state = 'run'; } }
    if (batterRuns) FLD.runners.push({ pl: B, base: 0, s: 0, dir: 1, tgt: 1, forced: true, isBatter: true, state: 'run', startBase: 0, delay: 0.3 });
    this.setPhase('play'); FLD.pred = predictBall(b, 10, 1 / 30, FLD.envMul); FLD.predT = 0; assignDefense(true);
    for (const r of FLD.runners.slice().sort((x, y) => y.base - x.base)) if (!r.isBatter && !r.forced) TAC.tryAdvance(r, this.humanOff() ? 0.45 : 0.25);
  },
  // the pitcher throws over to first (or second, or third): whoever was leaning the wrong way is in trouble
  pickoff(r) {
    const P = this.fld.pos.P; if (this.phase !== 'pre' || this.cut || this.scene || this.holdT > 0 || this.padOpen && !NET.on || !P || P.ko || P.busy > 0 || r.state !== 'base' || r.base < 1) return false;
    this.picks = (this.picks || 0) + 1; UI.hidePitchUI(); UI.hideHint(); $('#toast').classList.remove('on'); this.stealPlay = 'pick'; this.camMode = 'field';
    FLD.playT = 0; FLD.endT = 0; FLD.looseT = 0; FLD.outsThisPlay = 0; FLD.catchFly = false; FLD.throwSel = null; FLD.settle = false; FLD.foul = false;
    for (const q of FLD.runners) { q.startBase = q.base; q.forced = false; q.mustReturn = false; q.wait = null; q.cmd = null; q.tgt = q.base; if (q !== r && q.s > 0.01) { q.dir = -1; q.state = 'run'; } }
    for (const f of fielderList()) { f.task = null; f.decided = false; f.runTo = null; f.onBase = null; f.hasBall = false; f.catchCD = 0; f.dive = null; }
    const b = FLD.ball; b.reset(); b.state = 'held'; b.holder = P; b.fairDecided = b.fair = true; P.hasBall = true; P.decided = true; coverBases();
    FLD.pick = { r, t: 0, back: clamp(0.17 + rand() * 0.16 - (r.pl.st.spd - 6) * 0.01 + (r.stealing || r.bluff ? rand() * (this.humanOff() ? 0.34 : 0.24) : 0), 0.05, 0.7) };
    r.stealing = r.bluff = false; r.plan = null; this.setPhase('play'); UI.flashCall('牽制！', '', 'ball'); SFX.whoosh(0.4);
    if (this.humanOff()) { this.slowT = 0.75; this.slowK = 0.35; } // a moment to react: a tap sends him back at once
    if (this.isUserOffense() && (this.pickHint = (this.pickHint || 0) + 1) < 4) UI.hint('牽制！點螢幕回壘！', 1.2, 'throw');
    return true;
  },
  walk(B) {
    B.sprite.visible = true; // forced advances
    const at = k => FLD.runners.find(r => r.base === k && r.state !== 'out' && r.state !== 'scored');
    const r1 = at(1), r2 = at(2), r3 = at(3);
    if (r1) { if (r2) { if (r3) this.forceScore(r3); r2.base = 3; } r1.base = 2; }
    FLD.runners = FLD.runners.filter(r => r.state !== 'scored');
    for (const r of FLD.runners) { r.s = 0; r.dir = 0; r.state = 'base'; r.stealing = false; if (r === r1 || r === r2) r.jog = 1; else r.pl.pos = vcopy(basePos(r.base)); }
    FLD.runners.push({ pl: B, base: 1, s: 0, dir: 0, state: 'base', tgt: 1, jog: 1 });
    if (this.playRuns.length) { UI.say(`滿壘保送！${this.playRuns.map(r => r.pl.hero.name).join('、')}被擠回本壘得分。比數 ${this.scoreLine()}`, 2); this.playRuns = []; }
    this.toResult(1.3, true);
  },
  forceScore(r) { r.state = 'scored'; r.pl.sprite.visible = false; this.addRun(r); },
  hitByPitch() {
    const p = this.pitch, B = this.batter;
    FLD.ball.state = 'none'; FLD.ball.visible = false;
    let dmg = 9 + p.kmh / 14;
    if (p.special) dmg = p.special === 'sunArrow' ? 48 : 32;
    const kind = FLD.ball.pos[1] < 0.18 ? 'low' : 'pitch';
    knockback(B, [B.hero.bats === 'L' ? 1 : -1, 0, 0.2], 3);
    UI.flashCall('觸身球!', '#ff9a4a'); tally(B, 'sHBP');
    FX.burst(vadd(B.pos, [0, 1, 0]), [1, 0.6, 0.3], 24); SFX.thud();
    const took = damage(B, dmg, kind, B.pos);
    this.gauge(this.bat, 12);
    UI.say(took ? `觸身球！${B.hero.name}被${Math.round(p.kmh)}公里的球砸中，受到 ${took} 點傷害。` : `觸身球！還好${B.hero.name}毫髮無傷。`, 1);
    if (!B.ko) SHOW.after(0.3, () => react(B, 'hurt', { force: 1 }));
    if (!B.ko && took) B.awakeNext = { kind: 'hbp' }; // he'll come back angry next time up
    const next = () => {
      if (B.ko) { // pinch runner
        const sub = this.bat.bench.find(p => !p.ko && !p.inGame && !p.gone);
        if (sub) { sub.pos = vcopy(B.pos); this.subIn(this.bat, B, sub); this.walk(sub); }
        else { const p = this.freeMan(); if (p) { p.pos = vcopy(B.pos); p.lift = 0; p.sprite.visible = true; UI.toast(`代跑：${p.hero.name}`); this.walk(p); } else this.toResult(1.4, true); }
        return;
      }
      this.walk(B);
    };
    if (!B.ko && took && this.fld.pos.P && !this.fld.pos.P.ko && GAG.roll(0.9, ['brawl'])) { GAG.brawl(B, next); return; }
    next();
  },
  // 故意保送: four fingers, and he takes his base
  intentionalWalk() {
    const B = this.batter, P = this.fld.pos.P; UI.hidePitchUI(); UI.hideHint(); UI.flashCall('故意保送', '#9ad0ff', 'ball'); SFX.ump('ball'); UI.say(`${this.fld.meta.name}故意保送${B.hero.name}，不跟他對決。`, 1);
    tally(B, 'sBB'); tally(P, 'sPBB'); this.gauge(this.bat, 8); EMO.show(B, 'vein', 1.4); this.walk(B);
  },
  toNextPitch(delay) { this.nextDelay = delay; this.setPhase('result'); this.resultKind = 'pitch'; },
  toResult(delay, newBatter = true) { this.nextDelay = delay; this.setPhase('result'); this.resultKind = 'batter'; },
  uResult(dt) {
    for (const r of FLD.runners) if (r.jog && !this.autoAll) { r.pl.setAnim(moveToward(r.pl, basePos(r.base), r.pl.runSpeed * 0.55, dt, 0.1) ? 'stand' : 'trot'); } // walked: they take their time
    if (this.phaseT < this.nextDelay) return;
    UI.updateHud();
    if (this.outs >= 3) { this.setPhase('halfEnd'); return; }
    if (this.checkWalkoff()) return;
    placeDefense();
    for (const r of FLD.runners) { if (r.jog) { r.jog = 0; r.pl.setAnim('stand'); } if (this.resultKind !== 'pitch') r.s = 0; r.pl.pos = runnerPos(r); r.pl.sprite.visible = true; }
    this.hideIdleBatters();
    if (this.resultKind === 'pitch') {
      // reset positions & next pitch
      for (const r of FLD.runners) { if (r.stealing) r.stealing = false; }
      if (this.batter.ko || this.batter.gone) this.relieveBatter(); const B = this.batter; B.setAnim('bat'); if (this.ump && Math.abs(this.ump.pos[0]) > 0.6) this.umpPlace();
      const C = this.fld.pos.C; if (C) C.setAnim(C.hero.stance && C.hero.stance.style === 'sumo' ? 'sumo' : 'squat');
      FLD.ball.state = 'none';
      this.setPhase('pre'); this.aiPitchT = 0.6 + rand() * 0.8 + TAC.pause();
    } else this.setPhase('batterUp');
  },

  // ---------------- play results ----------------
  clearStatus() {
    for (const T of this.teams) for (const id in T.players) { const p = T.players[id]; p.petrify = 0; p.stun = 0; p.sprite.tint = p.stoned ? p.sprite.tint : [1, 1, 1, 1]; p.flyVel = null; p.lift = 0; p.liftV = 0; }
    MOVE.over();
  },
  endPlay() {
    if (this.phase !== 'play') return; FLD.ask = FLD.hrAt = null; UI.ring(null);
    if (FLD.ball.hr && !FLD.ball.hrScored && !this.stealPlay && (!this.autoAll || MAIN.trotTest)) { this.clearStatus(); this.startTrot(); return; }
    this.clearStatus();
    const b = FLD.ball;
    FLD.throwSel = null; this.timeScale = 1; UI.hideThrowSelect(); UI.hideRunnerUI();
    const B = this.batter;
    const br = this.batterRunner();
    let label = '', col = '#ffffff', sac = null;
    if (this.stealPlay) {
      const kind = this.stealPlay; TAC.baseResult(this, kind); this.stealPlay = null; this.wild = null; FLD.pick = null;
      FLD.runners = FLD.runners.filter(r => r.state !== 'out' && r.state !== 'scored'); TAC.sortOut();
      for (const r of FLD.runners) { r.isBatter = false; r.s = 0; r.dir = 0; r.state = 'base'; r.mustReturn = false; r.stealing = r.stealStart = r.bluff = r.diveBack = false; r.pl.pos = vcopy(basePos(r.base)); r.pl.setAnim('stand'); }
      if (this.outs >= 3 && kind !== 'k') { const i = this.bat.order.indexOf(this.batter); if (i >= 0) this.bat.idx = i; } // his turn is not over: he leads off next time
      if (kind === 'pick' && this.picks >= 3 && !FLD.outsThisPlay) TAC.balk(this);
      this.subsAfterPlay(); this.playRuns = []; FLD.ball.state = 'none';
      UI.updateHud(); drawScoreboard(this);
      this.camMode = this.isUserOffense() ? 'bat' : (this.isUserDefense() ? 'pitch' : 'bat');
      placeDefense();
      if (kind === 'k') this.toResult(1.0); else this.toNextPitch(1.0);
      return;
    }
    if (FLD.foul && !b.caughtFly) {
      // foul ball: remove batter-runner, runners go back
      FLD.runners = FLD.runners.filter(r => !r.isBatter);
      for (const r of FLD.runners) { r.base = r.startBase !== undefined ? r.startBase : r.base; r.s = 0; r.dir = 0; r.state = 'base'; r.stealing = r.stealStart = false; r.pl.pos = vcopy(basePos(r.base)); r.pl.sprite.visible = true; }
      if (this.contact && this.contact.bunt && this.strikes >= 2) { // a foul bunt with two strikes is the third
        tally(this.fld.pos.P, 'sK'); tally(B, 'sAB'); tally(B, 'sSO'); this.strikes = 3; const o = { pl: B, base: 0, s: 0, dir: 0, isBatter: true, state: 'base' }; FLD.runners.push(o); recordOut(o, 'k'); FLD.runners = FLD.runners.filter(r => r !== o);
        UI.flashCall('三振！', '#ff5a48', 'k', '兩好球短打界外'); SFX.ump('strike3'); UI.say(`兩好球還短打，點出界外就是三振！${B.hero.name}出局。`, 1); B.setAnim('sad'); b.state = 'none'; this.camMode = this.isUserDefense() ? 'pitch' : 'bat'; placeDefense(); this.toResult(1.4); return;
      }
      if (this.strikes < 2 && ++this.strikes === 2 && this.humanOff() && this.bat.bunt) { this.bat.bunt = false; if (this.isUserOffense()) UI.toast('兩好球，先取消短打'); }
      if (!this.autoAll && this.isUserOffense()) MUSIC.play('c_' + B.id);
      UI.flashCall('界外球', '#c8d0e0', 'ball'); SFX.ump('foul');
      UI.say(`界外球，${this.strikes}好${this.balls}壞。`, 0);
      if (this.ump) this.ump.setAnim('umpFoul');
      this.gauge(this.bat, 3);
      B.pos = [B.hero.bats === 'L' ? 0.95 : -0.95, 0, 0.08]; B.yaw = B.hero.bats === 'L' ? -PI / 2 : PI / 2;
      this.camMode = this.isUserOffense() ? 'bat' : (this.isUserDefense() ? 'pitch' : 'bat');
      placeDefense();
      this.toNextPitch(0.9);
      return;
    }
    if (b.hr) {
      // all runners + batter score
      this.scoreHR();
      label = this.playRuns.length >= 4 ? '滿貫全壘打!!' : '全壘打!!'; col = '#ffd25a';
      this.bat.hits++; this.hrCount++; for (const k of ['sAB', 'sH', 'sHR']) tally(B, k); tally(this.fld.pos.P, 'sPH');
      this.gauge(this.bat, 25);
      if (!b.hrShown) { SFX.homer(); FX.fireworks(); }
      ST.cheerTarget = 1;
    } else if (b.gr) {
      label = '場地規則二壘打'; col = '#ffd25a';
      for (const r of FLD.runners) if (r.state !== 'out' && r.state !== 'scored') { const nb = r.isBatter ? 2 : Math.min(4, r.startBase + 2); if (nb >= 4) { r.state = 'scored'; this.addRun(r); } else { r.base = nb; r.s = 0; r.dir = 0; r.state = 'base'; } }
      this.bat.hits++; for (const k of ['sAB', 'sH', 's2B']) tally(B, k); tally(this.fld.pos.P, 'sPH');
    } else if (br && br.state === 'out') {
      label = { fly: '接殺出局', force: '封殺出局', tag: '觸殺出局', double: '雙殺!' }[br.outHow] || '出局'; col = '#ff6a5a';
      if (FLD.outsThisPlay >= 2) label = FLD.outsThisPlay >= 3 ? '三殺!!!' : '雙殺!!';
      if ((sac = TAC.sacrifice(this, br))) { label = sac === 'fly' ? '高飛犧牲打！' : '犧牲短打！'; col = '#ffd25a'; this.gauge(this.bat, 6); } else tally(B, 'sAB');
    } else if (br) {
      const nb = br.state === 'scored' ? 4 : br.base;
      label = ['', '一壘安打', '二壘安打', '三壘安打', '場內全壘打!!'][nb] || '安打'; col = '#7affa0';
      tally(B, 'sAB');
      if (TAC.fielderChoice(br)) label = '野手選擇';
      else if (b.error && nb <= 1) label = '失誤上壘';
      else { this.bat.hits++; tally(B, 'sH'); if (nb === 4) tally(B, 'sHR'); else if (nb > 1) tally(B, nb === 2 ? 's2B' : 's3B'); tally(this.fld.pos.P, 'sPH'); this.gauge(this.bat, nb >= 2 ? 14 : 8); }
    } else label = '';
    // clean runners list
    FLD.runners = FLD.runners.filter(r => r.state !== 'out' && r.state !== 'scored'); if (!b.hr) TAC.sortOut();
    for (const r of FLD.runners) { r.isBatter = false; r.s = 0; r.dir = 0; r.state = 'base'; r.mustReturn = false; r.stealing = r.stealStart = false; r.boost = 1; r.fireTrail = false; r.bowl = false; r.noTag = false; r.pl.pos = vcopy(basePos(r.base)); r.pl.setAnim('stand'); }
    if (label && !(b.hr && b.hrShown)) UI.flashCall(label, col, b.hr ? 'k' : col === '#ff6a5a' ? 'out' : 'hit');
    if (label) EMO.result(b.hr ? 'hr' : label.includes('安打') ? 'hit' : col === '#ff6a5a' ? 'out' : '', B, this.fld.pos.P);
    // play-by-play
    if (label && !this.autoAll) {
      const n = this.playRuns.length, nm = B.hero.name, outsT = OUTS_TXT[Math.min(3, this.outs)];
      let line = '';
      if (b.hr) line = `${['', '陽春', '兩分', '三分', '滿貫'][Math.min(4, n)]}全壘打！${nm}這一棒飛了 ${b.hrDist || Math.round(hrDistance(b, FLD.envMul))} 公尺！`;
      else if (b.gr) line = `${nm}的球落地後彈進看台，場地規則二壘打。`;
      else if (br && br.state === 'out') {
        if (sac === 'bunt') line = `${nm}犧牲短打，把隊友往前送了一個壘，${outsT}。`;
        else if (sac) line = `${nm}打出高飛犧牲打！`;
        else if (FLD.outsThisPlay >= 2) line = `${label.replace(/[!！]+/g, '')}！${this.fld.meta.name}的守備太漂亮了！`;
        else if (br.outHow === 'fly' && this.lastCatch) line = `${POS_NAME[this.lastCatch.fpos] || ''}${this.lastCatch.hero.name}${this.lastCatch.dove === 'rob' ? '沒收全壘打' : this.lastCatch.dove ? '飛身撲接' : '穩穩接殺'}，${outsT}。`;
        else line = `${nm}${label}，${outsT}。`;
      } else if (br) line = label === '失誤上壘' ? `${nm}趁對方失誤上壘。` : label === '野手選擇' ? `守備先抓前面的跑者，${nm}上一壘，${outsT}。` : `${label.replace(/[!！]+/g, '')}！${nm}上壘。`;
      if (n && !b.hr) line += `${this.playRuns.map(r => r.pl.hero.name).join('、')}跑回本壘得分！`;
      if (n) line += `比數 ${this.scoreLine()}`;
      UI.say(line, b.hr || n ? 2 : 1);
    }
    if (MAIN.gaugeCheat || MAIN.debug) console.log('LOG result', this.inning, this.half, B.hero.name, label, 'outs', this.outs, 'score', this.teams[0].runs, this.teams[1].runs, this.contact ? ('ev ' + this.contact.ev.toFixed(1) + ' la ' + this.contact.la.toFixed(0) + ' spray ' + this.contact.spray.toFixed(0)) : '');
    this.subsAfterPlay();
    this.playRuns = [];
    FLD.ball.state = 'none';
    // the camera stays with whoever the play was about: the man on base, or the one who got him out
    this.star = b.hr ? B : br && br.state !== 'out' ? br.pl : [this.putBy, this.lastCatch, b.holder].find(p => p && !p.ko) || null;
    this.camMode = 'overview';
    UI.updateHud();
    drawScoreboard(this);
    this.toResult(b.hr ? 0.5 : 1.5);
  },
  addRun(r) {
    this.playRuns.push(r);
    const T = this.bat;
    T.runs++; T.line[this.inning - 1] = (T.line[this.inning - 1] || 0) + 1; tally(r.pl, 'sR'); if (this.batter && !this.stealPlay) tally(this.batter, 'sRBI'); tally(this.fld.pitcher, 'sPR');
    FX.text3d([0, 2.5, 0], '得分!', this.bat.meta.color);
    SFX.score(); crowdReact(this.bat.meta.id, 1.25, 3);
    drawScoreboard(this); UI.updateHud();
  },
  addOut(r, how) {
    r.outHow = how; if (how === 'force' || how === 'tag' || how === 'double') this.putBy = FLD.ball.holder;
    this.outs++; tally(this.fld.pitcher, 'sOuts');
    this.gauge(this.fld, how === 'k' ? 0 : 5);
    // remove force for runners ahead of this one
    const sb = r.isBatter ? 0 : (r.startBase || 0);
    for (const o of FLD.runners) if (o !== r && (o.startBase || 0) > sb) o.forced = false;
    if (this.outs >= 3) {
      // cancel runs on force outs / batter out before first (a ball caught in the air is that too, however long it hung up there)
      if (how === 'force' || (r.isBatter && how !== 'k')) {
        for (const rr of this.playRuns) { this.bat.runs--; this.bat.line[this.inning - 1]--; tally(rr.pl, 'sR', -1); if (this.batter && !this.stealPlay) tally(this.batter, 'sRBI', -1); tally(this.fld.pitcher, 'sPR', -1); }
        this.playRuns = [];
      }
      if (this.phase === 'play') { FLD.endT = 0; }
    }
    UI.updateHud();
  },
  gauge(T, amt) { if (!amt) return; T.gauge = clamp(T.gauge + amt, 0, 100); UI.updateGauges(); },
  checkWalkoff() {
    if (this.half === 1 && this.inning >= this.innings && this.teams[1].runs > this.teams[0].runs) { this.finish(); return true; }
    if (this.half === 1 && this.tooMuch(this.teams[1].runs - this.teams[0].runs)) { this.mercy = true; this.finish(); return true; } // the home side need not bat on
    return false;
  },
  tooMuch(lead) { return this.innings >= 9 && (this.inning >= 7 && lead >= 10 || this.inning >= 5 && lead >= 15); }, // 提前結束: ten runs after seven, fifteen after five
  uHalfEnd(dt) {
    if (this.phaseT <= dt + 1e-6) {
      // hide runners
      for (const r of FLD.runners) r.pl.sprite.visible = false;
      FLD.runners = [];
      drawScoreboard(this);
      if (W8.kind) { UI.say({ rain: '雨停了。', storm: '雷雨停了。', wind: '風勢減弱了。', fog: '濃霧散了。', snow: '雪停了，地上的雪人也融化了。', fish: '魚雨停了，廚房表示今晚加菜。' }[W8own().stop ? 'x' : W8.kind] || W8own().stop, 0); W8set(null); } // weather lasts one half inning
    }
    if (this.phaseT < 0.6) return;
    const [a, h] = [this.teams[0].runs, this.teams[1].runs];
    if (this.tooMuch(this.half ? Math.abs(a - h) : h - a)) { this.mercy = true; this.finish(); return; }
    if (this.half === 0) {
      if (this.inning >= this.innings && h > a) { this.finish(); return; }
      this.half = 1;
    } else {
      if (this.inning >= this.innings && a !== h) { this.finish(); return; }
      if (this.inning >= this.innings + 3) { this.finish(); return; }
      this.half = 0; this.inning++;
    }
    this.setPhase('halfStart');
  },
  finish() {
    const [a, h] = [this.teams[0].runs, this.teams[1].runs];
    this.winner = a > h ? 0 : h > a ? 1 : -1;
    if ((!this.autoAll || MAIN.trotTest) && !this.finaleDone) { this.finaleDone = true; MUSIC.stop(); W8set(null); this.startFinale(() => this.finish()); return; }
    this.over = true; this.setPhase('gameOver'); this.camMode = 'overview';
    MUSIC.stop(); W8set(null); crowdReact(this.teams[this.winner === 1 ? 1 : 0].meta.id, 1.5, 30); this.endTune();
    UI.gameOver(this);
    SFX.end(this.winner === this.user);
  },
  endGameKO(loserSide) {
    this.winner = 1 - loserSide; this.koWin = true;
    if ((!this.autoAll || MAIN.trotTest) && !this.finaleDone) { this.finaleDone = true; MUSIC.stop(); W8set(null); this.startFinale(() => this.endGameKO(loserSide)); return; }
    this.over = true; this.setPhase('gameOver'); MUSIC.stop(); W8set(null); this.endTune(); UI.gameOver(this);
  },

  endTune() { if (!this.autoAll && !this.finaleDone) setTimeout(() => { if (G === this) MUSIC.play(this.winner === this.user ? 'win' : 'lose'); }, 1200); },

  // ---------------- substitutions ----------------
  subIn(T, out, sub, how) {
    sub.inGame = true; out.gone = true; out.subBy = sub; if (sub === T.rp) T.rpUsed = true;
    const i = T.order.indexOf(out);
    if (i >= 0) T.order[i] = sub;
    if (T.pitcher === out) { // whoever hits or runs for the pitcher stays in the line-up, the next pitcher takes the mound
      const np = (how === 'bat' || how === 'run') && T.rp && !T.rpUsed && !T.rp.ko && !T.rp.gone ? T.rp : sub; if (np === T.rp) { T.rpUsed = true; np.inGame = true; }
      T.pitcher = np; T.pos.P = np; np.fpos = 'P'; np.stamina = 1;
    } else if (out.fpos && T.pos[out.fpos] === out) { T.pos[out.fpos] = sub; sub.fpos = out.fpos; }
    TAC.fit(T); out.sprite.visible = false;
    if (sub.hero.passive.id === 'gaugeGift') { this.gauge(T, 50); UI.toast(`${sub.hero.name}「龍宮之禮」必殺槽 +50%`); }
    UI.toast(`換人：${sub.hero.name} 代替 ${out.hero.name}`);
  },
  subsAfterPlay() {
    for (const T of this.teams) {
      for (const pos of Object.keys(T.pos)) {
        const p = T.pos[pos];
        if (p && p.ko && !p.subbed) {
          p.subbed = true;
          if (pos === 'P') { this.replacePitcher(T); continue; }
          const sub = T.bench.find(s => !s.ko && !s.inGame && !s.gone);
          if (sub) this.subIn(T, p, sub);
          else { T.pos[pos] = null; p.sprite.visible = false; }
        }
      }
      for (let i = 0; i < 9; i++) { const p = T.order[i]; if (p && p.ko && !p.subbed && !p.fpos) { p.subbed = true; const sub = T.bench.find(s => !s.ko && !s.inGame && !s.gone); if (sub) this.subIn(T, p, sub); } }
      TAC.cover(T);
      const healthy = Object.values(T.players).filter(p => !p.ko && (T.order.includes(p) || T.pos.P === p)).length;
      if (healthy < 6 && !this.over) { this.endGameKO(T.side); return; }
    }
    this.standIns();
    // tired pitcher: the computer changes him at once, you decide for yourself until he can hardly stand
    const F = this.fld, mine = this.humanDef();
    if (F.pitcher && F.pitcher.stamina < (mine ? 0.04 : 0.2) && F.rp && !F.rpUsed) this.replacePitcher(F, true);
    else if (mine && F.pitcher && F.pitcher.stamina < 0.25 && !F.pitcher.toldTired) { F.pitcher.toldTired = 1; if (this.isUserDefense()) UI.say(`${F.pitcher.hero.name}快沒力了！按「戰術」可以換投手。`, 2); }
  },
  // nobody lies knocked out on a base: whoever takes his place in the order runs for him, or else the last one to have batted who is free
  freeMan(first) { const T = this.bat, on = FLD.runners.map(q => q.pl); return [first].concat(T.order.map((_, k) => T.order[(T.idx + 8 - k + 9) % 9])).find(p => p && !p.ko && !p.gone && !on.includes(p) && p !== this.batter); },
  standIns() {
    FLD.runners = FLD.runners.filter(r => {
      if (!r.pl.ko || r.state === 'out' || r.state === 'scored') return true; const p = this.freeMan(r.pl.subBy);
      r.pl.sprite.visible = false; if (!p) return false; r.pl = p; r.jog = 0; p.pos = vcopy(basePos(r.base)); p.lift = 0; p.liftV = 0; p.setAnim('stand'); p.sprite.visible = true; UI.toast(`代跑：${p.hero.name}`); return true;
    });
  },
  replacePitcher(T, tired, pick) {
    T = T || this.fld; TAC.refund(T, 'pitch');
    const old = T.pitcher;
    let np = pick || null;
    if (np) { np.inGame = true; if (np === T.rp) T.rpUsed = true; }
    else if (T.rp && !T.rpUsed && !T.rp.ko && !T.rp.gone) { np = T.rp; T.rpUsed = true; np.inGame = true; }
    else {
      np = T.bench.find(s => !s.ko && !s.inGame && !s.gone);
      if (np) np.inGame = true;
      else { // a position player pitches
        const cand = ['SS', '2B', '3B', 'CF', 'RF', 'LF', '1B'].map(k => T.pos[k]).find(p => p && !p.ko);
        if (!cand) { this.endGameKO(T.side); return; }
        T.pos[cand.fpos] = null; np = cand;
      }
    }
    np.fpos = 'P'; T.pitcher = np; T.pos.P = np; np.stamina = 1;
    { const i = old ? T.order.indexOf(old) : -1; if (i >= 0 && !T.order.includes(np)) { T.order[i] = np; np.inGame = true; } } // a two-way pitcher's spot goes to the reliever
    if (old) { old.sprite.visible = false; old.gone = true; old.subBy = np; } TAC.fit(T);
    if (T === this.fld) { np.pos = vcopy(DEF_POS.P); np.yaw = 0; np.sprite.visible = true; }
    UI.toast(`${tired || pick ? '換投' : '投手退場'}：${np.hero.name} 登板`);
    UI.say(`${T.meta.name}換投，${np.hero.name}登上投手丘。`, 1);
    if (this.phase === 'pre') this.aiPitchT = 1.2;
  },

  // ---------------- hooks ----------------
  onFielded(f, fly) { f.gotT = FLD.playT; if (fly) this.lastCatch = f; },
  onDamaged(pl, amt, kind) {
    if (amt >= 9 && !pl.ko) EMO.show(pl, 'vein', 1.3, 0.7);
    const T = this.teams[pl.side];
    this.gauge(T, Math.min(15, amt * 0.4));
  },
  onKO(pl) {
    const T = this.teams[pl.side], O = this.teams[1 - pl.side];
    O.kos++; { const by = this.half === O.side ? this.batter : O.pos.P; if (by && by.side === O.side) by.sKO = (by.sKO || 0) + 1; }
    if (MAIN.gaugeCheat || MAIN.debug) console.log('LOG KO', pl.hero.name);
    this.koLog.push(pl.hero.name);
    UI.banner('K.O.!!', `${pl.hero.name} 被擊倒了！`, '#ff4a3a', 1.6);
    SFX.ko(); FX.koFx(pl);
    UI.say(`${pl.hero.name}被擊倒退場了！${T.meta.name}的下一棒怒火中燒！`, 2);
    // the team's next batter wakes up
    for (let k = 0; k < 9; k++) { const nb = T.order[(T.idx + k) % 9]; if (nb && !nb.ko && nb !== pl) { nb.awakeNext = { kind: 'ko', n: pl.hero.name }; break; } }
    for (const id in O.players) { const p = O.players[id]; if (p.hero.passive.id === 'soulHarvest' && !p.ko && isActive(O, p)) { this.gauge(O, 40); UI.toast('冥王收魂：必殺槽 +40%'); } }
    this.gauge(O, 10); crowdReact(O.meta.id, 1.2, 2.6);
    // sent flying, over the stands and gone
    if (!this.autoAll || MAIN.auto) { const s = pl.pos[0] >= 0 ? 1 : -1; pl.koFly = { t: 0, v: [s * rrange(4, 8), 24, -rrange(11, 18)] }; SFX.whistleUp(); if (this.phase === 'play') GAG.close(pl, 1.5, { d: 8.5, h: 1.4, up: 0.6, slow: 0.85 }); }
  },
};
function isActive(T, p) { return T.order.includes(p) || T.pos.P === p || Object.values(T.pos).includes(p); }

// ---------------- animation driver ----------------
// everybody is properly crouched while the ball is live; between pitches they stand about the way they please
const LIVE = { windup: 1, flight: 1, aim: 1, play: 1 };
function playerPose(pl, t) {
  const a = pl.anim, h = pl.hero, M = MV[h.id];
  const L = (h.bats === 'L');
  const TL = (h.throws === 'L');
  let pose;
  switch (a.k) {
    case 'bunt': pose = (h.archer ? bowBunt : buntPose)(t, pl.buntY, Math.exp(-a.t * 9)); if (L) pose = mirrorPose(pose); break;
    case 'bat': if (pl.buntK > 0.98) { pose = (h.archer ? bowBunt : buntPose)(t, pl.buntY); if (L) pose = mirrorPose(pose); break; }
      if (h.archer) { pose = bowStance(t, 0.35 + 0.65 * batterLoadAmt(pl)); if (pl.buntK > 0) pose = lerpPose(pose, bowBunt(t, pl.buntY), smooth(pl.buntK)); if (L) pose = mirrorPose(pose); break; } { pose = batStance(h.stance || {}, t); const ld = batterLoadAmt(pl); if (ld > 0) pose = lerpPose(pose, batLoad(h.stance || {}, batStance(h.stance || {}, 0)), ld); if (M && M.intro && G && G.introT > 0 && G.phase === 'batterUp' && pl === G.batter) pose = M.intro(pl.anim.t, pose); if (pl.buntK > 0) pose = lerpPose(pose, buntPose(t, pl.buntY), smooth(pl.buntK)); if (L) pose = mirrorPose(pose); break; }
    case 'swing': if (h.archer) { pose = bowShoot(clamp(a.t / (a.dur || 0.36), 0, 1), a.up || 0); if (L) pose = mirrorPose(pose); break; } pose = batSwing(h.stance || {}, clamp(a.t / (a.dur || 0.36), 0, 1), a.up || 0, a.pre || 0); if (L) pose = mirrorPose(pose); break;
    case 'pitch': if (a.bowShot) { pose = bowPitch(clamp(t / (a.dur || 1.05), 0, 1)); if (TL) pose = mirrorPose(pose); break; } { const d = h.delivery || { type: 'over', kick: 0.3 }; pose = pitchDelivery(d, clamp(t / (a.dur || 1.05), 0, 1)); if (TL) pose = mirrorPose(pose); break; }
    case 'pstand': if (h.archer && G && G.fld && G.fld.armed && G.fld.armed.kind === 'pitch' && G.fld.pos.P === pl) { pose = bowPitch(0.2 + 0.08 * Math.sin(t * 3)); if (TL) pose = mirrorPose(pose); break; } // 射日神箭 armed: bow up, ball nocked
    case 'pstand': { pose = POSE.stand(t); pose.glove = 'L'; pose.yaw = 0; pose.hR = [0.05, 0.55, 0.15]; pose.hL = [-0.05, 0.56, 0.16]; if (M && G && !LIVE[G.phase]) { const k = win1(t % 6.5, 1.6, 4.4, 0.4); if (k > 0) pose = lerpPose(pose, M.idle(t), k); } if (TL) pose = mirrorPose(pose); pose.glove = pl.gloveHand; break; }
    case 'run': if (M) { pose = M.run(t * (pl.runSpeed / MTR * 1.25), t); if (!a.runner) pose.glove = pl.gloveHand; break; } pose = POSE.run(t * (pl.runSpeed / MTR * 1.25), a.runner ? null : pl.gloveHand, 1); break;
    case 'ready': if (M && G && !LIVE[G.phase]) { pose = Object.assign({}, M.idle(t), { glove: pl.gloveHand }); break; } pose = POSE.ready(t, pl.gloveHand); break;
    case 'squat': pose = POSE.squat(t, pl.gloveHand); break;
    case 'sumo': pose = POSE.sumo(t, pl.gloveHand); break;
    case 'catchP': { pose = (h.stance && h.stance.style === 'sumo') ? POSE.sumo(t, pl.gloveHand) : POSE.squat(t, pl.gloveHand); pose.hL = [-0.05, 0.62, 0.32]; break; }
    case 'catch': { const tg = a.tgt ? worldToLocal(pl, a.tgt) : [0, 0.8, 0.3]; pose = POSE.catchAt(tg, pl.gloveHand); break; }
    case 'jump': pose = POSE.jumpCatch(pl.gloveHand); break;
    case 'throw': pose = heroThrow(h.id, clamp(t / 0.4, 0, 1), pl.gloveHand); if (h.throws === 'L') pose = mirrorPose(pose); break;
    case 'hurt': pose = POSE.hurt(clamp(t * 3, 0, 1)); break;
    case 'ko': pose = t < 0.5 ? POSE.hurt(1) : POSE.lying(t); break;
    case 'slide': pose = POSE.slide(t); break;
    case 'dive': pose = POSE.dive(pl.gloveHand, a.side || -1); break;
    case 'cheer': case 'fist': pose = M ? M.win(t) : a.k === 'cheer' ? POSE.cheer(t) : POSE.fistPump(t); break;
    case 'sad': pose = M ? M.sad(t) : POSE.sad(t); break;
    case 'act': pose = a.f(t, pl); break; // somebody else's directions: a scene or an incident
    case 'lead': pose = POSE.lead(t); break;
    case 'trot': if (M) { pose = M.run(t * 11, t); const k = win1(t % 2.6, 0.9, 2.3, 0.25); if (k > 0 && h.id !== 'wukong' && h.id !== 'fujin') { const q = POSE.trot(t, a.style); pose = Object.assign({}, pose, { hR: lerpV(pose.hR, q.hR, k), hL: lerpV(pose.hL, q.hL, k), eR: q.eR, eL: q.eL }); } break; } pose = POSE.trot(t, a.style); break;
    case 'toss': pose = POSE.toss(t); break;
    case 'kneel': pose = POSE.kneel(t); break;
    case 'slip': pose = POSE.slip(t); break;
    case 'sit': pose = POSE.sit(t); break;
    case 'umpSet': pose = POSE.umpSet(t); break;
    case 'umpStrike': pose = POSE.umpStrike(t); if (pl.pos[0] < 0) pose = mirrorPose(pose); break; // gesture away from the catcher
    case 'umpK': pose = POSE.umpK(t); if (pl.pos[0] < 0) pose = mirrorPose(pose); break;
    case 'umpHR': pose = POSE.umpHR(t); if (pl.pos[0] < 0) pose = mirrorPose(pose); break;
    case 'umpFoul': pose = POSE.umpFoul(t); break;
    default: pose = M && G && G.phase !== 'scene' ? M.idle(t) : POSE.stand(t);
  }
  return pose;
}
// the batter sinks into his load as the pitch comes in (timing step), and eases out if he lets it go
function batterLoadAmt(pl) {
  if (!G || pl !== G.batter) return 0;
  if (G.phase === 'windup') { const P = G.fld.pos.P; return P ? clamp(P.anim.t / (P.anim.dur * PITCH_REL_T) - 0.55, 0, 0.45) : 0; }
  if (G.phase === 'flight' && G.pitch) return clamp(0.45 + (G.pitch.t / G.pitch.T) * 0.7, 0, 0.9);
  return 0;
}
function worldToLocal(pl, w) { const d = vsub(w, [pl.pos[0], pl.pos[1] + pl.lift, pl.pos[2]]); const r = rotY(d, -pl.yaw); return [-r[0] / pl.sprite.scale, r[1] / pl.sprite.scale, r[2] / pl.sprite.scale]; }

const ANIM_FPS = 60;
function animatePlayer(pl, dt) {
  pl.anim.t += dt; pl.animT += dt;
  if (pl.dizzy > 0) pl.dizzy -= dt; if (pl.buntK || pl === (G && G.batter)) TAC.square(pl, dt);
  if (pl.hotT > 0) { pl.hotT -= dt; acting(pl, HOTHAND); if (rand() < 0.6) puff(handAt(pl, pl.gloveHand), 1, [0.92, 0.9, 0.88], 0.3, 0.3, 0.9); if (pl.hotT <= 0) pl.setAnim(pl.fpos === 'C' ? 'squat' : 'ready'); }
  if (pl.sootT > 0) { pl.sootT -= dt; const k = clamp(pl.sootT / 0.5, 0, 1) * 0.72; pl.sprite.tint = [1 - k, 1 - k, 1 - k * 0.96, 1]; }
  if (pl.sprite.flash > 0) pl.sprite.flash = Math.max(0, pl.sprite.flash - dt * 4);
  if (pl.flyVel) {
    pl.pos[0] += pl.flyVel[0] * dt; pl.pos[2] += pl.flyVel[2] * dt;
    pl.flyVel = vscale(pl.flyVel, Math.max(0, 1 - dt * 3));
    if (vlen(pl.flyVel) < 0.3) pl.flyVel = null;
  }
  if ((pl.lift > 0 || pl.liftV) && G.phase !== 'play' && !pl.koFly) { pl.liftV -= 18 * dt; pl.lift += pl.liftV * dt; if (pl.lift <= 0) { pl.lift = 0; pl.liftV = 0; } }
  if (pl.ko && pl.anim.k !== 'ko') pl.setAnim('ko');
  pl.sprite.lift = pl.lift - (pl.sink || 0) + (pl.hopT > 0 ? Math.sin(clamp(pl.hopT / 0.3, 0, 1) * PI) * 0.45 : 0); if (pl.xrayT > 0) pl.xrayT -= dt; if (pl.wear) wearTick(pl, dt); if (pl.spinT > 0) { pl.spinT -= dt; pl.yaw += dt * 22; }
  pl.sprite.pos = pl.pos; pl.sprite.yaw = pl.yaw;
  { const T = pl.bigT || 1, k = pl.big || 1; if (T !== k || pl.bigV) { pl.bigV = ((pl.bigV || 0) + (T - k) * 260 * dt) * Math.exp(-dt * 13); pl.big = Math.max(0.3, k + pl.bigV * dt); if (Math.abs(T - pl.big) < 0.004 && Math.abs(pl.bigV) < 0.02) { pl.big = T; pl.bigV = 0; } } } // growing and shrinking, with a wobble
  if (pl.sinkT !== undefined && pl.sink !== pl.sinkT) pl.sink = lerp(pl.sink || 0, pl.sinkT, Math.min(1, dt * 5)) * (Math.abs((pl.sink || 0) - pl.sinkT) < 0.004 ? 0 : 1) + (Math.abs((pl.sink || 0) - pl.sinkT) < 0.004 ? pl.sinkT : 0);
  pl.sprite.scale = (pl.hero.look.scale || 1) * (pl.big || 1);
  pl.sprite.sq = pl.anim.k === 'swing' && !pl.hero.archer ? swingSq(clamp(pl.anim.t / (pl.anim.dur || 0.36), 0, 1)) : pl.fat ? [pl.fat, 1 - (pl.fat - 1) * 0.3] : [1, 1];
  // quantized pose time
  const f = Math.floor(pl.anim.t * ANIM_FPS); // the swing is fast: every frame of it is drawn
  const act = pl.anim.k + (pl.anim.k === 'ready' && G && LIVE[G.phase] ? '!' : ''), key = act + ':' + f, sp = pl.sprite;
  if (act !== pl.act) { // no jump between one pose and the next
    const d = BLEND[pl.anim.k]; if (sp.pose && d !== 0 && !(pl.act === undefined)) { pl.from = sp.pose; pl.fromT = 0; pl.fromD = d || 0.15; } else pl.from = null; pl.act = act;
  }
  if (key !== pl.poseKeyRaw || pl.from) {
    pl.poseKeyRaw = key;
    const tq = f / ANIM_FPS;
    sp.look._t = pl.animT;
    let P = playerPose(pl, LOOPS[pl.anim.k] ? pl.animT : tq);
    if (pl.from) { pl.fromT += dt; const k = pl.fromT / pl.fromD; if (k < 1) { const q = pl.from, turn = Math.round(((q.yaw || 0) - (P.yaw || 0)) / TAU) * TAU; P = lerpPose(turn ? Object.assign({}, q, { yaw: q.yaw - turn }) : q, P, smooth(k)); } else pl.from = null; }
    sp.pose = P; sp.poseKey = key + ':' + (pl.ko ? 1 : 0);
  }
  sp.face = bruised(pl, moodOf(pl, dt));
}
const BLEND = { swing: 0, bunt: 0.04, hurt: 0.06, ko: 0.08, catch: 0.07, throw: 0.05, dive: 0.05, jump: 0.05, slip: 0.05, bat: 0.22, pitch: 0.12 }, LOOPS = { bat: 1, swing: 1, ready: 1, squat: 1, sumo: 1, pstand: 1, lead: 1, umpSet: 1, stand: 1 };
