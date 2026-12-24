"""The travelling parks: one tune each for the half you spend in the field, and one loop of background air. python3 parks.py [name ...]"""
from music import *
# ---------- more instruments ----------
def ks(m, d, t60=1.2, b=0.35, pick=0.13, soft=12):  # a plucked string
    f = hz(m); per = SR / f; P = int(per - b); fr = per - b - P; n = int((d + 0.05) * SR); g = 10 ** (-3 * per / SR / t60); L = int(per)
    e = R.uniform(-1, 1, L); e -= e.mean(); e = filt(np.concatenate([e, e]), 'lowpass', min(14000, f * soft))[L:]; x = np.zeros(n); k = min(n, L); x[:k] = e[:k]; c = int(per * pick) + 1; x[c:] = x[c:] - 0.9 * x[:-c].copy()
    a = np.zeros(P + 3); a[0] = 1; a[P:P + 3] -= g * np.convolve([1 - b, b], [1 - fr, fr]); y = lfilter([1], a, x); return y / max(1e-6, np.abs(y).max())
def surf(st16):  # tremolo-picked guitar
    def f(m, d, v=1):
        n = int((d + 0.12) * SR); y = np.zeros(n); k = max(1, round(d / st16)); q = d / k
        for i in range(k):
            z = ks(m, q * 1.25, 0.9, 0.28 if i % 2 else 0.22, 0.12, 16) * (1.0 if i == 0 else 0.78 if i % 2 else 0.88); j = int(i * q * SR); e = min(n, j + len(z)); y[j:e] += (z * np.clip((q * 1.25 + 0.05 - np.arange(len(z)) / SR) / 0.03, 0, 1))[:e - j]
        y = np.tanh(y * 2.1); return peak(filt(filt(y, 'highpass', 190), 'lowpass', 6800), 2600, 0.9, 5) * 0.5 * v
    return f
def harp(m, d, v=1): n = ks(m, max(d, 0.5), 1.7, 0.42, 0.3, 7); return n * np.exp(-np.arange(len(n)) / SR * 1.6) * 0.5 * v
def marimba(m, d, v=1): n = int(0.5 * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 8) + 0.42 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 30) + 0.12 * R.standard_normal(n) * np.exp(-t * 320)) * 0.62 * v
def pan_(m, d, v=1):  # steel drum
    n = int(0.62 * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t + 1.5 * np.exp(-t * 16) * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t * 5) + 0.6 * np.sin(2 * np.pi * f * 2.006 * t) * np.exp(-t * 7.5) * np.minimum(1, t / 0.02) + 0.28 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 12)) * np.minimum(1, t / 0.002) * 0.42 * v
