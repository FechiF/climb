import type { CollectionBeforeChangeHook } from 'payload'
import { manilaDay } from '@/hooks/provenanceFromGpx'

export const firstTrackTime = (xml: string): string | null => {
  const raw = xml.match(/<trkpt\b[\s\S]*?<time>\s*([^<]+?)\s*<\/time>/)?.[1]
  const date = raw ? new Date(raw) : null
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null
}

export const setRecordedAt: CollectionBeforeChangeHook = ({ data, req }) => {
  // if (req.file) data.recordedAt = firstTrackTime(req.file.data.toString('utf8'))
  if (req.file) {
    // Only the Philippine calendar date is saved, never the time of day.
    const first = firstTrackTime(req.file.data.toString('utf8'))
    data.recordedAt = first ? manilaDay(first) : null
  }
  return data
}
