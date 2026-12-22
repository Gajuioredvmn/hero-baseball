import json,base64,io,sys,numpy as np
from PIL import Image
p='src/models.js'; s=open(p,encoding='utf-8').read(); i=s.index('const MESH_DATA = ')+len('const MESH_DATA = '); j=s.rindex('}')+1; D=json.loads(s[i:j]); O=D['odin']
dec=lambda k,t:np.frombuffer(base64.b64decode(O[k]),dtype=t).copy()
n=O['nV']; lo,hi=np.array(O['lo']),np.array(O['hi']); q=dec('pos',np.uint16).reshape(-1,3); P=lo+q/65535*(hi-lo); uv=dec('uv',np.uint16).reshape(-1,2)/65535; idx=dec('idx',np.uint16).reshape(-1,3); J=dec('jnt',np.uint8).reshape(-1,4); W=dec('wgt',np.uint8).reshape(-1,4)
im=np.array(Image.open(io.BytesIO(base64.b64decode(O['tex']))).convert('RGB')).astype(int); h,w=im.shape[:2]
names=[a['n'] for a in O['joints']]; main=J[np.arange(n),W.argmax(1)]
def col(v): 
    x=np.clip((uv[v,0]*w).astype(int),0,w-1); y=np.clip((uv[v,1]*h).astype(int),0,h-1); return im[y,x]
C=col(np.arange(n)); lum=C.sum(1)/3
# triangle colours: sample at the centroid
tuv=uv[idx].mean(1); tx=np.clip((tuv[:,0]*w).astype(int),0,w-1); ty=np.clip((tuv[:,1]*h).astype(int),0,h-1); TC=im[ty,tx]; TL=TC.sum(1)/3
arm=[names.index(a) for a in('RightShoulder','RightArm','RightForeArm','RightHand')]
tm=np.isin(main[idx],arm).any(1); c=P[idx].mean(1)
dark=(TL<62)&(TC.max(1)-TC.min(1)<30)
sel=tm&dark&(c[:,0]>0.16)
print('tris',sel.sum(),'bbox',c[sel].min(0).round(3),c[sel].max(0).round(3)); 
if __name__=='__main__' and len(sys.argv)>1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    f,a=plt.subplots(1,3,figsize=(18,6)); 
    near=tm
    for k,(u,v) in enumerate([(0,1),(2,1),(0,2)]): a[k].scatter(c[near,u],c[near,v],c=TC[near]/255,s=14,edgecolors=['r' if z else 'none' for z in sel[near]],linewidths=.4); a[k].set_aspect('equal')
    f.savefig('/tmp/odin.png',dpi=70)
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='move':
    sel=(c[:,0]>0.285)&(c[:,1]<0.96)&(P[idx][:,:,1].min(1)>0.728)&(TL<75)&(TC.max(1)-TC.min(1)<34)
    v=np.unique(idx[sel]); other=np.unique(idx[~sel]); sh=np.intersect1d(v,other); print('verts',len(v),'shared',len(sh), 'bbox',P[v].min(0).round(3),P[v].max(0).round(3))
    left=[k for k in np.where(~sel)[0] if np.isin(idx[k],sh).any()]; print('triangles touching',len(left),[TC[k].tolist() for k in left[:6]])
    drop=set(left); keep=np.array([k for k in range(len(idx)) if k not in drop])
    base=np.array([0.375,0.737,0.0]); hx=names.index('Head'); P2=P.copy(); a=np.radians(14); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    P2[v]=((P[v]-base)*0.86)@R.T+np.array([0.375,1.148,-0.035])
    lo2,hi2=P2.min(0),P2.max(0); O['lo'],O['hi']=lo2.tolist(),hi2.tolist(); O['pos']=base64.b64encode(np.round((P2-lo2)/(hi2-lo2)*65535).astype(np.uint16).tobytes()).decode()
    J[v]=[hx,0,0,0]; W[v]=[255,0,0,0]; O['jnt']=base64.b64encode(J.tobytes()).decode(); O['wgt']=base64.b64encode(W.tobytes()).decode()
    N=dec('nrm',np.int8).reshape(-1,3).astype(float); N[v]=N[v]@R.T; O['nrm']=base64.b64encode(np.clip(np.round(N),-127,127).astype(np.int8).tobytes()).decode()
    if len(left): O['idx']=base64.b64encode(idx[keep].astype(np.uint16).tobytes()).decode(); O['nT']=len(keep)
    out=s[:i]+json.dumps(D,separators=(',',':'),ensure_ascii=False)+s[j:]; open(p,'w',encoding='utf-8').write(out); print('written',len(out)//1024)
