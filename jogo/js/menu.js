// menu principal em seções, logo e ícones
const I={jogar:'M7 4l13 8-13 8z',desafios:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm0 3.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',recordes:'M6 3h12v2h3v3c0 3-2 4-4 4-1 2-2 3-4 3.500V18h3v3H8v-3h3v-2.500C9 15 8 14 7 12c-2 0-4-1-4-4V5h3zm-1 4v1c0 1 .5 2 1 2V7zm13 0v3c.5 0 1-1 1-2V7z',controles:'M4 5h9v2H4zm12-2h2v2h2v2h-2v2h-2zM4 11h3v2H4zm6-2h2v2h8v2h-8v2h-2zM4 17h11v2H4zm14-2h2v2h1v2h-1v2h-2z',graficos:'M2 4h20v13H2zm2 2v9h16V6zM8 19h8v2H8z',ajuda:'M7 7h10a5 5 0 015 5v3a3 3 0 01-5 2l-2-2H9l-2 2a3 3 0 01-5-2v-3a5 5 0 015-5zm0 2v2H5v2h2v2h2v-2h2v-2H9V9zm9 1a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
 granada:'M10 2h6l3 5-2 1-2-3v2a8 8 0 11-5 0V4h-2V2z',faca:'M21 3L9 12l3 3c6-3 9-7 9-12zM8 13l-2 2 1 1-4 4 2 2 4-4 1 1 2-2z',olho:'M12 5c5 0 9 4 11 7-2 3-6 7-11 7S3 15 1 12c2-3 6-7 11-7zm0 3a4 4 0 100 8 4 4 0 000-8z',puxar:'M11 3h2v9h1V5h2v7h1V7h2v9c0 4-3 6-6 6-4 0-5-3-8-9l2-1 2 3V5h2z',sair:'M4 3h10v5h-2V5H6v14h6v-3h2v5H4zm11 5l5 4-5 4v-3H9v-2h6z'};
export const icone=(n,t=22)=>`<svg viewBox="0 0 24 24" width="${t}" height="${t}" aria-hidden="true"><path fill-rule="evenodd" d="${I[n]}"/></svg>`;
export function montarMenu(){
 const $=i=>document.getElementById(i),m=$('menu'),op=m.querySelector('.painel.op');if(m.classList.contains('novo'))return;
 const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
 // botões de toque com desenho no lugar do texto
 for(const b of document.querySelectorAll('button.t')){const n={'3ª':'olho',Puxar:'puxar','Gran.':'granada',Faca:'faca'}[b.textContent];if(n){b.setAttribute('aria-label',b.textContent);b.innerHTML=icone(n,30)}}
 const ABAS=[['jogar','Jogar'],['desafios','Desafios'],['recordes','Recordes'],['controles','Controles'],['graficos','Gráficos'],['ajuda','Como jogar']];
 const topo=el('header','',`<img src="icone.svg" alt=""><div><h1>Arena<br>dos Ovos</h1><p></p></div>`),nav=el('nav','abas'),corpo=el('main','');nav.setAttribute('role','tablist');
 const S=Object.fromEntries(ABAS.map(([k,r])=>{const s=el('section','',`<h2>${r}</h2>`);s.hidden=true;corpo.append(s);const b=el('button','',icone(k)+`<span>${r}</span>`);b.type='button';b.dataset.a=k;b.setAttribute('role','tab');nav.append(b);return[k,s]}));
 const modo=$('modo')?.parentElement,desaf=$('desaf'),versao=m.querySelector(':scope>small')?.textContent||'';
 const nome=el('label','campo','Seu nome');nome.append($('nick'));
 const linha=el('div','linha'),sair=el('button','sec',icone('sair',18)+'Sair da partida');sair.type='button';sair.hidden=true;
 sair.onclick=()=>{addEventListener('pagehide',()=>sessionStorage.removeItem('pos'));location.reload()};
 linha.append($('upd'),$('recarregar'),sair);
 S.jogar.append(nome,...(modo?[modo]:[]),$('b'),$('estado'),linha);
 if(desaf)S.desafios.append(desaf);
 const rec=el('dl','');S.recordes.append(rec);
 S.controles.append(op);S.graficos.append($('or'));
 S.ajuda.insertAdjacentHTML('beforeend','<ul>'+[['W A S D','Andar'],['Shift','Correr ou prender o fôlego'],['Espaço','Pular ou levantar'],['Mouse','Atirar e mirar'],['R','Recarregar'],['1 2 3','Trocar arma'],['G','Granada'],['Q','Faca'],['E','Puxar corpo'],['V','3ª pessoa'],['Tab','Placar'],['M / H / F','Som, HUD, tela cheia']].map(([t,a])=>`<li><kbd>${t}</kbd>${a}</li>`).join('')+'</ul>');
 m.replaceChildren(topo,nav,corpo,el('footer','',versao));m.classList.add('novo');
 const abrir=k=>{for(const[n,s]of Object.entries(S))s.hidden=n!==k;for(const b of nav.children){const on=b.dataset.a===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}
  if(k==='recordes'){let r={};try{r=JSON.parse(localStorage.getItem('recordes'))||{}}catch{}
   rec.innerHTML=[['Eliminações',r.abates||0],['Maior sequência',r.serie||0],['Abate mais longo',(r.longe||0).toFixed(0)+' m'],['Patente',['Recruta','Soldado','Sargento','Capitão','General'][Math.min(4,(r.abates||0)/25|0)]]].map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}};
 nav.onclick=e=>{const b=e.target.closest('button');if(b)abrir(b.dataset.a)};abrir('jogar');
 // título de pausa quando a partida já começou
 new MutationObserver(()=>{const pausa=$('b').textContent==='Continuar';sair.hidden=!pausa;topo.querySelector('p').textContent=pausa?'Partida pausada':'Até 8 jogadores, o resto são NPCs';if(!m.hidden&&pausa)abrir('jogar')}).observe($('b'),{childList:true})}
