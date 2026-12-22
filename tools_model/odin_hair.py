import json,base64,io,numpy as np
from PIL import Image
p='src/models.js'; s=open(p,encoding='utf-8').read(); i=s.index('const MESH_DATA = ')+len('const MESH_DATA = '); j=s.rindex('}')+1; D=json.loads(s[i:j]); O=D['odin']
dec=lambda k,t:np.frombuffer(base64.b64decode(O[k]),dtype=t).copy()
lo,hi=np.array(O['lo']),np.array(O['hi']); P=lo+dec('pos',np.uint16).reshape(-1,3)/65535*(hi-lo); uv=dec('uv',np.uint16).reshape(-1,2)/65535; idx=dec('idx',np.uint16).reshape(-1,3); J=dec('jnt',np.uint8).reshape(-1,4); W=dec('wgt',np.uint8).reshape(-1,4)
im=np.array(Image.open(io.BytesIO(base64.b64decode(O['tex']))).convert('RGB')).astype(int); h,w=im.shape[:2]; names=[a['n'] for a in O['joints']]
tuv=uv[idx].mean(1); TC=im[np.clip((tuv[:,1]*h).astype(int),0,h-1),np.clip((tuv[:,0]*w).astype(int),0,w-1)]; L=TC.sum(1)/3; sat=TC.max(1)-TC.min(1)
arm=[k for k,n in enumerate(names) if any(q in n for q in('Shoulder','Arm','Hand'))]; hair=(L>105)&(L<232)&(sat<26); c=P[idx].mean(1)
v=np.unique(idx[hair&(np.abs(c[:,0])<0.36)]); aw=(np.isin(J[v],arm)*W[v]).sum(1); v=v[aw>20]; print('hair vertices held by an arm',len(v),P[v].min(0).round(2),P[v].max(0).round(2))
hd=names.index('Head'); sp=names.index('Spine2')
for k in v:
    t=min(1,max(0,(P[k,1]-0.5)/0.25)); J[k]=[hd,sp,0,0]; a=int(round(255*(0.35+0.65*t))); W[k]=[a,255-a,0,0]
O['jnt']=base64.b64encode(J.tobytes()).decode(); O['wgt']=base64.b64encode(W.tobytes()).decode()
out=s[:i]+json.dumps(D,separators=(',',':'),ensure_ascii=False)+s[j:]; open(p,'w',encoding='utf-8').write(out)
