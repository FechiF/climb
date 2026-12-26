import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "itineraries_entries" DROP COLUMN "actual_day";
  ALTER TABLE "itineraries_entries" DROP COLUMN "actual_time";
  ALTER TABLE "_itineraries_v_version_entries" DROP COLUMN "actual_day";
  ALTER TABLE "_itineraries_v_version_entries" DROP COLUMN "actual_time";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "itineraries_entries" ADD COLUMN "actual_day" numeric;
  ALTER TABLE "itineraries_entries" ADD COLUMN "actual_time" varchar;
  ALTER TABLE "_itineraries_v_version_entries" ADD COLUMN "actual_day" numeric;
  ALTER TABLE "_itineraries_v_version_entries" ADD COLUMN "actual_time" varchar;`)
}
