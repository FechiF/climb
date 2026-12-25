import { APIError, type Endpoint } from 'payload'
import { estimateLeg, findNext, passes } from '../lib/estimate/estimate'
import { loadRouteContext } from '../lib/estimate/routeContext'

const fail = (message: string, status: number) => Response.json({ error: message }, { status })

/**
 * GET /api/routes/:id/next?lng=&lat=&afterKm=
 * Without lng/lat, estimates from the route start. `afterKm` (distance already walked)
 * tells the way out from the way back where both pass the same place.
 */
export const nextWaypoint: Endpoint = {
  path: '/:id/next',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return fail('Sign in first.', 401)
    const id = Number(req.routeParams?.id)
    const { lng, lat, afterKm } = req.query as Record<string, string | undefined>
    const at: [number, number] | null =
      lng === undefined && lat === undefined ? null : [Number(lng), Number(lat)]
    if (!Number.isInteger(id) || (at && !at.every(Number.isFinite))) {
      return fail('Invalid route or position.', 400)
    }
    const after = Number(afterKm ?? 0) * 1000
    if (!Number.isFinite(after)) return fail('Invalid afterKm.', 400)

    let loaded
    try {
      loaded = await loadRouteContext(req, id)
    } catch (error) {
      if (error instanceof APIError) return fail('Route not found.', 404)
      throw error
    }
    if (!loaded) return fail('This route has no processed GPX track.', 422)
    const { context, waypoints } = loaded

    let from = 0
    if (at) {
      const found = passes(context.line.points, at, context.matchDistanceM)
      const index = found.find((i) => context.line.distanceM[i] >= after)
      if (index === undefined) return fail('This position is not on the route ahead.', 422)
      from = index
    }
    const next = findNext(context, from, waypoints)
    if (!next) return Response.json({ next: null })
    const { place, index } = next
    return Response.json({
      next: { uuid: place.uuid, name: place.name, type: place.type },
      estimate: estimateLeg(context, from, index),
    })
  },
}
