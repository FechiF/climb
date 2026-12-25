// lib/stops/detectStops.ts
import { metresBetween } from '../../collections/gpx/summary'

/** `time` is epoch milliseconds. It exists in memory only and must never be saved. */
export type TrackPoint = { lng: number; lat: number; time: number | null }

/** No defaults on purpose: the project has not decided these values yet. */
export type DetectionOptions = { radiusM: number; minDurationMin: number }

export type DetectedStop = { lng: number; lat: number; startTime: number; endTime: number }

type Timed = TrackPoint & { time: number }

/** Drops points that are unusable or go back in time. */
export function timedPoints(segment: TrackPoint[]): Timed[] {
  let last = -Infinity
  return segment.filter((p): p is Timed => {
    if (p.time === null || !Number.isFinite(p.time) || p.time < last) return false
    if (!Number.isFinite(p.lng) || !Number.isFinite(p.lat)) return false
    last = p.time
    return true
  })
}

/**
 * One list in time order. A device pause that starts a new segment is then a stop
 * if recording resumes within the stop radius.
 */
export function joinSegments(segments: TrackPoint[][]): Timed[] {
  const parts = segments.map(timedPoints).filter((s) => s.length)
  return timedPoints(parts.sort((a, b) => a[0].time - b[0].time).flat())
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

/**
 * A stop is a run of points within `radiusM` of its first point, lasting at least
 * `minDurationMin`. A single stray point is ignored. Stops never overlap.
 */
export function detectStops(segments: TrackPoint[][], options: DetectionOptions): DetectedStop[] {
  const { radiusM, minDurationMin } = options
  if (!(radiusM > 0) || !(minDurationMin > 0)) {
    throw new RangeError('radiusM and minDurationMin must be above zero.')
  }
  const stops: DetectedStop[] = []
  const points = joinSegments(segments)
  {
    let i = 0
    while (i < points.length) {
      const anchor = points[i]
      const near = (p?: Timed) =>
        Boolean(p) && metresBetween([anchor.lng, anchor.lat], [p!.lng, p!.lat]) <= radiusM
      const members = [anchor]
      let j = i + 1
      while (j < points.length) {
        if (near(points[j])) members.push(points[j++])
        else if (near(points[j + 1])) j++
        else break
      }
      const end = members[members.length - 1]
      if (end.time - anchor.time >= minDurationMin * 60_000) {
        stops.push({
          lng: mean(members.map((p) => p.lng)),
          lat: mean(members.map((p) => p.lat)),
          startTime: anchor.time,
          endTime: end.time,
        })
        i = j
      } else i++
    }
  }
  return stops
}
