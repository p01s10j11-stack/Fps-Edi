import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// eye: onde fica o olho do jogador dentro do arquivo de cada arma
export const ARMAS=[
 {nome:'Pistola',arq:'fps_pistol_animations',eye:[0,.216,0],s:1,mag:15,cool:.22,dano:34,rec:1.5,fogo:/Fire/,recarga:/Reload_easy/,som:2600},
 {nome:'Saiga',arq:'fps_saiga_animations',eye:[0,.473,0],s:.62,mag:8,cool:.4,dano:50,rec:2,fogo:/Fire/,recarga:/Reload_Fast/,som:1500},
 {nome:'Sniper',arq:'fps_animations_sniper_rifle',eye:[0,.23,0],s:1,mag:5,cool:1.6,dano:100,rec:3.2,fogo:/Shot_nosight/,recarga:/Reload$/,som:900}];
export async function arma(gl,a){
 const g=await gl.loadAsync(`modelos/${a.arq}.glb`),P=g.parser,espera=[];
 g.scene.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const m=o.material,i=P.associations.get(m)?.materials;
  const t=P.json.materials[i]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
  if(t)espera.push(P.getDependency('texture',t.index).then(x=>{x.colorSpace=THREE.SRGBColorSpace;m.map=x;m.color.set(0xffffff);m.needsUpdate=true}));
  m.metalness=0;m.roughness=.85;m.envMapIntensity=0});
 await Promise.all(espera);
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
export const MODELOS=['cod_black_ops_2_fbi_gmod','call_of_duty_ghosts_keegan_gmod','ctm_fbi_variantd_v2_-_csgo_karakteri'];
export async function base(gl,n){const s=(await gl.loadAsync(`modelos/${n}.glb`)).scene;s.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(s,true),k=1.75/(b.max.y-b.min.y),c=b.getCenter(v());
 s.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.metalness=0;o.material.roughness=.9}});
 const g=new THREE.Group();g.add(s);g.scale.setScalar(k);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);const h=new THREE.Group();h.add(g);return h}
// cópia do personagem com os braços posados segurando a arma e pernas que andam
export function personagem(molde,fuzil){
 const g=new THREE.Group(),m=clone(molde);g.add(m);g.updateMatrixWorld(true);
 const O={};for(const k in OSSOS)O[k]=OSSOS[k].map(re=>acha(m,re));
 // frente: o personagem deve olhar para -Z (braço esquerdo em -X)
 if(O.braco[0]&&O.braco[0].getWorldPosition(v()).x>0){m.rotation.y=Math.PI;g.updateMatrixWorld(true)}
 [[[-.25,-.55,-.8],[.55,.05,-.85]],[[.35,-.8,-.2],[-.45,.1,-.9]]].forEach(([d1,d2],i)=>{if(!O.braco[i]||!O.ante[i]||!O.mao[i])return;mirar(O.braco[i],O.ante[i],v().fromArray(d1));mirar(O.ante[i],O.mao[i],v().fromArray(d2))});
 if(fuzil){const f=fuzil.clone();f.position.set(.08,1.28,-.32);g.add(f)}
 const coxas=O.coxa.filter(Boolean),rest=coxas.map(o=>o.quaternion.clone()),eixo=coxas.map(o=>v().set(1,0,0).applyQuaternion(o.parent.getWorldQuaternion(q()).invert()));
 return{g,andar:w=>coxas.forEach((o,j)=>o.quaternion.setFromAxisAngle(eixo[j],Math.sin(w+j*Math.PI)*.55).multiply(rest[j]))}}
// malha parada da arma (sem os braços) para os personagens segurarem
export function fuzilDe(A){A.acts.parado.play();A.mixer.update(.1);A.vm.updateMatrixWorld(true);const g=new THREE.Group(),p=v();
 A.cena.traverse(o=>{if(!o.isMesh||/arm|hand|glove|skin|sleeve/i.test(o.material.name))return;const geo=o.geometry.clone(),at=geo.attributes.position,out=new Float32Array(at.count*3);if(o.isSkinnedMesh)o.skeleton.update();
  for(let i=0;i<at.count;i++){o.getVertexPosition(i,p);p.applyMatrix4(o.matrixWorld).toArray(out,i*3)}geo.setAttribute('position',new THREE.BufferAttribute(out,3));geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeVertexNormals();g.add(new THREE.Mesh(geo,o.material))});
 const b=new THREE.Box3().setFromObject(g),c=b.getCenter(v());g.children.forEach(m=>m.geometry.translate(-c.x,-c.y,-c.z));const h=new THREE.Group();h.add(g);return h}
