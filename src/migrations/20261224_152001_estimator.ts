import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_stop_rules_estimate_formula" AS ENUM('naismith', 'tobler');
  ALTER TABLE "itineraries" ADD COLUMN "gpx_id" integer;
  ALTER TABLE "_itineraries_v" ADD COLUMN "version_gpx_id" integer;
  ALTER TABLE "gpx_files" ADD COLUMN "route_id" integer;
  ALTER TABLE "gpx_files" ADD COLUMN "timing" jsonb;
  ALTER TABLE "stop_rules" ADD COLUMN "stop_radius_m" numeric DEFAULT 30 NOT NULL;
  ALTER TABLE "stop_rules" ADD COLUMN "min_stop_min" numeric DEFAULT 8 NOT NULL;
  ALTER TABLE "stop_rules" ADD COLUMN "match_distance_m" numeric DEFAULT 50 NOT NULL;
  ALTER TABLE "stop_rules" ADD COLUMN "estimate_formula" "enum_stop_rules_estimate_formula" DEFAULT 'naismith' NOT NULL;
  ALTER TABLE "stop_rules" ADD COLUMN "pace_factor" numeric DEFAULT 1 NOT NULL;
  ALTER TABLE "itineraries" ADD CONSTRAINT "itineraries_gpx_id_gpx_files_id_fk" FOREIGN KEY ("gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_itineraries_v" ADD CONSTRAINT "_itineraries_v_version_gpx_id_gpx_files_id_fk" FOREIGN KEY ("version_gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gpx_files" ADD CONSTRAINT "gpx_files_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "itineraries_gpx_idx" ON "itineraries" USING btree ("gpx_id");
  CREATE INDEX "_itineraries_v_version_version_gpx_idx" ON "_itineraries_v" USING btree ("version_gpx_id");
  CREATE INDEX "gpx_files_route_idx" ON "gpx_files" USING btree ("route_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "itineraries" DROP CONSTRAINT "itineraries_gpx_id_gpx_files_id_fk";
  
  ALTER TABLE "_itineraries_v" DROP CONSTRAINT "_itineraries_v_version_gpx_id_gpx_files_id_fk";
  
  ALTER TABLE "gpx_files" DROP CONSTRAINT "gpx_files_route_id_routes_id_fk";
  
  DROP INDEX "itineraries_gpx_idx";
  DROP INDEX "_itineraries_v_version_version_gpx_idx";
  DROP INDEX "gpx_files_route_idx";
  ALTER TABLE "itineraries" DROP COLUMN "gpx_id";
  ALTER TABLE "_itineraries_v" DROP COLUMN "version_gpx_id";
  ALTER TABLE "gpx_files" DROP COLUMN "route_id";
  ALTER TABLE "gpx_files" DROP COLUMN "timing";
  ALTER TABLE "stop_rules" DROP COLUMN "stop_radius_m";
  ALTER TABLE "stop_rules" DROP COLUMN "min_stop_min";
  ALTER TABLE "stop_rules" DROP COLUMN "match_distance_m";
  ALTER TABLE "stop_rules" DROP COLUMN "estimate_formula";
  ALTER TABLE "stop_rules" DROP COLUMN "pace_factor";
  DROP TYPE "public"."enum_stop_rules_estimate_formula";`)
}
