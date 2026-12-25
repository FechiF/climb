'use client'

import { useRowLabel } from '@payloadcms/ui'

type Entry = { day?: number; time?: string; activity?: string }

export const EntryRowLabel = () => {
  const { data, rowNumber = 0 } = useRowLabel<Entry>()

  if (!data?.activity) return <span>Entry {rowNumber + 1}</span>

  return (
    <span>
      D{data.day} · {data.time} · {data.activity}
    </span>
  )
}
