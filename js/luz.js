// iluminação por vértice; sombras reais do sol só no Ultra
import * as THREE from 'three';
import {shadow,varying,normalWorld,vec3,vec4,mix,dot,max} from 'three/tsl';
export const SOL=new THREE.Vector3(.54,.73,.42).normalize();
export function criarLuz(scene,sol,comSombra){
 let ceu,direta,sombra;
 return{
  cor(base){
   ceu??=varying(mix(vec3(.2,.19,.2),vec3(.3,.34,.43),normalWorld.y.mul(.5).add(.5)));
   direta??=varying(vec3(.48,.42,.32).mul(max(dot(normalWorld,vec3(SOL.x,SOL.y,SOL.z)),0)));
   sombra??=comSombra?shadow(sol).x:1;
   return vec4(base.rgb.mul(ceu.add(direta.mul(sombra))),base.a)},
}}