def glock(m, d, v=1): n = int(0.9 * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 4.5) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9) + 0.22 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 18)) * 0.42 * v
def organ(m, d, v=1): n = int((d + 0.02) * SR); t = np.arange(n) / SR; f = hz(m); y = sum(a * np.sin(2 * np.pi * f * r * t) for r, a in ((0.5, .5), (1, 1), (1.5, .4), (2, .7), (3, .4), (4, .3), (6, .16))); return np.tanh(y * 0.8) * (1 + 0.15 * np.sin(2 * np.pi * 6.6 * t)) * env(n, 0.003, 1, 1, 0.012, d) * 0.3 * v
def suona(m, d, v=1):  # loud nasal reed, always sliding into the note
    n = int((d + 0.06) * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** ((-1.7 * np.exp(-t * 34) + 0.28 * np.clip((t - 0.13) * 7, 0, 1) * np.sin(2 * np.pi * 6.6 * t)) / 12); y = pulse(f, n, 0.18) * 0.8 + saw(f * 1.003, n, 0.4) * 0.4
    y = np.tanh(y * 1.8); y = filt(y, 'highpass', 420) ; y = peak(peak(peak(y, 1050, 1.6, 9), 2900, 1.8, 8), 520, 1, -3); return np.tanh(filt(y, 'lowpass', 7600) * 0.62) * env(n, 0.01, 0.3, 0.8, 0.045, d) * 0.4 * v
def ssaw(s):  # one side of a wide, detuned stack
    def f(m, d, v=1):
        n = int((d + 0.1) * SR); y = np.zeros(n)
        for c in (-17, -9, -4, 0, 5, 11, 18): y += saw(hz(m + (c + s * 2.5) / 100), n, R.random())
        return filt(filt(y, 'highpass', 220), 'lowpass', 8200) * env(n, 0.006, 0.35, 0.72, 0.09, d) * 0.105 * v
    return f
def acid(m, d, v=1): n = int((d + 0.03) * SR); t = np.arange(n) / SR; f = hz(m); y = saw(f, n) * 0.8 + pulse(f, n, 0.5) * 0.4; lo = filt(y, 'lowpass', 500); md = reson(y, 900, 260) * 2.2; hi = reson(y, 1900, 340) * 2; e = np.exp(-t * 15); return np.tanh((lo * 1.3 + md * e + hi * e * e + 0.7 * np.sin(2 * np.pi * f * t)) * 1.3) * env(n, 0.003, 0.2, 0.7, 0.025, d) * 0.55 * v
def xluo(v=1, f0=560): n = int(0.42 * SR); t = np.arange(n) / SR; f = f0 * (1 + 0.24 * (1 - np.exp(-t * 15))); ph = 2 * np.pi * np.cumsum(f) / SR; return sum(a * np.sin(ph * r + i) * np.exp(-t * k) for i, (r, a, k) in enumerate(((1, 1, 7), (1.51, .5, 10), (2.02, .55, 9), (2.71, .4, 14), (3.9, .3, 22), (5.3, .22, 30)))) * 0.34 * v  # opera gong that bends up
def dluo(v=1): n = int(1.5 * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(250 * (1 - 0.2 * (1 - np.exp(-t * 5)))) / SR; return (sum(a * np.sin(ph * r + i) * np.exp(-t * k) for i, (r, a, k) in enumerate(((1, 1, 3), (1.48, .6, 3.6), (2.07, .5, 4), (2.9, .4, 6), (4.3, .3, 9), (6.1, .2, 14)))) * 0.3 + filt(R.standard_normal(n), 'bandpass', [900, 6000]) * np.exp(-t * 20) * 0.3) * v
def cym(v=1): n = int(0.24 * SR); t = np.arange(n) / SR; return filt(R.standard_normal(n) + sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (2110, 3370, 4460)) * 0.5, 'bandpass', [1700, 11000]) * np.exp(-t * 15) * 0.42 * v
def wood(f=940, v=1): n = int(0.12 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.6 * t)) * np.exp(-t * 48) * 0.62 * v
def skin(f, v=1): n = int(0.26 * SR); t = np.arange(n) / SR; return np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.35 * np.exp(-t * 60))) / SR) * np.exp(-t * 17) + 0.3 * R.standard_normal(n) * np.exp(-t * 260)) * 0.55 * v
def anvil(v=1): n = int(0.5 * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((1240, 9), (2030, 11), (3110, 15), (4420, 21), (6230, 30))) * 0.17 * v
def blub(k, v=1): n = int(0.1 * SR); t = np.arange(n) / SR; f = (330, 470, 640)[k] * (1 + 2.2 * (t / 0.1) ** 1.4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.minimum(1, t / 0.1)) ** 0.7 * 0.7 * v
def shake(v=1): n = int(0.07 * SR); t = np.arange(n) / SR; return filt(R.standard_normal(n), 'bandpass', [4200, 9500]) * np.sin(np.pi * np.minimum(1, t / 0.07)) * 0.4 * v
KIT = {'g': (xluo, .3), 'G': (dluo, -.2), 'y': (cym, .1), 'w': (wood, -.35), 'W': (lambda: wood(700), .35), 'b': (lambda: skin(330), .3), 'n': (lambda: skin(205), -.3), 'v': (anvil, .35), '0': (lambda: blub(0), -.5), '1': (lambda: blub(1), .5), '2': (lambda: blub(2), .1), 's': (shake, .4)}
def perc(M, st, bars, pat, fills=(), v=1.0, bus='toy'):
    S = {}
    for b in range(bars):
        p = dict(fills).get(b, pat(b) if callable(pat) else pat)
        for lane in (p or '').split('/'):
            for i, c in enumerate(lane.replace(' ', '')):
                if c == '.': continue
                if c not in S: S[c] = KIT[c][0]()
                M.add(bus, (b * 16 + i) * st / 2, S[c] * v * (1.0 if i % 4 == 0 else 0.84), KIT[c][1])
def song(M, bus, line, st, inst, bar=0, **o): return play(M, bus, line, st, inst, at=bar * 8, **o)
def wide(M, bus, line, st, bar=0, tr=0, g=1.0):
    for s in (-1, 1): play(M, bus, line, st, ssaw(s), tr, g, s * 0.75, bar * 8)
