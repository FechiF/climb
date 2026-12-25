'use client'

import dynamic from 'next/dynamic'

export const OfflineAppLoader = dynamic(() => import('./OfflineApp').then((m) => m.OfflineApp), {
  ssr: false,
  loading: () => <p className="p-4">Loading…</p>,
})
