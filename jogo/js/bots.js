// reforço dos bots (NPCs): desviam de lado, recuam feridos e perseguem mais rápido
import * as THREE from 'three';
export function criarBots(parede){
 const o=new THREE.Vector3(),d=new THREE.Vector3(),baixo=new THREE.Vector3(0,-1,0);
 const B=Array.from({length:8},()=>({x:0,z:0,hp:0,lado:Math.random()<.5?1:-1,troca:0,ve:0,alvo:-1,ferido:false,yaw:null,visto:0,preso:0,ang:0}));
 // só anda se não houver parede no caminho e tiver chão no destino
 function andar(e,i,dx,dz){const len=Math.hypot(dx,dz);if(len<1e-5)return true;
  o.set(e[i],e[i+1]+.35,e[i+2]);d.set(dx/len,0,dz/len);if(parede(o,d,len+.25)<len+.25)return false;
  o.x+=d.x*(len+.15);o.z+=d.z*(len+.15);if(parede(o,baixo,.8)>.6)return false;
  e[i]+=dx;e[i+2]+=dz;return true}
 function enxerga(e,i,j){o.set(e[i],e[i+1]+.55,e[i+2]);d.set(e[j]-e[i],e[j+1]-e[i+1],e[j+2]-e[i+2]);const len=d.length();return len>.1&&parede(o,d.divideScalar(len),len)>=len}
 // mask: quais entidades são NPCs simulados aqui
 const passo=(dt,E,mask,ativo)=>{
  for(let n=1;n<8;n++){if(!(mask>>n&1))continue;const i=n*8,b=B[n],hp=E[i+4];
   const apanhou=hp<b.hp;b.hp=hp;
   // vira como gente: não gira a mira na hora
   if(hp>0&&b.yaw!==null){const d=Math.atan2(Math.sin(E[i+3]-b.yaw),Math.cos(E[i+3]-b.yaw));b.yaw+=Math.max(-5*dt,Math.min(5*dt,d))}else b.yaw=E[i+3];E[i+3]=b.yaw;
   b.visto=b.alvo>=0&&hp>0?b.visto+dt:0;
   const mx=E[i]-b.x,mz=E[i+2]-b.z;
   if(ativo&&hp>0){
    if((b.ve-=dt)<=0){b.ve=.2+Math.random()*.1;let perto=7;b.alvo=-1;
     for(let k=0;k<8;k++){const j=k*8;if(k===n||E[j+4]<=0)continue;const r=Math.hypot(E[j]-E[i],E[j+2]-E[i+2]);if(r<perto&&enxerga(E,i,j)){perto=r;b.alvo=k}}}
    const parado=Math.hypot(mx,mz)<dt*.3,j=b.alvo*8;
    if(b.alvo>=0&&E[j+4]>0){
     if((b.troca-=dt)<=0||apanhou){b.troca=.5+Math.random()*.9;b.lado=-b.lado}
     const ax=E[j]-E[i],az=E[j+2]-E[i+2],r=Math.hypot(ax,az)||1,recua=hp<40?.8:r<1.2?.5:0,v=(apanhou?2:1)*dt;
     if(!andar(E,i,(-az/r*b.lado-ax/r*recua)*v,(ax/r*b.lado-az/r*recua)*v))b.lado=-b.lado}
    else if(!parado&&Math.hypot(mx,mz)<.2)andar(E,i,mx*.3,mz*.3);
    b.preso=parado&&b.alvo<0?b.preso+dt:b.preso>1.5?b.preso+dt:0;
    if(b.preso>1.5){if(!andar(E,i,Math.cos(b.ang)*dt*1.5,Math.sin(b.ang)*dt*1.5))b.ang=Math.random()*6.28;if(b.preso>2.3){b.preso=0;b.ang=Math.random()*6.28}}}
   b.x=E[i];b.z=E[i+2]}};
 passo.viu=n=>B[n].visto>.35+Math.random()*.3;return passo}