def slide(M, bus, line, st, bar=0, g=1.0, vib=0.42, lag=0.07, pan=0.0):  # one voice that glides from note to note (theremin / saw)
    ns, n = notes(line); N = int(n * st * SR); f = np.zeros(N); a = np.zeros(N); t = np.arange(N) / SR
    for j, (i, m, d) in enumerate(ns): f[int(i * st * SR):] = m; a[int(i * st * SR):int((i + d) * st * SR)] = 1
    k = np.exp(-1 / (SR * lag)); f = lfilter([1 - k], [1, -k], f, zi=[f[int(ns[0][0] * st * SR)] * k])[0]; a = lfilter([1 - np.exp(-1 / (SR * 0.03))], [1, -np.exp(-1 / (SR * 0.03))], a); f = hz(f + vib * np.sin(2 * np.pi * 6.1 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    M.add(bus, bar * 8 * st, (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph)) * a * 0.5, pan, g)
def stab(M, chords, st, pat, inst, bus, g=1.0, bar=0, up=36, pan=-0.35):  # short chords; pat: 8 chars per bar
    for b, c in enumerate(chords):
        cs = c.split('|')
        for i, ch in enumerate(pat):
            if ch == '.': continue
            r, q = chord(cs[int(i >= 4 and len(cs) > 1)]); r = 48 + (r % 12)
            for x in q[:3]: M.add(bus, ((bar + b) * 8 + i) * st, inst(r + x + up - 36, st * (0.5 if ch == 'x' else 0.95)), pan, g)
def aah(M, line, st, bar=0, vow='a1', k=14, g=1.0):
    ns, n = notes(line); y, P = crowd([(i, m, d, vow) for i, m, d in ns], n * st, st, k); y = y / max(1e-9, np.sqrt((y ** 2).mean())) * 0.09 * g; M.add('choir', (bar * 8 * st - P) % (M.n / SR), y, -0.2); M.add('choir', (bar * 8 * st - P + 0.013) % (M.n / SR), y, 0.4, 0.8)
def spring(x):  # spring tank: every echo is a falling chirp
    n = int(0.9 * SR); ir = np.zeros(n)
    for k in range(1, 14):
        q = int(0.03 * SR); t = np.arange(q) / SR; c = np.sin(2 * np.pi * (4200 * t - 58000 * t * t)) * np.sin(np.pi * t / 0.03); i = int(k * 0.0412 * SR); ir[i:i + q] += c * 0.72 ** k * (-1) ** k
    ir /= np.sqrt((ir ** 2).sum()); return np.stack([fftconvolve(np.concatenate([c, c]), ir)[len(c):2 * len(c)] for c in x])
def bars8(*ls):
    for l in ls: assert notes(l)[1] % 64 == 0, (notes(l)[1], l[:40])
PLV = dict(LV, toy=0.75, surf=0.82, mal=1.15, org=1.3, reed=1.6, wide=1.25, choir=1.2, harp=0.9, bell=1.1, ther=0.68); PRV = dict(RV, toy=0.3, surf=0.2, mal=0.3, org=0.2, reed=0.35, wide=0.3, choir=0.6, harp=0.45, bell=0.5, ther=0.55)
# ---------- tunes ----------
def ryugu():  # surf guitars at the bottom of the sea
    st = 60 / 168 / 2; ch = 'Am Am Dm Am F G E E7 C F C G C F G C F G Em Am F G E E7'.split(); M = Mix(24 * 8 * st)
    a = '''A4 - - - C5 - E5 - | A5 - - - G5 - E5 - | F5 - - - E5 - D5 - | E5 - - - - - C5 D5 | F5 - E5 - D5 - C5 - | D5 - C5 - B4 - G4 - | G#4 - - - B4 - - - | E5 - - - - - . .'''
    b = '''C5 - E5 F5 G5 - E5 - | F5 - - E5 C5 - . C5 | B4 - C5 - E5 - F5 - | G5 - - - . . G5 B5 | C6 - B5 - G5 - F5 - | E5 - F5 - C5 - - - | B4 C5 E5 F5 G5 - B5 - | C6 - - - . . . .'''
    c = '''A5 - - C6 A5 - F5 - | B5 - - D6 B5 - G5 - | G5 - B5 - E6 - B5 - | C6 - - - A5 - - - | A5 - C6 - F6 - E6 - | D6 - - B5 G5 - - - | G#5 - B5 - E6 - D6 - | B5 - - - - - . .'''
    bars8(a, b, c); SB = 'K.......K.K.....' '/....S.S.....S...' '/o...h.h.o...h.h.'; tw = surf(st / 2)
    drums(M, st, 24, lambda i: CR(SB) if i % 8 == 0 else GAL if i >= 16 else SB, {7: FILL, 15: FILL, 23: FILL}, 1.1); comp_bass(M, ch, st, lambda i: 'r-rof-fo' if i < 16 else 'rorororo'); comp_gtr(M, ch[16:] and ['Am'] * 0 + ch, st, lambda i: '........' if i < 16 else 'X--X--X-', 0.8)
    song(M, 'surf', a, st, tw); song(M, 'surf', c, st, tw, 16, tr=-12, g=0.8, pan=-0.3); stab(M, ch[:16], st, '..x...x.', lambda m, d: surf(9)(m, d) * 0.6, 'surf', 0.75)
    song(M, 'mal', b, st, pan_, 8); song(M, 'mal', b, st, marimba, 8, tr=-12, g=0.7, pan=0.4); arp(M, ch[8:16], st, 0.0); song(M, 'brass', c, st, brass, 16); song(M, 'lead', c, st, lead, 16, g=0.5, pan=0.25)
    for i, c0 in enumerate(ch[8:16]):  # rolling marimba under the steel drums
        r, q = chord(c0); r = 48 + r % 12
        for j, x in enumerate((0, 1, 2, 1, 3, 1, 2, 1)): M.add('mal', ((8 + i) * 8 + j) * st, marimba(r + (q[:3] + [12])[x] + 12, st), 0.55, 0.42)
    perc(M, st, 24, lambda i: '..0...1...2...1.' '/ssssssssssssssss' if 8 <= i < 16 else '......0.......1.', {7: '0.1.2.1.0.1.2.2.', 15: '0120120120120122', 23: '0.1.2.1.0.1.2.2.'}); M.b['surf'] += spring(M.b['surf']) * 0.42
    addvox(M, [(8 * 3 + 4, 'A4', 1.6, '嘿嘿'), (8 * 7 + 4, 'E5', 1, '咕嚕咕嚕'), (8 * 9 + 4, 'C5', 2, '龍宮'), (8 * 11 + 2, 'D5', 1, '咕嚕咕嚕'), (8 * 15 + 2, 'G4', 1.5, '潛下去'), (8 * 23 + 4, 'B4', 1, '咕嚕咕嚕')], st); finish(M, 'p_ryugu', PLV, PRV)
def meikai():  # skeletons love ska
    st = 60 / 166 / 2; ch = 'Dm Dm Gm A7 Dm Bb A7 Dm Gm Dm A7 Dm Gm Dm E7 A7 Dm Bb F A7 Dm Bb Gm A7'.split(); M = Mix(24 * 8 * st)
    a = '''D5 F5 A5 F5 D5 F5 A5 - | Ab5 F5 D5 F5 Ab5 - A5 - | G5 Bb5 D6 Bb5 G5 Bb5 D6 - | C#6 A5 G5 E5 C#5 - A4 - | D5 F5 A5 F5 D6 - A5 - | Bb5 A5 G5 F5 D5 - Bb4 - | A4 C#5 E5 G5 A5 - C#6 - | D6 - - - D5 - . .'''
    b = '''D6 - - - Bb5 - - - | A5 - - - - - F5 - | G5 - - A5 G5 - E5 - | F5 - - - - - A5 - | Bb5 - - - D6 - - - | A5 - - - F5 - - - | E5 - G#5 - B5 - D6 - | C#6 - - - - - - -'''
    c = '''D6 - - A5 F5 - A5 D6 | D6 - - Bb5 F5 - Bb5 D6 | C6 - - A5 F5 - A5 C6 | C#6 - A5 - E5 - G5 - | F5 - A5 - D6 - F6 - | D6 - Bb5 - F5 - D5 - | G5 - Bb5 - D6 - G5 - | A5 - C#6 - E6 - - -'''
    bars8(a, b, c); SK = 'K.......K.......' '/....S.......S...' '/h.o.h.o.h.o.h.o.'; TW = 'K...K...K...K.K.' '/..S...S...S...S.' '/h.h.h.h.h.h.h.h.'
    drums(M, st, 24, lambda i: CR(TW if i >= 16 else SK) if i % 8 == 0 else TW if i >= 16 else SK, {7: FILL, 15: FILL, 23: FILL}, 1.18); comp_bass(M, ch, st, lambda i: 'r-t-f-t-' if i < 16 else 'rrorrror', 1, bass); comp_gtr(M, ch, st, lambda i: '.x.x.x.x' if i < 16 else 'xxXxxXX-', 1.1)
    stab(M, ch, st, '.x.x.x.x', organ, 'org', 0.55); song(M, 'xy', a, st, xylo, tr=12); song(M, 'xy', a, st, marimba, g=0.8, pan=-0.3); song(M, 'brass', a, st, wah, tr=-12, g=0.6, pan=0.3)
    slide(M, 'ther', b, st, 8); aah(M, 'D5 - - - Bb4 - - - | A4 - - - - - - - | A4 - - - G4 - - - | F4 - - - - - - - | G4 - - - Bb4 - - - | A4 - - - - - - - | G#4 - - - B4 - - - | C#5 - - - A4 - - -', st, 8, 'wu1', 12, 0.8); song(M, 'xy', '. . . . . D6 F6 A6 | . . . . . A6 F6 D6 | . . . . . E6 G6 A6 | . . . . . D7 A6 F6 | . . . . . D6 G6 Bb6 | . . . . . F6 D6 A5 | . . . . . B6 G#6 E6 | A6 G6 E6 C#6 A5 G5 E5 C#5', st, xylo, 8, g=0.8)
    song(M, 'brass', c, st, brass, 16); song(M, 'lead', c, st, lead, 16, g=0.6, pan=-0.2); song(M, 'xy', c, st, xylo, 16, tr=12, g=0.5)
    perc(M, st, 24, lambda i: 'w..W..w.w..W..w.' if i < 8 else 'w...W...w...W.w.' if i < 16 else 'w.wWw.wWw.wWw.wW', {7: 'wWwWwWwWw.w.w...', 15: 'w.w.W.W.wwWWwwWW'}); addvox(M, [(8 * 3 + 6, 'A4', 1, '嘿嘿'), (8 * 7 + 4, 'D5', 1.4, '下來'), (8 * 17 + 4, 'F5', 1.4, '別跑'), (8 * 19 + 4, 'E5', 1.3, '別走啊'), (8 * 23 + 2, 'A4', 1.5, '下來玩')], st); finish(M, 'p_meikai', PLV, PRV)
def kaen():  # double-kick metal out of the volcano, with a desert reed on top
    st = 60 / 178 / 2; ch = 'E F E F Am G F E Am Am F G Am F E E Am G F E Am G F E'.split(); M = Mix(24 * 8 * st)
    a = '''E5 - - F5 G#5 - F5 E5 | F5 - - G#5 A5 - F5 - | G#5 - A5 - B5 - A5 G#5 | A5 - G#5 F5 - - E5 D5 | C5 - E5 - A5 - B5 C6 | B5 - - A5 G5 - D5 - | A5 - - G#5 F5 - E5 D5 | E5 - - - - - . .'''
    b = '''A5 - A5 A5 - G5 A5 - | C6 - - A5 - - . . | A5 - A5 A5 - G5 F5 - | G5 - - D5 - - . . | A5 - A5 B5 C6 - D6 - | C6 - A5 - F5 - A5 - | G#5 - - - B5 - - - | E6 - - - - - - -'''
    c = '''E6 - - C6 A5 - C6 E6 | D6 - - B5 G5 - B5 D6 | C6 - - A5 F5 - A5 C6 | B5 - G#5 - E5 - G#5 B5 | E6 - C6 - A5 - E6 - | D6 - B5 - G5 - D6 - | C6 - D6 C6 A5 - F5 - | E5 - G#5 - B5 - E6 -'''
    bars8(a, b, c); DK = 'KKKKKKKKKKKKKKKK' '/....S.......S...' '/o...o...o...o...'; HV = 'K..KK...K..KK.K.' '/....S.......S...' '/o...o...o...o...'
    drums(M, st, 24, lambda i: (CR(DK) if i % 8 == 0 else DK) if i >= 16 else CR(HV) if i % 8 == 0 else HV, {7: FILL, 15: 'KKKKKKKKKKKKKKKK' '/S.S.S.S.SSSSTTll', 23: 'KKKKKKKKKKKKKKKK' '/S.SST.TTt.ttl.ll'}, 0.9); drums(M, st, 24, lambda i: '/O.....O.O......' if i < 8 else '/O...O...O...O...' if i >= 16 else '/........' '........'); comp_bass(M, ch, st, lambda i: 'rrrrrrrr'); comp_gtr(M, ch, st, lambda i: 'xxXxxxX-' if i < 8 else 'X.XX.XX.' if i < 14 else 'X---X---' if i < 16 else 'xxxxxxxx', 1.1)
    song(M, 'reed', a, st, suona, g=1.0); song(M, 'brass', a, st, brass, tr=-12, g=0.5, pan=-0.35); song(M, 'brass', b, st, brass, 8); song(M, 'reed', ' | '.join(b.split('|')[4:]), st, suona, 12, g=0.6, pan=0.3); song(M, 'lead', c, st, lead, 16); song(M, 'brass', c, st, brass, 16, tr=-12, g=0.6, pan=0.3)
    for i, c0 in enumerate(ch[16:]):  # racing arpeggios behind the last part
        r, q = chord(c0); r = 57 + (r - 57) % 12
        for j in range(16): M.add('chip', ((16 + i) * 16 + j) * st / 2, chip(r + [0, q[1], q[2], 12, q[2], q[1]][j % 6] + 12, st / 2, w=0.25), 0.6 if j % 2 else -0.6, 0.7)
    perc(M, st, 24, lambda i: 'v.......v.......' '/b.nb.nb.b.nb.nb.' if i < 8 else 'v...v...v...v...' if i < 16 else 'v.......v.......', {7: 'v.v.v.v.vvvvvvvv'}); addvox(M, [(8 * 7 + 4, 'E5', 2, '好燙'), (8 * 9 + 5, 'A4', 1.5, '燒啊'), (8 * 11 + 5, 'B4', 1.5, '燒啊'), (8 * 14, 'E5', 2, '燒燒燒燒'), (8 * 23 + 4, 'B4', 2, '好燙')], st, g=1.05); finish(M, 'p_kaen', PLV, PRV)
def tenku():  # four on the floor above the clouds
    st = 60 / 172 / 2; ch = 'G A F#m Bm G A D D D A Bm F#m G D Em A G A F#m Bm Em A D D|A'.split(); M = Mix(24 * 8 * st)
    a = '''B5 - - A5 G5 - B5 - | A5 - - G5 E5 - C#5 - | A5 - - F#5 C#5 - F#5 - | D5 - - - F#5 - B5 - | D6 - - B5 G5 - B5 - | C#6 - - A5 E5 - A5 - | D6 - - - A5 - F#5 - | D5 - - - . . . .'''
    b = '''D5 - F#5 A5 - F#5 A5 - | C#6 - - - A5 - - - | D6 - D6 C#6 B5 - F#5 - | A5 - - - C#5 - F#5 - | B5 - A5 - G5 - D5 - | F#5 - - - A5 - - - | G5 - A5 - B5 - E6 - | C#6 - - - - - - -'''
    c = '''D6 - - D6 E6 - D6 - | C#6 - - C#6 D6 - E6 - | F#6 - - E6 C#6 - A5 - | B5 - - - D6 - F#6 - | G6 - - F#6 E6 - D6 - | E6 - - D6 C#6 - A5 - | D6 - - - - - - - | . . A5 - B5 - C#6 -'''
    bars8(a, b, c); EU = 'K...K...K...K...' '/....S.......S...' '/..o...o...o...o.' '/h.h.h.h.h.h.h.h.'; EF = 'K...K...K...K...' '/S.S.S.S.SSSSSSSS'
    drums(M, st, 24, lambda i: (CR(EU) if i % 8 == 0 else EU) + ('/....c.......c...' if i < 8 else '/....c.......c.c.' if i < 16 else '/..c...c...c...c.'), {7: FILL, 15: EF, 23: FILL}); comp_bass(M, ch, st, lambda i: '.r.r.r.r' if i < 8 else 'rorororo', 1.05); comp_gtr(M, ch, st, lambda i: '........' if i < 8 else 'X--X--X-', 0.55)
    for i, c0 in enumerate(ch):  # harp all the way
        for h, c1 in enumerate(c0.split('|') if '|' in c0 else [c0, c0]):
            r, q = chord(c1); r = 48 + r % 12; T = [r, r + q[1], r + q[2], r + 12, r + 12 + q[1], r + 12 + q[2], r + 24, r + 12 + q[2]]
            for j in range(8): M.add('harp', (i * 16 + h * 8 + j) * st / 2, harp(T[j] + 12, st), 0.55 - j * 0.14, 0.62 if i < 16 else 0.45)
    song(M, 'bell', a, st, glock, g=0.95); wide(M, 'wide', a, st, tr=-12, g=0.72); aah(M, 'B4 - - - - - - - | C#5 - - - - - - - | C#5 - - - - - - - | D5 - - - - - - - | D5 - - - - - - - | E5 - - - - - - - | F#5 - - - - - - - | D5 - - - - - - -', st, 0, g=0.8)
    song(M, 'brass', b, st, brass, 8); song(M, 'brass', b, st, brass, 8, tr=-12, g=0.45, pan=-0.4); song(M, 'bell', b, st, glock, 8, tr=12, g=0.4); wide(M, 'wide', c, st, 16); song(M, 'brass', c, st, brass, 16, tr=-12, g=0.7); aah(M, c, st, 16, g=0.9); song(M, 'bell', c, st, glock, 16, g=0.45)
    addvox(M, [(8 * 7 + 4, 'A4', 1.4, '起飛'), (8 * 9 + 4, 'E5', 1.4, '再高'), (8 * 13 + 4, 'D5', 1.4, '再高'), (8 * 15 + 2, 'A4', 1.5, '飛起來')], st); finish(M, 'p_tenku', PLV, PRV)
def yoichi():  # temple gongs, a reed and a dance floor
    st = 60 / 152 / 2; ch = 'Am Am F G Am Em F|G Am F F G G Em Em Am Am Am F G Am F G Em Am'.split(); M = Mix(24 * 8 * st)
    a = '''A4 - C5 D5 E5 - E5 G5 | A5 - G5 E5 D5 - E5 - | C5 - D5 - E5 G5 E5 D5 | D5 - - - B4 - G4 - | A4 - C5 D5 E5 - A5 - | B5 - A5 G5 E5 - G5 - | A5 G5 E5 D5 C5 - D5 B4 | A4 - - - . . . .'''
    b = '''F5 A5 C6 A5 F5 A5 C6 - | F5 A5 C6 A5 F5 - C5 - | G5 B5 D6 B5 G5 B5 D6 - | G5 B5 D6 B5 G5 - D5 - | E5 G5 B5 G5 E5 G5 B5 - | E5 G5 B5 G5 E5 - B4 - | A4 C5 E5 G5 A5 C6 E6 G6 | A6 - - - . . . .'''
    c = '''A5 - A5 - C6 - A5 G5 | A5 - - F5 C5 - F5 - | B5 - B5 - D6 - B5 G5 | A5 - - E5 C5 - E5 - | C6 - C6 - A5 - F5 A5 | B5 - D6 - G5 - B5 D6 | E6 - D6 - B5 - G5 B5 | A5 - - - A5 - . .'''
    bars8(a, b, c); TK = 'K...K...K...K...' '/..o...o...o...o.' '/h.hhh.hhh.hhh.hh' '/....c.......c...'; BR = 'K...K...K...K...' '/....S.......S...'; RL = 'K...K...K...K...' '/S.S.S.S.SSSSSSSS'
    drums(M, st, 24, lambda i: CR(TK) if i % 8 == 0 else BR if 8 <= i < 14 else TK, {7: 'K...K...K.K.K.K.' '/....S.S.S.S.SSSS', 15: RL, 23: 'K...K...K...K...' '/S.SST.TTt.ttl.ll'}, 1.2)
    for i, c0 in enumerate(ch):  # off-beat bass
        cs = c0.split('|')
        for j in range(16):
            if j % 4 == 0: continue
            r, q = chord(cs[int(j >= 8 and len(cs) > 1)]); r = r - 12 if r >= 43 else r; M.add('bass', (i * 16 + j) * st / 2, acid(r + (12 if j % 4 == 2 else 0), st * 0.46), 0, 0.95 if j % 4 == 2 else 0.6)
    song(M, 'reed', a, st, suona); wide(M, 'wide', a, st, tr=-12, g=0.45); song(M, 'chip', b, st, lambda m, d: chip(m, d, w=0.25), 8, g=1.5); song(M, 'mal', b, st, marimba, 8, g=0.75, pan=0.35); wide(M, 'wide', c, st, 16, g=0.95); song(M, 'reed', c, st, suona, 16, g=0.75); song(M, 'brass', c, st, brass, 16, tr=-12, g=0.5)
    stab(M, ch[16:], st, '.x.x.x.x', lambda m, d: ssaw(0)(m, d), 'wide', 0.7, 16, 48, 0)
    perc(M, st, 24, lambda i: ('g.....g...g.....' '/....y.......y.y.' '/b.bnb.n.b.bnb.nn') if i < 8 else ('g.gg..g.g.gg..g.' '/y...y...y...y...' '/bbnbbnbnbbnbbnbn') if i < 16 else ('g...g.g.g...g.g.' '/..y...y...y...y.'), {0: 'G.....g...g.....' '/....y.......y.y.', 7: 'g.g.g.g.gggggggg' '/y.y.y.y.yyyyyyyy', 8: 'G.gg..g.g.gg..g.' '/bbnbbnbnbbnbbnbn', 15: 'g.g.g.g.gggggggg' '/bbbbnnnnbbbbnnnn', 16: 'G...g.g.g...g.g.' '/..y...y...y...y.', 23: 'g.g.g.g.gggggggg' '/y.y.y.y.yyyyyyyy'}, 0.8)
    addvox(M, [(8 * 3 + 2, 'D5', 1, '嘿嘿'), (8 * 7 + 4, 'A4', 1, '來喔來喔'), (8 * 8 + 4, 'C5', 1.6, '香腸'), (8 * 9 + 4, 'C5', 1.6, '雞排'), (8 * 10 + 4, 'D5', 1.2, '臭豆腐'), (8 * 11 + 4, 'D5', 1, '珍珠奶茶'), (8 * 12 + 4, 'E5', 1.6, '滷味'), (8 * 13 + 4, 'E5', 1.2, '蚵仔煎'), (8 * 15, 'A4', 1, '通通來一份'), (8 * 23 + 4, 'A4', 1, '來喔來喔')], st, g=1.1); finish(M, 'p_yoichi', PLV, PRV)
# ---------- background air ----------
def air(name, x, lv, br='48k'): x = np.stack([filt(c, 'highpass', 60) for c in np.atleast_2d(x)]); x = x / np.sqrt((x ** 2).mean()) * lv; LOOPS.add(name); write(name, np.tanh(x).mean(0, keepdims=True), br)
def noise(n, kind, f): y = R.standard_normal(n); return filt(np.concatenate([y, y]), kind, f)[n:]
def scatter(n, count, make):
    y = np.zeros(n)
    for _ in range(count): z = make(); i = int(R.integers(n)); ix = (i + np.arange(len(z))) % n; np.add.at(y, ix, z)
    return y
def a_ryugu():
    n = int(9 * SR); t = np.arange(n) / SR
    def b(): d = R.uniform(0.05, 0.16); q = int(d * SR); u = np.arange(q) / SR; f = R.uniform(260, 900) * (1 + R.uniform(0.6, 1.8) * u / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / d) * R.uniform(0.1, 0.55) ** 1.5
    def run():
        z = np.zeros(int(1.3 * SR)); p = 0.0; f = R.uniform(300, 500)
        while p < 1.0: q = int(0.07 * SR); u = np.arange(q) / SR; y = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * u / 0.07)) / SR) * np.sin(np.pi * u / 0.07) * 0.4; i = int(p * SR); z[i:i + q] += y; p += R.uniform(0.045, 0.1); f *= 1.045
        return z
    air('a_ryugu', noise(n, 'lowpass', 240) * 0.5 * (1 + 0.4 * np.sin(2 * np.pi * t * 2 / 9)) + scatter(n, 60, b) + scatter(n, 4, run), 0.12)
