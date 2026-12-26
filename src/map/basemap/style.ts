import { layers, namedFlavor } from '@protomaps/basemaps'
import type { StyleSpecification } from 'maplibre-gl'

/** Your own extract. Do not point this at build.protomaps.com. */
const BASEMAP_URL = process.env.NEXT_PUBLIC_BASEMAP_URL || '/basemap/pilot.pmtiles'
/** Fonts and icons, downloaded by scripts/fetch-map-assets.mjs */
const ASSETS = '/map-assets'

/** `localUrl` is a pmtiles:// address of a saved file. */
export function basemapStyle(localUrl?: string): StyleSpecification {
  const { origin } = window.location
  const url = localUrl ?? `pmtiles://${new URL(BASEMAP_URL, origin)}`
  return {
    version: 8,
    glyphs: `${origin}${ASSETS}/fonts/{fontstack}/{range}.pbf`,
    sprite: `${origin}${ASSETS}/sprites/light`,
    sources: {
      protomaps: {
        type: 'vector',
        url,
        attribution: 'Protomaps © OpenStreetMap',
      },
    },
    layers: layers('protomaps', namedFlavor('light'), { lang: 'en' }),
  }
}
