import {criarPernas} from './pernas.js';
import {vestir} from './visual.js';
import {ALTURA} from './config.js';
import * as THREE from 'three';
import {vec3,normalView,positionViewDirection,materialColor,dot,pow,float,normalize} from 'three/tsl';
// brilho do sol no metal, contorno frio do céu e um leve preenchimento
const borda=pow(float(1).sub(dot(normalView,positionViewDirection).clamp(0,1)),3),foco=pow(dot(normalView,normalize(vec3(.4,.8,.45))).clamp(0,1),14);
const luzArma=vec3(1,.82,.55).mul(foco.mul(.15).add(borda.mul(.08))).add(vec3(.35,.5,.8).mul(borda.mul(.05))).add(materialColor.rgb.mul(.08));
import {clone} from 'three/addons/utils/SkeletonUtils.js';
export const ARMAS=[
 {nome:'Pistola',voz:['tiro_pistola',1.1,3500,180],c:0,low:'MSR',mag:15,cool:.22,dano:34,rec:1.5,som:2600},
 {nome:'Saiga',voz:['tiro_saiga',.8,1600,90],c:1,low:'MG5',mag:8,cool:.4,dano:50,rec:2,som:1500},
 {nome:'Sniper',voz:['tiro_saiga',.6,5000,60],c:2,low:'SNIPER1',mag:5,cool:1.6,dano:100,rec:3.2,som:900},
 {nome:'M-Um',voz:['tiro_saiga',1.15,2800,130],c:1,low:'MG1',mag:30,cool:0.11,dano:22,rec:2,som:1500},
 {nome:'M-Dois',voz:['tiro_saiga',.95,2200,110],c:1,low:'MG2',mag:25,cool:0.14,dano:27,rec:2.1,som:1500},
 {nome:'Compacta',voz:['tiro_pistola',1.45,4500,220],c:1,low:'MG3',mag:35,cool:0.09,dano:19,rec:2.3,som:1500},
 {nome:'M-Quatro',voz:['tiro_saiga',.72,1900,80],c:1,low:'MG4',mag:20,cool:0.2,dano:36,rec:1.9,som:1500},
 {nome:'Lançador',voz:['tiro_longe',.7,700,70],raio:1,c:1,low:'GL1',mag:6,cool:0.8,dano:80,rec:3,som:1500},
 {nome:'RPG',voz:['tiro_longe',.45,1000,45],raio:1,c:2,low:'RPG',mag:1,cool:1.5,dano:100,rec:3.2,som:900}];
// [comprimento, posição do punho a partir da coronha, avanço]
const FORMA={MSR:[.24,.2],MG5:[.66,.36],SNIPER1:[.62,.36,.3],MG1:[.62,.38],MG2:[.72,.34],MG3:[.52,.36],MG4:[.66,.36],GL1:[.55,.25],RPG:[.8,.45,.22]};
// onde fica a mão direita na tela, por tipo de arma
const PUNHO=[[.09,-.19,-.36],[.11,-.2,-.3],[.11,-.2,-.28]];
// z: recuo, x: cano sobe, d: volta, k: coice da câmera, t: tempo para mirar, fov: aproximação, sp: abertura da mira
// q, rx, ry, rz: pose de recarga; f: ferrolho depois do tiro
const M=(z,x,d,k,t,fov,sp,q,rx,ry,rz,f=0)=>({z,x,d,k,t,fov,sp,q,rx,ry,rz,f});
export const JEITO=[
 M(.035,.12,18,.006,.14,18,4,.6,.45,0,.25),M(.075,.17,11,.016,.22,20,11,1,.15,.25,.55),M(.08,.15,7,.022,.55,25,3,1,.2,.1,.35,1),
 M(.028,.05,20,.005,.22,28,5,1,.2,.12,.5),M(.036,.065,18,.007,.24,30,5,1.1,.25,-.1,.55),M(.022,.04,24,.004,.16,20,7,.8,.35,.2,.3),
 M(.05,.1,14,.01,.26,32,4,1,.15,.15,.7),M(.07,.16,8,.018,.3,18,9,1.4,-.45,0,.15),M(.11,.1,6,.03,.4,22,8,2.4,-.6,.3,.2)];
