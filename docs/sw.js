// Garde la page entière dans l'appareil. VERSION change à chaque construction, ce qui déclenche la mise à jour.
const V = 'analyse-echecs-75c10692fb';
const FICHIERS = ['./', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png'];
// La page pèse 10 Mo : Cache.addAll() échoue dessus dans Chrome, donc on lit les octets avant de les ranger.
const ranger = async (c, f) => {
  const r = await fetch(f, { cache: 'reload' });
  if (!r.ok) throw new Error(f + ' : ' + r.status);
  await c.put(f, new Response(await r.arrayBuffer(), { headers: { 'content-type': r.headers.get('content-type') } }));
};
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => Promise.all(FICHIERS.map((f) => ranger(c, f)))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('analyse-echecs-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // chess.com passe toujours par le réseau
  e.respondWith(caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then((r) => r ?? fetch(e.request)));
});
