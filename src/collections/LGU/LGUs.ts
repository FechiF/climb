import type { CollectionConfig } from 'payload'
import { isAdmin, isEditor, readPublished } from '../../access'
import { slugField } from '../../fields'

export const LGUs: CollectionConfig = {
  slug: 'lgus',

  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'province', 'region', 'pcode'],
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
      name: 'kind',
      type: 'text',
      index: true,
    },
    {
      name: 'province',
      type: 'relationship',
      relationTo: 'provinces',
      required: true,
      index: true,
    },
    {
      name: 'region',
      type: 'relationship',
      relationTo: 'regions',
      required: true,
      index: true,
    },
  ],
}
