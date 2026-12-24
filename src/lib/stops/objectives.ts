// lib/stops/objectives.ts
/** Labels from the climb report form. One-off event labels are not included. */
export const CLIMB_OBJECTIVES = [
  'Training Climb',
  'Induction',
  'Talikasan',
  'Recreation/Fun',
  'Exploration',
  'Friendship',
] as const

export type ClimbObjective = (typeof CLIMB_OBJECTIVES)[number]

export const TRAINING_OBJECTIVE: ClimbObjective = 'Training Climb'
