// ===== main.js : boot, camera, render loop =====
const MAIN = {
  paused: false, last: 0, cam: { eye: [0, 30, 60], tgt: [0, 0, -30], fov: 45 }, camVel: 0, titleT: 0, demo: [], ballTex: null, shadowOK: true,
  auto: false, speed: 1, frameN: 0,
  boot() {
    const canvas = document.getElementById('gl');
    if (!glInit(canvas)) { document.getElementById('nogl').hidden = false; document.getElementById('loading').hidden = true; return; }
    // the flags, boards and signs are painted with the game's own lettering: wait for it (a moment, and never for long)
    const F = document.fonts; let ready = 0; const go = () => { if (!ready++) this.boot1(canvas); };
    if (F && F.load) { Promise.all(['HB Pop', 'HB Round'].map(n => F.load(`40px "${n}"`, '英'))).then(go, go); setTimeout(go, 3000); } else go();
  },
  boot1(canvas) {
    glPrograms(); postPrograms(); toonPrograms(); stagePrograms(); try { clashPrograms(); } catch (e) { PROG.clash = null; console.warn('clash', e); } glParticlesInit(); glRibbonInit();
    buildStadium(); { let id = new URLSearchParams(location.search).get('park'); if (!id) try { id = localStorage.getItem('hb_park'); } catch (e) { } PARK.load(PARKS[id] ? id : 'union'); }
    this.resize();
    addEventListener('resize', () => this.resize());
    // leaving the tab: the game pauses itself and the music goes quiet
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G && !G.over && !this.paused && !this.auto && !NET.on) this.pause(true); else MUSIC.pause(true); } else { if (!this.paused) MUSIC.pause(false); if (ROOM.st === 'play') ROOM.awake(true); } });
    meshLoadAll().then(() => this.boot2());
  },
  boot2() {
    FX.init(); SPD.init(); INPUT.init(); UI.init();
    ballEvent = (b, ev) => this.onBallEvent(b, ev); FX.weatherAct.cos = 1; SIM.show(FX, SFX, UI, STAGE, EMO, SPD, MUSIC); SHOW.say = cosy(SHOW.say); react = cosy(react); moodOf = cosy(moodOf); crowdReact = cosy(crowdReact); crowdWave = cosy(crowdWave); ledTexture = cosy(ledTexture); scoreShow = cosy(scoreShow); drawScoreboard = cosy(drawScoreboard); // these are for the eye and the ear
    this.setupDemo();
    document.getElementById('loading').hidden = true;
    const q = new URLSearchParams(location.search);
    GAG.force = q.get('gag'); this.trotTest = !!q.get('trot');
    this.debug = !!q.get('debug'); this.gaugeCheat = !!q.get('gauge');
    if (q.get('w8') !== null) this.forceW8 = q.get('w8'); // test hook: force a weather every half inning ('' = none)
    if (q.get('auto')) { this.auto = true; this.speed = +q.get('speed') || 1; UI.hideScreens(); this.startGame({ team: q.get('team') || 'E', innings: +q.get('inn') || 3, diff: 'normal', first: q.get('first') === '0' ? 0 : 1, cpuOnly: q.get('auto') === 'cpu' }); }
    if (!q.get('auto')) MUSIC.want = 'title';
    requestAnimationFrame(t => this.loop(t));
    window.__hb = { get G() { return G; }, FLD, MAIN, UI, ABIL, R, POST, ST, FX, PROG, INPUT, newGame, GAG, SHOW, STAGE, CAST: SPX, wearOn, setFace, CROWD, crowdReact, crowdWave, scoreShow, SYMBOLS, recognize, AI, W8, W8set, MUSIC, SFX, SPD, EMO, tryRobHR, fielderList, animatePlayer, placeDefense, HERO, SPX, MOVE, GX, basePos, damage, setFace, wearOff, FCAM, TAC, BOARD, REC, LINEUPS, CLASH, PARK, PARKS, TRIX, TRIX_KIT, TOUR, ROOM, LINK, NET, CMD, SIM, RNG, stateList, stateHash, CLASH, pitchParams, LINEUPS, FIELD, fenceR, FIELD, fenceR, mk: makeHeroSprite };
    if (!q.get('auto')) ROOM.arrive();
  },
  resize() {
    const dprCap = R.quality === 'high' ? 2 : 1.25;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    let W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    const maxPix = R.quality === 'high' ? 2.4e6 : 1.0e6;
    if (W * H > maxPix) { const k = Math.sqrt(maxPix / (W * H)); W = Math.round(W * k); H = Math.round(H * k); }
    const canvas = R.canvas;
    canvas.width = W; canvas.height = H;
    R.W = W; R.H = H; R.cssW = innerWidth; R.cssH = innerHeight; R.dpr = W / innerWidth;
    postResize();
  },
  // the cover shoot: a star and two others pose for the reader, a new issue every nine seconds
  setupDemo() { this.issues = []; this.issue('wukong'); },
  issue(id) {
    const any = a => a[Math.floor(Math.random() * a.length)], star = id ? HERO[id] : any(HEROES.filter(h => !this.issues.includes(h.id))), foe = any(HEROES.filter(h => h.team !== star.team && !h.delivery)), pal = any(HEROES.filter(h => h !== star && h !== foe && !h.delivery));
    this.issues.push(star.id); if (this.issues.length > 15) this.issues.shift();
    this.coverT = 0; this.coverSide = Math.random() < 0.5 ? 1 : -1;
    this.demo = [star, foe, pal].map((h, i) => {
      const p = new Player(h, h.team === 'E' ? 0 : 1), left = h.delivery ? h.throws === 'L' : h.bats === 'L', s = i === 1 ? this.coverSide : -this.coverSide;
      p.pos = i ? [s * 0.95, 0, -5.6] : [0, 0, -4]; p.yaw = (h.delivery ? 0.35 : 0.5) * (left ? -1 : 1) - (i ? s * 0.18 : 0);
      p.rest = h.delivery ? 'pstand' : 'bat'; p.cue = [2.6, 4.9, 6.3][i]; p.setAnim(p.rest); p.sprite.visible = true; return p;
    });
    UI.freshCover(star.id);
  },
  coverTick(dt) {
    this.coverT += dt; if (this.coverT > 9 && !document.getElementById('scrTitle').hidden) { this.issue(); return; }
    this.swinger = null;
    for (const p of this.demo) {
      const D = !!p.hero.delivery, dur = D ? 1.2 : 0.46, t = this.coverT - p.cue, k = t >= 0 && t < dur + 0.75 ? (D ? 'pitch' : 'swing') : p.rest;
      if (p.anim.k !== k) { p.from = p.sprite.pose; p.setAnim(k, { dur, hide: D }); if (k === 'swing') this.swinger = p; }
      if (k === 'swing') this.swinger = p;
      animatePlayerDemo(p, dt);
    }
  },
  startGame(opts) {
    this.paused = false;
    UI.hideScreens(); document.getElementById('hud').classList.remove('dojo');
    for (const p of this.demo) p.sprite.visible = false;
    CLASH.drop(); GAG.reset(); drawScoreboard(null);
    newGame({ userTeam: opts.team, innings: opts.innings, diff: opts.diff, userBatsFirst: !!opts.first, cpuOnly: opts.cpuOnly, lines: opts.lines });
    UI.startHud();
    if (!opts.cpuOnly) { for (const k of [opts.team, PARK.tune(), 'hr', 'gag', 'clutch']) MUSIC.load(k); MUSIC.warm(G.teams.flatMap(T => T.order.map(p => 'c_' + p.id))); MUSIC.air(PARK.id); }
    ST.cheerTarget = 0.4;
  },
  pause(on) {
    if (!G || G.over) return; if (NET.on) { UI.show(on ? 'scrPause' : null); if (!on) UI.hideScreens(); return; } // with somebody waiting at the other end there is no such thing as a pause
    this.paused = on; if (CLASH.c && /pick|show|push/.test(CLASH.c.st)) SFX.hum(!on);
    MUSIC.pause(on);
    UI.show(on ? 'scrPause' : null);
    if (!on) UI.hideScreens();
  },
  toTitle() {
    if (ROOM.st !== 'off' && ROOM.st !== 'door') ROOM.leave();
    CLASH.drop(); G = null; this.paused = false; MUSIC.stop(); MUSIC.air(null); W8set(null); GAG.reset(); UI.sceneEnd(); MUSIC.play('title');
    document.getElementById('hud').hidden = true;
    UI.clearBaseBtns(); UI.closePad();
    for (const t of FX.texts) t.el.remove(); FX.texts = [];
    this.issue();
    UI.show('scrTitle');
  },
  onBallEvent(b, ev) {
    if (b !== FLD.ball) return;
    if (CLASH.c) { b.hr = false; return; } // it is being held on top of the wall
    if (ev === 'hr') { if (CLASH.start(b) || (G.autoAll || !CLASH.ok()) && tryRobHR(b)) return; FX.homeRun(b); }
    if (ev === 'wall') { SFX.thud(); FX.burst(b.pos, [0.9, 0.85, 0.7], 10, 3); }
    if (ev === 'land' && b.pos[2] < -5) FX.burst(b.pos, [0.75, 0.6, 0.45], 6, 2, 0.06);
  },

  // ---------------- camera ----------------
  desiredCam() {
    if (this.camOverride) return this.camOverride;
    const asp = R.cssW / R.cssH;
    const vfovFor = (hfov, vmin, vmax) => clamp(2 * Math.atan(Math.tan(hfov * DEG / 2) / asp) / DEG, vmin, vmax);
    if (!G) { // title orbit
      const u = clamp(this.coverT / 9, 0, 1), e = 1 - (1 - u) * (1 - u), wide = asp > 1.1, D = lerp(4.9, 4.25, e), fov = wide ? 34 : 46, sc = this.demo[0].hero.look.scale || 1;
      const h = Math.tan(fov * DEG / 2) * D, x = Math.sin(u * 2.2 - 0.9) * 0.35 * this.coverSide, ty = 0.72 * Math.max(0.8, sc) + h * (wide ? 0.02 : 0.2); // the star stands under the title, or beside it on a wide screen
      return { eye: [x - (wide ? h * asp * 0.16 : 0), 1.15, -4 + D], tgt: [-(wide ? h * asp * 0.16 : 0), ty, -4], fov, focus: [D, 1.8], hard: true };
    }
    const mode = this.viewMode();
    const B = G.batter;
    // batter close-up from the front (k: 0..1 push-in)
    const batterShot = (Bt, k) => {
      const side = Bt.hero.bats === 'L' ? -1 : 1, sc = Bt.sprite.scale || 1, e = k * k * (3 - 2 * k);
      const eye = [Bt.pos[0] + side * (2.15 - 0.45 * e) * Math.max(0.7, sc), 0.55 + 0.55 * sc, Bt.pos[2] - (1.55 - 0.25 * e) * Math.max(0.7, sc)];
      const tgt = [Bt.pos[0] + side * 0.05, 0.66 * sc + 0.05, Bt.pos[2]];
      return { eye, tgt, fov: vfovFor(44, 34, 62), focus: [vdist(eye, tgt), 1.6], snap: 14 };
    };
    if (mode === 'intro') return batterShot(B, clamp(1 - G.introT / 1.7, 0, 1)); // at-bat intro: slow push-in on the batter, crowd behind him
    if (mode.startsWith('gag')) { // from the plate's side, so the victim's face and the far crowd are both in the picture
      const c = G.gagCam, w = c.who, p = [w.pos[0], (w.pos[1] || 0) + (w.lift || 0), w.pos[2]], L = Math.hypot(p[0], p[2]) || 1, h = [-p[0] / L, 0, -p[2] / L], sd = [h[2] * c.side, 0, -h[0] * c.side];
      const tgt = vadd(p, [0, c.up, 0]), eye = vadd(vmad(vmad([p[0], 0, p[2]], h, c.d), sd, c.d * 0.32), [0, Math.max(0.5, p[1] * 0.6 + c.h), 0]);
      return { eye, tgt, fov: vfovFor(44, 38, 60), focus: [c.d, 40], snap: 12 };
    }
    if (mode.startsWith('scene')) return G.scene.cam(vfovFor);
    if (mode.startsWith('cut')) {
      const s = G.cut.shots[G.cut.i]; if (s.cam) return s.cam(vfovFor, G.cut.t); const who = s.who || G.batter, k = clamp(G.cut.t / (s.dur || 2), 0, 1);
      if (s.kind === 'vs') return { eye: [6.4, 2.2, -2.4], tgt: [0, 1.0, -5], fov: vfovFor(64, 44, 66), focus: [8, 20], snap: 14 };
      if (who === G.batter && G.phase !== 'play') return batterShot(who, k);
      // anybody else: from the front, a little off to the side, slow push-in
      const sc = who.sprite.scale || 1, e = k * k * (3 - 2 * k), yw = who.yaw;
      const fw = [Math.sin(yw), 0, Math.cos(yw)], rt = [Math.cos(yw), 0, -Math.sin(yw)], d = (2.1 - 0.4 * e) * Math.max(0.75, sc);
      const base = [who.pos[0], who.pos[1] + (who.lift || 0), who.pos[2]];
      const eye = [base[0] + fw[0] * d + rt[0] * 0.6 * sc, base[1] + 0.95 * sc + 0.12, base[2] + fw[2] * d + rt[2] * 0.6 * sc];
      const tgt = [base[0], base[1] + 0.82 * sc, base[2]];
      return { eye, tgt, fov: vfovFor(42, 32, 58), focus: [vdist(eye, tgt), 1.8], snap: 14 };
    }
    if (mode === 'launch') { // home run: low shot from behind the batter, watching the ball fly
      const side = B && B.hero.bats === 'L' ? -1 : 1;
      const bp = B ? B.pos : [-0.95 * side, 0, 0];
      const b = FLD.ball;
      const eye = [bp[0] - side * 1.7, 0.75, bp[2] + 3.3];
      const tgt = vlerp([bp[0] * 0.5, 1.6, -4], b.pos, 0.8);
      return { eye, tgt, fov: vfovFor(60, 46, 70), focus: [Math.min(30, vdist(eye, b.pos)), 24], snap: 14 };
    }
    if (mode === 'chase') return SPD.chaseCam(vfovFor);
    if (mode === 'bat') {
      // low, close view from behind the plate on the batter's side: the batter is big and his stance reads in profile
      const side = B && B.hero.bats === 'L' ? -1 : 1; // RHB stands at -x
      const sc = B ? (B.sprite.scale || 1) : 1;
      return { eye: [-0.35 * side, 1.0 + 0.3 * sc, 5.0], tgt: [-0.42 * side, 0.95, -8], fov: vfovFor(31, 36, 60), focus: [8, 14], snap: 10 }; // a longish lens: the pitcher is a man, not a dot
    }
    if (mode === 'pitch') {
      const P = G.fld.pos.P;
      const s = P && P.hero.throws === 'L' ? -1 : 1;
      return { eye: [-0.62 * s, 2.95, -MZ - 6.4], tgt: [0, 0.92, 0], fov: vfovFor(15.5, 20, 34), focus: [MZ + 6.4, 6], snap: 10 };
    }
    if (mode === 'field' && G.phase === 'play' && FLD.ball.hr && FX.hrAt) { // home run: look up at the stands and the fireworks
      const a = FX.hrAt;
      const eye = [a[0] * 0.3, 5.5, -8];
      const tgt = [a[0] * 0.8, 9.5, a[2] * 0.85];
      return { eye, tgt, fov: vfovFor(52, 40, 62), focus: [vdist(eye, tgt), 40] };
    }
    if (mode === 'field' || mode === 'overview') return FCAM.view();
    return { eye: [0, 9, 14], tgt: [0, 0, -12], fov: vfovFor(62, 40, 64), focus: [24, 14] };
  },
  // which camera is actually on screen (holds the batting view for a beat after contact, HR launch shot)
  viewMode() {
    if (!G) return 'title';
    if (G.cut) return 'cut' + G.cut.i + (G.cut.shots[G.cut.i].shot || ''); // every shot of a cut is its own camera (snaps)
    if (G.scene) return 'scene' + G.scene.name + (G.scene.key ? G.scene.key() : G.scene.shot || 0);
    if (G.introT > 0 && G.phase === 'batterUp' && G.batter) return 'intro';
    if (G.gagCam && (G.phase === 'play' || G.gagCam.res)) return 'gag' + G.gagCam.id;
    if (G.launchCam > 0 && G.phase === 'play') return 'launch';
    if (G.camHold > 0 && G.camPrev && G.phase === 'play') return G.camPrev;
    if (G.chase && G.phase === 'play') return 'chase';
    return G.camMode;
  },
  updateCam(dt) {
    const c = this.cam, vm = this.viewMode();
    if ((vm === 'field' || vm === 'overview') && !this.camOverride && !(vm === 'field' && FLD.ball.hr && FX.hrAt)) FCAM.update(dt, vm, c); else FCAM.leave();
    const d = this.desiredCam();
    const rate = d.hard || (d.snap || (this.lastMode === 'pitch' && vm === 'field')) && this.lastMode !== vm ? 1 : 1 - Math.exp(-dt * (d.snap ? 9 : vm === 'field' && this.lastMode === 'launch' ? 2.2 : 3.2));
    if (vm !== this.lastMode) this.prevMode = this.lastMode;
    this.lastMode = vm;
    c.eye = vlerp(c.eye, d.eye, rate); c.tgt = vlerp(c.tgt, d.tgt, rate); c.fov = lerp(c.fov, d.fov, rate);
    POST.focus = [lerp(POST.focus[0], d.focus[0], rate), lerp(POST.focus[1], d.focus[1], rate)];
    let eye = c.eye;
    if (FX.shake > 0) { const s = FX.shake * 0.15; eye = vadd(eye, vadd(vscale(R.camRight, gauss() * s), vscale(R.camUp, gauss() * s))); }
    this.aimZoom = lerp(this.aimZoom || 1, G && G.phase === 'aim' ? 0.84 : 1, 1 - Math.exp(-dt * 12));
    glSetCamera(eye, c.tgt, (c.fov * (1 - 0.09 * FX.punch) * this.aimZoom + SPD.fov) * DEG, R.cssW / R.cssH);
  },

  // ---------------- loop ----------------
  loop(t) {
    if (this.frozen) { this.frozenLoop = true; return; }
    requestAnimationFrame(tt => this.loop(tt));
    let dt = Math.min(NET.on ? 0.1 : 0.05, (t - (this.last || t)) / 1000); // (a slow phone must not hold up the other one more than it has to)
    this.last = t;
    // automatic quality fallback on slow devices
    if (G && !this.auto && !this.paused) {
      this.perfT = (this.perfT || 0) + dt; this.perfAvg = this.perfAvg === undefined ? dt : this.perfAvg * 0.97 + dt * 0.03;
      if (!this.perfChecked && this.perfT > 5) { this.perfChecked = true; if (this.perfAvg > 0.034 && R.quality === 'high') { R.quality = 'low'; this.resize(); UI.toast('畫面有點卡，已自動切換成低畫質（可在暫停選單調整）'); const qb = document.getElementById('btnQuality'); if (qb) qb.textContent = '畫質：低'; } }
    }
    if (this.auto) dt = 1 / 30 * this.speed;
    this.frameN++; if (NET.on) { dt = NET.frame(dt); if (G && G.batter || !NET.on) this.show(dt, dt); else ROOM.frame(dt); /* nobody at bat yet: nothing to see, but the letter with the start may have been lost and has to be sent again */ return; } // two phones: the other one has a say in how fast time goes by
    R.time += dt;
    const realDt = dt;
    if (FX.hitstop > 0) { FX.hitstop -= dt; dt *= 0.08; }
    if (G && !this.paused) {
      const steps = this.auto ? Math.max(1, Math.round(this.speed)) : 1;
      for (let i = 0; i < steps; i++) { G.update(this.auto ? 1 / 30 : dt); if (G && G.phase === 'play') ABIL.update(this.auto ? 1 / 30 : dt * G.timeScale * G.slowmo); }
    } else if (!G) this.coverTick(dt);
    ST.cheer = lerp(ST.cheer, ST.cheerTarget, 1 - Math.exp(-dt * 3)); ST.cheerTarget = Math.max(0, ST.cheerTarget - dt * 0.25);
    this.tick(dt);
    FX.update(dt);
    this.show(dt, realDt);
  },
  // one step of 1/60 s, exactly the same on both phones
  tock() {
    let dt = STEP; R.time += dt; if (FX.hitstop > 0) { FX.hitstop -= dt; dt *= 0.08; }
    SIM.tick(); if (G) { G.update(dt); if (G && G.phase === 'play') ABIL.update(dt * G.timeScale * G.slowmo); } if (!NET.on) return; FX.weatherAct(dt);
    COS(() => { ST.cheer = lerp(ST.cheer, ST.cheerTarget, 1 - Math.exp(-dt * 3)); ST.cheerTarget = Math.max(0, ST.cheerTarget - dt * 0.25); this.tick(dt); FX.update(dt); });
  },
  show(dt, realDt) {
    guard(() => this.updateCam(dt));
    const t = performance.now(), _t0 = t;
    guard(() => this.render()); // (a slip in one of these must not take the others with it)
    const _t1 = performance.now();
    guard(() => UI.frame(dt)); guard(() => SHOW.layout()); if (ROOM.st !== 'off') ROOM.frame(realDt);
    guard(() => FX.drawLines(realDt));
    if (this.debug && this.frameN % 20 === 0) console.log('frame', this.frameN, 'render ms', (_t1 - _t0).toFixed(1), 'total', (performance.now() - t).toFixed(1));
  },
  // things around the ball game that run on their own clock: fans, big screen
  tick(dt) { crowdUpdate(dt); scoreTick(dt); STAGE.update(dt); },
  allSprites() {
    const out = [];
    if (G) {
      // batting view = the catcher's eyes: leave the catcher and umpire out so nobody stands beside the batter
      const vm = this.viewMode(), batCam = vm === 'bat' || vm === 'intro' || (vm === 'chase' && (G.chase.up || R.camPos[2] > -2)), C = G.fld && G.fld.pos.C;
      const S = STAGE.back && G.cut && G.cut.shots[G.cut.i], on = p => (!S || p === S.who || p.anim.k === 'act') && !(CLASH.c && G.scene && p !== CLASH.c.f) && !(vm.startsWith('gag') && p !== G.gagCam.who && vdistXZ(p.pos, R.camPos) < 2.2); // in front of a painted backdrop only the cast is there; and nobody's back in front of a close-up
      for (const T of G.teams) for (const id in T.players) { const p = T.players[id]; if (p.sprite.visible && !(batCam && p === C) && on(p)) out.push(p); }
      if (G.ump && !batCam && on(G.ump)) out.push(G.ump);
    }
    else for (const p of this.demo) if (p.sprite.visible) out.push(p);
    return out;
  },
  render() {
    const gl = R.gl;
    if (G && G.scene && G.scene.paint && G.scene.shot === 1) { this.visMode = 'clash'; CLASH.paint(); return; } // the duel on top of the wall has a stage of its own
    postBegin(); FACE.left = 2;
    drawStadium(); STAGE.drawBack();
    const players = this.allSprites();
    this.visMode = this.viewMode();
    // shadows
    const pr = PROG.decal;
    gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u.uVP, false, R.vp);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(R.quadVAO); STAGE.drawMarks(pr);
    for (const p of players) {
      const s = p.sprite.scale * (1 - Math.min(0.5, p.lift * 0.15));
      gl.uniform3f(pr.u.uPos, p.pos[0], groundY(p.pos[0], p.pos[2]) + 0.03, p.pos[2]);
      gl.uniform2f(pr.u.uSize, 0.95 * s, 0.7 * s); gl.uniform1f(pr.u.uRot, 0); gl.uniform1f(pr.u.uShape, 0); gl.uniform4f(pr.u.uCol, 0.05, 0.03, 0.1, 0.42);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!STAGE.back) for (const a of TRIX.things) if (a.sh) { gl.uniform3f(pr.u.uPos, a.pos[0], 0.032, a.pos[2]); gl.uniform2f(pr.u.uSize, a.sh, a.sh * 0.86); gl.uniform1f(pr.u.uShape, 0); gl.uniform4f(pr.u.uCol, 0.05, 0.03, 0.1, 0.4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    for (const a of SHOW.actors) if (!a.hide && (a.m || a.sp) && !a.air) { const s = a.scale / (1 + a.pos[1] * 0.12); gl.uniform3f(pr.u.uPos, a.pos[0], groundY(a.pos[0], a.pos[2]) + 0.03, a.pos[2]); gl.uniform2f(pr.u.uSize, 0.9 * s, 0.75 * s); gl.uniform4f(pr.u.uCol, 0.05, 0.03, 0.1, 0.36); if (a.pos[1] < 25) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const b = FLD.ball;
    const ballVisible = G && b.state !== 'none' && b.pos[1] > -1;
    if (ballVisible) {
      const gy = groundY(b.pos[0], b.pos[2]) + 0.03;
      const hgt = Math.max(0, b.pos[1] - gy);
      const a = (G.pitch && G.pitch.clones && G.phase === 'flight') ? 0.62 : 0.45 / (1 + hgt * 0.08); // clone pitch: only the real ball casts this shadow
      gl.uniform3f(pr.u.uPos, b.pos[0], gy, b.pos[2]); { const q = 1.24 * SPD.size(b.pos); gl.uniform2f(pr.u.uSize, q, q); } gl.uniform1f(pr.u.uShape, 0); gl.uniform4f(pr.u.uCol, 0.02, 0.02, 0.05, a);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // landing marker for fly balls
    if (G && G.phase === 'play' && b.state === 'fly' && FLD.pred && !b.sunBlind && !b.invisible && !(b.skyT > 0) && !W8.fog) {
      const land = FLD.pred.find(pt => !pt.air);
      if (land) {
        const pulse = 0.8 + 0.2 * Math.sin(R.time * 10);
        gl.uniform3f(pr.u.uPos, land.p[0], groundY(land.p[0], land.p[2]) + 0.05, land.p[2]); gl.uniform2f(pr.u.uSize, 1.5 * pulse, 1.5 * pulse); gl.uniform1f(pr.u.uShape, 1); gl.uniform4f(pr.u.uCol, 1, 0.95, 0.6, 0.75);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    // batter's aura ring on the ground
    if (G && G.batter && !STAGE.back && ['batterUp', 'pre', 'windup', 'flight', 'aim'].includes(G.phase) && AURA[G.batter.hero.id]) {
      const B = G.batter, c = AURA[B.hero.id].c, sc = B.sprite.scale || 1, pulse = 0.85 + 0.15 * Math.sin(R.time * 4);
      gl.uniform3f(pr.u.uPos, B.pos[0], groundY(B.pos[0], B.pos[2]) + 0.04, B.pos[2]); gl.uniform2f(pr.u.uSize, 1.5 * sc * pulse, 1.5 * sc * pulse); gl.uniform1f(pr.u.uShape, 1); gl.uniform4f(pr.u.uCol, c[0], c[1], c[2], 0.55);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    // sprites
    const batView = G && this.viewMode() === 'bat' && ['pre', 'windup', 'flight', 'batterUp', 'result', 'play', 'aim'].includes(G.phase);
    const E = R.envTone || [1, 1, 1];
    toonBegin(POST.main.w, POST.main.h);
    for (const p of players) {
      const sp = p.sprite; sp.gray = p.petrify > 0 || p.gray ? 1 : 0; sp.xray = p.xrayT > 0 && (R.time * 15 | 0) % 2 === 0; sp.dis = p.dis || 0; toonDraw(sp, E, POST.main.h); if (p.wear) drawWear(p, POST.main.h);
      if (p.ghosts) for (const g of p.ghosts) { const k = [sp.pos, sp.yaw, sp.dis, sp.face]; sp.pos = g.pos; if (g.yaw !== undefined) sp.yaw = g.yaw; sp.dis = g.dis === undefined ? 0.5 : g.dis; toonDraw(sp, E, POST.main.h); [sp.pos, sp.yaw, sp.dis, sp.face] = k; }
    }
    if (!STAGE.back) TRIX.draw(POST.main.h); SHOW.draw(POST.main.h);
    if (ballVisible && !(G.phase === 'flight' && G.pitch && G.pitch.junk)) this.drawBall();
    FX.zoneFrame = batView && ['pre', 'windup', 'flight'].includes(G.phase) ? (G.batter && G.batter.hero.passive.id === 'tinyZone' ? 0.6 : 1) : 0;
    FX.draw();
    postEnd(); STAGE.drawPanels();
  },
  halfBall(pos, H, a) { toonMesh(prop('half'), { pos, scale: SPD.size(pos) * 0.62, yaw: 0, rot: [R.time * 9, 0, a + R.time * 6] }, H); },
  drawBall() {
    const b = FLD.ball, p = G.pitch, H = POST.main.h, K = b.holder, C = SIM.on && CLASH.c && CLASH.c.mitt && CLASH.c.f.sprite.J ? CLASH.c.f : null; if (C || SIM.on && b.state === 'held' && K && !(K.hotT > 0) && !(K.noseT > 0)) { const at = b.pos; b.pos = C ? CLASH.tip(C) : heldAt(K); try { this.paintBall(b, p, H); } finally { b.pos = at; } } else this.paintBall(b, p, H);
  },
  paintBall(b, p, H) {
    if (b.state === 'held' && (this.visMode === 'bat' || this.visMode === 'chase' || (b.holder && b.holder.sprite && !b.holder.sprite.visible))) return; // in a mitt nobody can see
    if (G.phase === 'flight' && p && p.clones) { // clone pitch: the pack looks identical (true sight dims the fakes)
      for (const c of p.clones) if (p.t / c.T <= 1.02) SPD.drawBall(clonePos(p, c, p.t), H, p.trueSight ? [0.42, 0.42, 0.5] : null);
      SPD.drawBall(b.pos, H, p.trueSight ? [0.6, 1, 0.6] : null);
    }
    else if (b.visible !== false && !(b.invisible && G.phase === 'play' && FLD.playT < 1.5)) { if (b.slash && (b.state === 'fly' || b.state === 'loose')) this.halfBall(b.pos, H, 0); else if (b.mask) toonMesh(prop(b.mask), { pos: [b.pos[0], b.pos[1] - 0.05, b.pos[2]], yaw: Math.atan2(b.vel[0], b.vel[2]), scale: b.mask === 'snowball' ? SPD.size(b.pos) : 1.3, rot: b.mask === 'snowball' ? [SPD.spin * 0.3, 0, 0] : [Math.sin(R.time * 26) * 0.12, 0, 0], pivot: b.mask === 'snowball' ? [0, 0.5, 0] : undefined }, H); else SPD.drawBall(b.pos, H); }
    const ph = FLD.phantomBall;
    if (ph && !ph.dead) this.halfBall(ph.pos, H, PI);
  },
};
function animatePlayerDemo(p, dt) {
  p.anim.t += dt; p.animT += dt;
  const sp = p.sprite; sp.pos = p.pos; sp.yaw = p.yaw; sp.scale = p.hero.look.scale || 1; sp.sq = p.anim.k === 'swing' && !p.hero.archer ? swingSq(clamp(p.anim.t / p.anim.dur, 0, 1)) : [1, 1];
  sp.look._t = p.animT; let P = playerPose(p, p.anim.k === 'pitch' ? p.anim.t : p.animT);
  if (p.from && p.anim.t < 0.22) P = lerpPose(p.from, P, smooth(p.anim.t / 0.22)); else p.from = null; // no jump between one pose and the next
  sp.pose = P; sp.poseKey = p.anim.k + ':' + Math.floor(p.animT * 60); sp.face = moodOf(p, dt);
}
if (!window.__noBoot) window.addEventListener('load', () => MAIN.boot());
