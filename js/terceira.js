// câmera em 3ª pessoa: não atravessa parede e a mira continua no ponto onde o tiro pega
import * as THREE from 'three';
const CEL=2,N=80,DIST=1.6,LADO=.4,CIMA=.28;
const celula=x=>Math.max(0,Math.min(N-1,Math.floor((x+80)/CEL)));
// tris: os mesmos triângulos do mapa que o motor usa (9 números por triângulo)
export function criarTerceira(tris,total){
 const grade=Array.from({length:N*N},()=>[]),visto=new Uint32Array(total/9);let marca=0;
 for(let i=0;i<total;i+=9){const x=[tris[i],tris[i+3],tris[i+6]],z=[tris[i+2],tris[i+5],tris[i+8]];
  for(let cz=celula(Math.min(...z));cz<=celula(Math.max(...z));cz++)for(let cx=celula(Math.min(...x));cx<=celula(Math.max(...x));cx++)grade[cz*N+cx].push(i)}
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),p=new THREE.Vector3(),raio=new THREE.Ray();
 // distância até a primeira parede (ou max)
 function parede(o,d,max){let melhor=max;marca++;raio.set(o,d);
  // só olha as células por onde o raio passa e para quando já achou a parede mais próxima
  for(let s=0,ant=-1;s<=max+1&&s<melhor+CEL;s++){const k=Math.min(s,max),cel=celula(o.z+d.z*k)*N+celula(o.x+d.x*k);if(cel===ant)continue;ant=cel;
   for(const i of grade[cel]){if(visto[i/9]===marca)continue;visto[i/9]=marca;
    if(raio.intersectTriangle(a.fromArray(tris,i),b.fromArray(tris,i+3),c.fromArray(tris,i+6),false,p)){const k=p.distanceTo(o);if(k>.01&&k<melhor)melhor=k}}}
  return melhor}
 const olho=new THREE.Vector3(),frente=new THREE.Vector3(),direita=new THREE.Vector3(),desvio=new THREE.Vector3(),alvo=new THREE.Vector3(),v=new THREE.Vector3();
 // cam já está no olho do jogador; perto vai de 1 (atrás) a 0 (no olho). Devolve a distância final da câmera
 let mira=12,folga=0,antes=0;
 const seguir=(cam,E,yaw,pitch,kick,perto)=>{
  const agora=performance.now(),dt=Math.min(.1,(agora-antes)/1000),novo=agora-antes>250;antes=agora;
  olho.set(E[0],E[1]+.8,E[2]);frente.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  // ponto onde o tiro pega: parede ou inimigo (mesma conta do motor)
  let longe=parede(olho,frente,60);
  for(let j=1;j<8;j++){if(E[j*8+4]<=0)continue;for(const h of[.225,.475,.75]){v.set(E[j*8],E[j*8+1]+h,E[j*8+2]).sub(olho);const t=v.dot(frente);if(t>0&&t<longe&&v.addScaledVector(frente,-t).lengthSq()<.03)longe=t}}
  mira=novo?Math.max(longe,5):mira+(Math.max(longe,5)-mira)*(1-Math.exp(-dt*6));
  alvo.copy(olho).addScaledVector(frente,mira);
  direita.set(Math.cos(yaw),0,-Math.sin(yaw));
  desvio.copy(frente).multiplyScalar(-DIST).addScaledVector(direita,LADO);desvio.y+=CIMA;desvio.multiplyScalar(perto);
  const len=desvio.length();if(len<1e-4)return 0;desvio.divideScalar(len);
  const cabe=Math.max(0,Math.min(len,parede(olho,desvio,len+.15)-.15));
  folga=novo?cabe:folga+(cabe-folga)*(1-Math.exp(-dt*(cabe<folga?28:4)));
  const livre=Math.min(len,folga);
  cam.position.copy(olho).addScaledVector(desvio,livre);cam.lookAt(alvo);cam.rotateX(kick);
  return livre};
 seguir.parede=parede;return seguir}
