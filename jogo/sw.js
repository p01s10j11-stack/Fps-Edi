// modelos e motor ficam guardados no aparelho; o código vem sempre da rede quando há conexão
const C='ovos-v15';
self.oninstall=()=>self.skipWaiting();
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim()));
self.onfetch=e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url),fixo=/\.(wasm)$/.test(u.pathname)||u.host==='cdn.jsdelivr.net';
 if(!fixo&&u.origin!==location.origin)return;
 e.respondWith(caches.open(C).then(async c=>{const g=()=>fetch(r,u.origin===location.origin?{cache:'no-cache'}:{}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
  return fixo?(await c.match(r))||g():g().catch(async()=>(await c.match(r))||Response.error())}))};
