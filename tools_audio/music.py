"""All the game's tunes. python3 music.py [name ...]"""
from sing import *
def drums(M, st, bars, pat, fills=(), v=1.0, sw=None):
    S = {}
    def hit(k, t, g=1.0):
        if k not in S: S[k] = {'K': kick, 'S': snare, 'h': hat, 'o': lambda: hat(1), 'C': crash, 'T': lambda: tom(190), 't': lambda: tom(140), 'l': lambda: tom(98), 'O': taiko, 'c': claps}[k]()
        M.add('drums' if k not in 'cO' else 'perc', t, S[k] * g * v, {'h': 0.25, 'o': 0.25, 'C': -0.3, 'T': -0.35, 't': 0.1, 'l': 0.45}.get(k, 0))
    for b in range(bars):
        p = dict(fills).get(b, pat(b) if callable(pat) else pat)
        for lane in p.split('/'):  # each lane: 16 sixteenths
            lane = lane.replace(' ', '')
            for i, c in enumerate(lane):
                if c != '.': hit(c.upper() if c.isupper() else c, (b * 16 + i) * st / 2, (1.0 if i % 4 == 0 else 0.82) * (0.7 if c == 'h' and i % 4 else 1))
    return hit
def play(M, bus, line, st, inst, tr=0, g=1.0, pan=0.0, at=0, leg=0.96):
    ns, n = notes(line)
    for i, m, d in ns: M.add(bus, (at + i) * st, inst(m + tr, d * st * leg), pan, g)
    return n
def comp_gtr(M, chords, st, pat, g=1.0, bus='gtr'):  # chords: one per bar or two ('C|E7'); pat: 8 chars per bar: x chug, X open, - hold, . rest
    for b, c in enumerate(chords):
        cs = c.split('|'); p = pat(b) if callable(pat) else pat; i = 0
        while i < 8:
            ch = p[i]
            if ch in '.-': i += 1; continue
            d = 1
            while i + d < 8 and p[i + d] == '-' and not (len(cs) > 1 and i + d == 4): d += 1
            r, q = chord(cs[int(i >= 4 and len(cs) > 1)]); r = r if r >= 40 else r + 12; ms = [r, r + 7, r + 12]
            for s in (-1, 1): M.add(bus, (b * 8 + i) * st + (0.004 if s > 0 else 0), gtr(ms, d * st * (0.55 if ch == 'x' else 0.95), 1, ch == 'x', s * 4), s * 0.85, g)
            i += d
def comp_bass(M, chords, st, pat='rrrrrrrr', g=1.0, inst=bass):
    for b, c in enumerate(chords):
        cs = c.split('|'); p = pat(b) if callable(pat) else pat; i = 0
        for i, ch in enumerate(p):
            if ch in '.-': continue
            r, q = chord(cs[int(i >= 4 and len(cs) > 1)]); r = r - 12 if r >= 43 else r; m = r + {'r': 0, 'o': 12, 'f': 7, 't': q[1], 'u': 12}[ch]; d = 1
            while i + d < 8 and p[i + d] == '-': d += 1
            M.add('bass', (b * 8 + i) * st, inst(m, d * st * 0.9), 0, g)
def arp(M, chords, st, g=0.5, pan=0.5, octv=24, pat=(0, 1, 2, 3, 2, 1, 2, 1)):
    for b, c in enumerate(chords):
        cs = c.split('|')
        for i in range(16):
            r, q = chord(cs[int(i >= 8 and len(cs) > 1)]); r = 48 + (r % 12); t = [r, r + q[1], r + q[2], r + 12]; M.add('chip', (b * 16 + i) * st / 2, chip(t[pat[i % 8]] + octv - 12, st / 2), pan if i % 2 else -pan, g)
def vox(M, items, st, k=18, g=1.0, shout=True):  # [(slot, note, slots, 'hanzi', 'n1 n2 ...' or single note)]
    line = []
    for s, nn, d, txt in items:
        py = pinyin(txt); nn = nn.split(); ns = [midi(nn[min(i, len(nn) - 1)]) for i in range(len(py))]
        for i, p in enumerate(py): line.append((s + i * d, ns[i], d, p))
    tot = max(s + d for s, _, d, _ in line) * st; y, P = crowd(line, tot, st, k, shout); return M, y / max(1e-9, np.sqrt((y ** 2).mean())) * 0.1 * g, P
