/** Run once after the migration: pnpm payload run scripts/backfill-gpx-timing.ts */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { timingFromXml } from '../src/lib/estimate/timing'
import { resolveStopRules } from '../src/lib/stops/rules'

const payload = await getPayload({ config })
const rules = resolveStopRules((await payload.findGlobal({ slug: 'stop-rules' })) as any)
const { docs } = await payload.find({
  collection: 'gpx-files',
  where: { kind: { equals: 'recorded' } },
  depth: 0,
  pagination: false,
})
for (const file of docs) {
  try {
    const full = path.resolve(process.env.UPLOAD_DIR ?? 'uploads', 'gpx', file.filename!)
    const timing = timingFromXml(await readFile(full, 'utf8'), rules)
    await payload.update({ collection: 'gpx-files', id: file.id, data: { timing } as any })
    console.log(`${file.filename}: ${timing ? `${timing.stops.length} stops` : 'no times'}`)
  } catch (error) {
    console.error(`${file.filename}: ${(error as Error).message}`)
  }
}
process.exit(0)
