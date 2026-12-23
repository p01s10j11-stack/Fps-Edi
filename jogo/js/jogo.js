import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PRE,ITENS,MODOS} from './config.js';
import {ARMAS,arma,MODELOS,base,personagem,fuzilDe} from './armas.js';
import {texture,positionWorld,normalWorld,cameraPosition,vec3,vec4,mix,step,dot,sign} from 'three/tsl';
// mapa de alturas: o que está no topo de cada ponto pega sol; o que tem teto continua como no bake
const HN=256,HL=96,alt=new Float32Array(HN*HN).fill(-99),hm=new THREE.DataTexture(alt,HN,HN,THREE.RedFormat,THREE.FloatType);
const SOL=new THREE.Vector3(.45,.75,.35).normalize(),idx=v=>Math.max(0,Math.min(HN-1,Math.floor((v/HL+.5)*HN)));
const alturas=(T,n)=>{const c=i=>(i+.5)/HN*HL-HL/2;for(let i=0;i<n;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=T.subarray(i,i+9),d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-5)continue;
 for(let z=idx(Math.min(az,bz,cz));z<=idx(Math.max(az,bz,cz));z++)for(let x=idx(Math.min(ax,bx,cx));x<=idx(Math.max(ax,bx,cx));x++){const u=((bz-cz)*(c(x)-cx)+(cx-bx)*(c(z)-cz))/d,v=((cz-az)*(c(x)-cx)+(ax-cx)*(c(z)-cz))/d;if(u>=0&&v>=0&&u+v<=1){const j=z*HN+x;alt[j]=Math.max(alt[j],u*ay+v*by+(1-u-v)*cy)}}}hm.needsUpdate=true};
const comSol=m=>{const n0=normalWorld,nv=n0.mul(sign(dot(n0,cameraPosition.sub(positionWorld)))),q=positionWorld.xz.add(nv.xz.mul(.5)).div(HL).add(.5),fora=step(texture(hm,q).r,positionWorld.y.add(.35));
 const luz=mix(vec3(.82,.9,1.08),vec3(1.38,1.22,.98),dot(nv,vec3(SOL.x,SOL.y,SOL.z)).max(0));
 const o=new THREE.MeshBasicNodeMaterial({side:THREE.DoubleSide,transparent:m.transparent,alphaTest:m.alphaTest,depthWrite:m.depthWrite});o.name=m.name;o.colorNode=texture(m.map).mul(vec4(mix(vec3(1),luz,fora),1));return o};
