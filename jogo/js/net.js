// Online P2P (WebRTC via PeerJS). Quem abre a sala é o host e decide vida, abates, tempo e personagens.
const PREFIXO='arenadosovos-edi-v3-',MAX=3;
function sala(modo){
 const P=new Map();let t0=null,id=0,seq=0;const F=[];
 const novo=(p,now)=>{p.hp=100;p.dead=0};
 const sync=(d,key)=>{const now=performance.now()/1000;
  for(const[k,p]of P)if(k!==key&&now-p.seen>5)P.delete(k);
  let p=P.get(key);const livre=c=>![...P.values()].some(q=>q!==p&&q.c===c);
  if(!p){if(P.size>=MAX)return{full:1};p={c:[d.ch,0,1,2].find(c=>c>=0&&c<MAX&&livre(c)),kills:0,deaths:0,ready:false,pos:null,tok:3,tt:now};novo(p,now);P.set(key,p)}
  else if(d.ch!==p.c&&d.ch>=0&&d.ch<MAX&&livre(d.ch))p.c=d.ch;
  p.seen=now;
  if(p.hp>0&&now-(p.hit||0)>5)p.hp=Math.min(100,p.hp+8*Math.min(.5,now-(p.rt||now)));p.rt=now;
  if([d.x,d.y,d.z,d.yaw].every(Number.isFinite))p.pos=[d.x,d.y,d.z];
  if(d.ready&&!p.ready)novo(p,now);
  Object.assign(p,{ready:!!d.ready,yaw:+d.yaw||0,fire:d.fire?1:0,wp:d.wp|0,rl:d.rl?1:0});
  if(p.dead&&now>=p.dead)novo(p,now);
  p.tok=Math.min(3,p.tok+(now-p.tt)*9.5);p.tt=now;
  const rs=[...P.values()].filter(q=>q.ready);
  for(const[c,dano]of(d.hits||[]).slice(0,5)){const q=rs.find(q=>q.c===c);
   if(!(q&&q!==p&&t0!==null&&now-t0>3&&now-t0<303&&p.tok>=1&&p.ready&&p.hp>0&&q.hp>0&&p.pos&&q.pos))continue;
   p.tok--;const dx=q.pos[0]-p.pos[0],dz=q.pos[2]-p.pos[2],r=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)-p.yaw;
   if(r>100||(r>2&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.9))continue;
   q.hit=now;q.hp-=modo()===1?100:Math.max(0,Math.min(100,+dano||0));
   if(q.hp<=0){q.hp=0;q.dead=now+3;q.deaths++;p.kills++;F.push({n:++seq,k:p.c,v:q.c,w:p.wp});if(F.length>5)F.shift()}}
  if(!rs.length)t0=null;
  else if(t0===null||now-t0>=309){t0=now;id++;for(const q of P.values()){q.kills=0;novo(q,now)}}
  const t=t0===null?0:now-t0,[phase,timer]=t0===null?[0,0]:t<3?[1,3-t]:t<303?[2,303-t]:[3,309-t];
  return{feed:F,you:p.c,taken:[...P.values()].filter(q=>q!==p).map(q=>q.c),n:P.size,match:id,phase,timer,me:{hp:p.hp,deaths:p.deaths},
   players:rs.filter(q=>q.pos).map(q=>({c:q.c,x:q.pos[0],y:q.pos[1],z:q.pos[2],yaw:q.yaw,fire:q.fire,wp:q.wp,rl:q.rl,hp:q.hp,kills:q.kills}))}};
 return{sync,sair:k=>P.delete(k)}}

// entrar(nome, {estado, snapshot, caiu, modo}) -> promessa de {host, fechar}
export async function entrar(nome,cb){
 const{Peer}=await import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm');
 const abrir=id=>new Promise((ok,no)=>{const o=window.PEER_OPTS||{},p=id?new Peer(id,o):new Peer(o);
  const t=setTimeout(()=>{p.destroy();no(new Error('sem resposta do servidor de salas'))},10000);
  p.once('open',()=>{clearTimeout(t);ok(p)});p.once('error',e=>{clearTimeout(t);p.destroy();no(e)})});
 const sid=PREFIXO+nome;let peer,timer,vivo=true;
 const fechar=()=>{vivo=false;clearInterval(timer);peer?.destroy()};
 try{peer=await abrir(sid)}catch(e){if(e.type!=='unavailable-id')throw e}
 if(peer){const s=sala(cb.modo);
  peer.on('connection',c=>{c.on('data',d=>{if(vivo&&d&&c.open)c.send(s.sync(d,c.peer))});c.on('close',()=>s.sair(c.peer))});
  peer.on('disconnected',()=>{if(vivo&&!peer.destroyed)peer.reconnect()});
  const tick=()=>cb.snapshot(s.sync(cb.estado(),'host'));tick();timer=setInterval(tick,50);
  return{host:true,fechar}}
 peer=await abrir();
 const c=peer.connect(sid,{reliable:true,serialization:'json'});
 await new Promise((ok,no)=>{const t=setTimeout(()=>{peer.destroy();no(new Error('não conectou ao dono da sala'))},12000);c.once('open',()=>{clearTimeout(t);ok()})});
 const caiu=()=>{if(!vivo)return;fechar();cb.caiu()};
 let ultimo=performance.now();
 c.on('data',d=>{ultimo=performance.now();if(vivo)cb.snapshot(d)});c.on('close',caiu);
 timer=setInterval(()=>{if(performance.now()-ultimo>7000)return caiu();if(c.open)c.send(cb.estado())},50);
 return{host:false,fechar}}
