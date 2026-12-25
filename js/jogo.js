import {aparencia} from './visual.js';
import './inicio.js';
import './pacote.js';
import {usarChao} from './pernas.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PRE} from './config.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {ARMAS,JEITO,arma,MODELOS,base,personagem,fuzilDe,maos} from './armas.js';
import {conectar,NPCS,trioNpc,ESCADA,MODOS} from './net.js';
import * as LOBBY from './lobby.js';
import {olho,suave} from './mira.js';
import {otimizar,visiveis,aparece,janela,ajuste} from './otim.js';
import {impostores,animarVm} from './extra.js';
import {criarTerceira} from './terceira.js';
import {criarExplosao,grito} from './explosao.js';
import {criarVitrine} from './vitrine.js';
import {criarSons}from './sons.js';
import {criarBots}from './bots.js';
import './atualiza.js';
import {quadro,periodo} from './ritmo.js';

import {baixa,etapa,pronto,falha} from './carrega.js';
import {criarMundo} from './mundo.js';
import {vitoria} from './vitoria.js';
import * as HUD from './hud.js';
import {clarao,ultra,corComClarao} from './clarao.js';
import {criarPodio,criarNomes} from './festa.js';
import {criarFisica} from './fisica.js';
import {criarCartuchos} from './cartuchos.js';
import {criarOpcoes} from './opcoes.js';
import {criarExtras} from './extras.js';
import {criarArsenal} from './arsenal.js';
import {montarMenu} from './menu.js';
import {criarLuz} from './luz.js';
import {criarCapa} from './capa.js';
import {criarFogo} from './fogo.js';
import {criarCeu} from './ceu.js';
import {criarBarris} from './barris.js';

let seguro=false;try{seguro=sessionStorage.getItem('carregando')==='1';sessionStorage.setItem('carregando','1')}catch{}
const S=criarSons(),podio=criarPodio(),rotulos=criarNomes();let faseM=0;
const X=criarExtras(S);
let nick='';try{nick=localStorage.getItem('nick')||''}catch{}
const inicia=()=>{try{ac??=new AudioContext();ac.resume();S.ligar(ac)}catch{}};addEventListener('pointerdown',inicia);
let yawS=0,apertou=0,miraS=0,faseS=0,bate=0,girou=0,cansaco=0,vidaS=100,recS=0;const passoS=[0,0,0,0,0,0,0,0],antes=[],fogoS=[0,0,0,0,0,0,0,0],vivoS=[];
let ac;
let passada=0,balX=0,balY=0,corre=0,ar=0;
const $=id=>document.getElementById(id);
const movel=matchMedia('(pointer:coarse)').matches;
let cfg={...PRE[movel?0:1]};try{Object.assign(cfg,JSON.parse(localStorage.getItem('gfx7')))}catch{}
if(seguro)Object.assign(cfg,{aa:0,res:65,luz:0,sombra:0,tex:1});
let apiEsc='auto';try{apiEsc=localStorage.getItem('api')||'auto'}catch{}
let gpu=false;try{if(!seguro&&!location.search.includes('webgl')&&(location.search.includes('webgpu')||apiEsc==='webgpu'||(apiEsc==='auto'&&!movel))&&!sessionStorage.getItem('semgpu')){gpu=!!await navigator.gpu?.requestAdapter();if(!gpu)sessionStorage.setItem('semgpu','1')}}catch{}
const criaR=async w=>{const r=new THREE.WebGPURenderer({antialias:!!cfg.aa,forceWebGL:w});await r.init();return r};
let R;try{R=await criaR(!gpu)}catch(e){console.warn('WebGPU falhou, usando WebGL',e);R=await criaR(true)}
const API=R.backend.isWebGPUBackend?'WebGPU':'WebGL';
R.toneMapping=THREE.ACESFilmicToneMapping;
let PMAX=cfg.res/100,escala=PMAX;R.setPixelRatio(escala);R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.02,200);cam.rotation.order='YXZ';
onresize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
const desenha=()=>{if(!document.getElementById('carga')&&!document.getElementById('menu').hidden)return;R.render(scene,cam)};let capsulas=null,mola=0,molaV=0,trauma=0,hpAntes=100;
const motor=WebAssembly.instantiateStreaming(fetch('motor/engine.wasm?v=8'));
scene.add(new THREE.HemisphereLight(0xbcd6ff,0x8a735a,1.45));

const {instance:{exports:W}}=await motor;
const F=(p,l)=>new Float32Array(W.memory.buffer,p,l);
// a memória do motor é fixa: as visões são criadas uma vez só
const ents=F(W.ents(),64),game=F(W.game(),8),linhas=Array.from({length:8},(_,i)=>ents.subarray(i*8,i*8+8));
let barris=null,mapa3d,mundo=null,luz=null;
try{MeshoptDecoder.useWorkers(Math.max(1,Math.min(4,(navigator.hardwareConcurrency||4)-1)))}catch{}
const texs=[],gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);const andamento=etapa;const lidos=new Map();gl.loadAsync=url=>lidos.get(url)??lidos.set(url,baixa(url).then(d=>gl.parseAsync(d,'modelos/'))).get(url);let ready=false,queued=false,mixer,acts={},box;
const loading=(async()=>{
 const map=andamento((await gl.loadAsync(`modelos/mapa.glb`)).scene);const S=.5;map.scale.setScalar(S);map.position.set(-8.4*S,-.8*S,4.3*S);map.traverse(o=>{const m=o.material;if(!m)return;m.side=THREE.DoubleSide;m.metalness=0;if(m.map){m.map.anisotropy=cfg.tex;texs.push(m.map)}});scene.add(map);map.updateMatrixWorld(true);const troca=new Map();map.traverse(o=>{const m=o.material;if(!m||m.isMeshBasicMaterial)return;let n=troca.get(m);
  if(!n){n=new THREE.MeshBasicNodeMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,vertexColors:m.vertexColors});n.colorNode=luz.cor(corComClarao);troca.set(m,n)}o.material=n});map.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false});
 const T=F(W.tris(),2600000),v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],e=new THREE.Triangle();let n=0;
 map.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:p.count;for(let i=0;i<N&&n<2599990;i+=3){v.forEach((q,j)=>q.fromBufferAttribute(p,I?I.getX(i+j):i+j).applyMatrix4(o.matrixWorld));if(e.set(...v).getArea()<.0004)continue;for(const q of v){T[n++]=q.x;T[n++]=q.y;T[n++]=q.z}}});
 W.load(n);camera3=criarTerceira(T,n);barris=criarBarris(scene,camera3.parede,p=>{explosao.boom(p,1.7);grito('KABUM!');explodir(p,0,1,false);trauma=Math.min(1,trauma+Math.max(0,1-p.distanceTo(cam.position)/14))});reforco=criarBots(camera3.parede);HUD.mapa(T,n);fisica=criarFisica(scene,camera3.parede);usarChao(camera3.parede);explosao.chaoDe=p=>{const h=camera3.parede(orig.set(p.x,p.y+.3,p.z),dirC.set(0,-1,0),3);return h<3?p.y+.3-h:null};mapa3d=map;criarMundo(gl,scene,camera3.parede,ARMAS,pegar).then(m=>mundo=m,e=>console.error(e));
 otimizar(map);box=true;
})();
const vm=new THREE.Group();cam.add(vm);scene.add(cam);let armas=[],qual=0,A=null,flashO=0;
const sol=new THREE.DirectionalLight(0xffe4bd,2.85);sol.position.set(5,6,2.5);scene.add(sol);
// sombras são compiladas nos materiais: só mudam recarregando
const viva=!seguro&&!!cfg.sombra;
if(viva){R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMappingExposure=1;sol.color.set(0xfff0d8);sol.position.set(9,11,5);sol.castShadow=true;const c=sol.shadow.camera;c.left=c.bottom=-18;c.right=c.top=18;c.far=45;sol.shadow.bias=-.0004;sol.shadow.normalBias=.03;scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=1.5})}
luz=criarLuz(scene,sol,viva,movel,seguro);
const jogador=g=>srv?.players[g];
// 3 armas diferentes por vida; NPCs usam uma semente igual em todos os aparelhos
const trio=s=>{const l=ARMAS.map((_,i)=>i),r=[];for(let k=0;k<3;k++){s=(s*9301+49297)%233280;r.push(l.splice(Math.floor(s/233280*l.length),1)[0])}return r};
let inv=[0,1,2];
const modo=()=>srv?.modo??0,meusAbates=()=>jogador(meu)?.kills|0;
const sortear=()=>{const m=modo(),w=ESCADA[Math.min(ESCADA.length-1,meusAbates())];inv=m===1?[w,w,w]:m===2?[7,8,0]:trio(Math.floor(Math.random()*233280));equipar(inv[0])};
const trioDe=i=>{const p=jogador(slots[i]);return npcs>>i&1?trioNpc(slots[i],p?.deaths|0,p?.kills|0,modo()):p?.inv??[p?.wp|0]};
const armaDe=i=>i===0?qual:i<0?0:npcs>>i&1?trioDe(i)[0]:(jogador(slots[i])?.wp|0)%ARMAS.length;
const vivoAntes=new Array(8).fill(false);
function quedas(){for(let i=0;i<8;i++){const b=i*8,v=ents[b+4]>0;if(!v&&vivoAntes[i]&&mundo&&!modo()){mundo.largar(ents[b],ents[b+1],ents[b+2],i?trioDe(i):inv)}if(v&&!vivoAntes[i]&&!i)sortear();vivoAntes[i]=v}}
// troca a arma da mão pela escolhida no chão e devolve a antiga
const pegar=w=>{if(modo())return null;const s=Math.max(0,inv.indexOf(qual)),velha=inv[s];if(inv.includes(w)){equipar(w);return null}inv[s]=w;equipar(w);return velha};
let play=false; // antes de equipar(), que roda já na carga
const trocar=w=>{if(w!==qual)equipar(w)};
const equipar=i=>{qual=(i+ARMAS.length)%ARMAS.length;const a=ARMAS[qual];W.weapon(a.mag,a.cool,a.dano,a.rec);if(play)S.toca('troca',.6);if(!armas.length)return;A=armas[qual];vm.clear();vm.add(A.vm);A.sobe=play?1:0;A.tf=9;A.e=0};
// meu = meu lugar na sala (0 a 7); os outros 7 ocupam as posições 1 a 7 do motor
const caixaP=new Float32Array(6);let avatares=[],meu=0,slots=[0,1,2,3,4,5,6,7],npcs=0;
// 3ª pessoa: V no teclado ou o botão na tela
let fisica=null,ferido=0,morto_=null,tMorte=0,arrasta=0,queda=0,NASC=[];
const hpAnt=new Array(8).fill(0),morreuEm=[],eraVivo=new Array(8).fill(false);
// renasce no ponto mais longe de todos e de onde morreu
function renascer(){const E=ents;for(let i=0;i<8;i++){if(i&&!(npcs>>i&1))continue;const b=i*8,hp=E[b+4];
  if(hp<=0&&hpAnt[i]>0)morreuEm[i]=[E[b],E[b+2]];
  if(hp>0&&hpAnt[i]<=0&&morreuEm[i]&&NASC.length){let melhor=null,nota=-1e9;for(const s of NASC){let m=Math.hypot(s[0]-morreuEm[i][0],s[2]-morreuEm[i][1]);for(let j=0;j<8;j++)if(j!==i&&E[j*8+4]>0)m=Math.min(m,Math.hypot(s[0]-E[j*8],s[2]-E[j*8+2]));m+=Math.random()*2;if(i&&camera3){orig.set(E[0],E[1]+.45,E[2]);dirC.set(s[0]-E[0],s[1]-E[1],s[2]-E[2]);const l=dirC.length();if(camera3.parede(orig,dirC.normalize(),l)>=l)m-=100}if(m>nota){nota=m;melhor=s}}
   E.set(melhor,b);E[b+3]=Math.atan2(melhor[0],melhor[2]);if(!i)yaw=E[3];morreuEm[i]=null}
  hpAnt[i]=hp}}
