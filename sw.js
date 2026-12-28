/* Internet boa: tudo vem novo. Internet ruim: usa a última cópia guardada do site.
   Só cuida dos arquivos do cardápio. O painel da dona, o site antigo e o que eles usam passam direto, sem cópia. */
const C = 'trindads-site-1';
const PAGINA = /^\/(index\.html)?$/, CODIGO = /^\/(estilo\.css|dados\.js|receitas\.js|desenhos\.js|app\.js|leite\.js|copo3d\.js|extra-[a-z]+\.js)$/, FIXO = /^\/(img|fontes|vendor)\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'estilo.css', 'dados.js', 'receitas.js', 'desenhos.js', 'app.js', 'img/logo.webp', 'img/traco.webp', 'img/casa/cardapio.webp', 'fontes/gelasio-latin-400-normal.woff2', 'fontes/gelasio-latin-400-italic.woff2', 'fontes/dm-sans.woff2', 'fontes/gelasio-latin-600-normal.woff2', 'fontes/gelasio-latin-600-italic.woff2'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('trindads-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const guarda = (chave, r) => { if (r.ok && r.status === 200){ const k = r.clone(); caches.open(C).then(c => c.put(chave, k)); } return r; };
self.addEventListener('fetch', e => { const u = new URL(e.request.url), p = u.pathname; if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (PAGINA.test(p) || CODIGO.test(p)){ const chave = PAGINA.test(p) ? new URL('./', location.href).href : u.origin + p;
    e.respondWith(caches.match(chave).then(g => { const n = fetch(e.request).then(r => guarda(chave, r)); if (!g) return n; return Promise.race([n.catch(() => g), new Promise(ok => setTimeout(() => ok(g.clone()), 3500))]); })); return; }
  if (FIXO.test(p)) e.respondWith(caches.match(e.request).then(g => { const n = fetch(e.request).then(r => guarda(e.request, r)); if (g){ n.catch(() => {}); return g; } return n; })); });
