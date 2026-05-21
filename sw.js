// Service Worker - Presensi NASAKU SDN 1 Kucur
// Versi cache — update angka ini setiap ada update file HTML
const CACHE_NAME = 'nasaku-presensi-v1';

// File yang di-cache untuk offline
const CACHE_FILES = [
    './index.html',
    './manifest.json',
    'https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css',
    'https://cdn.jsdelivr.net/npm/@zxing/library@0.19.1/umd/index.min.js',
    'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
    'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js',
    'https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&display=swap'
];

// Install: cache semua file penting
self.addEventListener('install', event => {
    console.log('[SW] Installing NASAKU cache...');
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return Promise.allSettled(
                CACHE_FILES.map(url => 
                    cache.add(url).catch(err => 
                        console.warn('[SW] Gagal cache:', url, err)
                    )
                )
            );
        }).then(() => {
            console.log('[SW] Cache selesai, SW aktif.');
            return self.skipWaiting();
        })
    );
});

// Activate: hapus cache lama
self.addEventListener('activate', event => {
    console.log('[SW] Activating...');
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => {
                        console.log('[SW] Hapus cache lama:', key);
                        return caches.delete(key);
                    })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch: cache-first strategy
// → Pakai cache dulu, kalau tidak ada baru ke network
self.addEventListener('fetch', event => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) {
                // Dari cache — update di background
                fetch(event.request).then(fresh => {
                    if (fresh && fresh.status === 200) {
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, fresh.clone());
                        });
                    }
                }).catch(() => {});
                return cached;
            }

            // Tidak ada di cache — ambil dari network
            return fetch(event.request).then(response => {
                if (!response || response.status !== 200) return response;
                
                const responseClone = response.clone();
                caches.open(CACHE_NAME).then(cache => {
                    cache.put(event.request, responseClone);
                });
                return response;
            }).catch(() => {
                // Offline dan tidak ada cache — kembalikan halaman utama
                return caches.match('./index.html');
            });
        })
    );
});
