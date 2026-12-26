import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_hiking_time_estimate_estimate_formula" AS ENUM('naismith', 'tobler');
  CREATE TABLE "hiking_time_estimate" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"estimate_formula" "enum_hiking_time_estimate_estimate_formula" DEFAULT 'naismith' NOT NULL,
  	"pace_factor" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "hiking_time_estimate" CASCADE;
  DROP TYPE "public"."enum_hiking_time_estimate_estimate_formula";`)
}
