// HUD da partida: minimapa, vida, arma, placar e últimas mortes
const raiz=document.getElementById('hud');
raiz.innerHTML=`<div class="placar"><div class="lado"><span>Você</span><b id="hk">0</b></div><div class="tempo"><b id="ht"></b><span id="hp"></span></div><div class="lado r"><span id="hrn"></span><b id="hrk">0</b></div></div>
<div class="esq"><div class="vida"><div><span id="he">Vida</span><b id="hv">100</b></div><div class="barra"><i id="hb"></i></div></div><div class="p mapa"><canvas id="hm" width="440" height="440"></canvas><b>Radar</b></div></div>
<div class="feed" id="hf"></div>
<div class="arma" id="hcard"><header><b id="hn"></b><span id="htipo"></span></header><canvas id="hg"></canvas></div>
<div class="muni"><strong id="ha"></strong><div class="balas" id="hbl"></div></div>`;
const $=id=>document.getElementById(id),txt=(id,v)=>{const e=$(id);if(e.textContent!==String(v))e.textContent=v};
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// minimapa: desenhado uma vez a partir dos triângulos do mapa (mais claro = mais alto)
const E=10,M=tela(1000,1000);
export function mapa(T,n){const g=M.getContext('2d'),l=[];
 for(let i=0;i<n;i+=9)l.push([Math.max(T[i+1],T[i+4],T[i+7]),i]);l.sort((a,b)=>a[0]-b[0]);
 for(const[y,i]of l){g.fillStyle=g.strokeStyle=y<.35?'#2c3b2d':y<1.2?'#47604a':y<3?'#6f8f6e':'#9dbb97';g.beginPath();
  for(let k=0;k<9;k+=3)g[k?'lineTo':'moveTo'](500+T[i+k]*E,500+T[i+k+2]*E);g.closePath();g.fill();g.stroke()}}
// arma: vista lateral do próprio modelo 3D, em tons de branco vindos da textura real
let fotos=[],nomes=[],atual=-1;
const TIPOS=['Semiautomática','Escopeta','Precisão'];
export function armas(fuzis,lista){nomes=lista;fotos=fuzis.map(f=>foto(f.g));atual=-1}
function foto(modelo){const tris=[],tex=new Map();modelo.updateMatrixWorld(true);
 modelo.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,I=g.index,N=I?I.count:p.count,img=o.material.map?.image;
  let px=null;if(img&&uv){px=tex.get(img);if(!px){const c=tela(256,256),k=c.getContext('2d',{willReadFrequently:true});k.drawImage(img,0,0,256,256);tex.set(img,px=k.getImageData(0,0,256,256).data)}}
  for(let i=0;i<N;i+=3){const j=[0,1,2].map(k=>I?I.getX(i+k):i+k),v=j.map(q=>[p.getZ(q),p.getY(q),p.getX(q)]);
   let lum=.4;if(px){let u=0,w=0;for(const q of j){u+=uv.getX(q)/3;w+=uv.getY(q)/3}const a=(((w%1+1)%1*256|0)*256+((u%1+1)%1*256|0))*4;lum=(px[a]*.3+px[a+1]*.6+px[a+2]*.1)/255}
   const ax=v[1][0]-v[0][0],ay=v[1][1]-v[0][1],az=v[1][2]-v[0][2],bx=v[2][0]-v[0][0],by=v[2][1]-v[0][1],bz=v[2][2]-v[0][2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,lado=Math.abs(nz)/(Math.hypot(nx,ny,nz)||1);
   tris.push({v,d:v[0][2]+v[1][2]+v[2][2],c:Math.min(255,110+Math.sqrt(lum)*125+lado*40)|0})}});
 const xs=tris.flatMap(t=>t.v.map(q=>q[0])),ys=tris.flatMap(t=>t.v.map(q=>q[1]));
 const lim=a=>a.reduce((r,x)=>[Math.min(r[0],x),Math.max(r[1],x)],[1e9,-1e9]),[x0,x1]=lim(xs),[y0,y1]=lim(ys);
 const s=600/(x1-x0),c=tela(604,Math.ceil((y1-y0)*s)+4),g=c.getContext('2d'),ox=2,oy=2; // recorte justo: sem sobra em volta
 tris.sort((a,b)=>b.d-a.d); // quem olha está no lado -X: desenha do fundo para a frente
 for(const t of tris){g.fillStyle=g.strokeStyle=`rgb(${t.c-6},${t.c},${t.c-8})`;g.beginPath();t.v.forEach((q,k)=>g[k?'lineTo':'moveTo'](ox+(q[0]-x0)*s,oy+(y1-q[1])*s));g.closePath();g.fill();g.stroke()}
 return c}
