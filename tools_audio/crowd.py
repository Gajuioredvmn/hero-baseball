"""The stands themselves: roars, groans, boos, murmur, the heave-ho when the hero is tossed."""
from sing import *
def mob(secs, k, vows, f0, contour, on=0.25, breath=0.3, v=1.0):
    n = int(secs * SR); out = np.zeros((2, n))
    for j in range(k):
        d = secs * R.uniform(0.45, 0.95); s = abs(R.normal(0, on)); q = min(int(d * SR), n - int(s * SR)); t = np.linspace(0, 1, q); fem = R.random() < 0.45; b = f0 * (1.75 if fem else 1) * 2 ** R.normal(0, 0.16); f = b * 2 ** (contour(t) / 12 + 0.02 * np.sin(2 * np.pi * R.uniform(4, 7) * t * d + R.random() * 6)); a, b2 = vows[int(R.integers(len(vows)))]
        y = voice(f, q, a, breath, b2) * np.minimum(1, t / 0.08) * np.clip((1 - t) / 0.45, 0, 1) ** 1.3 * R.uniform(0.3, 1); p = R.uniform(-1, 1); i = int(s * SR); out[0, i:i + q] += y * np.cos((p + 1) * np.pi / 4); out[1, i:i + q] += y * np.sin((p + 1) * np.pi / 4)
    return out / k ** 0.5 * v
def hiss(secs, lo, hi, shape):
    n = int(secs * SR); t = np.linspace(0, 1, n); return np.stack([filt(R.standard_normal(n), 'bandpass', [lo, hi]) * shape(t) for _ in (0, 1)])
def clapping(secs, rate, shape):
    n = int(secs * SR); out = np.zeros((2, n)); one = [claps(1, 1) for _ in range(12)]
    for _ in range(int(secs * rate)):
        u = R.random()
        if R.random() > shape(u): continue
        c = one[int(R.integers(12))] * R.uniform(0.2, 1); i = int(u * (n - len(c))); p = R.uniform(-1, 1); out[0, i:i + len(c)] += c * np.cos((p + 1) * np.pi / 4); out[1, i:i + len(c)] += c * np.sin((p + 1) * np.pi / 4)
    return out
def out(name, x, loop=False, br='64k', rv=2.0, lv=0.2):
    n = int(rv * SR * (0 if loop else 0.6)); x = np.concatenate([x, np.zeros((2, n))], 1); x = x + reverb(x, rv, 4200) * 0.6; x = np.stack([filt(c, 'highpass', 120) for c in x]); x = x / np.sqrt((x ** 2).mean()) * lv; x = np.tanh(x * 1.1); LOOPS.add(name) if loop else None
    write(name, x.mean(0, keepdims=True), br)
def roar():
    s = 4.2; up = lambda t: 5 * np.minimum(1, t / 0.12) - 5 * np.clip((t - 0.45) / 0.55, 0, 1); x = mob(s, 150, [('a', None), ('o', 'a'), ('e', None), ('i', 'e'), ('u', 'a')], 165, up, 0.35, 0.45); x = x / np.abs(x).max(); sh = lambda t: np.minimum(1, t / 0.07) * (1 - t) ** 0.8
    w = np.zeros_like(x); 
    for _ in range(9): # finger whistles
        q = int(R.uniform(0.25, 0.7) * SR); t = np.linspace(0, 1, q); f = R.uniform(1900, 2900) * (1 + 0.18 * np.sin(np.pi * t * R.choice([1, 2]))); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t) ** 0.5 * 0.05; i = int(R.uniform(0.1, 0.65) * x.shape[1]); w[int(R.integers(2)), i:i + q] += y[:x.shape[1] - i]
    out('roar', x + hiss(s, 500, 3600, sh) * 0.10 + clapping(s, 170, lambda u: 1 - u * 0.7) * 0.3 + w)
def ooh(): x = mob(1.9, 110, [('o', None), ('u', 'o'), ('o', 'a')], 150, lambda t: 6 * np.sin(np.pi * np.minimum(1, t * 0.8)) - 1, 0.12, 0.3); out('ooh', x / np.abs(x).max() + clapping(1.9, 70, lambda u: u) * 0.15)
def aww(): x = mob(2.1, 110, [('a', 'o'), ('o', 'u'), ('e', 'o')], 175, lambda t: 2 - 9 * t ** 0.8, 0.12, 0.35); out('aww', x / np.abs(x).max())
def boo():
    s = 2.8; x = mob(s, 100, [('u', None), ('o', 'u')], 118, lambda t: -2.5 * t, 0.3, 0.3); out('boo', x / np.abs(x).max() + hiss(s, 3200, 8000, lambda t: np.minimum(1, t / 0.15) * (1 - t) ** 0.6) * 0.07)
def hup():
    st = 0.2; y, P = crowd([(0, midi('G4'), 1, 'hei1'), (1, midi('D5'), 2.2, 'xiu1')], 0.9, st, 26, True); y = y[int((P - 0.1) * SR):]; y = y / np.abs(y).max(); out('hup', np.stack([y, np.roll(y, 500)]), rv=1.2, br='56k')
def murmur():
    s = 9.0; n = int(s * SR); x = np.zeros((2, n)); g = 0
    for j in range(260): # half-heard talk and shouts, everywhere at once
        q = int(R.uniform(0.18, 0.7) * SR); f = np.linspace(1, R.uniform(0.75, 1.2), q) * R.uniform(95, 270); V = 'aoeui'; y = voice(f, q, V[int(R.integers(5))], 0.35, V[int(R.integers(5))]) * np.sin(np.pi * np.linspace(0, 1, q)) ** 0.7 * R.uniform(0.1, 1) ** 2; i = int(R.random() * n); p = R.uniform(-1, 1); idx = (i + np.arange(q)) % n; x[0, idx] += y * np.cos((p + 1) * np.pi / 4); x[1, idx] += y * np.sin((p + 1) * np.pi / 4)
    x = x / np.abs(x).max(); h = np.stack([filt(np.tile(R.standard_normal(n), 2), 'bandpass', [260, 1500])[n:] for _ in (0, 1)]); out('murmur', x + h * 0.05, True, '56k', 2.4, 0.16)
if __name__ == '__main__':
    for f in (roar, ooh, aww, boo, hup, murmur): f()
