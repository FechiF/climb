import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "waypoints" ADD COLUMN "uuid" varchar;
  ALTER TABLE "_waypoints_v" ADD COLUMN "version_uuid" varchar;
  CREATE UNIQUE INDEX "waypoints_uuid_idx" ON "waypoints" USING btree ("uuid");
  CREATE INDEX "_waypoints_v_version_version_uuid_idx" ON "_waypoints_v" USING btree ("version_uuid");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "waypoints_uuid_idx";
  DROP INDEX "_waypoints_v_version_version_uuid_idx";
  ALTER TABLE "waypoints" DROP COLUMN "uuid";
  ALTER TABLE "_waypoints_v" DROP COLUMN "version_uuid";`)
}
