// cápsulas ejetadas ("Bullet Casing", bowinhyzo, CC BY 4.0)
import * as THREE from 'three';
export async function criarCartuchos(gl,scene){
 const m=(await gl.loadAsync('modelos/bullet_casing.glb')).scene;
 // pistola: modelo; saiga: cartucho vermelho; sniper: estojo longo
 const latao=new THREE.MeshLambertMaterial({color:0xd4a24c,emissive:0x2a1c05}),plastico=new THREE.MeshLambertMaterial({color:0xb3261e,emissive:0x220403});
 const peca=(r1,r2,h,mat,y)=>{const x=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,8),mat);x.position.y=y;return x};
 const feitas=[null,[peca(.0095,.0095,.04,plastico,.006),peca(.0105,.0105,.014,latao,-.021)],[peca(.0055,.0055,.012,latao,.034),peca(.0055,.009,.008,latao,.024),peca(.009,.009,.05,latao,-.005)]];
 const L=Array.from({length:24},(_,i)=>{const w=i%3,o=new THREE.Group();if(w)o.add(...feitas[w].map(x=>x.clone()));else o.add(m.clone());o.visible=false;scene.add(o);return{o,v:new THREE.Vector3(),g:new THREE.Vector3(),t:0,chao:0}});const n=[0,0,0],cx=new Float32Array(6);
 const r=()=>Math.random()-.5;
 return{
  solta(cam,chao,w){const c=L[(n[w]++%8)*3+w],tam=w?1:.22;c.bateu=false;c.o.position.set(.07,-.05,-.17).applyMatrix4(cam.matrixWorld);c.v.set(.55+r()*.2,.55+r()*.2,r()*.15).applyQuaternion(cam.quaternion);c.g.set(r()*30,r()*30,r()*30);c.o.scale.setScalar(tam);c.o.visible=true;c.t=4;c.chao=chao},
  passo(dt,som,ver){for(const c of L){if(c.t>0){const q=c.o.position;cx.set([q.x-.05,q.y-.05,q.z-.05,q.x+.05,q.y+.05,q.z+.05]);c.o.visible=!ver||ver(cx)}else c.o.visible=false;if(c.t>0&&!c.o.visible){c.t-=dt;continue}if(!c.o.visible)continue;if((c.t-=dt)<0){c.o.visible=false;continue}const p=c.o.position;c.v.y-=4.9*dt;p.addScaledVector(c.v,dt);
    if(p.y<c.chao){if(!c.bateu){c.bateu=true;som?.(L.indexOf(c)%3)}p.y=c.chao;c.v.multiplyScalar(.45);c.v.y=Math.abs(c.v.y);c.g.multiplyScalar(.5);if(c.v.lengthSq()<.01){c.v.set(0,0,0);c.g.set(0,0,0)}}
    c.o.rotation.x+=c.g.x*dt;c.o.rotation.y+=c.g.y*dt;c.o.rotation.z+=c.g.z*dt}}}}
