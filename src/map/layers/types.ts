import type { Map } from 'maplibre-gl'
import type { RoutePack } from '../data/schema'

export type ClimbLayer = {
  id: string
  label: string
  add(map: Map, data: RoutePack): void
  remove(map: Map): void
  setVisible(map: Map, visible: boolean): void
}
