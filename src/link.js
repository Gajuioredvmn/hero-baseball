// ===== link.js : the road between two phones, found by a four-digit number. Inside Claude: the page's own room. On a site of its own: straight from phone to phone (PeerJS, MIT licence, beside the page) =====
// h: { ready() the number is ours, up() somebody is there, data(kind, what), down() he has gone, busy() his chair is taken, we knock again, fail(why) }
const CHAIR = 6000; // so long nobody else may sit down where he sat
const LINK = {
  test: null, kind: () => window.claude && typeof window.claude.use === 'function' ? 'room' : 'peer',
  open(code, host, me, h) { return this.test ? this.test(code, host, me, h) : this[this.kind()](code, host, me, h); },
  lib() { // fetched when somebody wants to play, not before
    return this.got || (this.got = new Promise((yes, no) => { if (window.Peer) { yes(window.Peer); return; } const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => window.Peer ? yes(window.Peer) : no(new Error('empty')); s.onerror = () => { this.got = null; s.remove(); no(new Error('no file')); }; document.head.appendChild(s); }));
  },
  peer(code, host, me, h) {
    const ID = 'herobaseball-v2-' + code, L = { dead: false, c: null, who: null, p: null, heard: 0, full: 0 }, q = /[?&]peer=([\w.-]+):(\d+)/.exec(location.search), opt = q ? { host: q[1], port: +q[2], path: '/', secure: false, debug: 0, config: { iceServers: [] } } : { debug: 0 }; let was = false, tm = 0;
    L.send = (k, o) => { const c = L.c; if (c && c.open) try { c.send({ k, o }); } catch (e) { } };
    L.close = () => { L.dead = true; clearInterval(tm); const p = L.p; L.c = null; if (p) globalThis.setTimeout(() => p.destroy(), 250); }; // the last word still has to get out
    const fail = why => { if (!L.dead) { L.close(); h.fail(why); } };
    const take = c => {
      const who = c.metadata && c.metadata.who; c.on('open', () => { if (L.dead) return; if (host && L.c && L.c !== c && L.c.open && who !== L.who && performance.now() - L.heard < CHAIR) { c.send({ k: 'full' }); globalThis.setTimeout(() => c.close(), 500); return; } const old = L.c; L.c = c; L.who = who; L.heard = performance.now(); if (old && old !== c) old.close(); was = true; h.up(); });
      c.on('data', d => { if (L.c !== c || !d) return; L.heard = performance.now(); if (d.k !== 'full') { L.full = 0; h.data(d.k, d.o); return; } if (++L.full > 4) { fail('full'); return; } L.c = null; c.close(); h.busy(); globalThis.setTimeout(() => { if (!L.dead && !L.c) L.dial(); }, 2000); /* it may be our own old page that still sits there */ }); const gone = () => { if (L.c === c) { L.c = null; if (!L.dead) h.down(); } }; c.on('close', gone); c.on('error', gone); return c;
    };
    this.lib().then(Peer => {
      if (L.dead) return; const p = L.p = host ? new Peer(ID, opt) : new Peer(opt), dial = L.dial = () => { L.at = performance.now(); if (!p.destroyed && !p.disconnected) L.try = take(p.connect(ID, { reliable: false, serialization: 'json', metadata: { who: me } })); };
      p.on('open', () => { if (host) h.ready(); else if (!was) dial(); }); if (host) p.on('connection', take); p.on('disconnected', () => { if (!L.dead && !p.destroyed) globalThis.setTimeout(() => { if (!L.dead && p.disconnected && !p.destroyed) p.reconnect(); }, 900); });
      p.on('error', e => { const t = e && e.type; if (t === 'unavailable-id') { if (!was) fail('taken'); } else if (t === 'peer-unavailable') { if (!was) fail('nobody'); else L.at = 0; /* he is not back yet: try again soon */ } else if (t === 'browser-incompatible') fail('old'); else if (!was && ['network', 'server-error', 'socket-error', 'socket-closed', 'ssl-unavailable'].includes(t) && !p.open) fail('offline'); });
      let n = 0; tm = setInterval(() => { if (L.dead) return; n++; if (p.disconnected && !p.destroyed && p.id) p.reconnect(); /* the phone was asleep: be reachable again */ if (!was && !host && n === 9) fail('blocked'); if (was && !host && !L.c && performance.now() - (L.at || 0) > 3500) dial(); }, 2000); // lost on the way: keep calling
    }, () => fail('offline'));
    L.again = () => { if (!host && L.p && !L.dead) { const c = L.c; L.c = null; if (c) c.close(); h.down(); } }; // the line looks open but nothing comes through
    return L;
  },
  room(code, host, me, h) {
    const L = { dead: false, r: null, him: null, who: null, gone: 0 }, W = globalThis.setTimeout; let seen = {}, was = false, look = 0; L.send = (k, o) => { if (L.r) L.r.presence({ [k]: o }).catch(() => { }); }; L.again = () => { };
    L.close = () => { const r = L.r; L.dead = true; clearInterval(look); if (r) W(() => { r.leave().catch(() => { }); }, 350); }; const fail = why => { if (!L.dead) { L.close(); h.fail(why); } };
    (async () => {
      const R0 = await Promise.race([window.claude.use('room'), new Promise(r => W(() => r(null), 12000))]); if (L.dead) return; if (!R0) return fail('noroom'); let r; try { r = await R0.join('hb-' + code); } catch (e) { return fail(e && e.code === 'not_permitted' ? 'noroom' : 'offline'); } if (L.dead) { r.leave().catch(() => { }); return; } L.r = r; const t0 = performance.now(); if (host) W(() => { if (!L.dead) h.ready(); }, 1500);
      const scan = () => { // everybody's latest word; the other player is the one with the other half of the letter
        if (L.dead) return; const l = r.peers().filter(p => !p.sameTab && p.kind !== 'agent' && p.presence && p.presence.l && typeof p.presence.l === 'object'), twin = host && l.find(p => p.presence.l.r === 'h' && !was); if (twin && performance.now() - t0 < 2500) return fail('taken');
        if (host && !L.him && L.who && performance.now() - L.gone > CHAIR) L.who = null; const p = l.find(x => x.peer === L.him) || l.find(x => x.presence.l.r === (host ? 'g' : 'h') && (!L.who || x.presence.l.id === L.who)); if (!p) { if (L.him) { L.him = null; L.gone = performance.now(); h.down(); } return; }
        if (L.him !== p.peer) { if (!host && p.presence.l.to && p.presence.l.to !== me) { if (performance.now() - t0 > 12000) fail('full'); else if (!L.full++) h.busy(); return; } L.him = p.peer; L.who = p.presence.l.id; seen = {}; was = true; h.up(); } for (const k of ['l', 'm']) { const v = p.presence[k]; if (v && v !== seen[k]) { seen[k] = v; h.data(k, v); } }
      };
      L.full = 0; r.onPeers(scan, e => { if (!L.dead) { if (was) h.down(); fail('offline'); } }); look = setInterval(() => { scan(); if (!host && !was && performance.now() - t0 > (L.full ? 14000 : 9000)) fail(L.full ? 'full' : 'nobody'); }, 1000);
    })().catch(() => fail('offline'));
    return L;
  },
};
