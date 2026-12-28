"""Yayına hazırlar: python3 build.py <çıktı klasörü>. Sürüm numarasını dosya içeriklerinden üretir."""
import hashlib,json,os,shutil,sys
here=os.path.dirname(os.path.abspath(__file__));out=sys.argv[1]
F=['lists.js','api.js','app.js','butce.js','saglik.js','sync.js','app.css','fb/app.js','fb/auth.js','fb/firestore.js']
oku=lambda f:open(os.path.join(here,f),'rb').read()
IK=['ikon/180.png','ikon/192.png','ikon/512.png','ikon/maske.png']
v=hashlib.sha1(b''.join(oku(f) for f in F+IK)+open(__file__,'rb').read()).hexdigest()[:10]
# Telefonlar ana ekran simgesini ancak adresi değişince yeniler: adres, resmin içeriğinden gelir
ik=lambda n:f"ikon/{n}.png?v={hashlib.sha1(oku(f'ikon/{n}.png')).hexdigest()[:8]}"
os.makedirs(out,exist_ok=True)
ayni=os.path.realpath(here)==os.path.realpath(out)
if not ayni:
  for d in ('f','fb','ikon'): shutil.copytree(os.path.join(here,d),os.path.join(out,d),dirs_exist_ok=True)
  for f in F[:7]: shutil.copy(os.path.join(here,f),out)
S=''.join(f'<script src="{f}?v={v}"></script>' for f in ['fb/app.js','fb/auth.js','fb/firestore.js','lists.js','api.js','app.js','butce.js','saglik.js','sync.js'])
open(os.path.join(out,'index.html'),'w').write(f'''<!doctype html><html lang="tr" data-oda="ev"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><title>İkimiz</title><meta name="description" content="İkimizin ortak uygulaması"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#2a1f36"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="İkimiz"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="{ik(180)}"><link rel="icon" href="{ik(192)}"><link rel="stylesheet" href="app.css?v={v}">
<script>window.V="{v}";/* iPhone ana ekran simgesi davet kodunu taşısın diye manifest orada eklenmez */if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){{const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.append(l)}}</script></head>
<body><div id="tabs"></div><nav id="nav"></nav><div id="stack"></div><div id="gate"></div><div id="shade"></div><div id="sheet" role="dialog" aria-modal="true"></div><div id="toast" role="status"></div>
{S}</body></html>''')
json.dump({'v':v},open(os.path.join(out,'surum.json'),'w'))
json.dump({'name':'İkimiz','short_name':'İkimiz','lang':'tr','start_url':'./','scope':'./','id':'./','display':'standalone','background_color':'#93203f','theme_color':'#2a1f36','icons':[{'src':ik(192),'sizes':'192x192','type':'image/png'},{'src':ik(512),'sizes':'512x512','type':'image/png'},{'src':ik('maske'),'sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(os.path.join(out,'manifest.json'),'w'),ensure_ascii=False)
open(os.path.join(out,'sw.js'),'w').write('''/* uygulama dosyaları: önce internet, yoksa son kopya */
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('surum.json'))return;
const sabit=u.search.startsWith('?v=')||/\\/(f|ikon)\\//.test(u.pathname);
e.respondWith((async()=>{const c=await caches.open('kabuk1');if(sabit){const h=await c.match(e.request);if(h)return h}
try{const r=await fetch(e.request);if(r.ok){if(sabit&&u.search)for(const k of await c.keys())if(new URL(k.url).pathname===u.pathname)await c.delete(k);c.put(e.request,r.clone())}return r}catch(x){const h=await c.match(e.request,{ignoreSearch:true});if(h)return h;throw x}})())});
''')
open(os.path.join(out,'.nojekyll'),'w').close()
print(v)
