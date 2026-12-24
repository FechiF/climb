// lib/stops/rules.ts
/** Pure module: safe to import in the browser for offline use. */
export type StopRules = {
  regroupMaxMin: number
  restMaxMin: number
  longRestMaxMin: number
  campMinMin: number
  /** Local hour (0–23) */
  nightStartHour: number
  nightEndHour: number
  /** Minutes inside the night window needed for high camp confidence */
  minNightOverlapMin: number
}

export const DEFAULT_STOP_RULES: StopRules = {
  regroupMaxMin: 8,
  restMaxMin: 15,
  longRestMaxMin: 60,
  campMinMin: 240,
  nightStartHour: 22,
  nightEndHour: 4,
  minNightOverlapMin: 120,
}

/** Fills anything missing (e.g. a global that was never saved) with the defaults. */
export function resolveStopRules(
  input?: { [K in keyof StopRules]?: number | null } | null,
): StopRules {
  const rules = { ...DEFAULT_STOP_RULES }
  for (const key of Object.keys(rules) as (keyof StopRules)[]) {
    const value = input?.[key]
    if (typeof value === 'number' && Number.isFinite(value)) rules[key] = value
  }
  return rules
}

export const nightLengthMin = (r: StopRules) => ((r.nightEndHour - r.nightStartHour + 24) % 24) * 60

/** Returns why the settings are inconsistent, or null if they are usable. */
export function stopRulesError(r: StopRules): string | null {
  const limits = [r.regroupMaxMin, r.restMaxMin, r.longRestMaxMin, r.campMinMin]
  if (limits[0] <= 0 || limits.some((v, i) => i > 0 && v <= limits[i - 1])) {
    return 'Durations must be above zero and increase: regroup, rest, long rest, camp.'
  }
  const hour = (h: number) => Number.isInteger(h) && h >= 0 && h <= 23
  if (!hour(r.nightStartHour) || !hour(r.nightEndHour) || r.nightStartHour === r.nightEndHour) {
    return 'Night hours must be two different whole hours from 0 to 23.'
  }
  if (r.minNightOverlapMin <= 0 || r.minNightOverlapMin > nightLengthMin(r)) {
    return 'Night overlap must be above zero and no longer than the night itself.'
  }
  return null
}
