import { describe, expect, it } from 'vitest'
import { daily, forecastPoints, forecastUrl, parseForecast } from '../../src/map/weather/forecast'

const pack: any = { track: { lines: [[[120, 14], [120.1, 14.1], [120.2, 14.2]]], profile: { elevationM: [10, 900, 50] } } }
const hourly = { time: ['2026-12-26T00:00', '2026-12-26T01:00', '2026-12-27T00:00'], temperature_2m: [20, 25, null], precipitation: [1, 2, null], precipitation_probability: [10, 60, null], wind_gusts_10m: [15, 40, null] }

describe('point forecast', () => {
  const points = forecastPoints(pack)
  it('uses start, highest and end points with elevation', () => {
    expect(points.map((p) => p.elevationM)).toEqual([10, 900, 50])
    expect(forecastUrl(points).includes('elevation=10%2C900%2C50')).toBe(true)
  })
  it('accepts a single-location object', () => {
    expect(parseForecast({ hourly }, [points[0]]).places.length).toBe(1)
  })
  it('summarises days and keeps unknown as null, not zero', () => {
    expect(daily(hourly, '2026-12-26')).toEqual([
      { date: '2026-12-26', minC: 20, maxC: 25, rainMm: 3, rainChance: 60, gustKmh: 40 },
      { date: '2026-12-27', minC: null, maxC: null, rainMm: null, rainChance: null, gustKmh: null },
    ])
  })
  it('drops past days', () => {
    expect(daily(hourly, '2026-12-28')).toEqual([])
  })
})
