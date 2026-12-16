# Fit a Tripo GLB garment onto the combat body.
#  1. Deformation: moving least squares learned from Astra's UV-matched imports
#     (Urban Techwear for male, Academy for female). Neighbourhoods widen and
#     regularise toward a global affine far from the reference surface, so
#     wide sleeves and long hems bend smoothly instead of shattering.
#  2. Segmentation: geodesic (along the welded surface) nearest of arm / leg /
#     torso seed tubes around the game skeleton. A piece follows what it hangs
#     from. Hems that hang from the waist become 'robe'.
#  3. Coverage: generalised winding number of the base body's neck and hand
#     vertices against the fitted garment; uncovered skin stays visible.
# usage: tripo_convert2.py GLBDIR name.glb m|f out.json
import sys,json,base64,heapq,numpy as np
sys.path.insert(0,sys.path[0])
from glb_load import load
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
G,name,gender,out=sys.argv[1:5]
B=G+'/../brawler/'
gi=0 if gender=='m' else 1
male=gi==0

# --- reference pairs (ref GLB position -> Astra game position) --------------
c=json.load(open(B+'couture.json'))
panels,end,enc,_=c[0][gi];b=base64.b64decode(enc)
a=np.frombuffer(b[:end],dtype=np.uint8).reshape(-1,14)
gp=a[:,:6].copy().view('<i2').reshape(-1,3)/160
guv=a[:,10:14].copy().view('<u2').reshape(-1,2)/65535
_,rp,_,_=load(G+'/'+('Urban_Techwear.glb' if male else 'Academy.glb'))
RP=np.vstack([q['P'] for q in rp]);RUV=np.vstack([q['UV'] for q in rp])
d,ix=cKDTree(RUV).query(guv);ok=d<1e-4
Q=RP[ix][ok];Pg=gp[ok]
A0=np.linalg.lstsq(np.c_[Q,np.ones(len(Q))],Pg,rcond=None)[0]
L0,t0=A0[:3].T,A0[3]
tree=cKDTree(Q)

# --- new garment --------------------------------------------------------------
j,pr,imgs,mats=load(G+'/'+name)
p0=pr[0];P,N,UV,I=p0['P'],p0['N'],p0['UV'],p0['I']
img=imgs[mats[p0['mat']]] if p0['mat'] is not None else imgs[0]
n=len(P)
key=np.round(P*2e4).astype(np.int64);_,weld=np.unique(key,axis=0,return_inverse=True);weld=weld.ravel()
nw=weld.max()+1

# drop the Shinobi face mask (floats in front of the face)
keep=np.ones(n,bool)
if 'Shinobi' in name:
  e=np.r_[weld[I][:,[0,1]],weld[I][:,[1,2]]]
  from scipy.sparse.csgraph import connected_components
  _,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(nw,nw)),directed=False)
  lab=lab[weld]
  for r in np.unique(lab):
    m=lab==r
    if P[m,1].min()>0.88: keep[m]=False

# --- 0. proportion check: shoulder line against the reference ---------------------
def shoulder_line(Pp,skip=None):
  v=[]
  for x0 in (0.09,0.12):
    m=(np.abs(Pp[:,0])>x0-0.012)&(np.abs(Pp[:,0])<x0+0.012)&(np.abs(Pp[:,2])<0.06)
    if skip is not None: m&=skip
    v.append(Pp[m,1].max())
  return np.mean(v)
sref=shoulder_line(RP);snew=shoulder_line(P,keep)
scale=sref/snew
if abs(scale-1)>0.03:
  P=P*scale
  print(f' rescaled x{scale:.3f} (shoulders {snew:.3f} -> {sref:.3f})')
