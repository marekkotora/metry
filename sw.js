// Ulozi celou stranku do telefonu, at jde otevrit i bez signalu. Pri zmene souboru zvednout cislo.
const JMENO = 'metry-1', SOUBORY = ['./', 'metry.js', 'mista.js', 'manifest.webmanifest', 'img/latka.webp', 'img/znacky.webp', 'img/ikona-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(JMENO).then(c => c.addAll(SOUBORY.map(s => new Request(s, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('metry-') && k !== JMENO).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(JMENO).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
