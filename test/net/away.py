# one of the two looks at something else for a while (his page stands still, but it can still say so), in the game and in the room
import os; HERE=os.path.dirname(os.path.abspath(__file__))
import sys,time; sys.path.insert(0,HERE); from pair import pair
HIDE="()=>{window._h=true;if(!window._hd){window._hd=1;Object.defineProperty(document,'hidden',{get:()=>window._h})}__hb.MAIN.frozen=true;document.dispatchEvent(new Event('visibilitychange'))}"; SHOW="()=>{window._h=false;__hb.MAIN.frozen=false;document.dispatchEvent(new Event('visibilitychange'));requestAnimationFrame(t=>{__hb.MAIN.last=t;__hb.MAIN.loop(t)})}"
S="()=>{const h=__hb;return [h.ROOM.st,h.NET.on,h.SIM.step,+h.NET.stall.toFixed(1),document.querySelector('#netTop').hidden?'':document.querySelector('#netTop').textContent,document.querySelector('#netBox').hidden?'':document.querySelector('#netBox p').textContent]}"
OUT=sys.argv[1] if len(sys.argv)>1 else ''
with pair(390,780,lag=40,jit=10,loss=0.02,inn=3,start=False) as (A,B,er):
    A.evaluate("()=>{const R=__hb.ROOM;R.door();__hb.UI.opts.innings=3;R.invite()}"); A.wait_for_function("__hb.ROOM.st==='open'"); code=A.evaluate("__hb.ROOM.code"); B.evaluate("c=>{__hb.ROOM.door();__hb.ROOM.join(c)}",code); A.wait_for_function("__hb.ROOM.st==='room'"); B.wait_for_function("__hb.ROOM.st==='room'")
    for who,X,Y in (('host',A,B),('guest',B,A)):
        X.evaluate(HIDE); Y.wait_for_timeout(32000); print('in the room, the',who,'has been away for 32 s:',Y.evaluate("[__hb.ROOM.st,!!__hb.ROOM.him&&__hb.ROOM.him.aw,document.querySelector('.ntSay').textContent]")); X.evaluate(SHOW); Y.wait_for_timeout(1500); print('  back:',Y.evaluate("[__hb.ROOM.st,!!__hb.ROOM.him&&__hb.ROOM.him.aw]"),X.evaluate("__hb.ROOM.st"))
    A.evaluate("__hb.ROOM.ready()"); B.evaluate("__hb.ROOM.ready()"); A.wait_for_function("__hb.G&&__hb.G.phase==='pre'"); B.wait_for_function("__hb.G&&__hb.G.phase==='pre'")
    for who,X,Y in (('guest',B,A),('host',A,B)):
        X.evaluate(HIDE); Y.wait_for_timeout(2500); print('in the game, the',who,'is away:',Y.evaluate(S))
        if OUT: Y.screenshot(path=OUT.replace('.jpg',f'_{who}1.jpg'),type='jpeg',quality=85)
        Y.wait_for_timeout(11500); print('  14 s:',Y.evaluate(S))
        if OUT: Y.screenshot(path=OUT.replace('.jpg',f'_{who}2.jpg'),type='jpeg',quality=85)
        X.evaluate(SHOW); Y.wait_for_timeout(2500); print('  back:',Y.evaluate(S),X.evaluate(S))
    print(er[:4])
