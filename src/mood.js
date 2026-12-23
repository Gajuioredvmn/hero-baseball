// ===== mood.js : which face goes with what is happening, and the temper of every hero =====
// focus: waiting for the pitch or about to throw   effort: the swing, the release, a throw or a dive   out: struck out or put out   tic: a habit he falls into when nothing is going on
const MOOD = {
  houyi: { focus: 'c k a f', effort: 'a a a t', run: 'a a a f', win: 'k c q r', out: 'c c s s', hurt: 't t a t', tic: 'l l f p', cast: 'F F a f', proud: 'c c u r' },
  fujin: { focus: 'W W a V', effort: 'W W a O', run: 'h h u V', win: 's s u V', out: 'd d s p', hurt: 'x x s J', tic: 'C C u l', cast: 'W W a V vein', proud: 'h h u V' },
  kintaro: { focus: 'k k a t', effort: 't t a t ink', run: 'a a a u blush', win: 'h h u o blush', out: 'c c s b tears', hurt: 't t s b drop', tic: 'c c n d snot', cast: 'F F a t blush', proud: 'h h u g blush' },
  bajie: { focus: 'l l u d', effort: 't t a t sweat', run: 't t s l sweat', win: 'h h u o blush', out: 'd d s w sweat', hurt: 'w w s b drop', tic: 'H H u d', cast: 'W W a t sweat', proud: 'l l u d blush' },
  nezha: { focus: 'o o a r', effort: 'F F a O', run: 'k k a g', win: 'h c u l', out: 't t s b tears', hurt: 'w w a O vein', tic: 'k c q l', cast: 'F F a V', proud: 'c c a g' },
  susanoo: { focus: 'c c a f', effort: 'G G a f dark', run: 'a a a f', win: 'c c n r', out: 'd d s f gloom', hurt: 'a a a t scar', tic: 'z z a f', cast: 'G G a f dark', proud: 'c c a r' },
  tengu: { focus: 'z z q r', effort: 'a a a V', run: 'z z u r', win: 'h h u o', out: 'd d s p gloom', hurt: 'w w u J', tic: 'c c u r', cast: 'a a a V ink', proud: 'l l u r' },
  wujing: { focus: 'k k f f', effort: 'a a a t', run: 'k k f f', win: 'c c s m drop', out: 'd d s f', hurt: 'c c f f sweat', tic: 'c c s f', cast: 'G G f f dark', proud: 'c c n m blush' },
  wukong: { focus: 'L L q r', effort: 'h h a G', run: 'k k u g', win: 'h c q l', out: 'R R s w blush', hurt: 'x x u t', tic: 'R R u p', cast: 'S S a G', proud: 'l l q r' },
  kitsune: { focus: 'k c u m', effort: 'a a a V', run: 'k k u v blush', win: 'c c u m blush', out: 'W W a V vein', hurt: 'g g s v drop', tic: 'k c u c blush', cast: 'H H u c blush', proud: 'l l u r' },
  issun: { focus: 'o o a O', effort: 't t a O', run: 'h h a o', win: 'S S u o', out: 'c c s b tears', hurt: 'w w s b drop', tic: 'h h a g', cast: 'S S a O', proud: 'c c a g' },
  urashima: { focus: 'k k n m', effort: 'a a a f', run: 'h h n m', win: 'h h u o', out: 'd d s w', hurt: 'c c s w sweat', tic: 'c c n d snot', cast: 'w w u J', proud: 'h h u m blush' },
  zeus: { focus: 'G G a f', effort: 'G G a O dark', run: 'c c a f', win: 'l l u r', out: 'W W a t vein', hurt: 'w w a J', tic: 'k c q r', cast: 'G G a V dark', proud: 'c c a r' },
  loki: { focus: 'z z q g', effort: 'h h a B', run: 'C C u l', win: 'h h q l', out: 'R R u p sweat', hurt: 'x x n l', tic: 'L L q r', cast: 'G G q V dark', proud: 'k c q l' },
  hades: { focus: 'G G f f', effort: 'G G a f dark', run: 'l l f f', win: 'l l q r', out: 'l l s f gloom', hurt: 'd d f f', tic: 'c c s J', cast: 'G G a r dark', proud: 'l l q r' },
  heracles: { focus: 'a a a t', effort: 't t a t vein', run: 'k k u g shine', win: 'h h u g shine', out: 't t s b tears', hurt: 'a a a r scar', tic: 'c c u p', cast: 'F F a t vein', proud: 'k c u g shine' },
  hermes: { focus: 'o o u m', effort: 'a a a t', run: 'k k a t sweat', win: 'h h u o', out: 'D D s w sweat', hurt: 'w w s J sweat', tic: 'D D f f', cast: 'S S q l', proud: 'k c q g' },
  athena: { focus: 'a a a f', effort: 'a a a t', run: 'k k f f', win: 'c c u m', out: 'w w s p sweat', hurt: 'z z a t', tic: 'U U f p', cast: 'z z q r shine', proud: 'c c f r' },
  achilles: { focus: 'a a a t', effort: 'F F a O', run: 'a a a O', win: 'F F a V', out: 'w w s t sweat', hurt: 'a a a g', tic: 'D D s w sweat', cast: 'F F a V vein', proud: 'a a a g' },
  odin: { focus: 'k G a f', effort: 'k G a t', run: 'k k n m', win: 'k c n m', out: 'k c s f', hurt: 'k w u J', tic: 'k l q r', cast: 'k G a f dark', proud: 'k c a r' },
  apollo: { focus: 'k k u m shine', effort: 'a a a f shine', run: 'c c u m shine', win: 'k c u g shine', out: 'w w s J', hurt: 't t s b tears', tic: 'c c u m blush', cast: 'S S u o shine', proud: 'l l u r shine' },
  medusa: { focus: 'z z f f', effort: 'G G a f', run: 'z z u r', win: 'l l u r', out: 'W W a t vein', hurt: 'g g s w blush', tic: 'L L f f', cast: 'G G a r dark', proud: 'z z q r' },
  thor: { focus: 'a a a t', effort: 'G G a O vein', run: 'a a a O', win: 'h h u o blush', out: 'W W a O vein', hurt: 't t a t vein', tic: 'c c u J blush', cast: 'G G a O dark', proud: 'h h a g' },
  chronos: { focus: 'c c n f', effort: 'o o u O', run: 't t s w sweat', win: 'h h s m', out: 'c c s d snot', hurt: 't t s b drop', tic: 'c c n d snot', cast: 'G G u r dark', proud: 'h h n m' },
};
const FACES = { shock: 'w w u J', scared: 'w w s b sweat', gloom: 'd d s s gloom', dizzy: 's s s w', ko: 'x x n d', cry: 't t s b tears', nap: 'c c n d snot', soot: 'd d n p soot', stone: 'w w u J', love: 'H H u c blush', rage: 'W W a t vein', laugh: 'h h u o', smug: 'l l q r', star: 'S S u o', what: 'R L q p', no: 'z z f f', yuck: 't t s l', glad: 'h h u g', chew: 'c c u u blush', cold: 'w w s z', hot: 'l l s l sweat', money: '$ $ u g', old: 'c c s w' };
// what he has to say for himself. out: struck out   hit: got on base   hurt: a pitch in the ribs   err: dropped it   k: struck somebody out (pitchers)
const VOICE = {
  houyi: { out: ['……風向變了', '這箭射偏了'], hit: ['正中靶心', '百發百中'], hurt: ['好箭法……痛'], err: ['手指滑了'], k: ['下一個太陽', '射中了'], p: 'still' },
  fujin: { out: ['咦？沒風？', '袋子破了嗎'], hit: ['順風順水！', '吹過去囉！'], hurt: ['氣都漏光了'], err: ['被風吹走了'], k: ['被吹跑了吧！', '涼不涼快？'], p: 'laugh' },
  kintaro: { out: ['熊～對不起', '嗚……肚子餓'], hit: ['嘿咻！！', '熊你看到沒！'], hurt: ['不痛！……痛！'], err: ['手太胖了'], p: 'cry' },
  bajie: { out: ['沒吃飽啦……', '好累……'], hit: ['今晚加菜！', '哎，還要跑喔'], hurt: ['我的五花肉！'], err: ['我在想晚餐'], p: 'cry' },
  nezha: { out: ['再一次！再一次！', '哇啊啊啊不算！'], hit: ['小爺厲害吧！', '追不到我～'], hurt: ['你死定了！！'], err: ['六隻手都沒接到'], p: 'cry' },
  susanoo: { out: ['斬……斬空了', '劍，鈍了'], hit: ['一刀兩斷', '斬！'], hurt: ['這點傷算什麼'], err: ['不該用手接'], p: 'still' },
  tengu: { out: ['鼻子擋到視線', '哼，讓你一次'], hit: ['鼻子又長了～', '跪下叫師父'], hurt: ['我的鼻子！！'], err: ['扇子礙事'], p: 'shock' },
  wujing: { out: ['大師兄，抱歉', '……'], hit: ['二師兄你看！', '師父有看到嗎'], hurt: ['……有點痛'], err: ['是我不好'], p: 'still' },
  wukong: { out: ['妖怪！換你！', '俺眼睛進沙'], hit: ['吃俺老孫一棒！', '嘻嘻嘻'], hurt: ['敢打俺老孫！'], err: ['香蕉太滑'], p: 'smug' },
  kitsune: { out: ['討厭啦！！', '你不愛我了？'], hit: ['被我迷住了？', '呵呵～'], hurt: ['打女生！？'], err: ['指甲斷了啦'], p: 'shock' },
  issun: { out: ['球比我還大……', '嗚嗚嗚'], hit: ['小人物大力氣！', '針也能打球！'], hurt: ['要、要扁了'], err: ['被球壓扁了'], p: 'cry' },
  urashima: { out: ['我是不是老了', '烏龜都比我快'], hit: ['好懷念的感覺', '回龍宮炫耀'], hurt: ['我的老腰……'], err: ['手抖了一下'], p: 'dizzy' },
  zeus: { out: ['放肆！！', '誰准你三振我'], hit: ['天罰', '跪下'], hurt: ['你竟敢打神王'], err: ['是球的錯'], k: ['凡人，退下', '五雷轟頂'], p: 'angry' },
  loki: { out: ['這是計畫……', '咦，被騙了？'], hit: ['驚喜！', '騙到你了～'], hurt: ['假的，不痛…痛'], err: ['我是故意的'], k: ['猜錯囉～', '哪顆是真的呢'], p: 'smug' },
  hades: { out: ['……我記住你了', '你，下禮拜來'], hit: ['歡迎來到地獄', '……呵'], hurt: ['……'], err: ['手太冰了'], p: 'still' },
  heracles: { out: ['第十四項失敗', '肌肉在哭泣'], hit: ['看我二頭肌！', '太輕了！'], hurt: ['蚊子咬的吧？'], err: ['捏太大力了'], p: 'cry' },
  hermes: { out: ['這件退貨……', '客訴要來了'], hit: ['快遞送達！', '準時到貨'], hurt: ['包裹破損！'], err: ['寄錯地址了'], p: 'shock' },
  athena: { out: ['計算錯誤？！', '重新計算……'], hit: ['都在計算之中', '戰術成功'], hurt: ['神盾忘在家裡'], err: ['誤差 0.1 秒'], p: 'still' },
  achilles: { out: ['腳跟在癢……', '這不可能！'], hit: ['誰能擋我！', '戰無不勝！'], hurt: ['不是腳跟就好'], err: ['護具卡住了'], p: 'angry' },
  odin: { out: ['另一眼沒看到', '這也是命運'], hit: ['預言說得沒錯', '早就看見了'], hurt: ['烏鴉怎麼沒講'], err: ['差一隻眼'], p: 'still' },
  apollo: { out: ['太陽太刺眼了', '不！我的形象！'], hit: ['我連背影都帥', '別太崇拜我'], hurt: ['不要打臉！！'], err: ['頭髮擋到了'], p: 'shock' },
  medusa: { out: ['看著我再說！', '全部變石頭！'], hit: ['看我的眼睛', '石化了？'], hurt: ['蛇都嚇暈了'], err: ['蛇在搶球'], p: 'angry' },
  thor: { out: ['鎚子比較好用', '吼！！！'], hit: ['轟隆！！', '哈哈哈哈！'], hurt: ['打雷了？'], err: ['鎚子還在手上'], p: 'angry' },
  chronos: { out: ['時間暫停！……', '呼嚕……嗯？'], hit: ['慢慢來，不急', '一分不差'], hurt: ['倒帶……倒帶'], err: ['睡著了一下'], p: 'dizzy' },
};
const lookOf = (id, k) => (MOOD[id] || {})[k] || FACES[k] || k;
// a close-up with something to say: kind is a row of VOICE
function react(pl, kind, o = {}) {
  if (!G || !pl || pl.ko || !VOICE[pl.hero.id] || (G.autoAll && !MAIN.auto) || G.scene || G.cut || FLD.throwSel || (STAGE.panels.length && !o.force)) return false; const V = VOICE[pl.hero.id], l = V[kind]; if (!l) return false; const B = G.batter, good = kind === 'hit' || kind === 'k', hue = pl.side === 0 ? ['#e5301f', '#ff8a3a', '#ffd21c'] : ['#1f56e0', '#4f9bff', '#cfe4ff'];
  STAGE.panel(pl, Object.assign({ face: good ? 'win' : kind === 'err' ? 'scared' : kind, pose: good ? (rand() < 0.5 ? 'win' : 'smug') : kind === 'hurt' ? 'hurt' : kind === 'err' ? 'shock' : V.p || 'cry', text: l[Math.floor(rand() * l.length)], sec: 1.7, side: B && B.hero.bats === 'L' ? -1 : 1, top: 0.52, back: good ? ['burst', hue] : kind === 'hurt' ? ['lines', ['#e5301f', '#ffffff', '#ffd21c']] : ['stripes', ['#3b4a78', '#4d5e92', '#5f71a8']] }, o)); return true;
}
// put a face on somebody for a while; k is one of his own moods, a common face, or a face written out
function setFace(pl, k, sec = 1.2) { if (!pl || !pl.hero) return; const M = MOOD[pl.hero.id] || {}; pl.faceX = M[k] || FACES[k] || k; pl.faceT = sec; }
function moodOf(pl, dt) {
  if (pl.faceT > 0) { pl.faceT -= dt; if (!pl.ko || pl.faceKO) return pl.faceX; }
  const M = MOOD[pl.hero.id], a = pl.anim.k, ph = G ? G.phase : ''; if (!M) return null;
  if (pl.ko) return FACES.ko; if (pl.petrify > 0) return FACES.stone; if (pl.sootT > 0) return FACES.soot; if (pl.cry > 0) return FACES.cry; if (pl.dizzy > 0) return FACES.dizzy; if (pl.stun > 0 || a === 'hurt' || a === 'slip') return M.hurt; if (pl.nap) return FACES.nap;
  if (G && G.phase === 'play' && FLD.ball.hr && pl.side !== G.bat.side) return pl.fpos === 'P' ? FACES.gloom : FACES.shock; // there it goes
  switch (a) {
    case 'swing': return pl.anim.t < (pl.anim.dur || 0.36) * 1.6 ? M.effort : M.run;
    case 'pitch': return pl.anim.t < (pl.anim.dur || 1) * 0.5 ? M.focus : M.effort;
    case 'throw': case 'dive': case 'jump': return M.effort;
    case 'run': case 'slide': return M.run;
    case 'sad': case 'kneel': return M.out;
    case 'cheer': case 'fist': case 'trot': case 'toss': return M.win;
    case 'catch': return pl.hasBall ? M.proud : M.focus;
    case 'bat': if (ph === 'windup' || ph === 'flight' || ph === 'aim' || (ph === 'pre' && saw(pl.animT + 1, 5) > 0.55)) return M.focus; break;
    case 'ready': case 'squat': case 'sumo': if (ph === 'flight') return M.focus; break;
  }
  // nothing going on: he blinks, and now and then he does that thing he does
  const q = pl.idle || (pl.idle = { b: rrange(1, 4), c: rrange(3, 9), k: 0, u: 0 }); q.b -= dt; q.c -= dt; if (q.u > 0) { q.u -= dt; return q.k; }
  if (q.c < 0) { q.c = rrange(6, 12); q.k = M.tic; q.u = rrange(1.1, 2); return q.k; }
  if (q.b < 0) { q.b = rrange(1.4, 4.6); q.k = 'c c k k'; q.u = 0.12; return q.k; }
  return null;
}
// bruises stay on for the rest of the game
function bruised(pl, ex) { const h = pl.hp / pl.maxHp; if (pl.hero.id === 'ump') return ex; const add = h < 0.34 ? ' shiner scar aid' : h < 0.67 ? ' aid' : ''; return add ? (ex || 'k k k k') + add : ex; }
// what trails behind each of them when they run: [particles a second, colour, second colour, size, kind]
const RUNFX = {
  nezha: [46, [1, 0.45, 0.1], [1, 0.85, 0.3], 0.3, 'fire'], fujin: [26, [0.75, 1, 0.86], [1, 1, 1], 0.16, 'swirl'], hades: [30, [0.42, 0.2, 0.7], [0.2, 0.1, 0.3], 0.5, 'smoke'], hermes: [16, [1, 1, 1], [0.86, 0.94, 1], 0.1, 'leaf'], tengu: [16, [0.12, 0.1, 0.15], [0.3, 0.26, 0.34], 0.12, 'leaf'], kitsune: [18, [1, 0.62, 0.78], [1, 0.86, 0.92], 0.09, 'leaf'],
  apollo: [22, [1, 0.9, 0.4], [1, 1, 0.85], 0.1, 'spark'], zeus: [16, [0.7, 0.85, 1], [1, 1, 0.8], 0.09, 'spark'], thor: [16, [0.55, 0.78, 1], [1, 1, 1], 0.1, 'spark'], loki: [22, [0.35, 0.8, 0.42], [0.15, 0.4, 0.2], 0.4, 'smoke'], chronos: [20, [1, 0.86, 0.45], [1, 1, 0.8], 0.06, 'leaf'], medusa: [14, [0.5, 0.95, 0.55], [0.8, 1, 0.8], 0.1, 'swirl'],
  achilles: [20, [1, 0.35, 0.12], [1, 0.75, 0.3], 0.24, 'fire'], susanoo: [18, [0.75, 0.86, 1], [1, 1, 1], 0.09, 'swirl'], urashima: [12, [0.62, 0.88, 1], [1, 1, 1], 0.1, 'bubble'], bajie: [14, [0.62, 0.86, 1], [0.8, 0.94, 1], 0.07, 'sweat'],
};
function runFx(p, v, dt) {
  const F = RUNFX[p.hero.id]; if (!F || v < 3) return; const s = (p.sprite.scale || 1) * (p.sprite.vis || 1); p._rf = (p._rf || 0) + dt * F[0] * Math.min(1.3, v / 8); let n = 0;
  while (p._rf >= 1 && n++ < 3) { p._rf -= 1; const k = rand(), c = [0, 1, 2].map(i => F[1][i] + (F[2][i] - F[1][i]) * k), bx = -Math.sin(p.yaw), bz = -Math.cos(p.yaw), o = { x: p.pos[0] + bx * 0.25 * s + gauss() * 0.16 * s, z: p.pos[2] + bz * 0.25 * s + gauss() * 0.16 * s, r: c[0], g: c[1], b: c[2], size: F[3] * rrange(0.7, 1.3) * s };
    switch (F[4]) {
      case 'fire': FX.emit(Object.assign(o, { y: p.lift + 0.1 * s, vx: bx * 1.5, vz: bz * 1.5, vy: rrange(0.4, 1.4), life: rrange(0.25, 0.5), a: 0.85, soft: true })); break;
      case 'smoke': FX.emit(Object.assign(o, { y: p.lift + rrange(0.1, 0.7) * s, vy: 0.3, life: rrange(0.5, 0.9), a: 0.55, soft: true, dust: true, fa: true, grow: 0.6 })); break;
      case 'swirl': { const a = R.time * 14 + k * 6; FX.emit(Object.assign(o, { x: p.pos[0] + Math.cos(a) * 0.45 * s, z: p.pos[2] + Math.sin(a) * 0.45 * s, y: p.lift + rrange(0.05, 0.8) * s, vx: -Math.sin(a) * 1.6, vz: Math.cos(a) * 1.6, vy: 0.3, life: 0.4, a: 0.8, soft: true })); break; }
      case 'leaf': FX.emit(Object.assign(o, { y: p.lift + rrange(0.3, 1.1) * s, vx: bx * 1.2 + gauss() * 0.7, vz: bz * 1.2 + gauss() * 0.7, vy: rrange(0, 1), life: rrange(0.7, 1.2), grav: 1.6, drag: 1.4 })); break;
      case 'spark': FX.emit(Object.assign(o, { y: p.lift + rrange(0.2, 1.3) * s, vx: gauss() * 0.6, vz: gauss() * 0.6, vy: rrange(0, 0.6), life: rrange(0.3, 0.6) })); break;
      case 'bubble': FX.emit(Object.assign(o, { y: p.lift + rrange(0.4, 1.2) * s, vx: gauss() * 0.4, vz: gauss() * 0.4, vy: rrange(0.5, 1.2), life: rrange(0.6, 1.1), a: 0.8 })); break;
      case 'sweat': FX.emit(Object.assign(o, { y: p.lift + rrange(1.0, 1.4) * s, vx: gauss() * 1.4, vz: gauss() * 1.4, vy: rrange(1, 2.4), life: rrange(0.4, 0.7), grav: 9 })); break;
    } }
}
