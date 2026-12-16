# Patch a scratch copy of V25 with the custom 3D outfits.
#  outfit data: [panels, end, records+indices b64, jpg b64, coverage mask b64, morph flag, dye flag]
#  - mask: per base-body vertex, 1 = hidden under the garment
#  - morph: use the sculpted male body (buffMorph) for the VRoid section
#  - dye: texture is a dye map (codes 24 outfit, 25 accent, 26 pants, 27 shoes)
import sys, json
W, G, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(W + '/V25.html').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:80], s.count(a)); s = s.replace(a, b)
outfits = {}
for key, name in [('0/1', 'Shirtless_Brawler'), ('0/4', 'Shinobi'), ('1/4', 'Kunoichi_Battle_Suit'),
                  ('1/9', 'Celestial_Ruqun'), ('0/10', 'Military_Officer'), ('0/11', 'Tang_Vest'), ('0/5', 'Sovereign_Haori'), ('1/2', 'Club_Qipao'), ('1/8', 'Phoenix_Armor'), ('0/8', 'Lamellar_General'), ('0/9', 'Jianghu_Wanderer'), ('1/11', 'Tang_Top'), ('1/10', 'Officer_Greatcoat_F'), ('0/6', 'Executive_Suit'), ('1/7', 'Gothic_Rose_Corset'), ('0/3', 'Hanfu_Robe'), ('1/0', 'Street_Crop_Jacket'), ('0/2', 'Academy_Unbuttoned'), ('0/7', 'Asura_Monk_Garb'), ('1/3', 'Astral_Valkyrie'), ('1/5', 'Shrine_Maiden_Haori'), ('1/12', 'Seraphs_Grace'), ('1/13', 'Starfall_Oracle'), ('0/13', 'Abyssal_Dragon_Sovereign'), ('0/12', 'Storm_Fist')]:
    outfits[key] = json.load(open(G + '/' + name + '.json'))
    import os, base64 as _b
    dp = G + '/../dye/' + name + '_dye.png'
    if os.path.exists(dp) and not (len(outfits[key]) > 6 and outfits[key][6]):
        while len(outfits[key]) < 7: outfits[key].append(0)
        outfits[key].append(_b.b64encode(open(dp, 'rb').read()).decode())
morph = open(G + '/buffMorph.b64').read()
# original palettes become each custom outfit's default colours
pal = {}
for key, name in [('MALE/1', 'Shirtless_Brawler'), ('MALE/4', 'Shinobi'), ('FEMALE/4', 'Kunoichi_Battle_Suit'),
                  ('FEMALE/9', 'Celestial_Ruqun'), ('MALE/10', 'Military_Officer')]:
    pj = json.load(open(G + '/../dye/' + name + '_dye.json'))['palette']
    m_ = {'outfit': 'outfitColor', 'accent': 'secondaryColor', 'pants': 'legwearColor', 'shoes': 'footwearColor', 'trim': 'trimColor', 'lining': 'underShirtColor'}
    pal[key] = {m_[k]: v for k, v in pj.items() if k != 'trim'}   # trim is shared with weapons
