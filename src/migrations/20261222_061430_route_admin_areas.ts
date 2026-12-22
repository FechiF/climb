import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_routes_jumpoff_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TYPE "public"."enum_routes_exit_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TYPE "public"."enum__routes_v_version_jumpoff_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TYPE "public"."enum__routes_v_version_exit_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TABLE "routes_jumpoff_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum_routes_jumpoff_coverage_origin" DEFAULT 'manual'
  );
  
  CREATE TABLE "routes_exit_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum_routes_exit_coverage_origin" DEFAULT 'manual'
  );
  
  CREATE TABLE "_routes_v_version_jumpoff_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum__routes_v_version_jumpoff_coverage_origin" DEFAULT 'manual',
  	"_uuid" varchar
  );
  
  CREATE TABLE "_routes_v_version_exit_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum__routes_v_version_exit_coverage_origin" DEFAULT 'manual',
  	"_uuid" varchar
  );
  
  ALTER TABLE "routes" RENAME COLUMN "jump_off_name" TO "jumpoff_name";
  ALTER TABLE "routes" RENAME COLUMN "jump_off" TO "jumpoff_point";
  ALTER TABLE "_routes_v" RENAME COLUMN "version_jump_off_name" TO "version_jumpoff_name";
  ALTER TABLE "_routes_v" RENAME COLUMN "version_jump_off" TO "version_jumpoff_point";
  ALTER TABLE "routes" ADD COLUMN "jumpoff_coverage_summary" varchar;
  ALTER TABLE "routes" ADD COLUMN "exit_name" varchar;
  ALTER TABLE "routes" ADD COLUMN "exit_point" geometry(Point);
  ALTER TABLE "routes" ADD COLUMN "exit_coverage_summary" varchar;
  ALTER TABLE "_routes_v" ADD COLUMN "version_jumpoff_coverage_summary" varchar;
  ALTER TABLE "_routes_v" ADD COLUMN "version_exit_name" varchar;
  ALTER TABLE "_routes_v" ADD COLUMN "version_exit_point" geometry(Point);
  ALTER TABLE "_routes_v" ADD COLUMN "version_exit_coverage_summary" varchar;
  ALTER TABLE "routes_jumpoff_coverage" ADD CONSTRAINT "routes_jumpoff_coverage_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_jumpoff_coverage" ADD CONSTRAINT "routes_jumpoff_coverage_province_id_provinces_id_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_jumpoff_coverage" ADD CONSTRAINT "routes_jumpoff_coverage_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_jumpoff_coverage" ADD CONSTRAINT "routes_jumpoff_coverage_barangay_id_barangays_id_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_jumpoff_coverage" ADD CONSTRAINT "routes_jumpoff_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "routes_exit_coverage" ADD CONSTRAINT "routes_exit_coverage_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_exit_coverage" ADD CONSTRAINT "routes_exit_coverage_province_id_provinces_id_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_exit_coverage" ADD CONSTRAINT "routes_exit_coverage_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_exit_coverage" ADD CONSTRAINT "routes_exit_coverage_barangay_id_barangays_id_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_exit_coverage" ADD CONSTRAINT "routes_exit_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" ADD CONSTRAINT "_routes_v_version_jumpoff_coverage_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" ADD CONSTRAINT "_routes_v_version_jumpoff_coverage_province_id_provinces_id_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" ADD CONSTRAINT "_routes_v_version_jumpoff_coverage_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" ADD CONSTRAINT "_routes_v_version_jumpoff_coverage_barangay_id_barangays_id_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" ADD CONSTRAINT "_routes_v_version_jumpoff_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_routes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_version_exit_coverage" ADD CONSTRAINT "_routes_v_version_exit_coverage_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_exit_coverage" ADD CONSTRAINT "_routes_v_version_exit_coverage_province_id_provinces_id_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_exit_coverage" ADD CONSTRAINT "_routes_v_version_exit_coverage_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_exit_coverage" ADD CONSTRAINT "_routes_v_version_exit_coverage_barangay_id_barangays_id_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_version_exit_coverage" ADD CONSTRAINT "_routes_v_version_exit_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_routes_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "routes_jumpoff_coverage_order_idx" ON "routes_jumpoff_coverage" USING btree ("_order");
  CREATE INDEX "routes_jumpoff_coverage_parent_id_idx" ON "routes_jumpoff_coverage" USING btree ("_parent_id");
  CREATE INDEX "routes_jumpoff_coverage_region_idx" ON "routes_jumpoff_coverage" USING btree ("region_id");
  CREATE INDEX "routes_jumpoff_coverage_province_idx" ON "routes_jumpoff_coverage" USING btree ("province_id");
  CREATE INDEX "routes_jumpoff_coverage_locality_idx" ON "routes_jumpoff_coverage" USING btree ("locality_id");
  CREATE INDEX "routes_jumpoff_coverage_barangay_idx" ON "routes_jumpoff_coverage" USING btree ("barangay_id");
  CREATE INDEX "routes_exit_coverage_order_idx" ON "routes_exit_coverage" USING btree ("_order");
  CREATE INDEX "routes_exit_coverage_parent_id_idx" ON "routes_exit_coverage" USING btree ("_parent_id");
  CREATE INDEX "routes_exit_coverage_region_idx" ON "routes_exit_coverage" USING btree ("region_id");
  CREATE INDEX "routes_exit_coverage_province_idx" ON "routes_exit_coverage" USING btree ("province_id");
  CREATE INDEX "routes_exit_coverage_locality_idx" ON "routes_exit_coverage" USING btree ("locality_id");
  CREATE INDEX "routes_exit_coverage_barangay_idx" ON "routes_exit_coverage" USING btree ("barangay_id");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_order_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("_order");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_parent_id_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("_parent_id");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_region_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("region_id");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_province_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("province_id");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_locality_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("locality_id");
  CREATE INDEX "_routes_v_version_jumpoff_coverage_barangay_idx" ON "_routes_v_version_jumpoff_coverage" USING btree ("barangay_id");
  CREATE INDEX "_routes_v_version_exit_coverage_order_idx" ON "_routes_v_version_exit_coverage" USING btree ("_order");
  CREATE INDEX "_routes_v_version_exit_coverage_parent_id_idx" ON "_routes_v_version_exit_coverage" USING btree ("_parent_id");
  CREATE INDEX "_routes_v_version_exit_coverage_region_idx" ON "_routes_v_version_exit_coverage" USING btree ("region_id");
  CREATE INDEX "_routes_v_version_exit_coverage_province_idx" ON "_routes_v_version_exit_coverage" USING btree ("province_id");
  CREATE INDEX "_routes_v_version_exit_coverage_locality_idx" ON "_routes_v_version_exit_coverage" USING btree ("locality_id");
  CREATE INDEX "_routes_v_version_exit_coverage_barangay_idx" ON "_routes_v_version_exit_coverage" USING btree ("barangay_id");
  CREATE INDEX "routes_jumpoff_jumpoff_coverage_summary_idx" ON "routes" USING btree ("jumpoff_coverage_summary");
  CREATE INDEX "routes_exit_exit_coverage_summary_idx" ON "routes" USING btree ("exit_coverage_summary");
  CREATE INDEX "_routes_v_version_jumpoff_version_jumpoff_coverage_summa_idx" ON "_routes_v" USING btree ("version_jumpoff_coverage_summary");
  CREATE INDEX "_routes_v_version_exit_version_exit_coverage_summary_idx" ON "_routes_v" USING btree ("version_exit_coverage_summary");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "routes_jumpoff_coverage" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "routes_exit_coverage" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_routes_v_version_jumpoff_coverage" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_routes_v_version_exit_coverage" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "routes_jumpoff_coverage" CASCADE;
  DROP TABLE "routes_exit_coverage" CASCADE;
  DROP TABLE "_routes_v_version_jumpoff_coverage" CASCADE;
  DROP TABLE "_routes_v_version_exit_coverage" CASCADE;
  ALTER TABLE "routes" RENAME COLUMN "jumpoff_name" TO "jump_off_name";
  ALTER TABLE "routes" RENAME COLUMN "jumpoff_point" TO "jump_off";
  ALTER TABLE "_routes_v" RENAME COLUMN "version_jumpoff_name" TO "version_jump_off_name";
  ALTER TABLE "_routes_v" RENAME COLUMN "version_jumpoff_point" TO "version_jump_off";
  DROP INDEX "routes_jumpoff_jumpoff_coverage_summary_idx";
  DROP INDEX "routes_exit_exit_coverage_summary_idx";
  DROP INDEX "_routes_v_version_jumpoff_version_jumpoff_coverage_summa_idx";
  DROP INDEX "_routes_v_version_exit_version_exit_coverage_summary_idx";
  ALTER TABLE "routes" DROP COLUMN "jumpoff_coverage_summary";
  ALTER TABLE "routes" DROP COLUMN "exit_name";
  ALTER TABLE "routes" DROP COLUMN "exit_point";
  ALTER TABLE "routes" DROP COLUMN "exit_coverage_summary";
  ALTER TABLE "_routes_v" DROP COLUMN "version_jumpoff_coverage_summary";
  ALTER TABLE "_routes_v" DROP COLUMN "version_exit_name";
  ALTER TABLE "_routes_v" DROP COLUMN "version_exit_point";
  ALTER TABLE "_routes_v" DROP COLUMN "version_exit_coverage_summary";
  DROP TYPE "public"."enum_routes_jumpoff_coverage_origin";
  DROP TYPE "public"."enum_routes_exit_coverage_origin";
  DROP TYPE "public"."enum__routes_v_version_jumpoff_coverage_origin";
  DROP TYPE "public"."enum__routes_v_version_exit_coverage_origin";`)
}
