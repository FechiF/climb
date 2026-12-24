import type { CollectionConfig } from 'payload'
import { isEditor } from '../access'
import { readWaypoints } from '../access/routes'
import { provenanceField, restrictedField } from '../fields'
import { photosFields } from '@/fields/photos'
import { uuidField } from '@/fields/uuid'

export const Waypoints: CollectionConfig = {
  slug: 'waypoints',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['thumbnail', 'name', 'type', 'mountain', '_status'],
  },
  access: {
    read: readWaypoints,
    readVersions: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  versions: { drafts: true, maxPerDoc: 20 },
  fields: [
    { name: 'name', type: 'text', required: true },
    uuidField,
    {
      name: 'type',
      type: 'select',
      required: true,
      index: true,
      options: [
        'summit',
        'jump-off',
        'campsite',
        'water',
        'waterfall',
        'river-crossing',
        'beach',
        'cave',
        'viewpoint',
        'landmark',
        'junction',
        'hazard',
        'evacuation-exit',
        'checkpoint',
      ],
    },
    { name: 'location', type: 'point', required: true },
    { name: 'mountain', type: 'relationship', relationTo: 'mountains', index: true },
    {
      name: 'routes',
      type: 'relationship',
      relationTo: 'routes',
      hasMany: true,
      admin: {
        description: 'Link every waypoint seen on a planned route, so it stays hidden too.',
      },
    },
    ...photosFields(),
    { name: 'notes', type: 'textarea' },
    restrictedField,
    provenanceField,
  ],
}
