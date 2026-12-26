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

      <h2 className="text-lg font-semibold">Itinerary</h2>
      {pack.itinerary ? (
        <>
          <p>
            {pack.itinerary.title}
            {pack.itinerary.startDate ? ` · Day 1: ${pack.itinerary.startDate.slice(0, 10)}` : ''}
          </p>
          <ol className="text-sm">
            {pack.itinerary.entries.map((e, i) => (
              <li key={i} className="py-1">
                Day {e.day} {e.time} · {e.activity}
                {e.place ? ` · ${e.place}` : ''}
                {e.notes ? ` (${e.notes})` : ''}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p>No itinerary saved for this route.</p>
      )}

      <h2 className="text-lg font-semibold">Directory</h2>
      {!pack.contacts?.length && <p>No contacts linked to this route’s mountains.</p>}
      <ul>
        {pack.contacts?.map((c, i) => (
          <li key={i} className="py-1">
            {c.name} ({c.category})
            {c.phones.map((p) => (
              <a key={p.number} className="block min-h-11 py-2 underline" href={`tel:${p.number}`}>
                {p.number} {p.label ?? ''}
              </a>
            ))}
            <span className="block text-sm opacity-70">
              {c.address} {c.verifiedOn ? `Verified ${c.verifiedOn.slice(0, 10)}` : 'Not verified'}
            </span>
          </li>
        ))}
      </ul>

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
        Crew emergency contacts are not in the app yet. Bring them separately.
      </p>
      {pack.track && (
        <button type="button" className="min-h-11 rounded border px-3" onClick={() => downloadGpx(pack)}>
          Download GPX
        </button>
      )}
    </section>
  )
}
