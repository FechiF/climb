import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor, readPublished } from '../../access'
import { slugField } from '../../fields'

export const Provinces: CollectionConfig = {
  slug: 'provinces',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'region', 'pcode', 'updatedAt'],
    group: 'Geography',
  },

  access: {
    read: readPublished,
    readVersions: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isAdmin,
  },

  fields: [
    {
      name: 'pcode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      index: true,
    },
    slugField,
    {
      name: 'region',
      type: 'relationship',
      relationTo: 'regions',
      required: true,
      index: true,
    },
    {
      name: 'lgus',
      type: 'join',
      collection: 'lgus',
      on: 'province',
    },
  ],
}
