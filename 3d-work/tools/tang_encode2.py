# Encode Tang Vest v2 (UV-mapped, dye-map texture) into the game garment format.
import sys,json,base64,numpy as np
src,atlas,out=sys.argv[1:4]
d=np.load(src,allow_pickle=True)
V,N,UV,T,C,R,cov=d['v'],d['n'],d['uv'],d['t'],d['code'],d['r'],d['covered']
order_names=[r for r in ['head','neck','arm','Finger','Thumb','torso','coat','robe','skirt2','leg'] if (R==r).any()]
assert set(np.unique(R))<=set(order_names),np.unique(R)
order=np.concatenate([np.where(R==r)[0] for r in order_names])
inv=np.empty(len(V),int);inv[order]=np.arange(len(V))
m=len(V);assert m<65536,m
rec=np.zeros((m,14),np.uint8)
rec[:,0:6]=np.round(V[order]*160).astype('<i2').view(np.uint8).reshape(m,6)
rec[:,6:9]=np.round(N[order]*126).astype(np.int8).view(np.uint8)
rec[:,9]=C[order].astype(np.uint8)
rec[:,10:14]=np.round(np.clip(UV[order],0,1)*65535).astype('<u2').view(np.uint8).reshape(m,4)
idx=inv[T].astype('<u2').ravel()
mask=np.packbits(cov.astype(np.uint8),bitorder='little')
pan=[[r,int((R==r).sum()),0] for r in order_names]
jpg=base64.b64encode(open(atlas,'rb').read()).decode()
json.dump([pan,m*14,base64.b64encode(rec.tobytes()+idx.tobytes()).decode(),jpg,base64.b64encode(mask.tobytes()).decode(),1,1],open(out,'w'))
print(pan,'verts',m,'tris',len(T),'mesh bytes',m*14+len(idx)*2,'jpg',len(jpg))
