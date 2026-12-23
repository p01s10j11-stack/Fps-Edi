// Bake de iluminação do mapa. Uso: node bake.mjs [--tam 2048] [--raios 40]
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';

// ===== AJUSTES DA LUZ (mude aqui e rode de novo) =====
const SOL_DIR=norm([.54,.73,.42]);      // mesmo lugar do sol desenhado no céu
const SOL=[2.1,1.85,1.5];                // cor/força do sol
const CEU_TOPO=[.62,.82,1.25], CEU_HOR=[1.15,1.2,1.3], CHAO=[.34,.3,.25];
const MINIMO=[.12,.125,.14];             // nada fica preto
const ESCALA=.45, ALT=.25*.45;           // iguais aos de jogo.js
const ALCANCE=4;                          // maior luz gravável
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:+process.argv[i+1]};
const TAM=arg('tam',4096), RAIOS=arg('raios',64);
const raiz=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), MAPA=path.join(raiz,'jogo/modelos/mapa.glb'), SAIDA=path.join(raiz,'jogo/luz');
const T0=Date.now(), log=s=>console.log(`[${((Date.now()-T0)/1000).toFixed(0)}s] ${s}`);
function norm(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}
let semente=12345;const rnd=()=>{semente^=semente<<13;semente^=semente>>>17;semente^=semente<<5;return(semente>>>0)/4294967296};
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4, srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;

// ----- 1. mapa -----
await MeshoptDecoder.ready;
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read(MAPA);
const malhas=[],prims=[];for(const n of doc.getRoot().listNodes()){const m=n.getMesh();if(m)for(const p of m.listPrimitives())prims.push([n,p])}
const NT=prims.reduce((s,[,p])=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0);
const P=new Float32Array(NT*9),UV=new Float32Array(NT*6),dono=new Uint16Array(NT),mats=[];
let t=0;
for(const [no,p] of prims){
  const M=no.getWorldMatrix(),pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),I=p.getIndices();
  const n=(I?I.getCount():pos.getCount())/3,ini=t,v=[0,0,0],u=[0,0];
  for(let i=0;i<n;i++,t++){dono[t]=mats.length;for(let k=0;k<3;k++){const j=I?I.getScalar(i*3+k):i*3+k;pos.getElement(j,v);
    for(let c=0;c<3;c++)P[t*9+k*3+c]=(M[c]*v[0]+M[4+c]*v[1]+M[8+c]*v[2]+M[12+c])*ESCALA+(c===1?ALT:0);
    if(uv){uv.getElement(j,u);UV[t*6+k*2]=u[0];UV[t*6+k*2+1]=u[1]}}}
  const f=x=>x.toFixed(1),a=ini*9,z=(t-1)*9+6;
  malhas.push({chave:`${n*3}:${[0,1,2].map(c=>f(P[a+c])).join(',')}:${[0,1,2].map(c=>f(P[z+c])).join(',')}`,ini,n});
  const m=p.getMaterial(),tx=m?.getBaseColorTexture(),fator=m?.getBaseColorFactor()??[1,1,1,1],info=m?.getBaseColorTextureInfo(),tr=info?.getExtension('KHR_texture_transform');
  const img=tx?(await sharp(Buffer.from(tx.getImage())).resize(128,128,{fit:'fill'}).ensureAlpha().raw().toBuffer()):null;
  mats.push({img,fator,off:tr?.getOffset()??[0,0],esc:tr?.getScale()??[1,1],corte:m?.getAlphaMode()==='MASK'?m.getAlphaCutoff():0});
}
log(`${NT} triângulos`);
// cor e transparência da textura num ponto do triângulo
const amostra=(i,b1,b2,out)=>{const m=mats[dono[i]];if(!m.img){out[0]=m.fator[0];out[1]=m.fator[1];out[2]=m.fator[2];return 1}
  const b0=1-b1-b2,o=i*6;let u=(UV[o]*b0+UV[o+2]*b1+UV[o+4]*b2)*m.esc[0]+m.off[0],v=(UV[o+1]*b0+UV[o+3]*b1+UV[o+5]*b2)*m.esc[1]+m.off[1];
  u-=Math.floor(u);v-=Math.floor(v);const q=(((v*128)|0)*128+((u*128)|0))*4;
  out[0]=lin(m.img[q]/255)*m.fator[0];out[1]=lin(m.img[q+1]/255)*m.fator[1];out[2]=lin(m.img[q+2]/255)*m.fator[2];return m.img[q+3]/255};

