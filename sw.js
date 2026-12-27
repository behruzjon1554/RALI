// O'yin fayllari har doim yangi bo'lsin: kod so'ralganda server bilan solishtiriladi (o'zgarmagan bo'lsa qayta yuklanmaydi)
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/vendor/')) return; if (q.mode === 'navigate' || /\.(js|css|json|html)$/.test(u.pathname)) e.respondWith(fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => fetch(q))); });
