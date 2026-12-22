import type { Field } from 'payload'

const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Stable URL and offline-cache key. Generated once; renaming does not change it. */
export const slugField: Field = {
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'Leave blank to generate from the name.' },
  hooks: {
    beforeValidate: [
      ({ value, data, originalDoc }) =>
        slugify(value || originalDoc?.slug || data?.name || '') || undefined,
    ],
  },
}

export const aliasesField: Field = {
  name: 'aliases',
  type: 'array',
  admin: { description: 'Other spellings or names, including those used in old climb reports.' },
  fields: [{ name: 'name', type: 'text', required: true }],
}

export const restrictedField: Field = {
  name: 'restricted',
  type: 'checkbox',
  defaultValue: false,
  index: true,
  admin: { position: 'sidebar', description: 'Visible to editors and admins only.' },
}

/** Where a piece of information came from and how old it is. */
export const provenanceField: Field = {
  name: 'provenance',
  type: 'group',
  fields: [
    {
      name: 'sourceType',
      type: 'select',
      options: [
        { label: 'GPX track', value: 'gpx-track' },
        { label: 'Historical climb report', value: 'historical-report' },
        { label: 'Member observation', value: 'member-observation' },
        { label: 'Official source', value: 'official' },
        { label: 'Field survey', value: 'field-survey' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'sourceRef',
      type: 'text',
      admin: {
        description:
          'Report date and row number, URL or document. Do not put email addresses or phone numbers here.',
      },
    },
    { name: 'observedOn', type: 'date', admin: { description: 'When it was actually seen.' } },
    { name: 'verifiedOn', type: 'date', admin: { description: 'Blank means unverified.' } },
    { name: 'verifiedBy', type: 'relationship', relationTo: 'users' },
  ],
}
