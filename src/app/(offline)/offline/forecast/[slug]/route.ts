import { getRoutePack } from '@/map/data/getRoutePack'
import { forecastPoints, forecastUrl, parseForecast, type Forecast } from '@/map/weather/forecast'

// One server process. Keeps the true fetch time with the data.
const cache = new Map<string, Forecast>()
const TTL_MS = 30 * 60 * 1000

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const pack = await getRoutePack((await params).slug)
  const points = pack ? forecastPoints(pack) : []
  if (!points.length) return new Response('Not found', { status: 404 })

  const url = forecastUrl(points)
  let forecast = cache.get(url)
  if (!forecast || Date.now() - Date.parse(forecast.fetchedAt) > TTL_MS) {
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
      if (!response.ok) throw new Error(`Open-Meteo ${response.status}`)
      forecast = parseForecast(await response.json(), points)
      cache.set(url, forecast)
    } catch (error) {
      console.error('[forecast]', error)
      // An older copy is still useful: the client shows its age.
      if (!forecast) return new Response('Forecast unavailable', { status: 502 })
    }
  }
  return Response.json(forecast, { headers: { 'Cache-Control': 'private, no-store' } })
}
