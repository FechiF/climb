import { describe, expect, it } from 'vitest'
import {
  combine,
  estimateLeg,
  findNext,
  formulaMinutes,
  passes,
  type RouteContext,
  type RouteLine,
  type TimedLine,
} from '../../src/lib/estimate/estimate'
import { buildTiming, timingFromXml } from '../../src/lib/estimate/timing'
import { DEFAULT_STOP_RULES } from '../../src/lib/stops/rules'

const METRE = 1 / 111_195
const point = (north: number): [number, number] => [121, 14 + north * METRE]
const range = [...Array(101).keys()] // 0 to 1000 m in 10 m steps
const line: RouteLine = {
  points: range.map((i) => point(i * 10)),
  distanceM: range.map((i) => i * 10),
  elevationM: range.map((i) => i), // 100 m climbed
  gainM: range.map((i) => i),
}
/** A climb that covered the route in `minutes`. */
const climb = (minutes: number): TimedLine =>
  range.map((i) => [...point(i * 10), (minutes * i) / 100])
const context = (tracks: TimedLine[]): RouteContext => ({
  line,
  tracks,
  formula: 'naismith',
  paceFactor: 1,
  matchDistanceM: 50,
})

describe('estimates', () => {
  // Naismith: 1 km at 5 km/h is 12 min, plus 100 m of ascent is 10 min
  it('uses the formula with no past climbs', () => {
    const result = estimateLeg(context([]), 0, 100)
    expect([result.minutes, result.basis, result.climbs]).toEqual([22, 'formula', 0])
  })

  it('blends one or two climbs with the formula', () => {
    expect(estimateLeg(context([climb(40)]), 0, 100).minutes).toBe(28)
    const two = estimateLeg(context([climb(40), climb(50)]), 0, 100)
    expect([two.minutes, two.basis, two.climbs]).toEqual([37, 'blend', 2])
  })

  it('uses the median of three or more climbs', () => {
    const result = estimateLeg(context([climb(40), climb(90), climb(50)]), 0, 100)
    expect([result.minutes, result.basis, result.climbs]).toEqual([50, 'history', 3])
    expect(result.observedRangeMin).toEqual([40, 90])
  })

  it('ignores a climb walked the other way', () => {
    const back = [...climb(40)].reverse().map((p, i): TimedLine[number] => [p[0], p[1], i])
    expect(estimateLeg(context([back]), 0, 100).climbs).toBe(0)
  })

  it('reports nothing without elevation or history', () => {
    const flat = { ...line, elevationM: null, gainM: null }
    expect(formulaMinutes(flat, 0, 100, 'tobler')).toBe(null)
    expect(combine(null, []).basis).toBe('none')
  })

  it('computes Tobler and applies the pace factor', () => {
    const base = formulaMinutes(line, 0, 100, 'tobler')!
    expect(Math.round(base)).toBe(17)
    expect(formulaMinutes(line, 0, 100, 'tobler', 2)).toBe(base * 2)
  })

  it('finds separate passes and the next place ahead', () => {
    const outAndBack = [0, 100, 200, 300, 200, 100, 0].map(point)
    expect(passes(outAndBack, point(100), 50)).toEqual([1, 5])
    const places = [
      { name: 'far', location: point(900) },
      { name: 'near', location: point(300) },
    ]
    expect(findNext(context([]), 0, places)?.place.name).toBe('near')
    expect(findNext(context([]), 30, places)?.place.name).toBe('far')
  })
})

describe('timing', () => {
  const start = Date.parse('2025-03-01T02:00:00Z')
  const at = (min: number, north: number) => {
    const [lng, lat] = point(north)
    return { lng, lat, time: start + min * 60_000 }
  }

  it('leaves stops out of moving time, including device pauses', () => {
    const timing = buildTiming(
      [[at(0, 0), at(5, 200)], [at(65, 200), at(70, 400)]],
      DEFAULT_STOP_RULES,
    )!
    expect(timing.line[timing.line.length - 1][2]).toBe(10)
    expect(timing.stops.length).toBe(1)
    expect(/\d{4}-\d{2}-\d{2}/.test(JSON.stringify(timing))).toBe(false)
  })

  it('reads times from a GPX file', () => {
    const trkpt = (lat: number, minute: string) =>
      `<trkpt lat="${lat}" lon="121"><time>2025-03-01T02:${minute}:00Z</time></trkpt>`
    const xml = `<gpx><trk><trkseg>${trkpt(14, '00')}${trkpt(14.002, '05')}</trkseg></trk></gpx>`
    const timing = timingFromXml(xml, DEFAULT_STOP_RULES)!
    expect(timing.line[timing.line.length - 1][2]).toBe(5)
  })
})
