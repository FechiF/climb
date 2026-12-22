import type { CollectionBeforeChangeHook } from 'payload'

export const firstTrackTime = (xml: string): string | null => {
  const raw = xml.match(/<trkpt\b[\s\S]*?<time>\s*([^<]+?)\s*<\/time>/)?.[1]
  const date = raw ? new Date(raw) : null
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
}

export const setRecordedAt: CollectionBeforeChangeHook = ({ data, req }) => {
  if (req.file) data.recordedAt = firstTrackTime(req.file.data.toString('utf8'))
  return data
}
