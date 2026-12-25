// /plugins/photo-metadata/exif.ts
import exifr from 'exifr'

export type PhotoMeta = {
  takenOn: string | null
  /** [longitude, latitude], the order Payload point fields use */
  location: [number, number] | null
}

const OFFSET = /^[+-]\d{2}:\d{2}$/

/** EXIF "YYYY:MM:DD HH:mm:ss" is local time. Uses fallback if the camera saved no offset. */
export const toInstant = (raw: unknown, offset: unknown, fallback: string): string | null => {
  const m = typeof raw === 'string' && raw.match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/)
  if (!m) return null

  const zone = typeof offset === 'string' && OFFSET.test(offset) ? offset : fallback
  const ms = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}${zone}`)

  // Rejects unset or implausible camera clocks
  return ms >= Date.UTC(1990, 0, 1) && ms <= Date.now() + 86_400_000
    ? new Date(ms).toISOString()
    : null
}

/** Never throws: unreadable or missing metadata gives nulls. */
export async function readExif(input: Buffer | string, defaultOffset: string): Promise<PhotoMeta> {
  const [tags, gps] = await Promise.all([
    exifr
      .parse(input, { pick: ['DateTimeOriginal', 'OffsetTimeOriginal'], reviveValues: false })
      .catch(() => null),
    exifr.gps(input).catch(() => null),
  ])
  const lat = gps?.latitude
  const lng = gps?.longitude
  const valid =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    (lat !== 0 || lng !== 0)

  return {
    takenOn: toInstant(tags?.DateTimeOriginal, tags?.OffsetTimeOriginal, defaultOffset),
    location: valid ? [lng, lat] : null,
  }
}