export function kill(a,b,arma,eu,morri){const f=$('hf'),d=document.createElement('div');
 const s=(t,c)=>{const e=document.createElement(c==='arma'?'em':'span');e.textContent=t;if(c&&c!=='arma')e.className=c;return e};
 d.append(s(a,eu?'az':'vm'),s(arma,'arma'),s(b,morri?'az':eu?'vm':''));f.append(d);while(f.children.length>4)f.firstChild.remove();
 setTimeout(()=>d.style.opacity=0,5000);setTimeout(()=>d.remove(),5600)}
let vidaAntes=100,some=0;
// reinicia a animação do lado que pontuou
function pulsar(e){const l=e.closest('.lado');l.classList.remove('bum');void l.offsetWidth;l.classList.add('bum')}
// cartão da arma: aparece só na troca
function mostrar(){const c=$('hcard');c.classList.add('ver');clearTimeout(some);some=setTimeout(()=>c.classList.remove('ver'),2200)}
export function atualizar(s){const v=Math.ceil(s.hp),b=$('hb');
 txt('hv',v);b.style.width=v+'%';const k=Math.max(0,v-50)/50;b.style.background=v>50?`hsl(${48+32*k} ${62-34*k}% ${55+8*k}%)`:`hsl(${v*.96} 62% 52%)`; // verde bege → amarelo → vermelho
 txt('he',v<=0?'Abatido':s.hp>vidaAntes&&v<100?'Recuperando':v<35?'Vida crítica':'Vida');vidaAntes=s.hp;
 if($('hk').textContent!==String(s.eu))pulsar($('hk'));if($('hrk').textContent!==String(s.rival?.k??0))pulsar($('hrk'));
 txt('hk',s.eu);txt('hrn',s.rival?.nome??'Sem rival');txt('hrk',s.rival?.k??0);$('ht').parentElement.classList.toggle('fim',s.tempo!==null&&s.tempo<=10);
 txt('ht',s.tempo===null?'--':`${s.tempo/60|0}:${String(s.tempo%60).padStart(2,'0')}`);txt('hp',`${s.pos}/${s.total}`);
 const a=nomes[s.qual],balas=$('hbl');
 if(a&&atual!==s.qual){atual=s.qual;mostrar();txt('hn',a.nome);txt('htipo',TIPOS[s.qual]);const q=$('hg'),f=fotos[s.qual];q.width=f.width;q.height=f.height;q.getContext('2d').drawImage(f,0,0);
  balas.replaceChildren(...Array.from({length:a.mag},()=>document.createElement('i')))}
 if(a){const n=s.rl===null?s.ammo:Math.floor(s.rl*a.mag);[...balas.children].forEach((e,i)=>e.className=i<n?'':'v');
  const t=s.rl===null?`${s.ammo} <small>/ ${a.mag}</small>`:'<small>Recarregando</small>';if($('ha').dataset.v!==t){$('ha').dataset.v=t;$('ha').innerHTML=t}}
 const g=$('hm').getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#18211a';g.fillRect(0,0,440,440);
 g.translate(220,220);g.rotate(s.yaw);g.scale(1.5,1.5);g.drawImage(M,-500-s.x*E,-500-s.z*E);
 g.fillStyle='#ff4a3d';for(const[x,z]of s.inimigos)g.fillRect((x-s.x)*E-5,(z-s.z)*E-5,10,10);
 g.setTransform(1,0,0,1,220,220);g.strokeStyle='#c9ddc044';g.lineWidth=2;g.beginPath();g.moveTo(-220,0);g.lineTo(220,0);g.moveTo(0,-220);g.lineTo(0,220);g.stroke();
 g.fillStyle='#78aefc';g.strokeStyle='#fff';g.beginPath();g.moveTo(0,-15);g.lineTo(11,12);g.lineTo(0,6);g.lineTo(-11,12);g.closePath();g.fill();g.stroke()}
