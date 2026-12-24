import {criarPernas} from './pernas.js';
import {ALTURA} from './config.js';
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// eye: onde fica o olho do jogador dentro do arquivo de cada arma
export const ARMAS=[
 {nome:'Pistola',voz:['tiro_pistola',1.1,3500,180],c:0,low:'MSR',arq:'fps_pistol_animations',eye:[0,.216,0],s:1,mag:15,cool:.22,dano:34,rec:1.5,fogo:/Fire/,recarga:/Reload_easy/,som:2600},
 {nome:'Saiga',voz:['tiro_saiga',.8,1600,90],c:1,low:'MG5',arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,mag:8,cool:.4,dano:50,rec:2,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'Sniper',voz:['tiro_saiga',.6,5000,60],c:2,low:'SNIPER1',arq:'fps_animations_sniper_rifle',eye:[0,.23,0],s:1,mag:5,cool:1.6,dano:100,rec:3.2,fogo:/Shot_nosight/,recarga:/Reload$/,som:900},
 {nome:'M-Um',voz:['tiro_saiga',1.15,2800,130],c:1,low:'MG1',mag:30,cool:0.11,dano:22,rec:2,arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'M-Dois',voz:['tiro_saiga',.95,2200,110],c:1,low:'MG2',mag:25,cool:0.14,dano:27,rec:2.1,arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'Compacta',voz:['tiro_pistola',1.45,4500,220],c:1,low:'MG3',mag:35,cool:0.09,dano:19,rec:2.3,arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'M-Quatro',voz:['tiro_saiga',.72,1900,80],c:1,low:'MG4',mag:20,cool:0.2,dano:36,rec:1.9,arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'Lançador',voz:['tiro_longe',.7,700,70],raio:1,c:1,low:'GL1',mag:6,cool:0.8,dano:80,rec:3,arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'RPG',voz:['tiro_longe',.45,1000,45],raio:1,c:2,low:'RPG',mag:1,cool:1.5,dano:100,rec:3.2,arq:'fps_animations_sniper_rifle',eye:[0,.23,0],s:1,fogo:/Shot_nosight/,recarga:/Reload$/,som:900}];
// troca a arma antiga pela low poly, presa ao osso principal: herda tiro, recarga e passos
let pacote;
// [comprimento na tela, posição do punho a partir da coronha]
const FORMA={MSR:[.24,.2],MG5:[.66,.36],SNIPER1:[.62,.36,.3],MG1:[.62,.38],MG2:[.72,.34],MG3:[.52,.36],MG4:[.66,.36],GL1:[.55,.25],RPG:[.8,.45,.22]};
async function lowPoly(gl,g,nome,s){
 const fonte=(await(pacote??=gl.loadAsync('modelos/armas_mapa.glb'))).scene;fonte.updateMatrixWorld(true);
 const mx=new THREE.AnimationMixer(g.scene);mx.clipAction(g.animations.find(c=>/Idle/.test(c.name))).play();mx.update(0);g.scene.updateMatrixWorld(true);
 const velhas=[],caixa=new THREE.Box3();let osso;
 g.scene.traverse(o=>{if(o.isBone&&!osso&&/^(PBody|Saiga|Body)_/.test(o.name))osso=o;if(o.isMesh&&!/arm/i.test(o.material.name)){o.skeleton?.update();velhas.push(o);caixa.union(new THREE.Box3().setFromObject(o,true))}});
 let peca;fonte.traverse(o=>{if(o.isMesh&&o.name.startsWith(nome))peca=o});
 // no pacote: cano em +Z e topo em -X; vira o topo para +Y
 const geo=peca.geometry.clone().applyMatrix4(peca.matrixWorld).applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI/2));geo.center();geo.computeBoundingBox();
 const d=geo.boundingBox.getSize(new THREE.Vector3()),[comp,punho,frente=0]=FORMA[nome],k=comp/s/d.z,mao=new THREE.Vector3();g.scene.traverse(o=>{if(o.isBone&&!mao.lengthSq()&&/^Hand_R/i.test(o.name))o.getWorldPosition(mao)});const m=new THREE.Mesh(geo,peca.material.clone());
 m.scale.setScalar(k);m.position.set(caixa.getCenter(new THREE.Vector3()).x,mao.y+.03/s+d.y*k*.18,mao.z+(.07+frente)/s+d.z*k*(.5-punho));m.material.name='fuzil';m.frustumCulled=false;m.material.metalness=0;m.material.roughness=.85;
 g.scene.add(m);m.updateMatrixWorld(true);osso.attach(m);for(const o of velhas)o.removeFromParent();mx.stopAllAction()}
