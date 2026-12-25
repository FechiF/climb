/** Planned-versus-actual durations. Pure; computed on demand, nothing is stored. */
import { toMinutes, type ItineraryEntry, type ItineraryStop } from '../stops/itinerary'

export type Observation = {
  itineraryId: number
  kind: 'stop' | 'leg'
  /** Waypoint UUIDs; equal for a stop */
  fromUuid: string
  toUuid: string
  day: number
  plannedMin: number
  /** From GPS-detected stops and from typed report times: kept apart, never mixed */
  gpsMin: number | null
  reportMin: number | null
}

type Visit = { uuid: string; arrive?: ItineraryEntry; depart?: ItineraryEntry; stop?: ItineraryStop }

const planned = (e?: ItineraryEntry) => toMinutes(e?.day, e?.time)
const reported = (e?: ItineraryEntry) => toMinutes(e?.actualDay, e?.actualTime)
const gpsArrive = (s?: ItineraryStop) => toMinutes(s?.actual?.arrivalDay, s?.actual?.arrivalTime)
const gpsDepart = (s?: ItineraryStop) => toMinutes(s?.actual?.departureDay, s?.actual?.departureTime)

/**
 * Consecutive entries at one waypoint form a visit: its first "arrive" and last "depart".
 * A named place without a waypoint breaks the chain (null), so no leg spans it.
 */
function visits(entries: ItineraryEntry[]): (Visit | null)[] {
  const found: (Visit | null)[] = []
  for (const entry of entries) {
    const uuid = entry.waypointUuid
    if (!uuid) {
      if (entry.placeName) found.push(null)
      continue
    }
    let visit = found[found.length - 1]
    if (visit?.uuid !== uuid) found.push((visit = { uuid }))
    if (entry.kind === 'arrive') visit.arrive ??= entry
    if (entry.kind === 'depart') visit.depart = entry
  }
  return found
}

/** Pairs GPS stops with visits of the same waypoint and day, closest times first. */
function attachStops(list: Visit[], stops: ItineraryStop[]) {
  const pairs = list.flatMap((visit) => {
    const day = (visit.arrive ?? visit.depart)?.day
    const at = planned(visit.arrive) ?? planned(visit.depart)
    if (at === null) return []
    return stops.flatMap((stop) => {
      if (stop.waypointUuid !== visit.uuid || stop.actual?.arrivalDay !== day) return []
      const time = visit.arrive ? gpsArrive(stop) : gpsDepart(stop)
      return time === null ? [] : [{ visit, stop, gap: Math.abs(time - at) }]
    })
  })
  const used = new Set<ItineraryStop>()
  for (const { visit, stop } of pairs.sort((a, b) => a.gap - b.gap)) {
    if (visit.stop || used.has(stop)) continue
    visit.stop = stop
    used.add(stop)
  }
}

const span = (from: number | null, to: number | null) =>
  from === null || to === null ? null : to - from

export function compareItinerary(itinerary: {
  id: number
  entries?: ItineraryEntry[] | null
  stops?: ItineraryStop[] | null
}) {
  const chain = visits(itinerary.entries ?? [])
  attachStops(
    chain.filter((v): v is Visit => v !== null),
    itinerary.stops ?? [],
  )
  const rows: Observation[] = []
  let excluded = 0

  const add = (
    kind: Observation['kind'],
    from: Visit,
    to: Visit,
    day: number,
    plannedMin: number | null,
    gps: number | null,
    report: number | null,
  ) => {
    if (plannedMin === null || (gps === null && report === null)) return
    // Times out of order (such as AM typed as PM) are left out, not corrected.
    if (plannedMin < 0 || (gps ?? 0) < 0 || (report ?? 0) < 0) {
      excluded++
      return
    }
    rows.push({
      itineraryId: itinerary.id,
      kind,
      fromUuid: from.uuid,
      toUuid: to.uuid,
      day,
      plannedMin,
      gpsMin: gps,
      reportMin: report,
    })
  }

  chain.forEach((visit, i) => {
    if (!visit) return
    const previous = chain[i - 1]
    if (previous?.depart && visit.arrive) {
      add(
        'leg',
        previous,
        visit,
        previous.depart.day!,
        span(planned(previous.depart), planned(visit.arrive)),
        span(gpsDepart(previous.stop), gpsArrive(visit.stop)),
        span(reported(previous.depart), reported(visit.arrive)),
      )
    }
    if (visit.arrive && visit.depart) {
      add(
        'stop',
        visit,
        visit,
        visit.arrive.day!,
        span(planned(visit.arrive), planned(visit.depart)),
        span(gpsArrive(visit.stop), gpsDepart(visit.stop)),
        span(reported(visit.arrive), reported(visit.depart)),
      )
    }
  })
  return { rows, excluded }
}

export type Differences = {
  samples: number
  climbs: number
  /** Actual minus planned; positive means it took longer */
  medianDiffMin: number
  minDiffMin: number
  maxDiffMin: number
} | null

function differences(rows: Observation[], source: 'gpsMin' | 'reportMin'): Differences {
  const used = rows.filter((r) => r[source] !== null)
  if (!used.length) return null
  const diffs = used.map((r) => r[source]! - r.plannedMin).sort((a, b) => a - b)
  const n = diffs.length
  return {
    samples: n,
    climbs: new Set(used.map((r) => r.itineraryId)).size,
    medianDiffMin: (diffs[Math.floor((n - 1) / 2)] + diffs[Math.ceil((n - 1) / 2)]) / 2,
    minDiffMin: diffs[0],
    maxDiffMin: diffs[n - 1],
  }
}

/** Groups by waypoint pair across climbs. Reports numbers only; draws no conclusions. */
export function aggregate(rows: Observation[]) {
  const groups = new Map<string, Observation[]>()
  for (const row of rows) {
    const key = `${row.kind}|${row.fromUuid}|${row.toUuid}`
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  return [...groups.values()].map((group) => ({
    kind: group[0].kind,
    fromUuid: group[0].fromUuid,
    toUuid: group[0].toUuid,
    gps: differences(group, 'gpsMin'),
    report: differences(group, 'reportMin'),
  }))
}
