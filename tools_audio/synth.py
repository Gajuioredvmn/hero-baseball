"""Offline synth for the game's music and crowd sounds. Everything is composed and generated here: no samples."""
import numpy as np, subprocess, sys, os
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 44100
OUT = os.environ.get('SND_OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'))
R = np.random.default_rng(7)
def bw(kind, f, o=2): return butter(o, np.array(f) / (SR / 2), kind, output='sos')
def filt(x, kind, f, o=2): return sosfilt(bw(kind, f, o), x)
def peak(x, f, q, g):  # resonant bell
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); c = np.cos(w)
    b = np.array([1 + a * A, -2 * c, 1 - a * A]); d = np.array([1 + a / A, -2 * c, 1 - a / A]); return lfilter(b / d[0], d / d[0], x)
def reson(x, f, bwid):  # formant
    r = np.exp(-np.pi * bwid / SR); w = 2 * np.pi * f / SR; return lfilter([(1 - r) * np.sqrt(1 - 2 * r * np.cos(2 * w) + r * r)], [1, -2 * r * np.cos(w), r * r], x)
def env(n, a, d, s, rel, hold):  # samples
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); e *= s + (1 - s) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4)); return e * np.clip(1 - (t - hold) / rel, 0, 1)
def saw(f, n, ph=0.0):  # band-limited enough: polyblep saw; f scalar or array
    dt = np.broadcast_to(np.asarray(f, float) / SR, (n,)); p = (ph + np.cumsum(dt)) % 1.0; y = 2 * p - 1
    a = p < dt; t = p[a] / dt[a]; y[a] -= t + t - t * t - 1; b = p > 1 - dt; t = (p[b] - 1) / dt[b]; y[b] -= t * t + t + t + 1; return y
def pulse(f, n, w=0.5, ph=0.0): return (saw(f, n, ph) - saw(f, n, ph + w)) * 0.5
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(s): m = NOTE[s[0]]; i = 1; 
def midi(s):
    m = NOTE[s[0]]; i = 1
    while s[i] in '#b': m += 1 if s[i] == '#' else -1; i += 1
    return 12 * (int(s[i:]) + 1) + m
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def notes(line):
    t = [x for x in line.replace('|', ' ').split()]; out = []
    for i, x in enumerate(t):
        if x in '.-': continue
        d = 1
        while i + d < len(t) and t[i + d] == '-': d += 1
        out.append((i, midi(x), d))
    return out, len(t)
CH = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10]}
def chord(s):
    root = s[:2] if len(s) > 1 and s[1] in '#b' else s[0]; q = s[len(root):]; return midi(root + '2'), CH[q]

class Mix:
    def __init__(s, secs): s.n = int(secs * SR); s.b = {}; s.L = s.n
    def add(s, bus, t, x, pan=0.0, g=1.0):
        B = s.b.setdefault(bus, np.zeros((2, s.n))); i = int(t * SR); m = len(x)
        gl, gr = np.cos((pan + 1) * np.pi / 4) * g * 1.2, np.sin((pan + 1) * np.pi / 4) * g * 1.2
        idx = i % s.n
        while m > 0:  # wrap: the tail of the loop rings into its own beginning
            k = min(m, s.n - idx); B[0, idx:idx + k] += x[:k] * gl; B[1, idx:idx + k] += x[:k] * gr; x = x[k:]; m -= k; idx = 0
# ---------- instruments ----------
def kick(v=1):
    n = int(0.28 * SR); t = np.arange(n) / SR; f = 46 + 150 * np.exp(-t * 34); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 13); y += 0.5 * np.exp(-t * 420) * R.standard_normal(n); return np.tanh(y * 2.2) * 0.9 * v
def snare(v=1):
    n = int(0.3 * SR); t = np.arange(n) / SR; nz = R.standard_normal(n); y = 0.85 * np.sin(2 * np.pi * np.cumsum(185 + 110 * np.exp(-t * 60)) / SR) * np.exp(-t * 24) + filt(nz, 'highpass', 1500) * np.exp(-t * 17) * 0.75 + filt(nz, 'bandpass', [700, 3200]) * np.exp(-t * 36) * 0.7; return np.tanh(y * 1.7) * 0.75 * v
def hat(op=0, v=1): n = int((0.28 if op else 0.06) * SR); t = np.arange(n) / SR; return filt(R.standard_normal(n), 'highpass', 7600) * np.exp(-t * (13 if op else 75)) * 0.36 * v
def crash(v=1):
    n = int(1.7 * SR); t = np.arange(n) / SR; m = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3170, 4210, 5530, 6870, 7740)) * 0.09; return (filt(R.standard_normal(n), 'highpass', 4200) * 0.5 + filt(m, 'highpass', 5000)) * np.exp(-t * 2.7) * 0.55 * v
