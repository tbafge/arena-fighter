import sys,json
W,G=sys.argv[1],sys.argv[2]
s=open(W+'/V25.html').read()
def rep(a,b):
  global s
  assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
brawler=json.loads(open(W+'/brawler_garment.js').read()[len('const brawlerOutfit='):-1])
outfits={'0/1':brawler}
for key,name in [('0/4','Shinobi'),('1/4','Kunoichi_Battle_Suit'),('1/9','Celestial_Ruqun'),('0/10','Military_Officer'),('0/11','Tang_Vest')]:
  outfits[key]=json.load(open(G+'/'+name+'.json'))
L=s.split('\n');i=[k for k,l in enumerate(L) if l.startswith('const maidOutfit=')][0]
L.insert(i+1,'// Tripo garments fitted onto the combat body: key is gender/outfit.\nconst tripoOutfits='+json.dumps(outfits,separators=(',',':'))+';')
s='\n'.join(L)
rep("const garmentImages=couture[0].map(","""const tripoKeys=Object.keys(tripoOutfits);
const tripoImages=tripoKeys.map(key=>{
  const image=new Image();
  image.src='data:image/jpeg;base64,'+tripoOutfits[key][3];
  return image;
});
const garmentImages=couture[0].map(""")
rep("const garments=[...garmentImages,laceImage].map(","const garments=[...garmentImages,laceImage,...tripoImages].map(")
rep("const tailored=maid||outfit===index;\n    const baseline=!maid&&previous&&previousGarments;",
    "const tripo=tripoOutfits[index+'/'+outfit],brawler=index===0&&outfit===1;\n    const tailored=maid||!!tripo||outfit===index;\n    const baseline=!maid&&!tripo&&previous&&previousGarments;")
rep("const [panels,end,encoded]=maid?maidOutfit:(baseline||couture[0])[index];","const [panels,end,encoded]=maid?maidOutfit:tripo||(baseline||couture[0])[index];")
rep("""          if(tailored){
            const h=-pos[v*3+1];""","""          if(brawler){
            // Shirtless: keep the bare chest and upper arms, hide what the
            // Tripo pants, sash and forearm wraps cover.
            const h=-pos[v*3+1];
            if(part==='torso'||part==='arm'||part==='neck')tex[2*v]=17;
            if(part==='leg'||part==='torso'&&h>41||part==='arm'&&h>31||part==='Finger'||part==='Thumb')covered[v]=1;
          }else if(tripoMask){
            // Scanned coverage: hide only the skin the garment really covers.
            if(part!=='head')tex[2*v]=17;
            const k=v-start;
            covered[v]=(tripoMask[k>>3]>>(k&7))&1;
          }else if(tailored){
            const h=-pos[v*3+1];""")
# Buff build for the Shirtless Brawler: one smooth field over the whole bare
# body, so there are no cracks where the mesh changes region.
rep("""    const bodyFaces=new Uint16Array(raw.buffer,end);""","""    if(brawler){
      const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
      const axis=[[14.8,10,0],[19.3,27,-1],[22.4,46,2]];
      for(let v=start;v<flow.length;v++){
        const o=3*v,h=-pos[o+1],s=Math.sign(pos[o])||1,ax=Math.abs(pos[o]);
        // Thicker arms: push away from the upper arm and forearm lines.
        let best=1e9,cx=0,ch=0,cz=0;
        for(let k=0;k<2;k++){
          const [x0,h0,z0]=axis[k],[x1,h1,z1]=axis[k+1];
          const dx=x1-x0,dh=h1-h0,dz=z1-z0;
          const t=Math.max(0,Math.min(1,((ax-x0)*dx+(h-h0)*dh+(pos[o+2]-z0)*dz)/(dx*dx+dh*dh+dz*dz)));
          const px=x0+t*dx,ph=h0+t*dh,pz=z0+t*dz,d=(ax-px)**2+(h-ph)**2+(pos[o+2]-pz)**2;
          if(d<best){best=d;cx=px;ch=ph;cz=pz}
        }
        const arm=.24*smooth(11.5,15,ax)*(1-smooth(43,49,h))*smooth(4,9,h);
        pos[o]+=s*(ax-cx)*arm;pos[o+1]-=(h-ch)*arm*.3;pos[o+2]+=(pos[o+2]-cz)*arm;
        // Broad chest, lats and traps; leave the head alone.
        const neck=smooth(-1,5,h),chest=Math.exp(-((h-17)**2)/210)*neck;
        pos[o]*=1+.15*chest;
        pos[o+2]*=pos[o+2]>0?1+.2*Math.exp(-((h-16)**2)/70)*neck:1+.1*chest;
      }
    }
    const bodyFaces=new Uint16Array(raw.buffer,end);""")
rep("if(m==27){\n        c=lining*texture2D(garment,faceUV).rgb*.88;","if(m==28){\n        c=texture2D(garment,faceUV).rgb*1.15+vec3(.01,.012,.02);\n      }else if(m==27){\n        c=lining*texture2D(garment,faceUV).rgb*.88;")
rep("else if(m<24||m>27)c+=dark","else if(m<24||m>28)c+=dark")
rep("u.garment.value=garments[u.isMaid.value?2:index];","const tripoSlot=tripoKeys.indexOf(index+'/'+cfg.outfitId);\n    u.garment.value=garments[u.isMaid.value?2:tripoSlot>=0?3+tripoSlot:index];")
rep("        case 'skirt':blend(0,x>0?23:22,39,53);break;","        case 'skirt':blend(0,x>0?23:22,39,53);break;\n        // Long Tripo hems: lag behind the leading and trailing thigh.\n        case 'robe':{const z=p.getZ(i);a=0;b=z>0?21:26;w=.38*clamp01(Math.abs(z)/6)*clamp01((h-44)/20);break}")
rep("flow.push(region==='coat'?-Math.max(0,-pos[pos.length-2]-39)/52:0);","flow.push(region==='coat'?-Math.max(0,-pos[pos.length-2]-39)/52:region==='robe'?-Math.max(0,-pos[pos.length-2]-50)/110:0);")
rep("    const covered=new Uint8Array(start+end/20);","    const covered=new Uint8Array(start+end/20);\n    const tripoMask=tripo&&!brawler&&tripo[4]?Uint8Array.from(atob(tripo[4]),c=>c.charCodeAt(0)):null;")
rep("const neck=smooth(-1,5,h)","const neck=smooth(0,3,h)")
open(W+'/V25d.html','w').write(s)
print('ok',len(s))
