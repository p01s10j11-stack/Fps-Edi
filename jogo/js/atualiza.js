// versão nova no servidor: atualiza na hora, sem perguntar
const ARQS=['index.html','css/estilo.css',...['jogo','carrega','extra','otim','luz','texturas','clarao','ritmo','config','armas','hud','net','mira','atualiza'].map(n=>`js/${n}.js`),'modelos/mapa.glb','luz/luz.json','luz/ceu.webp','texturas/chao.webp','texturas/cimento.webp','texturas/paredes.webp'];
const marca=()=>Promise.all(ARQS.map(async a=>{const r=await fetch(a,{method:'HEAD',cache:'no-store'});if(!r.ok)throw Error(a);return r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length')}));
let inicial=null,vendo=false;
async function ver(){if(vendo||document.hidden)return;vendo=true;
 try{const m=await marca();if(inicial===null)inicial=m;else{const novos=ARQS.filter((a,i)=>m[i]!==inicial[i]);
  if(novos.length){await Promise.all(novos.map(a=>fetch(a,{cache:'reload'})));location.reload()}}}catch{}vendo=false}
ver();setInterval(ver,15000);addEventListener('visibilitychange',ver);
