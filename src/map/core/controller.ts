/** Browser only: import through components/ClimbMapLoader. */
import { Map, NavigationControl, ScaleControl } from 'maplibre-gl'
import { basemapStyle } from '../basemap/style'
import { packBounds } from '../data/geometry'
import type { RoutePack } from '../data/schema'
import { createRouteLayer } from '../layers/route'
import { addTerrain, applyView } from '../layers/terrain'
import { createWaypointLayer } from '../layers/waypoints'
import type { MapView } from '../state/params'
import { registerProtocols } from './protocols'

export type MapProblem = 'map' | 'basemap'
type Events = { onError(problem: MapProblem): void }

/** One controller per mounted map. No module-level map state. */
export function createMapController(container: HTMLElement, pack: RoutePack, events: Events) {
  registerProtocols()
  const bounds = packBounds(pack)
  const map = new Map({
    container,
    style: basemapStyle(),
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
  let view: MapView = '2d'
  let loaded = false
  let destroyed = false

  map.on('error', (event) => {
    console.error('[map]', event.error)
    // A broken basemap file stays reported. Other late tile errors are not worth a message.
    if ((event as { sourceId?: string }).sourceId === 'protomaps') events.onError('basemap')
    else if (!loaded) events.onError('map')
  })
  map.once('load', () => {
    loaded = true
    addTerrain(map) // first, so the route draws above it
    layers.forEach((layer) => layer.add(map, pack))
    applyView(map, view)
  })

  return {
    setView(next: MapView) {
      view = next
      if (loaded && !destroyed) applyView(map, view)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      if (loaded) layers.forEach((layer) => layer.remove(map))
      map.remove() // releases listeners, controls, WebGL context and map sources
    },
  }
}
