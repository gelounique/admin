/* UB Admin – Service Worker: App-Shell offline, Daten immer frisch (nie API/GitHub cachen) */
const V = 'ub-admin-v15';
const SHELL = ['/', '/admin.css', '/dash.css', '/admin.js', '/dash.js', '/zen.js', '/theme.js', '/fx.js', '/react.js', '/a/adm-icon-192.png', '/a/adm-icon-512.png', '/a/adm-favicon.svg', '/lib.js', '/render.js', '/platforms.json', '/templates.json', '/manifest.webmanifest', '/a/instrumentsans-latin-v.woff2', '/a/instrumentsans-latin-ext-v.woff2', '/a/ub-small.png', '/a/icon-192.png', '/a/favicon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;           // API, GitHub, Fonts anderer Hosts: direkt ans Netz
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(m => m || caches.match('/'))));  // Netz zuerst, offline = letzter Stand
});
