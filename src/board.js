// ===== board.js : the manager's blackboard: who plays where, who bats when, and the signs =====
// your own line-ups, one for each team, kept on this device
const LINEUPS = {
  m: {},
  base(id) {
    const L = LINEUP[id], pos = {}; for (const k of L.order) { const p = HERO[k].pos; if (FIELD_OF[p]) pos[p] = k; }
    return { order: L.order.slice(), pos, sp: L.sp, rp: L.rp, bench: L.bench.slice() };
  },
  // the other dugout does not write the same names down every day
  cpu(id) {
    const L = this.base(id), any = l => l[Math.floor(rand() * l.length)], hit = () => L.bench.filter(k => !HERO[k].delivery), put = (o, n) => { L.order[L.order.indexOf(o)] = n; L.bench = L.bench.filter(k => k !== n); if (!HERO[o].delivery) L.bench.push(o); };
    if (rand() < 0.35) { const i = L.order.indexOf(L.sp); [L.sp, L.rp] = [L.rp, L.sp]; if (i >= 0) L.order[i] = L.sp; }
    if (L.order.includes(L.sp)) { if (!HERO[L.sp].activeBat || rand() < 0.35) put(L.sp, any(hit())); } else { const dh = L.order.find(k => !Object.values(L.pos).includes(k)); if (dh && hit().length && rand() < 0.25) put(dh, any(hit())); }
    for (let k = 0; k < 2; k++) { const i = Math.floor(rand() * 8); [L.order[i], L.order[i + 1]] = [L.order[i + 1], L.order[i]]; }
    return L;
  },
  get(id) {
    if (!this.m[id]) { let s = null; try { s = JSON.parse(localStorage.getItem('hb_line_' + id)); } catch (e) { } this.m[id] = this.ok(id, s) ? s : this.base(id); }
    return this.m[id];
  },
  // a saved line-up is only used if it is one: nine different batters, eight positions, both pitchers, the rest on the bench
  ok(id, s) {
    if (!s || !Array.isArray(s.order) || s.order.length !== 9 || !s.pos) return false; const all = HEROES.filter(h => h.team === id).map(h => h.id), P = Object.keys(FIELD_OF).map(k => s.pos[k]);
    if (new Set(s.order).size !== 9 || new Set(P).size !== 8 || !P.every(p => s.order.includes(p)) || !s.order.every(p => all.includes(p))) return false;
    const pit = LINEUP[id]; if (![pit.sp, pit.rp].includes(s.sp) || ![pit.sp, pit.rp].includes(s.rp) || s.sp === s.rp || s.order.includes(s.rp)) return false;
    s.bench = all.filter(k => !s.order.includes(k) && k !== s.sp && k !== s.rp); return s.order.filter(k => !P.includes(k)).every(k => k === s.sp || !HERO[k].delivery);
  },
  save(id) { try { localStorage.setItem('hb_line_' + id, JSON.stringify(this.m[id])); } catch (e) { } },
  reset(id) { this.m[id] = this.base(id); try { localStorage.removeItem('hb_line_' + id); } catch (e) { } },
};
const BD_AT = { P: [50, 55], C: [50, 87], '1B': [80, 57], '2B': [67, 33], SS: [33, 33], '3B': [20, 57], LF: [15, 13], CF: [50, 9], RF: [85, 13], DH: [87, 88] }, BD_BASE = [[50, 88], [79, 57], [50, 27], [21, 57]];
const BOARD = {
  mode: null, sel: null, plan: null, team: () => UI.form === 'scrNet' ? ROOM.mine() : UI.opts.team,
  init() {
    $('#btnBoard').onclick = () => this.open('game'); $('#btnLineup').onclick = () => { SFX.init(); this.open('pre'); };
    $('#bdClose').onclick = () => this.close(); $('#bdReset').onclick = () => { SFX.click(); LINEUPS.reset(this.team()); this.sel = null; this.draw(); this.note('恢復成原本的先發名單'); };
    $('#bdYes').onclick = () => { const f = this.plan; this.plan = null; this.sel = null; SFX.click(); if (f) f(); if (this.mode) this.draw(); }; $('#bdNo').onclick = () => { this.plan = null; this.sel = null; SFX.click(); this.draw(); };
    $('#scrBoard').addEventListener('click', e => { const b = e.target.closest('[data-id]'), a = e.target.closest('[data-act]'); if (a && !a.disabled) this.act(a.dataset.act); else if (b) this.tap(b.dataset.id, b.dataset.w); });
  },
  open(mode) {
    if (mode === 'game' && (!G || G.phase !== 'pre' || G.cut || G.scene || G.holdT > 0)) return;
    this.mode = mode; this.sel = null; this.plan = null; this.in = null; SFX.click(); if (mode === 'game') { if (NET.on) CMD.send('wait', { s: 30, k: 'board' }); else MAIN.paused = true; }
    UI.show('scrBoard'); $('#scrBoard').classList.toggle('pre', mode === 'pre'); $('#hud').classList.add('board'); this.draw(); this.note();
  },
  close() {
    SFX.click(); $('#hud').classList.remove('board'); if (this.mode === 'pre') { LINEUPS.save(this.team()); UI.show(UI.form); ROOM.tell(); return; }
    if (NET.on && this.mode) CMD.send('wait', { s: 0 }); this.mode = null; UI.hideScreens(); MAIN.paused = false; MUSIC.pause(false); if (G && G.isUserDefense()) UI.showPitchMenu(true); if (this.in) TAC.enter(this.in); this.in = null;
  },
  // what the manager has decided. With two phones it takes a moment until it comes back and is done on both
  tell(d) { CMD.send('board', d); },
  obey(side, d) {
    const g = G, T = g.teams[side], off = side === g.half, P = T.players[d.id], free = P && TAC.free(T).includes(P), mine = side === g.user; if (g.phase !== 'pre' || g.cut || g.scene) { if (mine) UI.toast('慢了一步，球已經投出來了'); return; }
    if (d.a === 'kit') { if (P && !free) TAC.aid(T, P); } else if (d.a === 'bat') { if (off && free) TAC.enter(P); } else if (d.a === 'run') { const r = FLD.runners.find(q => q.pl.id === d.who && q.state === 'base'); if (off && free && r) TAC.pinchRun(r, P); }
    else if (off) return; else if (d.a === 'sub') { if (free) TAC.fieldSub(d.at, P); } else if (d.a === 'swap') { if (d.x !== 'P' && d.y !== 'P') TAC.swapPos(d.x, d.y); } else if (d.a === 'shift') TAC.setShift(d.k); else if (d.a === 'ibb') { g.wait(side, 0); g.intentionalWalk(); }
    if (mine && this.mode === 'game') this.draw();
  },
  note(t) {
    $('.bdNote').textContent = t || (this.mode === 'pre' ? '點兩個人就對調：場上是守位，名單是打序' : G.isUserOffense() ? '先點板凳上的人，再點要換下來的打者或跑者' : '點板凳再點場上＝換人，點場上兩個人＝對調守位');
  },
  nums(h) { const s = h.stats; return h.delivery ? `球速 ${s.velo}・控球 ${s.ctrl}・變化 ${s.brk}・體力 ${s.sta}` : `力量 ${s.pow}・巧打 ${s.con}・速度 ${s.spd}・守備 ${s.fld}・肩力 ${s.arm}`; },
  ask(t, f) { this.plan = f; $('.bdAsk p').innerHTML = t; $('.bdAsk').hidden = false; },
  // ---------------- pictures ----------------
  mag(h, at, o = {}) { // a fridge magnet: his face, his name on a strip of tape, his strength under it
    const p = o.pl, k = p ? clamp(p.hp / p.maxHp, 0, 1) : 1, cls = ['mag', this.sel && this.sel.id === h.id && (this.sel.w === o.w || this.mode === 'game') ? 'sel' : '', o.can ? 'can' : '', o.cls || ''].join(' ');
    return `<button class="${cls}" data-id="${h.id}" data-w="${o.w || ''}"${at ? ` style="left:${at[0]}%;top:${at[1]}%"` : ''}><img alt="" src="${UI.face(h, p && k < 0.3 ? 'hurt' : 'focus')}"><b>${h.name}</b>${o.tag ? `<em>${o.tag}</em>` : ''}${p && !o.off ? `<i class="mhp${k <= 0.3 ? ' low' : k <= 0.55 ? ' mid' : ''}"><u style="width:${(k * 100).toFixed(0)}%"></u></i>` : ''}${o.st !== undefined ? `<i class="mhp st"><u style="width:${(o.st * 100).toFixed(0)}%"></u></i>` : ''}</button>`;
  },
  draw() {
    $('.bdAsk').hidden = !this.plan; const men = $('.bdMen'), sit = $('.bdSit'), acts = $('.bdActs'), ord = $('.bdOrder'); let m = '', s = '', a = '';
    if (this.mode === 'pre') {
      const L = LINEUPS.get(this.team()), sel = this.sel, dh = L.order.find(k => k !== L.sp && !Object.values(L.pos).includes(k)), tag = (h, k) => { const f = TAC.misfit(h, k); return f > 1 ? '不習慣' : f ? '客串' : ''; }, can = w => !!sel && this.fits(sel, w);
      $('#scrBoard h2').textContent = '先發名單'; $('.bdSub').textContent = '';
      for (const k in FIELD_OF) m += this.mag(HERO[L.pos[k]], BD_AT[k], { w: 'f' + k, tag: tag(HERO[L.pos[k]], k), can: can('f') }); m += this.mag(HERO[L.sp], BD_AT.P, { w: 'P', can: can('P') }); if (dh) m += this.mag(HERO[dh], BD_AT.DH, { w: 'fDH', tag: '只打擊', can: can('f') });
      ord.hidden = false; ord.innerHTML = L.order.map((id, i) => `<button class="bdO${sel && sel.id === id && sel.w === 'o' ? ' sel' : ''}${can('o') ? ' can' : ''}" data-id="${id}" data-w="o"><i>${i + 1}</i><img alt="" src="${UI.face(HERO[id])}"><b>${HERO[id].name}</b></button>`).join('');
      for (const id of L.bench) s += this.mag(HERO[id], null, { w: 'b', can: can('b') }); s += this.mag(HERO[L.rp], null, { w: 'r', tag: '後援', can: can('r') });
      men.innerHTML = m; sit.innerHTML = s; acts.innerHTML = ''; $('#bdReset').hidden = false; $('#bdClose').textContent = '就這樣！'; return;
    }
    const T = G.teams[G.user], off = G.isUserOffense(), sel = this.sel, benchSel = sel && sel.w === 'b', kit = sel && sel.w === 'kit';
    $('#scrBoard h2').textContent = '戰術板'; $('.bdSub').textContent = off ? '進攻中' : '防守中'; ord.hidden = true; ord.innerHTML = ''; $('#bdReset').hidden = true; $('#bdClose').textContent = '回場上 ▶';
    if (off) {
      const bt = this.in || G.batter; m += this.mag(bt.hero, BD_BASE[0], { w: this.in ? 'next' : 'bat', pl: bt, tag: this.in ? '代打' : '打者', can: !this.in && benchSel || kit }); for (const r of FLD.runners) m += this.mag(r.pl.hero, BD_BASE[r.base], { w: 'run', pl: r.pl, tag: '跑者', can: benchSel || kit });
      for (let i = 0, n = 0; i < 9 && n < 2; i++) { const p = T.order[(T.idx + i) % 9]; if (!p || p.ko || p === G.batter || FLD.runners.some(r => r.pl === p)) continue; m += this.mag(p.hero, [[13, 88], [13, 26]][n], { w: 'next', pl: p, tag: n ? '再下一棒' : '下一棒', can: kit, cls: 'small' }); n++; }
      a = `<button class="bdA${T.bunt ? ' on' : ''}" data-act="bunt"${T.armed ? ' disabled' : ''}>短打暗號</button>`;
    } else {
      for (const k of POS_ORDER) { const p = T.pos[k]; if (p) m += this.mag(p.hero, BD_AT[k], { w: k === 'P' ? 'P' : 'f', pl: p, st: k === 'P' ? p.stamina : undefined, tag: p.unfit > 1 && k !== 'P' ? '不習慣' : p.unfit > 2 ? '臨時' : '', can: benchSel || kit || !!(sel && sel.w === 'f' && k !== 'P' && sel.id !== p.id) }); else m += `<button class="mag none can" data-id="${k}" data-w="hole" style="left:${BD_AT[k][0]}%;top:${BD_AT[k][1]}%"><b>沒人守</b></button>`; }
      const S = T.shift || ''; a = `<span class="bdSeg"><b>站位</b>${[['in', '往前'], ['', '正常'], ['deep', '往後']].map(([k, t]) => `<button class="${S === k ? 'on' : ''}" data-act="shift:${k}">${t}</button>`).join('')}</span><button class="bdA" data-act="ibb">故意保送</button>`;
    }
    a += `<button class="bdA kit${kit ? ' on' : ''}" data-act="kit"${T.kits > 0 ? '' : ' disabled'}><svg viewBox="0 0 32 28" aria-hidden="true"><path d="M11 6V2h10v4M2 6h28v20H2z" fill="#fff" stroke="#1d1020" stroke-width="2.600" stroke-linejoin="round"/><path d="M16 10v12M10 16h12" stroke="#e5301f" stroke-width="4.500"/></svg>急救箱 ${T.kits || 0}</button>`;
    const free = TAC.free(T), away = [...T.bench, T.rp, ...Object.values(T.players)].filter((p, i, l) => p && l.indexOf(p) === i && !free.includes(p) && (p.ko || p.gone));
    for (const p of free) s += this.mag(p.hero, null, { w: 'b', pl: p, tag: p.hero.delivery ? '投手' : '' }); for (const p of away.slice(0, 4)) s += this.mag(p.hero, null, { w: 'off', pl: p, off: 1, tag: p.ko ? '送醫' : '已下場', cls: 'off' });
    men.innerHTML = m; sit.innerHTML = s || '<p>板凳空了</p>'; acts.innerHTML = a;
  },
  // ---------------- hands ----------------
  fits(sel, w) { const a = sel.w[0], b = w[0]; return a === 'o' ? b === 'o' || b === 'b' : a === 'f' ? b === 'f' || b === 'b' : a === 'b' ? b === 'f' || b === 'o' : a === 'r' ? b === 'P' : a === 'P' ? b === 'r' || sel.dh && b === 'o' : false; },
  tap(id, w) {
    if (this.plan) return; if (this.mode === 'pre') { this.tapPre(id, w); return; }
    const T = G.teams[G.user], off = G.isUserOffense(), S = this.sel, P = T.players[id]; if (w === 'off' || !P && w !== 'hole') return; SFX.click();
    if (S && S.w === 'kit') { if (P && w !== 'b' && T.kits > 0 && !P.ko) { this.tell({ a: 'kit', id }); this.note(`${P.hero.name}貼好藥布了！`); this.sel = null; SFX.cheer(0.6); } else this.note('急救箱要給場上的人用'); this.draw(); return; }
    if (w === 'b') { this.sel = S && S.id === id ? null : { id, w }; this.draw(); this.note(this.sel ? `${P.hero.name}要${off ? '換誰' : '守哪裡'}？　${this.nums(P.hero)}` : ''); return; }
    if (S && S.w === 'b') {
      const sub = T.players[S.id], n = sub.hero.name, end = '<small>換下來的人這場不能再上場</small>';
      if (off) {
        if (w === 'next') { this.note(this.in === P ? '他正要上場代打' : '還沒輪到他，等他上場再換'); return; }
        if (w === 'bat') this.ask(`讓<b>${n}</b>代打<b>${P.hero.name}</b>？${end}`, () => { if (NET.on) { this.tell({ a: 'bat', id: S.id }); this.close(); return; } TAC.enterLater(sub); this.in = sub; this.note(`${n}準備代打！`); }); else { const r = FLD.runners.find(q => q.pl === P); if (r) this.ask(`讓<b>${n}</b>代跑<b>${P.hero.name}</b>？${end}`, () => { this.tell({ a: 'run', id: S.id, who: id }); this.note(`${n}上去代跑了`); }); }
      } else if (w === 'hole') this.ask(`讓<b>${n}</b>上去守${POS_NAME[id]}？`, () => { this.tell({ a: 'sub', id: S.id, at: id }); this.note(`${n}上場`); });
      else { const k = P.fpos, bad = TAC.misfit(sub.hero, k); this.ask(k === 'P' ? `換<b>${n}</b>上來投球？${sub.hero.delivery ? '' : '<small>他不是投手，球會很慢</small>'}${end}` : `讓<b>${n}</b>換下<b>${P.hero.name}</b>守${POS_NAME[k]}？${bad > 1 ? '<small>這個位置他不習慣，容易漏接</small>' : ''}${end}`, () => { this.tell({ a: 'sub', id: S.id, at: k }); this.note(`${n}上場`); }); }
      this.draw(); return;
    }
    if (off || w === 'hole' || w === 'P') { this.sel = null; this.draw(); this.note(w === 'P' ? '投手要從板凳換人' : off ? '先點板凳上的人' : '先點板凳上的人'); return; }
    if (S && S.w === 'f' && S.id !== id) { const x = T.players[S.id]; this.tell({ a: 'swap', x: x.fpos, y: P.fpos }); this.sel = null; this.draw(); this.note(`${x.hero.name}和${P.hero.name}對調`); return; }
    this.sel = S && S.id === id ? null : { id, w }; this.draw(); this.note(this.sel ? `${P.hero.name}要跟誰對調？` : '');
  },
  tapPre(id, w) {
    const t = this.team(), L = LINEUPS.get(t), S = this.sel; SFX.click(); if (S && S.id === id && S.w === w) { this.sel = null; this.draw(); this.note(); return; }
    const me = { id, w, dh: w === 'P' && !L.order.includes(L.sp) }; if (!S || !this.fits(S, w)) { this.sel = me; this.draw(); this.note(w === 'r' ? `${HERO[id].name}要先發的話，點投手丘上的人` : w === 'P' ? me.dh ? `要讓${HERO[id].name}也上場打擊，點下面的打序` : `${HERO[id].name}先發。要換投手請點後援` : `${HERO[id].name}要跟誰換？　${this.nums(HERO[id])}`); return; }
    const posOf = k => Object.keys(L.pos).find(q => L.pos[q] === k), a = S, b = me, two = [a, b], pick = q => two.find(x => x.w[0] === q); let msg = '';
    if (pick('r') && pick('P')) { const o = L.order.indexOf(L.sp); [L.sp, L.rp] = [L.rp, L.sp]; if (o >= 0) L.order[o] = L.sp; msg = `${HERO[L.sp].name}先發！`; }
    else if (a.w === 'o' && b.w === 'o') { const i = L.order.indexOf(a.id), j = L.order.indexOf(b.id); L.order[i] = b.id; L.order[j] = a.id; msg = `${HERO[a.id].name}和${HERO[b.id].name}打序對調`; }
    else if (a.w[0] === 'f' && b.w[0] === 'f') { const x = posOf(a.id), y = posOf(b.id); if (x) L.pos[x] = b.id; if (y) L.pos[y] = a.id; msg = '守位對調'; }
    else if (pick('P') && pick('o')) { const o = pick('o').id, dh = L.order.find(k => !posOf(k)); if (dh) { L.bench.push(dh); L.order[L.order.indexOf(dh)] = L.sp; msg = `${HERO[L.sp].name}自己打，${HERO[dh].name}回板凳`; } }
    else if (pick('b')) { const n = pick('b').id, o = two.find(x => x.w !== 'b').id, i = L.order.indexOf(o), p = posOf(o); L.order[i] = n; if (p) L.pos[p] = n; L.bench = L.bench.filter(k => k !== n); if (o !== L.sp) L.bench.push(o); msg = o === L.sp ? `${HERO[n].name}代替投手打擊` : `${HERO[n].name}先發，${HERO[o].name}坐板凳`; }
    this.sel = null; this.draw(); this.note(msg);
  },
  act(k) {
    if (this.plan) return; SFX.click(); const T = G.teams[G.user];
    if (k === 'bunt') { const on = !T.bunt; UI.toggleBunt(); this.draw(); this.note(on ? '這一球短打！球到時點左半邊或右半邊' : '取消短打'); }
    else if (k.startsWith('shift')) { this.tell({ a: 'shift', k: k.slice(6) }); this.draw(); this.note({ in: '全隊往前：搶本壘、防短打，但容易被打穿', deep: '全隊往後：防長打，但前面會空出來', '': '回到正常站位' }[k.slice(6)]); }
    else if (k === 'ibb') this.ask(`故意保送<b>${G.batter.hero.name}</b>？<small>不跟他對決，直接讓他上一壘</small>`, () => { this.in = null; this.mode = null; $('#hud').classList.remove('board'); UI.hideScreens(); MAIN.paused = false; this.tell({ a: 'ibb' }); });
    else if (k === 'kit') { this.sel = this.sel && this.sel.w === 'kit' ? null : { id: '', w: 'kit' }; this.draw(); this.note(this.sel ? '要幫誰貼藥布？體力 +40，投手還會回氣' : ''); }
  },
};
TAC.enterLater = sub => { sub.inGame = true; }; // he is promised: nobody else may pick him while the board is still up
