import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { loadRouteContext } from '../lib/estimate/routeContext'
import type { Timing } from '../lib/estimate/timing'
import { describeStops, toItineraryStops } from '../lib/stops/analyzeTrack'
import { relationId, type ItineraryStop } from '../lib/stops/itinerary'

const fail = (message: string) => {
  throw new APIError(message, 400, null, true)
}
const key = (s: ItineraryStop) => `${s.actual?.arrivalDay} ${s.actual?.arrivalTime}`

/** Replaces recorded stops, only when the editor ticks the box. */
export const fillStopsFromGpx: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const tick = data.fillStopsFromGpx === true
  data.fillStopsFromGpx = false
  if (!tick) return data

  const routeId = relationId(data.route ?? originalDoc?.route)
  const gpxId = relationId(data.gpx ?? originalDoc?.gpx)
  if (!routeId || !gpxId) return fail('Choose a route and a recorded GPX file first.')

  const file: any = await req.payload.findByID({
    collection: 'gpx-files',
    id: gpxId,
    depth: 0,
    overrideAccess: !req.user,
    user: req.user,
    req,
  })
  if (relationId(file.route) !== routeId) return fail('That GPX file belongs to another route.')
  const timing = file.timing as Timing | null
  if (file.kind !== 'recorded' || !timing) {
    return fail('That file has no stop timing. Use a recorded GPX and upload it again.')
  }

  const loaded = await loadRouteContext(req, routeId)
  if (!loaded) return fail('The route needs a processed GPX track first.')
  const stops = toItineraryStops(
    describeStops(timing.stops, {
      waypoints: loaded.waypoints,
      matchDistanceM: loaded.rules.matchDistanceM,
      objective: file.objective,
      rules: loaded.rules,
    }),
  )

  // Keep the IDs of stops that start at the same day and time.
  const before = new Map<string, ItineraryStop>(
    (originalDoc?.stops ?? []).map((s: ItineraryStop) => [key(s), s]),
  )
  data.stops = stops.map((stop) => {
    const old = before.get(key(stop))
    return old
      ? { ...stop, id: old.id, actual: { ...stop.actual, uuid: old.actual?.uuid } }
      : stop
  })
  return data
}
