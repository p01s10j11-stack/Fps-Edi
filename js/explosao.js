// explosão cartoon: clarão, bola de fogo, onda de choque, estilhaços que quicam, fumaça e marca no chão.
// Todas as partículas de todas as explosões saem em 3 chamadas de desenho (instâncias).
import * as THREE from 'three';
const r=(a,b)=>a+Math.random()*(b-a),N=360;
const COR=Object.fromEntries(Object.entries({branco:0xfff6c8,amarelo:0xffd21f,laranja:0xff7a00,brasa:0xe8430c,preto:0x0d0a09,fumo:0x2b2522,cinza:0x5a504a}).map(([k,v])=>[k,new THREE.Color(v)]));
export function criarExplosao(scene){
 const inst=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++)m.setColorAt(i,COR.preto);scene.add(m);return m};
 const esfera=new THREE.IcosahedronGeometry(1,1);
 const fogo=inst(esfera,new THREE.MeshBasicMaterial(),N),contorno=inst(esfera,new THREE.MeshBasicMaterial({side:THREE.BackSide}),N),lascas=inst(new THREE.TetrahedronGeometry(1),new THREE.MeshBasicMaterial(),N);
 const P=Array.from({length:N},()=>({vivo:false,p:new THREE.Vector3(),v:new THREE.Vector3(),t:0,vida:1,tam:.1,cor:COR.preto,tipo:'fogo',chao:-1e3,giro:0}));let prox=0;
 const solta=(tipo,pos,vel,tam,vida,cor,chao,atraso=0)=>{const q=P[prox=(prox+1)%N];q.vivo=true;q.tipo=tipo;q.p.copy(pos);q.v.copy(vel);q.tam=tam;q.vida=vida;q.t=-atraso;q.cor=cor;q.chao=chao;q.giro=r(0,6)};
 // onda, clarão e marca queimada reaproveitados
 const aro=new THREE.RingGeometry(.93,1,40);aro.rotateX(-Math.PI/2);const disco=new THREE.CircleGeometry(1,20);disco.rotateX(-Math.PI/2);
 const transp=(geo,cor,extra)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:cor,transparent:true,depthWrite:false,side:THREE.DoubleSide,...extra}));m.visible=false;scene.add(m);return m};
 const usos=Array.from({length:6},()=>({onda:transp(aro,0xffe9a8),flash:transp(esfera,0xfff1b0,{blending:THREE.AdditiveBlending}),marca:transp(disco,0x100b08,{polygonOffset:true,polygonOffsetFactor:-2}),t:99,e:1}));let u=0;
 const d=new THREE.Vector3(),o=new THREE.Vector3(),m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),eixo=new THREE.Vector3(1,1,0).normalize(),esc=new THREE.Vector3();
 const dir=(ymin=-.2)=>d.set(r(-1,1),r(ymin,1),r(-1,1)).normalize();
 const api={
  chaoDe:null, // (posição) => altura do chão logo abaixo, ou null
  boom(pos,e=1){const chao=api.chaoDe?.(pos)??-1e3,x=usos[u++%usos.length];x.t=0;x.e=e;x.flash.position.copy(pos);
   x.onda.position.set(pos.x,chao>-1e3?chao+.04:pos.y,pos.z);x.marca.visible=chao>-1e3&&pos.y-chao<1.2;x.marca.position.set(pos.x,chao+.012,pos.z);
   const bola=(n,cor,raio,tam,vida,atraso)=>{for(let i=0;i<n;i++){dir();solta('fogo',o.copy(pos),d.multiplyScalar(r(.5,1)*raio*e),r(.7,1.15)*tam*e,vida*r(.8,1.15),cor,chao,r(0,atraso))}};
   bola(5,COR.branco,.9,.3,.22,0);bola(8,COR.amarelo,2.5,.34,.4,.03);bola(10,COR.laranja,3.4,.3,.55,.06);bola(7,COR.brasa,3.9,.25,.65,.08);
   for(let i=0;i<12;i++){dir(0);solta('fumo',o.copy(pos).addScaledVector(d,.2*e),d.multiplyScalar(r(.5,1.3)*e),r(.14,.3)*e,r(.9,1.7),i%3?COR.fumo:COR.cinza,chao,r(.12,.35))}
   for(let i=0;i<22;i++){dir(.1);solta('lasca',o.copy(pos),d.multiplyScalar(r(2.5,6)*e),r(.025,.065)*e,r(.8,1.8),[COR.laranja,COR.amarelo,COR.preto,COR.cinza][i%4],chao)}},
  passo(dt){let nf=0,nl=0,nc=0;
   for(const q of P){if(!q.vivo)continue;q.t+=dt;if(q.t<0)continue;if(q.t>=q.vida){q.vivo=false;continue}const k=q.t/q.vida;let s;
    if(q.tipo==='lasca'){q.v.y-=11*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<q.chao+q.tam){q.p.y=q.chao+q.tam;q.v.y=Math.abs(q.v.y)*.35;q.v.x*=.6;q.v.z*=.6}s=q.tam*(k<.7?1:(1-k)/.3)}
    else{q.v.multiplyScalar(Math.exp(-dt*(q.tipo==='fumo'?2.2:6)));if(q.tipo==='fumo')q.v.y+=1.5*dt;q.p.addScaledVector(q.v,dt);const cresce=1-(1-Math.min(1,q.t/(q.tipo==='fumo'?.3:.09)))**3;s=q.tam*cresce*(k<.55?1:Math.max(0,(1-k)/.45))*(q.tipo==='fumo'?1+k*.7:1)}
    s=Math.max(1e-4,s);qt.setFromAxisAngle(eixo,q.giro+q.t*(q.tipo==='lasca'?14:1.5));m4.compose(q.p,qt,esc.setScalar(s));
    if(q.tipo==='lasca'){lascas.setMatrixAt(nl,m4);lascas.setColorAt(nl++,q.cor)}
    else{fogo.setMatrixAt(nf,m4);fogo.setColorAt(nf++,q.cor);if(q.tipo==='fogo'&&q.cor!==COR.branco){m4.scale(esc.setScalar(1.12));contorno.setMatrixAt(nc,m4);contorno.setColorAt(nc++,COR.preto)}}}
   for(const[m,n]of[[fogo,nf],[contorno,nc],[lascas,nl]]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
   for(const x of usos){x.t+=dt;const k=x.t/.4;x.onda.visible=k<1;if(k<1){x.onda.scale.setScalar(x.e*(.2+2.3*(1-(1-k)**2)));x.onda.material.opacity=.55*(1-k)}
    x.flash.visible=x.t<.14;if(x.flash.visible){x.flash.scale.setScalar(x.e*(.35+x.t*6));x.flash.material.opacity=.85*(1-x.t/.14)}
    if(x.marca.visible){x.marca.scale.setScalar(x.e*.55);x.marca.material.opacity=.6*Math.min(1,(12-x.t)/3);if(x.t>12)x.marca.visible=false}}},
  limpar(){for(const q of P)q.vivo=false;for(const x of usos)x.t=99,x.marca.visible=false;api.passo(0)}};
 api.passo(0);return api}
// palavra de quadrinho na tela
let ultimoGrito=null;
export function grito(txt){ultimoGrito?.remove();const d=ultimoGrito=document.createElement('div');d.textContent=txt;
 d.style.cssText=`position:fixed;left:${r(40,60)}%;top:${r(24,34)}%;z-index:15;pointer-events:none;font:900 italic clamp(34px,8vw,76px) Impact,sans-serif;color:#ff8a00;-webkit-text-stroke:3px #0d0a09;text-shadow:5px 5px 0 #0d0a09`;
 document.body.append(d);const g=r(-14,14);d.animate([{transform:`translate(-50%,-50%) rotate(${g}deg) scale(.3)`},{transform:`translate(-50%,-50%) rotate(${g}deg) scale(1.15)`,offset:.2},{transform:`translate(-50%,-80%) rotate(${g}deg) scale(1)`,opacity:0}],{duration:850,easing:'ease-out'}).onfinish=()=>d.remove()}
