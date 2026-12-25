// lib/gpx.ts
import { XMLParser } from 'fast-xml-parser'

/** Framework-free GPX processing, so it can also run in the browser or in scripts. */

const SPACING_M = 15 // resampling interval
const SMOOTH_RADIUS = 2 // moving average over +/- 2 samples
const GAIN_THRESHOLD_M = 3 // ignore elevation jitter smaller than this
const MAX_POINTS = 100_000

/** `time` (epoch ms) is read for stop timing only and is never part of the processed track. */
type RawPoint = { lat: number; lon: number; ele: number | null; time?: number | null }

export type ProcessedTrack = {
  track: { type: 'MultiLineString'; coordinates: number[][][] }
  /** Parallel arrays, one entry per coordinate in `track`, in order. Cumulative values. */
  profile: {
    distanceM: number[]
    elevationM: number[] | null
    gainM: number[] | null
    lossM: number[] | null
    /** Naismith's rule, uncalibrated, moving time only. */
    minutes: number[] | null
  }
  stats: {
    distanceM: number
    gainM: number | null
    lossM: number | null
    minElevationM: number | null
    maxElevationM: number | null
    naismithMinutes: number | null
  }
}

const list = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

function haversine(a: RawPoint, b: RawPoint): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(h))
}

export function parseSegments(xml: string): RawPoint[][] {
  if (/<!DOCTYPE/i.test(xml)) throw new Error('GPX files with a DOCTYPE are not accepted.')
  const gpx = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    removeNSPrefix: true,
  }).parse(xml, true)?.gpx
  if (!gpx) throw new Error('This is not a GPX file.')

  let raw: any[][] = list<any>(gpx.trk).flatMap((t) =>
    list<any>(t.trkseg).map((s) => list(s.trkpt)),
  )
  if (!raw.some((s) => s.length > 1)) raw = list<any>(gpx.rte).map((r) => list(r.rtept))

  const segments = raw
    .map((segment) =>
      segment.map((p) => {
        const lat = Number(p.lat)
        const lon = Number(p.lon)
        if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) {
          throw new Error('GPX contains an invalid coordinate.')
        }
        const ele = p.ele === undefined || p.ele === '' ? NaN : Number(p.ele)
        const time = Date.parse(String(p.time ?? ''))
        return {
          lat,
          lon,
          ele: Number.isFinite(ele) ? ele : null,
          time: Number.isFinite(time) ? time : null,
        }
      }),
    )
    .filter((s) => s.length > 1)

  if (!segments.length) throw new Error('GPX has no track or route with at least two points.')
  if (segments.reduce((n, s) => n + s.length, 0) > MAX_POINTS) {
    throw new Error(`GPX has more than ${MAX_POINTS} points. Simplify it first.`)
  }
  return segments
}

/** Evenly spaced points along the line. `d` is distance measured on the original geometry. */
function resample(points: RawPoint[]): (RawPoint & { d: number })[] {
  const cum = [0]
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversine(points[i - 1], points[i]))
  const total = cum[cum.length - 1]
  const count = Math.max(1, Math.ceil(total / SPACING_M))
  const out: (RawPoint & { d: number })[] = []
  let j = 1
  for (let i = 0; i <= count; i++) {
    const d = (total * i) / count
    while (j < points.length - 1 && cum[j] < d) j++
    const a = points[j - 1]
    const b = points[j]
    const span = cum[j] - cum[j - 1]
    const t = span > 0 ? (d - cum[j - 1]) / span : 0
    out.push({
      lat: a.lat + (b.lat - a.lat) * t,
      lon: a.lon + (b.lon - a.lon) * t,
      ele: a.ele === null || b.ele === null ? null : a.ele + (b.ele - a.ele) * t,
      d,
    })
  }
  return out
}

/** Symmetric window that shrinks at the ends, so start and finish heights are kept. */
function smooth(values: number[]): number[] {
  return values.map((_, i) => {
    const r = Math.min(SMOOTH_RADIUS, i, values.length - 1 - i)
    const window = values.slice(i - r, i + r + 1)
    return window.reduce((a, b) => a + b, 0) / window.length
  })
}

const round = (n: number, places = 0) => Number(n.toFixed(places))

export function processGpx(xml: string): ProcessedTrack {
  const segments = parseSegments(xml)
  // Partial elevation would produce misleading totals, so it is all or nothing.
  const hasElevation = segments.every((s) => s.every((p) => p.ele !== null))

  const coordinates: number[][][] = []
  const distanceM: number[] = []
  const elevationM: number[] = []
  const gainM: number[] = []
  const lossM: number[] = []
  const minutes: number[] = []
  let distance = 0
  let gain = 0
  let loss = 0

  for (const segment of segments) {
    const samples = resample(segment) // gaps between segments are not counted
    const eles = hasElevation ? smooth(samples.map((p) => p.ele as number)) : null
    let ref = eles?.[0] ?? 0

    coordinates.push(
      samples.map((p, i) => {
        const d = distance + p.d
        distanceM.push(round(d))
        const coordinate = [round(p.lon, 6), round(p.lat, 6)]
        if (eles) {
          const e = eles[i]
          const delta = e - ref
          const last = i === samples.length - 1
          if (Math.abs(delta) >= GAIN_THRESHOLD_M || last) {
            if (delta > 0) gain += delta
            else loss -= delta
            ref = e
          }
          elevationM.push(round(e, 1))
          gainM.push(round(gain))
          lossM.push(round(loss))
          minutes.push(round((d / 5000) * 60 + (gain / 600) * 60))
          coordinate.push(round(e, 1))
        }
        return coordinate
      }),
    )
    distance += samples[samples.length - 1].d
  }

  return {
    track: { type: 'MultiLineString', coordinates },
    profile: {
      distanceM,
      elevationM: hasElevation ? elevationM : null,
      gainM: hasElevation ? gainM : null,
      lossM: hasElevation ? lossM : null,
      minutes: hasElevation ? minutes : null,
    },
    stats: {
      distanceM: round(distance),
      gainM: hasElevation ? round(gain) : null,
      lossM: hasElevation ? round(loss) : null,
      minElevationM: hasElevation ? round(elevationM.reduce((a, b) => Math.min(a, b))) : null,
      maxElevationM: hasElevation ? round(elevationM.reduce((a, b) => Math.max(a, b))) : null,
      naismithMinutes: hasElevation ? minutes[minutes.length - 1] : null,
    },
  }
}
