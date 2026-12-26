import { APIError, type GlobalConfig } from 'payload'
import { isAdmin } from '../access'
import {
  DEFAULT_HIKING_TIME,
  HIKING_FORMULAS,
  hikingTimeError,
  resolveHikingTime,
} from '../lib/estimate/hikingTime'

export const HikingTimeEstimate: GlobalConfig = {
  slug: 'hiking-time-estimate',
  label: 'Hiking Time Estimate',
  admin: { group: 'Settings' },
  access: {
    read: ({ req }) => Boolean(req.user),
    update: isAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        const error = hikingTimeError(resolveHikingTime({ ...originalDoc, ...data }))
        if (error) throw new APIError(error, 400, null, true)
        return data
      },
    ],
  },
  fields: [
    {
      name: 'estimateFormula',
      type: 'select',
      label: 'Travel time formula',
      required: true,
      defaultValue: DEFAULT_HIKING_TIME.estimateFormula,
      options: [...HIKING_FORMULAS],
    },
    {
      name: 'paceFactor',
      type: 'number',
      label: 'Group pace factor',
      required: true,
      defaultValue: DEFAULT_HIKING_TIME.paceFactor,
      admin: { description: 'Above 1 is slower. Applies to the formula only.' },
    },
  ],
}
