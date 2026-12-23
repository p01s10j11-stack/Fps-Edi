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
 try{const r=await fetch(req);
  if(r.status===200){const copia=r.clone();c.delete(req.url,{ignoreSearch:true}).then(()=>c.put(req.url,copia)).catch(()=>{})}
  return r}
 catch(e){if(salvo)return salvo;throw e}}
self.onfetch=e=>{const r=e.request,u=new URL(r.url);if(r.method==='GET'&&(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))e.respondWith(responder(r))};