// corpos vivos não se atravessam
const dirC=new THREE.Vector3(),orig=new THREE.Vector3();
function colidir(){const E=ents;for(let i=0;i<8;i++){if((i&&!(npcs>>i&1))||E[i*8+4]<=0)continue;for(let j=0;j<8;j++){if(i===j||E[j*8+4]<=0||Math.abs(E[i*8+1]-E[j*8+1])>.7)continue;const dx=E[i*8]-E[j*8],dz=E[i*8+2]-E[j*8+2],r=Math.hypot(dx,dz);if(r>=.3||r<1e-4)continue;
   const f=(.3-r)*.5;orig.set(E[i*8],E[i*8+1]+.35,E[i*8+2]);dirC.set(dx/r,0,dz/r);if(camera3&&camera3.parede(orig,dirC,f+.15)<f+.15)continue;E[i*8]+=dirC.x*f;E[i*8+2]+=dirC.z*f}}}
const FORCA=[1.1,2.4,3.4],hpI=new Array(8).fill(0),caido=new Array(8).fill(0),forcaM=new Array(8).fill(1.5),deitado=new Array(8).fill(null),EMP=Array.from({length:8},()=>[0,0]),preso=Array.from({length:8},()=>[0,0]);
let puloAntes=0;const abalo=new Array(8).fill(0),tombo=new Array(8).fill(0);const altT=new Array(8).fill(.5),dirT=Array.from({length:8},()=>[0,1]);
function impactos(dt,pular){const E=ents;for(let i=0;i<8;i++){const b=i*8,hp=E[b+4],meu_=i===0||npcs>>i&1,dano=hpI[i]-hp;hpI[i]=hp;abalo[i]=Math.max(0,abalo[i]-dt*2);tombo[i]=hp>0?Math.max(0,tombo[i]-dt):0;
  if(hp>0&&dano>0){soco[i]=1;let de=-1,m=1e9;for(let j=0;j<8;j++){if(j===i||E[j*8+4]<=0||(j?E[j*8+7]<=.3:!shotFlag))continue;const r=Math.hypot(E[j*8]-E[b],E[j*8+2]-E[b+2]);if(r<m){m=r;de=j}}
   const w=ARMAS[armaDe(de)].c,perna=de===0?altT[i]<.34:Math.random()<.18;if(de!==0)altT[i]=.25+Math.random()*.45;forcaM[i]=FORCA[w];
   if(de>=0){const x=E[b]-E[de*8],z=E[b+2]-E[de*8+2],l=Math.hypot(x,z)||1;dirT[i]=[x/l,z/l];if(i&&meu_&&hp>25&&(abalo[i]+=FORCA[w])>3.3){tombo[i]=1.4;abalo[i]=0}
    const c=i?deitado[i]:morto_;if(c)fisica.chutar(c,x/l,z/l,FORCA[w],altT[i])}
   if(meu_&&de>=0){const x=E[b]-E[de*8],z=E[b+2]-E[de*8+2],l=Math.hypot(x,z)||1;EMP[i][0]+=x/l*FORCA[w]*2.2;EMP[i][1]+=z/l*FORCA[w]*2.2;
    }}
  else if(dano>0){let w=qual;forcaM[i]=shotFlag?FORCA[ARMAS[w].c]:1.5}
  if(hp>0&&hp<=25){if(!caido[i]){caido[i]=.001;preso[i]=[E[b],E[b+2]]}}else{if(!i&&caido[i]&&hp>0)levanta=.7;caido[i]=0}
  if(!meu_)continue;if(hp<=0){caido[i]=0;EMP[i]=[0,0];continue}
  const v=EMP[i],l=Math.hypot(v[0],v[1]);
  if(l>.05){orig.set(E[b],E[b+1]+.3,E[b+2]);dirC.set(v[0]/l,0,v[1]/l);const d_=l*dt;if(!camera3||camera3.parede(orig,dirC,d_+.2)>=d_+.2){E[b]+=v[0]*dt;E[b+2]+=v[1]*dt;preso[i][0]+=v[0]*dt;preso[i][1]+=v[1]*dt}const k=Math.exp(-dt*5);v[0]*=k;v[1]*=k}
  if(caido[i]){caido[i]+=dt;
   // levanta onde o corpo parou (sem atravessar parede)
   const c=i?deitado[i]:morto_;if(c){const x=c.P[0]-preso[i][0],z=c.P[2]-preso[i][1],r=Math.hypot(x,z);if(r>.01){orig.set(preso[i][0],E[b+1]+.3,preso[i][1]);dirC.set(x/r,0,z/r);if(!camera3||camera3.parede(orig,dirC,r+.15)>=r+.15)preso[i]=[c.P[0],c.P[2]]}}
   E[b]=preso[i][0];E[b+2]=preso[i][1];E[b+7]=0;}}
 puloAntes=pular}
const terceira=true;
let eu=null,reforco=null,camera3=null,euX=0,euZ=0,euW=0;
let montar=()=>{};
criarCartuchos(gl,scene).then(c=>capsulas=c,e=>console.error(e));
let visual=0;try{visual=(+localStorage.getItem('visual')||0)%24}catch{}
let moldes=null;
const gun=(async()=>{const[as,ms]=await Promise.all([Promise.all(ARMAS.map(a=>arma(gl,a).then(andamento))),Promise.all(MODELOS.map(n=>base(gl,n).then(andamento)))]);
 if(movel)for(const r of[...as.map(a=>a.cena),...ms])r.traverse(o=>{const m=o.material;if(o.isMesh&&!m.isMeshLambertMaterial)o.material=new THREE.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity});if(m?.emissiveNode)o.material.emissiveNode=m.emissiveNode});
 for(const r of ms)r.traverse(o=>{const m=o.material;if(o.isMesh&&m.map){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.04}});
 armas=as;armas.forEach((a,i)=>a.olho=olho(a,ARMAS[i].low==='SNIPER1'));const dados=armas.map(maos),fuzis=armas.map(fuzilDe);HUD.armas(fuzis,ARMAS);const rec=ARMAS.map(a=>a.rec);
  const npc=ms,fz=fuzis;moldes=ms;
 const criar=(c,g,v)=>{const p=personagem(npc[c],c,fz,dados,rec,v??g*3+c);
  if(g!==undefined){p.esc=[[1,1.08,.93,1,1.12,.95,1.05,.97][g],[1,.96,1.05,.93,1.02,1.07,.98,.94][g]]}p.g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(p.g);const um=p.g.updateMatrixWorld;p.g.updateMatrixWorld=f=>{if(p.g.visible)um.call(p.g,f)};return{...p,c,far:impostores.sprite(scene),bit:0,acc:0,x:0,z:0,w:0}};
 const meus=[];montar=()=>{const c=visual%3;if(eu){if(eu.v===visual)return;scene.remove(eu.g,eu.far)}eu=meus[visual]??=criar(c,undefined,visual);eu.v=visual;scene.add(eu.g,eu.far);aparencia(eu.g,visual)};
 const ver=criarVitrine(R,v=>personagem(npc[v%3],v%3,fz,dados,rec,v),()=>visual,v=>{visual=v;try{localStorage.setItem('visual',v)}catch{}montar()});
 const bv=document.createElement('button');bv.type='button';bv.textContent='Personagens';bv.onclick=ver;$('b').after(bv);
 avatares=Array.from({length:8},(_,g)=>criar(g%3,g));impostores.gerar(R,avatares.slice(0,3));montar();equipar(qual)})();
