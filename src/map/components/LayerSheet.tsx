'use client'

import { MAP_LAYERS, type MapView } from '../state/params'

type Props = { view: MapView; offline?: boolean; layers: string[]; onChange(layers: string[]): void }

export function LayerSheet({ view, offline, layers, onChange }: Props) {
  return (
    <details className="px-4 pb-2">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">Layers</summary>
      <ul>
        {MAP_LAYERS.filter((l) => !(offline && (l.terrain || 'hazard' in l))).map((layer) => {
          const unavailable = layer.terrain && view === '2d'
          return (
            <li key={layer.id}>
              <label className={`flex min-h-11 items-center gap-3 ${unavailable ? 'opacity-50' : ''}`}>
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  disabled={unavailable}
                  checked={layers.includes(layer.id)}
                  onChange={(e) =>
                    onChange(
                      MAP_LAYERS.map((l) => l.id).filter((id) =>
                        id === layer.id ? e.target.checked : layers.includes(id),
                      ),
                    )
                  }
                />
                {layer.label}
                {unavailable ? ' (Topo and 3D)' : ''}
              </label>
            </li>
          )
        })}
      </ul>
    </details>
  )
}
