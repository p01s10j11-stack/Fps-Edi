import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const N=8,fotos=[];
const virar=t=>{t.repeat.y=-1;t.offset.y=1};
// fotos dos personagens em 8 ângulos, refeitas a cada carregamento (modelo novo = foto nova)
export const impostores={
 gerar(R,avatares){const cena=new THREE.Scene(),cam=new THREE.OrthographicCamera(-.35,.35,.95,-.05,.1,10),cor=R.getClearColor(new THREE.Color()),alfa=R.getClearAlpha();
  const sol=new THREE.DirectionalLight(0xffe2b8,1.3);sol.position.set(3,5,2);cena.add(new THREE.HemisphereLight(0xdfeaff,0x6a5a48,1.5),sol);R.setClearColor(0,0);
  avatares.forEach((a,c)=>{const pai=a.g.parent;cena.add(a.g);a.g.visible=true;a.anima(.01,1,false,0,0);fotos[c]=[];
   for(let i=0;i<N;i++){const t=i/N*Math.PI*2,rt=new THREE.RenderTarget(128,192);cam.position.set(Math.sin(t)*3,0,Math.cos(t)*3);cam.lookAt(0,0,0);R.setRenderTarget(rt);R.render(cena,cam);virar(rt.texture);
    fotos[c][i]=new THREE.SpriteMaterial({map:rt.texture,alphaTest:.5,transparent:false})}
   sombras[c]=[];const ry=a.g.rotation.y;
   for(let i=0;i<N;i++){a.g.rotation.y=i/N*Math.PI*2;const rt=new THREE.RenderTarget(128,128);R.setRenderTarget(rt);R.render(cena,olhoSol);virar(rt.texture);
    sombras[c][i]=new THREE.MeshBasicMaterial({map:rt.texture,color:0,transparent:true,opacity:.45,alphaTest:.05,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})}
   a.g.rotation.y=ry;pai.add(a.g);a.g.visible=false});
  R.setRenderTarget(null);R.setClearColor(cor,alfa)},
 sprite(cena){const s=new THREE.Sprite();s.center.set(.5,.05);s.scale.set(.7,1,1);s.visible=false;cena.add(s);return s},
 mostrar(s,c,e,olho){if(!fotos[c])return;const t=Math.atan2(olho.x-e[0],olho.z-e[2])-e[3];s.material=fotos[c][((Math.round(t/(Math.PI*2)*N)%N)+N)%N];s.position.set(e[0],e[1],e[2]);s.visible=true}};
// sombra: silhueta vista do sol, calculada uma vez e deitada no chão (mesmo SOL_DIR do bake)
const SOL=new THREE.Vector3(.54,.73,.42).normalize(),H=.62,sombras=[];
const olhoSol=new THREE.OrthographicCamera(-H,H,H,-H,.1,10);olhoSol.position.copy(SOL).multiplyScalar(3);olhoSol.position.y+=.45;olhoSol.lookAt(0,.45,0);olhoSol.updateMatrixWorld();
const chao=new THREE.PlaneGeometry(1,1);{const p=chao.attributes.position,uv=chao.attributes.uv,r=new THREE.Vector3().setFromMatrixColumn(olhoSol.matrixWorld,0),u=new THREE.Vector3().setFromMatrixColumn(olhoSol.matrixWorld,1),v=new THREE.Vector3();
 for(let i=0;i<4;i++){v.set(0,.45,0).addScaledVector(r,(uv.getX(i)*2-1)*H).addScaledVector(u,(uv.getY(i)*2-1)*H);v.addScaledVector(SOL,-v.y/SOL.y);p.setXYZ(i,v.x,.02,v.z)}chao.computeBoundingSphere()}
