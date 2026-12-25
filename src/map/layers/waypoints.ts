import { Marker, Popup, type Map } from 'maplibre-gl'
import { mapPoints, type MapPoint } from '../data/geometry'
import type { ClimbLayer } from './types'

const COLOURS: Record<MapPoint['kind'], string> = {
  jumpoff: '#15803d',
  'jumpoff-exit': '#15803d',
  exit: '#b91c1c',
  waypoint: '#1d4ed8',
}

/** A 44 px touch target around a smaller visible dot. */
function markerElement(point: MapPoint) {
  // A div on purpose: MapLibre adds the keyboard handling, and a <button> would toggle twice.
  const target = document.createElement('div')
  target.setAttribute('aria-label', point.title)
  target.style.cssText =
    'width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:pointer'

  const dot = document.createElement('span')
  dot.textContent = point.symbol
  dot.style.cssText = `width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:${COLOURS[point.kind]};color:#fff;font:700 13px/22px system-ui,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.4)`
  target.append(dot)
  return target
}

function popupContent(point: MapPoint) {
  const box = document.createElement('div')
  box.style.cssText = 'color:#111;white-space:pre-line;overflow-wrap:anywhere'
  // textContent, never HTML: names and notes are user input.
  box.textContent = [point.title, ...point.lines].join('\n')
  return box
}

export function createWaypointLayer(): ClimbLayer {
  let markers: Marker[] = []
  return {
    id: 'waypoints',
    label: 'Jump-off, exit and waypoints',
    add(map: Map, pack) {
      markers = mapPoints(pack).map((point) =>
        new Marker({ element: markerElement(point) })
          .setLngLat(point.lngLat)
          .setPopup(new Popup({ offset: 16 }).setDOMContent(popupContent(point)))
          .addTo(map),
      )
    },
    setVisible(_map: Map, visible: boolean) {
      markers.forEach((marker) => {
        marker.getElement().style.display = visible ? 'flex' : 'none'
      })
    },
    remove() {
      markers.forEach((marker) => marker.remove())
      markers = []
    },
  }
}
