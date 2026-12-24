# smooth.py lag jit loss secs : how evenly does time go by on both phones, with robots playing?
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys; sys.path.insert(0,HERE); from pair import pair
lag,jit,loss,secs=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]); bot=open(HERE+'/bot.js').read()
REC="""()=>{const N=__hb.NET,f=N.frame;window.FR=[];N.frame=function(dt){const a=__hb.SIM.step,r=f.call(this,dt);const g=__hb.G;window.FR.push([performance.now(),__hb.SIM.step-a,g?g.phase:'',N.limit()===Infinity?99:N.limit()-__hb.SIM.step,dt]);return r};window.BT=setInterval(()=>{if(N.on&&NB.act)NB.act()},8)}"""
with pair(lag=lag,jit=jit,loss=loss) as (A,B,er):
    for pg in (A,B): pg.evaluate(bot.replace("return {\n    pitch()","return {\n    act: () => B.act(),\n    pitch()")); pg.evaluate(REC); pg.evaluate("()=>{__hb.MAIN.render=()=>{}}")
    A.wait_for_timeout(secs*1000)
    for n,pg in (('A',A),('B',B)):
        F=pg.evaluate("window.FR"); ph={}
        for (t0,s0,p0,m0,d0),(t,s,p,m,d) in zip(F,F[1:]):
            q=ph.setdefault(p,[0,0,0,0]); q[0]+=t-t0; q[1]+=s; q[2]+=1; q[3]+=(s==0)*(t-t0)
        print(n,'delay',pg.evaluate("__hb.NET.delay"),'rtt',round(pg.evaluate("__hb.NET.rtt")*1000),'bad',pg.evaluate("__hb.NET.bad"),'late',pg.evaluate("__hb.NET.late"),'packets',pg.evaluate("[NSIM.sent,Math.round(NSIM.bytes/NSIM.sent),NSIM.max]"),'fps',round(len(F)/((F[-1][0]-F[0][0])/1000)))
        for p,q in sorted(ph.items(),key=lambda x:-x[1][0]): print('   %-10s %6.1fs speed %.2f still %.0f%%'%(p,q[0]/1000,q[1]/60/(q[0]/1000),100*q[3]/q[0]))
        lo=[]; run=0; t0=None
        for a,bb in zip(F,F[1:]):
            if bb[1]==0: run+=bb[0]-a[0]
            else:
                if run>90: lo.append((round(run),bb[2]))
                run=0
        print('   waits over 90 ms:',len(lo),sorted(lo,reverse=True)[:12])
    print(er[:4])
