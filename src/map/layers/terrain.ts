import type { Map } from 'maplibre-gl'
import { DEM_MAXZOOM, registerProtocols } from '../core/protocols'
import type { MapView } from '../state/params'

const HILLSHADE = 'climb-hillshade'
const LINES = 'climb-contours'
const LABELS = 'climb-contour-labels'
const DEM_SHADE = 'climb-dem-shade'
const DEM_3D = 'climb-dem-3d'
const CONTOURS = 'climb-contour-source'

export function addTerrain(map: Map) {
  const dem = registerProtocols()
  const raster = {
    type: 'raster-dem' as const,
    tiles: [dem.sharedDemProtocolUrl],
    encoding: 'terrarium' as const,
    tileSize: 512,
    maxzoom: DEM_MAXZOOM,
    attribution: '<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>',
  }
  map.addSource(DEM_SHADE, raster)
  map.addSource(DEM_3D, raster) // separate sources for hillshade and 3D render better
  map.addSource(CONTOURS, {
    type: 'vector',
    tiles: [
      dem.contourProtocolUrl({
        // zoom: [minor, major] in metres. 30 m data does not support finer than 50.
        thresholds: { 11: [100, 500], 13: [50, 250] },
        elevationKey: 'ele',
        levelKey: 'level',
        contourLayer: 'contours',
      }),
    ],
    maxzoom: 15,
  })

  // Under the basemap labels.
  const before = map.getStyle().layers.find((l) => l.type === 'symbol')?.id
  map.addLayer(
    {
      id: HILLSHADE,
      type: 'hillshade',
      source: DEM_SHADE,
      paint: { 'hillshade-exaggeration': 0.4 },
    },
    before,
  )
  map.addLayer(
    {
      id: LINES,
      type: 'line',
      source: CONTOURS,
      'source-layer': 'contours',
      paint: {
        'line-color': '#8b6b4a',
        'line-opacity': 0.6,
        'line-width': ['match', ['get', 'level'], 1, 1.2, 0.6],
      },
    },
    before,
  )
  map.addLayer({
    id: LABELS,
    type: 'symbol',
    source: CONTOURS,
    'source-layer': 'contours',
    filter: ['>', ['get', 'level'], 0],
    layout: {
      'symbol-placement': 'line',
      'text-font': ['Noto Sans Regular'],
      'text-size': 11,
      'text-field': ['concat', ['number-format', ['get', 'ele'], {}], ' m'],
    },
    paint: { 'text-color': '#5c4630', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
  })
}

/** Terrain overlays show in Topo and 3D only. Does not move the camera. */
export function applyTerrainLayers(map: Map, view: MapView, visible: readonly string[]) {
  const show = (ids: string[], on: boolean) =>
    ids.forEach((id) => map.setLayoutProperty(id, 'visibility', on && view !== '2d' ? 'visible' : 'none'))
  show([HILLSHADE], visible.includes('hillshade'))
  show([LINES, LABELS], visible.includes('contours'))
}

export function applyView(map: Map, view: MapView) {
  const is3d = view === '3d'
  map.setTerrain(is3d ? { source: DEM_3D, exaggeration: 1 } : null)
  if (is3d) {
    map.dragRotate.enable()
    map.touchZoomRotate.enableRotation()
    map.touchPitch.enable()
    map.keyboard.enableRotation()
    map.easeTo({ pitch: 60 })
  } else {
    map.dragRotate.disable()
    map.touchZoomRotate.disableRotation()
    map.touchPitch.disable()
    map.keyboard.disableRotation()
    map.easeTo({ pitch: 0, bearing: 0 })
  }
}
