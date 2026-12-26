import type { PayloadRequest, Where } from 'payload'
import { hasRole } from '../../access'
import { resolveStopRules } from '../stops/rules'
import { resolveHikingTime } from './hikingTime'
import type { RouteContext, RouteLine } from './estimate'
import type { Timing } from './timing'

export type RouteWaypoint = {
  id: number
  uuid: string
  name: string
  type: string
  location: [number, number]
}

/**
 * Loads what an estimate needs, as the current user. Throws if the route is not visible.
 * Returns null if the route has no processed GPX.
 * Climb history is used in aggregate, even from files the user cannot download.
 */
export async function loadRouteContext(req: PayloadRequest, routeId: number) {
  const access = { overrideAccess: false, user: req.user, depth: 0, req } as const
  const route: any = await req.payload.findByID({ collection: 'routes', id: routeId, ...access })
  const gpxId = typeof route.gpx === 'object' ? route.gpx?.id : route.gpx
  if (!gpxId) return null

  const file: any = await req.payload.findByID({ collection: 'gpx-files', id: gpxId, depth: 0, req })
  if (!file.track || !file.profile) return null
  const line: RouteLine = {
    points: file.track.coordinates.flat().map((c: number[]) => [c[0], c[1]] as [number, number]),
    distanceM: file.profile.distanceM,
    elevationM: file.profile.elevationM,
    gainM: file.profile.gainM,
  }

  const settings: any = await req.payload.findGlobal({ slug: 'stop-rules', req })
  const rules = resolveStopRules(settings)

  const hiking = resolveHikingTime(
    (await req.payload.findGlobal({ slug: 'hiking-time-estimate', req })) as any,
  )

  const and: Where[] = [
    { kind: { equals: 'recorded' } },
    { or: [{ route: { equals: routeId } }, { id: { equals: gpxId } }] },
  ]
  if (!hasRole(req.user, 'admin', 'editor')) and.push({ restricted: { not_equals: true } })
  const history = await req.payload.find({
    collection: 'gpx-files',
    where: { and },
    depth: 0,
    pagination: false,
    req,
  })

  const found = await req.payload.find({
    collection: 'waypoints',
    where: { routes: { in: [routeId] } },
    pagination: false,
    ...access,
  })

  const context: RouteContext = {
    line,
    tracks: history.docs.flatMap((d: any) => {
      const timing = d.timing as Timing | null
      return timing ? [timing.line] : []
    }),
    formula: hiking.estimateFormula,
    paceFactor: hiking.paceFactor,
    matchDistanceM: rules.matchDistanceM,
  }
  return { context, rules, waypoints: found.docs as unknown as RouteWaypoint[] }
}
