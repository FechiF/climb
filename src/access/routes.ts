// src/access/routes.ts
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
export const findHiddenRoutes = async (req: PayloadRequest) => [
  ...(await findRoutes(req, hiddenStatus)),
  ...(await findRoutes(req, hiddenStatus, true)),
]

/** A track is only as visible as the route that uses it. Unlinked files stay hidden from members. */
export const readGpxFiles: Access = async ({ req }): Promise<boolean | Where> => {
  if (!req.user) return false
  const planned = canSeePlanned(req.user)
  if (hasRole(req.user, 'admin', 'editor')) {
    if (planned) return true
    const routes = await findHiddenRoutes(req)
    return {
      and: [
        { id: { not_in: orNone(ids(routes.map((r) => r.gpx))) } },
        { or: [{ route: { exists: false } }, { route: { not_in: orNone(ids(routes)) } }] },
      ],
    }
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

/**
 * An itinerary is visible only if its route and every waypoint in it are visible,
 * in both the published and the latest draft version of the itinerary.
 */
export const readItineraries: Access = async (args): Promise<boolean | Where> => {
  const { req } = args
  if (!req.user) return false
  const editor = hasRole(req.user, 'admin', 'editor')
  const planned = canSeePlanned(req.user)
  const and: Where[] = editor ? [] : [published, unrestricted]

  if (!editor) {
    const visible = await findRoutes(req, publicRoute)
    if (planned)
      visible.push(...(await findRoutes(req, { and: [hiddenStatus, unrestricted] }, true)))
    and.push({ route: { in: orNone(ids(visible)) } })
  }
  if (!planned) {
    // A deleted route leaves no way to tell whether it was hidden.
    and.push({ route: { exists: true } })
    const hidden = ids(await findHiddenRoutes(req))
    if (hidden.length) and.push({ route: { not_in: hidden } })
  }

  const waypointAccess = await readWaypoints(args)
  if (waypointAccess === false) return false
  if (waypointAccess !== true) {
    const find = { collection: 'waypoints', depth: 0, pagination: false } as const
    const visible = new Set(ids((await req.payload.find({ ...find, where: waypointAccess })).docs))
    const concealed = ids((await req.payload.find(find)).docs).filter((id) => !visible.has(id))
    if (concealed.length) {
      const query = {
        collection: 'itineraries',
        where: {
          or: [{ 'entries.waypoint': { in: concealed } }, { 'stops.waypoint': { in: concealed } }],
        } as Where,
        depth: 0,
        pagination: false,
      } as const
      const blocked = ids([
        ...(await req.payload.find(query)).docs,
        ...(await req.payload.find({ ...query, draft: true })).docs,
      ])
      if (blocked.length) and.push({ id: { not_in: blocked } })
    }
  }
  return and.length ? { and } : true
}

/** Editors can change only the itineraries they can see. */
export const updateItineraries: Access = (args) =>
  hasRole(args.req.user, 'admin', 'editor') ? readItineraries(args) : false

export const deleteItineraries: Access = (args) =>
  hasRole(args.req.user, 'admin') ? readItineraries(args) : false

/** Old versions can name routes and waypoints that were hidden then. */
export const readItineraryVersions: Access = ({ req }) =>
  hasRole(req.user, 'admin', 'editor') && canSeePlanned(req.user)
