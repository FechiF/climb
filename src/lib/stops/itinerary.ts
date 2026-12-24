// lib/stops/itinerary.ts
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
  planned?: StopTimes | null
  actual?: (StopTimes & { uuid?: string | null }) | null
  estimate?: Record<string, unknown> | null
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

/** Returns why the stops are invalid, or null. */
export function stopsError(stops: ItineraryStop[]): string | null {
  for (const [i, stop] of stops.entries()) {
    const label = `Stop ${i + 1}`
    if (!relationId(stop.waypoint) && !hasTimes(stop.actual)) {
      return `${label} needs a waypoint or actual times.`
    }
    for (const t of [stop.planned, stop.actual]) {
      if (!t) continue
      for (const [day, time] of [
        [t.arrivalDay, t.arrivalTime],
        [t.departureDay, t.departureTime],
      ] as const) {
        if (Boolean(day) !== Boolean(time)) return `${label}: enter both the day and the time.`
        if (day && toMinutes(day, time) === null) return `${label}: use a whole day and HH:MM.`
        if (day && !Number.isInteger(day)) return `${label}: use a whole day and HH:MM.`
      }
      if ((stopDurationMin(t) ?? 0) < 0) return `${label} departs before it arrives.`
    }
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

/** A duplicated itinerary is a new plan: observations and estimates are not copied. */
export function plannedStopsOnly(stops: ItineraryStop[] = []): ItineraryStop[] {
  return stops
    .filter((s) => relationId(s.waypoint) && (hasTimes(s.planned) || !hasTimes(s.actual)))
    .map(({ waypoint, planned }) => ({ waypoint, planned }))
}
