// borrão de movimento + filtro "sério" num passe só
import * as THREE from 'three';
import {pass,uv,uniform,vec2,vec3,vec4,float,mix,luminance,smoothstep,fract,sin,dot} from 'three/tsl';
export function criarCinema(R,scene,cam){
 const giro=uniform(new THREE.Vector2()),zoom=uniform(0),tempo=uniform(0),dano=uniform(0);
 const cena=pass(scene,cam),tex=cena.getTextureNode(),centro=uv().sub(.5);
 // o centro fica nítido: o borrão radial só cresce nas bordas
 const rastro=giro.add(centro.mul(zoom).mul(dot(centro,centro).mul(2)));
 let cor=vec3(0);for(let i=0;i<8;i++)cor=cor.add(tex.uv(uv().add(rastro.mul(i/7-.5))).rgb);
 cor=cor.div(8);
 const l=luminance(cor);
 cor=mix(vec3(l),cor,float(.68).sub(dano.mul(.5)));          // menos saturação
 cor=cor.div(.18).max(0).pow(vec3(1.12)).mul(.18);           // mais contraste
 cor=cor.mul(mix(vec3(.88,.98,1.08),vec3(1.06,1,.92),smoothstep(0,.5,l))); // sombra fria, luz quente
 cor=cor.mul(float(1).sub(smoothstep(.25,.75,centro.length()).mul(dano.mul(.3).add(.5))));
 const grao=fract(sin(dot(uv().add(tempo),vec2(12.9898,78.233))).mul(43758.5453)).sub(.5);
 cor=cor.mul(grao.mul(.09).add(1));
 const post=new THREE.PostProcessing(R);post.outputNode=vec4(cor,1);
 return{giro,zoom,tempo,dano,render:()=>post.render()}}
