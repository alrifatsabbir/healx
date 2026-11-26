/**
 * HealiiX Service Worker (Online-Only Enforcement)
 * Maintains PWA installability while explicitly blocking offline access
 * with a branded "Internet Connection Required" error screen.
 */

const OFFLINE_ERROR_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>No Internet Connection | HealiiX</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: linear-gradient(145deg, #06211f 0%, #082c2a 60%, #0d3e3a 100%);
      color: #ffffff;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      color: #082c2a;
      border-radius: 24px;
      padding: 36px 28px;
      text-align: center;
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(14, 146, 127, 0.25);
    }
    .icon-wrap {
      width: 68px;
      height: 68px;
      margin: 0 auto 18px;
      border-radius: 20px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 30px;
      font-weight: 800;
    }
    h1 { margin: 0 0 10px; font-size: 22px; font-weight: 800; color: #082c2a; }
    p { margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #49635d; }
    button {
      width: 100%;
      padding: 13px 20px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #082c2a 0%, #0e927f 100%);
      color: #ffffff;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon-wrap">!</div>
    <h1>Internet Connection Required</h1>
    <p>You are currently offline. You need to connect with the internet to access verified doctors, live chamber schedules, and HealiiX services.</p>
    <button type="button" onclick="window.location.reload()">Retry Connection</button>
  </div>
</body>
</html>`;

self.addEventListener('install', () => {
    self.skipWaiting();
});

// Purge any legacy offline caches and take control immediately
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Strictly online-only fetch handler (blocks offline browsing; lets real server errors pass through when online)
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
        return;
    }

    // Only intercept same-origin requests or when browser is genuinely offline
    if (url.origin !== self.location.origin && self.navigator.onLine) {
        return;
    }

    event.respondWith(
        fetch(request).catch((err) => {
            const isOffline = typeof self.navigator !== 'undefined' && self.navigator.onLine === false;

            if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
                if (isOffline) {
                    return new Response(OFFLINE_ERROR_HTML, {
                        status: 503,
                        headers: { 'Content-Type': 'text/html; charset=utf-8' },
                    });
                }
                return Response.error();
            }

            if (isOffline) {
                return new Response(
                    JSON.stringify({
                        success: false,
                        offline: true,
                        message: 'Internet connection required. Please connect to the internet to continue.',
                    }),
                    {
                        status: 503,
                        headers: { 'Content-Type': 'application/json' },
                    }
                );
            }

            return Promise.reject(err);
        })
    );
});
