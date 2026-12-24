import { randomUUID } from 'node:crypto'

/** Server utilities for itinerary stops. Times are day number + Philippine local time. */
export type StopTimes = {
  arrivalDay?: number | null
  arrivalTime?: string | null
  departureDay?: number | null
  departureTime?: string | null
}

export type ItineraryStop = {
  id?: string | null
  waypoint?: unknown
  waypointUuid?: string | null
  actual?: (StopTimes & { uuid?: string | null }) | null
  estimate?: Record<string, unknown> | null
}

/** One timeline row, as planned or as typed from a climb report. */
export type ItineraryEntry = {
  id?: string | null
  day?: number | null
  time?: string | null
  kind?: 'depart' | 'arrive' | 'activity' | null
  activity?: string | null
  waypoint?: unknown
  waypointUuid?: string | null
  placeName?: string | null
  notes?: string | null
  actualDay?: number | null
  actualTime?: string | null
  estimate?: { travelMin?: number | null } | null
}

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export const relationId = (value: unknown): number | null => {
  const id = value && typeof value === 'object' ? (value as { id?: unknown }).id : value
  // Numeric strings count, so the access guard cannot be skipped by sending "5".
  const n = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : id
  return typeof n === 'number' ? n : null
}

/** Minutes from 00:00 of day 1, or null if not recorded. */
export function toMinutes(day?: number | null, time?: string | null): number | null {
  if (!day || !time || !TIME_PATTERN.test(time)) return null
  const [h, m] = time.split(':').map(Number)
  return (day - 1) * 1440 + h * 60 + m
}

export function stopDurationMin(times?: StopTimes | null): number | null {
  const from = toMinutes(times?.arrivalDay, times?.arrivalTime)
  const to = toMinutes(times?.departureDay, times?.departureTime)
  return from === null || to === null ? null : to - from
}

const hasTimes = (t?: StopTimes | null) =>
  Boolean(t && (t.arrivalDay || t.arrivalTime || t.departureDay || t.departureTime))

const badDay = (day?: number | null) => day != null && !(Number.isInteger(day) && day >= 1)
const badTime = (time?: string | null) => Boolean(time) && !TIME_PATTERN.test(time!)

/** Returns why the timeline rows are invalid, or null. Order is never checked here. */
export function entriesError(entries: ItineraryEntry[]): string | null {
  for (const [i, e] of entries.entries()) {
    const label = `Entry ${i + 1}`
    if (badDay(e.day) || badDay(e.actualDay)) return `${label}: days are whole numbers from 1.`
    if (badTime(e.time) || badTime(e.actualTime)) return `${label}: use 24-hour HH:MM.`
    if (Boolean(e.actualDay) !== Boolean(e.actualTime)) {
      return `${label}: enter both the actual day and time.`
    }
  }
  return null
}

/** Points out times that go backwards. Nothing is reordered or corrected. */
export function timeWarnings(entries: ItineraryEntry[]): string[] {
  const warnings: string[] = []
  for (const [label, dayKey, timeKey] of [
    ['planned', 'day', 'time'],
    ['actual', 'actualDay', 'actualTime'],
  ] as const) {
    let last: { row: number; at: number; text: string } | null = null
    entries.forEach((e, i) => {
      const at = toMinutes(e[dayKey], e[timeKey])
      if (at === null) return
      const text = `Day ${e[dayKey]} ${e[timeKey]}`
      if (last && at < last.at) {
        warnings.push(
          `Entry ${i + 1} (${label} ${text}) is earlier than entry ${last.row} (${last.text}).`,
        )
      }
      last = { row: i + 1, at, text }
    })
  }
  return warnings
}

/** Returns why the recorded stops are invalid, or null. */
export function stopsError(stops: ItineraryStop[]): string | null {
  for (const [i, stop] of stops.entries()) {
    const label = `Stop ${i + 1}`
    const t = stop.actual
    const from = toMinutes(t?.arrivalDay, t?.arrivalTime)
    const to = toMinutes(t?.departureDay, t?.departureTime)
    if (from === null || to === null) return `${label} needs arrival and departure day and time.`
    if (badDay(t?.arrivalDay) || badDay(t?.departureDay)) {
      return `${label}: days are whole numbers from 1.`
    }
    if (to < from) return `${label} departs before it arrives.`
  }
  return null
}

/**
 * Sets each stop's waypoint UUID and actual-stop UUID.
 * `previous` must be empty on create, so duplicated documents get new UUIDs.
 */
export function assignStopIds(
  stops: ItineraryStop[],
  previous: ItineraryStop[],
  waypointUuids: Map<number, string>,
  newUuid: () => string = randomUUID,
): ItineraryStop[] {
  const byRow = new Map(previous.map((s) => [s.id, s.actual?.uuid]))
  const known = new Set(previous.map((s) => s.actual?.uuid).filter(Boolean))
  const used = new Set<string>()

  // Rows that kept their id claim their UUID first, so a copied row cannot take it.
  const kept = stops.map((stop) => {
    const uuid = hasTimes(stop.actual) && stop.id ? byRow.get(stop.id) : null
    if (uuid) used.add(uuid)
    return uuid
  })

  return stops.map((stop, i) => {
    let uuid: string | null = null
    if (hasTimes(stop.actual)) {
      uuid = kept[i] ?? null
      if (!uuid) {
        const sent = stop.actual?.uuid
        uuid = sent && known.has(sent) && !used.has(sent) ? sent : newUuid()
        used.add(uuid)
      }
    }
    const waypoint = relationId(stop.waypoint)
    return {
      ...stop,
      waypointUuid: (waypoint && waypointUuids.get(waypoint)) || null,
      actual: { ...stop.actual, uuid },
    }
  })
}

/** A duplicated itinerary is a new plan: what happened last time is not copied. */
export const planEntriesOnly = (entries: ItineraryEntry[] = []): ItineraryEntry[] =>
  entries.map(({ day, time, kind, activity, waypoint, placeName, notes }) => ({
    day,
    time,
    kind,
    activity,
    waypoint,
    placeName,
    notes,
  }))