# --- 1. smooth adaptive MLS ---------------------------------------------------
K=64
dd,nn=tree.query(P,K)
outp=np.zeros_like(P);outn=np.zeros_like(N)
for i in range(n):
  d0=dd[i,0];sig=max(0.011,0.9*d0+0.004)
  w=np.exp(-dd[i]**2/(2*sig*sig));w/=w.sum()
  q=Q[nn[i]];pp=Pg[nn[i]];qb=w@q;pb=w@pp;dq=q-qb;dp=pp-pb
  lam=2.5e-4+1.5*d0*d0
  C=(dq*w[:,None]).T@dq+lam*np.eye(3);Bm=(dp*w[:,None]).T@dq+lam*L0
  A=Bm@np.linalg.inv(C)
  outp[i]=pb+A@(P[i]-qb)
  nv=np.linalg.inv(A).T@N[i];outn[i]=nv/(np.linalg.norm(nv)+1e-9)
# Seam duplicates must land on exactly the same spot.
for arr in (outp,):
  acc=np.zeros((nw,3));cnt=np.bincount(weld,minlength=nw)[:,None]
  np.add.at(acc,weld,arr);arr[:]=(acc/cnt)[weld]

# Depth centring in game space: Tripo centres the bounding box, so a long
# trailing hem shifts the body forward. Compare the garment's chest shell with
# the base torso at the same height and shift the whole garment to match.
_b=np.load(B+f'base{gi}.npz',allow_pickle=True)
_bt=_b['p'][(_b['reg']=='torso')&(np.abs(_b['p'][:,0])<4)&(-_b['p'][:,1]>14)&(-_b['p'][:,1]<30)]
bmid=(_bt[:,2].min()+_bt[:,2].max())/2
gm=keep&(np.abs(outp[:,0])<4)&(-outp[:,1]>14)&(-outp[:,1]<30)
gz=outp[gm,2];gmid=(np.percentile(gz,5)+np.percentile(gz,95))/2
shift=bmid-gmid
_bl=_b['p'][(_b['reg']=='leg')&(-_b['p'][:,1]>70)&(-_b['p'][:,1]<90)]
blmid=(_bl[:,2].min()+_bl[:,2].max())/2
Sx=np.c_[np.abs(outp[:,0]),-outp[:,1],outp[:,2]]
lx=11 if male else 9.5
ax_=14 if male else 11.5
lm=keep&(Sx[:,1]>104)&(Sx[:,1]<118)&(np.abs(Sx[:,0]-ax_)<4)
lz=outp[lm,2];lmid=(np.percentile(lz,5)+np.percentile(lz,95))/2
lshift=0.0-lmid   # shin pivots sit at z=0
if abs(lshift)<1.5: lshift=0.0
print(f' chest centre: base {bmid:+.1f}, garment {gmid:+.1f} -> {shift:+.1f};  legs: base {blmid:+.1f}, garment {lmid:+.1f} -> {lshift:+.1f}')
hh=-outp[:,1];t_=np.clip((hh-30)/50,0,1);t_=t_*t_*(3-2*t_)
outp[:,2]+=shift*(1-t_)+lshift*t_
# --- 2. geodesic segmentation in game space -----------------------------------
X=outp*np.array([1,-1,1])            # x, height (down), z
S=14.8 if male else 12.0
def seg_dist(Y,A_,B_):
  A_=np.array(A_,float);B_=np.array(B_,float);dv=B_-A_
  t=np.clip(((Y-A_)@dv)/(dv@dv),0,1);return np.linalg.norm(Y-(A_+np.outer(t,dv)),axis=1)
