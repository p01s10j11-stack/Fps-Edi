// editor de controles: arraste para mover, barra para o tamanho; salvo no aparelho
const IDS={pad:'Andar',tf:'Atirar',tf2:'Atirar 2',ta:'Mira',tj:'Pular',tr:'Recarga',tw:'Troca',tv:'3ª',te:'Arrastar',tg:'Granada',tk:'Faca',mn:'Pausa'};
let salvo={};try{salvo=JSON.parse(localStorage.getItem('layout'))||{}}catch{}
const estilo=document.head.appendChild(document.createElement('style'));
const aplicar=()=>{estilo.textContent=Object.entries(salvo).map(([id,c])=>`#${id}{left:${c.x}%!important;top:${c.y}%!important;right:auto!important;bottom:auto!important;margin:0!important;transform:none!important;translate:-50% -50%!important;scale:${c.s}!important}`).join('')};
const gravar=()=>{aplicar();try{localStorage.setItem('layout',JSON.stringify(salvo))}catch{}};
function editar(){const tela=document.createElement('div');tela.style.cssText='position:fixed;inset:0;z-index:100;background:#000c;touch-action:none;color:#fff;font:600 14px system-ui';
 tela.innerHTML='<div style="position:absolute;left:50%;top:8px;translate:-50%;display:flex;gap:10px;align-items:center;white-space:nowrap">Tamanho<input type="range" min=".5" max="2" step=".05"><button type="button">Padrão</button><button type="button">Pronto</button></div>';
 const[barra]=tela.getElementsByTagName('input'),[padrao,ok]=tela.getElementsByTagName('button');let sel=null;
 function montar(){tela.querySelectorAll('.p').forEach(p=>p.remove());for(const[id,nome]of Object.entries(IDS)){const el=document.getElementById(id);if(!el)continue;
   const era=el.hidden;el.hidden=false;const r=el.getBoundingClientRect();el.hidden=era;if(!r.width)continue;const s=salvo[id]?.s||1;
   const p=document.createElement('div');p.className='p';p.textContent=nome;p.style.cssText=`position:absolute;display:grid;place-items:center;border:2px solid #9dbb97;border-radius:50%;width:${r.width/s}px;height:${r.height/s}px;left:${(r.x+r.width/2)/innerWidth*100}%;top:${(r.y+r.height/2)/innerHeight*100}%;translate:-50% -50%;scale:${s}`;
   const fixar=()=>salvo[id]={x:parseFloat(p.style.left),y:parseFloat(p.style.top),s:+p.style.scale||1};
   p.onpointerdown=e=>{e.preventDefault();p.setPointerCapture(e.pointerId);sel={p,fixar};barra.value=+p.style.scale||1};
   p.onpointermove=e=>{if(!p.hasPointerCapture(e.pointerId))return;p.style.left=Math.max(3,Math.min(97,e.clientX/innerWidth*100))+'%';p.style.top=Math.max(5,Math.min(95,e.clientY/innerHeight*100))+'%';fixar();gravar()};
   tela.append(p)}}
 barra.oninput=()=>{if(!sel)return;sel.p.style.scale=barra.value;sel.fixar();gravar()};
 padrao.onclick=()=>{salvo={};sel=null;gravar();montar()};ok.onclick=()=>tela.remove();document.body.append(tela);montar()}
export function criarLayout(onde){aplicar();const b=document.createElement('button');b.type='button';b.textContent='Mover e redimensionar controles';b.onclick=editar;onde.append(b)}
