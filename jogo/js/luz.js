// aplica o bake (jogo/luz) no mapa; sem bake, ou com mapa mudado, a malha fica com a luz normal
import * as THREE from 'three';
import {hashMapa} from './carrega.js';
import {corComClarao} from './clarao.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
export const dados=fetch('luz/luz.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
export async function aplicarLuz(map){
 const d=await dados;if(!d)return;
 // bake de outro mapa (novo ainda processando): não usa
 if(hashMapa&&d.mapa!==hashMapa)return console.warn('bake de outra versão do mapa, ignorado');
 try{
  const [tex,bin]=await Promise.all([new THREE.TextureLoader().loadAsync(`luz/luz.webp?v=${d.feito}`),fetch(`luz/luz.bin?v=${d.feito}`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})]);
  tex.flipY=false;tex.channel=3;tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
  const uv=new Uint16Array(bin),v=new THREE.Vector3(),f=x=>x.toFixed(1),mats=new Map();
  map.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,I=g.index,n=I?I.count:p.count;
   const ponta=i=>{v.fromBufferAttribute(p,I?I.getX(i):i).applyMatrix4(o.matrixWorld);return[f(v.x),f(v.y),f(v.z)].join(',')};
   const chave=`${n}:${ponta(0)}:${ponta(n-1)}`,m=d.malhas.find(x=>x.chave===chave);if(!m)return console.warn('sem bake:',o.name);
   const novo=I?g.toNonIndexed():g.clone();novo.setAttribute('uv3',new THREE.BufferAttribute(uv.subarray(m.ini*6,m.ini*6+n*2),2,true));o.geometry=mergeVertices(novo,1e-6);
   const a=o.material;let b=mats.get(a);
   if(!b){b=new THREE.MeshBasicNodeMaterial({name:a.name,map:a.map,color:a.color,side:a.side,alphaTest:a.alphaTest,transparent:a.transparent,opacity:a.opacity,lightMap:tex,lightMapIntensity:Math.PI*d.alcance*1.2});b.colorNode=corComClarao;mats.set(a,b)}
   o.material=b});
 }catch(e){console.warn('bake não carregado',e)}
}
