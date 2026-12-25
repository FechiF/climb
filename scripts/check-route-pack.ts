// ROUTE_SLUG=<slug> pnpm payload run scripts/check-route-pack.ts
import { getPayload } from 'payload'
import config from '@payload-config'
import { packBounds } from '../src/map/data/geometry'
import { loadRoutePack } from '../src/map/data/loadRoutePack'

const slug = process.env.ROUTE_SLUG
if (!slug) throw new Error('Set ROUTE_SLUG')

const payload = await getPayload({ config })
// Admin command line only, so access control is skipped.
const pack = await loadRoutePack(payload, slug, { overrideAccess: true })
if (!pack) throw new Error(`No route with slug "${slug}"`)

const distance = pack.track?.profile.distanceM
console.log({
  route: pack.route.name,
  trackKind: pack.trackKind,
  points: distance?.length ?? 0,
  lengthKm: distance ? distance[distance.length - 1] / 1000 : null,
  hasElevation: Boolean(pack.track?.profile.elevationM),
  waypoints: pack.waypoints.length,
  sizeKB: Math.round(JSON.stringify(pack).length / 1024),
})

const bounds = packBounds(pack)
if (bounds) {
  const [[w, s], [e, n]] = bounds
  const pad = 0.05 // degrees, about 5 km
  const bbox = [w - pad, s - pad, e + pad, n + pad].map((v) => v.toFixed(3)).join(',')
  console.log(
    `\npmtiles extract https://build.protomaps.com/20262412.pmtiles public/basemap/pilot.pmtiles --bbox=${bbox}`,
  )
}
process.exit(0)
