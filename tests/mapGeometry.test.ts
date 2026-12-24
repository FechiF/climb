import assert from 'node:assert/strict'
import { mapPoints, packBounds, routeFeature } from '../src/map/data/geometry'
import type { RoutePack } from '../src/map/data/schema'

const pack = {
  route: { jumpoff: { name: 'Hall', point: [120.4, 14.6] }, exit: null },
  track: { lines: [[[120.41, 14.59, 10], [120.5, 14.7, 900]]] },
  waypoints: [],
} as unknown as RoutePack

assert.deepEqual(mapPoints(pack).map((p) => p.kind), ['jumpoff-exit'])
assert.deepEqual(packBounds(pack), [[120.4, 14.59], [120.5, 14.7]])
assert.equal(routeFeature(pack)?.geometry.coordinates[0].length, 2)

const traverse = { ...pack, route: { jumpoff: pack.route.jumpoff, exit: { name: null, point: null } } } as RoutePack
assert.deepEqual(mapPoints(traverse).map((p) => p.kind), ['jumpoff'])

const empty = { route: { jumpoff: { name: null, point: null }, exit: null }, track: null, waypoints: [] } as unknown as RoutePack
assert.equal(packBounds(empty), null)
assert.equal(routeFeature(empty), null)
console.log('geometry: all assertions passed')
