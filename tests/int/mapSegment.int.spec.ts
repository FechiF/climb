import { describe, expect, it } from 'vitest'
import type { Track } from '../../src/map/data/schema'
import { coordinateAt, formatMinutes, segmentStats, sliceTrack } from '../../src/map/data/segment'
import { createCursorStore } from '../../src/map/state/cursorStore'

// 1 km up 300 m, then 1 km down 100 m
const track: Track = {
  lines: [[[120, 14], [120.01, 14], [120.02, 14]]],
  profile: {
    distanceM: [0, 1000, 2000],
    elevationM: [100, 400, 300],
    gainM: [0, 300, 300],
    lossM: [0, 0, 100],
    minutes: [0, 42, 54],
  },
}
const p = track.profile

describe('segmentStats', () => {
  it('matches the stored Naismith total over the whole route', () => {
    expect(segmentStats(p, 0, 2000)).toEqual({ distanceM: 2000, gainM: 300, lossM: 100, minutes: 54, reverse: false })
  })
  it('swaps ascent and descent when walking back', () => {
    expect(segmentStats(p, 2000, 0)).toEqual({ distanceM: 2000, gainM: 100, lossM: 300, minutes: 34, reverse: true })
  })
  it('interpolates between points', () => {
    expect(segmentStats(p, 500, 1500)).toEqual({ distanceM: 1000, gainM: 150, lossM: 50, minutes: 27, reverse: false })
  })
  it('clamps out-of-range values from a hand-edited URL', () => {
    expect(segmentStats(p, -500, 99999).distanceM).toBe(2000)
  })
  it('reports unknown, not zero, without elevation', () => {
    const flat = { ...p, elevationM: null, gainM: null, lossM: null, minutes: null }
    expect(segmentStats(flat, 0, 1000)).toEqual({ distanceM: 1000, gainM: null, lossM: null, minutes: null, reverse: false })
  })
})

describe('map geometry for a segment', () => {
  it('finds a coordinate by distance', () => {
    expect(coordinateAt(track, 500)[0]).toBeCloseTo(120.005)
  })
  it('slices the track at both ends', () => {
    const [line] = sliceTrack(track, 1500, 500)
    expect(line.length).toBe(3)
    expect(line[0][0]).toBeCloseTo(120.005)
    expect(line[2][0]).toBeCloseTo(120.015)
  })
  it('keeps track gaps', () => {
    const gap: Track = {
      lines: [[[120, 14], [120.01, 14]], [[121, 14], [121.01, 14]]],
      profile: { ...p, distanceM: [0, 1000, 1000, 2000], elevationM: null, gainM: null, lossM: null, minutes: null },
    }
    expect(sliceTrack(gap, 500, 1500).length).toBe(2)
    expect(sliceTrack(gap, 0, 1000).length).toBe(1)
  })
})

describe('small helpers', () => {
  it('formats time', () => {
    expect(formatMinutes(54)).toBe('54 min')
    expect(formatMinutes(125)).toBe('2 h 5 min')
  })
  it('notifies cursor subscribers only on change', () => {
    const store = createCursorStore()
    let calls = 0
    const stop = store.subscribe(() => calls++)
    store.set(1)
    store.set(1)
    stop()
    store.set(2)
    expect(calls).toBe(1)
  })
})
