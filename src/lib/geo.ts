/** Pure: safe to import in the browser. */
export function metresBetween([lng1, lat1]: number[], [lng2, lat2]: number[]): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 12_742_000 * Math.asin(Math.sqrt(a))
}
