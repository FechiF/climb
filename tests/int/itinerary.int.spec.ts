import { describe, expect, it } from 'vitest'
import { readGpxFiles, readItineraries } from '../../src/access/routes'
import { stableUuid } from '../../src/fields/uuid'
import {
  assignStopIds,
  entriesError,
  planEntriesOnly,
  timeWarnings,
  stopDurationMin,
  stopsError,
  type ItineraryEntry,
  type ItineraryStop,
} from '../../src/lib/stops/itinerary'

const actual = { arrivalDay: 1, arrivalTime: '10:00' }
const ids = () => {
  let n = 0
  return () => `new-${++n}`
}

describe('waypoint uuid', () => {
  const run = (operation: string, uuid?: string) =>
    stableUuid({ operation, originalDoc: { uuid } } as never) as string

  it('is kept on update and replaced on create or duplicate', () => {
    expect(run('update', 'a')).toBe('a')
    expect(run('create', 'a') === 'a').toBe(false)
    expect(run('update').length).toBe(36)
  })
})

describe('itinerary stops', () => {
  const waypoints = new Map([[1, 'w-1']])

  it('keeps actual-stop UUIDs through reordering and gives copied rows new ones', () => {
    const previous = [
      { id: 'a', waypoint: 1, actual: { ...actual, uuid: 'u-a' } },
      { id: 'b', actual: { ...actual, uuid: 'u-b' } },
    ]
    const copy = { ...previous[0], id: 'c' }
    const result = assignStopIds([copy, previous[1], previous[0]], previous, waypoints, ids())
    expect(result.map((s) => s.actual?.uuid)).toEqual(['new-1', 'u-b', 'u-a'])
    expect(result.map((s) => s.waypointUuid)).toEqual(['w-1', null, 'w-1'])
  })

  it('ignores sent UUIDs on create', () => {
    const stops = [{ actual: { ...actual, uuid: 'copied' } }, { waypoint: 1 }]
    const result = assignStopIds(stops, [], waypoints, ids())
    expect(result.map((s) => s.actual?.uuid)).toEqual(['new-1', null])
  })

  it('requires complete, ordered times on recorded stops', () => {
    const full = { ...actual, departureDay: 2, departureTime: '05:00' }
    expect(stopDurationMin(full)).toBe(1140)
    expect(stopsError([{ actual: full }])).toBe(null)
    const bad: ItineraryStop[] = [
      { waypoint: 1 },
      { actual },
      { actual: { ...actual, departureDay: 1, departureTime: '09:00' } },
    ]
    for (const stop of bad) expect(stopsError([stop]) === null).toBe(false)
  })
})

/* Rows from the owner's sample itinerary, including its 11:30 PM entry. */
const row = (day: number, time: string, activity: string): ItineraryEntry => ({
  day,
  time,
  activity,
  kind: 'activity',
})
const sample = [
  row(1, '01:00', 'Assembly at Genesis Bus Station'),
  row(1, '21:00', 'Lights out'),
  row(2, '05:00', 'Wake up'),
  row(2, '11:00', 'ETA Papaya River; Lunch'),
  row(2, '23:30', 'Resume descent'),
  row(2, '13:30', 'ETA Nanay Cording'),
]

describe('itinerary entries', () => {
  it('accepts rows with no waypoint', () => {
    expect(entriesError(sample)).toBe(null)
  })

  it('warns about a time that goes backwards, without changing it', () => {
    const warnings = timeWarnings(sample)
    expect(warnings.length).toBe(1)
    expect(warnings[0].startsWith('Entry 6 (planned Day 2 13:30)')).toBe(true)
    expect(sample[4].time).toBe('23:30')
  })

  it('rejects malformed values', () => {
    const bad: ItineraryEntry[] = [{ day: 0 }, { day: 1.5 }, { time: '1:00 AM' }, { actualDay: 1 }]
    for (const entry of bad) expect(entriesError([entry]) === null).toBe(false)
  })

  it('copies the plan but not what happened', () => {
    const [copy] = planEntriesOnly([
      { ...sample[0], id: 'a', actualDay: 1, actualTime: '01:10', estimate: { travelMin: 5 } },
    ])
    expect([copy.activity, copy.time]).toEqual([sample[0].activity, '01:00'])
    expect(['id' in copy, 'actualTime' in copy, 'estimate' in copy]).toEqual([false, false, false])
  })
})

