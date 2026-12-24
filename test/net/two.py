# nettwo.py games [park] [innings] [trace] : robots on two pages play whole games against each other; finds the first step where the two differ
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,subprocess,time,json,random
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]); PARKS=(sys.argv[2] if len(sys.argv)>2 else 'union').split(','); INN=int(sys.argv[3]) if len(sys.argv)>3 else 3; TR=len(sys.argv)>4 and sys.argv[4]=='trace'; SEED=int(sys.argv[5]) if len(sys.argv)>5 else 100; LIM=int(sys.argv[6]) if len(sys.argv)>6 else 240
port=8800+random.randint(0,150); srv=subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1); bot=open(HERE+'/bot.js').read()
if os.environ.get('WILD'): # managers who cannot leave anything alone
    for x,y in (('R() < 0.0035','R() < 0.03'),('30 + Math.floor(R() * 200)','8 + Math.floor(R() * 50)'),("if (R() < 0.004 && UI) x(['bunt'","if (R() < 0.03 && UI) x(['bunt'"),('if (R() < 0.006) { const r','if (R() < 0.03) { const r'),("if (R() < 0.004 && FLD.runners.length) x(['pick'","if (R() < 0.02 && FLD.runners.length) x(['pick'")): assert bot.count(x)==1,x; bot=bot.replace(x,y)
def quiet(t): return any(k in t for k in ('accounts','ERR_','404'))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--disable-renderer-backgrounding","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows"]); ctx=b.new_context(viewport={"width":180,"height":330}); er=[]; P=[]
    for i in (0,1):
        pg=ctx.new_page(); pg.on('pageerror',lambda e,i=i:er.append((i,(e.stack or str(e))[:900]))); pg.on('console',lambda m,i=i:er.append((i,m.text[:500])) if m.type=='error' and not quiet(m.text) else None)
        pg.goto(f"http://127.0.0.1:{port}/index.html",wait_until='commit'); pg.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden",timeout=90000); pg.evaluate("()=>{__hb.MAIN.frozen=true}"); pg.evaluate(bot); pg.set_default_timeout(0); P.append(pg)
    bad=0
    for g in range(N):
        park=PARKS[g%len(PARKS)]; seed=SEED+g; o={'seed':seed*7919,'innings':INN,'teams':['E','W'] if g%2 else ['W','E'],'ch':'c%d'%(port*100+g),'lag':6,'paint':[14,22] if not os.environ.get('WILD') else [3,5]}
        t=time.time()
        for i in (0,1): P[i].evaluate("([k,n,q])=>{const h=__hb;h.MAIN.toTitle();h.PARK.load(q);h.MAIN.startGame({team:n%2?'E':'W',innings:3,diff:'hard',first:n%3>0,cpuOnly:n%4>0});for(let i=0;i<n;i++){h.G.update(1/30);h.FX.update(1/30);h.ST.broken=n%5===0?1:h.ST.broken}h.MAIN.toTitle();h.PARK.load(k)}",[park,random.randint(300,4000),PARKS[random.randint(0,len(PARKS)-1)]]) # a past of its own for each of them
        wx=[None,'snow','fish','storm','wind','fog','rain'][seed%7]; [P[i].evaluate("w=>{__hb.MAIN.forceW8=w||undefined}",wx) for i in (0,1)] # and plenty of weather
        for i in (0,1): P[i].evaluate("([o,s,t])=>NB.start(o,s,t)",[dict(o,side=i,lines=None,paint=o['paint'][i]),seed*31+i,TR])
        for i in (0,1): P[i].evaluate("()=>{NB.stop=false;window._r=null;NB.run().then(r=>{window._r=r})}")
        done=[None,None]
        while time.time()-t<LIM:
            time.sleep(.15)
            for i in (0,1):
                if done[i] is None: done[i]=P[i].evaluate("window._r")
            if all(done): break
            if any(P[i].evaluate("__hb.NET.bad||NB.diff") for i in (0,1)):
                for i in (0,1): P[i].evaluate("NB.stop=true")
        if not all(done):
            for i in (0,1): P[i].evaluate("NB.stop=true"); print('   stuck',i,P[i].evaluate("()=>{const g=__hb.G;return [NB.state(0),{waitT:g.waitT,hp:!!g.heldPitch,cut:!!g.cut,scene:!!g.scene,intro:g.introT,hold:g.holdT,pad:g.padOpen,phaseT:g.phaseT,balls:g.balls,strikes:g.strikes,outs:g.outs,bat:g.batter&&g.batter.id,may:[__hb.NET.may(0),__hb.NET.may(1)],myq:__hb.NET.my.q.length,mn:__hb.NET.my.n,hn:__hb.NET.his.n,at:[...__hb.NET.my.at.keys()].slice(0,4)}]}"))
        A,B=[{r[0]:r for r in P[i].evaluate("NB.rows()")} for i in (0,1)]; ks=sorted(set(A)&set(B)); first=next((k for k in ks if A[k]!=B[k]),None)
        print(f"game {g} {park} {wx} {round(time.time()-t)}s steps {done[0] and done[0]['step']}/{done[1] and done[1]['step']} score {done[0] and done[0]['score']}/{done[1] and done[1]['score']} over {done[0] and done[0]['over']} {done[1] and done[1]['over']} late {done[0] and done[0]['late']},{done[1] and done[1]['late']} first difference {first} of {ks[0] if ks else 0}..{ks[-1] if ks else 0}", '' if done[0] and done[0]['over'] else done, flush=True)
        bd=P[0].evaluate("__hb.NET.bad") or P[1].evaluate("__hb.NET.bad")
        if bd and first is None:
            bad+=1; L=[P[i].evaluate("s=>NB.listAt(s)",bd) for i in (0,1)]
            if all(L): print('   state differs:',[(j,x,y,L[0][max(0,j-6):j]) for j,(x,y) in enumerate(zip(*L)) if x!=y][:6], len(L[0]),len(L[1]))
            else: print('   lists',[bool(x) for x in L])
        if first is not None:
            bad+=1; print('   A',A[first],'\n   B',B[first]); prev=[k for k in ks if k<first][-1:]
            if TR:
                T=[dict((s,x) for s,x in P[i].evaluate("NB.tr()")) for i in (0,1)]; a,c=T[0].get(first),T[1].get(first)
                if a is None: print('   no trace kept for that step', list(T[0])[:1],list(T[0])[-1:])
                else:
                    n=next((j for j in range(max(len(a),len(c))) if j>=len(a) or j>=len(c) or a[j]!=c[j]),None); print('   dice thrown',len(a),len(c),'first other at',n); print('   A:',a[n] if n is not None and n<len(a) else '-'); print('   B:',c[n] if n is not None and n<len(c) else '-')
        for e in er[:6]: print('   !!',e)
        er.clear()
        if bad>=(3 if not TR else 1): break
    b.close()
finally: srv.kill()
print('bad',bad)
