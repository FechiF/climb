'use client'

import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import { createMapController } from '../core/controller'
import type { RoutePack } from '../data/schema'

function notices({ route, trackKind, track, waypoints }: RoutePack) {
  return [
    route.routeStatus === 'planned' && 'Planned route.',
    route.routeStatus === 'not-viable' && 'Marked not viable. Do not use.',
    trackKind === 'planned' && 'Track drawn or borrowed, not walked by UPM.',
    !track && 'No GPX track for this route.',
    waypoints.length === 0 && 'No waypoints recorded for this route.',
    route.observedOn
      ? `Route data observed ${route.observedOn.slice(0, 10)}.`
      : 'Route observation date unknown.',
    !route.verifiedOn && 'Not verified.',
  ].filter(Boolean)
}

export function ClimbMap({ pack }: { pack: RoutePack }) {
  const container = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!container.current) return
    setFailed(false)
    try {
      const controller = createMapController(container.current, pack, {
        onReady: () => setFailed(false),
        onError: () => setFailed(true),
      })
      return () => controller.destroy()
    } catch (error) {
      console.error('[map]', error)
      setFailed(true)
    }
  }, [pack])

  return (
    <div>
      <ul className="px-4 py-2 text-sm">
        {notices(pack).map((text) => (
          <li key={String(text)}>{text}</li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className="px-4 py-2 text-sm font-semibold">
          The map could not load. Check your connection and reload.
        </p>
      )}
      <div
        ref={container}
        role="region"
        aria-label={`Map of ${pack.route.name}`}
        style={{ width: '100%', height: '70dvh', minHeight: 320 }}
      />
    </div>
  )
}
