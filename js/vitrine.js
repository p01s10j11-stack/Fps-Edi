// vitrine: ver o personagem de qualquer ângulo, parado, andando, correndo ou atirando
import * as THREE from 'three';
import {criarCapa} from './capa.js';
import {BASES,ESTILOS,total,separar} from './visual.js';
export function criarVitrine(R,criar,escolhido,escolher){
 const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.05,30);cena.background=new THREE.Color(0x1b1512);
 const sol=new THREE.DirectionalLight(0xffe4bd,2.6),contra=new THREE.DirectionalLight(0xff7a00,2.2);sol.position.set(2,3,-3);contra.position.set(-2,2,3);
 const palco=new THREE.Mesh(new THREE.CylinderGeometry(.5,.56,.06,40),new THREE.MeshLambertMaterial({color:0x2b221d}));palco.position.y=-.035;
 const capa=criarCapa(cena);cena.add(sol,contra,new THREE.HemisphereLight(0xcfdcff,0x5a4030,1.5),palco);
 const feitos=new Map(),E=[0,0,0,0,true];let v=0,p=null,modo=0,aberta=false,giro=.5,alto=.2,dist=2.4,ant=0;
 const ui=document.createElement('div');ui.id='vitrine';ui.hidden=true;
 ui.innerHTML='<div id="vgiro"></div><h2 id="vnome"></h2><nav><button data-a="-1">◀</button><button data-m="0">Parado</button><button data-m="1">Andar</button><button data-m="2">Correr</button><button data-m="3">Atirar</button><button data-a="1">▶</button></nav><nav><button id="vusar">Usar este</button><button id="vsai">Voltar</button></nav>';
 document.body.append(ui);const $=s=>ui.querySelector(s);
 const mostrar=n=>{v=(n+total)%total;if(p)cena.remove(p.g);p=feitos.get(v);if(!p)feitos.set(v,p=criar(v));p.g.visible=true;p.g.position.set(0,0,0);cena.add(p.g);const s=separar(v);$('#vnome').textContent=`${BASES[s.base]} ${ESTILOS[s.estilo][0]} (${v+1}/${total})`;$('#vusar').textContent=v===escolhido()?'Em uso':'Usar este'};
 const dedos=new Map(),area=$('#vgiro');let pinca=0;
 area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);pinca=0};
 area.onpointermove=e=>{const a=dedos.get(e.pointerId);if(!a)return;if(dedos.size===1){giro-=(e.clientX-a[0])*.01;alto=Math.max(-.3,Math.min(1.3,alto+(e.clientY-a[1])*.008))}a[0]=e.clientX;a[1]=e.clientY;
  if(dedos.size===2){const[x,y]=[...dedos.values()],d=Math.hypot(x[0]-y[0],x[1]-y[1]);if(pinca)dist=Math.max(1,Math.min(4,dist*pinca/d));pinca=d}};
 area.onpointerup=area.onpointercancel=e=>{dedos.delete(e.pointerId);pinca=0};
 area.onwheel=e=>{dist=Math.max(1,Math.min(4,dist+e.deltaY*.002))};
 const quadro=t=>{if(!aberta)return;const dt=Math.min(.05,(t-ant)/1000||.016);ant=t;
  E[2]-=dt*(modo===1?1.6:modo===2?3.4:0);p.andar(E);p.anima(dt,0+1,modo===1||modo===2,modo===3&&t%500<200?1:0,0);capa.passo(dt,p.g,0);
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();const c=Math.cos(alto);cam.position.set(Math.sin(giro)*c*dist,.45+Math.sin(alto)*dist,-Math.cos(giro)*c*dist);cam.lookAt(0,.45,0);
  R.render(cena,cam);requestAnimationFrame(quadro)};
 ui.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a)mostrar(v+ +b.dataset.a);if(b.dataset.m)modo=+b.dataset.m;
  if(b.id==='vusar'){escolher(v);b.textContent='Em uso'}
  if(b.id==='vsai'){aberta=false;ui.hidden=true;document.body.classList.remove('vendo')}};
 return()=>{aberta=true;ui.hidden=false;document.body.classList.add('vendo');mostrar(escolhido());requestAnimationFrame(quadro)}}
