// guarda o jogo no aparelho; arquivo pesado só baixa de novo se mudar no servidor
const NOME='arena-v8',PESADO=/\.(glb|webp|bin|bake|wasm|woff2|mp3)$/;
self.oninstall=()=>self.skipWaiting();
self.onactivate=e=>e.waitUntil(Promise.all(['arena-v1','arena-v2','arena-v3','arena-v4','arena-v5','arena-v6','arena-v7'].map(n=>caches.delete(n))).then(()=>clients.claim()));
const marca=r=>r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length');
async function responder(req){
 const u=new URL(req.url),c=await caches.open(NOME),salvo=await c.match(req.url);
 if(salvo&&req.cache!=='reload'&&(PESADO.test(u.pathname)||u.origin!==location.origin))return salvo;
 try{const r=await(u.origin===location.origin?fetch(req.url,{cache:'no-cache'}):fetch(req));
  if(r.status===200){const copia=r.clone();c.delete(req.url,{ignoreSearch:true}).then(()=>c.put(req.url,copia)).catch(()=>{})}
  return r}
 catch(e){if(salvo)return salvo;throw e}}
self.onfetch=e=>{const r=e.request,u=new URL(r.url);if(r.method==='GET'&&(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))e.respondWith(responder(r))};
// compara pela lista de versões (arquivos.json) e baixa só o que mudou; sem mudança, é um único pedido
const resumo=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',await r.arrayBuffer()))].slice(0,6).map(b=>b.toString(16).padStart(2,'0')).join('');
async function ver(){const c=await caches.open(NOME),url=new URL('arquivos.json',registration.scope).href,r=await fetch(url,{cache:'no-store'});if(!r.ok)return false;
 const novo=await r.clone().json(),salvo=await c.match(url),antigo=salvo?await salvo.json():{},trocas=[];
 for(const q of await c.keys()){const p=q.url.split('?')[0].slice(registration.scope.length)||'index.html',h=novo[p];
  if(!h||antigo[p]===h||await resumo(await c.match(q))===h)continue;
  const n=await fetch(q.url,{cache:'reload'});if(n.status!==200)throw Error(q.url);trocas.push([q,n])}
 // só troca depois que tudo baixou
 for(const[q,n]of trocas)await c.put(q,n);await c.put(url,r);return trocas.length>0}
let vendo=null;
self.onmessage=e=>e.waitUntil((vendo??=ver().catch(()=>false).finally(()=>vendo=null)).then(m=>m&&e.source.postMessage('novo')));