def a_meikai():
    n = int(10 * SR); t = np.arange(n) / SR; w = np.zeros(n)
    for k, (f0, a) in enumerate(((330, 1), (510, .7), (760, .4))): w += sum(noise(n, 'bandpass', [f0 * r * 0.94, f0 * r * 1.06]) * np.clip(1 - abs(np.sin(2 * np.pi * t * (k + 1) / 10 + k) * 2 - (r - 1) * 9), 0, 1) for r in (0.82, 0.93, 1.05, 1.18)) * a
    def drip(): q = int(0.5 * SR); u = np.arange(q) / SR; return np.sin(2 * np.pi * np.cumsum(R.uniform(900, 1500) * (1 + 0.5 * np.minimum(1, u / 0.03))) / SR) * np.exp(-u * 26) * 0.6 + np.roll(np.sin(2 * np.pi * 1200 * u) * np.exp(-u * 30), int(0.13 * SR)) * (u > 0.13) * 0.18
    def chain(): q = int(0.6 * SR); z = np.zeros(q + 4000); [z.__setitem__(slice(i, i + 2600), z[i:i + 2600] + np.sin(2 * np.pi * R.uniform(2600, 5200) * np.arange(2600) / SR) * np.exp(-np.arange(2600) / SR * 90) * R.uniform(.1, .4)) for i in (R.random(14) ** 0.8 * q).astype(int)]; return z
    air('a_meikai', w * 2.4 + noise(n, 'lowpass', 160) * 0.7 + scatter(n, 7, drip) * 0.6 + scatter(n, 2, chain) * 0.4, 0.12)
