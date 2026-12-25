import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { aggregate, compareItinerary, type Observation } from '../lib/compare/compare'

const fail = (message: string, status: number) => Response.json({ error: message }, { status })

/** Everything is read as the current user, so hidden routes and waypoints stay hidden. */
const asUser = (req: PayloadRequest) =>
  ({ overrideAccess: false, user: req.user, depth: 0, req }) as const

async function withNames<T extends { fromUuid: string; toUuid: string }>(
  req: PayloadRequest,
  rows: T[],
) {
  const uuids = [...new Set(rows.flatMap((r) => [r.fromUuid, r.toUuid]))]
  const names = new Map<string, string>()
  if (uuids.length) {
    const { docs } = await req.payload.find({
      collection: 'waypoints',
      where: { uuid: { in: uuids } },
      pagination: false,
      ...asUser(req),
    })
    for (const w of docs as any[]) names.set(w.uuid, w.name)
  }
  return rows.map((r) => ({
    ...r,
    from: names.get(r.fromUuid) ?? null,
    to: names.get(r.toUuid) ?? null,
  }))
}

const endpoint = (
  run: (req: PayloadRequest, id: number) => Promise<Record<string, unknown>>,
): Endpoint => ({
  path: '/:id/comparison',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return fail('Sign in first.', 401)
    const id = Number(req.routeParams?.id)
    if (!Number.isInteger(id)) return fail('Invalid ID.', 400)
    try {
      return Response.json(await run(req, id))
    } catch (error) {
      if (error instanceof APIError) return fail('Not found.', 404)
      throw error
    }
  },
})

/** GET /api/itineraries/:id/comparison */
export const itineraryComparison = endpoint(async (req, id) => {
  const doc: any = await req.payload.findByID({ collection: 'itineraries', id, ...asUser(req) })
  const { rows, excluded } = compareItinerary(doc)
  return { rows: await withNames(req, rows), excluded }
})

/** GET /api/routes/:id/comparison, across the itineraries the user can see. */
export const routeComparison = endpoint(async (req, id) => {
  await req.payload.findByID({ collection: 'routes', id, ...asUser(req) })
  const { docs } = await req.payload.find({
    collection: 'itineraries',
    where: { route: { equals: id } },
    pagination: false,
    ...asUser(req),
  })
  const rows: Observation[] = []
  let excluded = 0
  for (const doc of docs as any[]) {
    const result = compareItinerary(doc)
    rows.push(...result.rows)
    excluded += result.excluded
  }
  return { itineraries: docs.length, groups: await withNames(req, aggregate(rows)), excluded }
})