let pacote;
export async function arma(gl,a){
 const fonte=(await(pacote??=gl.loadAsync('modelos/armas_mapa.glb'))).scene;fonte.updateMatrixWorld(true);
 let peca;fonte.traverse(o=>{if(!peca&&o.isMesh&&o.name.startsWith(a.low))peca=o});
 // cano para -Z e topo para +Y
 const geo=peca.geometry.clone().applyMatrix4(peca.matrixWorld).applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI/2)).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI));geo.center();geo.computeBoundingBox();
 const d=geo.boundingBox.getSize(new THREE.Vector3()),[comp,punho,frente=0]=FORMA[a.low],k=comp/d.z;
 const grip=new THREE.Vector3().fromArray(PUNHO[a.c]),centro=new THREE.Vector3(0,.03+d.y*k*.18,-(.02+frente*.35+comp*(.5-punho)));
 const m=new THREE.Mesh(geo,peca.material.clone());m.scale.setScalar(k);m.position.copy(grip).add(centro);m.frustumCulled=false;m.material.emissiveNode=luzArma;Object.assign(m.material,{name:'fuzil',metalness:0,roughness:.85});
 // raio na malha: as mãos vão onde a arma realmente está
 m.updateMatrixWorld(true);const raio=new THREE.Raycaster(),P=m.position.clone();
 const toca=(z,dy)=>{raio.set(new THREE.Vector3(P.x,P.y-1,z),new THREE.Vector3(0,dy,0));const h=raio.intersectObject(m)[0];return h?h.point.y:null};
 const zg=P.z+comp*(.5-punho),yg=toca(zg,1)??grip.y-.03,pg=new THREE.Vector3(P.x,yg+.035,zg);
 const za=zg-Math.min(.22,comp*.36),apoio=a.c?new THREE.Vector3(P.x,(toca(za,1)??pg.y)+.015,za):pg.clone().add(new THREE.Vector3(-.01,-.012,0));
 // o punho fica no lugar de sempre na tela: é a arma que se ajusta à mão
 const ajuste=grip.clone().sub(pg);m.position.add(ajuste);apoio.add(ajuste);const centro2=m.position.clone().sub(grip);
 const vm=new THREE.Group(),cena=new THREE.Group();cena.add(m);vm.add(cena);
 return{vm,cena,grip,apoio,centro:centro2,c:a.c,m:JEITO[ARMAS.indexOf(a)],tf:9,e:0,sobe:0}}
// aponta o osso "o" (cujo filho é "f") na direção do ponto alvo, em coordenadas do mundo
const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion();
function mirar(o,f,dir){o.updateWorldMatrix(true,true);const a=o.getWorldPosition(v()),b=f.getWorldPosition(v());
 const r=q().setFromUnitVectors(b.sub(a).normalize(),dir.clone().normalize()),w=o.getWorldQuaternion(q()),p=o.parent.getWorldQuaternion(q());
 o.quaternion.copy(p.invert().multiply(r.multiply(w)))}
