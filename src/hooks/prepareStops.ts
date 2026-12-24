import { APIError, type CollectionBeforeChangeHook } from 'payload'
import {
  assignStopIds,
  entriesError,
  relationId,
  stopsError,
  type ItineraryEntry,
  type ItineraryStop,
} from '../lib/stops/itinerary'

/** Validates entries and stops, and copies each linked waypoint's UUID onto its row. */
export const prepareStops: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  const entries = data.entries as ItineraryEntry[] | undefined
  const stops = data.stops as ItineraryStop[] | undefined
  const error = entriesError(entries ?? []) ?? stopsError(stops ?? [])
  if (error) throw new APIError(error, 400, null, true)

  const used = [...(entries ?? []), ...(stops ?? [])]
    .map((row) => relationId(row.waypoint))
    .filter((id): id is number => id !== null)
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

  if (entries) {
    data.entries = entries.map((entry) => ({
      ...entry,
      waypointUuid: uuids.get(relationId(entry.waypoint) ?? 0) ?? null,
    }))
  }
  // On duplicate, originalDoc is the source document, so ignore it on create.
  const previous: ItineraryStop[] = operation === 'update' ? (originalDoc?.stops ?? []) : []
  if (stops) data.stops = assignStopIds(stops, previous, uuids)
  return data
}
