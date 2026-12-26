import { z } from 'zod'
import { routePackSchema } from '../data/schema'

/** One saved route. Written whole, so a failed update leaves the old copy in place. */
export const offlineRecordSchema = z.object({
  slug: z.string(),
  savedAt: z.string(),
  /** Files the offline page needs, all expected in the shell cache */
  shellUrls: z.array(z.string()),
  pack: routePackSchema,
  /** false for copies saved before Phase 4, or without a built map */
  hasMap: z.boolean().default(false),
})
export type OfflineRecord = z.infer<typeof offlineRecordSchema>
