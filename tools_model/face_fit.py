# face_fit.py <dir with id.png 512x512 front views> : works out the skin colour under every hero's painted eyes, brows and mouth
# and writes src/facedata.js. Coordinates are in the 0.68 m square round the head (u to the model's +x, v down).
import sys,json,re
import numpy as np
from PIL import Image
D={ # eye: u v rx ry u(other), brow: inner u v outer u v thickness arch, mouth: u v half-width half-height
'houyi':dict(e=[.314,.618,.095,.071,.689],b=[.426,.534,.212,.499,.034,.02],m=[.498,.798,.071,.02]),
'fujin':dict(e=[.3286,.6457,.089,.0725,.675],b=[.437,.589,.255,.49,.055,.0],m=[.5,.80,.11,.03]),
'kintaro':dict(e=[.331,.577,.08,.054,.671],b=[.426,.5,.26,.465,.042,.0],m=[.5,.777,.115,.035]),
'bajie':dict(e=[.30,.60,.065,.075,.702],b=[.351,.465,.243,.491,.025,.012],m=[.5,.78,.07,.02]),
'nezha':dict(e=[.317,.646,.1,.088,.687],b=[.403,.537,.334,.503,.026,.004],m=[.5,.814,.055,.016]),
'susanoo':dict(e=[.325,.678,.097,.071,.678],b=[.437,.611,.249,.531,.045,.0],m=[.498,.846,.068,.018]),
'tengu':dict(e=[.317,.657,.088,.071,.687],b=[.414,.586,.2,.52,.058,.01],m=[.5,.851,.05,.016]),
'wujing':dict(e=[.317,.585,.1,.064,.6886],b=[.426,.5166,.226,.4686,.042,.01],m=[.5,.765,.08,.02]),
'wukong':dict(e=[.3286,.626,.086,.078,.675],b=[.4086,.56,.274,.5166,.02,.008],m=[.494,.80,.128,.034]),
'kitsune':dict(e=[.336,.689,.09,.073,.669],b=[.414,.594,.311,.571,.012,.006],m=[.5,.859,.045,.014]),
'issun':dict(e=[.311,.659,.083,.073,.69],b=[.391,.562,.243,.537,.025,.012],m=[.5,.834,.06,.016]),
'urashima':dict(e=[.3057,.6286,.092,.092,.70],b=[.397,.509,.2006,.509,.038,.04],m=[.5,.814,.068,.02]),
'zeus':dict(e=[.323,.603,.1,.06,.6794],b=[.44,.5486,.2086,.4914,.05,.0],m=[.5,.777,.075,.02]),
'loki':dict(e=[.317,.6377,.083,.07,.687],b=[.422,.5886,.231,.52,.035,.012],m=[.501,.831,.136,.042]),
'hades':dict(e=[.3057,.6457,.104,.085,.70],b=[.4086,.56,.3,.5257,.014,.004],m=[.5,.8286,.06,.018]),
'heracles':dict(e=[.3286,.6286,.094,.077,.6737],b=[.422,.5486,.231,.503,.05,.012],m=[.5,.826,.1,.024]),
'hermes':dict(e=[.317,.651,.082,.077,.684],b=[.406,.5486,.237,.554,.022,.024],m=[.5,.831,.055,.014]),
'athena':dict(e=[.3434,.682,.087,.067,.66],b=[.429,.577,.2714,.594,.025,.018],m=[.5,.8377,.057,.017]),
'achilles':dict(e=[.332,.671,.094,.066,.6714],b=[.443,.629,.26,.566,.026,.0],m=[.5,.84,.062,.016]),
'odin':dict(e=[.3206,.5749,.1,.084,.6794],b=[.4086,.4857,.22,.4686,.036,.03],m=[.5,.757,.072,.02],patch=1),
'apollo':dict(e=[.3114,.6514,.097,.067,.69],b=[.429,.571,.2166,.554,.036,.028],m=[.498,.831,.088,.02]),
'medusa':dict(e=[.3114,.632,.11,.068,.691],b=[.42,.5566,.228,.5166,.022,.01],m=[.5,.8286,.08,.022]),
'thor':dict(e=[.325,.5623,.083,.065,.6737],b=[.4257,.503,.2257,.4514,.055,.0],m=[.5,.774,.082,.024]),
'chronos':dict(e=[.374,.5966,.066,.048,.6257],b=[.46,.531,.254,.514,.062,.01],m=[.498,.811,.076,.026]),
}
src=sys.argv[1]; info=json.load(open(src+'/info.json')); N=512; yy,xx=np.mgrid[0:N,0:N]; U=(xx+.5)/N; V=(yy+.5)/N; out={}
def ell(u,v,rx,ry,k=1.0): return ((U-u)/(rx*k))**2+((V-v)/(ry*k))**2<1
def seg(u0,v0,u1,v1,t):
    d=np.array([u1-u0,v1-v0]); l=(d**2).sum(); k=np.clip(((U-u0)*d[0]+(V-v0)*d[1])/l,0,1); return np.hypot(U-u0-d[0]*k,V-v0-d[1]*k)<t