// cadeias da mão destes personagens: polegar (thumb) e os outros dedos juntos (palm -> f_middle)
const cadeia=(h,re)=>{const c=[];let o=h.children.find(x=>x.isBone&&re.test(x.name));while(o){c.push(o);o=o.children.find(x=>x.isBone)}return c};
const base_=(x,y)=>{x.normalize();y.addScaledVector(x,-y.dot(x)).normalize();return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))};
const vec=a=>V().fromArray(a);
// pulso (relativo à arma), direção dos dedos, lado do polegar e lado da palma: [esquerda, direita]
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
export const PEGA=[{pos:[-.065,-.055,.05],x:[.7,.25,-.65],y:[-.3,.2,-.9],n:[.3,.95,0]},{pos:[.042,-.015,.075],x:[-.35,-.05,-.93],y:[-.1,1,0],n:[-1,0,0]}];
// gira o pulso e fecha os dedos em volta da arma (i: 0 esquerda, 1 direita)
export function pegar(mao,i,giro){const P=PEGA[i],gira=a=>{const r=vec(a);return giro?r.applyQuaternion(giro):r};
   const pol=cadeia(mao,/thumb/i),ded=cadeia(mao,/palm|middle/i);if(pol.length<2||ded.length<2)return;
   mao.updateWorldMatrix(true,true);
   const w=o=>o.getWorldPosition(V()),atual=base_(w(ded[1]).sub(w(mao)),w(pol[1]).sub(w(ded[1])));
   const x=gira(P.x).normalize(),y=gira(P.y),n=gira(P.n);n.addScaledVector(x,-n.dot(x)).normalize();
   const r=base_(x.clone(),y.clone()).multiply(atual.invert()).multiply(mao.getWorldQuaternion(Q()));
   mao.quaternion.copy(mao.parent.getWorldQuaternion(Q()).invert().multiply(r));
   // dedos fechando em volta da arma
   const dobra=(c,k,dir)=>c[k+1]&&mirar(c[k],c[k+1],dir),mix=(a,b,c)=>x.clone().multiplyScalar(a).addScaledVector(y,b).addScaledVector(n,c);
   dobra(ded,0,mix(.97,0,.25));dobra(ded,1,mix(.3,0,.95));dobra(pol,0,mix(.6,.55,.45));dobra(pol,1,mix(.85,0,.5))}
const OSSOS={braco:[/L_UpperArm|arm_upper_L_\d/i,/R_UpperArm|arm_upper_R_\d/i],ante:[/L_Forearm|arm_lower_L_\d/i,/R_Forearm|arm_lower_R_\d/i],mao:[/L_Hand|^hand_L/i,/R_Hand|^hand_R/i],coxa:[/L_Thigh|leg_upper_L/i,/R_Thigh|leg_upper_R/i],canela:[/L_Calf|leg_lower_L/i,/R_Calf|leg_lower_R/i]};
const acha=(c,re)=>{let r;c.traverse(o=>{if(!r&&o.isBone&&re.test(o.name))r=o});return r};
export const MODELOS=['poe','finn','rey'];
export async function base(gl,n){const s=(await gl.loadAsync(`modelos/${n}.glb`)).scene;s.rotation.y=Math.PI;s.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(s,true),cab=acha(s,/head/i),k=cab?1.57/(cab.getWorldPosition(v()).y-b.min.y):1.75/(b.max.y-b.min.y),c=b.getCenter(v());
 s.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.metalness=0;o.material.roughness=.9}});
 const g=new THREE.Group();g.add(s);g.scale.setScalar(k);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);const h=new THREE.Group();h.add(g);return h}
