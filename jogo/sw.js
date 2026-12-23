// guarda o jogo no aparelho; arquivo pesado só baixa de novo se mudar no servidor
const NOME='arena-v1',PESADO=/\.(glb|webp|bin|wasm|woff2)$/;
self.oninstall=()=>self.skipWaiting();
self.onactivate=e=>e.waitUntil(clients.claim());
const marca=r=>r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length');
async function responder(req){
 const u=new URL(req.url),c=await caches.open(NOME),salvo=await c.match(req.url);
 if(salvo&&req.cache!=='reload'){
  if(u.origin!==location.origin)return salvo;
  if(PESADO.test(u.pathname))try{const h=await fetch(req.url,{method:'HEAD',cache:'no-store'});if(!h.ok||marca(h)===marca(salvo))return salvo}catch{return salvo}}
 try{const r=await(u.origin===location.origin?fetch(req.url,{cache:'no-cache'}):fetch(req));
  if(r.status===200){const copia=r.clone();c.delete(req.url,{ignoreSearch:true}).then(()=>c.put(req.url,copia)).catch(()=>{})}
  return r}
 catch(e){if(salvo)return salvo;throw e}}
self.onfetch=e=>{const r=e.request,u=new URL(r.url);if(r.method==='GET'&&(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))e.respondWith(responder(r))};
// compara o que está salvo no aparelho com o servidor e baixa só o que mudou
async function ver(){const c=await caches.open(NOME),novos=[];let mudou=false;
 await Promise.all((await c.keys()).map(async q=>{const u=new URL(q.url);if(u.origin!==location.origin)return;
  const s=await c.match(q),h=await fetch(q.url,{method:'HEAD',cache:'no-store'});if(!h.ok||marca(h)===marca(s))return;
  const pesado=PESADO.test(u.pathname),n=h.headers.get('content-length');
  if(pesado&&n&&n===s.headers.get('content-length'))return;
  const r=await fetch(q.url,{cache:'reload'});if(r.status!==200)throw Error(q.url);
  if(!pesado){const[a,b]=await Promise.all([r.clone().text(),s.text()]);if(a!==b)mudou=true}else mudou=true;
  novos.push([q,r])}));
 // só troca depois que tudo baixou, para nunca misturar versões
 for(const[q,r]of novos)await c.put(q,r);
 return mudou}
let vendo=null;
self.onmessage=e=>e.waitUntil((vendo??=ver().catch(()=>false).finally(()=>vendo=null)).then(m=>m&&e.source.postMessage('novo')));
