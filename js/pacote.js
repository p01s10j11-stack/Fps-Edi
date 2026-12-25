// modelos e sons vêm de um único assets.zip, guardado no aparelho e aberto na carga
const NOME='arena-v17',original=window.fetch.bind(window),URL_ZIP=new URL('assets.zip',location.href).href;
async function baixar(){
 let cofre=null;try{cofre=await caches.open(NOME);const s=await cofre.match(URL_ZIP,{ignoreSearch:true,ignoreVary:true});if(s)return await s.blob()}catch(e){console.warn(e)}
 const r=await original(URL_ZIP);if(!r.ok)throw Error('assets.zip '+r.status);
 const total=+r.headers.get('content-length'),leitor=r.body.getReader(),partes=[];let n=0;
 for(;;){const{done,value}=await leitor.read();if(done)break;partes.push(value);n+=value.length;const t=document.getElementById('ct');if(t)t.textContent=`Baixando o pacote… ${total?Math.min(100,n*100/total|0)+'%':(n/1048576|0)+' MB'}`}
 const blob=new Blob(partes);try{await cofre?.put(URL_ZIP,new Response(blob,{headers:{'content-length':blob.size}}))}catch(e){console.warn('sem espaço para salvar o pacote',e)}
 return blob}
// lê o índice do zip sem descompactar tudo
export async function indice(blob){
 const fim=new DataView(await blob.slice(-22).arrayBuffer());if(fim.getUint32(0,true)!==0x06054b50)throw Error('assets.zip inválido');
 const tam=fim.getUint32(12,true),ini=fim.getUint32(16,true),d=new DataView(await blob.slice(ini,ini+tam).arrayBuffer()),m=new Map(),txt=new TextDecoder();
 for(let p=0;p<tam;){const nl=d.getUint16(p+28,true);m.set(txt.decode(new Uint8Array(d.buffer,p+46,nl)),{metodo:d.getUint16(p+10,true),n:d.getUint32(p+20,true),pos:d.getUint32(p+42,true)});p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
 return m}
export async function extrair(blob,e){
 const h=new DataView(await blob.slice(e.pos,e.pos+30).arrayBuffer()),ini=e.pos+30+h.getUint16(26,true)+h.getUint16(28,true),parte=blob.slice(ini,ini+e.n);
 return e.metodo?new Response(parte.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():parte}
let pacote=null;
// pacote salvo com defeito: apaga só ele e baixa de novo, uma vez
const ler=async()=>{const b=await baixar();return{b,m:await indice(b)}};
const abrir=()=>pacote??=ler().catch(async()=>{await(await caches.open(NOME)).delete(URL_ZIP,{ignoreSearch:true,ignoreVary:true});return ler()}).catch(e=>{pacote=null;throw e});
window.fetch=async(u,o)=>{const achou=new URL(u?.url??u,location.href).pathname.match(/\/((?:modelos|sons)\/[^/]+)$/);
 if(!achou)return original(u,o);
 const{b,m}=await abrir(),e=m.get(decodeURIComponent(achou[1]));if(!e)return original(u,o);
 const dado=await extrair(b,e);return new Response(dado,{headers:{'content-length':dado.size}})};