pal['MALE/5'] = {'outfitColor': '#2b2340', 'secondaryColor': '#7a1f2b', 'legwearColor': '#22252e', 'footwearColor': '#ece7dc'}
pal['FEMALE/2'] = {'outfitColor': '#7a1530', 'footwearColor': '#141018'}
pal['FEMALE/8'] = {'outfitColor': '#5a1a1e', 'secondaryColor': '#d2571d', 'legwearColor': '#1d1a22', 'footwearColor': '#3a2a22'}
pal['MALE/8'] = {'outfitColor': '#3a3f4a', 'secondaryColor': '#8a1c22', 'legwearColor': '#1e1c24', 'footwearColor': '#2a1d17'}
pal['MALE/9'] = {'outfitColor': '#4a5240', 'secondaryColor': '#a33a2a', 'legwearColor': '#2b2a26', 'footwearColor': '#1e1b18', 'underShirtColor': '#d9cdb4'}
pal['FEMALE/11'] = {'outfitColor': '#1f6f6a', 'secondaryColor': '#d23c4a', 'legwearColor': '#1c1a24', 'footwearColor': '#121018'}
pal['FEMALE/10'] = {'outfitColor': '#1d2540', 'secondaryColor': '#8a1c22', 'legwearColor': '#d8d2c4', 'footwearColor': '#0f0e12', 'underShirtColor': '#f4f2ee'}
pal['MALE/6'] = {'underShirtColor': '#f4f4f6', 'legwearColor': '#1f2633', 'footwearColor': '#16121c'}
pal['FEMALE/7'] = {'outfitColor': '#1a1420', 'secondaryColor': '#5c1426', 'legwearColor': '#141018', 'footwearColor': '#120f16', 'underShirtColor': '#efe9ef'}
pal['MALE/3'] = {'outfitColor': '#2a3a5c', 'secondaryColor': '#8a1c22', 'legwearColor': '#2b2630', 'footwearColor': '#1e1a22', 'underShirtColor': '#ece6d6'}
pal['FEMALE/0'] = {'outfitColor': '#7a2d3a', 'secondaryColor': '#2c3e66', 'legwearColor': '#f0eef2', 'footwearColor': '#22202a', 'underShirtColor': '#1c1a22'}
pal['MALE/2'] = {'outfitColor': '#1f2a48', 'underShirtColor': '#c8bca0', 'legwearColor': '#3a3e48', 'footwearColor': '#3b231e'}
pal['MALE/7'] = {'outfitColor': '#9a3a1c', 'secondaryColor': '#2a2230', 'underShirtColor': '#d6c7a0', 'legwearColor': '#ece6d6', 'footwearColor': '#a3824f'}
pal['FEMALE/3'] = {'outfitColor': '#1e2a5a', 'secondaryColor': '#2f4f9e', 'underShirtColor': '#d7dde8', 'legwearColor': '#141a30', 'footwearColor': '#1b2240'}
pal['FEMALE/5'] = {'outfitColor': '#f4f1ea', 'secondaryColor': '#b3202a', 'underShirtColor': '#efe7da', 'legwearColor': '#f6f4ef', 'footwearColor': '#b3202a'}
pal['FEMALE/12'] = {'outfitColor': '#f8fafc', 'secondaryColor': '#e2e8f0', 'underShirtColor': '#fef3c7', 'legwearColor': '#ffffff', 'footwearColor': '#f8fafc'}
pal['FEMALE/13'] = {'outfitColor': '#1e2a5a', 'secondaryColor': '#312e81', 'underShirtColor': '#e0e7ff', 'legwearColor': '#0f172a', 'footwearColor': '#1e1b4b'}
pal['MALE/13'] = {'outfitColor': '#17121f', 'secondaryColor': '#4c1d95', 'underShirtColor': '#2e1065', 'legwearColor': '#120e1a', 'footwearColor': '#1e1730'}
pal['MALE/12'] = {'outfitColor': '#1f1d24', 'secondaryColor': '#7f1d1d', 'underShirtColor': '#efe7d6', 'legwearColor': '#1f1d24', 'footwearColor': '#121016'}
pal['MALE/11'] = {'outfitColor': '#24365c', 'secondaryColor': '#b52430', 'legwearColor': '#16141f', 'footwearColor': '#121018'}
L = s.split('\n'); i = [k for k, l in enumerate(L) if l.startswith('const maidOutfit=')][0]
L.insert(i + 1, '// Custom 3D garments (Tripo fits + Blender builds): key is gender/outfit.\n'
         'const tripoOutfits=' + json.dumps(outfits, separators=(',', ':')) + ';\n'
         '// Sculpted male body for bare-armed outfits: int16 position, int8 normal per VRoid vertex.\n'
         'const buffMorph="' + morph + '";\nlet buffMorphView=null;\n'
         '// Default colours for the custom 3D outfits (their original palettes).\n'
         'const CUSTOM_OUTFIT_PALETTES=' + json.dumps(pal) + ';')
