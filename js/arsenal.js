import {grito} from './explosao.js';
// granada com arco previsto, faca e desafios do dia
import * as THREE from 'three';
import {icone} from './menu.js';
export function criarArsenal(scene,S,explodir,facada,explosao){
 const $=i=>document.getElementById(i),dia=Math.floor(Date.now()/864e5);
 const LISTA=[['abates','Elimine 10 oponentes',10],['cabeca','Acerte 8 tiros na cabeça',8],['granada','2 eliminações com granada',2],['faca','2 eliminações com faca',2],['longe','Elimine a mais de 15 m',1],['serie','Faça 5 eliminações seguidas',5]];
 const DIA=[0,2,4].map(k=>LISTA[(dia+k)%6]);
 let feito={};try{const s=JSON.parse(localStorage.getItem('desafios'));if(s?.dia===dia)feito=s.feito}catch{}
 document.querySelector('.painel.op').insertAdjacentHTML('beforeend','<small id="desaf" style="white-space:pre-line"></small><small>G (segurar e soltar): granada · Q: faca</small>');
 const info=document.createElement('div');info.id='ainfo';info.style.cssText='position:fixed;left:50%;bottom:32px;transform:translateX(-50%);color:#fff;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap';document.body.append(info);
 const nota=(m,cor='#8cf')=>{const e=document.createElement('div');e.textContent=m;e.style.cssText=`position:fixed;left:50%;top:30%;translate:-50%;color:${cor};font:700 20px system-ui,sans-serif;text-shadow:0 1px 4px #000;pointer-events:none`;document.body.append(e);e.animate([{opacity:1},{opacity:1,offset:.7},{opacity:0}],1800).onfinish=()=>e.remove()};
 const lista=()=>$('desaf').textContent='Desafios de hoje\n'+DIA.map(([k,t,n])=>`${(feito[k]||0)>=n?'✔':'•'} ${t} (${Math.min(n,feito[k]||0)}/${n})`).join('\n');lista();
 function soma(k,v){const d=DIA.find(x=>x[0]===k);if(!d||(feito[k]||0)>=d[2])return;feito[k]=v??(feito[k]||0)+1;if(feito[k]>=d[2])nota('Desafio completo: '+d[1],'#ffd54a');try{localStorage.setItem('desafios',JSON.stringify({dia,feito}))}catch{}lista()}
 let antes='',qtd=2,mira=0,corta=0,serie=0,abates=0,esperaFaca=0,esperaNpc=8,ctx=null,vivo=true,ultG=[[],0],ultF=[null,0];
 const reset=()=>{qtd=2;mira=corta=serie=abates=0};
 addEventListener('keydown',e=>{if(e.repeat||e.target.tagName==='INPUT')return;if(e.code==='KeyG')mira=1;if(e.code==='KeyQ')corta=1});
 addEventListener('keyup',e=>{if(e.code==='KeyG'&&mira)mira=2});addEventListener('blur',()=>mira=corta=0);
 const botoes=matchMedia('(pointer:coarse)').matches?[['Gran.',116,()=>mira=1,()=>mira&&(mira=2)],['Faca',172,()=>corta=1,()=>{}]].map(([r,y,a,b])=>{const e=document.createElement('button');e.className='t';e.id=y===116?'tg':'tk';e.textContent=r;e.hidden=true;e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);a()};e.onpointerup=b;e.onpointercancel=()=>mira=0;document.body.append(e);return e}):[];
 // física: testa cada eixo separado; bateu, quica
 const eixo=new THREE.Vector3();
 function voar(p,v,dt,parede){v.y-=9*dt;for(const k of['x','y','z']){const d=v[k]*dt;if(!d)continue;eixo.set(0,0,0)[k]=Math.sign(d);const m=Math.abs(d)+.05;if(parede&&parede(p,eixo,m)<m){v.multiplyScalar(.75);v[k]*=-.6}else p[k]+=d}}
 const bola=new THREE.SphereGeometry(.05,8,6),casco=new THREE.MeshBasicMaterial({color:0x2f4a22}),vivas=[],livres=[];
 function solta(p,v,dono,tempo){const m=livres.pop()||new THREE.Mesh(bola,casco);m.position.copy(p);scene.add(m);vivas.push({m,v,dono,t:tempo})}
 // clarão e estilhaços reaproveitados
 const arco=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:30},()=>new THREE.Vector3())).setAttribute('normal',new THREE.Float32BufferAttribute(90,3)),new THREE.LineBasicMaterial({color:0xffe08a}));arco.frustumCulled=false;arco.visible=false;scene.add(arco);
 const p=new THREE.Vector3(),v=new THREE.Vector3();
 const arremesso=c=>{const{E,yaw,pitch}=c,cp=Math.cos(pitch);p.set(E[0],E[1]+.75,E[2]);v.set(-Math.sin(yaw)*cp*6,Math.sin(pitch)*6+2,-Math.cos(yaw)*cp*6)};
 const corte=()=>{const e=document.createElement('div');e.style.cssText='position:fixed;left:20%;top:50%;width:60%;height:4px;background:#fff;rotate:-25deg;pointer-events:none;box-shadow:0 0 12px #fff';document.body.append(e);e.animate([{scale:'0 1',opacity:1},{scale:'1 1',opacity:0}],220).onfinish=()=>e.remove()};
 function quadro(c){ctx=c;const{dt,E,parede}=c,hp=E[4],jogando=c.ph===2&&hp>0;
  for(const b of botoes)b.hidden=!$('menu').hidden;
  if(hp>0&&!vivo)qtd=Math.max(qtd,2);if(hp<=0)serie=0;vivo=hp>0;
  arco.visible=mira===1&&jogando&&qtd>0;
  if(arco.visible){arremesso(c);const a=arco.geometry.attributes.position;for(let i=0;i<30;i++){voar(p,v,.05,parede);a.setXYZ(i,p.x,p.y,p.z)}a.needsUpdate=true}
  if(mira===2){if(jogando&&qtd>0){qtd--;arremesso(c);solta(p,v.clone(),0,1.8);S.toca('troca',.5,.7)}mira=0}
  esperaFaca-=dt;if(corta){corta=0;if(jogando&&esperaFaca<=0){esperaFaca=.8;corte();S.toca('troca',.7,2);const id=facada();if(id!=null){ultF=[id,performance.now()];S.toca('acerto',1,.7)}}}
  // NPCs também lançam granadas (simulados neste aparelho)
  if(jogando&&(esperaNpc-=dt)<=0){esperaNpc=1;for(let i=1;i<8;i++){const k=i*8;if(!(c.npcs>>i&1)||E[k+4]<=0||E[k+7]<=.45)continue;
    let alvo=-1,m=9;for(let j=0;j<8;j++){const r=Math.hypot(E[j*8]-E[k],E[j*8+2]-E[k+2]);if(j!==i&&E[j*8+4]>0&&r<m){m=r;alvo=j*8}}
    if(alvo<0||m<3||Math.random()>.35)continue;const t=.9,err=()=>(Math.random()-.5)*1.4;p.set(E[k],E[k+1]+.75,E[k+2]);
    solta(p,new THREE.Vector3((E[alvo]-E[k]+err())/t,(E[alvo+1]-E[k+1]-.6)/t+4.5*t,(E[alvo+2]-E[k+2]+err())/t),i,1.6);S.em('troca',E[k],E[k+2],E,c.yaw,2,.6);esperaNpc=10;break}}
  for(let i=vivas.length-1;i>=0;i--){const g=vivas[i];voar(g.m.position,g.v,dt,parede);if((g.t-=dt)>0)continue;
   const onde=g.m.position;scene.remove(g.m);livres.push(g.m);vivas.splice(i,1);const ids=explodir(onde,g.dono);if(!g.dono)ultG=[ids,performance.now()];
   explosao.boom(onde,1.2);grito('KABUM!')}
  const chave=[$('menu').hidden,qtd].join();if(chave!==antes){antes=chave;info.innerHTML=$('menu').hidden?`${icone('granada',18).repeat(qtd)||'Sem granadas'} ${botoes.length?'':'<b>G</b> &nbsp; '+icone('faca',18)+' <b>Q</b>'}`:''}}
 const boom=(onde,e=1.2)=>explosao.boom(onde,e);
 function abate(id){const t=performance.now();abates++;serie++;if(abates%2===0)qtd=Math.min(3,qtd+1);
  soma('abates');if((feito.serie||0)<serie)soma('serie',serie);
  if(t-ultG[1]<1500&&ultG[0].includes(id))soma('granada');if(t-ultF[1]<1500&&ultF[0]===id)soma('faca');
  const r=ctx?.linha(id);if(r&&Math.hypot(r[0]-ctx.E[0],r[2]-ctx.E[2])>15)soma('longe')}
 return{quadro,abate,boom,reset:()=>{reset();for(const g of vivas)scene.remove(g.m),livres.push(g.m);vivas.length=0;esperaNpc=8},cabeca:()=>soma('cabeca')}}
