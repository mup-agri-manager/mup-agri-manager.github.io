// Farm Management : notifications sur le téléphone ou l'ordinateur, même quand l'appli est fermée.
// Reçoit les messages de la fonction fm-push (Supabase), les affiche, et « Voir » ouvre la bonne page de l'appli.
'use strict';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function lienComplet(lien) {
  try {
    return new URL(lien || './', self.registration.scope).href;
  } catch (_) {
    return self.registration.scope;
  }
}

self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { titre: 'Farm Management', corps: e.data ? e.data.text() : '' };
  }
  const urgent = !!d.urgent;
  const options = {
    body: d.corps || '',
    icon: 'icons/Icon-192.png',
    badge: 'icons/badge-72.png',
    tag: d.etiquette || undefined,
    renotify: !!d.etiquette,
    requireInteraction: urgent,
    vibrate: urgent ? [600, 300, 600, 300, 600, 300, 600, 300, 600] : [200, 100, 200],
    timestamp: Date.now(),
    data: { lien: lienComplet(d.lien) },
    actions: [{ action: 'voir', title: 'Voir' }],
  };
  e.waitUntil((async () => {
    // L'appli est ouverte et regardée : elle affiche elle-même sa bannière (pas de doublon).
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (fenetres.some((f) => f.visibilityState === 'visible' && f.focused)) return;
    await self.registration.showNotification(d.titre || 'Farm Management', options);
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const lien = (e.notification.data && e.notification.data.lien) || self.registration.scope;
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const ouverte = fenetres.find((f) => f.url.startsWith(self.registration.scope));
    if (ouverte) {
      await ouverte.focus();
      ouverte.postMessage({ fm: 'ouvrir', lien });
      return;
    }
    await self.clients.openWindow(lien);
  })());
});
