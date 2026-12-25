/** Pure helpers shared by the server hook and the admin resolver. */

/** [longitude, latitude], WGS84 */
export type LngLat = [number, number]
export type PhotoPoint = { id: number | string; point: LngLat }

/** Photos closer than this are treated as the same spot. Phone GPS under canopy is rough. */
export const TOLERANCE_M = 30

export const isLngLat = (v: unknown): v is LngLat =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n))

/** Haversine distance in metres */
export const distanceM = ([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number => {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 2 * 6_371_008.8 * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** Largest distance between any two points */
export const spreadM = (points: PhotoPoint[]): number =>
  Math.max(0, ...points.flatMap((a) => points.map((b) => distanceM(a.point, b.point))))

export type Resolution =
  { status: 'none' } | { status: 'agreed'; point: LngLat } | { status: 'conflict'; spread: number }

/** Never averages: the result is always a position that a photo actually recorded. */
export const resolvePhotoPoints = (points: PhotoPoint[]): Resolution => {
  if (!points.length) return { status: 'none' }
  const spread = spreadM(points)
  return spread <= TOLERANCE_M
    ? { status: 'agreed', point: points[0].point }
    : { status: 'conflict', spread }
}
