import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_gpx_files_objective" AS ENUM('Training Climb', 'Induction', 'Talikasan', 'Recreation/Fun', 'Exploration', 'Friendship');
  ALTER TABLE "gpx_files" ADD COLUMN "objective" "enum_gpx_files_objective";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "gpx_files" DROP COLUMN "objective";
  DROP TYPE "public"."enum_gpx_files_objective";`)
}