export const sombra=cena=>{const m=new THREE.Mesh(chao);m.visible=false;cena.add(m);return m};
export function porSombra(m,c,e){if(!sombras[c])return;m.material=sombras[c][((Math.round(e[3]/(Math.PI*2)*N)%N)+N)%N];m.position.set(e[0],e[1],e[2]);m.visible=true}
// caixa invisível: a GPU informa se o personagem está atrás de parede
const caixa=new THREE.BoxGeometry(.6,1,.6),nada=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
export function oclusor(cena){const m=new THREE.Mesh(caixa,nada);m.occlusionTest=true;m.renderOrder=10;m.visible=false;cena.add(m);return m}
// braços do personagem escolhido seguindo as mãos da animação da arma
const RE={b:[/L_UpperArm|arm_upper_L_\d/i,/R_UpperArm|arm_upper_R_\d/i],a:[/L_Forearm|arm_lower_L_\d/i,/R_Forearm|arm_lower_R_\d/i],m:[/L_Hand|^hand_L/i,/R_Hand|^hand_R/i]};
const acha=(c,re)=>{let r;c.traverse(o=>{if(!r&&o.isBone&&re.test(o.name))r=o});return r};
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
function mirar(o,f,dir){o.updateWorldMatrix(true,false);const a=o.getWorldPosition(V()),b=f.getWorldPosition(V()),r=Q().setFromUnitVectors(b.sub(a).normalize(),dir.normalize()),w=o.getWorldQuaternion(Q());o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(r.multiply(w)))}
function ik(b,a,m,alvo,polo){b.updateWorldMatrix(true,false);const S=b.getWorldPosition(V()),E=a.getWorldPosition(V()),x=S.distanceTo(E),y=E.distanceTo(m.getWorldPosition(V()));
 const dir=alvo.clone().sub(S),d=Math.max(Math.abs(x-y)+1e-4,Math.min(x+y-1e-4,dir.length()));dir.normalize();const k=(x*x-y*y+d*d)/(2*d),p=polo.addScaledVector(dir,-polo.dot(dir)).normalize();
 const cot=S.clone().addScaledVector(dir,k).addScaledVector(p,Math.sqrt(Math.max(0,x*x-k*k)));mirar(b,a,cot.clone().sub(S));mirar(a,m,S.addScaledVector(dir,d).sub(cot))}
// copia o personagem deixando só os triângulos cujo osso principal passa no filtro
function recortar(molde,quer){const m=clone(molde);m.updateMatrixWorld(true);
 m.traverse(o=>{if(!o.isMesh)return;if(!o.isSkinnedMesh){o.visible=false;return}
  const g=o.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,I=g.index,n=I?I.count:g.attributes.position.count,fica=[];
  const ok=j=>{let k=0;for(let c=1;c<4;c++)if(sw.getComponent(j,c)>sw.getComponent(j,k))k=c;return quer(o.skeleton.bones[si.getComponent(j,k)].name)};
  for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>I?I.getX(i+k):i+k);if(t.every(ok))fica.push(...t)}
  const c=new THREE.BufferGeometry();for(const k in g.attributes)c.setAttribute(k,g.attributes[k]);c.setIndex(fica);o.geometry=c;o.visible=fica.length>0;o.frustumCulled=false});
 return m}
const BRACO=/upperarm|forearm|hand|finger|arm_upper|arm_lower|ulna|wrist/i;
const frente=(m,o)=>{if(o&&o.getWorldPosition(V()).x>0){m.rotation.y=Math.PI;m.updateMatrixWorld(true)}};
// corpo do próprio jogador (sem cabeça e sem braços), visto ao olhar para baixo
export function corpo(molde){
 const m=recortar(molde,n=>!BRACO.test(n)&&!/head|neck|eye|jaw/i.test(n));frente(m,acha(m,RE.b[0]));
 const g=new THREE.Group();g.add(m);g.scale.setScalar(.5);g.visible=false;g.updateMatrixWorld(true);
 const c=[/L_Thigh|leg_upper_L/i,/R_Thigh|leg_upper_R/i].map(r=>acha(m,r)).filter(Boolean).map(o=>[o,o.quaternion.clone(),V().set(1,0,0).applyQuaternion(o.parent.getWorldQuaternion(Q()).invert())]);
 return{g,andar:(w,f)=>c.forEach(([o,q,e],i)=>o.quaternion.setFromAxisAngle(e,Math.sin(w+i*Math.PI)*.5*f).multiply(q))}}
