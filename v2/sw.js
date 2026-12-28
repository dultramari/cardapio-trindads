/* Abre rápido e funciona com internet ruim: guarda os arquivos do site e atualiza por trás. */
const C = 'trindads-v2-5';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'estilo.css', 'dados.js', 'receitas.js', 'desenhos.js', 'app.js', 'img/logo.webp', 'img/traco.png', 'img/casa/visita.webp', 'img/casa/galeria-3.webp', 'fontes/dm-sans.woff2', 'fontes/gelasio-latin-600-normal.woff2', 'fontes/gelasio-latin-600-italic.woff2'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('trindads-v2-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /painel/.test(u.pathname)) return;
  if (e.request.mode === 'navigate'){ e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./')))); return; }
  e.respondWith(caches.open(C).then(async c => { const g = await c.match(e.request), n = fetch(e.request).then(r => { if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; }); if (g){ n.catch(() => {}); return g; } return n; })); });
