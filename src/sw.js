// Offline support: every page and the app shell are cached on first visit; images and
// audio are cached as they are played, so a lesson you have opened works offline.
var VERSION = "__VERSION__";
var SHELL = __SHELL__;
var CACHE = "kks-" + VERSION;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("kks-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // audio uses range requests on some browsers: let those through untouched
  if (e.request.headers.get("range")) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: e.request.mode === "navigate" }).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res && res.ok && res.type === "basic") { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
    return hit || net.catch(function () { return caches.match("404.html"); });
  }));
});
