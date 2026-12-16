import sys,json,base64,numpy as np
W=sys.argv[1]
P=np.load(W+'/P.npy').astype(float);N=np.load(W+'/N.npy').astype(float);UV=np.load(W+'/UV.npy');I=np.load(W+'/I.npy').astype(int)
n=len(P)
# connected components
par=np.arange(n)
def f(a):
  while par[a]!=a: par[a]=par[par[a]]; a=par[a]
  return a
for t in I:
  for a,b in ((t[0],t[1]),(t[1],t[2])):
    ra,rb=f(a),f(b)
    if ra!=rb: par[ra]=rb
root=np.array([f(i) for i in range(n)])
glove=np.zeros(n,bool)
for r in np.unique(root):
  m=root==r;q=P[m]
  if np.abs(q[:,0]).min()>0.2 and q[:,1].min()>0.6: glove|=m
print('glove verts',glove.sum(),'components',len(np.unique(root)))
out=P.copy();nrm=N.copy()
# pants: piecewise height, squeeze x/z
pm=~glove;y=P[pm,1]
out[pm,1]=np.where(y<=.42,-132+y*(40/.42),-92+(y-.42)*(54/.53))
out[pm,0]=P[pm,0]*72;out[pm,2]=P[pm,2]*90
nrm[pm]=N[pm]/np.array([72,100,90]);
def rot(a,b):
  a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])
  return np.eye(3)+K+K@K/(1+c)
for s in (1,-1):
  m=glove&(np.sign(P[:,0])==s);q=P[m]
  top=q[q[:,1]>q[:,1].max()-.03].mean(0);bot=q[q[:,1]<q[:,1].min()+.04].mean(0)
  bt=np.array([s*19.0,-28.,-1.]);bb=np.array([s*25.4,-57.5,2.5])
  ga=bot-top;ba=bb-bt;Lg=np.linalg.norm(ga);Lb=np.linalg.norm(ba);a=ga/Lg
  R=rot(ga,ba);u=q-top;t=u@a;perp=u-np.outer(t,a)
  out[m]=bt+np.outer(t*Lb/Lg,ba/Lb)+(perp@R.T)*84
  nrm[m]=N[m]@R.T
nrm/=np.linalg.norm(nrm,axis=1,keepdims=True)+1e-9
order=np.concatenate([np.where(glove)[0],np.where(~glove)[0]])
inv=np.empty(n,int);inv[order]=np.arange(n)
rec=np.zeros((n,14),np.uint8)
pos=np.round(out[order]*160).astype('<i2');rec[:,0:6]=pos.view(np.uint8).reshape(n,6)
rec[:,6:9]=np.round(nrm[order]*126).astype(np.int8).view(np.uint8)
rec[:,9]=28
uv=np.round(np.clip(UV[order],0,1)*65535).astype('<u2');rec[:,10:14]=uv.view(np.uint8).reshape(n,4)
idx=inv[I].astype('<u2').ravel()
blob=rec.tobytes()+idx.tobytes()
panels=[['arm',int(glove.sum()),0],['leg',int((~glove).sum()),0]]
jpg=base64.b64encode(open(W+'/tex.jpg','rb').read()).decode()
open(W+'/brawler_garment.js','w').write('const brawlerOutfit='+json.dumps([panels,n*14,base64.b64encode(blob).decode(),jpg])+';')
print(panels,'bounds',out.min(0).round(1),out.max(0).round(1))
