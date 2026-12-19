import type { Access, PayloadRequest, Where } from 'payload'
import { canSeePlanned, hasPosition, hasRole } from './index'

/**
 * Planned and not-viable routes are visible only to the explo team, EB and UPM geographer.
 * This applies to editors and admins too, unless they also hold one of those positions.
 */

const published: Where = { _status: { equals: 'published' } }
const unrestricted: Where = { restricted: { not_equals: true } }
const established: Where = { routeStatus: { equals: 'established' } }
const notYetSet: Where = { routeStatus: { exists: false } }
const hiddenStatus: Where = { routeStatus: { in: ['planned', 'not-viable'] } }
const publicRoute: Where = { and: [published, unrestricted, established] }

export const readRoutes: Access = ({ req }) => {
  if (!req.user) return false
  const planned = canSeePlanned(req.user)
  if (hasRole(req.user, 'admin', 'editor')) return planned ? true : { or: [established, notYetSet] }
  return planned ? { or: [publicRoute, { and: [hiddenStatus, unrestricted] }] } : publicRoute
}

export const updateRoutes: Access = ({ req }) => {
  if (hasPosition(req.user, 'geographer')) return true
  if (!hasRole(req.user, 'admin', 'editor')) return false
  return canSeePlanned(req.user) ? true : { or: [established, notYetSet] }
}

export const readRouteVersions: Access = ({ req }) => {
  if (!hasRole(req.user, 'admin', 'editor') && !hasPosition(req.user, 'geographer')) return false
  return canSeePlanned(req.user) ? true : { 'version.routeStatus': { equals: 'established' } }
}

const ids = (values: unknown[]) =>
  values
    .map((v) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number)))
    .filter(Boolean)
/** `in: []` is ambiguous, so use an id that never exists. */
const orNone = (values: number[]) => (values.length ? values : [0])

const findRoutes = async (req: PayloadRequest, where: Where, draft = false) =>
  (
    await req.payload.find({
      collection: 'routes',
      where,
      draft,
      depth: 0,
      pagination: false,
      select: { gpx: true },
    })
  ).docs

/** Routes that are planned or not viable, either as published or in their latest draft. */
const findHiddenRoutes = async (req: PayloadRequest) => [
  ...(await findRoutes(req, hiddenStatus)),
  ...(await findRoutes(req, hiddenStatus, true)),
]

/** A track is only as visible as the route that uses it. Unlinked files stay hidden from members. */
export const readGpxFiles: Access = async ({ req }): Promise<boolean | Where> => {
  if (!req.user) return false
  const planned = canSeePlanned(req.user)
  if (hasRole(req.user, 'admin', 'editor')) {
    if (planned) return true
    const hidden = ids((await findHiddenRoutes(req)).map((r) => r.gpx))
    return { id: { not_in: orNone(hidden) } }
  }
  const visible = await findRoutes(req, publicRoute)
  if (planned) visible.push(...(await findRoutes(req, { and: [hiddenStatus, unrestricted] }, true)))
  return { and: [unrestricted, { id: { in: orNone(ids(visible.map((r) => r.gpx))) } }] }
}

/** Hides waypoints whose linked routes are all planned or not viable. */
export const readWaypoints: Access = async ({ req }): Promise<boolean | Where> => {
  if (!req.user) return false
  const editor = hasRole(req.user, 'admin', 'editor')
  const base: Where[] = editor ? [] : [published, unrestricted]
  if (!canSeePlanned(req.user)) {
    const hidden = new Set(ids(await findHiddenRoutes(req)))
    if (hidden.size) {
      const where: Where = { routes: { in: [...hidden] } }
      const query = { collection: 'waypoints', where, depth: 0, pagination: false } as const
      const linked = [
        ...(await req.payload.find(query)).docs,
        ...(await req.payload.find({ ...query, draft: true })).docs,
      ]
      const concealed = linked.filter((w) => ids(w.routes ?? []).every((id) => hidden.has(id)))
      if (concealed.length) base.push({ id: { not_in: ids(concealed) } })
    }
  }
  return base.length ? { and: base } : true
}