for i,f in D.items():
    im=np.asarray(Image.open(f'{src}/{i}.png').convert('RGB')).astype(np.float64); e=f['e']; b=f['b']; m=f['m']
    eyes=[(e[0],e[1],e[2],e[3]),(e[4],e[1],e[2],e[3])]; feat=np.zeros((N,N),bool)
    for q in eyes: feat|=ell(*q,1.2)
    for s in (0,1):
        a=[b[0],b[1],b[2],b[3]] if s==0 else [1-b[0],b[1],1-b[2],b[3]]; feat|=seg(*a,b[4]*.75+.012); mid=((a[0]+a[2])/2,(a[1]+a[3])/2-b[5]); feat|=seg(a[0],a[1],*mid,b[4]*.75+.012)|seg(*mid,a[2],a[3],b[4]*.75+.012)
    feat|=ell(m[0],m[1],m[2],m[3],1.35)
    # skin colour: the cheeks, just under the eyes
    ck=(ell(e[0]+.02,e[1]+e[3]+.05,.05,.025)|ell(e[4]-.02,e[1]+e[3]+.05,.05,.025))&~feat; skin=np.median(im[ck],0)
    def fit(reg,ref,tol):
        ok=reg&~feat&(np.abs(im-ref).sum(2)<tol)
        if ok.sum()<60: return [ref.tolist(),[0,0,0],[0,0,0]],int(ok.sum())
        A=np.stack([np.ones(ok.sum()),U[ok]-.5,V[ok]-.65],1); C,_,_,_=np.linalg.lstsq(np.concatenate([A,np.eye(3)*[0,3,3]]),np.concatenate([im[ok],np.zeros((3,3))]),rcond=None); return C.tolist(),int(ok.sum())
    regs=[]; ns=[]
    for s in (0,1):
        u=e[0] if s==0 else e[4]; reg=ell(u,e[1]-.03,e[2]*1.75,e[3]*2.3); c,n=fit(reg,skin,95); regs.append(c); ns.append(n)
    # round the mouth: skin or beard, whichever is really there
    ring=ell(m[0],m[1],m[2],m[3],2.0)&~ell(m[0],m[1],m[2],m[3],1.3); ref=np.median(im[ring],0); c,n=fit(ell(m[0],m[1],m[2]+.05,m[3]+.05,1.3),ref,110); regs.append(c); ns.append(n)
    sg=seg(b[0]*.5+b[2]*.5,b[1]*.5+b[3]*.5-b[5],b[0]*.5+b[2]*.5+.001,b[1]*.5+b[3]*.5-b[5],b[4]*.3); brow=np.median(im[sg],0) if i!='medusa' else np.array([58,98,74])
    iris=ell(e[4],e[1]+e[3]*.42,e[2]*.22,e[3]*.22); ir=np.median(im[iris],0)
    def deep(c):
        for q in im[ck]: pass
        return c
    out[i]=dict(c=round(info[i]['c'],4),e=e,b=b,m=m,s=[int(v) for v in skin],br=[int(v) for v in brow],ir=[int(v) for v in ir],f=[[[round(v,1) for v in r] for r in q] for q in regs],**({'patch':1} if f.get('patch') else {})); print(i,'skin',out[i]['s'],'brow',out[i]['br'],'iris',out[i]['ir'],'px',ns)
open('/home/claude/hb/src/facedata.js','w').write('// where the eyes, brows and mouth are painted on every head, and the skin colour under them (made by tools_model/face_fit.py)\nconst FACE_D = '+json.dumps(out,separators=(',',':'))+';\n')
