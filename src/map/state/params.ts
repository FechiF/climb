import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs'

export const MAP_VIEWS = ['2d', 'topo', '3d'] as const
export type MapView = (typeof MAP_VIEWS)[number]

export const MAP_LAYERS = [
  { id: 'route', label: 'Route', terrain: false },
  { id: 'waypoints', label: 'Jump-off, exit and waypoints', terrain: false },
  { id: 'hillshade', label: 'Hillshade', terrain: true },
  { id: 'contours', label: 'Contour lines', terrain: true },
] as const
export type LayerId = (typeof MAP_LAYERS)[number]['id']

/** The shareable map state. Defaults are left out of the URL. */
export const mapParams = {
  view: parseAsStringLiteral(MAP_VIEWS).withDefault('2d'),
  layers: parseAsArrayOf(parseAsString).withDefault(MAP_LAYERS.map((l) => l.id)),
  /** Selected segment, in metres along the route. `from` alone is a start point. */
  from: parseAsInteger,
  to: parseAsInteger,
}
