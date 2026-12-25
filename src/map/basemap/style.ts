import { layers, namedFlavor } from '@protomaps/basemaps'
import type { StyleSpecification } from 'maplibre-gl'

/** Your own extract. Do not point this at build.protomaps.com. */
const BASEMAP_URL = process.env.NEXT_PUBLIC_BASEMAP_URL || '/basemap/pilot.pmtiles'
/** Hosted for now. Self-host these with the offline map (Phase 4). */
const ASSETS = 'https://protomaps.github.io/basemaps-assets'

export function basemapStyle(): StyleSpecification {
  const url = new URL(BASEMAP_URL, window.location.origin).toString()
  return {
    version: 8,
    glyphs: `${ASSETS}/fonts/{fontstack}/{range}.pbf`,
    sprite: `${ASSETS}/sprites/v4/light`,
    sources: {
      protomaps: {
        type: 'vector',
        url: `pmtiles://${url}`,
        attribution: 'Protomaps © OpenStreetMap',
      },
    },
    layers: layers('protomaps', namedFlavor('light'), { lang: 'en' }),
  }
}
