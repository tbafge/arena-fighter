import sys
from PIL import Image
pre,out=sys.argv[1],sys.argv[2];looks=sys.argv[3].split(',');names=sys.argv[4].split(',')
cw=int(sys.argv[5]) if len(sys.argv)>5 else 330
rows=[]
for lk in looks:
  g,o=lk.split('/')
  ims=[]
  for n in names:
    im=Image.open(f'{pre}-{g}-{o}-{n}.png');w,h=im.size
    im=im.crop((int(w*.2),int(h*.02),int(w*.8),int(h*.98)));im=im.resize((cw,int(cw*im.size[1]/im.size[0])))
    ims.append(im)
  r=Image.new('RGB',(cw*len(ims),ims[0].size[1]))
  for k,im in enumerate(ims):r.paste(im,(k*cw,0))
  rows.append(r)
S=Image.new('RGB',(rows[0].size[0],sum(r.size[1] for r in rows)))
y=0
for r in rows:S.paste(r,(0,y));y+=r.size[1]
S.save(out);print(S.size)
