// Nur für Mitteilungen, speichert nichts zwischen
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(l=>l[0]?.focus()));
});
