// divide o mapa em blocos (a câmera só desenha os que estão no campo de visão) e descarta faces nunca vistas
import * as THREE from 'three';
const celulas=new Map(),nada=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
// esconde a célula inteira quando a GPU diz que a caixa dela está toda atrás de outra coisa
export function visiveis(R,cam){for(const c of celulas.values()){const v=c.folga.containsPoint(cam.position)||!R.isOccluded(c.caixa3d);if(v!==c.v){c.v=v;for(const m of c.malhas)m.visible=v}}}
export function otimizar(map,cena,lado=9){
 const malhas=[];map.traverse(o=>{if(o.isMesh)malhas.push(o)});
 const v=new THREE.Vector3();
 for(const o of malhas){const g=o.geometry,p=g.attributes.position,I=g.index,uv=g.attributes.uv3?.array,N=I?I.count:p.count,blocos=new Map();
  for(let i=0;i<N;i+=3){const t=[0,1,2].map(k=>I?I.getX(i+k):i+k);
   let x=0,z=0;for(const j of t){v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);x+=v.x/3;z+=v.z/3}
   const k=Math.floor(x/lado)+','+Math.floor(z/lado);let b=blocos.get(k);if(!b)blocos.set(k,b={chave:k,i:[],caixa:new THREE.Box3()});
   for(const j of t){b.i.push(j);b.caixa.expandByPoint(v.fromBufferAttribute(p,j))}}
  for(const b of blocos.values()){const n=new THREE.BufferGeometry();
   for(const k in g.attributes)n.setAttribute(k,g.attributes[k]); // atributos compartilhados: sem cópia de memória
   n.setIndex(b.i);n.boundingBox=b.caixa;n.boundingSphere=b.caixa.getBoundingSphere(new THREE.Sphere());
   const m=new THREE.Mesh(n,o.material);m.matrix.copy(o.matrix);m.matrixWorld.copy(o.matrixWorld);m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;o.parent.add(m);
   const k=b.chave;let c=celulas.get(k);if(!c)celulas.set(k,c={malhas:[],box:new THREE.Box3(),v:true});c.malhas.push(m);c.box.union(b.caixa.clone().applyMatrix4(o.matrixWorld))}
  o.removeFromParent()}
 for(const c of celulas.values()){const t=c.box.getSize(new THREE.Vector3()).addScalar(.1),m=new THREE.Mesh(new THREE.BoxGeometry(t.x,t.y,t.z),nada);c.box.getCenter(m.position);m.occlusionTest=true;m.renderOrder=10;c.caixa3d=m;c.folga=c.box.clone().expandByScalar(.6);cena.add(m)}}
