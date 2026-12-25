// Sala única, online P2P (WebRTC via PeerJS). O primeiro a entrar é o host: decide vida, abates, tempo e NPCs.
// Se o host sai, outro jogador assume a partida de onde estava. Sem nenhum jogador real, a partida acaba.
const SALA='arenadosovos-edi-v6-unica',MAX=8,NA_PARTIDA=5,DUR=300,FIM=15;
// tempos da sala: fila para entrar, voto do modo, voto dos bots; todos votaram = fecha em 1,5 s
export const FILA=10,VOTO=12,VOTO_BOTS=8;
export const MODOS=[
 {nome:'Clássico',texto:'Todos contra todos com 3 armas sorteadas a cada vida.'},
 {nome:'Corrida de Armas',texto:'Cada eliminação troca sua arma. Quem passar pelas 9 vence.'},
 {nome:'Caos Explosivo',texto:'Lançador e RPG para todo mundo. Tudo vai pelos ares.'}];
export const ESCADA=[0,5,3,4,6,1,7,8,2]; // ordem das armas na corrida
export const NPCS=['Falcão','Lobo','Víbora','Corvo','Urso','Tigre','Águia','Onça'];
// 8 lugares fixos; NPCs só completam a partida até NA_PARTIDA, o resto das vagas fica vazio
export function sala(ant){
 const P=new Map(),agora=()=>performance.now()/1000;
 const E=Array.from({length:MAX},()=>({hp:100,kills:0,deaths:0,dead:0,hit:0,pos:null,yaw:0,fire:0,wp:0,rl:0}));
 let id=ant?.match??(Math.random()*1e9|0),seq=0;const F=[];
 let etapa=!ant?'fila':ant.phase?'jogo':ant.lobby.etapa,prazo=agora()+(ant&&!ant.phase?ant.lobby.resta:FILA),t0=agora()-(ant?.t??0),modo=ant?.modo??0,bots=ant?.bots??true,vencedor=ant?.vencedor??null,nBoom=ant?.booms?.at(-1)?.n??0;const booms=[];
 if(ant){for(const p of ant.players)Object.assign(E[p.g],{hp:p.hp||100,kills:p.kills,deaths:p.deaths,pos:p.vivo?[p.x,p.y,p.z]:null,yaw:p.yaw});
  F.push(...ant.feed);seq=F.at(-1)?.n??0}
 const zera=e=>{e.hp=100;e.dead=0};
 const dono=g=>{for(const p of P.values())if(p.g===g)return p};
 function acerto(k,v,dano,w,now){const q=E[v];if(!q||v===k||q.hp<=0||E[k].hp<=25||!q.pos)return;
  q.hit=now;q.por=k;q.hp-=Math.max(0,Math.min(100,+dano||0));
  if(q.hp<=0){q.hp=0;q.dead=now+3;q.deaths++;E[k].kills++;if(E[k].hp>0)E[k].hp=Math.min(100,E[k].hp+25);F.push({n:++seq,k,v,w});if(F.length>5)F.shift()}}
 function sync(d,key){const now=agora();
  for(const[k,p]of P)if(k!==key&&now-p.seen>5)P.delete(k);
  let p=P.get(key);
  if(!p){if(P.size>=MAX)return{full:1};
   const livre=g=>Number.isInteger(g)&&g>=0&&g<MAX&&!dono(g),volta=d.match===id&&livre(d.eu);
   p={g:volta?d.eu:[...E.keys()].find(livre),tok:3,tt:now};P.set(key,p);
   if(!volta)Object.assign(E[p.g],{hp:100,kills:0,deaths:0,dead:0,pos:null})}
  p.seen=now;p.nome=String(d.nome||'').slice(0,14);
  // voto só vale para a rodada atual
  if(d.voto?.r===id){if(etapa==='modo'&&MODOS[d.voto.m])p.vm=d.voto.m;if(etapa==='bots'&&(d.voto.b===0||d.voto.b===1))p.vb=d.voto.b}
  if(etapa!=='jogo')avancar(now);
  if(etapa!=='jogo')return lobby(p,now);
  const eu=E[p.g],t=now-t0,valendo=t>3&&t<DUR+3;
  const poe=(e,x,y,z,yaw,fire)=>{if([x,y,z,yaw].every(Number.isFinite)){e.pos=[x,y,z];e.yaw=yaw;e.fire=fire?1:0}};
  // quem ainda não recebeu a partida (saindo da sala de espera) não manda posição
  if(d.match===id){poe(eu,d.x,d.y,d.z,d.yaw,d.fire);eu.wp=d.wp|0;eu.inv=d.inv;eu.rl=d.rl?1:0}
  // explosões (granada, foguete) para todos verem
  if(valendo&&d.match===id)for(const b of(d.booms||[]).slice(0,4))if(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)){booms.push({n:++nBoom,g:p.g,b});if(booms.length>12)booms.shift()}
  if(valendo&&d.queda>0&&eu.hp>0){eu.hit=now;eu.hp-=Math.min(100,+d.queda||0);if(eu.hp<=0){eu.hp=0;eu.dead=now+3;eu.deaths++;F.push({n:++seq,k:p.g,v:p.g,w:eu.wp});if(F.length>5)F.shift()}}
  p.tok=Math.min(5,p.tok+(now-p.tt)*9.5);p.tt=now;
  if(valendo&&d.match===id)for(const[v,dano,area]of(d.hits||[]).slice(0,5)){const q=E[v];if(p.tok<1||!q?.pos||!eu.pos)continue;p.tok--;
   const dx=q.pos[0]-eu.pos[0],dz=q.pos[2]-eu.pos[2],r=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)-eu.yaw;
   if(r>100||(!area&&r>2&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.9))continue;
   acerto(p.g,v,dano,eu.wp,now)}
  // só o host move os NPCs
  if(key==='host'){
   for(const[g,x,y,z,yaw,fire]of d.npc||[])if(E[g]&&!dono(g)){poe(E[g],x,y,z,yaw,fire);E[g].wp=trioNpc(g,E[g].deaths,E[g].kills,modo)[0];E[g].rl=0}
   if(valendo)for(const[k,v,dn]of d.tirosNpc||[])if(E[k]&&!dono(k))acerto(k,v,dn||14,trioNpc(k,E[k].deaths,E[k].kills,modo)[0],now);
   for(const e of E){const dt=Math.min(.5,now-(e.rt||now));e.rt=now;
    if(e.hp>0&&e.hp<=25){e.chao||=now;
     const perto=e.pos&&E.some(o=>o!==e&&o.hp>25&&o.pos&&Math.hypot(o.pos[0]-e.pos[0],o.pos[2]-e.pos[2])<1.3&&Math.abs(o.pos[1]-e.pos[1])<.7);
     e.ajuda=perto?(e.ajuda||0)+dt:0;
     if(e.ajuda>=5){e.hp=50;e.hit=now}
     else if(now-e.chao>20){e.hp=0;e.dead=now+3;e.deaths++;if(e.por!=null&&E[e.por]!==e&&E[e.por])E[e.por].kills++}}
    else{e.chao=e.ajuda=0;if(e.hp>0&&e.hp<100&&now-e.hit>5)e.hp=Math.min(100,e.hp+8*dt)}
    if(e.dead&&now>=e.dead)zera(e)}
   if(t>=DUR+3+FIM){reiniciar(now);return lobby(p,now)}}
  // corrida de armas: termina quando alguém passa por todas
  if(modo===1&&vencedor===null){const g=E.findIndex(e=>e.kills>=ESCADA.length);if(g>=0){vencedor=g;t0=Math.min(t0,now-DUR-3)}}
  const bot=npcsDaSala();
  E.forEach((e,g)=>{if(!bot[g]&&!dono(g)){Object.assign(e,{pos:null,fire:0,kills:0,deaths:0});zera(e)}});
  const s=now-t0,[phase,timer]=s<3?[1,3-s]:s<DUR+3?[2,DUR+3-s]:[3,DUR+3+FIM-s];
  return{...base(p,bot),t:s,phase,timer}}
 function npcsDaSala(){let falta=bots&&etapa==='jogo'?NA_PARTIDA-P.size:0;return E.map((e,g)=>!dono(g)&&falta-->0)}
 function base(p,bot){return{feed:F,booms,you:p.g,match:id,modo,bots,vencedor,
   players:E.map((e,g)=>{const q=dono(g),[x,y,z]=e.pos??[0,0,0];return{g,npc:bot[g],fora:!q&&!bot[g],vivo:!!e.pos,nome:q?q.nome||'Jogador '+(g+1):NPCS[g],x,y,z,yaw:e.yaw,fire:e.fire,wp:e.wp,inv:e.inv,rl:e.rl,hp:e.hp,kills:e.kills,deaths:e.deaths}})}}
 // maioria vence; empate é sorteado entre os empatados; sem voto, a primeira opção
 function maioria(n,campo){const c=Array(n).fill(0);for(const q of P.values())if(q[campo]!=null)c[q[campo]]++;const m=Math.max(...c),l=c.map((v,i)=>i).filter(i=>c[i]===m);return m?l[Math.random()*l.length|0]:null}
 function avancar(now){
  const campo={modo:'vm',bots:'vb'}[etapa];
  if(campo&&[...P.values()].every(q=>q[campo]!=null))prazo=Math.min(prazo,now+1.5);
  if(now<prazo)return;
  if(etapa==='fila'){etapa='modo';prazo=now+VOTO}
  else if(etapa==='modo'){modo=maioria(3,'vm')??0;etapa='bots';prazo=now+VOTO_BOTS}
  else{bots=(maioria(2,'vb')??1)===1;etapa='jogo';t0=now;F.length=0;vencedor=null;for(const e of E){Object.assign(e,{kills:0,deaths:0,pos:null,fire:0,rt:0});zera(e)}}}
 function reiniciar(now){id++;etapa='fila';prazo=now+FILA;vencedor=null;F.length=0;for(const q of P.values())q.vm=q.vb=null;for(const e of E){Object.assign(e,{kills:0,deaths:0,pos:null,fire:0});zera(e)}}
 function lobby(p,now){const l=[...P.values()].sort((a,b)=>a.g-b.g),conta=(c,v)=>l.filter(q=>q[c]===v).length;
  return{...base(p,Array(MAX).fill(false)),t:0,phase:0,timer:0,lobby:{etapa,resta:Math.max(0,prazo-now),votos:[0,1,2].map(i=>conta('vm',i)),votosBots:[conta('vb',0),conta('vb',1)],meu:{m:p.vm??null,b:p.vb??null},gente:l.map(q=>({g:q.g,nome:q.nome||'Jogador '+(q.g+1),votou:etapa==='modo'?q.vm!=null:etapa==='bots'?q.vb!=null:false}))}}}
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
 relogio(50,tique);
 return{get host(){return!!local}}}

// armas de cada NPC: mesma conta em todos os aparelhos (9 armas no jogo)
export function trioNpc(g,mortes,abates,modo=0){
 if(modo===1)return[ESCADA[Math.min(ESCADA.length-1,abates|0)]];
 if(modo===2)return[(g+mortes)%2?8:7];
 let s=g*7919+mortes*104729+13;const l=[0,1,2,3,4,5,6,7,8],r=[];for(let k=0;k<3;k++){s=(s*9301+49297)%233280;r.push(l.splice(Math.floor(s/233280*l.length),1)[0])}return r}