equipar(0);
let aim=0,aiming=0,mira=0,lente=0;
const campo=new THREE.Frustum(),mat4=new THREE.Matrix4(),bola=new THREE.Sphere(new THREE.Vector3(),1.2);
const touch=matchMedia('(pointer:coarse)').matches,keys={},id=Math.random().toString(36).slice(2);
let yaw=0,pitch=0,pulou=false,fire=0,end=0,t0=performance.now(),wasReload=false,joy=[0,0],jump=0,reload=0;
let mortes=0,srv=null,rede=null,match=null,hits=[],tirosNpc=[],booms=[],vistoBoom=0,shotFlag=0;
let camY=0,fov=80,roll=0,bob=0,kick=0,dip=0,turn=0,speed=0,px=0,py=0,pz=0,vyS=0;
let sens=1,cm=1,incl=1;for(const[i,set]of[['os',v=>sens=v],['oc',v=>cm=v],['oi',v=>incl=v],['ob',v=>R.toneMappingExposure=v],['ot',v=>document.documentElement.style.setProperty('--k',v)]]){try{const v=localStorage.getItem(i==='ob'?'ob3':i);if(v!==null)$(i).value=v}catch{}set(+$(i).value);$(i).oninput=()=>{set(+$(i).value);try{localStorage.setItem(i==='ob'?'ob3':i,$(i).value)}catch{}}}
{const n=$('nick');n.value=nick;n.oninput=()=>{nick=n.value.trim();try{localStorage.setItem('nick',nick)}catch{}}}
oncontextmenu=e=>e.preventDefault();
const aplicar=()=>{PMAX=escala=cfg.res/100;R.setPixelRatio(escala);cam.far=cfg.dist;cam.updateProjectionMatrix();ultra.value=cfg.luz;for(const t of texs)if(t.anisotropy!==cfg.tex){t.anisotropy=cfg.tex;t.needsUpdate=true}};
// a suavização das bordas só muda recriando o desenhista: recarrega e volta ao mesmo lugar
const aaInicial=cfg.aa,sombraInicial=cfg.sombra;
criarOpcoes(cfg,()=>{try{localStorage.setItem('gfx7',JSON.stringify(cfg))}catch{}aplicar();$('recarregar').hidden=cfg.aa===aaInicial&&cfg.sombra===sombraInicial});
$('recarregar').onclick=()=>{guardar();location.reload()};
// posição guardada: recarregar a página (ou atualizar) não tira o jogador do lugar
function guardar(){if(!play||ents[4]<=0)return;try{sessionStorage.setItem('pos',JSON.stringify({t:Date.now(),p:[ents[0],ents[1],ents[2]],yaw,pitch,qual}))}catch{}}
function retomar(){try{const s=JSON.parse(sessionStorage.getItem('pos'));sessionStorage.removeItem('pos');if(!s||Date.now()-s.t>120000||!s.p.every(Number.isFinite))return;ents.set(s.p,0);yaw=s.yaw;pitch=s.pitch;[px,py,pz]=s.p;camY=s.p[1];equipar(s.qual)}catch{}}
addEventListener('pagehide',guardar);addEventListener('visibilitychange',()=>document.hidden&&guardar());setInterval(guardar,1000);
aplicar();
// iluminação: sol de fim de tarde, sombras frias e névoa de profundidade
sol.color.set(0xffdfb0);sol.intensity=1.55;
scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0xa9ccff);o.groundColor.set(0x8c6f55);o.intensity=viva?.8:.9}});
scene.fog=new THREE.Fog(0xb4c9e2,22,140);
// sombras de longo alcance: a área iluminada acompanha o jogador
const forte=!movel&&!seguro,ALC=forte?35:22,MAPA=forte?2048:1024,TEXEL=2*ALC/MAPA;
const DIR=new THREE.Vector3(.54,.73,.42).normalize(),EIXO_X=new THREE.Vector3(0,1,0).cross(DIR).normalize(),EIXO_Y=DIR.clone().cross(EIXO_X),foco=new THREE.Vector3(),ultimoFoco=new THREE.Vector3(1e9,0,0);
if(viva){const c=sol.shadow.camera;c.left=c.bottom=-ALC;c.right=c.top=ALC;c.near=1;c.far=160;c.updateProjectionMatrix();sol.shadow.mapSize.setScalar(MAPA);sol.shadow.bias=-.0002;sol.shadow.normalBias=forte?.04:.05;scene.add(sol.target)}
function seguirSol(x,y,z){if(!viva)return;
 // a área fica um pouco à frente do olhar
 foco.set(x-Math.sin(yaw)*ALC*.4,y,z-Math.cos(yaw)*ALC*.4);
 // anda de texel em texel para a borda da sombra não tremer
 const a=Math.round(foco.dot(EIXO_X)/TEXEL)*TEXEL,b=Math.round(foco.dot(EIXO_Y)/TEXEL)*TEXEL,d=Math.round(foco.dot(DIR));
 foco.set(0,0,0).addScaledVector(EIXO_X,a).addScaledVector(EIXO_Y,b).addScaledVector(DIR,d);
 sol.target.position.copy(foco);sol.target.updateMatrixWorld();sol.position.copy(foco).addScaledVector(DIR,70);sol.updateMatrixWorld();
 if(!foco.equals(ultimoFoco)){ultimoFoco.copy(foco);sol.shadow.needsUpdate=true}}
// no celular cada botão só aparece quando serve para alguma coisa
const botoes=(vivo,pode)=>{for(const i of['tf','tf2','ta','tj','tw','pad','zona','tr']){const e=$(i),off=!(i==='tr'?vivo&&pode:vivo);if(e.classList.contains('off')===off)continue;e.classList.toggle('off',off);if(off){if(i==='tr')reload=0;else if(i==='tj')jump=0;else if(i==='tf'||i==='tf2')fire=0;else if(i==='ta'){aiming=0;e.classList.remove('on')}else if(i==='zona')solta()}}};
const travar=()=>{try{R.domElement.requestPointerLock()?.catch?.(()=>{})}catch{}};
const pausar=()=>{if(!play)return;for(const k in keys)keys[k]=0;fire=aiming=jump=reload=0;$('ta').classList.remove('on');joy=[0,0];$('menu').hidden=false;$('b').hidden=false;$('b').textContent='Continuar'};
const voltar=()=>{$('menu').hidden=true;$('b').hidden=true};
document.onpointerlockchange=()=>{if(touch)return;document.pointerLockElement?play&&voltar():pausar()};$('mn').onclick=pausar;
let zoom=4;
const zm=document.createElement('div');zm.id='zm';zm.hidden=true;zm.innerHTML='<i></i><b></b>';document.body.append(zm);
const mudaZoom=d=>{zoom=Math.max(2,Math.min(12,zoom+d));zm.firstChild.style.height=(zoom-2)*10+'%';zm.lastChild.textContent=zoom.toFixed(1)+'×'};mudaZoom(0);
const arrZ=e=>{e.preventDefault();const r=zm.getBoundingClientRect();mudaZoom(2+10*Math.max(0,Math.min(1,(r.bottom-e.clientY)/r.height))-zoom)};
zm.onpointerdown=e=>{try{zm.setPointerCapture(e.pointerId)}catch{};arrZ(e)};zm.onpointermove=e=>{if(zm.hasPointerCapture(e.pointerId))arrZ(e)};
addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')mudaZoom(1);if(e.key==='-')mudaZoom(-1)});
const look=(dx,dy,s)=>{if(play&&ents[4]<=0)return;s*=sens*(lente>.5?Math.max(.08,fov/80):1-.5*aim);yaw-=dx*s;pitch=Math.max(-1.1,Math.min(1.5,pitch-dy*s));turn+=dx*s;if(dx||dy)pulou=true};
onblur=()=>{for(const k in keys)keys[k]=0;fire=aiming=jump=reload=0;$('ta').classList.remove('on')};onkeydown=e=>{keys[e.code]=1;const d=['Digit1','Digit2','Digit3'].indexOf(e.code);if(d>=0&&play)trocar(inv[d]);const n=['Digit4','Digit5','Digit6'].indexOf(e.code);if(n>=0&&play)mundo?.escolher(n)};onwheel=e=>{if(play&&document.pointerLockElement)lente>.5?mudaZoom(-Math.sign(e.deltaY)):trocar(inv[(inv.indexOf(qual)+Math.sign(e.deltaY)+3)%3])};onkeyup=e=>keys[e.code]=0;onmouseup=e=>{if(touch)return;if(e.button==0)fire=0;if(e.button==2)aiming=0};
onmousedown=e=>{if(touch||!play||e.target!==R.domElement)return;if(!document.pointerLockElement)return travar();if(e.button==0)fire=1;if(e.button==2)aiming=1};
// se o navegador negar a captura do mouse, arrastar também gira a câmera
onmousemove=e=>{if(document.pointerLockElement||(play&&e.buttons&&e.target===R.domElement&&!touch))look(e.movementX,e.movementY,.0022)};
const hold=(el,down,move,up)=>{el.onpointerdown=e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{};el.p=e.pointerId;el.x=e.clientX;el.y=e.clientY;down?.(e)};el.onpointermove=e=>{if(el.p===e.pointerId){move?.(e);el.x=e.clientX;el.y=e.clientY}};el.onpointerup=el.onpointercancel=e=>{if(el.p===e.pointerId){el.p=null;up?.()}}};
const stick=e=>{const r=$('pad').getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.hypot(x,y);if(l>80){x*=80/l;y*=80/l;l=80}
 const m=l<6?0:Math.min(1,(l-8)/62);joy=l?[x/l*m,y/l*m]:[0,0];$('knob').style.transform=`translate(calc(-50% + ${x*.7}px),${y*.7}px)`};
