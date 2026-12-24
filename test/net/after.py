# the end of a game: the line goes dead at the very last moment; then a page is lost while the paper is being read; then both lose theirs
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time; sys.path.insert(0,HERE); from pair import pair,SIM
exec(open(HERE+'/reload.py').read().split("with pair(")[0]); L={'lag':40,'jit':15,'loss':0.05}
S="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.ROOM.no,h.ROOM.lost,h.ROOM.him&&[h.ROOM.him.no,h.ROOM.him.over],h.NET.on,h.NET.no,h.SIM.step,g&&g.phase,g&&g.teams.map(t=>t.runs),!!h.NET.tail,document.querySelector('.ntSay').textContent,document.querySelector('.nwNet').textContent,document.querySelector('#netBox').hidden]}"
def again(X): X.reload(wait_until='commit'); X.wait_for_function("window.__hb",timeout=60000); X.evaluate("s=>{window.NSIM=s}",L); X.evaluate(SIM)
def start(A,B,n,why):
    t=time.time()
    try:
        A.evaluate("__hb.ROOM.ready()"); B.wait_for_timeout(300); B.evaluate("__hb.ROOM.ready()")
        for p in (A,B): p.wait_for_function("n=>__hb.NET.on&&__hb.NET.no===n&&__hb.SIM.step>5",arg=n,timeout=20000)
        print(why,': game',n,'has begun after',round(time.time()-t,1),'s')
    except Exception: print(why,': DOES NOT BEGIN\n ',A.evaluate(S),'\n ',B.evaluate(S))
with pair(lag=40,jit=15,loss=0.05,inn=1,park=sys.argv[1] if len(sys.argv)>1 else 'union') as (A,B,er):
    P=[A,B]; n=1
    for k in range(int(sys.argv[2]) if len(sys.argv)>2 else 2):
        X,Y=(A,B) if k%2==0 else (B,A); robot(A); robot(B)
        X.evaluate("()=>{const N=__hb.NET,f=N.finish;N.finish=function(){N.finish=f;NSIM.cut=true;window.CUT=__hb.SIM.step;setTimeout(()=>{NSIM.cut=false},4000);return f.call(this)}}"); t=time.time()
        try: X.wait_for_function("window.CUT",timeout=600000); a=Y.evaluate(S); t=time.time(); Y.wait_for_function("__hb.ROOM.st==='after'",timeout=25000); print('cut at the last moment: step',X.evaluate("CUT"),'the other one was at',a[6],a[7],'and got there after',round(time.time()-t,1),'s',X.evaluate("[__hb.NET.ended.score,!!__hb.NET.tail]"),Y.evaluate("__hb.NET.ended.score"))
        except Exception: print('STUCK at the end',X.evaluate(S),Y.evaluate(S))
        X.evaluate("()=>{window.CUT=0}"); A.wait_for_timeout(5000); print('  the last word is no longer repeated:',[not p.evaluate("!!__hb.NET.tail") for p in P])
        Z=B if k%2==0 else A; again(Z); Z.wait_for_timeout(5000); print('  page lost after the game:',Z.evaluate(S)); print('  the other one:',(A if Z is B else B).evaluate(S)); n+=1; start(A,B,n,'  once more')
    for p in P: p.reload(wait_until='commit')
    for p in P: p.wait_for_function("window.__hb",timeout=60000); p.evaluate("s=>{window.NSIM=s}",L); p.evaluate(SIM)
    A.wait_for_timeout(7000); print('both lost:',A.evaluate(S),'\n          ',B.evaluate(S)); start(A,B,1,'  once more'); print('  lost?',A.evaluate("__hb.ROOM.lost"),B.evaluate("__hb.ROOM.lost"))
    for e in er[:8]: print('!!',e)
