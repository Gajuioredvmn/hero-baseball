// headless trials of single base-running situations: steals, pick-offs, bunts, tag-ups
const canvas = document.getElementById('gl');
canvas.width = 64; canvas.height = 64; R.W = R.H = 64; R.cssW = 390; R.cssH = 780;
glInit(canvas); glPrograms(); postPrograms(); toonPrograms(); glParticlesInit(); glRibbonInit(); buildStadium();
FX.init(); SPD.init(); UI.init(); ballEvent = (b, ev) => { if (b === FLD.ball && ev === 'hr') tryRobHR(b); };
UI.portrait = UI.face = UI.sticker = () => ''; UI.gameOver = UI.pauseFace = UI.fillTeamFaces = () => {}; UI.banner = () => {}; UI.gag = () => {}; UI.toast = () => {}; UI.specialBanner = () => {};
FX.text3d = () => {}; FX.dmgNum = () => {}; FX.impact = () => {}; FX.mittPop = () => {}; FX.homeRun = () => {}; FX.sfxWord = () => {}; FX.shockDom = () => {};
const labels = []; UI.flashCall = t => labels.push(t); GAG.roll = () => false; MAIN.debugPlays = false;
const q = new URLSearchParams(location.search), N = +q.get('n') || 60, dt = 1 / 60;
const step = () => { G.update(dt); if (G.phase === 'play') ABIL.update(dt); FX.update(dt); };
// a fresh situation: who is at bat, who is on base, how many out
function setup(batTeam, on, outs = 0, batter) {
  newGame({ userTeam: 'E', innings: 3, diff: 'normal', userBatsFirst: batTeam === 'E', cpuOnly: true }); GAG.reset(); MAIN.forceW8 = '';
  for (let i = 0; i < 2000 && G.phase !== 'pre'; i++) step();
  FLD.runners = []; G.outs = outs; if (batter) { for (const id in G.bat.players) G.bat.players[id].sprite.visible = false; G.batter = G.bat.players[batter]; }
  on.forEach(([id, base]) => { const p = G.bat.players[id]; p.pos = vcopy(basePos(base)); FLD.runners.push({ pl: p, base, s: 0, dir: 0, state: 'base', tgt: base }); });
  G.aiPitchT = 99; G.look = null; for (const r of FLD.runners) r.plan = null; const w = TAC.watch; TAC.watch = () => false; for (let i = 0; i < 110; i++) step(); TAC.watch = w; labels.length = 0;
}
const out = {};
function trial(name, f) { let r = {}; for (let i = 0; i < N; i++) { const k = f(i); r[k] = (r[k] || 0) + 1; } out[name] = r; console.log('LOG ' + name + ' ' + JSON.stringify(r)); }
const run = () => { for (let i = 0; i < 3000 && (G.phase === 'play' || G.phase === 'flight' || G.phase === 'windup'); i++) { if (G.phase === 'flight') G.aiSwing = null; step(); } };
TAC.wildChance = () => 0;
if (!q.get('depth') && !q.get('home') && !q.get('gb') && !q.get('why') && !q.get('nopick') && !q.get('of')) for (const [t, ids] of [['E', ['bajie', 'kintaro', 'susanoo', 'tengu', 'wukong', 'nezha']], ['W', ['heracles', 'hades', 'athena', 'apollo', 'achilles', 'hermes']]]) for (const id of ids) {
  let od = 0; trial('steal2 ' + id + ' spd' + HERO[id].stats.spd, () => { setup(t, [[id, 1]]); const r = FLD.runners[0]; od += TAC.stealOdds(r); r.stealing = true; for (let i = 0; i < 40; i++) step(); G.beginPitch(AI.choosePitch(G)); run(); return r.state === 'out' ? 'out' : 'safe'; });
  console.log('LOG   odds ' + (od / N).toFixed(2));
}
if (!q.get('depth') && !q.get('home') && !q.get('gb') && !q.get('why') && !q.get('nopick') && !q.get('of')) trial('steal3 nezha', () => { setup('E', [['nezha', 2]]); const r = FLD.runners[0]; r.stealing = true; for (let i = 0; i < 40; i++) step(); G.beginPitch(AI.choosePitch(G)); run(); return r.state === 'out' ? 'out' : 'safe'; });
if (!q.get('depth') && !q.get('home') && !q.get('gb') && !q.get('why') && !q.get('nopick') && !q.get('of')) for (const [id, t] of [['nezha', 'E'], ['susanoo', 'E'], ['achilles', 'W'], ['heracles', 'W']]) for (const lean of [0, 1]) for (const base of [1, 2])
  trial('pick ' + id + ' base' + base + (lean ? ' leaning' : ''), () => { setup(t, [[id, base]]); const r = FLD.runners[0]; r.stealing = !!lean; for (let i = 0; i < 50; i++) step(); if (!G.pickoff(r)) return 'none'; run(); return r.state === 'out' ? 'out' : labels.includes('牽制！') ? (r.base > base ? 'wild' : 'back') : '?'; });
