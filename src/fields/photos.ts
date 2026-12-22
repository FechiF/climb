import type { Field } from 'payload'

type Ref = number | string | { id: number | string } | null | undefined

const idOf = (v: Ref) => (v && typeof v === 'object' ? v.id : v) ?? null
const idsOf = (v: unknown) =>
  (Array.isArray(v) ? (v as Ref[]) : []).map(idOf).filter((id) => id !== null)

/** Top-level use only. */
export const photosFields = ({ maxRows = 5 }: { maxRows?: number } = {}): Field[] => [
  { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true, maxRows },
  {
    name: 'mainPhoto',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Optional. If blank, the first photo is used.' },
    filterOptions: ({ data }) => {
      const ids = idsOf(data?.photos)
      return ids.length ? { id: { in: ids } } : false
    },
    hooks: {
      // Clear a choice that is no longer among the photos, before it fails validation
      beforeValidate: [
        ({ value, siblingData, originalDoc }) => {
          const chosen = idOf(value !== undefined ? value : originalDoc?.mainPhoto)
          const photos =
            siblingData?.photos !== undefined ? siblingData.photos : originalDoc?.photos
          return idsOf(photos).some((id) => String(id) === String(chosen)) ? chosen : null
        },
      ],
    },
  },
  {
    name: 'thumbnail',
    type: 'upload',
    relationTo: 'media',
    admin: { readOnly: true, position: 'sidebar' },
    hooks: {
      beforeChange: [
        ({ siblingData }) => idOf(siblingData?.mainPhoto) ?? idsOf(siblingData?.photos)[0] ?? null,
      ],
    },
  },
]
