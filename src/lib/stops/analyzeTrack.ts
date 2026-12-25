// lib/stops/analyzeTrack.ts
import { classifyStop, type CampConfidence, type StopType } from './classifyStop'
import { detectStops, timedPoints, type DetectionOptions, type TrackPoint } from './detectStops'
import { stopDurationMin, type ItineraryStop, type StopTimes } from './itinerary'
import { matchWaypoint, type MatchableWaypoint, type WaypointMatch } from './matchWaypoint'
import { DEFAULT_STOP_RULES, type StopRules } from './rules'

const MANILA_OFFSET_MS = 8 * 3_600_000
const dayIndex = (time: number) => Math.floor((time + MANILA_OFFSET_MS) / 86_400_000)

/** Day number and Philippine local time, truncated to the minute. */
function local(time: number, firstDay: number) {
  const clock = new Date(time + MANILA_OFFSET_MS).toISOString().slice(11, 16)
  return { day: dayIndex(time) - firstDay + 1, time: clock }
}

/** Contains no timestamps or dates, so it is safe to save or send to a client. */
export type AnalyzedStop = {
  lng: number
  lat: number
  actual: StopTimes
  durationMin: number
  stopType: StopType
  typeBasis: 'hint' | 'duration'
  campConfidence: CampConfidence | null
  campReason: string | null
  match: WaypointMatch
}

export type AnalyzeOptions = DetectionOptions & {
  matchDistanceM: number
  waypoints: MatchableWaypoint[]
  objective?: string | null
  rules?: StopRules
}

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`

function campReason(confidence: CampConfidence | null, rules: StopRules) {
  if (!confidence) return null
  const amount = confidence === 'high' ? 'at least' : 'less than'
  return (
    `Stopped ${rules.campMinMin} minutes or more, with ${amount} ${rules.minNightOverlapMin} ` +
    `minutes between ${hour(rules.nightStartHour)} and ${hour(rules.nightEndHour)}.`
  )
}

/** A detected stop as day, local time and place. Holds no timestamps. */
export type RawStop = { lng: number; lat: number; actual: StopTimes }

export function toRawStops(segments: TrackPoint[][], options: DetectionOptions): RawStop[] {
  const times = segments.flatMap((s) => timedPoints(s).map((p) => p.time))
  if (!times.length) return []
  const firstDay = dayIndex(times.reduce((a, b) => Math.min(a, b)))

  return detectStops(segments, options).map(({ lng, lat, startTime, endTime }) => {
    const from = local(startTime, firstDay)
    const to = local(endTime, firstDay)
    const actual = {
      arrivalDay: from.day,
      arrivalTime: from.time,
      departureDay: to.day,
      departureTime: to.time,
    }
    return { lng, lat, actual }
  })
}

/** Matches and classifies, so it can be re-run when waypoints or rules change. */
export function describeStops(
  stops: RawStop[],
  options: Omit<AnalyzeOptions, keyof DetectionOptions>,
): AnalyzedStop[] {
  const { waypoints, matchDistanceM, objective, rules = DEFAULT_STOP_RULES } = options
  return stops.map(({ lng, lat, actual }) => {
    // From the saved (minute) values, so reclassifying later gives the same answer.
    const durationMin = stopDurationMin(actual)!
    const [h, m] = actual.arrivalTime!.split(':').map(Number)
    const isCampLength = durationMin >= rules.campMinMin
    const match = matchWaypoint({ lng, lat }, waypoints, matchDistanceM, isCampLength)
    const { type, basis, campConfidence } = classifyStop(
      {
        durationMin,
        arrivalMinute: h * 60 + m,
        objective,
        // Ambiguous candidates never influence the stop type.
        waypointTypes:
          match.status === 'matched'
            ? [...match.candidates, ...match.alsoNearby].map((c) => c.waypoint.type)
            : [],
      },
      rules,
    )
    return {
      lng,
      lat,
      actual,
      durationMin,
      stopType: type,
      typeBasis: basis,
      campConfidence,
      campReason: campReason(campConfidence, rules),
      match,
    }
  })
}

export const analyzeTrack = (segments: TrackPoint[][], options: AnalyzeOptions): AnalyzedStop[] =>
  describeStops(toRawStops(segments, options), options)

/** Rows for an itinerary. Actual-stop UUIDs are assigned by the `prepareStops` hook. */
export const toItineraryStops = (stops: AnalyzedStop[]): ItineraryStop[] =>
  stops.map((s) => ({
    waypoint: s.match.status === 'matched' ? s.match.candidates[0].waypoint.id : null,
    actual: s.actual,
    estimate: {
      durationMin: s.durationMin,
      stopType: s.stopType,
      campConfidence: s.campConfidence,
    },
  }))