const rigs={};
export async function arma(gl,a){
 const o0=await(rigs[a.arq]??=gl.loadAsync(`modelos/${a.arq}.glb`)),g={scene:clone(o0.scene),animations:o0.animations,parser:o0.parser},P=g.parser,espera=[];
 g.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const m=o.material,i=P.associations.get(m)?.materials;
  const t=P.json.materials[i]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
  if(t)espera.push(P.getDependency('texture',t.index).then(x=>{x.colorSpace=THREE.SRGBColorSpace;m.map=x;m.color.set(0xffffff);m.needsUpdate=true}));
  m.metalness=0;m.roughness=.85;m.envMapIntensity=0});
 await Promise.all(espera);
 await lowPoly(gl,g,a.low,a.s);
 const vm=new THREE.Group(),giro=new THREE.Group();giro.rotation.y=Math.PI;giro.scale.setScalar(a.s);
 g.scene.position.set(-a.eye[0],-a.eye[1],-a.eye[2]);giro.add(g.scene);vm.add(giro);
 const mixer=new THREE.AnimationMixer(g.scene),ac=re=>mixer.clipAction(g.animations.find(c=>re.test(c.name)));
 const acts={parado:ac(/Idle/),andar:ac(/Walk/),fogo:ac(a.fogo),recarga:ac(a.recarga)};
 for(const k of['fogo','recarga'])acts[k].setLoop(THREE.LoopOnce);
 return{vm,mixer,acts,cena:g.scene}}
// aponta o osso "o" (cujo filho é "f") na direção do ponto alvo, em coordenadas do mundo
const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion();
function mirar(o,f,dir){o.updateWorldMatrix(true,true);const a=o.getWorldPosition(v()),b=f.getWorldPosition(v());
 const r=q().setFromUnitVectors(b.sub(a).normalize(),dir.clone().normalize()),w=o.getWorldQuaternion(q()),p=o.parent.getWorldQuaternion(q());
 o.quaternion.copy(p.invert().multiply(r.multiply(w)))}
const OSSOS={braco:[/L_UpperArm|arm_upper_L_\d/i,/R_UpperArm|arm_upper_R_\d/i],ante:[/L_Forearm|arm_lower_L_\d/i,/R_Forearm|arm_lower_R_\d/i],mao:[/L_Hand|^hand_L/i,/R_Hand|^hand_R/i],coxa:[/L_Thigh|leg_upper_L/i,/R_Thigh|leg_upper_R/i],canela:[/L_Calf|leg_lower_L/i,/R_Calf|leg_lower_R/i]};
const acha=(c,re)=>{let r;c.traverse(o=>{if(!r&&o.isBone&&re.test(o.name))r=o});return r};
export const MODELOS=['poe','finn','rey'];
export async function base(gl,n){const s=(await gl.loadAsync(`modelos/${n}.glb`)).scene;s.rotation.y=Math.PI;s.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(s,true),cab=acha(s,/head/i),k=cab?1.57/(cab.getWorldPosition(v()).y-b.min.y):1.75/(b.max.y-b.min.y),c=b.getCenter(v());
 s.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.metalness=0;o.material.roughness=.9}});
 const g=new THREE.Group();g.add(s);g.scale.setScalar(k);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);const h=new THREE.Group();h.add(g);return h}
