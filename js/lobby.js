// sala de espera: fila de entrada, voto do modo e voto dos bots, em cartões tocáveis
import {MODOS,FILA,VOTO,VOTO_BOTS} from './net.js';
const DESENHO=[
 'M12 2l2 7h7l-6 4 3 8-6-5-6 5 3-8-6-4h7z',
 'M3 20h5v-5h5v-5h5V4h3v16H3zM4 8l5-5v3h4v4H9v3z',
 'M12 7a7 7 0 100 14 7 7 0 000-14zM14 6l2-3 2 1-1 3zM19 6h3v2h-3zM17 2h2v2h-2z',
 'M11 2h2v3h5v5h3v6h-3v5H6v-5H3v-6h3V5h5zM8 10v3h3v-3zm5 0v3h3v-3zm-4 6v2h6v-2z',
 'M12 2a5 5 0 110 10 5 5 0 010-10zM3 22c0-5 4-8 9-8s9 3 9 8z'];
const svg=i=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${DESENHO[i]}"/></svg>`;
document.head.insertAdjacentHTML('beforeend',`<style>
#sala{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;gap:12px;padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));overflow:auto;background:#0c0f12;color:#e8edf2;font:600 15px system-ui,sans-serif;text-align:center}
#sala[hidden]{display:none}#sala *{position:static}#sala>*{flex:none}#sala>:first-child{margin-top:auto}#sala>:last-child{margin-bottom:auto}
#sala h2{font:500 clamp(28px,6vw,44px)/1 Teko,system-ui,sans-serif;color:#fff}
#stempo{font:500 clamp(40px,9vh,76px)/1 Teko,system-ui,sans-serif;color:#ffb000}
#sbarra{width:min(520px,90vw);height:6px;background:#2a323b}#sbarra i{display:block;height:100%;background:#ffb000;transform-origin:left}
#scartas{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;width:min(760px,100%)}
#scartas button{flex:1 1 180px;max-width:240px;display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 12px;background:#1b222a;border:2px solid #3a4552;color:inherit;font:inherit;cursor:pointer;transition:transform .12s,border-color .12s}
#scartas button:hover,#scartas button:focus-visible{border-color:#8796a6;transform:translateY(-3px)}
#scartas button.on{border-color:#ffb000;background:#2b2616}
#scartas svg{width:48px;height:48px;fill:#ffb000}#scartas b{font:500 26px/1 Teko,system-ui,sans-serif}#scartas span{font-weight:400;font-size:13px;color:#aab6c2}
#scartas em{font-style:normal;font-size:14px;color:#ffb000;min-height:18px}
#sgente{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:760px}#sgente span{padding:5px 12px;background:#2a323b;border-left:3px solid #6b7885}#sgente span.v{border-left-color:#ffb000}
#ssair{background:none;border:1px solid #3a4552;color:#aab6c2;padding:8px 18px;font:inherit;cursor:pointer}
@media(max-height:480px){#sala{gap:6px}#scartas button{padding:8px;gap:3px;flex-basis:150px}#scartas svg{width:28px;height:28px}#scartas span{font-size:11px}}
</style>`);
const el=document.createElement('div');el.id='sala';el.hidden=true;
el.innerHTML='<h2></h2><div id="stempo"></div><div id="sbarra"><i></i></div><p id="sdica" aria-live="polite"></p><div id="scartas"></div><div id="sgente"></div><button id="ssair" type="button">Sair</button>';
document.body.append(el);
const $=s=>el.querySelector(s),txt=(e,v)=>{if(e.textContent!==v)e.textContent=v};
let etapa='',rodada=null,voto={r:null,m:null,b:null},som=null,ultimoSeg=0;
export const meuVoto=()=>voto;
export const tocarSom=f=>som=f;
$('#ssair').onclick=()=>location.reload();
$('#scartas').onclick=e=>{const b=e.target.closest('button');if(!b)return;voto[b.dataset.c]=+b.dataset.v;som?.();navigator.vibrate?.(15);
 for(const x of $('#scartas').children){const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}};
const carta=(c,v,icone,nome,texto)=>`<button type="button" aria-pressed="false" data-c="${c}" data-v="${v}">${svg(icone)}<b>${nome}</b><span>${texto}</span><em></em></button>`;
export function esperando(t){el.hidden=false;etapa='';txt($('h2'),'Procurando sala…');txt($('#stempo'),'');txt($('#sdica'),t||'');$('#scartas').replaceChildren();$('#sgente').replaceChildren()}
export function esconder(){el.hidden=true;etapa=''}
export function mostrar(d){const l=d.lobby;el.hidden=false;
 if(rodada!==d.match){rodada=d.match;voto={r:d.match,m:null,b:null};etapa=''}
 // outro hospedeiro ou reconexão: reaproveita o voto que a sala já conhece
 voto.m??=l.meu.m;voto.b??=l.meu.b;
 if(etapa!==l.etapa){etapa=l.etapa;const c=$('#scartas');
  if(etapa==='fila'){txt($('h2'),'Fila de entrada');txt($('#sdica'),'Quem tocar em Jogar agora entra junto nesta partida.');c.replaceChildren()}
  if(etapa==='modo'){txt($('h2'),'Vote no modo de jogo');txt($('#sdica'),'Toque em um cartão. A maioria vence; empate é sorteado.');c.innerHTML=MODOS.map((m,i)=>carta('m',i,i,m.nome,m.texto)).join('')}
  if(etapa==='bots'){txt($('h2'),'Jogar com bots?');txt($('#sdica'),`Modo escolhido: ${MODOS[d.modo].nome}`);c.innerHTML=carta('b',1,3,'Com bots','Os bots completam a partida até 5.')+carta('b',0,4,'Sem bots','Só jogadores de verdade. Sozinho, não há adversários.')}
  for(const x of c.children){const on=voto[x.dataset.c]===+x.dataset.v;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)}}
 const seg=Math.ceil(l.resta),total={fila:FILA,modo:VOTO,bots:VOTO_BOTS}[etapa];
 txt($('#stempo'),String(seg));$('#sbarra i').style.transform=`scaleX(${Math.min(1,l.resta/total)})`;
 if(seg!==ultimoSeg){ultimoSeg=seg;if(seg<=3&&seg>0)som?.()}
 for(const x of $('#scartas').children){const n=x.dataset.c==='m'?l.votos[x.dataset.v]:l.votosBots[x.dataset.v];txt(x.querySelector('em'),n?`${n} voto${n>1?'s':''}`:'')}
 const g=$('#sgente'),chave=l.gente.map(p=>p.g+p.nome+p.votou+(p.g===d.you)).join('|');
 if(g.dataset.k!==chave){g.dataset.k=chave;g.replaceChildren(...l.gente.map(p=>{const s=document.createElement('span');s.textContent=p.nome+(p.g===d.you?' (você)':'')+(p.votou?' ✔':'');if(p.votou)s.className='v';return s}))}}
