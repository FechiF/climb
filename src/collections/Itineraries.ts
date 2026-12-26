import type { CollectionConfig, Field, FilterOptions, Where } from 'payload'
import { isEditor } from '@/access'
import {
  deleteItineraries,
  readItineraries,
  readItineraryVersions,
  updateItineraries,
} from '@/access/routes'
import { restrictedField } from '@/fields'
import { guardItinerary } from '@/hooks/guardItinerary'
import { prepareStops } from '@/hooks/prepareStops'
import { fillStopsFromGpx } from '@/hooks/fillStopsFromGpx'
import { estimateEntries } from '@/hooks/estimateEntries'
import { itineraryComparison } from '@/endpoints/comparison'
import { planEntriesOnly, timeWarnings, TIME_PATTERN, relationId } from '@/lib/stops/itinerary'

const day = (name: string, label: string): Field => ({ name, type: 'number', label, min: 1 })

const time = (name: string, label: string): Field => ({
  name,
  type: 'text',
  label,
  admin: { placeholder: 'HH:MM' },
  // A custom validator replaces Payload's own, so `required` is checked here.
  validate: (value: string | null | undefined, { required }: { required?: boolean }) =>
    value ? TIME_PATTERN.test(value) || 'Use 24-hour HH:MM.' : !required || 'Enter a time.',
})

const timeFields = (): Field[] => [
  { type: 'row', fields: [day('arrivalDay', 'Arrival day'), time('arrivalTime', 'Arrival time')] },
  {
    type: 'row',
    fields: [day('departureDay', 'Departure day'), time('departureTime', 'Departure time')],
  },
]

const computed = { readOnly: true }

/** Waypoints of the chosen route and of side trips that branch from it. */
const routeWaypoints: FilterOptions = async ({ data, req }) => {
  const routeId = relationId(data?.route)
  if (!routeId) return false

  const { docs } = await req.payload.find({
    collection: 'routes',
    where: { branchesFrom: { in: [routeId] } },
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user: req.user,
    req,
  })
  return { routes: { in: [routeId, ...docs.map((r) => r.id)] } }
}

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
  endpoints: [itineraryComparison],
  hooks: {
    beforeValidate: [guardItinerary],
    beforeChange: [fillStopsFromGpx, prepareStops, estimateEntries],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'route', type: 'relationship', relationTo: 'routes', required: true, index: true },
    {
      name: 'startDate',
      type: 'date',
      label: 'Start date (Day 1)',
      admin: { date: { pickerAppearance: 'dayOnly' }, position: 'sidebar' },
      hooks: { beforeDuplicate: [() => null] },
    },
    restrictedField,
    {
      name: 'gpx',
      type: 'relationship',
      relationTo: 'gpx-files',
      label: 'Recorded GPX of this climb',
      filterOptions: ({ data }) => {
        if (!data?.route) return false

        const where: Where = {
          and: [{ route: { equals: data.route } }, { kind: { equals: 'recorded' } }],
        }

        return where
      },
      hooks: { beforeDuplicate: [() => null] },
    },
    {
      name: 'fillStopsFromGpx',
      type: 'checkbox',
      virtual: true,
      label: 'Replace recorded stops from this GPX on save',
      admin: { readOnly: false, condition: (data) => Boolean(data?.gpx) },
    },
    {
      name: 'entriesImport',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/PasteEntries#PasteEntries' } },
    },
    {
      name: 'entries',
      type: 'array',
      labels: { singular: 'Entry', plural: 'Entries' },
      admin: {
        description: 'The timeline, in order. Use 24-hour times (13:30).',
        components: { RowLabel: '@/components/admin/EntryRowLabel#EntryRowLabel' },
      },
      hooks: { beforeDuplicate: [({ value }) => planEntriesOnly(value)] },
      fields: [
        {
          type: 'row',
          fields: [
            { ...day('day', 'Day'), required: true } as Field,
            { ...time('time', 'Time'), required: true } as Field,
            {
              name: 'kind',
              type: 'select',
              required: true,
              defaultValue: 'activity',
              options: ['depart', 'arrive', 'activity'],
            },
          ],
        },
        { name: 'activity', type: 'text', required: true },
        {
          type: 'row',
          fields: [
            {
              name: 'waypoint',
              type: 'relationship',
              relationTo: 'waypoints',
              filterOptions: routeWaypoints,
            },
            {
              name: 'placeName',
              type: 'text',
              admin: { description: 'For places without a waypoint, such as a bus station.' },
            },
          ],
        },
        { name: 'waypointUuid', type: 'text', index: true, admin: computed },
        { name: 'notes', type: 'textarea' },

        {
          name: 'estimate',
          type: 'group',
          fields: [
            {
              name: 'travelMin',
              type: 'number',
              label: 'Estimated trail time (min)',
              min: 0,
              admin: computed,
            },
          ],
        },
      ],
    },
    {
      name: 'timeWarnings',
      type: 'textarea',
      virtual: true,
      admin: { readOnly: true, description: 'Checked on save. Nothing is corrected for you.' },
      hooks: {
        afterRead: [({ siblingData }) => timeWarnings(siblingData.entries ?? []).join('\n')],
      },
    },
    {
      name: 'stops',
      type: 'array',
      label: 'Recorded stops',
      admin: { description: 'Detected from GPX, in the order walked.' },
      hooks: { beforeDuplicate: [() => []] },
      fields: [
        { name: 'waypoint', type: 'relationship', relationTo: 'waypoints' },
        { name: 'waypointUuid', type: 'text', index: true, admin: computed },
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