$('knob').style.transform='translate(-50%,0)';
const solta=()=>{joy=[0,0];$('knob').style.transform='translate(-50%,0)'};
hold($('pad'),stick,stick,solta);
// todos os botões de toque também giram a câmera
// deslizar rápido gira mais; devagar dá precisão
const gira=(v,e)=>{const x=v.clientX-e.x,y=v.clientY-e.y;look(x,y,.0045*(1+Math.min(1,Math.hypot(x,y)/18)))};
const olha=(id,down,up)=>{const e=$(id);hold(e,down,v=>gira(v,e),up)};
olha('tf2',()=>fire=1,()=>fire=0);
hold(R.domElement,null,e=>{if(touch)gira(e,R.domElement)});
olha('tf',()=>fire=1,()=>fire=0);
olha('ta',()=>{aiming^=1;$('ta').classList.toggle('on',!!aiming);navigator.vibrate?.(15)});olha('tj',()=>jump=1,()=>jump=0);olha('tr',()=>reload=1,()=>reload=0);olha('tw',()=>trocar(inv[(inv.indexOf(qual)+1)%3]));
const botaoE=document.createElement('button');botaoE.className='t off';botaoE.id='te';botaoE.hidden=true;botaoE.textContent='Puxar';document.body.append(botaoE);olha('te',()=>arrasta=1,()=>arrasta=0);
let entrou=false;const begin=s=>{const pausado=play&&!$('menu').hidden;vivoAntes.fill(false);X.reset();AR.reset();tiros=acertos=0;W.start();NASC=linhas.map(l=>[l[0],l[1],l[2]]);hpAnt.fill(0);hpI.fill(0);abalo.fill(0);tombo.fill(0);caido.fill(0);deitado.fill(null);EMP.forEach(v=>v.fill(0));morreuEm.length=0;eraVivo.fill(false);fisica?.limpar();fogo.limpar();explosao.limpar();capa.esconde();esperaBoom.fill(0);W.place(s);play=true;hits=[];tirosNpc=[];booms=[];$('b').hidden=true;$('menu').hidden=true;$('x').hidden=false;$('x').innerHTML='<i></i><i></i><i></i><i></i>';if(touch)for(const i of['pad','tw','tf','tf2','tj','tr','ta','te'])$(i).hidden=false;yaw=ents[3];pitch=0;end=0;[px,py,pz]=ents;$('mn').hidden=!touch;if(!entrou){entrou=true;retomar()}if(!touch&&!document.pointerLockElement)aviso_('Clique na tela para controlar · '+MODOS[modo()].nome);else aviso_('Modo: '+MODOS[modo()].nome);if(pausado){$('menu').hidden=false;$('b').hidden=false}};
let loaded=false,arrived=false;
const aquecer=()=>{const volta=[];scene.traverse(o=>{if(!o.visible||o.frustumCulled){volta.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false}});
 cam.position.set(0,12,25);cam.lookAt(0,0,0);
 for(const a of armas){vm.clear();vm.add(a.vm);a.vm.traverse(o=>{if(!o.visible){volta.push([o,false,o.frustumCulled]);o.visible=true}});desenha()}
 for(const[o,v,f]of volta.reverse()){o.visible=v;o.frustumCulled=f}equipar(qual)};
