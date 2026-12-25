// sons gravados (pasta sons/). toca() devolve false enquanto o arquivo não carregou
const NOMES='passo1 passo2 passo3 tiro_pistola tiro_saiga tiro_longe rec_pistola rec_saiga rec_sniper vira1 vira2 respira abate parede acerto levou dano1 dano2 dano3 morte ambiente capsula1 capsula2 cartucho pente vazio troca ferrolho coracao zunido comeco fim'.split(' ');
export function criarSons(){
 const B={},laco={};let ac=null,saida=null,mestre=null,vol_=1;
 function volume(v){vol_=v;if(mestre)mestre.gain.value=v}
 function ligar(c){if(ac||!c)return;ac=c;saida=ac.createDynamicsCompressor();mestre=ac.createGain();mestre.gain.value=vol_;saida.connect(mestre).connect(ac.destination);for(const n of NOMES)fetch('sons/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>B[n]=b).catch(()=>{})}
 function fonte(n,vol,vel,lado=0,corte=0){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[n];s.playbackRate.value=vel;g.gain.value=vol;let fim=s.connect(g);
  if(corte){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=corte;fim=fim.connect(f)}
  if(lado&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=lado;fim=fim.connect(p)}
  fim.connect(saida);return{s,g}}
 function toca(n,vol=1,vel=1,atraso=0){if(!B[n])return false;fonte(n,vol,vel).s.start(ac.currentTime+atraso);return true}
 // som vindo de um ponto do mapa: lado, volume e abafamento conforme a posição de quem ouve
 function em(n,x,z,E,yaw,vol,vel=1){if(!B[n])return;const dx=x-E[0],dz=z-E[2],d=Math.hypot(dx,dz)||1;
  fonte(n,vol/(1+d*.22),vel,Math.max(-1,Math.min(1,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d))*.8,Math.max(900,14000/(1+d*.35))).s.start()}
 // som contínuo com volume ajustável
 function continuo(n,vol){if(!B[n])return;let l=laco[n];if(!l){if(vol<=0)return;l=laco[n]=fonte(n,0,1);l.s.loop=true;l.s.start()}vol=Math.round(vol*50)/50;if(l.v!==vol){l.v=vol;l.g.gain.setTargetAtTime(vol,ac.currentTime,.2)}}
 const sorteia=(n,q)=>n+(1+Math.random()*q|0);
 let ruido=null;
 function tiro([n,vel,hz,grave]){if(!ac)return;toca(n,.6,vel);const t=ac.currentTime;
  if(!ruido){ruido=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.2))}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=ruido;f.type='lowpass';f.frequency.value=hz;g.gain.value=.35;s.connect(f).connect(g).connect(saida);s.start(t);
  const o=ac.createOscillator(),h=ac.createGain();o.frequency.setValueAtTime(grave,t);o.frequency.exponentialRampToValueAtTime(30,t+.18);h.gain.setValueAtTime(.45,t);h.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(h).connect(saida);o.start(t);o.stop(t+.22)}
 // estouro grave: toca o disparo pesado bem lento e um baque sintetizado
 function estouro(x,z,E,yaw){if(!ac)return;const d=Math.hypot(x-E[0],z-E[2]),v=1/(1+d*.12),t=ac.currentTime;em('tiro_saiga',x,z,E,yaw,3,.4);
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(28,t+.5);g.gain.setValueAtTime(.8*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(saida);o.start(t);o.stop(t+.62)}
 return{volume,tiro,estouro,ligar,toca,em,continuo,sorteia,duracao:n=>B[n]?.duration||0}}
