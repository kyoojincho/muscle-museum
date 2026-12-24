/* Keeps Muscle Museum on the phone, so it opens at once and works without a connection.
   VERSION changes whenever one of the files does. The phone then fetches them all again in the background,
   and the new version shows the next time the app is opened. The log is not in here and is never touched. */
const NAME='muscle-museum-',VERSION='5ec36c91a96b',FILES=["./", "manifest.webmanifest", "fonts/archivo.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "guide/1-dark.webp", "guide/1-light.webp", "guide/2-dark.webp", "guide/2-light.webp", "guide/3-dark.webp", "guide/3-light.webp", "guide/4-dark.webp", "guide/4-light.webp", "guide/5-dark.webp", "guide/5-light.webp"];
addEventListener('install',e=>e.waitUntil((async()=>{
const box=await caches.open(NAME+VERSION);
await box.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))); // all of them or none
await skipWaiting()})()));
addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith(NAME)&&k!==NAME+VERSION)await caches.delete(k);
await clients.claim()})()));
addEventListener('fetch',e=>{
const r=e.request;if(r.method!=='GET'||!r.url.startsWith(registration.scope))return;
const home=r.mode==='navigate'&&/^(index\.html)?$/.test(r.url.slice(registration.scope.length).split(/[?#]/)[0]);
e.respondWith((async()=>await caches.match(home?FILES[0]:r,{cacheName:NAME+VERSION,ignoreSearch:true})||fetch(r))())});
