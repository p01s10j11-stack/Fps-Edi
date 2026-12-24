// pernas animadas com as animações do Mixamo (braços e arma continuam como antes)
import * as THREE from 'three';
const D=await(await fetch(new URL('anim.json',import.meta.url))).json();
const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion();
const acha=(o,re)=>{let r;o.traverse(x=>{if(!r&&x!==o&&x.isBone&&re.test(x.name))r=x});return r};
export function criarPernas(g,coxas){
 g.updateMatrixWorld(true);
 // ordem: esquerda (x<0) e direita; cada osso aponta para o filho
 const lados=coxas.filter(Boolean).sort((a,b)=>a.getWorldPosition(v()).x-b.getWorldPosition(v()).x).map(c=>{
  const p=acha(c,/calf|leg_?lower/i),pe=p&&acha(p,/foot|ankle/i),ponta=pe?.children.find(x=>x.isBone);return[[c,p],[p,pe],[pe,ponta]]});
 const ossos=lados.flatMap((l,i)=>l.map(([o,f],j)=>o&&f?{o,f,k:(i*3+j)*3,r:o.quaternion.clone()}:null)).filter(Boolean);
 for(const b of ossos)b.a=b.r.clone();
 const y0=g.position.y,d=v(),cur=v(),p=v(),qg=q(),qd=q(),qw=q(),qp=q();
 let ant=null,t0=0,vel=0,fase=0,clip=null,esp=false,trans=0,pulo=0,ultimo=['frente',false];
 return e=>{const agora=performance.now()/1000,dt=Math.min(.1,agora-t0);t0=agora;
  let nome=null,espelho=false,h=0;
  if(!e||!ant||dt<=0){vel=trans=pulo=0;ant=e&&e.slice(0,4)}
  else{const dx=e[0]-ant[0],dz=e[2]-ant[2],vy=(e[1]-ant[1])/dt,s=Math.hypot(dx,dz)/dt,yaw=e[3];ant=e.slice(0,4);
   const antes=vel;vel+=((s<9?s:0)-vel)*Math.min(1,dt*10);
   const frente=-dx*Math.sin(yaw)-dz*Math.cos(yaw),lado=dx*Math.cos(yaw)-dz*Math.sin(yaw);
   if(vy>1.5&&!pulo)pulo=.001;
   if(pulo){pulo+=dt;nome='pulo';if(pulo>.55)pulo=0}
   else if(vel>.4){trans=0;
    if(Math.abs(lado)>Math.abs(frente)){nome='s2';espelho=lado>0}else nome=frente<0?'tras':'frente';
    ultimo=[nome,espelho]}
   else{if(antes>.4)trans=.001;
    if(trans){trans+=dt;nome=ultimo[0]==='s2'?'paraD':'para';espelho=ultimo[0]==='s2'&&!ultimo[1];if(trans>.6)trans=0,nome=null}}}
  let quadro;
  if(nome){const n=D[nome].q.length;
   if(nome==='pulo')quadro=Math.min(n-1,pulo*30|0);
   else if(nome.startsWith('para'))quadro=Math.min(n-1,(n*.4+trans*40)|0);
   else{fase+=dt*30*Math.max(.6,Math.min(1.5,vel/1.6));quadro=(fase|0)%n}
   clip=D[nome];if(nome!=='pulo')h=clip.h[quadro]}
  const k=1-Math.exp(-(dt||.1)*16);g.position.y+=(y0+h*.9-g.position.y)*k;
  for(const b of ossos){const{o,f}=b;o.quaternion.copy(b.r);
   if(nome){o.updateWorldMatrix(true,true);g.getWorldQuaternion(qg);
    const i=espelho?(b.k+9)%18:b.k;d.fromArray(clip.q[quadro],i);if(espelho)d.x=-d.x;d.applyQuaternion(qg);
    f.getWorldPosition(cur).sub(o.getWorldPosition(p)).normalize();
    o.getWorldQuaternion(qw);qd.setFromUnitVectors(cur,d).multiply(qw);o.parent.getWorldQuaternion(qp).invert();o.quaternion.copy(qp.multiply(qd))}
   b.a.slerp(o.quaternion,k);o.quaternion.copy(b.a)}}}
