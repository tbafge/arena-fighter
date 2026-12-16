# Refit the Brawler's Tripo wraps to the sculpted forearms and scan which base
# skin the pants, sash and wraps really cover. Adds mask + morph flag.
import sys,json,base64,numpy as np
from scipy.spatial import cKDTree
S=sys.argv[1]
d=json.loads(open(S+'/brawler/brawler_garment.js').read()[len('const brawlerOutfit='):-1])
pan,end,enc,jpg=d[:4]
raw=bytearray(base64.b64decode(enc));a=np.frombuffer(bytes(raw[:end]),dtype=np.uint8).reshape(-1,14).copy()
gp=a[:,:6].copy().view('<i2').reshape(-1,3).astype(float)/160
I=np.frombuffer(bytes(raw[end:]),dtype='<u2').reshape(-1,3).astype(int)
b=np.load(S+'/brawler/base0.npz',allow_pickle=True);m=np.load(S+'/morph/buff.npz')
bp,bn,breg=m['p'],m['n'],b['reg'];bh=-bp[:,1]
reg=np.concatenate([[r]*c for r,c,e in pan])
# push wrap/glove vertices out of the sculpted forearm (keeps their shape: smooth push)
arm=(breg=='arm')|(breg=='Finger')|(breg=='Thumb')
t=cKDTree(bp[arm]);AP,AN=bp[arm],bn[arm]
isw=reg=='arm'
for it in range(6):
  dd,k=t.query(gp[isw]);sd=np.einsum('ij,ij->i',gp[isw]-AP[k],AN[k])
  push=np.where((sd<0.5)&(dd<6),0.5-sd,0)[:,None]*AN[k]
  # spread the push along each wrap ring (same side, similar height)
  gw=gp[isw];pw=push.copy()
  tt=cKDTree(gw);nb=tt.query_ball_point(gw,2.2)
  pw=np.array([push[x].max(0)*0.5+push[x].mean(0)*0.5 for x in nb])
  gp[isw]+=pw
  if np.abs(push).max()<0.05:break
print('wrap push iterations',it+1)
# pants, sash and belt hang outside the sculpted hips and thighs: push out of
# the body, then smooth the push over the welded garment surface
body=(breg=='torso')|(breg=='leg')
bt=cKDTree(bp[body]);BPb,BNb=bp[body],bn[body]
isl=(reg=='leg')
key=np.round(gp*64).astype(np.int64);_,weld=np.unique(key,axis=0,return_inverse=True);weld=weld.ravel();nw=weld.max()+1
e=np.r_[weld[I][:,[0,1]],weld[I][:,[1,2]],weld[I][:,[2,0]]]
from scipy.sparse import coo_matrix
A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(nw,nw));A=((A+A.T)>0).astype(float).tocsr()
deg=np.asarray(A.sum(1)).ravel()+1e-9
for it in range(8):
  dd,k=bt.query(gp);sd=np.einsum('ij,ij->i',gp-BPb[k],BNb[k])
  push=np.where(isl[:,None]&((sd<0.7)&(dd<8))[:,None],(0.7-sd)[:,None]*BNb[k],0)
  W=np.zeros((nw,3));np.add.at(W,weld,push);W/=np.bincount(weld,minlength=nw)[:,None]
  for _ in range(4):
    Sm=(A@W)/deg[:,None]
    big=np.linalg.norm(W,axis=1)>=np.linalg.norm(Sm,axis=1)
    W=np.where(big[:,None],W,Sm*.9+W*.1)
  gp=gp+W[weld]*isl[:,None]
  if np.linalg.norm(push,axis=1).max()<0.08:break
print('pants push iterations',it+1)
a[:,:6]=np.round(gp*160).astype('<i2').view(np.uint8).reshape(-1,6)
# coverage
TA,TB,TC=gp[I[:,0]],gp[I[:,1]],gp[I[:,2]]
def gwn(pts):
  res=np.zeros(len(pts))
  for s0 in range(0,len(pts),64):
    x=pts[s0:s0+64][:,None,:];a_=TA[None]-x;b_=TB[None]-x;c_=TC[None]-x
    la,lb,lc=[np.linalg.norm(v,axis=2) for v in (a_,b_,c_)]
    det=np.einsum('ijk,ijk->ij',a_,np.cross(b_,c_))
    den=la*lb*lc+np.einsum('ijk,ijk->ij',a_,b_)*lc+np.einsum('ijk,ijk->ij',b_,c_)*la+np.einsum('ijk,ijk->ij',c_,a_)*lb
    res[s0:s0+64]=np.abs((2*np.arctan2(det,den)).sum(1)/(4*np.pi))
  return res
cov=np.zeros(len(bp),bool);cov[breg=='leg']=bh[breg=='leg']>58   # hip tops stay, under the waistband
test=np.where(np.isin(breg,['torso','arm','Finger','Thumb'])&(bh>24))[0]
wn=gwn(bp[test]);sd,_=cKDTree(gp).query(bp[test])
cov[test]=((wn>0.35)|(sd<0.7))&~np.isin(breg[test],['torso'])
# hands: the Tripo gloves replace them
cov[np.isin(breg,['Finger','Thumb'])|((breg=='arm')&(bh>=44))]=True
# torso below the pants' waistband: always hidden (no slit at the back)
cov[breg=='torso']=bh[breg=='torso']>47   # pants cover the rest by depth
print('torso shown',int((~cov[breg=='torso']).sum()),'/',int((breg=='torso').sum()),' arm shown',int((~cov[breg=='arm']).sum()),'/',int((breg=='arm').sum()))
mask=np.packbits(cov.astype(np.uint8),bitorder='little')
blob=a.tobytes()+bytes(raw[end:])
json.dump([pan,end,base64.b64encode(blob).decode(),jpg,base64.b64encode(mask.tobytes()).decode(),1],open(S+'/glb/Shirtless_Brawler.json','w'))
# shared morph table for the VRoid section (male)
rec=np.zeros((len(bp),9),np.uint8)
rec[:,0:6]=np.round(bp*160).astype('<i2').view(np.uint8).reshape(-1,6)
rec[:,6:9]=np.round(bn*126).astype(np.int8).view(np.uint8)
open(S+'/glb/buffMorph.b64','w').write(base64.b64encode(rec.tobytes()).decode())
print('morph bytes',rec.nbytes)
