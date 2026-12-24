import './inicio.js';
import './pacote.js';
import {usarChao} from './pernas.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PRE} from './config.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {ARMAS,arma,MODELOS,base,personagem,fuzilDe,maos} from './armas.js';
import {conectar,NPCS,trioNpc} from './net.js';
import {olho,suave} from './mira.js';
import {otimizar,visiveis as visiveis_,aparece,janela,contagem,ajuste} from './otim.js';
import {impostores,sombra,porSombra as porSombra_,corpo} from './extra.js';
import {criarTerceira} from './terceira.js';
import {criarSons}from './sons.js';
import {criarBots}from './bots.js';
import './atualiza.js';
import {quadro,periodo} from './ritmo.js';

import {baixa,etapa,aviso,pronto,falha} from './carrega.js';
import {criarMundo} from './mundo.js';
import {vitoria} from './vitoria.js';
import * as HUD from './hud.js';
import {criarClarao,clarao,ultra,corComClarao} from './clarao.js';
import {criarTrilha,criarPodio,criarNomes,criarAmbiente} from './festa.js';
import {criarFisica} from './fisica.js';
import {criarCinema} from './cinema.js';
import {criarCartuchos} from './cartuchos.js';
import {criarOpcoes} from './opcoes.js';
import {criarExtras} from './extras.js';
import {criarArsenal} from './arsenal.js';
import {montarMenu} from './menu.js';
import {P,botaoResumo} from './perf.js';

const visiveis=P.f('Corte de oclusão',visiveis_),porSombra=P.f('Sombras dos personagens',porSombra_);
let seguro=false;try{seguro=sessionStorage.getItem('carregando')==='1';sessionStorage.setItem('carregando','1')}catch{}
const S=criarSons(),trilha=criarTrilha(),podio=criarPodio(),rotulos=criarNomes();let ambiente=null,fila=0,impacto=0,faseM=0;
const X=criarExtras(S);
rotulos.mostra=P.f('Nomes dos jogadores',rotulos.mostra);X.quadro=P.f('HUD e avisos',X.quadro);X.anima=P.f('Animação extra',X.anima);impostores.mostrar=P.f('Impostores',impostores.mostrar);
let nick='';try{nick=localStorage.getItem('nick')||''}catch{}
const inicia=()=>{try{ac??=new AudioContext();ac.resume();S.ligar(ac);trilha.ligar(ac)}catch{}};addEventListener('pointerdown',inicia);
let yawS=0,apertou=0,miraS=0,faseS=0,bate=0,girou=0,cansaco=0,vidaS=100,recS=0;const passoS=[0,0,0,0,0,0,0,0],antes=[],fogoS=[0,0,0,0,0,0,0,0],vivoS=[];
let ac;
let passada=0,balX=0,balY=0,corre=0,ar=0;
const $=id=>document.getElementById(id);
const movel=matchMedia('(pointer:coarse)').matches;
let cfg={filtro:0,cont:1,...PRE[movel?0:1]};try{Object.assign(cfg,JSON.parse(localStorage.getItem('gfx6')))}catch{}
if(seguro)Object.assign(cfg,{hd:0,ref:0,aa:0,ef:0,filtro:1,res:65,luz:0,tex:1});
let apiEsc='auto';try{apiEsc=localStorage.getItem('api')||'auto'}catch{}
let gpu=false;try{if(!seguro&&!location.search.includes('webgl')&&(location.search.includes('webgpu')||apiEsc==='webgpu'||(apiEsc==='auto'&&!movel))&&!sessionStorage.getItem('semgpu'))gpu=!!await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})}catch{}
const criaR=async w=>{const r=new THREE.WebGPURenderer({antialias:!!cfg.aa,powerPreference:'high-performance',forceWebGL:w});await r.init();return r};
let R;try{R=await criaR(!gpu)}catch(e){console.warn('WebGPU falhou, usando WebGL',e);R=await criaR(true)}
const API=R.backend.isWebGPUBackend?'WebGPU':'WebGL';
R.toneMapping=THREE.NeutralToneMapping;
let PMAX=cfg.res/100,escala=PMAX;R.setPixelRatio(escala);R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.02,200);cam.rotation.order='YXZ';
onresize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
const cine=criarCinema(R,scene,cam),desenha=()=>{if(!document.getElementById('carga')&&!document.getElementById('menu').hidden)return;if(location.search.includes('semfiltro'))return R.render(scene,cam);try{cine.render(cfg.ef,cfg.filtro)}catch(e){console.warn(e);cfg.ef=0;cfg.filtro=1;R.setRenderTarget(null);R.render(scene,cam)}};let capsulas=null,mola=0,molaV=0,trauma=0,hpAntes=100,yawA=0,pitchA=0;
const motor=WebAssembly.instantiateStreaming(fetch('motor/engine.wasm?v=8'));
const ceu=await new THREE.TextureLoader().loadAsync('luz/ceu.webp');ceu.mapping=THREE.EquirectangularReflectionMapping;ceu.colorSpace=THREE.SRGBColorSpace;scene.background=ceu;
const light=()=>new THREE.HemisphereLight(0xbcd6ff,0x5c4632,1.15);scene.add(light());

