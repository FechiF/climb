import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "waypoints" DROP CONSTRAINT "waypoints_mountain_id_mountains_id_fk";
  
  ALTER TABLE "_waypoints_v" DROP CONSTRAINT "_waypoints_v_version_mountain_id_mountains_id_fk";
  
  DROP INDEX "waypoints_mountain_idx";
  DROP INDEX "_waypoints_v_version_version_mountain_idx";
  ALTER TABLE "waypoints" DROP COLUMN "mountain_id";
  ALTER TABLE "_waypoints_v" DROP COLUMN "version_mountain_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "waypoints" ADD COLUMN "mountain_id" integer;
  ALTER TABLE "_waypoints_v" ADD COLUMN "version_mountain_id" integer;
  ALTER TABLE "waypoints" ADD CONSTRAINT "waypoints_mountain_id_mountains_id_fk" FOREIGN KEY ("mountain_id") REFERENCES "public"."mountains"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_version_mountain_id_mountains_id_fk" FOREIGN KEY ("version_mountain_id") REFERENCES "public"."mountains"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "waypoints_mountain_idx" ON "waypoints" USING btree ("mountain_id");
  CREATE INDEX "_waypoints_v_version_version_mountain_idx" ON "_waypoints_v" USING btree ("version_mountain_id");`)
}
