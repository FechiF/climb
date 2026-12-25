// /plugins/photo-metadata/fields.ts
import type { CollectionSlug, Field, FieldAccess } from 'payload'

export const photoFields = (userSlug: string, canRead: FieldAccess): Field[] => [
  { name: 'takenOn', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  {
    name: 'location',
    type: 'point',
    access: { read: canRead },
    admin: { description: 'Read from the photo if present. Clear it to remove.' },
  },
  {
    name: 'uploadedBy',
    type: 'relationship',
    relationTo: userSlug as CollectionSlug,
    access: { read: canRead, update: () => false },
    admin: { readOnly: true, position: 'sidebar' },
  },
]