def a_kaen():
    n = int(8 * SR); t = np.arange(n) / SR
    def crack(): q = int(R.uniform(0.004, 0.02) * SR); return filt(R.standard_normal(q), 'highpass', 900) * np.exp(-np.arange(q) / q * 4) * R.uniform(0.2, 1) ** 2 * 2.2
    def pop(): q = int(0.16 * SR); u = np.arange(q) / SR; return np.sin(2 * np.pi * np.cumsum(95 + 210 * u / 0.16) / SR) * np.sin(np.pi * u / 0.16) ** 0.6 * R.uniform(0.3, 1)
    air('a_kaen', noise(n, 'lowpass', 190) * 1.0 * (1 + 0.45 * np.sin(2 * np.pi * t * 3 / 8)) + noise(n, 'bandpass', [380, 1200]) * 0.14 + scatter(n, 190, crack) + scatter(n, 14, pop) * 0.55, 0.13)
def a_tenku():
    n = int(10 * SR); t = np.arange(n) / SR; w = noise(n, 'bandpass', [420, 1500]) * (0.55 + 0.45 * np.sin(2 * np.pi * t / 10)) + noise(n, 'bandpass', [1500, 4200]) * 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * t * 2 / 10 + 1)) ** 2
    def ch(): m = [86, 88, 90, 93, 95, 98][int(R.integers(6))]; q = int(1.6 * SR); u = np.arange(q) / SR; return (np.sin(2 * np.pi * hz(m) * u) + .4 * np.sin(2 * np.pi * hz(m) * 2.76 * u) * np.exp(-u * 4)) * np.exp(-u * 3) * R.uniform(.05, .3)
    def bird(): q = int(0.34 * SR); u = np.arange(q) / SR; return np.sin(2 * np.pi * np.cumsum(R.uniform(2300, 3300) * (1 + 0.16 * np.sin(2 * np.pi * u * R.uniform(9, 15)))) / SR) * np.sin(np.pi * u / 0.34) * 0.16
    air('a_tenku', w + scatter(n, 22, ch) + scatter(n, 5, bird), 0.1)
