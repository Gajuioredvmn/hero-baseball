# packs a rigged GLB (Meshy or Mixamo joint names) into the compact format the game skins and pixel-renders (src/models.js)
import struct, json, io, base64, sys, os, glob
import numpy as np
from PIL import Image
TARGET_H = 1.38  # metres, same as the procedural chibi heroes
NAMES = {'Spine02': 'Spine', 'Spine01': 'Spine1', 'Spine': 'Spine2', 'neck': 'Neck'}  # Meshy -> Mixamo (Meshy counts its spine from the top)
def tex64(img, size):
    buf = io.BytesIO(); img.convert('RGB').resize((size, size), Image.LANCZOS).save(buf, 'WEBP', quality=88, method=6)
    return base64.b64encode(buf.getvalue()).decode()
def basecolor(j, bv):
    t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; t = j['textures'][t]
    src = t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source']
    return Image.open(io.BytesIO(bv(j['images'][src]['bufferView'])))
def load(path):
    d = open(path, 'rb').read()
    L = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + L]); b0 = 20 + L + 8
    def bv(i): v = j['bufferViews'][i]; o = b0 + v.get('byteOffset', 0); return d[o:o + v['byteLength']]
    def acc(i):
        a = j['accessors'][i]; dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        arr = np.frombuffer(bv(a['bufferView']), dtype=dt, count=a['count'] * n, offset=a.get('byteOffset', 0))
        return arr.reshape(-1, n) if n > 1 else arr
    return j, bv, acc
def islands(P, I):
    _, w = np.unique(np.round(P, 4), axis=0, return_inverse=True); w = w.ravel(); par = np.arange(w.max() + 1)
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for t in w[I.reshape(-1, 3)]:
        a = fd(t[0]); par[fd(t[1])] = a; par[fd(t[2])] = a
    return np.array([fd(a) for a in w])
def fix_weights(P, I, J4, W4, names, jp):
    # auto-rigging glues wings, tails, capes and shoulder pets to the nearest limb: hand anything away from the limb back to the trunk
    n = {k: i for i, k in enumerate(names)}
    def seg(a, b):
        d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
    D = np.zeros((len(P), len(names)))
    for k in range(4): np.add.at(D, (np.arange(len(P)), J4[:, k]), W4[:, k])
    comp = islands(P, I)
    for S in ('Left', 'Right'):
        for chain, near, far, to in (((S + 'Arm', S + 'ForeArm', S + 'Hand'), 0.1, 0.16, 'Spine2'), ((S + 'UpLeg', S + 'Leg', S + 'Foot', S + 'ToeBase'), 0.12, 0.18, 'Hips')):
            q = [n[c] for c in chain]; d = np.min([seg(jp[a], jp[b]) for a, b in zip(q, q[1:])], axis=0)
            end = jp[q[-1]] + (jp[q[-1]] - jp[q[-2]]) * (0.6 if 'Arm' in chain[0] else 0); d = np.minimum(d, seg(jp[q[-1]], end + 1e-6))
            move = np.clip((d - near) / (far - near), 0, 1)
            if to == 'Spine2':  # hands and gauntlets stay on the arm
                e, h = jp[n[S + 'ForeArm']], jp[n[S + 'Hand']]; keep = ((P[:, 0] - e[0]) * np.sign(h[0] - e[0]) > 0) & (np.abs(P[:, 1] - h[1]) < 0.2) & (np.abs(P[:, 2] - h[2]) < 0.22)
            else:  # shoes, their studs and ankle wings stay on the foot
                keep = (P[:, 1] < 0.28) & (np.hypot(P[:, 0] - jp[n[S + 'Foot'], 0], P[:, 2] - jp[n[S + 'Foot'], 2]) < 0.17)
            for c in np.unique(comp):
                m = comp == c
                if m.sum() < 0.2 * len(P) and D[m][:, q].sum() > 0.05 * m.sum() and (d[m] > near * 0.8).mean() > 0.5: move[m] = 1
            move[keep] = 0
            take = D[:, q] * move[:, None]; D[:, q] -= take; D[:, n[to]] += take.sum(1)
    J = np.argsort(-D, axis=1)[:, :4]; W = np.take_along_axis(D, J, 1)
    W = W / W.sum(1, keepdims=True); W[W < 0.06] = 0
    return J, W / W.sum(1, keepdims=True)
