/** Browser only: import through components/ClimbMapLoader. */
import { Map, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl'
import { packBounds } from '../data/geometry'
import type { RoutePack } from '../data/schema'
import { createRouteLayer } from '../layers/route'
import { createWaypointLayer } from '../layers/waypoints'

// MapLibre 6 needs the worker URL when bundled.
setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

type Events = { onReady(): void; onError(): void }

/** One controller per mounted map. No module-level map state. */
export function createMapController(container: HTMLElement, pack: RoutePack, events: Events) {
  const bounds = packBounds(pack)
  const map = new Map({
    container,
    style: STYLE_URL,
    ...(bounds
      ? { bounds, fitBoundsOptions: { padding: 40, maxZoom: 15 } }
      : { center: [122, 12.5] as [number, number], zoom: 5 }),
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  })
  map.touchZoomRotate.disableRotation()
  map.keyboard.disableRotation()
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
  map.addControl(new ScaleControl(), 'bottom-left')

  const layers = [createRouteLayer(), createWaypointLayer()]
  let loaded = false
  let destroyed = false

  map.on('error', (event) => {
    console.error('[map]', event.error)
    // A single missing tile after loading is not worth a message.
    if (!loaded) events.onError()
  })
  map.once('load', () => {
    loaded = true
    layers.forEach((layer) => layer.add(map, pack))
    events.onReady()
  })

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      if (loaded) layers.forEach((layer) => layer.remove(map))
      map.remove() // releases listeners, controls, WebGL context and workers
    },
  }
}
