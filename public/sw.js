const CACHE_NAME = 'hre-pwa-static-v2'
const CACHE_PREFIX = 'hre-pwa-'
const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
]
const BYPASS_PATH = /^\/(?:api(?:\/|$)|auth(?:\/|$)|oauth(?:\/|$)|session(?:\/|$)|uploads(?:\/|$))/i

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    request.headers.has('authorization') ||
    BYPASS_PATH.test(url.pathname)
  ) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME)
        const appShell = await cache.match('/')
        if (appShell) return appShell
        throw new Error('The app shell is not available offline.')
      })
    )
    return
  }

  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.json'

  if (!isStaticAsset) return

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request)
      if (cachedResponse) return cachedResponse

      const response = await fetch(request)
      const cacheControl = response.headers.get('cache-control') || ''
      if (
        response.ok &&
        response.type === 'basic' &&
        !/\b(?:no-store|private)\b/i.test(cacheControl)
      ) {
        await cache.put(request, response.clone())
      }

      return response
    })
  )
})
