import { parseSegments } from '../gpx'
import { toRawStops, type RawStop } from '../stops/analyzeTrack'
import { detectStops, joinSegments, type TrackPoint } from '../stops/detectStops'
import { metresBetween } from '../../collections/gpx/summary'
import type { StopRules } from '../stops/rules'
import type { TimedLine } from './estimate'

/** Saved with a recorded GPX file: no calendar dates or timestamps. */
export type Timing = { line: TimedLine; stops: RawStop[] }

export function buildTiming(
  segments: TrackPoint[][],
  rules: Pick<StopRules, 'stopRadiusM' | 'minStopMin'>,
): Timing | null {
  const points = joinSegments(segments)
  if (points.length < 2) return null
  const options = { radiusM: rules.stopRadiusM, minDurationMin: rules.minStopMin }
  const stops = detectStops(segments, options)
  const line: TimedLine = []
  let moving = 0
  let s = 0
  points.forEach((p, i) => {
    if (i) {
      const prev = points[i - 1]
      while (s < stops.length && stops[s].endTime <= prev.time) s++
      const stopped = s < stops.length && prev.time >= stops[s].startTime && p.time <= stops[s].endTime
      if (!stopped) moving += (p.time - prev.time) / 60_000
    }
    const last = line[line.length - 1]
    // Thinned to about one point per 15 m
    if (!last || i === points.length - 1 || metresBetween([last[0], last[1]], [p.lng, p.lat]) >= 15) {
      line.push([p.lng, p.lat, Math.round(moving * 10) / 10])
    }
  })
  return { line, stops: toRawStops(segments, options) }
}

export const timingFromXml = (xml: string, rules: StopRules) =>
  buildTiming(
    parseSegments(xml).map((s) => s.map((p) => ({ lng: p.lon, lat: p.lat, time: p.time ?? null }))),
    rules,
  )
