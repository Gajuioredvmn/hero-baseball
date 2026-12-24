// ===== lobby.js : 戰帖, a challenge to somebody who holds a phone of his own. Hermes carries the letter and tells you how it went =====
const BUILD = '__BUILD__', PEN_NAMES = ['路過土地公', '隔壁的龍王', '想睡的雷公', '無名小神', '天庭實習生', '蟠桃小偷', '月老的表弟', '河童教練', '迷路的天狗', '打工的牛頭', '沒領薪的鬼', '失眠的羊'];
const TAUNT = ['就這樣？', '我阿嬤都打得到', '剛剛是手滑！', '主審你睡著了嗎', '快點啦！', '這球漂亮！', '饒了我吧……', '再來再來！'];
const OTHER = t => t === 'E' ? 'W' : 'E', TEAMN = { E: '東方神將隊', W: '西方神祇隊' };
const ROOM = {
  st: 'off', // off | door | call (on the way) | open (waiting for somebody) | room (both here) | play | after
  L: null, host: false, code: '', id: '', name: '', him: null, no: 0, ok: '', set: null, go: null, q: 0, said: [0, 0], his: 0, typed: '', sent: 0, faces: {},
  live() { return this.st === 'play' || this.st === 'after'; }, mine() { return this.set ? this.host ? this.set.team : OTHER(this.set.team) : UI.opts.team; }, key() { return this.set ? this.set.v + '.' + this.no : ''; }, who() { return this.him ? this.him.n : '對手'; },
  init() {
    this.id = Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''); try { this.name = localStorage.getItem('hb_name') || ''; } catch (e) { } if (!this.name) this.name = PEN_NAMES[Math.floor(Math.random() * PEN_NAMES.length)];
    const nm = $('#netName'), keep = () => { this.name = this.clean(nm.value) || PEN_NAMES[Math.floor(Math.random() * PEN_NAMES.length)]; nm.value = this.name; try { localStorage.setItem('hb_name', this.name); } catch (e) { } this.tell(); }; nm.value = this.name; nm.onchange = keep; nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') nm.blur(); };
    $('#netDice').onclick = () => { SFX.init(); SFX.click(); let n; do n = PEN_NAMES[Math.floor(Math.random() * PEN_NAMES.length)]; while (n === nm.value); nm.value = n; keep(); };
    $('#btnNet').onclick = () => { SFX.init(); SFX.click(); this.door(); }; $('#netBack').onclick = () => { SFX.click(); if (this.st === 'door') { this.st = 'off'; UI.show('scrTitle'); } else { this.leave(); this.door(); } };
    $('#netHost').onclick = () => { SFX.init(); SFX.click(); nm.blur(); this.invite(); }; $('#netKeys').innerHTML = '123456789'.split('').map(d => `<button data-k="${d}">${d}</button>`).join('') + '<button data-k="x" class="wd">清掉</button><button data-k="0">0</button><button data-k="b" class="wd" aria-label="退一格"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M11 3h18v18H11L2 12Z" fill="#fffdf4" stroke="#1d1020" stroke-width="3" stroke-linejoin="round"/><path d="m16 8 8 8m0-8-8 8" stroke="#e5301f" stroke-width="3.500" stroke-linecap="round"/></svg></button>';
    $('#netKeys').onclick = e => { const b = e.target.closest('button'); if (b) { SFX.init(); this.dial(b.dataset.k); } }; addEventListener('keydown', e => { if ($('#scrNet').hidden || this.st !== 'door' || e.target === nm) return; if (/^\d$/.test(e.key)) this.dial(e.key); else if (e.key === 'Backspace') this.dial('b'); });
    $('#netShare').onclick = () => this.share(); $('#netGo').onclick = () => { SFX.init(); this.ready(); }; $('#netLine').onclick = () => { SFX.click(); BOARD.open('pre'); }; $('#netPark').onclick = () => { if (this.host) { SFX.click(); TOUR.open(); } else this.nope(); };
    document.querySelectorAll('#scrNet .seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.onclick = () => { if (!this.host) { this.nope(); return; } SFX.click(); const k = seg.dataset.set, v = b.dataset.v; this.change({ [k]: k === 'team' ? v : +v }); }));
    $('#sayBox').innerHTML = TAUNT.map((t, i) => `<button data-i="${i}">${t}</button>`).join(''); $('#btnSay').onclick = () => { SFX.click(); $('#sayBox').hidden = !$('#sayBox').hidden; }; $('#sayBox').onclick = e => { const b = e.target.closest('button'); if (b) { $('#sayBox').hidden = true; this.shout(+b.dataset.i); } };
  },
  // the page has just been opened: were we in the middle of something? Or has somebody sent us here?
  arrive() {
    const m = /[?&]room=(\d{4})\b/.exec(location.search); if (m) try { history.replaceState(null, '', location.pathname + (location.search.replace(/([?&])room=\d{4}&?/, '$1').replace(/[?&]$/, '')) + location.hash); } catch (e) { }
    if (this.back() || !m || LINK.kind() !== 'peer') return; this.door(); this.typed = m[1]; this.boxes(); this.join(m[1]);
  },
  clean: s => [...String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>&"'`]/g, '').trim()].slice(0, 6).join(''),
  // ---------- Hermes ----------
  face(k) {
    if (this.faces[k]) return this.faces[k]; const [mood, pose, t] = { hi: ['proud', 'fistPump', 0.3], run: ['effort', 'run', 0.16], win: ['win', 'cheer', 0.3], sad: ['out', 'sad', 0.6], what: ['shock', 'hurt', 0.2], wait: ['focus', 'stand', 0.4] }[k], sp = makeHeroSprite(HERO.hermes); sp.look._t = 0.6; sp.yaw = 0; sp.scale = 1; sp.face = lookOf('hermes', mood); sp.pose = POSE[pose](t); FACE.left = 2;
    return (this.faces[k] = UI.sticker(toonPicture(sp, 170, 170, { yaw: k === 'run' ? 0.95 : 0.42, tall: 1.8, cy: 0.82 }), 6).toDataURL());
  },
  say(k, t) { this.hm = k; $('.ntHm').src = this.face(k); $('.ntHm').className = 'ntHm ' + k; const s = $('.ntSay'); s.textContent = t; s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; clearTimeout(this.idle); if (this.st === 'open') this.idle = setTimeout(() => { if (this.st === 'open') this.say(...[['wait', '他是不是在上廁所？'], ['wait', '號碼有傳給他嗎？'], ['hi', '放心，我不收運費。'], ['wait', '站太久，翅膀有點痠……']][Math.floor(Math.random() * 4)]); }, 14000); },
  fly(back) { const e = $('.ntLt'); e.classList.remove('go', 'in'); void e.getBoundingClientRect(); e.classList.add(back ? 'in' : 'go'); SFX.whoosh(1.1); },
  // ---------- the door: write a letter, or answer one ----------
  door(k, t) { this.st = 'door'; this.lost = false; $('.ntLt').classList.remove('go', 'in'); UI.form = 'scrNet'; this.typed = ''; this.boxes(); $('.ntDoor').hidden = false; $('.ntRoom').hidden = true; UI.show('scrNet'); $('#netName').value = this.name; this.say(k || 'hi', t || '要找誰打？戰帖我來送，三秒就到！'); },
  boxes() { document.querySelectorAll('#netIn i').forEach((e, i) => { e.textContent = this.typed[i] || ''; e.classList.toggle('on', i === this.typed.length); }); },
  dial(k) { if (this.st !== 'door') return; if (k === 'x') this.typed = ''; else if (k === 'b') this.typed = this.typed.slice(0, -1); else if (this.typed.length < 4) this.typed += k; SFX.click(); this.boxes(); if (this.typed.length === 4) this.join(this.typed); },
  invite(n = 0, again) { // again: the page was lost, the number is still ours
    this.host = true; this.no = 0; this.go = null; this.ok = ''; this.q = 0; this.him = null; if (!again || !this.set) this.set = { v: 1, team: UI.opts.team, park: TOUR.pick, inn: UI.opts.innings, first: UI.opts.first ? 1 : 0 }; const code = this.code = again || String(1000 + Math.floor(Math.random() * 9000)); this.st = 'call'; if (!n) this.say('run', again ? '畫面剛剛不見了，我去把戰帖撿回來……' : '等等，我去寫號碼牌……'); $('#netHost').disabled = true;
    this.L = LINK.open(code, true, this.id, this.ears({ ready: () => { this.st = 'open'; $('#netHost').disabled = false; this.view(); this.say('hi', again ? '撿回來了！號碼一樣，等他過來。' : '把號碼告訴朋友，我在這裡等他。'); this.fly(true); this.seat(); SFX.bell && SFX.bell(); }, fail: w => { if (w === 'taken' && n < (again ? 12 : 6)) { if (again) setTimeout(() => { if (this.st === 'call') this.invite(n + 1, again); }, 1600); else this.invite(n + 1); return; } $('#netHost').disabled = false; this.trouble(w); } }));
  },
  join(code) { this.host = false; this.no = 0; this.go = null; this.ok = ''; this.q = 0; this.him = null; this.set = null; this.code = code; this.st = 'call'; this.say('run', '收到！我飛過去看看……'); this.fly(); this.L = LINK.open(code, false, this.id, this.ears({ ready() { }, fail: w => this.trouble(w) })); },
  // a phone short of memory throws the page away as soon as you look at something else (the very moment you send the number to a friend): then we take our seat again
  seat() { try { if (this.st === 'off' || this.st === 'door' || this.st === 'call') sessionStorage.removeItem('hb_seat'); else sessionStorage.setItem('hb_seat', JSON.stringify({ code: this.code, host: this.host, id: this.id, st: this.st, t: Date.now(), set: this.set })); } catch (e) { } },
  back() {
    let s = null; try { s = JSON.parse(sessionStorage.getItem('hb_seat')); } catch (e) { } if (!s || !/^\d{4}$/.test(s.code) || Date.now() - s.t > 300000 || !s.id) return false; this.id = String(s.id); setTimeout(() => { this.door('run', '剛剛斷了，我帶你回去……'); this.lost = s.st === 'play'; if (s.host) { this.invite(0, s.code); if (s.set && (PARKS[s.set.park] || s.set.park === 'any')) this.set = s.set; } else { this.typed = s.code; this.boxes(); this.join(s.code); } }, 60); return true;
  },
  ears(h) { return Object.assign(h, { up: () => { if (this.gone && this.st === 'room' && this.him) this.say('win', `找到${this.who()}了！`); this.gone = 0; this.send(); if (NET.on) NET.flush(true); }, down: () => { this.gone = performance.now(); if (this.st === 'room') { if (this.host) this.left(); else { this.ok = this.him.ok = ''; this.view(); this.say('sad', `${this.who()}的訊號不見了，我再去找找……`); } } }, data: (k, o) => { if (!o || typeof o !== 'object') return; if (k === 'l') this.got(o); else if (k === 'm') { if (NET.on && o.no === NET.no) NET.hear(o); else if (o.z && !(o.no <= NET.no && NET.on)) this.page(o); } } }); },
  // a page of the other one's account of how things stand
  page(o) { const b = this.book && this.book.no === o.no ? this.book : this.book = { no: o.no, l: [] }, [i, n, t] = o.z; b.l[i] = String(t); b.n = n; this.readOut(); },
  readOut() { const b = this.book; if (!b || !NET.on || Math.floor(b.no) !== this.no || b.no <= NET.no) return; for (let i = 0; i < b.n; i++) if (b.l[i] === undefined) return; this.book = null; let q; try { q = JSON.parse(b.l.join('')); } catch (e) { return; } this.lost = false; NET.resume(q.z, q.seed >>> 0, b.no); NET.flush(true); this.send(); },
  // it did not work out
  trouble(w) {
    const old = this.st; this.L = null; if (old === 'play') { this.box(`${this.who()}的連線斷了，接不回來。`); return; } if (old === 'after') { this.him = null; this.result(); return; }
    this.door(...({ nobody: ['sad', `找不到 ${this.code} 號戰帖。是不是看錯了，還是對方關掉了？`], full: ['sad', '他已經在跟別人打了，晚一步！'], offline: ['what', '天上收不到訊號！檢查一下網路，再試一次。'], blocked: ['what', '兩支手機接不起來。兩邊連同一個 Wi-Fi 再試試看。'], noroom: ['sad', '這裡連不上線。兩個人都要登入，也都要打得開這個遊戲；不然就用網頁版打。'], old: ['sad', '這個瀏覽器太舊了，沒辦法跟別人連線。'], taken: ['what', '號碼一直撞號，再按一次看看。'] }[w] || ['what', '出了一點狀況，再試一次。']));
  },
  // ---------- both in the same room ----------
  state() { const t = this.mine(); return { r: this.host ? 'h' : 'g', b: BUILD, id: this.id, to: this.host && this.him ? this.him.id : null, n: this.name, ok: this.ok, t, ln: this.st === 'play' ? null : LINEUPS.get(t), cl: PROG.clash ? 1 : 0, set: this.set, go: this.go, q: this.q, s: this.said, no: this.no }; },
  send() { this.sent = performance.now(); if (this.L) this.L.send('l', JSON.parse(JSON.stringify(this.state()))); }, tell() { if (this.L) this.send(); },
  got(o) {
    const new1 = !this.him || this.him.id !== o.id; if (this.host ? o.r !== 'g' : o.r !== 'h') return; this.seenAt = performance.now(); if (o.q) { this.byeBye(); return; }
    const h = this.him = { id: String(o.id).slice(0, 20), n: this.clean(o.n) || '無名氏', ok: String(o.ok || ''), t: o.t === 'W' ? 'W' : 'E', ln: o.ln, cl: !!o.cl, b: String(o.b || ''), no: +o.no || 0 }; if (new1) this.his = o.s && +o.s[0] || 0;
    if (this.st === 'play' && NET.on && h.no < this.no && SIM.step > 5) { NET.sick = NET.src = true; if (new1 || !this.back1) { this.back1 = 1; UI.toast(`${h.n}回來了！`); } } // he has lost his game; we still have it
    if (this.no === 0 && h.no > 0 && o.go && +o.go.no === h.no && ['open', 'call', 'room'].includes(this.st)) { if (o.set && this.host) this.set = o.set; this.play(o.go); return; } // the other way round
    if (!this.host && o.set) { const s = o.set, was = this.set ? this.set.v : -1; this.set = { v: +s.v || 0, team: s.team === 'W' ? 'W' : 'E', park: PARKS[s.park] || s.park === 'any' ? s.park : 'union', inn: [1, 3, 9].includes(s.inn) ? s.inn : 3, first: s.first ? 1 : 0 }; if (was >= 0 && was !== this.set.v && this.st === 'room' && this.ok) { this.ok = ''; this.say('what', `${h.n}改了條件，看一下再答應。`); } }
    if (this.st === 'open' || this.st === 'call') { this.st = 'room'; this.view(); this.send(); SFX.punch(); this.fly(true); if (h.b !== BUILD) this.say('what', (parseInt(h.b, 36) || 0) > (parseInt(BUILD, 36) || 0) ? '你的遊戲版本比較舊，重新整理頁面再來。' : `${h.n}的遊戲版本比較舊，叫他重新整理頁面。`); else this.say('win', this.host ? `送到了！${h.n}說：放馬過來！` : `就是這裡！${h.n}等你很久了。`); }
    else if (new1 && this.st === 'room') this.send(); if (o.s && +o.s[0] > this.his) { this.his = +o.s[0]; this.heardShout(+o.s[1]); }
    if (!this.host && o.go && +o.go.no > this.no && (this.st === 'room' || this.st === 'after')) { this.play(o.go); return; } this.view(); this.start();
  },
  left() { const n = this.who(); this.him = null; this.ok = ''; if (this.host) { this.st = 'open'; this.view(); this.say('sad', `${n}飛走了……號碼還可以用，叫他再來。`); } else { this.leave(); this.door('sad', `${n}把戰帖收回去了。`); } },
  byeBye() { if (this.st === 'room') this.left(); else if (this.st === 'play') { if (!NET.on) return; const L = this.L; this.L = null; if (L) L.close(); this.box(`${this.who()}離開了比賽。`); } else if (this.st === 'after') { this.him = null; const L = this.L; this.L = null; if (L) L.close(); this.result(); } },
  bye() { const L = this.L; this.L = null; if (!L) return; this.q = 1; const s = JSON.parse(JSON.stringify(this.state())); L.send('l', s); setTimeout(() => L.send('l', s), 90); setTimeout(() => { L.send('l', s); L.close(); }, 200); }, // said three times: a word can get lost
  leave() { this.book = null; this.bye(); this.him = null; this.st = 'off'; this.ok = ''; this.go = null; clearTimeout(this.idle); $('#netBox').hidden = true; $('#netHost').disabled = false; UI.form = 'scrSetup'; if (NET.on) NET.end(); this.awake(false); this.seat(); },
  change(o) { this.set = Object.assign({}, this.set, o, { v: this.set.v + 1 }); this.ok = ''; if (this.him && this.him.ok) this.him.ok = ''; this.view(); this.send(); },
  nope() { SFX.buzz ? SFX.buzz() : SFX.click(); this.say('what', `條件是${this.who()}開的，你只能答應，或去找他理論。`); },
  ready() { if (!this.him) { this.say('wait', '人都還沒來，你要跟誰打？'); return; } if (this.him.b !== BUILD) { this.say('what', '兩邊的版本不一樣，都重新整理頁面再來。'); return; } SFX.taiko ? SFX.taiko() : SFX.click(); this.ok = this.ok === this.key() ? '' : this.key(); this.view(); if (this.st === 'room' && this.ok) this.say('hi', this.him.ok === this.key() ? '開打！' : `好，就等${this.who()}點頭。`); this.send(); this.start(); },
  // both have nodded: the one who wrote the letter throws the dice for both
  start() {
    if (!this.host || !this.him || this.st !== 'room' && this.st !== 'after' || !this.ok || this.ok !== this.key() || this.him.ok !== this.ok || this.him.b !== BUILD) return; const s = this.set, t = s.team, line = (id, l) => LINEUPS.ok(id, l) ? l : LINEUPS.base(id); let park = s.park; if (park === 'any') { const l = TOUR.list.filter(q => q !== PARK.id); park = l[Math.floor(Math.random() * l.length)]; }
    this.go = { no: this.no + 1, seed: Math.floor(Math.random() * 4294967296), park, inn: s.inn, first: s.first, team: t, lines: { [t]: line(t, LINEUPS.get(t)), [OTHER(t)]: line(OTHER(t), this.him.ln) }, plain: !PROG.clash || !this.him.cl }; this.send(); this.play(this.go);
  },
  play(go) {
    const inn = [1, 3, 9].includes(go.inn) ? go.inn : 3, t = go.team === 'W' ? 'W' : 'E', hs = go.first ? 0 : 1, side = this.host ? hs : 1 - hs, teams = hs ? [OTHER(t), t] : [t, OTHER(t)], lines = {}; for (const id of ['E', 'W']) lines[id] = go.lines && LINEUPS.ok(id, go.lines[id]) ? go.lines[id] : LINEUPS.base(id);
    this.no = +go.no; this.go = go; this.st = 'play'; this.ok = ''; this.back1 = 0; if (this.host) this.set = Object.assign({}, this.set, { first: this.set.first ? 0 : 1, v: this.set.v + 1 }); /* next time the other one bats first */ this.boxed = 0; this.awake(true); this.seat(); $('#netBox').hidden = true;
    TOUR.go(() => { if (this.st !== 'play') return; NET.start({ no: this.no, seed: go.seed >>> 0, side, teams, innings: inn, lines, plain: !!go.plain, link: { send: p => { if (this.L) this.L.send('m', Object.assign(p, { no: NET.no })); } } }); this.readOut(); UI.say(`今天的對手是${this.who()}。你們兩個，誰輸誰請客！`, 1); }, PARKS[go.park] ? go.park : 'union');
  },
  // ---------- during the game ----------
  shout(i) { const t = performance.now(); if (t - (this.lastSay || -9e9) < 2200) return; this.lastSay = t; this.said = [this.said[0] + 1, i]; this.send(); this.bubble(true, TAUNT[i]); },
  heardShout(i) { if (TAUNT[i]) { this.bubble(false, TAUNT[i]); SFX.pop(); } },
  bubble(own, t) { // whoever is standing out there for him says it
    if (!G || !t) return; if (G.over || G.scene && !CLASH.c || G.cut) { UI.toast(`${own ? '你' : this.who()}：${t}`); return; } COS(() => { if (CLASH.c) { CLASH.shout(own ? CLASH.c.me : CLASH.c.op, t); return; } const side = own ? G.user : 1 - G.user, p = side === G.half ? G.batter : G.fld.pos.P; if (p && !p.ko && p.sprite.visible) SHOW.say(p, t, 2); else UI.toast(`${own ? '你' : this.who()}：${t}`); });
  },
  // every frame: what is the other one up to?
  frame(dt) {
    const now = performance.now(); if (this.st === 'room' && !this.host && this.gone && now - this.gone > 25000) { this.gone = 0; this.left(); return; } if (now - (this.sat || 0) > 3000) { this.sat = now; this.seat(); } if (this.L && now - this.sent > (this.st === 'play' && NET.on ? 2500 : 700)) this.send(); const e = $('#netTop'); if (!NET.on || !G) { if (!e.hidden) e.hidden = true; if (this.st === 'play' && !NET.on && G) $('#btnSay').hidden = true; return; }
    { const c = !['pre', 'batterUp', 'halfStart', 'result'].includes(G.phase) || !!G.cut || !!G.scene || !$('#scrBoard').hidden, b = $('#btnSay'); if (b.hidden !== c) { b.hidden = c; if (c) $('#sayBox').hidden = true; } } // not while the ball is about: that corner belongs to the map of the field
    if (G.phase !== 'pre' && G.phase !== 'batterUp') { if (BOARD.mode === 'game' && !$('#scrBoard').hidden) { BOARD.close(); UI.toast('時間到，比賽先繼續！'); } if (G.padOpen) UI.closePad(); } // he could not wait any longer
    const o = NET.other(), n = this.who(), quiet = now - NET.heard; let t = ''; if (NET.stall > 0.9) t = quiet > 4000 ? `${n}的訊號不見了……` : `等${n}……`; else if (G.phase === 'pre' && G.waits(o)) t = `${n}${G.waitK[o] === 'board' ? '在看戰術板' : '在畫符'}……`; else if (G.phase === 'pre' && G.clock > 11 && !G.waits(NET.side)) { const s = Math.max(0, Math.ceil(PITCH_CLOCK - G.clock)); t = G.half === NET.side ? `${n}還在想……${s}` : `快投！剩 ${s} 秒`; } else if (G.skipK && (G.cut === G.skipK || G.scene === G.skipK)) t = G.skips[NET.side] ? `等${n}跳過……` : `${n}想跳過，點一下`;
    if (t !== this.top) { this.top = t; e.textContent = t; e.hidden = !t; } if (e.hidden !== !t) e.hidden = !t;
    if (NET.stall > 5 && now - (this.redial || 0) > 7000 && quiet > 5000) { this.redial = now; if (this.L) this.L.again(); } if (NET.stall > 11 && !this.boxed) this.box(`等了好久，${n}還是沒有回應。`, true); else if (this.boxed === 2 && NET.stall < 0.5) { this.boxed = 0; $('#netBox').hidden = true; }
  },
  // the other one is not there any more. soft: he may still come back
  box(t, soft) { this.boxed = soft ? 2 : 1; const e = $('#netBox'); e.querySelector('img').src = this.face('sad'); e.querySelector('p').textContent = t; const [a, b] = e.querySelectorAll('button'); a.onclick = () => { SFX.click(); e.hidden = true; this.takeOver(); }; b.onclick = () => { SFX.click(); e.hidden = true; MAIN.toTitle(); }; e.hidden = false; },
  takeOver() { NET.takeover(); this.bye(); this.him = null; this.st = 'off'; this.seat(); UI.form = 'scrSetup'; $('#btnSay').hidden = $('#sayBox').hidden = $('#netTop').hidden = true; UI.toast('電腦接手，繼續打！'); },
  // ---------- afterwards ----------
  over() { this.st = 'after'; this.ok = ''; this.seat(); $('#btnSay').hidden = $('#sayBox').hidden = true; $('#netTop').hidden = true; },
  result() { // the paper is out: once more?
    const b = $('#btnAgain'), on = this.st === 'after', gone = on && !this.him, me = on && !gone && this.ok === this.key(), he = on && !gone && this.him.ok === this.key(), s = gone ? '他回家了' : me ? '等他點頭' : he ? '再來！' : '再打一場', w = $('.nwNet'), n = this.who(); w.hidden = !on; w.textContent = gone ? '對方已經離開了。' : me ? `等${n}答應……` : he ? `${n}說：「再來一場！」` : `跟${n}再打一場？下一場攻守互換。`; b.disabled = gone; b.classList.toggle('wait', me); b.classList.toggle('call', he && !me); const q = b.querySelector('.pt') || b; if (q.dataset.t !== undefined) q.dataset.t = s; q.textContent = s;
  },
  // a waiting phone must not go to sleep
  async awake(on) { try { if (on && !this.wl && navigator.wakeLock) { this.wl = await navigator.wakeLock.request('screen'); this.wl.addEventListener('release', () => { this.wl = null; }); } else if (!on && this.wl) { this.wl.release(); this.wl = null; } } catch (e) { this.wl = null; } },
  link() { return LINK.kind() === 'peer' && /^https?:/.test(location.protocol) ? location.origin + location.pathname + '?room=' + this.code : ''; },
  async share() {
    SFX.click(); const u = this.link(), t = `【戰帖】${this.name}要跟你打《英雄棒球大戰》！戰帖號碼 ${this.code}` + (u ? `，點這裡直接上場：` : `，打開遊戲按「線上對戰」輸入號碼。`);
    if (navigator.share && u) try { await navigator.share({ title: '英雄棒球大戰', text: t, url: u }); this.say('hi', '傳出去了，等他接招！'); return; } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t + u); this.say('hi', '幫你複製好了，貼給朋友就行。'); } catch (e) { this.say('wait', `直接跟他說號碼：${[...this.code].join(' ')}`); }
  },
  // ---------- the screen ----------
  view() {
    if (this.st === 'after') { this.result(); return; } if (this.st !== 'open' && this.st !== 'room') return; $('.ntDoor').hidden = true; $('.ntRoom').hidden = false; const s = this.set, me = this.mine(), H = this.him, set = $('#scrNet'), first = this.host ? s && s.first : s && !s.first; if (!s) return; if (set.hidden && $('#scrPark').hidden && $('#scrBoard').hidden) UI.show('scrNet');
    const fill = (q, t, n, ok) => { const e = $('.ntP.' + q); e.classList.toggle('e', t === 'E'); e.classList.toggle('w', t === 'W'); e.querySelector('img').src = UI.face(HERO[t === 'E' ? 'wukong' : 'zeus'], ok ? 'win' : 'proud'); e.querySelector('b').textContent = n; e.querySelector('small').textContent = TEAMN[t]; e.querySelector('.ntOk').hidden = !ok; };
    fill('me', me, this.name, this.ok && this.ok === this.key()); $('.ntWait').hidden = !!H; $('.ntVs').classList.toggle('alone', !H); $('.ntP.he').classList.toggle('none', !H); fill('he', OTHER(me), H ? H.n : '', H && H.ok === this.key()); document.querySelectorAll('#netNo i').forEach((e, i) => { e.textContent = this.code[i] || ''; });
    const pick = (k, v) => document.querySelectorAll(`#scrNet .seg[data-set="${k}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === String(v))); pick('team', me); pick('inn', s.inn); pick('first', first ? 1 : 0); $('#scrNet').classList.toggle('guest', !this.host); const any = s.park === 'any', d = PARKS[s.park]; $('#netPark').innerHTML = `<span class="pkPic"${any ? '' : ` style="background-image:url(${PARKPIC[s.park]})"`}>${any ? '？' : ''}</span><span class="pkN">${any ? '閉著眼睛選' : d.short}<small>${any ? '飛到哪算哪' : d.tag}</small></span>${this.host ? '<span class="pkGo">換一座</span>' : ''}`;
    const go = $('#netGo .pt'), t = !H ? '等人' : this.ok ? '等他' : '來打！'; go.dataset.t = t; go.textContent = t; $('#netGo').classList.toggle('off', !H || !!this.ok);
  },
};
