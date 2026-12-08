// Offline support: every page and the app shell are cached on first visit; images and
// audio are cached as they are played, so a lesson you have opened works offline.
var VERSION = "202612082348";
var SHELL = ["404.html","credits.html","how-it-works.html","index.html","lesson/0-1.html","lesson/0-2.html","lesson/1-1.html","lesson/1-2.html","lesson/1-3.html","lesson/2-1.html","lesson/2-2.html","lesson/2-3.html","lesson/3-1.html","lesson/3-2.html","lesson/3-3.html","lesson/4-1.html","lesson/4-2.html","lesson/4-3.html","lesson/5-1.html","patterns.html","progress.html","review.html","test/hsk1.html","test/unit-1.html","test/unit-2.html","test/unit-3.html","test/unit-4.html","tones.html","unit/0.html","unit/1.html","unit/2.html","unit/3.html","unit/4.html","unit/5.html","assets/app.css?v=202612082348","assets/app.js?v=202612082348","assets/app-lesson.js?v=202612082348","assets/app-test.js?v=202612082348","assets/app-review.js?v=202612082348","assets/app-patterns.js?v=202612082348","assets/app-tones.js?v=202612082348","assets/deck.js?v=202612082348","assets/gym.js?v=202612082348","assets/hanzi-writer.min.js","assets/icon.svg","fonts/fraunces.woff2","fonts/source-sans-3.woff2","fonts/source-sans-3-italic.woff2","fonts/noto-sans-sc-400.b700c89c.woff2","fonts/noto-sans-sc-400.26426756.woff2","fonts/noto-sans-sc-400.d48cd896.woff2","fonts/noto-sans-sc-400.6a034c34.woff2","fonts/noto-sans-sc-400.335f0d6d.woff2","fonts/noto-sans-sc-400.98add71a.woff2","fonts/noto-sans-sc-400.58150bd2.woff2","fonts/noto-sans-sc-400.32eda8d7.woff2","fonts/noto-sans-sc-400.cbd99983.woff2","fonts/noto-sans-sc-400.143271a9.woff2","fonts/noto-sans-sc-400.4fc535e6.woff2","fonts/noto-sans-sc-400.347accf6.woff2","fonts/noto-sans-sc-400.46278381.woff2","fonts/noto-sans-sc-400.f5a0cb2c.woff2","fonts/noto-sans-sc-400.0a79e59a.woff2","fonts/noto-sans-sc-400.13674591.woff2","fonts/noto-sans-sc-400.8eb49efa.woff2","fonts/noto-sans-sc-400.89064a23.woff2","fonts/noto-sans-sc-400.997947bc.woff2","fonts/noto-sans-sc-400.b29f6f90.woff2","fonts/noto-sans-sc-400.fe2a8cf7.woff2","fonts/noto-sans-sc-400.afa377ee.woff2","fonts/noto-sans-sc-400.6eb91106.woff2","fonts/noto-sans-sc-400.1b0cdb33.woff2","fonts/noto-sans-sc-400.52156abe.woff2","fonts/noto-sans-sc-400.18e6d04c.woff2","fonts/noto-sans-sc-700.819259d9.woff2","fonts/noto-sans-sc-700.ebe8c487.woff2","fonts/noto-sans-sc-700.1fc095ad.woff2","fonts/noto-sans-sc-700.4c5ec662.woff2","fonts/noto-sans-sc-700.b6add12f.woff2","fonts/noto-sans-sc-700.21373f2a.woff2","fonts/noto-sans-sc-700.a2cc89cd.woff2","fonts/noto-sans-sc-700.64120383.woff2","fonts/noto-sans-sc-700.4bf8bcf0.woff2","fonts/noto-sans-sc-700.1b6dff4c.woff2","fonts/noto-sans-sc-700.3183ba7c.woff2","fonts/noto-sans-sc-700.cc1beb17.woff2","fonts/noto-sans-sc-700.20f7eb9b.woff2","fonts/noto-sans-sc-700.22abdf4c.woff2","fonts/noto-sans-sc-700.a018f3c3.woff2","fonts/noto-serif-sc-600.65e8a2c5.woff2","fonts/noto-serif-sc-600.b803d188.woff2","fonts/noto-serif-sc-600.1034e25a.woff2","fonts/noto-serif-sc-600.b544f308.woff2","fonts/noto-serif-sc-600.8b5154f8.woff2","fonts/noto-serif-sc-600.94616a40.woff2","fonts/noto-serif-sc-600.b5cf6549.woff2","fonts/noto-serif-sc-600.1bece01e.woff2","fonts/noto-serif-sc-600.b7dbcee2.woff2","fonts/noto-serif-sc-600.847eb9a3.woff2","fonts/noto-serif-sc-600.349b2836.woff2","fonts/noto-serif-sc-600.b2362aa4.woff2","fonts/noto-serif-sc-600.7c09988e.woff2","fonts/lxgw-wenkai-400.509ad6b9.woff2","fonts/lxgw-wenkai-400.bfc0a763.woff2","fonts/lxgw-wenkai-400.81d1df66.woff2","fonts/lxgw-wenkai-400.84ccba9f.woff2","fonts/lxgw-wenkai-400.bbf2fc8e.woff2","fonts/lxgw-wenkai-400.4a8e2784.woff2","fonts/lxgw-wenkai-400.793bb606.woff2","fonts/lxgw-wenkai-400.a54900d2.woff2","fonts/lxgw-wenkai-400.e5027e7c.woff2","fonts/lxgw-wenkai-400.8bf09a87.woff2","fonts/lxgw-wenkai-400.132aef07.woff2","fonts/lxgw-wenkai-400.6c7e9974.woff2","fonts/lxgw-wenkai-400.794683ef.woff2","fonts/lxgw-wenkai-400.fabc3fe1.woff2","fonts/lxgw-wenkai-400.37ea032c.woff2"];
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
