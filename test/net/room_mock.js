// what the page would find inside Claude: the room, as its documentation describes it
(() => {
  const peer = Math.random().toString(36).slice(2, 12), tab = { peer, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false }; let cnt = window.RSTAT = { sent: 0, max: 0, bad: 0 };
  const make = name => {
    const ws = new WebSocket('ws://127.0.0.1:' + window.RPORT + '/' + name); let mine = {}, dirty = false, L = [], O = new Map(), snap = Object.freeze([]), was = new Map(), left = false;
    const list = () => Object.freeze([Object.freeze({ ...tab, presence: Object.freeze({ ...mine }), updatedAt: Date.now() }), ...O.values()]);
    const tell = ch => { snap = list(); requestAnimationFrame(() => { for (const f of L) f({ peers: snap, joined: [], left: [], updated: [], ...ch }); }); };
    const flush = () => { if (dirty && ws.readyState === 1 && !left) { dirty = false; const s = JSON.stringify({ peer, p: mine }); cnt.sent++; ws.send(s); } }; const t1 = setInterval(flush, 33), t2 = setInterval(() => { dirty = true; }, 2000);
    ws.onmessage = e => { const d = JSON.parse(e.data); if (d.gone) { if (O.delete(d.gone)) tell({}); return; } const n = !O.has(d.peer), old = O.get(d.peer); const pr = {}; for (const k in d.p) pr[k] = old && JSON.stringify(old.presence[k]) === JSON.stringify(d.p[k]) ? old.presence[k] : d.p[k]; O.set(d.peer, Object.freeze({ peer: d.peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(pr), updatedAt: Date.now() })); if (n) dirty = true; tell({}); };
    const R = { name, emit: async () => { throw { code: 'not_permitted' }; }, on: () => () => { }, peers: () => snap, connected: () => ws.readyState === 1, onConnection: f => { f(true); return () => { }; }, presence: async patch => { const m = { ...mine, ...patch }; for (const k in m) if (m[k] === null) delete m[k]; const n = new TextEncoder().encode(JSON.stringify(m)).length; cnt.max = Math.max(cnt.max, n); if (n > 4096) { cnt.bad++; throw { code: 'invalid_argument', message: 'too long' }; } mine = JSON.parse(JSON.stringify(m)); dirty = true; snap = list(); }, onPeers: f => { L.push(f); setTimeout(() => f({ peers: snap = list(), joined: snap, left: [], updated: [] }), 0); return () => { L = L.filter(q => q !== f); }; }, leave: async () => { left = true; clearInterval(t1); clearInterval(t2); ws.close(); } };
    return new Promise(yes => { ws.onopen = () => setTimeout(() => yes(R), 120); });
  };
  window.claude = Object.freeze({ use: async n => { await new Promise(r => setTimeout(r, 200)); return n === 'room' && !window.NOROOM ? Object.freeze({ join: make }) : null; } });
})();
