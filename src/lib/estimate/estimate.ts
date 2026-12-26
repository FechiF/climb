/** Pure travel-time estimates. No Payload imports. */
import { metresBetween } from '../geo'
import type { Formula } from './hikingTime'

export type { Formula }

/** Parallel arrays, one entry per point, cumulative from the route start. */
export type RouteLine = {
  points: [number, number][]
  distanceM: number[]
  elevationM: number[] | null
  gainM: number[] | null
}

/** [lng, lat, cumulative moving minutes] of one recorded climb. */
export type TimedLine = [number, number, number][]

export type Estimate = {
  minutes: number | null
  basis: 'formula' | 'blend' | 'history' | 'none'
  climbs: number
  formulaMin: number | null
  observedRangeMin: [number, number] | null
}

export const FULL_HISTORY = 3

/** Indexes of closest approach, one for each separate time the line passes the place. */
export function passes(line: readonly number[][], at: [number, number], maxM: number) {
  const found: number[] = []
  let best = -1
  let bestM = Infinity
  line.forEach((p, i) => {
    const m = metresBetween([p[0], p[1]], at)
    if (m <= maxM) {
      if (m < bestM) [best, bestM] = [i, m]
    } else if (best >= 0) {
      found.push(best)
      ;[best, bestM] = [-1, Infinity]
    }
  })
  if (best >= 0) found.push(best)
  return found
}

/** Moving time by formula, or null when the track has no elevation. */
export function formulaMinutes(
  line: RouteLine,
  from: number,
  to: number,
  formula: Formula,
  paceFactor = 1,
): number | null {
  const { distanceM, elevationM, gainM } = line
  if (!elevationM || !gainM) return null
  if (formula === 'naismith') {
    // 5 km/h, plus 1 hour for every 600 m climbed
    const km = (distanceM[to] - distanceM[from]) / 1000
    return ((km / 5) * 60 + ((gainM[to] - gainM[from]) / 600) * 60) * paceFactor
  }
  let hours = 0
  for (let i = from + 1; i <= to; i++) {
    const run = distanceM[i] - distanceM[i - 1]
    if (run <= 0) continue
    const slope = (elevationM[i] - elevationM[i - 1]) / run
    hours += run / 1000 / (6 * Math.exp(-3.5 * Math.abs(slope + 0.05)))
  }
  return hours * 60 * paceFactor
}

/**
 * Moving minutes one recorded climb took between two places, in that direction.
 * Ignores it if its path length differs from the route's by more than 30%.
 */
export function observedMinutes(
  track: TimedLine,
  from: [number, number],
  to: [number, number],
  routeM: number,
  maxM: number,
): number | null {
  const along = [0]
  for (let i = 1; i < track.length; i++) {
    along.push(along[i - 1] + metresBetween(track[i - 1].slice(0, 2), track[i].slice(0, 2)))
  }
  let best: { off: number; minutes: number } | null = null
  const ends = passes(track, to, maxM)
  for (const a of passes(track, from, maxM)) {
    for (const b of ends) {
      if (b <= a) continue
      const off = Math.abs(along[b] - along[a] - routeM) / routeM
      if (off <= 0.3 && (!best || off < best.off)) {
        best = { off, minutes: track[b][2] - track[a][2] }
      }
    }
  }
  return best?.minutes ?? null
}

/** 3 or more climbs: their median. 1–2: blended with the formula. None: formula. */
export function combine(formulaMin: number | null, observed: number[]): Estimate {
  const sorted = [...observed].sort((a, b) => a - b)
  const n = sorted.length
  const round = (v: number | null) => (v === null ? null : Math.round(v))
  const base = {
    climbs: n,
    formulaMin: round(formulaMin),
    observedRangeMin: n ? ([round(sorted[0]), round(sorted[n - 1])] as [number, number]) : null,
  }
  if (!n) {
    return { ...base, minutes: round(formulaMin), basis: formulaMin === null ? 'none' : 'formula' }
  }
  const median = (sorted[Math.floor((n - 1) / 2)] + sorted[Math.ceil((n - 1) / 2)]) / 2
  if (n >= FULL_HISTORY || formulaMin === null) {
    return { ...base, minutes: round(median), basis: 'history' }
  }
  const weight = n / FULL_HISTORY
  return { ...base, minutes: round(weight * median + (1 - weight) * formulaMin), basis: 'blend' }
}

export type RouteContext = {
  line: RouteLine
  tracks: TimedLine[]
  formula: Formula
  paceFactor: number
  matchDistanceM: number
}

export function estimateLeg(ctx: RouteContext, from: number, to: number) {
  const { line, matchDistanceM } = ctx
  const routeM = line.distanceM[to] - line.distanceM[from]
  const observed = ctx.tracks
    .map((t) => observedMinutes(t, line.points[from], line.points[to], routeM, matchDistanceM))
    .filter((m): m is number => m !== null)
  return {
    ...combine(formulaMinutes(line, from, to, ctx.formula, ctx.paceFactor), observed),
    distanceM: Math.round(routeM),
    ascentM: line.gainM ? Math.round(line.gainM[to] - line.gainM[from]) : null,
  }
}

/** The first of the places reached after `from`, more than the match distance further on. */
export function findNext<T extends { location: [number, number] }>(
  ctx: RouteContext,
  from: number,
  places: T[],
): { place: T; index: number } | null {
  const { line, matchDistanceM } = ctx
  let next: { place: T; index: number } | null = null
  for (const place of places) {
    const index = passes(line.points, place.location, matchDistanceM).find(
      (i) => line.distanceM[i] - line.distanceM[from] > matchDistanceM,
    )
    if (index !== undefined && (!next || index < next.index)) next = { place, index }
  }
  return next
}