// ----- 2. BVH -----
const ordem=new Uint32Array(NT),cen=new Float32Array(NT*3),mn=new Float32Array(NT*3),mx=new Float32Array(NT*3);
for(let i=0;i<NT;i++){ordem[i]=i;for(let c=0;c<3;c++){const a=P[i*9+c],b=P[i*9+3+c],d=P[i*9+6+c];mn[i*3+c]=Math.min(a,b,d);mx[i*3+c]=Math.max(a,b,d);cen[i*3+c]=(a+b+d)/3}}
const BB=new Float32Array(NT*12),NO=new Int32Array(NT*4);let nn=0;
(function faz(a,b){const id=nn++,o=id*6;for(let c=0;c<3;c++){BB[o+c]=1e30;BB[o+3+c]=-1e30}
  for(let i=a;i<b;i++){const q=ordem[i]*3;for(let c=0;c<3;c++){if(mn[q+c]<BB[o+c])BB[o+c]=mn[q+c];if(mx[q+c]>BB[o+3+c])BB[o+3+c]=mx[q+c]}}
  if(b-a<=4){NO[id*2]=a;NO[id*2+1]=b-a;return id}
  let eixo=0;for(let c=1;c<3;c++)if(BB[o+3+c]-BB[o+c]>BB[o+3+eixo]-BB[o+eixo])eixo=c;
  const meio=(a+b)>>1;let l=a,r=b-1;while(l<r){const piv=cen[ordem[(l+r)>>1]*3+eixo];let i=l,j=r;while(i<=j){while(cen[ordem[i]*3+eixo]<piv)i++;while(cen[ordem[j]*3+eixo]>piv)j--;if(i<=j){const s=ordem[i];ordem[i++]=ordem[j];ordem[j--]=s}}if(meio<=j)r=j;else if(meio>=i)l=i;else break}
  faz(a,meio);NO[id*2+1]=0;NO[id*2]=faz(meio,b);return id})(0,NT);
const pilha=new Int32Array(128);let hu=0,hv=0,hd=0;const tmp=[0,0,0];
// devolve o triângulo atingido (ou -1); "sombra" para no primeiro
function raio(ox,oy,oz,dx,dy,dz,max,sombra){
  const ix=1/dx,iy=1/dy,iz=1/dz;let s=0,hit=-1;pilha[s++]=0;
  while(s){const id=pilha[--s],o=id*6;
    let a=(BB[o]-ox)*ix,b=(BB[o+3]-ox)*ix,t0=a<b?a:b,t1=a<b?b:a;
    a=(BB[o+1]-oy)*iy;b=(BB[o+4]-oy)*iy;t0=Math.max(t0,a<b?a:b);t1=Math.min(t1,a<b?b:a);
    a=(BB[o+2]-oz)*iz;b=(BB[o+5]-oz)*iz;t0=Math.max(t0,a<b?a:b);t1=Math.min(t1,a<b?b:a);
    if(t1<t0||t1<0||t0>max)continue;
    const c=NO[id*2+1];if(!c){pilha[s++]=NO[id*2];pilha[s++]=id+1;continue}
    for(let k=NO[id*2],f=k+c;k<f;k++){const i=ordem[k],q=i*9,ax=P[q],ay=P[q+1],az=P[q+2];
      const e1x=P[q+3]-ax,e1y=P[q+4]-ay,e1z=P[q+5]-az,e2x=P[q+6]-ax,e2y=P[q+7]-ay,e2z=P[q+8]-az;
      const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(det>-1e-10&&det<1e-10)continue;
      const inv=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*px+sy*py+sz*pz)*inv;if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;if(v<0||u+v>1)continue;
      const d=(e2x*qx+e2y*qy+e2z*qz)*inv;if(d<=.002||d>=max)continue;
      if(mats[dono[i]].corte&&amostra(i,u,v,tmp)<mats[dono[i]].corte)continue; // folha/grade: passa pelo furo
      max=d;hit=i;hu=u;hv=v;hd=d;if(sombra)return i}}
  return hit}
