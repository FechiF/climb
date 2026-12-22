import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor, readPublished } from '../access'
import { aliasesField, provenanceField, slugField } from '../fields'
import { administrativeCoverageFields } from '../plugins/ph-admin-areas'
import { photosFields } from '@/fields/photos'

export const Mountains: CollectionConfig = {
  slug: 'mountains',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['thumbnail', 'name', 'administrativeCoverageSummary', '_status', 'updatedAt'],
  },
  access: {
    read: readPublished,
    readVersions: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isAdmin,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'name', type: 'text', required: true, index: true },
    slugField,
    aliasesField,
    ...administrativeCoverageFields(),
    { name: 'elevationMasl', type: 'number', min: 0, max: 3500, label: 'Elevation (masl)' },
    { name: 'summit', type: 'point', label: 'Summit (WGS 84)' },
    { name: 'description', type: 'textarea' },
    ...photosFields(),
    { name: 'routes', type: 'join', collection: 'routes', on: 'mountains' },
    provenanceField,
  ],
}
