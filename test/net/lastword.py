# the line goes dead one step before the end, on one side: he has finished and is silent, the other one still waits for his word. The last word has to be repeated until it arrives
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time; sys.path.insert(0,HERE); from pair import pair
S="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.NET.on,h.SIM.step,h.NET.word,!!h.NET.tail,g&&g.phase,h.ROOM.him&&h.ROOM.him.over]}"
with pair(lag=40,jit=5,loss=0,inn=1) as (A,B,er):
    for p in (A,B): p.evaluate("()=>{__hb.CMD.do.test=(s,d)=>{(0,eval)(d.js)}}")
    for k,(X,Y) in enumerate(((A,B),(B,A),(A,B))):
        for p in (A,B): p.wait_for_function("__hb.G&&__hb.G.phase==='pre'&&__hb.NET.on",timeout=90000)
        X.evaluate("()=>{__hb.CMD.send('test',{js:'{const G=__hb.G;G.teams[0].runs=2;G.finish()}'});setTimeout(()=>{NSIM.cut=true},52);setTimeout(()=>{NSIM.cut=false},3500)}"); X.wait_for_function("__hb.ROOM.st==='after'",timeout=15000); X.wait_for_timeout(1500)
        print(['host','guest'][X is B],'has finished:',X.evaluate(S),'| the other one waits:',Y.evaluate(S)); t=time.time()
        try: Y.wait_for_function("__hb.ROOM.st==='after'",timeout=9000); print('  he got there after',round(time.time()-t,1),'s',Y.evaluate("__hb.NET.ended.score"),X.evaluate("__hb.NET.ended.score"),Y.evaluate("__hb.NET.ended.step"),X.evaluate("__hb.NET.ended.step"))
        except Exception: print('  STUCK',Y.evaluate(S),X.evaluate(S))
        X.wait_for_timeout(3000); print('  not repeated any more:',[not p.evaluate("!!__hb.NET.tail") for p in (A,B)])
        A.evaluate("__hb.ROOM.ready()"); B.evaluate("__hb.ROOM.ready()"); A.wait_for_function("__hb.NET.on",timeout=20000); B.wait_for_function("__hb.NET.on",timeout=20000)
    print(er[:4])