const ossos=o=>o.children.filter(c=>c.isBone);
// dedos na ordem polegar, indicador ... mínimo (achados pela posição: vale para qualquer esqueleto)
function dedos(h){h.updateWorldMatrix(true,true);const w=h.getWorldPosition(V()),p=c=>c[0].getWorldPosition(V());
 const l=ossos(h).filter(c=>!/weapon/i.test(c.name)&&ossos(c).length).map(c=>{const r=[c];while(ossos(r.at(-1)).length)r.push(ossos(r.at(-1))[0]);
  // CS FBI: o osso "meta" fica dentro da palma e não é junta do dedo; sem ele, indicador e médio ficam sem ponta, que é criada aqui
  if(/meta/i.test(r[0].name)){r.shift();if(r.length===3){const a=p([r[1]]),b=p([r[2]]),ponta=new THREE.Bone();ponta.position.copy(r[2].worldToLocal(b.clone().add(b.clone().sub(a).multiplyScalar(.85))));r[2].add(ponta);r.push(ponta)}}
  return r.slice(-4)}).filter(c=>c.length===4);
 if(l.length<4)return null;l.sort((a,b)=>p(a).distanceTo(w)-p(b).distanceTo(w));const t=l.shift(),tp=p(t);l.sort((a,b)=>p(a).distanceTo(tp)-p(b).distanceTo(tp));return[t,...l]}
// orientação da palma: pulso -> dedo médio, e do mínimo -> indicador
function palma(h,d){const p=o=>o.getWorldPosition(V()),x=p(d[2][0]).sub(p(h)).normalize(),y=p(d[1][0]).sub(p(d.at(-1)[0]));y.addScaledVector(x,-y.dot(x)).normalize();
 return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))}
export function bracos(molde){
 const m=recortar(molde,n=>BRACO.test(n)),O={};for(const k in RE)O[k]=RE[k].map(r=>acha(m,r));
 if([...O.b,...O.a,...O.m].some(o=>!o))return null;
 frente(m,O.b[0]);m.position.set(0,-1.52,.02);
 const D=O.m.map(dedos),rest=[];for(const o of O.b)o.traverse(b=>{if(b.isBone)rest.push([b,b.quaternion.clone(),b.position.clone()])});
 const poses=new Map(),juntas=D.map(d=>d?d.flat():[]);
 return(vm,A,cam)=>{
  if(!A.maos){A.maos=[acha(A.cena,/^Hand_L/i),acha(A.cena,/^Hand_R/i)];A.dedos=A.maos.map(dedos);A.cena.traverse(o=>{if(o.isMesh&&/arm|hand|glove|skin|sleeve/i.test(o.material.name))o.userData.braco=true})}
  A.cena.traverse(o=>{if(o.userData.braco)o.visible=false});
  if(m.parent!==vm)vm.add(m);for(const[o,q,p]of rest){o.quaternion.copy(q);o.position.copy(p)}vm.updateWorldMatrix(true,false);
  A.maos.forEach((h,i)=>{const b=O.b[i],a=O.a[i],mao=O.m[i],alvo=h.getWorldPosition(V());
   // se o braço não alcança a arma, o ombro avança
   const S=b.getWorldPosition(V()),E=a.getWorldPosition(V()),max=(S.distanceTo(E)+E.distanceTo(mao.getWorldPosition(V())))*.97,sobra=S.distanceTo(alvo)-max;
   if(sobra>0){S.lerp(alvo,sobra/(sobra+max));b.position.copy(b.parent.worldToLocal(S))}
   // mão um pouco maior, para fechar melhor na arma (as da animação original são maiores)
   mao.scale.setScalar(1.2);
   ik(b,a,mao,alvo,V().set(i?.7:-.7,-1,.2).applyQuaternion(cam.quaternion));
   const da=A.dedos[i],dc=D[i];if(!da||!dc)return;mao.updateWorldMatrix(true,false);h.updateWorldMatrix(true,false);
   const r=palma(h,da).multiply(palma(mao,dc).invert()).multiply(mao.getWorldQuaternion(Q()));
   mao.quaternion.copy(mao.parent.getWorldQuaternion(Q()).invert().multiply(r));
   // os dedos só são recalculados no tiro e na recarga; no resto do tempo a pose é reaproveitada
   const chave=A.vm.id+':'+i,mexe=A.acts.recarga.isRunning()||A.acts.fogo.isRunning(),salva=poses.get(chave);
   if(salva&&!mexe){juntas[i].forEach((o,k)=>o.quaternion.copy(salva[k]));return}
   dc.forEach((c,j)=>{const w=da[Math.min(j,da.length-1)];for(let k=0;k<3;k++)mirar(c[k],c[k+1],w[k+1].getWorldPosition(V()).sub(w[k].getWorldPosition(V())))});
   if(mexe)poses.delete(chave);else poses.set(chave,juntas[i].map(o=>o.quaternion.clone()))})}}
