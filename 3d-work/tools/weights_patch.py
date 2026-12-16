# Add per-vertex garment bone weights (from tools/weight_transfer.py) to a build.
import sys, json
IN, WJ, OUT = sys.argv[1:4]
s = open(IN).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:80], s.count(a)); s = s.replace(a, b)
w = json.load(open(WJ))
L = s.split('\n'); i = [k for k, l in enumerate(L) if l.startswith('const tripoOutfits=')][0]
L.insert(i + 1, '// Garment bone weights copied from the body under each sleeve (boneA, boneB, w*255; 255 = default).\n'
         'const tripoWeights=' + json.dumps(w, separators=(',', ':')) + ';')
s = '\n'.join(L)
rep("""    bindPose(geo,spans);
    if(geometries.size>=16){""", """    bindPose(geo,spans);
    const garmentWeights=tripo&&tripoWeights[index+'/'+outfit];
    if(garmentWeights){
      const jw=Uint8Array.from(atob(garmentWeights),c=>c.charCodeAt(0)),J=geo.attributes.joints.array;
      for(let i=0;i<jw.length/3;i++){
        if(jw[3*i]===255)continue;
        J[3*(clothStart+i)]=jw[3*i];J[3*(clothStart+i)+1]=jw[3*i+1];J[3*(clothStart+i)+2]=jw[3*i+2]/255;
      }
    }
    if(geometries.size>=16){""")
open(OUT, 'w').write(s); print('ok', len(w))
