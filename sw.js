/* uygulama dosyaları: önce internet, yoksa son kopya */
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('surum.json'))return;
const sabit=u.search.startsWith('?v=')||/\/(f|ikon)\//.test(u.pathname);
e.respondWith((async()=>{const c=await caches.open('kabuk1');if(sabit){const h=await c.match(e.request);if(h)return h}
try{const r=await fetch(e.request);if(r.ok){if(sabit&&u.search)for(const k of await c.keys())if(new URL(k.url).pathname===u.pathname)await c.delete(k);c.put(e.request,r.clone())}return r}catch(x){const h=await c.match(e.request,{ignoreSearch:true});if(h)return h;throw x}})())});
