// clarão do tiro: brilho no mapa (mesmo com bake), luz em armas/personagens e chama no cano
import * as THREE from 'three';
import {materialColor,positionWorld,uniform,smoothstep,float,vec3,vec4,dFdx,dFdy,luminance,saturation} from 'three/tsl';
const forca=uniform(0),origem=uniform(new THREE.Vector3()),frente=uniform(new THREE.Vector3(0,0,-1));
const d=positionWorld.sub(origem),perto=float(1).sub(d.length().div(14)).clamp(0,1),cone=smoothstep(.3,.9,d.normalize().dot(frente));
export const ultra=uniform(0);
// Ultra: relevo tirado da própria textura e cor um pouco mais viva, por cima da luz já calculada
const tom=luminance(materialColor.rgb),relevo=dFdx(tom).add(dFdy(tom)).mul(-2).clamp(-.22,.22);
const base=saturation(materialColor.rgb.mul(relevo.mul(ultra).add(1)),ultra.mul(.18).add(1));
export const corComClarao=vec4(base.mul(2.1).mul(vec3(ultra.mul(.12).add(1),ultra.mul(.04).add(1),float(1).sub(ultra.mul(.06)))).mul(vec3(1).add(vec3(4,2.6,1.2).mul(forca.mul(perto.mul(perto)).mul(cone.mul(.8).add(.2))))),materialColor.a);
let ponto;
export function criarClarao(cam){
 ponto=new THREE.PointLight(0xffa040,0,6,1.5);ponto.position.set(.15,-.1,-.7);
}
export function clarao(cam,v,mira,luneta){
 forca.value=v;ponto.intensity=v*5;
 if(!v)return;cam.getWorldPosition(origem.value);cam.getWorldDirection(frente.value);
}
