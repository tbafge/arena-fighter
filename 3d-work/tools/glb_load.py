import json,struct,numpy as np
def load(path):
  b=open(path,'rb').read()
  jl=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+jl]); bin_=b[20+jl+8:]
  def acc(i):
    a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']]
    dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    r=np.frombuffer(bin_,dtype=dt,count=a['count']*n,offset=o);return r.reshape(-1,n) if n>1 else r
  prims=[]
  for m in j['meshes']:
    for pr in m['primitives']:
      at=pr['attributes'];prims.append(dict(P=acc(at['POSITION']).astype(float),N=acc(at['NORMAL']).astype(float),UV=acc(at['TEXCOORD_0']).astype(float),I=acc(pr['indices']).astype(int).reshape(-1,3),mat=pr.get('material')))
  imgs=[]
  for im in j['images']:
    bv=j['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0);imgs.append((im.get('mimeType'),bin_[o:o+bv['byteLength']]))
  mats=[]
  for m in j.get('materials',[]):
    t=m.get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('index');mats.append(j['textures'][t]['source'] if t is not None else None)
  return j,prims,imgs,mats
