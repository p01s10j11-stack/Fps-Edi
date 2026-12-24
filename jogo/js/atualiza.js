// baixa o jogo inteiro para o aparelho; atualização só quando o botão é tocado
const sw=navigator.serviceWorker,b=document.getElementById('upd');
if(sw&&b){const manda=m=>sw.ready.then(r=>r.active.postMessage(m));
 sw.addEventListener('message',({data:d})=>{
  if(d.t==='baixando')b.textContent=`Salvando no aparelho ${Math.floor(d.f/d.n*100)}%`;
  else{b.disabled=false;if(d.t==='baixado')b.textContent=d.falhas?'Atualizar jogo (faltou baixar '+d.falhas+')':'Atualizar jogo';
   else if(d.t==='atualizado'){if(d.n&&document.getElementById('x').hidden)location.reload();else b.textContent=d.n?'Atualizado: recarregue a página':'Já está atualizado'}
   else b.textContent='Falhou, tente de novo'}});
 sw.startMessages();b.onclick=()=>{b.disabled=true;b.textContent='Procurando…';manda('atualizar')};
 const depois=()=>document.getElementById('carga')?setTimeout(depois,1000):manda('baixar');depois()}
else if(b)b.hidden=true;
