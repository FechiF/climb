import { readFile } from 'node:fs/promises'
import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { processGpx } from '../lib/gpx'
import { timingFromXml } from '../lib/estimate/timing'
import { resolveStopRules } from '../lib/stops/rules'

/** Derives geometry and statistics once, from the uploaded bytes (works with any storage). */
export const processGpxUpload: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (!req.file) return data
  const buffer = req.file.tempFilePath ? await readFile(req.file.tempFilePath) : req.file.data
  const rules = resolveStopRules(await req.payload.findGlobal({ slug: 'stop-rules', req }))
  try {
    const xml = buffer.toString('utf8')
    const recorded = (data.kind ?? originalDoc?.kind) === 'recorded'
    return { ...data, ...processGpx(xml), timing: recorded ? timingFromXml(xml, rules) : null }
  } catch (error) {
    throw new APIError((error as Error).message, 400)
  }
}
