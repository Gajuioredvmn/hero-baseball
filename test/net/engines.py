# cross.py secs [park] [innings] [games] : a phone with Chrome's engine against one with Safari's: do both work out the same game?
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,time,random,subprocess,json; sys.path.insert(0,HERE); from wk import WK
from playwright.sync_api import sync_playwright
secs=int(sys.argv[1]); parks=(sys.argv[2] if len(sys.argv)>2 else 'union').split(','); inn=int(sys.argv[3]) if len(sys.argv)>3 else 3
port=9900+random.randint(0,60); rp=port+80; bot=open(HERE+'/bot.js').read().replace("return {\n    pitch()","return {\n    act: () => B.act(),\n    pitch()"); mock=open(HERE+'/room_mock.js').read()
s=open(ROOT+'/dist/index.html',encoding='utf-8').read(); k='<meta charset="utf-8">'; open(ROOT+'/dist/mock.html','w',encoding='utf-8').write(s.replace(k,k+f'<script>window.RPORT={rp};'+mock+';window.ERR=[];addEventListener("error",e=>ERR.push(String(e.error&&e.error.stack||e.message).slice(0,500)));const ce=console.error;console.error=(...a)=>{ERR.push(a.join(" ").slice(0,300));ce(...a)}</script>',1))
S=[subprocess.Popen(['node',HERE+'/room_srv.js',str(rp)],stdout=subprocess.DEVNULL),subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]; time.sleep(1.5); w=None
PROBE="""()=>{const H=__hb;window.RW=[];window.LS={};H.MAIN.r0=H.MAIN.r0||H.MAIN.render;let n=0;H.MAIN.render=function(){if(++n%6===0)H.MAIN.r0.call(H.MAIN)};H.NET.heal=()=>{};H.NET.probe=()=>{const b=H.FLD.ball,g=H.G,c=H.CLASH.c;RW.push([H.SIM.step,H.RNG.get(),g?g.phase:'-',c?(c.D?c.x:-c.x):b.pos[0],c?c.st:b.pos[2],g?g.phaseT:0,g&&g.batter?g.batter.pos[0]:0]);if(RW.length>9000)RW.splice(0,3000);if(H.NET.hashAt===H.SIM.step){LS[H.SIM.step]=H.stateList();const k=Object.keys(LS);if(k.length>30)delete LS[k[0]]}};clearInterval(window.BT);window.BT=setInterval(()=>{if(H.NET.on)NB.act()},8)}"""
ST="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.NET.on,h.SIM.step,g&&g.phase,g&&[g.inning,g.half,g.outs],g&&g.teams.map(t=>t.runs),h.NET.bad,+h.NET.stall.toFixed(1),h.MAIN.frameN]}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); A=b.new_page(viewport={"width":300,"height":560}); A.goto(f'http://127.0.0.1:{port}/mock.html',wait_until='commit'); A.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden",timeout=90000); w=WK(300,560); w.goto(f'http://127.0.0.1:{port}/mock.html'); w.wait("!!(window.__hb&&!document.querySelector('#scrTitle').hidden)",90)
    for q in (A,w): q.evaluate("()=>{__hb.R.quality='low';__hb.MAIN.resize()}"); q.evaluate("()=>{"+bot+";return 0}")
    for gi,park in enumerate(parks):
        print('next',park,flush=True); A.evaluate("([n,k])=>{const R=__hb.ROOM;__hb.MAIN.toTitle();R.door();__hb.TOUR.pick=k;__hb.UI.opts.innings=n;R.invite()}",[inn,park]); A.wait_for_function("__hb.ROOM.st==='open'",timeout=20000); code=A.evaluate("__hb.ROOM.code"); print('open',code,flush=True); w.evaluate("()=>{__hb.MAIN.toTitle();return 0}"); print('title',flush=True); w.evaluate("()=>{__hb.ROOM.door();return 0}"); print('door',flush=True); w.evaluate("c=>{__hb.ROOM.join(c);return 0}",code); print('join',flush=True); A.wait_for_function("__hb.ROOM.st==='room'",timeout=20000); w.wait("__hb.ROOM.st==='room'",20)
        print('met',flush=True)
        for q in (A,w): q.evaluate("()=>{__hb.ROOM.ready();return 0}")
        print('ready',flush=True)
        A.wait_for_function("__hb.NET.on",timeout=30000); w.wait("__hb.NET.on",30)
        for q in (A,w): q.evaluate(PROBE)
        t=time.time()
        while time.time()-t<secs:
            A.wait_for_timeout(3000); a,c=A.evaluate(ST),w.evaluate(ST)
            if a[6] or c[6] or a[0]=='after' or not a[1]: break
        print(park,'Chrome',a,'\n      WebKit',c); X,Y=[{r[0]:r for r in q.evaluate("()=>RW")} for q in (A,w)]; ks=sorted(set(X)&set(Y)); d=next((k for k in ks if X[k]!=Y[k]),None); print('      steps compared',len(ks),ks[:1],ks[-1:],'first difference',d)
        if d: print('   C',X[d],'\n   W',Y[d]); print('   before',X.get(d-1),Y.get(d-1))
        bad=a[6] or c[6]
        if bad:
            L=[q.evaluate("k=>LS[k]||null",bad) for q in (A,w)]; print('   state differs:',[(j,x,y,L[0][max(0,j-5):j]) for j,(x,y) in enumerate(zip(*L)) if x!=y][:6] if all(L) else [bool(x) for x in L])
        for q,n in ((A,'C'),(w,'W')):
            for e in (q.evaluate("()=>{const e=ERR;ERR=[];return e}") or [])[:4]: print('   !!',n,e[:400])
        if d or bad: break
    b.close()
finally:
    if w: w.close()
    for q in S: q.kill()
