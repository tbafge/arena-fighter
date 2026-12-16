# Fit a Tripo GLB garment onto the game body using Astra's UV-matched
# imports (Urban Techwear male, Academy female) as a deformation reference.
import sys,json,base64,numpy as np
sys.path.insert(0,sys.path[0])
from glb_load import load
from scipy.spatial import cKDTree
G,name,gender,out=sys.argv[1:5]
c=json.load(open(G+'/../brawler/couture.json'))
gi=0 if gender=='m' else 1
refname='Urban_Techwear.glb' if gi==0 else 'Academy.glb'
panels,end,enc,jpg=c[0][gi];b=base64.b64decode(enc)
a=np.frombuffer(b[:end],dtype=np.uint8).reshape(-1,14);gp=a[:,:6].copy().view('<i2').reshape(-1,3)/160
guv=a[:,10:14].copy().view('<u2').reshape(-1,2)/65535
reg=np.concatenate([[r]*n for r,n,e in panels])
_,rp,_,_=load(G+'/'+refname)
RP=np.vstack([q['P'] for q in rp]);RUV=np.vstack([q['UV'] for q in rp])
d,ix=cKDTree(RUV).query(guv);ok=d<1e-4
Q=RP[ix][ok];Pg=gp[ok];R=reg[ok]
# global affine as ridge prior
A0=np.linalg.lstsq(np.c_[Q,np.ones(len(Q))],Pg,rcond=None)[0][:3].T
tree=cKDTree(Q)
j,pr,imgs,mats=load(G+'/'+name)
p0=pr[0];P,N,UV,I=p0['P'],p0['N'],p0['UV'],p0['I']
img=imgs[mats[p0['mat']]] if p0['mat'] is not None else imgs[0]
n=len(P)
# drop floating pieces near the head (masks): components entirely above 0.9
par=np.arange(n)
def f(x):
  while par[x]!=x: par[x]=par[par[x]];x=par[x]
  return x
for t in I:
  for u,v in ((t[0],t[1]),(t[1],t[2])):
    ru,rv=f(u),f(v)
    if ru!=rv: par[ru]=rv
root=np.array([f(i) for i in range(n)])
keep=np.ones(n,bool)
for r in np.unique(root):
  m=root==r
  if 'Shinobi' in name and P[m,1].min()>0.88: keep[m]=False
K=20;dd,nn=tree.query(P,K)
out_p=np.zeros_like(P);out_n=np.zeros_like(N)
lam=3e-4
for i in range(n):
  w=1/(dd[i]**2+1e-5);w/=w.sum()
  q=Q[nn[i]];pp=Pg[nn[i]]
  qb=w@q;pb=w@pp;dq=q-qb;dp=pp-pb
  C=(dq*w[:,None]).T@dq+lam*np.eye(3);B=(dp*w[:,None]).T@dq+lam*A0
  A=B@np.linalg.inv(C)
  out_p[i]=pb+A@(P[i]-qb)
  nv=np.linalg.inv(A).T@N[i];out_n[i]=nv/(np.linalg.norm(nv)+1e-9)
# Regions depend on position only, so UV-seam duplicates always agree.
votes=R[nn[:,:8]]
vote=np.array([max(set(v),key=list(v).count) for v in votes],dtype=object)
male=gi==0
def seg_dist(X,A,B):
  d=B-A;t=np.clip(((X-A)@d)/(d@d),0,1);return np.linalg.norm(X-(A+np.outer(t,d)),axis=1)
def poly(X,pts):
  return np.min([seg_dist(X,np.array(pts[k],float),np.array(pts[k+1],float)) for k in range(len(pts)-1)],axis=0)
gp_=out_p*np.array([1,-1,1])   # x, h, z
legd=np.min([poly(gp_,[(s*6.3,47,0),(s*(11 if male else 9.5),88,0),(s*(14 if male else 11.5),120,0),(s*(14 if male else 11.5),130,9)]) for s in (1,-1)],axis=0)
armd=np.min([poly(gp_,[(s*14.8,10,0),(s*19.3,27,-1),(s*22.4,46,2),(s*25.5,57,3)]) for s in (1,-1)],axis=0)
h=gp_[:,1]
# Arm tube per 3-unit height band, measured on Astra's reference import.
gref=gp*np.array([1,-1,1]);armref=gref[reg=='arm'];torref=gref[reg=='torso']
bands=np.arange(-6,72,3.0);cx=np.full(len(bands),np.nan);cz=cx.copy();rr=cx.copy();tw=cx.copy()
for k,b0 in enumerate(bands):
  q=armref[(armref[:,1]>=b0-3)&(armref[:,1]<b0+3)]
  if len(q)>8:
    ax_=np.abs(q[:,0]);cx[k]=np.median(ax_);cz[k]=np.median(q[:,2])
    rr[k]=np.percentile(np.hypot(ax_-cx[k],q[:,2]-cz[k]),92)
  t=torref[(torref[:,1]>=b0-3)&(torref[:,1]<b0+3)]
  if len(t)>8: tw[k]=np.percentile(np.abs(t[:,0]),97)
ok_=~np.isnan(cx)
def band(v,arr):
  m=~np.isnan(arr);return np.interp(v,bands[m],arr[m])
hb=np.clip(h,bands[ok_].min(),bands[ok_].max())
dd_=np.hypot(np.abs(gp_[:,0])-band(hb,cx),gp_[:,2]-band(hb,cz))
inband=(h>=bands[ok_].min()-2)&(h<=bands[ok_].max()+4)
torsow=np.where(h<=40,band(np.clip(h,0,40),tw),0)
geo_arm=inband&(dd_<band(hb,rr)*1.25+2.5)&(np.abs(gp_[:,0])>torsow+0.5)
# Hands: Astra's reference stops at the wrist, so add a capsule from the
# last measured wrist band to the fingertips.
hw=bands[ok_].max();wx,wz=band(hw,cx),band(hw,cz)
hand=poly(np.c_[np.abs(gp_[:,0]),gp_[:,1],gp_[:,2]],[(wx,hw-4,wz),(25.5,62,3)])<5.5
geo_arm|=hand&(h>40)
region=np.where(geo_arm|((vote=='arm')&(np.abs(out_p[:,0])>26)),'arm',
        np.where(h<44,'torso',np.where(legd<10.5,'leg','robe'))).astype(object)
print(' arm band h',bands[ok_].min(),bands[ok_].max(),'radius',np.nanmax(rr).round(1))
order_names=[r for r in ['arm','torso','robe','leg'] if (region[keep]==r).any()]
order=np.concatenate([np.where(keep&(region==r))[0] for r in order_names])
inv=-np.ones(n,int);inv[order]=np.arange(len(order))
tri=I[keep[I].all(1)]
m=len(order);rec=np.zeros((m,14),np.uint8)
rec[:,0:6]=np.round(np.clip(out_p[order]*160,-32767,32767)).astype('<i2').view(np.uint8).reshape(m,6)
rec[:,6:9]=np.round(out_n[order]*126).astype(np.int8).view(np.uint8)
rec[:,9]=28
rec[:,10:14]=np.round(np.clip(UV[order],0,1)*65535).astype('<u2').view(np.uint8).reshape(m,4)
idx=inv[tri].astype('<u2').ravel()
pan=[[r,int((region[order]==r).sum()),0] for r in order_names]
json.dump([pan,m*14,base64.b64encode(rec.tobytes()+idx.tobytes()).decode(),base64.b64encode(img[1]).decode()],open(out,'w'))
print(name,pan,'dropped',int((~keep).sum()),'bounds',out_p[keep].min(0).round(1),out_p[keep].max(0).round(1))
