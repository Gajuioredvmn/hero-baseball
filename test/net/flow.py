# the whole way: letter, conditions, park, line-up, a game to its end, once more, the line cut and mended, somebody leaves
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,time; sys.path.insert(0,HERE); from pair import pair
from PIL import Image; import io
bot=open(HERE+'/bot.js').read().replace("return {\n    pitch()","return {\n    act: () => B.act(),\n    pitch()"); ims=[]
W,H=[int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '390x780').split('x')]
ST="()=>{const h=__hb,g=h.G;return [h.ROOM.st,h.NET.on,h.NET.no,h.NET.side,h.SIM.step,g&&g.phase,g&&g.teams.map(t=>t.runs),h.NET.bad,h.NET.heals,+h.NET.stall.toFixed(1),h.PARK.id]}"
with pair(W,H,lag=40,jit=15,loss=0.02,start=False) as (A,B,er):
    def shot(p,n): ims.append((n,Image.open(io.BytesIO(p.screenshot())).convert('RGB')))
    def ck(p,q): p.evaluate("q=>document.querySelector(q).click()",q)
    def robots():
        for p in (A,B): p.evaluate(bot); p.evaluate("()=>{const M=__hb.MAIN;M.r0=M.r0||M.render;M.render=()=>{};clearInterval(window.BT);window.BT=setInterval(()=>{if(__hb.NET.on)NB.act()},8);__hb.CMD.do.test=(s,d)=>{(0,eval)(d.js)}}")
    def finish(): # two out in the last half inning
        A.evaluate("()=>{const t=setInterval(()=>{const g=__hb.G;if(g&&g.phase==='pre'&&!g.cut&&!g.scene&&__hb.NET.on){clearInterval(t);__hb.CMD.send('test',{js:'{const g=__hb.G;if(g.phase===\"pre\"){g.half=1;g.inning=g.innings;g.outs=2;g.teams[0].runs=9;g.teams[1].runs=2;__hb.FLD.runners=[];__hb.FLD.fielders=g.fld.pos;g.phase=\"batterUp\";g.phaseT=0}}'})}},60)}")
    ck(A,'#btnNet'); A.wait_for_timeout(300); ck(A,'#netHost'); A.wait_for_function("__hb.ROOM.st==='open'"); ck(A,'#scrNet .seg[data-set="inn"] [data-v="1"]'); ck(A,'#netPark'); A.wait_for_timeout(300); shot(A,'park from the letter'); ck(A,'.trip[data-p="ryugu"]'); A.wait_for_timeout(900); print('back on',A.evaluate("[...document.querySelectorAll('.screen')].filter(e=>!e.hidden).map(e=>e.id)"),A.evaluate("JSON.stringify(__hb.ROOM.set)"))
    ck(A,'#netLine'); A.wait_for_timeout(300); shot(A,'line-up from the letter'); ck(A,'#bdClose'); A.wait_for_timeout(200); print('back on',A.evaluate("[...document.querySelectorAll('.screen')].filter(e=>!e.hidden).map(e=>e.id)"))
    ck(B,'#btnNet'); B.wait_for_timeout(200)
    for d in A.evaluate("__hb.ROOM.code"): ck(B,f'#netKeys [data-k="{d}"]')
    A.wait_for_function("__hb.ROOM.st==='room'"); B.wait_for_function("__hb.ROOM.st==='room'"); ck(B,'#netLine'); B.wait_for_timeout(300); print('his line-up is of team',B.evaluate("__hb.ROOM.mine()"),B.evaluate("document.querySelector('.bdMen img')&&document.querySelectorAll('.bdMen .mag').length")); ck(B,'#bdClose'); ck(A,'#netGo'); B.wait_for_timeout(400); shot(B,'he is ready'); ck(B,'#netGo')
    A.wait_for_function("__hb.NET.on"); B.wait_for_function("__hb.NET.on"); print('game 1',A.evaluate(ST),B.evaluate(ST)); robots(); finish()
    for p in (A,B): p.wait_for_function("__hb.ROOM.st==='after'",timeout=120000)
    print('finale',A.evaluate(ST),B.evaluate(ST),A.evaluate("JSON.stringify(__hb.NET.ended)"),B.evaluate("JSON.stringify(__hb.NET.ended)")); 
    for p in (A,B): p.evaluate("()=>{__hb.MAIN.render=__hb.MAIN.r0}"); 
    A.wait_for_timeout(2500); shot(A,'finale'); shot(B,'finale')
    for p in (A,B): p.evaluate("()=>{const t=setInterval(()=>{if(__hb.G&&__hb.G.scene)__hb.G.skipScene();else clearInterval(t)},200)}"); p.wait_for_function("!document.querySelector('#scrOver').hidden",timeout=60000)
    A.wait_for_timeout(700); shot(A,'paper'); shot(B,'paper'); BT="document.querySelector('#btnAgain').innerText"; print('buttons',A.evaluate(BT),'|',B.evaluate(BT)); ck(A,'#btnAgain'); A.wait_for_timeout(700); print('one wants more',A.evaluate(BT),'|',B.evaluate(BT)); shot(A,'waits'); shot(B,'is called'); ck(B,'#btnAgain')
    A.wait_for_function("__hb.NET.on&&__hb.NET.no===2",timeout=30000); B.wait_for_function("__hb.NET.on&&__hb.NET.no===2",timeout=30000); print('game 2',A.evaluate(ST),B.evaluate(ST)); robots(); A.wait_for_timeout(8000)
    for sec in (5,16): # the line is cut for a while
        for p in (A,B): p.evaluate("()=>{NSIM.cut=true}")
        A.wait_for_timeout(sec*1000); A.evaluate("()=>{__hb.MAIN.r0.call(__hb.MAIN)}"); print('cut for',sec,'s',A.evaluate("[document.querySelector('#netTop').textContent,document.querySelector('#netBox').hidden,document.querySelector('#netBox p').textContent]"),A.evaluate(ST)); shot(A,f'cut {sec}')
        for p in (A,B): p.evaluate("()=>{NSIM.cut=false}")
        A.wait_for_timeout(6000); print('mended',A.evaluate(ST),B.evaluate(ST),A.evaluate("document.querySelector('#netBox').hidden"))
    ck(A,'#pauseBtn'); A.wait_for_timeout(300); ck(A,'#btnQuit'); B.wait_for_timeout(1500); print('A',A.evaluate(ST),'B',B.evaluate(ST),B.evaluate("[document.querySelector('#netBox').hidden,document.querySelector('#netBox p').textContent]")); ck(B,'#netBox button'); B.wait_for_timeout(9000); print('against the computer',B.evaluate(ST),B.evaluate("[__hb.G.human(0),__hb.G.human(1),__hb.G.phase,__hb.G.phaseT]"))
    ck(A,'#btnNet'); A.wait_for_timeout(300); shot(A,'the door again'); print(A.evaluate("localStorage.getItem('hb_rec')").split('"n":')[-1][:20])
    for e in er[:10]: print('!!',e)
w=260 if W<H else 420; h=round(w*H/W); c=7 if W<H else 4; o=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)))
for i,(n,im) in enumerate(ims): o.paste(im.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
o.save(sys.argv[1]); print([n for n,_ in ims])