export const NOMES=['Poe','Finn','Rey'];
// onde a mão direita segura cada arma, no espaço do personagem (1,75 m, olhando para -Z)
const PEGADA=[[.06,1.37,-.4],[.13,1.23,-.24],[.13,1.25,-.22]];
// mede a posição das mãos em cada animação da arma em primeira pessoa
export function maos(A){
 const R=acha(A.cena,/^Hand_R/i),L=acha(A.cena,/^Hand_L/i),out={};
 const ler=(c,t)=>{A.mixer.stopAllAction();c.reset().play();A.mixer.setTime(t);A.vm.updateMatrixWorld(true);return[R.getWorldPosition(v()),L.getWorldPosition(v())]};
 for(const[k,c]of Object.entries(A.acts)){const dur=c.getClip().duration,n=Math.max(2,Math.min(48,Math.ceil(dur*16)));
  out[k]={dur,f:Array.from({length:n},(_,i)=>ler(c,dur*.999*i/(n-1)))}}
 out.base=ler(A.acts.parado,0)[0];A.mixer.stopAllAction();return out}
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
 const bones=[...O.braco,...O.ante],clips={},grip=v().fromArray(PEGADA[ARMAS[w].c]);
 for(const k of['parado','andar','fogo','recarga']){const{dur,f}=M[k],T=[],Q=bones.map(()=>[]),G=[];
  f.forEach(([r,l],n)=>{T.push(dur*n/(f.length-1));bones.forEach((o,i)=>o.quaternion.copy(rest[i]));
   const tr=r.clone().sub(M.base).add(grip),tl=l.clone().sub(M.base).add(grip);
   [tl,tr].forEach((alvo,i)=>alcancar(O.braco[i],O.ante[i],O.mao[i],alvo,v().set(i?.7:-.7,-1,.2)));
   bones.forEach((o,i)=>o.quaternion.toArray(Q[i],n*4));
   tr.add(centro).sub(M.base).toArray(G,n*3)});
  clips[k]=new THREE.AnimationClip(k,dur,[...bones.map((o,i)=>new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',T,Q[i])),new THREE.VectorKeyframeTrack('arma'+w+'.position',T,G)])}
 bones.forEach((o,i)=>o.quaternion.copy(rest[i]));return clips}
const cache=new Map(),bracos=new Map();
// mesma animação de braços em outra arma: só a posição da arma muda
function trocarArma(base,w,M,centro){const grip=v().fromArray(PEGADA[ARMAS[w].c]),out={};
 for(const[k,c]of Object.entries(base.clips)){const G=[];M[k].f.forEach(([r],n)=>r.clone().sub(M.base).add(grip).add(centro).sub(M.base).toArray(G,n*3));
  out[k]=new THREE.AnimationClip(k,c.duration,[...c.tracks.slice(0,-1),new THREE.VectorKeyframeTrack('arma'+w+'.position',c.tracks.at(-1).times,G)])}
 return out}
// cópia do personagem segurando as três armas, com braços animados e pernas que andam
export function personagem(molde,id,fuzis,dados,recargas){
 const g=new THREE.Group(),m=clone(molde);g.add(m);g.updateMatrixWorld(true);
 const O={};for(const k in OSSOS)O[k]=OSSOS[k].map(re=>acha(m,re));
 // frente: o personagem deve olhar para -Z (braço esquerdo em -X)
 if(O.braco[0]&&O.braco[0].getWorldPosition(v()).x>0){m.rotation.y=Math.PI;g.updateMatrixWorld(true)}
 const rest=[...O.braco,...O.ante].map(o=>o.quaternion.clone());
 const armas=fuzis.map((f,w)=>{const a=f.g.clone();a.name='arma'+w;a.visible=false;g.add(a);return a});
 const coxas=O.coxa.filter(Boolean),r0=coxas.map(o=>o.quaternion.clone()),eixo=coxas.map(o=>v().set(1,0,0).applyQuaternion(o.parent.getWorldQuaternion(q()).invert()));
 const acoes=fuzis.map((f,w)=>{const k=id+':'+w;if(!cache.has(k)){const b=id+':'+ARMAS[w].arq+ARMAS[w].c,pronto=bracos.get(b);
   if(pronto)cache.set(k,trocarArma(pronto,w,dados[w],f.c));else{const clips=gravar(g,O,rest,w,dados[w],f.c);bracos.set(b,{clips});cache.set(k,clips)}}return cache.get(k)});
 const mixer=new THREE.AnimationMixer(g),A=acoes.map(c=>Object.fromEntries(Object.entries(c).map(([k,c])=>[k,mixer.clipAction(c)])));
 for(const a of A){a.fogo.setLoop(THREE.LoopOnce);a.recarga.setLoop(THREE.LoopOnce)}
 let arma=-1,atual=null,rl=0,atira=0;
 const raiz=new THREE.Group();raiz.add(g);raiz.scale.setScalar(ALTURA);raiz.visible=false;
 return{g:raiz,andar:criarPernas(g,O.coxa),
  anima(dt,w,movendo,tiro,recarga){
   if(w!==arma){mixer.stopAllAction();armas.forEach((a,i)=>a.visible=i===w);arma=w;atual=null}
   const a=A[w],novo=recarga&&!rl?'recarga':tiro&&!recarga?'fogo':null;rl=recarga;atira=tiro?.8:atira-dt;
   const solta=atual===a.fogo||atual===a.recarga?!atual.isRunning():true;
   const q=novo?a[novo]:solta?a[movendo&&atira<=0?'andar':'parado']:atual;
   if(q!==atual||(novo==='fogo'&&!q.isRunning())){atual?.stop();q.reset();if(novo==='recarga')q.setDuration(recargas[w]);q.play();atual=q}
   mixer.update(dt)}}}
// malha parada da arma (sem os braços) para os personagens segurarem
export function fuzilDe(A){A.acts.parado.play();A.mixer.update(.1);A.vm.updateMatrixWorld(true);const g=new THREE.Group(),p=v();
 A.cena.traverse(o=>{if(!o.isMesh||/arm|hand|glove|skin|sleeve/i.test(o.material.name))return;const geo=o.geometry.clone(),at=geo.attributes.position,out=new Float32Array(at.count*3);if(o.isSkinnedMesh)o.skeleton.update();
  for(let i=0;i<at.count;i++){o.getVertexPosition(i,p);p.applyMatrix4(o.matrixWorld).toArray(out,i*3)}geo.setAttribute('position',new THREE.BufferAttribute(out,3));geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeVertexNormals();g.add(new THREE.Mesh(geo,o.material))});
 const c=new THREE.Box3().setFromObject(g).getCenter(v());g.children.forEach(m=>m.geometry.translate(-c.x,-c.y,-c.z));const h=new THREE.Group();h.add(g);A.mixer.stopAllAction();return{g:h,c}}
