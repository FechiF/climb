import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { assignStopIds, relationId, stopsError, type ItineraryStop } from '../lib/stops/itinerary'

export const prepareStops: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (!data.stops) return data
  const stops = data.stops as ItineraryStop[]
  const error = stopsError(stops)
  if (error) throw new APIError(error, 400, null, true)

  const used = stops.map((s) => relationId(s.waypoint)).filter((id): id is number => id !== null)
  const uuids = new Map<number, string>()
  if (used.length) {
    const { docs } = await req.payload.find({
      collection: 'waypoints',
      where: { id: { in: used } },
      depth: 0,
      pagination: false,
      draft: true,
      req,
    })
    for (const w of docs as { id: number; uuid?: string | null }[]) {
      if (w.uuid) uuids.set(w.id, w.uuid)
    }
  }

  // On duplicate, originalDoc is the source document, so ignore it on create.
  const previous: ItineraryStop[] = operation === 'update' ? (originalDoc?.stops ?? []) : []
  data.stops = assignStopIds(stops, previous, uuids)
  return data
}
