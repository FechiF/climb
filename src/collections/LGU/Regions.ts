import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor, readPublished } from '../../access'
import { slugField } from '../../fields'

export const Regions: CollectionConfig = {
  slug: 'regions',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'pcode', 'updatedAt'],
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
      name: 'provinces',
      type: 'join',
      collection: 'provinces',
      on: 'region',
    },
    {
      name: 'lgus',
      type: 'join',
      collection: 'lgus',
      on: 'region',
    },
  ],
}
