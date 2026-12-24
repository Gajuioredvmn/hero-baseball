# one mishap after another in the middle of a game: the line cut, a page loaded again, a page shut and opened anew. The game has to go on every time
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time,random; sys.path.insert(0,HERE); from pair import pair,SIM
exec(open(HERE+'/reload.py').read().split("with pair(")[0]); exec(open(HERE+'/newpage.py').read().split("def back(")[0].split("from pair import pair,SIM")[1].split("\n",2)[2])
MIN=float(sys.argv[1]) if len(sys.argv)>1 else 8; LOSS=float(sys.argv[2]) if len(sys.argv)>2 else 0.06; L['loss']=LOSS; seed=int(sys.argv[3]) if len(sys.argv)>3 else int(time.time())%100000; R=random.Random(seed); print('seed',seed)
with pair(lag=60,jit=25,loss=LOSS,inn=9,park=sys.argv[4] if len(sys.argv)>4 else 'union') as (A,B,er):
    P=[A,B]; robot(A); robot(B); A.wait_for_timeout(6000); t0=time.time(); n=0; bad=0; url=A.url.split('?')[0]+'?peer='+A.url.split('peer=')[1]; W=[]
    while time.time()-t0<MIN*60 and bad<2:
        k=R.choice(['cut','cut','reload','reload','anew','link','two']); i=R.randint(0,1); d=round(R.uniform(.5,14),1); X=P[i]; what=f"{k} {'host' if i==0 else 'guest'} {d if k in('cut','two') else ''}"
        if k=='cut':
            both=R.random()<.6; [p.evaluate("()=>{NSIM.cut=true}") for p in (P if both else [X])]; X.wait_for_timeout(d*1000); [p.evaluate("()=>{NSIM.cut=false}") for p in P]; what+=' both ways' if both else ' one way'
        elif k=='two': # the second mishap before the first is over
            P[1-i].evaluate("()=>{NSIM.cut=true}"); X.reload(wait_until='commit'); X.wait_for_function("window.__hb",timeout=60000); X.evaluate("s=>{window.NSIM=s}",L); X.evaluate(SIM); X.wait_for_timeout(d*400); P[1-i].evaluate("()=>{NSIM.cut=false}"); robot(X)
        elif k=='reload':
            X.reload(wait_until='commit'); X.wait_for_function("window.__hb",timeout=60000); X.evaluate("s=>{window.NSIM=s}",L); X.evaluate(SIM); robot(X)
        elif k=='anew':
            c=X.context; code=X.evaluate("__hb.ROOM.code"); X.close(); X=P[i]=fresh(c,url,er,i); X.wait_for_function("!document.querySelector('#netBox').hidden",timeout=15000); X.evaluate("()=>document.querySelector('#netBox button').click()"); robot(X)
        elif k=='link':
            i=1; X=P[1]; code=P[0].evaluate("__hb.ROOM.code"); c=X.context.browser.new_context(viewport={"width":180,"height":330},has_touch=True); X.context.close(); X=P[1]=fresh(c,url+'&room='+code,er,1); robot(X); what='link guest'
        t=time.time(); ok=False
        while time.time()-t<60:
            a=[p.evaluate("()=>[__hb.NET.on,__hb.NET.no,__hb.SIM.step,__hb.ROOM.st]") for p in P]
            if all(q[0] for q in a) and a[0][1]==a[1][1]:
                P[0].wait_for_timeout(1200); b=[p.evaluate("()=>[__hb.NET.on,__hb.NET.no,__hb.SIM.step,__hb.ROOM.st]") for p in P]
                if all(q[0] for q in b) and b[0][1]==b[1][1]==a[0][1] and all(b[j][2]>a[j][2]+20 for j in (0,1)) and abs(b[0][2]-b[1][2])<90: ok=True; break
            if all(q[3]=='after' for q in a): # the game ran out: another one
                [p.evaluate("__hb.ROOM.ready()") for p in P]
            P[0].wait_for_timeout(250)
        n+=1; W.append(time.time()-t); print(n,what,'-> goes on after',round(time.time()-t,1),'s' if ok else 's  !!! DOES NOT GO ON',[a_[1] for a_ in a],flush=True)
        if not ok:
            bad+=1
            for p in P: print('   ',p.evaluate(ST),p.evaluate("()=>{const r=__hb.ROOM,L=r.L;return [r.host,r.no,r.him&&r.him.no,r.lost,r.book&&[r.book.no,r.book.n,r.book.l.filter(Boolean).length],L&&[!!L.c,L.c&&L.c.open,L.full,L.dead,L.p&&[L.p.id,L.p.disconnected,L.p.destroyed]],__hb.NET.src,__hb.NET.sick,document.querySelector('.ntSay').textContent,document.querySelector('#netBox').hidden]}"))
        P[0].wait_for_timeout(R.choice([300,1500,4000]))
    print('mishaps',n,'stuck',bad,'longest',round(max(W),1),'s'); 
    for e in [e for e in er if 'differ' not in str(e)][:8]: print('!!',e)
    print('games that differed',len([e for e in er if 'differ' in str(e)]))
