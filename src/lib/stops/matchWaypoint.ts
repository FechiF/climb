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
  | { status: 'matched'; candidates: [Candidate] }
  | { status: 'ambiguous'; candidates: Candidate[] }
  | { status: 'unmatched'; candidates: [] }

/**
 * Matches only when exactly one waypoint is within range. "Matched" is inferred from
 * distance, not confirmed by a person. Pass only waypoints the user is allowed to see.
 */
export function matchWaypoint(
  at: { lng: number; lat: number },
  waypoints: MatchableWaypoint[],
  maxDistanceM: number,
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
  if (candidates.length === 1) return { status: 'matched', candidates: [candidates[0]] }
  return { status: 'ambiguous', candidates }
}