def chain(Y,pts):return np.min([seg_dist(Y,pts[k],pts[k+1]) for k in range(len(pts)-1)],axis=0)
Xa=np.c_[np.abs(X[:,0]),X[:,1],X[:,2]]
armc=[(S+1.5,12,0),(S+4.5,27,-1),(S+7.6,46,2),(S+10,57,3)]
legc=[(6.3,52,0),(11 if male else 9.5,88,0),(14 if male else 11.5,120,0),(14 if male else 11.5,129,7)]
darm=chain(Xa,armc);dleg=chain(Xa,legc)
h=X[:,1]
seed_arm=(darm<4.2)&(h<47)&(h>14)
seed_leg=(dleg<5.5)&(h>58)
seed_tor=(np.abs(X[:,0])<7)&(h>6)&(h<36)
# welded graph with game-space edge lengths
Wv=np.zeros((nw,3));np.add.at(Wv,weld,X);Wv/=np.bincount(weld,minlength=nw)[:,None]
WI=weld[I];e=np.r_[WI[:,[0,1]],WI[:,[1,2]],WI[:,[2,0]]];e=e[e[:,0]!=e[:,1]]
ln=np.linalg.norm(Wv[e[:,0]]-Wv[e[:,1]],axis=1)+1e-6
Gm=coo_matrix((np.r_[ln,ln],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nw,nw)).tocsr()
def wseeds(mask):
  s=np.zeros(nw,bool);s[weld[mask]]=True;return np.where(s)[0]
dist={}
for k_,m_ in (('arm',seed_arm),('leg',seed_leg),('torso',seed_tor)):
  sd=wseeds(m_)
  dist[k_]=dijkstra(Gm,indices=sd,min_only=True) if len(sd) else np.full(nw,np.inf)
lab=np.array(['arm','leg','torso'])[np.argmin(np.c_[dist['arm'],dist['leg'],dist['torso']],axis=1)]
unreached=~np.isfinite(np.min(np.c_[dist['arm'],dist['leg'],dist['torso']],axis=1))
lab=lab[weld];unreached=unreached[weld]
# Pieces not connected to any seed: nearest seed tube in space.
# Pieces not connected to any seed (tassels, loose trims): copy the label of
# the nearest connected vertex.
if unreached.any() and (~unreached).any():
  _,nb=cKDTree(X[~unreached]).query(X[unreached]);lab[unreached]=lab[~unreached][nb]
region=np.where(lab=='arm','arm',np.where(h<44,'torso',np.where((lab=='leg')|(dleg<7),'leg','robe'))).astype(object)
# --- 2b. align sleeves and gloves to the skeleton arm chain --------------------
# Per side, compare the garment's arm centreline (median of the core in 3-unit
# height bands) with the skeleton chain and shift arm vertices onto it; also
# bring the fingertips to the skeleton's hand length.
def chain_at(hq):
  pts=np.array(armc,float);return np.interp(hq,pts[:,1],pts[:,0]),np.interp(hq,pts[:,1],pts[:,2])
isarm=region=='arm'
for s_ in (1,-1):
  side=isarm&(np.sign(X[:,0])==s_)
  if side.sum()<50: continue
  core=side&(darm<9)
  hb=np.arange(10,64,3.0);dx=np.full(len(hb),np.nan);dz=dx.copy()
  for k_,b0 in enumerate(hb):
    q=Xa[core&(np.abs(h-b0)<2.5)]
    if len(q)>6:
      tx,tz=chain_at(b0);dx[k_]=tx-np.median(q[:,0]);dz[k_]=tz-np.median(q[:,2])
  okb=~np.isnan(dx)
  if okb.sum()<3: continue
  # smooth the correction along the arm
  dxs=np.convolve(np.interp(hb,hb[okb],dx[okb]),np.ones(3)/3,'same');dzs=np.convolve(np.interp(hb,hb[okb],dz[okb]),np.ones(3)/3,'same')
  dxs[0],dzs[0]=dx[okb][0],dz[okb][0];dxs[-1],dzs[-1]=dx[okb][-1],dz[okb][-1]
  hv=h[side];ramp=np.clip((hv-9)/9,0,1);ramp=ramp*ramp*(3-2*ramp)
  X[side,0]+=s_*np.interp(hv,hb,dxs)*ramp;X[side,2]+=np.interp(hv,hb,dzs)*ramp
  tip=np.percentile(h[side&(darm<6)],99.5)
  if tip>59.5:
    kk=(59-27)/(tip-27);hv2=h[side];X[side,1]=np.where(hv2>27,27+(hv2-27)*kk,hv2)
  print(f' arm side {s_:+d}: shift x {np.nanmean(dx):+.1f} z {np.nanmean(dz):+.1f}, tip {tip:.1f}')
