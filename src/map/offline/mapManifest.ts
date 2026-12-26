import { z } from 'zod'

export const MAP_FILES = ['basemap.pmtiles', 'terrain.pmtiles'] as const

const lngLat = z.tuple([z.number(), z.number()])
/** Written by scripts/build-route-extracts.ts, one per route. */
export const mapManifestSchema = z.object({
  slug: z.string(),
  builtAt: z.string(),
  /** How far the map may be panned: [[west, south], [east, north]] */
  bounds: z.tuple([lngLat, lngLat]),
  files: z.object({ 'basemap.pmtiles': z.number().positive(), 'terrain.pmtiles': z.number().positive() }),
})
export type MapManifest = z.infer<typeof mapManifestSchema>
export type LocalMaps = { key: string; basemap: File; terrain: File; bounds: MapManifest['bounds'] }
