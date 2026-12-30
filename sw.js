const version="beyond-ee9cc79f5fb567e6", assets=["./","./?v=ee9cc79f5fb567e6","192.png","512.png","mark.svg","app.webmanifest","volume.bin?v=ee9cc79f5fb567e6","index.html","unlock.js?v=ee9cc79f5fb567e6","style.css?v=ee9cc79f5fb567e6"];
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('beyond-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return; e.respondWith(caches.open(version).then(async c=>await c.match(e.request)||fetch(e.request)))
}