Promise.all([loading,gun]).then(async()=>{await pronto(aquecer);loaded=true;performance.mark('jogo-pronto');try{sessionStorage.removeItem('carregando')}catch{}$('b').textContent='Jogar'},e=>{falha();$('b').textContent='Erro ao carregar';console.error(e)});
const cheia=()=>{if(!matchMedia('(pointer:coarse)').matches&&!navigator.maxTouchPoints)return;const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(f&&!document.fullscreenElement)Promise.resolve(f.call(d,{navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
$('b').onclick=async()=>{cheia();if(play)return touch?voltar():travar();if(queued)return;queued=true;inicia();$('b').textContent='Entrando…';LOBBY.tocarSom(()=>S.toca('troca',.5,1.5));LOBBY.esperando('Preparando o jogo…');
 await Promise.all([loading,gun]);rede=conectar({estado,snapshot,tique,status:t=>{if(t!=='online')$('estado').textContent=t}})};
// fim da rodada: tira o HUD e volta para a sala de espera
function voltarSala(){play=false;$('mid').textContent=$('top').textContent='';fire=aiming=jump=reload=0;joy=[0,0];for(const k in keys)keys[k]=0;document.exitPointerLock?.();for(const i of['hud','top','mid','x','mn'])$(i).hidden=true;for(const b of document.querySelectorAll('button.t'))b.hidden=true;$('luneta').style.visibility='hidden';zm.hidden=true;$('menu').hidden=false;fisica?.limpar();fogo.limpar();explosao.limpar();capa.esconde()}
const aviso_=m=>{const e=document.createElement('div');e.textContent=m;e.style.cssText='position:fixed;left:50%;top:18%;translate:-50%;z-index:12;pointer-events:none;color:#ffb000;font:500 30px Teko,system-ui,sans-serif;text-shadow:0 2px 6px #000;white-space:nowrap';document.body.append(e);e.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.75},{opacity:0}],3200).onfinish=()=>e.remove()};
const estado=()=>{const E=ents,f=shotFlag;shotFlag=0;const d={nome:nick,voto:LOBBY.meuVoto(),eu:meu,match,wp:qual,inv,rl:game[3]>0?1:0,fire:f,hits:hits.splice(0),npc:[],tirosNpc:tirosNpc.splice(0),booms:booms.splice(0),queda};queda=0;
 if(play){Object.assign(d,{x:E[0],y:E[1],z:E[2],yaw:E[3]});for(let i=1;i<8;i++)if(npcs>>i&1&&E[i*8+4]>0)d.npc.push([slots[i],E[i*8],E[i*8+1],E[i*8+2],E[i*8+3],E[i*8+7]>.45?1:0])}
 return d};
const mortesDe=new Array(8).fill(0);
const snapshot=d=>{if(!d.phase){if(play)voltarSala();srv=d;meu=d.you;LOBBY.mostrar(d);return}
 LOBBY.esconder();const novo=d.match!==match,troquei=d.you!==meu;
 if(novo){visto=d.feed.at(-1)?.n??0;vistoBoom=d.booms.at(-1)?.n??0}
 for(const x of d.booms)if(x.n>vistoBoom){vistoBoom=x.n;if(x.g!==d.you){const[bx,by,bz,e]=x.b;explosao.boom(orig.set(bx,by,bz),e)}}
 for(const k of d.feed)if(k.n>visto){visto=k.n;HUD.kill(d.players[k.k].nome,d.players[k.v].nome,ARMAS[k.w%ARMAS.length].nome,k.k===d.you,k.v===d.you);X.abate(k.k===d.you,k.v===d.you,d.players[k.k].nome,d.players[k.v].nome,k.k);if(k.k===d.you&&k.v!==d.you)AR.abate(k.v)}
 srv=d;meu=d.you;const antigo=slots,copia=linhas.map(l=>l.slice());slots=[meu,...[0,1,2,3,4,5,6,7].filter(g=>g!==meu)];
 // se meu lugar mudou, cada um leva a própria posição para a nova linha do motor
 if(troquei)for(let i=1;i<8;i++){const j=antigo.indexOf(slots[i]);if(j>0)linhas[i].set(copia[j])}
 npcs=0;if(rede?.host)for(let i=1;i<8;i++)if(d.players[slots[i]].npc)npcs|=1<<i;W.sim(npcs);
 montar();const eu_=d.players[meu],e=ents;
 if(novo||troquei||!play){match=d.match;mortes=eu_.deaths;d.players.forEach((p,g)=>mortesDe[g]=p.deaths);begin(meu)}
 else{if(eu_.deaths>mortes){e[4]=0;e[6]=3.1}else if(e[4]>0&&eu_.hp>0){if(eu_.hp<e[4]){e[7]=.5;kick+=.02}e[4]=eu_.hp}mortes=eu_.deaths}
 $('estado').textContent=`${d.players.filter(p=>!p.npc&&!p.fora).length} jogador(es) reais na partida`};
// posições e vida dos outros, vindas da sala
const sincroniza=dt=>{const E=ents;for(let i=1;i<8;i++){const p=jogador(slots[i]),e=linhas[i];if(!p)continue;
  if(npcs>>i&1){if(p.deaths>mortesDe[p.g]){e[4]=0;e[6]=3.1}else if(e[4]>0&&p.hp>0)e[4]=p.hp}
  else{if(!p.vivo){e[4]=0;e[7]=0;mortesDe[p.g]=p.deaths;continue}const k=e[4]>0&&Math.hypot(p.x-e[0],p.z-e[2])<3?Math.min(1,dt*12):1;e[0]+=(p.x-e[0])*k;e[1]+=(p.y-e[1])*k;e[2]+=(p.z-e[2])*k;e[3]=p.yaw;e[4]=p.hp;e[7]=p.fire?.5:Math.max(0,e[7]-dt)}
  mortesDe[p.g]=p.deaths;e[5]=p.kills}
 E[5]=jogador(meu)?.kills??0};
const esperaBoom=new Array(8).fill(0);
const tirosDosNpcs=()=>{const H=F(W.npcHits(),17);for(let q=0;q<H[0];q++)if(!(touch&&!H[2+q*2]&&Math.random()<.45)&&!caido[H[1+q*2]]&&!tombo[H[1+q*2]]&&(reforco?.viu(H[1+q*2])??true)){const n=H[1+q*2],v=H[2+q*2];if(modo()!==2){tirosNpc.push([slots[n],slots[v]]);continue}
 if(esperaBoom[n]>performance.now())continue;esperaBoom[n]=performance.now()+1800+Math.random()*900;const p=new THREE.Vector3(ents[v*8]+Math.random()-.5,ents[v*8+1]+.15,ents[v*8+2]+Math.random()-.5);explodir(p,n,.4);explosao.boom(p,1)}};
// aba escondida não desenha: o host continua movendo os NPCs pelo relógio em segundo plano
const tique=dt=>{if(!document.hidden||!play||!rede?.host)return;sincroniza(dt);if(srv.phase!==2)return;
 game[0]=2;game[1]=srv.timer;W.step(dt,0,0,yaw,pitch,0,0,0);reforco?.(dt,ents,npcs,true);renascer();impactos(dt,0);colidir();tirosDosNpcs()};
let visto=0,delay=0,shown=0,pending=false,quadros=0,soma=0,ultimo=0,hud=0;
const ritmo=t=>{if(ultimo){soma+=t-ultimo;quadros++}ultimo=t;if(t-shown<1000||!quadros)return;shown=t;const ms=soma/quadros;soma=0;quadros=0;
 if(!play)return;const alvo=cfg.fps?Math.min(periodo(),cfg.fps===30?33.4:16.7):16.7;
 lentos=ms>alvo*1.15?lentos+1:0;bons=ms<alvo*1.05?bons+1:0;let nova=cfg.auto?escala:PMAX;
 // o detalhe ao longe se ajusta sempre; a resolução só se a opção estiver ligada, e por último
 if(lentos>=3){lentos=0;if(cfg.auto)nova=Math.max(Math.min(.6,PMAX),escala-.15)}
 if(bons>=10){bons=0;if(cfg.auto&&escala<PMAX)nova=Math.min(PMAX,escala+.1);else if(ajuste.nivel)ajuste.nivel--}
 if(nova!==escala){escala=nova;R.setPixelRatio(escala)}};
let dano=0,tiros=0,acertos=0,gAnt=0;

const rumo=new THREE.Vector3();
let mf=0,ms=0,autoTiro=0;
// no celular: a mira puxa para o inimigo visível perto do centro e atira sozinha quando está em cima
function ajudaMira(dt){const E=ents;autoTiro=0;if(!camera3)return;let alvo=null,menor=.26;
 for(let j=1;j<8;j++){const b=j*8;if(E[b+4]<=0)continue;const x=E[b]-E[0],y=E[b+1]+.45-E[1]-.8,z=E[b+2]-E[2],h=Math.hypot(x,z);if(h<.3||h>30)continue;
  const dy=Math.atan2(Math.sin(Math.atan2(-x,-z)-yaw),Math.cos(Math.atan2(-x,-z)-yaw)),dp=Math.atan2(y,h)-pitch,a=Math.hypot(dy,dp*.6);if(a>=menor)continue;
  const d=Math.hypot(x,y,z);if(camera3.parede(orig.set(E[0],E[1]+.8,E[2]),dirC.set(x/d,y/d,z/d),d)<d-.1)continue;menor=a;alvo={dy,dp,h}}
 if(!alvo)return;const k=Math.min(1,dt*(aim>.5?9:5));yaw+=alvo.dy*k;pitch+=alvo.dp*k;
 if(Math.abs(alvo.dy)<Math.atan(.16/alvo.h)&&Math.abs(alvo.dp)<Math.atan(.3/alvo.h))autoTiro=1}
const livre=(de,x,y,z,d)=>!camera3||camera3.parede(de,rumo.set(x,y,z).divideScalar(d),d)>=d-.1;
function explodir(p,dono,peso=1,publica=true){const E=ents,alvos=[];if(publica)booms.push([p.x,p.y,p.z,peso<1?1:1.2]);barris?.sacudir(p);for(let j=0;j<8;j++){const b=j*8;if(j===dono||E[b+4]<=0)continue;const x=E[b]-p.x,y=E[b+1]+.45-p.y,z=E[b+2]-p.z,d=Math.hypot(x,y,z)||.01;if(d<3.2&&livre(p,x,y,z,d))alvos.push({d,j,x,z})}
 const ids=[];for(const{d,j,x,z}of alvos.sort((a,b)=>a.d-b.d).slice(0,4)){const l=Math.hypot(x,z)||1,f=1-d/3.4,dano=Math.round((d<.7?110:110*(1-(d/3.4)**2))*peso),id=slots[j];ids.push(id);
  if(dono)tirosNpc.push([slots[dono],id,dano]);else hits.push([id,Math.min(100,dano),1]);dirT[j]=[x/l,z/l];altT[j]=.4;forcaM[j]=3.4;
  // empurrão: quanto mais perto, mais longe voa
  if(!j||npcs>>j&1){EMP[j][0]+=x/l*7*f*peso;EMP[j][1]+=z/l*7*f*peso;if(d<1.8&&peso===1&&!caido[j]){caido[j]=.001;preso[j]=[E[j*8],E[j*8+2]]}}}
 fisica?.explodir(p.x,p.y,p.z,3.4);{const h=camera3?camera3.parede(orig.set(p.x,p.y+.1,p.z),dirC.set(0,-1,0),4):4;if(h<1.2)fogo.acender(p.x,p.y+.1-h,p.z)}trauma=Math.min(1,trauma+1.2*Math.max(0,1-Math.hypot(p.x-E[0],p.z-E[2])/9));return ids}
function facada(){const E=ents,de=new THREE.Vector3(E[0],E[1]+.6,E[2]);for(let j=1;j<8;j++){const b=j*8;if(E[b+4]<=0)continue;const x=E[b]-E[0],z=E[b+2]-E[2],d=Math.hypot(x,z)||.01;
  if(d>1.1||Math.abs(E[b+1]-E[1])>.6||(-Math.sin(yaw)*x-Math.cos(yaw)*z)/d<.6||!livre(de,x,0,z,d))continue;
  hits.push([slots[j],100,1]);dirT[j]=[x/d,z/d];altT[j]=.6;forcaM[j]=2.4;return slots[j]}return null}
const explosao=criarExplosao(scene),fogo=criarFogo(scene),capa=criarCapa(scene),ceuVivo=criarCeu(scene),soco=new Array(8).fill(0);
const boomSom=explosao.boom;explosao.boom=(p,e)=>{boomSom(p,e);S.estouro(p.x,p.z,ents,yaw)};
const AR=criarArsenal(scene,S,explodir,facada,explosao);
let cp_=0,cpv=0,cr=0,crv=0,qAnt=0,hpCam=100,tiroT=0,levanta=0,abertura=4,lenteAntes=-1,uh=0,lentos=0,bons=0;
let falhas=0;const laco=t=>{if(!quadro(t,!play?30:cfg.fps))return;if(!play){zm.hidden=true;rotulos.esconde();podio.some()}ritmo(t);const dt=Math.max(.001,Math.min(.05,(t-t0)/1000));t0=t;
 if(!play){janela.x=janela.y=1;flashO=0;clarao(cam,0,0,false);vm.visible=false;mira=aim=lente=0;$('luneta').style.visibility='hidden';for(const o of[...avatares,...(eu?[eu]:[])])o.g.visible=false;if(box&&$('carga')){const a=t*.00006;cam.position.set(Math.cos(a)*30,11+Math.sin(a*2)*4,Math.sin(a)*30);cam.lookAt(0,2,0);visiveis(R,cam);desenha()}return}
 const E=ents,G=game;if($('hud').hidden){$('hud').hidden=$('top').hidden=$('mid').hidden=false}
 sincroniza(dt);
 if(srv&&srv.phase){G[0]=srv.phase;G[1]=srv.timer}
 // corrida de armas: subiu de arma assim que a sala confirma a eliminação
 if(modo()===1&&E[4]>0){const w=ESCADA[Math.min(ESCADA.length-1,meusAbates())];if(inv[0]!==w){inv=[w,w,w];equipar(w);aviso_(`Arma ${meusAbates()+1} de ${ESCADA.length}: ${ARMAS[w].nome}`)}}
 const f=(keys.KeyW|0)-(keys.KeyS|0)-joy[1],s=(keys.KeyD|0)-(keys.KeyA|0)+joy[0],run=!aiming&&f>.9&&Math.abs(s)<.35&&(keys.ShiftLeft||-joy[1]>.92),lento=(1-.45*aim)*(1-.45*ferido)*(E[4]<35?.85:1);ferido=Math.max(0,ferido-dt*.6);
 let chaoM=0;for(let i=1;i<8;i++)if(caido[i]||tombo[i]>0)chaoM|=1<<i;W.down?.(chaoM);
 mf+=(f-mf)*(1-Math.exp(-dt*(Math.abs(f)>Math.abs(mf)?14:5)));ms+=(s-ms)*(1-Math.exp(-dt*(Math.abs(s)>Math.abs(ms)?14:6)));if(!f&&Math.abs(mf)<.04)mf=0;if(!s&&Math.abs(ms)<.04)ms=0;
 if(touch&&E[4]>0&&!caido[0])ajudaMira(dt);else autoTiro=0;
 const pular=(keys.Space|0)|jump,chao_=caido[0]>0,vel_=chao_?0:lento*(run?.74:1);
 W.step(dt,mf*vel_,ms*vel_,yaw,pitch,chao_?0:fire|autoTiro,chao_||puloAntes&&!vyS?0:pular,(keys.KeyR|0|reload)|(run?2:0));
 renascer();impactos(dt,pular);colidir();
 const[ph,tm,ammo,rl,shot,hit]=G;
 // sons de dano, morte, inimigos, virada, cansaço e ambiente
 {const v=E[4],jogando=ph===2;
  if(ph!==faseM){if(ph===1||(ph===2&&faseM!==1))S.toca('comeco',.7);if(ph===3)S.toca('fim',.8);faseM=ph}
  if(jogando&&v<vidaS){S.toca('levou',.6);S.toca(S.sorteia('dano',3),.8,1,.05);if(v<=0)S.toca('morte',1,1,.15)}vidaS=v;
  for(let j=1;j<8;j++){const e=j*8,f=E[e+7]>.45&&E[e+4]>0?1:0,d=Math.hypot(E[e]-E[0],E[e+2]-E[2]);if(f&&!fogoS[j]){S.em('tiro_longe',E[e],E[e+2],E,yaw,1.6,.95+Math.random()*.1);if(d<7&&Math.random()<.35)S.toca('zunido',.25,.9+Math.random()*.3,.04)}fogoS[j]=f;
   // passos dos outros, de onde eles estão
   const a=antes[j]||(antes[j]=[E[e],E[e+2]]),andou=Math.hypot(E[e]-a[0],E[e+2]-a[1]);a[0]=E[e];a[1]=E[e+2];
   if(E[e+4]>0&&andou>.004&&andou<.3&&d<10&&(passoS[j]-=andou)<=0){passoS[j]=.75;S.em(S.sorteia('passo',3),E[e],E[e+2],E,yaw,1.2,.9+Math.random()*.15)}
   if(jogando&&shot&&vivoS[j]&&E[e+4]<=0){S.toca('abate',.6);grito(['POW!','BAM!','KABUM!','TOMA!'][Math.random()*4|0]);molaV-=.5}vivoS[j]=E[e+4]>0}
  let dy=Math.abs(yaw-yawS);yawS=yaw;girou-=dt;if(dy<3&&dy/Math.max(dt,.001)>4&&girou<=0&&v>0){S.toca(S.sorteia('vira',2),.25);girou=.6}
  cansaco=Math.max(0,Math.min(8,cansaco+(corre>.5?dt:-dt*1.5)));S.continuo('respira',v>0?Math.max(0,cansaco-3)/5*.5:0);
  S.continuo('ambiente',.18);
  if(fire&&!apertou&&G[2]===0&&v>0)S.toca('vazio',.7);apertou=fire;
  if(!!aiming!==!!miraS)S.toca('troca',.15,1.6);miraS=aiming;
  // coração quando a vida está baixa
  bate-=dt;if(jogando&&v>0&&v<35&&bate<=0){S.toca('coracao',.8);bate=.55+v/70}}
 // bots mais espertos e aviso de acerto (som e mira pulsando)
 if(ph===2){reforco?.(dt,E,npcs&~chaoM,true);tirosDosNpcs()}
 if(hit){S.toca('acerto',.8);$('x').animate([{scale:2,filter:'drop-shadow(0 0 4px red)'},{scale:1}],140)}
 const sniper=ARMAS[qual].low==='SNIPER1',quer=aiming&&rl<=0&&E[4]>0?1:0;
 mira=Math.max(0,Math.min(1,mira+(quer?dt/JEITO[qual].t:-dt/(sniper?.3:.16))));aim=suave(0,1,mira);lente=sniper?suave(.78,1,mira):0;if(hit){const d_=Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]);altT[hit]=E[1]+.8+Math.tan(pitch)*d_-E[hit*8+1];acertos++}
 if(hit){const d=Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]),base=qual===1?(d<5?50:d<10?34:24):ARMAS[qual].dano*(qual===2?1:1-.35*Math.max(0,Math.min(1,(d-12)/18)));
  // tiro na cabeça vale 1,6×
  dano=Math.min(100,Math.round(base*(altT[hit]>.68?1.6:1)));hits.push([slots[hit],dano])}if(shot){shotFlag=1;kick+=JEITO[qual].k}
 const vx=(E[0]-px)/dt,vz=(E[2]-pz)/dt,vy=(E[1]-py)/dt;px=E[0];py=E[1];pz=E[2];
 const sp=E[4]>0?Math.min(9,Math.hypot(vx,vz)):0,lat=Math.max(-8,Math.min(8,vx*Math.cos(yaw)-vz*Math.sin(yaw))),ease=r=>1-Math.exp(-dt*r);
 speed+=(sp-speed)*ease(10);if(vyS<-6&&Math.abs(vy)<.5&&E[4]>0){queda=Math.min(100,Math.round((-vyS-6)*14));ferido=1;trauma=1}
 if(vyS<-3&&Math.abs(vy)<.5){molaV-=Math.min(1.6,-vyS*.28);S.toca(S.sorteia('passo',3),1,.7)}
 if(vyS<.5&&vy>2&&E[4]>0)S.toca(S.sorteia('passo',3),.7,1.35);ar+=((Math.abs(vy)>1.5?1:0)-ar)*ease(10);tiroT=shot||fire?.6:Math.max(0,tiroT-dt);corre+=((run&&speed>2.4&&!tiroT?1:0)-corre)*ease(tiroT?25:7);vyS=vy;molaV+=(-140*mola-15*molaV)*dt;mola+=molaV*dt;const dip=-mola*4;
 if(E[4]<hpAntes&&E[4]>0)ferido=1;if(E[4]<hpAntes&&E[4]>0)trauma=Math.min(1,trauma+(hpAntes-E[4])/40);hpAntes=E[4];trauma=Math.max(0,trauma-dt*1.8);kick*=Math.exp(-dt*12);
 const tn=t*.001,ruido=Math.sin(tn*1.3)*.5+Math.sin(tn*2.9+1.7)*.3+Math.sin(tn*.47+4)*.2;
 bob+=dt*speed*1.9*(1+.14*ruido);const amp=Math.min(1,speed/2.5)*cm*(1-.8*aim)*(1+.4*Math.sin(tn*3.7)*Math.sin(tn*.83))*(Math.sin(bob)>0?1.18:.82);
 const p=Math.floor((bob*2+1.571)/6.283);if(p!==passada){passada=p;molaV-=Math.random()*.22*corre*cm;kick+=(Math.random()-.5)*.012*corre*cm;if(!(terceira&&eu?.g.visible)&&speed>.75&&ar<.5)S.toca(S.sorteia('passo',3),.35+.4*corre,.95+Math.random()*.1+.08*corre)}
 const vg=turn/dt;turn=0;roll+=(-Math.max(-1,Math.min(1,vg/6))*.014*cm*incl*(1-aim)-roll)*ease(8);
 fov+=((X.cfg.fov-JEITO[qual].fov*aim)*(1-lente)+114.6*Math.atan(.839/zoom)*lente+(speed*.35+corre*7)*cm*(1-aim)-fov)*ease(12);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 camY=Math.abs(E[1]-camY)>.6?E[1]:camY+(E[1]-camY)*ease(18);cam.position.set(E[0],camY+(E[4]>0?.8:.15)+Math.sin(bob*2)*(.022+.028*corre)*amp-dip*.17*cm,E[2]);const lado=Math.sin(bob)*(.016+.016*corre)*amp;cam.position.x+=Math.cos(yaw)*lado;cam.position.z-=Math.sin(yaw)*lado;const T=t*.001,treme=trauma*trauma*cm,solto=cm*(1-.85*aim)*X.respirar(lente>.5&&!!(keys.ShiftLeft||keys.ShiftRight),dt);
 cam.rotation.set(pitch+kick+(Math.sin(T*1.6)*.0035+Math.sin(T*3.7)*.0012)*solto-corre*.02*cm+Math.sin(bob*2)*.006*corre*amp+Math.sin(T*47)*.025*treme,
  yaw+(Math.sin(T*.9)*.003+Math.sin(T*2.3)*.0015)*solto+Math.sin(bob)*.006*corre*amp+Math.sin(T*39+1)*.02*treme,roll+Math.sin(T*53)*.035*treme);
 // molas: coice, pulo, pouso, dano e troca de arma
 if(shot)cpv+=JEITO[qual].k*22;if(E[4]<hpCam&&E[4]>0){crv+=(Math.random()<.5?-1:1)*.7;cpv+=.35}hpCam=E[4];
 if(qual!==qAnt){qAnt=qual;cpv-=.25;crv+=.18}if(molaV<-.4&&ar<.6)cpv-=dt*3;if(vy>2&&E[4]>0)cpv+=dt*2;
 cpv+=(-170*cp_-17*cpv)*dt;cp_+=cpv*dt;crv+=(-120*cr-13*crv)*dt;cr+=crv*dt;cam.rotation.x+=cp_*cm*(1-.6*aim);cam.rotation.z+=cr*cm*(1-.7*aim);
 const enq=1+(Math.tan(cam.fov*Math.PI/360)/Math.tan(34*Math.PI/180)*Math.max(.8,Math.min(1,cam.aspect/1.6))-1)*(1-aim);vm.scale.set(.4*enq,.4*enq,.4);
 const h=1-.85*aim,dy=yaw-balY,dx=pitch-balX;balY+=dy*ease(11);balX+=dx*ease(11);const lim=v=>Math.max(-.09,Math.min(.09,v));
 vm.position.set((Math.sin(bob)*.012*amp-lat*.0012)*h,(-Math.abs(Math.cos(bob))*.01*amp+Math.sin(t*.0018)*.0025-dip*.08*cm+ar*.02-corre*.03)*h,kick*1.2);
 vm.rotation.set((-lim(dx)*.6-corre*.12+kick*1.5)*h,(-lim(dy)*.8+corre*.35)*h,(lat*.0015+lim(dy)*.15+corre*.05)*h);
  if(A){vm.position.y+=(1-aim)*.012}vm.position.multiplyScalar(.4);
 // leva a alça de mira (ou a ocular) até o centro da tela
 if(A?.olho){const o=A.olho,k=vm.scale.x;vm.position.lerp(bola.center.set(-o.x*k,-o.y*k,-(sniper?.035:.11)-o.z*k),aim);vm.rotation.x*=1-aim;vm.rotation.y*=1-aim;vm.rotation.z*=1-aim}
 flashO=shot&&cfg.flash?1:flashO*Math.exp(-dt*14);if(flashO<.02)flashO=0;
 zm.hidden=!(lente>.5&&E[4]>0);
 {let alvo_=false;const fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);for(let j=1;j<8&&!alvo_;j++){const k=j*8;if(E[k+4]<=0)continue;const x=E[k]-E[0],z=E[k+2]-E[2],t_=x*fx+(E[k+1]-E[1]-.3)*fy+z*fz;if(t_>0&&Math.hypot(x-fx*t_,z-fz*t_)<.18&&Math.abs(E[1]+.8+fy*t_-E[k+1]-.45)<.45&&(!camera3||camera3.parede(orig.set(E[0],E[1]+.8,E[2]),dirC.set(fx,fy,fz),t_)>=t_))alvo_=true}
  abertura+=(JEITO[qual].sp+speed*4+ar*14+kick*900+trauma*10-aim*5-abertura)*ease(14);const g_=Math.round(Math.max(1,abertura));if(g_!==gAnt)$('x').style.setProperty('--g',(gAnt=g_)+'px');$('x').classList.toggle('alvo',alvo_);$('x').dataset.w=qual}
 if(lente!==lenteAntes){lenteAntes=lente;$('x').style.opacity=caido[0]?0:1-lente;const l=$('luneta');l.style.visibility=lente>0?'visible':'hidden';l.style.opacity=lente;l.firstElementChild.style.transform=`scale(${1.45-.45*lente})`}
 // ao mirar, a câmera se aproxima e passa para a 1ª pessoa
 const semMira=[0,1,5,7,8].includes(qual),atras=terceira&&(semMira||aim<.2)&&!!camera3&&!!eu,recuo=atras?camera3(cam,E,yaw,pitch,kick,semMira?1-aim*.35:1-aim*5):0;
 cam.updateMatrixWorld();
 // com a luneta, só interessa o que cabe no círculo dela
 {const d=lente>.98?.94*Math.min(innerWidth,innerHeight):0;janela.x=d?d/innerWidth:1;janela.y=d?d/innerHeight:1}visiveis(R,cam);rotulos.esconde();clarao(cam,atras?0:flashO,aim,lente>.5);campo.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
 for(const o of avatares)o.g.visible=false;
 for(const o of avatares)o.far.visible=false;
 const name=i=>i==0?(nick||'Você'):jogador(slots[i])?.nome??NPCS[slots[i]];
 for(let i=1;i<8;i++){const p=jogador(slots[i]),o=avatares[slots[i]];if(p?.fora&&deitado[i]){fisica.remover(deitado[i]);deitado[i]=null;eraVivo[i]=false}
  if(!p||!o||(!p.vivo&&!p.npc))continue;
  const e=linhas[i],dead=e[4]<=0;
  {const dx=e[0]-E[0],dz=e[2]-E[2],l=Math.hypot(dx,dz)||1;
  if(dead){if(eraVivo[i]){eraVivo[i]=false;if(deitado[i])fisica.chutar(deitado[i],...dirT[i],forcaM[i],altT[i]);else fisica?.morrer(o.g,...dirT[i],false,forcaM[i],altT[i]);deitado[i]=null}continue}eraVivo[i]=true;
  if(caido[i]||tombo[i]>0){deitado[i]??=fisica?.morrer(o.g,...dirT[i],false,forcaM[i],altT[i]);if(deitado[i]){deitado[i].idade=0;continue}}else if(deitado[i]){fisica.remover(deitado[i]);deitado[i]=null;o.sobe=.6}}
  const movendo=Math.hypot(e[0]-o.x,e[2]-o.z)>.003;if(movendo)o.w+=dt*14;o.x=e[0];o.z=e[2];
  bola.center.set(e[0],e[1]+.5,e[2]);if(Math.hypot(e[0]-E[0],e[2]-E[2])>=cfg.dist||!campo.intersectsSphere(bola))continue;
  const cx=caixaP;cx[0]=e[0]-.7;cx[1]=e[1];cx[2]=e[2]-.7;cx[3]=e[0]+.7;cx[4]=e[1]+1.3;cx[5]=e[2]+.7;if(!aparece(cx))continue;
  const d=Math.hypot(e[0]-E[0],e[2]-E[2]);if((o.longe=d>(movel?18:32)+(o.longe?-1:1))&&!dead){impostores.mostrar(o.far,o.c,e,cam.position);continue}
  if(!dead)rotulos.mostra(i,name(i),e,cam,camera3?.parede);
  o.g.visible=true;
  o.g.position.set(e[0],e[1]+(dead?.1:0),e[2]);o.sobe=Math.max(0,(o.sobe||0)-dt);soco[i]=Math.max(0,soco[i]-dt*3.5);const lev=Math.min(1,o.sobe/.6),agacha=lev*lev*(3-2*lev);o.g.position.y-=agacha*.16;o.g.rotation.set(-agacha*.55+soco[i]*.1*(Math.sin(e[3])*dirT[i][0]+Math.cos(e[3])*dirT[i][1]),e[3],0,'YXZ');X.anima(i,o,e,dt,dirT[i],t);o.andar(dead?null:e);
  o.acc+=dt;const passo=movel&&d>12?2:1;o.bit=(o.bit+1)%passo;if(!o.bit){o.anima(o.acc,armaDe(i),movendo,e[7]>.45?1:0,p.rl);o.acc=0}}
 if(eu){const morto=E[4]<=0,movendo=Math.hypot(E[0]-euX,E[2]-euZ)>.003;euX=E[0];euZ=E[2];if(movendo)euW+=dt*(speed>2.4?20:14);
  const chao=morto||caido[0]>0;
  if(chao&&!morto_){tMorte=0;const r=Math.random,a=Math.atan2(dirT[0][1],dirT[0][0])+(r()-.5)*3;morto_=fisica?.morrer(eu.g,Math.cos(a),Math.sin(a),!atras,1+r()*2.4,r());if(morto_)morto_.vista=[(r()<.5?-1:1)*(.4+r()),r()*.9-.3,1+r()*1.4,8+r()*8]}if(!chao&&morto_){fisica.remover(morto_);morto_=null}if(morto_&&!morto)morto_.idade=0;
  if(morto&&eraVivo[0]){eraVivo[0]=false;if(morto_){fisica.chutar(morto_,...dirT[0],forcaM[0],altT[0])}}if(!morto)eraVivo[0]=true;
  eu.g.visible=atras&&recuo>.35&&!chao;
  eu.g.position.set(E[0],E[1]+(morto?.1:0),E[2]);eu.g.rotation.set(morto?1.55:0,yaw,0,'YXZ');eu.andar(morto?null:[E[0],E[1],E[2],yaw]);if(eu.g.visible&&eu.andar.n!==eu.pisou){eu.pisou=eu.andar.n;S.toca(S.sorteia('passo',3),.35+.4*corre,.95+Math.random()*.1+.08*corre)}eu.anima(dt,qual,movendo,shot||tiroT>.3?1:0,rl>0?1:0);if(eu.g.visible)capa.passo(dt,eu.g);else capa.esconde()}
 fogo.passo(dt);explosao.passo(dt);barris?.passo(dt);ceuVivo(t);
 {const vivos_=[];for(let i=0;i<8;i++){const l=i?linhas[i]:E;if(l[4]>0)vivos_.push(l)}
  fisica?.arrastar((keys.KeyE|arrasta)&&E[4]>0,E[0],E[1],E[2],yaw);fisica?.passo(dt,vivos_,aparece);mundo?.passo(dt,E,!modo());if(A)A.vm.rotation.x=Math.max(0,-.55-pitch)*.35;quedas()}
 // morte em 1ª pessoa: a visão cai junto com a cabeça
 if((E[4]<=0||caido[0])&&!atras){tMorte+=dt;const k=Math.min(1,tMorte*1.5),q=k*k*(3-2*k);cam.position.y=camY+.8-.55*q;cam.rotation.set(pitch*(1-q)-.2*q,yaw,0);cam.updateMatrixWorld();visiveis(R,cam)}else tMorte=0;
 if(levanta>0&&E[4]>0&&!atras){levanta-=dt;const k=Math.max(0,levanta/.7);cam.position.y-=k*k*.6;cam.rotation.z+=k*k*.25;cam.rotation.x-=k*.3;cam.updateMatrixWorld();visiveis(R,cam)}
 if(X.quadro({dt,t,E,yaw,pitch,cam,ph,tm,ammo,hit,alt:altT[hit],dano,pente:ARMAS[qual].mag,rl:rl>0?1-rl/ARMAS[qual].rec:null,tiros,acertos,parede:camera3?.parede,linha:id=>id<0?null:linhas[slots.indexOf(id)],placar:()=>[0,1,2,3,4,5,6,7].filter(i=>!i||!jogador(slots[i])?.fora).map(i=>[String(i?jogador(slots[i])?.nome??NPCS[slots[i]]:nick||'Você'),E[i*8+5]])}))visiveis(R,cam);
 AR.quadro({dt,E,yaw,pitch,ph,qual,npcs:npcs&~chaoM,equipar,parede:camera3?.parede,linha:id=>linhas[slots.indexOf(id)]});if(hit&&altT[hit]>.68)AR.cabeca();
 capsulas?.passo(dt,w=>S.toca(w===1?'cartucho':S.sorteia('capsula',2),.35,w===2?.8:.92+Math.random()*.16),aparece);if(shot&&!atras&&lente<.5)capsulas?.solta(cam,E[1]+.008,ARMAS[qual].c);
 if(A){
 if(shot){tiros++;A.tf=0;S.tiro(ARMAS[qual].voz);
  {const cp=Math.cos(pitch);barris?.tiro(new THREE.Vector3(E[0],E[1]+.8,E[2]),new THREE.Vector3(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp))}
  if(ARMAS[qual].raio&&camera3){const cp=Math.cos(pitch),de=new THREE.Vector3(E[0],E[1]+.75,E[2]),r=new THREE.Vector3(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);let d=Math.min(30,camera3.parede(de,r,30));if(hit)d=Math.min(d,Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]));const p=de.addScaledVector(r,Math.max(.3,d-.1));explodir(p,0);AR.boom(p,qual===8?1.6:1.1)}if(!hit){S.toca('parede',.2,.9+Math.random()*.2,.08);if(Math.random()<.2)S.toca('zunido',.15,1.2,.1)}
  // o que cai no chão depois do tiro
  if(ARMAS[qual].low==='SNIPER1')S.toca('ferrolho',.6,1,.35)}if(rl>0&&!wasReload){S.toca('pente',.5,1,ARMAS[qual].rec*.3);const n=['rec_pistola','rec_saiga','rec_sniper'][ARMAS[qual].c];S.toca(n,.8,Math.max(.75,Math.min(1.25,S.duracao(n)/ARMAS[qual].rec)))}wasReload=rl>0;
 animarVm(A,dt,rl>0?1-rl/ARMAS[qual].rec:null);}
 const vivos=[1,2,3,4,5,6,7].filter(i=>!jogador(slots[i])?.fora);
 const rival=vivos.reduce((r,i)=>r===null||E[i*8+5]>E[r*8+5]?i:r,null);
 if(t-uh>(movel?100:50)&&(uh=t))HUD.atualizar({t,hp:Math.max(0,E[4]),ammo,qual,rl:rl>0?1-rl/ARMAS[qual].rec:null,yaw,x:E[0],z:E[2],tempo:ph==2?Math.ceil(tm):null,
  eu:E[5],rival:rival===null?null:{nome:name(rival),k:E[rival*8+5]},pos:1+vivos.filter(i=>E[i*8+5]>E[5]).length,total:vivos.length+1,
  inimigos:vivos.filter(i=>E[i*8+4]>0&&E[i*8+7]>.1).map(i=>[E[i*8],E[i*8+2]])});
 if(touch){botoes(E[4]>0&&!caido[0]&&ph==2,ammo<ARMAS[qual].mag&&rl<=0);const off=!(E[4]>0&&fisica?.perto(E[0],E[2]));botaoE.classList.toggle('off',off);if(off)arrasta=0}
 if(t-hud>120){hud=t;
 if(ph==3){const rank=[0,...vivos].map(i=>[name(i),E[i*8+5]]).sort((a,b)=>b[1]-a[1]);if(srv.vencedor!=null)$('top').textContent=(srv.vencedor===meu?'Você':srv.players[srv.vencedor].nome)+' venceu a Corrida de Armas!';end+=.13;$('mid').textContent='';if(end>10)podio.mostra(rank)}
 else {end=0;podio.some();const txt=String(ph==1?Math.ceil(tm):E[4]<=0?'Você quebrou!':caido[0]?'Caído! Um jogador precisa ficar perto por 5 s':''),el=$('mid');if(el.textContent!==txt)el.textContent=txt}
 }
 vm.visible=E[4]>0&&!caido[0]&&lente<.98&&!atras&&!X.voando;
 {$('x').classList.toggle('mirando',aim>.5);$('x').style.opacity=caido[0]?0:1-lente}
 if(ph!==3)pulou=false;
 const cena=vitoria(dt,ph===3&&!pulou,cam,()=>{const l=[0,...vivos].map(i=>({i,abates:E[i*8+5]})).sort((a,b)=>b.abates-a.abates).slice(0,3).map((r,n)=>({...r,lugar:n+1,nome:name(r.i),e:[...E.subarray(r.i*8,r.i*8+8)],o:r.i===0?eu:avatares[slots[r.i]],arma:r.i===0?qual:armaDe(r.i)}));for(const w of l){w.e[4]=100;w.e[7]=0}return l.reverse()},camera3?.parede);
 if(cena){vm.visible=false;rotulos.esconde();podio.some();}
 for(const id of['hud','top','mid','x'])$(id).style.visibility=cena?'hidden':'';
 if(cena){janela.x=janela.y=1;visiveis(R,cam)}seguirSol(E[0],camY,E[2]);desenha()};
