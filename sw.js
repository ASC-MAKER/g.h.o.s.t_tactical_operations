// G.H.O.S.T Service Worker - Performance & Caching Strategy
// Handles offline capability, asset caching, and network optimization

const CACHE_VERSION = 'ghost-v2';
const ASSET_CACHE = 'ghost-assets-v2';
const API_CACHE = 'ghost-api-v2';

// Static assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/assets/css/style.css',
    '/assets/css/index.css',
    '/assets/js/smart-nav.js',
    '/assets/js/cursor-glow.js',
    '/assets/js/sound-effects.js',
    '/assets/js/music-player.js',
];

// Install - cache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION).then((cache) => {
            return cache.addAll(STATIC_ASSETS);
        }).catch((err) => {
            console.log('Cache install error:', err);
        })
    );
    self.skipWaiting();
});

// Activate - clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_VERSION && 
                        cacheName !== ASSET_CACHE && 
                        cacheName !== API_CACHE) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch - implement caching strategy
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip CORS requests and external URLs
    if (!url.origin.includes(self.location.origin)) {
        return;
    }

    // Authentication responses are session-specific and must never be cached.
    if (url.pathname.startsWith('/api/auth/')) {
        return;
    }

    // API requests - Network first with cache fallback
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.status === 200) {
                        const clonedResponse = response.clone();
                        caches.open(API_CACHE).then((cache) => {
                            cache.put(request, clonedResponse);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    return caches.match(request).then((cached) => {
                        return cached || new Response('Offline - API unavailable', {
                            status: 503,
                            statusText: 'Service Unavailable'
                        });
                    });
                })
        );
        return;
    }

    // CSS, JS, Images - Cache first with network fallback
    if (request.method === 'GET' && 
        (url.pathname.endsWith('.css') || 
         url.pathname.endsWith('.js') || 
         url.pathname.endsWith('.webp') ||
         url.pathname.endsWith('.png') ||
         url.pathname.endsWith('.jpg'))) {
        event.respondWith(
            caches.match(request).then((cached) => {
                return cached || fetch(request).then((response) => {
                    if (response && response.status === 200 && response.type === 'basic') {
                        const clonedResponse = response.clone();
                        caches.open(ASSET_CACHE).then((cache) => {
                            cache.put(request, clonedResponse);
                        });
                    }
                    return response;
                }).catch(() => {
                    return new Response('Asset not available offline');
                });
            })
        );
        return;
    }

    // HTML - Network first with cache fallback
    if (url.pathname.endsWith('.html') || url.pathname === '/' || url.pathname === '') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.status === 200) {
                        const clonedResponse = response.clone();
                        caches.open(CACHE_VERSION).then((cache) => {
                            cache.put(request, clonedResponse);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    return caches.match(request).then((cached) => {
                        return cached || new Response('Page not available offline');
                    });
                })
        );
        return;
    }

    // Default - network with cache fallback (GET only)
    if (request.method !== 'GET') {
        event.respondWith(fetch(request));
        return;
    }
    event.respondWith(
        fetch(request)
            .then((response) => {
                if (response && response.status === 200) {
                    const clonedResponse = response.clone();
                    caches.open(ASSET_CACHE).then((cache) => {
                        cache.put(request, clonedResponse);
                    });
                }
                return response;
            })
            .catch(() => {
                return caches.match(request);
            })
    );
});

// Message listener for cache clearing
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'CLEAR_CACHE') {
        caches.keys().then((cacheNames) => {
            cacheNames.forEach((cacheName) => {
                caches.delete(cacheName);
            });
        });
    }
});
