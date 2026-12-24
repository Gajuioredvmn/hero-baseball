import sys, os, time, hashlib
ORDER = ['sim.js','math.js','gl.js','stadium.js','post.js','pixel.js','models.js','facedata.js','face.js','mesh.js','toon.js','crowd.js','stands.js','props.js','props2.js','spirits.js','parks.js','park_sea.js','park_hades.js','park_fire.js','park_sky.js','park_night.js','stage.js','anim.js','heroes.js','moves.js','mood.js','fx.js','speed.js','sounds.js','audio.js','physics.js','field.js','abilities.js','specials.js','specialfx.js','ai.js','input.js','tactics.js','game.js','show.js','clashgods.js','clashtricks.js','clash.js','emotes.js','gags.js','gags2.js','tricks.js','tricks2.js','fieldcam.js','ui.js','parkpics.js','tour.js','board.js','records.js','net.js','link.js','lobby.js','main.js']
def b36(n):
    s = ''
    while n: n, r = divmod(n, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s or '0'
def build(entry=None, out='dist/index.html', extra=None):
    src = ''
    for f in ORDER:
        p = os.path.join('src', f)
        if f == 'main.js' and entry: p = entry
        if os.path.exists(p):
            src += f'\n// ---- {f} ----\n' + open(p, encoding='utf-8').read()
    if extra:
        for e in extra: src += f'\n// ---- {e} ----\n' + open(e, encoding='utf-8').read()
    css = ''.join(open(f, encoding='utf-8').read() for f in ('src/fonts.css', 'src/style.css') if os.path.exists(f))
    body = open('src/body.html', encoding='utf-8').read() if os.path.exists('src/body.html') else '<canvas id="gl"></canvas>'
    # two phones can only play together if both have the same game: minutes since 1970, and a fingerprint
    src = src.replace('__BUILD__', b36(int(time.time() // 60)) + '.' + hashlib.sha1(src.encode()).hexdigest()[:8])
    head = open('src/head.html', encoding='utf-8').read() if os.path.exists('src/head.html') else '<title>英雄棒球大戰</title>'
    # a whole page: without the viewport line a phone would lay the game out as wide as a desktop
    top = ('<!DOCTYPE html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>\n')
    html = top + head + '\n<style>\n' + css + '\n</style>\n</head><body>\n' + body + '\n<script>\n(function(){\n"use strict";\n' + src + '\n})();\n</script>\n</body></html>\n'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(html)
    print('built', out, len(html)//1024, 'KB')
if __name__ == '__main__':
    entry = sys.argv[1] if len(sys.argv) > 1 else None
    out = sys.argv[2] if len(sys.argv) > 2 else 'dist/index.html'
    build(entry, out)
