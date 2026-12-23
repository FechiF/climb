import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "stop_rules" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"regroup_max_min" numeric DEFAULT 8 NOT NULL,
  	"rest_max_min" numeric DEFAULT 15 NOT NULL,
  	"long_rest_max_min" numeric DEFAULT 60 NOT NULL,
  	"camp_min_min" numeric DEFAULT 240 NOT NULL,
  	"night_start_hour" numeric DEFAULT 22 NOT NULL,
  	"night_end_hour" numeric DEFAULT 4 NOT NULL,
  	"min_night_overlap_min" numeric DEFAULT 120 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "stop_rules" CASCADE;`)
}