log('BVH pronta');

// normal geométrica
const NG=new Float32Array(NT*3),AREA=new Float32Array(NT);
for(let i=0;i<NT;i++){const q=i*9,a=P[q+3]-P[q],b=P[q+4]-P[q+1],c=P[q+5]-P[q+2],d=P[q+6]-P[q],e=P[q+7]-P[q+1],f=P[q+8]-P[q+2];
  const x=b*f-c*e,y=c*d-a*f,z=a*e-b*d,l=Math.hypot(x,y,z)||1;NG.set([x/l,y/l,z/l],i*3);AREA[i]=l/2}

// ----- 3. onde o jogador anda: chão, interiores, escadas e andares -----
const C=.25,chave=(x,z,y)=>`${x},${z},${Math.round(y/.25)}`,nos=[],visto=new Set();
const entra=(x,z,y)=>{const k=chave(x,z,y);if(!visto.has(k)){visto.add(k);nos.push([x,z,y])}};
for(let x=-192;x<192;x+=4)for(let z=-192;z<192;z+=4)if(raio(x*C,.6,z*C,1e-6,-1,1e-6,2)>=0&&Math.abs(hd-.6)<.22)entra(x,z,.6-hd);
for(let h=0;h<nos.length&&h<600000;h++){const[x,z,y]=nos[h];for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){
  if(Math.abs((x+i)*C)>52||Math.abs((z+j)*C)>52)continue;
  for(const sobe of[.35,.55]){ // degrau ou pulo
    if(raio(x*C,y+sobe+.02,z*C,i||1e-6,1e-6,j||1e-6,C,true)>=0||raio(x*C,y+.72,z*C,i||1e-6,1e-6,j||1e-6,C,true)>=0)continue;
    if(raio((x+i)*C,y+sobe,(z+j)*C,1e-6,-1,1e-6,3)<0)continue;entra(x+i,z+j,y+sobe-hd);break}}}
const olhos=[],perTo=new Map();
for(const[x,z,y]of nos){const o=[x*C,y+.8,z*C];olhos.push(o,[o[0],y+1.3,o[2]]);const k=`${Math.floor(o[0]/2)},${Math.floor(o[2]/2)}`;let l=perTo.get(k);if(!l)perTo.set(k,l=[]);l.push(o)}
for(let k=0;k<48;k++){const a=k/48*6.2832;olhos.push([Math.cos(a)*30,11+Math.sin(a*2)*4,Math.sin(a)*30])}
if(olhos.length<50)throw Error('Área jogável não encontrada: confira escala/altura do mapa');
log(`${nos.length} posições alcançáveis`);

// ----- 4. o que o jogador consegue ver -----
const vis=new Uint8Array(NT),cacheVis=path.join(SAIDA,'.vis'),temCache=arg('limite',0)&&fs.existsSync(cacheVis);
if(temCache){const b=fs.readFileSync(cacheVis);vis.set(b.subarray(0,NT));new Uint8Array(NG.buffer).set(b.subarray(NT))}
else for(let i=0;i<NT;i++){const q=i*9,tent=Math.min(200,48+AREA[i]*8|0);let frente=0,tras=0;
  for(let k=0;k<tent&&frente+tras<3;k++){let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}if(!k)a=b=1/3;
    const viz=k%2?perTo.get(`${Math.floor(P[q]/2)+(rnd()*3|0)-1},${Math.floor(P[q+2]/2)+(rnd()*3|0)-1}`):null,o=viz?viz[rnd()*viz.length|0]:olhos[rnd()*olhos.length|0],x=P[q]+(P[q+3]-P[q])*a+(P[q+6]-P[q])*b,y=P[q+1]+(P[q+4]-P[q+1])*a+(P[q+7]-P[q+1])*b,z=P[q+2]+(P[q+5]-P[q+2])*a+(P[q+8]-P[q+2])*b;
    let dx=o[0]-x,dy=o[1]-y,dz=o[2]-z;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const lado=dx*NG[i*3]+dy*NG[i*3+1]+dz*NG[i*3+2];
    if(raio(x+dx*.01,y+dy*.01,z+dz*.01,dx,dy,dz,l-.02,true)<0)lado>=0?frente++:tras++}
  if(frente+tras){vis[i]=1;if(tras>frente)for(let c=0;c<3;c++)NG[i*3+c]*=-1}}
