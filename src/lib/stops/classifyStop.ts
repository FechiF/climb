// lib/stops/classifyStop.ts
import { TRAINING_OBJECTIVE } from './objectives'
import { DEFAULT_STOP_RULES, nightLengthMin, type StopRules } from './rules'

export type StopType = 'regroup' | 'rest' | 'long-rest' | 'lecture' | 'camp' | 'water' | 'summit'
export type CampConfidence = 'high' | 'low'

export type StopInput = {
  durationMin: number
  /** Local minutes after midnight (14:30 = 870). Unknown gives low camp confidence. */
  arrivalMinute?: number | null
  /** Objective of the recorded GPX file. Blank never implies a lecture. */
  objective?: string | null
  /** Types of the waypoints matched to this stop */
  waypointTypes?: readonly string[]
}

export type StopClassification = {
  type: StopType
  basis: 'hint' | 'duration'
  /** Set whenever the stop is long enough to suggest a camp, whatever its type. */
  campConfidence: CampConfidence | null
}

/** Longest overlap between the stop and any single night. */
function nightOverlapMin(arrival: number, duration: number, rules: StopRules) {
  const length = nightLengthMin(rules)
  let best = 0
  for (let start = rules.nightStartHour * 60 - 1440; start < arrival + duration; start += 1440) {
    const overlap = Math.min(arrival + duration, start + length) - Math.max(arrival, start)
    best = Math.max(best, overlap)
  }
  return best
}

function typeFromDuration(
  durationMin: number,
  objective: string | null | undefined,
  rules: StopRules,
): StopType {
  if (durationMin >= rules.campMinMin) return 'camp'
  if (durationMin <= rules.regroupMaxMin) return 'regroup'
  if (durationMin <= rules.restMaxMin) return 'rest'
  if (durationMin <= rules.longRestMaxMin) return 'long-rest'
  return objective === TRAINING_OBJECTIVE ? 'lecture' : 'long-rest'
}

export function classifyStop(
  { durationMin, arrivalMinute, objective, waypointTypes = [] }: StopInput,
  rules: StopRules = DEFAULT_STOP_RULES,
): StopClassification {
  if (!Number.isFinite(durationMin) || durationMin < 0) {
    throw new RangeError('durationMin must be zero or more.')
  }

  let campConfidence: CampConfidence | null = null
  if (durationMin >= rules.campMinMin) {
    const overnight =
      typeof arrivalMinute === 'number' &&
      nightOverlapMin(arrivalMinute, durationMin, rules) >= rules.minNightOverlapMin
    campConfidence = overnight ? 'high' : 'low'
  }

  // A long stop at a mapped campsite is a camp, even beside a water source.
  if (campConfidence && waypointTypes.includes('campsite')) {
    return { type: 'camp', basis: 'hint', campConfidence }
  }
  const hint = (['summit', 'water'] as const).find((t) => waypointTypes.includes(t))
  if (hint) return { type: hint, basis: 'hint', campConfidence }

  return {
    type: typeFromDuration(durationMin, objective, rules),
    basis: 'duration',
    campConfidence,
  }
}