export const NOMES=['Poe','Finn','Rey'];
// onde a mão direita segura cada arma, no espaço do personagem (1,75 m, olhando para -Z)
const PEGADA=[[.07,1.36,-.37],[.15,1.23,-.25],[.15,1.27,-.25]];
// trajetória das mãos para os personagens em 3ª pessoa: [direita (relativa ao punho), esquerda]
export function maos(A){
 const L=A.apoio.clone().sub(A.grip).toArray(),P=Math.PI*2,sino=(t,a,b,c,d)=>THREE.MathUtils.smoothstep(t,a,b)*(1-THREE.MathUtils.smoothstep(t,c,d));
 // cada quadro: posição da mão direita, ajuste da mão esquerda e giro da arma [x sobe o cano, y vira, z deita]
 const faz=(dur,n,fn)=>({dur,f:Array.from({length:n},(_,i)=>{const[r,l=[0,0,0],g=[0,0,0]]=fn(i/(n-1)),giro=new THREE.Quaternion().setFromEuler(new THREE.Euler(...g,'YXZ')),dir=v().fromArray(r);
  return[dir,v().fromArray(L).applyQuaternion(giro).add(dir).add(v().fromArray(l)),giro]})});
 return{base:v(),
  parado:faz(2.6,17,t=>[[0,Math.sin(t*P)*.007,0],[0,0,0],[Math.sin(t*P)*.02-.03,.04,0]]),
  andar:faz(.9,19,t=>[[Math.sin(t*P)*.014,Math.abs(Math.sin(t*P))*.022-.015,0],[0,0,0],[-.05+Math.sin(t*P*2)*.03,.08+Math.sin(t*P)*.04,0]]),
  // corrida: arma cruzada no peito, cano para baixo, balançando com as passadas
  correr:faz(.58,19,t=>[[Math.sin(t*P)*.05-.05,Math.abs(Math.sin(t*P))*.06-.1,.03+Math.sin(t*P)*.04],[0,0,0],[-.42+Math.sin(t*P*2)*.08,.7+Math.sin(t*P)*.14,.15]]),
  fogo:faz(.2,11,t=>{const k=Math.sin(Math.min(1,t*3)*Math.PI/2)*(1-t)**2;return[[0,k*.03,k*.1],[0,0,0],[k*.22,k*.03,0]]}),
  recarga:faz(1.5,37,t=>{const e=sino(t,0,.18,.8,1),m=sino(t,.2,.42,.52,.74),bate=sino(t,.72,.77,.79,.86);return[[-.04*e,-.04*e,.04*e+.03*bate],[.02*m,-.26*m,.16*m],[.38*e-.1*bate,.3*e,.6*e]]})}}
// cinemática inversa de dois ossos: ombro -> cotovelo -> mão no alvo
function alcancar(braco,ante,mao,alvo,polo){
 braco.updateWorldMatrix(true,true);
 const S=braco.getWorldPosition(v()),E=ante.getWorldPosition(v()),H=mao.getWorldPosition(v()),a=S.distanceTo(E),b=E.distanceTo(H);
 const dir=alvo.clone().sub(S),d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,dir.length()));dir.normalize();
 const x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x)),p=polo.clone().addScaledVector(dir,-polo.dot(dir)).normalize();
 const cot=S.clone().addScaledVector(dir,x).addScaledVector(p,h);
 mirar(braco,ante,cot.clone().sub(S));mirar(ante,mao,S.addScaledVector(dir,d).sub(cot))}
