import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HIKING_TIME,
  hikingTimeError,
  resolveHikingTime,
} from '../../src/lib/estimate/hikingTime'

describe('hiking time settings', () => {
  it('falls back to the defaults and rejects bad values', () => {
    expect(resolveHikingTime({ paceFactor: null })).toEqual(DEFAULT_HIKING_TIME)
    expect(resolveHikingTime({ estimateFormula: 'tobler', paceFactor: 1.2 }).paceFactor).toBe(1.2)
    expect(hikingTimeError(DEFAULT_HIKING_TIME)).toBe(null)
    expect(hikingTimeError({ ...DEFAULT_HIKING_TIME, paceFactor: 0 }) === null).toBe(false)
  })
})
