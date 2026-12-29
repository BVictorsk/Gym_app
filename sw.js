// Guarda o app inteiro a cada versão. montar.py preenche a lista de arquivos e o nome da versão.
// A versão nova só entra no lugar da antiga depois de baixada por completo.
const NAME = 'rpg-treino-45ca51d29f', FILES = ["./", "fontes.css?v=b50d7d31", "style.css?v=e7b5bbb1", "data.js?v=a39737ea", "engine.js?v=931d876a", "sculpt.js?v=e507a927", "baked.js?v=4aea4ff0", "figuras.js?v=a0e45eb7", "monstros.js?v=09828a7a", "sprites.js?v=269201a5", "store.js?v=5c2a0992", "app.js?v=05b0d98b", "offline.js?v=d5bd6432", "fontes/jersey-15-latin-400-normal.woff2", "fontes/rubik-latin-400-normal.woff2", "fontes/rubik-latin-500-normal.woff2", "fontes/rubik-latin-600-normal.woff2", "manifest.webmanifest", "icone-192.png", "icone-512.png"];
// Baixa e confere: ?v= é o começo do hash do arquivo. Se o servidor ainda entregar um arquivo antigo, desiste e tenta na próxima visita
async function get(f) {
  const r = await fetch(new Request(f, { cache: 'reload' })), v = f.split('?v=')[1]; if (!r.ok) throw Error(f);
  if (v) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())); if ([...h.slice(0, 4)].map(b => b.toString(16).padStart(2, '0')).join('') !== v) throw Error(f); }
  if (f === './' && !(await r.clone().text()).includes(FILES.find(x => x.startsWith('app.js')))) throw Error(f);
  return [f, r];
}
self.addEventListener('install', e => e.waitUntil(Promise.all(FILES.map(get)).then(async L => { const c = await caches.open(NAME); await Promise.all(L.map(([f, r]) => c.put(f, r))); return self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('rpg-treino-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const saved = async r => (await caches.open(NAME)).match(r);
// Página: a da internet; sem resposta em 3 segundos, a guardada. Arquivos: o guardado, que tem a versão no endereço
async function page(req) {
  const old = await saved('./'); if (!old) return fetch(req);
  return Promise.race([fetch(req).then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(r, 3000, old))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') return e.respondWith(page(e.request));
  e.respondWith(saved(e.request).then(r => r || fetch(e.request)));
});
