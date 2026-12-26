'use client'

import { useEffect, useState } from 'react'
import { daily, forecastSchema, type Forecast } from '../weather/forecast'

const STALE_MS = 6 * 60 * 60 * 1000
const show = (v: number | null) => v ?? '?'

export function ForecastPanel({ slug }: { slug: string }) {
  const [state, setState] = useState<{ data: Forecast | null; saved: boolean; done: boolean }>({ data: null, saved: false, done: false })

  useEffect(() => {
    let cancelled = false
    const key = `climb-forecast:${slug}`
    async function load() {
      let data: Forecast | null = null
      let saved = false
      try {
        const response = await fetch(`/offline/forecast/${encodeURIComponent(slug)}`, { cache: 'no-store' })
        if (!response.ok) throw new Error(String(response.status))
        data = forecastSchema.parse(await response.json())
        try { localStorage.setItem(key, JSON.stringify(data)) } catch {}
      } catch {
        saved = true
        try { data = forecastSchema.parse(JSON.parse(localStorage.getItem(key) ?? 'null')) } catch {}
      }
      if (!cancelled) setState({ data, saved, done: true })
    }
    load()
    return () => { cancelled = true }
  }, [slug])

  const { data, saved, done } = state
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())

  return (
    <section aria-label="Weather forecast" className="space-y-2 px-4 py-3">
      <h2 className="text-lg font-semibold">Forecast</h2>
      {!data && <p>{done ? 'No forecast available. This says nothing about conditions.' : 'Loading…'}</p>}
      {data && (
        <>
          <p className="text-sm">
            {saved ? 'Saved copy. ' : ''}Fetched {new Date(data.fetchedAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}.
            {Date.now() - Date.parse(data.fetchedAt) > STALE_MS && <strong> Out of date.</strong>}
          </p>
          {data.places.map((p) => {
            const days = daily(p.hourly, today)
            return (
              <div key={p.label}>
                <h3 className="font-semibold">{p.label} ({p.elevationM} m)</h3>
                {days.length === 0 && <p className="text-sm">This forecast has expired.</p>}
                <ul className="text-sm">
                  {days.map((d) => (
                    <li key={d.date}>
                      {d.date}: {show(d.minC)} to {show(d.maxC)} °C · rain {show(d.rainMm)} mm ({show(d.rainChance)}%) · gusts {show(d.gustKmh)} km/h
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          <p className="text-xs opacity-70">
            Model forecast, not an observation. Ridge and summit winds can differ. Check PAGASA advisories.{' '}
            <a href="https://open-meteo.com/" className="underline">Weather data by Open-Meteo.com</a> (CC BY 4.0)
          </p>
        </>
      )}
    </section>
  )
}
