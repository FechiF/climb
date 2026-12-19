import { APIError, type CollectionBeforeValidateHook } from 'payload'
import { canSeePlanned, hasPosition } from '../access'

/**
 * - Only the UPM geographer can change a route that is planned or not viable,
 *   or mark any route not viable.
 * - Only people who can see planned routes can set a route to planned.
 * Scripts without a user (seeding, migration) are not limited.
 */
export const guardRouteStatus: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  const before = originalDoc?.routeStatus
  const after = data?.routeStatus !== undefined ? data.routeStatus : before
  if (!req.user || after === before || hasPosition(req.user, 'geographer')) return data

  if (before === 'planned' || before === 'not-viable' || after === 'not-viable') {
    throw new APIError('Only the UPM geographer can make this status change.', 403, null, true)
  }
  if (after === 'planned' && !canSeePlanned(req.user)) {
    throw new APIError('Only the explo team or EB can set a route to planned.', 403, null, true)
  }
  return data
}