def addvox(M, items, st, **o):
    _, y, P = vox(M, items, st, **o); a = int(P * SR); M.add('vox', -P % (M.n / SR), y, -0.12); M.add('vox', (0.011 - P) % (M.n / SR), y, 0.35, 0.7)
def finish(M, name, lv, rv, target=0.2, loop=True, br='96k'):
    B = M.b; print('   ', {k: round(float(20 * np.log10(np.sqrt((x ** 2).mean()) * lv.get(k, 1.0) + 1e-9)), 1) for k, x in B.items()}); mix = np.zeros((2, M.n)); sc = np.ones(M.n)
    for k, x in B.items(): mix += x * lv.get(k, 1.0)
    send = sum((B[k] * v for k, v in rv.items() if k in B), np.zeros((2, M.n))); mix += reverb(send, 1.5) * 0.5
    if loop: LOOPS.add(name)
    write(name, master(mix, target), br); return mix
ROCK = 'K.....K.K.......' '/....S.......S...' '/h.h.h.h.h.h.h.h.'
ROCK2 = 'K..KK...K.K.....' '/....S.......S..S' '/h.h.h.h.h.h.h.o.'
GAL = 'K.KKK.KKK.KKK.KK' '/....S.......S...' '/o...o...o...o...'
FILL = 'K...K...K...K...' '/S.SST.TTt.ttl.ll'
CR = lambda p: p + '/C...............'
LV = {'drums': 0.62, 'perc': 0.62, 'bass': 1.0, 'gtr': 0.56, 'brass': 1.25, 'lead': 1.5, 'chip': 1.1, 'vox': 1.6, 'xy': 1.0}
RV = {'drums': 0.12, 'perc': 0.35, 'brass': 0.4, 'lead': 0.32, 'chip': 0.25, 'vox': 0.55, 'gtr': 0.08, 'xy': 0.3}
def title():
    st = 60 / 172 / 2; ch = 'Em C D G|D Em C D B7 C D Bm Em C D Em Em|D'.split(); M = Mix(16 * 8 * st)
    mel = '''B4 - - E5 - F#5 G5 - | - F#5 E5 - - D5 E5 - | F#5 - - A5 - G5 F#5 - | D5 - - - - - D5 E5 | G5 - - F#5 - E5 B4 - | C5 - D5 - E5 - G5 - | A5 - - G5 - F#5 E5 D5 | D#5 - - - F#5 - B5 - |
    G5 - G5 - A5 - B5 - | A5 - F#5 - D5 - A5 - | B5 - - A5 - F#5 D5 - | E5 - - - - - E5 F#5 | G5 - - A5 - B5 C6 - | B5 - A5 - F#5 - A5 - | B5 - - - - - - - | - - D5 - E5 - F#5 -'''
    drums(M, st, 16, lambda b: CR(ROCK) if b in (0, 8) else (GAL if b >= 8 else ROCK), {7: FILL, 15: FILL}); comp_bass(M, ch, st, lambda b: 'rrrrrrrr' if b < 8 else 'rrorrror'); comp_gtr(M, ch, st, lambda b: 'X--X--X-' if b < 8 else 'xxXxxXX-')
    play(M, 'lead', mel, st, lead); play(M, 'brass', mel, st, brass, -12 if 0 else 0, 0.55, 0.3); arp(M, ch, st); addvox(M, [(8 * 14, 'B4', 2, '熱血'), (8 * 15, 'D5', 2, '開打')], st); finish(M, 'title', LV, RV)
