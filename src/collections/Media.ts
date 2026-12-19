import path from 'node:path'
import type { CollectionConfig } from 'payload'
import { isEditor, readUnrestricted } from '../access'
import { restrictedField } from '../fields'

export const Media: CollectionConfig = {
  slug: 'media',
  access: { read: readUnrestricted, create: isEditor, update: isEditor, delete: isEditor },
  upload: {
    staticDir: path.resolve(process.env.UPLOAD_DIR ?? 'uploads', 'media'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    // Re-encoding the original caps its size and strips EXIF (including GPS position).
    resizeOptions: { width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 80 } },
    imageSizes: [{ name: 'thumbnail', width: 480 }],
    adminThumbnail: 'thumbnail',
  },
  fields: [
    { name: 'alt', type: 'text', required: true },
    { name: 'credit', type: 'text' },
    { name: 'takenOn', type: 'date' },
    restrictedField,
  ],
}
