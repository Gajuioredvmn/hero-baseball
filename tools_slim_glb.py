# shrinks a Meshy GLB in place for the repo: mesh + rig, one 1024 px JPEG colour texture, no bundled clips
import struct, json, io, sys
from PIL import Image
for f in sys.argv[1:]:
    d = open(f, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + L]); b0 = 28 + L; out = b''; views = []; vm = {}
    j.pop('animations', None)
    def bv(i): v = j['bufferViews'][i]; o = b0 + v.get('byteOffset', 0); return d[o:o + v['byteLength']]
    def put(b, extra={}):
        global out
        while len(out) % 4: out += b'\0'
        views.append(dict(extra, buffer=0, byteOffset=len(out), byteLength=len(b))); out += b; return len(views) - 1
    prim = j['meshes'][0]['primitives'][0]; acc = set(prim['attributes'].values()) | {prim['indices']}
    if j.get('skins'): acc.add(j['skins'][0]['inverseBindMatrices'])
    t = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    im = Image.open(io.BytesIO(bv(j['images'][t]['bufferView']))).convert('RGB').resize((1024, 1024), Image.LANCZOS); bio = io.BytesIO(); im.save(bio, 'JPEG', quality=92)
    keep = sorted(acc); am = {a: i for i, a in enumerate(keep)}; na = []
    for a in keep:
        x = dict(j['accessors'][a]); v = x['bufferView']
        if v not in vm: vm[v] = put(bv(v), {k: j['bufferViews'][v][k] for k in ('byteStride', 'target') if k in j['bufferViews'][v]})
        x['bufferView'] = vm[v]; na.append(x)
    j['images'] = [{'name': 'basecolor', 'mimeType': 'image/jpeg', 'bufferView': put(bio.getvalue())}]; j['textures'] = [{'source': 0}]
    j['materials'] = [{'name': 'm', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}]
    prim['attributes'] = {k: am[v] for k, v in prim['attributes'].items()}; prim['indices'] = am[prim['indices']]; prim['material'] = 0
    if j.get('skins'): j['skins'][0]['inverseBindMatrices'] = am[j['skins'][0]['inverseBindMatrices']]
    j['accessors'] = na; j['bufferViews'] = views
    for k in ('extensionsUsed', 'extensionsRequired', 'samplers'): j.pop(k, None)
    while len(out) % 4: out += b'\0'
    j['buffers'] = [{'byteLength': len(out)}]; J = json.dumps(j).encode(); J += b' ' * (-len(J) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + out)