const {instance:{exports:W}}=await motor;
const simW=P.f('Motor: simulação',(...a)=>W.sim(...a)),stepW=P.f('Motor: passo do jogo',(...a)=>W.step(...a));
const F=(p,l)=>new Float32Array(W.memory.buffer,p,l);
// a memória do motor é fixa: as visões são criadas uma vez só
const ents=F(W.ents(),64),game=F(W.game(),8),linhas=Array.from({length:8},(_,i)=>ents.subarray(i*8,i*8+8));
let mapa3d,mundo=null;
try{MeshoptDecoder.useWorkers(Math.max(1,Math.min(4,(navigator.hardwareConcurrency||4)-1)))}catch{}
const texs=[],gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);const andamento=etapa;gl.loadAsync=async url=>gl.parseAsync(await baixa(url),'modelos/');let ready=false,queued=false,mixer,acts={},box;
const loading=(async()=>{
 const map=andamento((await gl.loadAsync(`modelos/mapa.glb`)).scene);const S=.5;map.scale.setScalar(S);map.position.set(-8.4*S,-.8*S,4.3*S);map.traverse(o=>{const m=o.material;if(!m)return;m.side=THREE.DoubleSide;m.metalness=0;if(m.map){m.map.anisotropy=cfg.tex;texs.push(m.map)}});scene.add(map);map.updateMatrixWorld(true);const troca=new Map();map.traverse(o=>{const m=o.material;if(!m||m.isMeshBasicMaterial)return;let n=troca.get(m);
  if(!n){n=new THREE.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,vertexColors:m.vertexColors,normalMap:movel?null:m.normalMap,emissive:m.emissive,emissiveMap:m.emissiveMap,aoMap:m.aoMap});if(m.map)n.colorNode=corComClarao;troca.set(m,n)}o.material=n});map.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false});
 const T=F(W.tris(),2600000),v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],e=new THREE.Triangle();let n=0;
 map.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:p.count;for(let i=0;i<N&&n<2599990;i+=3){v.forEach((q,j)=>q.fromBufferAttribute(p,I?I.getX(i+j):i+j).applyMatrix4(o.matrixWorld));if(e.set(...v).getArea()<.0004)continue;for(const q of v){T[n++]=q.x;T[n++]=q.y;T[n++]=q.z}}});
 W.load(n);camera3=criarTerceira(T,n);camera3.parede=P.f('Raios nas paredes',camera3.parede);reforco=criarBots(camera3.parede);HUD.mapa(T,n);fisica=criarFisica(scene,camera3.parede);usarChao(camera3.parede);fisica.passo=P.f('Física dos corpos',fisica.passo);mapa3d=map;criarMundo(gl,scene,camera3.parede,ARMAS,pegar).then(m=>mundo=m,e=>console.error(e));
 otimizar(map);box=true;
})();
const vm=new THREE.Group();cam.add(vm);scene.add(cam);let armas=[],qual=0,A=null,flashO=0;
const sol=new THREE.DirectionalLight(0xffd29a,2.4);sol.position.set(5,6,2.5);scene.add(sol);scene.environment=scene.background;scene.environmentIntensity=.25;
let viva=!matchMedia('(pointer:coarse)').matches;try{const s=localStorage.getItem('viva');if(s)viva=s==='1'}catch{}
document.querySelector('.painel.op')?.insertAdjacentHTML('beforeend','<label>Iluminação viva (sombras)<select id="viva"><option value="1">Ligada</option><option value="0">Desligada</option></select></label>');
{const e=document.getElementById('viva');if(e){e.value=viva?'1':'0';e.onchange=()=>{try{localStorage.setItem('viva',e.value)}catch{}location.reload()}}}
if(viva){R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMappingExposure=1.15;sol.color.set(0xffc47a);sol.position.set(9,11,5);sol.castShadow=true;const c=sol.shadow.camera;c.left=c.bottom=-18;c.right=c.top=18;c.far=45;sol.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);sol.shadow.bias=-.0004;sol.shadow.normalBias=.03;scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=.85})}
criarClarao(cam);
const jogador=g=>srv?.players[g];
// 3 armas diferentes por vida; NPCs usam uma semente igual em todos os aparelhos
const trio=s=>{const l=ARMAS.map((_,i)=>i),r=[];for(let k=0;k<3;k++){s=(s*9301+49297)%233280;r.push(l.splice(Math.floor(s/233280*l.length),1)[0])}return r};
let inv=[0,1,2];const sortear=()=>{inv=trio(Math.floor(Math.random()*233280));equipar(inv[0])};
const trioDe=i=>{const p=jogador(slots[i]);return npcs>>i&1?trioNpc(slots[i],p?.deaths|0,p?.kills|0):p?.inv??[p?.wp|0]};
const armaDe=i=>i===0?qual:i<0?0:npcs>>i&1?trioDe(i)[0]:(jogador(slots[i])?.wp|0)%ARMAS.length;
const vivoAntes=new Array(8).fill(false);
function quedas(){for(let i=0;i<8;i++){const b=i*8,v=ents[b+4]>0;if(!v&&vivoAntes[i]&&mundo){mundo.largar(ents[b],ents[b+1],ents[b+2],i?trioDe(i):inv)}if(v&&!vivoAntes[i]&&!i)sortear();vivoAntes[i]=v}}
// troca a arma da mão pela escolhida no chão e devolve a antiga
const pegar=w=>{const s=Math.max(0,inv.indexOf(qual)),velha=inv[s];if(inv.includes(w)){equipar(w);return null}inv[s]=w;equipar(w);return velha};
let play=false; // antes de equipar(), que roda já na carga
const equipar=i=>{qual=(i+ARMAS.length)%ARMAS.length;const a=ARMAS[qual];W.weapon(a.mag,a.cool,a.dano,a.rec);if(play)S.toca('troca',.6);if(!armas.length)return;A=armas[qual];vm.clear();vm.add(A.vm);A.mixer.stopAllAction();A.acts.parado.reset().play()};
// meu = meu lugar na sala (0 a 7); os outros 7 ocupam as posições 1 a 7 do motor
const caixaP=new Float32Array(6);let avatares=[],meu=0,slots=[0,1,2,3,4,5,6,7],npcs=0;
let corpos=[];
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
let puloAntes=0;const altT=new Array(8).fill(.5),dirT=Array.from({length:8},()=>[0,1]);
function impactos(dt,pular){const E=ents;for(let i=0;i<8;i++){const b=i*8,hp=E[b+4],meu_=i===0||npcs>>i&1,dano=hpI[i]-hp;hpI[i]=hp;
  if(hp>0&&dano>0){let de=-1,m=1e9;for(let j=0;j<8;j++){if(j===i||E[j*8+4]<=0||(j?E[j*8+7]<=.3:!shotFlag))continue;const r=Math.hypot(E[j*8]-E[b],E[j*8+2]-E[b+2]);if(r<m){m=r;de=j}}
   const w=ARMAS[armaDe(de)].c,perna=de===0?altT[i]<.34:Math.random()<.18;if(de!==0)altT[i]=.25+Math.random()*.45;forcaM[i]=FORCA[w];
   if(de>=0){const x=E[b]-E[de*8],z=E[b+2]-E[de*8+2],l=Math.hypot(x,z)||1;dirT[i]=[x/l,z/l];const c=i?deitado[i]:morto_;if(c)fisica.chutar(c,x/l,z/l,FORCA[w],altT[i])}
   if(meu_&&de>=0){const x=E[b]-E[de*8],z=E[b+2]-E[de*8+2],l=Math.hypot(x,z)||1;EMP[i][0]+=x/l*FORCA[w];EMP[i][1]+=z/l*FORCA[w];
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
colidir=P.f('Colisão entre corpos',colidir);impactos=P.f('Impactos e quedas',impactos);renascer=P.f('Renascimento',renascer);
let terceira=false;try{terceira=localStorage.getItem('terceira')==='1'}catch{}
let eu=null,reforco=null,camera3=null,euX=0,euZ=0,euW=0;
const botao3=document.createElement('button');botao3.className='t';botao3.id='tv';botao3.hidden=true;botao3.textContent='3ª';botao3.setAttribute('aria-label','Trocar entre 1ª e 3ª pessoa');botao3.style.cssText='left:56px;top:8px;width:40px;height:40px';document.body.append(botao3);
const alternar=()=>{terceira=!terceira;botao3.classList.toggle('on',terceira);try{localStorage.setItem('terceira',terceira?'1':'0')}catch{}};
botao3.classList.toggle('on',terceira);botao3.onpointerdown=e=>{e.preventDefault();alternar()};
addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&play)alternar()});
let montar=()=>{};
criarCartuchos(gl,scene).then(c=>capsulas=c,e=>console.error(e));
const gun=(async()=>{const[as,ms]=await Promise.all([Promise.all(ARMAS.map(a=>arma(gl,a).then(andamento))),Promise.all(MODELOS.map(n=>base(gl,n).then(andamento)))]);
 if(movel)for(const r of[...as.map(a=>a.cena),...ms])r.traverse(o=>{const m=o.material;if(o.isMesh&&!m.isMeshLambertMaterial)o.material=new THREE.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity})});
 for(const r of ms)r.traverse(o=>{const m=o.material;if(o.isMesh&&m.map){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.22}});
 armas=as;armas.forEach((a,i)=>a.olho=olho(a,ARMAS[i].low==='SNIPER1'));const medidas={},dados=armas.map((a,i)=>medidas[ARMAS[i].arq]??=maos(a)),fuzis=armas.map(fuzilDe);HUD.armas(fuzis,ARMAS);const rec=ARMAS.map(a=>a.rec);
  const npc=ms,fz=fuzis;
 const criar=c=>{const p=personagem(npc[c],c,fz,dados,rec);p.anima=P.f('Animação dos personagens',p.anima);p.g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(p.g);const s=sombra(scene),um=p.g.updateMatrixWorld;p.g.updateMatrixWorld=f=>{if(p.g.visible)um.call(p.g,f)};return{...p,c,s,far:impostores.sprite(scene),bit:0,acc:0,x:0,z:0,w:0}};
 montar=()=>{if(eu){if(eu.c===meu%3)return;scene.remove(eu.g,eu.far,eu.s)}eu=criar(meu%3)};
 avatares=Array.from({length:8},(_,g)=>criar(g%3));impostores.gerar(R,avatares.slice(0,3));corpos=npc.map(corpo);for(const c of corpos){scene.add(c.g);const um=c.g.updateMatrixWorld;c.g.updateMatrixWorld=f=>{if(c.g.visible)um.call(c.g,f)}}montar();equipar(qual)})();
