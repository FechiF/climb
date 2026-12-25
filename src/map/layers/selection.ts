import { Marker, type GeoJSONSource, type Map } from 'maplibre-gl'
import type { RoutePack } from '../data/schema'
import { coordinateAt, sliceTrack } from '../data/segment'

const SOURCE = 'climb-segment'
const LINE = 'climb-segment-line'

function dot(label: string, colour: string) {
  const el = document.createElement('div')
  el.textContent = label
  el.style.cssText = `width:20px;height:20px;border-radius:50%;border:2px solid #fff;background:${colour};color:#fff;font:700 11px/16px system-ui,sans-serif;text-align:center;pointer-events:none`
  return el
}

/** Highlighted segment, its ends, and the chart cursor. */
export function createSelection(map: Map, pack: RoutePack) {
  const { track } = pack
  let ends: Marker[] = []
  let cursor: Marker | null = null
  const data = (lines: number[][][]) => ({
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'MultiLineString' as const, coordinates: lines },
  })
  const clearEnds = () => {
    ends.forEach((m) => m.remove())
    ends = []
  }

  return {
    add() {
      map.addSource(SOURCE, { type: 'geojson', data: data([]) })
      map.addLayer({
        id: LINE,
        type: 'line',
        source: SOURCE,
        paint: { 'line-color': '#f59e0b', 'line-width': 6 },
      })
    },
    update(from: number | null, to: number | null) {
      if (!track) return
      const lines = from !== null && to !== null ? sliceTrack(track, from, to) : []
      ;(map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(data(lines))
      clearEnds()
      ends = [from, to].flatMap((d, i) =>
        d === null
          ? []
          : [new Marker({ element: dot(i ? 'B' : 'A', '#111111') }).setLngLat(coordinateAt(track, d)).addTo(map)],
      )
    },
    showCursor(d: number | null) {
      if (!track || d === null) {
        cursor?.remove()
        cursor = null
        return
      }
      const at = coordinateAt(track, d)
      if (cursor) cursor.setLngLat(at)
      else cursor = new Marker({ element: dot('', '#2563eb') }).setLngLat(at).addTo(map)
    },
    remove() {
      clearEnds()
      cursor?.remove()
      cursor = null
    },
  }
}