if (q.get('bunt')) {
  // a sacrifice with a man on first, and a bunt for a hit, from slow to fast
  for (const [id, t] of [['bajie', 'E'], ['wujing', 'E'], ['tengu', 'E'], ['nezha', 'E'], ['odin', 'W'], ['athena', 'W'], ['achilles', 'W'], ['hermes', 'W']]) for (const on of [[], [[t === 'E' ? 'kintaro' : 'hades', 1]]])
    trial('bunt ' + id + (on.length ? ' man on 1st' : ' empty'), () => { setup(t, on, 0, id); G.bat.buntPlan = true; G.beginPitch(AI.choosePitch(G)); let n = 0; while (G.phase !== 'play' && n++ < 1500) { step(); if (G.phase === 'pre') { G.beginPitch(AI.choosePitch(G)); } if (G.phase === 'batterUp') break; } if (G.phase !== 'play') return 'no contact'; const c = G.contact, pop = c.la > 14; for (let i = 0; i < 2000 && G.phase === 'play'; i++) step(); const l = labels.filter(x => !/揮空|好球|壞球|故意|打/.test(x) || /短打|安打/.test(x)).pop(); return (pop ? 'pop:' : '') + l; });
}
if (q.get('fly')) {
  // a man on third and a fly ball: how often does he come home, by how far it goes
  for (const [id, t] of [['bajie', 'E'], ['susanoo', 'E'], ['wukong', 'E'], ['achilles', 'W']]) for (const ev of [30, 34, 38, 42])
    trial('fly ' + id + ' spd' + HERO[id].stats.spd + ' ev' + ev, () => {
      setup(t, [[id, 3]], 0); const r = FLD.runners[0], B = G.batter; G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
      const base = (21 + B.st.pow * 2.15) * TUNE.ev, sp = [-25, -8, 8, 25][Math.floor(Math.random() * 4)]; G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / (base * (0.42 + 0.58 * Math.pow(0.8, 0.8))) , la: 42, spray: sp, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
      let caught = false; for (let i = 0; i < 2500 && G.phase === 'play'; i++) { step(); if (FLD.catchFly) caught = true; } if (rand() < 0.06) console.log('LOG   caught at ' + (FLD.ball.fieldAt / MTR).toFixed(0) + 'm by ' + (G.lastCatch && G.lastCatch.fpos)); return (caught ? 'caught ' : 'drop ') + (r.state === 'scored' ? 'SCORED' : r.state === 'out' ? 'out' : 'stays');
    });
}
if (q.get('depth')) {
  // the very same batted balls against the three depths of the defence, nobody on
  const balls = [], lc = GAME_API.launchContact; GAME_API.launchContact = function (C, U) { const r = lc.call(this, C, U), c = this.contact; if (c && !c.bunt && Math.abs(c.spray) < 44 && !FLD.ball.special) balls.push([c.ev, c.la, c.spray]); return r; };
  if (q.get('fixed')) { const own = makeRng(77); while (balls.length < (+q.get('balls') || 300)) { const e = 33 + own.gauss() * 6, l = 11 + own.gauss() * 17, x = own.gauss() * 23; if (Math.abs(x) < 43 && l > -30 && l < 60) balls.push([e, l, x]); } } // the same list every time, to compare two versions
  while (balls.length < (+q.get('balls') || 300)) { newGame({ userTeam: 'E', innings: 3, diff: 'normal', userBatsFirst: true, cpuOnly: true }); GAG.reset(); for (let i = 0; !G.over && i < 60 * 3600; i++) step(); }
  GAME_API.launchContact = lc; console.log('LOG balls ' + balls.length);
  for (const k of (q.get('depth') === '1' ? ['', 'in', 'deep'] : q.get('depth').split(','))) {
    const res = { out: 0, b1: 0, b2: 0, b3: 0, b4: 0, hr: 0 }, how = {}; let tb = 0;
    balls.forEach(([ev, la, spray], i) => {
      setup('E', [], 0, 'susanoo'); G.fld.shift = k; placeDefense(); const B = G.batter, base = (21 + B.st.pow * 2.15) * TUNE.ev * (0.42 + 0.58 * Math.pow(0.8, 0.8));
      G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
      G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / base, la, spray, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
      const br = G.batterRunner(); let hr = false; for (let j = 0; j < 2500 && G.phase === 'play'; j++) { step(); if (FLD.ball.hr) hr = true; }
      const n = br.state === 'out' ? 0 : br.state === 'scored' ? 4 : br.base, w = hr ? 'hr' : n ? 'b' + n : 'out'; res[w]++; if (!hr) tb += n; const kind = la < 8 ? 'ground' : la < 24 ? 'liner' : 'fly'; const z = how[kind] = how[kind] || { n: 0, out: 0, b1: 0, b2: 0, b3: 0, b4: 0, hr: 0 }; z.n++; z[w]++;
    });
    console.log('LOG depth ' + (k || 'normal') + ' bases ' + tb + ' ' + JSON.stringify(res) + ' ' + JSON.stringify(how));
  }
}
if (q.get('home')) {
  // a man on third, one out, a ground ball: who scores against which depth
  const L = []; for (let i = 0; i < (+q.get('balls') || 120); i++) L.push([rrange(24, 42), rrange(-14, 6), rrange(-40, 40)]);
  for (const [id, t] of [['bajie', 'E'], ['susanoo', 'E'], ['nezha', 'E']]) for (const k of ['', 'in', 'deep']) {
    const res = {}; for (const [ev, la, spray] of L) {
      setup(t, [[id, 3]], 1, 'fujin'); G.fld.shift = k; placeDefense(); const r = FLD.runners[0], B = G.batter, base = (21 + B.st.pow * 2.15) * TUNE.ev * (0.42 + 0.58 * Math.pow(0.8, 0.8));
      G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
      G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / base, la, spray, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
      const br = G.batterRunner(); for (let j = 0; j < 2500 && G.phase === 'play'; j++) step(); const w = (r.state === 'scored' ? 'SCORED' : r.state === 'out' ? 'out at home' : 'stays') + (br.state === 'out' ? ', batter out' : ', batter safe'); res[w] = (res[w] || 0) + 1;
    }
    console.log('LOG home ' + id + ' spd' + HERO[id].stats.spd + ' ' + (k || 'normal') + ' ' + JSON.stringify(res));
  }
}
if (q.get('gb')) { // how long a ground ball takes to the infielders
  for (const la of [-10, -3, 4]) for (const ev of [22, 27, 32, 37, 42]) { const row = []; for (const spray of [-14, -28, 0]) {
    setup('E', [['susanoo', 3]], 1, 'fujin'); const B = G.batter, base = (21 + B.st.pow * 2.15) * TUNE.ev * (0.42 + 0.58 * Math.pow(0.8, 0.8)); G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
    G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / base, la, spray, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
    const g = whoGets(FLD.pred), r = FLD.runners[0]; row.push(g.f.fpos + ' t' + g.t.toFixed(2) + ' at ' + (Math.hypot(g.p[0], g.p[2]) / MTR).toFixed(0) + 'm home ' + (g.t + 0.42 + throwT(g.f, vdistXZ(g.p, basePos(0)))).toFixed(2) + ' 1st ' + (g.t + 0.42 + throwT(g.f, vdistXZ(g.p, basePos(1)))).toFixed(2)); }
    console.log('LOG gb la' + la + ' ev' + ev + ' | ' + row.join(' | ')); }
  for (const id of ['bajie', 'susanoo', 'nezha', 'tengu']) { const p = G.teams[0].players[id] || G.teams[1].players[id]; console.log('LOG run ' + id + ' spd' + p.st.spd + ' home from third ' + ((SEG - 4.2 * MTR) / p.runSpeed).toFixed(2) + ' to first ' + (0.3 + SEG / p.runSpeed).toFixed(2)); }
}
if (q.get('why')) { // where do the doubles come from
  let how = ''; const ta = TAC.tryAdvance; TAC.tryAdvance = function (r, m) { const x = ta.call(this, r, m); if (x) how += ' look@' + FLD.playT.toFixed(1); return x; };
  const balls = [], lc = GAME_API.launchContact; GAME_API.launchContact = function (C, U) { const r = lc.call(this, C, U), c = this.contact; if (c && !c.bunt && Math.abs(c.spray) < 44 && !FLD.ball.special) balls.push([c.ev, c.la, c.spray]); return r; };
  while (balls.length < 90) { newGame({ userTeam: 'E', innings: 3, diff: 'normal', userBatsFirst: true, cpuOnly: true }); GAG.reset(); for (let i = 0; !G.over && i < 60 * 3600; i++) step(); }
  GAME_API.launchContact = lc; let n = 0;
  balls.forEach(([ev, la, spray]) => {
    setup('E', [], 0, 'susanoo'); how = ''; const B = G.batter, base = (21 + B.st.pow * 2.15) * TUNE.ev * (0.42 + 0.58 * Math.pow(0.8, 0.8)); G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
    G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / base, la, spray, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
    const g = whoGets(FLD.pred), br = G.batterRunner(); let log = '', go = 0, held = 0, hr = false, thr = 0, at1 = 0;
    for (let j = 0; j < 2500 && G.phase === 'play'; j++) { const b0 = FLD.ball.state; step(); if (FLD.ball.hr) hr = true; const b = FLD.ball;
      if (b0 !== b.state) log += ' ' + FLD.playT.toFixed(1) + b.state + (b.holder && b.state === 'held' ? '(' + b.holder.fpos + ' ' + (Math.hypot(b.holder.pos[0], b.holder.pos[2]) / MTR).toFixed(0) + 'm)' : b.state === 'throw' ? '>' + b.thr.base + ' T' + b.thr.T.toFixed(1) : '');
      if (br.base === 1 && !at1) { at1 = FLD.playT; log += ' [1st' + at1.toFixed(1) + (br.dir > 0 ? ' goes' : ' stops') + ']'; } if (br.base === 1 && br.dir > 0 && !go) { go = FLD.playT; log += ' [go' + go.toFixed(1) + ' def ' + defenseTimeTo(2).toFixed(1) + ']'; } if (br.base === 2 && !held) { held = 1; log += ' [2nd ' + FLD.playT.toFixed(1) + ']'; } }
    if (!hr && br.state !== 'out' && br.base === 2 && n++ < 16) console.log('LOG dbl ev' + ev.toFixed(0) + ' la' + la.toFixed(0) + ' sp' + spray.toFixed(0) + ' gets ' + g.f.fpos + ' t' + g.t.toFixed(1) + ' ' + (Math.hypot(g.p[0], g.p[2]) / MTR).toFixed(0) + 'm |' + log + how);
  });
  console.log('LOG doubles ' + n + ' of ' + balls.length);
}
if (q.get('of')) { // who comes for a fly ball, how far he has to go, how long it hangs
  for (const la of [42, 30]) for (const ev of [26, 28, 30, 32, 34]) for (const spray of [0, 8, 16, 25]) {
    setup('E', [], 0, 'susanoo'); const B = G.batter, base = (21 + B.st.pow * 2.15) * TUNE.ev * (0.42 + 0.58 * Math.pow(0.8, 0.8)); G.pitch = { kmh: 0, T: 0.5, t: 0.5, P0: [0, 2, -7], P1: [0, 0.7, 0], B: [0, 0, 0], type: 'FB' }; G.phase = 'flight'; G.swing = { user: false, hit: true, contactT: 0.5 };
    G.launchContact({ q: 0.8, dtE: 0, lim: 0.1, plate: [0, 0.7, 0], ctx: { power: 1, angle: 10, evMul: ev / base, la, spray, noFoul: 1, B, P: G.fld.pos.P, pitch: G.pitch }, hs: 1 }, null);
    const L = FLD.pred.find(p => !p.air) || FLD.pred[FLD.pred.length - 1], near = fielderList().map(f => [f, vdistXZ(f.pos, L.p) / MTR]).sort((x, y) => x[1] - y[1])[0], ch = fielderList().find(f => f.task && f.task.k === 'chase'), need = reactLeft(near[0]) + runTime(near[1] * MTR, 0, near[0].runSpeed);
    let got = ''; for (let i = 0; i < 1500 && G.phase === 'play'; i++) { step(); if (!got && FLD.ball.state === 'held') got = FLD.ball.holder.fpos + ' ' + FLD.playT.toFixed(1) + (FLD.catchFly ? ' CAUGHT' : ' hit'); }
    console.log('LOG of la' + la + ' ev' + ev + ' sp' + spray + ' lands ' + (Math.hypot(L.p[0], L.p[2]) / MTR).toFixed(0) + 'm t' + L.t.toFixed(1) + ' nearest ' + near[0].fpos + ' ' + near[1].toFixed(0) + 'm needs ' + need.toFixed(1) + ' chaser ' + (ch && ch.fpos) + ' -> ' + got);
  }
}
document.title = 'ready';
