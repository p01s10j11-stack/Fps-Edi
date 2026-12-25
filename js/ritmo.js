// limitador alinhado à tela: desenha a cada N atualizações inteiras, sempre com o mesmo intervalo
const d=[];let ant=0,vs=1000/60,marca=0,n=0;
export function quadro(t,limite){
 if(ant){d.push(t-ant);if(d.length>=40){d.sort((a,b)=>a-b);vs=Math.max(4,d[10]);d.length=0}}ant=t;
 n=limite?Math.max(1,Math.floor(1000/vs/limite+.1)):1; // nunca fica abaixo do limite pedido
 if(t-marca<(n-.5)*vs)return false;marca=t;return true}
export const periodo=()=>n*vs;
