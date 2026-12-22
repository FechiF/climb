import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_mountains_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum__mountains_v_version_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum_routes_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum__routes_v_version_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum_waypoints_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum__waypoints_v_version_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum_contacts_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TYPE "public"."enum__contacts_v_version_provenance_source_type" ADD VALUE 'gpx-track' BEFORE 'historical-report';
  ALTER TABLE "gpx_files" ADD COLUMN "recorded_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "mountains" ALTER COLUMN "provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_mountains_provenance_source_type";
  CREATE TYPE "public"."enum_mountains_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "mountains" ALTER COLUMN "provenance_source_type" SET DATA TYPE "public"."enum_mountains_provenance_source_type" USING "provenance_source_type"::"public"."enum_mountains_provenance_source_type";
  ALTER TABLE "_mountains_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__mountains_v_version_provenance_source_type";
  CREATE TYPE "public"."enum__mountains_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "_mountains_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE "public"."enum__mountains_v_version_provenance_source_type" USING "version_provenance_source_type"::"public"."enum__mountains_v_version_provenance_source_type";
  ALTER TABLE "routes" ALTER COLUMN "provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_routes_provenance_source_type";
  CREATE TYPE "public"."enum_routes_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "routes" ALTER COLUMN "provenance_source_type" SET DATA TYPE "public"."enum_routes_provenance_source_type" USING "provenance_source_type"::"public"."enum_routes_provenance_source_type";
  ALTER TABLE "_routes_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__routes_v_version_provenance_source_type";
  CREATE TYPE "public"."enum__routes_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "_routes_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE "public"."enum__routes_v_version_provenance_source_type" USING "version_provenance_source_type"::"public"."enum__routes_v_version_provenance_source_type";
  ALTER TABLE "waypoints" ALTER COLUMN "provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_waypoints_provenance_source_type";
  CREATE TYPE "public"."enum_waypoints_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "waypoints" ALTER COLUMN "provenance_source_type" SET DATA TYPE "public"."enum_waypoints_provenance_source_type" USING "provenance_source_type"::"public"."enum_waypoints_provenance_source_type";
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__waypoints_v_version_provenance_source_type";
  CREATE TYPE "public"."enum__waypoints_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "_waypoints_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE "public"."enum__waypoints_v_version_provenance_source_type" USING "version_provenance_source_type"::"public"."enum__waypoints_v_version_provenance_source_type";
  ALTER TABLE "contacts" ALTER COLUMN "provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_contacts_provenance_source_type";
  CREATE TYPE "public"."enum_contacts_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "contacts" ALTER COLUMN "provenance_source_type" SET DATA TYPE "public"."enum_contacts_provenance_source_type" USING "provenance_source_type"::"public"."enum_contacts_provenance_source_type";
  ALTER TABLE "_contacts_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__contacts_v_version_provenance_source_type";
  CREATE TYPE "public"."enum__contacts_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  ALTER TABLE "_contacts_v" ALTER COLUMN "version_provenance_source_type" SET DATA TYPE "public"."enum__contacts_v_version_provenance_source_type" USING "version_provenance_source_type"::"public"."enum__contacts_v_version_provenance_source_type";
  ALTER TABLE "gpx_files" DROP COLUMN "recorded_at";`)
}
