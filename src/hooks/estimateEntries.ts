import type { CollectionBeforeChangeHook } from 'payload'
import { estimateLeg, passes } from '../lib/estimate/estimate'
import { loadRouteContext } from '../lib/estimate/routeContext'
import { relationId, type ItineraryEntry } from '../lib/stops/itinerary'

/** Fills the trail time of "arrive" entries from the previous waypoint on the route. */
export const estimateEntries: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const entries = data.entries as ItineraryEntry[] | undefined
  const routeId = relationId(data.route ?? originalDoc?.route)
  if (!entries?.length || !routeId || !req.user) return data

  const loaded = await loadRouteContext(req, routeId)
  const at = new Map(loaded?.waypoints.map((w) => [w.id, w.location]))
  let cursor = 0

  data.entries = entries.map((entry) => {
    let travelMin: number | null = null
    const place = at.get(relationId(entry.waypoint) ?? 0)
    if (loaded && place) {
      const { line, matchDistanceM } = loaded.context
      const index = passes(line.points, place, matchDistanceM).find((i) => i >= cursor)
      if (index !== undefined) {
        if (entry.kind === 'arrive' && index > cursor) {
          travelMin = estimateLeg(loaded.context, cursor, index).minutes
        }
        cursor = index
      }
    }
    return { ...entry, estimate: { travelMin } }
  })
  return data
}
