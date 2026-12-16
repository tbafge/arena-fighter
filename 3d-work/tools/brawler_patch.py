import sys
W=sys.argv[1]
s=open(W+'/V25.html').read()
def rep(a,b,count=1):
  global s
  assert s.count(a)==count,(a,s.count(a));s=s.replace(a,b)
L=s.split('\n');i=[k for k,l in enumerate(L) if l.startswith('const maidOutfit=')][0]
L.insert(i+1,open(W+'/brawler_garment.js').read());s='\n'.join(L)
rep("const garmentImages=couture[0].map(","const brawlerImage=new Image();\nbrawlerImage.src='data:image/jpeg;base64,'+brawlerOutfit[3];\nconst garmentImages=couture[0].map(")
rep("const garments=[...garmentImages,laceImage].map(","const garments=[...garmentImages,laceImage,brawlerImage].map(")
rep("const tailored=maid||outfit===index;\n    const baseline=!maid&&previous&&previousGarments;",
    "const brawler=index===0&&outfit===1;\n    const tailored=maid||brawler||outfit===index;\n    const baseline=!maid&&!brawler&&previous&&previousGarments;")
rep("const [panels,end,encoded]=maid?maidOutfit:(baseline||couture[0])[index];","const [panels,end,encoded]=maid?maidOutfit:brawler?brawlerOutfit:(baseline||couture[0])[index];")
rep("""          if(tailored){
            const h=-pos[v*3+1];""","""          if(brawler){
            // Shirtless: keep the bare chest and upper arms, hide what the
            // Tripo pants, sash and forearm wraps cover.
            const h=-pos[v*3+1];
            if(part==='torso'||part==='arm'||part==='neck')tex[2*v]=17;
            if(part==='leg'||part==='torso'&&h>41||part==='arm'&&h>31||part==='Finger'||part==='Thumb')covered[v]=1;
          }else if(tailored){
            const h=-pos[v*3+1];""")
rep("if(m==27){\n        c=lining*texture2D(garment,faceUV).rgb*.88;","if(m==28){\n        c=texture2D(garment,faceUV).rgb*1.15+vec3(.01,.012,.02);\n      }else if(m==27){\n        c=lining*texture2D(garment,faceUV).rgb*.88;")
rep("else if(m<24||m>27)c+=dark","else if(m<24||m>28)c+=dark")
rep("u.garment.value=garments[u.isMaid.value?2:index];","u.garment.value=garments[u.isMaid.value?2:index===0&&cfg.outfitId===1?3:index];")
open(W+'/V25b.html','w').write(s)
print('ok')