const pontos=()=>play?[0,1,2,3,4,5,6,7].filter(i=>!i||!jogador(slots[i])?.fora).map(i=>({x:ents[i*8],z:ents[i*8+2],k:ents[i*8+5],vivo:ents[i*8+4]>0,cor:i?'#ff4a3d':'#78aefc',nome:i?jogador(slots[i])?.nome??NPCS[slots[i]]:nick||'Você'})):[];
montarMenu({API,apiEsc,pontos,jogando:()=>play,pronto:()=>loaded,
 trocarApi:v=>{try{localStorage.setItem('api',v);sessionStorage.removeItem('semgpu')}catch{}guardar();location.reload()},
 perfil:i=>{document.querySelector(`#or [data-k="pre"][data-v="${i}"]`)?.click()}});
R.setAnimationLoop(t=>{try{laco(t)}catch(e){console.error(e);if(falhas++<3)$('fps').textContent='Erro: '+String(e.message||e).slice(0,120)}});
// a placa de vídeo caiu: reabre no modo seguro
R.backend.device?.addEventListener('uncapturederror',e=>{console.error(e.error.message);if(!seguro){try{sessionStorage.setItem('semgpu','1');sessionStorage.removeItem('carregando')}catch{}location.reload()}});
R.backend.device?.lost.then(i=>{if(i.reason==='destroyed')return;try{sessionStorage.setItem('semgpu','1')}catch{}location.reload()});
R.domElement.addEventListener('webglcontextlost',()=>{try{sessionStorage.setItem('carregando','1')}catch{}location.reload()});
