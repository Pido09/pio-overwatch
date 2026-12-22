// PIO Overwatch service worker. Opens fast on slow phone data:
// - files with a version in their link (js/app.js?v=v120, app.css?v=v120) never change, so the saved copy is used at once;
// - the page itself is asked from GitHub first, but if the network is slow the saved page opens after 2.5 seconds
//   (the newer page is still saved for next time);
// - other files (firebase.js, pictures) open from the saved copy and are refreshed quietly in the background.
// version.json (the update check) always goes to the network. Data calls to Firebase are never cached.
var CACHE = 'pio-offsets-v147';
var SHELL = ['./', 'index.html', 'app.css', 'js/core.js', 'js/views.js', 'js/events.js', 'js/documents.js', 'js/data.js', 'js/tasks.js', 'js/pub.js', 'js/push.js', 'js/app.js', 'js/accomp.js', 'config.js', 'pio-logo.webp', 'pio-digital.webp', 'capitol.webp', 'icon-192.png', 'icon-maskable-192.png', 'apple-touch-icon.png', 'badge-96.png', 'manifest.webmanifest'];

var LIBS = 'pio-libs';   // big files that rarely change (firebase.js, pictures): kept across updates
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // the page asks for app.css and the js files with ?v= and the version, so save them under that exact link
    var ver = CACHE.replace('pio-offsets-', '');
    return c.addAll(SHELL.map(function (u) { return new Request(/^(app\.css|js\/.+\.js)$/.test(u) ? u + '?v=' + ver : u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== LIBS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function save(name, req, res){ if (res && res.ok && res.type === 'basic'){ var copy = res.clone(); caches.open(name).then(function (c) { c.put(req, copy); }); } return res; }
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  var path = url.pathname.split('/').pop();
  if (path === 'version.json') return;                                         // the update check: always fresh
  // a file with its version in the link: the saved copy, or download it once
  if (/[?&]v=/.test(url.search)){
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return save(CACHE, req, res); }); }));
    return;
  }
  // the page: network first, but do not keep a slow phone waiting
  if (req.mode === 'navigate' || path === '' || path === 'index.html'){
    var net = fetch(req, { cache: 'no-cache' }).then(function (res) { return save(CACHE, req, res); });
    e.waitUntil(net.catch(function () {}));
    e.respondWith(new Promise(function (resolve) {
      var done = false, use = function (r) { if (!done && r){ done = true; resolve(r); } };
      var late = function () { caches.match(req, { ignoreSearch: true }).then(function (hit) { if (hit) use(hit); else net.then(use, function () { use(Response.error()); }); }); };
      var t = setTimeout(late, 2500);
      net.then(function (r) { clearTimeout(t); use(r); }, function () { clearTimeout(t); late(); });
    }));
    return;
  }
  // everything else: the saved copy at once, refreshed in the background
  var cacheName = /^(firebase\.js|jszip\.min\.js|.*\.(webp|png|jpg|docx))$/.test(path) ? LIBS : CACHE;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var fresh = fetch(req, { cache: 'no-cache' }).then(function (res) { return save(cacheName, req, res); });
    if (hit){ e.waitUntil(fresh.catch(function () {})); return hit; }
    return fresh;
  }));
});

/* phone alerts sent by the alerts worker (push-worker/), even when the app is closed */
self.addEventListener('push', function(e){
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'PIO Overwatch', { body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, icon: 'icon-192.png', badge: 'badge-96.png', data: { url: d.url || './' } }));
});
/* tapping an alert opens the app on the right page */
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var raw = (e.notification.data && e.notification.data.url) || './';
  var u = new URL(raw, self.registration.scope);
  var url = u.origin === location.origin ? u.href : self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i = 0; i < list.length; i++) if ('focus' in list[i]){ var c = list[i]; return c.focus().then(function(){ if ('navigate' in c && c.url !== url) return c.navigate(url); }); }
    return self.clients.openWindow(url);
  }));
});
