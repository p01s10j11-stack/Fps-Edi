// céu de desenho animado: degradê, sol e nuvens que se movem
import * as THREE from 'three';
import {uniform,vec2,vec3,vec4,float,floor,fract,mix,sin,dot,smoothstep,positionLocal,normalize} from 'three/tsl';
import {SOL} from './luz.js';
export function criarCeu(scene){
 const tempo=uniform(0),d=normalize(positionLocal);
 const sorte=p=>fract(sin(dot(p,vec2(127.1,311.7))).mul(43758.5453));
 const ruido=p=>{const i=floor(p),f=fract(p),u=f.mul(f).mul(f.mul(-2).add(3));return mix(mix(sorte(i),sorte(i.add(vec2(1,0))),u.x),mix(sorte(i.add(vec2(0,1))),sorte(i.add(vec2(1,1))),u.x),u.y)};
 const fbm=p=>ruido(p).mul(.55).add(ruido(p.mul(2.1)).mul(.3)).add(ruido(p.mul(4.3)).mul(.15));
 const uv=d.xz.div(d.y.max(0).add(.18)).mul(1.6).add(vec2(tempo.mul(.025),tempo.mul(.008)));
 const n=fbm(uv),sombra=fbm(uv.add(vec2(.12,.16)));
 let cor=mix(vec3(.55,.82,1),vec3(.04,.26,.85),smoothstep(float(0),float(.7),d.y));
 const s=dot(d,vec3(SOL.x,SOL.y,SOL.z));
 cor=mix(cor,vec3(1,.82,.25),smoothstep(float(.985),float(.99),s).mul(.5));
 cor=mix(cor,vec3(1,.97,.6),smoothstep(float(.995),float(.996),s));
 const nuvem=smoothstep(float(.52),float(.545),n).mul(smoothstep(float(.01),float(.12),d.y));
 cor=mix(cor,mix(vec3(1,1,1),vec3(.68,.76,.95),smoothstep(float(.56),float(.6),sombra)),nuvem);
 scene.backgroundNode=vec4(cor,1);
 return t=>{tempo.value=t*.001%2000}}
