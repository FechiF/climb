import { ValidationError, type CollectionConfig } from 'payload'
import { isEditor, readPublished } from '../access'
import { provenanceField } from '../fields'

export const Contacts: CollectionConfig = {
  slug: 'contacts',
  labels: { singular: 'Directory contact', plural: 'Directory' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'category', '_status', 'updatedAt'] },
  access: {
    read: readPublished,
    readVersions: isEditor,
    create: isEditor,
    update: isEditor,
    delete: isEditor,
  },
  versions: { drafts: true, maxPerDoc: 10 },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        const doc = { ...originalDoc, ...data }
        if (doc._status === 'published' && doc.isPrivateIndividual && !doc.consentOn) {
          throw new ValidationError({
            errors: [
              { path: 'consentOn', message: 'Record consent before publishing a personal number.' },
            ],
          })
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      options: [
        'hospital',
        'rescue',
        'police',
        'barangay',
        'denr',
        'permit-office',
        'guide',
        'transport',
        'outfitter',
        'other',
      ],
    },
    {
      name: 'phones',
      type: 'array',
      fields: [
        { name: 'number', type: 'text', required: true },
        { name: 'label', type: 'text' },
      ],
    },
    { name: 'email', type: 'email' },
    { name: 'address', type: 'textarea' },
    { name: 'location', type: 'point' },
    { name: 'mountains', type: 'relationship', relationTo: 'mountains', hasMany: true },
    { name: 'isPrivateIndividual', type: 'checkbox', defaultValue: false },
    {
      name: 'consentOn',
      type: 'date',
      admin: { condition: (data) => Boolean(data?.isPrivateIndividual) },
    },
    { name: 'notes', type: 'textarea' },
    provenanceField,
  ],
}
