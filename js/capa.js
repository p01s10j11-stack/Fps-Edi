// capa com física de tecido (Verlet): presa nos ombros, cai com a gravidade, pega o ar ao correr e pular e não entra no corpo
import * as THREE from 'three';
const C=9,L=12,N=C*L,PASSO=1/60,VOLTAS=6;
const V=()=>new THREE.Vector3();
export function criarCapa(cena){
 const geo=new THREE.BufferGeometry(),P=new Float32Array(N*3),A=new Float32Array(N*3),pos=new THREE.BufferAttribute(P,3),cor=new Float32Array(N*3),ind=[],ouro=new THREE.Color(0xd9a21b),pano=new THREE.Color(0xa80f22);
 for(let y=0;y<L;y++)for(let x=0;x<C;x++){const i=y*C+x;(x===0||x===C-1||y===L-1?ouro:pano).toArray(cor,i*3);if(x<C-1&&y<L-1)ind.push(i,i+C,i+1,i+1,i+C,i+C+1)}
 geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.BufferAttribute(cor,3));geo.setIndex(ind);
 const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x240307}));
 const gola=new THREE.Mesh(new THREE.TorusGeometry(1,.2,6,16),new THREE.MeshLambertMaterial({color:0xd9a21b}));gola.rotation.x=Math.PI/2;
 const g=new THREE.Group();g.add(m,gola);m.frustumCulled=false;g.visible=false;cena.add(g);
 // ligações: lado, baixo, diagonal (não torce) e de duas em duas (não amassa)
 const lig=[];const liga=(a,x,y,f)=>{if(x>=0&&x<C&&y<L)lig.push(a,y*C+x,f)};
 for(let y=0;y<L;y++)for(let x=0;x<C;x++){const i=y*C+x;liga(i,x+1,y,1);liga(i,x,y+1,1);liga(i,x+1,y+1,.6);liga(i,x-1,y+1,.6);liga(i,x+2,y,.25);liga(i,x,y+2,.25)}
 const rep=new Float32Array(lig.length/3);
 let dono=null,ossos,larg=0,resto=0,tempo=0,pronta=false;
 const eo=V(),di=V(),pesc=V(),qd=V(),ant=V(),lado=V(),tras=V(),jl=V(),jr=V(),o=V();
 const acha=(o,re)=>{let r;o.traverse(x=>{if(!r&&x.isBone&&re.test(x.name))r=x});return r};
 // forma de repouso: trapézio que alarga para baixo
 const repouso=(x,y,p)=>{const u=x/(C-1)*2-1,v=y/(L-1);return p.copy(pesc).addScaledVector(lado,u*larg*(.42+.4*v)).addScaledVector(tras,larg*(.28+.12*v)-u*u*larg*.12*(1-v)).setY(pesc.y-v*larg*2.1)};
 function montar(){for(let y=0;y<L;y++)for(let x=0;x<C;x++){const k=(y*C+x)*3;repouso(x,y,o).toArray(P,k);o.toArray(A,k)}
  for(let j=0;j<lig.length;j+=3){const a=lig[j]*3,b=lig[j+1]*3;rep[j/3]=Math.hypot(P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2])}pronta=true}
 // empurra o tecido para fora de uma cápsula (tronco e coxas)
 function capsula(a,b,r){const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z,l2=abx*abx+aby*aby+abz*abz||1;
  for(let i=C;i<N;i++){const k=i*3,t=Math.max(0,Math.min(1,((P[k]-a.x)*abx+(P[k+1]-a.y)*aby+(P[k+2]-a.z)*abz)/l2)),dx=P[k]-a.x-abx*t,dz=P[k+2]-a.z-abz*t,dy=P[k+1]-a.y-aby*t,d=Math.hypot(dx,dy,dz);
   if(d<r){// sempre sai pelas costas, para nunca atravessar para a frente
    const falta=r-d;P[k]+=tras.x*falta;P[k+2]+=tras.z*falta}}}
 function passo_(chao,movel){tempo+=PASSO;
  const vx=(pesc.x-ant.x),vz=(pesc.z-ant.z),vel=Math.min(1,Math.hypot(vx,vz)/PASSO/3);
  for(let i=C;i<N;i++){const k=i*3,v=(i/C|0)/(L-1),u=i%C,onda=Math.sin(tempo*9+u*.9+v*4)*(.25+vel)*v*PASSO*PASSO*6;
   const mx=(P[k]-A[k])*.965,my=(P[k+1]-A[k+1])*.975,mz=(P[k+2]-A[k+2])*.965;A[k]=P[k];A[k+1]=P[k+1];A[k+2]=P[k+2];
   P[k]+=mx+tras.x*(onda+vel*v*PASSO*PASSO*4);P[k+1]+=my-6*PASSO*PASSO;P[k+2]+=mz+tras.z*(onda+vel*v*PASSO*PASSO*4)}
  for(let x=0;x<C;x++){const k=x*3;repouso(x,0,o).toArray(P,k);o.toArray(A,k)}
  for(let it=0;it<VOLTAS;it++)for(let j=0;j<lig.length;j+=3){const a=lig[j],b=lig[j+1],ka=a*3,kb=b*3,dx=P[kb]-P[ka],dy=P[kb+1]-P[ka+1],dz=P[kb+2]-P[ka+2],d=Math.hypot(dx,dy,dz)||1e-6,f=(d-rep[j/3])/d*lig[j+2],fa=a<C?0:b<C?1:.5,fb=1-fa;
   P[ka]+=dx*f*fa;P[ka+1]+=dy*f*fa;P[ka+2]+=dz*f*fa;if(b>=C){P[kb]-=dx*f*fb;P[kb+1]-=dy*f*fb;P[kb+2]-=dz*f*fb}}
  capsula(pesc,qd,larg*.34);if(jl)capsula(qd,jl,larg*.24);capsula(qd,jr,larg*.24);
  for(let i=C;i<N;i++){const k=i*3+1;if(P[k]<chao)P[k]=chao}}
 return{esconde(){g.visible=false;pronta=false},
  passo(dt,dn){
   if(dn!==dono){dono=dn;pronta=false;ossos=[/L_UpperArm|arm_upper_L_\d/i,/R_UpperArm|arm_upper_R_\d/i,/neck/i,/hips|pelvis/i,/L_Calf|leg_lower_L/i,/R_Calf|leg_lower_R/i].map(r=>acha(dn,r))}
   const[be,bd,pe,qu,ce,cd]=ossos;if(!be||!bd||!qu)return;dn.updateMatrixWorld(true);be.getWorldPosition(eo);bd.getWorldPosition(di);
   lado.subVectors(di,eo);larg=lado.length();lado.y=0;lado.normalize();tras.set(-lado.z,0,lado.x).normalize();
   if(pe)pe.getWorldPosition(pesc);else pesc.addVectors(eo,di).multiplyScalar(.5);qu.getWorldPosition(qd);
   ce?ce.getWorldPosition(jl):jl.copy(qd);cd?cd.getWorldPosition(jr):jr.copy(qd);
   // apareceu agora ou teleportou (renascimento): monta parada, sem chicotada
   if(!pronta||ant.distanceTo(pesc)>larg*4){montar();ant.copy(pesc);for(let i=0;i<30;i++)passo_(dn.position.y+.02)}
   resto=Math.min(.05,resto+dt);const n=resto/PASSO|0;if(n){const de=ant.clone(),ate=pesc.clone();for(let i=1;i<=n;i++){resto-=PASSO;pesc.lerpVectors(de,ate,i/n);passo_(dn.position.y+.02);ant.copy(pesc)}pesc.copy(ate)}
   else for(let x=0;x<C;x++)repouso(x,0,o).toArray(P,x*3);
   pos.needsUpdate=true;geo.computeVertexNormals();
   gola.position.copy(pesc);gola.scale.setScalar(larg*.23);g.visible=true}}}
