import { describe, expect, it } from 'vitest'
import { aggregate, compareItinerary } from '../../src/lib/compare/compare'
import type { ItineraryEntry, ItineraryStop } from '../../src/lib/stops/itinerary'

const entry = (
  day: number,
  time: string,
  kind: 'arrive' | 'depart' | 'activity',
  waypointUuid: string | null,
  actualTime?: string,
): ItineraryEntry => ({
  day,
  time,
  kind,
  waypointUuid,
  ...(actualTime ? { actualDay: day, actualTime } : {}),
})
const stop = (
  waypointUuid: string,
  arrivalTime: string,
  departureTime: string,
  arrivalDay = 1,
  departureDay = arrivalDay,
): ItineraryStop => ({
  waypointUuid,
  actual: { arrivalDay, arrivalTime, departureDay, departureTime },
})

// Based on the owner's sample: jump-off, Papaya River, then the ridge camp.
const entries = [
  entry(1, '06:00', 'arrive', 'jumpoff', '06:10'),
  entry(1, '06:30', 'depart', 'jumpoff', '06:50'),
  entry(1, '09:30', 'arrive', 'river', '10:20'),
  entry(1, '12:30', 'arrive', 'camp'),
]
const stops = [stop('jumpoff', '06:12', '06:48'), stop('river', '10:15', '10:40')]
const run = (e = entries, s = stops, id = 1) => compareItinerary({ id, entries: e, stops: s })

describe('compareItinerary', () => {
  it('compares stops and legs, keeping GPS and report times apart', () => {
    const summary = run().rows.map((r) => [r.kind, r.toUuid, r.plannedMin, r.gpsMin, r.reportMin])
    expect(summary).toEqual([
      ['stop', 'jumpoff', 30, 36, 40],
      ['leg', 'river', 180, 207, 210],
    ])
  })

  it('gives a repeated waypoint the GPS stop closest in time, on the same day', () => {
    const twice = [
      entry(1, '12:30', 'arrive', 'camp'),
      entry(1, '13:30', 'depart', 'camp'),
      entry(1, '14:00', 'arrive', 'peak'),
      entry(1, '17:00', 'arrive', 'camp'),
      entry(2, '09:00', 'depart', 'camp'),
    ]
    const rows = run(twice, [stop('camp', '17:05', '09:10', 1, 2)]).rows
    expect(rows.map((r) => [r.kind, r.plannedMin, r.gpsMin])).toEqual([['stop', 960, 965]])
  })

  it('leaves out times in the wrong order and counts them', () => {
    const typo = [entry(2, '23:30', 'depart', 'a', '11:30'), entry(2, '13:30', 'arrive', 'b', '13:30')]
    expect(run(typo, [])).toEqual({ rows: [], excluded: 1 })
  })

  it('does not join legs across a named place, or compare without actual times', () => {
    const bus = [
      entry(1, '06:00', 'depart', 'a', '06:00'),
      { day: 1, time: '07:00', placeName: 'Bus station' },
      entry(1, '08:00', 'arrive', 'b', '08:00'),
    ]
    expect(run(bus, []).rows).toEqual([])
    expect(run([entry(1, '06:00', 'depart', 'a'), entry(1, '07:00', 'arrive', 'b')], []).rows).toEqual([])
  })
})

describe('aggregate', () => {
  it('groups by waypoint pair and counts samples and climbs', () => {
    const rows = [...run().rows, ...run(entries, [], 2).rows]
    const leg = aggregate(rows).find((g) => g.kind === 'leg')!
    expect([leg.gps!.samples, leg.gps!.climbs, leg.gps!.medianDiffMin]).toEqual([1, 1, 27])
    expect([leg.report!.samples, leg.report!.climbs, leg.report!.medianDiffMin]).toEqual([2, 2, 30])
  })
})
