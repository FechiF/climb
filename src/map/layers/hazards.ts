import type { Map } from 'maplibre-gl'

export const ONLINE_HAZARDS = `pmtiles://${process.env.NEXT_PUBLIC_HAZARDS_URL || 'https://huggingface.co/datasets/bettergovph/project-noah-hazard-maps/resolve/main/PMTiles/noah_hazard_maps.pmtiles'}`

/** id, source layer, attribute (1 low, 2 medium, 3 high), colours */
const HAZARDS = [
  ['flood', 'flood_100yr', 'Var', '#93c5fd', '#3b82f6', '#1d4ed8'],
  ['landslide', 'landslide', 'HAZ', '#fde68a', '#f59e0b', '#b45309'],
  ['debris', 'debris_flow', 'HAZ', '#f9a8d4', '#db2777', '#831843'],
] as const

export function addHazards(map: Map, url: string) {
  map.addSource('noah', { type: 'vector', url, attribution: 'UP NOAH via BetterGov (ODbL)' })
  for (const [id, layer, field, low, mid, high] of HAZARDS) {
    map.addLayer({
      id: `noah-${id}`, type: 'fill', source: 'noah', 'source-layer': layer,
      layout: { visibility: 'none' },
      paint: { 'fill-color': ['match', ['get', field], 1, low, 2, mid, 3, high, 'transparent'], 'fill-opacity': 0.5 },
    })
  }
}

export function applyHazards(map: Map, visible: readonly string[]) {
  for (const [id] of HAZARDS) {
    if (map.getLayer(`noah-${id}`)) map.setLayoutProperty(`noah-${id}`, 'visibility', visible.includes(id) ? 'visible' : 'none')
  }
}