equipar(0);
let aim=0,aiming=0,mira=0,lente=0;
cine.render=P.f('Envio do desenho',cine.render);
const campo=new THREE.Frustum(),mat4=new THREE.Matrix4(),bola=new THREE.Sphere(new THREE.Vector3(),1.2);
const touch=matchMedia('(pointer:coarse)').matches,keys={},id=Math.random().toString(36).slice(2);
let yaw=0,pitch=0,pulou=false,fire=0,end=0,t0=performance.now(),wasReload=false,joy=[0,0],jump=0,reload=0;
let mortes=0,srv=null,rede=null,match=null,hits=[],tirosNpc=[],shotFlag=0;
let camY=0,fov=80,roll=0,bob=0,kick=0,dip=0,turn=0,speed=0,px=0,py=0,pz=0,vyS=0;
let sens=1,cm=1,incl=1;for(const[i,set]of[['os',v=>sens=v],['oc',v=>cm=v],['oi',v=>incl=v],['ob',v=>R.toneMappingExposure=v],['ot',v=>document.documentElement.style.setProperty('--k',v)]]){try{const v=localStorage.getItem(i);if(v!==null)$(i).value=v}catch{}set(+$(i).value);$(i).oninput=()=>{set(+$(i).value);try{localStorage.setItem(i,$(i).value)}catch{}}}
{const n=$('nick');n.value=nick;n.oninput=()=>{nick=n.value.trim();try{localStorage.setItem('nick',nick)}catch{}}}
oncontextmenu=e=>e.preventDefault();
const aplicar=()=>{PMAX=escala=cfg.res/100;R.setPixelRatio(escala);cam.far=cfg.dist;$('fps').style.visibility=cfg.cont?'':'hidden';cam.updateProjectionMatrix();scene.environment=cfg.ref?scene.background:null;ultra.value=cfg.luz;sol.intensity=viva?3.6:cfg.luz?3:2.4;scene.environmentIntensity=cfg.luz?.5:.25;for(const t of texs)if(t.anisotropy!==cfg.tex){t.anisotropy=cfg.tex;t.needsUpdate=true}};
// a suavização das bordas só muda recriando o desenhista: recarrega e volta ao mesmo lugar
const aaInicial=cfg.aa;
criarOpcoes(cfg,()=>{try{localStorage.setItem('gfx6',JSON.stringify(cfg))}catch{}aplicar();$('recarregar').hidden=cfg.aa===aaInicial});
$('recarregar').onclick=()=>{guardar();location.reload()};
// posição guardada: recarregar a página (ou atualizar) não tira o jogador do lugar
function guardar(){if(!play||ents[4]<=0)return;try{sessionStorage.setItem('pos',JSON.stringify({t:Date.now(),p:[ents[0],ents[1],ents[2]],yaw,pitch,qual}))}catch{}}
function retomar(){try{const s=JSON.parse(sessionStorage.getItem('pos'));sessionStorage.removeItem('pos');if(!s||Date.now()-s.t>120000||!s.p.every(Number.isFinite))return;ents.set(s.p,0);yaw=s.yaw;pitch=s.pitch;[px,py,pz]=s.p;camY=s.p[1];equipar(s.qual)}catch{}}
addEventListener('pagehide',guardar);addEventListener('visibilitychange',()=>document.hidden&&guardar());setInterval(guardar,1000);
cfg.filtro=0;aplicar();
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
zm.onpointerdown=e=>{zm.setPointerCapture(e.pointerId);arrZ(e)};zm.onpointermove=e=>{if(zm.hasPointerCapture(e.pointerId))arrZ(e)};
addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')mudaZoom(1);if(e.key==='-')mudaZoom(-1)});
const look=(dx,dy,s)=>{s*=sens*(lente>.5?Math.max(.08,fov/80):1-.5*aim);yaw-=dx*s;pitch=Math.max(-1.1,Math.min(1.5,pitch-dy*s));turn+=dx*s;if(dx||dy)pulou=true};
onblur=()=>{for(const k in keys)keys[k]=0;fire=aiming=jump=reload=0;$('ta').classList.remove('on')};onkeydown=e=>{keys[e.code]=1;const d=['Digit1','Digit2','Digit3'].indexOf(e.code);if(d>=0&&play)equipar(inv[d]);const n=['Digit4','Digit5','Digit6'].indexOf(e.code);if(n>=0&&play)mundo?.escolher(n)};onwheel=e=>{if(play&&document.pointerLockElement)lente>.5?mudaZoom(-Math.sign(e.deltaY)):equipar(inv[(inv.indexOf(qual)+Math.sign(e.deltaY)+3)%3])};onkeyup=e=>keys[e.code]=0;onmouseup=e=>{if(touch)return;if(e.button==0)fire=0;if(e.button==2)aiming=0};
onmousedown=e=>{if(touch||!play||e.target!==R.domElement)return;if(!document.pointerLockElement)return travar();if(e.button==0)fire=1;if(e.button==2)aiming=1};
// se o navegador negar a captura do mouse, arrastar também gira a câmera
onmousemove=e=>{if(document.pointerLockElement||(play&&e.buttons&&e.target===R.domElement&&!touch))look(e.movementX,e.movementY,.0022)};
const hold=(el,down,move,up)=>{el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.p=e.pointerId;el.x=e.clientX;el.y=e.clientY;down?.(e)};el.onpointermove=e=>{if(el.p===e.pointerId){move?.(e);el.x=e.clientX;el.y=e.clientY}};el.onpointerup=el.onpointercancel=e=>{if(el.p===e.pointerId){el.p=null;up?.()}}};
const stick=e=>{const r=$('pad').getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.hypot(x,y);if(l>56){x*=56/l;y*=56/l;l=56}
 const m=l<6?0:Math.min(1,(l-6)/44);joy=l?[x/l*m,y/l*m]:[0,0];$('knob').style.transform=`translate(calc(-50% + ${x*.7}px),${y*.7}px)`};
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
olha('ta',()=>{aiming^=1;$('ta').classList.toggle('on',!!aiming);navigator.vibrate?.(15)});olha('tj',()=>jump=1,()=>jump=0);olha('tr',()=>reload=1,()=>reload=0);olha('tw',()=>equipar(inv[(inv.indexOf(qual)+1)%3]));
const botaoE=document.createElement('button');botaoE.className='t off';botaoE.id='te';botaoE.hidden=true;botaoE.textContent='Puxar';document.body.append(botaoE);olha('te',()=>arrasta=1,()=>arrasta=0);
let entrou=false;const begin=s=>{vivoAntes.fill(false);X.reset();AR.reset();tiros=acertos=0;conta();ct_.hidden=false;W.start();NASC=linhas.map(l=>[l[0],l[1],l[2]]);hpAnt.fill(0);hpI.fill(0);caido.fill(0);deitado.fill(null);EMP.forEach(v=>v.fill(0));morreuEm.length=0;eraVivo.fill(false);fisica?.limpar();W.place(s);play=true;hits=[];tirosNpc=[];$('b').hidden=true;$('menu').hidden=true;$('x').hidden=false;$('x').innerHTML='<i></i><i></i><i></i><i></i>';if(touch)for(const i of['pad','tw','tf','tf2','tj','tr','ta','tv','te'])$(i).hidden=false;yaw=ents[3];pitch=0;end=0;[px,py,pz]=ents;$('mn').hidden=!touch;if(!entrou){entrou=true;retomar()}};
let loaded=false,arrived=false;
const aquecer=()=>{const volta=[];scene.traverse(o=>{if(!o.visible||o.frustumCulled){volta.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false}});
 cam.position.set(0,12,25);cam.lookAt(0,0,0);
 for(const a of armas){vm.clear();vm.add(a.vm);a.acts.parado.reset().play();a.mixer.update(0);a.vm.traverse(o=>{if(!o.visible){volta.push([o,false,o.frustumCulled]);o.visible=true}});desenha()}
 for(const[o,v,f]of volta.reverse()){o.visible=v;o.frustumCulled=f}equipar(qual)};
