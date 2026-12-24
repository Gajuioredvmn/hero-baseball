# hands2.py out secs [park] [WxH] [duel every n s] : two people with real fingers on two phones: menus, taps, drags. Stills of what each of them sees
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,io,time,random; sys.path.insert(0,HERE); from pair import pair
from PIL import Image,ImageDraw
out,secs=sys.argv[1],float(sys.argv[2]); park=sys.argv[3] if len(sys.argv)>3 else 'union'; W,H=[int(x) for x in (sys.argv[4] if len(sys.argv)>4 else '390x780').split('x')]; every=float(sys.argv[5]) if len(sys.argv)>5 else 0; random.seed(11)
ST="""()=>{const H=__hb,G=H.G;if(!G)return {ph:'title'};const p=G.pitch,mid=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},vis=q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent),b=vis('.basebtn').map(mid),C=H.CLASH.c;return {ph:G.phase,vm:H.MAIN.viewMode(),off:G.isUserOffense(),def:G.isUserDefense(),k:p?p.t/p.T:0,sw:!!G.swing,cut:!!G.cut,scene:G.scene?G.scene.name:'',intro:G.introT>0,over:G.over,inn:G.inning,half:G.half,outs:G.outs,score:[G.teams[0].runs,G.teams[1].runs],b,menu:vis('#pitchMenu').length>0,on:H.NET.on,bad:H.NET.bad,step:H.SIM.step,ask:H.FLD.ask&&H.FLD.ask.got===undefined?H.FLD.ask.t/H.FLD.ask.T:0,cl:C?C.st:'',cards:vis('#clash .clC').map(mid),sp:vis('#clash .clSp').map(mid),skill:vis('#skillBtn').filter(e=>!e.disabled).map(mid),pad:vis('#pad').length>0,top:vis('#netTop').map(e=>e.textContent)[0]||'',board:vis('#scrBoard').length>0,bdb:vis('#scrBoard [data-act]').filter(e=>!e.disabled).map(mid),bdy:vis('#bdYes').map(mid),bdc:vis('#bdClose').map(mid),tools:vis('#btnBoard').map(mid),bunt:vis('#btnBunt').map(mid),mini:vis('#mini .mb').map(mid),say:vis('#btnSay').map(mid),taunts:vis('#sayBox button').map(mid),back:!!H.FLD.pick,st:H.ROOM.st,fps:H.MAIN.frameN}}"""
ims=[]; seen={}; log={'swing':0,'pitch':0,'throw':0,'pad':0,'board':0,'card':0,'trick':0,'taunt':0,'bunt':0,'steal':0,'glove':0,'back':0}
with pair(W,H,lag=45,jit=15,loss=0.01,inn=3,park=park,quality='low') as (A,B,er):
    P=(A,B); mem=[{},{}]; TEST="()=>{__hb.CMD.do.test=(s,d)=>{(0,eval)(d.js)}}"
    for p in P: p.evaluate(TEST)
    def shot(i,tag,n=1,both=False):
        t=f'{"AB"[i]} {tag}'
        if seen.get(t,0)<n and len(ims)<64:
            seen[t]=seen.get(t,0)+1; ims.append((t,Image.open(io.BytesIO(P[i].screenshot())).convert('RGB')))
            if both: ims.append((f'{"BA"[i]} (other)',Image.open(io.BytesIO(P[1-i].screenshot())).convert('RGB')))
    X=lambda f:f*W; Y=lambda f:f*H
    def act(i):
        p=P[i]; m=p.mouse; s=p.evaluate(ST); M=mem[i]; r=random.random
        if s['ph']=='title' or s.get('over'): return s
        if s['top']: shot(i,'top '+s['top'][-6:],1)
        if s['cl']:
            if s['cl']=='pick' and s['cards']:
                shot(i,'duel pick',2)
                if r()<.4: m.click(*random.choice(s['cards'])); log['card']+=1; p.wait_for_timeout(60); shot(i,'duel chosen',2)
            elif s['cl']=='push':
                for _ in range(3): m.click(X(.5),Y(.62)); 
                shot(i,'duel push',2)
                if s['sp'] and r()<.3: m.click(*s['sp'][0]); log['trick']+=1; p.wait_for_timeout(250); shot(i,'duel trick',2,True)
            elif s['cl']=='show': shot(i,'duel show',2)
            elif s['cl']=='out': shot(i,'duel out',1)
            return s
        if s['pad']:
            k=p.evaluate("()=>{const a=__hb.G.half===__hb.G.user?__hb.G.batter.hero.activeBat||__hb.G.batter.hero.active:__hb.G.fld.pos.P.hero.active,c=document.querySelector('#stroke,#padCanvas,.padpaper canvas');const q=document.querySelector('.padpaper')||c,r=q.getBoundingClientRect();return [a&&a.sym,[r.x,r.y,r.width,r.height],a&&__hb.SYMBOLS[a.sym]]}"); shot(i,'pad',1,True)
            if k[2]:
                x,y,w,h=k[1]; pts=[(x+w*(.14+.72*a),y+h*(.14+.72*b)) for a,b in k[2]]; m.move(*pts[0]); m.down()
                for a,b in zip(pts,pts[1:]):
                    for u in (.34,.67,1): m.move(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u)
                m.up(); log['pad']+=1; p.wait_for_timeout(120)
            return s
        if s['board']:
            shot(i,'board',1,True)
            if s['bdy'] and r()<.8: m.click(*s['bdy'][0]); return s
            if s['bdb'] and r()<.4 and not M.get('bd'): M['bd']=1; m.click(*random.choice(s['bdb'])); return s
            M['bd']=0; m.click(*s['bdc'][0]); return s
        if s['cut']:
            shot(i,'cut '+s['vm'],1)
            if r()<.5: m.click(X(.5),Y(.77))
            return s
        if s['scene']:
            shot(i,'scene '+s['scene'],1)
            if r()<.12: m.click(X(.5),Y(.54))
            return s
        if s['intro']:
            shot(i,'intro',1)
            if r()<.3: m.click(X(.5),Y(.54))
            return s
        if s['back'] and s['off'] and r()<.6: m.click(X(.5),Y(.6)); log['back']+=1; return s
        if s['ask'] and s['def']:
            if s['ask']>.8: m.click(X(.5),Y(.5)); log['glove']+=1; shot(i,'glove',1)
            return s
        if s['off'] and s['ph']=='flight' and not s['sw']:
            shot(i,'incoming',1)
            if s['k']>M.get('at',.8): m.move(X(.51),Y(.66)); m.down(); M['dn']=time.time(); M['at']=random.uniform(.72,1.02); log['swing']+=1
            return s
        if M.get('dn'):
            if s['ph']=='aim':
                dx,dy=random.uniform(-.2,.2),random.choice([-.15,-.08,0,.1])
                for u in (.3,.6,1): m.move(X(.51+dx*u),Y(.66+dy*u))
                shot(i,'aim',2,True)
                if time.time()-M['dn']>random.uniform(.5,1.4): m.up(); M['dn']=0
            else: m.up(); M['dn']=0
            return s
        if s['ph']=='pre':
            if s['skill'] and r()<.5: m.click(*s['skill'][0]); return s
            if s['tools'] and r()<.02: m.click(*s['tools'][0]); log['board']+=1; return s
            if s['say'] and r()<.03: m.click(*s['say'][0]); p.wait_for_timeout(60); t=p.evaluate(ST); shot(i,'taunts',1); (m.click(*random.choice(t['taunts'])) if t['taunts'] else None); log['taunt']+=1; p.wait_for_timeout(300); shot(1-i,'he says',2); return s
            if s['off'] and s['bunt'] and r()<.02: m.click(*s['bunt'][0]); log['bunt']+=1; return s
            if s['off'] and s['mini'] and r()<.04: m.click(*random.choice(s['mini'])); log['steal']+=1; return s
            if s['def'] and s['menu']:
                if time.time()-M.get('pt',0)<random.uniform(1.2,3): return s
                q=p.evaluate("[...document.querySelectorAll('#pitchMenu button')].map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})")[random.randint(0,4)]; x=random.uniform(-.16,.16); m.move(*q); m.down()
                for k in range(1,11): u=k/10; m.move(q[0]+(X(.5+x*.4)-q[0])*u+X(x)*4*u*(1-u),q[1]+(Y(.5+x*.3)-q[1])*u)
                shot(i,'stroke',1); m.up(); log['pitch']+=1; M['pt']=time.time(); shot(i,'pre',1,True)
            return s
        if s['b'] and s['ph']=='play' and r()<.6: shot(i,'buttons',2); m.click(*random.choice(s['b'])); log['throw']+=1
        shot(i,f"{s['ph']} {s['vm']}",1); return s
    t0=time.time(); last=None; lt=t0; du=t0
    while time.time()-t0<secs:
        a=act(0); b=act(1); key=(a.get('ph'),a.get('step'),b.get('step'))
        if key!=last: last=key; lt=time.time()
        elif time.time()-lt>25: print('STUCK',a,b); shot(0,'stuck'); shot(1,'stuck'); break
        if a.get('over') and b.get('over'): A.wait_for_timeout(2600); shot(0,'paper'); shot(1,'paper'); break
        if every and time.time()-du>every:
            du=time.time(); sp=random.uniform(-25,25); A.evaluate("s=>{const t=setInterval(()=>{const g=__hb.G;if(g&&g.phase==='pre'&&!g.cut&&!g.scene&&__hb.NET.on){clearInterval(t);__hb.CMD.send('test',{js:s})}},60)}","{const H=__hb,G=H.G;if(G.phase==='pre'){H.CLASH.always=true;const B=G.batter;G.teams[0].gauge=100;G.pitch={kmh:140,T:.5,t:.5,P0:[0,2,-17],P1:[0,.7,0],B:[0,0,0]};G.phase='flight';G.swing={user:false,hit:true};G.launchContact({q:.8,dtE:0,lim:.1,plate:[0,.7,0],ctx:{power:1,angle:10,evMul:1.12,la:31,spray:%f,noFoul:1},hs:1},null)}}"%sp)
    fa,fb=A.evaluate(ST),B.evaluate(ST); print({k:fa.get(k) for k in('ph','inn','half','outs','score','bad','step','over')},{k:fb.get(k) for k in('ph','inn','half','outs','score','bad','step','over')}); print(log,'heals',A.evaluate("__hb.NET.heals"),'secs',round(time.time()-t0))
    for e in er[:10]: print('!!',e)
w=260; h=round(w*H/W); c=8 if W<H else 5; w=260 if W<H else 400; h=round(w*H/W); n=len(ims); S=Image.new('RGB',(w*c,(h+18)*((n+c-1)//c)),'#222'); d=ImageDraw.Draw(S)
for i,(t,im) in enumerate(ims): S.paste(im.resize((w,h),Image.LANCZOS),(i%c*w,i//c*(h+18)+18)); d.text((i%c*w+4,i//c*(h+18)+3),t,fill='#fff')
S.save(out)
