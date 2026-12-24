# one of the two loses his page in the middle of a game and comes back; then the two games are made to differ on purpose
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,time; sys.path.insert(0,HERE); from pair import pair,SIM
bot=open(HERE+'/bot.js').read().replace("return {\n    pitch()","return {\n    act: () => B.act(),\n    pitch()")
def robot(pg): pg.evaluate(bot); pg.evaluate("()=>{__hb.MAIN.render=()=>{};window.HL=[];const o=__hb.NET.one;__hb.NET.one=function(){const h=this.hashAt;o.call(this);if(this.hashAt!==h&&this.hash)HL.push([this.no,this.hash[0],this.hash[1]])};setInterval(()=>{if(__hb.NET.on)NB.act()},8)}")
ST="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.NET.on,h.NET.no,h.SIM.step,g&&g.phase,g&&[g.inning,g.half,g.outs],g&&g.teams.map(t=>t.runs),h.NET.bad,h.NET.heals,+h.NET.stall.toFixed(1)]}"
def cmp(A,B,why):
    a,b=[{(x[0],x[1]):x[2] for x in p.evaluate("HL")} for p in (A,B)]; k=set(a)&set(b); print(why,'pitches in both:',len(k),'different:',sum(a[q]!=b[q] for q in k),'only one:',len(set(a)^set(b)))
with pair(lag=40,jit=15,loss=0.02,inn=3,park=sys.argv[1] if len(sys.argv)>1 else 'union') as (A,B,er):
    robot(A); robot(B); A.wait_for_timeout(25000); print('A',A.evaluate(ST)); print('B',B.evaluate(ST)); cmp(A,B,'at first')
    for who,X,Y in (('guest',B,A),('host',A,B)):
        t=time.time(); X.reload(wait_until='commit'); X.wait_for_function("window.__hb",timeout=60000); X.evaluate("s=>{window.NSIM=s}",{'lag':40,'jit':15,'loss':0.02}); X.evaluate(SIM)
        try: X.wait_for_function("__hb.NET.on&&__hb.NET.no%1>0&&__hb.SIM.step>60",timeout=45000); print(who,'is back after',round(time.time()-t,1),'s')
        except Exception as e: print(who,'did not come back',X.evaluate(ST),Y.evaluate(ST),X.evaluate("document.querySelector('.ntSay').textContent"))
        robot(X); X.wait_for_timeout(22000); print('A',A.evaluate(ST)); print('B',B.evaluate(ST)); cmp(A,B,'since')
    for r in range(3):
        [A,B][r%2].evaluate("()=>{__hb.G.teams[0].runs+=7;__hb.G.batter.hp-=5}"); A.wait_for_timeout(16000); print('made to differ: A',A.evaluate(ST),'B',B.evaluate(ST)); cmp(A,B,'after')
    for e in er[:12]: print('!!',e)
