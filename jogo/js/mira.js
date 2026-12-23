// mira alinhada ao modelo de cada arma e luneta da sniper
import * as THREE from 'three';
export const suave=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// ponto (no espaço de vm) por onde o olho deve olhar: alça de mira ou ocular da luneta
export function olho(A,luneta){
 A.mixer.stopAllAction();A.acts.parado.reset().play();A.mixer.update(0);A.vm.updateMatrixWorld(true);
 const inv=A.vm.matrixWorld.clone().invert(),P=[],v=new THREE.Vector3();
 A.cena.traverse(o=>{if(!o.isMesh||/arm/i.test(o.material.name))return;o.skeleton?.update();const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).applyMatrix4(inv);P.push(v.clone())}});
 if(!P.length)return null;
 const topo=P.reduce((m,p)=>Math.max(m,p.y),-1e9),alto=P.filter(p=>p.y>topo-(luneta?.05:.012));
 const tras=alto.reduce((m,p)=>Math.max(m,p.z),-1e9),fim=alto.filter(p=>p.z>tras-(luneta?.015:.05));
 const b=new THREE.Box3().setFromPoints(fim),c=b.getCenter(new THREE.Vector3());
 return new THREE.Vector3(c.x,luneta?c.y:b.max.y,tras)}
