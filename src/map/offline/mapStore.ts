import { filesIn, mapManifestSchema, type LocalMaps, type MapManifest } from './mapManifest'

const CACHE = 'climb-maps-v1'
const base = (slug: string) => `/offline/map/${encodeURIComponent(slug)}`
const manifestKey = (slug: string) => `${base(slug)}/manifest.json`
// The build time is part of the key, so an update never overwrites the copy in use.
const fileKey = (m: MapManifest, file: string) => `${base(m.slug)}/${file}?built=${encodeURIComponent(m.builtAt)}`

export const totalBytes = (m: MapManifest) => filesIn(m).reduce((sum, f) => sum + (m.files[f] ?? 0), 0)

/** Returns null when no map has been built for the route. The manifest is written last. */
export async function downloadMaps(
  slug: string,
  onProgress: (text: string) => void = () => {},
): Promise<MapManifest | null> {
  const response = await fetch(manifestKey(slug), { cache: 'no-store' })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Map server error ${response.status}`)
  const manifest = mapManifestSchema.parse(await response.json())

  const size = `${(totalBytes(manifest) / 1e6).toFixed(1)} MB`
  const estimate = await navigator.storage?.estimate?.()
  if (estimate?.quota && estimate.quota - (estimate.usage ?? 0) < totalBytes(manifest) * 1.2) {
    throw new Error(`Not enough storage for the map (${size}).`)
  }

  const cache = await caches.open(CACHE)
  for (const [i, file] of filesIn(manifest).entries()) {
    const key = fileKey(manifest, file)
    const saved = await cache.match(key)
    if (saved && (await saved.blob()).size === manifest.files[file]) continue
    onProgress(`Downloading map ${i + 1} of ${filesIn(manifest).length} (${size} in total)…`)
    const download = await fetch(`${base(slug)}/${file}`, { cache: 'no-store' })
    if (!download.ok) throw new Error(`Map download failed (${download.status})`)
    const blob = await download.blob()
    if (blob.size !== manifest.files[file]) throw new Error(`Map download was incomplete (${file}).`)
    await cache.put(key, new Response(blob))
  }
  await cache.put(manifestKey(slug), new Response(JSON.stringify(manifest)))

  const current = new Set(filesIn(manifest).map((f) => fileKey(manifest, f)))
  for (const request of await cache.keys()) {
    const url = new URL(request.url)
    if (url.pathname.startsWith(`${base(slug)}/`) && url.search && !current.has(url.pathname + url.search)) {
      await cache.delete(request)
    }
  }
  return manifest
}

/** The saved map, only if every file is present and complete. */
export async function openMaps(slug: string): Promise<LocalMaps | null> {
  const cache = await caches.open(CACHE)
  const stored = await cache.match(manifestKey(slug))
  if (!stored) return null
  const parsed = mapManifestSchema.safeParse(await stored.json())
  if (!parsed.success) return null
  const manifest = parsed.data

  const key = `${slug}-${Date.parse(manifest.builtAt) || 0}`
  const files: File[] = []
  for (const file of filesIn(manifest)) {
    const hit = await cache.match(fileKey(manifest, file))
    const blob = await hit?.blob()
    if (!blob || blob.size !== manifest.files[file]) return null
    files.push(new File([blob], `climb-${key}-${file}`))
  }
  return { key, basemap: files[0], terrain: files[1], hazards: files[2], bounds: manifest.bounds }
}

export async function removeMaps(slug: string) {
  const cache = await caches.open(CACHE)
  for (const request of await cache.keys()) {
    if (new URL(request.url).pathname.startsWith(`${base(slug)}/`)) await cache.delete(request)
  }
}
