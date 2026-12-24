// atualiza o jogo na tela de carregamento, antes de abrir os arquivos
const sw=navigator.serviceWorker,texto=document.getElementById('ct');
async function atualizar(){
 // na primeira visita não há nada salvo para atualizar; sem internet, abre o que está no aparelho
 if(!sw?.controller||!navigator.onLine||!await caches.match(new URL('assets.zip',location.href),{ignoreSearch:true,ignoreVary:true}))return;
 let seg=0;const conta=()=>{if(texto)texto.textContent=`Procurando atualização… ${seg++}s`};conta();const relogio=setInterval(conta,1000);
 const n=await new Promise(ok=>{const fim=v=>{sw.removeEventListener('message',ouvir);clearTimeout(limite);ok(v)};
  const ouvir=({data:d})=>{if(d.t==='atualizado')fim(d.n);else if(d.t==='erro')fim(0)};
  const limite=setTimeout(()=>fim(0),90000);
  sw.addEventListener('message',ouvir);sw.startMessages();sw.controller.postMessage('atualizar')});
 clearInterval(relogio);
 if(n){if(texto)texto.textContent='Atualização instalada. Reabrindo…';location.reload();await new Promise(()=>{})}
 if(texto)texto.textContent='Baixando os modelos…'}
try{await atualizar()}catch(e){console.warn('atualização ignorada',e)}
