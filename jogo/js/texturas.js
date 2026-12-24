// texturas HD: arquivos soltos em jogo/texturas. Trocar um deles não exige refazer a iluminação.
import * as THREE from 'three';
const LISTA={'Material.001':'chao','CONCRETE_BLOCKS':'cimento','HouseT3.005':'paredes'};
const cache={};let vez=0;
export async function texturas(mapa,hd,aniso){
 const agora=++vez,mats=new Set();mapa.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial&&LISTA[o.material.name])mats.add(o.material)});
 for(const m of mats){const orig=m.userData.orig??=m.map;let t=orig;
  if(hd){const n=LISTA[m.name];try{t=await(cache[n]??=new THREE.TextureLoader().loadAsync(`texturas/${n}.webp`).then(x=>{const c=orig.clone();c.source=x.source;c.needsUpdate=true;return c}))}catch(e){delete cache[n];console.warn('textura HD não carregada',n,e)}}
  if(agora!==vez)return;
  if(t.anisotropy!==aniso){t.anisotropy=aniso;t.needsUpdate=true}
  if(m.map!==t){t.needsUpdate=true;m.map=t;m.needsUpdate=true}}}
