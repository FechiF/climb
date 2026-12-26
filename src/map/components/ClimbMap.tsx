'use client'

import 'maplibre-gl/dist/maplibre-gl.css'
import { useQueryStates } from 'nuqs'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createMapController, type MapProblem } from '../core/controller'
import type { RoutePack } from '../data/schema'
import type { LocalMaps } from '../offline/mapManifest'
import { createCursorStore } from '../state/cursorStore'
import { MAP_VIEWS, mapParams } from '../state/params'
import { ForecastPanel } from './ForecastPanel'
import { LayerSheet } from './LayerSheet'
import { MapContext } from './MapContext'
import { ProfilePanel } from './ProfilePanel'

const VIEW_LABELS = { '2d': '2D', topo: 'Topo', '3d': '3D' } as const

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

export type ClimbMapProps = {
  pack: RoutePack
  /** Set on the offline page. null means no saved map files. */
  offlineMaps?: LocalMaps | null
  /** Called when the map has loaded, or has failed to. */
  onSettled?(): void
}

export function ClimbMap({ pack, offlineMaps, onSettled }: ClimbMapProps) {
  const blank = offlineMaps === null
  // A ref, so a new callback does not rebuild the map.
  const settled = useRef(onSettled)
  settled.current = onSettled
  const container = useRef<HTMLDivElement>(null)
  const controller = useRef<ReturnType<typeof createMapController> | null>(null)
  const [problem, setProblem] = useState<MapProblem | null>(null)
  const [{ view, layers, from, to }, setParams] = useQueryStates(mapParams)
  const [cursor] = useState(createCursorStore)
  const context = useMemo(() => ({ pack, cursor }), [pack, cursor])

  useEffect(() => {
    if (!container.current) return
    setProblem(null)
    try {
      const created = createMapController(
        container.current,
        pack,
        {
          onReady: () => settled.current?.(),
          onError: (next) => {
            setProblem(next)
            settled.current?.()
          },
        },
        { offlineMaps },
      )
      controller.current = created
      return () => {
        controller.current = null
        created.destroy()
      }
    } catch (error) {
      console.error('[map]', error)
      setProblem('map')
      settled.current?.()
    }
  }, [pack, offlineMaps])

  // Declared after the effect above, so the controller exists.
  useEffect(() => {
    controller.current?.setView(view)
  }, [view, pack, offlineMaps])
  useEffect(() => {
    controller.current?.setLayers(layers)
  }, [layers, pack, offlineMaps])
  useEffect(() => {
    controller.current?.setSegment(from, to)
  }, [from, to, pack, offlineMaps])
  useEffect(
    () => cursor.subscribe(() => controller.current?.showCursor(cursor.get())),
    [cursor],
  )

  return (
    <MapContext.Provider value={context}>
      <ul className="px-4 py-2 text-sm">
        {notices(pack).map((text) => (
          <li key={String(text)}>{text}</li>
        ))}
      </ul>
      {problem && (
        <p role="alert" className="px-4 py-2 text-sm font-semibold">
          {problem === 'hazards'
            ? 'Hazard layers could not load.'
            : problem === 'basemap'
            ? 'The basemap could not load.'
            : 'Some of the map could not load. Check your connection and reload.'}
        </p>
      )}
      {!blank && (
        <div role="group" aria-label="Map view" className="flex gap-2 px-4 pb-2">
          {MAP_VIEWS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setParams({ view: option })}
              className={`min-h-11 min-w-16 rounded border px-3 ${view === option ? 'bg-black text-white dark:bg-white dark:text-black' : ''}`}
            >
              {VIEW_LABELS[option]}
            </button>
          ))}
        </div>
      )}
      <LayerSheet
        view={view}
        offline={blank}
        layers={layers}
        onChange={(next) => setParams({ layers: next })}
      />
      {['landslide', 'debris', 'flood'].some((id) => layers.includes(id)) && (
        <p className="px-4 pb-2 text-xs">
          Hazard colours run from low (light) to high (dark): landslide orange, debris flow pink, flood
          blue. Modelled by NOAH for land-use planning, not hiking. A blank area does not mean safe.
        </p>
      )}
      <div
        ref={container}
        role="region"
        aria-label={`Map of ${pack.route.name}`}
        style={{ width: '100%', height: '55dvh', minHeight: 280 }}
      />
      <ProfilePanel from={from} to={to} onSelect={(a, b) => setParams({ from: a, to: b })} />
      <ForecastPanel slug={pack.route.slug} />
    </MapContext.Provider>
  )
}
