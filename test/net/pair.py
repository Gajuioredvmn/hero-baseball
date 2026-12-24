# npair.py : two pages in one room over the make-believe line. import and use: with pair(W,H,lag,jit,loss) as (A,B,er): ...
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,subprocess,time,random,contextlib
from playwright.sync_api import sync_playwright
SIM=open(HERE+'/slow_line.js').read()
@contextlib.contextmanager
def pair(W=180,H=330,lag=60,jit=20,loss=0.02,inn=1,park='union',start=True,quality='low',two=False):
    port=9500+random.randint(0,300); ps=port-450; sig=subprocess.Popen(['node',HERE+'/sig_srv.js',str(ps)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); srv=subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(2); er=[]
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--disable-renderer-backgrounding","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows"]); P=[]
            for i in (0,1):
                pg=b.new_context(viewport={"width":W,"height":H},has_touch=True).new_page(); pg.on('pageerror',lambda e,i=i:er.append((i,(e.stack or str(e))[:700]))); pg.on('console',lambda m,i=i:er.append((i,m.text[:500])) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else None)
                pg.goto(f'http://127.0.0.1:{port}/index.html?peer=127.0.0.1:{ps}',wait_until='commit'); pg.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden",timeout=90000); pg.evaluate("q=>{__hb.R.quality=q;__hb.MAIN.resize()}",quality); pg.evaluate("s=>{window.NSIM=s}",{'lag':lag,'jit':jit,'loss':loss}); pg.evaluate(SIM); pg.set_default_timeout(60000); P.append(pg)
            A,B=P
            if start:
                A.evaluate("([n,k])=>{const R=__hb.ROOM;R.door();__hb.TOUR.pick=k;__hb.UI.opts.innings=n;R.invite()}",[inn,park]); A.wait_for_function("__hb.ROOM.st==='open'"); code=A.evaluate("__hb.ROOM.code"); B.evaluate("c=>{__hb.ROOM.door();__hb.ROOM.join(c)}",code); A.wait_for_function("__hb.ROOM.st==='room'"); B.wait_for_function("__hb.ROOM.st==='room'")
                A.evaluate("__hb.ROOM.ready()"); B.evaluate("__hb.ROOM.ready()"); A.wait_for_function("__hb.NET.on"); B.wait_for_function("__hb.NET.on")
            yield A,B,er
            b.close()
    finally: srv.kill(); sig.kill()
