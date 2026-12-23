// mapa em grade de chunks numerados (1 a 100): só é desenhado o que está na tela e não está coberto
import * as THREE from 'three';
const celular=matchMedia('(pointer:coarse)').matches;
const G=Math.max(2,Math.min(10,+new URLSearchParams(location.search).get('grade')||(celular?4:5)));
export const ajuste={nivel:0}; // 0 a 2: sobe quando o aparelho não acompanha // ?grade=5 -> 25 chunks, para comparar
export const chunks=new Map(),contagem={v:0,t:0,lista:[]};
const nada=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
const campo=new THREE.Frustum(),mat=new THREE.Matrix4();
export function otimizar(map,cena){
 const total=new THREE.Box3().setFromObject(map),tam=total.getSize(new THREE.Vector3()),v=new THREE.Vector3(),malhas=[];
 map.traverse(o=>{if(o.isMesh)malhas.push(o)});
 const corte=new URLSearchParams(location.search).has('corte');
 const faixa=(p,min,t)=>Math.max(0,Math.min(G-1,Math.floor((p-min)/t*G)));
 for(const o of malhas){const g=o.geometry,p=g.attributes.position,I=g.index,N=I?I.count:p.count,partes=new Map();
  for(let i=0;i<N;i+=3){const t=[0,1,2].map(k=>I?I.getX(i+k):i+k);let x=0,z=0;
   const u=g.attributes.uv3?.array;if(corte&&u&&t.every(j=>u[j*2]===128&&u[j*2+1]===128))continue;
   for(const j of t){v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);x+=v.x/3;z+=v.z/3}
   const num=faixa(z,total.min.z,tam.z)*G+faixa(x,total.min.x,tam.x)+1;let b=partes.get(num);if(!b)partes.set(num,b={i:[],caixa:new THREE.Box3()});
   for(const j of t){b.i.push(j);b.caixa.expandByPoint(v.fromBufferAttribute(p,j))}}
  for(const[num,b]of partes){const n=new THREE.BufferGeometry();for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);
   n.setIndex(b.i);n.boundingBox=b.caixa;n.boundingSphere=b.caixa.getBoundingSphere(new THREE.Sphere());
   const m=new THREE.Mesh(n,o.material);m.name='chunk'+num;m.matrix.copy(o.matrix);m.matrixWorld.copy(o.matrixWorld);m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;o.parent.add(m);
   let c=chunks.get(num);if(!c)chunks.set(num,c={num,malhas:[],box:new THREE.Box3()});c.malhas.push(m);c.box.union(b.caixa.clone().applyMatrix4(o.matrixWorld))}
  o.removeFromParent()}
 for(const c of chunks.values()){const t=c.box.getSize(new THREE.Vector3()).addScalar(.1),m=new THREE.Mesh(new THREE.BoxGeometry(t.x,t.y,t.z),nada);
  c.box.getCenter(m.position);m.updateMatrixWorld();m.matrixAutoUpdate=false;m.occlusionTest=true;m.renderOrder=10;c.proxy=m;c.folga=c.box.clone().expandByScalar(.6);cena.add(m)}
 contagem.t=chunks.size;if(matchMedia('(pointer:coarse)').matches)distantes().catch(e=>console.warn('mapa sem detalhe por distância',e))}
// cópia leve de cada pedaço para ver de longe; é criada aos poucos, sem atrasar a entrada no jogo
async function distantes(){
 const{MeshoptSimplifier:S}=await import('https://cdn.jsdelivr.net/npm/meshoptimizer@0.21.0/meshopt_simplifier.module.js');await S.ready;
 const pos=new Map();
 for(const c of chunks.values())for(const m of[...c.malhas]){const g=m.geometry,p=g.attributes.position,I=g.index.array;if(I.length<600)continue;
  let P=pos.get(p);if(!P){pos.set(p,P=new Float32Array(p.count*3));for(let i=0;i<p.count;i++)P.set([p.getX(i),p.getY(i),p.getZ(i)],i*3)}
  // LockBorder: a borda do pedaço não se mexe, então não abre fresta entre vizinhos
  const[r]=S.simplify(Uint32Array.from(I),P,3,Math.floor(I.length*.35/3)*3,.004,['LockBorder']);
  if(r.length<I.length*.8){const n=new THREE.BufferGeometry();for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);n.setIndex(new THREE.BufferAttribute(r,1));n.boundingBox=g.boundingBox;n.boundingSphere=g.boundingSphere;
   const l=m.clone();l.geometry=n;l.visible=false;l.matrixWorld.copy(m.matrixWorld);l.matrixAutoUpdate=l.matrixWorldAutoUpdate=false;m.parent.add(l);m.userData={longe:l}}
  await new Promise(f=>setTimeout(f))}}
export function visiveis(R,cam){
 cam.updateMatrixWorld();campo.setFromProjectionMatrix(mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
 contagem.lista.length=0;
 for(const c of chunks.values()){const dentro=c.folga.containsPoint(cam.position),naTela=dentro||campo.intersectsBox(c.box),ver=dentro||(naTela&&!R.isOccluded(c.proxy));
  c.proxy.visible=naTela;const longe=c.box.distanceToPoint(cam.position)>14-ajuste.nivel*3;for(const m of c.malhas){const l=m.userData.longe;m.visible=ver&&!(longe&&l);if(l)l.visible=ver&&longe}if(ver)contagem.lista.push(c.num)}
 contagem.v=contagem.lista.length}
