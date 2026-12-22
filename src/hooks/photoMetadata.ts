import exifr from 'exifr'
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook } from 'payload'

type PhotoMeta = { takenOn: string | null; location: [number, number] | null }

// EXIF time is local. Assume Manila if the camera recorded no offset.
const toInstant = (raw: unknown, offset: unknown) => {
  const m = typeof raw === 'string' && raw.match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/)
  if (!m) return null
  const zone = typeof offset === 'string' && /^[+-]\d\d:\d\d$/.test(offset) ? offset : '+08:00'
  const ms = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}${zone}`)
  return ms >= Date.UTC(1990, 0, 1) && ms <= Date.now() + 86_400_000
    ? new Date(ms).toISOString()
    : null
}

// Runs before Payload re-encodes the image and strips EXIF
export const readPhotoMetadata: CollectionBeforeOperationHook = async ({
  args,
  operation,
  req,
}) => {
  if (operation !== 'create' && operation !== 'update') return args
  req.context.photoMeta = undefined
  if (!req.file) return args

  const input = req.file.data?.length ? req.file.data : req.file.tempFilePath!
  const [tags, gps] = await Promise.all([
    exifr
      .parse(input, { pick: ['DateTimeOriginal', 'OffsetTimeOriginal'], reviveValues: false })
      .catch(() => null),
    exifr.gps(input).catch(() => null),
  ])
  const { latitude: lat, longitude: lng } = gps ?? {}

  req.context.photoMeta = {
    takenOn: toInstant(tags?.DateTimeOriginal, tags?.OffsetTimeOriginal),
    location: Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? [lng, lat] : null,
  } as PhotoMeta
  return args
}

export const applyPhotoMetadata: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'create') data.uploadedBy = req.user?.id
  const meta = req.context.photoMeta as PhotoMeta | undefined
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