/* A tiny in-memory stand-in for payload.find, enough for the access rules. */
type Doc = Record<string, any>
const values = (doc: unknown, path: string[]): unknown[] => {
  if (Array.isArray(doc)) return doc.flatMap((d) => values(d, path))
  if (!path.length) return doc === undefined || doc === null ? [] : [doc]
  return values((doc as Doc)?.[path[0]], path.slice(1))
}
const matches = (doc: Doc, where: Doc): boolean =>
  Object.entries(where).every(([key, cond]) => {
    if (key === 'and') return cond.every((w: Doc) => matches(doc, w))
    if (key === 'or') return cond.some((w: Doc) => matches(doc, w))
    const found = values(doc, key.split('.'))
    const [[op, arg]] = Object.entries(cond) as [[string, any]]
    if (op === 'equals') return found.includes(arg)
    if (op === 'not_equals') return !found.includes(arg)
    if (op === 'in') return found.some((v) => arg.includes(v))
    if (op === 'not_in') return !found.some((v) => arg.includes(v))
    return found.length > 0 === arg
  })

const route = (id: number, routeStatus: string) => ({ id, routeStatus, _status: 'published' })
const waypoint = (id: number, routes: number[]) => ({ id, routes, _status: 'published' })
const itinerary = (id: number, routeId: number | null, waypointId: number) => ({
  id,
  route: routeId,
  stops: [{ waypoint: waypointId }],
  entries: [] as Doc[],
  _status: 'published',
})

const db: Record<string, Doc[]> = {
  routes: [route(1, 'established'), route(2, 'planned')],
  waypoints: [waypoint(10, [1]), waypoint(20, [2])],
  itineraries: [
    itinerary(100, 1, 10),
    itinerary(101, 2, 10),
    itinerary(102, 1, 20),
    itinerary(103, null, 10),
    // hidden waypoint used only in the timeline
    { ...itinerary(104, 1, 10), entries: [{ waypoint: 20 }] },
  ],
}

const visibleTo = async (user: Doc | null) => {
  const payload = {
    find: async ({ collection, where }: Doc) => ({
      docs: db[collection].filter((d) => !where || matches(d, where)),
    }),
  }
  const access = await readItineraries({ req: { user, payload } } as never)
  if (typeof access === 'boolean') return access ? db.itineraries.map((d) => d.id) : []
  return db.itineraries.filter((d) => matches(d, access as Doc)).map((d) => d.id)
}

describe('itinerary access', () => {
  it('hides hidden routes and waypoints', async () => {
    expect(await visibleTo(null)).toEqual([])
    expect(await visibleTo({ role: 'member' })).toEqual([100])
    expect(await visibleTo({ role: 'editor' })).toEqual([100])
    expect(await visibleTo({ role: 'admin' })).toEqual([100])
  })

  it('shows them to people who can see planned routes', async () => {
    expect(await visibleTo({ role: 'editor', positions: ['eb'] })).toEqual([100, 101, 102, 103, 104])
    expect(await visibleTo({ role: 'member', positions: ['explo-team'] })).toEqual([100, 101, 102, 104])
  })
})

describe('gpx file access', () => {
  it('hides a file linked to a hidden route from editors without a position', async () => {
    const payload = {
      find: async ({ collection, where }: Doc) => ({
        docs: db[collection].filter((d) => !where || matches(d, where)),
      }),
    }
    const user = { role: 'editor' }
    const access = (await readGpxFiles({ req: { user, payload } } as never)) as Doc
    const files = [{ id: 1, route: 1 }, { id: 2, route: 2 }, { id: 3 }]
    expect(files.filter((f) => matches(f, access)).map((f) => f.id)).toEqual([1, 3])
  })
})
