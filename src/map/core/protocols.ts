/**
 * MapLibre protocols are global, so they are registered once per page load and
 * deliberately kept: creating them per map would pile up workers and caches.
 */
import * as maplibregl from 'maplibre-gl'
import mlcontour from 'maplibre-contour'
import { Protocol } from 'pmtiles'

const DEM_URL =
  process.env.NEXT_PUBLIC_DEM_URL || 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'
export const DEM_MAXZOOM = 12

let dem: InstanceType<typeof mlcontour.DemSource> | undefined

/** MapLibre 6 needs the worker URL when bundled. Also cached for offline use. */
export const workerUrl = () =>
  new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString()

export function registerProtocols() {
  if (dem) return dem
  maplibregl.setWorkerUrl(workerUrl())
  maplibregl.addProtocol('pmtiles', new Protocol().tile)
  dem = new mlcontour.DemSource({
    url: DEM_URL,
    encoding: 'terrarium',
    maxzoom: DEM_MAXZOOM,
    worker: true,
  })
  dem.setupMaplibre(maplibregl)
  return dem
}
