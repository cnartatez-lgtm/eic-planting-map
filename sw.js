'use strict';
// Increment the revision on each release. Cache only this app's own, public, static files.
const PREFIX='eic-planting-map:';
const CACHE=PREFIX+'3';
const FILES=[
  './','manifest.webmanifest','boot.js?v=3','install.js?v=3','app.css?v=3',
  'cartography.js?v=3','study.js?v=3','app.js?v=3','local-map.js?v=3',
  'assets/eic.svg','assets/icons.js','assets/style.js',
  ...['180','192','512','maskable-512'].map(n=>'assets/app-'+n+'.png'),
  ...['poppins-600','poppins-700','roboto-400','roboto-500','roboto-700'].map(n=>'assets/'+n+'.woff2'),
  ...['zones.js?v=2','churches.js?v=2','towns.js','places.js','residents.js','rail.js','landmarks.js'].map(n=>'data/'+n),
  'vendor/maplibre-gl.js','vendor/maplibre-gl.css','vendor/leaflet.js','vendor/leaflet.css'
];
const root=self.registration.scope;
const known=new Set(FILES.map(url=>new URL(url,root).href));
self.addEventListener('install',event=>{
  // A partial download cannot replace a working offline snapshot.
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(
    [...known].map(url=>new Request(url,{cache:'no-cache'}))
  )));
});
self.addEventListener('message',event=>{
  if(event.data==='activate')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==CACHE).map(n=>caches.delete(n)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(root))return;
  let key=req.url;
  if(req.mode==='navigate'){
    const url=new URL(key);
    url.search=url.hash='';
    if(url.href===root||url.href===root+'index.html')key=root;
  }
  if(!known.has(key))return;
  event.respondWith(caches.match(key,{cacheName:CACHE}).then(hit=>hit||fetch(req),()=>fetch(req)));
});
