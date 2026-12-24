// ===== records.js : the box score of a game, and what every god of yours has done so far (kept on this device) =====
const REC = {
  d: null,
  load() {
    if (!this.d) { try { this.d = JSON.parse(localStorage.getItem('hb_rec')); } catch (e) { } if (!this.d || typeof this.d !== 'object' || !this.d.p) this.d = { w: 0, l: 0, t: 0, run: 0, p: {} }; }
    return this.d;
  },
  save() { try { localStorage.setItem('hb_rec', JSON.stringify(this.d)); } catch (e) { } },
  played: (T, p) => T.order.includes(p) || T.pitcher === p || p.gone || p.inGame || p.subbed,
  // after the last out, your own team only
  add(G) {
    if (G.autoAll || G.user < 0 || G.recorded) return; G.recorded = true; const d = this.load(), T = G.teams[G.user], won = G.winner === G.user;
    if (G.winner < 0) { d.t++; d.run = 0; } else if (won) { d.w++; d.run = d.run > 0 ? d.run + 1 : 1; } else { d.l++; d.run = d.run < 0 ? d.run - 1 : -1; }
    if (G.net) { const n = d.n || (d.n = [0, 0, 0]); n[G.winner < 0 ? 2 : won ? 0 : 1]++; } // against somebody with a phone of his own
    const pk = d.pk || (d.pk = {}), q = pk[PARK.id] || (pk[PARK.id] = [0, 0]); if (won) q[0]++; else if (G.winner >= 0) q[1]++; // which parks you have won in
    const K = { ab: 'sAB', h: 'sH', d: 's2B', t: 's3B', hr: 'sHR', r: 'sR', bi: 'sRBI', bb: 'sBB', so: 'sSO', sb: 'sSB', ko: 'sKO', o: 'sOuts', pr: 'sPR', ph: 'sPH', pk: 'sK', pb: 'sPBB' };
    for (const id in T.players) { const p = T.players[id]; if (!this.played(T, p)) continue; const q = d.p[id] || (d.p[id] = { g: 0 }); q.g++; for (const k in K) if (p[K[k]]) q[k] = (q[k] || 0) + p[K[k]]; }
    this.save();
  },
  avg: (h, ab) => ab ? (h / ab >= 1 ? '1.000' : (h / ab).toFixed(3).slice(1)) : '.000',
  ip: o => `${Math.floor((o || 0) / 3)}${(o || 0) % 3 ? '.' + o % 3 : ''}`, // 2.1 = two innings and one out
  team() { const d = this.load(); return d.w + d.l + d.t ? `${d.w} 勝 ${d.l} 敗${d.t ? ` ${d.t} 和` : ''}` : ''; },
  net() { const n = this.load().n; return n ? `對真人 ${n[0]} 勝 ${n[1]} 敗${n[2] ? ` ${n[2]} 和` : ''}` : ''; },
  streak() { const r = this.load().run; return r > 1 ? `${r} 連勝中` : r < -1 ? `${-r} 連敗中` : ''; },
  // one line for the back of the card
  career(h) {
    const q = this.load().p[h.id]; if (!q || !q.g) return ''; const L = [`${q.g} 場`];
    if (h.delivery) L.push(`投 ${this.ip(q.o)} 局`, `${q.pk || 0} 三振`, `防禦率 ${q.o ? (27 * (q.pr || 0) / q.o).toFixed(2) : '—'}`);
    if (!h.delivery || q.ab) L.push(`打擊率 ${this.avg(q.h || 0, q.ab || 0)}`, `${q.hr || 0} 轟`, `${q.bi || 0} 打點`); if (q.sb) L.push(`${q.sb} 盜壘`); if (q.ko) L.push(`打趴 ${q.ko} 人`);
    return L.join('・');
  },
  box(G) {
    const n = (p, k) => p[k] || 0, td = l => l.map(v => `<td${v ? '' : ' class="z"'}>${v}</td>`).join('');
    return G.teams.map(T => {
      const out = Object.values(T.players).filter(p => this.played(T, p)), bat = [...T.order, ...out.filter(p => !T.order.includes(p) && (n(p, 'sAB') || n(p, 'sBB') || n(p, 'sHBP') || n(p, 'sR')))].filter((p, i, l) => p && l.indexOf(p) === i), pit = out.filter(p => p.pitches || n(p, 'sOuts'));
      return `<table style="--tc:${T.meta.color}"><tr><th>${T.meta.name}</th><th>打數</th><th>安打</th><th>轟</th><th>打點</th><th>得分</th><th>保送</th><th>三振</th><th>盜</th></tr>${bat.map(p => `<tr><th>${p.hero.name}${p.ko ? '<s>醫</s>' : ''}</th>${td([n(p, 'sAB'), n(p, 'sH'), n(p, 'sHR'), n(p, 'sRBI'), n(p, 'sR'), n(p, 'sBB') + n(p, 'sHBP'), n(p, 'sSO'), n(p, 'sSB')])}</tr>`).join('')}</table>
        <table style="--tc:${T.meta.color}"><tr><th>投手</th><th>局數</th><th>用球</th><th>安打</th><th>失分</th><th>保送</th><th>三振</th></tr>${pit.map(p => `<tr><th>${p.hero.name}</th>${td([this.ip(n(p, 'sOuts')), p.pitches || 0, n(p, 'sPH'), n(p, 'sPR'), n(p, 'sPBB'), n(p, 'sK')])}</tr>`).join('')}</table>`;
    }).join('');
  },
};
