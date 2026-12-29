// Internet bor: kod har doim yangi (server bilan solishtiriladi). Internet yo'q: ilova yuklab olgan to'liq nusxadan ochiladi (src/offline.js)
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
const saved = async q => { for (const k of (await caches.keys()).filter(k => k.startsWith('ralli-')).reverse()) { const c = await caches.open(k); if (!await c.match('files.json')) continue; const r = await c.match(q.mode === 'navigate' ? 'index.html' : q.url.split(/[?#]/)[0]); if (r) return r; } };
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || /\/(version|files)\.json$/.test(u.pathname)) return;
  const code = !u.pathname.includes('/vendor/') && (q.mode === 'navigate' || /\.(js|css|json|html)$/.test(u.pathname));
  e.respondWith((code ? fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => fetch(q)) : fetch(q)).catch(async x => { const r = await saved(q); if (r) return r; throw x; }));
});
