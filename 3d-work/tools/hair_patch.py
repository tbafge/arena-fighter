# Add the new procedural hairstyles to a patched V25 build.
# usage: python3 -I hair_patch.py IN.html HAIRDIR OUT.html
#  style record: [split, b64(records+indices), b64(int8 tones), b64(uint8 materials), [[region, count], ...]]
import sys, json, os
IN, HD, OUT = sys.argv[1:4]
s = open(IN).read()


def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:80], s.count(a)); s = s.replace(a, b)


# slot -> file. The ids 103..107 sit next to the VRoid ids 100..102.
MALE = {1: 'M1_High_Warrior_Tail', 2: 'M2_Wuxia_Half_Up_Crown', 7: 'M7_Tousled_Street_Flow', 8: 'M8_Slicked_Protagonist', 9: 'M9_Mullet_Wolf_Fade'}
FEMALE = {1: 'F1_High_Ribbon_Ponytail', 4: 'F4_Empress_Waist_Silk', 5: 'F5_Double_Odango', 8: 'F8_Celestial_Fairy_Loops', 9: 'F9_Asymmetric_Cyber_Pixie'}
add = [{}, {}]
cuts = [{0: 100, 3: 101, 6: 102}, {0: 100, 3: 101, 2: 102}]
for g, table in enumerate((MALE, FEMALE)):
    for k, (slot, name) in enumerate(sorted(table.items())):
        p = os.path.join(HD, name + '.json')
        if os.path.exists(p):
            add[g][str(103 + k)] = json.load(open(p))
            cuts[g][slot] = 103 + k
print('styles', [sorted(a) for a in add], cuts)
L = s.split('\n')
i = [k for k, l in enumerate(L) if l.startswith('const couture=')][0]
L.insert(i + 1, '// Hand-built procedural hairstyles (tools/hair_kit.py): id 103+ per gender.\n'
         'Object.assign(couture[1][0],' + json.dumps(add[0], separators=(',', ':')) + ');\n'
         'Object.assign(couture[1][1],' + json.dumps(add[1], separators=(',', ':')) + ');')
s = '\n'.join(L)
rep("const cuts=[{0:100,3:101,6:102},{0:100,3:101,2:102}];",
    "const cuts=" + json.dumps(cuts, separators=(',', ':')).replace('"', '') + ";")
rep("""      const [split,encodedHair,values]=style,bytes=Uint8Array.from(atob(encodedHair),c=>c.charCodeAt(0));
      const data=new DataView(bytes.buffer),offset=flow.length;
      const tones=Int8Array.from(atob(values),c=>c.charCodeAt(0));
      spans.push(['head',split/10]);""",
    """      const [split,encodedHair,values,materials,regions]=style,bytes=Uint8Array.from(atob(encodedHair),c=>c.charCodeAt(0));
      const data=new DataView(bytes.buffer),offset=flow.length;
      const tones=Int8Array.from(atob(values),c=>c.charCodeAt(0));
      // Optional: accessory materials per vertex, and hair that rides the back.
      const mats=materials?Uint8Array.from(atob(materials),c=>c.charCodeAt(0)):null;
      if(regions)spans.push(...regions);else spans.push(['head',split/10]);""")
rep("        surface.push(4,tones[i/10]/100);",
    "        const mat=mats?mats[i/10]:4;\n        surface.push(mat,mat===4?tones[i/10]/100:0);")
rep("        case 'skirt':blend(0,x>0?23:22,39,53);break;",
    "        case 'skirt':blend(0,x>0?23:22,39,53);break;\n"
    "        // Long hair: head at the nape, then chest, spine and hips down the back.\n"
    "        case 'hairback':if(h<9)blend(3,2,-1,9);else if(h<34)blend(2,1,22,34);else blend(1,0,38,50);break;")
open(OUT, 'w').write(s)
print('ok', len(s))
