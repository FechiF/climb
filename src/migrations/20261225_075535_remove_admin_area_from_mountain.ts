import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "mountains_administrative_coverage" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_mountains_v_version_administrative_coverage" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "mountains_administrative_coverage" CASCADE;
  DROP TABLE "_mountains_v_version_administrative_coverage" CASCADE;
  DROP INDEX "mountains_administrative_coverage_summary_idx";
  DROP INDEX "_mountains_v_version_version_administrative_coverage_sum_idx";
  ALTER TABLE "mountains" DROP COLUMN "administrative_coverage_summary";
  ALTER TABLE "_mountains_v" DROP COLUMN "version_administrative_coverage_summary";
  DROP TYPE "public"."enum_mountains_administrative_coverage_origin";
  DROP TYPE "public"."enum__mountains_v_version_administrative_coverage_origin";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_mountains_administrative_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TYPE "public"."enum__mountains_v_version_administrative_coverage_origin" AS ENUM('manual', 'derived');
  CREATE TABLE "mountains_administrative_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum_mountains_administrative_coverage_origin" DEFAULT 'manual'
  );
  
  CREATE TABLE "_mountains_v_version_administrative_coverage" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"region_id" integer,
  	"province_id" integer,
  	"locality_id" integer,
  	"barangay_id" integer,
  	"origin" "enum__mountains_v_version_administrative_coverage_origin" DEFAULT 'manual',
  	"_uuid" varchar
  );
  
  ALTER TABLE "mountains" ADD COLUMN "administrative_coverage_summary" varchar;
  ALTER TABLE "_mountains_v" ADD COLUMN "version_administrative_coverage_summary" varchar;
  ALTER TABLE "mountains_administrative_coverage" ADD CONSTRAINT "mountains_administrative_coverage_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains_administrative_coverage" ADD CONSTRAINT "mountains_administrative_coverage_province_id_provinces_id_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains_administrative_coverage" ADD CONSTRAINT "mountains_administrative_coverage_locality_id_localities_id_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains_administrative_coverage" ADD CONSTRAINT "mountains_administrative_coverage_barangay_id_barangays_id_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains_administrative_coverage" ADD CONSTRAINT "mountains_administrative_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_administrative_coverage" ADD CONSTRAINT "_mountains_v_version_administrative_coverage_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_mountains_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_administrative_coverage" ADD CONSTRAINT "_mountains_v_version_administrative_coverage_region_a642219d_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_administrative_coverage" ADD CONSTRAINT "_mountains_v_version_administrative_coverage_provin_f33fd159_fk" FOREIGN KEY ("province_id") REFERENCES "public"."provinces"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_administrative_coverage" ADD CONSTRAINT "_mountains_v_version_administrative_coverage_locali_2967c5a0_fk" FOREIGN KEY ("locality_id") REFERENCES "public"."localities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_administrative_coverage" ADD CONSTRAINT "_mountains_v_version_administrative_coverage_barang_1a876ce5_fk" FOREIGN KEY ("barangay_id") REFERENCES "public"."barangays"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "mountains_administrative_coverage_order_idx" ON "mountains_administrative_coverage" USING btree ("_order");
  CREATE INDEX "mountains_administrative_coverage_parent_id_idx" ON "mountains_administrative_coverage" USING btree ("_parent_id");
  CREATE INDEX "mountains_administrative_coverage_region_idx" ON "mountains_administrative_coverage" USING btree ("region_id");
  CREATE INDEX "mountains_administrative_coverage_province_idx" ON "mountains_administrative_coverage" USING btree ("province_id");
  CREATE INDEX "mountains_administrative_coverage_locality_idx" ON "mountains_administrative_coverage" USING btree ("locality_id");
  CREATE INDEX "mountains_administrative_coverage_barangay_idx" ON "mountains_administrative_coverage" USING btree ("barangay_id");
  CREATE INDEX "_mountains_v_version_administrative_coverage_order_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("_order");
  CREATE INDEX "_mountains_v_version_administrative_coverage_parent_id_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("_parent_id");
  CREATE INDEX "_mountains_v_version_administrative_coverage_region_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("region_id");
  CREATE INDEX "_mountains_v_version_administrative_coverage_province_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("province_id");
  CREATE INDEX "_mountains_v_version_administrative_coverage_locality_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("locality_id");
  CREATE INDEX "_mountains_v_version_administrative_coverage_barangay_idx" ON "_mountains_v_version_administrative_coverage" USING btree ("barangay_id");
  CREATE INDEX "mountains_administrative_coverage_summary_idx" ON "mountains" USING btree ("administrative_coverage_summary");
  CREATE INDEX "_mountains_v_version_version_administrative_coverage_sum_idx" ON "_mountains_v" USING btree ("version_administrative_coverage_summary");`)
}