def long_nose(P, head):
    m = (np.abs(P[:, 0] - head[0]) < 0.07) & (P[:, 1] > head[1]) & (P[:, 1] < head[1] + 0.3)
    tip = P[m][:, 2].max(); z0 = tip - 0.055; q = m & (P[:, 2] > z0); k = (P[q][:, 2] - z0) / (tip - z0)
    P[q, 2] += k * 0.17; P[q, 1] += k * 0.03
def pack(path):
    j, bv, acc = load(path)
    pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(A['POSITION']).astype(np.float64).copy(); N = acc(A['NORMAL']).astype(np.float64).copy(); UV = acc(A['TEXCOORD_0']).astype(np.float64)
    I = acc(pr['indices']).astype(np.int64); J4 = acc(A['JOINTS_0']).astype(np.int64); W4 = acc(A['WEIGHTS_0']).astype(np.float64)
    sk = j['skins'][0]; joints = sk['joints']; IBM = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    bindW = np.linalg.inv(IBM)  # joint world bind matrices
    jpos = bindW[:, :3, 3].copy()
    parent = {}
    for ni, n in enumerate(j['nodes']):
        for c in n.get('children', []): parent[c] = ni
    names = [NAMES.get(n, n) for n in (j['nodes'][n]['name'].split(':')[-1] for n in joints)]
    jpar = [joints.index(parent[n]) if parent.get(n) in joints else -1 for n in joints]
    # to the game's local frame: mirror x (game +x = the character's right), feet on y=0, chibi height
    P[:, 0] *= -1; N[:, 0] *= -1; jpos[:, 0] *= -1
    y0 = P[:, 1].min(); h = P[:, 1].max() - y0; 
    hip = (jpos[names.index('Hips'), 1] - y0) / h
    s = min(1.46, max(1.27, 0.485 / hip)) / h  # same leg length for everyone, so a tall hat or crest does not shrink the body
    P[:, 1] -= y0; jpos[:, 1] -= y0; P *= s; jpos *= s
    cx = (P[:, 0].max() + P[:, 0].min()) / 2; cz = jpos[names.index('Hips'), 2]
    P[:, 0] -= cx; jpos[:, 0] -= cx; P[:, 2] -= cz; jpos[:, 2] -= cz
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    W4 = W4 / (W4.sum(1, keepdims=True) + 1e-9)
    J4, W4 = fix_weights(P, I, J4, W4, names, jpos)
    # shields, haloes, quivers, wind bags: one stiff piece on the back (or behind the head)
    for hero, joint in (('athena', 'Spine2'), ('apollo', 'Head'), ('houyi', 'Spine2'), ('fujin', 'Spine2')):
        if os.path.basename(path) != hero + '.glb': continue
        c = islands(P, I); hz = jpos[names.index('Hips'), 2]
        for k in np.unique(c):
            m = c == k
            if m.sum() > 60 and m.sum() < 1000 and P[m][:, 2].mean() - hz < -0.09 and (P[m][:, 1].mean() < 1.15): J4[m] = names.index(joint); W4[m] = [1, 0, 0, 0]
    if os.path.basename(path) == 'tengu.glb': long_nose(P, jpos[names.index('Head')])
    if os.path.basename(path) == 'tengu.glb':  # wings are one stiff piece on the back
        c = islands(P, I); w = np.zeros(len(P), bool)
        for k in np.unique(c):
            m = c == k
            if 300 < m.sum() < 900 and np.abs(P[m][:, 0]).max() > 0.35: w |= m
        J4[w] = names.index('Spine2'); W4[w] = [1, 0, 0, 0]
    lo = P.min(0); hi = P.max(0); PQ = np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {
        'nV': len(P), 'nT': len(I) // 3,
        'lo': lo.tolist(), 'hi': hi.tolist(), 'pos': b64(PQ), 'nrm': b64(np.round(N * 127).astype(np.int8)), 'uv': b64(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)),
        'idx': b64(I.astype(np.uint16)), 'jnt': b64(J4.astype(np.uint8)), 'wgt': b64(np.round(W4 * 255).astype(np.uint8)),
        'joints': [{'n': names[i], 'p': jpar[i], 'b': [round(float(x), 5) for x in jpos[i]]} for i in range(len(names))],
        'tex': tex64(basecolor(j, bv), 512),
    }
