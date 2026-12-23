// clarão do tiro: brilho no mapa (mesmo com bake), luz em armas/personagens e chama no cano
import * as THREE from 'three';
import {materialColor,positionWorld,uniform,smoothstep,float,vec3,vec4} from 'three/tsl';
const forca=uniform(0),origem=uniform(new THREE.Vector3()),frente=uniform(new THREE.Vector3(0,0,-1));
const d=positionWorld.sub(origem),perto=float(1).sub(d.length().div(14)).clamp(0,1),cone=smoothstep(.3,.9,d.normalize().dot(frente));
export const corComClarao=vec4(materialColor.rgb.mul(vec3(1).add(vec3(4,2.6,1.2).mul(forca.mul(perto.mul(perto)).mul(cone.mul(.8).add(.2))))),materialColor.a);
let ponto,chama;
export function criarClarao(cam){
 ponto=new THREE.PointLight(0xffa040,0,6,1.5);ponto.position.set(.15,-.1,-.7);
 const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d'),g=k.createRadialGradient(32,32,2,32,32,32);
 g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffd060');g.addColorStop(1,'#ff600000');k.fillStyle=g;k.fillRect(0,0,64,64);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 chama=new THREE.Sprite(new THREE.SpriteMaterial({map:t,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true}));
 chama.renderOrder=20;chama.visible=false;cam.add(ponto,chama)}
export function clarao(cam,v,mira,luneta){
 forca.value=v;ponto.intensity=v*5;chama.visible=v>.25&&!luneta;
 if(!v)return;cam.getWorldPosition(origem.value);cam.getWorldDirection(frente.value);
 chama.position.set(.09*(1-mira),-.07+.02*mira,-.55);chama.scale.setScalar(.09+.07*v);chama.material.rotation=v*9}
