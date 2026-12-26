import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { bufferBounds } from '../../src/map/data/geometry'
import { makeGetTile } from '../../src/map/offline/localDem'
import { mapManifestSchema } from '../../src/map/offline/mapManifest'

describe('offline map', () => {
  it('requires both files in a manifest', () => {
    const m = { slug: 'a', builtAt: 'x', bounds: [[120, 14], [121, 15]], files: { 'basemap.pmtiles': 1 } }
    expect(mapManifestSchema.safeParse(m).success).toBe(false)
  })
  it('widens bounds on every side', () => {
    expect(bufferBounds([[120, 14], [121, 15]], 0.5)).toEqual([[119.5, 13.5], [121.5, 15.5]])
  })
  it('reads z, x and y from a tile address', async () => {
    let asked = ''
    const getTile = makeGetTile({ getZxy: async (z, x, y) => ((asked = `${z}/${x}/${y}`), { data: new ArrayBuffer(3) }) })
    const tile = await getTile('local-dem://key-1/12/3415/1878')
    expect(asked).toBe('12/3415/1878')
    expect(tile.data.size).toBe(3)
  })
  it('fails for a missing tile instead of inventing flat ground', async () => {
    const getTile = makeGetTile({ getZxy: async () => undefined })
    let failed = false
    await getTile('local-dem://k/1/1/1').catch(() => (failed = true))
    expect(failed).toBe(true)
  })
  it('caches fonts with the app, and leaves map downloads alone', () => {
    const sandbox: any = { self: { addEventListener() {} }, URL }
    runInNewContext(readFileSync('public/sw.js', 'utf8'), sandbox)
    const how = (p: string) => sandbox.strategy('GET', 'cors', new URL(p, 'https://x.test'), 'https://x.test')
    expect(how('/map-assets/sprites/light.json')).toBe('cache-first')
    expect(how('/offline/map/a/basemap.pmtiles')).toBe(null)
  })
})
