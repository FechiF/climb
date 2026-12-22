import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "routes" ADD COLUMN "metrics_distance_km" numeric;
  ALTER TABLE "routes" ADD COLUMN "metrics_elevation_gain_m" numeric;
  ALTER TABLE "routes" ADD COLUMN "metrics_elevation_loss_m" numeric;
  ALTER TABLE "routes" ADD COLUMN "metrics_highest_point_m" numeric;
  ALTER TABLE "routes" ADD COLUMN "metrics_source_gpx_id" integer;
  ALTER TABLE "_routes_v" ADD COLUMN "version_metrics_distance_km" numeric;
  ALTER TABLE "_routes_v" ADD COLUMN "version_metrics_elevation_gain_m" numeric;
  ALTER TABLE "_routes_v" ADD COLUMN "version_metrics_elevation_loss_m" numeric;
  ALTER TABLE "_routes_v" ADD COLUMN "version_metrics_highest_point_m" numeric;
  ALTER TABLE "_routes_v" ADD COLUMN "version_metrics_source_gpx_id" integer;
  ALTER TABLE "gpx_files" ADD COLUMN "start_point" geometry(Point);
  ALTER TABLE "gpx_files" ADD COLUMN "end_point" geometry(Point);
  ALTER TABLE "gpx_files" ADD COLUMN "metrics_distance_km" numeric;
  ALTER TABLE "gpx_files" ADD COLUMN "metrics_elevation_gain_m" numeric;
  ALTER TABLE "gpx_files" ADD COLUMN "metrics_elevation_loss_m" numeric;
  ALTER TABLE "gpx_files" ADD COLUMN "metrics_highest_point_m" numeric;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_metrics_source_gpx_id_gpx_files_id_fk" FOREIGN KEY ("metrics_source_gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_metrics_source_gpx_id_gpx_files_id_fk" FOREIGN KEY ("version_metrics_source_gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "routes_metrics_metrics_source_gpx_idx" ON "routes" USING btree ("metrics_source_gpx_id");
  CREATE INDEX "_routes_v_version_metrics_version_metrics_source_gpx_idx" ON "_routes_v" USING btree ("version_metrics_source_gpx_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "routes" DROP CONSTRAINT "routes_metrics_source_gpx_id_gpx_files_id_fk";
  
  ALTER TABLE "_routes_v" DROP CONSTRAINT "_routes_v_version_metrics_source_gpx_id_gpx_files_id_fk";
  
  DROP INDEX "routes_metrics_metrics_source_gpx_idx";
  DROP INDEX "_routes_v_version_metrics_version_metrics_source_gpx_idx";
  ALTER TABLE "routes" DROP COLUMN "metrics_distance_km";
  ALTER TABLE "routes" DROP COLUMN "metrics_elevation_gain_m";
  ALTER TABLE "routes" DROP COLUMN "metrics_elevation_loss_m";
  ALTER TABLE "routes" DROP COLUMN "metrics_highest_point_m";
  ALTER TABLE "routes" DROP COLUMN "metrics_source_gpx_id";
  ALTER TABLE "_routes_v" DROP COLUMN "version_metrics_distance_km";
  ALTER TABLE "_routes_v" DROP COLUMN "version_metrics_elevation_gain_m";
  ALTER TABLE "_routes_v" DROP COLUMN "version_metrics_elevation_loss_m";
  ALTER TABLE "_routes_v" DROP COLUMN "version_metrics_highest_point_m";
  ALTER TABLE "_routes_v" DROP COLUMN "version_metrics_source_gpx_id";
  ALTER TABLE "gpx_files" DROP COLUMN "start_point";
  ALTER TABLE "gpx_files" DROP COLUMN "end_point";
  ALTER TABLE "gpx_files" DROP COLUMN "metrics_distance_km";
  ALTER TABLE "gpx_files" DROP COLUMN "metrics_elevation_gain_m";
  ALTER TABLE "gpx_files" DROP COLUMN "metrics_elevation_loss_m";
  ALTER TABLE "gpx_files" DROP COLUMN "metrics_highest_point_m";`)
}