def attE():
    st = 60 / 170 / 2; ch = 'Am F G C|E7 Am F G Am F G Em Am F G E E7 F G C Am Dm E7 Am Am'.split(); M = Mix(24 * 8 * st)
    mel = '''A4 - C5 - E5 - E5 D5 | C5 - A4 - - - A4 C5 | D5 - D5 - E5 D5 B4 - | C5 - - - B4 - G#4 - | A4 - C5 - E5 - E5 G5 | A5 - - G5 - E5 C5 - | D5 - E5 - G5 - E5 D5 | A4 - - - . . . . |
    A5 - A5 A5 - G5 F5 - | G5 - D5 - - - . . | G5 - G5 G5 - E5 D5 - | E5 - C5 - - - . . | F5 - F5 - G5 - A5 - | B5 - - A5 - G5 D5 - | E5 - - - G#5 - - - | B5 - - - - - . . |
    C5 - F5 - A5 - - G5 | - - G5 A5 B5 - D6 - | C6 - - B5 - G5 E5 - | A5 - - - - - E5 G5 | A5 - F5 - D5 - F5 A5 | G#5 - E5 - B5 - G#5 - | A5 - - - C6 - B5 - | A5 - - - - - . .'''
    drums(M, st, 24, lambda b: (CR(ROCK2) if b in (0, 8, 16) else GAL if b >= 16 else ROCK2) + ('/c...c...c.c.c...' if 8 <= b < 16 else '/O.......O.......'), {7: FILL + '/O...O...O...O...', 15: FILL, 23: FILL + '/c...c...c.c.c...'})
    comp_bass(M, ch, st, lambda b: 'rrrrrrrr' if b < 16 else 'rorororo'); comp_gtr(M, ch, st, lambda b: 'X--X--X-' if b < 8 else 'xxxXxxX-' if b < 16 else 'X--X--XX'); play(M, 'brass', mel, st, brass); play(M, 'lead', ' | '.join(mel.split('|')[16:]), st, lead, 0, 0.6, -0.2, 128); arp(M, ch[16:] , st, 0.0)
    addvox(M, [(8 * 7 + 4, 'A4', 2, '嘿嘿'), (8 * 9 + 4, 'D5', 2, '東方'), (8 * 11 + 4, 'C5', 2, '神將'), (8 * 15 + 2, 'E5', 2, '上啊上'), (8 * 23 + 4, 'A4', 2, '嘿嘿')], st); finish(M, 'E', LV, RV)
def attW():
    st = 60 / 160 / 2; ch = 'D A Bm G D A G A Bm G A F#m Bm G Em A G A F#m Bm G A D D|A'.split(); M = Mix(24 * 8 * st)
    mel = '''F#5 - - E5 D5 - A4 - | E5 - - - - - C#5 E5 | F#5 - - E5 D5 - B4 - | D5 - - - - - B4 D5 | F#5 - F#5 G5 A5 - F#5 - | E5 - C#5 - A4 - C#5 E5 | D5 - G5 - B5 - A5 G5 | A5 - - - . . . . |
    B4 D5 F#5 - F#5 - E5 D5 | E5 - D5 - B4 - . . | C#5 E5 A5 - A5 - G5 E5 | F#5 - - - - - . . | B5 - - A5 F#5 - D5 - | G5 - - F#5 D5 - B4 - | E5 - F#5 - G5 - B5 - | A5 - - - C#6 - A5 - |
    B5 - - A5 G5 - D5 - | C#6 - - B5 A5 - E5 - | A5 - F#5 - C#5 - F#5 A5 | B5 - - - - - D6 C#6 | B5 - G5 - D5 - G5 B5 | A5 - C#6 - E6 - C#6 - | D6 - - - - - - - | - - . . A4 - C#5 E5'''
    MARCH = 'K...K...K...K...' '/..S.S.SS..S.S.SS' '/....c.......c...'
    drums(M, st, 24, lambda b: CR(MARCH) if b in (0, 8) else CR(ROCK2) if b == 16 else MARCH if b < 16 else ROCK2, {7: FILL, 15: FILL, 23: FILL}); comp_bass(M, ch, st, lambda b: 'r-f-r-f-' if b < 8 else 'rrrrrrrr'); comp_gtr(M, ch, st, lambda b: 'X---X---' if b < 8 else 'xxXxxxX-' if b < 16 else 'X--X--X-')
    play(M, 'brass', mel, st, brass); play(M, 'brass', mel, st, brass, -12, 0.4, -0.4); play(M, 'lead', ' | '.join(mel.split('|')[16:]), st, lead, 0, 0.6, 0.2, 128)
    addvox(M, [(8 * 7 + 4, 'A4', 2, '嘿嘿'), (8 * 9 + 5, 'B4', 1.5, '西方'), (8 * 11 + 5, 'C#5', 1.5, '神祇'), (8 * 15, 'A4', 2, '打打打打'), (8 * 23, 'D5', 2, '必勝')], st); finish(M, 'W', LV, RV)
