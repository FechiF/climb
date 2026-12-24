import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  // Put at the START of up() in the generated migration. It stops the migration, changing
  // nothing, if recorded or planned stops already exist.
  await db.execute(sql`
  DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM "itineraries_stops")
      OR EXISTS (SELECT 1 FROM "_itineraries_v_version_stops") THEN
      RAISE EXCEPTION 'Itinerary stops exist: move their planned times to entries first.';
    END IF;
  END $$;
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Migration code
}
