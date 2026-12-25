import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor } from '@/access'
import { readRoutes, readRouteVersions, updateRoutes } from '@/access/routes'
import { aliasesField, provenanceField, restrictedField, slugField } from '@/fields'
import { metricFields } from './gpx/summary'
import { fillFromGpx } from '@/hooks/fillFromGpx'
import { nextWaypoint } from '@/endpoints/nextWaypoint'
import { routeComparison } from '@/endpoints/comparison'
import { guardRouteStatus } from '@/hooks/guardRouteStatus'
import { administrativeCoverageFields } from '@/plugins/ph-admin-areas'
import { provenanceFromGpx } from '@/hooks/provenanceFromGpx'
import { fillAreasFromPoints } from '@/hooks/fillAreasFromPoints'
import { photosFields } from '@/fields/photos'

export const Routes: CollectionConfig = {
  slug: 'routes',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['thumbnail', 'name', 'mountain', '_status', 'updatedAt'],
  },
  access: {
    read: readRoutes,
    readVersions: readRouteVersions,
    create: isEditor,
    update: updateRoutes,
    delete: isAdmin,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  endpoints: [nextWaypoint, routeComparison],
  hooks: {
    beforeValidate: [guardRouteStatus],
    beforeChange: [fillFromGpx, fillAreasFromPoints, provenanceFromGpx],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'Be specific: "Regular" alone does not identify a trail.' },
    },
    slugField,
    aliasesField,
    { name: 'gpx', type: 'upload', relationTo: 'gpx-files' },
    {
      name: 'updatePointsFromGpx',
      type: 'checkbox',
      virtual: true,
      label: 'Replace jump-off and exit points (and suggested areas) from this GPX on save',
      admin: {
        readOnly: false, // virtual fields are otherwise read-only
        condition: (data) => Boolean(data?.gpx),
      },
    },
    {
      name: 'updateMetricsFromGpx',
      type: 'checkbox',
      virtual: true,
      label: 'Update route metrics from this GPX on save',
      admin: {
        readOnly: false, // virtual fields are otherwise read-only
        condition: (data) => Boolean(data?.gpx),
      },
    },
    {
      name: 'updateProvenanceFromGpx',
      type: 'checkbox',
      virtual: true,
      label: 'Replace source and observed date from this GPX on save (clears verification)',
      admin: { readOnly: false, condition: (data) => Boolean(data?.gpx) },
    },

    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'main',
      options: ['main', 'side-trip'],
    },
    {
      name: 'routeType',
      type: 'select',
      options: ['out-and-back', 'traverse', 'loop', 'other'],
    },
    { name: 'description', type: 'textarea' },

    {
      name: 'mountains',
      type: 'relationship',
      relationTo: 'mountains',
      hasMany: true,
      index: true,
      admin: { description: 'Peaks in the order walked. Leave empty for river or falls trips.' },
    },
    {
      name: 'jumpoff',
      type: 'group',
      fields: [
        { name: 'name', type: 'text' },
        {
          name: 'point',
          type: 'point',
          admin: { description: 'If blank, filled from the GPX start on save. Please verify.' },
        },
        ...administrativeCoverageFields({ name: 'coverage', label: 'Jump-off area(s)' }),
      ],
    },
    {
      name: 'exit',
      type: 'group',
      admin: {
        condition: (data) => data?.routeType !== 'out-and-back',
        description: 'Leave blank if the same as the jump-off.',
      },
      fields: [
        { name: 'name', type: 'text' },
        { name: 'point', type: 'point' },
        ...administrativeCoverageFields({ name: 'coverage', label: 'Exit area(s)' }),
      ],
    },

    {
      name: 'branchesFrom',
      type: 'relationship',
      relationTo: 'routes',
      hasMany: true,
      admin: { condition: (data) => data?.kind === 'side-trip' },
    },
    {
      name: 'junction',
      type: 'relationship',
      relationTo: 'waypoints',
      admin: { condition: (data) => data?.kind === 'side-trip' },
    },

    { name: 'waypoints', type: 'join', collection: 'waypoints', on: 'routes' },
    restrictedField,
    ...photosFields({ maxRows: 10 }),
    provenanceField,

    {
      name: 'routeStatus',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Established', value: 'established' },
        { label: 'Planned', value: 'planned' },
        { label: 'Not viable', value: 'not-viable' },
      ],
      admin: { position: 'sidebar' },
    },

    {
      name: 'metrics',
      type: 'group',
      label: 'Route metrics',
      admin: { description: 'Calculated from the GPX track as recorded.', position: 'sidebar' },
      fields: [
        ...metricFields,
        {
          name: 'sourceGpx',
          type: 'relationship',
          relationTo: 'gpx-files',
          label: 'Calculated from',
          admin: { readOnly: true },
        },
      ],
    },

    {
      name: 'difficulty',
      type: 'group',
      fields: [
        {
          name: 'level',
          type: 'select',
          options: [
            { label: 'Level 1', value: '1' },
            { label: 'Level 2', value: '2' },
            { label: 'Level 3', value: '3' },
          ],
          index: true,
          admin: { description: 'Blank means not yet rated.' },
        },
        { name: 'rationale', type: 'textarea' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
