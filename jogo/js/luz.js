// luz do mapa: usa o bake pronto; se não houver, calcula no aparelho (retomável)
import * as THREE from 'three';
import {materialColor,texture,attribute} from 'three/tsl';
const banco=(modo,f)=>new Promise((ok,no)=>{const q=indexedDB.open('luz',1);q.onupgradeneeded=()=>q.result.createObjectStore('l');q.onerror=()=>no(q.error);
 q.onsuccess=()=>{const db=q.result,t=db.transaction('l',modo),r=f(t.objectStore('l'));t.oncomplete=()=>{db.close();ok(r.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}});
// sem armazenamento (aba anônima, disco cheio) o bake segue, só não dá para retomar
const tenta=p=>p.catch(e=>console.warn(e));
const faixa=pre=>IDBKeyRange.bound(pre,pre+'\uffff');
export async function criarLuz(map){
 const[indice,bin]=await Promise.all([fetch('modelos/uv2.json').then(r=>r.json()),fetch('modelos/uv2.bin').then(r=>r.arrayBuffer())]),uvs=new Uint16Array(bin);
 const planas=[],folhas=[],tris=[],flags=[],originais=new Map();
 map.traverse(o=>{if(!o.isMesh)return;let g=o.geometry;const nt=(g.index?g.index.count:g.attributes.position.count)/3,onde=indice[o.material.name+'_'+nt];
  g=o.geometry=g.index?g.toNonIndexed():g;const n=nt*3,p=g.attributes.position,nr=g.attributes.normal,P=new Float32Array(n*3),N=new Float32Array(n*3),v=new THREE.Vector3(),m=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(P,i*3);v.fromBufferAttribute(nr,i).applyMatrix3(m).normalize().toArray(N,i*3)}
  for(let i=0;i<n*3;i++)tris.push(P[i]);for(let i=0;i<nt;i++)flags.push(onde===undefined?1:0);
  if(onde!==undefined){const u=new Float32Array(n*2);for(let i=0;i<n*2;i++)u[i]=uvs[onde+i]/65535;g.setAttribute('lmuv',new THREE.BufferAttribute(u,2));planas.push({P,N,u,n})}
  else{const c=new THREE.BufferAttribute(new Uint8Array(n*4),4,true);g.setAttribute('vluz',c);folhas.push({P,N,c,n})}
  originais.set(o.material,onde!==undefined)});
 // um ponto por vértice de folhagem (repetidos calculam uma vez só)
 const unicos=new Map(),pv=[],deV=[];
 for(const f of folhas){const id=new Uint32Array(f.n);for(let i=0;i<f.n;i++){const c=i-i%3,pt=[0,1,2].map(k=>f.P[i*3+k]*.85+(f.P[c*3+k]+f.P[c*3+3+k]+f.P[c*3+6+k])*.05),nm=[f.N[i*3],f.N[i*3+1],f.N[i*3+2]];const s=pt.map(x=>x.toFixed(2))+'|'+nm.map(x=>x.toFixed(1));let j=unicos.get(s);if(j===undefined){unicos.set(s,j=pv.length/6);pv.push(...pt,...nm)}id[i]=j}deV.push(id)}
 function pontos(L){const dono=new Int32Array(L*L).fill(-1),pts=[],px=[];
  for(const{P,N,u,n}of planas)for(let t=0;t<n;t+=3){const x=[0,1,2].map(k=>u[(t+k)*2]*L),y=[0,1,2].map(k=>u[(t+k)*2+1]*L),d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2]);if(!d)continue;
   for(let j=Math.floor(Math.min(...y));j<=Math.min(L-1,Math.max(...y));j++)for(let i=Math.floor(Math.min(...x));i<=Math.min(L-1,Math.max(...x));i++){
    let a=((y[1]-y[2])*(i+.5-x[2])+(x[2]-x[1])*(j+.5-y[2]))/d,b=((y[2]-y[0])*(i+.5-x[2])+(x[0]-x[2])*(j+.5-y[2]))/d,c=1-a-b;
    if(dono[j*L+i]>=0||Math.min(a,b,c)<-.3)continue;a=Math.max(0,a);b=Math.max(0,b);c=Math.max(0,c);const s=a+b+c;a/=s;b/=s;c/=s;
    dono[j*L+i]=px.length;px.push(j*L+i);for(const A of[P,N])for(let k=0;k<3;k++)pts.push(a*A[t*3+k]+b*A[t*3+3+k]+c*A[t*3+6+k])}}
  return{pts,px}}
 async function assar(L,raios,avisar){
  avisar('Preparando a luz…');await new Promise(r=>setTimeout(r,30));
  const{pts,px}=pontos(L),todos=new Float32Array(pts.length+pv.length);todos.set(pts);todos.set(pv,pts.length);
  const total=todos.length/6,res=new Uint8Array(total*3),LOTE=2000,T=new Float32Array(tris),Fl=new Uint8Array(flags);let feito=0;
  // cada lote pronto é gravado: se o app fechar, ao reabrir só calcula o que falta
  const chave=`p:3:${L}:${raios}:${total}:`,prontos=new Set();
  for(const{ini,out}of await tenta(banco('readonly',s=>s.getAll(faixa(chave))))??[]){res.set(out,ini*3);prontos.add(ini);feito+=out.length/3}
  const falta=[];for(let i=0;i<total;i+=LOTE)if(!prontos.has(i))falta.push(i);
  const mostra=()=>avisar(`Calculando a luz (só na primeira vez): ${Math.floor(feito/total*100)}%`);mostra();
  const ws=Array.from({length:Math.min(falta.length,Math.max(1,Math.min(8,(navigator.hardwareConcurrency||4)-1)))},()=>new Worker(new URL('assa.js',import.meta.url)));
  try{await Promise.all(ws.map(w=>new Promise((ok,no)=>{w.onerror=e=>no(Error(e.message||'falha no bake'));
    const manda=()=>{const ini=falta.shift();if(ini===undefined)return ok();w.postMessage({pts:todos.slice(ini*6,(ini+LOTE)*6),ini,raios})};
    w.onmessage=async({data:d})=>{if(d.out){res.set(d.out,d.ini*3);feito+=d.out.length/3;mostra();await tenta(banco('readwrite',s=>s.put({ini:d.ini,out:d.out},chave+d.ini)))}manda()};
    w.postMessage({tris:T,flags:Fl,lote:LOTE})})))}finally{ws.forEach(w=>w.terminate())}
  avisar('Suavizando…');const img=new ImageData(L,L),D=img.data,cheio=new Uint8Array(L*L);
  px.forEach((q,i)=>{D.set(res.subarray(i*3,i*3+3),q*4);D[q*4+3]=255;cheio[q]=1});
  // passada 0 tira o ruído; as outras 4 estendem a borda para não aparecer emenda
  for(let v=0;v<5;v++){const a=D.slice(),m=cheio.slice();for(let q=0;q<L*L;q++){if(v?m[q]:!m[q])continue;let r=0,g=0,b=0,n=0;
    for(const o of[0,-1,1,-L,L,-L-1,-L+1,L-1,L+1]){const k=q+o;if(m[k]){r+=a[k*4];g+=a[k*4+1];b+=a[k*4+2];n++}}
    if(n){D[q*4]=r/n;D[q*4+1]=g/n;D[q*4+2]=b/n;D[q*4+3]=255;cheio[q]=1}}}
  const tela=new OffscreenCanvas(L,L);tela.getContext('2d').putImageData(img,0,0);
  const foto=new Uint8Array(await(await tela.convertToBlob({type:'image/webp',quality:.95})).arrayBuffer()),vb=res.subarray(px.length*3);
  const out=new Uint8Array(4+foto.length+vb.length);new DataView(out.buffer).setUint32(0,foto.length);out.set(foto,4);out.set(vb,4+foto.length);
  await tenta(banco('readwrite',s=>s.put(out,'mapa3')));await tenta(banco('readwrite',s=>s.delete(faixa('p:'))));return out}
 const novos=new Map();let tex=null;
 async function aplicar(buf){
  const n=new DataView(buf.buffer,buf.byteOffset).getUint32(0),vb=buf.subarray(4+n);if(vb.length!==pv.length/2)throw Error('bake de outro mapa');
  const bmp=await createImageBitmap(new Blob([buf.subarray(4,4+n)]),{premultiplyAlpha:'none'});
  folhas.forEach((f,i)=>{for(let j=0;j<f.n;j++)f.c.array.set(vb.subarray(deV[i][j]*3,deV[i][j]*3+3),j*4);f.c.needsUpdate=true});
  const t=new THREE.Texture(bmp);t.flipY=false;t.needsUpdate=true;
  tex=texture(t,attribute('lmuv','vec2'));
  map.traverse(o=>{if(!o.isMesh||!originais.has(o.material))return;const m=o.material;let b=novos.get(m);
   if(!b){b=new THREE.MeshBasicNodeMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest});b.lights=false;b.userData.orig=m.userData.orig;
    const l=originais.get(m)?tex.rgb:attribute('vluz','vec4').rgb;b.colorNode=materialColor.mul(l.mul(l).mul(1.8).add(.14)); /* piso de luz: sombra nunca vira preto */novos.set(m,b);originais.set(b,originais.get(m))}
   o.material=b})}
 return{assar,aplicar,ler:()=>tenta(banco('readonly',s=>s.get('mapa3')))}}