def defence():
    st = 60 / 166 / 2; ch = 'Cm Cm Ab Bb Cm Cm Ab G Fm Gm Ab Bb Fm G Cm G'.split(); M = Mix(16 * 8 * st)
    mel = '''C5 . C5 . Eb5 . C5 F5 | . Eb5 . C5 . G4 Bb4 . | C5 . C5 . Eb5 . Ab5 . | G5 . F5 . D5 . Bb4 . | C5 . C5 . Eb5 . C5 F5 | . G5 . F5 . Eb5 C5 . | Eb5 - - C5 - - Ab4 - | B4 - - D5 - - G5 - |
    Ab5 - - G5 F5 - C5 - | Bb5 - - Ab5 G5 - D5 - | C6 - - Bb5 Ab5 - Eb5 - | D6 - - C6 Bb5 - F5 - | Ab5 - F5 - C5 - F5 Ab5 | G5 - D5 - B4 - D5 G5 | C6 - - - - - G5 - | B5 - - - D5 - G5 -'''
    drums(M, st, 16, lambda b: CR(ROCK2) if b in (0, 8) else ROCK2 if b < 8 else GAL, {7: FILL, 15: FILL}); comp_bass(M, ch, st, lambda b: 'rrorrror'); comp_gtr(M, ch, st, lambda b: 'xxXxxXxx' if b < 8 else 'X--X--X-'); play(M, 'lead', mel, st, lead); play(M, 'brass', ' | '.join(mel.split('|')[8:]), st, brass, -12, 0.55, 0.3, 64); arp(M, ch, st, 0.7); finish(M, 'def', LV, RV)
def clutch():
    st = 60 / 184 / 2; ch = 'Am Am F F Dm Dm E E7'.split(); M = Mix(8 * 8 * st)
    mel = 'A4 A4 . A4 . A4 C5 . | E5 - D5 - C5 - B4 - | A4 A4 . A4 . C5 F5 . | E5 - C5 - A4 - C5 - | D5 D5 . D5 . F5 A5 . | G5 - F5 - E5 - D5 - | E5 - G#5 - B5 - D6 - | E6 - - - - - . .'
    P = 'K...K...K...K.K.' '/....S.......S.SS' '/O...O...O...O...' '/c...c...c.c.c...'
    drums(M, st, 8, lambda b: CR(P) if b in (0, 4) else P, {7: FILL + '/O.O.O.O.O.O.O.O.'}); comp_bass(M, ch, st); comp_gtr(M, ch, st, 'xxXxxXX-'); play(M, 'brass', mel, st, brass); play(M, 'lead', mel, st, lead, 12, 0.35); arp(M, ch, st, 0.6)
    addvox(M, [(8 * 1, 'A4', 2, '安打安打'), (8 * 3, 'C5', 2, '安打安打'), (8 * 5, 'D5', 2, '全壘打'), (8 * 7, 'E5', 2, '全壘打')], st); finish(M, 'clutch', LV, RV)
def hr():
    st = 60 / 178 / 2; ch = 'C D Bm Em C D G G7 C D Bm Em C D G G'.split(); M = Mix(16 * 8 * st)
    A = 'G5 - - E5 G5 - C6 - | B5 - A5 - F#5 - A5 - | B5 - - F#5 B5 - D6 - | E6 - - - D6 - B5 - |'; mel = A + 'C6 - - B5 C6 - E6 - | D6 - C6 - A5 - F#5 - | G5 - B5 - D6 - - - | - - . . D5 E5 F5 F#5 |' + A + 'C6 - C6 D6 E6 - C6 - | D6 - D6 E6 F#6 - D6 - | G6 - - - - - D6 - | G6 - . . G5 - D5 -'
    drums(M, st, 16, lambda b: (CR(GAL) if b % 4 == 0 else GAL) + '/c...c...c.c.c...', {7: FILL, 15: FILL}); comp_bass(M, ch, st, 'rorororo'); comp_gtr(M, ch, st, 'X--X--XX'); play(M, 'brass', mel, st, brass); play(M, 'brass', mel, st, brass, -12, 0.4, -0.4); play(M, 'lead', mel, st, lead, 0, 0.55, 0.2); arp(M, ch, st, 0.7)
    ns, _ = notes(mel); line = [(i, m - 12, min(d, 4), 'o1') for i, m, d in ns if d >= 2]; y, P = crowd(line, 128 * st, st, 16); y = y / np.sqrt((y ** 2).mean()) * 0.085; M.add('vox', -P % (M.n / SR), y, 0); addvox(M, [(8 * 7, 'D5', 1.4, '全壘打'), (8 * 15 + 2, 'G4', 1.4, '全壘打')], st, g=0.8); finish(M, 'hr', LV, RV)
