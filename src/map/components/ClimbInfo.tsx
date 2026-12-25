'use client'

import { mapPoints } from '../data/geometry'
import { toGpx } from '../data/gpxExport'
import type { RoutePack } from '../data/schema'

function downloadGpx(pack: RoutePack) {
  const url = URL.createObjectURL(new Blob([toGpx(pack)], { type: 'application/gpx+xml' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `${pack.route.slug}.gpx` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function ClimbInfo({ pack }: { pack: RoutePack }) {
  const { route, waypoints } = pack
  const hazards = waypoints.filter((w) => w.type === 'hazard')

  return (
    <section className="space-y-3 px-4 py-3" aria-label="Climb information">
      {route.difficultyLevel && <p>Difficulty: Level {route.difficultyLevel}</p>}
      {route.restricted && (
        <p className="font-semibold">Restricted route. Keep it private and remove this copy after the climb.</p>
      )}

      <h2 className="text-lg font-semibold">Hazard notes</h2>
      {hazards.length ? (
        <ul>
          {hazards.map((h) => (
            <li key={h.id}>
              <strong>{h.name}</strong>
              {h.notes ? `: ${h.notes}` : ''} (
              {h.observedOn ? `observed ${h.observedOn.slice(0, 10)}` : 'date unknown'},{' '}
              {h.verifiedOn ? 'verified' : 'not verified'})
            </li>
          ))}
        </ul>
      ) : (
        <p>None recorded. This does not mean the route is safe.</p>
      )}

      <h2 className="text-lg font-semibold">Points</h2>
      <ul>
        {mapPoints(pack).map((p, i) => (
          <li key={i} className="py-1">
            {p.title}
            <span className="block text-sm opacity-70">
              {p.lngLat[1].toFixed(5)}, {p.lngLat[0].toFixed(5)}
              {p.lines.length ? ` · ${p.lines.join(' · ')}` : ''}
            </span>
          </li>
        ))}
      </ul>

      <p className="rounded border p-2 text-sm">
        Not in this saved copy: itinerary, emergency contacts, directory, offline basemap. Bring them
        separately.
      </p>
      {pack.track && (
        <button type="button" className="min-h-11 rounded border px-3" onClick={() => downloadGpx(pack)}>
          Download GPX
        </button>
      )}
    </section>
  )
}
