const V='ls-v50';
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(['./','index.html','app.css?v=50','coach.css?v=50','app.js?v=50','app2.js?v=50','voice.js?v=50','app3.js?v=50','app4.js?v=50','app5.js?v=50','place.js?v=50','coach.js?v=50','cloze.js?v=50','av.js?v=50','goals.json?v=50','content.json?v=50','content2.json?v=50','content3.json?v=50','glossary.json?v=50','glossary2.json?v=50','glossary3.json?v=50','stories.json?v=50','manifest.json','icon.svg','icon-180.png']).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='ls-tts').map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.searchParams.get('a')==='tts'){e.respondWith(caches.open('ls-tts').then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
  if(u.pathname.endsWith('api.php'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cl=r.clone();caches.open(V).then(c=>c.put(e.request,cl))}return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('LondonSpeak',{body:'Õpetaja ootab sind. 5 minutit inglise keelt?',icon:'icon-192.png',badge:'icon-192.png',tag:'ls-daily'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