def tom(f, v=1): n = int(0.32 * SR); t = np.arange(n) / SR; return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-t * 28))) / SR) * np.exp(-t * 11)) * 0.7 * v
def taiko(v=1): n = int(0.7 * SR); t = np.arange(n) / SR; y = np.sin(2 * np.pi * np.cumsum(72 + 70 * np.exp(-t * 26)) / SR) * np.exp(-t * 6.5) + 0.35 * filt(R.standard_normal(n), 'lowpass', 900) * np.exp(-t * 45); return np.tanh(y * 2) * 0.85 * v
def claps(v=1, m=9):  # a section of the stand clapping together
    n = int(0.22 * SR); y = np.zeros(n)
    for _ in range(m):
        d = int(abs(R.normal(0, 0.011)) * SR); k = int(0.05 * SR); t = np.arange(k) / SR; f = R.uniform(900, 1900); c = filt(R.standard_normal(k), 'bandpass', [f * 0.7, f * 1.5]) * np.exp(-t * R.uniform(75, 130)); y[d:d + k] += c[:n - d]
    return y * 0.55 * v
def bass(m, d, v=1):
    n = int((d + 0.05) * SR); f = hz(m); t = np.arange(n) / SR; y = saw(f, n) * 0.6 + pulse(f, n, 0.5) * 0.45 + 0.6 * np.sin(2 * np.pi * f * t); cut = 380 + 1500 * np.exp(-t * 16)
    y = filt(y, 'lowpass', 1300) * 0.55 + filt(y, 'lowpass', 420) * 0.6; y *= env(n, 0.004, 0.22, 0.65, 0.04, d); return np.tanh(y * 1.5) * 0.62 * v
def gtr(ms, d, v=1, mute=False, det=0.0):  # distorted power chord through a cabinet
    n = int((d + 0.06) * SR); y = np.zeros(n)
    for m in ms:
        for c in (-6, 5): y += saw(hz(m + (c + det) / 100), n, R.random())
    t = np.arange(n) / SR; e = env(n, 0.003, 0.09 if mute else 1.2, 0.0 if mute else 0.75, 0.05, d); y = filt(y * e, 'highpass', 110)
    y = np.tanh(y * (2.6 if mute else 3.4)); y = filt(filt(y, 'lowpass', 2300 if mute else 4300, 3), 'highpass', 95); y = peak(peak(y, 1100, 0.9, -4), 2600, 1.1, 5); return y * 0.3 * v
def lead(m, d, v=1, prev=None, vib=0.0):  # arcade lead: pulse + saw, a little scoop, late vibrato
    n = int((d + 0.09) * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** ((-0.5 * np.exp(-t * 60) + 0.16 * np.clip((t - 0.16) * 6, 0, 1) * np.sin(2 * np.pi * 6.1 * t)) / 12)
    y = pulse(f, n, 0.27) * 0.7 + saw(f * 1.004, n, 0.3) * 0.35 + saw(f * 0.997, n, 0.6) * 0.35; y = np.tanh(y * 1.4); y = filt(y, 'lowpass', 6200); return y * env(n, 0.006, 0.4, 0.72, 0.07, d) * 0.4 * v
def brass(m, d, v=1):  # three trumpets
    n = int((d + 0.08) * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for c in (-9, 0, 8):
        f = hz(m + c / 100) * 2 ** ((-0.8 * np.exp(-t * (38 + c)) + 0.09 * np.clip((t - 0.2) * 5, 0, 1) * np.sin(2 * np.pi * 5.4 * t + c)) / 12); y += saw(f, n, R.random())
    f = hz(m); br = filt(y, 'lowpass', min(9000, f * 9)); dk = filt(y, 'lowpass', min(4000, f * 3)); k = np.minimum(1, t / 0.035) * (0.55 + 0.45 * np.exp(-t * 7)); y = dk * (1 - k) + br * k; y = peak(peak(y, 1250, 1.2, 4), 2700, 1.4, 4)
    return np.tanh(y * 0.55) * env(n, 0.014, 0.25, 0.8, 0.06, d) * 0.46 * v
def chip(m, d, v=1, w=0.125): n = int((d + 0.01) * SR); t = np.arange(n) / SR; return pulse(hz(m), n, w) * np.exp(-t * 9) * env(n, 0.002, 1, 1, 0.01, d) * 0.3 * v
def xylo(m, d, v=1): n = int(0.4 * SR); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 11) + 0.45 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 32) + 0.2 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 70)) * 0.6 * v
def tuba(m, d, v=1): n = int((d + 0.05) * SR); y = filt(saw(hz(m), n) + 0.5 * pulse(hz(m), n), 'lowpass', 620); return np.tanh(y * 1.4) * env(n, 0.015, 0.2, 0.6, 0.05, d) * 0.62 * v
def wah(m, d, v=1):  # plunger-muted trombone
    n = int((d + 0.08) * SR); t = np.arange(n) / SR; y = saw(hz(m) * 2 ** (0.2 * np.sin(2 * np.pi * 5 * t) * np.clip(t * 3, 0, 1) / 12), n); a = 0.5 - 0.5 * np.cos(np.minimum(1, t / max(0.12, d * 0.6)) * np.pi * 1.6); y = reson(y, 480, 130) * (1 - a) * 2 + reson(y, 1150, 170) * a * 2.4 + 0.12 * filt(y, 'lowpass', 900); return y * env(n, 0.03, 0.5, 0.85, 0.07, d) * 0.62 * v
