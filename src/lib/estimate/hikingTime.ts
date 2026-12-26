/** The one source of the preferred formula and pace factor. Pure: works offline. */
export const HIKING_FORMULAS = ['naismith', 'tobler'] as const
export type Formula = (typeof HIKING_FORMULAS)[number]
export type HikingTimeSettings = { estimateFormula: Formula; paceFactor: number }

/** Hand-set for now; not yet calibrated against climbs. */
export const DEFAULT_HIKING_TIME: HikingTimeSettings = {
  estimateFormula: 'naismith',
  paceFactor: 1,
}

/** Fills anything missing (e.g. a global that was never saved) with the defaults. */
export function resolveHikingTime(
  input?: { estimateFormula?: string | null; paceFactor?: number | null } | null,
): HikingTimeSettings {
  return {
    estimateFormula: (input?.estimateFormula ??
      DEFAULT_HIKING_TIME.estimateFormula) as Formula,
    paceFactor: input?.paceFactor ?? DEFAULT_HIKING_TIME.paceFactor,
  }
}

export function hikingTimeError({ estimateFormula, paceFactor }: HikingTimeSettings): string | null {
  if (!HIKING_FORMULAS.includes(estimateFormula)) return 'Choose Naismith or Tobler.'
  if (!(Number.isFinite(paceFactor) && paceFactor > 0)) return 'Pace factor must be above zero.'
  return null
}
