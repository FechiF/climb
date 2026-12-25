import { describe, expect, it } from 'vitest'
import { classifyStop, type StopInput } from '../../src/lib/stops/classifyStop'
import { DEFAULT_STOP_RULES, resolveStopRules, stopRulesError } from '../../src/lib/stops/rules'

const at = (h: number, m = 0) => h * 60 + m
const type = (input: StopInput) => classifyStop(input).type
const camp = (durationMin: number, arrivalMinute?: number) =>
  classifyStop({ durationMin, arrivalMinute }).campConfidence

describe('classifyStop', () => {
  it('uses the duration boundaries', () => {
    expect(type({ durationMin: 8 })).toBe('regroup')
    expect(type({ durationMin: 8.5 })).toBe('rest')
    expect(type({ durationMin: 15 })).toBe('rest')
    expect(type({ durationMin: 16 })).toBe('long-rest')
    expect(type({ durationMin: 60 })).toBe('long-rest')
    expect(type({ durationMin: 239, objective: 'Training Climb' })).toBe('lecture')
    expect(type({ durationMin: 240 })).toBe('camp')
  })

  it('infers a lecture only for training climbs', () => {
    expect(type({ durationMin: 61, objective: 'Training Climb' })).toBe('lecture')
    expect(type({ durationMin: 61, objective: 'Induction' })).toBe('long-rest')
    expect(type({ durationMin: 61, objective: null })).toBe('long-rest')
    expect(type({ durationMin: 61 })).toBe('long-rest')
  })

  it('rates camp confidence by time spent at night', () => {
    expect(camp(239, at(20))).toBe(null)
    expect(camp(600, at(19))).toBe('high')
    expect(camp(270, at(11))).toBe('low') // long summit lunch
    expect(camp(245, at(18))).toBe('low') // only 5 minutes of night
    expect(camp(240, at(20))).toBe('high') // exactly 2 hours of night
    expect(camp(300, at(1))).toBe('high') // arrives after midnight
    expect(camp(1800, at(12))).toBe('high') // spans the following night
    expect(camp(600)).toBe('low') // arrival unknown
  })

  it('lets location hints override duration', () => {
    expect(type({ durationMin: 3, waypointTypes: ['water'] })).toBe('water')
    expect(type({ durationMin: 90, waypointTypes: ['water', 'summit'] })).toBe('summit')
    expect(type({ durationMin: 5, waypointTypes: ['campsite'] })).toBe('regroup')
    expect(type({ durationMin: 600, waypointTypes: ['campsite', 'water'] })).toBe('camp')
  })

  it('keeps the camp suggestion on an overnight summit stop', () => {
    const stop = { durationMin: 600, arrivalMinute: at(19), waypointTypes: ['summit'] }
    expect(classifyStop(stop)).toEqual({ type: 'summit', basis: 'hint', campConfidence: 'high' })
  })

  it('follows edited settings', () => {
    const rules = { ...DEFAULT_STOP_RULES, regroupMaxMin: 5 }
    expect(classifyStop({ durationMin: 7 }, rules).type).toBe('rest')
  })

  it('rejects invalid durations', () => {
    expect(() => classifyStop({ durationMin: -1 })).toThrow()
    expect(() => classifyStop({ durationMin: NaN })).toThrow()
  })
})

describe('stop rules', () => {
  it('fills missing values with defaults', () => {
    expect(resolveStopRules({ restMaxMin: 20, campMinMin: null })).toEqual({
      ...DEFAULT_STOP_RULES,
      restMaxMin: 20,
    })
  })

  it('rejects inconsistent settings', () => {
    expect(stopRulesError(DEFAULT_STOP_RULES)).toBe(null)
    const bad = [
      { restMaxMin: 8 },
      { regroupMaxMin: 0 },
      { nightStartHour: 24 },
      { nightEndHour: 22 },
      { minNightOverlapMin: 600 },
    ]
    for (const change of bad) {
      expect(stopRulesError({ ...DEFAULT_STOP_RULES, ...change }) === null).toBe(false)
    }
  })
})