if(arg('limite',0)){fs.mkdirSync(SAIDA,{recursive:true});fs.writeFileSync(cacheVis,Buffer.concat([Buffer.from(vis),Buffer.from(NG.buffer)]))}
const nvis=vis.reduce((s,v)=>s+v,0);log(`${nvis} triângulos visíveis (${(100*nvis/NT).toFixed(0)}%)`);

// ----- 5. recortes do atlas (só para o que é visível) -----
const ids=new Map(),vid=new Int32Array(NT*3);
for(let i=0;i<NT*3;i++){const k=`${Math.round(P[i*3]*500)},${Math.round(P[i*3+1]*500)},${Math.round(P[i*3+2]*500)}`;let v=ids.get(k);if(v===undefined)ids.set(k,v=ids.size);vid[i]=v}
const arestas=new Map(),chaveA=(i,k)=>{const a=vid[i*3+k],b=vid[i*3+(k+1)%3];return a<b?a*1e7+b:b*1e7+a};
for(let i=0;i<NT;i++)if(vis[i])for(let k=0;k<3;k++){const c=chaveA(i,k);let l=arestas.get(c);if(!l)arestas.set(c,l=[]);l.push(i)}
const feito=new Uint8Array(NT),cartas=[],PL=new Float32Array(NT*6);
for(let s=0;s<NT;s++){if(!vis[s]||feito[s])continue;const n=[NG[s*3],NG[s*3+1],NG[s*3+2]];
  const U=norm(Math.abs(n[1])>.9?[1-n[0]*n[0],-n[0]*n[1],-n[0]*n[2]]:[n[2],0,-n[0]]),V=[n[1]*U[2]-n[2]*U[1],n[2]*U[0]-n[0]*U[2],n[0]*U[1]-n[1]*U[0]];
  const tris=[s];feito[s]=1;let a=1e9,b=1e9,c=-1e9,d=-1e9;
  for(let h=0;h<tris.length;h++){const i=tris[h];for(let k=0;k<3;k++){const q=i*9+k*3,u=P[q]*U[0]+P[q+1]*U[1]+P[q+2]*U[2],v=P[q]*V[0]+P[q+1]*V[1]+P[q+2]*V[2];PL[i*6+k*2]=u;PL[i*6+k*2+1]=v;a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u);d=Math.max(d,v)}
    if(c-a<16&&d-b<16)for(let k=0;k<3;k++)for(const j of arestas.get(chaveA(i,k)))if(!feito[j]&&dono[j]===dono[s]&&NG[j*3]*n[0]+NG[j*3+1]*n[1]+NG[j*3+2]*n[2]>.85){feito[j]=1;tris.push(j)}}
  cartas.push({tris,a,b,w:c-a,h:d-b})}
// mais resolução perto de onde se joga; folhas e cenário distante gastam menos
const perto=[...new Set(nos.map(n=>`${Math.round(n[0]*C/2)},${Math.round(n[1]*C/2)}`))].map(k=>k.split(',').map(x=>x*2));
for(const c of cartas){const i=c.tris[0],q=i*9;let m=1e9;for(const[x,z]of perto)m=Math.min(m,(P[q]-x)**2+(P[q+2]-z)**2);c.f=Math.max(.2,Math.min(1,8/(Math.sqrt(m)+1e-3)))*(mats[dono[i]].corte?.35:1)}
// empacota; procura a maior densidade (texels por metro) que cabe
function empacota(d){let x=0,y=8,alt=0;for(const c of cartas){c.pw=Math.min(TAM,Math.ceil(c.w*d*c.f)+3);c.ph=Math.min(TAM,Math.ceil(c.h*d*c.f)+3)}
  cartas.sort((p,q)=>q.ph-p.ph||q.pw-p.pw);for(const c of cartas){if(x+c.pw>TAM){x=0;y+=alt;alt=0}c.x=x;c.y=y;x+=c.pw;alt=Math.max(alt,c.ph)}return y+alt<=TAM}
let lo=.1,hi=80;for(let k=0;k<18;k++){const m=(lo+hi)/2;empacota(m)?lo=m:hi=m}
if(!empacota(lo))throw Error(`Não coube: use --tam ${TAM*2}`);
log(`${cartas.length} recortes, ${lo.toFixed(1)} texels/m perto do jogador`);

