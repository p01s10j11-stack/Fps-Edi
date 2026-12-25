// variações dos personagens: cor + acessórios presos à cabeça
import * as THREE from 'three';
export const BASES=['Poe','Finn','Rey'];
export const ESTILOS=[['Clássico',0xffffff],['Comando',0xa9c48c,'capacete'],['Ninja',0x565a68,'faixa'],['Pirata',0xffb9a0,'chapeu'],['Astronauta',0xdfeaff,'bolha'],['Realeza',0xffdc80,'coroa'],['Punk',0xd3a8ff,'moicano'],['Festeiro',0x9fd8ff,'cone']];
export const total=BASES.length*ESTILOS.length;
export const separar=v=>({base:v%3,estilo:Math.floor(v/3)%ESTILOS.length});
// roupas vivas: casaco, camisa, calça, cabelo, detalhe (a pele continua a do modelo)
const ROUPAS=[[0xff2d3f,0xfff1c9,0x1f4fd8,0x3a2014,0xffd21f],[0x00b894,0xffe066,0x2d3561,0x151515,0xff6b35],[0x7b2ff7,0x00e5ff,0x1b1b3a,0xf5f5f5,0xff2e93],[0xff7a00,0x14213d,0x8a1c2b,0x0d0a09,0x39ff88],[0xf4f7ff,0x2f80ff,0xdfe6f5,0x5a3a22,0xff3b30],[0xffc300,0x9b1d64,0x4a148c,0x2b1a10,0x00c2a8],[0xff2e93,0x222831,0x00a8cc,0xb6ff00,0xffffff],[0x2ecc40,0xff5e5b,0x6b3fa0,0x40241a,0xffed66]];
const PAPEL={'Material.014':0,'Material.016':1,'Material.015':2,'Material.017':3,'Material.018':4,'Material.009':0,'Material.011':1,'Material.010':2,'Material.008':3,'Material.012':4,'Material.002':0,'Material.001':1,'Material.003':2,'Material.004':3,'Point.001':3,'Material.006':4};
export function tingir(obj,v){const r=ROUPAS[separar(v).estilo];obj.traverse(o=>{if(!o.isSkinnedMesh)return;o.userData.mat??=o.material;const m=o.material=o.userData.mat.clone(),i=PAPEL[m.name];if(i!==undefined)m.color.set(r[i]).offsetHSL(0,-.25,-.05);m.flatShading=true})}
const peca=(g,geo,cor,y=0,extra)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:cor,...extra}));m.position.y=y;m.castShadow=true;g.add(m);return m};
const FAZ={
 capacete:(g,r)=>{peca(g,new THREE.SphereGeometry(r*1.12,16,8,0,6.29,0,1.45),0x4d5e32,r*.15);peca(g,new THREE.TorusGeometry(r*1.12,r*.09,6,20),0x2c361d,r*.3).rotation.x=1.571},
 faixa:(g,r)=>{peca(g,new THREE.CylinderGeometry(r*1.03,r*1.03,r*.32,18,1,true),0xd92b1c,r*.35,{side:THREE.DoubleSide});peca(g,new THREE.BoxGeometry(r*.25,r*.18,r*.9),0xd92b1c,r*.25).position.z=r*1.3},
 chapeu:(g,r)=>{peca(g,new THREE.CylinderGeometry(r*1.5,r*1.5,r*.14,18),0x17120f,r*.7);peca(g,new THREE.CylinderGeometry(r*.75,r*.95,r*.8,14),0x17120f,r*1.15);peca(g,new THREE.CylinderGeometry(r*.97,r*.97,r*.2,14),0xff7a00,r*.85)},
 bolha:(g,r)=>{peca(g,new THREE.SphereGeometry(r*1.35,20,14),0x9fe4ff,0,{transparent:true,opacity:.28,depthWrite:false});peca(g,new THREE.TorusGeometry(r*.95,r*.14,8,20),0xe8edf2,-r*.95).rotation.x=1.571},
 coroa:(g,r)=>{peca(g,new THREE.CylinderGeometry(r*.8,r*.7,r*.4,14,1,true),0xffc21a,r*1.05,{side:THREE.DoubleSide});for(let i=0;i<6;i++){const p=peca(g,new THREE.ConeGeometry(r*.18,r*.45,6),0xffc21a,r*1.45);p.position.x=Math.cos(i*1.047)*r*.75;p.position.z=Math.sin(i*1.047)*r*.75}},
 moicano:(g,r)=>{for(let i=0;i<6;i++){const a=-1+i*.45,p=peca(g,new THREE.ConeGeometry(r*.2,r*.75,6),0xff2e93,Math.cos(a)*r*1.15);p.position.z=Math.sin(a)*r*1.05;p.rotation.x=a}},
 cone:(g,r)=>{peca(g,new THREE.ConeGeometry(r*.6,r*1.5,14),0xff7a00,r*1.6);peca(g,new THREE.SphereGeometry(r*.2,8,6),0x17120f,r*2.4)}};
// modelo: personagem em escala real (1,75 m), ainda na origem
export function vestir(modelo,v){tingir(modelo,v);const tipo=ESTILOS[separar(v).estilo][2];if(!tipo)return;
 modelo.updateMatrixWorld(true);let cab;modelo.traverse(o=>{if(!cab&&o.isBone&&/head/i.test(o.name))cab=o});if(!cab)return;
 const p=cab.getWorldPosition(new THREE.Vector3()),topo=new THREE.Box3().setFromObject(modelo,true).max.y,r=Math.max(.11,Math.min(.24,(topo-p.y)*.52));
 const g=new THREE.Group();FAZ[tipo](g,r);g.position.set(p.x,p.y+r*.8,p.z);modelo.add(g);modelo.updateMatrixWorld(true);cab.attach(g)}

// tom de pele e cor da roupa do seu personagem
const PELES=[['Original',null],['Clara',0xf1c9a5],['Morena clara',0xd89c70],['Morena',0xa86b43],['Escura',0x6b3f26],['Retinta',0x3b2216]];
const CORES=[['Do estilo',null],['Vermelho',0xc81e2c],['Azul',0x1f4fd8],['Verde',0x1f8a4c],['Preto',0x1a1a1f],['Branco',0xe8e8ee],['Roxo',0x6b2fb3],['Amarelo',0xe8b400]];
const ler=k=>{try{return +localStorage.getItem(k)||0}catch{return 0}};
let meuObj=null,meuV=0;
export function aparencia(obj,v){meuObj=obj;meuV=v;tingir(obj,v);const p=PELES[ler('pele')]?.[1],c=CORES[ler('roupa')]?.[1];
 obj.traverse(o=>{if(!o.isSkinnedMesh)return;const n=o.userData.mat.name;if(p!=null&&['Material.013','Material','Material.007'].includes(n))o.material.color.set(p);if(c!=null&&PAPEL[n]===0)o.material.color.set(c)})}
for(const[k,nome,lista]of[['pele','Tom de pele',PELES],['roupa','Cor da roupa',CORES]]){
 document.querySelector('.painel.op')?.insertAdjacentHTML('beforeend',`<label>${nome}<select id="${k}">${lista.map((x,i)=>`<option value="${i}">${x[0]}</option>`).join('')}</select></label>`);
 const e=document.getElementById(k);if(e){e.value=ler(k);e.onchange=()=>{try{localStorage.setItem(k,e.value)}catch{}if(meuObj)aparencia(meuObj,meuV)}}}
