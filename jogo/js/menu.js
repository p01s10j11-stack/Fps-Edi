import {criarLayout} from './layout.js';
// menu principal em seções, logo e ícones
const I={jogar:'M7 4l13 8-13 8z',desafios:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm0 3.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',recordes:'M6 3h12v2h3v3c0 3-2 4-4 4-1 2-2 3-4 3.500V18h3v3H8v-3h3v-2.500C9 15 8 14 7 12c-2 0-4-1-4-4V5h3zm-1 4v1c0 1 .5 2 1 2V7zm13 0v3c.5 0 1-1 1-2V7z',controles:'M4 5h9v2H4zm12-2h2v2h2v2h-2v2h-2zM4 11h3v2H4zm6-2h2v2h8v2h-8v2h-2zM4 17h11v2H4zm14-2h2v2h1v2h-1v2h-2z',graficos:'M2 4h20v13H2zm2 2v9h16V6zM8 19h8v2H8z',ajuda:'M7 7h10a5 5 0 015 5v3a3 3 0 01-5 2l-2-2H9l-2 2a3 3 0 01-5-2v-3a5 5 0 015-5zm0 2v2H5v2h2v2h2v-2h2v-2H9V9zm9 1a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
 granada:'M10 2h6l3 5-2 1-2-3v2a8 8 0 11-5 0V4h-2V2z',faca:'M21 3L9 12l3 3c6-3 9-7 9-12zM8 13l-2 2 1 1-4 4 2 2 4-4 1 1 2-2z',olho:'M12 5c5 0 9 4 11 7-2 3-6 7-11 7S3 15 1 12c2-3 6-7 11-7zm0 3a4 4 0 100 8 4 4 0 000-8z',puxar:'M11 3h2v9h1V5h2v7h1V7h2v9c0 4-3 6-6 6-4 0-5-3-8-9l2-1 2 3V5h2z',sair:'M4 3h10v5h-2V5H6v14h6v-3h2v5H4zm11 5l5 4-5 4v-3H9v-2h6z'};
export const icone=(n,t=22)=>`<svg viewBox="0 0 24 24" width="${t}" height="${t}" aria-hidden="true"><path fill-rule="evenodd" d="${I[n]}"/></svg>`;
import {MAPA} from './hud.js';
// mapa navegável: arrastar move, roda ou pinça aproxima
function mapaVivo(cv,pontos){let x=0,z=0,zoom=0;const dedos=new Map(),g=cv.getContext('2d');
 const min=()=>Math.min(cv.width,cv.height)/80;
 function pintar(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}zoom=zoom||min()*1.45;
  g.fillStyle='#10151a';g.fillRect(0,0,w,h);const s=zoom/10;g.drawImage(MAPA,w/2+(-50-x)*zoom,h/2+(-50-z)*zoom,1000*s,1000*s);
  g.font='600 13px system-ui';g.textAlign='center';for(const p of pontos()){if(!p.vivo)continue;const a=w/2+(p.x-x)*zoom,b=h/2+(p.z-z)*zoom;g.fillStyle=p.cor;g.fillRect(a-5,b-5,10,10);g.fillStyle='#fff';g.fillText(p.nome,a,b-9)}}
 const aproxima=f=>{zoom=Math.max(min(),Math.min(80,zoom*f));pintar()};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY])};
 cv.onpointermove=e=>{const a=dedos.get(e.pointerId);if(!a)return;const b=[e.clientX,e.clientY];
  if(dedos.size===1){x=Math.max(-45,Math.min(45,x-(b[0]-a[0])/zoom));z=Math.max(-45,Math.min(45,z-(b[1]-a[1])/zoom))}
  else{const o=[...dedos].find(([k])=>k!==e.pointerId)[1],d=Math.hypot(a[0]-o[0],a[1]-o[1]);if(d>10)aproxima(Math.hypot(b[0]-o[0],b[1]-o[1])/d)}
  dedos.set(e.pointerId,b);pintar()};
 cv.onpointerup=cv.onpointercancel=e=>dedos.delete(e.pointerId);
 cv.onwheel=e=>{e.preventDefault();aproxima(e.deltaY<0?1.15:1/1.15)};
 return{pintar,aproxima,centro(){x=z=0;zoom=0;pintar()}}}
