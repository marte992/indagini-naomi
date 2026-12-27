/* Fa funzionare il gioco come app, anche senza internet.
   Con internet si usa sempre l'ultima versione pubblicata: non serve cambiare nulla qui a ogni aggiornamento.
   - pagina: dalla rete; se non risponde, dalla copia salvata
   - file pesanti: si chiede al sito solo se sono cambiati; se no, dalla copia salvata
   - caratteri di Google: dalla copia salvata */
const C='naomi-1',FONT=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('naomi-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
const get=(u,o,ms)=>{const a=new AbortController(),t=ms&&setTimeout(()=>a.abort(),ms);return fetch(u,{...o,signal:a.signal}).finally(()=>clearTimeout(t))};
const sig=r=>(r.headers.get('etag')||'').replace(/^W\//,'').replace(/-(gzip|br)"$/,'"')||r.headers.get('last-modified')||'';
const put=(e,k,r)=>{const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(k,c)).catch(()=>{}));return r};
async function page(e,k,old){try{const r=await get(k,{cache:'no-cache'},old?5000:0);if(r.ok)return put(e,k,r);return old||r}catch(x){if(old)return old;throw x}}
async function file(e,k,old){
  if(old){try{const h=await get(k,{method:'HEAD',cache:'no-store'},3000);if(!h.ok||!sig(h)||sig(h)===sig(old))return old}catch(x){return old}}
  try{const r=await fetch(k,{cache:'no-cache'});if(r.status===200)return put(e,k,r);return old||r}catch(x){if(old)return old;throw x}}
async function font(e,k,old){if(old)return old;const r=await fetch(k,{mode:'cors',credentials:'omit'});return r.ok?put(e,k,r):r}
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||q.headers.has('range'))return;
  if(FONT.test(q.url)){e.respondWith(caches.match(q.url).then(o=>font(e,q.url,o)));return}
  if(u.origin!==location.origin)return;
  const nav=q.mode==='navigate',p=u.pathname==='/index.html'?'/':u.pathname;if(nav&&p!=='/')return;
  const k=u.origin+p;e.respondWith(caches.match(k).then(o=>p==='/'?page(e,k,o):file(e,k,o)))});
