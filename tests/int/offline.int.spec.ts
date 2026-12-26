import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { toGpx } from '../../src/map/data/gpxExport'
import type { RoutePack } from '../../src/map/data/schema'
import { offlineRecordSchema } from '../../src/map/offline/record'

const pack: RoutePack = {
  schemaVersion: 1,
  generatedAt: '2026-12-25T00:00:00.000Z',
  route: {
    slug: 'pilot', name: 'A <b> & "c"', routeStatus: 'established', difficultyLevel: null,
    restricted: false, observedOn: null, verifiedOn: null,
    jumpoff: { name: 'Hall', point: [120.4, 14.6] }, exit: null,
  },
  trackKind: 'planned',
  track: {
    lines: [[[120.4, 14.6, 10], [120.41, 14.61, 20]]],
    profile: { distanceM: [0, 1500], elevationM: [10, 20], gainM: [0, 10], lossM: [0, 0], minutes: [0, 19] },
  },
  waypoints: [],
}

describe('GPX export', () => {
  const gpx = toGpx(pack)
  it('writes lat and lon the right way round, with elevation', () => {
    expect(gpx.includes('<trkpt lat="14.6" lon="120.4"><ele>10</ele></trkpt>')).toBe(true)
  })
  it('escapes names and labels a track UPM did not walk', () => {
    expect(gpx.includes('<b>')).toBe(false)
    expect(gpx.includes('not walked by UPM')).toBe(true)
  })
  it('includes the jump-off', () => {
    expect(gpx.includes('<wpt lat="14.6" lon="120.4">')).toBe(true)
  })
})

describe('saved record', () => {
  const record = { slug: 'pilot', savedAt: '2026-12-25', shellUrls: [], pack }
  it('accepts a current record', () => {
    expect(offlineRecordSchema.safeParse(record).success).toBe(true)
  })
  it('rejects a copy saved with another schema version', () => {
    expect(offlineRecordSchema.safeParse({ ...record, pack: { ...pack, schemaVersion: 0 } }).success).toBe(false)
  })
})

describe('service worker routing', () => {
  const sandbox: any = { self: { addEventListener() {} }, URL }
  runInNewContext(readFileSync('public/sw.js', 'utf8'), sandbox)
  const how = (path: string, mode = 'navigate', method = 'GET') =>
    sandbox.strategy(method, mode, new URL(path, 'https://x.test'), 'https://x.test')

  it('serves the saved page from cache unless saving', () => {
    expect(how('/offline?route=a')).toBe('cache-first')
    expect(how('/offline?route=a&save=1')).toBe('network-first')
  })
  it('falls back for other pages', () => {
    expect(how('/routes/a')).toBe('fallback')
  })
  it('leaves admin, API, pack and write requests alone', () => {
    expect(how('/admin')).toBe(null)
    expect(how('/api/users/me', 'cors')).toBe(null)
    expect(how('/offline/pack/a', 'cors')).toBe(null)
    expect(how('/offline', 'navigate', 'POST')).toBe(null)
  })
})