def win():
    st = 60 / 152 / 2; ch = 'F G Em Am F G C C'.split(); M = Mix(8 * 8 * st); mel = 'A5 - - G5 F5 - A5 - | B5 - - A5 G5 - D5 - | G5 - - E5 B4 - E5 G5 | A5 - - - - - G5 A5 | C6 - - A5 F5 - A5 - | B5 - G5 - D5 - G5 B5 | C6 - - - G5 - E5 - | C5 - - - . . . .'
    drums(M, st, 8, lambda b: (CR(ROCK2) if b == 0 else ROCK2) + '/....c.......c...', {7: FILL}); comp_bass(M, ch, st, 'r-frr-fr'); comp_gtr(M, ch, st, 'X--X--X-', 0.8); play(M, 'brass', mel, st, brass); play(M, 'lead', mel, st, lead, 0, 0.5, -0.2); arp(M, ch, st, 0.7); addvox(M, [(8 * 7, 'G4', 1.4, '贏了'), (8 * 7 + 4, 'C5', 1.4, '贏了')], st); finish(M, 'win', LV, RV)
def lose():
    st = 60 / 104 / 2; ch = 'Am Em F C Dm Am E Am'.split(); M = Mix(8 * 8 * st); mel = 'E5 - D5 - C5 - B4 - | B4 - - - G4 - - - | A4 - C5 - F5 - E5 - | E5 - - - - - . . | D5 - F5 - A5 - G5 F5 | E5 - - - C5 - A4 - | B4 - - - G#4 - - - | A4 - - - - - . .'
    drums(M, st, 8, 'K.......K.......' '/........S.......' '/h...h...h...h...'); comp_bass(M, ch, st, 'r-f-r-f-', 1, tuba); play(M, 'brass', mel, st, wah, -12, 1.1); arp(M, ch, st, 0.35); finish(M, 'lose', LV, RV)
def gag():
    st = 60 / 208 / 2; ch = 'G D7 D7 G C G D7 G'.split(); M = Mix(8 * 8 * st); mel = 'B4 D5 G5 D5 B5 G5 D5 B4 | C5 D5 F#5 D5 A5 F#5 D5 C5 | A4 C5 F#5 C5 A5 F#5 C5 A4 | B4 D5 G5 B5 G5 - . . | E5 G5 C6 G5 E6 C6 G5 E5 | D5 G5 B5 G5 D6 B5 G5 D5 | F#5 A5 C6 A5 F#5 D5 E5 F#5 | G5 - G5 - G5 - . .'
    drums(M, st, 8, 'K...K...K...K...' '/..S...S...S...S.' '/o.......o.......', {3: FILL, 7: FILL}); comp_bass(M, ch, st, 'r-f-r-f-', 1, tuba); play(M, 'xy', mel, st, xylo, 12); play(M, 'brass', mel, st, wah, -12, 0.55, 0.3)
    for b, c in enumerate(ch):
        r, q = chord(c); r = 55 + (r - 55) % 12
        for i in (1, 3, 5, 7):
            for x in q[:3]: M.add('brass', (b * 8 + i) * st, brass(r + x, st * 0.5), -0.3, 0.3)
    addvox(M, [(8 * 3 + 4, 'G4', 2, '嘿嘿'), (8 * 7 + 4, 'G4', 2, '嘿嘿')], st, g=0.8); finish(M, 'gag', LV, RV)
ALL = {'title': title, 'E': attE, 'W': attW, 'def': defence, 'clutch': clutch, 'hr': hr, 'win': win, 'lose': lose, 'gag': gag}
if __name__ == '__main__':
    for k in (sys.argv[1:] or ALL): ALL[k]()
