'use client'

import dynamic from 'next/dynamic'

/** Keeps MapLibre out of server rendering. */
export const ClimbMapLoader = dynamic(() => import('./ClimbMap').then((m) => m.ClimbMap), {
  ssr: false,
  loading: () => <p className="px-4 py-2">Loading map…</p>,
})
