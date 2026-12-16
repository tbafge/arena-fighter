import sys
from PIL import Image
pre,out=sys.argv[1],sys.argv[2];looks=sys.argv[3:]
rows=[]
for lk in looks:
  g,o=lk.split('/')
  ims=[Image.open(f'{pre}-{g}-{o}-{s}.png') for s in ['0','1','2','3','atk']]
  h=360;ims=[i.resize((int(i.size[0]*h/i.size[1]),h)) for i in ims]
  r=Image.new('RGB',(sum(i.size[0] for i in ims),h));x=0
  for im in ims:r.paste(im,(x,0));x+=im.size[0]
  rows.append(r)
S=Image.new('RGB',(max(r.size[0] for r in rows),sum(r.size[1] for r in rows)));y=0
for r in rows:S.paste(r,(0,y));y+=r.size[1]
S.save(out);print(S.size)