// ----- 6. posição e normal de cada texel -----
const usado=new Int32Array(TAM*TAM).fill(-1),dist=new Float32Array(TAM*TAM).fill(1e9),BA=new Float32Array(TAM*TAM*2),cartaDe=new Int32Array(TAM*TAM).fill(-1),uvF=new Uint16Array(NT*6);
cartas.forEach((c,ci)=>{for(const i of c.tris){const p=[0,1,2].map(k=>[c.x+1.5+Math.min(c.pw-3,(PL[i*6+k*2]-c.a)*lo*c.f),c.y+1.5+Math.min(c.ph-3,(PL[i*6+k*2+1]-c.b)*lo*c.f)]);
  p.forEach((q,k)=>{uvF[i*6+k*2]=Math.round(q[0]/TAM*65535);uvF[i*6+k*2+1]=Math.round(q[1]/TAM*65535)});
  const [A,B,D]=p,det=(B[0]-A[0])*(D[1]-A[1])-(D[0]-A[0])*(B[1]-A[1]);
  const x0=Math.max(c.x,Math.floor(Math.min(A[0],B[0],D[0])-1)),x1=Math.min(c.x+c.pw-1,Math.ceil(Math.max(A[0],B[0],D[0])+1)),y0=Math.max(c.y,Math.floor(Math.min(A[1],B[1],D[1])-1)),y1=Math.min(c.y+c.ph-1,Math.ceil(Math.max(A[1],B[1],D[1])+1));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5;let b1=1/3,b2=1/3;if(Math.abs(det)>1e-8){b1=((px-A[0])*(D[1]-A[1])-(D[0]-A[0])*(py-A[1]))/det;b2=((B[0]-A[0])*(py-A[1])-(px-A[0])*(B[1]-A[1]))/det}
    let u=Math.max(0,b1),v=Math.max(0,b2);if(u+v>1){const s=u+v;u/=s;v/=s}
    const qx=A[0]+(B[0]-A[0])*u+(D[0]-A[0])*v,qy=A[1]+(B[1]-A[1])*u+(D[1]-A[1])*v,d=Math.hypot(qx-px,qy-py),o=y*TAM+x;
    if(d<1.5&&d<dist[o]){dist[o]=d;usado[o]=i;cartaDe[o]=ci;BA[o*2]=u;BA[o*2+1]=v}}}});
// faces escondidas: todas usam um único texel de luz ambiente, sem custo
for(let i=0;i<NT;i++)if(!vis[i])for(let k=0;k<3;k++){uvF[i*6+k*2]=uvF[i*6+k*2+1]=Math.round(4/TAM*65535)}

// ----- 7. luz -----
const texels=[];for(let o=0;o<TAM*TAM;o++)if(usado[o]>=0)texels.push(o);
log(`${texels.length} texels para iluminar`);
const DIR=new Float32Array(TAM*TAM*3),IND=new Float32Array(TAM*TAM*3);
const U1=norm([SOL_DIR[2],0,-SOL_DIR[0]]),V1=[SOL_DIR[1]*U1[2]-SOL_DIR[2]*U1[1],SOL_DIR[2]*U1[0]-SOL_DIR[0]*U1[2],SOL_DIR[0]*U1[1]-SOL_DIR[1]*U1[0]];
const DISCO=[[.7,.1],[-.6,-.5],[-.2,.8],[.3,-.8],[0,0],[-.9,.25],[.55,.65],[.8,-.4]];
const sol=(x,y,z,n,amostras)=>{let livre=0,k=0;for(;k<amostras;k++){const r=.016,[a,b]=DISCO[k];if(raio(x,y,z,SOL_DIR[0]+(U1[0]*a+V1[0]*b)*r,SOL_DIR[1]+(U1[1]*a+V1[1]*b)*r,SOL_DIR[2]+(U1[2]*a+V1[2]*b)*r,400,true)<0)livre++;
  if(k===3&&(livre===0||livre===4)){k++;break}}return livre/k};
