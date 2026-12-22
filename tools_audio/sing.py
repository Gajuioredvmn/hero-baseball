"""Crowd singing: Mandarin syllables from a speech synthesizer, re-pitched and stretched with the WORLD vocoder, then stacked into a stand full of voices."""
import ctypes, numpy as np, pyworld as pw, espeakng_loader
from pypinyin import lazy_pinyin, Style
from scipy.signal import resample_poly
from synth import *
_lib = ctypes.cdll.LoadLibrary(espeakng_loader.get_library_path()); _buf = []
_CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)
def _cb(w, n, ev):
    if w and n > 0: _buf.append(np.ctypeslib.as_array(w, (n,)).copy())
    return 0
_cbf = _CB(_cb); SRE = _lib.espeak_Initialize(1, 0, espeakng_loader.get_data_path().rsplit('/', 1)[0].encode(), 0)
if SRE <= 0: SRE = _lib.espeak_Initialize(1, 0, espeakng_loader.get_data_path().encode(), 0)
_lib.espeak_SetSynthCallback(_cbf); assert _lib.espeak_SetVoiceByName(b'cmn-latn-pinyin') == 0 or _lib.espeak_SetVoiceByName(b'cmn') == 0
_lib.espeak_SetParameter(1, 120, 0)
def say(txt):
    _buf.clear(); b = txt.encode(); _lib.espeak_Synth(b, len(b) + 1, 0, 0, 0, 1, None, None); _lib.espeak_Synchronize(); x = np.concatenate(_buf).astype(float) / 32768; return resample_poly(x, SR, SRE)
PY = {}
def pinyin(t): return [PY.get(a, a) for a in lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True)]
_an = {}
def analyse(py):
    if py in _an: return _an[py]
    x = say(py); a = np.abs(x) > 0.004; i0, i1 = np.argmax(a), len(a) - np.argmax(a[::-1]); x = np.ascontiguousarray(x[max(0, i0 - 400):i1 + 400]); f0, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=420); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR)
    lv = np.sqrt(sp.sum(1)); v = (f0 > 0) & (lv > lv.max() * 0.35); on = int(np.argmax(v)); end = len(v) - int(np.argmax(v[::-1])); lv = lv / lv.max(); _an[py] = (sp, ap, on, max(end, on + 8), f0); return _an[py]
def syl(py, m, d, warp=1.0, glide=0.0, shout=False, gender=0):
    """one voice, one syllable. returns (samples, vowel onset in s)"""
    sp, ap, on, end, _ = analyse(py); hop = 0.005; pre = min(on, 26); L = max(10, int(d / hop)); src = np.arange(on, end); k = np.linspace(0, 1, L); head = min(0.35, 16 / L); q = np.where(k < head, k / head * min(16, len(src) * 0.35), 0); h = min(16, len(src) * 0.35); q = np.where(k >= head, h + (k - head) / (1 - head) * (len(src) - 1 - h), q)
    idx = np.concatenate([np.arange(on - pre, on), on + q]).clip(0, len(sp) - 1); i0 = idx.astype(int); S, A = sp[i0].copy(), ap[i0].copy(); n = len(idx)
    if warp != 1.0: # another mouth: move the formants
        b = np.arange(S.shape[1]) / warp; b0 = np.minimum(b.astype(int), S.shape[1] - 2); fr = b - b0; S = S[:, b0] * (1 - fr) + S[:, b0 + 1] * fr; A = A[:, b0]
    lv = S.sum(1, keepdims=True); S /= np.maximum(lv, lv.max() * 0.06); t = np.arange(n) * hop - pre * hop; vb = 0.18 * np.sin(2 * np.pi * (5.2 + R.random()) * t + R.random() * 6) * np.clip((t - 0.15) * 4, 0, 1)
    off = (1.6 - 5.5 * np.clip(t / max(d, .05) - 0.35, 0, 1)) if shout else (-0.7 * np.exp(-np.maximum(t, 0) * 35)); f = hz(m) * 2 ** ((off + vb + glide) / 12) * np.ones(n)
    un = np.concatenate([_an[py][4][on - pre:on] > 0, np.ones(L, bool)]); f = np.where(un, f, 0.0)
    if shout: A = np.clip(A * 1.0 + 0.10, 0, 1)
    e = np.concatenate([np.full(pre, 0.55), np.minimum(1, 0.4 + np.arange(L) * hop / 0.03)]) * np.clip((d + 0.0 - t) / 0.05, 0.02, 1); S = S * (e[:, None] ** 2) * 1e-4
    y = pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(S), np.ascontiguousarray(A), SR, hop * 1000); return y, pre * hop
VOICES = [(0.86 + 0.42 * i / 23, (-12 if i % 2 == 0 else 0)) for i in range(24)]
def crowd(line, bus_len, st, k=20, shout=False, low=False, v=1.0):
    """line: [(slot, midi, slots, pinyin)], st = seconds per slot. Every voice has its own mouth, tuning, timing. returns mono, with 0.3 s of pre-roll"""
    out = np.zeros(int((bus_len + 1.0) * SR)); P = 0.3
    for j in range(k):
        w, o = VOICES[int(R.integers(24))]; female = w > 1.05; o = 0 if female else -12; det = R.normal(0, 0.22); lag = abs(R.normal(0, 0.017)); g = R.uniform(0.5, 1); hp = R.uniform(2, 7) if shout else 0
        for s, m, d, py in line:
            y, pre = syl(py, m + o + det + hp + R.normal(0, 0.1), d * st * (0.93 if not shout else 0.86), w, shout=shout); i = int((P + s * st + lag + R.normal(0, 0.006) - pre) * SR); i = max(i, 0); e = min(len(out), i + len(y)); out[i:e] += y[:e - i] * g
    out = filt(out, 'highpass', 170); out = peak(out, 3000, 0.8, 5); return out / k ** 0.6 * v, P
