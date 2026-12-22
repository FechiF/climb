import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor } from '../access'
import { readRoutes, readRouteVersions, updateRoutes } from '../access/routes'
import { aliasesField, provenanceField, restrictedField, slugField } from '../fields'
import { guardRouteStatus } from '../hooks/guardRouteStatus'
import { administrativeCoverageFields } from '@/plugins/ph-admin-areas'

export const Routes: CollectionConfig = {
  slug: 'routes',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'mountain', '_status', 'updatedAt'] },
  access: {
    read: readRoutes,
    readVersions: readRouteVersions,
    create: isEditor,
    update: updateRoutes,
    delete: isAdmin,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeValidate: [guardRouteStatus] },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'Be specific: "Regular" alone does not identify a trail.' },
    },
    slugField,
    aliasesField,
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
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'main',
      options: ['main', 'side-trip'],
    },
    {
      name: 'mountains',
      type: 'relationship',
      relationTo: 'mountains',
      hasMany: true,
      index: true,
      admin: { description: 'Peaks in the order walked. Leave empty for river or falls trips.' },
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
    {
      name: 'routeType',
      type: 'select',
      options: ['out-and-back', 'traverse', 'loop', 'other'],
    },
    {
      name: 'jumpoff',
      type: 'group',
      fields: [
        { name: 'name', type: 'text' },
        { name: 'point', type: 'point' },
        ...administrativeCoverageFields({ name: 'coverage', label: 'Jump-off area(s)' }),
      ],
    },
    {
      name: 'exit',
      type: 'group',
      fields: [
        { name: 'name', type: 'text' },
        { name: 'point', type: 'point' },
        ...administrativeCoverageFields({ name: 'coverage', label: 'Exit area(s)' }),
      ],
    },
    { name: 'description', type: 'textarea' },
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
    },
    { name: 'gpx', type: 'upload', relationTo: 'gpx-files' },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'waypoints', type: 'join', collection: 'waypoints', on: 'routes' },
    restrictedField,
    provenanceField,
  ],
}