def pack_prop(path, length):
    # rigid prop (no skin): put its long axis on +y, the way it bows out on +z, grip (middle) at the origin
    j, bv, acc = load(path)
    pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(A['POSITION']).astype(np.float64).copy(); N = acc(A['NORMAL']).astype(np.float64).copy(); UV = acc(A['TEXCOORD_0']).astype(np.float64); I = acc(pr['indices']).astype(np.int64)
    c = P.mean(0); Q = P - c
    w, v = np.linalg.eigh(np.cov(Q.T)); ax = v[:, np.argsort(w)[::-1]]
    a1 = ax[:, 0]; t = Q @ a1
    tipA, tipB = P[np.argmax(t)], P[np.argmin(t)]
    mid = (P[np.abs(t) < (t.max() - t.min()) * 0.06]).mean(0)
    bulge = mid - (tipA + tipB) / 2; bulge -= a1 * (bulge @ a1); b2 = bulge / (np.linalg.norm(bulge) + 1e-9)
    b3 = np.cross(a1, b2)
    Rm = np.stack([b3, a1, b2])  # rows: new x, y, z
    P2 = (P - mid) @ Rm.T; N2 = N @ Rm.T
    s = length / (P2[:, 1].max() - P2[:, 1].min()); P2 *= s
    tips = [list(map(float, ((tipA - mid) @ Rm.T) * s)), list(map(float, ((tipB - mid) @ Rm.T) * s))]
    N2 /= np.linalg.norm(N2, axis=1, keepdims=True) + 1e-9
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'prop': 1, 'nV': len(P2), 'nT': len(I) // 3, 'pos': b64(P2.astype(np.float32)), 'nrm': b64(np.round(N2 * 127).astype(np.int8)),
            'uv': b64(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)), 'idx': b64(I.astype(np.uint16)), 'tips': tips, 'tex': tex64(basecolor(j, bv), 256)}
def pack_weapon(path):
    # held weapon: stands on y 0..1 (grip end at 0), shaft axis at x = z = 0, front of the drawing on +z
    j, bv, acc = load(path)
    pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(A['POSITION']).astype(np.float64).copy(); N = acc(A['NORMAL']).astype(np.float64); UV = acc(A['TEXCOORD_0']).astype(np.float64); I = acc(pr['indices']).astype(np.int64)
    P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max()
    g = P[(P[:, 1] > 0.12) & (P[:, 1] < 0.34)]; P[:, 0] -= np.median(g[:, 0]); P[:, 2] -= (g[:, 2].min() + g[:, 2].max()) / 2
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'prop': 1, 'nV': len(P), 'nT': len(I) // 3, 'pos': b64(P.astype(np.float32)), 'nrm': b64(np.round(N / np.linalg.norm(N, axis=1, keepdims=True) * 127).astype(np.int8)),
            'uv': b64(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)), 'idx': b64(I.astype(np.uint16)), 'tex': tex64(basecolor(j, bv), 256)}
PROP_LEN = {'houyi_bow': 1.05}
out = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'props', '*.glb'))):
    k = os.path.splitext(os.path.basename(f))[0]; out['prop:' + k] = pack_prop(f, PROP_LEN.get(k, 1.0))
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'weapons', '*.glb'))):
    out['prop:w_' + os.path.splitext(os.path.basename(f))[0]] = pack_weapon(f)
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', '*.glb'))):
    out[os.path.splitext(os.path.basename(f))[0]] = pack(f)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'models.js'), 'w').write('// generated by tools_pack_model.py from models/*.glb\nconst MESH_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print({k: (v['nV'], v['nT']) for k, v in out.items()}, os.path.getsize(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'models.js')) // 1024, 'KB')
