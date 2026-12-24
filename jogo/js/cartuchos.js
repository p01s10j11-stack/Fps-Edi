// cápsulas ejetadas ("Bullet Casing", bowinhyzo, CC BY 4.0)
import * as THREE from 'three';
export async function criarCartuchos(gl,scene){
 const m=(await gl.loadAsync('modelos/bullet_casing.glb')).scene;
 const L=Array.from({length:16},()=>{const o=m.clone();o.visible=false;scene.add(o);return{o,v:new THREE.Vector3(),g:new THREE.Vector3(),t:0,chao:0}});let n=0;
 const r=()=>Math.random()-.5;
 return{
  solta(cam,chao,tam){const c=L[n++%L.length];c.o.position.set(.07,-.05,-.17).applyMatrix4(cam.matrixWorld);c.v.set(.55+r()*.2,.55+r()*.2,r()*.15).applyQuaternion(cam.quaternion);c.g.set(r()*30,r()*30,r()*30);c.o.scale.setScalar(tam);c.o.visible=true;c.t=4;c.chao=chao},
  passo(dt){for(const c of L){if(!c.o.visible)continue;if((c.t-=dt)<0){c.o.visible=false;continue}const p=c.o.position;c.v.y-=4.9*dt;p.addScaledVector(c.v,dt);
    if(p.y<c.chao){p.y=c.chao;c.v.multiplyScalar(.45);c.v.y=Math.abs(c.v.y);c.g.multiplyScalar(.5);if(c.v.lengthSq()<.01){c.v.set(0,0,0);c.g.set(0,0,0)}}
    c.o.rotation.x+=c.g.x*dt;c.o.rotation.y+=c.g.y*dt;c.o.rotation.z+=c.g.z*dt}}}}