rep("      // Executive shirt-and-tie: crisp light shirt", "      // Custom 3D outfits start from their original palette (all still editable)\n"
    "      if (key === 'outfitId' && typeof CUSTOM_OUTFIT_PALETTES !== 'undefined' && CUSTOM_OUTFIT_PALETTES[cfg.gender + '/' + value])\n"
    "        Object.assign(cfg, CUSTOM_OUTFIT_PALETTES[cfg.gender + '/' + value]);\n"
    "      // Executive shirt-and-tie: crisp light shirt")
s = '\n'.join(L)
rep("const garmentImages=couture[0].map(", """const tripoKeys=Object.keys(tripoOutfits);
const tripoImages=tripoKeys.map(key=>{
  const image=new Image();
  image.src='data:image/jpeg;base64,'+tripoOutfits[key][3];
  return image;
});
const garmentImages=couture[0].map(""")
rep("const garments=[...garmentImages,laceImage].map(", "const garments=[...garmentImages,laceImage,...tripoImages].map(")
rep("const garmentImages=couture[0].map(", """const tripoDyeImages=tripoKeys.map(key=>{
  if(!tripoOutfits[key][7])return null;
  const image=new Image();
  image.src='data:image/png;base64,'+tripoOutfits[key][7];
  return image;
});
const garmentImages=couture[0].map(""")
rep("  const stitch=new T.CanvasTexture(fabricImage);", """  // Dye maps for the Tripo garments: which pixels follow which colour picker.
  const dyeMaps=tripoDyeImages.map(image=>{
    if(!image)return null;
    const map=new T.CanvasTexture(image);
    map.flipY=false;map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
    if(!image.complete)image.addEventListener('load',()=>map.needsUpdate=true,{once:true});
    return map;
  });
  const stitch=new T.CanvasTexture(fabricImage);""")
rep("const tailored=maid||outfit===index;\n    const baseline=!maid&&previous&&previousGarments;",
    "const tripo=tripoOutfits[index+'/'+outfit];\n    const tailored=maid||!!tripo||outfit===index;\n    const baseline=!maid&&!tripo&&previous&&previousGarments;")
rep("const [panels,end,encoded]=maid?maidOutfit:(baseline||couture[0])[index];",
    "const [panels,end,encoded]=maid?maidOutfit:tripo||(baseline||couture[0])[index];")
rep("""          if(tailored){
            const h=-pos[v*3+1];""", """          if(tripoMask){
            // Scanned coverage: hide only the skin the garment really covers.
            if(part!=='head')tex[2*v]=17;
            const k=v-start;
            covered[v]=(tripoMask[k>>3]>>(k&7))&1;
          }else if(tailored){
            const h=-pos[v*3+1];""")
rep("    const covered=new Uint8Array(start+end/20);",
    "    const covered=new Uint8Array(start+end/20);\n"
    "    const tripoMask=tripo&&tripo[4]?Uint8Array.from(atob(tripo[4]),c=>c.charCodeAt(0)):null;")
rep("""    const bodyFaces=new Uint16Array(raw.buffer,end);""", """    if(tripo&&tripo[5]){
      // Sculpted body: deltoids, arms, pecs, abs, lats and traps, with
      // normals recomputed from the sculpt (see tools/body_morph.py).
      buffMorphView??=new DataView(Uint8Array.from(atob(buffMorph),c=>c.charCodeAt(0)).buffer);
      for(let v=start;v<flow.length;v++){
        const o=9*(v-start);
        for(let j=0;j<3;j++){
          pos[3*v+j]=buffMorphView.getInt16(o+2*j,true)/160;
          normal[3*v+j]=buffMorphView.getInt8(o+6+j)/126;
        }
      }
    }
    const bodyFaces=new Uint16Array(raw.buffer,end);""")
