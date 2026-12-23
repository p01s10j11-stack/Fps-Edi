import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PRE,ITENS,MODOS} from './config.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {ARMAS,NOMES,arma,MODELOS,base,personagem,fuzilDe,maos} from './armas.js';
import {entrar} from './net.js';
import {dados as bake,aplicarLuz} from './luz.js';
import {olho,suave} from './mira.js';
import {otimizar,visiveis,contagem} from './otim.js';
import {impostores,sombra,porSombra,oclusor,bracos} from './extra.js';
import './atualiza.js';
import {baixa,etapa,pronto,falha} from './carrega.js';
import * as HUD from './hud.js';
import {lights} from 'three/tsl';
let ac;const som=(dur,freq,vol)=>{if(!ac)return;const n=ac.sampleRate*dur|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(ac.destination);s.start()};
let passada=0,balX=0,balY=0,corre=0,ar=0;
const $=id=>document.getElementById(id);
const movel=matchMedia('(pointer:coarse)').matches;
let cfg={...PRE[movel?0:1]};try{Object.assign(cfg,JSON.parse(localStorage.getItem('gfx3')))}catch{}
const R=new THREE.WebGPURenderer({antialias:!!cfg.aa,powerPreference:'high-performance',forceWebGL:location.search.includes('webgl')});await R.init();R.toneMapping=THREE.NeutralToneMapping;
let PMAX=cfg.res/100,escala=PMAX;R.setPixelRatio(escala);R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.02,200);cam.rotation.order='YXZ';
onresize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
const sky=document.createElement('canvas');sky.width=512;sky.height=256;{const k=sky.getContext('2d'),I=k.createImageData(512,256),D=I.data;
const hs=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=hs(i,j),b=hs(i+1,j),c=hs(i,j+1),d=hs(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y)=>{let s=0,a=.5;for(let o=0;o<5;o++){s+=a*nz(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
for(let y=0;y<256;y++){const el=(.5-y/256)*Math.PI,up=Math.sin(el);for(let x=0;x<512;x++){let r=120,g=125,b=128;
 if(up>0){const az=x/512*6.2832,q=Math.cos(el)/(up+.12),px=Math.cos(az)*q*1.3,py=Math.sin(az)*q*1.3,w=fbm(px*.7,py*.7),d=fbm(px+w*2,py+w*2),c=sm(.46,.75,d)*sm(0,.12,up),sh=sm(.55,.9,d),t=Math.pow(up,.45);
  r=190-140*t;g=215-105*t;b=240-50*t;r+=(255-sh*85-r)*c;g+=(255-sh*78-g)*c;b+=(255-sh*62-b)*c}
 const p=(y*512+x)*4;D[p]=r;D[p+1]=g;D[p+2]=b;D[p+3]=255}}k.putImageData(I,0,0);const sx=(Math.atan2(.35,.45)/6.2832+.5)*512,sy=(.5-Math.asin(.73)/Math.PI)*256,g=k.createRadialGradient(sx,sy,2,sx,sy,45);g.addColorStop(0,'#fffef0');g.addColorStop(.12,'#fff3c4');g.addColorStop(1,'#ffdc8000');k.fillStyle=g;k.fillRect(sx-45,sy-45,90,90)}
scene.background=new THREE.CanvasTexture(sky);scene.background.mapping=THREE.EquirectangularReflectionMapping;scene.background.colorSpace=THREE.SRGBColorSpace;
const light=()=>new THREE.HemisphereLight(0xdfeaff,0x6a5a48,1.5);scene.add(light());

const {instance:{exports:W}}=await WebAssembly.instantiateStreaming(fetch('motor/engine.wasm?v=3'));
const F=(p,l)=>new Float32Array(W.memory.buffer,p,l);
// a memória do motor é fixa: as visões são criadas uma vez só
const ents=F(W.ents(),64),game=F(W.game(),8),linhas=Array.from({length:8},(_,i)=>ents.subarray(i*8,i*8+8));
const texs=[],gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);const andamento=etapa;gl.loadAsync=async url=>gl.parseAsync(await baixa(url),'modelos/');let ready=false,queued=false,mixer,acts={},box;
const loading=(async()=>{
 const map=andamento((await gl.loadAsync(`modelos/mapa.glb?v=${(await bake)?.mapa??0}`)).scene);const S=.45;map.scale.setScalar(S);map.position.y=.25*S;map.traverse(o=>{const m=o.material;if(!m)return;m.side=THREE.DoubleSide;m.metalness=0;if(m.map){m.map.anisotropy=cfg.tex;texs.push(m.map)}});scene.add(map);map.updateMatrixWorld(true);await aplicarLuz(map);map.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false});
 const T=F(W.tris(),2600000),v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],e=new THREE.Triangle();let n=0;
 map.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:p.count;for(let i=0;i<N&&n<2599990;i+=3){v.forEach((q,j)=>q.fromBufferAttribute(p,I?I.getX(i+j):i+j).applyMatrix4(o.matrixWorld));if(e.set(...v).getArea()<.01)continue;for(const q of v){T[n++]=q.x;T[n++]=q.y;T[n++]=q.z}}});
 W.load(n);HUD.mapa(T,n);otimizar(map,scene);if(!movel&&cfg.flash)sombras(map);box=true;
})();
const vm=new THREE.Group();cam.add(vm);scene.add(cam);let armas=[],qual=0,A=null,flashO=0;
const sol=new THREE.DirectionalLight(0xffe2b8,1.3);sol.position.set(3,5,2);scene.add(sol);scene.environment=scene.background;scene.environmentIntensity=.25;
// clarão: foco largo saindo do cano, com sombra (paredes bloqueiam a luz)
const luz=new THREE.SpotLight(0xffa040,0,14,1.25,.6,1.4);luz.position.set(.22,-.2,-.15);luz.target.position.set(0,-.05,-4);cam.add(luz,luz.target);
const clarao=!movel&&!!cfg.flash;R.shadowMap.enabled=clarao;luz.visible=clarao;luz.castShadow=true;luz.shadow.mapSize.set(512,512);luz.shadow.camera.near=.05;luz.shadow.bias=-.002;luz.shadow.normalBias=.03;luz.shadow.autoUpdate=false;luz.shadow.needsUpdate=true;
// o mapa continua com o bake e passa a receber SOMENTE a luz do clarão
function sombras(map){const so=lights([luz]),feitos=new Map();map.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;const a=o.material;let b=feitos.get(a);
 if(!b){if(a.isMeshBasicMaterial){b=new THREE.MeshLambertNodeMaterial();for(const k of['name','map','color','side','alphaTest','transparent','opacity','lightMap','lightMapIntensity'])if(a[k]!=null)b[k]=a[k];b.envMap=null;b.lightsNode=so}else b=a;feitos.set(a,b)}o.material=b})}
