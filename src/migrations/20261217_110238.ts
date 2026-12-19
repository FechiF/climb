import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
 ALTER TABLE "routes" ALTER COLUMN "route_status" SET DATA TYPE text;
  ALTER TYPE public.enum_routes_route_status
  ADD VALUE IF NOT EXISTS 'planned';
  ALTER TABLE "routes" ALTER COLUMN "route_status" SET DATA TYPE "public"."enum_routes_route_status" USING "route_status"::"public"."enum_routes_route_status";
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DATA TYPE text;
  ALTER TYPE public.enum__routes_v_version_route_status
   ADD VALUE IF NOT EXISTS 'planned';
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DATA TYPE "public"."enum__routes_v_version_route_status" USING "version_route_status"::"public"."enum__routes_v_version_route_status";
  ALTER TABLE "waypoints" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_waypoints_type";
  CREATE TYPE "public"."enum_waypoints_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint');
  ALTER TABLE "waypoints" ALTER COLUMN "type" SET DATA TYPE "public"."enum_waypoints_type" USING "type"::"public"."enum_waypoints_type";
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__waypoints_v_version_type";
  CREATE TYPE "public"."enum__waypoints_v_version_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint');
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__waypoints_v_version_type" USING "version_type"::"public"."enum__waypoints_v_version_type";
  ALTER TABLE "routes" ALTER COLUMN "route_status" DROP DEFAULT;
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" DROP DEFAULT;
  CREATE INDEX "routes_route_status_idx" ON "routes" USING btree ("route_status");
  CREATE INDEX "_routes_v_version_version_route_status_idx" ON "_routes_v" USING btree ("version_route_status");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "routes" ALTER COLUMN "route_status" SET DATA TYPE text;
  ALTER TABLE "routes" ALTER COLUMN "route_status" SET DEFAULT 'established'::text;
  DROP TYPE "public"."enum_routes_route_status";
  CREATE TYPE "public"."enum_routes_route_status" AS ENUM('proposed', 'explored', 'established', 'not-viable');
  ALTER TABLE "routes" ALTER COLUMN "route_status" SET DEFAULT 'established'::"public"."enum_routes_route_status";
  ALTER TABLE "routes" ALTER COLUMN "route_status" SET DATA TYPE "public"."enum_routes_route_status" USING "route_status"::"public"."enum_routes_route_status";
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DATA TYPE text;
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DEFAULT 'established'::text;
  DROP TYPE "public"."enum__routes_v_version_route_status";
  CREATE TYPE "public"."enum__routes_v_version_route_status" AS ENUM('proposed', 'explored', 'established', 'not-viable');
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DEFAULT 'established'::"public"."enum__routes_v_version_route_status";
  ALTER TABLE "_routes_v" ALTER COLUMN "version_route_status" SET DATA TYPE "public"."enum__routes_v_version_route_status" USING "version_route_status"::"public"."enum__routes_v_version_route_status";
  ALTER TABLE "waypoints" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_waypoints_type";
  CREATE TYPE "public"."enum_waypoints_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint');
  ALTER TABLE "waypoints" ALTER COLUMN "type" SET DATA TYPE "public"."enum_waypoints_type" USING "type"::"public"."enum_waypoints_type";
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__waypoints_v_version_type";
  CREATE TYPE "public"."enum__waypoints_v_version_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint');
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__waypoints_v_version_type" USING "version_type"::"public"."enum__waypoints_v_version_type";
  DROP INDEX "routes_route_status_idx";
  DROP INDEX "_routes_v_version_version_route_status_idx";`)
}
