/**
 * HealiiX Progressive Web App (PWA) Service Worker
 * Provides offline caching, lightning-fast loads, and native installability.
 */

const CACHE_NAME = 'healiix-cache-v1';

const STATIC_SHELL = [
    './',
    './index.html',
    './find-doctors.html',
    './categories.html',
    './about.html',
    './faq.html',
    './contact.html',
    './404.html',
    './manifest.json',
    './css/style.css',
    './js/navbar.js',
    './js/api.js',
    './js/auth.js',
    './js/ai-bot-widget.js',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/icon-maskable-192.png',
    './assets/icons/icon-maskable-512.png',
    './assets/icons/apple-touch-icon.png',
    './assets/images/icon.png'
];

// Install: Cache core application shell
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_SHELL).catch((err) => {
                console.warn('[HealiiX SW] Pre-caching partial failure, proceeding:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

// Activate: Clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch: Strategy - Network First for API, Cache First with Network Fallback for static assets
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests or browser extension protocols
    if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
        return;
    }

    // Bypass API requests from cache (always fetch fresh live backend data)
    if (url.pathname.startsWith('/api') || url.port === '5000') {
        event.respondWith(
            fetch(request).catch(() => {
                return new Response(JSON.stringify({ error: 'You are currently offline. Please check your internet connection.' }), {
                    headers: { 'Content-Type': 'application/json' },
                    status: 503
                });
            })
        );
        return;
    }

    // Stale-While-Revalidate for local assets & pages
    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            const fetchPromise = fetch(request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseToCache);
                    });
                }
                return networkResponse;
            }).catch(() => {
                // If offline and requesting an HTML page, fallback to 404.html or index.html
                if (request.headers.get('accept')?.includes('text/html')) {
                    return caches.match('./index.html');
                }
            });

            return cachedResponse || fetchPromise;
        })
    );
});
