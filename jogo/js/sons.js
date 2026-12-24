// sons gravados (pasta sons/). toca() devolve false enquanto o arquivo não carregou
const NOMES='passo1 passo2 passo3 tiro_pistola tiro_saiga tiro_longe rec_pistola rec_saiga rec_sniper vira1 vira2 respira abate parede acerto levou dano1 dano2 dano3 morte ambiente capsula1 capsula2 cartucho pente vazio troca ferrolho coracao zunido comeco fim'.split(' ');
export function criarSons(){
 const B={},laco={};let ac=null,saida=null,molhado=null;
 function ligar(c){if(ac||!c)return;ac=c;saida=ac.createDynamicsCompressor();saida.connect(ac.destination);const rv=ac.createConvolver(),n=ac.sampleRate*.7|0,ir=ac.createBuffer(1,n,ac.sampleRate);ir.getChannelData(0).forEach((_,i,d)=>d[i]=(Math.random()*2-1)*(1-i/n)**3);rv.buffer=ir;molhado=ac.createGain();molhado.gain.value=0;saida.connect(rv).connect(molhado).connect(ac.destination);for(const n of NOMES)fetch('sons/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>B[n]=b).catch(()=>{})}
 function fonte(n,vol,vel,lado=0,corte=0){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[n];s.playbackRate.value=vel;g.gain.value=vol;let fim=s.connect(g);
  if(corte){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=corte;fim=fim.connect(f)}
  if(lado&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=lado;fim=fim.connect(p)}
  fim.connect(saida);return{s,g}}
 function toca(n,vol=1,vel=1,atraso=0){if(!B[n])return false;fonte(n,vol,vel).s.start(ac.currentTime+atraso);return true}
 // som vindo de um ponto do mapa: lado, volume e abafamento conforme a posição de quem ouve
 function em(n,x,z,E,yaw,vol,vel=1){if(!B[n])return;const dx=x-E[0],dz=z-E[2],d=Math.hypot(dx,dz)||1;
  fonte(n,vol/(1+d*.22),vel,Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d))*.8,Math.max(900,14000/(1+d*.35))).s.start()}
 // som contínuo com volume ajustável
 function continuo(n,vol){if(!B[n])return;let l=laco[n];if(!l){if(vol<=0)return;l=laco[n]=fonte(n,0,1);l.s.loop=true;l.s.start()}l.g.gain.setTargetAtTime(vol,ac.currentTime,.2)}
 const sorteia=(n,q)=>n+(1+Math.random()*q|0);
 return{eco:v=>molhado?.gain.setTargetAtTime(v*.35,ac.currentTime,.2),ligar,toca,em,continuo,sorteia,duracao:n=>B[n]?.duration||0}}