// grava as animações dos braços (uma vez por personagem+arma); no jogo o custo é só o do mixer
function gravar(g,O,rest,w,M,centro){
 const dedos=[];for(const h of O.mao)h.traverse(o=>{if(o.isBone)dedos.push(o)});
 const bones=[...O.braco,...O.ante,...dedos],r0=bones.map((o,i)=>i<4?rest[i].clone():o.quaternion.clone()),clips={},grip=v().fromArray(PEGADA[ARMAS[w].c]);
 for(const k of['parado','andar','correr','fogo','recarga']){const{dur,f}=M[k],T=[],Q=bones.map(()=>[]),G=[],GQ=[];
  f.forEach(([r,l,giro],n)=>{T.push(dur*n/(f.length-1));bones.forEach((o,i)=>o.quaternion.copy(r0[i]));
   const tr=r.clone().sub(M.base).add(grip),tl=l.clone().sub(M.base).add(grip);
   [tl,tr].forEach((alvo,i)=>{alcancar(O.braco[i],O.ante[i],O.mao[i],v().fromArray(PEGA[i].pos).applyQuaternion(giro).add(alvo),v().set(i?1.1:-1,-1,i?.45:.1));pegar(O.mao[i],i,giro)});
   bones.forEach((o,i)=>o.quaternion.toArray(Q[i],n*4));
   centro.clone().applyQuaternion(giro).add(tr).toArray(G,n*3);giro.toArray(GQ,n*4)});
  clips[k]=new THREE.AnimationClip(k,dur,[...bones.map((o,i)=>new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',T,Q[i])),new THREE.VectorKeyframeTrack('arma'+w+'.position',T,G),new THREE.QuaternionKeyframeTrack('arma'+w+'.quaternion',T,GQ)])}
 bones.forEach((o,i)=>o.quaternion.copy(r0[i]));return clips}
const cache=new Map();
// cópia do personagem segurando as três armas, com braços animados e pernas que andam
export function personagem(molde,id,fuzis,dados,recargas,visual){
 const g=new THREE.Group(),m=clone(molde);if(visual!==undefined)vestir(m,visual);g.add(m);g.updateMatrixWorld(true);
 const O={};for(const k in OSSOS)O[k]=OSSOS[k].map(re=>acha(m,re));
 // frente: o personagem deve olhar para -Z (braço esquerdo em -X)
 if(O.braco[0]&&O.braco[0].getWorldPosition(v()).x>0){m.rotation.y=Math.PI;g.updateMatrixWorld(true)}
 const rest=[...O.braco,...O.ante].map(o=>o.quaternion.clone());
 const armas=fuzis.map((f,w)=>{const a=f.g.clone();a.name='arma'+w;a.visible=false;g.add(a);return a});
 const acoes=fuzis.map((f,w)=>{const k=id+':'+w;if(!cache.has(k))cache.set(k,gravar(g,O,rest,w,dados[w],f.c));return cache.get(k)});
 const mixer=new THREE.AnimationMixer(g),A=acoes.map(c=>Object.fromEntries(Object.entries(c).map(([k,c])=>[k,mixer.clipAction(c)])));
 for(const a of A)for(const k of['fogo','recarga']){a[k].setLoop(THREE.LoopOnce);a[k].clampWhenFinished=true}
 let arma=-1,atual='parado',rl=0,atira=0,passos=0;const peso={};
 const raiz=new THREE.Group();raiz.add(g);raiz.scale.setScalar(ALTURA);raiz.visible=false;
 const andar=criarPernas(g,O.coxa);
 return{g:raiz,andar,
  anima(dt,w,movendo,tiro,recarga){
   const a=A[w];
   if(w!==arma){mixer.stopAllAction();armas.forEach((o,i)=>o.visible=i===w);arma=w;atual='parado';for(const k in a){peso[k]=k==='parado'?1:0;a[k].reset().play().setEffectiveWeight(peso[k])}}
   const novo=recarga&&!rl?'recarga':tiro&&!recarga&&(atual!=='fogo'||!a.fogo.isRunning())?'fogo':null;rl=recarga;atira=tiro?.5:atira-dt;
   // a rede atualiza em pulsos: segura o "andando" para não ficar alternando
   passos=movendo?.2:passos-dt;
   if(novo){atual=novo;a[novo].reset().play();if(novo==='recarga')a[novo].setDuration(recargas[w])}
   else if(!((atual==='fogo'||atual==='recarga')&&a[atual].isRunning()))atual=passos>0&&atira<=0?(andar.correndo?'correr':'andar'):'parado';
   // pesos sempre somam 1: troca suave, sem piscar para a pose de braços abertos
   let soma=0;const f=Math.min(1,dt*(atual==='fogo'?30:12));for(const k in a)soma+=peso[k]+=((k===atual?1:0)-peso[k])*f;
   for(const k in a)a[k].setEffectiveWeight(peso[k]/soma);
   mixer.update(dt)}}}
// malha da arma (sem braços) para os personagens segurarem
export function fuzilDe(A){const g=A.cena.clone(true);g.children.forEach(m=>m.position.set(0,0,0));const h=new THREE.Group();h.add(g);return{g:h,c:A.centro.clone()}}
