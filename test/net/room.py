# room.py [minutes] : the version inside Claude: pages in one room of the platform (made up here after its description). Coming, going, coming back; then so many minutes of pages lost at random
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome'); PAGE=os.environ.get('PAGE','index.html')
import sys,time,random,subprocess
from playwright.sync_api import sync_playwright
bot=open(HERE+'/bot.js').read().replace("return {\n    pitch()","return {\n    act: () => B.act(),\n    pitch()"); mock=open(HERE+'/room_mock.js').read()
port=9900+random.randint(0,60); rp=port+80; S=[subprocess.Popen(['node',HERE+'/room_srv.js',str(rp)],stdout=subprocess.DEVNULL),subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]; time.sleep(1.5); er=[]
ST="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.NET.on,h.NET.no,h.SIM.step,g&&g.phase,g&&g.teams.map(t=>t.runs),h.NET.bad,h.NET.heals,+h.NET.stall.toFixed(1),h.NET.delay,Math.round(h.NET.rtt*1000),RSTAT]}"; SAY="document.querySelector('.ntSay').textContent"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--disable-renderer-backgrounding","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows"])
    def page(no=False,c=None):
        if not c: c=b.new_context(viewport={"width":200,"height":360}); c.add_init_script(f"window.RPORT={rp};window.NOROOM={'true' if no else 'false'};"+mock)
        pg=c.new_page(); pg.on('pageerror',lambda e:er.append((e.stack or str(e))[:500])); pg.on('console',lambda m:er.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else None); go(pg); return pg
    def go(pg,again=False): (pg.reload if again else lambda **k: pg.goto(f'http://127.0.0.1:{port}/{PAGE}',**k))(wait_until='commit'); pg.wait_for_function("window.__hb",timeout=90000); pg.set_default_timeout(40000)
    def robot(q): q.evaluate(bot); q.evaluate("()=>{__hb.MAIN.render=()=>{};setInterval(()=>{if(__hb.NET.on)NB.act()},8)}")
    def join(q,code): q.evaluate("c=>{__hb.ROOM.door();__hb.ROOM.join(c)}",code)
    N=page(True); N.wait_for_timeout(1500); N.evaluate("()=>{__hb.ROOM.door();__hb.ROOM.invite()}"); N.wait_for_timeout(1500); print('no room:',N.evaluate(SAY)); N.context.close()
    A=page(); B=page(); A.wait_for_timeout(1500); print('kind',A.evaluate("__hb.LINK.kind()")); join(B,'1111'); B.wait_for_function("__hb.ROOM.st==='door'"); print('nobody:',B.evaluate(SAY))
    A.evaluate("()=>{__hb.ROOM.door();__hb.UI.opts.innings=9;__hb.ROOM.invite()}"); A.wait_for_function("__hb.ROOM.st==='open'"); code=A.evaluate("__hb.ROOM.code"); join(B,code); A.wait_for_function("__hb.ROOM.st==='room'"); B.wait_for_function("__hb.ROOM.st==='room'"); print('met:',A.evaluate(SAY),'|',B.evaluate(SAY))
    C=page(); C.wait_for_timeout(1000); t=time.time(); join(C,code); C.wait_for_function("__hb.ROOM.st==='door'"); print('a third one:',C.evaluate(SAY),round(time.time()-t,1),'s')
    B.evaluate("()=>document.querySelector('#netBack').click()"); A.wait_for_function("__hb.ROOM.st==='open'"); print('the guest has left:',A.evaluate(SAY)); t=time.time(); join(C,code); A.wait_for_function("__hb.ROOM.st==='room'"); C.wait_for_function("__hb.ROOM.st==='room'"); print('another one comes to the same number:',round(time.time()-t,1),'s',A.evaluate(SAY)); B.context.close(); B=C
    A.evaluate("__hb.ROOM.ready()"); B.evaluate("__hb.ROOM.ready()"); A.wait_for_function("__hb.NET.on"); B.wait_for_function("__hb.NET.on")
    for q in (A,B): robot(q)
    for t in range(3): A.wait_for_timeout(5000); print('A',A.evaluate(ST),'\nB',B.evaluate(ST))
    A.evaluate("()=>{__hb.G.teams[0].runs+=3}"); A.wait_for_function("__hb.NET.heals>0&&__hb.SIM.step>200",timeout=60000); print("made to differ, and mended\nA",A.evaluate(ST),'\nB',B.evaluate(ST))
    def back(X,Y,t,why):
        n=Y.evaluate("__hb.NET.no")
        try: X.wait_for_function("__hb.NET.on&&__hb.NET.no%1>0&&__hb.SIM.step>60"); Y.wait_for_function("__hb.NET.on&&__hb.SIM.step>60"); print(why,'back after',round(time.time()-t,1),'s',X.evaluate("__hb.NET.no"),Y.evaluate("__hb.NET.no"))
        except Exception: print(why,'NOT BACK\n ',X.evaluate(ST),X.evaluate(SAY),'\n ',Y.evaluate(ST))
    t=time.time(); go(B,True); back(B,A,t,'guest, page loaded again:'); robot(B); A.wait_for_timeout(5000); t=time.time(); go(A,True); back(A,B,t,'host, page loaded again:'); robot(A); A.wait_for_timeout(5000)
    c=B.context; B.close(); A.wait_for_timeout(1500); t=time.time(); B=page(c=c); B.wait_for_function("!document.querySelector('#netBox').hidden"); B.evaluate("()=>document.querySelector('#netBox button').click()"); back(B,A,t,'guest, page shut and opened anew:'); robot(B); A.wait_for_timeout(5000)
    B.context.close(); t=time.time(); B=page(); B.wait_for_timeout(500); join(B,code); back(B,A,t,'guest, from another browser with the number:'); robot(B); A.wait_for_timeout(4000)
    R=random.Random(7); P=[A,B]; t0=time.time(); n=bad=0; W=[]
    while len(sys.argv)>1 and time.time()-t0<float(sys.argv[1])*60 and bad<2:
        k=R.choice(['again','again','anew','other']); i=1 if k=='other' else R.randint(0,1); X=P[i]; t=time.time()
        if k=='again': go(X,True)
        elif k=='anew': c=X.context; X.close(); X=P[i]=page(c=c); X.wait_for_function("!document.querySelector('#netBox').hidden"); X.evaluate("()=>document.querySelector('#netBox button').click()")
        else: X.context.close(); X=P[i]=page(); X.wait_for_timeout(400); join(X,code)
        robot(X); ok=False
        while time.time()-t<50 and not ok:
            a=[q.evaluate("()=>[__hb.NET.on,__hb.NET.no,__hb.SIM.step,__hb.ROOM.st]") for q in P]; P[0].wait_for_timeout(1200); d=[q.evaluate("()=>[__hb.NET.on,__hb.NET.no,__hb.SIM.step,__hb.ROOM.st]") for q in P]; ok=all(q[0] and q[3]=='play' for q in d) and d[0][1]==d[1][1]==a[0][1] and all(d[j][2]>a[j][2]+20 for j in (0,1))
        n+=1; W.append(time.time()-t); print(n,k,'host' if i==0 else 'guest','goes on after' if ok else '!!! DOES NOT GO ON',round(W[-1],1),'s',d,flush=True); bad+=not ok; P[0].wait_for_timeout(R.choice([200,1500,4000]))
    A,B=P
    if n: print('lost',n,'stuck',bad,'longest',round(max(W),1),'s')
    B.evaluate("()=>__hb.MAIN.toTitle()"); A.wait_for_timeout(2500); print('he left:',A.evaluate("[document.querySelector('#netBox').hidden,document.querySelector('#netBox p').textContent,RSTAT]"))
    for e in er[:8]: print('!!',e)
    b.close()
finally:
    for s in S: s.kill()
