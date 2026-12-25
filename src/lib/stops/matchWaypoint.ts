// lib/stops/matchWaypoint.ts
import { metresBetween } from '../../collections/gpx/summary'

export type MatchableWaypoint = {
  id: number
  uuid: string
  type: string
  /** [lng, lat], as Payload stores points */
  location: [number, number]
}

export type Candidate = { waypoint: MatchableWaypoint; distanceM: number }

export type WaypointMatch =
  | { status: 'matched'; candidates: [Candidate]; alsoNearby: Candidate[] }
  | { status: 'ambiguous'; candidates: Candidate[] }
  | { status: 'unmatched'; candidates: [] }

/** Which type wins when several waypoints are in range. */
const PRIORITY = ['summit', 'water', 'campsite']
const CAMP_PRIORITY = ['campsite', 'summit', 'water']

/**
 * Matches the only waypoint in range, or the only one of the highest-priority type. "Matched" is inferred from
 * distance, not confirmed by a person. Pass only waypoints the user is allowed to see.
 */
export function matchWaypoint(
  at: { lng: number; lat: number },
  waypoints: MatchableWaypoint[],
  maxDistanceM: number,
  isCampLength = false,
): WaypointMatch {
  if (!(maxDistanceM > 0)) throw new RangeError('maxDistanceM must be above zero.')
  const candidates = waypoints
    .map((waypoint) => ({
      waypoint,
      distanceM: Math.round(metresBetween([at.lng, at.lat], waypoint.location)),
    }))
    .filter((c) => c.distanceM <= maxDistanceM)
    .sort((a, b) => a.distanceM - b.distanceM || a.waypoint.uuid.localeCompare(b.waypoint.uuid))

  if (!candidates.length) return { status: 'unmatched', candidates: [] }
  const matched = (chosen: Candidate): WaypointMatch => ({
    status: 'matched',
    candidates: [chosen],
    alsoNearby: candidates.filter((c) => c !== chosen),
  })
  if (candidates.length === 1) return matched(candidates[0])
  for (const type of isCampLength ? CAMP_PRIORITY : PRIORITY) {
    const ofType = candidates.filter((c) => c.waypoint.type === type)
    if (ofType.length === 1) return matched(ofType[0])
    if (ofType.length) break
  }
  return { status: 'ambiguous', candidates }
}
