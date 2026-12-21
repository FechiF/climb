import path from 'node:path'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { ingestAdminAreas } from '../src/plugins/ph-admin-areas/ingest'

console.log('ingest script loaded')

const payload = await getPayload({ config })
const dir = path.resolve(
  process.env.ADMIN_AREAS_DIR ?? 'data/barangay-boundaries-2023-10-24-hierarchical',
)
console.log(`Reading from ${dir}`)

try {
  const report = await ingestAdminAreas(payload, {
    dir,
    retireMissing: process.env.RETIRE_MISSING === '1',
  })
  console.log(JSON.stringify(report, null, 2))
  process.exitCode = report.missingFiles.length ? 1 : 0
} catch (err) {
  console.error(err)
  process.exitCode = 1
}
process.exit()
