// tela de opções: barras de arrastar e botões; tudo aplica na hora e fica salvo
import {PRE} from './config.js';
const $=id=>document.getElementById(id);
const EFEITOS=['Desligados','Só cor','Cor + vinheta','Borrão leve','Completos'];
// [chave, título, [[valor,rótulo]...], colunas]
const GRUPOS=[
 ['hd','Qualidade da textura',[[0,'Textura normal'],[1,'Textura HD']],2],
 ['tex','Nitidez ao longe',[[1,'Simples'],[4,'4x'],[8,'8x'],[16,'16x']],2],
 ['filtro','Filtro de cor',[[0,'Cinema'],[1,'Natural'],[2,'Vivo'],[3,'Quente'],[4,'Frio'],[5,'Suave']],2],
 ['fps','Limite de FPS',[[30,'30'],[60,'60'],[0,'Livre']],3]];
const LIGA=[['aa','Suavizar bordas'],['ref','Reflexos'],['flash','Clarão do tiro'],['auto','Resolução automática'],['luz','Relevo Ultra'],['cont','Contador de FPS']];
export function criarOpcoes(cfg,mudou){
 const botao=(k,v,r)=>`<button type="button" data-k="${k}" data-v="${v}">${r}</button>`;
 $('or').innerHTML=`<label>Resolução <output id="vres"></output><input id="ores" type="range" min="40" max="150" step="5"></label>
<label>Efeitos <output id="vef"></output><input id="oef" type="range" min="0" max="4" step="1"></label>
<label>Distância de visão <output id="vdist"></output><input id="odist" type="range" min="60" max="200" step="10"></label>
<h2>Gráficos</h2><div class="gr c4">${['Baixo','Médio','Alto','Ultra'].map((r,i)=>botao('pre',i,r)).join('')}</div>
${GRUPOS.map(([k,t,l,c])=>`<h2>${t}</h2><div class="gr c${c}">${l.map(([v,r])=>botao(k,v,r)).join('')}</div>`).join('')}
<h2>Outras</h2><div class="gr c2">${LIGA.map(([k,r])=>botao(k,'t',r)).join('')}</div>`;
 const pintar=()=>{$('ores').value=cfg.res;$('vres').textContent=cfg.res+'%';$('oef').value=cfg.ef;$('vef').textContent=`${cfg.ef+1}/5 · ${EFEITOS[cfg.ef]}`;$('odist').value=cfg.dist;$('vdist').textContent=cfg.dist+' m';
  const pre=PRE.findIndex(p=>Object.entries(p).every(([k,v])=>cfg[k]==v));
  for(const b of $('or').querySelectorAll('button')){const{k,v}=b.dataset,on=k==='pre'?pre===+v:v==='t'?!!cfg[k]:cfg[k]===+v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}};
 const feito=()=>{pintar();mudou()};
 for(const[id,k]of[['ores','res'],['oef','ef'],['odist','dist']]){$(id).oninput=()=>{cfg[k]=+$(id).value;pintar()};$(id).onchange=feito}
 $('or').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{k,v}=b.dataset;
  if(k==='pre')Object.assign(cfg,PRE[+v]);else cfg[k]=v==='t'?+!cfg[k]:+v;feito()};
 pintar()}
