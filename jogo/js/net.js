// Sala única, online P2P (WebRTC via PeerJS). O primeiro a entrar é o host: decide vida, abates, tempo e NPCs.
// Se o host sai, outro jogador assume a partida de onde estava. Sem nenhum jogador real, a partida acaba.
const SALA='arenadosovos-edi-v5-unica',MAX=8,NA_PARTIDA=5,DUR=300,FIM=15;
export const NPCS=['Falcão','Lobo','Víbora','Corvo','Urso','Tigre','Águia','Onça'];
// 8 lugares fixos; NPCs só completam a partida até NA_PARTIDA, o resto das vagas fica vazio
export function sala(ant){
 const P=new Map(),agora=()=>performance.now()/1000;
 const E=Array.from({length:MAX},()=>({hp:100,kills:0,deaths:0,dead:0,hit:0,pos:null,yaw:0,fire:0,wp:0,rl:0}));
 let id=ant?.match??(Math.random()*1e9|0),t0=agora()-(ant?ant.t:3),seq=0;const F=[]; // sala nova começa sem contagem
 if(ant){for(const p of ant.players)Object.assign(E[p.g],{hp:p.hp||100,kills:p.kills,deaths:p.deaths,pos:p.vivo?[p.x,p.y,p.z]:null,yaw:p.yaw});
  F.push(...ant.feed);seq=F.at(-1)?.n??0}
 const zera=e=>{e.hp=100;e.dead=0};
 const dono=g=>{for(const p of P.values())if(p.g===g)return p};
 function acerto(k,v,dano,w,now){const q=E[v];if(!q||v===k||q.hp<=0||E[k].hp<=25||!q.pos)return;
  q.hit=now;q.por=k;q.hp-=Math.max(0,Math.min(100,+dano||0));
  if(q.hp<=0){q.hp=0;q.dead=now+3;q.deaths++;E[k].kills++;F.push({n:++seq,k,v,w});if(F.length>5)F.shift()}}
 function sync(d,key){const now=agora();
  for(const[k,p]of P)if(k!==key&&now-p.seen>5)P.delete(k);
  let p=P.get(key);
  if(!p){if(P.size>=MAX)return{full:1};
   const livre=g=>Number.isInteger(g)&&g>=0&&g<MAX&&!dono(g),volta=d.match===id&&livre(d.eu);
   p={g:volta?d.eu:[...E.keys()].find(livre),tok:3,tt:now};P.set(key,p);
   if(!volta)Object.assign(E[p.g],{hp:100,kills:0,deaths:0,dead:0,pos:null})}
  p.seen=now;p.nome=String(d.nome||'').slice(0,14);
  const eu=E[p.g],t=now-t0,valendo=t>3&&t<DUR+3;
  const poe=(e,x,y,z,yaw,fire)=>{if([x,y,z,yaw].every(Number.isFinite)){e.pos=[x,y,z];e.yaw=yaw;e.fire=fire?1:0}};
  poe(eu,d.x,d.y,d.z,d.yaw,d.fire);eu.wp=d.wp|0;eu.inv=d.inv;eu.rl=d.rl?1:0;
  if(valendo&&d.queda>0&&eu.hp>0){eu.hit=now;eu.hp-=Math.min(100,+d.queda||0);if(eu.hp<=0){eu.hp=0;eu.dead=now+3;eu.deaths++;F.push({n:++seq,k:p.g,v:p.g,w:eu.wp});if(F.length>5)F.shift()}}
  p.tok=Math.min(3,p.tok+(now-p.tt)*9.5);p.tt=now;
  if(valendo)for(const[v,dano,area]of(d.hits||[]).slice(0,5)){const q=E[v];if(p.tok<1||!q?.pos||!eu.pos)continue;p.tok--;
   const dx=q.pos[0]-eu.pos[0],dz=q.pos[2]-eu.pos[2],r=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)-eu.yaw;
   if(r>100||(!area&&r>2&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.9))continue;
   acerto(p.g,v,dano,eu.wp,now)}
  // só o host move os NPCs
  if(key==='host'){
   for(const[g,x,y,z,yaw,fire]of d.npc||[])if(E[g]&&!dono(g)){poe(E[g],x,y,z,yaw,fire);E[g].wp=trioNpc(g,E[g].deaths,E[g].kills)[0];E[g].rl=0}
   if(valendo)for(const[k,v,dn]of d.tirosNpc||[])if(E[k]&&!dono(k))acerto(k,v,dn||14,trioNpc(k,E[k].deaths,E[k].kills)[0],now);
   for(const e of E){const dt=Math.min(.5,now-(e.rt||now));e.rt=now;
    if(e.hp>0&&e.hp<=25){e.chao||=now;
     const perto=e.pos&&E.some(o=>o!==e&&o.hp>25&&o.pos&&Math.hypot(o.pos[0]-e.pos[0],o.pos[2]-e.pos[2])<1.3&&Math.abs(o.pos[1]-e.pos[1])<.7);
     e.ajuda=perto?(e.ajuda||0)+dt:0;
     if(e.ajuda>=5){e.hp=50;e.hit=now}
     else if(now-e.chao>20){e.hp=0;e.dead=now+3;e.deaths++;if(e.por!=null&&E[e.por]!==e&&E[e.por])E[e.por].kills++}}
    else{e.chao=e.ajuda=0;if(e.hp>0&&e.hp<100&&now-e.hit>5)e.hp=Math.min(100,e.hp+8*dt)}
    if(e.dead&&now>=e.dead)zera(e)}
   if(t>=DUR+3+FIM){t0=now;id++;F.length=0;for(const e of E){e.kills=0;zera(e)}}}
  let falta=NA_PARTIDA-P.size;const bot=E.map((e,g)=>!dono(g)&&falta-->0);
  E.forEach((e,g)=>{if(!bot[g]&&!dono(g)){Object.assign(e,{pos:null,fire:0,kills:0,deaths:0});zera(e)}});
  const s=now-t0,[phase,timer]=s<3?[1,3-s]:s<DUR+3?[2,DUR+3-s]:[3,DUR+3+FIM-s];
  return{feed:F,you:p.g,match:id,t:s,phase,timer,
   players:E.map((e,g)=>{const q=dono(g),[x,y,z]=e.pos??[0,0,0];return{g,npc:bot[g],fora:!q&&!bot[g],vivo:!!e.pos,nome:q?q.nome||'Jogador '+(g+1):NPCS[g],x,y,z,yaw:e.yaw,fire:e.fire,wp:e.wp,inv:e.inv,rl:e.rl,hp:e.hp,kills:e.kills,deaths:e.deaths}})}}
 return{sync,sair:k=>P.delete(k)}}

