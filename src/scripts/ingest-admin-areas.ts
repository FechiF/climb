import { getPayload } from 'payload'
import config from '../src/payload.config'
import { ingestAdminAreas } from '../src/plugins/ph-admin-areas'

async function main() {
  const payload = await getPayload({ config })
  const report = await ingestAdminAreas(payload, {
    dir: process.env.ADMIN_AREAS_DIR ?? 'data/admin-areas',
    retireMissing: process.env.RETIRE_MISSING === '1',
  })
  console.log(JSON.stringify(report, null, 2))
  process.exit(0)
}
main()
