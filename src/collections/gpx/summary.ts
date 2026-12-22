import { readFile } from 'node:fs/promises'
import { gpx } from '@tmcw/togeojson'
import { DOMParser } from '@xmldom/xmldom'
import { APIError, type CollectionBeforeChangeHook, type Field } from 'payload'
import { elevationMetrics } from './elevation'
import type { Geometry, Position } from 'geojson'

export type LngLat = [number, number]

export function metresBetween([lng1, lat1]: number[], [lng2, lat2]: number[]): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 12_742_000 * Math.asin(Math.sqrt(a))
}

/** Start, end and horizontal length of the tracks (or routes) in a GPX file. */
export function summarizeGpx(xml: string) {
  let lines: Position[][]
  try {
    const doc = new DOMParser().parseFromString(xml, 'text/xml')
    lines = gpx(doc as unknown as Document)
      .features.flatMap(({ geometry: g }) => {
        if (g?.type === 'LineString') return [g.coordinates]
        if (g?.type === 'MultiLineString') return g.coordinates
        return []
      })
      .filter((line) => line.length > 1)
  } catch {
    throw new APIError('This file is not a readable GPX file.', 400, undefined, true)
  }
  if (!lines.length) return null // e.g. waypoints only

  // Gaps between segments are not counted.
  let metres = 0
  let points = 0
  let withElevation = 0
  const profiles: [number, number][][] = []
  for (const line of lines) {
    let along = 0
    const profile: [number, number][] = []
    line.forEach((p, i) => {
      if (i) along += metresBetween(line[i - 1], p)
      points++
      if (Number.isFinite(p[2])) {
        withElevation++
        profile.push([along, p[2]])
      }
    })
    metres += along
    profiles.push(profile)
  }
  // Missing elevation is reported as unknown, never as zero.
  const elevation = withElevation >= points * 0.9 ? elevationMetrics(profiles) : null

  const first = lines[0][0]
  const last = lines[lines.length - 1][lines[lines.length - 1].length - 1]
  return {
    start: [first[0], first[1]] as LngLat,
    end: [last[0], last[1]] as LngLat,
    metrics: {
      distanceKm: Math.round(metres / 10) / 100,
      elevationGainM: elevation?.elevationGainM ?? null,
      elevationLossM: elevation?.elevationLossM ?? null,
      highestPointM: elevation?.highestPointM ?? null,
    },
  }
}

/** Shared by gpx-files and routes. */
export const metricFields: Field[] = [
  { name: 'distanceKm', type: 'number', label: 'Distance (km)', admin: { readOnly: true } },
  { name: 'elevationGainM', type: 'number', label: 'Total ascent (m)', admin: { readOnly: true } },
  { name: 'elevationLossM', type: 'number', label: 'Total descent (m)', admin: { readOnly: true } },
  { name: 'highestPointM', type: 'number', label: 'Highest point (m)', admin: { readOnly: true } },
]

/** Add to the gpx-files collection `fields`. */
export const gpxSummaryFields: Field[] = [
  { name: 'startPoint', type: 'point', admin: { readOnly: true } },
  { name: 'endPoint', type: 'point', admin: { readOnly: true } },
  { name: 'metrics', type: 'group', fields: metricFields },
]

/** Add to the gpx-files collection `hooks.beforeChange`. */
export const summarizeGpxUpload: CollectionBeforeChangeHook = async ({ data, req }) => {
  const file = req.file
  if (!file) return data // metadata-only edit

  const buffer = file.data?.length
    ? file.data
    : file.tempFilePath
      ? await readFile(file.tempFilePath)
      : undefined
  if (!buffer) return data

  const summary = summarizeGpx(buffer.toString('utf8'))
  return {
    ...data,
    startPoint: summary?.start ?? null,
    endPoint: summary?.end ?? null,
    metrics: summary?.metrics ?? {
      distanceKm: null,
      elevationGainM: null,
      elevationLossM: null,
      highestPointM: null,
    },
  }
}
