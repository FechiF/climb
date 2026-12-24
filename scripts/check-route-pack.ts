// ROUTE_SLUG=<slug> pnpm payload run scripts/check-route-pack.ts
import { getPayload } from 'payload'
import config from '@payload-config'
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
process.exit(0)
