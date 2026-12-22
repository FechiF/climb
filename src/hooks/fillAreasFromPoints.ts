import type { CollectionBeforeChangeHook, CollectionSlug, PayloadRequest } from 'payload'
import { metresBetween } from '../collections/gpx/summary'
import { suggestAreas } from '@/plugins/ph-admin-areas/geometry'
import { resolveSlugs } from '@/plugins/ph-admin-areas/slugs'

const hasPoint = (p: unknown): p is [number, number] =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number')

const samePoint = (a: unknown, b: unknown) =>
  hasPoint(a) && hasPoint(b) ? metresBetween(a, b) < 1 : !hasPoint(a) && !hasPoint(b)

async function lookup(req: PayloadRequest, point: unknown) {
  if (!hasPoint(point)) return { rows: [], name: null }

  const hits = await suggestAreas(req.payload, { type: 'Point', coordinates: point })
  const docs: any[] = await Promise.all(
    hits.map((h) =>
      req.payload.findByID({
        collection: resolveSlugs().barangay as CollectionSlug,
        id: h.barangay,
        depth: 1,
        req,
      }),
    ),
  )
  const doc = docs.find((d) => d.kind !== 'non_administrative') ?? docs[0]
  const name = doc
    ? [doc.kind === 'non_administrative' ? doc.name : `Brgy. ${doc.name}`, doc.locality?.name]
        .filter(Boolean)
        .join(', ')
    : null

  // The coverage field's own hook fills region, province and locality
  return { rows: hits.map((h) => ({ barangay: h.barangay, origin: 'derived' })), name }
}

export const fillAreasFromPoints: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const replace = data.updatePointsFromGpx === true
  data.updatePointsFromGpx = false
  const routeType = data.routeType !== undefined ? data.routeType : originalDoc?.routeType

  for (const end of ['jumpoff', 'exit'] as const) {
    if (end === 'exit' && routeType === 'out-and-back') continue

    const before = originalDoc?.[end]
    const group = { ...before, ...data[end] }
    const moved = !samePoint(before?.point, group.point)
    if (!moved && !(replace && hasPoint(group.point))) continue

    const next = await lookup(req, group.point)
    const previous = await lookup(req, before?.point)

    // Replace a blank or previously suggested name, never a hand-written one
    if (!group.name || group.name === previous.name) group.name = next.name
    group.coverage = [
      ...(group.coverage ?? []).filter((r: { origin?: string }) => r.origin !== 'derived'),
      ...next.rows,
    ]
    data[end] = group
  }
  return data
}