const names=['Você','Falcão','Lobo','Víbora','Corvo','Urso','Tigre','Águia'];
const equipar=i=>{qual=(i+ARMAS.length)%ARMAS.length;const a=ARMAS[qual];W.weapon(a.mag,a.cool,a.dano,a.rec);[...$('armas').children].forEach((b,k)=>b.classList.toggle('on',k===qual));if(!armas.length)return;A=armas[qual];vm.clear();vm.add(A.vm);A.mixer.stopAllAction();A.acts.parado.reset().play()};
let bots=[],avatares=[],meu=0;try{meu=Math.max(0,Math.min(2,+localStorage.getItem('char')||0))}catch{}
let armasFP=[];
let montar=()=>{};
const gun=(async()=>{const[as,ms]=await Promise.all([Promise.all(ARMAS.map(a=>arma(gl,a).then(andamento))),Promise.all(MODELOS.map(n=>base(gl,n).then(andamento)))]);
 if(movel)for(const r of[...as.map(a=>a.cena),...ms])r.traverse(o=>{const m=o.material;if(o.isMesh&&!m.isMeshLambertMaterial)o.material=new THREE.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity})});
 armas=as;armas.forEach((a,i)=>a.olho=olho(a,i===2));const dados=armas.map(maos),fuzis=armas.map(fuzilDe);HUD.armas(fuzis,ARMAS);const rec=ARMAS.map(a=>a.rec);
 const criar=c=>{const p=personagem(ms[c],c,fuzis,dados,rec);p.g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(p.g);const s=sombra(scene),um=p.g.updateMatrixWorld;p.g.updateMatrixWorld=f=>{if(p.g.visible)um.call(p.g,f)};return{...p,c,s,oc:oclusor(scene),far:impostores.sprite(scene),bit:0,acc:0,x:0,z:0,w:0}};
 montar=()=>{for(const o of bots)scene.remove(o.g,o.oc,o.far,o.s);const outros=[0,1,2].filter(c=>c!==meu);bots=Array.from({length:7},(_,i)=>criar(outros[i%2]))};
 avatares=[0,1,2].map(criar);impostores.gerar(R,avatares);armasFP=ms.map(bracos);montar();equipar(qual)})();