outp=X*np.array([1,-1,1]);h=X[:,1]
# --- 2c. cloth-vs-body collision --------------------------------------------------
# Push garment vertices that sit inside the base body (shoulders, chest,
# upper arms) out along the body normal, then smooth the push over the
# welded surface so the fix never leaves dents or spikes.
base=np.load(B+f'base{gi}.npz',allow_pickle=True)
bp,bn,breg=base['p'],base['n'],base['reg']
bh=-bp[:,1]
solid=((breg=='neck')|((breg=='torso')&(bh<40))|((breg=='arm')&(bh<44)))
btree=cKDTree(bp[solid]);BP,BN=bp[solid],bn[solid]
nbr=[[] for _ in range(nw)]
for a_,b_ in e: nbr[a_].append(b_);nbr[b_].append(a_)
nbr=[np.unique(x) for x in nbr]
movable=keep&(region!='leg')&(region!='robe')
for it in range(6):
  dist_,k_=btree.query(outp)
  sdv=np.einsum('ij,ij->i',outp-BP[k_],BN[k_])
  push=np.where(movable&(dist_<7)&(sdv<0.55),(0.55-sdv),0)[:,None]*BN[k_]
  # per welded vertex, then a few smoothing passes (keep the max magnitude)
  Wd=np.zeros((nw,3));np.add.at(Wd,weld,push);Wd/=np.bincount(weld,minlength=nw)[:,None]
  for _ in range(3):
    Sm=np.array([Wd[x].mean(0) if len(x) else 0 for x in nbr])
    big=np.linalg.norm(Wd,axis=1)>=np.linalg.norm(Sm,axis=1)
    Wd=np.where(big[:,None],Wd,Sm*.85+Wd*.15)
  outp=outp+Wd[weld]*movable[:,None]
  print(f' collision pass {it}: pushed {int((np.linalg.norm(push,axis=1)>0.05).sum())} verts, max {np.linalg.norm(push,axis=1).max():.2f}')
  if np.linalg.norm(push,axis=1).max()<0.1: break
X=outp*np.array([1,-1,1]);h=X[:,1]

# --- 2d. face mask (Shinobi): fit the floating mask over the lower face --------
if 'Shinobi' in name:
  mk=~keep
  q=P[mk];lo,hi=q.min(0),q.max(0)
  tx=(q[:,0]/max(abs(lo[0]),hi[0]))*6.3
  ty=-4.8+(q[:,1]-lo[1])/(hi[1]-lo[1])*10.8
  tz=-0.4+(q[:,2]-lo[2])/(hi[2]-lo[2])*9.0
  mp=np.c_[tx,ty,tz]
  head=(breg=='head')|(breg=='neck')
  ht=cKDTree(bp[head]);HP,HN=bp[head],bn[head]
  for it in range(8):
    d_,k_=ht.query(mp);sdv=np.einsum('ij,ij->i',mp-HP[k_],HN[k_])
    mp=mp+np.where(sdv<0.35,0.35-sdv,0)[:,None]*HN[k_]
  outp[mk]=mp;outn[mk]=N[mk]
  keep[:]=True;region[mk]='head'
  print(' mask fitted: y',mp[:,1].min().round(1),mp[:,1].max().round(1),'z',mp[:,2].min().round(1),mp[:,2].max().round(1))
order_names=[r for r in ['head','arm','torso','robe','leg'] if (region[keep]==r).any()]

