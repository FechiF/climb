import type { CollectionBeforeChangeHook } from 'payload'
import { metresBetween } from '../collections/gpx/summary'

/** An end this close to the jump-off is treated as the same place. */
const SAME_PLACE_M = 200

const hasPoint = (p: unknown): p is [number, number] =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number')

/**
 * Fills blank jump-off / exit points and route metrics from the GPX. Existing values
 * are replaced only when the editor ticks the matching box.
 * A blank exit means "same as the jump-off".
 */
export const fillFromGpx: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const routeType = data.routeType !== undefined ? data.routeType : originalDoc?.routeType
  const outAndBack = routeType === 'out-and-back'

  // Don't keep hidden exit data that could drive permits or fees.
  if (outAndBack) {
    data.exit = { name: null, point: null, coverage: [], coverageSummary: null }
  }

  const gpxRef = data.gpx !== undefined ? data.gpx : originalDoc?.gpx
  const gpxId = gpxRef && typeof gpxRef === 'object' ? gpxRef.id : gpxRef
  if (!gpxId) return data

  const jumpoff = { ...originalDoc?.jumpoff, ...data.jumpoff }
  const exit = { ...originalDoc?.exit, ...data.exit }
  // An unset route type might be out-and-back, so the exit waits until it is chosen.
  const replacePoints = data.updatePointsFromGpx === true
  const needsJumpoff = replacePoints || !hasPoint(jumpoff.point)
  const needsExit = Boolean(routeType) && !outAndBack && (replacePoints || !hasPoint(exit.point))
  const metrics = { ...originalDoc?.metrics, ...data.metrics }
  const needsMetrics = data.updateMetricsFromGpx === true || metrics.distanceKm == null
  if (!needsJumpoff && !needsExit && !needsMetrics) return data

  const track = await req.payload.findByID({ collection: 'gpx-files', id: gpxId, depth: 0, req })

  if (needsJumpoff && hasPoint(track.startPoint)) {
    jumpoff.point = track.startPoint
    data.jumpoff = jumpoff
  }
  if (needsExit && hasPoint(track.endPoint) && hasPoint(jumpoff.point)) {
    const apart = metresBetween(jumpoff.point, track.endPoint) > SAME_PLACE_M
    if (apart || replacePoints) data.exit = { ...exit, point: apart ? track.endPoint : null }
  }
  if (needsMetrics && track.metrics?.distanceKm != null) {
    data.metrics = { ...track.metrics, sourceGpx: gpxId }
  }
  return data
}
