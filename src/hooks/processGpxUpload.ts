import { readFile } from 'node:fs/promises'
import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { processGpx } from '../lib/gpx'

/** Derives geometry and statistics once, from the uploaded bytes (works with any storage). */
export const processGpxUpload: CollectionBeforeChangeHook = async ({ data, req }) => {
  if (!req.file) return data
  const buffer = req.file.tempFilePath ? await readFile(req.file.tempFilePath) : req.file.data
  try {
    return { ...data, ...processGpx(buffer.toString('utf8')) }
  } catch (error) {
    throw new APIError((error as Error).message, 400)
  }
}
