// nada fica guardado no aparelho: apaga o cache antigo e se desinstala
self.oninstall=()=>self.skipWaiting();
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(n=>caches.delete(n)))).then(()=>self.registration.unregister()));
