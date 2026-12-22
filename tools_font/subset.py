# Builds src/fonts.css: the two typefaces of the game, cut down to the characters the game really uses.
#   python3 tools_font/subset.py <dir with unpacked @fontsource packages>
# Potta One (OFL, go108go) for big comic words, Chiron GoRound TC (OFL, Chiron Fonts) for everything else.
import sys, os, re, glob, base64, io, string
from fontTools.ttLib import TTFont
from fontTools import subset, merge
root = sys.argv[1]; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''
for f in glob.glob(here + '/src/*'):
    b = os.path.basename(f)
    if b in ('models.js', 'fonts.css'): continue
    t = open(f, encoding='utf-8').read()
    text += t[t.find('LYRICS'):] if b == 'sounds.js' else t
chars = {c for c in text if ord(c) > 0x7f} | set(string.printable) | set('，。、！？：；「」『』（）《》〈〉…—～・·％＋－×／０１２３４５６７８９▲▼▶◀★☆♪♫●○◎')
def cut(pkg, weight, name, want):
    parts = []; got = set()
    for f in sorted(glob.glob(f'{root}/{pkg}/package/files/{pkg}-*-{weight}-normal.woff2'), key=lambda p: (not re.search(r'-(\d+)-\d+-normal', p), p)):
        T = TTFont(f); cm = set(T.getBestCmap()); need = {ord(c) for c in want} & cm - got
        if not need: continue
        got |= need; o = subset.Options(); o.layout_features = []; o.hinting = False; o.name_IDs = [0, 13]; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'BASE', 'vhea', 'vmtx', 'VORG', 'kern', 'DSIG', 'gasp', 'STAT', 'meta']
        s = subset.Subsetter(o); s.populate(unicodes=need); s.subset(T); p = f'/tmp/_{name}_{len(parts)}.ttf'; T.flavor = None; T.save(p); parts.append(p)
    M = merge.Merger(); F = M.merge(parts) if len(parts) > 1 else TTFont(parts[0])
    F.flavor = 'woff2'; b = io.BytesIO(); F.save(b); b = b.getvalue(); miss = [c for c in want if ord(c) not in got and ord(c) > 0x20]
    print(name, 'glyphs', len(got), 'KB', len(b) // 1024, 'missing', ''.join(sorted(miss))[:120]); return b
out = '/* Potta One and Chiron GoRound TC, SIL Open Font License 1.1, subset by tools_font/subset.py */\n'
for fam, pkg, w in (('HB Pop', 'potta-one', 400), ('HB Round', 'chiron-goround-tc', int(sys.argv[2]) if len(sys.argv) > 2 else 800)):
    b = cut(pkg, w, fam.replace(' ', ''), chars); out += f"@font-face {{ font-family: '{fam}'; font-weight: 100 900; font-display: block; src: url(data:font/woff2;base64,{base64.b64encode(b).decode()}) format('woff2'); }}\n"
open(here + '/src/fonts.css', 'w', encoding='utf-8').write(out); print('fonts.css', len(out) // 1024, 'KB')
