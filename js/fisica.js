// corpos com física (ragdoll): partículas em vetores compactos, só calcula quem está se mexendo
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),BAIXO=new THREE.Vector3(0,-1,0),R=.04,N=15;
const LIGA=[0,1,1,2,1,3,1,4,3,4,0,9,0,10,9,10,3,9,4,10,3,10,4,9,0,3,0,4,3,5,5,7,4,6,6,8,9,11,11,13,10,12,12,14,2,3,2,4];
const MIN=[7,1,.7,8,1,.7,13,9,.75,14,10,.75,2,0,.9,11,12,.7, 0,2,.92, 1,11,.55, 1,12,.55, 2,9,.8, 2,10,.8];
// quadril, peito, cabeça, ombros, cotovelos, mãos, coxas, joelhos, pés
const PESO=[5,6,2,3,3,1,1,.5,.5,4,4,2,2,1,1];
const acha=(o,re)=>{let r;o.traverse(x=>{if(!r&&x.isBone&&re.test(x.name))r=x});return r};
export function criarFisica(scene,parede){
 const corpos=[],o=V(),d=V(),a=V(),b=V(),q=Q(),qp=Q();let resto=0,pego=null;
 const livres=new Map(),nos=o=>{const l=[];(function v(x){l.push(x);for(const k of x.children)if(!/^arma\d/.test(k.name))v(k)})(o);return l};
 // o Three.js não libera cópias removidas enquanto o material existir: reaproveita em vez de clonar de novo
 function copia(fonte){let p=livres.get(fonte);if(!p)livres.set(fonte,p=[]);let g=p.pop();
  if(!g){g=clone(fonte);const fora=[];g.traverse(m=>{if(/^arma\d/.test(m.name))fora.push(m);if(m.isMesh)m.frustumCulled=false});for(const m of fora)m.removeFromParent();const um=g.updateMatrixWorld;g.updateMatrixWorld=f=>{if(g.visible)um.call(g,f)};g.userData.pool=p}
  const a=nos(fonte),b=nos(g);for(let i=0;i<b.length;i++){b[i].position.copy(a[i].position);b[i].quaternion.copy(a[i].quaternion);b[i].scale.copy(a[i].scale)}return g}
 const W=x=>x.getWorldPosition(V());
 const base=(P)=>{const x=V().set(P[30]-P[27],P[31]-P[28],P[32]-P[29]).normalize(),y=V().set(P[3]-P[0],P[4]-P[1],P[5]-P[2]).normalize();x.addScaledVector(y,-x.dot(y)).normalize();return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))};
 function remover(c){const i=corpos.indexOf(c);if(i<0)return;corpos.splice(i,1);scene.remove(c.g);c.g.userData.pool.push(c.g);if(pego?.c===c)pego=null}
 // empurra com força só perto da altura atingida (alt, acima dos pés); o resto do corpo cai junto
 function chutar(c,dx,dz,forca,alt=.5){const pe=Math.min(c.P[40],c.P[43]);for(let i=0;i<N;i++){const k=i*3,w=Math.exp(-(((c.P[k+1]-pe-alt)/.14)**2)),f=forca*(.003+.011*w)*Math.sqrt(2.5/PESO[i]);c.A[k]-=dx*f;c.A[k+2]-=dz*f;c.A[k+1]-=f*.15*w}c.quieto=0}
 function morrer(fonte,dx,dz,semCabeca,forca=1.5,alt){
  const g=copia(fonte);g.visible=true;scene.add(g);g.updateMatrixWorld(true);
  const bra=[/L_UpperArm|arm_upper_L_\d/i,/R_UpperArm|arm_upper_R_\d/i].map(r=>acha(g,r)),ante=[/L_Forearm|arm_lower_L_\d/i,/R_Forearm|arm_lower_R_\d/i].map(r=>acha(g,r)),mao=[/L_Hand|^hand_L/i,/R_Hand|^hand_R/i].map(r=>acha(g,r)),
   coxa=[/L_Thigh|leg_upper_L/i,/R_Thigh|leg_upper_R/i].map(r=>acha(g,r)),can=[/L_Calf|leg_lower_L/i,/R_Calf|leg_lower_R/i].map(r=>acha(g,r)),pe=can.map(c=>c&&(c.children.find(x=>/foot|ankle/i.test(x.name))||c.children.find(x=>x.isBone))),cab=acha(g,/head/i);
  if([...bra,...ante,...mao,...coxa,...can,...pe,cab].some(x=>!x)){scene.remove(g);g.userData.pool.push(g);return null}
  const bacia=coxa[0].parent,espinha=bacia.children.find(x=>/spine/i.test(x.name)),pesc=cab.parent;
  const pts=[null,null,W(cab),...bra.map(W),...ante.map(W),...mao.map(W),...coxa.map(W),...can.map(W),...pe.map(W)];
  pts[0]=pts[9].clone().lerp(pts[10],.5);pts[1]=pts[3].clone().lerp(pts[4],.5);
  const P=new Float32Array(N*3),A=new Float32Array(N*3),chao=new Float32Array(N).fill(-1e3);
  pts.forEach((p,i)=>{p.toArray(P,i*3);p.toArray(A,i*3)});
  const liga=[];for(let i=0;i<LIGA.length;i+=2)liga.push(LIGA[i],LIGA[i+1],pts[LIGA[i]].distanceTo(pts[LIGA[i+1]]),0);
  for(let i=0;i<MIN.length;i+=3)liga.push(MIN[i],MIN[i+1],pts[MIN[i]].distanceTo(pts[MIN[i+1]])*MIN[i+2],1);
  const c={g,P,A,chao,U:new Float32Array(N*2),liga,bacia,idade:0,quieto:0,q:0,cab,B0:base(P).invert(),Q0:bacia.getWorldQuaternion(Q()),off:W(bacia).sub(pts[0]),
   seg:[[espinha,cab,0,1],[pesc,cab,1,2],[bra[0],ante[0],3,5],[ante[0],mao[0],5,7],[bra[1],ante[1],4,6],[ante[1],mao[1],6,8],[coxa[0],can[0],9,11],[can[0],pe[0],11,13],[coxa[1],can[1],10,12],[can[1],pe[1],12,14]].filter(s=>s[0])};
  if(semCabeca)cab.scale.setScalar(.001);
  corpos.push(c);chutar(c,dx,dz,forca,alt);if(corpos.length>4)remover(corpos.reduce((a,b)=>b.idade>a.idade?b:a));return c}
 // joelho só dobra para a frente e cotovelo só para trás
 function dobras(c){const{P}=c,f=V().set(P[3]-P[0],P[4]-P[1],P[5]-P[2]).cross(V().set(P[30]-P[27],P[31]-P[28],P[32]-P[29])).normalize();
  for(const[i,m,j,s]of[[9,11,13,1],[10,12,14,1],[3,5,7,-1],[4,6,8,-1]]){let e=0;const u=f.toArray();for(let k=0;k<3;k++)e+=(P[m*3+k]-(P[i*3+k]+P[j*3+k])/2)*u[k]*s;
   if(e<0)for(let k=0;k<3;k++){const d=-e*u[k]*s*.2;P[m*3+k]+=d;P[i*3+k]-=d/2;P[j*3+k]-=d/2}}}
 function passoFixo(c,h){const{P,A,chao,liga}=c;c.q++;
  for(let i=0;i<N;i++){const k=i*3;
   for(let e=0;e<3;e++){const v=Math.max(-.07,Math.min(.07,(P[k+e]-A[k+e])*.975));A[k+e]=P[k+e];P[k+e]+=v}P[k+1]-=13*h*h}
  if(pego?.c===c){const k=pego.i*3;P[k]+=(pego.x-P[k])*.35;P[k+1]+=(pego.y-P[k+1])*.35;P[k+2]+=(pego.z-P[k+2])*.35}
  for(let it=0;it<10;it++)for(let j=0;j<liga.length;j+=4){const x=liga[j]*3,y=liga[j+1]*3,dx=P[y]-P[x],dy=P[y+1]-P[x+1],dz=P[y+2]-P[x+2],l=Math.hypot(dx,dy,dz)||1e-6;
   if(liga[j+3]&&l>=liga[j+2])continue;const f=(l-liga[j+2])/l,u=PESO[y/3]/(PESO[x/3]+PESO[y/3]),a=f*u,b=f-a;P[x]+=dx*a;P[x+1]+=dy*a;P[x+2]+=dz*a;P[y]-=dx*b;P[y+1]-=dy*b;P[y+2]-=dz*b}
  dobras(c);
  let mov=0;
  for(let i=0;i<N;i++){const k=i*3,mx=P[k]-A[k],mz=P[k+2]-A[k+2],m=Math.hypot(mx,mz);
   if(m>.02&&(i<3||i===7||i===8||i>12)&&parede){o.set(A[k],A[k+1]+.02,A[k+2]);d.set(mx/m,0,mz/m);if(parede(o,d,m+R)<m+R){P[k]=A[k];P[k+2]=A[k+2]}}
   // chão: recalcula em rodízio (economiza CPU)
   const u=c.U;if(parede&&(chao[i]<-900||Math.abs(P[k]-u[i*2])+Math.abs(P[k+2]-u[i*2+1])>.05)){u[i*2]=P[k];u[i*2+1]=P[k+2];o.set(P[k],P[k+1]+.25,P[k+2]);const t=parede(o,BAIXO,1.5);chao[i]=t<1.5?o.y-t:-1e3}
   const min=chao[i]+R;if(P[k+1]<min){P[k+1]=min;A[k]+=(P[k]-A[k])*.55;A[k+2]+=(P[k+2]-A[k+2])*.55;A[k+1]=P[k+1]}
   mov+=Math.abs(P[k]-A[k])+Math.abs(P[k+1]-A[k+1])+Math.abs(P[k+2]-A[k+2])}
  c.quieto=mov<.012&&pego?.c!==c?c.quieto+h:0}
 function mirar(o1,f,dir){o1.updateWorldMatrix(true,false);f.updateWorldMatrix(true,false);f.getWorldPosition(b).sub(o1.getWorldPosition(a)).normalize();q.setFromUnitVectors(b,dir.normalize()).multiply(o1.getWorldQuaternion(qp));o1.quaternion.copy(o1.parent.getWorldQuaternion(qp).invert().multiply(q))}
 function vestir(c){const{P,bacia}=c,giro=base(P).multiply(c.B0);c.g.updateMatrixWorld(true);
  bacia.position.copy(bacia.parent.worldToLocal(c.off.clone().applyQuaternion(giro).add(a.fromArray(P,0))));
  bacia.quaternion.copy(bacia.parent.getWorldQuaternion(qp).invert().multiply(giro.multiply(c.Q0)));
  for(const[x,f,i,j]of c.seg)mirar(x,f,d.fromArray(P,j*3).sub(o.fromArray(P,i*3)))}
 // quem encosta empurra
 function empurrar(c,p){const{P}=c;for(let i=0;i<N;i++){const k=i*3,dx=P[k]-p[0],dz=P[k+2]-p[2],r=Math.hypot(dx,dz);if(r<.17&&r>1e-4&&P[k+1]>p[1]-.1&&P[k+1]<p[1]+.5){const f=(.17-r)/r*.5;P[k]+=dx*f;P[k+2]+=dz*f;c.quieto=0}}}
 const cx=new Float32Array(6);
 function passo(dt,vivos,ver){resto=Math.min(.05,resto+dt);const h=1/60;let n=0;while(resto>=h){resto-=h;n++}
  for(let i=corpos.length-1;i>=0;i--){const c=corpos[i];if((c.idade+=dt)>10){remover(c);continue}
   const P=c.P;cx[0]=P[0]-.7;cx[1]=P[1]-.3;cx[2]=P[2]-.7;cx[3]=P[0]+.7;cx[4]=P[1]+.7;cx[5]=P[2]+.7;
   c.g.visible=!ver||ver(cx);
   for(const p of vivos)empurrar(c,p);
   if(c.quieto>1||!n)continue;for(let k=0;k<n;k++)passoFixo(c,h);if(c.g.visible)vestir(c)}
  for(let i=0;i<corpos.length;i++)for(let j=i+1;j<corpos.length;j++)separar(corpos[i],corpos[j])}
 function separar(a_,b_){const P=a_.P,S=b_.P;if(Math.hypot(P[0]-S[0],P[2]-S[2])>1)return;for(let i=0;i<N*3;i+=3)for(let j=0;j<N*3;j+=3){const x=P[i]-S[j],y=P[i+1]-S[j+1],z=P[i+2]-S[j+2],l=x*x+y*y+z*z;if(l<.0081&&l>1e-8){const r=Math.sqrt(l),f=(.09-r)/r*.25;P[i]+=x*f;P[i+1]+=y*f;P[i+2]+=z*f;S[j]-=x*f;S[j+1]-=y*f;S[j+2]-=z*f;a_.quieto=b_.quieto=0}}}
 function maisPerto(x,z){let r=null,m=.7;for(const c of corpos)for(let i=0;i<N;i++){const l=Math.hypot(c.P[i*3]-x,c.P[i*3+2]-z);if(l<m){m=l;r={c,i}}}return r}
 function arrastar(on,x,y,z,yaw){if(!on){pego=null;return}pego??=maisPerto(x,z);if(!pego)return;pego.x=x-Math.sin(yaw)*.35;pego.y=y+.3;pego.z=z-Math.cos(yaw)*.35;pego.c.quieto=0;pego.c.idade=Math.min(pego.c.idade,15)}
 // explosão: joga para longe os corpos próximos
 function explodir(x,y,z,r){for(const c of corpos){for(let i=0;i<N;i++){const k=i*3,dx=c.P[k]-x,dy=c.P[k+1]-y,dz=c.P[k+2]-z,l=Math.hypot(dx,dy,dz)||.01;if(l>r)continue;const q=1-l/r,f=q*.08/l;c.A[k]-=dx*f;c.A[k+1]-=dy*f+q*.03;c.A[k+2]-=dz*f}c.quieto=0}}
 return{explodir,morrer,chutar,remover,passo,arrastar,perto:(x,z)=>!!pego||!!maisPerto(x,z),limpar(){[...corpos].forEach(remover)}}}
