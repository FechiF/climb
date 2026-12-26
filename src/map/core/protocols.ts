/**
 * MapLibre protocols are global, so they are registered once per page load and
 * deliberately kept: creating them per map would pile up workers and caches.
 */
import * as maplibregl from 'maplibre-gl'
import mlcontour from 'maplibre-contour'
import { FileSource, PMTiles, Protocol } from 'pmtiles'
import { makeGetTile } from '../offline/localDem'
import type { LocalMaps } from '../offline/mapManifest'

const DEM_URL =
  process.env.NEXT_PUBLIC_DEM_URL || 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'
export const DEM_MAXZOOM = 12

export type Dem = InstanceType<typeof mlcontour.DemSource>

/** MapLibre 6 needs the worker URL when bundled. Also cached for offline use. */
export const workerUrl = () =>
  new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString()

let pmtiles: Protocol | undefined
function setup() {
  if (pmtiles) return pmtiles
  maplibregl.setWorkerUrl(workerUrl())
  pmtiles = new Protocol()
  maplibregl.addProtocol('pmtiles', pmtiles.tile)
  return pmtiles
}

let online: Dem | undefined
export function registerProtocols(): Dem {
  setup()
  if (online) return online
  online = new mlcontour.DemSource({
    url: DEM_URL,
    encoding: 'terrarium',
    maxzoom: DEM_MAXZOOM,
    worker: true,
  })
  online.setupMaplibre(maplibregl)
  return online
}

/** Registers the saved hazard file and returns its address. */
export function addArchive(file: File) {
  setup().add(new PMTiles(new FileSource(file)))
  return `pmtiles://${file.name}`
}

const local = new globalThis.Map<string, { basemapUrl: string; dem: Dem }>()

export function openLocalMaps(maps: LocalMaps) {
  const protocol = setup()
  const existing = local.get(maps.key)
  if (existing) return existing

  protocol.add(new PMTiles(new FileSource(maps.basemap)))
  const pattern = `local-dem://${maps.key}/{z}/{x}/{y}`
  const options = { encoding: 'terrarium' as const, maxzoom: DEM_MAXZOOM }
  // worker: false, because a custom tile reader cannot be sent to a worker.
  const dem = new mlcontour.DemSource({ ...options, url: pattern, id: `dem-local${local.size}`, worker: false })
  dem.manager = new mlcontour.LocalDemManager({
    ...options,
    demUrlPattern: pattern,
    cacheSize: 50,
    timeoutMs: 10_000,
    getTile: makeGetTile(new PMTiles(new FileSource(maps.terrain))),
  })
  dem.setupMaplibre(maplibregl)

  const opened = { basemapUrl: `pmtiles://${maps.basemap.name}`, dem }
  local.set(maps.key, opened)
  return opened
}