// relógio em worker: não desacelera quando a aba fica em segundo plano
const relogio=(ms,f)=>{const u=URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`])),w=new Worker(u);w.onmessage=f;URL.revokeObjectURL(u)};

// conectar({estado, snapshot, status, tique}): joga na hora e procura a sala; refaz sozinho se cair
export function conectar(cb){
 let local=null,peer=null,conn=null,ultimo=null,recebido=0,procurando=false,proxima=0,antes=performance.now();
 const larga=()=>{const p=peer;peer=conn=null;p?.destroy()};
 // sem rede (ou enquanto procura) a partida roda aqui, continuando do último estado visto
 const assume=()=>{larga();local??=sala(ultimo)};
 const abrir=(Peer,id)=>new Promise((ok,no)=>{const o=window.PEER_OPTS||{},p=id?new Peer(id,o):new Peer(o);
  const t=setTimeout(()=>{p.destroy();no(Error('sem resposta do servidor de salas'))},8000);
  p.once('open',()=>{clearTimeout(t);ok(p)});p.once('error',e=>{clearTimeout(t);p.destroy();no(e)})});
 const entrega=s=>{if(s.full){cb.status('Sala cheia: tentando de novo…');assume();proxima=performance.now()+5000;return}ultimo=s;cb.snapshot(s)};
 async function procurar(){if(procurando)return;procurando=true;
  try{const{Peer}=await import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm');
   let p=null;try{p=await abrir(Peer,SALA)}catch(e){if(e.type!=='unavailable-id')throw e}
   if(p){// sou o host
    peer=p;local??=sala(ultimo);const s=local;
    p.on('connection',c=>{c.on('data',d=>{if(peer!==p||!d||!c.open||c.dataChannel?.bufferedAmount>65536)return;c.send(s.sync(d,c.peer))});c.on('close',()=>s.sair(c.peer))});
    p.on('disconnected',()=>{if(peer===p&&!p.destroyed)p.reconnect()});cb.status('online')}
   else{p=await abrir(Peer);const c=p.connect(SALA,{reliable:true,serialization:'json'});
    await new Promise((ok,no)=>{const t=setTimeout(()=>{p.destroy();no(Error('não conectou ao host'))},6000);c.once('open',()=>{clearTimeout(t);ok()})});
    peer=p;conn=c;local=null;recebido=performance.now();
    c.on('data',d=>{if(conn!==c)return;recebido=performance.now();entrega(d)});
    c.on('close',()=>{if(conn===c){assume();proxima=performance.now()+300+Math.random()*900}});cb.status('online')}}
  catch(e){console.warn(e);assume();cb.status('Sem conexão: jogando com NPCs, tentando conectar…');proxima=performance.now()+4000+Math.random()*4000}
  procurando=false}
 const tique=()=>{const now=performance.now(),dt=Math.min(.1,(now-antes)/1000),parou=now-antes>6000;antes=now;
  // o aparelho ficou suspenso: os outros já me consideraram fora, então entro de novo
  if(parou&&peer){larga();local=null;proxima=0}
  if(conn&&now-recebido>5000){assume();proxima=now}
  if(!peer&&!procurando&&now>=proxima)procurar();
  cb.tique(dt);
  if(local)entrega(local.sync(cb.estado(),'host'));
  else if(conn?.open&&!(conn.dataChannel?.bufferedAmount>65536))conn.send(cb.estado())};
 addEventListener('pagehide',()=>larga()); // fechou o app: libera a sala na hora
 addEventListener('pageshow',e=>{if(e.persisted){local=null;proxima=0}});
 local=sala(null);
 relogio(50,tique);
 return{get host(){return!!local}}}

// armas do NPC: mesma conta em todos os aparelhos (9 armas no jogo)
let modoNpc=0;try{modoNpc=+localStorage.getItem('modo')||0}catch{}
export const mudarModo=m=>modoNpc=m;
export function trioNpc(g,mortes,abates){const m=modoNpc;if(m)return[m===2?0:m===3?2:(abates|0)%3];let s=g*7919+mortes*104729+13;const l=[0,1,2,3,4,5,6,7,8],r=[];for(let k=0;k<3;k++){s=(s*9301+49297)%233280;r.push(l.splice(Math.floor(s/233280*l.length),1)[0])}return r}
