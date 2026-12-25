import { describe, expect, it } from 'vitest'
import { setRecordedAt } from '../../src/collections/gpx/recordedAt'
import { analyzeTrack, toItineraryStops } from '../../src/lib/stops/analyzeTrack'
import { detectStops, type TrackPoint } from '../../src/lib/stops/detectStops'
import { stopsError } from '../../src/lib/stops/itinerary'
import type { MatchableWaypoint } from '../../src/lib/stops/matchWaypoint'

// Synthetic tracks. The option values are for testing, not project decisions.
const options = { radiusM: 30, minDurationMin: 2 }
const START = Date.parse('2025-03-01T02:00:00Z') // 10:00 in Manila
const METRE = 1 / 111_195 // degrees of latitude

/** [minutes after start, metres north of the origin] */
const track = (...rows: [number, number][]): TrackPoint[] =>
  rows.map(([min, north]) => ({ lng: 121, lat: 14 + north * METRE, time: START + min * 60_000 }))

const walkStopWalk = track([0, 0], [1, 100], [2, 200], [12, 202], [13, 300], [14, 400])
const waypoint = (id: number, north: number, type: string): MatchableWaypoint => ({
  id,
  uuid: `w-${id}`,
  type,
  location: [121, 14 + north * METRE],
})
const analyze = (waypoints: MatchableWaypoint[], segments = [walkStopWalk]) =>
  analyzeTrack(segments, { ...options, matchDistanceM: 50, waypoints })

describe('detectStops', () => {
  const durations = (...segments: TrackPoint[][]) =>
    detectStops(segments, options).map((s) => (s.endTime - s.startTime) / 60_000)

  it('finds a stop between movement', () => {
    expect(durations(walkStopWalk)).toEqual([10])
    expect(durations(track([0, 0], [1, 100], [2, 200]))).toEqual([])
  })

  it('ignores short pauses and a single stray point', () => {
    expect(durations(track([0, 0], [1, 100], [2.5, 101], [3, 200]))).toEqual([])
    expect(durations(track([0, 0], [3, 2], [4, 90], [5, 1], [10, 0]))).toEqual([10])
  })

  it('handles missing times, backwards times and device pauses', () => {
    const noTime = walkStopWalk.map((p) => ({ ...p, time: null }))
    expect(durations(noTime)).toEqual([])
    expect(durations(track([0, 0], [5, 1], [1, 2], [10, 0]))).toEqual([10])
    expect(durations(track([0, 0]), track([60, 0]))).toEqual([60])
    expect(durations(track([0, 0]), track([60, 500]))).toEqual([])
  })

  it('is deterministic', () => {
    expect(detectStops([walkStopWalk], options)).toEqual(detectStops([walkStopWalk], options))
  })

  it('requires the thresholds', () => {
    let failed = false
    try {
      detectStops([walkStopWalk], {} as never)
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
  })
})

describe('analyzeTrack', () => {
  it('matches a single nearby waypoint and uses it as a hint', () => {
    const [stop] = analyze([waypoint(1, 210, 'water'), waypoint(2, 800, 'summit')])
    expect([stop.match.status, stop.stopType, stop.typeBasis]).toEqual(['matched', 'water', 'hint'])
  })

  it('prefers summit, then water, among co-located waypoints', () => {
    const [stop] = analyze([waypoint(1, 210, 'water'), waypoint(2, 230, 'summit')])
    expect([stop.match.status, stop.stopType]).toEqual(['matched', 'summit'])
    expect(stop.match.candidates[0]?.waypoint.uuid).toBe('w-2')
  })

  it('does not choose between two waypoints of equal priority', () => {
    const [stop] = analyze([waypoint(2, 230, 'water'), waypoint(1, 210, 'water')])
    expect([stop.match.status, stop.stopType]).toEqual(['ambiguous', 'rest'])
    expect(stop.match.candidates.map((c) => c.waypoint.uuid)).toEqual(['w-1', 'w-2'])
    expect(toItineraryStops([stop])[0].waypoint).toBe(null)
  })

  it('keeps unmatched stops as valid itinerary rows', () => {
    const rows = toItineraryStops(analyze([]))
    expect(rows.length).toBe(1)
    expect(stopsError(rows)).toBe(null)
  })

  it('saves day and local time, with no timestamps', () => {
    const stops = analyze([waypoint(1, 210, 'water')])
    expect(stops[0].actual).toEqual({
      arrivalDay: 1,
      arrivalTime: '10:02',
      departureDay: 1,
      departureTime: '10:12',
    })
    const saved = JSON.stringify([stops, toItineraryStops(stops)])
    expect(/\d{4}-\d{2}-\d{2}|startTime|endTime|(?<![.\d])1\d{12}/.test(saved)).toBe(false)
  })

  it('explains camp confidence', () => {
    // 19:00 to 05:00 the next day, then an 11:00 to 15:30 halt
    const night = analyze([], [track([540, 0], [1140, 0])])[0]
    expect([night.stopType, night.campConfidence, night.actual.departureDay]).toEqual([
      'camp',
      'high',
      2,
    ])
    expect(night.campReason!.includes('at least 120')).toBe(true)
    const lunch = analyze([], [track([60, 0], [330, 0])])[0]
    expect([lunch.campConfidence, lunch.campReason!.includes('less than')]).toEqual(['low', true])
  })
})

describe('recordedAt', () => {
  const save = (gpx: string) =>
    (setRecordedAt as any)({ data: {}, req: { file: { data: Buffer.from(gpx) } } }).recordedAt

  it('keeps only the Philippine date', () => {
    expect(save('<trkpt><time>2025-03-01T20:15:30Z</time></trkpt>')).toBe(
      '2025-03-02T12:00:00.000Z',
    )
    expect(save('<trkpt></trkpt>')).toBe(null)
  })
})
