# starts.py N loss : N times from the letter to the first step, then N rematches in a row, over a line that loses a lot. Nobody may be left standing
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time,random; sys.path.insert(0,HERE); from pair import pair
ST="()=>{const h=__hb,g=h.G,L=h.ROOM.L;return JSON.stringify({st:h.ROOM.st,ok:h.ROOM.ok,hisok:h.ROOM.him&&h.ROOM.him.ok,no:h.ROOM.no,hisno:h.ROOM.him&&h.ROOM.him.no,on:h.NET.on,nno:h.NET.no,step:h.SIM.step,ph:g&&g.phase,say:document.querySelector('.ntSay').textContent,go:h.ROOM.go&&h.ROOM.go.no,set:h.ROOM.set,line:L&&{c:!!L.c,open:L.c&&L.c.open,full:L.full,dead:L.dead,p:L.p&&[L.p.id,L.p.disconnected,L.p.destroyed]},gone:h.ROOM.gone,seen:Math.round(performance.now()-h.ROOM.seenAt)})}"
N=int(sys.argv[1]) if len(sys.argv)>1 else 25; loss=float(sys.argv[2]) if len(sys.argv)>2 else 0.15; bad=0
def out(k,why,A,B,er,t): print(k,'FAILED',why,round(time.time()-t,1),'s\n  A',A.evaluate(ST),'\n  B',B.evaluate(ST),er[-3:],flush=True)
with pair(lag=40,jit=15,loss=loss,inn=3,start=False) as (A,B,er):
    for p in (A,B): p.evaluate("()=>{__hb.MAIN.render=()=>{}}")
    T=[]
    for k in range(N):
        t=time.time(); step='open'
        try:
            A.evaluate("()=>{const R=__hb.ROOM;R.door();__hb.UI.opts.innings=3;R.invite()}"); A.wait_for_function("__hb.ROOM.st==='open'",timeout=15000); code=A.evaluate("__hb.ROOM.code"); step='room'; B.evaluate("c=>{__hb.ROOM.door();__hb.ROOM.join(c)}",code); A.wait_for_function("__hb.ROOM.st==='room'",timeout=20000); B.wait_for_function("__hb.ROOM.st==='room'",timeout=20000); step='play'
            A.evaluate("__hb.ROOM.ready()"); B.evaluate("__hb.ROOM.ready()")
            for p in (A,B): p.wait_for_function("__hb.NET.on&&__hb.SIM.step>3",timeout=15000)
            T.append(time.time()-t)
        except Exception: bad+=1; out(k,step,A,B,er,t)
        if k<N-1:
            for p in ((A,B) if k%2 else (B,A)): p.evaluate("()=>__hb.MAIN.toTitle()"); p.wait_for_timeout(300 if k%3 else 20)
            A.wait_for_timeout(700)
    T.sort(); print('starts',N,'failed',bad,'median',round(T[len(T)//2],1),'s, worst',round(T[-1],1),'s',er[:4]); T=[]; bad=0
    for k in range(N):
        A.wait_for_timeout(random.choice([100,600,1500])); no=A.evaluate("__hb.ROOM.no")+1
        for p in (A,B): p.evaluate("()=>{if(__hb.NET.on)__hb.NET.finish()}")
        A.wait_for_timeout(random.choice([20,300,900])); t=time.time(); q=[A,B]; random.shuffle(q)
        try:
            q[0].evaluate("__hb.ROOM.ready()"); A.wait_for_timeout(random.choice([0,50,800])); q[1].evaluate("__hb.ROOM.ready()")
            for p in (A,B): p.wait_for_function("n=>__hb.NET.on&&__hb.NET.no===n&&__hb.SIM.step>3",arg=no,timeout=15000)
            T.append(time.time()-t)
        except Exception: bad+=1; out(k,'rematch',A,B,er,t); break
    T.sort(); print('rematches',N,'failed',bad,'median',round(T[len(T)//2],1) if T else '-','s, worst',round(T[-1],1) if T else '-','s',er[:4])
