// Corte do que está escondido. O mapa é dividido em blocos pequenos; a cada quadro as paredes são
// desenhadas numa miniatura de profundidade (na CPU) e só vai para a placa o bloco que aparece nela.
// É calculado no mesmo quadro da câmera: nada some nem "pisca" ao virar.
import * as THREE from 'three';
export const ajuste={nivel:0}; // 0 a 2: sobe quando o aparelho não acompanha
export const contagem={v:0,t:0,tri:0};
export const janela={x:1,y:1}; // parte central da tela que aparece (1 = tudo; menor = luneta)
const CEL=3,ALT=2,REG=12,AREA=.3,LARG=256,PERTO=.05;
const semCorte=new URLSearchParams(location.search).has('semcorte');
const blocos=[],fontes=[];
let ocl=null,oclCaixa=null;
const campo=new THREE.Frustum(),mat=new THREE.Matrix4();
let W=LARG,H=128,prof=new Float32Array(W*H),tmp=new Float32Array(W*H),M=mat.elements;

export function otimizar(map){
 const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],t=new THREE.Triangle(),paredes=[],malhas=[];
 map.traverse(o=>{if(o.isMesh)malhas.push(o)});
 for(const o of malhas){const g=o.geometry,p=g.attributes.position,I=g.index,N=I?I.count:p.count,partes=new Map(),m=o.material;
  // só superfícies sem furos na textura podem esconder o que está atrás
  const tapa=!m.transparent&&!m.alphaTest&&!/tree|bench|lambert1/i.test(m.name);
  for(let i=0;i<N;i+=3){const id=[0,1,2].map(k=>I?I.getX(i+k):i+k);id.forEach((j,k)=>v[k].fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld));
   const chave=Math.floor((v[0].x+v[1].x+v[2].x)/3/CEL)+','+Math.floor((v[0].y+v[1].y+v[2].y)/3/ALT)+','+Math.floor((v[0].z+v[1].z+v[2].z)/3/CEL);
   let b=partes.get(chave);if(!b)partes.set(chave,b={i:[],caixa:new THREE.Box3()});
   b.i.push(...id);for(const q of v)b.caixa.expandByPoint(q);
   if(tapa&&t.set(...v).getArea()>=AREA)paredes.push({v:v.map(q=>q.toArray()).flat(),a:t.getArea()})}
  const todos=new Uint32Array(N),lista=[];let at=0;
  const regioes=new Map();
  for(const b of partes.values()){const c=b.caixa,k=Math.floor((c.min.x+c.max.x)/2/REG)+','+Math.floor((c.min.z+c.max.z)/2/REG);if(!regioes.has(k))regioes.set(k,[]);regioes.get(k).push(b)}
  const grupos=[];
  for(const g_ of regioes.values()){const caixa=new THREE.Box3(),ini_=lista.length;for(const b of g_){todos.set(b.i,at);const c=b.caixa;lista.push({ini:at,n:b.i.length,c:[c.min.x,c.min.y,c.min.z,c.max.x,c.max.y,c.max.z],caixa:c,ver:true});at+=b.i.length;caixa.union(c)}
   grupos.push({ini:ini_,fim:lista.length,caixa,c:[...caixa.min.toArray(),...caixa.max.toArray()]})}
  const ng=new THREE.BufferGeometry();for(const k in g.attributes)ng.setAttribute(k,g.attributes[k]);
  const ind=new THREE.BufferAttribute(todos.slice(),1);ind.setUsage(THREE.DynamicDrawUsage);ng.setIndex(ind);
  ng.boundingBox=new THREE.Box3().setFromBufferAttribute(p);ng.boundingSphere=ng.boundingBox.getBoundingSphere(new THREE.Sphere());
  o.geometry=ng;o.frustumCulled=false;fontes.push({o,ind,todos,lista,grupos});blocos.push(...lista)}
 // paredes agrupadas por região: as maiores primeiro
 paredes.sort((a,b)=>b.a-a.a);
 ocl=new Float32Array(paredes.length*9);oclCaixa=new Float32Array(paredes.length*4);
 paredes.forEach((p,i)=>{ocl.set(p.v,i*9);const q=p.v,x=(q[0]+q[3]+q[6])/3,y=(q[1]+q[4]+q[7])/3,z=(q[2]+q[5]+q[8])/3;oclCaixa.set([x,y,z,p.a],i*4)});
 contagem.t=blocos.length}

