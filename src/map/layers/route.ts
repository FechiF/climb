import type { Map } from 'maplibre-gl'
import { routeFeature } from '../data/geometry'
import type { ClimbLayer } from './types'

const SOURCE = 'climb-route'
const CASING = 'climb-route-casing'
const LINE = 'climb-route-line'

export function createRouteLayer(): ClimbLayer {
  return {
    id: 'route',
    label: 'Route',
    add(map: Map, pack) {
      const data = routeFeature(pack)
      if (!data) return
      // Dashed: not walked by UPM, or not an established route.
      const uncertain = pack.trackKind === 'planned' || pack.route.routeStatus !== 'established'
      const layout = { 'line-cap': 'round' as const, 'line-join': 'round' as const }

      map.addSource(SOURCE, { type: 'geojson', data })
      map.addLayer({
        id: CASING,
        type: 'line',
        source: SOURCE,
        layout,
        paint: { 'line-color': '#ffffff', 'line-width': 7 },
      })
      map.addLayer({
        id: LINE,
        type: 'line',
        source: SOURCE,
        layout,
        paint: {
          'line-color': '#c2410c',
          'line-width': 4,
          ...(uncertain ? { 'line-dasharray': [2, 2] } : {}),
        },
      })
    },
    setVisible(map: Map, visible: boolean) {
      for (const id of [CASING, LINE]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
      }
    },
    remove(map: Map) {
      for (const id of [LINE, CASING]) if (map.getLayer(id)) map.removeLayer(id)
      if (map.getSource(SOURCE)) map.removeSource(SOURCE)
    },
  }
}