ARMAS.forEach((a,i)=>{const b=document.createElement('button');b.textContent=a.nome;b.onclick=()=>equipar(i);$('armas').append(b)});equipar(0);
let aim=0,aiming=0,mira=0,lente=0;
const campo=new THREE.Frustum(),mat4=new THREE.Matrix4(),bola=new THREE.Sphere(new THREE.Vector3(),1.2);
const touch=matchMedia('(pointer:coarse)').matches,keys={},id=Math.random().toString(36).slice(2);
let yaw=0,pitch=0,fire=0,end=0,t0=performance.now(),play=false,wasReload=false,joy=[0,0],jump=0,reload=0;
let mortes=0,srv=null,rede=null,entrando=false,match=0,hits=[],slots=[],shotFlag=0,multi=false,tomados=[];
let camY=0,fov=80,roll=0,bob=0,kick=0,dip=0,turn=0,speed=0,px=0,py=0,pz=0,vyS=0;
let sens=1,cm=1;for(const[i,set]of[['os',v=>sens=v],['oc',v=>cm=v],['ob',v=>R.toneMappingExposure=v],['ot',v=>document.documentElement.style.setProperty('--k',v)]]){try{const v=localStorage.getItem(i);if(v!==null)$(i).value=v}catch{}set(+$(i).value);$(i).oninput=()=>{set(+$(i).value);try{localStorage.setItem(i,$(i).value)}catch{}}}
const abas=[...document.querySelectorAll('nav button')],secs=document.querySelectorAll('section');let modo=0;try{modo=+localStorage.getItem('modo')||0}catch{}
const escolher=i=>{modo=i;W.setMode(i);$('desc').textContent=MODOS[i].desc;[...$('modos').children].forEach((b,j)=>b.classList.toggle('on',i===j));try{localStorage.setItem('modo',i)}catch{}};
MODOS.forEach((m,i)=>{const b=document.createElement('button');b.textContent=m.nome;b.onclick=()=>{if(!play)escolher(i)};$('modos').append(b)});escolher(MODOS[modo]?modo:0);
$('sair').onclick=()=>location.reload();
const pintar=()=>{[...$('chars').children].forEach((b,i)=>{b.classList.toggle('on',i===meu);b.disabled=tomados.includes(i)})};
const trocar=c=>{if(c===meu||tomados.includes(c))return;meu=c;try{localStorage.setItem('char',c)}catch{}montar();pintar()};
NOMES.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>trocar(i);$('chars').append(b)});pintar();
abas.forEach(a=>a.onclick=()=>{const on=!a.classList.contains('on');abas.forEach(x=>x.classList.toggle('on',on&&x===a));secs.forEach((s,i)=>s.hidden=!on||i!=a.dataset.s)});
oncontextmenu=e=>e.preventDefault();
const aplicar=()=>{PMAX=escala=cfg.res/100;R.setPixelRatio(escala);cam.far=cfg.dist;cam.updateProjectionMatrix();scene.environment=cfg.ref?scene.background:null;for(const t of texs){t.anisotropy=cfg.tex;t.needsUpdate=true}};
const desenhar=()=>{$('gfx3').innerHTML=ITENS.map(([k,n,o,f=v=>v?'Ligado':'Desligado'])=>`<p>${n}<select data-k="${k}">${o.map(v=>`<option value="${v}"${v==cfg[k]?' selected':''}>${f(v)}</option>`).join('')}</select></p>`).join('');document.querySelectorAll('.pr button[data-p]').forEach(b=>b.classList.toggle('on',Object.entries(PRE[b.dataset.p]).every(([k,v])=>cfg[k]==v)))};
const mudar=novo=>{const aa=cfg.aa;Object.assign(cfg,novo);let salvo=false;try{localStorage.setItem('gfx3',JSON.stringify(cfg));salvo=true}catch{}aplicar();desenhar();if(aa!=cfg.aa&&salvo){if(!play)location.reload();else $('gfx3').insertAdjacentHTML('beforeend','<p><b>Antialiasing muda ao recarregar</b></p>')}};
document.querySelectorAll('.pr button[data-p]').forEach(b=>b.onclick=()=>mudar(PRE[b.dataset.p]));$('gfx3').onchange=e=>mudar({[e.target.dataset.k]:+e.target.value});aplicar();desenhar();
// no celular cada botão só aparece quando serve para alguma coisa
const botoes=(vivo,pode)=>{for(const i of['tf','tf2','ta','tj','tw','pad','zona','tr']){const e=$(i),off=!(i==='tr'?vivo&&pode:vivo);if(e.classList.contains('off')===off)continue;e.classList.toggle('off',off);if(off){if(i==='tr')reload=0;else if(i==='tj')jump=0;else if(i==='tf'||i==='tf2')fire=0;else if(i==='ta'){aiming=0;e.classList.remove('on')}else if(i==='zona')solta()}}};
const travar=()=>{try{R.domElement.requestPointerLock()?.catch?.(()=>{})}catch{}};
const pausar=()=>{if(!play)return;for(const k in keys)keys[k]=0;fire=aiming=jump=reload=0;$('ta').classList.remove('on');joy=[0,0];$('menu').hidden=false;$('b').hidden=false;$('b').textContent='Continuar';$('sair').hidden=false};
const voltar=()=>{$('menu').hidden=true;$('b').hidden=true};
document.onpointerlockchange=()=>{if(touch)return;document.pointerLockElement?play&&voltar():pausar()};$('mn').onclick=pausar;
const look=(dx,dy,s)=>{s*=sens*(1-.5*aim)*(1-.6*lente);yaw-=dx*s;pitch=Math.max(-1.4,Math.min(1.4,pitch-dy*s));turn+=dx*s};
onblur=()=>{for(const k in keys)keys[k]=0;fire=0;aiming=0};onkeydown=e=>{keys[e.code]=1;const d=['Digit1','Digit2','Digit3'].indexOf(e.code);if(d>=0&&play)equipar(d)};onwheel=e=>{if(play&&document.pointerLockElement)equipar(qual+Math.sign(e.deltaY))};$('tw').onclick=()=>equipar(qual+1);onkeyup=e=>keys[e.code]=0;onmouseup=e=>{if(touch)return;if(e.button==0)fire=0;if(e.button==2)aiming=0};
onmousedown=e=>{if(touch||!play||e.target!==R.domElement)return;if(!document.pointerLockElement)return travar();if(e.button==0)fire=1;if(e.button==2)aiming=1};
onmousemove=e=>{if(document.pointerLockElement)look(e.movementX,e.movementY,.0022)};
const hold=(el,down,move,up)=>{el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.p=e.pointerId;el.x=e.clientX;el.y=e.clientY;down?.(e)};el.onpointermove=e=>{if(el.p===e.pointerId){move?.(e);el.x=e.clientX;el.y=e.clientY}};el.onpointerup=el.onpointercancel=e=>{if(el.p===e.pointerId){el.p=null;up?.()}}};
const stick=e=>{const r=$('pad').getBoundingClientRect();let x=(e.clientX-r.left-60)/50,y=(e.clientY-r.top-60)/50,l=Math.max(1,Math.hypot(x,y));joy=[x/l,y/l];$('knob').style.transform=`translate(calc(-50% + ${joy[0]*40}px),${joy[1]*40}px)`};
$('knob').style.transform='translate(-50%,0)';
const solta=()=>{joy=[0,0];$('knob').style.transform='translate(-50%,0)';$('pad').style.cssText=''};
hold($('zona'),e=>{$('pad').style.cssText=`left:${e.clientX-60}px;top:${e.clientY-60}px;bottom:auto`;stick(e)},stick,solta);
hold($('tf2'),()=>fire=1,e=>look(e.clientX-$('tf2').x,e.clientY-$('tf2').y,.006),()=>fire=0);
hold(R.domElement,null,e=>{if(touch)look(e.clientX-R.domElement.x,e.clientY-R.domElement.y,.006)});
hold($('tf'),()=>fire=1,e=>look(e.clientX-$('tf').x,e.clientY-$('tf').y,.006),()=>fire=0);
$('ta').onpointerdown=e=>{e.preventDefault();aiming^=1;$('ta').classList.toggle('on',!!aiming);navigator.vibrate?.(15)};hold($('tj'),()=>jump=1,null,()=>jump=0);hold($('tr'),()=>reload=1,null,()=>reload=0);
const begin=s=>{W.start();W.place(s);play=true;hits=[];$('b').hidden=true;$('menu').hidden=true;$('x').hidden=false;if(touch)for(const i of['zona','pad','tw','tf','tf2','tj','tr','ta'])$(i).hidden=false;yaw=F(W.ents(),64)[3];pitch=0;end=0;const E=F(W.ents(),64);[px,py,pz]=E;$('mn').hidden=!touch;if(!touch&&!document.pointerLockElement)pausar()};
let loaded=false,arrived=false;
Promise.all([loading,gun]).then(async()=>{await pronto(()=>R.compileAsync(scene,cam));loaded=true;if(!queued)$('b').textContent='Jogar'},e=>{falha();$('b').textContent='Erro ao carregar';console.error(e)});
const cheia=()=>{if(!matchMedia('(pointer:coarse)').matches&&!navigator.maxTouchPoints)return;const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(f&&!document.fullscreenElement)Promise.resolve(f.call(d,{navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
$('b').onclick=async()=>{cheia();if(play)return touch?voltar():travar();if(queued)return;queued=true;try{ac=new AudioContext()}catch{}$('b').textContent='Carregando…';if(!touch)travar();await Promise.all([loading,gun]);arrived=true;if(!rede&&!play)begin(0)};
const estado=()=>{const E=ents,h=hits.splice(0),f=shotFlag;shotFlag=0;return{ch:meu,ready:arrived,x:E[0],y:E[1],z:E[2],yaw:E[3],fire:f,wp:qual,rl:game[3]>0?1:0,hits:h}};
const snapshot=d=>{if(d.full){sairSala('Sala cheia (máximo 3)');return}
 for(const k of d.feed??[])if(k.n>visto){visto=k.n;const nm=c=>c===d.you?'Você':NOMES[c];HUD.kill(nm(k.k),nm(k.v),ARMAS[k.w%3].nome,k.k===d.you,k.v===d.you)}
 srv=d;tomados=d.taken;if(d.you!==meu){meu=d.you;montar()}pintar();
 if(!queued&&loaded&&!play)$('b').textContent=`Jogar (${d.n}/3 na sala)`;
 $('estado').textContent=`Sala "${$('sala').value}": ${d.n}/3 jogadores${rede?.host?' (você é o host, mantenha esta aba aberta)':''}`;
 if(arrived&&d.phase&&d.match!==match){match=d.match;begin(d.you*3)}
 const e=ents;if(play){if(d.me.deaths!==mortes){if(d.me.deaths>mortes){e[4]=0;e[6]=3.2}}else if(e[4]>0){if(d.me.hp<e[4]){e[7]=.5;kick+=.02}e[4]=d.me.hp}}mortes=d.me.deaths};
const sairSala=msg=>{rede?.fechar();visto=0;rede=null;srv=null;match=0;mortes=0;tomados=[];pintar();W.net(0);$('estado').textContent=msg;$('entrar').textContent='Entrar na sala';if(play){play=false;queued=arrived=false;for(const i of['zona','pad','tw','tf','tf2','tj','tr','ta','x','mn','hud','top','mid'])$(i).hidden=true;document.exitPointerLock?.();$('menu').hidden=false;$('b').hidden=false}else{queued=arrived=false}$('b').textContent=loaded?'Jogar':'Carregando…'};
$('entrar').onclick=async()=>{if(entrando)return;if(rede)return sairSala('Você saiu da sala.');if(play){$('estado').textContent='Toque em "Sair da partida" antes de entrar numa sala.';return}
 const nome=$('sala').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'')||'arena';$('sala').value=nome;entrando=true;$('estado').textContent='Conectando…';
 try{rede=await entrar(nome,{estado,snapshot,modo:()=>modo,caiu:()=>sairSala('A sala caiu (o host saiu). Entre de novo.')});W.net(1);$('entrar').textContent='Sair da sala';history.replaceState(null,'','?sala='+nome)}
 catch(e){console.error(e);$('estado').textContent='Não conectou: '+(e.message||e.type)}entrando=false};
{const q=new URLSearchParams(location.search).get('sala');if(q){$('sala').value=q}}
let visto=0,lido=0,delay=0,shown=0,pending=false,quadros=0,soma=0,ultimo=0,hud=0;
const measure=start=>{if(pending||quadros%30)return;pending=true;const done=()=>{delay=performance.now()-start;pending=false};
 const dev=R.backend.device,g=R.backend.gl;if(dev)dev.queue.onSubmittedWorkDone().then(done);else{const s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();const poll=()=>{if(g.getSyncParameter(s,g.SYNC_STATUS)===g.SIGNALED){g.deleteSync(s);done()}else setTimeout(poll,4)};setTimeout(poll,4)}};
const ritmo=t=>{if(ultimo){soma+=t-ultimo;quadros++}ultimo=t;if(t-shown<1000||!quadros)return;shown=t;const ms=soma/quadros;soma=0;quadros=0;
 $('fps').textContent=`${Math.round(1000/ms)} FPS · ${delay.toFixed(0)} ms · ${Math.round(escala*100)}% · chunks ${contagem.v}/${contagem.t} · ${R.info.render.drawCalls} draws`;
 if(!play)return;const alvo=cfg.fps===30?33.3:16.7,nova=!cfg.auto?PMAX:ms>alvo*1.15?Math.max(.6,escala-.1):ms<alvo*1.05?Math.min(PMAX,escala+.05):escala;if(nova!==escala){escala=nova;R.setPixelRatio(escala)}};
let marca=0,uh=0;
R.setAnimationLoop(t=>{const passo=!play?33:cfg.fps?1000/(cfg.fps+2):1;if(t-marca<passo-1)return;marca=t-marca>passo*2?t:marca+passo;ritmo(t);const start=performance.now(),dt=Math.max(.001,Math.min(.05,(t-t0)/1000));t0=t;
 if(!play){vm.visible=false;mira=aim=lente=0;$('luneta').style.visibility='hidden';for(const o of avatares)o.g.visible=false;for(const o of bots)o.g.visible=false;if(box){const a=t*.00006;cam.position.set(Math.cos(a)*30,11+Math.sin(a*2)*4,Math.sin(a)*30);cam.lookAt(0,2,0);visiveis(R,cam);R.render(scene,cam)}return}
 const E=ents,G=game,others=srv?.players?.filter(p=>p.c!==srv.you)??[],was=multi;multi=!!rede;if($('hud').hidden){$('hud').hidden=$('top').hidden=$('mid').hidden=false}
 if(multi){for(let i=1;i<8;i++){const p=others[i-1],e=linhas[i];slots[i]=p?.c;if(!p){e[4]=0;e[6]=1e9;continue}
   const k=was&&e[4]>0&&Math.hypot(p.x-e[0],p.z-e[2])<3?Math.min(1,dt*15):1;e[0]+=(p.x-e[0])*k;e[1]+=(p.y-e[1])*k;e[2]+=(p.z-e[2])*k;e[3]=p.yaw;e[4]=p.hp;e[5]=p.kills;e[7]=p.fire?.2:Math.max(0,e[7]-dt)}
  E[5]=srv?.players.find(p=>p.c===srv.you)?.kills??0}
 else if(was)for(let i=1;i<8;i++){E[i*8+4]=0;E[i*8+6]=1}
 if(srv&&srv.phase){G[0]=srv.phase;G[1]=srv.timer}
 const f=(keys.KeyW|0)-(keys.KeyS|0)-joy[1],s=(keys.KeyD|0)-(keys.KeyA|0)+joy[0],run=!aiming&&(keys.ShiftLeft||-joy[1]>.92),lento=1-.45*aim;
 W.step(dt,f*lento,s*lento,yaw,pitch,fire,(keys.Space|0)|jump,(keys.KeyR|0|reload)|(run?2:0));
 const[ph,tm,ammo,rl,shot,hit]=G;
 const sniper=qual===2,quer=aiming&&rl<=0&&E[4]>0?1:0;
 mira=Math.max(0,Math.min(1,mira+(quer?dt/(sniper?.55:.2):-dt/(sniper?.3:.16))));aim=suave(0,1,mira);lente=sniper?suave(.78,1,mira):0;if(multi&&hit)hits.push([slots[hit],ARMAS[qual].dano]);if(shot){shotFlag=1;kick+=.007}
 const vx=(E[0]-px)/dt,vz=(E[2]-pz)/dt,vy=(E[1]-py)/dt;px=E[0];py=E[1];pz=E[2];
 const sp=E[4]>0?Math.min(9,Math.hypot(vx,vz)):0,lat=Math.max(-8,Math.min(8,vx*Math.cos(yaw)-vz*Math.sin(yaw))),ease=r=>1-Math.exp(-dt*r);
 speed+=(sp-speed)*ease(10);if(vyS<-3&&Math.abs(vy)<.5){dip=.3;som(.18,300,.5)}ar+=((Math.abs(vy)>1.5?1:0)-ar)*ease(10);corre+=((run&&speed>5?1:0)-corre)*ease(7);vyS=vy;dip*=Math.exp(-dt*9);kick*=Math.exp(-dt*12);
 bob+=dt*speed*1.9;const amp=Math.min(1,speed/2.5)*cm*(1-.8*aim);
 const p=Math.floor((bob*2+1.571)/6.283);if(p!==passada){passada=p;if(speed>.75&&ar<.5)som(.09,corre>.5?900:600,.12+.12*corre)}
 roll+=((-lat*.0045-Math.max(-.012,Math.min(.012,turn/dt*.003)))*cm*(1-aim)-roll)*ease(8);turn=0;
 fov+=(80-25*aim-37*lente+(speed*.35+(run&&speed>5?3:0))*cm*(1-aim)-fov)*ease(12);cam.fov=fov;cam.updateProjectionMatrix();
 camY=Math.abs(E[1]-camY)>.6?E[1]:camY+(E[1]-camY)*ease(18);cam.position.set(E[0],camY+(E[4]>0?.8:.15)+Math.sin(bob*2)*(.02+.015*corre)*amp-dip*.17*cm,E[2]);const lado=Math.sin(bob)*.015*amp;cam.position.x+=Math.cos(yaw)*lado;cam.position.z-=Math.sin(yaw)*lado;cam.rotation.set(pitch+kick,yaw,roll+Math.sin(bob)*.007*amp);
 vm.scale.setScalar(.4);
 const h=1-.85*aim,dy=yaw-balY,dx=pitch-balX;balY+=dy*ease(11);balX+=dx*ease(11);const lim=v=>Math.max(-.09,Math.min(.09,v));
 vm.position.set((Math.sin(bob)*.012*amp-lat*.0012)*h,(-Math.abs(Math.cos(bob))*.01*amp+Math.sin(t*.0018)*.0025-dip*.08*cm+ar*.02-corre*.03)*h,kick*1.2);
 vm.rotation.set((-lim(dx)*.6-corre*.12+kick*1.5)*h,(-lim(dy)*.8+corre*.35)*h,(lat*.006+lim(dy)*.5+corre*.15)*h);
  if(A){vm.position.y-=(1-aim)*.075}vm.position.multiplyScalar(.4);
 // leva a alça de mira (ou a ocular) até o centro da tela
 if(A?.olho){const o=A.olho,k=vm.scale.x;vm.position.lerp(bola.center.set(-o.x*k,-o.y*k,-(sniper?.035:.11)-o.z*k),aim);vm.rotation.x*=1-aim;vm.rotation.y*=1-aim;vm.rotation.z*=1-aim}
 flashO=shot&&cfg.flash?1:flashO*Math.exp(-dt*18);if(flashO<.02)flashO=0;luz.intensity=flashO*14;if(shot&&flashO)luz.shadow.needsUpdate=true;
 $('x').style.opacity=1-lente;{const l=$('luneta');l.style.visibility=lente>0?'visible':'hidden';l.style.opacity=lente;l.firstElementChild.style.transform=`scale(${1.45-.45*lente})`}
 cam.updateMatrixWorld();campo.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
 for(const o of avatares)o.g.visible=false;for(const o of bots)o.g.visible=false;
 for(const o of[...avatares,...bots])if(o)o.oc.visible=o.far.visible=o.s.visible=false;
 for(let i=1;i<8;i++){const p=multi?others[i-1]:null,o=multi?p&&avatares[p.c]:bots[i-1];if(!o)continue;
  const e=linhas[i],dead=e[4]<=0,movendo=Math.hypot(e[0]-o.x,e[2]-o.z)>.003;if(movendo)o.w+=dt*14;o.x=e[0];o.z=e[2];
  bola.center.set(e[0],e[1]+.5,e[2]);if(Math.hypot(e[0]-E[0],e[2]-E[2])>=cfg.dist||!campo.intersectsSphere(bola))continue;
  if(!dead)porSombra(o.s,o.c,e);
  o.oc.visible=true;o.oc.position.set(e[0],e[1]+.45,e[2]);if(R.isOccluded(o.oc))continue;
  const d=Math.hypot(e[0]-E[0],e[2]-E[2]);if(d>16&&!dead){impostores.mostrar(o.far,o.c,e,cam.position);continue}
  o.g.visible=true;
  o.g.position.set(e[0],e[1]+(dead?.1:0),e[2]);o.g.rotation.set(dead?1.55:0,e[3],0,'YXZ');o.andar(dead?0:o.w);
  o.acc+=dt;if(d<8||(o.bit^=1)){o.anima(o.acc,p?p.wp%3:(i-1)%3,movendo,(p?p.fire:e[7]>.45)?1:0,p?p.rl:0);o.acc=0}}
 if(A){const{acts,mixer}=A,some=()=>acts.fogo.isRunning()||acts.recarga.isRunning();
 if(shot){acts.recarga.stop();acts.fogo.reset().play();som(.22,ARMAS[qual].som,.55)}if(rl>0&&!wasReload){acts.fogo.stop();acts.recarga.reset().setDuration(ARMAS[qual].rec).play()}wasReload=rl>0;
 const anda=speed>.75&&ar<.5;if(some()){acts.parado.stop();acts.andar.stop()}else{const q=anda?acts.andar:acts.parado,o=anda?acts.parado:acts.andar;if(!q.isRunning()){o.fadeOut(.15);q.reset().fadeIn(.15).play()}}mixer.update(dt)}
 const name=i=>i==0?'Você':multi?NOMES[slots[i]]:names[i];
 const vivos=[1,2,3,4,5,6,7].filter(i=>!multi||slots[i]!==undefined);
 if(!multi){const K=F(W.feed(),17);if(K[0]<lido)lido=0;for(lido=Math.max(lido,K[0]-8);lido<K[0];lido++){const q=lido%8,m=K[1+q*2],v=K[2+q*2];HUD.kill(name(m),name(v),ARMAS[m?(m-1)%3:qual].nome,m===0,v===0)}}
 const rival=vivos.reduce((r,i)=>r===null||E[i*8+5]>E[r*8+5]?i:r,null);
 if(t-uh>50&&(uh=t))HUD.atualizar({t,hp:Math.max(0,E[4]),ammo,qual,rl:rl>0?1-rl/ARMAS[qual].rec:null,yaw,x:E[0],z:E[2],tempo:ph==2?Math.ceil(tm):null,
  eu:E[5],rival:rival===null?null:{nome:name(rival),k:E[rival*8+5]},pos:1+vivos.filter(i=>E[i*8+5]>E[5]).length,total:vivos.length+1,
  inimigos:vivos.filter(i=>E[i*8+4]>0&&E[i*8+7]>.1).map(i=>[E[i*8],E[i*8+2]])});
 if(touch)botoes(E[4]>0&&ph==2,ammo<ARMAS[qual].mag&&rl<=0);
 if(t-hud>120){hud=t;
 if(ph==3){const rank=[0,...vivos].map(i=>[name(i),E[i*8+5]]).sort((a,b)=>b[1]-a[1]),w=rank.filter(r=>r[1]==rank[0][1]).map(r=>r[0]);end+=.13;$('mid').textContent=(w.length>1?'Empate!':w[0]+' venceu!')+'\nPRÓXIMA PARTIDA';if(!rede&&end>6)begin(0)}
 else $('mid').textContent=ph==1?Math.ceil(tm):E[4]<=0?'Você quebrou!':'';
 }
 vm.visible=E[4]>0&&lente<.98;if(A&&vm.visible)armasFP[meu]?.(vm,A,cam);visiveis(R,cam);R.render(scene,cam);measure(start)});
