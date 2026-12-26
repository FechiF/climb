/** Browser only: import through components/ClimbMapLoader. */
import { Map, NavigationControl, ScaleControl } from 'maplibre-gl'
import { basemapStyle } from '../basemap/style'
import { packBounds } from '../data/geometry'
import type { RoutePack } from '../data/schema'
import { createRouteLayer } from '../layers/route'
import { addHazards, applyHazards, ONLINE_HAZARDS } from '../layers/hazards'
import { createSelection } from '../layers/selection'
import { addTerrain, applyTerrainLayers, applyView } from '../layers/terrain'
import { createWaypointLayer } from '../layers/waypoints'
import { MAP_LAYERS, type MapView } from '../state/params'
import type { LocalMaps } from '../offline/mapManifest'
import { addArchive, openLocalMaps, registerProtocols } from './protocols'

export type MapProblem = 'map' | 'basemap' | 'hazards'
type Events = { onReady?(): void; onError(problem: MapProblem): void }
/**
 * offlineMaps: undefined = online map. null = offline without saved map files
 * (plain background). Otherwise the saved basemap and terrain are used.
 */
type Options = { offlineMaps?: LocalMaps | null }
const BLANK_STYLE = {
  version: 8 as const,
  sources: {},
  layers: [{ id: 'background', type: 'background' as const, paint: { 'background-color': '#eef1ea' } }],
}

/** One controller per mounted map. No module-level map state. */
export function createMapController(container: HTMLElement, pack: RoutePack, events: Events, { offlineMaps }: Options = {}) {
  const blank = offlineMaps === null
  const saved = offlineMaps ? openLocalMaps(offlineMaps) : null
  const dem = blank ? null : (saved?.dem ?? registerProtocols())
  const bounds = packBounds(pack)
  const map = new Map({
    container,
    style: blank ? BLANK_STYLE : basemapStyle(saved?.basemapUrl),
    // Stay inside the saved area.
    ...(offlineMaps ? { maxBounds: offlineMaps.bounds, minZoom: 10 } : {}),
    ...(bounds
      ? { bounds, fitBoundsOptions: { padding: 40, maxZoom: 15 } }
      : { center: [122, 12.5] as [number, number], zoom: 5 }),
    dragRotate: false,
    touchPitch: false,
  })
  map.touchZoomRotate.disableRotation()
  map.keyboard.disableRotation()
  map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
  map.addControl(new ScaleControl(), 'bottom-left')

  const layers = [createRouteLayer(), createWaypointLayer()]
  const hazardsUrl =
    offlineMaps === undefined ? ONLINE_HAZARDS : saved && offlineMaps?.hazards ? addArchive(offlineMaps.hazards) : null
  const selection = createSelection(map, pack)
  let view: MapView = '2d'
  let visible: readonly string[] = MAP_LAYERS.map((l) => l.id)
  let segment: [number | null, number | null] = [null, null]
  let loaded = false
  let destroyed = false

  map.on('error', (event) => {
    console.error('[map]', event.error)
    // A broken basemap file stays reported. Other late tile errors are not worth a message.
    if ((event as { sourceId?: string }).sourceId === 'protomaps') events.onError('basemap')
    else if ((event as { sourceId?: string }).sourceId === 'noah') events.onError('hazards')
    else if (!loaded) events.onError('map')
  })
  const applyLayers = () => {
    if (!blank) applyTerrainLayers(map, view, visible)
    applyHazards(map, visible)
    layers.forEach((layer) => layer.setVisible(map, visible.includes(layer.id)))
  }

  map.once('load', () => {
    loaded = true
    if (dem) addTerrain(map, dem) // first, so the route draws above it
    if (hazardsUrl) addHazards(map, hazardsUrl) // below the route
    layers.forEach((layer) => layer.add(map, pack))
    selection.add()
    selection.update(...segment)
    if (!blank) applyView(map, view)
    applyLayers()
    events.onReady?.()
  })

  return {
    setView(next: MapView) {
      if (next === view) return
      view = next
      if (!loaded || destroyed) return
      if (blank) return
      applyView(map, view)
      applyLayers()
    },
    setLayers(next: readonly string[]) {
      visible = next
      if (loaded && !destroyed) applyLayers()
    },
    setSegment(from: number | null, to: number | null) {
      segment = [from, to]
      if (loaded && !destroyed) selection.update(from, to)
    },
    showCursor(distance: number | null) {
      if (loaded && !destroyed) selection.showCursor(distance)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      if (loaded) {
        selection.remove()
        layers.forEach((layer) => layer.remove(map))
      }
      map.remove() // releases listeners, controls, WebGL context and map sources
    },
  }
}