let ac;const som=(dur,freq,vol)=>{if(!ac)return;const n=ac.sampleRate*dur|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(ac.destination);s.start()};
let passada=0,balX=0,balY=0,corre=0,ar=0;
const $=id=>document.getElementById(id);
const movel=matchMedia('(pointer:coarse)').matches;
let cfg={...PRE[movel?0:1]};try{Object.assign(cfg,JSON.parse(localStorage.getItem('gfx')))}catch{}
const R=new THREE.WebGPURenderer({antialias:!!cfg.aa,powerPreference:'high-performance',forceWebGL:location.search.includes('webgl')});await R.init();R.toneMapping=THREE.NeutralToneMapping;
let PMAX=cfg.res/100,escala=PMAX;R.setPixelRatio(escala);R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.03,200);cam.rotation.order='YXZ';
onresize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
const sky=document.createElement('canvas');sky.width=1024;sky.height=512;{const k=sky.getContext('2d'),I=k.createImageData(1024,512),D=I.data;
const hs=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);const a=hs(i,j),b=hs(i+1,j),c=hs(i,j+1),d=hs(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y)=>{let s=0,a=.5;for(let o=0;o<5;o++){s+=a*nz(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
for(let y=0;y<512;y++){const el=(.5-y/512)*Math.PI,up=Math.sin(el);for(let x=0;x<1024;x++){let r=120,g=125,b=128;
 if(up>0){const az=x/1024*6.2832,q=Math.cos(el)/(up+.12),px=Math.cos(az)*q*1.3,py=Math.sin(az)*q*1.3,w=fbm(px*.7,py*.7),d=fbm(px+w*2,py+w*2),c=sm(.46,.75,d)*sm(0,.12,up),sh=sm(.55,.9,d),t=Math.pow(up,.45);
  r=190-140*t;g=215-105*t;b=240-50*t;r+=(255-sh*85-r)*c;g+=(255-sh*78-g)*c;b+=(255-sh*62-b)*c}
 const p=(y*1024+x)*4;D[p]=r;D[p+1]=g;D[p+2]=b;D[p+3]=255}}k.putImageData(I,0,0);const sx=(Math.atan2(.35,.45)/6.2832+.5)*1024,sy=(.5-Math.asin(.73)/Math.PI)*512,g=k.createRadialGradient(sx,sy,4,sx,sy,90);g.addColorStop(0,'#fffef0');g.addColorStop(.12,'#fff3c4');g.addColorStop(1,'#ffdc8000');k.fillStyle=g;k.fillRect(sx-90,sy-90,180,180)}
scene.background=new THREE.CanvasTexture(sky);scene.background.mapping=THREE.EquirectangularReflectionMapping;scene.background.colorSpace=THREE.SRGBColorSpace;
const light=()=>new THREE.HemisphereLight(0xdfeaff,0x6a5a48,1.5);scene.add(light());

const {instance:{exports:W}}=await WebAssembly.instantiateStreaming(fetch('motor/engine.wasm'));
const F=(p,l)=>new Float32Array(W.memory.buffer,p,l);
const texs=[],gl=new GLTFLoader();let ready=false,queued=false,mixer,acts={},box;
const loading=(async()=>{
 const map=(await gl.loadAsync('modelos/mapa.glb')).scene;const S=.45;map.scale.setScalar(S);map.position.y=.25*S;map.traverse(o=>{const m=o.material;if(!m)return;m.side=THREE.DoubleSide;m.metalness=0;if(m.map){m.map.anisotropy=cfg.tex;texs.push(m.map)}});scene.add(map);map.updateMatrixWorld(true);map.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false});
 const T=F(W.tris(),2600000),v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],e=new THREE.Triangle();let n=0;
 map.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:p.count;for(let i=0;i<N&&n<2599990;i+=3){v.forEach((q,j)=>q.fromBufferAttribute(p,I?I.getX(i+j):i+j).applyMatrix4(o.matrixWorld));if(e.set(...v).getArea()<.01)continue;for(const q of v){T[n++]=q.x;T[n++]=q.y;T[n++]=q.z}}});
 W.load(n);alturas(T,n);box=true;
})();
const vm=new THREE.Group();cam.add(vm);scene.add(cam);let armas=[],qual=0,A=null,eggs=[],flashO=0;
const sol=new THREE.DirectionalLight(0xffe2b8,1.3);sol.position.set(3,5,2);scene.add(sol);scene.environment=scene.background;scene.environmentIntensity=.25;
const luz=new THREE.PointLight(0xffa040,0,6);luz.position.set(.15,-.1,-.9);cam.add(luz);
const names=['Você','Falcão','Lobo','Víbora','Corvo','Urso','Tigre','Águia'];
const equipar=i=>{qual=(i+ARMAS.length)%ARMAS.length;const a=ARMAS[qual];W.weapon(a.mag,a.cool,a.dano,a.rec);[...$('armas').children].forEach((b,k)=>b.classList.toggle('on',k===qual));if(!armas.length)return;A=armas[qual];vm.clear();vm.add(A.vm);A.mixer.stopAllAction();A.acts.parado.reset().play()};
const gun=(async()=>{for(const a of ARMAS)armas.push(await arma(gl,a));const fz=fuzilDe(armas[2]),ms=[];for(const n of MODELOS)ms.push(await base(gl,n));
 eggs=names.map((_,i)=>{const p=personagem(ms[i%3],fz);p.g.visible=false;scene.add(p.g);return{...p,x:0,z:0,w:0}});equipar(qual)})();