VOW = {'o': (480, 860, 2500), 'e': (560, 1750, 2550), 'a': (780, 1220, 2600), 'u': (340, 780, 2300), 'i': (310, 2150, 2900)}
def voice(f0, n, vow, breath=0.12, vow2=None, seed=None):
    g = saw(f0, n, R.random()); g = np.tanh(g * 1.5) + breath * R.standard_normal(n); k = R.uniform(0.92, 1.12)
    def fm(v): return sum(reson(g, f * k, b) * a for f, b, a in zip(VOW[v], (90, 110, 170), (1.0, 0.75, 0.32)))
    y = fm(vow)
    if vow2: x = np.linspace(0, 1, n) ** 1.5; y = y * (1 - x) + fm(vow2) * x
    return y
def chant(m, d, v=1, vow='o', k=14, shout=False):  # a block of fans shouting on the beat
    n = int((d + 0.16) * SR); out = np.zeros(n)
    for _ in range(k):
        dl = int(abs(R.normal(0, 0.016)) * SR); q = n - dl; t = np.arange(q) / SR; mm = m + R.choice([0, 0, 0, 12, -12]) + R.normal(0, 0.28) + (R.uniform(1, 6) if shout else 0)
        f = hz(mm) * 2 ** ((0.6 * np.exp(-t * 14) - (3.0 if shout else 0.25) * np.clip((t - d * 0.6) / max(d, .1), 0, 1) - 1.2 * np.exp(-t * 50)) / 12); out[dl:] += voice(f, q, vow, 0.2) * env(q, 0.02, 0.4, 0.75, 0.12, d)
    return filt(out, 'highpass', 180) / k ** 0.7 * 1.25 * v
def whistle(d, v=1): n = int((d + 0.02) * SR); t = np.arange(n) / SR; tr = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * t)); return (np.sin(2 * np.pi * 2650 * t) + 0.6 * np.sin(2 * np.pi * 2790 * t) + 0.25 * filt(R.standard_normal(n), 'bandpass', [2300, 3300])) * tr * env(n, 0.006, 1, 1, 0.02, d) * 0.16 * v
# ---------- room ----------
def reverb(x, secs, bright=5200, pre=0.012):
    n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros_like(x)
    for c in (0, 1): ir = filt(R.standard_normal(n), 'lowpass', bright, 1) * np.exp(-t * 6.9 / secs); ir[:int(0.004 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); y = fftconvolve(np.concatenate([x[c], x[c]]), ir)[x.shape[1]:2 * x.shape[1]]; out[c] = np.roll(y, int(pre * SR))
    return out
def comp(x, thr=0.25, ratio=3.0, att=0.006, rel=0.12):  # bus compressor on the mono level
    lv = np.abs(x).max(0); k = 32; m = lv[:len(lv) // k * k].reshape(-1, k).max(1); g = np.zeros_like(m); e = 0.0; ca, cr = np.exp(-k / SR / att), np.exp(-k / SR / rel)
    for i, v in enumerate(np.concatenate([m[-400:], m])):
        e = v + (e - v) * (ca if v > e else cr)
        if i >= 400: g[i - 400] = e
    gain = np.where(g > thr, (thr / np.maximum(g, 1e-6)) ** (1 - 1 / ratio), 1.0); gain = np.interp(np.arange(x.shape[1]), np.arange(len(gain)) * k + k / 2, gain); return x * gain
def master(x, target=0.2):
    x = np.stack([filt(c, 'highpass', 32) for c in x]); x = x / np.sqrt((x ** 2).mean()) * 0.2; x = comp(x, 0.3, 3.0); x = x / np.sqrt((x ** 2).mean()) * target; return np.tanh(x * 1.18) * 0.92
def write(name, x, br='96k'):  # x: (2, n) periodic loop. 0.12 s of lead-in and tail so that decoder delay never shows at the seam
    p = int(0.12 * SR); y = np.concatenate([x[:, -p:], x, x[:, :p * 2]], 1) if name in LOOPS else x
    d = OUT; os.makedirs(d, exist_ok=True); pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').T.tobytes()
    for args in (['-c:a', 'pcm_s16le', f'{d}/{name}.wav'], ['-c:a', 'libmp3lame', '-b:a', br, '-compression_level', '0', f'{d}/{name}.mp3']): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', str(y.shape[0]), '-i', '-'] + args, input=pcm, check=True)
    print(name, '%.3f s' % (x.shape[1] / SR), 'rms %.3f' % np.sqrt((x ** 2).mean()), os.path.getsize(f'{d}/{name}.mp3') // 1024, 'KB', flush=True)
LOOPS = set()
