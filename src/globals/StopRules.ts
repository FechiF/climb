import { APIError, type Field, type GlobalConfig } from 'payload'
import { isAdmin } from '../access'
import {
  DEFAULT_STOP_RULES,
  resolveStopRules,
  stopRulesError,
  type StopRules as Rules,
} from '../lib/stops/rules'

const numberField = (name: keyof Rules, label: string, description?: string): Field => ({
  name,
  type: 'number',
  label,
  required: true,
  defaultValue: DEFAULT_STOP_RULES[name],
  admin: { description },
})

export const StopRules: GlobalConfig = {
  slug: 'stop-rules',
  label: 'Stop rules',
  admin: { group: 'Settings' },
  access: {
    read: ({ req }) => Boolean(req.user),
    update: isAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        const error = stopRulesError(resolveStopRules({ ...originalDoc, ...data }))
        if (error) throw new APIError(error, 400, null, true)
        return data
      },
    ],
  },
  fields: [
    numberField('regroupMaxMin', 'Regrouping stop: up to (minutes)'),
    numberField('restMaxMin', 'Rest stop: up to (minutes)'),
    numberField(
      'longRestMaxMin',
      'Long rest stop: up to (minutes)',
      'Longer stops count as lectures on training climbs, otherwise as long rests.',
    ),
    numberField('campMinMin', 'Suggest a camp from (minutes)'),
    numberField('nightStartHour', 'Night starts (hour, 0–23)', 'Philippine time.'),
    numberField('nightEndHour', 'Night ends (hour, 0–23)'),
    numberField('minNightOverlapMin', 'Night minutes needed for high camp confidence'),
    numberField(
      'stopRadiusM',
      'Stop radius (metres)',
      'Stop radius and minimum time apply to GPX files uploaded after a change.',
    ),
    numberField('minStopMin', 'Shortest stop to detect (minutes)'),
    numberField('matchDistanceM', 'Waypoint match distance (metres)'),
    {
      name: 'estimateFormula',
      type: 'select',
      label: 'Travel time formula',
      required: true,
      defaultValue: 'naismith',
      options: ['naismith', 'tobler'],
    },
    numberField('paceFactor', 'Group pace factor', 'Above 1 is slower. Applies to the formula.'),
  ],
}
