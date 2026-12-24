// fim de partida: a câmera sai do jogador, mostra os 3 primeiros em câmera lenta e volta
import * as THREE from 'three';
const DURA=2.6,IDA=.8,VOLTA=1;
const suave=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const legenda=document.createElement('div');
legenda.style.cssText='left:0;right:0;bottom:12vh;z-index:9;display:none;text-align:center;pointer-events:none;color:#fff;font:700 34px Teko,system-ui,sans-serif;text-shadow:0 2px 10px #000';
document.body.append(legenda);
const olho=new THREE.Vector3(),alvo=new THREE.Vector3(),pos=new THREE.Vector3(),dir=new THREE.Vector3(),mira=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),m=new THREE.Matrix4(),cima=new THREE.Vector3(0,1,0);
let t=0,lista=null;
export function vitoria(dt,fim,cam,montarLista,parede){
 if(!fim){lista=null;t=0;legenda.style.display='none';return false}
 lista??=montarLista();t+=dt;const total=lista.length*DURA;
 if(t>=total+VOLTA||!lista.length){legenda.style.display='none';return false}
 olho.copy(cam.position);q0.copy(cam.quaternion);
 const i=Math.min(lista.length-1,t/DURA|0),local=t-i*DURA,v=lista[i];
 // órbita lenta em volta do vencedor, sem atravessar parede
 const orbita=(w,s,p,a)=>{a.set(w.e[0],w.e[1]+.55,w.e[2]);const ang=w.e[3]+Math.PI-.7+s*.35;dir.set(Math.sin(ang),.22,Math.cos(ang)).normalize();
  const d=parede?Math.max(.35,Math.min(1.15,parede(a,dir,1.3)-.15)):1.15;p.copy(a).addScaledVector(dir,d)};
 orbita(v,local,pos,alvo);q1.setFromRotationMatrix(m.lookAt(pos,alvo,cima));
 let k=1;
 if(t>=total){k=1-suave((t-total)/VOLTA)}else if(i===0)k=suave(local/IDA);
 cam.position.lerpVectors(olho,pos,k);cam.quaternion.slerpQuaternions(q0,q1,k);cam.updateMatrixWorld();
 for(const w of lista){const o=w.o;if(!o)continue;o.g.visible=true;if(o.s)o.s.visible=false;o.g.position.set(w.e[0],w.e[1],w.e[2]);o.g.rotation.set(0,w.e[3],0,'YXZ');o.andar(w.e);o.anima(dt*.3,w.arma,true,0,0)}
 legenda.style.display=t<total?'block':'none';legenda.textContent=`${v.lugar}º lugar · ${v.nome} · ${v.abates} abates`;
 return true}
