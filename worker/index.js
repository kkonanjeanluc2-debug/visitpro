// Service Worker custom — VisitPro

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

// Quand ce nouveau SW s'active, recharger toutes les pages /display/ ouvertes
// Cela garantit que l'écran d'affichage tourne toujours sur le dernier code déployé.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/display/')) {
          client.navigate(client.url)
        }
      }
    })
  )
})

// Bypass total du cache Workbox pour les pages /display/ et l'API /api/display/
// Workbox NetworkOnly échoue avec "no-response" sur les requêtes mode:navigate,
// ce qui bloque tout rechargement de l'écran. On court-circuite Workbox ici.
self.addEventListener('fetch', (event) => {
  const url = event.request.url

  // Pages HTML /display/* (navigations F5, window.location.reload, client.navigate)
  // → stopImmediatePropagation empêche Workbox de gérer
  // → ne pas appeler respondWith laisse le navigateur aller au réseau directement
  if (url.includes('/display/') && !url.includes('/api/display/')) {
    event.stopImmediatePropagation()
    return
  }

  // Requêtes API /api/display/* — toujours réseau, jamais cache
  if (url.includes('/api/display/')) {
    event.stopImmediatePropagation()
    event.respondWith(
      fetch(event.request.clone()).catch(() => new Response('{}', { status: 503 }))
    )
  }
})

// ── Réception d'une notification push ────────────────────────────────────────

// Fenêtres de l'application (hors écran d'affichage public /display/)
function fenetresApp(clientList) {
  return clientList.filter((c) => {
    try { return new URL(c.url).origin === self.location.origin && !c.url.includes('/display/') }
    catch { return false }
  })
}

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = {} }

  const nomVisiteur = data.nomVisiteur || ''
  const motif       = data.motif       || ''
  const title       = data.title       || (nomVisiteur ? 'Visiteur : ' + nomVisiteur : 'VisitPro')
  const body        = data.body        || (motif ? 'Motif : ' + motif : 'Nouvelle notification')
  const tag         = 'visite-' + (data.visiteId || Date.now())

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Application ouverte (même en arrière-plan) → annonce vocale dans la page
      for (const client of fenetresApp(clientList)) {
        client.postMessage({ type: 'SPEAK_VISITOR', nomVisiteur, motif })
      }

      // Notification système toujours affichée, avec son, jusqu'à ce que
      // l'utilisateur la voie : c'est le seul signal quand l'app est fermée
      // ou que l'onglet est en arrière-plan.
      return self.registration.showNotification(title, {
        body,
        icon:               '/icons/icon-192x192.png',
        badge:              '/icons/icon-72x72.png',
        tag,
        renotify:           true,
        silent:             false,
        requireInteraction: true,
        vibrate:            [300, 150, 300, 150, 600],
        data: { nomVisiteur, motif, visiteId: data.visiteId || '', url: data.url || '/dashboard' },
      })
    })
  )
})

// ── Clic sur la notification ──────────────────────────────────────────────────

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const notifData   = event.notification.data || {}
  const nomVisiteur = notifData.nomVisiteur || ''
  const motif       = notifData.motif       || ''

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Une fenêtre de l'app est ouverte → la mettre au premier plan
      const fenetres = fenetresApp(clientList)
      const cible = fenetres.find((c) => c.url.includes('/dashboard')) || fenetres[0]
      if (cible) {
        return cible.focus()
      }
      // App fermée → ouvrir le tableau de bord avec lecture vocale
      const qs = new URLSearchParams({ speak: '1', nom: nomVisiteur, motif }).toString()
      return clients.openWindow((notifData.url || '/dashboard') + '?' + qs)
    })
  )
})