ARMAS.forEach((a,i)=>{const b=document.createElement('button');b.textContent=a.nome;b.onclick=()=>equipar(i);$('armas').append(b)});equipar(0);
let aim=0,aiming=0;
const touch=matchMedia('(pointer:coarse)').matches,keys={},id=Math.random().toString(36).slice(2);
let yaw=0,pitch=0,fire=0,end=0,t0=performance.now(),play=false,wasReload=false,joy=[0,0],jump=0,reload=0;
let mortes=0,srv=null,busy=false,last=0,match=0,hits=[],died=[],slots=[],shotFlag=0,multi=false;
let camY=0,fov=80,roll=0,bob=0,kick=0,dip=0,turn=0,speed=0,px=0,py=0,pz=0,vyS=0;
let sens=1,cm=1;for(const[i,set]of[['os',v=>sens=v],['oc',v=>cm=v],['ob',v=>R.toneMappingExposure=v],['ot',v=>document.documentElement.style.setProperty('--k',v)]]){try{const v=localStorage.getItem(i);if(v!==null)$(i).value=v}catch{}set(+$(i).value);$(i).oninput=()=>{set(+$(i).value);try{localStorage.setItem(i,$(i).value)}catch{}}}
const abas=[...document.querySelectorAll('nav button')],secs=document.querySelectorAll('section');let modo=0;try{modo=+localStorage.getItem('modo')||0}catch{}
const escolher=i=>{modo=i;W.setMode(i);$('desc').textContent=MODOS[i].desc;[...$('modos').children].forEach((b,j)=>b.classList.toggle('on',i===j));try{localStorage.setItem('modo',i)}catch{}};
MODOS.forEach((m,i)=>{const b=document.createElement('button');b.textContent=m.nome;b.onclick=()=>{if(!play)escolher(i)};$('modos').append(b)});escolher(MODOS[modo]?modo:0);
$('sair').onclick=()=>location.reload();
abas.forEach(a=>a.onclick=()=>{const on=!a.classList.contains('on');abas.forEach(x=>x.classList.toggle('on',on&&x===a));secs.forEach((s,i)=>s.hidden=!on||i!=a.dataset.s)});
oncontextmenu=e=>e.preventDefault();
const aplicar=()=>{PMAX=escala=cfg.res/100;R.setPixelRatio(escala);cam.far=cfg.dist;cam.updateProjectionMatrix();scene.environment=cfg.ref?scene.background:null;for(const t of texs){t.anisotropy=cfg.tex;t.needsUpdate=true}};
const desenhar=()=>{$('gfx').innerHTML=ITENS.map(([k,n,o,f=v=>v?'Ligado':'Desligado'])=>`<p>${n}<select data-k="${k}">${o.map(v=>`<option value="${v}"${v==cfg[k]?' selected':''}>${f(v)}</option>`).join('')}</select></p>`).join('');document.querySelectorAll('.pr button[data-p]').forEach(b=>b.classList.toggle('on',Object.entries(PRE[b.dataset.p]).every(([k,v])=>cfg[k]==v)))};
const mudar=novo=>{const aa=cfg.aa;Object.assign(cfg,novo);let salvo=false;try{localStorage.setItem('gfx',JSON.stringify(cfg));salvo=true}catch{}aplicar();desenhar();if(aa!=cfg.aa&&salvo){if(!play)location.reload();else $('gfx').insertAdjacentHTML('beforeend','<p><b>Antialiasing muda ao recarregar</b></p>')}};
document.querySelectorAll('.pr button[data-p]').forEach(b=>b.onclick=()=>mudar(PRE[b.dataset.p]));$('gfx').onchange=e=>mudar({[e.target.dataset.k]:+e.target.value});aplicar();desenhar();
const travar=()=>{try{R.domElement.requestPointerLock()?.catch?.(()=>{})}catch{}};
const pausar=()=>{if(!play)return;for(const k in keys)keys[k]=0;fire=aiming=jump=reload=0;joy=[0,0];$('menu').hidden=false;$('b').hidden=false;$('b').textContent='Continuar';$('sair').hidden=false};
const voltar=()=>{$('menu').hidden=true;$('b').hidden=true};
document.onpointerlockchange=()=>{if(touch)return;document.pointerLockElement?play&&voltar():pausar()};$('mn').onclick=pausar;
const look=(dx,dy,s)=>{s*=sens*(1-.5*aim);yaw-=dx*s;pitch=Math.max(-1.4,Math.min(1.4,pitch-dy*s));turn+=dx*s};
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
const begin=s=>{W.start();W.place(s);play=true;hits=[];died=[];$('b').hidden=true;$('menu').hidden=true;$('x').hidden=false;if(touch)for(const i of['zona','pad','tw','tf','tf2','tj','tr','ta'])$(i).hidden=false;yaw=F(W.ents(),64)[3];pitch=0;end=0;const E=F(W.ents(),64);[px,py,pz]=E;$('mn').hidden=!touch;if(!touch&&!document.pointerLockElement)pausar()};
let loaded=false,arrived=false;
Promise.all([loading,gun]).then(()=>{loaded=true;if(!queued)$('b').textContent='Jogar'},e=>{$('b').textContent='Erro ao carregar';console.error(e)});
const cheia=()=>{if(!matchMedia('(pointer:coarse)').matches&&!navigator.maxTouchPoints)return;const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(f&&!document.fullscreenElement)Promise.resolve(f.call(d,{navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})};
$('b').onclick=async()=>{cheia();if(play)return touch?voltar():travar();if(queued)return;queued=true;try{ac=new AudioContext()}catch{}$('b').textContent='Carregando…';if(!touch)travar();await Promise.all([loading,gun]);arrived=true;if(!srv)begin(0)};
setInterval(async()=>{if(busy||(!play&&performance.now()-last<600))return;busy=true;last=performance.now();const E=F(W.ents(),64),h=hits.splice(0),d=died.splice(0);
 try{const r=await fetch('s',{method:'POST',signal:AbortSignal.timeout(2000),body:JSON.stringify({id,ready:arrived,x:E[0],y:E[1],z:E[2],yaw:E[3],hp:E[4],fire:shotFlag,hits:h,died:d})});if(!r.ok)throw 0;srv=await r.json();shotFlag=0;
  if(srv.full)$('b').textContent='Sala cheia';else{if(!queued&&loaded&&!play)$('b').textContent=srv.n>1?`Jogar (${srv.n} na rede)`:'Jogar';
   if(arrived&&srv.phase&&srv.match!==match){match=srv.match;begin(srv.slot)}
   const e=F(W.ents(),64);if(multi&&play){if(srv.me.deaths!==mortes){if(srv.me.deaths>mortes){e[4]=0;e[6]=3.2}}else if(e[4]>0){if(srv.me.hp<e[4]){e[7]=.5;kick+=.02}e[4]=srv.me.hp}if(srv.fix&&e[4]>0){e[0]=srv.fix[0];e[1]=srv.fix[1];e[2]=srv.fix[2]}}mortes=srv.me.deaths;
   const ip=srv.ips.map(i=>`<p><b>http://${i}:${location.port||80}</b></p>`).join('');if($('ip').dataset.v!==ip){$('ip').dataset.v=ip;$('ip').innerHTML=ip}}}catch{srv=null}busy=false},66);
let delay=0,shown=0,pending=false,quadros=0,soma=0,ultimo=0,hud=0;
const measure=start=>{if(pending||quadros%30)return;pending=true;const done=()=>{delay=performance.now()-start;pending=false};
 const dev=R.backend.device,g=R.backend.gl;if(dev)dev.queue.onSubmittedWorkDone().then(done);else{const s=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();const poll=()=>{if(g.getSyncParameter(s,g.SYNC_STATUS)===g.SIGNALED){g.deleteSync(s);done()}else setTimeout(poll,4)};setTimeout(poll,4)}};
const ritmo=t=>{if(ultimo){soma+=t-ultimo;quadros++}ultimo=t;if(t-shown<1000||!quadros)return;shown=t;const ms=soma/quadros;soma=0;quadros=0;
 $('fps').textContent=`${Math.round(1000/ms)} FPS · ${delay.toFixed(0)} ms · ${Math.round(escala*100)}%`;
 if(!play)return;const alvo=cfg.fps===30?33.3:16.7,nova=!cfg.auto?PMAX:ms>alvo*1.15?Math.max(.5,escala-.1):ms<alvo*1.05?Math.min(PMAX,escala+.05):escala;if(nova!==escala){escala=nova;R.setPixelRatio(escala)}};
let marca=0;
R.setAnimationLoop(t=>{const passo=!play?33:cfg.fps?1000/(cfg.fps+2):1;if(t-marca<passo-1)return;marca=t-marca>passo*2?t:marca+passo;ritmo(t);const start=performance.now(),dt=Math.max(.001,Math.min(.05,(t-t0)/1000));t0=t;
 if(!play){vm.visible=false;eggs.forEach(o=>o.g.visible=false);if(box){const a=t*.00006;cam.position.set(Math.cos(a)*30,11+Math.sin(a*2)*4,Math.sin(a)*30);cam.lookAt(0,2,0);R.render(scene,cam)}return}
 let E=F(W.ents(),64),G=F(W.game(),8);const others=srv?.players?.filter(p=>p.slot!==srv.slot)??[],was=multi;multi=others.length>0;W.net(multi?1:0);
 if(multi){for(let i=1;i<8;i++){const p=others[i-1],e=E.subarray(i*8,i*8+8);slots[i]=p?.slot;if(!p){e[4]=0;e[6]=1e9;continue}
   const k=was&&e[4]>0?Math.min(1,dt*15):1;e[0]+=(p.x-e[0])*k;e[1]+=(p.y-e[1])*k;e[2]+=(p.z-e[2])*k;e[3]=p.yaw;e[4]=p.hp;e[5]=p.kills;e[7]=p.fire?.2:Math.max(0,e[7]-dt)}
  E[5]=srv.players.find(p=>p.slot===srv.slot)?.kills??0}
 else if(was)for(let i=1;i<8;i++){E[i*8+4]=0;E[i*8+6]=1}
 if(srv&&srv.phase){G[0]=srv.phase;G[1]=srv.timer}
 const f=(keys.KeyW|0)-(keys.KeyS|0)-joy[1],s=(keys.KeyD|0)-(keys.KeyA|0)+joy[0],run=!aiming&&(keys.ShiftLeft||-joy[1]>.92),lento=1-.45*aim;
 W.step(dt,f*lento,s*lento,yaw,pitch,fire,(keys.Space|0)|jump,(keys.KeyR|0|reload)|(run?2:0));
 E=F(W.ents(),64);G=F(W.game(),8);const[ph,tm,ammo,rl,shot,hit]=G;
 aim+=((aiming&&rl<=0&&E[4]>0?1:0)-aim)*(1-Math.exp(-dt*14));if(multi&&hit)hits.push([slots[hit],ARMAS[qual].dano]);if(shot){shotFlag=1;kick+=.007}
 const vx=(E[0]-px)/dt,vz=(E[2]-pz)/dt,vy=(E[1]-py)/dt;px=E[0];py=E[1];pz=E[2];
 const sp=E[4]>0?Math.min(9,Math.hypot(vx,vz)):0,lat=Math.max(-8,Math.min(8,vx*Math.cos(yaw)-vz*Math.sin(yaw))),ease=r=>1-Math.exp(-dt*r);
 speed+=(sp-speed)*ease(10);if(vyS<-3&&Math.abs(vy)<.5){dip=.3;som(.18,300,.5)}ar+=((Math.abs(vy)>1.5?1:0)-ar)*ease(10);corre+=((run&&speed>5?1:0)-corre)*ease(7);vyS=vy;dip*=Math.exp(-dt*9);kick*=Math.exp(-dt*12);
 bob+=dt*speed*1.9;const amp=Math.min(1,speed/5)*cm*(1-.8*aim);
 const p=Math.floor((bob*2+1.571)/6.283);if(p!==passada){passada=p;if(speed>1.5&&ar<.5)som(.09,corre>.5?900:600,.12+.12*corre)}
 roll+=((-lat*.0045-Math.max(-.012,Math.min(.012,turn/dt*.003)))*cm*(1-aim)-roll)*ease(8);turn=0;
 fov+=(80-25*aim+(speed*.35+(run&&speed>5?3:0))*cm*(1-aim)-fov)*ease(12);cam.fov=fov;cam.updateProjectionMatrix();
 camY=Math.abs(E[1]-camY)>1.2?E[1]:camY+(E[1]-camY)*ease(18);cam.position.set(E[0],camY+(E[4]>0?1.6:.3)+Math.sin(bob*2)*(.04+.03*corre)*amp-dip*.35*cm,E[2]);const lado=Math.sin(bob)*.03*amp;cam.position.x+=Math.cos(yaw)*lado;cam.position.z-=Math.sin(yaw)*lado;cam.rotation.set(pitch+kick,yaw,roll+Math.sin(bob)*.007*amp);
 vm.scale.set(1,1,1);
 const h=1-.85*aim,dy=yaw-balY,dx=pitch-balX;balY+=dy*ease(11);balX+=dx*ease(11);const lim=v=>Math.max(-.09,Math.min(.09,v));
 vm.position.set((Math.sin(bob)*.012*amp-lat*.0012)*h,(-Math.abs(Math.cos(bob))*.01*amp+Math.sin(t*.0018)*.0025-dip*.08*cm+ar*.02-corre*.03)*h,kick*1.2);
 vm.rotation.set((-lim(dx)*.6-corre*.12+kick*1.5)*h,(-lim(dy)*.8+corre*.35)*h,(lat*.006+lim(dy)*.5+corre*.15)*h);
 const aberto=alt[idx(E[2])*HN+idx(E[0])]<=E[1]+.35;sol.intensity+=((aberto?1.3:.4)-sol.intensity)*ease(4);
 if(A){vm.position.x-=aim*.08;vm.position.y+=aim*.03}
 flashO=shot&&cfg.flash?1:flashO*Math.exp(-dt*30);luz.intensity=flashO*4;
 $('x').style.opacity=1-aim;
 eggs.forEach((o,i)=>{const e=E.subarray(i*8,i*8+8),dead=e[4]<=0;o.g.visible=i>0&&Math.hypot(e[0]-E[0],e[2]-E[2])<60&&(!multi||slots[i]!==undefined);if(Math.hypot(e[0]-o.x,e[2]-o.z)>.005)o.w+=dt*10;o.x=e[0];o.z=e[2];
  o.g.position.set(e[0],e[1]+(dead?.2:0),e[2]);o.g.rotation.set(dead?1.55:0,e[3],0,'YXZ');o.andar(dead?0:o.w)});
 if(A){const{acts,mixer}=A,some=()=>acts.fogo.isRunning()||acts.recarga.isRunning();
 if(shot){acts.recarga.stop();acts.fogo.reset().play();som(.22,ARMAS[qual].som,.55)}if(rl>0&&!wasReload){acts.fogo.stop();acts.recarga.reset().setDuration(ARMAS[qual].rec).play()}wasReload=rl>0;
 const anda=speed>1.5&&ar<.5;if(some()){acts.parado.stop();acts.andar.stop()}else{const q=anda?acts.andar:acts.parado,o=anda?acts.parado:acts.andar;if(!q.isRunning()){o.fadeOut(.15);q.reset().fadeIn(.15).play()}}mixer.update(dt)}
 if(t-hud>120){hud=t;
 const name=i=>i==0?'Você':multi?`Jogador ${slots[i]+1}`:names[i];
 const rank=[0,1,2,3,4,5,6,7].filter(i=>!multi||i==0||slots[i]!==undefined).map(i=>[name(i),E[i*8+5]]).sort((a,b)=>b[1]-a[1]),left=Math.ceil(tm);
 const eu=rank.length,m=Math.ceil(eu/2),lado=(l,c)=>`<div class="${c}">${l.map(r=>`<span>${r[0]}<b>${r[1]}</b></span>`).join('')}</div>`,topo=lado(rank.slice(0,m),'e')+`<span class="tm">${ph==2?left:'--'}<small>s</small></span>`+lado(rank.slice(m),'d');
 const base=`<div class="hp"><small>HP</small>${Math.max(0,E[4])}</div><div class="am"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 58V26q6-20 12 0v32zM38 58V26q6-20 12 0v32z"/><path d="M14 46h12v4H14zM38 46h12v4H38z" fill="#0008"/></svg><small>${ARMAS[qual].nome}</small>${rl>0?'--':ammo}</div>`;
 if($('top').dataset.v!==topo){$('top').dataset.v=topo;$('top').innerHTML=topo}if($('hud').dataset.v!==base){$('hud').dataset.v=base;$('hud').innerHTML=base}
 if(ph==3){const w=rank.filter(r=>r[1]==rank[0][1]).map(r=>r[0]);end+=.13;$('mid').textContent=(w.length>1?'Empate!':w[0]+' venceu!')+'\nPRÓXIMA PARTIDA';if(!srv&&end>6)begin(0)}
 else $('mid').textContent=ph==1?Math.ceil(tm):E[4]<=0?'Você quebrou!':'';
 }
 vm.visible=E[4]>0;R.render(scene,cam);measure(start)});
