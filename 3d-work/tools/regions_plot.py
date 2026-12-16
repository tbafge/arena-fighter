import sys,json,base64,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
names=sys.argv[2:];fig,ax=plt.subplots(2,len(names),figsize=(4.5*len(names),12),squeeze=False)
col={'arm':'r','torso':'g','robe':'orange','leg':'b','coat':'m','pleat':'c'}
for k,n in enumerate(names):
  pan,end,enc,jpg=json.load(open(n+'.json'))[:4]
  b=base64.b64decode(enc);a=np.frombuffer(b[:end],dtype=np.uint8).reshape(-1,14);p=a[:,:6].copy().view('<i2').reshape(-1,3)/160
  I=np.frombuffer(b[end:],dtype='<u2').reshape(-1,3);reg=np.concatenate([[r]*c for r,c,e in pan])
  for r in col:
    m=reg[I[:,0]]==r
    if m.any():
      ax[0,k].triplot(p[:,0],p[:,1],I[m],lw=.15,color=col[r]);ax[1,k].triplot(p[:,2],p[:,1],I[m],lw=.15,color=col[r])
  ax[0,k].set_title(n);ax[0,k].set_aspect('equal');ax[1,k].set_aspect('equal')
plt.tight_layout();plt.savefig(sys.argv[1],dpi=60)
