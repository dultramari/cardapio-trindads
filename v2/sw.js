/* O site saiu de /v2 e foi para a página inicial: apaga a cópia guardada daqui e se desliga. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('trindads-v2-')).map(x => caches.delete(x)))).then(() => self.registration.unregister())); });