// ponto no espaço de recorte: x, y e w (distância à frente)
const A=new Float32Array(3*3),B=new Float32Array(4*3);
function triangulo(x0,y0,w0,x1,y1,w1,x2,y2,w2){
 let area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(area===0)return;
 if(area<0){let t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;t=w1;w1=w2;w2=t;area=-area}
 const ix=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),fx=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)-.5)),
  iy=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),fy=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)-.5));
 if(ix>fx||iy>fy)return;
 const dzx=((w1-w0)*(y2-y0)-(w2-w0)*(y1-y0))/area,dzy=((w2-w0)*(x1-x0)-(w1-w0)*(x2-x0))/area;
 for(let y=iy;y<=fy;y++){const py=y+.5;
  // trecho da linha que fica dentro das três arestas
  let e=ix+.5,d=fx+.5;
  for(let k=0;k<3;k++){const ax=k===0?x0:k===1?x1:x2,ay=k===0?y0:k===1?y1:y2,bx=k===0?x1:k===1?x2:x0,by=k===0?y1:k===1?y2:y0,dy=by-ay;
   if(dy===0){if((bx-ax)*(py-ay)<-1e-4)e=1e9;continue}
   const x=ax+(py-ay)*(bx-ax)/dy;if(dy>0){if(x+1e-4<d)d=x+1e-4}else if(x-1e-4>e)e=x-1e-4}
  const a=Math.ceil(e-.5),b=Math.floor(d-.5);if(a>b)continue;
  let z=w0+(a+.5-x0)*dzx+(py-y0)*dzy,q=y*W+a;
  for(let x=a;x<=b;x++,q++,z+=dzx)if(z>prof[q])prof[q]=z}}

function paredes(cam){
 prof.fill(0);const n=oclCaixa.length/4,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;let feitos=0;
 for(let i=0;i<n&&feitos<1500;i++){const x=oclCaixa[i*4],y=oclCaixa[i*4+1],z=oclCaixa[i*4+2],area=oclCaixa[i*4+3];
  const d=(x-cx)**2+(y-cy)**2+(z-cz)**2;if(area<d*.0008)continue; // pequena demais na tela
  const r=Math.sqrt(area)*1.6,w=M[3]*x+M[7]*y+M[11]*z+M[15];if(w<-r)continue;
  const sx=M[0]*x+M[4]*y+M[8]*z+M[12],sy=M[1]*x+M[5]*y+M[9]*z+M[13],m=w+r*2.5;if(sx>m||sx<-m||sy>m||sy<-m)continue;
  feitos++;
  for(let k=0;k<3;k++){const j=i*9+k*3,px=ocl[j],py=ocl[j+1],pz=ocl[j+2];
   A[k*3]=M[0]*px+M[4]*py+M[8]*pz+M[12];A[k*3+1]=M[1]*px+M[5]*py+M[9]*pz+M[13];A[k*3+2]=M[3]*px+M[7]*py+M[11]*pz+M[15]}
  // corta no plano próximo
  let m2=0;for(let k=0;k<3;k++){const a=k*3,b=(k+1)%3*3,wa=A[a+2],wb=A[b+2];
   if(wa>=PERTO){B[m2*3]=A[a];B[m2*3+1]=A[a+1];B[m2*3+2]=wa;m2++}
   if((wa>=PERTO)!==(wb>=PERTO)){const t=(PERTO-wa)/(wb-wa);B[m2*3]=A[a]+(A[b]-A[a])*t;B[m2*3+1]=A[a+1]+(A[b+1]-A[a+1])*t;B[m2*3+2]=PERTO;m2++}}
  if(m2<3)continue;
  for(let k=0;k<m2;k++){const iw=1/B[k*3+2];B[k*3]=(B[k*3]*iw*.5+.5)*W;B[k*3+1]=(B[k*3+1]*iw*.5+.5)*H;B[k*3+2]=iw}
  for(let k=2;k<m2;k++)triangulo(B[0],B[1],B[2],B[k*3-3],B[k*3-2],B[k*3-1],B[k*3],B[k*3+1],B[k*3+2])}
 // margem de segurança: cada pixel fica com o vizinho mais distante, para nunca esconder pela beirada
 for(let y=0;y<H;y++){const o=y*W;for(let x=0;x<W;x++){const q=o+x;let a=prof[q];if(x>0&&prof[q-1]<a)a=prof[q-1];if(x<W-1&&prof[q+1]<a)a=prof[q+1];tmp[q]=a}}
 for(let y=0;y<H;y++){const o=y*W;for(let x=0;x<W;x++){const q=o+x;let a=tmp[q];if(y>0&&tmp[q-W]<a)a=tmp[q-W];if(y<H-1&&tmp[q+W]<a)a=tmp[q+W];prof[q]=a}}}

