import type { CollectionConfig, Field } from 'payload'
import { isEditor } from '../access'
import {
  deleteItineraries,
  readItineraries,
  readItineraryVersions,
  updateItineraries,
} from '../access/routes'
import { restrictedField } from '../fields'
import { guardItinerary } from '../hooks/guardItinerary'
import { prepareStops } from '../hooks/prepareStops'
import { plannedStopsOnly, TIME_PATTERN } from '../lib/stops/itinerary'

const day = (name: string, label: string): Field => ({ name, type: 'number', label, min: 1 })

const time = (name: string, label: string): Field => ({
  name,
  type: 'text',
  label,
  admin: { placeholder: 'HH:MM' },
  validate: (value: string | null | undefined) =>
    !value || TIME_PATTERN.test(value) || 'Use 24-hour HH:MM.',
})

const timeFields = (): Field[] => [
  { type: 'row', fields: [day('arrivalDay', 'Arrival day'), time('arrivalTime', 'Arrival time')] },
  {
    type: 'row',
    fields: [day('departureDay', 'Departure day'), time('departureTime', 'Departure time')],
  },
]

const computed = { readOnly: true }

export const Itineraries: CollectionConfig = {
  slug: 'itineraries',
  labels: { singular: 'Itinerary', plural: 'Itineraries' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'route', '_status', 'updatedAt'] },
  access: {
    read: readItineraries,
    readVersions: readItineraryVersions,
    create: isEditor,
    update: updateItineraries,
    delete: deleteItineraries,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeValidate: [guardItinerary], beforeChange: [prepareStops] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'route', type: 'relationship', relationTo: 'routes', required: true, index: true },
    restrictedField,
    {
      name: 'stops',
      type: 'array',
      admin: { description: 'In the order walked.' },
      hooks: { beforeDuplicate: [({ value }) => plannedStopsOnly(value)] },
      fields: [
        { name: 'waypoint', type: 'relationship', relationTo: 'waypoints' },
        { name: 'waypointUuid', type: 'text', index: true, admin: computed },
        { name: 'planned', type: 'group', fields: timeFields() },
        {
          name: 'actual',
          type: 'group',
          fields: [{ name: 'uuid', type: 'text', index: true, admin: computed }, ...timeFields()],
        },
        {
          name: 'estimate',
          type: 'group',
          admin: { description: 'Calculated values. Recalculating never changes actual times.' },
          fields: [
            { name: 'travelMin', type: 'number', label: 'Travel from previous stop (min)', min: 0 },
            { name: 'durationMin', type: 'number', label: 'Stop duration (min)', min: 0 },
            {
              name: 'stopType',
              type: 'select',
              options: ['regroup', 'rest', 'long-rest', 'lecture', 'camp', 'water', 'summit'],
            },
            { name: 'campConfidence', type: 'select', options: ['high', 'low'] },
          ],
        },
      ],
    },
  ],
}
