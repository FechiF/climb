// ROUTE_SLUG=<slug> BASEMAP_BUILD=YYYYMMDD PMTILES_BIN=<path> pnpm payload run scripts/build-route-extracts.ts
import { execFileSync } from 'node:child_process'
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { bufferBounds, packBounds } from '../src/map/data/geometry'
import { loadRoutePack } from '../src/map/data/loadRoutePack'

const { ROUTE_SLUG: slug, BASEMAP_BUILD: build } = process.env
if (!slug || !/^\d{8}$/.test(build ?? '')) throw new Error('Set ROUTE_SLUG and BASEMAP_BUILD=YYYYMMDD')
const bin = process.env.PMTILES_BIN || 'pmtiles'
const basemapSource = `https://build.protomaps.com/${build}.pmtiles`
const terrainSource = process.env.TERRAIN_SOURCE || 'https://download.mapterhorn.com/planet.pmtiles'

const payload = await getPayload({ config })
// Admin command line only. Downloads of the result are access-checked.
const pack = await loadRoutePack(payload, slug, { overrideAccess: true })
const bounds = pack && packBounds(pack)
if (!pack || !bounds) throw new Error(`No route with coordinates for "${slug}"`)

const dir = path.join(process.env.MAP_EXTRACT_DIR || path.join('data', 'map-extracts'), pack.route.slug)
await mkdir(dir, { recursive: true })

async function extract(source: string, file: string, buffer: number, maxzoom: number) {
  const [[w, s], [e, n]] = bufferBounds(bounds!, buffer)
  const target = path.join(dir, file)
  execFileSync(bin, ['extract', source, `${target}.part`, `--bbox=${w},${s},${e},${n}`, `--maxzoom=${maxzoom}`], {
    stdio: 'inherit',
  })
  await rename(`${target}.part`, target)
  return (await stat(target)).size
}

const files: Record<string, number> = {
  'basemap.pmtiles': await extract(basemapSource, 'basemap.pmtiles', 0.05, 15),
  // Wider: contours need the neighbouring terrain tiles.
  'terrain.pmtiles': await extract(terrainSource, 'terrain.pmtiles', 0.2, 12),
}
// Only the route's tiles are fetched from the national file, not all of it.
try {
  files['hazards.pmtiles'] = await extract(
    process.env.HAZARD_SOURCE ||
      'https://huggingface.co/datasets/bettergovph/project-noah-hazard-maps/resolve/main/PMTiles/noah_hazard_maps.pmtiles',
    'hazards.pmtiles', 0.02, 14,
  )
} catch (error) {
  console.warn('Hazard extract failed; building without it.', (error as Error).message)
}
// Written last: its presence means both files are complete.
await writeFile(
  path.join(dir, 'manifest.json'),
  JSON.stringify({ slug: pack.route.slug, builtAt: new Date().toISOString(), bounds: bufferBounds(bounds, 0.05), files }, null, 2),
)
console.log(dir, Object.fromEntries(Object.entries(files).map(([k, v]) => [k, `${(v / 1e6).toFixed(1)} MB`])))
process.exit(0)
