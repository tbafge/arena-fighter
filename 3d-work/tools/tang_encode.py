# Encode the Blender Tang Vest into the game's garment record format.
import sys,io,json,base64,numpy as np
from PIL import Image
src,out=sys.argv[1:3]
d=np.load(src,allow_pickle=True)
V,T,Sf,R,N,cov=d['v'],d['t'],d['s'],d['r'],d['n'],d['covered']
order_names=[r for r in ['neck','arm','torso','robe','leg'] if (R==r).any()]
order=np.concatenate([np.where(R==r)[0] for r in order_names])
inv=np.empty(len(V),int);inv[order]=np.arange(len(V))
m=len(V);rec=np.zeros((m,14),np.uint8)
rec[:,0:6]=np.round(V[order]*160).astype('<i2').view(np.uint8).reshape(m,6)
rec[:,6:9]=np.round(N[order]*126).astype(np.int8).view(np.uint8)
rec[:,9]=Sf[order].astype(np.uint8)
idx=inv[T].astype('<u2').ravel()
assert m<65536
buf=io.BytesIO();Image.new('RGB',(4,4),(40,40,60)).save(buf,'JPEG')
mask=np.packbits(cov.astype(np.uint8),bitorder='little')
pan=[[r,int((R==r).sum()),0] for r in order_names]
json.dump([pan,m*14,base64.b64encode(rec.tobytes()+idx.tobytes()).decode(),base64.b64encode(buf.getvalue()).decode(),base64.b64encode(mask.tobytes()).decode()],open(out,'w'))
print(pan,'verts',m,'tris',len(T),'bytes',m*14+len(idx)*2)