# shader: raw Tripo texture (28) and the dye-map path for Blender builds (24-27 when custom)
rep("    uniform bool isMaid;", "    uniform bool isMaid,custom,dyeOn;\n    uniform sampler2D dyeMap;")
rep("if(m==27){\n        c=lining*texture2D(garment,faceUV).rgb*.88;", """if(custom&&(m>=24&&m<=27||m==29)){
        // Dye map: dark cloth takes the player's colour with the baked folds,
        // weave and stitching as relief; gold embroidery takes the trim colour.
        vec3 cloth=texture2D(garment,faceUV).rgb;
        float value=max(cloth.r,max(cloth.g,cloth.b));
        float gold=smoothstep(.06,.2,cloth.r-cloth.b)*smoothstep(.28,.5,value)*smoothstep(.46,.74,cloth.g/max(.01,cloth.r));
        vec3 tint=m==24?outfit:(m==25?accent:(m==26?pants:(m==29?lining:shoes)));
        float mask=(1.-smoothstep(.6,.82,value))*(1.-gold);
        float relief=clamp((value-.24)*1.15,-.22,.32);
        vec3 dyed=tint*(.86+.95*relief)+vec3(.035+.2*max(relief,0.));
        c=mix(cloth*1.05,dyed,mask);
        c=mix(c,trim*(.55+value*.95)+cloth*.08,gold);
      }else if(m==28){
        vec3 cloth=texture2D(garment,faceUV).rgb;
        c=cloth*1.15+vec3(.01,.012,.02);
        if(dyeOn){
          // Tripo dye map: R = channel, G = that channel's mean brightness, so
          // the folds and contrast of the original texture survive any colour.
          vec4 dm=texture2D(dyeMap,faceUV);
          float ch=floor(dm.r*255./40.+.5);
          if(ch>.5){
            float L=dot(cloth,vec3(.299,.587,.114));
            float k=clamp(L/max(dm.g,.02),.25,2.1);
            vec3 tint=ch<1.5?outfit:(ch<2.5?accent:(ch<3.5?pants:(ch<4.5?shoes:(ch<5.5?trim:lining))));
            c=tint*k*(ch>4.5&&ch<5.5?1.2:1.06)+vec3(.012,.014,.026)*k;
          }
        }
      }else if(m==27){
        c=lining*texture2D(garment,faceUV).rgb*.88;""")
rep("else if(m<24||m>27)c+=dark", "else if(m<24||m>29)c+=dark")
rep("const uniforms={isMaid:{value:false},", "const uniforms={isMaid:{value:false},custom:{value:false},dyeOn:{value:false},dyeMap:{value:stitch},")
rep("u.garment.value=garments[u.isMaid.value?2:index];",
    "const tripoSlot=tripoKeys.indexOf(index+'/'+cfg.outfitId);\n"
    "    u.garment.value=garments[u.isMaid.value?2:tripoSlot>=0?3+tripoSlot:index];\n"
    "    u.custom.value=tripoSlot>=0&&!!tripoOutfits[tripoKeys[tripoSlot]][6];\n"
    "    const dyeMap=tripoSlot>=0?dyeMaps[tripoSlot]:null;\n"
    "    u.dyeOn.value=!!dyeMap;if(dyeMap)u.dyeMap.value=dyeMap;")
rep("        case 'skirt':blend(0,x>0?23:22,39,53);break;",
    "        case 'skirt':blend(0,x>0?23:22,39,53);break;\n"
    "        // Long hems: lag behind the leading and trailing thigh.\n"
    "        case 'robe':{const z=p.getZ(i);a=0;b=z>0?21:26;w=.38*clamp01(Math.abs(z)/6)*clamp01((h-44)/20);break}\n"
    "        // Tight skirts: average of both thighs, so the hem stretches between the legs.\n"
    "        case 'skirt2':a=9;b=17;w=clamp01(.5+x/16);break;")
rep("flow.push(region==='coat'?-Math.max(0,-pos[pos.length-2]-39)/52:0);",
    "flow.push(region==='coat'?-Math.max(0,-pos[pos.length-2]-39)/52:region==='robe'?-Math.max(0,-pos[pos.length-2]-50)/110:0);")
open(OUT, 'w').write(s)
print('ok', len(s))
