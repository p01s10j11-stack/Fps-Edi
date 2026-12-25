// fogo que continua a própria explosão: as mesmas bolas cartoon, subindo por 6 s
import * as THREE from 'three';
const TEMPO=6,geo=new THREE.LatheGeometry([[0,-.8],[.62,-.55],[.85,-.05],[.6,.55],[.3,1.25],[0,2.4]].map(p=>new THREE.Vector2(...p)),7),brasa=new THREE.OctahedronGeometry(1),disco=new THREE.CircleGeometry(1,24);disco.rotateX(-Math.PI/2);
const mat=(color,o={})=>new THREE.MeshBasicMaterial({color,...o});
const PRETO=mat(0x0d0a09),CONTORNO=mat(0x0d0a09,{side:THREE.BackSide}),CORES=[mat(0xe8430c),mat(0xff7a00),mat(0xffd21f),mat(0xfff3b0)],CHAO=mat(0x0d0a09,{transparent:true,opacity:.55,depthWrite:false});
// [quantidade, espalhamento, altura, tamanho, ciclos por segundo]
const CAMADA=[[5,.3,.45,.17,1.1],[4,.2,.4,.14,1.4],[3,.08,.25,.1,1.8]];
export function criarFogo(scene){
 const usos=Array.from({length:4},()=>{const g=new THREE.Group(),p=[];
  const ch=new THREE.Mesh(disco,CHAO);ch.position.y=.015;ch.scale.setScalar(.55);g.add(ch);
  CAMADA.forEach(([n,r,h,tam,vel],c)=>{for(let i=0;i<n;i++){const m=new THREE.Mesh(geo,CORES[c]),b=new THREE.Mesh(geo,CONTORNO);b.scale.setScalar(1.13);if(c===0)m.add(b);g.add(m);p.push({m,r:r*Math.sqrt((i+.5)/n),a:i*2.4+c,h,tam,vel,f:i/n})}});
  for(let i=0;i<3;i++){const m=new THREE.Mesh(geo,PRETO);g.add(m);p.push({m,r:.12,a:i*2.1,h:1.4,tam:.11,vel:.45,f:i/6,fumo:1})}
  for(let i=0;i<5;i++){const m=new THREE.Mesh(brasa,CORES[2]);g.add(m);p.push({m,r:.3,a:i*2.4,h:1.25,tam:.022,vel:.9+i%3*.25,f:i/10,fagulha:1})}
  g.visible=false;scene.add(g);return{g,p,t:TEMPO,e:1}});
 let prox=0;
 return{acender(x,y,z,e=1){const u=usos[prox++%usos.length];u.t=0;u.e=e;u.g.position.set(x,y,z);u.g.scale.setScalar(e);u.g.visible=true},
  limpar(){for(const u of usos)u.g.visible=false},
  passo(dt){for(const u of usos){if(!u.g.visible)continue;u.t+=dt;if(u.t>TEMPO){u.g.visible=false;continue}
   const forca=Math.min(1,.4+u.t)*Math.min(1,(TEMPO-u.t)/3);
   for(const q of u.p){const v=(u.t*q.vel+q.f)%1,r=q.r*(1-v*.6),s=q.tam*forca*Math.sin(Math.PI*Math.min(1,v*.85+.12))*(q.fumo?v:1);
    q.m.position.set(Math.cos(q.a)*r+(q.fumo?v*.25:0),.06+v*q.h*(q.fumo?1:forca),Math.sin(q.a)*r);const k=Math.max(1e-4,s),alta=q.fumo||q.fagulha?1:1.05+.35*Math.sin(u.t*13+q.a*3);q.m.scale.set(k,k*alta,k);q.m.rotation.set(Math.sin(u.t*7+q.a)*.18+Math.sin(q.a)*.2,u.t*2+q.a,Math.cos(u.t*6+q.a)*.18-Math.cos(q.a)*.2)}}}}}
