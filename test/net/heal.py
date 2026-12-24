# make the two games differ on purpose, again and again
import sys,time,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from pair import pair
exec(open(HERE+'/reload.py').read().split("with pair(")[0])
with pair(lag=40,jit=15,loss=0.02,inn=9,park=sys.argv[1] if len(sys.argv)>1 else 'union') as (A,B,er):
    robot(A); robot(B); A.wait_for_timeout(6000)
    for r in range(int(sys.argv[2]) if len(sys.argv)>2 else 4):
        [A,B][r%2].evaluate(["()=>{__hb.G.teams[0].runs+=1}","()=>{__hb.RNG.set(5)}","()=>{const l=__hb.FLD.runners;__hb.G.outs=0;__hb.G.teams[1].gauge=55}","()=>{const p=Object.values(__hb.G.teams[1].players)[4];p.hp=3;p.pos=[9,0,9]}"][r%4]); t=time.time(); n=A.evaluate("__hb.NET.no")
        try: A.wait_for_function("n=>__hb.NET.no>n&&__hb.SIM.step>200",arg=n,timeout=40000); print('healed after',round(time.time()-t,1),'s')
        except Exception: print('NOT healed')
        print('  A',A.evaluate(ST),'\n  B',B.evaluate(ST),B.evaluate("()=>{const b=__hb.ROOM.book;return b&&[b.no,b.n,b.l.map(x=>x&&x.length)]}"),A.evaluate("()=>[__hb.NET.parts&&__hb.NET.parts.length,JSON.stringify(__hb.NET.snap||0).length]")); cmp(A,B,'  after')
    for e in er[:12]: print('!!',e)
