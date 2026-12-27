// Nur für Mitteilungen, speichert nichts zwischen
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// iOS verlangt, dass jeder Push sichtbar wird, sonst meldet es das Gerät ab
self.addEventListener('push',e=>{
  let m={}; try{m=e.data.json()}catch(x){}
  const icon=m.url==='./bar.html'?'icon-bar-192.png':'icon-192.png';
  e.waitUntil(self.registration.showNotification(m.title||'Hausbar',{body:m.body||'',icon,tag:m.tag,data:{url:m.url}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=e.notification.data?.url, page=u=>new URL(u,self.registration.scope).pathname.replace(/(index)?(\.html)?$/,'');
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>
    url?(l.find(c=>page(c.url)===page(url))?.focus()??clients.openWindow(url)):l[0]?.focus()));
});
