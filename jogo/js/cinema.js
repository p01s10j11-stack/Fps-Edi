// borrão de movimento + filtro de cor num passe só, em 5 níveis
import * as THREE from 'three';
import {pass,uv,uniform,vec2,vec3,vec4,float,mix,luminance,smoothstep,fract,sin,dot} from 'three/tsl';
// cada filtro: saturação, contraste, cor das sombras, cor das luzes
const FILTROS=[[.68,1.12,[.88,.98,1.08],[1.06,1,.92]],[1,1,[1,1,1],[1,1,1]],[1.3,1.06,[1,1,1],[1.02,1.01,1]],
 [.95,1.04,[1.04,.98,.92],[1.09,1.01,.88]],[.9,1.04,[.9,.98,1.1],[.95,1,1.06]],[.85,.9,[1.04,1.03,1.05],[1,1,1]]];
export function criarCinema(R,scene,cam){
 const giro=uniform(new THREE.Vector2()),zoom=uniform(0),tempo=uniform(0),dano=uniform(0),prontos=new Map();
 function montar(nivel,filtro){
  const tex=pass(scene,cam).getTextureNode(),centro=uv().sub(.5),[sat,con,sombra,claro]=FILTROS[filtro]??FILTROS[0];
  const amostras=nivel>=4?8:nivel===3?4:1;let cor;
  if(amostras>1){
   // o centro fica nítido: o borrão radial só cresce nas bordas
   const rastro=giro.add(centro.mul(zoom).mul(dot(centro,centro).mul(2)));
   cor=vec3(0);for(let i=0;i<amostras;i++)cor=cor.add(tex.uv(uv().add(rastro.mul(i/(amostras-1)-.5))).rgb);
   cor=cor.div(amostras)}
  else cor=tex.uv(uv()).rgb;
  const l=luminance(cor);
  cor=mix(vec3(l),cor,nivel>=2?float(sat).sub(dano.mul(.5)):float(sat));
  cor=cor.div(.18).max(0).pow(vec3(con)).mul(.18);
  cor=cor.mul(mix(vec3(...sombra),vec3(...claro),smoothstep(0,.5,l)));
  if(nivel>=2){const borda=filtro===0?.5:.25;
   cor=cor.mul(float(1).sub(smoothstep(.25,.75,centro.length()).mul(dano.mul(.3).add(borda))));
   const grao=fract(sin(dot(uv().add(tempo),vec2(12.9898,78.233))).mul(43758.5453)).sub(.5);
   cor=cor.mul(grao.mul(.05).add(1))}
  const post=new THREE.PostProcessing(R);post.outputNode=vec4(cor,1);return post}
 return{giro,zoom,tempo,dano,render(nivel,filtro){
  if(!nivel&&filtro===1)return R.render(scene,cam); // nada a fazer: desenha direto, mais rápido
  const k=nivel*10+filtro;let p=prontos.get(k);if(!p)prontos.set(k,p=montar(nivel,filtro));p.render()}}}