// a caixa aparece em algum ponto? Usar depois de visiveis() no mesmo quadro
export function aparece(c){
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,perto=0;
 for(let k=0;k<8;k++){const x=c[k&1?3:0],y=c[k&2?4:1],z=c[k&4?5:2],w=M[3]*x+M[7]*y+M[11]*z+M[15];
  if(w<PERTO*2)return true;
  const iw=1/w,sx=((M[0]*x+M[4]*y+M[8]*z+M[12])*iw*.5+.5)*W,sy=((M[1]*x+M[5]*y+M[9]*z+M[13])*iw*.5+.5)*H;
  if(sx<x0)x0=sx;if(sx>x1)x1=sx;if(sy<y0)y0=sy;if(sy>y1)y1=sy;if(iw>perto)perto=iw}
 const mx=W*(1-janela.x)/2|0,my=H*(1-janela.y)/2|0;
 const a=Math.max(mx,Math.floor(x0)-1),b=Math.min(W-1-mx,Math.ceil(x1)),d=Math.max(my,Math.floor(y0)-1),e=Math.min(H-1-my,Math.ceil(y1));
 perto*=1.002;
 for(let y=d;y<=e;y++)for(let q=y*W+a,f=y*W+b;q<=f;q++)if(prof[q]<=perto)return true;
 return false}

const antes=new Float64Array(20).fill(NaN);
export function visiveis(R,cam,tudo){
 cam.updateMatrixWorld();mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 // mapa parado: se a câmera não mudou, o corte do quadro anterior continua valendo
 let igual=true;for(let i=0;i<20;i++){const v=i<16?mat.elements[i]:i===16?janela.x:i===17?janela.y:i===18?+!!tudo:cam.aspect;if(!(Math.abs(v-antes[i])<1e-5)){igual=false;antes[i]=v}}
 if(igual)return;
 campo.setFromProjectionMatrix(mat,cam.coordinateSystem);
 const h=Math.max(64,Math.min(512,Math.round(LARG/cam.aspect)));if(h!==H){H=h;prof=new Float32Array(W*H);tmp=new Float32Array(W*H)}
 if(!semCorte&&!tudo)paredes(cam);else prof.fill(0);
 contagem.v=contagem.tri=0;
 for(const f of fontes){let mudou=false;
  for(const g of f.grupos){const dentro=semCorte||tudo||(campo.intersectsBox(g.caixa)&&aparece(g.c));
   for(let i=g.ini;i<g.fim;i++){const b=f.lista[i],ver=semCorte||tudo||(dentro&&campo.intersectsBox(b.caixa)&&aparece(b.c));if(ver!==b.ver){b.ver=ver;mudou=true}if(ver)contagem.v++}}
  if(mudou){const a=f.ind.array;let n=0;
   for(const b of f.lista)if(b.ver){a.set(f.todos.subarray(b.ini,b.ini+b.n),n);n+=b.n}
   f.n=n;f.o.visible=n>0;f.o.geometry.setDrawRange(0,n);
   if(n){f.ind.clearUpdateRanges();f.ind.addUpdateRange(0,n);f.ind.needsUpdate=true}}
  contagem.tri+=(f.n??f.todos.length)/3}}
