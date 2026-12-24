import { APIError, type CollectionBeforeValidateHook } from 'payload'
import { canSeePlanned } from '../access'
import { findHiddenRoutes, readWaypoints } from '../access/routes'
import { relationId } from '../lib/stops/itinerary'

const deny = () => {
  throw new APIError('You cannot use a hidden route or waypoint.', 403, null, true)
}

/**
 * Stops someone attaching a route or waypoint they cannot see.
 * Scripts without a user (seeding, migration) are not limited.
 */
export const guardItinerary: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  const route = relationId(data?.route !== undefined ? data.route : originalDoc?.route)
  if (!route) throw new APIError('An itinerary needs a route.', 400, null, true)
  if (!req.user) return data

  if (!canSeePlanned(req.user)) {
    const hidden = await findHiddenRoutes(req)
    if (hidden.some((r) => r.id === route)) deny()
  }

  const rows: { waypoint?: unknown }[] = [
    ...(data?.entries ?? originalDoc?.entries ?? []),
    ...(data?.stops ?? originalDoc?.stops ?? []),
  ]
  const used = [...new Set(rows.map((row) => relationId(row.waypoint)).filter(Boolean))]
  if (!used.length) return data

  const access = await readWaypoints({ req })
  if (access === false) deny()
  if (access && access !== true) {
    const { docs } = await req.payload.find({
      collection: 'waypoints',
      where: { and: [{ id: { in: used } }, access] },
      depth: 0,
      pagination: false,
      req,
    })
    if (docs.length < used.length) deny()
  }
  return data
}