Promise.all([loading,gun]).then(async()=>{await pronto(aquecer);loaded=true;performance.mark('jogo-pronto');try{sessionStorage.removeItem('carregando')}catch{}$('b').textContent='Jogar'},e=>{falha();$('b').textContent='Erro ao carregar';console.error(e)});
const cheia=()=>{if(!matchMedia('(pointer:coarse)').matches&&!navigator.maxTouchPoints)return;const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(f&&!document.fullscreenElement)Promise.resolve(f.call(d,{navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
$('b').onclick=async()=>{cheia();if(play)return touch?voltar():travar();if(queued)return;queued=true;inicia();if(!touch)travar();$('b').textContent='Entrando…';
 await Promise.all([loading,gun]);rede=conectar({estado,snapshot,tique,status:t=>{if(t!=='online')$('estado').textContent=t}})};
const estado=()=>{const E=ents,f=shotFlag;shotFlag=0;const d={nome:nick,eu:meu,match,wp:qual,inv,rl:game[3]>0?1:0,fire:f,hits:hits.splice(0),npc:[],tirosNpc:tirosNpc.splice(0),queda};queda=0;
 if(play){Object.assign(d,{x:E[0],y:E[1],z:E[2],yaw:E[3]});for(let i=1;i<8;i++)if(npcs>>i&1&&E[i*8+4]>0)d.npc.push([slots[i],E[i*8],E[i*8+1],E[i*8+2],E[i*8+3],E[i*8+7]>.45?1:0])}
 return d};
const mortesDe=new Array(8).fill(0);
const redeStat={n:0,soma:0,max:0,ant:0};
const snapshot=d=>{{const a=performance.now();if(redeStat.ant){const x=a-redeStat.ant;redeStat.n++;redeStat.soma+=x;redeStat.max=Math.max(redeStat.max,x)}redeStat.ant=a}const novo=d.match!==match,troquei=d.you!==meu;
 if(novo)visto=d.feed.at(-1)?.n??0;
 for(const k of d.feed)if(k.n>visto){visto=k.n;HUD.kill(d.players[k.k].nome,d.players[k.v].nome,ARMAS[k.w%ARMAS.length].nome,k.k===d.you,k.v===d.you);X.abate(k.k===d.you,k.v===d.you,d.players[k.k].nome,d.players[k.v].nome,k.k);if(k.k===d.you&&k.v!==d.you)AR.abate(k.v)}
 srv=d;meu=d.you;const antigo=slots,copia=linhas.map(l=>l.slice());slots=[meu,...[0,1,2,3,4,5,6,7].filter(g=>g!==meu)];
 // se meu lugar mudou, cada um leva a própria posição para a nova linha do motor
 if(troquei)for(let i=1;i<8;i++){const j=antigo.indexOf(slots[i]);if(j>0)linhas[i].set(copia[j])}
 npcs=0;if(rede?.host)for(let i=1;i<8;i++)if(d.players[slots[i]].npc)npcs|=1<<i;simW(npcs);
 montar();const eu_=d.players[meu],e=ents;
 if(novo||troquei||!play){match=d.match;mortes=eu_.deaths;d.players.forEach((p,g)=>mortesDe[g]=p.deaths);begin(meu)}
 else{if(eu_.deaths>mortes){e[4]=0;e[6]=3.1}else if(e[4]>0&&eu_.hp>0){if(eu_.hp<e[4]){e[7]=.5;kick+=.02}e[4]=eu_.hp}mortes=eu_.deaths}
 $('estado').textContent=`${d.players.filter(p=>!p.npc&&!p.fora).length} jogador(es) reais na partida`};
// posições e vida dos outros, vindas da sala
const sincroniza=dt=>{const E=ents;for(let i=1;i<8;i++){const p=jogador(slots[i]),e=linhas[i];if(!p)continue;
  if(npcs>>i&1){if(p.deaths>mortesDe[p.g]){e[4]=0;e[6]=3.1}else if(e[4]>0&&p.hp>0)e[4]=p.hp}
  else{if(!p.vivo){e[4]=0;e[7]=0;mortesDe[p.g]=p.deaths;continue}const k=e[4]>0&&Math.hypot(p.x-e[0],p.z-e[2])<3?Math.min(1,dt*15):1;e[0]+=(p.x-e[0])*k;e[1]+=(p.y-e[1])*k;e[2]+=(p.z-e[2])*k;e[3]=p.yaw;e[4]=p.hp;e[7]=p.fire?.5:Math.max(0,e[7]-dt)}
  mortesDe[p.g]=p.deaths;e[5]=p.kills}
 E[5]=jogador(meu)?.kills??0};
const tirosDosNpcs=()=>{const H=F(W.npcHits(),17);for(let q=0;q<H[0];q++)if(!caido[H[1+q*2]]&&(reforco?.viu(H[1+q*2])??true))tirosNpc.push([slots[H[1+q*2]],slots[H[2+q*2]]])};
// aba escondida não desenha: o host continua movendo os NPCs pelo relógio em segundo plano
const tique=dt=>{if(!document.hidden||!play||!rede?.host)return;sincroniza(dt);if(srv.phase!==2)return;
 game[0]=2;game[1]=srv.timer;stepW(dt,0,0,yaw,pitch,0,0,0);reforco?.(dt,ents,npcs,true);renascer();impactos(dt,0);colidir();tirosDosNpcs()};
let visto=0,delay=0,shown=0,pending=false,quadros=0,soma=0,ultimo=0,hud=0;
const measure=start=>{if(pending||quadros%30)return;pending=true;const done=()=>{delay=performance.now()-start;pending=false};
 const dev=R.backend.device,g=R.backend.gl;if(dev)dev.queue.onSubmittedWorkDone().then(done);else{const s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();const poll=()=>{if(g.getSyncParameter(s,g.SYNC_STATUS)===g.SIGNALED){g.deleteSync(s);done()}else setTimeout(poll,4)};setTimeout(poll,4)}};
const ritmo=t=>{if(ultimo){soma+=t-ultimo;quadros++}ultimo=t;if(t-shown<1000||!quadros)return;shown=t;const ms=soma/quadros;soma=0;quadros=0;
 $('fps').textContent=`${Math.round(1000/ms)} FPS · ${API} · ${delay.toFixed(0)} ms · ${Math.round(escala*100)}% · blocos ${contagem.v}/${contagem.t}`;
 if(!play)return;const alvo=cfg.fps?Math.min(periodo(),cfg.fps===30?33.4:16.7):16.7;
 lentos=ms>alvo*1.15?lentos+1:0;bons=ms<alvo*1.05?bons+1:0;let nova=cfg.auto?escala:PMAX;
 // o detalhe ao longe se ajusta sempre; a resolução só se a opção estiver ligada, e por último
 if(lentos>=3){lentos=0;if(cfg.auto)nova=Math.max(Math.min(.6,PMAX),escala-.15)}
 if(bons>=10){bons=0;if(cfg.auto&&escala<PMAX)nova=Math.min(PMAX,escala+.1);else if(ajuste.nivel)ajuste.nivel--}
 if(nova!==escala){escala=nova;R.setPixelRatio(escala)}};
let dano=0,tiros=0,acertos=0,gAnt=0;
const ct_=document.createElement('div');ct_.id='tiros';ct_.hidden=true;document.body.append(ct_);const conta=()=>ct_.textContent=`Tiros ${tiros} · Acertos ${acertos}`;
const rumo=new THREE.Vector3();
const livre=(de,x,y,z,d)=>!camera3||camera3.parede(de,rumo.set(x,y,z).divideScalar(d),d)>=d-.1;
function explodir(p,dono){const E=ents,alvos=[];for(let j=0;j<8;j++){const b=j*8;if(j===dono||E[b+4]<=0)continue;const x=E[b]-p.x,y=E[b+1]+.45-p.y,z=E[b+2]-p.z,d=Math.hypot(x,y,z)||.01;if(d<3&&livre(p,x,y,z,d))alvos.push({d,j,x,z})}
 const ids=[];for(const{d,j,x,z}of alvos.sort((a,b)=>a.d-b.d).slice(0,3)){const l=Math.hypot(x,z)||1,dano=Math.min(100,Math.round(125*(1-d/3.3))),id=slots[j];ids.push(id);
  if(dono)tirosNpc.push([slots[dono],id,dano]);else hits.push([id,dano,1]);dirT[j]=[x/l,z/l];altT[j]=.4;forcaM[j]=3.4;
  if(d<2&&(!j||npcs>>j&1)){EMP[j][0]+=x/l*3;EMP[j][1]+=z/l*3;if(!caido[j]){caido[j]=.001;preso[j]=[E[j*8],E[j*8+2]]}}}
 fisica?.explodir(p.x,p.y,p.z,3);trauma=Math.min(1,trauma+Math.max(0,1-Math.hypot(p.x-E[0],p.z-E[2])/8));S.em('tiro_saiga',p.x,p.z,E,yaw,2.5,.45);return ids}
function facada(){const E=ents,de=new THREE.Vector3(E[0],E[1]+.6,E[2]);for(let j=1;j<8;j++){const b=j*8;if(E[b+4]<=0)continue;const x=E[b]-E[0],z=E[b+2]-E[2],d=Math.hypot(x,z)||.01;
  if(d>1.1||Math.abs(E[b+1]-E[1])>.6||(-Math.sin(yaw)*x-Math.cos(yaw)*z)/d<.6||!livre(de,x,0,z,d))continue;
  hits.push([slots[j],100,1]);dirT[j]=[x/d,z/d];altT[j]=.6;forcaM[j]=2.4;return slots[j]}return null}
const AR=criarArsenal(scene,S,explodir,facada);
let tiroT=0,levanta=0,abertura=4,lenteAntes=-1,uh=0,lentos=0,bons=0;
let falhas=0,banco=null;const laco=t=>{if(banco?.quadro(t))return;if(!quadro(t,!play?30:cfg.fps))return;if(!play){zm.hidden=true;trilha.passo(0,0);rotulos.esconde();podio.some()}ritmo(t);if(play&&$('menu').hidden)P.ini();const start=performance.now(),dt=Math.max(.001,Math.min(.05,(t-t0)/1000));t0=t;
 if(!play){janela.x=janela.y=1;flashO=0;clarao(cam,0,0,false);vm.visible=false;mira=aim=lente=0;$('luneta').style.visibility='hidden';for(const o of[...avatares,...corpos,...(eu?[eu]:[])]){o.g.visible=false;if(o.s)o.s.visible=false}if(box&&$('carga')){const a=t*.00006;cam.position.set(Math.cos(a)*30,11+Math.sin(a*2)*4,Math.sin(a)*30);cam.lookAt(0,2,0);visiveis(R,cam);cine.giro.value.set(0,0);cine.zoom.value=cine.dano.value=0;desenha()}return}
 const E=ents,G=game;if($('hud').hidden){$('hud').hidden=$('top').hidden=$('mid').hidden=false}
 sincroniza(dt);
 if(srv&&srv.phase){G[0]=srv.phase;G[1]=srv.timer}
 const f=(keys.KeyW|0)-(keys.KeyS|0)-joy[1],s=(keys.KeyD|0)-(keys.KeyA|0)+joy[0],run=!aiming&&(keys.ShiftLeft||-joy[1]>.92),lento=(1-.45*aim)*(1-.45*ferido)*(E[4]<35?.85:1);ferido=Math.max(0,ferido-dt*.6);
 let chaoM=0;for(let i=1;i<8;i++)if(caido[i])chaoM|=1<<i;W.down?.(chaoM);
 const pular=(keys.Space|0)|jump,chao_=caido[0]>0,vel_=chao_?0:lento*(run?.74:1);
 stepW(dt,f*vel_,s*vel_,yaw,pitch,chao_?0:fire,chao_||puloAntes&&!vyS?0:pular,(keys.KeyR|0|reload)|(run?2:0));
 renascer();impactos(dt,pular);colidir();
 const[ph,tm,ammo,rl,shot,hit]=G;
 const final=ph===2&&G[1]<=24?1:0,batida=trilha.passo(ph,G[1])*(final?1:.35);if(shot)trilha.abaixa();impacto*=Math.exp(-dt*5);
 // sons de dano, morte, inimigos, virada, cansaço e ambiente
 {const v=E[4],jogando=ph===2;
  if(ph!==faseM){if(ph===1||(ph===2&&faseM!==1))S.toca('comeco',.7);if(ph===3)S.toca('fim',.8);faseM=ph}
  if(jogando&&v<vidaS){S.toca('levou',.6);S.toca(S.sorteia('dano',3),.8,1,.05);if(v<=0)S.toca('morte',1,1,.15)}vidaS=v;
  for(let j=1;j<8;j++){const e=j*8,f=E[e+7]>.45&&E[e+4]>0?1:0,d=Math.hypot(E[e]-E[0],E[e+2]-E[2]);if(f&&!fogoS[j]){S.em('tiro_longe',E[e],E[e+2],E,yaw,1.6,.95+Math.random()*.1);if(d<7&&Math.random()<.35)S.toca('zunido',.25,.9+Math.random()*.3,.04)}fogoS[j]=f;
   // passos dos outros, de onde eles estão
   const a=antes[j]||(antes[j]=[E[e],E[e+2]]),andou=Math.hypot(E[e]-a[0],E[e+2]-a[1]);a[0]=E[e];a[1]=E[e+2];
   if(E[e+4]>0&&andou>.004&&andou<.3&&d<10&&(passoS[j]-=andou)<=0){passoS[j]=.75;S.em(S.sorteia('passo',3),E[e],E[e+2],E,yaw,1.2,.9+Math.random()*.15)}
   if(jogando&&shot&&vivoS[j]&&E[e+4]<=0){S.toca('abate',.6);impacto=1;molaV-=.5}vivoS[j]=E[e+4]>0}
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
 mira=Math.max(0,Math.min(1,mira+(quer?dt/(sniper?.55:.2):-dt/(sniper?.3:.16))));aim=suave(0,1,mira);lente=sniper?suave(.78,1,mira):0;if(hit){const d_=Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]);altT[hit]=E[1]+.8+Math.tan(pitch)*d_-E[hit*8+1];acertos++}
 if(hit){const d=Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]);dano=qual===1?(d<5?50:d<10?34:24):qual===0&&altT[hit]>.72?50:ARMAS[qual].dano;hits.push([slots[hit],dano])}if(shot){shotFlag=1;kick+=.007}
 const vx=(E[0]-px)/dt,vz=(E[2]-pz)/dt,vy=(E[1]-py)/dt;px=E[0];py=E[1];pz=E[2];
 const sp=E[4]>0?Math.min(9,Math.hypot(vx,vz)):0,lat=Math.max(-8,Math.min(8,vx*Math.cos(yaw)-vz*Math.sin(yaw))),ease=r=>1-Math.exp(-dt*r);
 speed+=(sp-speed)*ease(10);if(vyS<-6&&Math.abs(vy)<.5&&E[4]>0){queda=Math.min(100,Math.round((-vyS-6)*14));ferido=1;trauma=1}
 if(vyS<-3&&Math.abs(vy)<.5){molaV-=Math.min(1.6,-vyS*.28);S.toca(S.sorteia('passo',3),1,.7)}
 if(vyS<.5&&vy>2&&E[4]>0)S.toca(S.sorteia('passo',3),.7,1.35);ar+=((Math.abs(vy)>1.5?1:0)-ar)*ease(10);tiroT=shot||fire?.6:Math.max(0,tiroT-dt);corre+=((run&&speed>2.4&&!tiroT?1:0)-corre)*ease(tiroT?25:7);vyS=vy;molaV+=(-140*mola-15*molaV)*dt;mola+=molaV*dt;const dip=-mola*4;
 if(E[4]<hpAntes&&E[4]>0)ferido=1;if(E[4]<hpAntes&&E[4]>0)trauma=Math.min(1,trauma+(hpAntes-E[4])/40);hpAntes=E[4];trauma=Math.max(0,trauma-dt*1.8);kick*=Math.exp(-dt*12);
 const tn=t*.001,ruido=Math.sin(tn*1.3)*.5+Math.sin(tn*2.9+1.7)*.3+Math.sin(tn*.47+4)*.2;
 bob+=dt*speed*1.9*(1+.14*ruido);const amp=Math.min(1,speed/2.5)*cm*(1-.8*aim)*(1+.4*Math.sin(tn*3.7)*Math.sin(tn*.83))*(Math.sin(bob)>0?1.18:.82);
 const p=Math.floor((bob*2+1.571)/6.283);if(p!==passada){passada=p;molaV-=Math.random()*.22*corre*cm;kick+=(Math.random()-.5)*.012*corre*cm;if(speed>.75&&ar<.5)S.toca(S.sorteia('passo',3),.35+.4*corre,.95+Math.random()*.1+.08*corre)}
 const vg=turn/dt;turn=0;roll+=(-Math.max(-1,Math.min(1,vg/6))*.014*cm*incl*(1-aim)-roll)*ease(8);
 fov+=((X.cfg.fov-25*aim)*(1-lente)+114.6*Math.atan(.839/zoom)*lente+(speed*.35+corre*11+batida*2.2-impacto*6)*cm*(1-aim)-fov)*ease(12);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 camY=Math.abs(E[1]-camY)>.6?E[1]:camY+(E[1]-camY)*ease(18);cam.position.set(E[0],camY+(E[4]>0?.8:.15)+Math.sin(bob*2)*(.022+.028*corre)*amp-dip*.17*cm,E[2]);const lado=Math.sin(bob)*(.016+.016*corre)*amp;cam.position.x+=Math.cos(yaw)*lado;cam.position.z-=Math.sin(yaw)*lado;const T=t*.001,treme=trauma*trauma*cm,solto=cm*(1-.85*aim)*X.respirar(lente>.5&&!!(keys.ShiftLeft||keys.ShiftRight),dt);
 cam.rotation.set(pitch+kick+(Math.sin(T*1.6)*.0035+Math.sin(T*3.7)*.0012)*solto-corre*.02*cm+Math.sin(bob*2)*.006*corre*amp+Math.sin(T*47)*.025*treme,
  yaw+(Math.sin(T*.9)*.003+Math.sin(T*2.3)*.0015)*solto+Math.sin(bob)*.006*corre*amp+Math.sin(T*39+1)*.02*treme,roll+Math.sin(T*53)*.035*treme);
 // borrão: quanto a câmera girou em 1/90 s, mais o rastro radial da corrida
 const dYaw=Math.atan2(Math.sin(yaw-yawA),Math.cos(yaw-yawA)),obt=1/40/dt,abre=cam.fov*Math.PI/180,lim2=v=>Math.max(-.07,Math.min(.07,v));yawA=yaw;
 cine.giro.value.set(lim2(dYaw*obt/(abre*cam.aspect)),lim2((pitch-pitchA)*obt/abre)).multiplyScalar(1-aim);pitchA=pitch;
 cine.zoom.value=(corre*.09+batida*.025+impacto*.07)*(1-aim);cine.tempo.value=T%1;cine.dano.value=E[4]>0?Math.max(trauma,(35-E[4])/35):1;
 vm.scale.setScalar(.4);
 const h=1-.85*aim,dy=yaw-balY,dx=pitch-balX;balY+=dy*ease(11);balX+=dx*ease(11);const lim=v=>Math.max(-.09,Math.min(.09,v));
 vm.position.set((Math.sin(bob)*.012*amp-lat*.0012)*h,(-Math.abs(Math.cos(bob))*.01*amp+Math.sin(t*.0018)*.0025-dip*.08*cm+ar*.02-corre*.03)*h,kick*1.2);
 vm.rotation.set((-lim(dx)*.6-corre*.12+kick*1.5)*h,(-lim(dy)*.8+corre*.35)*h,(lat*.0015+lim(dy)*.15+corre*.05)*h);
  if(A){vm.position.y+=(1-aim)*.012}vm.position.multiplyScalar(.4);
 // leva a alça de mira (ou a ocular) até o centro da tela
 if(A?.olho){const o=A.olho,k=vm.scale.x;vm.position.lerp(bola.center.set(-o.x*k,-o.y*k,-(sniper?.035:.11)-o.z*k),aim);vm.rotation.x*=1-aim;vm.rotation.y*=1-aim;vm.rotation.z*=1-aim}
 flashO=shot&&cfg.flash?1:flashO*Math.exp(-dt*14);if(flashO<.02)flashO=0;
 zm.hidden=!(lente>.5&&E[4]>0);
 {let alvo_=false;const fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);for(let j=1;j<8&&!alvo_;j++){const k=j*8;if(E[k+4]<=0)continue;const x=E[k]-E[0],z=E[k+2]-E[2],t_=x*fx+(E[k+1]-E[1]-.3)*fy+z*fz;if(t_>0&&Math.hypot(x-fx*t_,z-fz*t_)<.18&&Math.abs(E[1]+.8+fy*t_-E[k+1]-.45)<.45&&(!camera3||camera3.parede(orig.set(E[0],E[1]+.8,E[2]),dirC.set(fx,fy,fz),t_)>=t_))alvo_=true}
  abertura+=(4+speed*4+ar*14+kick*900+trauma*10-aim*5-abertura)*ease(14);const g_=Math.round(Math.max(1,abertura));if(g_!==gAnt)$('x').style.setProperty('--g',(gAnt=g_)+'px');$('x').classList.toggle('alvo',alvo_)}
 if(lente!==lenteAntes){lenteAntes=lente;$('x').style.opacity=caido[0]?0:1-lente;const l=$('luneta');l.style.visibility=lente>0?'visible':'hidden';l.style.opacity=lente;l.firstElementChild.style.transform=`scale(${1.45-.45*lente})`}
 // ao mirar, a câmera se aproxima e passa para a 1ª pessoa
 const atras=terceira&&aim<.5&&!!camera3&&!!eu,recuo=atras?camera3(cam,E,yaw,pitch,kick,1-aim*2):0;
 cam.updateMatrixWorld();
 // com a luneta, só interessa o que cabe no círculo dela
 {const d=lente>.98?.94*Math.min(innerWidth,innerHeight):0;janela.x=d?d/innerWidth:1;janela.y=d?d/innerHeight:1}visiveis(R,cam);S.eco(ambiente?.(dt,cam,camera3?.parede)??0);rotulos.esconde();clarao(cam,atras?0:flashO,aim,lente>.5);campo.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
 for(const o of avatares)o.g.visible=false;
 for(const o of avatares)o.far.visible=o.s.visible=false;
 const name=i=>i==0?(nick||'Você'):jogador(slots[i])?.nome??NPCS[slots[i]];
 for(let i=1;i<8;i++){const p=jogador(slots[i]),o=avatares[slots[i]];if(p?.fora&&deitado[i]){fisica.remover(deitado[i]);deitado[i]=null;eraVivo[i]=false}
  if(!p||!o||(!p.vivo&&!p.npc))continue;
  const e=linhas[i],dead=e[4]<=0;
  {const dx=e[0]-E[0],dz=e[2]-E[2],l=Math.hypot(dx,dz)||1;
  if(dead){if(eraVivo[i]){eraVivo[i]=false;if(deitado[i])fisica.chutar(deitado[i],...dirT[i],forcaM[i],altT[i]);else fisica?.morrer(o.g,...dirT[i],false,forcaM[i],altT[i]);deitado[i]=null}continue}eraVivo[i]=true;
  if(caido[i]){deitado[i]??=fisica?.morrer(o.g,...dirT[i],false,forcaM[i],altT[i]);if(deitado[i]){deitado[i].idade=0;continue}}else if(deitado[i]){fisica.remover(deitado[i]);deitado[i]=null;o.sobe=.6}}
  const movendo=Math.hypot(e[0]-o.x,e[2]-o.z)>.003;if(movendo)o.w+=dt*14;o.x=e[0];o.z=e[2];
  bola.center.set(e[0],e[1]+.5,e[2]);if(Math.hypot(e[0]-E[0],e[2]-E[2])>=cfg.dist||!campo.intersectsSphere(bola))continue;
  const cx=caixaP;cx[0]=e[0]-.7;cx[1]=e[1];cx[2]=e[2]-.7;cx[3]=e[0]+.7;cx[4]=e[1]+1.3;cx[5]=e[2]+.7;if(!aparece(cx))continue;
  porSombra(o.s,o.c,e);
  
  const d=Math.hypot(e[0]-E[0],e[2]-E[2]);if((o.longe=d>(movel?8:16)+(o.longe?-1:1))&&!dead){impostores.mostrar(o.far,o.c,e,cam.position);continue}
  if(!dead)rotulos.mostra(i,name(i),e,cam,camera3?.parede);
  o.g.visible=true;
  o.g.position.set(e[0],e[1]+(dead?.1:0),e[2]);o.sobe=Math.max(0,(o.sobe||0)-dt);o.g.rotation.set(o.sobe*o.sobe*3.5,e[3],0,'YXZ');X.anima(i,o,e,dt,dirT[i],t);if(dead||!o.bit)o.andar(dead?null:e);
  o.acc+=dt;const passo=movel?(d<5?1:2):(d<8?1:2);o.bit=(o.bit+1)%passo;if(!o.bit){o.anima(o.acc,armaDe(i),movendo,e[7]>.45?1:0,p.rl);o.acc=0}}
 if(eu){const morto=E[4]<=0,movendo=Math.hypot(E[0]-euX,E[2]-euZ)>.003;euX=E[0];euZ=E[2];if(movendo)euW+=dt*(speed>2.4?20:14);
  const chao=morto||caido[0]>0;
  if(chao&&!morto_){tMorte=0;const r=Math.random,a=Math.atan2(dirT[0][1],dirT[0][0])+(r()-.5)*3;morto_=fisica?.morrer(eu.g,Math.cos(a),Math.sin(a),!atras,1+r()*2.4,r());if(morto_)morto_.vista=[(r()<.5?-1:1)*(.4+r()),r()*.9-.3,1+r()*1.4,8+r()*8]}if(!chao&&morto_){fisica.remover(morto_);morto_=null}if(morto_&&!morto)morto_.idade=0;
  if(morto&&eraVivo[0]){eraVivo[0]=false;if(morto_){fisica.chutar(morto_,...dirT[0],forcaM[0],altT[0])}}if(!morto)eraVivo[0]=true;
  eu.g.visible=atras&&recuo>.35&&!chao;eu.s.visible=false;
  if(atras&&!morto)porSombra(eu.s,meu%3,E);
  eu.g.position.set(E[0],E[1]+(morto?.1:0),E[2]);eu.g.rotation.set(morto?1.55:0,yaw,0,'YXZ');eu.andar(morto?null:[E[0],E[1],E[2],yaw]);eu.anima(dt,qual,movendo,shot||tiroT>.3?1:0,rl>0?1:0)}
 {const vivos_=[];for(let i=0;i<8;i++){const l=i?linhas[i]:E;if(l[4]>0)vivos_.push(l)}
  fisica?.arrastar((keys.KeyE|arrasta)&&E[4]>0,E[0],E[1],E[2],yaw);fisica?.passo(dt,vivos_,aparece);mundo?.passo(dt,E);if(A)A.vm.rotation.x=Math.max(0,-.55-pitch);quedas()}
 // morte em 1ª pessoa: a visão cai junto com a cabeça
 if((E[4]<=0||caido[0])&&morto_&&!atras){tMorte+=dt;const P=morto_.P,[rl_,rp,vq,fq]=morto_.vista,k=Math.min(1,tMorte*vq),bal=Math.sin(tMorte*fq)*.18*Math.exp(-tMorte*3);cam.position.lerp(bola.center.set(P[6],P[7]+.09,P[8]),k*k*(3-2*k));cam.rotation.set(pitch*(1-k)+rp*k+bal,yaw+bal*rl_,rl_*k*k+bal);cam.updateMatrixWorld();visiveis(R,cam)}
 if(levanta>0&&E[4]>0&&!atras){levanta-=dt;const k=Math.max(0,levanta/.7);cam.position.y-=k*k*.6;cam.rotation.z+=k*k*.25;cam.rotation.x-=k*.3;cam.updateMatrixWorld();visiveis(R,cam)}
 if(X.quadro({dt,t,E,yaw,pitch,cam,ph,tm,ammo,hit,alt:altT[hit],dano,pente:ARMAS[qual].mag,rl:rl>0?1-rl/ARMAS[qual].rec:null,tiros,acertos,parede:camera3?.parede,linha:id=>id<0?null:linhas[slots.indexOf(id)],placar:()=>[0,1,2,3,4,5,6,7].filter(i=>!i||!jogador(slots[i])?.fora).map(i=>[String(i?jogador(slots[i])?.nome??NPCS[slots[i]]:nick||'Você'),E[i*8+5]])}))visiveis(R,cam);
 AR.quadro({dt,E,yaw,pitch,ph,qual,npcs:npcs&~chaoM,equipar,parede:camera3?.parede,linha:id=>linhas[slots.indexOf(id)]});if(hit&&altT[hit]>.68)AR.cabeca();
 capsulas?.passo(dt,w=>S.toca(w===1?'cartucho':S.sorteia('capsula',2),.35,w===2?.8:.92+Math.random()*.16),aparece);if(shot&&!atras&&lente<.5)capsulas?.solta(cam,E[1]+.008,ARMAS[qual].c);
 if(A){const{acts,mixer}=A,some=()=>acts.fogo.isRunning()||acts.recarga.isRunning();
 if(shot){tiros++;conta();acts.recarga.stop();acts.fogo.reset().play();S.tiro(ARMAS[qual].voz);
  if(ARMAS[qual].raio&&camera3){const cp=Math.cos(pitch),de=new THREE.Vector3(E[0],E[1]+.75,E[2]),r=new THREE.Vector3(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);let d=Math.min(30,camera3.parede(de,r,30));if(hit)d=Math.min(d,Math.hypot(E[hit*8]-E[0],E[hit*8+2]-E[2]));const p=de.addScaledVector(r,Math.max(.3,d-.1));explodir(p,0);AR.boom(p)}if(!hit){S.toca('parede',.2,.9+Math.random()*.2,.08);if(Math.random()<.2)S.toca('zunido',.15,1.2,.1)}
  // o que cai no chão depois do tiro
  if(ARMAS[qual].low==='SNIPER1')S.toca('ferrolho',.6,1,.35)}if(rl>0&&!wasReload){acts.fogo.stop();acts.recarga.reset().setDuration(ARMAS[qual].rec).play();S.toca('pente',.5,1,ARMAS[qual].rec*.3);const n=['rec_pistola','rec_saiga','rec_sniper'][ARMAS[qual].c];S.toca(n,.8,Math.max(.75,Math.min(1.25,S.duracao(n)/ARMAS[qual].rec)))}wasReload=rl>0;
 const anda=speed>.75&&ar<.5&&!tiroT;if(some()){acts.parado.stop();acts.andar.stop()}else{const q=anda?acts.andar:acts.parado,o=anda?acts.parado:acts.andar;if(!q.isRunning()){o.fadeOut(.15);q.reset().fadeIn(.15).play()}}mixer.update(dt)}
 const vivos=[1,2,3,4,5,6,7].filter(i=>!jogador(slots[i])?.fora);
 const rival=vivos.reduce((r,i)=>r===null||E[i*8+5]>E[r*8+5]?i:r,null);
 if(t-uh>(movel?100:50)&&(uh=t))HUD.atualizar({t,hp:Math.max(0,E[4]),ammo,qual,rl:rl>0?1-rl/ARMAS[qual].rec:null,yaw,x:E[0],z:E[2],tempo:ph==2?Math.ceil(tm):null,
  eu:E[5],rival:rival===null?null:{nome:name(rival),k:E[rival*8+5]},pos:1+vivos.filter(i=>E[i*8+5]>E[5]).length,total:vivos.length+1,
  inimigos:vivos.filter(i=>E[i*8+4]>0&&E[i*8+7]>.1).map(i=>[E[i*8],E[i*8+2]])});
 if(touch){botoes(E[4]>0&&!caido[0]&&ph==2,ammo<ARMAS[qual].mag&&rl<=0);const off=!(E[4]>0&&fisica?.perto(E[0],E[2]));botaoE.classList.toggle('off',off);if(off)arrasta=0}
 if(t-hud>120){hud=t;
 if(ph==3){const rank=[0,...vivos].map(i=>[name(i),E[i*8+5]]).sort((a,b)=>b[1]-a[1]);end+=.13;$('mid').textContent='';if(end>10)podio.mostra(rank)}
 else {end=0;podio.some();const txt=String(ph==1?Math.ceil(tm):E[4]<=0?'Você quebrou!':caido[0]?'Caído! Um jogador precisa ficar perto por 5 s':''),el=$('mid');if(el.textContent!==txt)el.textContent=txt}
 }
 vm.visible=E[4]>0&&!caido[0]&&lente<.98&&!atras&&!X.voando;
 corpos.forEach((c,i)=>{c.g.visible=i===meu%3&&E[4]>0&&pitch<-.45&&!atras;if(!c.g.visible)return;c.g.position.set(E[0]+Math.sin(yaw)*.12,camY,E[2]+Math.cos(yaw)*.12);c.g.rotation.y=yaw;c.andar(bob*1.6,Math.min(1,speed/2))});
 if(ph!==3)pulou=false;
 const cena=vitoria(dt,ph===3&&!pulou,cam,()=>{const l=[0,...vivos].map(i=>({i,abates:E[i*8+5]})).sort((a,b)=>b.abates-a.abates).slice(0,3).map((r,n)=>({...r,lugar:n+1,nome:name(r.i),e:[...E.subarray(r.i*8,r.i*8+8)],o:r.i===0?eu:avatares[slots[r.i]],arma:r.i===0?qual:armaDe(r.i)}));for(const w of l){w.e[4]=100;w.e[7]=0}return l.reverse()},camera3?.parede);
 if(cena){vm.visible=false;rotulos.esconde();podio.some();for(const c of corpos)c.g.visible=false}
 for(const id of['hud','top','mid','x'])$(id).style.visibility=cena?'hidden':'';
 if(cena){janela.x=janela.y=1;visiveis(R,cam)}desenha();measure(start)};
