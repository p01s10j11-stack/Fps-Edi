// Medidor: tempo de CPU por parte do jogo, médias e resumo copiável
const S=new Map(),Q=[];let ini=null,ant=0,cpuT=0;
export const P={
 f(nome,fn){let s=S.get(nome);if(!s)S.set(nome,s={t:0,q:0,pico:0,n:0});return function(...a){const i=performance.now();try{return fn.apply(this,a)}finally{s.q+=performance.now()-i;s.n++}}},
 ini(){ini=performance.now();for(const s of S.values())s.q=s.n=0},
 fim(){if(ini===null)return;const a=performance.now(),dt=a-ant,cpu=a-ini;ant=a;ini=null;
  if(dt>500||Q.length>=36000)return; // pausa ou janela cheia
  Q.push(dt);cpuT+=cpu;for(const s of S.values()){s.t+=s.q;if(s.q>s.pico)s.pico=s.q}}};
export function relatorio(c){const F=Q.length;if(F<60)return null;
 const dt=Q.reduce((a,b)=>a+b,0)/F,cpu=cpuT/F,ord=[...Q].sort((a,b)=>a-b),p99=ord[F*.99|0],alvo=1000/(c.cfg.fps||60),f=x=>x.toFixed(2);
 const partes=[...S].map(([n,s])=>[n,s.t/F,s.pico]).sort((a,b)=>b[1]-a[1]);
 const resto=cpu-partes.reduce((a,[n,m])=>n.startsWith('Raios')?a:a+m,0);
 const nota=m=>m>=alvo*.25?'MATANDO':m>=alvo*.08?'atenção':'de boa';
 const veredito=dt<=alvo*1.1?'FPS no alvo':cpu>dt*.7?'Gargalo: CPU do jogo':'Gargalo provável: placa de vídeo ou navegador (CPU ocupada só '+Math.round(cpu/dt*100)+'% do quadro)';
 return[`RESUMO DE DESEMPENHO (${F} quadros)`,veredito,
  `Média ${f(1000/dt)} FPS | quadro ${f(dt)} ms | CPU ${f(cpu)} ms | 1% piores acima de ${f(p99)} ms | alvo ${f(alvo)} ms`,
  ...partes.map(([n,m,p])=>`[${nota(m)}] ${n}: média ${f(m)} ms, pico ${f(p)} ms`),
  `[${nota(resto)}] Outras partes sem medidor: ${f(resto)} ms`,
  '("Raios nas paredes" já está contado dentro das outras partes)',
  `Desenho: ${c.info.drawCalls??c.info.calls} chamadas, ${c.info.triangles} triângulos, blocos ${c.blocos}`,
  `API ${c.API} | tela ${innerWidth}x${innerHeight}, DPR ${devicePixelRatio}, resolução ${Math.round(c.escala*100)}% | GPU (WebGL) ${c.gpu}`,
  `Opções ${JSON.stringify(c.cfg)}`,navigator.userAgent].join('\n')}
export function botaoResumo(ctx){
 let gpu='?';try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');gpu=g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)}catch{}
 const b=document.createElement('button'),area=document.createElement('textarea');b.type='button';b.textContent='Copiar resumo de desempenho';
 b.style.cssText='margin-top:8px;padding:10px 14px;border-radius:8px;background:#18211a;color:#c9ddc0;border:1px solid #9dbb97';
 area.hidden=true;area.rows=8;area.style.width='100%';document.getElementById('upd').after(b,area);
 b.onclick=async()=>{const t=relatorio({...ctx(),gpu});if(!t){b.textContent='Jogue 30 s, pause e toque de novo';return}
  area.value=t;try{await navigator.clipboard.writeText(t);b.textContent='Copiado!'}catch{area.hidden=false;area.select();b.textContent='Copie o texto abaixo'}
  Q.length=0;cpuT=0;for(const s of S.values())s.t=s.pico=0}}