const raizN=Math.ceil(Math.sqrt(RAIOS)),alb=[0,0,0];
const parcial=path.join(SAIDA,'.parcial'),limite=arg('limite',0);let ini=0;
if(limite&&fs.existsSync(parcial)){const b=fs.readFileSync(parcial);ini=b.readUInt32LE(0);const f=new Float32Array(b.buffer.slice(b.byteOffset+4,b.byteOffset+b.length));DIR.set(f.subarray(0,DIR.length));IND.set(f.subarray(DIR.length))}
for(let k=ini;k<texels.length;k++){
  if(limite&&k%2000===0&&Date.now()-T0>limite*1000){fs.mkdirSync(SAIDA,{recursive:true});const h=Buffer.alloc(4);h.writeUInt32LE(k);fs.writeFileSync(parcial,Buffer.concat([h,Buffer.from(DIR.buffer),Buffer.from(IND.buffer)]));log(`PAUSA ${k}/${texels.length}`);process.exit(3)}
  if(k%200000===0)log(`${(100*k/texels.length).toFixed(0)}%`);
  semente=(k*2654435761|0)||1;
  const o=texels[k],i=usado[o],q=i*9,u=BA[o*2],v=BA[o*2+1],n=[NG[i*3],NG[i*3+1],NG[i*3+2]];
  const x=P[q]+(P[q+3]-P[q])*u+(P[q+6]-P[q])*v+n[0]*.006,y=P[q+1]+(P[q+4]-P[q+1])*u+(P[q+7]-P[q+1])*v+n[1]*.006,z=P[q+2]+(P[q+5]-P[q+2])*u+(P[q+8]-P[q+2])*v+n[2]*.006;
  let nl=n[0]*SOL_DIR[0]+n[1]*SOL_DIR[1]+n[2]*SOL_DIR[2];
  if(mats[dono[i]].corte)nl=Math.abs(nl)*.8+.1; // folhagem recebe luz dos dois lados
  if(nl>0){const s=sol(x,y,z,n,8)*nl;for(let c=0;c<3;c++)DIR[o*3+c]=SOL[c]*s}
  const t1=norm(Math.abs(n[0])>.9?[-n[1],n[0],0]:[0,-n[2],n[1]]),t2=[n[1]*t1[2]-n[2]*t1[1],n[2]*t1[0]-n[0]*t1[2],n[0]*t1[1]-n[1]*t1[0]];
  let r=0,g=0,b=0;
  for(let a=0;a<raizN;a++)for(let e=0;e<raizN;e++){const r1=(a+rnd())/raizN,f=(e+rnd())/raizN*6.2832,s=Math.sqrt(r1),h=Math.sqrt(1-r1),c1=Math.cos(f)*s,c2=Math.sin(f)*s;
    const dx=t1[0]*c1+t2[0]*c2+n[0]*h,dy=t1[1]*c1+t2[1]*c2+n[1]*h,dz=t1[2]*c1+t2[2]*c2+n[2]*h,j=raio(x,y,z,dx,dy,dz,400);
    if(j<0){const m=Math.sqrt(Math.max(0,dy));if(dy<0){r+=CHAO[0];g+=CHAO[1];b+=CHAO[2]}else{r+=CEU_HOR[0]+(CEU_TOPO[0]-CEU_HOR[0])*m;g+=CEU_HOR[1]+(CEU_TOPO[1]-CEU_HOR[1])*m;b+=CEU_HOR[2]+(CEU_TOPO[2]-CEU_HOR[2])*m}continue}
    // dois rebotes: a luz leva a cor de cada superfície em que bate
    let px=x,py=y,pz=z,ex=dx,ey=dy,ez=dz,acerto=j,kr=1,kg=1,kb=1;
    for(let q2=0;;q2++){const bu=hu,bv=hv,d=hd;amostra(acerto,bu,bv,alb);let m0=NG[acerto*3],m1=NG[acerto*3+1],m2=NG[acerto*3+2];if(m0*ex+m1*ey+m2*ez>0){m0=-m0;m1=-m1;m2=-m2}
      px+=ex*d+m0*.008;py+=ey*d+m1*.008;pz+=ez*d+m2*.008;kr*=alb[0];kg*=alb[1];kb*=alb[2];
      const nl2=m0*SOL_DIR[0]+m1*SOL_DIR[1]+m2*SOL_DIR[2];
      if(nl2>0&&raio(px,py,pz,SOL_DIR[0],SOL_DIR[1],SOL_DIR[2],400,true)<0){r+=kr*SOL[0]*nl2;g+=kg*SOL[1]*nl2;b+=kb*SOL[2]*nl2}
      if(q2===2){const c=.35+.25*m1;r+=kr*c;g+=kg*c*1.05;b+=kb*c*1.2;break}
      let vx=rnd()*2-1,vy=rnd()*2-1,vz=rnd()*2-1;const l=Math.hypot(vx,vy,vz)||1;[ex,ey,ez]=norm([m0+vx/l,m1+vy/l,m2+vz/l]);
      acerto=raio(px,py,pz,ex,ey,ez,400);if(acerto<0){const c=ey<0?CHAO:CEU_HOR;r+=kr*c[0];g+=kg*c[1];b+=kb*c[2];break}}}
  const inv=1/(raizN*raizN);IND[o*3]=r*inv;IND[o*3+1]=g*inv;IND[o*3+2]=b*inv}

