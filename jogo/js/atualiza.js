// versão nova no servidor: o sw.js baixa o que mudou e a página recarrega
const sw=navigator.serviceWorker;
if(sw){const inicio=()=>document.getElementById('x').hidden;
 const ver=()=>{if(inicio()&&!document.hidden&&!document.getElementById('carga'))sw.controller?.postMessage('ver')};
 sw.addEventListener('message',e=>{if(e.data==='novo'&&inicio())location.reload()});sw.startMessages();
 setInterval(ver,15000);addEventListener('visibilitychange',ver);addEventListener('online',ver);setTimeout(ver,4000)}
