# solo.py games [park,park] [innings] [seed] [paint every so many steps] : each of two pages plays the whole game by itself, with both robots, from the same seeds, but with a past of its own and seen from the other side.
# Ten times as fast as two.py. A difference or an error comes back every time, so it is played again and traced to the very line
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,subprocess,time,json,random
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]); PARKS=(sys.argv[2] if len(sys.argv)>2 else 'union,ryugu,meikai,kaen,tenku,yoichi').split(','); INN=int(sys.argv[3]) if len(sys.argv)>3 else 3; SEED=int(sys.argv[4]) if len(sys.argv)>4 else 1; PAINT=int(sys.argv[5]) if len(sys.argv)>5 else 25; ALL=['union','ryugu','meikai','kaen','tenku','yoichi']; WX=[None,'snow','fish','storm','wind','fog','rain']
bot=open(HERE+'/bot.js').read()
if os.environ.get('WILD'): # managers who cannot leave anything alone
    for x,y in (('R() < 0.0035','R() < 0.03'),('30 + Math.floor(R() * 200)','8 + Math.floor(R() * 50)'),("if (R() < 0.004 && UI) x(['bunt'","if (R() < 0.03 && UI) x(['bunt'"),('if (R() < 0.006) { const r','if (R() < 0.03) { const r'),("if (R() < 0.004 && FLD.runners.length) x(['pick'","if (R() < 0.02 && FLD.runners.length) x(['pick'")): assert bot.count(x)==1,x; bot=bot.replace(x,y)
port=9200+random.randint(0,190); srv=subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1); bad=0
PAST="([n,q,w,s])=>{const h=__hb;h.RNG.set(s);h.PARK.load(q);h.MAIN.forceW8=w||undefined;h.MAIN.startGame({team:n%2?'E':'W',innings:3,diff:'hard',first:n%3>0,cpuOnly:n%4>0});if(n%5<2)h.G.autoAll=false;for(let i=0;i<n;i++){h.G.update(1/30);h.FX.update(1/30);h.ST.broken=n%5===0?1:h.ST.broken}h.MAIN.toTitle()}"
def play(B,g,trace=0):
    seed=SEED+g; park=PARKS[g%len(PARKS)]; q=random.Random(seed*13); wx=q.choice(WX+[None]*3); er=[]; P=[]; o={'seed':seed*7919,'innings':INN,'teams':['E','W'] if q.random()<.5 else ['W','E'],'paint':PAINT}
    for i in (0,1):
        r=random.Random(seed*2+i); c=B[i].new_context(viewport={"width":180,"height":330}); pg=c.new_page(); pg.set_default_timeout(0); pg.on('console',lambda m,i=i:er.append((i,m.text[:900])) if m.type=='error' and not any(k in m.text for k in ('accounts','ERR_','404')) else None); pg.goto(f"http://127.0.0.1:{port}/index.html",wait_until='commit'); pg.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden"); pg.evaluate("()=>{__hb.MAIN.frozen=true}"); pg.evaluate(bot); P.append(pg)
        if r.random()<.7: pg.evaluate(PAST,[r.randint(100,2500),r.choice(ALL),r.choice(WX),seed+i])
        pg.evaluate("([k,w])=>{__hb.PARK.load(k);__hb.MAIN.forceW8=w||undefined}",[park,wx]); pg.evaluate("([o,s,m,p,t])=>{window._r=null;setTimeout(()=>{window._r=NB.solo(o,s,m,p,t)},0)}",[dict(o,side=i),seed*31,60000*INN,seed*5+i,trace])
    a=[p.wait_for_function("window._r").json_value() for p in P]
    for p in P: p.context.close()
    return park,wx,a,er
try:
  with sync_playwright() as p:
    B=[p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]) for _ in (0,1)]; tot=0
    for g in range(N):
        t=time.time(); park,wx,a,er=play(B,g); x,y=a[0]['out'],a[1]['out']; d=next((k for k in range(1,min(len(x),len(y))) if x[k]!=y[k]),None); tot+=a[0]['step']
        print(f"{SEED+g} {park} {wx} {round(time.time()-t)}s steps {a[0]['step']}/{a[1]['step']} score {a[0]['score']}/{a[1]['score']} {a[0]['inn']} {a[0]['phase']}",'the same' if d is None and len(x)==len(y) else f'DIFFERENT from step {d} on',flush=True)
        for i in (0,1):
            if a[i]['err']: print('   !! page',i,a[i]['err'][:3],'\n     ',a[i]['err'][3].replace('\n','\n      '),flush=True)
            if a[i]['on'] and not a[i]['err']: print('   !! page',i,'never came to the end',a[i]['tail'][-1:],flush=True)
        for e in er[:4]: print('   !!',e)
        bad+=bool(d or a[0]['err'] or a[1]['err'] or er or a[0]['on'])
        if d and not (a[0]['err'] or a[1]['err']):
            _,_,a,_=play(B,g,d); T=[dict((s,l) for s,l in q['tr']) for q in a]; u,v=T[0].get(d,[]),T[1].get(d,[]); n=next((j for j in range(max(len(u),len(v))) if j>=len(u) or j>=len(v) or u[j]!=v[j]),None); print('   again:',a[0]['tail'][-2:],'\n         ',a[1]['tail'][-2:],'\n   dice thrown',len(u),len(v),'first other at',n)
            for k in ('ball','pitch'):
                if a[0][k]!=a[1][k]: print('  ',k,'A',str(a[0][k])[:700],'\n       ','B',str(a[1][k])[:700])
            for m,w in zip(a[0]['men'] or [],a[1]['men'] or []):
                if m!=w: print('   A',m,'\n   B',w)
            if n is not None: print('   A:',u[n] if n<len(u) else '-','\n   B:',v[n] if n<len(v) else '-',flush=True)
    for b in B: b.close()
finally: srv.kill()
print('games',N,'steps',tot,'bad',bad)
