// barris explosivos nos cantos (explodem em cadeia) e objetos que voam para fora do mapa
import * as THREE from 'three';
export function criarBarris(scene,parede,aoExplodir){
 let semente=7;const rnd=()=>(semente=(semente*9301+49297)%233280)/233280; // mesmos cantos em todos os aparelhos
 const o=new THREE.Vector3(),d=new THREE.Vector3(),BAIXO=new THREE.Vector3(0,-1,0);
 const piso=(x,z)=>{const t=parede(o.set(x,1,z),BAIXO,3),h=1-t;return t<3&&Math.abs(h)<.3?h:null};
 const perto=(x,y,z,dx,dz)=>parede(o.set(x,y,z),d.set(dx,0,dz),1.2);
 const cantos=[];
 for(let i=0;i<6000&&cantos.length<7;i++){const x=(rnd()-.5)*50,z=(rnd()-.5)*50,h=piso(x,z);if(h===null||cantos.some(c=>Math.hypot(c[0]-x,c[2]-z)<7))continue;
  const l=[1,-1].map(s=>[s,perto(x,h+.25,z,s,0)]).sort((a,b)=>a[1]-b[1])[0],f=[1,-1].map(s=>[s,perto(x,h+.25,z,0,s)]).sort((a,b)=>a[1]-b[1])[0];
  if(l[1]<.9&&f[1]<.9&&l[1]>.25&&f[1]>.25)cantos.push([x,h,z,-l[0],-f[0]])}
 const corpo=new THREE.CylinderGeometry(.15,.15,.4,12),aro=new THREE.CylinderGeometry(.158,.158,.045,12);
 const M=c=>new THREE.MeshLambertMaterial({color:c,flatShading:true}),VERM=M(0xe0201c),AMAR=M(0xffd21f),MAD=M(0xb5762f),PNEU=M(0x22252a),AZUL=M(0x1f7ae0);
 const barril=()=>{const g=new THREE.Group();g.add(new THREE.Mesh(corpo,VERM));for(const y of[-.12,.12]){const a=new THREE.Mesh(aro,AMAR);a.position.y=y;g.add(a)}return g};
 const barris=[],objetos=[];
 const caixa=new THREE.BoxGeometry(.24,.24,.24),pneu=new THREE.TorusGeometry(.12,.05,8,14),tambor=new THREE.CylinderGeometry(.11,.11,.28,10);
 function objeto(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;scene.add(m);objetos.push({m,casa:m.position.clone(),v:new THREE.Vector3(),g:new THREE.Vector3(),voa:0})}
 for(const[x,h,z,ax,az]of cantos){
  for(const[i,k]of[[0,0],[.34,0],[0,.34]]){const m=barril();m.position.set(x+ax*i,h+.2,z+az*k);scene.add(m);barris.push({m,vivo:true,t:0,pavio:0})}
  objeto(caixa,MAD,x+ax*.7,h+.12,z+az*.1);objeto(caixa,MAD,x+ax*.7,h+.36,z+az*.1);objeto(pneu,PNEU,x+ax*.1,h+.17,z+az*.7);objeto(tambor,AZUL,x+ax*.55,h+.14,z+az*.55)}
 function sacudir(p,raio=4){
  for(const b of barris)if(b.vivo&&!b.pavio&&b.m.position.distanceTo(p)<13)b.pavio=.18+b.m.position.distanceTo(p)*.09;
  for(const q of objetos){const dist=q.m.position.distanceTo(p);if(dist>raio)continue;const f=1-dist/(raio*1.4);
   q.v.subVectors(q.m.position,p).setY(0);if(q.v.lengthSq()<.01)q.v.set(Math.random()-.5,0,Math.random()-.5);
   q.v.normalize().multiplyScalar((10+Math.random()*14)*f);q.v.y=(6+Math.random()*6)*f;q.g.set(Math.random()*14-7,Math.random()*14-7,Math.random()*14-7);q.voa=8}}
 function explodir(b){b.vivo=false;b.pavio=0;b.t=40;b.m.visible=false;const p=b.m.position.clone();sacudir(p);aoExplodir(p)}
 return{sacudir,
  // o tiro acerta o barril antes da parede?
  tiro(de,dir){let melhor=null,perto_=Math.min(30,parede(de,dir,30));for(const b of barris){if(!b.vivo)continue;const v=d.subVectors(b.m.position,de),t=v.dot(dir);if(t>0&&t<perto_+.2&&v.addScaledVector(dir,-t).length()<.24){melhor=b;perto_=t}}if(melhor)explodir(melhor)},
  passo(dt){
   for(const b of barris){if(b.pavio&&(b.pavio-=dt)<=0)explodir(b);else if(!b.vivo&&(b.t-=dt)<=0){b.vivo=true;b.m.visible=true}}
   // voam sem bater em nada: podem sair do mapa; voltam ao lugar depois de 8 s
   for(const q of objetos){if(!q.voa)continue;if((q.voa-=dt)<=0){q.voa=0;q.m.position.copy(q.casa);q.m.rotation.set(0,0,0);continue}
    q.v.y-=7*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=q.g.x*dt;q.m.rotation.y+=q.g.y*dt;q.m.rotation.z+=q.g.z*dt;
    const p=q.m.position;if(q.v.y<0&&p.y<q.casa.y&&Math.abs(p.x)<28&&Math.abs(p.z)<28&&q.v.length()<7){p.y=q.casa.y;q.v.multiplyScalar(.5);q.v.y*=-.6;q.g.multiplyScalar(.5)}}}}}
