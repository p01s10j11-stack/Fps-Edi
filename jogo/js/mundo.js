// BB-8 passeando pelo mapa e armas low poly espalhadas (chegar perto equipa)
import * as THREE from 'three';
export async function criarMundo(gl,scene,parede,ARMAS,pegar){
 const [bb,arm]=await Promise.all(['bb8','armas_mapa'].map(n=>gl.loadAsync(`modelos/${n}.glb`).then(g=>g.scene)));
 const baixo=new THREE.Vector3(0,-1,0),o=new THREE.Vector3(),d=new THREE.Vector3();
 const piso=(x,z)=>{o.set(x,.6,z);return Math.abs(parede(o,baixo,2)-.6)<.22};
 const livre=(x,z,a,l)=>{o.set(x,.25,z);d.set(Math.sin(a),0,Math.cos(a));return parede(o,d,l)>=l&&piso(x+d.x*l,z+d.z*l)};
 function sortear(){for(let i=0;i<300;i++){const x=(Math.random()-.5)*50,z=(Math.random()-.5)*50;if(piso(x,z)&&[0,1.57,3.14,4.71].every(a=>livre(x,z,a,.8)))return[x,z]}return[0,0]}
 // centraliza o modelo, apoia no chão e ajusta o tamanho
 function ajustar(obj,tam){obj.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(obj,true),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),k=tam/Math.max(s.x,s.y,s.z);
  const g=new THREE.Group(),h=new THREE.Group();g.add(obj);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);g.scale.setScalar(k);h.add(g);return h}
 const robo=ajustar(bb,.55);scene.add(robo);let [x,z]=sortear(),ang=Math.random()*6.28,vira=ang,t=0;
 arm.updateMatrixWorld(true);
 const molde=ARMAS.map(a=>{let n;arm.traverse(o=>{if(!n&&o.isMesh&&o.name.startsWith(a.low))n=o});const c=n.clone();n.matrixWorld.decompose(c.position,c.quaternion,c.scale);return ajustar(c,a.c?.6:.25)});
 const chao=[];let perto=null,antes='';
 function por(w,px,py,pz,vida){const g=molde[w].clone();g.position.set(px,py+.12,pz);scene.add(g);chao.push({g,w,vida})}
 ARMAS.forEach((_,w)=>{const[px,pz]=sortear();por(w,px,0,pz,Infinity)});
 const painel=document.createElement('div');painel.style.cssText='position:fixed;right:12px;top:30%;z-index:20;display:flex;flex-direction:column;gap:6px';document.body.append(painel);
 function escolher(n){const i=perto?.[n];if(!i||!chao.includes(i))return;const velha=pegar(i.w);if(velha===null)return;scene.remove(i.g);chao.splice(chao.indexOf(i),1);por(velha,i.g.position.x,i.g.position.y-.12,i.g.position.z,i.vida)}
 const cubo=new THREE.BoxGeometry(.035,.035,.035),cores=[0xffd54a,0x6ff7ff,0xffffff].map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 const brilhos=Array.from({length:120},(_,i)=>{const m=new THREE.Mesh(cubo,cores[i%3]);m.visible=false;scene.add(m);return{m,v:new THREE.Vector3(),vida:0,piso:0}});let prox=0;
 function estourar(px,py,pz){for(let k=0;k<40;k++){const b=brilhos[prox=(prox+1)%120];b.m.position.set(px,py+.45,pz);b.v.set(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(3);b.vida=1+Math.random()*.6;b.piso=py+.02;b.m.visible=true}}
 function brilhar(dt){for(const b of brilhos){if(!b.m.visible)continue;b.v.y-=6*dt;b.m.position.addScaledVector(b.v,dt);
  if(b.m.position.y<b.piso){b.m.position.y=b.piso;b.v.y*=-.4;b.v.x*=.7;b.v.z*=.7}
  b.m.rotation.x+=dt*6;b.m.rotation.y+=dt*4;b.m.scale.setScalar(Math.min(1,b.vida));if((b.vida-=dt)<=0)b.m.visible=false}}
 return{escolher,
  largar(px,py,pz,lista){estourar(px,py,pz);lista.forEach((w,k)=>por(w,px+Math.cos(k*2.1)*.25,py,pz+Math.sin(k*2.1)*.25,30))},
  passo(dt,E){t+=dt;brilhar(dt);
  if(!livre(x,z,ang,.7)){vira=ang+1.5+Math.random()*3;ang=vira}else{if(Math.random()<dt*.3)vira=ang+(Math.random()-.5)*2;ang+=(vira-ang)*Math.min(1,dt*2);
   if(livre(x,z,ang,.4)){x+=Math.sin(ang)*dt*1.1;z+=Math.cos(ang)*dt*1.1}}
  robo.position.set(x,Math.abs(Math.sin(t*8))*.02,z);robo.rotation.y=ang;
  for(let k=chao.length-1;k>=0;k--){const i=chao[k];i.g.rotation.y+=dt;if((i.vida-=dt)<=0){scene.remove(i.g);chao.splice(k,1)}}
  perto=E[4]>0&&document.getElementById('menu').hidden?chao.filter(i=>Math.hypot(E[0]-i.g.position.x,E[2]-i.g.position.z)<.7).slice(-3):[];
  const chave=perto.map(i=>i.w).join();if(chave!==antes){antes=chave;painel.replaceChildren(...perto.map((i,n)=>{const b=document.createElement('button');b.textContent=`${n+4}: pegar ${ARMAS[i.w].nome}`;b.style.cssText='padding:10px 14px;font:600 14px system-ui;background:#18211acc;color:#fff;border:1px solid #9dbb97';b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();escolher(n)};return b}))}}}}
