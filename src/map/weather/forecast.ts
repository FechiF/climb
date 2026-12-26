import { z } from 'zod'
import type { RoutePack } from '../data/schema'

const n = z.array(z.number().nullable())
const hourly = z.object({ time: z.array(z.string()), temperature_2m: n, precipitation: n, precipitation_probability: n, wind_gusts_10m: n })
const place = z.object({ label: z.string(), elevationM: z.number(), hourly })
export const forecastSchema = z.object({ fetchedAt: z.string(), places: z.array(place).min(1) })
export type Forecast = z.infer<typeof forecastSchema>

export type Point = { label: string; lat: number; lon: number; elevationM: number }

/** Start, highest point and end of the track, each with its own elevation. */
export function forecastPoints({ track }: RoutePack): Point[] {
  const ele = track?.profile.elevationM
  if (!track || !ele) return []
  const coords = track.lines.flat()
  const top = ele.reduce((best, e, i) => (e > ele[best] ? i : best), 0)
  return ([['Start', 0], ['Highest point', top], ['End', ele.length - 1]] as const).map(([label, i]) => ({
    label, lon: coords[i][0], lat: coords[i][1], elevationM: Math.round(ele[i]),
  }))
}

export function forecastUrl(points: Point[]) {
  const list = (f: (p: Point) => number) => points.map(f).join(',')
  return `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude: list((p) => p.lat),
    longitude: list((p) => p.lon),
    elevation: list((p) => p.elevationM),
    hourly: Object.keys(hourly.shape).filter((k) => k !== 'time').join(','),
    timezone: 'Asia/Manila',
    forecast_days: '3',
  })}`
}

export function parseForecast(json: unknown, points: Point[], now = new Date()): Forecast {
  // One location comes back as an object, several as an array.
  const list = (Array.isArray(json) ? json : [json]) as { hourly: unknown }[]
  if (list.length !== points.length) throw new Error('Unexpected forecast response')
  return forecastSchema.parse({
    fetchedAt: now.toISOString(),
    places: points.map((p, i) => ({ label: p.label, elevationM: p.elevationM, hourly: list[i].hourly })),
  })
}

/** Per day, from `today` (YYYY-MM-DD, Manila) onwards. Missing values stay null. */
export function daily(h: Forecast['places'][number]['hourly'], today: string) {
  const days = [...new Set(h.time.map((t) => t.slice(0, 10)))].filter((d) => d >= today)
  return days.map((date) => {
    const pick = (values: (number | null)[]) =>
      values.filter((v, i): v is number => v !== null && h.time[i].startsWith(date))
    const of = (values: number[], f: (...v: number[]) => number) => (values.length ? Math.round(f(...values)) : null)
    const rain = pick(h.precipitation)
    return {
      date,
      minC: of(pick(h.temperature_2m), Math.min),
      maxC: of(pick(h.temperature_2m), Math.max),
      rainMm: of(rain, (...v) => v.reduce((a, b) => a + b, 0)),
      rainChance: of(pick(h.precipitation_probability), Math.max),
      gustKmh: of(pick(h.wind_gusts_10m), Math.max),
    }
  })
}
