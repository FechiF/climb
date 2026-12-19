import type { Field } from 'payload'

export const administrativeCoverageField: Field = {
  name: 'administrativeCoverage',
  type: 'array',
  label: 'Administrative Coverage',
  labels: {
    singular: 'Region',
    plural: 'Regions',
  },
  admin: {
    description: 'Select the regions and provinces covered by this mountain.',
    initCollapsed: false,
  },
  fields: [
    {
      name: 'region',
      type: 'relationship',
      relationTo: 'regions',
      required: true,
      admin: {
        allowCreate: false,
        allowEdit: false,
      },
    },
    {
      name: 'provinces',
      type: 'relationship',
      relationTo: 'provinces',
      hasMany: true,
      required: true,
      admin: {
        allowCreate: false,
        allowEdit: false,
      },
      filterOptions: ({ siblingData }) => {
        const selected = siblingData?.region

        const regionID = typeof selected === 'object' && selected !== null ? selected.id : selected

        if (!regionID) {
          return false
        }

        return {
          region: {
            equals: regionID,
          },
        }
      },
    },
  ],
}
