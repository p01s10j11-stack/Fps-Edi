// trabalhador do bake: cada um monta sua árvore e calcula lotes de pontos
let W;
onmessage=async({data:d})=>{
 if(d.tris){W=(await WebAssembly.instantiate(await(await fetch('../motor/bake.wasm')).arrayBuffer())).instance.exports;
  const p=W.init(d.flags.length,d.lote);new Float32Array(W.memory.buffer,p,d.tris.length).set(d.tris);
  new Uint8Array(W.memory.buffer,W.flags(),d.flags.length).set(d.flags);W.build(d.flags.length);return postMessage({})}
 const n=d.pts.length/6,p=W.buf();new Float32Array(W.memory.buffer,p,d.pts.length).set(d.pts);W.bake(n,d.raios,d.ini);
 const r=new Float32Array(W.memory.buffer,p,n*6),out=new Uint8Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)out[i*3+k]=r[i*6+k];
 postMessage({ini:d.ini,out},[out.buffer])};