def a_yoichi():
    n = int(9 * SR); t = np.arange(n) / SR; tk = np.zeros(n)
    def talk(): q = int(R.uniform(0.12, 0.5) * SR); f = np.linspace(1, R.uniform(0.7, 1.3), q) * R.uniform(110, 290); V = 'aoeui'; return voice(f, q, V[int(R.integers(5))], 0.3, V[int(R.integers(5))]) * np.sin(np.pi * np.linspace(0, 1, q)) ** 0.7 * R.uniform(0.1, 1) ** 2
    def horn(): q = int(0.26 * SR); u = np.arange(q) / SR; y = np.tanh(2 * np.sin(2 * np.pi * 410 * u) + 1.4 * np.sin(2 * np.pi * 518 * u)) * np.minimum(1, u / .01) * np.clip((0.26 - u) / .03, 0, 1) * 0.5; return np.concatenate([y, np.zeros(2600), y])
    siz = noise(n, 'highpass', 3200) * (0.3 + 0.7 * np.clip(np.sin(2 * np.pi * t * 2 / 9) * 1.6, 0, 1)); hum = sum(np.sin(2 * np.pi * f * t) * a for f, a in ((60, 1), (120, .7), (180, .4), (300, .2)))
    air('a_yoichi', filt(scatter(n, 170, talk), 'bandpass', [250, 3400]) * 1.0 + siz * 0.35 + hum * 0.12 + filt(scatter(n, 1, horn), 'lowpass', 1800) * 0.35, 0.12)
PARKS = {'p_ryugu': ryugu, 'p_meikai': meikai, 'p_kaen': kaen, 'p_tenku': tenku, 'p_yoichi': yoichi, 'a_ryugu': a_ryugu, 'a_meikai': a_meikai, 'a_kaen': a_kaen, 'a_tenku': a_tenku, 'a_yoichi': a_yoichi}
if __name__ == '__main__':
    for k in (sys.argv[1:] or PARKS): PARKS[k]()
