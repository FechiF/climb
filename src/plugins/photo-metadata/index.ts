// /plugins/photo-metadata/index.ts
import type { FieldAccess, Plugin } from 'payload'
import { photoFields } from './fields'
import { applyMetadata, captureMetadata } from './hooks'

export type PhotoMetadataOptions = {
  /** Slugs of existing upload collections */
  collections: string[]
  /** Time zone when the camera saved none, e.g. '+08:00'. Default: UTC */
  defaultOffset?: string
  /** Who can read coordinates and uploader. Default: logged-in users */
  canRead?: FieldAccess
}

export const photoMetadataPlugin =
  ({
    collections,
    defaultOffset = '+00:00',
    canRead = ({ req }) => Boolean(req.user),
  }: PhotoMetadataOptions): Plugin =>
  (config) => {
    if (!/^[+-]\d{2}:\d{2}$/.test(defaultOffset)) {
      throw new Error(`photoMetadataPlugin: invalid defaultOffset "${defaultOffset}"`)
    }
    for (const slug of collections) {
      if (!config.collections?.some((c) => c.slug === slug && c.upload)) {
        throw new Error(`photoMetadataPlugin: "${slug}" is not an upload collection`)
      }
    }
    const userSlug = config.admin?.user ?? 'users'

    return {
      ...config,
      collections: config.collections?.map((c) =>
        collections.includes(c.slug)
          ? {
              ...c,
              fields: [...c.fields, ...photoFields(userSlug, canRead)],
              hooks: {
                ...c.hooks,
                beforeOperation: [
                  ...(c.hooks?.beforeOperation ?? []),
                  captureMetadata(defaultOffset),
                ],
                beforeChange: [...(c.hooks?.beforeChange ?? []), applyMetadata(userSlug)],
              },
            }
          : c,
      ),
    }
  }

export { readExif, type PhotoMeta } from './exif'
