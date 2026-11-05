# packs a rigged Tripo/Mixamo GLB into the compact format the game skins and pixel-renders (src/models.js)
import struct, json, io, base64, sys, os, glob
import numpy as np
from PIL import Image
TARGET_H = 1.38  # metres, same as the procedural chibi heroes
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
    names = [j['nodes'][n]['name'].split(':')[-1] for n in joints]
    jpar = [joints.index(parent[n]) if parent.get(n) in joints else -1 for n in joints]
    # to the game's local frame: mirror x (game +x = the character's right), feet on y=0, chibi height
    P[:, 0] *= -1; N[:, 0] *= -1; jpos[:, 0] *= -1
    y0 = P[:, 1].min(); h = P[:, 1].max() - y0; s = TARGET_H / h
    P[:, 1] -= y0; jpos[:, 1] -= y0; P *= s; jpos *= s
    cx = (P[:, 0].max() + P[:, 0].min()) / 2; cz = jpos[names.index('Hips'), 2]
    P[:, 0] -= cx; jpos[:, 0] -= cx; P[:, 2] -= cz; jpos[:, 2] -= cz
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    W4 = W4 / (W4.sum(1, keepdims=True) + 1e-9)
    img = Image.open(io.BytesIO(bv(j['images'][[im['name'].endswith('basecolor') for im in j['images']].index(True)]['bufferView']))).convert('RGB').resize((256, 256), Image.LANCZOS)
    buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {
        'nV': len(P), 'nT': len(I) // 3,
        'pos': b64(P.astype(np.float32)), 'nrm': b64(np.round(N * 127).astype(np.int8)), 'uv': b64(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)),
        'idx': b64(I.astype(np.uint16)), 'jnt': b64(J4.astype(np.uint8)), 'wgt': b64(np.round(W4 * 255).astype(np.uint8)),
        'joints': [{'n': names[i], 'p': jpar[i], 'b': [round(float(x), 5) for x in jpos[i]]} for i in range(len(names))],
        'tex': base64.b64encode(buf.getvalue()).decode(),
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
    img = Image.open(io.BytesIO(bv(j['images'][[im['name'].endswith('basecolor') for im in j['images']].index(True)]['bufferView']))).convert('RGB').resize((128, 128), Image.LANCZOS)
    buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    return {'prop': 1, 'nV': len(P2), 'nT': len(I) // 3, 'pos': b64(P2.astype(np.float32)), 'nrm': b64(np.round(N2 * 127).astype(np.int8)),
            'uv': b64(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)), 'idx': b64(I.astype(np.uint16)), 'tips': tips, 'tex': base64.b64encode(buf.getvalue()).decode()}
PROP_LEN = {'houyi_bow': 1.05}
out = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'props', '*.glb'))):
    k = os.path.splitext(os.path.basename(f))[0]; out['prop:' + k] = pack_prop(f, PROP_LEN.get(k, 1.0))
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', '*.glb'))):
    out[os.path.splitext(os.path.basename(f))[0]] = pack(f)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'models.js'), 'w').write('// generated by tools_pack_model.py from models/*.glb\nconst MESH_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print({k: (v['nV'], v['nT']) for k, v in out.items()}, os.path.getsize(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'models.js')) // 1024, 'KB')
