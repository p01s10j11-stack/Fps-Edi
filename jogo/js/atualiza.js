// avisa quando há versão nova no servidor (código, mapa ou luz), sem precisar mudar número de versão
const ARQS=['index.html','css/estilo.css','js/jogo.js','js/carrega.js','js/extra.js','js/otim.js','modelos/mapa.glb','luz/luz.json'];
const marca=async()=>(await Promise.all(ARQS.map(async a=>{const r=await fetch(a,{method:'HEAD',cache:'no-store'});if(!r.ok)throw Error(a);return r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length')}))).join('|');
let inicial=null,aviso=null,vendo=false;
async function ver(){if(aviso||vendo||document.hidden||document.getElementById('menu')?.hidden)return;vendo=true;
 try{const m=await marca();if(inicial===null)inicial=m;else if(m!==inicial){aviso=document.createElement('button');aviso.textContent='Nova versão disponível · Atualizar';
  aviso.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;padding:10px 16px;border:0;border-radius:8px;background:#f2c14e;color:#111;font:600 15px sans-serif';
  aviso.onclick=()=>location.reload();document.body.append(aviso)}}catch{}vendo=false}
ver();setInterval(ver,30000);addEventListener('visibilitychange',ver);
