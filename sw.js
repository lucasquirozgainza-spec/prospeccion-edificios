// Guarda el portal para abrirlo sin internet
const BASE='portal-1', CUADROS='cuadros-1', MAX_CUADROS=800;
const PROPIOS=['./'];
const EXTERNOS=['https://cdn.jsdelivr.net/npm/leaflet-draw@1.0.4/dist/leaflet.draw.css', 'https://cdn.jsdelivr.net/npm/leaflet-draw@1.0.4/dist/leaflet.draw.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/pmtiles@4.5.0/dist/pmtiles.js', 'https://cdn.jsdelivr.net/npm/protomaps-leaflet@5.1.0/dist/protomaps-leaflet.js'];
const LETRA='https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,600&display=swap';
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil((async()=>{
  const c=await caches.open(BASE);
  await c.addAll(PROPIOS.concat(EXTERNOS));
  try{ // tipografía: si falla, se usa la del sistema
    const r=await fetch(LETRA), t=await r.clone().text(); await c.put(LETRA,r);
    await Promise.all([...t.matchAll(/latin \*\/[^}]*?url\(([^)]+)\)/g)].map(m=>c.add(m[1])));
  }catch(x){}
})()); });
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(/^(portal|cuadros)-/.test(k)&&k!==BASE&&k!==CUADROS) await caches.delete(k);
  await self.clients.claim();
})()));
async function pagina(req){
  const c=await caches.open(BASE), corte=new AbortController(), t=setTimeout(()=>corte.abort(),4000);
  try{ const r=await fetch(req.url,{signal:corte.signal,cache:'no-cache'}); if(r.ok) await c.put('./',r.clone()); return r; }
  catch(x){ return (await c.match('./'))||Response.error(); } finally{ clearTimeout(t); }
}
let n=0;
async function cuadro(req,e){
  const c=await caches.open(CUADROS), g=await c.match(req.url); if(g) return g;
  const r=await fetch(req);
  if(r.ok&&r.type!=='opaque'){ const p=c.put(req.url,r.clone()).then(async()=>{ if(++n%40) return; const k=await c.keys(); await Promise.all(k.slice(0,Math.max(0,k.length-MAX_CUADROS)).map(x=>c.delete(x))); }).catch(()=>{}); e.waitUntil(p); }
  return r;
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET') return;
  if(e.request.mode==='navigate') return e.respondWith(pagina(e.request));
  if(u.hostname==='tile.openstreetmap.org'||u.hostname==='server.arcgisonline.com') return e.respondWith(cuadro(e.request,e));
  if(u.hostname==='cdn.jsdelivr.net'||u.hostname.startsWith('fonts.')) return e.respondWith(caches.open(BASE).then(c=>c.match(e.request.url)).then(r=>r||fetch(e.request)));
});
