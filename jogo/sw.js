// tudo fica no aparelho; o servidor só é consultado para o que falta ou pelo botão Atualizar
const NOME='arena-v10',CDN='https://cdn.jsdelivr.net/npm/',T=CDN+'three@0.170.0/';
const EXTRAS=[T+'build/three.webgpu.js',T+'examples/jsm/loaders/GLTFLoader.js',T+'examples/jsm/utils/BufferGeometryUtils.js',T+'examples/jsm/utils/SkeletonUtils.js',T+'examples/jsm/libs/meshopt_decoder.module.js',CDN+'meshoptimizer@0.21.0/meshopt_simplifier.module.js',CDN+'peerjs@1.5.4/+esm'];
const base=p=>new URL(p,registration.scope).href,PESADO=/\.(glb|webp|bin|bake|wasm|woff2|mp3)$/;
self.oninstall=()=>self.skipWaiting();
self.onactivate=e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(n=>n.startsWith('arena')&&n!==NOME).map(n=>caches.delete(n)))).then(()=>clients.claim()));
async function responder(req){const c=await caches.open(NOME),salvo=await c.match(req,{ignoreSearch:true,ignoreVary:true});if(salvo)return salvo;
 const r=await fetch(req);if(r.status===200)c.put(req,r.clone()).catch(()=>{});return r}
self.onfetch=e=>{const r=e.request,u=new URL(r.url);if(r.method==='GET'&&!u.pathname.endsWith('arquivos.json')&&(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))e.respondWith(responder(r))};
const resumo=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',await r.arrayBuffer()))].slice(0,6).map(b=>b.toString(16).padStart(2,'0')).join('');
const lista=()=>fetch(base('arquivos.json'),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('sem lista');return r});
// 6 downloads ao mesmo tempo
async function varios(itens,f){let i=0;await Promise.all(Array.from({length:6},async()=>{while(i<itens.length)await f(itens[i++])}))}
async function baixar(diz){const c=await caches.open(NOME),r=await lista(),m=await r.clone().json(),todos=[...Object.keys(m).map(base),...EXTRAS];let n=0,falhas=0;
 await varios(todos,async u=>{try{if(!await c.match(u,{ignoreSearch:true,ignoreVary:true})){const x=await fetch(u);if(x.status!==200)throw 0;await c.put(u,x)}}catch{falhas++}diz({t:'baixando',f:++n,n:todos.length})});
 if(!await c.match(base('arquivos.json')))await c.put(base('arquivos.json'),r);diz({t:'baixado',falhas})}
async function atualizar(diz){const c=await caches.open(NOME),tmp=await caches.open('arena-tmp'),r=await lista(),m=await r.clone().json(),s=await c.match(base('arquivos.json')),antigo=s?await s.json():{},trocas=[];
 await varios(Object.keys(m),async p=>{const u=base(p),salvo=await c.match(u,{ignoreSearch:true});
  if(salvo&&PESADO.test(p)&&(antigo[p]===m[p]||(!antigo[p]&&await resumo(salvo)===m[p])))return;
  const x=await fetch(u,{cache:'reload'});if(x.status!==200||await resumo(x.clone())!==m[p])throw Error(p);
  if(salvo&&!PESADO.test(p)&&await resumo(await c.match(u,{ignoreSearch:true}))===await resumo(x.clone()))return;
  await tmp.put(u,x);trocas.push(u)});
 // só troca depois que tudo baixou
 for(const u of trocas){const x=await tmp.match(u);await c.delete(u,{ignoreSearch:true});if(u===base('index.html')){await c.delete(registration.scope,{ignoreSearch:true});await c.put(registration.scope,x.clone())}await c.put(u,x)}
 await c.put(base('arquivos.json'),r);await caches.delete('arena-tmp');diz({t:'atualizado',n:trocas.length})}
let fila=Promise.resolve();
self.onmessage=e=>{const diz=m=>e.source.postMessage(m),f={baixar,atualizar}[e.data];if(f)e.waitUntil(fila=fila.then(()=>f(diz)).catch(x=>diz({t:'erro',m:String(x.message||x)})))};