export function montarMenu(c){
 const $=i=>document.getElementById(i),m=$('menu'),op=m.querySelector('.painel.op');if(m.classList.contains('novo'))return;
 const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
 // botões de toque com desenho no lugar do texto
 for(const b of document.querySelectorAll('button.t')){const n={'3ª':'olho',Puxar:'puxar','Gran.':'granada',Faca:'faca'}[b.textContent];if(n){b.setAttribute('aria-label',b.textContent);b.innerHTML=icone(n,30)}}
 const ABAS=[['placar','Placar'],['sala','Sala'],['desafios','Desafios'],['recordes','Recordes'],['controles','Controles'],['graficos','Gráficos'],['banco','Benchmark'],['ajuda','Como jogar']];
 const topo=el('header','','<img src="icone.svg" alt=""><h1>Arena dos Ovos</h1><p></p>'),nav=el('nav','abas'),corpo=el('main',''),palco=el('div','palco','<canvas aria-label="Mapa: arraste para navegar"></canvas><div class="zoom"><button type="button">+</button><button type="button">−</button><button type="button">◎</button></div>'),rodape=el('div','rodape');nav.setAttribute('role','tablist');corpo.hidden=true;palco.append(corpo);
 const S=Object.fromEntries(ABAS.map(([k,r])=>{const s=el('section','',`<h2>${r}</h2>`);s.hidden=true;corpo.append(s);const b=el('button','',r);b.type='button';b.dataset.a=k;b.setAttribute('role','tab');nav.append(b);return[k,s]}));
 const modo=$('modo')?.parentElement,desaf=$('desaf'),versao=m.querySelector(':scope>small')?.textContent||'';
 const nome=el('label','campo');nome.append($('nick'));
 const linha=el('div','linha'),sair=el('button','sec',icone('sair',18)+'Sair da partida');sair.type='button';sair.hidden=true;
 sair.onclick=()=>{addEventListener('pagehide',()=>sessionStorage.removeItem('pos'));location.reload()};
 linha.append($('upd'),$('recarregar'),sair);
 rodape.append(nome,$('estado'),$('b'));
 S.sala.append(...(modo?[modo]:[]),linha,el('small','',versao));
 if(desaf)S.desafios.append(desaf);
 const rec=el('dl',''),tab=el('table','');S.recordes.append(rec);S.placar.append(tab);
 const api=el('div','',`<h2>Renderizador (em uso: ${c.API})</h2><div class="gr c3">${[['auto','Automático'],['webgpu','WebGPU'],['webgl','WebGL']].map(([v,r])=>`<button type="button" data-api="${v}" class="${c.apiEsc===v?'on':''}" ${v==='webgpu'&&!navigator.gpu?'disabled':''}>${r}</button>`).join('')}</div><small>${navigator.gpu?'Trocar recarrega o jogo.':'Este navegador não tem WebGPU.'}</small>`);
 api.onclick=e=>{const v=e.target.dataset.api;if(v)c.trocarApi(v)};
 S.controles.append(op);criarLayout(S.controles);S.graficos.append(api,$('or'));
 const bt=el('div','linha','<button type="button">Rodar benchmark completo</button><button type="button" hidden>Copiar log</button><button type="button" hidden>Baixar .txt</button><button type="button" hidden>Usar perfil recomendado</button>'),info=el('p','','Testa 8 perfis gráficos, o carregamento e cada arquivo. Leva cerca de 1 minuto; deixe a tela ligada.'),area=el('textarea','');area.readOnly=true;area.hidden=true;S.banco.append(info,bt,area);
 const[rodar,copiar,salvar,usar]=bt.children;let bom=0;
 rodar.onclick=async()=>{if(!c.pronto())return info.textContent='Espere o jogo terminar de carregar.';if(c.jogando())return info.textContent='Saia da partida (aba Sala) antes de testar.';
  rodar.disabled=true;const faixa=el('div','','<span></span><button type="button">Cancelar</button>');faixa.id='teste';faixa.lastChild.onclick=()=>c.banco.cancelar();document.body.append(faixa);
  try{const r=await c.banco.rodar(t=>{faixa.firstChild.textContent=info.textContent=t});area.value=r.texto;bom=r.bom;area.hidden=false;for(const b of[copiar,salvar,usar])b.hidden=false;info.textContent='Pronto. Copie ou baixe o log.'}
  catch(e){console.error(e);info.textContent='Falhou: '+e.message}finally{faixa.remove();rodar.disabled=false}};
 copiar.onclick=async()=>{try{await navigator.clipboard.writeText(area.value)}catch{area.select();document.execCommand('copy')}copiar.textContent='Copiado!'};
 salvar.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([area.value],{type:'text/plain'}));a.download='benchmark-arena.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 usar.onclick=()=>{c.perfil(bom);usar.textContent='Aplicado'};
 S.ajuda.insertAdjacentHTML('beforeend','<ul>'+[['W A S D','Andar'],['Shift','Correr ou prender o fôlego'],['Espaço','Pular ou levantar'],['Mouse','Atirar e mirar'],['R','Recarregar'],['1 2 3','Trocar arma'],['G','Granada'],['Q','Faca'],['E','Puxar corpo'],['V','3ª pessoa'],['Tab','Placar'],['M / H / F','Som, HUD, tela cheia']].map(([t,a])=>`<li><kbd>${t}</kbd>${a}</li>`).join('')+'</ul>');
 m.replaceChildren(topo,palco,nav,rodape);m.classList.add('novo');
 const mapa=mapaVivo(palco.querySelector('canvas'),c.pontos),[mais,menos,meio]=palco.querySelector('.zoom').children;mais.onclick=()=>mapa.aproxima(1.3);menos.onclick=()=>mapa.aproxima(1/1.3);meio.onclick=()=>mapa.centro();
 // só ficam a sala (com atualização) e as configurações
 for(const k of['desafios','recordes','placar','ajuda'])nav.querySelector(`[data-a="${k}"]`)?.remove();
 [...m.querySelectorAll('button')].find(b=>b.textContent==='Rodar benchmark completo')?.parentElement.remove();
 let aberta=null;
 const placar=()=>{const l=c.pontos().sort((a,b)=>b.k-a.k);tab.replaceChildren(...(l.length?l:[{nome:'Entre na partida para ver o placar',k:''}]).map(p=>{const tr=document.createElement('tr');for(const v of[p.nome,p.k]){const td=document.createElement('td');td.textContent=v;tr.append(td)}return tr}))};
 const abrir=k=>{aberta=k;corpo.hidden=!k;for(const[n,s]of Object.entries(S))s.hidden=n!==k;for(const b of nav.children){const on=b.dataset.a===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}
  if(k==='placar')placar();if(k==='recordes'){let r={};try{r=JSON.parse(localStorage.getItem('recordes'))||{}}catch{}
   rec.innerHTML=[['Eliminações',r.abates||0],['Maior sequência',r.serie||0],['Abate mais longo',(r.longe||0).toFixed(0)+' m'],['Patente',['Recruta','Soldado','Sargento','Capitão','General'][Math.min(4,(r.abates||0)/25|0)]]].map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}};
 nav.onclick=e=>{const b=e.target.closest('button');if(b)abrir(b.dataset.a===aberta?null:b.dataset.a)};
 setInterval(()=>{if(m.hidden||document.hidden)return;if(!aberta)mapa.pintar();else if(aberta==='placar')placar()},200);
 // título de pausa quando a partida já começou
 new MutationObserver(()=>{const pausa=$('b').textContent==='Continuar';sair.hidden=!pausa;topo.querySelector('p').textContent=pausa?'Partida pausada':'Até 8 jogadores; NPCs completam até 5';if(pausa)abrir(null)}).observe($('b'),{childList:true})}
