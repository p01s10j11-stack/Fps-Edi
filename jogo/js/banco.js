// Benchmark: cada perfil gráfico, o carregamento e cada arquivo, com um log em texto
import {PRE} from './config.js';
const espera=ms=>new Promise(r=>setTimeout(r,ms)),kb=n=>(n/1024).toFixed(1)+' KB',f1=n=>Number(n).toFixed(1);
export function criarBanco(c){
 let atual=null,cancelar=false;
 const CENAS=[['Baixo',PRE[0]],['Médio',PRE[1]],['Alto',PRE[2]],['Ultra',PRE[3]],
  ['Alto sem efeitos',{...PRE[2],ef:0}],['Alto sem reflexos',{...PRE[2],ref:0}],['Alto textura simples',{...PRE[2],hd:0,tex:1}],['Alto sem personagens',PRE[2],true]];
 // chamado pelo laço do jogo enquanto o teste roda: câmera sempre no mesmo trajeto
 function quadro(t){const m=atual;if(!m)return false;
  const agora=performance.now(),dt=m.ant?agora-m.ant:0;m.ant=agora;const s=(agora-m.ini)/1000,a=s*.7;
  c.cam.position.set(Math.cos(a)*(14+8*Math.sin(s)),2.5+1.8*Math.sin(s*.8),Math.sin(a)*(14+8*Math.sin(s)));c.cam.lookAt(0,1,0);
  c.avatares().forEach((o,i)=>{o.g.visible=!m.vazio&&i<4;if(!o.g.visible)return;const q=i*.9+s*.5;o.g.position.set(Math.cos(q)*5,.1,Math.sin(q)*5);o.g.rotation.y=-q;o.andar([Math.cos(q)*5,.1,Math.sin(q)*5,-q]);o.anima(Math.min(.05,dt/1000),i%3,true,i%2,0)});
  c.visiveis();const i=performance.now();c.desenha();const cpu=performance.now()-i;
  if(s>1.5){if(dt){m.q.push(dt);m.cpu.push(cpu)}const r=c.R.info.render;m.ch=r.drawCalls??r.calls;m.tri=r.triangles}
  return true}
 async function cena([nome,p,vazio]){
  Object.assign(c.cfg,p,{fps:0,auto:0});c.aplicar();await espera(400);
  const m=atual={ini:performance.now(),ant:0,q:[],cpu:[],vazio};await espera(6500);atual=null;
  const q=[...m.q].sort((a,b)=>a-b),n=q.length||1,em=x=>q[Math.min(n-1,n*x|0)]||0,med=q.reduce((a,b)=>a+b,0)/n;
  return{nome,p,n:q.length,fps:med?1000/med:0,med,p50:em(.5),p95:em(.95),p99:em(.99),max:q.at(-1)||0,travas:q.filter(x=>x>50).length,
   cpu:m.cpu.reduce((a,b)=>a+b,0)/(m.cpu.length||1),ch:m.ch,tri:m.tri,tex:c.R.info.memory.textures,geo:c.R.info.memory.geometries}}
 async function arquivos(diz){
  let lista;try{lista=await(await fetch('arquivos.json',{cache:'no-store'})).json()}catch(e){return['Lista de arquivos indisponível: '+e.message]}
  const out=[],nomes=Object.keys(lista);let total=0,ruins=0;
  for(let i=0;i<nomes.length&&!cancelar;i++){const n=nomes[i];diz(`Testando arquivo ${i+1}/${nomes.length}: ${n}`);const t=performance.now();
   try{const r=await fetch(n),b=await r.arrayBuffer(),ms=performance.now()-t;total+=b.byteLength;let h='sem verificação';
    if(crypto.subtle){const d=[...new Uint8Array(await crypto.subtle.digest('SHA-1',b))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('');h=d===lista[n]?'OK':'DIFERENTE (versão antiga ou alterada)'}
    if(!r.ok||h.startsWith('DIF'))ruins++;out.push(`${r.status} | ${kb(b.byteLength).padStart(11)} | ${f1(ms).padStart(7)} ms | ${h} | ${n}`)}
   catch(e){ruins++;out.push(`ERRO | ${n} | ${e.message}`)}}
  out.push(`Total: ${nomes.length} arquivos, ${f1(total/1048576)} MB, ${ruins} com problema`);return out}
 function carga(){const nav=performance.getEntriesByType('navigation')[0],pronto=performance.getEntriesByName('jogo-pronto')[0];
  const l=performance.getEntriesByType('resource').map(r=>`${f1(r.startTime).padStart(8)} | ${f1(r.duration).padStart(7)} ms | ${kb(r.decodedBodySize||r.encodedBodySize).padStart(11)} | ${r.transferSize?'rede':'cache'} | ${r.name.replace(location.href.split('?')[0],'')}`);
  return[`Página interpretada: ${f1(nav?.domContentLoadedEventEnd||0)} ms`,`Jogo pronto para jogar: ${pronto?f1(pronto.startTime)+' ms':'ainda não'}`,'início ms | duração | tamanho | origem | arquivo',...l]}
 function placa(){try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)}catch{return'?'}}
 async function rodar(diz){
  cancelar=false;const antes={...c.cfg},res=[];
  // taxa da tela: o navegador não passa dela
  const hz=await new Promise(ok=>{const d=[];let a=0;const f=t=>{if(a)d.push(t-a);a=t;d.length<40?requestAnimationFrame(f):ok(1000/d.sort((x,y)=>x-y)[20])};requestAnimationFrame(f)});
  c.entrar();
  try{diz('Aquecendo…');await cena(CENAS[0]);for(let i=0;i<CENAS.length&&!cancelar;i++){diz(`Gráficos ${i+1}/${CENAS.length}: ${CENAS[i][0]}`,true);res.push(await cena(CENAS[i]))}}
  finally{atual=null;Object.assign(c.cfg,antes);c.aplicar();c.sair()}
  const arq=await arquivos(diz),alvo=Math.min(hz,60)*.9;
  const bom=res.slice(0,4).filter(r=>1000/(r.p95||1e9)>=alvo).at(-1),rede=c.rede();
  const texto=['=== ARENA DOS OVOS: BENCHMARK ===',new Date().toLocaleString('pt-BR'),`Versão ${c.versao} | API ${c.API}${cancelar?' | CANCELADO':''}`,
   `Placa: ${placa()}`,`Tela ${innerWidth}x${innerHeight} | DPR ${devicePixelRatio} | ${Math.round(hz)} Hz | ${navigator.hardwareConcurrency} núcleos | RAM ${navigator.deviceMemory??'?'} GB`,
   navigator.userAgent,`Opções do jogador: ${JSON.stringify(antes)}`,'',
   bom?`RECOMENDADO: ${bom.nome}`:'RECOMENDADO: Baixo (nenhum perfil manteve o alvo)',
   `Partida: ${rede.n} atualizações, intervalo médio ${f1(rede.n?rede.soma/rede.n:0)} ms, maior ${f1(rede.max)} ms`,'',
   '--- GRÁFICOS ---',...res.flatMap(r=>[`[${r.nome}] ${f1(r.fps)} FPS | 1% piores ${f1(1000/(r.p99||1e9))} FPS | ${r.n} quadros`,
    `  quadro médio ${f1(r.med)} ms | p50 ${f1(r.p50)} | p95 ${f1(r.p95)} | p99 ${f1(r.p99)} | pior ${f1(r.max)} | travadas >50 ms: ${r.travas}`,
    `  CPU do desenho ${f1(r.cpu)} ms | ${r.ch} chamadas | ${r.tri} triângulos | ${r.tex} texturas | ${r.geo} geometrias`,`  opções ${JSON.stringify(r.p)}`]),
   '','--- CARREGAMENTO ---',...carga(),'','--- CADA ARQUIVO ---',...arq,
   '',`--- ERROS E AVISOS (${(window.__log||[]).length}) ---`,...(window.__log||[])].join('\n');
  return{texto,bom:bom?CENAS.findIndex(x=>x[0]===bom.nome):0}}
 return{rodar,quadro,cancelar(){cancelar=true},get ativo(){return!!atual}}}