# --- 3. coverage of base skin (neck + hands) ----------------------------------
tri=I[keep[I].all(1)]
TA,TB,TC=outp[tri[:,0]],outp[tri[:,1]],outp[tri[:,2]]
def gwn(pts):
  res=np.zeros(len(pts))
  for s0 in range(0,len(pts),64):
    x=pts[s0:s0+64][:,None,:]
    a_=TA[None]-x;b_=TB[None]-x;c_=TC[None]-x
    la,lb,lc=[np.linalg.norm(v,axis=2) for v in (a_,b_,c_)]
    det=np.einsum('ijk,ijk->ij',a_,np.cross(b_,c_))
    den=la*lb*lc+np.einsum('ijk,ijk->ij',a_,b_)*lc+np.einsum('ijk,ijk->ij',b_,c_)*la+np.einsum('ijk,ijk->ij',c_,a_)*lb
    res[s0:s0+64]=np.abs((2*np.arctan2(det,den)).sum(1)/(4*np.pi))
  return res
covered=np.zeros(len(bp),bool)
covered[np.isin(breg,['torso','leg'])]=True
tests=np.where(np.isin(breg,['neck','arm','Finger','Thumb']))[0]
wn=gwn(bp[tests]);sd,_=cKDTree(outp[keep]).query(bp[tests])
inside=(wn>0.35)|(sd<0.9)
tb=bp[tests];oldrule=(breg[tests]=='neck')&((-tb[:,1]>5)|(np.abs(tb[:,0])>4.5))
covered[tests]=inside|(oldrule&(sd<3.0))
# Arms are wholly sleeved (upper arms always); hands are decided per side:
# a hand mostly inside a Tripo glove is hidden, otherwise all of it shows.
hy=-bp[:,1]
handseg=[(S+7.6,46,2),(S+10,57,3)]
for s in (1,-1):
  hand=np.isin(breg,['Finger','Thumb'])|((breg=='arm')&(hy>=44))
  hand&=np.sign(bp[:,0])==s
  frac=covered[hand].mean()
  # Does the garment bring its own glove on this side?
  own=int(((region=='arm')&(np.sign(X[:,0])==s)&(chain(Xa,handseg)<3.2)&(h>48)).sum())
  covered[hand]=own>60
  print(f'   own glove verts {own}')
  covered[(breg=='arm')&(hy<44)&(np.sign(bp[:,0])==s)]=True
  print(f' hand side {s:+d}: {frac:.0%} inside garment ->',('hidden' if frac>0.5 else 'shown'))
neck=breg=='neck'
if 'Shinobi' in name:
  # Under the mask the shinobi wears a dark inner layer, not bare skin.
  covered[neck&(hy>4.2)]=True
print(' neck verts shown',int((~covered[neck]).sum()),'/',int(neck.sum()))
mask=np.packbits(covered.astype(np.uint8),bitorder='little')

# --- encode ---------------------------------------------------------------------
order=np.concatenate([np.where(keep&(region==r))[0] for r in order_names])
inv=-np.ones(n,int);inv[order]=np.arange(len(order))
m=len(order);rec=np.zeros((m,14),np.uint8)
rec[:,0:6]=np.round(np.clip(outp[order]*160,-32767,32767)).astype('<i2').view(np.uint8).reshape(m,6)
rec[:,6:9]=np.round(outn[order]*126).astype(np.int8).view(np.uint8)
rec[:,9]=28
rec[:,10:14]=np.round(np.clip(UV[order],0,1)*65535).astype('<u2').view(np.uint8).reshape(m,4)
idx=inv[tri].astype('<u2').ravel()
pan=[[r,int((region[order]==r).sum()),0] for r in order_names]
json.dump([pan,m*14,base64.b64encode(rec.tobytes()+idx.tobytes()).decode(),base64.b64encode(img[1]).decode(),
           base64.b64encode(mask.tobytes()).decode()],open(out,'w'))
print(name,pan,'dropped',int((~keep).sum()),'bounds',outp[keep].min(0).round(1),outp[keep].max(0).round(1))