const pontos=()=>play?[0,1,2,3,4,5,6,7].filter(i=>!i||!jogador(slots[i])?.fora).map(i=>({x:ents[i*8],z:ents[i*8+2],k:ents[i*8+5],vivo:ents[i*8+4]>0,cor:i?'#ff4a3d':'#78aefc',nome:i?jogador(slots[i])?.nome??NPCS[slots[i]]:nick||'Você'})):[];
montarMenu({API,apiEsc,pontos,banco,jogando:()=>play,pronto:()=>loaded,
 trocarApi:v=>{try{localStorage.setItem('api',v);sessionStorage.removeItem('semgpu')}catch{}guardar();location.reload()},
 perfil:i=>{document.querySelector(`#or [data-k="pre"][data-v="${i}"]`)?.click()}});
botaoResumo(()=>({API,cfg,escala,info:R.info.render,blocos:`${contagem.v}/${contagem.t}`}));
R.setAnimationLoop(t=>{try{laco(t);P.fim()}catch(e){console.error(e);if(falhas++<3)$('fps').textContent='Erro: '+String(e.message||e).slice(0,120)}});
// a placa de vídeo caiu: reabre no modo seguro
R.backend.device?.addEventListener('uncapturederror',e=>{console.error(e.error.message);if(!seguro){try{sessionStorage.setItem('semgpu','1');sessionStorage.removeItem('carregando')}catch{}location.reload()}});
R.backend.device?.lost.then(i=>{if(i.reason==='destroyed')return;try{sessionStorage.setItem('semgpu','1')}catch{}location.reload()});
R.domElement.addEventListener('webglcontextlost',()=>{try{sessionStorage.setItem('carregando','1')}catch{}location.reload()});
