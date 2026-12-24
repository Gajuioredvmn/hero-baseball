// the line between the two pages made slow, uneven, leaky, or cut altogether
window.NSIM = Object.assign({ lag: 60, jit: 20, loss: 0.02, cut: false, sent: 0, bytes: 0, max: 0 }, window.NSIM || {});
{ const K = __hb.LINK, o0 = K.open; K.open = function (...a) { const L = o0.apply(this, a), s0 = L.send, S = window.NSIM; L.send = (k, o) => { const s = JSON.stringify(o); S.sent++; S.bytes += s.length; S.max = Math.max(S.max, s.length); if (S.cut || Math.random() < S.loss) return; const c = JSON.parse(s), d = S.lag + (Math.random() + Math.random() - 1) * S.jit; if (d <= 0) s0(k, c); else setTimeout(() => { if (!S.cut) s0(k, c); }, d); }; return L; }; }
0;
