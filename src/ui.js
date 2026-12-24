// ===== ui.js : DOM overlay, menus, HUD =====
const $ = s => document.querySelector(s);
// a comic burst: n spikes, inner radius r, drawn behind whatever it sits in
function burstSvg(n, r, fill, fill2, seed = 7) {
  let q = seed; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647, pts = (k, m) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = (i + (rn() - 0.5) * 0.5) / (n * 2) * TAU, d = (i % 2 ? r * (0.94 + rn() * 0.1) : 0.9 + rn() * 0.1) * k; o.push((100 + Math.cos(a) * 100 * d).toFixed(1) + ' ' + (50 + Math.sin(a) * 50 * d * m).toFixed(1)); } return o.join(' '); };
  const o = pts(1, 1); q = seed + 5; return `<svg class="burst" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${o}" fill="${fill}" stroke="#1d1020" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${fill2 ? `<polygon points="${pts(0.8, 0.94)}" fill="${fill2}"/>` : ''}</svg>`;
}
const PT = (t, cls = '') => `<b class="pt ${cls}" data-t="${t}">${t}</b>`;
const COVERS = { // [headline, what the star says]
  wukong: ['全壘打砸中摩天輪', '俺老孫\n只用了一成力！'], nezha: ['哪吒六隻手怎麼分', '六隻手也\n只准拿一根！'], bajie: ['豬八戒減肥成功', '騙你的\n我在縮小腹'], wujing: ['大家好像忘了他', '……\n我今天也有上場'],
  houyi: ['太陽怎麼只剩一顆', '射歪了\n也算好球吧？'], fujin: ['風袋破洞全場吹飛', '誰把風袋\n拿去裝便當？'], kintaro: ['他家的熊報名選秀', '熊說牠\n守得比我好'], susanoo: ['一刀兩球誰來賠', '球切成兩半\n算幾分？'],
  tengu: ['天狗的鼻子打到球', '碰到鼻子\n算觸身球吧！'], kitsune: ['投手又對她臉紅了', '球自己\n飛過來的呀'], issun: ['身高終於破十公分', '往下看！\n我在這裡！'], urashima: ['浦島釣到一壘手', '盒子不能開！\n不能開！'],
  zeus: ['宙斯的鬍子保養術', '停電真的\n不是我害的'], loki: ['五顆球哪顆是真的', '真的那顆\n在我口袋'], hades: ['冥界隊正在缺球員', '要來我家打球嗎\n很涼喔'], heracles: ['頭上獅子可以洗嗎', '第十三件苦差事\n洗球衣'],
  hermes: ['二壘壘包被偷走了', '只是順手\n全部順手'], athena: ['她的暗號比考試難', '照我的戰術\n已經贏了'], achilles: ['護踝大特價到今天', '打哪都行\n別打腳踝！'], odin: ['烏鴉偷看暗號被抓', '我只用\n一隻眼看球'],
  apollo: ['太陽太大請戴墨鏡', '我不是耀眼\n是真的在發光'], medusa: ['主審看傻變成石頭', '看球就好\n別看我'], thor: ['鎚子過不了安檢', '球太小\n鎚子太大'], chronos: ['這一局打了三百年', '等我一下\n一百年就好'],
};
const BLURBS = ['湖中女神拒絕退還銀球', '巨大鴿子宣布參選主審', '投手的媽媽要求加薪', '天氣預報：下午有魚', '豬八戒把板凳坐垮了', '一寸法師掉進手套找不到', '沙悟淨：大家好像忘了我', '別冊附錄 紙雷神之鎚', '本期隨書贈送 香蕉皮一片', '野狗第九度叼走比賽用球', '牛群又衝進球場', '地鼠偷走二壘壘包', '主審又被球打到頭', '讀者投票 最想被誰的球砸到', '外野手跟全壘打一起失蹤', '全壘打牆頂請勿逗留', '特別企劃 24 位神明的午餐'];
const UI = {
  opts: { team: 'E', innings: 3, diff: 'normal', first: 1 },
  portraits: {}, hintT: 0, strokeCtx: null, baseBtns: [], mode: null,
  init() {
    // menus
    $('#btnPlay').onclick = () => { SFX.init(); SFX.click(); this.show('scrSetup'); this.fillTeamFaces(); };
    $('#btnRoster').onclick = () => { SFX.init(); SFX.click(); this.show('scrRoster'); this.renderRoster(this.rosTeam || 'E'); };
    $('#btnHow').onclick = () => { SFX.init(); SFX.click(); this.show('scrHow'); this.howFrom = 'scrTitle'; $('#btnGift2').hidden = false; };
    $('#btnGift').onclick = $('#btnGift2').onclick = () => { SFX.init(); SFX.click(); CLASH.dojo.go(); };
    $('#setupBack').onclick = () => this.show('scrTitle');
    $('#rosterBack').onclick = () => this.show('scrTitle');
    $('#howBack').onclick = () => this.show(this.howFrom || 'scrTitle');
    document.querySelectorAll('[data-burst]').forEach((b, i) => { const [n, r, a, c] = b.dataset.burst.split(','); b.insertAdjacentHTML('afterbegin', burstSvg(+n, +r, a, c, 11 + i * 7)); });
    document.querySelectorAll('.seg button').forEach((b, i) => b.insertAdjacentHTML('beforeend', `<svg class="ring" viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${['M58 4C22 1 3 12 5 27c2 17 36 21 58 18 24-3 35-14 31-26C90 7 64 1 40 6', 'M40 5C14 8 1 20 6 32c6 13 40 15 60 11 22-4 33-16 27-26C86 5 58 2 30 9'][i % 2]}"/></svg>`));
    document.querySelectorAll('.teamcard').forEach(b => b.onclick = () => { SFX.click(); SFX.punch && SFX.punch(); this.opts.team = b.dataset.team; document.querySelectorAll('.teamcard').forEach(x => x.classList.toggle('on', x === b)); });
    document.querySelector('.teamcard.e').classList.add('on');
    document.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.onclick = () => { SFX.click(); seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const k = seg.dataset.opt; this.opts[k] = k === 'diff' ? b.dataset.v : +b.dataset.v; }));
    document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { SFX.click(); this.renderRoster(b.dataset.t); });
    $('#cdClose').onclick = () => this.closeCard(); $('#cardView').onclick = e => { if (e.target === e.currentTarget) this.closeCard(); };
    $('#cdPrev').onclick = () => this.stepCard(-1); $('#cdNext').onclick = () => this.stepCard(1); $('#cdSong').onclick = () => this.cardSong(); $('.cdArt').onclick = () => { if (this.card) { SFX.init(); this.cardAct(this.card.i + 1); } };
    $('#btnStart').onclick = () => { SFX.init(); SFX.click(); TOUR.go(() => MAIN.startGame(this.opts)); }; TOUR.init(); ROOM.init();
    $('#pauseBtn').onclick = () => { SFX.click(); MAIN.pause(true); };
    $('#btnResume').onclick = () => { SFX.click(); MAIN.pause(false); };
    $('#btnQuality').onclick = () => { R.quality = R.quality === 'high' ? 'low' : 'high'; $('#btnQuality').textContent = '畫質：' + (R.quality === 'high' ? '高' : '低'); MAIN.resize(); try { localStorage.setItem('hb_q', R.quality); } catch (e) { } };
    $('#btnSound').onclick = () => { SFX.setMuted(!SFX.muted); $('#btnSound').textContent = '音效：' + (SFX.muted ? '關' : '開'); };
    $('#btnMusic').onclick = () => { MUSIC.setEnabled(!MUSIC.enabled); $('#btnMusic').textContent = '音樂：' + (MUSIC.enabled ? '開' : '關'); };
    try { if (localStorage.getItem('hb_music') === '0') { MUSIC.enabled = false; $('#btnMusic').textContent = '音樂：關'; } } catch (e) { }
    $('#btnHow2').onclick = () => { this.howFrom = 'scrPause'; this.show('scrHow'); $('#btnGift2').hidden = true; }; // not in the middle of a game
    $('#btnQuit').onclick = () => { MAIN.toTitle(); };
    $('#btnAgain').onclick = () => { if (ROOM.st === 'after') { ROOM.ready(); return; } SFX.click(); TOUR.go(() => MAIN.startGame(this.opts)); };
    $('#btnHome').onclick = () => { MAIN.toTitle(); };
    $('#skillBtn').onclick = () => this.openPad();
    $('#btnBunt').onclick = () => this.toggleBunt(); BOARD.init();
    // a tap picks the pitch; pressing a pitch and dragging up from it picks it and draws the path in one go
    document.querySelectorAll('#pitchMenu button').forEach(b => {
      const pick = () => {
        SFX.click(); this.pitchType = b.dataset.t; this.showPitchMenu(true);
        if (!this.seenDrawHint || this.seenDrawHint < 2) { this.seenDrawHint = (this.seenDrawHint || 0) + 1; this.hint('按住球種往上畫出球路，手指放開處就是進壘點', 2.4); }
      };
      b.onpointerdown = e => { this.pitchType = b.dataset.t; INPUT.onDown(e); pick(); };
      b.onclick = e => { if (e.detail === 0) pick(); }; // from a keyboard
    });
    for (const [ev, f] of [['pointermove', 'onMove'], ['pointerup', 'onUp'], ['pointercancel', 'onUp']]) $('#pitchMenu').addEventListener(ev, e => INPUT[f](e)); // where the pointer cannot be handed over
    $('#padCancel').onclick = () => this.closePad();
    $('#cutSkip').onclick = () => { if (G && G.cut) { SFX.click(); CMD.send('skip', { all: 1 }); } };
    document.querySelectorAll('#mini .mb').forEach(b => b.onclick = () => this.miniTap(+b.dataset.b));
    // stroke canvas
    const sc = $('#stroke'); this.strokeCtx = sc.getContext('2d');
    this.initPad();
    try { const q = localStorage.getItem('hb_q'); if (q) { R.quality = q; $('#btnQuality').textContent = '畫質：' + (q === 'high' ? '高' : '低'); } } catch (e) { }
  },
  form: 'scrSetup', // the sheet you are filling in: against the computer, or for a friend
  show(id, overlay) {
    if (id === 'scrTitle') this.logoIn(); if (id === 'scrPause') this.pauseFace();
    for (const s of document.querySelectorAll('.screen')) { if (s.id === id) s.hidden = false; else if (!overlay || s.id !== 'scrPause') s.hidden = true; }
  },
  hideScreens() { for (const s of document.querySelectorAll('.screen')) s.hidden = true; this.closeCard(); },
  // every visit to the cover is a new issue, and a new one comes out every few seconds
  freshCover(id) {
    const el = k => document.querySelector('.blurb.' + k), c = COVERS[id]; el('v').textContent = c[0] + '！'; el('s').textContent = c[1]; document.querySelector('.cvFoot .q').textContent = REC.team() && Math.random() < 0.4 ? `讀者戰績 ${REC.team()}` : BLURBS[Math.floor(Math.random() * BLURBS.length)];
    const w = $('.blurbs'); w.classList.remove('in'); void w.offsetWidth; w.classList.add('in');
  },
  logoIn() { const l = $('.logo'); l.classList.remove('in'); void l.offsetWidth; l.classList.add('in'); },
  pauseFace() { $('.pzSay span').textContent = NET.on ? '不能停！' : '暫停！'; $('.pzSay small').textContent = NET.on ? `${ROOM.who()}還在場上等你` : '要上廁所的快去！'; $('#btnQuit').textContent = NET.on ? '認輸，回封面' : '不打了，回封面'; const i = $('.pzTop img'); if (!i.src) { const sp = makeHeroSprite(UMP_HERO); sp.look._t = 0.6; sp.yaw = 0; sp.scale = 1; sp.pose = POSE.umpFoul(1); i.src = this.sticker(toonPicture(sp, 150, 150, { yaw: 0.2, tall: 1.75, cy: 0.8 }), 6).toDataURL(); } },

  // ---------- portraits ----------
  portrait(h, ppm = 36, front = true, mood = 'proud') {
    const key = h.id + ppm + front + mood;
    if (this.portraits[key]) return this.portraits[key];
    const sp = makeHeroSprite(h); sp.look._t = 0.6; sp.yaw = 0; sp.scale = 1;
    let pose = h.delivery ? POSE.stand(0) : batStance(h.stance || {}, 0.6);
    if (h.delivery) { pose.glove = h.throws === 'L' ? 'R' : 'L'; pose.hR = [0.12, 0.45, 0.18]; pose.hL = [-0.12, 0.45, 0.18]; }
    else if (h.bats === 'L') pose = mirrorPose(pose);
    sp.pose = pose; sp.face = FACE_D[h.id] ? lookOf(h.id, mood) : null; FACE.left = 2;
    const px = Math.round(ppm * 4.2);
    return (this.portraits[key] = toonPicture(sp, px, px, { yaw: (front ? 0.45 : 1.2) * (h.bats === 'L' && !h.delivery ? -1 : 1), tall: 1.72, cy: 0.79 }).toDataURL());
  },
  // die-cut sticker: crop to what is drawn, white border, thin ink edge
  sticker(cv, bd = 6, size = 0) {
    const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return cv; const sw = x1 - x0 + 2, sh = y1 - y0 + 2, m = Math.max(sw, sh), S = size || m + bd * 3, k = (S - bd * 3) / m, o = mkCanvas(S, S), g = o.getContext('2d'), dx = (S - sw * k) / 2, dy = S - bd * 1.500 - sh * k, put = (t, a, b) => t.drawImage(cv, x0, y0, sw, sh, dx + a, dy + b, sw * k, sh * k);
    const ring = (r, col) => { const c = mkCanvas(S, S), q = c.getContext('2d'); for (let i = 0; i < 20; i++) put(q, Math.cos(i / 20 * TAU) * r, Math.sin(i / 20 * TAU) * r); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, S, S); g.drawImage(c, 0, 0); };
    ring(bd * 1.400, '#1d1020'); ring(bd, '#ffffff'); put(g, 0, 0); return o;
  },
  face(h, mood = 'focus') { // head and shoulders, as a sticker
    const k = 'face' + h.id + mood; if (this.portraits[k]) return this.portraits[k];
    const sp = makeHeroSprite(h); sp.look._t = 0.6; sp.yaw = 0; sp.scale = 1; sp.face = FACE_D[h.id] ? lookOf(h.id, mood) : null; FACE.left = 2; sp.pose = Object.assign(POSE.stand(0), { root: [0, 0.43, 0], hPitch: -0.04 });
    const cv = toonPicture(sp, 150, 150, { yaw: 0.42, tall: 1.900, cy: 0.86 }), c = mkCanvas(cv.width, cv.height), g = c.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.ellipse(c.width / 2, c.height * 0.36, c.width * 0.47, c.height * 0.355, 0, 0, TAU); g.fill(); // cut round the shoulders
    return (this.portraits[k] = this.sticker(c, 7, 168).toDataURL());
  },
  portraitCanvas(h) { // cheering, for the big screen
    const k = 'cv' + h.id; if (this.portraits[k]) return this.portraits[k];
    const sp = makeHeroSprite(h); sp.look._t = 0.6; sp.yaw = 0; sp.scale = 1; sp.pose = POSE.fistPump(0.3); sp.face = FACE_D[h.id] ? lookOf(h.id, 'win') : null; FACE.left = 2; return (this.portraits[k] = toonPicture(sp, 190, 190, { yaw: 0.35, tall: 1.75, cy: 0.8 }));
  },
  fillTeamFaces() {
    const pick = { E: ['susanoo', 'wukong', 'nezha'], W: ['thor', 'zeus', 'athena'] };
    for (const t of ['E', 'W']) {
      const el = document.querySelector(`.teamcard.${t.toLowerCase()} .tc-faces`);
      if (el.childElementCount) continue;
      for (const id of pick[t]) { const img = new Image(); img.src = this.portrait(HERO[id], 56); img.alt = HERO[id].name; el.appendChild(img); }
    }
  },
  symbolSvg(key, col = '#d8241c') {
    const pts = SYMBOLS[key];
    const d = pts.map((p, i) => (i ? 'L' : 'M') + (3 + p[0] * 22).toFixed(1) + ' ' + (3 + p[1] * 22).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  },
  renderRoster(team) {
    this.rosTeam = team; document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === team));
    const list = $('#rosterList'); list.innerHTML = ''; const c = team === 'E' ? ['#ff8a3a', '#e5301f'] : ['#4f9bff', '#1f5be0']; list.style.setProperty('--b1', c[0]); list.style.setProperty('--b2', c[1]);
    for (const h of HEROES.filter(x => x.team === team)) {
      const b = document.createElement('button'); b.className = 'bc'; b.innerHTML = `<span class="bcA"><img alt="" src="${this.portrait(h, 44)}"></span><b class="bcNum">${h.num}</b><span class="bcN">${h.name}</span><span class="bcP">${POS_NAME[h.pos]}・${h.myth}</span>`;
      b.onclick = () => { SFX.click(); this.openCard(h); }; list.appendChild(b);
    }
  },
  // one card, taken out of the binder: the hero on it moves
  openCard(h) {
    const st = h.stats, isP = !!h.delivery, V = $('#cardView'), c = h.team === 'E' ? ['#ff8a3a', '#e5301f'] : ['#4f9bff', '#1f5be0']; V.style.setProperty('--b1', c[0]); V.style.setProperty('--b2', c[1]);
    const bars = isP ? [['球速', (st.velo - 120) / 4], ['控球', st.ctrl], ['變化', st.brk], ['體力', st.sta / 11], ['守備', st.fld]] : [['力量', st.pow], ['巧打', st.con], ['速度', st.spd], ['守備', st.fld], ['肩力', st.arm]];
    $('.cdNum').textContent = h.num; $('.cdPos').textContent = `${POS_NAME[h.pos]}・${isP ? (h.throws === 'L' ? '左投' : '右投') : (h.bats === 'L' ? '左打' : '右打')}`;
    $('.cdBody').innerHTML = `<div class="cdName">${h.name}<small>${h.myth}${STANCE_NAME[h.id] ? '・' + STANCE_NAME[h.id] : ''}</small></div><p class="cdBio">${h.bio}</p>
      <div class="cdStat">${bars.map(([n, v]) => `<div>${n}<i style="--v:${clamp(v, 0.6, 10) * 10}%"></i></div>`).join('')}</div>
      ${REC.career(h) ? `<p class="cdRec"><b>生涯</b>${REC.career(h)}</p>` : ''}
      <div class="cdAb">${this.symbolSvg(h.active.sym)}<div><b><small>${isP ? '魔球' : '必殺'}</small>${h.active.name}</b><p>${h.active.desc}</p></div></div>
      <div class="cdAb pas"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4v20M5 9l18 10M23 9 5 19" stroke="#1f5be0" stroke-width="3" stroke-linecap="round"/></svg><div><b><small>天賦</small>${h.passive.name}</b><p>${h.passive.desc}</p></div></div>
      ${CLASH.habit(h)}`;
    const sp = makeHeroSprite(h); sp.yaw = 0; sp.scale = 1; this.card = { h, sp, t: 0, i: 0, at: 0, acc: 1 }; this.cardAct(0); V.hidden = false; const k = $('.cvCard'); k.scrollTop = 0; k.style.animation = 'none'; void k.offsetWidth; k.style.animation = ''; if (this.song) this.cardSong(true);
  },
  closeCard() { if (!this.card) return; this.card = null; $('#cardView').hidden = true; if (this.song) this.cardSong(true); },
  stepCard(d) { if (!this.card) return; const L = HEROES.filter(x => x.team === this.card.h.team), i = L.indexOf(this.card.h); SFX.click(); this.openCard(L[(i + d + L.length) % L.length]); },
  cardSong(stop) { const b = $('#cdSong'); if (stop || this.song) { this.song = null; b.textContent = '♪ 聽應援曲'; b.classList.remove('red'); MUSIC.play('title'); return; } if (!this.card) return; SFX.init(); this.song = this.card.h.id; b.textContent = '■ 停下來'; b.classList.add('red'); MUSIC.play('c_' + this.song); },
  // the man on the card shows what he can do, one thing after another; a tap goes on to the next
  cardAct(i) {
    const c = this.card, h = c.h, isP = !!h.delivery, V = VOICE[h.id] || { hit: [''], out: [''] }, L = c.L || (c.L = [
      ['站姿', 'focus', 2.0], [isP ? '投球' : '打擊', 'effort', isP ? 1.5 : 1.05], ['慶祝', 'win', 2.6, V.hit[0]], ['跑步', 'run', 1.8], ['小習慣', 'tic', 2.6], ['被打到', 'hurt', 1.8, V.hurt && V.hurt[0]], ['沮喪', 'out', 2.6, V.out[0]]]);
    c.i = i % L.length; c.at = 0; const q = L[c.i]; c.sp.face = lookOf(h.id, q[1]); $('.cdDo').textContent = q[0]; const s = $('.cdSay'); s.textContent = q[3] || ''; s.hidden = !q[3]; if (q[3]) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; } if (c.i === 1) SFX.swing();
  },
  cardFrame(dt) {
    const c = this.card; if (!c) return; c.t += dt; c.at += dt; if (c.at > c.L[c.i][2]) this.cardAct(c.i + 1); c.acc += dt; if (c.acc < 1 / 20) return; c.acc = 0;
    const h = c.h, isP = !!h.delivery, M = MV[h.id], k = c.L[c.i][1], t = c.at; let P, lefty = isP ? h.throws === 'L' : h.bats === 'L', yaw = isP ? 0.35 : 0.5; c.sp.look._t = c.t + 10;
    if (k === 'focus') { if (isP) { P = POSE.stand(c.t); P.glove = 'L'; P.hR = [0.12, 0.46, 0.19]; P.hL = [-0.12, 0.46, 0.19]; } else P = batStance(h.stance || {}, c.t); }
    else if (k === 'effort') P = isP ? pitchDelivery(h.delivery, clamp(t / 1.200, 0, 1)) : h.archer ? bowShoot(clamp(t / 0.8, 0, 1)) : batSwing(h.stance || {}, clamp(t / 0.62, 0, 1), 0.1, 0);
    else { lefty = false; yaw = k === 'run' ? 1.05 : 0.22; P = k === 'win' ? M.win(t) : k === 'run' ? M.run(t * 9.5, t) : k === 'tic' ? M.idle(t) : k === 'out' ? M.sad(t) : POSE.hurt(clamp(t * 3, 0, 1)); }
    if (lefty) P = mirrorPose(P); c.sp.pose = P; FACE.left = 2;
    const im = toonPicture(c.sp, 180, 180, { yaw: yaw * (lefty ? -1 : 1), tall: 1.900, cy: 0.83 }), g = $('.cdArt canvas').getContext('2d'); g.clearRect(0, 0, 360, 360); g.drawImage(im, 0, 0);
  },

  // ---------- HUD ----------
  startHud() {
    $('#hud').hidden = false; $('#btnSay').hidden = !NET.on; $('#sayBox').hidden = $('#netTop').hidden = true;
    this.sayClear(); this.cutEnd(); this.weatherChip(null);
    const [a, h] = G.teams;
    const t0 = document.querySelector('#scorebar .t0 .tn'), t1 = document.querySelector('#scorebar .t1 .tn');
    t0.textContent = a.meta.short; t0.style.background = a.meta.color;
    t1.textContent = h.meta.short; t1.style.background = h.meta.color;
    this.hudN = null; this.updateHud(); this.updateGauges(); if (!$('#hint img').src) $('#hint img').src = this.face(UMP_HERO);
  },
  updateHud() {
    if (!G) return;
    const [a, h] = G.teams;
    [a, h].forEach((T, i) => { const el = document.querySelector(`#scorebar .t${i} .runs`), v = String(T.runs); if (el.textContent !== v) { el.textContent = v; if (this.hudN) { for (const [e, c] of [[el, 'flip'], [$('#scorebar'), 'swing']]) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); } } } }); this.hudN = 1;
    $('#scorebar .up').classList.toggle('on', !G.half); $('#scorebar .dn').classList.toggle('on', !!G.half);
    document.querySelector('#scorebar .inn .num').textContent = G.inning;
    const rows = document.querySelectorAll('#scorebar .count .row');
    const set = (row, n) => row.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < n));
    set(rows[0], G.balls); set(rows[1], G.strikes); set(rows[2], G.outs);
  },
  updateGauges() {
    if (!G) return;
    const me = G.user >= 0 ? G.teams[G.user] : G.teams[0], op = G.user >= 0 ? G.teams[1 - G.user] : G.teams[1];
    $('#gaugeWrap .gf').setAttribute('width', (me.gauge * 3).toFixed(0));
    $('#gaugeWrap').classList.toggle('full', me.gauge >= 100);
    $('#oppGauge .gf').setAttribute('width', (op.gauge * 3).toFixed(0));
    $('#oppGauge').classList.toggle('full', op.gauge >= 100);
  },
  batterCard(B, P) {
    const bc = $('#bcard'), pc = $('#pcard'), put = (el, pl, sub) => { el.style.setProperty('--tc', G.teams[pl.side].meta.color); el.querySelector('.face').src = this.face(pl.hero); el.dataset.f = pl.hero.id + 'focus'; el.querySelector('.nm').innerHTML = `${pl.hero.name}<small>#${pl.hero.num}</small>`; el.querySelector('.sub').textContent = sub; };
    put(bc, B, `${POS_NAME[B.hero.pos] || ''}・${B.hero.bats === 'L' ? '左打' : '右打'}・${heroActive(B, true).name}`);
    put(pc, P, P.hero.delivery ? `魔球・${P.hero.active.name}` : '臨時上陣');
    if (this.cardB !== B) { bc.classList.remove('in'); void bc.offsetWidth; bc.classList.add('in'); } if (this.cardP !== P) { pc.classList.remove('in'); void pc.offsetWidth; pc.classList.add('in'); }
    this.cardB = B; this.cardP = P;
  },
  banner(t1, t2, color, dur = 1.6) {
    const b = $('#banner');
    b.querySelector('.b1').innerHTML = PT(t1); b.style.setProperty('--bc', color || '#e5301f'); const lum = /^#(..)(..)(..)$/.exec(color || '#e5301f'), L = lum ? parseInt(lum[1], 16) * 0.3 + parseInt(lum[2], 16) * 0.59 + parseInt(lum[3], 16) * 0.11 : 0; b.querySelector('.pt').style.setProperty('--c', L > 150 ? '#ffffff' : '#ffd21c');
    b.querySelector('.b2').textContent = t2 || ''; b.querySelector('.b2').hidden = !t2;
    b.style.setProperty('--bd', dur + 's');
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  },
  specialBanner(pl, a) {
    const b = $('#sbanner');
    b.querySelector('.sb-name').textContent = `${pl.hero.name}的${pl.hero.delivery ? '魔球' : '必殺技'}`;
    b.querySelector('.sb-move').textContent = a.name;
    b.querySelector('.sb-desc').textContent = a.desc;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  },
  flashCall(text, color, cls, sub) {
    const c = $('#call'), K = { strike: ['#ffd21c', '#fff3a0', '#e5301f'], k: ['#e5301f', '#ff7b17', '#ffffff'], ball: ['#ffffff', '', '#1f5be0'], out: ['#1d1020', '#5a3a6a', '#ffffff'], hit: ['#35bd57', '#a8f070', '#ffffff'] }[cls] || ['#29b2f3', '#a8e8ff', '#ffffff'], sp = /^(\d+) km\/h$/.exec(sub || '');
    c.innerHTML = `<div class="c1w">${burstSvg(cls === 'k' ? 18 : 14, cls === 'ball' ? 0.84 : 0.76, K[0], K[1], 3 + text.length * 5)}<b class="pt c1" data-t="${text}" style="--c:${K[2]};--k1:${K[2] === '#ffffff' ? '#1d1020' : '#ffffff'};--k2:${K[2] === '#ffffff' ? '#1d1020' : '#1d1020'};--s2:${K[2] === '#ffffff' ? '.1em' : '.24em'}">${text}</b></div>` + (sub ? `<div class="c2">${sp ? `球速 <b>${sp[1]}</b> km/h` : sub}</div>` : '');
    if (cls === 'k') this.kAt = performance.now();
    c.className = cls || '';
    void c.offsetWidth; c.classList.add('on');
  },
  hrBanner(title, sub) {
    const el = $('#hrBanner');
    el.querySelector('.hr1').innerHTML = [...title].map(c => PT(c)).join(''); el.querySelector('.hr1').classList.toggle('long', title.length > 3); el.querySelector('.hr2').textContent = sub;
    el.classList.toggle('thin', !!(FLD.gag && FLD.gag.k)); el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this._hrT); this._hrT = setTimeout(() => { el.classList.remove('on'); el.hidden = true; }, 2700);
  },
  // ---------- staged scenes, nonsense ----------
  gag(text, top) { // a hand-slapped sticker across the picture
    if (!G || (G.autoAll && !MAIN.auto)) return; const el = $('#gagTag'); el.querySelector('b').textContent = text; el.style.top = top || ($('#hrBanner').hidden && performance.now() - (this.kAt || -9e9) > 1500 ? '' : '46%'); el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this._ggT); this._ggT = setTimeout(() => { el.classList.remove('on'); el.hidden = true; }, 2300);
  },
  sceneStart(S) { $('#hud').classList.add('cut'); this.hideHint(); this.hidePitchUI(); this.clearBaseBtns(); const h = $('#sceneHint'); h.textContent = S.hint || ''; h.hidden = !S.hint; },
  sceneEnd() { $('#hud').classList.remove('cut'); $('#sceneHint').hidden = true; $('#trotBar').hidden = true; },
  trotBar(B, kind, dist, T) {
    const el = $('#trotBar'); el.style.setProperty('--c', T.meta.color); el.style.setProperty('--d', T.meta.dark); el.querySelector('.tbN').textContent = B.hero.name; el.querySelector('.tbK').textContent = kind; el.querySelector('.tbD').textContent = `${dist} 公尺`;
    el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  },
  // somebody has hit the floodlights: all that can be seen is eyes
  lightsOut(sec) {
    if (!FX.layer || (G && G.autoAll && !MAIN.auto)) return; const el = document.createElement('div'); el.className = 'dark'; const L = ['誰關燈？', '不要摸我！', '我的便當呢？', '呀——！']; const q = makeRng(5); let h = ''; for (let i = 0; i < 18; i++) { const x = 5 + (i % 3) * 32 + q() * 17, y = 15 + Math.floor(i / 3) * 12.5 + q() * 6, k = 0.65 + q() * 0.8; h += `<i style="left:${x}%;top:${y}%;--k:${k};--d:${(i * 0.17 % 1.1).toFixed(2)}s"><s></s><s></s></i>`; } L.forEach((t, i) => { h += `<u style="left:${[14, 52, 20, 56][i]}%;top:${[30, 42, 60, 72][i]}%;--d:${(0.25 + i * 0.3).toFixed(2)}s">${t}</u>`; }); el.innerHTML = h; $('#app').appendChild(el); setTimeout(() => { el.remove(); POST.flash = 0.6; POST.flashCol = [1, 1, 0.94]; SFX.click2(); SFX.crowdRoar(1.5); }, sec * 1000);
  },
  toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); },
  // ---------- live commentary ticker ----------
  // pri: 0 filler, 1 normal, 2 big moment (gold); a newer line can push out queued lower-priority ones
  say(text, pri = 1) {
    if (!G || G.autoAll || !text) return;
    const q = this.sayQ || (this.sayQ = []);
    while (q.length >= 2) { const k = q.findIndex(x => x.pri <= pri); if (k < 0) return; q.splice(k, 1); }
    q.push({ text, pri, t: 0 });
    if (!this.sayCur || (pri >= 2 && this.sayCur.pri < 2 && this.sayCur.t > 0.6)) this.sayNext();
  },
  sayNext() {
    const el = $('#caption'), it = (this.sayQ || []).shift();
    if (!it) { this.sayCur = null; el.classList.remove('on'); return; }
    this.sayCur = it;
    el.querySelector('.cpT').textContent = it.text;
    el.classList.toggle('hot', it.pri >= 2);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  },
  sayClear() { this.sayQ = []; this.sayCur = null; $('#caption').classList.remove('on'); },
  // ---------- cinematic cuts (rival showdown, awakening, special move cut-in) ----------
  // clear the picture: whatever was being announced makes room for the scene
  hush() { $('#banner').classList.remove('on'); $('#toast').classList.remove('on'); $('#gagTag').classList.remove('on'); $('#gagTag').hidden = true; $('#call').className = ''; for (const e of [...document.querySelectorAll('#fx .sfxw, #fx .shock')]) e.remove(); },
  cutShot(s) {
    if (s.kind === 'cast') this.hush();
    const box = $('#cutBox'), vs = $('#vs'), ci = $('#cutin');
    vs.hidden = s.kind !== 'vs'; ci.hidden = s.kind !== 'cutin'; this.moveTitleOff();
    $('#cutSkip').hidden = false;
    this.hideIntro();
    if (s.kind === 'vs') {
      const P = s.p, B = s.b, tp = G.teams[P.side].meta, tb = G.teams[B.side].meta;
      vs.style.setProperty('--c1', tp.color); vs.style.setProperty('--c1d', tp.dark); vs.style.setProperty('--c2', tb.color); vs.style.setProperty('--c2d', tb.dark);
      const top = vs.querySelector('.top'), bot = vs.querySelector('.bot');
      top.querySelector('img').src = this.portrait(P.hero, 60, true, 'effort'); top.querySelector('img').alt = P.hero.name;
      bot.querySelector('img').src = this.portrait(B.hero, 60, true, 'effort'); bot.querySelector('img').alt = B.hero.name;
      top.querySelector('.vsRole').textContent = `${tp.short}方投手`; top.querySelector('.vsName').textContent = P.hero.name;
      bot.querySelector('.vsRole').textContent = `${tb.short}方打者`; bot.querySelector('.vsName').textContent = B.hero.name;
      vs.querySelector('.vsTheme').textContent = s.theme || '';
      for (const el of vs.querySelectorAll('.vsHalf, .vsTag, .vsV, .vsTheme')) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    }
    if (s.kind === 'cutin') {
      const pl = s.who, t = G.teams[pl.side].meta, a = heroActive(pl, G.half === pl.side);
      ci.style.setProperty('--c', t.color); ci.style.setProperty('--cd', t.dark); ci.style.setProperty('--dur', (s.dur || 2) + 's');
      ci.querySelector('.ciWho').textContent = `${pl.hero.name}的${pl.hero.delivery && pl === G.fld.pos.P ? '魔球' : '必殺技'}`;
      ci.querySelector('.ciMove').textContent = a.name;
      ci.querySelector('.ciDesc').textContent = a.desc;
      const band = ci.querySelector('.ciBand'), mv = ci.querySelector('.ciMove');
      for (const el of [band, mv]) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    }
    if (s.line) {
      const pl = s.who, t = pl ? G.teams[pl.side].meta : null;
      box.style.setProperty('--cc', t ? t.color : '#555');
      box.querySelector('.cbName').textContent = pl ? pl.hero.name : (s.name || '');
      this.typeFull = s.line; this.typeN = 0; this.typeT = 0;
      box.querySelector('.cbText').textContent = '';
      box.hidden = false; box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    } else { box.hidden = true; this.typeFull = null; }
    if (s.stamp) this.stamp(s.stamp, s.stampCol);
  },
  // the name of the move, painted across the picture: top to bottom for the East, slanting for the West
  moveTitle(pl, a, col) {
    const el = $('#spT'), E = G.teams[pl.side].meta.id === 'E', N = el.querySelector('.spN'), c = col || ['#e5301f', '#ffd21c']; el.className = E ? 'e' : 'w'; el.style.setProperty('--c1', c[0]); el.style.setProperty('--c2', c[1]);
    el.querySelector('.spW').textContent = `${pl.hero.name}的${pl.hero.delivery && pl === G.fld.pos.P ? '魔球' : '必殺技'}`; const t = [...a.name].filter(q => !(E && q === '・')); N.style.setProperty('--n', t.length); N.innerHTML = t.map((q, i) => `<b class="pt" data-t="${q}" style="--i:${i}">${q}</b>`).join('');
    el.querySelector('.spD').textContent = a.desc; el.hidden = false; for (const q of [el.querySelector('.spW'), el.querySelector('.spD')]) { q.style.animation = 'none'; void q.offsetWidth; q.style.animation = ''; }
  },
  moveTitleOff() { $('#spT').hidden = true; },
  // the thief at work: the opponent's gauge drains into yours (or the other way round)
  stealGauge(mine) { // the other side's strength flies across the screen into yours
    const a = $(mine ? '#oppGauge' : '#gaugeWrap .gBat'), b = $(mine ? '#gaugeWrap .gBat' : '#oppGauge'); if (!a || !b || !FX.layer || (G && G.autoAll && !MAIN.auto)) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (!p.width || !q.width) return;
    for (let i = 0; i < 16; i++) { const e = document.createElement('i'); e.className = 'gfly'; FX.layer.appendChild(e); const x0 = p.left + p.width * ((i * 0.37) % 1), y0 = p.top + p.height / 2, x1 = q.left + q.width * (0.15 + (i * 0.29 % 0.7)), y1 = q.top + q.height / 2, mx = (x0 + x1) / 2 + (i % 2 ? 1 : -1) * innerWidth * 0.22, my = (y0 + y1) / 2; const an = e.animate([{ transform: `translate(${x0}px,${y0}px) scale(.3)` }, { transform: `translate(${mx}px,${my}px) scale(1.5) rotate(200deg)`, offset: 0.55 }, { transform: `translate(${x1}px,${y1}px) scale(.5) rotate(420deg)` }], { duration: 620, delay: i * 45, easing: 'ease-in', fill: 'both' }); an.onfinish = () => e.remove(); setTimeout(() => e.remove(), 2200); }
    b.animate && b.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], { duration: 420, delay: 600, iterations: 2 }); SFX.coins();
  },
  cutTypeDone() { return !this.typeFull || this.typeN >= this.typeFull.length; },
  cutFinishType() { if (!this.typeFull) return; this.typeN = this.typeFull.length; $('#cutBox .cbText').textContent = this.typeFull; },
  cutEnd() {
    $('#cutBox').hidden = true; $('#vs').hidden = true; $('#cutin').hidden = true; $('#cutSkip').hidden = true; this.moveTitleOff();
    this.typeFull = null;
  },
  stamp(text, col) {
    const el = $('#stamp'), sp = el.querySelector('span');
    sp.textContent = text; el.style.setProperty('--sc', col || '#e5301f');
    el.hidden = false; sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = '';
    clearTimeout(this._stT); this._stT = setTimeout(() => { el.hidden = true; }, 1750);
  },
  weatherChip(kind) {
    const el = $('#w8chip');
    if (!kind) { el.hidden = true; return; }
    const W = WEATHER[kind];
    const tf = W8.kind === 'wind' ? { 往左: 'scaleX(-1)', 順風: 'rotate(-90deg)', 逆風: 'rotate(90deg)' }[W8.windShort] : ''; // the wind drawing blows the way the wind does
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"${tf ? ` style="transform:${tf}"` : ''}>${W.icon}</svg><span>${W8label(true)}</span>`;
    el.hidden = false;
  },
  timing(dt, W) {
    const el = document.getElementById('timing');
    if (!el) return;
    let txt, cls;
    if (dt === null) { txt = '構不到！'; cls = 'bad'; }
    else if (Math.abs(dt) < W * 0.4) { txt = '完美時機！'; cls = 'good'; }
    else if (dt < 0) { txt = `早了 ${Math.round(-dt * 1000)} 毫秒`; cls = Math.abs(dt) > W * 1.75 ? 'bad' : 'ok'; }
    else { txt = `晚了 ${Math.round(dt * 1000)} 毫秒`; cls = Math.abs(dt) > W * 1.75 ? 'bad' : 'ok'; }
    el.textContent = txt; el.className = 'on ' + cls;
    clearTimeout(this._tmT); this._tmT = setTimeout(() => { el.className = ''; }, 1300);
  },
  // the umpire's tips stay clear of what they talk about: under the strike zone at bat, above the diamond when throwing
  hint(text, dur = 2, at) { const h = $('#hint'); h.dataset.at = at || (G && G.isUserOffense() ? 'bat' : 'pitch'); h.querySelector('span').textContent = text; h.classList.add('on'); this.hintT = dur; },
  hideHint() { $('#hint').classList.remove('on'); this.hintT = 0; },
  prePitch() {
    if (G.isUserDefense()) {
      $('#aim').hidden = false;
      this.showPitchMenu(true);
      if (!this.seenPitchHint || this.seenPitchHint < 3) { this.hint(this.pitchType ? '從下往上畫出球路，手指放開處就是進壘點' : '先選球種，再從下往上畫出球路', 2.6); this.seenPitchHint = (this.seenPitchHint || 0) + 1; }
    }
    if (G.isUserOffense()) {
      if (!this.seenBatHint || this.seenBatHint < 3) { this.hint('球一進本壘板就按住，瞄準再放開！', 2.8); this.seenBatHint = (this.seenBatHint || 0) + 1; }
    }
  },
  toggleBunt() {
    if (!G || !G.isUserOffense() || (G.phase !== 'pre' && G.phase !== 'windup')) return; const T = G.bat; SFX.click();
    if (T.armed) { this.toast('必殺技準備好了，這一球用打的！'); return; } const on = !T.bunt; CMD.send('bunt', { on });
    if (on && G.strikes >= 2) this.toast('兩好球短打界外會被三振'); else if (on && (this.buntHint = (this.buntHint || 0) + 1) < 4) this.hint('球到的時候點左半邊或右半邊，往那邊點', 2.6);
  },
  hidePitchUI() { $('#aim').hidden = true; this.showPitchMenu(false); },
  showPitchMenu(on) {
    const m = $('#pitchMenu'); if (!m) return;
    m.hidden = !on; $('#hud').classList.toggle('pitching', on);
    const P = G && G.fld && G.fld.pos.P, sig = P ? SIG_PITCH[P.hero.id] : null;
    if (on) for (const b of m.querySelectorAll('button')) { const e = G.batter ? TAC.eye(G.batter, b.dataset.t) : 0; b.classList.toggle('sel', b.dataset.t === this.pitchType); b.classList.toggle('sig', b.dataset.t === sig); b.classList.toggle('read', e >= 2.5); b.dataset.eye = Math.min(3, Math.round(e)); } // the eyes: how used to it the batter is
  },
  intro(b, T) {
    const el = $('#intro'), h = b.hero, meta = T.meta;
    el.style.setProperty('--tc', meta.color); el.style.setProperty('--td', meta.dark);
    el.querySelector('.inTeam').textContent = `${b.ph ? '代打上場　' : ''}${meta.name}　#${h.num}　${POS_NAME[h.pos] || h.pos}`; b.ph = false;
    el.querySelector('.inName').innerHTML = PT(h.name);
    el.querySelector('.inStance').textContent = STANCE_NAME[h.id] || '';
    el.querySelector('.inSkill').textContent = `必殺技 ${h.active.name}`;
    clearTimeout(this._inT);
    el.hidden = false; el.classList.remove('on', 'off'); void el.offsetWidth; el.classList.add('on');
    this.hideHint();
  },
  hideIntro() { const el = $('#intro'); if (el.hidden) return; el.classList.add('off'); clearTimeout(this._inT); this._inT = setTimeout(() => { el.hidden = true; el.classList.remove('on', 'off'); }, 220); },
  flashMenu() { const m = $('#pitchMenu'); m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); },
  showPower(on, sw) {
    const el = $('#powerBar'); el.hidden = !on;
    if (on && sw) { const m = el.querySelector('.pbm'); m.setAttribute('x', ((sw.c - sw.w / 2) * 300).toFixed(1)); m.setAttribute('width', (sw.w * 300).toFixed(1)); el.querySelector('.pbS').style.left = (sw.c * 100).toFixed(1) + '%'; this.sw = sw; }
    if (on) this.setPower(0);
  },
  setPower(v) { const el = $('#powerBar'); el.querySelector('.pbf').setAttribute('width', (v * 300).toFixed(1)); el.querySelector('.pbBall').style.left = (v * 97.500 + 1).toFixed(1) + '%'; const sw = this.sw; el.classList.toggle('max', !!sw && Math.abs(v - sw.c) <= sw.w / 2); },
  timingWord(txt, cls) { const el = document.getElementById('timing'); if (!el) return; el.textContent = txt; el.className = 'on ' + cls; clearTimeout(this._tmT); this._tmT = setTimeout(() => { el.className = ''; }, 1100); },
  aimRect() {
    const el = document.querySelector('#aim .zone');
    const r = el.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height };
  },
  pitchFeedback(prm) { this.toast(`${prm.typeName} ${Math.round(prm.kmh)} km/h`); },
  swingFx(pt) { this.tapRing = { x: pt[0], y: pt[1], t: 0 }; },
  drawStroke(pts, start) { this.strokePts = pts; },
  layoutAim() {
    const aim = $('#aim'); if (aim.hidden) return;
    // the real strike zone, projected from the plate onto the screen
    const sc = G.batter && G.batter.hero.passive.id === 'tinyZone' ? 0.6 : 1;
    const hw = ZONE.x * (sc < 1 ? 0.75 : 1), zc = (ZONE.bot + ZONE.top) / 2, hh = (ZONE.top - ZONE.bot) / 2 * sc;
    const a = worldToScreen([hw, zc + hh, 0]), b = worldToScreen([-hw, zc - hh, 0]);
    const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]);
    const z = aim.querySelector('.zone');
    z.style.left = x0 + 'px'; z.style.top = y0 + 'px'; z.style.width = w + 'px'; z.style.height = h + 'px';
    const lab = aim.querySelector('.aimlabel'); lab.style.visibility = this.hintT > 0 || (this.strokePts && this.strokePts.length > 1) ? 'hidden' : ''; lab.style.top = (y0 + h + 10) + 'px'; lab.style.left = (x0 + w / 2) + 'px';
    this.zoneWorld = { hw, zc, hh };
  },

  // ---------- base buttons (throw select / runner commands) ----------
  showThrowSelect(f, opts) {
    this.mode = 'throw'; this.throwOpts = opts;
    const best = bestThrow(opts), rec = best ? best.base : -1; // the bag that hops is the one your own coach would choose
    this.buildBaseBtns([0, 1, 2, 3].map(b => ({ base: b, label: `<small>傳</small>${['本壘', '一壘', '二壘', '三壘'][b]}`, rec: b === rec })), b => { SFX.click(); CMD.send('throw', { b }); });
    this.hint('點壘包決定傳球', 1.4, 'throw');
  },
  hideThrowSelect() { if (this.mode === 'throw') { this.mode = null; this.clearBaseBtns(); } },
  hideRunnerUI() { if (this.mode === 'run') { this.mode = null; this.clearBaseBtns(); } },
  buildBaseBtns(list, onTap) {
    this.clearBaseBtns();
    const wrap = $('#bases');
    for (const it of list) {
      const b = document.createElement('button');
      b.className = 'basebtn b' + it.base + (it.rec ? ' rec' : '') + (it.cls ? ' ' + it.cls : '');
      b.innerHTML = `<i></i><span>${it.label}</span>`;
      b.onpointerdown = e => { e.stopPropagation(); e.preventDefault(); onTap(it.base); };
      wrap.appendChild(b);
      this.baseBtns.push({ el: b, base: it.base, tap: () => onTap(it.base) });
    }
  },
  // four bags at the thumb, always in the same place however the camera moves
  clearBaseBtns() { for (const b of this.baseBtns) b.el.remove(); this.baseBtns = []; },
  runnerButtons() {
    // build per-frame list of runner command targets
    const list = [];
    for (const r of FLD.runners) {
      if (r.state === 'out' || r.state === 'scored') continue;
      const next = r.base + 1;
      if (r.mustReturn) continue;
      if (r.dir <= 0 || (r.wait != null && r.s >= r.wait - 0.03)) { if (next < 4 && TAC.ahead(r)) continue; list.push({ base: next % 4, label: `<img alt="" src="${this.face(r.pl.hero)}">衝！`, runner: r, act: 'go', cls: 'run' }); }
      else if (r.s > 0.5 * MTR && r.s < SEG * 0.85 && !r.isBatter && !(r.forced && !(FLD.ball.state === 'fly' && !FLD.ball.landed))) list.push({ base: r.base, label: `<img alt="" src="${this.face(r.pl.hero)}">退回`, runner: r, act: 'back', cls: 'run back' });
    }
    return list;
  },
  updateRunnerUI() {
    { const off = this.mode !== 'throw' && (G.gagCam || G.scene || G.cut || MAIN.visMode !== 'field'); if (off !== this.bagsOff) { this.bagsOff = off; $('#bases').style.visibility = off ? 'hidden' : ''; } } // not in front of a close-up
    if (!G.isUserOffense() || G.phase !== 'play' || G.outs >= 3) { this.hideRunnerUI(); return; }
    const list = FLD.pick && !FLD.pick.wild || FLD.ball.hr || G.contact && G.contact.hrBound && !G.stealPlay && FLD.ball.state === 'fly' && !FLD.ball.landed ? [] : this.runnerButtons(); // nothing to decide while a home run is on its way
    const sig = list.map(l => l.base + l.act + l.runner.pl.id).join(',');
    if (this.mode === 'run' && sig === this.runSig) return;
    if (this.mode === 'throw') return;
    this.runSig = sig; this.mode = list.length ? 'run' : null;
    if (!list.length) { this.clearBaseBtns(); return; }
    this.buildBaseBtns(list, base => {
      const it = list.find(l => l.base === base); if (!it) return;
      const r = it.runner; if (r.state === 'out' || r.state === 'scored') return; /* he is home already */ SFX.click();
      CMD.send('run', { id: r.pl.id, go: it.act === 'go' ? 1 : 0 });
      this.runSig = '';
    });
  },
  miniTap(b) {
    if (G && G.phase === 'play') { // as good as the signs in the bags
      if (FLD.throwSel) { if (G.isUserDefense()) { SFX.click(); CMD.send('throw', { b: b % 4 }); } return; }
      const q = this.mode === 'run' && this.baseBtns.find(x => x.base === b % 4); if (q) q.tap(); return;
    }
    if (G && G.isUserDefense() && G.phase === 'pre') { const q = FLD.runners.find(x => x.base === b && x.state === 'base'); if (q) { SFX.click(); CMD.send('pick', { b }); } return; }
    if (!G || !G.isUserOffense() || (G.phase !== 'pre' && G.phase !== 'batterUp')) return;
    const r = FLD.runners.find(x => x.base === b - 1 && x.state === 'base');
    if (!r) return;
    if (!r.stealing && FLD.runners.some(o => o.base === b && !o.stealing)) { this.toast('前面的壘包有人'); return; }
    const on = !r.stealing; SFX.click(); CMD.send('steal', { b, on });
    this.toast(on ? `${r.pl.hero.name} 準備盜${['', '一', '二', '三', '本'][b]}壘！` : '取消盜壘');
  },
  ring(A) {
    const el = $('#ring'); if (!A) { if (!el.hidden) el.hidden = true; return; }
    const s = worldToScreen(vadd(A.f.pos, [0, A.k === 'rob' ? 1.3 + A.f.lift : 0.5, 0])), k = clamp((A.T - A.t) / A.T, 0, 1); el.hidden = false; el.style.transform = `translate(${clamp(s[0], 60, innerWidth - 60).toFixed(1)}px,${clamp(s[1], 130, innerHeight - 150).toFixed(1)}px)`;
    el.querySelector('.rg1').setAttribute('r', (24 + k * 44).toFixed(1)); el.querySelector('.rg1').style.visibility = A.got === undefined ? '' : 'hidden'; const c = A.got === undefined ? '' : 'g' + A.got; if (el.className !== c) el.className = c;
    const w = A.word || (A.k === 'rob' ? '跳！' : '撲！'), b = el.querySelector('b'); if (b.textContent !== w) b.textContent = w;
  },
  updateTools() {
    const pre = G && G.phase === 'pre' && !G.cut && !G.scene && !G.padOpen, off = G && G.isUserOffense(), bt = !!(off && G.bat.bunt), t = $('#tools'), bb = $('#btnBunt'), sd = $('#sides');
    t.hidden = !(pre && G.user >= 0 || off && G.phase === 'windup'); bb.hidden = !off; bb.classList.toggle('on', bt); sd.hidden = !(bt && ['pre', 'windup', 'flight'].includes(G.phase) && !G.cut && !G.scene); $('#btnBoard').hidden = !pre; { const s = G && G.isUserDefense() ? { in: '往前', deep: '往後' }[FLD.shift] || '' : '', q = $('#btnBoard'); if (s !== (q.dataset.n || '')) { if (s) q.dataset.n = s; else delete q.dataset.n; } }
  },
  updateMini() {
    const on = G ? [1, 2, 3].map(k => FLD.runners.some(r => r.base === k && r.state === 'base') ? 1 : 0).join('') : ''; if (on !== this.onSig) { this.onSig = on; document.querySelectorAll('#scorebar .onb i').forEach(e => e.classList.toggle('on', on[+e.className[1] - 1] === '1')); }
    const live = G && G.phase === 'play' && MAIN.visMode === 'field' && !G.scene && !G.cut && !FLD.ball.hr && !FLD.foul, el = $('#mini');
    const def = G && G.isUserDefense(), show = live || G && (def ? G.phase === 'pre' && FLD.runners.length : G.isUserOffense() && (G.phase === 'pre' || G.phase === 'batterUp') && FLD.runners.some(r => r.base < 3));
    el.hidden = !show; el.classList.toggle('live', !!live); this.mapOn = !!(show && live);
    if (!show) return; if (live) { this.drawMini(el); return; }
    for (const el of document.querySelectorAll('#mini .mb')) {
      const b = +el.dataset.b;
      const occ = FLD.runners.some(r => r.base === b);
      const st = !def && FLD.runners.some(r => r.base === b - 1 && r.stealing);
      el.classList.toggle('occ', occ); el.classList.toggle('steal', st);
      const r = FLD.runners.find(q => q.base === b), id = r ? r.pl.id : ''; if (el.dataset.w !== id) { el.dataset.w = id; el.innerHTML = r ? `<img alt="${r.pl.hero.name}" src="${this.face(r.pl.hero)}">` : ''; }
      if (r) { const im = el.firstElementChild, k = r.s / MTR * 4.6, d = [[0, 0], [-0.75, -0.67], [-0.75, 0.67], [0.75, 0.67]][r.base]; im.style.transform = `translate(${(d[0] * k).toFixed(1)}px,${(d[1] * k).toFixed(1)}px)` + (r.stealing || r.bluff ? ` rotate(${(Math.sin(R.time * 34) * 9).toFixed(1)}deg)` : ''); } // how far off the bag he is; somebody about to go cannot keep still
    }
    const go = FLD.runners.find(r => r.stealing), left = 2 - (G.picks || 0), txt = def ? left > 0 ? `點跑者牽制・剩 ${left} 次` : '再沒抓到就犯規' : go ? `盜壘把握 ${Math.round(TAC.stealOdds(go) * 10)} 成` : '點壘包盜壘', ml = el.querySelector('.mlabel'); if (ml.textContent !== txt) ml.textContent = txt;
  },

  // who is where: heads for the runners, buttons in team colours for the fielders, and the ball. Past the infield everything is drawn in closer
  drawMini(el) {
    const cv = el.querySelector('.mnC'), g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), b = FLD.ball; if (cv.width !== 192 * k) { cv.width = 192 * k; cv.height = 172 * k; }
    const at = p => { const x = p[0] / BX, z = -p[2] / BX - 1, r = Math.abs(x) + Math.abs(z), q = r <= 1.12 ? 1 : (1.12 + (r - 1.12) * 0.17) / r; return [96 + x * q * 47, 102 - z * q * 42]; };
    const dot = (p, r, c) => { g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1d1020'; g.stroke(); };
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 192, 172);
    for (const f of fielderList()) if (f.sprite.visible) dot(at(f.pos), b.holder === f && b.state === 'held' ? 5.5 : 4, f.stun > 0 || f.petrify > 0 ? '#a79aa6' : G.fld.meta.color);
    const hot = b.state === 'throw' && b.thr && b.thr.base >= 0 ? (b.thr.base || 4) : 0; for (const m of el.querySelectorAll('.mb')) m.classList.toggle('hot', +m.dataset.b === hot);
    for (const r of FLD.runners) {
      if (r.state === 'scored' || r.pl.ko) continue; const im = this.miniFace(r.pl.hero); if (!im.complete || !im.naturalWidth) continue; const p = at(r.pl.pos), out = r.state === 'out', hop = out || !r.moving ? 0 : Math.abs(Math.sin(R.time * 11 + r.base)) * 4;
      g.save(); g.translate(p[0], p[1] - 9 - hop); if (out) { g.globalAlpha = 0.55; g.rotate(0.5); } else if (r.moving) g.rotate(Math.sin(R.time * 11 + r.base) * 0.13); g.drawImage(im, -19, -21, 38, 38 * im.naturalHeight / im.naturalWidth); g.restore();
      if (out) { g.lineCap = 'round'; for (const [w, c] of [[7, '#1d1020'], [3.5, '#ff3a26']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0] - 8, p[1] - 17); g.lineTo(p[0] + 8, p[1] - 1); g.moveTo(p[0] + 8, p[1] - 17); g.lineTo(p[0] - 8, p[1] - 1); g.stroke(); } }
    }
    if (b.state !== 'none' && b.pos[1] > -1 && b.visible !== false && !(b.invisible && FLD.playT < 1.5)) {
      const p = at(b.pos), T = this.miniT || (this.miniT = []), h = Math.min(16, b.pos[1] * 1.3); p[1] -= h; const l = T[T.length - 1]; if (l && Math.hypot(l[0] - p[0], l[1] - p[1]) > 60) T.length = 0; T.push(p); if (T.length > 9) T.shift();
      for (let i = 1; i < T.length; i++) { g.lineCap = 'round'; g.lineWidth = 1 + i * 0.7; g.strokeStyle = `rgba(255,255,255,${(i / T.length * 0.85).toFixed(2)})`; g.beginPath(); g.moveTo(...T[i - 1]); g.lineTo(...T[i]); g.stroke(); }
      if (h > 3) { g.fillStyle = 'rgba(29,16,32,.35)'; g.beginPath(); g.ellipse(p[0], p[1] + h + 2, 4, 2.2, 0, 0, TAU); g.fill(); }
      dot(p, 5.5, '#ffffff'); g.strokeStyle = '#e5301f'; g.lineWidth = 1.4; g.beginPath(); g.arc(p[0] - 5.5, p[1], 4.6, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(p[0] + 5.5, p[1], 4.6, PI - 0.8, PI + 0.8); g.stroke();
    }
  },
  miniFace(h) { const M = this.miniF || (this.miniF = {}); if (!M[h.id]) { M[h.id] = new Image(); M[h.id].src = this.face(h); } return M[h.id]; },

  // ---------- symbol pad ----------
  initPad() {
    const cv = $('#padCanvas'); this.padCtx = cv.getContext('2d');
    let down = false, pts = [];
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); down = true; pts = [pos(e)]; try { cv.setPointerCapture(e.pointerId); } catch (_) { } this.drawPad(pts); });
    cv.addEventListener('pointermove', e => { if (!down) return; pts.push(pos(e)); this.drawPad(pts); });
    const up = () => { if (!down) return; down = false; this.padDone(pts); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  },
  openPad() {
    if (!G || !ABIL.canUse(G, G.user)) return;
    SFX.click();
    const hero = ABIL.activeHero(G, G.user);
    this.padHero = hero;
    $('#pad').hidden = false; G.padOpen = true; if (NET.on) CMD.send('wait', { s: 8, k: 'pad' });
    document.querySelector('#pad .padtitle').textContent = hero.hero.active.name; $('#pad .padhead img').src = this.face(hero.hero);
    document.querySelector('#pad .padmsg').textContent = '';
    this.drawPad([]);
  },
  closePad() { if (NET.on && G && G.padOpen) CMD.send('wait', { s: 0 }); $('#pad').hidden = true; if (G) G.padOpen = false; },
  foeAims() { this.hint(`${G.batter.hero.name}打中了！正在瞄準……`, 2.6, 'pitch'); },
  drawPad(pts) {
    const g = this.padCtx, cv = g.canvas, W = cv.width;
    g.clearRect(0, 0, W, W);
    const sym = SYMBOLS[this.padHero.hero.active.sym];
    const m = W * 0.18, s = W - m * 2;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(214,30,20,0.26)'; g.lineWidth = 26; g.beginPath();
    sym.forEach((p, i) => { const x = m + p[0] * s, y = m + p[1] * s; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    g.strokeStyle = 'rgba(200,20,12,0.9)'; g.lineWidth = 4; g.setLineDash([5, 10]); g.stroke(); g.setLineDash([]);
    const st = sym[0]; g.fillStyle = '#c8140c'; g.beginPath(); g.arc(m + st[0] * s, m + st[1] * s, 15, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = '20px "HB Pop", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('起', m + st[0] * s, m + st[1] * s + 1);
    if (pts.length > 1) { g.fillStyle = '#1d1020'; let w = 6; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 2)); w += (clamp(17 - d * 0.5, 7, 17) - w) * 0.3; for (let k = 0; k <= n; k++) { g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, w / 2, 0, TAU); g.fill(); } } } // a loaded brush
  },
  padDone(pts) {
    const sym = this.padHero.hero.active.sym;
    const score = recognize(pts, sym);
    const msg = document.querySelector('#pad .padmsg');
    if (score >= 0.72) {
      msg.style.color = '#ffd21c'; msg.textContent = '發動！';
      setTimeout(() => { if (!G) return; if (NET.on) G.padOpen = false; this.closePad(); CMD.send('spec', { q: score }); }, 180);
    } else {
      msg.style.color = '#ffb0a0'; msg.textContent = '畫歪了，再畫一次';
      setTimeout(() => this.drawPad([]), 400);
    }
  },

  // ---------- per frame ----------
  // sing-along: the cheer song's words, lit up one by one as the stand sings them
  lyricFrame() {
    const el = $('#cheer'), y = G && !G.cut && !G.scene && G.phase !== 'play' ? MUSIC.lyric() : null; if (!y) { if (!el.hidden) el.hidden = true; return; }
    let i = 0; for (let k = 0; k < y.y.l.length; k++) if (y.n >= y.y.l[k][0][0] - 1.5) i = k; const key = y.id + i;
    if (this._lyK !== key || el.hidden) { this._lyK = key; el.hidden = false; el.innerHTML = ''; const W = y.y.l[i]; W.forEach(([q, c], k) => { const s = document.createElement('i'), call = i >= 2; s.textContent = c + (call && (k === W.length - 1 || W[k + 1][0] === W[0][0] + 8) ? '！' : ''); if (call && q === W[0][0] + 8) s.style.marginLeft = '.35em'; el.appendChild(s); }); el.classList.toggle('call', i >= 2); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
    const L = y.y.l[i]; for (let k = 0; k < L.length; k++) { const on = y.n >= L[k][0] - 0.15; if (el.children[k].className !== (on ? 'on' : '')) el.children[k].className = on ? 'on' : ''; }
  },
  // the look on the two player cards goes with the count, the strength left, whatever has been done to them
  cardMood(pl, bat) {
    const T = bat ? G.bat : G.fld, full = G.strikes === 2 && G.balls === 3, crowd = FLD.runners.filter(r => r.state === 'base').length === 3;
    if (!bat && G.bat.charmNext) return 'love'; if (pl.old) return 'old'; if (T.armed || pl.awake) return 'cast'; if (pl.hp < pl.maxHp * 0.3) return 'hurt'; if (full) return 'effort';
    if (bat) return G.strikes === 2 ? 'scared' : G.balls === 3 ? 'proud' : 'focus'; return pl.stamina < 0.28 ? 'out' : G.balls === 3 || crowd ? 'scared' : G.strikes === 2 ? 'proud' : 'focus';
  },
  cardFaces(dt) {
    this.cfT = (this.cfT || 0) - dt; if (this.cfT > 0 || G.phase !== 'pre' && G.phase !== 'batterUp' || G.introT > 0 || G.cut) return; this.cfT = 0.22; const put = [['#bcard', this.cardB, true], ['#pcard', this.cardP, false]];
    for (const [q, pl, bat] of put) { if (!pl || !FACE_D[pl.hero.id]) continue; const el = $(q), m = this.cardMood(pl, bat), k = pl.hero.id + m; if (el.dataset.f === k || el.hidden) continue; el.dataset.f = k; const im = el.querySelector('.face'); im.src = this.face(pl.hero, m); if (im.animate) im.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-6deg)' }, { transform: 'scale(1)' }], { duration: 260 }); return; } // one a time
  },
  frame(dt) { this.lyricFrame(); this.cardFrame(dt);
    if (!G) return; this.cardFaces(dt);
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hideHint(); }
    this.layoutAim();
    this.updateRunnerUI();
    this.updateMini(); this.updateTools(); this.ring(G.phase === 'play' ? FLD.ask : null);
    // cards
    const hp = (sel, pl) => { const el = $(sel), k = clamp(pl.hp / pl.maxHp, 0, 1); el.firstElementChild.style.width = (k * 100).toFixed(0) + '%'; el.classList.toggle('mid', k <= 0.55 && k > 0.28); el.classList.toggle('low', k <= 0.28); el.parentElement.parentElement.classList.toggle('hurt', !!pl.hurt); };
    if (this.cardB) hp('#bcard .hp', this.cardB); if (this.cardP) { hp('#pcard .hp', this.cardP); $('#pcard .sta i').style.width = (this.cardP.stamina * 100).toFixed(0) + '%'; const k = this.cardP.sK || 0, kb = $('#pcard .kc'); if (kb.dataset.n !== this.cardP.id + k) { kb.dataset.n = this.cardP.id + k; kb.innerHTML = '<i>K</i>'.repeat(Math.min(k, 10)); } }
    const showCards = ['batterUp', 'pre', 'windup', 'flight'].includes(G.phase) && !(G.introT > 0);
    $('#bcard').hidden = !showCards; $('#pcard').hidden = !showCards;
    const hud = $('#hud');
    hud.classList.toggle('cut', !!(G.cut || G.scene || G.padOpen)); hud.classList.toggle('introing', G.introT > 0 && G.phase === 'batterUp');
    $('#aim').style.visibility = G.cut || G.scene ? 'hidden' : '';
    // commentary: each line stays ~3 s, or 1.6 s when more are waiting
    if (this.sayCur) { this.sayCur.t += dt; if (this.sayCur.t > (this.sayQ && this.sayQ.length ? 1.6 : 3.2)) this.sayNext(); }
    // dialogue typewriter
    if (this.typeFull && this.typeN < this.typeFull.length) {
      this.typeT += dt; const n = Math.min(this.typeFull.length, Math.floor(this.typeT * 26) + 1);
      if (n !== this.typeN) { this.typeN = n; $('#cutBox .cbText').textContent = this.typeFull.slice(0, n); }
    }
    const can = G.user >= 0 && ABIL.canUse(G, G.user);
    $('#skillBtn').disabled = !can;
    $('#gaugeWrap').hidden = G.user < 0;
    // stroke & swing trails
    const g = this.strokeCtx, cv = g.canvas;
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    g.clearRect(0, 0, cv.width, cv.height);
    if (this.strokePts && this.strokePts.length > 1) {
      g.lineCap = g.lineJoin = 'round'; g.beginPath(); this.strokePts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); for (const [w, c] of [[17, '#1d1020'], [11, '#ffd21c'], [4, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    }
    if (this.tapRing) {
      const r = this.tapRing; r.t += 1 / 60;
      if (r.t > 0.35) this.tapRing = null;
      else { const k = r.t / 0.35; g.strokeStyle = `rgba(255,240,200,${(1 - k) * 0.9})`; g.lineWidth = 4; g.beginPath(); g.arc(r.x, r.y, 14 + k * 46, 0, TAU); g.stroke(); }
    }
    // batting aim: arrow from the ball shows where it will go
    if (G.phase === 'aim' && G.aim && G.isUserOffense()) {
      const A = G.aim, s = worldToScreen(FLD.ball.pos);
      const sx = clamp(A.dx, -1, 1), sy = clamp(-A.dy, -1, 1);
      const ang = (-90 + sx * 40) * DEG, len = 70 + A.power * 110;
      const ex = s[0] + Math.cos(ang) * len, ey = s[1] + Math.sin(ang) * len;
      const col = sy > 0.35 ? '#ffd21c' : sy < -0.35 ? '#ff7b17' : '#ffffff', hx = Math.cos(ang), hy = Math.sin(ang), w0 = 5, w1 = 13; // a fat hand-drawn arrow
      g.lineJoin = 'round'; g.beginPath(); g.moveTo(s[0] - hy * w0, s[1] + hx * w0); g.lineTo(ex - hy * w1, ey + hx * w1); g.lineTo(ex - hy * w1 * 2.300 - hx * 3, ey + hx * w1 * 2.300 - hy * 3); g.lineTo(ex + hx * 34, ey + hy * 34); g.lineTo(ex + hy * w1 * 2.300 - hx * 3, ey - hx * w1 * 2.300 - hy * 3); g.lineTo(ex + hy * w1, ey - hx * w1); g.lineTo(s[0] + hy * w0, s[1] - hx * w0); g.closePath();
      g.lineWidth = 8; g.strokeStyle = '#1d1020'; g.stroke(); g.fillStyle = col; g.fill();
      const dir = sx < -0.33 ? '左外野' : sx > 0.33 ? '右外野' : '中間', kind = sy > 0.35 ? '高飛' : sy < -0.35 ? '滾地' : '平飛', tx = clamp(ex + hx * 60, 74, innerWidth - 74), ty = Math.max(150, ey + hy * 60);
      g.font = '26px "HB Pop", "HB Round", sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#1d1020'; g.strokeText(dir + kind, tx, ty); g.fillStyle = col; g.fillText(dir + kind, tx, ty);
    }
    // pitching: preview of the path the ball will follow
    if (G.pathPreview && G.phase === 'windup' && G.isUserDefense()) {
      const pts = G.pathPreview.map(worldToScreen).filter(q => q[2] > 0);
      if (pts.length > 1) {
        g.lineCap = 'round'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); for (const [w, c, d] of [[8, 'rgba(29,16,32,.55)', []], [4.500, '#ffd21c', [2, 11]]]) { g.lineWidth = w; g.strokeStyle = c; g.setLineDash(d); g.stroke(); } g.setLineDash([]);
        const e = pts[pts.length - 1]; g.fillStyle = 'rgba(255,245,210,0.9)'; g.beginPath(); g.arc(e[0], e[1], 4, 0, TAU); g.fill();
      }
    }
  },
  // the morning paper
  gameOver(G) {
    $('#hud').hidden = true; this.clearBaseBtns(); this.closePad();
    const [a, h] = G.teams, W = G.winner < 0 ? null : G.teams[G.winner], L = W ? G.teams[1 - G.winner] : null, won = G.winner === G.user, d = Math.abs(a.runs - h.runs), pick = l => l[Math.floor(Math.random() * l.length)], ti = $('#scrOver .ov-title');
    ti.textContent = !W ? '打到天亮！' : G.koWin ? '全部躺平！' : d >= 6 ? '痛宰！' : d === 1 ? '驚險過關！' : '拿下！'; ti.classList.toggle('lost', !!W && !won);
    $('.nwSub').textContent = !W ? `${a.meta.name} ${a.runs}：${h.runs} ${h.meta.name}　主審：我要回家` : G.koWin ? `${W.meta.name}把${L.meta.name}打到湊不出六個人` : G.mercy ? `差 ${d} 分，主審看不下去，比賽提前結束` : `${W.meta.name} ${Math.max(a.runs, h.runs)}：${Math.min(a.runs, h.runs)} ${L.meta.name}${won ? '' : '　你沒有看錯，是你輸了'}`; if (G.net) $('.nwSub').textContent += W ? won ? `　${G.net}說他要再練練` : `　${G.net}笑得很大聲` : '';
    const now = new Date(); $('.nwDate').innerHTML = `天曆 ${now.getMonth() + 1} 月 ${now.getDate()} 日<br>${pick(['晴時多雲偶有落雷', '局部地區掉烏龜', '降雨機率要問龍王', '紫外線：后羿等級'])}`;
    // man of the match
    const T0 = W || a; const M = bestOf(T0), what = [M.sHR && `${M.sHR} 發全壘打`, M.sH && `${M.sH} 支安打`, M.sRBI && `${M.sRBI} 分打點`, M.sK && `${M.sK} 次三振`, M.sKO && `打趴 ${M.sKO} 人`].filter(Boolean).slice(0, 3).join('、');
    const cv = $('.nwPic'), g = cv.getContext('2d'); g.fillStyle = '#e8d9ae'; g.fillRect(0, 0, 300, 300); try { g.save(); g.translate(150, 165); for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); g.fillStyle = i % 2 ? 'rgba(29,16,32,.13)' : 'rgba(29,16,32,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(300, -40); g.lineTo(300, 40); g.fill(); } g.restore(); g.drawImage(this.portraitCanvas(M.hero), -14, -8, 328, 328); const im = g.getImageData(0, 0, 300, 300), D = im.data; for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) { const o = (y * 300 + x) * 4, v = (D[o] * 0.35 + D[o + 1] * 0.5 + D[o + 2] * 0.15) / 255, u = ((x + y) % 5 - 2) / 5, w = ((x - y + 300) % 5 - 2) / 5, dot = Math.hypot(u, w) * 1.150, k = v > 0.9 ? 0 : v < 0.24 ? 1 : dot < (1 - v) * 0.74 ? 0.78 : 0; D[o] = 29 + (236 - 29) * (1 - k); D[o + 1] = 16 + (224 - 16) * (1 - k); D[o + 2] = 32 + (190 - 32) * (1 - k); } g.putImageData(im, 0, 0); } catch (e) { } // coarse newsprint screen
    $('.nwBody figcaption').textContent = `本場最佳球員 ${M.hero.name}（${pick(['千里眼', '順風耳', '荷米斯快遞', '路過的烏鴉'])} 攝）`;
    const GN = { dog: '野狗叼球', mole: '地鼠偷球', cows: '牛群衝場', banana: '有人踩到香蕉皮', bird: '鴿子被球打中', ufo: '飛碟來抓球', melon: '投手丟出西瓜', bun: '投手丟出肉包', bomb: '投手丟出炸彈', chicken: '投手丟出一隻雞', clock: '投手丟出鬧鐘', brawl: '兩隊大亂鬥', argue: '打者抗議', poop: '鳥糞從天而降', slippers: '看台丟拖鞋', board: '計分板被打壞', geyser: '水管爆炸', bonk: '野手互撞', batfly: '球棒脫手', blimp: '飛船被打中', umpHit: '主審被球打到', invader: '觀眾闖進場', duel: '壘上對毆', headshot: '傳球打到頭', log: '替身術', legs: '壘包長腳逃走', fart: '捕手放屁', phone: '投手的媽媽來電', snowball: '滾地球變雪球', fishslip: '有人踩到魚', ...TRIXNAME, ...Object.fromEntries(Object.values(GX).map(q => [q.k, q.name])) }, lg = Object.entries(Object.assign({}, GAG.log, TRIX.log)).filter(([k]) => GN[k]).sort((x, y) => y[1] - x[1]), n = lg.reduce((q, [, v]) => q + v, 0);
    $('.nwText').innerHTML = `<b>${M.hero.name}</b>昨天${what ? `繳出 ${what}的成績` : '從頭到尾都站得很帥'}，賽後表示：「${pick(['我只是想早點下班', '剛好球自己撞過來', '這都要感謝我的早餐', '下一題', '其實我看不懂規則', '我媽有來看'])}。」` + (n ? `比賽因為${lg.slice(0, 2).map(([k]) => GN[k]).join('和')}等狀況中斷 ${n} 次，主審說他「已經習慣了」。` : '整場比賽居然沒有動物闖入，球迷紛紛要求退票。') + (L ? `${L.meta.name}總教練拒絕受訪，並把記者的椅子拿走了。` : '');
    const N = Math.max(G.innings, G.inning); let t = '<table><tr><th></th>' + Array.from({ length: N }, (_, i) => `<th>${i + 1}</th>`).join('') + '<th>分</th><th>安</th><th>失</th></tr>';
    for (const T of G.teams) t += `<tr><th style="color:${T.meta.color}">${T.meta.short}</th>` + Array.from({ length: N }, (_, i) => `<td>${T.line[i] === undefined ? (i < G.inning ? 'x' : '') : T.line[i]}</td>`).join('') + `<td><b>${T.runs}</b></td><td>${T.hits}</td><td>${T.errors}</td></tr>`;
    $('#scrOver .ov-line').innerHTML = t + '</table>'; REC.add(G); $('.bxT').innerHTML = REC.box(G); $('.nwBox2').open = false; { const s = REC.team(), k = REC.streak(), el = $('.nwRec'); el.textContent = s ? `你的戰績　${s}${k ? `（${k}）` : ''}${G.net ? `\n${REC.net()}` : ''}` : ''; el.hidden = !s; }
    $('.nwHurt').innerHTML = '<b>送醫名單</b>' + (G.koLog.length ? G.koLog.join('、') + `，共 ${G.koLog.length} 位。均無大礙，只是臉腫了。` : '今天沒有人被打飛，醫護室免費供應茶水。');
    $('.nwAd').innerHTML = pick(['<b>蟠桃大特價</b>三千年一熟，今天剛好熟。買一送長生不老。', '<b>避雷針</b>宙斯牌。被雷打到雙倍奉還。', '<b>徵捕手</b>不怕痛、會相撲者佳。供膳宿、附熊。', '<b>龍宮旅行社</b>三天兩夜。回來時請自備假牙。', '<b>尋鎚啟事</b>拾獲者請勿嘗試拿起。索爾 敬上', '<b>豆腐吃到飽</b>牛魔王推薦。本店不賣牛肉。', '<b>縫衣針出租</b>可當劍、可當球棒。一寸法師針線行']);
    ROOM.result(); setTimeout(() => this.show('scrOver'), 1200);
  },
};
