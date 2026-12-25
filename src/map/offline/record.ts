import { z } from 'zod'
import { routePackSchema } from '../data/schema'

/** One saved route. Written whole, so a failed update leaves the old copy in place. */
export const offlineRecordSchema = z.object({
  slug: z.string(),
  savedAt: z.string(),
  /** Files the offline page needs, all expected in the shell cache */
  shellUrls: z.array(z.string()),
  pack: routePackSchema,
})
export type OfflineRecord = z.infer<typeof offlineRecordSchema>
