const version="beyond-3903dc07aaad9e68", assets=["./","192.png","512.png","mark.svg","app.webmanifest","volume.bin","index.html","unlock.js","style.css"];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('beyond-')&&k!==version).map(k=>caches.delete(k)))))
self.onfetch=e=>e.respondWith(caches.open(version).then(async c=>await c.match(e.request)||fetch(e.request)))
