# the old page is still open behind the new one: it has to get up from the seat. And whoever says "no thanks" is not asked again
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time; sys.path.insert(0,HERE); from pair import pair,SIM
exec(open(HERE+'/reload.py').read().split("with pair(")[0]); exec(open(HERE+'/newpage.py').read().split("if __name__")[0].split("from pair import pair,SIM")[1].split("\n",2)[2])
for w in ('guest','host'):
    with pair(lag=40,jit=15,loss=0.02,inn=3) as (A,B,er):
        robot(A); robot(B); A.wait_for_timeout(7000); X,O=(B,A) if w=='guest' else (A,B); url=A.url.split('?')[0]+'?peer='+A.url.split('peer=')[1]
        X.evaluate("()=>{window.TO=[];const f=__hb.UI.toast;__hb.UI.toast=function(t){TO.push(t);return f.apply(this,arguments)};Object.defineProperty(document,'hidden',{get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}"); t=time.time(); N=fresh(X.context,url,er,3)
        N.wait_for_function("!document.querySelector('#netBox').hidden",timeout=9000); print(w,'asks after',round(time.time()-t,1),N.evaluate("document.querySelector('#netBox p').textContent")); N.evaluate("()=>document.querySelector('#netBox button').click()"); back(N,O,t,w); robot(N); N.wait_for_timeout(6000)
        print('  old page',X.evaluate("()=>[__hb.ROOM.st,__hb.NET.on,!!__hb.ROOM.L,!document.querySelector('#scrTitle').hidden,TO.slice(-2)]")); print('  new',N.evaluate(ST)); print('  other',O.evaluate(ST),O.evaluate("document.querySelector('#netBox').hidden")); print('  seat',N.evaluate("()=>{const s=JSON.parse(localStorage.hb_seat);return [s.st,s.host,s.tab===__hb.ROOM.tab,s.hid]}"),er[:3])
        N.close(); O.wait_for_timeout(500); M=fresh(X.context,url,er,4); M.wait_for_function("!document.querySelector('#netBox').hidden",timeout=9000); M.evaluate("()=>document.querySelectorAll('#netBox button')[1].click()"); print('  no thanks:',M.evaluate("()=>[document.querySelector('#netBox').hidden,!document.querySelector('#scrTitle').hidden,localStorage.hb_seat||null,__hb.ROOM.st]"))
