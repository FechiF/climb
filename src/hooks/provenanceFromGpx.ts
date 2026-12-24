import type { CollectionBeforeChangeHook } from 'payload'

// Keep the Philippine calendar date (UTC+8), stored at noon UTC
export const manilaDay = (iso: string) =>
  `${new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(0, 10)}T12:00:00.000Z`

export const provenanceFromGpx: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const replace = Boolean(data.updateProvenanceFromGpx)
  data.updateProvenanceFromGpx = false

  const ref = 'gpx' in data ? data.gpx : originalDoc?.gpx
  const id = ref && typeof ref === 'object' ? ref.id : ref
  if (!id) return data

  const current = { ...originalDoc?.provenance, ...data.provenance }
  const blank = !current.sourceType && !current.sourceRef && !current.observedOn
  const fromGpx = current.sourceType === 'gpx-track'
  // Leave reports, observations and other sources alone unless ticked
  if (!replace && !blank && !fromGpx) return data

  const file = await req.payload.findByID({ collection: 'gpx-files', id, depth: 0, req })
  const sourceRef = `GPX file: ${file.filename}`
  const recorded = file.recordedAt ? manilaDay(file.recordedAt) : null
  const newSource = current.sourceRef !== sourceRef
  // Same file: keep a hand-corrected date, fill only if empty
  const observedOn = replace || newSource ? recorded : current.observedOn || recorded
  const changed = newSource || current.observedOn?.slice(0, 10) !== observedOn?.slice(0, 10)

  data.provenance = {
    ...current,
    sourceType: 'gpx-track',
    sourceRef,
    observedOn,
    // New source data has not been verified
    ...(changed && (replace || fromGpx) ? { verifiedOn: null, verifiedBy: null } : {}),
  }
  return data
}
