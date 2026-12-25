import type { CollectionConfig } from 'payload'
import { point } from 'payload/shared'
import { isEditor } from '@/access'
import { readWaypoints } from '@/access/routes'
import { provenanceField, restrictedField } from '@/fields'
import { photosFields } from '@/fields/photos'
import { uuidField } from '@/fields/uuid'
import { isLngLat } from '@/utilities/photoLocation'
import { fillLocationFromPhotos } from '@/hooks/fillLocationFromPhotos'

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
  hooks: { beforeChange: [fillLocationFromPhotos] },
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
    {
      name: 'location',
      type: 'point',
      required: true,
      // May be blank when there are photos: the hook fills it, or blocks publishing
      validate: (value, options) => {
        const photos = (options.data as { photos?: unknown[] } | undefined)?.photos
        return !isLngLat(value) && photos?.length ? true : point(value, options)
      },
      admin: { description: 'Leave blank to read it from a geotagged photo.' },
    },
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
    {
      name: 'photoLocationResolver',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/admin/PhotoLocationResolver#PhotoLocationResolver',
        },
      },
    },
    { name: 'notes', type: 'textarea' },
    restrictedField,
    provenanceField,
  ],
}
