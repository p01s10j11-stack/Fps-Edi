// tela de carregamento: baixa os modelos uma única vez, medindo os bytes, e só libera o menu no fim
const $=id=>document.getElementById(id),baixando=new Map(),TOTAL=27+6*7; // pesos aproximados em MB
let feitos=0,pct=0;
export let hashMapa=null;
function mostrar(min=0,texto){
 let d=0;for(const a of baixando.values())d+=a.f*a.w;
 pct=Math.max(pct,min,Math.floor(d/TOTAL*80+feitos/7*15));
 if($('cb')){$('cb').style.transform=`scaleX(${pct/100})`;$('cp').textContent=pct+'%';if(texto)$('ct').textContent=texto}}
// espera o guardião de arquivos assumir, para já salvar no aparelho na primeira visita
const sw=navigator.serviceWorker,guarda=!sw||sw.controller?null:new Promise(r=>{sw.addEventListener('controllerchange',r,{once:true});setTimeout(r,3000)});
export async function baixa(url,tentativa=1){
 await guarda;
 const a={f:0,w:url.includes('mapa')?27:7};baixando.set(url,a);
 try{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(`${r.status} ${url}`);
  const total=+r.headers.get('content-length')||a.w*1048576,leitor=r.body.getReader(),partes=[];let n=0;
  for(;;){const{done,value}=await leitor.read();if(done)break;partes.push(value);n+=value.length;a.f=Math.min(.99,n/total);mostrar()}
  a.f=1;mostrar();const dado=await new Blob(partes).arrayBuffer();
  if(url.includes('mapa')&&crypto.subtle)hashMapa=[...new Uint8Array(await crypto.subtle.digest('SHA-1',dado))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,10);
  return dado}
 catch(e){if(tentativa<3)return baixa(url,tentativa+1);throw e}}
export const etapa=x=>{feitos++;mostrar(0,'Montando o mapa e os personagens…');return x};
export async function pronto(preparar){
 mostrar(96,'Preparando os gráficos…');try{await Promise.race([preparar(),new Promise(r=>setTimeout(r,8000))]);await document.fonts.ready}catch(e){console.warn(e)}
 mostrar(100,'Pronto!');const t=$('carga');setTimeout(()=>{t.style.opacity=0;setTimeout(()=>t.remove(),300)},200)}
export function falha(){if(!$('carga'))return;$('ct').textContent='Não foi possível carregar. Toque para tentar de novo.';$('carga').onclick=()=>location.reload()}
