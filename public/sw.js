/* Serves the saved offline page. It never stores API responses or route packs. */
const CACHE = 'climb-shell-v1' // must match src/map/offline/shell.ts

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

function strategy(method, mode, url, origin) {
  if (method !== 'GET' || url.origin !== origin) return null
  const path = url.pathname
  if (path === '/offline' && mode === 'navigate') {
    return url.searchParams.has('save') ? 'network-first' : 'cache-first'
  }
  if (path.startsWith('/_next/static/') || path === '/manifest.webmanifest' || path.startsWith('/icons/') || path.startsWith('/map-assets/')) {
    return 'cache-first'
  }
  if (mode === 'navigate' && !/^\/(admin|api)(\/|$)/.test(path)) return 'fallback'
  return null
}

const cached = async (key) => (await caches.open(CACHE)).match(key, { ignoreVary: true })

async function respond(how, request, url) {
  // One cached page serves every query string.
  const key = url.pathname === '/offline' ? '/offline' : request
  if (how === 'cache-first') return (await cached(key)) || fetch(request)
  if (how === 'network-first') {
    try {
      return await fetch(request)
    } catch (error) {
      const hit = await cached(key)
      if (hit) return hit
      throw error
    }
  }
  try {
    return await fetch(request)
  } catch (error) {
    if (!(await cached('/offline'))) throw error
    const slug = url.pathname.match(/^\/routes\/([^/]+)\/?$/)?.[1]
    return Response.redirect(slug ? `/offline?route=${slug}` : '/offline', 302)
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  const how = strategy(request.method, request.mode, url, self.location.origin)
  if (how) event.respondWith(respond(how, request, url))
})
