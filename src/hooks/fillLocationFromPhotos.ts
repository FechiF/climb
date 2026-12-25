import { ValidationError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'
import {
  isLngLat,
  resolvePhotoPoints,
  TOLERANCE_M,
  type PhotoPoint,
} from '@/utilities/photoLocation'

type Ref = number | string | { id: number | string }

const idsOf = (v: unknown): (number | string)[] =>
  (Array.isArray(v) ? (v as (Ref | null)[]) : []).flatMap((r) =>
    r == null ? [] : [typeof r === 'object' ? r.id : r],
  )

/** GPS positions of the given photos, in the order of `ids`. Photos without GPS are skipped. */
const photoPoints = async (
  ids: (number | string)[],
  req: PayloadRequest,
): Promise<PhotoPoint[]> => {
  if (!ids.length) return []
  const { docs } = await req.payload.find({
    collection: 'media',
    where: { id: { in: ids } },
    depth: 0,
    pagination: false,
    req, // same transaction
  })
  return ids.flatMap((id) => {
    const doc = docs.find((d) => String(d.id) === String(id))
    const point: unknown = doc && 'location' in doc ? doc.location : null
    return isLngLat(point) ? [{ id, point }] : []
  })
}

/**
 * Fills a BLANK waypoint location from its photos' GPS. An existing location is never
 * overwritten here: the editor changes it with the resolver in the admin UI.
 */
export const fillLocationFromPhotos: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const current = data.location !== undefined ? data.location : originalDoc?.location
  if (isLngLat(current)) return data

  const ids = idsOf(data.photos !== undefined ? data.photos : originalDoc?.photos)
  const result = resolvePhotoPoints(await photoPoints(ids, req))

  if (result.status === 'agreed') {
    data.location = result.point
    return data
  }

  // Drafts may stay blank; published waypoints may not
  if ((data._status ?? originalDoc?._status) === 'published') {
    throw new ValidationError({
      collection: 'waypoints',
      errors: [
        {
          path: 'location',
          message:
            result.status === 'conflict'
              ? `Photo positions are up to ${Math.round(result.spread)} m apart (limit ${TOLERANCE_M} m). Pick one below or type the coordinates.`
              : 'No photo has GPS data. Type the coordinates.',
        },
      ],
      req,
    })
  }
  data.location = null
  return data
}
