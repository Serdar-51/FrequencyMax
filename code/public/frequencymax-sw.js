const cacheName = 'frequencymax-shell-v1'
const scope = self.registration.scope

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys
      .filter(key => key.startsWith('frequencymax-shell-') && key !== cacheName)
      .map(key => caches.delete(key)))),
    self.clients.claim(),
  ]))
})

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return

  if (request.mode === 'navigate' && url.pathname === new URL(scope).pathname) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(request)
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          await cache.put(scope, response.clone())
        }
        return response
      } catch {
        return (await cache.match(scope)) ?? new Response('FrequencyMax is offline.', { status: 503 })
      }
    })())
  } else if (url.href.startsWith(`${scope}assets/`) && ['script', 'style'].includes(request.destination)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    })())
  }
})
