// /plugins/photo-metadata/hooks.ts
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook } from 'payload'
import { readExif, type PhotoMeta } from './exif'

const KEY = 'photoMeta'

/** Reads EXIF before Payload re-encodes the image and strips it. */
export const captureMetadata =
  (defaultOffset: string): CollectionBeforeOperationHook =>
  async ({ args, operation, req }) => {
    if (operation !== 'create' && operation !== 'update') return args
    // Reset so one upload never inherits another's metadata
    req.context[KEY] = undefined

    const input = req.file?.data?.length ? req.file.data : req.file?.tempFilePath
    if (input) req.context[KEY] = await readExif(input, defaultOffset)
    return args
  }

export const applyMetadata =
  (userSlug: string): CollectionBeforeChangeHook =>
  ({ data, operation, req }) => {
    if (operation === 'create' && req.user?.collection === userSlug) {
      data.uploadedBy = req.user.id
    }

    const meta = req.context[KEY] as PhotoMeta | undefined
    if (!meta) return data

    if (operation === 'create') {
      // Typed values win on a new upload
      data.takenOn ||= meta.takenOn
      if (typeof data.location?.[0] !== 'number') data.location = meta.location
    } else {
      // A replaced file must not keep the old photo's metadata
      data.takenOn = meta.takenOn
      data.location = meta.location
    }
    return data
  }
