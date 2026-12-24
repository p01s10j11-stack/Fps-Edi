// BB-8 passeando pelo mapa e armas low poly espalhadas (chegar perto equipa)
import * as THREE from 'three';
export async function criarMundo(gl,scene,parede,equipar){
 const [bb,arm]=await Promise.all(['bb8','armas_mapa'].map(n=>gl.loadAsync(`modelos/${n}.glb`).then(g=>g.scene)));
 const baixo=new THREE.Vector3(0,-1,0),o=new THREE.Vector3(),d=new THREE.Vector3();
 const piso=(x,z)=>{o.set(x,.6,z);return Math.abs(parede(o,baixo,2)-.6)<.22};
 const livre=(x,z,a,l)=>{o.set(x,.25,z);d.set(Math.sin(a),0,Math.cos(a));return parede(o,d,l)>=l&&piso(x+d.x*l,z+d.z*l)};
 function sortear(){for(let i=0;i<300;i++){const x=(Math.random()-.5)*50,z=(Math.random()-.5)*50;if(piso(x,z)&&[0,1.57,3.14,4.71].every(a=>livre(x,z,a,.8)))return[x,z]}return[0,0]}
 // centraliza o modelo, apoia no chão e ajusta o tamanho
 function ajustar(obj,tam){obj.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(obj,true),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),k=tam/Math.max(s.x,s.y,s.z);
  const g=new THREE.Group(),h=new THREE.Group();g.add(obj);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);g.scale.setScalar(k);h.add(g);return h}
 const robo=ajustar(bb,.55);scene.add(robo);let [x,z]=sortear(),ang=Math.random()*6.28,vira=ang,t=0;
 const nomes=[];arm.traverse(n=>{if(/^(BE\d|GL1|MG\d|MSR|RPG|SNIPER1)$/.test(n.name))nomes.push(n)});
 arm.updateMatrixWorld(true);
 const itens=nomes.map(n=>{const c=n.clone();n.matrixWorld.decompose(c.position,c.quaternion,c.scale);const g=ajustar(c,.6),[px,pz]=sortear();g.position.set(px,.2,pz);scene.add(g);return{g,tipo:/SNIPER|MSR/.test(n.name)?2:/BE/.test(n.name)?0:1,volta:0}});
 return(dt,E)=>{t+=dt;
  if(!livre(x,z,ang,.7)){vira=ang+1.5+Math.random()*3;ang=vira}else{if(Math.random()<dt*.3)vira=ang+(Math.random()-.5)*2;ang+=(vira-ang)*Math.min(1,dt*2);
   if(livre(x,z,ang,.4)){x+=Math.sin(ang)*dt*1.1;z+=Math.cos(ang)*dt*1.1}}
  robo.position.set(x,Math.abs(Math.sin(t*8))*.02,z);robo.rotation.y=ang;
  for(const i of itens){i.volta-=dt;i.g.visible=i.volta<=0;i.g.rotation.y+=dt;
   if(i.g.visible&&E[4]>0&&Math.hypot(E[0]-i.g.position.x,E[2]-i.g.position.z)<.5){equipar(i.tipo);i.volta=20}}}}
