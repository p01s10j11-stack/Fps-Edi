// divide o mapa em blocos (a câmera só desenha os que estão no campo de visão) e descarta faces nunca vistas
import * as THREE from 'three';
export function otimizar(map,oculto=128,lado=16){
 const malhas=[];map.traverse(o=>{if(o.isMesh)malhas.push(o)});
 const v=new THREE.Vector3();
 for(const o of malhas){const g=o.geometry,p=g.attributes.position,I=g.index,uv=g.attributes.uv3?.array,N=I?I.count:p.count,blocos=new Map();
  for(let i=0;i<N;i+=3){const t=[0,1,2].map(k=>I?I.getX(i+k):i+k);
   if(uv&&t.every(j=>uv[j*2]===oculto&&uv[j*2+1]===oculto))continue;
   let x=0,z=0;for(const j of t){v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);x+=v.x/3;z+=v.z/3}
   const k=Math.floor(x/lado)+','+Math.floor(z/lado);let b=blocos.get(k);if(!b)blocos.set(k,b={i:[],caixa:new THREE.Box3()});
   for(const j of t){b.i.push(j);b.caixa.expandByPoint(v.fromBufferAttribute(p,j))}}
  for(const b of blocos.values()){const n=new THREE.BufferGeometry();
   for(const k in g.attributes)n.setAttribute(k,g.attributes[k]); // atributos compartilhados: sem cópia de memória
   n.setIndex(b.i);n.boundingBox=b.caixa;n.boundingSphere=b.caixa.getBoundingSphere(new THREE.Sphere());
   const m=new THREE.Mesh(n,o.material);m.matrix.copy(o.matrix);m.matrixWorld.copy(o.matrixWorld);m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;o.parent.add(m)}
  o.removeFromParent()}}
