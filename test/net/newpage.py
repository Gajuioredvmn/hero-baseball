# one of the two shuts his page altogether and opens the game anew: through the friend's link in another browser, or in the same browser
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time; sys.path.insert(0,HERE); from pair import pair,SIM
exec(open(HERE+'/reload.py').read().split("with pair(")[0])
L={'lag':40,'jit':15,'loss':0.02}
def fresh(ctx,url,er,i):
    pg=ctx.new_page(); pg.on('pageerror',lambda e:er.append((i,(e.stack or str(e))[:500]))); pg.set_default_timeout(60000); pg.goto(url,wait_until='commit'); pg.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden||window.__hb&&__hb.ROOM.st!=='off'",timeout=60000); pg.evaluate("s=>{window.NSIM=s}",L); pg.evaluate(SIM); return pg
def back(X,Y,t,who):
    try: X.wait_for_function("__hb.NET.on&&__hb.NET.no%1>0&&__hb.SIM.step>60",timeout=45000); print(who,'is back after',round(time.time()-t,1),'s')
    except Exception: print(who,'DID NOT COME BACK',X.evaluate(ST),X.evaluate("document.querySelector('.ntSay').textContent"),'|',Y.evaluate(ST))
if __name__=='__main__':
    which=sys.argv[1] if len(sys.argv)>1 else 'link,guest,host'
    for w in which.split(','):
        with pair(lag=40,jit=15,loss=0.02,inn=3) as (A,B,er):
            robot(A); robot(B); A.wait_for_timeout(12000); print(w,'before',A.evaluate(ST)); code=A.evaluate("__hb.ROOM.code"); url=A.url.split('?')[0]+'?peer='+A.url.split('peer=')[1]
            if w=='link': # another browser: nothing of the old page is left there
                c=B.context.browser.new_context(viewport={"width":180,"height":330},has_touch=True); B.context.close(); t=time.time(); X=fresh(c,url+'&room='+code,er,2); print('  says',X.evaluate("document.querySelector('.ntSay').textContent")); back(X,A,t,'the friend'); O=A
            else:
                P,O=(B,A) if w=='guest' else (A,B); c=P.context; P.close(); O.wait_for_timeout(3000); t=time.time(); X=fresh(c,url,er,2)
                try: X.wait_for_function("!document.querySelector('#netBox').hidden",timeout=9000); print('  asks after',round(time.time()-t,1),'s:',X.evaluate("[...document.querySelectorAll('#netBox p,#netBox button')].map(e=>e.textContent).join(' / ')")); X.evaluate("()=>document.querySelector('#netBox button').click()")
                except Exception: print('  does not ask',X.evaluate(ST))
                back(X,O,t,w)
            robot(X); X.wait_for_timeout(15000); a,b=(X,O) if w=='host' else (O,X); print('  A',a.evaluate(ST)); print('  B',b.evaluate(ST)); cmp(a,b,'  since')
            for e in er[:6]: print('!!',e)
