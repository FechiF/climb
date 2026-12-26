/** Must match public/sw.js */
export const SHELL_CACHE = 'climb-shell-v1'
export const SHELL_PATH = '/offline'
const STATIC_FILES = ['/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']

/** Every build file this page has used so far. Call after the map and chart have rendered. */
export function collectShellUrls(extra: string[] = []): string[] {
  const candidates = [
    ...performance.getEntriesByType('resource').map((e) => e.name),
    ...Array.from(document.querySelectorAll('script[src]'), (s) => (s as HTMLScriptElement).src),
    ...Array.from(document.querySelectorAll('link[href]'), (l) => (l as HTMLLinkElement).href),
    ...extra,
  ]
  const urls = candidates
    .map((u) => new URL(u, location.href))
    .filter((u) => u.origin === location.origin && u.pathname.startsWith('/_next/static/'))
    .map((u) => u.pathname + u.search)
  return [...new Set([...urls, ...STATIC_FILES])]
}

/** Assets first, page last, so a cached page never points at files that are missing. */
export async function cacheShell(urls: string[]): Promise<string[]> {
  const page = await fetch(SHELL_PATH, { cache: 'reload' })
  if (!page.ok || page.redirected) throw new Error(`Offline page returned ${page.status}`)
  const html = await page.clone().text()
  const inPage = html.match(/\/_next\/static\/[^"'\\\s)<>]+?\.(?:m?js|css|woff2)/g) ?? []
  const all = [...new Set([...urls, ...inPage])]

  // Fonts and icons the offline basemap needs.
  const assets = await fetch('/map-assets/index.json', { cache: 'reload' })
  if (assets.ok) all.push('/map-assets/index.json', ...((await assets.json()) as string[]))

  const cache = await caches.open(SHELL_CACHE)
  await cache.addAll(all)
  await cache.put(SHELL_PATH, page)
  return all
}

export async function registerWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('This browser cannot save offline here. Use HTTPS, not a plain IP address.')
  }
  await navigator.serviceWorker.register('/sw.js')
  return navigator.serviceWorker.ready
}
