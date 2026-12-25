import {
  parseAsArrayOf,
  parseAsFloat,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs'

export const MAP_VIEWS = ['2d', 'topo', '3d'] as const

/** The whole shareable map state. Defaults are left out of the URL. */
export const mapParams = {
  view: parseAsStringLiteral(MAP_VIEWS).withDefault('2d'),
  layers: parseAsArrayOf(parseAsString).withDefault(['route', 'waypoints']),
  /** Selected segment, in metres along the route */
  from: parseAsInteger,
  to: parseAsInteger,
  /** Camera. Absent means "fit the route". */
  z: parseAsFloat,
  lat: parseAsFloat,
  lng: parseAsFloat,
}
export type MapView = (typeof MAP_VIEWS)[number]
