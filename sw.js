const CACHE_NAME = "ezpay-dbkl-pwa-v1";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

// 1. Install: Simpan fail teras ke dalam cache
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// 2. Activate: Padam cache versi lama secara automatik
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 3. Fetch: Elakkan cache pada panggilan Google Apps Script
self.addEventListener("fetch", (event) => {
  const reqUrl = event.request.url;

  // Sentiasa guna rangkaian untuk Google Apps Script & API segerak
  if (
    event.request.method !== "GET" ||
    reqUrl.includes("script.google.com") ||
    reqUrl.includes("script.googleusercontent.com")
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Untuk halaman & aset: Cuba rangkaian dahulu, fallback ke cache jika offline
  event.respondWith(
    fetch(event.request)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
        }
        return networkRes;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
