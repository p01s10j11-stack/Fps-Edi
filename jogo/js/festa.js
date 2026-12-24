// trilha trap, pódio, nomes e ambiente
import * as THREE from 'three';
const DROP=24; // segundo em que o trap2 explode: tem de cair junto com o fim da partida
const FAIXAS={trap1:{bpm:117.5,fase:.28},trap2:{bpm:86.15,fase:DROP%(60/86.15)}};
export function criarTrilha(){return{ligar(){},passo:()=>0,abaixa(){}}}
export function criarPodio(){
 const d=el('position:fixed;inset:0;z-index:8;display:none;align-items:flex-end;justify-content:center;gap:10px;padding-bottom:18vh;background:#000a;pointer-events:none;color:#fff;font:600 18px system-ui;text-align:center');
 return{mostra(rank){if(d.style.display==='flex')return;d.replaceChildren();
   for(const i of[1,0,2]){const r=rank[i];if(!r)continue;const b=el(`position:relative;width:28vw;max-width:180px;height:${[220,160,120][i]}px;background:${['#d9a520','#9aa4ad','#a5673f'][i]};border-radius:8px 8px 0 0;padding:10px 4px;overflow:hidden`,d);
    b.innerText=`${i+1}º\n${r[0]}\n${r[1]} abates`;b.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:600,delay:[500,200,0][i],fill:'backwards',easing:'cubic-bezier(.2,1.4,.4,1)'})}
   d.style.display='flex'},
  some(){d.style.display='none'}}}
// nome sobre a cabeça: só aparece com linha de visão, para não denunciar quem está escondido
export function criarNomes(){
 const L=Array.from({length:8},()=>el('position:fixed;left:0;top:0;z-index:3;display:none;pointer-events:none;color:#fff;font:600 13px system-ui;text-shadow:0 1px 3px #000;white-space:nowrap'));
 const p=new THREE.Vector3(),d=new THREE.Vector3();
 return{esconde(){for(const e of L)e.style.display='none'},
  mostra(i,nome,e,cam,parede){p.set(e[0],e[1]+1.08,e[2]);d.copy(p).sub(cam.position);const n=d.length();
   if(e[4]<=0||n>16)return;p.project(cam);if(p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return;if(parede&&parede(cam.position,d.divideScalar(n),n)<n-.05)return;
   const l=L[i];l.textContent=nome;l.style.display='block';l.style.transform=`translate(${(p.x+1)*innerWidth/2}px,${(1-p.y)*innerHeight/2}px) translate(-50%,-100%)`}}}
export function criarAmbiente(scene){
 const N=160,a=new Float32Array(N*3).map(()=>Math.random()*6-3),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const m=new THREE.PointsMaterial({color:0xffe6c0,size:1,transparent:true,opacity:.5,depthWrite:false}),pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
 const cima=new THREE.Vector3(0,1,0),o=new THREE.Vector3();let dentro=0,alvo=0,espera=0;
 return(dt,cam,parede)=>{if((espera-=dt)<0&&parede){espera=.3;alvo=parede(o.copy(cam.position),cima,6)<6?1:0}
  dentro+=(alvo-dentro)*Math.min(1,dt*3);const vento=(1-dentro)*1.6;
  for(let i=0;i<N*3;i+=3){a[i]+=dt*(vento+.03);a[i+1]-=dt*.05;for(let k=0;k<3;k++){const c=cam.position.getComponent(k);a[i+k]=c+((a[i+k]-c+3)%6+6)%6-3}}
  g.attributes.position.needsUpdate=true;m.color.setHex(dentro>.5?0xffc98a:0xdfefff);return dentro}}
function el(css,pai=document.body){const e=document.createElement('div');e.style.cssText=css;pai.append(e);return e}