// ----- 8. limpa o ruído, sela as bordas e grava -----
log('suavizando');
const img=new Float32Array(TAM*TAM*3),cheio=new Uint8Array(TAM*TAM);
for(const o of texels){let r=0,g=0,b=0,w=0;const x=o%TAM,y=(o/TAM)|0;
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const q=(y+j)*TAM+x+i;if(x+i<0||x+i>=TAM||y+j<0||y+j>=TAM||cartaDe[q]!==cartaDe[o])continue;
    const dif=Math.abs(IND[q*3+1]-IND[o*3+1]),p=Math.exp(-(i*i+j*j)/7-dif*dif*8);r+=IND[q*3]*p;g+=IND[q*3+1]*p;b+=IND[q*3+2]*p;w+=p}
  let sr=0,sg=0,sb=0,sw=0; // suaviza também a borda da sombra do sol
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=(y+j)*TAM+x+i;if(x+i<0||x+i>=TAM||y+j<0||y+j>=TAM||cartaDe[q]!==cartaDe[o])continue;const p=(2-Math.abs(i))*(2-Math.abs(j));sr+=DIR[q*3]*p;sg+=DIR[q*3+1]*p;sb+=DIR[q*3+2]*p;sw+=p}
  img[o*3]=sr/sw+r/w+MINIMO[0];img[o*3+1]=sg/sw+g/w+MINIMO[1];img[o*3+2]=sb/sw+b/w+MINIMO[2];cheio[o]=1}
for(let p=0;p<3;p++){const novo=[];for(let o=0;o<TAM*TAM;o++){if(cheio[o])continue;for(const q of[o-1,o+1,o-TAM,o+TAM])if(cheio[q]===1){img.copyWithin(o*3,q*3,q*3+3);novo.push(o);break}}for(const o of novo)cheio[o]=1}
// levanta só as sombras profundas (interiores), sem lavar o lado de fora
for(let i=0;i<img.length;i+=3){const L=img[i]*.3+img[i+1]*.6+img[i+2]*.1,g=1+.45*Math.exp(-L*4)/(L+.08);img[i]*=g;img[i+1]*=g;img[i+2]*=g}
for(let y=0;y<8;y++)for(let x=0;x<8;x++)img.set([.45,.48,.55],(y*TAM+x)*3);
const bytes=Buffer.alloc(TAM*TAM*3);for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(255*srgb(Math.min(1,img[i]/ALCANCE)));
fs.mkdirSync(SAIDA,{recursive:true});fs.rmSync(parcial,{force:true});fs.rmSync(cacheVis,{force:true});
await sharp(bytes,{raw:{width:TAM,height:TAM,channels:3}}).webp({quality:95,smartSubsample:true}).toFile(path.join(SAIDA,'luz.webp'));
fs.writeFileSync(path.join(SAIDA,'luz.bin'),Buffer.from(uvF.buffer));
const versao=crypto.createHash('sha1').update(fs.readFileSync(MAPA)).digest('hex').slice(0,10);
fs.writeFileSync(path.join(SAIDA,'luz.json'),JSON.stringify({mapa:versao,feito:Date.now(),alcance:ALCANCE,oculto:Math.round(4/TAM*65535),malhas}));
log('pronto: jogo/luz/');
