// ===== tour.js : 神遊旅行社, where you pick the ball park, and the boarding pass that gets you there =====
const TOUR = {
  list: ['union', 'ryugu', 'meikai', 'kaen', 'tenku', 'yoichi'], pick: null, busy: false,
  // fare: the sticker on the card; what: what happens there; pass: [class, seat, meal, remark]; say: how the commentator puts it
  info: {
    union: { fare: '走路就到', what: '普通的草皮、普通的天空\n怪事照樣會發生', pass: ['散步', '門口第一排', '自己帶便當', '記得帶水'], say: '今天在神仙聯合球場比賽，天氣晴朗，暫時沒有怪事。' },
    ryugu: { fare: '自備氧氣', what: '球會浮，還會被泡泡帶走\n大蛤蜊看到球就吞', pass: ['潛水艙', '泡泡三號', '海帶湯', '請憋氣到落地'], say: '今天在龍宮海底球場比賽。球會浮，小心大泡泡，還有看到球就吞的大蛤蜊！' },
    meikai: { fare: '只賣單程票', what: '地上會伸手抓腳\n三頭犬會進場搶球', pass: ['靈柩艙', '棺材靠窗', '孟婆湯', '行李用不到了'], say: '今天在冥府大球場比賽。腳邊有手請小心，三頭犬會進場搶球！' },
    kaen: { fare: '一年四季夏天', what: '火山口把球噴上天\n芭蕉扇一搧球就轉彎', pass: ['烤箱艙', '靠引擎', '麻辣鍋', '嚴禁攜帶冰棒'], say: '今天在火焰山球場比賽。火山口會噴球，鐵扇公主心情不好就搧一下！' },
    tenku: { fare: '摔下去不賠', what: '彈簧雲、會漏球的雲洞\n球會從天上掉回來', pass: ['翅膀艙', '機翼上面', '蟠桃一顆', '降落請自理'], say: '今天在雲上天宮球場比賽。球掉在彈簧雲上不算落地，掉進雲洞會從天上掉回來！' },
    yoichi: { fare: '先吃飽再打', what: '鞭炮、辦桌、夾娃娃機\n三太子會拉你跳舞', pass: ['機車後座', '老闆旁邊', '大腸包小腸', '安全帽要戴'], say: '今天在廟口夜市球場比賽。鞭炮小心腳邊，球打進辦桌會被當成貢丸！' },
  },
  init() {
    try { const q = localStorage.getItem('hb_park'); if (q === 'any' || PARKS[q]) this.pick = q; } catch (e) { } if (!this.pick) this.pick = 'union';
    $('#trips').innerHTML = this.list.map((id, i) => { const d = PARKS[id], o = this.info[id]; return `<button class="trip" data-p="${id}" style="--r:${[-1.6, 1.3, 0.9, -1.2, -0.7, 1.7][i]}deg"><img alt="" src="${PARKPIC[id]}"><b class="trN">${PT(d.short)}</b><span class="trW">${o.what.replace('\n', '<br>')}</span><i class="trF">${o.fare}</i><i class="trS">就去這！</i><i class="trV" hidden>贏過</i></button>`; }).join('');
    document.querySelectorAll('.trip').forEach(b => b.onclick = () => this.choose(b.dataset.p, b)); $('#tripAny').onclick = e => this.choose('any', e.currentTarget);
    $('#btnPark').onclick = () => { SFX.init(); SFX.click(); this.open(); }; $('#tourBack').onclick = () => { if (!this.busy) { SFX.click(); UI.show(UI.form); } }; this.sheet();
  },
  open() { this.busy = false; const w = REC.load().pk || {}; document.querySelectorAll('.trip').forEach(b => { b.classList.remove('hit'); b.classList.toggle('on', b.dataset.p === this.pick); const v = b.querySelector('.trV'), n = (w[b.dataset.p] || [0])[0]; v.hidden = !n; v.textContent = n > 1 ? `贏 ${n} 場` : '贏過'; }); $('#tripAny').classList.toggle('on', this.pick === 'any'); UI.show('scrPark'); $('.tour').scrollTop = 0; },
  choose(id, el) { if (this.busy) return; this.busy = true; this.pick = id; try { localStorage.setItem('hb_park', id); } catch (e) { } document.querySelectorAll('.trip').forEach(b => b.classList.toggle('on', b === el)); $('#tripAny').classList.toggle('on', id === 'any'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); SFX.punch(); this.sheet(); if (UI.form === 'scrNet' && ROOM.host && ROOM.set) ROOM.change({ park: id }); setTimeout(() => { this.busy = false; if (!$('#scrPark').hidden) UI.show(UI.form); }, 620); },
  // the line on the entry form
  sheet() { const any = this.pick === 'any', d = PARKS[this.pick]; $('#btnPark').innerHTML = `<span class="pkPic"${any ? '' : ` style="background-image:url(${PARKPIC[this.pick]})"`}>${any ? '？' : ''}</span><span class="pkN">${any ? '閉著眼睛選' : d.short}<small>${any ? '飛到哪算哪' : d.tag}</small></span><span class="pkGo">換一座</span>`; },
  // before the first pitch: if it is another park than the one you see, there is a flight to catch
  go(then, to) { // to: somebody else has settled it already
    let id = to || this.pick; if (id === 'any') { const L = this.list.filter(q => q !== PARK.id); id = L[Math.floor(Math.random() * L.length)]; } if (!PARKS[id]) id = 'union'; this.said = id; if (id === PARK.id) { then(); return; }
    const d = PARKS[id], o = this.info[id], [cls, seat, meal, note] = o.pass, el = $('#flight'); $('#flight .fpTo').innerHTML = PT(d.short); $('#flight .fpPic').src = PARKPIC[id]; $('#flight .fpInfo').innerHTML = [['艙等', cls], ['座位', seat], ['餐點', meal]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('#flight .fpNote').textContent = note;
    el.hidden = false; el.classList.remove('off'); void el.offsetWidth; SFX.whoosh(0.8); MUSIC.stop(); const t0 = performance.now();
    setTimeout(() => { try { PARK.load(id); } catch (e) { console.error('park: ' + (e && e.stack || e)); PARK.id = null; PARK.load('union'); } then(); SFX.punch(); el.classList.add('stamp'); setTimeout(() => { el.classList.add('off'); setTimeout(() => { el.hidden = true; el.classList.remove('stamp', 'off'); }, 420); }, Math.max(750, 1500 - (performance.now() - t0))); }, 560); // the card is on the screen before the building starts
  },
};
