/* THA OZONE — service worker (Personal Software #002)
   Offline shell for thaozone.com. Network-first for pages so the site
   never goes stale; cache-first for the app shell and icons.
   Never touches /api/ (the signup door) or anything cross-origin. */
var CACHE = "ozone-shell-v3";
var SHELL = [
  "/",
  "/ozone-popup.js",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return cache.addAll(SHELL);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (key !== CACHE) return caches.delete(key);
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") === 0) return;

  // Pages: network first, fall back to the cached shell when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put("/", copy);
          });
          return response;
        })
        .catch(function () {
          return caches.match("/");
        })
    );
    return;
  }

  // Static pieces: cache first, refresh in the background.
  // Dec 30, 2026 hardening: a non-navigation response that comes back as
  // text/html is a page, not an asset (during the Dec 29 slim-down the
  // host served the homepage HTML for image paths) — never cache it as
  // an asset, and never serve a cached copy of it as one.
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached && (cached.headers.get("content-type") || "").indexOf("text/html") === 0) {
        cached = null;
      }
      var network = fetch(request)
        .then(function (response) {
          if (
            response &&
            response.status === 200 &&
            (response.headers.get("content-type") || "").indexOf("text/html") !== 0
          ) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        })
        .catch(function () {
          return cached;
        });
      return cached || network;
    })
  );
});
