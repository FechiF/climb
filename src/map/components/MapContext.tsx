'use client'

import { createContext, useContext } from 'react'
import type { RoutePack } from '../data/schema'
import type { CursorStore } from '../state/cursorStore'

/** Stable values only: the pack and the cursor store itself, not the cursor position. */
export const MapContext = createContext<{ pack: RoutePack; cursor: CursorStore } | null>(null)

export function useMapContext() {
  const value = useContext(MapContext)
  if (!value) throw new Error('useMapContext must be used inside MapContext')
  return value
}
