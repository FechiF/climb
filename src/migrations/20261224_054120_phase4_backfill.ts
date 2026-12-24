import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   SELECT id FROM gpx_files
WHERE concat_ws(' ', track::text, profile::text, stats::text) ~ '\d{4}-\d{2}-\d{2}T\d{2}:';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Migration code
}
