#!/usr/bin/env python3
# Uso: python bake/texturas.py PASTA  -> troca no mapa as texturas com o mesmo número (ex.: 08.png)
#      python bake/texturas.py        -> só remove normal maps (o bake não usa)
import json,struct,io,sys,os,glob,hashlib,re
from PIL import Image
MAPA='jogo/modelos/mapa.glb';LUZ='jogo/luz/luz.json'
d=open(MAPA,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
for m in j['materials']:m.pop('normalTexture',None)
src=lambda t:t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source'))
novas={}
if len(sys.argv)>1:
    for f in glob.glob(sys.argv[1]+'/*'):
        r=re.match(r'(\d+)',os.path.basename(f))
        if r:novas[int(r[1])]=f
# mantém só as imagens usadas (nomes guardam o número original)
usadas=set()
def anda(o,k=''):
    if isinstance(o,list):
        for v in o:anda(v)
    if isinstance(o,dict):
        if 'index' in o and k.endswith('Texture'):usadas.add(o['index'])
        for a,v in o.items():anda(v,a)
anda(j['materials'])
textos=sorted(usadas);mapaT={t:i for i,t in enumerate(textos)}
def renum(o,k=''):
    if isinstance(o,list):
        for v in o:renum(v)
    if isinstance(o,dict):
        if 'index' in o and k.endswith('Texture'):o['index']=mapaT[o['index']]
        for a,v in o.items():renum(v,a)
renum(j['materials'])
T=[j['textures'][t] for t in textos];imgs=[];fora={im['bufferView'] for im in j['images']};trocas={}
for t in T:
    i=src(t);im=j['images'][i];num=int(im.get('name') or i) if str(im.get('name','')).isdigit() else i
    fora.discard(im['bufferView'])
    if num in novas:
        p=Image.open(novas[num]);w,h=[min(2048,2**round(__import__('math').log2(s))) for s in p.size]
        o=io.BytesIO();jpg=im['mimeType']=='image/jpeg'
        p.convert('RGB' if jpg else 'RGBA').resize((w,h),Image.LANCZOS).save(o,'JPEG' if jpg else 'WEBP',quality=88);trocas[im['bufferView']]=o.getvalue()
    im['name']=str(num)
    if im not in imgs:imgs.append(im)
    k=imgs.index(im)
    if 'source' in t:t['source']=k
    if 'EXT_texture_webp' in t.get('extensions',{}):t['extensions']['EXT_texture_webp']['source']=k
j['textures']=T;j['images']=imgs
# remonta o binário sem as imagens removidas; a geometria é copiada byte a byte
out=bytearray();vistos={}
def poe(x):
    while len(out)%4:out.append(0)
    o=len(out);out.extend(x);return o
novoV=[];idx={}
for i,v in enumerate(j['bufferViews']):
    if i in fora:continue
    e=v.get('extensions',{}).get('EXT_meshopt_compression')
    for r in ([e] if e else [v]):
        if r.get('buffer',0)!=0:continue
        o,l=r.get('byteOffset',0),r['byteLength']
        if i in trocas:x=trocas[i];r['byteLength']=len(x)
        else:x=b[o:o+l]
        r['byteOffset']=poe(x)
    idx[i]=len(novoV);novoV.append(v)
j['bufferViews']=novoV
for a in j['accessors']:
    if 'bufferView' in a:a['bufferView']=idx[a['bufferView']]
for im in imgs:im['bufferView']=idx[im['bufferView']]
j['buffers'][0]['byteLength']=len(out)
while len(out)%4:out.append(0)
s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
g=struct.pack('<4sII',b'glTF',2,28+len(s)+len(out))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(out),b'BIN\0')+out
open(MAPA,'wb').write(g)
l=json.load(open(LUZ));l['mapa']=hashlib.sha1(g).hexdigest()[:10];json.dump(l,open(LUZ,'w'),separators=(',',':'))
print(f'mapa: {len(d)/1e6:.1f} MB -> {len(g)/1e6:.1f} MB; {len(trocas)} texturas trocadas')
