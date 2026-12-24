// recursos extras: avisos, estatísticas, cenas em tempo real, animações dos NPCs e opções
import * as THREE from 'three';
import {ALTURA} from './config.js';
const ler=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k))}}catch{return d}},gravar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export function criarExtras(S){
 const cfg=ler('extra',{fov:68,vol:1,cor:'#ffffff',tam:1,num:1,vib:1,cine:1}),rec=ler('recordes',{serie:0,longe:0,abates:0});
 document.head.insertAdjacentHTML('beforeend',`<style>#ex,#ex *{pointer-events:none;color:#fff;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000}#ex>*{position:fixed}
#eb{left:0;right:0;top:64%;text-align:center;font-size:24px!important}#ebu{left:0;right:0;top:8px;margin-top:64px;text-align:center}#ei{left:50%;top:56%;transform:translateX(-50%);white-space:nowrap}
#eh{left:50%;top:50%;margin:-14px;width:28px;height:28px;opacity:0;font-size:28px!important;line-height:28px;text-align:center}
#ed{left:50%;top:50%;width:180px;height:180px;margin:-90px;border-radius:50%;border-top:8px solid #ff3b2f;opacity:0}#ev{inset:0;box-shadow:inset 0 0 120px 30px #b00;opacity:0}
#er{left:50%;top:50%;width:40px;height:40px;margin:-20px;border-radius:50%;mask:radial-gradient(transparent 15px,#000 16px)}
.el{left:0;right:0;height:0;background:#000;transition:height .3s}#et{display:none;left:50%;top:50%;transform:translate(-50%,-50%);background:#000c;padding:16px;white-space:pre;font-family:monospace!important}</style>`);
 const raiz=document.createElement('div');raiz.id='ex';raiz.innerHTML='<div class="el" style="top:0"></div><div class="el" style="bottom:0"></div><div id="ev"></div><div id="ed"></div><div id="er"></div><div id="eh">✕</div><div id="ebu"></div><div id="ei"></div><div id="eb"></div><div id="et"></div>';document.body.append(raiz);
 const $=i=>document.getElementById(i),txt=(i,v)=>{const e=$(i);if(e.textContent!==v)e.textContent=v};
 const pisca=(i,ms,de=1)=>$(i).animate([{opacity:de},{opacity:0}],ms);
 let fila=0;const aviso=(m,cor='#fff')=>{const e=document.createElement('div');e.textContent=m;e.style.color=cor;$('eb').append(e);e.animate([{opacity:0,scale:1.4},{opacity:1,scale:1,offset:.1},{opacity:1,offset:.75},{opacity:0}],1800).onfinish=()=>e.remove();if($('eb').children.length>3)$('eb').firstChild.remove()};
 let serie,multi,ultimo,cabecas,mortes,abates,alvoD,vida,voo,tm_,matador=-1,tMorte,folego=1,pulm=4,inicio,seg,mudo=0;
 const reset=()=>{serie=multi=ultimo=cabecas=mortes=abates=alvoD=voo=tMorte=0;vida=100;matador=-1;inicio=performance.now()};reset();
 if(!cfg.v4){cfg.v4=1;cfg.aa=1;cfg.res=Math.max(cfg.res,85)}if(!cfg.v3){cfg.v3=1;cfg.fov=Math.min(cfg.fov,68)}
 const vib=p=>cfg.vib&&navigator.vibrate?.(p);
 const aplicar=()=>{S.volume(mudo?0:cfg.vol);const x=$('x');x.style.scale=cfg.tam;x.style.filter=cfg.cor==='#ffffff'?'':`drop-shadow(0 0 2px ${cfg.cor}) drop-shadow(0 0 2px ${cfg.cor})`;gravar('extra',cfg)};
 // opções no menu
 const faixa=(k,r,a,b,p)=>`<label>${r}<input data-e="${k}" type="range" min="${a}" max="${b}" step="${p}" value="${cfg[k]}"></label>`,marca=(k,r)=>`<label>${r}<input data-e="${k}" type="checkbox" ${cfg[k]?'checked':''}></label>`;
 const painel=document.querySelector('.painel.op');painel.insertAdjacentHTML('beforeend',faixa('fov','Campo de visão',55,90,1)+faixa('vol','Volume',0,1,.05)+faixa('tam','Tamanho da mira',.6,1.8,.1)+`<label>Cor da mira<input data-e="cor" type="color" value="${cfg.cor}"></label>`+marca('num','Números de dano')+marca('vib','Vibração')+marca('cine','Cenas de morte e retorno')+'<small>Tab placar · M mudo · H esconde HUD · F tela cheia · Shift na luneta: prender o fôlego</small>');
 painel.addEventListener('input',e=>{const i=e.target,k=i.dataset.e;if(!k)return;cfg[k]=i.type==='checkbox'?+i.checked:i.type==='color'?i.value:+i.value;aplicar()});aplicar();
 let placar=0,semHud=0;
 addEventListener('keydown',e=>{if(e.code==='Tab'){e.preventDefault();placar=1}if(e.repeat||e.target.tagName==='INPUT')return;
  if(e.code==='KeyM'){mudo^=1;aplicar();aviso(mudo?'Som desligado':'Som ligado')}
  if(e.code==='KeyH'){semHud^=1;for(const i of['hud','top','ex','tiros'])$(i).style.opacity=semHud?0:1}
  if(e.code==='KeyF')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()});
 addEventListener('keyup',e=>{if(e.code==='Tab')placar=0});
 $('hud').addEventListener('pointerdown',e=>{if(e.target.closest('.placar'))placar^=1});$('hud').querySelector('.placar').style.pointerEvents='auto';
 // chamado com o registro oficial de abates da sala
 function abate(eu,vitima,nk,nv,idK){
  if(vitima){mortes++;matador=eu?-1:idK;if(serie>=3)aviso(`Sequência de ${serie} encerrada`,'#f88');serie=0;aviso(`Eliminado por ${nk}`,'#ff6a5a');return}
  if(!eu)return;const t=performance.now();abates++;serie++;multi=t-ultimo<4000?multi+1:1;ultimo=t;vib([20,30,40]);
  aviso(`Você eliminou ${nv}${alvoD?` · ${alvoD.toFixed(0)} m`:''}`,'#9dff9d');
  if(multi>1)aviso(['Dupla!','Tripla!','Quádrupla!','Massacre!'][Math.min(multi,5)-2],'#ffd54a');
  const n={3:'Em chamas',5:'Imparável',8:'Lendário',12:'Invencível'}[serie];if(n){aviso(`${n} · ${serie} seguidos`,'#ff9d2e');S.toca('comeco',.5,1.4)}
  if(serie>rec.serie){rec.serie=serie;if(serie>2)aviso('Novo recorde de sequência','#8cf')}
  if(alvoD>rec.longe){rec.longe=alvoD;if(alvoD>8)aviso('Abate mais longo!','#8cf')}
  rec.abates++;gravar('recordes',rec)}
 const v=new THREE.Vector3(),o=new THREE.Vector3(),d=new THREE.Vector3(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
 function quadro(c){const{dt,E,yaw,pitch,cam,parede,ph,tm}=c,hp=E[4];let mexeu=false;
  if(c.hit){const k=c.hit*8,cab=c.alt>.68;alvoD=Math.hypot(E[k]-E[0],E[k+2]-E[2]);if(cab){cabecas++;aviso('Na cabeça!','#ffd54a');S.toca('acerto',1,1.6)}
   $('eh').style.color=cab?'#ffd54a':'#fff';pisca('eh',260);vib(cab?35:12);
   if(cfg.num){v.set(E[k],E[k+1]+c.alt+.15,E[k+2]).project(cam);const n=document.createElement('b');n.textContent=c.dano;n.style.cssText=`position:fixed;left:${(v.x+1)*50+Math.random()*3-1.5}%;top:${(1-v.y)*50}%;${cab?'color:#ffd54a;font-size:22px':''}`;raiz.append(n);n.animate([{translate:'0 0',opacity:1},{translate:'0 -50px',opacity:0}],800).onfinish=()=>n.remove()}}
  // de onde veio o dano
  if(hp<vida){let j=-1,m=1e9;for(let i=1;i<8;i++){const r=Math.hypot(E[i*8]-E[0],E[i*8+2]-E[2]);if(E[i*8+7]>.2&&r<m){m=r;j=i*8}}
   if(j>=0){const x=E[j]-E[0],z=E[j+2]-E[2];$('ed').style.rotate=Math.atan2(x*Math.cos(yaw)-z*Math.sin(yaw),-x*Math.sin(yaw)-z*Math.cos(yaw))+'rad';pisca('ed',900,.9)}vib(60)}
  if(hp>0&&vida<=0){voo=cfg.cine?1:0;matador=-1;tMorte=0;aviso('De volta à arena')}
  vida=hp;
  $('ev').style.opacity=hp>0&&hp<35?(35-hp)/35*(.55+.25*Math.sin(c.t*.008)):0;
  const morto=hp<=0;for(const e of raiz.querySelectorAll('.el'))e.style.height=morto&&cfg.cine?'9vh':'0';
  // cena de morte: a câmera procura quem te eliminou
  if(morto&&cfg.cine&&ph===2){tMorte+=dt;const r=c.linha(matador);if(r&&tMorte>.9){qa.copy(cam.quaternion);cam.lookAt(r[0],r[1]+.6,r[2]);qb.copy(cam.quaternion);cam.quaternion.copy(qa).slerp(qb,Math.min(1,(tMorte-.9)*1.5));cam.updateMatrixWorld();mexeu=true}}
  // retorno: a câmera desce até os olhos, sem atravessar o teto
  if(voo>0&&hp>0){voo=Math.max(0,voo-dt*1.4);const teto=parede?parede(o.copy(cam.position),d.set(0,1,0),4):4,k=voo*voo;cam.position.y+=k*Math.max(0,teto-.15);cam.rotation.set(pitch-k*1.1,yaw,0);cam.updateMatrixWorld();mexeu=true}
  // anel de recarga e avisos de munição
  $('er').style.background=c.rl==null?'none':`conic-gradient(#fff ${c.rl*360}deg,#fff3 0)`;
  // bússola, distância da mira e informações
  const g=((-yaw*180/Math.PI)%360+360)%360,p=['N','NE','L','SE','S','SO','O','NO'],i=Math.round(g/45)%8;
  d.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));o.set(E[0],E[1]+.8,E[2]);
  if((seg=(seg||0)+dt)>.12){seg=0;const dist=parede?parede(o,d,60):60;txt('ei',morto?'':dist<60?dist.toFixed(1)+' m':'');
   txt('ebu',(morto&&E[6]>0?`Volta em ${Math.ceil(E[6])}`:c.ammo===0?'Recarregando':c.ammo<=c.pente*.25?'Pouca munição':''));$('ebu').style.whiteSpace='pre';
   const t=$('et');t.style.display=placar||ph===3?'block':'none';if(t.style.display==='block'){const s=(performance.now()-inicio)/1000|0;
    t.textContent=c.placar().sort((a,b)=>b[1]-a[1]).map((r,n)=>`${n+1}º ${r[0].padEnd(14)} ${r[1]}`).join('\n')+`\n\nAbates ${abates} · Mortes ${mortes} · K/D ${(abates/Math.max(1,mortes)).toFixed(2)}\nPrecisão ${c.tiros?Math.round(c.acertos/c.tiros*100):0}% · Na cabeça ${cabecas}\nPatente: ${['Recruta','Soldado','Sargento','Capitão','General'][Math.min(4,rec.abates/25|0)]}\nRecordes: ${rec.serie} seguidos · ${rec.longe.toFixed(0)} m\nTempo ${s/60|0}:${String(s%60).padStart(2,'0')}`}}
  if(ph===2){const s=Math.ceil(tm);if(s!==tm_){if(s===60)aviso('Último minuto');if(s===30)aviso('30 segundos!','#f88');if(s<=10&&s>0){aviso(String(s),'#ffd54a');S.toca('coracao',.6)}tm_=s}}
  return mexeu}
 // prender o fôlego: até 4 s de mira firme
 function respirar(quer,dt){const on=quer&&pulm>0;pulm=Math.max(0,Math.min(4,pulm+(on?-dt:quer?0:dt*.8)));folego+=((on?.08:pulm<1?1.6:1)-folego)*Math.min(1,dt*8);return folego}
 // NPCs: reagem na hora à própria velocidade, ao lado do tiro, ao disparo e à queda
 function anima(i,a,e,dt,dir,t){const m=a.m||(a.m={x:e[0],y:e[1],z:e[2],vf:0,vl:0,hp:e[4],f:0,r:0,q:0,vy:0,at:0}),k=Math.min(1,dt*8),s=Math.sin(e[3]),c=Math.cos(e[3]);
  let dx=e[0]-m.x,dz=e[2]-m.z;if(Math.hypot(dx,dz)>1)dx=dz=0;const vy=(e[1]-m.y)/dt;
  m.vf+=((-dx*s-dz*c)/dt-m.vf)*k;m.vl+=((dx*c-dz*s)/dt-m.vl)*k;
  if(e[4]<m.hp)m.f=1;const atira=e[7]>.45;if(atira&&!m.at)m.r=1;if(m.vy<-2&&Math.abs(vy)<.5)m.q=1;
  Object.assign(m,{x:e[0],y:e[1],z:e[2],hp:e[4],at:atira,vy});m.f*=Math.exp(-dt*7);m.r*=Math.exp(-dt*14);m.q*=Math.exp(-dt*9);
  const g=a.g;g.rotation.x+=-m.vf*.045+m.r*.07-(-dir[0]*s-dir[1]*c)*.28*m.f;g.rotation.z+=-m.vl*.07-(dir[0]*c-dir[1]*s)*.28*m.f;
  g.position.y+=Math.sin(t*.0025+i*2)*.004;g.scale.set(ALTURA,ALTURA*(1-.13*m.q),ALTURA)}
 return{cfg,reset,abate,quadro,respirar,anima,get voando(){return voo>.15}}}
